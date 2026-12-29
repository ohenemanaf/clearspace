"""Reusable Fluent/Apple-inspired UI widgets and safety dialogs for ClearSpace."""

from __future__ import annotations

import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

import customtkinter as ctk
from PIL import Image

from clearspace.config import format_bytes, format_timestamp
from clearspace.duplicates import compute_sha256
from clearspace.ui.theme import COLORS, RADIUS_BADGE, RADIUS_BUTTON, RADIUS_CARD, font


def reveal_in_explorer(path: Path | str) -> None:
    """Open Windows Explorer with the given file or folder selected."""
    p = Path(path)
    try:
        if sys.platform == "win32":
            if p.exists():
                subprocess.Popen(["explorer", f"/select,{p}"])
            elif p.parent.exists():
                subprocess.Popen(["explorer", str(p.parent)])
    except OSError:
        pass


class Card(ctk.CTkFrame):
    """Minimal rounded card with subtle border."""

    def __init__(self, master, fg_color=None, border_color=None, **kwargs):
        super().__init__(
            master,
            corner_radius=kwargs.pop("corner_radius", RADIUS_CARD),
            fg_color=fg_color or COLORS["bg_card"],
            border_width=kwargs.pop("border_width", 1),
            border_color=border_color or COLORS["border"],
            **kwargs,
        )


class Badge(ctk.CTkLabel):
    """Compact pill badge for status or category tags."""

    def __init__(
        self,
        master,
        text: str,
        fg_color=None,
        text_color=None,
        **kwargs,
    ):
        super().__init__(
            master,
            text=f"  {text}  ",
            font=font(11, "bold"),
            fg_color=fg_color or COLORS["accent_soft"],
            text_color=text_color or COLORS["accent"],
            corner_radius=RADIUS_BADGE,
            height=22,
            **kwargs,
        )


class MetricCard(Card):
    """Dashboard KPI metric card."""

    def __init__(
        self,
        master,
        title: str,
        value: str = "—",
        caption: str = "",
        accent_color=None,
        **kwargs,
    ):
        super().__init__(master, **kwargs)
        self.grid_columnconfigure(0, weight=1)

        top = ctk.CTkFrame(self, fg_color="transparent")
        top.grid(row=0, column=0, sticky="ew", padx=16, pady=(14, 4))
        top.grid_columnconfigure(1, weight=1)

        dot = ctk.CTkFrame(
            top,
            width=8,
            height=8,
            corner_radius=4,
            fg_color=accent_color or COLORS["accent"],
        )
        dot.grid(row=0, column=0, padx=(0, 8), sticky="w")

        self.title_label = ctk.CTkLabel(
            top,
            text=title,
            font=font(12, "normal"),
            text_color=COLORS["text_secondary"],
            anchor="w",
        )
        self.title_label.grid(row=0, column=1, sticky="w")

        self.value_label = ctk.CTkLabel(
            self,
            text=value,
            font=font(24, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        )
        self.value_label.grid(row=1, column=0, sticky="w", padx=16, pady=(0, 2))

        self.caption_label = ctk.CTkLabel(
            self,
            text=caption,
            font=font(11, "normal"),
            text_color=COLORS["text_muted"],
            anchor="w",
        )
        self.caption_label.grid(row=2, column=0, sticky="w", padx=16, pady=(0, 14))

    def set_value(self, value: str, caption: str | None = None) -> None:
        self.value_label.configure(text=value)
        if caption is not None:
            self.caption_label.configure(text=caption)


class ProgressBanner(Card):
    """Non-blocking progress bar with live status and working Cancel button."""

    def __init__(self, master, on_cancel: Callable[[], None] | None = None, **kwargs):
        super().__init__(master, fg_color=COLORS["accent_soft"], border_color=COLORS["accent"], **kwargs)
        self._on_cancel = on_cancel
        self._indeterminate_running = False
        self.grid_columnconfigure(0, weight=1)

        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=16, pady=(12, 6))
        header.grid_columnconfigure(0, weight=1)

        self.phase_label = ctk.CTkLabel(
            header,
            text="Scanning…",
            font=font(13, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        )
        self.phase_label.grid(row=0, column=0, sticky="w")

        self.cancel_btn = ctk.CTkButton(
            header,
            text="Cancel",
            width=84,
            height=28,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"],
            hover_color=COLORS["danger_soft"],
            text_color=COLORS["danger"],
            border_width=1,
            border_color=COLORS["border_strong"],
            font=font(12, "bold"),
            command=self._handle_cancel,
        )
        self.cancel_btn.grid(row=0, column=1, sticky="e", padx=(12, 0))

        self.bar = ctk.CTkProgressBar(
            self,
            height=8,
            corner_radius=4,
            fg_color=COLORS["progress_track"],
            progress_color=COLORS["accent"],
        )
        self.bar.grid(row=1, column=0, sticky="ew", padx=16, pady=(0, 6))
        self.bar.set(0)

        self.detail_label = ctk.CTkLabel(
            self,
            text="",
            font=font(11, "normal"),
            text_color=COLORS["text_secondary"],
            anchor="w",
        )
        self.detail_label.grid(row=2, column=0, sticky="w", padx=16, pady=(0, 10))

    def _handle_cancel(self) -> None:
        self.cancel_btn.configure(state="disabled", text="Stopping…")
        if self._on_cancel:
            self._on_cancel()

    def set_on_cancel(self, cb: Callable[[], None]) -> None:
        self._on_cancel = cb

    def start(self, phase: str = "Starting…") -> None:
        self.cancel_btn.configure(state="normal", text="Cancel")
        self.phase_label.configure(text=phase)
        self.detail_label.configure(text="Preparing read-only scan…")
        self.bar.configure(mode="indeterminate")
        self.bar.start()
        self._indeterminate_running = True

    def update_status(self, phase: str, detail: str, progress: float | None = None) -> None:
        self.phase_label.configure(text=phase)
        self.detail_label.configure(text=detail)
        if progress is not None:
            if self._indeterminate_running:
                self.bar.stop()
                self.bar.configure(mode="determinate")
                self._indeterminate_running = False
            self.bar.set(max(0.0, min(1.0, progress)))
        else:
            if not self._indeterminate_running:
                self.bar.configure(mode="indeterminate")
                self.bar.start()
                self._indeterminate_running = True

    def stop(self) -> None:
        if self._indeterminate_running:
            self.bar.stop()
            self._indeterminate_running = False
        self.bar.configure(mode="determinate")
        self.bar.set(0)


class ConfirmActionDialog(ctk.CTkToplevel):
    """Modal review dialog showing every exact affected file before any write/delete action."""

    def __init__(
        self,
        master,
        title: str,
        description: str,
        items: list[tuple[str, str]],  # [(display_path, size_or_detail), ...]
        confirm_label: str = "Confirm",
        safety_note: str = "",
        destructive: bool = False,
        on_confirm: Callable[[], None] | None = None,
    ):
        super().__init__(master)
        self.title(title)
        self.geometry("720x520")
        self.minsize(560, 380)
        self.configure(fg_color=COLORS["bg_window"])
        self.transient(master)
        self.grab_set()
        self._on_confirm = on_confirm
        self.confirmed = False

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(2, weight=1)

        # Header
        ctk.CTkLabel(
            self,
            text=title,
            font=font(20, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
        ).grid(row=0, column=0, sticky="ew", padx=24, pady=(20, 4))

        ctk.CTkLabel(
            self,
            text=description,
            font=font(13, "normal"),
            text_color=COLORS["text_secondary"],
            anchor="w",
            wraplength=660,
            justify="left",
        ).grid(row=1, column=0, sticky="ew", padx=24, pady=(0, 12))

        # Exact files list
        list_card = Card(self)
        list_card.grid(row=2, column=0, sticky="nsew", padx=24, pady=(0, 12))
        list_card.grid_columnconfigure(0, weight=1)
        list_card.grid_rowconfigure(0, weight=1)

        scroll = ctk.CTkScrollableFrame(list_card, fg_color="transparent")
        scroll.grid(row=0, column=0, sticky="nsew", padx=8, pady=8)
        scroll.grid_columnconfigure(0, weight=1)

        display_limit = 200
        for idx, (path_text, detail_text) in enumerate(items[:display_limit]):
            row = ctk.CTkFrame(scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
            row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
            row.grid_columnconfigure(0, weight=1)
            ctk.CTkLabel(
                row,
                text=path_text,
                font=font(11, "normal"),
                text_color=COLORS["text_primary"],
                anchor="w",
                wraplength=500,
                justify="left",
            ).grid(row=0, column=0, sticky="w", padx=10, pady=6)
            ctk.CTkLabel(
                row,
                text=detail_text,
                font=font(11, "bold"),
                text_color=COLORS["text_secondary"],
                anchor="e",
            ).grid(row=0, column=1, sticky="e", padx=10, pady=6)

        if len(items) > display_limit:
            ctk.CTkLabel(
                scroll,
                text=f"… and {len(items) - display_limit} more file(s) included in this approved operation.",
                font=font(11, "normal"),
                text_color=COLORS["text_muted"],
            ).grid(row=display_limit, column=0, pady=8)

        # Safety notice
        if safety_note:
            note_frame = ctk.CTkFrame(
                self,
                fg_color=COLORS["danger_soft"] if destructive else COLORS["accent_soft"],
                corner_radius=8,
            )
            note_frame.grid(row=3, column=0, sticky="ew", padx=24, pady=(0, 14))
            ctk.CTkLabel(
                note_frame,
                text=safety_note,
                font=font(12, "normal"),
                text_color=COLORS["danger"] if destructive else COLORS["text_primary"],
                wraplength=650,
                justify="left",
                anchor="w",
            ).pack(fill="x", padx=14, pady=10)

        # Buttons
        btn_row = ctk.CTkFrame(self, fg_color="transparent")
        btn_row.grid(row=4, column=0, sticky="ew", padx=24, pady=(0, 20))
        btn_row.grid_columnconfigure(0, weight=1)

        ctk.CTkButton(
            btn_row,
            text="Cancel",
            width=110,
            height=36,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"],
            hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_primary"],
            border_width=1,
            border_color=COLORS["border_strong"],
            font=font(13, "normal"),
            command=self.destroy,
        ).grid(row=0, column=1, padx=(0, 10))

        ctk.CTkButton(
            btn_row,
            text=confirm_label,
            width=190,
            height=36,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["danger"] if destructive else COLORS["accent"],
            hover_color=COLORS["danger_hover"] if destructive else COLORS["accent_hover"],
            text_color="#FFFFFF",
            font=font(13, "bold"),
            command=self._confirm,
        ).grid(row=0, column=2)

    def _confirm(self) -> None:
        self.confirmed = True
        cb = self._on_confirm
        self.destroy()
        if cb:
            cb()


class FilePreviewDialog(ctk.CTkToplevel):
    """Lightweight metadata + image/text preview dialog."""

    def __init__(self, master, file_path: Path):
        super().__init__(master)
        self.file_path = Path(file_path)
        self.title(f"Preview — {self.file_path.name}")
        self.geometry("620x520")
        self.minsize(480, 380)
        self.configure(fg_color=COLORS["bg_window"])
        self.transient(master)
        self.grab_set()
        self._preview_img = None  # keep reference alive

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(2, weight=1)

        ctk.CTkLabel(
            self,
            text=self.file_path.name,
            font=font(18, "bold"),
            text_color=COLORS["text_primary"],
            anchor="w",
            wraplength=560,
        ).grid(row=0, column=0, sticky="ew", padx=22, pady=(18, 6))

        meta = Card(self)
        meta.grid(row=1, column=0, sticky="ew", padx=22, pady=(0, 12))
        meta.grid_columnconfigure(1, weight=1)

        try:
            st = self.file_path.stat()
            size_str = format_bytes(st.st_size)
            mod_str = format_timestamp(st.st_mtime)
            digest = compute_sha256(self.file_path) if st.st_size <= 150 * 1024 * 1024 else None
            hash_str = f"{digest[:24]}…" if digest else "Skipped (file > 150 MB)"
        except OSError:
            size_str = mod_str = hash_str = "Unavailable"

        rows = [
            ("Location", str(self.file_path.parent)),
            ("Size", size_str),
            ("Modified", mod_str),
            ("SHA-256", hash_str),
        ]
        for i, (k, v) in enumerate(rows):
            ctk.CTkLabel(meta, text=k, font=font(11, "bold"), text_color=COLORS["text_secondary"], anchor="w").grid(
                row=i, column=0, sticky="nw", padx=(14, 12), pady=4
            )
            ctk.CTkLabel(
                meta,
                text=v,
                font=font(11, "normal"),
                text_color=COLORS["text_primary"],
                anchor="w",
                wraplength=450,
                justify="left",
            ).grid(row=i, column=1, sticky="w", padx=(0, 14), pady=4)

        preview_card = Card(self)
        preview_card.grid(row=2, column=0, sticky="nsew", padx=22, pady=(0, 12))
        preview_card.grid_columnconfigure(0, weight=1)
        preview_card.grid_rowconfigure(0, weight=1)

        ext = self.file_path.suffix.lower()
        rendered = False
        if ext in {".png", ".jpg", ".jpeg", ".bmp", ".gif", ".webp"} and self.file_path.exists():
            try:
                with Image.open(self.file_path) as im:
                    im = im.convert("RGB")
                    im.thumbnail((520, 250))
                    w, h = im.size
                    self._preview_img = ctk.CTkImage(light_image=im, dark_image=im, size=(w, h))
                ctk.CTkLabel(preview_card, text="", image=self._preview_img).grid(row=0, column=0, padx=12, pady=12)
                rendered = True
            except Exception:
                rendered = False

        if not rendered and ext in {".txt", ".md", ".csv", ".json", ".log", ".xml", ".yaml", ".yml", ".py"} and self.file_path.exists():
            try:
                snippet = self.file_path.read_text(encoding="utf-8", errors="replace")[:4000]
                box = ctk.CTkTextbox(preview_card, font=font(12, "normal"), fg_color="transparent", text_color=COLORS["text_primary"])
                box.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)
                box.insert("1.0", snippet)
                box.configure(state="disabled")
                rendered = True
            except OSError:
                rendered = False

        if not rendered:
            ctk.CTkLabel(
                preview_card,
                text="Visual preview is available for common images and text files.\nUse 'Reveal in Explorer' to open this file safely.",
                font=font(12, "normal"),
                text_color=COLORS["text_muted"],
                justify="center",
            ).grid(row=0, column=0, padx=20, pady=20)

        footer = ctk.CTkFrame(self, fg_color="transparent")
        footer.grid(row=3, column=0, sticky="ew", padx=22, pady=(0, 18))
        footer.grid_columnconfigure(0, weight=1)

        ctk.CTkButton(
            footer,
            text="Reveal in Explorer",
            width=150,
            height=34,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"],
            text_color="#FFFFFF",
            font=font(12, "bold"),
            command=lambda: reveal_in_explorer(self.file_path),
        ).grid(row=0, column=1, padx=(0, 10))

        ctk.CTkButton(
            footer,
            text="Close",
            width=90,
            height=34,
            corner_radius=RADIUS_BUTTON,
            fg_color=COLORS["bg_card"],
            hover_color=COLORS["bg_hover"],
            text_color=COLORS["text_primary"],
            border_width=1,
            border_color=COLORS["border_strong"],
            font=font(12, "normal"),
            command=self.destroy,
        ).grid(row=0, column=2)
