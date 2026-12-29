import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { BrandMark } from "./Navbar";

const QUICK_ROUTES = [
  { id: "overview", label: "Overview", route: "dashboard", subtab: null },
  { id: "search", label: "Instant Search", route: "search", subtab: null },
  { id: "map", label: "Visual Map", route: "analyzer", subtab: "map" },
  { id: "graphs", label: "Graphs", route: "analyzer", subtab: "graphs" },
  { id: "duplicates", label: "Duplicates", route: "duplicates", subtab: null },
  { id: "organizer", label: "Organizer", route: "organizer", subtab: null },
  { id: "recovery", label: "Recovery", route: "recovery", subtab: null },
];

export default function AppPreview({ theme = "dark" }) {
  const inlineIframeRef = useRef(null);
  const modalIframeRef = useRef(null);
  const initialThemeRef = useRef(theme);
  const containerRef = useRef(null);

  const [activePill, setActivePill] = useState("overview");
  const [reloadKey, setReloadKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [scale, setScale] = useState(1);

  const iframeSrc = `${import.meta.env.BASE_URL}app-preview/index.html?theme=${initialThemeRef.current}&v=${reloadKey}`;

  // Sync theme changes to both inline & modal iframes
  useEffect(() => {
    const payload = {
      type: "clearspace-set-theme",
      theme: theme === "dark" ? "Dark" : "Light",
    };
    inlineIframeRef.current?.contentWindow?.postMessage(payload, "*");
    modalIframeRef.current?.contentWindow?.postMessage(payload, "*");
  }, [theme]);

  // Responsive viewport scaling so the real 1080px+ desktop UI looks crisp on mobile & tablets
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const BASE_WIDTH = 1080;
    const update = () => {
      const w = el.clientWidth;
      if (!w) return;
      setScale(w < BASE_WIDTH ? Math.max(0.32, w / BASE_WIDTH) : 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close fullscreen modal on Escape
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [fullscreen]);

  const navigateIframe = (item) => {
    setActivePill(item.id);
    const payload = {
      type: "clearspace-navigate",
      route: item.route,
      subtab: item.subtab,
    };
    inlineIframeRef.current?.contentWindow?.postMessage(payload, "*");
    modalIframeRef.current?.contentWindow?.postMessage(payload, "*");
  };

  const resetPreview = () => {
    setActivePill("overview");
    setReloadKey((k) => k + 1);
  };

  const targetHeight = scale < 1 ? Math.round(740 * scale) : 720;

  return (
    <>
      {/* Outer machined bezel ring */}
      <div
        className="rounded-[26px] border p-1.5 backdrop-blur-2xl"
        style={{
          borderColor: "var(--border-strong)",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.02) 100%)",
        }}
      >
        <div
          className="window-shadow relative overflow-hidden rounded-[20px] border"
          style={{
            borderColor: "var(--border)",
            background: "var(--bg-surface-solid)",
          }}
        >
          {/* Sweeping specular top-edge light glint */}
          <div className="bezel-glint" aria-hidden="true" />

          {/* Machined Window Titlebar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5"
            style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
          >
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
              </div>
              <div className="flex items-center gap-2 text-[12px] font-bold" style={{ color: "var(--text-2)" }}>
                <BrandMark size={17} />
                <span>ClearSpace</span>
                <span
                  className="hidden items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono-code text-[9.5px] font-bold tracking-wider uppercase sm:inline-flex"
                  style={{
                    borderColor: "rgba(52,211,153,0.28)",
                    background: "var(--green-soft)",
                    color: "var(--green)",
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--green)" }} />
                  Actual App UI
                </span>
              </div>
            </div>

            {/* Quick-jump route bar */}
            <div className="hidden items-center gap-1 xl:flex">
              {QUICK_ROUTES.map((item) => {
                const active = activePill === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateIframe(item)}
                    className="relative cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors"
                    style={{ color: active ? "var(--text)" : "var(--text-3)" }}
                  >
                    {active && (
                      <motion.span
                        layoutId="frame-route-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg border"
                        style={{
                          background: "var(--bg-hover)",
                          borderColor: "var(--border-strong)",
                        }}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={resetPreview}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--bg-subtle)",
                  color: "var(--text-2)",
                }}
                title="Reset sample workspace"
              >
                <RotateCcw size={12} />
                <span className="hidden sm:inline">Reset</span>
              </button>
              <button
                onClick={() => setFullscreen(true)}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: "var(--border-strong)",
                  background: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
                title="Open full-screen interactive preview"
              >
                <Maximize2 size={12} />
                <span className="hidden sm:inline">Full Screen</span>
              </button>
            </div>
          </div>

          {/* Mobile/tablet quick-jump strip */}
          <div
            className="flex gap-1 overflow-x-auto border-b px-3 py-2 xl:hidden"
            style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
          >
            {QUICK_ROUTES.map((item) => {
              const active = activePill === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateIframe(item)}
                  className="shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border)",
                    background: active ? "var(--accent-soft)" : "transparent",
                    color: active ? "var(--accent)" : "var(--text-2)",
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Embedded real ClearSpace desktop app iframe */}
          <div
            ref={containerRef}
            className="relative w-full overflow-hidden"
            style={{ height: `${targetHeight}px`, background: theme === "dark" ? "#0d0f14" : "#f5f7fb" }}
          >
            <iframe
              key={`inline-${reloadKey}`}
              ref={inlineIframeRef}
              src={iframeSrc}
              title="ClearSpace Live Interactive Desktop UI"
              className="border-0"
              style={
                scale < 1
                  ? {
                      width: "1080px",
                      height: "740px",
                      transform: `scale(${scale})`,
                      transformOrigin: "top left",
                    }
                  : {
                      width: "100%",
                      height: "100%",
                    }
              }
            />
          </div>
        </div>
      </div>

      {/* Subtle caption beneath live preview */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px]" style={{ color: "var(--text-3)" }}>
        <span>Running the real ClearSpace desktop interface in-browser with sample workstation data.</span>
        <button
          onClick={() => setFullscreen(true)}
          className="cursor-pointer font-semibold underline-offset-4 transition-colors hover:underline"
          style={{ color: "var(--accent)" }}
        >
          Launch Full Screen ↗
        </button>
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
            onClick={() => setFullscreen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="window-shadow flex h-[92vh] w-[96vw] max-w-[1440px] flex-col overflow-hidden rounded-2xl border"
              style={{ borderColor: "var(--border-strong)", background: "var(--bg-surface-solid)" }}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-2.5"
                style={{ borderColor: "var(--border)", background: "var(--bg-subtle)" }}
              >
                <div className="flex items-center gap-2.5 text-[12.5px] font-bold">
                  <BrandMark size={18} />
                  <span>ClearSpace — Full-Screen Interactive Preview</span>
                  <span
                    className="hidden rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold sm:inline"
                    style={{ background: "var(--green-soft)", color: "var(--green)" }}
                  >
                    Try Ctrl+K, Graphs, Image Compare &amp; Organizer
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={resetPreview}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors hover:bg-[var(--bg-hover)]"
                    style={{ borderColor: "var(--border)", color: "var(--text-2)" }}
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                  <button
                    onClick={() => setFullscreen(false)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors hover:bg-[var(--bg-hover)]"
                    style={{ borderColor: "var(--border-strong)", color: "var(--text)" }}
                  >
                    <Minimize2 size={12} /> Close (Esc)
                  </button>
                </div>
              </div>
              <iframe
                key={`modal-${reloadKey}`}
                ref={modalIframeRef}
                src={iframeSrc}
                title="ClearSpace Full-Screen Interactive Desktop UI"
                className="h-full w-full flex-1 border-0"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
