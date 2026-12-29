"""Overview Dashboard view: C: drive capacity, key KPIs, Scan Computer CTA, and recent activity."""

from __future__ import annotations

import customtkinter as ctk

from clearspace.config import format_bytes, format_timestamp
from clearspace.scanner import get_drive_info
from clearspace.ui.theme import COLORS, RADIUS_BUTTON, font
from clearspace.ui.widgets import Badge, Card, MetricCard, ProgressBanner


class DashboardView(ctk.CTkScrollableFrame):
    def __init__(self, master, app):
        super().__init__(master, fg_color="transparent")
        self.app = app
        self.grid_columnconfigure(0, weight=1)

        # Header + Scan Computer button
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 16))
        header.grid_columnconfigure(0, weight=1)

        title_col = ctk.CTkFrame(header, fg_color="transparent")
        title_col.grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            title_col,
            text="Overview",
            font=font(28, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        ).pack(anchor="w")
        self.subtitle_lbl = ctk.CTkLabel(
            title_col,
            text="Read-only inspection of your storage, duplicates, and cleanup opportunities.",
            font=font(13, "normal"),
            text_color=COLORS["text_secondary"],
            anchor="w",
        )
        self.subtitle_lbl.pack(anchor="w", pady=(2, 0))

        self.scan_btn = ctk.CTkButton(
            header,
            text="Scan Computer",
            height=42,
            width=190,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"],
            text_color="#FFFFFF",
            font=font(14, "bold"),
            command=self.app.start_full_scan,
        )
        self.scan_btn.grid(row=0, column=1, sticky="e", padx=(16, 0))

        # Progress banner (hidden when idle)
        self.progress_banner = ProgressBanner(self, on_cancel=self.app.cancel_active_task)
        self.progress_banner.grid(row=1, column=0, sticky="ew", padx=28, pady=(0, 16))
        self.progress_banner.grid_remove()

        # C: Drive Storage Card
        drive_card = Card(self)
        drive_card.grid(row=2, column=0, sticky="ew", padx=28, pady=(0, 16))
        drive_card.grid_columnconfigure(0, weight=1)

        d_top = ctk.CTkFrame(drive_card, fg_color="transparent")
        d_top.grid(row=0, column=0, sticky="ew", padx=20, pady=(18, 10))
        d_top.grid_columnconfigure(1, weight=1)

        ctk.CTkLabel(
            d_top,
            text="Local Disk (C:)",
            font=font(16, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        ).grid(row=0, column=0, sticky="w")

        self.drive_pct_badge = Badge(d_top, text="0% used", fg_color=COLORS["accent_soft"], text_color=COLORS["accent"])
        self.drive_pct_badge.grid(row=0, column=1, sticky="w", padx=(12, 0))

        self.drive_free_headline = ctk.CTkLabel(
            d_top,
            text="— free",
            font=font(14, "bold"),
            text_color=COLORS["text_primary"],
            anchor="e",
        )
        self.drive_free_headline.grid(row=0, column=2, sticky="e")

        self.drive_bar = ctk.CTkProgressBar(
            drive_card,
            height=12,
            corner_radius=6,
            fg_color=COLORS["progress_track"],
            progress_color=COLORS["accent"],
        )
        self.drive_bar.grid(row=1, column=0, sticky="ew", padx=20, pady=(0, 12))
        self.drive_bar.set(0)

        stats_row = ctk.CTkFrame(drive_card, fg_color="transparent")
        stats_row.grid(row=2, column=0, sticky="ew", padx=20, pady=(0, 18))
        for i in range(3):
            stats_row.grid_columnconfigure(i, weight=1)

        self.total_cap_lbl = self._build_drive_stat(stats_row, 0, "Total Capacity", "—")
        self.used_cap_lbl = self._build_drive_stat(stats_row, 1, "Used Storage", "—")
        self.avail_cap_lbl = self._build_drive_stat(stats_row, 2, "Available Storage", "—")

        # 4 KPI Cards
        kpi_grid = ctk.CTkFrame(self, fg_color="transparent")
        kpi_grid.grid(row=3, column=0, sticky="ew", padx=28, pady=(0, 16))
        for i in range(4):
            kpi_grid.grid_columnconfigure(i, weight=1, uniform="kpi")

        self.kpi_duplicates = MetricCard(
            kpi_grid,
            title="Duplicate Files",
            value="—",
            caption="Run scan to inspect",
            accent_color=COLORS["warning"],
        )
        self.kpi_duplicates.grid(row=0, column=0, sticky="nsew", padx=(0, 8))

        self.kpi_large = MetricCard(
            kpi_grid,
            title="Large Files",
            value="—",
            caption=">= 50 MB (5 MB demo)",
            accent_color=COLORS["purple"],
        )
        self.kpi_large.grid(row=0, column=1, sticky="nsew", padx=8)

        self.kpi_recoverable = MetricCard(
            kpi_grid,
            title="Recoverable Space",
            value="—",
            caption="De-duplicated estimate",
            accent_color=COLORS["success"],
        )
        self.kpi_recoverable.grid(row=0, column=2, sticky="nsew", padx=8)

        self.kpi_scanned = MetricCard(
            kpi_grid,
            title="Files Scanned",
            value="—",
            caption="No scan yet",
            accent_color=COLORS["teal"],
        )
        self.kpi_scanned.grid(row=0, column=3, sticky="nsew", padx=(8, 0))

        # Quick Actions
        actions_card = Card(self)
        actions_card.grid(row=4, column=0, sticky="ew", padx=28, pady=(0, 16))
        actions_card.grid_columnconfigure((0, 1, 2, 3), weight=1, uniform="qa")

        ctk.CTkLabel(
            actions_card,
            text="Quick Actions",
            font=font(15, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        ).grid(row=0, column=0, columnspan=4, sticky="w", padx=20, pady=(16, 10))

        quick_items = [
            ("Storage Analyzer", "Explore folders & types", "analyzer"),
            ("Duplicate Finder", "Review SHA-256 copies", "duplicates"),
            ("Folder Organizer", "Tidy Downloads & Desktop", "organizer"),
            ("Space Recovery", "Clean temp & installers", "recovery"),
        ]
        for idx, (label, sub, route) in enumerate(quick_items):
            btn_wrap = ctk.CTkFrame(
                actions_card,
                fg_color=COLORS["bg_card_alt"],
                corner_radius=10,
                border_width=1,
                border_color=COLORS["border"],
            )
            btn_wrap.grid(
                row=1,
                column=idx,
                sticky="nsew",
                padx=(20 if idx == 0 else 6, 20 if idx == 3 else 6),
                pady=(0, 18),
            )
            ctk.CTkButton(
                btn_wrap,
                text=label,
                height=34,
                corner_radius=RADIUS_BUTTON,
                fg_color="transparent",
                hover_color=COLORS["bg_hover"],
                text_color=COLORS["accent"],
                font=font(13, "bold"),
                anchor="w",
                command=lambda r=route: self.app.show_view(r),
            ).pack(fill="x", padx=10, pady=(10, 2))
            ctk.CTkLabel(
                btn_wrap,
                text=sub,
                font=font(11, "normal"),
                text_color=COLORS["text_muted"],
                anchor="w",
            ).pack(fill="x", padx=14, pady=(0, 12))

        # Recent Activity Card
        act_card = Card(self)
        act_card.grid(row=5, column=0, sticky="ew", padx=28, pady=(0, 24))
        act_card.grid_columnconfigure(0, weight=1)

        act_head = ctk.CTkFrame(act_card, fg_color="transparent")
        act_head.grid(row=0, column=0, sticky="ew", padx=20, pady=(16, 8))
        act_head.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(
            act_head,
            text="Recent Activity",
            font=font(15, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        ).grid(row=0, column=0, sticky="w")

        ctk.CTkButton(
            act_head,
            text="View All",
            width=76,
            height=28,
            corner_radius=RADIUS_BUTTON,
            fg_color="transparent",
            hover_color=COLORS["bg_hover"],
            text_color=COLORS["accent"],
            font=font(12, "bold"),
            command=lambda: self.app.show_view("activity"),
        ).grid(row=0, column=1, sticky="e")

        self.activity_container = ctk.CTkFrame(act_card, fg_color="transparent")
        self.activity_container.grid(row=1, column=0, sticky="ew", padx=20, pady=(0, 16))
        self.activity_container.grid_columnconfigure(0, weight=1)

        self.refresh()

    def _build_drive_stat(self, parent, col: int, label: str, val: str) -> ctk.CTkLabel:
        box = ctk.CTkFrame(parent, fg_color="transparent")
        box.grid(row=0, column=col, sticky="w")
        ctk.CTkLabel(box, text=label, font=font(11, "normal"), text_color=COLORS["text_muted"], anchor="w").pack(anchor="w")
        lbl = ctk.CTkLabel(box, text=val, font=font(16, "bold"), text_color=COLORS["text_primary"], anchor="w")
        lbl.pack(anchor="w")
        return lbl

    def refresh(self) -> None:
        # Mode-aware CTA text
        if self.app.demo_mode:
            self.scan_btn.configure(text="Scan Demo Sandbox")
            self.subtitle_lbl.configure(
                text="Demo Sandbox mode is active — all scans and actions run safely on sample files."
            )
            self.kpi_large.caption_label.configure(text=">= 5 MB in Demo Sandbox")
        else:
            self.scan_btn.configure(text="Scan Computer")
            self.subtitle_lbl.configure(
                text="Read-only inspection of your storage, duplicates, and cleanup opportunities."
            )
            self.kpi_large.caption_label.configure(text=">= 50 MB in user folders")

        # Live C: drive usage
        info = get_drive_info("C:\\")
        self.total_cap_lbl.configure(text=format_bytes(info.total_bytes))
        self.used_cap_lbl.configure(text=format_bytes(info.used_bytes))
        self.avail_cap_lbl.configure(text=format_bytes(info.free_bytes))
        self.drive_free_headline.configure(text=f"{format_bytes(info.free_bytes)} free")
        self.drive_bar.set(max(0.0, min(1.0, info.percent / 100.0)))

        if info.percent >= 90:
            bar_color = COLORS["danger"]
            badge_bg, badge_fg = COLORS["danger_soft"], COLORS["danger"]
        elif info.percent >= 78:
            bar_color = COLORS["warning"]
            badge_bg, badge_fg = COLORS["warning_soft"], COLORS["warning"]
        else:
            bar_color = COLORS["accent"]
            badge_bg, badge_fg = COLORS["accent_soft"], COLORS["accent"]
        self.drive_bar.configure(progress_color=bar_color)
        self.drive_pct_badge.configure(text=f"  {info.percent:.1f}% used  ", fg_color=badge_bg, text_color=badge_fg)

        # KPI cards from live scan or latest snapshot
        if self.app.last_scan_result is not None:
            res = self.app.last_scan_result
            dup_copies = sum(g.copies_count for g in self.app.duplicate_groups)
            dup_bytes = sum(g.recoverable_bytes for g in self.app.duplicate_groups)
            self.kpi_duplicates.set_value(
                f"{dup_copies:,}",
                f"{format_bytes(dup_bytes)} in extra copies" if dup_copies else "No duplicates detected",
            )
            self.kpi_large.set_value(f"{len(res.large_files):,}")
            self.kpi_recoverable.set_value(
                format_bytes(self.app.last_recoverable_bytes),
                f"{len(self.app.cleanup_candidates)} candidate(s) • no double-count",
            )
            status_note = "Cancelled early" if res.cancelled else f"In {res.elapsed_seconds:.1f}s ({format_bytes(res.total_bytes)})"
            self.kpi_scanned.set_value(f"{res.total_files:,}", status_note)
        else:
            snap = self.app.db.get_latest_snapshot()
            if snap:
                self.kpi_duplicates.set_value(
                    f"{snap['duplicate_count']:,}",
                    f"Last scan • {format_bytes(snap['duplicate_bytes'])}",
                )
                self.kpi_large.set_value(f"{snap['large_file_count']:,}")
                self.kpi_recoverable.set_value(
                    format_bytes(snap["recoverable_bytes"]),
                    "From last saved scan",
                )
                self.kpi_scanned.set_value(
                    f"{snap['total_files']:,}",
                    f"Last scan {format_timestamp(snap['timestamp'])}",
                )

        # Recent activities
        for w in self.activity_container.winfo_children():
            w.destroy()

        activities = self.app.db.get_recent_activities(limit=8)
        if not activities:
            ctk.CTkLabel(
                self.activity_container,
                text="No activity recorded yet. Click 'Scan Computer' to analyze your storage safely.",
                font=font(12, "normal"),
                text_color=COLORS["text_muted"],
                anchor="w",
            ).grid(row=0, column=0, sticky="w", pady=8)
            return

        for idx, act in enumerate(activities):
            row = ctk.CTkFrame(self.activity_container, fg_color=COLORS["bg_card_alt"], corner_radius=8)
            row.grid(row=idx, column=0, sticky="ew", pady=3)
            row.grid_columnconfigure(1, weight=1)

            Badge(row, text=act.action_type).grid(row=0, column=0, padx=(10, 10), pady=8)
            ctk.CTkLabel(
                row,
                text=act.summary,
                font=font(12, "normal"),
                text_color=COLORS["text_primary"],
                anchor="w",
            ).grid(row=0, column=1, sticky="w", pady=8)

            size_info = format_bytes(act.bytes_affected) if act.bytes_affected > 0 else ""
            meta_txt = f"{size_info}   {format_timestamp(act.timestamp)}".strip()
            ctk.CTkLabel(
                row,
                text=meta_txt,
                font=font(11, "normal"),
                text_color=COLORS["text_muted"],
                anchor="e",
            ).grid(row=0, column=2, sticky="e", padx=12, pady=8)

    def set_busy(self, busy: bool, phase: str = "Scanning…") -> None:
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
