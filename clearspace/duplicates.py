"""Duplicate file detection using size filter, partial hash, and full SHA-256 verification."""

from __future__ import annotations

import hashlib
import os
import threading
import time
from collections import defaultdict
from collections.abc import Callable, Iterable
from pathlib import Path

from clearspace.models import DuplicateFile, DuplicateGroup, FileEntry, ScanProgress
from clearspace.safety import is_protected_path, is_symlink_or_junction, normalize_path_key
from clearspace.scanner import StorageScanner

_PARTIAL_CHUNK = 64 * 1024  # 64 KB head + 64 KB tail
_FULL_CHUNK = 1024 * 1024  # 1 MB chunks


def compute_partial_hash(path: Path, size: int) -> str | None:
    """Compute a fast SHA-256 over the first and last 64 KB of a file."""
    try:
        h = hashlib.sha256()
        with open(path, "rb") as f:
            if size <= _PARTIAL_CHUNK * 2:
                h.update(f.read())
            else:
                h.update(f.read(_PARTIAL_CHUNK))
                f.seek(size - _PARTIAL_CHUNK)
                h.update(f.read(_PARTIAL_CHUNK))
        return h.hexdigest()
    except OSError:
        return None


def compute_sha256(
    path: Path,
    cancel_event: threading.Event | None = None,
) -> str | None:
    """Compute the full SHA-256 digest of a file in 1 MB chunks."""
    try:
        h = hashlib.sha256()
        with open(path, "rb") as f:
            while True:
                if cancel_event is not None and cancel_event.is_set():
                    return None
                chunk = f.read(_FULL_CHUNK)
                if not chunk:
                    break
                h.update(chunk)
        return h.hexdigest()
    except OSError:
        return None


def _original_sort_key(df: DuplicateFile) -> tuple[float, int, int, str]:
    """Choose the best copy to preserve as original: oldest mtime, non-Downloads, shortest path."""
    lower_parts = [part.lower() for part in df.path.parts]
    in_downloads = 1 if "downloads" in lower_parts else 0
    return (df.mtime, in_downloads, len(str(df.path)), normalize_path_key(df.path))


class DuplicateFinder:
    """Three-phase exact duplicate finder: size -> partial hash -> full SHA-256."""

    def find_duplicates(
        self,
        source: Iterable[FileEntry] | list[Path],
        cancel_event: threading.Event | None = None,
        progress_cb: Callable[[ScanProgress], None] | None = None,
        min_size: int = 1,
    ) -> list[DuplicateGroup]:
        items = list(source)
        if not items:
            return []

        # Allow passing either list[Path] (roots) or list[FileEntry]
        if isinstance(items[0], Path):
            scanner = StorageScanner()
            res = scanner.scan(
                roots=[Path(p) for p in items],
                cancel_event=cancel_event,
                progress_cb=progress_cb,
            )
            if res.cancelled:
                return []
            entries = res.files
        else:
            entries = items  # type: ignore[assignment]

        last_emit = 0.0

        def _emit(phase: str, done: int, total: int, current: str, force: bool = False) -> None:
            nonlocal last_emit
            if progress_cb is None:
                return
            now = time.monotonic()
            if force or (now - last_emit) >= 0.1:
                last_emit = now
                pct = (done / total) if total > 0 else None
                progress_cb(
                    ScanProgress(
                        files_scanned=done,
                        bytes_scanned=0,
                        current_path=current,
                        errors_count=0,
                        phase=phase,
                        progress=pct,
                    )
                )

        # Phase 1: Group by exact file size (deduplicated by path)
        by_size: dict[int, list[FileEntry]] = defaultdict(list)
        seen_paths: set[str] = set()
        for entry in entries:
            if cancel_event is not None and cancel_event.is_set():
                return []
            if entry.size < min_size:
                continue
            if is_symlink_or_junction(entry.path) or is_protected_path(entry.path):
                continue
            pkey = normalize_path_key(entry.path)
            if pkey in seen_paths:
                continue
            seen_paths.add(pkey)
            by_size[entry.size].append(entry)

        size_candidates = [group for group in by_size.values() if len(group) >= 2]
        total_partial = sum(len(g) for g in size_candidates)
        _emit("Phase 1/3: Size filter complete", 0, max(1, total_partial), "", force=True)

        # Phase 2: Partial SHA-256 hash filter
        partial_groups: dict[tuple[int, str], list[FileEntry]] = defaultdict(list)
        done = 0
        for group in size_candidates:
            if cancel_event is not None and cancel_event.is_set():
                return []
            for entry in group:
                if cancel_event is not None and cancel_event.is_set():
                    return []
                done += 1
                _emit("Phase 2/3: Quick fingerprint", done, total_partial, str(entry.path))
                if not os.path.exists(entry.path):
                    continue
                ph = compute_partial_hash(entry.path, entry.size)
                if ph is not None:
                    partial_groups[(entry.size, ph)].append(entry)

        hash_candidates = [g for g in partial_groups.values() if len(g) >= 2]
        total_full = sum(len(g) for g in hash_candidates)
        _emit("Phase 3/3: SHA-256 verification", 0, max(1, total_full), "", force=True)

        # Phase 3: Full SHA-256 confirmation
        confirmed: dict[tuple[int, str], list[DuplicateFile]] = defaultdict(list)
        done = 0
        for group in hash_candidates:
            if cancel_event is not None and cancel_event.is_set():
                return []
            for entry in group:
                if cancel_event is not None and cancel_event.is_set():
                    return []
                done += 1
                _emit("Phase 3/3: SHA-256 verification", done, total_full, str(entry.path))
                digest = compute_sha256(entry.path, cancel_event=cancel_event)
                if digest is None:
                    if cancel_event is not None and cancel_event.is_set():
                        return []
                    continue
                confirmed[(entry.size, digest)].append(
                    DuplicateFile(
                        path=entry.path,
                        name=entry.name,
                        parent=entry.parent,
                        size=entry.size,
                        mtime=entry.mtime,
                        is_original=False,
                        selected=False,
                    )
                )

        groups: list[DuplicateGroup] = []
        for (size, digest), dup_files in confirmed.items():
            if len(dup_files) < 2:
                continue
            dup_files.sort(key=_original_sort_key)
            # Mark preserved original; NEVER auto-select any copy for deletion
            dup_files[0].is_original = True
            dup_files[0].selected = False
            for df in dup_files[1:]:
                df.is_original = False
                df.selected = False
            groups.append(DuplicateGroup(sha256=digest, size=size, files=dup_files))

        groups.sort(key=lambda g: g.recoverable_bytes, reverse=True)
        _emit("Duplicate scan complete", total_full, max(1, total_full), "", force=True)
        return groups
