// Films the Simulation (or any page of the kit) smoothly on a slow machine: the page's own time runs `slow` times slower while its frames are taken, and the film
// is put together at normal speed. No sound (captions show). See README.md.
//   node scripts/check/film.cjs <built dir> <base> <out.mp4> [--scenes=1,4] [--slow=6] [--fps=30] [--width=1440] [--height=900]
const { spawn } = require("node:child_process"), fs = require("node:fs"), path = require("node:path");

/** Runs in every page before its own scripts: performance.now and timers run at 1/slow (Date stays real: the Simulation refuses an altered one).
 *  CSS animations are slowed through the browser itself. */
function slowTime(slow, dateToo) {
  const P = performance, real = P.now.bind(P), r0 = real(), S = { on: false, base: r0, at: r0 };
  const now = () => (S.on ? S.at + (real() - S.base) / slow : S.at + (real() - S.base));
  window.__SLOW__ = { start() { S.at = now(); S.base = real(); S.on = true; return { real: performance.timeOrigin + real(), virtual: S.at }; }, now };
  P.now = now;
  if (dateToo) { const D = Date, d0 = D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(window.Date.now()); } static now() { return Math.round(d0 + now() - r0); } }; }
  const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame, k = (ms) => (S.on ? (Number(ms) || 0) * slow : ms);
  window.setTimeout = (f, ms, ...a) => st(f, k(ms), ...a); window.setInterval = (f, ms, ...a) => si(f, k(ms), ...a); window.requestAnimationFrame = (f) => raf(() => f(now()));
}

/** record(page, out, { slow, fps }) → { stop() → seconds filmed }: the page must have been opened with slowTime (pass it to addInitScript). */
async function record(page, out, { slow = 6, fps = 30, quality = 92, crf = 20 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const ff = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p",
    "-c:v", "libx264", "-preset", "medium", "-crf", String(crf), "-movflags", "+faststart", out], { stdio: ["pipe", "ignore", "inherit"] });
  const ended = new Promise((ok, no) => ff.on("close", (c) => (c ? no(Error("ffmpeg " + c)) : ok())));
  let last = null, n = 0, got = 0, t0 = null, open = true;
  const upTo = async (v) => { while (last && n / fps < v) { if (!ff.stdin.write(last)) await new Promise((r) => ff.stdin.once("drain", r)); n++; } };
  await cdp.send("Animation.enable"); await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / slow });
  const s = await page.evaluate(() => window.__SLOW__.start()); t0 = s.real / 1000;
  let chain = Promise.resolve();
  cdp.on("Page.screencastFrame", (f) => { cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); if (!open) return; got++;
    chain = chain.then(async () => { await upTo(Math.max(0, (f.metadata.timestamp - t0) / slow)); last = Buffer.from(f.data, "base64"); }); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality, everyNthFrame: 1 });
  return { async stop() { const end = (Date.now() / 1000 - t0) / slow; open = false; await cdp.send("Page.stopScreencast"); await chain; await upTo(end); ff.stdin.end(); await ended;
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 }); return { seconds: +(n / fps).toFixed(1), frames: got, perSecond: +(got / (n / fps)).toFixed(1) }; } };
}
/** The pointer of a film: the browser draws none in its pictures. */
function cursor() {
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div"); c.id = "film-cursor"; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;transform:translate(-60px,-60px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))";
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 2.5v16.2l4.3-4 2.6 6.1 2.7-1.2-2.6-5.9 5.9-.4z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.transform = `translate(${e.clientX - 5}px,${e.clientY - 2}px)`; }, true);
    addEventListener("mousedown", (e) => { const r = document.createElement("div"); r.style.cssText = `position:fixed;left:${e.clientX - 18}px;top:${e.clientY - 18}px;width:36px;height:36px;border-radius:50%;border:2px solid #E0A82E;z-index:2147483646;pointer-events:none`;
      document.documentElement.appendChild(r); r.animate([{ transform: "scale(.3)", opacity: 0.9 }, { transform: "scale(1.25)", opacity: 0 }], { duration: 520, easing: "ease-out" }).onfinish = () => r.remove(); }, true);
  });
}
/** A portal page filmed while a pointer uses it: show({ dir, base, look, out, … kit options }, async (a) => { await a.nav("past"); await a.hold(2000); … }). Times are the film's own milliseconds. */
async function show({ out, slow = 8, fps = 30, crf, before, ...o }, act) {
  const K = require("./kit.cjs"), page = await K.open({ ...o, init: new Function("slow", `(${slowTime})(slow, true);(${cursor})()`), initArg: slow });
  let at = [(o.width || 1440) * 0.62, (o.height || 900) * 0.55]; const wait = (ms) => page.waitForTimeout(ms * slow);
  if (before) await before(page, K);
  await page.mouse.move(...at); const rec = await record(page, path.resolve(out), { slow, fps, crf });
  const place = async (sel, dx = 0.5, dy = 0.5) => { const l = typeof sel === "string" ? page.locator(sel).first() : sel, b = await l.boundingBox(); if (!b) throw Error("Not on the page: " + sel); return [b.x + b.width * dx, b.y + b.height * dy]; };
  const glide = async (to, ms) => { const from = at, n = Math.max(8, Math.round((ms / 1000) * fps)), t0 = Date.now(); for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; at = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
    await page.mouse.move(...at); const left = t0 + (ms * slow * i) / n - Date.now(); if (left > 0) await page.waitForTimeout(left); } };
  const a = { page, K, hold: wait, async move(sel, ms = 700, dx, dy) { await glide(Array.isArray(sel) ? sel : await place(sel, dx, dy), ms); }, async click(sel, ms = 700, dx, dy) { await a.move(sel, ms, dx, dy); await wait(90); await page.mouse.down(); await wait(70); await page.mouse.up(); await wait(120); },
    async wheel(px, ms = 900) { const n = Math.max(6, Math.round((ms / 1000) * fps)); let done = 0; const t0 = Date.now(); for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, d = px * e - done; done += d; await page.mouse.wheel(0, d); const left = t0 + (ms * slow * i) / n - Date.now(); if (left > 0) await page.waitForTimeout(left); } },
    async type(text, ms = 90) { for (const c of text) { await page.keyboard.type(c); await wait(ms); } }, nav: async (id, ms = 800) => a.click(`[data-nav="${id}"]`, ms) };
  let bad = null; try { await act(a); } catch (e) { bad = e; }
  const r = await rec.stop(); console.log("filmed", out, JSON.stringify(r), JSON.stringify(page.kit)); await page.context().close(); if (bad) throw bad; return r;
}

module.exports = { slowTime, record, show };

if (require.main === module) (async () => {
  const [dir, base, out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, "").split("="))), slow = +opt.slow || 6;
  const sim = require("./sim.cjs"), t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(0) + " s";
  const { sim: page } = await sim.open({ dir, base, width: +opt.width || 1440, height: +opt.height || 900, init: slowTime, initArg: slow });
  const rec = await record(page, path.resolve(out), { slow, fps: +opt.fps || 30 });
  const r = await sim.play(page, { scenes: opt.scenes ? opt.scenes.split(",").map(Number) : null, every: 1e6, slow, shot: async () => {} });
  console.log("filmed", JSON.stringify(await rec.stop()), "after", at(), "scenes", (r?.scenes || []).map((s) => `${s.n}:${s.dur}`).join(" "), "errors", r?.errors, JSON.stringify(page.kit));
  await sim.close();
})().catch(async (e) => { console.error(String(e.stack || e)); await require("./sim.cjs").close(); process.exit(1); });
