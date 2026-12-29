"""Safe folder organizer with read-only preview, non-overwrite moves, and undo records."""

from __future__ import annotations

from datetime import datetime
import os
import shutil
import uuid
from pathlib import Path

from clearspace.config import (
    ORGANIZER_SKIP_EXTENSIONS,
    ORGANIZER_SKIP_NAMES,
    categorize_extension,
)
from clearspace.db import ClearSpaceDB
from clearspace.models import OrganizeAction
from clearspace.safety import (
    is_protected_path,
    is_symlink_or_junction,
    normalize_path_key,
    unique_destination_path,
)


class FolderOrganizer:
    """Categorize top-level files in a folder into the 7 standard ClearSpace subfolders."""

    def preview_organization(
        self,
        target_folder: Path,
        by_date: bool = False,
        extra_ignore_exts: set[str] | None = None,
    ) -> list[OrganizeAction]:
        target = Path(target_folder)
        if not target.exists() or not target.is_dir():
            raise FileNotFoundError(f"Folder does not exist: {target}")
        if is_symlink_or_junction(target):
            raise ValueError("Cannot organize a symbolic link or junction folder.")
        if is_protected_path(target):
            raise ValueError(f"Refusing to organize protected system folder: {target}")

        skip_exts = set(ORGANIZER_SKIP_EXTENSIONS)
        if extra_ignore_exts:
            skip_exts.update(e.lower() for e in extra_ignore_exts if e)

        actions: list[OrganizeAction] = []
        reserved_destinations: set[str] = set()

        try:
            entries = sorted(os.scandir(target), key=lambda e: e.name.lower())
        except OSError as exc:
            raise PermissionError(f"Cannot read folder {target}: {exc}") from exc

        for entry in entries:
            try:
                src = Path(entry.path)
                if is_symlink_or_junction(src):
                    continue
                if not entry.is_file(follow_symlinks=False):
                    continue

                lower_name = entry.name.lower()
                if lower_name in ORGANIZER_SKIP_NAMES:
                    continue
                if src.suffix.lower() in skip_exts:
                    continue

                st = entry.stat(follow_symlinks=False)
                category = categorize_extension(src.suffix.lower())
                if by_date:
                    ym = datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m")
                    intended_dest = target / category / ym / entry.name
                else:
                    intended_dest = target / category / entry.name
                safe_dest = unique_destination_path(intended_dest, reserved=reserved_destinations)
                reserved_destinations.add(normalize_path_key(safe_dest))

                will_rename = normalize_path_key(safe_dest) != normalize_path_key(intended_dest)
                actions.append(
                    OrganizeAction(
                        source_path=src,
                        destination_path=safe_dest,
                        category=category,
                        size=int(st.st_size),
                        will_rename=will_rename,
                        selected=True,
                    )
                )
            except (PermissionError, OSError):
                continue

        return actions

    def execute_organization(
        self,
        actions: list[OrganizeAction],
        db: ClearSpaceDB,
    ) -> tuple[int, list[str]]:
        selected = [a for a in actions if a.selected]
        if not selected:
            return 0, []

        batch_id = f"org-{uuid.uuid4().hex[:10]}"
        moved_count = 0
        moved_bytes = 0
        errors: list[str] = []
        reserved: set[str] = set()

        for action in selected:
            src = action.source_path
            if is_protected_path(src) or is_symlink_or_junction(src):
                errors.append(f"Skipped protected or linked file: {src}")
                continue
            if not src.exists() or not src.is_file():
                errors.append(f"File no longer exists: {src}")
                continue

            try:
                dest_dir = action.destination_path.parent
                dest_dir.mkdir(parents=True, exist_ok=True)
                # Re-check collision immediately before moving (never overwrite)
                safe_dest = unique_destination_path(action.destination_path, reserved=reserved)
                reserved.add(normalize_path_key(safe_dest))

                shutil.move(str(src), str(safe_dest))
                moved_count += 1
                moved_bytes += action.size

                db.add_quarantine_item(
                    batch_id=batch_id,
                    operation_type="organize",
                    original_path=src,
                    current_path=safe_dest,
                    file_size=action.size,
                    sha256="",
                    status="organized",
                    notes=f"Moved into {action.category} folder",
                )
            except OSError as exc:
                errors.append(f"Failed to move {src.name}: {exc}")

        if moved_count > 0:
            db.log_activity(
                action_type="Organize Folder",
                summary=f"Organized {moved_count} file(s) into category folders",
                file_count=moved_count,
                bytes_affected=moved_bytes,
                status="completed" if not errors else "partial",
                details={"batch_id": batch_id, "errors": errors[:10]},
            )

        return moved_count, errors
