"""Start and stop the persistent, loopback-only AIRC demo on Windows."""

import argparse
import base64
import ctypes
import json
import os
import re
import secrets
import shutil
import socket
import subprocess
import sys
import threading
import time
import traceback
from contextlib import contextmanager
from ctypes import wintypes
from pathlib import Path
from urllib.error import URLError
from urllib.request import ProxyHandler, Request, build_opener
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
API = ROOT / "apps/api"
WEB = ROOT / "apps/web"
LOCAL = ROOT / ".local"
AGENT_DEMO = os.getenv("AIRC_AGENT_DEMO") == "1"
PROVIDER = os.getenv("AIRC_P507_PROVIDER", "") if AGENT_DEMO else ""
PROFILE = "P507-voice" if PROVIDER else "P507-agents"
DEMO = Path(os.environ["LOCALAPPDATA"]) / "AIRC" / PROFILE if AGENT_DEMO else LOCAL / "airc-demo"
DATA = DEMO / "postgres"
CONFIG = DEMO / "database.json"
STATUS = DEMO / "status.json"
STOP = DEMO / "stop"
BUNDLE = LOCAL / "p507-r5/served"
PACKAGE = ROOT / "docs/m6/p507-r5-room-package.json"
API_PYTHON = LOCAL / "api-venv/Scripts/python.exe"
if AGENT_DEMO and os.getenv("AIRC_API_PYTHON"):
    API_PYTHON = Path(os.environ["AIRC_API_PYTHON"])
VITE = WEB / "node_modules/vite/bin/vite.js"
HOST = "127.0.0.1"
DB_PORT, API_PORT, WEB_PORT = (55498, 8001, 4174) if AGENT_DEMO else (55497, 8000, 4173)
URL = f"http://{HOST}:{WEB_PORT}"
API_URL = f"http://{HOST}:{API_PORT}"
DB_ROLE = "airc_demo"
START_TIMEOUT = 240
STOP_TIMEOUT = 45
HTTP = build_opener(ProxyHandler({}))


class DemoError(Exception):
    pass


@contextmanager
def lock(name):
    import msvcrt

    with (DEMO / name).open("a+b") as stream:
        stream.seek(0)
        try:
            msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError as error:
            if error.errno != 13:
                raise
            yield False
            return
        try:
            yield True
        finally:
            stream.seek(0)
            msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)


def supervisor_running():
    with lock("supervisor.lock") as acquired:
        return not acquired


def write_json(path, value):
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(value), encoding="ascii")
    for attempt in range(5):
        try:
            temporary.replace(path)
            return
        except PermissionError:
            if attempt == 4:
                raise
            time.sleep(0.05)


def read_status():
    try:
        return json.loads(STATUS.read_text(encoding="ascii"))
    except FileNotFoundError:
        return {}


def check_loopback():
    """A successful bind does not guarantee that the local clients can connect."""
    try:
        with socket.socket() as listener:
            listener.bind((HOST, 0))
            listener.listen(1)
            with socket.create_connection(listener.getsockname(), timeout=2):
                return
    except OSError as error:
        raise DemoError(
            f"Local TCP check failed on {HOST} ({error}). "
            "P507 requires a session with loopback access. No database was started. See D09."
        ) from error


def check_port(service, port):
    try:
        with socket.socket() as listener:
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            listener.bind((HOST, port))
    except OSError as error:
        raise DemoError(f"{service} port {port} is unavailable. Stop the other service or free the port.") from error


def run_step(label, args, cwd=ROOT, *, env=None, timeout=120):
    print(label, flush=True)
    try:
        result = subprocess.run(args, cwd=cwd, env=env, check=False, timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise DemoError(f"{label} failed. See {DEMO / 'launcher.log'}.") from error
    if result.returncode:
        raise DemoError(f"{label} failed (exit {result.returncode}). See {DEMO / 'launcher.log'}.")


def postgres_tools():
    override = os.environ.get("PG_BIN_DIR")
    installed = Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "PostgreSQL/18/bin"
    portable = LOCAL / "m3-postgres-embedded/package/native/bin"
    from_path = shutil.which("postgres.exe")
    candidates = [Path(override)] if override else [installed, portable]
    if not override and from_path:
        candidates.append(Path(from_path).parent)
    for directory in candidates:
        if all((directory / tool).is_file() for tool in ("postgres.exe", "initdb.exe", "pg_ctl.exe")):
            return directory.resolve()
    raise DemoError("PostgreSQL 18 tools are missing. Install them or set PG_BIN_DIR to their bin directory.")


def same_lockfile(source, release):
    """Git archives use LF even if the owner checked the same revision out with CRLF."""
    return source.read_bytes().replace(b"\r\n", b"\n") == release.read_bytes().replace(b"\r\n", b"\n")


def prepare_resources():
    source = os.getenv("AIRC_P507_RESOURCES")
    if not PROVIDER or not source:
        return
    original = Path(source).resolve(strict=True)
    if original == ROOT:
        return
    for lockfile in ("apps/api/requirements.lock", "apps/web/package-lock.json"):
        if not same_lockfile(original / lockfile, ROOT / lockfile):
            raise DemoError(f"Dependency versions differ at {lockfile}. Use a matching setup.")
    # Copy only approved R5 files. The normal registry verifier checks their digests.
    BUNDLE.mkdir(parents=True, exist_ok=True)
    if BUNDLE.resolve() != BUNDLE:
        raise DemoError("The preview bundle must be inside the extracted release.")
    for name in ("asset-manifest.json", "P507_R5_PROPOSAL.glb"):
        if not (BUNDLE / name).exists():
            with (original / ".local/p507-r5/served" / name).open("rb") as src:
                with (BUNDLE / name).open("xb") as dst:
                    shutil.copyfileobj(src, dst)
    modules = WEB / "node_modules"
    if not modules.exists():
        print("Preparing the local web runtime...", flush=True)
        shutil.copytree(original / "apps/web/node_modules", modules,
                        ignore=shutil.ignore_patterns(".vite", ".vite-temp", ".cache"))


def preflight():
    check_loopback()
    for service, port in (("PostgreSQL", DB_PORT), ("API", API_PORT), ("Website", WEB_PORT)):
        check_port(service, port)
    prepare_resources()
    node = shutil.which("node.exe")
    npm = shutil.which("npm.cmd")
    if not node or not npm:
        raise DemoError("Node.js 22.12-22.x and npm are required.")
    version = subprocess.check_output([node, "--version"], text=True, timeout=5).strip()
    if not re.fullmatch(r"v22\.(?:1[2-9]|[2-9]\d|\d{3,})\.\d+", version):
        raise DemoError(f"Node.js 22.12-22.x is required (found {version}).")
    if not VITE.is_file() or not (WEB / "node_modules/typescript/bin/tsc").is_file():
        raise DemoError("Frontend dependencies missing. Run npm.cmd ci --ignore-scripts --no-fund --prefix apps/web.")
    if sys.version_info[:2] != (3, 13):
        raise DemoError("The API virtual environment must use Python 3.13. See D09.")
    try:
        import alembic  # noqa: F401
        import psycopg  # noqa: F401
        import uvicorn  # noqa: F401
    except ImportError as error:
        raise DemoError("API dependencies missing. Install apps/api/requirements.lock in .local/api-venv. See D09.") from error
    pg = postgres_tools()
    version = subprocess.check_output([pg / "postgres.exe", "--version"], text=True, timeout=5)
    if not re.search(r"\(PostgreSQL\) 18(?:\.|\s)", version):
        raise DemoError(f"PostgreSQL 18 is required (found {version.strip()}).")
    if not all((BUNDLE / name).is_file() for name in ("asset-manifest.json", "P507_R5_PROPOSAL.glb")):
        raise DemoError(f"R5 bundle missing. Restore the two approved R5 files under {BUNDLE}. See D09.")
    run_step("Verify the approved R5 bundle", [
        sys.executable, ROOT / "tools/room_packages/registry.py", "--room", PACKAGE, BUNDLE,
    ])
    return node, npm, pg


class DataBlob(ctypes.Structure):
    _fields_ = [("size", wintypes.DWORD), ("data", ctypes.c_void_p)]


def protect_password(value, *, decrypt=False):
    # Windows DPAPI keeps the PostgreSQL password tied to this Windows user.
    raw = base64.b64decode(value, validate=True) if decrypt else value.encode("ascii")
    buffer = ctypes.create_string_buffer(raw)
    source = DataBlob(len(raw), ctypes.addressof(buffer))
    target = DataBlob()
    crypt = ctypes.WinDLL("crypt32", use_last_error=True)
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    transform = crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    transform.argtypes = [
        ctypes.POINTER(DataBlob), ctypes.c_void_p, ctypes.c_void_p,
        ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(DataBlob),
    ]
    kernel.LocalFree.argtypes = [ctypes.c_void_p]
    kernel.LocalFree.restype = ctypes.c_void_p
    if not transform(ctypes.byref(source), None, None, None, None, 1, ctypes.byref(target)):
        raise DemoError(f"Could not access this Windows user's demo credential (DPAPI error {ctypes.get_last_error()}).")
    try:
        result = ctypes.string_at(target.data, target.size)
        return result.decode("ascii") if decrypt else base64.b64encode(result).decode("ascii")
    finally:
        kernel.LocalFree(target.data)


def database_config(pg=None):
    if not CONFIG.exists():
        if pg is None or DATA.exists() or (DEMO / "initdb-password").exists():
            raise DemoError("Demo database configuration is missing. Existing files were preserved. See D09.")
        password = secrets.token_urlsafe(32)
        config = {
            "name": f"airc_test_catalog_{uuid4().hex}",
            "password": protect_password(password),
        }
        password_file = DEMO / "initdb-password"
        with password_file.open("x", encoding="ascii") as stream:
            stream.write(password + "\n")
        try:
            run_step("Initialize dedicated demo PostgreSQL", [
                pg / "initdb.exe", "-D", DATA, "-U", DB_ROLE, "-A", "scram-sha-256",
                "--encoding=UTF8", "--locale=C", f"--pwfile={password_file}",
            ])
            write_json(CONFIG, config)
        finally:
            password_file.unlink()
        return config["name"], password
    config = json.loads(CONFIG.read_text(encoding="ascii"))
    if not re.fullmatch(r"airc_test_catalog_[0-9a-f]{32}", config.get("name", "")):
        raise DemoError("Unrecognized demo database identity.")
    if not (DATA / "PG_VERSION").is_file() or (DATA / "PG_VERSION").read_text().strip() != "18":
        raise DemoError("Demo cluster files are missing or incompatible. Existing files were preserved. See D09.")
    return config["name"], protect_password(config["password"], decrypt=True)


def connect(database, password):
    import psycopg

    return psycopg.connect(
        host=HOST, port=DB_PORT, dbname=database, user=DB_ROLE,
        password=password, connect_timeout=2, autocommit=True,
    )


def verify_database(connection, database):
    actual, address, port, directory = connection.execute(
        "SELECT current_database(), host(inet_server_addr()), inet_server_port(), current_setting('data_directory')"
    ).fetchone()
    if (actual, address, port) != (database, HOST, DB_PORT) or Path(directory).resolve() != DATA.resolve():
        raise DemoError("PostgreSQL identity mismatch. No migration or seed was run.")


def wait_until(label, probe, *, timeout=35):
    deadline = time.monotonic() + timeout
    last_error = None
    while time.monotonic() < deadline:
        if STOP.exists():
            raise DemoError("Startup stopped.")
        try:
            if probe():
                return
        except (URLError, TimeoutError, ConnectionError) as error:
            last_error = error
        time.sleep(0.25)
    raise DemoError(f"{label} did not become ready. See logs in {DEMO}.") from last_error


def postmaster_pid():
    try:
        with (DATA / "postmaster.pid").open(encoding="utf-8") as file:
            return int(file.readline())
    except (FileNotFoundError, ValueError):
        return None


def prepare_database(postgres, database, password):
    import psycopg
    from psycopg import sql

    def accepting():
        if postgres.poll() is not None:
            raise DemoError(f"Demo PostgreSQL exited. Check port {DB_PORT} and {DEMO / 'postgres.log'}.")
        if postmaster_pid() != postgres.pid:
            return False
        try:
            with connect("postgres", password) as connection:
                verify_database(connection, "postgres")
        except psycopg.OperationalError:
            return False
        return True

    wait_until("Demo PostgreSQL", accepting)
    config = json.loads(CONFIG.read_text(encoding="ascii"))
    with connect("postgres", password) as connection:
        verify_database(connection, "postgres")
        exists = connection.execute("SELECT 1 FROM pg_database WHERE datname = %s", (database,)).fetchone()
        if not exists:
            if config.get("database_created"):
                raise DemoError("The existing demo database is missing. The launcher will not replace it.")
            connection.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(database)))
    with connect(database, password) as connection:
        verify_database(connection, database)
    if not config.get("database_created"):
        config["database_created"] = True
        write_json(CONFIG, config)


def configure_provider(env):
    if not PROVIDER:
        return
    from app.modules.agent_provider import DEMO_MODEL, DEMO_PORT, WORD_MODEL, warm_demo_model

    env["AGENT_SEMANTIC_ENABLED"] = "1"
    env["AGENT_LOCAL_MODEL"] = WORD_MODEL
    env.pop("AGENT_LOCAL_PORT", None)
    if PROVIDER == "ollama" and warm_demo_model():
        env.update(AGENT_LOCAL_PORT=str(DEMO_PORT), AGENT_LOCAL_MODEL=DEMO_MODEL)


def product_environment(database, password):
    env = os.environ.copy()
    env.pop("AIRC_ALLOW_TEST_DATABASES", None)
    env.update(
        DATABASE_URL=f"postgresql+psycopg://{DB_ROLE}:{password}@{HOST}:{DB_PORT}/{database}",
        AGENTS_ENABLED="true" if AGENT_DEMO else "false",
        ADMIN_ORIGIN=URL, CORS_ORIGINS=URL, API_PROXY_TARGET=API_URL,
        ADMIN_ENABLED="true", VISITOR_SYNTHETIC_ENABLED="true", ROOM_PACKAGES_LOCAL_ENABLED="true",
        REALTIME_DISPATCHER_ENABLED="true", PRODUCT_VISITOR_ENABLED="true",
        PRODUCT_QUESTIONS_ENABLED="true", PRODUCT_FEEDBACK_ENABLED="true",
        PRODUCT_REPORTS_ENABLED="true", PRODUCT_REPORTS_EXPORT_ENABLED="true",
    )
    return env


def prepare_product(database, password, env):
    run_step("Apply guarded demo migrations", [
        sys.executable, "-m", "alembic", "-x", f"confirm_catalog_database={database}", "upgrade", "head",
    ], API, env=env)
    # Only onboard an empty registry. Later starts preserve operator changes and retired revisions.
    with connect(database, password) as connection:
        verify_database(connection, database)
        has_package = connection.execute("SELECT EXISTS (SELECT 1 FROM room_package_revisions)").fetchone()[0]
    if not has_package:
        run_step("Onboard synthetic P507 R5", [
            sys.executable, "-m", "app.modules.p507_cli", "--confirm-database", database,
            "--authorize-synthetic", "p507-r5-synthetic-v1", "--onboard-bundle", BUNDLE,
            "--package-action", "activate",
        ], API, env=env)
    if AGENT_DEMO:
        run_step("Register synthetic agents", [
            sys.executable, "-m", "app.modules.agents", "p507",
        ], API, env=env)


def request_json(url):
    with HTTP.open(url, timeout=2) as response:
        return json.load(response)


def check_voice_route(registry):
    if not any(a.get("id") == "P507-GUIDE" for a in registry["agents"]):
        raise DemoError("No published P507 guide. Existing operator settings were kept.")
    payload = dict(agent_id="P507-GUIDE", room="P507", question="AC 01 giờ ổn chứ?", consent=False)
    probe = Request(URL + "/api/agents/ask", data=json.dumps(payload).encode(),
                    headers={"Content-Type": "application/json", "Origin": URL})
    with HTTP.open(probe, timeout=10) as response:
        turn = json.load(response)
    if turn.get("metrics_recorded") is not False or not turn.get("answer"):
        raise DemoError("Invalid untracked answer from P507.")
    if turn.get("status") != "ok" or turn.get("agent_id") != "P507-GUIDE":
        return "unconfirmed"
    return turn.get("analysis_path", "rules")


def product_ready():
    if any(request_json(base + "/api/ready").get("schema") != "ready" for base in (API_URL, URL)):
        return False
    if AGENT_DEMO:
        agents = request_json(URL + "/api/agents?room=P507")["agents"]
        if not isinstance(agents, list):
            raise DemoError("Invalid P507 agent registry response.")
    context = request_json(URL + "/api/v1/room-contexts/p507")
    if context.get("mapping") != "ready" or context.get("asset_revision") != "R5":
        raise DemoError("P507 R5 mapping is unavailable. The demo data was preserved. See D09.")
    if not all(context.get(f"{name}_enabled") is True for name in ("visitor", "questions", "feedback")):
        raise DemoError("The synthetic product flags are unavailable.")
    with HTTP.open(URL + "/", timeout=2) as response:
        if response.status != 200:
            return False
    with HTTP.open(URL + "/p507-r5-assets/P507_R5_PROPOSAL.glb", timeout=2) as response:
        return response.read(4) == b"glTF"


class JobLimits(ctypes.Structure):
    # JOBOBJECT_EXTENDED_LIMIT_INFORMATION, including the basic limits and I/O counters.
    _fields_ = [
        ("process_time", ctypes.c_int64), ("job_time", ctypes.c_int64),
        ("flags", wintypes.DWORD), ("min_working_set", ctypes.c_size_t),
        ("max_working_set", ctypes.c_size_t), ("active_limit", wintypes.DWORD),
        ("affinity", ctypes.c_size_t), ("priority", wintypes.DWORD),
        ("scheduling", wintypes.DWORD), ("io", ctypes.c_uint64 * 6),
        ("memory", ctypes.c_size_t * 4),
    ]


def contain_processes():
    # The supervisor joins this job before creating children. The OS cleans up the
    # exact process tree if the supervisor dies. A normal stop shuts down PostgreSQL first.
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    create = kernel.CreateJobObjectW
    create.argtypes = [wintypes.LPVOID, wintypes.LPCWSTR]
    create.restype = wintypes.HANDLE
    close = kernel.CloseHandle
    close.argtypes = [wintypes.HANDLE]
    set_limits = kernel.SetInformationJobObject
    set_limits.argtypes = [wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD]
    assign = kernel.AssignProcessToJobObject
    assign.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    kernel.GetCurrentProcess.restype = wintypes.HANDLE
    job = create(None, None)
    if not job:
        raise ctypes.WinError(ctypes.get_last_error())
    limits = JobLimits()
    limits.flags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not set_limits(job, 9, ctypes.byref(limits), ctypes.sizeof(limits)) or not assign(job, kernel.GetCurrentProcess()):
        error = ctypes.get_last_error()
        close(job)
        raise ctypes.WinError(error)
    # Keep this non-inheritable kernel handle open until supervisor exit.


def start_api(env):
    import uvicorn

    os.environ.update(env)
    os.environ.pop("AIRC_ALLOW_TEST_DATABASES", None)
    sys.path.insert(0, str(API))
    from app.core.config import Settings
    from app.main import create_app

    app = create_app(Settings(_env_file=None))
    server = uvicorn.Server(uvicorn.Config(
        app, host=HOST, port=API_PORT, proxy_headers=False, timeout_graceful_shutdown=6,
    ))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    return server, thread


def supervise():
    with lock("supervisor.lock") as acquired:
        if not acquired:
            raise DemoError("Another AIRC demo supervisor is already running.")
        postgres = frontend = api = thread = pg = None
        failure = None
        try:
            contain_processes()
            node, npm, pg = preflight()
            frontend_env = {**os.environ, "API_PROXY_TARGET": API_URL, "VITE_TEST_DIAGNOSTICS": "0"}
            frontend_env["VITE_AIRC_AGENTS"] = "1" if AGENT_DEMO else "0"
            frontend_env.pop("DATABASE_URL", None)
            if PROVIDER:
                run_step("Check the P507 client", [
                    node, WEB / "node_modules/typescript/bin/tsc", "--noEmit",
                ], WEB, env=frontend_env)
                run_step("Build the voice preview", [
                    node, VITE, "build", "--configLoader", "runner", "--mode", "p507-local",
                    "--outDir", "dist-p507-local",
                ], WEB, env=frontend_env)
            else:
                run_step("Build the P507 preview", [
                    npm, "run", "build:p507-local", "--prefix", "apps/web",
                ], env=frontend_env)
            if STOP.exists():
                raise DemoError("Startup stopped.")
            database, password = database_config(pg)
            with (DEMO / "postgres.log").open("ab") as log:
                postgres = subprocess.Popen([
                    pg / "postgres.exe", "-D", DATA, "-h", HOST, "-p", str(DB_PORT),
                    "-c", "unix_socket_directories=",
                ], cwd=DEMO, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT)
            prepare_database(postgres, database, password)
            env = product_environment(database, password)
            if PROVIDER:
                sys.path.insert(0, str(API))
                configure_provider(env)
            prepare_product(database, password, env)
            api, thread = start_api(env)
            with (DEMO / "frontend.log").open("wb") as log:
                frontend = subprocess.Popen([
                    node, VITE, "preview", *(["--configLoader", "runner"] if PROVIDER else []),
                    "--mode", "p507-local", "--outDir", "dist-p507-local",
                    "--host", HOST, "--port", str(WEB_PORT), "--strictPort",
                ], cwd=WEB, env=frontend_env, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT)

            def ready():
                if frontend.poll() is not None or not thread.is_alive():
                    raise DemoError("API or frontend exited. Check the launcher and frontend logs.")
                return bool(api.started) and product_ready()

            wait_until("The AIRC product", ready)
            status = {"phase": "ready", "pid": os.getpid()}
            if PROVIDER:
                registry = request_json(URL + "/api/agents?room=P507")
                status.update(requested=PROVIDER, mode=registry["provider_mode"],
                              probe=check_voice_route(registry))
            write_json(STATUS, status)
            while not STOP.exists():
                if postgres.poll() is not None or frontend.poll() is not None or not thread.is_alive():
                    raise DemoError("A demo service exited unexpectedly. See the launcher logs.")
                time.sleep(0.25)
        except DemoError as error:
            failure = str(error)
        except Exception:  # noqa: BLE001 - Report unexpected service errors before cleanup.
            traceback.print_exc()
            failure = f"The demo could not start or continue. See {DEMO / 'launcher.log'}."
        finally:
            if frontend is not None and frontend.poll() is None:
                try:
                    frontend.terminate()
                    frontend.wait(timeout=5)
                except (OSError, subprocess.TimeoutExpired):
                    failure = f"Vite did not stop cleanly. See {DEMO / 'frontend.log'}."
            if api is not None:
                api.should_exit = True
                thread.join(timeout=8)
                if thread.is_alive():
                    failure = f"API shutdown timed out. See {DEMO / 'launcher.log'}."
            if postgres is not None and postgres.poll() is None:
                if postmaster_pid() == postgres.pid:
                    try:
                        run_step("Stop dedicated demo PostgreSQL", [
                            pg / "pg_ctl.exe", "-D", DATA, "-m", "fast", "-w", "-t", "20", "stop",
                        ], DEMO, timeout=22)
                        postgres.wait(timeout=5)
                    except (DemoError, subprocess.TimeoutExpired):
                        failure = f"PostgreSQL did not shut down cleanly. See {DEMO / 'postgres.log'}."
                else:
                    failure = "PostgreSQL did not report the managed PID. See the demo logs."
            write_json(STATUS, {"phase": "error", "message": failure} if failure else {"phase": "stopped"})


def show_site(open_browser, *, refresh=False):
    target = URL + "/visit/p507" if PROVIDER else URL
    if PROVIDER:
        status = read_status()
        mode, probe = status["mode"], status["probe"]
        if refresh:
            registry = request_json(URL + "/api/agents?room=P507")
            mode, probe = registry["provider_mode"], check_voice_route(registry)
        print(f"PostgreSQL + R5 ready. Mode: {mode}. AC 01 probe: {probe}.")
        if probe == "unconfirmed":
            print("Check the published AC 01 profile and its current status before the demo.")
        elif PROVIDER == "ollama" and probe != "llm":
            print("LLM not confirmed. Check local Ollama, run ollama pull qwen2.5:0.5b and restart.")
    print(f"AIRC: {target}\nAdmin: {URL}/admin")
    if open_browser:
        try:
            os.startfile(target)
        except OSError:
            print("Could not open the default browser. Use the URL above.")


def start(open_browser):
    if supervisor_running():
        if PROVIDER and read_status().get("requested") != PROVIDER:
            raise DemoError("Stop the previous P507 voice preview before changing provider.")
        if read_status().get("phase") != "ready" or not product_ready():
            raise DemoError("The managed demo is not ready. Check the logs or run stop before retrying.")
        show_site(open_browser, refresh=True)
        return
    if not API_PYTHON.is_file():
        raise DemoError("API Python missing at .local/api-venv/Scripts/python.exe. Set up Python 3.13 per D09.")
    STOP.unlink(missing_ok=True)
    write_json(STATUS, {"phase": "starting"})
    print(f"Starting AIRC demo. Log: {DEMO / 'launcher.log'}", flush=True)
    with (DEMO / "launcher.log").open("wb") as log:
        process = subprocess.Popen(
            [API_PYTHON, Path(__file__).resolve(), "_serve"], cwd=ROOT,
            stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
            creationflags=subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP,
        )
    deadline = time.monotonic() + START_TIMEOUT
    while time.monotonic() < deadline:
        status = read_status()
        if status.get("phase") == "ready" and supervisor_running():
            show_site(open_browser)
            return
        if status.get("phase") == "error":
            raise DemoError(status["message"])
        if process.poll() is not None:
            raise DemoError(f"Demo supervisor exited. See {DEMO / 'launcher.log'}.")
        time.sleep(0.25)
    STOP.touch()
    raise DemoError(f"Startup timed out. Requested shutdown. See {DEMO / 'launcher.log'}.")


def stop():
    if not supervisor_running():
        print("AIRC demo is stopped.")
        return
    STOP.touch()
    deadline = time.monotonic() + STOP_TIMEOUT
    while time.monotonic() < deadline:
        if not supervisor_running():
            status = read_status()
            if status.get("phase") == "error":
                raise DemoError(status["message"])
            print("AIRC demo stopped. PostgreSQL data was kept.")
            return
        time.sleep(0.25)
    raise DemoError(f"Shutdown is still pending. See {DEMO / 'launcher.log'}.")


def provision_admin(username):
    database, password = database_config()
    with connect(database, password) as connection:
        verify_database(connection, database)
    return subprocess.run([
        sys.executable, "-m", "app.modules.admin_bootstrap",
        "--confirm-database", database, "--username", username,
    ], cwd=API, env=product_environment(database, password), check=False).returncode


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("start", "stop", "admin"))
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--username", default="demo_operator")
    worker = sys.argv[1] if len(sys.argv) > 1 else None
    args = None if worker in {"_serve", "_admin"} else parser.parse_args()
    if os.name != "nt":
        parser.error("This launcher is for Windows.")
    try:
        if PROVIDER not in {"", "words", "ollama"}:
            raise DemoError("Use words or ollama for AIRC_P507_PROVIDER.")
        if DEMO.resolve() != DEMO or DATA.resolve() != DATA:
            raise DemoError("Demo storage must be at its original location and cannot be redirected.")
        DEMO.mkdir(parents=True, exist_ok=True)
        if worker == "_serve":
            supervise()
            return 0
        if worker == "_admin":
            return provision_admin(sys.argv[2])
        with lock("command.lock") as acquired:
            if not acquired:
                raise DemoError("Another AIRC demo command is running.")
            if args.command == "start":
                start(not args.no_browser)
            elif args.command == "stop":
                stop()
            else:
                if not supervisor_running() or read_status().get("phase") != "ready":
                    raise DemoError("Start the AIRC demo before provisioning Admin.")
                return subprocess.run([
                    API_PYTHON, Path(__file__).resolve(), "_admin", args.username,
                ], check=False).returncode
    except (DemoError, OSError, ValueError) as error:
        print(f"AIRC demo: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
