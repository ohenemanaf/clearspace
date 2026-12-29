import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  FolderKanban,
  PieChart,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";

const CLEANUP_CHIPS = [
  { id: "temp", label: "Temp Files", gb: 1.8, color: "#3b82f6" },
  { id: "installers", label: "Old Installers", gb: 3.4, color: "#f59e0b" },
  { id: "dups", label: "Duplicate Copies", gb: 6.2, color: "#a855f7" },
  { id: "dev", label: "npm / pnpm / pip / Homebrew", gb: 4.7, color: "#14b8a6" },
];

const ORG_PILLS = [
  { file: "tax_2026.pdf", cat: "Documents", color: "#3b82f6" },
  { file: "sunset.heic", cat: "Images", color: "#a855f7" },
  { file: "clip_4k.mov", cat: "Videos", color: "#ec4899" },
  { file: "backup.zip", cat: "Archives", color: "#f59e0b" },
  { file: "report (1).pdf", cat: "Auto-renamed", color: "#10b981" },
];

const cardAnim = {
  hidden: { opacity: 0, y: 24 },
  show: (i) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      type: "spring",
      stiffness: 240,
      damping: 26,
    },
  }),
};

export default function BentoFeatures() {
  const [selectedChips, setSelectedChips] = useState(["temp", "installers", "dups"]);

  const toggleChip = (id) => {
    setSelectedChips((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalGB = CLEANUP_CHIPS.filter((c) => selectedChips.includes(c.id)).reduce((s, c) => s + c.gb, 0);

  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider"
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          >
            Built for speed &amp; clarity
          </span>
          <h2 className="mt-4 text-[2rem] leading-tight font-extrabold tracking-[-0.03em] sm:text-[2.75rem]">
            Everything you need to keep every drive spotless.
          </h2>
          <p className="mt-3 text-[15.5px]" style={{ color: "var(--text-2)" }}>
            Designed around clean visuals, instant feedback, and zero guesswork — on Windows 10/11 and macOS.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-5 md:grid-cols-6">
          {/* Card 1: Instant Search (Wide) */}
          <motion.div
            custom={0}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -4 }}
            className="glass-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 md:col-span-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl"
                  style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  <Search size={21} />
                </div>
                <kbd
                  className="font-mono-code rounded-lg border px-2 py-1 text-[11px] font-semibold"
                  style={{ borderColor: "var(--border-strong)", background: "var(--bg-subtle)", color: "var(--text-2)" }}
                >
                  Ctrl + K
                </kbd>
              </div>
              <h3 className="mt-5 text-[21px] font-extrabold tracking-tight">Instant FTS5 File Search</h3>
              <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                Stop waiting for slow system search bars. ClearSpace builds a lightweight local SQLite{" "}
                <span className="font-mono-code text-[0.92em]" style={{ color: "var(--text)" }}>
                  trigram
                </span>{" "}
                index so substring searches, <span className="font-mono-code text-[0.92em]">ext:pdf</span> filters, and
                match highlights return in ~1 millisecond.
              </p>
            </div>

            {/* Animated speed comparison */}
            <div className="mt-7 space-y-3 rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}>
              <div>
                <div className="mb-1.5 flex justify-between text-[12px]">
                  <span style={{ color: "var(--text-2)" }}>Default File Explorer</span>
                  <span className="font-mono-code font-semibold" style={{ color: "var(--text-3)" }}>
                    ~14,000 ms
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "var(--border)" }}>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.1, ease: "easeOut" }}
                    className="h-full w-full origin-left rounded-full opacity-50"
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
                    initial={{ width: "0%" }}
                    whileInView={{ width: "6%" }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.45, delay: 0.3, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{ background: "linear-gradient(90deg, #10b981, #34d399)" }}
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Card 2: Visual Graphs */}
          <motion.div
            custom={1}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -4 }}
            className="glass-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 md:col-span-2"
          >
            <div>
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl"
                style={{ background: "var(--teal-soft)", color: "var(--teal)" }}
              >
                <PieChart size={21} />
              </div>
              <h3 className="mt-5 text-[19px] font-extrabold tracking-tight">Visual Graphs &amp; Treemap</h3>
              <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                Drill down with interactive treemaps, DaisyDisk-style sunbursts, file age histograms, and size tiers.
              </p>
            </div>
            <div className="mt-6 flex items-end gap-2 pt-2">
              {[38, 62, 48, 86, 54, 96, 70].map((h, idx) => (
                <motion.div
                  key={idx}
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.12 + idx * 0.05, type: "spring", stiffness: 260, damping: 22 }}
                  className="flex-1 origin-bottom rounded-t-md"
                  style={{
                    height: `${h * 0.72}px`,
                    background:
                      idx === 5
                        ? "linear-gradient(180deg, #2dd4bf, #0d9488)"
                        : "linear-gradient(180deg, rgba(79,140,255,0.65), rgba(79,140,255,0.2))",
                  }}
                />
              ))}
            </div>
          </motion.div>

          {/* Card 3: 3-Phase Duplicates */}
          <motion.div
            custom={2}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -4 }}
            className="glass-card rounded-3xl p-6 sm:p-7 md:col-span-3"
          >
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{ background: "var(--purple-soft)", color: "var(--purple)" }}
            >
              <Copy size={20} />
            </div>
            <h3 className="mt-5 text-[19px] font-extrabold tracking-tight">3-Phase SHA-256 Duplicate Finder</h3>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-2)" }}>
              Matches exact byte-for-byte duplicates with zero false positives, supports cross-folder comparison (
              <strong>C: vs D:</strong>), and opens side-by-side image previews.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2 text-[11.5px] font-bold">
              {["1. Size Filter", "2. Partial Hash", "3. Full SHA-256"].map((step, idx) => (
                <div key={step} className="flex items-center gap-2">
                  <span
                    className="rounded-xl border px-3 py-1.5"
                    style={{
                      borderColor: idx === 2 ? "var(--purple)" : "var(--border)",
                      background: idx === 2 ? "var(--purple-soft)" : "var(--bg-subtle)",
                      color: idx === 2 ? "var(--purple)" : "var(--text-2)",
                    }}
                  >
                    {step}
                  </span>
                  {idx < 2 && <span style={{ color: "var(--text-3)" }}>→</span>}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Card 4: Folder Organizer */}
          <motion.div
            custom={3}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -4 }}
            className="glass-card rounded-3xl p-6 sm:p-7 md:col-span-3"
          >
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{ background: "var(--amber-soft)", color: "var(--amber)" }}
            >
              <FolderKanban size={20} />
            </div>
            <h3 className="mt-5 text-[19px] font-extrabold tracking-tight">Preview-First Folder Organizer</h3>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-2)" }}>
              Sort messy Downloads, Desktop, or Documents into 7 clean categories (with optional{" "}
              <span className="font-mono-code text-[0.92em]">YYYY-MM</span> folders). Never overwrites existing files.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {ORG_PILLS.map((p) => (
                <span
                  key={p.file}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11.5px] font-semibold"
                  style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                  <span className="font-mono-code text-[11px]">{p.file}</span>
                  <span style={{ color: "var(--text-3)" }}>→ {p.cat}</span>
                </span>
              ))}
            </div>
          </motion.div>

          {/* Card 5: Interactive Space Recovery (Full width) */}
          <motion.div
            custom={4}
            variants={cardAnim}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="glass-card rounded-3xl p-6 sm:p-8 md:col-span-6"
          >
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl"
                  style={{ background: "var(--green-soft)", color: "var(--green)" }}
                >
                  <Sparkles size={20} />
                </div>
                <h3 className="mt-5 text-[21px] font-extrabold tracking-tight">
                  Space Recovery &amp; Opt-In Dev Caches
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                  Zero double-counting across overlapping categories. Toggle candidates below to see how much space
                  ClearSpace typically flags safely before you approve a single move.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {CLEANUP_CHIPS.map((chip) => {
                    const active = selectedChips.includes(chip.id);
                    return (
                      <motion.button
                        key={chip.id}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleChip(chip.id)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] font-bold transition-all"
                        style={{
                          borderColor: active ? chip.color : "var(--border)",
                          background: active ? `${chip.color}20` : "var(--bg-subtle)",
                          color: active ? "var(--text)" : "var(--text-2)",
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
              </div>

              <div
                className="flex shrink-0 flex-col items-center justify-center rounded-2xl border px-8 py-6 text-center lg:min-w-[230px]"
                style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-3)" }}>
                  Estimated Recovery
                </span>
                <motion.div
                  key={totalGB.toFixed(1)}
                  initial={{ scale: 0.88, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 22 }}
                  className="mt-1 text-[42px] leading-none font-extrabold"
                  style={{ color: "var(--green)" }}
                >
                  {totalGB.toFixed(1)}
                  <span className="ml-1 text-[20px]">GB</span>
                </motion.div>
                <span className="mt-2 text-[11.5px]" style={{ color: "var(--text-3)" }}>
                  Deduplicated · Review before move
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
