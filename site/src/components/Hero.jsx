import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Apple,
  ArrowRight,
  CheckCircle2,
  Download,
  Monitor,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { detectOS } from "../data/releases";
import AppPreview from "./AppPreview";

const TRUST_ITEMS = [
  "100% Local-First",
  "Read-Only Scanning",
  "Zero Telemetry",
  "No Python Required",
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 26 },
  },
};

export default function Hero({ release }) {
  const os = detectOS();
  const isMac = os === "macos";
  const primaryAsset = isMac ? release.assets.macosDmg : release.assets.windowsSetup;

  const previewRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: previewRef,
    offset: ["start end", "center center"],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [10, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const yShift = useTransform(scrollYProgress, [0, 1], [28, 0]);

  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      {/* Ambient floating gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          animate={{ x: [0, 36, -18, 0], y: [0, -24, 18, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-24 left-[12%] h-[420px] w-[420px] rounded-full blur-[110px]"
          style={{ background: "var(--orb-1)" }}
        />
        <motion.div
          animate={{ x: [0, -30, 22, 0], y: [0, 28, -16, 0], scale: [1, 0.95, 1.07, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-12 right-[10%] h-[380px] w-[380px] rounded-full blur-[110px]"
          style={{ background: "var(--orb-2)" }}
        />
        <motion.div
          animate={{ x: [0, 22, -26, 0], y: [0, -18, 22, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[42%] left-1/2 h-[300px] w-[520px] -translate-x-1/2 rounded-full blur-[120px]"
          style={{ background: "var(--orb-3)" }}
        />
        <div
          className="bg-grid-pattern absolute inset-0"
          style={{
            maskImage: "radial-gradient(ellipse 75% 58% at 50% 24%, black 20%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 75% 58% at 50% 24%, black 20%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-3xl text-center"
        >
          {/* Release Badge */}
          <motion.div variants={itemVariants} className="mb-6 flex justify-center">
            <a
              href={release.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-all hover:-translate-y-0.5"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text-2)",
              }}
            >
              <Sparkles size={13} style={{ color: "var(--accent)" }} />
              <span>
                ClearSpace <strong style={{ color: "var(--text)" }}>{release.tag}</strong> is out for Windows &amp; macOS
              </span>
              <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
            </a>
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={itemVariants}
            className="text-[2.65rem] leading-[1.05] font-extrabold tracking-[-0.04em] sm:text-[4.1rem]"
          >
            Reclaim gigabytes.{" "}
            <span className="gradient-text block sm:inline">Find any file in milliseconds.</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            variants={itemVariants}
            className="mx-auto mt-6 max-w-2xl text-[16px] leading-relaxed sm:text-[18px]"
            style={{ color: "var(--text-2)" }}
          >
            A fast, local-first desktop assistant that maps disk usage, indexes files with{" "}
            <span className="font-mono-code rounded-md px-1.5 py-0.5 text-[0.9em]" style={{ background: "var(--bg-subtle)", color: "var(--text)" }}>
              FTS5
            </span>
            , removes exact SHA-256 duplicates, and organizes messy folders safely — with zero telemetry.
          </motion.p>

          {/* CTAs */}
          <motion.div variants={itemVariants} className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <motion.a
              whileHover={{ y: -2, scale: 1.015 }}
              whileTap={{ scale: 0.975 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              href={primaryAsset.url}
              className="inline-flex h-12 items-center gap-2.5 rounded-2xl px-6 text-[14.5px] font-bold text-white shadow-xl"
              style={{
                background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 55%, #7c3aed 100%)",
                boxShadow: "0 14px 34px -10px rgba(79, 70, 229, 0.55)",
              }}
            >
              {isMac ? <Apple size={18} /> : <Monitor size={18} />}
              <span>{isMac ? "Download for macOS" : "Download for Windows"}</span>
              {primaryAsset.sizeLabel && (
                <span className="rounded-md bg-white/18 px-1.5 py-0.5 text-[11px] font-semibold">
                  {primaryAsset.sizeLabel}
                </span>
              )}
            </motion.a>

            <motion.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              href="#download"
              className="inline-flex h-12 items-center gap-2 rounded-2xl border px-5 text-[14px] font-semibold transition-colors"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text)",
              }}
            >
              <Download size={15} />
              <span>{isMac ? "Windows Installer & Portable" : "macOS DMG & Portable"}</span>
            </motion.a>
          </motion.div>

          {/* Trust strip */}
          <motion.div
            variants={itemVariants}
            className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] font-medium"
            style={{ color: "var(--text-3)" }}
          >
            {TRUST_ITEMS.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                {item === "Read-Only Scanning" ? (
                  <ShieldCheck size={14} style={{ color: "var(--green)" }} />
                ) : (
                  <CheckCircle2 size={14} style={{ color: "var(--green)" }} />
                )}
                <span>{item}</span>
              </span>
            ))}
          </motion.div>
        </motion.div>

        {/* Scroll-linked 3D perspective interactive window */}
        <div id="preview" ref={previewRef} className="mt-14 sm:mt-16" style={{ perspective: "1400px" }}>
          <motion.div style={{ rotateX, scale, y: yShift, transformOrigin: "top center" }}>
            <AppPreview />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
