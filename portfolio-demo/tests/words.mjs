// Every word on every page, tab and window: node tests/words.mjs [--file dist/index.html] [--roles pmo,project_manager,guest]
//   [--size 1366x768] [--look original-dark] [--brand '{"office":"team"}'] [--dump <file.json>] [--only cmd,team]
// Says which short forms of the first office an outsider would still read (visible text, hover texts and labels, capitals too), and
// which texts are cut off. With an office word of the visitor's it also says where that word stands in a place made for three letters.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; };
const HERE = new URL("./", import.meta.url).pathname, html = fs.readFileSync(arg("file", HERE + "../dist/index.html")), brand = JSON.parse(arg("brand", "{}"));
const srv = http.createServer((q, r) => { if (/^\/(\?|$)/.test(q.url)) { r.writeHead(200, { "content-type": "text/html" }); r.end(html); } else { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), [width, height] = arg("size", "1366x768").split("x").map(Number), phone = width < 600;
const PAGES = { pmo: "cmd,proj,camp,perf,risks,cashflow,schedule,past,allprojects,inventory,benefits,reports,upd,photowall,team,achievements,goals,aistudio,review,sap,users,log,set", project_manager: "proj,schedule,past,upd,photowall,team", guest: "cmd,proj,camp,perf,risks,schedule,benefits,reports,upd,photowall,team" };
// Windows: page, the button that opens it.
const WINDOWS = { pmo: [["proj", /^New project/i], ["proj", /^Import/i], ["proj", /quick update/i], ["benefits", /^Add/i], ["achievements", /^Add/i], ["goals", /^Add task/i], ["goals", /^Add PR|^Add purchase/i], ["goals", /history/i], ["reports", /^New report/i], ["users", /^Create|^New user|^Add user/i], ["users", /Google/i], ["users", /^Welcome/i], ["past", /Ask status/i], ["past", /^Import/i], ["upd", /Ask/i], ["risks", /^Add/i], ["inventory", /^Import/i], ["cashflow", /^Import/i], ["review", /open|PDD-|EPDD-/i], ["allprojects", /filter/i]], project_manager: [["upd", /update/i]], guest: [["past", /Ask/i]] };
const T0 = Date.now(), seen = new Map();         // text → { where, kind, cut }
const only = arg("only", ""), SHORT = /\b(DF|SU|ED|MT|PDDs?|PCDs?|PCRs?|PRs?|WBS|BAC|EAC|RACI|ME2J|MTO|PMDC|E-?PDD|CS)\b/i;
for (const role of arg("roles", "pmo,project_manager,guest").split(",")) {
  const ctx = await b.newContext({ viewport: { width, height }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); return u.startsWith(base) || /^(data|blob):/.test(u) ? rt.continue() : rt.abort(); });
  await ctx.addInitScript(([k, brand]) => { try { if (localStorage.getItem("w")) return; localStorage.setItem("w", "1"); if (k === "original-light") localStorage.setItem("pmo-mode", "light"); else if (k !== "original-dark") localStorage.setItem("pmo-theme", k); localStorage.setItem("cpp-demo-brand", brand); } catch { /* a frame */ } }, [arg("look", "original-dark"), JSON.stringify(brand)]);
  const pg = await ctx.newPage(); pg.setDefaultTimeout(4000);
  await pg.goto(`${base}?role=${role}`, { timeout: 60000 });
  await pg.waitForFunction(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply"), null, { timeout: 45000 }); await pg.waitForTimeout(2500);
  const look = async (where) => {
    const all = await pg.evaluate(() => {
      const out = [], OURS = ".dm,.dm-entry,.dt-card,[data-customise],script,style";
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (n.nodeType === 1) { for (const a of ["title", "aria-label", "placeholder", "alt"]) { const v = n.getAttribute(a); if (v && !n.closest(OURS)) out.push([v, a, 0]); } continue; }
        const e = n.parentElement, v = n.nodeValue.replace(/\s+/g, " ").trim();
        if (!v || !e || e.closest(OURS) || !e.getClientRects().length) continue;
        let cut = 0; for (let x = e, i = 0; x && i < 4 && !cut; x = x.parentElement, i++) { const s = getComputedStyle(x); if (s.display !== "inline" && /hidden|clip/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1 && /ellipsis|clip/.test(s.textOverflow) && s.whiteSpace === "nowrap" && x.clientWidth > 4) cut = x.clientWidth; }
        out.push([getComputedStyle(e).textTransform === "uppercase" ? v.toUpperCase() : v, "text", cut, (e.closest("p,li,div,td,button,h1,h2,h3") || e).textContent.replace(/\s+/g, " ").trim().slice(0, 140)]);
      }
      return out;
    });
    if (arg("log")) console.error(`${role} ${where} ${Math.round((Date.now() - T0) / 1000)} s`);
    for (const [v, kind, cut, near] of all) { const k = kind + "\n" + v; const was = seen.get(k); if (!was) seen.set(k, { v, kind, cut, near, where: `${role} ${where}` }); else if (cut && !was.cut) { was.cut = cut; was.cutAt = `${role} ${where}`; } }
  };
  const go = async (p, ms = 1200) => { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, p); await pg.waitForTimeout(ms); };
  for (const p of (PAGES[role]).split(",").filter((p) => !only || only.split(",").includes(p))) {
    await go(p, 1500); await look(p);
    // the tabs of the page itself
    const n = await pg.locator('main [role="tab"]:visible, #root [role="tablist"] button:visible').count();
    for (let i = 0; i < Math.min(n, 14); i++) { const t = pg.locator('main [role="tab"]:visible, #root [role="tablist"] button:visible').nth(i); const name = (await t.innerText().catch(() => "")).slice(0, 24); await t.click({ timeout: 1500 }).catch(() => {}); await pg.waitForTimeout(700); await look(`${p} > ${name}`); }
  }
  if (!only || only.includes("project")) for (const code of ["ET.272010-05", "pcr"]) {
    const id = await pg.evaluate((c) => { const t = window.__DEMO__.tables; return c === "pcr" ? t.projects.find((p) => p.pcr)?.id : window.__DEMO__.projectId(c); }, code); if (!id) continue;
    await go("proj", 500); await pg.evaluate((i) => window.__DEMO__.openProject(i), id); await pg.waitForTimeout(1500); await look("project");
    for (const tab of "overview,financials,timeline,wbs,deliverables,documents,sitevisit,risks,lessons,todo,pcr,prs".split(",")) { const t = pg.locator(`[data-tab="${tab}"],[data-detail-tab="${tab}"]`).first(); if (!(await t.count())) continue; await t.click({ timeout: 1500 }).catch(() => {}); await pg.waitForTimeout(800); await look(`project > ${tab}`); }
    const tabs = pg.locator('[role="tab"]:visible'), n = await tabs.count(); for (let i = 0; i < n; i++) { await tabs.nth(i).click({ timeout: 1500 }).catch(() => {}); await pg.waitForTimeout(600); await look(`project > tab ${i}`); }
    const edit = pg.getByRole("button", { name: /^Edit project|^Edit$/i }).first(); if (await edit.count()) { await edit.click().catch(() => {}); await pg.waitForTimeout(900); await look("project > Edit"); await pg.keyboard.press("Escape"); }
  }
  for (const [p, name] of WINDOWS[role] || []) {
    if (only && !only.split(",").includes(p)) continue;
    await go(p, 1300); const l = pg.getByRole("button", { name }).first(); if (!(await l.count())) continue;
    await l.click({ timeout: 2000 }).catch(() => {}); await pg.waitForTimeout(1100); await look(`${p} > window ${name.source}`); await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
    await pg.reload({ timeout: 60000 }).catch(() => {}); await pg.waitForFunction(() => window.__DEMO__?.nav, null, { timeout: 45000 }); await pg.waitForTimeout(1200);
  }
  await ctx.close();
  if (arg("dump")) fs.writeFileSync(arg("dump"), JSON.stringify([...seen.values()]));
}
await b.close(); srv.close();
const all = [...seen.values()];
const TRADE = /\bsu(?=[a-z])|\bed\b/;
const bad = all.filter((x) => { const m = SHORT.exec(x.v); return m && m[1] === m[1].toUpperCase().replace(/S$/, m[1].slice(-1)) && !TRADE.test(x.v) && !/^CS$|^Genetics lab, PCR|CS-2026-\d/.test(x.v); });
console.log(`${all.length} texts, ${bad.length} with a short form, ${all.filter((x) => x.cut).length} cut off`);
for (const x of bad.slice(0, 90)) console.log(`  ${x.where} [${x.kind}] ${x.v.slice(0, 130)}`);
if (arg("cut")) for (const x of all.filter((x) => x.cut)) console.log(`  CUT ${x.cutAt || x.where} ${x.cut}px: ${x.v.slice(0, 90)}`);
// Also: one of a thing is not "1 projects", no long dash in a sentence, no word of the original's hierarchy, no broken figure.
const RULES = [["one of a thing", /(?<![\d.,\u2013-])\b1 (projects|sites|campuses|proposals|days|people|payments|lines|items|months|years|risks|tasks|suppliers|reports|messages)\b/i], ["long dash in a sentence", /[^\s|] \u2014 (?!\u00b7|\u2014)\S/], ["September in four letters", /\bSept\b/],
  ["word of the original", /Managing Trustee|Provost/], ["broken figure", /\bNaN\b|\bundefined\b|\bInfinity\b/]];
// The deck "Portfolio review" belongs to decks/review.js: named here until it says senior management, not counted.
const LATER = (x) => /Managing Trustee/.test(x.v) && /Presentations/.test(x.where); for (const x of all.filter(LATER)) console.log(`NOTE still in a deck: ${x.v.slice(0, 80)}`);
let off = 0; for (const [name, re] of RULES) { const hit = all.filter((x) => re.test(x.v) && !LATER(x)); off += hit.length; console.log(`${hit.length ? "FAIL" : "PASS"} ${name}: ${hit.length}`); for (const x of hit.slice(0, 40)) console.log(`  ${x.where} [${x.kind}] ${x.v.slice(0, 160)}`); }
process.exit(bad.length || off ? 1 : 0);
