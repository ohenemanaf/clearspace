"""Space Recovery view: safe cleanup candidates with review-before-action workflow."""

from __future__ import annotations

import customtkinter as ctk

from clearspace.config import format_bytes, format_timestamp
from clearspace.models import CleanupCandidate
from clearspace.safety import calculate_recoverable_bytes
from clearspace.ui.theme import COLORS, RADIUS_BUTTON, font
from clearspace.ui.widgets import Badge, Card, ConfirmActionDialog, ProgressBanner, reveal_in_explorer

FILTER_OPTIONS = [
    "All",
    "Temporary Files",
    "Old Installers",
    "Large Unused Downloads",
    "Duplicate Copies",
    "Safe Leftovers",
]


class RecoveryView(ctk.CTkFrame):
    def __init__(self, master, app):
        super().__init__(master, fg_color="transparent")
        self.app = app
        self._active_filter = "All"
        self._checkbox_vars: dict[str, ctk.BooleanVar] = {}

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(4, weight=1)

        # Header
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 12))
        header.grid_columnconfigure(0, weight=1)

        title_box = ctk.CTkFrame(header, fg_color="transparent")
        title_box.grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            title_box, text="Space Recovery", font=font(28, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).pack(anchor="w")
        ctk.CTkLabel(
            title_box,
            text="Safely identify temp files, old installers, large unused downloads, duplicate copies, and leftovers.",
            font=font(12, "normal"), text_color=COLORS["text_secondary"], anchor="w",
        ).pack(anchor="w", pady=(2, 0))

        self.analyze_btn = ctk.CTkButton(
            header, text="Analyze Recoverable Space", height=38, width=210,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"], text_color="#FFFFFF",
            font=font(13, "bold"), command=self.app.start_recovery_scan,
        )
        self.analyze_btn.grid(row=0, column=1, sticky="e")

        # Progress banner
        self.progress_banner = ProgressBanner(self, on_cancel=self.app.cancel_active_task)
        self.progress_banner.grid(row=1, column=0, sticky="ew", padx=28, pady=(0, 12))
        self.progress_banner.grid_remove()

        # Estimated recoverable hero card + safety disclosure
        hero = Card(self)
        hero.grid(row=2, column=0, sticky="ew", padx=28, pady=(0, 10))
        hero.grid_columnconfigure(1, weight=1)

        left_hero = ctk.CTkFrame(hero, fg_color="transparent")
        left_hero.grid(row=0, column=0, sticky="w", padx=20, pady=14)
        ctk.CTkLabel(
            left_hero, text="ESTIMATED RECOVERABLE (DE-DUPLICATED)",
            font=font(10, "bold"), text_color=COLORS["text_muted"], anchor="w",
        ).pack(anchor="w")
        self.total_recoverable_lbl = ctk.CTkLabel(
            left_hero, text="—", font=font(26, "bold"),
            text_color=COLORS["success"], anchor="w",
        )
        self.total_recoverable_lbl.pack(anchor="w")

        safe_box = ctk.CTkFrame(hero, fg_color=COLORS["success_soft"], corner_radius=8)
        safe_box.grid(row=0, column=1, sticky="e", padx=20, pady=14)
        ctk.CTkLabel(
            safe_box,
            text="Protected: Windows, Program Files, AppData,\nand personal documents are never auto-deleted.",
            font=font(11, "normal"), text_color=COLORS["success"],
            justify="left", anchor="w",
        ).pack(padx=14, pady=8)

        # Filter pills + selection controls
        filter_bar = ctk.CTkFrame(self, fg_color="transparent")
        filter_bar.grid(row=3, column=0, sticky="ew", padx=28, pady=(0, 10))
        filter_bar.grid_columnconfigure(1, weight=1)

        self.filter_menu = ctk.CTkSegmentedButton(
            filter_bar,
            values=FILTER_OPTIONS,
            selected_color=COLORS["accent"],
            selected_hover_color=COLORS["accent_hover"],
            font=font(11, "bold"),
            command=self._on_filter_change,
        )
        self.filter_menu.set("All")
        self.filter_menu.grid(row=0, column=0, sticky="w")

        sel_btns = ctk.CTkFrame(filter_bar, fg_color="transparent")
        sel_btns.grid(row=0, column=2, sticky="e")

        ctk.CTkButton(
            sel_btns, text="Select Visible", width=102, height=28, corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"], hover_color=COLORS["bg_hover"], text_color=COLORS["accent"],
            border_width=1, border_color=COLORS["border_strong"], font=font(11, "bold"),
            command=self._select_visible,
        ).grid(row=0, column=0, padx=(0, 6))

        ctk.CTkButton(
            sel_btns, text="Clear", width=62, height=28, corner_radius=RADIUS_BUTTON,
            fg_color="transparent", hover_color=COLORS["bg_hover"], text_color=COLORS["text_secondary"],
            font=font(11, "normal"), command=self._clear_all,
        ).grid(row=0, column=1)

        # Scrollable candidates list
        list_card = Card(self)
        list_card.grid(row=4, column=0, sticky="nsew", padx=28, pady=(0, 12))
        list_card.grid_columnconfigure(0, weight=1)
        list_card.grid_rowconfigure(0, weight=1)

        self.cand_scroll = ctk.CTkScrollableFrame(list_card, fg_color="transparent")
        self.cand_scroll.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)
        self.cand_scroll.grid_columnconfigure(0, weight=1)

        # Action footer
        footer = Card(self)
        footer.grid(row=5, column=0, sticky="ew", padx=28, pady=(0, 18))
        footer.grid_columnconfigure(0, weight=1)

        self.sel_summary_lbl = ctk.CTkLabel(
            footer, text="0 item(s) selected • 0 B",
            font=font(13, "bold"), text_color=COLORS["text_primary"], anchor="w",
        )
        self.sel_summary_lbl.grid(row=0, column=0, sticky="w", padx=18, pady=12)

        self.quarantine_btn = ctk.CTkButton(
            footer, text="Review & Quarantine Selected", width=215, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"], text_color="#FFFFFF",
            font=font(12, "bold"), command=self._review_quarantine,
        )
        self.quarantine_btn.grid(row=0, column=1, padx=(0, 10), pady=10)

        self.recycle_btn = ctk.CTkButton(
            footer, text="Review & Send to Recycle Bin", width=215, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["danger"],
            hover_color=COLORS["danger_hover"], text_color="#FFFFFF",
            font=font(12, "bold"), command=self._review_recycle,
        )
        self.recycle_btn.grid(row=0, column=2, padx=(0, 16), pady=10)

        self.refresh()

    def _on_filter_change(self, val: str) -> None:
        self._active_filter = val
        self.refresh()

    def _visible_candidates(self) -> list[CleanupCandidate]:
        cands = self.app.cleanup_candidates
        if self._active_filter == "All":
            return cands
        return [c for c in cands if c.reason_category == self._active_filter]

    def _selected_candidates(self) -> list[CleanupCandidate]:
        return [c for c in self.app.cleanup_candidates if c.selected]

    def _select_visible(self) -> None:
        for c in self._visible_candidates():
            c.selected = True
            var = self._checkbox_vars.get(str(c.path))
            if var is not None:
                var.set(True)
        self._update_footer()

    def _clear_all(self) -> None:
        for c in self.app.cleanup_candidates:
            c.selected = False
            var = self._checkbox_vars.get(str(c.path))
            if var is not None:
                var.set(False)
        self._update_footer()

    def _update_footer(self) -> None:
        selected = self._selected_candidates()
        total_b = calculate_recoverable_bytes((c.path, c.size) for c in selected)
        self.sel_summary_lbl.configure(text=f"{len(selected)} item(s) selected • {format_bytes(total_b)}")
        state = "normal" if selected else "disabled"
        self.quarantine_btn.configure(state=state)
        self.recycle_btn.configure(state=state)

    def _review_quarantine(self) -> None:
        selected = self._selected_candidates()
        if not selected:
            return
        total = calculate_recoverable_bytes((c.path, c.size) for c in selected)
        ConfirmActionDialog(
            self.winfo_toplevel(),
            title="Quarantine Cleanup Candidates",
            description=f"Review the exact {len(selected)} file(s) ({format_bytes(total)}) that will be moved to ClearSpace Quarantine:",
            items=[(f"{c.path}  [{c.reason_category}]", format_bytes(c.size)) for c in selected],
            confirm_label="Move to Quarantine",
            safety_note="Files moved to Quarantine can be restored to their original paths anytime from Recovery & Activity.",
            destructive=False,
            on_confirm=lambda: self.app.execute_quarantine([c.path for c in selected], reason="Space Recovery cleanup"),
        )

    def _review_recycle(self) -> None:
        selected = self._selected_candidates()
        if not selected:
            return
        total = calculate_recoverable_bytes((c.path, c.size) for c in selected)
        ConfirmActionDialog(
            self.winfo_toplevel(),
            title="Send Cleanup Candidates to Recycle Bin",
            description=f"Review the exact {len(selected)} file(s) ({format_bytes(total)}) that will be moved to the Windows Recycle Bin:",
            items=[(f"{c.path}  [{c.reason_category}]", format_bytes(c.size)) for c in selected],
            confirm_label="Send to Recycle Bin",
            safety_note="Items sent to the Windows Recycle Bin can be recovered until the Recycle Bin is emptied. Permanently deleted files cannot always be recovered.",
            destructive=True,
            on_confirm=lambda: self.app.execute_recycle([c.path for c in selected], reason="Space Recovery cleanup"),
        )

    def set_busy(self, busy: bool, phase: str = "Analyzing…") -> None:
        if busy:
            self.analyze_btn.configure(state="disabled")
            self.progress_banner.grid()
            self.progress_banner.start(phase)
        else:
            self.analyze_btn.configure(state="normal")
            self.progress_banner.stop()
            self.progress_banner.grid_remove()

    def update_progress(self, phase: str, detail: str, progress: float | None = None) -> None:
        self.progress_banner.update_status(phase, detail, progress)

    def refresh(self) -> None:
        for w in self.cand_scroll.winfo_children():
            w.destroy()
        self._checkbox_vars.clear()

        self.total_recoverable_lbl.configure(
            text=format_bytes(self.app.last_recoverable_bytes) if self.app.cleanup_candidates else "0 B"
        )

        visible = self._visible_candidates()
        if not visible:
            msg = (
                "No cleanup candidates match this filter."
                if self.app.cleanup_candidates
                else "Click 'Analyze Recoverable Space' to scan safely for cleanup opportunities."
            )
            ctk.CTkLabel(
                self.cand_scroll, text=msg, font=font(13, "normal"),
                text_color=COLORS["text_muted"],
            ).grid(row=0, column=0, pady=48)
            self._update_footer()
            return

        for idx, c in enumerate(visible[:150]):
            row = ctk.CTkFrame(self.cand_scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
            row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
            row.grid_columnconfigure(1, weight=1)

            var = ctk.BooleanVar(value=c.selected)
            self._checkbox_vars[str(c.path)] = var
            ctk.CTkCheckBox(
                row, text="", variable=var, width=24, checkbox_width=18, checkbox_height=18,
                corner_radius=4, fg_color=COLORS["accent"], hover_color=COLORS["accent_hover"],
                command=lambda cand=c, v=var: (setattr(cand, "selected", bool(v.get())), self._update_footer()),
            ).grid(row=0, column=0, padx=(10, 6), pady=8)

            info = ctk.CTkFrame(row, fg_color="transparent")
            info.grid(row=0, column=1, sticky="w", pady=6)
            ctk.CTkLabel(
                info, text=c.name, font=font(12, "bold"),
                text_color=COLORS["text_primary"], anchor="w",
            ).pack(anchor="w")
            ctk.CTkLabel(
                info, text=f"{c.reason_detail}  •  {c.path.parent}",
                font=font(10, "normal"), text_color=COLORS["text_muted"], anchor="w",
            ).pack(anchor="w")

            badge_colors = {
                "Temporary Files": (COLORS["accent_soft"], COLORS["accent"]),
                "Old Installers": (COLORS["warning_soft"], COLORS["warning"]),
                "Large Unused Downloads": (COLORS["danger_soft"], COLORS["danger"]),
                "Duplicate Copies": (COLORS["warning_soft"], COLORS["warning"]),
                "Safe Leftovers": (COLORS["bg_card"], COLORS["text_secondary"]),
            }
            bg, fg = badge_colors.get(c.reason_category, (COLORS["bg_card"], COLORS["text_secondary"]))
            Badge(row, text=c.reason_category, fg_color=bg, text_color=fg).grid(row=0, column=2, padx=8)

            ctk.CTkLabel(
                row, text=format_bytes(c.size), font=font(12, "bold"),
                text_color=COLORS["text_primary"], width=86, anchor="e",
            ).grid(row=0, column=3, padx=6)
            ctk.CTkLabel(
                row, text=format_timestamp(c.mtime), font=font(11, "normal"),
                text_color=COLORS["text_secondary"], width=112, anchor="e",
            ).grid(row=0, column=4, padx=6)
            ctk.CTkButton(
                row, text="Open", width=54, height=26, corner_radius=6,
                fg_color="transparent", hover_color=COLORS["bg_hover"],
                text_color=COLORS["text_secondary"], font=font(11, "normal"),
                command=lambda p=c.path: reveal_in_explorer(p),
            ).grid(row=0, column=5, padx=(0, 8))

        if len(visible) > 150:
            ctk.CTkLabel(
                self.cand_scroll,
                text=f"Showing top 150 largest candidates out of {len(visible)}.",
                font=font(11, "normal"), text_color=COLORS["text_muted"],
            ).grid(row=151, column=0, pady=8)

        self._update_footer()
