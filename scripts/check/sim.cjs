// Plays the PMO Simulation on the invented data and photographs it. See README.md.
//   node scripts/check/sim.cjs <built dir> <base> <out dir> [--scenes=1,4,12-14] [--every=2] [--width=1440] [--height=900] [--share]
// Without --scenes the whole run plays (about four minutes: run it in the background). Prints one line per scene and the run's report.
const fs = require("node:fs"), path = require("node:path"), K = require("./kit.cjs");
const PLACE = "[data-sim-ui='begin']";

/** open({ dir, base, look, width, height, edit, calm, before(portal), … }) → { portal, sim }: the launcher pressed, the new tab rehearsed and ready to start. */
async function open(o) {
  const portal = await K.open({ base: "/riphah-pmo-portal/preview/", role: "pmo", ...o });
  await portal.locator('[data-tour="sim-launch"]').first().click(); await portal.waitForSelector('[role="dialog"]');
  const start = portal.getByRole("button", { name: "Start Simulation" }); await start.waitFor({ timeout: 30000 });
  await portal.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Start Simulation/.test(b.textContent) && !b.disabled), null, { timeout: 60000 })
    .catch(async () => { throw Error("The launcher never became ready: " + (await portal.locator('[role="dialog"]').innerText()).slice(-900)); });
  if (o.before) { await o.before(portal); await portal.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Start Simulation/.test(b.textContent) && !b.disabled), null, { timeout: 60000 }); }   // choices in the launcher
  if (o.launcher) await portal.screenshot({ path: o.launcher });
  const [sim] = await Promise.all([portal.context().waitForEvent("page", { timeout: 20000 }), start.click()]);
  const log = { console: [], errors: [] }; sim.kit = log;
  sim.on("console", (m) => { if (m.type() === "error" || /\[simulation\]/.test(m.text())) log.console.push(m.text().slice(0, 400)); });
  sim.on("pageerror", (e) => log.errors.push(String(e.stack || e).slice(0, 500)));
  await sim.waitForSelector(PLACE, { timeout: 60000 }).catch(async () => { throw Error("The Simulation did not open: " + log.errors.concat(log.console).join(" / ").slice(0, 900) + " " + (await sim.locator("body").innerText()).slice(0, 700) + "\nportal: " + JSON.stringify(portal.kit).slice(0, 600) + " " + (await portal.locator('[role="dialog"]').innerText().catch(() => "")).slice(-500)); });
  await sim.waitForFunction(() => window.__PMO_SIM_STATE__?.phase === "begin", null, { timeout: 240000 })
    .catch(async () => { throw Error("The rehearsal never ended: " + (await sim.locator(PLACE).innerText()).slice(0, 900)); });
  await sim.waitForTimeout(400);
  return { portal, sim };
}
const state = (sim) => sim.evaluate(() => { const d = window.__PMO_SIM_DIRECTOR__, s = d?.state || {}; return { phase: s.phase, n: s.sceneN, i: s.scene, caption: s.caption, short: s.short, note: s.note, t: d?.clock.now() || 0, presenter: s.presenter }; });
/** What the rehearsal found: scenes left out, lines that fell back, refused actions. */
const rehearsal = (sim) => sim.evaluate(() => { const r = window.__PMO_SIM_PREFLIGHT__ || null; return r && { ok: r.ok, critical: r.critical, projected: r.projected, scenes: (r.scenes || []).filter((s) => s.skipped || (s.notes || []).length).map((s) => ({ n: s.n, skipped: s.skipped, reason: s.reason, notes: s.notes })) }; });

/** "1,3-21": scene 1, then everything from scene 3 to scene 21 in one go. */
const spans = (t) => (t ? t.split(",").map((x) => { const [a, b = a] = x.split("-").map(Number); return [a, b]; }) : null);
/** Plays scenes (or everything) and calls shot(name, state) every `every` seconds. */
async function play(sim, { scenes = null, every = 2, shot, slow = 1 }) {
  const seen = new Map();
  const watch = async (until, ms) => { const end = Date.now() + ms * slow; let last = 0; while (Date.now() < end) { const s = await state(sim); if (until(s)) return s; if (s.phase === "running" && Date.now() - last >= every * 1000) { last = Date.now(); const k = (seen.get(s.n) || 0) + 1; seen.set(s.n, k); await shot(`${String(s.n).padStart(2, "0")}-${k}`, s); } await sim.waitForTimeout(120); } return null; };
  if (!scenes) {
    await sim.locator("[data-sim-start]").click(); await watch((s) => s.phase === "closing", 300000); await sim.waitForTimeout(6500 * slow); await shot("99-closing", await state(sim));
  } else for (const [n, to] of scenes) {
    await sim.evaluate((n) => { const d = window.__PMO_SIM_DIRECTOR__; d.jumpTo(d.indexOf(n)); }, n);
    await sim.waitForFunction((n) => window.__PMO_SIM_DIRECTOR__.state.sceneN === n, n, { timeout: 15000 * slow }); let there = n === to; await watch((s) => { if (s.n === to) there = true; return s.phase === "closing" || (there && s.n !== to); }, 240000);
  }
  if (scenes) await sim.evaluate(() => window.__PMO_SIM_DIRECTOR__.stop());
  return sim.evaluate(() => { const r = window.__PMO_SIM_REPORT__; return r && { total: r.total, cut: r.cut, governor: r.governor, errors: r.errors, scenes: r.scenes.map((s) => ({ n: s.n, start: s.start, dur: s.dur, short: s.short, skipped: s.skipped, reason: s.reason, use: s.use, notes: s.notes, waits: s.waits, bad: (s.figureChecks || []).filter((f) => !f.ok).map((f) => f.slot) })) }; });
}
/** One picture per chapter's worth of shots: <out>/sheet-1.jpg … */
async function sheets(portal, dir, per = 12) {
  const files = fs.readdirSync(dir).filter((f) => /^\d\d-.*\.jpg$/.test(f)).sort(), page = await portal.context().browser().newPage({ viewport: { width: 1800, height: 1000 } }); const out = [];
  for (let i = 0; i < files.length; i += per) { const part = files.slice(i, i + per);
    await page.setContent(`<body style="margin:0;background:#0b0f14;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;font:14px sans-serif;color:#fff">${part.map((f) => `<div><img style="width:100%;display:block" src="data:image/jpeg;base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}">${f}</div>`).join("")}`);
    const f = path.join(dir, `sheet-${out.length + 1}.jpg`); await page.waitForTimeout(150); await page.screenshot({ path: f, fullPage: true, type: "jpeg", quality: 78 }); out.push(f); }
  await page.close(); return out;
}
const close = () => K.close();
module.exports = { spans, open, play, state, rehearsal, sheets, close };

if (require.main === module) (async () => {
  const [dir, base, out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, "").split("=")));
  fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (/^(\d\d-.*|sheet-\d+)\.jpg$/.test(f)) fs.rmSync(path.join(out, f));
  const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(0) + " s";
  const { portal, sim } = await open({ dir, base, width: +opt.width || 1440, height: +opt.height || 900, launcher: path.join(out, "launcher.png") });
  await sim.screenshot({ path: path.join(out, "begin.png") }); console.log("ready after", at()); console.log("rehearsal", JSON.stringify(await rehearsal(sim), null, 1));
  const r = await play(sim, { scenes: spans(opt.scenes), every: +opt.every || 2, shot: (name, s) => sim.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 82 }).then(() => fs.appendFileSync(path.join(out, "captions.txt"), `${name}\t${s.t.toFixed(1)}\t${s.caption}\n`)) });
  for (const s of r?.scenes || []) console.log(String(s.n).padStart(2), String(s.start).padStart(7), String(s.dur).padStart(6), s.short ? "short" : "     ", s.skipped ? "LEFT OUT " + s.reason : "", s.bad.length ? "FIGURES " + s.bad : "", (s.notes || []).join(" | "));
  console.log("total", r?.total, "cut", r?.cut, "errors", r?.errors, "page", JSON.stringify(sim.kit), "portal", JSON.stringify({ errors: portal.kit.errors, outside: portal.kit.outside }));
  console.log("sheets", await sheets(portal, out)); console.log("done after", at()); await close();
})().catch(async (e) => { console.error(String(e.stack || e)); await close(); process.exit(1); });
