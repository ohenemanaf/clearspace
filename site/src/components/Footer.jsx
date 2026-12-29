import { Github } from "lucide-react";
import { ISSUES_URL, RELEASES_URL, REPO_URL } from "../data/releases";
import { BrandMark } from "./Navbar";

export default function Footer({ release }) {
  return (
    <footer className="border-t py-10" style={{ borderColor: "var(--border)" }}>
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 sm:flex-row sm:px-8">
        <div className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <div className="text-[13px]">
            <span className="font-extrabold">ClearSpace</span>{" "}
            <span style={{ color: "var(--text-3)" }}>· {release.tag} · Local-first storage assistant</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 text-[13px] font-medium" style={{ color: "var(--text-2)" }}>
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
