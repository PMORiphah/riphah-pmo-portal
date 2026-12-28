// One slow move of the camera along the page, tied to the words of a line: the film's travelling shot.
//   { travel: [stop, …] }   a step of scenes.js. It starts the move and goes on at once: light and figures follow in their own steps, with { view: "stay" }.
//   { nav, from: stop }     the page opens on that stop already: the camera glides there while the page is still covered.
// A stop: { on: target(s), zoom, y?: target, dx?, dy? }  these parts in the middle of what the caption bar leaves free, enlarged; y: whose middle gives the height;
//         { on: target, fit: 0.8 }                       this one as high as that part of the free height (1.5 to 2.7 times)
//         { fill: target }                               this picture fills the window above the caption bar (of a very wide one two thirds stay in sight)
//         { whole: true }                                the whole page
//   and when it is reached: { word | phrase, nth?, plus? }  so many seconds after that word begins (a word that is not said leaves the stop out),
//         { end: s }                                     s seconds after the line's last word,   { s }  s seconds after the line began
//         scroll: target                                 on the way from the stop before it the page scrolls so that this stands there when it is reached
// The way leads through all stops without stopping, gently off at the start and gently on to the last. Any other movement of the camera ends it; a pause
// holds it, and as the line is said again from its start the rest of the way is timed anew. With reduced motion the page only stands at the right
// place in time; in the rehearsal nothing moves.
import { all } from "./dom.js";
import { START_DELAY } from "./speech.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), W = () => window.innerWidth, H = () => window.innerHeight, KEYS = ["x", "y", "w"], STEP = 33;
const list = (t) => (Array.isArray(t) ? t : [t]).flatMap((x) => all(x)), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const boxOf = (els, up = 0) => { const rs = els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1); if (!rs.length) return null; const x = Math.min(...rs.map((r) => r.left)), y = Math.min(...rs.map((r) => r.top)) - up; return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - up - y }; };

/** The view of a stop; up: how far the page will have scrolled by then. Never beyond the page, and the menu is never cut in half. */
export function viewOf(film, stop, up = 0) {
  if (stop.whole) return { x: 0, y: 0, w: W() }; const edge = film.menuEdge || 0, room = film.bar.top - 6, b = boxOf(list(stop.on || stop.fill), up); if (!b) return null; const mid = stop.y ? boxOf(list(stop.y), up) : null;
  const zoom = stop.fill ? Math.min(Math.max(room / b.h, (W() * 1.001) / b.w), W() / (0.68 * b.w)) : stop.fit ? clamp((stop.fit * room) / b.h, 1.5, 2.7) : stop.zoom || 1.6, w = Math.min(W() / zoom, W() - edge), k = W() / w, cx = b.x + b.w / 2 + (stop.dx || 0), cy = mid ? mid.y + mid.h / 2 : b.y + b.h / 2, h = H() / k;
  return { x: clamp((stop.left ? b.x + (stop.dx || 0) : cx - w / 2), edge, W() - w), y: clamp(cy + (stop.dy || 0) - room / k / 2, 0, H() - h), w };
}

/** The way through the stops [{ t, v }] (t in ms, the first at 0): cubic, never past a stop, then smoothed so that no change of speed is seen. */
export function wayThrough(stops, speed) {
  const n = stops.length, T = stops.at(-1).t, N = Math.max(12, Math.round(T / STEP)), out = Array.from({ length: N + 1 }, () => ({ o: 1, r: 0 }));
  for (const k of KEYS) {
    const y = stops.map((s) => s.v[k]), h = [], d = []; for (let i = 0; i < n - 1; i++) { h.push(Math.max(1, stops[i + 1].t - stops[i].t)); d.push((y[i + 1] - y[i]) / h[i]); }
    const m = y.map((_, i) => { if (i === 0) return speed ? speed[k] / 1000 : 0; if (i === n - 1) return 0; const a = d[i - 1], b = d[i]; if (a * b <= 0) return 0; const p = 2 * h[i] + h[i - 1], q = h[i] + 2 * h[i - 1]; return (p + q) / (p / a + q / b); });
    const at = (t) => { let i = 0; while (i < n - 2 && t > stops[i + 1].t) i++; const u = (t - stops[i].t) / h[i], v = u * u, w = v * u; return y[i] * (2 * w - 3 * v + 1) + m[i] * h[i] * (w - 2 * v + u) + y[i + 1] * (3 * v - 2 * w) + m[i + 1] * h[i] * (w - v); };
    const raw = out.map((_, i) => at((T * i) / N)), R = 9, g = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-(((i - R) / 4.2) ** 2) / 2)), sum = g.reduce((a, b) => a + b);
    // At both ends the row goes on as its own mirror image, so the smoothed way starts and ends exactly where it should.
    const far = (i) => (i < 0 ? 2 * raw[0] - raw[Math.min(N, -i)] : i > N ? 2 * raw[N] - raw[Math.max(0, 2 * N - i)] : raw[i]); out.forEach((q, i) => { q[k] = g.reduce((a, f, j) => a + f * far(i + j - R), 0) / sum; });
  }
  return { views: out, ms: T };
}

/** The camera goes to a stop while the page is covered. */
export async function openOn(film, stop) {
  if (film.calm || film.state.moment || !film.inPlace) return; await film.part(); const v = viewOf(film, stop); if (!v) return;
  film.camera.travelling = {}; if (film.apart) film.camera.cut({ o: 1, r: 0, ...v }); else film.camera.go(v, { ms: 460 });
}

export function travel(d, b, ctx) {
  const film = d.film; if (!film) return; const cam = film.camera, api = d.api(ctx), line = d.line, stops = (typeof b.travel === "function" ? b.travel(api) : b.travel).filter(Boolean);
  const due = (s) => { const from = (line?.spokeAt ?? d.clock.now()) + START_DELAY, per = 60 / (line?.wpm || 135); if (s.end != null) return from + (line?.words || 0) * per + s.end; if (s.s != null) return from - START_DELAY + s.s; const k = d._wordIndex(s, line, api); return k < 0 ? null : from + k * per + (s.plus ?? 0.5); };
  if (film.calm) {   // nothing moves: the page simply stands at the stop in time for its light
    const s = stops.find((x) => x.scroll), t = s && due({ ...s, plus: -0.3 }), el = s && list(s.scroll)[0]; if (t == null || !el) return;
    (async () => { while (d.paused || d.clock.now() < t) { await sleep(60); if (ctx.signal?.aborted) return; } const r = el.getBoundingClientRect(); film.roll(film.plan(el, r.top, r.height, "center"), true); })(); return;
  }
  const me = (cam.travelling = {}); let done = 0, mine = null; film.set({ top: false });
  const lay = () => {
    const now = d.clock.now(), v0 = cam.now(), sp = cam.speed(), way = [{ t: 0, v: v0 }]; let up = 0, moves = null, roll = null;
    stops.forEach((s, i) => {
      if (i < done) return; let t = due(s); const last = i === stops.length - 1; if (t == null) { if (!last) return; t = now; } t = (t - now) * 1000; if (t < 250 && !last) return;
      const el = s.scroll && list(s.scroll)[0]; if (el && !moves) { const r = el.getBoundingClientRect(); moves = film.plan(el, r.top, r.height, "center"); up = moves.reduce((a, m) => a + m.to - m.from, 0); roll = { from: way.at(-1).t, to: t }; }
      const v = viewOf(film, s, up); if (v) way.push({ t: Math.max(t, way.at(-1).t + (last ? 1100 : 420)), v, i });
    });
    if (way.length < 2) return false;
    // Still coming from an earlier movement: that one runs out first, or the long way to the first stop would carry it too far.
    if (sp && way[1].t > 900 && KEYS.some((k) => Math.abs(sp[k]) > 4)) way.splice(1, 0, { t: 360, v: Object.fromEntries(KEYS.map((k) => [k, v0[k] + sp[k] * 0.12])) }); const { views, ms } = wayThrough(way, cam.speed()); mine = { way, t0: now, roll: moves?.length ? () => { mine.roll = null; film.roll(moves, false, Math.max(900, roll.to - roll.from)); } : null, rollAt: roll?.from }; cam.along(views, { ms }); mine.path = cam.path; return true;
  };
  (async () => {
    try {
      if (!lay()) return;
      for (;;) {
        await sleep(40); if (ctx.signal?.aborted || cam.travelling !== me || (cam.path && cam.path !== mine.path)) return;
        const gone = (d.clock.now() - mine.t0) * 1000; if (mine.roll && gone >= mine.rollAt && !d.paused) mine.roll(); for (const s of mine.way) if (s.i != null && s.t <= gone) done = Math.max(done, s.i + 1);
        if (d.paused) {
          if (!cam.path) return; const v = cam.now(), q = cam.speed(), rest = {}; for (const k of KEYS) rest[k] = v[k] + q[k] * 0.16; film.rolling?.ok(); film.rolling = null; cam.go(rest, { ms: 420 });
          while (d.paused) { await sleep(40); if (ctx.signal?.aborted || cam.travelling !== me) return; } await sleep(90); if (ctx.signal?.aborted || cam.travelling !== me || !lay()) return;
        } else if (!cam.path) return;
      }
    } finally { if (cam.travelling === me) cam.travelling = null; }
  })();
}
