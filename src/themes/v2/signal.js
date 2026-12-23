// Monsoon (Version 2.0; schema key "signal", the round-1 key, kept so a saved choice still finds it). A rainy night seen
// through the office window: amber street lamps, lit windows, tail lights and a teal sign, all out of focus as clean
// round discs; the wet street below draws each light out into a long broken streak; rain stands on the glass in front.
//
// How it is drawn (Dec 2026, the crisp round). The picture used to be a WebGL shader that ran every pixel of every frame,
// so on an ordinary laptop the engine had to lower its resolution and the night went soft and brown. Now it is PAINTED,
// once, at the screen's own resolution: `street` paints the city, `rainOn` the drops (each one a small lens that shows the
// street upside down). Each frame only lays a few moving lights between those two pictures, so the art is razor sharp on
// every machine and costs almost nothing.
//  - the dashboard header and the Projects strip / project header are canvases of the living engine (layer, draw2d);
//  - the page headers, the sidebar and the phone's tab bar show the same street as a picture (blob URLs in --ms-* variables);
//  - the living budget (src/living/river.js) paints its window with the same two functions.
// Nothing bright is ever painted under text: `free(x, y, r)` is 0 there and lights, streaks and drops all ask it.
// Motion: lamps that breathe, one car now and then, a drop that slides, a drop that lands, and the hand that wipes the
// glass clear (the rain gathers again in about 6 s). Nothing here runs until the builder is called.
import { chrome2, font, alive, layer, livingCss, enterCss } from "./kit2.js";

const QUINT = "cubic-bezier(.22,1,.36,1)";      // condense: ease-out-quint

// ── the picture ─────────────────────────────────────────────────────────────────────────────────────────────────────
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const seeded = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ink = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const smoothN = (seed) => { const r = seeded(seed), t = Array.from({ length: 256 }, r); return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(t[i & 255], t[(i + 1) & 255], u); }; };
const LAMP = [255, 166, 58], SODIUM = [255, 146, 24], WINDOW = [255, 214, 150], HEAD = [255, 244, 226], TAIL = [255, 52, 58], SIGN = [64, 214, 235], BLUE = [92, 156, 255];

// one light out of focus: the aperture's own disc. A clean edge, a bright rim, a flat translucent middle.
function disc(x, X, Y, r, c, a, hot = 0) {
  const w = [mix(c[0], 255, .4) | 0, mix(c[1], 255, .4) | 0, mix(c[2], 255, .4) | 0];
  if (r < 3.2) { x.fillStyle = ink(w, Math.min(1, a * 1.25)); x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); return; }
  const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, hot ? ink([mix(c[0], 255, .7) | 0, mix(c[1], 255, .7) | 0, mix(c[2], 255, .7) | 0], a) : ink(c, a * .80)); if (hot) g.addColorStop(.40, ink(w, a * .92)); g.addColorStop(.70, ink(c, a * .82)); g.addColorStop(.90, ink(c, a * .97)); g.addColorStop(1, ink(w, a));
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
  x.strokeStyle = ink(w, a * .85); x.lineWidth = Math.min(1.3, .5 + r * .05); x.beginPath(); x.arc(X, Y, r - x.lineWidth / 2, 0, TAU); x.stroke();
}
function glow(x, X, Y, r, c, a) { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, ink(c, a)); g.addColorStop(.35, ink(c, a * .34)); g.addColorStop(1, ink(c, 0)); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }

export { street, rainOn, lens };   // the living budget's window is painted with the same brush

// w, h in css px, q = device pixels per css px. hz = the kerb line. free(x, y, m) = how open the glass is there (0 under text .. 1)
function street(w, h, q, { seed = 7, hz = h * .8, vx = w * .62, free = () => 1, dim = 1, big = 1, dense = 1, lamps = 1, rise = .72, wet = 190, haze = 1, roofs = 1 } = {}) {
  const c = canvasOf(w * q, h * q), x = c.getContext("2d"), r = seeded(seed), H = hz, depth = h - hz; x.scale(q, q);
  let g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, "#0A1739"); g.addColorStop(.5, "#0C1D48"); g.addColorStop(1, "#143067"); x.fillStyle = g; x.fillRect(0, 0, w, hz + 1);
  g = x.createLinearGradient(0, hz, 0, h); g.addColorStop(0, "#0F2350"); g.addColorStop(.4, "#0A1839"); g.addColorStop(1, "#081433"); x.fillStyle = g; x.fillRect(0, hz, w, depth);
  const n1 = smoothN(seed + 3), n2 = smoothN(seed + 9);
  // far out of focus: roofs, the low cloud, the sodium haze on it. Painted small and enlarged: softness without a blur filter
  if (roofs || haze) { const k = 1 / 9, s = canvasOf(w * k, hz * k + 1), y = s.getContext("2d"); y.scale(k, k); let bx = -30 * r();
    while (roofs && bx < w) { const bw = 22 + 74 * r(), bh = H * (.14 + .46 * r() * (.5 + .8 * n1(bx / 140))); g = y.createLinearGradient(0, hz - bh, 0, hz); g.addColorStop(0, `rgba(4,9,26,${.5 + .4 * r()})`); g.addColorStop(1, "rgba(6,13,34,.35)"); y.fillStyle = g; y.fillRect(bx, hz - bh, bw, bh); bx += bw * (.8 + .4 * r()); }
    y.globalCompositeOperation = "lighter"; for (let i = 0; haze && i < 4 + w / 170; i++) { const p = r(); glow(y, r() * w, hz - H * .04 * r(), H * (.22 + .28 * r()), p < .62 ? SODIUM : p < .82 ? SIGN : TAIL, (p < .62 ? .17 : .12) * dim * haze); }
    x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, w, s.height / k); }
  const L = [];
  const put = (X, Y, R, col, a, halo = 1, hot = 0) => { if (X < R + 1.5 || X > w - R - 1.5 || Y < R + 2 || free(X, Y, R) < .62) return;      // never cut by the frame
    a *= dim; if (halo) { x.globalCompositeOperation = "lighter"; glow(x, X, Y, R * 2.6 + 9, col, a * .24 * halo); x.globalCompositeOperation = "source-over"; } disc(x, X, Y, R, col, a, hot); L.push({ x: X, y: Y, r: R, c: col, a }); };
  // windows across the street, tiny and lit here and there
  for (let i = 0; i < w / 60 * dense; i++) { const X = r() * w, Y = hz - 8 - r() * H * .42, m = 2 + (r() * 4 | 0), t = 2 + (r() * 4 | 0); for (let a = 0; a < m; a++) for (let b = 0; b < t; b++) { if (r() < .5) continue; const f = free(X + a * 5.4, Y + b * 6.2, 3); if (f < .4 || Y + b * 6.2 > hz - 3) continue; x.fillStyle = ink(r() < .84 ? WINDOW : SIGN, (.16 + .42 * r()) * f * dim); x.beginPath(); x.arc(X + a * 5.4, Y + b * 6.2, 1.05, 0, TAU); x.fill(); } }
  // the large discs first, never two on top of each other; the small bright lights over them
  const G = [], apart = (X, Y, R) => G.every((k) => Math.hypot(k[0] - X, k[1] - Y) > (k[2] + R) * 1.05);
  for (let i = 0; i < w / 70 * dense; i++) { const X = r() * w, R = (7.5 + 10 * r() * r()) * big, Y = hz - R * .7 - Math.pow(r(), 1.5) * H * rise, p = r(), hot = r() < .2, a = .74 + .22 * r(); if (!apart(X, Y, R)) continue; const n = L.length; put(X, Y, R, p < .40 ? LAMP : p < .66 ? SODIUM : p < .82 ? SIGN : p < .90 ? BLUE : TAIL, a, .7, hot); if (L.length > n) G.push([X, Y, R]); }
  if (lamps) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = Math.pow(1.36, i) * 9, X = vx + s * (z * 2.3 + 8), Y = hz - 5 - Math.min(H * Math.min(.74, rise * 1.1), z * .92), R = clamp(1.6 + z * .10, 1.6, 9 * big); if (X < -40 || X > w + 40 || (R > 5 && !apart(X, Y, R))) continue; put(X, Y, R, LAMP, clamp(1 - z * .003, .55, 1)); }
  const n = Math.round(w / 5.4 * dense);
  for (let i = 0; i < n; i++) { const z = Math.pow(r(), 2.1), X = r() * w, Y = hz - 2 - z * H * rise, k = r(), R = 1.2 + 4.2 * r() * r() + (k > .90 ? 3 * big : 0), p = r(); put(X, Y, R, p < .42 ? LAMP : p < .60 ? WINDOW : p < .76 ? SIGN : p < .84 ? HEAD : p < .90 ? BLUE : TAIL, mix(1, .6, clamp((R - 2) / 7)) * (.6 + .4 * r()), R < 1.9 ? .5 : 1); }
  // traffic: pairs of head and tail lamps on the road
  for (let i = 0; i < w / 70; i++) { const X = r() * w, d = Math.abs(X - vx) / w, sz = 1.7 + 5 * d * (.6 + .7 * r()), Y = hz + 1 + sz * .4, red = X < vx ? r() < .3 : r() < .75, gap = sz * 3; for (const s of [-.5, .5]) put(X + s * gap, Y, sz, red ? TAIL : HEAD, red ? .95 : .8, .7); }
  // the wet road: each light drawn out into a long streak, broken by the ripples
  x.save(); x.beginPath(); x.rect(0, hz, w, depth); x.clip(); x.globalCompositeOperation = "lighter";
  for (const l of L) { const len = Math.min(depth, wet) * (.45 + .8 * n1(l.x / 23)), W0 = Math.min(11, 1.3 + l.r * .62), o = r() * 200, dimK = (l.r > 7.5 ? .5 : 1) * free(l.x, hz + Math.min(14, depth / 2), W0), hot = [mix(l.c[0], 255, .35) | 0, mix(l.c[1], 255, .35) | 0, mix(l.c[2], 255, .35) | 0];
    x.save(); x.translate(l.x, hz); x.scale(W0 * 1.9 / len, 1); g = x.createRadialGradient(0, 0, 0, 0, 0, len); g.addColorStop(0, ink(l.c, l.a * .50 * dimK)); g.addColorStop(.5, ink(l.c, l.a * .20 * dimK)); g.addColorStop(1, ink(l.c, 0)); x.fillStyle = g; x.fillRect(-len, 0, 2 * len, len); x.restore();
    for (let y = 1; y < len; y += 2.1 + y * .02) { const t = y / len, k = n2(o + y * .19), k2 = n2(o * 1.7 + y * .53); if (k < .36) continue; const W = W0 * (.35 + .95 * k2) * (.8 + t * .9), a = l.a * Math.pow(1 - t, 1.3) * clamp((k - .36) * 3) * .85 * dimK; if (a < .02 || free(l.x, hz + y, W) < .5) continue; x.fillStyle = ink(t < .5 ? hot : l.c, a); x.beginPath(); x.ellipse(l.x + (k2 - .5) * (2 + 8 * t), hz + y, W, .8 + t * .5, 0, 0, TAU); x.fill(); } }
  x.restore();
  x.globalCompositeOperation = "lighter"; g = x.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgba(255,${190 + 40 * n2(i) | 0},130,${(.05 + .30 * n1(i * 1.7)) * free(i / 12 * w, hz, 2)})`); x.fillStyle = g; x.fillRect(0, hz - .5, w, 1);
  // the rain itself, where a lamp lights it
  for (let i = 0; i < w / 3.2; i++) { const X = r() * w, Y = r() * hz, l = 7 + 16 * r(), f = free(X, Y + l / 2, 6); if (f < .9) continue; const a = .05 + .15 * n1(X / 50) * (Y / hz); x.strokeStyle = `rgba(190,215,255,${a})`; x.lineWidth = .7; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - l * .10, Y + l); x.stroke(); }
  x.globalCompositeOperation = "source-over";
  return { c, L };
}
// the pane's own midnight, laid over a part of the picture: from the left edge (left = [solid to, gone at], in px) and below `low` = [from, solid at]
function calmOver(c, w, h, q, { left, low }) {
  const o = canvasOf(w * q, h * q), y = o.getContext("2d"), x = c.getContext("2d"); let g;
  for (const [on, x0, y0, x1, y1] of [[left, left && left[0], 0, left && left[1], 0], [low, 0, low && low[1], 0, low && low[0]]]) { if (!on) continue;
    y.setTransform(q, 0, 0, q, 0, 0); y.globalCompositeOperation = "copy"; g = y.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0E2149"); g.addColorStop(.6, "#0B1A3D"); g.addColorStop(1, "#081433"); y.fillStyle = g; y.fillRect(0, 0, w, h);
    y.globalCompositeOperation = "destination-in"; g = y.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#000"); g.addColorStop(.5, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); y.fillStyle = g; y.fillRect(0, 0, w, h);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.drawImage(o, 0, 0); x.restore(); }
}
// a drop of rain on the glass: a small lens. The street upside down in it, a dark lip, light gathered along its lower edge, one highlight.
function lens(x, src, q, X, Y, r, o = {}) {
  const sw = src.width, sh = src.height, ry = r * (o.ry || 1.08);
  x.save(); x.translate(X, Y);
  if (r < 1.5) { x.fillStyle = `rgba(206,226,255,${o.a || .5})`; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.fillStyle = "rgba(4,10,28,.5)"; x.beginPath(); x.arc(r * .3, r * .45, r * .62, 0, TAU); x.fill(); x.restore(); return; }
  x.fillStyle = "rgba(2,6,20,.42)"; x.beginPath(); x.ellipse(.4, r * .22, r * 1.05, ry * 1.04, 0, 0, TAU); x.fill();
  const path = () => { x.beginPath(); x.moveTo(-r, 0); x.bezierCurveTo(-r, -ry * .62, -r * .56, -ry, 0, -ry); x.bezierCurveTo(r * .56, -ry, r, -ry * .62, r, 0); x.bezierCurveTo(r * 1.02, ry * .66, r * .6, ry, 0, ry); x.bezierCurveTo(-r * .6, ry, -r * 1.02, ry * .66, -r, 0); x.closePath(); };
  path(); x.save(); x.clip();
  const S = Math.max(46, r * 13) * q, sx = clamp((o.sx != null ? o.sx : X) * q - S / 2, 0, Math.max(0, sw - S)), sy = clamp((o.sy != null ? o.sy : Y + r * 3) * q - S / 2, 0, Math.max(0, sh - Math.min(S, sh))), Sh = Math.min(S, sh);
  x.scale(1, -1); x.drawImage(src, sx, sy, Math.min(S, sw), Sh, -r * 1.05, -ry * 1.05, r * 2.1, ry * 2.1); x.scale(1, -1);
  let g = x.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, "rgba(3,8,24,.66)"); g.addColorStop(.42, "rgba(3,8,24,.10)"); g.addColorStop(1, "rgba(120,170,255,.10)"); x.fillStyle = g; x.fillRect(-r * 1.1, -ry * 1.1, r * 2.2, ry * 2.2);
  g = x.createRadialGradient(0, -ry * .12, r * .55, 0, 0, r * 1.06); g.addColorStop(0, "rgba(2,6,20,0)"); g.addColorStop(.72, "rgba(2,6,20,.28)"); g.addColorStop(1, "rgba(2,6,20,.85)"); x.fillStyle = g; x.fillRect(-r * 1.1, -ry * 1.1, r * 2.2, ry * 2.2);
  x.globalCompositeOperation = "lighter"; const t = o.tint || [190, 216, 255];
  g = x.createRadialGradient(0, -ry * .34, r * .86, 0, -ry * .22, r * 1.22); g.addColorStop(0, ink(t, 0)); g.addColorStop(.55, ink(t, .5)); g.addColorStop(1, ink([255, 250, 240], .95)); x.fillStyle = g; x.fillRect(-r * 1.1, 0, r * 2.2, ry * 1.1);
  x.restore();
  path(); g = x.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, "rgba(210,230,255,.38)"); g.addColorStop(.5, "rgba(210,230,255,.10)"); g.addColorStop(1, "rgba(255,255,255,.55)"); x.strokeStyle = g; x.lineWidth = .6; x.stroke();
  x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.ellipse(-r * .36, -ry * .46, Math.max(.6, r * .17), Math.max(.5, r * .11), -.6, 0, TAU); x.fill();
  x.restore();
}
// rain on the pane in front of the street: a fine mist, `real` full drops of clearly different sizes, `runs` tracks of water that ran down
function rainOn(src, w, h, q, { seed = 5, free = () => 1, n = .4, real = 8, max = 7, runs = 3, over = false, hz = h * .84, bot = h } = {}) {
  const c = canvasOf(w * q, h * q), x = c.getContext("2d"), r = seeded(seed * 31 + 7), sy = hz - 14; if (!over) x.drawImage(src, 0, 0); x.scale(q, q);
  const K = [], ok = (X, Y, R) => { for (const k of K) { const dx = k[0] - X, dy = k[1] - Y, m = k[2] + R + 1.6; if (dx * dx + dy * dy < m * m) return false; } return true; };
  const nz = smoothN(seed + 11), nz2 = smoothN(seed + 12);
  // water that ran down: a clear track, beads left behind in it, a heavy drop at the foot
  for (let i = 0, t = 0; i < runs && t < 60; t++) { const X = 14 + r() * (w - 28), y0 = -4 + r() * bot * .3, len = bot * (.22 + .42 * r()), R = 3.4 + 2.4 * r(), ph = r() * 9; const at = (y) => X + 2.2 * Math.sin(y * .05 + ph) + 1.1 * Math.sin(y * .13 + ph * 2); let good = y0 + len < bot - 14; for (let y = y0; y < y0 + len + 6 && good; y += 8) if (free(at(y), y, 9) < .9) good = false; if (!good || !ok(X, y0 + len, 16)) continue; i++;
    for (const [dx, col, a, lw] of [[0, "4,10,30", .45, 2.2], [-1.5, "170,206,255", .5, .7], [1.5, "255,206,140", .38, .7]]) { const g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.3, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},${a})`); x.strokeStyle = g; x.lineWidth = lw; x.beginPath(); for (let y = y0; y <= y0 + len; y += 2) x.lineTo(at(y) + dx, y); x.stroke(); }
    for (let y = y0 + 14; y < y0 + len - 12; y += 14 + 24 * r()) lens(x, src, q, at(y) + r() - .5, y, .9 + 1.1 * r(), { sy }); lens(x, src, q, at(y0 + len), y0 + len + R * .5, R, { ry: 1.24, sy }); K.push([at(y0 + len), y0 + len, R + 2]); for (let y = y0; y < y0 + len; y += 6) K.push([at(y), y, 3]); }
  for (let i = 0, t = 0; i < real && t < real * 60; t++) { const X = r() * w, Y = r() * bot, R = 3 + (max - 3) * Math.pow((i + .5) / real, 1.4); if (free(X, Y, R + 5) < .97 || Y > bot - R - 3 || Y < R + 3 || X < R + 4 || X > w - R - 4 || !ok(X, Y, R + 10)) continue; i++; K.push([X, Y, R]); lens(x, src, q, X, Y, R, { sy }); }
  const N = Math.round(w * bot / 520 * n);
  for (let i = 0, t = 0; i < N && t < N * 6; t++) { const X = r() * w, Y = r() * bot, z = r(), R = z < .86 ? .45 + .75 * r() * r() : 1.3 + 1.1 * r(); if (nz(X / 60) * .5 + nz2(Y / 34 + X / 90) * .5 < .34 + .2 * r()) continue; if (free(X, Y, R + 5) < .97 || Y > bot - R - 3 || Y < R + 2 || X < R + 3 || X > w - R - 3 || !ok(X, Y, R)) continue; i++; K.push([X, Y, R]); lens(x, src, q, X, Y, R, { a: .28 + .3 * r(), sy }); }
  return { c, K };
}

let cache = null;

export default function signal() {
  if (cache) return cache;
  const K = "signal", H = `html[data-theme="${K}"]`;
  const PAGE = "#060F28", PANE = "#081433", SIDE = "#081433", SURF = "#0F1D3D", RAISED = "#15274F", HI = "#1C3262", FLOAT = "#122347", WELL = "#0A1630";
  const ORCH = "#7ED8F2", ORCH2 = "#B4ECFB", CY = "#FFCB6B";
  // the budget's five steps, the same five lights as the river: SU lamplight, DF blue, approved green, released aqua, paid violet. Amber only ever means waiting.
  const DFB = "#6DB3FF", APPR = "#45E39A", RELD = "#4FE6EE", PAIDV = "#B896FF";
  const TEXT = "#F6F9FF", SOFT = "#D8E2F5", MUTED = "#BCCAE6", DIM = "#A9B9DA";
  const WAIT = "#FFAE3D";
  const W = (a) => `rgba(255,255,255,${a})`, P = (a) => `rgba(6,14,34,${a})`, G = (a) => `rgba(8,20,51,${a})`, E = (a) => `rgba(150,196,255,${a})`;
  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi]:not(.ds-kcard) > div`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const GLASS = `linear-gradient(180deg, #17305F 0%, #11234A 46%, #0E1B3A 100%)`, RIM = `inset 0 1px 0 rgba(200,226,255,.22), inset 0 0 0 1px ${E(.20)}, 0 16px 28px -20px rgba(2,7,28,.7)`, RIM_HOT = `inset 0 1px 0 rgba(255,226,170,.5), inset 0 0 0 1px rgba(255,190,96,.62), 0 18px 30px -18px rgba(2,7,28,.7)`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const SANS = "'Geist','Inter',system-ui,sans-serif";
  const MONO = "'Geist Mono',ui-monospace,monospace";
  const HEROES = ['[data-br="hero"]', '[data-pa="hero"]', '[data-pp="hero"]', '[data-pt="hero"]'].map((q) => `${H} ${q}`);

  cache = {
    key: K, name: "Monsoon", mode: "dark", group: "2.0",
    blurb: "Rain on night glass and warm lamplight. The budget runs through the year as a river.",
    swatch: { side: SIDE, page: PAGE, hero: "#0F1D3D", accent: ORCH, line: CY },
    fonts: [font("Monsoon Blank", "v2/signal-blank.woff2", "100 900"), font("Geist", "v2/signal-geist.woff2", "100 900"), font("Geist Mono", "v2/signal-geist-mono.woff2", "100 900")],
    font: { display: SANS, body: SANS, mono: MONO },
    type: {
      display: { fontWeight: 680, letterSpacing: "-0.01em" },
      h1: { fontWeight: 660, letterSpacing: "-0.01em" }, h2: { fontWeight: 650, letterSpacing: "-0.01em" }, h3: { fontWeight: 650 },
      metricXL: { fontWeight: 680, letterSpacing: "0", fontKerning: "none", fontVariantNumeric: "proportional-nums lining-nums" },
      metric: { fontWeight: 680, letterSpacing: "0", fontKerning: "none", fontVariantNumeric: "proportional-nums lining-nums" },
      metricSm: { fontWeight: 660, letterSpacing: "0", fontKerning: "none", fontVariantNumeric: "proportional-nums lining-nums" },
      body: { fontWeight: 500 }, bodySm: { fontWeight: 500, fontSize: 12.5 }, caption: { fontWeight: 500, fontSize: 12 },
      label: { fontWeight: 700, fontSize: 11, letterSpacing: "0.05em" },
      mono: { fontSize: 12, letterSpacing: "0" },
    },
    r: { sm: 8, md: 12, lg: 16, xl: 20 },
    brand: { navy: "#17294F", navyDeep: "#0A1630", blue: ORCH, blueBright: DFB, gold: CY, goldDeep: "#D9A64E", goldText: CY },
    data: { positive: APPR, info: DFB, warning: WAIT, danger: "#FF7F74", neutral: MUTED, violet: PAIDV, cyan: RELD },
    tokens: {
      page: PANE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#E6ECF5", sidebarFgSoft: "#C6D4EE", sidebarFgOn: "#FFFFFF", sidebarName: "#E6ECF5",
      sidebarBorder: E(.16), sidebarHover: "rgba(126,216,242,.08)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#081433",
      border: E(.16), borderStrong: E(.30), borderAccent: "rgba(126,216,242,.42)",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#041219",
      inputBg: WELL, inputBorder: E(.30), inputFocus: ORCH,
      rowAlt: "transparent", rowHover: "rgba(255,176,72,.06)", rowActive: "rgba(126,216,242,.10)",
      shadowSm: "0 1px 2px rgba(0,0,0,.5)",
      shadow: `inset 0 1px 0 rgba(200,226,255,.18), 0 0 0 1px ${E(.18)}, 0 16px 28px -20px rgba(2,7,28,.7)`,
      shadowLg: `inset 0 1px 0 rgba(200,226,255,.22), 0 0 0 1px ${E(.26)}, 0 30px 60px -26px rgba(2,7,28,.8)`,
      glowSoft: (c) => `0 0 0 1px ${c}40, 0 10px 26px -12px ${c}66`,
      glowRingHover: (c) => `0 0 0 1px ${c}66, 0 14px 30px -12px ${c}66`,
      wash: "14", washStrong: "24", badge: "22", ring: "4D", glow: "38",
      goldText: CY, cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "#081433", heroBorder: E(.22),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: E(.24), heroAccent: "#FFFFFF",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: ORCH, blueBright: ORCH2, gold: CY,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: "linear-gradient(90deg, rgba(126,216,242,.20), rgba(126,216,242,.07))", navShadow: `inset 0 0 0 1px rgba(126,216,242,.34), inset 0 1px 0 rgba(200,240,255,.16)`, navOn: "#FFFFFF",
      rail: ORCH, railGlow: `0 0 10px rgba(126,216,242,.8)`, tile: "transparent", icon: ORCH2, hoverIcon: "#D8F2F9", hoverTile: "transparent",
      tabOn: ORCH2, tabArt: "",
    }) + livingCss(K, { see: { shell: "transparent", page: "transparent" }, tilt: false }) +
      enterCss(K, { rise: 10, ms: 640, step: 45, ease: QUINT }) + `
/* ── ground: deep midnight, a little light from the street at the top ── */
${H} body { background: radial-gradient(46% 120px at 74% 100%, rgba(255,164,64,.10), rgba(255,164,64,0)), radial-gradient(34% 110px at 40% 100%, rgba(64,214,235,.075), rgba(64,214,235,0)), radial-gradient(1200px 620px at 78% -120px, #112A60 0%, rgba(17,42,96,0) 70%), linear-gradient(180deg, #091639 0%, #081433 46%, ${PAGE} 100%) fixed !important; font-weight: 500; }
@media (max-width: 719px) { ${H} body { background: linear-gradient(180deg, #0A193E 0%, #081433 420px, ${PAGE} 100%) !important; } }
${H} .pmo-grid { display: none !important; }
${H} { font-variant-ligatures: no-contextual no-discretionary-ligatures; font-feature-settings: "liga" 0; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; --edge: ${E(.17)}; --ms-city: none; --ms-side: none; }
:where(${H}) :where(button, input, select, textarea) { font-family: ${SANS}; font-weight: 500; }   /* controls without a face of their own speak in the theme's, not the browser's */
${H} ::selection { background: rgba(126,216,242,.4); color: #FFFFFF; }
${H} ::placeholder { color: ${DIM} !important; opacity: 1 !important; }
/* the smallest type in the portal is 11.5 px here (labels in capitals 11) */
${H} [style*="font-size: 8.5px"], ${H} [style*="font-size: 9px"], ${H} [style*="font-size: 9.5px"], ${H} [style*="font-size: 10px"], ${H} [style*="font-size: 10.5px"], ${H} [style*="font-size: 11px"] { font-size: 11.5px !important; letter-spacing: .005em !important; }
${H} [style*="text-transform: uppercase"][style*="font-size: 1"], ${H} [style*="text-transform: uppercase"][style*="font-size: 9"] { font-size: 11px !important; font-weight: 700 !important; letter-spacing: .05em !important; }
${H} [data-tour="hero"] > .pmo-scan > canvas, ${H} [data-tour="projects-hero"] > canvas, ${PHDR} > canvas { animation: msIn .5s ease-out both; }
@keyframes msIn { from { opacity: 0 } }

/* ── sidebar: the same pane, rain along its frame ── */
${H} [data-sidebar] { background: var(--ms-side) left bottom / 288px auto no-repeat, radial-gradient(130% 70px at 42% 100%, rgba(255,160,56,.17), rgba(255,160,56,0)), linear-gradient(180deg, #0B1838, #081230 46%, #060E22) !important; border-right: none !important; box-shadow: inset -1px 0 0 ${E(.20)}, 14px 0 30px -22px rgba(2,7,28,.7) !important; }
${H} [data-sidebar]::before, ${H} [data-sidebar]::after { display: none; }
${H} [data-sidebar] [data-nav] { position: relative; font-weight: 550 !important; transition: background-color .4s ${QUINT}, color .25s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]) { color: #DCE6F8 !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(126,216,242,.08) !important; color: #FFFFFF !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 8px !important; bottom: 8px !important; border-radius: 3px !important; }
${H} [data-sidebar] [data-nav] svg { color: #A9C0E8; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${E(.36)} !important; color: #FFFFFF !important; }
${H} [data-tour="account-tools"] { background: rgba(6,14,34,.62) !important; }
${H} [data-tour="account-tools"] [data-acct-avatar] { background: linear-gradient(180deg, #C9F2FF, ${ORCH} 60%, #48A9CE) !important; color: #04141F !important; box-shadow: 0 0 0 2px #081433, 0 0 0 3px rgba(126,216,242,.5) !important; font-family: ${SANS} !important; font-weight: 700 !important; }
${H} [data-role-label] { color: #E4F7FD !important; background: rgba(126,216,242,.18) !important; box-shadow: inset 0 0 0 1px rgba(126,216,242,.36); }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${WAIT} !important; }

/* ── phone tab bar: plain midnight, one bright hairline ── */
${H} #pmo-bottom-tabs { background: linear-gradient(180deg, #0C1A40, #081230) !important; border-top: none !important; box-shadow: 0 -1px 0 ${E(.42)}, 0 -14px 30px -18px rgba(2,7,28,.8) !important; }
${H} #pmo-bottom-tabs::before { background: none; }
${H} #pmo-bottom-tabs button { color: #C6D4EE !important; font-weight: 600 !important; }
${H} #pmo-bottom-tabs button.pmo-hot { color: ${ORCH2} !important; }
${H} #pmo-bottom-tabs button span[aria-label$=" new"] { min-width: 19px !important; height: 19px !important; line-height: 19px !important; padding: 0 5px !important; box-sizing: border-box !important; top: -9px !important; right: -15px !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; background: ${ORCH} !important; box-shadow: 0 0 10px rgba(126,216,242,.8) !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,8,22,.66) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar ── */
${H} [data-topbar] { background: linear-gradient(180deg, #0D1D43, #0A1737) !important; border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: ${E(.22)}; }
${H} [data-tour="page-title"] { font-weight: 680 !important; letter-spacing: -0.01em !important; }
${H} [data-topbar] button, ${H} [data-topbar] input { background-color: ${RAISED} !important; border-color: ${E(.24)} !important; color: ${TEXT} !important; }
${H} [data-topbar] button:hover { background-color: ${HI} !important; border-color: ${E(.4)} !important; }
${H} [data-pt="toolbar"] { background: #0A1838 !important; }

/* ── the dashboard header: the night itself ── */
${H} [data-tour="hero"] { background: #081433 !important; border-color: ${E(.26)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.20), 0 24px 50px -30px rgba(2,7,28,.8) !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { font-weight: 700 !important; letter-spacing: -0.015em !important; white-space: nowrap; }
${H} [data-tour="hero-cpi-hint"], ${H} [data-tour="hero-spi-hint"] { line-height: 1.35 !important; }
/* two calm lines, "Schedule performance" / "14 of 48 projects": the middle dot between them has no ink (its own one-glyph face) */
${H} [data-tour="hero-cpi-hint"], ${H} [data-tour="hero-spi-hint"] { font-family: 'Monsoon Blank', ${SANS} !important; }
@media (min-width: 900px) { ${H} [data-tour="hero-cpi-hint"] { max-width: 116px; } ${H} [data-tour="hero-spi-hint"] { max-width: 140px; } }
@media (max-width: 899px) { ${H} [data-tour="hero-cpi-hint"] { max-width: 116px; } ${H} [data-tour="hero-spi-hint"] { max-width: 142px; } }
/* figures: no tightening anywhere, so the point in 447.5M is always clear */
${H} [style*="letter-spacing: -0.02"], ${H} [style*="letter-spacing: -0.03"], ${H} [style*="letter-spacing: -0.04"], ${H} [style*="letter-spacing: -0.015"], ${H} [style*="letter-spacing: -0.5px"], ${H} [style*="letter-spacing: -0.3px"] { letter-spacing: 0 !important; font-kerning: none; }
@media (min-width: 900px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 35px !important; } ${H} [data-tour="hero"] { padding-bottom: 72px !important; padding-top: 18px !important; } }
@media (min-width: 900px) and (max-width: 1420px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; } }
${H} .pmo-verdict::before { display: none; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${H} [data-tour="hero"] div { text-shadow: none !important; }

/* ── windows: the Projects strip and the project header ── */
${H} [data-tour="projects-hero"], ${PHDR} { background: #081433 !important; border-color: ${E(.26)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.18), 0 20px 40px -30px rgba(2,7,28,.7) !important; transform: none !important; isolation: isolate; }
${H} [data-tour="projects-hero"] > *:not(canvas), ${PHDR} > *:not(.pmo-drift):not(canvas) { position: relative; }
${H} [data-tour="projects-hero"]::before, ${H} [data-tour="projects-hero"]::after { content: none !important; }

/* ── cards: midnight glass one clear step above the page, a bright hairline, light on the top edge ── */
${CARD} { background: ${GLASS} !important; border-color: transparent !important; isolation: isolate; transform: none !important; box-shadow: ${RIM} !important; }
${each(CARD, "::before")}, ${each(CARD, "::after")} { display: none !important; }
${H} [data-tour="kpi-strip"] > div > div[data-spot], ${H} [data-tour="health-cards"] > div > div[data-spot], ${H} [data-kpi] > div[data-spot] { box-shadow: ${RIM_HOT} !important; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} [data-ms-slab] { box-shadow: ${RIM} !important; border-color: transparent !important; }
${H} [data-ms-slab]:not([style*="gradient"]) { background-image: linear-gradient(180deg, rgba(120,170,255,.085), rgba(120,170,255,0) 150px) !important; }
/* the AI cards: gold light on the left, no violet mist */
${H} .ai-card, ${H} [data-ai-briefing] { background: linear-gradient(180deg, #162B58, #0F1D3D) padding-box, linear-gradient(100deg, rgba(255,190,90,.9), rgba(126,216,242,.45) 42%, ${E(.22)}) border-box !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.12), 0 18px 34px -26px rgba(2,7,28,.7) !important; }
${H} .aib-aurora { display: none !important; }
${H} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 50% 42%, #FFE7B4 0, #FFC052 46%, #F08A1C 100%) !important; box-shadow: 0 0 0 3px rgba(255,174,61,.18), 0 0 22px rgba(255,160,40,.45) !important; }
${H} [data-ai-briefing-line] > span:first-child svg { color: #3A1B00 !important; stroke: #3A1B00 !important; }
/* KPI labels are never cut: the icon sits above the label (the label gets the card's whole width) and the pencil floats
   in the corner, shown on hover / focus (always on touch) */
${H} [data-kpi] .pmo-near { padding-left: 16px !important; padding-right: 14px !important; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] { align-items: flex-start !important; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child { flex-direction: column; align-items: flex-start !important; gap: 9px !important; flex: 1 1 auto; min-width: 0; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child > div[title] { font-size: 11px !important; letter-spacing: .03em !important; line-height: 1.25 !important; overflow-wrap: normal; word-break: keep-all; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "] { position: absolute !important; top: 12px; right: 10px; width: 26px !important; height: 26px !important; z-index: 2; background: ${HI} !important; border-color: ${E(.24)} !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "][style*="opacity: 0.4"] { opacity: 0 !important; }
  ${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
  /* row actions wait for the row's hover (or keyboard focus) instead of sitting at 40 % on every row */
  ${H} td > div[style*="opacity: 0.4"] { opacity: 0 !important; }
  ${H} td > div[style*="opacity: 0.4"]:focus-within { opacity: 1 !important; }
}
/* the card hint "View projects" reads at rest (the app dims it to 55 %) */
${H} .pmo-near > div[style*="opacity: 0.55"], ${H} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; }
@media (max-width: 1400px) { ${H} [data-kpi] .pmo-near > div[style*="white-space: nowrap"][style*="font-size: 30px"] { font-size: 26px !important; } }
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 12px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(116px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: #17305F !important; border: 1px solid ${E(.36)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.2), 0 20px 44px -16px rgba(2,7,28,.8) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} button { transition: scale .3s ${QUINT}, background-color .2s, color .2s, border-color .2s, box-shadow .3s !important; }
${H} button:active { scale: .975; }
${H}[data-calm] button:active { scale: none; }
/* primary buttons: ice light with dark ink (the app writes white on them) */
${H} button[style*="background: rgb(126, 216, 242)"]:not(.ds-grow), ${H} button[style*="background: rgb(109, 179, 255)"]:not(.ds-grow) { background: linear-gradient(180deg, #B4ECFB, #6FCDEB) !important; color: #03131F !important; font-weight: 650 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.7), 0 8px 20px -10px rgba(126,216,242,.8) !important; }
${H} button[style*="background: rgb(126, 216, 242)"] span, ${H} button[style*="background: rgb(109, 179, 255)"] span { color: #03131F !important; }
/* gold buttons, badges and switches: a lamp, lit from above */
${H} button[style*="background: rgb(255, 203, 107)"]:not(.ds-grow), ${H} span[style*="background: rgb(255, 203, 107)"][style*="border-radius: 999px"] { background: linear-gradient(180deg, #FFD88A, #FFB740) !important; color: #2A1500 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.65); }
${H} button[style*="background: rgb(255, 203, 107)"]:not(.ds-grow) span { color: #2A1500 !important; }
/* gauges: blue glass, only the part reached is lit */
${H} .pmo-page svg[aria-label*="gauge"] path[opacity="0.28"] { stroke: transparent; }
${H} .pmo-page svg[aria-label*="gauge"] path[stroke="rgba(255,255,255,0.12)"] { stroke: rgba(150,196,255,.20); }
${H} [data-tour="hero"] svg[role="img"] path[stroke-opacity="0.26"], ${H} [data-tour="hero"] svg[role="img"] path[stroke-opacity="0.12"] { stroke: #96C4FF; stroke-opacity: .20; }
/* the risk matrix: midnight glass, each cell tinted and edged in its own pure light */
${H} [data-cell] { background: linear-gradient(0deg, var(--near-light, transparent), transparent 62%), #11244F !important; }
${H} [data-cell] span { text-shadow: none !important; }
@supports (color: rgb(from red r g b / 1)) { ${H} [data-cell] { border-color: rgb(from var(--near-light) r g b / .72) !important; } }
/* reasons, notes and warnings: midnight glass; the colour is the light of the dot and the edge, never a brown wash */
${H} .pmo-page button.pmo-reason.pmo-focusable.pmo-btn[style][type] { background: #12244E !important; box-shadow: none !important; }
${H} .pmo-page button.pmo-reason.pmo-focusable.pmo-btn[style][type]:hover { background: #1A3267 !important; }
${H} .pmo-page :is(div, span)[style*="background: rgba(255, 174, 61, 0."][style*="padding"] { background: #12244F !important; border-color: rgba(255,174,61,.55) !important; }
${H} .pmo-page :is(div, span)[style*="background: rgba(255, 127, 116, 0."][style*="padding"] { background: #12244F !important; border-color: rgba(255,127,116,.55) !important; }
/* a project's four figures under its bar: two and two, or all in one line */
@media (min-width: 720px) and (max-width: 1699px) { ${H} [data-money-bar] > div:last-child { display: grid !important; grid-template-columns: repeat(2, max-content); gap: 4px 22px !important; } }
@media (min-width: 1700px) { ${H} [data-money-bar] > div:last-child { flex-wrap: nowrap !important; } }
/* the tab strip lies on the page: only its hairline. On a project's page it stays pinned and takes the page's own midnight */
${H} [data-tour="tab-strip"] { background: transparent; border-radius: 0; border-bottom-color: ${E(.22)} !important; box-shadow: none; }
${H} [data-tabstrip] > .pmo-tabs-clip { background: linear-gradient(#0A1839, #0A1839) 0 0 / 100% calc(100% - 10px) no-repeat !important; }
${H} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${RAISED} !important; }
/* inside a card there is nothing to hide from: rows and links lie straight on the card */
${H} .pmo-page [data-ms-slab] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; }
/* tinted (accent) buttons: an opaque base, the tint drawn on top from the button's own ink */
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(8, 20, 51"]) { background: ${WELL} !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 15%, transparent) !important; }
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(8, 20, 51"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 24%, transparent) !important; }
/* fields: a well cut into the glass */
${H} .pmo-page input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), ${H} .pmo-page select, ${H} .pmo-page textarea { background-color: ${WELL} !important; border-color: ${E(.30)} !important; color: ${TEXT} !important; }
${H} .pmo-page input:focus, ${H} .pmo-page select:focus, ${H} .pmo-page textarea:focus { border-color: ${ORCH} !important; box-shadow: 0 0 0 3px rgba(126,216,242,.22) !important; }
/* a label that breathes would fade below a readable strength */
${H} span.ds-breathe { animation: none !important; opacity: 1 !important; }
${H} .past-dot { box-shadow: 0 0 0 3px rgba(255,174,61,.18) !important; animation: none !important; }
${H} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: linear-gradient(180deg, #FFE9BC, #FFC25A 60%, #E8922A) !important; color: #241200 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.6), 0 0 0 1px rgba(255,190,90,.4); }
${H} [style*="color: rgb(74, 155, 224)"] { color: #93C8FF !important; }
${H} [data-tour="risk-header"] { color: ${MUTED} !important; }
${H} [data-tour="risk-header"] span[style*="rgb(229, 72, 77)"] { color: #FF9A92 !important; }
/* notification counts: a red deep enough for their white figure */
${H} [style*="color-mix(in srgb"][style*="90, 0, 24"], ${H} [style*="color-mix(in srgb"][style*="#5A0018"] { background: #C9302F !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${H} span[style*="background: rgb(255, 127, 116)"], ${H} div[style*="background: rgb(255, 127, 116)"], ${H} span[style*="background: rgb(255, 106, 92)"], ${H} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── page headers: the same street, low on the right of the pane ── */
${H} [data-page-hero]:not([data-tour="projects-hero"]), ${HEROES.join(", ")} { border-color: ${E(.26)} !important; background: var(--ms-city) center / 100% 100% no-repeat, linear-gradient(180deg, #10244F 0%, #0B1A3B 60%, #081430 100%) !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.20), 0 20px 40px -30px rgba(2,7,28,.7) !important; }
${HEROES.join(", ")} { box-shadow: inset 0 0 0 1px ${E(.24)}, inset 0 1px 0 rgba(200,226,255,.20), 0 20px 40px -30px rgba(2,7,28,.7) !important; }
${H} [data-page-hero]:not([data-tour="projects-hero"])::before, ${H} [data-page-hero]:not([data-tour="projects-hero"])::after { content: none; }
${H} [data-page-hero] > svg[aria-hidden], ${HEROES.map((q) => `${q} > svg[aria-hidden]`).join(", ")} { display: none; }
/* the project's budget columns: SU, DF and approved in their own light too */
${H} .evm-wf .evm-growy[style*="linear-gradient"] { background: linear-gradient(180deg, #7BF3BE, ${APPR} 30%, #25B877) !important; box-shadow: none !important; }
${H} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.22)"] { background: ${CY} !important; }
${H} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.4)"] { background: ${DFB} !important; }
${H} .ds-kcard { background: linear-gradient(180deg, #17305F, #112449) !important; border-color: ${E(.24)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.16) !important; }

/* ── the living budget: no box. The river runs over the page's own glass, from the sidebar to the edge of the window ── */
${H} [data-tour="kpi-strip"] > [data-living="river"] { margin-top: -16px; margin-inline: calc(-1 * var(--ms-bleed, 24px)); background: transparent !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; }

/* ── tab strip marker: one line of ice light, gliding 520 ms ── */
${H} [data-tour="tab-strip"] > div:last-child { height: 3px !important; border-radius: 3px 3px 0 0 !important; background: ${ORCH} !important; box-shadow: 0 0 12px rgba(126,216,242,.55) !important; transition: left .52s ${QUINT}, width .52s ${QUINT} !important; }
${H} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; font-weight: 600 !important; transition: color .3s ease !important; }

/* ── tables ── */
${H} table { font-variant-numeric: tabular-nums lining-nums; }
${H} .pmo-page table { background-color: ${SURF}; }
${H} table thead th { background: #152B58 !important; color: #DCE7FB !important; font-family: ${SANS} !important; font-weight: 700 !important; font-size: 11px !important; text-transform: uppercase; letter-spacing: .045em !important; box-shadow: inset 0 -1px 0 ${E(.26)}, inset 0 1px 0 ${E(.12)} !important; border-bottom-color: transparent !important; }
${H} table thead tr + tr th, ${H} table thead tr + tr td { background: #10234A !important; }
${H} table tbody td { border-bottom-color: ${E(.12)} !important; }
${H} table tbody tr > td { transition: background-color .2s ease !important; }
${H} table tbody tr:hover > td { background-color: #17305E !important; }
${H} table tbody tr:hover > td:first-child { box-shadow: inset 3px 0 0 ${WAIT}; }
${H} table td[style*="monospace"], ${H} table td code { font-family: ${MONO} !important; color: ${SOFT} !important; }

/* ── charts: solid, luminous, on clean glass ── */
${H} .recharts-cartesian-grid line { stroke: ${E(.15)} !important; stroke-dasharray: none; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${SOFT} !important; font-size: 11.5px; font-weight: 500; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2.8px; stroke-linecap: round; }
/* bars are solid light to the foot; only areas fade */
${H} .recharts-wrapper linearGradient:not([id*="Fill"]):not([id^="pmoS"]):not(#cfCum) stop, ${H} :is(linearGradient[id^="pmoSlice"], linearGradient[id^="pmoShare"], linearGradient[id^="donutGrad"]) stop { stop-opacity: 1; }
${H} .recharts-wrapper linearGradient:not([id*="Fill"]):not([id^="pmoS"]):not(#cfCum) stop:last-child { stop-opacity: .92; }
${H} #pmoActualFill stop:first-child { stop-opacity: .40; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${H} #pmoGapFill stop { stop-color: #FF4D6D; }
${H} #pmoGapFill stop:first-child { stop-opacity: .46; }
${H} #pmoGapFill stop:last-child { stop-opacity: .22; }
/* months still to come: clear glass with an ice outline, lightest at the top (its fill, #msPlan, is put in the page by world()). The peak month keeps its amber outline */
${H} .recharts-bar-rectangle path[fill-opacity="0.55"], ${H} .recharts-bar-rectangle path[fill-opacity="0.5"] { fill: url(#msPlan); fill-opacity: 1 !important; stroke-width: 1.3px; }
${H} .recharts-bar-rectangle path[fill-opacity="0.55"][stroke="none"], ${H} .recharts-bar-rectangle path[fill-opacity="0.5"][stroke="none"] { stroke: #A6E8FA; stroke-opacity: .9; }
${H} .recharts-bar-rectangle path[stroke="${CY}"], ${H} .recharts-bar-rectangle path[stroke="${CY.toLowerCase()}"] { stroke: ${WAIT}; stroke-width: 2px; }
${H} .recharts-bar-rectangle path[fill-opacity="0.55"][fill*="Pmdc"] { fill: url(#msPlanB); }
${H} .recharts-bar-rectangle path[fill-opacity="0.55"][fill*="Pmdc"][stroke="none"] { stroke: ${WAIT}; }
${H} [data-tour="perf-filters"] button > span { opacity: .9 !important; }
/* initials on an account card: the disc is lit from above, so dark letters stay clear on it */
${H} [data-user-card] > div:nth-of-type(1) > div:first-child > div:first-child { box-shadow: inset 0 0 0 40px rgba(255,255,255,.17), inset 0 1px 0 ${W(.5)}, 0 0 0 2px ${SURF}, 0 0 0 3.5px ${W(.16)} !important; }
${H} .recharts-surface { overflow: visible; }
/* a phone's top ten: a long stage name wraps under its dots, it never runs into the amount */
@media (max-width: 560px) { ${H} .ds-top-row { grid-template-columns: 24px minmax(0,1fr) auto !important; gap: 9px !important; }
  ${H} .ds-top-row > span:nth-child(2) > span:first-child > span:nth-child(2) { flex-shrink: 1 !important; flex-wrap: wrap; gap: 2px 7px !important; min-width: 0; } }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(126,216,242,.10) !important; stroke: rgba(126,216,242,.4); }
${H} .recharts-reference-line line { stroke: ${CY} !important; stroke-dasharray: 4 4; stroke-opacity: .85; }
${H}[data-enter] .recharts-area-area, ${H}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${QUINT} .1s backwards; }
${H}[data-enter] .recharts-line-curve, ${H}[data-enter] .recharts-area-curve { animation: msDraw .8s ${QUINT} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-sidebar] { background: linear-gradient(180deg, #0D1D43, ${SIDE}) !important; }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="projects-hero"] { padding-bottom: 74px !important; }
  ${H} [data-tour="hero"] { padding-top: 180px !important; padding-bottom: 22px !important; }
}
`,
    live(o) {
      alive(o, { see: PANE, tiltMax: 3, magnet: 'button[style*="background: rgb(126, 216, 242)"], button[style*="background: rgb(109, 179, 255)"]' });
      world(o, [SURF, RAISED, HI, FLOAT, WELL]);
    },
  };
  return cache;
}

// ── the runtime: where the text is, the pictures for the CSS, the two living windows ──────────────────────────────
// how open the glass is at a point: 0 on a piece of text (and a little around it), 1 in the clear
const opening = (rects, soft) => (X, Y, m = 0) => { let f = 1; for (const [a, b, c, d] of rects) { const dx = Math.max(a - X, X - a - c, 0) - m, dy = Math.max(b - Y, Y - b - d, 0) - m, e = Math.max(dx, dy) <= 0 ? 0 : Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); if (e < soft) { f = Math.min(f, e / soft); if (f <= 0) return 0; } } return f; };

function world(o, solids) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement, now = () => performance.now();
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const Q = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));

  // ── pictures the CSS shows (page headers, sidebar, phone tab bar) ──
  const pics = {};
  const show = (name, key, paint) => {
    const p = pics[name] || (pics[name] = { made: {} }); if (p.key === key) return; p.key = key;
    if (p.made[key]) { html.style.setProperty(name, p.made[key]); return; }
    const go = () => { if (p.key !== key) return; paint().toBlob((b) => { if (!b) return; for (const o of Object.keys(p.made).slice(0, -5)) { URL.revokeObjectURL(p.made[o].slice(5, -2)); delete p.made[o]; } p.made[key] = `url("${URL.createObjectURL(b)}")`; if (p.key === key) html.style.setProperty(name, p.made[key]); }, "image/webp", .93); };
    typeof requestIdleCallback === "function" ? requestIdleCallback(go, { timeout: 400 }) : setTimeout(go, 30);
  };
  const HERO = '[data-page-hero]:not([data-tour="projects-hero"]), [data-br="hero"], [data-pa="hero"], [data-pp="hero"], [data-pt="hero"]';
  // a page header. With cards in it the street stands just above them on the right, where it is seen, and its road sinks into the pane behind them
  const cityPic = (seed, W, H, rects, top) => {
    const q = Q(), ph = W < 620, cards = top > 40 && H - top > 40, row = cards ? rects.filter((a) => a[3] > top - 34 && a[3] <= top + 2 && a[2] > W * .5 && a[3] - a[1] > 20 && a[3] - a[1] < 50).reduce((m, a) => Math.min(m, a[1]), top) : 0, hz = cards ? Math.max(46, row - (ph ? 7 : row < top ? 10 : 15)) : H - (ph ? 12 : 22), open = opening(cards ? rects.filter((a) => a[1] < top - 6) : rects, 12);      // the cards lie over the road, so they do not hold its light back
    let words = 0; for (const [a, b, c, d] of rects) if (b < hz - 22 && a < W * .4) words = Math.max(words, c); const room = W - words, slim = room < 190;
    const s = street(W, H, q, { seed, hz, vx: W * .8, rise: slim ? .3 : cards ? .5 : Math.min(.62, 110 / hz), big: slim ? .5 : ph || cards ? .72 : 1, dense: slim ? .5 : 1.3, lamps: slim ? 0 : 1, free: open, wet: cards ? Math.max(40, top - hz + 14) : 190, haze: slim ? 0 : .7, roofs: 0 });
    if (slim) { const x = s.c.getContext("2d"); x.globalCompositeOperation = "lighter"; glow(x, W * .9, hz, Math.min(170, W * .4), SODIUM, .22); x.globalCompositeOperation = "source-over"; }
    calmOver(s.c, W, H, q, { left: [Math.min(words * .5, W * .3), Math.max(W * .42, Math.min(words + 40, W * .72))], low: cards ? [hz + 6, Math.max(top + 4, hz + (ph ? 18 : 34))] : null });
    return rainOn(s.c, W, H, q, { seed, n: slim ? .16 : .3, real: slim ? 2 : 5, runs: slim || ph ? 0 : 2, max: 6, hz, bot: Math.max(40, hz), free: opening(rects, 12) }).c;
  };
  // the sidebar: one quiet run of fine drops in the gap between the menu and the account box
  const sidePic = (h, y0, y1) => { const w = 288, q = Q(), c = canvasOf(w * q, h * q); if (y1 - y0 < 22) return c; const s = street(w, 120, q, { seed: 57, hz: 100, vx: 150, rise: .6, roofs: 0 }).c, x = c.getContext("2d"), r = seeded(17); x.scale(q, q);
    for (let i = 0; i < 11; i++) lens(x, s, q, 26 + r() * 190, mix(y0 + 8, y1 - 8, r()), i < 3 ? 1.9 + 1.2 * r() : .6 + .7 * r(), { sy: 84, a: .45 }); return c; };
  const pictures = () => {
    const host = DOC.querySelector(HERO);
    if (host && host.offsetWidth > 80) {
      const nav = DOC.querySelector("[data-nav][aria-current]"), id = (nav && nav.getAttribute("data-nav")) || "", W = host.offsetWidth, H = host.offsetHeight, rects = textOn(host), top = cardTop(host), k = `${id} ${W}x${H} ${top} ${rects.map((a) => a.join()).join(";")}`;
      // figures still counting up: wait until the text has settled before painting again
      if (host === pics.host && k !== pics.last) { pics.last = k; scanSoon(500); } else { pics.last = k; pics.host = host; show("--ms-city", k, () => cityPic([41, 977, 5153][[...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % 3], W, H, rects, top)); }
    }
    const bar = innerWidth >= 720 && DOC.querySelector("[data-sidebar]");
    if (bar) { const b = bar.getBoundingClientRect(), nav = bar.querySelectorAll("[data-nav]"), box = bar.querySelector('[data-tour="account-tools"]'), h = Math.round(b.height), y0 = nav.length ? Math.round(nav[nav.length - 1].getBoundingClientRect().bottom - b.top) + 8 : h, y1 = Math.round((box ? box.getBoundingClientRect().top : b.bottom - 60) - b.top) - 8; if (h > 200) show("--ms-side", `s${h} ${y0} ${y1}`, () => sidePic(h, y0, y1)); }
  };

  // ── measurement (scheduled, never per frame): the text on the two windows, and the page's solid cards ──
  let timer = 0; const scanSoon = (ms = 200) => { if (timer) return; timer = setTimeout(() => { timer = 0; requestAnimationFrame(scan); }, ms); };
  const V = { hero: { rects: [], key: "" }, win: { rects: [], key: "" } };
  const WIN = '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  const textOn = (host) => {
    const hr = host.getBoundingClientRect(), out = [], add = (r, m = 0) => { if (r.width < .5 || r.height < 2 || r.width * r.height > hr.width * hr.height * .6) return; const x = Math.floor((r.left - hr.left - m) / 6) * 6, y = Math.floor((r.top - hr.top - m) / 4) * 4; out.push([x, y, Math.ceil((r.right - hr.left + m - x) / 6) * 6, Math.ceil((r.bottom - hr.top + m - y) / 4) * 4]); };
    const tw = DOC.createTreeWalker(host, NodeFilter.SHOW_TEXT), rg = DOC.createRange(); let n;
    while ((n = tw.nextNode()) && out.length < 90) { if (!n.nodeValue.trim() || (n.parentElement && n.parentElement.closest('[role="tooltip"]'))) continue; rg.selectNodeContents(n); add(rg.getBoundingClientRect()); }
    for (const e of host.querySelectorAll('svg:not([aria-hidden="true"] *), button, input, select, .ds-kcard, [data-kpi], [style*="border-radius"], [style*="overflow: hidden"], [style*="width: 1px"]')) { if (out.length > 130) break; if (!e.closest(innerWidth < 720 ? '.pmo-scan, [role="tooltip"]' : '.pmo-scan, [role="tooltip"], [data-stage-mix] > [role="group"]')) add(e.getBoundingClientRect()); }
    for (const a of out) if (a[0] < hr.width * .42 && a[2] < hr.width * .6) { a[2] += a[0]; a[0] = 0; }      // to the left of a line of text the pane stays calm
    return out;
  };
  // where the first row of cards in a page header begins (0 = no cards)
  const cardTop = (host) => { const h = host.getBoundingClientRect(); let t = 1e9; for (const e of host.querySelectorAll('.ds-kcard, [data-kpi], div[style*="border-radius"], section, button[style*="border-radius"]')) { const r = e.getBoundingClientRect(); if (r.height < 54 || r.width < 110 || r.width > h.width * .97 && r.height > h.height * .8 || r.left - h.left > h.width * .34 || r.top - h.top < 40) continue; t = Math.min(t, r.top - h.top); } return t > 1e8 ? 0 : Math.round(t / 2) * 2; };
  const marked = new Set(), rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; }, SOLID = solids.map(rgbOf);
  function scan() {
    for (const [k, sel] of [["hero", '[data-tour="hero"]'], ["win", WIN]]) { const e = DOC.querySelector(sel); if (!e) continue; const r = textOn(e), key = r.map((a) => a.join()).join(";"); if (key !== V[k].key) { V[k].rects = r; V[k].key = key; } }
    pictures();
    // every top-level solid surface of the page becomes a card of the theme (the hairline and the light on its top edge)
    const page = DOC.querySelector(".pmo-page"), keep = new Set(); if (!page) return;
    for (const el of page.querySelectorAll("div, section")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg || !SOLID.some((c) => bg.indexOf(c) === 0 || (bg.indexOf("linear-gradient") === 0 && bg.indexOf(c) > 0 && bg.indexOf(c) < 40))) continue;
      if (el.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-tour="hero"], [data-tour="projects-hero"], [data-ai-briefing]') || el.querySelector('[data-tour="detail-hero"]') || el.offsetWidth < 120 || el.offsetHeight < 50) continue;
      let p = el.parentElement, inside = false; for (; p && p !== page; p = p.parentElement) if (keep.has(p)) { inside = true; break; } if (!inside) keep.add(el);
    }
    for (const el of marked) if (!keep.has(el)) { el.removeAttribute("data-ms-slab"); marked.delete(el); }
    for (const el of keep) if (!marked.has(el)) { el.setAttribute("data-ms-slab", ""); marked.add(el); }
  }
  new MutationObserver((list) => { for (const m of list) { const t = m.target; if (t.closest && t.closest('.recharts-wrapper, [role="tooltip"], .c-river, .av-root')) continue; for (const n of m.addedNodes) if (n.nodeType === 1 && !(n instanceof SVGElement) && n.tagName !== "CANVAS") { scanSoon(); return; } } }).observe(DOC.body, { childList: true, subtree: true });
  addEventListener("resize", () => scanSoon(150), { passive: true });
  setInterval(() => { if (!DOC.hidden) scanSoon(0); }, 2500);       // late badges and counted-up figures move the text without adding nodes
  scanSoon(0);

  // the fill of a month still to come (CSS points at it by id)
  if (!DOC.getElementById("msPlan")) { const s = DOC.createElement("div"); s.setAttribute("aria-hidden", "true"); s.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; const g = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".46"/><stop offset="1" stop-color="${c}" stop-opacity=".12"/></linearGradient>`; s.innerHTML = `<svg width="0" height="0"><defs>${g("msPlan", "#7EE0FF")}${g("msPlanB", "#FFAE3D")}</defs></svg>`; DOC.body.appendChild(s); }

  // ── a living window: the street, a few moving lights, the rain in front ──
  const KEY = "pmo-v2-moment-signal"; let met = !!window.__PMO_SIM__; try { met = met || !!sessionStorage.getItem(KEY); } catch {}
  function pane(kind) {
    const P = { key: "", s: null, r: null, at: 0, tmp: null, trail: [], fell: [], run: null, nextRun: 0, nextFall: 0, car: null, nextCar: 0, t0: 0, mist: null };
    const free = () => opening(V[kind].rects, 16), strict = () => opening(V[kind].rects, 7);
    const f0 = (H, q) => Math.round(H * q);
    const make = (W, H, q) => {
      const ph = W < 620, host = kind === "win" && DOC.querySelector(WIN), mixBar = host && !ph && host.querySelector('[data-stage-mix] > [role="group"]');
      const hz = kind === "hero" ? (ph ? 122 : H - 44) : mixBar ? Math.round(mixBar.getBoundingClientRect().top - host.getBoundingClientRect().top) - 9 : H - (ph ? 20 : 30), seed = kind === "hero" ? 7 : 21, open = free(), sky = ph && kind === "hero" ? hz + 58 : H;
      P.s = street(W, H, q, { seed, hz, vx: W * (ph ? .56 : kind === "hero" ? .62 : .78), rise: kind === "hero" ? (ph ? .8 : .42) : ph ? .34 : .66, free: open, wet: ph && kind === "hero" ? 58 : 190, dense: kind === "hero" ? (ph ? 1.15 : 1.4) : 1, big: kind === "hero" && !ph ? 1.12 : ph && kind === "win" ? .8 : 1, roofs: 0, haze: kind === "hero" ? .8 : .6 });
      if (kind === "win" && !ph) calmOver(P.s.c, W, H, q, { left: [W * .12, W * .5] });
      // on a phone the header's rain stays in its picture; only three fine drops stand lower, at the far right
      P.r = rainOn(P.s.c, W, H, q, { seed: seed + 2, free: strict(), n: ph ? .5 : .34, real: ph ? 7 : kind === "hero" ? 10 : 6, runs: ph ? (kind === "hero" ? 1 : 0) : kind === "hero" ? 3 : 2, over: true, hz, bot: kind === "hero" ? (ph ? sky : hz) : Math.min(H, hz + 4) });
      if (sky < H) { const x = P.r.c.getContext("2d"); for (const [dx, dy, R] of [[13, 30, 1.5], [19, 62, 1.1], [11, 118, 1.3]]) if (strict()(W - dx, sky + dy, R + 3) >= 1) lens(x, P.s.c, q, W - dx, sky + dy, R, { sy: hz - 14 }); }
      const r = seeded(seed + 5); P.tw = P.s.L.filter((l) => l.a > .4 && l.r > 1.6 && l.r < 7).sort(() => r() - .5).slice(0, ph ? 16 : 34).map((l) => ({ ...l, w: .5 + 1.3 * r(), p: r() * TAU }));
      P.openL = open; P.hz = hz; P.W = W; P.band = ph ? Math.min(f0(H, q), Math.round((hz + 62) * q)) : f0(H, q); P.whole = 1; P.H = H; P.q = q; P.tmp = canvasOf(W * q, H * q); P.fell = []; P.run = null;
    };
    const wipe = (x, y, w, t) => { P.trail.push({ x, y, w, t }); if (P.trail.length > 160) P.trail.shift(); };
    if (!coarse) addEventListener("pointermove", (e) => { const h = L.canvas; if (e.pointerType === "touch" || !h || !P.s || !e.target.closest || !e.target.closest(kind === "hero" ? '[data-tour="hero"]' : WIN)) { P.last = null; return; } const b = h.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, l = P.last; if (!l || Math.hypot(x - l[0], y - l[1]) > 5) { P.trail.push({ x, y, x0: l ? l[0] : x, y0: l ? l[1] : y, w: 40, t: now() }); if (P.trail.length > 160) P.trail.shift(); P.last = [x, y]; } }, { passive: true });
    const L = layer({ where: kind === "hero" ? "hero" : WIN, name: kind, scale: "device", budget: 4e6, fps: coarse ? 24 : 30, still: 30, draw2d(x, f) {
      const q = f.dpr, W = f.w / q, H = f.h / q, t = now(), key = `${f.w}x${f.h}|${V[kind].key}`;
      if (key !== P.key && (!P.s || P.W * P.q !== f.w || t - P.at > 500)) { if (!V[kind].rects.length) scan(); P.key = `${f.w}x${f.h}|${V[kind].key}`; P.at = t; make(W, H, q); }
      const T = f.calm ? 30 : f.t; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      // a phone's header is tall and only its picture moves: below the band the pane is painted once
      const wb = f.w; if (P.whole && !f.calm) { x.drawImage(P.s.c, 0, 0); x.drawImage(P.r.c, 0, 0); } P.whole = 0; x.save(); x.beginPath(); x.rect(0, 0, wb, P.band); x.clip();
      x.drawImage(P.s.c, 0, 0, wb, P.band, 0, 0, wb, P.band); if (f.calm) { x.restore(); x.drawImage(P.s.c, 0, 0); } x.setTransform(q, 0, 0, q, 0, 0);
      // the lamps breathe
      x.globalCompositeOperation = "lighter";
      for (const l of P.tw) { const k = .5 + .5 * Math.sin(T * l.w + l.p), a = l.a * k * k * .42; if (a < .03) continue; glow(x, l.x, l.y, l.r * 2.4 + 8, l.c, a * .5); x.fillStyle = ink(l.c, a * .8); x.beginPath(); x.arc(l.x, l.y, l.r, 0, TAU); x.fill(); }
      // a car passes on the wet road
      if (!f.calm) {
        if (!P.nextCar) P.nextCar = t + 2500; if (!P.car && t > P.nextCar) P.car = { t, d: Math.random() < .5 ? 1 : -1, v: 6.5 + 3 * Math.random() };
        if (P.car) { const e = (t - P.car.t) / 1000 / P.car.v; if (e > 1) { P.car = null; P.nextCar = t + 5000 + 6000 * Math.random(); } else { const X = P.car.d > 0 ? mix(-20, W + 20, e) : mix(W + 20, -20, e), clear = P.openL(X, P.hz + 6, 16) >= 1, c = P.car.d > 0 ? HEAD : TAIL; if (clear) for (const s of [-5, 5]) { disc(x, X + s, P.hz + 3, 2.4, c, .95); glow(x, X + s, P.hz + 3, 20, c, .32); x.save(); x.translate(X + s, P.hz + 5); x.scale(.13, 1); glow(x, 0, 0, 24, c, .7); x.restore(); } } }
      }
      x.globalCompositeOperation = "source-over";
      // the rain in front, less what the hand or a running drop has wiped away
      if (P.trail.length && t - P.trail[0].t > 6200) P.trail.shift();
      let rain = P.r.c; if (P.trail.length) { const y = P.tmp.getContext("2d"); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = "copy"; y.globalAlpha = 1; y.drawImage(P.r.c, 0, 0); y.globalCompositeOperation = "destination-out"; y.setTransform(q, 0, 0, q, 0, 0); y.lineCap = "round"; y.strokeStyle = "#000"; for (const p of P.trail) { const a = clamp(1 - (t - p.t - 1400) / 4600); if (a <= 0) continue; y.globalAlpha = a; y.lineWidth = p.w; y.beginPath(); y.moveTo(p.x0 != null ? p.x0 : p.x, (p.y0 != null ? p.y0 : p.y) - .01); y.lineTo(p.x, p.y); y.stroke(); } rain = P.tmp; }
      x.setTransform(1, 0, 0, 1, 0, 0); if (f.calm) { x.drawImage(rain, 0, 0); return; } x.drawImage(rain, 0, 0, wb, P.band, 0, 0, wb, P.band); x.setTransform(q, 0, 0, q, 0, 0);
      // a drop lands: a thin ring, then the drop stays for a while
      const open = P.open && P.openK === V[kind].key ? P.open : (P.openK = V[kind].key, P.open = strict());
      if (t > P.nextFall) { P.nextFall = t + 1500 + 2200 * Math.random(); for (let i = 0; i < 8; i++) { const X = 14 + Math.random() * (W - 28), Y = 12 + Math.random() * (Math.min(H, P.hz) - 16), R = 2.4 + 2.6 * Math.random(); if (open(X, Y, R + 12) < 1) continue; P.fell.push({ X, Y, R, t }); if (P.fell.length > 5) P.fell.shift(); break; } }
      for (const d of P.fell) { const e = (t - d.t) / 1000; if (e > 16) continue; if (e < .5) { x.strokeStyle = `rgba(210,230,255,${.5 * (1 - e / .5)})`; x.lineWidth = .9; x.beginPath(); x.arc(d.X, d.Y, d.R * (1 + e * 9), 0, TAU); x.stroke(); } x.globalAlpha = clamp(e * 9) * clamp((16 - e) / 3); lens(x, P.s.c, q, d.X, d.Y, d.R, { sy: P.hz - 14 }); x.globalAlpha = 1; }
      // one drop grows heavy and slides down the glass, wiping its own track
      if (!P.run && t > P.nextRun) { if (P.nextRun) for (let i = 0; i < 10; i++) { const k = P.r.K[Math.random() * P.r.K.length | 0]; if (!k || k[2] < 2.2 || k[1] > P.hz - 60) continue; let ok = 1; for (let y = k[1]; y < P.hz - 6; y += 8) if (open(k[0], y, 9) < 1) { ok = 0; break; } if (ok) { P.run = { x: k[0], y: k[1], r: Math.min(5.2, k[2] + 1.4), v: 4, p: Math.random() * 9 }; break; } } P.nextRun = t + 5000 + 5000 * Math.random(); }
      if (P.run) { const d = P.run, dt = Math.min(.05, f.dt || .03); d.v = clamp(d.v + (Math.sin(d.y * .07 + d.p) > -.25 ? 60 : -80) * dt, 5, 74); d.y += d.v * dt; const X = d.x + 2 * Math.sin(d.y * .05 + d.p) - 2 * Math.sin(d.p); if (!d.l || d.y - d.l > 4) { wipe(X, d.y - 2, d.r * 1.7, t - 1500); d.l = d.y; } if (d.y > P.hz + 4) P.run = null; else lens(x, P.s.c, q, X, d.y, d.r, { ry: 1.22, sy: P.hz - 14 }); }
      x.restore(); x.setTransform(q, 0, 0, q, 0, 0);
      // the moment, once a session: the pane is fogged; a hand wipes one wide arc across it, the rest clears by itself
      if (kind === "hero" && !met) {
        if (!P.t0) { P.t0 = t; const m = P.mist = canvasOf(W * q, H * q), y = m.getContext("2d"), r = seeded(3); y.scale(q, q); y.fillStyle = "rgba(86,116,176,.34)"; y.fillRect(0, 0, W, H); for (let i = 0; i < W * H / 60; i++) { y.fillStyle = `rgba(214,228,255,${.10 + .3 * r()})`; y.beginPath(); y.arc(r() * W, r() * H, .4 + .8 * r(), 0, TAU); y.fill(); } }
        const e = (t - P.t0) / 1000; P.whole = 1; if (e > 2.1) { met = true; P.mist = null; try { sessionStorage.setItem(KEY, "1"); } catch { /* private window */ } }
        else { const k = 1 - Math.pow(1 - clamp((e - .15) / 1.15), 3), y = P.mist.getContext("2d"); y.globalCompositeOperation = "destination-out"; y.lineCap = "round"; y.lineWidth = W < 620 ? 110 : 128; y.strokeStyle = "#000"; const at = (u) => [mix(-60, W + 60, u), H * .34 + Math.sin(u * Math.PI) * H * .38], a = at(P.u || 0), b = at(k); y.beginPath(); y.moveTo(a[0], a[1]); y.lineTo(b[0], b[1]); y.stroke(); P.u = k; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1 - clamp((e - 1.1) / 1); x.drawImage(P.mist, 0, 0); x.globalAlpha = 1; } }
    } });
    return L;
  }
  pane("hero"); pane("win");
}
