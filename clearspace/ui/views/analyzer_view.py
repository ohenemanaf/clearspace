"""Storage Analyzer view: largest folders, largest files, categories, and extension distribution."""

from __future__ import annotations

from pathlib import Path
from tkinter import filedialog

import customtkinter as ctk

from clearspace.config import CATEGORIES, format_bytes, format_timestamp
from clearspace.models import FileEntry, FolderStat
from clearspace.ui.theme import CATEGORY_COLORS, COLORS, RADIUS_BUTTON, font
from clearspace.ui.widgets import Badge, Card, FilePreviewDialog, ProgressBanner, reveal_in_explorer

PAGE_SIZE = 50


class AnalyzerView(ctk.CTkFrame):
    def __init__(self, master, app):
        super().__init__(master, fg_color="transparent")
        self.app = app
        self._custom_folder: Path | None = None
        self._active_tab = "Largest Files"
        self._sort_by = "Size"
        self._sort_desc = True
        self._page = 0

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(4, weight=1)

        # Header
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 12))
        header.grid_columnconfigure(0, weight=1)

        ctk.CTkLabel(
            header,
            text="Storage Analyzer",
            font=font(28, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        ).grid(row=0, column=0, sticky="w")

        controls = ctk.CTkFrame(header, fg_color="transparent")
        controls.grid(row=0, column=1, sticky="e")

        self.scope_menu = ctk.CTkOptionMenu(
            controls,
            values=["Default User Folders", "Choose Custom Folder…"],
            width=190,
            height=34,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"],
            button_color=COLORS["bg_card_alt"],
            button_hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_primary"],
            font=font(12, "normal"),
            command=self._on_scope_change,
        )
        self.scope_menu.grid(row=0, column=0, padx=(0, 8))

        self.scan_btn = ctk.CTkButton(
            controls,
            text="Scan Storage",
            width=130,
            height=34,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"],
            text_color="#FFFFFF",
            font=font(13, "bold"),
            command=self._start_scan,
        )
        self.scan_btn.grid(row=0, column=1)

        # Progress banner
        self.progress_banner = ProgressBanner(self, on_cancel=self.app.cancel_active_task)
        self.progress_banner.grid(row=1, column=0, sticky="ew", padx=28, pady=(0, 12))
        self.progress_banner.grid_remove()

        # Summary row (Category breakdown + File type summary)
        self.summary_card = Card(self)
        self.summary_card.grid(row=2, column=0, sticky="ew", padx=28, pady=(0, 12))
        self.summary_card.grid_columnconfigure(0, weight=3)
        self.summary_card.grid_columnconfigure(1, weight=2)

        self.cat_frame = ctk.CTkFrame(self.summary_card, fg_color="transparent")
        self.cat_frame.grid(row=0, column=0, sticky="nsew", padx=(18, 10), pady=14)
        self.cat_frame.grid_columnconfigure(1, weight=1)

        self.ext_frame = ctk.CTkFrame(self.summary_card, fg_color="transparent")
        self.ext_frame.grid(row=0, column=1, sticky="nsew", padx=(10, 18), pady=14)
        self.ext_frame.grid_columnconfigure(0, weight=1)

        # Filter / sort toolbar
        toolbar = ctk.CTkFrame(self, fg_color="transparent")
        toolbar.grid(row=3, column=0, sticky="ew", padx=28, pady=(0, 10))
        toolbar.grid_columnconfigure(2, weight=1)

        self.tab_switch = ctk.CTkSegmentedButton(
            toolbar,
            values=["Largest Files", "Largest Folders", "File Types"],
            selected_color=COLORS["accent"],
            selected_hover_color=COLORS["accent_hover"],
            font=font(12, "bold"),
            command=self._on_tab_change,
        )
        self.tab_switch.set("Largest Files")
        self.tab_switch.grid(row=0, column=0, sticky="w")

        self.search_entry = ctk.CTkEntry(
            toolbar,
            placeholder_text="Filter by name or path…",
            width=220,
            height=32,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_input"],
            border_color=COLORS["border_strong"],
            font=font(12, "normal"),
        )
        self.search_entry.grid(row=0, column=1, padx=(12, 0), sticky="w")
        self.search_entry.bind("<KeyRelease>", lambda _e: self._reset_and_render())

        sort_wrap = ctk.CTkFrame(toolbar, fg_color="transparent")
        sort_wrap.grid(row=0, column=3, sticky="e")

        ctk.CTkLabel(sort_wrap, text="Sort:", font=font(12, "normal"), text_color=COLORS["text_secondary"]).grid(
            row=0, column=0, padx=(0, 6)
        )
        self.sort_menu = ctk.CTkOptionMenu(
            sort_wrap,
            values=["Size", "Name", "Date Modified"],
            width=130,
            height=30,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"],
            button_color=COLORS["bg_card_alt"],
            button_hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_primary"],
            font=font(12, "normal"),
            command=self._on_sort_change,
        )
        self.sort_menu.grid(row=0, column=1, padx=(0, 6))

        self.dir_btn = ctk.CTkButton(
            sort_wrap,
            text="↓ Desc",
            width=72,
            height=30,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"],
            hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_primary"],
            border_width=1,
            border_color=COLORS["border_strong"],
            font=font(12, "normal"),
            command=self._toggle_sort_dir,
        )
        self.dir_btn.grid(row=0, column=2)

        # Scrollable table container
        table_card = Card(self)
        table_card.grid(row=4, column=0, sticky="nsew", padx=28, pady=(0, 10))
        table_card.grid_columnconfigure(0, weight=1)
        table_card.grid_rowconfigure(0, weight=1)

        self.list_scroll = ctk.CTkScrollableFrame(table_card, fg_color="transparent")
        self.list_scroll.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)
        self.list_scroll.grid_columnconfigure(0, weight=1)

        # Pagination footer
        footer = ctk.CTkFrame(self, fg_color="transparent")
        footer.grid(row=5, column=0, sticky="ew", padx=28, pady=(0, 18))
        footer.grid_columnconfigure(1, weight=1)

        self.page_info_lbl = ctk.CTkLabel(
            footer,
            text="No scan results yet",
            font=font(12, "normal"),
            text_color=COLORS["text_secondary"],
        )
        self.page_info_lbl.grid(row=0, column=0, sticky="w")

        pg_btns = ctk.CTkFrame(footer, fg_color="transparent")
        pg_btns.grid(row=0, column=2, sticky="e")

        self.prev_btn = ctk.CTkButton(
            pg_btns, text="Previous", width=86, height=30, corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"], hover_color=COLORS["bg_hover"], text_color=COLORS["text_primary"],
            border_width=1, border_color=COLORS["border_strong"], font=font(12, "normal"),
            command=self._prev_page,
        )
        self.prev_btn.grid(row=0, column=0, padx=(0, 6))

        self.next_btn = ctk.CTkButton(
            pg_btns, text="Next", width=76, height=30, corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"], hover_color=COLORS["bg_hover"], text_color=COLORS["text_primary"],
            border_width=1, border_color=COLORS["border_strong"], font=font(12, "normal"),
            command=self._next_page,
        )
        self.next_btn.grid(row=0, column=1)

        self.refresh()

    def _on_scope_change(self, value: str) -> None:
        if value == "Choose Custom Folder…":
            chosen = filedialog.askdirectory(title="Select folder to analyze")
            if chosen:
                self._custom_folder = Path(chosen)
            else:
                self._custom_folder = None
                self.scope_menu.set("Default User Folders")

    def _start_scan(self) -> None:
        if self._custom_folder is not None and self.scope_menu.get() == "Choose Custom Folder…":
            self.app.start_folder_scan([self._custom_folder])
        else:
            self.app.start_full_scan()

    def _on_tab_change(self, value: str) -> None:
        self._active_tab = value
        self._page = 0
        self._render_table()

    def _on_sort_change(self, value: str) -> None:
        self._sort_by = value
        self._page = 0
        self._render_table()

    def _toggle_sort_dir(self) -> None:
        self._sort_desc = not self._sort_desc
        self.dir_btn.configure(text="↓ Desc" if self._sort_desc else "↑ Asc")
        self._page = 0
        self._render_table()

    def _reset_and_render(self) -> None:
        self._page = 0
        self._render_table()

    def _prev_page(self) -> None:
        if self._page > 0:
            self._page -= 1
            self._render_table()

    def _next_page(self) -> None:
        self._page += 1
        self._render_table()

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

    def refresh(self) -> None:
        if self.app.demo_mode and self._custom_folder is None:
            self.scope_menu.configure(values=["Demo Sandbox", "Choose Custom Folder…"])
            self.scope_menu.set("Demo Sandbox")
        else:
            self.scope_menu.configure(values=["Default User Folders", "Choose Custom Folder…"])
            if self._custom_folder is None:
                self.scope_menu.set("Default User Folders")

        self._render_summaries()
        self._render_table()

    def _render_summaries(self) -> None:
        for w in self.cat_frame.winfo_children():
            w.destroy()
        for w in self.ext_frame.winfo_children():
            w.destroy()

        ctk.CTkLabel(
            self.cat_frame, text="Storage by Category", font=font(13, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).grid(row=0, column=0, columnspan=3, sticky="w", pady=(0, 8))

        ctk.CTkLabel(
            self.ext_frame, text="Top File Types", font=font(13, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).grid(row=0, column=0, columnspan=2, sticky="w", pady=(0, 8))

        res = self.app.last_scan_result
        if res is None:
            ctk.CTkLabel(
                self.cat_frame, text="Run a scan to see category usage.",
                font=font(12, "normal"), text_color=COLORS["text_muted"], anchor="w",
            ).grid(row=1, column=0, columnspan=3, sticky="w")
            ctk.CTkLabel(
                self.ext_frame, text="No extension stats yet.",
                font=font(12, "normal"), text_color=COLORS["text_muted"], anchor="w",
            ).grid(row=1, column=0, columnspan=2, sticky="w")
            return

        total = max(1, res.total_bytes)
        ordered_cats = sorted(
            CATEGORIES,
            key=lambda c: res.category_stats.get(c, {}).get("bytes", 0),
            reverse=True,
        )
        for i, cat in enumerate(ordered_cats):
            stats = res.category_stats.get(cat, {"bytes": 0, "count": 0})
            b = stats["bytes"]
            ratio = min(1.0, b / total)
            ctk.CTkLabel(
                self.cat_frame, text=cat, font=font(11, "bold"),
                text_color=COLORS["text_primary"], width=86, anchor="w",
            ).grid(row=i + 1, column=0, sticky="w", pady=2)
            pb = ctk.CTkProgressBar(
                self.cat_frame, height=8, corner_radius=4,
                fg_color=COLORS["progress_track"],
                progress_color=CATEGORY_COLORS.get(cat, COLORS["accent"]),
            )
            pb.grid(row=i + 1, column=1, sticky="ew", padx=8, pady=2)
            pb.set(ratio)
            ctk.CTkLabel(
                self.cat_frame, text=f"{format_bytes(b)} ({stats['count']})",
                font=font(11, "normal"), text_color=COLORS["text_secondary"], width=116, anchor="e",
            ).grid(row=i + 1, column=2, sticky="e", pady=2)

        for i, (ext, b, cnt) in enumerate(res.extension_stats[:7]):
            ctk.CTkLabel(
                self.ext_frame, text=f"{ext}  ({cnt})",
                font=font(11, "normal"), text_color=COLORS["text_primary"], anchor="w",
            ).grid(row=i + 1, column=0, sticky="w", pady=2)
            ctk.CTkLabel(
                self.ext_frame, text=format_bytes(b),
                font=font(11, "bold"), text_color=COLORS["text_secondary"], anchor="e",
            ).grid(row=i + 1, column=1, sticky="e", pady=2)

    def _render_table(self) -> None:
        for w in self.list_scroll.winfo_children():
            w.destroy()

        res = self.app.last_scan_result
        if res is None:
            ctk.CTkLabel(
                self.list_scroll,
                text="Click 'Scan Storage' to inspect largest folders, largest files, and file types.",
                font=font(13, "normal"),
                text_color=COLORS["text_muted"],
            ).grid(row=0, column=0, pady=40)
            self.page_info_lbl.configure(text="No scan results yet")
            self.prev_btn.configure(state="disabled")
            self.next_btn.configure(state="disabled")
            return

        query = self.search_entry.get().strip().lower()

        if self._active_tab == "Largest Files":
            items: list[FileEntry] = res.files
            if query:
                items = [f for f in items if query in f.name.lower() or query in str(f.parent).lower()]
            if self._sort_by == "Size":
                items = sorted(items, key=lambda f: f.size, reverse=self._sort_desc)
            elif self._sort_by == "Name":
                items = sorted(items, key=lambda f: f.name.lower(), reverse=self._sort_desc)
            else:
                items = sorted(items, key=lambda f: f.mtime, reverse=self._sort_desc)

            total_items = len(items)
            max_page = max(0, (total_items - 1) // PAGE_SIZE)
            self._page = min(self._page, max_page)
            page_items = items[self._page * PAGE_SIZE : (self._page + 1) * PAGE_SIZE]

            for idx, f in enumerate(page_items):
                row = ctk.CTkFrame(self.list_scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
                row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
                row.grid_columnconfigure(0, weight=1)

                left = ctk.CTkFrame(row, fg_color="transparent")
                left.grid(row=0, column=0, sticky="w", padx=12, pady=7)
                ctk.CTkLabel(left, text=f.name, font=font(12, "bold"), text_color=COLORS["text_primary"], anchor="w").pack(anchor="w")
                ctk.CTkLabel(left, text=str(f.parent), font=font(10, "normal"), text_color=COLORS["text_muted"], anchor="w").pack(anchor="w")

                Badge(
                    row, text=f.category,
                    fg_color=COLORS["bg_card"],
                    text_color=CATEGORY_COLORS.get(f.category, COLORS["text_secondary"]),
                ).grid(row=0, column=1, padx=8)

                ctk.CTkLabel(row, text=format_bytes(f.size), font=font(12, "bold"), text_color=COLORS["text_primary"], width=90, anchor="e").grid(row=0, column=2, padx=8)
                ctk.CTkLabel(row, text=format_timestamp(f.mtime), font=font(11, "normal"), text_color=COLORS["text_secondary"], width=116, anchor="e").grid(row=0, column=3, padx=8)

                ctk.CTkButton(
                    row, text="Preview", width=68, height=26, corner_radius=6,
                    fg_color=COLORS["bg_card"], hover_color=COLORS["bg_hover"], text_color=COLORS["accent"],
                    border_width=1, border_color=COLORS["border"], font=font(11, "bold"),
                    command=lambda p=f.path: FilePreviewDialog(self.winfo_toplevel(), p),
                ).grid(row=0, column=4, padx=(4, 4))

                ctk.CTkButton(
                    row, text="Open", width=56, height=26, corner_radius=6,
                    fg_color="transparent", hover_color=COLORS["bg_hover"], text_color=COLORS["text_secondary"],
                    font=font(11, "normal"),
                    command=lambda p=f.path: reveal_in_explorer(p),
                ).grid(row=0, column=5, padx=(0, 8))

            self._update_pagination(total_items, max_page)

        elif self._active_tab == "Largest Folders":
            folders: list[FolderStat] = res.folder_stats
            if query:
                folders = [d for d in folders if query in str(d.path).lower()]
            if self._sort_by == "Size":
                folders = sorted(folders, key=lambda d: d.total_bytes, reverse=self._sort_desc)
            elif self._sort_by == "Name":
                folders = sorted(folders, key=lambda d: d.name.lower(), reverse=self._sort_desc)
            else:
                folders = sorted(folders, key=lambda d: d.mtime, reverse=self._sort_desc)

            total_items = len(folders)
            max_page = max(0, (total_items - 1) // PAGE_SIZE)
            self._page = min(self._page, max_page)
            page_items = folders[self._page * PAGE_SIZE : (self._page + 1) * PAGE_SIZE]

            for idx, d in enumerate(page_items):
                row = ctk.CTkFrame(self.list_scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
                row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
                row.grid_columnconfigure(0, weight=1)

                left = ctk.CTkFrame(row, fg_color="transparent")
                left.grid(row=0, column=0, sticky="w", padx=12, pady=7)
                ctk.CTkLabel(left, text=d.name, font=font(12, "bold"), text_color=COLORS["text_primary"], anchor="w").pack(anchor="w")
                ctk.CTkLabel(left, text=str(d.path), font=font(10, "normal"), text_color=COLORS["text_muted"], anchor="w").pack(anchor="w")

                ctk.CTkLabel(row, text=f"{d.file_count:,} files", font=font(11, "normal"), text_color=COLORS["text_secondary"], width=90, anchor="e").grid(row=0, column=1, padx=8)
                ctk.CTkLabel(row, text=format_bytes(d.total_bytes), font=font(12, "bold"), text_color=COLORS["text_primary"], width=96, anchor="e").grid(row=0, column=2, padx=8)
                ctk.CTkLabel(row, text=format_timestamp(d.mtime), font=font(11, "normal"), text_color=COLORS["text_secondary"], width=116, anchor="e").grid(row=0, column=3, padx=8)
                ctk.CTkButton(
                    row, text="Open", width=62, height=26, corner_radius=6,
                    fg_color=COLORS["bg_card"], hover_color=COLORS["bg_hover"], text_color=COLORS["accent"],
                    border_width=1, border_color=COLORS["border"], font=font(11, "bold"),
                    command=lambda p=d.path: reveal_in_explorer(p),
                ).grid(row=0, column=4, padx=(4, 8))

            self._update_pagination(total_items, max_page)

        else:  # File Types
            exts = res.extension_stats
            if query:
                exts = [e for e in exts if query in e[0].lower()]
            if self._sort_by == "Size":
                exts = sorted(exts, key=lambda e: e[1], reverse=self._sort_desc)
            elif self._sort_by == "Name":
                exts = sorted(exts, key=lambda e: e[0].lower(), reverse=self._sort_desc)
            else:
                exts = sorted(exts, key=lambda e: e[2], reverse=self._sort_desc)

            total_bytes = max(1, res.total_bytes)
            for idx, (ext, b, cnt) in enumerate(exts):
                row = ctk.CTkFrame(self.list_scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
                row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
                row.grid_columnconfigure(1, weight=1)

                ctk.CTkLabel(row, text=ext, font=font(12, "bold"), text_color=COLORS["text_primary"], width=100, anchor="w").grid(row=0, column=0, padx=12, pady=9)
                pb = ctk.CTkProgressBar(row, height=8, corner_radius=4, fg_color=COLORS["progress_track"], progress_color=COLORS["accent"])
                pb.grid(row=0, column=1, sticky="ew", padx=12)
                pb.set(min(1.0, b / total_bytes))
                ctk.CTkLabel(row, text=f"{cnt:,} files", font=font(11, "normal"), text_color=COLORS["text_secondary"], width=90, anchor="e").grid(row=0, column=2, padx=8)
                ctk.CTkLabel(row, text=f"{format_bytes(b)}  ({(b / total_bytes) * 100:.1f}%)", font=font(12, "bold"), text_color=COLORS["text_primary"], width=140, anchor="e").grid(row=0, column=3, padx=12)

            self.page_info_lbl.configure(text=f"Showing {len(exts)} extension type(s)")
            self.prev_btn.configure(state="disabled")
            self.next_btn.configure(state="disabled")

    def _update_pagination(self, total_items: int, max_page: int) -> None:
        if total_items == 0:
            self.page_info_lbl.configure(text="0 matching items")
        else:
            start = self._page * PAGE_SIZE + 1
            end = min(total_items, (self._page + 1) * PAGE_SIZE)
            self.page_info_lbl.configure(text=f"Showing {start}–{end} of {total_items:,} item(s) • Page {self._page + 1} of {max_page + 1}")
        self.prev_btn.configure(state="normal" if self._page > 0 else "disabled")
        self.next_btn.configure(state="normal" if self._page < max_page else "disabled")
