# ClearSpace — Storage Analyzer, Instant File Search & Organizer

A modern, local-first desktop app for **Windows** and **macOS** powered by native WebView (`Edge WebView2` on Windows, `WKWebView` on macOS) and the **Manrope** typeface — designed so anyone can understand disk usage, find files in milliseconds, remove duplicate copies safely, and organize messy folders.

**[Visit the ClearSpace Landing Page →](https://ohenemanaf.github.io/clearspace/)**

## Download ClearSpace (No Coding Needed)

Grab the latest ready-to-run build from **[GitHub Releases](https://github.com/ohenemanaf/clearspace/releases/latest)**:

- **Windows Installer (Recommended):** `ClearSpace-Windows-Setup.exe` *(per-user install, no admin prompt)*
- **Windows Portable:** `ClearSpace-Windows-Portable.zip` *(unzip and run `ClearSpace.exe`)*
- **macOS:** `ClearSpace-macOS.dmg` *(open and drag **ClearSpace** into **Applications**)*

> **First-launch note (unsigned community builds):**
> - **Windows:** If SmartScreen appears, click **More info → Run anyway**.
> - **macOS:** If Gatekeeper blocks first open, go to **System Settings → Privacy & Security → Open Anyway**.

## Features (v3.1)

1. **Instant File Search (`Ctrl+F` / `Ctrl+K`)** — Blazing-fast **SQLite FTS5 (`trigram`)** search across your user folder and mounted drives (`C:`, `D:`, or Mac volumes) in milliseconds, with `<mark>` match highlights, `ext:pdf` filters, live speed pill (`ms`), and one-click **Open**, **Preview**, **Reveal**, and **Copy Path**.
2. **Overview Dashboard** — Multi-drive/volume switcher pills, animated usage donut ring, **Storage History Area Chart** (`Free Space` / `Recoverable`), **Drive Comparison** bars, **Smart Insights**, and instant **persistent scan cache** restore.
3. **Storage Analyzer & Interactive Graphs** — Parallel read-only scanner with **Visual Map (Treemap)** drill-down, **DaisyDisk-style Category & Extension Sunburst**, **Top Folders** chart, **File Age Histogram**, **File Size Tiers**, NTFS junction awareness, and rich previews (image dimensions, `.zip` contents, text line counts).
4. **Duplicate Finder** — 3-phase exact SHA-256 duplicate finder with **Compare Two Folders** (`C:` vs `D:`), **Side-by-Side Image Compare**, smart presets (**Keep Oldest / Newest / Shortest Path**), and original preservation safeguards.
5. **Folder Organizer** — Preview-first sorting into `Documents`, `Images`, `Videos`, `Audio`, `Archives`, `Installers`, and `Other` (optional `YYYY-MM` subfolders and custom ignore extensions), collision-avoiding auto-renames, and select-all checkboxes.
6. **Space Recovery & Opt-In Dev Caches** — Interactive **Recoverable Breakdown Donut**, temp files, old installers, large unused downloads, duplicate copies, safe leftovers, and opt-in caches (`npm`, `pnpm`, `pip`, `.gradle`, `Playwright`, `Yarn`, `Homebrew`).
7. **Recovery & Activity** — Quarantine vault with individual & **1-click Restore Batch**, Recycle Bin / Trash integration (`send2trash`), SQLite activity trail, **Settings & Rules** modal, and **Check for Updates**.

## Run From Source (Developers)

```powershell
# Windows
.\launch_clearspace.bat        # or .\launch_clearspace.ps1
.\.venv\Scripts\python.exe main.py --demo      # safe sample sandbox
.\.venv\Scripts\python.exe main.py --classic   # CustomTkinter fallback
```

```bash
# macOS / Linux
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python main.py --demo
```

## Build Windows Installer Locally

```powershell
.\build_exe.ps1
```

## Run Tests

```powershell
python -m unittest discover -s tests -v
```
