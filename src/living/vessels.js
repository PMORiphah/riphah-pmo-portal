const CONCEPTS = {};
const X = "c-vessels", TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const rgba = (c, a = 1) => { const [r, g, b] = typeof c === "string" ? hex(c) : c; return `rgba(${r | 0},${g | 0},${b | 0},${a})`; };
const mix = (a, b, t) => { a = typeof a === "string" ? hex(a) : a; b = typeof b === "string" ? hex(b) : b; return a.map((v, i) => lerp(v, b[i], t)); };
const M = v => v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
const mk = (w, h, dpr) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const x = c.getContext("2d"); x.scale(dpr, dpr); return [c, x]; };
const grad = (x, x0, y0, x1, y1, st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (x, cx, cy, r, st, r0 = 0) => { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

// Every colour comes from the host's CSS variables, so the glasses follow whatever theme is on.
const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (d < .004) return [0, 0, l]; const h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
function palette(root, light) {
  const cs = getComputedStyle(root), [, x] = mk(1, 1, 1), get = (n, fb) => { x.clearRect(0, 0, 1, 1); x.fillStyle = fb; const v = cs.getPropertyValue(n).trim(); if (v) x.fillStyle = v; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (c, b) => mix(b, c.slice(0, 3), c[3]);
  const page = over(get("--page", light ? "#EEF4FA" : "#0A1626"), light ? "#FFFFFF" : "#05080C"), surf = over(get("--surface", light ? "#FFFFFF" : "#0F1E33"), page), ink = over(get("--ink", light ? "#102A47" : "#EAF1F8"), surf);
  const b = toHsl(light ? page : surf), sat = Math.min(b[1], .58), tone = (l, k = 1) => hsl(b[0], sat * k, l);   // the room's own hue at any lightness
  const tk = (n, fb) => toHsl(get(n, fb)), G = tk("--gold", "#E0A94A"), A = tk("--amber", "#E8A63C"), T = tk("--teal", "#22C4A8"), C = tk("--cyan", "#2BD4D4"), near = (p, q) => Math.abs(((p[0] - q[0] + 540) % 360) - 180) < 14;
  const viv = (c, dh = 0, lo = .44, hi = .58) => hsl(c[0] + dh, c[1] < .12 ? c[1] : c[1] * 1.22 + .04, clamp(c[2], lo, hi));   // liquid = the token, a little richer
  // amber must never be mistaken for the gold beside it, nor for an orange "DF" in some themes
  const B = tk("--blue", "#4A9BE0"), short = near(G, A) ? clamp(15 - (G[0] - A[0]), 0, 20) : 0, hot = B[1] > .3 && Math.abs(B[0] - A[0]) < 30, tc = near(T, C) ? 6 : 0, am = hot ? viv(A, 4, .62, .68) : viv(A, -short * .53, .5, .56), gd = viv(G, short * .47, .5, .57);
  return { page, surf, ink, tone, light, onGold: lum(get("--gold", "#E0A94A").slice(0, 3)) > .2 ? "#1B1405" : "#FFFFFF",
    E: light ? tone(.41, .6) : tone(.86, 1.3), deep: light ? tone(.19, 1.1) : tone(.055, 1.3), sh: a => light ? rgba(tone(.2), a) : rgba([0, 0, 0], a),
    liq: { gold: gd, pale: mix("#CFC9BB", gd, .1), blue: hot ? viv(B, 0, .5, .58) : viv(B, 3), teal: viv(T, -tc / 3, .4, .5), cyan: viv(C, tc, .46, .54), violet: viv(tk("--violet", "#8B7FD9"), 2, .5, .68), amber: am, amber2: mix(am, "#FFF3DC", .5), garnet: (c => hsl(c[0] - 2, c[1] * .82, clamp(c[2], .38, .46)))(tk("--coral", "#F0637D")) },
    metal: (q => (l, k = 1) => hsl(q[0], q[1] * .78 * k, l))(G) };
}

const CSS = `
.${X}{position:relative;overflow:hidden;color:var(--ink);font-family:var(--sans,Inter,system-ui,sans-serif);touch-action:pan-y;font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.${X} canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.${X} svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.${X}-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:18px;padding:0 22px;height:52px;z-index:3;pointer-events:none}
.${X}-bar h2{font:600 22px/1.15 var(--serif,Fraunces,Georgia,serif);margin:0;flex:none;letter-spacing:-.005em}
.${X}-cap{flex:1;font-size:14px;line-height:1.35;color:var(--soft);display:flex;align-items:center;gap:10px;justify-content:flex-end;text-align:right;text-wrap:balance}
.${X}-cap i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--amber)}
.${X}-cap.on{color:var(--ink);font-weight:500}
.${X}-go{pointer-events:auto;flex:none;height:44px;border-radius:999px;border:0;background:var(--gold);color:#1B1405;font:600 14px var(--sans,Inter,sans-serif);padding:0 18px;cursor:pointer}
.${X}-go[hidden]{display:none}
.${X}-lamp{position:absolute;left:-330px;top:-330px;width:660px;height:660px;pointer-events:none;border-radius:50%;opacity:0;transition:opacity .6s ease;will-change:transform}
.${X} .b{position:absolute;touch-action:pan-y;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;z-index:2;transition:opacity .28s ease;border-radius:8px}
.${X} .b:focus-visible{outline:2px solid var(--gold);outline-offset:4px}
.${X} .h .n{display:block;font-size:13px;font-weight:600;line-height:17px;color:var(--soft);white-space:nowrap}
.${X} .h .f{display:block;font-weight:700;letter-spacing:-.025em;line-height:1.1;white-space:nowrap;transition:transform .35s cubic-bezier(.2,.9,.3,1.2);transform-origin:0 70%}
.${X} .h .s{display:block;font-size:12.5px;line-height:17px;color:var(--muted);white-space:nowrap}
.${X} .l .f{display:block;font-weight:700;font-size:15px;line-height:19px;letter-spacing:-.01em;white-space:nowrap}
.${X} .l .n{display:block;font-size:12.5px;line-height:15.5px;color:var(--soft);white-space:nowrap}.${X}.nr .l .n{font-size:12px;line-height:14.5px}
.${X} .b.on .f{transform:scale(1.045)}
.${X} .l .f{transform-origin:0 50%;transition:transform .3s ease}
.${X} .l::after{content:"";position:absolute;inset:-5px -6px}
.${X}.focus .b:not(.on):not(.rel){opacity:.34}
.${X} .p{position:absolute;z-index:2;text-align:center;transform:translateX(-50%);white-space:nowrap;transition:opacity .28s ease;cursor:default;line-height:1.2}
.${X} .p b{display:block;font-size:17px;font-weight:700;letter-spacing:-.01em}
.${X} .p span{font-size:12.5px;color:var(--soft)}
.${X}.focus .p:not(.on){opacity:.4}
.${X} .t{position:absolute;font-size:12px;color:var(--muted);z-index:1;transform:translateY(-50%);white-space:nowrap}
.${X} .in{opacity:0;animation:${X}-in .7s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes ${X}-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.${X} .p.in{animation-name:${X}-fade}@keyframes ${X}-fade{to{opacity:1}}
.${X} svg.lead{opacity:0;animation:${X}-fade .6s 1.2s ease forwards}.${X} svg g{transition:opacity .28s}.${X} svg path{fill:none;stroke-width:1;transition:opacity .28s}
.${X}.focus svg g:not(.on):not(.rel){opacity:.25}
.${X}-card{position:absolute;z-index:6;left:10px;right:10px;background:var(--raised);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 40px rgba(3,10,20,.38);padding:12px 12px 12px 16px;display:flex;gap:10px 12px;align-items:center;font-size:14px;line-height:1.4}
.${X}-card p{margin:0;flex:1}
.${X}-card[hidden]{display:none}
.${X}.ph .${X}-bar{display:block;height:auto;padding:14px 16px 0}
.${X}.ph .${X}-bar h2{font-size:20px}
.${X}.ph .${X}-cap{justify-content:flex-start;text-align:left;font-size:13px;margin-top:3px;font-weight:400;color:var(--soft)}
.${X}.ph .h .f{position:absolute;right:0;top:3px;font-size:24px;transform-origin:100% 50%}
.${X}.ph .h .n{font-size:14.5px;line-height:19px;color:var(--ink)}
.${X}.ph .h .s{line-height:18px}
.${X}.ph .l .f{font-size:14.5px;line-height:18px}.${X}.ph .l .n{font-size:12.5px;line-height:16px;white-space:nowrap}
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
  idea: "Five glasses of the same width, joined by pipes: the height of the liquid is the money, and amber is what is still waiting at that step.",
  mount(root, { D, mode, reduced, openList }) {
    if (!document.getElementById(X + "-css")) { const s = document.createElement("style"); s.id = X + "-css"; s.textContent = CSS; document.head.appendChild(s); }
    CAU = CAU || caustic(224);
    const dpr = Math.min(2, window.devicePixelRatio || 1), touchy = matchMedia("(hover: none)").matches;
    // figures: everything below is worked out from D, whatever its proportions
    const n0 = v => Math.max(0, +v || 0), num = v => (+v || 0).toLocaleString("en-US"), pl = (n, w = "project") => `${num(n)} ${w}${+n === 1 ? "" : "s"}`;
    const pc = (a, b, d = 0) => (b > 0 ? a / b * 100 : 0).toFixed(d) + "%", isAp = p => p[1] === "A" || p[1] === "C";
    const earlyPaid = Math.min(n0(D.releasedEarly), (D.P || []).reduce((t, p) => isAp(p) ? t : t + n0(p[6]), 0)), rel = n0(D.released), paidIn = Math.min(n0(D.paid), rel), earlyOpen = clamp(n0(D.releasedEarly) - earlyPaid, 0, rel - paidIn);
    const dfIn = Math.min(n0(D.df), n0(D.su)), apIn = Math.min(n0(D.approved), n0(D.df)), relIn = Math.min(n0(D.releasedOnApproved), n0(D.approved)), hasEarly = n0(D.releasedEarly) >= .05;
    const MAX = Math.max(D.su, D.df, D.approved, D.released, D.paid, D.carry, 1), MAJ = (() => { const e = Math.pow(10, Math.floor(Math.log10(MAX)) - 1); return [1, 2, 5, 10, 20, 50].map(k => k * e).find(k => MAX / k <= 3.9); })();
    const V = [ // a = [millions, liquid, item key]; bottom layer first
      { k: "su", a: [[dfIn, "gold", "df0"], [n0(D.su) - dfIn, "pale", "suCut"]] },
      { k: "df", a: [[apIn, "blue", "ap0"], [n0(D.df) - apIn, "amber", "remaining"]] },
      { k: "approved", a: [[relIn, "teal", "approved"], [n0(D.approved) - relIn, "amber", "approvedNotReleased"]], gauge: 1 },
      { k: "released", a: [[paidIn, "cyan", "paid0"], [rel - paidIn - earlyOpen, "amber", "unpaid"], [earlyOpen, "amber2", "releasedEarly"]] },
      { k: "paid", a: [[n0(D.paid), "violet", "paid"]] },
      { k: "carry", a: [[n0(D.carry), "garnet", "carry"]], lid: 1 }];
    V.forEach(v => { v.last = v.a.reduce((l, a, j) => a[0] > .001 ? j : l, 0); });
    const mid = (i, j) => V[i].a.slice(0, j).reduce((t, a) => t + a[0], 0) + V[i].a[j][0] / 2;
    // colour var, name, figure, sub, sentence, lit = [vessel, layer|-1]
    const I = {
      su: ["gold", "SU requested", M(D.su), pl(D.suProposals, "proposal"), `${pl(D.suProposals, "proposal")} asked for ${M(D.su)} in total.`, [[0, -1]]],
      df: ["blue", "DF recommended", M(D.df), pl(D.projects), `DF recommended ${M(D.df)} for ${pl(D.projects)}, ${pc(D.df, D.su)} of what was requested.`, [[1, -1], [0, 0]]],
      approved: ["teal", "Approved", M(D.approved), `${num(D.approvedN)} of ${pl(D.projects)}`, `${num(D.approvedN)} of ${pl(D.projects)} are approved, worth ${M(D.approved)}: ${pc(D.approved, D.df)} of what DF recommended.`, [[2, -1], [1, 0]]],
      released: ["cyan", "Budget released", M(D.released), pl(D.releasedN), `${M(D.released)} is released on ${pl(D.releasedN)}` + (hasEarly ? `: ${M(D.releasedOnApproved)} on approved ones and ${M(D.releasedEarly)} before approval.` : ", all of them approved."), [[3, -1], [2, 0]]],
      paid: ["violet", "Payments made", M(D.paid), pc(D.paid, D.released) + " of released", `${M(D.paid)} has been paid, ${pc(D.paid, D.released)} of what was released.`, [[4, -1], [3, 0]]],
      carry: ["coral", "Carry forward", M(D.carry), pl(D.carryN, "prior-FY project"), `${M(D.carry)} on ${pl(D.carryN)} comes from earlier years. It is never mixed with this year's money.`, [[5, -1]]],
      pcd: ["ink", "PCDs received", num(D.pcd), `of ${pl(D.projects)}`, `PCDs are received for ${num(D.pcd)} of ${pl(D.projects)}. This counts projects, not money.`, [[6, -1]]],
      suCut: ["ink", "Not recommended by DF", M(D.suCut), "", `${M(D.suCut)} of the request was not recommended by DF.`, [[0, 1]]],
      remaining: ["amber", "Remaining CAPEX", M(D.remaining), pc(D.remaining, D.df, 1) + " of DF", `Remaining CAPEX: ${M(D.remaining)} on ${pl(D.remainingN)} is recommended by DF and awaiting approval, ${pc(D.remaining, D.df, 1)} of DF.`, [[1, 1]]],
      budgeted: ["teal", "Budgeted", M(D.budgeted), pl(D.budgetedN), `${num(D.budgetedN)} of the ${pl(D.approvedN, "approved project")} ${D.budgetedN === 1 ? "is" : "are"} budgeted, worth ${M(D.budgeted)}.`, [[2, -1]], 1],
      nonBudgeted: ["gold", "Non-budgeted", M(D.nonBudgeted), pl(D.nonBudgetedN), `${num(D.nonBudgetedN)} of the ${pl(D.approvedN, "approved project")} ${D.nonBudgetedN === 1 ? "is" : "are"} non-budgeted, worth ${M(D.nonBudgeted)}.`, [[2, -1]], 2],
      approvedNotReleased: ["amber", "Not yet released", M(D.approvedNotReleased), "", `${M(D.approvedNotReleased)} is approved but not yet released; ${M(D.releasedOnApproved)} (${pc(D.releasedOnApproved, D.approved)}) has been released.`, [[2, 1]]],
      unpaid: ["amber", "Released, not yet paid", M(D.unpaid), pc(D.unpaid, D.released) + " of released", `${M(D.unpaid)} on ${pl(D.unpaidN)} is released but not yet paid, ${pc(D.unpaid, D.released)} of all released money.`, [[3, 1], [3, 2]]],
      releasedEarly: ["amber", "Released before approval", M(D.releasedEarly), pl(D.releasedEarlyN), `${M(D.releasedEarly)} was released on ${pl(D.releasedEarlyN)} not approved yet, so it is not part of Approved.` + (earlyPaid >= .05 ? ` ${M(earlyPaid)} of it is paid.` : ""), [[3, 2]]] };
    const PL = [["df", pc(D.df, D.su), "of SU"], ["approved", pc(D.approved, D.df), "of DF"], ["released", pc(D.releasedOnApproved, D.approved), "of approved"], ["paid", pc(D.paid, D.released), "of released"]];
    const alias = { df0: "df", ap0: "approved", paid0: "paid" };

    const el = document.createElement("div"); el.className = X; root.appendChild(el);
    let L, bg, cv, bx, cx, sv, bk, kx, fg, fx, bar, cap, go, card, lamp, alive = true, raf = 0, rz = 0, focus = null, light = mode === "light", tipCard = null, P, LIQ;
    let S = [], glass, spec, feet = [], pools = [], holes = [], rack, rk, dims = [], vis = true, t0 = 0, last = 0, clock = 0, px = 0, specX = 0, acc = 0, lampX = 0, lampY = 0, lampT = [0, 0];
    const pal = () => { P = palette(el, light); LIQ = P.liq; };
    const N = 20;

    /* ---------- layout ---------- */
    function layout() {
      const W = el.clientWidth, ph = W < 950, s = clamp((W - 1056) / 518, 0, 1), n = clamp((1056 - W) / 106, 0, 1);
      if (ph) {
        const gut = 34, R = 18, len = W - gut - 18, rows = [], sc = (len - 14) / MAX; let y = 78;
        const hh = [39, 39, 39, 39, 39, 39], foot = [43, 43, 43, 43, 6, 9];
        for (let i = 0; i < 6; i++) { if (i === 5) y += 24; rows.push({ hy: y, cy: y + hh[i] + R + 2 }); y += hh[i] + 2 * R + 4 + foot[i]; }
        const pn = Math.max(1, D.projects | 0, D.pcd | 0), cols = W > 600 ? clamp(Math.ceil((W - 32) / 25), 20, Math.max(20, Math.ceil(pn / 2))) : pn > 125 ? 25 : pn > 60 ? 23 : 20, nr = Math.ceil(pn / cols), pit = (W - 32) / cols, ry = y + 46; return { ph, W, H: Math.round(ry + pit * nr + 16), R, t: 3.5, Hi: len, sc, rows, gut, hyP: y, rack: { x: 16, y: ry, cols, pit, pv: pit, w: W - 32, h: pit * nr }, sepY: rows[5].hy - 13 };
      }
      const H = 594, R = lerp(30, 52, Math.pow(s, 1.5)) - n * 4, gut = lerp(47, 62, s) + (MAX >= 1e4 ? 8 : 0), top = 152, base = 508, Hi = base - top, sc = (Hi - 26) / MAX;
      const cw = lerp(134, 164, s) - n * 14, pw = lerp(95, 176, s) - n * 8, gapS = lerp(12, 24, s), mr = lerp(12, 18, s);
      const main = W - gut - cw - pw - gapS * 2 - mr, rem = main - 10 * R - lerp(30, 20, s), g = [.237, .246, .287, .23].map(v => v * rem), vx = []; let x = gut;
      for (let i = 0; i < 5; i++) { vx.push(x + R); x += 2 * R + (g[i] || 0); }
      const mEnd = gut + main, cS = mEnd + gapS, pS = cS + cw + gapS; vx.push(cS + 14 + R);
      const pn = Math.max(1, D.projects | 0, D.pcd | 0), rw = pw - 10, rh = Hi - 20; let cols = 5; while (cols < 14 && Math.ceil(pn / cols) * rw / cols > rh) cols++; const nr = Math.ceil(pn / cols), pit = Math.min(rw / cols, 30), pv = Math.min(pit * 1.2, rh / nr);
      return { ph, W, H, gut, R, t: lerp(5, 6.5, s), Hi, sc, base, top, vx, g, s, slabs: [[-30, mEnd], [cS, cS + cw], [pS, W + 30]], rack: { x: pS + 8, y: base - 6 - pv * nr, cols, pit, pv, w: pit * cols, h: pv * nr }, hy: 60 };
    }
    const kEl = h => L.ph ? .2 : lerp(.19, .075, clamp(h / L.Hi, 0, 1)); // the eye is level with the rims, so ellipses open towards the base
    const place = (c, i) => { if (L.ph) { c.translate(L.gut, L.rows[i].cy); c.rotate(Math.PI / 2); } else c.translate(L.vx[i], L.base); };

    /* ---------- sprites ---------- */
    const halfArc = (c, r, y, k, front, rev) => c.ellipse(0, y, r, r * k, 0, front ? (rev ? 0 : Math.PI) : (rev ? 0 : Math.PI), front ? (rev ? Math.PI : 0) : (rev ? Math.PI : TAU), front ? !rev : false);
    let BR;
    function tubePath(c, r, y0, y1) { c.beginPath(); c.moveTo(-r, y1); c.lineTo(-r, y0); c.ellipse(0, y0, r, r * kEl(-y0), 0, Math.PI, 0, true); c.lineTo(r, y1); c.ellipse(0, y1, r, r * kEl(-y1), 0, 0, Math.PI, true); c.closePath(); }
    const PAD = 26;
    function glassSprites() {
      const m = P.metal; BR = [[0, rgba(m(.21))], [.14, rgba(m(.54))], [.3, rgba(m(.88, 1.6))], [.46, rgba(m(.52))], [.72, rgba(m(.28))], [.9, rgba(m(.62, 1.1))], [1, rgba(m(.19))]];
      const { R, t, Hi } = L, r = R - t, w = 2 * R + PAD * 2, h = Hi + PAD * 2 + 20, E = P.E, W1 = "#FFFFFF", { tone, deep } = P;
      const o = () => { const [c, x] = mk(w, h, dpr); x.translate(R + PAD, Hi + PAD); return [c, x]; };
      const [gc, g] = o(), [sc, s] = o(), [bc, b] = o(), foot = R * .17 + (L.ph ? 3 : 7);
      // back of the glass
      tubePath(b, R, 0, -Hi); b.fillStyle = grad(b, -R, 0, R, 0, light ? [[0, rgba(tone(.61), .3)], [.12, rgba(tone(.86), .2)], [.5, "rgba(255,255,255,.32)"], [.88, rgba(tone(.86), .2)], [1, rgba(tone(.61), .34)]] : [[0, rgba(E, .2)], [.13, rgba(E, .06)], [.5, rgba(E, .03)], [.87, rgba(E, .07)], [1, rgba(E, .22)]]); b.fill();
      b.beginPath(); b.ellipse(0, -Hi, R - t / 2, (R - t / 2) * kEl(Hi), 0, 0, TAU); b.fillStyle = light ? "rgba(255,255,255,.55)" : rgba(E, .1); b.fill();
      b.lineWidth = t * .8; b.strokeStyle = light ? rgba(tone(.57), .35) : rgba(E, .2); b.beginPath(); b.ellipse(0, -Hi, R - t / 2, (R - t / 2) * kEl(Hi), 0, Math.PI, TAU); b.stroke();
      // walls
      for (const d of [-1, 1]) {
        g.fillStyle = grad(g, d * R, 0, d * (r - 1), 0, light ? [[0, rgba(E, .55)], [.18, rgba(W1, .75)], [.5, rgba(E, .18)], [.82, rgba(W1, .55)], [1, rgba(E, .30)]] : [[0, rgba(E, .62)], [.2, rgba(E, .22)], [.5, rgba(tone(.1), .32)], [.8, rgba(E, .16)], [1, rgba(E, .42)]]);
        g.fillRect(d < 0 ? -R : r - 1, -Hi, t + 1, Hi + 1);
        g.fillStyle = rgba(d < 0 ? W1 : E, light ? .9 : (d < 0 ? .75 : .5)); g.fillRect(d < 0 ? -R + t * .3 : R - t * .42, -Hi + 2, 1, Hi - 4);
      }
      // cylinder shading in front of the liquid
      g.save(); tubePath(g, r, 0, -Hi); g.clip(); g.fillStyle = grad(g, -r, 0, r, 0, light ? [[0, rgba(deep, .22)], [.13, rgba(deep, 0)], [.86, rgba(deep, 0)], [1, rgba(deep, .24)]] : [[0, rgba(deep, .5)], [.15, rgba(deep, 0)], [.82, rgba(deep, 0)], [1, rgba(deep, .55)]]); g.fillRect(-r, -Hi - 20, 2 * r, Hi + 60); g.restore();
      // etched ticks: five to each marked level
      g.strokeStyle = light ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.42)"; g.lineWidth = 1;
      if (!L.ph) for (let q5 = 1; q5 * MAJ / 5 * L.sc < Hi - 22; q5++) { const y = -q5 * MAJ / 5 * L.sc, k = kEl(-y), u0 = .62, u1 = q5 % 5 ? .8 : .92; g.beginPath(); for (let q = 0; q <= 6; q++) { const u = lerp(u0 - (q5 % 5 ? 0 : .1), u1, q / 6), yy = y + r * k * Math.sqrt(1 - u * u); q ? g.lineTo(u * r, yy) : g.moveTo(u * r, yy); } g.stroke(); }
      // rim
      const kr = kEl(Hi), rm = R - t / 2;
      g.lineWidth = t; g.strokeStyle = grad(g, -R, 0, R, 0, light ? [[0, rgba(E, .5)], [.22, rgba(W1, .95)], [.5, rgba(E, .28)], [.8, rgba(W1, .85)], [1, rgba(E, .55)]] : [[0, rgba(E, .7)], [.2, rgba(W1, .85)], [.45, rgba(E, .24)], [.8, rgba(E, .5)], [1, rgba(E, .75)]]); g.beginPath(); g.ellipse(0, -Hi, rm, Math.max(1, rm * kr), 0, 0, Math.PI); g.stroke();
      g.lineWidth = 1; g.strokeStyle = rgba(light ? E : W1, light ? .55 : .8); g.beginPath(); g.ellipse(0, -Hi + t * .32, R, R * kr, 0, .06 * Math.PI, .94 * Math.PI); g.stroke();
      g.strokeStyle = rgba(light ? E : W1, light ? .35 : .4); g.beginPath(); g.ellipse(0, -Hi - t * .1, R, R * kr, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(0, -Hi, r, r * kr, 0, 0, TAU); g.stroke();
      // softbox reflections (they slide a little with the pointer)
      const box = (x0, x1, y0, y1, a) => { s.save(); s.beginPath(); s.roundRect(x0, y0, x1 - x0, y1 - y0, (x1 - x0) / 2); s.clip(); s.fillStyle = grad(s, 0, y0, 0, y1, [[0, rgba(W1, 0)], [.14, rgba(W1, a)], [.42, rgba(W1, a * .62)], [.8, rgba(W1, a * .8)], [1, rgba(W1, 0)]]); s.fillRect(x0, y0, x1 - x0, y1 - y0); s.globalCompositeOperation = "destination-in"; s.fillStyle = grad(s, x0, 0, x1, 0, [[0, "rgba(0,0,0,.55)"], [.12, "#000"], [.6, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,.05)"]]); s.fillRect(x0, y0, x1 - x0, y1 - y0); s.restore(); };
      box(-r * .84, -r * .52, -Hi + 14, -8, light ? .85 : .5); box(-r * .44, -r * .38, -Hi + 22, -Hi * .12, light ? .55 : .26);
      s.fillStyle = grad(s, 0, -Hi, 0, 0, [[0, rgba(W1, .0)], [.1, rgba(W1, light ? .7 : .34)], [.9, rgba(W1, light ? .5 : .22)], [1, rgba(W1, 0)]]); s.fillRect(r * .87, -Hi + 12, 2, Hi - 24);
      glass = gc; spec = sc; L.back = bc; L.sp = [w, h, R + PAD, Hi + PAD];
      // thick base, tinted by the first liquid
      feet = V.map(v => { const [c, x] = mk(w, 70, dpr), col = LIQ[v.a[0][1]], k = kEl(0), b2 = foot; x.translate(R + PAD, 30);
        const p = () => { x.beginPath(); x.moveTo(-R, -4); x.lineTo(-R, b2 - R * k * .5); x.ellipse(0, b2 - R * k * .5, R, R * k, 0, Math.PI, 0, true); x.lineTo(R, -4); x.ellipse(0, -1, r + 1, (r + 1) * k, 0, 0, Math.PI); x.closePath(); };
        p(); x.fillStyle = grad(x, -R, 0, R, 0, [[0, rgba(mix(col, E, .35), .75)], [.16, rgba(mix(col, W1, .75), .9)], [.34, rgba(mix(col, light ? W1 : deep, .35), .85)], [.7, rgba(mix(col, W1, .32), .95)], [.86, rgba(mix(col, W1, .8), .95)], [1, rgba(mix(col, E, .3), .8)]]); x.fill();
        x.lineWidth = 1.2; x.strokeStyle = rgba(W1, light ? .95 : .7); x.beginPath(); x.ellipse(0, -1, r, r * k, 0, .1 * Math.PI, .9 * Math.PI); x.stroke();
        x.strokeStyle = rgba(light ? mix(col, deep, .5) : W1, light ? .5 : .55); x.beginPath(); x.ellipse(0, b2 - R * k * .5, R - .5, R * k, 0, .04 * Math.PI, .96 * Math.PI); x.stroke();
        return c; });
      // light thrown on the slab through the liquid: two frames that cross-fade
      pools = V.map(v => [0, 1].map(q => { const pw = R * 4.2, phh = 40, [c, x] = mk(pw, phh, dpr), col = LIQ[v.a[0][1]]; x.globalAlpha = 1; x.drawImage(CAU, q * 40, q * 70, 150, 70, 0, 0, pw, phh); x.globalAlpha = .5; x.drawImage(CAU, 60 - q * 40, 20, 110, 60, 0, 0, pw, phh); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = rgba(col, light ? .30 : .24); x.fillRect(0, 0, pw, phh); x.globalCompositeOperation = "source-atop"; x.fillStyle = rgba(mix(col, W1, light ? .12 : .3), light ? .75 : .6); x.fillRect(0, 0, pw, phh); x.globalCompositeOperation = "destination-in"; x.save(); x.translate(pw * .5, phh * .5); x.scale(pw / phh, 1); x.fillStyle = rad(x, 0, 0, phh * .5, [[0, "#000"], [.45, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(-phh, -phh, phh * 2, phh * 2); x.restore(); return c; }));
      V.forEach((v, i) => { v.g = v.a.map(a => { const c = LIQ[a[1]], dk = deep; return light
        ? grad(cx, -r, 0, r, 0, [[0, rgba(mix(c, dk, .38), .97)], [.09, rgba(mix(c, dk, .12), .95)], [.3, rgba(mix(c, dk, .02), .92)], [.56, rgba(mix(c, W1, .06), .9)], [.79, rgba(mix(c, W1, .42), .92)], [.91, rgba(mix(c, dk, .05), .95)], [1, rgba(mix(c, dk, .42), .98)]])
        : grad(cx, -r, 0, r, 0, [[0, rgba(mix(c, dk, .62), .98)], [.1, rgba(mix(c, dk, .24), .97)], [.3, rgba(mix(c, dk, .02), .96)], [.56, rgba(mix(c, dk, .06), .96)], [.79, rgba(mix(c, W1, .36), .97)], [.9, rgba(mix(c, dk, .12), .97)], [1, rgba(mix(c, dk, .66), .98)]]); });
        v.top = v.a.map(a => { const c = LIQ[a[1]]; return grad(cx, -r, 0, r, 0, [[0, rgba(mix(c, W1, .12), .95)], [.3, rgba(mix(c, W1, .5), .95)], [.62, rgba(mix(c, W1, .26), .92)], [1, rgba(mix(c, light ? W1 : deep, .2), .95)]]); }); });
      L.lt = [L.ph ? 340 : Math.max(150, r * 4), r * 3]; { const [c, x] = mk(L.lt[1] / 5, L.lt[0] / 5, 1); x.imageSmoothingQuality = "high"; x.drawImage(CAU, 0, 0, L.lt[1] / 5, L.lt[0] / 5); x.globalCompositeOperation = "destination-in"; x.fillStyle = grad(x, 0, 0, 0, L.lt[0] / 5, [[0, "rgba(0,0,0,0)"], [.3, "#000"], [.7, "#000"], [1, "rgba(0,0,0,0)"]]); x.fillRect(0, 0, 999, 999); L.light = c; }
      rackSprite();
    }
    function rackSprite() {
      const k = L.rack, p = 10, { tone, metal: mt } = P, [c, x] = mk(k.w + p * 2, k.h + p * 2 + 16, dpr); x.translate(p, p);
      x.save(); x.shadowColor = light ? P.sh(.28) : "rgba(0,0,0,.6)"; x.shadowBlur = 14 * dpr; x.shadowOffsetY = 5 * dpr; x.fillStyle = rgba(tone(light ? .93 : .16)); x.beginPath(); x.roundRect(-4, -4, k.w + 8, k.h + 8, 10); x.fill(); x.restore();
      x.fillStyle = grad(x, 0, 0, k.w, k.h, light ? [[0, "#FFFFFF"], [.5, rgba(tone(.955))], [1, rgba(tone(.9))]] : [[0, rgba(tone(.26, .82))], [.5, rgba(tone(.185))], [1, rgba(tone(.135))]]); x.beginPath(); x.roundRect(-4, -4, k.w + 8, k.h + 8, 10); x.fill();
      x.lineWidth = 1.5; x.strokeStyle = grad(x, 0, 0, k.w, k.h, [[0, rgba(mt(.72, 1.2))], [.4, rgba(mt(.34))], [.7, rgba(mt(.62, 1.1))], [1, rgba(mt(.25))]]); x.stroke();
      const q = k.pit, rr = q * .34;
      for (let i = 0, pn = Math.max(D.projects | 0, D.pcd | 0); i < pn; i++) { const cxx = (i % k.cols + .5) * q, cy = (Math.floor(i / k.cols) + .5) * k.pv;
        x.beginPath(); x.arc(cxx, cy, rr, 0, TAU); x.fillStyle = grad(x, 0, cy - rr, 0, cy + rr, light ? [[0, rgba(tone(.74, .6))], [.5, rgba(tone(.84, .7))], [1, rgba(tone(.92, .8))]] : [[0, rgba(tone(.05))], [.6, rgba(tone(.095))], [1, rgba(tone(.21, .9))]]); x.fill(); x.lineWidth = .8; x.strokeStyle = light ? "rgba(255,255,255,.9)" : rgba(P.E, .2); x.beginPath(); x.arc(cxx, cy + .6, rr, .15 * Math.PI, .85 * Math.PI); x.stroke();
        if (i < D.pcd) { const R2 = q * .43; x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 3 * dpr; x.shadowOffsetY = 1.5 * dpr; x.fillStyle = rgba(mt(.42)); x.beginPath(); for (let a = 0; a <= 48; a++) { const an = a / 48 * TAU, w = R2 * (1 + .035 * Math.sin(an * 12)); x.lineTo(cxx + Math.cos(an) * w, cy + Math.sin(an) * w); } x.fill(); x.restore();
          x.fillStyle = rad(x, cxx - R2 * .35, cy - R2 * .4, R2 * 1.6, [[0, rgba(mt(.91, 1.8))], [.3, rgba(mt(.69, 1.3))], [.7, rgba(mt(.47))], [1, rgba(mt(.28))]]); x.beginPath(); x.arc(cxx, cy, R2 * .93, 0, TAU); x.fill(); x.lineWidth = .9; x.strokeStyle = rgba(mt(.21), .7); x.beginPath(); x.arc(cxx, cy, R2 * .66, 0, TAU); x.stroke();
          x.lineWidth = Math.max(1.2, q * .09); x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = rgba(mt(.2, 1.3)); x.beginPath(); x.moveTo(cxx - R2 * .3, cy + .02 * R2); x.lineTo(cxx - R2 * .06, cy + R2 * .26); x.lineTo(cxx + R2 * .34, cy - R2 * .24); x.stroke(); } }
      rack = c; c.setAttribute("aria-hidden", "true"); c.style.cssText = `left:${k.x - p}px;top:${k.y - p}px;width:${k.w + p * 2}px;height:${k.h + p * 2 + 16}px;opacity:${reduced || t0 < 0 ? 1 : 0}`; if (rk) rk.remove(); rk = c; fg.after(c);
    }

    /* ---------- still background: wall, slabs, pipes, shadows ---------- */
    function brass(x, X0, Y0, w, h, r, vert) { x.fillStyle = vert ? grad(x, X0, 0, X0 + w, 0, BR) : grad(x, 0, Y0, 0, Y0 + h, BR); x.beginPath(); x.roundRect(X0, Y0, w, h, r); x.fill(); }
    function pipe(x, pts, c0, c1, box, rO) {
      const d = () => { x.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? x.arcTo(...p) : x.lineTo(...p)) : x.moveTo(...p)); }; x.lineCap = "butt";
      const st = (w, s, dx = 0, dy = 0) => { x.save(); x.translate(dx, dy); d(); x.lineWidth = w; x.strokeStyle = s; x.stroke(); x.restore(); };
      st(rO * 2 + 1, rgba(P.E, .55)); st(rO * 2 - 1, rgba(P.tone(light ? .94 : .17))); const g = grad(x, ...box, [[0, rgba(mix(c0, light ? "#ffffff" : P.deep, light ? .1 : .16))], [.42, rgba(mix(c0, light ? "#ffffff" : P.deep, light ? .1 : .16))], [.58, rgba(mix(c1, light ? "#ffffff" : P.deep, light ? .1 : .16))], [1, rgba(mix(c1, light ? "#ffffff" : P.deep, light ? .1 : .16))]]);
      st(rO * 2 - 5, g); st(rO * .5, light ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.42)", L.ph ? -rO * .35 : 0, -rO * .38); st(rO * .4, rgba(P.tone(.09), .22), L.ph ? rO * .4 : 0, rO * .42);
    }
    function valve(x, X0, Y0, vert, rO, k = 1) { x.save(); x.translate(X0, Y0); if (vert) x.rotate(Math.PI / 2); x.scale(k, k);
      brass(x, -15, -rO - 3, 5, rO * 2 + 6, 1.5); brass(x, 10, -rO - 3, 5, rO * 2 + 6, 1.5); brass(x, -11, -rO - .5, 22, rO * 2 + 1, 2);
      if (!vert) brass(x, -2.5, -rO - 13, 5, 12, 1, 1); x.fillStyle = rad(x, -3, -3, 13, [[0, rgba(P.metal(.91, 1.8))], [.35, rgba(P.metal(.63, 1.25))], [.75, rgba(P.metal(.37))], [1, rgba(P.metal(.21))]]); x.beginPath(); x.arc(0, 0, rO + 2.5, 0, TAU); x.fill(); x.strokeStyle = rgba(P.metal(.14), .6); x.lineWidth = 1; x.beginPath(); x.arc(0, 0, rO - 1.5, 0, TAU); x.stroke();
      if (!vert) brass(x, -13, -rO - 17, 26, 5.5, 2.7); x.restore(); }
    function paintBg() {
      const { W, H } = L, x = bx, { tone, surf, page, sh, E } = P, white = "#FFFFFF"; x.clearRect(0, 0, W, H);
      if (L.ph) {
        x.fillStyle = grad(x, 0, 0, 0, H, light ? [[0, rgba(mix(surf, white, .7))], [1, rgba(mix(surf, tone(.93), .7))]] : [[0, rgba(mix(surf, tone(.2), .42))], [1, rgba(mix(surf, page, .45))]]); x.fillRect(0, 0, W, H);
        x.fillStyle = rgba(light ? tone(.925) : mix(page, "#000000", .16)); x.fillRect(0, L.sepY, W, H - L.sepY); x.fillStyle = light ? "rgba(255,255,255,1)" : "rgba(255,255,255,.12)"; x.fillRect(0, L.sepY, W, 1);
        for (let i = 0; i < 6; i++) { const cy = L.rows[i].cy, y = cy + L.R + 2; x.save(); x.translate(L.gut + L.Hi / 2, y); x.scale(L.Hi / 24, 1); x.fillStyle = rad(x, 0, 0, 12, [[0, light ? sh(.3) : "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]); x.fillRect(-14, -12, 28, 24); x.restore();
          let a0 = L.gut; V[i].a.forEach(a => { const w = a[0] * L.sc; if (w < .5) return; x.fillStyle = grad(x, 0, y - 3, 0, y + 5, [[0, rgba(LIQ[a[1]], light ? .34 : .26)], [1, rgba(LIQ[a[1]], 0)]]); x.fillRect(a0 + Math.min(3, w), y - 3, Math.max(0, w - 2), 8); a0 += w; }); }
        for (let i = 0; i < 4; i++) { const a = L.rows[i].cy, b = L.rows[i + 1].cy, xl = 13; pipe(x, [[L.gut - 2, a], [xl, a, xl, a + 14, 11], [xl, b - 12], [xl, b, xl + 12, b, 11], [L.gut - 2, b]], LIQ[V[i].a[0][1]], LIQ[V[i + 1].a[0][1]], [0, a, 0, b], 5.5); valve(x, xl, (a + b) / 2, 1, 5, .8); for (const yy of [a, b]) brass(x, L.gut - 7, yy - 8, 5, 16, 1.5); }
        return;
      }
      const { base, R, vx } = L, yB = base - 18, yF = base + 26, [s0, s1, s2] = L.slabs;
      const wall = light ? [[0, rgba(mix(surf, white, .7))], [.55, rgba(mix(surf, tone(.965), .7))], [1, rgba(mix(surf, tone(.915), .8))]] : [[0, rgba(surf)], [.5, rgba(mix(surf, tone(.21), .5))], [1, rgba(mix(surf, page, .45))]];
      x.fillStyle = grad(x, 0, 0, 0, yB, wall); x.fillRect(0, 0, W, H);
      const glow = (gx, gy, r, c, a) => { x.fillStyle = rad(x, gx, gy, r, [[0, rgba(c, a)], [.5, rgba(c, a * .38)], [1, rgba(c, 0)]]); x.fillRect(gx - r, gy - r, r * 2, r * 2); };
      glow(W * .36, base - 150, W * .42, light ? white : tone(.46), light ? .9 : .26);
      // tall window light falling across the wall, from the same side as the highlights on the glass
      x.save(); x.beginPath(); x.rect(0, 52, s0[1], yB - 52); x.clip(); for (let q = 0; q < 18; q++) { const o = (q % 6) * W * .006, a = W * (.05 + (q / 6 | 0) * .235) + o, w = W * .135 - o * 2, sk = -W * .07; x.fillStyle = grad(x, 0, 52, 0, yB, light ? [[0, "rgba(255,255,255,0)"], [.35, "rgba(255,255,255,.26)"], [1, "rgba(255,255,255,.03)"]] : [[0, rgba(tone(.62), 0)], [.4, rgba(tone(.62), .015)], [1, rgba(tone(.62), .002)]]); x.beginPath(); x.moveTo(a - sk, 52); x.lineTo(a + w - sk, 52); x.lineTo(a + w + sk, yB); x.lineTo(a + sk, yB); x.fill(); } x.restore();
      // each glass: a soft shadow on the wall and its own colour thrown back at it
      V.forEach((v, i) => { const X0 = vx[i] + R * .5, top = L.top + 4; x.globalAlpha = 1 / 10; x.fillStyle = grad(x, X0 - R * 1.5, 0, X0 + R * 1.7, 0, [[0, sh(0)], [.35, sh(light ? .075 : .2)], [.62, sh(light ? .065 : .18)], [1, sh(0)]]); for (let q = 0; q < 10; q++) x.fillRect(X0 - R * 1.5, top + q * q * 1.6, R * 3.2, yB - top - q * q * 1.6); x.globalAlpha = 1;
        let y = base; v.a.forEach(a => { const h = a[0] * L.sc; if (h > .5) glow(vx[i] + R * .5, y - h / 2, Math.max(R * 1.9, h * .8), LIQ[a[1]], light ? .13 : .14); y -= h; }); });
      // the wall steps back behind the earlier-years glass
      { const xx = s0[1] + (s1[0] - s0[1]) / 2; x.fillStyle = grad(x, xx, 0, xx + 60, 0, light ? [[0, sh(.17)], [.25, sh(.09)], [1, sh(.05)]] : [[0, "rgba(0,0,0,.42)"], [.3, "rgba(0,0,0,.26)"], [1, "rgba(0,0,0,.19)"]]); x.beginPath(); x.roundRect(xx, 50, W - xx + 30, yB - 49, [16, 0, 0, 0]); x.fill(); x.lineWidth = 1; x.strokeStyle = light ? white : rgba(E, .24); x.beginPath(); x.moveTo(xx - .5, yB); x.lineTo(xx - .5, 66); x.arcTo(xx - .5, 49.5, xx + 16, 49.5, 16); x.lineTo(W, 49.5); x.stroke(); }
      // lines keep clear of the words
      const run = (x0, x1, y, draw) => { let a = x0; holes.filter(h => y > h[1] - 3 && y < h[3] + 3 && h[2] > x0 && h[0] < x1).sort((p, q) => p[0] - q[0]).forEach(h => { if (h[0] - 6 > a) draw(a, h[0] - 6); a = Math.max(a, h[2] + 6); }); if (x1 > a) draw(a, x1); };
      for (let m = MAJ; m * L.sc < L.Hi - 8; m += MAJ) { const y = Math.round(base - m * L.sc); x.fillStyle = rgba(P.ink, light ? .11 : .09); run(L.gut - 8, s0[1], y, (a, b) => x.fillRect(a, y, b - a, 1)); }
      // slabs
      x.fillStyle = grad(x, 0, yB, 0, H, light ? [[0, rgba(tone(.9, .8))], [1, rgba(tone(.79, .5))]] : [[0, rgba(mix(surf, page, .45))], [.35, rgba(mix(page, "#000000", .35))], [1, rgba(mix(page, "#000000", .5))]]); x.fillRect(0, yB, W, H - yB);
      for (const [a, b] of L.slabs) { const w = b - a, sk = 5;
        x.save(); x.beginPath(); x.moveTo(a + sk, yB); x.lineTo(b - sk, yB); x.lineTo(b, yF); x.lineTo(a, yF); x.closePath(); x.clip();
        x.fillStyle = grad(x, 0, yB, 0, yF, light ? [[0, rgba(tone(.925))], [.6, rgba(tone(.975))], [1, white]] : [[0, rgba(tone(.165, .9))], [.6, rgba(tone(.235, .85))], [1, rgba(tone(.29, .82))]]); x.fillRect(a, yB, w, yF - yB);
        // reflections and contact shadows
        V.forEach((v, i) => { const X0 = vx[i]; if (X0 < a || X0 > b) return; const c = LIQ[v.a[0][1]], fy = base + 9;
          x.save(); x.translate(X0 + R * .08, fy + 6); x.scale(R * 1.12 / 20, .95); x.fillStyle = rad(x, 0, 0, 20, [[0, rgba(c, light ? .5 : .8)], [.6, rgba(c, light ? .28 : .42)], [1, rgba(c, 0)]]); x.fillRect(-20, -20, 40, 40); x.restore();
          x.save(); x.translate(X0 + R * .12, base + 5); x.scale(R * 1.45 / 20, .62); x.fillStyle = rad(x, 0, 0, 20, [[0, light ? sh(.55) : "rgba(0,0,0,.85)"], [.6, light ? sh(.22) : "rgba(0,0,0,.45)"], [1, sh(0)]]); x.fillRect(-22, -22, 44, 44); x.restore(); });
        x.restore();
        x.fillStyle = grad(x, 0, yF, 0, H, light ? [[0, rgba(tone(.965))], [.12, rgba(tone(.945))], [1, rgba(tone(.9))]] : [[0, rgba(tone(.2, .85))], [.12, rgba(tone(.165, .9))], [1, rgba(tone(.115))]]); x.fillRect(a, yF, w, H - yF);
        x.fillStyle = light ? white : rgba(E, .42); x.fillRect(a, yF - .5, w, 1.4); const mt = P.metal; x.fillStyle = grad(x, a, 0, b, 0, [[0, rgba(mt(.62), .3)], [.3, rgba(mt(.63, 1.2), .95)], [.7, rgba(mt(.42), .9)], [1, rgba(mt(.62), .3)]]); x.fillRect(a, H - 7, w, 1.5); }
      // level guides between the glasses: what has moved on stands exactly as high in the next glass
      [dfIn, apIn, relIn, paidIn].forEach((m, i) => { if (m * L.sc < 4) return; const y = base - m * L.sc, a = vx[i] + R + (i === 2 ? lerp(18, 25, L.s) : 3), b = vx[i + 1] - R - 3; x.save(); x.setLineDash([2, 4]); x.lineWidth = 1.4; x.strokeStyle = grad(x, a, 0, b, 0, [[0, rgba(light ? mix(LIQ[V[i].a[0][1]], P.deep, .25) : LIQ[V[i].a[0][1]], .85)], [1, rgba(light ? mix(LIQ[V[i + 1].a[0][1]], P.deep, .25) : LIQ[V[i + 1].a[0][1]], .85)]]); run(a, b, y, (p, q) => { x.beginPath(); x.moveTo(p, y); x.lineTo(q, y); x.stroke(); }); x.restore(); });
      // pipes and valves
      const py = base - 17;
      for (let i = 0; i < 4; i++) { const x0 = vx[i] + R - 1, x1 = vx[i + 1] - R + 1, mx = L.mid[i]; x.save(); x.translate((x0 + x1) / 2, base + 12); x.scale((x1 - x0) / 40, .3); x.fillStyle = rad(x, 0, 0, 20, [[0, light ? sh(.4) : "rgba(0,0,0,.6)"], [1, sh(0)]]); x.fillRect(-20, -20, 40, 40); x.restore();
        pipe(x, [[x0, py], [x1, py]], LIQ[V[i].a[0][1]], LIQ[V[i + 1].a[0][1]], [x0, 0, x1, 0], 7.5); brass(x, x0, py - 11, 6, 22, 2); brass(x, x1 - 6, py - 11, 6, 22, 2); valve(x, mx, py, 0, 7.5); }
      // rack feet
      const k = L.rack; x.save(); x.translate(k.x + k.w / 2, base + 5); x.scale(k.w * .62 / 20, .45); x.fillStyle = rad(x, 0, 0, 20, [[0, light ? sh(.5) : "rgba(0,0,0,.8)"], [1, sh(0)]]); x.fillRect(-20, -20, 40, 40); x.restore(); for (const f of [.16, .84]) brass(x, k.x + k.w * f - 5, base - 6, 10, 13, 2, 1);
      const lc = light ? white : tone(.62); lamp.style.background = `radial-gradient(closest-side,${rgba(lc, light ? .75 : .2)},${rgba(lc, light ? .3 : .07)} 45%,transparent)`;
    }

    /* ---------- live layer ---------- */
    const disp = (s, u) => { const p = (u + 1) / 2 * (N - 1), i = Math.min(N - 2, p | 0), f = p - i; return s.h[i] * (1 - f) + s.h[i + 1] * f + (reduced ? 0 : s.amp * (1.15 * Math.sin(1.7 * u + clock * 1.05 + s.ph) + .35 * Math.sin(4.2 * u - clock * 1.5 + s.ph * 2))); };
    const Q = 18, cosT = [], sinT = []; for (let i = 0; i <= Q; i++) { cosT.push(Math.cos(Math.PI * (1 - i / Q))); sinT.push(Math.sin(Math.PI * i / Q)); }
    function edge(c, s, y, r, k, q, front, rev, first) { for (let j = 0; j <= Q; j++) { const i = rev ? Q - j : j, u = cosT[i], yy = y + (front ? 1 : -1) * r * k * sinT[i] + q * disp(s, u) * (front ? 1 : .92) - u * r * Math.tan(s.th); (j || !first) ? c.lineTo(u * r, yy) : c.moveTo(u * r, yy); } }
    // glass that stands still is baked into two still layers (behind and in front of the liquid); only the liquid is redrawn
    function shell(i, front, c) { const { R, Hi } = L, [sw, sh, ox, oy] = L.sp, v = V[i]; c.globalAlpha = S[i].gl; if (!front) return c.drawImage(L.back, -ox, -oy, sw, sh);
      c.drawImage(feet[i], -ox, -30, sw, 70); c.drawImage(glass, -ox, -oy, sw, sh); if (L.ph) c.drawImage(spec, -ox, -oy, sw, sh);
      if (v.lid) { const y = -Hi; if (L.ph) brass(c, -R - 1.5, y - 7, 2 * R + 3, 12, 3, 1); else { brass(c, -9, y - 11, 18, 8, 3, 1); brass(c, -R - 3, y - 5, 2 * R + 6, 18, 4, 1); c.fillStyle = rgba(P.metal(.93, 1.8), .65); c.fillRect(-R, y - 4.5, 2 * R, 1); c.fillStyle = rgba(P.metal(.11), .4); c.fillRect(-R - 3, y + 8, 2 * R + 6, 1); } } }
    function bake(i, liveNow) { const { R, Hi } = L; [[kx, 0], [fx, 1]].forEach(([c, f]) => { c.save(); place(c, i); c.clearRect(-R - 7, -Hi - 24, 2 * R + 14, Hi + 54); if (!liveNow) shell(i, f, c); c.restore(); }); S[i].live = liveNow; }
    function drawVessel(i) {
      const c = cx, v = V[i], s = S[i], { R, t, Hi, sc } = L, r = R - t, [sw, sh, ox, oy] = L.sp, total = s.total, f = s.fill, tt = clock;
      c.save(); place(c, i); if (!L.ph && s.pool !== undefined) { c.save(); if (i > 3) { c.beginPath(); c.rect(-R * 2, -9, R * 2 + L.slabs[i - 4][1] - L.vx[i] - 2, 60); c.clip(); } if (!light) c.globalCompositeOperation = "lighter"; const p = pools[i], a = (light ? .72 : 1) * f * lerp(.4, 1, Math.max(...dims[i])), w = R * 4.2, m = .5 + .5 * Math.sin(tt * .55 + i); c.globalAlpha = a * (1 - m * .8); c.drawImage(p[0], -R * 1.15 + Math.sin(tt * .3 + i) * 3, -9, w, 38); c.globalAlpha = a * (.2 + m * .8); c.drawImage(p[1], -R * 1.15 - Math.sin(tt * .37 + i) * 3, -9, w, 38); c.restore(); }
      const mv = s.gl < 1 || Math.abs(s.th) > .0006 || Math.abs(s.thv) > .003 ? 1 : 0; if (mv !== s.live) bake(i, mv);
      if (s.th) { const p = v.lid ? R * Math.sign(s.th) : 0; c.translate(p, 0); c.rotate(s.th); c.translate(-p, 0); }
      if (s.live) shell(i, 0, c);
      // liquids, bottom up
      let y0 = 0; const D0 = dims[i];
      if (f > .002) {
        v.a.forEach((a, j) => { if (a[0] * sc < .05) return; const h = a[0] * sc * f, y1 = y0 - h, k0 = kEl(-y0), k1 = kEl(-y1), topq = j === v.last ? 1 : .32, botq = j ? .32 : 0;
          c.globalAlpha = lerp(.2, 1, D0[j]); c.beginPath();
          if (j) edge(c, s, y0, r, k0, botq, 1, 0, 1); else { c.moveTo(-r, y0); c.ellipse(0, y0, r, r * k0, 0, Math.PI, 0, true); }
          edge(c, s, y1, r, k1, topq, 1, 1, 0); c.closePath(); c.fillStyle = v.g[j]; c.fill();
          // depth: light gathers under the surface and at the foot
          c.save(); c.clip(); const g = c.createLinearGradient(0, y1, 0, y0 + r * k0); const a1 = light ? .30 : .20; g.addColorStop(0, `rgba(255,255,255,${a1})`); g.addColorStop(Math.min(.5, 20 / (h + 8)), "rgba(255,255,255,0)"); g.addColorStop(.62, light ? rgba(P.deep, 0) : rgba(P.deep, .1)); g.addColorStop(1, light ? rgba(P.deep, .13) : rgba(P.deep, .3)); c.fillStyle = g; c.fillRect(-r, y1 - r, 2 * r, h + r * 2);
          if (!reduced || 1) { c.globalCompositeOperation = "lighter"; const T = L.lt[0], q = clock * 4 + i * 37 + j * 60; c.globalAlpha *= light ? .26 : .36; for (let z = T * .7, yy = Math.floor((y1 - r - T * .3) / z) * z - (q % z); yy < y0 + r; yy += z) c.drawImage(L.light, -r * 1.5 + r * .4 * Math.sin(clock * .23 + i * 2), yy, L.lt[1], T); }
          c.globalCompositeOperation = "source-over"; for (let b = 0; b < s.bub[j].length; b++) { const B = s.bub[j][b], p = (B[1] + clock * B[2] / h) % 1, fade = Math.min(1, p * 5, (1 - p) * 6), bx0 = B[0] * r + Math.sin(clock * B[3] + b) * 1.6; c.globalAlpha = .55 * fade * f * lerp(.2, 1, D0[j]); c.fillStyle = "#fff"; c.beginPath(); c.arc(bx0, y0 + (y1 - y0) * p, B[4], 0, TAU); c.fill(); }
          c.restore();
          // surface
          c.beginPath(); edge(c, s, y1, r, k1, topq, 0, 0, 1); edge(c, s, y1, r, k1, topq, 1, 1, 0); c.closePath(); c.fillStyle = v.top[j]; c.globalAlpha = lerp(.2, 1, D0[j]) * (j === v.last ? 1 : .85); c.fill();
          if (j === v.last && !L.ph) { c.save(); c.clip(); c.globalAlpha *= light ? .8 : .6; const gx = -r * .3 + specX * 2 + Math.sin(clock * .6 + i) * r * .06; c.translate(gx, y1 - r * k1 * .1 - disp(s, 0) * -1); c.scale(1, k1 * 1.3); c.fillStyle = s.glint || (s.glint = rad(c, 0, 0, r * .62, [[0, "rgba(255,255,255,.95)"], [.4, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]])); c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
          c.lineWidth = j === v.last ? 1.3 : 1.1; c.strokeStyle = `rgba(255,255,255,${j === v.last ? .85 : .6})`; c.beginPath(); edge(c, s, y1, r - .6, k1, topq, 1, 0, 1); c.stroke();
          if (D0[j] > .5 && s.hot[j] > .01) { c.globalCompositeOperation = "lighter"; c.globalAlpha = s.hot[j] * (light ? .16 : .15); c.fillStyle = "#fff"; c.fillRect(-r, y1 + r * k1, 2 * r, Math.max(0, h - r * k1 + r * k0 * .5)); c.globalCompositeOperation = "source-over"; }
          y0 = y1; });
      }
      if (!L.ph) { c.globalAlpha = s.gl; c.drawImage(spec, -ox + specX, -oy, sw, sh); } if (s.live) shell(i, 1, c);
      c.restore();
      if (v.gauge && !L.ph) gauge(i);
      if (v.gauge && L.ph) gaugePh(i);
    }
    function gauge(i) { // sight glass: budgeted / non-budgeted, same scale as the tank
      const c = cx, s = S[i], X0 = L.vx[i] + L.R + lerp(9, 13, L.s), w = lerp(9, 12, L.s), b = L.base, sc = L.sc * s.fill, hB = D.budgeted * sc, hN = D.nonBudgeted * sc, top = b - n0(D.approved) * L.sc - 26, hv = s.split; c.save(); c.globalAlpha = s.gl;
      brass(c, L.vx[i] + L.R - 1, top + 8, X0 - L.vx[i] - L.R + w / 2, 4, 1); brass(c, L.vx[i] + L.R - 1, b - 40, X0 - L.vx[i] - L.R + w / 2, 4, 1);
      c.fillStyle = rgba(P.tone(light ? .925 : .17), .95); c.beginPath(); c.roundRect(X0 - w / 2 - 1.5, top, w + 3, b - top + 2, w / 2); c.fill(); c.save(); c.beginPath(); c.roundRect(X0 - w / 2, top + 1, w, b - top, w / 2 - 1); c.clip();
      const G = q => grad(c, X0 - w / 2, 0, X0 + w / 2, 0, [[0, rgba(mix(q, P.deep, .4))], [.35, rgba(mix(q, "#ffffff", .35))], [.7, rgba(q)], [1, rgba(mix(q, P.deep, .4))]]); c.globalAlpha = s.gl * lerp(.25, 1, hv[0]); c.fillStyle = G(LIQ.teal); c.fillRect(X0 - w, b - hB, w * 2, hB + 4); c.globalAlpha = s.gl * lerp(.25, 1, hv[1]); c.fillStyle = G(LIQ.gold); c.fillRect(X0 - w, b - hB - hN, w * 2, hN); c.globalAlpha = s.gl; c.fillStyle = rgba(P.deep, .75); c.fillRect(X0 - w, b - hB, w * 2, .8); c.restore();
      c.lineWidth = 1; c.strokeStyle = rgba(P.E, .6); c.beginPath(); c.roundRect(X0 - w / 2 - 1.5, top, w + 3, b - top + 2, w / 2); c.stroke(); c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(X0 - w * .26, top + 6, 1.2, b - top - 12); c.restore(); }
    function gaugePh(i) { const c = cx, s = S[i], x = L.gut, y = L.rows[i].cy + L.R + 2.5, sc = L.sc * s.fill, a = D.budgeted * sc, b = D.nonBudgeted * sc; c.save(); c.globalAlpha = s.gl * lerp(.25, 1, s.split[0]); c.fillStyle = grad(c, 0, y, 0, y + 6, [[0, rgba(mix(LIQ.teal, "#ffffff", .4))], [1, rgba(mix(LIQ.teal, P.deep, .25))]]); c.beginPath(); c.roundRect(x, y, a, 6, [3, 0, 0, 3]); c.fill(); c.globalAlpha = s.gl * lerp(.25, 1, s.split[1]); c.fillStyle = rgba(mix(LIQ.gold, light ? P.deep : "#ffffff", .18)); c.fillRect(x + a + .8, y, Math.max(1.5, b), 6); c.restore(); }

    function step(dt) {
      S.forEach((s, i) => { const h = s.h, v = s.v, c2 = 1500, lim = s.lim; s.thv += (-46 * s.th - 2.6 * s.thv) * dt; s.th += s.thv * dt; let m = 0;
        for (let k = 0; k < N; k++) { const l = h[k ? k - 1 : 0], r = h[k < N - 1 ? k + 1 : N - 1], u = k / (N - 1) * 2 - 1; v[k] += (c2 * (l + r - 2 * h[k]) - 1.3 * v[k] + 26 * (v[k ? k - 1 : 0] + v[k < N - 1 ? k + 1 : N - 1] - 2 * v[k]) + s.thv * u * 520 * s.k) * dt; }
        for (let k = 0; k < N; k++) { h[k] = clamp(h[k] + v[k] * dt, -lim, lim); m += h[k]; } m /= N; let e = Math.abs(s.th) * 900 + Math.abs(s.thv) * 90; for (let k = 0; k < N; k++) { h[k] -= m; e += Math.abs(v[k]) * .05 + Math.abs(h[k]); } s.act = e > 5 || s.fill < 1 || s.gl < 1; });
    }
    function ease(dt) { const q = 1 - Math.exp(-dt * 9), F = focus && I[focus];
      dims.forEach((d, i) => d.forEach((_, j) => { const on = !F || F[5].some(([a, b]) => a === i && (b < 0 || b === j)); d[j] += ((on ? 1 : .22) - d[j]) * q; if (S[i]) { const hot = F && on ? 1 : 0; S[i].hot[j] += (hot - S[i].hot[j]) * q; } }));
      const g = S[2]; [1, 2].forEach((n, k) => { const on = !F || focus === "approved" || (F[6] || 0) === n; g.split[k] += ((on ? 1 : .1) - g.split[k]) * q; }); }
    const eo = t => 1 - Math.pow(1 - t, 3);
    // one cell per glass: a glass in motion is redrawn every frame, a calm one every second frame
    const cellOf = i => L.ph ? [0, L.rows[i].cy - L.R - 12, L.W, L.R * 2 + 24] : [cellX(i - 1), 0, cellX(i) - cellX(i - 1), L.bandH];
    const cellX = i => i < 0 ? 0 : i > 4 ? L.vx[5] + L.R * 3.05 : Math.min(L.vx[i] + L.R * 3.05, L.vx[i + 1] - L.R * 1.3);
    function draw(all) { tickN ^= 1; for (let i = 0; i < 6; i++) { if (!all && (i & 1) !== tickN && !S[i].act) continue; const [x, y, w, h] = cellOf(i); cx.clearRect(x, y + (L.ph ? 0 : L.bandY), w, h); drawVessel(i); } const o = (lerp(.3, 1, dims[6][0]) * rackA).toFixed(2); if (rk.style.opacity !== o) rk.style.opacity = o; }
    let tickN = 0;
    let rackA = 1, busy = 0;
    function frame(now) { raf = 0; if (!alive || !vis || document.hidden) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt; acc += dt; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; } ease(dt); specX += (px * 5 - specX) * Math.min(1, dt * 5); if (Math.abs(lampT[0] - lampX) + Math.abs(lampT[1] - lampY) > .5) { const q = Math.min(1, dt * 7); lampX += (lampT[0] - lampX) * q; lampY += (lampT[1] - lampY) * q; lamp.style.transform = `translate3d(${lampX.toFixed(1)}px,${lampY.toFixed(1)}px,0)`; }
      if (t0 >= 0) { const e = clock - t0; let done = 1; S.forEach((s, i) => { const d = i === 5 ? .25 : i * .15, q = clamp((e - .12 - d) / 1.05, 0, 1), p = s.fill; s.gl = clamp((e - i * .05) / .35, 0, 1); s.fill = eo(q); if (q > 0 && q < .6) { const u0 = Math.sin(e * 6 + i); for (let n = 0; n < N; n++) s.v[n] += Math.exp(-Math.pow((n / (N - 1) * 2 - 1 - u0) * 2.2, 2)) * Math.sin(e * 9 + i * 2) * 9 * s.k; } if (q < 1) done = 0; }); rackA = clamp((e - .5) / .5, 0, 1); if (done) t0 = -1; }
      draw(); raf = requestAnimationFrame(frame); }
    const wake = () => { if (alive && !raf && !reduced && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    function still() { for (let i = 0; i < 40; i++) ease(.1); draw(1); }

    /* ---------- labels ---------- */
    const T = c => c === "ink" ? "var(--ink)" : `var(--${c}T)`;
    const textW = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().width; };
    function button(k, cls, html, st, dl) { const b = document.createElement("button"); b.className = `b ${cls}${reduced || t0 < 0 ? "" : " in"}`; b.dataset.k = k; b.style.cssText = st + (reduced ? "" : `;animation-delay:${dl}s`); b.innerHTML = html; b.type = "button"; b.setAttribute("aria-label", `${I[k][1]}: ${I[k][4]} Opens the ${k === "paid" ? "payments" : "list"}.`); b.addEventListener("animationend", () => b.classList.remove("in")); el.appendChild(b); return b; }
    function build() {
      const af = document.activeElement, keep = af && el.contains(af) ? af.dataset.k : null; pal(); el.innerHTML = ""; el.className = X; const Ls = layout(); L = Ls; if (L.ph) el.classList.add("ph"); else if (L.g[0] < 108) el.classList.add("nr"); el.style.height = L.H + "px";
      if (!L.ph) L.mid = [0, 1, 2, 3].map(i => i === 2 ? (L.vx[2] + L.R + 24 + L.vx[3] - L.R) / 2 + 2 : (L.vx[i] + L.vx[i + 1]) / 2);
      L.bandY = L.ph ? 0 : L.top - 32; L.bandH = L.ph ? L.H : L.base + 34 - L.bandY; const bw = L.ph ? L.W : Math.min(L.W, Math.ceil(L.vx[5] + L.R * 3.05)), band = () => { const q = mk(bw, L.bandH, dpr); q[0].style.cssText = `top:${L.bandY}px;width:${bw}px;height:${L.bandH}px`; q[1].translate(0, -L.bandY); return q; };
      [bg, bx] = mk(L.W, L.H, dpr);[cv, cx] = band(); [bk, kx] = band();[fg, fx] = band(); [bg, bk, cv, fg].forEach(c => { c.setAttribute("aria-hidden", "true"); el.append(c); });
      lamp = document.createElement("div"); lamp.className = X + "-lamp"; if (!reduced) bg.after(lamp);
      const old = S; S = V.map((v, i) => { const total = v.a.reduce((s, a) => s + a[0], 0), lim = clamp(total * L.sc * .32, total ? 2 : 0, L.ph ? 6 : 13); return old[i] ? { ...old[i], lim } : { h: new Float32Array(N), v: new Float32Array(N), th: 0, thv: 0, total, fill: reduced ? 1 : 0, gl: reduced ? 1 : 0, ph: i * 1.7, amp: 1, lim, k: 1, hot: v.a.map(() => 0), bub: v.a.map((a, j) => Array.from({ length: a[0] * L.sc < 12 ? 0 : L.ph ? 2 : clamp(Math.round(a[0] * L.sc / 30), 2, 9) }, (_, b) => [((b * .618 + i * .31 + j * .47) % 1 - .5) * 1.5, (b * .377 + i * .21) % 1, 7 + (b * 5 + i * 3) % 7, .5 + b * .13, .7 + ((b * 7 + i) % 5) * .22])), split: [1, 1], pool: 0 }; }); S.forEach(s => { s.amp = Math.min(L.ph ? .7 : 1.05, s.total * L.sc * .12); s.k = L.ph ? .5 : L.R / 55; s.live = 1; s.glint = 0; });
      dims = dims.length ? dims : [...V.map(v => v.a.map(() => 1)), [1]]; holes = [];
      sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); el.appendChild(sv); if (!reduced && t0 >= 0) sv.setAttribute("class", "lead");
      bar = document.createElement("div"); bar.className = X + "-bar"; bar.innerHTML = `<h2>${L.ph ? "This year's budget, in five glasses" : "FY 2026-27 budget, in five glasses"}</h2><div class="${X}-cap" aria-live="polite"></div>`; el.appendChild(bar); cap = bar.querySelector("." + X + "-cap");
      go = document.createElement("button"); go.type = "button"; go.className = X + "-go"; go.style.color = P.onGold; go.hidden = true; go.onclick = () => openList(focus); if (!L.ph) bar.appendChild(go);
      card = document.createElement("div"); card.className = X + "-card"; card.hidden = true; el.appendChild(card);
      const lead = (k, d, cx0, cy0, c) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.dataset.k = k; g.innerHTML = `<path d="${d}" style="stroke:${T(c)}" stroke-opacity=".85"/>` + (cx0 === null ? "" : `<circle cx="${cx0}" cy="${cy0}" r="2.6" style="fill:${T(c)};stroke:var(--surface);stroke-width:1"/>`); sv.appendChild(g); };
      const html = k => `<span class="n">${I[k][1]}</span><span class="f" style="color:${T(I[k][0])}">${I[k][2]}</span><span class="s">${I[k][3]}</span>`, hs = ["su", "df", "approved", "released", "paid", "carry"];
      const small = (k, words) => `<span class="f" style="color:${T(I[k][0])}">${I[k][2]}</span><span class="n">${words}</span>`;
      if (!L.ph) {
        const fs = lerp(25, 34, L.s), LG = lerp(5, 11, L.s), bot = L.base - 47, topY = L.top + 8;
        hs.concat("pcd").forEach((k, i) => { const x = i < 6 ? L.vx[i] - L.R : L.rack.x - 4, room = (i < 4 ? L.vx[i + 1] - L.R : i === 4 ? L.slabs[1][0] - 6 : i === 5 ? L.slabs[2][0] : L.W) - x - 6, b = button(k, "h", html(k), `left:${x}px;top:${L.hy}px`, .1 + i * .09), f = b.querySelector(".f"); f.style.fontSize = fs + "px"; const w = b.offsetWidth ? textW(f) : 0; if (w > room) f.style.fontSize = Math.max(17, Math.floor(fs * room / w)) + "px"; const sb = b.querySelector(".s"); if (k === "carry" && textW(sb) > room) sb.textContent = `${num(D.carryN)} earlier projects`; if (k === "paid") { const over = x + textW(b.querySelector(".n")) - (L.slabs[0][1] + L.slabs[1][0]) / 2 + 8; if (over > 0) b.style.left = x - over + "px"; } });
        // side labels: each one stands beside the middle of its layer; when space is short they move apart, never over a level guide or a valve
        const gapL = i => L.vx[i] + L.R + LG + 4, gapR = i => L.vx[i] - L.R - LG - 4;
        const gx = L.vx[2] + L.R + lerp(9, 13, L.s) + lerp(4, 6, L.s), lx = gx + lerp(8, 13, L.s) + 4;
        const fit = (b, alts, w) => { const n = b.querySelector(".n"); for (const a of alts) { n.innerHTML = a; if (textW(n) <= w) return; } };
        const col = (list, lines) => { list = list.filter(Boolean).map(q => { const b = button(q.k, "l", small(q.k, ""), "top:0;" + (q.right ? `right:${L.W - q.x}px;text-align:right` : `left:${q.x}px`), 1.1); fit(b, q.alts, q.w); return { ...q, b, h: b.offsetHeight }; });
          let from = topY; list.forEach((q, n) => { const after = list.slice(n + 1).reduce((t, z) => t + z.h + 9, 0), max = bot - after - q.h, want = clamp(q.yc - q.h / 2, from, Math.max(from, max)), free = y => lines.every(l => y > l + 4 || y + q.h < l - 3); let y = want; for (let d = 0; d < 90; d += 2) { if (want + d <= max && free(want + d)) { y = want + d; break; } if (want - d >= from && free(want - d)) { y = want - d; break; } }
            q.b.style.top = y + "px"; from = y + q.h + 9; const w = textW(q.b.querySelector(".n")); holes.push(q.right ? [q.x - Math.max(w, 44), y, q.x, y + q.h] : [q.x, y, q.x + Math.max(w, 44), y + q.h]); const e = q.right ? 1 : -1; if (q.span) { const [a, b] = q.span, bx0 = q.x - LG - 1, m = clamp(y + 9.5, a + 1, b - 1); lead(q.k, `M${bx0 - 3} ${a + .5}H${bx0}V${b - .5}H${bx0 - 3}M${bx0} ${m}L${q.x - 3} ${y + 9.5}`, null, 0, I[q.k][0]); } else lead(q.k, `M${q.px} ${q.yc}L${q.x + e * 9} ${y + 9.5}L${q.x + e * 3} ${y + 9.5}`, q.px, q.yc, I[q.k][0]); }); };
        const lay = (i, j) => ({ px: L.vx[i] + L.R - L.t - 5, yc: L.base - mid(i, j) * L.sc, x: gapL(i), w: (i < 4 ? L.vx[i + 1] - L.R : L.W) - gapL(i) - 3 }), lvl = m => L.base - m * L.sc;
        col([V[0].a[1][0] >= .05 && { k: "suCut", ...lay(0, 1), alts: ["Not recommended<br>by DF", "Not<br>recommended<br>by DF"] }], [lvl(dfIn)]);
        const r1 = pc(D.remaining, D.df, 1) + " of DF"; col([{ k: "remaining", ...lay(1, 1), alts: [`Remaining CAPEX,<br>awaiting approval,<br>${r1}`, `Remaining CAPEX<br>not approved,<br>${r1}`, `Remaining<br>CAPEX, not<br>approved,<br>${r1}`] }, V[2].a[1][0] >= .05 && { k: "approvedNotReleased", px: L.vx[2] - L.R + L.t + 5, yc: L.base - mid(2, 1) * L.sc, x: gapR(2), w: gapR(2) - L.vx[1] - L.R - 7, right: 1, alts: ["not yet released", "not yet<br>released"] }], [lvl(apIn)]);
        { const w = L.vx[3] - L.R - lx - 4; col([{ k: "nonBudgeted", px: gx - 3, yc: lvl(n0(D.budgeted) + n0(D.nonBudgeted) / 2), x: lx, w, alts: [`Non-budgeted,<br>${pl(D.nonBudgetedN)}`] }, { k: "budgeted", px: gx - 3, yc: lvl(n0(D.budgeted) * .6), x: lx, w, alts: [`Budgeted,<br>${pl(D.budgetedN)}`] }], [lvl(relIn)]); }
        const p3 = pc(D.unpaid, D.released); col([hasEarly && { k: "releasedEarly", ...lay(3, earlyOpen > 0 ? 2 : 1), alts: [`before approval,<br>${pl(D.releasedEarlyN)}`, `pre-approval,<br>${pl(D.releasedEarlyN)}`] }, { k: "unpaid", ...lay(3, 1), span: rel - paidIn >= .05 && (rel - paidIn) * L.sc > 5 ? [lvl(rel), lvl(paidIn)] : null, alts: [`Released, not yet<br>paid, ${p3} of released`, `Released, not yet<br>paid (${p3})`, `Released,<br>not yet paid<br>(${p3})`] }], [lvl(paidIn)]);
        PL.forEach(([k, a, b], i) => { const p = document.createElement("div"); p.className = "p" + (reduced || t0 < 0 ? "" : " in"); p.dataset.k = k; p.style.cssText = `left:${L.mid[i]}px;top:${L.base + 33}px;animation-delay:${.9 + i * .1}s`; p.innerHTML = `<b>${a}</b><span>${b}</span>`; p.addEventListener("animationend", () => p.classList.remove("in")); el.appendChild(p); });
        const note = (x, h, k) => { const p = document.createElement("div"); p.className = "p"; p.dataset.k = k; p.style.cssText = `left:${x}px;top:${L.base + 34}px;transform:none;text-align:left`; p.innerHTML = h; el.appendChild(p); };
        note(L.vx[5] - L.R, `<span>Earlier years,<br>kept apart</span>`, "carry"); note(L.rack.x - 4, `<span>A count,<br>not money</span>`, "pcd");
        for (let m = MAJ; m * L.sc < L.Hi - 8; m += MAJ) { const t = document.createElement("div"); t.className = "t"; t.style.cssText = `left:0;width:${L.gut - 11}px;text-align:right;top:${L.base - m * L.sc}px`; t.textContent = num(m); el.appendChild(t); }
      } else {
        const sub = { su: I.su[3], df: `${I.df[3]} · ${PL[0][1]} of SU`, approved: `${I.approved[3]} · ${PL[1][1]} of DF`, released: `${PL[2][1]} of approved` + (hasEarly ? `, plus ${M(D.releasedEarly)} early` : ""), paid: PL[3][1] + " of released", carry: `${pl(D.carryN)} from prior FY` };
        hs.forEach((k, i) => { const r = L.rows[i]; button(k, "h", html(k).replace(I[k][3], sub[k]), `left:${L.gut - 4}px;width:${L.W - L.gut - 12}px;top:${r.hy}px;height:44px`, .1 + i * .08); });
        button("pcd", "h", html("pcd").replace(I.pcd[3], `of ${pl(D.projects)} · a count, not money`), `left:16px;width:${L.W - 32}px;top:${L.hyP}px;height:44px`, .7);
        // labels under a tube: as near their layer as the width allows, side by side when there are two
        const row = (i, list) => { const y = L.rows[i].cy + L.R, x1 = L.W - 12, x0 = L.gut; list = list.filter(Boolean); const bs = list.map(q => button(q.k, "l", small(q.k, q.alts[0]), `left:0;top:${y}px;height:44px;padding-top:7px;min-width:44px`, .9 + i * .06)), W1 = () => bs.map(b => Math.max(44, textW(b.querySelector(".n")), textW(b.querySelector(".f"))));
          let w = W1(); for (let a = 1; a < 3 && w.reduce((t, v) => t + v, 0) + 14 * (w.length - 1) > x1 - x0; a++) { list.forEach((q, n) => { if (q.alts[a]) bs[n].querySelector(".n").textContent = q.alts[a]; }); w = W1(); }
          let from = x0; list.forEach((q, n) => { const rest = w.slice(n + 1).reduce((t, v) => t + v + 14, 0), px = L.gut + q.m * L.sc, x = clamp(px - Math.min(w[n], 60) / 2, from, Math.max(from, x1 - rest - w[n])); bs[n].style.left = x + "px"; { const f = bs[n].querySelector(".f"); f.style.paddingLeft = clamp(px - 26 - x, 0, Math.max(0, w[n] - textW(f))) + "px"; } from = x + w[n] + 14; if (q.span) { const a = L.gut + q.span[0] * L.sc, b = L.gut + q.span[1] * L.sc, c0 = clamp(px, a, b); lead(q.k, `M${a + .5} ${y - 1}V${y + 2.5}H${b - .5}V${y - 1}M${c0} ${y + 2.5}V${y + 7}`, null, 0, I[q.k][0]); } else if (!q.flat) { const tx = clamp(px, x + 3, x + w[n] - 3); lead(q.k, `M${px} ${y - 4}L${px} ${y + 2}L${tx} ${y + 6}`, px, y - 4, I[q.k][0]); } }); };
        const r1 = pc(D.remaining, D.df, 1) + " of DF"; row(0, [V[0].a[1][0] >= .05 && { k: "suCut", m: mid(0, 1), alts: ["Not recommended by DF"] }]); row(1, [{ k: "remaining", m: mid(1, 1), alts: [`Remaining CAPEX, not approved · ${r1}`, `Remaining CAPEX · ${r1}`] }]);
        row(2, [{ k: "budgeted", m: n0(D.budgeted) / 2, flat: 1, alts: [`Budgeted · ${pl(D.budgetedN)}`, `Budgeted · ${num(D.budgetedN)}`] }, { k: "nonBudgeted", m: n0(D.budgeted) + n0(D.nonBudgeted) / 2, flat: 1, alts: [`Non-budgeted · ${pl(D.nonBudgetedN)}`, `Non-budgeted · ${num(D.nonBudgetedN)}`] }]);
        row(3, [{ k: "unpaid", m: (paidIn + rel) / 2, span: rel - paidIn > 1 ? [paidIn, rel] : null, alts: [`Released, not yet paid · ${pc(D.unpaid, D.released)}`, `Not yet paid · ${pc(D.unpaid, D.released)}`] }, hasEarly && { k: "releasedEarly", m: mid(3, earlyOpen > 0 ? 2 : 1), alts: [`Before approval · ${pl(D.releasedEarlyN)}`, `Before approval · ${pl(D.releasedEarlyN)}`, `Before approval · ${num(D.releasedEarlyN)}`] }]);
      }
      glassSprites(); paintBg(); if (!reduced) draw(1); if (keep) { const b = el.querySelector(`.b[data-k="${keep}"]`); b && b.focus({ preventScroll: true }); }
      setFocus(null, 1); if (reduced) still();
    }
    function setFocus(k, force) { if (k === focus && !force) return; focus = k; el.classList.toggle("focus", !!k); const F = k && I[k], fam = { su: ["suCut"], df: ["remaining"], approved: ["approvedNotReleased", "budgeted", "nonBudgeted"], released: ["releasedEarly", "unpaid"] };
      el.querySelectorAll("[data-k]").forEach(n => { const q = n.dataset.k; n.classList.toggle("on", q === k); n.classList.toggle("rel", !!k && q !== k && !n.classList.contains("p") && ((fam[k] || []).includes(q) || (fam[q] || []).includes(k))); });
      cap.classList.toggle("on", !!k); if (!L.ph || !k) cap.innerHTML = k ? `<span>${F[4]}</span><i style="background:${F[0] === "ink" ? "var(--ink)" : `var(--${F[0]})`}"></i>` : `<span>${L.ph ? "PKR million. Length is the amount, on one scale. Amber is money still waiting." : "PKR million. Same width, so height is the amount. Amber is money still waiting at that step."}</span>${L.ph ? "" : "<i></i>"}`;
      go.hidden = !(k && tipCard); if (L.ph) { card.hidden = !k || !tipCard; if (k && tipCard) { card.innerHTML = `<p>${F[4]}</p>`; go.hidden = false; go.textContent = k === "paid" ? "View payments" : k === "su" ? "View proposals" : k === "suCut" ? "View details" : "View projects"; card.appendChild(go); } }
      if (reduced) still(); }
    /* ---------- pointer ---------- */
    let touch = false, lx = 0, ly = 0, lt = 0;
    function at(e) { const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; const t = e.target.closest && e.target.closest("[data-k]"); let i = -1, u = 0, d = 0;
      for (let n = 0; n < 6; n++) { if (L.ph) { if (Math.abs(y - L.rows[n].cy) < L.R + 2 && x > L.gut - 10) { i = n; u = (y - L.rows[n].cy) / L.R; d = x - L.gut; } } else if (Math.abs(x - L.vx[n]) < L.R + 2 && y > L.top - 14 && y < L.base + 16) { i = n; u = (x - L.vx[n]) / L.R; d = L.base - y; } }
      let k = t ? t.dataset.k : null; if (!k && i >= 0) { let m = d / L.sc, q = 0, hit = V[i].k; if (V[i].a.length > 1) for (const a of V[i].a) { if (m >= q && m < q + a[0]) { hit = alias[a[2]] || a[2]; if (a === V[i].a[0]) hit = V[i].k; break; } q += a[0]; } k = hit; }
      if (!k) { const r = L.rack; if (x > r.x - 4 && x < r.x + r.w + 4 && y > r.y - 4 && y < r.y + r.h + 8) k = "pcd"; } return { x, y, i, u, d, k }; }
    function poke(i, u, dx, dy, d) { const s = S[i]; if (!s || reduced) return; const f = clamp(dx, -40, 40) * (L.ph ? .4 : 1), near = Math.exp(-Math.pow((d - s.total * L.sc) / 60, 2)); for (let n = 0; n < N; n++) { const q = n / (N - 1) * 2 - 1; s.v[n] += (f * q * 2.6 + near * clamp(Math.abs(dx) + Math.abs(dy), 0, 30) * 9 * Math.exp(-Math.pow((q - u) * 3, 2)) * (dy < 0 ? -1 : 1)) * s.k; } if (!L.ph) s.thv += f * .0011; }
    const tip = i => { busy = performance.now(); const s = S[i]; if (!s || reduced) return; s.thv += (Math.random() < .5 ? -1 : 1) * (V[i].lid ? .5 : .32); };
    const mv = e => { if (e.pointerType === "touch") return; busy = performance.now(); const p = at(e); px = p.x / L.W * 2 - 1; lampT = [p.x, p.y]; if (!lamp.style.opacity || lamp.style.opacity === "0") { lampX = p.x; lampY = p.y - 1; lamp.style.opacity = L.ph ? 0 : 1; } const dx = p.x - lx, dy = p.y - ly; lx = p.x; ly = p.y; if (p.i >= 0) poke(p.i, p.u, L.ph ? dy : dx, L.ph ? dx : dy, p.d); tipCard = null; setFocus(p.k); el.style.cursor = p.k ? "pointer" : ""; };
    const lv = e => { if (e.pointerType !== "touch") { setFocus(null); px = 0; lamp.style.opacity = 0; } };
    const dn = e => { touch = e.pointerType === "touch"; };
    const main = { su: 0, df: 1, approved: 2, released: 3, paid: 4, carry: 5, suCut: 0, remaining: 1, budgeted: 2, nonBudgeted: 2, approvedNotReleased: 2, unpaid: 3, releasedEarly: 3 };
    const ck = e => { if (e.target.closest("." + X + "-go,." + X + "-card")) return; const p = at(e); if (!p.k) { tipCard = null; return setFocus(null); } const vi = p.i >= 0 ? p.i : main[p.k]; if (vi !== undefined) tip(vi);
      if (touch && e.detail) { tipCard = p.k; setFocus(p.k, 1); if (L.ph) { const y = p.k === "pcd" ? L.hyP - card.offsetHeight - 6 : L.rows[main[p.k]].cy + L.R + ("suCut remaining budgeted nonBudgeted unpaid releasedEarly".includes(p.k) ? 52 : 8); card.style.top = clamp(y, 0, L.H - 90) + "px"; } } else openList(p.k); };
    const fi = e => { const b = e.target.closest(".b"); if (b && !touch) { tipCard = null; setFocus(b.dataset.k); } }, fo = e => { if (!touch && !el.contains(e.relatedTarget)) setFocus(null); }, kd = e => { touch = false; if (e.key === "Escape" && focus) { tipCard = null; setFocus(null); } };
    el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv); el.addEventListener("pointerdown", dn, true); el.addEventListener("click", ck); el.addEventListener("focusin", fi); el.addEventListener("focusout", fo); el.addEventListener("keydown", kd, true);
    const vc = () => wake(); document.addEventListener("visibilitychange", vc);
    build(); if (reduced) t0 = -1;
    const io = new IntersectionObserver(r => { vis = r[r.length - 1].isIntersecting; wake(); }); io.observe(el);
    let rw = el.clientWidth; const ro = new ResizeObserver(() => { if (!rz) rz = requestAnimationFrame(() => { rz = 0; if (alive && el.clientWidth && el.clientWidth !== rw) { rw = el.clientWidth; build(); wake(); } }); }); ro.observe(root);
    wake();
    return { setMode(m) { light = m === "light"; pal(); go.style.color = P.onGold; glassSprites(); paintBg(); S.forEach((s, i) => { if (!s.live) bake(i, 0); }); if (reduced) still(); }, destroy() { alive = false; cancelAnimationFrame(raf); cancelAnimationFrame(rz); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", vc); el.remove(); } };
  }
};

export default CONCEPTS.vessels;
