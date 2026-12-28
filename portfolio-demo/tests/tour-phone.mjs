// Portfolio demo: swipes through the tour's cards on a phone.
//   node tests/tour-phone.mjs [dist/index.html] [folder for the pictures] [--look original-dark,meridian] [--size 390x844] [--still] [--flat]
// --flat: a phone without WebGL2. Asserts at every card: words whole and on the screen, picture there, no sideways scrolling, no error;
// at the end: both ways on, "Explore" opens the portal in the visitor's own role; Skip and the phone's Back close the tour.
import { chromium } from "./pw.mjs"; import http from "node:http"; import fs from "node:fs";
const HERE = new URL("./", import.meta.url).pathname, has = (n) => process.argv.includes("--" + n), arg = (n, d) => (has(n) ? process.argv[process.argv.indexOf("--" + n) + 1] : d);
const plain = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !/^--(look|size)$/.test(all[i - 1] || "")), file = plain[0] || HERE + "../dist/index.html", out = plain[1] || HERE + "out/tour-phone";
fs.mkdirSync(out, { recursive: true });
let pass = 0, fail = 0; const ok = (yes, what) => { yes ? pass++ : (fail++, console.log("  FAIL " + what)); return yes; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const html = fs.readFileSync(file), srv = http.createServer((q, r) => { if (/^\/(\?|$)/.test(q.url)) { r.writeHead(200, { "content-type": "text/html" }); r.end(html); } else { r.writeHead(404); r.end(); } });
await new Promise((go) => srv.listen(0, go));
const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const look of arg("look", "original-dark").split(",")) for (const size of arg("size", "390x844").split(",")) {
  const [width, height] = size.split("x").map(Number), tag = `${look} ${size}`, errs = [];
  const ctx = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: has("still") ? "reduce" : "no-preference" });
  await ctx.addInitScript(([k, flat]) => { try { if (!localStorage.getItem("see-ready")) { localStorage.setItem("see-ready", "1"); if (k === "original-light") localStorage.setItem("pmo-mode", "light"); else if (k !== "original-dark") localStorage.setItem("pmo-theme", k); } } catch { /* data: */ }
    if (flat) { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : get.call(this, t, ...a); }; } }, [look, has("flat")]);
  const pg = await ctx.newPage(); pg.on("pageerror", (e) => errs.push(String(e).slice(0, 300))); pg.on("console", (m) => m.type() === "error" && !/WebGL|GroupMarker/.test(m.text()) && errs.push(m.text().slice(0, 200)));
  const ask = async (f, a) => { for (let n = 0; ; n++) { try { return await pg.evaluate(f, a); } catch (e) { if (n > 60) throw e; await wait(250); } } }, until = async (f, a, ms = 60000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(80)) { const v = await ask(f, a); if (v) return v; } return null; };
  await pg.goto(`${base}?role=guest`); await until(() => window.__DEMO__?.nav && !document.getElementById("pmo-apply")); await wait(1200);
  const start = () => ask(() => window.__DEMO__.startTour("highlights"));
  await start();
  let n = 0;
  for (let i = 0; ; i++) {
    const st = await until((i) => { const t = window.__DEMO__.tour; return t && t.i === i ? { id: t.id, n: t.n } : null; }, i, 30000);
    if (!ok(st, `${tag}: card ${i + 1} never came`)) break;
    n = st.n; await wait(has("still") || has("flat") ? 500 : 3400);
    const r = await ask((i) => { const el = document.querySelectorAll(".pt-words section")[i], box = el.getBoundingClientRect(), foot = document.querySelector(".pt-foot").getBoundingClientRect(), last = el.lastElementChild.getBoundingClientRect(), s = document.querySelector(".pt-stage, .pt-still svg");
      return { l: box.left, t: box.top, bottom: last.bottom, foot: foot.top, end: foot.bottom, pic: !!s && s.getBoundingClientRect().height > 150, wide: document.documentElement.scrollWidth, cut: [...el.children, ...document.querySelectorAll(".pt-nav > *")].filter((x) => x.scrollWidth > x.clientWidth + 1).length, small: [...document.querySelectorAll(".ptour button,.ptour a")].filter((x) => x.offsetHeight < 44 && getComputedStyle(x).visibility !== "hidden").length, over: document.elementFromPoint(innerWidth / 2, 20)?.closest(".ptour") !== null }; }, i);
    await pg.screenshot({ path: `${out}/${look}-${width}-${String(i + 1).padStart(2, "0")}-${st.id}.png` });
    ok(Math.abs(r.l) < 1 && r.bottom <= r.foot + 1 && r.end <= height + 1 && r.t > 150, `${tag}: ${st.id}: words out of place ${JSON.stringify(r)}`); ok(r.pic, `${tag}: ${st.id}: no picture`);
    ok(r.wide <= width && !r.cut && !r.small && r.over, `${tag}: ${st.id}: ${JSON.stringify(r)}`);
    if (i === n - 1) break;
    if (i % 2) await pg.tap(".pt-next"); else { const c = await ctx.newCDPSession(pg), y = height * .4, at = (x) => [{ x, y }]; await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(width * .9) }); for (let k = 1; k < 7; k++) { await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(width * (.9 - k * .12)) }); await wait(16); } await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await c.detach(); }
  }
  ok(await ask(() => !!document.querySelector(".ptour a[href*='upwork.com']") && document.querySelector(".pt-next")?.textContent === "Explore"), `${tag}: the last card offers Explore and Upwork`);
  await pg.tap(".pt-next");
  ok(await until(() => !document.querySelector(".ptour") && !window.__DEMO__.tour, null, 8000), `${tag}: Explore closes the tour`); await wait(700);
  const home = await ask(() => ({ role: window.__DEMO__.role, inert: !!document.querySelector("#root[inert]"), over: document.body.style.overflow, hidden: document.getElementById("root").style.contentVisibility }));
  ok(home.role === "guest" && !home.inert && !home.over && !home.hidden, `${tag}: the portal is not as it was: ${JSON.stringify(home)}`);
  await pg.screenshot({ path: `${out}/${look}-${width}-99-after.png` });
  await start(); await until(() => document.querySelector(".pt-skip")); await wait(800); await pg.tap("button.pt-skip"); ok(await until(() => !document.querySelector(".ptour"), null, 8000), `${tag}: Skip closes it`); await wait(500);
  await start(); await until(() => document.querySelector(".pt-skip")); await wait(800); await pg.goBack().catch(() => {}); ok(await until(() => window.__DEMO__?.nav && !document.querySelector(".ptour"), null, 8000), `${tag}: Back closes it`);
  ok(!errs.length, `${tag}: errors ${errs.slice(0, 3).join(" ;; ")}`); console.log(`${tag}: ${n} cards`); await ctx.close();
}
await b.close(); srv.close(); console.log(`${pass} pass, ${fail} fail`); process.exitCode = fail ? 1 : 0;
