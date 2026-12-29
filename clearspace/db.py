"""SQLite persistence for settings, activity log, quarantine records, and scan snapshots."""

from __future__ import annotations

import json
import sqlite3
import threading
import zlib
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from clearspace.config import DEFAULT_DB_PATH
from clearspace.models import ActivityRecord, QuarantineRecord


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


class ClearSpaceDB:
    """Thread-safe SQLite store for ClearSpace."""

    def __init__(self, db_path: Path | None = None) -> None:
        self.db_path = Path(db_path) if db_path is not None else DEFAULT_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock:
            cur = self._conn.cursor()
            cur.executescript(
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT
                );

                CREATE TABLE IF NOT EXISTS activity_log (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp TEXT NOT NULL,
                    action_type TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    file_count INTEGER NOT NULL DEFAULT 0,
                    bytes_affected INTEGER NOT NULL DEFAULT 0,
                    status TEXT NOT NULL DEFAULT 'completed',
                    details_json TEXT NOT NULL DEFAULT '{}'
                );

                CREATE TABLE IF NOT EXISTS quarantine_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    batch_id TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    operation_type TEXT NOT NULL,
                    original_path TEXT NOT NULL,
                    current_path TEXT NOT NULL,
                    file_size INTEGER NOT NULL DEFAULT 0,
                    sha256 TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'quarantined',
                    restored_at TEXT,
                    notes TEXT NOT NULL DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS scan_snapshots (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp TEXT NOT NULL,
                    root_path TEXT NOT NULL,
                    total_files INTEGER NOT NULL DEFAULT 0,
                    total_bytes INTEGER NOT NULL DEFAULT 0,
                    duplicate_count INTEGER NOT NULL DEFAULT 0,
                    duplicate_bytes INTEGER NOT NULL DEFAULT 0,
                    large_file_count INTEGER NOT NULL DEFAULT 0,
                    recoverable_bytes INTEGER NOT NULL DEFAULT 0,
                    drive_free_bytes INTEGER NOT NULL DEFAULT 0
                );
                """
            )
            # Safe migration for existing databases created before v2.0
            cols = {
                row["name"]
                for row in cur.execute("PRAGMA table_info(scan_snapshots)").fetchall()
            }
            if "drive_free_bytes" not in cols:
                cur.execute(
                    "ALTER TABLE scan_snapshots ADD COLUMN drive_free_bytes INTEGER NOT NULL DEFAULT 0"
                )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS cached_state (
                    key TEXT PRIMARY KEY,
                    updated_at TEXT NOT NULL,
                    payload BLOB NOT NULL
                )
                """
            )
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    # -- Settings --
    def get_setting(self, key: str, default: str | None = None) -> str | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT value FROM settings WHERE key = ?", (key,)
            ).fetchone()
            return row["value"] if row is not None else default

    def set_setting(self, key: str, value: str) -> None:
        with self._lock:
            self._conn.execute(
                "INSERT INTO settings (key, value) VALUES (?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (key, str(value)),
            )
            self._conn.commit()

    # -- Activity Log --
    def log_activity(
        self,
        action_type: str,
        summary: str,
        file_count: int = 0,
        bytes_affected: int = 0,
        status: str = "completed",
        details: dict[str, Any] | None = None,
    ) -> int:
        ts = _utc_now_iso()
        details_str = json.dumps(details or {}, ensure_ascii=False)
        with self._lock:
            cur = self._conn.execute(
                """
                INSERT INTO activity_log
                    (timestamp, action_type, summary, file_count, bytes_affected, status, details_json)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (ts, action_type, summary, int(file_count), int(bytes_affected), status, details_str),
            )
            self._conn.commit()
            return int(cur.lastrowid)

    def get_recent_activities(self, limit: int = 50) -> list[ActivityRecord]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM activity_log ORDER BY id DESC LIMIT ?", (int(limit),)
            ).fetchall()
        return [
            ActivityRecord(
                id=row["id"],
                timestamp=row["timestamp"],
                action_type=row["action_type"],
                summary=row["summary"],
                file_count=row["file_count"],
                bytes_affected=row["bytes_affected"],
                status=row["status"],
                details_json=row["details_json"],
            )
            for row in rows
        ]

    # -- Quarantine & Restorable Moves --
    def add_quarantine_item(
        self,
        batch_id: str,
        operation_type: str,
        original_path: str | Path,
        current_path: str | Path,
        file_size: int,
        sha256: str = "",
        status: str = "quarantined",
        notes: str = "",
    ) -> int:
        ts = _utc_now_iso()
        with self._lock:
            cur = self._conn.execute(
                """
                INSERT INTO quarantine_items
                    (batch_id, timestamp, operation_type, original_path, current_path,
                     file_size, sha256, status, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    batch_id,
                    ts,
                    operation_type,
                    str(original_path),
                    str(current_path),
                    int(file_size),
                    sha256,
                    status,
                    notes,
                ),
            )
            self._conn.commit()
            return int(cur.lastrowid)

    def get_quarantine_items(self, status: str | None = None, limit: int = 300) -> list[QuarantineRecord]:
        with self._lock:
            if status:
                rows = self._conn.execute(
                    "SELECT * FROM quarantine_items WHERE status = ? ORDER BY id DESC LIMIT ?",
                    (status, int(limit)),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    "SELECT * FROM quarantine_items ORDER BY id DESC LIMIT ?",
                    (int(limit),),
                ).fetchall()
        return [
            QuarantineRecord(
                id=row["id"],
                batch_id=row["batch_id"],
                timestamp=row["timestamp"],
                operation_type=row["operation_type"],
                original_path=row["original_path"],
                current_path=row["current_path"],
                file_size=row["file_size"],
                sha256=row["sha256"],
                status=row["status"],
                restored_at=row["restored_at"],
                notes=row["notes"],
            )
            for row in rows
        ]

    def mark_quarantine_status(
        self,
        item_id: int,
        status: str,
        restored_at: str | None = None,
        notes: str | None = None,
    ) -> None:
        ts = restored_at if restored_at is not None else (_utc_now_iso() if status == "restored" else None)
        with self._lock:
            if notes is not None:
                self._conn.execute(
                    "UPDATE quarantine_items SET status = ?, restored_at = COALESCE(?, restored_at), notes = ? WHERE id = ?",
                    (status, ts, notes, int(item_id)),
                )
            else:
                self._conn.execute(
                    "UPDATE quarantine_items SET status = ?, restored_at = COALESCE(?, restored_at) WHERE id = ?",
                    (status, ts, int(item_id)),
                )
            self._conn.commit()

    def get_quarantine_items_by_batch(self, batch_id: str) -> list[QuarantineRecord]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM quarantine_items WHERE batch_id = ? ORDER BY id ASC",
                (batch_id,),
            ).fetchall()
        return [
            QuarantineRecord(
                id=row["id"],
                batch_id=row["batch_id"],
                timestamp=row["timestamp"],
                operation_type=row["operation_type"],
                original_path=row["original_path"],
                current_path=row["current_path"],
                file_size=row["file_size"],
                sha256=row["sha256"],
                status=row["status"],
                restored_at=row["restored_at"],
                notes=row["notes"],
            )
            for row in rows
        ]

    # -- Scan Snapshots --
    def save_scan_snapshot(
        self,
        root_path: str,
        total_files: int,
        total_bytes: int,
        duplicate_count: int,
        duplicate_bytes: int,
        large_file_count: int,
        recoverable_bytes: int,
        drive_free_bytes: int = 0,
    ) -> int:
        ts = _utc_now_iso()
        with self._lock:
            cur = self._conn.execute(
                """
                INSERT INTO scan_snapshots
                    (timestamp, root_path, total_files, total_bytes, duplicate_count,
                     duplicate_bytes, large_file_count, recoverable_bytes, drive_free_bytes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    ts,
                    root_path,
                    int(total_files),
                    int(total_bytes),
                    int(duplicate_count),
                    int(duplicate_bytes),
                    int(large_file_count),
                    int(recoverable_bytes),
                    int(drive_free_bytes),
                ),
            )
            self._conn.commit()
            return int(cur.lastrowid)

    def get_latest_snapshot(self) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM scan_snapshots ORDER BY id DESC LIMIT 1"
            ).fetchone()
            return dict(row) if row is not None else None

    def get_scan_history(self, limit: int = 12) -> list[dict[str, Any]]:
        """Return recent scan snapshots in chronological order (oldest -> newest)."""
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM scan_snapshots ORDER BY id DESC LIMIT ?",
                (int(limit),),
            ).fetchall()
        return [dict(row) for row in reversed(rows)]

    # -- Persistent Compressed Scan Cache --
    def save_cached_state(self, key: str, data: dict[str, Any]) -> str:
        ts = _utc_now_iso()
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        blob = zlib.compress(raw, level=4)
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO cached_state (key, updated_at, payload)
                VALUES (?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET
                    updated_at = excluded.updated_at,
                    payload = excluded.payload
                """,
                (str(key), ts, blob),
            )
            self._conn.commit()
        return ts

    def load_cached_state(self, key: str) -> tuple[dict[str, Any] | None, str | None]:
        with self._lock:
            row = self._conn.execute(
                "SELECT updated_at, payload FROM cached_state WHERE key = ?",
                (str(key),),
            ).fetchone()
        if row is None:
            return None, None
        try:
            raw = zlib.decompress(row["payload"]).decode("utf-8")
            return json.loads(raw), str(row["updated_at"])
        except Exception:
            return None, None

    def clear_cached_state(self, key: str | None = None) -> None:
        with self._lock:
            if key is not None:
                self._conn.execute("DELETE FROM cached_state WHERE key = ?", (str(key),))
            else:
                self._conn.execute("DELETE FROM cached_state")
            self._conn.commit()
