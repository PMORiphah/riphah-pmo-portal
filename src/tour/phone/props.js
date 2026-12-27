// Things that appear on more than one card of the phone tour: the assistant, the doorway, the marbles (every glass marble is a
// project), little icons and pages. Lengths are in the room's units (stage.js).
import { BAR, DISC, DOOR, GLOW, SHADOW, SMILE } from "./stage.js";
import { css, mix } from "./look.js";

export const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const step = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const out = (t, a, b) => 1 - Math.pow(1 - clamp((t - a) / (b - a)), 3);                               // arrives fast, settles slowly
export const pop = (t, a, d = .7) => { const x = clamp((t - a) / d); return x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * Math.cos(x * 9 * TAU / 3.2); };   // arrives with a small spring
export const wave = (t, period, phase = 0) => Math.sin((t / period + phase) * TAU);
export const hold = (t, a, b, soft = .35) => step(t, a, a + soft) * (1 - step(t, b - soft, b));               // on from a to b
export const hash = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const DOME = Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 * (1 - i / 12); return [.755 * Math.sin(a) + .0001, .50 * Math.cos(a)]; }), RIM = Array.from({ length: 13 }, (_, i) => { const a = -i / 12 * TAU; return [.765 + .075 * Math.cos(a), .075 * Math.sin(a)]; });

// The assistant (the portal's own character, src/AssistantAvatar.jsx) as a solid figure, about 3 high at s = 1, standing on nothing.
// look: where it looks (-1..1) · mood: idle, think, talk · wave, point: how far the right or left hand is raised (0..1)
export function bot(S, k, x, y, z, s, t, o = {}) {
  const c = k.c, [lx, ly] = o.look || [0, 0], bob = wave(t, 4.6) * .08, blink = t % 3.7 < .13 ? .14 : 1, think = o.mood === "think", wv = o.wave || 0, pt = o.point || 0;
  const skin = { m: 2, c: c.shell, e: c.shellHi }, gold = { m: 1, c: c.gold };
  S.push(x, y + bob * s + (o.hop || 0), z, { s });
  S.glow(0, .2, -1.4, 3.1, k.dark ? c.info : c.gold, k.dark ? .30 : .10);
  S.push(0, 1.62, 0, { ry: lx * .55, rx: -.17 - ly * .26, rz: wave(t, 6.2, .2) * .03 + (o.tilt || 0) });
  S.slab(0, 0, 0, 2.10, 1.90, 1.88, { ...skin, R: .95, r: .94 });                                              // head
  S.turned("visor", DOME, { y: -.02, z: .56, rx: Math.PI / 2, late: false, wide: 1.12, m: 2, c: c.visor, e: mix(c.visor, c.info, .7), sides: 56 });   // the dark glass of its face, in a gold rim
  S.turned("rim", RIM, { y: -.02, z: .56, rx: Math.PI / 2, late: false, wide: 1.12, ...gold, sides: 56 });
  for (const d of [-1, 1]) { S.slab(d * 1.06, -.02, 0, .30, .66, .66, { ...skin, R: .15, r: .15 }); S.slab(d * 1.20, -.02, 0, .10, .38, .38, { ...gold, R: .05, r: .05 }); S.mark(GLOW, d * 1.28, -.02, .1, .62, .62, { c: c.eye, a: .7, face: "cam", add: true }); }
  S.slab(0, 1.08, 0, .055, .42, .055, { ...gold, R: .027, r: .027 }); S.ball(0, 1.36, 0, .125, gold);
  S.mark(GLOW, 0, 1.36, .1, 1.2, 1.2, { c: c.gold, a: (.42 + .26 * wave(t, think ? .7 : 2.6)) * (k.dark ? 1 : .5), face: "cam", add: k.dark });
  const ex = lx * .17, ey = ly * .13 + .04, zz = 1.085 - Math.abs(ex) * .22 - Math.abs(ey) * .06, ink = think ? c.gold : c.eye;
  for (const d of [-1, 1]) S.mark(SMILE, d * .32 + ex, ey, zz, .50, .50 * blink, { c: ink, k: .16, v: think ? 1 : 0 });
  if (think) S.mark(BAR, 0, ey + wave(t, 1.1) * .34, zz, 1.05, .035, { c: c.gold, a: .75 });
  S.pop();
  S.slab(0, .30, 0, 1.02, .60, .70, { ...skin, R: .29, r: .28 });                                               // body with its light
  const m = o.mood === "talk" ? .26 + .20 * Math.abs(wave(t, .52)) : .34; S.mark(BAR, 0, .30, .365, m, .085, { c: c.eye, a: .95 }); S.mark(GLOW, 0, .30, .37, 1.1, .6, { c: c.eye, a: .32, add: true });
  const hand = (d, up, k2) => S.ball(d * (1.18 + up * .28 + up * wave(t, .62) * .10 * k2), .62 + up * 1.02 + wave(t, 3.9, d * .2) * .05, .32 + up * .15, .20, skin);
  hand(1, wv, 1); hand(-1, pt, .25);
  S.pop();
}

// A tall arch of metal round a doorway of light, with two doors. open: 0 shut .. 1 wide open
export function doorway(S, k, z, w, h, t, open, o = {}) {
  const c = k.c, r = w / 2, line = (g) => () => { const R = r + g, top = h - r, q = [[-R, 0, 0], [-R, top * .33, 0], [-R, top * .66, 0], [-R, top, 0]]; for (let i = 1; i < 14; i++) { const a = Math.PI * (1 - i / 14); q.push([Math.cos(a) * R, top + Math.sin(a) * R, 0]); } q.push([R, top, 0], [R, top * .66, 0], [R, top * .33, 0], [R, 0, 0]); return q; };
  const warm = mix(c.gold, [1, .93, .74], k.dark ? .62 : .80), low = mix(mix(c.gold, [1, .50, .12], .34), [1, 1, 1], k.dark ? 0 : .34), id = o.id || "door";
  S.push(0, 0, z);
  S.glow(0, h * .5, -.6, r * 2.7, warm, (k.dark ? .55 : .5) * (.35 + .65 * open), { h: h * .85 });
  S.mark(DOOR, 0, h / 2, -.35, w, h, { c: warm, c2: low, a: 1, v: .45 + .5 * open + (o.flood || 0), low: true });
  const leaf = { m: 0, c: k.dark ? c.panel : mix(c.panel, c.edge, .22), e: c.edge, a: k.dark ? .94 : .97 }, turn = lerp(.10, 1.22, open);
  for (const d of [-1, 1]) { S.push(d * r * .98, 0, 0, { ry: d * turn }); const lw = r * .94, lh = h - r * .72;
    S.slab(-d * lw / 2, lh / 2 + .03, 0, lw, lh, .13, { ...leaf, R: .10, r: .05 }); S.slab(-d * lw / 2, lh * .70, .075, lw * .62, lh * .40, .03, { m: 1, c: c.gold, R: lw * .31, r: .015, a: .0 });
    S.slab(-d * lw * .5, lh * .72, .07, lw * .60, lh * .34, .05, { ...leaf, c: mix(leaf.c, c.edge, .12), R: .10, r: .025 }); S.slab(-d * lw * .5, lh * .29, .07, lw * .60, lh * .34, .05, { ...leaf, c: mix(leaf.c, c.edge, .12), R: .10, r: .025 });
    S.ball(-d * lw * .86, lh * .47, .15, .085, { m: 1, c: c.gold }); S.pop(); }
  S.tube(id + "a", line(.13), .15, { m: 1, c: c.gold }); S.tube(id + "b", line(.50), .055, { m: 1, c: c.gold });
  for (const d of [-1, 1]) S.slab(d * (r + .30), .10, 0, .92, .20, .62, { m: 1, c: c.gold, R: .06, r: .05 });
  S.pop();
  if (open > .02) S.mark(SHADOW, 0, .02, z + 2.0, w * (1 + open * .5), 5.4, { face: "floor", ground: true, c: warm, a: (k.dark ? .55 : .75) * open, blur: .75, R: .4, add: k.dark });
}

// a project: a marble of coloured glass with its shadow and the light that gathers under it
export function marble(S, k, x, y, z, r, c, o = {}) {
  if (o.floor !== false) { S.shade(x, z, r * 1.7, r * 1.5, .8, Math.max(0, y - r)); S.pool(x + r * .35, z + r * .5, r * 1.9, c, .5 * Math.exp(-Math.max(0, y - r) * .8) * (k.dark ? 1 : .55), { add: k.dark }); }
  if (o.lit) S.glow(x, y, z - .1, r * 2.6, c, .5 * o.lit, { add: k.dark });
  S.ball(x, y, z, r, { c, a: .96, ...o });
}

// ── pictures drawn once on a flat canvas (words, icons, little pages) and laid on slabs ─────────────────────────────────
const I = { // 24 x 24, drawn with one line
  screen: "M3 5h18v11H3zM12 16v4M8 20h8", desk: "M3 8h18M5 8v11M19 8v11M12.5 8v6H19", projector: "M3 8h18v8H3zM6 16v3M18 16v3M15.500 9.600a2.400 2.400 0 1 0 .01 0M6 12h4", flask: "M9 3.500h6M10 3.500v6L4.800 19.500h14.400L14 9.500v-6M7.500 15h9",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", photo: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01", chart: "M5 20V11M10 20V5M15 20v-7M20 20V9", ring: "M12 4a8 8 0 1 0 8 8M12 12V4a8 8 0 0 1 8 8z", tick: "M5 12.5l4.5 4.5L19 7.5",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", chat: "M4 5h16v11H12l-4 4v-4H4z", spark: "M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 21l-2.2-6.8L3.5 12l6.3-2.7z", search: "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M16.2 16.2L20.5 20.5", bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", key: "M15 4a5 5 0 1 0 0 10a5 5 0 1 0 0-10M11.5 12.5L4 20M6.5 17.5l2.5 2.5",
  face: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1.5M15 9v1.5M12 9v4h-1M9 15.5c1.8 1.6 4.2 1.6 6 0", box: "M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9", cap: "M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.5V16c3 2.4 8 2.4 11 0v-4.5M21.5 9.5V15", heart: "M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z",
  coins: "M9 5a5 2.4 0 1 0 .01 0M4 7.4v4c0 1.3 2.2 2.4 5 2.4M14 7.4v3M15 11a5 2.4 0 1 0 .01 0M10 13.4v4c0 1.3 2.2 2.4 5 2.4s5-1.1 5-2.4v-4", pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 7a2.600 2.600 0 1 0 .01 0", mail: "M3.500 6h17v12h-17zM3.500 7l8.500 6 8.500-6", list: "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01", palette: "M12 3a9 9 0 1 0 0 18c1.600 0 2-1 1.500-2.200-.6-1.400.2-2.800 1.800-2.800H18a3 3 0 0 0 3-3.200C20.700 7 16.800 3 12 3zM8 10h.01M12 7.500h.01M16 10h.01" };
export const icon = (g, name, x, y, size, color, w = 1.9) => { g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24); g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(I[name])); g.restore(); };
export const circle = (r, y = 0, n = 32) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i * TAU / n) * r, y, Math.sin(i * TAU / n) * r]);
export const facing = (r, n = 32) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i * TAU / n) * r, Math.sin(i * TAU / n) * r, 0]);
// a little sign of glass with a name on it (drawn by nameTag)
export function plate(S, k, uv, x, y, z, { w, h = .56, lit = 0, a = 1, ...o } = {}) { w = w || h * (uv ? uv[2] / uv[3] : 3.4); S.slab(x, y, z, w, h, .13, { m: 0, c: k.c.panel, e: k.c.edge, R: .22, r: .045, a: (k.dark ? .92 : .97) * a, pic: uv, pa: a, ...o }); if (lit > .02) S.glow(x, y, z - .1, w * .7, k.c.gold, .5 * lit, { h: .62, add: k.dark }); }
export const nameTag = (add, k, name, color, h = 96) => { const style = { font: k.body, weight: 650 }, w = Math.ceil(wide(name, h * .53, style) + h * (color ? 1.24 : .74)); add(name, w, h, (g) => { if (color) { g.fillStyle = color; g.beginPath(); g.arc(h / 2, h / 2, 15, 0, TAU); g.fill(); } say(g, name, color ? h * .84 : h * .37, h / 2, h * .53, k.hex.onPanel, style); }); };
let ruler; export const wide = (text, size, { weight = 600, font } = {}) => { ruler = ruler || document.createElement("canvas").getContext("2d"); ruler.font = `${weight} ${size}px ${font}`; return ruler.measureText(text).width; };
export const box = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } };
export const say = (g, text, x, y, size, color, { weight = 600, font, align = "left", max } = {}) => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle"; if (max) { const w = g.measureText(text).width; if (w > max) g.font = `${weight} ${size * max / w}px ${font}`; } g.fillText(text, x, y + size * .04); };
export const sheen = (g, x0, y0, x1, y1, ...stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => q.addColorStop(i / (stops.length - 1), s)); return q; };
export { css, DISC };
