// "Make it yours": node tests/mine.mjs <dist/index.html> <folder for pictures>
// A visitor's name, logo, currency and words on every page; what they type themselves (amounts and names) stored right and left alone.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const file = process.argv[2], out = process.argv[3] || new URL("./out/mine", import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const T = JSON.parse(fs.readFileSync(new URL("../data/seed.json", import.meta.url), "utf8")).tables, html = fs.readFileSync(file);
const RATE = { USD: 100, GBP: 125 };
const srv = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(html); }); await new Promise((done) => srv.listen(0, done));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"} ${m}`); };
const errs = [], outside = [];
const page = async (opt) => {
  const ctx = await b.newContext(opt), pg = await ctx.newPage(); pg.setDefaultTimeout(12000);
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.push(u); return rt.abort(); });
  pg.on("pageerror", (e) => errs.push(String(e).slice(0, 200))); pg.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 200)));
  await pg.goto(base + "?role=pmo"); await ready(pg); return pg;
};
const ready = async (pg) => { await pg.waitForFunction(() => window.__DEMO__?.nav && document.querySelector('[data-demo="customise"]'), null, { timeout: 45000 }); await pg.waitForTimeout(2500); };
const pg = await page({ viewport: { width: 1366, height: 800 } });
const api = (method, path, body) => pg.evaluate(async ([method, path, body]) => { const s = JSON.parse(sessionStorage.getItem("pmo_session"));
  const r = await fetch("https://api.demo.invalid" + path, { method, body: body && JSON.stringify(body), headers: { apikey: "x", Authorization: "Bearer " + s.access_token, "Content-Type": "application/json", Prefer: "return=representation" } }); return r.json().catch(() => null); }, [method, path, body]);
const text = () => pg.evaluate(() => { const c = document.getElementById("root").cloneNode(true); c.querySelectorAll("style,script").forEach((x) => x.remove()); return c.textContent; });
const go = async (p, wait = 1500) => { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, p); await pg.waitForTimeout(wait); };
const stored = (t, id) => pg.evaluate(([t, id]) => window.__DEMO__.tables[t].find((x) => x.id === id), [t, id]);
const press = async (name) => { const l = pg.locator(`[data-demo="${name}"]`).first(); if (!(await l.count()) || !(await l.isVisible())) await pg.locator('[data-demo="more"]').first().click(); await pg.locator(`[data-demo="${name}"]`).first().click(); };
const panel = async (fill) => { await press("customise"); await pg.locator("[data-customise]").waitFor(); await fill(); await pg.locator('[data-mc="apply"]').click(); await pg.waitForTimeout(1500); await ready(pg); };
const around = (t, re) => [...t.matchAll(new RegExp(`.{0,30}(?:${re.source}).{0,30}`, "g" + re.flags.replace("g", "")))].slice(0, 4).map((m) => m[0]).join(" | ");
const sum = (rows, f) => rows.reduce((s, x) => s + (Number(f(x)) || 0), 0), total = sum(T.projects.filter((p) => p.portfolio === "capex"), (p) => p.df_recommended_amount), short = (v) => (v / 1e6).toLocaleString("en", { maximumSignificantDigits: 3 }) + "M";

// ── as it opens ──
let t = await text();
ok(!/\bPKR\b/.test(t) && t.includes(short(total / RATE.USD)), `opens in US dollars: total CAPEX USD ${short(total / RATE.USD)}`);
ok(!/campus/i.test(t), `opens with "site", never "campus" ${around(t, /campus/i)}`);
await pg.screenshot({ path: `${out}/usd-dashboard.png` });

// ── the visitor's choices ──
await go("inventory");
await panel(async () => {
  await pg.fill('[data-mc="name"]', "Northfield Campus Trust");       // a name with one of the words in it
  await pg.locator('[data-mc-currency="GBP"]').click();
  for (const [k, v] of [["site", "region"], ["manager", "lead"], ["office", "office"]]) await pg.selectOption(`[data-mc="${k}"]`, v);
  const p = await pg.locator("[data-customise]").innerText();
  ok(p.includes("round demo rates, not exchange rates") && !/1 USD =/.test(p), "the panel says that the rates are the demo's own");
  ok((await pg.locator("[data-mc-currency]").evaluateAll((l) => l.map((x) => x.dataset.mcCurrency).join())) === "USD,EUR,GBP,AED,SAR,PKR", "six currencies to choose from");
  const v = await pg.locator('[data-mc-preview="total"]').innerText(); ok(v.replace(/\s/g, "").startsWith("GBP" + short(total / RATE.GBP)), `the preview follows: ${v}`);
  await pg.screenshot({ path: `${out}/panel.png` });
});
ok(/Items procured|Inventory/.test(await text()), "after Apply the visitor is still on Inventory");
await go("cmd"); t = await text();
ok(t.includes(short(total / RATE.GBP)) && /GBP/.test(t) && !/\b(PKR|USD)\b/.test(t), `in pounds: GBP ${short(total / RATE.GBP)}`);
ok(!/Your Organisation/.test(t), "no “Your Organisation” left");
const nav = await pg.locator("nav, aside").first().innerText(); ok(/Regions/.test(nav) && !/Campus|Sites/.test(nav), "the menu says Regions");
ok(/\nAchievements/.test(nav) && /\nWorkspace/.test(nav) && /\nProposal Review/.test(nav) && !/PMO|Capital Projects Office\w/.test(nav), "menu entries that carry the office in their name are short: Achievements, Workspace, Proposal Review");
ok(/^admin$/im.test(await pg.locator("[data-acct-avatar]").first().locator("xpath=../..").innerText()), "the badge under the name says Admin");
await pg.screenshot({ path: `${out}/gbp-dashboard.png` });
const left = [];
for (const p of ["cmd", "proj", "camp", "past", "inventory", "benefits", "team", "goals", "review", "users"]) { await go(p, 1100); t = (await text()).replaceAll("Northfield Campus Trust", "").replace(/\bon-?site\b/gi, "");
  for (const re of [/\bPMO\b/, /campus/i, /[Pp]roject [Mm]anager/, /(Region)s?s?\s*\/\s*\1/, /\ba Engineer|\ban Region|\ba office/i]) if (re.test(t)) left.push(`${p}: ${around(t, re)}`); }
await go("team"); t = await text(); ok(t.includes("runs the capital programme of Northfield Campus Trust") && !/universit/i.test(t.replace(/University Library/g, "")), "Team & About names the visitor's organisation, no university");
ok(!left.length, `the visitor's words on ten pages${left.map((x) => "\n       " + x).join("")}`);

// ── what the visitor types ──
const id = await pg.evaluate(() => window.__DEMO__.projectId("ET.272010-05")), was = (await stored("projects", id)).amount_released;
await go("proj"); await pg.locator("tr", { hasText: "Clinical Skills Lab Upgrade" }).first().locator('[title*="Quick update"],[aria-label*="Quick update"]').first().click();
const Q = pg.locator("[data-quick-update]"); await Q.locator('input[data-qu="amount_released"]').fill("161,000"); await Q.locator('input[data-qu="actual_cost"]').fill("150.5K");
await Q.getByRole("button", { name: /^Save/ }).click(); await pg.waitForTimeout(1500);
let r = await stored("projects", id); ok(r.amount_released === 161000 * RATE.GBP && r.actual_cost === 150500 * RATE.GBP, `Quick update: GBP 161,000 and "150.5K" stored as ${r.amount_released} and ${r.actual_cost}`);
const back = (await api("GET", `/rest/v1/projects?id=eq.${id}&select=amount_released,actual_cost`))[0]; ok(back.amount_released === 161000 && back.actual_cost === 150500, "… and read back as typed");
const made = (await api("POST", "/rest/v1/pmo_achievements", { title: "Campus Wi-Fi delivered by the PMO", details: "Saved GBP 12,000", achieved_on: "2026-10-01", category: "delivery", value_pkr: 12000 }))[0];
r = await stored("pmo_achievements", made.id); ok(r.value_pkr === 12000 * RATE.GBP, `an achievement of GBP 12,000 stored as ${r.value_pkr}`);
await go("achievements", 2000); t = await text(); ok(t.includes("Campus Wi-Fi delivered by the PMO"), "a name the visitor typed stays as typed: “Campus Wi-Fi delivered by the PMO”");

// ── logo, reset, defaults ──
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHElEQVR42mNk+M9Qz0AEYBxVSF+FjAwMDAwYAAAyEgHtVVHSQQAAAABJRU5ErkJggg==", "base64");
await panel(async () => { await pg.setInputFiles('[data-mc="upload"]', { name: "logo.png", mimeType: "image/png", buffer: png }); await pg.waitForTimeout(500); });
ok(await pg.evaluate(() => (window.__DEMO_BRAND__.logo || "").startsWith("data:image/png")), "an uploaded logo replaces the mark");
await press("reset"); await pg.locator('[data-demo="reset-confirm"]').click(); await pg.waitForTimeout(2000); await ready(pg);
ok((await pg.evaluate(() => window.__DEMO_BRAND__.name)) === "Northfield Campus Trust", "Reset keeps the look …");
ok((await stored("projects", id)).amount_released === was, `… and puts the figures back (${was})`);
await panel(async () => { await pg.locator('[data-mc="defaults"]').click(); });
t = await text(); ok((await pg.evaluate(() => window.__DEMO_BRAND__.currency)) === "USD" && t.includes(short(total / RATE.USD)), "Back to defaults: US dollars again");

// ── phone ──
const ph = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
ok(await ph.evaluate(() => document.scrollingElement.scrollWidth) <= 390, "phone: no sideways scrolling");
if (!(await ph.locator('[data-demo="customise"]').first().isVisible())) await ph.locator('[data-demo="more"]').first().click();
await ph.locator('[data-demo="customise"]:visible, [data-demo="customise-s"]:visible').first().click(); await ph.locator("[data-customise]").waitFor(); await ph.waitForFunction(() => document.querySelector("[data-customise]").getBoundingClientRect().bottom <= innerHeight + 1, null, { timeout: 15000 }).catch(() => {}); await ph.waitForTimeout(600);   // it has slid in
const w = await ph.evaluate(() => { const r = document.querySelector("[data-customise]").getBoundingClientRect(); return [r.left, r.right, r.bottom].map(Math.round); });
ok(w[0] >= 0 && w[1] <= 390 && w[2] <= 845, `phone: the panel is on the screen (${w})`); await ph.screenshot({ path: `${out}/phone-panel.png` });

// ── the longest office word, in a browser on another clock (UTC; the demo's day runs in UTC+5) ──
const lg = await page({ viewport: { width: 1366, height: 768 }, timezoneId: "UTC" });
await lg.evaluate(() => localStorage.setItem("cpp-demo-brand", JSON.stringify({ name: "Al Noor Hospitals Group", office: "team", currency: "SAR" }))); await lg.reload({ waitUntil: "commit" }); await ready(lg);
const faults = [];
for (const p of ["cmd", "achievements", "goals", "review", "users", "team", "log", "set", "aistudio"]) {
  await lg.evaluate((p) => window.__DEMO__.nav.setPage(p), p); await lg.waitForTimeout(1300);
  faults.push(...await lg.evaluate((p) => {
    const bad = [], root = document.getElementById("root"), t = root.innerText;
    for (const re of [/\bteam team\b/i, /\bPMO\b(?!\/)/, /university\.example|university av/i, /\bthe The\b/]) { const m = re.exec(t); if (m) bad.push(`${p}: ${t.slice(Math.max(0, m.index - 30), m.index + 40)}`); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const v = w.currentNode.data; if (!/Projects? (?:Team|Executive)|With the office|Portal Admin|\bCPT\b/i.test(v)) continue;
      for (let e = w.currentNode.parentElement, i = 0; e && i < 2; e = e.parentElement, i++) { const c = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && c.overflowX !== "visible" && c.overflowX !== "auto") bad.push(`${p}: cut "${v}"`); } }
    return bad; }, p));
}
ok(!faults.length, `"Capital Projects Team": never "Team team", nothing left of PMO, nothing cut on nine pages ${[...new Set(faults)].slice(0, 6).join(" | ")}`);
await lg.evaluate(() => window.__DEMO__.nav.setPage("cmd")); await lg.waitForTimeout(1200);
const brief = /as of (\d\d:\d\d)/.exec(await lg.evaluate(() => document.getElementById("root").innerText))?.[1], here = await lg.evaluate(() => new Date().toTimeString().slice(0, 5));
const min = (s) => +s?.slice(0, 2) * 60 + +s?.slice(3); ok(brief && min(brief) <= min(here) && min(here) - min(brief) < 24 * 60, `one clock: the briefing is as of ${brief}, the portal's clock says ${here} (browser in UTC)`);
ok(!errs.length, `no errors ${[...new Set(errs)].slice(0, 3)}`); ok(!outside.length, `nothing asked outside ${outside[0] || ""}`);
console.log(`\n${pass} pass, ${fail} fail`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
