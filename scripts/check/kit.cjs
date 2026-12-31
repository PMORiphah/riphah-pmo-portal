// The check kit: opens a built portal with invented data, a fake sign-in and no network. See README.md.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, "../..");
const { chromium } = require(fs.existsSync("/opt/node22/lib/node_modules/playwright") ? "/opt/node22/lib/node_modules/playwright" : "playwright");
const LOOKS = ["original-dark", "original-light", "signal", "meridian", "nero", "hashiya"];
const ROLES = ["pmo", "guest", "project_manager", "HEAD"];
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", json: "application/json", webmanifest: "application/manifest+json", ico: "image/x-icon" };
const PHOTOS = require("./photos.cjs");

// Serves dir under base (e.g. /riphah-pmo-portal/preview/) on a free localhost port.
const servers = new Map();
function serve(dir, base = "/riphah-pmo-portal/preview/") {
  const key = path.resolve(dir) + base; if (servers.has(key)) return servers.get(key);
  const p = new Promise((ok, no) => {
    const root = path.resolve(dir); if (!fs.existsSync(path.join(root, "index.html"))) return no(Error(`No index.html in ${root}. Build first.`));
    const s = http.createServer((q, r) => {
      const url = decodeURIComponent(q.url.split("?")[0]), f = url.startsWith(base) ? path.join(root, url.slice(base.length) || "index.html") : null;
      if (!f || !f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "Access-Control-Allow-Origin": "*", "Content-Type": TYPES[f.split(".").pop()] || "application/octet-stream", "Cache-Control": "no-store" }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, "127.0.0.1", () => { s.unref(); ok({ url: `http://127.0.0.1:${s.address().port}${base}`, close: () => s.close() }); });
  });
  servers.set(key, p); return p;
}

const fonts = (dir, url) => { const f = path.join(path.resolve(dir), "sim/fonts/fonts.css"); return fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/url\((['"]?)(?!data:|https?:)([^'")]+)\1\)/g, (_, q, p) => `url("${new URL(p, url + "sim/fonts/")}")`) : ""; };

const nameOf = (u) => decodeURIComponent(new URL(u).pathname).split("/").slice(-2).join("/");   // project id / file name

let browser, code, data;
const pageCode = () => (code ||= require(path.join(ROOT, "node_modules/esbuild")).buildSync({ entryPoints: [path.join(__dirname, "page.js")], bundle: true, write: false, format: "iife", target: "es2022", logLevel: "error" }).outputFiles[0].text);
const store = async () => (data ||= (await import("./data.mjs")).build());

/** open({ dir, base, look, role, width, height, phone, … }) → a signed-in page, portal drawn, nothing over it.
 *  role: pmo | guest | project_manager | HEAD (or head: true) · user: an id from the store · grant: ["sap_projects", …] tables this role may read as well
 *  edit(store): change the data before the page loads · rpc / fn: { name: answer } · popups: true keeps the sign-in notices · signedIn: false · query: "?review=124" */
async function open(o = {}) {
  const phone = !!o.phone, head = !!o.head || o.role === "HEAD", role = head ? "guest" : o.role || "pmo", look = o.look || "original-dark";
  if (!LOOKS.includes(look)) throw Error("Unknown look: " + look); if (!ROLES.includes(role)) throw Error("Unknown role: " + role);
  const { url } = await serve(o.dir, o.base), s = structuredClone(await store());
  if (!o.popups) s.tables.user_profiles.forEach((u) => { u.tutorial_dismissed_at = "2026-12-29T00:00:00Z"; });   // the tour's invitation is answered (edit can undo it)
  if (o.edit) o.edit(s);
  const user = s.tables.user_profiles.find((u) => u.id === (o.user || s.meta[head ? "head" : role]));
  browser ||= await chromium.launch(o.args ? { args: o.args } : {}); await PHOTOS.make(browser);
  for (const f of s.tables.project_attachments) if (f.kind === "site_visit" && /^image/.test(f.mime_type || "")) f.file_size = PHOTOS.photo(f.file_path.split("/").slice(-2).join("/")).length;
  const ctx = await browser.newContext({ viewport: { width: o.width || (phone ? 390 : 1440), height: o.height || (phone ? 844 : 900) }, isMobile: phone, hasTouch: phone, deviceScaleFactor: o.scale || (phone ? 2 : 1), serviceWorkers: "block", reducedMotion: o.calm ? "reduce" : "no-preference",
    ...(phone ? { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" } : {}) });
  const log = { console: [], errors: [], outside: [] }, page = await ctx.newPage(); page.kit = log; page.kitStore = s; page.kitPhone = phone;
  // nothing reaches the network: stored files get a drawn picture, any other address is refused and listed
  await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => { const q = r.request(), u = q.url();
    if (/^https:\/\/[a-z]+\.supabase\.co\/storage\/v1\/object\//.test(u) && q.method() === "GET") { if (/\.(mp4|mov|webm)\?/i.test(u)) return r.fulfill({ status: 404, body: "" }); return r.fulfill({ status: 200, contentType: "image/jpeg", headers: { "Access-Control-Allow-Origin": "*" }, body: PHOTOS.photo(nameOf(u)) }); }
    if (/^https:\/\/fonts\.googleapis\.com\/css/.test(u)) return r.fulfill({ status: 200, contentType: "text/css", headers: { "access-control-allow-origin": "*" }, body: fonts(o.dir, url) });   // the portal's own fonts, from the copy the Simulation carries
    log.outside.push(`${q.method()} ${u.slice(0, 140)}`); return r.abort(); });
  await ctx.routeWebSocket(/.*/, (w) => { log.outside.push("WS " + w.url()); w.close(); });
  page.on("console", (m) => { if (m.type() === "error") log.console.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => log.errors.push(String(e.stack || e).slice(0, 500)));
  const cfg = { user, role, head, look, popups: !!o.popups, grant: o.grant, rpc: o.rpc, fn: o.fn, signedIn: o.signedIn };
  if (o.init) await ctx.addInitScript(o.init, o.initArg);
  await ctx.addInitScript({ content: `if(!/simulation\\.html$/.test(location.pathname)&&window===window.top){window.__KIT__=${JSON.stringify(cfg)};window.__KIT_STORE__=${JSON.stringify(s)};}\n${pageCode()}` });   // the Simulation tab has its own data and must stay as it is
  await page.goto(url + (o.query || ""), { waitUntil: "load" });
  if (o.signedIn !== false) await page.waitForSelector(phone ? "#pmo-bottom-tabs" : "[data-sidebar] [data-nav], [data-nav]", { timeout: 20000 });
  await settle(page, o.wait ?? 2600);
  if (await page.locator("[data-maintenance]").count()) throw Error("The maintenance notice is showing: the kit's health answer did not reach it.");
  return page;
}

/** Waits until requests stop, then ms more for the drawing to finish. */
async function settle(page, ms = 900) { let last = -1; for (let i = 0; i < 25; i++) { const n = await page.evaluate(() => window.__calls?.length || 0).catch(() => -2); if (n === last) break; last = n; await page.waitForTimeout(180); } await page.waitForTimeout(ms); }
/** Closes whatever window or notice is open. */
async function dismiss(page) {
  for (let i = 0; i < 6; i++) { const d = page.locator('[role="dialog"]:visible'); if (!await d.count()) return;
    const b = d.last().locator('button:is([aria-label="Close"],[title="Close"])').or(d.last().getByRole("button", { name: /^(close|not now|later|got it|dismiss|cancel)$/i })).first();
    if (await b.count()) await b.click({ timeout: 1500 }).catch(() => page.keyboard.press("Escape")); else await page.keyboard.press("Escape"); await page.waitForTimeout(350); }
}
/** The page ids this role's menu offers. */
async function pages(page) { const tabs = page.kitPhone ? await bottom(page) : []; if (page.kitPhone) await sheet(page); const ids = await page.locator("[data-nav]").evaluateAll((e) => e.map((x) => x.dataset.nav)); if (page.kitPhone) await dismiss(page); return [...new Set([...tabs, ...ids])]; }
const WORD = { cmd: "Capex", proj: "Projects", camp: "Campus", perf: "Performance", risks: "Risk", schedule: "Timeline", past: "Past", benefits: "Benefits", reports: "Monthly", upd: "Updates", photowall: "Gallery", team: "Team" };   // the phone's bottom bar shows the first word of each page
const bottom = async (page) => { const words = await page.locator("#pmo-bottom-tabs button").evaluateAll((e) => e.map((x) => x.innerText.trim().split(/\s+/).pop())); return Object.keys(WORD).filter((k) => words.includes(WORD[k])); };
async function sheet(page) { if (!await page.locator(".pmo-more-sheet").count()) { await page.locator("#pmo-bottom-tabs button").last().click(); await page.waitForTimeout(700); } }
/** Goes to a page by its menu id (cmd, proj, past, inventory, sap …). */
async function nav(page, id, ms = 1500) { 
  if (page.kitPhone && (await bottom(page)).includes(id)) await page.locator("#pmo-bottom-tabs button").filter({ hasText: WORD[id] }).click({ timeout: 6000 });
  else { if (page.kitPhone) await sheet(page); await page.locator(`[data-nav="${id}"]`).first().click({ timeout: 6000 }); }
  await settle(page, ms); }
/** Opens a project (default: the sample project with the fullest record). */
async function openProject(page, id = page.kitStore.meta.storyId) { if (!await page.locator("[data-project-id],[data-project-card]").count()) await nav(page, "proj");
  let row = page.locator(`[data-project-id="${id}"],[data-project-card="${id}"]`);
  if (!await row.count()) { const p = page.kitStore.tables.projects.find((x) => x.id === id), box = page.getByPlaceholder(/search/i).first(); if (p && await box.count()) { await box.fill(p.name); await settle(page, 600); } }
  if (!await row.count()) row = page.locator("[data-project-id],[data-project-card]").first(); await row.first().click(); await settle(page, 1600); }
/** What went wrong on this page so far. */
async function report(page) { const w = await page.evaluate(() => ({ unanswered: window.__unanswered || [], outside: window.__outside || [], writes: window.__writes || [], scrollWidth: document.documentElement.scrollWidth, width: innerWidth })); return { ...page.kit, outside: [...new Set([...page.kit.outside, ...w.outside])], unanswered: w.unanswered, writes: w.writes, scrollWidth: w.scrollWidth, width: w.width }; }
async function close() { await browser?.close(); browser = null; for (const s of servers.values()) (await s).close(); servers.clear(); }

module.exports = { open, dismiss, nav, pages, sheet, openProject, settle, report, serve, close, store, LOOKS, ROLES };
