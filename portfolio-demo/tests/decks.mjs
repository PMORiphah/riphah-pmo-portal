// Pictures of every slide of the sample presentations, without building the whole demo.
//   tests/slot.sh node tests/decks.mjs [--deck review,skills] [--slide 1,2] [--size land,port] [--scale 1] [--out tests/out/decks] [--brand '{"name":"Acme","primary":"#1F8A70"}'] [--sheet] [--data gone|own|few|large]
// --data tries the decks on other data: the story project deleted (gone), a visitor's plain list of 12 projects (own), of 3 (few), of 260 (large).
// --sheet puts all slides of a deck on one picture. Prints errors and texts that leave the slide or run into each other.
import { chromium } from "./pw.mjs"; import { build } from "esbuild"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]?.startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const HERE = new URL("./", import.meta.url).pathname, ROOT = path.join(HERE, "../../"), out = arg("out", HERE + "out/decks"); fs.mkdirSync(out, { recursive: true });
const entry = `import { ALL } from "./decks/index.js"; import { deckData } from "./decks/data.js"; import { still, sheet, fontsReady, ready } from "./decks/player.js"; import { paletteOf, DEFAULTS } from "./src/demoBrand.js"; Object.assign(window, { ALL0: ALL, ready, deckData, still, sheet, fontsReady, paletteOf, DEFAULTS });`;
const js = (await build({ stdin: { contents: entry, resolveDir: path.join(HERE, "..") }, bundle: true, write: false, format: "iife", logLevel: "error", banner: { js: '"use strict";' } })).outputFiles[0].text;
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/") { r.writeHead(200, { "content-type": "text/html" }); return r.end(`<!doctype html><meta charset=utf-8><link rel=stylesheet href=/public/sim/fonts/fonts.css><style>body{margin:0;background:#888}</style><div id=x></div><script>${js.replace(/<\/script/g, "<\\/script")}</script>`); }
  const f = path.join(ROOT, u); if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { "content-type": /css$/.test(f) ? "text/css" : /json$/.test(f) ? "application/json" : "application/octet-stream" }); return r.end(fs.readFileSync(f)); } r.writeHead(404); r.end(); });
await new Promise((ok) => srv.listen(0, ok)); const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(); let bad = 0;
for (const size of String(arg("size", "land")).split(",")) {
  const port = size === "port", [vw, vh] = port ? [900, 1832] : [1600, 900], pg = await (await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: +arg("scale", port ? 0.5 : 0.8) })).newPage();
  pg.on("pageerror", (e) => { bad++; console.log("PAGE ERROR", String(e).slice(0, 300)); }); await pg.goto(base);
  const list = await pg.evaluate(async ([brandText, kind]) => {
    await fontsReady(document); const seed = await (await fetch("/portfolio-demo/data/seed.json")).json(), media = await (await fetch("/portfolio-demo/data/media.json")).json(), brand = { ...DEFAULTS, ...JSON.parse(brandText || "{}") };
    brand.colors = paletteOf(brand); brand.rate ||= brand.currency === "PKR" ? 1 : 100;
    const T = seed.tables;
    if (kind === "gone") { const p = T.projects.find((x) => /skills lab/i.test(x.name)); T.projects = T.projects.filter((x) => x !== p); for (const k of Object.keys(T)) if (T[k][0]?.project_id !== undefined) T[k] = T[k].filter((x) => x.project_id !== p.id); }
    if (kind === "own" || kind === "few" || kind === "large") { const n = { own: 12, few: 3, large: 260 }[kind], S = ["North yard", "Old town", "Harbour", "Airport road"], keepT = { user_profiles: T.user_profiles, settings: [] };
      const P = Array.from({ length: n }, (_, i) => ({ id: "own" + i, code: "P-" + (i + 1), name: ["Bridge repair and new railings", "Pump station", "Bus depot roof", "School extension, second building phase"][i % 4] + " " + (i + 1), campus: S[i % S.length], portfolio: "capex", workflow_stage: ["approved", "mt_review", "pdd_not_submitted", "approved"][i % 4], df_recommended_amount: 1e6 * (n - i + 2), su_requested_amount: 0, bac: i % 4 === 0 || i % 4 === 3 ? 9e5 * (n - i + 2) : 0, amount_released: 0, payments_made: 0, pct_complete: 0, start_date: null, end_date: i % 3 ? null : "2026-12-1" + (i % 9) }));
      for (const k of Object.keys(T)) T[k] = keepT[k] || []; T.projects = P; }
    window.DD = deckData(seed.tables, { brand, media, today: "2026-10-15", words: { site: "site", sites: "sites", Site: "Site", Sites: "Sites", manager: "project manager", managers: "project managers", office: "PMO" } });
    window.ALL = ALL0.map((d) => ready(d, DD)).filter((d) => d.slides.length > 3 && (!d.ok || d.ok(DD)));
    if (!kind) for (const d of ALL0) { const r = ALL.find((x) => x.id === d.id); if (r?.slides.length !== d.slides.length) throw new Error(`${d.id}: ${d.slides.filter((s) => !r?.slides.includes(s)).map((s) => s.name)} cannot be drawn`); }
    return ALL.map((d) => [d.id, d.slides.length]);
  }, [typeof arg("brand") === "string" ? arg("brand") : "", arg("data", "")]);
  const only = arg("deck") ? String(arg("deck")).split(",") : null, some = arg("slide") ? String(arg("slide")).split(",").map(Number) : null;
  for (const [id, n] of list) { if (only && !only.includes(id)) continue; const shots = [];
    for (let i = 0; i < n; i++) { if (some && !some.includes(i + 1)) continue;
      const faults = await pg.evaluate(async ([id, i, w, h]) => { const d = ALL.find((x) => x.id === id); document.getElementById("x").innerHTML = `<div style="width:${w}px;height:${h}px">${still(d, i, DD, sheet(w, h))}</div>`; await Promise.all([...document.querySelectorAll("image")].map((x) => new Promise((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.src = x.getAttribute("href"); }))); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        const t = [...document.querySelectorAll("#x svg text")].filter((e) => !e.closest("[transform]")).map((e) => ({ s: e.textContent.slice(0, 40), r: e.getBBox() })), out = [];
        for (const a of t) if (a.r.x < 20 || a.r.y < 10 || a.r.x + a.r.width > w - 12 || a.r.y + a.r.height > h - (w > h ? 40 : 100)) out.push("leaves the slide: " + a.s);
        for (let p = 0; p < t.length; p++) for (let q = p + 1; q < t.length; q++) { const A = t[p].r, B = t[q].r, ox = Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x), oy = Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y); if (ox > 4 && oy > Math.min(A.height, B.height) * 0.3) out.push(`overlap: "${t[p].s}" / "${t[q].s}"`); }
        return out; }, [id, i, vw, vh]);
      if (faults.length) { bad += faults.length; console.log(`${id} ${i + 1} ${size}:`, faults.slice(0, 6).join(" | ")); }
      const f = `${out}/${id}-${size}-${String(i + 1).padStart(2, "0")}.png`; await pg.screenshot({ path: f }); shots.push(f); }
    if (arg("sheet") && shots.length > 1) { const cols = port ? 5 : 3, W = port ? 360 : 720, html = `<body style="margin:0;background:#666;display:grid;grid-template-columns:repeat(${cols},${W}px);gap:10px;padding:10px;width:max-content">${shots.map((s) => `<img style="width:${W}px;display:block" src="data:image/png;base64,${fs.readFileSync(s).toString("base64")}">`).join("")}</body>`; const p2 = await (await b.newContext({ viewport: { width: cols * (W + 10) + 10, height: 800 } })).newPage(); await p2.setContent(html); await p2.waitForTimeout(300); await p2.screenshot({ path: `${out}/${id}-${size}-all.png`, fullPage: true }); await p2.close(); }
    console.log(`${id} ${size}: ${shots.length} slides`); }
}
await b.close(); srv.close(); console.log(bad ? `${bad} faults` : "no faults"); process.exit(bad ? 1 : 0);
