// Tarayıcı demosunu derler:  node demo/derle.mjs  → dist/
// Kökte tanıtım çerçevesi (index.html, demo.css), /uygulama altında uygulamanın kendisi durur.
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DEMO = dirname(fileURLToPath(import.meta.url));
const KOK = dirname(DEMO);
const YAYIN = join(KOK, "dist");

rmSync(YAYIN, { recursive: true, force: true });
execFileSync(process.execPath, [join(KOK, "node_modules/expo/bin/cli"), "export", "-p", "web", "--output-dir", "dist/uygulama"], {
  cwd: KOK,
  stdio: "inherit",
  env: { ...process.env, EXPO_PUBLIC_DEMO: "1", EXPO_NO_TELEMETRY: "1", CI: "1" }
});
for (const dosya of ["index.html", "demo.css"]) cpSync(join(DEMO, dosya), join(YAYIN, dosya));

// Expo'nun şablonu İngilizce; telefonda görünmeyen kaydırma çubuğu da çerçevede görünmesin.
const sayfa = join(YAYIN, "uygulama", "index.html");
const html = readFileSync(sayfa, "utf8")
  .replace('<html lang="en">', '<html lang="tr">')
  .replace("</head>", '<meta name="robots" content="noindex"><style>*{scrollbar-width:none}</style></head>');
if (!html.includes('lang="tr"') || !html.includes("scrollbar-width")) throw new Error("Expo şablonu değişmiş; derle.mjs güncellenmeli.");
writeFileSync(sayfa, html);
console.log("Hazır: dist");
