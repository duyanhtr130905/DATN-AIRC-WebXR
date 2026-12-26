"""Tests for discovery and owned-process cleanup, not XR hardware."""
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

spec = importlib.util.spec_from_file_location("runner", Path(__file__).with_name("run_browser_smoke.py"))
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)

class RunnerTests(unittest.TestCase):
    def test_startup_failure_writes_safe_diagnostics_before_any_scenario(self):
        launch = subprocess.Popen
        child = (
            "import sys; "
            "print('DevTools listening on ws://127.0.0.1/private-path', file=sys.stderr); "
            "print('token=fixture-secret', file=sys.stderr); "
            "sys.exit(42)"
        )
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp)
            with (
                patch.object(runner, "OUT", output),
                patch.object(runner, "find_browser", return_value=sys.executable),
                patch.object(runner.shutil, "which", return_value="stub-node"),
                patch.object(runner.subprocess, "Popen", side_effect=lambda _args, **opts: launch([sys.executable, "-c", child], **opts)),
                patch.object(runner.subprocess, "run") as driver,
                patch.object(runner.sys, "stdout", io.StringIO()),
            ):
                self.assertEqual(runner.main(), 1)

            driver.assert_not_called()
            report_text = (output / "result.json").read_text(encoding="utf-8")
            self.assertIn("fixture-secret", (output / "browser-stderr.txt").read_text(encoding="utf-8"))
            self.assertNotIn("fixture-secret", report_text)
            self.assertNotIn("private-path", report_text)
            report = json.loads(report_text)
            self.assertEqual(report["status"], "FAIL")
            self.assertEqual(report["scenarios"], [])
            self.assertTrue(all(report["cleanup"].values()))
            startup = report["startup"]
            self.assertEqual(startup["outcome"], "early_exit")
            self.assertEqual(startup["exit_code_at_startup_failure"], 42)
            self.assertEqual(startup["exit_code_after_cleanup"], 42)
            self.assertIsNone(startup["devtools_active_port_observed_ms"])
            self.assertTrue(startup["launch_attempted_at_utc"].endswith("+00:00"))
            self.assertGreaterEqual(startup["elapsed_ms"], 0)
            self.assertEqual(startup["stderr"]["signals"], ["devtools_listening"])

    def test_startup_deadline_keeps_a_live_browser_out_of_scenarios(self):
        process = Mock()
        process.poll.side_effect = [None, -15, -15]
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp)
            with (
                patch.object(runner, "OUT", output),
                patch.object(runner, "find_browser", return_value="stub-chrome"),
                patch.object(runner.shutil, "which", return_value="stub-node"),
                patch.object(runner.subprocess, "Popen", return_value=process),
                patch.object(runner.subprocess, "run") as driver,
                patch.object(runner.time, "monotonic", side_effect=[100, 100, 115.001]),
                patch.object(runner.sys, "stdout", io.StringIO()),
            ):
                self.assertEqual(runner.main(), 1)

            driver.assert_not_called()
            report = json.loads((output / "result.json").read_text(encoding="utf-8"))
            self.assertEqual(report["status"], "FAIL")
            self.assertEqual(report["scenarios"], [])
            self.assertTrue(all(report["cleanup"].values()))
            startup = report["startup"]
            self.assertEqual(startup["outcome"], "timeout")
            self.assertIsNone(startup["exit_code_at_startup_failure"])
            self.assertIsNone(startup["devtools_active_port_observed_ms"])
            self.assertEqual(startup["exit_code_after_cleanup"], -15)
            self.assertEqual(startup["elapsed_ms"], 15001.0)

    def test_stderr_scan_ignores_bytes_past_the_limit(self):
        with tempfile.TemporaryDirectory() as temp:
            log = Path(temp) / "chrome-stub.log"
            log.write_bytes(b"a" * runner.STDERR_SCAN_BYTES + b"no usable sandbox")
            self.assertEqual(runner.scan_startup_stderr(log), {
                "available": True,
                "scanned_bytes": runner.STDERR_SCAN_BYTES,
                "truncated": True,
                "signals": [],
            })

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

if __name__ == "__main__":
    unittest.main()
