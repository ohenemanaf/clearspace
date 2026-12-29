import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArchiveRestore, Eye, Lock, RotateCcw, ShieldCheck } from "lucide-react";
import SpotlightCard from "./SpotlightCard";

const STEPS = [
  {
    num: "01",
    title: "Read-Only Scan",
    desc: "Scanning never edits, renames, or deletes anything on your drive.",
    icon: Eye,
    color: "#5e9bff",
  },
  {
    num: "02",
    title: "Exact File Preview",
    desc: "Inspect every affected path, image dimension, or archive before confirming.",
    icon: ShieldCheck,
    color: "#818cf8",
  },
  {
    num: "03",
    title: "Quarantine or Trash",
    desc: "Approved removals go to ClearSpace's Quarantine Vault or Recycle Bin / Trash.",
    icon: ArchiveRestore,
    color: "#a78bfa",
  },
  {
    num: "04",
    title: "1-Click Batch Restore",
    desc: "Record original paths in SQLite and restore entire organize batches anytime.",
    icon: RotateCcw,
    color: "#34d399",
  },
];

const GUARDED_PATHS = [
  { path: "C:\\Windows", label: "GUARDED" },
  { path: "/System", label: "GUARDED" },
  { path: "~/Library/Keychains", label: "GUARDED" },
  { path: "Symlinks & NTFS Junctions", label: "SKIPPED" },
];

const GUARANTEES = [
  "Protects Windows, Program Files, /System, /Applications & sensitive ~/Library folders",
  "Never follows symlinks or NTFS junctions into unrelated drives",
  "Never auto-selects original duplicate copies for removal",
  "Collision-free renames keep existing files untouched",
  "100% local execution — your file names never leave your computer",
];

export default function SafetySection() {
  const timelineRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 80%", "end 60%"],
  });
  const spineScale = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  return (
    <section id="safety" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-16">
          {/* Sticky left editorial & Guard panel */}
          <div className="lg:sticky lg:top-28">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55 }}
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-code text-[10.5px] font-bold tracking-[0.14em] uppercase"
                style={{
                  borderColor: "rgba(52,211,153,0.25)",
                  background: "var(--green-soft)",
                  color: "var(--green)",
                }}
              >
                <Lock size={11} /> Safety First
              </span>
              <h2 className="mt-4 text-[2.1rem] leading-[1.08] font-extrabold tracking-[-0.036em] sm:text-[2.8rem]">
                You stay in control of every single byte.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                ClearSpace is engineered like a careful engineer — read-only by default, reversible wherever possible,
                and transparent about every action.
              </p>
            </motion.div>

            {/* Protected System Guard visual */}
            <SpotlightCard
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mt-8 p-5"
              spotlightColor="rgba(52, 211, 153, 0.09)"
              borderColor="rgba(52, 211, 153, 0.32)"
            >
              <div className="mb-3 flex items-center justify-between border-b pb-2.5" style={{ borderColor: "var(--border)" }}>
                <span className="font-mono-code text-[11px] font-bold tracking-wider uppercase" style={{ color: "var(--text-3)" }}>
                  System Protection Layer
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold" style={{ color: "var(--green)" }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--green)" }} />
                  Active
                </span>
              </div>
              <div className="space-y-2">
                {GUARDED_PATHS.map((item) => (
                  <div
                    key={item.path}
                    className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2 font-mono-code text-[11.5px]"
                    style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
                  >
                    <span className="truncate" style={{ color: "var(--text-2)" }}>
                      {item.path}
                    </span>
                    <span
                      className="shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider"
                      style={{ background: "var(--green-soft)", color: "var(--green)" }}
                    >
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Core guarantees */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="mt-7 space-y-2.5"
            >
              {GUARANTEES.map((g) => (
                <div key={g} className="flex items-start gap-2.5 text-[13.5px] leading-snug" style={{ color: "var(--text-2)" }}>
                  <ShieldCheck size={15} className="mt-0.5 shrink-0" style={{ color: "var(--green)" }} />
                  <span>{g}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right connected vertical timeline with scroll-linked spine */}
          <div ref={timelineRef} className="relative pl-10 sm:pl-12">
            {/* Static rail */}
            <div
              className="absolute top-6 bottom-6 left-[15px] w-px sm:left-[19px]"
              style={{ background: "var(--border-strong)" }}
              aria-hidden="true"
            />
            {/* Scroll-linked glowing progress rail */}
            <motion.div
              className="absolute top-6 bottom-6 left-[15px] w-[1.5px] origin-top sm:left-[19px]"
              style={{
                scaleY: spineScale,
                background: "linear-gradient(180deg, #5e9bff 0%, #818cf8 45%, #a78bfa 75%, #34d399 100%)",
                boxShadow: "0 0 12px rgba(94,155,255,0.5)",
              }}
              aria-hidden="true"
            />

            <div className="space-y-4">
              {STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="relative">
                    {/* Node dot */}
                    <span
                      className="absolute top-7 -left-[31px] flex h-3 w-3 items-center justify-center rounded-full border-2 sm:-left-[35px]"
                      style={{
                        borderColor: step.color,
                        background: "var(--bg-page)",
                        boxShadow: `0 0 12px ${step.color}88`,
                      }}
                      aria-hidden="true"
                    />
                    <SpotlightCard
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ delay: i * 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="p-6"
                      spotlightColor={`${step.color}18`}
                      borderColor={`${step.color}55`}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-xl border"
                          style={{
                            borderColor: "var(--border-strong)",
                            background: `${step.color}1e`,
                            color: step.color,
                          }}
                        >
                          <Icon size={19} />
                        </div>
                        <span className="font-mono-code text-[12px] font-bold" style={{ color: "var(--text-3)" }}>
                          {step.num}
                        </span>
                      </div>
                      <h3 className="mt-4 text-[18px] font-extrabold tracking-tight">{step.title}</h3>
                      <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                        {step.desc}
                      </p>
                    </SpotlightCard>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
