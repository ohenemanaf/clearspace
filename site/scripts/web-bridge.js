/* In-browser window.pywebview.api bridge for ClearSpace Live Interactive Preview.
 * Powers the UNMODIFIED real ClearSpace desktop UI inside GitHub Pages with
 * schema-faithful in-memory workstation data, zero backend required.
 */
(function () {
  "use strict";

  const APP_VERSION = "3.1.1";
  const GITHUB_REPO = "ohenemanaf/clearspace";
  const CATEGORIES = [
    "Documents",
    "Images",
    "Videos",
    "Audio",
    "Archives",
    "Installers",
    "Other",
  ];

  const EXT_TO_CAT = {
    ".pdf": "Documents", ".doc": "Documents", ".docx": "Documents", ".xls": "Documents",
    ".xlsx": "Documents", ".csv": "Documents", ".ppt": "Documents", ".pptx": "Documents",
    ".txt": "Documents", ".md": "Documents", ".json": "Documents", ".log": "Documents",
    ".jpg": "Images", ".jpeg": "Images", ".png": "Images", ".gif": "Images",
    ".webp": "Images", ".svg": "Images", ".heic": "Images", ".psd": "Images",
    ".mp4": "Videos", ".mkv": "Videos", ".mov": "Videos", ".avi": "Videos", ".webm": "Videos",
    ".mp3": "Audio", ".wav": "Audio", ".flac": "Audio", ".m4a": "Audio",
    ".zip": "Archives", ".rar": "Archives", ".7z": "Archives", ".tar": "Archives", ".gz": "Archives",
    ".exe": "Installers", ".msi": "Installers", ".dmg": "Installers", ".pkg": "Installers",
  };

  const MB = 1024 * 1024;
  const GB = 1024 * MB;
  const NOW = Date.now() / 1000;
  const DAY = 86400;

  function fmtBytes(n) {
    let size = Math.max(0, Number(n) || 0);
    const units = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    while (size >= 1024 && i < units.length - 1) {
      size /= 1024;
      i++;
    }
    if (i === 0) return `${Math.round(size)} B`;
    return `${size < 10 ? size.toFixed(2) : size.toFixed(1)} ${units[i]}`;
  }

  function fmtTime(ts) {
    if (!ts) return "—";
    const d = new Date(typeof ts === "number" ? ts * 1000 : ts);
    if (Number.isNaN(d.getTime())) return "—";
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function splitPath(p) {
    const clean = String(p).replace(/\//g, "\\");
    const idx = clean.lastIndexOf("\\");
    return {
      parent: idx >= 0 ? clean.slice(0, idx) : clean,
      name: idx >= 0 ? clean.slice(idx + 1) : clean,
    };
  }

  function extOf(name) {
    const dot = name.lastIndexOf(".");
    return dot >= 0 ? name.slice(dot).toLowerCase() : "";
  }

  function catOf(ext) {
    return EXT_TO_CAT[ext] || "Other";
  }

  function normKey(p) {
    return String(p).replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
  }

  function isInside(p, base) {
    const pn = normKey(p);
    const bn = normKey(base);
    return pn === bn || pn.startsWith(bn + "\\");
  }

  function driveOf(p) {
    const s = String(p);
    return s.length >= 2 && s[1] === ":" ? s.slice(0, 2).toUpperCase() : "C:";
  }

  function makeSvgDataUrl(title, subtitle, c1, c2, badge) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
        <radialGradient id="orb" cx="0.8" cy="0.2" r="0.6">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#g)"/>
      <rect width="640" height="400" fill="url(#orb)"/>
      <circle cx="110" cy="330" r="140" fill="#ffffff" fill-opacity="0.09"/>
      <rect x="44" y="42" width="128" height="32" rx="16" fill="#000000" fill-opacity="0.28"/>
      <text x="108" y="63" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="13" font-weight="700">${badge}</text>
      <text x="44" y="218" fill="#ffffff" font-family="system-ui,sans-serif" font-size="40" font-weight="800">${title}</text>
      <text x="44" y="256" fill="#e2e8f0" font-family="system-ui,sans-serif" font-size="19" font-weight="500">${subtitle}</text>
      <rect x="44" y="294" width="180" height="6" rx="3" fill="#ffffff" fill-opacity="0.5"/>
      <rect x="44" y="314" width="118" height="6" rx="3" fill="#ffffff" fill-opacity="0.28"/>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const BANNER_IMG = makeSvgDataUrl(
    "Vacation Banner",
    "640 × 400 · Identical SHA-256 verified",
    "#1d4ed8",
    "#7c3aed",
    "ORIGINAL COPY"
  );
  const SCREENSHOT_IMG = makeSvgDataUrl(
    "App Screenshot",
    "1920 × 1080 · ClearSpace Preview Capture",
    "#0f172a",
    "#0d9488",
    "PNG IMAGE"
  );
  const HERO_MOCK_IMG = makeSvgDataUrl(
    "Launch Keyframe",
    "2560 × 1440 · Product Showcase Asset",
    "#312e81",
    "#db2777",
    "DESIGN ASSET"
  );

  const TEXT_PREVIEWS = {
    "meeting_notes.txt": [
      "ClearSpace v3.1.1 — Weekly Sync Notes",
      "======================================",
      "",
      "1. Instant Search FTS5 trigram index hits sub-2ms on 120k files.",
      "2. Verified cross-folder duplicate compare (C: vs D:).",
      "3. Organizer safely renames collisions (screenshot_sample (1).png).",
      "4. Quarantine Vault supports 1-click Restore Batch.",
      "",
      "Next: Ship interactive landing page with real desktop UI preview.",
    ].join("\n"),
    "release_notes.md": [
      "# ClearSpace v3.1.1",
      "",
      "- Removed Demo Sandbox UI controls from production builds",
      "- Fixed macOS temporary directory safety guards",
      "- Published Windows Setup, Windows Portable, and macOS DMG",
    ].join("\n"),
    "project_manifest.json": JSON.stringify(
      {
        app: "ClearSpace",
        version: APP_VERSION,
        engine: "SQLite FTS5 (trigram)",
        safety: ["read-only-default", "no-symlink-follow", "quarantine-restore"],
      },
      null,
      2
    ),
  };

  const ARCHIVE_PREVIEWS = {
    "old_project_archive.zip": [
      { name: "src/index.html", size_label: "14.2 KB", is_dir: false },
      { name: "src/styles/main.css", size_label: "42.8 KB", is_dir: false },
      { name: "assets/hero_banner.png", size_label: "8.7 MB", is_dir: false },
      { name: "assets/raw_video.mp4", size_label: "412 MB", is_dir: false },
      { name: "docs/architecture.pdf", size_label: "2.4 MB", is_dir: false },
    ],
    "design_kit_v4.zip": [
      { name: "icons/outline/", size_label: "0 B", is_dir: true },
      { name: "figma/clearspace_v4.fig", size_label: "184 MB", is_dir: false },
      { name: "fonts/Manrope.ttf", size_label: "148 KB", is_dir: false },
      { name: "exports/mockups_4k.psd", size_label: "428 MB", is_dir: false },
    ],
    "design_kit_v4 (1).zip": [
      { name: "icons/outline/", size_label: "0 B", is_dir: true },
      { name: "figma/clearspace_v4.fig", size_label: "184 MB", is_dir: false },
      { name: "fonts/Manrope.ttf", size_label: "148 KB", is_dir: false },
      { name: "exports/mockups_4k.psd", size_label: "428 MB", is_dir: false },
    ],
  };

  const DEFAULT_ROOTS = [
    "C:\\Users\\alex\\Downloads",
    "C:\\Users\\alex\\Desktop",
    "C:\\Users\\alex\\Documents",
    "C:\\Users\\alex\\Pictures",
    "C:\\Users\\alex\\Videos",
    "D:\\Projects",
  ];

  // Determine initial theme from query parameter
  const params = new URLSearchParams(window.location.search);
  let theme = (params.get("theme") || "dark").toLowerCase() === "light" ? "Light" : "Dark";

  let settings = {
    large_file_mb: 50,
    old_download_days: 30,
    organize_by_date: false,
    ignore_extensions: ".lnk, .url, .crdownload, .part",
  };

  function makeFile(path, size, daysAgo, extra = {}) {
    const { parent, name } = splitPath(path);
    const ext = extOf(name);
    return {
      path,
      name,
      parent,
      drive: driveOf(path),
      size,
      mtime: NOW - daysAgo * DAY,
      extension: ext,
      category: catOf(ext),
      sha256: extra.sha256 || null,
      image: extra.image || null,
      temp: !!extra.temp,
      leftover: !!extra.leftover,
    };
  }

  // Initial realistic workstation file catalog
  let files = [
    // Downloads (messy + collision + duplicates + installers + old downloads)
    makeFile("C:\\Users\\alex\\Downloads\\ClearSpace-Windows-Setup.exe", 44 * MB, 2),
    makeFile("C:\\Users\\alex\\Downloads\\node-v22.14.0-x64.msi", 68 * MB, 46),
    makeFile("C:\\Users\\alex\\Downloads\\DockerDesktopInstaller.exe", 582 * MB, 95),
    makeFile("C:\\Users\\alex\\Downloads\\old_project_archive.zip", 425 * MB, 118),
    makeFile("C:\\Users\\alex\\Downloads\\design_kit_v4 (1).zip", 612 * MB, 52, { sha256: "3a71e0ff92bc41e8990a1234567890abcdef" }),
    makeFile("C:\\Users\\alex\\Downloads\\vacation_banner_copy.png", 8.7 * MB, 19, { sha256: "8f4b9c21d0e5aa3b1c2d3e4f5a6b7c8d9e0f", image: BANNER_IMG }),
    makeFile("C:\\Users\\alex\\Downloads\\screenshot_sample.png", 2.1 * MB, 4, { image: SCREENSHOT_IMG }),
    makeFile("C:\\Users\\alex\\Downloads\\Q4_Client_Invoice_2026.pdf", 2.4 * MB, 5),
    makeFile("C:\\Users\\alex\\Downloads\\meeting_notes.txt", 14 * 1024, 3),
    makeFile("C:\\Users\\alex\\Downloads\\podcast_ep42_master.mp3", 96 * MB, 41),
    makeFile("C:\\Users\\alex\\Downloads\\launch_teaser_cut.mp4", 318 * MB, 63),
    makeFile("C:\\Users\\alex\\Downloads\\product_deck_final_copy.pptx", 48 * MB, 27, { sha256: "b7c42a109f8e7d6c5b4a3f2e1d0c9b8a7f6e" }),
    makeFile("C:\\Users\\alex\\Downloads\\installer_cache_dump.tmp", 146 * MB, 14, { leftover: true }),
    makeFile("C:\\Users\\alex\\Downloads\\partial_download.crdownload", 82 * MB, 9, { leftover: true }),
    makeFile("C:\\Users\\alex\\Downloads\\project_manifest.json", 4200, 1),
    makeFile("C:\\Users\\alex\\Downloads\\ubuntu-24.04-netboot.iso", 1.85 * GB, 195),
    makeFile("C:\\Users\\alex\\Downloads\\Images\\screenshot_sample.png", 1.9 * MB, 24, { image: SCREENSHOT_IMG }),

    // Desktop
    makeFile("C:\\Users\\alex\\Desktop\\banner_backup (1).png", 8.7 * MB, 12, { sha256: "8f4b9c21d0e5aa3b1c2d3e4f5a6b7c8d9e0f", image: BANNER_IMG }),
    makeFile("C:\\Users\\alex\\Desktop\\release_notes.md", 6200, 1),
    makeFile("C:\\Users\\alex\\Desktop\\budget_forecast_2027.xlsx", 4.8 * MB, 16),
    makeFile("C:\\Users\\alex\\Desktop\\crash_report_old.dmp", 36 * MB, 33, { leftover: true }),

    // Documents
    makeFile("C:\\Users\\alex\\Documents\\vacation_banner.png", 8.7 * MB, 34, { sha256: "8f4b9c21d0e5aa3b1c2d3e4f5a6b7c8d9e0f", image: BANNER_IMG }),
    makeFile("C:\\Users\\alex\\Documents\\design_kit_v4.zip", 612 * MB, 88, { sha256: "3a71e0ff92bc41e8990a1234567890abcdef" }),
    makeFile("C:\\Users\\alex\\Documents\\product_deck_final.pptx", 48 * MB, 72, { sha256: "b7c42a109f8e7d6c5b4a3f2e1d0c9b8a7f6e" }),
    makeFile("C:\\Users\\alex\\Documents\\annual_tax_invoice.pdf", 1.1 * MB, 140),
    makeFile("C:\\Users\\alex\\Documents\\personal_resume_2026.docx", 340 * 1024, 22),
    makeFile("C:\\Users\\alex\\Documents\\Finance\\Q4_Revenue_Summary.xlsx", 12.6 * MB, 6),
    makeFile("C:\\Users\\alex\\Documents\\Backups\\invoice_archive_2025.zip", 184 * MB, 410),

    // Pictures
    makeFile("C:\\Users\\alex\\Pictures\\launch_keyframe.png", 14.2 * MB, 11, { image: HERO_MOCK_IMG }),
    makeFile("C:\\Users\\alex\\Pictures\\Trips\\coastal_sunset_raw.heic", 26.4 * MB, 128),
    makeFile("C:\\Users\\alex\\Pictures\\Trips\\mountain_panorama.jpg", 18.8 * MB, 210),

    // Videos
    makeFile("C:\\Users\\alex\\Videos\\launch_demo_4k.mp4", 1.42 * GB, 5),
    makeFile("C:\\Users\\alex\\Videos\\Projects\\keynote_recording.mov", 2.34 * GB, 82),
    makeFile("C:\\Users\\alex\\Videos\\Projects\\tutorial_clip_raw.mkv", 890 * MB, 155),
    makeFile("C:\\Users\\alex\\Videos\\Projects\\screen_capture_draft.webm", 164 * MB, 28),

    // D:\Projects (enables cross-drive compare & D: instant search)
    makeFile("D:\\Projects\\ClearSpace\\dist\\bundle_backup.zip", 1.15 * GB, 390),
    makeFile("D:\\Projects\\Assets\\vacation_banner_mirror.png", 8.7 * MB, 15, { sha256: "8f4b9c21d0e5aa3b1c2d3e4f5a6b7c8d9e0f", image: BANNER_IMG }),
    makeFile("D:\\Projects\\Assets\\design_kit_mirror.zip", 612 * MB, 40, { sha256: "3a71e0ff92bc41e8990a1234567890abcdef" }),
    makeFile("D:\\Projects\\Media\\studio_ambience.flac", 248 * MB, 260),
    makeFile("D:\\Projects\\Media\\demo_voiceover.wav", 142 * MB, 18),
    makeFile("D:\\Projects\\Legacy\\old_installer_v1.bak", 74 * MB, 440, { leftover: true }),
    makeFile("D:\\Projects\\Logs\\worker_debug.log", 2.9 * MB, 3),
    makeFile("D:\\Projects\\Config\\README_deploy.md", 12 * 1024, 62),
  ];

  // Separate temp files for Space Recovery
  let tempFiles = [
    makeFile("C:\\Users\\alex\\AppData\\Local\\Temp\\win_update_pkg.tmp", 640 * MB, 6, { temp: true }),
    makeFile("C:\\Users\\alex\\AppData\\Local\\Temp\\pyinstaller_cache_99.tmp", 285 * MB, 4, { temp: true }),
    makeFile("C:\\Users\\alex\\AppData\\Local\\Temp\\browser_gpu_shader.tmp", 192 * MB, 11, { temp: true }),
  ];

  let devCaches = [
    { id: "npm", name: "npm Cache", path: "C:\\Users\\alex\\AppData\\Local\\npm-cache", size: 1.42 * GB, file_count: 14820, description: "Downloaded npm tarballs — safely re-downloaded as needed." },
    { id: "pnpm", name: "pnpm Store", path: "C:\\Users\\alex\\AppData\\Local\\pnpm\\store", size: 1.85 * GB, file_count: 22410, description: "Content-addressable package store cache." },
    { id: "pip", name: "pip Cache", path: "C:\\Users\\alex\\AppData\\Local\\pip\\Cache", size: 840 * MB, file_count: 3120, description: "Cached Python wheels and source distributions." },
    { id: "playwright", name: "Playwright Browsers", path: "C:\\Users\\alex\\AppData\\Local\\ms-playwright", size: 620 * MB, file_count: 980, description: "Headless browser binaries for automated testing." },
  ];

  const junctions = [
    { name: ".cache", path: "C:\\Users\\alex\\.cache", target: "D:\\Migrated\\.cache" },
    { name: "Android", path: "C:\\Users\\alex\\AppData\\Local\\Android", target: "D:\\Migrated\\Android" },
  ];

  let drives = [
    { mount: "C:\\", label: "C:", total_bytes: 476 * GB, used_bytes: 318 * GB, free_bytes: 158 * GB, percent: 66.8 },
    { mount: "D:\\", label: "D:", total_bytes: 931 * GB, used_bytes: 512 * GB, free_bytes: 419 * GB, percent: 55.0 },
  ];

  let scanHistory = [
    { timestamp: NOW - 45 * DAY, free_bytes: 94 * GB, recoverable_bytes: 28 * GB },
    { timestamp: NOW - 35 * DAY, free_bytes: 108 * GB, recoverable_bytes: 24 * GB },
    { timestamp: NOW - 26 * DAY, free_bytes: 121 * GB, recoverable_bytes: 22 * GB },
    { timestamp: NOW - 19 * DAY, free_bytes: 118 * GB, recoverable_bytes: 25 * GB },
    { timestamp: NOW - 12 * DAY, free_bytes: 136 * GB, recoverable_bytes: 19 * GB },
    { timestamp: NOW - 5 * DAY, free_bytes: 149 * GB, recoverable_bytes: 17 * GB },
    { timestamp: NOW - 0.1 * DAY, free_bytes: 158 * GB, recoverable_bytes: 16.4 * GB },
  ];

  let nextQId = 4;
  let quarantineItems = [
    {
      id: 1,
      batch_id: "batch-q-101",
      timestamp: NOW - 2 * DAY,
      operation_type: "quarantine",
      original_path: "C:\\Users\\alex\\Downloads\\stale_setup_v2.exe",
      current_path: "C:\\Users\\alex\\.clearspace\\quarantine\\stale_setup_v2.exe",
      file_size: 148 * MB,
      status: "quarantined",
      restored_at: null,
      notes: "Old installer moved safely to Quarantine Vault",
    },
    {
      id: 2,
      batch_id: "batch-org-202",
      timestamp: NOW - 1.2 * DAY,
      operation_type: "organize",
      original_path: "C:\\Users\\alex\\Downloads\\invoice_september.pdf",
      current_path: "C:\\Users\\alex\\Downloads\\Documents\\invoice_september.pdf",
      file_size: 1.8 * MB,
      status: "organized",
      restored_at: null,
      notes: "Organized into Documents folder",
    },
    {
      id: 3,
      batch_id: "batch-org-202",
      timestamp: NOW - 1.2 * DAY,
      operation_type: "organize",
      original_path: "C:\\Users\\alex\\Downloads\\team_photo_2026.jpg",
      current_path: "C:\\Users\\alex\\Downloads\\Images\\team_photo_2026.jpg",
      file_size: 4.6 * MB,
      status: "organized",
      restored_at: null,
      notes: "Organized into Images folder",
    },
  ];

  let nextActId = 5;
  let activities = [
    { id: 4, timestamp: NOW - 0.1 * DAY, action_type: "Scan", summary: "Computer scan completed: 43 files analyzed (sample workspace)", file_count: 43, bytes_label: "16.4 GB", status: "completed" },
    { id: 3, timestamp: NOW - 1.2 * DAY, action_type: "Organize", summary: "Organized 2 file(s) safely into category folders", file_count: 2, bytes_label: "6.4 MB", status: "completed" },
    { id: 2, timestamp: NOW - 2 * DAY, action_type: "Quarantine", summary: "Moved stale_setup_v2.exe to Quarantine Vault", file_count: 1, bytes_label: "148 MB", status: "completed" },
    { id: 1, timestamp: NOW - 3 * DAY, action_type: "Search Index", summary: "Indexed 43 sample items into FTS5 search database in 0.12s", file_count: 43, bytes_label: "—", status: "completed" },
  ];

  let hasScan = true;
  let cachedAt = NOW - 120;
  let lastDupScopeLabel = "";
  let crossFilter = null; // { a, b }
  let lastOrgActions = [];
  let indexReady = true;
  let lastIndexedAt = NOW - 180;
  let scanTimer = null;

  const scanStatus = {
    busy: false,
    task: "",
    phase: "Idle",
    detail: "",
    progress: 1.0,
    files_scanned: files.length,
    bytes_scanned: files.reduce((s, f) => s + f.size, 0),
    bytes_label: fmtBytes(files.reduce((s, f) => s + f.size, 0)),
    errors_count: 0,
    last_error: null,
    finished_seq: 1,
  };

  function logActivity(actionType, summary, fileCount, bytesAffected, status = "completed") {
    activities.unshift({
      id: nextActId++,
      timestamp: Date.now() / 1000,
      action_type: actionType,
      summary,
      file_count: fileCount,
      bytes_label: bytesAffected > 0 ? fmtBytes(bytesAffected) : "—",
      status,
    });
  }

  function computeDuplicateGroups() {
    const byHash = new Map();
    for (const f of files) {
      if (!f.sha256) continue;
      if (!byHash.has(f.sha256)) byHash.set(f.sha256, []);
      byHash.get(f.sha256).push(f);
    }
    const groups = [];
    for (const [sha, list] of byHash.entries()) {
      if (list.length < 2) continue;
      if (crossFilter) {
        const hasA = list.some((f) => isInside(f.path, crossFilter.a));
        const hasB = list.some((f) => isInside(f.path, crossFilter.b));
        if (!hasA || !hasB) continue;
      }
      const sorted = [...list].sort((a, b) => a.mtime - b.mtime);
      groups.push({
        sha256: sha,
        size: sorted[0].size,
        recoverable_bytes: sorted[0].size * (sorted.length - 1),
        copies_count: sorted.length - 1,
        files: sorted.map((f, idx) => ({
          name: f.name,
          path: f.path,
          parent: f.parent,
          size: f.size,
          size_label: fmtBytes(f.size),
          mtime: f.mtime,
          mtime_label: fmtTime(f.mtime),
          is_original: idx === 0,
        })),
      });
    }
    groups.sort((a, b) => b.recoverable_bytes - a.recoverable_bytes);
    return groups;
  }

  function computeRecoveryCandidates() {
    const seen = new Set();
    const cands = [];
    const add = (f, reason_category, reason_detail) => {
      const k = normKey(f.path);
      if (seen.has(k)) return;
      seen.add(k);
      cands.push({
        name: f.name,
        path: f.path,
        parent: f.parent,
        size: f.size,
        size_label: fmtBytes(f.size),
        mtime_label: fmtTime(f.mtime),
        reason_category,
        reason_detail,
      });
    };

    // 1. Duplicate copies (never originals)
    for (const g of computeDuplicateGroups()) {
      for (const df of g.files) {
        if (df.is_original) continue;
        add(df, "Duplicate Copies", `Exact SHA-256 copy (${g.sha256.slice(0, 10)}…)`);
      }
    }
    // 2. Temporary files
    for (const tf of tempFiles) {
      add(tf, "Temporary Files", "Temporary file in Temp folder");
    }
    // 3. Old installers
    for (const f of files) {
      if (f.category === "Installers" && f.size > 10 * MB) {
        add(f, "Old Installers", "Installer package in Downloads");
      }
    }
    // 4. Safe leftovers
    for (const f of files) {
      if (f.leftover) {
        add(f, "Safe Leftovers", `Leftover ${f.extension} file`);
      }
    }
    // 5. Large unused downloads
    for (const f of files) {
      if (
        isInside(f.path, "C:\\Users\\alex\\Downloads") &&
        f.size >= 25 * MB &&
        NOW - f.mtime >= settings.old_download_days * DAY &&
        f.category !== "Documents"
      ) {
        const days = Math.floor((NOW - f.mtime) / DAY);
        add(f, "Large Unused Downloads", `Unused download (${days} days old)`);
      }
    }
    cands.sort((a, b) => b.size - a.size);
    return {
      cands,
      total_recoverable: cands.reduce((s, c) => s + c.size, 0),
    };
  }

  function computeCategories() {
    const map = {};
    for (const c of CATEGORIES) map[c] = { bytes: 0, count: 0 };
    for (const f of files) {
      const cat = map[f.category] ? f.category : "Other";
      map[cat].bytes += f.size;
      map[cat].count += 1;
    }
    const total = Math.max(1, files.reduce((s, f) => s + f.size, 0));
    return CATEGORIES.map((category) => ({
      category,
      bytes: map[category].bytes,
      label: fmtBytes(map[category].bytes),
      count: map[category].count,
      percent: Number(((map[category].bytes / total) * 100).toFixed(1)),
    })).sort((a, b) => b.bytes - a.bytes);
  }

  function computeExtensions() {
    const map = new Map();
    for (const f of files) {
      const ext = f.extension || "(none)";
      const cur = map.get(ext) || { ext, bytes: 0, count: 0 };
      cur.bytes += f.size;
      cur.count += 1;
      map.set(ext, cur);
    }
    const total = Math.max(1, files.reduce((s, f) => s + f.size, 0));
    return [...map.values()]
      .sort((a, b) => b.bytes - a.bytes)
      .map((e) => ({
        ext: e.ext,
        bytes: e.bytes,
        label: fmtBytes(e.bytes),
        size_label: fmtBytes(e.bytes),
        count: e.count,
        percent: Number(((e.bytes / total) * 100).toFixed(1)),
      }));
  }

  function computeFolderStats() {
    const map = new Map();
    for (const f of files) {
      const key = normKey(f.parent);
      const cur = map.get(key) || {
        path: f.parent,
        name: splitPath(f.parent).name || f.parent,
        total_bytes: 0,
        file_count: 0,
        mtime: 0,
      };
      cur.total_bytes += f.size;
      cur.file_count += 1;
      if (f.mtime > cur.mtime) cur.mtime = f.mtime;
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.total_bytes - a.total_bytes);
  }

  function runSimulatedScan(task, phases, onDone) {
    if (scanStatus.busy) return { ok: false, error: "A scan is already running. Cancel it first." };
    scanStatus.busy = true;
    scanStatus.task = task;
    scanStatus.last_error = null;
    scanStatus.progress = 0.08;
    scanStatus.phase = phases[0];
    scanStatus.detail = "Inspecting safely (read-only)…";

    let step = 0;
    const totalSteps = phases.length;
    scanTimer = setInterval(() => {
      step++;
      if (step >= totalSteps) {
        clearInterval(scanTimer);
        scanTimer = null;
        if (onDone) onDone();
        scanStatus.busy = false;
        scanStatus.progress = 1.0;
        scanStatus.finished_seq += 1;
        return;
      }
      scanStatus.phase = phases[step];
      scanStatus.progress = Math.min(0.95, (step + 1) / (totalSteps + 0.2));
      scanStatus.files_scanned = Math.round(files.length * scanStatus.progress);
      scanStatus.bytes_scanned = Math.round(files.reduce((s, f) => s + f.size, 0) * scanStatus.progress);
      scanStatus.bytes_label = fmtBytes(scanStatus.bytes_scanned);
      scanStatus.detail = `${scanStatus.files_scanned} files  •  ${scanStatus.bytes_label}  •  read-only`;
    }, 280);

    return { ok: true, task };
  }

  function getSearchStatus() {
    const driveMap = new Map();
    for (const f of files) {
      driveMap.set(f.drive, (driveMap.get(f.drive) || 0) + 1);
    }
    return {
      ready: indexReady,
      total_entries: indexReady ? files.length : 0,
      total_files: indexReady ? files.length : 0,
      total_dirs: indexReady ? computeFolderStats().length : 0,
      last_indexed_at: indexReady ? new Date(lastIndexedAt * 1000).toISOString() : "",
      last_indexed_label: indexReady ? fmtTime(lastIndexedAt) : "",
      elapsed_seconds: 0.12,
      roots: DEFAULT_ROOTS,
      drives: [...driveMap.entries()].sort().map(([drive, count]) => ({ drive, count })),
    };
  }

  function getDashboardData(driveMount) {
    const selected =
      drives.find((d) => normKey(d.mount) === normKey(driveMount || "C:\\")) || drives[0];
    const groups = computeDuplicateGroups();
    const { cands, total_recoverable } = computeRecoveryCandidates();
    const dupCopies = groups.reduce((s, g) => s + g.copies_count, 0);
    const dupBytes = groups.reduce((s, g) => s + g.recoverable_bytes, 0);
    const largeThreshold = settings.large_file_mb * MB;
    const largeCount = files.filter((f) => f.size >= largeThreshold).length;
    const totalBytes = files.reduce((s, f) => s + f.size, 0);

    const insights = [];
    if (dupCopies > 0) {
      insights.push({
        kind: "amber",
        text: `${dupCopies} exact SHA-256 duplicate copy file(s) can reclaim ${fmtBytes(dupBytes)}.`,
        action_label: "Review Duplicates",
        route: "duplicates",
      });
    }
    if (devCaches.length > 0) {
      const top = [...devCaches].sort((a, b) => b.size - a.size)[0];
      insights.push({
        kind: "blue",
        text: `Largest dev cache: ${top.name} is using ${fmtBytes(top.size)}.`,
        action_label: "Inspect Caches",
        route: "recovery",
      });
    }
    if (selected.percent >= 65) {
      insights.push({
        kind: "green",
        text: `${selected.label} has ${fmtBytes(total_recoverable)} of safe cleanup candidates ready to review.`,
        action_label: "Recover Space",
        route: "recovery",
      });
    }

    return {
      demo_mode: false,
      has_scan: hasScan,
      cached_at_label: hasScan && cachedAt ? fmtTime(cachedAt) : "",
      insights: insights.slice(0, 3),
      drives: drives.map((d) => ({
        mount: d.mount,
        label: d.label,
        total_label: fmtBytes(d.total_bytes),
        free_label: fmtBytes(d.free_bytes),
        percent: Number(d.percent.toFixed(1)),
      })),
      drive: {
        mount: selected.mount,
        label: selected.label,
        total_bytes: selected.total_bytes,
        total_label: fmtBytes(selected.total_bytes),
        used_bytes: selected.used_bytes,
        used_label: fmtBytes(selected.used_bytes),
        free_bytes: selected.free_bytes,
        free_label: fmtBytes(selected.free_bytes),
        percent: Number(selected.percent.toFixed(1)),
      },
      kpis: {
        duplicate_count: dupCopies,
        duplicate_caption: dupCopies ? `${fmtBytes(dupBytes)} in extra copies` : "No duplicates found",
        large_count: largeCount,
        large_caption: `>= ${settings.large_file_mb} MB in user folders`,
        recoverable_bytes: hasScan ? total_recoverable : 0,
        recoverable_label: fmtBytes(hasScan ? total_recoverable : 0),
        recoverable_caption: hasScan ? `${cands.length} candidate(s) • no double-count` : "Run a scan to inspect",
        files_scanned: hasScan ? files.length : 0,
        files_caption: hasScan ? `In 0.4s • ${fmtBytes(totalBytes)}` : "No scan yet",
      },
      categories: hasScan ? computeCategories() : [],
      activities: activities.slice(0, 8).map((a) => ({
        ...a,
        timestamp: fmtTime(a.timestamp),
      })),
      scan_history: scanHistory.map((h) => ({
        timestamp: fmtTime(h.timestamp),
        free_bytes: h.free_bytes,
        free_label: fmtBytes(h.free_bytes),
        recoverable_bytes: h.recoverable_bytes,
        recoverable_label: fmtBytes(h.recoverable_bytes),
      })),
      quarantine_count: quarantineItems.filter((q) => q.status === "quarantined").length,
    };
  }

  function showLocalPreviewToast(message) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast toast-info";
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  const bridge = {
    async get_bootstrap() {
      return {
        app_name: "ClearSpace",
        app_version: APP_VERSION,
        platform_info: {
          os: "windows",
          trash_name: "Windows Recycle Bin",
          explorer_name: "Explorer",
          default_drive: "C:\\",
          github_repo: GITHUB_REPO,
        },
        theme,
        demo_mode: false,
        demo_dir: "",
        default_roots: DEFAULT_ROOTS,
        settings: { ...settings },
        scan_status: { ...scanStatus },
        search_status: getSearchStatus(),
        dashboard: getDashboardData("C:\\"),
      };
    },

    async set_theme(mode) {
      theme = String(mode).toLowerCase() === "dark" ? "Dark" : "Light";
      return { ok: true, theme };
    },

    async get_settings() {
      return { ...settings };
    },

    async update_settings(patch) {
      settings = { ...settings, ...patch };
      return { ok: true, settings: { ...settings } };
    },

    async clear_scan_cache() {
      hasScan = false;
      cachedAt = null;
      return { ok: true, message: "Cached scan data cleared (click Scan Computer to reload)." };
    },

    async get_scan_status() {
      return { ...scanStatus };
    },

    async cancel_scan() {
      if (scanTimer) {
        clearInterval(scanTimer);
        scanTimer = null;
        scanStatus.busy = false;
        scanStatus.phase = "Cancelled";
        scanStatus.finished_seq += 1;
        return { ok: true };
      }
      return { ok: false };
    },

    async start_full_scan() {
      return runSimulatedScan(
        "full_scan",
        [
          "Scanning user folders…",
          "Checking NTFS junctions safely…",
          "Hashing duplicate candidates (SHA-256)…",
          "Calculating deduplicated recovery…",
        ],
        () => {
          hasScan = true;
          cachedAt = Date.now() / 1000;
          lastDupScopeLabel = "";
          crossFilter = null;
          const { total_recoverable } = computeRecoveryCandidates();
          const dups = computeDuplicateGroups().reduce((s, g) => s + g.copies_count, 0);
          scanHistory.push({
            timestamp: cachedAt,
            free_bytes: drives[0].free_bytes,
            recoverable_bytes: total_recoverable,
          });
          logActivity(
            "Scan",
            `Computer scan completed: ${files.length} files, ${dups} duplicate(s), ${fmtBytes(total_recoverable)} recoverable`,
            files.length,
            total_recoverable
          );
        }
      );
    },

    async start_duplicate_scan() {
      return runSimulatedScan(
        "duplicate_scan",
        ["Grouping files by exact size…", "Computing partial hashes…", "Verifying full SHA-256…"],
        () => {
          lastDupScopeLabel = "";
          crossFilter = null;
          const groups = computeDuplicateGroups();
          const copies = groups.reduce((s, g) => s + g.copies_count, 0);
          logActivity("Duplicate Scan", `Found ${groups.length} duplicate group(s) (${copies} extra copies)`, copies, 0);
        }
      );
    },

    async start_cross_folder_duplicate_scan(folderA, folderB) {
      return runSimulatedScan(
        "cross_dup_scan",
        [`Scanning ${folderA}…`, `Comparing against ${folderB}…`, "Matching SHA-256 digests…"],
        () => {
          crossFilter = { a: folderA, b: folderB };
          lastDupScopeLabel = `Cross-folder: ${splitPath(folderA).name || folderA} ↔ ${splitPath(folderB).name || folderB}`;
        }
      );
    },

    async start_recovery_scan() {
      return runSimulatedScan(
        "recovery_scan",
        ["Checking duplicate copies…", "Scanning temporary files…", "Inspecting dev caches…"],
        () => {
          hasScan = true;
          cachedAt = Date.now() / 1000;
        }
      );
    },

    async start_search_index_build() {
      return runSimulatedScan(
        "search_index",
        ["Scanning drives…", "Building SQLite FTS5 trigram table…", "Optimizing index…"],
        () => {
          indexReady = true;
          lastIndexedAt = Date.now() / 1000;
          logActivity("Search Index", `Indexed ${files.length} sample items into FTS5 search database`, files.length, 0);
        }
      );
    },

    async get_dashboard_data(driveMount) {
      return getDashboardData(driveMount);
    },

    async get_treemap_data(folderPath) {
      if (!hasScan) return { has_scan: false, nodes: [], breadcrumbs: [], junctions: [], total_label: "0 B" };
      if (!folderPath) {
        const nodes = DEFAULT_ROOTS.map((r) => {
          const matching = files.filter((f) => isInside(f.path, r));
          const sz = matching.reduce((s, f) => s + f.size, 0);
          return {
            kind: "folder",
            name: splitPath(r).name || r,
            path: r,
            size: sz,
            size_label: fmtBytes(sz),
            file_count: matching.length,
            category: "Folders",
          };
        })
          .filter((n) => n.size > 0)
          .sort((a, b) => b.size - a.size);
        const total = Math.max(1, nodes.reduce((s, n) => s + n.size, 0));
        nodes.forEach((n) => {
          n.percent = Number(((n.size / total) * 100).toFixed(1));
        });
        return {
          has_scan: true,
          current_path: null,
          total_bytes: nodes.reduce((s, n) => s + n.size, 0),
          total_label: fmtBytes(nodes.reduce((s, n) => s + n.size, 0)),
          breadcrumbs: [{ label: "All Scanned Folders", path: "" }],
          nodes,
          junctions,
        };
      }

      const tNorm = normKey(folderPath);
      const childDirs = new Map();
      const directFiles = [];
      for (const f of files) {
        if (!isInside(f.path, folderPath)) continue;
        if (normKey(f.parent) === tNorm) {
          directFiles.push(f);
        } else {
          const rel = f.path.slice(folderPath.replace(/\\+$/, "").length + 1);
          const first = rel.split("\\")[0];
          const childPath = folderPath.replace(/\\+$/, "") + "\\" + first;
          const ck = normKey(childPath);
          const rec = childDirs.get(ck) || { path: childPath, name: first, size: 0, file_count: 0 };
          rec.size += f.size;
          rec.file_count += 1;
          childDirs.set(ck, rec);
        }
      }
      const nodes = [
        ...[...childDirs.values()].map((d) => ({
          kind: "folder",
          name: d.name,
          path: d.path,
          size: d.size,
          size_label: fmtBytes(d.size),
          file_count: d.file_count,
          category: "Folders",
        })),
        ...directFiles.map((f) => ({
          kind: "file",
          name: f.name,
          path: f.path,
          size: f.size,
          size_label: fmtBytes(f.size),
          file_count: 1,
          category: f.category,
        })),
      ].sort((a, b) => b.size - a.size);
      const totalRaw = nodes.reduce((s, n) => s + n.size, 0);
      const totalDiv = Math.max(1, totalRaw);
      nodes.forEach((n) => {
        n.percent = Number(((n.size / totalDiv) * 100).toFixed(1));
      });
      return {
        has_scan: true,
        current_path: folderPath,
        total_bytes: totalRaw,
        total_label: fmtBytes(totalRaw),
        breadcrumbs: [
          { label: "All Scanned Folders", path: "" },
          { label: splitPath(folderPath).name || folderPath, path: folderPath },
        ],
        nodes,
        junctions,
      };
    },

    async get_analyzer_data(tab = "files", sortBy = "size", desc = true, query = "", page = 0, pageSize = 50) {
      if (!hasScan) {
        return {
          has_scan: false,
          demo_mode: false,
          categories: [],
          top_extensions: [],
          items: [],
          junction_count: 0,
          total_items: 0,
          page: 0,
          max_page: 0,
          page_size: pageSize,
          total_bytes_label: "0 B",
          total_files: 0,
        };
      }
      const totalBytes = Math.max(1, files.reduce((s, f) => s + f.size, 0));
      const q = String(query || "").trim().toLowerCase();
      let items = [];

      if (tab === "folders") {
        let folders = computeFolderStats();
        if (q) folders = folders.filter((d) => d.path.toLowerCase().includes(q));
        folders.sort((a, b) => {
          const cmp = sortBy === "name" ? a.name.localeCompare(b.name) : sortBy === "mtime" ? a.mtime - b.mtime : a.total_bytes - b.total_bytes;
          return desc ? -cmp : cmp;
        });
        items = folders.map((d) => ({
          name: d.name,
          path: d.path,
          parent: splitPath(d.path).parent,
          size: d.total_bytes,
          size_label: fmtBytes(d.total_bytes),
          file_count: d.file_count,
          mtime_label: fmtTime(d.mtime),
          percent: Number(((d.total_bytes / totalBytes) * 100).toFixed(1)),
        }));
      } else if (tab === "types") {
        let exts = computeExtensions();
        if (q) exts = exts.filter((e) => e.ext.toLowerCase().includes(q));
        exts.sort((a, b) => {
          const cmp = sortBy === "name" ? a.ext.localeCompare(b.ext) : sortBy === "mtime" ? a.count - b.count : a.bytes - b.bytes;
          return desc ? -cmp : cmp;
        });
        items = exts;
      } else {
        let list = [...files];
        if (q) list = list.filter((f) => f.name.toLowerCase().includes(q) || f.parent.toLowerCase().includes(q));
        list.sort((a, b) => {
          const cmp = sortBy === "name" ? a.name.localeCompare(b.name) : sortBy === "mtime" ? a.mtime - b.mtime : a.size - b.size;
          return desc ? -cmp : cmp;
        });
        items = list.map((f) => ({
          name: f.name,
          path: f.path,
          parent: f.parent,
          size: f.size,
          size_label: fmtBytes(f.size),
          category: f.category,
          extension: f.extension,
          mtime_label: fmtTime(f.mtime),
        }));
      }

      const maxPage = Math.max(0, Math.floor((items.length - 1) / pageSize));
      const curPage = Math.max(0, Math.min(page, maxPage));
      return {
        has_scan: true,
        demo_mode: false,
        roots: DEFAULT_ROOTS,
        total_bytes_label: fmtBytes(files.reduce((s, f) => s + f.size, 0)),
        total_files: files.length,
        skipped_errors: 0,
        junction_count: junctions.length,
        elapsed_seconds: 0.42,
        categories: computeCategories(),
        top_extensions: computeExtensions().slice(0, 8),
        items: items.slice(curPage * pageSize, (curPage + 1) * pageSize),
        total_items: items.length,
        page: curPage,
        max_page: maxPage,
        page_size: pageSize,
      };
    },

    async get_charts_data() {
      if (!hasScan || files.length === 0) {
        return {
          has_scan: false,
          total_bytes: 0,
          total_label: "0 B",
          total_files: 0,
          sunburst: [],
          age_buckets: [],
          size_buckets: [],
          top_folders: [],
        };
      }
      const totalBytes = files.reduce((s, f) => s + f.size, 0);
      const totalDiv = Math.max(1, totalBytes);
      const ageDefs = [
        ["7d", "< 7 days", 7 * DAY],
        ["30d", "7–30 days", 30 * DAY],
        ["6m", "1–6 months", 180 * DAY],
        ["1y", "6–12 months", 365 * DAY],
        ["old", "> 1 year", Infinity],
      ];
      const sizeDefs = [
        ["xs", "< 100 KB", 100 * 1024],
        ["sm", "100 KB–1 MB", MB],
        ["md", "1–10 MB", 10 * MB],
        ["lg", "10–100 MB", 100 * MB],
        ["xl", "> 100 MB", Infinity],
      ];
      const ageTotals = ageDefs.map(() => [0, 0]);
      const sizeTotals = sizeDefs.map(() => [0, 0]);
      const catExt = {};
      const catSum = {};
      for (const c of CATEGORIES) {
        catExt[c] = {};
        catSum[c] = { bytes: 0, count: 0 };
      }

      for (const f of files) {
        const cat = catSum[f.category] ? f.category : "Other";
        catSum[cat].bytes += f.size;
        catSum[cat].count += 1;
        const ext = f.extension || "(none)";
        if (!catExt[cat][ext]) catExt[cat][ext] = { bytes: 0, count: 0 };
        catExt[cat][ext].bytes += f.size;
        catExt[cat][ext].count += 1;

        const age = Math.max(0, NOW - f.mtime);
        for (let i = 0; i < ageDefs.length; i++) {
          if (age < ageDefs[i][2]) {
            ageTotals[i][0] += f.size;
            ageTotals[i][1] += 1;
            break;
          }
        }
        for (let i = 0; i < sizeDefs.length; i++) {
          if (f.size < sizeDefs[i][2]) {
            sizeTotals[i][0] += f.size;
            sizeTotals[i][1] += 1;
            break;
          }
        }
      }

      const sunburst = [...CATEGORIES]
        .sort((a, b) => catSum[b].bytes - catSum[a].bytes)
        .filter((c) => catSum[c].bytes > 0)
        .map((c) => ({
          category: c,
          bytes: catSum[c].bytes,
          label: fmtBytes(catSum[c].bytes),
          count: catSum[c].count,
          percent: Number(((catSum[c].bytes / totalDiv) * 100).toFixed(1)),
          children: Object.entries(catExt[c])
            .sort((a, b) => b[1].bytes - a[1].bytes)
            .slice(0, 4)
            .map(([ext, v]) => ({
              ext,
              bytes: v.bytes,
              label: fmtBytes(v.bytes),
              count: v.count,
              percent: Number(((v.bytes / totalDiv) * 100).toFixed(1)),
            })),
        }));

      return {
        has_scan: true,
        total_bytes: totalBytes,
        total_label: fmtBytes(totalBytes),
        total_files: files.length,
        sunburst,
        age_buckets: ageDefs.map(([key, label], i) => ({
          key,
          label,
          bytes: ageTotals[i][0],
          size_label: fmtBytes(ageTotals[i][0]),
          count: ageTotals[i][1],
          percent: Number(((ageTotals[i][0] / totalDiv) * 100).toFixed(1)),
        })),
        size_buckets: sizeDefs.map(([key, label], i) => ({
          key,
          label,
          bytes: sizeTotals[i][0],
          size_label: fmtBytes(sizeTotals[i][0]),
          count: sizeTotals[i][1],
          percent: Number(((sizeTotals[i][0] / totalDiv) * 100).toFixed(1)),
        })),
        top_folders: computeFolderStats()
          .slice(0, 8)
          .map((d) => ({
            name: d.name,
            path: d.path,
            bytes: d.total_bytes,
            size_label: fmtBytes(d.total_bytes),
            file_count: d.file_count,
            percent: Number(((d.total_bytes / totalDiv) * 100).toFixed(1)),
          })),
      };
    },

    async get_duplicates_data() {
      const groups = computeDuplicateGroups();
      return {
        has_scan: hasScan || Boolean(lastDupScopeLabel),
        scope_label: lastDupScopeLabel,
        group_count: groups.length,
        total_copies: groups.reduce((s, g) => s + g.copies_count, 0),
        total_recoverable: groups.reduce((s, g) => s + g.recoverable_bytes, 0),
        total_recoverable_label: fmtBytes(groups.reduce((s, g) => s + g.recoverable_bytes, 0)),
        groups: groups.map((g, i) => ({
          index: i + 1,
          sha256: g.sha256,
          sha256_short: g.sha256.slice(0, 16),
          size: g.size,
          size_label: fmtBytes(g.size),
          recoverable_bytes: g.recoverable_bytes,
          recoverable_label: fmtBytes(g.recoverable_bytes),
          files: g.files,
        })),
        truncated: false,
      };
    },

    async get_organizer_preview(targetKey = "Downloads", customPath = null) {
      const folder = targetKey === "Custom" && customPath ? customPath : `C:\\Users\\alex\\${targetKey}`;
      const fNorm = normKey(folder);
      const ignoreSet = new Set(
        String(settings.ignore_extensions || "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
          .map((s) => (s.startsWith(".") ? s : "." + s))
      );
      const actions = [];
      const counts = {};

      for (const f of files) {
        if (normKey(f.parent) !== fNorm) continue;
        if (ignoreSet.has(f.extension)) continue;
        const cat = f.category || "Other";
        let destDir = `${folder}\\${cat}`;
        if (settings.organize_by_date) {
          const d = new Date(f.mtime * 1000);
          destDir += `\\${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        }
        let destName = f.name;
        let willRename = false;
        const candidatePath = `${destDir}\\${destName}`;
        if (files.some((other) => normKey(other.path) === normKey(candidatePath))) {
          const dot = f.name.lastIndexOf(".");
          destName = dot >= 0 ? `${f.name.slice(0, dot)} (1)${f.name.slice(dot)}` : `${f.name} (1)`;
          willRename = true;
        }
        counts[cat] = (counts[cat] || 0) + 1;
        actions.push({
          source_path: f.path,
          source_name: f.name,
          destination_path: `${destDir}\\${destName}`,
          destination_name: destName,
          category: cat,
          size: f.size,
          size_label: fmtBytes(f.size),
          will_rename: willRename,
        });
      }

      lastOrgActions = actions;
      const totalBytes = actions.reduce((s, a) => s + a.size, 0);
      return {
        ok: true,
        target_path: folder,
        category_counts: CATEGORIES.filter((c) => counts[c]).map((category) => ({ category, count: counts[category] })),
        total_bytes: totalBytes,
        total_bytes_label: fmtBytes(totalBytes),
        rename_count: actions.filter((a) => a.will_rename).length,
        actions,
      };
    },

    async execute_organizer(selectedSources) {
      const sel = new Set((selectedSources || []).map(normKey));
      const batchId = `batch-org-${Date.now()}`;
      let moved = 0;
      let totalB = 0;
      for (const a of lastOrgActions) {
        if (!sel.has(normKey(a.source_path))) continue;
        const f = files.find((x) => normKey(x.path) === normKey(a.source_path));
        if (!f) continue;
        quarantineItems.unshift({
          id: nextQId++,
          batch_id: batchId,
          timestamp: Date.now() / 1000,
          operation_type: "organize",
          original_path: f.path,
          current_path: a.destination_path,
          file_size: f.size,
          status: "organized",
          restored_at: null,
          notes: `Organized into ${a.category}`,
        });
        f.path = a.destination_path;
        const sp = splitPath(a.destination_path);
        f.parent = sp.parent;
        f.name = sp.name;
        moved++;
        totalB += f.size;
      }
      lastOrgActions = [];
      if (moved > 0) {
        logActivity("Organize", `Organized ${moved} file(s) safely into category folders`, moved, totalB);
      }
      return { ok: true, moved_count: moved, errors: [], message: `Organized ${moved} file(s) safely into category folders.` };
    },

    async get_recovery_data(categoryFilter = "All") {
      const { cands, total_recoverable } = computeRecoveryCandidates();
      const counts = {};
      const catBytes = {
        "Temporary Files": 0,
        "Old Installers": 0,
        "Large Unused Downloads": 0,
        "Duplicate Copies": 0,
        "Safe Leftovers": 0,
      };
      for (const c of cands) {
        counts[c.reason_category] = (counts[c.reason_category] || 0) + 1;
        catBytes[c.reason_category] = (catBytes[c.reason_category] || 0) + c.size;
      }
      catBytes["Dev & App Caches"] = devCaches.reduce((s, d) => s + d.size, 0);

      const visible =
        categoryFilter && categoryFilter !== "All"
          ? cands.filter((c) => c.reason_category === categoryFilter)
          : cands;

      return {
        has_scan: hasScan || cands.length > 0,
        total_count: cands.length,
        total_recoverable,
        total_recoverable_label: fmtBytes(total_recoverable),
        category_counts: {
          All: cands.length,
          "Temporary Files": counts["Temporary Files"] || 0,
          "Old Installers": counts["Old Installers"] || 0,
          "Large Unused Downloads": counts["Large Unused Downloads"] || 0,
          "Duplicate Copies": counts["Duplicate Copies"] || 0,
          "Safe Leftovers": counts["Safe Leftovers"] || 0,
        },
        category_bytes: Object.entries(catBytes)
          .filter(([, v]) => v > 0)
          .map(([category, bytes]) => ({
            category,
            bytes,
            label: fmtBytes(bytes),
            count: category === "Dev & App Caches" ? devCaches.length : counts[category] || 0,
          })),
        candidates: visible,
        dev_caches: devCaches.map((d) => ({ ...d, size_label: fmtBytes(d.size) })),
        dev_cache_total_label: fmtBytes(devCaches.reduce((s, d) => s + d.size, 0)),
        truncated: false,
      };
    },

    async get_dev_caches() {
      return {
        ok: true,
        total_label: fmtBytes(devCaches.reduce((s, d) => s + d.size, 0)),
        dev_caches: devCaches.map((d) => ({ ...d, size_label: fmtBytes(d.size) })),
      };
    },

    async clear_dev_cache(pathStr) {
      const target = devCaches.find((d) => normKey(d.path) === normKey(pathStr));
      if (!target) return { ok: false, error: "Cache not found." };
      devCaches = devCaches.filter((d) => normKey(d.path) !== normKey(pathStr));
      drives[0].free_bytes += target.size;
      drives[0].used_bytes = Math.max(0, drives[0].total_bytes - drives[0].free_bytes);
      drives[0].percent = (drives[0].used_bytes / drives[0].total_bytes) * 100;
      logActivity("Clear Cache", `Cleared ${target.name} (${fmtBytes(target.size)})`, target.file_count, target.size);
      return { ok: true, message: `Cleared ${target.name} (${fmtBytes(target.size)}).`, error: null, freed_label: fmtBytes(target.size) };
    },

    async execute_quarantine(paths, reason = "User-approved quarantine") {
      const keys = new Set((paths || []).map(normKey));
      const batchId = `batch-q-${Date.now()}`;
      let moved = 0;
      let bytes = 0;

      const processPool = (pool) =>
        pool.filter((f) => {
          if (!keys.has(normKey(f.path))) return true;
          quarantineItems.unshift({
            id: nextQId++,
            batch_id: batchId,
            timestamp: Date.now() / 1000,
            operation_type: "quarantine",
            original_path: f.path,
            current_path: `C:\\Users\\alex\\.clearspace\\quarantine\\${f.name}`,
            file_size: f.size,
            status: "quarantined",
            restored_at: null,
            notes: reason,
          });
          moved++;
          bytes += f.size;
          return false;
        });

      files = processPool(files);
      tempFiles = processPool(tempFiles);
      if (moved > 0) {
        logActivity("Quarantine", `Moved ${moved} file(s) (${fmtBytes(bytes)}) to Quarantine`, moved, bytes);
      }
      return { ok: true, moved_count: moved, bytes_affected: bytes, bytes_label: fmtBytes(bytes), errors: [], message: `Moved ${moved} file(s) (${fmtBytes(bytes)}) to Quarantine.` };
    },

    async execute_recycle(paths) {
      const keys = new Set((paths || []).map(normKey));
      let deleted = 0;
      let bytes = 0;

      const removeFrom = (pool) =>
        pool.filter((f) => {
          if (!keys.has(normKey(f.path))) return true;
          deleted++;
          bytes += f.size;
          return false;
        });

      files = removeFrom(files);
      tempFiles = removeFrom(tempFiles);
      if (bytes > 0) {
        drives[0].free_bytes += bytes;
        drives[0].used_bytes = Math.max(0, drives[0].total_bytes - drives[0].free_bytes);
        drives[0].percent = (drives[0].used_bytes / drives[0].total_bytes) * 100;
        logActivity("Send to Windows Recycle Bin", `Sent ${deleted} file(s) (${fmtBytes(bytes)}) to Recycle Bin`, deleted, bytes);
      }
      return {
        ok: true,
        deleted_count: deleted,
        bytes_affected: bytes,
        bytes_label: fmtBytes(bytes),
        errors: [],
        message: `Sent ${deleted} file(s) (${fmtBytes(bytes)}) to the Windows Recycle Bin.`,
      };
    },

    async get_activity_data() {
      const batchCounts = {};
      for (const r of quarantineItems) {
        if (r.status === "quarantined" || r.status === "organized") {
          batchCounts[r.batch_id] = (batchCounts[r.batch_id] || 0) + 1;
        }
      }
      return {
        quarantine_items: quarantineItems.map((r) => ({
          id: r.id,
          batch_id: r.batch_id,
          batch_restorable_count: batchCounts[r.batch_id] || 0,
          timestamp: fmtTime(r.timestamp),
          operation_type: r.operation_type,
          name: splitPath(r.original_path).name,
          original_path: r.original_path,
          current_path: r.current_path,
          file_size: r.file_size,
          size_label: fmtBytes(r.file_size),
          status: r.status,
          restored_at: r.restored_at ? fmtTime(r.restored_at) : null,
          notes: r.notes,
        })),
        activities: activities.map((a) => ({ ...a, timestamp: fmtTime(a.timestamp) })),
      };
    },

    async restore_quarantine_item(itemId) {
      const rec = quarantineItems.find((r) => r.id === Number(itemId));
      if (!rec) return { ok: false, error: "Record not found." };
      rec.status = "restored";
      rec.restored_at = Date.now() / 1000;
      const existing = files.find((f) => normKey(f.path) === normKey(rec.current_path));
      if (existing) {
        existing.path = rec.original_path;
        const sp = splitPath(rec.original_path);
        existing.parent = sp.parent;
        existing.name = sp.name;
      } else {
        files.push(makeFile(rec.original_path, rec.file_size, 1));
      }
      logActivity("Restore", `Restored ${splitPath(rec.original_path).name} to original path`, 1, rec.file_size);
      return { ok: true, message: `Restored ${splitPath(rec.original_path).name}.`, error: null };
    },

    async restore_batch(batchId) {
      const items = quarantineItems.filter((r) => r.batch_id === batchId && (r.status === "quarantined" || r.status === "organized"));
      let bytes = 0;
      for (const r of items) {
        await bridge.restore_quarantine_item(r.id);
        bytes += r.file_size;
      }
      return { ok: true, restored_count: items.length, bytes_label: fmtBytes(bytes), errors: [], message: `Restored ${items.length} file(s) from batch.` };
    },

    async recycle_quarantined_item(itemId) {
      const rec = quarantineItems.find((r) => r.id === Number(itemId));
      if (!rec) return { ok: false, error: "Record not found." };
      rec.status = "recycled";
      logActivity("Send to Windows Recycle Bin", `Recycled quarantined ${splitPath(rec.original_path).name}`, 1, rec.file_size);
      return { ok: true, message: `Sent ${splitPath(rec.original_path).name} to Recycle Bin.`, error: null };
    },

    async get_search_index_status() {
      return getSearchStatus();
    },

    async instant_search(query = "", drive = "All", category = "All", sortBy = "relevance", limit = 150) {
      const t0 = performance.now();
      const raw = String(query || "").trim();
      const extFilters = [];
      const tokens = [];

      for (const tok of raw.split(/\s+/).filter(Boolean)) {
        const tl = tok.toLowerCase();
        if (tl.startsWith("ext:") && tl.length > 4) {
          extFilters.push("." + tl.slice(4).replace(/^\./, ""));
        } else {
          tokens.push(tl);
        }
      }

      let hits = indexReady ? [...files] : [];
      if (extFilters.length) hits = hits.filter((f) => extFilters.includes(f.extension));
      if (drive && drive !== "All") hits = hits.filter((f) => f.drive === drive.toUpperCase().replace(/\\+$/, ""));
      if (category && category !== "All") hits = hits.filter((f) => f.category === category);
      for (const tk of tokens) {
        hits = hits.filter((f) => f.name.toLowerCase().includes(tk) || f.path.toLowerCase().includes(tk));
      }

      if (sortBy === "size") hits.sort((a, b) => b.size - a.size);
      else if (sortBy === "mtime") hits.sort((a, b) => b.mtime - a.mtime);
      else if (sortBy === "name") hits.sort((a, b) => a.name.localeCompare(b.name));
      else if (tokens.length) {
        const p = tokens[0];
        hits.sort((a, b) => {
          const score = (f) => (f.name.toLowerCase().startsWith(p) ? 0 : f.name.toLowerCase().includes(p) ? 1 : 2);
          return score(a) - score(b) || b.mtime - a.mtime;
        });
      } else {
        hits.sort((a, b) => b.mtime - a.mtime);
      }

      const elapsedMs = Number(Math.max(0.42, performance.now() - t0 + 0.55).toFixed(2));
      const st = getSearchStatus();
      return {
        items: hits.slice(0, limit).map((f) => ({
          name: f.name,
          path: f.path,
          parent: f.parent,
          drive: f.drive,
          is_dir: false,
          size: f.size,
          size_label: fmtBytes(f.size),
          mtime_label: fmtTime(f.mtime),
          ext: f.extension,
          category: f.category,
        })),
        total_matches: hits.length,
        elapsed_ms: elapsedMs,
        ready: st.ready,
        indexed_count: st.total_entries,
        last_indexed_label: st.last_indexed_label,
        drives: st.drives,
        tokens,
      };
    },

    async global_search(query, limit = 12) {
      const sr = await bridge.instant_search(query, "All", "All", "relevance", limit);
      return {
        items: sr.items.map((it) => ({
          kind: it.is_dir ? "folder" : "file",
          name: it.name,
          path: it.path,
          subtitle: `${it.drive} • ${it.category} • ${it.size_label} • ${it.parent}`,
          size: it.size,
        })),
        elapsed_ms: sr.elapsed_ms,
      };
    },

    async preview_file(pathStr) {
      const f = [...files, ...tempFiles].find((x) => normKey(x.path) === normKey(pathStr));
      if (!f) return { ok: false, error: "File not found in preview workspace." };
      let preview_kind = "none";
      let preview_data = "";
      const extra = {};

      if (f.image || [".png", ".jpg", ".jpeg", ".heic", ".webp"].includes(f.extension)) {
        preview_kind = "image";
        preview_data = f.image || HERO_MOCK_IMG;
        extra.dimensions = f.name.includes("banner") ? "640 × 400 px" : f.name.includes("screenshot") ? "1920 × 1080 px" : "2560 × 1440 px";
      } else if (ARCHIVE_PREVIEWS[f.name]) {
        preview_kind = "archive";
        extra.archive_entries = ARCHIVE_PREVIEWS[f.name];
        extra.archive_total = ARCHIVE_PREVIEWS[f.name].length;
      } else if (TEXT_PREVIEWS[f.name]) {
        preview_kind = "text";
        preview_data = TEXT_PREVIEWS[f.name];
        extra.line_count = preview_data.split("\n").length;
      }

      return {
        ok: true,
        name: f.name,
        path: f.path,
        parent: f.parent,
        size_label: fmtBytes(f.size),
        mtime_label: fmtTime(f.mtime),
        sha256: f.sha256 ? `${f.sha256.slice(0, 28)}…` : "9a1f88c2b04d3e7a11c9e8d2f4a5…",
        preview_kind,
        preview_data,
        ...extra,
      };
    },

    async compare_images(pathA, pathB) {
      const load = (p) => {
        const f = files.find((x) => normKey(x.path) === normKey(p)) || files.find((x) => x.image);
        return {
          name: f.name,
          path: f.path,
          parent: f.parent,
          size_label: fmtBytes(f.size),
          mtime_label: fmtTime(f.mtime),
          dimensions: "640 × 400 px",
          sha256: f.sha256 || "8f4b9c21d0e5aa3b1c2d3e4f5a6b7c8d9e0f",
          sha256_short: (f.sha256 || "8f4b9c21d0e5aa3b1c2d3e4f5a6b7c8d9e0f").slice(0, 16),
          thumb: f.image || BANNER_IMG,
        };
      };
      const a = load(pathA);
      const b = load(pathB);
      return { ok: true, a, b, identical_bytes: a.sha256 === b.sha256 };
    },

    async pick_folder(title = "") {
      const lower = String(title).toLowerCase();
      return { ok: true, path: lower.includes("second") ? "D:\\Projects" : "C:\\Users\\alex\\Downloads" };
    },

    async open_file(pathStr) {
      showLocalPreviewToast(`Interactive Preview — desktop app opens: ${splitPath(pathStr).name}`);
      return { ok: true };
    },

    async reveal_in_explorer(pathStr) {
      showLocalPreviewToast(`Interactive Preview — desktop app reveals in Explorer/Finder: ${splitPath(pathStr).name}`);
      return { ok: true };
    },

    async check_for_updates() {
      return {
        ok: true,
        current_version: APP_VERSION,
        latest_version: APP_VERSION,
        update_available: false,
        release_url: `https://github.com/${GITHUB_REPO}/releases/latest`,
        message: `You're on the latest version (v${APP_VERSION}).`,
      };
    },

    async open_external_url(url) {
      if (String(url).startsWith(`https://github.com/${GITHUB_REPO}`)) {
        window.open(url, "_blank", "noopener,noreferrer");
        return { ok: true };
      }
      return { ok: false, error: "Blocked external URL." };
    },
  };

  window.pywebview = { api: bridge };

  // Listen for theme and route sync commands from the parent landing page
  function applyHostMessage(msg, isRetry) {
    if (msg.type === "clearspace-set-theme") {
      const target = String(msg.theme).toLowerCase() === "dark" ? "Dark" : "Light";
      const btn = document.querySelector(`#theme-switch .seg-btn[data-theme="${target}"]`);
      if (btn) {
        btn.click();
      } else if (!isRetry) {
        setTimeout(() => applyHostMessage(msg, true), 120);
      }
    } else if (msg.type === "clearspace-navigate") {
      const navBtn = document.querySelector(`.nav-item[data-route="${msg.route}"]`);
      if (navBtn) {
        navBtn.click();
        if (msg.subtab) {
          setTimeout(() => {
            const tabBtn = document.querySelector(`#analyzer-tabs .seg-btn[data-tab="${msg.subtab}"]`);
            if (tabBtn) tabBtn.click();
          }, 80);
        }
      } else if (!isRetry) {
        setTimeout(() => applyHostMessage(msg, true), 120);
      }
    }
  }

  window.addEventListener("message", (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== "object") return;
    applyHostMessage(msg, false);
  });
})();
