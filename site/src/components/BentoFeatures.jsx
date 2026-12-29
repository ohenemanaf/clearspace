import { useEffect, useState } from "react";
import { motion, useSpring } from "framer-motion";
import {
  Check,
  Copy,
  FolderKanban,
  PieChart,
  RotateCcw,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import SpotlightCard from "./SpotlightCard";

const CLEANUP_CHIPS = [
  { id: "temp", label: "Temp Files", gb: 1.8, color: "#5e9bff" },
  { id: "installers", label: "Old Installers", gb: 3.4, color: "#fbbf24" },
  { id: "dups", label: "Duplicate Copies", gb: 6.2, color: "#a78bfa" },
  { id: "dev", label: "npm / pnpm / pip / Homebrew", gb: 4.7, color: "#2dd4bf" },
];

const TOTAL_MAX_GB = CLEANUP_CHIPS.reduce((s, c) => s + c.gb, 0);

const SUNBURST_SLICES = [
  { id: "Videos", gb: "112.4 GB", pct: 35, color: "#f472b6", start: 0, end: 126 },
  { id: "Downloads", gb: "68.2 GB", pct: 21, color: "#5e9bff", start: 128, end: 204 },
  { id: "Archives", gb: "49.1 GB", pct: 15, color: "#fbbf24", start: 206, end: 260 },
  { id: "Images", gb: "42.6 GB", pct: 13, color: "#a78bfa", start: 262, end: 309 },
  { id: "Documents", gb: "29.8 GB", pct: 9, color: "#34d399", start: 311, end: 342 },
  { id: "Caches", gb: "15.9 GB", pct: 7, color: "#2dd4bf", start: 344, end: 359 },
];

const ORG_ITEMS = [
  { file: "tax_2026.pdf", cat: "Documents", color: "#5e9bff" },
  { file: "sunset.heic", cat: "Images", color: "#a78bfa" },
  { file: "clip_4k.mov", cat: "Videos", color: "#f472b6" },
  { file: "backup.zip", cat: "Archives", color: "#fbbf24" },
  { file: "report (1).pdf", cat: "Auto-renamed", color: "#34d399" },
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArcSlice(cx, cy, innerR, outerR, startAngle, endAngle) {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const large = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${large} 0 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${large} 1 ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function AnimatedGB({ value }) {
  const spring = useSpring(value, { stiffness: 120, damping: 22 });
  const [display, setDisplay] = useState(value.toFixed(1));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return spring.on("change", (latest) => {
      setDisplay(Math.max(0, latest).toFixed(1));
    });
  }, [spring]);

  return <>{display}</>;
}

const cardAnim = {
  hidden: { opacity: 0, y: 26 },
  show: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.58, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function BentoFeatures() {
  const [selectedChips, setSelectedChips] = useState(["temp", "installers", "dups"]);
  const [raceRun, setRaceRun] = useState(0);
  const [activeSlice, setActiveSlice] = useState(SUNBURST_SLICES[0]);
  const [organized, setOrganized] = useState(true);

  const toggleChip = (id) => {
    setSelectedChips((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalGB = CLEANUP_CHIPS.filter((c) => selectedChips.includes(c.id)).reduce((s, c) => s + c.gb, 0);

  return (
    <section id="features" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Asymmetric editorial heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-code text-[10.5px] font-bold tracking-[0.14em] uppercase"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              Built for speed &amp; clarity
            </span>
            <h2 className="mt-4 text-[2.1rem] leading-[1.08] font-extrabold tracking-[-0.036em] sm:text-[2.95rem]">
              Everything you need to keep every drive spotless.
            </h2>
          </div>
          <p className="max-w-md text-[15px] leading-relaxed" style={{ color: "var(--text-2)" }}>
            Designed around clean visuals, instant feedback, and zero guesswork — on Windows 10/11 and macOS.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-4 md:grid-cols-6">
          {/* Card 1: Instant FTS5 File Search (4 cols) */}
          <SpotlightCard
            custom={0}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="p-6 sm:p-7 md:col-span-4"
          >
            <div className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                    style={{
                      borderColor: "var(--border-strong)",
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                    }}
                  >
                    <Search size={20} />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setRaceRun((n) => n + 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-mono-code text-[10.5px] font-bold transition-colors hover:bg-[var(--bg-hover)]"
                      style={{ borderColor: "var(--border-strong)", color: "var(--text-2)" }}
                    >
                      <RotateCcw size={11} /> Replay
                    </button>
                    <kbd
                      className="font-mono-code rounded-lg border px-2 py-1 text-[10.5px] font-semibold"
                      style={{ borderColor: "var(--border-strong)", background: "var(--bg-subtle)", color: "var(--text-2)" }}
                    >
                      Ctrl + K
                    </kbd>
                  </div>
                </div>
                <h3 className="mt-5 text-[22px] font-extrabold tracking-tight">Instant FTS5 File Search</h3>
                <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                  Stop waiting for slow system search bars. ClearSpace builds a lightweight local SQLite{" "}
                  <span className="font-mono-code text-[0.9em]" style={{ color: "var(--text)" }}>
                    trigram
                  </span>{" "}
                  index so substring searches, <span className="font-mono-code text-[0.9em]">ext:pdf</span> filters, and
                  match highlights return in ~1 millisecond.
                </p>
              </div>

              {/* Replayable Speed Race */}
              <div
                className="mt-7 space-y-3.5 rounded-2xl border p-4"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--bg-subtle)",
                  boxShadow: "inset 0 1px 0 var(--border-specular)",
                }}
              >
                <div>
                  <div className="mb-1.5 flex justify-between text-[12px]">
                    <span style={{ color: "var(--text-2)" }}>Default File Explorer</span>
                    <span className="font-mono-code font-semibold" style={{ color: "var(--text-3)" }}>
                      ~14,000 ms
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "var(--border)" }}>
                    <motion.div
                      key={`exp-${raceRun}`}
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.45, ease: "easeOut" }}
                      className="h-full w-full origin-left rounded-full opacity-45"
                      style={{ background: "var(--text-3)" }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: "var(--green)" }}>
                      <Zap size={13} /> ClearSpace SQLite FTS5
                    </span>
                    <span className="font-mono-code font-bold" style={{ color: "var(--green)" }}>
                      1.2 ms
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "var(--border)" }}>
                    <motion.div
                      key={`cs-${raceRun}`}
                      initial={{ width: "0%" }}
                      whileInView={{ width: "5.5%" }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full"
                      style={{
                        background: "linear-gradient(90deg, #10b981, #34d399)",
                        boxShadow: "0 0 12px rgba(52,211,153,0.65)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>

          {/* Card 2: Interactive DaisyDisk Sunburst (2 cols) */}
          <SpotlightCard
            custom={1}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="p-6 sm:p-7 md:col-span-2"
            spotlightColor="rgba(45, 212, 191, 0.11)"
            borderColor="rgba(45, 212, 191, 0.38)"
          >
            <div className="flex h-full flex-col justify-between">
              <div>
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                  style={{
                    borderColor: "var(--border-strong)",
                    background: "var(--teal-soft)",
                    color: "var(--teal)",
                  }}
                >
                  <PieChart size={20} />
                </div>
                <h3 className="mt-5 text-[19px] font-extrabold tracking-tight">Visual Graphs &amp; Treemap</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                  Drill down with interactive treemaps, DaisyDisk-style sunbursts, file age histograms, and size tiers.
                </p>
              </div>

              {/* Interactive SVG Sunburst */}
              <div className="mt-5 flex items-center justify-center">
                <div className="relative h-[156px] w-[156px]">
                  <svg viewBox="0 0 160 160" className="h-full w-full">
                    {SUNBURST_SLICES.map((slice) => {
                      const isActive = activeSlice.id === slice.id;
                      return (
                        <motion.path
                          key={slice.id}
                          d={describeArcSlice(80, 80, isActive ? 45 : 47, isActive ? 74 : 69, slice.start, slice.end)}
                          fill={slice.color}
                          opacity={isActive ? 1 : 0.5}
                          className="cursor-pointer transition-opacity"
                          onMouseEnter={() => setActiveSlice(slice)}
                          animate={{ scale: isActive ? 1.03 : 1 }}
                          style={{ transformOrigin: "80px 80px" }}
                          transition={{ type: "spring", stiffness: 320, damping: 22 }}
                        />
                      );
                    })}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] font-bold" style={{ color: "var(--text-3)" }}>
                      {activeSlice.id}
                    </span>
                    <span className="font-mono-code text-[15px] font-extrabold" style={{ color: activeSlice.color }}>
                      {activeSlice.gb}
                    </span>
                    <span className="font-mono-code text-[10px]" style={{ color: "var(--text-3)" }}>
                      {activeSlice.pct}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>

          {/* Card 3: 3-Phase SHA-256 Duplicate Finder (3 cols) */}
          <SpotlightCard
            custom={2}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="p-6 sm:p-7 md:col-span-3"
            spotlightColor="rgba(167, 139, 250, 0.11)"
            borderColor="rgba(167, 139, 250, 0.36)"
          >
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl border"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--purple-soft)",
                color: "var(--purple)",
              }}
            >
              <Copy size={20} />
            </div>
            <h3 className="mt-5 text-[20px] font-extrabold tracking-tight">3-Phase SHA-256 Duplicate Finder</h3>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-2)" }}>
              Matches exact byte-for-byte duplicates with zero false positives, supports cross-folder comparison (
              <strong style={{ color: "var(--text)" }}>C: vs D:</strong>), and opens side-by-side image previews.
            </p>

            {/* Animated traveling-pulse pipeline */}
            <div className="mt-6 flex items-center gap-1.5 sm:gap-2">
              {["1. Size Filter", "2. Partial Hash", "3. Full SHA-256"].map((step, idx) => (
                <div key={step} className="flex flex-1 items-center gap-1.5 sm:gap-2">
                  <div
                    className="w-full rounded-xl border px-2 py-2 text-center text-[11px] font-bold sm:px-3"
                    style={{
                      borderColor: idx === 2 ? "var(--purple)" : "var(--border-strong)",
                      background: idx === 2 ? "var(--purple-soft)" : "var(--bg-subtle)",
                      color: idx === 2 ? "var(--purple)" : "var(--text-2)",
                      boxShadow: idx === 2 ? "0 0 20px -6px rgba(167,139,250,0.45)" : undefined,
                    }}
                  >
                    {step}
                  </div>
                  {idx < 2 && (
                    <div className="relative h-px w-4 shrink-0 overflow-hidden sm:w-6" style={{ background: "var(--border-strong)" }}>
                      <motion.div
                        animate={{ x: ["-100%", "220%"] }}
                        transition={{ duration: 1.8, repeat: Infinity, delay: idx * 0.45, ease: "easeInOut" }}
                        className="absolute inset-y-0 left-0 w-1/2"
                        style={{ background: "linear-gradient(90deg, transparent, var(--purple), transparent)" }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </SpotlightCard>

          {/* Card 4: Interactive Preview-First Folder Organizer (3 cols) */}
          <SpotlightCard
            custom={3}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="p-6 sm:p-7 md:col-span-3"
            spotlightColor="rgba(251, 191, 36, 0.1)"
            borderColor="rgba(251, 191, 36, 0.34)"
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                style={{
                  borderColor: "var(--border-strong)",
                  background: "var(--amber-soft)",
                  color: "var(--amber)",
                }}
              >
                <FolderKanban size={20} />
              </div>
              <button
                onClick={() => setOrganized((v) => !v)}
                className="cursor-pointer rounded-lg border px-2.5 py-1 font-mono-code text-[10.5px] font-bold transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: organized ? "var(--amber)" : "var(--border-strong)",
                  background: organized ? "var(--amber-soft)" : "var(--bg-subtle)",
                  color: organized ? "var(--amber)" : "var(--text-2)",
                }}
              >
                {organized ? "Show messy" : "Preview sort"}
              </button>
            </div>
            <h3 className="mt-5 text-[20px] font-extrabold tracking-tight">Preview-First Folder Organizer</h3>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-2)" }}>
              Sort messy Downloads, Desktop, or Documents into 7 clean categories (with optional{" "}
              <span className="font-mono-code text-[0.9em]" style={{ color: "var(--text)" }}>
                YYYY-MM
              </span>{" "}
              folders). Never overwrites existing files.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {ORG_ITEMS.map((p) => (
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  key={p.file}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-semibold"
                  style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                  <span className="font-mono-code text-[11px]">{p.file}</span>
                  {organized && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      className="overflow-hidden whitespace-nowrap font-bold"
                      style={{ color: p.color }}
                    >
                      → {p.cat}
                    </motion.span>
                  )}
                </motion.span>
              ))}
            </div>
          </SpotlightCard>

          {/* Card 5: Interactive Space Recovery Console (6 cols) */}
          <SpotlightCard
            custom={4}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="p-6 sm:p-8 md:col-span-6"
            spotlightColor="rgba(52, 211, 153, 0.1)"
            borderColor="rgba(52, 211, 153, 0.34)"
          >
            <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
              <div className="max-w-2xl flex-1">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                  style={{
                    borderColor: "var(--border-strong)",
                    background: "var(--green-soft)",
                    color: "var(--green)",
                  }}
                >
                  <Sparkles size={20} />
                </div>
                <h3 className="mt-5 text-[22px] font-extrabold tracking-tight">
                  Space Recovery &amp; Opt-In Dev Caches
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                  Zero double-counting across overlapping categories. Toggle candidates below to see how much space
                  ClearSpace typically flags safely before you approve a single move.
                </p>

                {/* Tactile toggle chips */}
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {CLEANUP_CHIPS.map((chip) => {
                    const active = selectedChips.includes(chip.id);
                    return (
                      <motion.button
                        key={chip.id}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => toggleChip(chip.id)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] font-bold transition-all"
                        style={{
                          borderColor: active ? chip.color : "var(--border-strong)",
                          background: active ? `${chip.color}1c` : "var(--bg-subtle)",
                          color: active ? "var(--text)" : "var(--text-2)",
                          boxShadow: active ? `0 0 18px -8px ${chip.color}` : undefined,
                        }}
                      >
                        <span
                          className="flex h-4 w-4 items-center justify-center rounded"
                          style={{ background: active ? chip.color : "var(--border-strong)", color: "#fff" }}
                        >
                          {active && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span>{chip.label}</span>
                        <span className="font-mono-code text-[11px]" style={{ color: chip.color }}>
                          {chip.gb.toFixed(1)} GB
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Live animated proportional segmented bar */}
                <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-full border" style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}>
                  {CLEANUP_CHIPS.map((chip) => {
                    const active = selectedChips.includes(chip.id);
                    const pct = active ? (chip.gb / TOTAL_MAX_GB) * 100 : 0;
                    return (
                      <motion.div
                        key={chip.id}
                        animate={{ width: `${pct}%` }}
                        transition={{ type: "spring", stiffness: 200, damping: 26 }}
                        style={{ background: chip.color }}
                        className="h-full"
                      />
                    );
                  })}
                </div>
              </div>

              {/* Rolling spring GB readout */}
              <div
                className="flex shrink-0 flex-col items-center justify-center rounded-2xl border px-9 py-7 text-center lg:min-w-[248px]"
                style={{
                  borderColor: "var(--border-strong)",
                  background: "var(--bg-subtle)",
                  boxShadow: "inset 0 1px 0 var(--border-specular)",
                }}
              >
                <span className="font-mono-code text-[10.5px] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--text-3)" }}>
                  Estimated Recovery
                </span>
                <div className="mt-2 text-[48px] leading-none font-extrabold tracking-tight" style={{ color: "var(--green)" }}>
                  <AnimatedGB value={totalGB} />
                  <span className="ml-1 text-[20px]">GB</span>
                </div>
                <span className="mt-2.5 text-[11.5px] font-medium" style={{ color: "var(--text-3)" }}>
                  Deduplicated · Review before move
                </span>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
