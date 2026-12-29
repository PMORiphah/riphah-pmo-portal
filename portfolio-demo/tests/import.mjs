// Brings each list of tests/files/ into the demo the way a visitor would and checks that the whole portal then speaks of that list only.
//   tests/slot.sh node tests/import.mjs [--file dist/index.html] [--only 1,4] [--phone 1] [--out <folder for pictures>]
// Every list on a computer (PMO), the lists named by --phone (default 2) on a phone as well. The last computer run also restores the
// snapshot and resets the demo. Exit code 1 when something is wrong.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; };
const HERE = new URL("./", import.meta.url).pathname, html = fs.readFileSync(arg("file", HERE + "../dist/index.html")), out = arg("out", "");
const seed = JSON.parse(fs.readFileSync(HERE + "../data/seed.json", "utf8")).tables;
const USD = +/USD: \{ rate: (\d+)/.exec(fs.readFileSync(HERE + "../src/demoWords.js", "utf8"))[1];   // the demo's own rate
if (out) fs.mkdirSync(out, { recursive: true });

// What the lists hold (US dollars, the demo's own currency): projects, places, requested budget in millions, a name to look for.
const LISTS = [
  { n: 1, file: "1-tidy.xlsx", projects: 12, places: 3, budget: 4.529, name: "Bakery Line 2 Oven" },
  { n: 2, file: "2-messy.xlsx", projects: 7, places: 3, budget: 1.401, name: "Boiler house renewal" },
  { n: 3, file: "3-thousands.csv", projects: 7, places: 3, budget: 8.7245, name: "Mill Road resurfacing" },
  { n: 4, file: "4-pounds.xlsx", projects: 6, places: 2, budget: null, name: "MRI suite" },
  { n: 5, file: "5-dates-as-text.csv", projects: 6, places: null, budget: 3.3975, name: "Fairmount 12" },
  { n: 6, file: "6-large.xlsx", projects: 300, places: 12, budget: null, name: null },
  { n: 7, file: "7-euro.csv", projects: 3, places: 2, budget: 3.045, name: "Kantine Umbau", says: [/1 EUR = 1 USD/] },
  // what a list says in one place holds for the whole list; and its faults are named, not swallowed
  { n: 8, file: "8-one-currency.csv", currency: "GBP", projects: 3, places: 2, budget: 0.745, name: "Boiler room", says: [/“Paid to date”: no currency in the heading, read as USD like “Budget \(USD\)”/],
    then: (T) => { const p = T.projects.find((x) => x.code === "CP-1"); return [p.bac === 95000 * 100 && p.actual_cost === p.bac, `car park: approved ${p.bac}, paid ${p.actual_cost} (both USD 95,000 in the file)`]; } },
  { n: 9, file: "9-faults.csv", projects: 8, places: 3, budget: 3.781, name: "Signal box roof", lent: true,
    says: [/2 rows carry the ID W-04: rows 5 and 7\. Both are kept/, /Row 8: “\(12,000\)” under Budget is below zero and is read as 0/, /Row 9: the finish \(1 Mar 2027\) is before the start/, /Not used: the amounts under “Contingency”/, /names no project managers\. Nadia Fairweather/],
    then: (T) => { const of = (c) => T.projects.find((x) => x.code === c); return [of("NB-001").bac === 2.4e8 && of("NB-005").bac === 6e7 && of("NB-002").workflow_stage !== "approved" && of("NB-007").df_recommended_amount === 0, `"Approved" is the approved budget: ${of("NB-001").bac}, ${of("NB-005").bac}; NB-002 ${of("NB-002").workflow_stage}; NB-007 ${of("NB-007").df_recommended_amount}`]; } },
  { n: 10, file: "10-yes-no.csv", projects: 3, places: 2, budget: null, name: "Library shelves", says: [/Amounts are in CHF/],
    then: (T) => [T.projects.map((p) => p.workflow_stage).join() === "approved,identified,approved", `yes and no say the stage: ${T.projects.map((p) => p.workflow_stage)}`] },
  { n: 11, file: "11-open-document.ods", projects: 3, places: 2, budget: 0.9175, name: "Harbour crane",
    then: (T) => { const p = T.projects.find((x) => x.name === "Harbour crane"); return [p.code === "0071" && p.pct_complete === 35 && p.start_date === "2026-07-06", `crane: ${p.code}, ${p.pct_complete}%, ${p.start_date}`]; } },
  { n: 12, file: "12-gaps.xlsx", projects: 4, places: 2, budget: 0.516, name: "Total station survey kit", lent: true, says: [/“Total” is a line with totals/],
    then: (T) => { const p = T.projects.find((x) => x.code === "SV-03"); return [p.bac === 310000 * USD && p.df_recommended_amount === p.bac && p.start_date === "2026-07-13", `gate house: approved ${p.bac}, recommended ${p.df_recommended_amount}, start ${p.start_date}`]; } },
  { n: 13, file: "13-two-currencies.csv", projects: 4, places: 2, budget: 0.214, name: "Cable car cabin", lent: true, says: [/CHF/, /90'000” under Budget \(USD\) is not in USD and was left out|2 cells under Budget \(USD\): not in USD, left out/] },
  { n: 14, file: "14-thin.csv", projects: 4, places: 2, budget: 0.1415, name: "Source separation bins", lent: true, says: [/“Elmwood” is a line with totals/, /“4 projects” is a line with totals/, /“Approved by Ben Orr” is a note/] },
  { n: 15, file: "15-unicode.txt", projects: 2, places: 1, budget: 0.1155, name: "Café kitchen",
    then: (T) => { const p = T.projects.find((x) => x.code === "K-1"); return [p.end_date === "2026-12-18" && p.pct_complete === 25 && p.actual_cost === 21000 * USD, `kitchen: ${p.end_date}, ${p.pct_complete}%, ${p.actual_cost}`]; } },
  { n: 16, file: "16-no-starts.csv", projects: 4, places: 1, budget: 0.317, name: "Crusher belt", lent: true,
    says: [/1 project with work done counts as started on its planned start/, /3 projects with work done have no planned start that has passed, so they count as started on the release of the budget \(1\), on the planned finish \(1\) and today \(1\)/],
    then: (T) => [["2026-07-06", "2026-09-11", null, "2026-07-20"].every((d, i) => (d || new Date().toISOString().slice(0, 4)) && (!d || T.projects.find((p) => p.code === `Q-${i + 1}`).actual_start_date === d)), `starts: ${T.projects.map((p) => p.code + " " + p.actual_start_date)}`] },
  { n: 17, file: "17-french.csv", projects: 3, places: 2, budget: 0.4100005, name: "Ascenseur du musée",
    then: (T) => [T.projects.map((p) => p.workflow_stage).join() === "approved,closed,identified", `stages: ${T.projects.map((p) => p.workflow_stage)}`] },
  { n: 18, file: "18-store-list.csv", refused: /No projects were found in this file/ },
  { n: 19, file: "19-no-results.xlsx", refused: /formulas without their results/ },
];
const PAGES = "cmd,proj,camp,perf,risks,cashflow,schedule,reports,review,aistudio,upd,photowall,team,past,allprojects,sap,inventory,benefits,achievements,goals,users,log,set".split(",");
// These pages keep the sample (earlier years, SAP, purchases …) under the mark "Sample records".
const MARKED = new Set(["past", "allprojects", "sap", "inventory", "benefits", "achievements", "goals"]);
const names = seed.projects.map((p) => p.name).filter((n) => n.length > 9);

const srv = http.createServer((q, r) => { if (/^\/(\?|$)/.test(q.url)) { r.writeHead(200, { "content-type": "text/html" }); r.end(html); } else { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
let bad = 0, good = 0;
const check = (ok, what) => { if (ok) good++; else { bad++; console.log("   FAIL " + what); } return ok; };

async function run(list, phone, last) {
  const t0 = Date.now(), ctx = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) }), errs = [], outside = new Set();
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.add(u.slice(0, 120)); return rt.abort(); });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  pg.on("console", (m) => { if (m.type() === "error" && !/GL Driver|GroupMarker|swiftshader|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  const ready = async () => { await pg.waitForFunction(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply"), null, { timeout: 45000 }); await pg.waitForTimeout(500); };
  const go = async (page) => { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, page); await pg.waitForTimeout(700); };
  const text = () => pg.evaluate(() => document.body.innerText);
  const count = (t, js = "true") => pg.evaluate(([t, js]) => (window.__DEMO__.tables[t] || []).filter(new Function("r", "return " + js)).length, [t, js]);
  if (list.currency) await ctx.addInitScript((c) => { try { localStorage.setItem("cpp-demo-brand", JSON.stringify({ currency: c })); } catch { /* a frame */ } }, list.currency);
  await pg.goto(base + "?role=pmo"); await ready();
  const before = await pg.evaluate(() => JSON.stringify(window.__DEMO__.tables.projects));

  // the window
  await go("proj");
  await pg.evaluate(() => { window.__DEMO__.wantsImport = true; window.dispatchEvent(new Event("demo-import")); });
  await pg.locator('input[type="file"]').last().setInputFiles(HERE + "files/" + list.file);
  if (list.refused) {   // no list of projects: a clear sentence, and nothing changes
    const said = await pg.getByText(list.refused).first().waitFor({ timeout: 20000 }).then(() => true, () => false); await pg.waitForTimeout(400);
    check(said && !(await pg.locator('[data-demo-import="preview"]').count()), `${list.file} is not refused with ${list.refused}`);
    check(before === await pg.evaluate(() => JSON.stringify(window.__DEMO__.tables.projects)), "a refused file changed the projects");
    check(!errs.length, `errors: ${errs.slice(0, 3).join(" · ")}`); if (out) await pg.screenshot({ path: `${out}/${list.n}-refused.png` });
    console.log(`${list.file}: refused, ${Math.round((Date.now() - t0) / 1000)} s`); return ctx.close();
  }
  await pg.waitForSelector('[data-demo-import="preview"]', { timeout: 20000 });
  if (out) { await pg.waitForTimeout(700); await pg.screenshot({ path: `${out}/${list.n}${phone ? "-phone" : ""}-preview.png` }); }
  if (list.says) {
    for (const more of await pg.locator('[data-demo-import] button', { hasText: /^\d+ more$/ }).all()) await more.click().catch(() => {});
    const said = (await pg.locator('[data-demo-import="preview"]').innerText()).replace(/\u2060/g, "");
    for (const re of list.says) check(re.test(said), `the preview does not say ${re}`);
  }
  await pg.getByRole("button", { name: /^Import \d/ }).click();
  await pg.waitForSelector("[data-import-done]", { timeout: 60000 });
  const done = await pg.locator("[data-import-done]").innerText(); check(!/object|undefined|NaN/.test(done) && (!list.lent || /Nadia Fairweather from the sample stands in/.test(done)), `the last step says: ${done.slice(0, 200)}`);
  await pg.getByRole("button", { name: "Open the dashboard" }).click(); await pg.waitForTimeout(1200);

  // the tables
  const { n, budget, sites, managers } = await pg.evaluate(() => { const t = window.__DEMO__.tables; return { n: t.projects.length, budget: t.projects.reduce((s, p) => s + (+p.df_recommended_amount || 0), 0), sites: new Set(t.projects.map((p) => p.campus).filter(Boolean)).size, managers: new Set(t.project_assignments.map((a) => a.user_id)).size }; });
  if (list.projects) check(n === list.projects, `${n} projects, expected ${list.projects}`);
  if (list.places) check(sites === list.places, `${sites} places, expected ${list.places}`);
  if (list.budget) { const usd = budget / USD / 1e6; check(Math.abs(usd - list.budget) < 0.002, `budget ${usd.toFixed(4)}M, expected ${list.budget}M`); }
  for (const t of ["project_risks", "comments", "epdd_pdds", "board_reports", "project_attachments", "carry_forward_projects"]) check(await count(t) === 0 || t === "carry_forward_projects", `rows left in ${t}`);
  check(await count("project_metrics") === n, "metrics do not match the projects");

  if (list.then) { const [ok, what] = list.then(await pg.evaluate(() => ({ projects: window.__DEMO__.tables.projects }))); check(ok, what); }

  // every page
  const sideways = [], talks = [], empty = [];
  for (const page of PAGES) {
    await go(page);
    const body = await text();
    if (MARKED.has(page)) check(await pg.locator("[data-sample-mark]").count() === 1, `no "Sample records" mark on ${page}`);
    else { const hit = names.filter((x) => body.includes(x)); if (hit.length) talks.push(`${page}: ${hit.slice(0, 3).join(", ")}`); }
    if (/NaN|undefined|Infinity|Invalid Date/.test(body)) empty.push(`${page}: ${body.match(/.{0,30}(NaN|undefined|Infinity|Invalid Date).{0,20}/)[0]}`);
    if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) sideways.push(page);
    if (page === "proj" && list.name && !phone) check(body.includes(list.name), `"${list.name}" is not on Projects`);
    if (page === "cmd") check(new RegExp(`\\b${n} projects?\\b`).test(body), `the dashboard does not say ${n} projects`);
    if (page === "cmd" || page === "cashflow") { const told = await pg.evaluate(() => window.__DEMO__.tables.projects.some((p) => p.budget_release_date && Number(p.amount_released) > 0)); check(told || !/well behind plan|Behind plan · /i.test(body), `${page} calls a list without releases behind its plan`); check(!/\b1 (?:projects|proposals|months|days)\b/.test(body), `"${body.match(/\b1 (?:projects|proposals|months|days)\b/)?.[0]}" on ${page}`); }
    if (out && (!phone || ["cmd", "proj", "perf", "cashflow"].includes(page))) await pg.screenshot({ path: `${out}/${list.n}${phone ? "-phone" : ""}-${page}.png` });
  }
  check(!talks.length, `sample projects still named on ${talks.join(" · ")}`);
  check(!empty.length, `broken words on ${empty.join(" · ")}`);
  check(!sideways.length, `sideways scrolling on ${sideways.join(", ")}`);
  const unanswered = await pg.evaluate(() => window.__DEMO__.unhandled.map((x) => `${x.method} ${x.path}`.slice(0, 120)));
  check(!unanswered.length, `unanswered: ${unanswered.join(" · ")}`);

  // search
  if (!phone) {
    await go("cmd"); await pg.keyboard.press("Control+k"); await pg.waitForTimeout(500); await pg.keyboard.type("lab"); await pg.waitForTimeout(700);
    const found = await text();
    const wrong = [found.match(/.*All years.*/i)?.[0], ...names.filter((x) => found.includes(x))].filter(Boolean);
    check(!wrong.length, `search finds the sample: ${wrong.slice(0, 3).join(", ")}`); await pg.keyboard.press("Escape");
  }

  // a project page, a reload, the project manager
  await pg.evaluate(() => window.__DEMO__.openProject(window.__DEMO__.tables.projects[0].id)); await pg.waitForTimeout(1000);
  check((await text()).includes(await pg.evaluate(() => window.__DEMO__.tables.projects[0].name)), "the project page does not open");
  await pg.reload(); await ready();
  check(await count("projects") === n, "the list is gone after a reload");

  // the portal's own "Export", read again: everything known, nothing changed
  const exportedAgain = async (what) => {
    await go("proj"); await pg.waitForTimeout(600);
    const [saved] = await Promise.all([pg.waitForEvent("download"), pg.getByRole("button", { name: /^Export/ }).first().click()]);
    await pg.evaluate(() => { window.__DEMO__.wantsImport = true; window.dispatchEvent(new Event("demo-import")); });
    await pg.locator('input[type="file"]').last().setInputFiles({ name: "exported.xlsx", mimeType: "application/octet-stream", buffer: fs.readFileSync(await saved.path()) });
    await pg.waitForSelector('[data-demo-import="preview"]'); await pg.waitForTimeout(500);
    const said = (await pg.locator('[data-demo-import="preview"]').innerText()).replace(/\n+/g, " | "), tiles = ["Added", "Updated", "To check"].map((x) => said.match(new RegExp(`${x} \\| (\\d+)`))?.[1]).join("/");
    check(tiles === "0/0/0", `${what}, exported and read again: added/updated/to check ${tiles} · ${said.match(/Please check.{0,160}/)?.[0] || ""}`);
    await pg.keyboard.press("Escape"); await pg.waitForTimeout(300);
  };
  if (list.n === 1 && !phone) await exportedAgain(list.file);

  if (managers || list.lent) {
    await pg.goto(base + "?role=project_manager"); await ready(); await go("proj"); await pg.waitForTimeout(600);
    const seen = await pg.evaluate(() => { const t = window.__DEMO__.tables, mine = new Set(t.project_assignments.map((a) => a.project_id)); return t.projects.some((p) => mine.has(p.id) && document.body.innerText.includes(p.name)); });
    check(seen, "the project manager sees no project of the list");
    await pg.goto(base + "?role=pmo"); await ready();
  }

  if (last) {
    const restored = async () => (await pg.evaluate(() => JSON.stringify(window.__DEMO__.tables.projects))) === before;
    await go("log");
    await pg.getByRole("button", { name: /^Bring back the \d+ projects/ }).first().click(); await pg.waitForTimeout(400);
    const yes = pg.getByRole("button", { name: /^(Bring (them|it) back|Restore|Yes)/ }); if (await yes.count()) await yes.first().click();
    await pg.waitForTimeout(3500);
    check(await restored(), "the snapshot does not bring the same projects back");
    check(await count("board_reports") === seed.board_reports.length && await count("project_risks") === seed.project_risks.length, "reports or risks did not come back");
    await pg.evaluate(() => window.__DEMO__.reset()); await pg.waitForTimeout(3000);
    await pg.goto(base + "?role=pmo"); await ready();
    check(await restored(), "Reset demo does not bring the sample back");
    await exportedAgain("the sample");
  }
  check(!errs.length, `errors: ${[...new Set(errs)].slice(0, 4).join(" · ")}`);
  check(!outside.size, `requests to other addresses: ${[...outside].join(", ")}`);
  console.log(`${list.file} ${phone ? "phone" : "computer"}: ${n} projects, ${sites} places, ${managers} managers, ${Math.round((Date.now() - t0) / 1000)} s`);
  await ctx.close();
}

const only = arg("only", ""), lists = LISTS.filter((l) => !only || only.split(",").includes(String(l.n))), phones = arg("phone", "2").split(",");
for (const l of lists) await run(l, false, l === lists.filter((x) => !x.refused).at(-1)).catch((e) => check(false, `${l.file}: ${String(e).slice(0, 300)}`));
for (const l of LISTS.filter((l) => phones.includes(String(l.n)))) await run(l, true, false).catch((e) => check(false, `${l.file} on a phone: ${String(e).slice(0, 300)}`));
await b.close(); srv.close();
console.log(`${good} checks passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
