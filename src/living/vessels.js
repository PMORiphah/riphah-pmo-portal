const CONCEPTS = {};
const X = "c-vessels", TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const rgba = (c, a = 1) => { const [r, g, b] = typeof c === "string" ? hex(c) : c; return `rgba(${r | 0},${g | 0},${b | 0},${a})`; };
const mix = (a, b, t) => { a = typeof a === "string" ? hex(a) : a; b = typeof b === "string" ? hex(b) : b; return a.map((v, i) => lerp(v, b[i], t)); };
const WHITE = [255, 255, 255];
const M = v => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
const mk = (w, h, dpr) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr)); const x = c.getContext("2d"); x.scale(dpr, dpr); return [c, x]; };
const grad = (x, x0, y0, x1, y1, st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (x, cx, cy, r, st) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

// Every colour comes from the host's CSS variables, so the glasses follow whatever theme is on.
const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (d < .004) return [0, 0, l]; const h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
function palette(root, light) {
  const cs = getComputedStyle(root), [, x] = mk(1, 1, 1), get = (n, fb) => { x.clearRect(0, 0, 1, 1); x.fillStyle = fb; const v = cs.getPropertyValue(n).trim(); if (v) x.fillStyle = v; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (c, b) => mix(b, c.slice(0, 3), c[3]);
  const page = over(get("--page", light ? "#EEF4FA" : "#0A1626"), light ? "#FFFFFF" : "#05080C"), surf = over(get("--surface", light ? "#FFFFFF" : "#0F1E33"), page), ink = over(get("--ink", light ? "#102A47" : "#EAF1F8"), surf);
  const b = toHsl(light ? page : surf), sat = Math.min(b[1], .5), tone = (l, k = 1) => hsl(b[0], sat * k, l);   // the room's own hue at any lightness
  const tk = (n, fb) => toHsl(get(n, fb)), G = tk("--gold", "#E0A94A"), A = tk("--amber", "#E8A63C"), T = tk("--teal", "#22C4A8"), C = tk("--cyan", "#2BD4D4"), near = (p, q) => Math.abs(((p[0] - q[0] + 540) % 360) - 180) < 14;
  const viv = (c, dh = 0, lo = .44, hi = .58) => hsl(c[0] + dh, c[1] * (c[1] < .12 ? 1 : .98), clamp(c[2], lo, hi));   // liquid = the token, held to a workable lightness
  // amber must never be mistaken for the gold beside it, nor for an orange "DF" in some themes
  const B = tk("--blue", "#4A9BE0"), short = near(G, A) ? clamp(15 - (G[0] - A[0]), 0, 20) : 0, hot = B[1] > .3 && Math.abs(B[0] - A[0]) < 30, tc = near(T, C) ? 6 : 0, am = hot ? viv(A, 4, .62, .68) : viv(A, -short * .62, light ? .52 : .56, .6), gd = viv(G, short * .32, .54, .6);
  const mt = tk("--muted", "#93A5B8"), sl = hsl(mt[1] < .05 ? mt[0] : 212, mt[1] < .05 ? 0 : Math.min(mt[1], light ? .22 : .28), light ? .5 : .56), apart = c => { const h = toHsl(c), a = toHsl(am), d = Math.abs(((h[0] - a[0] + 540) % 360) - 180); return h[1] > .25 && d < 28 && Math.abs(h[2] - a[2]) < .22 ? hsl(h[0] - 6, h[1] * .72, .37) : c; }, tl = apart(viv(T, -tc / 3, .38, .5));   // a theme whose green or cyan is close to amber gets a deep bronze instead
  return { page, surf, ink, tone, light, onGold: lum(get("--gold", "#E0A94A").slice(0, 3)) > .2 ? "#1B1405" : "#FFFFFF",
    E: light ? tone(.4, .7) : tone(.86, 1.3), deep: light ? tone(.17, 1.1) : tone(.05, 1.3), sh: a => light ? rgba(tone(.2), a) : rgba([0, 0, 0], a),
    liq: { gold: hot ? apart(gd) : gd, pale: mix(tone(light ? .74 : .68, .2), gd, .2), blue: hot ? viv(B, 0, .5, .58) : viv(B, 2, .5, .58), teal: tl, teal2: light ? mix(tl, tone(.12), .62) : mix(tl, WHITE, .72), cyan: apart(viv(C, tc, .43, .54)), violet: viv(tk("--violet", "#8B7FD9"), 2, .5, .68), amber: am, slate: sl } };
}

const CSS = `
.${X}{position:relative;overflow:hidden;color:var(--ink);font-family:var(--sans,Inter,system-ui,sans-serif);touch-action:pan-y;font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.${X} canvas{position:absolute;left:0;top:0;pointer-events:none}
.${X} canvas.fade,.${X} .in{opacity:0;animation:${X}-fade .7s ease forwards}
@keyframes ${X}-fade{to{opacity:1}}
.${X} svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.${X} svg path{fill:none;stroke-width:1.25}.${X} svg g{transition:opacity .28s}
.${X}-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:20px;padding:0 24px;height:54px;z-index:3;pointer-events:none}
.${X}-bar h2{font:600 22px/1.15 var(--serif,Fraunces,Georgia,serif);margin:0;flex:none;letter-spacing:-.005em;white-space:nowrap}
.${X}-cap{flex:1;font-size:14px;line-height:1.35;color:var(--soft);text-align:right;text-wrap:balance}
.${X} .dot{display:inline-block;width:9px;height:9px;border-radius:3px;margin:0 6px 0 1px;vertical-align:0}
.${X}-cap.on{color:var(--ink);font-weight:500}
.${X}-go{pointer-events:auto;flex:none;min-height:44px;border-radius:999px;border:0;background:var(--gold);font:600 14px var(--sans,Inter,sans-serif);padding:0 18px;cursor:pointer;white-space:nowrap}
.${X} [hidden]{display:none!important}
.${X} .b{position:absolute;touch-action:pan-y;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;z-index:2;transition:opacity .28s ease;border-radius:8px}
.${X} .b:focus-visible,.${X}-go:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.${X} .l .n{color:color-mix(in srgb,var(--soft) 68%,var(--ink))}
.${X} .n{display:block;color:var(--soft);font-size:12.5px;line-height:15.5px;white-space:nowrap}
.${X} .f{display:block;font-weight:700;white-space:nowrap;transform-origin:0 60%;transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}
.${X} .h .n{font-size:13px;font-weight:600;line-height:17px}
.${X} .h .f{letter-spacing:-.028em;line-height:1.12}
.${X} .h .s{display:block;font-size:12.5px;line-height:17px;color:var(--muted);white-space:nowrap}
.${X} .l .f{font-size:16px;line-height:19px;letter-spacing:-.012em}
.${X} .l.sm .f{font-size:14px;line-height:18px}
.${X} .l.rt{text-align:right}.${X} .l.rt .f{transform-origin:100% 60%}
.${X} .l::after{content:"";position:absolute;inset:-4px -8px}
.${X} .b.on .f{transform:scale(1.045)}
.${X}.focus .b:not(.on):not(.rel),.${X}.focus .p:not(.on),.${X}.focus svg g[data-k]:not(.on):not(.rel),.${X}.focus .g:not(.on){opacity:.62}
.${X} .g{transition:opacity .28s ease}
.${X} .p{position:absolute;z-index:2;text-align:center;transform:translateX(-50%);white-space:nowrap;transition:opacity .28s ease;line-height:1.15;cursor:pointer}
.${X} .p b{display:block;font-size:21px;font-weight:700;letter-spacing:-.02em}
.${X} .p span{display:block;font-size:12.5px;color:var(--soft);margin-top:5px}
.${X} .t{position:absolute;font-size:12px;line-height:15px;color:var(--muted);z-index:1;white-space:nowrap}
.${X} .c{display:flex;align-items:center;gap:22px;height:44px}
.${X} .c .w{flex:none;font-size:13px;color:var(--soft);white-space:nowrap}.${X} .c .w b{font-size:18px;font-weight:700;color:var(--ink);margin:0 2px 0 8px;letter-spacing:-.02em}.${X} .c .w strong{font-weight:600}
.${X} svg.k{position:static;display:block;flex:none;overflow:visible}
.${X}.ph{padding:0 0 14px}
.${X}.ph .${X}-bar{position:relative;display:block;height:auto;padding:16px 16px 0}
.${X}.ph .${X}-bar h2{font-size:20px}
.${X}.ph .${X}-cap{text-align:left;font-size:13px;margin:4px 0 8px;font-weight:400;color:var(--soft)}
.${X} .r{position:relative}
.${X} .r.last{border-top:1px solid var(--line);margin-top:14px;padding-top:0}
.${X} .r .sheet{position:absolute}
.${X}.ph .h{left:12px;right:12px;height:44px;padding:0 4px}
.${X}.ph .h .n{font-size:14.5px;line-height:20px;color:var(--ink)}
.${X}.ph .h .f{position:absolute;right:4px;top:6px;font-size:25px;line-height:30px;transform-origin:100% 50%}
.${X}.ph .h .s{color:var(--soft)}.${X}.ph .h .s b{font-weight:600;color:var(--ink)}
.${X}.ph .l{height:44px;min-width:44px;padding-top:5px}.${X}.ph .l::after{inset:0 -4px}
.${X}-card{margin:4px 12px 10px;background:var(--raised);border:1px solid var(--line);border-radius:14px;padding:12px 12px 12px 16px;font-size:14px;line-height:1.42}
.${X}-card p{margin:0 0 10px}
.${X}-card div{display:flex;gap:8px}.${X}-card .x{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--soft);font:600 14px var(--sans,Inter,sans-serif);cursor:pointer}
@media (prefers-reduced-motion:reduce){.${X} *{transition:none!important}}
`;

function caustic(n) { // tileable water-light texture, white with alpha
  const [c, x] = mk(n, n, 1), im = x.createImageData(n, n), d = im.data;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = i / n * TAU - 250, py = j / n * TAU - 250; let ix = px, iy = py, s = 1; const inten = .005;
    for (let k = 0; k < 5; k++) { const t = 3.1 * (1 - 3.5 / (k + 1)), a = ix, b = iy; ix = px + Math.cos(t - a) + Math.sin(t + b); iy = py + Math.sin(t - b) + Math.cos(t + a); s += 1 / Math.hypot(px / (Math.sin(ix + t) / inten), py / (Math.cos(iy + t) / inten)); }
    let v = 1.17 - Math.pow(s / 5, 1.4); v = Math.pow(Math.abs(v), 8); const o = (j * n + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = clamp(v, 0, 1) * 255;
  }
  x.putImageData(im, 0, 0); return c;
}
let CAU = null;

CONCEPTS.vessels = {
  name: "The tanks",
  idea: "Five glasses of the same width: the height of the liquid is the money, a sheet of light carries on what moves to the next step, and amber is what is still waiting.",
  mount(root, { D, mode, reduced, openList }) {
    if (!document.getElementById(X + "-css")) { const s = document.createElement("style"); s.id = X + "-css"; s.textContent = CSS; document.head.appendChild(s); }
    CAU = CAU || caustic(224);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    /* ---------- figures: everything is worked out from D, whatever its proportions ---------- */
    const n0 = v => Math.max(0, +v || 0), num = v => (+v || 0).toLocaleString("en-US"), pl = (n, w = "project") => `${num(n)} ${w}${+n === 1 ? "" : "s"}`, are = n => +n === 1 ? "is" : "are";
    const pc = (a, b, d = 0) => { const v = b > 0 ? a / b * 100 : 0; return (d === 0 && v > 0 && v < 1 ? "<1" : d === 0 && v > 99 && v < 100 ? "99" : v.toFixed(d)) + "%"; }, isAp = p => p[1] === "A" || p[1] === "C";
    const su = n0(D.su), df = n0(D.df), ap = n0(D.approved), rel = n0(D.released), paid = n0(D.paid), carry = n0(D.carry), early = n0(D.releasedEarly), bud = n0(D.budgeted), non = n0(D.nonBudgeted);
    const earlyPaid = Math.min(early, (D.P || []).reduce((t, p) => isAp(p) ? t : t + n0(p[6]), 0)), paidIn = Math.min(paid, rel), earlyOpen = clamp(early - earlyPaid, 0, rel - paidIn);
    const dfIn = Math.min(df, su), apIn = Math.min(ap, df), relIn = Math.min(n0(D.releasedOnApproved), ap), hasEarly = early >= .05;
    const MAX = Math.max(su, df, ap, rel, paid, carry, 1), MAJ = (() => { const e = Math.pow(10, Math.floor(Math.log10(MAX)) - 1); return [1, 2, 5, 10, 20, 50].map(k => k * e).find(k => MAX / k <= 3.9); })();
    const V = [ // a = [millions, liquid, item key], bottom layer first
      { k: "su", a: [[dfIn, "gold", "su"], [su - dfIn, "pale", "suCut"]] },
      { k: "df", a: [[apIn, "blue", "df"], [df - apIn, "amber", "remaining"]] },
      { k: "approved", a: [[relIn, "teal", "approved"], [ap - relIn, "amber", "approvedNotReleased"]] },
      { k: "released", a: [[paidIn, "cyan", "released"], [rel - paidIn - earlyOpen, "amber", "unpaid"], [earlyOpen, "amber", "releasedEarly", 1]] },
      { k: "paid", a: [[paid, "violet", "paid"]] },
      { k: "carry", a: [[carry, "slate", "carry"]] }];
    V.forEach(v => { v.sum = v.a.reduce((t, a) => t + a[0], 0); v.last = v.a.reduce((l, a, j) => a[0] > .001 ? j : l, 0); });
    const PASS = [dfIn, apIn, relIn, paidIn], NEXT = ["df", "approved", "released", "paid"], from = (i, j) => V[i].a.slice(0, j).reduce((t, a) => t + a[0], 0);
    // colour var, name, figure, sub, sentence, lit = [vessel, layer | -1], lit sheet of light
    const I = {
      su: ["goldT", "SU requested", M(D.su), pl(D.suProposals, "proposal"), `${pl(D.suProposals, "proposal")} asked for ${M(D.su)} in total.`, [[0, -1]]],
      df: ["blueT", "DF recommended", M(D.df), pl(D.projects), `DF recommended ${M(D.df)} for ${pl(D.projects)}, ${pc(D.df, D.su)} of what was requested.`, [[1, -1], [0, 0]], 0],
      approved: ["tealT", "Approved", M(D.approved), `${num(D.approvedN)} of ${pl(D.projects)}`, `${num(D.approvedN)} of ${pl(D.projects)} ${are(D.approvedN)} approved, worth ${M(D.approved)}: ${pc(D.approved, D.df)} of what DF recommended.`, [[2, -1], [1, 0]], 1],
      released: ["cyanT", "Budget released", M(D.released), pl(D.releasedN), `${M(D.released)} is released on ${pl(D.releasedN)}` + (hasEarly ? `: ${M(D.releasedOnApproved)} on approved ones and ${M(D.releasedEarly)} before approval.` : ", all of it on approved ones."), [[3, -1], [2, 0]], 2],
      paid: ["violetT", "Payments made", M(D.paid), pc(D.paid, D.released) + " of released", `${M(D.paid)} has been paid, ${pc(D.paid, D.released)} of what was released.`, [[4, -1], [3, 0]], 3],
      carry: ["soft", "Carry forward", M(D.carry), pl(D.carryN, "prior-FY project"), `${M(D.carry)} on ${pl(D.carryN)} comes from earlier years. It is never mixed with this year's money.`, [[5, -1]]],
      pcd: ["ink", "PCDs received", num(D.pcd), `of ${pl(D.projects)}`, `PCDs are received for ${num(D.pcd)} of ${pl(D.projects)}. This counts projects, not money.`, [[6, -1]]],
      suCut: ["ink", "Not recommended by DF", M(D.suCut), pc(D.suCut, D.su) + " of SU", `${M(D.suCut)} of the request was not recommended by DF.`, [[0, 1]]],
      remaining: ["amberT", "Remaining CAPEX", M(D.remaining), pc(D.remaining, D.df, 1) + " of DF", `${M(D.remaining)} on ${pl(D.remainingN)} is recommended by DF and awaiting approval, ${pc(D.remaining, D.df, 1)} of DF.`, [[1, 1]]],
      budgeted: ["tealT", "Budgeted", M(D.budgeted), pl(D.budgetedN), `${num(D.budgetedN)} of the ${pl(D.approvedN, "approved project")} ${are(D.budgetedN)} budgeted, worth ${M(D.budgeted)}.`, [[2, -1]]],
      nonBudgeted: ["ink", "Non-budgeted", M(D.nonBudgeted), pl(D.nonBudgetedN), `${num(D.nonBudgetedN)} of the ${pl(D.approvedN, "approved project")} ${are(D.nonBudgetedN)} non-budgeted, worth ${M(D.nonBudgeted)}.`, [[2, -1]]],
      approvedNotReleased: ["amberT", "Approved, not yet released", M(D.approvedNotReleased), pc(D.approvedNotReleased, D.approved) + " of approved", `${M(D.approvedNotReleased)} is approved but not yet released; ${M(D.releasedOnApproved)} (${pc(D.releasedOnApproved, D.approved)}) has been.`, [[2, 1]]],
      unpaid: ["amberT", "Released, not yet paid", M(D.unpaid), pc(D.unpaid, D.released) + " of released", `${M(D.unpaid)} on ${pl(D.unpaidN)} is released but not yet paid, ${pc(D.unpaid, D.released)} of all released money.`, [[3, 1], [3, 2]]],
      releasedEarly: ["amberT", "Released before approval", M(D.releasedEarly), pl(D.releasedEarlyN), `${M(D.releasedEarly)} was released on ${pl(D.releasedEarlyN)} not approved yet, so it is not part of Approved.` + (earlyPaid >= .05 ? ` ${M(earlyPaid)} of it is paid.` : ""), [[3, 2]]] };
    const PL = [[pc(D.df, D.su), "of SU"], [pc(D.approved, D.df), "of DF"], [pc(D.releasedOnApproved, D.approved), "of approved"], [pc(D.paid, D.released), "of released"]];
    const fam = { su: ["suCut"], df: ["remaining"], approved: ["approvedNotReleased", "budgeted", "nonBudgeted"], released: ["releasedEarly", "unpaid"] };
    const ROW = { su: 0, suCut: 0, df: 1, remaining: 1, approved: 2, budgeted: 2, nonBudgeted: 2, approvedNotReleased: 2, released: 3, unpaid: 3, releasedEarly: 3, paid: 4, carry: 5, pcd: 6 };

    const el = document.createElement("div"); el.className = X; root.appendChild(el);
    let L, P, LIQ, light = mode === "light", alive = true, vis = true, raf = 0, rz = 0, focus = null, picked = null, fresh = true, S = [], SP = {}, CV = {}, dims, cap, go, card, lamp, rows = [], wide = 0;
    let t0 = reduced ? -1 : 0, last = 0, clock = 0, acc = 0, tick = 0, lampX = 0, lampY = 0, lampT = [0, 0];
    const N = 20, Q = 18, cosT = [], sinT = []; for (let i = 0; i <= Q; i++) { cosT.push(Math.cos(Math.PI * (1 - i / Q))); sinT.push(Math.sin(Math.PI * i / Q)); }

    /* ---------- layout ---------- */
    function layout() {
      const W = el.clientWidth;
      if (W < 950) { const R = W > 600 ? 19 : 16, x0 = 16, len = W - 32; return { ph: 1, W, R, t: 3, Hi: len, sc: (len - 12) / MAX, x0, ty: 47, cy: 47 + R, by: 47 + 2 * R }; }
      const s = clamp((W - 1060) / 520, 0, 1), n = clamp((1060 - W) / 110, 0, 1), R = Math.round(lerp(34, 53, Math.pow(s, .9)) - n * 4), gut = 46 + (MAX >= 1e4 ? 10 : 0), base = 498, top = 150, Hi = base - top;
      const cw = Math.round(lerp(150, 196, s) - n * 8), gapS = lerp(12, 30, s), end = W - cw - gapS, tail = lerp(11, 34, s), g = (end - tail - gut - 10 * R) / 4, vx = [0, 1, 2, 3, 4].map(i => Math.round(gut + R + i * (2 * R + g)));
      vx.push(Math.round(W - cw + lerp(10, 24, s) + R));
      return { ph: 0, W, H: 588, s, n, R, t: lerp(5, 6.5, s), gut, base, top, Hi, sc: (Hi - 26) / MAX, vx, g, end, cs: W - cw, yB: base - 14, yF: base + 27, bandY: top - 14, bandH: Hi + 60 };
    }
    const kEl = h => L.ph ? .2 : lerp(.17, .06, clamp(h / L.Hi, 0, 1)); // the eye is level with the rims, so ellipses open towards the base

    /* ---------- glass and liquid ---------- */
    const FT = () => L.ph ? 5 : 15;   // solid foot
    function tubePath(c, r, y0, y1) { c.beginPath(); c.moveTo(-r, y1); c.lineTo(-r, y0); c.ellipse(0, y0, r, r * kEl(-y0), 0, Math.PI, 0, true); c.lineTo(r, y1); c.ellipse(0, y1, r, r * kEl(-y1), 0, 0, Math.PI, true); c.closePath(); }
    // light through a round column: deep in the middle, dark at the turning edges, a soft window on the left, light gathered on the right
    function column(r, c, a) {
      const st = [], hi = mix(c, WHITE, light ? .55 : .5), n = 26; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, q = Math.abs(u); let k = mix(c, P.deep, (light ? .0 : .04) * Math.sqrt(1 - u * u));
        k = mix(k, hi, .3 * Math.exp(-Math.pow((u + .5) / .28, 2)) + (light ? .5 : .5) * Math.exp(-Math.pow((u - .62) / .24, 2))); k = mix(k, P.deep, (light ? .26 : .5) * smooth(.8, 1, q)); st.push([i / n, rgba(k, a)]); }
      const x = CV.live[0][1]; return grad(x, -r, 0, r, 0, st);
    }
    function sprites() {
      const { R, t, Hi } = L, r = R - t, pad = 8, foot = FT(), w = 2 * R + pad * 2, h = Hi + foot + 40, { E, tone, deep } = P, ox = R + pad, oy = Hi + 16;
      const mkS = () => { const [c, x] = mk(w, h, dpr); x.translate(ox, oy); return [c, x]; }, [bc, b] = mkS(), [fc, g] = mkS(), k = kEl(Hi), kb = kEl(0);
      // behind the liquid
      tubePath(b, R, 0, -Hi); b.fillStyle = grad(b, -R, 0, R, 0, light ? [[0, rgba(tone(.6), .24)], [.12, rgba(tone(.86), .14)], [.5, "rgba(255,255,255,.4)"], [.88, rgba(tone(.86), .16)], [1, rgba(tone(.6), .28)]] : [[0, rgba(E, .15)], [.14, rgba(E, .045)], [.5, rgba(E, .02)], [.86, rgba(E, .055)], [1, rgba(E, .17)]]); b.fill();
      b.lineWidth = 1; b.strokeStyle = rgba(E, light ? .45 : .4); b.beginPath(); b.ellipse(0, -Hi, R - .5, (R - .5) * k, 0, Math.PI, TAU); b.stroke(); b.strokeStyle = rgba(E, .22); b.beginPath(); b.ellipse(0, -Hi, r, r * k, 0, Math.PI, TAU); b.stroke();
      // the wall: clear, thick, polished
      for (const d of [-1, 1]) { g.fillStyle = grad(g, d * R, 0, d * r, 0, light ? [[0, rgba(E, .55)], [.14, rgba(E, .16)], [.45, "rgba(255,255,255,.85)"], [.8, rgba(E, .1)], [1, rgba(E, .26)]] : [[0, rgba(E, d < 0 ? .72 : .5)], [.16, rgba(E, .2)], [.5, rgba(deep, .22)], [.84, rgba(E, .1)], [1, rgba(E, .3)]]); g.fillRect(d < 0 ? -R : r, -Hi, t, Hi + 1); }
      // rim
      g.lineWidth = t * .8; g.strokeStyle = grad(g, -R, 0, R, 0, light ? [[0, rgba(E, .32)], [.25, "rgba(255,255,255,.95)"], [.6, rgba(E, .14)], [1, rgba(E, .36)]] : [[0, rgba(E, .5)], [.26, "rgba(255,255,255,.62)"], [.6, rgba(E, .14)], [1, rgba(E, .5)]]); g.beginPath(); g.ellipse(0, -Hi, R - t / 2, Math.max(.6, (R - t / 2) * k), 0, 0, Math.PI); g.stroke();
      g.lineWidth = 1; g.strokeStyle = light ? rgba(E, .5) : "rgba(255,255,255,.7)"; g.beginPath(); g.ellipse(0, -Hi, R - .5, (R - .5) * k, 0, .02 * Math.PI, .98 * Math.PI); g.stroke();
      // one tall soft window in the polish, one fine edge light
      const box = (x0, x1, y0, y1, a) => { const [c, s] = mk(x1 - x0, y1 - y0, dpr); s.fillStyle = grad(s, 0, 0, 0, y1 - y0, [[0, "rgba(255,255,255,0)"], [.08, rgba(WHITE, a)], [.5, rgba(WHITE, a * .5)], [.92, rgba(WHITE, a * .75)], [1, "rgba(255,255,255,0)"]]); s.fillRect(0, 0, 999, 9999); s.globalCompositeOperation = "destination-in"; s.fillStyle = grad(s, 0, 0, x1 - x0, 0, [[0, "rgba(0,0,0,.1)"], [.18, "#000"], [.55, "rgba(0,0,0,.55)"], [1, "rgba(0,0,0,0)"]]); s.fillRect(0, 0, 999, 9999); g.drawImage(c, x0, y0, x1 - x0, y1 - y0); };
      box(-r * .86, -r * .3, -Hi + 12, -6, light ? .62 : .3); g.fillStyle = grad(g, 0, -Hi, 0, 0, [[0, "rgba(255,255,255,0)"], [.12, `rgba(255,255,255,${light ? .8 : .34})`], [.9, `rgba(255,255,255,${light ? .6 : .26})`], [1, "rgba(255,255,255,0)"]]); g.fillRect(r * .89, -Hi + 10, 1.5, Hi - 16);
      SP = { back: bc, front: fc, w, h, ox, oy };
      // the solid foot, holding the colour above it
      SP.feet = V.map(v => { const [c, x] = mk(w, foot + 40, dpr), col = v.a[0][0] > .001 ? LIQ[v.a[0][1]] : tone(light ? .85 : .3), b2 = foot - R * kb * .4; x.translate(ox, 20);
        const p = () => { x.beginPath(); x.moveTo(-R, -3); x.lineTo(-R, b2); x.ellipse(0, b2, R, R * kb, 0, Math.PI, 0, true); x.lineTo(R, -3); x.lineTo(r, -3); x.ellipse(0, -1, r, r * kb, 0, 0, Math.PI); x.closePath(); };
        p(); x.fillStyle = grad(x, -R, 0, R, 0, [[0, rgba(mix(col, E, .3), .85)], [.12, rgba(mix(col, deep, light ? .12 : .4), .9)], [.4, rgba(mix(col, deep, light ? 0 : .22), .9)], [.68, rgba(mix(col, WHITE, light ? .5 : .28), .95)], [.88, rgba(mix(col, deep, light ? .1 : .3), .9)], [1, rgba(mix(col, E, .35), .85)]]); x.fill();
        x.save(); x.clip(); x.fillStyle = grad(x, 0, -2, 0, foot + 4, [[0, rgba(deep, light ? .16 : .42)], [.5, rgba(deep, 0)], [1, rgba(WHITE, light ? .55 : .3)]]); x.fillRect(-R, -4, R * 2, foot + 30); x.restore();
        x.lineWidth = 1; x.strokeStyle = rgba(WHITE, light ? .9 : .5); x.beginPath(); x.ellipse(0, -1, r, r * kb, 0, .06 * Math.PI, .94 * Math.PI); x.stroke();
        x.strokeStyle = light ? rgba(mix(col, deep, .45), .5) : rgba(mix(col, WHITE, .55), .7); x.beginPath(); x.ellipse(0, b2, R - .5, R * kb, 0, .03 * Math.PI, .97 * Math.PI); x.stroke(); return c; });
      V.forEach(v => { v.g = v.a.map(a => column(r, LIQ[a[1]], light ? .95 : .97)); v.top = v.a.map(a => { const c = LIQ[a[1]], x = CV.live[0][1]; return grad(x, -r, 0, r, 0, [[0, rgba(mix(c, WHITE, .22), .96)], [.32, rgba(mix(c, WHITE, light ? .62 : .5), .96)], [.7, rgba(mix(c, WHITE, .3), .95)], [1, rgba(mix(c, light ? WHITE : deep, .12), .96)]]); }); });
      { const [c, x] = mk(8, 8, 1); x.strokeStyle = light ? "rgba(255,255,255,.9)" : rgba(P.deep, .62); x.lineWidth = 2; for (const o of [-8, 0, 8]) { x.beginPath(); x.moveTo(o - 1, 9); x.lineTo(o + 9, -1); x.stroke(); } SP.hatch = CV.live[0][1].createPattern(c, "repeat"); }
      SP.lt = [L.ph ? 300 : Math.max(180, r * 4), L.ph ? r * 5 : r * 3]; { const [c, x] = mk(SP.lt[1] / 5, SP.lt[0] / 5, 1); x.imageSmoothingQuality = "high"; x.drawImage(CAU, 0, 0, SP.lt[1] / 5, SP.lt[0] / 5); x.globalCompositeOperation = "destination-in"; x.fillStyle = grad(x, 0, 0, 0, SP.lt[0] / 5, [[0, "rgba(0,0,0,0)"], [.3, "#000"], [.7, "#000"], [1, "rgba(0,0,0,0)"]]); x.fillRect(0, 0, 999, 999); SP.light = c; }
      if (L.ph) return;
      { // light for the sheets between the glasses: soft upright bands
        const [c, x] = mk(260, 4, 1); x.fillStyle = grad(x, 0, 0, 260, 0, [[0, "rgba(255,255,255,0)"], [.22, "rgba(255,255,255,.5)"], [.36, "rgba(255,255,255,.12)"], [.6, "rgba(255,255,255,.8)"], [.8, "rgba(255,255,255,.1)"], [1, "rgba(255,255,255,0)"]]); x.fillRect(0, 0, 260, 4); SP.band = c; }
      SP.sheet = [0, 1, 2, 3].map(i => { const a = L.vx[i] + R, b = L.vx[i + 1] - R, c0 = LIQ[V[i].a[0][1]], c1 = LIQ[V[i + 1].a[0][1]], q = light ? .235 : .26, kq = c => light ? 1 : clamp(1.05 - lum(c) * 1.6, .4, 1); return grad(CV.live[0][1], a, 0, b, 0, [[0, rgba(c0, q * 1.25 * kq(c0))], [.34, rgba(mix(c0, c1, .12), q * .7 * kq(c0))], [.5, rgba(mix(mix(c0, c1, .5), light ? WHITE : P.E, .2), q * .46)], [.66, rgba(mix(c0, c1, .88), q * .7 * kq(c1))], [1, rgba(c1, q * 1.25 * kq(c1))]]); });
      // light thrown on the plinth through the liquid: two frames that cross-fade
      const pw = SP.pw = Math.min(R * 4, 2 * R + L.g - 4), ph = 40; SP.pools = V.map(v => [0, 1].map(q => { const [c, x] = mk(pw, ph, dpr), col = LIQ[v.a[0][1]]; if (v.a[0][0] < .001) return c; x.drawImage(CAU, q * 40, q * 70, 150, 70, 0, 0, pw, ph); x.globalAlpha = .5; x.drawImage(CAU, 60 - q * 40, 20, 110, 60, 0, 0, pw, ph); x.globalAlpha = 1; x.fillStyle = rgba(col, light ? .3 : .22); x.fillRect(0, 0, pw, ph); x.globalCompositeOperation = "source-atop"; x.fillStyle = rgba(mix(col, WHITE, light ? .1 : .22), .72); x.fillRect(0, 0, pw, ph); x.globalCompositeOperation = "destination-in"; x.translate(pw * .46, ph * .5); x.scale(pw / ph, 1); x.fillStyle = rad(x, 0, 0, ph * .46, [[0, "#000"], [.4, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(-ph, -ph, ph * 2, ph * 2); return c; }));
    }
    const place = (c, i) => { if (L.ph) { c.translate(L.x0, L.R + 8); c.rotate(Math.PI / 2); } else c.translate(L.vx[i], L.base); };
    // the level of the glass before, kept as a faint tint and rim in the glass after it
    const ghostOf = i => i > 0 && i < 5 && (V[i - 1].sum - V[i].sum) * L.sc > (L.ph ? 6 : 7) ? V[i - 1].sum : 0;
    function still(i) { // the parts of a glass that never move
      const [b, f] = [CV.back[L.ph ? i : 0][1], CV.front[L.ph ? i : 0][1]], { w, h, ox, oy } = SP, r = L.R - L.t, g = ghostOf(i);
      b.save(); place(b, i); b.drawImage(SP.back, -ox, -oy, w, h);
      if (g) { const y = -g * L.sc, y1 = -V[i].sum * L.sc, k = kEl(-y), c = LIQ[V[i - 1].a[0][1]], q = light ? mix(c, P.deep, .3) : mix(c, WHITE, .35); tubePath(b, r, y1, y); b.fillStyle = grad(b, 0, y, 0, y1, [[0, rgba(c, light ? .2 : .17)], [1, rgba(c, light ? .07 : .05)]]); b.fill(); b.beginPath(); b.ellipse(0, y, r, r * k, 0, 0, TAU); b.fillStyle = rgba(c, .1); b.fill(); b.setLineDash(L.ph ? [3, 3] : [4, 3.5]); b.lineWidth = 1.2; b.strokeStyle = rgba(q, light ? .75 : .8); b.stroke(); b.setLineDash([]); }
      b.restore(); f.save(); place(f, i); f.drawImage(SP.feet[i], -ox, -20, w, FT() + 40); f.drawImage(SP.front, -ox, -oy, w, h); f.restore();
    }

    /* ---------- the room: wall, plinths ---------- */
    let holes = [];
    function room() {
      const x = CV.bg[1], { tone, surf, page, sh, E } = P, { W, H } = L; x.clearRect(0, 0, W, H);
      const { base, R, vx, yB, yF } = L, glow = (gx, gy, r, c, a, sy = 1) => { x.save(); x.translate(gx, gy); x.scale(1, sy); x.fillStyle = rad(x, 0, 0, r, [[0, rgba(c, a)], [.5, rgba(c, a * .36)], [1, rgba(c, 0)]]); x.fillRect(-r, -r, r * 2, r * 2); x.restore(); };
      x.fillStyle = grad(x, 0, 0, 0, yB, light ? [[0, rgba(mix(surf, WHITE, .6))], [1, rgba(mix(surf, tone(.9), .55))]] : [[0, rgba(mix(surf, page, .3))], [.6, rgba(surf)], [1, rgba(mix(surf, tone(.23), .5))]]); x.fillRect(0, 0, W, H);
      x.save(); x.beginPath(); x.rect(0, 0, W, yB); x.clip();
      glow(L.end * .42, yB, L.end * .5, light ? WHITE : tone(.42), light ? .8 : .3, .62);
      V.forEach((v, i) => { let y = base; v.a.forEach(a => { const h = a[0] * L.sc; if (h > 2) glow(vx[i], y - h / 2, R * 1.5 + h * .55, LIQ[a[1]], light ? .1 : .1); y -= h; }); // colour thrown on the wall, and a soft shadow
        const X0 = vx[i] + R * .55; x.save(); x.translate(X0, yB); x.scale(R * 1.5 / 20, (yB - L.top) / 20); x.fillStyle = rad(x, 0, 0, 20, [[0, sh(light ? .1 : .24)], [.55, sh(light ? .055 : .15)], [1, sh(0)]]); x.fillRect(-20, -20, 40, 20); x.restore(); });
      { const a = L.cs - (L.cs - L.end) / 2, k = light ? .05 : .2; x.fillStyle = grad(x, 0, 44, 0, 260, [[0, sh(0)], [1, sh(k)]]); x.fillRect(a, 44, W - a, yB - 44); x.save(); x.translate(a, yB); x.scale(46 / 20, (yB - 60) / 20); x.fillStyle = rad(x, 0, 0, 20, [[0, sh(k * 1.5)], [.5, sh(k * .7)], [1, sh(0)]]); x.fillRect(0, -20, 20, 20); x.restore(); x.fillStyle = grad(x, 0, 44, 0, 150, [[0, light ? "rgba(255,255,255,0)" : rgba(E, 0)], [1, light ? "#fff" : rgba(E, .2)]]); x.fillRect(a - 1, 44, 1, yB - 44); }
      x.restore();
      const run = (x0, x1, y, draw) => { let a = x0; holes.filter(h => y > h[1] - 3 && y < h[3] + 3 && h[2] > x0 && h[0] < x1).sort((p, q) => p[0] - q[0]).forEach(h => { if (h[0] - 6 > a) draw(a, h[0] - 6); a = Math.max(a, h[2] + 6); }); if (x1 > a) draw(a, x1); };
      for (let m = MAJ; m * L.sc < L.Hi - 8; m += MAJ) { const y = Math.round(base - m * L.sc); x.fillStyle = rgba(P.ink, light ? .1 : .085); run(L.gut - 6, L.end - 4, y, (a, b) => x.fillRect(a, y, b - a, 1)); }
      // plinths of polished stone, one for this year and one apart from it
      x.fillStyle = light ? rgba(mix(tone(.8, .7), surf, .2)) : rgba(mix(page, [0, 0, 0], .45)); x.fillRect(0, yB, W, H - yB);
      for (const [a, b, l0, l1] of [[-20, L.end, 0, 5], [L.cs, W + 20, 5, 6]]) {
        x.save(); x.beginPath(); x.moveTo(a + 5, yB); x.lineTo(b - 5, yB); x.lineTo(b, yF); x.lineTo(a, yF); x.closePath(); x.clip();
        x.fillStyle = grad(x, 0, yB, 0, yF, light ? [[0, rgba(tone(.9, .8))], [1, rgba(tone(.985))]] : [[0, rgba(tone(.13, .9))], [1, rgba(tone(.235, .8))]]); x.fillRect(a, yB, b - a, yF - yB);
        for (let i = l0; i < l1; i++) { const c = V[i].a[0][0] > .001 ? LIQ[V[i].a[0][1]] : tone(.5), fy = base + FT() - 2; // mirrored colour and contact shadow
          x.fillStyle = grad(x, 0, fy, 0, yF, [[0, rgba(c, light ? .34 : .4)], [1, rgba(c, .02)]]); x.beginPath(); x.moveTo(vx[i] - R, fy); x.lineTo(vx[i] + R, fy); x.lineTo(vx[i] + R * .92, yF); x.lineTo(vx[i] - R * .92, yF); x.fill();
          x.save(); x.translate(vx[i] + R * .1, base + 7); x.scale(R * 1.36 / 20, .5); x.fillStyle = rad(x, 0, 0, 20, [[0, light ? sh(.5) : "rgba(0,0,0,.85)"], [.7, light ? sh(.24) : "rgba(0,0,0,.5)"], [1, sh(0)]]); x.fillRect(-22, -22, 44, 44); x.restore(); }
        x.restore(); x.fillStyle = grad(x, 0, yF, 0, H, light ? [[0, rgba(tone(.955))], [1, rgba(tone(.91))]] : [[0, rgba(tone(.17, .85))], [1, rgba(tone(.115))]]); x.fillRect(a, yF, b - a, H - yF); x.fillStyle = light ? "#FFFFFF" : rgba(E, .34); x.fillRect(a, yF - .5, b - a, 1.2); }
      const lc = light ? WHITE : tone(.62); lamp.style.background = `radial-gradient(closest-side,${rgba(lc, light ? .7 : .17)},${rgba(lc, light ? .28 : .06)} 45%,transparent)`;
    }

    /* ---------- live layer ---------- */
    const disp = (s, u) => { const p = (u + 1) / 2 * (N - 1), i = Math.min(N - 2, p | 0), f = p - i; return s.h[i] * (1 - f) + s.h[i + 1] * f + (reduced ? 0 : s.amp * (1.15 * Math.sin(1.7 * u + clock * 1.05 + s.ph) + .35 * Math.sin(4.2 * u - clock * 1.5 + s.ph * 2))); };
    function edge(c, s, y, r, k, q, front, rev, first) { for (let j = 0; j <= Q; j++) { const i = rev ? Q - j : j, u = cosT[i], yy = y + (front ? 1 : -1) * r * k * sinT[i] + q * disp(s, u); (j || !first) ? c.lineTo(u * r, yy) : c.moveTo(u * r, yy); } }
    function sheet(c, i) { // what moves on crosses to the next glass at exactly the height it has
      const a = S[i], b = S[i + 1], h = PASS[i] * L.sc, e = a.ext; if (h < .4 || e <= 0) return; const x0 = L.vx[i] + L.R - 1, x1 = lerp(x0, L.vx[i + 1] - L.R, e), hh = h * a.fill, q0 = V[i].last ? .32 : 1, q1 = Math.abs(V[i + 1].sum - PASS[i]) < .5 ? 1 : .32, y0 = L.base - hh + q0 * disp(a, 1), y1 = L.base - hh + q1 * disp(b, -1) * e, m = (x0 + x1) / 2, wv = reduced ? 0 : Math.min(1.6, h * .1) * Math.sin(clock * .8 + i * 1.9), d = dims.sheet[i];
      c.save(); c.globalAlpha = lerp(.35, 1, d); c.beginPath(); c.moveTo(x0, L.base); c.lineTo(x0, y0); c.bezierCurveTo(lerp(x0, m, .7), y0 + wv, lerp(x1, m, .7), y1 - wv, x1, y1); c.lineTo(x1, L.base); c.closePath(); c.fillStyle = SP.sheet[i]; c.fill(); c.clip();
      const top = Math.min(y0, y1) - 2, w = x1 - x0; if (!reduced) { c.globalCompositeOperation = light ? "source-over" : "lighter"; const per = 300, o = (clock * 16 + i * 90) % per; c.globalAlpha *= light ? .34 : .09; for (let z = o - per; z < w; z += per) c.drawImage(SP.band, x0 + z, top, 260, hh + 4); c.globalCompositeOperation = "source-over"; }
      c.restore(); c.globalAlpha = lerp(.3, .95, d); c.lineWidth = 1.4; const k0 = LIQ[V[i].a[0][1]], k1 = LIQ[V[i + 1].a[0][1]]; if (!SP.line) SP.line = []; c.strokeStyle = SP.line[i] || (SP.line[i] = grad(c, L.vx[i] + L.R, 0, L.vx[i + 1] - L.R, 0, [[0, rgba(light ? mix(k0, P.deep, .12) : mix(k0, WHITE, .35))], [1, rgba(light ? mix(k1, P.deep, .12) : mix(k1, WHITE, .35))]]));
      c.beginPath(); c.moveTo(x0 + 1, y0); c.bezierCurveTo(lerp(x0, m, .7), y0 + wv, lerp(x1, m, .7), y1 - wv, x1, y1); c.stroke(); c.globalAlpha = 1;
    }
    function vessel(i) {
      const c = CV.live[L.ph ? i : 0][1], v = V[i], s = S[i], { R, t, sc } = L, r = R - t, f = s.fill, D0 = dims.v[i]; if (L.ph) c.clearRect(0, 0, L.W, 2 * R + 16); else { const a = i ? L.vx[i] - R : 0, b = i < 5 ? L.vx[i + 1] - R : L.W; c.clearRect(a, L.bandY, b - a, L.bandH); if (i < 4) sheet(c, i); }
      if (f < .002) return; c.save(); place(c, i);
      if (!L.ph) { c.save(); if (!light) c.globalCompositeOperation = "lighter"; const p = SP.pools[i], a = (light ? .7 : .9) * f * lerp(.5, 1, Math.max(...D0)), w = SP.pw, m = .5 + .5 * Math.sin(clock * .5 + i); c.beginPath(); c.rect(-R, -14, i === 5 ? 9999 : i === 4 ? L.end - L.vx[4] + R - 3 : w, 41); c.clip(); c.globalAlpha = a * (1 - m * .75); c.drawImage(p[0], -R + Math.sin(clock * .3 + i) * 3, -10, w, 38); c.globalAlpha = a * (.25 + m * .75); c.drawImage(p[1], -R - Math.sin(clock * .37 + i) * 3, -10, w, 38); c.restore(); }
      let y0 = 0; v.a.forEach((a, j) => { const h = a[0] * sc * f; if (h < .05) return; const y1 = y0 - h, k0 = kEl(-y0), k1 = kEl(-y1), topq = j === v.last ? 1 : .32, on = lerp(.5, 1, D0[j]);
        c.globalAlpha = on; c.beginPath(); if (j) edge(c, s, y0, r, k0, .32, 1, 0, 1); else { c.moveTo(-r, y0); c.ellipse(0, y0, r, r * k0, 0, Math.PI, 0, true); } edge(c, s, y1, r, k1, topq, 1, 1, 0); c.closePath(); c.fillStyle = v.g[j]; c.fill();
        c.save(); c.clip(); const g = c.createLinearGradient(0, y1, 0, y0 + r * k0), dp = P.deep; g.addColorStop(0, `rgba(255,255,255,${light ? .26 : .15})`); g.addColorStop(Math.min(.45, 26 / (h + 10)), "rgba(255,255,255,0)"); if (j) g.addColorStop(1, rgba(dp, light ? .07 : .16)); else { g.addColorStop(.6, rgba(dp, light ? .03 : .12)); g.addColorStop(.85, rgba(dp, light ? 0 : .04)); g.addColorStop(1, `rgba(255,255,255,${light ? .3 : .16})`); } c.fillStyle = g; c.fillRect(-r, y1 - r, 2 * r, h + r * 2);
        if (a[3]) { c.globalAlpha = on * .8; c.fillStyle = SP.hatch; c.fillRect(-r, y1 - r, 2 * r, h + r * 2); }
        else { c.globalCompositeOperation = "lighter"; const T = SP.lt[0], q = clock * 4 + i * 37 + j * 60; c.globalAlpha = on * (light ? .12 : .1); for (let z = T * .7, yy = Math.floor((y1 - r - T * .3) / z) * z - (q % z); yy < y0 + r; yy += z) c.drawImage(SP.light, -SP.lt[1] / 2 + r * .4 * Math.sin(clock * .23 + i * 2), yy, SP.lt[1], T); }
        c.restore();
        c.beginPath(); edge(c, s, y1, r, k1, topq, 0, 0, 1); edge(c, s, y1, r, k1, topq, 1, 1, 0); c.closePath(); c.fillStyle = v.top[j]; c.globalAlpha = on * (j === v.last ? 1 : .8); c.fill();
        c.lineWidth = 1; c.strokeStyle = `rgba(255,255,255,${j === v.last ? .8 : .5})`; c.beginPath(); edge(c, s, y1, r - .6, k1, topq, 1, 0, 1); c.stroke(); y0 = y1; });
      c.restore(); c.globalAlpha = 1;
    }
    function step(dt) {
      S.forEach(s => { const h = s.h, v = s.v, lim = s.lim; let m = 0, e = 0;
        for (let k = 0; k < N; k++) { const l = h[k ? k - 1 : 0], r = h[k < N - 1 ? k + 1 : N - 1]; v[k] += (1500 * (l + r - 2 * h[k]) - 1.3 * v[k] + 26 * (v[k ? k - 1 : 0] + v[k < N - 1 ? k + 1 : N - 1] - 2 * v[k])) * dt; }
        for (let k = 0; k < N; k++) { h[k] = clamp(h[k] + v[k] * dt, -lim, lim); m += h[k]; } m /= N; for (let k = 0; k < N; k++) { h[k] -= m; e += Math.abs(v[k]) * .05 + Math.abs(h[k]); } s.act = e > 5 || s.fill < 1 || s.ext < 1; });
      if (!L.ph) for (let i = 0; i < 4; i++) { const f = (S[i].h[N - 1] - S[i + 1].h[0]) * 90 * dt; S[i + 1].v[0] += f; S[i].v[N - 1] -= f; } // a wave carries on along the sheet
    }
    function ease(q) { const F = focus && I[focus], go1 = (o, j, on) => { o[j] += ((on ? 1 : 0) - o[j]) * q; };
      dims.v.forEach((d, i) => d.forEach((_, j) => go1(d, j, !F || F[5].some(([a, b]) => a === i && (b < 0 || b === j))))); dims.sheet.forEach((_, i) => go1(dims.sheet, i, !F || F[6] === i)); }
    const eo = t => 1 - Math.pow(1 - t, 3);
    function frame(now) { raf = 0; if (!alive || !vis || document.hidden) return; const dt = clamp((now - last) / 1000, 0, .05); last = Math.max(last, now); // a late frame can carry a time before "last"
      clock += dt; acc = Math.min(acc + dt, .05); while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; } ease(1 - Math.exp(-dt * 9));
      if (!L.ph && Math.abs(lampT[0] - lampX) + Math.abs(lampT[1] - lampY) > .5) { const q = Math.min(1, dt * 7); lampX += (lampT[0] - lampX) * q; lampY += (lampT[1] - lampY) * q; lamp.style.transform = `translate3d(${lampX.toFixed(1)}px,${lampY.toFixed(1)}px,0)`; }
      if (t0 >= 0) { const e = clock - t0; let done = 1; S.forEach((s, i) => { const d = i === 5 ? .3 : i * .19, q = clamp((e - .1 - d) / .95, 0, 1); s.fill = eo(q); s.ext = eo(clamp((e - .45 - d) / .6, 0, 1)); if (q > 0 && q < .6) { const u0 = Math.sin(e * 6 + i); for (let n = 0; n < N; n++) s.v[n] += Math.exp(-Math.pow((n / (N - 1) * 2 - 1 - u0) * 2.2, 2)) * Math.sin(e * 9 + i * 2) * 9 * s.k; } if (q < 1 || s.ext < 1) done = 0; }); if (done) t0 = -1; }
      tick++; const every = L.ph ? 3 : 2; for (let i = 0; i < 6; i++) if (S[i].act || i % every === tick % every) vessel(i);
      raf = requestAnimationFrame(frame); }
    const wake = () => { if (alive && !raf && !reduced && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const drawAll = () => { ease(1); for (let i = 0; i < 6; i++) vessel(i); };

    /* ---------- words ---------- */
    const T = c => `var(--${c})`, NS = "http://www.w3.org/2000/svg", HS = ["su", "df", "approved", "released", "paid", "carry"];
    const div = (cls, html, st, to = el) => { const d = document.createElement("div"); d.className = cls; if (html) d.innerHTML = html; if (st) d.style.cssText = st; to.appendChild(d); return d; };
    const textW = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().width; };
    const anim = (n, dl) => { if (reduced || !fresh) return; n.classList.add("in"); n.style.animationDelay = dl + "s"; n.addEventListener("animationend", e => e.target === n && n.classList.remove("in")); };
    const verb = k => k === "paid" ? "View payments" : k === "su" ? "View proposals" : k === "suCut" ? "View details" : "View projects";
    function button(k, cls, html, st, dl, to = el) { const b = document.createElement("button"); b.type = "button"; b.className = "b " + cls; b.dataset.k = k; b.style.cssText = st; b.innerHTML = html; const i = I[k]; b.setAttribute("aria-label", `${i[1]}, ${k === "pcd" ? `${i[2]} ${i[3]}, a count, not money` : i[2] + (i[3] ? ", " + i[3] : "")}. ${verb(k)}.`); to.appendChild(b); anim(b, dl); return b; }
    const headHtml = (k, sub = I[k][3]) => `<span class="n">${I[k][1]}</span><span class="f" style="color:${T(I[k][0])}">${I[k][2]}</span><span class="s">${sub}</span>`;
    const hatchCss = () => `repeating-linear-gradient(135deg,${rgba(LIQ.amber)} 0 2px,${light ? "#fff" : rgba(mix(LIQ.amber, P.deep, .62))} 2px 4px)`;
    const swatch = bg => `<i class="dot" style="background:${bg}"></i>`;
    const partHtml = (k, words, pre = "", sw = "") => `<span class="f" style="color:color-mix(in srgb,${T(I[k][0])} 88%,var(--ink))">${sw}${pre}${I[k][2]}</span><span class="n">${words}</span>`;
    const svgIn = to => { const s = document.createElementNS(NS, "svg"); s.setAttribute("aria-hidden", "true"); to.appendChild(s); anim(s, 1.25); return s; };
    const mark = (sv, k, d, c, w, dash) => { const g = document.createElementNS(NS, "g"); if (k) g.dataset.k = k; g.innerHTML = `<path d="${d}" style="stroke:${c}${w ? `;stroke-width:${w}` : ""}${dash ? ";stroke-dasharray:3 3" : ""}"/>`; sv.appendChild(g); };
    const pegs = (per, pitch) => { const n = Math.max(1, D.projects | 0, D.pcd | 0), got = D.pcd | 0, x = [[], []], pw = pitch >= 4 ? 2 : pitch > 2.5 ? 1.5 : 1; let mw = 0; const rh = n / per > 2 && !L.ph ? 15 : 18; for (let i = 0; i < n; i++) { const c = i % per, px = (c + Math.floor(c / 10)) * pitch + pw / 2; mw = Math.max(mw, px + pw / 2); x[i < got ? 0 : 1].push(`M${px} ${Math.floor(i / per) * rh}v${rh - 5}`); } // one notch per project, in tens
      return `<svg class="k" aria-hidden="true" style="width:${mw}px;height:${Math.ceil(n / per) * rh - 5}px"><path d="${x[1].join("")}" style="stroke:color-mix(in srgb,var(--muted) 46%,transparent);stroke-width:${pw}"/><path d="${x[0].join("")}" style="stroke:var(--ink);stroke-width:${pw}"/></svg>`; };
    const perRow = (w, n) => { for (let rowsN = 1; rowsN < 12; rowsN++) { const per = Math.ceil(n / rowsN / 10) * 10, p = Math.floor(w / (per + per / 10) * 2) / 2; if (p >= 4 || rowsN === 11) return [per, Math.min(p, 8)]; } };

    function build() {
      const af = document.activeElement, keep = af && el.contains(af) && af.dataset ? af.dataset.k : null; P = palette(el, light); LIQ = P.liq; el.innerHTML = ""; el.style.height = ""; L = layout(); wide = L.W; el.className = X + (L.ph ? " ph" : "") + (reduced ? " still" : ""); picked = null; holes = []; rows = []; CV = {}; SP = {};
      S = V.map((v, i) => { const lim = clamp(v.sum * L.sc * .32, v.sum ? 2 : 0, L.ph ? 5 : 12), z = fresh && !reduced ? 0 : 1; return { h: new Float32Array(N), v: new Float32Array(N), fill: z, ext: z, ph: i * 1.7, amp: Math.min(L.ph ? .6 : 1.05, v.sum * L.sc * .12), lim, k: L.ph ? .5 : L.R / 55 }; });
      dims = { v: V.map(v => v.a.map(() => 1)), sheet: [1, 1, 1, 1] };
      L.ph ? phone() : desk();
      if (reduced || !fresh) drawAll(); fresh = false; if (keep) { const b = el.querySelector(`.b[data-k="${keep}"]`); b && b.focus({ preventScroll: true }); } setFocus(null, 1);
    }
    const bar = title => { const b = div(X + "-bar", `<h2>${title}</h2><div class="${X}-cap" aria-live="polite"></div>`); cap = b.lastChild; go = document.createElement("button"); go.type = "button"; go.className = X + "-go"; go.style.color = P.onGold; go.hidden = true; go.onclick = e => { e.stopPropagation(); openList(picked || focus); }; return b; };
    const layer = (w, h, top, to, fade) => { const q = mk(w, h, L.ph ? Math.min(dpr, 2) : dpr); q[0].style.cssText = `top:${top}px;width:${w}px;height:${h}px`; q[0].setAttribute("aria-hidden", "true"); if (fade && fresh && !reduced) q[0].classList.add("fade"); to.appendChild(q[0]); return q; };

    /* desktop: five glasses on one plinth */
    function desk() {
      const { W, H, R, vx, base, sc } = L; el.style.height = H + "px"; CV.bg = layer(W, H, 0, el); lamp = div(X + "-lamp", "", "position:absolute;left:-330px;top:-330px;width:660px;height:660px;pointer-events:none;border-radius:50%;opacity:0;transition:opacity .6s ease;will-change:transform");
      const band = f => { const q = layer(W, L.bandH, L.bandY, el, f); q[1].translate(0, -L.bandY); return q; }; CV.back = [band(1)]; CV.live = [band()]; CV.front = [band(1)];
      const sv = svgIn(el); bar("FY 2026-27 budget, in five glasses").appendChild(go);
      const fs = lerp(26, 35, L.s), topY = L.top + 2, lvl = m => base - m * sc;
      HS.forEach((k, i) => { const x = vx[i] - R, edgeX = (L.end + L.cs) / 2 - 5, room = (i < 4 ? vx[i + 1] - R - 8 : i === 4 ? edgeX + 24 : W - 6) - x, b = button(k, "h", headHtml(k), `left:${x}px;top:56px`, .1 + i * .13), f = b.querySelector(".f"), sb = b.querySelector(".s"); f.style.fontSize = fs + "px"; const w = textW(f); if (w > room) f.style.fontSize = Math.max(17, Math.floor(fs * room / w)) + "px"; if (textW(sb) > room) sb.textContent = k === "carry" ? pl(D.carryN) : k === "paid" ? PL[3].join(" ") : sb.textContent; if (k === "paid") { const over = x + Math.max(textW(b.firstChild), textW(sb), textW(f)) - edgeX; if (over > 0) b.style.left = x - over + "px"; } });
      // each part is named beside its own layer; a bracket on the glass shows exactly how tall it is
      const LG = lerp(8.5, 17, L.s), bot = base - 34, WX = i => vx[i] + R + 5;
      const fit = (b, alts, w) => { const n = b.querySelector(".n") || b; for (const a of alts) { n.innerHTML = a; if (textW(n) <= w) return; } };
      const col = (list, lines) => { list = list.filter(Boolean).map(q => { const x = q.right ? q.wall - LG : q.wall + LG, w = q.w - LG, st = q.right ? `right:${W - x}px` : `left:${x}px`, els = q.parts.map(p => { const b = p.k ? button(p.k, "l" + (q.right ? " rt" : "") + (p.sm ? " sm" : ""), partHtml(p.k, "", p.pre, p.sw), st, 1.2) : div("t", "", st); if (!p.k) { b.style.color = "var(--soft)"; anim(b, 1.2); } fit(b, p.alts, w); return [b, b.offsetHeight]; }); return { ...q, x, els, h: els.reduce((t, e) => t + e[1] + 6, -6) }; });
        let fromY = topY; list.forEach((q, n) => { const after = list.slice(n + 1).reduce((t, z) => t + z.h + 9, 0), max = Math.max(fromY, bot - after - q.h), yc = (q.y0 + q.y1) / 2, want = clamp(q.at === "top" ? q.y0 - 7 : yc - q.h / 2, fromY, max), free = y => lines.every(l => y > l + 5 || y + q.h < l - 4); let y = want; for (let d = 0; d < 120; d += 2) { if (want + d <= max && free(want + d)) { y = want + d; break; } if (want - d >= fromY && free(want - d)) { y = want - d; break; } }
          let yy = y; q.els.forEach(([b, h]) => { b.style.top = yy + "px"; const w = Math.max(textW(b), 44); holes.push(q.right ? [q.x - w, yy, q.x, yy + h] : [q.x, yy, q.x + w, yy + h]); yy += h + 6; }); fromY = yy + 3;
          const s = q.right ? -1 : 1, bx = q.wall, tx = q.x - s * 4, ty = y + (q.at === "top" ? 7.5 : 9.5), a = Math.min(q.y0, q.y1), z = Math.max(q.y0, q.y1), m = z - a > 4 ? clamp(ty, a + 1, z - 1) : (a + z) / 2, k = q.parts[0].k;
          if (q.at === "top") mark(sv, null, `M${bx - s * 3} ${a}H${bx + s * 3}L${tx} ${ty}`, "var(--muted)", 1.1, 1); else { mark(sv, k, `M${bx} ${Math.min(a + .75, z - 1.5)}V${Math.max(z - .75, a + 1.5)}`, q.c, q.bold || 1.5); mark(sv, k, `M${bx} ${m}L${tx} ${ty}`, q.c, 1); } }); };
      const part = (i, m0, m1, o) => ({ wall: o.right ? vx[i] - R - 5 : WX(i), w: o.right ? vx[i] - R - 5 - vx[i - 1] - R - 3 : (i < 4 ? vx[i + 1] - R : W) - WX(i) - 1, y0: lvl(m1), y1: lvl(m0), c: `color-mix(in srgb,${T(I[o.parts[0].k || "pcd"][0])} 78%,transparent)`, ...o });
      // the faint level is named once, where there is most room for it
      const gs = [1, 2, 3].map(i => [i, ghostOf(i), (ghostOf(i) - V[i].sum) * sc]).filter(g => g[1]).sort((a, b) => b[2] - a[2])[0], gi = gs && gs[2] > 46 ? gs[0] : -1; L.ghostSaid = gi > 0;
      const gnote = i => gi === i && part(i, ghostOf(i), ghostOf(i), { at: "top", parts: [{ alts: ["Level of the<br>glass before"] }] });
      const r1 = pc(D.remaining, D.df, 1) + " of DF", p3 = pc(D.unpaid, D.released), p0 = pc(D.suCut, D.su) + " of SU";
      col([su - dfIn >= .05 && part(0, dfIn, su, { parts: [{ k: "suCut", alts: [`Not recommended<br>by DF`, `Not<br>recommended<br>by DF`] }] })], [lvl(dfIn)]);
      col([gnote(1), df - apIn >= .05 && part(1, apIn, df, { parts: [{ k: "remaining", alts: [`Remaining CAPEX,<br>awaiting approval,<br>${r1}`, `Remaining CAPEX<br>to be approved,<br>${r1}`, `Remaining<br>CAPEX,<br>${r1}`] }] }), ap - relIn >= .05 && part(2, relIn, ap, { right: 1, parts: [{ k: "approvedNotReleased", alts: ["not yet released", "not yet<br>released"] }] })], [lvl(apIn)]);
      col([gnote(2), part(2, bud, bud + non, { bold: 3, c: rgba(LIQ.teal2), parts: [{ k: "nonBudgeted", alts: [`Non-budgeted,<br>${pl(D.nonBudgetedN)}`] }] }), part(2, 0, bud, { bold: 3, c: rgba(LIQ.teal), parts: [{ k: "budgeted", alts: [`Budgeted,<br>${pl(D.budgetedN)}`] }] })], [lvl(relIn)]);
      col([gnote(3), rel - paidIn >= .05 && part(3, paidIn, rel, { parts: [{ k: "unpaid", alts: [`Released, not yet paid,<br>${p3} of released`, `Released,<br>not yet paid,<br>${p3} of released`, `Released,<br>not yet paid,<br>${p3}`] }, hasEarly && { k: "releasedEarly", sm: 1, sw: swatch(hatchCss()), pre: earlyPaid < .05 ? "incl. " : "", alts: [`before approval,<br>${pl(D.releasedEarlyN)}`] }].filter(Boolean) })], [lvl(paidIn)]);
      if (rel - paidIn < .05 && hasEarly) col([part(3, rel - Math.min(early, rel), rel, { parts: [{ k: "releasedEarly", alts: [`released before<br>approval,<br>${pl(D.releasedEarlyN)}`] }] })], []);
      PL.forEach(([a, b], i) => { const p = div("p", `<b>${a}</b><span>${b}</span>`, `left:${(vx[i] + vx[i + 1]) / 2}px;top:${base - 27}px`); p.dataset.k = NEXT[i]; anim(p, .7 + i * .19); holes.push([(vx[i] + vx[i + 1]) / 2 - 30, base - 27, (vx[i] + vx[i + 1]) / 2 + 30, base]); });
      const pn = Math.max(1, D.projects | 0, D.pcd | 0), pb = button("pcd", "c", `<span class="w"><strong>PCDs received</strong><b>${num(D.pcd)}</b> of ${pl(D.projects)} (a count, not money)</span>`, `left:${L.gut - 6}px;top:${L.yF + 9}px`, .9), free = L.end - L.gut - pb.offsetWidth - 40, [per, pit] = perRow(free, pn); if (free > 120) pb.insertAdjacentHTML("beforeend", pegs(per, pit));
      div("t", "Earlier years’ money,<br>kept apart", `left:${vx[5] - R}px;top:${L.yF + 16}px;font-size:12.5px;color:var(--soft)`).classList.add("g");
      for (let m = MAJ; m * sc < L.Hi - 8; m += MAJ) div("t", num(m), `left:0;width:${L.gut - 9}px;text-align:right;top:${lvl(m) - 7.5}px`);
      sprites(); room(); for (let i = 0; i < 6; i++) still(i);
    }

    /* phone: the same glasses lying down, each sheet of light falling to the next */
    function phone() {
      const { W, R, sc, x0, ty, by } = L; bar("This year's budget"); CV.back = []; CV.live = []; CV.front = [];
      const parts = [
        [su - dfIn >= .05 && { k: "suCut", m: [dfIn, su], alts: ["Not recommended by DF"] }],
        [df - apIn >= .05 && { k: "remaining", m: [apIn, df], alts: [`Remaining CAPEX, not approved · ${pc(D.remaining, D.df, 1)} of DF`, `Remaining CAPEX · ${pc(D.remaining, D.df, 1)} of DF`] }],
        [{ k: "budgeted", sw: rgba(LIQ.teal), m: [0, bud], alts: [`Budgeted · ${pl(D.budgetedN)}`, `Budgeted · ${num(D.budgetedN)}`, "Budgeted"] }, { k: "nonBudgeted", sw: rgba(LIQ.teal2), m: [bud, bud + non], alts: [`Non-budgeted · ${pl(D.nonBudgetedN)}`, `Non-budgeted · ${num(D.nonBudgetedN)}`, "Non-budgeted"] }, ap - relIn >= .05 && { k: "approvedNotReleased", sw: rgba(LIQ.amber), m: [relIn, ap], alts: ["Not yet released", "Not yet released", "Not released"] }],
        [rel - paidIn >= .05 && { k: "unpaid", m: [paidIn, rel], alts: [`Released, not yet paid · ${pc(D.unpaid, D.released)}`, `Not yet paid · ${pc(D.unpaid, D.released)}`] }, hasEarly && { k: "releasedEarly", sw: hatchCss(), pre: earlyPaid < .05 ? "incl. " : "", m: [rel - earlyOpen, rel], alts: [`before approval · ${pl(D.releasedEarlyN)}`, `before approval · ${pl(D.releasedEarlyN)}`, `before approval · ${num(D.releasedEarlyN)}`] }], [], []].map(p => p.filter(Boolean));
      const b = s => `<b>${s}</b>`, sub = { su: I.su[3], df: `${I.df[3]} · ${b(PL[0].join(" "))}`, approved: `${I.approved[3]} · ${b(PL[1].join(" "))}`, released: `${I.released[3]} · ${b(PL[2].join(" "))}`, paid: b(PL[3].join(" ")), carry: `${pl(D.carryN)} from earlier years` };
      const sheetBit = (r, i, y, h, c0, c1) => { if (PASS[i] * sc < 1) return; const a = light ? .2 : .17, d = document.createElement("div"); d.className = "sheet"; d.style.cssText = `left:${x0}px;top:${y}px;width:${PASS[i] * sc}px;height:${h}px;background:linear-gradient(180deg,${rgba(c0, a)},${rgba(c1, a)})`; r.appendChild(d); };
      V.forEach((v, i) => {
        const has = parts[i].length, h = by + (has ? 50 : i === 4 ? 6 : i === 5 ? 8 : 10), r = div("r" + (i === 5 ? " last" : ""), "", `height:${h}px`); r.dataset.i = i; rows.push(r); const col0 = LIQ[v.a[0][1]];
        if (i && i < 5) { const c = LIQ[V[i - 1].a[0][1]]; sheetBit(r, i - 1, 0, ty, mix(c, col0, .5), col0); } if (i < 4) { const c = LIQ[V[i + 1].a[0][1]]; sheetBit(r, i, by, h - by, col0, mix(col0, c, .5)); }
        if (i === 5) r.style.background = light ? rgba(P.tone(.5), .07) : "rgba(0,0,0,.2)";
        const ch = 2 * R + 16; CV.back.push(layer(W, ch, ty - 8, r, 1)); CV.live.push(layer(W, ch, ty - 8, r)); CV.front.push(layer(W, ch, ty - 8, r, 1)); const sv = has ? svgIn(r) : null;
        button(HS[i], "h", headHtml(HS[i], sub[HS[i]]), "top:1px", .1 + i * .1, r); { const hb = r.querySelector(".h"), hs = hb.querySelector(".s"), f = hb.querySelector(".f"), rm = W - 42; if (i === 5 && textW(hs) + textW(f) > rm) hs.textContent = pl(D.carryN); const o = textW(hs) + textW(f) - rm; if (o > 0) f.style.fontSize = Math.max(17, Math.floor(25 * (1 - o / textW(f)))) + "px"; }
        const y = by, bs = parts[i].map(q => button(q.k, "l", partHtml(q.k, q.alts[0], q.pre, q.sw ? swatch(q.sw) : ""), `left:0;top:${y + 5}px`, .9 + i * .08, r)), W1 = () => bs.map(n => Math.max(44, textW(n.lastChild), textW(n.firstChild)));
        const X1 = W - 14, gap = 10; let w = W1(); const lv = w.map(() => 0); while (w.reduce((t, z) => t + z, 0) + gap * (w.length - 1) > X1 - x0) { const n = w.map((z, n) => parts[i][n].alts[lv[n] + 1] ? z + 40 * (2 - lv[n]) : -1).reduce((m, z, n, l) => z > l[m] ? n : m, 0); if (!parts[i][n].alts[lv[n] + 1]) break; bs[n].lastChild.textContent = parts[i][n].alts[++lv[n]]; w = W1(); }
        const tot = w.reduce((t, z) => t + z, 0) + gap * (w.length - 1); if (tot > X1 - x0) bs.forEach(n => { n.lastChild.style.letterSpacing = "-.02em"; });
        let fromX = x0; parts[i].forEach((q, n) => { const rest = w.slice(n + 1).reduce((t, z) => t + z + gap, 0), a = x0 + q.m[0] * sc, z = x0 + q.m[1] * sc, x = clamp(parts[i].length > 2 ? fromX : (a + z) / 2 - w[n] / 2, fromX, Math.max(fromX, X1 - rest - w[n])); bs[n].style.left = x + "px"; if (parts[i].length < 3 && !q.sw) bs[n].firstChild.style.paddingLeft = clamp((a + z) / 2 - textW(bs[n].firstChild) / 2 - x, 0, Math.max(0, w[n] - textW(bs[n].firstChild))) + "px"; fromX = x + w[n] + gap;
          if (i === 2) { if (q.k !== "approvedNotReleased" && z - a > .2) mark(sv, q.k, `M${a + (n ? 1 : 0)} ${y + 2.5}H${Math.max(z, a + 2)}`, q.sw, 3); } else if (!q.sw) { const c = `color-mix(in srgb,${T(I[q.k][0])} 80%,transparent)`; mark(sv, q.k, `M${a + 1} ${y + 2.5}H${Math.max(z - 1, a + 2)}`, c, 1.5); } });
      });
      const pn = Math.max(1, D.projects | 0, D.pcd | 0), [per, pit] = perRow(W - 32, pn), pr = div("r", "", ""); pr.dataset.i = 6; pr.style.background = rows[5].style.background; rows.push(pr); const pb = button("pcd", "h", headHtml("pcd", `of ${pl(D.projects)} · a count, not money`), "top:1px", .7, pr); pb.classList.add("pc"); const kk = div("", pegs(per, pit), `padding:50px 16px 14px`, pr); kk.className = "g"; kk.dataset.k = "pcd"; kk.style.pointerEvents = "none"; anim(kk, .8);
      el.style.paddingBottom = "0"; card = div(X + "-card", `<p></p><div></div>`); card.hidden = true; const x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "Close"; x.onclick = e => { e.stopPropagation(); pick(null); }; card.lastChild.append(go, x); go.hidden = false;
      sprites(); for (let i = 0; i < 6; i++) still(i);
    }

    /* ---------- focus ---------- */
    function setFocus(k, force) { if (k === focus && !force) return; focus = k; el.classList.toggle("focus", !!k); const F = k && I[k];
      el.querySelectorAll("[data-k]").forEach(n => { const q = n.dataset.k; n.classList.toggle("on", q === k); n.classList.toggle("rel", !!k && q !== k && !n.classList.contains("p") && (k + q === "unpaidreleasedEarly" || ((fam[k] || []).includes(q) || (fam[q] || []).includes(k)))); });
      const am = swatch(rgba(LIQ.amber)), gh = V.some((_, i) => ghostOf(i));
      if (L.ph) { if (force) cap.innerHTML = `PKR million, one scale. ${am}Amber is still waiting.` + (gh ? " A dashed rim marks the glass before." : ""); }
      else { cap.classList.toggle("on", !!k); cap.innerHTML = k ? F[4] : `PKR million. Height is the amount. ${am}Amber is money still waiting at that step.` + (gh && !L.ghostSaid ? " Dashed rim: the glass before." : ""); go.hidden = !(k && picked); go.textContent = k ? verb(k) : ""; }
      if (reduced) drawAll(); }
    // touch: the explanation opens a space of its own under the glass, so it never covers a figure
    const scroller = () => { let n = el.parentElement; while (n) { const o = getComputedStyle(n).overflowY; if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight + 1) return n; n = n.parentElement; } return document.scrollingElement; };
    function pick(k) { picked = k; if (!L.ph) return setFocus(k, 1); const r = k ? rows[ROW[k]] : card.previousElementSibling, y = r ? r.getBoundingClientRect().top : 0; card.hidden = !k; if (k) { card.firstChild.textContent = I[k][4]; go.textContent = verb(k); rows[ROW[k]].after(card); } if (r) { const d = r.getBoundingClientRect().top - y, s = Math.abs(d) > 1 && scroller(); if (s) s.scrollTop += d; } setFocus(k); }

    /* ---------- pointer ---------- */
    let touch = false, lx = 0, ly = 0;
    function at(e) { const t = e.target.closest && e.target.closest("[data-k]"); let i = -1, u = 0, d = 0, g = -1, k = t ? t.dataset.k : null, x, y;
      if (L.ph) { const r = e.target.closest && e.target.closest(".r"); if (r && +r.dataset.i < 6) { const b = r.getBoundingClientRect(); x = e.clientX - b.left; y = e.clientY - b.top; if (y > L.ty - 6 && y < L.by + 6) { i = +r.dataset.i; u = (y - L.cy) / L.R; d = x - L.x0; } else if (!k) k = HS[+r.dataset.i]; } else if (r && !k) k = "pcd"; }
      else { const b = el.getBoundingClientRect(); x = e.clientX - b.left; y = e.clientY - b.top; if (y > L.top - 12 && y < L.base + 18) for (let n = 0; n < 6; n++) { if (Math.abs(x - L.vx[n]) < L.R + 1) { i = n; u = (x - L.vx[n]) / L.R; } else if (n < 4 && x > L.vx[n] + L.R && x < L.vx[n + 1] - L.R && y > L.base - PASS[n] * L.sc - 8) g = n; } d = L.base - y; }
      if (!k && i >= 0) { let m = d / L.sc, q = 0; k = V[i].k; for (const a of V[i].a) { if (m >= q && m < q + a[0]) { k = a[2]; break; } q += a[0]; } }
      if (!k && g >= 0) k = NEXT[g]; return { x, y, i, u, d, k, g }; }
    function poke(i, u, dx, dy, d, w = 1) { const s = S[i]; if (!s || reduced) return; const f = clamp(dx, -40, 40) * (L.ph ? .4 : 1) * w, near = Math.exp(-Math.pow((d - V[i].sum * L.sc) / 60, 2)) * w; for (let n = 0; n < N; n++) { const q = n / (N - 1) * 2 - 1; s.v[n] += (f * q * 2.6 + near * clamp(Math.abs(dx) + Math.abs(dy), 0, 30) * 9 * Math.exp(-Math.pow((q - u) * 3, 2)) * (dy < 0 ? -1 : 1)) * s.k; } }
    const ripple = i => { if (S[i] && !reduced) for (let n = 0; n < N; n++) S[i].v[n] += 150 * Math.exp(-Math.pow((n / (N - 1) * 2 - 1) * 2.6, 2)) * S[i].k; };
    const mv = e => { if (e.pointerType === "touch") return; const p = at(e), dx = p.x - lx || 0, dy = p.y - ly || 0; lx = p.x; ly = p.y;
      if (!L.ph) { lampT = [p.x, p.y]; if (lamp.style.opacity !== "1") { lampX = p.x; lampY = p.y - 1; lamp.style.opacity = 1; } if (p.g >= 0) { poke(p.g, 1, dx, dy, PASS[p.g] * L.sc, .35); poke(p.g + 1, -1, dx, dy, PASS[p.g] * L.sc, .35); } }
      if (p.i >= 0) poke(p.i, p.u, L.ph ? dy : dx, L.ph ? dx : dy, p.d); if (!L.ph) picked = null; setFocus(p.k || picked); el.style.cursor = p.k ? "pointer" : ""; };
    const lv = e => { if (e.pointerType !== "touch") { setFocus(picked); if (!L.ph) lamp.style.opacity = 0; } };
    const dn = e => { touch = e.pointerType === "touch"; };
    const ck = e => { if (e.target.closest(`.${X}-go,.${X}-card`)) return; const p = at(e); if (!p.k) return pick(null); ripple(ROW[p.k]); if (touch && e.detail) pick(picked === p.k && L.ph ? null : p.k); else openList(p.k); };
    const fi = e => { const b = e.target.closest(".b"); if (b && !touch) { if (!L.ph) picked = null; setFocus(b.dataset.k); } }, fo = e => { if (!touch && !el.contains(e.relatedTarget)) setFocus(picked); }, kd = e => { touch = false; if (e.key === "Escape" && focus) pick(null); };
    const on = [["pointermove", mv], ["pointerleave", lv], ["pointerdown", dn, true], ["click", ck], ["focusin", fi], ["focusout", fo], ["keydown", kd, true]]; on.forEach(a => el.addEventListener(...a));
    const vc = () => wake(); document.addEventListener("visibilitychange", vc);
    build();
    const io = new IntersectionObserver(r => { vis = r[r.length - 1].isIntersecting; wake(); }); io.observe(el);
    const ro = new ResizeObserver(() => { if (!rz) rz = requestAnimationFrame(() => { rz = 0; if (alive && el.clientWidth && el.clientWidth !== wide) { if (t0 >= 0) { if (clock - t0 < .6) { fresh = true; t0 = clock; } else t0 = -1; } build(); wake(); } }); }); ro.observe(root);
    if (document.fonts && document.fonts.status === "loading") document.fonts.ready.then(() => { if (alive && el.clientWidth) { t0 = -1; build(); wake(); } });
    wake();
    return {
      setMode(m) { light = m === "light"; t0 = -1; build(); wake(); },
      destroy() { alive = false; cancelAnimationFrame(raf); cancelAnimationFrame(rz); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", vc); on.forEach(a => el.removeEventListener(...a)); el.remove(); CV = {}; SP = {}; }
    };
  }
};

export default CONCEPTS.vessels;
