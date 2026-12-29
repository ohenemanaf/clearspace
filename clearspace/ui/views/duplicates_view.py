"""Duplicate Finder view: SHA-256 confirmed duplicate groups with safe original preservation."""

from __future__ import annotations

from tkinter import messagebox

import customtkinter as ctk

from clearspace.config import format_bytes, format_timestamp
from clearspace.models import DuplicateFile, DuplicateGroup
from clearspace.safety import calculate_recoverable_bytes
from clearspace.ui.theme import COLORS, RADIUS_BUTTON, font
from clearspace.ui.widgets import Badge, Card, ConfirmActionDialog, FilePreviewDialog, ProgressBanner, reveal_in_explorer


class DuplicatesView(ctk.CTkFrame):
    def __init__(self, master, app):
        super().__init__(master, fg_color="transparent")
        self.app = app
        self._checkbox_vars: dict[str, ctk.BooleanVar] = {}

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(3, weight=1)

        # Header
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 12))
        header.grid_columnconfigure(0, weight=1)

        title_box = ctk.CTkFrame(header, fg_color="transparent")
        title_box.grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            title_box, text="Duplicate Finder", font=font(28, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).pack(anchor="w")
        ctk.CTkLabel(
            title_box,
            text="Files are grouped by size and confirmed with full SHA-256 hashes. Originals are never auto-selected.",
            font=font(12, "normal"), text_color=COLORS["text_secondary"], anchor="w",
        ).pack(anchor="w", pady=(2, 0))

        self.scan_btn = ctk.CTkButton(
            header, text="Find Duplicates", height=38, width=155,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"], text_color="#FFFFFF",
            font=font(13, "bold"), command=self.app.start_duplicate_scan,
        )
        self.scan_btn.grid(row=0, column=1, sticky="e")

        # Progress banner
        self.progress_banner = ProgressBanner(self, on_cancel=self.app.cancel_active_task)
        self.progress_banner.grid(row=1, column=0, sticky="ew", padx=28, pady=(0, 12))
        self.progress_banner.grid_remove()

        # Summary / selection bar
        summary_card = Card(self)
        summary_card.grid(row=2, column=0, sticky="ew", padx=28, pady=(0, 12))
        summary_card.grid_columnconfigure(0, weight=1)

        self.summary_lbl = ctk.CTkLabel(
            summary_card,
            text="No duplicate scan completed yet.",
            font=font(13, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        )
        self.summary_lbl.grid(row=0, column=0, sticky="w", padx=18, pady=12)

        ctk.CTkButton(
            summary_card, text="Select Copies (Keep Originals)", width=210, height=30,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["bg_card_alt"],
            hover_color=COLORS["bg_hover"], text_color=COLORS["accent"],
            border_width=1, border_color=COLORS["border_strong"], font=font(12, "bold"),
            command=self._select_copies_keep_originals,
        ).grid(row=0, column=1, padx=(0, 8), pady=10)

        ctk.CTkButton(
            summary_card, text="Clear Selection", width=116, height=30,
            corner_radius=RADIUS_BUTTON, fg_color="transparent",
            hover_color=COLORS["bg_hover"], text_color=COLORS["text_secondary"],
            font=font(12, "normal"), command=self._clear_selection,
        ).grid(row=0, column=2, padx=(0, 14), pady=10)

        # Scrollable groups list
        list_card = Card(self)
        list_card.grid(row=3, column=0, sticky="nsew", padx=28, pady=(0, 12))
        list_card.grid_columnconfigure(0, weight=1)
        list_card.grid_rowconfigure(0, weight=1)

        self.groups_scroll = ctk.CTkScrollableFrame(list_card, fg_color="transparent")
        self.groups_scroll.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)
        self.groups_scroll.grid_columnconfigure(0, weight=1)

        # Bottom action bar
        action_bar = Card(self)
        action_bar.grid(row=4, column=0, sticky="ew", padx=28, pady=(0, 18))
        action_bar.grid_columnconfigure(0, weight=1)

        self.selection_lbl = ctk.CTkLabel(
            action_bar, text="0 file(s) selected • 0 B",
            font=font(13, "bold"), text_color=COLORS["text_primary"], anchor="w",
        )
        self.selection_lbl.grid(row=0, column=0, sticky="w", padx=18, pady=12)

        self.quarantine_btn = ctk.CTkButton(
            action_bar, text="Move Selected to Quarantine", width=215, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"], text_color="#FFFFFF",
            font=font(12, "bold"), command=self._review_quarantine,
        )
        self.quarantine_btn.grid(row=0, column=1, padx=(0, 10), pady=10)

        self.recycle_btn = ctk.CTkButton(
            action_bar, text="Send Selected to Recycle Bin", width=215, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["danger"],
            hover_color=COLORS["danger_hover"], text_color="#FFFFFF",
            font=font(12, "bold"), command=self._review_recycle,
        )
        self.recycle_btn.grid(row=0, column=2, padx=(0, 16), pady=10)

        self.refresh()

    def set_busy(self, busy: bool, phase: str = "Checking duplicates…") -> None:
        if busy:
            self.scan_btn.configure(state="disabled")
            self.progress_banner.grid()
            self.progress_banner.start(phase)
        else:
            self.scan_btn.configure(state="normal")
            self.progress_banner.stop()
            self.progress_banner.grid_remove()

    def update_progress(self, phase: str, detail: str, progress: float | None = None) -> None:
        self.progress_banner.update_status(phase, detail, progress)

    def _selected_files(self) -> list[DuplicateFile]:
        out: list[DuplicateFile] = []
        for g in self.app.duplicate_groups:
            for df in g.files:
                if df.selected:
                    out.append(df)
        return out

    def _update_selection_label(self) -> None:
        selected = self._selected_files()
        total_bytes = calculate_recoverable_bytes((f.path, f.size) for f in selected)
        self.selection_lbl.configure(text=f"{len(selected)} file(s) selected • {format_bytes(total_bytes)}")
        state = "normal" if selected else "disabled"
        self.quarantine_btn.configure(state=state)
        self.recycle_btn.configure(state=state)

    def _on_toggle_file(self, group: DuplicateGroup, df: DuplicateFile, var: ctk.BooleanVar) -> None:
        want = bool(var.get())
        if want:
            # Safeguard: never let the user accidentally remove every single copy in a group
            other_unselected = any((not f.selected and f is not df) for f in group.files)
            if not other_unselected:
                var.set(False)
                messagebox.showwarning(
                    "Keep at Least One Copy",
                    "ClearSpace prevents removing every copy in a duplicate group.\n"
                    "Uncheck another copy first if you want to remove this file.",
                    parent=self.winfo_toplevel(),
                )
                return
        df.selected = want
        self._update_selection_label()

    def _select_copies_keep_originals(self) -> None:
        for g in self.app.duplicate_groups:
            for df in g.files:
                df.selected = not df.is_original
                var = self._checkbox_vars.get(str(df.path))
                if var is not None:
                    var.set(df.selected)
        self._update_selection_label()

    def _clear_selection(self) -> None:
        for g in self.app.duplicate_groups:
            for df in g.files:
                df.selected = False
                var = self._checkbox_vars.get(str(df.path))
                if var is not None:
                    var.set(False)
        self._update_selection_label()

    def _review_quarantine(self) -> None:
        selected = self._selected_files()
        if not selected:
            return
        total = calculate_recoverable_bytes((f.path, f.size) for f in selected)
        ConfirmActionDialog(
            self.winfo_toplevel(),
            title="Move Duplicate Copies to Quarantine",
            description=f"Review the exact {len(selected)} duplicate copy file(s) ({format_bytes(total)}) that will be moved into ClearSpace Quarantine:",
            items=[(str(f.path), format_bytes(f.size)) for f in selected],
            confirm_label="Move to Quarantine",
            safety_note="Files moved to Quarantine are preserved and can be restored to their exact original location from Recovery & Activity.",
            destructive=False,
            on_confirm=lambda: self.app.execute_quarantine([f.path for f in selected], reason="Duplicate copy cleanup"),
        )

    def _review_recycle(self) -> None:
        selected = self._selected_files()
        if not selected:
            return
        total = calculate_recoverable_bytes((f.path, f.size) for f in selected)
        ConfirmActionDialog(
            self.winfo_toplevel(),
            title="Send Duplicate Copies to Recycle Bin",
            description=f"Review the exact {len(selected)} duplicate copy file(s) ({format_bytes(total)}) that will be sent to the Windows Recycle Bin:",
            items=[(str(f.path), format_bytes(f.size)) for f in selected],
            confirm_label="Send to Recycle Bin",
            safety_note="Items sent to the Windows Recycle Bin can be restored until the Recycle Bin is emptied. ClearSpace does not permanently erase files without your action; permanently deleted files cannot be guaranteed recoverable.",
            destructive=True,
            on_confirm=lambda: self.app.execute_recycle([f.path for f in selected], reason="Duplicate copy cleanup"),
        )

    def refresh(self) -> None:
        for w in self.groups_scroll.winfo_children():
            w.destroy()
        self._checkbox_vars.clear()

        groups = self.app.duplicate_groups
        if not groups:
            self.summary_lbl.configure(
                text="0 duplicate groups found. Click 'Find Duplicates' to scan."
                if self.app.last_scan_result is None
                else "No exact duplicate files found in the scanned folders."
            )
            ctk.CTkLabel(
                self.groups_scroll,
                text="When duplicate files are detected, they will appear grouped here\nwith their SHA-256 fingerprint, size, location, and original badge.",
                font=font(13, "normal"),
                text_color=COLORS["text_muted"],
                justify="center",
            ).grid(row=0, column=0, pady=48)
            self._update_selection_label()
            return

        total_copies = sum(g.copies_count for g in groups)
        total_recoverable = sum(g.recoverable_bytes for g in groups)
        self.summary_lbl.configure(
            text=f"{len(groups)} group(s) • {total_copies} extra copy file(s) • {format_bytes(total_recoverable)} recoverable"
        )

        # Render up to 80 groups for snappy responsiveness
        for g_idx, group in enumerate(groups[:80]):
            g_card = ctk.CTkFrame(
                self.groups_scroll,
                fg_color=COLORS["bg_card_alt"],
                corner_radius=10,
                border_width=1,
                border_color=COLORS["border"],
            )
            g_card.grid(row=g_idx, column=0, sticky="ew", pady=5, padx=2)
            g_card.grid_columnconfigure(0, weight=1)

            g_head = ctk.CTkFrame(g_card, fg_color="transparent")
            g_head.grid(row=0, column=0, sticky="ew", padx=12, pady=(10, 6))
            g_head.grid_columnconfigure(1, weight=1)

            ctk.CTkLabel(
                g_head,
                text=f"Group {g_idx + 1}  •  {len(group.files)} identical files ({format_bytes(group.size)} each)",
                font=font(12, "bold"),
                text_color=COLORS["text_primary"],
                anchor="w",
            ).grid(row=0, column=0, sticky="w")

            ctk.CTkLabel(
                g_head,
                text=f"SHA-256: {group.sha256[:16]}…  •  Save {format_bytes(group.recoverable_bytes)}",
                font=font(11, "normal"),
                text_color=COLORS["text_muted"],
                anchor="e",
            ).grid(row=0, column=2, sticky="e")

            for f_idx, df in enumerate(group.files):
                frow = ctk.CTkFrame(g_card, fg_color=COLORS["bg_card"], corner_radius=8)
                frow.grid(row=f_idx + 1, column=0, sticky="ew", padx=10, pady=(0, 6))
                frow.grid_columnconfigure(1, weight=1)

                var = ctk.BooleanVar(value=df.selected)
                self._checkbox_vars[str(df.path)] = var
                cb = ctk.CTkCheckBox(
                    frow, text="", variable=var, width=24, checkbox_width=18, checkbox_height=18,
                    corner_radius=4, fg_color=COLORS["accent"], hover_color=COLORS["accent_hover"],
                    command=lambda grp=group, f=df, v=var: self._on_toggle_file(grp, f, v),
                )
                cb.grid(row=0, column=0, padx=(10, 6), pady=8)

                info = ctk.CTkFrame(frow, fg_color="transparent")
                info.grid(row=0, column=1, sticky="w", pady=6)
                name_line = ctk.CTkFrame(info, fg_color="transparent")
                name_line.pack(anchor="w")

                ctk.CTkLabel(
                    name_line, text=df.name, font=font(12, "bold"),
                    text_color=COLORS["text_primary"], anchor="w",
                ).pack(side="left")

                if df.is_original:
                    Badge(
                        name_line, text="ORIGINAL (Keep)",
                        fg_color=COLORS["success_soft"], text_color=COLORS["success"],
                    ).pack(side="left", padx=(8, 0))
                else:
                    Badge(
                        name_line, text="COPY",
                        fg_color=COLORS["warning_soft"], text_color=COLORS["warning"],
                    ).pack(side="left", padx=(8, 0))

                ctk.CTkLabel(
                    info, text=str(df.parent), font=font(10, "normal"),
                    text_color=COLORS["text_muted"], anchor="w",
                ).pack(anchor="w")

                ctk.CTkLabel(
                    frow, text=format_timestamp(df.mtime), font=font(11, "normal"),
                    text_color=COLORS["text_secondary"], width=116, anchor="e",
                ).grid(row=0, column=2, padx=8)

                ctk.CTkButton(
                    frow, text="Preview", width=66, height=26, corner_radius=6,
                    fg_color=COLORS["bg_card_alt"], hover_color=COLORS["bg_hover"],
                    text_color=COLORS["accent"], border_width=1, border_color=COLORS["border"],
                    font=font(11, "bold"),
                    command=lambda p=df.path: FilePreviewDialog(self.winfo_toplevel(), p),
                ).grid(row=0, column=3, padx=4)

                ctk.CTkButton(
                    frow, text="Open", width=52, height=26, corner_radius=6,
                    fg_color="transparent", hover_color=COLORS["bg_hover"],
                    text_color=COLORS["text_secondary"], font=font(11, "normal"),
                    command=lambda p=df.path: reveal_in_explorer(p),
                ).grid(row=0, column=4, padx=(0, 8))

        if len(groups) > 80:
            ctk.CTkLabel(
                self.groups_scroll,
                text=f"Showing top 80 largest duplicate groups out of {len(groups)}.",
                font=font(11, "normal"), text_color=COLORS["text_muted"],
            ).grid(row=81, column=0, pady=8)

        self._update_selection_label()
