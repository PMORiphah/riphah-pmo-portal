// Every page at many window widths: texts that are cut, things that stand outside the window, pages that scroll sideways.
//   node tests/widths.mjs <index.html> [--role pmo] [--look dark] [--widths 1024,1280,1440] [--pages cmd,proj] [--out file.json] [--strict]
// Prints one line per page and width; --strict makes sideways scrolling and cut headings a fault (exit code 1).
import { chromium } from "./pw.mjs"; import path from "node:path"; import fs from "node:fs";
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf("--" + k); return i < 0 ? d : A[i + 1]; };
const file = A[0], role = arg("role", "pmo"), look = arg("look", "dark"), widths = arg("widths", "1024,1120,1200,1280,1366,1440,1536,1680,1920").split(",").map(Number), only = arg("pages", "").split(",").filter(Boolean);
const PROJECT = arg("project", "ET.272010-05"), strict = A.includes("--strict");
const b = await chromium.launch({ args: ["--font-render-hinting=none"] }), found = [];
const measure = () => {
  const root = document.getElementById("root"), W = innerWidth, out = { cut: [], side: [], outside: [] };
  const path = (e) => { const p = []; for (let a = e; a && a !== root && p.length < 4; a = a.parentElement) p.push(a.dataset?.tour ? `[tour=${a.dataset.tour}]` : a.getAttribute?.("role") ? `${a.tagName.toLowerCase()}[${a.getAttribute("role")}]` : a.tagName.toLowerCase()); return p.join("<"); };
  const seen = new Set(), g = document.createRange(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue.trim(), e = n.parentElement; if (!t || !e || e.closest("option,select,style,script,[aria-hidden='true'],.sr-only")) continue;
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
    g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    let why = "";
    for (let a = e, k = 0; a && a !== root && k < 7 && !why; a = a.parentElement, k++) {
      const c = getComputedStyle(a); if (/auto|scroll/.test(c.overflowX)) break;
      if (c.overflowX === "hidden" || c.overflowX === "clip") {
        const q = a.getBoundingClientRect(); if (q.width < 2) { why = "-"; break; }
        if (r.right > q.right + 1.5 && r.left < q.right) why = c.textOverflow === "ellipsis" ? "dots" : "cut";
        else if (r.bottom > q.bottom + 3 && r.top < q.bottom) why = c.webkitLineClamp !== "none" ? "lines" : "";
      }
    }
    if (why && why !== "-") { const k = why + t; if (!seen.has(k)) { seen.add(k); out.cut.push([why, t.slice(0, 70), path(e)]); } }
    if (r.right > W + 1 && r.left < W && !why) { let s = false; for (let a = e; a && a !== root; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) { s = true; break; } if (!s) out.outside.push([t.slice(0, 50), path(e)]); }
  }
  if (document.documentElement.scrollWidth > W + 1) out.side.push(`page +${document.documentElement.scrollWidth - W}`);
  for (const e of root.querySelectorAll("*")) { const c = getComputedStyle(e); if (/auto|scroll/.test(c.overflowX) && e.clientWidth > 40 && e.scrollWidth > e.clientWidth + 1) out.side.push(`+${e.scrollWidth - e.clientWidth} of ${e.clientWidth} ${path(e)}`); }
  return out;
};
let bad = 0;
const c = await b.newContext({ viewport: { width: widths[0], height: 860 }, ...(widths[0] < 700 ? { isMobile: true, hasTouch: true } : {}) }); await c.route(/^https?:/, (r) => r.abort());
const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
await p.goto(`file://${path.resolve(file)}?role=${role}&look=${look}&src=claude-test`); await p.waitForFunction(() => window.__DEMO__?.nav && document.documentElement.dataset.front === "in", null, { timeout: 90000 }); await p.waitForTimeout(2500);
await p.addStyleTag({ content: "[data-demo-notice]{display:none!important}" });
const pages = await p.evaluate(() => [...document.querySelectorAll("[data-nav]")].map((e) => e.dataset.nav)), list = (pages.length ? pages : ["cmd", "proj", "camp", "perf", "risks", "cashflow", "schedule", "past", "allprojects", "inventory", "benefits", "reports", "upd", "photowall", "team"]).filter((x) => !only.length || only.includes(x));
const say = async (name) => { for (const w of widths) { await p.setViewportSize({ width: w, height: w < 700 ? 844 : 860 }); await p.waitForTimeout(420); const o = await p.evaluate(measure);
  found.push({ page: name, w, ...o }); const hard = o.side.filter((s) => s.startsWith("page")).length + o.outside.length + o.cut.filter((x) => x[0] === "cut").length; if (strict && hard) bad++;
  console.log(`${name.padEnd(22)} ${String(w).padStart(4)}  cut ${String(o.cut.filter((x) => x[0] === "cut").length).padStart(3)}  dots ${String(o.cut.filter((x) => x[0] === "dots").length).padStart(3)}  lines ${String(o.cut.filter((x) => x[0] === "lines").length).padStart(3)}  outside ${o.outside.length}  sideways ${o.side.length ? o.side.slice(0, 2).join(" · ") : "no"}`); } };
for (const id of list) { await p.evaluate((id) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(id); }, id); await p.waitForTimeout(1500); await say(id); }
if (!only.length || only.includes("project")) { await p.evaluate((code) => window.__DEMO__.openProject(window.__DEMO__.projectId(code)), PROJECT); await p.waitForTimeout(1500);
  for (const t of await p.evaluate(() => [...document.querySelectorAll("[data-tab]")].map((e) => e.dataset.tab))) { await p.locator(`[data-tab="${t}"]`).first().click().catch(() => {}); await p.waitForTimeout(700); await say("project " + t); } }
if (arg("out")) fs.writeFileSync(arg("out"), JSON.stringify(found));
console.log(`${found.length} looks, ${errs.length} page errors${errs.length ? ": " + errs[0] : ""}${strict ? `, ${bad} faults` : ""}`); await b.close(); process.exit(errs.length || bad ? 1 : 0);
