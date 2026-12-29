"""Folder Organizer view: categorize Downloads/Desktop/Documents with read-only preview and undo."""

from __future__ import annotations

from collections import Counter
from pathlib import Path
from tkinter import filedialog, messagebox

import customtkinter as ctk

from clearspace.config import CATEGORIES, format_bytes
from clearspace.models import OrganizeAction
from clearspace.organizer import FolderOrganizer
from clearspace.ui.theme import CATEGORY_COLORS, COLORS, RADIUS_BUTTON, font
from clearspace.ui.widgets import Badge, Card, ConfirmActionDialog


class OrganizerView(ctk.CTkFrame):
    def __init__(self, master, app):
        super().__init__(master, fg_color="transparent")
        self.app = app
        self._organizer = FolderOrganizer()
        self._actions: list[OrganizeAction] = []
        self._current_target: Path | None = None
        self._custom_dir: Path | None = None

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(3, weight=1)

        # Header
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 12))
        header.grid_columnconfigure(0, weight=1)

        title_box = ctk.CTkFrame(header, fg_color="transparent")
        title_box.grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            title_box, text="Folder Organizer", font=font(28, "bold"),
            text_color=COLORS["text_primary"], anchor="w",
        ).pack(anchor="w")
        ctk.CTkLabel(
            title_box,
            text="Sort messy top-level files into clean category folders. Preview every move first — existing files are never overwritten.",
            font=font(12, "normal"), text_color=COLORS["text_secondary"], anchor="w",
        ).pack(anchor="w", pady=(2, 0))

        # Target selector card
        ctrl_card = Card(self)
        ctrl_card.grid(row=1, column=0, sticky="ew", padx=28, pady=(0, 12))
        ctrl_card.grid_columnconfigure(1, weight=1)

        self.target_seg = ctk.CTkSegmentedButton(
            ctrl_card,
            values=["Downloads", "Desktop", "Documents", "Custom…"],
            selected_color=COLORS["accent"],
            selected_hover_color=COLORS["accent_hover"],
            font=font(12, "bold"),
            command=self._on_target_change,
        )
        self.target_seg.set("Downloads")
        self.target_seg.grid(row=0, column=0, padx=16, pady=12, sticky="w")

        self.target_path_lbl = ctk.CTkLabel(
            ctrl_card, text="", font=font(11, "normal"),
            text_color=COLORS["text_muted"], anchor="w",
        )
        self.target_path_lbl.grid(row=0, column=1, sticky="w", padx=8)

        self.preview_btn = ctk.CTkButton(
            ctrl_card, text="Generate Preview", width=150, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["accent"],
            hover_color=COLORS["accent_hover"], text_color="#FFFFFF",
            font=font(13, "bold"), command=self.generate_preview,
        )
        self.preview_btn.grid(row=0, column=2, padx=16, pady=12, sticky="e")

        # Category pills bar
        self.pills_frame = ctk.CTkFrame(self, fg_color="transparent")
        self.pills_frame.grid(row=2, column=0, sticky="ew", padx=28, pady=(0, 10))

        # Scrollable preview list
        preview_card = Card(self)
        preview_card.grid(row=3, column=0, sticky="nsew", padx=28, pady=(0, 12))
        preview_card.grid_columnconfigure(0, weight=1)
        preview_card.grid_rowconfigure(0, weight=1)

        self.preview_scroll = ctk.CTkScrollableFrame(preview_card, fg_color="transparent")
        self.preview_scroll.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)
        self.preview_scroll.grid_columnconfigure(0, weight=1)

        # Action footer
        footer = Card(self)
        footer.grid(row=4, column=0, sticky="ew", padx=28, pady=(0, 18))
        footer.grid_columnconfigure(0, weight=1)

        self.status_lbl = ctk.CTkLabel(
            footer, text="Select a folder and click 'Generate Preview'.",
            font=font(13, "bold"), text_color=COLORS["text_primary"], anchor="w",
        )
        self.status_lbl.grid(row=0, column=0, sticky="w", padx=18, pady=12)

        self.cancel_btn = ctk.CTkButton(
            footer, text="Cancel Preview", width=130, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["bg_card_alt"],
            hover_color=COLORS["bg_hover"], text_color=COLORS["text_primary"],
            border_width=1, border_color=COLORS["border_strong"], font=font(12, "normal"),
            command=self.clear_preview, state="disabled",
        )
        self.cancel_btn.grid(row=0, column=1, padx=(0, 10), pady=10)

        self.approve_btn = ctk.CTkButton(
            footer, text="Approve & Organize Selected", width=220, height=34,
            corner_radius=RADIUS_BUTTON, fg_color=COLORS["success"],
            hover_color="#127040", text_color="#FFFFFF",
            font=font(12, "bold"), command=self._review_execute, state="disabled",
        )
        self.approve_btn.grid(row=0, column=2, padx=(0, 16), pady=10)

        self.refresh()

    def _resolve_target_folder(self) -> Path | None:
        choice = self.target_seg.get()
        if choice == "Custom…":
            return self._custom_dir
        if self.app.demo_mode and self.app.demo_paths:
            return self.app.demo_paths.get(choice)
        return Path.home() / choice

    def _on_target_change(self, value: str) -> None:
        if value == "Custom…":
            chosen = filedialog.askdirectory(title="Select folder to organize")
            if chosen:
                self._custom_dir = Path(chosen)
            else:
                self.target_seg.set("Downloads")
        self.clear_preview()
        self.refresh()

    def generate_preview(self) -> None:
        target = self._resolve_target_folder()
        if target is None or not target.exists():
            messagebox.showwarning("Folder Not Found", "Please select an existing folder to organize.", parent=self.winfo_toplevel())
            return

        try:
            self._actions = self._organizer.preview_organization(target)
            self._current_target = target
        except (FileNotFoundError, PermissionError, ValueError) as exc:
            messagebox.showerror("Cannot Preview Folder", str(exc), parent=self.winfo_toplevel())
            return

        self._render_preview()

    def clear_preview(self) -> None:
        self._actions = []
        self._current_target = None
        self._render_preview()

    def _review_execute(self) -> None:
        selected = [a for a in self._actions if a.selected]
        if not selected:
            return
        total_bytes = sum(a.size for a in selected)
        items = [
            (
                f"{a.source_path.name}  →  {a.category}\\{a.destination_path.name}"
                + ("  (auto-renamed)" if a.will_rename else ""),
                format_bytes(a.size),
            )
            for a in selected
        ]
        ConfirmActionDialog(
            self.winfo_toplevel(),
            title="Confirm Folder Organization",
            description=f"Move {len(selected)} file(s) ({format_bytes(total_bytes)}) inside {self._current_target}?",
            items=items,
            confirm_label="Approve & Move Files",
            safety_note="Every move is recorded in Recovery & Activity so you can restore files back to their original location. Existing files are never overwritten.",
            destructive=False,
            on_confirm=self._execute_now,
        )

    def _execute_now(self) -> None:
        moved, errors = self._organizer.execute_organization(self._actions, self.app.db)
        msg = f"Successfully organized {moved} file(s)."
        if errors:
            msg += f"\n\n{len(errors)} item(s) could not be moved:\n" + "\n".join(errors[:5])
        messagebox.showinfo("Organization Complete", msg, parent=self.winfo_toplevel())
        self.clear_preview()
        self.app.on_files_changed()

    def _update_footer(self) -> None:
        selected = [a for a in self._actions if a.selected]
        if not self._actions:
            self.status_lbl.configure(text="Select a folder and click 'Generate Preview'.")
            self.cancel_btn.configure(state="disabled")
            self.approve_btn.configure(state="disabled")
        else:
            total = sum(a.size for a in selected)
            renames = sum(1 for a in selected if a.will_rename)
            extra = f" • {renames} auto-rename(s)" if renames else ""
            self.status_lbl.configure(text=f"{len(selected)} of {len(self._actions)} file(s) approved • {format_bytes(total)}{extra}")
            self.cancel_btn.configure(state="normal")
            self.approve_btn.configure(state="normal" if selected else "disabled")

    def refresh(self) -> None:
        target = self._resolve_target_folder()
        self.target_path_lbl.configure(text=str(target) if target else "—")
        if self._actions and self._current_target != target:
            self.clear_preview()
        else:
            self._render_preview()

    def _render_preview(self) -> None:
        for w in self.pills_frame.winfo_children():
            w.destroy()
        for w in self.preview_scroll.winfo_children():
            w.destroy()

        if not self._actions:
            msg = (
                "No loose top-level files found to organize in this folder."
                if self._current_target is not None
                else "Click 'Generate Preview' to inspect how files would be grouped into:\nDocuments, Images, Videos, Audio, Archives, Installers, and Other."
            )
            ctk.CTkLabel(
                self.preview_scroll, text=msg, font=font(13, "normal"),
                text_color=COLORS["text_muted"], justify="center",
            ).grid(row=0, column=0, pady=48)
            self._update_footer()
            return

        counts = Counter(a.category for a in self._actions)
        for cat in CATEGORIES:
            if counts.get(cat, 0) > 0:
                Badge(
                    self.pills_frame,
                    text=f"{cat}: {counts[cat]}",
                    fg_color=COLORS["bg_card"],
                    text_color=CATEGORY_COLORS.get(cat, COLORS["accent"]),
                ).pack(side="left", padx=(0, 6))

        for idx, action in enumerate(self._actions):
            row = ctk.CTkFrame(self.preview_scroll, fg_color=COLORS["bg_card_alt"], corner_radius=8)
            row.grid(row=idx, column=0, sticky="ew", pady=2, padx=2)
            row.grid_columnconfigure(1, weight=1)

            var = ctk.BooleanVar(value=action.selected)
            ctk.CTkCheckBox(
                row, text="", variable=var, width=24, checkbox_width=18, checkbox_height=18,
                corner_radius=4, fg_color=COLORS["accent"], hover_color=COLORS["accent_hover"],
                command=lambda a=action, v=var: (setattr(a, "selected", bool(v.get())), self._update_footer()),
            ).grid(row=0, column=0, padx=(10, 6), pady=8)

            info = ctk.CTkFrame(row, fg_color="transparent")
            info.grid(row=0, column=1, sticky="w", pady=6)
            ctk.CTkLabel(
                info, text=action.source_path.name, font=font(12, "bold"),
                text_color=COLORS["text_primary"], anchor="w",
            ).pack(anchor="w")
            dest_label = f"→ {action.category}\\{action.destination_path.name}"
            if action.will_rename:
                dest_label += "   (name exists — renamed to avoid overwrite)"
            ctk.CTkLabel(
                info, text=dest_label, font=font(10, "normal"),
                text_color=COLORS["warning"] if action.will_rename else COLORS["text_muted"],
                anchor="w",
            ).pack(anchor="w")

            Badge(
                row, text=action.category,
                fg_color=COLORS["bg_card"],
                text_color=CATEGORY_COLORS.get(action.category, COLORS["accent"]),
            ).grid(row=0, column=2, padx=8)

            ctk.CTkLabel(
                row, text=format_bytes(action.size), font=font(12, "bold"),
                text_color=COLORS["text_primary"], width=86, anchor="e",
            ).grid(row=0, column=3, padx=(4, 12))

        self._update_footer()
