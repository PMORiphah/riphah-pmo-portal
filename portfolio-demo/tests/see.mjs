// Look at any page of the demo, as any role, in any look, on a computer or a phone, and hear what is wrong with it.
//   tests/slot.sh node tests/see.mjs [--file dist/index.html] [--out tests/out/see] [--role pmo,project_manager,guest]
//     [--page cmd,proj,…|all] [--tab <dashboard tab>] [--project ET.272010-05] [--detail wbs,documents,…|all]
//     [--look original-dark,original-light,signal,meridian,nero,hashiya] [--size 1440x900,390x844] [--scale 1] [--wait 1500]
//     [--brand '{"name":"Acme","currency":"AED"}'] [--full] [--start] [--do "<javascript run in the page before the picture>"]
// Prints one line per view: errors, requests nobody answered, sideways scrolling, texts cut off. Pictures go to --out.
// --full also takes the page further down (every screenful). --start shows the start screen instead of the portal.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]?.startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const HERE = new URL("./", import.meta.url).pathname;
const file = arg("file", HERE + "../dist/index.html"), out = arg("out", HERE + "out/see"), scale = +arg("scale", 1), wait = +arg("wait", 1500);
const list = (v) => String(v).split(",").map((x) => x.trim()).filter(Boolean);
const ALL = { pmo: "cmd,proj,camp,perf,risks,cashflow,schedule,past,allprojects,inventory,benefits,reports,upd,photowall,team,achievements,goals,aistudio,review,sap,users,log,set", project_manager: "proj,schedule,past,upd,photowall,team", guest: "cmd,proj,camp,perf,risks,schedule,past,benefits,upd,photowall,team" };
const DETAIL = "overview,financials,timeline,wbs,deliverables,documents,sitevisit,risks,lessons,todo,pcr,prs";
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(file);
const srv = http.createServer((q, r) => { if (/^\/(\?|$)/.test(q.url)) { r.writeHead(200, { "content-type": "text/html" }); r.end(html); } else { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const base = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch();
let bad = 0;
for (const role of list(arg("role", "pmo"))) for (const look of list(arg("look", "original-dark"))) for (const size of list(arg("size", "1440x900"))) {
  const [width, height] = size.split("x").map(Number), phone = width < 600;
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: scale, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  const errs = [], outside = new Set();
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.add(u.slice(0, 120)); return rt.abort(); });
  await ctx.addInitScript(([k, brand]) => { try {
    if (localStorage.getItem("see-ready")) return; localStorage.setItem("see-ready", "1");
    if (k === "original-light") localStorage.setItem("pmo-mode", "light"); else if (k !== "original-dark") localStorage.setItem("pmo-theme", k);
    if (brand) localStorage.setItem("cpp-demo-brand", brand);
  } catch { /* data: frames */ } }, [look, typeof arg("brand") === "string" ? arg("brand") : null]);
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push("PAGE " + String(e).slice(0, 200))); pg.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 200)));
  await pg.goto(arg("start") ? base : `${base}?role=${role}`);
  if (arg("start")) { await pg.waitForTimeout(wait + 1000); const f = `${out}/start-${width}.png`; await pg.screenshot({ path: f }); console.log(`start ${size} | errors ${errs.length} ${errs[0] || ""} | ${f}`); await ctx.close(); continue; }
  const ready = async () => { await pg.waitForFunction(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply"), null, { timeout: 45000 }); await pg.waitForTimeout(500); };
  await ready();
  if (!/^original/.test(look)) { await pg.waitForFunction((k) => document.documentElement.getAttribute("data-theme") === k && window.__DEMO__?.nav, look, { timeout: 40000 }).catch(() => errs.push(`the look ${look} did not open`)); await ready(); }   // a chosen look reloads the page
  const theme = await pg.evaluate(() => document.documentElement.getAttribute("data-theme") || "original");
  const report = async (name) => {
    const st = await pg.evaluate(() => {
      const doc = document.scrollingElement.scrollWidth; let over = "", cut = [];
      for (const el of document.querySelectorAll("#root *")) {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (!over && r.right > innerWidth + 1 && getComputedStyle(el).position !== "fixed") { let p = el.parentElement, c = false; while (p && p !== document.body) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) || getComputedStyle(p).position === "fixed") { c = true; break; } p = p.parentElement; } if (!c) over = String(el.className).slice(0, 40) || el.tagName; }
        if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && getComputedStyle(el).textOverflow === "ellipsis" && r.top < innerHeight) cut.push(el.textContent.trim().slice(0, 34));
      }
      const un = window.__DEMO__.unhandled.splice(0).map((x) => `${x.method} ${String(x.path).slice(0, 80)} ${x.detail || ""}`);
      return { doc, over, cut: [...new Set(cut)], un: [...new Set(un)] };
    });
    const e = [...new Set(errs.splice(0))], wrong = e.length || st.un.length || st.doc > width || st.over; if (wrong) bad++;
    console.log(`${wrong ? "!!" : "ok"} ${role} ${theme} ${size} ${name} | errors ${e.length} ${e.slice(0, 2).join(" ;; ")} | unanswered ${st.un.length} ${st.un.slice(0, 4).join(" ; ")} | width ${st.doc}${st.over ? ` (${st.over} sticks out)` : ""} | cut ${st.cut.length} ${st.cut.slice(0, 5).join(" / ")}`);
    const f = `${out}/${role}-${look}-${width}-${name}`.replace(/[^\w./-]+/g, "_");
    if (typeof arg("do") === "string") { await pg.evaluate(arg("do")); await pg.waitForTimeout(wait); }
    await pg.screenshot({ path: `${f}.png` });
    if (arg("full")) for (let i = 2; i < 9; i++) {
      const more = await pg.evaluate(() => { const els = [document.scrollingElement, ...document.querySelectorAll("#root *")].filter((x) => x.scrollHeight > x.clientHeight + 40 && x.clientHeight > innerHeight * 0.4 && x.clientWidth > innerWidth * 0.5 && /auto|scroll|visible/.test(getComputedStyle(x).overflowY)); const el = els.sort((p, q) => q.scrollHeight - p.scrollHeight)[0]; if (!el || el.scrollTop + el.clientHeight >= el.scrollHeight - 8) return false; el.scrollTop += el.clientHeight * 0.88; return true; });
      if (!more) break; await pg.waitForTimeout(900); await pg.screenshot({ path: `${f}-${i}.png` });
    }
  };
  if (arg("project")) {
    const code = String(arg("project"));
    const id = await pg.evaluate((c) => window.__DEMO__.projectId?.(c) || c, code);
    await pg.evaluate((x) => window.__DEMO__.openProject(x), id); await pg.waitForTimeout(wait + 700);
    const want = arg("detail", "overview"), tabs = want === "all" ? DETAIL : want;
    for (const t of list(tabs)) { const tab = pg.locator(`[data-tab="${t}"]`); if (!(await tab.count())) { console.log(`-- ${role} no tab ${t}`); continue; } await tab.first().click(); await pg.waitForTimeout(wait); await report(`project-${t}`); }
  } else {
    const pages = arg("page", "cmd");
    for (const id of list(pages === "all" ? ALL[role] : pages)) {
      await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, id); await pg.waitForTimeout(wait);
      if (typeof arg("tab") === "string" && id === "cmd") { await pg.evaluate((t) => window.__DEMO__.nav.setTab("cmd", t), arg("tab")); await pg.waitForTimeout(wait); }
      await report(id + (typeof arg("tab") === "string" ? "-" + arg("tab") : ""));
    }
  }
  if (outside.size) { bad++; console.log("!! asked for something outside the page:", [...outside].slice(0, 5).join(" ")); }
  await ctx.close();
}
await b.close(); srv.close();
console.log(bad ? `\n${bad} views with something wrong` : "\nall fine");
