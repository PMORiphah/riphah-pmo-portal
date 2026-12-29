// What every group of button tests needs: a page in a role, the data behind it, the newest log lines, the last note,
// pictures, and one line per check. Used by tests/today.mjs.
import { chromium } from "../pw.mjs"; import http from "node:http"; import fs from "node:fs";

export const STORY = "b0000001-0000-4000-8000-000000000076";
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function kit({ file, shots = null, verbose = true }) {
  const html = fs.readFileSync(file);
  const srv = http.createServer((q, r) => { const own = /^\/(\?|$)/.test(q.url); r.writeHead(own ? 200 : 404, { "content-type": "text/html" }); r.end(own ? html : ""); });
  await new Promise((ok) => srv.listen(0, ok));
  const base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch();
  let now = null; const sum = { pass: 0, fail: 0, failed: [] };
  if (shots) fs.mkdirSync(shots, { recursive: true });

  async function open(role, { size = "1440x900", look = null, brand = null, notice = false } = {}) {
    const [width, height] = size.split("x").map(Number), phone = width < 600;
    const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
    const outside = [], errs = [], dialogs = [], popups = [];
    await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.push(u.slice(0, 120)); return rt.abort(); });
    await ctx.addInitScript(([look, brand, notice]) => { try {
      if (!notice) sessionStorage.setItem("cpp-demo-notice", "off");
      if (localStorage.getItem("test-ready")) return; localStorage.setItem("test-ready", "1");
      if (look === "light") localStorage.setItem("pmo-mode", "light"); else if (look && look !== "dark") localStorage.setItem("pmo-theme", look);
      if (brand) localStorage.setItem("cpp-demo-brand", JSON.stringify(brand));
    } catch { /* a frame without storage */ } }, [look, brand, notice]);
    const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
    const watch = (p) => { p.on("pageerror", (e) => errs.push("PAGE " + String(e.stack || e).slice(0, 300))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 260))); };
    watch(pg);
    pg.on("dialog", (d) => { dialogs.push(d.message()); d.accept().catch(() => {}); });
    ctx.on("page", (p) => { if (p !== pg) { popups.push(p); } });
    let mark = 0;

    const A = {
      pg, ctx, role, phone, errs, dialogs, popups, sum,
      wait: sleep,
      ok(cond, text, more = "") { cond ? sum.pass++ : (sum.fail++, sum.failed.push(text)); if (verbose || !cond) console.log(`${cond ? "PASS" : "FAIL"} ${text}${!cond && more ? `  [${String(typeof more === "string" ? more : JSON.stringify(more)).slice(0, 500)}]` : ""}`); return !!cond; },
      async ready() { await pg.waitForFunction(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply"), null, { timeout: 45000 }); await sleep(400); },
      async go(as = role) { await pg.goto(`${base}?role=${as}&terms=short`); await A.ready(); },
      async reload() { await sleep(350); await pg.reload(); await A.ready(); },
      async page(id, ms = 900) { await pg.evaluate((p) => { window.__DEMO__.nav.closeProject?.(); window.__DEMO__.nav.setPage(p); }, id); await sleep(ms); },
      async project(id, tab, ms = 1100) { await pg.evaluate((x) => window.__DEMO__.openProject(/^E[TU]\./.test(x) ? window.__DEMO__.projectId(x) : x), id); await sleep(ms); if (tab) await A.tab(tab); },
      async tab(t, ms = 900) { await pg.locator(`[data-tab="${t}"]`).first().click(); await sleep(ms); },
      rows: (t) => pg.evaluate((x) => JSON.parse(JSON.stringify(window.__DEMO__.tables[x] || [])), t),
      async row(t, f) { return (await A.rows(t)).find(f); },
      unhandled: () => pg.evaluate(() => window.__DEMO__.unhandled.splice(0)),
      async mark() { mark = (await A.rows("activity_log")).reduce((m, r) => Math.max(m, Number(r.id) || 0), 0); },
      async log() { return (await A.rows("activity_log")).filter((r) => Number(r.id) > mark).sort((a, b) => a.id - b.id); },
      /** The newest Activity Log lines since mark() hold these texts, in this order. */
      async logged(text, ...res) { const l = (await A.log()).map((r) => r.summary); let i = 0; for (const s of l) if (i < res.length && (res[i] instanceof RegExp ? res[i].test(s) : s === res[i])) i++; A.ok(i === res.length, `Activity Log: ${text}`, l); return l; },
      note: () => pg.evaluate(() => [...document.querySelectorAll("[data-demo-note]")].map((n) => n.textContent.trim()).join(" | ")),
      async noted(re, text) { let n = ""; for (let i = 0; i < 20; i++) { n = await A.note(); if (re.test(n)) break; await sleep(150); } A.ok(re.test(n), `note: ${text}`, n || "no note"); return n; },
      see: (t) => pg.evaluate((x) => { const w = (e) => e.innerText || ""; return w(document.body).replace(/\s+/g, " ").includes(x); }, t),
      async sees(t, text) { let ok = false; for (let i = 0; i < 20 && !ok; i++) { ok = t instanceof RegExp ? await pg.evaluate(([s, f]) => new RegExp(s, f).test(document.body.innerText.replace(/\s+/g, " ")), [t.source, t.flags]) : await A.see(t); if (!ok) await sleep(150); } return A.ok(ok, `on screen: ${text || t}`); },
      async shot(name, opt = {}) { if (!shots) return; await pg.screenshot({ path: `${shots}/${name}.png`, ...opt }); },
      btn: (name, exact = false) => pg.getByRole("button", { name, exact }).or(pg.getByRole("radio", { name, exact })).or(pg.getByRole("tab", { name, exact })).or(pg.getByRole("checkbox", { name, exact })).or(pg.getByRole("combobox", { name, exact })).or(pg.locator("button[role=combobox]").filter({ hasText: name })).or(pg.locator("button").and(pg.getByTitle(name, { exact }))),
      /** Presses a button; one that cannot be pressed is a failure, and the test goes on. */
      async press(name, { exact = false, nth = 0, ms = 600, maybe = false } = {}) { const plain = typeof name === "string" || name instanceof RegExp, b = plain ? A.btn(name, exact).nth(nth) : name; await b.evaluate((e) => e.scrollIntoView({ block: "center" }), null, { timeout: maybe ? 1500 : 4000 }).catch(() => {}); try { await b.click({ timeout: maybe ? 1500 : 6000 }); } catch (e) { if (!maybe) A.ok(false, `can be pressed: ${plain ? name : String(b).slice(0, 160)}`, String(e.message).split("\n").filter((l) => /intercepts|outside|not enabled/.test(l))[0]?.slice(0, 200) || "not found"); return false; } await sleep(ms); return true; },
      maybe: (name, o = {}) => A.press(name, { ...o, maybe: true }),
      /** The text fields inside an element. */
      texts: (loc) => loc.locator("input:not([type]), input[type=text]"),
      /** The file a click hands out: its name and its bytes. */
      async download(click) { const wait = pg.waitForEvent("download", { timeout: 60000 }); await click(); const d = await wait; const p = await d.path(); return { name: d.suggestedFilename(), bytes: fs.readFileSync(p) }; },
      async clean(what) { const un = (await A.unhandled()).map((x) => `${x.method} ${String(x.path).slice(0, 120)} ${x.detail || ""}`), e = [...new Set(errs.splice(0))]; A.ok(!un.length && !e.length && !outside.length, `${what}: no errors, every request answered, nothing asked outside`, [...e, ...un, ...outside].slice(0, 5)); outside.length = 0; },
      /** Everything is as it was after closing and opening the page again. */
      async keeps(what, tables) { const read = async () => { const o = {}; for (const t of tables) o[t] = JSON.stringify(await A.rows(t)); return o; }; const a = await read(); await A.reload(); const b = await read(); const lost = tables.filter((t) => a[t] !== b[t]); A.ok(!lost.length, `${what}: still there after a reload (${tables.join(", ")})`, lost); },
      async reset() { await pg.evaluate(() => { window.__DEMO__.reset(); }); await sleep(1500); await A.ready().catch(() => {}); },
      /** A request as the portal makes it, with the visitor's own session. */
      api: (method, path, body, prefer) => pg.evaluate(async ([method, path, body, prefer]) => {
        const s = JSON.parse(sessionStorage.getItem("pmo_session") || localStorage.getItem("pmo_session"));
        const r = await fetch("https://api.demo.invalid" + path, { method, body: body == null ? undefined : JSON.stringify(body), headers: { apikey: "x", Authorization: "Bearer " + s.access_token, "Content-Type": "application/json", ...(prefer ? { Prefer: prefer } : {}) } });
        let j = null; try { j = await r.json(); } catch { /* nothing in the answer */ }
        return { status: r.status, body: j };
      }, [method, path, body, prefer]),
      /** How much of the stored currency one unit on screen is. */
      async rate() { const [p] = (await A.api("GET", `/rest/v1/projects?id=eq.${STORY}&select=df_recommended_amount`)).body; const b = await A.row("projects", (r) => r.id === STORY); return b.df_recommended_amount / p.df_recommended_amount; },
      /** Sets a native date field (the portal's own look lies over it). */
      async date(loc, iso) { await loc.fill(iso); await sleep(120); },
      /** What can be pressed inside an element (for writing tests). */
      controls: (sel = "#root") => pg.evaluate((sel) => { const seen = new Map(); for (const root of document.querySelectorAll(sel)) for (const el of root.querySelectorAll("button, a[href], select, input, textarea, [role=button], [role=checkbox], [role=option], [role=tab], summary")) { const r = el.getBoundingClientRect(); if (!r.width || el.closest("[data-sidebar],[data-topbar]")) continue; const l = (el.getAttribute("aria-label") || (el.innerText || "").trim() || el.title || el.placeholder || el.name || "").trim().replace(/\s+/g, " ").slice(0, 60), k = `${el.tagName.toLowerCase()}${el.tagName === "INPUT" ? ":" + el.type : ""} ${l}`; seen.set(k, (seen.get(k) || 0) + 1); } return [...seen].map(([k, n]) => n > 1 ? `${k} ×${n}` : k).join(" | "); }, sel),
      text: (sel = "body") => pg.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText.replace(/\s+/g, " ")).join(" ¶ "), sel),
      close: () => ctx.close(),
    };
    await A.go(); now = A;
    return A;
  }
  return { open, sum, base, browser, last: () => now, async end() { await browser.close(); srv.close(); } };
}
