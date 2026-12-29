import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Apple,
  ChevronDown,
  Download,
  ExternalLink,
  FolderArchive,
  Monitor,
  ShieldAlert,
} from "lucide-react";
import { detectOS, RELEASES_URL } from "../data/releases";
import SpotlightCard from "./SpotlightCard";

export default function DownloadSection({ release }) {
  const os = detectOS();
  const [openNote, setOpenNote] = useState(false);

  const options = [
    {
      id: "win-setup",
      os: "windows",
      recommended: os === "windows",
      title: "Windows Installer",
      badge: "Per-user · No admin",
      desc: "Clean Start Menu install that upgrades in place and preserves all settings, cache, and history.",
      asset: release.assets.windowsSetup,
      icon: Monitor,
      accent: "#5e9bff",
    },
    {
      id: "win-portable",
      os: "windows",
      recommended: false,
      title: "Windows Portable",
      badge: ".zip archive",
      desc: "Zero install needed. Unzip anywhere (or onto a USB drive) and launch ClearSpace.exe directly.",
      asset: release.assets.windowsPortable,
      icon: FolderArchive,
      accent: "#a78bfa",
    },
    {
      id: "macos",
      os: "macos",
      recommended: os === "macos",
      title: "macOS App",
      badge: "Apple Silicon .dmg",
      desc: "Native WKWebView app bundle. Open the DMG and drag ClearSpace into your Applications folder.",
      asset: release.assets.macosDmg,
      icon: Apple,
      accent: "#2dd4bf",
    },
  ];

  return (
    <section id="download" className="relative scroll-mt-24 overflow-hidden py-16 sm:py-28">
      {/* Studio horizon glow behind download stage */}
      <div
        className="pointer-events-none absolute top-12 left-1/2 h-[360px] w-[960px] -translate-x-1/2 rounded-full blur-[120px]"
        style={{
          background: "radial-gradient(ellipse at center, var(--horizon-1) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-code text-[10.5px] font-bold tracking-[0.14em] uppercase"
            style={{
              borderColor: "var(--border-strong)",
              background: "var(--accent-soft)",
              color: "var(--accent)",
            }}
          >
            Free &amp; Open Source · {release.tag}
          </span>
          <h2 className="mt-4 text-[2.1rem] leading-[1.08] font-extrabold tracking-[-0.036em] sm:text-[2.95rem]">
            Download ClearSpace. No Python or Git needed.
          </h2>
          <p className="mt-4 text-[15.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
            Always pulls the latest build directly from GitHub Releases. Your local data stays safely in{" "}
            <span
              className="font-mono-code rounded-md border px-1.5 py-0.5 text-[0.88em] font-semibold"
              style={{ borderColor: "var(--border-strong)", background: "var(--bg-subtle)", color: "var(--text)" }}
            >
              ~/.clearspace/
            </span>{" "}
            across updates.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {options.map((opt, idx) => {
            const Icon = opt.icon;
            return (
              <div key={opt.id} className="relative">
                {opt.recommended && (
                  <span
                    className="absolute -top-3 left-6 z-20 rounded-full px-3 py-1 text-[10.5px] font-extrabold tracking-wide text-white shadow-lg"
                    style={{ background: `linear-gradient(135deg, ${opt.accent}, #4f46e5)` }}
                  >
                    Recommended for your device
                  </span>
                )}
                <SpotlightCard
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.08, duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -5 }}
                  className="h-full p-6 sm:p-7"
                  spotlightColor={`${opt.accent}1f`}
                  borderColor={opt.accent}
                  style={{
                    borderColor: opt.recommended ? `${opt.accent}88` : "var(--border)",
                    boxShadow: opt.recommended
                      ? `0 24px 60px -22px ${opt.accent}55, inset 0 1px 0 rgba(255,255,255,0.22)`
                      : undefined,
                  }}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                          style={{
                            borderColor: "var(--border-strong)",
                            background: `${opt.accent}1e`,
                            color: opt.accent,
                          }}
                        >
                          <Icon size={23} />
                        </div>
                        <span
                          className="rounded-full border px-2.5 py-1 font-mono-code text-[10.5px] font-semibold"
                          style={{
                            borderColor: "var(--border)",
                            background: "var(--bg-subtle)",
                            color: "var(--text-2)",
                          }}
                        >
                          {opt.badge}
                        </span>
                      </div>

                      <h3 className="mt-5 text-[21px] font-extrabold tracking-tight">{opt.title}</h3>
                      <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                        {opt.desc}
                      </p>
                    </div>

                    <div className="mt-8">
                      <motion.a
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        href={opt.asset.url}
                        className={`flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-[13.5px] font-extrabold transition-colors ${
                          opt.recommended ? "cta-sheen" : "hover:bg-[var(--bg-hover)]"
                        }`}
                        style={
                          opt.recommended
                            ? undefined
                            : {
                                background: "var(--bg-subtle)",
                                border: "1px solid var(--border-strong)",
                                color: "var(--text)",
                              }
                        }
                      >
                        <Download size={15} strokeWidth={2.5} />
                        <span>Download {opt.asset.sizeLabel ? `(${opt.asset.sizeLabel})` : ""}</span>
                      </motion.a>
                      <div className="mt-2.5 truncate text-center font-mono-code text-[11px]" style={{ color: "var(--text-3)" }}>
                        {opt.asset.name}
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            );
          })}
        </div>

        {/* Expandable unsigned community build note */}
        <SpotlightCard
          className="mx-auto mt-9 max-w-3xl"
          spotlightColor="rgba(251, 191, 36, 0.08)"
          borderColor="rgba(251, 191, 36, 0.3)"
        >
          <button
            onClick={() => setOpenNote((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left text-[13.5px] font-bold"
          >
            <span className="inline-flex items-center gap-2.5">
              <ShieldAlert size={17} style={{ color: "var(--amber)" }} />
              <span>First-launch note for unsigned community builds (Windows &amp; macOS)</span>
            </span>
            <motion.span animate={{ rotate: openNote ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown size={17} style={{ color: "var(--text-3)" }} />
            </motion.span>
          </button>
          <AnimatePresence initial={false}>
            {openNote && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div
                  className="space-y-2.5 border-t px-5 py-4 text-[13px] leading-relaxed"
                  style={{ borderColor: "var(--border)", color: "var(--text-2)" }}
                >
                  <p>
                    <strong style={{ color: "var(--text)" }}>Windows:</strong> Because this is a free, unsigned
                    open-source build, SmartScreen may show a warning on first launch. Click{" "}
                    <strong style={{ color: "var(--text)" }}>More info → Run anyway</strong>.
                  </p>
                  <p>
                    <strong style={{ color: "var(--text)" }}>macOS:</strong> If Gatekeeper blocks first open, go to{" "}
                    <strong style={{ color: "var(--text)" }}>System Settings → Privacy &amp; Security → Open Anyway</strong>.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </SpotlightCard>

        <div className="mt-7 text-center">
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold transition-colors hover:text-[var(--text)]"
            style={{ color: "var(--text-2)" }}
          >
            <span>View all releases &amp; changelogs on GitHub</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </section>
  );
}
