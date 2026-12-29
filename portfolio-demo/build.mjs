// Portfolio demo build: node portfolio-demo/build.mjs
//   1. regenerates the fictional data (data/gen.mjs) if it is missing,
//   2. packs the generated documents and photos (data/assets) into data/media.json, after scanning
//      the text inside every PDF and spreadsheet,
//   3. bundles the demo with Vite (vite.config.mjs: white-label rewrite, minified, no source maps),
//   4. puts everything into ONE file, dist/index.html (page.mjs: the start screen first, then the rest),
//   5. runs the privacy scan on that file; any match deletes the output and fails the build.
import { build } from "vite";
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, copyFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { unusedRules, DEMO_LOGO, DEMO_CREST, OWNER, OWNER_URL } from "./brand.mjs";
import { createHash } from "node:crypto";
import { scanText } from "./scan/scan.mjs";
import { makePage } from "./page.mjs";
import { POSTHOG_KEY } from "./vite.config.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const RAW = HERE + "dist-raw/", OUT = process.env.DEMO_OUT ? process.env.DEMO_OUT.replace(/\/?$/, "/") : HERE + "dist/";   // DEMO_OUT: tests build a copy elsewhere
const PAGES = 23;                          // pages the PMO admin can open (tests/entry.mjs counts them)

if (!existsSync(HERE + "data/seed.json")) execFileSync("node", ["gen.mjs"], { cwd: HERE + "data", stdio: "inherit" });

// The generated files the pages open (Documents, Site Visit, Gallery). Their text is scanned here,
// because inside the page they are base64 and the scan of index.html cannot read them.
const sha = (b64) => createHash("sha256").update(b64).digest("hex").slice(0, 16);
const deny = JSON.parse(readFileSync(HERE + "scan/denylist.json", "utf8"));
const manifest = JSON.parse(readFileSync(HERE + "data/assets-manifest.json", "utf8"));
const media = {}, photoHashes = [];
let mediaBad = 0;
for (const a of manifest) {
  const file = HERE + "data/assets/" + a.file_path;
  if (!existsSync(file)) throw new Error(`missing generated file ${a.file_path}: run node data/assets.mjs`);
  const buf = readFileSync(file), b64 = buf.toString("base64");
  let text = a.file_name + "\n";
  if (a.mime_type === "application/pdf") text += execFileSync("pdftotext", ["-q", file, "-"], { encoding: "utf8" });
  else if (/spreadsheet/.test(a.mime_type)) text += execFileSync("unzip", ["-p", file, "xl/sharedStrings.xml", "xl/worksheets/*.xml"], { encoding: "utf8" }).replace(/<[^>]+>/g, " ");
  else if (/^image\//.test(a.mime_type)) photoHashes.push(sha(b64));
  else throw new Error(`unexpected file type ${a.mime_type}`);
  const hits = scanText(text, deny);
  if (hits.length) { mediaBad += hits.length; console.error(`  ${a.file_name}: ${hits.map(h => h.rule).join(", ")}`); }
  media[`${a.bucket || "project-attachments"}/${a.file_path}`] = `data:${a.mime_type};base64,${b64}`;
}
if (mediaBad) { console.error(`PRIVACY SCAN FAILED in the generated files (${mediaBad} matches)`); process.exit(1); }
writeFileSync(HERE + "data/media.json", JSON.stringify(media));
console.log(`media: ${manifest.length} files, ${(Object.values(media).join("").length / 1048576).toFixed(2)} MB as text`);

await build({ configFile: HERE + "vite.config.mjs", logLevel: "warn" });
const files = readdirSync(RAW + "assets");
const js = files.filter(f => f.endsWith(".js")), css = files.filter(f => f.endsWith(".css"));
if (js.length !== 1) throw new Error(`expected one script, got ${js.length}: ${js.join(", ")}`);
if (files.length !== js.length + css.length) throw new Error(`a file was left outside the page: ${files.join(", ")}`);

// The files of the six looks: their pictures (taken from this demo, tests/looks.mjs) and headline type first, because the
// start screen shows them, then their other fonts and drawn art. src/demoLooks.js hands them to the portal by name.
const uriOf = (f) => `data:${f.endsWith(".woff2") ? "font/woff2" : "image/webp"};base64,${readFileSync(f).toString("base64")}`;
const from = (dir, name, re) => (existsSync(dir) ? readdirSync(dir).filter((f) => re.test(f)).sort().map((f) => [name + f, uriOf(dir + f)]) : []);
const THEMES = HERE + "../public/themes/";
const heads = /^(signal-geist|meridian-schibsted|nero-bodoni|hashiya-markazi)\.woff2$/;
const packs = [
  from(HERE + "looks/", "themes/looks/", /\.webp$/),
  from(THEMES + "fonts/v2/", "themes/fonts/v2/", heads),
  [...from(THEMES + "fonts/v2/", "themes/fonts/v2/", /\.woff2$/).filter(([k]) => !heads.test(k.split("/").pop())), ...from(THEMES + "art/", "themes/art/", /\.webp$/)],
  // documents and photos, in parcels of about half a megabyte
  ...Object.entries(media).reduce((a, e) => { const l = a[a.length - 1]; if (!l.n || l.n > 600_000) a.push(Object.assign([e], { n: e[1].length })); else { l.push(e); l.n += e[1].length; } return a; }, [Object.assign([], { n: 0 })]).filter((l) => l.length),
].map((l) => Object.fromEntries(l));

// Fonts (SIL Open Font License, self-hosted copies) go into the page once.
const fontCss = readFileSync(HERE + "src/fonts.css", "utf8").replace(/url\(\.\/fonts\/\.?\/?([a-z0-9-]+\.woff2)\)/g,
  (_, f) => `url(data:font/woff2;base64,${readFileSync(HERE + "src/fonts/" + f).toString("base64")})`);
const RESET = "*{margin:0;padding:0;box-sizing:border-box}body{font-family:Inter,sans-serif}";   // as in the portal's own page

// Copyright notice and terms in the file itself (agreed protection layer 6).
const NOTICE = `© 2026 ${OWNER}. All rights reserved. Interactive demo shown to prospective clients for evaluation only. ` +
  "Copying, redistributing, decompiling, reverse-engineering, scraping, reselling or reusing its code, design or content, in whole or in part, " +
  `needs the author's written permission (${OWNER_URL}). All organisations, people, projects and figures are fictional.`;
// Content-Security-Policy in the file itself: even a copied or modified page may talk to nothing but
// the analytics address (when a key is built in), and load nothing from outside.
const csp = (html) => ["default-src 'none'", "script-src 'unsafe-inline'", "style-src 'unsafe-inline'", "img-src 'self' data: blob:", "font-src data:",
  "media-src data: blob:", `connect-src 'self' data: blob:${/phc_[A-Za-z0-9]{20,}/.test(html) ? " https://eu.i.posthog.com" : ""}`, "frame-src blob:", "object-src blob:",
  "worker-src blob:", "manifest-src 'none'", "base-uri 'none'", "form-action 'none'"].join("; ");

const page = await makePage({ seed: JSON.parse(readFileSync(HERE + "data/seed.json", "utf8")), pages: PAGES, key: POSTHOG_KEY, notice: NOTICE, copyright: `© 2026 ${OWNER}. All rights reserved.`, csp, packs,
  styles: [fontCss, RESET, ...css.map((f) => readFileSync(RAW + "assets/" + f, "utf8"))], program: readFileSync(RAW + "assets/" + js[0], "utf8") });
const html = page.html;
if (!html.includes(NOTICE)) throw new Error("copyright notice missing");
if (/(src|href)="\.?\/?assets\//.test(html)) throw new Error("a file was left outside index.html");

mkdirSync(OUT, { recursive: true });
writeFileSync(OUT + "index.html", html);
// The picture link previews show (LinkedIn, WhatsApp, Slack, Upwork messages): a file of its own next to the page.
if (existsSync(HERE + "cover.jpg")) copyFileSync(HERE + "cover.jpg", OUT + "cover.jpg");
// Vercel settings next to the page, so the dist folder can be uploaded as it is: no framing by other
// sites (also enforced in the page), no MIME sniffing, no camera / microphone / location.
writeFileSync(OUT + "vercel.json", JSON.stringify({ cleanUrls: true, headers: [{ source: "/(.*)", headers: [
  { key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }, { key: "X-Robots-Tag", value: "noindex" },
] }] }, null, 2) + "\n");
rmSync(RAW, { recursive: true, force: true });
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`${OUT.replace(HERE, "")}index.html  ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB (${kb(page.total)} compressed; the start screen stands after the first ${kb(page.first.gzip)})`);
const idle = unusedRules();
if (idle.length) console.log(`brand rules that matched nothing: ${idle.join(", ")}`);

// The only images allowed in the file: the demo's own generated marks and the generated placeholder photos. The scan fails on any other embedded image, such as a real logo or photo.
// (and the drawn art of the looks: public/themes/art, rendered 3D scenes, and the demo's own pictures of its looks)
const lookArt = [HERE + "../public/themes/art/", HERE + "looks/"].flatMap((d) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".webp")).map((f) => sha(readFileSync(d + f).toString("base64"))) : []));
const approved = [...[DEMO_LOGO, DEMO_CREST].map(u => sha(u.split(",")[1])), ...photoHashes, ...lookArt];
writeFileSync(HERE + "scan/.approved-images.json", JSON.stringify(approved));
// The scan reads the page twice: as it is, and with the program's pieces joined, so that no name can hide in a cut.
const temp = mkdtempSync(join(tmpdir(), "demo-scan-"));
writeFileSync(join(temp, "joined.html"), html.replace(/<\/script>(?:<script>self\.__FRONT__\?\.part\([\d.]+\)<\/script>)?\n<script type="text\/plain" data-p>/g, ""));
try {
  execFileSync("node", [HERE + "scan/scan.mjs", OUT + "index.html", join(temp, "joined.html")], { stdio: "inherit", env: { ...process.env, DEMO_APPROVED_IMAGES: HERE + "scan/.approved-images.json" } });
} catch {
  if (process.env.DEMO_KEEP_FAILED) writeFileSync(process.env.DEMO_KEEP_FAILED, html);   // private inspection copy (outside the repo)
  rmSync(OUT + "index.html", { force: true });
  console.error("PRIVACY SCAN FAILED: dist/index.html was deleted. Fix the matches above and build again.");
  process.exitCode = 1;
} finally { rmSync(temp, { recursive: true, force: true }); }
