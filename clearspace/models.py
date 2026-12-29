"""Data models shared across ClearSpace modules."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class DriveInfo:
    mount: str
    total_bytes: int
    used_bytes: int
    free_bytes: int
    percent: float


@dataclass
class FileEntry:
    path: Path
    name: str
    parent: Path
    size: int
    mtime: float
    extension: str
    category: str


@dataclass
class FolderStat:
    path: Path
    name: str
    total_bytes: int
    file_count: int
    mtime: float


@dataclass
class JunctionInfo:
    path: Path
    name: str
    target: str


@dataclass
class CacheCandidate:
    id: str
    name: str
    path: Path
    size: int
    file_count: int
    description: str


@dataclass
class ScanProgress:
    files_scanned: int = 0
    bytes_scanned: int = 0
    current_path: str = ""
    errors_count: int = 0
    phase: str = "Scanning"
    progress: float | None = None  # 0.0–1.0 if determinate, else None


@dataclass
class ScanResult:
    roots: list[Path]
    files: list[FileEntry]
    folder_stats: list[FolderStat]
    largest_files: list[FileEntry]
    large_files: list[FileEntry]
    category_stats: dict[str, dict[str, int]]  # category -> {"bytes": int, "count": int}
    extension_stats: list[tuple[str, int, int]]  # [(ext, bytes, count), ...]
    total_bytes: int
    total_files: int
    skipped_errors: int
    cancelled: bool
    elapsed_seconds: float
    junctions: list[JunctionInfo] = field(default_factory=list)


@dataclass
class DuplicateFile:
    path: Path
    name: str
    parent: Path
    size: int
    mtime: float
    is_original: bool = False
    selected: bool = False


@dataclass
class DuplicateGroup:
    sha256: str
    size: int
    files: list[DuplicateFile] = field(default_factory=list)

    @property
    def copies_count(self) -> int:
        return max(0, len(self.files) - 1)

    @property
    def recoverable_bytes(self) -> int:
        return self.size * self.copies_count


@dataclass
class OrganizeAction:
    source_path: Path
    destination_path: Path
    category: str
    size: int
    will_rename: bool = False
    selected: bool = True


@dataclass
class CleanupCandidate:
    path: Path
    name: str
    size: int
    mtime: float
    reason_category: str
    reason_detail: str
    selected: bool = False


@dataclass
class QuarantineRecord:
    id: int
    batch_id: str
    timestamp: str
    operation_type: str  # "quarantine", "organize", "recycle_bin"
    original_path: str
    current_path: str
    file_size: int
    sha256: str
    status: str  # "quarantined", "organized", "recycled", "restored", "missing"
    restored_at: str | None = None
    notes: str = ""


@dataclass
class ActivityRecord:
    id: int
    timestamp: str
    action_type: str
    summary: str
    file_count: int
    bytes_affected: int
    status: str
    details_json: str = "{}"
