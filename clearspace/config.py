"""Application constants, paths, categories, and formatting utilities."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path
import sys

APP_NAME = "ClearSpace"
APP_VERSION = "3.1.0"
GITHUB_REPO = "ohenemanaf/clearspace"

IS_WINDOWS = sys.platform == "win32"
IS_MACOS = sys.platform == "darwin"
DEFAULT_DRIVE = "C:\\" if IS_WINDOWS else "/"
TRASH_NAME = "Windows Recycle Bin" if IS_WINDOWS else "Trash"
EXPLORER_NAME = "Explorer" if IS_WINDOWS else ("Finder" if IS_MACOS else "Files")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_STORAGE_DIR = Path.home() / ".clearspace"
DEFAULT_DB_PATH = DEFAULT_STORAGE_DIR / "clearspace.db"
DEFAULT_SEARCH_DB_PATH = DEFAULT_STORAGE_DIR / "search_index.db"
DEFAULT_QUARANTINE_DIR = DEFAULT_STORAGE_DIR / "quarantine"
DEFAULT_DEMO_DIR = (
    DEFAULT_STORAGE_DIR / "demo_sandbox"
    if getattr(sys, "frozen", False)
    else PROJECT_ROOT / "demo_sandbox"
)

LARGE_FILE_BYTES_DEFAULT = 50 * 1024 * 1024  # 50 MB
LARGE_FILE_BYTES_DEMO = 5 * 1024 * 1024  # 5 MB in Demo Sandbox
OLD_DOWNLOAD_BYTES_DEFAULT = 25 * 1024 * 1024  # 25 MB
OLD_DOWNLOAD_BYTES_DEMO = 2 * 1024 * 1024  # 2 MB in Demo Sandbox
OLD_DOWNLOAD_DAYS = 30
TEMP_AGE_DAYS = 1

CATEGORIES: tuple[str, ...] = (
    "Documents",
    "Images",
    "Videos",
    "Audio",
    "Archives",
    "Installers",
    "Other",
)

CATEGORY_EXTENSIONS: dict[str, set[str]] = {
    "Documents": {
        ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".xlsm", ".csv",
        ".ppt", ".pptx", ".txt", ".md", ".rtf", ".odt", ".ods", ".odp",
        ".epub", ".json", ".xml", ".yaml", ".yml", ".log", ".pages",
        ".numbers", ".key",
    },
    "Images": {
        ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg",
        ".ico", ".tif", ".tiff", ".heic", ".heif", ".raw", ".cr2",
        ".nef", ".psd", ".ai", ".eps",
    },
    "Videos": {
        ".mp4", ".mkv", ".avi", ".mov", ".wmv", ".flv", ".webm",
        ".m4v", ".mpeg", ".mpg", ".3gp", ".ts",
    },
    "Audio": {
        ".mp3", ".wav", ".flac", ".aac", ".ogg", ".oga", ".m4a",
        ".wma", ".opus", ".aiff", ".mid", ".midi",
    },
    "Archives": {
        ".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz",
        ".tgz", ".iso", ".img", ".cab",
    },
    "Installers": {
        ".exe", ".msi", ".msix", ".msixbundle", ".appx", ".appxbundle",
        ".dmg", ".pkg", ".deb", ".rpm",
    },
}

EXTENSION_TO_CATEGORY: dict[str, str] = {
    ext: category
    for category, exts in CATEGORY_EXTENSIONS.items()
    for ext in exts
}

LEFTOVER_EXTENSIONS: set[str] = {".tmp", ".bak", ".old", ".dmp", ".crdownload", ".part"}
INSTALLER_CANDIDATE_EXTENSIONS: set[str] = {".exe", ".msi", ".msix", ".msixbundle", ".cab"}
ORGANIZER_SKIP_NAMES: set[str] = {"desktop.ini", "thumbs.db", ".ds_store"}
ORGANIZER_SKIP_EXTENSIONS: set[str] = {".lnk", ".url"}


def categorize_extension(ext: str) -> str:
    """Return one of the 7 ClearSpace categories for a file extension."""
    return EXTENSION_TO_CATEGORY.get(ext.lower(), "Other")


def format_bytes(num_bytes: int | float) -> str:
    """Format a byte count into a clean human-readable string."""
    size = float(max(0, num_bytes))
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if size < 1024.0 or unit == "TB":
            if unit == "B":
                return f"{int(size)} B"
            return f"{size:.2f} {unit}" if size < 10 else f"{size:.1f} {unit}"
        size /= 1024.0
    return f"{size:.1f} PB"


def format_timestamp(ts: float | str | None) -> str:
    """Format a Unix timestamp or ISO timestamp string for display."""
    if ts is None or ts == "":
        return "—"
    if isinstance(ts, str):
        try:
            dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
            return dt.strftime("%Y-%m-%d %H:%M")
        except ValueError:
            return ts[:16]
    try:
        return datetime.fromtimestamp(float(ts)).strftime("%Y-%m-%d %H:%M")
    except (OSError, OverflowError, ValueError):
        return "—"
