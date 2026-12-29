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

const TODAY = /In this demo today is 15 October 2026: late and due are judged from that day\./;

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
    says: [/2 rows carry the ID W-04: rows 5 and 7\. Both are kept/, /Row 8: “\(12,000\)” under Budget is below zero and is read as 0/, /Row 9: the finish \(1 Mar 2027\) is before the start/, /Not used: the amounts under “Contingency”/, /No column was recognised as project manager\. “Project manager \(sample\)” stands in/],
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
    not: /counts? as started/,       // no day of a start is made up: the % complete says that a project is under way
    then: (T) => [T.projects.every((p) => !p.actual_start_date), `starts that the list does not give: ${T.projects.map((p) => p.code + " " + p.actual_start_date)}`] },
  { n: 17, file: "17-french.csv", projects: 3, places: 2, budget: 0.4100005, name: "Ascenseur du musée",
    then: (T) => [T.projects.map((p) => p.workflow_stage).join() === "approved,closed,identified", `stages: ${T.projects.map((p) => p.workflow_stage)}`] },
  { n: 18, file: "18-store-list.csv", refused: /No projects were found in this file/ },
  { n: 19, file: "19-no-results.xlsx", refused: /formulas without their results/ },
  // what a builder calls it; what was paid is also what it has cost; "Owner" with companies in it is the client
  { n: 20, file: "20-builder.xlsx", projects: 4, places: 3, budget: 9.63, name: "Tilt-wall warehouse", use: [["Crew van", "Project name", false], ["Crew van", "Region", true]],
    says: [/“Paid to Date” also serves as the actual cost/, /columns read/],
    then: (T) => { const p = T.projects.find((x) => x.code === "B-01"); return [p.actual_cost === p.payments_made && p.payments_made > 0 && p.start_date === "2026-06-15" && p.end_date === "2027-03-12" && Number(p.pct_complete) === 40 && T.projects.every((x) => x.segments?.name || x.segment_id) && T.managers.join() === "Linh Tran,Rosa Delgado,Tom Boone", `the builder's list is read as ${JSON.stringify([p.actual_cost, p.payments_made, p.start_date, p.end_date, p.pct_complete, p.segment_id, T.managers])}`]; },
    project: ["B-04", /Earned value starts with the first reported progress/, /no progress reported yet/, /CPI\s*\n?\s*0\.000/],
    pages: { cmd: [/of released funds paid|payments/i, /not recommended by/i] } },
  // no dates and no payments: nobody is healthy, on schedule or 0% paid; and the exact total leaves nothing over
  { n: 21, file: "21-no-dates.csv", projects: 4, places: 2, budget: 150.1029, name: "Bridge deck",
    says: [/No column was recognised as planned start, planned finish or payments made\. What is not in the list is shown as not known, never as 0\./, /“Boss” holds the names of people and is read as the project manager/],
    then: (T) => [T.managers.join() === "Ines Falk,Omar Reyes", `the column “Boss” gives ${T.managers.join()}`], project: ["Pump house", /No planned dates/, /no progress reported yet/, /0\.000|On Schedule/],
    asks: [["What is late?", /not known: the list has no planned dates/, /No project/], ["Are we on schedule?", /not known: the list has no planned dates/, /0 are on schedule/], ["How much has been paid?", /does not say how much is paid/, /USD 0/], ["What is released but not yet paid?", /not known|no payments/, /USD 0/], ["How is the portfolio doing?", /the schedule is not known/i, /\b0 paid|on schedule/],
      ["Which projects have not been paid?", /does not say how much is paid/, /nothing paid/], ["Tell me about Bridge deck", /50% complete\./, /on schedule|0% of its time/], ["Is Bridge deck on schedule?", /not known: the list has no planned dates/, /has not started/], ["What is due this month?", /not known/, /0 projects/]],
    pages: { cmd: [/Cost on plan[\s\S]*without planned dates the schedule is not known[\s\S]*Not in your list/, /Healthy(?! *\n?Cost)|on schedule;|% of released funds paid|100% of released|not recommended by|on its plan/i], perf: [/schedule not known|no planned dates/, /\b0 delayed/], camp: [/schedule not known, the list has no planned dates/, /0 of \d active projects on schedule/] } },
  // the last lists (22 to 31): how builders, hospitals, universities and towns write theirs. "late" is the one count of late projects on every page
  { n: 22, file: "22-us-job-log.xlsx", name: null, late: true, noBilled: true, says: [TODAY] },
  { n: 24, file: "24-hospital-rag.csv", projects: 25, places: 3, late: 6, noReleased: true, outside: true, says: [TODAY, /“RAG” is your list’s own mark/, /No column was recognised as released budget or payments made/, /3 sites:/], not: /new sites|3 new/ },
  { n: 26, file: "26-gulf.csv", projects: 34, places: 4, late: true, says: [TODAY, /4 sites: Zone North/] },
  { n: 28, file: "28-unguessable.xlsx", late: true, use: [["Pot 2", "Budget released", true]] },
  { n: 29, file: "29-uk-contractor.csv", noDays: true, projects: 22, places: 4, late: 5, outside: true, says: [TODAY, /4 sites: Westhaven/] },
  { n: 30, file: "30-it-rollout.csv", projects: 20, late: 5, noReleased: true, outside: true, says: [TODAY, /“RAG” is your list’s own mark/] },
  { n: 31, file: "31-municipality.csv", projects: 24, places: 6, late: 0, noReleased: true, says: [TODAY, /Not used: the amounts under “Balance”\. You can use it as released budget or payments made/], not: /no column for it/,
    pages: { cashflow: [/Every month carries the same, .* each budget is spread evenly over FY 2026-27/, /Peak ·|heaviest/] } },
  { n: 32, file: "32-no-budget.csv", projects: 4, budget: 0.785, noBudget: true, late: true, noReleased: true },
  // the last builder's five: no % complete, two finish dates, managers under headings of their own, status words the visitor corrects ("words")
  { n: 33, file: "33-developer.xlsx", projects: 16, places: 6, budget: 248.54, late: 6, noReleased: true, name: "Mill Yard Lofts", says: [TODAY], not: /No column was recognised as project manager/ },
  { n: 34, file: "34-roads.xlsx", projects: 16, late: true, name: "Nyali bridge deck replacement", says: [/“Revised completion” counts where it is filled \(2 projects\), else “Original completion” \(14 projects\)/] },
  { n: 35, file: "35-hotels.xlsx", projects: 18, places: 6, budget: 26.16, late: 7, name: "Biomass boiler", says: [TODAY], not: /No column was recognised as project manager/ },
  { n: 36, file: "36-schools.xlsx", projects: 17, budget: 10.654, late: 0, noReleased: true, lent: true, name: "Meadow Lane - windows", says: [/No column was recognised as project manager\. “Project manager \(sample\)” stands in/], words: [["snagging", "running", "done"], ["not started", "not_started", "waiting"]] },
  { n: 37, file: "37-it-german.csv", projects: 16, places: 4, late: 4, noReleased: true, name: "Kundenportal 2.0", says: [/Amounts are in CHF/], words: [["läuft", "running", ""]] },
  // two columns with names of people: it asks; a word nobody knows, one given up, one on hold
  { n: 38, file: "38-words.csv", projects: 9, places: 3, name: "Sludge press", late: true, says: [/“Buddy” and “Kahuna” hold names of people\. Which one is the project manager\?/, /“Blue phase” under State of play is not a known value/, /“Cancelled” under State of play says that this project was given up/, /“Forecast finish” counts where it is filled \(2 projects\)/],
    words: [["Second fix", "running", ""], ["Practical completion", "done", ""], ["Awarded, not commenced", "not_started", ""], ["On hold", "", ""], ["Blue phase", "", "running"]], use: [["Kahuna", "Project manager", true]], then: (T) => [T.managers.join() === "Marcus Hale,Owen Fitch", `managers: ${T.managers.join()}`] },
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

/** One count of late projects everywhere; what the list does not say is never 0; what falls outside the year is said. */
async function figures(pg, list, go, text) {
  const own = await pg.evaluate(() => window.__DEMO__.tables.project_metrics.filter((r) => r.portfolio === "capex" && r.workflow_stage === "approved" && r.schedule_flag === "delayed").length), first = (t, re) => t.match(re)?.[1];
  if (typeof list.late === "number") check(own === list.late, `${own} late projects, expected ${list.late}`);
  const all = {}; for (const page of ["cmd", "perf", "camp", "cashflow"]) { await go(page); if (list.noReleased && page !== "perf") await pg.waitForFunction(() => /not in your list/i.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {}); all[page] = await text(); }      // a busy machine needs a moment longer
  await go("reports"); await pg.getByRole("button", { name: /^New (monthly )?report/i }).first().click(); await pg.waitForTimeout(600);
  await pg.getByRole("button", { name: /^(Create|Make|Draft|Build)/ }).last().click().catch(() => {}); await pg.waitForFunction(() => /How to read this report/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(500); all.reports = await text();
  if (list.late !== undefined && own) for (const [page, re] of [["cmd", /\b(\d+) delayed\b/], ["perf", /\b(\d+) delayed\b/], ["camp", /\b(\d+)(?: delayed\b| of \d+ active projects past the planned finish)/], ["reports", /Behind the plan, (\d+) projects?/]]) check(first(all[page], re) === String(own), `late on ${page}: ${first(all[page], re)}, in the tables ${own}`);
  if (list.outside) for (const page of ["cashflow", "reports"]) check(/of the plan falls outside FY 2026-27/.test(all[page]), `${page} does not say what falls outside the year`);
  if (list.noDays) check(/Your list gives no release dates, so only the plan is drawn/.test(all.reports) && !/Oct 2026\s+(?:[\d.]+[KMB]?\s+)?0\b/.test(all.reports), "the report says nothing was released in months the list gives no release date for");
  if (list.noBilled || list.noReleased) check((await pg.evaluate(() => window.__DEMO__.tables.projects.every((p) => p.amount_released == null))) === !!list.noReleased, "the released amounts are not read as the list says");
  if (list.noReleased) for (const [page, t] of Object.entries(all)) {
    const own = page === "reports" ? t.split("Projects from earlier fiscal years")[0] : t.replace(/TODAY'S BRIEFING[\s\S]{0,260}/i, "");
    check(/not in your list/i.test(own) || page === "perf", `${page} does not say that the released budget is not in the list`);
    const wrong = own.match(/\b0(?:\.0)?% released|[A-Z]{3} 0 released|released (?:[A-Z]{3} )?0\b(?!\.\d*[1-9])|RELEASED(?: TO DATE)?\s+(?:[A-Z]{3}\s+)?0\b/i)?.[0]; check(!wrong, `${page} says “${wrong}” of a list without released amounts`);
  }
}

async function run(list, phone, last) {
  const t0 = Date.now(), ctx = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) }), errs = [], outside = new Set();
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.add(u.slice(0, 120)); return rt.abort(); });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  pg.on("console", (m) => { if (m.type() === "error" && !/GL Driver|GroupMarker|swiftshader|WebGL/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  const ready = async () => { await pg.waitForFunction(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply"), null, { timeout: 45000 }); await pg.waitForTimeout(500); };
  // a page is read once it has stopped changing (figures count up, a busy machine draws late)
  const still = async () => { let was = "", same = 0; for (const t = Date.now(); same < 2 && Date.now() - t < 10000;) { const now = await pg.evaluate(() => (document.querySelector("#root .pmo-skeleton") ? "" : document.getElementById("root")?.innerText || "")); same = now && now === was ? same + 1 : 0; was = now; await pg.waitForTimeout(150); } };
  const go = async (page) => { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, page); await pg.waitForTimeout(400); await still(); };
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
  if (list.not) { const said = await pg.locator('[data-demo-import="preview"]').innerText(); check(!list.not.test(said), `the preview says ${said.match(list.not)?.[0]}`); }
  if (!list.noBudget) {   // what was read is one line; opened, every column can be changed or left out
    const line = pg.locator("[data-import-read]"), shown = pg.locator("[data-import-use]"); check(await line.count() === 1, "no line “n columns read · change”");
    if (await line.count()) { if ((await line.getAttribute("aria-expanded")) === "false") { const few = await shown.count(); await line.click(); await pg.waitForTimeout(200); check(await shown.count() > few, "“change” opens nothing"); }
      for (const o of await shown.all()) { const last = (await o.locator("option").allInnerTexts()).at(-1); if (last !== "Do not use" && (await o.inputValue())) { check(false, `“${await o.getAttribute("data-import-use")}” cannot be left out: ${last}`); break; } } }
  } else {                // no budget in the list: that comes first, with the choice beside it
    const box = () => pg.locator('[data-demo-import="preview"]').innerText(), said = await box(), pick = pg.locator("[data-import-budget-is]");
    check(/Please check\s+No budget column was recognised/.test(said.replace(/\n+/g, " ")), `a list without a budget does not say so first: ${said.match(/Please check[\s\S]{0,120}/)?.[0]}`); check(await pick.count() > 0 && !/%/.test((await pick.allInnerTexts()).map((x) => x.split(" · ")[0]).join()), `offered as the budget: ${(await pick.allInnerTexts()).join(", ")}`);
    if (await pick.count()) { await pick.first().click(); await pg.waitForTimeout(600); check(!/No budget column was recognised/.test(await box()), "the choice of a budget column changes nothing"); }
  }
  for (const [head, label, there] of list.use || []) {   // the visitor says what a column is; the preview follows
    const box = pg.locator(`[data-import-use="${head}"]`), could = await box.locator("option").allInnerTexts(); check(could.includes(label) === there, `“${head}” ${there ? "cannot" : "can"} be used as ${label}: ${could.join(", ")}`);
    if (!there) continue;
    const was = await pg.locator('[data-demo-import="preview"]').innerText(); await box.selectOption({ label }); await pg.waitForTimeout(600);
    const now = await pg.locator('[data-demo-import="preview"]').innerText(); check(now !== was && (await box.inputValue()) !== "", `the preview does not follow “${head}” as ${label}`);
    if (label === "Project manager") check(!/No column was recognised as project manager/.test(now), "the sentence about managers stays although a column was chosen");
    if (out) await pg.screenshot({ path: `${out}/${list.n}${phone ? "-phone" : ""}-used.png` });
  }
  for (const [said, before, after] of list.words || []) {   // the visitor says what a status word means: all rows with it follow, and "As it was read" takes it back
    const box = pg.locator(`[data-import-word="${said}"]`), projects = async () => (await pg.locator("[data-import-projects]").innerText()) + (await pg.locator("[data-import-words]").innerText());
    check((await box.inputValue()) === before, `“${said}” means ${await box.inputValue()}, expected ${before}`);
    if (!after) continue;
    const was = await projects(); await box.selectOption(after); await pg.waitForTimeout(600); const now = await projects(); check((await box.inputValue()) === after && now !== was, `the preview does not follow “${said}” as ${after}`);
    if (out) { await pg.locator("[data-import-words]").scrollIntoViewIfNeeded(); await pg.waitForTimeout(300); await pg.screenshot({ path: `${out}/${list.n}${phone ? "-phone" : ""}-words.png` }); }
    await box.selectOption("read"); await pg.waitForTimeout(600); check((await box.inputValue()) === before && (await projects()) === was, `“As it was read” does not bring “${said}” back`);
  }
  await pg.getByRole("button", { name: /^Import \d/ }).click();
  await pg.waitForSelector("[data-import-done]", { timeout: 60000 });
  const done = await pg.locator("[data-import-done]").innerText(); check(!/object|undefined|NaN/.test(done) && (!list.lent || /“Project manager \(sample\)” stands in for every second project/.test(done)), `the last step says: ${done.slice(0, 200)}`);
  await pg.getByRole("button", { name: "Open the dashboard" }).click(); await pg.waitForTimeout(1200);

  // the tables
  const { n, budget, sites, managers } = await pg.evaluate(() => { const t = window.__DEMO__.tables; return { n: t.projects.length, budget: t.projects.reduce((s, p) => s + (+p.df_recommended_amount || 0), 0), sites: new Set(t.projects.map((p) => p.campus).filter(Boolean)).size, managers: new Set(t.project_assignments.map((a) => a.user_id)).size }; });
  if (list.projects) check(n === list.projects, `${n} projects, expected ${list.projects}`);
  if (list.places) check(sites === list.places, `${sites} places, expected ${list.places}`);
  if (list.budget) { const usd = budget / USD / 1e6; check(Math.abs(usd - list.budget) < 0.002, `budget ${usd.toFixed(4)}M, expected ${list.budget}M`); }
  for (const t of ["project_risks", "comments", "epdd_pdds", "board_reports", "project_attachments", "carry_forward_projects"]) check(await count(t) === 0 || t === "carry_forward_projects", `rows left in ${t}`);
  check(await count("project_metrics") === n, "metrics do not match the projects");

  if (list.then) { const [ok, what] = list.then(await pg.evaluate(() => ({ projects: window.__DEMO__.tables.projects, managers: [...new Set(window.__DEMO__.tables.project_assignments.map((a) => a.user_id))].map((id) => window.__DEMO__.tables.user_profiles.find((u) => u.id === id)?.full_name).sort() }))); check(ok, what); }
  if (!phone) {   // the head at the width of a small laptop: its captions keep clear of the total beside them, in each currency (the longest is tried here)
    await pg.setViewportSize({ width: 1366, height: 768 }); await pg.evaluate(() => window.__DEMO__.nav.setPage("cmd")); await pg.waitForTimeout(900);
    const gap = await pg.evaluate(() => { const box = (q) => { const e = document.querySelector(q), r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, a = box('[data-tour="hero-spi-hint"]'), m = box("[data-hero-money]"), t = box('[data-tour="hero-total"]'); return Math.round(Math.min(m.left, t.left) - a.right); });
    check(gap >= 12, `at 1366 px the captions in the dashboard's head stand ${gap} px from the total`); await pg.setViewportSize({ width: 1440, height: 900 });
  }
  if (list.asks && !phone) for (const [question, yes, no] of list.asks) {   // the assistant says no more than the list does
    const said = await pg.evaluate(async (q) => (await (await fetch("https://api.demo.invalid/functions/v1/ai", { method: "POST", headers: { "content-type": "application/json", Authorization: `Bearer ${JSON.parse(sessionStorage.getItem("pmo_session") || localStorage.getItem("pmo_session")).access_token}` }, body: JSON.stringify({ action: "ask", question: q, history: [] }) })).json()).answer, question);
    check(yes.test(said) && !no.test(said), `“${question}” is answered with “${said}”`);
  }
  if (list.project) {
    const [who, ...words] = list.project; await pg.evaluate((x) => window.__DEMO__.openProject(window.__DEMO__.tables.projects.find((p) => p.code === x || p.name === x).id), who); await pg.waitForTimeout(1000);
    let all = await text(); await pg.getByRole("tab", { name: /^Financials/ }).or(pg.getByRole("button", { name: /^Financials/ })).first().click().catch(() => {}); await pg.waitForTimeout(700); all += "\n" + await text();
    if (!phone) { words.forEach((re, i) => check(re.test(all) === i < words.length - 1, `the page of ${who} ${i < words.length - 1 ? "does not say" : "says"} ${re}: ${all.match(re)?.[0] || ""}`)); if (out) await pg.screenshot({ path: `${out}/${list.n}-project.png` }); }
  }

  if (!phone && (list.late !== undefined || list.noReleased || list.outside || list.noBilled)) await figures(pg, list, go, text);

  // every page
  const sideways = [], talks = [], empty = [];
  for (const page of PAGES) {
    await go(page);
    const body = await text();
    if (MARKED.has(page)) check(await pg.locator("[data-sample-mark]").count() === 1, `no "Sample records" mark on ${page}`);
    else { const hit = names.filter((x) => body.includes(x)); if (hit.length) talks.push(`${page}: ${hit.slice(0, 3).join(", ")}`); }
    if (/NaN|undefined|Infinity|Invalid Date/.test(body)) empty.push(`${page}: ${body.match(/.{0,30}(NaN|undefined|Infinity|Invalid Date).{0,20}/)[0]}`);
    if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) sideways.push(page);
    if (list.pages?.[page]) { const [yes, no] = list.pages[page]; check(yes.test(body), `${page} does not say ${yes}`); check(!no.test(body), `${page} says “${body.match(no)?.[0]}”`); }
    if (page === "proj" && list.name && !phone) check(body.includes(list.name), `"${list.name}" is not on Projects`);
    if (page === "cmd") check(new RegExp(`\\b${n} projects?\\b`).test(body), `the dashboard does not say ${n} projects`);
    if (page === "cmd" || page === "cashflow") { const told = await pg.evaluate(() => window.__DEMO__.tables.projects.some((p) => p.budget_release_date && Number(p.amount_released) > 0)); check(told || !/well behind plan|Behind plan · (?!SPI)/i.test(body), `${page} calls a list without releases behind its plan`); check(!/\b1 (?:projects|proposals|months|days)\b/.test(body), `"${body.match(/\b1 (?:projects|proposals|months|days)\b/)?.[0]}" on ${page}`); }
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
    const seen = await pg.waitForFunction(() => { const t = window.__DEMO__.tables, mine = new Set(t.project_assignments.map((a) => a.project_id)); return t.projects.some((p) => mine.has(p.id) && document.body.innerText.includes(p.name)); }, null, { timeout: 12000 }).then(() => true, () => false);   // a busy machine takes longer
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
