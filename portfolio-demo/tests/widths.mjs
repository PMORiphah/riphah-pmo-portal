// Every page at many window widths: texts that are cut, things that stand outside the window, pages that scroll sideways.
//   node tests/widths.mjs <index.html> [--role pmo,manager,management] [--look dark] [--widths 1024,1280,1440 | --small] [--pages cmd,proj,project]
//     [--bars] [--quiet] [--out file.json] [--strict]
// --bars   shows the scroll bars of an ordinary Windows computer (15 px); without it they lie over the page as on a Mac or a phone.
// --small  the widths of phones and tablets: 360, 390, 430, 768, 834, 912 (touch).    --quiet prints only what is wrong, one line per kind.
// Looked for on every page and project tab: cut (a text ends without dots), dots, lines (more lines than are shown), touch (two texts on one
// another), outside (text beyond the window), sideways (a page or a table that scrolls sideways), covered (at the end of a page something
// fixed lies over a text or a button). --strict: cut, touch, outside, covered, a page that scrolls sideways, and dots on a title, a table
// head or a button from 1366 on are faults (exit code 1).
import { chromium } from "./pw.mjs"; import path from "node:path"; import fs from "node:fs";
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf("--" + k); return i < 0 ? d : A[i + 1]; };
const file = A[0], roles = arg("role", "pmo").split(","), look = arg("look", "dark"), small = A.includes("--small"), bars = A.includes("--bars"), quiet = A.includes("--quiet"), widths = arg("widths", small ? "360,390,430,768,834,912" : "1024,1120,1200,1280,1366,1440,1536,1680,1920").split(",").map(Number), only = arg("pages", "").split(",").filter(Boolean);
const PROJECT = arg("project", "ET.272010-05"), strict = A.includes("--strict");
const b = await chromium.launch({ args: ["--font-render-hinting=none"], ...(bars ? { ignoreDefaultArgs: ["--hide-scrollbars"] } : {}) }), found = [];
const measure = (W) => {
  const root = document.getElementById("root"), out = { cut: [], side: [], outside: [], touch: [] }, all = [];
  const path = (e) => { const p = []; for (let a = e; a && a !== root && p.length < 4; a = a.parentElement) p.push(a.dataset?.tour ? `[tour=${a.dataset.tour}]` : a.getAttribute?.("role") ? `${a.tagName.toLowerCase()}[${a.getAttribute("role")}]` : a.tagName.toLowerCase()); return p.join("<"); };
  const inBoxes = (e, r) => { for (let a = e; a && a !== root; a = a.parentElement) { const c = getComputedStyle(a); if (c.position === "fixed") return true; if (c.overflowY !== "visible" || c.overflowX !== "visible") { const q = a.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1 || r.left < q.left - 1 || r.right > q.right + 1) return false; } } return true; };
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
    if (!why && !e.closest("svg") && r.right > 0 && r.left < W && inBoxes(e, r)) all.push([r, t, e]);
    if (why && why !== "-") { const k = why + t; if (!seen.has(k)) { seen.add(k); out.cut.push([why, t.slice(0, 70), path(e)]); } }
    if (r.right > W + 1 && r.left < W && !why) { let s = false; for (let a = e; a && a !== root; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) { s = true; break; } if (!s) out.outside.push([t.slice(0, 50), path(e)]); }
  }
  // two texts on one another: measured line by line, only texts of the same layer of the page
  const layer = (e) => { for (let a = e; a && a !== root; a = a.parentElement) { const c = getComputedStyle(a); if (/fixed|sticky|absolute/.test(c.position)) return a; } return root; };
  all.sort((a, b) => a[0].top - b[0].top);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length && all[j][0].top < all[i][0].bottom - 4; j++) {
    const [A, a, e] = all[i], [B, b, f] = all[j]; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) < 3 || Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) < 5) continue;
    if (e === f || e.contains(f) || f.contains(e)) continue;
    const lines = (n) => { g.selectNodeContents(n); return [...g.getClientRects()]; };
    if (!lines(e).some((x) => lines(f).some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 5))) continue;
    if (layer(e) === layer(f)) out.touch.push([`${a.slice(0, 34)} / ${b.slice(0, 34)}`, path(e)]);
  }
  if (document.documentElement.scrollWidth > W + 1) out.side.push(`page +${document.documentElement.scrollWidth - W}`);
  for (const e of root.querySelectorAll("*")) { const c = getComputedStyle(e); if (/auto|scroll/.test(c.overflowX) && e.clientWidth > 40 && e.scrollWidth > e.clientWidth + 1) out.side.push(`+${e.scrollWidth - e.clientWidth} of ${e.clientWidth} ${path(e)}`); }
  return out;
};
/** At the end of the page: texts and buttons that lie under something fixed (the demo's bar, the robot, the bar of a phone, a notice). */
const covered = async (W) => {
  const root = document.getElementById("root"), sc = [...root.querySelectorAll("*")].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > innerHeight * .4 && !e.closest("[data-sidebar]"));
  // on a busy machine the portal takes a moment to follow a lower window; only what still stands out after that is a fault
  for (let i = 0; i < 12 && document.scrollingElement.scrollHeight > innerHeight + 1; i++) await new Promise((k) => setTimeout(k, 250));
  scrollTo(0, 1e6); sc.forEach((e) => { e.scrollTop = 1e6; }); await new Promise((k) => setTimeout(k, 260));
  const bad = [], fixedOf = (e) => { for (let a = e; a && a !== document.documentElement; a = a.parentElement) if (getComputedStyle(a).position === "fixed") return a; return null; }, g = document.createRange();
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue.trim(), e = n.parentElement; if (!t || !e || fixedOf(e)) continue;
    g.selectNodeContents(n); const r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width < 2 || x < 0 || x > W || y < 0 || y > innerHeight) continue;
    const h = document.elementFromPoint(x, y), f = h && !h.contains(e) && fixedOf(h); if (!f || f.contains(e)) continue;
    let up = e; while (up && up !== root) { const c = getComputedStyle(up), q = up.getBoundingClientRect(); if (/auto|scroll|hidden|clip/.test(c.overflowY) && (y > q.bottom || y < q.top)) break; up = up.parentElement; }
    if (up === root || !up) bad.push([t.slice(0, 40), f.className && typeof f.className === "string" ? "." + f.className.split(" ")[0] : Object.keys(f.dataset)[0] || f.tagName]);
  }
  scrollTo(0, 0); sc.forEach((e) => { e.scrollTop = 0; }); return bad;
};
let bad = 0; const errs = [];
for (const role of roles) {
const c = await b.newContext({ viewport: { width: widths[0], height: 860 }, ...(widths[0] < 1000 ? { isMobile: true, hasTouch: true } : {}) }); await c.route(/^https?:/, (r) => r.abort());
const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
await p.goto(`file://${path.resolve(file)}?role=${role}&look=${look}&src=claude-test`); await p.waitForFunction(() => window.__DEMO__?.nav && document.documentElement.dataset.front === "in", null, { timeout: 90000 }); await p.waitForTimeout(2500);
await p.addStyleTag({ content: "[data-demo-notice]{display:none!important}*,*::before,*::after{transition-duration:.01s!important}" });
const pages = await p.evaluate(() => [...document.querySelectorAll("[data-nav]")].map((e) => e.dataset.nav)), list = (pages.length ? pages : ["cmd", "proj", "camp", "perf", "risks", "cashflow", "schedule", "past", "allprojects", "inventory", "benefits", "reports", "upd", "photowall", "team"].filter((x) => role !== "manager" || ["proj", "schedule", "past", "upd", "photowall", "team"].includes(x)).filter((x) => role !== "management" || !["cashflow", "allprojects", "inventory", "reports"].includes(x))).filter((x) => !only.length || only.includes(x));
const first = () => p.setViewportSize({ width: widths[0], height: 860 });
const say = async (name) => { for (const w of widths) { await p.setViewportSize({ width: w, height: { 768: 1024, 834: 1112, 912: 1368, 1024: 768, 1366: 768 }[w] || (w < 700 ? 844 : 860) }); await p.waitForTimeout(420); const o = await p.evaluate(measure, w); o.covered = await p.evaluate(covered, w);
  found.push({ role, page: name, w, ...o }); const hard = o.side.filter((s) => s.startsWith("page")).length + o.outside.length + o.touch.length + o.covered.length + o.cut.filter((x) => x[0] === "cut" || (x[0] === "dots" && w >= 1366 && /page-title|^h[1-4]|^th|button\[combobox\]/.test(x[2]))).length; if (strict && hard) bad++;
  if (!quiet) console.log(`${role.padEnd(10)} ${name.padEnd(22)} ${String(w).padStart(4)}  cut ${String(o.cut.filter((x) => x[0] === "cut").length).padStart(3)}  dots ${String(o.cut.filter((x) => x[0] === "dots").length).padStart(3)}  lines ${String(o.cut.filter((x) => x[0] === "lines").length).padStart(3)}  touch ${o.touch.length}  outside ${o.outside.length}  covered ${o.covered.length}  sideways ${o.side.length ? o.side.slice(0, 2).join(" · ") : "no"}`); } };
for (const id of list) { await first(); await p.evaluate((id) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(id); }, id); await p.waitForTimeout(1500); await say(id);
  // the tabs inside a page: the dashboard, the project health …
  for (const t of id === "cmd" ? (await p.evaluate(() => [...document.querySelectorAll("[data-tab]")].map((e) => e.dataset.tab))).slice(1) : []) { await first(); await p.locator(`[data-tab="${t}"]`).first().click().catch(() => {}); await p.waitForTimeout(900); await say("cmd " + t); } }
if (!only.length || only.includes("project")) { await p.evaluate((code) => window.__DEMO__.openProject(window.__DEMO__.projectId(code)), PROJECT); await p.waitForTimeout(1500);
  for (const t of await p.evaluate(() => [...document.querySelectorAll("[data-tab]")].map((e) => e.dataset.tab))) { await first(); await p.locator(`[data-tab="${t}"]`).first().click().catch(() => {}); await p.waitForTimeout(700); await say("project " + t); } }
await c.close(); }
if (quiet) { const m = new Map(), put = (k, w, t) => { if (!m.has(k)) m.set(k, [new Set(), new Set()]); m.get(k)[0].add(w); m.get(k)[1].add(t); };
  for (const v of found) { const at = `${v.role} ${v.page}`; v.cut.forEach(([y, t, q]) => put(`${at} | ${y} | ${q}`, v.w, t)); v.touch.forEach(([t, q]) => put(`${at} | TOUCH | ${q}`, v.w, t)); v.outside.forEach(([t, q]) => put(`${at} | OUTSIDE | ${q}`, v.w, t)); v.covered.forEach(([t, q]) => put(`${at} | COVERED | ${q}`, v.w, t)); v.side.forEach((t) => put(`${at} | sideways | ${t.replace(/^\+\d+ of \d+ /, "")}`, v.w, (t.match(/^\+\d+ of \d+/) || [t])[0])); }
  for (const [k, [w, t]] of m) console.log(`${k} | ${[...w].join(",")} | ${t.size}: ${[...t].slice(0, 3).join(" ; ").slice(0, 120)}`); }
if (arg("out")) fs.writeFileSync(arg("out"), JSON.stringify(found));
console.log(`${found.length} looks, ${errs.length} page errors${errs.length ? ": " + errs[0] : ""}${strict ? `, ${bad} faults` : ""}`); await b.close(); process.exit(errs.length || bad ? 1 : 0);
