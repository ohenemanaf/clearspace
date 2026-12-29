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
      accent: "#3b82f6",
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
      accent: "#8b5cf6",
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
      accent: "#14b8a6",
    },
  ];

  return (
    <section id="download" className="py-20 sm:py-28">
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
            Free &amp; Open Source · {release.tag}
          </span>
          <h2 className="mt-4 text-[2rem] leading-tight font-extrabold tracking-[-0.03em] sm:text-[2.75rem]">
            Download ClearSpace. No Python or Git needed.
          </h2>
          <p className="mt-3 text-[15.5px]" style={{ color: "var(--text-2)" }}>
            Always pulls the latest build directly from GitHub Releases. Your local data stays safely in{" "}
            <span className="font-mono-code text-[0.9em]" style={{ color: "var(--text)" }}>
              ~/.clearspace/
            </span>{" "}
            across updates.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {options.map((opt, idx) => {
            const Icon = opt.icon;
            return (
              <motion.div
                key={opt.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.08, type: "spring", stiffness: 240, damping: 24 }}
                whileHover={{ y: -5 }}
                className="glass-card relative flex flex-col justify-between rounded-3xl p-6 sm:p-7"
                style={{
                  borderColor: opt.recommended ? opt.accent : "var(--border)",
                  boxShadow: opt.recommended ? `0 18px 46px -18px ${opt.accent}55` : undefined,
                }}
              >
                {opt.recommended && (
                  <span
                    className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[10.5px] font-extrabold text-white shadow-md"
                    style={{ background: opt.accent }}
                  >
                    Recommended for your device
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl"
                      style={{ background: `${opt.accent}20`, color: opt.accent }}
                    >
                      <Icon size={23} />
                    </div>
                    <span
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={{ background: "var(--bg-subtle)", color: "var(--text-2)" }}
                    >
                      {opt.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-[20px] font-extrabold tracking-tight">{opt.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>
                    {opt.desc}
                  </p>
                </div>

                <div className="mt-7">
                  <motion.a
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    href={opt.asset.url}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13.5px] font-bold transition-colors"
                    style={
                      opt.recommended
                        ? { background: `linear-gradient(135deg, ${opt.accent}, #4f46e5)`, color: "#fff" }
                        : {
                            background: "var(--bg-subtle)",
                            border: "1px solid var(--border-strong)",
                            color: "var(--text)",
                          }
                    }
                  >
                    <Download size={15} />
                    <span>Download {opt.asset.sizeLabel ? `(${opt.asset.sizeLabel})` : ""}</span>
                  </motion.a>
                  <div className="mt-2.5 truncate text-center font-mono-code text-[11px]" style={{ color: "var(--text-3)" }}>
                    {opt.asset.name}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Expandable unsigned community build note */}
        <div className="glass-card mx-auto mt-8 max-w-3xl overflow-hidden rounded-2xl">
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
        </div>

        <div className="mt-6 text-center">
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold transition-colors hover:underline"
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
