import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { useLatestRelease } from "./data/releases";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import SectionDivider from "./components/SectionDivider";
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
      <div className="relative min-h-screen">
        {/* Subtle studio film grain overlay */}
        <div className="grain-overlay" aria-hidden="true" />
        <Navbar theme={theme} onToggleTheme={toggleTheme} release={release} />
        <main>
          <Hero release={release} theme={theme} />
          <SectionDivider index="01" label="Capabilities" />
          <BentoFeatures />
          <SectionDivider index="02" label="Safety Architecture" />
          <SafetySection />
          <SectionDivider index="03" label="Download" />
          <DownloadSection release={release} />
        </main>
        <Footer release={release} />
      </div>
    </MotionConfig>
  );
}
