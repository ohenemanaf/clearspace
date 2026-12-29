import { motion } from "framer-motion";
import { ArchiveRestore, Eye, Lock, RotateCcw, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Read-Only Scan",
    desc: "Scanning never edits, renames, or deletes anything on your drive.",
    icon: Eye,
    color: "#3b82f6",
  },
  {
    num: "02",
    title: "Exact File Preview",
    desc: "Inspect every affected path, image dimension, or archive before confirming.",
    icon: ShieldCheck,
    color: "#6366f1",
  },
  {
    num: "03",
    title: "Quarantine or Trash",
    desc: "Approved removals go to ClearSpace's Quarantine Vault or Recycle Bin / Trash.",
    icon: ArchiveRestore,
    color: "#a855f7",
  },
  {
    num: "04",
    title: "1-Click Batch Restore",
    desc: "Record original paths in SQLite and restore entire organize batches anytime.",
    icon: RotateCcw,
    color: "#10b981",
  },
];

const GUARANTEES = [
  "Protects Windows, Program Files, /System, /Applications & sensitive ~/Library folders",
  "Never follows symlinks or NTFS junctions into unrelated drives",
  "Never auto-selects original duplicate copies for removal",
  "Collision-free renames keep existing files untouched",
  "100% local execution — your file names never leave your computer",
];

export default function SafetySection() {
  return (
    <section id="safety" className="py-20 sm:py-28">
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
            style={{ background: "var(--green-soft)", color: "var(--green)" }}
          >
            <Lock size={12} /> Safety First
          </span>
          <h2 className="mt-4 text-[2rem] leading-tight font-extrabold tracking-[-0.03em] sm:text-[2.65rem]">
            You stay in control of every single byte.
          </h2>
          <p className="mt-3 text-[15.5px]" style={{ color: "var(--text-2)" }}>
            ClearSpace is engineered like a careful engineer — read-only by default, reversible wherever possible, and
            transparent about every action.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: i * 0.08, type: "spring", stiffness: 250, damping: 24 }}
                whileHover={{ y: -4 }}
                className="glass-card rounded-3xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ background: `${step.color}20`, color: step.color }}
                  >
                    <Icon size={19} />
                  </div>
                  <span className="font-mono-code text-[12px] font-bold" style={{ color: "var(--text-3)" }}>
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-5 text-[16.5px] font-extrabold">{step.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                  {step.desc}
                </p>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="glass-card mt-8 rounded-3xl p-6 sm:p-7"
        >
          <div className="grid gap-3 md:grid-cols-2">
            {GUARANTEES.map((g) => (
              <div key={g} className="flex items-start gap-2.5 text-[13.5px]" style={{ color: "var(--text-2)" }}>
                <ShieldCheck size={16} className="mt-0.5 shrink-0" style={{ color: "var(--green)" }} />
                <span>{g}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
