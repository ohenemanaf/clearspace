"""Safe Demo Sandbox generator for testing ClearSpace without touching real personal files."""

from __future__ import annotations

import os
import shutil
import time
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw


def _make_sample_image(path: Path, color: tuple[int, int, int], label: str) -> None:
    img = Image.new("RGB", (640, 400), color=color)
    draw = ImageDraw.Draw(img)
    draw.rectangle([28, 28, 612, 372], outline=(255, 255, 255), width=4)
    draw.text((54, 175), f"ClearSpace Demo Image\n{label}", fill=(255, 255, 255))
    img.save(path, format="PNG")


def _write_sized_file(path: Path, header: bytes, size_bytes: int, seed_byte: bytes = b"A") -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "wb") as f:
        f.write(header)
        remaining = max(0, size_bytes - len(header))
        chunk = seed_byte * min(65536, max(1, remaining))
        while remaining > 0:
            to_write = min(len(chunk), remaining)
            f.write(chunk[:to_write])
            remaining -= to_write


def _set_age_days(path: Path, days_ago: float) -> None:
    ts = time.time() - (days_ago * 86400)
    os.utime(path, (ts, ts))


def create_demo_sandbox(base_dir: Path, reset: bool = False) -> dict[str, Path]:
    """Create (or reset) a realistic, safe test sandbox with duplicates, messy Downloads, and Temp."""
    base = Path(base_dir)
    if reset and base.exists():
        shutil.rmtree(base, ignore_errors=True)

    downloads = base / "Downloads"
    desktop = base / "Desktop"
    documents = base / "Documents"
    temp = base / "Temp"
    caches = base / "Caches"

    for folder in (downloads, desktop, documents, temp, caches):
        folder.mkdir(parents=True, exist_ok=True)

    # -- Messy Downloads covering all 7 categories --
    # Documents
    (downloads / "quarterly_summary.pdf").write_bytes(b"%PDF-1.4\n% ClearSpace Demo PDF\n" + b"0" * 48_000)
    (downloads / "meeting_notes.txt").write_text(
        "Project ClearSpace Planning Notes\n\n"
        "- Keep Windows, Program Files, and personal docs protected.\n"
        "- Use SHA-256 verification before flagging duplicates.\n"
        "- Always preview file moves before approving.\n",
        encoding="utf-8",
    )
    (downloads / "budget_2026.csv").write_text("Category,Budget,Actual\nStorage,50,32\nBackup,40,38\n", encoding="utf-8")

    # Images
    img_original = documents / "vacation_banner.png"
    _make_sample_image(img_original, (36, 99, 235), "Vacation Banner (Original)")
    _set_age_days(img_original, 60)

    # Exact duplicate of img_original in Downloads and Desktop
    img_dup_dl = downloads / "vacation_banner_copy.png"
    shutil.copy2(img_original, img_dup_dl)
    _set_age_days(img_dup_dl, 10)

    img_dup_desk = desktop / "banner_final_v2.png"
    shutil.copy2(img_original, img_dup_desk)
    _set_age_days(img_dup_desk, 3)

    _make_sample_image(downloads / "screenshot_sample.png", (16, 130, 118), "Sample Screenshot")

    # Existing file inside Downloads/Images to demonstrate non-overwrite auto-renaming
    existing_images = downloads / "Images"
    existing_images.mkdir(exist_ok=True)
    _make_sample_image(existing_images / "screenshot_sample.png", (180, 70, 90), "Already Organized")

    # Videos & Audio stubs
    _write_sized_file(downloads / "old_screen_recording.mp4", b"\x00\x00\x00\x18ftypmp42", 6 * 1024 * 1024, b"V")
    _set_age_days(downloads / "old_screen_recording.mp4", 92)
    _write_sized_file(downloads / "podcast_episode.mp3", b"ID3\x03\x00\x00\x00\x00\x00\x00", 512 * 1024, b"M")

    # Archives (plus a large old download)
    archive_path = downloads / "old_project_archive.zip"
    with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_STORED) as zf:
        zf.writestr("readme.txt", "Old archived project bundle for ClearSpace Demo.\n")
        zf.writestr("payload.bin", b"Z" * (4 * 1024 * 1024))
    _set_age_days(archive_path, 75)

    # Duplicate large file across Documents (original) and Downloads (copy)
    dup_bin_orig = documents / "design_assets_master.bin"
    _write_sized_file(dup_bin_orig, b"CS-ASSET-V1", 2 * 1024 * 1024, b"D")
    _set_age_days(dup_bin_orig, 45)
    dup_bin_copy = downloads / "design_assets_master (1).bin"
    shutil.copy2(dup_bin_orig, dup_bin_copy)
    _set_age_days(dup_bin_copy, 5)

    # Installers (mock — NOT real executables)
    inst_exe = downloads / "SampleApp-Setup-2.4.exe"
    _write_sized_file(inst_exe, b"DEMO-MOCK-INSTALLER", 1536 * 1024, b"I")
    _set_age_days(inst_exe, 48)
    inst_msi = downloads / "OldDriverPackage.msi"
    _write_sized_file(inst_msi, b"DEMO-MOCK-MSI", 1024 * 1024, b"J")
    _set_age_days(inst_msi, 120)

    # Other & safe leftovers
    (downloads / "export_data.dat").write_bytes(b"DEMO_DAT" * 8000)
    (downloads / "stale_backup.bak").write_bytes(b"BACKUP_OLD" * 25000)
    _set_age_days(downloads / "stale_backup.bak", 20)
    (downloads / "partial_download.tmp").write_bytes(b"TMPDATA" * 18000)
    _set_age_days(downloads / "partial_download.tmp", 7)

    # Personal Documents (should NEVER be auto-flagged for cleanup)
    (documents / "personal_resume_2026.docx").write_bytes(b"DEMO-DOCX-CONTENT" * 5000)
    (documents / "tax_records_2026.pdf").write_bytes(b"%PDF-1.4\n% Personal Tax Demo\n" + b"T" * 30_000)

    # Desktop clutter
    (desktop / "quick_todo.txt").write_text("1. Try ClearSpace Demo Sandbox\n2. Test restore from Quarantine\n", encoding="utf-8")

    # Temp files
    _write_sized_file(temp / "cache_chunk_01.tmp", b"TMP1", 768 * 1024, b"X")
    _set_age_days(temp / "cache_chunk_01.tmp", 4)
    _write_sized_file(temp / "installer_extract_old.tmp", b"TMP2", 1280 * 1024, b"Y")
    _set_age_days(temp / "installer_extract_old.tmp", 12)
    _write_sized_file(temp / "crash_report_demo.dmp", b"DMP0", 384 * 1024, b"W")
    _set_age_days(temp / "crash_report_demo.dmp", 9)

    # Mock Dev Cache (safe opt-in demo cache for Space Recovery)
    npm_mock = caches / "npm-cache"
    npm_mock.mkdir(parents=True, exist_ok=True)
    _write_sized_file(npm_mock / "pkg_bundle_alpha.tgz", b"\x1f\x8b\x08", 640 * 1024, b"C")
    _write_sized_file(npm_mock / "pkg_bundle_beta.tgz", b"\x1f\x8b\x08", 896 * 1024, b"E")

    return {
        "root": base,
        "Downloads": downloads,
        "Desktop": desktop,
        "Documents": documents,
        "Temp": temp,
        "Caches": caches,
    }
