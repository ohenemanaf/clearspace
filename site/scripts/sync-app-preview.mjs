import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(siteDir, "..");
const srcAssets = path.join(repoRoot, "clearspace", "webui", "assets");
const outDir = path.join(siteDir, "public", "app-preview");
const outFonts = path.join(outDir, "fonts");

fs.mkdirSync(outFonts, { recursive: true });

// Copy unmodified real ClearSpace desktop UI assets
fs.copyFileSync(path.join(srcAssets, "styles.css"), path.join(outDir, "styles.css"));
fs.copyFileSync(path.join(srcAssets, "app.js"), path.join(outDir, "app.js"));
fs.copyFileSync(path.join(srcAssets, "fonts", "Manrope.ttf"), path.join(outFonts, "Manrope.ttf"));

// Copy in-browser pywebview API bridge
fs.copyFileSync(path.join(__dirname, "web-bridge.js"), path.join(outDir, "web-bridge.js"));

// Inject bridge synchronously before app.js without altering the desktop source file
const rawHtml = fs.readFileSync(path.join(srcAssets, "index.html"), "utf8");
const targetTag = '<script src="app.js"></script>';
if (!rawHtml.includes(targetTag)) {
  throw new Error(`Expected ${targetTag} in clearspace/webui/assets/index.html`);
}

const previewStyle = `<style>
  /* Subtle polish so the embedded real desktop UI feels crisp inside the landing page frame */
  html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; }
</style>`;

const patchedHtml = rawHtml
  .replace("</head>", `${previewStyle}\n</head>`)
  .replace(targetTag, '<script src="web-bridge.js"></script>\n  <script src="app.js"></script>');

fs.writeFileSync(path.join(outDir, "index.html"), patchedHtml, "utf8");

console.log("[sync-app-preview] Synced real ClearSpace desktop UI to site/public/app-preview/");
