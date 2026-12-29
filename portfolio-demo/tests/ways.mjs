// Moving around as a browser is used:   tests/slot.sh node tests/ways.mjs [dist/index.html] [tests/out/ways]
// The Back button (page, project, window, tour), the name of the tab, reloading, two tabs with two people, the keyboard alone,
// site data blocked, high contrast, no movement, a visitor in another time zone.
import { chromium } from "./pw.mjs"; import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const [a, c] = process.argv.slice(2).filter((x) => !x.startsWith("--")), HERE = new URL("./", import.meta.url).pathname;
const buf = fs.readFileSync(a || HERE + "../dist/index.html"), out = c || HERE + "out/ways"; fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { if (!/^\/(\?|$)/.test(q.url)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": "text/html" }); r.end(buf); });
await new Promise((ok) => srv.listen(0, ok)); const base = `http://localhost:${srv.address().port}/`;
let pass = 0, fail = 0; const ok = (yes, m) => { yes ? pass++ : fail++; console.log(`${yes ? "PASS" : "FAIL"} ${m}`); };
const errs = [], watch = (pg) => { pg.on("pageerror", (e) => errs.push(String(e).slice(0, 220))); pg.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 220))); return pg; };
const inside = async (pg) => { await pg.waitForFunction(() => window.__DEMO__?.nav && document.documentElement.dataset.front === "in", null, { timeout: 60000 }); await pg.waitForTimeout(700); };
const at = (pg) => pg.evaluate(() => { const v = window.__DEMO__.view || {}; return { page: v.page, project: v.projectId || null, title: document.title, len: history.length, role: window.__DEMO__.role, focus: `${document.activeElement?.tagName}:${(document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").trim().slice(0, 40)}`, dialog: [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).length }; });
const go = async (pg, page) => { await pg.evaluate((p) => window.__DEMO__.nav.setPage(p), page); await pg.waitForTimeout(700); };
const b = await chromium.launch();
const only = process.argv.find((x) => x.startsWith("--only="))?.slice(7).split(","), part = async (n, f) => { if (only && !only.includes(n)) return; try { await f(); } catch (e) { ok(false, `${n}: ${String(e).split("\n")[0].slice(0, 200)}`); } };

for (const [tag, o] of [["computer", { viewport: { width: 1366, height: 800 } }], ["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) await part("back", async () => {
  const ctx = await b.newContext(o), pg = watch(await ctx.newPage()); await pg.goto(base + "?role=pmo"); await inside(pg);
  let s = await at(pg); ok(s.page === "cmd" && /·/.test(s.title), `${tag}: starts on the dashboard (${s.title})`);
  await go(pg, "proj"); s = await at(pg); ok(/^Projects · /.test(s.title), `${tag}: the tab is called "${s.title}"`);
  const id = await pg.evaluate(() => window.__DEMO__.projectId("ET.272010-05"));
  await pg.evaluate((id) => window.__DEMO__.openProject(id), id); await pg.waitForTimeout(900); s = await at(pg);
  ok(s.project && !/^Projects · /.test(s.title), `${tag}: a project is open (${s.title.slice(0, 50)})`);
  await pg.goBack(); await pg.waitForTimeout(900); s = await at(pg); ok(s.page === "proj" && !s.project, `${tag}: Back closes the project (${s.page}, ${s.project})`);
  await go(pg, "risks"); await pg.goBack(); await pg.waitForTimeout(800); s = await at(pg); ok(s.page === "proj", `${tag}: Back goes to the page before (${s.page})`);
  await pg.goForward(); await pg.waitForTimeout(800); s = await at(pg); ok(s.page === "risks", `${tag}: Forward works (${s.page})`);
  await pg.goBack(); await pg.waitForTimeout(700);
  // a window
  await pg.locator('[data-demo="more"]').click(); await pg.waitForTimeout(300); await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  await pg.evaluate(() => window.__DEMO__.openTour?.()); await pg.waitForTimeout(900); s = await at(pg);
  if (s.dialog) { const was = s.page; await pg.goBack(); await pg.waitForTimeout(900); s = await at(pg); ok(s.page === was && !s.dialog, `${tag}: Back closes a window and stays on the page (${s.page}, ${s.dialog} open)`); }
  // reload keeps the place
  await go(pg, "cashflow"); await pg.reload(); await inside(pg); s = await at(pg); ok(s.page === "cashflow", `${tag}: a reload keeps the page (${s.page})`);
  await pg.evaluate((id) => window.__DEMO__.openProject(id), id); await pg.waitForTimeout(700); await pg.reload(); await inside(pg); s = await at(pg); ok(!!s.project, `${tag}: and the project (${s.project})`);
  await pg.screenshot({ path: `${out}/reload-${tag}.png` });
  // out of the demo from the first page only
  for (let i = 0; i < 14 && pg.url().startsWith(base); i++) { await pg.goBack({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(160); }
  ok(!pg.url().startsWith(base), `${tag}: Back leaves the demo in the end (${pg.url()})`); await ctx.close();
});

await part("tabs", async () => {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } }), one = watch(await ctx.newPage()); await one.goto(base + "?role=pmo"); await inside(one);
  const two = watch(await ctx.newPage()); await two.goto(base + "?role=manager"); await inside(two);
  ok((await at(one)).role === "pmo" && (await at(two)).role === "project_manager", "two tabs: two people side by side");
  await one.bringToFront(); await one.reload(); await inside(one); ok((await at(one)).role === "pmo", "two tabs: each keeps its person after a reload");
  const add = (pg, title) => pg.evaluate(async (title) => (await fetch("https://api.demo.invalid/rest/v1/pmo_tasks", { method: "POST", headers: { "content-type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ list: "pmo_todo", title, priority: "normal" }) })).status, title);
  const has = (pg, title) => pg.evaluate((t) => window.__DEMO__.tables.pmo_tasks.some((x) => x.title === t), title);
  await two.goto(base + "?role=pmo"); await inside(two);   // only the office may write tasks
  const made = await add(one, "from the first tab"); ok(made === 201, `two tabs: the first one writes (${made})`); await one.waitForTimeout(900); ok(await has(two, "from the first tab"), "two tabs: what one saves, the other has");
  await add(two, "from the second tab"); await two.waitForTimeout(900); ok((await has(one, "from the second tab")) && (await has(two, "from the first tab")), "two tabs: both keep both");
  const three = watch(await ctx.newPage()); await three.goto(base + "?role=pmo"); await inside(three); ok((await has(three, "from the first tab")) && (await has(three, "from the second tab")), "two tabs: a third one has both");
  await one.evaluate(() => localStorage.removeItem("cpp-demo-data")); await two.waitForTimeout(500); ok(!(await has(two, "from the first tab")), "two tabs: a reset in one is a reset in the other");
  await ctx.close();
});

await part("keys", async () => {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } }), pg = watch(await ctx.newPage()); await pg.goto(base + "?role=pmo"); await inside(pg);
  await pg.evaluate(() => document.activeElement?.blur()); await pg.keyboard.press("Tab"); let s = await at(pg); ok(/Skip to the page/.test(s.focus), `keyboard: the first stop is the skip link (${s.focus})`); await pg.screenshot({ path: `${out}/skip.png` });
  await pg.keyboard.press("Enter"); ok(await pg.evaluate(() => document.activeElement?.id === "dm-page"), "keyboard: it goes to the page");
  await go(pg, "proj"); const name = pg.locator('[role="link"][data-key]').first(); await name.focus(); await pg.keyboard.press("Enter"); await pg.waitForTimeout(900); s = await at(pg); ok(!!s.project, `keyboard: Enter on a project's name opens it (${s.title.slice(0, 40)})`);
  await pg.goBack(); await pg.waitForTimeout(700); const sort = pg.locator('[data-key][aria-label^="Sort by"]').first(); await sort.focus(); await pg.keyboard.press("Enter"); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => [...document.querySelectorAll("th[aria-sort]")].some((t) => t.getAttribute("aria-sort") !== "none")), "keyboard: a heading sorts, and says so");
  await go(pg, "cmd"); const card = pg.locator('[data-key][aria-label*="show the projects"]').first(); ok(await card.count() > 0, "keyboard: cards can be reached"); if (await card.count()) { await card.focus(); await pg.keyboard.press(" "); await pg.waitForTimeout(700); ok(await pg.locator('[data-key][aria-label*="the projects are shown"]').count() > 0, "keyboard: Space opens a card's list"); }
  // the assistant holds the focus while it is open, and gives it back
  const bot = pg.locator('button[aria-label*="ssistant"]').last(); await bot.focus(); await pg.keyboard.press("Enter"); await pg.waitForTimeout(1200); s = await at(pg);
  if (s.dialog) { for (let i = 0; i < 30; i++) await pg.keyboard.press("Tab"); ok(await pg.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')), "keyboard: Tab stays inside the open window"); await pg.keyboard.press("Escape"); await pg.waitForTimeout(1300); s = await at(pg); ok(!s.dialog && /ssistant/.test(s.focus), `keyboard: closed, the focus is back on its button (${s.focus})`); } else ok(false, "keyboard: the assistant opens");
  const bare = await pg.evaluate(async () => { const o = []; for (const p of ["cmd", "proj", "risks", "inventory", "allprojects", "past", "goals", "set", "log", "schedule"]) { window.__DEMO__.nav.setPage(p); await new Promise((r) => setTimeout(r, 900)); for (const e of document.querySelectorAll('button,select,input:not([type=hidden]),textarea,[role=combobox]')) { if (!e.getClientRects().length) continue; const n = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.title || e.innerText?.trim() || e.placeholder || [...(e.labels || [])].map((l) => l.innerText).join(" ") || e.querySelector("img[alt]")?.alt; if (!n) o.push(`${p}: ${e.outerHTML.slice(0, 90)}`); } } return o; });
  ok(!bare.length, `keyboard: every control has a name (${bare.length}) ${bare.slice(0, 3).join(" | ")}`); await ctx.close();
});

await part("blocked", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ways-")); fs.mkdirSync(dir + "/Default", { recursive: true }); fs.writeFileSync(dir + "/Default/Preferences", JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 } } }));
  const ctx = await createRequire(import.meta.url)("playwright").chromium.launchPersistentContext(dir, { viewport: { width: 1366, height: 800 } }), pg = watch(ctx.pages()[0] || (await ctx.newPage())), n = errs.length; await pg.goto(base);
  const shut = await pg.evaluate(() => { try { return Object.getOwnPropertyDescriptor(Window.prototype, "localStorage") ? "own" : typeof localStorage.length; } catch (e) { return e.name; } }); console.log("     localStorage:", shut);
  await pg.locator('.dm-role[data-role="project_manager"]').click({ timeout: 30000 }); await pg.locator('[data-start="explore"]').click({ timeout: 30000 }); await inside(pg); let s = await at(pg); ok(s.role === "project_manager", `site data blocked: the demo opens (${s.role}, ${s.page})`);
  await go(pg, "proj"); await pg.reload(); await inside(pg).catch(() => {}); s = await at(pg).catch(() => ({})); ok(!!s.page, `site data blocked: a reload works too (${s.page}, ${s.role})`); ok(errs.length === n, `site data blocked: no errors (${errs.slice(n, n + 2).join(" | ")})`); await pg.screenshot({ path: `${out}/blocked.png` }); await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
});

await part("zones", async () => {
  const seen = {}; for (const z of ["America/Los_Angeles", "Asia/Karachi", "Pacific/Auckland"]) { const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, timezoneId: z }), pg = watch(await ctx.newPage()); await pg.goto(base + "?role=pmo"); await inside(pg); const t = {};
    for (const p of ["log", "upd", "review", "past", "goals"]) { await go(pg, p); await pg.waitForTimeout(2200); /* figures count up first */ t[p] = await pg.evaluate(() => document.getElementById("dm-page").innerText.replace(/\b(?:just now|\d+ ?(?:min|sec|hour|h|m|s)\w* ago)\b/g, "").replace(/\s+/g, " ").slice(0, 6000)); } seen[z] = t; await ctx.close(); }
  const [x, y, w] = Object.values(seen); for (const p of Object.keys(x)) { let i = 0; while (i < x[p].length && x[p][i] === y[p][i] && w[p][i] === y[p][i]) i++; ok(x[p] === y[p] && w[p] === y[p], `time zones: ${p} reads the same everywhere${x[p] === y[p] && w[p] === y[p] ? "" : `: "${x[p].slice(i - 30, i + 40)}" / "${y[p].slice(i - 30, i + 40)}" / "${w[p].slice(i - 30, i + 40)}"`}`); }
});

await part("contrast", async () => {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 }, forcedColors: "active", reducedMotion: "reduce" }), pg = watch(await ctx.newPage()); await pg.goto(base); await pg.waitForTimeout(1500);
  const o = await pg.evaluate(() => [...document.querySelectorAll('.f-card')].map((e) => [e.getAttribute("aria-checked"), getComputedStyle(e).outlineStyle, getComputedStyle(e).outlineWidth])); ok(o.some(([c, s]) => c === "true" && s === "solid") && o.filter(([c]) => c !== "true").every(([, s]) => s !== "solid"), `high contrast: the choice is outlined (${JSON.stringify(o.slice(0, 3))})`);
  await pg.screenshot({ path: `${out}/contrast.png` }); await pg.locator('[data-start="explore"]').click(); await inside(pg); await go(pg, "goals"); await pg.waitForTimeout(500);
  const run = await pg.evaluate(() => document.getAnimations().filter((x) => x.playState === "running" && x.effect?.getTiming().iterations === Infinity).map((x) => x.animationName)); ok(!run.length, `no movement: nothing keeps moving on PMO Workspace (${[...new Set(run)].join(", ")})`); await ctx.close();
});
ok(!errs.length, `no errors in the console (${errs.length}) ${errs.slice(0, 3).join(" | ")}`);
await b.close(); srv.close(); console.log(`\nways: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
