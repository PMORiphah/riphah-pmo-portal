// Portfolio pictures, taken from the built page:   tests/slot.sh node tests/screens.mjs [dist/index.html] [--only cover,looks,desktop,phone]
// Writes screenshots/:
//   cover-1600x1200          the dashboard on a computer and on a phone, with the title: the first picture of the portfolio piece
//   looks-1600x1200          the six looks, each with its own picture of the budget
//   phones-1600x1200         three phones
//   desktop-1 … desktop-9    single screens, 1440 × 900 at 2×        phone-1 … phone-3   390 × 844 at 3×
// Fictional data only, like everything in the demo. The demo bar and the robot in the corner are hidden on the product shots; the
// guided tour keeps them. A full run takes the pictures of earlier versions away.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const ROOT = new URL("../", import.meta.url), plain = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !(all[i - 1] || "").startsWith("--"));
const file = plain[0] || new URL("dist/index.html", ROOT).pathname, OUT = new URL("screenshots/", ROOT).pathname;
const at = process.argv.indexOf("--only"), only = at < 0 ? null : process.argv[at + 1].split(","), want = (k) => !only || only.includes(k);
fs.mkdirSync(OUT, { recursive: true });
if (!only) for (const f of fs.readdirSync(OUT)) fs.rmSync(OUT + f, { force: true });
const html = fs.readFileSync(file), srv = http.createServer((q, r) => { const y = /^\/(\?|$)/.test(q.url); r.writeHead(y ? 200 : 404, { "content-type": "text/html" }); r.end(y ? html : ""); });
await new Promise((ok) => srv.listen(0, ok));
const base = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errs = [], STORY = "ET.272010-05";
const shotOf = async (name, pg, o = {}) => { await pg.screenshot({ path: `${OUT}${name}.png`, timeout: 90000, ...o }); console.log(`  ${name}.png`); };
const wait = (pg, ms) => pg.waitForTimeout(ms);
const noBar = (pg, robot) => pg.addStyleTag({ content: (robot ? "" : '[data-tour="assistant-launcher"]{display:none!important} ') + "#demo-shell{display:none!important} :root{--demo-bar:0px!important} #root{margin-top:0!important} [data-demo-notice]{display:none!important}" });

async function open({ width, height, scale, phone = false, look = "original-dark", role = "pmo", bar = false, robot = false }) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: phone, hasTouch: phone, colorScheme: "dark" });
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); return u.startsWith(base) || /^(data|blob):/.test(u) ? rt.continue() : rt.abort(); });
  await ctx.addInitScript((k) => { try { if (localStorage.getItem("shots")) return; localStorage.setItem("shots", "1"); sessionStorage.setItem("cpp-demo-notice", "pmo,project_manager,guest");
    if (k === "original-light") localStorage.setItem("pmo-mode", "light"); else if (k !== "original-dark") localStorage.setItem("pmo-theme", k); } catch { /* data: frames */ } }, look);
  const pg = await ctx.newPage(); pg.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`${base}?role=${role}`);
  const ready = () => pg.waitForFunction((k) => window.__DEMO__?.nav && document.documentElement.dataset.front === "in" && !document.getElementById("pmo-apply") && (/^original/.test(k) || document.documentElement.getAttribute("data-theme") === k), look, { timeout: 60000 });
  await ready(); await wait(pg, 800); await ready();
  if (!bar) await noBar(pg, robot);
  if (!phone) await pg.mouse.move(2, height - 2);
  await wait(pg, 3500);   // figures have counted up, charts are drawn
  return { ctx, pg };
}
const go = async (pg, page, ms = 2600) => { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, page); await wait(pg, ms); };
const project = async (pg, code, tab, ms = 2600) => { await pg.evaluate((c) => window.__DEMO__.openProject(window.__DEMO__.projectId(c)), code); await wait(pg, ms); if (tab) { await pg.locator(`[data-tab="${tab}"]`).click(); await wait(pg, ms); } };

/* ── computer ── */
if (want("desktop") || want("cover")) {
  const { ctx, pg } = await open({ width: 1440, height: 900, scale: 2 });
  await shotOf("desktop-1-dashboard", pg);
  if (want("desktop")) {
    await project(pg, STORY); await shotOf("desktop-2-project", pg);
    await project(pg, STORY, "sitevisit"); await shotOf("desktop-3-site-visit", pg);
    await go(pg, "allprojects", 4200); await shotOf("desktop-4-every-project-since-2017", pg);
    await go(pg, "review", 2200); await pg.getByText("Anatomy Museum Display Cabinets").first().click(); await wait(pg, 2400); await shotOf("desktop-5-proposal-review", pg);
    await go(pg, "cashflow", 3600); await shotOf("desktop-6-cash-flow", pg);
    await go(pg, "reports", 1600); await pg.getByText(/Monthly Board Report: September/).first().click(); await wait(pg, 3000); await shotOf("desktop-7-monthly-report", pg);
  }
  await ctx.close();
}
if (want("desktop")) {
  const { ctx, pg } = await open({ width: 1440, height: 900, scale: 2, robot: true });
  await pg.locator('[aria-label*="ssistant"]').first().click(); await wait(pg, 1500);
  const box = pg.locator("textarea").last(); await box.fill("Which projects are behind schedule?"); await box.press("Enter"); await wait(pg, 7000);
  await shotOf("desktop-8-assistant", pg); await ctx.close();
}
if (want("desktop")) {
  const { ctx, pg } = await open({ width: 1440, height: 900, scale: 2, bar: true });
  await pg.evaluate(() => window.__DEMO__.startTour("highlights")); await pg.locator("[data-tour-card]").first().waitFor({ timeout: 30000 }); await wait(pg, 5200);
  await shotOf("desktop-9-guided-tour", pg); await ctx.close();
}

/* ── phones ── */
if (want("phone") || want("cover")) {
  const { ctx, pg } = await open({ width: 390, height: 844, scale: 3, phone: true });
  await shotOf("phone-1-dashboard", pg);
  if (want("phone")) {
    await go(pg, "allprojects", 4200); await shotOf("phone-2-every-project", pg);
    await project(pg, STORY, "sitevisit"); await shotOf("phone-3-site-visit", pg);
  }
  await ctx.close();
}

/* ── the six looks ── */
const LOOKS = [["original-dark", "Original, dark"], ["original-light", "Original, light"], ["signal", "Monsoon"], ["meridian", "Aqua"], ["nero", "Prestige"], ["hashiya", "Imperial"]];
if (want("looks")) for (const [look] of LOOKS) {
  const { ctx, pg } = await open({ width: 1440, height: 900, scale: 1, look }); await wait(pg, 2500);
  await pg.screenshot({ path: `${OUT}.look-${look}.png`, timeout: 90000 }); await ctx.close();
}

/* ── pictures put together: 1600 × 1200 ── */
const img = (n) => "data:image/png;base64," + fs.readFileSync(`${OUT}${n}.png`).toString("base64");
const BASE = `*{box-sizing:border-box}body{margin:0;width:1600px;height:1200px;overflow:hidden;position:relative;font-family:Inter,"Segoe UI",Arial,sans-serif;color:#eef4fb;
  background:radial-gradient(1000px 640px at 88% 0%,rgba(40,120,170,.42),transparent 62%),radial-gradient(900px 700px at 0% 100%,rgba(224,169,74,.16),transparent 60%),#070E1B}
  h1{margin:0;font-weight:800;letter-spacing:-2px;line-height:1.04} .by{color:#8EA4BC} .by b{color:#F3D39B;font-weight:700}
  .win{position:absolute;border-radius:16px;overflow:hidden;box-shadow:0 44px 100px rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.14);background:#0f2136} .win img{display:block;width:100%}
  .phone{position:absolute;border-radius:46px;padding:11px;background:#04090f;box-shadow:0 44px 100px rgba(0,0,0,.65);border:1px solid rgba(255,255,255,.2)} .phone img{display:block;width:100%;border-radius:36px}`;
async function put(name, css, body) {
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.5 }), pg = await ctx.newPage();
  await pg.setContent(`<!doctype html><html><head><style>${BASE}${css}</style></head><body>${body}</body></html>`); await wait(pg, 700);
  await shotOf(name, pg, { clip: { x: 0, y: 0, width: 1600, height: 1200 } }); await ctx.close();
}
if (want("cover")) await put("cover-1600x1200", `h1{position:absolute;left:84px;top:78px;font-size:76px} .sub{position:absolute;left:88px;top:262px;font-size:27px;line-height:1.42;color:#B9C9DA;max-width:1130px} .by{position:absolute;left:88px;bottom:44px;font-size:21px}
  .win{left:88px;top:400px;width:1130px} .phone{right:84px;top:372px;width:330px}`,
  `<h1>Every project, every budget,<br>one clear picture.</h1><div class="sub">A portal for a capital projects office: proposals, approvals, budgets, payments, sites, risks and board reports, with an assistant, three roles and six looks.</div>
   <div class="win"><img src="${img("desktop-1-dashboard")}"></div><div class="phone"><img src="${img("phone-1-dashboard")}"></div><div class="by">Designed and built by <b>Abdullah Azhar</b> · live demo on invented data</div>`);
if (want("looks")) {
  const w = 474, h = Math.round(w * 900 / 1440), x = (i) => 58 + (i % 3) * (w + 31), y = (i) => 330 + Math.floor(i / 3) * (h + 104);
  await put("looks-1600x1200", `h1{position:absolute;left:58px;top:70px;font-size:62px} .sub{position:absolute;left:60px;top:160px;font-size:26px;color:#B9C9DA;line-height:1.4;max-width:1300px} .win{width:${w}px} .n{position:absolute;font-size:23px;font-weight:650;width:${w}px} .by{position:absolute;left:60px;bottom:40px;font-size:21px}`,
    `<h1>One portal, six looks</h1><div class="sub">Each look has its own living picture of the budget. The visitor changes it in one click, and their own name, mark, colours and currency on top.</div>
     ${LOOKS.map(([k, name], i) => `<div class="win" style="left:${x(i)}px;top:${y(i)}px"><img src="${img(".look-" + k)}"></div><div class="n" style="left:${x(i)}px;top:${y(i) + h + 16}px">${name}</div>`).join("")}
     <div class="by">Designed and built by <b>Abdullah Azhar</b> · live demo on invented data</div>`);
  for (const [k] of LOOKS) fs.rmSync(`${OUT}.look-${k}.png`, { force: true });
}
if (want("phone")) await put("phones-1600x1200", `h1{position:absolute;left:84px;top:72px;font-size:62px} .sub{position:absolute;left:86px;top:160px;font-size:26px;color:#B9C9DA} .by{position:absolute;left:86px;bottom:40px;font-size:21px} .phone{width:392px}`,
  `<h1>The whole portal, on a phone</h1><div class="sub">Not a smaller copy: laid out again for the thumb.</div>
   <div class="phone" style="left:150px;top:252px">${`<img src="${img("phone-1-dashboard")}">`}</div><div class="phone" style="left:604px;top:252px"><img src="${img("phone-2-every-project")}"></div><div class="phone" style="left:1058px;top:252px"><img src="${img("phone-3-site-visit")}"></div>
   <div class="by">Designed and built by <b>Abdullah Azhar</b></div>`);
console.log(errs.length ? `errors: ${errs.join(" | ")}` : "no errors");
await b.close(); srv.close();
