const CONCEPTS = {};
// "The river": this year's budget as one body of water, seen from above.
// Scales: width of the current = amount (S px per PKR million, every ribbon constant-width along its own path);
// area of a pool = amount (K px² per PKR million, every pool incl. the carry forward lake). PCDs are a count (lamps).
// Amber has one meaning, money still waiting: the three amber pools open in place into their projects (parting/openPool), as
// discs on the pools' own area scale, or a stated whole multiple of it where they would be too small to read (phones).
// One sentence line in the header explains whatever is pointed at; nothing floats over the figures.
(() => {
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const hex = h => { h = h.trim().replace("#", ""); if (h.length === 3) h = [...h].map(x => x + x).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

const STYLE = `
.c-river{position:relative;width:100%}
.c-river-pic{position:relative;width:100%;user-select:none;-webkit-user-select:none;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.c-river canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.c-river canvas.c-river-light{image-rendering:auto}
.c-river-pic canvas.c-river-veil{opacity:0;visibility:hidden;transition:opacity .32s ease,visibility 0s .32s}
.c-river-pic canvas.c-river-veil.on{opacity:1;visibility:visible;transition-delay:0s}
.c-river-l{position:absolute;margin:0;padding:0;border:0;background:none;color:var(--ink);text-align:left;font:500 13px/1.32 var(--sans,Inter,system-ui,sans-serif);cursor:pointer;border-radius:10px;z-index:3;opacity:0;transform:translateY(8px);transition:opacity .45s ease,transform .6s cubic-bezier(.2,.7,.2,1)}
.c-river-l.in{opacity:1;transform:none}
.c-river-l.in.dim{opacity:.64;transition-duration:.3s}
.c-river-l.in.gone{opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s .25s}
.c-river-l.mid{text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}
.c-river-l span{display:block;color:var(--soft)}
.c-river-l b{display:block;font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.022em;line-height:1.12;color:var(--ink);white-space:nowrap}
.c-river-l i{display:block;font-style:normal;color:var(--soft)}
.c-river-l .n{color:var(--ink);font-weight:600}
.c-river-l em{display:inline-block;font-style:normal;font-weight:600;font-size:12.5px;line-height:20px;margin-top:5px;padding:0 11px;border-radius:11px;color:var(--ink);background:var(--em);box-shadow:inset 0 0 0 1px var(--emb);transition:background .2s ease}
.c-river-l:hover em{background:var(--card)}
.c-river-l.flat{display:flex;align-items:center;gap:0 8px;flex-wrap:wrap;align-content:center}
.c-river-l.flat b{font-size:17px}
.c-river-l:focus-visible{outline:2px solid var(--gold);outline-offset:5px}
.c-river.ph .c-river-l.mid i{font-size:12px;white-space:nowrap;letter-spacing:-.005em}
.c-river-l.sm i{font-size:12.5px;white-space:nowrap}
.c-river-l.flat .n{white-space:nowrap}
.c-river-l .n.dot::before{content:"";display:inline-block;width:10px;height:4px;border-radius:2px;margin:0 6px 3px 0;background:var(--dot)}
.c-river-l.stack .n{white-space:nowrap}
.c-river-l.stack b{margin:1px 0}
.c-river-l.wet span,.c-river-l.wet i{color:var(--wet)}
.c-river-l.wet.flow span,.c-river-l.wet.flow i{color:var(--ink);font-weight:600}
.c-river-key{position:absolute;margin:0;font:400 12.5px/1.4 var(--sans,Inter,system-ui,sans-serif);color:var(--soft);opacity:0;transition:opacity .8s ease .3s}
.c-river-key.in{opacity:1}
.c-river-key.in.dim{opacity:.64;transition:opacity .3s ease}
.c-river-key.in.gone{opacity:0}
.c-river-key b{font-weight:600;color:var(--soft)}
.c-river-tag{position:absolute;transform:translate(-50%,-50%);height:22px;padding:0 9px;border-radius:11px;background:var(--card);color:var(--ink);box-shadow:0 1px 5px rgba(2,8,18,.32),inset 0 0 0 1px var(--line);font:600 12.5px/22px var(--sans,Inter,system-ui,sans-serif);font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .5s ease}
.c-river-tag.in{opacity:1}.c-river-tag.in.dim{opacity:.6}.c-river-tag.in.gone{opacity:0}
.c-river-head{position:relative;z-index:4;display:flex;align-items:center;gap:14px;height:62px;padding:8px 20px 0;color:var(--ink);font:400 14px/1.4 var(--sans,Inter,system-ui,sans-serif)}
.c-river-say{flex:1;min-width:0}
.c-river-say h3{margin:0;font:600 19px/1.25 var(--serif,Fraunces,Georgia,serif);letter-spacing:-.005em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c-river-say p{margin:3px 0 0;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c-river-say p b{font-weight:650;color:var(--ink)}
.c-river-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin:0 7px 0 0;background:var(--dot,var(--wait));flex:none}
.c-river-rule{align-self:flex-start;margin-top:3px;font-size:13px;line-height:24px;color:var(--soft);white-space:nowrap;text-align:right}
.c-river-rule span{display:block;margin-top:-1px}
.c-river-head.busy .c-river-rule span{display:none}
.c-river-head button{flex:none;height:40px;padding:0 16px;border-radius:20px;border:1px solid var(--line);background:var(--raised);color:var(--ink);font:600 13.5px var(--sans,Inter,system-ui,sans-serif);cursor:pointer;white-space:nowrap}
.c-river-head button.go{background:var(--ink);color:var(--surface);border-color:transparent}
.c-river-head button:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.c-river-head [hidden]{display:none}
.c-river.ph .c-river-head{height:84px;padding:8px 12px 4px;gap:10px}
.c-river.ph .c-river-say h3{font-size:17px}
.c-river.ph .c-river-say p{white-space:normal;font-size:13px;line-height:1.32;max-height:52px}
.c-river.ph .c-river-head button{height:44px;padding:0 13px;font-size:13px}
.c-river.ph .c-river-head .back{width:44px;padding:0;font-size:18px}.c-river.ph .c-river-head .back span{display:none}
.c-river.ph .c-river-head.op h3{font-size:14.5px;line-height:1.17;white-space:normal;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.c-river.ph .c-river-head.op p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;margin-top:2px}
.c-river.ph .c-river-head.op.sel p{-webkit-line-clamp:1}
.c-river.ph .c-river-head.float{background:var(--card);box-shadow:0 10px 26px -10px rgba(2,8,18,.5),0 1px 0 var(--line)}
.c-river-glade{position:absolute;inset:0;z-index:2;visibility:hidden}
.c-river-glade.on{visibility:visible}
.c-river-glade .sheet{opacity:0;transition:opacity .42s ease}.c-river-glade.in .sheet{opacity:1}
.c-river-g{position:absolute;text-align:center;font:500 13px/17px var(--sans,Inter,system-ui,sans-serif);color:var(--soft);opacity:0;transform:translateY(6px);transition:opacity .35s ease,transform .5s cubic-bezier(.2,.7,.2,1);cursor:default}
.c-river-glade.in .c-river-g{opacity:1;transform:none;transition-delay:var(--d,.2s)}
.c-river-g span{display:block;font-weight:600;color:var(--ink);white-space:nowrap}
.c-river-g b{display:block;font-size:22px;line-height:26px;font-weight:650;letter-spacing:-.02em;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.c-river-g i{display:block;font-style:normal;white-space:nowrap}
.c-river.ph .c-river-g{display:flex;align-items:baseline;gap:8px;text-align:left;border-top:1px solid var(--line);padding-top:7px}
.c-river.ph .c-river-g span{margin-right:auto;font-size:14px}.c-river.ph .c-river-g b{font-size:17px;line-height:20px}
.c-river-gn{position:absolute;margin:0;text-align:center;font:400 12.5px/17px var(--sans,Inter,system-ui,sans-serif);color:var(--soft);opacity:0;transition:opacity .4s ease .35s}
.c-river-glade.in .c-river-gn{opacity:1}
.c-river-d{position:absolute;padding:0;border:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.c-river-d:focus{outline:none}.c-river-d:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.c-river-chip{position:absolute;left:0;top:0;max-width:440px;padding:3px 11px;border-radius:9px;background:var(--ink);color:var(--surface);font:600 13px/18px var(--sans,Inter,system-ui,sans-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;opacity:0;transition:opacity .14s ease}
.c-river-chip.on{opacity:1}
.c-river.still *{transition:none!important}
`;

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
function pool(cx, cy, aspect, area, seed, n = 2.5) {           // organic outline scaled to exactly `area`
  const p = [], r = rng(seed), f1 = r() * TAU, f2 = r() * TAU, f3 = r() * TAU;
  for (let i = 0; i < 160; i++) { const t = i / 160 * TAU, c = Math.cos(t), s = Math.sin(t); const w = (1 + .035 * Math.sin(2 * t + f3) + .032 * Math.sin(3 * t + f1) + .016 * Math.sin(5 * t + f2)) / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n); p.push([c * w * aspect, s * w]); }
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
  const relA = released - early, unpaid = Math.max(0, released - paid), over = Math.max(0, early - unpaid);
  return { su, df, approved, released, paid, early, relA, unpaid, anr: Math.max(0, approved - relA), remaining: Math.max(0, df - approved), suCut: Math.max(0, su - df), nonB: Math.min(n("nonBudgeted"), approved), carry: n("carry"),
    earlyPaid: over, earlyUnpaid: early - over, paidA: Math.max(0, Math.min(paid, released) - over), unpaidA: Math.max(0, unpaid - early), top: Math.max(su, df, approved, released, 1) };
}

function base(W, phone, T, S, V, wave) {                          // the line of the first bank (a slow meander) and everything measured from it
  const G = { W, phone, side: phone ? -1 : 1, S, V, pools: {}, routes: [], labels: [], tags: [], spans: {}, lamps: [], note: null }, Lm = phone ? 1500 : W;
  const bank = t => phone ? [T + wave * Math.sin(t / 900 * TAU * 1.3 + .6), t] : [t, T + 11 * Math.sin(t / Lm * TAU * 1.25 + 3.3) + 5 * Math.sin(t / Lm * TAU * 2.6 + 1.2) + t / Lm * 16 + 26 * smooth(.7, 1, t / Lm)];
  const line = []; for (let t = -40; t <= Lm + 40; t += 4) line.push(bank(t));
  const Nl = tangentNormals(line, G.side), idx = t => clamp(Math.round((t + 40) / 4), 0, line.length - 1);
  G.at = (t, o) => { const u = clamp((t + 40) / 4, 0, line.length - 1.001), i = u | 0, f = u - i, a = line[i], b = line[i + 1], m = Nl[i], n = Nl[i + 1]; return [lerp(a[0], b[0], f) + lerp(m[0], n[0], f) * o, lerp(a[1], b[1], f) + lerp(m[1], n[1], f) * o]; };
  G.dir = t => { const i = clamp(idx(t), 1, line.length - 2), a = line[i - 1], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  G.run = (t0, t1, o) => { const p = []; for (let t = t0; t < t1 - 2; t += 4) p.push(G.at(t, o)); p.push(G.at(t1, o)); return p; };
  G.peel = (t0, off, end, de, h1, h2) => G.run(-40, t0, off).concat(bezier(G.at(t0, off), G.dir(t0), end, de, h1, h2));
  G.add = (k, amt, pts, o = {}) => { if (!(amt > 0)) return null; const p = resample(pts, 4); const r = { k, w: amt * S, amt, p, N: tangentNormals(p, G.side), ...o }; G.routes.push(r); return r; };
  G.pool = (k, amt, x, y, w, h, seed, n) => { if (!(amt > 0)) return null; let p = pool(0, 0, w / h, amt * G.K, seed, n || (phone ? 3.1 : 2.75)); const b = bbox(p), dx = x + w / 2 - (b[0] + b[2]) / 2, dy = y + h / 2 - (b[1] + b[3]) / 2; p = p.map(q => [q[0] + dx, q[1] + dy]); return G.pools[k] = { k, amt, p, c: [x + w / 2, y + h / 2], b: bbox(p) }; };
  G.label = (k, x, y, w, h, o) => { const l = { k, x, y, w, h, ...o }; G.labels.push(l); return l; };
  const seg = (q, a, b) => { const e = phone ? 22 : 38; return G.run(q[0] - e, q[1] + e, a * S).concat(G.run(q[0] - e, q[1] + e, b * S).reverse()); };
  G.finish = () => {
    const Q = G.Q, a0 = G.up ? V.anr : 0; G.relEnd = a0 + V.relA + V.early; G.paidLane = [a0 * S, (a0 + V.paid) * S];
    G.spans = { su: seg(Q.su, 0, V.su), df: seg(Q.df, 0, V.df), approved: seg(Q.ap, 0, V.approved), budgeted: seg(Q.ap, 0, V.approved - V.nonB), released: seg(Q.re, a0, G.relEnd), paid: phone ? null : seg(Q.pa, a0, a0 + V.paid) };
    G.nonBw = V.nonB * S; G.nonB = V.nonB > 0 ? G.run(Q.ap[0] - (phone ? 26 : 40), Q.ap[1] + (phone ? 4 : 10), (V.approved - V.nonB / 2) * S) : null;
    return G;
  };
  return G;
}
const largest = (f, goal, top) => { let k = top; while (k > top * .02 && f(k) > goal) k *= .985; return k; };   // the biggest scale that still fits (sizes jump when a figure moves out of its pool, so step down, never bisect)
const xRight = (pts, y0, y1) => { let m = -1e9; for (const p of pts) if (p[1] >= y0 && p[1] <= y1) m = Math.max(m, p[0]); return m; };
const FILL = .835;                                               // share of its box an outline covers, near enough for the first guess of a box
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
const RATES = V => [["df", `${pct(V.df, V.su)} of SU`], ["approved", `${pct(V.approved, V.df)} of DF`], ["released", `${pct(V.relA, V.approved)} of approved`], ["paid", `${pct(V.paid, V.released)} of released`]];
const WORDS = (D, V, phone) => {
  const ph = t => phone ? [t] : [];
  return {
    su: ["SU requested", F(V.su), [many(D.suProposals, "proposal")]],
    df: ["DF recommended", F(V.df), [many(D.projects), ...ph(`${pct(V.df, V.su)} of SU`)]],
    approved: ["Approved", F(V.approved), [`${num(D.approvedN)} of ${phone ? num(D.projects) : many(D.projects)}`, ...ph(`${pct(V.approved, V.df)} of DF`)]],
    released: ["Released", F(V.released), [many(D.releasedN), ...ph(`${pct(V.relA, V.approved)} of approved`)]],
    paid: ["Payments made", F(V.paid), [...(paidOn(D) ? [`on ${many(paidOn(D))}`] : []), ...ph(`${pct(V.paid, V.released)} of released`)]],
    suCut: ["Not recommended by DF", F(V.suCut), [phone ? "of SU request" : "of the SU request"]],
    remaining: ["Remaining CAPEX", F(V.remaining), [`${pct(V.remaining, V.df, 1)} of DF not approved`]],
    approvedNotReleased: ["Approved, not yet released", F(V.anr), []],
    unpaid: ["Released, not yet paid", F(V.unpaid), [`${pct(V.unpaid, V.released)} of released`]],
    carry: ["Carry forward", F(V.carry), phone ? [`${many(D.carryN)}, prior FY`] : [many(D.carryN), "from prior FY"]]
  };
};

function wide(W, D, tw) {
  const V = amounts(D), tight = clamp((W - 980) / (1560 - 980)), S = lerp(166, 186, tight) / V.top, X = f => f * W, g = Math.round(lerp(18, 26, tight));
  const G = base(W, false, 104, S, V), H = G.H = Math.round(lerp(528, 538, tight)), txt = WORDS(D, V, false), pf = Math.round(lerp(26, 35, tight)), { at } = G, yB = H - 60;
  const size = (k, fs) => { const [n, f, s] = txt[k]; return { w: Math.max(tw(n, 13, 600), tw(f, fs, 650) * .96, ...s.map(t => tw(t.replace(/<[^>]+>/g, ""), 13, 500) + (t[0] === "<" ? 24 : 0))) + 4, h: 17 + fs * 1.12 + 17.2 * s.length + (s.some(t => t[0] === "<") ? 9 : 0) }; };
  for (const k in PARTS) if (OPENS(D, k)) txt[k][2].push(`<em>See ${many(rowsOf(D, k).length)}</em>`);
  // ----- pools along the lower bank. One area scale K for all of them, as large as the width allows.
  let cols, K;
  const solve = up => {
    G.up = up; const a0 = up ? V.anr : 0;
    cols = [["suCut", V.suCut, V.df, V.suCut, 0], ["remaining", V.remaining, V.approved, V.remaining, V.suCut > 0 ? lerp(56, 124, tight) : 40], ["approvedNotReleased", up ? 0 : V.anr, V.relA, V.anr, lerp(34, 56, tight)], ["unpaid", V.unpaid, a0 + V.paid, V.unpaid, V.early > 0 ? lerp(150, 214, tight) : lerp(42, 90, tight)], ["carry", V.carry, a0 + V.paid, 0, lerp(46, 68, tight)]]
      .filter(c => c[1] > .05 || (c[0] !== "suCut" && c[0] !== "approvedNotReleased")).map(([k, amt, after, r, gap], i) => ({ k, amt, after, r: r * S, gap: i ? gap : k === "suCut" ? 0 : X(.19), t: size(k, k === "unpaid" ? pf + 3 : pf) }));
    const place = K => { let x = g - 4; for (const c of cols) { x += c.gap; const A = c.amt * K, low = !up && V.early > 0 && c.k === "approvedNotReleased" ? 24 : 0, bot = yB - low, top = c.k === "carry" ? 262 : at(x + 90, c.after * S)[1] + Math.max(lerp(84, 96, tight), c.r * .5 + 58), hm = Math.min(bot - top, 216);
        const fit = m => { const h = Math.max(2, Math.min(m, Math.sqrt(A / FILL / 1.14))); return [A / FILL / h, h]; }; let [w, h] = fit(hm); const nw = c.t.w / (c.k === "remaining" ? .79 : .82); if (w < nw && A / FILL / nw >= c.t.h + 21) { w = nw; h = A / FILL / w; } c.inside = h >= c.t.h + 21 && w >= nw - .5; if (!c.inside) [w, h] = fit(Math.max(24, Math.min(hm - c.t.h - 12, Math.sqrt(A / FILL / 1.5)))); if (!A) w = h = 0;
        Object.assign(c, { x, w, h, bot, col: c.inside ? w : Math.max(w, c.t.w + 6) }); x += c.col; } return x + 18; };
    K = largest(place, W, lerp(130, 158, tight)); const slack = W - place(K); if (slack > 1) { const n = cols.length - 1; cols.forEach((c, i) => { if (i) c.gap += slack / n; }); place(K); } G.K = K;
    return V.anr * K;
  };
  if (solve(true) > 12600) solve(false);
  const up = G.up, col = k => cols.find(c => c.k === k), a0 = up ? V.anr : 0;
  for (const c of cols) { const top = c.inside ? c.bot - c.h : c.bot - c.t.h - 8 - c.h; c.px = c.x + (c.col - c.w) / 2; c.py = top; }
  // ----- where each part leaves the current
  const reach = r => 52 + r, leave = (k, share, min) => { const c = col(k); if (!c || !c.w) return null; c.ex = c.inside ? c.px + c.w * share : c.px + c.w / 2; return Math.max(min, c.ex - reach(c.r)); };
  const b1 = leave("suCut", .68, 118) ?? X(.17), b2 = leave("remaining", .6, b1 + 170) ?? lerp(b1, W, .3), b4 = Math.max(leave("unpaid", .58, b2 + 300) ?? X(.74), 0);
  // ----- figures on the upper bank, each over its own stretch
  const fsMax = Math.round(lerp(29, 37, tight)); let fs = fsMax, row, ap = null;
  const upW = up && V.anr > .05 ? Math.sqrt(V.anr * K / FILL * 1.86) : 0, upIn = upW * .80 >= Math.max(tw("Approved, not", 13, 600), tw(F(V.anr), 19, 650)) && upW / 1.86 > 66, upT = upIn ? 0 : 10 + Math.max(tw("Approved, not", 13, 600), tw(F(V.anr), 19, 650));
  let b3 = up ? lerp(b2, b4, .56) : Math.max(leave("approvedNotReleased", .56, b2 + 190) ?? lerp(b2, b4, .56), 0);
  const start = (a, b) => a + Math.min(X(.098), .5 * (b - a));
  for (;; fs--) {
    const w1 = k => { const [n, f, s] = txt[k]; return Math.max(tw(n, 13, 600), tw(f, fs, 650) * .96, tw(s.join(", "), 13, 500)) + 4; };
    row = [{ k: "su", x: g, w: w1("su") }, { k: "df", x: start(b1, b2), w: w1("df") }, { k: "approved", x: start(b2, b3), w: w1("approved") }]; if (upW) row.push({ k: "up", x: b3 + 72 - upW / 2, w: upW + upT });
    row.push({ k: "released", x: start(b3, b4), w: w1("released") }, { k: "paid", x: lerp(start(b4, W + 60), W, .24), w: w1("paid") });
    const gap = 18; row.forEach((r, i) => { if (i) r.x = Math.max(r.x, row[i - 1].x + row[i - 1].w + gap); }); let lim = W - g; for (let i = row.length - 1; i >= 0; i--) { row[i].x = Math.min(row[i].x, lim - row[i].w); lim = row[i].x - gap; } if (row[0].x >= g - 1 || fs <= 22) break;
  }
  if (upW) { const r = row.find(r => r.k === "up"); ap = [r.x, r.w]; b3 = clamp(r.x + upW / 2 - 72, b2 + 120, b4 - 150); }
  const Q = G.Q = { su: [-40, b1], df: [start(b1, b2), b2], ap: [start(b2, b3), b3], re: [start(b3, b4), b4], pa: [start(b4, W + 60) + 6, W + 40], cut: b1, rem: b2, anr: b3, unp: b4, join: lerp(b3, b4, .68) };
  for (const r of row) if (r.k !== "up") { const [n, f, s] = txt[r.k]; G.label(r.k, Math.round(r.x), 6, Math.ceil(r.w) + 2, 80, { n, f, s: s.join(", "), fs, tone: 1 }); }
  // ----- the pools and the ribbons that fill them
  const seeds = { suCut: 5, remaining: 11, approvedNotReleased: 3, unpaid: 21, carry: 8 };
  for (const c of cols) G.pool(c.k, c.amt, c.px, c.py, c.w, c.h, seeds[c.k]);
  const fall = (k, off, t) => { const c = col(k), p = G.pools[k]; if (!p) return null; const a = at(t, off), ey = p.b[1] + Math.min(62, c.h * .36), d = ey - a[1], rx = c.ex - t; return G.peel(t, off, [c.ex, ey], c.w > 90 ? [-.42, .91] : [0, 1], Math.min(.8 * rx, .62 * d), .56 * d); };
  const lane = (from, amt) => (from + amt / 2) * S;
  if (V.suCut > .05) G.add("suCut", V.suCut, fall("suCut", lane(V.df, V.suCut), b1), { split: b1 });
  if (V.remaining > 0) G.add("remaining", V.remaining, fall("remaining", lane(V.approved, V.remaining), b2), { split: b2 });
  if (V.anr > .05) {
    if (up) { const h = upW / 1.86; G.pool("approvedNotReleased", V.anr, ap[0], 43 - h / 2, upW, h, 3, 2.3); const cx = ap[0] + upW / 2; G.add("approvedNotReleased", V.anr, G.peel(b3, lane(0, V.anr), [cx - 2, 43 + h * .2], [.3, -.95], 30, 26), { split: b3 }); }
    else G.add("approvedNotReleased", V.anr, fall("approvedNotReleased", lane(V.relA, V.anr), b3), { split: b3 });
  }
  const un = V.unpaid > 0 ? fall("unpaid", lane(a0 + V.paid - (V.earlyPaid > 0 ? 0 : 0), V.unpaid), b4) : null;
  if (V.unpaidA > 0) G.add("unpaid", V.unpaidA, offsetPath(un, -V.earlyUnpaid / 2 * S, 1), { split: b4 });
  if (V.paidA > 0) G.add("paid", V.paidA, G.run(-40, W + 40, lane(a0, V.paidA)));
  let strand = null;
  if (V.early > 0) {                                             // released ahead of approval: leaves the not-approved pool and joins the released stretch
    const r = G.pools.remaining, o = lane(a0 + V.relA, V.early), j = at(Q.join, o), tail = V.earlyUnpaid > 0 ? offsetPath(un, V.unpaidA / 2 * S, 1).filter((q, i, A) => q[0] > Q.join + 2 || i > A.length - 38) : null;
    let lead; if (up || !G.pools.approvedNotReleased) { const y = r ? lerp(r.b[1], r.b[3], .52) : yB - 70, e0 = [r ? r.b[2] - 30 : Q.join - 260, y]; lead = [e0].concat(bezier(e0, [1, .1], j, G.dir(Q.join), Math.max(60, (j[0] - e0[0]) * .60), Math.max(46, (j[0] - e0[0]) * .32))); }
    else { const p = G.pools.approvedNotReleased.b, y = p[3] + 14, e0 = r ? [r.b[2] - 30, r.b[3] - 44] : [p[0] - 60, y], x = p[2] + 26, m1 = [p[0] + (p[2] - p[0]) * .3, y], m2 = [p[2] - 40, y], m3 = [x, y - 70]; lead = [e0].concat(bezier(e0, [.9, .45], m1, [1, 0], 40, 60), bezier(m1, [1, 0], m2, [1, 0], 20, 20), bezier(m2, [1, 0], m3, [0, -1], 42, 40), bezier(m3, [0, -1], j, G.dir(Q.join), 110, 40)); Q.join = Math.max(Q.join, x + 8); }
    strand = lead; G.add("releasedEarly", V.early, lead.concat(G.run(Q.join + 4, Q.join + 26, o)), { inPool: 1 }); if (V.earlyUnpaid > 0) G.add("unpaid", V.earlyUnpaid, tail, { split: b4 });
    if (V.earlyPaid > 0) G.add("paid", V.earlyPaid, G.run(Q.join, W + 40, lane(a0 + V.paidA, V.earlyPaid)));
  }
  G.finish();
  // ----- figures in or under the pools
  for (const c of cols) { const [n, f, s] = txt[c.k], w = c.inside ? c.w * .86 : c.col, h = c.t.h, fs = c.k === "unpaid" ? pf + 3 : pf; G.label(c.k, c.inside ? c.px + (c.w - w) / 2 : c.x, c.inside ? c.py + c.h / 2 - h / 2 + Math.min(12, (c.h - h) / 2 - 15) * (c.k === "carry" ? .3 : 1) : c.bot - h, w, h, { n, f, s: s.join("<br>"), fs, mid: 1, wet: c.inside ? 1 : 0 }); }
  if (upW) { const h = upIn ? 62 : 56; G.label("approvedNotReleased", upIn ? ap[0] + upW * .06 : ap[0] + upW + 8, 44 - h / 2, upIn ? upW * .88 : upT, h, { n: "Approved, not<br>yet released", f: F(V.anr), s: "", fs: 19, mid: upIn ? 1 : 0, wet: upIn ? 1 : 0 }); }
  // ----- the two strands of the approved stretch
  const bw = V.approved - V.nonB, bpx = bw * S, len = Q.ap[1] - Q.ap[0], tb = Math.max(tw("Budgeted", 13, 600) + tw(F(D.budgeted), 17, 650) + 14, tw(many(D.budgetedN), 13, 500)), tn = tw("Non-budgeted", 13, 600) + tw(F(V.nonB), 17, 650) + 14, onB = bpx >= 50 && len > tb * .55 && Q.ap[0] + 14 + tb < lerp(b3, b4, .45), onN = G.nonBw >= 50 && len > tn - 46;
  const mid = (Q.ap[0] + Q.ap[1]) / 2, xf = Math.round(Math.max(Q.ap[0] + 4, G.labels.find(l => l.k === "approved").x + 14));
  if (V.early > 0) {
    const u = col("unpaid").x, y = yB - 90, x = Math.max(xRight(strand, y - 14, yB + 30) + (up ? 24 : 16), (G.pools.remaining ? G.pools.remaining.b[2] : 0) + 20), w = Math.min(196, u - x - 14);
    G.label("releasedEarly", x, y, Math.max(100, w), 76, { n: "Released early", f: F(V.early), s: `${many(D.releasedEarlyN)} not<br>yet approved`, fs: 19 });
  }
  const dry = (x, y, w, h, m0 = 7) => { if (x < g || x + w > W - g || y + h > yB) return false; const in2 = (p, m) => p[0] > x - m && p[0] < x + w + m && p[1] > y - m && p[1] < y + h + m; return !G.routes.some(r => r.p.some(p => in2(p, r.w / 2 + m0))) && !Object.values(G.pools).some(q => q.p.some(p => in2(p, m0 + 2)) || (x > q.b[0] && x < q.b[2] && y > q.b[1] && y < q.b[3])) && !G.labels.some(l => x < l.x + l.w + 12 && x + w + 12 > l.x && y < l.y + l.h + 2 && y + h + 2 > l.y); };
  const land = (k, name, val, cnt, w1, from, dot) => {
    const sw = dot ? 16 : 0; w1 += sw;
    const w2 = Math.max(tw(name, 13, 600) + sw, tw(val, 17, 650), tw(cnt, 13, 500)) + 4; let best = null;
    for (const [w, h, col, m0] of [[w1 + 6, 44, 0, 7], [w2, 58, 1, 7], [w2, 58, 2, 3]]) for (let y = from[1]; y < yB - h; y += 6) for (let x = Q.ap[0] - 60; x < Q.re[1]; x += 6) { const c = Math.abs(x - from[0]) * (x < from[0] ? 1.4 : 1) + (y - from[1]) * 1.6 + col * 26 + (x > Q.ap[1] + 4 ? 500 : 0); if ((!best || c < best.c) && dry(x, y, w, h, m0)) best = { x, y, w, h, col, c }; }
    const b = best || { x: from[0], y: from[1], w: w2, h: 58, col: 1 }; return G.label(k, b.x, b.y, b.w, b.h, { row: b.col ? 0 : 1, stack: b.col ? 1 : 0, fs: 17, n: name, f: val, s: cnt, dot });
  };
  const under = at(mid, V.approved * S)[1] + 20;
  if (onN) G.label("nonBudgeted", xf, at(mid, (V.approved - V.nonB / 2) * S)[1] - 22, tn + 4, 44, { row: 1, wet: 1, onflow: 1, n: "Non-budgeted", f: F(V.nonB), s: many(D.nonBudgetedN) });
  else {
    const l = land("nonBudgeted", "Non-budgeted", F(V.nonB), many(D.nonBudgetedN), tn, [Q.ap[0] + 30, under]);
    if (V.nonB > 0) { const t = Math.min(l.x - 11, Q.ap[1]), a = at(t, V.approved * S)[1] + 5; if ((dry(t - 1, a + 8, 2, Math.max(1, l.y - a)) || l.y < a + 30) && l.x - t < 60) G.leader = [[t, a], [t, l.y + 12], [l.x - 5, l.y + 12]]; else l.dot = "nb"; }
  }
  if (onB) G.label("budgeted", xf, at(mid, bpx / 2)[1] - 22, tb + 4, 44, { row: 1, wet: 1, onflow: 1, n: "Budgeted", f: F(D.budgeted), s: many(D.budgetedN) });
  else land("budgeted", "Budgeted", F(D.budgeted), many(D.budgetedN), tb, [Q.ap[0] + 30, under], "teal");
  // ----- a count, not an amount: one lamp per project
  const lw = Math.max(tw("PCDs received", 13, 600), tw(`${num(D.pcd)} of ${many(D.projects)}`, 13, 500) + 12) + 4;
  const n = Math.max(1, Math.round(D.projects)), x0 = g + lw + 26, x1 = W - Math.max(110, g), pitch = Math.min(14, (x1 - x0) / Math.max(1, n - 1)), y0 = H - 30; G.pitch = pitch;
  G.lamps = Array.from({ length: n }, (_, i) => [x0 + i * pitch, y0]);
  G.label("pcd", g, H - 52, lw, 44, { row: 1, n: "PCDs received", f: "", s: `<b style='display:inline;font-size:17px'>${num(D.pcd)}</b> of ${many(D.projects)}` });
  G.pcdBox = [g, H - 52, x0 + (n - 1) * pitch - g + 12, 44];
  const c = col("carry"), v = col("unpaid"), cl = c.x; G.shore = [(v.x + v.col + cl) / 2, (G.pools.carry ? G.pools.carry.b[1] : c.py) - 46, H - 62];
  G.note = [Math.max(cl, G.shore[0] + 40), G.shore[1] + 12, W - cl - 20, tw("Earlier years, kept apart", 12.5, 500) < W - 14 - Math.max(cl, G.shore[0] + 40) ? "Earlier years, kept apart" : "Earlier years"];
  // ----- how much of each stage goes on: a tag on the water at every fork
  const rate = RATES(V), tag = (i, t, off, w) => { const tx = rate[i][1], wt = tw(tx, 12.5, 600) + 20, th = w * S, p = at(t, th < 26 ? off * S - 15 : (off + w / 2) * S); G.tags.push({ x: p[0], y: p[1], w: wt, s: tx, k: rate[i][0] }); }, bl = G.labels.find(l => l.k === "budgeted" && l.onflow), rw3 = tw(rate[2][1], 12.5, 600) + 20;
  if (V.su > 0 && V.df > 0) tag(0, b1 + 10, 0, V.df); if (V.approved > 0 && V.df > 0) tag(1, b2 + 10, 0, V.approved);
  if (V.relA > 0) tag(2, Math.max(b3 + 22, bl ? bl.x + bl.w + 10 + rw3 / 2 : 0), a0, V.relA); if (V.paid > 0) tag(3, b4 + 62, a0, V.paid);
  scaleKey(G, tw, [col("suCut") ? G.pools.suCut.c[0] + col("suCut").w * .6 : g + 120, 300], (x, y, w, h, m) => dry(x, y, w, h, m) && !G.tags.some(l => x < l.x + l.w / 2 + 10 && x + w + 10 > l.x - l.w / 2 && y < l.y + 18 && y + h + 18 > l.y) && !(x + w > G.shore[0] - 12 && y + h > G.shore[1] - 12));
  return G;
}
// one amount drawn both ways: a current that wide running into a pool that large, on the dry land nearest the first pool
function scaleKey(G, tw, near, free, y0 = 100) {
  let best = null; const { K, S } = G;
  for (const amt of [100, 50, 25, 10, 5]) {
    const r = Math.sqrt(amt * K / Math.PI), th = amt * S; if (r > 66 || r < 8) continue; const inside = r > 27, len = 26, cap = tw("100M", 13, 650) + 6;
    const w = len + 2 * r + (inside ? 0 : cap + 6), h = Math.max(2 * r, 20);
    for (let y = y0; y < G.H - 60 - h; y += 4) for (let x = y0 < 99 ? 8 : 14; x < G.W - w - 14; x += 6) { const c = Math.hypot(x + w / 2 - near[0], (y + h / 2 - near[1]) * 1.2); if ((!best || c < best.c) && c < (y0 < 99 ? 90 : G.W * .3) && free(x, y, w, h, 7)) best = { x, y, w, h, c, r, th, amt, len, inside, cap }; }
    if (best) break;
  }
  G.key = best;
}

function tall(W, D, tw) {
  const V = amounts(D), e = clamp((W - 358) / 440), nar = clamp((358 - W) / 38), S = Math.min(lerp(118 - 10 * nar, 214, e) / V.top, W * .245 / Math.max(1, V.df, V.approved, V.released)), Lx = Math.round(lerp(12 - 4 * nar, 24, e)), txt = WORDS(D, V, true);
  const fs = lerp(20.5, 28, e), pf = Math.round(lerp(22, 30, e)), left = ["su", "df", "approved", "released", "paid"], Lw = Math.ceil(Math.max(...left.map(k => Math.max(tw(txt[k][1], fs, 650) * .97, ...txt[k][2].map(t => tw(t, 12.5, 500)))), tw("Payments made", 13, 600)) + 3 + lerp(0, 34, e)), T = Lx + Lw + lerp(11 - 4 * nar, 24, e);
  const G = base(W, true, T, S, V, lerp(6, 9, e)), { at } = G, R = W - lerp(10 - 4 * nar, 22, e), edge = (t, a) => at(t, a * S)[0], n = Math.max(1, Math.round(D.projects)), rows = Math.ceil(n / Math.floor((W - 24) / 7.2));
  const size = (k, f, alt, av = 0) => { const [a, b, s0] = txt[k], s = alt || s0, two = k === "suCut" && av < 172; const nm = two ? slim3 ? ["Not", "recommended", "by DF"] : ["Not recommended", "by DF"] : null; return { w: Math.max(...(nm ? nm.map(t => tw(t, 12, 600) - 3) : [tw(a, 13, 600)]), tw(b, f, 650) * .97, ...s.map(t => tw(t, 12, 500))) + 4, h: (nm ? 17 * nm.length : 17) + f * 1.12 + 16 * s.length, s, n: nm ? `<span style='display:block;font-size:12px;color:inherit;white-space:nowrap'>${nm.join("<br>")}</span>` : a }; };
  const lh = k => (tw(txt[k][0], 13, 600) > Lw ? 34 : 17) + fs * 1.12 + 17.2 * txt[k][2].length;
  const cx0 = lerp(158 - 14 * nar, .40 * W, e), ew = V.early * S / 2, pp = V.paid * S;
  let B, slim3 = 0; const duo = W >= 560, earlyW = tw(`${many(D.releasedEarlyN)} not approved`, 13, 500) + 2;
  const lay = K => {
    const b = B = {}, box = (k, amt, top, after, right, pf0) => {                      // a pool as wide as the bank allows, its figure inside or just below
      const x0 = Math.max(edge(top, after), edge(top + 60, after)) + lerp(18 - 5 * nar, 34, e), av = right - x0, A = amt * K; let t = size(k, pf0, null, av); const w = Math.max(6, Math.min(av, Math.sqrt(A / FILL * 2.5))), h = A / FILL / w, fits = () => A > 0 && h >= t.h + 15 && w * (h > t.h * 1.5 ? .97 : .92) >= t.w; let inside = fits(); if (!inside && k === "remaining") { const u = t; t = size(k, pf0, [`${pct(V.remaining, V.df, 1)} of DF`, "not approved"]); inside = fits(); if (!inside && u.w <= av) t = u; }
      if (!inside && k !== "suCut" && tw(txt[k][0], 13, 600) > av) t = { ...t, h: t.h + 17 };
      const px = inside ? x0 + (av - w) * lerp(.7, .3, e) : x0 + Math.max(0, (Math.min(av, t.w) - w) / 2 + (av - Math.min(av, t.w)) * .3 * e), end = inside ? top + h : top + (A > 0 ? h + 6 : 0) + t.h; return { k, amt, x: A > 0 ? px : x0, y: top, w: A > 0 ? w : 0, h: A > 0 ? h : 0, inside, t, end, lx: inside ? px + w * .03 : x0 + (av - Math.min(av, Math.max(t.w, w))) * .3 * e, lw: inside ? w * .94 : Math.min(av, Math.max(t.w, w)), fs: pf0 };
    };
    b.cut = 9 + lh("su") + 14; let y = b.cut; if (V.suCut > .05) { b.suCut = box("suCut", V.suCut, b.cut + 44, V.df, Math.min(R + 4, W - 4), pf); if (!b.suCut.inside) { slim3 = 1; const c = box("suCut", V.suCut, b.cut + 44, V.df, Math.min(R + 4, W - 4), pf); slim3 = 0; if (c.inside || b.suCut.t.w > b.suCut.lw + .5) b.suCut = c; } y = b.suCut.end; } else b.cut += 10;
    b.df0 = b.cut + 58; b.ldf = b.df0 + 14; b.rem = Math.max(b.ldf + lh("df") + 2, y + (b.suCut && !b.suCut.inside ? 40 : 20) - lerp(66, 40, e) - (b.suCut && b.suCut.inside ? 0 : 22 * (1 - e))); b.remaining = box("remaining", V.remaining, b.rem + 66, V.approved, V.early > 0 ? R - 4 - Math.max(0, ew * 2 - 5) : R, pf); y = b.remaining.end;
    b.ap0 = b.rem + 70; b.lap = b.ap0 + 10; b.lb = Math.max(y + 4, b.lap - 6); b.slim = R - Math.max(edge(b.lb, V.approved), edge(b.lb + 60, V.approved)) - lerp(20, 34, e) - (V.early > 0 ? 6 : 0) < 124; b.ln = duo ? b.lb : b.lb + (b.slim ? 58 : 44); y = b.ln + (b.slim ? 56 : 42);
    // approved, not yet released: on the left bank while it is small, else on the right
    const A = V.anr * K, lwid = Lw - 8; b.up = A < lwid * 128 * FILL; const rib = V.anr * S; const tL = b.lap + lh("approved") + 10; let relMin;
    if (V.anr <= .05) { b.anr = Math.max(tL - 6, y - 30); relMin = b.anr + 60; }
    else if (b.up) { const w = Math.min(lwid, Math.sqrt(A / FILL * 1.4), A / FILL / Math.max(1, rib * 1.25)), h = A / FILL / w; b.pl = { x: Lx + (lwid - w) * .4, y: tL, w, h }; b.anr = tL + h / 2 - 32; b.lanr = tL + h + 5; relMin = b.lanr + 50; }
    else { b.anr = Math.max(tL - 20, y + 4 + V.anr * S * .34); b.approvedNotReleased = box("approvedNotReleased", V.anr, b.anr + 50 + V.anr * S * .24, V.relA, V.early > 0 ? R - 16 : R, pf); y = b.approvedNotReleased.end; relMin = b.anr + 86; }
    b.join = V.early > 0 ? Math.max(b.anr + 96, y + 30 + ew) : b.anr + 80; b.run = b.join - 27; b.re0 = b.anr + 90; b.lre = Math.max(relMin + 9, b.re0 + 8); b.le = b.run + 12 + ew; b.unp = Math.max(b.lre + lh("released") - 18, V.early > 0 ? b.le + (duo || earlyW <= R - (T + V.approved * S + 26) ? 42 : 58) : y + 6);
    b.unpaid = box("unpaid", V.unpaid, b.unp + 38, (b.up ? V.anr : 0) + V.paid, R, pf + 1); b.lpa = Math.max(b.unp + 50, b.lre + lh("released") + 14); b.exit = Math.max(b.lpa + lh("paid") + 14 + pp * .72, b.unp + 150);
    b.div = Math.max(b.unpaid.end + 10, pp > 30 ? b.exit + pp * .3 : 0); b.carry = box("carry", V.carry, b.div + 12, 0, R, pf); const cx = cx0; { const c = b.carry, A = V.carry * K, w = Math.min(R - cx, Math.sqrt(A / FILL * 2.6)); if (A > 0) { const h = A / FILL / w; c.inside = h >= c.t.h + 8 && w * .94 >= c.t.w; c.w = w; c.h = h; c.x = c.inside ? cx + (R - cx - w) * lerp(1, .3, e) : cx + Math.max(0, (Math.min(R - cx, c.t.w) - w) / 2); c.lx = c.inside ? c.x + w * .03 : cx; c.lw = c.inside ? w * .94 : R - cx; c.end = c.inside ? c.y + h : c.y + h + 6 + c.t.h; } else { c.lx = cx; c.lw = R - cx; c.end = c.y + c.t.h; } }
    b.pcd = Math.max(b.carry.end, b.exit + V.paid * S / 2 + 6) + 5; return b.pcd + 30 + rows * 8;
  };
  const top = lerp(43, 118, e); let a = 0; for (const goal of [822, 846, 872, 900, 925]) { a = largest(lay, goal, top); if (a > top * .72) break; } if (a <= top * .72) for (const goal of [846, 880, 915, 950]) { a = largest(lay, goal, top); if (a > top * .24) break; }      // unusual proportions may take a little more height
  G.K = a; G.H = Math.round(lay(a)); const b = B; G.up = b.up; const up = b.up, a0 = up ? V.anr : 0;
  const Q = G.Q = { su: [-40, b.cut - 4], df: [b.df0, b.rem], ap: [b.ap0, b.anr], re: [Math.min(b.re0 + 14, b.unp - 20), b.unp], pa: [b.unp + 60, G.H], cut: b.cut, rem: b.rem, anr: b.anr, unp: b.unp, join: b.join };
  const seeds = { suCut: 5, remaining: 11, approvedNotReleased: 3, unpaid: 21, carry: 8 }, list = ["suCut", "remaining", "approvedNotReleased", "unpaid", "carry"].map(k => b[k]).filter(Boolean);
  for (const c of list) G.pool(c.k, c.amt, c.x, c.y, c.w, c.h, seeds[c.k]); if (b.pl) G.pool("approvedNotReleased", V.anr, b.pl.x, b.pl.y, b.pl.w, b.pl.h, 3, 2.3);
  const rx = Math.max(edge(b.lb, V.approved), edge(b.ln + 40, V.approved)) + lerp(20, 34, e), rw = R - rx - (V.early > 0 ? 6 : 0), fz = rw < 152 ? 15 : 17, bx = tw("Budgeted", 13, 600) + tw(F(D.budgeted), 17, 650) + tw(many(D.budgetedN), 13, 500) + 52;
  const lane = (from, amt) => (from + amt / 2) * S, fall = (k, off, t, share = .55) => { const p = G.pools[k]; if (!p) return null; const q = p.b, s = at(t, off), w = q[2] - q[0], end = [q[0] + w * share, q[1] + Math.min(lerp(26, 50, e), (q[3] - q[1]) * .5)], dx = end[0] - s[0], d = end[1] - s[1]; return G.peel(t, off, end, dx > 60 ? [lerp(.62, .3, e), lerp(.78, .95, e)] : [.25, .97], Math.max(24, .5 * d, G.V[k === "approvedNotReleased" ? "anr" : k] * S * .6), Math.max(20, .42 * Math.hypot(dx, d) * .8)); };
  if (V.suCut > .05) G.add("suCut", V.suCut, fall("suCut", lane(V.df, V.suCut), b.cut, lerp(.5, .34, e)), { split: b.cut });
  if (V.remaining > 0) G.add("remaining", V.remaining, fall("remaining", lane(V.approved, V.remaining), b.rem, .36), { split: b.rem });
  if (V.anr > .05) { if (up) { const p = b.pl; G.add("approvedNotReleased", V.anr, G.peel(b.anr, lane(0, V.anr), [p.x + p.w * .7, p.y + p.h / 2], [-1, .1], 26, 26), { split: b.anr }); } else G.add("approvedNotReleased", V.anr, fall("approvedNotReleased", lane(V.relA, V.anr), b.anr, .4), { split: b.anr }); }
  const un = V.unpaid > 0 ? fall("unpaid", lane(a0 + V.paid, V.unpaid), b.unp, .36) : null, out = off => { const t = b.exit - 58, s = at(t, off); return G.run(-40, t, off).concat(bezier(s, G.dir(t), [-24, b.exit + off * .1], [-1, .1], 42, 70)); };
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
  for (const c of list) { const [, f] = txt[c.k], s = c.t.s; G.label(c.k, c.lx, c.inside ? c.y + (c.h - c.t.h) / 2 + (c.k === "suCut" ? Math.min(16, (c.h - c.t.h) / 2 - 6) : 3.5) : c.end - c.t.h, c.lw, c.t.h, { n: c.t.n, f, s: s.join("<br>"), fs: c.fs, mid: 1, wet: c.inside ? 1 : 0 }); }
  if (b.pl) G.label("approvedNotReleased", Lx, b.lanr, Lw, 48, { n: "", f: "", s: `<b style='font-size:16px;display:inline'>${F(V.anr)}</b> approved, not yet released` });
  G.label("budgeted", rx, b.lb, duo ? bx - 16 : rw, b.slim ? 56 : 44, { row: b.slim ? 0 : 1, stack: b.slim ? 1 : 0, fs: fz, n: "Budgeted", f: F(D.budgeted), s: many(D.budgetedN) }); G.label("nonBudgeted", duo ? rx + bx : rx, b.ln, duo ? rw - bx : rw, b.slim ? 56 : 44, { row: b.slim ? 0 : 1, stack: b.slim ? 1 : 0, fs: fz, n: "Non-budgeted", f: F(V.nonB), s: many(D.nonBudgetedN) });
  if (V.early > 0) G.label("releasedEarly", rx + 2, b.le, R - rx - 2, 44, { n: "", f: "", s: `<b style='font-size:16px;display:inline'>${F(V.early)}</b> released early${duo || earlyW <= R - rx - 2 ? ",<br>" : ", "}${many(D.releasedEarlyN)} not approved` });
  const per = Math.ceil(n / rows), pitch = Math.min(12, (W - 2 * Lx - 6) / Math.max(1, per - 1)); G.pitch = pitch; G.lamps = Array.from({ length: n }, (_, i) => [Lx + 3 + (i % per) * pitch, b.pcd + 28 + Math.floor(i / per) * 8]);
  G.label("pcd", Lx, b.pcd, W - 2 * Lx, 44, { row: 1, n: "PCDs received", f: "", s: `<b style='display:inline;font-size:16px'>${num(D.pcd)}</b> of ${many(D.projects)}`, pcd: 1 }); G.pcdBox = [4, b.pcd - 2, W - 8, G.H - b.pcd];
  const rate = RATES(V), tag = (i, t, off, w, dx = 0) => { const s = rate[i][1].split(' of ')[0], wt = tw(s, 12.5, 600) + 18, p = at(t, (off + w / 2) * S); G.tags.push({ x: clamp(p[0] + dx, T - 5 + wt / 2, W - wt / 2 - 4), y: p[1], w: wt, s, k: rate[i][0] }); };
  if (V.su > 0 && V.df > 0) tag(0, b.cut + 4, 0, V.df); if (V.approved > 0 && V.df > 0) tag(1, b.rem + 2, 0, V.approved); if (V.relA > 0) tag(2, V.relA * S < 24 ? Math.max(b.anr + 26, b.ln + (b.slim ? 56 : 44) + 14) : b.anr + 26, a0, V.relA); if (V.paid > 0) tag(3, b.unp - 8, a0, V.paid);
  scaleKey(G, tw, [Lx + Lw / 2, (8 + lh("su") + b.ldf) / 2], (x, y, w, h, m) => { const hit = p => p[0] > x - m && p[0] < x + w + m && p[1] > y - m && p[1] < y + h + m; return !G.routes.some(r => r.p.some(p => p[0] + r.w / 2 > x - m && p[0] - r.w / 2 < x + w + m && p[1] > y - m && p[1] < y + h + m)) && !Object.values(G.pools).some(q => q.p.some(hit)) && !G.labels.some(l => x < l.x + l.w + 4 && x + w + 4 > l.x && y < l.y + l.h + 4 && y + h + 4 > l.y) && !G.tags.some(l => x < l.x + l.w / 2 + 4 && x + w + 4 > l.x - l.w / 2 && y < l.y + 14 && y + h + 14 > l.y); }, 60);
G.shoreY = b.div + 3; G.shoreX = cx0 - 8;
  return G;
}
const layout = (W, D, tw) => {
  const G = (W < 980 ? tall : wide)(W, D, tw), V = G.V, a0 = G.up ? V.anr : 0;
  G.gauges = [["su", 0, V.su], ["df", 0, V.df], ["approved", 0, V.approved], ["released", a0, G.relEnd], ["paid", a0, a0 + V.paid]].map(([k, a, b]) => { const l = G.labels.find(l => l.k === k); return { k, t: clamp(G.phone ? l.y + 30 : l.x + 1, ...({ su: [0, G.Q.su[1] - 20], df: [G.Q.df[0] - 10, G.Q.df[1] - 6], approved: [G.Q.ap[0] - 10, G.Q.ap[1] - 6], released: [V.early > 0 ? G.Q.join + 14 : G.Q.re[0], G.Q.re[1] - 6], paid: [G.Q.pa[0], 1e9] }[k])), a: a * G.S, b: b * G.S }; });   // each measure hangs from its own figure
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
function caustics(n, T) {                                        // tileable net of light on the floor of clear water
  const c = mk(n, n), x = c.getContext("2d"), im = x.createImageData(n, n), d = im.data, I = .0052;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = i / n * TAU - 250, py = j / n * TAU - 250; let a = px, b = py, s = 1;
    for (let k = 0; k < 5; k++) { const t = T * (1 - 3.5 / (k + 1)), A = px + Math.cos(t - a) + Math.sin(t + b), B = py + Math.sin(t - b) + Math.cos(t + a); a = A; b = B; s += 1 / Math.hypot(px / (Math.sin(a + t) / I), py / (Math.cos(b + t) / I)); }
    const v = Math.pow(Math.abs(1.17 - Math.pow(s / 5, 1.4)), 7), o = (j * n + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = clamp((v - .10) * 1.25) * 255;
  }
  x.putImageData(im, 0, 0); return c;
}
let TILES = null;
function noise(seed) { const r = rng(seed), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r(); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const g = (a, b) => t[(a & 63) + (b & 63) * 64]; return lerp(lerp(g(xi, yi), g(xi + 1, yi), fx), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), fx), fy); }; }

function landRow(y, L, { w: w1, h: h1, sd, hgt, hill, pw, ph }, S0, lineC, dark) {
  for (let X = 0; X < w1; X++) {                 // the land
    const i = y * w1 + X, o = i * 4, s = -sd[i]; let r = S0[0], g = S0[1], b = S0[2]; L[o + 3] = 255;
    if (s > -1) {
      const u = clamp(X / 4 - .375, 0, pw - 1.001), v = clamp(y / 4 - .375, 0, ph - 1.001), a = u | 0, c = v | 0, fx = u - a, fy = v - c, k = c * pw + a, k00 = (1 - fx) * (1 - fy), k10 = fx * (1 - fy), k01 = (1 - fx) * fy, k11 = fx * fy, lv = hgt[k] * k00 + hgt[k + 1] * k10 + hgt[k + pw] * k01 + hgt[k + pw + 1] * k11, hl = hill[k] * k00 + hill[k + 1] * k10 + hill[k + pw] * k01 + hill[k + pw + 1] * k11;
      const lift = dark ? hl * -5 + 3 : hl * -3.2 - 2.2; r += lift; g += lift * 1.05; b += lift * 1.2; const idx = Math.round(lv), fr = Math.abs(lv - idx) * 15; if (fr < .82) { const ln = clamp(1.05 - fr / .77) * (idx % 4 === 0 ? 1 : .55) * smooth(9, 24, s) * (dark ? .125 : .11); r = lerp(r, lineC[0], ln); g = lerp(g, lineC[1], ln); b = lerp(b, lineC[2], ln); }
      if (s < 60) { const k2 = Math.exp(-Math.max(0, s) / 9); if (dark) { const lip = Math.exp(-Math.max(0, s) / .9) * .16; r += 120 * lip + 4 * k2; g += 150 * lip + 7 * k2; b += 180 * lip + 10 * k2; } else { const e = Math.exp(-Math.max(0, s) / 1.3) * .16; r += (255 - r) * k2 * .7 - 90 * e; g += (255 - g) * k2 * .7 - 60 * e; b += (255 - b) * k2 * .7 - 30 * e; } }      // worn edge of the bank
    }
    L[o] = r; L[o + 1] = g; L[o + 2] = b;
  }
}
function waterRow(y, A, { w: w1, h: h1, sd, face, still, dep, pw, ph }, cd, w, h, q, dark, phone) {
  const iq = 1 / q, wm = w1 - 1.001, hm = h1 - 1.001;
  const cy = clamp((y + .5) * iq - .5, 0, hm), ry = Math.round(cy) * w1; for (let X = 0; X < w; X++) {                 // the water
    const cx = clamp((X + .5) * iq - .5, 0, wm); if (sd[ry + Math.round(cx)] < -1.6) continue;
    const xi = cx | 0, yi = cy | 0, ex = cx - xi, ey = cy - yi, p = yi * w1 + xi, w00 = (1 - ex) * (1 - ey), w10 = ex * (1 - ey), w01 = (1 - ex) * ey, w11 = ex * ey, sdv = sd[p] * w00 + sd[p + 1] * w10 + sd[p + w1] * w01 + sd[p + w1 + 1] * w11, c = clamp(.5 + sdv * q); if (c <= .001) continue;
    const d = Math.max(0, sdv), fc = face[p] * w00 + face[p + 1] * w10 + face[p + w1] * w01 + face[p + w1 + 1] * w11, u = clamp(cx / 4 - .375, 0, pw - 1.001), v = clamp(cy / 4 - .375, 0, ph - 1.001), a = u | 0, e2 = v | 0, fx = u - a, fy = v - e2, k = e2 * pw + a, k00 = (1 - fx) * (1 - fy), k10 = fx * (1 - fy), k01 = (1 - fx) * fy, k11 = fx * fy, kc = k * 4, kd4 = kc + pw * 4;
    const st = still[k] * k00 + still[k + 1] * k10 + still[k + pw] * k01 + still[k + pw + 1] * k11, n = dep[k] * k00 + dep[k + 1] * k10 + dep[k + pw] * k01 + dep[k + pw + 1] * k11; let r = cd[kc] * k00 + cd[kc + 4] * k10 + cd[kd4] * k01 + cd[kd4 + 4] * k11, g = cd[kc + 1] * k00 + cd[kc + 5] * k10 + cd[kd4 + 1] * k01 + cd[kd4 + 5] * k11, b = cd[kc + 2] * k00 + cd[kc + 6] * k10 + cd[kd4 + 2] * k01 + cd[kd4 + 6] * k11;
    const dp = 1 - Math.exp(-d / (phone ? lerp(13, 11, st) : lerp(17, 26, st))), sh = d < 14 ? sd[Math.max(0, yi - 6) * w1 + Math.max(0, xi - 4)] * (1 - ey) + sd[Math.max(0, yi - 5) * w1 + Math.max(0, xi - 4)] * ey : 9, cast = d < 14 ? 1 - smooth(-6, 6, sh) : 0, o = (y * w + X) * 4;       // cast: the shadow the bank throws on the water
    if (dark) {
      const kd = lerp(.70, .60, st) + n * lerp(.26, .14, st), zr = r * Math.pow(r / 255, .55) * kd, zg = g * Math.pow(g / 255, .55) * kd, zb = b * Math.pow(b / 255, .55) * kd; r = lerp(r * .92, zr + 1, dp); g = lerp(g * .92, zg + 4, dp); b = lerp(b * .92, zb + 9, dp);
      const m = 1 - .46 * cast; r *= m; g *= m; b *= m; if (d < 26) { const f = clamp(-fc), lit = Math.exp(-d / 4.5) * f * .55, edge = Math.exp(-d / 1.1) * (.16 + f * .42); r += (255 - r) * (lit * .35 + edge); g += (255 - g) * (lit * .4 + edge); b += (255 - b) * (lit * .42 + edge); }
    } else {
      const kk = lerp(.58, lerp(.96, .80, st), dp) + n * .12, dk2 = dp * lerp(.10, .02, st); r = lerp(255, r, kk) * (1 - dk2); g = lerp(255, g, kk) * (1 - dk2 * .7); b = lerp(255, b, kk) * (1 - dk2 * .4);
      const m = .34 * cast; r = lerp(r, 24, m); g = lerp(g, 52, m); b = lerp(b, 88, m); if (d < 26) { const lit = Math.exp(-Math.abs(d - 4) / 2.4) * clamp(-fc) * .5; r += (255 - r) * lit; g += (255 - g) * lit; b += (255 - b) * lit; const e = 1 - Math.exp(-d / 1.1) * .46; r *= e; g *= e; b *= e; }
    }
    if (st > .3) { const lv = (d + n * 5) / 13, fr = Math.abs(lv - Math.round(lv)) * 13; if (fr < .8) { const e = (1 - fr / .8) * smooth(.4, .9, st) * smooth(5, 12, d) * (dark ? .10 : .13); if (dark) { r += (230 - r) * e; g += (238 - g) * e; b += (250 - b) * e; } else { r += (60 - r) * e * .8; g += (90 - g) * e * .8; b += (120 - b) * e * .8; } } }   // depth lines, only where the water is still
    A[o] = r; A[o + 1] = g; A[o + 2] = b; A[o + 3] = c * 255;
  }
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
  const pad = 1.5, rad = (a, z) => Math.max(1.4, Math.sqrt(a * G.K * z / Math.PI)), y0 = ph ? 6 : 92, y1 = G.H - (ph ? 8 : 64), pool = G.pools[k], c0 = pool ? [pool.c[0], Math.max(pool.c[1], ph ? 0 : G.H * .66)] : [G.W / 2, G.H * .7], hh = ph ? 32 : 70, note = ph ? 58 : 22;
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

CONCEPTS.river = {
  name: "The river",
  idea: "This year's budget as one river: the current gets narrower at every step, whatever stays behind lies in its own pool, and each pool of waiting money opens into its projects.",
  mount(root, { D, mode, reduced, openList, openProject }) {
    if (!document.getElementById("c-river-style")) { const s = document.createElement("style"); s.id = "c-river-style"; s.textContent = STYLE; document.head.appendChild(s); }
    const box = document.createElement("div"); box.className = "c-river" + (reduced ? " still" : ""); root.appendChild(box);
    const head = document.createElement("div"); head.className = "c-river-head"; box.appendChild(head);
    head.innerHTML = `<button type="button" class="back" hidden aria-label="Back to the river">\u2190<span> Back</span></button><div class="c-river-say"><h3></h3><p aria-live="polite"></p></div><span class="c-river-rule"></span><button type="button" class="go" hidden></button>`;
    const [bBack, bGo] = head.querySelectorAll("button"), hT = head.querySelector("h3"), hP = head.querySelector("p"), hR = head.querySelector(".c-river-rule");
    const el = document.createElement("div"); el.className = "c-river-pic"; box.appendChild(el);
    const cv = ["land", "water", "light", "anim"].map(() => { const c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true"); el.appendChild(c); return c; });
    const [cLand, cWater, cLight, cAnim] = cv, veils = [0, 1].map(() => { const c = document.createElement("canvas"); c.className = "c-river-veil"; c.setAttribute("aria-hidden", "true"); el.appendChild(c); return c; });
    const key = document.createElement("p"); key.className = "c-river-key"; el.appendChild(key); const note = document.createElement("p"); note.className = "c-river-key"; el.appendChild(note);
    const glade = document.createElement("div"); glade.className = "c-river-glade"; glade.tabIndex = -1; glade.style.outline = "none"; const sheet = document.createElement("canvas"), cDisc = document.createElement("canvas"); sheet.className = "sheet"; for (const c of [sheet, cDisc]) { c.setAttribute("aria-hidden", "true"); glade.appendChild(c); } el.appendChild(glade);
    const V0 = amounts(D), n = many, share = (a, b) => pct(a, b);
    const split = (k, f) => { const r = rowsOf(D, k), a = [0, 0], b = [0, 0]; for (const x of r) { const t = PARTS[k].group(x.p) ? b : a; t[0]++; t[1] += x.a; } return f(a, b); };
    const TXT = {
      su: ["SU requested", `What was asked for in ${n(D.suProposals, "proposal")}, before the DF review.`, "gold", "View proposals"],
      df: ["DF recommended", `What DF recommended for this year: ${n(D.projects)}, ${share(V0.df, V0.su)} of the SU request.`, "blue"],
      approved: ["Approved", `Approved on ${num(D.approvedN)} of ${n(D.projects)}: ${share(V0.approved, V0.df)} of what DF recommended.`, "teal"],
      budgeted: ["Budgeted", `${n(D.budgetedN, "approved project")} that ${Math.round(D.budgetedN) === 1 ? "was" : "were"} in the original CAPEX plan.`, "teal"],
      nonBudgeted: ["Non-budgeted", D.nonBudgetedN > 0 ? `${n(D.nonBudgetedN, "approved project")} added after the plan: the light green strand along the lower bank.` : "No approved project was added after the plan.", "nb"],
      released: ["Released", V0.early > 0 ? `Released on ${n(D.releasedN)}: ${F(V0.relA)} on approved projects (${share(V0.relA, V0.approved)} of approved) and ${F(V0.early)} on ${num(D.releasedEarlyN)} not yet approved.` : `Released on ${n(D.releasedN)}: ${share(V0.relA, V0.approved)} of the approved budget.`, "cyan"],
      releasedEarly: ["Released before approval", `Released on ${n(D.releasedEarlyN)} still awaiting approval, so it reaches the release from the side.`, "cyan"],
      paid: ["Payments made", `What has been paid so far: ${share(V0.paid, V0.released)} of the released budget.`, "violet", "View payments"],
      suCut: ["Not recommended by DF", "The part of the SU request that DF did not recommend. It is not in this year's budget.", "gold", "View details"],
      remaining: ["Remaining CAPEX", split("remaining", (a, b) => a[0] && b[0] ? `Waiting for approval: ${n(a[0])} without a PDD yet (${F(a[1])}) and ${num(b[0])} further on (${F(b[1])}).` : `Recommended by DF and waiting for approval: ${n(D.remainingN)}.`), "wait"],
      approvedNotReleased: ["Approved, not yet released", split("approvedNotReleased", (a, b) => a[0] && b[0] ? `${n(a[0])} with nothing released yet (${F(a[1])}) and ${num(b[0])} part released (${F(b[1])}).` : `The part of the approved budget still to be released: ${share(V0.anr, V0.approved)} of approved.`), "wait"],
      unpaid: ["Released, not yet paid", V0.unpaid > 0 ? split("unpaid", (a, b) => a[0] && b[0] ? `${n(a[0])} with nothing paid yet (${F(a[1])}) and ${num(b[0])} part paid (${F(b[1])}).` : `${share(V0.unpaid, V0.released)} of the released budget has not been paid yet, on ${n(D.unpaidN)}.`) : "Everything released so far has been paid.", "wait"],
      carry: ["Carry forward", `Pending from ${n(D.carryN)} of earlier years. It lies apart and is not part of this year's figures.`, "muted"],
      pcd: ["PCDs received", `Received for ${num(D.pcd)} of ${n(D.projects)}. Each lamp is one project; this is a count, not an amount.`, "teal"]
    };
    const SHORT = { released: V0.early > 0 ? `${F(V0.relA)} on approved projects, ${F(V0.early)} on ${num(D.releasedEarlyN)} not yet approved.` : null, releasedEarly: `On ${n(D.releasedEarlyN)} still awaiting approval.`, nonBudgeted: D.nonBudgetedN > 0 ? "Added after the plan: the light green strand." : null, carry: "Pending from earlier years. Not part of this year.", pcd: "A count: each lamp is one project.", approved: `On ${num(D.approvedN)} of ${n(D.projects)}, ${share(V0.approved, V0.df)} of DF.`, df: `${share(V0.df, V0.su)} of the SU request.` };
    const AMT = { su: V0.su, df: V0.df, approved: V0.approved, budgeted: D.budgeted, nonBudgeted: V0.nonB, released: V0.released, releasedEarly: V0.early, unpaid: V0.unpaid, remaining: V0.remaining, approvedNotReleased: V0.anr, paid: V0.paid, carry: V0.carry, suCut: V0.suCut };
    const meas = mk(1, 1).getContext("2d"), tw = (t, fs, wt) => { meas.font = `${wt} ${fs}px ${sans}`; return meas.measureText(t.replace(/\d/g, "0")).width; }; let sans = "Inter, system-ui, sans-serif";
    let G, C, theme = mode, dead = false, field, scene, hot = null, touchSel = false, visible = true, raf = 0, first = true;
    const off = []; const on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };

    const probe = document.createElement("i"); probe.style.cssText = "position:absolute;visibility:hidden"; el.appendChild(probe);
    function colours() {                                          // whatever the host's theme: resolved from the variables on root, light or dark judged by the ink
      const px = mk(1, 1).getContext("2d", { willReadFrequently: true }), g = (n, d) => { probe.style.color = d; probe.style.color = `var(--${n}, ${d})`; px.clearRect(0, 0, 1, 1); px.fillStyle = d; px.fillStyle = getComputedStyle(probe).color; px.fillRect(0, 0, 1, 1); const v = px.getImageData(0, 0, 1, 1).data; return [v[0], v[1], v[2]]; }, lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
      const D0 = theme !== "light"; C = { surface: g("surface", D0 ? "#0F1E33" : "#FFFFFF"), ink: g("ink", D0 ? "#EAF1F8" : "#102A47"), soft: g("soft", D0 ? "#B9C7D6" : "#34506C"), gold: g("gold", "#E0A94A"), blue: g("blue", "#4A9BE0"), teal: g("teal", "#22C4A8"), cyan: g("cyan", "#2BD4D4"), violet: g("violet", "#8B7FD9"), amber: g("amber", "#E8A63C") };
      const dark = C.dark = lum(C.ink) > lum(C.surface), grey = dark ? [132, 142, 156] : [196, 204, 214]; sans = getComputedStyle(root).getPropertyValue("--sans").trim() || "Inter, system-ui, sans-serif";
      if (!dark) { const deep = [[20, 40, 70], .16]; for (const k of ["blue", "teal", "cyan", "violet"]) C[k] = mixc(C[k], ...deep); }
      const wait = C.wait = mixc(C.amber, [255, 150, 30], dark ? .3 : .35); C.nb = mixc(C.teal, dark ? [196, 226, 120] : [150, 190, 70], .62); C.su = mixc(C.gold, dark ? [214, 190, 140] : [222, 196, 142], .42);      // amber is kept for one meaning: money still waiting
      for (let i = 0; i < 6 && Math.hypot(C.su[0] - wait[0], C.su[1] - wait[1], C.su[2] - wait[2]) < 72; i++) C.su = mixc(C.su, dark ? [204, 192, 164] : [206, 194, 166], .22);      // a theme whose gold is orange must not read as waiting money
      const rl = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }; if (!dark) for (let i = 0; i < 12 && (rl(C.teal) + .05) / (rl(C.ink) + .05) < 6.4; i++) C.teal = mixc(C.teal, [196, 240, 228], .1); else for (let i = 0; i < 12 && rl(C.teal) > .40; i++) C.teal = mixc(C.teal, [0, 90, 80], .08);      // figures lie on this stretch
      C.pool = { suCut: mixc(C.gold, dark ? grey : [200, 194, 182], dark ? .62 : .74), remaining: wait, approvedNotReleased: wait, unpaid: wait, carry: dark ? [140, 157, 178] : [140, 160, 186] };
      box.style.setProperty("--card", css(mixc(C.surface, C.ink, dark ? .07 : 0))); box.style.setProperty("--em", css(C.surface, dark ? .42 : .5)); box.style.setProperty("--emb", css(C.ink, dark ? .28 : .3)); box.style.setProperty("--nb", css(dark ? C.nb : mixc(C.nb, [40, 90, 20], .5))); box.style.setProperty("--wait", css(C.wait)); box.style.setProperty("--wet", css(mixc(C.ink, C.soft, dark ? .08 : .12))); box.classList.toggle("lt", !dark);
    }
    const trunkColour = t => { const Q = G.Q, k = [[Q.su[1] - (G.phone ? 20 : 30), C.su], [Q.df[0] + 10, C.blue], [Q.df[1], C.blue], [Q.ap[0], C.teal], [Q.ap[1], C.teal], [Q.re[0], C.cyan], [Q.re[1], C.cyan], [Q.pa[0], C.violet]]; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mixc(k[i - 1][1], k[i][1], smooth(k[i - 1][0], k[i][0], t)); return C.violet; };
    const tracePoly = (c, p, close) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (close) c.closePath(); };

    // ---------- shape of the water: mask, distances (once per size) ----------
    function shape() {
      G.q = Math.min(window.devicePixelRatio || 1, G.phone ? 2 : 1.5); const w = G.W, h = G.H, n = w * h;      // the shape is worked out at one sample per CSS pixel and drawn at screen resolution
      const m = mk(w, h), x = m.getContext("2d", { willReadFrequently: true }); x.fillStyle = x.strokeStyle = "#fff"; x.lineJoin = "round";
      for (const r of G.routes) { tracePoly(x, r.p); x.lineWidth = r.w + (r.w > 6 ? .7 : 0); x.stroke(); }
      for (const k in G.pools) if (k !== "carry") { tracePoly(x, G.pools[k].p, 1); x.fill(); }
      const d = x.getImageData(0, 0, w, h).data, cov = new Float32Array(n); for (let i = 0; i < n; i++) cov[i] = d[i * 4 + 3] / 255;
      const gr = G.phone ? 5 : 10, soft = blur(cov, w, h, gr), win = .2 / gr; for (let i = 0; i < n; i++) if (soft[i] > .5 - win) cov[i] = Math.max(cov[i], smooth(.5 - win, .5 + win, soft[i]));   // fillets where a ribbon meets a pool
      if (G.V.df > G.V.su + .5) { const a = G.V.su * G.S, b = G.V.df * G.S + 3, t = G.Q.cut; x.globalCompositeOperation = "destination-out"; tracePoly(x, G.run(-40, t, a).concat([G.at(G.Q.df[0] + 10, b)], G.run(-40, G.Q.df[0] + 10, b).reverse()), 1); x.fill(); x.globalCompositeOperation = "source-over"; }      // DF above the SU request: the current widens at DF, it does not start wide
      if (G.pools.carry) { x.clearRect(0, 0, w, h); tracePoly(x, G.pools.carry.p, 1); x.fill(); const dc = x.getImageData(0, 0, w, h).data; for (let i = 0; i < n; i++) if (dc[i * 4 + 3]) cov[i] = Math.max(cov[i], dc[i * 4 + 3] / 255); }   // earlier years: never joined to this year's water
      const A = new Float32Array(n), B = new Float32Array(n); for (let i = 0; i < n; i++) { const a = cov[i]; A[i] = a > .996 ? 0 : a < .004 ? 1e12 : Math.pow(Math.max(0, .5 - a), 2); B[i] = a > .996 ? 1e12 : a < .004 ? 0 : Math.pow(Math.max(0, a - .5), 2); }
      edt(A, w, h); edt(B, w, h); const sd = A; for (let i = 0; i < n; i++) sd[i] = B[i] - A[i];                    // > 0 in the water, < 0 on land, in pixels from the bank
      const calm = blur(sd, w, h, 1, 2); for (let i = 0; i < n; i++) if (sd[i] < 3 && sd[i] > -3 && (sd[i] < 0 || calm[i] > sd[i] - .3)) sd[i] = calm[i];      // no steps along nearly level banks; thin strands keep their width
      const face = new Float32Array(n), sun = [-.55, -.83]; for (let y = 1; y < h - 1; y++) for (let X = 1; X < w - 1; X++) { const i = y * w + X; if (sd[i] > -2) face[i] = -((calm[i + 1] - calm[i - 1]) * sun[0] + (calm[i + w] - calm[i - w]) * sun[1]) / 2; }   // > 0 on the bank under the light, < 0 on the lit far bank
      // still water, relief of the land and slow variations: a quarter of the resolution is plenty
      const pw = Math.ceil(w / 4) + 1, ph = Math.ceil(h / 4) + 1, pc = mk(pw, ph), px = pc.getContext("2d", { willReadFrequently: true }); px.scale(.25, .25); px.fillStyle = "#fff"; for (const k in G.pools) { tracePoly(px, G.pools[k].p, 1); px.fill(); }
      const pd = px.getImageData(0, 0, pw, ph).data, still0 = new Float32Array(pw * ph), out = new Float32Array(pw * ph), hgt = new Float32Array(pw * ph), hill = new Float32Array(pw * ph), dep = new Float32Array(pw * ph), nz = noise(7), nz2 = noise(19);
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const o = j * pw + i; still0[o] = pd[o * 4 + 3] / 255; out[o] = Math.max(0, -sd[Math.min(h - 1, j * 4 + 2) * w + Math.min(w - 1, i * 4 + 2)]); }
      const still = blur(still0, pw, ph, 3), od = blur(out, pw, ph, 2);
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const o = j * pw + i, X = i * 4 + 2, y = j * 4 + 2; hgt[o] = od[o] / 15 + nz(X / 74, y / 74) + .5 * nz(X / 31 + 9, y / 31); dep[o] = nz2(X / 46, y / 30) - .5; hill[o] = ((od[j * pw + Math.min(pw - 1, i + 1)] - od[j * pw + Math.max(0, i - 1)]) * sun[0] + (od[Math.min(ph - 1, j + 1) * pw + i] - od[Math.max(0, j - 1) * pw + i]) * sun[1]) / 8; }
      scene = { w, h, sd, face, still, hgt, hill, dep, pw, ph };
      // coarse grid for ripples and the first flood
      const cell = G.phone ? 5 : 6, gw = Math.ceil(G.W / cell), gh = Math.ceil(G.H / cell), wet = new Uint8Array(gw * gh), T = new Float32Array(gw * gh).fill(1e9);
      for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const a = Math.min(w - 1, Math.round((i + .5) * cell)), b = Math.min(h - 1, Math.round((j + .5) * cell)); wet[j * gw + i] = sd[b * w + a] > -.1 ? 1 : 0; }
      const heap = [], src = (px, py, t) => { const i = clamp(px / cell | 0, 1, gw - 2), j = clamp(py / cell | 0, 1, gh - 2), o = j * gw + i; T[o] = t; heap.push(o); };
      if (G.phone) for (let y = 0; y < G.V.su * G.S; y += cell) src(G.at(4, y)[0], 6, 0); else for (let y = 2; y < G.V.su * G.S; y += cell) src(7, G.at(7, y)[1], 0);
      if (G.pools.carry) src(...G.pools.carry.c, (G.phone ? G.H : G.W) * .42);
      const flood = pass => { while (heap.length) { const next = []; for (const o of heap) for (const [a, l] of [[1, 1], [-1, 1], [gw, 1], [-gw, 1], [gw + 1, 1.41], [gw - 1, 1.41], [-gw + 1, 1.41], [-gw - 1, 1.41]]) { const p = o + a, x = p % gw; if (p < gw || p >= gw * (gh - 1) || x < 1 || x > gw - 2) continue; if (!pass && !wet[p]) continue; const t = T[o] + l * cell; if (t < T[p] - .01) { T[p] = t; next.push(p); } } heap.length = 0; for (const p of next) heap.push(p); } };
      flood(0); let max = 0; for (let i = 0; i < T.length; i++) if (T[i] < 1e8) { max = Math.max(max, T[i]); }
      for (let n = 0; n < 4; n++) { const U = T.slice(); for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const o = j * gw + i; if (T[o] > 1e8) { let s = 0, c = 0; for (const a of [1, -1, gw, -gw, gw + 1, gw - 1, 1 - gw, -1 - gw]) if (T[o + a] < 1e8) { s += T[o + a]; c++; } if (c) U[o] = s / c; } } T.set(U); }
      for (let j = 0; j < gh; j++) { T[j * gw] = T[j * gw + 1]; T[j * gw + gw - 1] = T[j * gw + gw - 2]; } for (let i = 0; i < gw; i++) { T[i] = T[gw + i]; T[(gh - 1) * gw + i] = T[(gh - 2) * gw + i]; }
      const rip = mk(gw, gh), rx = rip.getContext("2d"), rev = mk(gw, gh), vx = rev.getContext("2d");
      field = { cell, gw, gh, wet, T, max, h: new Float32Array(gw * gh), p: new Float32Array(gw * gh), rip, rx, ri: rx.createImageData(gw, gh), rev, vx, vi: vx.createImageData(gw, gh) };
      field.src = Object.keys(G.pools).filter(k => k !== "carry" && G.routes.some(r => r.k === k)).map((k, i) => { const r = G.routes.find(r => r.k === k), e = r.p[r.p.length - 1]; return { o: clamp(e[1] / cell | 0, 2, gh - 3) * gw + clamp(e[0] / cell | 0, 2, gw - 3), f: 1.05 + i * .13, a: .05 + .012 * Math.sqrt(r.w), ph: i * 1.7 }; });
    }

    // ---------- light and colour (once per size and theme) ----------
    let waterImg;
    function paint() {
      const q = G.q, w = Math.round(G.W * q), h = Math.round(G.H * q), { sd, face, still, hgt, hill, dep, pw, ph } = scene, w1 = scene.w, h1 = scene.h, dark = C.dark;
      const lw = pw, lh = ph, a = mk(lw, lh), x = a.getContext("2d", { willReadFrequently: true }); x.scale(.25, .25); x.lineJoin = "round";
      const Lm = G.phone ? G.H : G.W, tg = G.phone ? x.createLinearGradient(0, 0, 0, Lm) : x.createLinearGradient(0, 0, Lm, 0); for (let i = 0; i <= 60; i++) tg.addColorStop(i / 60, css(trunkColour(i / 60 * Lm)));
      const axis = G.phone ? 1 : 0;
      for (const bleed of [44, 16, 3]) {
        for (const k in G.pools) { x.fillStyle = x.strokeStyle = css(C.pool[k]); tracePoly(x, G.pools[k].p, 1); x.fill(); x.lineWidth = bleed; if (bleed > 4) x.stroke(); }
        for (const r of G.routes) {
          const cut = r.split != null ? Math.max(1, r.p.findIndex(p => p[axis] >= r.split - (G.phone ? 6 : 10))) : r.inPool ? 0 : r.p.length;
          x.lineWidth = r.w + bleed;
          if (cut > 1) { x.strokeStyle = tg; tracePoly(x, r.p.slice(0, cut + 1)); x.stroke(); }
          if (r.split != null) { const s = r.p[cut], e = r.p[r.p.length - 1], g = x.createLinearGradient(s[0], s[1], lerp(s[0], e[0], .8), lerp(s[1], e[1], .8)); const c0 = trunkColour(s[axis]), c1 = C.pool[r.k]; g.addColorStop(0, css(c0)); g.addColorStop(.3, css(mixc(c0, c1, .22))); g.addColorStop(.7, css(c1)); g.addColorStop(1, css(c1)); x.strokeStyle = g; tracePoly(x, r.p.slice(cut - 1)); x.stroke(); }
          if (bleed === 3 && r === G.routes[G.routes.length - 1] && G.nonBw > 7) { const b = G.nonB, s = b[0], e = b[b.length - 1], g = x.createLinearGradient(s[0], s[1], e[0], e[1]); g.addColorStop(0, css(C.nb, 0)); g.addColorStop(.3, css(C.nb)); g.addColorStop(.7, css(C.nb)); g.addColorStop(1, css(C.nb, 0)); x.strokeStyle = g; x.lineWidth = G.nonBw; tracePoly(x, b); x.stroke(); }
          if (r.inPool && bleed > 4) { const J = G.Q.join, g = G.phone ? x.createLinearGradient(0, r.p[0][1] + 30, 0, J + 10) : x.createLinearGradient(r.p[0][0], 0, J, 0); g.addColorStop(0, css(C.pool.remaining)); g.addColorStop(1, css(C.cyan)); x.strokeStyle = g; const i = r.p.findIndex(p => p[axis] >= J); x.lineWidth = r.w + 8; tracePoly(x, r.p.slice(0, i)); x.stroke(); }
        }
      }
      const cd = x.getImageData(0, 0, lw, lh).data;
      const small = mk(w1, h1), li = small.getContext("2d").createImageData(w1, h1), L = li.data, wat = mk(w, h), wx = wat.getContext("2d"), wi = wx.createImageData(w, h), A = wi.data, S0 = C.surface, lineC = dark ? mixc(C.soft, C.blue, .3) : mixc(C.ink, C.blue, .2);
      for (let y = 0; y < h1; y++) landRow(y, L, scene, S0, lineC, dark); for (let y = 0; y < h; y++) waterRow(y, A, scene, cd, w, h, q, dark, G.phone);
      small.getContext("2d").putImageData(li, 0, 0); const land = mk(w, h), lx = land.getContext("2d"); lx.imageSmoothingQuality = "high"; lx.drawImage(small, 0, 0, w, h); { const g = lx.createLinearGradient(0, 0, 0, 46 * q); g.addColorStop(0, css(C.surface)); g.addColorStop(1, css(C.surface, 0)); lx.fillStyle = g; lx.fillRect(0, 0, w, 46 * q); } wx.putImageData(wi, 0, 0);
      // seams between lanes in the current, and the non-budgeted strand
      wx.scale(q, q); lx.scale(q, q);
      wx.globalCompositeOperation = "source-atop"; const rs = rng(77);                    // silk: long still strokes along the flow
      for (const R of G.routes) { if (R.w < 6) continue; const len = R.p.length, nS = Math.round(len * R.w / (G.phone ? 26 : 34)); for (let i = 0; i < nS; i++) { const o = (rs() * 2 - 1) * R.w * .5, a = rs() * len | 0, l = 12 + rs() * 46 | 0, up = rs() > .45, seg = []; for (let k = a; k < Math.min(len, a + l); k += 2) seg.push([R.p[k][0] + R.N[k][0] * o, R.p[k][1] + R.N[k][1] * o]); if (seg.length < 4) continue; const e = seg[seg.length - 1], g = wx.createLinearGradient(seg[0][0], seg[0][1], e[0], e[1]), al = (.02 + rs() * .075) * (dark ? 1 : up ? 2.6 : .8) * (a > len - 30 ? .5 : 1), c = up ? [226, 242, 255] : dark ? [0, 10, 24] : [16, 60, 110]; g.addColorStop(0, css(c, 0)); g.addColorStop(.5, css(c, al)); g.addColorStop(1, css(c, 0)); tracePoly(wx, seg); wx.strokeStyle = g; wx.lineWidth = .8 + rs() * 2.6; wx.stroke(); } }
      wx.globalCompositeOperation = "source-over"; wx.lineCap = lx.lineCap = "round";
      const nb = G.nonB; if (nb) { tracePoly(wx, offsetPath(nb, -G.nonBw / 2 - .9, G.side));       const gs = nb[0], ge = nb[nb.length - 1], ng = wx.createLinearGradient(gs[0], gs[1], ge[0], ge[1]), sg = wx.createLinearGradient(gs[0], gs[1], ge[0], ge[1]), sc = dark ? [3, 12, 24] : [10, 50, 60], gc = dark ? mixc(C.nb, [255, 255, 255], .25) : mixc(C.nb, [40, 90, 20], .5); for (const [u, v] of [[0, 0], [.2, .5], [.8, .5], [1, 0]]) sg.addColorStop(u, css(sc, v)); wx.lineWidth = 1.1; wx.strokeStyle = sg; wx.stroke(); ng.addColorStop(0, css(gc, 0)); ng.addColorStop(.16, css(gc)); ng.addColorStop(.86, css(gc)); ng.addColorStop(1, css(gc, 0)); if (G.nonBw <= 7) { tracePoly(wx, nb); wx.lineWidth = Math.max(1.2, G.nonBw); wx.strokeStyle = ng; wx.stroke(); } }
      const bl = dark && !G.phone && G.labels.find(l => l.k === "budgeted" && l.onflow); if (bl) {      // the approved stretch runs deeper, bank to bank, along the whole figure: no patch behind the words
        const x0 = bl.x - 70, x1 = G.up ? bl.x + bl.w + 90 : Math.max(bl.x + bl.w + 16, Math.min(bl.x + bl.w + 90, G.Q.anr + 10)), g = wx.createLinearGradient(x0, 0, x1, 0), w = x1 - x0, c = mixc(C.teal, [0, 10, 14], .86); g.addColorStop(0, css(c, 0)); g.addColorStop(66 / w, css(c, .5)); g.addColorStop(1 - Math.min(84, x1 - bl.x - bl.w - 2) / w, css(c, .5)); g.addColorStop(1, css(c, 0)); wx.save(); tracePoly(wx, G.run(x0, x1, -8).concat(G.run(x0, x1, (G.V.approved - (G.nonBw > 7 ? G.V.nonB : 0)) * G.S + (G.nonBw > 7 ? 0 : 8)).reverse()), 1); wx.clip(); wx.globalCompositeOperation = "source-atop"; wx.fillStyle = g; wx.fillRect(x0, 0, w, G.H); wx.restore(); }
      if (dark) { wx.globalCompositeOperation = "source-atop"; for (const l of G.labels) if (l.wet && !(l.onflow && l.k !== "nonBudgeted")) {      // the water is deepest where a figure lies, which also keeps the figure readable
        const c = l.k === 'nonBudgeted' ? C.nb.map(v => v * .34) : C.pool[l.k].map((v, i) => v * Math.pow(v / 255, .8) * (G.phone ? .34 : .30) + [2, 5, 9][i]), hw = l.w * (l.onflow ? .78 : .74), hh = l.k === 'nonBudgeted' ? 31 : l.onflow ? 42 : Math.min(l.h * (G.W < 1400 ? 1.34 : 1), G.phone ? 66 : 102), cy = l.y + l.h / 2; wx.save(); wx.translate(l.x + l.w / 2 - (l.onflow ? l.w * .04 : 0), cy); wx.scale(hw, hh);
        const g = wx.createRadialGradient(0, 0, 0, 0, 0, 1), a = l.k === 'nonBudgeted' ? .9 : l.onflow ? .78 : G.phone ? .88 : G.W < 1400 ? .94 : .74; g.addColorStop(0, css(c, a)); g.addColorStop(.55, css(c, a * .92)); g.addColorStop(.8, css(c, a * .5)); g.addColorStop(1, css(c, 0)); wx.fillStyle = g; wx.fillRect(-1, -1, 2, 2); wx.restore(); } wx.globalCompositeOperation = "source-over"; }
      for (const R of G.routes) if (R.k === "releasedEarly" && R.w < 14) { const e = R.p.findIndex(p => p[G.phone ? 1 : 0] > G.Q.join - 4), p = R.p.slice(7, e), a = p[0], b = p[p.length - 1], g = wx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, css(C.cyan, 0)); g.addColorStop(.18, css(C.cyan, dark ? .5 : .75)); g.addColorStop(1, css(C.cyan, dark ? .5 : .75)); tracePoly(wx, p); wx.lineWidth = Math.max(1, R.w - 1.6); wx.strokeStyle = g; wx.stroke(); }     // a thin strand keeps its colour
      // leaders, divide, lamps on the bank
      const ln = (p, al) => { tracePoly(lx, p); lx.lineWidth = 1; lx.strokeStyle = css(C.soft, al); lx.stroke(); };
      if (G.leader) ln(G.leader, .6);
      for (const m of G.gauges) {
        if (m.b - m.a < 2) continue; const a = G.at(m.t, m.a), b = G.at(m.t, m.b), d = G.dir(m.t), g = wx.createLinearGradient(a[0], a[1], b[0], b[1]), c = dark ? [240, 248, 255] : [16, 42, 71]; g.addColorStop(0, css(c, .75)); g.addColorStop(.5, css(c, dark ? .22 : .16)); g.addColorStop(1, css(c, .75));
        for (const [x2, p] of [[wx, [a, b]], [lx, [[a[0] - d[0] * 5, a[1] - d[1] * 5], [a[0] + d[0] * 5, a[1] + d[1] * 5]]], [lx, [[b[0] - d[0] * 5, b[1] - d[1] * 5], [b[0] + d[0] * 5, b[1] + d[1] * 5]]]]) { tracePoly(x2, p); x2.lineWidth = 1.1; x2.strokeStyle = x2 === wx ? g : css(C.soft, .9); x2.stroke(); }
      }
      if (G.key) { const k = G.key, cx = k.x + k.len + k.r, cy = k.y + k.h / 2, a = Math.asin(Math.min(1, k.th / 2 / k.r)), ex = cx - Math.cos(a) * k.r; lx.beginPath(); lx.moveTo(k.x, cy - k.th / 2); lx.lineTo(ex, cy - k.th / 2); lx.arc(cx, cy, k.r, Math.PI + a, Math.PI - a + TAU); lx.lineTo(k.x, cy + k.th / 2); const g = lx.createLinearGradient(k.x, 0, k.x + k.len, 0); g.addColorStop(0, css(C.soft, 0)); g.addColorStop(1, css(C.soft, dark ? .16 : .15)); lx.fillStyle = g; lx.fill(); const e = lx.createLinearGradient(k.x, 0, k.x + k.len * .6, 0); e.addColorStop(0, css(C.soft, .25)); e.addColorStop(1, css(C.soft, .9)); lx.strokeStyle = e; lx.lineWidth = 1.2; lx.setLineDash([3, 3.5]); lx.stroke(); lx.setLineDash([]); }
      divide(lx, dark); lamps(lx, dark);
      const dpr = q; for (const cc of [cLand, cWater]) { cc.width = w; cc.height = h; } cLand.getContext("2d").drawImage(land, 0, 0); waterImg = wat;
      // texture pieces for the moving layer
      const LS = G.LS = G.phone ? 2.4 : 2.6, sw = Math.ceil(G.W / LS), sh = Math.ceil(G.H / LS), mask = mk(sw, sh), mx = mask.getContext("2d"); mx.drawImage(wat, 0, 0, sw, sh);
      mx.globalCompositeOperation = "destination-in"; const dim = mk(pw, ph), dx = dim.getContext("2d"), dm = dx.createImageData(pw, ph); for (let i = 0; i < still.length; i++) dm.data[i * 4 + 3] = lerp(dark ? 88 : 120, 255, still[i]); dx.putImageData(dm, 0, 0); mx.drawImage(dim, 0, 0, sw, sh);      // the current carries less of it than the still pools
      const quiet = mk(G.W / 4, G.H / 4), qx = quiet.getContext("2d"); qx.scale(.25, .25); for (const l of G.labels) if (l.wet) { const bw = l.w * (l.row ? .60 : .60), bh = l.row ? 28 : l.h * .66; qx.save(); qx.translate(l.x + l.w / 2, l.y + l.h / 2); qx.scale(bw, bh); const g = qx.createRadialGradient(0, 0, .35, 0, 0, 1.1); g.addColorStop(0, "rgba(0,0,0,.86)"); g.addColorStop(1, "rgba(0,0,0,0)"); qx.fillStyle = g; qx.fillRect(-1.2, -1.2, 2.4, 2.4); qx.restore(); }
      mx.globalCompositeOperation = "destination-out"; mx.drawImage(quiet, 0, 0, sw, sh); tex.mask = mask; { const gl = tex.glow = mk(sw, sh), gx = gl.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.drawImage(a, 0, 0, sw, sh); gx.globalCompositeOperation = 'source-atop'; gx.fillStyle = dark ? 'rgba(255,250,235,.34)' : 'rgba(255,255,255,.86)'; gx.fillRect(0, 0, sw, sh); gx.globalCompositeOperation = 'destination-over'; gx.fillStyle = dark ? '#8FA9C4' : '#fff'; gx.fillRect(0, 0, sw, sh); } tex.quiet = quiet; cLight.width = sw; cLight.height = sh; cLight.style.opacity = C.dark ? .62 : .75; tex.sh = cLight; tex.sx = cLight.getContext("2d"); tex.pa = tex.sx.createPattern(tex.a, "repeat"); tex.pb = tex.sx.createPattern(tex.b, "repeat");
      veilCache = {};
    }
    TILES = TILES || [caustics(256, 2.1), caustics(256, 9.4)]; const tex = { a: TILES[0], b: TILES[1] };

    function divide(x, dark) {                                   // the watershed between this year and earlier years
      const pts = [];
      if (G.phone) for (let t = 0; t <= 1; t += .02) pts.push([lerp(G.shoreX, G.W + 4, t), G.shoreY + 3 * Math.sin(t * 7)]);
      else { const [mx, y0, y1] = G.shore; for (let t = 0; t <= 1.001; t += .02) if (t < .3) { const s = t / .3; pts.push([lerp(G.W + 4, mx + 26, s), y0 + 3 * Math.sin(s * 5)]); } else { const s = (t - .3) / .7; pts.push([mx + 26 * Math.pow(1 - s, 6) + 4 * Math.sin(s * 9), lerp(y0, y1, s)]); } }
      const pp = resample(pts, 3); x.save(); x.lineCap = "round"; tracePoly(x, pp); x.lineWidth = 7; x.strokeStyle = dark ? "rgba(190,210,232,.045)" : "rgba(30,60,95,.045)"; x.stroke(); x.setLineDash([1, 6]); x.lineWidth = 2; x.strokeStyle = css(C.soft, dark ? .62 : .6); x.stroke(); x.restore();
    }
    function lamps(x, dark) {
      const pitch = G.pitch, r = clamp(pitch * .27, 1.5, 2.4);
      G.lamps.forEach(([a, b], i) => {
        const lit = i < D.pcd;
        if (lit) { const R = G.phone ? 6 : 13, g = x.createRadialGradient(a, b, 0, a, b, R), c = dark ? mixc(C.teal, [255, 255, 255], .25) : C.teal; g.addColorStop(0, css(c, dark ? .5 : .34)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.fillRect(a - R, b - R, 2 * R, 2 * R); x.fillStyle = css(dark ? mixc(C.teal, [255, 255, 255], .62) : mixc(C.teal, [0, 40, 40], .3)); x.beginPath(); x.arc(a, b, r + .7, 0, TAU); x.fill(); }
        else { x.fillStyle = css(C.soft, dark ? .30 : .30); x.beginPath(); x.arc(a, b, r * .8, 0, TAU); x.fill(); }
      });
    }

    // ---------- text ----------
    let btns = {}, tags = [];
    function labels() {
      el.querySelectorAll(".c-river-l").forEach(n => n.remove()); btns = {};
      const order = ["su", "suCut", "df", "remaining", "approved", "budgeted", "nonBudgeted", "approvedNotReleased", "released", "releasedEarly", "unpaid", "paid", "carry", "pcd"];
      G.labels.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)).forEach(l => {
        const b = document.createElement("button"); b.type = "button"; b.dataset.k = l.k; b.className = "c-river-l" + (l.mid ? " mid" : "") + (l.wet ? " wet" : "") + (l.onflow ? " flow" : "") + (l.row ? " flat" : "") + (l.small ? " sm" : "") + (l.stack ? " stack" : "") + (first && !reduced ? "" : " in");
        b.style.cssText = `left:${l.x}px;top:${l.y}px;width:${l.w}px;${l.mid || l.row ? `min-height:${l.h}px` : "min-height:44px"}`; const [t, s, c, v] = TXT[l.k];
        b.innerHTML = (l.n ? `<span class="n${l.dot ? " dot" : ""}"${l.tone ? ` style="color:var(--${c}T,var(--ink))"` : l.dot ? ` style="--dot:var(--${l.dot})"` : ""}>${l.n}</span>` : "") + (l.f ? `<b${l.fs ? ` style="font-size:${l.fs}px"` : ""}>${l.f}</b>` : "") + (l.s ? `<i>${l.s}</i>` : "");
        b.setAttribute("aria-label", `${t}${l.k in AMT ? ", PKR " + F(AMT[l.k]).replace("M", " million") : `, ${num(D.pcd)} of ${n(D.projects)}`}. ${s} ${v || "View projects"}.`);
        el.appendChild(b); btns[l.k] = b;
      });
      el.querySelectorAll(".c-river-tag").forEach(n => n.remove()); tags = G.tags.map(t => { const s = document.createElement("span"); s.className = "c-river-tag" + (first && !reduced ? "" : " in"); s.setAttribute("aria-hidden", "true"); s.textContent = t.s; s.style.cssText = `left:${t.x}px;top:${t.y}px`; el.appendChild(s); return s; });
      const k = G.key; key.hidden = !k; if (k) { key.style.cssText = `left:${k.inside ? k.x + k.len : k.x + k.len + 2 * k.r + 6}px;top:${k.y + k.h / 2 - (k.r > 34 ? 17 : 9)}px;width:${k.inside ? 2 * k.r : k.cap}px;text-align:${k.inside ? "center" : "left"};line-height:17px`; key.innerHTML = `<b>${k.amt}M</b>${k.r > 34 ? "<br>to scale" : ""}`; } note.hidden = !G.note; if (G.note) { const m = G.note; note.style.cssText = `left:${m[0]}px;top:${m[1]}px;width:${m[2]}px;white-space:nowrap`; note.textContent = m[3]; } if (!first || reduced) { key.classList.add("in"); note.classList.add("in"); }
      if (G.phone) btns.pcd.style.alignContent = "flex-start";
    }

    // ---------- focus: light one thing, let the rest recede ----------
    let veilCache = {}, vi = 0;
    function regionPaths(k) { const r = n => G.routes.find(r => r.k === n), out = []; if (G.spans[k]) out.push(["fill", G.spans[k]]); if (k === "paid" && G.phone && r("paid")) { const p = r("paid").p; out.push(["line", p.slice(p.findIndex(q => q[1] > G.Q.pa[0])), r("paid").w]); } if (G.pools[k]) { out.push(["fill", G.pools[k].p]); const ax = G.phone ? 1 : 0; for (const q of G.routes) if (q.k === k && q.split != null) out.push(["line", q.p.slice(Math.max(0, q.p.findIndex(p => p[ax] >= q.split))), q.w]); } if (k === "releasedEarly" && r(k)) { const q = r(k), ax = G.phone ? 1 : 0; out.push(["line", q.p.slice(6, q.p.findIndex(p => p[ax] > G.Q.join + 2)), q.w]); } if (k === "nonBudgeted" && G.nonB) out.push(["line", G.nonB, Math.max(5, G.nonBw)]); return out; }
    function veil(k) {
      if (veilCache[k]) return veilCache[k]; const s = .34, c = mk(G.W * s, G.H * s), x = c.getContext("2d"); x.fillStyle = css(C.surface, C.dark ? .46 : .46); x.fillRect(0, 0, c.width, c.height); x.scale(s, s); x.globalCompositeOperation = "destination-out"; x.lineJoin = "round"; x.fillStyle = x.strokeStyle = "#000";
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
        const o = open, d = o.sel, t = TXT[o.k]; hR.hidden = true; head.classList.toggle("sel", !!(d && ph)); bGo.hidden = false; bGo.textContent = d && touchSel ? "Open project" : "View projects"; hT.textContent = ph && d ? nameOf(d) : ph ? t[0] : `${t[0]}: ${F(AMT[o.k])}`;
        const size = scaleSay(o.z);
        hP.innerHTML = d ? `${ph ? "" : `${dot("wait")}<b>${esc(nameOf(d))}</b>. `}${about(d)}` : ph ? `${F(AMT[o.k])}<br>${many(o.rows.length)}` : `${many(o.rows.length)}. Each disc is one project and its area is the amount, ${size}.`; dock(); return;
      }
      hT.textContent = ph ? k ? TXT[k][0] : "From request to payment" : "This year\u2019s budget, from request to payment"; hR.hidden = !!ph; hR.innerHTML = k ? (OPENS(D, k) ? `Click to see its ${many(rowsOf(D, k).length)}` : `Click to ${(TXT[k][3] || "View projects").toLowerCase()}`) : `${dot("wait")}Amber: money still waiting<span>Width of the current, area of a pool = amount</span>`; bGo.hidden = !touch; if (touch) { bGo.textContent = TXT[k][3] || "View projects"; bGo.removeAttribute("aria-label"); }
      hP.innerHTML = !k ? `${V0.df > 0 ? `${V0.paid > .05 ? F(V0.paid) : "Nothing"} of the ${F(V0.df)} recommended is paid${V0.paid > .05 ? "" : " yet"}.` : "Nothing has been recommended yet."} ${ph ? `<span style="white-space:nowrap">${dot("wait")}Amber is still waiting.</span>` : "The rest waits for approval, release or payment."}` : ph ? SHORT[k] || TXT[k][1] : `${dot(TXT[k][2])}<b>${TXT[k][0]}</b>${k in AMT ? ` ${F(AMT[k])}` : ""}. ${TXT[k][1]}`; dock();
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
      const s = .25, x = sheet.getContext("2d"), o = open; sheet.width = Math.ceil(G.W * s); sheet.height = Math.ceil(G.H * s); x.scale(s, s); if (G.phone) { x.fillStyle = css(C.surface); x.fillRect(0, 0, G.W + 8, G.H + 8); return; }
      const g = x.createLinearGradient(0, 0, 0, G.H), y = v => clamp(v / G.H), a = C.dark ? .5 : .55, b = C.dark ? .93 : .92; g.addColorStop(0, css(C.surface, a * .6)); g.addColorStop(y(86), css(C.surface, a)); g.addColorStop(y(Math.max(90, o.top - 34)), css(C.surface, a + .1)); g.addColorStop(y(Math.max(92, o.top + 6)), css(C.surface, b)); g.addColorStop(y(G.H - 66), css(C.surface, b)); g.addColorStop(y(G.H - 48), css(C.surface, a)); g.addColorStop(1, css(C.surface, a)); x.fillStyle = g; x.fillRect(0, 0, G.W + 8, G.H + 8);
      if (G.pools[o.k].b[1] < 80) { x.fillStyle = x.strokeStyle = css(C.surface, .86); x.lineWidth = 10; x.lineJoin = "round"; tracePoly(x, G.pools[o.k].p, 1); x.fill(); x.stroke(); }      // the opened pool has run dry
    }
    const darkInk = () => css(C.dark ? [255, 250, 240] : C.ink);
    function sprite(d) {                                          // one flat drop, lit from the upper left like the banks
      const q = Math.min(2, window.devicePixelRatio || 1) , r = d.r, m = 7, n = Math.ceil((2 * r + 2 * m) * q), c = mk(n, n), x = c.getContext("2d"), k = r + m, w = C.wait, dk = C.dark; x.scale(q, q);
      if (r > 4) { const g = x.createRadialGradient(k + 1, k + 2.5, r * .8, k + 1, k + 2.5, r + 5); g.addColorStop(0, `rgba(2,8,18,${dk ? .6 : .26})`); g.addColorStop(1, "rgba(2,8,18,0)"); x.fillStyle = g; x.fillRect(0, 0, 2 * k, 2 * k); }
      const g = x.createRadialGradient(k + r * .12, k + r * .16, 0, k, k, r); if (dk) { const big = clamp((r - 6) / 12), deep = mixc(w, [66, 30, 2], .74 * big); g.addColorStop(0, css(deep)); g.addColorStop(.62, css(mixc(deep, w, .22))); g.addColorStop(1, css(w)); } else { g.addColorStop(0, css(mixc(w, [255, 246, 226], .30))); g.addColorStop(.7, css(mixc(w, [255, 246, 226], .12))); g.addColorStop(1, css(mixc(w, [120, 62, 0], .10))); }
      x.fillStyle = g; x.beginPath(); x.arc(k, k, r, 0, TAU); x.fill();
      if (r > 3) { const e = x.createLinearGradient(k - r * .7, k - r * .8, k + r * .7, k + r * .8); if (dk) { e.addColorStop(0, "rgba(40,16,0,.5)"); e.addColorStop(.45, "rgba(255,225,170,.12)"); e.addColorStop(1, "rgba(255,238,205,.95)"); } else { e.addColorStop(0, "rgba(110,60,0,.55)"); e.addColorStop(.6, "rgba(160,95,10,.35)"); e.addColorStop(1, "rgba(255,255,255,.85)"); } x.strokeStyle = e; x.lineWidth = Math.min(1.5, r * .22); x.beginPath(); x.arc(k, k, r - x.lineWidth / 2, 0, TAU); x.stroke(); }
      if (r > 9) { x.save(); x.beginPath(); x.arc(k, k, r - 1.5, 0, TAU); x.clip(); x.lineCap = "round"; x.strokeStyle = `rgba(255,255,255,${dk ? .20 : .55})`; x.lineWidth = Math.min(3, r * .08); x.beginPath(); x.arc(k, k, r * .82, Math.PI * 1.08, Math.PI * 1.42); x.stroke(); x.restore(); }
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
        n.textContent = (G.phone ? `One disc is one project; its area is the amount, ${scaleSay(o.z)}. ` : "") + (!differs ? "" : k === "remaining" ? `The stages add up to ${F(o.sum)}, because approved projects were approved ${F(Math.abs(gap))} ${gap > 0 ? "above" : "below"} their DF amount.` : k === "unpaid" && gap > 0 ? `The projects add up to ${F(o.sum)}: ${F(gap)} more than released has been paid on others.` : `The projects add up to ${F(o.sum)}.`); glade.appendChild(n); o.note = n; }
      o.discs.forEach((d, i) => { const b = document.createElement("button"), z = Math.max(24, 2 * d.r); b.type = "button"; b.className = "c-river-d"; b.dataset.i = i; b.tabIndex = i ? -1 : 0; b.style.cssText = `left:${d.tx - z / 2}px;top:${d.ty - z / 2}px;width:${z}px;height:${z}px`; b.setAttribute("aria-label", `${nameOf(d)}, PKR ${F(d.a).replace("M", " million")}, ${o.groups[d.g].name}. Open project.`); glade.appendChild(b); d.b = b; });
      const chip = o.chip = document.createElement("div"); chip.className = "c-river-chip"; chip.setAttribute("aria-hidden", "true"); glade.appendChild(chip);
      const q = Math.min(2, window.devicePixelRatio || 1); cDisc.width = Math.round(G.W * q); cDisc.height = Math.round(G.H * q); drawSheet();
      for (const l of G.labels) { const b = btns[l.k]; b.tabIndex = -1; b.classList.toggle("gone", G.phone || l.k === k || (l.k !== "pcd" && l.y > 40)); b.classList.toggle("dim", true); } for (const t of [...tags, key, note]) t.classList.add("gone");
      glade.classList.add("on"); void glade.offsetWidth; glade.classList.add("in"); if (fast) for (const n of glade.querySelectorAll(".c-river-g,.c-river-gn,.sheet")) n.style.transitionDuration = n.style.transitionDelay = "0s"; say();
      if (how === "key") o.discs[0].b.focus({ preventScroll: true }); else if (how !== "now" || el.contains(document.activeElement)) glade.focus({ preventScroll: true });
      if (G.phone && how !== "now") { const t = box.getBoundingClientRect().top; if (t < 0) { box.style.scrollMarginTop = "72px"; box.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }); } }
      drawDiscs(0); play();
    }
    function closePool(how) {
      const o = open; if (!o || (o.shut && how !== "now")) return; const k = o.k; o.sel = null; o.chip.classList.remove("on"); const back = () => { for (const l of G.labels) { const b = btns[l.k]; b.removeAttribute("tabindex"); b.classList.remove("gone", "dim"); } for (const t of [...tags, key, note]) t.classList.remove("gone"); };
      const finish = () => { if (open !== o) return; open = null; glade.classList.remove("on", "in"); cDisc.width = cDisc.height = 1; for (const c of cv.slice(1)) c.style.display = ""; for (const d of o.discs) d.img = null; };
      const phone = G.phone; for (const c of cv.slice(1)) c.style.display = ""; back(); if (how === "now" || reduced) { finish(); say(); if (how !== "now" && btns[k]) btns[k].focus({ preventScroll: true }); return; }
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
      if (open || (k === hot && !!touch === touchSel)) return; hot = k; touchSel = !!touch; for (const n in btns) btns[n].classList.toggle("dim", !!k && n !== k && !(k === "approved" && /udgeted/.test(n))); el.style.cursor = k ? "pointer" : ""; key.classList.toggle("dim", !!k); note.classList.toggle("dim", !!k && k !== "carry");
      const a = veils[vi], b = veils[1 - vi]; a.classList.remove("on"); for (const t of tags) t.classList.toggle("dim", !!k); if (!k) { b.classList.remove("on"); say(); return; }
      const v = veil(k); b.width = v.width; b.height = v.height; b.getContext("2d").drawImage(v, 0, 0); b.classList.add("on"); vi = 1 - vi;
      say(k);
    }
    const hitCtx = mk(1, 1).getContext("2d");
    function pick(x, y) {
      const inLine = (p, w) => { hitCtx.lineWidth = w; tracePoly(hitCtx, p); return hitCtx.isPointInStroke(x, y); }, inPoly = p => { tracePoly(hitCtx, p, 1); return hitCtx.isPointInPath(x, y); };
      const pad = G.phone ? 22 : 12, ax = G.phone ? 1 : 0, b = G.pcdBox; if (x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]) return "pcd";
      for (const k in G.pools) if (inPoly(G.pools[k].p)) return k;
      const e = G.routes.find(r => r.k === "releasedEarly"); if (e && inLine(e.p.slice(0, e.p.findIndex(p => p[ax] > G.Q.join - 6)), pad)) return "releasedEarly";
      if (G.nonB && inLine(G.nonB, Math.max(G.nonBw, G.phone ? 8 : 9))) return "nonBudgeted";
      for (const r of G.routes) if (r.split != null && inLine(r.p.slice(Math.max(0, r.p.findIndex(p => p[ax] >= r.split))), Math.max(r.w, pad))) return r.k;
      const m = [x, y][ax], o = [x, y][1 - ax] - G.at(m, 0)[1 - ax], Q = G.Q, tot = (m < (Q.su[1] + Q.df[0]) / 2 ? G.V.su : m < (Q.df[1] + Q.ap[0]) / 2 ? G.V.df : Math.max(G.V.approved, G.relEnd)) * G.S;
      if (o < -4 || o > tot + 6) return G.phone && G.routes.some(r => r.k === "paid" && inLine(r.p, 30)) && m > Q.re[1] ? "paid" : null;
      if (m < (Q.su[1] + Q.df[0]) / 2) return "su"; if (m < (Q.df[1] + Q.ap[0]) / 2) return "df"; if (m < (Q.ap[1] + Q.re[0]) / 2) return "approved"; if (m < (Q.re[1] + Q.pa[0]) / 2) return "released"; return o < G.paidLane[1] + 10 ? "paid" : null;
    }

    // ---------- pointer ----------
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, on: 0, e: 0, spin: 1 }; let lastType = "mouse";
    const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    function drop(x, y, a, rad) { if (reduced || !field) return; const { cell, gw, gh, wet, h } = field, ci = x / cell, cj = y / cell; for (let j = Math.max(1, cj - rad | 0); j <= Math.min(gh - 2, cj + rad); j++) for (let i = Math.max(1, ci - rad | 0); i <= Math.min(gw - 2, ci + rad); i++) { const o = j * gw + i; if (wet[o]) { const d = Math.hypot(i - ci, j - cj) / rad; if (d < 1) h[o] += a * (.5 + .5 * Math.cos(d * Math.PI)); } } }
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
    let fil = [];
    function filaments() {
      const r = rng(42); fil = []; const dens = G.phone ? 1 / 230 : 1 / 300;
      G.routes.forEach((R, ri) => { const len = (R.p.length - 1) * 4, n = Math.max(4, Math.round(len * Math.max(R.w, 5) * dens)); for (let i = 0; i < n; i++) { const u = (i + r()) / n * 2 - 1, edge = 1 - Math.pow(Math.abs(u), 3) * .5; fil.push({ R, len, o: u * (R.w / 2 - Math.min(1.6, R.w * .22)), s: r() * (len + 160), l: lerp(90, G.phone ? 150 : 300, r() * r()), v: lerp(17, 30, r()) * edge * (G.phone ? .8 : 1), a: lerp(.28, 1, r() * r()), w: r() * TAU }); } });
      if (G.V.df > G.V.su + .5) { const c = (G.V.approved + G.V.remaining / 2) * G.S; for (const f of fil) if (f.R.k === "remaining" && c + f.o > G.V.su * G.S - 2) f.s0 = G.Q.df[0] + 60; }
    }
    function drawFilaments(x, t, reveal) {
      const B = 3, core = Array.from({ length: B }, () => new Path2D()), tail = Array.from({ length: B }, () => new Path2D()), head = Array.from({ length: B }, () => new Path2D()), e = ptr.e, R = G.phone ? 46 : 74, R2 = R * R, step = 3;
      for (const f of fil) {
        const P = f.R.p, N = f.R.N, hd = f.s, a0 = Math.max((f.s0 || 0) / 4, (hd - f.l) / 4), a1 = Math.min(P.length - 1, hd / 4); if (a1 - a0 < 2) continue;
        const end = clamp((f.len + 40 - hd) / 90), st = f.R.inPool ? clamp(hd / 70) : 1, al = f.a * end * st; if (al < .06) continue; const b = Math.min(B - 1, al * B | 0), pt = tail[b], ph = head[b], pc = core[b], h0 = lerp(a0, a1, .24), h1 = lerp(a0, a1, .93), c0 = lerp(a0, a1, .5), c1 = lerp(a0, a1, .85); let started = 0, hs = 0, cs = 0;
        for (let k = a0; ; k += step) {
          const last = k >= a1; if (last) k = a1; const i = k | 0, j = Math.min(P.length - 1, i + 1), fr = k - i, o = f.o + Math.sin(k * .05 + f.w + t * .25) * Math.min(1.6, f.R.w * .06);
          let X = P[i][0] + (P[j][0] - P[i][0]) * fr + N[i][0] * o, Y = P[i][1] + (P[j][1] - P[i][1]) * fr + N[i][1] * o;
          if (e > .01) { const dx = X - ptr.x, dy = Y - ptr.y, d2 = dx * dx + dy * dy; if (d2 < R2) { const q = 1 - d2 / R2, q2 = q * q * e, d = Math.sqrt(d2) + 6; X += dx / d * 24 * q2 - dy / d * 22 * q2 * ptr.spin; Y += dy / d * 24 * q2 + dx / d * 22 * q2 * ptr.spin; } }
          if (started) pt.lineTo(X, Y); else { pt.moveTo(X, Y); started = 1; } if (k >= h0 && k <= h1) { if (hs) ph.lineTo(X, Y); else { ph.moveTo(X, Y); hs = 1; } } if (k >= c0 && k <= c1) { if (cs) pc.lineTo(X, Y); else { pc.moveTo(X, Y); cs = 1; } } if (last) break;
        }
      }
      x.lineCap = "butt"; x.lineJoin = "bevel"; const dk = C.dark; x.strokeStyle = dk ? "#DDF1FF" : "#FFFFFF";
      for (let b = 0; b < B; b++) { const a = (b + .7) / B; x.globalAlpha = a * (dk ? .14 : .34); x.lineWidth = .8; x.stroke(tail[b]); x.globalAlpha = a * (dk ? .20 : .42); x.lineWidth = dk ? 1 : 1.25; x.stroke(head[b]); x.globalAlpha = a * (dk ? .30 : .6); x.lineWidth = dk ? 1.15 : 1.5; x.stroke(core[b]); } x.globalAlpha = 1;
    }
    function ripples(n, t) {
      const { gw, gh, wet, src, ri, rx, rip } = field; let { h, p } = field; const c2 = .055, len = gw * gh;
      for (let s = 0; s < n; s++) {
        for (const q of src) h[q.o] += Math.sin((t + s / 60) * TAU * q.f * .62 + q.ph) * q.a * .34;
        for (let j = 1; j < gh - 1; j++) for (let o = j * gw + 1, e = o + gw - 2; o < e; o++) { if (!wet[o]) continue; const c = h[o], l = (wet[o - 1] ? h[o - 1] : c) + (wet[o + 1] ? h[o + 1] : c) + (wet[o - gw] ? h[o - gw] : c) + (wet[o + gw] ? h[o + gw] : c) - 4 * c; p[o] = (2 * c - p[o] + l * c2 * 4) * .9 + c * .0 + (c * .1) * .97; }
        const z = h; h = p; p = z;
      }
      field.h = h; field.p = p; const d = ri.data, dk = C.dark, gL = dk ? 560 : 760, gD = dk ? 460 : 300;
      for (let o = gw + 1; o < len - gw - 1; o++) { const i = o * 4; if (!wet[o]) { d[i + 3] = 0; continue; } const s = (h[o + 1] - h[o - 1]) * .55 + (h[o + gw] - h[o - gw]) * .83; if (s > 0) { d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(150, s * gL); } else { d[i] = 4; d[i + 1] = dk ? 14 : 44; d[i + 2] = dk ? 30 : 84; d[i + 3] = Math.min(130, -s * gD); } }
      rx.putImageData(ri, 0, 0); return rip;
    }
    function light(t, steps) {                                    // sun through moving water, plus the ripples; half resolution, scaled by the compositor
      const sx = tex.sx, w = cLight.width, h = cLight.height, put = (p, k, ky, dx, dy) => { sx.setTransform(k, 0, 0, ky, dx, dy); sx.fillStyle = p; sx.fillRect(-dx / k - 1, -dy / ky - 1, w / k + 2, h / ky + 2); };
      sx.globalCompositeOperation = "source-over"; sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, w, h);
      const z = (G.phone ? .82 : .78) * 2 / G.LS; if (G.phone) put(tex.pa, .42 * z, .56 * z, t * .5 * z, t * 3.4 * z); else put(tex.pa, .56 * z, .42 * z, t * 3.6 * z, t * .5 * z);      // drifts with the current
      sx.globalAlpha = .7; put(tex.pb, .62 * z, .50 * z, -t * 2.6 * z, -t * 1.7 * z); sx.globalAlpha = 1; sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = "source-in"; sx.drawImage(tex.glow, 0, 0); sx.globalCompositeOperation = "source-over";
      if (!reduced) sx.drawImage(ripples(steps, t), 0, 0, field.gw * field.cell / G.LS, field.gh * field.cell / G.LS);
      sx.globalCompositeOperation = "destination-in"; sx.drawImage(tex.mask, 0, 0); sx.globalCompositeOperation = "source-over";
    }
    let beat = 0, owed = 0, gear = 0, slow = 0, seen = 0;      // gear 0: everything every frame; 1: light and lines take turns; 2: each a third of the time, fewer lines
    function compose(t, steps) {
      owed += steps; const turn = reduced ? -1 : beat++ % [2, 2, 3][gear]; if (turn <= 0) { light(t, Math.min(4, owed)); owed = 0; } if (gear && turn !== 1 && !reduced && !first) return;
      const c = cAnim, s = c.width / G.W, x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(s, 0, 0, s, 0, 0); drawFilaments(x, t);
      for (const b of G.phone ? [] : G.labels.filter(l => l.onflow)) { x.globalCompositeOperation = "destination-out"; const q = tex.quiet, m = 24, X = b.x - m, Y = b.y - m, W = b.w + 2 * m, H = b.h + 2 * m; x.drawImage(q, X / 4, Y / 4, W / 4, H / 4, X, Y, W, H); x.globalCompositeOperation = "source-over"; }
    }
    // the first flood: water arrives along its own course
    let t0 = 0; const DUR = 1.75;
    function floodStep(p) {
      const { T, max, vi: im, vx, rev, gw, gh } = field, d = im.data, front = (1 - Math.pow(1 - p, 1.7)) * (max + 90), soft = 78; for (let i = 0; i < T.length; i++) d[i * 4 + 3] = clamp((front - T[i]) / soft) * 255; vx.putImageData(im, 0, 0);
      for (const c of [cWater, cLight, cAnim]) { const x = c.getContext("2d"); if (c === cWater) { x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, c.width, c.height); x.drawImage(waterImg, 0, 0); } x.globalCompositeOperation = "destination-in"; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(rev, 0, 0, gw * field.cell / G.W * c.width, gh * field.cell / G.H * c.height); x.globalCompositeOperation = "source-over"; }
      const ax = G.phone ? 1 : 0; for (const l of G.labels) { const b = btns[l.k]; if (b.classList.contains("in")) continue; const px = l.k === "pcd" ? [G.W * .3, G.H * .6][ax] : l.k === "carry" ? (G.phone ? G.H : G.W) * .5 : [l.x, l.y][ax] + 10; if (front > px + (l.wet ? 120 : 40)) b.classList.add("in"); } G.tags.forEach((g, i) => { if (front > (G.phone ? g.y : g.x) + 130) tags[i].classList.add("in"); }); if (p > .7) { key.classList.add("in"); note.classList.add("in"); }
    }
    function settled() { const x = cWater.getContext("2d"); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, cWater.width, cWater.height); cLand.style.display = ""; if (cLand.width === cWater.width) { x.drawImage(cLand, 0, 0); cLand.style.display = "none"; } x.drawImage(waterImg, 0, 0); el.querySelectorAll(".c-river-l").forEach(b => b.classList.add("in")); tags.forEach(b => b.classList.add("in")); key.classList.add("in"); note.classList.add("in"); first = false; }

    let lt = 0, clock = 3, acc = 0;
    function frame(now) {
      raf = 0; if (dead) return; const dt = lt ? Math.min(.05, (now - lt) / 1000) : .016; lt = now; clock += dt; acc = Math.min(3, acc + dt * 60); const n = acc | 0; acc -= n;
      if (open) { const ph = G.phone, calm = ph && !open.shut && !open.busy && open.t > 1.2; open.n = (open.n || 0) + 1; if (!calm || open.n % 3 === 0) open.busy = drawDiscs(calm ? dt * 3 : dt); if (open ? ph : false) { if (visible && !document.hidden) raf = requestAnimationFrame(frame); return; } }      // on a phone the river rests while a pool is open
      if (!first && gear < 2 && !open) { slow += dt; if (++seen === 45) { if (slow / 45 > (gear ? .023 : .0195)) { gear++; if ((gear === 1 || G.phone) && cAnim.width > G.W) { cAnim.width = G.W; cAnim.height = G.H; } if (gear === 2) fil = fil.filter((f, i) => i % 5 < 3); } slow = seen = 0; } }
      const k = 1 - Math.pow(.0012, dt); ptr.x = lerp(ptr.x, ptr.tx, k); ptr.y = lerp(ptr.y, ptr.ty, k); ptr.e = lerp(ptr.e, ptr.on, 1 - Math.pow(.03, dt));
      for (const f of fil) { let v = f.v; const near = f.len - f.s; if (near < 70 && f.R.k !== "paid") v *= lerp(.35, 1, clamp(near / 70)); f.s += v * dt; if (f.s > f.len + 40 + (f.R.k === "paid" ? f.l : 0)) f.s = f.s0 || 0; }
      compose(clock, n); if (first) { t0 = t0 || now; const p = Math.min(1, (now - t0) / 1000 / DUR); floodStep(p); if (p >= 1) settled(); } if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const play = () => { if (ready && !raf && !dead && !reduced && visible && !document.hidden) { lt = 0; raf = requestAnimationFrame(frame); } };

    let wPrev = 0, ready = false, later = 0;
    function ready2() {
      if (G.phone) gear = Math.max(gear, 1);      // on a phone light and lines take turns from the start
      filaments(); const W = G.W, dpr = Math.min(window.devicePixelRatio || 1, G.phone ? 2 : 1.5), da = gear > (G.phone ? 1 : 0) ? 1 : Math.min(dpr, G.phone ? 1.5 : 1.25); cAnim.width = Math.round(W * da); cAnim.height = Math.round(G.H * da); ready = true;
      if (reduced) { settled(); compose(clock, 0); } else { if (!first) settled(); play(); }
    }
    function build() {
      const W = Math.round(root.clientWidth); if (W < 200 || W === wPrev) return; wPrev = W; const was = open && !open.shut ? open.k : null; if (open) closePool("now"); if (hot) focusOn(null); clearTimeout(later); const wait = !ready;
      colours(); G = layout(W, D, tw); el.style.height = G.H + "px"; box.classList.toggle("ph", G.phone); labels(); say(); veilCache = {};
      const step = f => { if (wait) later = setTimeout(() => { if (!dead) f(); }, 16); else f(); };
      step(() => { shape(); step(() => { paint(); ready2(); if (was) openPool(was, "now"); }); });
    }
    build();
    let deb; const ro = new ResizeObserver(() => { clearTimeout(deb); deb = setTimeout(() => !dead && build(), 140); }); ro.observe(root);
    const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) play(); }); io.observe(el); on(document, "visibilitychange", play);
    el.__river = { get G() { return G; }, get open() { return open; }, focusOn, openPool, closePool };
    return {
      destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(deb); clearTimeout(later); ro.disconnect(); io.disconnect(); off.forEach(f => f()); box.remove(); },
      setMode(m) { theme = m; if (!ready) { colours(); return; } const k = hot, was = open && !open.shut ? open.k : null; if (open) closePool("now"); focusOn(null); colours(); paint(); settled(); if (reduced) compose(clock, 0); else play(); if (k) focusOn(k, touchSel); if (was) openPool(was, "now"); }
    };
  }
};
})();

export default CONCEPTS.river;
