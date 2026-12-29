"""Unit and integration tests for ClearSpace SQLite FTS5 Instant Search."""

from __future__ import annotations

import json
import tempfile
import threading
import time
import unittest
from pathlib import Path

from clearspace.db import ClearSpaceDB
from clearspace.sandbox_demo import create_demo_sandbox
from clearspace.search_index import SearchIndex
from clearspace.webui.api import ClearSpaceAPI


class TestSearchIndex(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.demo = create_demo_sandbox(self.root / "demo", reset=True)
        # Add tricky filenames and a node_modules noise dir that must be skipped
        nm = self.demo["Downloads"] / "node_modules" / "pkg"
        nm.mkdir(parents=True, exist_ok=True)
        (nm / "ignored_bundle.js").write_text("should skip", encoding="utf-8")
        (self.demo["Downloads"] / "report (1)-v2.0.pdf").write_bytes(b"%PDF-1.4\ntest")
        (self.demo["Documents"] / "ab.txt").write_text("short name", encoding="utf-8")

        self.idx_path = self.root / "search_index.db"
        self.index = SearchIndex(self.idx_path)

    def tearDown(self) -> None:
        self.index.close()
        self._tmp.cleanup()

    def test_build_search_filters_and_persistence(self) -> None:
        summary = self.index.build_index([self.demo["root"]])
        self.assertFalse(summary["cancelled"])
        self.assertGreater(summary["total_files"], 15)
        self.assertGreater(summary["total_dirs"], 4)

        # node_modules must be skipped
        nm_hits = self.index.search("ignored_bundle")
        self.assertEqual(nm_hits["total_matches"], 0)

        # FTS5 trigram substring match
        res = self.index.search("banner")
        self.assertGreaterEqual(res["total_matches"], 3)
        self.assertLess(res["elapsed_ms"], 500)

        # Punctuation-safe FTS5 quoting
        punct = self.index.search("(1)-v2.0")
        self.assertEqual(punct["total_matches"], 1)
        self.assertEqual(punct["items"][0]["name"], "report (1)-v2.0.pdf")

        # Short 1-2 char LIKE fallback
        short = self.index.search("ab")
        self.assertTrue(any(it["name"] == "ab.txt" for it in short["items"]))

        # Inline ext: filter
        pdfs = self.index.search("ext:pdf")
        self.assertGreaterEqual(pdfs["total_matches"], 2)
        self.assertTrue(all(it["ext"] == ".pdf" for it in pdfs["items"]))

        # Category filter: Folders
        folders = self.index.search("", category="Folders")
        self.assertGreaterEqual(folders["total_matches"], 4)
        self.assertTrue(all(it["is_dir"] for it in folders["items"]))

        # Sort by size descending
        sized = self.index.search("", category="Videos", sort_by="size")
        self.assertGreaterEqual(len(sized["items"]), 1)

        # Persistence across reopen
        self.index.close()
        self.index = SearchIndex(self.idx_path)
        st = self.index.get_status()
        self.assertTrue(st["ready"])
        self.assertEqual(st["total_entries"], summary["total_entries"])
        self.assertGreaterEqual(self.index.search("budget")["total_matches"], 1)

    def test_cancel_build_index(self) -> None:
        cancel = threading.Event()
        cancel.set()
        summary = self.index.build_index([self.demo["root"]], cancel_event=cancel)
        self.assertTrue(summary["cancelled"])

    def test_api_instant_search_and_global_search(self) -> None:
        db = ClearSpaceDB(self.root / "app.db")
        api = ClearSpaceAPI(
            db=db,
            quarantine_dir=self.root / "q",
            demo_dir=self.demo["root"],
            start_in_demo=True,
            search_db_path=self.root / "api_search.db",
        )
        try:
            started = api.start_search_index_build()
            self.assertTrue(started["ok"])
            deadline = time.time() + 10.0
            while api.get_scan_status()["busy"] and time.time() < deadline:
                time.sleep(0.05)

            st = api.get_search_index_status()
            json.dumps(st)
            self.assertTrue(st["ready"])

            sr = api.instant_search("banner")
            json.dumps(sr)
            self.assertGreaterEqual(sr["total_matches"], 3)

            gs = api.global_search("banner", limit=5)
            json.dumps(gs)
            self.assertGreaterEqual(len(gs["items"]), 3)
            self.assertIn("elapsed_ms", gs)
        finally:
            api.close()


if __name__ == "__main__":
    unittest.main()
