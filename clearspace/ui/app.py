"""Main ClearSpace CustomTkinter application window and background task coordinator."""

from __future__ import annotations

import queue
import threading
import tkinter as tk
from collections.abc import Callable
from pathlib import Path
from tkinter import messagebox
from typing import Any

import customtkinter as ctk

from clearspace.config import (
    APP_NAME,
    APP_VERSION,
    DEFAULT_DEMO_DIR,
    DEFAULT_QUARANTINE_DIR,
    LARGE_FILE_BYTES_DEFAULT,
    LARGE_FILE_BYTES_DEMO,
    format_bytes,
)
from clearspace.db import ClearSpaceDB
from clearspace.duplicates import DuplicateFinder
from clearspace.models import CleanupCandidate, DuplicateGroup, ScanProgress, ScanResult
from clearspace.recovery import SpaceRecoveryEngine
from clearspace.sandbox_demo import create_demo_sandbox
from clearspace.scanner import StorageScanner, get_default_user_roots
from clearspace.ui.theme import COLORS, RADIUS_BUTTON, font
from clearspace.ui.views.activity_view import ActivityView
from clearspace.ui.views.analyzer_view import AnalyzerView
from clearspace.ui.views.dashboard_view import DashboardView
from clearspace.ui.views.duplicates_view import DuplicatesView
from clearspace.ui.views.organizer_view import OrganizerView
from clearspace.ui.views.recovery_view import RecoveryView

NAV_ITEMS = [
    ("dashboard", "Overview"),
    ("analyzer", "Storage Analyzer"),
    ("duplicates", "Duplicate Finder"),
    ("organizer", "Folder Organizer"),
    ("recovery", "Space Recovery"),
    ("activity", "Recovery & Activity"),
]


class ClearSpaceApp(ctk.CTk):
    """Local-first Windows storage & file organization assistant."""

    def __init__(
        self,
        db: ClearSpaceDB | None = None,
        quarantine_dir: Path | None = None,
        demo_dir: Path | None = None,
        start_in_demo: bool = False,
    ) -> None:
        super().__init__()
        self.db = db or ClearSpaceDB()
        self.quarantine_dir = Path(quarantine_dir) if quarantine_dir else DEFAULT_QUARANTINE_DIR
        self.demo_dir = Path(demo_dir) if demo_dir else DEFAULT_DEMO_DIR

        # Restore persisted appearance mode
        saved_theme = self.db.get_setting("appearance_mode", "Light") or "Light"
        if saved_theme not in ("Light", "Dark"):
            saved_theme = "Light"
        ctk.set_appearance_mode(saved_theme)
        ctk.set_default_color_theme("blue")

        self.title(f"{APP_NAME} — Storage & File Organization")
        self.geometry("1260x810")
        self.minsize(1060, 680)
        self.configure(fg_color=COLORS["bg_window"])

        # Shared state
        self.demo_mode: bool = start_in_demo
        self.demo_paths: dict[str, Path] = {}
        if self.demo_mode:
            self.demo_paths = create_demo_sandbox(self.demo_dir, reset=False)

        self.last_scan_result: ScanResult | None = None
        self.duplicate_groups: list[DuplicateGroup] = []
        self.cleanup_candidates: list[CleanupCandidate] = []
        self.last_recoverable_bytes: int = 0

        self._scanner = StorageScanner()
        self._dup_finder = DuplicateFinder()
        self._recovery = SpaceRecoveryEngine()
        self._active_cancel: threading.Event | None = None
        self._busy = False
        self._active_route = "dashboard"
        self._closing = False
        self._ui_queue: queue.Queue[Callable[[], None]] = queue.Queue()

        self.protocol("WM_DELETE_WINDOW", self._on_close)

        # Layout: sidebar (232px) + main content area
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        self._build_sidebar(saved_theme)

        self.content = ctk.CTkFrame(self, fg_color=COLORS["bg_window"], corner_radius=0)
        self.content.grid(row=0, column=1, sticky="nsew")
        self.content.grid_columnconfigure(0, weight=1)
        self.content.grid_rowconfigure(0, weight=1)

        self.views: dict[str, ctk.CTkBaseClass] = {
            "dashboard": DashboardView(self.content, self),
            "analyzer": AnalyzerView(self.content, self),
            "duplicates": DuplicatesView(self.content, self),
            "organizer": OrganizerView(self.content, self),
            "recovery": RecoveryView(self.content, self),
            "activity": ActivityView(self.content, self),
        }
        for v in self.views.values():
            v.grid(row=0, column=0, sticky="nsew")

        self.show_view("dashboard")
        self._update_demo_banner()
        self._poll_ui_queue()

    def _build_sidebar(self, initial_theme: str) -> None:
        sb = ctk.CTkFrame(
            self,
            width=236,
            corner_radius=0,
            fg_color=COLORS["bg_sidebar"],
            border_width=1,
            border_color=COLORS["border"],
        )
        sb.grid(row=0, column=0, sticky="nsew")
        sb.grid_propagate(False)
        sb.grid_columnconfigure(0, weight=1)
        sb.grid_rowconfigure(3, weight=1)

        # Brand
        brand = ctk.CTkFrame(sb, fg_color="transparent")
        brand.grid(row=0, column=0, sticky="ew", padx=18, pady=(22, 16))
        ctk.CTkLabel(
            brand, text="ClearSpace", font=font(22, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).pack(anchor="w")
        ctk.CTkLabel(
            brand, text=f"Storage Assistant  •  v{APP_VERSION}", font=font(11, "normal"),
            text_color=COLORS["text_muted"], anchor="w",
        ).pack(anchor="w", pady=(1, 0))

        # Demo mode indicator pill
        self.demo_pill = ctk.CTkLabel(
            sb,
            text="DEMO SANDBOX ACTIVE",
            font=font(10, "bold"),
            fg_color=COLORS["demo_bg"],
            text_color=COLORS["demo_text"],
            corner_radius=6,
            height=24,
        )
        self.demo_pill.grid(row=1, column=0, sticky="ew", padx=16, pady=(0, 10))
        self.demo_pill.grid_remove()

        # Navigation buttons
        nav_frame = ctk.CTkFrame(sb, fg_color="transparent")
        nav_frame.grid(row=2, column=0, sticky="ew", padx=12)
        nav_frame.grid_columnconfigure(0, weight=1)

        self._nav_buttons: dict[str, ctk.CTkButton] = {}
        for idx, (route, label) in enumerate(NAV_ITEMS):
            btn = ctk.CTkButton(
                nav_frame,
                text=f"   {label}",
                height=38,
                corner_radius=RADIUS_BUTTON,
                fg_color="transparent",
                hover_color=COLORS["bg_hover"],
                text_color=COLORS["text_primary"],
                font=font(13, "normal"),
                anchor="w",
                command=lambda r=route: self.show_view(r),
            )
            btn.grid(row=idx, column=0, sticky="ew", pady=2)
            self._nav_buttons[route] = btn

        # Bottom controls: Workspace Mode + Demo Reset + Theme switch
        bottom = ctk.CTkFrame(sb, fg_color="transparent")
        bottom.grid(row=4, column=0, sticky="ew", padx=16, pady=(12, 18))
        bottom.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(
            bottom, text="WORKSPACE MODE", font=font(10, "bold"),
            text_color=COLORS["text_muted"], anchor="w",
        ).grid(row=0, column=0, sticky="w", pady=(0, 4))

        self.mode_switch = ctk.CTkSegmentedButton(
            bottom,
            values=["My Computer", "Demo Sandbox"],
            selected_color=COLORS["accent"],
            selected_hover_color=COLORS["accent_hover"],
            font=font(11, "bold"),
            command=self._on_mode_change,
        )
        self.mode_switch.set("Demo Sandbox" if self.demo_mode else "My Computer")
        self.mode_switch.grid(row=1, column=0, sticky="ew", pady=(0, 6))

        self.reset_demo_btn = ctk.CTkButton(
            bottom,
            text="Create / Reset Demo Folder",
            height=28,
            corner_radius=6,
            fg_color=COLORS["bg_card"],
            hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_secondary"],
            border_width=1,
            border_color=COLORS["border"],
            font=font(11, "normal"),
            command=self._reset_demo_sandbox,
        )
        self.reset_demo_btn.grid(row=2, column=0, sticky="ew", pady=(0, 14))

        theme_row = ctk.CTkFrame(bottom, fg_color="transparent")
        theme_row.grid(row=3, column=0, sticky="ew")
        theme_row.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(
            theme_row, text="Appearance", font=font(12, "normal"),
            text_color=COLORS["text_secondary"], anchor="w",
        ).grid(row=0, column=0, sticky="w")

        self.theme_switch = ctk.CTkSegmentedButton(
            theme_row,
            values=["Light", "Dark"],
            width=106,
            height=26,
            selected_color=COLORS["accent"],
            selected_hover_color=COLORS["accent_hover"],
            font=font(11, "bold"),
            command=self._on_theme_change,
        )
        self.theme_switch.set(initial_theme)
        self.theme_switch.grid(row=0, column=1, sticky="e")

    def _on_close(self) -> None:
        self._closing = True
        if self._active_cancel is not None:
            self._active_cancel.set()
        try:
            self.db.close()
        except Exception:
            pass
        self.destroy()

    def _safe_after(self, fn: Callable[[], None]) -> None:
        if self._closing:
            return
        self._ui_queue.put(fn)

    def _poll_ui_queue(self) -> None:
        if self._closing:
            return
        try:
            while True:
                fn = self._ui_queue.get_nowait()
                try:
                    fn()
                except tk.TclError:
                    pass
        except queue.Empty:
            pass
        try:
            if not self._closing and self.winfo_exists():
                self.after(40, self._poll_ui_queue)
        except tk.TclError:
            pass

    def _on_theme_change(self, mode: str) -> None:
        ctk.set_appearance_mode(mode)
        self.db.set_setting("appearance_mode", mode)

    def _update_demo_banner(self) -> None:
        if self.demo_mode:
            self.demo_pill.grid()
        else:
            self.demo_pill.grid_remove()

    def _on_mode_change(self, mode: str) -> None:
        new_demo = mode == "Demo Sandbox"
        if new_demo == self.demo_mode:
            return
        if self._busy:
            self.mode_switch.set("Demo Sandbox" if self.demo_mode else "My Computer")
            messagebox.showinfo("Scan Running", "Please wait for or cancel the current scan before switching modes.", parent=self)
            return

        self.demo_mode = new_demo
        if self.demo_mode:
            self.demo_paths = create_demo_sandbox(self.demo_dir, reset=False)

        self.last_scan_result = None
        self.duplicate_groups = []
        self.cleanup_candidates = []
        self.last_recoverable_bytes = 0
        self._update_demo_banner()
        self.refresh_all_views()

    def _reset_demo_sandbox(self) -> None:
        if self._busy:
            messagebox.showinfo("Scan Running", "Please wait for or cancel the current scan first.", parent=self)
            return
        self.demo_paths = create_demo_sandbox(self.demo_dir, reset=True)
        self.demo_mode = True
        self.mode_switch.set("Demo Sandbox")
        self.last_scan_result = None
        self.duplicate_groups = []
        self.cleanup_candidates = []
        self.last_recoverable_bytes = 0
        self._update_demo_banner()
        self.db.log_activity(
            action_type="Demo Sandbox",
            summary="Created fresh Demo Sandbox sample folder",
            file_count=0,
            bytes_affected=0,
            status="completed",
            details={"path": str(self.demo_dir)},
        )
        self.refresh_all_views()
        messagebox.showinfo(
            "Demo Sandbox Ready",
            f"A safe test folder with sample duplicates, messy Downloads, installers, and temp files is ready at:\n\n{self.demo_dir}",
            parent=self,
        )

    def show_view(self, route: str) -> None:
        if route not in self.views:
            return
        self._active_route = route
        for r, btn in self._nav_buttons.items():
            if r == route:
                btn.configure(
                    fg_color=COLORS["bg_selected"],
                    text_color=COLORS["accent"],
                    font=font(13, "bold"),
                )
            else:
                btn.configure(
                    fg_color="transparent",
                    text_color=COLORS["text_primary"],
                    font=font(13, "normal"),
                )
        view = self.views[route]
        view.tkraise()
        if hasattr(view, "refresh"):
            view.refresh()

    def refresh_all_views(self) -> None:
        for view in self.views.values():
            if hasattr(view, "refresh"):
                view.refresh()

    # -- Background task runner --
    def run_background(
        self,
        worker: Callable[[threading.Event, Callable[[ScanProgress], None]], Any],
        on_progress: Callable[[ScanProgress], None] | None = None,
        on_done: Callable[[Any], None] | None = None,
        on_error: Callable[[Exception], None] | None = None,
        busy_phase: str = "Working…",
    ) -> None:
        if self._busy:
            messagebox.showinfo("Operation In Progress", "A scan is already running. Cancel it first to start another.", parent=self)
            return

        cancel_event = threading.Event()
        self._active_cancel = cancel_event
        self._busy = True
        self._set_views_busy(True, busy_phase)

        def _progress(p: ScanProgress) -> None:
            if on_progress:
                self._safe_after(lambda prog=p: on_progress(prog))
            else:
                self._safe_after(lambda prog=p: self._broadcast_progress(prog))

        def _target() -> None:
            try:
                result = worker(cancel_event, _progress)
                def _finish() -> None:
                    self._busy = False
                    self._active_cancel = None
                    self._set_views_busy(False)
                    if on_done:
                        on_done(result)
                self._safe_after(_finish)
            except Exception as exc:
                def _fail(e=exc) -> None:
                    self._busy = False
                    self._active_cancel = None
                    self._set_views_busy(False)
                    if on_error:
                        on_error(e)
                    else:
                        messagebox.showerror("Operation Failed", str(e), parent=self)
                self._safe_after(_fail)

        threading.Thread(target=_target, daemon=True).start()

    def cancel_active_task(self) -> None:
        if self._active_cancel is not None:
            self._active_cancel.set()

    def _set_views_busy(self, busy: bool, phase: str = "Scanning…") -> None:
        for view in self.views.values():
            if hasattr(view, "set_busy"):
                view.set_busy(busy, phase)

    def _broadcast_progress(self, prog: ScanProgress) -> None:
        detail_parts = []
        if prog.files_scanned:
            detail_parts.append(f"{prog.files_scanned:,} files")
        if prog.bytes_scanned:
            detail_parts.append(format_bytes(prog.bytes_scanned))
        if prog.errors_count:
            detail_parts.append(f"{prog.errors_count} skipped")
        if prog.current_path:
            detail_parts.append(prog.current_path)
        detail = "  •  ".join(detail_parts) or "Working…"
        if len(detail) > 120:
            detail = detail[:117] + "…"
        for view in self.views.values():
            if hasattr(view, "update_progress"):
                view.update_progress(prog.phase, detail, prog.progress)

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

    def start_full_scan(self) -> None:
        roots = self._active_roots()
        self.start_folder_scan(roots)

    def start_folder_scan(self, roots: list[Path]) -> None:
        threshold = LARGE_FILE_BYTES_DEMO if self.demo_mode else LARGE_FILE_BYTES_DEFAULT
        temp_dir = self.demo_paths.get("Temp") if self.demo_mode else None
        dl_dir = self.demo_paths.get("Downloads") if self.demo_mode else None

        def _worker(cancel: threading.Event, progress: Callable[[ScanProgress], None]):
            scan_res = self._scanner.scan(
                roots=roots,
                large_file_threshold=threshold,
                cancel_event=cancel,
                progress_cb=progress,
            )
            if scan_res.cancelled:
                return scan_res, [], [], 0
            dups = self._dup_finder.find_duplicates(
                scan_res.files,
                cancel_event=cancel,
                progress_cb=progress,
            )
            if cancel.is_set():
                scan_res.cancelled = True
                return scan_res, dups, [], 0
            cands, recoverable = self._recovery.scan_candidates(
                scan_result=scan_res,
                duplicate_groups=dups,
                temp_dir=temp_dir,
                downloads_dir=dl_dir,
                demo_mode=self.demo_mode,
                cancel_event=cancel,
                progress_cb=progress,
            )
            return scan_res, dups, cands, recoverable

        def _done(payload) -> None:
            scan_res, dups, cands, recoverable = payload
            self.last_scan_result = scan_res
            self.duplicate_groups = dups
            self.cleanup_candidates = cands
            self.last_recoverable_bytes = recoverable

            dup_copies = sum(g.copies_count for g in dups)
            dup_bytes = sum(g.recoverable_bytes for g in dups)
            mode_label = "Demo Sandbox" if self.demo_mode else "Computer"
            status_word = "cancelled" if scan_res.cancelled else "completed"

            self.db.save_scan_snapshot(
                root_path=mode_label,
                total_files=scan_res.total_files,
                total_bytes=scan_res.total_bytes,
                duplicate_count=dup_copies,
                duplicate_bytes=dup_bytes,
                large_file_count=len(scan_res.large_files),
                recoverable_bytes=recoverable,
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
            self.refresh_all_views()

        self.run_background(_worker, on_done=_done, busy_phase="Scanning files…")

    def start_duplicate_scan(self) -> None:
        source = (
            self.last_scan_result.files
            if self.last_scan_result is not None and self.last_scan_result.files
            else self._active_roots()
        )
        temp_dir = self.demo_paths.get("Temp") if self.demo_mode else None
        dl_dir = self.demo_paths.get("Downloads") if self.demo_mode else None

        def _worker(cancel: threading.Event, progress: Callable[[ScanProgress], None]):
            dups = self._dup_finder.find_duplicates(source, cancel_event=cancel, progress_cb=progress)
            if cancel.is_set():
                return dups, self.cleanup_candidates, self.last_recoverable_bytes
            cands, rec = self._recovery.scan_candidates(
                scan_result=self.last_scan_result,
                duplicate_groups=dups,
                temp_dir=temp_dir,
                downloads_dir=dl_dir,
                demo_mode=self.demo_mode,
                cancel_event=cancel,
                progress_cb=progress,
            )
            return dups, cands, rec

        def _done(payload) -> None:
            dups, cands, rec = payload
            self.duplicate_groups = dups
            self.cleanup_candidates = cands
            self.last_recoverable_bytes = rec
            copies = sum(g.copies_count for g in dups)
            self.db.log_activity(
                action_type="Duplicate Scan",
                summary=f"Found {len(dups)} duplicate group(s) ({copies} extra copies)",
                file_count=copies,
                bytes_affected=sum(g.recoverable_bytes for g in dups),
                status="completed",
            )
            self.refresh_all_views()

        self.run_background(_worker, on_done=_done, busy_phase="Checking duplicates…")

    def start_recovery_scan(self) -> None:
        roots = self._active_roots()
        threshold = LARGE_FILE_BYTES_DEMO if self.demo_mode else LARGE_FILE_BYTES_DEFAULT
        temp_dir = self.demo_paths.get("Temp") if self.demo_mode else None
        dl_dir = self.demo_paths.get("Downloads") if self.demo_mode else None

        def _worker(cancel: threading.Event, progress: Callable[[ScanProgress], None]):
            scan_res = self.last_scan_result
            dups = self.duplicate_groups
            if scan_res is None:
                scan_res = self._scanner.scan(
                    roots=roots,
                    large_file_threshold=threshold,
                    cancel_event=cancel,
                    progress_cb=progress,
                )
                if scan_res.cancelled:
                    return scan_res, [], [], 0
                dups = self._dup_finder.find_duplicates(scan_res.files, cancel_event=cancel, progress_cb=progress)
            cands, rec = self._recovery.scan_candidates(
                scan_result=scan_res,
                duplicate_groups=dups,
                temp_dir=temp_dir,
                downloads_dir=dl_dir,
                demo_mode=self.demo_mode,
                cancel_event=cancel,
                progress_cb=progress,
            )
            return scan_res, dups, cands, rec

        def _done(payload) -> None:
            scan_res, dups, cands, rec = payload
            self.last_scan_result = scan_res
            self.duplicate_groups = dups
            self.cleanup_candidates = cands
            self.last_recoverable_bytes = rec
            self.refresh_all_views()

        self.run_background(_worker, on_done=_done, busy_phase="Analyzing recoverable space…")

    def execute_quarantine(self, paths: list[Path], reason: str) -> None:
        moved, moved_bytes, errors = self._recovery.quarantine_files(
            paths=paths,
            db=self.db,
            quarantine_root=self.quarantine_dir,
            reason=reason,
        )
        msg = f"Moved {moved} file(s) ({format_bytes(moved_bytes)}) to Quarantine.\nYou can restore them anytime in Recovery & Activity."
        if errors:
            msg += f"\n\n{len(errors)} item(s) could not be moved:\n" + "\n".join(errors[:5])
        messagebox.showinfo("Quarantine Complete", msg, parent=self)
        self.on_files_changed()

    def execute_recycle(self, paths: list[Path], reason: str) -> None:
        deleted, deleted_bytes, errors = self._recovery.send_files_to_recycle_bin(
            paths=paths,
            db=self.db,
            reason=reason,
        )
        msg = (
            f"Sent {deleted} file(s) ({format_bytes(deleted_bytes)}) to the Windows Recycle Bin.\n"
            "You can restore them from the Recycle Bin until it is emptied."
        )
        if errors:
            msg += f"\n\n{len(errors)} item(s) could not be recycled:\n" + "\n".join(errors[:5])
        messagebox.showinfo("Sent to Recycle Bin", msg, parent=self)
        self.on_files_changed()

    def on_files_changed(self) -> None:
        """Prune removed paths from current in-memory lists and refresh every view."""
        new_groups: list[DuplicateGroup] = []
        for g in self.duplicate_groups:
            remaining = [f for f in g.files if f.path.exists()]
            if len(remaining) >= 2:
                remaining[0].is_original = True
                remaining[0].selected = False
                for rf in remaining[1:]:
                    rf.is_original = False
                    rf.selected = False
                new_groups.append(DuplicateGroup(sha256=g.sha256, size=g.size, files=remaining))
        self.duplicate_groups = new_groups

        self.cleanup_candidates = [c for c in self.cleanup_candidates if c.path.exists()]
        if self.last_scan_result is not None:
            self.last_scan_result.files = [f for f in self.last_scan_result.files if f.path.exists()]
            self.last_scan_result.large_files = [f for f in self.last_scan_result.large_files if f.path.exists()]
            self.last_scan_result.total_files = len(self.last_scan_result.files)

        from clearspace.safety import calculate_recoverable_bytes
        self.last_recoverable_bytes = calculate_recoverable_bytes(
            (c.path, c.size) for c in self.cleanup_candidates
        )
        self.refresh_all_views()
