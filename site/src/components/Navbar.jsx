import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Download, Github, Moon, Sun } from "lucide-react";
import { REPO_URL } from "../data/releases";

const NAV_LINKS = [
  { href: "#preview", label: "Interactive Demo" },
  { href: "#features", label: "Features" },
  { href: "#safety", label: "Safety" },
  { href: "#download", label: "Download" },
];

export function BrandMark({ size = 28 }) {
  return (
    <div
      className="relative flex shrink-0 items-center justify-center rounded-[10px]"
      style={{
        width: size,
        height: size,
        background: "linear-gradient(145deg, #2563eb 0%, #4f46e5 60%, #7c3aed 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 20px -8px rgba(79,70,229,0.65)",
      }}
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.6)} height={Math.round(size * 0.6)} viewBox="0 0 24 24" fill="none">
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
  const { scrollY, scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 34, restDelta: 0.001 });
  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState(null);

  useEffect(() => {
    return scrollY.on("change", (latest) => {
      setScrolled(latest > 24);
    });
  }, [scrollY]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div
        className="pointer-events-auto relative mx-auto flex max-w-6xl items-center justify-between overflow-hidden rounded-2xl border px-3.5 backdrop-blur-2xl transition-all duration-300 sm:px-4"
        style={{
          height: scrolled ? 54 : 60,
          backgroundColor: "var(--bg-nav)",
          borderColor: scrolled ? "var(--border-strong)" : "var(--border)",
          boxShadow: scrolled ? "var(--shadow-nav)" : "none",
        }}
      >
        {/* Scroll progress hairline integrated along bottom bezel */}
        <motion.div
          className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left"
          style={{
            scaleX,
            background: "linear-gradient(90deg, #3b82f6 0%, #818cf8 55%, #34d399 100%)",
          }}
        />

        {/* Brand */}
        <a href="#top" className="group flex items-center gap-2.5 pl-0.5">
          <motion.div whileHover={{ rotate: 14, scale: 1.07 }} transition={{ type: "spring", stiffness: 420, damping: 20 }}>
            <BrandMark size={28} />
          </motion.div>
          <span className="text-[15px] font-extrabold tracking-[-0.02em]">ClearSpace</span>
          <span
            className="hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono-code text-[10.5px] font-semibold sm:inline-flex"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-subtle)",
              color: "var(--text-2)",
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--green)" }} />
            {release.tag}
          </span>
        </a>

        {/* Magnetic hover pill nav */}
        <nav
          onMouseLeave={() => setHoveredNav(null)}
          className="hidden items-center gap-0.5 md:flex"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onMouseEnter={() => setHoveredNav(item.href)}
              className="relative rounded-xl px-3.5 py-1.5 text-[13px] font-semibold transition-colors"
              style={{ color: hoveredNav === item.href ? "var(--text)" : "var(--text-2)" }}
            >
              {hoveredNav === item.href && (
                <motion.span
                  layoutId="nav-hover-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: "var(--bg-hover)",
                    border: "1px solid var(--border)",
                  }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onToggleTheme}
            className="flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:bg-[var(--bg-hover)]"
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
                initial={{ rotate: -65, opacity: 0, scale: 0.6 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 65, opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.16 }}
              >
                {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden h-8.5 w-8.5 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--bg-hover)] sm:flex"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-subtle)",
              color: "var(--text-2)",
            }}
            aria-label="ClearSpace on GitHub"
            title="View on GitHub"
          >
            <Github size={15} />
          </a>

          <motion.a
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            href="#download"
            className="cta-sheen inline-flex h-8.5 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-extrabold"
          >
            <Download size={13} strokeWidth={2.6} />
            <span>Download Free</span>
            <ArrowUpRight size={13} className="hidden opacity-60 sm:inline" />
          </motion.a>
        </div>
      </div>
    </header>
  );
}
