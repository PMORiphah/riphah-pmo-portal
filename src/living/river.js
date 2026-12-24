import { loadPlate, dropSprite, lenses, PLATE } from "../themes/v2/monsoonRoad.js";      // the same night road as in the dashboard header, and the same drops on the glass
const CONCEPTS = {};
// "The river" (Monsoon's living budget): this year's budget as rainwater running down one pane of night glass. The water has
// no colour of its own: it carries the light of the lamps beyond the window, one colour per stage, amber where budget waits.
// Scales: width of the current = amount (S px per PKR million, every ribbon constant-width along its own path);
// area of a pool = amount (K px² per PKR million, every pool incl. carry forward). PCDs are a count (beads on the sill).
// Amber has one meaning, budget still waiting: the three amber pools open in place into their projects (parting/openPool), as
// drops on the pools' own area scale, or a stated whole multiple of it where they would be too small to read (phones).
// Drawing: `shape` turns the layout into a distance field, `paint` into textures, one WebGL2 canvas (`WATER`) shades the
// water (meniscus, refracted city, lamp reflections, currents, rain rings, the wake of the pointer); the road beyond the
// glass, the drops, the sill and the figures lie on still layers. Without WebGL2 a still painting takes its place.
(() => {
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

const STYLE = `
.c-river{position:relative;width:100%;--ring:#A9E2F0;--wait:#FFAA3C;--nb:#D6F77E;--glass:#081430;--hair:rgba(150,196,255,.34)}
.c-river-pic{position:relative;width:100%;user-select:none;-webkit-user-select:none;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.c-river canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.c-river-pic>canvas.up{top:-46px;height:calc(100% + 46px)}
.c-river.ph .c-river-pic>canvas.up{top:-100px;height:calc(100% + 100px)}
.c-river-pic::before{content:"";position:absolute;left:0;right:0;top:-46px;height:46px;z-index:1;pointer-events:none;background:var(--glass);opacity:0;transition:opacity .32s ease}
.c-river.ph .c-river-pic::before{top:-100px;height:100px}
.c-river.dusk .c-river-pic::before{opacity:.6}
.c-river canvas.c-river-slide{inset:auto;left:0;top:0;opacity:0;will-change:transform;transition:opacity .12s ease}
.c-river-pic canvas.c-river-veil{opacity:0;visibility:hidden;transition:opacity .32s ease,visibility 0s .32s}
.c-river-pic canvas.c-river-veil.on{opacity:1;visibility:visible;transition-delay:0s}
.c-river-l{position:absolute;margin:0;padding:0;border:0;background:none;color:var(--ink);text-align:left;font:500 13px/1.32 var(--sans,Inter,system-ui,sans-serif);cursor:pointer;border-radius:10px;z-index:3;opacity:0;transform:translateY(8px);transition:opacity .45s ease,transform .6s cubic-bezier(.2,.7,.2,1)}
.c-river-l.in{opacity:1;transform:none}
.c-river-l.in.dim{opacity:.62;transition-duration:.3s}
.c-river-l.in.gone{opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s .25s}
.c-river-l.mid{text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}
.c-river-l span{display:block;color:var(--soft)}
.c-river-l b{display:block;font-weight:680;font-variant-numeric:proportional-nums lining-nums;letter-spacing:0;font-kerning:none;line-height:1.12;color:var(--ink);white-space:nowrap}
.c-river-l i{display:block;font-style:normal;color:var(--soft)}
.c-river-l .n{color:var(--ink);font-weight:600;letter-spacing:.002em}
.c-river-l .r{display:inline-block;margin-left:9px;font-size:12.5px;font-weight:500;letter-spacing:0;color:var(--soft);vertical-align:baseline}
.c-river-l em{display:inline-block;font-style:normal;font-size:12px;line-height:21px;margin-top:5px;padding:0 9px;border-radius:11px;background:linear-gradient(180deg,#FFD489,#FFB03A);color:#241200!important;font-weight:650;box-shadow:inset 0 1px 0 rgba(255,255,255,.75),0 4px 12px -6px rgba(255,160,40,.8);transition:box-shadow .2s ease}
.c-river-l:hover em{background:linear-gradient(180deg,#FFE0A6,#FFC05A);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 0 0 3px rgba(255,194,92,.28)}
.c-river-l.flat{display:flex;align-items:baseline;gap:0 10px;flex-wrap:wrap;align-content:center}
.c-river-l.flat b{font-size:17px}
.c-river-l.flat i{flex-basis:100%}
.c-river-l.flat .n:not(.dot)+i:only-of-type{flex-basis:auto}
.c-river-l.flat .dot~i,.c-river-l.stack .dot~i,.c-river-l.stack .dot~b{padding-left:16px}
.c-river-l:focus-visible{outline:2px solid var(--ring);outline-offset:5px}
.c-river.ph .c-river-l.mid i{font-size:12px;white-space:nowrap}
.c-river-l.sm i{font-size:12.5px;white-space:nowrap}
.c-river-l.flat .n{white-space:nowrap}
.c-river-l .n.dot::before{content:"";display:inline-block;width:10px;height:3px;border-radius:2px;margin:0 6px 4px 0;background:var(--dot);box-shadow:0 0 8px var(--dot)}
.c-river-l.stack .n{white-space:nowrap}
.c-river-l.stack b{margin:1px 0}
.c-river-l.wet span,.c-river-l.wet i{color:#F1F6FF}
.c-river-l.wet .n{color:#FFFFFF}
.c-river-key{position:absolute;margin:0;font:500 12.5px/1.4 var(--sans,Inter,system-ui,sans-serif);color:var(--soft);opacity:0;transition:opacity .8s ease .3s}
.c-river-key.in{opacity:1}
.c-river-key.in.dim{opacity:.62;transition:opacity .3s ease}
.c-river-key.in.gone{opacity:0}
.c-river-key b{font-weight:600;color:var(--soft)}
.c-river-key.say{font-size:13px;white-space:nowrap}
.c-river-head{position:relative;z-index:4;display:flex;align-items:center;gap:16px;height:46px;padding:0 24px 4px;color:var(--ink);font:500 14px/1.4 var(--sans,Inter,system-ui,sans-serif)}
.c-river-say{flex:1;min-width:0;display:flex;align-items:baseline;gap:16px}
.c-river-say h3{margin:0;flex:0 1 auto;min-width:0;font:670 20.5px/1.25 var(--sans,Inter,system-ui,sans-serif);letter-spacing:-.008em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c-river-say h3 b{font:650 19px/1 var(--sans,Inter,system-ui,sans-serif);letter-spacing:0;font-kerning:none;font-variant-numeric:tabular-nums lining-nums;margin-left:8px}
.c-river.nar .c-river-say h3{font-size:17.5px}.c-river.nar .c-river-say{gap:11px}.c-river.nar .c-river-say p{font-size:12.5px}
.c-river-say p{flex:0 1 auto;min-width:0;margin:0;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c-river-say p b{font-weight:650;color:var(--ink)}
.c-river-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 8px 0 0;flex:none;background:radial-gradient(circle at 34% 30%,#fff 0 12%,transparent 34%),radial-gradient(circle at 50% 78%,var(--dot,var(--wait)) 0 40%,color-mix(in srgb,var(--dot,var(--wait)) 55%,#0A0D18) 100%);box-shadow:0 0 9px color-mix(in srgb,var(--dot,var(--wait)) 70%,transparent)}
.c-river-rule{flex:none;font-size:13px;color:var(--soft);white-space:nowrap;text-align:right}
.c-river-head button{flex:none;height:36px;padding:0 16px;border-radius:18px;border:1px solid var(--hair);background:#15274F;color:var(--ink);font:600 13.5px var(--sans,Inter,system-ui,sans-serif);cursor:pointer;white-space:nowrap}
.c-river-head button.go{background:linear-gradient(180deg,#FFD88A,#FFB740);color:#1C1406;border-color:transparent;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 6px 20px -8px rgba(240,210,150,.7)}
.c-river-head button:focus-visible{outline:2px solid var(--ring);outline-offset:3px}
.c-river-head [hidden]{display:none}
.c-river.ph .c-river-head{height:100px;padding:4px 13px;gap:10px}
.c-river.ph .c-river-say{display:block}
.c-river.ph .c-river-say h3{font-size:19px}
.c-river.ph .c-river-say p{white-space:normal;margin-top:3px;font-size:13px;line-height:1.32;max-height:52px}
.c-river.ph .c-river-head button{height:44px;padding:0 13px;font-size:13px}
.c-river.ph .c-river-head .back{width:44px;padding:0;font-size:18px}.c-river.ph .c-river-head .back span{display:none}
.c-river.ph .c-river-head.op h3{font-size:15px;line-height:1.17;white-space:normal;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.c-river.ph .c-river-head.op p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;margin-top:2px}
.c-river.ph .c-river-head.op.sel p{-webkit-line-clamp:1}
.c-river.ph .c-river-head.float{background:#15274F;box-shadow:0 14px 30px -10px rgba(0,0,0,.8),0 0 0 1px var(--hair)}
.c-river-glade{position:absolute;inset:0;z-index:2;visibility:hidden}
.c-river-glade.on{visibility:visible}
.c-river-glade .sheet{opacity:0;transition:opacity .42s ease}.c-river-glade.in .sheet{opacity:1}
.c-river-g{position:absolute;text-align:center;font:500 13px/17px var(--sans,Inter,system-ui,sans-serif);color:var(--soft);opacity:0;transform:translateY(6px);transition:opacity .35s ease,transform .5s cubic-bezier(.2,.7,.2,1);cursor:default}
.c-river-glade.in .c-river-g{opacity:1;transform:none;transition-delay:var(--d,.2s)}
.c-river-g span{display:block;font-weight:600;color:var(--ink);white-space:nowrap}
.c-river-g b{display:block;font-size:23px;line-height:26px;font-weight:600;letter-spacing:0;font-kerning:none;color:#FFD79A;font-variant-numeric:tabular-nums lining-nums;white-space:nowrap}
.c-river-g i{display:block;font-style:normal;white-space:nowrap}
.c-river.ph .c-river-g{display:flex;align-items:baseline;gap:8px;text-align:left;border-top:1px solid var(--hair);padding-top:7px}
.c-river.ph .c-river-g span{margin-right:auto;font-size:14px}.c-river.ph .c-river-g b{font-size:17px;line-height:20px}
.c-river-gn{position:absolute;margin:0;text-align:center;font:500 12.5px/17px var(--sans,Inter,system-ui,sans-serif);color:var(--soft);opacity:0;transition:opacity .4s ease .35s}
.c-river-glade.in .c-river-gn{opacity:1}
.c-river-d{position:absolute;padding:0;border:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.c-river-d:focus{outline:none}.c-river-d:focus-visible{outline:2px solid var(--ring);outline-offset:3px}
.c-river-chip{position:absolute;left:0;top:0;max-width:440px;padding:4px 12px;border-radius:10px;background:#F4EADB;color:#1C1206;font:600 13px/18px var(--sans,Inter,system-ui,sans-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;opacity:0;transition:opacity .14s ease}
.c-river-chip.on{opacity:1}
.c-river.still *{transition:none!important}
`;
const HQ = (() => { try { return /(?:^|[?&])living=hq(?:&|$)/.test(location.search) || localStorage.getItem("pmo-living-hq") === "1"; } catch { return false; } })();      // test captures only: full quality
// ---------- geometry ----------
function tangentNormals(p, side) {
  const n = p.length, N = new Array(n);
  for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let x = b[0] - a[0], y = b[1] - a[1]; const l = Math.hypot(x, y) || 1; N[i] = [-y / l * side, x / l * side]; }
  return N;
}
const offsetPath = (p, o, side) => { const N = tangentNormals(p, side); return p.map((q, i) => [q[0] + N[i][0] * o, q[1] + N[i][1] * o]); };
function resample(p, step) {
  const out = [p[0]]; let need = step;
  for (let i = 1; i < p.length; i++) { let a = p[i - 1], b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d >= need && d > 0) { const t = need / d; a = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; out.push(a); d -= need; need = step; } need -= d; }
  return out;
}
function bezier(a, da, b, db, h1, h2) {
  const c1 = [a[0] + da[0] * h1, a[1] + da[1] * h1], c2 = [b[0] - db[0] * h2, b[1] - db[1] * h2], o = [];
  for (let i = 1; i <= 40; i++) { const t = i / 40, u = 1 - t; o.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k])); }
  return o;
}
function pool(cx, cy, aspect, area, seed, n = 2.3, neck = null) {           // a drop's outline, a little fuller below, scaled to exactly `area`
  const p = [], r = rng(seed), f1 = r() * TAU, f2 = r() * TAU, f3 = r() * TAU;
  for (let i = 0; i < 160; i++) { const t = i / 160 * TAU, c = Math.cos(t), s = Math.sin(t); const w = (1 + .018 * Math.sin(2 * t + f3) + .016 * Math.sin(3 * t + f1) + .006 * Math.sin(5 * t + f2) + .045 * s * Math.abs(c)) / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n); let x = c * w; const y = s * w; if (neck != null && y < .15) { const u = clamp((.15 - y) / 1.15); x = lerp(x, neck, .66 * Math.pow(u, 2.5)); } p.push([x * aspect, y]); }      // where a ribbon hangs into it, a drop narrows towards the ribbon
  let A = 0; for (let i = 0; i < 160; i++) { const a = p[i], b = p[(i + 1) % 160]; A += a[0] * b[1] - b[0] * a[1]; }
  const k = Math.sqrt(area / Math.abs(A / 2)); return p.map(q => [cx + q[0] * k, cy + q[1] * k]);
}
const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
// ---------- layout: everything on the page is worked out from the amounts ----------
const F = v => (Math.round((+v || 0) * 10 + 1e-6) / 10).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
const pct = (a, b, d = 0) => { if (!(b > 0)) return "0%"; const v = a / b * 100; return (v > 0 && v < 1 && !d ? "under 1" : v.toFixed(d)) + "%"; };
const num = v => Math.round(+v || 0).toLocaleString("en-US"), many = (n, w = "project") => `${num(n)} ${w}${Math.round(n) === 1 ? "" : "s"}`;
// the amounts the picture is drawn from; whatever a day's data looks like, the parts add up and nothing is negative
function amounts(D) {
  const n = k => Math.max(0, +D[k] || 0), released = n("released"), paid = n("paid"), early = Math.min(n("releasedEarly"), released), approved = n("approved"), df = n("df"), su = n("su");
  const relA = released - early, unpaid = Math.min(released, n("unpaid")), paidIn = released - unpaid, over = Math.max(0, early - unpaid);
  return { su, df, approved, released, paid, early, relA, unpaid, anr: Math.max(0, approved - relA), paidIn, remaining: n("remaining"), suCut: Math.max(0, su - df), nonB: Math.min(n("nonBudgeted"), approved), carry: n("carry"),
    earlyPaid: over, earlyUnpaid: early - over, paidA: Math.max(0, paidIn - over), unpaidA: Math.max(0, unpaid - early), top: Math.max(su, df, approved, released, 1) };
}

function base(W, phone, T, S, V, wave) {                          // the line of the first bank (a slow meander) and everything measured from it
  const G = { W, phone, side: phone ? -1 : 1, S, V, pools: {}, routes: [], labels: [], tags: [], spans: {}, lamps: [], note: null }, Lm = phone ? 1500 : W;
  const bank = t => phone ? [T + wave * Math.sin(t / 900 * TAU * 1.3 + .6), t] : [t, T + 9 * Math.sin(t / Lm * TAU * 1.25 + 3.3) + 4 * Math.sin(t / Lm * TAU * 2.6 + 1.2) + t / Lm * 12 + 20 * smooth(.7, 1, t / Lm)];
  const line = []; for (let t = -40; t <= Lm + 40; t += 4) line.push(bank(t));
  const Nl = tangentNormals(line, G.side), idx = t => clamp(Math.round((t + 40) / 4), 0, line.length - 1);
  G.at = (t, o) => { const u = clamp((t + 40) / 4, 0, line.length - 1.001), i = u | 0, f = u - i, a = line[i], b = line[i + 1], m = Nl[i], n = Nl[i + 1]; return [lerp(a[0], b[0], f) + lerp(m[0], n[0], f) * o, lerp(a[1], b[1], f) + lerp(m[1], n[1], f) * o]; };
  G.dir = t => { const i = clamp(idx(t), 1, line.length - 2), a = line[i - 1], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  G.run = (t0, t1, o) => { const p = []; for (let t = t0; t < t1 - 2; t += 4) p.push(G.at(t, o)); p.push(G.at(t1, o)); return p; };
  G.peel = (t0, off, end, de, h1, h2) => G.run(-40, t0, off).concat(bezier(G.at(t0, off), G.dir(t0), end, de, h1, h2));
  G.add = (k, amt, pts, o = {}) => { if (!(amt > 0)) return null; const p = resample(pts, 4); const r = { k, w: amt * S, amt, p, N: tangentNormals(p, G.side), ...o }; G.routes.push(r); return r; };
  G.pool = (k, amt, x, y, w, h, seed, n, neck) => { if (!(amt > 0)) return null; let p = pool(0, 0, w / h, amt * G.K, seed, n || (phone ? 2.7 : 2.38), neck); const b = bbox(p), dx = x + w / 2 - (b[0] + b[2]) / 2, dy = y + h / 2 - (b[1] + b[3]) / 2; p = p.map(q => [q[0] + dx, q[1] + dy]); return G.pools[k] = { k, amt, p, c: [x + w / 2, y + h / 2], b: bbox(p) }; };
  G.label = (k, x, y, w, h, o) => { const l = { k, x, y, w, h, ...o }; G.labels.push(l); return l; };
  const seg = (q, a, b) => { const e = phone ? 22 : 38; return G.run(q[0] - e, q[1] + e, a * S).concat(G.run(q[0] - e, q[1] + e, b * S).reverse()); };
  G.finish = () => {
    const Q = G.Q, a0 = G.up ? V.anr : 0; G.relEnd = a0 + V.relA + V.early; G.paidLane = [a0 * S, (a0 + V.paidIn) * S];
    G.spans = { su: seg(Q.su, 0, V.su), df: seg(Q.df, 0, V.df), approved: seg(Q.ap, 0, V.approved), budgeted: seg(Q.ap, 0, V.approved - V.nonB), released: seg(Q.re, a0, G.relEnd), paid: phone ? null : seg(Q.pa, a0, a0 + V.paidIn) };
    G.nonBw = V.nonB * S; G.nonB = V.nonB > 0 ? G.run(Q.ap[0] - (phone ? 26 : 40), Q.ap[1] + (phone ? 4 : 10), (V.approved - V.nonB / 2) * S) : null;
    return G;
  };
  return G;
}
const largest = (f, goal, top) => { let k = top; while (k > top * .02 && f(k) > goal) k *= .985; return k; };   // the biggest scale that still fits (sizes jump when a figure moves out of its pool, so step down, never bisect)
const FILL = .812, HUNG = .805;                                               // share of its box an outline covers, near enough for the first guess of a box
// the three pools that hold waiting money can be opened into the projects lying in them: [stages apart, amount of a row]
const isOk = p => p[1] === "A" || p[1] === "C";
const PARTS = {
  remaining: { amt: p => isOk(p) ? 0 : p[3], group: p => ({ N: 0, I: 1, D: 2, E: 3, M: 4 }[p[1]] ?? 5), names: ["PDD not submitted", "PDD submitted", "DF review", "ED review", "MT review", "Other stages"] },
  unpaid: { amt: p => p[5] - p[6], group: p => p[6] > 1e-6 ? 1 : 0, names: ["Nothing paid yet", "Part paid"] },
  approvedNotReleased: { amt: p => isOk(p) ? p[4] - p[5] : 0, group: p => p[5] > 1e-6 ? 1 : 0, names: ["Nothing released yet", "Part released"] }
};
const rowsOf = (D, k) => PARTS[k] ? (D.P || []).map(p => ({ p, a: PARTS[k].amt(p) || 0 })).filter(r => r.a > 1e-6) : [];
const OPENS = (D, k) => rowsOf(D, k).length > 0;
const paidOn = D => (D.P || []).filter(p => p[6] > 1e-6).length;
const RATES = V => [["df", `${pct(V.df, V.su)} of SU`], ["approved", `${pct(V.approved, V.df)} of DF`], ["released", V.early > .05 ? "" : `${pct(V.relA, V.approved)} of approved`], ["paid", `${pct(V.paid, V.released)} of released`]];
const WORDS = (D, V, phone) => {
  const ph = t => phone ? [t] : [];
  return {
    su: ["SU requested", F(V.su), [many(D.suProposals, "proposal")]],
    df: ["DF recommended", F(V.df), [many(D.dfN), ...ph(`${pct(V.df, V.su)} of SU`)]],
    approved: ["Approved", F(V.approved), [`${num(D.approvedN)} of ${phone ? num(D.projects) : many(D.projects)}`, ...ph(`${pct(V.approved, V.df)} of DF`)]],
    released: ["Released", F(V.released), V.early > .05 ? phone ? [many(D.releasedN), `${F(V.relA)} is ${pct(V.relA, V.approved)}`, "of approved"] : [`${F(V.relA)} is ${pct(V.relA, V.approved)} of approved`] : [many(D.releasedN), ...ph(`${pct(V.relA, V.approved)} of approved`)]],      // with budget released early, the share is of the part on approved projects: that part is named, so the sum checks out by eye
    paid: ["Payments made", F(V.paid), [...(paidOn(D) ? [`on ${many(paidOn(D))}`] : []), ...ph(`${pct(V.paid, V.released)} of released`)]],
    suCut: ["Not recommended by DF", F(V.suCut), [phone ? "of SU request" : "of the SU request"]],
    remaining: ["Remaining CAPEX", F(V.remaining), [`${pct(V.remaining, V.df, 1)} of DF not approved`]],
    approvedNotReleased: ["Approved, not yet released", F(V.anr), []],
    unpaid: ["Released, not yet paid", F(V.unpaid), [`${pct(V.unpaid, V.released)} of released`]],
    carry: ["Carry forward", F(V.carry), phone ? [`${many(D.carryN)}, prior FY`] : [many(D.carryN), "from prior FY"]]
  };
};
function wide(W, D, tw) {
  const V = amounts(D), tight = clamp((W - 1040) / (1600 - 1040)), S = lerp(122, 150, tight) / V.top, g = 24;
  const G = base(W, false, 92, S, V), H = G.H = Math.round(Math.max(lerp(474, 508, tight), lerp(496, 474, clamp((W - 1080) / 60)))), sill = G.sill = H - 50, txt = WORDS(D, V, false), pf = Math.round(lerp(22, 32, tight)), { at } = G, yB = sill - 10;
  const size = (k, fs) => { const [n, f, s] = txt[k], nm = n.split("<br>"); return { w: Math.max(...nm.map(t => tw(t, 13, 600)), tw(f, fs, 650) * .96, ...s.map(t => tw(t.replace(/<[^>]+>/g, ""), 13, 500) + (t[0] === "<" ? 14 : 0))) + 4, h: 17 * nm.length + fs * 1.12 + 17.2 * s.length + (s.some(t => t[0] === "<") ? 9 : 0) }; };
  txt.approvedNotReleased[0] = "Approved,<br>not yet released"; txt.suCut[0] = "Not recommended<br>by DF"; const slim = W < 1240; txt.remaining[2] = [`${pct(V.remaining, V.df, 1)} of DF`];
  for (const k in PARTS) if (OPENS(D, k)) txt[k][2].push(`<em>See ${many(rowsOf(D, k).length)}</em>`);
  // ----- pools: everything that stays behind hangs below the current. One area scale K for all, as large as the width allows.
  const list = [["suCut", V.suCut, V.df, V.suCut, 0], ["remaining", V.remaining, V.approved, V.remaining, lerp(34, 90, tight)], ["approvedNotReleased", V.anr, V.relA, V.anr, lerp(44, 80, tight)], ["unpaid", V.unpaid, V.paidIn, V.unpaid, lerp(34, 80, tight)], ["carry", V.carry, V.paidIn, 0, lerp(46, 90, tight)]]
    .filter(c => c[1] > .05 || (c[0] !== "suCut" && c[0] !== "approvedNotReleased"));
  const pair = [["budgeted", "Budgeted", D.budgeted, D.budgetedN, "teal"], ["nonBudgeted", "Non-budgeted", V.nonB, D.nonBudgetedN, "nb"]], NOTE = slim ? "Earlier years,<br>kept apart" : "Earlier years, kept apart", noteH = slim ? 17 : 0;
  const pw = Math.ceil(Math.max(...pair.map(([, n, v]) => tw(n, 13, 600) + 16 + tw(F(v), 17, 650) + 12), ...pair.map(p => tw(many(p[3]), 13, 500) + 16)));
  const eL = many(D.releasedEarlyN) + " not yet approved", eW = V.early > 0 ? Math.ceil(Math.max(tw(F(V.early), 17, 650) + 12 + tw("Released early", 13, 600), tw(eL, 13, 500))) + 18 : 0;
  const ROOM = { approvedNotReleased: pw + (slim ? 34 : 46), unpaid: eW ? eW + (slim ? 32 : 38) : 0 }, EX = { suCut: .62, remaining: .56, approvedNotReleased: .52, unpaid: .54 };
  const cols = list.map(([k, amt, after, r, gap], i) => ({ k, amt, after, r: r * S, gap: i ? gap : k === "suCut" ? 0 : .19 * W, t: size(k, pf) })); for (const c of cols) if (c.k === "carry") c.t.w = Math.max(c.t.w, ...NOTE.split("<br>").map(s => tw(s, 12.5, 500) + 14));
  const place = K => {
    let x = g - 6, last = null;
    for (const c of cols) {
      x += c.gap; const A = c.amt * K, bot = c.k === "carry" ? yB - 6 : yB, top = c.k === "carry" ? at(x + 90, V.paidIn * S)[1] + 84 + noteH : c.k === "suCut" ? Math.max(at(x + 90, V.su * S)[1] + 22, at(x + 90, c.after * S)[1] + c.r * .5 + 42) : at(x + 90, c.after * S)[1] + Math.max(lerp(62, 74, tight), c.r * .5 + 46), hm = Math.min(bot - top, 226);
      const fl = c.k === "carry" ? FILL : HUNG, fit = m => { const h = Math.max(2, Math.min(m, Math.sqrt(A / fl / 1.02))); return [A / fl / h, h]; }; let [w, h] = fit(hm); const nw = c.t.w / (c.k === "approvedNotReleased" ? slim ? .90 : .86 : slim ? .86 : .84);
      if (w < nw && A / fl / nw >= c.t.h + 22) { w = nw; h = A / fl / w; } c.inside = h >= c.t.h + (c.k === "carry" ? 24 : slim ? 20 : 30) && w >= nw - .5;
      if (!c.inside) [w, h] = fit(Math.max(24, Math.min(hm - c.t.h - 14, Math.sqrt(A / fl / .98)))); if (!A) w = h = 0;
      const col = c.inside && c.k !== "carry" ? w : Math.max(w, c.t.w + 6), exAt = (c, X) => X + (c.col - c.w) / 2 + c.w * EX[c.k]; Object.assign(c, { w, h, bot, col });
      if (last && ROOM[c.k] && w) x = Math.max(x, x + exAt(last, last.x) + last.r / 2 + c.r * .95 + ROOM[c.k] + (c.k === "approvedNotReleased" && !c.inside ? Math.max(0, w * .42 - c.r * .8) : 0) - exAt(c, x)); c.x = x; last = w && c.k !== "carry" ? c : last; x += col;
    }
    return x + g + 22;
  };
  const K = G.K = largest(place, W, lerp(122, 150, tight)), slack = W - place(K);
  if (slack > 1) { const n = cols.length - 1; cols.forEach((c, i) => { if (i) c.gap += slack / n; }); place(K); }
  const col = k => cols.find(c => c.k === k);
  { const c = col("remaining"); if (slim && c && !c.inside) { const was = [txt.remaining[0], txt.remaining[2]]; txt.remaining[0] = "Remaining CAPEX"; txt.remaining[2] = [`${pct(V.remaining, V.df, 1)} of DF not approved`, ...was[1].slice(1)]; const u = size("remaining", pf); if (u.w <= c.col) { c.t = u; } else [txt.remaining[0], txt.remaining[2]] = was; } }      // room for the whole sentence once the figure stands below its pool
  for (const c of cols) { c.px = c.x + (c.col - c.w) / 2; c.py = c.inside ? c.bot - c.h : c.bot - c.t.h - 10 - c.h; }
  // ----- where each part leaves the current
  const leave = (k, share, min) => { const c = col(k); if (!c || !c.w) return null; c.ex = c.px + c.w * share; return Math.max(min, c.ex - 50 - c.r); };
  const b1 = leave("suCut", .62, 110) ?? .17 * W, b2 = leave("remaining", .56, b1 + 160) ?? lerp(b1, W, .3), b4 = leave("unpaid", .54, b2 + 330) ?? .74 * W, b3 = leave("approvedNotReleased", .52, b2 + 170) ?? lerp(b2, b4, .56);
  // ----- figures on the upper bank, each over its own stretch; how much of the stage before goes on stands beside the figure
  const rate = { ...Object.fromEntries(RATES(V)), ...(V.early > .05 ? { released: many(D.releasedN) } : {}) }, has = { df: V.su > 0, approved: V.df > 0, released: V.approved > 0, paid: V.released > 0 };
  let fs = Math.round(lerp(28, 38, tight)), row, beside = true; const start = (a, b) => a + Math.min(.098 * W, .5 * (b - a)), xs = { su: g, df: start(b1, b2), approved: start(b2, b3), released: b3 + lerp(30, 50, tight), paid: Math.max(lerp(b4, W, .34), b4 + 40) };
  const w1 = k => { const [n, f, s] = txt[k], r = has[k] ? rate[k] : ""; return Math.ceil(Math.max(tw(n, 13, 600), tw(f, fs, 650) * .96 + (r && beside ? tw(r, 12.5, 500) + 9 : 0), tw(s.join(", ") + (r && !beside ? `, ${r}` : ""), 13, 500)) + 5); };
  for (;; fs--) {
    row = Object.keys(xs).map(k => ({ k, x: xs[k], w: w1(k) }));
    const gap = lerp(15, 24, tight); row.forEach((r, i) => { if (i) r.x = Math.max(r.x, row[i - 1].x + row[i - 1].w + gap); }); let lim = W - g; for (let i = row.length - 1; i >= 0; i--) { row[i].x = Math.min(row[i].x, lim - row[i].w); lim = row[i].x - gap; }
    if (row[0].x >= g - 1 || fs <= 22) break; if (fs <= 25 && beside) beside = false;
  }
  const join = V.early > 0 ? clamp(lerp(b3, b4, .42), b3 + 40 + V.anr * S, b4 - 46) : lerp(b3, b4, .5);
  const Q = G.Q = { su: [-40, b1], df: [start(b1, b2), b2], ap: [start(b2, b3), b3], re: [start(b3, b4), b4], pa: [lerp(b4, W, .34), W + 40], cut: b1, rem: b2, anr: b3, unp: b4, join };
  for (const r of row) { const [n, f, s] = txt[r.k]; G.label(r.k, Math.round(r.x), 4, Math.ceil(r.w) + 2, 78, { n, f, s: s.join(", ") + (!beside && has[r.k] ? `, ${rate[r.k]}` : ""), rate: beside && has[r.k] ? rate[r.k] : "", fs, tone: 1 }); }
  // ----- the pools and the ribbons that fill them
  const seeds = { suCut: 5, remaining: 11, approvedNotReleased: 3, unpaid: 21, carry: 8 };
  for (const c of cols) G.pool(c.k, c.amt, c.px, c.py, c.w, c.h, seeds[c.k], c.inside && c.k !== "carry" && c.k !== "suCut" ? (c.k === "remaining" ? 2.8 : 3.1) : 0, c.k === "carry" || !c.w ? null : clamp((c.ex - c.px) / c.w * 2 - 1, -.5, .5));
  const fall = (k, off, t) => { const c = col(k), p = G.pools[k]; if (!p) return null; const a = at(t, off), ey = p.b[1] + Math.min(70, c.h * .42), d = ey - a[1], rx = c.ex - t; return G.peel(t, off, [c.ex, ey], [0, 1], Math.min(.86 * rx, .7 * d), .62 * d); };
  const lane = (from, amt) => (from + amt / 2) * S;
  if (V.suCut > .05) G.add("suCut", V.suCut, fall("suCut", lane(V.df, V.suCut), b1), { split: b1 });
  if (V.remaining > 0) G.add("remaining", V.remaining, fall("remaining", lane(V.approved, V.remaining), b2), { split: b2 });
  if (V.anr > .05) G.add("approvedNotReleased", V.anr, fall("approvedNotReleased", lane(V.relA, V.anr), b3), { split: b3 });
  const un = V.unpaid > 0 ? fall("unpaid", lane(V.paidIn, V.unpaid), b4) : null;
  if (V.unpaidA > 0) G.add("unpaid", V.unpaidA, offsetPath(un, -V.earlyUnpaid / 2 * S, 1), { split: b4 });
  if (V.paidA > 0) G.add("paid", V.paidA, G.run(-40, W + 40, lane(0, V.paidA)));
  let early = null;
  if (V.early > 0) {                                             // released ahead of approval: a thread that leaves the not approved fall, runs past the approved stretch along the glass below it, behind the next fall, and joins the release from below
    const w = V.early * S, off = V.approved * S + 15 + w / 2, rem = G.routes.find(r => r.k === "remaining"), o = lane(V.relA, V.early), j = at(join, o), end = Math.max(b3 + 6, Q.ap[0] + 20);
    const i = rem ? rem.p.findIndex(q => q[0] > b2 && q[1] > at(q[0], off)[1] + Math.min(26, rem.w * .5 + 8)) : -1, s = i > 0 ? rem.p[i] : [b2, at(b2, off)[1] + 30], u = i > 0 ? rem.p[Math.min(rem.p.length - 1, i + 2)] : [s[0] + 1, s[1]], l = Math.hypot(u[0] - s[0], u[1] - s[1]) || 1, tA = Math.min(s[0] + (rem ? rem.w / 2 : 0) + 64, end - 20), A = at(tA, off), m = at(end, off);
    let lead = [s].concat(bezier(s, [(u[0] - s[0]) / l * .4 + .6, (u[1] - s[1]) / l * .3], A, G.dir(tA), 26, 40)).concat(G.run(tA + 4, end, off), bezier(m, G.dir(end), j, G.dir(join), (join - end) * .5, (join - end) * .5), G.run(join + 4, join + 26, o)); early = lead = resample(lead, 4);
    const hid = q => V.anr > .05 && G.routes.some(r => r.k === "approvedNotReleased" && r.p.some(p => p[0] > b3 - 8 && Math.hypot(p[0] - q[0], p[1] - q[1]) < r.w / 2 + 7)), k0 = lead.findIndex(hid); let k1 = k0; if (k0 > 0) while (k1 < lead.length - 2 && hid(lead[k1])) k1++;
    const x = { inPool: 1, x0: s[0] }; if (k0 > 8) { G.add("releasedEarly", V.early, lead.slice(0, k0), x); if (k1 < lead.length - 6) G.add("releasedEarly", V.early, lead.slice(k1), x); } else G.add("releasedEarly", V.early, lead, x);
    if (V.earlyUnpaid > 0) G.add("unpaid", V.earlyUnpaid, offsetPath(un, V.unpaidA / 2 * S, 1).filter((q, i, L) => q[0] > join || i > L.length - 38), { split: b4 });
    if (V.earlyPaid > 0) G.add("paid", V.earlyPaid, G.run(join, W + 40, lane(V.paidA, V.earlyPaid)));
  }
  G.finish();
  // ----- figures in or under the pools
  for (const c of cols) { const [n, f, s] = txt[c.k], w = c.inside ? c.w * .86 : c.col, h = c.t.h; G.label(c.k, c.inside ? c.px + (c.w - w) / 2 : c.x, c.inside ? c.py + c.h / 2 - h / 2 + (c.k === "carry" ? Math.min(8, (c.h - h) / 2 - 12) : Math.min(.085 * c.h + 8, (c.h - h) / 2 - (c.k === "suCut" ? 12 : 9))) : c.bot - h, w, h, { n, f, s: s.join("<br>"), fs: pf, mid: 1, wet: c.inside ? 1 : 0 }); }
  {const c = col("carry"), v = col("unpaid"), xl = (v.x + v.col + c.x) / 2; G.pane = [c.x - 22, Math.max(at(xl, 0)[1] + V.paidIn * S + 34, c.py - 46 - noteH), W - g, sill];
    G.note = [(G.pane[0] + 7 + G.pane[2]) / 2 - 80, G.pane[1] + 15, 160, NOTE]; }
  // ----- the two parts of the approved stretch, on the dry glass under it
  const dry = (x, y, w, h, m0 = 7) => { if (x < g || x + w > W - g || y + h > yB) return false; if (x + w > G.pane[0] - 8 && y + h > G.pane[1] - 6) return false; const in2 = (p, m) => p[0] > x - m && p[0] < x + w + m && p[1] > y - m && p[1] < y + h + m; return !G.routes.some(r => r.p.some(p => in2(p, r.w / 2 + m0))) && !Object.values(G.pools).some(q => q.p.some(p => in2(p, m0 + 4)) || (x > q.b[0] && x < q.b[2] && y > q.b[1] && y < q.b[3])) && !G.labels.some(l => x < l.x + l.w + 12 && x + w + 12 > l.x && y < l.y + l.h + 2 && y + h + 2 > l.y); };
  const under = at((Q.ap[0] + Q.ap[1]) / 2, V.approved * S)[1] + 14;
  const pws = Math.ceil(Math.max(...pair.map(([, n, v, c]) => Math.max(tw(n, 13, 600), tw(F(v), 17, 650), tw(many(c), 13, 500)) + 18)));
  const put = (i, x, y, w, h, st) => { const [k, n, v, c, dot] = pair[i]; G.label(k, x, y, w, h, { row: st ? 0 : 1, stack: st ? 1 : 0, fs: 17, n, f: F(v), s: many(c), dot }); };
  const seek = (w, h, m, x0, x1, y0) => { let best = null; for (let y = y0; y < yB - h; y += 4) for (let x = Math.max(g, x0); x < x1; x += 5) { const c = Math.abs(x - Q.ap[0] - 26) * .6 + (y - y0) * 1.3; if ((!best || c < best[2]) && dry(x, y, w, h, m)) best = [x, y, c]; } return best; };
  if (early) {                                                    // named right where it joins
    const w = eW, y0 = at(join, V.released * S)[1] + 10; let best = null;
    for (const [m, x1] of [[12, b4 - 10], [8, b4 - 10], [4, b4 - 10], [12, W * .93 - w], [4, W * .93 - w]]) { for (let y = y0; y < yB - 42; y += 3) for (let x = Math.max(g, b3 - 40); x < x1; x += 5) { const c = Math.abs(x + w * .5 - join - 24) * .5 + (y - y0) * 1.2; if ((!best || c < best[2]) && dry(x, y, w, 42, m)) best = [x, y, c]; } if (best) break; }
    if (!best) best = [join, y0]; G.label("releasedEarly", best[0], best[1], w, 42, { row: 1, fs: 17, n: "Released early", f: F(V.early), s: eL, dot: "cyan" });
  }
  const lo = b2 - 20, hi = Math.max(b3 + 60, b4 - 40), under2 = under + (early ? 14 + V.early * S : 0); let b = seek(pw, 92, 12, lo, b3 + 30, under2) || seek(pw, 92, 7, lo, b3 + 30, under2), rowH = 48; if (!b && (b = seek(pw, 86, 4, lo, b3 + 30, under2))) rowH = 43; if (!b) b = seek(pw, 92, 12, lo, hi, under2);
  if (b) { put(0, b[0], b[1], pw, 42, 0); put(1, b[0], b[1] + rowH, pw, 42, 0); }
  else if ((b = seek(pws, 122, 5, lo, b3 + 30, under2))) { put(0, b[0], b[1], pws, 58, 1); put(1, b[0], b[1] + 63, pws, 58, 1); }
  else if ((b = seek(pws, 58, 10, lo, hi, under2) || seek(pws, 58, 6, lo, hi, under2) || seek(pws, 58, 2, lo, hi, under2))) { put(0, b[0], b[1], pws, 58, 1); const c = seek(pws, 58, 10, b[0] + pws + 10, hi + 60, b[1]) || seek(pws, 58, 8, lo, W * .9, under2) || seek(pws, 58, 2, lo, W * .9, under2); put(1, c ? c[0] : b[0], c ? c[1] : b[1] + 66, pws, 58, 1); }
  else { b = seek(pws, 126, 5, lo, W * .9, under2) || [Q.ap[0] + 26, under2]; put(0, b[0], b[1], pws, 58, 1); put(1, b[0], b[1] + 66, pws, 58, 1); }
  // ----- a count, not an amount: one bead on the sill per project
  const lw = Math.max(tw("PCDs received", 13, 600), tw(`${num(D.pcd)} of ${many(D.projects)}`, 13, 500) + 12) + 4;
  const n = Math.max(1, Math.round(D.projects)), x0 = g + lw + 24, keyW = tw(KEY, 13, 500) + 6, x1 = W - g - keyW - 36, pitch = Math.min(15, (x1 - x0) / Math.max(1, n - 1)), y0 = H - 24; G.pitch = pitch;
  G.lamps = Array.from({ length: n }, (_, i) => [x0 + i * pitch, y0]);
  G.label("pcd", g, H - 46, lw, 44, { row: 1, n: "PCDs received", f: "", s: `<b style='display:inline;font-size:17px'>${num(D.pcd)}</b> of ${many(D.projects)}` });
  G.pcdBox = [g, H - 46, x0 + (n - 1) * pitch - g + 12, 44];
  G.rule = [W - g - keyW, y0 - 9, keyW];
  return G;
}
const KEY = "Width of the current and area of a pool show the amount";
// one amount drawn both ways: a current that wide running into a pool that large, on the dry land nearest the first pool
function scaleKeyTall(G, tw, near, free, y0 = 100) {
  let best = null; const { K, S } = G;
  for (const amt of [100, 50, 25, 10, 5]) {
    const r = Math.sqrt(amt * K / Math.PI), th = amt * S; if (r > 21 || r < 6) continue; const inside = r > 27, len = 26, cap = tw("to scale", 12.5, 500) + 4;
    const w = len + 2 * r + (inside ? 0 : cap + 6), h = Math.max(2 * r, 20);
    for (let y = y0; y < G.H - 60 - h; y += 4) for (let x = y0 < 99 ? 8 : 14; x < G.W - w - 14; x += 6) { const c = Math.hypot(x + w / 2 - near[0], (y + h / 2 - near[1]) * 1.2); if ((!best || c < best.c) && c < (y0 < 99 ? 90 : G.W * .3) && free(x, y, w, h, 7)) best = { x, y, w, h, c, r, th, amt, len, inside, cap }; }
    if (best) break;
  }
  if (best) { best.x += best.len; G.key = best; }
}

function tall(W, D, tw) {
  const V = amounts(D), e = clamp((W - 358) / 440), nar = clamp((358 - W) / 38), S = Math.min(lerp(118 - 10 * nar, 214, e) / V.top, W * .245 / Math.max(1, V.df, V.approved, V.released)), Lx = Math.round(lerp(12 - 4 * nar, 24, e)), txt = WORDS(D, V, true);
  const fs = lerp(20.5, 28, e), pf = Math.round(lerp(22, 30, e)), left = ["su", "df", "approved", "released", "paid"], Lw = Math.ceil(Math.max(...left.map(k => Math.max(tw(txt[k][1], fs, 650) * .97, ...txt[k][2].map(t => tw(t, 12.5, 500)))), tw("Payments made", 13, 600)) + 3 + lerp(0, 34, e)), T = Lx + Lw + lerp(11 - 4 * nar, 24, e);
  const G = base(W, true, T, S, V, lerp(6, 9, e)), { at } = G, R = W - lerp(10 - 4 * nar, 22, e), edge = (t, a) => at(t, a * S)[0], n = Math.max(1, Math.round(D.projects)), rows = Math.ceil(n / Math.floor((W - 24) / 7.2));
  const size = (k, f, alt, av = 0) => { const [a, b, s0] = txt[k], s = alt || s0, two = k === "suCut" && av < 240; const nm = two ? slim3 ? ["Not", "recommended", "by DF"] : ["Not recommended", "by DF"] : null; return { w: Math.max(...(nm ? nm.map(t => tw(t, 12, 600) - 3) : [tw(a, 13, 600)]), tw(b, f, 650) * .97, ...s.map(t => tw(t, 12, 500))) + 4, h: (nm ? 17 * nm.length : 17) + f * 1.12 + 16 * s.length, s, n: nm ? `<span style='display:block;font-size:12px;color:inherit;white-space:nowrap'>${nm.join("<br>")}</span>` : a }; };
  const lh = k => (tw(txt[k][0], 13, 600) > Lw ? 34 : 17) + fs * 1.12 + 17.2 * txt[k][2].length;
  const cx0 = lerp(158 - 14 * nar, .40 * W, e), ew = V.early * S / 2, pp = V.paidIn * S;
  let B, slim3 = 0; const duo = W >= 560, earlyW = tw(`${many(D.releasedEarlyN)} not approved`, 13, 500) + 2;
  const lay = K => {
    const b = B = {}, box = (k, amt, top, after, right, pf0) => {                      // a pool as wide as the bank allows, its figure inside or just below
      const x0 = Math.max(edge(top, after), edge(top + 60, after)) + lerp(18 - 5 * nar, 34, e), av = right - x0, A = amt * K; let t = size(k, pf0, null, av); const w = Math.max(6, Math.min(av, Math.sqrt(A / FILL * 2.5))), h = A / FILL / w, fits = () => A > 0 && h >= t.h + 15 && w * (h > t.h * 1.5 ? .95 : .885) >= t.w; let inside = fits(); if (!inside && k === "remaining") { const u = t; t = size(k, pf0, [`${pct(V.remaining, V.df, 1)} of DF`, "not approved"]); inside = fits(); if (!inside && u.w <= av) t = u; }
      if (!inside && k !== "suCut" && tw(txt[k][0], 13, 600) > av) t = { ...t, h: t.h + 17 };
      const px = inside ? x0 + (av - w) * lerp(.7, .3, e) : x0 + Math.max(0, (Math.min(av, t.w) - w) / 2 + (av - Math.min(av, t.w)) * .3 * e), end = inside ? top + h : top + (A > 0 ? h + 6 : 0) + t.h; return { k, amt, x: A > 0 ? px : x0, y: top, w: A > 0 ? w : 0, h: A > 0 ? h : 0, inside, t, end, lx: inside ? px + w * .03 : x0 + (av - Math.min(av, Math.max(t.w, w))) * .3 * e, lw: inside ? w * .94 : Math.min(av, Math.max(t.w, w)), fs: pf0 };
    };
    b.cut = 9 + lh("su") + 14; let y = b.cut; if (V.suCut > .05) { b.suCut = box("suCut", V.suCut, b.cut + 44, V.df, Math.min(R + 4, W - 4), pf); if (!b.suCut.inside) { slim3 = 1; const c = box("suCut", V.suCut, b.cut + 44, V.df, Math.min(R + 4, W - 4), pf); slim3 = 0; if (c.inside || b.suCut.t.w > b.suCut.lw + .5) b.suCut = c; } y = b.suCut.end; } else b.cut += 10;
    b.df0 = b.cut + 58; b.ldf = b.df0 + 14; b.rem = Math.max(b.ldf + lh("df") + 2, y + (b.suCut && !b.suCut.inside ? 40 : 20) - lerp(66, 40, e) - (b.suCut && b.suCut.inside ? 0 : 22 * (1 - e))); b.remaining = box("remaining", V.remaining, b.rem + 66, V.approved, V.early > 0 ? R - 4 - Math.max(0, ew * 2 - 5) : R, pf); y = b.remaining.end;
    b.ap0 = b.rem + 70; b.lap = b.ap0 + 10; b.lb = Math.max(y + 4, b.lap - 6); b.slim = R - Math.max(edge(b.lb, V.approved), edge(b.lb + 60, V.approved)) - lerp(20, 34, e) - (V.early > 0 ? 6 : 0) < 124; b.ln = duo ? b.lb : b.lb + (b.slim ? 58 : 44); y = b.ln + (b.slim ? 56 : 42);
    // approved, not yet released: on the left bank while it is small, else on the right
    const A = V.anr * K, lwid = Lw - 8; b.up = A < lwid * 128 * FILL; const rib = V.anr * S; const tL = b.lap + lh("approved") + 10; let relMin;
    if (V.anr <= .05) { b.anr = Math.max(tL - 6, y - 30); relMin = b.anr + 60; }
    else if (b.up) { const w = Math.min(lwid, Math.sqrt(A / FILL * 1.4), A / FILL / Math.max(1, rib * 1.25)), h = A / FILL / w; b.pl = { x: Lx + (lwid - w) * .4, y: tL, w, h }; b.anr = tL + h / 2 - 32; b.lanr = tL + h + 5; b.hanr = 23 + (tw("approved, not yet released", 13, 500) > Lw ? 34 : 17); relMin = b.lanr + b.hanr + 9; }
    else { b.anr = Math.max(tL - 20, y + 4 + V.anr * S * .34); b.approvedNotReleased = box("approvedNotReleased", V.anr, b.anr + 50 + V.anr * S * .24, V.relA, V.early > 0 ? R - 16 : R, pf); y = b.approvedNotReleased.end; relMin = b.anr + 86; }
    b.join = V.early > 0 ? Math.max(b.anr + 96, y + 30 + ew) : b.anr + 80; b.run = b.join - 27; b.re0 = b.anr + 90; b.lre = Math.max(relMin + 9, b.re0 + 8); b.le = b.run + 12 + ew; b.unp = Math.max(b.lre + lh("released") - 18, V.early > 0 ? b.le + (duo || earlyW <= R - (T + V.approved * S + 26) ? 42 : 58) : y + 6);
    b.unpaid = box("unpaid", V.unpaid, b.unp + 38, (b.up ? V.anr : 0) + V.paidIn, R, pf + 1); b.lpa = Math.max(b.unp + 50, b.lre + lh("released") + 14); b.exit = Math.max(b.lpa + lh("paid") + 14 + pp * .72, b.unp + 150);
    b.div = Math.max(b.unpaid.end + 10, pp > 30 ? b.exit + pp * .3 : 0); b.carry = box("carry", V.carry, b.div + 12, 0, R, pf); const cx = cx0; { const c = b.carry, A = V.carry * K, w = Math.min(R - cx, Math.sqrt(A / FILL * 2.6)); if (A > 0) { const h = A / FILL / w; c.inside = h >= c.t.h + 17 && w * .9 >= c.t.w; c.w = w; c.h = h; c.x = c.inside ? cx + (R - cx - w) * lerp(1, .3, e) : cx + Math.max(0, (Math.min(R - cx, c.t.w) - w) / 2); c.lx = c.inside ? c.x + w * .03 : cx; c.lw = c.inside ? w * .94 : R - cx; c.end = c.inside ? c.y + h : c.y + h + 6 + c.t.h; } else { c.lx = cx; c.lw = R - cx; c.end = c.y + c.t.h; } }
    b.pcd = Math.max(b.carry.end, b.exit + V.paidIn * S / 2 + 6) + 5; return b.pcd + 30 + rows * 8;
  };
  const top = lerp(43, 118, e); let a = 0; for (const goal of [790, 806, 830, 860, 900]) { a = largest(lay, goal, top); if (a > top * .72) break; } if (a <= top * .72) for (const goal of [860, 880, 900]) { a = largest(lay, goal, top); if (a > top * .42) break; } if (a <= top * .42) for (const goal of [846, 880, 915, 950, 1000, 1060, 1120]) { a = largest(lay, goal, top); if (a > top * .24) break; }      // unusual proportions may take a little more height
  G.K = a; G.H = Math.round(lay(a)); const b = B; G.up = b.up; const up = b.up, a0 = up ? V.anr : 0;
  const Q = G.Q = { su: [-40, b.cut - 4], df: [b.df0, b.rem], ap: [b.ap0, b.anr], re: [Math.min(b.re0 + 14, b.unp - 20), b.unp], pa: [b.unp + 60, G.H], cut: b.cut, rem: b.rem, anr: b.anr, unp: b.unp, join: b.join };
  const seeds = { suCut: 5, remaining: 11, approvedNotReleased: 3, unpaid: 21, carry: 8 }, list = ["suCut", "remaining", "approvedNotReleased", "unpaid", "carry"].map(k => b[k]).filter(Boolean);
  for (const c of list) G.pool(c.k, c.amt, c.x, c.y, c.w, c.h, seeds[c.k]); if (b.pl) G.pool("approvedNotReleased", V.anr, b.pl.x, b.pl.y, b.pl.w, b.pl.h, 3, 2.3);
  const rx = Math.max(edge(b.lb, V.approved), edge(b.ln + 40, V.approved)) + lerp(20, 34, e), rw = R - rx - (V.early > 0 ? 6 : 0), fz = rw < 152 ? 15 : 17, bx = tw("Budgeted", 13, 600) + tw(F(D.budgeted), 17, 650) + tw(many(D.budgetedN), 13, 500) + 52;
  const lane = (from, amt) => (from + amt / 2) * S, fall = (k, off, t, share = .55) => { const p = G.pools[k]; if (!p) return null; const q = p.b, s = at(t, off), w = q[2] - q[0], end = [q[0] + w * share, q[1] + Math.min(lerp(26, 50, e), (q[3] - q[1]) * .5)], dx = end[0] - s[0], d = end[1] - s[1]; return G.peel(t, off, end, dx > 60 ? [lerp(.62, .3, e), lerp(.78, .95, e)] : [.25, .97], Math.max(24, .5 * d, G.V[k === "approvedNotReleased" ? "anr" : k] * S * .6), Math.max(20, .42 * Math.hypot(dx, d) * .8)); };
  if (V.suCut > .05) G.add("suCut", V.suCut, fall("suCut", lane(V.df, V.suCut), b.cut, lerp(.5, .34, e)), { split: b.cut });
  if (V.remaining > 0) G.add("remaining", V.remaining, fall("remaining", lane(V.approved, V.remaining), b.rem, .36), { split: b.rem });
  if (V.anr > .05) { if (up) { const p = b.pl; G.add("approvedNotReleased", V.anr, G.peel(b.anr, lane(0, V.anr), [p.x + p.w * .7, p.y + p.h / 2], [-1, .1], 26, 26), { split: b.anr }); } else G.add("approvedNotReleased", V.anr, fall("approvedNotReleased", lane(V.relA, V.anr), b.anr, .4), { split: b.anr }); }
  const un = V.unpaid > 0 ? fall("unpaid", lane(a0 + V.paidIn, V.unpaid), b.unp, .36) : null, out = off => { const t = b.exit - 58, s = at(t, off); return G.run(-40, t, off).concat(bezier(s, G.dir(t), [-24, b.exit + off * .1], [-1, .1], 42, 70)); };
  if (V.unpaidA > 0) G.add("unpaid", V.unpaidA, offsetPath(un, -V.earlyUnpaid / 2 * S, G.side), { split: b.unp });
  if (V.early > 0) {
    const r = G.pools.remaining, o = lane(a0 + V.relA, V.early), j = at(Q.join, o), tail = V.earlyUnpaid > 0 ? offsetPath(un, V.unpaidA / 2 * S, G.side).filter(q => q[1] > Q.join) : null, nr = duo ? rx + bx + tw("Non-budgeted", 13, 600) + tw(F(V.nonB), 17, 650) + tw(many(D.nonBudgetedN), 13, 500) + 50 : 1e9, x = Math.min(W - Math.max(lerp(8 - 2 * nar, 16, e), ew + 3), nr), yL = b.run, bar = r && x > r.b[2] - 20;
    const e0 = r ? [bar ? r.b[2] - 24 : x - 8, bar ? lerp(r.b[1], r.b[3], .62) : r.b[3] - 14] : [x, b.lb - 20], m = [x, Math.min(Math.max((r ? r.b[3] : e0[1]) + 14, e0[1] + 30), yL - 40)], m2 = [x, yL - 30], c = [x - 32, yL], q = [j[0] + 40, yL];
    const lead = [e0].concat(bezier(e0, bar ? [.5, .85] : [.1, 1], m, [0, 1], 18, 22), bezier(m, [0, 1], m2, [0, 1], 4, 4), bezier(m2, [0, 1], c, [-1, 0], 18, 18), bezier(c, [-1, 0], q, [-1, 0], 20, 20), bezier(q, [-1, 0], j, [-.3, .95], 24, 14));
    G.add("releasedEarly", V.early, lead.concat(G.run(Q.join + 4, Q.join + 26, o)), { inPool: 1 }); if (V.earlyUnpaid > 0) G.add("unpaid", V.earlyUnpaid, tail, { split: b.unp }); if (V.earlyPaid > 0) { const p = out(lane(a0 + V.paidA, V.earlyPaid)); G.add("paid", V.earlyPaid, p.filter((q, i) => i > (Q.join + 40) / 4)); }
  }
  if (V.paidA > 0) G.add("paid", V.paidA, out(lane(a0, V.paidA)));
  G.finish();
  // figures on the left bank
  for (const [k, y] of [["su", 8], ["df", b.ldf], ["approved", b.lap], ["released", b.lre], ["paid", b.lpa]]) { const [n, f, s] = txt[k]; G.label(k, Lx, Math.round(y), Lw, lh(k), { n: k === "df" && tw(n, 13, 600) > Lw ? n : n, f, s: s.join("<br>"), fs, tone: 1, small: 1 }); }
  for (const c of list) { const [, f] = txt[c.k], s = c.t.s; G.label(c.k, c.lx, c.inside ? c.y + (c.h - c.t.h) / 2 + (c.k === "suCut" ? Math.min(12, (c.h - c.t.h) / 2 - 4) : 3.5) : c.end - c.t.h, c.lw, c.t.h, { n: c.t.n, f, s: s.join("<br>"), fs: c.fs, mid: 1, wet: c.inside ? 1 : 0 }); }
  if (b.pl) G.label("approvedNotReleased", Lx, b.lanr, Lw, b.hanr, { n: "", f: "", s: `<b style='font-size:17px'>${F(V.anr)}</b>approved, ${tw("approved, not yet released", 13, 500) > Lw ? "not<br>yet released" : "not yet released"}` });
  G.label("budgeted", rx, b.lb, duo ? bx - 16 : rw, b.slim ? 56 : 44, { row: b.slim ? 0 : 1, stack: b.slim ? 1 : 0, fs: fz, n: "Budgeted", f: F(D.budgeted), s: many(D.budgetedN) }); G.label("nonBudgeted", duo ? rx + bx : rx, b.ln, duo ? rw - bx : rw, b.slim ? 56 : 44, { row: b.slim ? 0 : 1, stack: b.slim ? 1 : 0, fs: fz, n: "Non-budgeted", f: F(V.nonB), s: many(D.nonBudgetedN) });
  if (V.early > 0) G.label("releasedEarly", rx + 2, b.le, R - rx - 2, 44, { n: "", f: "", s: `<b style='font-size:16px;display:inline'>${F(V.early)}</b> released early${duo || earlyW <= R - rx - 2 ? ",<br>" : ", "}${many(D.releasedEarlyN)} not approved` });
  const per = Math.ceil(n / rows), pitch = Math.min(12, (W - 2 * Lx - 6) / Math.max(1, per - 1)); G.pitch = pitch; G.lamps = Array.from({ length: n }, (_, i) => [Lx + 3 + (i % per) * pitch, b.pcd + 28 + Math.floor(i / per) * 8]);
  G.label("pcd", Lx, b.pcd, W - 2 * Lx, 44, { row: 1, n: "PCDs received", f: "", s: `<b style='display:inline;font-size:16px'>${num(D.pcd)}</b> of ${many(D.projects)}`, pcd: 1 }); G.pcdBox = [4, b.pcd - 2, W - 8, G.H - b.pcd];
  const rate = RATES(V), tag = (i, t, off, w, dx = 0) => { const s = rate[i][1].split(' of ')[0], wt = tw(s, 12.5, 600) + 18, p = at(t, (off + w / 2) * S); G.tags.push({ x: clamp(p[0] + dx, T - 5 + wt / 2, W - wt / 2 - 4), y: p[1], w: wt, s, k: rate[i][0] }); };
  if (V.su > 0 && V.df > 0) tag(0, b.cut + 4, 0, V.df); if (V.approved > 0 && V.df > 0) tag(1, b.rem + 2, 0, V.approved); if (V.relA > 0) tag(2, V.relA * S < 24 ? Math.max(b.anr + 26, b.ln + (b.slim ? 56 : 44) + 14) : b.anr + 26, a0, V.relA); if (V.paidIn > 0) tag(3, b.unp - 8, a0, V.paidIn);
  scaleKeyTall(G, tw, [Lx + Lw / 2, (8 + lh("su") + b.ldf) / 2], (x, y, w, h, m) => { const hit = p => p[0] > x - m && p[0] < x + w + m && p[1] > y - m && p[1] < y + h + m; return !G.routes.some(r => r.p.some(p => p[0] + r.w / 2 > x - m && p[0] - r.w / 2 < x + w + m && p[1] > y - m && p[1] < y + h + m)) && !Object.values(G.pools).some(q => q.p.some(hit)) && !G.labels.some(l => x < l.x + l.w + 4 && x + w + 4 > l.x && y < l.y + l.h + 4 && y + h + 4 > l.y) && !G.tags.some(l => x < l.x + l.w / 2 + 4 && x + w + 4 > l.x - l.w / 2 && y < l.y + 14 && y + h + 14 > l.y); }, 60);
G.shoreY = b.div + 3; G.shoreX = cx0 - 8;
  return G;
}
const layout = (W, D, tw) => {
  const G = (W < 980 ? tall : wide)(W, D, tw), V = G.V, a0 = G.up ? V.anr : 0;
  G.gauges = [["su", 0, V.su], ["df", 0, V.df], ["approved", 0, V.approved], ["released", a0, G.relEnd], ["paid", a0, a0 + V.paidIn]].map(([k, a, b]) => { const l = G.labels.find(l => l.k === k); return { k, t: clamp(G.phone ? l.y + 30 : l.x + 1, ...({ su: [0, G.Q.su[1] - 20], df: [G.Q.df[0] - 10, G.Q.df[1] - 6], approved: [G.Q.ap[0] - 10, G.Q.ap[1] - 6], released: [V.early > 0 ? G.Q.join + 14 : G.Q.re[0], G.Q.re[1] - 6], paid: [G.Q.pa[0], 1e9] }[k])), a: a * G.S, b: b * G.S }; });   // each measure hangs from its own figure
  return G;
};

// ---------- pixel helpers ----------
function blur(src, w, h, r, passes = 3) {                       // box passes ~ gaussian; both directions walk the rows, which is what keeps it quick
  let a = Float32Array.from(src), b = new Float32Array(a.length); r = Math.max(1, Math.round(r)); const k = 1 / (2 * r + 1), sum = new Float32Array(w);
  for (let n = 0; n < passes; n++) {
    for (let y = 0; y < h; y++) { const o = y * w; let s = a[o] * r; for (let x = 0; x < r; x++) s += a[o + Math.min(x, w - 1)]; for (let x = 0; x < w; x++) { s += a[o + (x + r < w ? x + r : w - 1)]; b[o + x] = s * k; s -= a[o + (x > r ? x - r : 0)]; } }
    for (let x = 0; x < w; x++) sum[x] = b[x] * r; for (let y = 0; y < r; y++) { const o = Math.min(y, h - 1) * w; for (let x = 0; x < w; x++) sum[x] += b[o + x]; }
    for (let y = 0; y < h; y++) { const p = (y + r < h ? y + r : h - 1) * w, m = (y > r ? y - r : 0) * w, o = y * w; for (let x = 0; x < w; x++) { const s = sum[x] + b[p + x]; a[o + x] = s * k; sum[x] = s - b[m + x]; } }
  }
  return a;
}
function edt(g, w, h) {                                         // squared distance transform in place (Felzenszwalb), then the root
  const INF = 1e12, n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), t = new Float32Array(w * h);
  const line = (src, o, len) => { let k = 0, any = 0; for (let q = 0; q < len; q++) { f[q] = src[o + q]; if (f[q] < INF) any = 1; } if (!any) return; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { if (f[q] >= INF) continue; let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; src[o + q] = (q - r) * (q - r) + f[r]; } };
  for (let y = 0; y < h; y++) line(g, y * w, w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[x * h + y] = g[y * w + x];
  for (let x = 0; x < w; x++) line(t, x * h, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(t[x * h + y]);
  return g;
}
// discs packed around a centre, biggest first; asp > 1 makes the group wider than high
function cluster(rs, asp) {
  const P = [], cost = (x, y) => x * x / asp + y * y * asp;
  rs.forEach((r, n) => {
    let best = null; const test = (x, y) => { const c = cost(x, y); if (best && c >= best[2]) return; for (const q of P) { const dx = q[0] - x, dy = q[1] - y, m = q[2] + r - .01; if (dx * dx + dy * dy < m * m) return; } best = [x, y, c]; };
    if (!n) best = [0, 0]; else if (n === 1) best = [P[0][2] + r, 0];
    else for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = P[i], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), A = a[2] + r, B = b[2] + r; if (d > A + B || d < 1e-6) continue; const u = (A * A - B * B + d * d) / (2 * d), h2 = A * A - u * u; if (h2 < 0) continue; const h = Math.sqrt(h2), mx = a[0] + dx / d * u, my = a[1] + dy / d * u; test(mx - dy / d * h, my + dx / d * h); test(mx + dy / d * h, my - dx / d * h); }
    P.push([best[0], best[1], r]);
  });
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y, r] of P) { a = Math.min(a, x - r); b = Math.min(b, y - r); c = Math.max(c, x + r); d = Math.max(d, y + r); }
  return { w: c - a, h: d - b, p: P.map(([x, y]) => [x - (a + c) / 2, y - (b + d) / 2]) };
}
// the projects of one pool, parted into groups. Disc area = amount at the pools' own scale; when that would be too small to
// read (a small pool, or a phone) all discs are drawn a whole number of times larger, and the sentence says so.
function parting(G, D, k, tw) {
  const rows = rowsOf(D, k), P = PARTS[k], ph = G.phone, gs = P.names.map((name, i) => { const r = rows.filter(r => P.group(r.p) === i).sort((a, b) => b.a - a.a); return { name, rows: r, sum: r.reduce((s, x) => s + x.a, 0) }; }).filter(g => g.rows.length);
  const pad = 1.5, rad = (a, z) => Math.max(1.4, Math.sqrt(a * G.K * z / Math.PI)), y0 = ph ? 6 : 84, y1 = ph ? G.H - 8 : G.sill - 4, pool = G.pools[k], c0 = pool ? [pool.c[0], Math.max(pool.c[1], ph ? 0 : G.H * .66)] : [G.W / 2, G.H * .7], hh = ph ? 32 : 70, note = ph ? 58 : 22;
  const at = z => {
    const w = G.W - 28; for (const g of gs) { const rs = g.rows.map(r => rad(r.a, z) + pad), A = rs.reduce((s, r) => s + r * r * 4, 0); g.c = cluster(rs, ph ? clamp(w * w * .74 / A, 1, 3.2) : 1.12); g.tw = Math.max(tw(g.name, 13, 600), tw(F(g.sum), 22, 650), tw(many(g.rows.length), 13, 500)) + 4; }
    if (ph) return { w: Math.max(...gs.map(g => g.c.w)), h: gs.reduce((s, g) => s + hh + g.c.h + 14, 0) + note, ok() { return this.w <= w && this.h <= y1 - y0; } };
    const gap = clamp((w - gs.reduce((s, g) => s + Math.max(g.c.w, g.tw), 0)) / (gs.length + 1), 18, 92); return { gap, w: gs.reduce((s, g) => s + Math.max(g.c.w, g.tw), 0) + gap * (gs.length - 1), h: hh + Math.max(...gs.map(g => g.c.h)) + note + 8, ok() { return this.w <= w && this.h <= y1 - y0; } };
  };
  const big = Math.max(...rows.map(r => r.a)), Z = [.25, .33, .5, .75, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100]; let zi = 4, m;
  if (ph) { const fill = z => rows.reduce((s, r) => s + Math.pow(rad(r.a, z) + pad, 2) * 4, 0) / (G.W - 28) / .86 + gs.length * (hh + 14) + note; zi = Z.length - 1; while (zi > 0 && (fill(Z[zi]) * .9 > (y1 - y0) || rad(big, Z[zi]) > 80)) zi--; } else while (zi < Z.length - 1 && rad(big, Z[zi]) < 15) zi++;
  for (; ; zi--) { m = at(Z[zi]); if (m.ok() || !zi) break; }
  const z = Z[zi], out = { k, z, groups: [], discs: [], rows }; let x = clamp(c0[0] - m.w / 2, 14, Math.max(14, G.W - 14 - m.w)), y = ph ? y0 : clamp(c0[1] - m.h / 2 + 10, y0, y1 - m.h); const ch = Math.max(...gs.map(g => g.c.h));
  if (ph) { const spare = Math.max(0, Math.min(56, (y1 - y0 - m.h) / gs.length)); m.spare = spare; }
  for (const g of gs) {
    const w = ph ? G.W - 28 : Math.max(g.c.w, g.tw), cx = ph ? G.W / 2 : x + w / 2, cy = ph ? y + hh + g.c.h / 2 + m.spare * .5 : y + hh + ch / 2; out.groups.push({ name: g.name, sum: g.sum, n: g.rows.length, x: ph ? 14 : cx - w / 2 - 6, y, w: ph ? w : w + 12 });
    g.rows.forEach((r, i) => out.discs.push({ row: r, g: out.groups.length - 1, tx: cx + g.c.p[i][0], ty: cy + g.c.p[i][1], r: rad(r.a, z), a: r.a })); if (ph) y += hh + g.c.h + 14 + m.spare; else x += w + m.gap;
  }
  out.top = ph ? 0 : out.groups[0].y; out.end = ph ? y : out.top + hh + ch + 8; out.sum = rows.reduce((s, r) => s + r.a, 0); return out;
}
// ---------- the water ----------
const VS = `#version 300 es
in vec2 a; uniform vec2 uSize; out vec2 p; uniform float uTop; void main() { p = vec2((a.x * .5 + .5) * uSize.x, (.5 - a.y * .5) * (uSize.y + uTop) - uTop); gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 o;
uniform vec2 uSize; uniform float uPx, uT, uFront, uPhone, uTop, uRim, uDry; uniform vec2 uGold; uniform vec3 uPtr; uniform vec2 uPar;
uniform sampler2D tS, tF, tC, tN, tE, tR, tP;   // distance and slope | current | lamps | noise | lamplight on moving water | wake | the road beyond the glass
uniform vec4 uRing[RINGS]; uniform vec4 uPool[5]; uniform vec4 uLamp[4];
float sq(float x) { return x * x; }
void main() {
  vec2 uv = p / uSize; vec4 sh = texture(tS, uv); float sd = sh.x, st = sh.w; vec2 no = sh.yz;
  float roof = uPhone > .5 ? smoothstep(-20., 14., p.y) : smoothstep(-uTop, -uTop * .35, p.y);
  if (sd < -70. || roof <= 0.) { o = vec4(0.); return; }
  vec4 fl = texture(tF, uv);
  if (uFront < 1e5) {                                             // the first flood: the front of the water is a meniscus of its own
    vec2 g = vec2(dFdx(fl.w), -dFdy(fl.w)); float f = (uFront - fl.w) * .42; if (f < sd) { no = mix(no, g / max(length(g), 1e-3), smoothstep(26., 0., f)); sd = f; } }
  // where gold turns to blue the two run on as strands side by side, not as a wall of colour
  vec2 lv = uv; if (fl.z > .01) { float ax = uPhone > .5 ? p.y : p.x, k = exp(-sq((ax - uGold.x) / uGold.y)) * fl.z; if (k > .01) { float g1 = uT * 30.,
    m = texture(tN, vec2((fl.x - g1 * .62) / 620. + .37, fl.y / 40. + .21)).r * .62 + texture(tN, vec2((fl.x - g1 * 1.25) / 380. + .71, fl.y / 17. + .63)).r * .38 - .5; m *= k * uGold.y * 1.5; lv += (uPhone > .5 ? vec2(0., m) : vec2(m, 0.)) / uSize; } }
  vec4 lc = texture(tC, lv); vec3 lamp = lc.rgb * lc.rgb * (lc.rgb * .3 + .7); float quiet = lc.a;
  float cov = smoothstep(-.75 * uPx, .75 * uPx, sd);
  // light the water throws on the glass around it, most of it below, the way a full drop focuses a lamp
  float dn = clamp(no.y * .5 + .5, 0., 1.), out1 = min(sd, 0.);
  vec3 spill = lamp * ((exp(out1 / 4.) * .07 + exp(out1 / 16.) * mix(.022, .042, st)) * (.10 + .90 * dn * dn) + exp(out1 / 26.) * mix(.0030, .0050, st));
  if (cov < .002) { if (uDry > .5) { o = vec4(0.); return; } spill = pow(1. - exp(-spill * 1.7), vec3(1. / 2.2)) * smoothstep(-64., -8., sd); o = vec4(spill, max(spill.r, max(spill.g, spill.b)) * .25) * roof; return; }
  float d = max(sd, 0.);
  // the surface: a rounded edge, the current's long furrows, slow swell in the pools, rain rings, the pointer's wake
  float R = mix(11., 17., st) * mix(1., .72, uPhone), e = 1. - clamp(d / R, 0., 1.), slope = 1.9 * e * e;
  vec2 N = no * slope;
  float s = fl.x, y = fl.y, fw = fl.z * (1. - st), go = uT * 30.;
  vec4 a1 = texture(tN, vec2((s - go) / 900., y / 90.)), a2 = texture(tN, vec2((s - go * .62) / 620. + .37, y / 40. + .21)), a3 = texture(tN, vec2((s - go * 1.25) / 380. + .71, y / 17. + .63));
  float fur = a1.r * .45 + a2.r * .35 + a3.r * .20 - .5, ridge = a2.b * .5 + a3.b * .5 - .5;
  vec4 b1 = texture(tN, p / 260. + vec2(uT * .011, uT * .007)), b2 = texture(tN, p.yx / 140. + vec2(-uT * .013, uT * .009));
  vec2 swell = b1.gb + b2.bg - 1.;
  N += swell * mix(.08, .20, st) + vec2(ridge * .2, ridge) * 1.5 * fw;
  vec4 wk = texture(tR, uv); N += (wk.rg - .5) * 5.;
  for (int i = 0; i < RINGS; i++) { vec4 q = uRing[i]; if (q.w <= 0.) continue; vec2 v = p - q.xy; float l = length(v), r = q.z * 30., b = (l - r) / (3.4 + q.z * 3.); if (abs(b) > 2.6) continue; N += v / max(l, .5) * sin(b * 3.1) * exp(-b * b) * q.w * exp(-q.z * 1.25) * 2.3; }
  float hush = 1. - .97 * quiet, up = clamp(-no.y, 0., 1.);
  // lamplight carried by the water: drawn out into long threads in the current, gathered in the bent edge
  vec4 E = texture(tE, vec2((s - go * .22) / 6400. + .13, (y + fur * 3. + b1.r * 5.) / 118.), .8);
  vec2 q1 = p * vec2(.55, .55) - no * (150. * e * e + 20.) - N * 30. + uPar * 60.; vec4 F = texture(tE, q1 / vec2(760., 380.) + .31, .6);
  float fl1 = dot(F.rgb, vec3(.3, .55, .15)), warm = smoothstep(.10, .45, lamp.r - lamp.b), near = 0.;
  for (int i = 0; i < 4; i++) near += uLamp[i].w * exp(-sq((p.x - uLamp[i].x) / uLamp[i].z) - sq((p.y - uLamp[i].y) / uLamp[i].z / 1.6));      // the lamps that stand over the current
  vec3 rich = mix(lamp, lamp * lamp * 1.25, mix(.35, mix(.40, .66, st), warm)), white = mix(lamp, vec3(1., .93, .80), .42);      // deep water keeps the lamp's colour and loses its paleness
  vec3 c0 = vec3(.0018, .0040, .0135) * (1. - .7 * st) + rich * mix(.034, mix(.030, .010, warm), st);
  // the current: dark water between folds of light, so it has depth and is never one flat colour
  float fold = smoothstep(.34, .74, a1.r * .75 + b1.r * .25), t1 = smoothstep(.05, .30, fur), t2 = smoothstep(.55, .84, a3.r * .6 + a2.r * .4), t3 = smoothstep(.66, .90, a3.a * .5 + a2.a * .5), lit = .50 + .95 * near;
  c0 += rich * (.030 + .20 * fold * fold) * fw * (.6 + .6 * near);
  c0 += lamp * (.20 * t1 * t1 + .66 * t2 * t2) * fw * lit * (.45 + .55 * smoothstep(0., 14., d));
  c0 += white * t3 * t3 * t3 * fw * (.16 + .80 * near);
  c0 += E.rgb * E.rgb * (lamp * 1.6 + .05) * (.10 + 1.2 * smoothstep(-.10, .22, fur)) * fw * lit;
  c0 += rich * (.085 + .06 * smoothstep(.42, .80, b1.r)) * (1. - fw) * (1. - st) * smoothstep(1., 12., d);      // where a ribbon parts the light never drops out
  float well = 1. - clamp(d / mix(26., 46., st) / mix(1., 2., uPhone), 0., 1.); c0 += lamp * well * well * mix(.030 + .26 * dn * dn, .46 * (1. - .6 * quiet) * mix(1., .5, uPhone) * dn * dn, st);   // light gathers towards the lower edge
  // every pool is a heavy drop: it shows the road outside upside down, the way the drops on the header's glass do
  float low = 0.; vec3 road = vec3(0.);
  for (int i = 0; i < 5; i++) { vec4 q = uPool[i]; if (q.z <= 0.) continue; vec2 v = (p - q.xy) / q.zw; if (abs(v.y) > 1.3 || abs(v.x) > 1.3) continue; float w = 1. - smoothstep(1., 1.25, max(abs(v.x), abs(v.y))), asp = clamp(q.z / q.w, .8, 3.2), rho = 1. - clamp(d / (min(q.z, q.w) * .85), 0., 1.);
    vec2 b = v * .66 + no * rho * rho * .46; float r2 = min(1., dot(b, b)), m = .60 + .75 * r2; vec2 at = vec2(uPool[i].x * .02 + 690. + uPar.x * 80. - b.x * m * 250. * sqrt(asp), 146. - b.y * m * (b.y < 0. ? 128. : 118.)) + (b1.gb - .5) * vec2(11., 7.) + (N - no * slope) * vec2(9., 6.);
    vec3 t = textureLod(tP, clamp(at / vec2(1760., 330.), .004, .996), mix(1.3, 2.5, smoothstep(110., 220., q.z))).rgb; road += t * t * w; low += w * pow(clamp(v.y * .5 + .5, 0., 1.), 4.6); }
  float rl = dot(road, vec3(.34, .54, .12)); vec3 seen = mix(lamp * rl * 1.75 + road * .10, lamp * (.030 + rl * 1.55) + road * .16, warm); seen += white * smoothstep(.22, .75, rl) * mix(.16, .34, warm);
  c0 += seen * st * mix(1., .10, quiet) * (1. - .55 * smoothstep(.70, 1., 1. - clamp(d / 16., 0., 1.)));
  c0 += lamp * low * mix(.30, .80, warm) * mix(1., mix(.34, .5, warm), uPhone) * mix(1., hush, .92) * st;
  c0 += vec3(.003, .012, .040) * st * (1. - warm) * (1. - .45 * quiet) * mix(1., .5, uPhone); c0 *= 1. - .22 * quiet * st * (1. - warm);      // clear moonlit glass
  c0 *= 1. - .55 * quiet * st * warm;      // near-black behind a figure in amber glass
  // edges: the glass bends the light away above and gathers it below; the street shows as broken sparks all round
  c0 *= 1. - .66 * (.35 + .65 * up) * exp(-sq((d - 4.6) / 3.4));
  c0 += (F.rgb * F.rgb * (lamp * 2.6 + .22)) * e * e * (.25 + .75 * dn) * mix(.9, 1.5, st);
  float crown = smoothstep(.35, 1., dot(no, normalize(vec2(-.62, -.78)))); c0 += (lamp * .95 + vec3(.09, .11, .15)) * exp(-sq((d - 1.15) / .80)) * mix(.30 + .22 * dn + .25 * near, .20 + .55 * dn * dn + .30 * crown, st);      // the rim: always there, brightest where the light gathers
  float th = exp(-sq((d - 2.4) / 1.4)); c0 += (lamp * mix(.62, 1.0, st) + .05) * th * dn * dn * (.18 + .82 * smoothstep(.10, .55, F.a + fl1 * .8));
  // window light: a soft crescent on the upper left shoulder of every pool, glints on the ripples
  c0 += vec3(.55, .68, .90) * st * exp(-sq((d - 9.5) / 2.3)) * smoothstep(.62, .96, dot(no, normalize(vec2(-.62, -.78)))) * .50;
  vec3 nn = normalize(vec3(-N, 1.05)); float sp = pow(max(dot(nn, normalize(vec3(-.50, -.66, .60))), 0.), 60.); c0 += vec3(.85, .93, 1.) * sp * .70 * hush;
  vec3 c = pow(1. - exp(-c0 * 1.75), vec3(1. / 2.2)); { float g = dot(c, vec3(.3, .55, .15)); c = clamp(mix(vec3(g), c, 1.42), 0., 1.); } spill = pow(1. - exp(-spill * 1.7), vec3(1. / 2.2)) * (1. - uDry);
  if (uRim > .5) { float k = 1. - smoothstep(4., 9., d) ; o = vec4(mix(spill, c, cov), mix(.25 * max(spill.r, max(spill.g, spill.b)), .985, cov)) * roof * k; return; }
  o = vec4(mix(spill, c, cov), mix(.25 * max(spill.r, max(spill.g, spill.b)), .985, cov)) * roof;
}`;
const RINGS = 7;
// light without an edge: a radial fall-off as smooth as a lamp far out of focus
function glow(x, a, b, r, c, al) { const g = x.createRadialGradient(a, b, 0, a, b, r), z = Math.exp(-4.2); for (let i = 0; i <= 14; i++) { const t = i / 14; g.addColorStop(t, css(c, (al * (Math.exp(-4.2 * t * t) - z) / (1 - z)).toFixed(4))); } return g; }
// the road outside: the header's picture, or a plain painting of the same street while (or if) that picture is not there
let ROAD = null;
function setRoad(img) {
  if (!img) { img = mk(PLATE.w, PLATE.h); const x = img.getContext("2d"), hy = PLATE.hy, vx = PLATE.vx, A = [255, 172, 72]; let g = x.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, "#0A1A40"); g.addColorStop(1, "#1A3568"); x.fillStyle = g; x.fillRect(0, 0, PLATE.w, hy); g = x.createLinearGradient(0, hy, 0, PLATE.h); g.addColorStop(0, "#16294F"); g.addColorStop(1, "#070F28"); x.fillStyle = g; x.fillRect(0, hy, PLATE.w, PLATE.h - hy);
    x.globalCompositeOperation = "lighter"; for (const [a, b, r] of [[541, 33, 74], [599, 71, 44], [630, 91, 30], [654, 104, 22], [676, 113, 18], [841, 51, 62], [806, 80, 40], [787, 97, 28], [132, 168, 30], [1072, 168, 28], [1690, 168, 34]]) { x.fillStyle = glow(x, a, b, r, A, .9); x.fillRect(a - r, b - r, 2 * r, 2 * r); const X = lerp(a, vx, .25), w = r * .5; g = x.createLinearGradient(0, hy, 0, PLATE.h); g.addColorStop(0, css(A, 0)); g.addColorStop(.3, css(A, .75)); g.addColorStop(1, css(A, .25)); for (let i = 0; i < 6; i++) { x.globalAlpha = .28; x.fillStyle = g; x.fillRect(X - w * (6 - i) / 6, hy, w * (6 - i) / 3, PLATE.h - hy); } x.globalAlpha = 1; } }
  const c = mk(1024, 192), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, 1024, 192); return ROAD = { img, c, d: new Uint8Array(x.getImageData(0, 0, 1024, 192).data.buffer), S: null };
}
let TILE = null;
function tiles() {                                              // drawn once: a repeating noise and lamplight broken up by water
  if (TILE) return TILE; const n = 256, hs = [3, 17, 29, 41].map(s => { const r = rng(s), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r(); return t; });
  const val = (t, x, y, m) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10); const g = (a, b) => t[(((a % m) + m) % m) + (((b % m) + m) % m) * 64]; return lerp(lerp(g(xi, yi), g(xi + 1, yi), fx), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), fx), fy); };
  const h = new Float32Array(n * n), k = new Float32Array(n * n), N = new Float32Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, o = j * n + i; h[o] = val(hs[0], u * 6, v * 6, 6) * .52 + val(hs[1], u * 12, v * 12, 12) * .28 + val(hs[2], u * 24, v * 24, 24) * .20; k[o] = val(hs[3], u * 9, v * 9, 9) * .6 + val(hs[1], u * 22 + 5, v * 22, 22) * .4; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, x = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], y = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]; N[o * 4] = (h[o] - .5) * 1.7 + .5; N[o * 4 + 1] = x * 7 + .5; N[o * 4 + 2] = y * 7 + .5; N[o * 4 + 3] = (k[o] - .5) * 1.7 + .5; }
  const w = 1024, H = 512, c = mk(w, H), x = c.getContext("2d", { willReadFrequently: true }), r = rng(23), pal = [[255, 190, 104], [255, 206, 140], [255, 226, 182], [255, 240, 220], [214, 228, 250]]; x.fillStyle = "#06080f"; x.fillRect(0, 0, w, H); x.globalCompositeOperation = "lighter";
  const soft = (a, b, q, col, al) => { for (const dx of [-w, 0, w]) for (const dy of [-H, 0, H]) { if (a + dx < -q || a + dx > w + q || b + dy < -q || b + dy > H + q) continue; x.fillStyle = glow(x, a + dx, b + dy, q, col, al); x.fillRect(a + dx - q, b + dy - q, 2 * q, 2 * q); } };
  for (let i = 0; i < 74; i++) { const z = r(); soft(r() * w, r() * H, 10 + 26 * z * z, pal[r() * 5 | 0], lerp(.9, .4, z)); } for (let i = 0; i < 380; i++) soft(r() * w, r() * H, 2 + 4.4 * r() * r(), pal[r() * 5 | 0], .55 + .45 * r());
  const E = x.getImageData(0, 0, w, H).data, col = new Float32Array(w); for (let i = 0; i < 34; i++) { const a = r() * w, q = 5 + 22 * r() * r(), al = .35 + .65 * r(); for (let X = -80; X <= 80; X++) col[((a + X | 0) + w) % w] += al * Math.exp(-X * X / (q * q)); } for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) E[(j * w + i) * 4 + 3] = clamp(col[i]) * 255;
  return TILE = { n, N, w, h: H, E };
}
// one WebGL2 canvas; null when the browser has none
function water(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s.replace(/RINGS/g, RINGS)); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("river water: " + gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {}, u = n => U[n] || (U[n] = gl.getUniformLocation(pr, n)), T = {}, units = ["tS", "tF", "tC", "tN", "tE", "tR", "tP"]; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); units.forEach((n, i) => gl.uniform1i(u(n), i));
  const tex = (n, w, h, fmt, type, internal, data, rep, mip) => { gl.activeTexture(gl.TEXTURE0 + units.indexOf(n)); const t = T[n]; if (t && t.w === w && t.h === h && n === "tR") { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, fmt, type, data); return; } if (t) gl.deleteTexture(t.t); const o = gl.createTexture(); T[n] = { t: o, w, h }; gl.bindTexture(gl.TEXTURE_2D, o); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, fmt, type, data); const W = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  const half = (n, w, h, d, rep, mip) => tex(n, w, h, gl.RGBA, gl.FLOAT, gl.RGBA16F, d, rep, mip), bytes = (n, w, h, d, rep, mip) => tex(n, w, h, gl.RGBA, gl.UNSIGNED_BYTE, gl.RGBA8, d, rep, mip);
  const t = tiles(), hm = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")); half("tN", t.n, t.n, t.N, 1, hm); bytes("tE", t.w, t.h, new Uint8Array(t.E.buffer), 1, 1);
  let soft = false; try { const x = gl.getExtension("WEBGL_debug_renderer_info"); soft = /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* unknown: treated as a real one */ }
  return { gl, soft, half, bytes, lost: () => gl.isContextLost(),
    size(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); },
    draw(v, cut) { if (cut) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cut[0], canvas.width, cut[1]); } else gl.disable(gl.SCISSOR_TEST); for (const k in v) { const x = v[k], n = u(k); if (typeof x === "number") gl.uniform1f(n, x); else if (x.length === 2) gl.uniform2fv(n, x); else if (x.length === 3) gl.uniform3fv(n, x); else gl.uniform4fv(n, x); } gl.drawArrays(gl.TRIANGLES, 0, 3); },
    free() { const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } };
}
CONCEPTS.river = {
  name: "The river",
  idea: "This year's budget as one river: the current gets narrower at every step, whatever stays behind lies in its own pool, and each pool of waiting money opens into its projects.",
  mount(root, { D, mode, reduced, openList, openProject }) {
    if (!document.getElementById("c-river-style")) { const s = document.createElement("style"); s.id = "c-river-style"; s.textContent = STYLE; document.head.appendChild(s); }
    reduced = reduced || !!window.__PMO_SIM__; const box = document.createElement("div"); box.className = "c-river" + (reduced ? " still" : ""); root.appendChild(box);
    const head = document.createElement("div"); head.className = "c-river-head"; box.appendChild(head);
    head.innerHTML = `<button type="button" class="back" hidden aria-label="Back to the river">\u2190<span> Back</span></button><div class="c-river-say"><h3></h3><p aria-live="polite"></p></div><span class="c-river-rule"></span><button type="button" class="go" hidden></button>`;
    const [bBack, bGo] = head.querySelectorAll("button"), hT = head.querySelector("h3"), hP = head.querySelector("p"), hR = head.querySelector(".c-river-rule");
    const el = document.createElement("div"); el.className = "c-river-pic"; box.appendChild(el);
    const cv = ["land", "water", "top"].map(() => { const c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true"); c.className = "up"; el.appendChild(c); return c; });
    const [cLand, cWater, cTop] = cv, veils = [0, 1].map(() => { const c = document.createElement("canvas"); c.className = "c-river-veil"; c.setAttribute("aria-hidden", "true"); el.appendChild(c); return c; });
    const key = document.createElement("p"); key.className = "c-river-key"; el.appendChild(key); const note = document.createElement("p"); note.className = "c-river-key"; el.appendChild(note);
    const glade = document.createElement("div"); glade.className = "c-river-glade"; glade.tabIndex = -1; glade.style.outline = "none"; const sheet = document.createElement("canvas"), cDisc = document.createElement("canvas"); sheet.className = "sheet"; for (const c of [sheet, cDisc]) { c.setAttribute("aria-hidden", "true"); glade.appendChild(c); } el.appendChild(glade);
    const V0 = amounts(D), n = many, share = (a, b) => pct(a, b);
    const split = (k, f) => { const r = rowsOf(D, k), a = [0, 0], b = [0, 0]; for (const x of r) { const t = PARTS[k].group(x.p) ? b : a; t[0]++; t[1] += x.a; } return f(a, b); };
    const TXT = {
      su: ["SU requested", `What was asked for in ${n(D.suProposals, "proposal")}, before the DF review.`, "gold", "View proposals"],
      df: ["DF recommended", `What DF recommended for this year: ${n(D.dfN)}, ${share(V0.df, V0.su)} of the SU request.`, "blue"],
      approved: ["Approved", `Approved on ${num(D.approvedN)} of ${n(D.projects)}: ${share(V0.approved, V0.df)} of what DF recommended.`, "teal"],
      budgeted: ["Budgeted", `${n(D.budgetedN, "approved project")} that ${Math.round(D.budgetedN) === 1 ? "was" : "were"} in the original CAPEX plan.`, "teal"],
      nonBudgeted: ["Non-budgeted", D.nonBudgetedN > 0 ? `${n(D.nonBudgetedN, "approved project")} added after the plan: the light green strand along the lower bank.` : "No approved project was added after the plan.", "nb"],
      released: ["Released", V0.early > 0 ? `On ${n(D.releasedN)}: ${F(V0.relA)} on approved ones (${share(V0.relA, V0.approved)} of approved) and ${F(V0.early)} on ${num(D.releasedEarlyN)} not yet approved.` : `Released on ${n(D.releasedN)}: ${share(V0.relA, V0.approved)} of the approved budget.`, "cyan"],
      releasedEarly: ["Released before approval", `On ${n(D.releasedEarlyN)} still awaiting approval, so it runs past the approved current.`, "cyan"],
      paid: ["Payments made", `What has been paid so far: ${share(V0.paid, V0.released)} of the released budget.`, "violet", "View payments"],
      suCut: ["Not recommended by DF", "The part of the SU request that DF did not recommend. It is not in this year's budget.", "gold", "View details"],
      remaining: ["Remaining CAPEX", split("remaining", (a, b) => a[0] && b[0] ? `Waiting for approval: ${n(a[0])} without a PDD yet (${F(a[1])}) and ${num(b[0])} further on (${F(b[1])}).` : `Recommended by DF and waiting for approval: ${n(D.remainingN)}.`), "wait"],
      approvedNotReleased: ["Approved, not yet released", split("approvedNotReleased", (a, b) => a[0] && b[0] ? `${n(a[0])} with nothing released yet (${F(a[1])}) and ${num(b[0])} part released (${F(b[1])}).` : `The part of the approved budget still to be released: ${share(V0.anr, V0.approved)} of approved.`), "wait"],
      unpaid: ["Released, not yet paid", V0.unpaid > 0 ? split("unpaid", (a, b) => a[0] && b[0] ? `${n(a[0])} with nothing paid yet (${F(a[1])}) and ${num(b[0])} part paid (${F(b[1])}).` : `${share(V0.unpaid, V0.released)} of the released budget has not been paid yet, on ${n(D.unpaidN)}.`) : "Everything released so far has been paid.", "wait"],
      carry: ["Carry forward", `Pending from ${n(D.carryN)} of earlier years. It lies apart and is not part of this year's figures.`, "muted"],
      pcd: ["PCDs received", `Received for ${num(D.pcd)} of ${n(D.projects)}. Each bead is one project; this is a count, not an amount.`, "teal"]
    };
    const SHORT = { released: V0.early > 0 ? `${F(V0.relA)} on approved projects, ${F(V0.early)} on ${num(D.releasedEarlyN)} not yet approved.` : null, releasedEarly: `On ${n(D.releasedEarlyN)} still awaiting approval.`, nonBudgeted: D.nonBudgetedN > 0 ? "Added after the plan: the light green strand." : null, carry: "Pending from earlier years. Not part of this year.", pcd: "A count: each bead is one project.", approved: `On ${num(D.approvedN)} of ${n(D.projects)}, ${share(V0.approved, V0.df)} of DF.`, df: `${share(V0.df, V0.su)} of the SU request.` };
    const AMT = { su: V0.su, df: V0.df, approved: V0.approved, budgeted: D.budgeted, nonBudgeted: V0.nonB, released: V0.released, releasedEarly: V0.early, unpaid: V0.unpaid, remaining: V0.remaining, approvedNotReleased: V0.anr, paid: V0.paid, carry: V0.carry, suCut: V0.suCut };
    const meas = mk(1, 1).getContext("2d"), tw = (t, fs, wt) => { meas.font = `${wt} ${fs}px ${sans}`; return meas.measureText(t.replace(/\d/g, "0")).width; }; let sans = "Inter, system-ui, sans-serif";
    let G, C, theme = mode, dead = false, field, scene, hot = null, touchSel = false, visible = true, raf = 0, first = true;
    const off = []; const on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };

    const probe = document.createElement("i"); probe.style.cssText = "position:absolute;visibility:hidden"; el.appendChild(probe);
    function colours() {                                          // the lamps are Monsoon's own; ink and glass come from the host
      const px = mk(1, 1).getContext("2d", { willReadFrequently: true }), g = (n, d) => { probe.style.color = d; probe.style.color = `var(--${n}, ${d})`; px.clearRect(0, 0, 1, 1); px.fillStyle = d; px.fillStyle = getComputedStyle(probe).color; px.fillRect(0, 0, 1, 1); const v = px.getImageData(0, 0, 1, 1).data; return [v[0], v[1], v[2]]; };
      C = { glass: g("glassy", "#07122E"), ink: g("ink", "#F6F9FF"), soft: g("soft", "#D8E2F5"), su: [255, 190, 78], blue: [98, 170, 255], teal: [58, 226, 140], cyan: [58, 220, 242], violet: [178, 138, 255], wait: [255, 158, 40], nb: [214, 246, 104] };
      sans = getComputedStyle(root).getPropertyValue("--sans").trim() || "Inter, system-ui, sans-serif";
      C.pool = { suCut: [134, 184, 255], remaining: C.wait, approvedNotReleased: C.wait, unpaid: C.wait, carry: [116, 158, 255] };
    }
    const goldEnd = () => [G.Q.su[1] - (G.phone ? 46 : 96), G.Q.df[0] + (G.phone ? 26 : 44)];      // where the gold of the request turns into DF blue
    const trunkColour = t => { const Q = G.Q, [s0, s1] = goldEnd(), k = [[s0, C.su], [lerp(s0, s1, .44), [255, 208, 116]], [lerp(s0, s1, .50), [250, 238, 214]], [lerp(s0, s1, .56), [140, 196, 255]], [s1, C.blue], [Q.df[1], C.blue], [Q.ap[0], C.teal], [Q.ap[1], C.teal], [Q.re[0], C.cyan], [Q.re[1], C.cyan], [Q.pa[0], C.violet]]; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mixc(k[i - 1][1], k[i][1], smooth(k[i - 1][0], k[i][0], t));      // gold stays gold, then crosses into ice blue in a short step: gold brightens to warm white, then ice, then blue: a straight blend of the two would be grey
      return C.violet; };
    const tracePoly = (c, p, close) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (close) c.closePath(); };

    // ---------- shape of the water: distances, slope, currents (once per size) ----------
    function shape() {
      const w = G.W, h = G.H, n = w * h, m = mk(w, h), x = m.getContext("2d", { willReadFrequently: true }); x.fillStyle = x.strokeStyle = "#fff"; x.lineJoin = "round";
      for (const r of G.routes) { tracePoly(x, r.p); x.lineWidth = Math.max(r.inPool ? 2.2 : 1.7, r.w + (r.w > 6 ? .7 : 0)); x.stroke(); }      // a hair of water stays visible however small the amount
      for (const k in G.pools) if (k !== "carry") { tracePoly(x, G.pools[k].p, 1); x.fill(); }
      const d = x.getImageData(0, 0, w, h).data, cov = new Float32Array(n); for (let i = 0; i < n; i++) cov[i] = d[i * 4 + 3] / 255;
      const gr = G.phone ? 7 : 16, soft = blur(cov, w, h, gr), win = .2 / gr; for (let i = 0; i < n; i++) if (soft[i] > .5 - win) cov[i] = Math.max(cov[i], smooth(.5 - win, .5 + win, soft[i]));   // surface tension: fillets where a ribbon meets a pool
      if (G.V.df > G.V.su + .5) { const a = G.V.su * G.S, b = G.V.df * G.S + 3, t = G.Q.cut; x.globalCompositeOperation = "destination-out"; tracePoly(x, G.run(-40, t, a).concat([G.at(G.Q.df[0] + 10, b)], G.run(-40, G.Q.df[0] + 10, b).reverse()), 1); x.fill(); x.globalCompositeOperation = "source-over"; const e = x.getImageData(0, 0, w, h).data; for (let i = 0; i < n; i++) if (!e[i * 4 + 3]) cov[i] = 0; }      // DF above the SU request: the current widens at DF, it does not start wide
      if (G.pools.carry) { x.clearRect(0, 0, w, h); tracePoly(x, G.pools.carry.p, 1); x.fill(); const dc = x.getImageData(0, 0, w, h).data; for (let i = 0; i < n; i++) if (dc[i * 4 + 3]) cov[i] = Math.max(cov[i], dc[i * 4 + 3] / 255); }   // earlier years: never joined to this year's water
      const A = new Float32Array(n), B = new Float32Array(n); for (let i = 0; i < n; i++) { const a = cov[i]; A[i] = a > .996 ? 0 : a < .004 ? 1e12 : Math.pow(Math.max(0, .5 - a), 2); B[i] = a > .996 ? 1e12 : a < .004 ? 0 : Math.pow(Math.max(0, a - .5), 2); }
      edt(A, w, h); edt(B, w, h); const sd = A; for (let i = 0; i < n; i++) sd[i] = B[i] - A[i];                    // > 0 in the water, < 0 on the dry glass, in pixels from the edge
      const near = blur(sd, w, h, 1, 2), mid = blur(sd, w, h, 2, 2), far = blur(sd, w, h, G.phone ? 3 : 5, 2); for (let i = 0; i < n; i++) if (sd[i] < 3 && sd[i] > -3 && (sd[i] < 0 || near[i] > sd[i] - .3)) sd[i] = near[i]; for (let i = 0; i < n; i++) if ((sd[i] < 0 || mid[i] > .4) && Math.abs(mid[i] - sd[i]) < .7 && Math.abs(sd[i]) < 24) sd[i] = mid[i];
      for (const r of G.routes) if (r.w < 9) { const p = r.p, half = Math.max(r.inPool ? 2.2 : 1.7, r.w) / 2, R = 9; for (let k = 0; k < p.length - 1; k++) { const [ax, ay] = p[k], bx = p[k + 1][0] - ax, by = p[k + 1][1] - ay, ll = bx * bx + by * by || 1; for (let y = Math.max(0, Math.min(ay, ay + by) - R | 0); y <= Math.min(h - 1, Math.max(ay, ay + by) + R); y++) for (let X = Math.max(0, Math.min(ax, ax + bx) - R | 0); X <= Math.min(w - 1, Math.max(ax, ax + bx) + R); X++) { const u = clamp(((X + .5 - ax) * bx + (y + .5 - ay) * by) / ll), v = half - Math.hypot(X + .5 - ax - bx * u, y + .5 - ay - by * u), i = y * w + X; if (v > sd[i]) sd[i] = v; } } }      // threads of water: exact, or they would show steps
      const S4 = new Float32Array(n * 4), sc = mk(w, h), sx = sc.getContext("2d", { willReadFrequently: true }); sx.fillStyle = "#fff"; for (const k in G.pools) { tracePoly(sx, G.pools[k].p, 1); sx.fill(); } const sm = sx.getImageData(0, 0, w, h).data, still = new Float32Array(n); for (let i = 0; i < n; i++) still[i] = sm[i * 4 + 3] / 255; const sb = blur(still, w, h, G.phone ? 8 : 14);
      for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = y * w + X, l = X ? i - 1 : i, r = X < w - 1 ? i + 1 : i, u = y ? i - w : i, v = y < h - 1 ? i + w : i, o = i * 4; S4[o] = sd[i]; S4[o + 1] = -(far[r] - far[l]) / Math.max(1, r - l); S4[o + 2] = -(far[v] - far[u]) / Math.max(1, (v - u) / w); S4[o + 3] = sb[i]; }
      // the current: how far along and across it each point lies, so its threads run true round every bend
      const fw = Math.ceil(w / 2), fh = Math.ceil(h / 2), f4 = new Float32Array(fw * fh * 4), got = new Float32Array(fw * fh).fill(9), way = new Float32Array(fw * fh * 3);
      for (const r of G.routes) { const p = r.p, N = r.N, c = p[2], side = G.phone ? 1 : 0, base = c[side ? 0 : 1] - G.at(c[side], 0)[side ? 0 : 1]; for (let k = 0; k < p.length - 1; k++) { const l = Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]) || 1, tx = (p[k + 1][0] - p[k][0]) / l, ty = (p[k + 1][1] - p[k][1]) / l; for (let t = 0; t < 4; t++) for (let q = -r.w / 2 - 5; q <= r.w / 2 + 5; q += .9) { const a = t / 4, X = lerp(p[k][0], p[k + 1][0], a) + lerp(N[k][0], N[k + 1][0], a) * q, Y = lerp(p[k][1], p[k + 1][1], a) + lerp(N[k][1], N[k + 1][1], a) * q, i = X >> 1, j = Y >> 1; if (i < 0 || j < 0 || i >= fw || j >= fh) continue; const o = j * fw + i, e = Math.max(0, Math.abs(q) - r.w / 2); if (e < got[o]) { const dx = i * 2 + 1 - p[k][0], dy = j * 2 + 1 - p[k][1]; got[o] = e; way[o * 3] = tx; way[o * 3 + 1] = ty; way[o * 3 + 2] = G.routes.indexOf(r); f4[o * 4] = k * 4 + dx * tx + dy * ty; f4[o * 4 + 1] = Math.abs(base) + dx * N[k][0] + dy * N[k][1]; f4[o * 4 + 2] = 1; } } } }
      for (let j = 1; j < fh - 1; j++) for (let i = 1; i < fw - 1; i++) { const o = (j * fw + i) * 4; if (f4[o + 2]) continue; for (const st of [4, fw * 4]) { const a = o - st, b = o + st; if (f4[a + 2] && f4[b + 2] && Math.abs(f4[a] - f4[b]) < 12 && Math.abs(f4[a + 1] - f4[b + 1]) < 9) { f4[o] = (f4[a] + f4[b]) / 2; f4[o + 1] = (f4[a + 1] + f4[b + 1]) / 2; f4[o + 2] = 1; break; } } }      // a point the sweep stepped over lies between its neighbours
      const wt = new Float32Array(fw * fh); for (let i = 0; i < wt.length; i++) wt[i] = f4[i * 4 + 2]; for (let j = 1; j < fh - 1; j++) for (let i = 1; i < fw - 1; i++) { const o = j * fw + i; if (wt[o] > 0) continue; let c = 0; for (const a of [1, -1, fw, -fw, fw + 1, fw - 1, 1 - fw, -1 - fw]) if (f4[(o + a) * 4 + 2]) c++; if (c > 4) continue; const q = Math.min(h - 1, j * 2 + 1) * w + Math.min(w - 1, i * 2 + 1); if (sd[q] > 1.5 && still[q] < .5 && sb[q] < .04) wt[o] = -1.6; }      // slack water in the crook of a fork: no current runs there
      for (let j = 0; j < fh - 1; j++) for (let i = 0; i < fw - 1; i++) { const o = j * fw + i; if (f4[o * 4 + 2]) for (const p of [o + 1, o + fw]) if (f4[p * 4 + 2] && (Math.abs(f4[p * 4 + 1] - f4[o * 4 + 1]) > 3.4 || Math.abs(f4[p * 4] - f4[o * 4]) > 14 || (way[p * 3 + 2] !== way[o * 3 + 2] && Math.abs(way[p * 3] * way[o * 3 + 1] - way[p * 3 + 1] * way[o * 3]) > .05))) wt[o] = wt[p] = -1.4; }      // two currents part here: their threads fade out before the seam
      const wb = blur(wt, fw, fh, 2, 2); for (let i = 0; i < wt.length; i++) f4[i * 4 + 2] = wt[i] > 0 ? smooth(.42, .95, wb[i]) : 0;
      // coarse grid for the wake and the first flood
      const cell = G.phone ? 5 : 6, gw = Math.ceil(G.W / cell), gh = Math.ceil(G.H / cell), wet = new Uint8Array(gw * gh), T = new Float32Array(gw * gh).fill(1e9);
      for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const a = Math.min(w - 1, Math.round((i + .5) * cell)), b = Math.min(h - 1, Math.round((j + .5) * cell)); wet[j * gw + i] = sd[b * w + a] > -.1 ? 1 : 0; }
      const heap = [], src = (px, py, t) => { const i = clamp(px / cell | 0, 1, gw - 2), j = clamp(py / cell | 0, 1, gh - 2), o = j * gw + i; T[o] = t; heap.push(o); };
      if (G.phone) for (let y = 0; y < G.V.su * G.S; y += cell) src(G.at(4, y)[0], 6, 0); else for (let y = 2; y < G.V.su * G.S; y += cell) src(7, G.at(7, y)[1], 0);
      if (G.pools.carry) src(...G.pools.carry.c, (G.phone ? G.H : G.W) * .42);
      const flood = () => { while (heap.length) { const next = []; for (const o of heap) for (const [a, l] of [[1, 1], [-1, 1], [gw, 1], [-gw, 1], [gw + 1, 1.41], [gw - 1, 1.41], [-gw + 1, 1.41], [-gw - 1, 1.41]]) { const p = o + a, x = p % gw; if (p < gw || p >= gw * (gh - 1) || x < 1 || x > gw - 2) continue; if (!wet[p]) continue; const t = T[o] + l * cell; if (t < T[p] - .01) { T[p] = t; next.push(p); } } heap.length = 0; for (const p of next) heap.push(p); } };
      flood(); let max = 0; for (let i = 0; i < T.length; i++) if (T[i] < 1e8) max = Math.max(max, T[i]);
      for (let n = 0; n < 5; n++) { const U = T.slice(); for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const o = j * gw + i; if (T[o] > 1e8) { let s = 0, c = 0; for (const a of [1, -1, gw, -gw, gw + 1, gw - 1, 1 - gw, -1 - gw]) if (T[o + a] < 1e8) { s += T[o + a]; c++; } if (c) U[o] = s / c; } } T.set(U); }
      for (let j = 0; j < gh; j++) { T[j * gw] = T[j * gw + 1]; T[j * gw + gw - 1] = T[j * gw + gw - 2]; } for (let i = 0; i < gw; i++) { T[i] = T[gw + i]; T[(gh - 1) * gw + i] = T[(gh - 2) * gw + i]; } for (let i = 0; i < T.length; i++) if (T[i] > 1e8) T[i] = max + 200;
      const Tb = blur(T, gw, gh, 1, 2); for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { const u = clamp((i * 2 + 1) / cell - .5, 0, gw - 1.001), v = clamp((j * 2 + 1) / cell - .5, 0, gh - 1.001), a = u | 0, b = v | 0, o = b * gw + a; f4[(j * fw + i) * 4 + 3] = lerp(lerp(Tb[o], Tb[o + 1], u - a), lerp(Tb[o + gw], Tb[o + gw + 1], u - a), v - b); }
      scene = { w, h, sd, S4, f4, fw, fh }; const nrm = new Uint8Array(gw * gh * 4).fill(128);
      field = { cell, gw, gh, wet, T, max, h: new Float32Array(gw * gh), p: new Float32Array(gw * gh), nrm, live: 0 };
      field.src = Object.keys(G.pools).filter(k => k !== "carry" && G.routes.some(r => r.k === k)).map((k, i) => { const r = G.routes.find(r => r.k === k), e = r.p[r.p.length - 1]; return { o: clamp(e[1] / cell | 0, 2, gh - 3) * gw + clamp(e[0] / cell | 0, 2, gw - 3), f: 1.05 + i * .13, a: .016 + .004 * Math.sqrt(r.w), ph: i * 1.7 }; });
    }

    // ---------- lamps: the colour of every stretch (a quarter of the size is plenty) ----------
    function lampLight() {
      const lw = Math.ceil(G.W / 4), lh = Math.ceil(G.H / 4), a = mk(lw, lh), x = a.getContext("2d", { willReadFrequently: true }); x.scale(.25, .25); x.lineJoin = "round";
      const Lm = G.phone ? G.H : G.W, tg = G.phone ? x.createLinearGradient(0, 0, 0, Lm) : x.createLinearGradient(0, 0, Lm, 0); for (let i = 0; i <= 60; i++) tg.addColorStop(i / 60, css(trunkColour(i / 60 * Lm)));
      const axis = G.phone ? 1 : 0;
      for (const bleed of [110, 44, 16, 3]) {
        for (const k in G.pools) { x.fillStyle = x.strokeStyle = css(C.pool[k]); tracePoly(x, G.pools[k].p, 1); x.fill(); x.lineWidth = bleed; if (bleed > 4) x.stroke(); }
        for (const r of G.routes) {
          const cut = r.split != null ? Math.max(1, r.p.findIndex(p => p[axis] >= r.split - (G.phone ? 6 : 10))) : r.inPool ? 0 : r.p.length; x.lineWidth = r.w + bleed;
          if (cut > 1) { x.strokeStyle = tg; tracePoly(x, r.p.slice(0, cut + 1)); x.stroke(); }
          if (r.split != null) { const s = r.p[cut], e = r.p[r.p.length - 1], g = x.createLinearGradient(s[0], s[1], lerp(s[0], e[0], .8), lerp(s[1], e[1], .8)), c0 = trunkColour(s[axis]), c1 = C.pool[r.k]; g.addColorStop(0, css(c0)); if (r.k === "suCut") { g.addColorStop(.16, css(c0)); g.addColorStop(.21, css([250, 238, 214])); g.addColorStop(.27, css([140, 196, 255])); } else { g.addColorStop(.3, css(mixc(c0, c1, .25))); } g.addColorStop(.72, css(c1)); g.addColorStop(1, css(c1)); x.strokeStyle = g; tracePoly(x, r.p.slice(cut - 1)); x.stroke(); }
          if (r.inPool && bleed > 4) { const J = G.Q.join, g = G.phone ? x.createLinearGradient(0, r.p[0][1] + 30, 0, J + 10) : x.createLinearGradient(r.x0, 0, lerp(r.x0, J, .8), 0); g.addColorStop(0, css(C.pool.remaining)); g.addColorStop(1, css(C.cyan)); x.strokeStyle = g; const i = r.p.findIndex(p => p[axis] >= J); x.lineWidth = r.w + 8; tracePoly(x, r.p.slice(0, i)); x.stroke(); }
        }
        if (bleed === 3 && G.nonBw > 7) { x.strokeStyle = css(C.nb); x.lineWidth = G.nonBw; tracePoly(x, G.nonB); x.stroke(); }
      }
      const im = x.getImageData(0, 0, lw, lh).data, ch = [0, 1, 2].map(k => { const f = new Float32Array(lw * lh); for (let i = 0; i < f.length; i++) f[i] = im[i * 4 + k]; return blur(f, lw, lh, 5, 2); }), q = mk(lw, lh), qx = q.getContext("2d", { willReadFrequently: true }); qx.scale(.25, .25);
      for (const l of G.labels) if (l.wet) { qx.save(); qx.translate(l.x + l.w / 2, l.y + l.h / 2); qx.scale(l.w * .76 + 8, l.h * .90 + 10); const g = qx.createRadialGradient(0, 0, .45, 0, 0, 1.12); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); qx.fillStyle = g; qx.fillRect(-1.2, -1.2, 2.4, 2.4); qx.restore(); }      // still, dark water under a figure
      { const c = mk(lw, lh), y = c.getContext("2d", { willReadFrequently: true }); y.scale(.25, .25); y.lineJoin = y.lineCap = "round"; for (const r of G.routes) if (r.inPool && !G.phone) { const J = G.Q.join, g = y.createLinearGradient(r.x0, 0, J, 0); g.addColorStop(0, css(C.pool.remaining)); g.addColorStop(.3, css(C.pool.remaining)); g.addColorStop(.7, css(C.cyan)); g.addColorStop(1, css(C.cyan)); y.strokeStyle = g; y.lineWidth = r.w + 13; const q = G.routes.find(r => r.k === "remaining"), P = r.p.filter(p => p[0] < J - 4 && !(q && q.p.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < q.w / 2 + 7))); if (P.length > 1) { tracePoly(y, P); y.stroke(); } }
        const e = y.getImageData(0, 0, lw, lh).data; for (let i = 0; i < lw * lh; i++) { const a = e[i * 4 + 3] / 255; if (a > 0) for (let k = 0; k < 3; k++) ch[k][i] = lerp(ch[k][i], e[i * 4 + k], a); } }
      const qd = qx.getImageData(0, 0, lw, lh).data, out = new Uint8Array(lw * lh * 4); for (let i = 0; i < lw * lh; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = ch[k][i]; out[i * 4 + 3] = qd[i * 4 + 3]; }
      return { w: lw, h: lh, d: out, img: a };
    }

    let TOP = 46;                                                 // the picture reaches up behind the heading
    // ---------- the still layers: beads and the sill below the water, measures above it ----------
    const wetAt = (x, y) => { const { w, h, sd } = scene; return sd[clamp(y | 0, 0, h - 1) * w + clamp(x | 0, 0, w - 1)]; };
    // one drop on the dry glass, made like the header's: two or three blobs grown together, the road upside down in it
    function spriteAt(x, y, r, kind = "drop", u = .5, q = G.q) {
      const f = n => { const v = Math.sin(u * 91.7 + n * 37.1) * 43758.5; return v - Math.floor(v); }, a = f(1) * TAU;
      const b = kind === "head" ? [[x, y, r * .92, 1.16], [x, y - r * .98, r * .56, 1.2], [x, y - r * 1.72, r * .30, 1.5]] : [[x, y, r * .90, 1 + .14 * f(2)], ...(r > 2 ? [[x + Math.cos(a) * r * .44, y + Math.abs(Math.sin(a)) * r * .5, r * (.50 + .20 * f(3)), 1.05]] : []), ...(r > 5 ? [[x + Math.cos(a + 2.6) * r * .50, y + Math.sin(a + 2.6) * r * .40, r * (.34 + .20 * f(4)), 1]] : [])];
      return dropSprite({ x, y, r, blobs: b, kind, zoom: .80 + f(5) * .4, jit: f(6) - .5 }, { q }, { vx: G.W * .5, s: 1.6 }, lenses(ROAD.img));
    }
    // everything a drop on the glass must keep away from: figures, water, the measures, the pane of earlier years
    function keepOut() {
      const boxes = G.labels.map(l => [l.x - (l.dot ? 46 : 4), l.y - 2, l.w + (l.dot ? 50 : 8), l.h + 4]); if (G.note) boxes.push([G.note[0], G.note[1] - 2, G.note[2], 36]); if (G.rule) boxes.push([G.rule[0], G.rule[1] - 4, G.rule[2], 24]); if (G.key) boxes.push([G.key.x - 34, G.key.y - 6, G.key.w + G.key.cap + 44, G.key.h + 12]); if (G.pane) boxes.push([G.pane[0], G.pane[1], G.pane[2] - G.pane[0], G.sill - G.pane[1]]); boxes.push([0, G.pcdBox[1], G.W, G.H]);
      return (X, Y, m) => { for (let i = 0; i < 8; i++) { const a = X + Math.cos(i * .785) * m * .7, b = Y + Math.sin(i * .785) * m * .7; if (b > 0 && b < G.H && wetAt(a, b) > -m * .5) return false; } if (Y > 0 && Y < G.H && wetAt(X, Y) > -m) return false; for (const [a, b, c, d] of boxes) if (X > a - m && X < a + c + m && Y > b - m && Y < b + d + m) return false; return true; };
    }
    // where the street stands behind the river: its far end in the widest open space between the pools
    function street() {
      if (G.st) return G.st; const foot = G.phone ? G.pcdBox[1] : G.sill; if (G.phone) return G.st = { vx: G.W * .30, hy: foot - 150, s: .95 };
      const iv = Object.values(G.pools).map(p => [p.b[0], p.b[2]]).concat(G.labels.filter(l => l.mid && !l.wet).map(l => [l.x, l.x + l.w])).sort((a, b) => a[0] - b[0]); let best = [G.W * .5, 0], end = iv.length ? iv[0][1] : 0; for (const [a, b] of iv) { const mid = (a + end) / 2, w = (a - end) * (mid > G.W * .28 && mid < G.W * .80 ? 1 : .2); if (w > best[1]) best = [mid, w]; end = Math.max(end, b); }
      const vx = best[0]; return G.st = { vx, hy: foot - 122, s: Math.max(1, vx / PLATE.vx, (G.W - vx) / (PLATE.w - PLATE.vx)) };
    }
    const lampsOver = () => { const { vx, s } = street(); return G.phone ? [G.W * .34, G.H * .10, 90, 1, G.W * .40, G.H * .45, 100, .9, G.W * .30, G.H * .80, 90, .8, 0, 0, 1, 0] : [G.W * .075, 90, G.W * .085, .95, G.W * .285, 100, G.W * .075, .85, vx - 60 * s, 100, G.W * .07, .9, G.W * .80, 90, G.W * .09, .8]; };
    // the night beyond the glass, far out of focus: hills, trees and the wet road with every light out (amber means waiting here, so no lamp may stand between the pools)
    function night(x, foot) {
      const { vx, hy, s } = street(), W = G.W, k = 4, w = Math.ceil(W / k), top = hy - PLATE.hy * s, h = Math.ceil((PLATE.h * s) / k), half = mk(PLATE.w / 2, PLATE.h / 2), hx = half.getContext("2d"), m = mk(w, h), y = m.getContext("2d", { willReadFrequently: true }), H0 = G.H + TOP;
      let g = x.createLinearGradient(0, -TOP, 0, G.H); for (const [u, a] of [[0, 0], [.16, .34], [.5, .50], [.86, .44], [1, .20]]) g.addColorStop(u, css(C.glass, a)); x.fillStyle = g; x.fillRect(0, -TOP, W, H0);
      hx.imageSmoothingQuality = y.imageSmoothingQuality = "high"; hx.drawImage(ROAD.img, 0, 0, half.width, half.height); y.drawImage(half, (vx - PLATE.vx * s) / k, 0, PLATE.w * s / k, PLATE.h * s / k);
      const im = y.getImageData(0, 0, w, h), n = w * h, mask = new Float32Array(n), shade = new Float32Array(n);
      for (const l of G.labels.concat(G.rule ? [{ x: G.rule[0], y: G.rule[1], w: G.rule[2], h: 20 }] : [])) { if (l.wet) continue; for (let j = Math.max(0, (l.y - 12 - top) / k | 0); j < Math.min(h, (l.y + l.h + 10 - top) / k); j++) for (let i = Math.max(0, (l.x - 16) / k | 0); i < Math.min(w, (l.x + l.w + 16) / k); i++) shade[j * w + i] = 1; } const sh = blur(shade, w, h, 5, 2);
      for (let j = 0; j < h; j++) { const Y = top + j * k, a = smooth(top + 10, hy - 30, Y) * (G.phone ? .8 * (1 - smooth(foot - 46, foot - 2, Y)) : 1 - .55 * smooth(foot, G.H, Y)); for (let i = 0; i < w; i++) mask[j * w + i] = a * (1 - .74 * sh[j * w + i]); }
      for (let c = 0; c < 3; c++) { const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = im.data[i * 4 + c]; const near = blur(f, w, h, 3); for (let i = 0; i < n; i++) im.data[i * 4 + c] = near[i]; } for (let i = 0; i < n; i++) { const d = im.data, o = i * 4, b = Math.min(d[o + 2], 96); d[o + 2] = b; d[o] = Math.min(d[o], b * .36); d[o + 1] = Math.min(d[o + 1], b * .56); d[o + 3] = 255 * .34 * mask[i]; } y.putImageData(im, 0, 0);
      x.save(); x.imageSmoothingQuality = "high"; x.drawImage(m, 0, top, w * k, h * k); x.restore();
    }
    // light the pools let through onto the wet road they stand over, drawn long towards us
    function sheen(x, foot) {
      x.save(); x.globalCompositeOperation = "lighter"; const r = rng(31);
      for (const k in G.pools) { if (k === "carry" || k === "unpaid" && !G.phone && G.pools[k].b[3] < foot - 40) continue; const b = G.pools[k].b, w = b[2] - b[0], cx = (b[0] + b[2]) / 2, c = C.pool[k], ph = G.phone; if (ph && w < 40) continue;
        x.save(); x.translate(cx, b[3] + 2); x.scale(1, (ph ? 16 : 30) / (w * .62)); x.fillStyle = glow(x, 0, 0, w * .62, c, k === "suCut" ? .14 : .19); x.fillRect(-w, 0, 2 * w, w); x.restore();
        if (!ph) for (let i = 0; i < 9; i++) { const X = cx + (r() - .5) * w * .72, q = 3 + 9 * r(), L = (G.H - b[3]) * (.5 + .5 * r()), a = (k === "suCut" ? .05 : .10) * (.4 + .6 * r()); x.save(); x.translate(X, b[3] + 6 + L * .42); x.scale(1, L * .6 / q); x.fillStyle = glow(x, 0, 0, q, c, a); x.fillRect(-q, -q, 2 * q, 2 * q); x.restore(); } }
      // the picture ends in the page, never on a line
      x.globalCompositeOperation = "destination-out"; const g = x.createLinearGradient(0, G.H - 30, 0, G.H); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(0,0,0,${smooth(0, 1, i / 6).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, G.H - 30, G.W, 30);
      x.restore();
    }
    // a handful of drops on the dry glass, in small companies; nothing scattered evenly
    function drops(x, foot, clear) {
      const r = rng(G.phone ? 12 : 58), out = [], big = G.phone ? [7, 5, 4.2] : [15, 10.5, 8.5, 7, 6, 5.2, 4.6], put = (a, b, R) => { const d = spriteAt(a, b, R, R > 14 ? "hero" : "drop", r()); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = d.a; x.drawImage(d.c, d.x, d.y + Math.round(TOP * G.q)); x.restore(); out.push([a, b, R]); };
      const ok = (a, b, R, m) => a > R + 8 && a < G.W - R - 8 && b > 8 && b < foot - R - 14 && clear(a, b, R + m) && out.every(o => Math.hypot(o[0] - a, o[1] - b) > (o[2] + R) * 1.25 + 3);
      for (const R of big) for (let i = 0; i < 90; i++) { const a = r() * G.W, b = lerp(.30, 1, r()) * foot; if (ok(a, b, R, R > 8 ? 13 : 10) && out.every(o => Math.hypot(o[0] - a, o[1] - b) > (G.phone ? 60 : 105))) { put(a, b, R); break; } }
      if (!G.phone) for (let i = 0; i < 200; i++) { const a = r() * G.W, L = 70 + 50 * r(), b = lerp(.5, .95, r()) * foot; let free = ok(a, b, 7, 12); for (let y = b; free && y > b - L; y -= 8) free = clear(a, y, 9) && y > 100 && out.every(o => Math.hypot(o[0] - a, o[1] - y) > o[2] + 14); if (!free) continue;      // one has run down the glass and left its track
        const at = y => a + 1.8 * Math.sin((b - y) / 19) * Math.min(1, (b - y) / 26), d = spriteAt(a, b, 6.4, "head", .3); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(d.c, d.x, d.y + Math.round(TOP * G.q)); for (let y = b - 17; y > b - L; ) { const f = 1 - (b - y) / L, R = .7 + 1.1 * f * r() + .3; const e = spriteAt(at(y), y, R, "trail", r()); x.globalAlpha = clamp(f * 1.2, .15, .9); x.drawImage(e.c, e.x, e.y + Math.round(TOP * G.q)); y -= R * 3 + 2 + 7 * r(); } x.restore(); out.push([a, b, 6.4]); for (let y = b - 24; y > b - L; y -= 24) out.push([a, y, 1]); break; }
      const lead = out.filter(o => o[2] > 3); for (const o of lead) for (let i = 0, n = 2 + r() * 2 | 0; i < n * 3 && n; i++) { const t = r() * TAU, l = o[2] * (1.8 + 3 * r()) + 6, a = o[0] + Math.cos(t) * l, b = o[1] + Math.sin(t) * l * .8, R = 1.1 + 1.5 * r() * r(); if (ok(a, b, R, 5)) { put(a, b, R); if (out.length - lead.length > lead.length * 2.4) break; } }
      return lead.filter(o => o[2] < 9);
    }
    function still() {
      const q = G.q, w = Math.round(G.W * q), h = Math.round(G.H * q); cTop.rim = 0; for (const c of [cLand, cTop]) { c.width = w; c.height = Math.round((G.H + TOP) * q); } const x = cLand.getContext("2d"), t = cTop.getContext("2d"); x.scale(q, q); t.scale(q, q); x.translate(0, TOP); t.translate(0, TOP); x.lineCap = t.lineCap = "round";
      const foot = G.phone ? G.pcdBox[1] : G.sill, clear = keepOut(); night(x, foot);
      // the other pane: earlier years lie behind their own window bar
      const sill = G.phone ? 0 : G.sill; let g;
      if (G.pane) { const [a, b, c, d] = G.pane, e = sill || d; g = x.createLinearGradient(0, b, 0, e); g.addColorStop(0, "rgba(120,170,255,.13)"); g.addColorStop(1, "rgba(120,170,255,.05)"); x.fillStyle = g; x.fillRect(a, b, c - a, e - b); const B = 7, bar = (i, p) => { p.moveTo(a + i, e); p.lineTo(a + i, b + i); p.lineTo(c - i, b + i); p.lineTo(c - i, e); }, f = new Path2D(), o = new Path2D(), n = new Path2D(); f.moveTo(a, e); f.lineTo(a, b); f.lineTo(c, b); f.lineTo(c, e); f.lineTo(c - B, e); f.lineTo(c - B, b + B); f.lineTo(a + B, b + B); f.lineTo(a + B, e); f.closePath(); x.fillStyle = "#122A5A"; x.fill(f); bar(.5, o); bar(B - .5, n); x.lineWidth = 1; g = x.createLinearGradient(0, b, 0, e); g.addColorStop(0, "rgba(170,206,255,.75)"); g.addColorStop(1, "rgba(170,206,255,.40)"); x.strokeStyle = g; x.stroke(o); x.strokeStyle = "rgba(255,206,150,.20)"; x.stroke(n); }
      if (G.shoreY) { g = x.createLinearGradient(G.shoreX, 0, G.W, 0); g.addColorStop(0, "rgba(178,204,236,0)"); g.addColorStop(.18, "rgba(178,204,236,.42)"); g.addColorStop(1, "rgba(178,204,236,.26)"); x.fillStyle = g; x.fillRect(G.shoreX, G.shoreY, G.W - G.shoreX, 1); }
      if (sill) { g = x.createLinearGradient(0, sill, 0, sill + 14); g.addColorStop(0, "rgba(20,42,88,.95)"); g.addColorStop(1, "rgba(20,42,88,0)"); x.fillStyle = g; x.fillRect(0, sill, G.W, 14); g = x.createLinearGradient(0, 0, G.W, 0); for (const [u, a] of [[0, .10], [.3, .34], [.8, .26], [1, .10]]) g.addColorStop(u, `rgba(150,196,255,${a * 1.7})`); x.fillStyle = g; x.fillRect(0, sill, G.W, 1); }
      sheen(x, foot); G.beads = drops(x, foot, clear);
      // the sill: one bead per project
      const pr = clamp(G.pitch * .27, 1.5, 3.1);
      G.lamps.forEach(([a, b], i) => { if (i < D.pcd) { const R = G.phone ? 7 : 11, c = C.teal; g = x.createRadialGradient(a, b, 0, a, b, R); g.addColorStop(0, css(c, .34)); g.addColorStop(.45, css(c, .09)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.fillRect(a - R, b - R, 2 * R, 2 * R); x.fillStyle = css(mixc(c, [255, 255, 255], .55)); x.beginPath(); x.arc(a, b, pr, 0, TAU); x.fill(); } else { x.fillStyle = "rgba(150,196,255,.20)"; x.beginPath(); x.arc(a, b, pr * .92, 0, TAU); x.fill(); x.strokeStyle = "rgba(170,206,255,.75)"; x.lineWidth = .8; x.beginPath(); x.arc(a, b, pr * .92, .1 * Math.PI, .9 * Math.PI); x.stroke(); } });
      if (G.key) { const k = G.key, cx = k.x + k.r, cy = k.y + k.r, a = Math.asin(Math.min(1, k.th / 2 / k.r)), ex = cx - Math.cos(a) * k.r, x0 = k.x - k.len; x.beginPath(); x.moveTo(x0, cy - k.th / 2); x.lineTo(ex, cy - k.th / 2); x.arc(cx, cy, k.r, Math.PI + a, Math.PI - a + TAU); x.lineTo(x0, cy + k.th / 2); g = x.createLinearGradient(x0, 0, x0 + k.len + k.r, 0); g.addColorStop(0, "rgba(190,208,232,0)"); g.addColorStop(1, "rgba(190,208,232,.20)"); x.fillStyle = g; x.fill(); g = x.createLinearGradient(x0, 0, x0 + k.len, 0); g.addColorStop(0, "rgba(214,226,242,0)"); g.addColorStop(1, "rgba(214,226,242,.75)"); x.strokeStyle = g; x.lineWidth = 1; x.stroke(); }
      // over the water: a hairline where each figure measures it, and the strand added after the plan
      for (const m of G.gauges) { if (m.b - m.a < 2) continue; const a = G.at(m.t, m.a - 5), b = G.at(m.t, m.b + 5); g = t.createLinearGradient(a[0], a[1], b[0], b[1]); const c = [240, 247, 255]; g.addColorStop(0, css(c, .8)); g.addColorStop(.22, css(c, .30)); g.addColorStop(.78, css(c, .30)); g.addColorStop(1, css(c, .8)); tracePoly(t, [a, b]); t.lineWidth = 1; t.strokeStyle = g; t.stroke(); }
      for (const r of G.routes) if (r.split != null && r.w < 5) { const i = Math.max(1, r.p.findIndex(p => p[G.phone ? 1 : 0] >= r.split)), P = r.p.slice(i), e = P[P.length - 1], w = Math.max(1.7, r.w); if (P.length < 3) continue; g = t.createLinearGradient(P[0][0], P[0][1], e[0], e[1]); const c = mixc(C.pool[r.k], [255, 236, 200], .30); g.addColorStop(0, css(trunkColour(r.split), 0)); g.addColorStop(.12, css(trunkColour(r.split), .85)); g.addColorStop(.42, css(c, .9)); g.addColorStop(.9, css(c, .9)); g.addColorStop(1, css(c, 0)); tracePoly(t, P); t.lineWidth = w * .72; t.strokeStyle = g; t.stroke(); }      // a thread of water, too thin for the shader to draw without steps
      if (G.nonB && G.nonBw <= 7) { const b = G.nonB, s = b[0], e = b[b.length - 1]; g = t.createLinearGradient(s[0], s[1], e[0], e[1]); g.addColorStop(0, css(C.nb, 0)); g.addColorStop(.16, css(C.nb, .95)); g.addColorStop(.86, css(C.nb, .95)); g.addColorStop(1, css(C.nb, 0)); tracePoly(t, b); t.lineWidth = Math.max(1.4, G.nonBw); t.strokeStyle = g; t.stroke(); }
    }
    let lamp, gl, scale = 1;
    function dry2d() {                                            // no WebGL2: a still painting of the same water
      const q = Math.min(G.q, 1), w = Math.round(G.W * q), h = Math.round(G.H * q); cWater.width = w; cWater.height = h; cWater.style.top = 0; cWater.style.height = "100%"; const x = cWater.getContext("2d"), im = x.createImageData(w, h), d = im.data, { S4, w: W } = scene;
      for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = (Math.min(G.H - 1, y / q | 0) * W + Math.min(W - 1, X / q | 0)) * 4, sd = S4[i], o = (y * w + X) * 4; if (sd < -1) continue; const l = ((y / q / 4 | 0) * lamp.w + (X / q / 4 | 0)) * 4, dn = clamp(S4[i + 2] * .5 + .5), k = .16 + .55 * Math.exp(-Math.max(0, sd) / 16) * (.25 + .75 * dn) + .5 * Math.exp(-Math.pow(sd - 2.4, 2) / 4) * dn; for (let c = 0; c < 3; c++) d[o + c] = lamp.d[l + c] * k + [3, 5, 10][c]; d[o + 3] = clamp(sd + .5) * 255; } x.putImageData(im, 0, 0);
    }
    function paint() {
      if (!ROAD) setRoad(null); TOP = G.phone ? 100 : 46; G.q = Math.min(window.devicePixelRatio || 1, 2); lamp = lampLight(); still(); veilCache = {}; const { w, h, S4, f4, fw, fh } = scene;
      if (gl === undefined) { try { gl = water(cWater); } catch (e) { console.warn(e); gl = null; } if (gl) { on(cWater, "webglcontextlost", e => { e.preventDefault(); cWater.style.visibility = "hidden"; }); on(cWater, "webglcontextrestored", () => { if (dead) return; cWater.style.visibility = ""; gl = undefined; paint(); if (reduced) draw(0); else play(); }); } }
      if (!gl) { dry2d(); return; } gl.half("tS", w, h, S4); gl.half("tF", fw, fh, f4); gl.bytes("tC", lamp.w, lamp.h, lamp.d); gl.bytes("tR", field.gw, field.gh, field.nrm); gl.bytes("tP", 1024, 192, ROAD.d, 0, 1); fit();
      const P = ["suCut", "remaining", "approvedNotReleased", "unpaid", "carry"].map(k => { const p = G.pools[k]; return p ? [(p.b[0] + p.b[2]) / 2, (p.b[1] + p.b[3]) / 2, (p.b[2] - p.b[0]) / 2, (p.b[3] - p.b[1]) / 2] : [0, 0, 0, 0]; }).flat(); base0 = { uSize: [w, h], uTop: TOP, uRim: 0, uDry: 0, uPhone: G.phone ? 1 : 0, uGold: (([a, b]) => [(a + b) / 2, (b - a) * .42])(goldEnd()), uPool: new Float32Array(P), uLamp: new Float32Array(lampsOver()) };
    }
    let base0 = {};
    function edges() {                                            // where the water is drawn softer than the screen, its edges are painted once at full sharpness and laid over it
const q = Math.min(window.devicePixelRatio || 1, 2); base0.uDry = 0; if (!gl || scale >= q * .85) return; if (cTop.rim) { base0.uDry = 1; return; } cTop.rim = 1; const w = Math.round(G.W * q), h = Math.round((G.H + TOP) * q), s = scale;
      gl.size(w, h); gl.draw({ ...base0, uPx: 1 / q, uT: 24, uFront: 1e6, uPar: [0, 0], uRing: new Float32Array(RINGS * 4), uRim: 1 }); const x = cTop.getContext("2d"); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "destination-over"; x.drawImage(cWater, 0, 0, w, h, 0, 0, cTop.width, cTop.height); x.restore(); scale = s; gl.size(Math.round(G.W * s), Math.round((G.H + TOP) * s)); base0.uDry = 1;
    }
    function fit() { const cap = Math.min(window.devicePixelRatio || 1, 2), budget = HQ ? 9e6 : G.phone ? 1.0e6 : 2.6e6; scale = Math.min(cap, Math.sqrt(budget / G.W / (G.H + TOP))); if (gl.soft && !HQ) scale = Math.min(scale, G.phone ? .7 : .8); if (!HQ) scale *= [1, .78, .62][gear]; gl.size(Math.round(G.W * scale), Math.round((G.H + TOP) * scale)); }
    // ---------- text ----------
    let btns = {};
    function labels() {
      el.querySelectorAll(".c-river-l").forEach(n => n.remove()); btns = {};
      const order = ["su", "suCut", "df", "remaining", "approved", "budgeted", "nonBudgeted", "approvedNotReleased", "released", "releasedEarly", "unpaid", "paid", "carry", "pcd"];
      G.labels.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)).forEach(l => {
        const b = document.createElement("button"); b.type = "button"; b.dataset.k = l.k; b.className = "c-river-l" + (l.mid ? " mid" : "") + (l.wet ? " wet" : "") + (l.onflow ? " flow" : "") + (l.row ? " flat" : "") + (l.small ? " sm" : "") + (l.stack ? " stack" : "") + (first && !reduced ? "" : " in");
        b.style.cssText = `left:${l.x}px;top:${l.y}px;width:${l.w}px;${l.mid || l.row ? `min-height:${l.h}px` : "min-height:44px"}`; const [t, s, c, v] = TXT[l.k];
        b.innerHTML = (l.n ? `<span class="n${l.dot ? " dot" : ""}"${l.tone ? ` style="color:var(--${c}T,var(--ink))"` : l.dot ? ` style="--dot:var(--${l.dot})"` : ""}>${l.n}</span>` : "") + (l.f ? `<b${l.fs ? ` style="font-size:${l.fs}px"` : ""}>${l.f}${l.rate ? `<span class="r">${l.rate}</span>` : ""}</b>` : "") + (l.s ? `<i>${l.s}</i>` : "");
        b.setAttribute("aria-label", `${t}${l.k in AMT ? ", PKR " + F(AMT[l.k]).replace("M", " million") : `, ${num(D.pcd)} of ${n(D.projects)}`}. ${s} ${v || "View projects"}.`);
        el.appendChild(b); btns[l.k] = b;
      });
      const k = G.key; key.hidden = !k; if (k) { key.style.cssText = `left:${k.inside ? k.x : k.x + 2 * k.r + 8}px;top:${k.y + k.h / 2 - 17}px;width:${k.inside ? 2 * k.r : k.cap}px;text-align:${k.inside ? "center" : "left"};line-height:17px`; key.innerHTML = `<b>${k.amt}M</b><br>to scale`; } if (G.rule) { const m = G.rule; key.hidden = false; key.className = "c-river-key say"; key.style.cssText = `left:${m[0]}px;top:${m[1]}px;width:${m[2]}px;text-align:right`; key.textContent = KEY; } else key.className = "c-river-key"; note.hidden = !G.note; if (G.note) { const m = G.note; note.style.cssText = `left:${m[0]}px;top:${m[1]}px;width:${m[2]}px;white-space:nowrap;text-align:center`; note.innerHTML = m[3]; } if (!first || reduced) { key.classList.add("in"); note.classList.add("in"); }
      if (G.phone) btns.pcd.style.alignContent = "flex-start";
    }

    // ---------- focus: light one thing, let the rest recede ----------
    let veilCache = {}, vi = 0;
    function regionPaths(k) { const r = n => G.routes.find(r => r.k === n), out = []; if (G.spans[k]) out.push(["fill", G.spans[k]]); if (k === "paid" && G.phone && r("paid")) { const p = r("paid").p; out.push(["line", p.slice(p.findIndex(q => q[1] > G.Q.pa[0])), r("paid").w]); } if (G.pools[k]) { out.push(["fill", G.pools[k].p]); const ax = G.phone ? 1 : 0; for (const q of G.routes) if (q.k === k && q.split != null) out.push(["line", q.p.slice(Math.max(0, q.p.findIndex(p => p[ax] >= q.split))), q.w]); } if (k === "releasedEarly") { const ax = G.phone ? 1 : 0; for (const q of G.routes) if (q.k === k) { const e = q.p.findIndex(p => p[ax] > G.Q.join + 2); out.push(["line", q.p.slice(2, e < 0 ? undefined : e), q.w]); } } if (k === "nonBudgeted" && G.nonB) out.push(["line", G.nonB, Math.max(5, G.nonBw)]); return out; }
    function veil(k) {
      if (veilCache[k]) return veilCache[k]; const s = .34, c = mk(G.W * s, G.H * s), x = c.getContext("2d"); { const g = x.createLinearGradient(0, 0, 0, c.height), a = .58; g.addColorStop(0, css(C.glass, 0)); g.addColorStop(.05, css(C.glass, a)); g.addColorStop(.90, css(C.glass, a)); g.addColorStop(1, css(C.glass, 0)); x.fillStyle = g; } x.fillRect(0, 0, c.width, c.height); x.scale(s, s); x.globalCompositeOperation = "destination-out"; x.lineJoin = "round"; x.fillStyle = x.strokeStyle = "#000";
      const ax = G.phone ? 1 : 0, span = k, feather = (a, b, f0, f1) => { const g = ax ? x.createLinearGradient(0, a, 0, b) : x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(clamp(f0 / (b - a), .001, .49), "#000"); g.addColorStop(1 - clamp(f1 / (b - a), .001, .49), "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); return g; };
      for (const [t, p, w] of regionPaths(k)) {                 // lit parts fade in and out along the current, so nothing looks cut
        if (t === "fill") { const b = bbox(p), sp = p === G.spans[span], f = G.phone ? 34 : 64; x.fillStyle = x.strokeStyle = sp ? feather(b[ax], b[ax + 2], b[ax] < 0 ? 1 : f, b[ax + 2] > (ax ? G.H : G.W) ? 1 : f) : "#000"; tracePoly(x, p, 1); x.fill(); x.lineWidth = 5; x.stroke(); }
        else { const a = p[0], e = p[p.length - 1], along = Math.min(70, p.length * 1.4), g = k === "nonBudgeted" ? "#000" : (() => { const q = p[Math.min(p.length - 1, along / 4 | 0)], g = x.createLinearGradient(a[0], a[1], q[0], q[1]); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "#000"); return g; })(); x.strokeStyle = g; tracePoly(x, p); x.lineWidth = w + 6; x.stroke(); }
      }
      if (k === "pcd") { const b = G.pcdBox; x.fillStyle = "rgba(0,0,0,.24)"; for (let i = 0; i < 8; i++) x.fillRect(b[0] - 8 + i * 1.5, b[1] - 4 + i * 1.5, b[2] + 16 - i * 3, b[3] + 8 - i * 3); } return veilCache[k] = c;
    }
    // the one sentence line: at rest it states the year, on a part it explains that part
    function say(k) {
      const ph = G && G.phone, touch = k && touchSel, dot = c => `<i class="c-river-dot" style="--dot:var(--${c})"></i>`; bBack.hidden = !open; head.classList.toggle("busy", !!k || !!open); head.classList.toggle("op", !!open);
      if (open) {
        const o = open, d = o.sel, t = TXT[o.k]; hR.hidden = true; head.classList.toggle("sel", !!(d && ph)); bGo.hidden = false; bGo.textContent = d && touchSel ? "Open project" : "View projects"; hT.innerHTML = d ? esc(nameOf(d)) : ph ? t[0] : `${t[0]} <b>${F(AMT[o.k])}</b>`;
        hP.innerHTML = d ? about(d) : ph ? `${F(AMT[o.k])}<br>${many(o.rows.length)}` : `${many(o.rows.length)}. Each drop is one project and its area is the amount${o.z === 1 ? "" : `, ${scaleSay(o.z)}`}.`; dock(); return;
      }
      hT.innerHTML = k ? `${TXT[k][0]}${!ph && k in AMT ? ` <b>${F(AMT[k])}</b>` : ""}` : ph ? "From request to payment" : "This year\u2019s budget, from request to payment"; hR.hidden = ph || !k || G.W < 1100; hR.textContent = k ? OPENS(D, k) ? `Click to see its ${many(rowsOf(D, k).length)}` : `Click to ${(TXT[k][3] || "View projects").toLowerCase()}` : ""; bGo.hidden = !touch; if (touch) { bGo.textContent = TXT[k][3] || "View projects"; bGo.removeAttribute("aria-label"); }
      const paid = V0.df > 0 ? `${V0.paid > .05 ? F(V0.paid) : "Nothing"} of the ${F(V0.df)} recommended is paid${V0.paid > .05 ? "" : " yet"}.` : "Nothing has been recommended yet.", wait = [[V0.remaining, "approval"], [V0.anr, "release"], [V0.unpaid, "payment"]].filter(w => w[0] > .05);
      hP.innerHTML = k ? ph ? SHORT[k] || TXT[k][1] : TXT[k][1] : `${paid} ${wait.length ? ph ? `<br>${dot("wait")}Waiting: ${wait.map(w => `<span style="white-space:nowrap"><b>${F(w[0])}</b> for ${w[1]}</span>`).join(", ")}.` : `<span style="margin-left:6px"></span>${dot("wait")}Amber waits for ${wait.map(w => w[1]).join(", ").replace(/, (?=[^,]*$)/, " or ")}.` : ""}`; dock();
    }
    const scaleSay = z => z === 1 ? "at the same scale as the pools" : z > 1 ? `drawn ${z} times larger than the pools` : "drawn smaller than the pools";
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), nameOf = d => d.row.p[7] || `Project ${d.row.p[0]}`, stageOf = p => ({ N: "PDD not submitted", I: "identified", D: "DF review", E: "ED review", M: "MT review", A: "approved", C: "closed" }[p[1]] || "not approved");
    function about(d) {
      const p = d.row.p, a = F(d.a); if (G.phone) return open.k === "remaining" ? `${a} recommended` : open.k === "unpaid" ? p[6] > 1e-6 ? `${a} of ${F(p[5])} unpaid` : `${a}, all unpaid` : `${a} to be released`; if (open.k === "remaining") return `${a} recommended, ${p[1] === "N" ? "PDD not submitted yet" : p[1] === "I" ? "not yet in review" : `now in ${stageOf(p)}`}.${p[5] > 1e-6 ? ` ${F(p[5])} was released early.` : ""}`;
      if (open.k === "unpaid") return `${a} still to be paid${p[6] > 1e-6 ? ` out of ${F(p[5])} released` : ", nothing paid yet"}.${isOk(p) ? "" : " The project is not approved yet."}`; return `${a} still to be released${p[5] > 1e-6 ? ` out of ${F(p[4])} approved` : ", nothing released yet"}.`;
    }
    // on a phone the sentence keeps to the edge of what is on screen while something is selected, so the answer is never scrolled away
    function dock() {
      const need = G && G.phone && (open || (hot && touchSel)); let off = 0;
      if (need) {
        const r = box.getBoundingClientRect(), hh = head.offsetHeight, x = r.left + r.width / 2, inside = y => { const t = document.elementFromPoint(x, y); return t && box.contains(t); }; let y0 = Math.max(1, r.top + 1), y1 = Math.min(window.innerHeight - 2, r.bottom - 2); while (y0 < y1 && !inside(y0)) y0 += 6; while (y1 > y0 && !inside(y1)) y1 -= 6;
        off = y0 - r.top < 8 ? 0 : clamp(y0 - r.top, 0, r.height - hh); if (off && !open) { const l = G.labels.find(l => l.k === hot); if (l && l.y + hh < off + hh + 6 && l.y + l.h + hh > off - 6) off = clamp(y1 - r.top - hh, 0, r.height - hh); }
      }
      head.style.transform = off ? `translateY(${Math.round(off)}px)` : ""; head.classList.toggle("float", !!off);
    }

    // ---------- a pool opened into its projects ----------
    let open = null;
    function drawSheet() {
      const s = .25, x = sheet.getContext("2d"), o = open; sheet.width = Math.ceil(G.W * s); sheet.height = Math.ceil(G.H * s); x.scale(s, s); if (G.phone) { x.fillStyle = css(C.glass); x.fillRect(0, 0, G.W + 8, G.H + 8); return; }
      const g = x.createLinearGradient(0, 0, 0, G.H), y = v => clamp(v / G.H), a = .5, b = .93; g.addColorStop(0, css(C.glass, a * .6)); g.addColorStop(y(86), css(C.glass, a)); g.addColorStop(y(Math.max(90, o.top - 34)), css(C.glass, a + .1)); g.addColorStop(y(Math.max(92, o.top + 6)), css(C.glass, b)); g.addColorStop(y(G.sill - 6), css(C.glass, b)); g.addColorStop(y(G.sill + 10), css(C.glass, a)); g.addColorStop(1, css(C.glass, a)); x.fillStyle = g; x.fillRect(0, 0, G.W + 8, G.H + 8);
      if (G.pools[o.k].b[1] < 80) { x.fillStyle = x.strokeStyle = css(C.glass, .86); x.lineWidth = 10; x.lineJoin = "round"; tracePoly(x, G.pools[o.k].p, 1); x.fill(); x.stroke(); }      // the opened pool has run dry
    }
    const darkInk = () => "#FFF6E6";
    function sprite(d) {                                          // one drop of lamplit water: dark amber through the middle, light gathered below, the city upside down in it
      const q = Math.min(2, window.devicePixelRatio || 1), r = d.r, m = 8, n = Math.ceil((2 * r + 2 * m) * q), c = mk(n, n), x = c.getContext("2d"), k = r + m, w = C.wait; x.scale(q, q); let g; const disc = (R = r) => { x.beginPath(); x.arc(k, k, R, 0, TAU); };
      g = x.createRadialGradient(k, k + 1.5, r * .8, k, k + 1.5, r + 6); g.addColorStop(0, css(w, .34)); g.addColorStop(1, css(w, 0)); x.fillStyle = g; x.fillRect(0, 0, 2 * k, 2 * k);
      g = x.createLinearGradient(0, k - r, 0, k + r); g.addColorStop(0, "#1B0E05"); g.addColorStop(.42, "#3A1D07"); g.addColorStop(.74, "#6B370A"); g.addColorStop(1, "#C4731B"); x.fillStyle = g; disc(); x.fill();
      if (r > 7) { x.save(); disc(); x.clip(); x.globalCompositeOperation = "lighter"; const sx = 250 + (d.row.p[0] * 37.3) % 150; x.globalAlpha = .40; x.translate(k, k); x.scale(1, -1); x.drawImage(ROAD.c, sx, 18, 190, 174, -r, -r, 2 * r, 2 * r); x.setTransform(q, 0, 0, q, 0, 0); x.globalAlpha = 1; g = x.createRadialGradient(k, k, 0, k, k, r * .86); g.addColorStop(0, "rgba(34,16,4,.84)"); g.addColorStop(.6, "rgba(34,16,4,.66)"); g.addColorStop(1, "rgba(34,16,4,0)"); x.globalCompositeOperation = "source-over"; x.fillStyle = g; x.fillRect(0, 0, 2 * k, 2 * k); x.restore(); }
      x.save(); disc(); x.clip(); g = x.createRadialGradient(k, k - r * .30, r * .78, k, k - r * .15, r * 1.16); g.addColorStop(0, css(w, 0)); g.addColorStop(.7, css(w, .5)); g.addColorStop(1, "rgba(255,226,170,.95)"); x.fillStyle = g; x.fillRect(0, 0, 2 * k, 2 * k); x.restore();
      g = x.createLinearGradient(0, k - r, 0, k + r); g.addColorStop(0, "rgba(255,232,200,.42)"); g.addColorStop(.45, "rgba(255,190,110,.16)"); g.addColorStop(1, "rgba(255,226,170,.9)"); x.strokeStyle = g; x.lineWidth = Math.min(1.2, r * .2); disc(r - x.lineWidth / 2); x.stroke();
      if (r > 3) { const h = Math.min(r * .26, 7), hx = k - r * .44, hy = k - r * .56; g = x.createRadialGradient(hx, hy, 0, hx, hy, h); g.addColorStop(0, "rgba(255,250,240,.95)"); g.addColorStop(.3, "rgba(255,246,232,.5)"); g.addColorStop(1, "rgba(255,246,232,0)"); x.fillStyle = g; x.fillRect(hx - h, hy - h, 2 * h, 2 * h); }
      const f = F(d.a), font = (z, wt) => { x.font = `${wt} ${z}px ${sans}`; }; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = darkInk();
      if (r >= 40) {                                              // room for the name as well
        font(12, 500); const words = nameOf(d).split(/\s+/), lines = [], max = r * 1.62; let l = ""; for (const wd of words) { const t = l ? l + " " + wd : wd; if (x.measureText(t).width <= max || !l) l = t; else { lines.push(l); l = wd; } } lines.push(l); const n = r > 52 ? 3 : 2, cut = lines.length > n; lines.length = Math.min(n, lines.length); lines.forEach((t, i) => { if ((cut && i === n - 1) || x.measureText(t).width > max) { while (t.length > 1 && x.measureText(t + "\u2026").width > max) t = t.slice(0, -1); lines[i] = t.trim() + "\u2026"; } });
        font(r > 52 ? 18 : 16, 650); const top = k - (lines.length * 14.5) / 2 + 3; x.fillText(f, k, top); font(12, 500); x.globalAlpha = .94; lines.forEach((t, i) => x.fillText(t, k, top + 17 + i * 14.5)); x.globalAlpha = 1;
      } else if (r >= 17.5) { const t = r >= 23 ? f : f.replace("M", ""), z = r >= 30 ? 15 : r >= 23 ? 13 : 12; font(z, 650); if (x.measureText(t).width < 2 * r - 6) x.fillText(t, k, k + z * .36); }
      d.img = c; d.m = k;
    }
    const inPool = (p, r) => { const b = bbox(p); for (let i = 0; i < 30; i++) { const x = lerp(b[0], b[2], r()), y = lerp(b[1], b[3], r()); tracePoly(hitCtx, p, 1); if (hitCtx.isPointInPath(x, y)) return [x, y]; } return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
    function openPool(k, how) {
      if (!OPENS(D, k) || !G.pools[k]) { openList(k); return; } const fast = reduced || how === "now"; focusOn(null); const o = open = parting(G, D, k, tw), r = rng(9), p = G.pools[k].p, c = G.pools[k].c; o.t = 0; o.how = how; o.sel = null; o.shut = 0;
      for (const d of o.discs) { const s = inPool(p, r); d.sx = lerp(c[0], s[0], .86); d.sy = lerp(c[1], s[1], .86); d.x = fast ? d.tx : d.sx; d.y = fast ? d.ty : d.sy; d.vx = d.vy = 0; d.s = fast ? 1 : 1 / Math.sqrt(Math.max(1, o.z)); d.wait = fast ? 0 : .05 + .16 * r() + .05 * d.g; d.ph = r() * TAU; d.px = d.py = 0; sprite(d); }
      glade.querySelectorAll(".c-river-g,.c-river-gn,.c-river-d,.c-river-chip").forEach(n => n.remove());
      o.groups.forEach((g, i) => { const n = document.createElement("div"); n.className = "c-river-g"; n.style.cssText = `left:${g.x}px;top:${g.y}px;width:${g.w}px;--d:${.12 + i * .06}s`; n.innerHTML = `<span>${g.name}</span><b>${F(g.sum)}</b><i>${many(g.n)}</i>`; glade.appendChild(n); });
      const gap = o.sum - AMT[k], differs = Math.abs(gap) >= .1; if (differs || G.phone) { const n = document.createElement("p"); n.className = "c-river-gn"; const x = Math.min(...o.groups.map(g => g.x)), x1 = Math.max(...o.groups.map(g => g.x + g.w)), wd = G.phone ? G.W - 28 : Math.max(560, x1 - x), l = G.phone ? 14 : clamp((x + x1 - wd) / 2, 14, G.W - wd - 14); n.style.cssText = `left:${l}px;width:${wd}px;top:${o.end + 4}px`;
        n.textContent = (G.phone ? `One drop is one project; its area is the amount, ${scaleSay(o.z)}. ` : "") + (!differs ? "" : k === "remaining" ? `The stages add up to ${F(o.sum)}, because approved projects were approved ${F(Math.abs(gap))} ${gap > 0 ? "above" : "below"} their DF amount.` : k === "unpaid" && gap > 0 ? `The projects add up to ${F(o.sum)}: ${F(gap)} more than released has been paid on others.` : `The projects add up to ${F(o.sum)}.`); glade.appendChild(n); o.note = n; }
      o.discs.forEach((d, i) => { const b = document.createElement("button"), z = Math.max(24, 2 * d.r); b.type = "button"; b.className = "c-river-d"; b.dataset.i = i; b.tabIndex = i ? -1 : 0; b.style.cssText = `left:${d.tx - z / 2}px;top:${d.ty - z / 2}px;width:${z}px;height:${z}px`; b.setAttribute("aria-label", `${nameOf(d)}, PKR ${F(d.a).replace("M", " million")}, ${o.groups[d.g].name}. Open project.`); glade.appendChild(b); d.b = b; });
      const chip = o.chip = document.createElement("div"); chip.className = "c-river-chip"; chip.setAttribute("aria-hidden", "true"); glade.appendChild(chip);
      const q = Math.min(2, window.devicePixelRatio || 1); cDisc.width = Math.round(G.W * q); cDisc.height = Math.round(G.H * q); drawSheet();
      for (const l of G.labels) { const b = btns[l.k]; b.tabIndex = -1; b.classList.toggle("gone", G.phone || l.k === k || (l.k !== "pcd" && l.y > 40)); b.classList.toggle("dim", true); } for (const t of [key, note]) t.classList.add("gone");
      box.classList.add("dusk"); glade.classList.add("on"); void glade.offsetWidth; glade.classList.add("in"); if (fast) for (const n of glade.querySelectorAll(".c-river-g,.c-river-gn,.sheet")) n.style.transitionDuration = n.style.transitionDelay = "0s"; say();
      if (how === "key") o.discs[0].b.focus({ preventScroll: true }); else if (how !== "now" || el.contains(document.activeElement)) glade.focus({ preventScroll: true });
      if (G.phone && how !== "now") { const t = box.getBoundingClientRect().top; if (t < 0) { box.style.scrollMarginTop = "72px"; box.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }); } }
      drawDiscs(0); play();
    }
    function closePool(how) {
      const o = open; if (!o || (o.shut && how !== "now")) return; const k = o.k; o.sel = null; o.chip.classList.remove("on"); const back = () => { for (const l of G.labels) { const b = btns[l.k]; b.removeAttribute("tabindex"); b.classList.remove("gone", "dim"); } for (const t of [key, note]) t.classList.remove("gone"); };
      box.classList.remove("dusk"); const finish = () => { if (open !== o) return; open = null; glade.classList.remove("on", "in"); cDisc.width = cDisc.height = 1; for (const c of cv) c.style.display = ""; for (const d of o.discs) d.img = null; };
      const phone = G.phone; for (const c of cv) c.style.display = ""; back(); if (how === "now" || reduced) { finish(); say(); if (how !== "now" && btns[k]) btns[k].focus({ preventScroll: true }); return; }
      o.shut = 1; o.t = 0; glade.classList.remove("in"); o.done = finish; open = null; say(); open = o; dock(); if (btns[k]) { btns[k].focus({ preventScroll: true }); if (phone) { const r = btns[k].getBoundingClientRect(); if (r.top < 90 || r.bottom > window.innerHeight - 90) btns[k].scrollIntoView({ block: "center", behavior: "smooth" }); } } play();
    }
    function drawDiscs(dt) {
      const o = open; if (!o) return false; const q = cDisc.width / G.W, x = cDisc.getContext("2d"), t = o.t += dt; let busy = false; const S0 = 1 / Math.sqrt(Math.max(1, o.z)), sel = o.sel; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cDisc.width, cDisc.height); if (o.shut && t > .46) { o.done(); return false; }
      const kS = o.shut ? 150 : 92, dS = o.shut ? 20 : 12.5, a = o.shut ? 1 - smooth(.2, .46, t) : smooth(0, .18, t + (reduced || o.how === "now" ? 1 : 0)), step = d => {
        const go = t >= d.wait || o.shut, gx = o.shut ? d.sx : go ? d.tx : d.sx, gy = o.shut ? d.sy : go ? d.ty : d.sy; let ax = 0, ay = 0; if (sel && d !== sel && !o.shut) { const dx = d.tx - sel.tx, dy = d.ty - sel.ty, l = Math.hypot(dx, dy) || 1, w = l - d.r - sel.r; if (w < 34) { const f = 5 * (1 - Math.max(0, w) / 34); ax = dx / l * f; ay = dy / l * f; } }
        if (dt) for (let n = 0; n < 2; n++) { const h = dt / 2; d.vx += ((gx + ax - d.x) * kS - d.vx * dS) * h; d.vy += ((gy + ay - d.y) * kS - d.vy * dS) * h; d.x += d.vx * h; d.y += d.vy * h; } else if (reduced || o.how === "now") { d.x = gx + ax; d.y = gy + ay; }
        d.s = dt ? lerp(d.s, o.shut ? S0 : go ? 1 : S0, 1 - Math.pow(.002, dt)) : reduced ? 1 : d.s; if (Math.abs(d.vx) + Math.abs(d.vy) > 1.2 || Math.abs(d.s - 1) > .004 || !go) busy = true; };
      const put = d => { const b = reduced ? 0 : smooth(.8, 2, t) * Math.min(1.3, 14 / d.r), X = d.x + Math.sin(clock * .8 + d.ph) * b, Y = d.y + Math.cos(clock * .66 + d.ph * 1.7) * b, w = d.img.width / Math.min(2, window.devicePixelRatio || 1) * d.s; x.drawImage(d.img, (X - d.m * d.s) * q, (Y - d.m * d.s) * q, w * q, w * q); d.X = X; d.Y = Y; };
      for (const d of o.discs) step(d); x.globalAlpha = a * (sel ? .7 : 1); for (const d of o.discs) if (d !== sel) put(d); x.globalAlpha = a; if (sel) { put(sel); x.setTransform(q, 0, 0, q, 0, 0); x.strokeStyle = css(C.ink); x.lineWidth = 2; x.beginPath(); x.arc(sel.X, sel.Y, sel.r + 3.5, 0, TAU); x.stroke(); }
      x.globalAlpha = 1; if (G.phone && !o.shut && t > .5 && cv[0].style.display !== "none") for (const c of cv) c.style.display = "none"; return busy;
    }
    const nearest = (x, y, reach) => { let b = null, m = reach; for (const d of open.discs) { const l = Math.hypot(d.tx - x, d.ty - y) - d.r; if (l < m) { m = l; b = d; } } return b; };
    function selectDisc(d, touch) {
      const o = open; if (!o || o.shut || (o.sel === d && touchSel === !!touch)) return; o.sel = d; o.busy = true; touchSel = !!touch; const c = o.chip; if (o.note) o.note.style.opacity = d && !G.phone ? 0 : ""; if (d && !G.phone) { c.textContent = `${nameOf(d)} \u00b7 ${F(d.a)}`; const w = c.offsetWidth; c.style.transform = `translate(${Math.round(clamp(d.tx - w / 2, 8, G.W - w - 8))}px,${Math.round(o.end + 1)}px)`; } c.classList.toggle("on", !!d && !G.phone); el.style.cursor = d ? "pointer" : ""; say(); if (reduced) drawDiscs(0);
    }
    function focusOn(k, touch) {
      if (open || (k === hot && !!touch === touchSel)) return; hot = k; touchSel = !!touch; box.classList.toggle("dusk", !!k && k !== "releasedEarly"); for (const n in btns) btns[n].classList.toggle("dim", !!k && n !== k && !(k === "approved" && /udgeted/.test(n))); el.style.cursor = k ? "pointer" : ""; key.classList.toggle("dim", !!k); note.classList.toggle("dim", !!k && k !== "carry");
      const a = veils[vi], b = veils[1 - vi]; a.classList.remove("on"); if (!k) { b.classList.remove("on"); say(); return; }
      const v = veil(k); b.width = v.width; b.height = v.height; b.getContext("2d").drawImage(v, 0, 0); b.classList.add("on"); vi = 1 - vi;
      say(k);
    }
    const hitCtx = mk(1, 1).getContext("2d");
    function pick(x, y) {
      const inLine = (p, w) => { hitCtx.lineWidth = w; tracePoly(hitCtx, p); return hitCtx.isPointInStroke(x, y); }, inPoly = p => { tracePoly(hitCtx, p, 1); return hitCtx.isPointInPath(x, y); };
      const pad = G.phone ? 22 : 12, ax = G.phone ? 1 : 0, b = G.pcdBox; if (x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]) return "pcd";
      for (const k in G.pools) if (inPoly(G.pools[k].p)) return k;
      for (const e of G.routes) if (e.k === "releasedEarly" && inLine(e.p.filter(p => p[ax] < G.Q.join - 6), pad)) return "releasedEarly";
      if (G.nonB && inLine(G.nonB, Math.max(G.nonBw, G.phone ? 8 : 9))) return "nonBudgeted";
      for (const r of G.routes) if (r.split != null && inLine(r.p.slice(Math.max(0, r.p.findIndex(p => p[ax] >= r.split))), Math.max(r.w, pad))) return r.k;
      const m = [x, y][ax], o = [x, y][1 - ax] - G.at(m, 0)[1 - ax], Q = G.Q, tot = (m < (Q.su[1] + Q.df[0]) / 2 ? G.V.su : m < (Q.df[1] + Q.ap[0]) / 2 ? G.V.df : Math.max(G.V.approved, G.relEnd)) * G.S;
      if (o < -4 || o > tot + 6) return G.phone && G.routes.some(r => r.k === "paid" && inLine(r.p, 30)) && m > Q.re[1] ? "paid" : null;
      if (m < (Q.su[1] + Q.df[0]) / 2) return "su"; if (m < (Q.df[1] + Q.ap[0]) / 2) return "df"; if (m < (Q.ap[1] + Q.re[0]) / 2) return "approved"; if (m < (Q.re[1] + Q.pa[0]) / 2) return "released"; return o < G.paidLane[1] + 10 ? "paid" : null;
    }

    // ---------- pointer ----------
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, on: 0, e: 0, spin: 1 }; let lastType = "mouse";
    const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    function drop(x, y, a, rad) { if (reduced || !field) return; field.live = clock + 5; const { cell, gw, gh, wet, h } = field, ci = x / cell, cj = y / cell; for (let j = Math.max(1, cj - rad | 0); j <= Math.min(gh - 2, cj + rad); j++) for (let i = Math.max(1, ci - rad | 0); i <= Math.min(gw - 2, ci + rad); i++) { const o = j * gw + i; if (wet[o]) { const d = Math.hypot(i - ci, j - cj) / rad; if (d < 1) h[o] += a * (.5 + .5 * Math.cos(d * Math.PI)); } } }
    on(el, "pointerdown", e => { lastType = e.pointerType; if (open) return; const [x, y] = local(e); drop(x, y, -1.5, 3); });
    on(window, "keydown", e => { lastType = "key"; const a = document.activeElement, mine = !a || a === document.body || box.contains(a); if (e.key === "Escape" && mine) { if (open) closePool(); else focusOn(null); }
      if (open && !open.shut && mine && /^(Arrow|Home|End)/.test(e.key) && !head.contains(a)) { const L = open.discs, i = Math.max(0, L.findIndex(d => d.b === a)), n = e.key === "Home" ? 0 : e.key === "End" ? L.length - 1 : (i + (/Right|Down/.test(e.key) ? 1 : -1) + L.length) % L.length; e.preventDefault(); L.forEach((d, m) => { d.b.tabIndex = m === n ? 0 : -1; }); L[n].b.focus({ preventScroll: true }); } });
    on(el, "pointermove", e => {
      if (e.pointerType === "touch") return; lastType = "mouse"; const [x, y] = local(e); if (open) { selectDisc(nearest(x, y, 9), false); return; } if (!ptr.on) { ptr.x = x; ptr.y = y; } const dx = x - ptr.tx, dy = y - ptr.ty; if (ptr.on) { const sp = Math.hypot(dx, dy); drop(x, y, -Math.min(.42, sp * .022), 2.4); if (Math.abs(dy) + Math.abs(dx) > 2) ptr.spin = lerp(ptr.spin, dy > 0 ? 1 : -1, .15); }
      ptr.tx = x; ptr.ty = y; ptr.on = 1; const b = e.target.closest && e.target.closest(".c-river-l"); focusOn(b ? b.dataset.k : pick(x, y), false);
    });
    on(document, "pointerdown", e => { if (box.contains(e.target) || (e.target.closest && e.target.closest("[role=dialog],[aria-modal]"))) return; if (open) closePool(); else if (hot && touchSel) focusOn(null); });
    on(window, "scroll", () => { if (G && G.phone && (open || touchSel)) dock(); }, { passive: true, capture: true });
    on(bBack, "click", () => closePool()); on(bGo, "click", () => { if (open) { if (open.sel && touchSel) openProject(open.sel.row.p[0]); else openList(open.k); } else if (hot) openList(hot); });
    on(el, "pointerleave", e => { if (e.pointerType === "touch") return; ptr.on = 0; if (open) selectDisc(null, false); else focusOn(null); });
    on(el, "click", e => {
      if (open && open.shut) closePool("now");
      if (open) {
        const key = e.detail === 0 && e.target.closest(".c-river-d"), touch = !key && (lastType === "touch" || lastType === "pen"), d = key ? open.discs[+key.dataset.i] : nearest(...local(e), touch ? 16 : 9);
        if (d) { if (touch && open.sel !== d) selectDisc(d, true); else openProject(d.row.p[0]); } else if (e.target.closest(".c-river-g")) return; else if (touch && open.sel) selectDisc(null, false); else closePool(); return;
      }
      const b = e.target.closest(".c-river-l"), k = b ? b.dataset.k : pick(...local(e)); if (k && OPENS(D, k) && G.pools[k]) { openPool(k, lastType === "key" || (b && e.detail === 0) ? "key" : "tap"); return; } if (lastType === "touch" || lastType === "pen") { focusOn(k && !(k === hot) ? k : null, true); return; } if (k) openList(k);
    });
    on(el, "focusin", e => { const d = open && e.target.closest(".c-river-d"); if (d) { if (lastType === "key") selectDisc(open.discs[+d.dataset.i], false); return; } const b = e.target.closest(".c-river-l"); if (b && lastType === "key") focusOn(b.dataset.k, false); });
    on(el, "focusout", e => { if (lastType === "key" && !el.contains(e.relatedTarget)) focusOn(null); });

    // ---------- the moving water ----------
    const rings = []; let nextRing = 0, front = 1e6, par = [0, 0];
    function rain(x, y, a = 1) { rings.push({ x, y, t: clock, a }); if (rings.length > RINGS) rings.shift(); }
    function rainfall() {                                         // a drop of rain on the water now and then, more often on the pools
      if (clock < nextRing) return; nextRing = clock + (G.phone ? .7 : .42) + Math.random() * .8; const ks = Object.keys(G.pools);
      for (let i = 0; i < 12; i++) { let x = Math.random() * G.W, y = Math.random() * G.H; if (i < 6 && ks.length) { const b = G.pools[ks[Math.random() * ks.length | 0]].b; x = lerp(b[0], b[2], Math.random()); y = lerp(b[1], b[3], Math.random()); } if (wetAt(x, y) > 7) { rain(x, y, .45 + .55 * Math.random()); return; } }
    }
    function wake(n) {                                            // ripples from the pointer and where a ribbon falls into its pool
      const { gw, gh, wet, src, nrm } = field; let { h, p } = field; const c2 = .055;
      for (let s = 0; s < n; s++) {
        for (const q of src) h[q.o] += Math.sin((clock + s / 60) * TAU * q.f * .62 + q.ph) * q.a * .34;
        for (let j = 1; j < gh - 1; j++) for (let o = j * gw + 1, e = o + gw - 2; o < e; o++) { if (!wet[o]) continue; const c = h[o], l = (wet[o - 1] ? h[o - 1] : c) + (wet[o + 1] ? h[o + 1] : c) + (wet[o - gw] ? h[o - gw] : c) + (wet[o + gw] ? h[o + gw] : c) - 4 * c; p[o] = (2 * c - p[o] + l * c2 * 4) * .9 + (c * .1) * .97; }
        const z = h; h = p; p = z;
      }
      field.h = h; field.p = p; for (let o = gw + 1; o < gw * gh - gw - 1; o++) { const i = o * 4; if (!wet[o]) continue; nrm[i] = clamp(128 + (h[o + 1] - h[o - 1]) * 300, 0, 255); nrm[i + 1] = clamp(128 + (h[o + gw] - h[o - gw]) * 300, 0, 255); } gl.bytes("tR", gw, gh, nrm);
    }
    let seenTop = 0, seenBot = 0;                                 // only the part of the picture that is on screen is drawn, with room to scroll
    function view() { const r = el.getBoundingClientRect(); seenTop = clamp(-r.top - 160, -TOP, G.H); seenBot = clamp(window.innerHeight - r.top + 160, -TOP, G.H); if (seenTop <= -TOP && seenBot >= G.H) seenTop = seenBot = 0; }
    on(window, "scroll", () => { if (G && field) view(); }, { passive: true, capture: true });
    const ringU = new Float32Array(RINGS * 4);
    function draw(n) {
      if (!gl || gl.lost()) return; if (n && (!G.phone || clock < field.live)) wake(Math.min(4, n));      // a phone has no hovering pointer: its water only ripples after a touch
      ringU.fill(0); rings.forEach((r, i) => { const a = clock - r.t; if (a < 3.2) ringU.set([r.x, r.y, a, r.a], i * 4); });
      const H = cWater.height, t = (seenTop + TOP) * scale, b = (seenBot + TOP) * scale, cut = seenBot > seenTop && (t > 2 || b < H - 2) ? [Math.max(0, Math.floor(H - b)), Math.ceil(b - t)] : null;
      gl.draw({ ...base0, uPx: 1 / scale, uT: clock, uFront: front, uPar: par, uRing: ringU }, cut);
    }
    // one bead at a time grows heavy, slides down the glass and joins the water
    const slide = document.createElement("canvas"); slide.className = "c-river-slide"; slide.setAttribute("aria-hidden", "true"); el.appendChild(slide); let run = null, nextRun = 6;
    function slip(dt) {
      if (!run) { if (clock < nextRun || !G.beads.length) return; nextRun = clock + 7 + Math.random() * 7; const stop = G.labels.map(l => [l.x - 10, l.y - 6, l.x + l.w + 10, l.y + l.h + 6]).concat(G.pane ? [[G.pane[0] - 10, G.pane[1] - 8, G.pane[2] + 10, G.H]] : []); let end = 0, y = 0, b = null;
        for (const c of G.beads.slice().sort(() => Math.random() - .5)) { let blocked = 0; end = 0; for (y = c[1]; y < G.H - 62; y += 3) { if (wetAt(c[0], y) > 3) { end = 1; break; } if (y > c[1] + 6 && stop.some(q => c[0] > q[0] && c[0] < q[2] && y > q[1] && y < q[3])) { blocked = 1; break; } } if (!blocked && y - c[1] >= 34) { b = c; break; } } if (!b) return; const r = clamp(b[2], 3.6, 6), q = Math.min(2, window.devicePixelRatio || 1), s = 40; slide.width = slide.height = s * q; slide.style.width = slide.style.height = s + "px"; const x = slide.getContext("2d"); { const d = spriteAt(s / 2, s / 2, r, "head", 0, q); x.drawImage(d.c, d.x, d.y); } run = { x: b[0], y: b[1], end: y, hit: end, v: 6, ph: Math.random() * 9 }; slide.style.opacity = 1; }
      run.v = clamp(run.v + (Math.sin(run.y * .06 + run.ph) > -.2 ? 46 : -60) * dt, 5, 62); run.y += run.v * dt; const X = run.x + 2.2 * Math.sin(run.y * .045 + run.ph) - 2.2 * Math.sin(run.ph); slide.style.transform = `translate(${(X - 20).toFixed(1)}px,${(run.y - 20).toFixed(1)}px)`;
      if (run.y >= run.end) { slide.style.opacity = 0; if (run.hit) { rain(X, run.end + 5, 1.2); drop(X, run.end + 6, -1.1, 2.4); } run = null; }
    }
    let gear = 0, slow = 0, seen = 0, beat = 0, owed = 0;      // gear 0: full; 1: a little softer; 2: softer and every second frame
    // the first flood: water runs in from the left and fills the pools last
    let t0 = 0; const DUR = 1.75;
    function floodStep(p) {
      front = (1 - Math.pow(1 - p, 1.7)) * (field.max + 130) - 20; const ax = G.phone ? 1 : 0;
      for (const l of G.labels) { const b = btns[l.k]; if (b.classList.contains("in")) continue; const px = l.k === "pcd" ? [G.W * .3, G.H * .6][ax] : l.k === "carry" ? (G.phone ? G.H : G.W) * .5 : [l.x, l.y][ax] + 10; if (front > px + (l.wet ? 120 : 40)) b.classList.add("in"); } if (p > .7) { key.classList.add("in"); note.classList.add("in"); }
      cTop.style.opacity = smooth(.55, 1, p);
    }
    function settled() { front = 1e6; if (gl) { edges(); draw(0); } cTop.style.opacity = ""; el.querySelectorAll(".c-river-l").forEach(b => b.classList.add("in")); key.classList.add("in"); note.classList.add("in"); first = false; }

    let lt = 0, clock = 20, acc = 0; nextRun += clock;
    function frame(now) {
      raf = 0; if (dead) return; const real = lt ? (now - lt) / 1000 : .016, dt = Math.min(.05, real); lt = now; clock += dt; acc = Math.min(3, acc + dt * 60); const n = acc | 0; acc -= n;
      if (open) { const ph = G.phone, calm = ph && !open.shut && !open.busy && open.t > 1.2; open.n = (open.n || 0) + 1; if (!calm || open.n % 3 === 0) open.busy = drawDiscs(calm ? dt * 3 : dt); if (open ? ph : false) { if (visible && !document.hidden) raf = requestAnimationFrame(frame); return; } }      // on a phone the river rests while a pool is open
      if (!first && gear < 2 && !open && !HQ && gl) { slow += Math.min(.1, real); if (++seen === 40) { if (slow / 40 > (gear ? .024 : .0205)) { gear++; fit(); edges(); draw(0); } slow = seen = 0; } }
      const k = 1 - Math.pow(.02, dt); par = [lerp(par[0], ptr.on ? ptr.tx / G.W - .5 : 0, k), lerp(par[1], ptr.on ? ptr.ty / G.H - .5 : 0, k)];
      if (!first) { rainfall(); slip(dt); } owed += n; if (first || HQ || beat++ % (gl && gl.soft ? 4 : gear < 2 ? 1 : 2) === 0) { if (!first && beat % 4 === 0) view(); draw(owed); owed = 0; }
      if (first) { t0 += Math.min(real, DUR / 12); const p = Math.min(1, t0 / DUR); floodStep(p); if (p >= 1) settled(); } if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const play = () => { if (ready && !raf && !dead && !reduced && visible && !document.hidden) { lt = 0; raf = requestAnimationFrame(frame); } };

    let wPrev = 0, ready = false, later = 0, turn = 0;
    const plateIn = ROAD && ROAD.real ? Promise.resolve() : Promise.race([loadPlate().then(im => { if (!im || dead) return; setRoad(im).real = true; if (ready) { const k = open && !open.shut ? open.k : null; if (k) closePool("now"); paint(); if (!first) settled(); if (k) openPool(k, "now"); } }), new Promise(f => setTimeout(f, 700))]);      // late: the plain night is shown first and the picture takes its place
    function ready2() { ready = true; if (reduced || !gl) { settled(); for (const k in G.pools) { const b = G.pools[k].b; rain(lerp(b[0], b[2], .7), lerp(b[1], b[3], .72), .8); } clock += .9; draw(0); } else { if (!first) settled(); play(); } }
    function build() {
      const W = Math.round(root.clientWidth); if (W < 200 || W === wPrev) return; wPrev = W; const was = open && !open.shut ? open.k : null; if (open) closePool("now"); if (hot) focusOn(null); clearTimeout(later); const wait = !ready; if (run) { run = null; slide.style.opacity = 0; } rings.length = 0;
      colours(); G = layout(W, D, tw); el.style.height = G.H + "px"; box.classList.toggle("ph", G.phone); box.classList.toggle("nar", !G.phone && W < 1090); labels(); say(); veilCache = {};
      const step = f => { if (wait) later = setTimeout(() => { if (!dead) f(); }, 16); else f(); };
      step(() => { shape(); const go = () => { paint(); ready2(); if (was) openPool(was, "now"); }; if (!wait) go(); else { const mine = ++turn; plateIn.then(() => { if (!dead && mine === turn) go(); }); } });
    }
    build();
    let deb; const ro = new ResizeObserver(() => { clearTimeout(deb); deb = setTimeout(() => !dead && build(), 140); }); ro.observe(root);
    const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) play(); }, { rootMargin: root.clientWidth < 620 ? "0px 0px -14% 0px" : "0px" }); io.observe(el);      // on a phone the header has the machine to itself until the river has really come up
    on(document, "visibilitychange", play);
    el.__river = { get G() { return G; }, get open() { return open; }, focusOn, openPool, closePool };
    return {
      destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(deb); clearTimeout(later); ro.disconnect(); io.disconnect(); off.forEach(f => f()); if (gl) gl.free(); box.remove(); },
      setMode(m) { theme = m; if (!ready) { colours(); return; } const k = hot, was = open && !open.shut ? open.k : null; if (open) closePool("now"); focusOn(null); colours(); paint(); settled(); if (reduced) draw(0); else play(); if (k) focusOn(k, touchSel); if (was) openPool(was, "now"); },
      debug: () => ({ gear, scale, soft: gl && gl.soft, W: G.W, H: G.H, K: G.K, S: G.S })
    };
  }
};
})();

export default CONCEPTS.river;
