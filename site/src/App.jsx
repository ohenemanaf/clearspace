import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { useLatestRelease } from "./data/releases";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import BentoFeatures from "./components/BentoFeatures";
import SafetySection from "./components/SafetySection";
import DownloadSection from "./components/DownloadSection";
import Footer from "./components/Footer";

function getInitialTheme() {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem("clearspace-site-theme");
  return saved === "light" || saved === "dark" ? saved : "dark";
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const release = useLatestRelease();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("clearspace-site-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen">
        <Navbar theme={theme} onToggleTheme={toggleTheme} release={release} />
        <main>
          <Hero release={release} />
          <BentoFeatures />
          <SafetySection />
          <DownloadSection release={release} />
        </main>
        <Footer release={release} />
      </div>
    </MotionConfig>
  );
}
