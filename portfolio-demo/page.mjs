// Puts the one page together (called by build.mjs). What a visitor's browser needs first stands first:
//   1. title, link preview, the start screen's style with its two small fonts, a line of script, the start screen itself:
//      about 40 KB on the wire, painted at once, complete and still (src/start/markup.mjs);
//   2. the start screen's script (early.js): the living picture, the choices, the statistics;
//   3. parcels of files (pictures and type of the looks, documents, photos), the portal's fonts and styles;
//   4. the portal's program as plain text in pieces, joined and run when it is all there (early.js › run).
// After every piece stands a tiny script with the share that has arrived so far, by compressed size: the thin line under
// the top of the start screen follows the real download, nothing else.
import { build as esbuild, transform } from "esbuild";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LOOKS } from "./src/start/looks.js";
import { startMarkup, lookRules, MARK } from "./src/start/markup.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url)), START = HERE + "src/start/";
const PIECE = 420_000;                     // how much of the program stands between two marks, in characters
const b64 = (f) => readFileSync(f).toString("base64");

// Inside a <script> only two things may not stand in the text as they are: the end tag and the start of a comment.
export const inScript = (s) => s.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "\\x3C!--");

const program = async (file, define = {}) => {
  const r = await esbuild({ entryPoints: [START + file], bundle: true, write: false, format: "iife", minify: true, target: ["chrome100", "safari15.4", "firefox100"], legalComments: "none", define, logLevel: "warning" });
  return r.outputFiles[0].text.trim();
};
// How long the tours are (src/tourChapters.js): counted, never typed.
async function minutes() {
  const r = await esbuild({ entryPoints: [HERE + "src/tourChapters.js"], bundle: true, write: false, format: "esm", platform: "node", loader: { ".js": "jsx" }, logLevel: "silent" });
  const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
  return { short: Math.max(1, Math.round(m.highlightMinutes?.() ?? 2)), full: Math.max(1, Math.round(m.totalMinutes())) };
}
// Where the program may be cut: after the end of a statement or a string, so that no word and no file in it is torn.
export function cut(code, size = PIECE) {
  const out = []; let at = 0;
  while (code.length - at > size * 1.5) {
    const a = code.indexOf(");", at + size), b = code.indexOf('",', at + size), p = Math.min(a < 0 ? Infinity : a, b < 0 ? Infinity : b);
    if (!Number.isFinite(p) || p + 2 >= code.length) break;
    out.push(code.slice(at, p + 2)); at = p + 2;
  }
  out.push(code.slice(at));
  return out;
}

/** parts = { seed, pages, key, notice, copyright, csp(html) , packs: [{path: uri}], styles: [css], program }; returns the page. */
export async function makePage(parts) {
  const scene = await program("sceneWorker.js");
  const early = await program("early.js", { __SCENE__: JSON.stringify(scene), __POSTHOG_KEY__: JSON.stringify(parts.key || "") });
  const boot = await program("boot.js", { __BOOT__: JSON.stringify(Object.fromEntries(Object.entries(LOOKS).map(([id, L]) => [id, [L.theme, L.mode, L.v.bg, (L.theme ? L.name : L.tag).toLowerCase()]]))) });
  const face = (family, file) => `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${b64(START + "fonts/" + file)}) format("woff2");font-weight:400 700;font-display:block}`;
  const css = (await transform(lookRules() + readFileSync(START + "start.css", "utf8"), { loader: "css", minify: true })).code.trim();
  const critical = face("Front Display", "front-display.woff2") + face("Front Sans", "front-sans.woff2") + css;
  const icon = "data:image/svg+xml," + encodeURIComponent(MARK.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace('viewBox="0 0 64 64"', 'viewBox="0 0 64 64"').replace(/currentColor/g, "#14395C").replace(/var\(--accent\)/g, "#E0A94A")).replace(/'/g, "%27");

  const pieces = [
    ...parts.packs.map((p) => `<script type="application/json" data-pack>${JSON.stringify(p)}</script><script>self.__FRONT__?.pack()</script>`),
    ...parts.styles.map((s) => `<style>${s}</style>`),
    `<div id="root"></div>`,
    ...cut(inScript(parts.program)).map((t) => `<script type="text/plain" data-p>${t}</script>`),
  ];
  const sizes = pieces.map((p) => gzipSync(p, { level: 5 }).length), all = sizes.reduce((a, b) => a + b, 0);
  let sum = 0;
  const rest = pieces.map((p, i) => { sum += sizes[i]; return p + (sizes[i] > 2000 && i < pieces.length - 1 ? `<script>self.__FRONT__?.part(${(sum / all).toFixed(3)})</script>` : ""); }).join("\n") + `\n<script>self.__FRONT__?.done()</script>`;

  const fill = { NOTICE: `<!-- ${parts.notice} -->`, COPYRIGHT: `<meta name="copyright" content="${parts.copyright}">`, ICON: icon, CRITICAL: critical, BOOT: inScript(boot),
    START: startMarkup({ seed: parts.seed, minutes: await minutes(), pages: parts.pages }), EARLY: inScript(early), REST: rest };
  let html = readFileSync(HERE + "index.html", "utf8").replace(/<!--([A-Z]+)-->/g, (m, k) => (k === "CSP" ? m : fill[k] ?? (() => { throw new Error(`index.html: nothing for ${k}`); })()));
  html = html.replace("<!--CSP-->", () => `<meta http-equiv="Content-Security-Policy" content="${parts.csp(html)}">`);
  const first = html.indexOf(fill.REST.slice(0, 60));
  return { html, first: { raw: first, gzip: gzipSync(html.slice(0, first)).length }, total: gzipSync(html).length };
}
