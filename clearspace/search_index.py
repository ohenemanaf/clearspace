"""Blazing-fast local file search index powered by SQLite FTS5 (trigram tokenizer)."""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from clearspace.config import DEFAULT_SEARCH_DB_PATH, IS_MACOS, categorize_extension, format_bytes, format_timestamp
from clearspace.models import ScanProgress
from clearspace.safety import is_symlink_or_junction, normalize_path_key
from clearspace.scanner import list_drives

_SKIP_DIR_NAMES = {
    "node_modules",
    ".git",
    "__pycache__",
    ".venv",
    "venv",
    ".gradle",
    "winsxs",
    "system volume information",
    "$recycle.bin",
    "$windows.~bt",
    "$winreagent",
    "windowsapps",
    "recovery",
    "perflogs",
    "program files",
    "program files (x86)",
    "programdata",
    "windows",
    "msocache",
    ".npm-cache",
    ".pnpm-store",
    "npm-cache",
    "pnpm-cache",
    "ms-playwright",
    "ms-playwright-mcp",
    ".trash",
    ".cache",
}

if IS_MACOS:
    _SKIP_DIR_NAMES.add("library")

_SKIP_APPDATA_SUBDIRS = {
    "temp",
    "docker",
    "npm-cache",
    "pnpm-cache",
    "pip",
    "yarn",
    "packages",
    "programs",
    "microsoft",
    "bravesoftware",
    "google",
    "cache",
    "code cache",
    "gpucache",
}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _volume_label(ep: Path) -> str:
    if ep.drive:
        return ep.drive.upper()
    parts = ep.parts
    if len(parts) >= 3 and parts[1] == "Volumes":
        return parts[2]
    return "Mac" if IS_MACOS else "/"


def get_default_index_roots(demo_mode: bool = False, demo_dir: Path | None = None) -> list[Path]:
    """Return default fast-search roots (user profile + other drives/volumes)."""
    if demo_mode and demo_dir is not None:
        return [Path(demo_dir)] if Path(demo_dir).exists() else []

    roots: list[Path] = []
    seen: set[str] = set()

    home = Path.home()
    if home.exists():
        roots.append(home)
        seen.add(normalize_path_key(home))

    for d in list_drives():
        mp = d.mount
        if mp.upper().startswith("C:") or mp == "/":
            continue
        p = Path(mp)
        if p.exists() and p.is_dir():
            k = normalize_path_key(p)
            if k not in seen:
                seen.add(k)
                roots.append(p)
    return roots


def _should_skip_dir(entry_name: str, entry_path: Path) -> bool:
    name_low = entry_name.lower()
    if name_low in _SKIP_DIR_NAMES:
        return True
    if is_symlink_or_junction(entry_path):
        return True
    parts_low = [part.lower() for part in entry_path.parts]
    if "appdata" in parts_low and name_low in _SKIP_APPDATA_SUBDIRS:
        return True
    return False


class SearchIndex:
    """Thread-safe SQLite FTS5 trigram index for instant multi-drive file lookup."""

    def __init__(self, db_path: Path | None = None) -> None:
        self.db_path = Path(db_path) if db_path is not None else DEFAULT_SEARCH_DB_PATH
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
                PRAGMA journal_mode=WAL;
                PRAGMA synchronous=NORMAL;

                CREATE TABLE IF NOT EXISTS index_meta (
                    key TEXT PRIMARY KEY,
                    value TEXT
                );

                CREATE TABLE IF NOT EXISTS entries (
                    id INTEGER PRIMARY KEY,
                    name TEXT NOT NULL,
                    name_lower TEXT NOT NULL,
                    path TEXT NOT NULL UNIQUE,
                    parent TEXT NOT NULL,
                    drive TEXT NOT NULL,
                    is_dir INTEGER NOT NULL DEFAULT 0,
                    size INTEGER NOT NULL DEFAULT 0,
                    mtime REAL NOT NULL DEFAULT 0,
                    ext TEXT NOT NULL DEFAULT '',
                    category TEXT NOT NULL DEFAULT 'Other'
                );

                CREATE INDEX IF NOT EXISTS idx_entries_drive ON entries(drive);
                CREATE INDEX IF NOT EXISTS idx_entries_cat ON entries(category);
                CREATE INDEX IF NOT EXISTS idx_entries_name_low ON entries(name_lower);
                CREATE INDEX IF NOT EXISTS idx_entries_size ON entries(size DESC);
                CREATE INDEX IF NOT EXISTS idx_entries_mtime ON entries(mtime DESC);

                CREATE VIRTUAL TABLE IF NOT EXISTS entries_fts USING fts5(
                    name,
                    path,
                    content='entries',
                    content_rowid='id',
                    tokenize='trigram'
                );
                """
            )
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def _get_meta(self, key: str, default: str = "") -> str:
        row = self._conn.execute("SELECT value FROM index_meta WHERE key = ?", (key,)).fetchone()
        return str(row["value"]) if row is not None and row["value"] is not None else default

    def get_status(self) -> dict[str, Any]:
        with self._lock:
            total_entries = int(self._conn.execute("SELECT COUNT(*) FROM entries").fetchone()[0])
            drives_rows = self._conn.execute(
                "SELECT drive, COUNT(*) AS cnt FROM entries GROUP BY drive ORDER BY drive ASC"
            ).fetchall()
            last_indexed = self._get_meta("last_indexed_at", "")
            roots_raw = self._get_meta("roots_json", "[]")
            try:
                roots = json.loads(roots_raw)
            except Exception:
                roots = []
            try:
                elapsed = float(self._get_meta("elapsed_seconds", "0") or "0")
            except ValueError:
                elapsed = 0.0
            total_files = int(self._get_meta("total_files", "0") or "0")
            total_dirs = int(self._get_meta("total_dirs", "0") or "0")

        return {
            "ready": total_entries > 0,
            "total_entries": total_entries,
            "total_files": total_files,
            "total_dirs": total_dirs,
            "last_indexed_at": last_indexed,
            "last_indexed_label": format_timestamp(last_indexed) if last_indexed else "",
            "elapsed_seconds": round(elapsed, 2),
            "roots": roots,
            "drives": [{"drive": r["drive"], "count": int(r["cnt"])} for r in drives_rows if r["drive"]],
        }

    def _walk_dir(
        self,
        start_dir: Path,
        cancel_event: threading.Event | None,
        on_chunk: Callable[[int, str], None],
        max_entries: int = 300_000,
    ) -> tuple[list[tuple], int, int]:
        rows: list[tuple] = []
        file_count = 0
        dir_count = 0
        stack = [start_dir]
        since_emit = 0

        while stack:
            if cancel_event is not None and cancel_event.is_set():
                break
            if len(rows) >= max_entries:
                break
            cur = stack.pop()
            try:
                with os.scandir(cur) as it:
                    for entry in it:
                        if cancel_event is not None and cancel_event.is_set():
                            break
                        try:
                            ep = Path(entry.path)
                            if is_symlink_or_junction(ep):
                                continue
                            drive = _volume_label(ep)
                            if entry.is_dir(follow_symlinks=False):
                                if _should_skip_dir(entry.name, ep):
                                    continue
                                st = entry.stat(follow_symlinks=False)
                                rows.append((
                                    entry.name,
                                    entry.name.lower(),
                                    str(ep),
                                    str(cur),
                                    drive,
                                    1,
                                    0,
                                    float(st.st_mtime),
                                    "",
                                    "Folders",
                                ))
                                dir_count += 1
                                stack.append(ep)
                            elif entry.is_file(follow_symlinks=False):
                                st = entry.stat(follow_symlinks=False)
                                ext = ep.suffix.lower()
                                cat = categorize_extension(ext)
                                rows.append((
                                    entry.name,
                                    entry.name.lower(),
                                    str(ep),
                                    str(cur),
                                    drive,
                                    0,
                                    int(st.st_size),
                                    float(st.st_mtime),
                                    ext,
                                    cat,
                                ))
                                file_count += 1

                            since_emit += 1
                            if since_emit >= 400:
                                on_chunk(since_emit, str(cur))
                                since_emit = 0
                        except (PermissionError, OSError):
                            continue
            except (PermissionError, OSError):
                continue

        if since_emit:
            on_chunk(since_emit, str(start_dir))
        return rows, file_count, dir_count

    def build_index(
        self,
        roots: list[Path],
        cancel_event: threading.Event | None = None,
        progress_cb: Callable[[ScanProgress], None] | None = None,
        max_workers: int = 6,
    ) -> dict[str, Any]:
        start_time = time.monotonic()
        prog_lock = threading.Lock()
        running = 0
        last_emit = 0.0

        def _on_chunk(delta: int, cur_path: str) -> None:
            nonlocal running, last_emit
            with prog_lock:
                running += delta
                now = time.monotonic()
                if progress_cb is not None and (now - last_emit) >= 0.12:
                    last_emit = now
                    progress_cb(
                        ScanProgress(
                            files_scanned=running,
                            bytes_scanned=0,
                            current_path=cur_path,
                            errors_count=0,
                            phase="Indexing files for instant search",
                            progress=None,
                        )
                    )

        valid_roots: list[Path] = []
        for r in roots:
            p = Path(r)
            if p.exists() and p.is_dir() and not is_symlink_or_junction(p):
                valid_roots.append(p)

        direct_rows: list[tuple] = []
        subtasks: list[Path] = []
        total_files = 0
        total_dirs = 0

        for root in valid_roots:
            if cancel_event is not None and cancel_event.is_set():
                return {"cancelled": True, "total_entries": 0, "total_files": 0, "total_dirs": 0, "elapsed_seconds": 0.0}
            try:
                with os.scandir(root) as it:
                    for entry in it:
                        if cancel_event is not None and cancel_event.is_set():
                            return {"cancelled": True, "total_entries": 0, "total_files": 0, "total_dirs": 0, "elapsed_seconds": 0.0}
                        try:
                            ep = Path(entry.path)
                            if is_symlink_or_junction(ep):
                                continue
                            drive = _volume_label(ep)
                            if entry.is_dir(follow_symlinks=False):
                                if _should_skip_dir(entry.name, ep):
                                    continue
                                st = entry.stat(follow_symlinks=False)
                                direct_rows.append((
                                    entry.name,
                                    entry.name.lower(),
                                    str(ep),
                                    str(root),
                                    drive,
                                    1,
                                    0,
                                    float(st.st_mtime),
                                    "",
                                    "Folders",
                                ))
                                total_dirs += 1
                                subtasks.append(ep)
                            elif entry.is_file(follow_symlinks=False):
                                st = entry.stat(follow_symlinks=False)
                                ext = ep.suffix.lower()
                                direct_rows.append((
                                    entry.name,
                                    entry.name.lower(),
                                    str(ep),
                                    str(root),
                                    drive,
                                    0,
                                    int(st.st_size),
                                    float(st.st_mtime),
                                    ext,
                                    categorize_extension(ext),
                                ))
                                total_files += 1
                        except (PermissionError, OSError):
                            continue
            except (PermissionError, OSError):
                continue

        all_rows = direct_rows
        if subtasks:
            workers = max(1, min(max_workers, len(subtasks)))
            with ThreadPoolExecutor(max_workers=workers) as pool:
                futs = [pool.submit(self._walk_dir, sub, cancel_event, _on_chunk) for sub in subtasks]
                for fut in as_completed(futs):
                    try:
                        w_rows, wf, wd = fut.result()
                        all_rows.extend(w_rows)
                        total_files += wf
                        total_dirs += wd
                    except Exception:
                        continue

        if cancel_event is not None and cancel_event.is_set():
            return {"cancelled": True, "total_entries": 0, "total_files": 0, "total_dirs": 0, "elapsed_seconds": round(time.monotonic() - start_time, 2)}

        if progress_cb is not None:
            progress_cb(
                ScanProgress(
                    files_scanned=len(all_rows),
                    bytes_scanned=0,
                    current_path="Building FTS5 trigram search index…",
                    errors_count=0,
                    phase="Finalizing fast search index",
                    progress=0.9,
                )
            )

        elapsed = time.monotonic() - start_time
        ts = _utc_now_iso()
        with self._lock:
            cur = self._conn.cursor()
            cur.execute("BEGIN")
            try:
                cur.execute("DELETE FROM entries")
                cur.executemany(
                    """
                    INSERT OR IGNORE INTO entries
                        (name, name_lower, path, parent, drive, is_dir, size, mtime, ext, category)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    all_rows,
                )
                cur.execute("INSERT INTO entries_fts(entries_fts) VALUES('rebuild')")
                meta_pairs = [
                    ("last_indexed_at", ts),
                    ("roots_json", json.dumps([str(r) for r in valid_roots])),
                    ("total_entries", str(len(all_rows))),
                    ("total_files", str(total_files)),
                    ("total_dirs", str(total_dirs)),
                    ("elapsed_seconds", f"{elapsed:.3f}"),
                ]
                cur.executemany(
                    "INSERT INTO index_meta (key, value) VALUES (?, ?) "
                    "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                    meta_pairs,
                )
                cur.execute("COMMIT")
            except Exception:
                cur.execute("ROLLBACK")
                raise

        if progress_cb is not None:
            progress_cb(
                ScanProgress(
                    files_scanned=len(all_rows),
                    bytes_scanned=0,
                    current_path="Search index ready",
                    errors_count=0,
                    phase="Index ready",
                    progress=1.0,
                )
            )

        return {
            "cancelled": False,
            "total_entries": len(all_rows),
            "total_files": total_files,
            "total_dirs": total_dirs,
            "elapsed_seconds": round(time.monotonic() - start_time, 2),
        }

    def search(
        self,
        query: str,
        drive: str = "All",
        category: str = "All",
        sort_by: str = "relevance",
        limit: int = 150,
    ) -> dict[str, Any]:
        t0 = time.perf_counter()
        raw_q = (query or "").strip()
        limit = max(1, min(500, int(limit)))

        # Parse inline ext:pdf filters + regular tokens
        ext_filters: list[str] = []
        fts_tokens: list[str] = []
        like_tokens: list[str] = []
        for tok in raw_q.split():
            tl = tok.lower()
            if tl.startswith("ext:") and len(tl) > 4:
                ext_val = tl[4:].lstrip(".")
                if ext_val:
                    ext_filters.append("." + ext_val)
            elif len(tok) >= 3:
                fts_tokens.append(tok)
                like_tokens.append(tl)
            elif len(tok) >= 1:
                like_tokens.append(tl)

        where_clauses: list[str] = []
        params: list[Any] = []
        use_fts = bool(fts_tokens)

        if use_fts:
            escaped = ['"' + t.replace('"', '""') + '"' for t in fts_tokens]
            where_clauses.append("entries_fts MATCH ?")
            params.append(" AND ".join(escaped))

        for lt in like_tokens:
            if lt in [t.lower() for t in fts_tokens]:
                continue
            pat = f"%{lt}%"
            where_clauses.append("(e.name_lower LIKE ? OR lower(e.path) LIKE ?)")
            params.extend([pat, pat])

        if ext_filters:
            placeholders = ",".join("?" for _ in ext_filters)
            where_clauses.append(f"e.ext IN ({placeholders})")
            params.extend(ext_filters)

        if drive and drive != "All":
            where_clauses.append("e.drive = ?")
            params.append(drive.upper().rstrip("\\/"))

        if category and category != "All":
            if category == "Folders":
                where_clauses.append("e.is_dir = 1")
            else:
                where_clauses.append("e.category = ?")
                params.append(category)

        where_sql = (" WHERE " + " AND ".join(where_clauses)) if where_clauses else ""

        if sort_by == "size":
            order_sql = "ORDER BY e.is_dir ASC, e.size DESC, e.name_lower ASC"
            rank_params: list[Any] = []
        elif sort_by == "mtime":
            order_sql = "ORDER BY e.mtime DESC, e.name_lower ASC"
            rank_params = []
        elif sort_by == "name":
            order_sql = "ORDER BY e.name_lower ASC"
            rank_params = []
        else:
            # Relevance: exact prefix match -> filename contains -> path contains -> bigger/newer
            primary = (like_tokens[0] if like_tokens else "").lower()
            if primary:
                order_sql = (
                    "ORDER BY "
                    "CASE WHEN e.name_lower = ? THEN 0 "
                    "WHEN e.name_lower LIKE ? THEN 1 "
                    "WHEN e.name_lower LIKE ? THEN 2 "
                    "ELSE 3 END ASC, "
                    "e.is_dir ASC, e.mtime DESC"
                )
                rank_params = [primary, f"{primary}%", f"%{primary}%"]
            else:
                order_sql = "ORDER BY e.mtime DESC, e.size DESC"
                rank_params = []

        if use_fts:
            from_sql = "FROM entries_fts JOIN entries e ON e.id = entries_fts.rowid"
        else:
            from_sql = "FROM entries e"

        sql_rows = (
            f"SELECT e.name, e.path, e.parent, e.drive, e.is_dir, e.size, e.mtime, e.ext, e.category "
            f"{from_sql}{where_sql} {order_sql} LIMIT ?"
        )
        sql_count = f"SELECT COUNT(*) {from_sql}{where_sql}"

        with self._lock:
            rows = self._conn.execute(sql_rows, params + rank_params + [limit]).fetchall()
            total_matches = int(self._conn.execute(sql_count, params).fetchone()[0])

        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        status = self.get_status()
        items = [
            {
                "name": r["name"],
                "path": r["path"],
                "parent": r["parent"],
                "drive": r["drive"],
                "is_dir": bool(r["is_dir"]),
                "size": int(r["size"]),
                "size_label": "Folder" if r["is_dir"] else format_bytes(int(r["size"])),
                "mtime_label": format_timestamp(float(r["mtime"])),
                "ext": r["ext"],
                "category": r["category"],
            }
            for r in rows
        ]

        return {
            "items": items,
            "total_matches": total_matches,
            "elapsed_ms": elapsed_ms,
            "ready": status["ready"],
            "indexed_count": status["total_entries"],
            "last_indexed_label": status["last_indexed_label"],
            "drives": status["drives"],
            "tokens": like_tokens,
        }
