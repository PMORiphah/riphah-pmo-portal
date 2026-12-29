// The first seconds and everything around the portal:   tests/slot.sh node tests/entry.mjs [dist/index.html] [tests/out/entry] [--quick]
// The start screen (five sizes, roles, looks, terms, a slow line, calm, without a worker or WebGL), the way in, reloading,
// links (?role= ?look= ?start ?for=), the demo bar and its menus, the reset, "Make it yours", signing out.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const [a, c] = process.argv.slice(2).filter((x) => !x.startsWith("--")), quick = process.argv.includes("--quick"), HERE = new URL("./", import.meta.url).pathname;
const file = a || HERE + "../dist/index.html", out = c || HERE + "out/entry"; fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(file, "utf8"), buf = Buffer.from(html);
let slow = 0;   // ms between two pieces of the page
const srv = http.createServer(async (q, r) => {
  if (!/^\/(\?|$)/.test(q.url)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": "text/html" });
  if (!slow) return r.end(buf);
  for (let i = 0, n = 65536; i < buf.length; i += n, n = 524288) { r.write(buf.subarray(i, i + n)); await new Promise((ok) => setTimeout(ok, slow)); } r.end();
});
await new Promise((ok) => srv.listen(0, ok)); const base = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch();
let pass = 0, fail = 0; const ok = (yes, m) => { yes ? pass++ : fail++; console.log(`${yes ? "PASS" : "FAIL"} ${m}`); };
const phoneSize = (w) => (w < 700 ? { isMobile: true, hasTouch: true } : {});
async function open(size, opts = {}, init) {
  const [width, height] = size.split("x").map(Number), ctx = await b.newContext({ viewport: { width, height }, ...phoneSize(width), ...opts }), errs = [], outside = [], popups = [];
  if (init) await ctx.addInitScript(init);
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.push(u.slice(0, 90)); return rt.abort(); });
  const pg = await ctx.newPage(); ctx.on("page", (p) => p !== pg && popups.push(p.url()));
  pg.on("pageerror", (e) => errs.push(String(e).slice(0, 200))); pg.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 200)));
  return { ctx, pg, errs, outside, popups };
}
const here = (pg) => pg.waitForFunction(() => document.documentElement.dataset.got === "all", null, { timeout: 40000 });
const inside = async (pg) => { await pg.waitForFunction(() => window.__DEMO__?.nav && document.documentElement.dataset.front === "in", null, { timeout: 60000 }); await pg.waitForTimeout(500); };
const state = (pg) => pg.evaluate(() => ({ role: window.__DEMO__?.role, front: !!document.getElementById("front"), look: document.documentElement.dataset.look, theme: document.documentElement.getAttribute("data-theme"), events: (window.__DEMO_EVENTS__ || []).map((e) => e.event) }));
const clean = ({ errs, outside }, tag) => { ok(!errs.length, `${tag}: no errors (${errs.length}) ${errs[0] || ""}`); ok(!outside.length, `${tag}: no outside requests (${outside.length}) ${outside[0] || ""}`); };

// ── the file ──
ok(/^<!doctype html>\n<!-- © 2026 Abdullah Azhar\. All rights reserved/i.test(html) && html.includes('name="copyright"'), "copyright notice and meta in the file");
const head = html.slice(0, 80000), at = (s) => head.indexOf(s);
ok(at('charset="utf-8"') > 0 && at('charset="utf-8"') < 1024 && at('id="front"') > 0, `the start screen stands within the first 80 KB (at ${at('id="front"')})`);
ok(["og:title", "og:description", "og:image", "og:url", "og:type"].every((k) => at(`"${k}"`) > 0) && /twitter:card" content="summary_large_image/.test(head) && head.includes("/cover.jpg"), "link previews: title, text, picture");

// ── the start screen in five sizes ──
for (const size of ["1366x768", "1440x900", "1920x1080", "390x844", "360x740"]) {
  const s = await open(size), { pg } = s, [w, h] = size.split("x").map(Number); await pg.goto(base); await here(pg); await pg.waitForTimeout(1500);
  const m = await pg.evaluate(() => { const f = document.getElementById("front"), r = (q) => document.querySelector(q)?.getBoundingClientRect(), cut = [...f.querySelectorAll("h1,p,b,small,button,a")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== "visible" && getComputedStyle(e).display !== "inline").map((e) => e.textContent.slice(0, 40));
    return { sw: Math.max(f.scrollWidth, document.scrollingElement.scrollWidth), go: r(".f-start")?.bottom, role: r(".f-role")?.top, looks: r(".f-looks")?.bottom, cut, facts: r(".f-facts") && document.querySelector(".f-facts").innerText.replace(/\s+/g, " ") }; });
  ok(m.sw <= w, `${size}: no sideways scrolling (${m.sw})`); ok(!m.cut.length, `${size}: no words cut off ${m.cut.join(" | ")}`);
  ok(m.go < h && m.role < h && (w < 700 || m.looks < h), `${size}: button, roles${w < 700 ? "" : " and looks"} on the first screen (${Math.round(m.go)}, ${Math.round(m.role)}, ${Math.round(m.looks)} of ${h})`);
  if (size === "1440x900") {
    const n = await pg.evaluate(() => document.querySelectorAll('img[data-look-img].in').length); ok(n === 6, `six look pictures are shown (${n})`); console.log("     facts:", m.facts);
  }
  await pg.screenshot({ path: `${out}/start-${size}.png` }); clean(s, size); await s.ctx.close();
}

// ── in, reload, role, reset, out ──
for (const size of ["1366x800", "390x844"]) {
  const s = await open(size), { pg, popups } = s, phone = size.startsWith("390"), tag = phone ? "phone" : "computer", more = async () => { await pg.locator('[data-demo="more"]').click(); await pg.waitForTimeout(250); };
  await pg.goto(base); await here(pg);
  await pg.locator("[data-terms-open]").click(); ok(await pg.locator("#front [data-terms]").isVisible(), `${tag}: terms open`);
  await pg.locator('[data-pick="meridian"]').click(); await pg.waitForTimeout(900);
  await pg.locator('.dm-role[data-role="project_manager"]').click(); ok(/project manager/i.test(await pg.locator('[data-start="explore"]').innerText()), `${tag}: the button names the role`);
  await pg.locator('[data-start="explore"]').click(); await inside(pg);
  let st = await state(pg);
  ok(!st.front && st.role === "project_manager" && st.theme === "meridian", `${tag}: in as the chosen role, in the chosen look (${st.role}, ${st.theme})`);
  ok(["look_chosen", "mode_chosen"].every((e) => st.events.includes(e)), `${tag}: statistics heard the look and the way in`);
  ok((await pg.locator(".dm-bar").innerText()).includes("Project manager"), `${tag}: the bar names the role`);
  const lay = await pg.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, sw: document.scrollingElement.scrollWidth, bar: document.querySelector(".dm-bar").scrollWidth, top: document.getElementById("root").getBoundingClientRect().top, w: innerWidth, h: innerHeight }));
  ok(lay.sh <= lay.h + 1 && lay.sw <= lay.w && lay.bar <= lay.w && lay.top === 40, `${tag}: the portal sits under the bar, the page does not scroll (${JSON.stringify(lay)})`);
  await pg.reload(); await inside(pg); st = await state(pg); ok(!st.front && st.role === "project_manager" && st.theme === "meridian", `${tag}: a reload stays in the portal`);
  await pg.locator('[data-demo="role"]').click(); await pg.waitForTimeout(250); await pg.keyboard.press("Escape"); ok(!(await pg.locator(".dm-menu").count()), `${tag}: Escape closes the menu`);
  await pg.locator('[data-demo="role"]').click(); await pg.locator('.dm-menu [data-role="guest"]').click(); await pg.waitForTimeout(1500); await inside(pg);
  ok((await state(pg)).role === "guest", `${tag}: the role menu switches to senior management`);
  // links that would leave the demo
  await pg.evaluate(() => { window.open("https://wa.me/000000"); const a = document.createElement("a"); a.href = "mailto:x@example.org"; document.body.appendChild(a); a.click(); }); await pg.waitForTimeout(300);
  ok(!popups.length && /e-mail/.test(await pg.evaluate(() => document.querySelector("[data-demo-note]")?.textContent || "")), `${tag}: WhatsApp and mail links stay inside the demo`);
  // a change, then the reset
  const ask = (method, path, body) => pg.evaluate(async ([method, path, body]) => { const x = JSON.parse(sessionStorage.getItem("pmo_session")), r = await fetch("https://api.demo.invalid/rest/v1/" + path, { method, headers: { apikey: "x", Authorization: "Bearer " + x.access_token, "Content-Type": "application/json" }, body: body && JSON.stringify({ ...body, author_id: x.user_id }) }); return method === "GET" ? r.json() : r.status; }, [method, path, body]);
  const project = await pg.evaluate(() => window.__DEMO__.projectId("ET.272010-05")), find = "comments?body=eq.reset%20me%20please&select=id";
  await ask("POST", "comments", { project_id: project, author_name: "S", author_role: "guest", body: "reset me please" }); const had = (await ask("GET", find)).length;
  await more(); await pg.locator('[data-demo="reset"]').click(); await pg.waitForTimeout(300); await pg.locator('[data-demo="reset-confirm"]').click(); await pg.waitForTimeout(2000); await inside(pg); st = await state(pg);
  ok(had === 1 && (await ask("GET", find)).length === 0 && st.role === "guest" && st.theme === "meridian" && !st.front, `${tag}: the reset takes the change back; role and look stay`);
  // Make it yours: a name and another look in one go
  if (phone) { await more(); await pg.locator('[data-demo="customise-s"]').click(); } else await pg.locator('[data-demo="customise"]').click();
  await pg.fill('[data-mc="name"]', "Northfield Health"); await pg.locator('[data-mc-look="nero"]').click(); await pg.locator('[data-mc-currency="GBP"]').click();
  ok((await pg.locator('[data-mc-preview="total"]').innerText()).startsWith("GBP") && await pg.locator('[data-mc="own-colours"]').isVisible(), `${tag}: Make it yours: the preview follows, a living look says it keeps its colours`);
  await pg.locator('[data-mc="apply"]').click(); await pg.waitForTimeout(2000); await inside(pg); st = await state(pg);
  ok(st.theme === "nero" && (phone || /Northfield Health/.test(await pg.locator("[data-sidebar]").first().innerText())), `${tag}: Make it yours: name and look are on (${st.theme})`);
  // back to the start screen, which greets by that name
  await more(); await pg.locator('[data-demo="start"]').click(); await pg.waitForTimeout(1200); await here(pg);
  ok(await pg.locator("#front").isVisible() && /Northfield Health/.test(await pg.locator(".f-brand").innerText()), `${tag}: the ⋯ menu leads back to the start screen`);
  await pg.locator('[data-start="highlights"]').click(); await inside(pg); await pg.waitForTimeout(3000);
  ok((await state(pg)).events.some((e) => /^tour/.test(e)), `${tag}: "Take the tour" starts a tour`);
  // (a tour that is left gives its visitor back their own role first: begin afresh)
  if (!phone) { await pg.evaluate(() => sessionStorage.clear()); await pg.goto(base + "?role=pmo"); await inside(pg); await pg.getByRole("button", { name: /Sign out/ }).first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForFunction(() => document.documentElement.dataset.front === "start", null, { timeout: 25000 }).catch(() => {}); ok(await pg.locator("#front").isVisible().catch(() => false), `${tag}: signing out leads to the start screen`); }
  clean(s, tag); await s.ctx.close();
}

// ── links ──
for (const [q, want] of [["?role=manager&look=imperial", (s) => !s.front && s.role === "project_manager" && s.theme === "hashiya"], ["?role=management&look=light", (s) => !s.front && s.role === "guest" && s.look === "original-light"], ["?role=pmo&look=monsoon&for=Acme+Works&currency=AED", (s) => !s.front && s.theme === "signal"]].slice(0, quick ? 1 : 3)) {
  const s = await open("1440x900"); await s.pg.goto(base + q); await inside(s.pg); const st = await state(s.pg); ok(want(st), `${q} (${JSON.stringify([st.role, st.look])})`);
  if (q.includes("for=")) ok(/Acme Works/.test(await s.pg.locator("[data-sidebar]").first().innerText()) && /AED/.test(await s.pg.locator("#root").innerText()), "?for=: the portal carries the name and the currency");
  await s.pg.goto(base + "?start"); await here(s.pg); ok(await s.pg.locator("#front").isVisible(), "?start shows the start screen again"); clean(s, q); await s.ctx.close();
}

// ── the page is never empty ──
for (const [name, opts, init, wait] of [["calm (reduced motion)", { reducedMotion: "reduce" }, null, 0], ["without a worker or WebGL", {}, () => { delete window.Worker; delete window.OffscreenCanvas; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...x) { return /webgl/.test(t) ? null : g.call(this, t, ...x); }; }, 0], ["on a slow line", {}, null, 220]]) {
  slow = wait; const s = await open("1440x900", opts, init), { pg } = s; await pg.goto(base, { waitUntil: "commit" });
  if (wait) { await pg.locator(".f-start").waitFor({ timeout: 5000 }); await pg.waitForTimeout(700); const g = await pg.evaluate(() => ({ got: +getComputedStyle(document.documentElement).getPropertyValue("--got"), all: document.documentElement.dataset.got === "all" }));
    ok(!g.all && g.got > 0 && g.got < 1, `${name}: the start screen stands while the rest arrives (${Math.round(g.got * 100)}%)`); await pg.screenshot({ path: `${out}/slow.png` });
    await pg.locator('[data-start="explore"]').click(); await pg.waitForTimeout(400); ok(/Opening/.test(await pg.locator(".f-start").innerText().catch(() => "")), `${name}: the button says it is opening`); }
  else { await here(pg); await pg.waitForTimeout(600); await pg.screenshot({ path: `${out}/${name.split(" ")[0]}.png` }); await pg.locator('[data-start="explore"]').click(); }
  await inside(pg); ok(!(await state(pg)).front && (await pg.locator("#root").innerText()).length > 400, `${name}: the portal opens`); if (!init) clean(s, name); await s.ctx.close(); slow = 0;
}
console.log(`\n${pass} pass, ${fail} fail`); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
