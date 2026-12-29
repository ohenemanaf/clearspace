import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  FileArchive,
  FileImage,
  FileText,
  Film,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  Lock,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { BrandMark } from "./Navbar";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, count: null },
  { id: "search", label: "Instant Search", icon: Search, count: "48k" },
  { id: "map", label: "Visual Map", icon: HardDrive, count: null },
  { id: "duplicates", label: "Duplicates", icon: Copy, count: "2" },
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
    dates: ["Nov 02", "Nov 09", "Nov 16", "Nov 23", "Nov 30", "Dec 04", "Dec 10", "Dec 16", "Dec 22", "Today"],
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
    dates: ["Nov 02", "Nov 09", "Nov 16", "Nov 23", "Nov 30", "Dec 04", "Dec 10", "Dec 16", "Dec 22", "Today"],
  },
};

const SAMPLE_FILES = [
  { name: "Q4_Client_Invoice_2026.pdf", folder: "Documents/Finance", size: "2.4 MB", ext: "pdf", icon: FileText, color: "#5e9bff" },
  { name: "vacation_banner_final.png", folder: "Pictures/Trips", size: "8.7 MB", ext: "png", icon: FileImage, color: "#a78bfa" },
  { name: "vacation_banner_copy.png", folder: "Downloads", size: "8.7 MB", ext: "png", icon: FileImage, color: "#a78bfa" },
  { name: "invoice_archive_2025.zip", folder: "Documents/Backups", size: "184 MB", ext: "zip", icon: FileArchive, color: "#fbbf24" },
  { name: "ClearSpace-Windows-Setup.exe", folder: "Downloads", size: "41.2 MB", ext: "exe", icon: Sparkles, color: "#2dd4bf" },
  { name: "launch_demo_4k.mp4", folder: "Videos/Projects", size: "1.4 GB", ext: "mp4", icon: Film, color: "#f472b6" },
  { name: "annual_tax_invoice.pdf", folder: "Documents/Tax", size: "1.1 MB", ext: "pdf", icon: FileText, color: "#5e9bff" },
];

const QUICK_QUERIES = ["invoice", "ext:pdf", "banner", "setup"];

const TREEMAP_ITEMS = [
  { name: "Videos", size: "112.4 GB", pct: 35, files: "184 files", path: "~/Videos/Projects", color: "#e11d74", span: "col-span-2 row-span-2" },
  { name: "Downloads", size: "68.2 GB", pct: 21, files: "412 files", path: "~/Downloads", color: "#2563eb", span: "col-span-2" },
  { name: "Archives", size: "49.1 GB", pct: 15, files: "39 files", path: "~/Documents/Backups", color: "#d97706", span: "col-span-1" },
  { name: "Images", size: "42.6 GB", pct: 13, files: "2,184 files", path: "~/Pictures", color: "#7c3aed", span: "col-span-1" },
  { name: "Documents", size: "29.8 GB", pct: 9, files: "1,406 files", path: "~/Documents", color: "#059669", span: "col-span-1" },
  { name: "Dev Caches", size: "15.9 GB", pct: 7, files: "9,820 files", path: "~/.cache · npm · pip", color: "#0d9488", span: "col-span-1" },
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
  const [hoverIdx, setHoverIdx] = useState(null);
  const d = DRIVES[driveKey];
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const points = useMemo(() => {
    const min = Math.min(...d.chart) * 0.85;
    const max = Math.max(...d.chart) * 1.05;
    return d.chart.map((val, i) => ({
      x: (i / (d.chart.length - 1)) * 280,
      y: 74 - ((val - min) / (max - min)) * 60,
      val,
      date: d.dates[i],
    }));
  }, [d.chart, d.dates]);

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const activePt = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-extrabold tracking-tight">Storage Overview</h3>
          <p className="text-[11.5px]" style={{ color: "var(--text-3)" }}>
            Read-only snapshot · Last cached 2 min ago
          </p>
        </div>
        <div
          className="flex items-center gap-1 rounded-xl border p-1"
          style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
        >
          {Object.keys(DRIVES).map((key) => (
            <button
              key={key}
              onClick={() => {
                setDriveKey(key);
                setHoverIdx(null);
              }}
              className="relative cursor-pointer rounded-lg px-2.5 py-1 font-mono-code text-[11px] font-bold transition-colors"
              style={{ color: driveKey === key ? "#fff" : "var(--text-2)" }}
            >
              {driveKey === key && (
                <motion.span
                  layoutId="preview-drive-pill"
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                  className="absolute inset-0 rounded-lg"
                  style={{
                    background: "linear-gradient(135deg, #2563eb, #4f46e5)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28)",
                  }}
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
          className="relative flex items-center gap-4 overflow-hidden rounded-2xl border p-4 md:col-span-2"
          style={{
            borderColor: "var(--border)",
            background: "var(--bg-subtle)",
            boxShadow: "inset 0 1px 0 var(--border-specular)",
          }}
        >
          <div className="relative h-[102px] w-[102px] shrink-0">
            <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90">
              <defs>
                <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#60a5fa" />
                  <stop offset="55%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
                <filter id="arcGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <circle cx="54" cy="54" r={radius} fill="none" stroke="var(--border-strong)" strokeWidth="9" />
              <motion.circle
                key={driveKey}
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke="url(#donutGrad)"
                strokeWidth="9"
                strokeLinecap="round"
                filter="url(#arcGlow)"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: circumference * (1 - d.pct / 100) }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                key={`pct-${driveKey}`}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-[20px] font-extrabold tracking-tight"
              >
                {d.pct}%
              </motion.span>
              <span className="font-mono-code text-[9px] font-bold tracking-wider uppercase" style={{ color: "var(--text-3)" }}>
                Used
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-extrabold">{d.label}</div>
            <div className="mt-1 text-[12px]" style={{ color: "var(--text-2)" }}>
              <strong style={{ color: "var(--text)" }}>{d.free} GB</strong> free of {d.total} GB
            </div>
            <div
              className="mt-2.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold"
              style={{
                borderColor: "rgba(52,211,153,0.22)",
                background: "var(--green-soft)",
                color: "var(--green)",
              }}
            >
              <Sparkles size={10} />
              <span>{d.recoverable} recoverable</span>
            </div>
          </div>
        </div>

        {/* Interactive History Area Chart */}
        <div
          className="relative rounded-2xl border p-4 md:col-span-3"
          style={{
            borderColor: "var(--border)",
            background: "var(--bg-subtle)",
            boxShadow: "inset 0 1px 0 var(--border-specular)",
          }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px]">
            <div className="flex items-center gap-2">
              <span className="font-extrabold">Free Space Trend</span>
              <span
                className="rounded-md px-1.5 py-0.5 font-mono-code text-[10px] font-semibold"
                style={{ background: "var(--bg-hover)", color: "var(--text-2)" }}
              >
                {activePt.date}: {activePt.val} GB
              </span>
            </div>
            <span className="font-mono-code text-[11px] font-bold" style={{ color: "var(--green)" }}>
              +{(d.chart[d.chart.length - 1] - d.chart[0]).toFixed(0)} GB reclaimed
            </span>
          </div>
          <svg viewBox="0 0 280 82" className="h-[82px] w-full overflow-visible">
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5e9bff" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#5e9bff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[20, 46, 72].map((yLine) => (
              <line key={yLine} x1="0" y1={yLine} x2="280" y2={yLine} stroke="var(--border)" strokeDasharray="3 4" />
            ))}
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
              stroke="#5e9bff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
            />
            {/* Active crosshair */}
            <line
              x1={activePt.x}
              y1="8"
              x2={activePt.x}
              y2="78"
              stroke="var(--accent)"
              strokeOpacity="0.35"
              strokeDasharray="2 3"
            />
            <circle cx={activePt.x} cy={activePt.y} r="6.5" fill="#5e9bff" fillOpacity="0.22" />
            <circle cx={activePt.x} cy={activePt.y} r="3.4" fill="#5e9bff" stroke="var(--bg-surface-solid)" strokeWidth="1.5" />
            {/* Invisible hit targets */}
            {points.map((pt, i) => (
              <rect
                key={i}
                x={pt.x - 14}
                y={0}
                width={28}
                height={82}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Precision KPI row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Recoverable", value: d.recoverable, color: "var(--green)", dot: "#34d399" },
          { label: "Duplicate Copies", value: d.dups, color: "var(--purple)", dot: "#a78bfa" },
          { label: "Large Files", value: d.large, color: "var(--accent)", dot: "#5e9bff" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border px-3.5 py-2.5"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-subtle)",
              boxShadow: "inset 0 1px 0 var(--border-specular)",
            }}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: "var(--text-3)" }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: kpi.dot }} />
              {kpi.label}
            </div>
            <motion.div
              key={`${driveKey}-${kpi.label}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
              className="mt-1 text-[19px] font-extrabold tracking-tight"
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
        className="flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors focus-within:border-[var(--accent)]"
        style={{
          borderColor: "var(--border-strong)",
          background: "var(--bg-subtle)",
          boxShadow: "inset 0 1px 0 var(--border-specular)",
        }}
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
          className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono-code text-[10.5px] font-bold"
          style={{
            borderColor: "rgba(52,211,153,0.25)",
            background: "var(--green-soft)",
            color: "var(--green)",
          }}
        >
          <Zap size={10} />
          {(0.6 + results.length * 0.08).toFixed(1)} ms
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold" style={{ color: "var(--text-3)" }}>
          Try:
        </span>
        {QUICK_QUERIES.map((q) => (
          <button
            key={q}
            onClick={() => setQuery(q)}
            className="cursor-pointer rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-semibold transition-all"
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
                  className="group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors hover:bg-[var(--bg-hover)]"
                  style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ background: `${file.color}1e`, color: file.color }}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold">
                        {highlightMatch(file.name, query)}
                      </div>
                      <div className="truncate font-mono-code text-[10.5px]" style={{ color: "var(--text-3)" }}>
                        {file.folder}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className="hidden items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold opacity-0 transition-opacity group-hover:opacity-100 sm:inline-flex"
                      style={{ borderColor: "var(--border-strong)", color: "var(--text-2)" }}
                    >
                      <FolderOpen size={10} /> Reveal
                    </span>
                    <span className="font-mono-code text-[11.5px] font-semibold" style={{ color: "var(--text-2)" }}>
                      {file.size}
                    </span>
                  </div>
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
  const [hovered, setHovered] = useState(TREEMAP_ITEMS[0]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-extrabold">Interactive Storage Treemap</span>
        <span style={{ color: "var(--text-3)" }}>
          Focused: <strong style={{ color: "var(--text)" }}>{hovered.name}</strong>
        </span>
      </div>
      <div className="grid h-[214px] grid-cols-4 grid-rows-2 gap-2.5">
        {TREEMAP_ITEMS.map((item, i) => {
          const isFocus = hovered.name === item.name;
          return (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.02 }}
              transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 24 }}
              onMouseEnter={() => setHovered(item)}
              className={`${item.span} relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-white`}
              style={{
                background: `linear-gradient(145deg, ${item.color}e6 0%, ${item.color}99 100%)`,
                borderColor: isFocus ? "rgba(255,255,255,0.65)" : "rgba(255,255,255,0.14)",
                boxShadow: isFocus
                  ? `inset 0 1px 0 rgba(255,255,255,0.4), 0 12px 26px -12px ${item.color}`
                  : "inset 0 1px 0 rgba(255,255,255,0.22)",
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-extrabold">{item.name}</span>
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono-code text-[10px] font-bold">
                  {item.pct}%
                </span>
              </div>
              <div className="font-mono-code text-[12px] font-semibold opacity-95">{item.size}</div>
            </motion.div>
          );
        })}
      </div>
      {/* Inspector strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 font-mono-code text-[11px]"
        style={{ borderColor: "var(--border)", background: "var(--bg-subtle)", color: "var(--text-2)" }}
      >
        <span className="truncate">{hovered.path}</span>
        <span>
          <strong style={{ color: "var(--text)" }}>{hovered.size}</strong> · {hovered.files}
        </span>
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
        <span className="font-extrabold">Exact SHA-256 Duplicate Groups</span>
        <span className="font-mono-code text-[11px]" style={{ color: "var(--text-3)" }}>
          {selected.length} {selected.length === 1 ? "copy" : "copies"} marked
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
            <span className="font-mono-code font-bold" style={{ color: "var(--text-2)" }}>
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
                      <div className="truncate font-mono-code text-[10.5px]" style={{ color: "var(--text-3)" }}>
                        {f.path}
                      </div>
                    </div>
                  </div>
                  {f.original ? (
                    <span
                      className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        borderColor: "rgba(52,211,153,0.22)",
                        background: "var(--green-soft)",
                        color: "var(--green)",
                      }}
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

      {/* Floating review action bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
        style={{
          borderColor: "var(--border-strong)",
          background: "var(--bg-surface-hi)",
          boxShadow: "inset 0 1px 0 var(--border-specular)",
        }}
      >
        <div className="flex items-center gap-2 text-[12px]">
          <Trash2 size={14} style={{ color: "var(--purple)" }} />
          <span style={{ color: "var(--text-2)" }}>
            Selected:{" "}
            <strong className="font-mono-code" style={{ color: "var(--text)" }}>
              {totalSelectedMB >= 100
                ? `${(totalSelectedMB / 1024).toFixed(2)} GB`
                : `${totalSelectedMB.toFixed(1)} MB`}
            </strong>
          </span>
        </div>
        <span
          className="rounded-lg px-2.5 py-1 text-[11px] font-bold"
          style={{ background: "var(--purple-soft)", color: "var(--purple)" }}
        >
          Originals locked
        </span>
      </div>
    </div>
  );
}

export default function AppPreview() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    /* Outer machined bezel ring */
    <div
      className="rounded-[26px] border p-1.5 backdrop-blur-2xl"
      style={{
        borderColor: "var(--border-strong)",
        background: "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",
      }}
    >
      <div
        className="window-shadow relative overflow-hidden rounded-[20px] border"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg-surface-solid)",
        }}
      >
        {/* Animated specular top-edge sweep */}
        <div className="bezel-glint" aria-hidden="true" />

        {/* Titlebar */}
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
        >
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
          </div>
          <div className="hidden items-center gap-2 text-[12px] font-semibold sm:flex" style={{ color: "var(--text-3)" }}>
            <BrandMark size={17} />
            <span>ClearSpace — Interactive Preview</span>
          </div>
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold"
            style={{
              borderColor: "var(--border-strong)",
              background: "var(--accent-soft)",
              color: "var(--accent)",
            }}
          >
            Try clicking tabs
          </span>
        </div>

        {/* App Shell */}
        <div className="grid min-h-[372px] md:grid-cols-[216px_1fr]">
          {/* Sidebar */}
          <aside
            className="flex flex-row gap-1 overflow-x-auto border-b p-3 md:flex-col md:justify-between md:border-r md:border-b-0"
            style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
          >
            <div className="flex flex-row gap-1 md:flex-col">
              {/* Clickable Command Trigger */}
              <button
                onClick={() => setActiveTab("search")}
                className="mb-2 hidden cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-[11.5px] font-medium transition-colors hover:bg-[var(--bg-hover)] md:flex"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--bg-surface-solid)",
                  color: "var(--text-3)",
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <Search size={12} /> Quick jump…
                </span>
                <kbd className="font-mono-code rounded border px-1.5 py-0.5 text-[9.5px]" style={{ borderColor: "var(--border-strong)" }}>
                  ⌘K
                </kbd>
              </button>

              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="relative flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-colors"
                    style={{ color: active ? "var(--text)" : "var(--text-2)" }}
                  >
                    {active && (
                      <motion.span
                        layoutId="preview-nav-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-xl border"
                        style={{
                          background: "var(--accent-soft)",
                          borderColor: "var(--border-strong)",
                          boxShadow: "inset 0 1px 0 var(--border-specular)",
                        }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon size={15} style={{ color: active ? "var(--accent)" : undefined }} />
                      <span>{tab.label}</span>
                    </span>
                    {tab.count && (
                      <span
                        className="relative z-10 hidden rounded-md px-1.5 py-0.5 font-mono-code text-[10px] font-bold md:inline"
                        style={{
                          background: active ? "var(--bg-surface-solid)" : "var(--bg-hover)",
                          color: "var(--text-3)",
                        }}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom status readout */}
            <div
              className="hidden items-center gap-2 rounded-xl border px-3 py-2 font-mono-code text-[10.5px] md:flex"
              style={{ borderColor: "var(--border)", color: "var(--text-3)" }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--green)" }} />
              <span>FTS5 index ready</span>
            </div>
          </aside>

          {/* Main stage */}
          <div className="p-4 sm:p-6">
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
    </div>
  );
}
