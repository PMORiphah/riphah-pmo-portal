// Sample presentations: what every deck shares. One thin line of light runs through all slides of a deck and becomes
// whatever the slide is about: the plan, the sites, the path of an approval. This file holds the shapes of that line,
// text that wraps inside SVG, short amounts and the colours. Every slide is plain SVG, so the same drawing serves the
// screen, the overview, the cards in PMO Workspace and the printed PDF.
export const SERIF = "'DM Serif Display',Georgia,serif", SANS = "Inter,'Segoe UI',Arial,sans-serif", NUM = "'Space Grotesk',Inter,Arial,sans-serif",
  MONO = "'IBM Plex Mono',Consolas,monospace";
const CAP = new Map([[SERIF, 0.67], [SANS, 0.727], [NUM, 0.7], [MONO, 0.698]]);   // height of a capital letter

// ── colours ──
const rgb = (h) => { const n = parseInt(String(h).replace("#", "").slice(0, 6), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
const hex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const alpha = (h, a) => `rgba(${rgb(h).join(",")},${a})`;
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** The colour, moved towards black or white until it can be read on that ground. */
export function ensure(c, bg, ratio) { const to = lum(bg) > 0.4 ? "#000000" : "#ffffff"; let out = c; for (let t = 0; t <= 1 && contrast(out, bg) < ratio; t += 0.05) out = mix(c, to, t); return out; }

/** The four grounds a slide can stand on, from the visitor's own two colours. */
export function tones(c) {
  const make = (bg, ink, line, second, dark) => ({ bg, dark, ink, mut: mix(ink, bg, dark ? 0.3 : 0.32), faint: mix(ink, bg, dark ? 0.84 : 0.86), hair: mix(ink, bg, dark ? 0.72 : 0.76),
    line: ensure(line, bg, 3.1), acc: ensure(line, bg, 4.6), two: ensure(second, bg, 3.1), twoText: ensure(second, bg, 4.6),
    bad: ensure(dark ? "#F2836B" : "#B93A22", bg, 4.6), good: ensure(dark ? "#63D2A6" : "#1B7A54", bg, 4.6), panel: mix(bg, dark ? "#FFFFFF" : "#FFFFFF", dark ? 0.055 : 0.62) });
  const night = mix(c.navyDeep, "#04070C", 0.42);
  return {
    night: make(night, "#F6F2E9", c.gold, mix(c.blue, "#FFFFFF", 0.35), true),
    deep: make(mix(c.navy, "#061019", 0.5), "#F6F2E9", mix(c.blue, "#FFFFFF", 0.42), c.gold, true),
    paper: make("#F6F2E9", "#17212C", c.blue, c.goldDeep, false),
    mist: make("#EEF1F3", "#17212C", mix(c.goldDeep, "#000000", 0.12), c.blue, false),
  };
}

// ── amounts and words ──
const f = (x, d) => x.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
export function short(v, d = 1) {
  const a = Math.abs(v), s = v < 0 ? "-" : ""; const cut = (x, k) => { const t = f(x, x >= 100 ? 0 : d); return s + (d === 1 && /\.0$/.test(t) ? t.slice(0, -2) : t) + k; };
  return a >= 1e9 ? cut(a / 1e9, "B") : a >= 1e6 ? cut(a / 1e6, "M") : a >= 1e3 ? cut(a / 1e3, "K") : s + f(a, 0);
}
export const pct = (v) => `${Math.round(v * 100)}%`;
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const day = (iso, year = false) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return `${d} ${MON[m - 1]}${year ? " " + y : ""}`; };
export const dayShort = (iso) => { const [, m, d] = String(iso).slice(0, 10).split("-").map(Number); return `${d} ${MON[m - 1].slice(0, 3)}`; };
export const count = (n, one, many = one + "s") => `${["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] ?? n} ${n === 1 ? one : many}`;
/** A slide that needs something the data does not have (no risks, no dates, one site only) is left out of its deck. */
export const needs = (ok) => { if (!ok) throw new Error("this slide has nothing to show"); };
/** Words that must stay on one line. */
export const keep = (s) => String(s).replace(/ /g, "\u00a0");
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ── text inside SVG ──
let say = (s) => s;
/** The visitor's own words ("region" for "site", "Project Lead" for "project manager"). */
export const setWords = (fn) => { say = fn || ((s) => s); };
let ctx = null;
function width(str, size, font, weight, track) { ctx ||= document.createElement("canvas").getContext("2d"); ctx.font = `${weight} ${size}px ${font}`; return ctx.measureText(str).width + track * str.length; }
/** Wrapped text. y = top of the capital letters of the first line; words between *stars* take the accent colour.
 *  Returns { svg, bottom (last baseline), w }. */
export function block(x, y, str, { size, font = SANS, weight = 400, fill, accent = fill, w = Infinity, lh = 1.35, anchor = "start", track = 0, num = false } = {}) {
  const words = []; let on = false;
  for (const part of say(String(str)).split(/(\*)/)) { if (part === "*") { on = !on; continue; } for (const t of part.split(/([ \n]+)/)) { if (!t) continue; if (/^[ \n]+$/.test(t)) words.push({ sp: true, nl: t.includes("\n") }); else words.push({ t, on, glue: words.length > 0 && !words[words.length - 1].sp }); } }
  const lines = [[]]; let cur = 0, widest = 0;
  for (let i = 0; i < words.length; i++) {
    const k = words[i];
    if (k.sp) { if (k.nl) { lines.push([]); cur = 0; } continue; }
    let run = k.t; for (let j = i + 1; j < words.length && words[j].glue; j++) run += words[j].t;       // "*word*," stays together
    const space = lines.at(-1).length && !k.glue ? width(" ", size, font, weight, track) : 0, need = space + width(k.glue ? k.t : run, size, font, weight, track);
    if (!k.glue && cur && cur + need > w) { lines.push([]); cur = 0; }
    const line = lines.at(-1), gap = line.length && !k.glue; line.push({ t: (gap ? " " : "") + k.t, on: k.on });
    cur += (gap ? width(" ", size, font, weight, track) : 0) + width(k.t, size, font, weight, track); widest = Math.max(widest, cur);
  }
  const base = y + (CAP.get(font) ?? 0.72) * size;
  const body = lines.map((l, n) => {
    const runs = []; for (const k of l) { const r = runs.at(-1); if (r && r.on === k.on) r.t += k.t; else runs.push({ ...k }); }
    return `<tspan x="${r1(x)}" y="${r1(base + n * size * lh)}">${runs.map((r) => (r.on ? `<tspan fill="${accent}">${esc(r.t)}</tspan>` : esc(r.t))).join("")}</tspan>`;
  }).join("");
  return { svg: `<text font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${track ? ` letter-spacing="${track}"` : ""}${num ? ' style="font-variant-numeric:tabular-nums"' : ""} xml:space="preserve">${body}</text>`,
    bottom: base + (lines.length - 1) * size * lh, w: widest, lines: lines.length };
}
export const r1 = (v) => Math.round(v * 10) / 10;

/** Collects the parts of one slide; `i` counts the order in which they come in. */
export function pen(L, t) {
  const out = [], low = []; let i = 0;
  const p = {
    next(n = 1) { i += n; return p; }, at(n) { i = n; return p; },
    put(svg, cls = "in") { out.push(`<g class="${cls}" style="--i:${i}">${svg}</g>`); return p; },
    /** The same, but beneath the line of light. */
    under(svg) { low.push(`<g class="in" style="--i:${i}">${svg}</g>`); return p; },
    text(x, y, str, o = {}) { const b = block(x, y, str, { fill: t.ink, accent: t.acc, ...o }); p.put(b.svg); return b.bottom; },
    title(str, o = {}) { const s = o.size ?? (L.port ? 84 : 70); return p.text(o.x ?? L.M, o.y ?? L.top, str, { font: SERIF, size: s, lh: 1.1, w: o.w ?? (L.port ? L.W - 2 * L.M : 1060), track: -0.4, ...o }); },
    small(x, y, str, o = {}) { return p.text(x, y, str, { size: L.port ? 29 : 20, fill: t.mut, lh: 1.42, ...o }); },
    body(x, y, str, o = {}) { return p.text(x, y, str, { size: L.port ? 34 : 25, fill: t.mut, lh: 1.42, ...o }); },
    label(x, y, str, o = {}) { return p.text(x, y, String(str).toUpperCase(), { font: MONO, weight: 500, size: L.port ? 23 : 15, fill: t.mut, track: L.port ? 1.4 : 1.2, ...o }); },
    figure(x, y, str, o = {}) { return p.text(x, y, str, { font: NUM, weight: 500, size: L.port ? 104 : 92, track: -2.5, num: true, ...o }); },
    dot(x, y, r = 6, fill = t.line, ring = true) { return p.put(`${ring ? `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r * 2.4}" fill="${alpha(hexOf(fill), 0.18)}"/>` : ""}<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${fill}"/>`); },
    rule(x0, y0, x1, y1, o = {}) { return p.put(`<line x1="${r1(x0)}" y1="${r1(y0)}" x2="${r1(x1)}" y2="${r1(y1)}" stroke="${o.stroke ?? t.hair}" stroke-width="${o.sw ?? 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linecap="round"/>`); },
    get svg() { return out.join(""); }, get lowSvg() { return low.join(""); },
  };
  return p;
}
const hexOf = (c) => (String(c).startsWith("#") ? c : "#888888");

// ── the line: every function gives points [x, y] ──
export const flat = (x0, x1, y) => [[x0, y], [x1, y]];
/** A smooth curve that goes exactly through its points and never overshoots (for charts: x must rise). */
export function curve(pts, per = 22) {
  const n = pts.length; if (n < 3) return pts.slice();
  const dx = [], m = [], s = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; s[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
  m[0] = s[0]; m[n - 1] = s[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
  const out = [pts[0]];
  for (let i = 0; i < n - 1; i++) for (let k = 1; k <= per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t;
    out.push([pts[i][0] + dx[i] * t, (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * dx[i] * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * dx[i] * m[i + 1]]); }
  return out;
}
/** A free smooth curve in any direction (loops, knots). */
export function loop(pts, per = 18, k = 0.5) {
  const out = [pts[0]], g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    const h = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, d0 = i ? h(a, b) : h(b, c), d1 = h(b, c), d2 = i < pts.length - 2 ? h(c, d) : d1, g1 = (2 * k * d1) / (d0 + d1), g2 = (2 * k * d1) / (d1 + d2);
    for (let j = 1; j <= per; j++) { const t = j / per, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((q) => { const m1 = (c[q] - a[q]) * g1, m2 = (d[q] - b[q]) * g2; return (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m2; })); } }
  return out;
}
export const arc = (cx, cy, r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/** The arch of the logo: up, round and down again. */
export const arch = (cx, base, w, h) => [[cx - w / 2, base], ...arc(cx, base - h + w / 2, w / 2, 180, 360), [cx + w / 2, base]];
/** A box with round corners, drawn from the middle of its lower edge all the way round. */
export function box(x, y, w, h, r = 14) { const m = x + w / 2; return [[m, y + h], [x + r, y + h], ...arc(x + r, y + h - r, r, 90, 180, 8), ...arc(x + r, y + r, r, 180, 270, 8), ...arc(x + w - r, y + r, r, 270, 360, 8), ...arc(x + w - r, y + h - r, r, 0, 90, 8), [m, y + h]]; }
// Small things drawn without lifting the pen: each comes in from the left on its base line and leaves to the right.
export const tick = (x, y, s) => [[x, y], [x + s * 0.36, y + s * 0.4], [x + s, y - s * 0.62]];
export function camera(cx, base, w, h) { const l = cx - w / 2, r = cx + w / 2, t = base - h, b = w * 0.17, k = 16; return [[cx, base], [l + k, base], ...arc(l + k, base - k, k, 90, 180, 8), ...arc(l + k, t + k, k, 180, 270, 8), [cx - b, t], [cx - b * 0.66, t - h * 0.17], [cx + b * 0.66, t - h * 0.17], [cx + b, t], ...arc(r - k, t + k, k, 270, 360, 8), ...arc(r - k, base - k, k, 0, 90, 8), [cx, base]]; }
export function bubble(x, base, w, h, r = 30) { const t = base - h - 46, b = base - 46; return [[x + 26, base], [x + 60, b], ...arc(x + r, b - r, r, 90, 180, 10), ...arc(x + r, t + r, r, 180, 270, 10), ...arc(x + w - r, t + r, r, 270, 360, 10), ...arc(x + w - r, b - r, r, 0, 90, 10), [x + 118, b], [x + 26, base]]; }
export function sheetOf(cx, base, w, h, fold = 54) { const l = cx - w / 2, r = cx + w / 2, t = base - h; return [[cx, base], [l + 10, base], ...arc(l + 10, base - 10, 10, 90, 180, 6), ...arc(l + 10, t + 10, 10, 180, 270, 6), [r - fold, t], [r - fold, t + fold], [r, t + fold], [r - fold, t], [r, t + fold], ...arc(r - 10, base - 10, 10, 0, 90, 6), [cx, base]]; }
export function question(cx, top, h) { const r = h * 0.27, y = top + r; return [[cx - r, y], ...arc(cx, y, r, 180, 395, 50), [cx + r * 0.26, top + h * 0.62], [cx, top + h * 0.72], [cx, top + h]]; }
export function plane(x, y, s) { return [[x, y], [x - s * 0.3, y - s * 0.62], [x + s, y - s * 0.12], [x - s * 0.52, y + s * 0.3], [x, y], [x + s, y - s * 0.12]]; }
export const toPath = (pts) => "M" + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join("L");
/** The same shape in n evenly spaced points, so that one line can turn into another. */
export function even(pts, n = 520) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d[i] = d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const total = d.at(-1) || 1, out = []; let j = 1;
  for (let i = 0; i < n; i++) { const t = (total * i) / (n - 1); while (j < pts.length - 1 && d[j] < t) j++; const span = d[j] - d[j - 1] || 1, k = (t - d[j - 1]) / span; out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k]); }
  return out;
}
export function rough(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
