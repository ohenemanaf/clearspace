"""Space recovery analysis, quarantine moves, Windows Recycle Bin deletion, and restoration."""

from __future__ import annotations

import os
import shutil
import tempfile
import threading
import time
import uuid
from collections.abc import Callable
from pathlib import Path

from send2trash import send2trash

from clearspace.config import (
    INSTALLER_CANDIDATE_EXTENSIONS,
    IS_MACOS,
    LEFTOVER_EXTENSIONS,
    OLD_DOWNLOAD_BYTES_DEFAULT,
    OLD_DOWNLOAD_BYTES_DEMO,
    OLD_DOWNLOAD_DAYS,
    TEMP_AGE_DAYS,
    TRASH_NAME,
)
from clearspace.db import ClearSpaceDB
from clearspace.duplicates import compute_sha256
from clearspace.models import (
    CacheCandidate,
    CleanupCandidate,
    DuplicateGroup,
    QuarantineRecord,
    ScanProgress,
    ScanResult,
)
from clearspace.safety import (
    calculate_recoverable_bytes,
    is_protected_path,
    is_symlink_or_junction,
    is_system_or_personal_protected_for_auto_cleanup,
    normalize_path_key,
    unique_destination_path,
)


def _is_inside_dir(path: Path, base: Path | None) -> bool:
    if base is None:
        return False
    p_norm = normalize_path_key(path)
    b_norm = normalize_path_key(base).rstrip("\\/")
    return p_norm == b_norm or p_norm.startswith(b_norm + os.sep)


class SpaceRecoveryEngine:
    """Identifies safe cleanup candidates and handles quarantine/Recycle Bin/restore operations."""

    def scan_candidates(
        self,
        scan_result: ScanResult | None,
        duplicate_groups: list[DuplicateGroup],
        temp_dir: Path | None = None,
        downloads_dir: Path | None = None,
        demo_mode: bool = False,
        cancel_event: threading.Event | None = None,
        progress_cb: Callable[[ScanProgress], None] | None = None,
        old_download_days: int = OLD_DOWNLOAD_DAYS,
    ) -> tuple[list[CleanupCandidate], int]:
        now = time.time()
        candidates_map: dict[str, CleanupCandidate] = {}

        def _add_candidate(
            path: Path,
            size: int,
            mtime: float,
            reason_category: str,
            reason_detail: str,
        ) -> None:
            key = normalize_path_key(path)
            existing = candidates_map.get(key)
            if existing is None:
                candidates_map[key] = CleanupCandidate(
                    path=path,
                    name=path.name,
                    size=max(0, int(size)),
                    mtime=float(mtime),
                    reason_category=reason_category,
                    reason_detail=reason_detail,
                    selected=False,
                )
            else:
                # Keep primary reason; append secondary reason without double-counting
                if reason_category not in existing.reason_detail and reason_category != existing.reason_category:
                    existing.reason_detail = f"{existing.reason_detail} • Also: {reason_category}"

        if progress_cb:
            progress_cb(ScanProgress(phase="Checking duplicate copies", progress=0.2))

        # 1. Non-original duplicate copies (NEVER originals)
        for group in duplicate_groups:
            if cancel_event is not None and cancel_event.is_set():
                return [], 0
            for df in group.files:
                if df.is_original:
                    continue
                if is_protected_path(df.path) or is_symlink_or_junction(df.path):
                    continue
                if not df.path.exists():
                    continue
                _add_candidate(
                    path=df.path,
                    size=df.size,
                    mtime=df.mtime,
                    reason_category="Duplicate Copies",
                    reason_detail=f"Exact SHA-256 copy ({group.sha256[:10]}…)",
                )

        if progress_cb:
            progress_cb(ScanProgress(phase="Scanning temporary files", progress=0.5))

        # 2. Temporary files (Temp directory)
        effective_temp = temp_dir
        if effective_temp is None and not demo_mode:
            env_temp = os.environ.get("LOCALAPPDATA")
            if env_temp:
                candidate_temp = Path(env_temp) / "Temp"
                if candidate_temp.exists() and candidate_temp.is_dir():
                    effective_temp = candidate_temp
            else:
                sys_tmp = Path(tempfile.gettempdir())
                if sys_tmp.exists() and sys_tmp.is_dir():
                    effective_temp = sys_tmp

        temp_min_age_sec = 0 if demo_mode else (TEMP_AGE_DAYS * 86400)
        if effective_temp is not None and effective_temp.exists() and not is_symlink_or_junction(effective_temp):
            stack = [effective_temp]
            while stack:
                if cancel_event is not None and cancel_event.is_set():
                    return [], 0
                cur = stack.pop()
                try:
                    with os.scandir(cur) as it:
                        for entry in it:
                            if cancel_event is not None and cancel_event.is_set():
                                return [], 0
                            try:
                                ep = Path(entry.path)
                                if is_symlink_or_junction(ep) or is_protected_path(ep):
                                    continue
                                if entry.is_dir(follow_symlinks=False):
                                    stack.append(ep)
                                elif entry.is_file(follow_symlinks=False):
                                    st = entry.stat(follow_symlinks=False)
                                    if st.st_size <= 0:
                                        continue
                                    age_sec = now - st.st_mtime
                                    if age_sec >= temp_min_age_sec:
                                        days = int(age_sec // 86400)
                                        detail = (
                                            "Temporary file in Temp folder"
                                            if days < 1
                                            else f"Temporary file ({days}d old)"
                                        )
                                        _add_candidate(
                                            path=ep,
                                            size=int(st.st_size),
                                            mtime=float(st.st_mtime),
                                            reason_category="Temporary Files",
                                            reason_detail=detail,
                                        )
                            except (PermissionError, OSError):
                                continue
                except (PermissionError, OSError):
                    continue

        if progress_cb:
            progress_cb(ScanProgress(phase="Checking Downloads & leftovers", progress=0.8))

        # 3. Old installers, large unused-looking downloads, and safe leftover files
        effective_downloads = downloads_dir
        if effective_downloads is None and not demo_mode:
            d = Path.home() / "Downloads"
            if d.exists() and d.is_dir():
                effective_downloads = d

        large_dl_threshold = OLD_DOWNLOAD_BYTES_DEMO if demo_mode else OLD_DOWNLOAD_BYTES_DEFAULT
        old_dl_sec = max(1, int(old_download_days)) * 86400

        files_to_check = scan_result.files if scan_result is not None else []
        for fe in files_to_check:
            if cancel_event is not None and cancel_event.is_set():
                return [], 0
            if is_system_or_personal_protected_for_auto_cleanup(fe.path):
                continue
            if not fe.path.exists():
                continue

            ext_lower = fe.path.suffix.lower()
            age_days = max(0, int((now - fe.mtime) // 86400))
            in_downloads = _is_inside_dir(fe.path, effective_downloads)

            if in_downloads and ext_lower in INSTALLER_CANDIDATE_EXTENSIONS:
                _add_candidate(
                    path=fe.path,
                    size=fe.size,
                    mtime=fe.mtime,
                    reason_category="Old Installers",
                    reason_detail=f"Installer package in Downloads ({age_days}d old)",
                )
            elif in_downloads and fe.size >= large_dl_threshold and (now - fe.mtime) >= old_dl_sec:
                _add_candidate(
                    path=fe.path,
                    size=fe.size,
                    mtime=fe.mtime,
                    reason_category="Large Unused Downloads",
                    reason_detail=f"Large file in Downloads not modified for {age_days}d",
                )
            elif ext_lower in LEFTOVER_EXTENSIONS:
                _add_candidate(
                    path=fe.path,
                    size=fe.size,
                    mtime=fe.mtime,
                    reason_category="Safe Leftovers",
                    reason_detail=f"Leftover {ext_lower} file ({age_days}d old)",
                )

        candidates = sorted(candidates_map.values(), key=lambda c: c.size, reverse=True)
        total_recoverable = calculate_recoverable_bytes((c.path, c.size) for c in candidates)

        if progress_cb:
            progress_cb(ScanProgress(phase="Analysis complete", progress=1.0))

        return candidates, total_recoverable

    def quarantine_files(
        self,
        paths: list[Path],
        db: ClearSpaceDB,
        quarantine_root: Path,
        reason: str = "User-approved quarantine",
    ) -> tuple[int, int, list[str]]:
        quarantine_root = Path(quarantine_root)
        quarantine_root.mkdir(parents=True, exist_ok=True)
        batch_id = f"q-{uuid.uuid4().hex[:10]}"
        batch_dir = quarantine_root / batch_id
        batch_dir.mkdir(parents=True, exist_ok=True)

        moved_count = 0
        moved_bytes = 0
        errors: list[str] = []
        reserved: set[str] = set()
        seen: set[str] = set()

        for raw_path in paths:
            p = Path(raw_path)
            key = normalize_path_key(p)
            if key in seen:
                continue
            seen.add(key)

            if is_protected_path(p) or is_symlink_or_junction(p):
                errors.append(f"Blocked protected or linked path: {p}")
                continue
            if not p.exists() or not p.is_file():
                errors.append(f"File not found: {p}")
                continue

            try:
                size = int(p.stat().st_size)
                sha256 = compute_sha256(p) or ""
                safe_dest = unique_destination_path(batch_dir / p.name, reserved=reserved)
                reserved.add(normalize_path_key(safe_dest))

                shutil.move(str(p), str(safe_dest))
                db.add_quarantine_item(
                    batch_id=batch_id,
                    operation_type="quarantine",
                    original_path=p,
                    current_path=safe_dest,
                    file_size=size,
                    sha256=sha256,
                    status="quarantined",
                    notes=reason,
                )
                moved_count += 1
                moved_bytes += size
            except OSError as exc:
                errors.append(f"Failed to quarantine {p.name}: {exc}")

        if moved_count == 0:
            try:
                if batch_dir.exists() and not any(batch_dir.iterdir()):
                    batch_dir.rmdir()
            except OSError:
                pass
        else:
            db.log_activity(
                action_type="Quarantine Files",
                summary=f"Moved {moved_count} file(s) to quarantine ({reason})",
                file_count=moved_count,
                bytes_affected=moved_bytes,
                status="completed" if not errors else "partial",
                details={"batch_id": batch_id, "errors": errors[:10]},
            )

        return moved_count, moved_bytes, errors

    def send_files_to_recycle_bin(
        self,
        paths: list[Path],
        db: ClearSpaceDB,
        reason: str = "User-approved deletion",
    ) -> tuple[int, int, list[str]]:
        batch_id = f"rb-{uuid.uuid4().hex[:10]}"
        deleted_count = 0
        deleted_bytes = 0
        errors: list[str] = []
        seen: set[str] = set()

        for raw_path in paths:
            p = Path(raw_path)
            key = normalize_path_key(p)
            if key in seen:
                continue
            seen.add(key)

            if is_protected_path(p) or is_symlink_or_junction(p):
                errors.append(f"Blocked protected or linked path: {p}")
                continue
            if not p.exists() or not p.is_file():
                errors.append(f"File not found: {p}")
                continue

            try:
                size = int(p.stat().st_size)
                sha256 = compute_sha256(p) or ""
                send2trash(str(p))
                db.add_quarantine_item(
                    batch_id=batch_id,
                    operation_type="recycle_bin",
                    original_path=p,
                    current_path=TRASH_NAME,
                    file_size=size,
                    sha256=sha256,
                    status="recycled",
                    notes=f"{reason}. Restore from {TRASH_NAME} unless emptied.",
                )
                deleted_count += 1
                deleted_bytes += size
            except Exception as exc:
                errors.append(f"Failed to move {p.name} to {TRASH_NAME}: {exc}")

        if deleted_count > 0:
            db.log_activity(
                action_type=f"Send to {TRASH_NAME}",
                summary=f"Sent {deleted_count} file(s) to {TRASH_NAME} ({reason})",
                file_count=deleted_count,
                bytes_affected=deleted_bytes,
                status="completed" if not errors else "partial",
                details={"batch_id": batch_id, "errors": errors[:10]},
            )

        return deleted_count, deleted_bytes, errors

    def restore_item(self, record: QuarantineRecord, db: ClearSpaceDB) -> tuple[bool, str]:
        if record.status not in ("quarantined", "organized"):
            return False, "Only quarantined or organized items can be restored directly by ClearSpace."

        src = Path(record.current_path)
        if not src.exists():
            db.mark_quarantine_status(record.id, "missing", notes="File not found at stored path.")
            return False, f"Stored file no longer exists: {src}"

        orig = Path(record.original_path)
        if is_protected_path(orig):
            return False, f"Refusing to restore into protected path: {orig}"

        try:
            orig.parent.mkdir(parents=True, exist_ok=True)
            safe_dest = unique_destination_path(orig)
            shutil.move(str(src), str(safe_dest))

            renamed_note = (
                f"Restored to {safe_dest.name} (original name already existed)."
                if normalize_path_key(safe_dest) != normalize_path_key(orig)
                else f"Restored to original path: {safe_dest}"
            )
            db.mark_quarantine_status(record.id, "restored", notes=renamed_note)
            db.log_activity(
                action_type="Restore File",
                summary=f"Restored {orig.name}",
                file_count=1,
                bytes_affected=record.file_size,
                status="completed",
                details={"from": str(src), "to": str(safe_dest)},
            )
            return True, renamed_note
        except OSError as exc:
            return False, f"Restore failed: {exc}"

    def recycle_quarantined_item(self, record: QuarantineRecord, db: ClearSpaceDB) -> tuple[bool, str]:
        if record.status != "quarantined":
            return False, "Item is not currently in quarantine."

        src = Path(record.current_path)
        if not src.exists():
            db.mark_quarantine_status(record.id, "missing", notes="Quarantined file was not found.")
            return False, f"Quarantined file no longer exists: {src}"

        try:
            send2trash(str(src))
            db.mark_quarantine_status(
                record.id,
                "recycled",
                notes="Moved from Quarantine to Windows Recycle Bin. Recoverable from Recycle Bin unless emptied.",
            )
            db.log_activity(
                action_type="Recycle Quarantined File",
                summary=f"Sent quarantined file {Path(record.original_path).name} to Recycle Bin",
                file_count=1,
                bytes_affected=record.file_size,
                status="completed",
            )
            return True, "Sent to Windows Recycle Bin."
        except Exception as exc:
            return False, f"Failed to send to Recycle Bin: {exc}"

    def _measure_dir(self, path: Path, cancel_event: threading.Event | None = None, max_files: int = 80000) -> tuple[int, int]:
        """Measure total bytes & file count inside a cache dir without following links."""
        total_bytes = 0
        file_count = 0
        stack = [path]
        while stack:
            if cancel_event is not None and cancel_event.is_set():
                break
            cur = stack.pop()
            try:
                with os.scandir(cur) as it:
                    for entry in it:
                        if cancel_event is not None and cancel_event.is_set():
                            break
                        if file_count >= max_files:
                            return total_bytes, file_count
                        try:
                            ep = Path(entry.path)
                            if is_symlink_or_junction(ep):
                                continue
                            if entry.is_dir(follow_symlinks=False):
                                stack.append(ep)
                            elif entry.is_file(follow_symlinks=False):
                                total_bytes += int(entry.stat(follow_symlinks=False).st_size)
                                file_count += 1
                        except (PermissionError, OSError):
                            continue
            except (PermissionError, OSError):
                continue
        return total_bytes, file_count

    def scan_dev_caches(
        self,
        demo_mode: bool = False,
        demo_caches_dir: Path | None = None,
        cancel_event: threading.Event | None = None,
    ) -> list[CacheCandidate]:
        """Read-only measurement of well-known opt-in developer caches."""
        specs: list[tuple[str, str, Path, str]] = []
        if demo_mode and demo_caches_dir is not None:
            specs.append((
                "demo-npm",
                "npm Cache (Demo)",
                demo_caches_dir / "npm-cache",
                "Sample cached npm tarballs inside Demo Sandbox.",
            ))
        elif IS_MACOS:
            home = Path.home()
            specs = [
                ("npm", "npm Cache", home / ".npm", "Downloaded Node.js packages (re-downloaded automatically if needed)."),
                ("pnpm", "pnpm Store", home / "Library" / "pnpm" / "store", "Cached pnpm metadata and packages."),
                ("pip", "pip Cache", home / "Library" / "Caches" / "pip", "Cached Python wheel downloads."),
                ("gradle", "Gradle Caches", home / ".gradle" / "caches", "Cached Java/Android build dependencies."),
                ("playwright", "Playwright Browsers", home / "Library" / "Caches" / "ms-playwright", "Downloaded headless Chromium/Firefox binaries."),
                ("yarn", "Yarn Cache", home / "Library" / "Caches" / "Yarn", "Cached Yarn package archives."),
                ("brew", "Homebrew Cache", home / "Library" / "Caches" / "Homebrew", "Downloaded Homebrew formula bottles."),
            ]
        else:
            home = Path.home()
            local = Path(os.environ.get("LOCALAPPDATA", str(home / "AppData" / "Local")))
            specs = [
                ("npm", "npm Cache", local / "npm-cache", "Downloaded Node.js packages (re-downloaded automatically if needed)."),
                ("pnpm", "pnpm Cache", local / "pnpm-cache", "Cached pnpm metadata and packages."),
                ("pip", "pip Cache", local / "pip" / "cache", "Cached Python wheel downloads."),
                ("gradle", "Gradle Caches", home / ".gradle" / "caches", "Cached Java/Android build dependencies."),
                ("playwright", "Playwright Browsers", local / "ms-playwright", "Downloaded headless Chromium/Firefox binaries."),
                ("yarn", "Yarn Cache", local / "Yarn" / "Cache", "Cached Yarn package archives."),
            ]

        found: list[CacheCandidate] = []
        for cid, name, path, desc in specs:
            if cancel_event is not None and cancel_event.is_set():
                break
            if not path.exists() or not path.is_dir() or is_symlink_or_junction(path):
                continue
            size, count = self._measure_dir(path, cancel_event=cancel_event)
            if size > 0 and count > 0:
                found.append(
                    CacheCandidate(
                        id=cid,
                        name=name,
                        path=path,
                        size=size,
                        file_count=count,
                        description=desc,
                    )
                )

        found.sort(key=lambda c: c.size, reverse=True)
        return found

    def clear_cache_folder(
        self,
        cache_path: Path,
        db: ClearSpaceDB,
        allowed_roots: list[Path],
        reason: str = "Opt-in dev cache cleanup",
    ) -> tuple[bool, str, int]:
        """Safely send a confirmed cache folder to the Windows Recycle Bin."""
        p = Path(cache_path)
        if not p.exists() or not p.is_dir() or is_symlink_or_junction(p) or is_protected_path(p):
            return False, "Refusing to modify missing, linked, or protected folder.", 0

        p_norm = normalize_path_key(p)
        allowed = {normalize_path_key(a) for a in allowed_roots}
        if p_norm not in allowed:
            return False, "Path is not in the approved dev cache allow-list.", 0

        size, count = self._measure_dir(p)
        try:
            send2trash(str(p))
            db.add_quarantine_item(
                batch_id=f"cache-{uuid.uuid4().hex[:8]}",
                operation_type="recycle_bin",
                original_path=p,
                current_path="Windows Recycle Bin",
                file_size=size,
                sha256="",
                status="recycled",
                notes=f"{reason}. Restore from Windows Recycle Bin unless emptied.",
            )
            db.log_activity(
                action_type="Clear Dev Cache",
                summary=f"Sent {p.name} cache ({count} files) to Recycle Bin",
                file_count=count,
                bytes_affected=size,
                status="completed",
            )
            return True, f"Sent {p.name} cache to Windows Recycle Bin.", size
        except Exception as exc:
            return False, f"Failed to clear cache: {exc}", 0

    def restore_batch(self, batch_id: str, db: ClearSpaceDB) -> tuple[int, int, list[str]]:
        """Restore every restorable ('quarantined' or 'organized') item belonging to batch_id."""
        records = db.get_quarantine_items_by_batch(batch_id)
        restorable = [r for r in records if r.status in ("quarantined", "organized")]
        restored_count = 0
        restored_bytes = 0
        errors: list[str] = []

        for rec in restorable:
            ok, msg = self.restore_item(rec, db)
            if ok:
                restored_count += 1
                restored_bytes += rec.file_size
            else:
                errors.append(f"{Path(rec.original_path).name}: {msg}")

        return restored_count, restored_bytes, errors
