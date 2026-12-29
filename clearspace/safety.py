"""Safety guards: symlink/junction blocking, protected paths, non-overwrite paths, and deduplication."""

from __future__ import annotations

import os
import stat
from collections.abc import Iterable
from pathlib import Path

from clearspace.config import DEFAULT_STORAGE_DIR

FILE_ATTRIBUTE_REPARSE_POINT = 0x0400

_SYSTEM_ROOT_DIR_NAMES = {
    "windows",
    "program files",
    "program files (x86)",
    "programdata",
    "recovery",
    "$recycle.bin",
    "system volume information",
    "$windows.~bt",
    "$winreagent",
    "perflogs",
    "boot",
    "msocache",
}

_PROTECTED_RELATIVE_APPDATA_SUBPATHS = (
    ("appdata", "local", "programs"),
    ("appdata", "local", "microsoft"),
    ("appdata", "roaming", "microsoft"),
    ("appdata", "local", "packages"),
)


def normalize_path_key(path: Path | str) -> str:
    """Return a normalized, case-insensitive absolute path key for Windows."""
    return os.path.normcase(os.path.abspath(str(path)))


def is_symlink_or_junction(path: Path | str) -> bool:
    """Return True if path is a symlink or a Windows NTFS reparse point/junction."""
    p_str = str(path)
    try:
        if os.path.islink(p_str):
            return True
        st = os.lstat(p_str)
        attrs = getattr(st, "st_file_attributes", 0)
        if attrs and (attrs & FILE_ATTRIBUTE_REPARSE_POINT):
            return True
        if stat.S_ISLNK(st.st_mode):
            return True
    except OSError:
        # If metadata cannot be inspected safely, treat cautiously as non-link
        # unless os.scandir caller handles the error directly.
        return False
    return False


def _is_same_or_child(path_norm: str, base_norm: str) -> bool:
    base_clean = base_norm.rstrip("\\/")
    if path_norm == base_clean:
        return True
    return path_norm.startswith(base_clean + os.sep)


_MACOS_SYSTEM_ROOTS = {
    "system",
    "library",
    "applications",
    "usr",
    "bin",
    "sbin",
    "etc",
    "dev",
    "cores",
    "opt",
}

_MACOS_PROTECTED_HOME_LIBRARY_SUBDIRS = {
    "application support",
    "containers",
    "group containers",
    "preferences",
    "keychains",
    "launchagents",
    "launchdaemons",
    "mail",
    "messages",
    "safari",
    "cookies",
}


def _is_windows_drive_path(raw: str) -> bool:
    return (
        len(raw) >= 2
        and raw[0].isalpha()
        and raw[1] == ":"
        and (len(raw) == 2 or raw[2] in ("\\", "/"))
    )


def is_protected_windows_path(path: Path | str) -> bool:
    """Return True if a Windows drive path points to a drive root or protected OS folder."""
    raw = str(path)
    if not _is_windows_drive_path(raw):
        return False
    remainder = raw[2:]
    win_parts = tuple(part.lower() for part in remainder.replace("\\", "/").split("/") if part)
    if not win_parts:
        return True
    if win_parts[0] in _SYSTEM_ROOT_DIR_NAMES:
        return True
    for rel in _PROTECTED_RELATIVE_APPDATA_SUBPATHS:
        rel_len = len(rel)
        for i in range(len(win_parts) - rel_len + 1):
            if win_parts[i : i + rel_len] == rel:
                return True
    return False


def is_protected_macos_path(path: Path | str) -> bool:
    """Return True if path points to a protected macOS system or user Library folder."""
    raw = str(path)
    # Handle POSIX-style macOS paths even when tested on Windows
    parts = [part.lower() for part in raw.replace("\\", "/").split("/") if part]
    if not parts:
        return True
    # Allow user temporary directories on macOS (/tmp/<...>, /private/tmp/<...>, /var/folders/<...>, /private/var/folders/<...>)
    if parts[0] == "tmp":
        return len(parts) < 2
    if parts[0] == "private":
        if len(parts) >= 3 and parts[1] == "tmp":
            return False
        if len(parts) >= 4 and parts[1] == "var" and parts[2] == "folders":
            return False
        return True
    if parts[0] == "var":
        if len(parts) >= 3 and parts[1] == "folders":
            return False
        return True
    if parts[0] in _MACOS_SYSTEM_ROOTS:
        return True
    if parts[0] == "volumes" and len(parts) == 1:
        return True
    # Protect ~/Library/<sensitive_subdir>
    if len(parts) >= 4 and parts[0] == "users" and parts[2] == "library":
        if parts[3] in _MACOS_PROTECTED_HOME_LIBRARY_SUBDIRS:
            return True
    return False


def is_protected_path(path: Path | str) -> bool:
    """Return True if path is a drive root, OS/system folder, or ClearSpace internal dir."""
    raw_input = str(path)
    if raw_input.startswith("/") and not raw_input.startswith("//"):
        if is_protected_macos_path(raw_input):
            return True
    if _is_windows_drive_path(raw_input) and is_protected_windows_path(raw_input):
        return True

    raw = os.path.abspath(raw_input)
    norm = os.path.normcase(raw)
    p = Path(raw)

    # Block bare drive roots (e.g., C:\, D:\, /)
    if p.parent == p or (p.drive and raw.rstrip("\\/") == p.drive.rstrip("\\/").lower()):
        return True

    # Block ClearSpace's own storage / DB / quarantine directory
    if _is_same_or_child(norm, normalize_path_key(DEFAULT_STORAGE_DIR)):
        return True

    # Block top-level Windows / system directories on any drive
    parts = [part.lower() for part in p.parts]
    if len(parts) >= 2:
        top_folder = parts[1].rstrip("\\/")
        if top_folder in _SYSTEM_ROOT_DIR_NAMES:
            return True

    # Block macOS system dirs if running on macOS
    if os.name == "posix" and is_protected_macos_path(raw):
        return True

    # Block protected AppData application folders
    lower_parts = tuple(part.lower() for part in p.parts)
    for rel in _PROTECTED_RELATIVE_APPDATA_SUBPATHS:
        rel_len = len(rel)
        for i in range(len(lower_parts) - rel_len + 1):
            if lower_parts[i : i + rel_len] == rel:
                return True

    return False


def is_system_or_personal_protected_for_auto_cleanup(path: Path | str) -> bool:
    """Return True if a file should never be treated as an automatic cleanup candidate."""
    if is_protected_path(path) or is_symlink_or_junction(path):
        return True

    p = Path(os.path.abspath(str(path)))
    lower_parts = [part.lower() for part in p.parts]

    # Never auto-clean files inside .git, AppData (except Temp), or system dirs
    if ".git" in lower_parts:
        return True
    if "appdata" in lower_parts and "temp" not in lower_parts:
        return True

    # Block personal document types from heuristic/general auto-cleanup flags
    # (Users can still manually organize or remove duplicates they explicitly choose.)
    personal_doc_exts = {".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".pdf", ".odt", ".txt", ".md"}
    if p.suffix.lower() in personal_doc_exts and "temp" not in lower_parts:
        return True

    return False


def unique_destination_path(dest: Path, reserved: set[str] | None = None) -> Path:
    """Return a destination path that does not exist and is not in `reserved`."""
    candidate = dest
    stem = dest.stem
    suffix = dest.suffix
    parent = dest.parent
    counter = 1

    def _is_taken(p: Path) -> bool:
        if p.exists() or is_symlink_or_junction(p):
            return True
        if reserved is not None and normalize_path_key(p) in reserved:
            return True
        return False

    while _is_taken(candidate):
        candidate = parent / f"{stem} ({counter}){suffix}"
        counter += 1
    return candidate


def calculate_recoverable_bytes(paths_and_sizes: Iterable[tuple[Path | str, int]]) -> int:
    """Sum file sizes keyed by normalized path so overlapping categories never double-count."""
    seen: dict[str, int] = {}
    for path, size in paths_and_sizes:
        key = normalize_path_key(path)
        if key not in seen:
            seen[key] = max(0, int(size))
    return sum(seen.values())
