"""End-to-end tests for the ClearSpace WebView2 JSON API bridge."""

from __future__ import annotations

import json
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from clearspace.db import ClearSpaceDB
from clearspace.webui.api import ClearSpaceAPI


class TestWebUIAPI(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.db = ClearSpaceDB(self.root / "api_test.db")
        self.api = ClearSpaceAPI(
            db=self.db,
            quarantine_dir=self.root / "quarantine",
            demo_dir=self.root / "demo",
            start_in_demo=True,
        )

    def tearDown(self) -> None:
        self.api.close()
        self._tmp.cleanup()

    def _wait_idle(self, timeout: float = 10.0) -> dict:
        deadline = time.time() + timeout
        while time.time() < deadline:
            st = self.api.get_scan_status()
            if not st["busy"]:
                return st
            time.sleep(0.05)
        self.fail("Background scan did not finish in time")

    def test_bootstrap_theme_and_json_serializable(self) -> None:
        boot = self.api.get_bootstrap()
        json.dumps(boot)
        self.assertTrue(boot["demo_mode"])
        self.assertEqual(boot["theme"], "Light")
        self.assertIn("platform_info", boot)
        self.assertIn(boot["platform_info"]["os"], ("windows", "macos", "linux"))
        res = self.api.set_theme("Dark")
        self.assertTrue(res["ok"])
        self.assertEqual(self.api.get_theme(), "Dark")

    def test_check_for_updates_mocked(self) -> None:
        import io
        fake_resp = io.BytesIO(json.dumps({
            "tag_name": "v9.9.9",
            "html_url": "https://github.com/ohenemanaf/clearspace/releases/tag/v9.9.9",
        }).encode("utf-8"))
        fake_resp.__enter__ = lambda s: s
        fake_resp.__exit__ = lambda *args: False
        with patch("urllib.request.urlopen", return_value=fake_resp):
            upd = self.api.check_for_updates()
        self.assertTrue(upd["ok"])
        self.assertTrue(upd["update_available"])
        self.assertEqual(upd["latest_version"], "9.9.9")
        blocked = self.api.open_external_url("https://example.com/bad")
        self.assertFalse(blocked["ok"])

    def test_full_scan_analyzer_duplicates_and_recovery(self) -> None:
        started = self.api.start_full_scan()
        self.assertTrue(started["ok"])
        st = self._wait_idle()
        self.assertIsNone(st["last_error"])

        dash = self.api.get_dashboard_data()
        json.dumps(dash)
        self.assertTrue(dash["has_scan"])
        self.assertGreater(dash["kpis"]["files_scanned"], 10)
        self.assertGreater(dash["kpis"]["duplicate_count"], 0)
        self.assertGreater(dash["kpis"]["recoverable_bytes"], 0)

        for tab in ("files", "folders", "types"):
            data = self.api.get_analyzer_data(tab=tab, sort_by="name", desc=False, query="", page=0, page_size=50)
            json.dumps(data)
            self.assertTrue(data["has_scan"])
            self.assertGreater(len(data["items"]), 0)

        dups = self.api.get_duplicates_data()
        json.dumps(dups)
        self.assertGreaterEqual(dups["group_count"], 2)

        rec = self.api.get_recovery_data("All")
        json.dumps(rec)
        self.assertGreater(rec["total_count"], 4)

        # Quarantine & restore round-trip on first Temporary Files candidate
        temp_cand = next(c for c in rec["candidates"] if c["reason_category"] == "Temporary Files")
        q_res = self.api.execute_quarantine([temp_cand["path"]], reason="API test")
        self.assertTrue(q_res["ok"])
        self.assertEqual(q_res["moved_count"], 1)
        self.assertFalse(Path(temp_cand["path"]).exists())

        act = self.api.get_activity_data()
        json.dumps(act)
        q_item = next(r for r in act["quarantine_items"] if r["status"] == "quarantined")
        rest = self.api.restore_quarantine_item(q_item["id"])
        self.assertTrue(rest["ok"])
        self.assertTrue(Path(temp_cand["path"]).exists())

    def test_organizer_preview_execute_and_recycle(self) -> None:
        prev = self.api.get_organizer_preview("Downloads")
        json.dumps(prev)
        self.assertTrue(prev["ok"])
        self.assertGreater(len(prev["actions"]), 5)

        first_src = prev["actions"][0]["source_path"]
        exec_res = self.api.execute_organizer([first_src])
        self.assertTrue(exec_res["ok"])
        self.assertEqual(exec_res["moved_count"], 1)

        sample = self.api.demo_paths["Temp"] / "api_recycle_test.tmp"
        sample.write_bytes(b"TEST1234" * 20)
        with patch("clearspace.recovery.send2trash") as mock_trash:
            r_res = self.api.execute_recycle([str(sample)], reason="API recycle test")
        mock_trash.assert_called_once_with(str(sample))
        self.assertTrue(r_res["ok"])
        self.assertEqual(r_res["deleted_count"], 1)

    def test_preview_image_and_text(self) -> None:
        img_prev = self.api.preview_file(str(self.api.demo_paths["Downloads"] / "screenshot_sample.png"))
        self.assertTrue(img_prev["ok"])
        self.assertEqual(img_prev["preview_kind"], "image")
        self.assertEqual(img_prev["dimensions"], "640 × 400 px")
        self.assertTrue(img_prev["preview_data"].startswith("data:image/png;base64,"))

        txt_prev = self.api.preview_file(str(self.api.demo_paths["Downloads"] / "meeting_notes.txt"))
        self.assertTrue(txt_prev["ok"])
        self.assertEqual(txt_prev["preview_kind"], "text")
        self.assertIn("ClearSpace", txt_prev["preview_data"])
        self.assertGreaterEqual(txt_prev["line_count"], 3)

        zip_prev = self.api.preview_file(str(self.api.demo_paths["Downloads"] / "old_project_archive.zip"))
        self.assertTrue(zip_prev["ok"])
        self.assertEqual(zip_prev["preview_kind"], "archive")
        self.assertEqual(zip_prev["archive_total"], 2)

    def test_v2_treemap_dev_caches_search_and_cross_compare(self) -> None:
        self.assertTrue(self.api.start_full_scan()["ok"])
        self._wait_idle()

        # Multi-drive + scan history
        dash = self.api.get_dashboard_data()
        self.assertGreaterEqual(len(dash["drives"]), 1)
        self.assertGreaterEqual(len(dash["scan_history"]), 1)

        # Treemap root & drill-down
        tm_root = self.api.get_treemap_data()
        json.dumps(tm_root)
        self.assertTrue(tm_root["has_scan"])
        self.assertGreaterEqual(len(tm_root["nodes"]), 2)
        dl_node = next(n for n in tm_root["nodes"] if n["name"] == "Downloads")
        tm_dl = self.api.get_treemap_data(dl_node["path"])
        json.dumps(tm_dl)
        self.assertGreater(len(tm_dl["nodes"]), 5)
        self.assertEqual(len(tm_dl["breadcrumbs"]), 2)

        # Global search (Ctrl+K)
        sr = self.api.global_search("banner")
        json.dumps(sr)
        self.assertGreaterEqual(len(sr["items"]), 2)

        # Dev caches in Demo Sandbox
        dc = self.api.get_dev_caches()
        json.dumps(dc)
        self.assertEqual(len(dc["dev_caches"]), 1)

        # Cross-folder duplicate compare (Downloads vs Documents)
        res = self.api.start_cross_folder_duplicate_scan(
            str(self.api.demo_paths["Downloads"]),
            str(self.api.demo_paths["Documents"]),
        )
        self.assertTrue(res["ok"])
        self._wait_idle()
        dups = self.api.get_duplicates_data()
        self.assertGreaterEqual(dups["group_count"], 2)
        self.assertIn("Cross-folder", dups["scope_label"])

    def test_v3_settings_cache_hydration_and_compare_images(self) -> None:
        # Settings round-trip
        s = self.api.get_settings()
        self.assertEqual(s["large_file_mb"], 50)
        upd = self.api.update_settings({
            "large_file_mb": 100,
            "old_download_days": 60,
            "organize_by_date": True,
            "ignore_extensions": ".lnk, .url, .dat",
        })
        self.assertTrue(upd["ok"])
        self.assertEqual(upd["settings"]["large_file_mb"], 100)
        self.assertTrue(upd["settings"]["organize_by_date"])

        # Side-by-side duplicate image compare
        img_a = str(self.api.demo_paths["Documents"] / "vacation_banner.png")
        img_b = str(self.api.demo_paths["Downloads"] / "vacation_banner_copy.png")
        cmp_res = self.api.compare_images(img_a, img_b)
        json.dumps(cmp_res)
        self.assertTrue(cmp_res["ok"])
        self.assertTrue(cmp_res["identical_bytes"])
        self.assertTrue(cmp_res["a"]["thumb"].startswith("data:image/png;base64,"))
        self.assertTrue(cmp_res["b"]["thumb"].startswith("data:image/png;base64,"))

        # Scan -> save persistent cache -> hydrate fresh API instance against same DB
        self.assertTrue(self.api.start_full_scan()["ok"])
        self._wait_idle()
        expected_files = self.api.get_dashboard_data()["kpis"]["files_scanned"]
        self.assertGreater(expected_files, 10)

        fresh_api = ClearSpaceAPI(
            db=self.db,
            quarantine_dir=self.root / "quarantine",
            demo_dir=self.root / "demo",
            start_in_demo=True,
        )
        fresh_dash = fresh_api.get_dashboard_data()
        json.dumps(fresh_dash)
        self.assertTrue(fresh_dash["has_scan"])
        self.assertTrue(bool(fresh_dash["cached_at_label"]))
        self.assertEqual(fresh_dash["kpis"]["files_scanned"], expected_files)
        self.assertGreaterEqual(len(fresh_dash["insights"]), 1)
        self.assertGreaterEqual(fresh_api.get_duplicates_data()["group_count"], 2)
        self.assertTrue(fresh_api.get_treemap_data()["has_scan"])

        cleared = fresh_api.clear_scan_cache()
        self.assertTrue(cleared["ok"])
        self.assertFalse(fresh_api.get_dashboard_data()["has_scan"])

    def test_v3_charts_data_and_recovery_bytes(self) -> None:
        self.assertTrue(self.api.start_full_scan()["ok"])
        self._wait_idle()

        charts = self.api.get_charts_data()
        json.dumps(charts)
        self.assertTrue(charts["has_scan"])
        self.assertGreater(len(charts["sunburst"]), 2)
        self.assertEqual(len(charts["age_buckets"]), 5)
        self.assertEqual(len(charts["size_buckets"]), 5)
        self.assertGreater(len(charts["top_folders"]), 0)
        # Sums across buckets must match total scanned bytes exactly
        self.assertEqual(sum(b["bytes"] for b in charts["age_buckets"]), charts["total_bytes"])
        self.assertEqual(sum(b["bytes"] for b in charts["size_buckets"]), charts["total_bytes"])
        self.assertEqual(sum(s["bytes"] for s in charts["sunburst"]), charts["total_bytes"])

        rec = self.api.get_recovery_data("All")
        json.dumps(rec)
        self.assertGreaterEqual(len(rec["category_bytes"]), 2)
        self.assertTrue(any(cb["category"] == "Dev & App Caches" for cb in rec["category_bytes"]))


if __name__ == "__main__":
    unittest.main()
