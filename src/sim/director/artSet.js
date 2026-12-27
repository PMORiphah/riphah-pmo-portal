// The film set of the Simulation: what it shows for each screen, where things stand, and the one canvas that draws it (StageArt mounts it).
// A gateway of light in a hall at night: the arch of the University's crest, still water in front. The same arch is the start screen's progress,
// frames the opening's title, lets the camera through into the portal, names each chapter, and stands six times in a row at the end.
import { useEffect, useLayoutEffect, useState } from "react";
import { createArt } from "./artEngine.js";
import { createStill } from "./artStill.js";

const TIP = 1.4005, SIX = [0, 1, 2, 3, 4, 5], each = (f) => Object.fromEntries(SIX.flatMap((i) => f(i)));
const OFF = { cx: 0, cy: 0, cr: 1, cl: 0, al: 0, ad: 1, flare: 0, rings: 1, ringx: -200, dark: 1, rise: 1, rl: 0, bl: 1, bf: 1, ...each((i) => [["d" + i, 0], ["l" + i, 0], ["h" + i, 0]]) };

/** Where everything stands in a window of w × h; bar: what the caption bar takes at the bottom while the film plays (the start and closing screens only have the data line there). */
export function place(name, w, h, bar) {
  const u = Math.min(w / 1366, h / 768), v = { ...OFF }, foot = Math.max(34, h * 0.044); let pane = null;
  const arch = (x, half, leg, floor) => { v.floor = floor; v.leg = leg; v.ax = x; v.aw = Math.min(half, (floor - 46 * u) / (leg + TIP)); v.ar = v.aw * 0.05; v.al = 1; };
  const stand = (x, width, gap) => { const height = width * h / w; pane = { x: x - width / 2, y: v.floor - gap - height, w: width, h: height }; };
  if (name === "start") { arch(w * 0.745, w * 0.2, 1.06, h - foot - 84 * Math.max(u, 0.9)); stand(v.ax, v.aw * 1.62, v.aw * 0.09); Object.assign(v, { cx: w * 0.2, cy: h * 0.42, cr: w * 0.34, cl: 0.5, ringx: Math.min(w * 0.482, 0.052 * w + 820) }); }
  else if (name === "opening") arch(w * 0.5, w * 0.24, 1.08, Math.min(h * 0.86, h - bar + 6));
  else if (name === "chapter") { arch(w * 0.235, w * 0.168, 1.02, Math.min(h * 0.86, h - bar + 6)); const left = v.ax + v.aw * 1.16, width = Math.min(w * 0.56, w - left - 44 * u); stand((left + w - 44 * u) / 2, width, v.aw * 0.1); }
  else { arch(w * 0.5, w * 0.24, 1.08, h * 0.8); v.al = 0; }
  const looks = name === "looks", rw = (looks ? 90 : 74) * u, gap = Math.min((looks ? 211 : 198) * u, (w - 2 * rw - (looks ? 56 : 80) * u) / 5); Object.assign(v, { rw, rp: gap, rx: w / 2 - gap * 2.5, rr: 5 * u, rleg: 1.22 });
  if (looks) { v.floor = h - bar - 58 * u; Object.assign(v, { rl: 1, rleg: (v.floor - 30 * u) / rw - TIP, cx: w / 2, cy: h * 0.3, cr: w * 0.5, cl: 0.22 }); }   // six windows as tall as the hall, their names on the water below
  if (name === "closing") Object.assign(v, { rl: 1, floor: h * 0.795, cx: w / 2, cy: h * 0.2, cr: w * 0.3, cl: 0.3 });
  Object.assign(v, { bx: name === "closing" || looks ? w / 2 : v.ax, br: w * 0.6 });
  return { u, v, w, h, foot, floor: v.floor, arch: { x: v.ax, half: v.aw, tip: v.floor - (v.leg + TIP) * v.aw, thick: v.ar }, pane, windows: SIX.map((i) => ({ x: v.rx + i * gap, half: rw, tip: v.floor - (v.rleg + TIP) * rw })) };
}

const barNow = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-b")) || 120;
const S = { name: null, canvas: null, art: null, raf: 0, drawn: 1, off: 0 };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function run() {
  cancelAnimationFrame(S.raf); if (!S.art || !S.name) return; let fence = null, sent = 0, cost = 16, rest = 0; const gl = S.art.gl;
  if (calm() || !gl) { S.art.step(1e12); S.art.draw(12); return; }
  // a new picture only when the last one is really done; a slow machine gets fewer pictures, never blurred ones
  const loop = (now) => { S.raf = requestAnimationFrame(loop); if (document.hidden) return;
    if (fence) { if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && now - sent < 400) return; gl.deleteSync(fence); fence = null; cost += (now - sent - cost) * 0.3; if (cost > 45) rest = now + cost * 0.6; }
    if (now < rest) return; S.art.step(now); S.art.draw(now / 1000 % 3600); fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); sent = now; };
  S.art.step(performance.now()); S.art.draw(performance.now() / 1000 % 3600); S.raf = requestAnimationFrame(loop);
}
const glide = (goal, ms, ease, wait) => { S.art?.to(goal, calm() || !S.art.gl ? 0 : ms, performance.now(), ease, wait); if (S.art && (calm() || !S.art.gl)) run(); };
const visible = (on) => { if (S.canvas) S.canvas.style.visibility = on ? "visible" : "hidden"; };
/** When window i of the six looks fills with light, in ms after they appear. */
export const litAt = (i) => 760 + i * 350;
const window6 = (from, at) => { SIX.forEach((i) => { glide({ ["d" + i]: 1 }, 900, "out", from + i * 90); glide({ ["l" + i]: 1 }, 700, "out", at ? at(i) : from + 420 + i * 90); }); };

/** The canvas is there (or gone). */
export function mountSet(canvas) {
  if (!canvas) { cancelAnimationFrame(S.raf); S.art?.free?.(); S.canvas = S.art = null; return; }
  S.canvas = canvas; const make = (v) => { S.art = createArt(canvas, v) || createStill(canvas, v); fit(); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(S.raf); });
  canvas.addEventListener("webglcontextrestored", () => { make(S.art.V); run(); });
  const first = S.name; S.name = null; make(place(first || "start", window.innerWidth, window.innerHeight, barNow()).v); visible(false); if (first) show(first);
}
function fit() { const w = window.innerWidth, h = window.innerHeight; S.art.size(w, h, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4.2e6 / (w * h)))); }

/** Brings a screen's set: "start", "opening", "chapter", "looks", "closing". The same arch glides from one to the next while the set is in view. */
export function show(name, seen = !!S.name) {
  if (S.name === name) return; const p = place(name, window.innerWidth, window.innerHeight, barNow()), from = S.name; S.name = name; clearTimeout(S.off); if (!S.art) return;
  const lit = {}; for (const i of SIX) { lit["d" + i] = 0; lit["l" + i] = 0; lit["h" + i] = 0; } const { ad, ...v } = p.v; for (const k in lit) delete v[k];
  if (name === "start") v.ad = S.drawn; else if (name !== "closing" && name !== "looks") v.ad = 1;
  if (seen && from) { if (name === "closing" || from === "closing") glide({ al: 0, rl: 0 }, 350); glide(v, name === "opening" ? 1000 : 800, "cam"); }
  else { S.art.to({ ...v, ...lit }); if (name === "chapter") { S.art.to({ aw: v.aw * 1.1, ax: v.ax - v.aw * 0.12, rings: 2 }); glide({ aw: v.aw, ax: v.ax, rings: 1 }, 1100, "out"); } }
  if (name === "opening") { glide({ flare: 1 }, 500, "inOut", 700); glide({ flare: 0.25 }, 1400, "inOut", 1200); }
  if (name === "closing") { S.art.to(lit); window6(250); }
  if (name === "looks") { S.art.to(lit); window6(60, litAt); }
  visible(true); run();
}
/** The camera goes through the arch, together with camera.rest({ ms }): the arch flies past on both sides, the portal comes forward inside it. */
export function through(ms = 1700, wait = 0) { const p = place("opening", window.innerWidth, window.innerHeight, barNow()), k = 6, eye = p.floor - p.arch.half * 1.15; glide({ aw: p.v.aw * k, ar: p.v.ar * k * 0.8, floor: eye + (p.floor - eye) * k, flare: 0, rings: 0.4 }, ms, "cam", wait); }
/** The screen `name` is gone: the set stops, unless another screen has taken it over. */
export function leave(name, wait = 0) { if (S.name !== name) return; clearTimeout(S.off); S.off = setTimeout(() => { if (S.name !== name) return; S.name = null; cancelAnimationFrame(S.raf); visible(false); }, wait); }
/** Start was pressed: the words of the start screen go out, then the arch glides to the middle, where the opening's title takes it over. */
export function useSetOff(leaving) { useEffect(() => { if (!leaving) return undefined; const t = setTimeout(() => show("opening"), 170); return () => clearTimeout(t); }, [leaving]); }
/** How far the great arch is drawn (0 to 1): the rehearsal's progress. */
export function progress(x) { const from = S.drawn; S.drawn = x; if (S.name !== "start" || x === from) return; glide({ ad: x }, 900, "out"); if (x >= 1) { glide({ flare: 1 }, 450, "out", 500); glide({ flare: 0.2 }, 1600, "inOut", 1000); } }
/** A window of the row under the pointer. */
export function touch(i, on) { glide({ ["h" + i]: on ? 1 : 0 }, on ? 260 : 600, "out"); }

/** A screen's set for as long as the screen is there; returns where things stand (place), again when the window changes. */
export function useSet(name, { wait = 0, on = true } = {}) {
  const read = () => place(name, window.innerWidth, window.innerHeight, barNow()), [at, setAt] = useState(read);
  useLayoutEffect(() => { if (!on) return undefined; show(name); return () => leave(name, wait); }, [name, on]); // eslint-disable-line react-hooks/exhaustive-deps
  // Only when the window or the caption bar really changed: other changes on <html> must not stop a glide.
  useEffect(() => { const size = () => [window.innerWidth, window.innerHeight, barNow()].join(); let was = size();
    const re = () => { const is = size(); if (is === was) return; was = is; const p = read(); setAt(p); if (S.name !== name || !S.art) return; fit(); const { ad, ...v } = p.v; for (const i of SIX) for (const k of "dlh") delete v[k + i]; S.art.to(v); run(); };
    const mo = new MutationObserver(re); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] }); window.addEventListener("resize", re); return () => { mo.disconnect(); window.removeEventListener("resize", re); }; }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  return at;
}
