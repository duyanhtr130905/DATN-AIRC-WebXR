"""Tests for discovery and owned-process cleanup, not XR hardware."""
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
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
