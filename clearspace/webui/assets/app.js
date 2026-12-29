/* ClearSpace v2.0 WebView2 Frontend Controller */

const ICONS = {
  "layout-dashboard": `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
  "hard-drive": `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>`,
  "copy": `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  "folder-kanban": `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/></svg>`,
  "sparkles": `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`,
  "history": `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
  "search": `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  "sun": `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  "moon": `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  "flask-conical": `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>`,
  "file-box": `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M3 13.1a2 2 0 0 0-1 1.76v3.24a2 2 0 0 0 .97 1.78L6 21.4a2 2 0 0 0 2.03.01L11 19.9a2 2 0 0 0 1-1.76V14.9a2 2 0 0 0-.97-1.78L8 11.6a2 2 0 0 0-2.03-.01Z"/></svg>`,
  "files": `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-3a2 2 0 0 1-2-2V2"/><path d="M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z"/><path d="M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8"/></svg>`,
  "shield-check": `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>`,
  "refresh-cw": `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`,
  "info": `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  "x": `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  "folder-open": `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>`,
  "settings": `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
};

const IMG_EXTS = [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif"];
function isImageName(name) {
  const lower = String(name || "").toLowerCase();
  return IMG_EXTS.some((ext) => lower.endsWith(ext));
}

const CAT_COLORS = {
  Folders: "#2563eb",
  Documents: "#2563eb",
  Images: "#0d9488",
  Videos: "#7c3aed",
  Audio: "#db2777",
  Archives: "#d97706",
  Installers: "#dc2626",
  Other: "#64748b",
};

const CAT_PILL = {
  Documents: "",
  Images: "teal",
  Videos: "purple",
  Audio: "red",
  Archives: "amber",
  Installers: "red",
  Other: "neutral",
};

const STATE = {
  route: "dashboard",
  demoMode: false,
  theme: "Light",
  selectedDrive: "C:\\",
  platform: { os: "windows", trash_name: "Windows Recycle Bin", explorer_name: "Explorer", default_drive: "C:\\", github_repo: "ohenemanaf/clearspace" },
  historyMode: "free",
  lastDashboard: null,
  analyzer: { tab: "files", sortBy: "size", desc: true, query: "", page: 0, customPath: null, mapPath: "" },
  search: { query: "", drive: "All", category: "All", sortBy: "relevance", timer: null, status: null },
  duplicates: { data: null, selected: new Set(), sizeMap: new Map() },
  organizer: { target: "Downloads", customPath: null, data: null, selected: new Set() },
  recovery: { filter: "All", data: null, selected: new Set(), sizeMap: new Map() },
  activity: { tab: "quarantine", data: null },
  pollTimer: null,
  lastFinishedSeq: 0,
  previewPath: "",
  confirmCb: null,
};

function api() {
  return window.pywebview && window.pywebview.api;
}

function escapeHtml(val) {
  return String(val ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatBytes(bytes) {
  let n = Math.max(0, Number(bytes) || 0);
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  if (i === 0) return `${Math.round(n)} B`;
  return n < 10 ? `${n.toFixed(2)} ${units[i]}` : `${n.toFixed(1)} ${units[i]}`;
}

function hydrateIcons() {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    const name = el.getAttribute("data-icon");
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}

function toast(message, kind = "info") {
  const stack = document.getElementById("toast-stack");
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(14px)";
    el.style.transition = "opacity 220ms ease, transform 220ms ease";
    setTimeout(() => el.remove(), 240);
  }, 3400);
}

function applyTheme(mode) {
  STATE.theme = mode === "Dark" ? "Dark" : "Light";
  document.documentElement.setAttribute("data-theme", STATE.theme.toLowerCase());
  document.querySelectorAll("#theme-switch .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.theme === STATE.theme);
  });
}

function applyDemoUI(enabled) {
  STATE.demoMode = !!enabled;
  document.getElementById("demo-pill").classList.toggle("hidden", !STATE.demoMode);
  document.querySelectorAll("#mode-switch .seg-btn").forEach((b) => {
    b.classList.toggle("active", (b.dataset.mode === "demo") === STATE.demoMode);
  });
  document.getElementById("scan-btn-label").textContent = STATE.demoMode ? "Scan Demo Sandbox" : "Scan Computer";
  document.getElementById("dash-subtitle").textContent = STATE.demoMode
    ? "Demo Sandbox mode is active — all scans and actions run safely on sample files."
    : "Read-only inspection of your storage, duplicates, and cleanup opportunities.";

  const scopeSel = document.getElementById("analyzer-scope");
  scopeSel.options[0].textContent = STATE.demoMode ? "Demo Sandbox" : "Default User Folders";
}

async function navigate(route) {
  STATE.route = route;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.route === route);
  });
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById(`view-${route}`);
  if (target) target.classList.add("active");

  updateFloatingDock();
  await refreshCurrentView();
}

async function refreshCurrentView() {
  if (!api()) return;
  if (STATE.route === "dashboard") await loadDashboard();
  else if (STATE.route === "search") await loadSearchView();
  else if (STATE.route === "analyzer") await loadAnalyzer();
  else if (STATE.route === "duplicates") await loadDuplicates();
  else if (STATE.route === "organizer") renderOrganizerState();
  else if (STATE.route === "recovery") await loadRecovery();
  else if (STATE.route === "activity") await loadActivity();
}

async function refreshBadges() {
  if (!api()) return;
  const d = await api().get_dashboard_data(STATE.selectedDrive);
  const dupBadge = document.getElementById("nav-dup-badge");
  const recBadge = document.getElementById("nav-rec-badge");
  const qBadge = document.getElementById("nav-q-badge");
  dupBadge.textContent = d.kpis.duplicate_count;
  dupBadge.classList.toggle("hidden", !(d.kpis.duplicate_count > 0));
  recBadge.textContent = d.kpis.recoverable_label;
  recBadge.classList.toggle("hidden", !(d.kpis.recoverable_bytes > 0));
  qBadge.textContent = d.quarantine_count;
  qBadge.classList.toggle("hidden", !(d.quarantine_count > 0));
  if (api().get_search_index_status) {
    const ss = await api().get_search_index_status();
    STATE.search.status = ss;
    const sBadge = document.getElementById("nav-search-badge");
    if (sBadge) {
      sBadge.textContent = ss.total_entries >= 1000 ? `${Math.round(ss.total_entries / 1000)}k` : ss.total_entries;
      sBadge.classList.toggle("hidden", !(ss.ready && ss.total_entries > 0));
    }
  }
}

// -- Dashboard --
async function loadDashboard() {
  const data = await api().get_dashboard_data(STATE.selectedDrive);
  renderDashboard(data);
}

function renderSparkline(history) {
  const wrap = document.getElementById("drive-sparkline");
  const pts = (history || []).filter((h) => h.free_bytes > 0);
  if (pts.length < 2) {
    wrap.innerHTML = `<span class="muted" style="font-size:11px">${pts.length === 1 ? escapeHtml(pts[0].free_label) + " free" : "Run scans to track"}</span>`;
    return;
  }
  const vals = pts.map((p) => p.free_bytes);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const w = 140;
  const h = 22;
  const coords = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * w;
    const y = h - 3 - ((v - min) / span) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  wrap.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline fill="none" stroke="var(--green)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${coords.join(" ")}" /></svg>`;
}

function renderDashboard(data) {
  STATE.lastDashboard = data;
  // Multi-drive selector pills + cached badge
  const dpWrap = document.getElementById("drive-pills");
  if (data.drives && data.drives.length > 0) {
    dpWrap.innerHTML = data.drives
      .map((d) => {
        const active = d.mount.toUpperCase() === data.drive.mount.toUpperCase() ? "active" : "";
        return `<button class="drive-pill ${active}" data-drive-mount="${escapeHtml(d.mount)}"><span>Local Disk (${escapeHtml(d.label)})</span><span class="dp-meta">${escapeHtml(d.free_label)} free · ${d.percent}%</span></button>`;
      })
      .join("");
  }
  const cachedBadge = document.getElementById("cached-badge");
  if (data.cached_at_label) {
    cachedBadge.textContent = `Restored from cache · ${data.cached_at_label}`;
    cachedBadge.classList.remove("hidden");
  } else {
    cachedBadge.classList.add("hidden");
  }

  // Smart Insights strip
  const insEl = document.getElementById("insights-strip");
  if (data.insights && data.insights.length > 0) {
    insEl.classList.remove("hidden");
    insEl.innerHTML = data.insights
      .map(
        (ins) => `
        <div class="insight-item ${escapeHtml(ins.kind)}">
          <span>${escapeHtml(ins.text)}</span>
          <button class="btn btn-secondary btn-sm" data-goto="${escapeHtml(ins.route)}">${escapeHtml(ins.action_label)}</button>
        </div>`
      )
      .join("");
  } else {
    insEl.classList.add("hidden");
  }

  const dr = data.drive;
  const pct = Math.max(0, Math.min(100, dr.percent || 0));
  const circumference = 2 * Math.PI * 54;
  const offset = circumference * (1 - pct / 100);
  const donut = document.getElementById("drive-donut");
  donut.style.strokeDashoffset = String(offset);

  const pill = document.getElementById("drive-health-pill");
  if (pct >= 90) {
    donut.style.stroke = "var(--red)";
    pill.className = "pill red";
    pill.textContent = "Nearly Full";
  } else if (pct >= 78) {
    donut.style.stroke = "var(--amber)";
    pill.className = "pill amber";
    pill.textContent = "Getting Tight";
  } else {
    donut.style.stroke = "var(--accent)";
    pill.className = "pill green";
    pill.textContent = "Healthy";
  }

  document.getElementById("drive-title").textContent = `Local Disk (${dr.label || dr.mount})`;
  document.getElementById("drive-pct").textContent = `${pct.toFixed(1)}%`;
  document.getElementById("drive-summary-text").textContent = `${dr.used_label} used of ${dr.total_label}`;
  document.getElementById("drive-free-val").textContent = dr.free_label;
  document.getElementById("drive-total-val").textContent = dr.total_label;
  document.getElementById("drive-used-val").textContent = dr.used_label;
  document.getElementById("drive-avail-val").textContent = dr.free_label;
  renderSparkline(data.scan_history);
  renderHistoryAreaChart(data);
  renderDrivesComparisonChart(data);

  // Multi-segment category bar
  const segBar = document.getElementById("hero-category-bar");
  const legend = document.getElementById("hero-category-legend");
  if (data.categories && data.categories.some((c) => c.bytes > 0)) {
    const active = data.categories.filter((c) => c.bytes > 0);
    segBar.innerHTML = active
      .map((c) => `<div class="segment-piece" style="width:${Math.max(1.5, c.percent)}%;background:${CAT_COLORS[c.category] || "#64748b"}" title="${escapeHtml(c.category)}: ${escapeHtml(c.label)}"></div>`)
      .join("");
    legend.innerHTML = active.slice(0, 6)
      .map((c) => `<span class="legend-item"><span class="legend-dot" style="background:${CAT_COLORS[c.category] || "#64748b"}"></span>${escapeHtml(c.category)} <strong>${escapeHtml(c.label)}</strong></span>`)
      .join("");
  } else {
    segBar.innerHTML = `<div class="segment-piece" style="width:${pct}%;background:${pct >= 90 ? "var(--red)" : "var(--accent)"}"></div>`;
    legend.innerHTML = `<span class="legend-item"><span class="legend-dot" style="background:${pct >= 90 ? "var(--red)" : "var(--accent)"}"></span>Run a scan to visualize category breakdown</span>`;
  }

  // KPIs
  document.getElementById("kpi-dup-val").textContent = data.kpis.duplicate_count.toLocaleString();
  document.getElementById("kpi-dup-cap").textContent = data.kpis.duplicate_caption;
  document.getElementById("kpi-large-val").textContent = data.kpis.large_count.toLocaleString();
  document.getElementById("kpi-large-cap").textContent = data.kpis.large_caption;
  document.getElementById("kpi-rec-val").textContent = data.has_scan || data.kpis.recoverable_bytes > 0 ? data.kpis.recoverable_label : "—";
  document.getElementById("kpi-rec-cap").textContent = data.kpis.recoverable_caption;
  document.getElementById("kpi-files-val").textContent = data.kpis.files_scanned ? data.kpis.files_scanned.toLocaleString() : "—";
  document.getElementById("kpi-files-cap").textContent = data.kpis.files_caption;

  // Badges
  const dupBadge = document.getElementById("nav-dup-badge");
  dupBadge.textContent = data.kpis.duplicate_count;
  dupBadge.classList.toggle("hidden", !(data.kpis.duplicate_count > 0));
  const recBadge = document.getElementById("nav-rec-badge");
  recBadge.textContent = data.kpis.recoverable_label;
  recBadge.classList.toggle("hidden", !(data.kpis.recoverable_bytes > 0));
  const qBadge = document.getElementById("nav-q-badge");
  qBadge.textContent = data.quarantine_count;
  qBadge.classList.toggle("hidden", !(data.quarantine_count > 0));

  // Recent Activity
  const actEl = document.getElementById("dash-activity-list");
  if (!data.activities || data.activities.length === 0) {
    actEl.innerHTML = `<div class="muted" style="padding:10px 4px">No activity recorded yet. Click <strong>${STATE.demoMode ? "Scan Demo Sandbox" : "Scan Computer"}</strong> to analyze your storage safely.</div>`;
    return;
  }
  actEl.innerHTML = data.activities
    .map(
      (a) => `
      <div class="activity-row">
        <span class="pill">${escapeHtml(a.action_type)}</span>
        <span class="activity-msg">${escapeHtml(a.summary)}</span>
        <span class="activity-meta">${escapeHtml(a.bytes_label ? a.bytes_label + " · " : "")}${escapeHtml(a.timestamp)}</span>
      </div>`
    )
    .join("");
}

// -- Scanning & Polling --
function startPolling() {
  if (STATE.pollTimer) return;
  STATE.pollTimer = setInterval(pollScanStatus, 180);
  pollScanStatus();
}

function stopPolling() {
  if (STATE.pollTimer) {
    clearInterval(STATE.pollTimer);
    STATE.pollTimer = null;
  }
}

async function pollScanStatus() {
  const st = await api().get_scan_status();
  const banner = document.getElementById("scan-banner");
  if (st.busy) {
    banner.classList.remove("hidden");
    document.getElementById("scan-phase").textContent = st.phase || "Scanning…";
    document.getElementById("scan-detail").textContent = st.detail || "";
    const fill = document.getElementById("scan-progress-fill");
    if (typeof st.progress === "number") {
      fill.classList.remove("indeterminate");
      fill.style.width = `${Math.max(2, Math.min(100, st.progress * 100))}%`;
    } else {
      fill.classList.add("indeterminate");
      fill.style.width = "";
    }
    return;
  }

  banner.classList.add("hidden");
  stopPolling();
  if (st.finished_seq !== STATE.lastFinishedSeq) {
    STATE.lastFinishedSeq = st.finished_seq;
    if (st.last_error) toast(`Scan error: ${st.last_error}`, "error");
    else toast("Scan complete — results updated.", "success");
    STATE.duplicates.selected.clear();
    STATE.recovery.selected.clear();
    STATE.analyzer.mapPath = "";
    await refreshBadges();
    await refreshCurrentView();
    updateFloatingDock();
  }
}

async function triggerFullScan(customRoots = null) {
  const res = await api().start_full_scan(customRoots);
  if (!res.ok) return toast(res.error || "Scan already running.", "warning");
  startPolling();
}

// -- Interactive Tooltip & SVG Chart Helpers --
const REC_COLORS = {
  "Temporary Files": "#2563eb",
  "Old Installers": "#d97706",
  "Large Unused Downloads": "#dc2626",
  "Duplicate Copies": "#7c3aed",
  "Safe Leftovers": "#64748b",
  "Dev & App Caches": "#0d9488",
};

function showTooltip(e, title, body) {
  const tt = document.getElementById("chart-tooltip");
  tt.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span>`;
  tt.classList.remove("hidden");
  moveTooltip(e);
}

function moveTooltip(e) {
  const tt = document.getElementById("chart-tooltip");
  if (tt.classList.contains("hidden")) return;
  const x = Math.min(window.innerWidth - 270, e.clientX + 14);
  const y = Math.min(window.innerHeight - 90, e.clientY + 14);
  tt.style.left = `${Math.max(8, x)}px`;
  tt.style.top = `${Math.max(8, y)}px`;
}

function hideTooltip() {
  document.getElementById("chart-tooltip").classList.add("hidden");
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcSegmentPath(cx, cy, rInner, rOuter, startAngle, endAngle) {
  const span = Math.min(359.85, Math.max(0.2, endAngle - startAngle));
  const end = startAngle + span;
  const large = span > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, rOuter, end);
  const p2 = polarToCartesian(cx, cy, rOuter, startAngle);
  const p3 = polarToCartesian(cx, cy, rInner, startAngle);
  const p4 = polarToCartesian(cx, cy, rInner, end);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function renderHistoryAreaChart(data) {
  const box = document.getElementById("dash-area-chart");
  const mode = STATE.historyMode;
  const isFree = mode === "free";
  const color = isFree ? "var(--green)" : "var(--accent)";
  const gradId = isFree ? "gradFree" : "gradRec";

  let pts = (data.scan_history || [])
    .map((h) => ({
      ts: h.timestamp,
      val: isFree ? Number(h.free_bytes || 0) : Number(h.recoverable_bytes || 0),
    }))
    .filter((p) => (isFree ? p.val > 0 : p.val >= 0));

  if (pts.length === 0) {
    const curVal = isFree ? Number(data.drive?.free_bytes || 0) : Number(data.kpis?.recoverable_bytes || 0);
    pts = [
      { ts: "Earlier", val: curVal },
      { ts: "Now", val: curVal },
    ];
  } else if (pts.length === 1) {
    pts = [
      { ts: "Baseline", val: pts[0].val },
      { ts: pts[0].ts, val: pts[0].val },
    ];
  }

  const vals = pts.map((p) => p.val);
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (min === max) {
    const pad = Math.max(1024 * 1024, min * 0.08);
    min = Math.max(0, min - pad);
    max = max + pad;
  }
  const span = Math.max(1, max - min);

  const W = 460;
  const H = 158;
  const padL = 56;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const cw = W - padL - padR;
  const ch = H - padT - padB;

  const coords = pts.map((p, i) => ({
    x: padL + (i / (pts.length - 1)) * cw,
    y: padT + ch - ((p.val - min) / span) * ch,
    ts: p.ts,
    val: p.val,
  }));

  const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPts = `${padL},${padT + ch} ${linePts} ${padL + cw},${padT + ch}`;

  const yTicks = [0, 0.5, 1].map((t) => {
    const y = padT + ch - t * ch;
    const v = min + t * span;
    return `<line class="area-grid-line" x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + cw}" y2="${y.toFixed(1)}" />` +
      `<text class="area-axis-label" x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${escapeHtml(formatBytes(v))}</text>`;
  }).join("");

  const dots = coords.map((c) =>
    `<circle class="area-dot" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${color}" ` +
    `data-tip-title="${escapeHtml(isFree ? "Free Space" : "Recoverable Space")}" ` +
    `data-tip-body="${escapeHtml(formatBytes(c.val) + " • " + c.ts)}" />`
  ).join("");

  const xLabels = `<text class="area-axis-label" x="${padL}" y="${H - 6}" text-anchor="start">${escapeHtml(pts[0].ts)}</text>` +
    `<text class="area-axis-label" x="${padL + cw}" y="${H - 6}" text-anchor="end">${escapeHtml(pts[pts.length - 1].ts)}</text>`;

  box.innerHTML = `
    <svg class="area-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.28" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${yTicks}
      <polygon points="${areaPts}" fill="url(#${gradId})" />
      <polyline class="area-line" points="${linePts}" stroke="${color}" />
      ${dots}
      ${xLabels}
    </svg>`;
}

function renderDrivesComparisonChart(data) {
  const box = document.getElementById("dash-drives-chart");
  const drives = data.drives || [];
  if (!drives.length) {
    box.innerHTML = `<div class="muted">No drives detected.</div>`;
    return;
  }
  box.innerHTML = `<div class="drive-cmp-list">` + drives.map((d) => {
    const active = d.mount.toUpperCase() === data.drive.mount.toUpperCase() ? "active" : "";
    const barColor = d.percent >= 90 ? "var(--red)" : (d.percent >= 78 ? "var(--amber)" : "linear-gradient(90deg, var(--accent), var(--accent-2))");
    return `
      <button class="drive-cmp-item ${active}" data-drive-mount="${escapeHtml(d.mount)}">
        <div class="drive-cmp-head">
          <strong>Local Disk (${escapeHtml(d.label)})</strong>
          <span>${escapeHtml(d.free_label)} free of ${escapeHtml(d.total_label)} · <b>${d.percent}%</b></span>
        </div>
        <div class="drive-cmp-track">
          <div class="drive-cmp-fill" style="width:${Math.max(2, Math.min(100, d.percent))}%;background:${barColor}"></div>
        </div>
      </button>`;
  }).join("") + `</div>`;
}

async function loadAnalyzerGraphs() {
  const data = await api().get_charts_data();
  const sbEl = document.getElementById("chart-sunburst");
  const tfEl = document.getElementById("chart-top-folders");
  const ageEl = document.getElementById("chart-age");
  const sizeEl = document.getElementById("chart-size");

  if (!data.has_scan) {
    const empty = `<div class="muted" style="padding:20px 0">Run a scan to render interactive charts.</div>`;
    sbEl.innerHTML = empty;
    tfEl.innerHTML = empty;
    ageEl.innerHTML = empty;
    sizeEl.innerHTML = empty;
    return;
  }

  // Sunburst (Inner = Categories, Outer = top extensions)
  let angle = 0;
  const arcs = [];
  const cx = 112, cy = 112;
  data.sunburst.forEach((cat) => {
    const span = Math.max(0.8, (cat.bytes / Math.max(1, data.total_bytes)) * 360);
    const startA = angle;
    const endA = angle + span;
    const col = CAT_COLORS[cat.category] || "#64748b";
    arcs.push(
      `<path class="sb-arc" d="${arcSegmentPath(cx, cy, 52, 82, startA, endA)}" fill="${col}" ` +
      `data-sb-title="${escapeHtml(cat.category)}" data-sb-val="${escapeHtml(cat.label)}" data-sb-sub="${cat.percent}% • ${cat.count} files" ` +
      `data-tip-title="${escapeHtml(cat.category)}" data-tip-body="${escapeHtml(cat.label + " (" + cat.percent + "%) • " + cat.count + " files")}" ` +
      `data-sb-filter="${escapeHtml(cat.category)}" />`
    );

    let subAngle = startA;
    cat.children.forEach((ch, idx) => {
      const cSpan = Math.max(0.4, (ch.bytes / Math.max(1, cat.bytes)) * span);
      const opacity = Math.max(0.42, 0.88 - idx * 0.14);
      arcs.push(
        `<path class="sb-arc" d="${arcSegmentPath(cx, cy, 85, 106, subAngle, subAngle + cSpan)}" fill="${col}" opacity="${opacity.toFixed(2)}" ` +
        `data-sb-title="${escapeHtml(ch.ext)}" data-sb-val="${escapeHtml(ch.label)}" data-sb-sub="${ch.percent}% • ${ch.count} files" ` +
        `data-tip-title="${escapeHtml(cat.category + " › " + ch.ext)}" data-tip-body="${escapeHtml(ch.label + " (" + ch.percent + "%) • " + ch.count + " files")}" />`
      );
      subAngle += cSpan;
    });
    angle = endA;
  });

  sbEl.innerHTML = `
    <div class="sunburst-svg-wrap">
      <svg class="sunburst-svg" viewBox="0 0 224 224">${arcs.join("")}</svg>
      <div class="sunburst-center" id="sb-center">
        <div class="sb-center-title">Total Scanned</div>
        <div class="sb-center-val">${escapeHtml(data.total_label)}</div>
        <div class="sb-center-sub">${data.total_files.toLocaleString()} files</div>
      </div>
    </div>
    <div class="sb-legend">
      ${data.sunburst.map((c) => `
        <button class="sb-legend-row" data-sb-filter="${escapeHtml(c.category)}">
          <span style="display:flex;align-items:center;gap:8px"><span class="legend-dot" style="background:${CAT_COLORS[c.category] || "#64748b"}"></span><strong>${escapeHtml(c.category)}</strong></span>
          <span class="muted">${escapeHtml(c.label)} · ${c.percent}%</span>
        </button>`).join("")}
    </div>`;

  // Top folders ranked horizontal bar chart
  const maxFolder = Math.max(1, ...(data.top_folders || []).map((f) => f.bytes));
  tfEl.innerHTML = (data.top_folders || [])
    .map((f) => `
      <button class="hbar-row" data-map-drill="${escapeHtml(f.path)}" data-tip-title="${escapeHtml(f.name)}" data-tip-body="${escapeHtml(f.size_label + " • " + f.file_count + " files • " + f.path)}">
        <div class="hbar-top">
          <span class="hbar-name">${escapeHtml(f.name)}</span>
          <span class="hbar-val">${escapeHtml(f.size_label)} (${f.percent}%)</span>
        </div>
        <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(2, (f.bytes / maxFolder) * 100)}%"></div></div>
      </button>`)
    .join("");

  // Age histogram
  renderColumnChart(ageEl, data.age_buckets, "linear-gradient(180deg, #0d9488, #2563eb)");
  // Size tier histogram
  renderColumnChart(sizeEl, data.size_buckets, "linear-gradient(180deg, #7c3aed, #4f8cff)");
}

function renderColumnChart(el, buckets, gradient) {
  const maxB = Math.max(1, ...buckets.map((b) => b.bytes));
  el.innerHTML = buckets
    .map((b) => {
      const pctH = b.bytes > 0 ? Math.max(6, Math.round((b.bytes / maxB) * 100)) : 2;
      return `
        <div class="col-item" data-tip-title="${escapeHtml(b.label)}" data-tip-body="${escapeHtml(b.size_label + " (" + b.percent + "%) • " + b.count + " files")}">
          <span class="col-val">${escapeHtml(b.size_label)}</span>
          <div class="col-bar-wrap">
            <div class="col-bar" style="height:${pctH}%;background:${gradient};opacity:${b.bytes > 0 ? 1 : 0.25}"></div>
          </div>
          <span class="col-lbl">${escapeHtml(b.label)}</span>
        </div>`;
    })
    .join("");
}

function renderRecoveryDonut(data) {
  const wrap = document.getElementById("rec-donut-chart");
  const leg = document.getElementById("rec-donut-legend");
  const slices = (data.category_bytes || []).filter((s) => s.bytes > 0);
  if (!slices.length) {
    wrap.innerHTML = `<svg width="118" height="118" viewBox="0 0 118 118"><circle cx="59" cy="59" r="44" fill="none" stroke="var(--bg-hover)" stroke-width="14" /></svg><div class="rec-donut-center"><strong>0 B</strong><span>clean</span></div>`;
    leg.innerHTML = "";
    return;
  }
  const total = slices.reduce((s, x) => s + x.bytes, 0) || 1;
  let angle = 0;
  const arcs = slices.map((s) => {
    const span = Math.max(2, (s.bytes / total) * 360);
    const col = REC_COLORS[s.category] || "#64748b";
    const pct = ((s.bytes / total) * 100).toFixed(1);
    const filterAttr = s.category !== "Dev & App Caches" ? `data-rec-filter="${escapeHtml(s.category)}"` : "";
    const path = `<path class="sb-arc" d="${arcSegmentPath(59, 59, 36, 52, angle, angle + span)}" fill="${col}" ${filterAttr} ` +
      `data-tip-title="${escapeHtml(s.category)}" data-tip-body="${escapeHtml(s.label + " (" + pct + "%) • " + s.count + " item(s)")}" />`;
    angle += span;
    return path;
  });
  wrap.innerHTML = `<svg width="118" height="118" viewBox="0 0 118 118">${arcs.join("")}</svg><div class="rec-donut-center"><strong>${escapeHtml(formatBytes(total))}</strong><span>${slices.length} types</span></div>`;
  leg.innerHTML = slices.map((s) => {
    const filterAttr = s.category !== "Dev & App Caches" ? `data-rec-filter="${escapeHtml(s.category)}"` : "";
    return `<button class="rec-legend-btn" ${filterAttr}><span class="legend-dot" style="background:${REC_COLORS[s.category] || "#64748b"}"></span>${escapeHtml(s.category)} <b>${escapeHtml(s.label)}</b></button>`;
  }).join("");
}

// -- Instant File Search (SQLite FTS5 Trigram) --
function highlightText(text, tokens) {
  const s = String(text ?? "");
  const cleanTokens = (tokens || []).filter((t) => t && t.length > 0);
  if (!cleanTokens.length) return escapeHtml(s);
  const lower = s.toLowerCase();
  const ranges = [];
  cleanTokens.forEach((tok) => {
    const tLow = tok.toLowerCase();
    let idx = lower.indexOf(tLow);
    while (idx !== -1) {
      ranges.push([idx, idx + tLow.length]);
      idx = lower.indexOf(tLow, idx + tLow.length);
    }
  });
  if (!ranges.length) return escapeHtml(s);
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    if (ranges[i][0] <= prev[1]) prev[1] = Math.max(prev[1], ranges[i][1]);
    else merged.push(ranges[i]);
  }
  let out = "";
  let pos = 0;
  for (const [start, end] of merged) {
    if (start > pos) out += escapeHtml(s.slice(pos, start));
    out += `<mark class="hl">${escapeHtml(s.slice(start, end))}</mark>`;
    pos = end;
  }
  if (pos < s.length) out += escapeHtml(s.slice(pos));
  return out;
}

async function loadSearchView() {
  const st = await api().get_search_index_status();
  STATE.search.status = st;
  const statusEl = document.getElementById("search-index-status");
  const buildLbl = document.getElementById("build-index-label");
  const sBadge = document.getElementById("nav-search-badge");

  if (st.ready) {
    buildLbl.textContent = "Rebuild Index";
    statusEl.innerHTML = `<strong>${st.total_entries.toLocaleString()}</strong> indexed (${st.total_files.toLocaleString()} files, ${st.total_dirs.toLocaleString()} folders) · Built in ${st.elapsed_seconds}s · Updated ${escapeHtml(st.last_indexed_label)}`;
    sBadge.textContent = st.total_entries >= 1000 ? `${Math.round(st.total_entries / 1000)}k` : st.total_entries;
    sBadge.classList.remove("hidden");
  } else {
    buildLbl.textContent = "Build Fast Index";
    statusEl.innerHTML = `Not indexed yet — click <strong>Build Fast Index</strong> once for instant searches across your drives.`;
    sBadge.classList.add("hidden");
  }

  // Render drive filters
  const driveWrap = document.getElementById("search-drive-filters");
  const drives = [{ drive: "All", count: st.total_entries }, ...(st.drives || [])];
  driveWrap.innerHTML = drives
    .map((d) => `<button class="filter-pill ${STATE.search.drive === d.drive ? "active" : ""}" data-sdrive="${escapeHtml(d.drive)}">${d.drive === "All" ? "All Drives" : escapeHtml(d.drive)}${st.ready ? ` (${d.count.toLocaleString()})` : ""}</button>`)
    .join("");

  // Render category filters
  const catWrap = document.getElementById("search-cat-filters");
  const cats = ["All", "Folders", "Documents", "Images", "Videos", "Audio", "Archives", "Installers", "Other"];
  catWrap.innerHTML = cats
    .map((c) => `<button class="filter-pill ${STATE.search.category === c ? "active" : ""}" data-scat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
    .join("");

  setTimeout(() => {
    const inp = document.getElementById("instant-search-input");
    if (inp && STATE.route === "search") inp.focus();
  }, 40);

  await runInstantSearch();
}

async function runInstantSearch() {
  const s = STATE.search;
  const wrap = document.getElementById("search-results-wrap");
  const speedPill = document.getElementById("search-speed-pill");
  const clearBtn = document.getElementById("btn-search-clear");
  clearBtn.classList.toggle("hidden", !s.query);

  if (!s.status || !s.status.ready) {
    speedPill.classList.add("hidden");
    wrap.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${ICONS["search"]}</div>
        <h4>Build your instant search index once</h4>
        <p>ClearSpace indexes your filenames and folders in SQLite FTS5 so every search returns in milliseconds instead of waiting on Windows File Explorer.</p>
        <div style="margin-top:16px">
          <button class="btn btn-primary" id="btn-empty-build-index">${ICONS["sparkles"]}<span>Build Fast Index Now</span></button>
        </div>
      </div>`;
    const btn = document.getElementById("btn-empty-build-index");
    if (btn) btn.onclick = () => triggerIndexBuild();
    return;
  }

  const res = await api().instant_search(s.query, s.drive, s.category, s.sortBy, 150);
  speedPill.classList.remove("hidden");
  speedPill.textContent = `${res.total_matches.toLocaleString()} found · ${res.elapsed_ms.toFixed(1)} ms`;

  if (!res.items || !res.items.length) {
    wrap.innerHTML = emptyState("search", "No matching files found", s.query ? `Nothing matched "${s.query}". Try a shorter term, remove filters, or use ext:pdf.` : "Try typing a filename above.");
    return;
  }

  const tokens = res.tokens || [];
  wrap.innerHTML = `
    <table class="data-table">
      <thead><tr><th>Name &amp; Location</th><th>Drive</th><th>Type</th><th style="text-align:right">Size</th><th style="text-align:right">Modified</th><th style="text-align:right">Actions</th></tr></thead>
      <tbody>
        ${res.items.map((it) => `
          <tr>
            <td>
              <div class="cell-primary">${it.is_dir ? "📁 " : ""}${highlightText(it.name, tokens)}</div>
              <div class="cell-sub" title="${escapeHtml(it.path)}">${escapeHtml(it.parent)}</div>
            </td>
            <td><span class="pill neutral">${escapeHtml(it.drive || "—")}</span></td>
            <td><span class="pill ${CAT_PILL[it.category] || (it.is_dir ? "amber" : "")}">${escapeHtml(it.category)}</span></td>
            <td class="cell-num">${escapeHtml(it.size_label)}</td>
            <td class="cell-num muted">${escapeHtml(it.mtime_label)}</td>
            <td class="cell-actions">
              <button class="btn btn-secondary btn-sm" data-open-path="${escapeHtml(it.path)}">Open</button>
              ${it.is_dir ? "" : `<button class="btn btn-ghost btn-sm" data-preview="${escapeHtml(it.path)}">Preview</button>`}
              <button class="btn btn-ghost btn-sm" data-reveal="${escapeHtml(it.path)}">Reveal</button>
              <button class="btn btn-ghost btn-sm" data-copy-path="${escapeHtml(it.path)}">Copy</button>
            </td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}

async function triggerIndexBuild(customRoots = null) {
  const res = await api().start_search_index_build(customRoots);
  if (!res.ok) return toast(res.error || "Busy.", "warning");
  startPolling();
}

// -- Storage Analyzer + Visual Map Treemap + Graphs --
async function loadAnalyzer() {
  const s = STATE.analyzer;
  const tableCard = document.getElementById("analyzer-table-card");
  const mapCard = document.getElementById("analyzer-map-card");
  const graphsCard = document.getElementById("analyzer-graphs-card");
  const controls = document.getElementById("analyzer-table-controls");

  const data = await api().get_analyzer_data(s.tab === "map" || s.tab === "graphs" ? "files" : s.tab, s.sortBy, s.desc, s.query, s.page, 50);
  const catEl = document.getElementById("analyzer-categories");
  const extEl = document.getElementById("analyzer-extensions");
  const wrap = document.getElementById("analyzer-table-wrap");

  if (!data.has_scan) {
    tableCard.classList.remove("hidden");
    mapCard.classList.add("hidden");
    graphsCard.classList.add("hidden");
    controls.classList.remove("hidden");
    catEl.innerHTML = `<div class="muted">Run a scan to visualize storage by category.</div>`;
    extEl.innerHTML = `<div class="muted">No extension statistics yet.</div>`;
    wrap.innerHTML = emptyState("hard-drive", "No scan data yet", "Click 'Scan Storage' to inspect largest folders, visual map, graphs, largest files, and file types.");
    document.getElementById("analyzer-page-info").textContent = "No scan results yet";
    document.getElementById("btn-page-prev").disabled = true;
    document.getElementById("btn-page-next").disabled = true;
    return;
  }

  const jInfo = data.junction_count ? ` · ${data.junction_count} junction(s) skipped safely` : "";
  document.getElementById("analyzer-sub").textContent = `${data.total_files.toLocaleString()} files · ${data.total_bytes_label} scanned in ${data.elapsed_seconds}s${data.skipped_errors ? ` · ${data.skipped_errors} skipped` : ""}${jInfo}`;

  catEl.innerHTML = data.categories
    .map(
      (c) => `
      <div class="cat-bar-row">
        <span class="cat-bar-name">${escapeHtml(c.category)}</span>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.max(c.bytes > 0 ? 1.5 : 0, c.percent)}%;background:${CAT_COLORS[c.category] || "#64748b"}"></div></div>
        <span class="cat-bar-val">${escapeHtml(c.label)} (${c.count})</span>
      </div>`
    )
    .join("");

  extEl.innerHTML = data.top_extensions
    .map(
      (e) => `
      <div class="ext-row">
        <div><span class="ext-tag">${escapeHtml(e.ext)}</span> <span class="muted">· ${e.count} files</span></div>
        <strong>${escapeHtml(e.label)}</strong>
      </div>`
    )
    .join("");

  if (s.tab === "map") {
    tableCard.classList.add("hidden");
    graphsCard.classList.add("hidden");
    controls.classList.add("hidden");
    mapCard.classList.remove("hidden");
    await loadTreemap(s.mapPath);
    return;
  }

  if (s.tab === "graphs") {
    tableCard.classList.add("hidden");
    mapCard.classList.add("hidden");
    controls.classList.add("hidden");
    graphsCard.classList.remove("hidden");
    await loadAnalyzerGraphs();
    return;
  }

  tableCard.classList.remove("hidden");
  controls.classList.remove("hidden");
  mapCard.classList.add("hidden");
  graphsCard.classList.add("hidden");

  if (!data.items.length) {
    wrap.innerHTML = emptyState("search", "No matching items", "Try clearing your search filter.");
  } else if (s.tab === "files") {
    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr><th>File</th><th>Category</th><th style="text-align:right">Size</th><th style="text-align:right">Modified</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>
          ${data.items.map((f) => `
            <tr>
              <td><div class="cell-primary">${escapeHtml(f.name)}</div><div class="cell-sub" title="${escapeHtml(f.parent)}">${escapeHtml(f.parent)}</div></td>
              <td><span class="pill ${CAT_PILL[f.category] || ""}">${escapeHtml(f.category)}</span></td>
              <td class="cell-num">${escapeHtml(f.size_label)}</td>
              <td class="cell-num muted">${escapeHtml(f.mtime_label)}</td>
              <td class="cell-actions">
                <button class="btn btn-secondary btn-sm" data-preview="${escapeHtml(f.path)}">Preview</button>
                <button class="btn btn-ghost btn-sm" data-reveal="${escapeHtml(f.path)}">Open</button>
              </td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  } else if (s.tab === "folders") {
    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Folder</th><th style="text-align:right">Files</th><th style="text-align:right">Size</th><th style="text-align:right">Share</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>
          ${data.items.map((d) => `
            <tr>
              <td><div class="cell-primary">${escapeHtml(d.name)}</div><div class="cell-sub" title="${escapeHtml(d.path)}">${escapeHtml(d.path)}</div></td>
              <td class="cell-num muted">${d.file_count.toLocaleString()}</td>
              <td class="cell-num">${escapeHtml(d.size_label)}</td>
              <td class="cell-num muted">${d.percent.toFixed(1)}%</td>
              <td class="cell-actions">
                <button class="btn btn-secondary btn-sm" data-map-drill="${escapeHtml(d.path)}">Map</button>
                <button class="btn btn-ghost btn-sm" data-reveal="${escapeHtml(d.path)}">Open</button>
              </td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  } else {
    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Extension</th><th style="width:40%">Distribution</th><th style="text-align:right">Files</th><th style="text-align:right">Total Size</th></tr></thead>
        <tbody>
          ${data.items.map((e) => `
            <tr>
              <td><span class="ext-tag">${escapeHtml(e.ext)}</span></td>
              <td><div class="progress-track"><div class="progress-fill" style="width:${Math.max(1.5, e.percent)}%"></div></div></td>
              <td class="cell-num muted">${e.count.toLocaleString()}</td>
              <td class="cell-num">${escapeHtml(e.size_label)} (${e.percent.toFixed(1)}%)</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  const start = data.total_items ? data.page * data.page_size + 1 : 0;
  const end = Math.min(data.total_items, (data.page + 1) * data.page_size);
  document.getElementById("analyzer-page-info").textContent = data.total_items
    ? `Showing ${start}–${end} of ${data.total_items.toLocaleString()} · Page ${data.page + 1} of ${data.max_page + 1}`
    : "0 matching items";
  document.getElementById("btn-page-prev").disabled = data.page <= 0;
  document.getElementById("btn-page-next").disabled = data.page >= data.max_page;
}

async function loadTreemap(folderPath = "") {
  const data = await api().get_treemap_data(folderPath || null);
  STATE.analyzer.mapPath = folderPath || "";
  document.getElementById("map-total-lbl").textContent = data.total_label || "0 B";

  const bcEl = document.getElementById("map-breadcrumbs");
  bcEl.innerHTML = (data.breadcrumbs || [])
    .map((b, i) => `${i > 0 ? `<span class="crumb-sep">›</span>` : ""}<button class="crumb-btn" data-map-drill="${escapeHtml(b.path)}">${escapeHtml(b.label)}</button>`)
    .join("");

  const grid = document.getElementById("treemap-grid");
  if (!data.nodes || !data.nodes.length) {
    grid.innerHTML = emptyState("hard-drive", "Empty folder", "No scanned files inside this folder.");
  } else {
    grid.innerHTML = data.nodes
      .map((n) => {
        const grow = Math.max(1, Math.round(n.percent));
        const basis = Math.max(14, Math.min(62, Math.round(n.percent * 1.15)));
        const bg = CAT_COLORS[n.category] || "#475569";
        const attr = n.kind === "folder" ? `data-map-drill="${escapeHtml(n.path)}"` : (n.kind === "file" ? `data-preview="${escapeHtml(n.path)}"` : "");
        const tag = n.kind === "folder" ? `📁 ${n.file_count} files` : n.category;
        return `
          <button class="tm-tile" ${attr} style="flex:${grow} 1 ${basis}%;background:linear-gradient(135deg, ${bg}, color-mix(in srgb, ${bg} 76%, #000))" title="${escapeHtml(n.path)} — ${escapeHtml(n.size_label)} (${n.percent}%)">
            <div class="tm-name">${escapeHtml(n.name)}</div>
            <div class="tm-meta"><span>${escapeHtml(tag)}</span><strong>${escapeHtml(n.size_label)} · ${n.percent}%</strong></div>
          </button>`;
      })
      .join("");
  }

  const jBox = document.getElementById("map-junctions-box");
  if (data.junctions && data.junctions.length > 0) {
    jBox.classList.remove("hidden");
    jBox.innerHTML = `<span class="muted" style="font-weight:600">Skipped Links / Junctions:</span>` +
      data.junctions.slice(0, 8).map((j) => `<span class="pill amber" title="${escapeHtml(j.path)}">Junction: ${escapeHtml(j.name)}${j.target ? " → " + escapeHtml(j.target) : ""}</span>`).join("");
  } else {
    jBox.classList.add("hidden");
  }
}

// -- Duplicate Finder --
async function loadDuplicates() {
  const data = await api().get_duplicates_data();
  STATE.duplicates.data = data;
  STATE.duplicates.sizeMap.clear();

  const list = document.getElementById("dup-groups-list");
  if (!data.group_count) {
    document.getElementById("dup-summary-text").textContent = data.has_scan
      ? "No exact duplicate files found."
      : "No duplicate scan completed yet.";
    list.innerHTML = `<div class="card">${emptyState("copy", "No duplicates detected", "Click 'Find Duplicates' or 'Compare Two Folders' (e.g. C: vs D:) to verify exact SHA-256 copies.")}</div>`;
    updateFloatingDock();
    return;
  }

  const scopePrefix = data.scope_label ? `${data.scope_label} · ` : "";
  document.getElementById("dup-summary-text").textContent =
    `${scopePrefix}${data.group_count} group(s) · ${data.total_copies} extra copy file(s) · ${data.total_recoverable_label} recoverable`;

  list.innerHTML = data.groups
    .map((g) => {
      g.files.forEach((f) => STATE.duplicates.sizeMap.set(f.path, f.size));
      const canCompareImgs = g.files.length >= 2 && isImageName(g.files[0].name) && isImageName(g.files[1].name);
      return `
        <div class="card dup-group">
          <div class="dup-group-head">
            <span class="dup-group-title">Group ${g.index} · ${g.files.length} identical files (${escapeHtml(g.size_label)} each)</span>
            <div class="dup-group-meta">
              ${canCompareImgs ? `<button class="btn btn-secondary btn-sm" data-cmp-a="${escapeHtml(g.files[0].path)}" data-cmp-b="${escapeHtml(g.files[1].path)}">Compare Images</button>` : ""}
              <button class="btn btn-ghost btn-sm" data-grp-select="${g.index}">Select Copies</button>
              <span class="hash-chip">SHA-256: ${escapeHtml(g.sha256_short)}…</span>
              <span class="pill green">Save ${escapeHtml(g.recoverable_label)}</span>
            </div>
          </div>
          ${g.files.map((f) => {
            const checked = STATE.duplicates.selected.has(f.path) ? "checked" : "";
            return `
              <div class="dup-row">
                <input type="checkbox" class="chk" data-dup-path="${escapeHtml(f.path)}" data-dup-group="${g.index}" ${checked} />
                <div style="min-width:0">
                  <div class="dup-name-line">
                    <span class="cell-primary">${escapeHtml(f.name)}</span>
                    ${f.is_original ? `<span class="pill green">ORIGINAL · Keep</span>` : `<span class="pill amber">COPY</span>`}
                  </div>
                  <div class="cell-sub" title="${escapeHtml(f.parent)}">${escapeHtml(f.parent)}</div>
                </div>
                <span class="dup-date">${escapeHtml(f.mtime_label)}</span>
                <div class="cell-actions">
                  <button class="btn btn-secondary btn-sm" data-preview="${escapeHtml(f.path)}">Preview</button>
                  <button class="btn btn-ghost btn-sm" data-reveal="${escapeHtml(f.path)}">Open</button>
                </div>
              </div>`;
          }).join("")}
        </div>`;
    })
    .join("");

  updateFloatingDock();
}

function applyDuplicatePreset(mode) {
  const groups = STATE.duplicates.data?.groups || [];
  STATE.duplicates.selected.clear();
  groups.forEach((g) => {
    if (g.files.length < 2) return;
    let keep = g.files[0];
    if (mode === "oldest") {
      keep = g.files.reduce((a, b) => ((a.mtime || 0) <= (b.mtime || 0) ? a : b));
    } else if (mode === "newest") {
      keep = g.files.reduce((a, b) => ((a.mtime || 0) >= (b.mtime || 0) ? a : b));
    } else if (mode === "shortest") {
      keep = g.files.reduce((a, b) => (a.path.length <= b.path.length ? a : b));
    }
    g.files.forEach((f) => {
      if (f.path !== keep.path) STATE.duplicates.selected.add(f.path);
    });
  });
  loadDuplicates();
}

// -- Folder Organizer --
async function generateOrganizerPreview() {
  const res = await api().get_organizer_preview(STATE.organizer.target, STATE.organizer.customPath);
  if (!res.ok) return toast(res.error || "Could not preview folder.", "error");
  STATE.organizer.data = res;
  STATE.organizer.selected = new Set(res.actions.map((a) => a.source_path));
  renderOrganizerState();
}

function renderOrganizerState() {
  const pathEl = document.getElementById("org-target-path");
  const chipsEl = document.getElementById("org-category-chips");
  const wrap = document.getElementById("org-preview-wrap");
  const data = STATE.organizer.data;

  if (!data) {
    pathEl.textContent = STATE.organizer.target === "Custom" && STATE.organizer.customPath
      ? STATE.organizer.customPath
      : (STATE.demoMode ? `Demo Sandbox / ${STATE.organizer.target}` : `${STATE.organizer.target} folder`);
    chipsEl.innerHTML = "";
    wrap.innerHTML = emptyState("folder-kanban", "Preview before moving", "Click 'Generate Preview' to see how loose files would be grouped into Documents, Images, Videos, Audio, Archives, Installers, and Other.");
    updateFloatingDock();
    return;
  }

  pathEl.textContent = data.target_path;
  chipsEl.innerHTML = data.category_counts
    .map((c) => `<span class="pill ${CAT_PILL[c.category] || ""}">${escapeHtml(c.category)}: ${c.count}</span>`)
    .join("");

  if (!data.actions.length) {
    wrap.innerHTML = emptyState("folder-kanban", "Already tidy!", "No loose top-level files found to organize in this folder.");
    updateFloatingDock();
    return;
  }

  const allOrgChecked = data.actions.length > 0 && data.actions.every((a) => STATE.organizer.selected.has(a.source_path));
  wrap.innerHTML = `
    <table class="data-table">
      <thead><tr><th style="width:36px"><input type="checkbox" class="chk" id="org-select-all" ${allOrgChecked ? "checked" : ""} title="Select / deselect all" /></th><th>File &amp; Proposed Destination</th><th>Category</th><th style="text-align:right">Size</th></tr></thead>
      <tbody>
        ${data.actions.map((a) => {
          const checked = STATE.organizer.selected.has(a.source_path) ? "checked" : "";
          const note = a.will_rename
            ? `→ ${a.category}\\${a.destination_name}  (auto-renamed to prevent overwrite)`
            : `→ ${a.category}\\${a.destination_name}`;
          return `
            <tr>
              <td><input type="checkbox" class="chk" data-org-path="${escapeHtml(a.source_path)}" ${checked} /></td>
              <td>
                <div class="cell-primary">${escapeHtml(a.source_name)}</div>
                <div class="cell-sub ${a.will_rename ? "warn" : ""}">${escapeHtml(note)}</div>
              </td>
              <td><span class="pill ${CAT_PILL[a.category] || ""}">${escapeHtml(a.category)}</span></td>
              <td class="cell-num">${escapeHtml(a.size_label)}</td>
            </tr>`;
        }).join("")}
      </tbody>
    </table>`;
  updateFloatingDock();
}

// -- Space Recovery + Dev Caches --
async function loadRecovery() {
  const data = await api().get_recovery_data(STATE.recovery.filter);
  STATE.recovery.data = data;
  data.candidates.forEach((c) => STATE.recovery.sizeMap.set(c.path, c.size));

  document.getElementById("rec-total-val").textContent = data.total_recoverable_label;
  document.getElementById("rec-total-sub").textContent = data.total_count
    ? `${data.total_count} safe cleanup candidate(s) • accurately de-duplicated`
    : "Run analysis to inspect safe cleanup candidates";

  renderDevCaches(data.dev_caches || [], data.dev_cache_total_label);
  renderRecoveryDonut(data);

  const filterNames = ["All", "Temporary Files", "Old Installers", "Large Unused Downloads", "Duplicate Copies", "Safe Leftovers"];
  document.getElementById("rec-filters").innerHTML = filterNames
    .map((name) => `<button class="filter-pill ${STATE.recovery.filter === name ? "active" : ""}" data-rec-filter="${escapeHtml(name)}">${escapeHtml(name)} (${data.category_counts[name] || 0})</button>`)
    .join("");

  const wrap = document.getElementById("rec-table-wrap");
  if (!data.candidates.length) {
    wrap.innerHTML = emptyState(
      "sparkles",
      data.has_scan ? "No candidates in this category" : "Ready to analyze",
      data.has_scan ? "Try choosing another category filter." : "Click 'Analyze Recoverable Space' to scan safely for cleanup opportunities."
    );
    updateFloatingDock();
    return;
  }

  const allRecChecked = data.candidates.length > 0 && data.candidates.every((c) => STATE.recovery.selected.has(c.path));
  wrap.innerHTML = `
    <table class="data-table">
      <thead><tr><th style="width:36px"><input type="checkbox" class="chk" id="rec-select-all" ${allRecChecked ? "checked" : ""} title="Select / deselect all visible" /></th><th>Candidate File</th><th>Reason</th><th style="text-align:right">Size</th><th style="text-align:right">Modified</th><th style="text-align:right">Action</th></tr></thead>
      <tbody>
        ${data.candidates.map((c) => {
          const checked = STATE.recovery.selected.has(c.path) ? "checked" : "";
          const badgeClass = c.reason_category === "Large Unused Downloads" ? "red" : (c.reason_category === "Safe Leftovers" ? "neutral" : "amber");
          return `
            <tr>
              <td><input type="checkbox" class="chk" data-rec-path="${escapeHtml(c.path)}" ${checked} /></td>
              <td>
                <div class="cell-primary">${escapeHtml(c.name)}</div>
                <div class="cell-sub" title="${escapeHtml(c.path)}">${escapeHtml(c.reason_detail)} · ${escapeHtml(c.parent)}</div>
              </td>
              <td><span class="pill ${badgeClass}">${escapeHtml(c.reason_category)}</span></td>
              <td class="cell-num">${escapeHtml(c.size_label)}</td>
              <td class="cell-num muted">${escapeHtml(c.mtime_label)}</td>
              <td class="cell-actions"><button class="btn btn-ghost btn-sm" data-reveal="${escapeHtml(c.path)}">Open</button></td>
            </tr>`;
        }).join("")}
      </tbody>
    </table>`;
  updateFloatingDock();
}

function renderDevCaches(caches, totalLabel) {
  const pill = document.getElementById("dev-cache-total-pill");
  const grid = document.getElementById("dev-cache-grid");
  if (!caches || !caches.length) {
    pill.textContent = "Opt-in";
    grid.innerHTML = `<div class="muted">Click <strong>Scan Caches</strong> to inspect npm, pnpm, pip, Gradle, Playwright, and Yarn caches (read-only).</div>`;
    return;
  }
  pill.textContent = `${totalLabel} detected`;
  grid.innerHTML = caches
    .map(
      (dc) => `
      <div class="cache-card">
        <div class="cache-info">
          <div class="cache-name">${escapeHtml(dc.name)}</div>
          <div class="cache-desc">${escapeHtml(dc.description)}</div>
          <div class="cell-sub" title="${escapeHtml(dc.path)}">${dc.file_count.toLocaleString()} files · ${escapeHtml(dc.path)}</div>
        </div>
        <div class="cache-right">
          <span class="cache-size">${escapeHtml(dc.size_label)}</span>
          <div style="display:flex;gap:4px">
            <button class="btn btn-ghost btn-sm" data-reveal="${escapeHtml(dc.path)}">Open</button>
            <button class="btn btn-danger-ghost btn-sm" data-clear-cache="${escapeHtml(dc.path)}" data-cache-name="${escapeHtml(dc.name)}" data-cache-size="${escapeHtml(dc.size_label)}">Recycle</button>
          </div>
        </div>
      </div>`
    )
    .join("");
}

// -- Recovery & Activity (with 1-click Batch Restore) --
async function loadActivity() {
  const data = await api().get_activity_data();
  STATE.activity.data = data;
  const wrap = document.getElementById("activity-content-wrap");

  if (STATE.activity.tab === "quarantine") {
    if (!data.quarantine_items.length) {
      wrap.innerHTML = emptyState("history", "No quarantine records yet", "Quarantined files, organized moves, and Recycle Bin deletions will appear here for safe tracking and restoration.");
      return;
    }
    const statusPill = {
      quarantined: ["Quarantined", "amber"],
      organized: ["Organized", ""],
      recycled: ["Recycle Bin", "red"],
      restored: ["Restored", "green"],
      missing: ["Missing", "neutral"],
    };
    const seenBatch = new Set();
    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Status</th><th>File &amp; Original Path</th><th style="text-align:right">Size</th><th style="text-align:right">Date</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>
          ${data.quarantine_items.map((r) => {
            const [lbl, cls] = statusPill[r.status] || [r.status, "neutral"];
            const showBatchBtn = r.batch_restorable_count >= 2 && !seenBatch.has(r.batch_id) && (r.status === "quarantined" || r.status === "organized");
            if (showBatchBtn) seenBatch.add(r.batch_id);
            return `
              <tr>
                <td><span class="pill ${cls}">${escapeHtml(lbl)}</span></td>
                <td>
                  <div class="cell-primary">${escapeHtml(r.name)}</div>
                  <div class="cell-sub" title="${escapeHtml(r.original_path)}">Original: ${escapeHtml(r.original_path)}</div>
                  ${r.notes ? `<div class="cell-sub">${escapeHtml(r.notes)}</div>` : ""}
                </td>
                <td class="cell-num">${escapeHtml(r.size_label)}</td>
                <td class="cell-num muted">${escapeHtml(r.timestamp)}</td>
                <td class="cell-actions">
                  ${showBatchBtn ? `<button class="btn btn-secondary btn-sm" data-restore-batch="${escapeHtml(r.batch_id)}">Restore Batch (${r.batch_restorable_count})</button>` : ""}
                  ${(r.status === "quarantined" || r.status === "organized") ? `<button class="btn btn-success btn-sm" data-restore-id="${r.id}">Restore</button>` : ""}
                  ${r.status === "quarantined" ? `<button class="btn btn-danger-ghost btn-sm" data-recycle-id="${r.id}" data-recycle-name="${escapeHtml(r.name)}" data-recycle-size="${escapeHtml(r.size_label)}">Recycle Bin</button>` : ""}
                </td>
              </tr>`;
          }).join("")}
        </tbody>
      </table>`;
  } else {
    if (!data.activities.length) {
      wrap.innerHTML = emptyState("history", "No activity history", "Every scan, move, quarantine, restore, and deletion is logged locally in SQLite.");
      return;
    }
    wrap.innerHTML = `
      <table class="data-table">
        <thead><tr><th>Action</th><th>Summary</th><th style="text-align:right">Files</th><th style="text-align:right">Size</th><th style="text-align:right">Timestamp</th></tr></thead>
        <tbody>
          ${data.activities.map((a) => `
            <tr>
              <td><span class="pill">${escapeHtml(a.action_type)}</span></td>
              <td>${escapeHtml(a.summary)}</td>
              <td class="cell-num muted">${a.file_count}</td>
              <td class="cell-num">${escapeHtml(a.bytes_label)}</td>
              <td class="cell-num muted">${escapeHtml(a.timestamp)}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }
}

// -- Floating Bottom Action Dock --
function updateFloatingDock() {
  const dock = document.getElementById("floating-dock");
  const summary = document.getElementById("dock-summary");
  const actions = document.getElementById("dock-actions");

  if (STATE.route === "duplicates" && STATE.duplicates.selected.size > 0) {
    let total = 0;
    STATE.duplicates.selected.forEach((p) => { total += STATE.duplicates.sizeMap.get(p) || 0; });
    summary.textContent = `${STATE.duplicates.selected.size} duplicate copy file(s) selected · ${formatBytes(total)}`;
    actions.innerHTML = `
      <button class="btn btn-primary btn-sm" id="dock-dup-quarantine">Move to Quarantine</button>
      <button class="btn btn-danger btn-sm" id="dock-dup-recycle">Send to Recycle Bin</button>`;
    dock.classList.remove("hidden");
    document.getElementById("dock-dup-quarantine").onclick = () => confirmDuplicatesAction("quarantine");
    document.getElementById("dock-dup-recycle").onclick = () => confirmDuplicatesAction("recycle");
    return;
  }

  if (STATE.route === "organizer" && STATE.organizer.data && STATE.organizer.data.actions.length > 0) {
    const selCount = STATE.organizer.selected.size;
    summary.textContent = `${selCount} of ${STATE.organizer.data.actions.length} file(s) ready to organize`;
    actions.innerHTML = `
      <button class="btn btn-secondary btn-sm" id="dock-org-cancel">Cancel Preview</button>
      <button class="btn btn-success btn-sm" id="dock-org-approve" ${selCount ? "" : "disabled"}>Approve &amp; Move Files</button>`;
    dock.classList.remove("hidden");
    document.getElementById("dock-org-cancel").onclick = () => { STATE.organizer.data = null; STATE.organizer.selected.clear(); renderOrganizerState(); };
    document.getElementById("dock-org-approve").onclick = confirmOrganizerExecute;
    return;
  }

  if (STATE.route === "recovery" && STATE.recovery.selected.size > 0) {
    let total = 0;
    STATE.recovery.selected.forEach((p) => { total += STATE.recovery.sizeMap.get(p) || 0; });
    summary.textContent = `${STATE.recovery.selected.size} candidate(s) selected · ${formatBytes(total)}`;
    actions.innerHTML = `
      <button class="btn btn-primary btn-sm" id="dock-rec-quarantine">Quarantine Selected</button>
      <button class="btn btn-danger btn-sm" id="dock-rec-recycle">Send to Recycle Bin</button>`;
    dock.classList.remove("hidden");
    document.getElementById("dock-rec-quarantine").onclick = () => confirmRecoveryAction("quarantine");
    document.getElementById("dock-rec-recycle").onclick = () => confirmRecoveryAction("recycle");
    return;
  }

  dock.classList.add("hidden");
}

function emptyState(icon, title, desc) {
  return `<div class="empty-state"><div class="empty-icon">${ICONS[icon] || ""}</div><h4>${escapeHtml(title)}</h4><p>${escapeHtml(desc)}</p></div>`;
}

// -- Modals --
function openConfirmModal({ title, desc, items, note, confirmLabel, destructive, onConfirm }) {
  document.getElementById("confirm-title").textContent = title;
  document.getElementById("confirm-desc").textContent = desc;
  const listEl = document.getElementById("confirm-file-list");
  listEl.innerHTML = items.slice(0, 200)
    .map(([path, size]) => `<div class="modal-file-row"><span>${escapeHtml(path)}</span><span>${escapeHtml(size)}</span></div>`)
    .join("");
  if (items.length > 200) {
    listEl.innerHTML += `<div class="muted" style="text-align:center;padding:8px">…and ${items.length - 200} more file(s)</div>`;
  }
  const noteEl = document.getElementById("confirm-note");
  noteEl.className = destructive ? "callout danger" : "callout";
  noteEl.innerHTML = `${ICONS["info"]}<span>${escapeHtml(note)}</span>`;
  const okBtn = document.getElementById("confirm-ok");
  okBtn.textContent = confirmLabel;
  okBtn.className = destructive ? "btn btn-danger" : "btn btn-primary";
  STATE.confirmCb = onConfirm;
  document.getElementById("confirm-modal").classList.remove("hidden");
}

function closeConfirmModal() {
  document.getElementById("confirm-modal").classList.add("hidden");
  STATE.confirmCb = null;
}

async function openPreviewModal(path) {
  const res = await api().preview_file(path);
  if (!res.ok) return toast(res.error || "Cannot preview file.", "error");
  STATE.previewPath = res.path;
  document.getElementById("preview-title").textContent = res.name;

  let extraRow = "";
  if (res.dimensions) extraRow = `<div class="mk">Dimensions</div><div class="mv">${escapeHtml(res.dimensions)}</div>`;
  else if (res.line_count) extraRow = `<div class="mk">Lines</div><div class="mv">${res.line_count.toLocaleString()}</div>`;
  else if (typeof res.archive_total === "number") extraRow = `<div class="mk">Archive</div><div class="mv">${res.archive_total.toLocaleString()} item(s) inside ZIP</div>`;

  document.getElementById("preview-meta").innerHTML = `
    <div class="mk">Location</div><div class="mv">${escapeHtml(res.parent)}</div>
    <div class="mk">Size</div><div class="mv">${escapeHtml(res.size_label)}</div>
    <div class="mk">Modified</div><div class="mv">${escapeHtml(res.mtime_label)}</div>
    ${extraRow}
    <div class="mk">SHA-256</div><div class="mv" style="font-family:var(--mono);font-size:11px">${escapeHtml(res.sha256)}</div>`;

  const body = document.getElementById("preview-body");
  if (res.preview_kind === "image") {
    body.innerHTML = `<img src="${res.preview_data}" alt="${escapeHtml(res.name)}" />`;
  } else if (res.preview_kind === "text") {
    body.innerHTML = `<pre>${escapeHtml(res.preview_data)}</pre>`;
  } else if (res.preview_kind === "archive") {
    const rows = (res.archive_entries || [])
      .map((e) => `<tr><td>${e.is_dir ? "📁 " : ""}${escapeHtml(e.name)}</td><td style="text-align:right;color:var(--text-3)">${e.is_dir ? "" : escapeHtml(e.size_label)}</td></tr>`)
      .join("");
    body.innerHTML = `<table class="zip-table">${rows}</table>`;
  } else {
    body.innerHTML = `<div class="muted" style="text-align:center">Preview is available for images, text/code, and ZIP archives.<br/>Use <strong>Reveal in Explorer</strong> to inspect this file.</div>`;
  }
  document.getElementById("preview-modal").classList.remove("hidden");
}

function closePreviewModal() {
  document.getElementById("preview-modal").classList.add("hidden");
}

// -- Ctrl+K Command Palette --
const PALETTE_COMMANDS = [
  { title: "Go to Overview", sub: "Drive health, KPIs, and activity", run: () => navigate("dashboard") },
  { title: "Instant File Search", sub: "Search C: and D: in milliseconds (Ctrl+F)", run: () => navigate("search") },
  { title: "Rebuild Search Index", sub: "Refresh SQLite FTS5 trigram index", run: () => triggerIndexBuild() },
  { title: "Go to Storage Analyzer", sub: "Largest files, folders, and types", run: () => navigate("analyzer") },
  { title: "Open Visual Map (Treemap)", sub: "Interactive folder space explorer", run: () => { STATE.analyzer.tab = "map"; syncAnalyzerTabUI(); navigate("analyzer"); } },
  { title: "Open Storage Graphs", sub: "Sunburst, age histogram & size tiers", run: () => { STATE.analyzer.tab = "graphs"; syncAnalyzerTabUI(); navigate("analyzer"); } },
  { title: "Go to Duplicate Finder", sub: "SHA-256 verified duplicate copies", run: () => navigate("duplicates") },
  { title: "Go to Folder Organizer", sub: "Preview & tidy Downloads/Desktop/Documents", run: () => navigate("organizer") },
  { title: "Go to Space Recovery", sub: "Temp files, installers & dev caches", run: () => navigate("recovery") },
  { title: "Go to Recovery & Activity", sub: "Restore batches & audit log", run: () => navigate("activity") },
  { title: "Run Full Scan", sub: "Read-only scan of active workspace", run: () => triggerFullScan() },
  { title: "Open Settings & Rules", sub: "Thresholds, YYYY-MM organizer & cache", run: () => openSettingsModal() },
  { title: "Toggle Light / Dark Theme", sub: "Switch appearance mode", run: async () => { const next = STATE.theme === "Dark" ? "Light" : "Dark"; applyTheme(next); await api().set_theme(next); } },
];

async function openCompareModal(pathA, pathB) {
  const res = await api().compare_images(pathA, pathB);
  if (!res.ok) return toast(res.error || "Could not compare images.", "error");
  const verdict = document.getElementById("compare-verdict");
  verdict.textContent = res.identical_bytes ? "100% Identical SHA-256" : "Different Content";
  verdict.className = res.identical_bytes ? "pill green" : "pill amber";
  const renderPane = (item, badgeText, badgeCls) => `
    <div class="compare-pane">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:13px">${escapeHtml(item.name)}</strong>
        <span class="pill ${badgeCls}">${badgeText}</span>
      </div>
      <div class="compare-img-wrap"><img src="${item.thumb}" alt="${escapeHtml(item.name)}" /></div>
      <div class="compare-meta">
        <span><strong>Size:</strong> ${escapeHtml(item.size_label)} · <strong>Dimensions:</strong> ${escapeHtml(item.dimensions)}</span>
        <span><strong>Modified:</strong> ${escapeHtml(item.mtime_label)}</span>
        <span><strong>SHA-256:</strong> <span style="font-family:var(--mono)">${escapeHtml(item.sha256_short)}…</span></span>
        <span><strong>Path:</strong> ${escapeHtml(item.path)}</span>
      </div>
    </div>`;
  document.getElementById("compare-grid").innerHTML = renderPane(res.a, "ORIGINAL", "green") + renderPane(res.b, "COPY", "amber");
  document.getElementById("compare-modal").classList.remove("hidden");
}

function closeCompareModal() {
  document.getElementById("compare-modal").classList.add("hidden");
}

async function openSettingsModal() {
  const s = await api().get_settings();
  document.getElementById("set-large-mb").value = String(s.large_file_mb);
  document.getElementById("set-old-days").value = String(s.old_download_days);
  document.getElementById("set-by-date").checked = Boolean(s.organize_by_date);
  document.getElementById("set-ignore-exts").value = s.ignore_extensions || "";
  document.getElementById("settings-modal").classList.remove("hidden");
}

function closeSettingsModal() {
  document.getElementById("settings-modal").classList.add("hidden");
}

function openPalette() {
  document.getElementById("palette-modal").classList.remove("hidden");
  const inp = document.getElementById("palette-input");
  inp.value = "";
  renderPalette("");
  setTimeout(() => inp.focus(), 20);
}

function closePalette() {
  document.getElementById("palette-modal").classList.add("hidden");
}

async function renderPalette(query) {
  const q = (query || "").trim().toLowerCase();
  const resEl = document.getElementById("palette-results");
  const matchedCmds = PALETTE_COMMANDS.filter((c) => !q || c.title.toLowerCase().includes(q) || c.sub.toLowerCase().includes(q));
  let fileHits = [];
  if (q.length >= 2 && api()) {
    const sr = await api().global_search(q, 8);
    fileHits = sr.items || [];
  }

  const html = [];
  matchedCmds.forEach((c, idx) => {
    html.push(`<button class="palette-item" data-pal-cmd="${idx}"><div><div class="palette-title">${escapeHtml(c.title)}</div><div class="palette-sub">${escapeHtml(c.sub)}</div></div><span class="pill neutral">Command</span></button>`);
  });
  fileHits.forEach((f) => {
    html.push(`<button class="palette-item" data-pal-file="${escapeHtml(f.path)}"><div><div class="palette-title">${escapeHtml(f.name)}</div><div class="palette-sub">${escapeHtml(f.subtitle)}</div></div><span class="pill">Preview</span></button>`);
  });
  resEl.innerHTML = html.join("") || `<div class="muted" style="padding:18px;text-align:center">No matching commands or scanned files.</div>`;
  resEl._cmds = matchedCmds;
}

function syncAnalyzerTabUI() {
  document.querySelectorAll("#analyzer-tabs .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === STATE.analyzer.tab);
  });
}

// -- Action Confirmations --
function confirmDuplicatesAction(kind) {
  const paths = Array.from(STATE.duplicates.selected);
  if (!paths.length) return;
  const items = paths.map((p) => [p, formatBytes(STATE.duplicates.sizeMap.get(p) || 0)]);
  const total = formatBytes(paths.reduce((s, p) => s + (STATE.duplicates.sizeMap.get(p) || 0), 0));
  const isRecycle = kind === "recycle";
  openConfirmModal({
    title: isRecycle ? "Send Duplicate Copies to Recycle Bin" : "Move Duplicate Copies to Quarantine",
    desc: `Review the exact ${paths.length} duplicate copy file(s) (${total}):`,
    items,
    note: isRecycle
      ? "Items sent to the Windows Recycle Bin can be recovered until it is emptied. Permanently deleted files cannot always be recovered."
      : "Quarantined files are safely preserved and can be restored to their original paths anytime from Recovery & Activity.",
    confirmLabel: isRecycle ? "Send to Recycle Bin" : "Move to Quarantine",
    destructive: isRecycle,
    onConfirm: async () => {
      const res = isRecycle
        ? await api().execute_recycle(paths, "Duplicate copy cleanup")
        : await api().execute_quarantine(paths, "Duplicate copy cleanup");
      toast(res.message || "Done.", "success");
      STATE.duplicates.selected.clear();
      await loadDuplicates();
      await refreshBadges();
    },
  });
}

function confirmOrganizerExecute() {
  const sel = Array.from(STATE.organizer.selected);
  if (!sel.length || !STATE.organizer.data) return;
  const actions = STATE.organizer.data.actions.filter((a) => STATE.organizer.selected.has(a.source_path));
  const items = actions.map((a) => [`${a.source_name}  →  ${a.category}\\${a.destination_name}${a.will_rename ? " (renamed)" : ""}`, a.size_label]);
  openConfirmModal({
    title: "Confirm Folder Organization",
    desc: `Move ${actions.length} file(s) inside ${STATE.organizer.data.target_path}?`,
    items,
    note: "Every move is recorded in Recovery & Activity for one-click individual or batch restoration. Existing files are never overwritten.",
    confirmLabel: "Approve & Move Files",
    destructive: false,
    onConfirm: async () => {
      const res = await api().execute_organizer(sel);
      if (!res.ok) return toast(res.error || "Failed to organize.", "error");
      toast(res.message, "success");
      STATE.organizer.data = null;
      STATE.organizer.selected.clear();
      renderOrganizerState();
      await refreshBadges();
    },
  });
}

function confirmRecoveryAction(kind) {
  const paths = Array.from(STATE.recovery.selected);
  if (!paths.length) return;
  const items = paths.map((p) => [p, formatBytes(STATE.recovery.sizeMap.get(p) || 0)]);
  const total = formatBytes(paths.reduce((s, p) => s + (STATE.recovery.sizeMap.get(p) || 0), 0));
  const isRecycle = kind === "recycle";
  openConfirmModal({
    title: isRecycle ? "Send Cleanup Candidates to Recycle Bin" : "Quarantine Cleanup Candidates",
    desc: `Review the exact ${paths.length} file(s) (${total}):`,
    items,
    note: isRecycle
      ? "Items sent to the Windows Recycle Bin can be recovered until it is emptied. Permanently deleted files cannot always be recovered."
      : "Quarantined files can be restored to their original paths anytime from Recovery & Activity.",
    confirmLabel: isRecycle ? "Send to Recycle Bin" : "Move to Quarantine",
    destructive: isRecycle,
    onConfirm: async () => {
      const res = isRecycle
        ? await api().execute_recycle(paths, "Space Recovery cleanup")
        : await api().execute_quarantine(paths, "Space Recovery cleanup");
      toast(res.message || "Done.", "success");
      STATE.recovery.selected.clear();
      await loadRecovery();
      await refreshBadges();
    },
  });
}

// -- Wire Events --
function wireEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.route));
  });

  // History area chart toggle (Free Space / Recoverable)
  document.querySelectorAll("#history-chart-mode .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#history-chart-mode .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      STATE.historyMode = btn.dataset.hmode;
      if (STATE.lastDashboard) renderHistoryAreaChart(STATE.lastDashboard);
    });
  });

  // Global chart hover tooltips & Sunburst center readout
  document.body.addEventListener("mouseover", (e) => {
    const tipEl = e.target.closest("[data-tip-title]");
    if (tipEl) showTooltip(e, tipEl.dataset.tipTitle, tipEl.dataset.tipBody || "");
    const sbEl = e.target.closest("[data-sb-title]");
    if (sbEl) {
      const ctr = document.getElementById("sb-center");
      if (ctr) {
        ctr.innerHTML = `<div class="sb-center-title">${escapeHtml(sbEl.dataset.sbTitle)}</div><div class="sb-center-val">${escapeHtml(sbEl.dataset.sbVal)}</div><div class="sb-center-sub">${escapeHtml(sbEl.dataset.sbSub)}</div>`;
      }
    }
  });
  document.body.addEventListener("mousemove", (e) => {
    if (!document.getElementById("chart-tooltip").classList.contains("hidden")) moveTooltip(e);
  });
  document.body.addEventListener("mouseout", (e) => {
    if (e.target.closest("[data-tip-title]")) hideTooltip();
  });

  // Keyboard shortcuts: Ctrl+K, Ctrl+F, Esc, Space Quick Look
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (document.getElementById("palette-modal").classList.contains("hidden")) openPalette();
      else closePalette();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      navigate("search");
    } else if (e.key === "Escape") {
      closePalette();
      closeConfirmModal();
      closePreviewModal();
      closeCompareModal();
      closeSettingsModal();
    } else if (e.key === " " && document.activeElement && document.activeElement.matches("[data-preview]")) {
      e.preventDefault();
      openPreviewModal(document.activeElement.dataset.preview);
    }
  });

  document.getElementById("btn-open-settings").addEventListener("click", openSettingsModal);
  document.getElementById("settings-close").addEventListener("click", closeSettingsModal);
  document.getElementById("settings-cancel").addEventListener("click", closeSettingsModal);
  document.getElementById("settings-modal").addEventListener("click", (e) => {
    if (e.target.id === "settings-modal") closeSettingsModal();
  });
  document.getElementById("settings-save").addEventListener("click", async () => {
    const patch = {
      large_file_mb: Number(document.getElementById("set-large-mb").value),
      old_download_days: Number(document.getElementById("set-old-days").value),
      organize_by_date: Boolean(document.getElementById("set-by-date").checked),
      ignore_extensions: document.getElementById("set-ignore-exts").value,
    };
    const res = await api().update_settings(patch);
    closeSettingsModal();
    if (res.ok) {
      toast("Settings saved.", "success");
      await refreshCurrentView();
    }
  });
  document.getElementById("btn-check-updates").addEventListener("click", async () => {
    const statusEl = document.getElementById("update-status-text");
    statusEl.textContent = "Checking GitHub Releases…";
    const res = await api().check_for_updates();
    statusEl.textContent = res.message || "Unable to check updates.";
    if (res.ok && res.update_available) {
      toast(`New version v${res.latest_version} available! Opening releases page.`, "success");
      await api().open_external_url(res.release_url);
    } else if (res.ok) {
      toast(res.message, "success");
    } else {
      toast(res.message, "info");
    }
  });
  document.getElementById("btn-clear-cache").addEventListener("click", async () => {
    await api().clear_scan_cache();
    closeSettingsModal();
    STATE.duplicates.selected.clear();
    STATE.recovery.selected.clear();
    STATE.analyzer.mapPath = "";
    toast("Cached scan data cleared.", "info");
    await refreshBadges();
    await refreshCurrentView();
  });
  document.getElementById("compare-close").addEventListener("click", closeCompareModal);
  document.getElementById("compare-done").addEventListener("click", closeCompareModal);
  document.getElementById("compare-modal").addEventListener("click", (e) => {
    if (e.target.id === "compare-modal") closeCompareModal();
  });

  document.getElementById("btn-open-palette").addEventListener("click", openPalette);
  document.getElementById("palette-input").addEventListener("input", (e) => renderPalette(e.target.value));
  document.getElementById("palette-modal").addEventListener("click", (e) => {
    if (e.target.id === "palette-modal") closePalette();
  });

  document.body.addEventListener("click", async (e) => {
    const sDrive = e.target.closest("[data-sdrive]");
    if (sDrive) {
      STATE.search.drive = sDrive.dataset.sdrive;
      return loadSearchView();
    }

    const sCat = e.target.closest("[data-scat]");
    if (sCat) {
      STATE.search.category = sCat.dataset.scat;
      return loadSearchView();
    }

    const openBtn = e.target.closest("[data-open-path]");
    if (openBtn) {
      const res = await api().open_file(openBtn.dataset.openPath);
      if (!res.ok) toast(res.error || "Cannot open item.", "error");
      return;
    }

    const copyBtn = e.target.closest("[data-copy-path]");
    if (copyBtn) {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copyPath);
        toast("Path copied to clipboard.", "success");
      } catch {
        toast("Could not copy path.", "warning");
      }
      return;
    }

    const sbFilter = e.target.closest("[data-sb-filter]");
    if (sbFilter) {
      STATE.analyzer.tab = "files";
      STATE.analyzer.query = "";
      document.getElementById("analyzer-search").value = "";
      syncAnalyzerTabUI();
      return loadAnalyzer();
    }

    const gotoEl = e.target.closest("[data-goto]");
    if (gotoEl) return navigate(gotoEl.dataset.goto);

    const drivePill = e.target.closest("[data-drive-mount]");
    if (drivePill) {
      STATE.selectedDrive = drivePill.dataset.driveMount;
      return loadDashboard();
    }

    const drill = e.target.closest("[data-map-drill]");
    if (drill) {
      STATE.analyzer.tab = "map";
      STATE.analyzer.mapPath = drill.dataset.mapDrill;
      syncAnalyzerTabUI();
      if (STATE.route !== "analyzer") return navigate("analyzer");
      return loadAnalyzer();
    }

    const cmpBtn = e.target.closest("[data-cmp-a]");
    if (cmpBtn) return openCompareModal(cmpBtn.dataset.cmpA, cmpBtn.dataset.cmpB);

    const grpSel = e.target.closest("[data-grp-select]");
    if (grpSel) {
      const gIdx = Number(grpSel.dataset.grpSelect);
      const grp = (STATE.duplicates.data?.groups || []).find((g) => g.index === gIdx);
      if (grp) {
        grp.files.forEach((f) => {
          if (f.is_original) STATE.duplicates.selected.delete(f.path);
          else STATE.duplicates.selected.add(f.path);
        });
        loadDuplicates();
      }
      return;
    }

    const prevEl = e.target.closest("[data-preview]");
    if (prevEl) return openPreviewModal(prevEl.dataset.preview);

    const revEl = e.target.closest("[data-reveal]");
    if (revEl) return api().reveal_in_explorer(revEl.dataset.reveal);

    const recFilter = e.target.closest("[data-rec-filter]");
    if (recFilter) {
      STATE.recovery.filter = recFilter.dataset.recFilter;
      return loadRecovery();
    }

    const clearCacheBtn = e.target.closest("[data-clear-cache]");
    if (clearCacheBtn) {
      const path = clearCacheBtn.dataset.clearCache;
      const name = clearCacheBtn.dataset.cacheName;
      const size = clearCacheBtn.dataset.cacheSize;
      openConfirmModal({
        title: `Clear ${name}`,
        desc: "Send this developer cache folder to the Windows Recycle Bin? Tools will re-download needed packages automatically.",
        items: [[path, size]],
        note: "You can restore this folder from the Windows Recycle Bin until it is emptied. Permanently deleted files cannot always be recovered.",
        confirmLabel: "Send Cache to Recycle Bin",
        destructive: true,
        onConfirm: async () => {
          const res = await api().clear_dev_cache(path);
          toast(res.ok ? res.message : res.error, res.ok ? "success" : "error");
          await loadRecovery();
        },
      });
      return;
    }

    const restoreBatchBtn = e.target.closest("[data-restore-batch]");
    if (restoreBatchBtn) {
      const res = await api().restore_batch(restoreBatchBtn.dataset.restoreBatch);
      toast(res.ok ? res.message : res.error, res.ok ? "success" : "error");
      await loadActivity();
      await refreshBadges();
      return;
    }

    const restoreBtn = e.target.closest("[data-restore-id]");
    if (restoreBtn) {
      const res = await api().restore_quarantine_item(Number(restoreBtn.dataset.restoreId));
      toast(res.ok ? res.message : res.error, res.ok ? "success" : "error");
      await loadActivity();
      await refreshBadges();
      return;
    }

    const recycleQBtn = e.target.closest("[data-recycle-id]");
    if (recycleQBtn) {
      const id = Number(recycleQBtn.dataset.recycleId);
      openConfirmModal({
        title: "Send Quarantined File to Recycle Bin",
        desc: "Move this quarantined file into the Windows Recycle Bin?",
        items: [[recycleQBtn.dataset.recycleName, recycleQBtn.dataset.recycleSize]],
        note: "You can recover this item from the Windows Recycle Bin unless it is emptied. Permanently deleted files cannot always be recovered.",
        confirmLabel: "Send to Recycle Bin",
        destructive: true,
        onConfirm: async () => {
          const res = await api().recycle_quarantined_item(id);
          toast(res.ok ? "Sent to Windows Recycle Bin." : res.error, res.ok ? "success" : "error");
          await loadActivity();
          await refreshBadges();
        },
      });
      return;
    }

    const palCmd = e.target.closest("[data-pal-cmd]");
    if (palCmd) {
      const cmds = document.getElementById("palette-results")._cmds || [];
      const cmd = cmds[Number(palCmd.dataset.palCmd)];
      closePalette();
      if (cmd) await cmd.run();
      return;
    }

    const palFile = e.target.closest("[data-pal-file]");
    if (palFile) {
      closePalette();
      return openPreviewModal(palFile.dataset.palFile);
    }
  });

  // Checkboxes
  document.body.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-dup-path]")) {
      const path = t.dataset.dupPath;
      const gIdx = Number(t.dataset.dupGroup);
      if (t.checked) {
        const group = (STATE.duplicates.data?.groups || []).find((g) => g.index === gIdx);
        if (group) {
          const otherUnchecked = group.files.some((f) => f.path !== path && !STATE.duplicates.selected.has(f.path));
          if (!otherUnchecked) {
            t.checked = false;
            toast("Keep at least one copy in every duplicate group.", "warning");
            return;
          }
        }
        STATE.duplicates.selected.add(path);
      } else {
        STATE.duplicates.selected.delete(path);
      }
      updateFloatingDock();
    } else if (t.id === "org-select-all") {
      if (STATE.organizer.data) {
        if (t.checked) STATE.organizer.data.actions.forEach((a) => STATE.organizer.selected.add(a.source_path));
        else STATE.organizer.selected.clear();
        renderOrganizerState();
      }
    } else if (t.id === "rec-select-all") {
      if (STATE.recovery.data) {
        if (t.checked) STATE.recovery.data.candidates.forEach((c) => STATE.recovery.selected.add(c.path));
        else STATE.recovery.data.candidates.forEach((c) => STATE.recovery.selected.delete(c.path));
        loadRecovery();
      }
    } else if (t.matches("[data-org-path]")) {
      if (t.checked) STATE.organizer.selected.add(t.dataset.orgPath);
      else STATE.organizer.selected.delete(t.dataset.orgPath);
      updateFloatingDock();
    } else if (t.matches("[data-rec-path]")) {
      if (t.checked) STATE.recovery.selected.add(t.dataset.recPath);
      else STATE.recovery.selected.delete(t.dataset.recPath);
      updateFloatingDock();
    }
  });

  // Mode switch
  document.querySelectorAll("#mode-switch .seg-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const enable = btn.dataset.mode === "demo";
      if (enable === STATE.demoMode) return;
      const res = await api().set_demo_mode(enable);
      if (!res.ok) return toast(res.error, "warning");
      STATE.duplicates.selected.clear();
      STATE.recovery.selected.clear();
      STATE.organizer.data = null;
      STATE.analyzer.mapPath = "";
      applyDemoUI(res.demo_mode);
      renderDashboard(res.dashboard);
      await refreshCurrentView();
      toast(res.demo_mode ? "Switched to Demo Sandbox." : "Switched to My Computer.", "info");
    });
  });

  // Reset demo
  document.getElementById("btn-reset-demo").addEventListener("click", async () => {
    const res = await api().reset_demo_sandbox();
    if (!res.ok) return toast(res.error, "warning");
    STATE.duplicates.selected.clear();
    STATE.recovery.selected.clear();
    STATE.organizer.data = null;
    STATE.analyzer.mapPath = "";
    applyDemoUI(true);
    renderDashboard(res.dashboard);
    await refreshCurrentView();
    toast("Fresh Demo Sandbox created safely.", "success");
  });

  // Theme switch
  document.querySelectorAll("#theme-switch .seg-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const mode = btn.dataset.theme;
      applyTheme(mode);
      await api().set_theme(mode);
    });
  });

  // Scan triggers
  document.getElementById("btn-scan-computer").addEventListener("click", () => triggerFullScan());
  document.getElementById("btn-cancel-scan").addEventListener("click", () => api().cancel_scan());

  // Instant Search controls
  document.getElementById("btn-build-index").addEventListener("click", () => triggerIndexBuild());
  document.getElementById("btn-index-custom").addEventListener("click", async () => {
    const res = await api().pick_folder("Select folder to index for Instant Search");
    if (res.ok && res.path) triggerIndexBuild([res.path]);
  });
  document.getElementById("instant-search-input").addEventListener("input", (e) => {
    STATE.search.query = e.target.value;
    clearTimeout(STATE.search.timer);
    STATE.search.timer = setTimeout(runInstantSearch, 75);
  });
  document.getElementById("btn-search-clear").addEventListener("click", () => {
    STATE.search.query = "";
    const inp = document.getElementById("instant-search-input");
    inp.value = "";
    inp.focus();
    runInstantSearch();
  });
  document.getElementById("search-sort").addEventListener("change", (e) => {
    STATE.search.sortBy = e.target.value;
    runInstantSearch();
  });

  // Analyzer controls
  document.getElementById("analyzer-scope").addEventListener("change", async (e) => {
    if (e.target.value === "custom") {
      const res = await api().pick_folder("Select folder to analyze");
      if (res.ok && res.path) STATE.analyzer.customPath = res.path;
      else { e.target.value = "default"; STATE.analyzer.customPath = null; }
    } else {
      STATE.analyzer.customPath = null;
    }
  });
  document.getElementById("btn-analyzer-scan").addEventListener("click", () => {
    triggerFullScan(STATE.analyzer.customPath ? [STATE.analyzer.customPath] : null);
  });
  document.querySelectorAll("#analyzer-tabs .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      STATE.analyzer.tab = btn.dataset.tab;
      STATE.analyzer.page = 0;
      syncAnalyzerTabUI();
      loadAnalyzer();
    });
  });
  document.getElementById("analyzer-search").addEventListener("input", (e) => {
    STATE.analyzer.query = e.target.value;
    STATE.analyzer.page = 0;
    loadAnalyzer();
  });
  document.getElementById("analyzer-sort").addEventListener("change", (e) => {
    STATE.analyzer.sortBy = e.target.value;
    STATE.analyzer.page = 0;
    loadAnalyzer();
  });
  document.getElementById("btn-sort-dir").addEventListener("click", (e) => {
    STATE.analyzer.desc = !STATE.analyzer.desc;
    e.currentTarget.textContent = STATE.analyzer.desc ? "↓ Desc" : "↑ Asc";
    STATE.analyzer.page = 0;
    loadAnalyzer();
  });
  document.getElementById("btn-page-prev").addEventListener("click", () => {
    if (STATE.analyzer.page > 0) { STATE.analyzer.page--; loadAnalyzer(); }
  });
  document.getElementById("btn-page-next").addEventListener("click", () => {
    STATE.analyzer.page++;
    loadAnalyzer();
  });

  // Duplicate controls
  document.getElementById("btn-dup-scan").addEventListener("click", async () => {
    const res = await api().start_duplicate_scan();
    if (!res.ok) return toast(res.error, "warning");
    startPolling();
  });
  document.getElementById("btn-dup-compare").addEventListener("click", async () => {
    toast("Pick the FIRST folder (e.g. on C:)", "info");
    const a = await api().pick_folder("Pick first folder");
    if (!a.ok || !a.path) return;
    toast("Pick the SECOND folder (e.g. on D:)", "info");
    const b = await api().pick_folder("Pick second folder");
    if (!b.ok || !b.path) return;
    const res = await api().start_cross_folder_duplicate_scan(a.path, b.path);
    if (!res.ok) return toast(res.error, "warning");
    startPolling();
  });
  document.getElementById("btn-dup-keep-oldest").addEventListener("click", () => applyDuplicatePreset("oldest"));
  document.getElementById("btn-dup-keep-newest").addEventListener("click", () => applyDuplicatePreset("newest"));
  document.getElementById("btn-dup-keep-shortest").addEventListener("click", () => applyDuplicatePreset("shortest"));
  document.getElementById("btn-dup-clear").addEventListener("click", () => {
    STATE.duplicates.selected.clear();
    loadDuplicates();
  });

  // Organizer controls
  document.querySelectorAll("#org-target-seg .seg-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = btn.dataset.target;
      if (target === "Custom") {
        const res = await api().pick_folder("Select folder to organize");
        if (!res.ok || !res.path) return;
        STATE.organizer.customPath = res.path;
      }
      document.querySelectorAll("#org-target-seg .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      STATE.organizer.target = target;
      STATE.organizer.data = null;
      STATE.organizer.selected.clear();
      renderOrganizerState();
    });
  });
  document.getElementById("btn-org-preview").addEventListener("click", generateOrganizerPreview);

  // Recovery & Dev Caches controls
  document.getElementById("btn-rec-scan").addEventListener("click", async () => {
    const res = await api().start_recovery_scan();
    if (!res.ok) return toast(res.error, "warning");
    startPolling();
  });
  document.getElementById("btn-refresh-caches").addEventListener("click", async () => {
    toast("Scanning known dev caches (read-only)…", "info");
    const res = await api().get_dev_caches();
    renderDevCaches(res.dev_caches || [], res.total_label);
    toast(`Found ${(res.dev_caches || []).length} cache folder(s) (${res.total_label}).`, "success");
  });
  document.getElementById("btn-rec-select-visible").addEventListener("click", () => {
    (STATE.recovery.data?.candidates || []).forEach((c) => STATE.recovery.selected.add(c.path));
    loadRecovery();
  });
  document.getElementById("btn-rec-clear").addEventListener("click", () => {
    STATE.recovery.selected.clear();
    loadRecovery();
  });

  // Activity controls
  document.getElementById("btn-activity-refresh").addEventListener("click", loadActivity);
  document.querySelectorAll("#activity-tabs .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#activity-tabs .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      STATE.activity.tab = btn.dataset.tab;
      loadActivity();
    });
  });

  // Modals
  document.getElementById("confirm-close").addEventListener("click", closeConfirmModal);
  document.getElementById("confirm-cancel").addEventListener("click", closeConfirmModal);
  document.getElementById("confirm-ok").addEventListener("click", async () => {
    const cb = STATE.confirmCb;
    closeConfirmModal();
    if (cb) await cb();
  });
  document.getElementById("preview-close").addEventListener("click", closePreviewModal);
  document.getElementById("preview-done").addEventListener("click", closePreviewModal);
  document.getElementById("preview-reveal").addEventListener("click", () => {
    if (STATE.previewPath) api().reveal_in_explorer(STATE.previewPath);
  });

  document.getElementById("confirm-modal").addEventListener("click", (e) => {
    if (e.target.id === "confirm-modal") closeConfirmModal();
  });
  document.getElementById("preview-modal").addEventListener("click", (e) => {
    if (e.target.id === "preview-modal") closePreviewModal();
  });
}

async function bootstrap() {
  hydrateIcons();
  wireEvents();
  const boot = await api().get_bootstrap();
  document.getElementById("brand-version").textContent = `Storage Assistant · v${boot.app_version}`;
  if (boot.platform_info) {
    STATE.platform = boot.platform_info;
    STATE.selectedDrive = boot.platform_info.default_drive || STATE.selectedDrive;
    const revealSpan = document.querySelector("#preview-reveal span:last-child");
    if (revealSpan) revealSpan.textContent = `Reveal in ${STATE.platform.explorer_name}`;
    const sSub = document.getElementById("search-sub");
    if (sSub && STATE.platform.os === "macos") {
      sSub.textContent = "Find files and folders across your Mac and external volumes in milliseconds.";
    }
  }
  applyTheme(boot.theme);
  applyDemoUI(boot.demo_mode);
  STATE.lastFinishedSeq = boot.scan_status.finished_seq || 0;
  if (boot.search_status) {
    STATE.search.status = boot.search_status;
    const sBadge = document.getElementById("nav-search-badge");
    if (sBadge && boot.search_status.ready) {
      sBadge.textContent = boot.search_status.total_entries >= 1000
        ? `${Math.round(boot.search_status.total_entries / 1000)}k`
        : boot.search_status.total_entries;
      sBadge.classList.remove("hidden");
    }
  }
  renderDashboard(boot.dashboard);
  if (boot.scan_status.busy) startPolling();
}

window.addEventListener("pywebviewready", bootstrap);
if (window.pywebview && window.pywebview.api) {
  bootstrap();
}
