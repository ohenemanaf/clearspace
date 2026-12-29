"""JSON-serializable Python API bridge exposed to the ClearSpace WebView2 interface."""

from __future__ import annotations

import base64
import ctypes
import io
import json
import os
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
import zipfile
from collections import Counter
from pathlib import Path
from typing import Any

from PIL import Image

from clearspace.config import (
    APP_NAME,
    APP_VERSION,
    CATEGORIES,
    DEFAULT_DEMO_DIR,
    DEFAULT_DRIVE,
    DEFAULT_QUARANTINE_DIR,
    EXPLORER_NAME,
    GITHUB_REPO,
    IS_MACOS,
    IS_WINDOWS,
    LARGE_FILE_BYTES_DEFAULT,
    LARGE_FILE_BYTES_DEMO,
    TRASH_NAME,
    format_bytes,
    format_timestamp,
)
from clearspace.db import ClearSpaceDB
from clearspace.duplicates import DuplicateFinder, compute_sha256
from clearspace.models import (
    CacheCandidate,
    CleanupCandidate,
    DuplicateFile,
    DuplicateGroup,
    FileEntry,
    FolderStat,
    JunctionInfo,
    OrganizeAction,
    ScanProgress,
    ScanResult,
)
from clearspace.organizer import FolderOrganizer
from clearspace.recovery import SpaceRecoveryEngine
from clearspace.safety import calculate_recoverable_bytes, normalize_path_key
from clearspace.sandbox_demo import create_demo_sandbox
from clearspace.scanner import StorageScanner, get_default_user_roots, get_drive_info, list_drives
from clearspace.search_index import SearchIndex, get_default_index_roots
from clearspace.webui.icon_gen import ensure_app_icon


def _apply_dwm_dark_titlebar(hwnd: int | None, dark: bool) -> None:
    """Best-effort Windows 11 DWM immersive dark mode for the native window titlebar."""
    if sys.platform != "win32" or not hwnd:
        return
    try:
        dwm = ctypes.windll.dwmapi
        value = ctypes.c_int(1 if dark else 0)
        dwm.DwmSetWindowAttribute(ctypes.c_void_p(hwnd), 20, ctypes.byref(value), ctypes.sizeof(value))
    except Exception:
        pass


def _apply_window_icon(hwnd: int | None, icon_path: Path) -> None:
    """Best-effort Win32 WM_SETICON to apply ClearSpace's custom .ico icon."""
    if sys.platform != "win32" or not hwnd or not icon_path.exists():
        return
    try:
        user32 = ctypes.windll.user32
        IMAGE_ICON = 1
        LR_LOADFROMFILE = 0x0010
        WM_SETICON = 0x0080
        hicon_big = user32.LoadImageW(None, str(icon_path), IMAGE_ICON, 32, 32, LR_LOADFROMFILE)
        hicon_small = user32.LoadImageW(None, str(icon_path), IMAGE_ICON, 16, 16, LR_LOADFROMFILE)
        if hicon_big:
            user32.SendMessageW(ctypes.c_void_p(hwnd), WM_SETICON, 1, hicon_big)
        if hicon_small:
            user32.SendMessageW(ctypes.c_void_p(hwnd), WM_SETICON, 0, hicon_small)
    except Exception:
        pass


def _is_inside(path: Path, parent: Path) -> bool:
    p_n = normalize_path_key(path)
    par_n = normalize_path_key(parent).rstrip("\\/")
    return p_n == par_n or p_n.startswith(par_n + os.sep)


class ClearSpaceAPI:
    """Thread-safe API exposed to JS via pywebview `js_api`."""

    def __init__(
        self,
        db: ClearSpaceDB | None = None,
        quarantine_dir: Path | None = None,
        demo_dir: Path | None = None,
        start_in_demo: bool = False,
        search_db_path: Path | None = None,
    ) -> None:
        self.db = db or ClearSpaceDB()
        self.search_index = SearchIndex(search_db_path)
        self.quarantine_dir = Path(quarantine_dir) if quarantine_dir else DEFAULT_QUARANTINE_DIR
        self.demo_dir = Path(demo_dir) if demo_dir else DEFAULT_DEMO_DIR
        self._window = None

        self.demo_mode = bool(start_in_demo)
        self.demo_paths: dict[str, Path] = {}
        if self.demo_mode:
            self.demo_paths = create_demo_sandbox(self.demo_dir, reset=False)

        self._scanner = StorageScanner()
        self._dup_finder = DuplicateFinder()
        self._organizer = FolderOrganizer()
        self._recovery = SpaceRecoveryEngine()

        self._state_lock = threading.Lock()
        self.last_scan_result: ScanResult | None = None
        self.duplicate_groups: list[DuplicateGroup] = []
        self.cleanup_candidates: list[CleanupCandidate] = []
        self.dev_caches: list[CacheCandidate] = []
        self.last_recoverable_bytes: int = 0
        self._last_org_actions: list[OrganizeAction] = []
        self._last_org_target: Path | None = None
        self._last_dup_scope_label: str = ""
        self._cached_at: str | None = None

        self._cancel_event: threading.Event | None = None
        self._scan_status: dict[str, Any] = {
            "busy": False,
            "task": "",
            "phase": "Idle",
            "detail": "",
            "progress": None,
            "files_scanned": 0,
            "bytes_scanned": 0,
            "bytes_label": "0 B",
            "errors_count": 0,
            "last_error": None,
            "finished_seq": 0,
        }
        # Instant startup hydration from compressed SQLite cache
        self._hydrate_cache()

    def attach_window(self, window: Any) -> None:
        self._window = window
        theme = self.get_theme()
        self._sync_window_chrome(theme)

    def _get_hwnd(self) -> int | None:
        if self._window is None:
            return None
        try:
            native = getattr(self._window, "native", None)
            if native is not None and hasattr(native, "Handle"):
                return int(native.Handle.ToInt64()) if hasattr(native.Handle, "ToInt64") else int(native.Handle)
        except Exception:
            return None
        return None

    def _sync_window_chrome(self, mode: str) -> None:
        hwnd = self._get_hwnd()
        if not hwnd:
            return
        _apply_dwm_dark_titlebar(hwnd, dark=(mode == "Dark"))
        try:
            ico = ensure_app_icon()
            _apply_window_icon(hwnd, ico)
        except Exception:
            pass

    def close(self) -> None:
        with self._state_lock:
            if self._cancel_event is not None:
                self._cancel_event.set()
        try:
            self.db.close()
        except Exception:
            pass
        try:
            self.search_index.close()
        except Exception:
            pass

    # -- Persistent Scan Cache --
    def _cache_key(self) -> str:
        return "demo" if self.demo_mode else "computer"

    def _persist_cache(self) -> None:
        with self._state_lock:
            res = self.last_scan_result
            if res is None or res.cancelled:
                return
            payload: dict[str, Any] = {
                "roots": [str(r) for r in res.roots],
                "files": [
                    [str(f.path), f.name, str(f.parent), f.size, f.mtime, f.extension, f.category]
                    for f in res.files[:25000]
                ],
                "folder_stats": [
                    [str(d.path), d.name, d.total_bytes, d.file_count, d.mtime]
                    for d in res.folder_stats[:2000]
                ],
                "large_file_paths": [str(f.path) for f in res.large_files[:500]],
                "category_stats": res.category_stats,
                "extension_stats": res.extension_stats,
                "total_bytes": res.total_bytes,
                "total_files": res.total_files,
                "skipped_errors": res.skipped_errors,
                "elapsed_seconds": res.elapsed_seconds,
                "junctions": [[str(j.path), j.name, j.target] for j in res.junctions[:100]],
                "duplicates": [
                    {
                        "sha256": g.sha256,
                        "size": g.size,
                        "files": [
                            [str(df.path), df.name, str(df.parent), df.size, df.mtime, df.is_original]
                            for df in g.files
                        ],
                    }
                    for g in self.duplicate_groups[:300]
                ],
                "candidates": [
                    [str(c.path), c.name, c.size, c.mtime, c.reason_category, c.reason_detail]
                    for c in self.cleanup_candidates[:500]
                ],
                "dev_caches": [
                    [dc.id, dc.name, str(dc.path), dc.size, dc.file_count, dc.description]
                    for dc in self.dev_caches
                ],
                "recoverable_bytes": self.last_recoverable_bytes,
            }
        try:
            ts = self.db.save_cached_state(self._cache_key(), payload)
            with self._state_lock:
                self._cached_at = ts
        except Exception:
            pass

    def _hydrate_cache(self) -> None:
        data, updated_at = self.db.load_cached_state(self._cache_key())
        if not data:
            return
        try:
            files: list[FileEntry] = []
            for row in data.get("files", []):
                p = Path(row[0])
                if p.exists():
                    files.append(
                        FileEntry(
                            path=p, name=row[1], parent=Path(row[2]),
                            size=int(row[3]), mtime=float(row[4]),
                            extension=row[5], category=row[6],
                        )
                    )
            if not files and int(data.get("total_files", 0)) > 0:
                return

            large_set = {normalize_path_key(p) for p in data.get("large_file_paths", [])}
            files_sorted = sorted(files, key=lambda f: f.size, reverse=True)
            large_files = [f for f in files_sorted if normalize_path_key(f.path) in large_set]

            folder_stats = [
                FolderStat(path=Path(r[0]), name=r[1], total_bytes=int(r[2]), file_count=int(r[3]), mtime=float(r[4]))
                for r in data.get("folder_stats", [])
            ]
            junctions = [
                JunctionInfo(path=Path(j[0]), name=j[1], target=j[2])
                for j in data.get("junctions", [])
            ]
            scan_res = ScanResult(
                roots=[Path(r) for r in data.get("roots", [])],
                files=files,
                folder_stats=folder_stats,
                largest_files=files_sorted[:200],
                large_files=large_files,
                category_stats=data.get("category_stats", {}),
                extension_stats=[(e[0], int(e[1]), int(e[2])) for e in data.get("extension_stats", [])],
                total_bytes=int(data.get("total_bytes", sum(f.size for f in files))),
                total_files=len(files),
                skipped_errors=int(data.get("skipped_errors", 0)),
                cancelled=False,
                elapsed_seconds=float(data.get("elapsed_seconds", 0.0)),
                junctions=junctions,
            )

            dups: list[DuplicateGroup] = []
            for gd in data.get("duplicates", []):
                dfiles = []
                for dr in gd.get("files", []):
                    dp = Path(dr[0])
                    if dp.exists():
                        dfiles.append(
                            DuplicateFile(
                                path=dp, name=dr[1], parent=Path(dr[2]),
                                size=int(dr[3]), mtime=float(dr[4]),
                                is_original=bool(dr[5]), selected=False,
                            )
                        )
                if len(dfiles) >= 2:
                    if not any(df.is_original for df in dfiles):
                        dfiles[0].is_original = True
                    dups.append(DuplicateGroup(sha256=gd["sha256"], size=int(gd["size"]), files=dfiles))

            cands: list[CleanupCandidate] = []
            for cr in data.get("candidates", []):
                cp = Path(cr[0])
                if cp.exists():
                    cands.append(
                        CleanupCandidate(
                            path=cp, name=cr[1], size=int(cr[2]), mtime=float(cr[3]),
                            reason_category=cr[4], reason_detail=cr[5], selected=False,
                        )
                    )

            caches: list[CacheCandidate] = []
            for dc in data.get("dev_caches", []):
                cp = Path(dc[2])
                if cp.exists():
                    caches.append(
                        CacheCandidate(
                            id=dc[0], name=dc[1], path=cp,
                            size=int(dc[3]), file_count=int(dc[4]), description=dc[5],
                        )
                    )

            rec_bytes = calculate_recoverable_bytes((c.path, c.size) for c in cands)
            with self._state_lock:
                self.last_scan_result = scan_res
                self.duplicate_groups = dups
                self.cleanup_candidates = cands
                self.dev_caches = caches
                self.last_recoverable_bytes = rec_bytes
                self._cached_at = updated_at
        except Exception:
            pass

    def clear_scan_cache(self) -> dict[str, Any]:
        self.db.clear_cached_state()
        with self._state_lock:
            self.last_scan_result = None
            self.duplicate_groups = []
            self.cleanup_candidates = []
            self.dev_caches = []
            self.last_recoverable_bytes = 0
            self._cached_at = None
        return {"ok": True, "message": "Cached scan data cleared."}

    # -- Settings --
    def get_settings(self) -> dict[str, Any]:
        try:
            large_mb = int(self.db.get_setting("large_file_mb", "50") or "50")
        except ValueError:
            large_mb = 50
        try:
            old_days = int(self.db.get_setting("old_download_days", "30") or "30")
        except ValueError:
            old_days = 30
        by_date = (self.db.get_setting("organize_by_date", "0") or "0") == "1"
        ignore_exts = self.db.get_setting("ignore_extensions", ".lnk, .url, .crdownload, .part") or ".lnk, .url, .crdownload, .part"
        return {
            "large_file_mb": max(5, min(2048, large_mb)),
            "old_download_days": max(1, min(365, old_days)),
            "organize_by_date": by_date,
            "ignore_extensions": ignore_exts,
        }

    def update_settings(self, patch: dict[str, Any]) -> dict[str, Any]:
        if "large_file_mb" in patch:
            self.db.set_setting("large_file_mb", str(max(5, min(2048, int(patch["large_file_mb"])))))
        if "old_download_days" in patch:
            self.db.set_setting("old_download_days", str(max(1, min(365, int(patch["old_download_days"])))))
        if "organize_by_date" in patch:
            self.db.set_setting("organize_by_date", "1" if patch["organize_by_date"] else "0")
        if "ignore_extensions" in patch:
            self.db.set_setting("ignore_extensions", str(patch["ignore_extensions"]).strip())
        return {"ok": True, "settings": self.get_settings()}

    def _parsed_ignore_exts(self) -> set[str]:
        raw = self.get_settings()["ignore_extensions"]
        out: set[str] = set()
        for part in raw.split(","):
            tok = part.strip().lower()
            if not tok:
                continue
            if not tok.startswith("."):
                tok = "." + tok
            out.add(tok)
        return out

    # -- Settings / Mode / Bootstrap --
    def get_theme(self) -> str:
        saved = self.db.get_setting("appearance_mode", "Light") or "Light"
        return saved if saved in ("Light", "Dark") else "Light"

    def set_theme(self, mode: str) -> dict[str, Any]:
        normalized = "Dark" if str(mode).lower() == "dark" else "Light"
        self.db.set_setting("appearance_mode", normalized)
        self._sync_window_chrome(normalized)
        return {"ok": True, "theme": normalized}

    def get_bootstrap(self) -> dict[str, Any]:
        return {
            "app_name": APP_NAME,
            "app_version": APP_VERSION,
            "platform_info": {
                "os": "windows" if IS_WINDOWS else ("macos" if IS_MACOS else "linux"),
                "trash_name": TRASH_NAME,
                "explorer_name": EXPLORER_NAME,
                "default_drive": DEFAULT_DRIVE,
                "github_repo": GITHUB_REPO,
            },
            "theme": self.get_theme(),
            "demo_mode": self.demo_mode,
            "demo_dir": str(self.demo_dir),
            "default_roots": [str(p) for p in self._active_roots()],
            "settings": self.get_settings(),
            "scan_status": self.get_scan_status(),
            "search_status": self.get_search_index_status(),
            "dashboard": self.get_dashboard_data(),
        }

    def set_demo_mode(self, enabled: bool) -> dict[str, Any]:
        with self._state_lock:
            if self._scan_status["busy"]:
                return {"ok": False, "error": "Please wait for or cancel the current scan before switching modes."}
            self.demo_mode = bool(enabled)
            if self.demo_mode:
                self.demo_paths = create_demo_sandbox(self.demo_dir, reset=False)
            self.last_scan_result = None
            self.duplicate_groups = []
            self.cleanup_candidates = []
            self.dev_caches = []
            self.last_recoverable_bytes = 0
            self._last_org_actions = []
            self._last_org_target = None
            self._last_dup_scope_label = ""
            self._cached_at = None
        self._hydrate_cache()
        return {
            "ok": True,
            "demo_mode": self.demo_mode,
            "demo_dir": str(self.demo_dir),
            "dashboard": self.get_dashboard_data(),
        }

    def reset_demo_sandbox(self) -> dict[str, Any]:
        with self._state_lock:
            if self._scan_status["busy"]:
                return {"ok": False, "error": "Please wait for or cancel the current scan first."}
            self.demo_paths = create_demo_sandbox(self.demo_dir, reset=True)
            self.demo_mode = True
            self.last_scan_result = None
            self.duplicate_groups = []
            self.cleanup_candidates = []
            self.dev_caches = []
            self.last_recoverable_bytes = 0
            self._last_org_actions = []
            self._last_org_target = None
            self._last_dup_scope_label = ""
            self._cached_at = None
        self.db.clear_cached_state("demo")

        self.db.log_activity(
            action_type="Demo Sandbox",
            summary="Created fresh Demo Sandbox sample folder",
            file_count=0,
            bytes_affected=0,
            status="completed",
            details={"path": str(self.demo_dir)},
        )
        return {
            "ok": True,
            "demo_mode": True,
            "demo_dir": str(self.demo_dir),
            "message": f"Sample test folder ready at {self.demo_dir}",
            "dashboard": self.get_dashboard_data(),
        }

    def pick_folder(self, title: str = "Select folder") -> dict[str, Any]:
        if self._window is None:
            return {"ok": False, "path": None}
        try:
            import webview

            if hasattr(webview, "FileDialog") and hasattr(webview.FileDialog, "FOLDER"):
                dialog_type = webview.FileDialog.FOLDER
            else:
                dialog_type = getattr(webview, "FOLDER_DIALOG", None)

            if dialog_type is None:
                return {"ok": False, "path": None, "error": "Folder dialog unavailable."}

            result = self._window.create_file_dialog(dialog_type)
            if result and len(result) > 0:
                return {"ok": True, "path": str(result[0])}
            return {"ok": False, "path": None}
        except Exception as exc:
            return {"ok": False, "path": None, "error": str(exc)}

    # -- Scanning (thread-safe status polling) --
    def _active_roots(self) -> list[Path]:
        if self.demo_mode:
            if not self.demo_paths:
                self.demo_paths = create_demo_sandbox(self.demo_dir, reset=False)
            return [
                self.demo_paths["Downloads"],
                self.demo_paths["Desktop"],
                self.demo_paths["Documents"],
            ]
        return get_default_user_roots()

    def _update_progress(self, prog: ScanProgress) -> None:
        parts = []
        if prog.files_scanned:
            parts.append(f"{prog.files_scanned:,} files")
        if prog.bytes_scanned:
            parts.append(format_bytes(prog.bytes_scanned))
        if prog.errors_count:
            parts.append(f"{prog.errors_count} skipped")
        if prog.current_path:
            parts.append(prog.current_path)
        detail = "  •  ".join(parts) or "Inspecting safely (read-only)…"
        with self._state_lock:
            self._scan_status.update({
                "phase": prog.phase,
                "detail": detail,
                "progress": prog.progress,
                "files_scanned": prog.files_scanned,
                "bytes_scanned": prog.bytes_scanned,
                "bytes_label": format_bytes(prog.bytes_scanned),
                "errors_count": prog.errors_count,
            })

    def _launch_background(self, task_name: str, phase: str, worker_fn) -> dict[str, Any]:
        with self._state_lock:
            if self._scan_status["busy"]:
                return {"ok": False, "error": "A scan is already running. Cancel it first."}
            cancel = threading.Event()
            self._cancel_event = cancel
            self._scan_status.update({
                "busy": True,
                "task": task_name,
                "phase": phase,
                "detail": "Preparing read-only scan…",
                "progress": None,
                "files_scanned": 0,
                "bytes_scanned": 0,
                "bytes_label": "0 B",
                "errors_count": 0,
                "last_error": None,
            })

        def _runner() -> None:
            try:
                worker_fn(cancel)
            except Exception as exc:
                with self._state_lock:
                    self._scan_status["last_error"] = str(exc)
            finally:
                with self._state_lock:
                    self._scan_status["busy"] = False
                    self._scan_status["progress"] = 1.0
                    self._scan_status["finished_seq"] += 1
                    self._cancel_event = None

        threading.Thread(target=_runner, daemon=True).start()
        return {"ok": True, "task": task_name}

    def cancel_scan(self) -> dict[str, Any]:
        with self._state_lock:
            if self._cancel_event is not None:
                self._cancel_event.set()
                self._scan_status["phase"] = "Stopping scan…"
                return {"ok": True}
        return {"ok": False}

    def get_scan_status(self) -> dict[str, Any]:
        with self._state_lock:
            return dict(self._scan_status)

    def start_full_scan(self, custom_roots: list[str] | None = None) -> dict[str, Any]:
        roots = [Path(p) for p in custom_roots if p] if custom_roots else self._active_roots()
        demo = self.demo_mode
        settings = self.get_settings()
        threshold = LARGE_FILE_BYTES_DEMO if demo else (settings["large_file_mb"] * 1024 * 1024)
        old_days = settings["old_download_days"]
        temp_dir = self.demo_paths.get("Temp") if demo else None
        dl_dir = self.demo_paths.get("Downloads") if demo else None
        caches_dir = self.demo_paths.get("Caches") if demo else None

        def _worker(cancel: threading.Event) -> None:
            scan_res = self._scanner.scan(
                roots=roots,
                large_file_threshold=threshold,
                cancel_event=cancel,
                progress_cb=self._update_progress,
            )
            dups: list[DuplicateGroup] = []
            cands: list[CleanupCandidate] = []
            caches: list[CacheCandidate] = []
            recoverable = 0

            if not scan_res.cancelled:
                dups = self._dup_finder.find_duplicates(
                    scan_res.files,
                    cancel_event=cancel,
                    progress_cb=self._update_progress,
                )
            if not cancel.is_set() and not scan_res.cancelled:
                cands, recoverable = self._recovery.scan_candidates(
                    scan_result=scan_res,
                    duplicate_groups=dups,
                    temp_dir=temp_dir,
                    downloads_dir=dl_dir,
                    demo_mode=demo,
                    cancel_event=cancel,
                    progress_cb=self._update_progress,
                    old_download_days=old_days,
                )
                caches = self._recovery.scan_dev_caches(
                    demo_mode=demo,
                    demo_caches_dir=caches_dir,
                    cancel_event=cancel,
                )
            elif cancel.is_set():
                scan_res.cancelled = True

            with self._state_lock:
                self.last_scan_result = scan_res
                self.duplicate_groups = dups
                self.cleanup_candidates = cands
                self.dev_caches = caches
                self.last_recoverable_bytes = recoverable
                self._last_dup_scope_label = ""

            if not scan_res.cancelled:
                self._persist_cache()

            dup_copies = sum(g.copies_count for g in dups)
            dup_bytes = sum(g.recoverable_bytes for g in dups)
            mode_label = "Demo Sandbox" if demo else "Computer"
            status_word = "cancelled" if scan_res.cancelled else "completed"
            c_free = get_drive_info(DEFAULT_DRIVE).free_bytes

            self.db.save_scan_snapshot(
                root_path=mode_label,
                total_files=scan_res.total_files,
                total_bytes=scan_res.total_bytes,
                duplicate_count=dup_copies,
                duplicate_bytes=dup_bytes,
                large_file_count=len(scan_res.large_files),
                recoverable_bytes=recoverable,
                drive_free_bytes=c_free,
            )
            self.db.log_activity(
                action_type="Scan",
                summary=(
                    f"{mode_label} scan {status_word}: {scan_res.total_files:,} files, "
                    f"{dup_copies} duplicate(s), {format_bytes(recoverable)} recoverable"
                ),
                file_count=scan_res.total_files,
                bytes_affected=recoverable,
                status=status_word,
            )

        return self._launch_background("full_scan", "Scanning files…", _worker)

    def start_duplicate_scan(self, custom_roots: list[str] | None = None) -> dict[str, Any]:
        demo = self.demo_mode
        temp_dir = self.demo_paths.get("Temp") if demo else None
        dl_dir = self.demo_paths.get("Downloads") if demo else None
        with self._state_lock:
            existing_files = (
                list(self.last_scan_result.files)
                if (not custom_roots and self.last_scan_result is not None and self.last_scan_result.files)
                else None
            )
            last_res = self.last_scan_result

        source = (
            [Path(p) for p in custom_roots if p]
            if custom_roots
            else (existing_files if existing_files else self._active_roots())
        )

        def _worker(cancel: threading.Event) -> None:
            dups = self._dup_finder.find_duplicates(source, cancel_event=cancel, progress_cb=self._update_progress)
            if cancel.is_set():
                return
            cands, rec = self._recovery.scan_candidates(
                scan_result=last_res,
                duplicate_groups=dups,
                temp_dir=temp_dir,
                downloads_dir=dl_dir,
                demo_mode=demo,
                cancel_event=cancel,
                progress_cb=self._update_progress,
            )
            with self._state_lock:
                self.duplicate_groups = dups
                self.cleanup_candidates = cands
                self.last_recoverable_bytes = rec
                self._last_dup_scope_label = ""

            copies = sum(g.copies_count for g in dups)
            self.db.log_activity(
                action_type="Duplicate Scan",
                summary=f"Found {len(dups)} duplicate group(s) ({copies} extra copies)",
                file_count=copies,
                bytes_affected=sum(g.recoverable_bytes for g in dups),
                status="completed",
            )

        return self._launch_background("duplicate_scan", "Checking duplicates…", _worker)

    def start_cross_folder_duplicate_scan(self, folder_a: str, folder_b: str) -> dict[str, Any]:
        pa, pb = Path(folder_a), Path(folder_b)
        if not pa.exists() or not pb.exists():
            return {"ok": False, "error": "Both folders must exist to compare."}

        def _worker(cancel: threading.Event) -> None:
            all_dups = self._dup_finder.find_duplicates(
                [pa, pb],
                cancel_event=cancel,
                progress_cb=self._update_progress,
            )
            if cancel.is_set():
                return
            # Keep only groups that have at least one file inside A AND at least one inside B
            cross: list[DuplicateGroup] = []
            for g in all_dups:
                has_a = any(_is_inside(f.path, pa) for f in g.files)
                has_b = any(_is_inside(f.path, pb) for f in g.files)
                if has_a and has_b:
                    cross.append(g)

            with self._state_lock:
                self.duplicate_groups = cross
                self._last_dup_scope_label = f"Cross-folder: {pa.name or pa} ↔ {pb.name or pb}"

            copies = sum(g.copies_count for g in cross)
            self.db.log_activity(
                action_type="Cross-Folder Compare",
                summary=f"Compared {pa} ↔ {pb}: {len(cross)} shared duplicate group(s)",
                file_count=copies,
                bytes_affected=sum(g.recoverable_bytes for g in cross),
                status="completed",
            )

        return self._launch_background("cross_dup_scan", f"Comparing {pa.name or pa} ↔ {pb.name or pb}…", _worker)

    def start_recovery_scan(self) -> dict[str, Any]:
        demo = self.demo_mode
        settings = self.get_settings()
        roots = self._active_roots()
        threshold = LARGE_FILE_BYTES_DEMO if demo else (settings["large_file_mb"] * 1024 * 1024)
        old_days = settings["old_download_days"]
        temp_dir = self.demo_paths.get("Temp") if demo else None
        dl_dir = self.demo_paths.get("Downloads") if demo else None
        caches_dir = self.demo_paths.get("Caches") if demo else None

        def _worker(cancel: threading.Event) -> None:
            with self._state_lock:
                scan_res = self.last_scan_result
                dups = list(self.duplicate_groups)

            if scan_res is None:
                scan_res = self._scanner.scan(
                    roots=roots,
                    large_file_threshold=threshold,
                    cancel_event=cancel,
                    progress_cb=self._update_progress,
                )
                if scan_res.cancelled:
                    return
                dups = self._dup_finder.find_duplicates(
                    scan_res.files,
                    cancel_event=cancel,
                    progress_cb=self._update_progress,
                )
                if cancel.is_set():
                    return

            cands, rec = self._recovery.scan_candidates(
                scan_result=scan_res,
                duplicate_groups=dups,
                temp_dir=temp_dir,
                downloads_dir=dl_dir,
                demo_mode=demo,
                cancel_event=cancel,
                progress_cb=self._update_progress,
                old_download_days=old_days,
            )
            caches = self._recovery.scan_dev_caches(
                demo_mode=demo,
                demo_caches_dir=caches_dir,
                cancel_event=cancel,
            )
            with self._state_lock:
                self.last_scan_result = scan_res
                self.duplicate_groups = dups
                self.cleanup_candidates = cands
                self.dev_caches = caches
                self.last_recoverable_bytes = rec
            self._persist_cache()

        return self._launch_background("recovery_scan", "Analyzing recoverable space…", _worker)

    # -- View Data Providers --
    def get_dashboard_data(self, drive_mount: str | None = None) -> dict[str, Any]:
        target_mount = drive_mount or DEFAULT_DRIVE
        all_drives = list_drives()
        selected = next(
            (d for d in all_drives if d.mount.upper().rstrip("\\/") == str(target_mount).upper().rstrip("\\/")),
            all_drives[0] if all_drives else get_drive_info(DEFAULT_DRIVE),
        )

        def _drive_label(mount: str) -> str:
            if mount == "/":
                return "Macintosh HD" if IS_MACOS else "/"
            if mount.startswith("/Volumes/"):
                return mount.split("/Volumes/", 1)[1]
            return mount.rstrip("\\")
        with self._state_lock:
            res = self.last_scan_result
            dups = list(self.duplicate_groups)
            cands = list(self.cleanup_candidates)
            recoverable = self.last_recoverable_bytes

        categories_breakdown: list[dict[str, Any]] = []
        if res is not None:
            dup_copies = sum(g.copies_count for g in dups)
            dup_bytes = sum(g.recoverable_bytes for g in dups)
            large_count = len(res.large_files)
            files_scanned = res.total_files
            files_caption = (
                "Cancelled early"
                if res.cancelled
                else f"In {res.elapsed_seconds:.1f}s • {format_bytes(res.total_bytes)}"
            )
            rec_caption = f"{len(cands)} candidate(s) • no double-count"
            dup_caption = f"{format_bytes(dup_bytes)} in extra copies" if dup_copies else "No duplicates found"
            has_scan = True
            total_scanned_bytes = max(1, res.total_bytes)
            for cat in CATEGORIES:
                st = res.category_stats.get(cat, {"bytes": 0, "count": 0})
                categories_breakdown.append({
                    "category": cat,
                    "bytes": st["bytes"],
                    "label": format_bytes(st["bytes"]),
                    "count": st["count"],
                    "percent": round((st["bytes"] / total_scanned_bytes) * 100.0, 1),
                })
            categories_breakdown.sort(key=lambda c: c["bytes"], reverse=True)
        else:
            snap = self.db.get_latest_snapshot()
            has_scan = False
            if snap:
                dup_copies = int(snap["duplicate_count"])
                dup_bytes = int(snap["duplicate_bytes"])
                dup_caption = f"Last scan • {format_bytes(dup_bytes)}"
                large_count = int(snap["large_file_count"])
                recoverable = int(snap["recoverable_bytes"])
                rec_caption = "From last saved scan"
                files_scanned = int(snap["total_files"])
                files_caption = f"Saved {format_timestamp(snap['timestamp'])}"
            else:
                dup_copies = 0
                dup_bytes = 0
                dup_caption = "Run a scan to inspect"
                large_count = 0
                recoverable = 0
                rec_caption = "De-duplicated estimate"
                files_scanned = 0
                files_caption = "No scan yet"

        activities = [
            {
                "id": a.id,
                "timestamp": format_timestamp(a.timestamp),
                "action_type": a.action_type,
                "summary": a.summary,
                "file_count": a.file_count,
                "bytes_label": format_bytes(a.bytes_affected) if a.bytes_affected > 0 else "",
                "status": a.status,
            }
            for a in self.db.get_recent_activities(limit=8)
        ]

        history = [
            {
                "timestamp": format_timestamp(h["timestamp"]),
                "free_bytes": int(h.get("drive_free_bytes") or 0),
                "free_label": format_bytes(int(h.get("drive_free_bytes") or 0)),
                "recoverable_bytes": int(h.get("recoverable_bytes") or 0),
                "recoverable_label": format_bytes(int(h.get("recoverable_bytes") or 0)),
            }
            for h in self.db.get_scan_history(limit=12)
        ]

        # Dynamic Smart Insights
        insights: list[dict[str, str]] = []
        if selected.percent >= 88:
            insights.append({
                "kind": "red",
                "text": f"Local Disk ({selected.mount.rstrip(chr(92))}) is {selected.percent:.1f}% full — only {format_bytes(selected.free_bytes)} remaining.",
                "action_label": "Recover Space",
                "route": "recovery",
            })
        if dup_copies > 0 and dup_bytes > 0:
            insights.append({
                "kind": "amber",
                "text": f"{dup_copies} exact SHA-256 duplicate copy file(s) can reclaim {format_bytes(dup_bytes)}.",
                "action_label": "Review Duplicates",
                "route": "duplicates",
            })
        with self._state_lock:
            caches_snapshot = list(self.dev_caches)
            cached_at = self._cached_at
        if caches_snapshot:
            top_c = caches_snapshot[0]
            insights.append({
                "kind": "blue",
                "text": f"Largest dev cache: {top_c.name} is using {format_bytes(top_c.size)}.",
                "action_label": "Inspect Caches",
                "route": "recovery",
            })
        if not insights:
            insights.append({
                "kind": "green",
                "text": "Storage looks healthy. Run a scan or organize Downloads anytime to keep it tidy.",
                "action_label": "Organize Folder",
                "route": "organizer",
            })

        return {
            "demo_mode": self.demo_mode,
            "has_scan": has_scan,
            "cached_at_label": format_timestamp(cached_at) if (has_scan and cached_at) else "",
            "insights": insights[:3],
            "drives": [
                {
                    "mount": d.mount,
                    "label": _drive_label(d.mount),
                    "total_label": format_bytes(d.total_bytes),
                    "free_label": format_bytes(d.free_bytes),
                    "percent": round(d.percent, 1),
                }
                for d in all_drives
            ],
            "drive": {
                "mount": selected.mount,
                "label": _drive_label(selected.mount),
                "total_bytes": selected.total_bytes,
                "total_label": format_bytes(selected.total_bytes),
                "used_bytes": selected.used_bytes,
                "used_label": format_bytes(selected.used_bytes),
                "free_bytes": selected.free_bytes,
                "free_label": format_bytes(selected.free_bytes),
                "percent": round(selected.percent, 1),
            },
            "kpis": {
                "duplicate_count": dup_copies,
                "duplicate_caption": dup_caption,
                "large_count": large_count,
                "large_caption": ">= 5 MB in Demo Sandbox" if self.demo_mode else f">= {self.get_settings()['large_file_mb']} MB in user folders",
                "recoverable_bytes": recoverable,
                "recoverable_label": format_bytes(recoverable),
                "recoverable_caption": rec_caption,
                "files_scanned": files_scanned,
                "files_caption": files_caption,
            },
            "categories": categories_breakdown,
            "activities": activities,
            "scan_history": history,
            "quarantine_count": len(self.db.get_quarantine_items(status="quarantined")),
        }

    def get_treemap_data(self, folder_path: str | None = None) -> dict[str, Any]:
        """Return proportional child folders & files for interactive treemap drill-down."""
        with self._state_lock:
            res = self.last_scan_result

        if res is None:
            return {"has_scan": False, "nodes": [], "breadcrumbs": [], "junctions": [], "total_label": "0 B"}

        junctions = [
            {"name": j.name, "path": str(j.path), "target": j.target}
            for j in res.junctions[:25]
        ]

        # Root level = list of scanned roots
        if not folder_path:
            root_totals: dict[str, int] = {normalize_path_key(r): 0 for r in res.roots}
            root_counts: dict[str, int] = {normalize_path_key(r): 0 for r in res.roots}
            for f in res.files:
                for r in res.roots:
                    if _is_inside(f.path, r):
                        rk = normalize_path_key(r)
                        root_totals[rk] += f.size
                        root_counts[rk] += 1
                        break
            nodes = []
            for r in res.roots:
                rk = normalize_path_key(r)
                sz = root_totals[rk]
                if sz > 0:
                    nodes.append({
                        "kind": "folder",
                        "name": r.name or str(r),
                        "path": str(r),
                        "size": sz,
                        "size_label": format_bytes(sz),
                        "file_count": root_counts[rk],
                        "category": "Folders",
                    })
            nodes.sort(key=lambda n: n["size"], reverse=True)
            total = sum(n["size"] for n in nodes) or 1
            for n in nodes:
                n["percent"] = round((n["size"] / total) * 100.0, 1)
            return {
                "has_scan": True,
                "current_path": None,
                "total_bytes": sum(n["size"] for n in nodes),
                "total_label": format_bytes(sum(n["size"] for n in nodes)),
                "breadcrumbs": [{"label": "All Scanned Folders", "path": ""}],
                "nodes": nodes,
                "junctions": junctions,
            }

        target = Path(folder_path)
        t_norm = normalize_path_key(target).rstrip("\\/")
        child_folders: dict[str, list] = {}  # key -> [Path, bytes, count]
        direct_files = []

        for f in res.files:
            if not _is_inside(f.path, target):
                continue
            p_norm = normalize_path_key(f.parent).rstrip("\\/")
            if p_norm == t_norm:
                direct_files.append(f)
            else:
                # Find immediate child folder under target
                rel = os.path.relpath(str(f.path), str(target))
                first_part = rel.split(os.sep, 1)[0]
                child_dir = target / first_part
                ck = normalize_path_key(child_dir)
                rec = child_folders.get(ck)
                if rec is None:
                    child_folders[ck] = [child_dir, f.size, 1]
                else:
                    rec[1] += f.size
                    rec[2] += 1

        nodes = []
        for cdir, sz, cnt in child_folders.values():
            nodes.append({
                "kind": "folder",
                "name": cdir.name,
                "path": str(cdir),
                "size": sz,
                "size_label": format_bytes(sz),
                "file_count": cnt,
                "category": "Folders",
            })
        for f in direct_files:
            nodes.append({
                "kind": "file",
                "name": f.name,
                "path": str(f.path),
                "size": f.size,
                "size_label": format_bytes(f.size),
                "file_count": 1,
                "category": f.category,
            })

        nodes.sort(key=lambda n: n["size"], reverse=True)
        total_raw = sum(n["size"] for n in nodes)
        total = max(1, total_raw)
        # Keep top 22 items; group tiny remainder if needed
        if len(nodes) > 22:
            tail = nodes[22:]
            tail_sz = sum(x["size"] for x in tail)
            nodes = nodes[:22]
            if tail_sz > 0:
                nodes.append({
                    "kind": "other",
                    "name": f"+{len(tail)} smaller items",
                    "path": str(target),
                    "size": tail_sz,
                    "size_label": format_bytes(tail_sz),
                    "file_count": sum(x["file_count"] for x in tail),
                    "category": "Other",
                })
        for n in nodes:
            n["percent"] = round((n["size"] / total) * 100.0, 1)

        # Breadcrumbs back to matched scan root
        breadcrumbs = [{"label": "All Scanned Folders", "path": ""}]
        matched_root = next((r for r in res.roots if _is_inside(target, r)), None)
        if matched_root is not None:
            breadcrumbs.append({"label": matched_root.name or str(matched_root), "path": str(matched_root)})
            if normalize_path_key(target) != normalize_path_key(matched_root):
                rel_parts = os.path.relpath(str(target), str(matched_root)).split(os.sep)
                acc = matched_root
                for part in rel_parts:
                    acc = acc / part
                    breadcrumbs.append({"label": part, "path": str(acc)})
        else:
            breadcrumbs.append({"label": target.name or str(target), "path": str(target)})

        return {
            "has_scan": True,
            "current_path": str(target),
            "total_bytes": total_raw,
            "total_label": format_bytes(total_raw),
            "breadcrumbs": breadcrumbs,
            "nodes": nodes,
            "junctions": junctions,
        }

    def get_analyzer_data(
        self,
        tab: str = "files",
        sort_by: str = "size",
        desc: bool = True,
        query: str = "",
        page: int = 0,
        page_size: int = 50,
    ) -> dict[str, Any]:
        with self._state_lock:
            res = self.last_scan_result

        if res is None:
            return {
                "has_scan": False,
                "demo_mode": self.demo_mode,
                "categories": [],
                "top_extensions": [],
                "items": [],
                "junction_count": 0,
                "total_items": 0,
                "page": 0,
                "max_page": 0,
                "page_size": page_size,
                "total_bytes_label": "0 B",
                "total_files": 0,
            }

        total_bytes = max(1, res.total_bytes)
        categories = sorted(
            [
                {
                    "category": cat,
                    "bytes": res.category_stats.get(cat, {"bytes": 0, "count": 0})["bytes"],
                    "label": format_bytes(res.category_stats.get(cat, {"bytes": 0, "count": 0})["bytes"]),
                    "count": res.category_stats.get(cat, {"bytes": 0, "count": 0})["count"],
                    "percent": round((res.category_stats.get(cat, {"bytes": 0, "count": 0})["bytes"] / total_bytes) * 100.0, 1),
                }
                for cat in CATEGORIES
            ],
            key=lambda x: x["bytes"],
            reverse=True,
        )
        top_extensions = [
            {
                "ext": ext,
                "bytes": b,
                "label": format_bytes(b),
                "count": cnt,
                "percent": round((b / total_bytes) * 100.0, 1),
            }
            for ext, b, cnt in res.extension_stats
        ]

        q = (query or "").strip().lower()
        page_size = max(10, min(200, int(page_size)))

        if tab == "folders":
            folders = list(res.folder_stats)
            if q:
                folders = [d for d in folders if q in str(d.path).lower()]
            if sort_by == "name":
                folders.sort(key=lambda d: d.name.lower(), reverse=desc)
            elif sort_by == "mtime":
                folders.sort(key=lambda d: d.mtime, reverse=desc)
            else:
                folders.sort(key=lambda d: d.total_bytes, reverse=desc)
            total_items = len(folders)
            max_page = max(0, (total_items - 1) // page_size)
            cur_page = max(0, min(int(page), max_page))
            slice_items = folders[cur_page * page_size : (cur_page + 1) * page_size]
            items = [
                {
                    "name": d.name,
                    "path": str(d.path),
                    "parent": str(d.path.parent),
                    "size": d.total_bytes,
                    "size_label": format_bytes(d.total_bytes),
                    "file_count": d.file_count,
                    "mtime_label": format_timestamp(d.mtime),
                    "percent": round((d.total_bytes / total_bytes) * 100.0, 1),
                }
                for d in slice_items
            ]
        elif tab == "types":
            exts = list(res.extension_stats)
            if q:
                exts = [e for e in exts if q in e[0].lower()]
            if sort_by == "name":
                exts.sort(key=lambda e: e[0].lower(), reverse=desc)
            elif sort_by == "mtime":
                exts.sort(key=lambda e: e[2], reverse=desc)
            else:
                exts.sort(key=lambda e: e[1], reverse=desc)
            total_items = len(exts)
            max_page = 0
            cur_page = 0
            items = [
                {
                    "ext": ext,
                    "bytes": b,
                    "size_label": format_bytes(b),
                    "count": cnt,
                    "percent": round((b / total_bytes) * 100.0, 1),
                }
                for ext, b, cnt in exts
            ]
        else:
            files = list(res.files)
            if q:
                files = [f for f in files if q in f.name.lower() or q in str(f.parent).lower()]
            if sort_by == "name":
                files.sort(key=lambda f: f.name.lower(), reverse=desc)
            elif sort_by == "mtime":
                files.sort(key=lambda f: f.mtime, reverse=desc)
            else:
                files.sort(key=lambda f: f.size, reverse=desc)
            total_items = len(files)
            max_page = max(0, (total_items - 1) // page_size)
            cur_page = max(0, min(int(page), max_page))
            slice_items = files[cur_page * page_size : (cur_page + 1) * page_size]
            items = [
                {
                    "name": f.name,
                    "path": str(f.path),
                    "parent": str(f.parent),
                    "size": f.size,
                    "size_label": format_bytes(f.size),
                    "category": f.category,
                    "extension": f.extension,
                    "mtime_label": format_timestamp(f.mtime),
                }
                for f in slice_items
            ]

        return {
            "has_scan": True,
            "demo_mode": self.demo_mode,
            "roots": [str(r) for r in res.roots],
            "total_bytes_label": format_bytes(res.total_bytes),
            "total_files": res.total_files,
            "skipped_errors": res.skipped_errors,
            "junction_count": len(res.junctions),
            "elapsed_seconds": round(res.elapsed_seconds, 2),
            "categories": categories,
            "top_extensions": top_extensions[:8],
            "items": items,
            "total_items": total_items,
            "page": cur_page,
            "max_page": max_page,
            "page_size": page_size,
        }

    def get_duplicates_data(self) -> dict[str, Any]:
        with self._state_lock:
            groups = list(self.duplicate_groups)
            has_scan = self.last_scan_result is not None
            scope_label = self._last_dup_scope_label

        total_copies = sum(g.copies_count for g in groups)
        total_recoverable = sum(g.recoverable_bytes for g in groups)
        serialized = []
        for idx, g in enumerate(groups[:100]):
            serialized.append({
                "index": idx + 1,
                "sha256": g.sha256,
                "sha256_short": g.sha256[:16],
                "size": g.size,
                "size_label": format_bytes(g.size),
                "recoverable_bytes": g.recoverable_bytes,
                "recoverable_label": format_bytes(g.recoverable_bytes),
                "files": [
                    {
                        "name": f.name,
                        "path": str(f.path),
                        "parent": str(f.parent),
                        "size": f.size,
                        "size_label": format_bytes(f.size),
                        "mtime": f.mtime,
                        "mtime_label": format_timestamp(f.mtime),
                        "is_original": f.is_original,
                    }
                    for f in g.files
                ],
            })

        return {
            "has_scan": has_scan or bool(scope_label),
            "scope_label": scope_label,
            "group_count": len(groups),
            "total_copies": total_copies,
            "total_recoverable": total_recoverable,
            "total_recoverable_label": format_bytes(total_recoverable),
            "groups": serialized,
            "truncated": len(groups) > 100,
        }

    def _resolve_organizer_folder(self, target_key: str, custom_path: str | None = None) -> Path | None:
        if target_key == "Custom" and custom_path:
            return Path(custom_path)
        if self.demo_mode:
            if not self.demo_paths:
                self.demo_paths = create_demo_sandbox(self.demo_dir, reset=False)
            return self.demo_paths.get(target_key)
        return Path.home() / target_key

    def get_organizer_preview(self, target_key: str = "Downloads", custom_path: str | None = None) -> dict[str, Any]:
        folder = self._resolve_organizer_folder(target_key, custom_path)
        if folder is None or not folder.exists():
            return {"ok": False, "error": f"Folder not found: {folder}", "actions": [], "target_path": str(folder or "")}

        settings = self.get_settings()
        try:
            actions = self._organizer.preview_organization(
                folder,
                by_date=bool(settings["organize_by_date"]),
                extra_ignore_exts=self._parsed_ignore_exts(),
            )
        except (FileNotFoundError, PermissionError, ValueError) as exc:
            return {"ok": False, "error": str(exc), "actions": [], "target_path": str(folder)}

        with self._state_lock:
            self._last_org_actions = actions
            self._last_org_target = folder

        counts = Counter(a.category for a in actions)
        category_counts = [
            {"category": cat, "count": counts[cat]}
            for cat in CATEGORIES
            if counts.get(cat, 0) > 0
        ]

        return {
            "ok": True,
            "target_path": str(folder),
            "category_counts": category_counts,
            "total_bytes": sum(a.size for a in actions),
            "total_bytes_label": format_bytes(sum(a.size for a in actions)),
            "rename_count": sum(1 for a in actions if a.will_rename),
            "actions": [
                {
                    "source_path": str(a.source_path),
                    "source_name": a.source_path.name,
                    "destination_path": str(a.destination_path),
                    "destination_name": a.destination_path.name,
                    "category": a.category,
                    "size": a.size,
                    "size_label": format_bytes(a.size),
                    "will_rename": a.will_rename,
                }
                for a in actions
            ],
        }

    def execute_organizer(self, selected_sources: list[str]) -> dict[str, Any]:
        selected_keys = {normalize_path_key(p) for p in selected_sources}
        with self._state_lock:
            actions = list(self._last_org_actions)

        to_run = []
        for a in actions:
            a.selected = normalize_path_key(a.source_path) in selected_keys
            if a.selected:
                to_run.append(a)

        if not to_run:
            return {"ok": False, "error": "No files selected to organize."}

        moved, errors = self._organizer.execute_organization(to_run, self.db)
        with self._state_lock:
            self._last_org_actions = []
            self._last_org_target = None
        self._prune_removed_paths()

        return {
            "ok": True,
            "moved_count": moved,
            "errors": errors,
            "message": f"Organized {moved} file(s) safely into category folders.",
        }

    def get_recovery_data(self, category_filter: str = "All") -> dict[str, Any]:
        with self._state_lock:
            cands = list(self.cleanup_candidates)
            caches = list(self.dev_caches)
            total_rec = self.last_recoverable_bytes
            has_scan = self.last_scan_result is not None

        counts = Counter(c.reason_category for c in cands)
        cat_bytes: dict[str, int] = {
            "Temporary Files": 0,
            "Old Installers": 0,
            "Large Unused Downloads": 0,
            "Duplicate Copies": 0,
            "Safe Leftovers": 0,
        }
        for c in cands:
            cat_bytes[c.reason_category] = cat_bytes.get(c.reason_category, 0) + c.size
        cache_total_b = sum(dc.size for dc in caches)
        cat_bytes["Dev & App Caches"] = cache_total_b

        if category_filter and category_filter != "All":
            visible = [c for c in cands if c.reason_category == category_filter]
        else:
            visible = cands

        return {
            "has_scan": has_scan or bool(cands),
            "total_count": len(cands),
            "total_recoverable": total_rec,
            "total_recoverable_label": format_bytes(total_rec),
            "category_counts": {
                "All": len(cands),
                "Temporary Files": counts.get("Temporary Files", 0),
                "Old Installers": counts.get("Old Installers", 0),
                "Large Unused Downloads": counts.get("Large Unused Downloads", 0),
                "Duplicate Copies": counts.get("Duplicate Copies", 0),
                "Safe Leftovers": counts.get("Safe Leftovers", 0),
            },
            "category_bytes": [
                {
                    "category": k,
                    "bytes": v,
                    "label": format_bytes(v),
                    "count": len(caches) if k == "Dev & App Caches" else counts.get(k, 0),
                }
                for k, v in cat_bytes.items()
                if v > 0
            ],
            "candidates": [
                {
                    "name": c.name,
                    "path": str(c.path),
                    "parent": str(c.path.parent),
                    "size": c.size,
                    "size_label": format_bytes(c.size),
                    "mtime_label": format_timestamp(c.mtime),
                    "reason_category": c.reason_category,
                    "reason_detail": c.reason_detail,
                }
                for c in visible[:200]
            ],
            "dev_caches": [
                {
                    "id": dc.id,
                    "name": dc.name,
                    "path": str(dc.path),
                    "size": dc.size,
                    "size_label": format_bytes(dc.size),
                    "file_count": dc.file_count,
                    "description": dc.description,
                }
                for dc in caches
            ],
            "dev_cache_total_label": format_bytes(sum(dc.size for dc in caches)),
            "truncated": len(visible) > 200,
        }

    def get_dev_caches(self) -> dict[str, Any]:
        caches_dir = self.demo_paths.get("Caches") if self.demo_mode else None
        caches = self._recovery.scan_dev_caches(
            demo_mode=self.demo_mode,
            demo_caches_dir=caches_dir,
        )
        with self._state_lock:
            self.dev_caches = caches
        return {
            "ok": True,
            "total_label": format_bytes(sum(c.size for c in caches)),
            "dev_caches": [
                {
                    "id": dc.id,
                    "name": dc.name,
                    "path": str(dc.path),
                    "size": dc.size,
                    "size_label": format_bytes(dc.size),
                    "file_count": dc.file_count,
                    "description": dc.description,
                }
                for dc in caches
            ],
        }

    def clear_dev_cache(self, path_str: str) -> dict[str, Any]:
        with self._state_lock:
            allowed = [dc.path for dc in self.dev_caches]
        ok, msg, freed = self._recovery.clear_cache_folder(Path(path_str), self.db, allowed_roots=allowed)
        if ok:
            with self._state_lock:
                self.dev_caches = [dc for dc in self.dev_caches if normalize_path_key(dc.path) != normalize_path_key(path_str)]
        return {"ok": ok, "message": msg, "error": None if ok else msg, "freed_label": format_bytes(freed)}

    def execute_quarantine(self, paths: list[str], reason: str = "User-approved quarantine") -> dict[str, Any]:
        path_objs = [Path(p) for p in paths]
        moved, moved_bytes, errors = self._recovery.quarantine_files(
            paths=path_objs,
            db=self.db,
            quarantine_root=self.quarantine_dir,
            reason=reason,
        )
        self._prune_removed_paths()
        return {
            "ok": True,
            "moved_count": moved,
            "bytes_affected": moved_bytes,
            "bytes_label": format_bytes(moved_bytes),
            "errors": errors,
            "message": f"Moved {moved} file(s) ({format_bytes(moved_bytes)}) to Quarantine.",
        }

    def execute_recycle(self, paths: list[str], reason: str = "User-approved deletion") -> dict[str, Any]:
        path_objs = [Path(p) for p in paths]
        deleted, deleted_bytes, errors = self._recovery.send_files_to_recycle_bin(
            paths=path_objs,
            db=self.db,
            reason=reason,
        )
        self._prune_removed_paths()
        return {
            "ok": True,
            "deleted_count": deleted,
            "bytes_affected": deleted_bytes,
            "bytes_label": format_bytes(deleted_bytes),
            "errors": errors,
            "message": f"Sent {deleted} file(s) ({format_bytes(deleted_bytes)}) to the Windows Recycle Bin.",
        }

    def get_activity_data(self) -> dict[str, Any]:
        raw_q = self.db.get_quarantine_items(limit=250)
        batch_restorable = Counter(
            r.batch_id for r in raw_q if r.status in ("quarantined", "organized")
        )
        quarantine = [
            {
                "id": r.id,
                "batch_id": r.batch_id,
                "batch_restorable_count": batch_restorable.get(r.batch_id, 0),
                "timestamp": format_timestamp(r.timestamp),
                "operation_type": r.operation_type,
                "name": Path(r.original_path).name,
                "original_path": r.original_path,
                "current_path": r.current_path,
                "file_size": r.file_size,
                "size_label": format_bytes(r.file_size),
                "status": r.status,
                "restored_at": format_timestamp(r.restored_at) if r.restored_at else None,
                "notes": r.notes,
            }
            for r in raw_q
        ]
        activities = [
            {
                "id": a.id,
                "timestamp": format_timestamp(a.timestamp),
                "action_type": a.action_type,
                "summary": a.summary,
                "file_count": a.file_count,
                "bytes_label": format_bytes(a.bytes_affected) if a.bytes_affected > 0 else "—",
                "status": a.status,
            }
            for a in self.db.get_recent_activities(limit=200)
        ]
        return {"quarantine_items": quarantine, "activities": activities}

    def restore_quarantine_item(self, item_id: int) -> dict[str, Any]:
        records = [r for r in self.db.get_quarantine_items(limit=500) if r.id == int(item_id)]
        if not records:
            return {"ok": False, "error": "Record not found."}
        ok, msg = self._recovery.restore_item(records[0], self.db)
        return {"ok": ok, "message": msg, "error": None if ok else msg}

    def restore_batch(self, batch_id: str) -> dict[str, Any]:
        count, total_bytes, errors = self._recovery.restore_batch(batch_id, self.db)
        if count == 0 and errors:
            return {"ok": False, "error": errors[0], "restored_count": 0, "errors": errors}
        return {
            "ok": True,
            "restored_count": count,
            "bytes_label": format_bytes(total_bytes),
            "errors": errors,
            "message": f"Restored {count} file(s) ({format_bytes(total_bytes)}) from batch.",
        }

    def recycle_quarantined_item(self, item_id: int) -> dict[str, Any]:
        records = [r for r in self.db.get_quarantine_items(limit=500) if r.id == int(item_id)]
        if not records:
            return {"ok": False, "error": "Record not found."}
        ok, msg = self._recovery.recycle_quarantined_item(records[0], self.db)
        return {"ok": ok, "message": msg, "error": None if ok else msg}

    def get_search_index_status(self) -> dict[str, Any]:
        return self.search_index.get_status()

    def start_search_index_build(self, custom_roots: list[str] | None = None) -> dict[str, Any]:
        roots = (
            [Path(p) for p in custom_roots if p]
            if custom_roots
            else get_default_index_roots(demo_mode=self.demo_mode, demo_dir=self.demo_dir)
        )
        if not roots:
            return {"ok": False, "error": "No valid folders found to index."}

        def _worker(cancel: threading.Event) -> None:
            summary = self.search_index.build_index(
                roots=roots,
                cancel_event=cancel,
                progress_cb=self._update_progress,
            )
            if not summary.get("cancelled"):
                self.db.log_activity(
                    action_type="Search Index",
                    summary=(
                        f"Indexed {summary['total_entries']:,} item(s) "
                        f"({summary['total_files']:,} files, {summary['total_dirs']:,} folders) "
                        f"in {summary['elapsed_seconds']}s"
                    ),
                    file_count=int(summary["total_files"]),
                    bytes_affected=0,
                    status="completed",
                )

        return self._launch_background("search_index", "Building fast search index…", _worker)

    def instant_search(
        self,
        query: str,
        drive: str = "All",
        category: str = "All",
        sort_by: str = "relevance",
        limit: int = 150,
    ) -> dict[str, Any]:
        return self.search_index.search(
            query=query,
            drive=drive,
            category=category,
            sort_by=sort_by,
            limit=limit,
        )

    def open_file(self, path_str: str) -> dict[str, Any]:
        p = Path(path_str)
        if not p.exists():
            return {"ok": False, "error": "File or folder no longer exists."}
        try:
            if sys.platform == "win32":
                os.startfile(str(p))  # type: ignore[attr-defined]
            elif sys.platform == "darwin":
                subprocess.Popen(["open", str(p)])
            else:
                subprocess.Popen(["xdg-open", str(p)])
            return {"ok": True}
        except OSError as exc:
            return {"ok": False, "error": str(exc)}

    def check_for_updates(self) -> dict[str, Any]:
        """Opt-in check against GitHub Releases API (never downloads or runs code automatically)."""
        def _ver_tuple(v: str) -> tuple[int, ...]:
            cleaned = v.strip().lstrip("vV").split("-")[0]
            parts = []
            for tok in cleaned.split("."):
                try:
                    parts.append(int(tok))
                except ValueError:
                    parts.append(0)
            return tuple(parts)

        url = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
        req = urllib.request.Request(url, headers={"User-Agent": f"ClearSpace/{APP_VERSION}"})
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            tag = str(data.get("tag_name") or "").strip()
            html_url = str(data.get("html_url") or f"https://github.com/{GITHUB_REPO}/releases/latest")
            update_avail = bool(tag) and (_ver_tuple(tag) > _ver_tuple(APP_VERSION))
            return {
                "ok": True,
                "current_version": APP_VERSION,
                "latest_version": tag.lstrip("vV") or APP_VERSION,
                "update_available": update_avail,
                "release_url": html_url,
                "message": (
                    f"Update available: v{tag.lstrip('vV')} (you have v{APP_VERSION})."
                    if update_avail
                    else f"You're on the latest version (v{APP_VERSION})."
                ),
            }
        except Exception:
            return {
                "ok": False,
                "current_version": APP_VERSION,
                "latest_version": APP_VERSION,
                "update_available": False,
                "release_url": f"https://github.com/{GITHUB_REPO}/releases/latest",
                "message": "Could not reach GitHub Releases right now (repo may be private or offline).",
            }

    def open_external_url(self, url: str) -> dict[str, Any]:
        allowed_prefix = f"https://github.com/{GITHUB_REPO}"
        if not str(url).startswith(allowed_prefix):
            return {"ok": False, "error": "Blocked non-ClearSpace URL."}
        try:
            webbrowser.open(url)
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def global_search(self, query: str, limit: int = 12) -> dict[str, Any]:
        """Fast search across FTS5 index (preferred) or last scan for Ctrl+K Command Palette."""
        q = (query or "").strip()
        if not q:
            return {"items": []}

        if self.search_index.get_status()["ready"]:
            sr = self.search_index.search(query=q, limit=limit)
            return {
                "items": [
                    {
                        "kind": "folder" if it["is_dir"] else "file",
                        "name": it["name"],
                        "path": it["path"],
                        "subtitle": f"{it['drive']} • {it['category']} • {it['size_label']} • {it['parent']}",
                        "size": it["size"],
                    }
                    for it in sr["items"]
                ],
                "elapsed_ms": sr["elapsed_ms"],
            }

        ql = q.lower()
        with self._state_lock:
            res = self.last_scan_result
        if res is None:
            return {"items": []}

        hits = []
        for f in res.files:
            if ql in f.name.lower() or ql in str(f.parent).lower():
                hits.append({
                    "kind": "file",
                    "name": f.name,
                    "path": str(f.path),
                    "subtitle": f"{f.category} • {format_bytes(f.size)} • {f.parent}",
                    "size": f.size,
                })
        hits.sort(key=lambda h: h["size"], reverse=True)
        return {"items": hits[:limit]}

    def preview_file(self, path_str: str) -> dict[str, Any]:
        p = Path(path_str)
        if not p.exists() or not p.is_file():
            return {"ok": False, "error": "File does not exist or cannot be accessed."}
        try:
            st = p.stat()
            size = int(st.st_size)
            sha256 = compute_sha256(p) if size <= 150 * 1024 * 1024 else None
            ext = p.suffix.lower()
            preview_kind = "none"
            preview_data = ""
            extra_meta: dict[str, Any] = {}

            if ext in {".png", ".jpg", ".jpeg", ".bmp", ".gif", ".webp"}:
                try:
                    with Image.open(p) as im:
                        extra_meta["dimensions"] = f"{im.width} × {im.height} px"
                        im = im.convert("RGB")
                        im.thumbnail((640, 340))
                        buf = io.BytesIO()
                        im.save(buf, format="PNG")
                        preview_kind = "image"
                        preview_data = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
                except Exception:
                    preview_kind = "none"
            elif ext == ".zip":
                try:
                    with zipfile.ZipFile(p, "r") as zf:
                        infos = zf.infolist()
                        entries = [
                            {
                                "name": zi.filename,
                                "size_label": format_bytes(zi.file_size),
                                "is_dir": zi.is_dir(),
                            }
                            for zi in infos[:60]
                        ]
                        extra_meta["archive_total"] = len(infos)
                        extra_meta["archive_entries"] = entries
                        preview_kind = "archive"
                except Exception:
                    preview_kind = "none"
            elif ext in {".txt", ".md", ".csv", ".json", ".log", ".xml", ".yaml", ".yml", ".py", ".js", ".css", ".html"}:
                try:
                    text = p.read_text(encoding="utf-8", errors="replace")
                    extra_meta["line_count"] = text.count("\n") + 1
                    preview_kind = "text"
                    preview_data = text[:5000]
                except OSError:
                    preview_kind = "none"

            return {
                "ok": True,
                "name": p.name,
                "path": str(p),
                "parent": str(p.parent),
                "size_label": format_bytes(size),
                "mtime_label": format_timestamp(st.st_mtime),
                "sha256": f"{sha256[:28]}…" if sha256 else "Skipped (file > 150 MB)",
                "preview_kind": preview_kind,
                "preview_data": preview_data,
                **extra_meta,
            }
        except OSError as exc:
            return {"ok": False, "error": str(exc)}

    def reveal_in_explorer(self, path_str: str) -> dict[str, Any]:
        p = Path(path_str)
        try:
            if sys.platform == "win32":
                if p.exists():
                    subprocess.Popen(["explorer", f"/select,{p}"])
                elif p.parent.exists():
                    subprocess.Popen(["explorer", str(p.parent)])
            elif sys.platform == "darwin":
                if p.exists():
                    subprocess.Popen(["open", "-R", str(p)])
                elif p.parent.exists():
                    subprocess.Popen(["open", str(p.parent)])
            else:
                target = p.parent if p.is_file() else p
                if target.exists():
                    subprocess.Popen(["xdg-open", str(target)])
            return {"ok": True}
        except OSError as exc:
            return {"ok": False, "error": str(exc)}

    def get_charts_data(self) -> dict[str, Any]:
        """Compute sunburst, age histogram, size tier buckets, and top folders for SVG charts."""
        with self._state_lock:
            res = self.last_scan_result

        if res is None or not res.files:
            return {
                "has_scan": False,
                "total_bytes": 0,
                "total_label": "0 B",
                "total_files": 0,
                "sunburst": [],
                "age_buckets": [],
                "size_buckets": [],
                "top_folders": [],
            }

        total_bytes = sum(f.size for f in res.files)
        total_div = max(1, total_bytes)
        now = time.time()

        # Sunburst: inner ring = Categories, outer ring = top 4 extensions per category
        cat_ext_bytes: dict[str, dict[str, int]] = {c: {} for c in CATEGORIES}
        cat_ext_cnt: dict[str, dict[str, int]] = {c: {} for c in CATEGORIES}
        cat_bytes_map: dict[str, int] = {c: 0 for c in CATEGORIES}
        cat_cnt_map: dict[str, int] = {c: 0 for c in CATEGORIES}

        # Age buckets
        age_defs = [
            ("7d", "< 7 days", 7 * 86400),
            ("30d", "7–30 days", 30 * 86400),
            ("6m", "1–6 months", 180 * 86400),
            ("1y", "6–12 months", 365 * 86400),
            ("old", "> 1 year", float("inf")),
        ]
        age_totals = [[0, 0] for _ in age_defs]  # [bytes, count]

        # Size tier buckets
        size_defs = [
            ("xs", "< 100 KB", 100 * 1024),
            ("sm", "100 KB–1 MB", 1024 * 1024),
            ("md", "1–10 MB", 10 * 1024 * 1024),
            ("lg", "10–100 MB", 100 * 1024 * 1024),
            ("xl", "> 100 MB", float("inf")),
        ]
        size_totals = [[0, 0] for _ in size_defs]  # [bytes, count]

        for f in res.files:
            cat = f.category if f.category in cat_bytes_map else "Other"
            cat_bytes_map[cat] += f.size
            cat_cnt_map[cat] += 1
            cat_ext_bytes[cat][f.extension] = cat_ext_bytes[cat].get(f.extension, 0) + f.size
            cat_ext_cnt[cat][f.extension] = cat_ext_cnt[cat].get(f.extension, 0) + 1

            age = max(0.0, now - f.mtime)
            for idx, (_k, _lbl, limit) in enumerate(age_defs):
                if age < limit:
                    age_totals[idx][0] += f.size
                    age_totals[idx][1] += 1
                    break

            for idx, (_k, _lbl, limit) in enumerate(size_defs):
                if f.size < limit:
                    size_totals[idx][0] += f.size
                    size_totals[idx][1] += 1
                    break

        sunburst = []
        for cat in sorted(CATEGORIES, key=lambda c: cat_bytes_map[c], reverse=True):
            cb = cat_bytes_map[cat]
            if cb <= 0:
                continue
            exts_sorted = sorted(cat_ext_bytes[cat].items(), key=lambda x: x[1], reverse=True)
            children = []
            for ext, eb in exts_sorted[:4]:
                children.append({
                    "ext": ext,
                    "bytes": eb,
                    "label": format_bytes(eb),
                    "count": cat_ext_cnt[cat][ext],
                    "percent": round((eb / total_div) * 100.0, 1),
                })
            if len(exts_sorted) > 4:
                rest_b = sum(eb for _e, eb in exts_sorted[4:])
                rest_c = sum(cat_ext_cnt[cat][e] for e, _eb in exts_sorted[4:])
                if rest_b > 0:
                    children.append({
                        "ext": "other",
                        "bytes": rest_b,
                        "label": format_bytes(rest_b),
                        "count": rest_c,
                        "percent": round((rest_b / total_div) * 100.0, 1),
                    })
            sunburst.append({
                "category": cat,
                "bytes": cb,
                "label": format_bytes(cb),
                "count": cat_cnt_map[cat],
                "percent": round((cb / total_div) * 100.0, 1),
                "children": children,
            })

        age_buckets = [
            {
                "key": key,
                "label": lbl,
                "bytes": age_totals[i][0],
                "size_label": format_bytes(age_totals[i][0]),
                "count": age_totals[i][1],
                "percent": round((age_totals[i][0] / total_div) * 100.0, 1),
            }
            for i, (key, lbl, _lim) in enumerate(age_defs)
        ]

        size_buckets = [
            {
                "key": key,
                "label": lbl,
                "bytes": size_totals[i][0],
                "size_label": format_bytes(size_totals[i][0]),
                "count": size_totals[i][1],
                "percent": round((size_totals[i][0] / total_div) * 100.0, 1),
            }
            for i, (key, lbl, _lim) in enumerate(size_defs)
        ]

        top_folders = [
            {
                "name": d.name,
                "path": str(d.path),
                "bytes": d.total_bytes,
                "size_label": format_bytes(d.total_bytes),
                "file_count": d.file_count,
                "percent": round((d.total_bytes / total_div) * 100.0, 1),
            }
            for d in res.folder_stats[:8]
            if d.total_bytes > 0
        ]

        return {
            "has_scan": True,
            "total_bytes": total_bytes,
            "total_label": format_bytes(total_bytes),
            "total_files": len(res.files),
            "sunburst": sunburst,
            "age_buckets": age_buckets,
            "size_buckets": size_buckets,
            "top_folders": top_folders,
        }

    def compare_images(self, path_a: str, path_b: str) -> dict[str, Any]:
        """Load side-by-side image previews and verify SHA-256 identity."""
        def _load(p_str: str) -> dict[str, Any]:
            p = Path(p_str)
            st = p.stat()
            sha = compute_sha256(p) or ""
            thumb = ""
            dims = "—"
            with Image.open(p) as im:
                dims = f"{im.width} × {im.height} px"
                im = im.convert("RGB")
                im.thumbnail((420, 280))
                buf = io.BytesIO()
                im.save(buf, format="PNG")
                thumb = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
            return {
                "name": p.name,
                "path": str(p),
                "parent": str(p.parent),
                "size_label": format_bytes(st.st_size),
                "mtime_label": format_timestamp(st.st_mtime),
                "dimensions": dims,
                "sha256": sha,
                "sha256_short": sha[:16] if sha else "—",
                "thumb": thumb,
            }

        try:
            a = _load(path_a)
            b = _load(path_b)
            return {
                "ok": True,
                "a": a,
                "b": b,
                "identical_bytes": bool(a["sha256"] and a["sha256"] == b["sha256"]),
            }
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def _prune_removed_paths(self) -> None:
        with self._state_lock:
            new_groups: list[DuplicateGroup] = []
            for g in self.duplicate_groups:
                remaining = [f for f in g.files if f.path.exists()]
                if len(remaining) >= 2:
                    remaining[0].is_original = True
                    for rf in remaining[1:]:
                        rf.is_original = False
                    new_groups.append(DuplicateGroup(sha256=g.sha256, size=g.size, files=remaining))
            self.duplicate_groups = new_groups
            self.cleanup_candidates = [c for c in self.cleanup_candidates if c.path.exists()]
            if self.last_scan_result is not None:
                self.last_scan_result.files = [f for f in self.last_scan_result.files if f.path.exists()]
                self.last_scan_result.large_files = [f for f in self.last_scan_result.large_files if f.path.exists()]
                self.last_scan_result.total_files = len(self.last_scan_result.files)
            self.last_recoverable_bytes = calculate_recoverable_bytes(
                (c.path, c.size) for c in self.cleanup_candidates
            )
        self._persist_cache()
