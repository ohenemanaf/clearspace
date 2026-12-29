# ClearSpace — Windows Storage & File Organization Assistant (v3.0)

A modern, local-first Windows desktop application powered by **Edge WebView2** (via `pywebview`) and the **Manrope** typeface, with a pure Python backend to help you understand disk usage, find exact duplicate files, organize messy folders, and safely recover storage.

## Launch

- **Standalone executable** *(no Python required)*:
  `.\dist\ClearSpace\ClearSpace.exe`
- **Create a Desktop shortcut:**
  `.\create_desktop_shortcut.ps1`
- **Double-click launcher:**
  [launch_clearspace.bat](launch_clearspace.bat)
- **PowerShell launcher:**
  `.\launch_clearspace.ps1`

### Launch Flags

- **Safe Demo Mode** (isolated sample files, never touches your personal folders):
  `.\dist\ClearSpace\ClearSpace.exe --demo` (or `.\.venv\Scripts\python.exe main.py --demo`)
- **Classic UI fallback** (CustomTkinter):
  `.\.venv\Scripts\python.exe main.py --classic`

## Features (v3.0)

1. **Overview Dashboard** — Multi-drive switcher pills (`C:`, `D:`, etc.), animated usage donut ring, SVG free-space trend sparkline, **Smart Insights** strip, multi-segment category bar, clickable KPI cards, and instant **persistent scan cache** restore on startup.
2. **Storage Analyzer** — Parallel read-only scanner with **Visual Map (Treemap)** drill-down, NTFS junction badges, category & extension breakdowns, sorting, search, pagination, and rich file previews (image dimensions, `.zip` archive contents, text line counts).
3. **Duplicate Finder** — 3-phase exact SHA-256 duplicate finder with **Compare Two Folders** (`C:` vs `D:`), **Side-by-Side Image Compare**, smart presets (**Keep Oldest / Keep Newest / Keep Shortest Path**), and per-group **Select Copies**.
4. **Folder Organizer** — Categorizes loose files in **Downloads**, **Desktop**, **Documents**, or any custom folder into the 7 standard categories (with optional **`YYYY-MM` dated subfolders** and custom ignored extensions), collision-avoiding auto-renames, select-all header checkbox, and undo support.
5. **Space Recovery** — Identifies temp files, old installers, large unused downloads, duplicate copies, safe leftovers, AND opt-in **Dev & App Caches** (`npm`, `pnpm`, `pip`, `.gradle`, `Playwright`, `Yarn`).
6. **Recovery & Activity** — Quarantine vault with individual AND **1-click Restore Batch**, Windows Recycle Bin integration (`send2trash`), and full SQLite activity history.
7. **Settings & Productivity** — Gear-icon **Settings & Rules** modal (large file threshold, unused download age, `YYYY-MM` organizer toggle, ignore extensions, clear cache), **`Ctrl+K` Command Palette**, **`Space` Quick Look**, and **`Esc`** to close modals.

## Rebuild Executable

```powershell
.\build_exe.ps1
```

## Run Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```
