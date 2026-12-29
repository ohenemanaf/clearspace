import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Download, Github, Moon, Sun } from "lucide-react";
import { REPO_URL } from "../data/releases";

export function BrandMark({ size = 28 }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-xl shadow-lg"
      style={{
        width: size,
        height: size,
        background: "linear-gradient(135deg, #2563eb 0%, #6d28d9 100%)",
      }}
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} viewBox="0 0 24 24" fill="none">
        <path d="M12 3L4 7.5V16.5L12 21L20 16.5V7.5L12 3Z" stroke="white" strokeWidth="2.1" strokeLinejoin="round" />
        <path
          d="M12 12L20 7.5M12 12V21M12 12L4 7.5"
          stroke="white"
          strokeWidth="1.7"
          strokeLinejoin="round"
          opacity="0.88"
        />
        <circle cx="12" cy="12" r="2.2" fill="white" />
      </svg>
    </div>
  );
}

export default function Navbar({ theme, onToggleTheme, release }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl transition-colors"
      style={{
        backgroundColor: "var(--bg-nav)",
        borderColor: "var(--border)",
      }}
    >
      {/* Scroll progress hairline */}
      <motion.div
        className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left"
        style={{
          scaleX,
          background: "linear-gradient(90deg, #3b82f6 0%, #6366f1 50%, #a855f7 100%)",
        }}
      />

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <a href="#top" className="group flex items-center gap-2.5">
          <motion.div whileHover={{ rotate: 12, scale: 1.06 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
            <BrandMark size={30} />
          </motion.div>
          <span className="text-[15.5px] font-extrabold tracking-tight">ClearSpace</span>
          <span
            className="hidden rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline-flex"
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          >
            {release.tag}
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-[13.5px] font-medium md:flex" style={{ color: "var(--text-2)" }}>
          <a href="#features" className="transition-colors hover:text-[var(--text)]">
            Features
          </a>
          <a href="#preview" className="transition-colors hover:text-[var(--text)]">
            Interactive Demo
          </a>
          <a href="#safety" className="transition-colors hover:text-[var(--text)]">
            Safety
          </a>
          <a href="#download" className="transition-colors hover:text-[var(--text)]">
            Download
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={onToggleTheme}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-subtle)",
              color: "var(--text-2)",
            }}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 60, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.18 }}
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border transition-colors sm:flex"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-subtle)",
              color: "var(--text-2)",
            }}
            aria-label="ClearSpace on GitHub"
            title="View on GitHub"
          >
            <Github size={16} />
          </a>

          <motion.a
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            href="#download"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-bold text-white shadow-md transition-shadow hover:shadow-lg"
            style={{ background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)" }}
          >
            <Download size={14} strokeWidth={2.5} />
            <span>Download Free</span>
          </motion.a>
        </div>
      </div>
    </header>
  );
}
