// Amounts: node tests/totals.mjs <dist/index.html> [USD,EUR,GBP,AED,SAR,PKR] [--figures | --pages]
// 1. Figures: every headline figure is worked out here from data/seed.json with plain sums (not the demo's own code), in each of the
//    visitor's currencies, and compared with what the in-page database serves and what the screens show. Totals of rows = totals shown.
//    One figure, one meaning: active projects and their parts, the projects behind CPI and SPI, approved and closed, on every page.
// 2. The September board report, by walking the Activity Log back to 30 September.
// 3. Pages: every page, dashboard tab and project tab is scrolled through in each currency; every text (tooltips, boxes, text painted on
//    a canvas too) with a wrong currency, "0.0M", cents on a large amount, "1,234M" or a broken figure fails.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
import { makeClassifier } from "../../src/inventoryClass.js";
const args = process.argv.slice(2), file = args[0], only = (n) => args.includes(n), LIST = (args.find((a) => /^[A-Z]{3}(,[A-Z]{3})*$/.test(a)) || "USD,EUR,GBP,AED,SAR,PKR").split(",");
const RATE = { USD: 100, EUR: 100, GBP: 125, AED: 25, SAR: 25, PKR: 1 };
const T = JSON.parse(fs.readFileSync(new URL("../data/seed.json", import.meta.url), "utf8")).tables;
const page0 = fs.readFileSync(file), srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(page0); });
await new Promise((done) => srv.listen(0, done));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"} ${m}`); };
const sum = (rows, f) => rows.reduce((s, x) => s + (Number(f(x)) || 0), 0);
// The short way of writing: three figures that count, no idle zeros, one decimal from 100M up.
const S = (v) => { const [n, u, big] = v >= 999.95e6 ? [v / 1e9, "B", 1] : v >= 999.5e3 ? [v / 1e6, "M", 1] : v >= 999.5 ? [v / 1e3, "K", 0] : [v, "", 0]; return n.toLocaleString("en", { maximumFractionDigits: n < 10 ? 2 : n < 100 ? 1 : big }) + u; };

// ── independent figures ──
const capex = T.projects.filter((p) => p.portfolio === "capex"), inv = T.projects.filter((p) => p.portfolio === "investment");
const fresh = capex.filter((p) => !p.is_carry_forward);
const want = {
  total_projects: capex.length, total_capex: sum(capex, (p) => p.df_recommended_amount), df_recommended_total: sum(fresh, (p) => p.df_recommended_amount),
  su_requested_total: sum(fresh, (p) => p.su_requested_amount), approved_total: sum(fresh, (p) => p.bac), budget_consumed: sum(capex, (p) => p.amount_released),
  payments_made_total: sum(capex, (p) => p.payments_made), approved_count: fresh.filter((p) => p.workflow_stage === "approved").length,
  closed_count: capex.filter((p) => p.workflow_stage === "closed").length,
};
const wantInv = { total_projects: inv.length, df_recommended_total: sum(inv, (p) => p.df_recommended_amount), released_total: sum(inv, (p) => p.amount_released), payments_made_total: sum(inv, (p) => p.payments_made) };
const cfPlan = sum(T.project_cashflows.filter((c) => c.bucket !== "investment"), (c) => c.amount);
const carry = sum(T.carry_forward_projects, (c) => c.amount);
const classOf = makeClassifier(T.settings.find((x) => x.key === "inventory_asset_classes")?.value);
const assets = T.inventory_items.filter((i) => !i.sap_deleted && !i.not_in_sheet_since && classOf(i).cls === "equipment");

const COUNTS = /_count$|^total_projects$/;
const errs = [];
async function open(cur) {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } });
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); return u.startsWith(base) || /^(data|blob):/.test(u) ? rt.continue() : rt.abort(); });
  await ctx.addInitScript((c) => {
    const P = CanvasRenderingContext2D.prototype; window.__painted = new Set();
    for (const f of ["fillText", "strokeText"]) { const real = P[f]; P[f] = function (s, ...r) { window.__painted.add(String(s)); return real.call(this, s, ...r); }; }
    try { localStorage.setItem("cpp-demo-brand", JSON.stringify({ currency: c, site: "site" })); } catch { /* frames */ }
  }, cur);
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push(`${cur}: ${e}`)); pg.on("console", (m) => m.type() === "error" && errs.push(`${cur}: ${m.text().slice(0, 160)}`));
  await pg.goto(`${base}?role=pmo`); await pg.waitForFunction(() => window.__DEMO__?.nav, null, { timeout: 45000 }); await pg.waitForTimeout(2500);
  const api = (path, body) => pg.evaluate(async ([path, body]) => { const s = JSON.parse(sessionStorage.getItem("pmo_session"));
    return (await fetch("https://api.demo.invalid" + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), headers: { apikey: "x", Authorization: "Bearer " + s.access_token, "Content-Type": "application/json" } })).json(); }, [path, body]);
  const go = async (p, wait = 1300) => { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, p); await pg.waitForTimeout(wait); };
  // What is written in one place, without the gaps between its parts: "USD4.47M".
  const text = () => pg.evaluate(() => document.getElementById("root").textContent);
  return { ctx, pg, api, go, text };
}

// ── 1. figures ──
if (!only("--pages")) for (const cur of LIST) {
  const r = RATE[cur], { ctx, pg, api, go, text } = await open(cur), near = (a, v) => Math.abs(Number(a) - v) < 0.5;
  const views = async (label, path, wanted) => {
    const row = (await api(path))[0], off = Object.entries(wanted).filter(([k, v]) => !near(row[k], COUNTS.test(k) ? v : v / r));
    ok(!off.length, `${cur} ${label}: ${Object.keys(wanted).length} figures = sums of the rows${off.map(([k, v]) => ` | ${k} ${row[k]}, not ${v / r}`).join("")}`);
    return row;
  };
  const d = await views("dashboard", "/rest/v1/portfolio_dashboard?select=*", want);
  const im = await views("investments", "/rest/v1/investment_metrics?select=*", wantInv);
  // The rows as the page gets them add up to the totals as the page gets them, to the unit; no amount of a project has cents.
  const rows = await api("/rest/v1/projects?select=portfolio,is_carry_forward,bac,df_recommended_amount,su_requested_amount,amount_released,payments_made");
  const cx = rows.filter((p) => p.portfolio === "capex");
  ok(sum(cx, (p) => p.df_recommended_amount) === Number(d.total_capex) && sum(cx, (p) => p.amount_released) === Number(d.budget_consumed) && sum(cx, (p) => p.payments_made) === Number(d.payments_made_total)
    && sum(rows.filter((p) => p.portfolio === "investment"), (p) => p.amount_released) === Number(im.released_total), `${cur} converted rows add up to the converted totals exactly`);
  const cents = rows.flatMap((p) => ["bac", "df_recommended_amount", "su_requested_amount", "amount_released", "payments_made"].map((k) => Number(p[k]) || 0)).filter((v) => v % 1);
  ok(!cents.length, `${cur} whole amounts on all ${rows.length} projects${cents.length ? ": " + cents.slice(0, 4) : ""}`);
  ok(near(sum(await api("/rest/v1/project_cashflows?select=amount,bucket&bucket=neq.investment"), (c) => c.amount), cfPlan / r), `${cur} cash-flow plan ${S(cfPlan / r)}`);
  let t = await text();
  const shows = (what, v) => ok(t.includes(S(v / r)), `${cur} ${what} ${S(v / r)}`);
  shows("dashboard shows total CAPEX", want.total_capex); shows("dashboard shows approved", sum(fresh.filter((p) => ["approved", "closed"].includes(p.workflow_stage)), (p) => p.bac)); shows("dashboard shows released", want.budget_consumed);
  shows("carry forward card = its list", carry);
  await go("cashflow", 1800); t = await text(); shows("cash flows: CAPEX", want.total_capex); shows("cash flows: released", want.budget_consumed);
  await go("inventory", 2000); t = await text(); shows("inventory: equipment ordered", sum(assets, (i) => i.total)); ok(t.includes(`${assets.length} lines`), `${cur} inventory: ${assets.length} lines`);
  const a = String((await api("/functions/v1/ask", { question: "How much has been released?" })).answer || "").replace(/[\u00a0\u202f]/g, " ");
  ok(a.includes(`${cur} ${S(want.budget_consumed / r)}`), `${cur} assistant: released ${cur} ${S(want.budget_consumed / r)}${a.includes(S(want.budget_consumed / r)) ? "" : " | " + a.slice(0, 160)}`);
  await go("reports", 1500);
  await pg.getByText(/Monthly Board Report: September/).first().click(); await pg.waitForTimeout(2000);
  const rt = await pg.evaluate(() => document.querySelector('[data-tour="report-viewer"]')?.textContent || "");   // the viewer is drawn over the page, outside #root
  const H = T.board_reports.find((x) => x.status === "published" && x.kind === "monthly").figures.headline;
  ok(rt.includes(S(H.df_total / r)) && rt.includes(S(H.released_total / r)), `${cur} report on screen: DF ${S(H.df_total / r)}, released ${S(H.released_total / r)}`);
  if (cur === LIST[0]) {
    const lines = () => pg.evaluate(() => document.getElementById("root").innerText.replace(/\s*\n\s*/g, "|"));
    const has = (where, x, ...parts) => { const miss = parts.filter((p) => !(p instanceof RegExp ? p.test(x) : x.includes(p))); ok(!miss.length, `${where}: ${parts.length} statements agree${miss.length ? " | missing " + miss.join(", ") : ""}`); };
    const M = await api("/rest/v1/project_metrics?select=portfolio,workflow_stage,schedule_flag,budget_flag,pct_complete"), A = M.filter((p) => p.portfolio === "capex" && p.workflow_stage === "approved");
    const n = (f) => A.filter(f).length, on = n((p) => p.schedule_flag === "on_time"), late = n((p) => p.schedule_flag === "delayed"), over = n((p) => p.budget_flag === "over"), rest = A.length - on - late, going = n((p) => p.pct_complete > 0), closed = want.closed_count;
    ok(on + late === going && Number(d.reporting_progress_count) === going && Number(d.on_time_count) === on && Number(d.delayed_count) === late, `active ${A.length} = ${on} on schedule + ${late} delayed + ${rest} not started; CPI and SPI count the ${going} under way`);
    const parts = `${going} under way · ${rest} not started`, card = (label, v) => new RegExp(`${label}\\|${v}\\|`, "i");
    await pg.evaluate(() => document.querySelector('[data-tour="report-viewer"] button')?.click()); await go("cmd", 1500); await pg.evaluate(() => window.__DEMO__.nav.setTab("cmd", "execution")); await pg.waitForTimeout(1500);
    has("Project Health", await lines(), `${going} of ${capex.length} projects`, card("Active projects", A.length), parts, card("On schedule", on), card("Delayed", late), card("Over budget", over), card("Closed", closed), new RegExp(`of ${going} on track`));
    await go("camp", 1800); has("Sites", await lines(), card("Active projects", A.length), parts, card("On schedule", on), card("Delayed", late), card("Over budget", over), `${A.length + closed} approved or closed`, `${A.length} approved`);
    await go("perf", 1800); has("Performance", await lines(), `${going} projects executing`, `Active ${A.length}`, `On Schedule ${on}`, `Delayed ${late}`, `Not started ${rest}`, `Over Budget ${over}`, `Closed ${closed}`, `All ${A.length + closed}`);
    // The report made from today's rows says the same as the dashboard.
    const L = JSON.stringify(T.board_reports); ok(!/in execution/i.test(L), 'reports: no project "in execution" that has not begun');
    // Every project can be deleted, also one with a to-do, a change request, a purchase request and payments; the dashboard follows.
    const gone = await pg.evaluate(async () => { const s = JSON.parse(sessionStorage.getItem("pmo_session") || localStorage.getItem("pmo_session")), H = { apikey: "x", Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json" }, bad = [];
      for (const p of [...window.__DEMO__.tables.projects]) { const r = await fetch(`https://api.demo.invalid/rest/v1/projects?id=eq.${p.id}`, { method: "DELETE", headers: H }); if (!r.ok) bad.push(p.name); } return { bad, left: window.__DEMO__.tables.projects.length }; });
    ok(!gone.bad.length && !gone.left, `every project can be deleted${gone.bad.length ? ": not " + gone.bad.join(", ") : ""}`);
    for (const p of ["cmd", "proj", "camp", "perf", "cashflow", "schedule", "risks"]) { await go(p, 900); const t = await lines(); if (/NaN|Infinity|undefined/.test(t)) ok(false, `${p} without projects: a broken figure`); }
  }
  await ctx.close();
}

const same = (a, v) => Math.abs(a - v) < 0.01;
// ── 2. the September board report: walk today's projects back to 30 Sep through the Activity Log ──
const rep = T.board_reports.find((r) => r.status === "published" && r.kind === "monthly");
const asAt = rep.as_at;
const state = new Map(capex.map((p) => [p.id, { ...p }]));
for (const e of [...T.activity_log].filter((e) => e.entity_type === "projects" && e.created_at > asAt + "T23:59:59Z").sort((x, y) => y.created_at.localeCompare(x.created_at))) {
  const p = state.get(e.entity_id); if (!p || !e.details?.old) continue;
  Object.assign(p, e.details.old);
}
const then = [...state.values()].filter((p) => p.created_at <= asAt + "T23:59:59Z");
const H = rep.figures.headline;
const isA = (p) => ["approved", "closed"].includes(p.workflow_stage);
ok(H.capex_count === then.length, `report: ${H.capex_count} CAPEX projects = ${then.length}`);
ok(same(H.df_total, sum(then, (p) => p.df_recommended_amount)), `report: DF total ${H.df_total} = ${sum(then, (p) => p.df_recommended_amount)}`);
ok(same(H.approved_bac, sum(then.filter(isA), (p) => p.bac)), `report: approved ${H.approved_bac} = ${sum(then.filter(isA), (p) => p.bac)}`);
ok(same(H.released_total, sum(then, (p) => p.amount_released)), `report: released ${H.released_total} = ${sum(then, (p) => p.amount_released)}`);

// ── 3. pages ──
if (!only("--figures")) for (const cur of LIST) {
  const { ctx, pg, go } = await open(cur), bad = new Map(); let seen = 0;
  const words = { PKR: "PKR|Rs\\.?|rupees?", USD: "USD|dollars?", GBP: "GBP|sterling", AED: "AED|dirhams?", EUR: "EUR|euros?", SAR: "SAR|riyals?" };
  const wrong = new RegExp(`\\b(${Object.keys(words).filter((c) => c !== cur).map((c) => words[c]).join("|")})\\b`, "i");
  const look = async (name) => {
    const texts = await pg.evaluate(async () => {
      const out = new Set(), skip = (n) => n.closest?.("#demo-shell,#demo-tour,[data-customise],.dm,script,style,noscript");
      const take = () => {
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (n.nodeType === 3) { const s = n.nodeValue.trim(); if (s && n.parentElement && !skip(n.parentElement)) { let q = n.parentElement; while (q.parentElement && q.childNodes.length === 1) q = q.parentElement; const t = q.textContent.trim(); out.add(t.length < 200 ? t : s); } continue; }
          if (skip(n)) continue;
          for (const a of ["title", "aria-label", "placeholder", "alt"]) { const v = n.getAttribute(a); if (v) out.add(`[${a}] ${v}`); }
          if (/^(INPUT|TEXTAREA)$/.test(n.tagName) && n.value) out.add(`[box] ${n.value}`);
        }
      };
      take();
      for (const a of [document.scrollingElement, ...document.querySelectorAll("#root *")].filter((x) => x.scrollHeight > x.clientHeight + 40 && x.clientHeight > innerHeight * 0.3).slice(0, 4)) { for (let y = 0, i = 0; y < a.scrollHeight && i < 14; y += a.clientHeight * 0.85, i++) { a.scrollTop = y; await new Promise((r) => setTimeout(r, 120)); take(); } a.scrollTop = 0; }
      for (const s of window.__painted) out.add("[painted] " + s); window.__painted.clear();
      return [...out];
    });
    seen += texts.filter((t) => /\d[KMB]\b|\b(USD|EUR|GBP|AED|SAR|PKR)/.test(t)).length;
    for (const t of texts) {
      const why = wrong.test(t) ? "another currency" : /(^|[^\d.,])0(\.0+)?\s?[KMB]\b/.test(t) ? "zero with a unit" : /\d,\d{3}\.\d{1,2}(?!\d)(?!\s?[KMB]\b)/.test(t) ? "cents on a large amount"
        : /\b\d{1,3}(,\d{3})+(\.\d+)?\s?[KMB]\b/.test(t) ? "thousands of millions" : /NaN|undefined|Infinity|\[object/.test(t) ? "broken" : /\bcampus(es)?\b/i.test(t) ? "campus, not site" : "";
      if (why && !bad.has(why + t)) bad.set(why + t, `${name}: ${why}: ${t.slice(0, 150)}`);
    }
  };
  for (const p of "cmd,proj,camp,perf,risks,cashflow,schedule,past,allprojects,inventory,benefits,reports,upd,photowall,team,achievements,goals,aistudio,review,sap,users,log,set".split(",")) { await go(p); await look(p); }
  for (const tab of ["investments", "pipeline", "execution"]) { await go("cmd", 300); await pg.evaluate((x) => window.__DEMO__.nav.setTab("cmd", x), tab); await pg.waitForTimeout(1200); await look("dashboard, " + tab); }
  await pg.evaluate(() => window.__DEMO__.openProject(window.__DEMO__.projectId("ET.272010-05"))); await pg.waitForTimeout(1500);
  for (const tab of await pg.locator("[data-tab]").evaluateAll((a) => a.map((x) => x.dataset.tab))) { const l = pg.locator(`[data-tab="${tab}"]`).first(); if (await l.isVisible()) { await l.click(); await pg.waitForTimeout(800); await look("project, " + tab); } }
  ok(!bad.size && seen > 300, `${cur} pages: ${seen} texts with amounts, ${bad.size} wrong${[...bad.values()].slice(0, 12).map((x) => "\n       " + x).join("")}`);
  await ctx.close();
}
ok(!errs.length, `no errors (${errs.length}) ${errs[0] || ""}`);
console.log(`\n${pass} pass, ${fail} fail`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
