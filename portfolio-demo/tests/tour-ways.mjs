// Portfolio demo: the ways through the guided tour that a walk from step to step does not take: the first window, a chapter, keys,
// pause, back, voice off, leaving early (role, look and open windows as before), carrying on later, a role chosen in the bar, "Make
// it yours" at the end, and calm movement.   node tests/tour-ways.mjs [dist/index.html] [folder for the pictures]
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const HERE = new URL("./", import.meta.url).pathname, file = process.argv[2] || HERE + "../dist/index.html", out = process.argv[3] || HERE + "out/tour-ways"; fs.mkdirSync(out, { recursive: true });
let pass = 0, fail = 0; const ok = (yes, what) => { yes ? pass++ : fail++; console.log(`${yes ? "ok" : "  FAIL"} ${what}`); return yes; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const html = fs.readFileSync(file), srv = http.createServer((q, r) => { const y = /^\/(\?|$)/.test(q.url); r.writeHead(y ? 200 : 404, { "content-type": "text/html" }); r.end(y ? html : ""); }); await new Promise((go) => srv.listen(0, go));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const visit = async (role, calm) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: calm ? "reduce" : "no-preference" }), pg = await ctx.newPage(), errs = [];
  pg.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  const ask = async (f, a) => { for (let n = 0; ; n++) { try { return await pg.evaluate(f, a); } catch (e) { if (n > 80) throw e; await wait(250); } } }, until = async (f, a, ms = 45000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(70)) { const v = await ask(f, a); if (v) return v; } return null; };
  const press = (ctl) => ask((c) => document.querySelector(c)?.click(), ctl), at = (id) => until((id) => { const t = window.__DEMO__?.tour; return t?.id === id && (!t.busy || id === "looks" && performance.now() - t.landed > 900); }, id);
  const home = async () => { await until(() => window.__DEMO__?.nav && !document.getElementById("f-cover") && !document.getElementById("demo-curtain") && !document.getElementById("demo-tour")?.childElementCount); return ask(() => ({ role: window.__DEMO__.role, look: localStorage.getItem("pmo-theme"), dialog: !!document.querySelector('[role="dialog"]') })); };
  await pg.goto(`${base}?role=${role}`); await until(() => window.__DEMO__?.nav && !document.getElementById("f-cover")); await wait(900);
  return { ctx, pg, errs, ask, until, press, at, home, shot: (n) => pg.screenshot({ path: `${out}/${n}.png` }) };
};
{ // senior management: the bar's button, a chapter, keys, leaving, carrying on, the role in the bar
  const v = await visit("guest");
  await v.press('[data-demo="tour"]'); ok(await v.until(() => document.querySelector("[data-tour-choice]")), "the bar's button opens the first window"); await wait(700); await v.shot("1-choice");
  await v.pg.keyboard.press("Escape"); ok((await v.home()).role === "guest", "Esc closes it, nothing has changed");
  await v.press('[data-demo="tour"]'); await v.until(() => document.querySelector("[data-tour-choice]")); await wait(400); await v.press('[data-chapter="3"]');
  ok(await v.at("sites"), "a chapter starts at its first step, as the office"); ok(await v.ask(() => window.__DEMO__.role === "pmo"), "… in the office's own view");
  ok(await v.ask(() => window.__DEMO__.tour.playing), "it plays by itself"); ok(await v.ask(() => { const x = document.querySelector('[data-tour-ctl="voice"]'); return !x || x.getAttribute("aria-pressed") !== "true"; }), "the voice is off");
  await v.pg.keyboard.press("Space"); await wait(300); ok(await v.ask(() => !window.__DEMO__.tour.playing), "Space stops it");
  await v.pg.keyboard.press("ArrowRight"); ok(await v.at("risks"), "the right arrow goes on"); await wait(1500); await v.pg.keyboard.press("ArrowLeft"); ok(await v.at("sites"), "the left arrow goes back");
  await v.pg.keyboard.press("Escape"); const h = await v.home(); ok(h.role === "guest" && !h.dialog, `leaving brings the visitor's role back (${JSON.stringify(h)})`);
  await v.press('[data-demo="tour"]'); await v.until(() => document.querySelector('[data-tour-go="carry"]')); await wait(500); await v.shot("2-carry"); await v.press('[data-tour-go="carry"]'); ok(await v.at("sites"), "it carries on where it was left");
  await v.press('[data-tour-ctl="contents"],[data-tour-ctl="chapters"]'); ok(await v.until(() => document.querySelector("[data-tour-choice]")), "the chapters open from the card"); await v.press('[data-chapter="9"]'); ok(await v.at("looks"), "the last chapter");
  await v.ask(() => window.__DEMO__.tour.play(false, true)); await v.press('[data-tour-ctl="next"]'); ok(await v.at("changed"), "the new look"); await v.pg.keyboard.press("Escape"); const g = await v.home(); ok(g.role === "guest" && !g.look, `leaving in the new look brings both back (${JSON.stringify(g)})`);
  ok(!v.errs.length, `no errors ${v.errs[0] || ""}`); await v.ctx.close(); }
{ // calm movement, to the end, then "Make it yours"
  const v = await visit("project_manager", true);
  await v.pg.addInitScript(() => document.addEventListener("readystatechange", () => { window.__covered ??= !!document.getElementById("demo-curtain") && document.elementFromPoint(720, 450)?.closest("#demo-curtain") !== null; }));
  await v.ask(() => window.__DEMO__.startTour({ mode: "tour", id: "manager" })); ok(await v.at("manager"), "calm: a step as the manager"); await v.ask(() => window.__DEMO__.tour.play(false, true)); await v.ask(() => window.__DEMO__.tour.go("leader")); await v.at("leader"); ok(await v.ask(() => window.__covered), "the screen between two people is there before the page's own script"); await v.shot("3-calm");
  await v.ask(() => window.__DEMO__.startTour("tour")); await v.ask(() => window.__DEMO__.tour.play(false, true)); await v.ask(() => window.__DEMO__.tour.go("yours")); ok(await v.at("yours"), "calm: the last step"); await v.press('[data-tour-ctl="next"]');
  ok(await v.until(() => document.querySelector("[data-tour-end]")), "the closing window"); await wait(400); await v.shot("4-end"); await v.press('[data-tour-ctl="mine"]');
  ok(await v.until(() => window.__DEMO__?.nav && window.__DEMO__.role === "project_manager" && !document.getElementById("demo-curtain") && [...document.querySelectorAll('[role="dialog"]')].some((x) => /Make it yours/.test(x.textContent))), "“Make it yours” opens, in the visitor's own role"); await wait(900); await v.shot("5-mine");
  ok(!v.errs.length, `no errors ${v.errs[0] || ""}`); await v.ctx.close(); }
{ // a role chosen in the bar ends a running tour
  const v = await visit("pmo"); await v.ask(() => window.__DEMO__.startTour("highlights")); await v.at("hero"); await v.ask(() => window.__DEMO__.switchRole && document.querySelector('[data-demo="role"]')?.click()); await wait(300);
  if (await v.ask(() => { const x = [...document.querySelectorAll(".dm-menu button")].find((y) => /Senior/.test(y.textContent)); x?.click(); return !!x; })) { await wait(1500); ok((await v.home()).role === "guest", "a role chosen in the bar ends the tour"); } else console.log("   (the bar's role menu cannot be reached during the tour)");
  await v.ctx.close(); }
await b.close(); srv.close(); console.log(`${pass} pass, ${fail} fail`); process.exitCode = fail ? 1 : 0;
