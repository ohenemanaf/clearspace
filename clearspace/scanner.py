"""Parallel read-only filesystem scanner, multi-drive detection, and NTFS junction tracking."""

from __future__ import annotations

import os
import threading
import time
from collections import defaultdict
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import psutil

from clearspace.config import CATEGORIES, DEFAULT_DRIVE, IS_MACOS, LARGE_FILE_BYTES_DEFAULT, categorize_extension
from clearspace.models import DriveInfo, FileEntry, FolderStat, JunctionInfo, ScanProgress, ScanResult
from clearspace.safety import is_protected_path, is_symlink_or_junction, normalize_path_key


def get_drive_info(drive: str | None = None) -> DriveInfo:
    """Return capacity/usage/free stats for the given drive/volume using psutil."""
    target = drive or DEFAULT_DRIVE
    try:
        usage = psutil.disk_usage(target)
        return DriveInfo(
            mount=target,
            total_bytes=int(usage.total),
            used_bytes=int(usage.used),
            free_bytes=int(usage.free),
            percent=float(usage.percent),
        )
    except OSError:
        return DriveInfo(mount=target, total_bytes=0, used_bytes=0, free_bytes=0, percent=0.0)


def list_drives() -> list[DriveInfo]:
    """Return DriveInfo for all readable fixed/local disks (Windows drives or macOS volumes)."""
    drives: list[DriveInfo] = []
    seen: set[str] = set()
    try:
        partitions = psutil.disk_partitions(all=False)
    except OSError:
        partitions = []

    for part in partitions:
        mount = part.mountpoint
        if IS_MACOS:
            if mount.startswith("/System/Volumes/") or (part.fstype or "").lower() in {"devfs", "autofs", "nullfs"}:
                continue
            if mount != "/" and not mount.startswith("/Volumes/"):
                continue
        key = mount if IS_MACOS else mount.upper().rstrip("\\/")
        if key in seen:
            continue
        if "cdrom" in (part.opts or "").lower() or not part.fstype:
            continue
        try:
            usage = psutil.disk_usage(mount)
            if usage.total <= 0:
                continue
            seen.add(key)
            drives.append(
                DriveInfo(
                    mount=mount,
                    total_bytes=int(usage.total),
                    used_bytes=int(usage.used),
                    free_bytes=int(usage.free),
                    percent=float(usage.percent),
                )
            )
        except OSError:
            continue

    if not drives:
        fallback = get_drive_info(DEFAULT_DRIVE)
        if fallback.total_bytes > 0:
            drives.append(fallback)

    drives.sort(key=lambda d: (0 if d.mount == "/" else 1, d.mount.upper()))
    return drives


def get_default_user_roots() -> list[Path]:
    """Return existing standard user directories to scan safely."""
    home = Path.home()
    candidates = [
        home / "Downloads",
        home / "Desktop",
        home / "Documents",
        home / "Videos",
        home / "Pictures",
        home / "Music",
    ]
    roots: list[Path] = []
    seen: set[str] = set()
    for p in candidates:
        if p.exists() and p.is_dir() and not is_symlink_or_junction(p) and not is_protected_path(p):
            key = normalize_path_key(p)
            if key not in seen:
                seen.add(key)
                roots.append(p)
    return roots


def _read_link_target(path: Path) -> str:
    try:
        return os.readlink(str(path))
    except OSError:
        return ""


class _WorkerResult:
    __slots__ = ("files", "folder_totals", "cat_bytes", "cat_counts", "ext_totals", "junctions", "total_bytes", "total_files", "skipped_errors")

    def __init__(self) -> None:
        self.files: list[FileEntry] = []
        self.folder_totals: dict[str, list] = {}
        self.cat_bytes: dict[str, int] = {c: 0 for c in CATEGORIES}
        self.cat_counts: dict[str, int] = {c: 0 for c in CATEGORIES}
        self.ext_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])
        self.junctions: list[JunctionInfo] = []
        self.total_bytes = 0
        self.total_files = 0
        self.skipped_errors = 0


class StorageScanner:
    """Parallel, incremental, read-only, cancellation-aware filesystem scanner."""

    def _walk_subtree(
        self,
        start_dir: Path,
        base_ancestors: list[Path],
        cancel_event: threading.Event | None,
        on_chunk: Callable[[int, int, str, int], None],
    ) -> _WorkerResult:
        res = _WorkerResult()
        stack: list[tuple[Path, list[Path]]] = [(start_dir, base_ancestors)]
        chunk_files = 0
        chunk_bytes = 0
        chunk_errors = 0

        def _add_folder(folder: Path, size: int, mtime: float) -> None:
            key = normalize_path_key(folder)
            rec = res.folder_totals.get(key)
            if rec is None:
                res.folder_totals[key] = [folder, size, 1, mtime]
            else:
                rec[1] += size
                rec[2] += 1
                if mtime > rec[3]:
                    rec[3] = mtime

        while stack:
            if cancel_event is not None and cancel_event.is_set():
                break
            current_dir, ancestors = stack.pop()
            try:
                with os.scandir(current_dir) as it:
                    for entry in it:
                        if cancel_event is not None and cancel_event.is_set():
                            break
                        try:
                            entry_path = Path(entry.path)
                            if is_symlink_or_junction(entry_path):
                                if entry.is_dir(follow_symlinks=False):
                                    res.junctions.append(
                                        JunctionInfo(
                                            path=entry_path,
                                            name=entry.name,
                                            target=_read_link_target(entry_path),
                                        )
                                    )
                                continue

                            if entry.is_dir(follow_symlinks=False):
                                if is_protected_path(entry_path):
                                    continue
                                next_anc = ancestors + [entry_path] if len(ancestors) < 4 else ancestors
                                stack.append((entry_path, next_anc))
                            elif entry.is_file(follow_symlinks=False):
                                st = entry.stat(follow_symlinks=False)
                                size = int(st.st_size)
                                mtime = float(st.st_mtime)
                                ext = entry_path.suffix.lower() or "(no ext)"
                                category = categorize_extension(entry_path.suffix.lower())

                                res.files.append(
                                    FileEntry(
                                        path=entry_path,
                                        name=entry.name,
                                        parent=current_dir,
                                        size=size,
                                        mtime=mtime,
                                        extension=ext,
                                        category=category,
                                    )
                                )
                                res.total_files += 1
                                res.total_bytes += size
                                res.cat_bytes[category] += size
                                res.cat_counts[category] += 1
                                res.ext_totals[ext][0] += size
                                res.ext_totals[ext][1] += 1

                                for anc in ancestors:
                                    _add_folder(anc, size, mtime)

                                chunk_files += 1
                                chunk_bytes += size
                                if chunk_files >= 120:
                                    on_chunk(chunk_files, chunk_bytes, str(current_dir), chunk_errors)
                                    chunk_files = 0
                                    chunk_bytes = 0
                                    chunk_errors = 0
                        except (PermissionError, OSError):
                            res.skipped_errors += 1
                            chunk_errors += 1
            except (PermissionError, OSError):
                res.skipped_errors += 1
                chunk_errors += 1

        if chunk_files or chunk_bytes or chunk_errors:
            on_chunk(chunk_files, chunk_bytes, str(start_dir), chunk_errors)
        return res

    def scan(
        self,
        roots: list[Path],
        large_file_threshold: int = LARGE_FILE_BYTES_DEFAULT,
        cancel_event: threading.Event | None = None,
        progress_cb: Callable[[ScanProgress], None] | None = None,
        allow_protected_root: bool = False,
        max_workers: int = 4,
    ) -> ScanResult:
        start_time = time.monotonic()
        prog_lock = threading.Lock()
        running_files = 0
        running_bytes = 0
        running_errors = 0
        last_emit = 0.0

        def _on_chunk(df: int, db: int, cur_path: str, de: int) -> None:
            nonlocal running_files, running_bytes, running_errors, last_emit
            with prog_lock:
                running_files += df
                running_bytes += db
                running_errors += de
                now = time.monotonic()
                if progress_cb is not None and ((now - last_emit) >= 0.12):
                    last_emit = now
                    progress_cb(
                        ScanProgress(
                            files_scanned=running_files,
                            bytes_scanned=running_bytes,
                            current_path=cur_path,
                            errors_count=running_errors,
                            phase="Scanning files (parallel)",
                            progress=None,
                        )
                    )

        valid_roots: list[Path] = []
        skipped_root_errors = 0
        discovered_junctions: list[JunctionInfo] = []
        for root in roots:
            r = Path(root)
            if not r.exists() or not r.is_dir():
                skipped_root_errors += 1
                continue
            if is_symlink_or_junction(r):
                discovered_junctions.append(
                    JunctionInfo(path=r, name=r.name or str(r), target=_read_link_target(r))
                )
                skipped_root_errors += 1
                continue
            if not allow_protected_root and is_protected_path(r):
                skipped_root_errors += 1
                continue
            valid_roots.append(r)

        # Build parallel work items: root files handled inline, depth-1 subdirs fanned out
        tasks: list[tuple[Path, list[Path]]] = []
        root_direct_files: list[FileEntry] = []
        root_folder_totals: dict[str, list] = {}
        root_cat_bytes = {c: 0 for c in CATEGORIES}
        root_cat_counts = {c: 0 for c in CATEGORIES}
        root_ext_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])
        cancelled = False

        for root in valid_roots:
            if cancel_event is not None and cancel_event.is_set():
                cancelled = True
                break
            try:
                with os.scandir(root) as it:
                    for entry in it:
                        if cancel_event is not None and cancel_event.is_set():
                            cancelled = True
                            break
                        try:
                            ep = Path(entry.path)
                            if is_symlink_or_junction(ep):
                                if entry.is_dir(follow_symlinks=False):
                                    discovered_junctions.append(
                                        JunctionInfo(path=ep, name=entry.name, target=_read_link_target(ep))
                                    )
                                continue
                            if entry.is_dir(follow_symlinks=False):
                                if is_protected_path(ep):
                                    continue
                                tasks.append((ep, [root, ep]))
                            elif entry.is_file(follow_symlinks=False):
                                st = entry.stat(follow_symlinks=False)
                                size = int(st.st_size)
                                mtime = float(st.st_mtime)
                                ext = ep.suffix.lower() or "(no ext)"
                                category = categorize_extension(ep.suffix.lower())
                                root_direct_files.append(
                                    FileEntry(
                                        path=ep,
                                        name=entry.name,
                                        parent=root,
                                        size=size,
                                        mtime=mtime,
                                        extension=ext,
                                        category=category,
                                    )
                                )
                                root_cat_bytes[category] += size
                                root_cat_counts[category] += 1
                                root_ext_totals[ext][0] += size
                                root_ext_totals[ext][1] += 1
                                rk = normalize_path_key(root)
                                rec = root_folder_totals.get(rk)
                                if rec is None:
                                    root_folder_totals[rk] = [root, size, 1, mtime]
                                else:
                                    rec[1] += size
                                    rec[2] += 1
                                    if mtime > rec[3]:
                                        rec[3] = mtime
                        except (PermissionError, OSError):
                            skipped_root_errors += 1
            except (PermissionError, OSError):
                skipped_root_errors += 1

        if root_direct_files:
            _on_chunk(
                len(root_direct_files),
                sum(f.size for f in root_direct_files),
                str(valid_roots[0]) if valid_roots else "",
                0,
            )

        worker_results: list[_WorkerResult] = []
        if not cancelled and tasks:
            workers = max(1, min(max_workers, len(tasks)))
            with ThreadPoolExecutor(max_workers=workers) as pool:
                futs = [
                    pool.submit(self._walk_subtree, sub, ancs, cancel_event, _on_chunk)
                    for sub, ancs in tasks
                ]
                for fut in as_completed(futs):
                    try:
                        worker_results.append(fut.result())
                    except Exception:
                        skipped_root_errors += 1

        if cancel_event is not None and cancel_event.is_set():
            cancelled = True

        # Merge results & deduplicate overlapping roots
        all_files: list[FileEntry] = []
        seen_files: set[str] = set()
        folder_totals = dict(root_folder_totals)
        category_stats: dict[str, dict[str, int]] = {
            cat: {"bytes": root_cat_bytes[cat], "count": root_cat_counts[cat]} for cat in CATEGORIES
        }
        ext_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])
        for ext, vals in root_ext_totals.items():
            ext_totals[ext][0] += vals[0]
            ext_totals[ext][1] += vals[1]

        skipped_errors = skipped_root_errors
        junctions_map: dict[str, JunctionInfo] = {
            normalize_path_key(j.path): j for j in discovered_junctions
        }

        for fe in root_direct_files:
            fkey = normalize_path_key(fe.path)
            if fkey not in seen_files:
                seen_files.add(fkey)
                all_files.append(fe)

        for wr in worker_results:
            skipped_errors += wr.skipped_errors
            for j in wr.junctions:
                junctions_map.setdefault(normalize_path_key(j.path), j)
            for fe in wr.files:
                fkey = normalize_path_key(fe.path)
                if fkey in seen_files:
                    continue
                seen_files.add(fkey)
                all_files.append(fe)
            for cat in CATEGORIES:
                category_stats[cat]["bytes"] += wr.cat_bytes[cat]
                category_stats[cat]["count"] += wr.cat_counts[cat]
            for ext, vals in wr.ext_totals.items():
                ext_totals[ext][0] += vals[0]
                ext_totals[ext][1] += vals[1]
            for fk, rec in wr.folder_totals.items():
                cur = folder_totals.get(fk)
                if cur is None:
                    folder_totals[fk] = list(rec)
                else:
                    cur[1] += rec[1]
                    cur[2] += rec[2]
                    if rec[3] > cur[3]:
                        cur[3] = rec[3]

        total_files = len(all_files)
        total_bytes = sum(f.size for f in all_files)

        if progress_cb is not None:
            progress_cb(
                ScanProgress(
                    files_scanned=total_files,
                    bytes_scanned=total_bytes,
                    current_path="Finalizing scan results",
                    errors_count=skipped_errors,
                    phase="Finalizing scan results",
                    progress=1.0,
                )
            )

        folder_stats = [
            FolderStat(
                path=rec[0],
                name=rec[0].name or str(rec[0]),
                total_bytes=int(rec[1]),
                file_count=int(rec[2]),
                mtime=float(rec[3]),
            )
            for rec in folder_totals.values()
        ]
        folder_stats.sort(key=lambda f: f.total_bytes, reverse=True)

        files_by_size = sorted(all_files, key=lambda f: f.size, reverse=True)
        largest_files = files_by_size[:200]
        large_files = [f for f in files_by_size if f.size >= large_file_threshold]

        extension_stats = sorted(
            [(ext, vals[0], vals[1]) for ext, vals in ext_totals.items()],
            key=lambda x: x[1],
            reverse=True,
        )[:40]

        elapsed = time.monotonic() - start_time
        return ScanResult(
            roots=valid_roots,
            files=all_files,
            folder_stats=folder_stats,
            largest_files=largest_files,
            large_files=large_files,
            category_stats=category_stats,
            extension_stats=extension_stats,
            total_bytes=total_bytes,
            total_files=total_files,
            skipped_errors=skipped_errors,
            cancelled=cancelled,
            elapsed_seconds=elapsed,
            junctions=sorted(junctions_map.values(), key=lambda j: str(j.path).lower()),
        )
