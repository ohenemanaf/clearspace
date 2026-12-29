"""Recovery & Activity view: quarantine restoration, organized move undo, and SQLite audit log."""

from __future__ import annotations

from pathlib import Path
from tkinter import messagebox

import customtkinter as ctk

from clearspace.config import format_bytes, format_timestamp
from clearspace.models import QuarantineRecord
from clearspace.recovery import SpaceRecoveryEngine
from clearspace.ui.theme import COLORS, RADIUS_BUTTON, font
from clearspace.ui.widgets import Badge, Card, ConfirmActionDialog


class ActivityView(ctk.CTkFrame):
    def __init__(self, master, app):
        super().__init__(master, fg_color="transparent")
        self.app = app
        self._engine = SpaceRecoveryEngine()
        self._active_tab = "Quarantine & Restorable Moves"

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(3, weight=1)

        # Header
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 12))
        header.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(
            header, text="Recovery & Activity", font=font(28, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).grid(row=0, column=0, sticky="w")

        ctk.CTkButton(
            header, text="Refresh", width=96, height=34, corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"], hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_primary"], border_width=1, border_color=COLORS["border_strong"],
            font=font(12, "bold"), command=self.refresh,
        ).grid(row=0, column=1, sticky="e")

        # Clear recovery disclosure banner
        notice = ctk.CTkFrame(self, fg_color=COLORS["accent_soft"], corner_radius=10)
        notice.grid(row=1, column=0, sticky="ew", padx=28, pady=(0, 12))
        ctk.CTkLabel(
            notice,
            text=(
                "Quarantined files and organized moves can be restored directly below with full path preservation. "
                "Items sent to the Windows Recycle Bin must be restored from the Recycle Bin before it is emptied. "
                "Permanently deleted files cannot always be recovered."
            ),
            font=font(12, "normal"),
            text_color=COLORS["text_primary"],
            wraplength=920,
            justify="left",
            anchor="w",
        ).pack(fill="x", padx=16, pady=10)

        # Tab switcher
        self.tab_switch = ctk.CTkSegmentedButton(
            self,
            values=["Quarantine & Restorable Moves", "Activity History"],
            selected_color=COLORS["accent"],
            selected_hover_color=COLORS["accent_hover"],
            font=font(12, "bold"),
            command=self._on_tab_change,
        )
        self.tab_switch.set(self._active_tab)
        self.tab_switch.grid(row=2, column=0, sticky="w", padx=28, pady=(0, 12))

        # Main scroll area
        card = Card(self)
        card.grid(row=3, column=0, sticky="nsew", padx=28, pady=(0, 18))
        card.grid_columnconfigure(0, weight=1)
        card.grid_rowconfigure(0, weight=1)

        self.scroll = ctk.CTkScrollableFrame(card, fg_color="transparent")
        self.scroll.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)
        self.scroll.grid_columnconfigure(0, weight=1)

        self.refresh()

    def _on_tab_change(self, val: str) -> None:
        self._active_tab = val
        self.refresh()

    def _restore(self, rec: QuarantineRecord) -> None:
        ok, msg = self._engine.restore_item(rec, self.app.db)
        if ok:
            messagebox.showinfo("File Restored", msg, parent=self.winfo_toplevel())
            self.app.on_files_changed()
        else:
            messagebox.showerror("Restore Failed", msg, parent=self.winfo_toplevel())
        self.refresh()

    def _confirm_recycle(self, rec: QuarantineRecord) -> None:
        ConfirmActionDialog(
            self.winfo_toplevel(),
            title="Send Quarantined File to Recycle Bin",
            description="Move this quarantined file into the Windows Recycle Bin?",
            items=[(f"{rec.current_path}\n(Original: {rec.original_path})", format_bytes(rec.file_size))],
            confirm_label="Send to Recycle Bin",
            safety_note="You can still recover this file from the Windows Recycle Bin unless it is emptied. Permanently deleted files cannot always be recovered.",
            destructive=True,
            on_confirm=lambda: self._do_recycle(rec),
        )

    def _do_recycle(self, rec: QuarantineRecord) -> None:
        ok, msg = self._engine.recycle_quarantined_item(rec, self.app.db)
        if not ok:
            messagebox.showerror("Recycle Bin Error", msg, parent=self.winfo_toplevel())
        self.refresh()

    def refresh(self) -> None:
        for w in self.scroll.winfo_children():
            w.destroy()

        if self._active_tab == "Quarantine & Restorable Moves":
            records = self.app.db.get_quarantine_items(limit=250)
            if not records:
                ctk.CTkLabel(
                    self.scroll,
                    text="No quarantined, organized, or recycled file records yet.",
                    font=font(13, "normal"), text_color=COLORS["text_muted"],
                ).grid(row=0, column=0, pady=48)
                return

            for idx, rec in enumerate(records):
                row = ctk.CTkFrame(self.scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
                row.grid(row=idx, column=0, sticky="ew", pady=3, padx=2)
                row.grid_columnconfigure(1, weight=1)

                status_map = {
                    "quarantined": ("Quarantined", COLORS["warning_soft"], COLORS["warning"]),
                    "organized": ("Organized", COLORS["accent_soft"], COLORS["accent"]),
                    "recycled": ("Recycle Bin", COLORS["danger_soft"], COLORS["danger"]),
                    "restored": ("Restored", COLORS["success_soft"], COLORS["success"]),
                    "missing": ("Missing", COLORS["bg_card"], COLORS["text_muted"]),
                }
                s_label, s_bg, s_fg = status_map.get(rec.status, (rec.status, COLORS["bg_card"], COLORS["text_secondary"]))
                Badge(row, text=s_label, fg_color=s_bg, text_color=s_fg).grid(row=0, column=0, padx=(10, 10), pady=10, sticky="nw")

                info = ctk.CTkFrame(row, fg_color="transparent")
                info.grid(row=0, column=1, sticky="w", pady=8)
                ctk.CTkLabel(
                    info, text=Path(rec.original_path).name, font=font(12, "bold"),
                    text_color=COLORS["text_primary"], anchor="w",
                ).pack(anchor="w")
                ctk.CTkLabel(
                    info, text=f"Original: {rec.original_path}",
                    font=font(10, "normal"), text_color=COLORS["text_muted"], anchor="w",
                ).pack(anchor="w")
                if rec.notes:
                    ctk.CTkLabel(
                        info, text=rec.notes, font=font(10, "normal"),
                        text_color=COLORS["text_secondary"], anchor="w",
                    ).pack(anchor="w")

                meta = ctk.CTkFrame(row, fg_color="transparent")
                meta.grid(row=0, column=2, padx=10, pady=8, sticky="e")
                ctk.CTkLabel(meta, text=format_bytes(rec.file_size), font=font(12, "bold"), text_color=COLORS["text_primary"], anchor="e").pack(anchor="e")
                ctk.CTkLabel(meta, text=format_timestamp(rec.timestamp), font=font(10, "normal"), text_color=COLORS["text_muted"], anchor="e").pack(anchor="e")

                btns = ctk.CTkFrame(row, fg_color="transparent")
                btns.grid(row=0, column=3, padx=(0, 10), pady=8, sticky="e")

                if rec.status in ("quarantined", "organized"):
                    ctk.CTkButton(
                        btns, text="Restore", width=80, height=28, corner_radius=6,
                        fg_color=COLORS["success"], hover_color="#127040",
                        text_color="#FFFFFF", font=font(11, "bold"),
                        command=lambda r=rec: self._restore(r),
                    ).pack(side="left", padx=(0, 6))

                if rec.status == "quarantined":
                    ctk.CTkButton(
                        btns, text="Recycle Bin", width=86, height=28, corner_radius=6,
                        fg_color=COLORS["bg_card"], hover_color=COLORS["danger_soft"],
                        text_color=COLORS["danger"], border_width=1, border_color=COLORS["border_strong"],
                        font=font(11, "bold"),
                        command=lambda r=rec: self._confirm_recycle(r),
                    ).pack(side="left")

        else:  # Activity History
            activities = self.app.db.get_recent_activities(limit=200)
            if not activities:
                ctk.CTkLabel(
                    self.scroll,
                    text="No activity history recorded yet.",
                    font=font(13, "normal"), text_color=COLORS["text_muted"],
                ).grid(row=0, column=0, pady=48)
                return

            for idx, act in enumerate(activities):
                row = ctk.CTkFrame(self.scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
                row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
                row.grid_columnconfigure(1, weight=1)

                Badge(row, text=act.action_type).grid(row=0, column=0, padx=(10, 10), pady=9)
                ctk.CTkLabel(
                    row, text=act.summary, font=font(12, "normal"),
                    text_color=COLORS["text_primary"], anchor="w",
                ).grid(row=0, column=1, sticky="w", pady=9)

                ctk.CTkLabel(
                    row, text=f"{act.file_count} file(s)", font=font(11, "normal"),
                    text_color=COLORS["text_secondary"], width=80, anchor="e",
                ).grid(row=0, column=2, padx=6)
                ctk.CTkLabel(
                    row, text=format_bytes(act.bytes_affected) if act.bytes_affected else "—",
                    font=font(11, "bold"), text_color=COLORS["text_primary"], width=86, anchor="e",
                ).grid(row=0, column=3, padx=6)
                ctk.CTkLabel(
                    row, text=format_timestamp(act.timestamp), font=font(11, "normal"),
                    text_color=COLORS["text_muted"], width=116, anchor="e",
                ).grid(row=0, column=4, padx=(6, 12))
