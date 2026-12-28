// Portfolio demo: walks the guided tour, step by step, the way a visitor would, and looks at every step.
//   node tests/tour.mjs [dist/index.html] [folder for the pictures] [pmo|project_manager|guest]
//     [--mode highlights|tour] [--look original-dark,original-light,signal,meridian,nero,hashiya] [--size 1440x900,…]
//     [--from <step>] [--to <step>] [--only <step,…>] [--brand '{"name":"Acme","currency":"AED"}'] [--still] [--shots] [--play]
// Asserts at every step: the thing is on screen and lit, the card is inside the window and covers nothing that is lit, its text is
// whole, the page is open as the right person, nothing failed, no request without an answer, nothing asked for outside the page.
// At the end: role, look, the page's own memory and the data are as they were. --play lets it run by itself and measures the time.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const plain = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !(i && all[i - 1].startsWith("--") && !/^--(still|shots|play)$/.test(all[i - 1])));
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]?.startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const HERE = new URL("./", import.meta.url).pathname, list = (v) => String(v).split(",").map((x) => x.trim()).filter(Boolean);
const file = plain[0] || HERE + "../dist/index.html", out = plain[1] || HERE + "out/tour", role = plain[2] || "pmo";
const mode = arg("mode", "tour"), brand = arg("brand"), still = !!arg("still"), shots = !!arg("shots"), play = !!arg("play"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
let pass = 0, fail = 0;
const ok = (yes, what) => { if (yes) pass++; else { fail++; console.log("  FAIL " + what); } return yes; };
const html = fs.readFileSync(file);
const srv = http.createServer((q, r) => { if (/^\/(\?|$)/.test(q.url)) { r.writeHead(200, { "content-type": "text/html" }); r.end(html); } else { r.writeHead(404); r.end(); } });
await new Promise((go) => srv.listen(0, go));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

for (const look of list(arg("look", "original-dark"))) for (const size of list(arg("size", "1440x900"))) {
  const [width, height] = size.split("x").map(Number), tag = `${mode} ${look} ${size} from ${role}`;
  const ctx = await b.newContext({ viewport: { width, height }, reducedMotion: still ? "reduce" : "no-preference" });
  const errs = [], outside = new Set();
  await ctx.route("**/*", (rt) => { const u = rt.request().url(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return rt.continue(); outside.add(u.slice(0, 120)); return rt.abort(); });
  await ctx.addInitScript(([k, br]) => { try {
    if (localStorage.getItem("see-ready")) return; localStorage.setItem("see-ready", "1");
    if (k === "original-light") localStorage.setItem("pmo-mode", "light"); else if (k !== "original-dark") localStorage.setItem("pmo-theme", k);
    if (br) localStorage.setItem("cpp-demo-brand", br);
  } catch { /* data: frames */ } }, [look, typeof brand === "string" ? brand : null]);
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push("PAGE " + String(e.stack || e).slice(0, 300))); pg.on("console", (m) => (m.type() === "error" ? errs.push(m.text().slice(0, 200)) : /^tour: /.test(m.text()) && console.log("  " + m.text())));
  // The page may be on its way to another person or look: ask again.
  const ask = async (f, a) => { for (let n = 0; ; n++) { try { return await pg.evaluate(f, a); } catch (e) { if (n > 60 || !/context|navigat|Target/i.test(String(e))) throw e; await wait(250); } } };
  const until = async (f, a, ms = 45000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(60)) { const v = await ask(f, a); if (v) return v; } return null; };
  await pg.goto(`${base}?role=${role}`);
  await until(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply"));
  if (!/^original/.test(look)) await until((k) => document.documentElement.getAttribute("data-theme") === k && window.__DEMO__?.nav && !document.getElementById("pmo-apply"), look);
  await wait(900);
  const state = () => ask(() => {
    const t = window.__DEMO__.tables, sum = (rows) => { let h = 0; const s = JSON.stringify(rows); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
    const own = /^(session_events|user_sessions|comment_reads|past_chat_reads|activity_log|ai_usage|notifications_log)$/;
    return { role: window.__DEMO__.role, look: document.documentElement.getAttribute("data-theme") || "original", mode: localStorage.getItem("pmo-mode"), keys: ["pmo-workspace-view", "pmo-users-view", "pmo_recent_projects"].map((k) => localStorage.getItem(k)).join("|"),
      data: Object.fromEntries(Object.entries(t).filter(([k, v]) => Array.isArray(v) && !own.test(k)).map(([k, v]) => [k, `${v.length}:${sum(v)}`])) };
  });
  const before = await state();
  const only = arg("only") ? list(arg("only")) : null, from = arg("from"), to = arg("to");
  await ask(([m, id]) => window.__DEMO__.startTour(id ? { mode: m, id } : m), [mode, only?.[0] || from]);
  let t0 = Date.now(); const seen = [], spent = [];
  for (let last = null; ;) {
    const st = await until((was) => { const t = window.__DEMO__?.tour; if (document.querySelector("[data-tour-end]")) return { end: true }; return t && t.id && t.id !== was && (!t.busy || t.id === "looks" && performance.now() - t.landed > 900) ? { id: t.id, i: t.i, n: t.n, steps: t.steps(), skipped: t.skipped, playing: t.playing } : null; }, last, 60000);
    if (!st) { ok(false, `${tag}: nothing after ${last}`); await pg.screenshot({ path: `${out}/${look}-${width}-stuck.png` }); break; }
    if (st.end) break;
    if (!play && !seen.length) await ask(() => window.__DEMO__.tour.play(false, true));
    last = st.id;
    const want = !only || only.includes(last);
    if (want) {
      if (!play) await wait(only ? 700 : 380);
      // The assistant may be on its way to the next thing it shows here: look when light and card have come to rest.
      for (let was = "", same = 0, k = 0; same < 3 && k < 40; k++) { const p = await ask(() => ["[data-tour-card] .tc-box", "[data-tour-light]"].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [r.left, r.top, r.right, r.bottom].map(Math.round).join() : ""; }).join(" ") + (document.querySelector("[data-tour-light]")?.dataset.rest || "")); same = p === was ? same + 1 : 0; was = p; await wait(110); }
      const r = await ask(() => {
        const q = (s) => document.querySelector(s), box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const card = q("[data-tour-card] .tc-box"), face = q("[data-tour-card] .tc-face"), light = q("[data-tour-light]"), inner = q("[data-tour-card] .tc-in");
        const c = box(card), f = box(face), l = box(light), cut = [];
        for (const el of inner.querySelectorAll(".tc-h, .tc-p, .ty, .tc-where, .tb")) if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) cut.push(el.className);
        if (inner.offsetHeight > card.clientHeight + 3) cut.push(`the card is ${card.clientHeight} high, its words need ${inner.offsetHeight}`);
        // What the light stands on: something of the page must really be there, and not be covered by anything but the veil.
        const mid = document.elementsFromPoint((l.l + l.r) / 2, (l.t + l.b) / 2).find((e) => !e.closest("#demo-tour"));
        return { c, f, l, cut, rest: light.dataset.rest, at: light.dataset.at, faceOn: getComputedStyle(face).visibility !== "hidden", side: q("[data-tour-card]").dataset.side, what: mid && !/^(HTML|BODY)$/.test(mid.tagName) ? "page" : "nothing",
          role: window.__DEMO__.role, h3: q("[data-tour-card] h3").textContent, page: window.__DEMO__.view?.page, project: window.__DEMO__.view?.projectId || "", un: window.__DEMO__.unhandled.splice(0).map((x) => `${x.method} ${String(x.path).slice(0, 80)} ${x.detail || ""}`), secs: Math.round((performance.now() - window.__DEMO__.tour.landed) / 100) / 10 };
      });
      const lap = (p, s, by = 0) => p.r > s.l + by && p.l < s.r - by && p.b > s.t + by && p.t < s.b - by, name = `${String(st.i + 1).padStart(2, "0")}-${last}`;
      const f1 = `${out}/${look}-${width}-${name}.png`.replace(/[^\w./-]+/g, "_");
      if (shots || only) await pg.screenshot({ path: f1 });
      const bad = [];
      const see = (yes, what) => { if (!ok(yes, `${tag}: ${name}: ${what}`)) bad.push(what); };
      see(r.rest === "1" && r.at === last, `the light has not arrived (${r.at})`);
      see(r.l.r - r.l.l > 30 && r.l.b - r.l.t > 24 && r.l.l >= -1 && r.l.t >= -1 && r.l.r <= width + 1 && r.l.b <= height + 1, `the light is not on the screen: ${JSON.stringify(r.l)}`);
      see(r.what === "page", `the light stands on ${r.what}`);
      see(r.c.l >= 0 && r.c.r <= width && r.c.t >= 40 && r.c.b <= height, `the card leaves the window: ${JSON.stringify(r.c)}`);
      see(!lap(r.c, r.l, 2), `the card covers what is lit: card ${JSON.stringify(r.c)} light ${JSON.stringify(r.l)}`);
      if (r.faceOn) see(!lap({ ...r.f, t: r.f.t + 8 }, r.l, 6), "the assistant stands on what is lit");
      see(!r.cut.length, `text cut off: ${r.cut.join(", ")}`);
      see(!errs.length, `errors: ${errs.splice(0).slice(0, 3).join(" ;; ")}`);
      see(!r.un.length, `unanswered: ${r.un.slice(0, 3).join(" ; ")}`);
      seen.push(last); spent.push(r.secs);
      console.log(`${bad.length ? "!!" : "ok"} ${name} | ${r.role} ${r.page}${r.project ? " (project)" : ""} | card ${r.side} ${Math.round(r.c.r - r.c.l)}x${Math.round(r.c.b - r.c.t)} | light ${Math.round(r.l.r - r.l.l)}x${Math.round(r.l.b - r.l.t)} | ${r.secs}s | ${r.h3}`);
    }
    if (to && last === to || only && only.every((x) => seen.includes(x))) { await ask(() => window.__DEMO__.tour?.play(false, true)); break; }
    const jump = only?.find((x) => !seen.includes(x) && st.steps.includes(x) && x !== "changed");      // "changed" is only reached through "looks"
    if (jump && st.steps[st.i + 1] !== jump && last !== "looks") await ask((id) => window.__DEMO__.tour.go(id), jump);
    else if (!play) await ask(() => document.querySelector('[data-tour-ctl="next"]')?.click());
  }
  const took = Math.round((Date.now() - t0) / 1000);
  if (!only && !to) {
    await wait(900);
    if (shots) await pg.screenshot({ path: `${out}/${look}-${width}-99-end.png` });
    ok(await ask(() => !!document.querySelector("[data-tour-end] [data-tour-ctl=mine]") && !!document.querySelector("[data-tour-cta] a[href*='upwork.com']")), `${tag}: the closing card offers "Make it yours" and Upwork`);
    await ask(() => document.querySelector('[data-tour-ctl="explore"]').click());
    await wait(1200);
    await until(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply") && !document.getElementById("demo-curtain") && !document.getElementById("f-cover") && !document.getElementById("demo-tour")?.childElementCount && !document.body.classList.contains("pmo-touring"));
    await wait(900);
    const after = await state(), diff = Object.keys(before.data).filter((k) => before.data[k] !== after.data[k]);
    ok(after.role === before.role, `${tag}: the role is ${after.role}, was ${before.role}`);
    ok(after.look === before.look && after.mode === before.mode, `${tag}: the look is ${after.look}/${after.mode}, was ${before.look}/${before.mode}`);
    ok(after.keys === before.keys, `${tag}: what the portal remembers of its pages changed: ${before.keys} → ${after.keys}`);
    ok(!diff.length, `${tag}: data changed: ${diff.map((k) => `${k} ${before.data[k]} → ${after.data[k]}`).join(", ")}`);
    ok(await ask(() => !document.querySelector('[role="dialog"]') && !document.querySelector("[data-tour-card]")), `${tag}: something stayed open`);
    if (shots) await pg.screenshot({ path: `${out}/${look}-${width}-99-after.png` });
  }
  ok(!outside.size, `${tag}: asked for something outside the page: ${[...outside].slice(0, 5).join(" ")}`);
  ok(!errs.length, `${tag}: errors at the end: ${errs.slice(0, 3).join(" ;; ")}`);
  console.log(`${tag}: ${seen.length} steps in ${took} s${play ? " by itself" : ""}`);
  await ctx.close();
}
await b.close(); srv.close();
console.log(`${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;
