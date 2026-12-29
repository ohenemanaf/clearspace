import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Apple,
  ArrowRight,
  CheckCircle2,
  Download,
  Monitor,
  ShieldCheck,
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
    transition: { staggerChildren: 0.085, delayChildren: 0.04 },
  },
};

const opticalReveal = {
  hidden: { opacity: 0, y: 22, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function Hero({ release, theme }) {
  const os = detectOS();
  const isMac = os === "macos";
  const primaryAsset = isMac ? release.assets.macosDmg : release.assets.windowsSetup;

  const previewRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: previewRef,
    offset: ["start end", "center center"],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [11, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.945, 1]);
  const yShift = useTransform(scrollYProgress, [0, 1], [34, 0]);

  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      {/* Studio horizon lighting & precision architectural grid */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-44 left-1/2 h-[540px] w-[1120px] -translate-x-1/2 rounded-full blur-[120px]"
          style={{
            background: "radial-gradient(ellipse at center, var(--horizon-1) 0%, var(--horizon-2) 38%, transparent 72%)",
          }}
        />
        <motion.div
          animate={{ opacity: [0.45, 0.8, 0.45], scaleX: [0.96, 1.04, 0.96] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[132px] left-1/2 h-px w-[min(780px,90vw)] -translate-x-1/2"
          style={{
            background: "linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)",
          }}
        />
        <div
          className="bg-architect-grid absolute inset-0"
          style={{
            maskImage: "radial-gradient(ellipse 68% 52% at 50% 22%, black 18%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 68% 52% at 50% 22%, black 18%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-4xl text-center"
        >
          {/* Release announcement pill */}
          <motion.div variants={opticalReveal} className="mb-7 flex justify-center">
            <a
              href={release.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2.5 rounded-full border py-1.5 pr-3.5 pl-2 text-[12.5px] font-semibold backdrop-blur-xl transition-all hover:-translate-y-0.5"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text-2)",
                boxShadow: "inset 0 1px 0 var(--border-specular)",
              }}
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono-code text-[10.5px] font-bold"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                    style={{ background: "var(--green)" }}
                  />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full" style={{ background: "var(--green)" }} />
                </span>
                {release.tag}
              </span>
              <span>
                ClearSpace <strong style={{ color: "var(--text)" }}>{release.tag}</strong> is out for Windows &amp; macOS
              </span>
              <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
            </a>
          </motion.div>

          {/* Editorial Headline */}
          <motion.h1
            variants={opticalReveal}
            className="text-[2.75rem] leading-[1.01] font-extrabold tracking-[-0.048em] sm:text-[4.65rem]"
          >
            <span className="block">Reclaim gigabytes.</span>
            <span className="hero-chrome-text block">Find any file in milliseconds.</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            variants={opticalReveal}
            className="mx-auto mt-7 max-w-2xl text-[16px] leading-[1.68] sm:text-[18px]"
            style={{ color: "var(--text-2)" }}
          >
            A fast, local-first desktop assistant that maps disk usage, indexes files with{" "}
            <span
              className="font-mono-code rounded-md border px-1.5 py-0.5 text-[0.86em] font-semibold"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--bg-subtle)",
                color: "var(--text)",
              }}
            >
              FTS5
            </span>
            , removes exact SHA-256 duplicates, and organizes messy folders safely — with zero telemetry.
          </motion.p>

          {/* Primary + Secondary CTAs */}
          <motion.div variants={opticalReveal} className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
            <motion.a
              whileHover={{ y: -2, scale: 1.012 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              href={primaryAsset.url}
              className="cta-sheen inline-flex h-[52px] items-center gap-2.5 rounded-2xl px-7 text-[14.5px] font-extrabold"
            >
              {isMac ? <Apple size={18} /> : <Monitor size={18} />}
              <span>{isMac ? "Download for macOS" : "Download for Windows"}</span>
              {primaryAsset.sizeLabel && (
                <span
                  className="rounded-md px-1.5 py-0.5 font-mono-code text-[10.5px] font-bold"
                  style={{ background: "rgba(125,135,160,0.2)" }}
                >
                  {primaryAsset.sizeLabel}
                </span>
              )}
            </motion.a>

            <motion.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.975 }}
              href="#download"
              className="inline-flex h-[52px] items-center gap-2 rounded-2xl border px-5 text-[14px] font-semibold backdrop-blur-xl transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--bg-surface)",
                color: "var(--text)",
                boxShadow: "inset 0 1px 0 var(--border-specular)",
              }}
            >
              <Download size={15} />
              <span>{isMac ? "Windows Installer & Portable" : "macOS DMG & Portable"}</span>
            </motion.a>
          </motion.div>

          {/* Metadata Trust Strip */}
          <motion.div
            variants={opticalReveal}
            className="mx-auto mt-9 inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-full border px-5 py-2 text-[12px] font-semibold backdrop-blur-md"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-subtle)",
              color: "var(--text-3)",
            }}
          >
            {TRUST_ITEMS.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                {item === "Read-Only Scanning" ? (
                  <ShieldCheck size={13} style={{ color: "var(--green)" }} />
                ) : (
                  <CheckCircle2 size={13} style={{ color: "var(--green)" }} />
                )}
                <span>{item}</span>
              </span>
            ))}
          </motion.div>
        </motion.div>

        {/* Scroll-linked 3D perspective stage */}
        <div id="preview" ref={previewRef} className="relative mt-16 scroll-mt-24 sm:mt-20" style={{ perspective: "1600px" }}>
          {/* Subtle halo beneath app frame */}
          <div
            className="pointer-events-none absolute inset-x-10 -bottom-6 h-24 rounded-full blur-[70px]"
            style={{ background: "var(--horizon-1)" }}
            aria-hidden="true"
          />
          <motion.div style={{ rotateX, scale, y: yShift, transformOrigin: "top center" }}>
            <AppPreview theme={theme} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
