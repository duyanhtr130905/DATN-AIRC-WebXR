"""Tests for discovery and owned-process cleanup, not XR hardware."""
from contextlib import redirect_stdout
import importlib.util
from io import StringIO
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

spec = importlib.util.spec_from_file_location("runner", Path(__file__).with_name("run_browser_smoke.py"))
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)

class RunnerTests(unittest.TestCase):
    def test_explicit_browser_wins(self):
        self.assertEqual(runner.find_browser({"CHROME_BIN": "/custom/chrome"}, lambda _: None, lambda p: p == "/custom/chrome"), "/custom/chrome")

    def test_invalid_explicit_browser_does_not_fall_back(self):
        self.assertIsNone(runner.find_browser({"CHROME_BIN": "/missing"}, lambda _: None, lambda _: False))

    def test_path_discovery(self):
        self.assertEqual(runner.find_browser({}, lambda p: "/bin/chromium" if p == "chromium" else None, lambda _: True), "/bin/chromium")

    def test_windows_common_location(self):
        expected = str(Path("C:/Apps") / "Google/Chrome/Application/chrome.exe")
        self.assertEqual(runner.find_browser({"PROGRAMFILES": "C:/Apps"}, lambda _: None, lambda p: p == expected), expected)

    def test_no_browser(self):
        self.assertIsNone(runner.find_browser({}, lambda _: None, lambda _: False))

    def test_already_exited_process_is_not_killed(self):
        process = Mock(); process.poll.return_value = 0
        self.assertTrue(runner.stop_browser(process))
        process.kill.assert_not_called()

    def test_windows_timeout_targets_only_owned_pid(self):
        process = Mock(pid=12345)
        process.wait.side_effect = [subprocess.TimeoutExpired("owned-browser", 5), 0]
        process.poll.return_value = 0
        with patch.object(runner.os, "name", "nt"), patch.object(runner.subprocess, "run") as run:
            self.assertTrue(runner.stop_browser(process))
            self.assertEqual(run.call_args.args[0], ["taskkill", "/PID", "12345", "/T", "/F"])

    def test_timeout_terminates_only_owned_process(self):
        process = Mock(pid=12345)
        process.wait.side_effect = [subprocess.TimeoutExpired("owned-browser", 5), 0]
        process.poll.return_value = 0
        with patch.object(runner.os, "name", "posix"), patch.object(runner.os, "killpg", create=True) as killpg:
            self.assertTrue(runner.stop_browser(process))
            killpg.assert_called_once_with(12345, runner.signal.SIGTERM)

    def test_live_browser_without_devtools_port_fails_at_deadline(self):
        process = Mock(pid=12345, returncode=None)
        process.poll.side_effect = lambda: process.returncode
        process.wait.side_effect = [subprocess.TimeoutExpired("chrome-fixture", 5), -runner.signal.SIGTERM]
        clock = Mock()
        clock.monotonic.side_effect = [100.0, 115.0, 115.125, 115.125]
        fixture_stderr = b"fixture still running without DevToolsActivePort\n"

        def launch(args, *, stderr, **_options):
            profile = Path(next(arg.split("=", 1)[1] for arg in args if arg.startswith("--user-data-dir=")))
            self.assertTrue(profile.is_dir())
            self.assertFalse((profile / "DevToolsActivePort").exists())
            os.write(stderr.fileno(), fixture_stderr)
            return process

        def terminate(_pid, signal_number):
            self.assertIsNone(process.returncode)
            process.returncode = -signal_number

        owned_group = Mock(side_effect=terminate)
        posix = SimpleNamespace(name="posix", environ=os.environ, killpg=owned_group)
        with (
            tempfile.TemporaryDirectory() as directory,
            redirect_stdout(StringIO()),
            patch.object(runner, "OUT", Path(directory)),
            patch.object(runner, "os", posix),
            patch.object(runner, "time", clock),
            patch.object(runner, "find_browser", return_value="/fixture/chrome"),
            patch.object(runner.shutil, "which", return_value="/fixture/node"),
            patch.object(runner.subprocess, "Popen", side_effect=launch),
            patch.object(runner.subprocess, "run") as run_driver,
            patch.object(runner, "browser_version", return_value=None),
        ):
            self.assertEqual(runner.main(), 1)
            run_driver.assert_not_called()
            clock.sleep.assert_called_once_with(0.1)
            owned_group.assert_called_once_with(process.pid, runner.signal.SIGTERM)

            output = Path(directory)
            report = json.loads((output / "result.json").read_text(encoding="utf-8"))
            self.assertEqual((report["status"], report["scenarios"]), ("FAIL", []))
            startup = report["browser_startup"]
            self.assertEqual(startup["outcome"], "deadline")
            self.assertEqual(startup["elapsed_seconds"], 15.125)
            self.assertIsNone(startup["exit_code_before_cleanup"])
            self.assertEqual(startup["exit_code_after_cleanup"], -runner.signal.SIGTERM)
            self.assertEqual(startup["stderr_bytes"], len(fixture_stderr))
            self.assertEqual((output / "browser-stderr.txt").read_bytes(), fixture_stderr)
            self.assertEqual(
                report["cleanup"],
                {"browser_stopped": True, "server_closed": True, "temporary_profile_removed": True},
            )
            self.assertEqual(list(output.glob("profile-*")), [])
            self.assertFalse((output / "checker-390.png").exists())

    @unittest.skipUnless(sys.platform.startswith("linux"), "Linux executable fixture")
    def test_early_exit_records_version_stderr_and_owned_cleanup(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            fixture_runner = root / "tools/webxr-capability-check/tests/run_browser_smoke.py"
            fixture_runner.parent.mkdir(parents=True)
            shutil.copyfile(runner.__file__, fixture_runner)
            browser = root / "chrome-fixture"
            browser.write_text(
                "#!/bin/sh\n"
                'if [ "$1" = "--version" ]; then echo "Google Chrome 1.2.3.4"; exit 0; fi\n'
                'echo "injected startup failure" >&2\n'
                "exit 42\n",
                encoding="utf-8",
            )
            browser.chmod(0o700)
            env = os.environ | {"CHROME_BIN": str(browser)}
            result = subprocess.run(
                [sys.executable, str(fixture_runner)], env=env,
                capture_output=True, text=True, encoding="utf-8", timeout=30, check=False,
            )
            self.assertEqual(result.returncode, 1, result.stderr)
            output = root / ".local/browser-smoke"
            report = json.loads((output / "result.json").read_text(encoding="utf-8"))
            self.assertEqual((report["status"], report["scenarios"]), ("FAIL", []))
            startup = report["browser_startup"]
            self.assertEqual(startup["outcome"], "early_exit")
            self.assertEqual(startup["executable"], str(browser))
            self.assertEqual(startup["version"], "1.2.3.4")
            self.assertEqual(startup["exit_code_before_cleanup"], 42)
            self.assertEqual(startup["exit_code_after_cleanup"], 42)
            self.assertTrue(all(report["cleanup"].values()), report["cleanup"])
            self.assertEqual(list(output.glob("profile-*")), [])
            stderr = (output / "browser-stderr.txt").read_bytes()
            self.assertEqual(stderr, b"injected startup failure\n")
            self.assertEqual(startup["stderr_bytes"], len(stderr))

if __name__ == "__main__":
    unittest.main()
