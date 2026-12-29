import { useEffect, useState } from "react";

export const GITHUB_REPO = "ohenemanaf/clearspace";
export const REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const FALLBACK_VERSION = "3.1.1";

export const DEFAULT_ASSETS = {
  windowsSetup: {
    name: "ClearSpace-Windows-Setup.exe",
    url: `${RELEASES_URL}/latest/download/ClearSpace-Windows-Setup.exe`,
    sizeLabel: null,
  },
  windowsPortable: {
    name: "ClearSpace-Windows-Portable.zip",
    url: `${RELEASES_URL}/latest/download/ClearSpace-Windows-Portable.zip`,
    sizeLabel: null,
  },
  macosDmg: {
    name: "ClearSpace-macOS.dmg",
    url: `${RELEASES_URL}/latest/download/ClearSpace-macOS.dmg`,
    sizeLabel: null,
  },
};

function formatMB(bytes) {
  if (!bytes || Number.isNaN(bytes)) return null;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function detectOS() {
  if (typeof navigator === "undefined") return "windows";
  const ua = (navigator.userAgent || "").toLowerCase();
  const platform = (navigator.platform || "").toLowerCase();
  if (ua.includes("mac") || platform.includes("mac")) return "macos";
  return "windows";
}

export function useLatestRelease() {
  const [release, setRelease] = useState({
    version: FALLBACK_VERSION,
    tag: `v${FALLBACK_VERSION}`,
    htmlUrl: `${RELEASES_URL}/latest`,
    publishedAt: null,
    assets: DEFAULT_ASSETS,
    loading: true,
  });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
          headers: { Accept: "application/vnd.github+json" },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!active) return;

        const tag = data.tag_name || `v${FALLBACK_VERSION}`;
        const version = tag.replace(/^v/i, "");
        const byName = new Map((data.assets || []).map((a) => [a.name, a]));

        const pick = (fallback) => {
          const match = byName.get(fallback.name);
          if (!match) return fallback;
          return {
            name: match.name,
            url: match.browser_download_url || fallback.url,
            sizeLabel: formatMB(match.size),
          };
        };

        setRelease({
          version,
          tag,
          htmlUrl: data.html_url || `${RELEASES_URL}/latest`,
          publishedAt: data.published_at || null,
          assets: {
            windowsSetup: pick(DEFAULT_ASSETS.windowsSetup),
            windowsPortable: pick(DEFAULT_ASSETS.windowsPortable),
            macosDmg: pick(DEFAULT_ASSETS.macosDmg),
          },
          loading: false,
        });
      } catch {
        if (!active) return;
        setRelease((prev) => ({ ...prev, loading: false }));
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return release;
}
