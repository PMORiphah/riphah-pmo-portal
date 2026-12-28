// The room behind the phone tour's pictures in each look: Original (a hall of arches), Monsoon (a rainy night full of lamps),
// Aqua (sun through shallow water), Prestige (green-black marble inlaid with brass), Imperial (an illuminated page).
// The wall is still and drawn once; what moves in the air (rain, bubbles, dust, gold leaf) is painted by the stage: air().
import { DISC, GLOW, RAIN, WATER } from "./stage.js";
import { css, rgb } from "./look.js";
import { hash, TAU, wave } from "./props.js";

const f1 = (v) => v.toFixed(1);
const archPath = (cx, base, r, h) => `M${f1(cx - r)} ${base}V${f1(base - h)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx + r)} ${f1(base - h)}V${base}`;

// one bay of the hall: arch within arch, the lines thinner and fainter the further out they are
function Arches({ line, gold }) {
  return <g fill="none">{[104, 118, 134, 158].map((r, i) => <path key={r} d={archPath(195, 520, r, 262 + i * 9)} stroke={i === 1 ? gold : line} strokeWidth={[1.8, 1, 1.4, 1.1][i]} opacity={[.55, .62, .38, .24][i]} />)}</g>;
}
// clouds in the stone and brass hairlines wandering through it, the same ones every time
function Veins() {
  const walk = (seed, x, y, dx, n, w, o) => { const q = [[x, y]]; for (let i = 0; i < n; i++) { x += dx * (.6 + hash(seed + i * 1.7) * .9) + (hash(seed + i * 2.3 + 4) - .5) * 30; y += 58 + (hash(seed + i * 2.9 + 9) - .5) * 34; q.push([x, y]); }
    const d = q.slice(1, -1).reduce((s, [a, b], i) => `${s}Q${f1(a)} ${f1(b)} ${f1((a + q[i + 2][0]) / 2)} ${f1((b + q[i + 2][1]) / 2)}`, `M${f1(q[0][0])} ${f1(q[0][1])}`); return <g key={seed}><path d={d} strokeWidth={w * 5} opacity={o * .16} /><path d={d} strokeWidth={w} opacity={o} /></g>; };
  return <g><defs><linearGradient id="ptv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F0D9A6" /><stop offset=".45" stopColor="#7F6A42" /><stop offset=".7" stopColor="#E4C88E" /><stop offset="1" stopColor="#8E7346" /></linearGradient><radialGradient id="ptc"><stop offset="0" stopColor="#6E9C84" stopOpacity=".34" /><stop offset="1" stopColor="#6E9C84" stopOpacity="0" /></radialGradient></defs>
    {[[70, 90, 170, 60, -34], [380, 210, 210, 58, -38], [120, 380, 190, 54, -30], [470, 430, 170, 60, -40]].map(([x, y, rx, ry, a]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${a} ${x} ${y})`} fill="url(#ptc)" />)}
    <g fill="none" stroke="url(#ptv)" strokeLinecap="round">{[[3, -30, 40, 34, 12, 1.7, .62], [11, 120, -40, 27, 13, .9, .46], [23, 250, -40, 40, 12, 1.2, .52], [31, 330, -20, 24, 13, .6, .40], [47, -60, 250, 38, 10, .8, .42], [59, 430, -40, 30, 13, 1.4, .50]].map((v) => walk(...v))}</g></g>;
}
// a gilded sun of petals, as on the opening page of an old manuscript
function Shamsa({ gold, lapis }) {
  const ring = (n, r0, r1, w, fill, stroke, o, turn = 0) => <g key={`${n}${r0}`} opacity={o}>{Array.from({ length: n }, (_, i) => <path key={i} transform={`rotate(${f1((i + turn) * 360 / n)})`} fill={fill} stroke={stroke} strokeWidth="1" d={`M0 ${-r0}C${w} ${f1(-r0 - (r1 - r0) * .35)} ${f1(w * .9)} ${f1(-r0 - (r1 - r0) * .72)} 0 ${-r1}C${f1(-w * .9)} ${f1(-r0 - (r1 - r0) * .72)} ${-w} ${f1(-r0 - (r1 - r0) * .35)} 0 ${-r0}Z`} />)}</g>;
  return <g transform="scale(.62)" opacity=".8">{ring(32, 168, 236, 15, "none", gold, .55)}{ring(24, 118, 182, 17, css(rgb(gold), .10), gold, .60, .5)}{ring(16, 72, 132, 17, css(rgb(lapis), .055), lapis, .34)}
    <circle r="168" fill="none" stroke={gold} strokeWidth="1.4" opacity=".5" /><circle r="118" fill="none" stroke={lapis} opacity=".30" />{Array.from({ length: 32 }, (_, i) => <circle key={i} r="2" fill={gold} opacity=".6" cx={f1(Math.sin(i * TAU / 32) * 246)} cy={f1(-Math.cos(i * TAU / 32) * 246)} />)}</g>;
}

// base: the light in the room (CSS, the picture's height is --pic) · motif: what is on the wall · bay: the motif repeats once per card
export function roomOf(k) {
  const h = k.hex, page = h.page, spot = (c, a, w = 78, t = 46, y = .47) => `radial-gradient(${w}% calc(var(--pic) * ${(t / 100).toFixed(2)}) at 50% calc(var(--pic) * ${y}), ${css(rgb(c), a)}, ${css(rgb(c), a * .45)} 45%, transparent)`, floor = (c, a) => `radial-gradient(70% calc(var(--pic) * .13) at 50% calc(var(--pic) * .87), ${css(rgb(c), a)}, transparent)`;
  const fall = (top, mid) => `linear-gradient(180deg, ${top}, ${mid} calc(var(--pic) * .62), ${page} calc(var(--pic) * 1.04))`;
  if (k.key === "signal") return { base: `${spot("#34549A", .50)},${spot("#FFA94D", .30, 86, 24, .80)},${floor("#FFC879", .30)},${fall("#071026", "#0E1B40")}` };
  if (k.key === "meridian") return { base: `conic-gradient(from 142deg at 50% -8%, transparent 0deg, rgba(255,255,255,.75) 14deg, transparent 22deg, rgba(255,255,255,.55) 33deg, rgba(255,255,255,.9) 40deg, transparent 52deg, rgba(255,255,255,.6) 62deg, transparent 74deg),${spot("#FFFFFF", .95, 62, 36, .40)},${floor("#3FB9CB", .42)},${fall("#C9EEF4", "#A9DEE8")}` };
  if (k.key === "nero") return { base: `${spot("#3B6650", .62)},${spot("#D9B26C", .16, 56, 30, .74)},${floor("#E9CB90", .20)},${fall("#0A1712", "#0F2019")}`, motif: <Veins />, drift: true };
  if (k.key === "hashiya") return { base: `${spot("#FFFFFF", .95, 70, 42, .44)},${floor("#C99A2E", .22)},${fall("#F6E9CC", "#F3E3C0")}`, motif: <g transform="translate(195 232)"><g className="pt-turn"><Shamsa gold={h.gold} lapis={h.blueDeep} /></g></g>, bay: true };
  return k.dark ? { base: `${spot("#2F7CC9", .55)},${spot("#E0A94A", .13, 56, 28, .78)},${floor("#9CCBFF", .22)},${fall("#0A1A33", "#0D2747")}`, motif: <Arches line="#6FA8E6" gold="#E0A94A" />, bay: true }
    : { base: `${spot("#FFFFFF", 1, 74, 44, .44)},${floor("#4A9BE0", .20)},${fall("#DCE9F8", "#CFE0F4")}`, motif: <Arches line="#7FA9D6" gold="#C9952F" />, bay: true };
}

// what moves in the room's air · p: which card is in front (a swipe passes the far lamps slowly, the near dust fast)
const wrap = (v, w) => ((v % w) + w * 1.5) % w - w / 2;
export function air(S, k, t, p, top) {
  const c = k.c;
  if (k.key === "signal") {
    for (let i = 0; i < 26; i++) { const deep = hash(i), z = -7 - deep * 7, r = .55 + hash(i + 40) * 1.5 * (1.1 - deep * .5), col = [c.gold, [1, .58, .24], [1, .76, .46], [1, .42, .26], c.info][i % 5 === 4 && i % 2 ? 4 : i % 4]; S.mark(DISC, wrap((i / 26 + hash(i + 9) * .05 - .5) * 17 * 5.17 - p * (3.4 - deep * 1.4), 17), 2.7 + Math.pow(hash(i + 21), 1.7) * 5.2, z, r, r, { c: col, a: (.17 + .22 * hash(i + 3)) * (.74 + .26 * wave(t, 4 + hash(i) * 5, hash(i + 5))), face: "cam", add: true, low: true }); }
    for (let i = 0; i < 46; i++) { const near = hash(i + 7), fall = (t * (.9 + near * .9) + hash(i) * 9) % 1; S.mark(RAIN, wrap((hash(i + 13) - .5) * 11 - p * (4 + near * 5), 11), top + 1 - fall * (top + 2), -6 + near * 9, .022 + near * .02, 1.0 + near * 1.1, { c: [.72, .86, 1], a: .16 + near * .22, rz: .05, add: true }); }
    for (let i = 0; i < 9; i++) { const life = (t * .8 + hash(i + 70)) % 1, turn = Math.floor(t * .8 + hash(i + 70)), x = wrap((hash(i * 3.1 + turn * 7.7) - .5) * 9 - p * 6, 9), z = -2 + hash(i + turn * 3.3) * 5; S.mark(1, x, .02, z, .2 + life * 1.1, .2 + life * 1.1, { face: "floor", ground: true, c: [.75, .88, 1], a: .34 * (1 - life), k: .03, v: 1, add: true }); }
  } else if (k.key === "meridian") {
    S.mark(WATER, 0, .015, .5, 17, 13, { face: "floor", ground: true, c: [1, 1, 1], a: .85, k: .62 });
    for (let i = 0; i < 13; i++) { const up = (t * (.05 + hash(i) * .05) + hash(i + 4)) % 1, r = .07 + hash(i + 8) * .15; S.ball(wrap((hash(i + 31) - .5) * 11 - p * 6 + wave(t, 5 + hash(i) * 3, hash(i)) * .16, 11), up * (top + .5), -6 + hash(i + 17) * 4.4, r, { c: [.80, .97, 1], a: .16 }); }
  } else if (k.key === "nero") {
    for (const [x, w, a, ph] of [[-2.4, 3.2, .20, 0], [2.6, 3.8, .17, .4]]) S.mark(6, x + wave(t, 17, ph) * .5, top * .5 + .4, -5, w * 2, top + 1.5, { c: [1, .88, .62], a, q: [.16, 0, 0, 0], rz: x * .05, add: true, low: true });
    for (let i = 0; i < 26; i++) dust(S, i, t, p, top, [1, .86, .58], .55, .045);
  } else if (k.key === "hashiya") {
    for (let i = 0; i < 15; i++) { const f = (t * (.035 + hash(i) * .03) + hash(i + 4)) % 1, s = .09 + hash(i + 6) * .10; S.slab(wrap((hash(i + 31) - .5) * 11 - p * 6 + wave(t, 6 + hash(i) * 4, hash(i)) * .35, 11), top * (1 - f), -6 + hash(i + 17) * 4.6, s, s * 1.25, .012, { m: 1, c: c.gold, R: s * .3, r: .004, rx: t * (.5 + hash(i)) + i, ry: t * .7 + i * 2 }); }
  } else for (let i = 0; i < 22; i++) dust(S, i, t, p, top, k.dark ? (i % 4 ? [.66, .84, 1] : c.gold) : i % 3 ? c.blue : c.gold, k.dark ? .5 : .34, k.dark ? .05 : .042);
}
// motes in the light: they drift up, and glint as they turn
function dust(S, i, t, p, top, c, a, r) {
  const z = -4 + hash(i + 17) * 8, up = (t * (.012 + hash(i) * .018) + hash(i + 4)) % 1; S.mark(GLOW, wrap((hash(i + 31) - .5) * 11 - p * (4 + z * .35) + wave(t, 7 + hash(i) * 5, hash(i)) * .3, 11), up * top, z, r * 5, r * 5, { c, a: a * (.35 + .65 * Math.pow(.5 + .5 * wave(t, 2.6 + hash(i + 2) * 3, hash(i + 3)), 3)) * Math.min(1, up * 6, (1 - up) * 6), k: .9, face: "cam", add: true });
}
