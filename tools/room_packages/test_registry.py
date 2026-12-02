"""Acceptance and rejection checks over the locally exported synthetic fixture."""

import copy
import os
from pathlib import Path
import unittest

from registry import ROOT, Registry, read, validate

BUNDLE = Path(os.environ.get("AIRC_ROOM_TEST_BUNDLE", ROOT / ".local/m6/test-room"))


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.package = read(BUNDLE / "room-package.json")

    def test_fixture_and_revision(self):
        registry = Registry()
        registry.register(self.package, BUNDLE)
        revised = {**self.package, "revision": "test-v2"}
        registry.register(revised, BUNDLE)
        self.assertEqual(registry.register(revised, BUNDLE), revised)
        with self.assertRaisesRegex(ValueError, "Conflicting room revision"):
            registry.register({**revised, "conditions": ["changed"]}, BUNDLE)
        revised["catalog"].clear()
        self.assertTrue(registry.packages[(self.package["room"]["id"], "test-v2")]["catalog"])
        with self.assertRaisesRegex(ValueError, "Object UUID drift"):
            registry.register({**revised, "revision": "test-v3", "catalog": {
                "TESTROOM-EQUIPMENT-01": "9cf518a7-9023-4fb2-a499-65cfd92630c9",
            }}, BUNDLE)
        self.assertEqual(len(registry.packages), 2)

    def test_invalid_package_leaves_registry_untouched(self):
        cases = [
            (("schema_version",), 2, "version"),
            (("room", "id"), "bad", "UUID"),
            (("room", "code"), "OTHER", "room mismatch"),
            (("manifest", "file"), "../asset-manifest.json", "local filename"),
            (("model", "bytes"), 1, "Size mismatch"),
            (("model", "sha256"), "0" * 64, "SHA-256 mismatch"),
            (("provenance", "registration"), "pending", "provenance"),
            (("entry_points", "start"), [99, 0, 0], "walkable"),
            (("catalog",), {}, "mapping"),
            (("interactions", "inspect"), ["TESTROOM-MISSING"], "interaction references"),
        ]
        registry = Registry()
        for keys, value, message in cases:
            with self.subTest(keys=keys):
                bad = copy.deepcopy(self.package)
                cursor = bad
                for key in keys[:-1]:
                    cursor = cursor[key]
                cursor[keys[-1]] = value
                with self.assertRaisesRegex(ValueError, message):
                    registry.register(bad, BUNDLE)
                self.assertEqual(registry.packages, {})
        registry.register(self.package, BUNDLE)

    def test_duplicate_room_code_is_rejected(self):
        registry = Registry()
        registry.register(self.package, BUNDLE)
        duplicate = copy.deepcopy(self.package)
        duplicate["room"]["id"] = "9cf518a7-9023-4fb2-a499-65cfd92630c9"
        with self.assertRaisesRegex(ValueError, "Cross-room identity"):
            registry.register(duplicate, BUNDLE)

    def test_p507_when_available(self):
        bundle = ROOT / ".local/p507-r5/served"
        if not bundle.is_dir():
            self.skipTest("Privately held R5 bundle unavailable")
        p507 = read(ROOT / "docs/m6/p507-r5-room-package.json")
        self.assertEqual(len(validate(p507, bundle)["catalog"]), 150)
        registry = Registry()
        registry.register(p507, bundle)
        registry.register(self.package, BUNDLE)
        self.assertEqual(len(registry.packages), 2)


if __name__ == "__main__":
    unittest.main()
