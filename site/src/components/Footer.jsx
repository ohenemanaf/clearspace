import { Github } from "lucide-react";
import { ISSUES_URL, RELEASES_URL, REPO_URL } from "../data/releases";
import { BrandMark } from "./Navbar";

export default function Footer({ release }) {
  return (
    <footer className="relative border-t py-11" style={{ borderColor: "var(--border)" }}>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background: "linear-gradient(90deg, transparent, var(--border-specular), transparent)",
        }}
        aria-hidden="true"
      />
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-5 sm:flex-row sm:px-8">
        <div className="flex items-center gap-3">
          <BrandMark size={26} />
          <div className="text-[13px]">
            <span className="font-extrabold tracking-tight">ClearSpace</span>{" "}
            <span className="font-mono-code text-[11.5px]" style={{ color: "var(--text-3)" }}>
              · {release.tag}
            </span>{" "}
            <span style={{ color: "var(--text-3)" }}>· Local-first storage assistant</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] font-semibold" style={{ color: "var(--text-2)" }}>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--text)]">
            <Github size={14} /> GitHub
          </a>
          <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-[var(--text)]">
            Releases
          </a>
          <a href={ISSUES_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-[var(--text)]">
            Report an Issue
          </a>
          <a href="#top" className="transition-colors hover:text-[var(--text)]">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
