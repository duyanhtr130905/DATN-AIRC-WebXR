"""Read-only observer used only by the isolated Linux CI-01 experiment."""
from http.client import HTTPConnection, HTTPException
from pathlib import Path
from threading import Event, Thread
import json
import os
import re
import time

LISTENING = re.compile(rb"DevTools listening on ws://127\.0\.0\.1:(\d+)/devtools/browser/")
SYSTEM = Path("/sys/fs/cgroup")


def selected_numbers(path, keys):
    try:
        return {a.rstrip(":"): int(b) for a, b, *_ in map(str.split, path.read_text().splitlines())
                if a.rstrip(":") in keys}
    except (OSError, ValueError):
        return {}


class Timeline:
    def __init__(self, output):
        self.output = output
        self.started = time.monotonic_ns()
        self.events = []
        self.done = Event()
        self.ready = Event()
        self.observer = None

    def mark(self, name, **fields):
        stamp = time.monotonic_ns()
        self.events.append({"event": name, "ms": round((stamp - self.started) / 1e6, 3), **fields})

    def resources(self, process=None):
        point = {
            "load_avg": os.getloadavg(),
            "memory_kib": selected_numbers(Path("/proc/meminfo"), {"MemTotal", "MemAvailable", "SwapFree"}),
            "cgroup_cpu": selected_numbers(SYSTEM / "cpu.stat", {"usage_usec", "nr_throttled", "throttled_usec"}),
            "cgroup_memory_events": selected_numbers(SYSTEM / "memory.events", {"high", "max", "oom", "oom_kill"}),
        }
        if process:
            try:
                fields = Path(f"/proc/{process.pid}/stat").read_text().rsplit(")", 1)[1].split()
                point["browser_cpu_ms"] = (int(fields[11]) + int(fields[12])) * 1000 / os.sysconf("SC_CLK_TCK")
                point["browser_state"] = fields[0]
                point["browser_status"] = selected_numbers(Path(f"/proc/{process.pid}/status"), {"VmRSS", "Threads"})
            except (OSError, ValueError, IndexError):
                pass
        self.mark("resource_sample", **point)

    def profile_probe(self, profile):
        mount_type = None
        longest = -1
        for line in Path("/proc/self/mountinfo").read_text().splitlines():
            left, _, right = line.partition(" - ")
            mount = left.split()[4].replace(r"\040", " ")
            if (mount == "/" or str(profile) == mount or str(profile).startswith(mount + "/")) and len(mount) > longest:
                mount_type, longest = right.split()[0], len(mount)
        fs = os.statvfs(profile)
        path = profile / ".ci01-write-probe"
        started = time.monotonic_ns()
        with path.open("xb") as stream:
            stream.write(b"ci01 sample\n")
            stream.flush()
            os.fsync(stream.fileno())
        assert path.read_bytes() == b"ci01 sample\n"
        path.unlink()
        elapsed_ms = (time.monotonic_ns() - started) / 1e6
        self.mark("profile_probe", fs_type=mount_type, free_mib=fs.f_bavail * fs.f_frsize // 2**20,
                  free_inodes=fs.f_favail, create_sync_read_unlink_ms=round(elapsed_ms, 3),
                  available_cpus=len(os.sched_getaffinity(0)),
                  session_bus_address_present=bool(os.environ.get("DBUS_SESSION_BUS_ADDRESS")),
                  system_bus_socket=Path("/run/dbus/system_bus_socket").is_socket())
        self.resources()

    def observe(self, process, active_port, stderr):
        listening_port = file_port = None
        endpoint_ok = file_seen = invalid_seen = dbus_seen = upower_seen = False
        next_resources = 0.0
        while not self.done.is_set():
            if time.monotonic() >= next_resources:
                self.resources(process)
                next_resources = time.monotonic() + 1.0
            raw = stderr.read_bytes()
            match = LISTENING.search(raw)
            if match and listening_port is None:
                listening_port = int(match.group(1))
                self.mark("stderr_listening_observed")
            if b"dbus/" in raw and not dbus_seen:
                dbus_seen = True
                self.mark("stderr_dbus_observed")
            if b"UPower" in raw and not upower_seen:
                upower_seen = True
                self.mark("stderr_upower_observed")
            if file_port is None and active_port.exists():
                if not file_seen:
                    file_seen = True
                    self.mark("port_file_seen")
                try:
                    lines = active_port.read_text(encoding="utf-8").splitlines()
                    port = int(lines[0])
                    assert 0 < port <= 65535 and lines[1].startswith("/devtools/browser/")
                except (OSError, UnicodeError, ValueError, IndexError, AssertionError) as error:
                    if not invalid_seen:
                        invalid_seen = True
                        self.mark("port_file_read_not_ready", error=type(error).__name__)
                else:
                    file_port = port
                    self.mark("port_file_parsed")
            port = file_port or listening_port
            if not endpoint_ok and port and 0 < port <= 65535:
                conn = HTTPConnection("127.0.0.1", port, timeout=0.125)
                try:
                    conn.request("GET", "/json/version")
                    response = conn.getresponse()
                    version = json.loads(response.read(8192))
                    ws_url = version.get("webSocketDebuggerUrl", "")
                    endpoint_ok = (response.status == 200 and bool(version.get("Browser"))
                                   and bool(version.get("Protocol-Version"))
                                   and ws_url.startswith(f"ws://127.0.0.1:{port}/devtools/browser/"))
                    if endpoint_ok:
                        self.mark("cdp_http_ready", browser=version["Browser"],
                                  source="file" if file_port else "stderr")
                except (OSError, HTTPException, ValueError, AttributeError):
                    pass
                finally:
                    conn.close()
            if listening_port and file_port and endpoint_ok:
                self.mark("all_readiness_signals_observed", ports_match=listening_port == file_port)
                self.ready.set()
                return
            self.done.wait(0.02)

    def start(self, process, active_port, stderr):
        self.observer = Thread(target=self.observe, args=(process, active_port, stderr), daemon=True)
        self.observer.start()

    def finish(self):
        self.done.set()
        if self.observer:
            self.observer.join(timeout=1)
            self.mark("observer_stopped", stopped=not self.observer.is_alive())
        ordered_events = sorted(self.events, key=lambda event: event["ms"])
        (self.output / "startup-timeline.json").write_text(
            json.dumps({"clock": "observed monotonic milliseconds from sample start",
                        "probe_poll_ms": 20, "events": ordered_events}, indent=2) + "\n", encoding="utf-8")
