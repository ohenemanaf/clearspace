import { motion } from "framer-motion";

export default function SectionDivider({ index, label }) {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8" aria-hidden="true">
      <div className="relative flex items-center justify-between pt-4 pb-2">
        <span
          className="font-mono-code text-[10.5px] font-semibold tracking-[0.18em] uppercase"
          style={{ color: "var(--text-3)" }}
        >
          {index} / {label}
        </span>
        <span className="font-mono-code text-[11px]" style={{ color: "var(--text-3)" }}>
          +
        </span>
      </div>
      <div className="relative h-px w-full overflow-hidden" style={{ background: "var(--border)" }}>
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 left-0 h-px w-1/3 origin-left"
          style={{
            background: "linear-gradient(90deg, transparent, var(--accent), transparent)",
          }}
        />
      </div>
    </div>
  );
}
