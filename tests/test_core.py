"""Unit and integration tests for ClearSpace core modules."""

from __future__ import annotations

import os
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from clearspace.config import TRASH_NAME
from clearspace.db import ClearSpaceDB
from clearspace.duplicates import DuplicateFinder
from clearspace.organizer import FolderOrganizer
from clearspace.recovery import SpaceRecoveryEngine
from clearspace.safety import (
    calculate_recoverable_bytes,
    is_protected_macos_path,
    is_protected_path,
    is_symlink_or_junction,
    unique_destination_path,
)
from clearspace.sandbox_demo import create_demo_sandbox
from clearspace.scanner import StorageScanner, get_drive_info, list_drives


class TestSafety(unittest.TestCase):
    def test_protected_paths(self) -> None:
        self.assertTrue(is_protected_path(Path(r"C:\\")))
        self.assertTrue(is_protected_path(Path(r"C:\Windows")))
        self.assertTrue(is_protected_path(Path(r"C:\Windows\System32")))
        self.assertTrue(is_protected_path(Path(r"C:\Program Files\Git")))
        self.assertTrue(is_protected_path(Path(r"C:\Program Files (x86)")))
        self.assertTrue(is_protected_path(Path(r"C:\Users\ohene\AppData\Local\Programs\Ollama")))
        self.assertFalse(is_protected_path(Path.home() / "Downloads" / "sample.zip"))

    def test_macos_protected_paths(self) -> None:
        self.assertTrue(is_protected_macos_path("/System/Library"))
        self.assertTrue(is_protected_macos_path("/Applications/Safari.app"))
        self.assertTrue(is_protected_macos_path("/usr/local"))
        self.assertTrue(is_protected_macos_path("/Volumes"))
        self.assertTrue(is_protected_macos_path("/Users/alex/Library/Application Support/Slack"))
        self.assertTrue(is_protected_macos_path("/Users/alex/Library/Keychains"))
        self.assertTrue(is_protected_macos_path("/var"))
        self.assertTrue(is_protected_macos_path("/var/db"))
        self.assertTrue(is_protected_macos_path("/var/folders"))
        self.assertTrue(is_protected_macos_path("/private/etc/hosts"))
        self.assertTrue(is_protected_macos_path("/private/var/db"))
        self.assertTrue(is_protected_macos_path("/private/var/folders"))
        self.assertTrue(is_protected_path("/var"))
        self.assertTrue(is_protected_path("/var/db"))
        self.assertTrue(is_protected_path("/var/folders"))
        self.assertTrue(is_protected_path("/private/etc/hosts"))
        self.assertTrue(is_protected_path("/private/var/db"))
        self.assertTrue(is_protected_path("/private/var/folders"))
        self.assertFalse(is_protected_macos_path("/Users/alex/Downloads/report.pdf"))
        self.assertFalse(is_protected_macos_path("/Volumes/ExternalSSD/Photos"))
        self.assertFalse(is_protected_macos_path("/var/folders/td/abc/T/demo/Downloads/file.txt"))
        self.assertFalse(is_protected_macos_path("/private/var/folders/td/abc/T/demo/Downloads"))
        self.assertFalse(is_protected_macos_path("/tmp/clearspace_test/file.txt"))
        self.assertFalse(is_protected_path("/var/folders/td/abc/T/demo/Downloads/file.txt"))
        self.assertFalse(is_protected_path("/private/var/folders/td/abc/T/demo/Downloads"))
        self.assertFalse(is_protected_path("/tmp/clearspace_test/file.txt"))

    def test_unique_destination_avoids_overwrite(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            existing = base / "report.pdf"
            existing.write_bytes(b"first")
            cand = unique_destination_path(existing)
            self.assertEqual(cand.name, "report (1).pdf")
            cand.write_bytes(b"second")
            cand2 = unique_destination_path(existing)
            self.assertEqual(cand2.name, "report (2).pdf")

    def test_calculate_recoverable_no_double_count(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            total = calculate_recoverable_bytes([
                (base / "dup.exe", 1000),
                (base / "sub" / ".." / "dup.exe", 1000),
                (base / "other.zip", 500),
            ])
            self.assertEqual(total, 1500)
        if os.name == "nt":
            win_total = calculate_recoverable_bytes([
                (r"C:\Users\Test\Downloads\dup.exe", 1000),
                (r"c:\users\test\downloads\DUP.EXE", 1000),
                (r"C:\Users\Test\Downloads\other.zip", 500),
            ])
            self.assertEqual(win_total, 1500)

    def test_symlink_or_junction_flag_on_regular_file(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            f = Path(td) / "regular.txt"
            f.write_text("hello", encoding="utf-8")
            self.assertFalse(is_symlink_or_junction(f))


class TestEndToEndWorkflows(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.db = ClearSpaceDB(self.root / "test.db")
        self.quarantine_dir = self.root / "quarantine"
        self.demo_paths = create_demo_sandbox(self.root / "demo", reset=True)

    def tearDown(self) -> None:
        self.db.close()
        self._tmp.cleanup()

    def test_drive_info(self) -> None:
        info = get_drive_info()
        self.assertGreater(info.total_bytes, 0)
        self.assertGreaterEqual(info.free_bytes, 0)
        drives = list_drives()
        self.assertGreaterEqual(len(drives), 1)

    def test_scanner_and_cancellation(self) -> None:
        scanner = StorageScanner()
        res = scanner.scan(
            roots=[
                self.demo_paths["Downloads"],
                self.demo_paths["Desktop"],
                self.demo_paths["Documents"],
            ],
            large_file_threshold=5 * 1024 * 1024,
        )
        self.assertFalse(res.cancelled)
        self.assertGreater(res.total_files, 10)
        self.assertGreater(res.total_bytes, 10 * 1024 * 1024)
        self.assertGreaterEqual(len(res.large_files), 1)
        self.assertIn("Documents", res.category_stats)
        self.assertIn("Images", res.category_stats)

        # Immediate cancellation
        cancel = threading.Event()
        cancel.set()
        cancelled_res = scanner.scan(roots=[self.demo_paths["Downloads"]], cancel_event=cancel)
        self.assertTrue(cancelled_res.cancelled)
        self.assertEqual(cancelled_res.total_files, 0)

    def test_duplicate_finder_sha256_and_original_preservation(self) -> None:
        scanner = StorageScanner()
        res = scanner.scan(
            roots=[
                self.demo_paths["Downloads"],
                self.demo_paths["Desktop"],
                self.demo_paths["Documents"],
            ],
        )
        finder = DuplicateFinder()
        groups = finder.find_duplicates(res.files)
        self.assertGreaterEqual(len(groups), 2)

        for g in groups:
            originals = [f for f in g.files if f.is_original]
            self.assertEqual(len(originals), 1)
            # Never auto-select any copy for deletion
            self.assertTrue(all(not f.selected for f in g.files))
            self.assertEqual(g.recoverable_bytes, g.size * (len(g.files) - 1))

    def test_folder_organizer_preview_collision_move_and_restore(self) -> None:
        dl = self.demo_paths["Downloads"]
        org = FolderOrganizer()
        actions = org.preview_organization(dl)
        self.assertGreater(len(actions), 5)

        cats_seen = {a.category for a in actions}
        for expected in ("Documents", "Images", "Videos", "Audio", "Archives", "Installers", "Other"):
            self.assertIn(expected, cats_seen)

        # Verify collision rename for screenshot_sample.png
        ss_actions = [a for a in actions if a.source_path.name == "screenshot_sample.png"]
        self.assertEqual(len(ss_actions), 1)
        self.assertTrue(ss_actions[0].will_rename)
        self.assertEqual(ss_actions[0].destination_path.name, "screenshot_sample (1).png")

        moved, errors = org.execute_organization(actions, self.db)
        self.assertEqual(errors, [])
        self.assertEqual(moved, len(actions))

        # Restore one organized file back to Downloads root
        records = self.db.get_quarantine_items(status="organized")
        self.assertEqual(len(records), moved)
        engine = SpaceRecoveryEngine()
        ok, msg = engine.restore_item(records[0], self.db)
        self.assertTrue(ok, msg)
        self.assertTrue(Path(records[0].original_path).exists())

    def test_space_recovery_no_double_counting_and_quarantine_restore(self) -> None:
        scanner = StorageScanner()
        res = scanner.scan(
            roots=[
                self.demo_paths["Downloads"],
                self.demo_paths["Desktop"],
                self.demo_paths["Documents"],
            ],
            large_file_threshold=5 * 1024 * 1024,
        )
        dups = DuplicateFinder().find_duplicates(res.files)
        engine = SpaceRecoveryEngine()
        cands, recoverable = engine.scan_candidates(
            scan_result=res,
            duplicate_groups=dups,
            temp_dir=self.demo_paths["Temp"],
            downloads_dir=self.demo_paths["Downloads"],
            demo_mode=True,
        )
        # Ensure unique paths (zero double-counting)
        norm_paths = [os.path.normcase(str(c.path)) for c in cands]
        self.assertEqual(len(norm_paths), len(set(norm_paths)))
        self.assertEqual(recoverable, sum(c.size for c in cands))

        # Personal docs must NEVER appear as cleanup candidates
        names = {c.name for c in cands}
        self.assertNotIn("personal_resume_2026.docx", names)
        self.assertNotIn("tax_records_2026.pdf", names)

        # Should find Temp, Installers, Large Unused Downloads, Duplicate Copies, Safe Leftovers
        categories = {c.reason_category for c in cands}
        self.assertIn("Temporary Files", categories)
        self.assertIn("Old Installers", categories)
        self.assertIn("Duplicate Copies", categories)
        self.assertIn("Safe Leftovers", categories)

        # Quarantine & restore round-trip on a temp file
        target_cand = next(c for c in cands if c.reason_category == "Temporary Files")
        orig_bytes = target_cand.path.read_bytes()
        moved, moved_bytes, errors = engine.quarantine_files(
            [target_cand.path], self.db, self.quarantine_dir, reason="Unit test"
        )
        self.assertEqual(errors, [])
        self.assertEqual(moved, 1)
        self.assertEqual(moved_bytes, len(orig_bytes))
        self.assertFalse(target_cand.path.exists())

        q_recs = self.db.get_quarantine_items(status="quarantined")
        self.assertEqual(len(q_recs), 1)
        ok, _ = engine.restore_item(q_recs[0], self.db)
        self.assertTrue(ok)
        self.assertTrue(target_cand.path.exists())
        self.assertEqual(target_cand.path.read_bytes(), orig_bytes)

    def test_send_to_recycle_bin_records_activity(self) -> None:
        sample = self.demo_paths["Temp"] / "mock_recycle.tmp"
        sample.write_bytes(b"RECYCLE-TEST" * 100)
        engine = SpaceRecoveryEngine()
        with patch("clearspace.recovery.send2trash") as mock_trash:
            deleted, deleted_bytes, errors = engine.send_files_to_recycle_bin(
                [sample], self.db, reason="Unit test recycle"
            )
        mock_trash.assert_called_once_with(str(sample))
        self.assertEqual(errors, [])
        self.assertEqual(deleted, 1)
        self.assertEqual(deleted_bytes, 1200)
        acts = self.db.get_recent_activities(limit=5)
        self.assertEqual(acts[0].action_type, f"Send to {TRASH_NAME}")

    def test_sqlite_settings_and_snapshot(self) -> None:
        self.db.set_setting("appearance_mode", "Dark")
        self.assertEqual(self.db.get_setting("appearance_mode"), "Dark")
        self.db.save_scan_snapshot("Demo", 25, 102400, 3, 2048, 2, 4096, drive_free_bytes=50_000_000)
        self.db.save_scan_snapshot("Demo", 24, 98000, 2, 1024, 2, 3072, drive_free_bytes=52_000_000)
        snap = self.db.get_latest_snapshot()
        self.assertIsNotNone(snap)
        assert snap is not None
        self.assertEqual(snap["total_files"], 24)
        self.assertEqual(snap["drive_free_bytes"], 52_000_000)
        hist = self.db.get_scan_history(limit=10)
        self.assertEqual(len(hist), 2)
        self.assertEqual(hist[0]["drive_free_bytes"], 50_000_000)
        self.assertEqual(hist[1]["drive_free_bytes"], 52_000_000)

    def test_dev_caches_and_restore_batch(self) -> None:
        engine = SpaceRecoveryEngine()
        caches = engine.scan_dev_caches(demo_mode=True, demo_caches_dir=self.demo_paths["Caches"])
        self.assertEqual(len(caches), 1)
        self.assertGreater(caches[0].size, 1024 * 1024)

        dl = self.demo_paths["Downloads"]
        org = FolderOrganizer()
        actions = org.preview_organization(dl)[:3]
        moved, errs = org.execute_organization(actions, self.db)
        self.assertEqual(errs, [])
        self.assertEqual(moved, 3)

        batch_id = self.db.get_quarantine_items(status="organized")[0].batch_id
        restored, r_bytes, r_errs = engine.restore_batch(batch_id, self.db)
        self.assertEqual(r_errs, [])
        self.assertEqual(restored, 3)
        self.assertGreater(r_bytes, 0)
        for a in actions:
            self.assertTrue(a.source_path.exists())

    def test_organizer_by_date_and_ignore_exts(self) -> None:
        dl = self.demo_paths["Downloads"]
        org = FolderOrganizer()
        actions = org.preview_organization(dl, by_date=True, extra_ignore_exts={".dat", ".csv"})
        exts = {a.source_path.suffix.lower() for a in actions}
        self.assertNotIn(".dat", exts)
        self.assertNotIn(".csv", exts)
        # Ensure dated subfolder YYYY-MM is created between category and filename
        for a in actions:
            parent_name = a.destination_path.parent.name
            self.assertRegex(parent_name, r"^\d{4}-\d{2}$")


if __name__ == "__main__":
    unittest.main()
