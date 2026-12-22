import fs from "fs";
import path from "path";
import type { ICheckItem } from "../models/Submission";

/*
 * Automated build check, run on every uploaded game ZIP (similar to Playgama's
 * automatic build check). It only inspects files; nothing in the build is run.
 * The in-browser QA tool covers runtime behaviour.
 */

const MAX_BUILD_BYTES = 300 * 1024 * 1024;
const LARGE_BUILD_BYTES = 100 * 1024 * 1024;
const LARGE_FILE_BYTES = 50 * 1024 * 1024;
const MAX_SCAN_FILE_BYTES = 20 * 1024 * 1024;
const MAX_SCAN_TOTAL_BYTES = 120 * 1024 * 1024;

const EXECUTABLE_EXT = new Set([".exe", ".dll", ".bat", ".cmd", ".msi", ".apk", ".jar", ".scr", ".com", ".vbs", ".ps1", ".app", ".dmg"]);
const SERVER_EXT = new Set([".php", ".py", ".rb", ".asp", ".aspx", ".jsp", ".sh", ".cgi", ".pl"]);
const TEXT_SCAN_EXT = new Set([".html", ".htm", ".js", ".mjs", ".css"]);

// Hosts of game SDKs that portals expect a game to load from their CDN
const KNOWN_SDK_HOSTS = [
  "bridge.playgama.com", "playgama.com", "sdk.crazygames.com", "html5.api.gamedistribution.com",
  "game-cdn.poki.com", "yandex.ru", "sdk.games.s3.yandex.net", "connect.facebook.net",
];

const THIRD_PARTY_TRACKERS: { pattern: RegExp; name: string }[] = [
  { pattern: /googletagmanager\.com/i, name: "Google Tag Manager" },
  { pattern: /google-analytics\.com|gtag\(\s*['"]config/i, name: "Google Analytics" },
  { pattern: /pagead2\.googlesyndication\.com|adsbygoogle/i, name: "Google AdSense" },
  { pattern: /doubleclick\.net/i, name: "DoubleClick" },
  { pattern: /imasdk\.googleapis\.com/i, name: "Google IMA ads" },
  { pattern: /connect\.facebook\.net\/[^"']*fbevents/i, name: "Facebook Pixel" },
  { pattern: /api\.gameanalytics\.com|GameAnalytics\.(initialize|configureBuild)/, name: "GameAnalytics" },
];

const MALICIOUS: { pattern: RegExp; name: string }[] = [
  { pattern: /coinhive|coin-hive/i, name: "Coinhive miner" },
  { pattern: /cryptonight/i, name: "CryptoNight miner" },
  { pattern: /coinimp|webminepool|minero\.cc|crypto-loot|cryptoloot/i, name: "browser crypto miner" },
];

const ENGINE_SIGNATURES: { test: (files: string[], text: string) => boolean; name: string }[] = [
  { name: "Unity WebGL", test: (f, t) => f.some((x) => /\.loader\.js$|UnityLoader\.js$/i.test(x)) || /createUnityInstance/.test(t) },
  { name: "Godot", test: (f) => f.some((x) => x.endsWith(".pck")) },
  { name: "Construct 3", test: (f) => f.some((x) => /c3runtime\.js$|c3main\.js$/i.test(x)) },
  { name: "GameMaker", test: (f, t) => f.some((x) => /(^|\/)html5game\//i.test(x)) || /gml_Script_/.test(t) },
  { name: "Cocos Creator", test: (f) => f.some((x) => /cocos2d-js|cc\.js$|cocos-js/i.test(x)) },
  { name: "Defold", test: (f) => f.some((x) => /dmloader\.js$/i.test(x)) },
  { name: "Phaser", test: (_f, t) => /Phaser\.(Game|AUTO|CANVAS)/.test(t) },
  { name: "PixiJS", test: (_f, t) => /PIXI\.|pixi\.js|@pixi\//i.test(t) },
  { name: "Three.js", test: (_f, t) => /THREE\.WebGLRenderer|three\.module/i.test(t) },
  { name: "Babylon.js", test: (_f, t) => /BABYLON\.Engine/.test(t) },
];

async function walk(dir: string, base = dir, out: { rel: string; size: number }[] = []) {
  for (const entry of await fs.promises.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, base, out);
    else if (entry.isFile()) {
      const { size } = await fs.promises.stat(full);
      out.push({ rel: path.relative(base, full).split(path.sep).join("/"), size });
    }
  }
  return out;
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const listSome = (items: string[], n = 4) =>
  items.slice(0, n).join(", ") + (items.length > n ? ` and ${items.length - n} more` : "");

interface HtmlRef { tag: string; attr: string; value: string; file: string }

// Very small HTML reference extractor: good enough for src/href attributes in game shells.
function extractRefs(html: string, file: string): HtmlRef[] {
  const refs: HtmlRef[] = [];
  const tagRe = /<(script|link|img|source|audio|video|iframe)\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html))) {
    const tag = m[1].toLowerCase();
    const attrRe = /\b(src|href)\s*=\s*["']([^"']+)["']/gi;
    let a: RegExpExecArray | null;
    while ((a = attrRe.exec(m[0]))) {
      if (tag === "link" && /rel\s*=\s*["'](preconnect|dns-prefetch|canonical|alternate)["']/i.test(m[0])) continue;
      refs.push({ tag: tag === "link" && /stylesheet/i.test(m[0]) ? "stylesheet" : tag, attr: a[1], value: a[2].trim(), file });
    }
  }
  return refs;
}

export interface BuildCheckResult {
  checks: ICheckItem[];
  checkStatus: "pass" | "warn" | "fail";
  sizeBytes: number;
  fileCount: number;
}

export async function runBuildChecks(buildDir: string, entry: string): Promise<BuildCheckResult> {
  const files = await walk(buildDir);
  const checks: ICheckItem[] = [];
  const add = (id: string, label: string, status: ICheckItem["status"], message: string) =>
    checks.push({ id, label, status, message });

  const totalSize = files.reduce((s, f) => s + f.size, 0);
  const rels = files.map((f) => f.rel);
  const entryDir = path.posix.dirname(entry) === "." ? "" : path.posix.dirname(entry) + "/";

  // 1. index.html location
  add(
    "index_root",
    "index.html at the ZIP root",
    entryDir ? "warn" : "pass",
    entryDir
      ? `index.html is inside "${entryDir}". It works on Mazaa Games, but most portals (including Playgama) require it at the ZIP root.`
      : "index.html found at the root of the archive."
  );

  // 2. Build size
  add(
    "size",
    "Build size (max 300 MB)",
    totalSize > MAX_BUILD_BYTES ? "fail" : totalSize > LARGE_BUILD_BYTES ? "warn" : "pass",
    totalSize > MAX_BUILD_BYTES
      ? `Build is ${mb(totalSize)}; the limit is 300 MB.`
      : totalSize > LARGE_BUILD_BYTES
        ? `Build is ${mb(totalSize)}. Large builds load slowly on mobile; consider compressing assets.`
        : `Build is ${mb(totalSize)} across ${files.length} files.`
  );

  const bigFiles = files.filter((f) => f.size > LARGE_FILE_BYTES).map((f) => `${f.rel} (${mb(f.size)})`);
  if (bigFiles.length) add("large_files", "Large individual files", "warn", `Files over 50 MB: ${listSome(bigFiles)}.`);

  // 3. File names
  const badNames = rels.filter((r) => /[^\x21-\x7E]/.test(r));
  add(
    "file_names",
    "Latin-only file names without spaces",
    badNames.length ? "warn" : "pass",
    badNames.length
      ? `Some paths contain spaces or non-Latin characters, which break on some hosts: ${listSome(badNames)}.`
      : "All file and folder names are safe."
  );

  // 4. Executables / server-side files
  const executables = rels.filter((r) => EXECUTABLE_EXT.has(path.posix.extname(r).toLowerCase()));
  const serverFiles = rels.filter((r) => SERVER_EXT.has(path.posix.extname(r).toLowerCase()));
  add(
    "executables",
    "No executables or server-side code",
    executables.length ? "fail" : serverFiles.length ? "warn" : "pass",
    executables.length
      ? `Executable files are not allowed: ${listSome(executables)}.`
      : serverFiles.length
        ? `Server-side files will not run here and should be removed: ${listSome(serverFiles)}.`
        : "Only web files found."
  );

  // 5. Debug / junk files
  const junk = rels.filter((r) => /\.map$|(^|\/)(node_modules|\.git|\.vscode|\.idea)\/|\.DS_Store$|Thumbs\.db$/i.test(r));
  if (junk.length) add("debug_files", "No development files", "warn", `Remove development files before publishing: ${listSome(junk)}.`);

  // Read text files once for the content scans below
  let scanned = 0;
  let allText = "";
  const htmlFiles: { rel: string; text: string }[] = [];
  const cssFiles: { rel: string; text: string }[] = [];
  for (const f of files) {
    const ext = path.posix.extname(f.rel).toLowerCase();
    if (!TEXT_SCAN_EXT.has(ext) || f.size > MAX_SCAN_FILE_BYTES || scanned + f.size > MAX_SCAN_TOTAL_BYTES) continue;
    const text = await fs.promises.readFile(path.join(buildDir, f.rel), "utf8");
    scanned += f.size;
    allText += "\n" + text;
    if (ext === ".html" || ext === ".htm") htmlFiles.push({ rel: f.rel, text });
    if (ext === ".css") cssFiles.push({ rel: f.rel, text });
  }

  const entryHtml = htmlFiles.find((h) => h.rel === entry)?.text ?? "";

  // 6. Broken / absolute / external references from HTML
  const refs = htmlFiles.flatMap((h) => extractRefs(h.text, h.rel));
  const fileSet = new Set(rels.map((r) => r.toLowerCase()));
  const absolute: string[] = [];
  const missingCritical: string[] = [];
  const missingOther: string[] = [];
  const externalHosts = new Set<string>();
  const sdkHosts = new Set<string>();

  for (const ref of refs) {
    const v = ref.value;
    if (/^(data:|blob:|#|mailto:|javascript:|about:)/i.test(v)) continue;
    if (/^(https?:)?\/\//i.test(v)) {
      try {
        const host = new URL(v.startsWith("//") ? `https:${v}` : v).host;
        if (KNOWN_SDK_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) sdkHosts.add(host);
        else if (ref.tag !== "a") externalHosts.add(host);
      } catch { /* malformed URL, ignore */ }
      continue;
    }
    if (v.startsWith("/")) { absolute.push(`${v} (in ${ref.file})`); continue; }
    const clean = decodeURIComponent(v.split(/[?#]/)[0]);
    const baseDir = path.posix.dirname(ref.file);
    const resolved = path.posix.normalize(path.posix.join(baseDir === "." ? "" : baseDir, clean));
    if (!fileSet.has(resolved.toLowerCase())) {
      (ref.tag === "script" || ref.tag === "stylesheet" ? missingCritical : missingOther).push(`${v} (in ${ref.file})`);
    }
  }
  for (const css of cssFiles) {
    for (const m of css.text.matchAll(/url\(\s*["']?(\/[^"')\s][^"')]*)["']?\s*\)/g)) {
      if (!m[1].startsWith("//")) absolute.push(`${m[1]} (in ${css.rel})`);
    }
  }

  add(
    "absolute_paths",
    "Relative asset paths",
    absolute.length ? "fail" : "pass",
    absolute.length
      ? `Root-relative paths will 404 because games are served from a subfolder. Use "./" paths (e.g. Vite base: "./"): ${listSome(absolute)}.`
      : "All local assets use relative paths."
  );
  add(
    "missing_files",
    "Referenced files exist",
    missingCritical.length ? "fail" : missingOther.length ? "warn" : "pass",
    missingCritical.length
      ? `Scripts or stylesheets referenced in HTML are missing from the ZIP: ${listSome(missingCritical)}.`
      : missingOther.length
        ? `Some referenced files are missing from the ZIP: ${listSome(missingOther)}.`
        : "Every file referenced in HTML is present."
  );
  add(
    "external_resources",
    "No external resources",
    externalHosts.size ? "warn" : "pass",
    externalHosts.size
      ? `The game loads files from other servers (${listSome([...externalHosts])}). Bundle them into the ZIP so the game keeps working if those servers go down.`
      : sdkHosts.size
        ? `Only known game SDKs are loaded externally (${[...sdkHosts].join(", ")}).`
        : "Everything is bundled in the ZIP."
  );

  // 7. Third-party trackers / ad networks, and malicious code
  const trackers = THIRD_PARTY_TRACKERS.filter((t) => t.pattern.test(allText)).map((t) => t.name);
  add(
    "third_party",
    "No third-party ads or analytics",
    trackers.length ? "warn" : "pass",
    trackers.length
      ? `Found ${trackers.join(", ")}. Third-party ads and trackers are not allowed; the moderator will review this.`
      : "No third-party ad networks or trackers detected."
  );
  const malicious = MALICIOUS.filter((t) => t.pattern.test(allText)).map((t) => t.name);
  add(
    "malicious",
    "No malicious code",
    malicious.length ? "fail" : "pass",
    malicious.length ? `Detected ${malicious.join(", ")}.` : "No known crypto miners or malicious scripts detected."
  );

  // 8. Mobile viewport
  add(
    "viewport",
    "Mobile viewport meta tag",
    /<meta[^>]+name\s*=\s*["']viewport["']/i.test(entryHtml) ? "pass" : "warn",
    /<meta[^>]+name\s*=\s*["']viewport["']/i.test(entryHtml)
      ? "index.html sets a viewport, so it scales correctly on phones."
      : 'index.html has no <meta name="viewport">; the game may render tiny or zoomed on mobile.'
  );

  // 9. Playgama Bridge integration
  const usesBridge = /bridge\.playgama\.com|playgama-bridge/i.test(allText);
  if (usesBridge) {
    const hasConfig = fileSet.has(`${entryDir}playgama-bridge-config.json`.toLowerCase());
    add(
      "playgama_bridge",
      "Playgama Bridge config",
      hasConfig ? "pass" : "warn",
      hasConfig
        ? "Playgama Bridge SDK detected with playgama-bridge-config.json next to index.html."
        : "Playgama Bridge SDK detected but playgama-bridge-config.json is missing next to index.html. Bridge needs it to initialise correctly."
    );
  }

  // 10. Compressed builds
  const brotli = rels.filter((r) => r.toLowerCase().endsWith(".br"));
  if (brotli.length) {
    add("brotli", "Brotli-compressed files", "info", `Found ${brotli.length} .br file(s). Browsers only decode Brotli over HTTPS, so test on the live HTTPS site.`);
  }

  // 11. Engine detection (informational)
  const engines = ENGINE_SIGNATURES.filter((e) => e.test(rels, allText)).map((e) => e.name);
  add("engine", "Detected engine", "info", engines.length ? engines.join(", ") : "Could not detect the engine (plain HTML5/JS assumed).");

  const checkStatus = checks.some((c) => c.status === "fail") ? "fail" : checks.some((c) => c.status === "warn") ? "warn" : "pass";
  return { checks, checkStatus, sizeBytes: totalSize, fileCount: files.length };
}
