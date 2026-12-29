import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  FileArchive,
  FileImage,
  FileText,
  Film,
  HardDrive,
  LayoutDashboard,
  Lock,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import { BrandMark } from "./Navbar";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "search", label: "Instant Search", icon: Search },
  { id: "map", label: "Visual Map", icon: HardDrive },
  { id: "duplicates", label: "Duplicates", icon: Copy },
];

const DRIVES = {
  C: {
    label: "Local Disk (C:)",
    total: 476,
    used: 318,
    free: 158,
    pct: 67,
    recoverable: "16.4 GB",
    dups: 142,
    large: 38,
    chart: [42, 48, 45, 58, 72, 69, 86, 108, 129, 158],
  },
  D: {
    label: "Data Drive (D:)",
    total: 931,
    used: 512,
    free: 419,
    pct: 55,
    recoverable: "24.8 GB",
    dups: 214,
    large: 64,
    chart: [290, 305, 318, 312, 344, 360, 378, 392, 405, 419],
  },
};

const SAMPLE_FILES = [
  { name: "Q4_Client_Invoice_2026.pdf", folder: "Documents/Finance", size: "2.4 MB", ext: "pdf", icon: FileText, color: "#3b82f6" },
  { name: "vacation_banner_final.png", folder: "Pictures/Trips", size: "8.7 MB", ext: "png", icon: FileImage, color: "#a855f7" },
  { name: "vacation_banner_copy.png", folder: "Downloads", size: "8.7 MB", ext: "png", icon: FileImage, color: "#a855f7" },
  { name: "invoice_archive_2025.zip", folder: "Documents/Backups", size: "184 MB", ext: "zip", icon: FileArchive, color: "#f59e0b" },
  { name: "ClearSpace-Windows-Setup.exe", folder: "Downloads", size: "41.2 MB", ext: "exe", icon: Sparkles, color: "#14b8a6" },
  { name: "launch_demo_4k.mp4", folder: "Videos/Projects", size: "1.4 GB", ext: "mp4", icon: Film, color: "#ec4899" },
  { name: "annual_tax_invoice.pdf", folder: "Documents/Tax", size: "1.1 MB", ext: "pdf", icon: FileText, color: "#3b82f6" },
];

const QUICK_QUERIES = ["invoice", "ext:pdf", "banner", "setup"];

const TREEMAP_ITEMS = [
  { name: "Videos", size: "112.4 GB", pct: 35, color: "#ec4899", span: "col-span-2 row-span-2" },
  { name: "Downloads", size: "68.2 GB", pct: 21, color: "#3b82f6", span: "col-span-2" },
  { name: "Archives", size: "49.1 GB", pct: 15, color: "#f59e0b", span: "col-span-1" },
  { name: "Images", size: "42.6 GB", pct: 13, color: "#a855f7", span: "col-span-1" },
  { name: "Documents", size: "29.8 GB", pct: 9, color: "#10b981", span: "col-span-1" },
  { name: "Dev Caches", size: "15.9 GB", pct: 7, color: "#14b8a6", span: "col-span-1" },
];

const DUP_GROUPS = [
  {
    hash: "8f4b9c21d0…",
    label: "vacation_banner.png",
    sizeMB: 8.7,
    files: [
      { id: "d1-orig", name: "vacation_banner.png", path: "Documents/Trips", original: true },
      { id: "d1-c1", name: "vacation_banner_copy.png", path: "Downloads", original: false },
      { id: "d1-c2", name: "banner_backup (1).png", path: "Desktop", original: false },
    ],
  },
  {
    hash: "3a71e0ff92…",
    label: "design_kit_v4.zip",
    sizeMB: 612.0,
    files: [
      { id: "d2-orig", name: "design_kit_v4.zip", path: "Documents/Assets", original: true },
      { id: "d2-c1", name: "design_kit_v4 (1).zip", path: "Downloads", original: false },
    ],
  },
];

function highlightMatch(text, query) {
  const clean = query.replace(/^ext:\S+\s*/i, "").trim();
  if (!clean) return text;
  const idx = text.toLowerCase().indexOf(clean.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="hl">{text.slice(idx, idx + clean.length)}</mark>
      {text.slice(idx + clean.length)}
    </>
  );
}

function OverviewTab() {
  const [driveKey, setDriveKey] = useState("C");
  const d = DRIVES[driveKey];
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const polyline = useMemo(() => {
    const min = Math.min(...d.chart) * 0.85;
    const max = Math.max(...d.chart) * 1.05;
    return d.chart
      .map((val, i) => {
        const x = (i / (d.chart.length - 1)) * 280;
        const y = 74 - ((val - min) / (max - min)) * 62;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [d.chart]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-bold">Storage Overview</h3>
          <p className="text-[12px]" style={{ color: "var(--text-3)" }}>
            Read-only snapshot · Last cached 2 min ago
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border p-1" style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}>
          {Object.keys(DRIVES).map((key) => (
            <button
              key={key}
              onClick={() => setDriveKey(key)}
              className="relative cursor-pointer rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition-colors"
              style={{ color: driveKey === key ? "#fff" : "var(--text-2)" }}
            >
              {driveKey === key && (
                <motion.span
                  layoutId="preview-drive-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  className="absolute inset-0 rounded-lg"
                  style={{ background: "linear-gradient(135deg, #2563eb, #4f46e5)" }}
                />
              )}
              <span className="relative z-10">{key}:\</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-5">
        {/* Donut card */}
        <div
          className="flex items-center gap-4 rounded-2xl border p-4 md:col-span-2"
          style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
        >
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90">
              <circle cx="54" cy="54" r={radius} fill="none" stroke="var(--border-strong)" strokeWidth="10" />
              <motion.circle
                key={driveKey}
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke="url(#donutGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: circumference * (1 - d.pct / 100) }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
              <defs>
                <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[19px] font-extrabold">{d.pct}%</span>
              <span className="text-[9.5px] font-semibold uppercase" style={{ color: "var(--text-3)" }}>
                Used
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold">{d.label}</div>
            <div className="mt-1 text-[12px]" style={{ color: "var(--text-2)" }}>
              <strong>{d.free} GB</strong> free of {d.total} GB
            </div>
            <div className="mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
              <Sparkles size={11} />
              <span>{d.recoverable} recoverable</span>
            </div>
          </div>
        </div>

        {/* History area chart */}
        <div
          className="rounded-2xl border p-4 md:col-span-3"
          style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
        >
          <div className="mb-2 flex items-center justify-between text-[11.5px]">
            <span className="font-bold">Free Space Trend</span>
            <span className="font-semibold" style={{ color: "var(--green)" }}>
              +{(d.chart[d.chart.length - 1] - d.chart[0]).toFixed(0)} GB reclaimed
            </span>
          </div>
          <svg viewBox="0 0 280 80" className="h-[78px] w-full overflow-visible">
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f8cff" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#4f8cff" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <motion.polygon
              key={`fill-${driveKey}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
              points={`0,78 ${polyline} 280,78`}
              fill="url(#areaGrad)"
            />
            <motion.polyline
              key={`line-${driveKey}`}
              points={polyline}
              fill="none"
              stroke="#4f8cff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Recoverable", value: d.recoverable, color: "var(--green)" },
          { label: "Duplicate Copies", value: d.dups, color: "var(--purple)" },
          { label: "Large Files", value: d.large, color: "var(--accent)" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border px-3.5 py-2.5"
            style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
          >
            <div className="text-[11px] font-medium" style={{ color: "var(--text-3)" }}>
              {kpi.label}
            </div>
            <motion.div
              key={`${driveKey}-${kpi.label}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-0.5 text-[18px] font-extrabold"
              style={{ color: kpi.color }}
            >
              {kpi.value}
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SearchTab() {
  const [query, setQuery] = useState("invoice");

  const results = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) return SAMPLE_FILES;
    const extMatch = raw.match(/ext:(\w+)/);
    const extFilter = extMatch ? extMatch[1] : null;
    const term = raw.replace(/ext:\w+/g, "").trim();
    return SAMPLE_FILES.filter((f) => {
      if (extFilter && f.ext !== extFilter) return false;
      if (!term) return true;
      return f.name.toLowerCase().includes(term) || f.folder.toLowerCase().includes(term);
    });
  }, [query]);

  return (
    <div className="space-y-3.5">
      <div
        className="flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5"
        style={{ borderColor: "var(--border-strong)", background: "var(--bg-subtle)" }}
      >
        <Search size={15} style={{ color: "var(--accent)" }} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try: invoice, ext:pdf, banner, setup…"
          className="w-full bg-transparent text-[13.5px] font-medium outline-none"
          aria-label="Try interactive instant file search"
        />
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono-code text-[10.5px] font-semibold"
          style={{ background: "var(--green-soft)", color: "var(--green)" }}
        >
          <Zap size={10} />
          {(0.6 + results.length * 0.08).toFixed(1)} ms
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium" style={{ color: "var(--text-3)" }}>
          Try:
        </span>
        {QUICK_QUERIES.map((q) => (
          <button
            key={q}
            onClick={() => setQuery(q)}
            className="cursor-pointer rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-medium transition-colors"
            style={{
              borderColor: query === q ? "var(--accent)" : "var(--border)",
              background: query === q ? "var(--accent-soft)" : "var(--bg-subtle)",
              color: query === q ? "var(--accent)" : "var(--text-2)",
            }}
          >
            {q}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <AnimatePresence mode="popLayout">
          {results.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-xl border py-7 text-center text-[12.5px]"
              style={{ borderColor: "var(--border)", color: "var(--text-3)" }}
            >
              No matching files. Try <strong style={{ color: "var(--text)" }}>ext:pdf</strong> or{" "}
              <strong style={{ color: "var(--text)" }}>banner</strong>.
            </motion.div>
          ) : (
            results.map((file) => {
              const Icon = file.icon;
              return (
                <motion.div
                  layout
                  key={file.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
                  style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ background: `${file.color}20`, color: file.color }}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold">
                        {highlightMatch(file.name, query)}
                      </div>
                      <div className="truncate text-[11px]" style={{ color: "var(--text-3)" }}>
                        {file.folder}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-code text-[11.5px] font-semibold" style={{ color: "var(--text-2)" }}>
                    {file.size}
                  </span>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function MapTab() {
  const [hovered, setHovered] = useState("Videos");
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-bold">Interactive Storage Treemap</span>
        <span style={{ color: "var(--text-3)" }}>
          Focused: <strong style={{ color: "var(--text)" }}>{hovered}</strong>
        </span>
      </div>
      <div className="grid h-[218px] grid-cols-4 grid-rows-2 gap-2.5">
        {TREEMAP_ITEMS.map((item, i) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.02 }}
            transition={{ delay: i * 0.045, type: "spring", stiffness: 280, damping: 24 }}
            onMouseEnter={() => setHovered(item.name)}
            className={`${item.span} relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-white`}
            style={{
              background: `linear-gradient(135deg, ${item.color}dd 0%, ${item.color}88 100%)`,
              borderColor: hovered === item.name ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.16)",
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[13px] font-extrabold">{item.name}</span>
              <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-[10.5px] font-bold">
                {item.pct}%
              </span>
            </div>
            <div className="font-mono-code text-[12px] font-semibold opacity-95">{item.size}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function DuplicatesTab() {
  const [selected, setSelected] = useState(["d1-c1", "d2-c1"]);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalSelectedMB = DUP_GROUPS.reduce(
    (sum, g) => sum + g.files.filter((f) => selected.includes(f.id)).length * g.sizeMB,
    0
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-bold">Exact SHA-256 Duplicate Groups</span>
        <span className="rounded-full px-2.5 py-0.5 font-bold" style={{ background: "var(--purple-soft)", color: "var(--purple)" }}>
          Selected: {totalSelectedMB >= 100 ? `${(totalSelectedMB / 1024).toFixed(2)} GB` : `${totalSelectedMB.toFixed(1)} MB`}
        </span>
      </div>

      {DUP_GROUPS.map((g) => (
        <div
          key={g.hash}
          className="overflow-hidden rounded-2xl border"
          style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
        >
          <div className="flex items-center justify-between border-b px-3.5 py-2 text-[11px]" style={{ borderColor: "var(--border)" }}>
            <span className="font-mono-code font-semibold" style={{ color: "var(--text-3)" }}>
              SHA-256 {g.hash}
            </span>
            <span className="font-bold" style={{ color: "var(--text-2)" }}>
              {g.sizeMB} MB each
            </span>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--border)" }}>
            {g.files.map((f) => {
              const checked = selected.includes(f.id);
              return (
                <div
                  key={f.id}
                  onClick={() => !f.original && toggle(f.id)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2 text-[12.5px] transition-colors ${
                    f.original ? "cursor-default" : "cursor-pointer hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {f.original ? (
                      <Lock size={14} style={{ color: "var(--green)" }} />
                    ) : (
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded border transition-colors"
                        style={{
                          borderColor: checked ? "var(--accent)" : "var(--border-strong)",
                          background: checked ? "var(--accent)" : "transparent",
                          color: "#fff",
                        }}
                      >
                        {checked && <Check size={11} strokeWidth={3} />}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{f.name}</div>
                      <div className="truncate text-[10.5px]" style={{ color: "var(--text-3)" }}>
                        {f.path}
                      </div>
                    </div>
                  </div>
                  {f.original ? (
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ background: "var(--green-soft)", color: "var(--green)" }}
                    >
                      Original
                    </span>
                  ) : (
                    <span className="shrink-0 text-[10.5px] font-semibold" style={{ color: "var(--text-3)" }}>
                      Copy
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AppPreview() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div
      className="window-shadow overflow-hidden rounded-[22px] border"
      style={{
        borderColor: "var(--border-strong)",
        background: "var(--bg-surface-solid)",
      }}
    >
      {/* Window Titlebar */}
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
      >
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="hidden items-center gap-2 text-[12px] font-semibold sm:flex" style={{ color: "var(--text-3)" }}>
          <BrandMark size={18} />
          <span>ClearSpace — Interactive Preview</span>
        </div>
        <span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
          Try clicking tabs
        </span>
      </div>

      {/* App layout */}
      <div className="grid min-h-[340px] md:grid-cols-[200px_1fr]">
        {/* Sidebar */}
        <aside className="flex gap-1 overflow-x-auto border-b p-3 md:flex-col md:border-r md:border-b-0" style={{ borderColor: "var(--border)" }}>
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="relative flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-colors"
                style={{ color: active ? "var(--text)" : "var(--text-2)" }}
              >
                {active && (
                  <motion.span
                    layoutId="preview-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl"
                    style={{ background: "var(--accent-soft)", border: "1px solid var(--border-strong)" }}
                  />
                )}
                <Icon size={15} className="relative z-10" style={{ color: active ? "var(--accent)" : undefined }} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Active pane */}
        <div className="p-4 sm:p-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {activeTab === "overview" && <OverviewTab />}
              {activeTab === "search" && <SearchTab />}
              {activeTab === "map" && <MapTab />}
              {activeTab === "duplicates" && <DuplicatesTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
