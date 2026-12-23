// "Every project": the Hashiya theme's budget as an opened, illuminated manuscript page.
//  - the jadval (the gilded rule across the top) is the money scale: one flower = one fixed step, every total a length from the left;
//  - every project is a rosette whose AREA is its DF amount. Its ring is painted from the heart outward, also by area:
//    gold leaf = paid, turquoise = released and to be paid, malachite = approved and to be released, bare drawing = not approved;
//  - approved projects lie on a finished lapis leaf, the others wait on bare paper as drawings: the compass work first, then the ink,
//    then the lapis ground laid deeper at each review (DF, ED, MT). The colours of the left leaf come only with approval.
//  - the largest projects are named, in the heart when the whole name fits there, else on a small cartouche laid across the lower rim.
// Every figure, count and sentence comes from D. Used only by Hashiya, so the pigments are constants of this file.
const K = "c-projects";
const MZ = "'Markazi Text',Georgia,serif", SANS = "var(--sans,'Alegreya Sans',system-ui,sans-serif)";
const INK = "#161B33", SOFT = "#34385A", MUTE = "#55536A", OCH = "#96561F", OCHT = "#83480F", CREAM = "#FBF5E6", GOLDL = "#F6DF9C";
const PIG = { paid: ["#F9E6A8", "#DDB357", "#A97A22"], unp: ["#8FD6D3", "#45AAAE", "#1F7F88"], appr: ["#4E9B72", "#2B7550", "#17523A"], paper: ["#FFFBF1", "#F8F0DE", "#EFE4CB"] };
const H0 = .6;                                    // the paper heart of every rosette (same share for all, so rings compare by area)
const RHO = s => Math.sqrt(H0 * H0 + s * (1 - H0 * H0));
const TAU = Math.PI * 2, E = 1e-6;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => (t = cl(t, 0, 1), t * t * (3 - 2 * t)), out3 = t => 1 - (1 - cl(t, 0, 1)) ** 3, lerp = (a, b, t) => a + (b - a) * t;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const STAGE = { N: "PDD not submitted", I: "PDD submitted", D: "DF review", E: "ED review", M: "MT review", A: "Approved", C: "Closed, PCD received" };
const WASH = [null, null, ["#CFDBF6", "#B4C6F0"], ["#8BA2E2", "#6A84D2"], ["#3753BC", "#1E3399"]]; // the lapis ground, by review
const FIN = { N: 0, I: 1, D: 2, E: 3, M: 4 };      // how finished the drawing of a waiting project is

const CSS = `
.${K}{position:relative;width:100%;overflow:hidden;color:${INK};font-family:${SANS};font-variant-numeric:lining-nums tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;background:#F8F1E0}
.${K} canvas{position:absolute;left:0;top:0;display:block;pointer-events:none}
.${K} button{font:inherit;color:inherit;background:none!important;border:0!important;box-shadow:none!important;padding:0;margin:0;text-align:left;cursor:pointer;border-radius:4px;scale:none!important}
.${K} button:focus-visible,.${K}-kb:focus-visible{outline:2px solid #24318F;outline-offset:1px}
.${K} .on-l button:focus-visible{outline-color:${GOLDL}}
.${K}-h{position:absolute;margin:0!important;font-family:${MZ};font-weight:600;color:${INK};text-align:left}
.${K}-h b{font-weight:700;white-space:nowrap}
.${K}-f{position:absolute;white-space:nowrap;min-height:44px;padding:0 6px!important;transition:opacity .3s}
.${K}-f span,.${K}-f b{display:block}
.${K}-f .n{font-size:13px;line-height:17px;font-weight:700;color:${SOFT}}
.${K}-f .n i{display:inline-block;width:9px;height:9px;margin-right:6px;vertical-align:0;transform:rotate(45deg) scale(.86);background:var(--c);box-shadow:0 0 0 1px #6E4E12}
.${K}-f b{font-family:${MZ};font-weight:600;font-size:36px;line-height:32px;color:${INK}}
.${K}-f .s{font-size:12.5px;line-height:16px;color:${MUTE};font-weight:500}
.${K}-f.pt .v{display:flex;align-items:baseline;gap:7px}.${K}-f.pt b{font-size:26px;line-height:25px}
.${K}-f.r{text-align:right}
.${K}-f:hover .n,.${K}-f[aria-pressed=true] .n{color:${INK};text-decoration:underline;text-decoration-color:#B98A2C;text-decoration-thickness:1.5px;text-underline-offset:3px}
.${K}-lf{position:absolute}
.${K}-lh{position:absolute;display:flex;justify-content:space-between;align-items:flex-start;gap:14px}
.${K}-lh .t{display:block;font-family:${MZ};font-weight:600;font-size:25px;line-height:24px;white-space:nowrap}
.${K}-lh .s{display:block;font-size:12.5px;line-height:17px;font-weight:500}
.${K}-lh button{min-height:44px;padding:0 4px!important;margin:0 -4px!important}
.${K}-lh .sp{display:flex;gap:20px;text-align:right}.${K}-lh .sp button{text-align:right;white-space:nowrap}
.${K}-lh .sp b{display:block;font-family:${MZ};font-weight:600;font-size:21px;line-height:24px}
.on-l .${K}-lh{color:#FFF6DC}.on-l .${K}-lh .s,.on-l .${K}-k{color:#EADFC4}
.on-p .${K}-lh .s{color:${SOFT}}
.${K}-lh button:hover .t,.${K}-lh .sp button:hover b,.${K}-st button:hover .a,.${K} [aria-pressed=true]>.t,.${K}-lh .sp [aria-pressed=true] b,.${K}-st [aria-pressed=true] .a{text-decoration:underline;text-decoration-color:#C99A2E;text-decoration-thickness:1.5px;text-underline-offset:3px}
.${K}-k,.${K}-st{position:absolute;display:flex;align-items:center;font-size:12.5px;line-height:16px;font-weight:500;white-space:nowrap}
.${K}-k{justify-content:space-between;gap:10px}
.${K}-k span{display:inline-flex;align-items:center;gap:7px}
.${K}-k em{font-style:normal}.${K}-k u{text-decoration:none}.${K}-k s,.${K}.ph .${K}-k u{display:none}.${K}.ph .${K}-k s{display:inline;text-decoration:none}
.${K}-k canvas,.${K}-st canvas{position:static;flex:none}
.${K}-st{color:${SOFT};justify-content:space-between;gap:8px}
.${K}-st button{display:flex;align-items:center;gap:6px;min-height:44px;flex:none;transition:opacity .3s}
.${K}-st .a{display:block;font-weight:700;color:${INK};line-height:15px}.${K}-st .b{display:block;line-height:15px}
.${K}-n{position:absolute;transform:translate(-50%,-50%);text-align:center;color:${INK};pointer-events:none;transition:opacity .3s;white-space:nowrap}
.${K}-n b{display:block;font-family:${MZ};font-weight:600}
.${K}-n span{display:block;font-size:12px;line-height:13px;font-weight:500;color:${SOFT}}
.${K}-l{position:absolute;transform:translate(-50%,0);box-sizing:border-box;padding:1px 9px 2px;border-radius:9px/50%;text-align:center;white-space:nowrap;pointer-events:none;transition:opacity .3s;font-size:12.5px;line-height:13px;font-weight:700;letter-spacing:.005em}
.${K}-l span{display:block}
.${K}-l.a{color:#FFF6DC;background:#111B5A;box-shadow:0 0 0 1px #D9B45C,0 0 0 2.2px #111B5A,0 0 0 2.9px rgba(217,180,92,.6)}.${K}-l.w{color:${INK};background:#FFFBF0;box-shadow:0 0 0 1px rgba(150,86,31,.75)}
.${K}-l::before,.${K}-l::after{content:"";position:absolute;top:50%;width:4px;height:4px;margin-top:-2px;transform:rotate(45deg);background:#B23A26;box-shadow:0 0 0 1px #E3BC62}.${K}-l::before{left:-3px}.${K}-l::after{right:-3px}.${K}-l.w::before,.${K}-l.w::after{box-shadow:0 0 0 1px ${OCH};background:#FFFBF0}
.${K}-r{position:absolute;white-space:nowrap;min-height:44px}
.${K}-r .n{display:block;font-size:13px;font-weight:700;line-height:16px;color:${SOFT}}
.${K}-r .v{display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:${MUTE};font-weight:500}
.${K}-r .v b{font-family:${MZ};font-size:26px;line-height:26px;font-weight:600;color:${INK}}
.${K}-r:hover .n{color:${INK};text-decoration:underline;text-decoration-color:#B98A2C;text-underline-offset:3px}
.${K}-c{position:absolute;margin:0!important;font-size:12.5px;line-height:17px;color:${SOFT};font-weight:500}
.${K}-kb{position:absolute;border-radius:6px;pointer-events:none}
.${K}-hit{position:absolute;cursor:default;touch-action:pan-y}.${K}-hit.pt{cursor:pointer}
.${K}-halo{position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .16s;box-shadow:0 0 0 1.8px #24318F,0 0 0 4.5px rgba(36,49,143,.18)}.${K}-halo.l{box-shadow:0 0 0 1.8px #FFF0BE,0 0 0 4.5px rgba(255,240,190,.34)}.${K}-halo.on{opacity:1}
.${K}-tip{position:absolute;left:0;top:0;z-index:5;width:max-content;max-width:290px;padding:12px 15px 12px;border-radius:4px;background:#FFFBF2;color:${SOFT};border:1px solid #C99A2E;border-top-width:3px;box-shadow:0 0 0 3px #FFFBF2,0 0 0 4px rgba(23,37,106,.55),0 20px 38px -14px rgba(40,28,6,.55);font-size:13px;line-height:18px;font-weight:500;opacity:0;visibility:hidden;transition:opacity .14s,visibility .14s;pointer-events:none}
.${K}-tip.on{opacity:1;visibility:visible}
.${K}-tip b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-family:${MZ};font-size:19px;font-weight:600;line-height:19px;color:${INK};margin-bottom:4px;overflow-wrap:anywhere;white-space:normal}
.${K}-tip dl{display:grid;grid-template-columns:auto auto;gap:1px 18px;margin:6px 0 0}.${K}-tip dt{display:flex;align-items:center;gap:7px}.${K}-tip dt i{width:8px;height:8px;transform:rotate(45deg);box-shadow:0 0 0 1px #6E4E12;background:var(--c)}.${K}-tip dd{margin:0;text-align:right;color:${INK};font-weight:700}
.${K}-tip button{display:none}.${K}-tip.touch{pointer-events:auto}.${K}-tip.touch button{display:block;min-height:44px;width:100%;margin-top:4px;color:#24318F;font-weight:700}
.${K} [hidden]{display:none!important}
.${K} button.${K}-go{position:absolute;min-height:44px;padding:0 16px!important;border:1px solid #A27A1E!important;background:#FFFBF2!important;color:#24318F!important;font-weight:700!important;font-size:13px!important;box-shadow:0 0 0 2px #FFFBF2,0 0 0 3px rgba(23,37,106,.5)!important}
.${K}.ph .${K}-f .n{font-size:12.5px;line-height:16px}.${K}.ph .${K}-f b{font-size:25px;line-height:22px}.${K}.ph .${K}-f .s{font-size:12px;line-height:16px}.${K}.ph .${K}-f .v{display:flex;align-items:baseline;gap:6px}.${K}.ph .${K}-f.r .v{justify-content:flex-end}
.${K}.ph .${K}-f.pt b{font-size:20px}.${K}.ph .${K}-f{padding:0 3px!important}
.${K}.ph .${K}-lh{flex-direction:column;gap:3px}.${K}.ph .${K}-lh>button{min-height:41px}.${K}.ph .${K}-lh .sp{gap:22px}.${K}.ph .${K}-lh .sp button{text-align:left}.${K}.ph .${K}-lh .sp b{line-height:22px}.${K}.ph .${K}-lh .s,.${K}.ph .${K}-k,.${K}.ph .${K}-st{font-size:12px}.${K}.ph .${K}-k canvas{width:22px!important;height:22px!important}.${K}.ph .${K}-k span{gap:4px}
.${K}.ph .${K}-st{align-content:start;display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.${K}.ph .${K}-k{gap:4px}
.${K}.ph .${K}-r .v{display:block;line-height:16px}.${K}.ph .${K}-r .v b{display:block}
.${K} .in{animation:${K}-in .7s .85s both}.${K} .in0{animation:${K}-in .6s .1s both}
@keyframes ${K}-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.${K} *{transition:none!important;animation:none!important}}
`;

/* ───────────────────────────── the illuminator: everything below draws in CSS px round (0,0) ───────────────────────────── */
let GRAIN = null;
const grain = () => { if (GRAIN) return GRAIN; const c = document.createElement("canvas"); c.width = c.height = 160; const x = c.getContext("2d"), d = x.createImageData(160, 160); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 1664525 + 1013904223) >>> 0; const v = s / 4294967296; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.abs(v - .5) * 34; } x.putImageData(d, 0, 0); return GRAIN = c; };
const at = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
// a lobed closed line that encloses exactly the area of a circle of radius rho (r^2 has no first-order change), held inside [H0, 1]
const lobed = (p, R, rho, n) => { const q = rho * rho, a = Math.min(.17, (1 - q) / q, (q - H0 * H0) / q) * .98; if (a < .012) { p.moveTo(R * rho, 0); p.arc(0, 0, R * rho, 0, TAU); return; } const N = n * 12; for (let i = 0; i <= N; i++) { const t = i / N * TAU, r = R * Math.sqrt(q * (1 + a * Math.cos(n * t))); i ? p.lineTo(r * Math.cos(t), r * Math.sin(t)) : p.moveTo(r, 0); } p.closePath(); };
// a pointed petal along angle a
const petal = (p, a, r0, r1, w, half) => { const k = Math.cos(a), s = Math.sin(a), P = (r, t) => [r * k - t * s, r * s + t * k], c = (A, B, C) => p.bezierCurveTo(...A, ...B, ...C), d = r1 - r0; p.moveTo(...P(r0, 0)); c(P(r0 + d * .18, -w * 1.05), P(r0 + d * .66, -w * 1.12), P(r1, 0)); if (half) { p.lineTo(...P(r0, 0)); } else c(P(r0 + d * .66, w * 1.12), P(r0 + d * .18, w * 1.05), P(r0, 0)); p.closePath(); };
const petals = (n, off, r0, r1, w, half) => { const p = new Path2D(); for (let i = 0; i < n; i++) petal(p, (i + off) / n * TAU - Math.PI / 2, r0, r1, w, half); return p; };
const dots = (n, off, r, q) => { const p = new Path2D(); for (let i = 0; i < n; i++) { const [x, y] = at(r, (i + off) / n * TAU - Math.PI / 2); p.moveTo(x + q, y); p.arc(x, y, q, 0, TAU); } return p; };
const ringP = (a, b) => { const p = new Path2D(); p.arc(0, 0, b, 0, TAU); if (a > 0) { p.moveTo(a, 0); p.arc(0, 0, a, 0, TAU); } return p; };
const star = (r, q) => { const p = new Path2D(); for (let i = 0; i < 16; i++) { const [x, y] = at(i % 2 ? q : r, i / 16 * TAU - Math.PI / 2); i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); return p; };
const goldConic = (x, a = -.9) => { const g = x.createConicGradient(a, 0, 0), S = ["#FCEFC0", "#E2BA5F", "#B07F25", "#DDB255", "#F8E3A0", "#C9983A", "#A2731D", "#E3BC62", "#FCEFC0"]; S.forEach((c, i) => g.addColorStop(i / 8, c)); return g; };
const nPet = r => r < 9 ? 8 : r < 14 ? 10 : r < 24 ? 12 : r < 46 ? 16 : r < 62 ? 20 : 24;
const zone = (R, lo, hi, n) => { const p = new Path2D(); lobed(p, R, RHO(hi), n / 2); if (lo > 1e-4) lobed(p, R, RHO(lo), n / 2); else { p.moveTo(R * H0, 0); p.arc(0, 0, R * H0, 0, TAU); } return p; };

// one rosette. lit = only what glints, in light (for the lamp)
function rosette(x, p, lit) {
  const R = p.r, n = nPet(R), st = (P, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(P); }, fi = (P, c, r) => { x.fillStyle = c; x.fill(P, r || "nonzero"); };
  x.lineJoin = "round"; x.lineCap = "round";
  const okp = p.ok, big = R > 9, wd = Math.PI / n, Cr = [R * (H0 + .06), R * .945, R * wd * (okp ? .8 : R < 24 ? .52 : .66)], In = [R * (H0 + .03), R * .86, R * wd * .5], painted = p.fa > 1e-4 || p.fr > 1e-4 || p.fp > 1e-4;
  
  if (R < 5) { // a bead
    if (lit) { if (okp) fi(ringP(0, R), "rgba(255,240,190,.8)"); return; }
    const c = p.fp > .5 ? PIG.paid : p.fr > .5 ? PIG.unp : p.fa > .5 ? PIG.appr : okp ? PIG.paper : WASH[FIN[p.s] ?? 0] || PIG.paper; fi(ringP(0, R), c[1], "evenodd"); st(ringP(0, Math.max(.6, R - .5)), okp ? "#EBCB7A" : OCH, .9); return;
  }
  const crown = petals(n, 0, ...Cr), crownH = petals(n, 0, ...Cr, true), inner = petals(n, .5, ...In), innerH = petals(n, .5, ...In, true);
  const lw = cl(R / 48, .42, 1);
  if (lit) {
    if (okp) {
      if (p.fp > 1e-4) { const g = x.createConicGradient(-2.2, 0, 0); [[0, 0], [.06, .95], [.12, 0], [.5, 0], [.56, .8], [.62, 0], [1, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(255,250,226,${a})`)); fi(zone(R, 0, p.fp, n), g, "evenodd"); }
      st(crown, "rgba(255,240,186,.5)", .8 * lw); st(ringP(R * H0, R - cl(R * .042, .9, 3.4) / 2), "rgba(255,248,214,.9)", cl(R * .03, .7, 2.2));
      if (R > 30) fi(dots(n * 4, .5, R * .972, 1), "#FFFBE8");
    } else { st(ringP(R * H0, R - .6), "rgba(214,164,58,.75)", 1.3); st(crown, "rgba(226,180,78,.6)", 1); }
    return;
  }
  const paint = (lo, hi, c, gold) => { if (hi - lo < 1e-4) return; const P = zone(R, lo, hi, n), g = gold ? goldConic(x) : x.createRadialGradient(-R * .3, -R * .4, R * .1, 0, 0, R * 1.05); if (!gold) c.forEach((v, i) => g.addColorStop(i / 2, v)); fi(P, g, "evenodd"); };
  const relief = (H, F, a, b) => { fi(F, `rgba(255,255,245,${a})`); fi(H, `rgba(10,20,20,${b})`); };
  if (okp) {
    // the shadow it casts and its fine rays
    x.save(); x.shadowColor = "rgba(3,6,30,.65)"; x.shadowBlur = Math.min(16, R * .3) * p.dpr; x.shadowOffsetY = Math.min(5, R * .08) * p.dpr; fi(ringP(0, R - .5), "#0E1750"); x.restore();
    if (R > 20) { const q = new Path2D(), l = Math.min(8, R * .11); for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU - Math.PI / 2, e = i % 2 ? l * .55 : l; q.moveTo(...at(R, a)); q.lineTo(...at(R + e, a)); } st(q, "rgba(233,199,112,.85)", .9); fi(dots(n, 0, R + l + 1.2, 1.15), "#EBCB7A"); }
    fi(ringP(0, R), PIG.paper[1]); if (p.fa < .999) drawing(x, R, n, 1, crown, inner);
    paint(p.fr, p.fa, PIG.appr); paint(p.fp, p.fr, PIG.unp); paint(0, p.fp, PIG.paid, 1);
    if (big) {
      x.save(); x.clip(zone(R, 0, Math.max(p.fa, .0001), n), "evenodd");
      if (R > 24) { relief(innerH, inner, .13, .16); st(inner, "rgba(40,28,4,.42)", 1.7); st(inner, "rgba(250,226,160,.85)", .8); }
      // the crown lies on top of the inner petals: each petal is painted again, a tone lighter than its ground
      for (const [lo, hi, c, gold] of [[p.fr, p.fa, PIG.appr], [p.fp, p.fr, PIG.unp], [0, p.fp, PIG.paid, 1]]) { if (hi - lo < 1e-4) continue; x.save(); x.clip(zone(R, lo, hi, n), "evenodd"); if (gold) { fi(crown, goldConic(x, .5)); fi(crown, "rgba(255,246,206,.2)"); } else { const g = x.createRadialGradient(0, 0, R * H0, 0, 0, R); g.addColorStop(0, c[2]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[0]); fi(crown, g); } x.restore(); }
      relief(crownH, crown, .13, .17); if (R > 20) st(crown, "rgba(40,28,4,.5)", 1.9 * lw); st(crown, "#F3D88F", .95 * lw);
      const v = new Path2D(); for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; v.moveTo(...at(Cr[0] + 2, a)); v.lineTo(...at(R * .88, a)); } if (R > 24) st(v, "rgba(255,243,205,.55)", .6);
      if (R > 26) { const q = Math.min(2, R * .03); fi(dots(n, .5, R * .905, q + .8), "#F3D88F"); fi(dots(n, .5, R * .905, q), "#B23A26"); }
      // the tooling of the gold leaf: rows of punches
      if (p.fp > 1e-4 && R > 26) { x.save(); x.clip(zone(R, 0, p.fp, n), "evenodd"); for (let k = 0, r = R * (H0 + .03); r < R * .95; r += 4.6, k++) { const m = Math.round(TAU * r / 5); fi(dots(m, k % 2 ? .5 : 0, r, .62), "rgba(94,62,6,.5)"); fi(dots(m, (k % 2 ? .5 : 0) + .12, r - .5, .34), "rgba(255,248,220,.7)"); } x.restore(); }
      x.fillStyle = x.createPattern(grain(), "repeat"); x.globalAlpha = .55; x.fill(ringP(R * H0, R), "evenodd"); x.globalAlpha = 1; x.restore();
      // where one pigment meets the next: a gold line between two ink lines
      for (const s of [p.fp, p.fr, p.fa]) if (s > .004 && s < .996) { const q = new Path2D(); lobed(q, R, RHO(s), n / 2); st(q, "rgba(38,24,2,.75)", 2.6 * Math.max(.6, lw)); st(q, "#FBE7AE", 1.2 * Math.max(.6, lw)); }
    }
    // the rim and its pearls
    const rw = cl(R * .042, .9, 3.4); st(ringP(0, R - rw / 2), "#4A3206", rw + 1); x.strokeStyle = goldConic(x, .6); x.lineWidth = rw; x.stroke(ringP(0, R - rw / 2)); if (R > 40) fi(dots(n * 4, .5, R - rw / 2, rw * .28), "rgba(70,46,4,.8)");
  } else {
    fi(ringP(0, R), "rgba(255,252,243,.78)"); drawing(x, R, n, FIN[p.s] ?? 0, crown, inner);
    if (painted) { x.save(); const P = zone(R, 0, Math.max(p.fa, p.fr, p.fp), n); paint(p.fr, p.fa, PIG.appr); paint(p.fp, p.fr, PIG.unp); paint(0, p.fp, PIG.paid, 1); x.clip(P, "evenodd"); if (big) { if (R > 24) { relief(innerH, inner, .16, .13); st(inner, "rgba(250,232,176,.9)", .9); } relief(crownH, crown, .2, .16); st(crown, "#F3D88F", .95); } x.restore(); const q = new Path2D(); lobed(q, R, RHO(Math.max(p.fa, p.fr, p.fp)), n / 2); st(q, "rgba(60,38,4,.7)", 2.2); st(q, "#EBCB7A", 1); st(ringP(0, R - .6), OCH, 1.3); }
  }
  // the heart: paper for the lettering, or a small lapis eye with a star
  const h = R * H0, lab = p.lab || !okp;
  if (lab) { const g = x.createRadialGradient(-h * .2, -h * .3, h * .1, 0, 0, h); g.addColorStop(0, "#FFFDF6"); g.addColorStop(.75, "#FBF4E3"); g.addColorStop(1, okp ? "#EBDDBB" : "#FAF3E2"); fi(ringP(0, h), g); }
  else { const g = x.createRadialGradient(-h * .3, -h * .3, 0, 0, 0, h); g.addColorStop(0, "#3A56BE"); g.addColorStop(1, "#121D60"); fi(ringP(0, h), g); if (h > 4) { fi(star(h * .72, h * .38), "#EBCB7A"); fi(ringP(0, h * .2), "#17256A"); } }
  if (okp) { st(ringP(0, h), "#4A3206", big ? 1.4 + 1.2 * lw : 1.4); st(ringP(0, h), "#EFD083", big ? .7 + .6 * lw : .7); if (lab && R > 26 && !(p.lab?.w / 2 > h - 5.5)) st(ringP(0, h - 3.2), "rgba(178,58,38,.8)", .8); }
  else { st(ringP(0, h), OCH, .9); if (!p.lab) { fi(ringP(0, 1.3), "#B23A26"); } else if (R > 44) st(ringP(0, h - 3.4), "rgba(150,86,31,.4)", .6); }
}
// an unfinished rosette: 0 compass work, 1 the petals in ink, 2-4 the lapis ground laid deeper round petals left in bare paper
function drawing(x, R, n, lv, crown, inner) {
  const st = (P, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(P); }, a = v => `rgba(150,86,31,${v})`, h = R * H0, W = WASH[lv];
  const ground = () => { if (!W) return; const g = x.createRadialGradient(-R * .3, -R * .4, h * .5, 0, 0, R); g.addColorStop(0, W[0]); g.addColorStop(1, W[1]); x.fillStyle = g; x.fill(ringP(h, R - .5), "evenodd"); };
  if (R < 9) { ground(); st(ringP(0, R - .5), a(.95), 1); if (!W) st(ringP(0, h), a(.5), .6); return; }
  x.save(); x.beginPath(); x.arc(0, 0, R - .5, 0, TAU); x.moveTo(h, 0); x.arc(0, 0, h, 0, TAU); x.clip("evenodd"); ground();
  if (!lv) { // a chain of interlaced circles round the ring, and the circle their centres lie on
    const m = R < 14 ? 8 : n, q = new Path2D(), c = (1 + H0) / 2 * R, k = (1 - H0) / 2 * R * .97; for (let i = 0; i < m; i++) { const [u, v] = at(c, (i + .5) / m * TAU - Math.PI / 2); q.moveTo(u + k, v); q.arc(u, v, k, 0, TAU); } st(q, a(.6), .7); st(ringP(0, c), a(.32), .5);
  } else {
    if (R > 24) { if (W) { x.globalAlpha = .5; x.fillStyle = "#FBF5E6"; x.fill(inner); x.globalAlpha = 1; } st(inner, a(.55), .7); }
    x.fillStyle = lv > 1 ? "#FDF8EC" : "#FAF3E2"; x.fill(crown);
    if (lv > 1) { const s = x.createRadialGradient(0, 0, h, 0, 0, R * .95); s.addColorStop(0, "rgba(196,120,54,.42)"); s.addColorStop(.6, "rgba(226,170,104,.12)"); s.addColorStop(1, "rgba(255,250,236,0)"); x.fillStyle = s; x.fill(crown); }
    st(crown, a(lv > 1 && R < 24 ? .75 : 1), R > 24 ? 1 : .7);
    if (R > 20) { const v = new Path2D(); for (let i = 0; i < n; i++) { const t = i / n * TAU - Math.PI / 2; v.moveTo(...at(R * .69, t)); v.lineTo(...at(R * .86, t)); } st(v, a(.55), .6); }
    if (lv > 1 && R > 20) { x.fillStyle = lv > 3 ? "#F3D7A8" : "#B23A26"; x.fill(dots(n, .5, R * .905, Math.min(1.7, R * .028))); }
  }
  x.restore();
  st(ringP(0, R - .6), a(1), R > 30 ? 1.4 : 1.15); if (R > 26) { st(ringP(0, R - 3.4), W ? "rgba(255,248,230,.75)" : a(.55), .6); const v = new Path2D(), e = Math.min(6, R * .09); for (let i = 0; i < 4; i++) { const t = i / 4 * TAU; v.moveTo(...at(R + 1, t)); v.lineTo(...at(R + e + 2, t)); } st(v, a(.7), .8); }
}
// islimi: a running stem with spiral branches, split leaves and khatai flowers, mirrored about the middle of the leaf.
// Returns [lines, leaves, flowers, eyes].
function scrolls(w, h, u) {
  const L = new Path2D(), F = new Path2D(), Q = new Path2D(), O = new Path2D(), rows = Math.max(1, Math.round(h / u)), uy = h / rows, cols = Math.max(1, Math.ceil(w / 2 / u + .5)), A = u * .46;
  // a split leaf: a long lobe and a short one curling away from it
  const leaf = (x, y, a, s, o) => { const k = Math.cos(a), z = Math.sin(a), P = (r, t) => [x + r * k - o * t * z, y + r * z + o * t * k], c = (A, B, C) => F.bezierCurveTo(...P(...A), ...P(...B), ...P(...C)); F.moveTo(x, y); c([s * .18, -s * .34], [s * .62, -s * .46], [s * 1.08, -s * .12]); c([s * .74, -s * .16], [s * .6, -s * .02], [s * .5, s * .06]); c([s * .6, s * .12], [s * .66, s * .26], [s * .6, s * .4]); c([s * .4, s * .36], [s * .14, s * .26], [0, 0]); F.closePath(); };
  for (const m of [1, -1]) for (let j = 0; j < rows; j++) {
    const cy = (j + .5) * uy, X = v => w / 2 + m * v;
    for (let i = 0; i < cols; i++) {
      const s = (i + j) % 2 ? 1 : -1, x0 = (i - .5) * u, cx = x0 + u / 2; L.moveTo(X(x0), cy); for (let k = 1; k <= 12; k++) L.lineTo(X(x0 + u * k / 12), cy + s * A * Math.sin(Math.PI * k / 12));
      if (!i) { // on the axis the two halves share one palmette
        if (m > 0) { const y0 = cy + s * A, e = -s; for (let k = -2; k <= 2; k++) { const q = new Path2D(); petal(q, 0, 0, u * (.30 - .05 * Math.abs(k)), u * .05); F.addPath(q, new DOMMatrix().translate(w / 2, y0 + e * u * .06).rotate(e * 90 + k * 30)); } O.moveTo(w / 2 + u * .038, y0 + e * u * .06); O.arc(w / 2, y0 + e * u * .06, u * .038, 0, TAU); }
        continue;
      }
      // the branch leaves the stem and curls in under the arch
      const T = 8.6; let px, py; for (let k = 0; k <= 46; k++) { const t = k / 46 * T, r = u * .41 * Math.exp(-.19 * t), a = Math.PI + t, qx = cx + r * Math.cos(a) + u * .02, qy = cy + s * (A * .16) - s * r * Math.sin(a) * .96; if (k > 3) { L.moveTo(X(px), py); L.lineTo(X(qx), qy); } if (k % 6 === 3 && k < 38) { const o = k % 12 === 3 ? 1 : -1, ang = Math.atan2(qy - py, qx - px) + o * .55; leaf(X(qx), qy, m > 0 ? ang : Math.PI - ang, u * .17 * Math.exp(-.045 * t) + 1.5, m * o); } px = qx; py = qy; }
      const fx = X(px), r = u * .115; for (let k = 0; k < 6; k++) { const q = new Path2D(); petal(q, k / 6 * TAU - Math.PI / 2, r * .1, r, r * .42); Q.addPath(q, new DOMMatrix().translate(fx, py)); } O.moveTo(fx + r * .27, py); O.arc(fx, py, r * .27, 0, TAU);
    }
  }
  return [L, F, Q, O];
}

const PROJECTS = {
  name: "Every project",
  mount(root, { D, reduced, openList, openProject }) {
    if (!document.getElementById(K + "-css")) { const s = document.createElement("style"); s.id = K + "-css"; s.textContent = CSS; document.head.append(s); }
    const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; p && p.append(e); return e; };
    const F = v => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
    const pc = (a, b, d = 0) => b > 0 ? (a / b * 100).toFixed(d) + "%" : "0%", pl = (n, w = "project") => `${n.toLocaleString("en-US")}\u00a0${w}${n === 1 ? "" : "s"}`, be = n => n === 1 ? "is" : "are", sum = (l, f) => l.reduce((a, p) => a + f(p), 0);
    const box = el("div", K, null, root), cv = el("canvas", "", null, box), lamp = el("canvas", "", null, box), G = cv.getContext("2d"), GL = lamp.getContext("2d");
    cv.setAttribute("aria-hidden", "true"); lamp.setAttribute("aria-hidden", "true"); lamp.style.willChange = "transform";
    const ac = new AbortController(), on = (t, e, f, o) => t.addEventListener(e, f, { signal: ac.signal, passive: true, ...o });

    /* ---------- the projects ---------- */
    const P = D.P.map(([n, s, bud, df, ap, rel, paid, name], i) => { const m = Math.max(df, ap, rel, paid, E); return { i, n, s, bud, df, ap, rel, paid, name: name ? String(name) : "Project " + n, ok: s === "A" || s === "C", amt: df, fp: cl(paid / m, 0, 1), fr: cl(Math.max(rel, paid) / m, 0, 1), fa: cl(Math.max(ap, 0) / m, 0, 1), w: 1 }; });
    P.forEach(p => { if (p.ok) p.fa = Math.max(p.fa, p.fr); });
    const AP = P.filter(p => p.ok), AW = P.filter(p => !p.ok), nPaid = P.filter(p => p.paid > 0).length, early = D.releasedEarly > E;
    const stages = ["N", "I", "D", "E", "M"].map(s => ({ s, l: AW.filter(p => p.s === s) })).filter(q => q.l.length);

    /* ---------- the scale ---------- */
    const T1 = Math.max(D.su, D.df, D.approved, D.released, E), S1 = Math.max(T1, D.carry);
    const IV = { su: [0, D.su], df: [0, D.df], approved: [0, D.approved], released: [0, D.released], paid: [0, D.paid], unpaid: [D.paid, D.released], remaining: [D.approved, Math.max(D.approved, D.df)], suCut: [D.df, Math.max(D.df, D.su)], approvedNotReleased: [Math.max(0, D.approved - D.approvedNotReleased), D.approved] };
    const PC = []; [...new Set([0, D.paid, D.released, D.approved, D.df, D.su])].sort((a, b) => a - b).forEach((v, i, l) => { if (!i) return; const a = l[i - 1], m = (a + v) / 2; if (v - a > E) PC.push([a, v, m < D.paid ? "paid" : m < D.released ? "unp" : m < D.approved ? "appr" : m < D.df ? "wait" : "su"]); });

    /* ---------- sentences ---------- */
    const c = (k, t) => `<b style="color:${{ a: "#1C5A36", r: "#13616B", p: "#7C5A15" }[k]}">${t}</b>`, per = v => { const x = D.df > 0 ? v / D.df * 100 : 0; return v > E && x < 1 ? "under 1" : String(Math.round(x)); };
    const nPdd = AW.filter(p => p.s === "N").length;
    const SAY = {
      rest: D.df > E ? `Of every 100 rupees recommended by DF, ${c("a", per(D.approved) + " are approved")}, ${c("r", per(D.released) + " are released")} and ${c("p", per(D.paid) + " are paid")}.` : `DF has not recommended any budget yet.`,
      su: `${pl(D.suProposals, "proposal")} asked for ${F(D.su)}. DF recommended ${pc(D.df, D.su)} of it.`,
      suCut: `${F(D.suCut)} of the ${F(D.su)} requested was not recommended by DF.`,
      df: `DF recommended ${F(D.df)} for ${pl(D.projects)}, ${pc(D.df, D.su)} of what was requested.`,
      approved: `${F(D.approved)} is approved on ${pl(D.approvedN)}; ${F(D.approvedNotReleased)} of it is still to be released.`,
      approvedNotReleased: `${F(D.approvedNotReleased)} of the approved budget is still to be released.`,
      released: `${F(D.released)} is released on ${pl(D.releasedN)}, ${early ? `${F(D.releasedEarly)} of it before approval.` : "all of it on approved projects."}`,
      unpaid: `${F(D.unpaid)} is released but not yet paid: ${pc(D.unpaid, D.released)} of what is released.`,
      paid: `${F(D.paid)} is paid on ${pl(nPaid)}, ${pc(D.paid, D.released)} of what was released.`,
      remaining: `${F(D.remaining)} still waits for approval${nPdd ? `; ${nPdd} of its ${pl(D.remainingN)} ${nPdd === 1 ? "has" : "have"} no PDD yet.` : ` on ${pl(D.remainingN)}.`}`,
      carry: `${F(D.carry)} belongs to ${pl(D.carryN)} of earlier years. It is never added to this year's budget.`,
      pcd: `${D.pcd} of ${pl(D.projects)} ${be(D.pcd)} closed with the PCD received.`,
      budgeted: `${F(D.budgeted)} is approved on ${pl(D.budgetedN)} of the original CAPEX budget.`,
      nonBudgeted: `${F(D.nonBudgeted)} is approved on ${pl(D.nonBudgetedN)} added after the original budget.`
    };
    stages.forEach(q => { q.v = sum(q.l, p => p.df); SAY["s" + q.s] = `${pl(q.l.length)} worth ${F(q.v)} ${be(q.l.length)} at ${STAGE[q.s].replace("PDD not submitted", "“PDD not submitted”").replace("PDD submitted", "“PDD submitted”")}.`; });
    // which part of each ring a figure stands for: null = none of it, [lo, hi] = that part, true = all
    const FULL = [0, 1], HOT = { su: () => null, suCut: () => null, carry: () => null, df: () => FULL, approved: p => p.ok ? FULL : null, approvedNotReleased: p => p.ok && p.fa - p.fr > 1e-3 ? [p.fr, p.fa] : null, released: p => p.fr > 0 ? [0, p.fr] : null, unpaid: p => p.fr - p.fp > 1e-3 ? [p.fp, p.fr] : null, paid: p => p.fp > 0 ? [0, p.fp] : null, remaining: p => p.ok ? null : FULL, pcd: p => p.s === "C" ? FULL : null, budgeted: p => p.ok && p.bud ? FULL : null, nonBudgeted: p => p.ok && !p.bud ? FULL : null };
    stages.forEach(q => HOT["s" + q.s] = p => !p.ok && p.s === q.s ? FULL : null);
    const LIST = k => k[0] === "s" && k.length === 2 && k !== "su" ? "remaining" : k;

    /* ---------- text and controls ---------- */
    const head = el("p", K + "-h", SAY.rest, box); head.setAttribute("aria-live", "polite");
    const btn = (k, cls, h, p, say) => { const b = el("button", cls, h, p); b.type = "button"; b.dataset.k = k; b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", say || SAY[k].replace(/<[^>]+>/g, "")); return b; };
    const fig = (k, n, v, s, col, part, pn, ps) => { const i = col ? `<i style="--c:${col}"></i>` : "", b = btn(k, K + "-f in0" + (part ? " pt" : ""), "", box, `${n} ${v}. ${SAY[k].replace(/<[^>]+>/g, "")}`); b.w = part ? `<span class="n">${i}${n}</span><span class="v"><b>${v}</b><span class="s">${s}</span></span>` : `<span class="n">${i}${n}</span><b>${v}</b><span class="s">${s}</span>`; b.p = `<span class="n">${i}${pn || n}</span><span class="v"><b>${v}</b>${ps ? `<span class="s">${ps}</span>` : ""}</span>`; return b; };
    const B = {
      su: fig("su", "SU requested", F(D.su), pl(D.suProposals, "proposal"), "", 0, "", pl(D.suProposals, "proposal")),
      suCut: fig("suCut", "Not recommended by DF", F(D.suCut), pc(D.suCut, D.su) + " of SU", "", 1, "Not recommended", ""),
      df: fig("df", "DF recommended", F(D.df), `${pl(D.projects)}, ${pc(D.df, D.su)} of SU`, "", 0, "", pc(D.df, D.su) + " of SU"),
      remaining: fig("remaining", "Remaining CAPEX", F(D.remaining), pc(D.remaining, D.df, 1) + " of DF, not approved", "#F3E3C4", 1, "Remaining CAPEX", pc(D.remaining, D.df, 1)),
      approved: fig("approved", "Approved", F(D.approved), `${pl(D.approvedN)}, ${pc(D.approved, D.df)} of DF`, PIG.appr[1], 0, "", pc(D.approved, D.df) + " of DF"),
      approvedNotReleased: fig("approvedNotReleased", "Not yet released", F(D.approvedNotReleased), "", "", 1),
      released: fig("released", "Released", F(D.released), pl(D.releasedN) + (early ? `, ${D.releasedEarlyN} not yet approved` : ""), PIG.unp[1], 0, "", early ? F(D.releasedEarly) + " pre-approval" : pl(D.releasedN)),
      unpaid: fig("unpaid", "Released, not yet paid", F(D.unpaid), pc(D.unpaid, D.released) + " of released", PIG.unp[1], 1, "Not yet paid", pc(D.unpaid, D.released)),
      paid: fig("paid", "Payments made", F(D.paid), pc(D.paid, D.released) + " of released", PIG.paid[1], 1, "", pc(D.paid, D.released) + " of released")
    };
    const ROW = [["su", "suCut", [[0, Math.min(D.df, D.su), "dfb"], [D.df, D.su, "su"]]], ["df", "remaining", [[0, Math.min(D.approved, D.df), "appr"], [D.approved, D.df, "wait"]]], ["approved", "approvedNotReleased", [[0, D.approved - D.approvedNotReleased, "unp"], [D.approved - D.approvedNotReleased, D.approved, "appr"]]], ["released", "unpaid", [[0, D.paid, "paid"], [D.paid, D.released, "unp"]]], ["paid", "", [[0, D.paid, "paid"]]]];
    const hit = el("div", K + "-hit", null, box), names = el("div", "", null, box); if (!reduced) names.style.opacity = 0;
    // the two leaves
    const LA = el("div", K + "-lf on-l in", null, box), LP = el("div", K + "-lf on-p in", null, box);
    const lhA = el("div", K + "-lh", null, LA), lhP = el("div", K + "-lh", null, LP);
    btn("approved", "", `<span class="t">${D.approvedN} approved ${D.approvedN === 1 ? "project" : "projects"}</span><span class="s">${pc(D.releasedOnApproved, D.approved)} of the approved budget is released</span>`, lhA);
    const sp = el("div", "sp", null, lhA); btn("budgeted", "", `<b>${F(D.budgeted)}</b><span class="s">Budgeted · ${D.budgetedN}</span>`, sp); btn("nonBudgeted", "", `<b>${F(D.nonBudgeted)}</b><span class="s">Non-budgeted · ${D.nonBudgetedN}</span>`, sp);
    btn("remaining", "", `<span class="t">${AW.length} awaiting approval</span><span class="s">${early ? `${F(D.releasedEarly)} already released on ${D.releasedEarlyN} of them` : "Nothing released on them yet"}</span>`, lhP);
    const key = el("div", K + "-k", null, LA), mini = (o, s = 30) => { const d = Math.min(2, devicePixelRatio || 1), k = document.createElement("canvas"); k.width = k.height = s * d; k.style.width = k.style.height = s + "px"; const x = k.getContext("2d"); x.scale(d, d); x.translate(s / 2, s / 2); rosette(x, { r: s / 2 - 1.5, dpr: d, fa: 0, fr: 0, fp: 0, ...o }); return k; };
    [[{ ok: 1, fa: 1, fr: 1, fp: 1 }, "Paid"], [{ ok: 1, fa: 1, fr: 1 }, "<u>Released, to</u><s>To</s> be paid"], [{ ok: 1, fa: 1 }, "<u>Approved, to</u><s>To</s> be released"]].forEach(([o, t]) => { const s = el("span", "", null, key); s.append(mini(o)); el("em", "", t, s); });
    const st = el("div", K + "-st", null, LP); stages.forEach(q => { const b = btn("s" + q.s, "", null, st); b.append(mini({ s: q.s }, stages.length > 4 ? 25 : 30)); el("span", "", `<span class="a">${STAGE[q.s]}</span><span class="b">${q.l.length} · ${F(q.v)}</span>`, b); });
    // earlier years and the count of PCDs, apart from this year's page
    const carry = btn("carry", K + "-r in", `<span class="n">Carry forward</span><span class="v"><b>${F(D.carry)}</b><span>${pl(D.carryN)} from prior FY, not this year's budget</span></span>`, box), pcd = btn("pcd", K + "-r in", `<span class="n">PCDs received</span><span class="v"><b>${D.pcd}</b><span>of ${pl(D.projects)}</span></span>`, box), cap = el("p", K + "-c in", null, box);
    const kb = el("div", K + "-kb", null, box); kb.tabIndex = 0; kb.setAttribute("role", "group"); kb.setAttribute("aria-label", `${pl(D.projects)}. Arrow keys move between them, Enter opens one.`);
    const tip = el("div", K + "-tip", null, box), halo = el("i", K + "-halo", null, box); halo.setAttribute("aria-hidden", "true"); tip.setAttribute("role", "status");
    const go = el("button", K + "-go", "View projects", box); go.type = "button"; go.hidden = true;

    /* ---------- layout ---------- */
    let W = 0, H = 0, DPR = 1, L = {}, X = m => m, stems = [], step = 10;
    const mc = document.createElement("canvas").getContext("2d"), tw = (t, f) => (mc.font = f, mc.measureText(t).width);
    const spread = (l, lo, hi, gap) => { let x = lo; l.forEach(o => { o.x = Math.max(o.ix, x); x = o.x + o.w + gap; }); let r = hi; for (let i = l.length; i--;) { l[i].x = Math.max(lo, Math.min(l[i].x, r - l[i].w)); r = l[i].x - gap; } return l.reduce((a, o) => a + Math.abs(o.x - o.ix), 0); };
    const put = (e, x, y, w, h) => { e.style.left = x + "px"; e.style.top = y + "px"; e.style.width = w ? w + "px" : ""; e.style.height = h ? h + "px" : ""; };

    const ORD = new Map();
    // a composed page: the largest on the axis, the others in mirrored pairs and fours, each as near the middle as it fits
    function compose(l, w, h, k, gap, corner, [ex, ey] = [2.4, 2.2], nl = 0, minQ = 25) {
      l.forEach(p => { p.q = Math.max(p.amt > .004 ? Math.sqrt(p.amt) * k : 0, 2.4); p.tag = null; }); l = [...l].sort((a, b) => b.q - a.q || a.i - b.i); if (!l.length) return true;
      for (let i = 0, n = nl; i < l.length && n > 0 && l[i].q >= minQ; i++) if (!whole(l[i], l[i].q)) { const am = w < 420 && l[i].q * H0 - 1.5 < tw("28.8M", `600 12.5px ${MZ}`) / 2; if (am && i) break; n--; l[i].tag = cartouche(l[i], w * (w < 420 ? .4 : .3), am); } // (a phone's leaf of small rosettes names its largest)
      const T = p => p.tag, ty = p => Math.max(p.q * H0 + (p.q > 34 ? 4 : 3), p.q * .81 - p.tag.h / 2), low = p => p.tag ? Math.max(p.q, ty(p) + p.tag.h + 3) : p.q;
      const S = w * h > 90000 ? 4 : 3.5, nx = Math.floor(w / 2 / S) + 1, ny = 2 * Math.floor(h / 2 / S) + 1, jc = (ny - 1) / 2, a = w / 2, b = h / 2, id = [w, h, S, ex, ey].join();
      let F = ORD.get(id); if (!F) { // the empty field: how far each place is from the edge, and all places in order, the middle first
        const B = new Float32Array(nx * ny), cost = new Float64Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * S, y = (j - jc) * S, u = a - x, v = b - Math.abs(y), o = j * nx + i; B[o] = Math.min(u, v, corner ? Math.sqrt(u * u + v * v) - corner : 1e9); cost[o] = Math.round(((x / a) ** ex + Math.abs(y / b) ** ey + (y > 0 ? 1e-4 : 0)) * 1e7) * 65536 + o; }
        ORD.set(id, F = [B, Int32Array.from(cost.sort(), v => v % 65536)]); }
      const C = F[0].slice(), order = F[1];
      let far = 0; const g = gap / 2, ring = q => q > 20 ? Math.min(8, q * .11) + 2 : 0, set = (p, x, y) => { p.px = a + x; p.py = b + y; }, mark = (x, y, q) => { const e = q + far, j1 = Math.min(ny - 1, Math.ceil((y + e) / S + jc)), i1 = Math.min(nx - 1, Math.ceil((x + e) / S)); for (let j = Math.max(0, Math.floor((y - e) / S + jc)); j <= j1; j++) { const dy = (j - jc) * S - y; for (let i = Math.max(0, Math.floor((x - e) / S)); i <= i1; i++) { const dx = i * S - x, d = Math.sqrt(dx * dx + dy * dy) - q; if (d < C[j * nx + i]) C[j * nx + i] = d; } } };
      // a cartouche (laid across the lower rim) is a row of small discs; both must be clear of everything placed so far
      const beads = (y, tg, f) => { const e = tg.h / 2 + g, m = Math.max(1, Math.ceil((tg.w - tg.h) / e / 1.1)); for (let z = 0; z <= m; z++) if (f((z / m - .5) * Math.max(0, tg.w - tg.h * .8), y, e) === false) return false; return true; };
      const clear = (x, y, tg, axis) => beads(y + tg.y + tg.h / 2, tg, (dx, yy, e) => { const u = axis ? Math.abs(dx) : x + dx; if (u < (axis ? 0 : e)) return false; const i = Math.round(Math.abs(u) / S), j = Math.round(yy / S + jc); return j >= 0 && j < ny && i < nx && C[j * nx + i] >= e; });
      const both = (a, b) => { const t = [a, b].filter(o => o?.tag); if (!t.length) return null; const y = Math.min(...t.map(ty)); return { w: Math.max(...t.map(o => o.tag.w)) + 6, h: Math.max(...t.map(o => ty(o) + o.tag.h)) - y, y }; }, stamp = (x, y, tg) => { if (tg) beads(y + tg.y + tg.h / 2, tg, (dx, yy, e) => { mark(x + dx, yy, e); }); };
      const find = (q, quad, axis, tg) => { for (let z = 0; z < order.length; z++) { const o = order[z], i = o % nx; if (axis && i || C[o] < q) continue; const j = (o - i) / nx, x = i * S, y = (j - jc) * S; if (quad && (j < jc || C[(ny - 1 - j) * nx + i] < q)) continue; if (!axis && x < q || quad && Math.abs(y) < q || tg && !clear(x, y, tg, axis)) continue; return [x, y]; } return null; };
      let i = 0; far = l[0].q + g + ring(l[0].q) * .5 + S;
      if (l.length % 2 || l[0].q > l[1]?.q * 1.12) { const q = l[0].q + g + ring(l[0].q) * .5; if (C[jc * nx] < q - S) return false; const tg = both(l[0]); if (tg && !clear(0, 0, tg, true)) return false; set(l[0], 0, 0); mark(0, 0, q); stamp(0, 0, tg); i = 1; }
      while (i < l.length) {
        const q = l[i].q + g + ring(l[i].q) * .5, left = l.length - i; far = Math.max(q, 10) + S;
        const tg = both(l[i], l[i + 1]);
        if (left >= 4 && i > 2 && !tg && l[i + 3].q > l[i].q * .78) { const f = find(q, true); if (f) { [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([u, v], z) => { set(l[i + z], u * f[0], v * f[1]); }); mark(f[0], f[1], q); mark(f[0], -f[1], q); i += 4; continue; } }
        if (left >= 2) { const f = find(q, false, false, tg); if (!f) return false; set(l[i], f[0], f[1]); set(l[i + 1], -f[0], f[1]); mark(f[0], f[1], q); stamp(f[0], f[1], tg); i += 2; continue; }
        const t1 = both(l[i]), f = find(q, false, true, t1) || find(q, false, false, t1); if (!f) return false; set(l[i], f[0], f[1]); mark(f[0], f[1], q); stamp(f[0], f[1], t1); i++;
      }
      // open the composition out to the edges of the field: spreading about the middle never brings two closer
      const y0 = Math.min(...l.map(p => p.py - p.q)), y1 = Math.max(...l.map(p => p.py + low(p))), dy = [1, .6, .3, 0].map(z => z * (b - (y0 + y1) / 2)).find(z => !z || !l.some(p => Math.hypot(a - Math.abs(p.px - a), b - Math.abs(p.py + z - b)) < corner + p.q + 1)); l.forEach(p => p.py += dy);
      const lim = (c, m, n) => Math.min(1.35, ...l.map(p => { const d = Math.abs(p[c] - m); return d < 1 ? 9 : (m - (c === "py" && p[c] > m ? low(p) : c === "px" && p.tag ? Math.max(p.q, p.tag.w / 2 + 2) : p.q) - 2 - ring(p.q) * .8) / d; })), fx = lim("px", a), fy = lim("py", b);
      const tagged = l.filter(T); for (let t = 1; t >= 0; t -= .125) { const u = Math.max(1, 1 + (fx - 1) * t), v = Math.max(1, 1 + (fy - 1) * t); if (t > 0 && l.some(p => Math.hypot(a - Math.abs(p.px - a) * u, b - Math.abs(p.py - b) * v) < corner + p.q + 1)) continue; if (t > 0 && tagged.length && tagged.some(p => { const x = a + (p.px - a) * u, y = b + (p.py - b) * v + ty(p), hw = p.tag.w / 2 + 2; if (Math.hypot(a - Math.abs(x - a) , 0) < hw) return true; return l.some(o => { if (o === p) return false; const ox = a + (o.px - a) * u, oy = b + (o.py - b) * v; if (Math.hypot(Math.max(0, Math.abs(ox - x) - hw), Math.max(0, y - oy, oy - y - p.tag.h)) < o.q + 2) return true; return o.tag && Math.abs(ox - x) < hw + o.tag.w / 2 + 4 && Math.abs(oy + ty(o) - y) < Math.max(o.tag.h, p.tag.h) + 4; }); })) continue; l.forEach(p => { p.px = a + (p.px - a) * u; p.py = b + (p.py - b) * v; }); break; }
      tagged.forEach(p => p.tag.y = ty(p)); return true;
    }
    // the name set on a cartouche: one line if short, else two lines as even as they come
    function cartouche(p, mw, am) { // (am: the heart is too small for the amount, so the cartouche carries it above the name)
      const f = `700 12.5px 'Alegreya Sans',sans-serif`, key = Math.round(mw / 8) + (am ? "a" : ""), c = p.tags ??= {}; if (c[key]) return { ...c[key] }; mw = cl(mw, 84, 136);
      let ws = p.name.split(/\s+/), ls; const fit = t => { if (tw(t, f) <= mw) return t; while (t.length > 3 && tw(t + "…", f) > mw) t = t.slice(0, -1); return t.replace(/[\s:,;.&(-]+$/, "") + "…"; };
      if (tw(p.name, f) <= Math.min(mw, 104) || ws.length < 2) ls = [fit(p.name)]; else { let b = 1e9; for (let i = 1; i < ws.length; i++) { const A = ws.slice(0, i).join(" "), B = ws.slice(i).join(" "), m = Math.max(tw(A, f), tw(B, f)), over = tw(A, f) > mw ? 1e4 : 0; if (m + over < b) { b = m + over; ls = [A, B]; } }
        if (b > mw) { let A = ws[0], i = 1; while (i < ws.length - 1 && tw(A + " " + ws[i], f) <= mw) A += " " + ws[i++]; ls = [fit(A), fit(ws.slice(i).join(" "))]; } }
      if (am) ls.unshift(p.amt.toFixed(1) + "M");
      return { ...(c[key] = { ls, w: Math.ceil(Math.max(...ls.map(t => tw(t, f)))) + 20, h: ls.length * 13 + 3 }) };
    }
    // does the whole name fit in the heart of a rosette of radius r?
    const whole = (p, r) => { const k = Math.round(r), c = p.ins ??= {}; if (k in c) return c[k]; const [a, b] = [p.r, p.lab]; p.r = k; letter(p); const v = !!p.lab && p.lab.ls.length > 0 && !p.lab.cut; p.r = a; p.lab = b; return c[k] = v; };
    // the lettering in a rosette's heart: the amount, and the project's name when the heart has room for it
    function letter(p) {
      p.lab = null; const h = p.r * H0 - (p.r > 40 ? 4 : 1.5); if (p.amt < .05 || tw("28.8M", `600 12.5px ${MZ}`) / 2 > h) return; const amt = p.amt.toFixed(1) + "M"; // one rule for all: a heart too small for a full figure carries none
      let fs = Math.round(cl(h * .56, 15, 34)); if (tw(amt, `600 ${fs}px ${MZ}`) / 2 > Math.sqrt(Math.max(0, h * h - (fs * .3) ** 2)) - 1) { fs = [15, 14, 13, 12.5].find(z => tw(amt, `600 ${z}px ${MZ}`) / 2 <= h - .5); if (!fs) return; }
      const ws = p.name.split(/\s+/), f = `500 12px 'Alegreya Sans',sans-serif`, lh = 13; let best = null;
      if (h > 28) for (const [n, z] of [[3, Math.min(fs, 26)], [2, Math.min(fs, 28)], [1, fs], [3, 20], [2, 20], [3, 17], [2, 17]]) {
        const tot = z * .74 + 3 + n * lh, top = -tot / 2, ls = []; let i = 0;
        const half = y => Math.sqrt(Math.max(0, h * h - y * y)), aw = Math.min(half(top), half(top + z * .7)); if (tw(amt, `600 ${z}px ${MZ}`) / 2 > aw) continue;
        for (let k = 0; k < n && i < ws.length; k++) { const y0 = top + z * .74 + 3 + k * lh, wd = 2 * Math.min(half(y0 + 1), half(y0 + lh - 2)) - 2; let t = ws[i]; if (tw(t, f) > wd) break; i++; while (i < ws.length && tw(t + " " + ws[i], f) <= wd) t += " " + ws[i++]; if (k === n - 1 && i < ws.length) { const ts = t.split(" "); while (ts.length && tw(ts.join(" ") + "…", f) > wd) ts.pop(); if (!ts.length) { if (ls.length && tw(ls[k - 1] + "…", f) <= wd + 14) ls[k - 1] += "…"; break; } t = ts.join(" "); t = t.replace(/[\s:,;.&(-]+$/, "") + "…"; } ls.push(t); }
        if (!ls.length || i < ws.length && !ls[ls.length - 1].endsWith("…")) continue; const cut = i < ws.length, len = ls.join("").length; if (cut && len < 9) continue; const sc = (cut ? len : 100) + z * .4; if (!best || sc > best.sc) best = { ls, fs: z, sc, cut };
      }
      p.lab = best || { ls: [], fs, w: tw(amt, `600 ${fs}px ${MZ}`) };
    }
    function layout() {
      const w = root.clientWidth; if (!w) return; W = w; ORD.clear(); const ph = w < 900; box.classList.toggle("ph", ph); DPR = Math.min(2, devicePixelRatio || 1);
      const pad = ph ? 22 : w > 1250 ? 42 : 34, bx = pad, bw = w - 2 * pad; L = { ph, pad, bx, bw }; X = m => bx + m / S1 * bw;
      step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find(s => s / S1 * bw >= (ph ? 15 : 21)) || 5000;
      // the headline
      const plain = t => t.replace(/<[^>]+>/g, ""), hf = 33, longest = Math.max(...Object.values(SAY).map(t => tw(plain(t), `600 ${hf}px ${MZ}`)));
      const hs = ph ? 23 : cl(hf * (bw - 6) / longest, 22, hf); let hh = 38;
      if (ph) { const lines = t => { let n = 1, x = 0; for (const s of plain(t).split(" ")) { const a = tw(s + " ", `600 ${hs}px ${MZ}`); if (x + a > bw - 4) { n++; x = a; } else x += a; } return n; }; hh = Math.max(3, ...Object.values(SAY).map(lines)) * 24; }
      head.style.cssText = `left:${pad}px;top:${ph ? 24 : 24}px;width:${bw}px;font-size:${hs.toFixed(1)}px;line-height:${ph ? 24 : 38}px;${ph ? "text-wrap:balance;height:" + hh + "px" : ""}`;
      for (const k in B) { const b = B[k]; b.innerHTML = ph ? b.p : b.w; b.classList.remove("r"); b.style.width = ""; b.hidden = false; }
      B.approvedNotReleased.hidden = !ph; B.suCut.hidden = D.suCut <= E; stems = [];
      let y;
      if (ph) {
        L.ry = 24 + hh + 10; L.rh = 57; L.bh = 11; ROW.forEach(([a, b], i) => { const yy = L.ry + i * L.rh; put(B[a], pad - 3, yy); if (b && !B[b].hidden) { B[b].classList.add("r"); put(B[b], w - pad + 3 - B[b].offsetWidth, yy); } }); y = L.ry + 5 * L.rh + 8;
      } else {
        L.ty = 66; L.by = 139; L.bh = 33; const lo = pad - 7, hi = w - pad + 7, it = (k, a, z) => ({ k, b: B[k], a, z, w: B[k].offsetWidth + 1 });
        const top = ["released", "approved", "df", "su"].map(k => it(k, X(IV[k][1]))).sort((a, b) => a.a - b.a); let best = 1e9, pick = 0;
        for (let m = 0; m < 1 << top.length; m++) { top.forEach((o, i) => o.ix = m >> i & 1 ? o.a : o.a - o.w); const s = spread(top, lo, hi, 14) + top.filter((o, i) => m >> i & 1).length * .1; if (s < best) { best = s; pick = m; } }
        top.forEach((o, i) => { o.s = pick >> i & 1; o.ix = o.s ? o.a : o.a - o.w; o.up = 1; }); spread(top, lo, hi, 14); top.forEach(o => { o.sx = o.s ? o.x : o.x + o.w; o.b.classList.toggle("r", !o.s); put(o.b, o.x, L.ty); });
        const low = ["paid", "unpaid", "remaining", "suCut"].filter(k => !B[k].hidden).map(k => it(k, X(IV[k][0]), X(IV[k][1]))); low.forEach(o => { o.ix = o.a - 6; }); spread(low, lo, hi, 16);
        low.forEach(o => { const c0 = o.x + 10; o.sx = cl(c0, o.a + 2, Math.max(o.a + 2, o.z - 2)); o.at = (c0 < o.a + 1 || c0 > o.z - 1) ? (o.a + o.z) / 2 : null; o.sx = c0; put(o.b, o.x, L.by + L.bh + 25); });
        stems = [...top, ...low.filter(o => o.at != null)]; y = L.by + L.bh + 25 + 44 + 9;
      }
      // the leaves
      const gut = ph ? 14 : 18, ins = ph ? 14 : 20, hd = ph ? (l => l ? 104 : 58)(1) : 62, hp = ph ? 58 : 62, ox = ph ? -7 : -6, full = bw - 2 * ox, sA = sum(AP, p => p.amt), sP = sum(AW, p => p.amt), stH = ph ? Math.ceil(stages.length / 2) * 44 + 8 : 54, kH = ph ? 42 : 54;
      let R = [], k = 1; const gap = ph ? 3 : 4, cr = ph ? 20 : 30; let nl = ph ? 3 : 6;
      const field = r => [r[2] - 2 * ins + (ph ? 8 : 12), r[3] - r[4] - r[5]], ok = (r, l, v) => compose(l, ...field(r), k, gap, cr, v, nl, ph ? 20 : 28), VAR = [[2.4, 2.2], [1.6, 1.2], [3.6, 1.5], [1.5, 3], [5, 5]], any = (r, l) => VAR.some(v => ok(r, l, v)), most = (r, l, n) => { for (let m = n + 3; m >= n; m--) { nl = m; if (any(r, l)) return true; } return false; }; // each leaf then takes the extra names it has room for
      const none = [!AP.length, !AW.length];
      if (ph) {
        const fw = full - 2 * ins + 8, tot = 400, big = Math.max(...P.map(p => Math.sqrt(p.amt)), .1), k0 = Math.min(Math.sqrt(tot * fw * .56 / Math.PI / Math.max(sA + sP, E)), fw * .3 / big);
        const need = (l, s) => l.length ? cl(s * k0 * k0 * Math.PI / (fw * .5), 2.12 * Math.max(...l.map(p => Math.sqrt(p.amt))) * k0 + 30, 290) : 40, a = Math.max(150, need(AP, sA)), b = Math.max(150, need(AW, sP));
        R = [[bx + ox, y, full, a + hd + kH, hd, kH], [bx + ox, y + a + hd + kH + gut, full, b + hp + stH, hp, stH]];
        const fit = n => { nl = n; k = k0; for (let t = 0; t < 40; t++) { if (any(R[0], AP) && any(R[1], AW)) return k; k *= .965; } return 0; };
        const bare = fit(0); for (const n of [3, 2, 1, 0]) if (fit(n) >= bare * (n > 1 ? .74 : .85)) { const n0 = nl; k *= .97; if (!most(R[0], AP, n0) | !most(R[1], AW, n0)) fit(n0); break; } // names, as many as cost little of the scale
        y = R[1][1] + R[1][3];
      } else {
        const lh = w > 1250 ? 448 : 436, minA = 450, minP = stages.length ? [...st.children].reduce((q, b) => q + b.offsetWidth + 9, 2 * ins) : 300; let bestK = 0, bs = .5, best = 0, bn = 0;
        for (const s of [0, 1, -1, 2, -2]) { // the split of the page that lets everything be largest
          const sh = cl(sA / Math.max(sA + sP, E) + s * .035, .1, .9), wa = cl((full - gut) * sh, Math.min(minA, full * .55), full - gut - Math.min(minP, full * .57)), wb = full - gut - wa; R = [[bx + ox, y, wa, lh, hd, kH], [bx + ox + wa + gut, y, wb, lh, hd, stH]];
          const [fa, ha] = field(R[0]), [fb, hb] = field(R[1]), m = (l, f, h, s) => l.length ? Math.min(Math.sqrt(f * h * .74 / Math.PI / Math.max(s, E)), Math.min(h, f) * .47 / Math.sqrt(Math.max(l[0].amt, E))) : 99; k = Math.min(m(AP, fa, ha, sA), m(AW, fb, hb, sP));
          const k1 = k; for (const n of s ? [bn] : [6, 5, 4, 3, 2, 1, 0]) { const v = [1, 1.09, 1.17, 1.22, 1.25, 1.27, 1.29][n]; nl = n; k = k1; let t = 0; for (; t < 40 && k * v > best; t++) { if (any(R[0], AP) && any(R[1], AW)) break; k *= .965; } if (k * v > best && t < 40) { best = k * v; bestK = k; bs = wa; bn = n; } }
        }
        k = bestK || 1; nl = bn; const wa = bs > 1 ? bs : full * .55; R = [[bx + ox, y, wa, lh, hd, kH], [bx + ox + wa + gut, y, full - gut - wa, lh, hd, stH]]; k *= .97; for (let t = 0; t < 12 && (!most(R[0], AP, bn) | !most(R[1], AW, bn)); t++) k *= .95; y += lh;
      }
      L.R = R; L.none = none;
      [[AP, R[0]], [AW, R[1]]].forEach(([l, r]) => l.forEach(p => { const d = p.r; p.x = r[0] + ins - (ph ? 4 : 6) + (p.px || 0); p.y = r[1] + r[4] + (p.py || 0); p.r = p.q; if (Math.abs((d || 0) - p.r) > .2) p.sp = p.li = null; p.go = .28 + .5 * cl(Math.hypot((p.x - r[0] - r[2] / 2) / r[2], (p.y - r[1] - r[3] / 2) / r[3]) * 1.5, 0, 1); }));
      [[LA, lhA, key, R[0]], [LP, lhP, st, R[1]]].forEach(([e, a, b, r]) => { put(e, r[0], r[1], r[2], r[3]); e.style.pointerEvents = "none"; [a, b].forEach(q => q.style.pointerEvents = "auto"); put(a, ins, ph ? 13 : 15, r[2] - 2 * ins); put(b, ins, r[3] - r[5] - (ph ? 2 : 1), r[2] - 2 * ins, r[5] - (ph ? 4 : 8)); });
      lhP.style.width = "auto";
      names.innerHTML = ""; P.forEach(p => { p.tg = null; if (p.tag) { const t = el("div", K + "-l " + (p.ok ? "a" : "w"), p.tag.ls.map(q => `<span>${esc(q)}</span>`).join(""), names); t.style.left = p.x + "px"; t.style.top = p.y + p.tag.y + "px"; t.style.width = p.tag.w + "px"; t.style.height = p.tag.h + "px"; p.tg = t; p.nm = 1; } letter(p); if (p.tag && p.lab) { const fs = p.lab.ls.length ? Math.round(cl(p.r * H0 * .56, 15, 26)) : p.lab.fs; p.lab = { ls: [], fs, w: tw(p.amt.toFixed(1) + "M", `600 ${fs}px ${MZ}`) }; } if (!p.lab) { p.el = null; return; } const e = p.el = el("div", K + "-n", `<b style="font-size:${p.lab.fs}px;line-height:${Math.round(p.lab.fs * .74)}px">${p.amt.toFixed(1)}M</b>${p.lab.ls.length ? `<span style="padding-top:3px"></span>` + p.lab.ls.map(t => `<span>${esc(t)}</span>`).join("") : ""}`, names); e.style.left = p.x + "px"; e.style.top = p.y + (p.lab.ls.length ? 0 : .5) + "px"; });
      put(hit, 0, R[0][1], w, R[1][1] + R[1][3] - R[0][1]); put(kb, R[0][0], R[0][1], full, R[1][1] + R[1][3] - R[0][1]);
      // the foot of the page
      const say = `Each rosette is one project; its area is <b>its DF amount</b>. On the bars, one flower is ${step.toLocaleString("en-US")}M.`; cap.innerHTML = say; const cb = Math.max(4, D.carry / S1 * bw); L.cb = cb;
      if (ph) { L.fy = y + 18; carry.querySelector(".v span").innerHTML = `${pl(D.carryN)} from prior FY,<br>not this year's budget`; put(carry, bx, L.fy + 18); put(pcd, bx + bw * .62, L.fy + 18); cap.style.textAlign = ""; cap.hidden = false; put(cap, bx, L.fy + 100, bw); L.sx = bx + bw * .62; H = L.fy + 100 + 17 * 3 + 24; }
      else { // one line of the page when it fits: the band and its figure, the seals and theirs; else each figure under its own mark
        const cw = carry.offsetWidth, pw = pcd.offsetWidth, seals = D.pcd <= 20, room = R[0][2] + gut; L.pp = D.pcd > 12 ? 18 : 22; let sw = seals ? D.pcd * L.pp : 0; const row = cb + 14 + cw + 34 + sw + 12 + pw <= bw;
        if (row) { L.fy = y + 26; L.sx = Math.min(bx + bw - pw - 12 - sw, Math.max(bx + cb + 14 + cw + 34, bx + ox + room + 6)); put(carry, bx + cb + 14, L.fy - 14); put(pcd, L.sx + sw + (sw ? 12 : 0), L.fy - 14); L.over = false; H = L.fy + 32 + 26; }
        else { L.fy = y + 19; const need = Math.max(cb < bw * .62 ? cb + 6 : 0, cw) + 36, x2 = bx + need < bx + ox + room + 6 ? bx + ox + room + 6 : bx + need; put(carry, bx, L.fy + 21); L.sx = x2; put(pcd, x2, L.fy + 21); L.over = cb > x2 - bx - 12; H = L.fy + 68 + 22; }
        // what a rosette is, said at the head of the waiting leaf
        const hw = lhP.offsetWidth, free = R[1][2] - 2 * ins - hw - 24; cap.style.textAlign = "right"; cap.hidden = free < 150; cap.innerHTML = `Each rosette is one project,<br>its area is <b>its DF amount</b>`; put(cap, R[1][0] + R[1][2] - ins - Math.min(free, 230), R[1][1] + 22, Math.min(free, 230)); }
      box.style.height = H + "px"; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + "px"; cv.style.height = H + "px";
      LD = ph ? 1.25 : DPR; LS = ph ? 260 : 460; lamp.width = lamp.height = LS * LD; lamp.style.width = lamp.style.height = LS + "px"; page = lit = null; todo = [...P].sort((a, b) => b.r - a.r); dirty = 1;
    }

    /* ---------- painting ---------- */
    let page = null, lit = null, todo = [], LS = 470; let LD = 1.5;
    const layer = (w, h, d) => { const k = document.createElement("canvas"); k.width = Math.max(1, Math.round(w * d)); k.height = Math.max(1, Math.round(h * d)); const x = k.getContext("2d"); x.scale(d, d); return [k, x]; };
    function bake(p) { const e = p.r + Math.min(16, p.r * .3) + 12, d = DPR; const [k, x] = layer(2 * e, 2 * e, d); x.translate(e, e); p.dpr = d; rosette(x, p); p.sp = k; p.e = e; }
    const flower = {}; // the rule's repeating flower, by pigment
    function motif(c, s) {
      const id = c + s; if (flower[id]) return flower[id]; const [k, x] = layer(s, s, 2), r = s / 2; x.translate(r, r); const P1 = petals(8, 0, r * .2, r * .92, r * .25), P2 = petals(8, 0, r * .2, r * .92, r * .25, true), f = (p, v) => { x.fillStyle = v; x.fill(p); }, t = (p, v, w) => { x.strokeStyle = v; x.lineWidth = w; x.stroke(p); };
      if (c === "paid") { t(P1, "rgba(90,58,4,.8)", 1.5); f(P1, "#F9E7AC"); f(P2, "rgba(150,102,20,.5)"); f(ringP(0, r * .2), "#8A5F12"); }
      else if (c === "unp") { f(P1, "#F4FBF3"); f(P2, "rgba(20,96,104,.4)"); t(P1, "rgba(10,70,78,.6)", .8); f(ringP(0, r * .22), "#E3B954"); }
      else if (c === "appr") { f(P1, "#EBC974"); f(P2, "rgba(120,80,10,.42)"); t(P1, "rgba(8,46,28,.65)", .8); f(ringP(0, r * .22), "#FFF3CF"); }
      else if (c === "apr") { f(P1, "#EBC974"); f(ringP(0, r * .22), "#17523A"); }
      else if (c === "wait") { t(P1, "rgba(150,86,31,.85)", .9); t(ringP(0, r * .2), "rgba(150,86,31,.8)", .8); }
      else if (c === "sug") { f(P1, "#EDEBF0"); f(P2, "rgba(60,56,84,.35)"); f(ringP(0, r * .22), "#4A4663"); }
      else if (c === "dfb") { f(P1, "rgba(246,223,156,.85)"); f(ringP(0, r * .2), "#17256A"); }
      return flower[id] = k;
    }
    // a stretch of the rule
    function cell(g, x0, x1, y, h, k) {
      const w = x1 - x0; if (w < .4) return; g.save(); g.beginPath(); g.rect(x0, y, w, h); g.clip(); const q = g.createLinearGradient(0, y, 0, y + h);
      const C = { paid: ["#F6DF98", "#D9AE4E", "#B9882B"], unp: ["#63BDBE", "#3C9FA5", "#23838B"], appr: ["#3E8B63", "#2B7550", "#1C5B40"], apr: ["#3E8B63", "#2B7550", "#1C5B40"], wait: ["#FFFAED", "#FAF1DD", "#F1E5CA"], su: ["#F7EFDC", "#F5ECD7", "#EFE4CB"], dfb: ["#2E44A6", "#1F3088", "#152262"], sug: ["#7C7893", "#5F5B78", "#48445F"] }[k];
      q.addColorStop(0, C[0]); q.addColorStop(.5, C[1]); q.addColorStop(1, C[2]); g.fillStyle = q; g.fillRect(x0, y, w, h);
      if (k === "paid") { const s = g.createLinearGradient(x0, 0, x0 + Math.max(60, w), 0); [0, .18, .34, .55, .72, .9, 1].forEach((o, i) => s.addColorStop(o, i % 2 ? "rgba(255,250,225,.55)" : "rgba(150,100,16,.12)")); g.fillStyle = s; g.fillRect(x0, y, w, h); }
      const u = step / S1 * L.bw, s = Math.min(h - 4, u - 2, 27); if (k !== "su") for (let i = Math.floor((x0 - L.bx) / u); i * u < x1 - L.bx; i++) g.drawImage(motif(k, s), L.bx + (i + .5) * u - s / 2, y + (h - s) / 2, s, s);
      else { g.strokeStyle = "rgba(85,83,106,.34)"; g.lineWidth = .8; g.beginPath(); for (let i = 1; i < 5; i++) { const yy = y + h * i / 5; g.moveTo(x0, yy); g.lineTo(x1, yy); } g.stroke(); }
      if (k !== "su" && k !== "wait" && w > 4) { g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(x0, y, w, Math.max(1, h * .1)); g.fillStyle = "rgba(0,0,20,.14)"; g.fillRect(x0, y + h - h * .1, w, h * .1); }
      g.restore();
    }
    const leaf = (g, y, a, b) => { const q = g.createLinearGradient(a, 0, b, 0); [[0, "#A27A1E"], [.1, "#F2D58A"], [.22, "#C99A2E"], [.38, "#EBCB7A"], [.5, "#A27A1E"], [.66, "#F6DF9C"], [.8, "#BC8D2A"], [.92, "#EBCB7A"], [1, "#A27A1E"]].forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    // a triple rule: lapis, gold between ink lines, vermilion
    function jadval(g, x, y, w, h, o) { const r = (i, c, t) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(x + i, y + i, w - 2 * i, h - 2 * i); }; const [a, b, t, d] = o; r(a, "rgba(23,37,106,.8)", 1); r(b, "#5E420C", t + 1.2); r(b, leaf(g, 0, x, x + w), t); if (d) r(d, "rgba(178,58,38,.8)", 1); }
    function corner(g, x, y, s, fx, fy, gold) { // a small lachak
      g.save(); g.translate(x, y); g.scale(fx, fy); const lob = q => { const p = new Path2D(); p.moveTo(0, 0); for (let i = 0; i <= 36; i++) { const a = Math.PI / 2 * i / 36, u = (a / (Math.PI / 6)) % 1; p.lineTo(...at(q * (.84 + .16 * Math.pow(Math.sin(Math.PI * u), .7)), a)); } p.closePath(); return p; }, pt = new Path2D(); for (const d of [15, 45, 75]) petal(pt, d * Math.PI / 180, s * .36, s * .78, s * .12);
      if (gold) { g.fillStyle = "#0F1A5A"; g.fill(lob(s)); g.strokeStyle = "#5E420C"; g.lineWidth = 2.6; g.stroke(lob(s)); g.strokeStyle = "#EBCB7A"; g.lineWidth = 1.4; g.stroke(lob(s)); const q = g.createLinearGradient(0, 0, s, s); q.addColorStop(0, "#FBE6A2"); q.addColorStop(.6, "#C08F2E"); q.addColorStop(1, "#E9C770"); g.fillStyle = q; g.fill(pt); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * .3, 0, Math.PI / 2); g.closePath(); g.fill(); g.strokeStyle = "#5E420C"; g.lineWidth = .7; g.stroke(); }
      else { g.strokeStyle = "rgba(150,86,31,.75)"; g.lineWidth = 1; g.stroke(lob(s)); g.lineWidth = .7; g.stroke(pt); g.beginPath(); g.arc(0, 0, s * .3, 0, Math.PI / 2); g.stroke(); g.strokeStyle = "rgba(150,86,31,.3)"; g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(0, 0); g.lineTo(...at(s * .96, i * Math.PI / 12)); } g.stroke(); }
      g.restore();
    }
    function paper(g, x, y, w, h) { const q = g.createRadialGradient(x + w * .4, y, 0, x + w * .4, y, Math.max(w, h)); q.addColorStop(0, "#FDF8EB"); q.addColorStop(.6, "#F8F1E0"); q.addColorStop(1, "#F1E6CE"); g.fillStyle = q; g.fillRect(x, y, w, h); g.save(); g.globalAlpha = .32; g.fillStyle = g.createPattern(grain(), "repeat"); g.fillRect(x, y, w, h); g.restore(); }
    function paintPage() {
      const [k, g] = layer(W, H, DPR); paper(g, 0, 0, W, H); const { ph, R } = L;
      // the frame of the whole page
      jadval(g, 0, 0, W, H, ph ? [4.5, 8, 2, 12] : [6.5, 11.5, 3, 16.5]);
      const u = ph ? 48 : 60;
      R.forEach(([x, y, w, h, hd, ft], i) => {
        g.save(); g.shadowColor = "rgba(70,50,14,.4)"; g.shadowBlur = 14 * DPR; g.shadowOffsetY = 4 * DPR; g.fillStyle = i ? "#FBF5E6" : "#16236A"; g.fillRect(x, y, w, h); g.restore();
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        if (!i) { const q = g.createRadialGradient(x + w * .5, y + h * .5, 20, x + w * .5, y + h * .5, w * .66); q.addColorStop(0, "#2A3E9E"); q.addColorStop(.5, "#1C2C80"); q.addColorStop(1, "#111B58"); g.fillStyle = q; g.fillRect(x, y, w, h);
          // the mottling of ground lazurite
          let s = 5; const rn = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; for (let n = 0; n < w * h / 5200; n++) { const a = x + rn() * w, b = y + rn() * h, r = 14 + rn() * 46, z = g.createRadialGradient(a, b, 0, a, b, r), lt = rn() > .5; z.addColorStop(0, lt ? "rgba(86,120,220,.10)" : "rgba(4,8,44,.14)"); z.addColorStop(1, "rgba(20,30,100,0)"); g.fillStyle = z; g.fillRect(a - r, b - r, 2 * r, 2 * r); }
          g.globalAlpha = .7; g.fillStyle = g.createPattern(grain(), "repeat"); g.fillRect(x, y, w, h); g.globalAlpha = 1; }
        else { paper(g, x, y, w, h); }
        const [l, f, q, o] = R[i].vine = scrolls(w - 20, h - hd - ft + 6, u); g.save(); g.beginPath(); g.rect(x + 9.4, y + hd, w - 18.8, h - hd - ft); g.clip(); g.translate(x + 10, y + hd - 3); g.lineCap = "round";
        if (!i) { g.strokeStyle = "#9C7D3F"; g.lineWidth = 1; g.stroke(l); g.fillStyle = "#B08C46"; g.fill(f); g.fillStyle = "#EFE2BE"; g.fill(q); g.strokeStyle = "#8A6A2C"; g.lineWidth = .5; g.stroke(q); g.fillStyle = "#B23A26"; g.fill(o); } else { g.strokeStyle = "rgba(150,86,31,.17)"; g.lineWidth = .8; g.stroke(l); g.stroke(f); g.stroke(q); } g.restore();
        // the heading and the foot of the leaf are ruled off
        const rl = yy => { g.fillStyle = i ? "rgba(23,37,106,.4)" : "#5E420C"; g.fillRect(x + 8, yy - (i ? 1.5 : 1.6), w - 16, i ? 1 : 3.2); g.fillStyle = i ? "rgba(178,120,38,.75)" : leaf(g, 0, x, x + w); g.fillRect(x + 8, yy + (i ? 1.5 : -1), w - 16, i ? 1 : 2); };
        g.fillStyle = i ? "#FCF7EA" : "#131E62"; g.fillRect(x + 8, y + 8, w - 16, hd - 9); g.fillRect(x + 8, y + h - ft + 1, w - 16, ft - 9); rl(y + hd - 1); rl(y + h - ft + 1);
        const cs = ph ? 22 : 34; [[x + 9, y + hd + 1, 1, 1], [x + w - 9, y + hd + 1, -1, 1], [x + 9, y + h - ft - 1, 1, -1], [x + w - 9, y + h - ft - 1, -1, -1]].forEach(z => corner(g, z[0], z[1], cs, z[2], z[3], !i));
        jadval(g, x, y, w, h, i ? [1, 5, 1.4, 0] : [.5, 5, 3.4, 9]); g.restore();
      });
      // the fold of the book between the two leaves
      if (!ph) { const x = R[1][0] - 9, y = R[0][1], h = R[0][3], q = g.createLinearGradient(x - 9, 0, x + 26, 0); q.addColorStop(0, "rgba(70,48,12,0)"); q.addColorStop(.26, "rgba(70,48,12,.34)"); q.addColorStop(.5, "rgba(70,48,12,.10)"); q.addColorStop(1, "rgba(70,48,12,0)"); g.fillStyle = q; g.fillRect(x - 9, y - 4, 35, h + 8); }
      // the foot: carry forward on the same scale in old silver, the PCDs as seals
      { const y = L.fy, cb = L.cb, h = ph ? 11 : 16; g.save(); g.shadowColor = "rgba(60,50,40,.4)"; g.shadowBlur = 5 * DPR; g.shadowOffsetY = 2 * DPR; g.fillStyle = "#2F2C45"; g.fillRect(L.bx - 4, y - 1.6, cb + 8, h + 3.2); g.restore(); const q = g.createLinearGradient(L.bx, 0, L.bx + Math.max(cb, 90), 0); ["#8F8C9C", "#E9E7EC", "#A5A2B0", "#D3D1D9", "#83808F", "#DAD8DF", "#9693A2"].forEach((c, i) => q.addColorStop(i / 6, c)); g.fillStyle = q; g.fillRect(L.bx - 3.2, y - .8, cb + 6.4, h + 1.6); g.fillStyle = "#2F2C45"; g.fillRect(L.bx - .7, y + 1.3, cb + 1.4, h - 2.6); cell(g, L.bx, L.bx + cb, y + 2, h - 4, "sug");
        if (D.pcd <= 20 && !L.over && !(ph && L.bx + cb + 10 > L.sx)) for (let i = 0; i < D.pcd; i++) { const per = ph ? Math.min(16, (L.bx + L.bw - L.sx) / D.pcd) : L.pp; g.save(); g.translate(L.sx + per / 2 - 1 + i * per, y + (ph ? 5.5 : 8)); rosette(g, { r: Math.min(ph ? 7.5 : 9.8, per / 2 - (ph ? .5 : 1.2)), ok: 1, fa: 1, fr: 1, fp: 1, dpr: DPR }); g.restore(); } }
      page = k;
    }
    // what the lamp can light: the gold of the vines and of every rosette
    function* paintLit() {
      const y0 = L.R[0][1] - 4, h = L.R[1][1] + L.R[1][3] - y0 + 8, [k, g] = layer(W, h, LD); L.ly = y0; g.translate(0, -y0); g.lineCap = "round";
      L.R.forEach(([x, y, w, hh, hd, ft], i) => { g.save(); g.beginPath(); g.rect(x + 9, y + hd + 2, w - 18, hh - hd - ft - 4); g.clip(); g.translate(x + 10, y + hd - 3); const [l, f, q] = L.R[i].vine; if (!i) { g.strokeStyle = "rgba(255,232,168,.95)"; g.lineWidth = 1.15; g.stroke(l); g.fillStyle = "rgba(255,236,178,.95)"; g.fill(f); g.fillStyle = "#FFFBE8"; g.fill(q); } else { g.strokeStyle = "rgba(196,142,36,.6)"; g.lineWidth = .9; g.stroke(l); g.stroke(f); g.stroke(q); } g.restore(); }); yield;
      let n = 0; for (const p of P) { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.globalCompositeOperation = "source-over"; g.translate(p.x, p.y); rosette(g, p, 1); g.restore(); if (++n % 10 === 0) yield; }
      lit = k;
    }
    let litJob = null;

    /* ---------- state ---------- */
    let hot = null, prev = null, held = null, e = 1, hov = null, raf = 0, vis = false, dead = false, last = 0, t0 = 0, dirty = 1, now = 0, odd = 0, focusP = null, touch = false; const ENT = 1.75;
    const lp = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0, moved: -9 };
    const range = (k, p) => k && HOT[k] ? HOT[k](p) : FULL;
    function setHot(k) {
      if (k === hot) return; prev = hot; hot = k; e = reduced ? 1 : 0; head.innerHTML = SAY[k || "rest"]; dirty = 1;
      box.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
      P.forEach(p => { const v = range(k, p) ? 1 : p.ok ? 0 : .35; if (p.el) p.el.style.opacity = v; if (p.tg) p.tg.style.opacity = range(k, p) ? 1 : 0; }); wake();
    }
    const TIP = p => { const row = (c, t, v) => v > E ? `<dt><i style="--c:${c}"></i>${t}</dt><dd>${F(v)}</dd>` : "", d = [row(PIG.paid[1], "Paid", p.paid), row(PIG.unp[1], "Released, to be paid", p.rel - p.paid), p.ok ? row(PIG.appr[1], "Approved, to be released", p.ap - p.rel) : ""].join(""); return `<b>${esc(p.name)}</b>${STAGE[p.s] || ""} · DF ${F(p.df)}${p.ok ? ` · approved ${F(p.ap)}` : p.rel > 0 ? ", released before approval" : ""}${d ? `<dl>${d}</dl>` : ""}<button type="button">Open project</button>`; };
    function setHov(p, byTouch) {
      if (p === hov && !byTouch) return; hov = p; hit.classList.toggle("pt", !!p); halo.classList.toggle("on", !!p); if (p) { const r = p.r + (p.r > 20 ? 3 : 2); halo.classList.toggle("l", !!p.ok); halo.style.width = halo.style.height = 2 * r + "px"; halo.style.transform = `translate3d(${(p.x - r).toFixed(1)}px,${(p.y - r).toFixed(1)}px,0)`; } wake(); if (!p) { tip.classList.remove("on", "touch"); return; }
      tip.innerHTML = TIP(p); tip.classList.toggle("touch", !!byTouch); tip.querySelector("button").onclick = () => openProject(p.n); const w = tip.offsetWidth, h = tip.offsetHeight; let x = p.x + p.r + 14, y = p.y - h / 2; if (x + w > W - 14) x = p.x - p.r - 14 - w; if (x < 14) { x = cl(p.x - w / 2, 14, W - w - 14); y = p.y - p.r - h - 12; if (y < 10) y = p.y + p.r + 12; }
      tip.style.transform = `translate(${Math.round(x)}px,${Math.round(cl(y, 10, H - h - 14))}px)`; tip.classList.add("on");
    }
    const pick = (x, y, slack) => { let b = null, m = slack; for (const p of P) { const d = p.tag && Math.abs(p.x - x) < p.tag.w / 2 && y > p.y && y < p.y + p.tag.y + p.tag.h ? 0 : Math.hypot(p.x - x, p.y - y) - p.r; if (d < m) { m = d; b = p; } } return b; };
    const pos = ev => { const r = box.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    on(box, "pointermove", ev => { if (ev.pointerType === "touch") return; const [x, y] = pos(ev); lp.tx = x; lp.ty = y; lp.moved = now; wake(); });
    on(hit, "pointermove", ev => { if (ev.pointerType !== "touch") setHov(pick(...pos(ev), 3)); });
    on(hit, "pointerleave", ev => { if (ev.pointerType !== "touch") setHov(null); });
    on(hit, "click", ev => { const [x, y] = pos(ev), p = pick(x, y, touch ? 20 : 3); if (touch) { lp.tx = x; lp.ty = y; lp.moved = now; if (held) { held = null; go.hidden = true; setHot(null); } p === hov ? setHov(null) : setHov(p, true); } else if (p) openProject(p.n); });
    on(box, "pointerdown", ev => { touch = ev.pointerType === "touch"; }, { capture: true });
    on(box, "pointerover", ev => { if (ev.pointerType === "touch") return; const b = ev.target.closest?.("[data-k]"); setHot(b ? b.dataset.k : held); });
    on(box, "pointerleave", ev => { if (ev.pointerType !== "touch") { setHot(held); setHov(null); } });
    on(box, "focusin", ev => { if (touch) return; const b = ev.target.closest?.("[data-k]"); if (b && b.matches(":focus-visible")) setHot(b.dataset.k); });
    on(box, "focusout", ev => { if (!touch && ev.target.closest?.("[data-k]")) setHot(held); });
    on(box, "click", ev => { const b = ev.target.closest?.("[data-k]"); if (!b) return; const k = b.dataset.k; if (!touch) { openList(LIST(k)); return; } setHov(null); held = held === k ? null : k; setHot(held); go.hidden = !held; cap.style.visibility = ""; if (held) { // where it covers no figure: beside Payments made, on the open field of a leaf, or over the note at the foot
      const [A, Z] = L.R, wd = 128, end = W - L.pad - wd; let x = end, y = L.ph ? L.ry + 4 * L.rh + 4 : L.ty; if (lhA.contains(b)) { x = A[0] + A[2] / 2 - wd / 2; y = A[1] + A[4] + 10; } else if (lhP.contains(b)) { x = Z[0] + Z[2] / 2 - wd / 2; y = Z[1] + Z[4] + 10; } else if (st.contains(b)) { x = Z[0] + Z[2] / 2 - wd / 2; y = Z[1] + Z[3] - Z[5] - 54; } else if (b === carry || b === pcd) { x = L.ph ? L.pad : W - L.pad - wd; y = L.ph ? parseFloat(cap.style.top) : L.fy - 18; if (L.ph) cap.style.visibility = "hidden"; }
      go.style.cssText = `left:${x}px;top:${y}px;width:${wd}px;text-align:center`; } });
    on(go, "click", () => held && openList(LIST(held)));
    const order = () => [...AP, ...AW];
    on(kb, "focus", () => { if (!touch && kb.matches(":focus-visible")) { focusP = focusP || order()[0]; setHov(focusP); } }); on(kb, "blur", () => setHov(null));
    kb.addEventListener("keydown", ev => { const k = ev.key, d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (k === "Enter" || k === " ") { ev.preventDefault(); if (hov) openProject(hov.n); } else if (d && hov) { ev.preventDefault(); let b = null, m = 1e9; for (const p of P) { if (p === hov) continue; const x = p.x - hov.x, y = p.y - hov.y, f = x * d[0] + y * d[1], s = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (f <= 1) continue; const q = f + s * 2.2; if (q < m) { m = q; b = p; } } if (b) { focusP = b; setHov(b); } } else if (k === "Escape") setHov(null); }, { signal: ac.signal });

    /* ---------- a frame ---------- */
    function drawRule(g, k, pv) {
      const a = (x0, x1, q) => { const f = key => { if (!key || !IV[key] && !/udgeted/.test(key)) return key && (key === "carry" || key === "pcd" || key.length === 2 && key !== "su" && key !== "df") ? .35 : 1; const iv = IV[/udgeted/.test(key) ? "approved" : key]; return x0 >= iv[0] - .01 && x1 <= iv[1] + .01 ? 1 : .28; }; return lerp(f(pv), f(k), e); };
      if (L.ph) { ROW.forEach(([ka, kb2, s], i) => { const y = L.ry + i * L.rh + 42.5, x1 = X(s[s.length - 1][1]), on1 = q => !q || q === ka || q === kb2 ? 1 : .35, al = lerp(on1(pv), on1(k), e), en = reduced ? 1 : out3((t0 - i * .09) / .9); if (x1 - L.bx < .5) return; g.save(); g.globalAlpha = al; g.beginPath(); g.rect(0, y - 3, L.bx + L.bw * en + 3, L.bh + 6); g.clip(); g.fillStyle = "#5E420C"; g.fillRect(L.bx - 2, y - 2, x1 - L.bx + 4, L.bh + 4); g.fillStyle = leaf(g, 0, L.bx, L.bx + L.bw); g.fillRect(L.bx - 1.3, y - 1.3, x1 - L.bx + 2.6, L.bh + 2.6); s.forEach(([u, v, c2], j) => { cell(g, X(u), X(v), y, L.bh, c2); if (j && X(v) - X(u) > 1) { g.fillStyle = "#5E420C"; g.fillRect(X(u) - 1, y, 2, L.bh); } }); g.restore(); }); return; }
      const { bx, bw, by, bh } = L, x1 = X(T1), en = reduced ? 1 : out3(t0 / 1.05); g.save(); g.beginPath(); g.rect(0, by - 8, bx + bw * en + 6, bh + 44); g.clip();
      // rails of burnished gold
      g.save(); g.shadowColor = "rgba(70,50,14,.45)"; g.shadowBlur = 7 * DPR; g.shadowOffsetY = 3 * DPR; g.fillStyle = "#17256A"; g.fillRect(bx - 5.5, by - 1.5, x1 - bx + 11, bh + 3); g.restore(); g.fillStyle = leaf(g, 0, bx, x1); g.fillRect(bx - 4.5, by - .5, x1 - bx + 9, bh + 1); g.fillStyle = "#5E420C"; g.fillRect(bx - .8, by + 3.2, x1 - bx + 1.6, bh - 6.4);
      for (const [u, v, c2] of PC) { g.globalAlpha = 1; g.fillStyle = "#F8F1E0"; g.fillRect(X(u), by + 4, X(v) - X(u), bh - 8); g.globalAlpha = a(u, v, c2); cell(g, X(u), X(v), by + 4, bh - 8, c2); } g.globalAlpha = 1;
      for (const [u] of PC.slice(1)) { const x = X(u); g.fillStyle = "#4A3206"; g.fillRect(x - 1.8, by, 3.6, bh); g.fillStyle = "#F6DF9C"; g.fillRect(x - .9, by, 1.8, bh); }
      // graduations: one tick a flower, a figure at every round step
      const u = step, lab = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(s => s % step === 0 && s / S1 * bw >= 80) || step * 10; g.strokeStyle = "rgba(94,66,12,.75)"; g.lineWidth = 1; g.beginPath(); for (let v = 0; v <= T1 + E; v += u) { const x = Math.round(X(v)) + .5; g.moveTo(x, by + bh + 2); g.lineTo(x, by + bh + (Math.abs(v / lab - Math.round(v / lab)) < 1e-6 ? 8 : 5)); } g.stroke(); g.font = `500 12px 'Alegreya Sans',sans-serif`; g.fillStyle = MUTE; g.textBaseline = "alphabetic"; try { g.fontVariantCaps = "normal"; } catch { /* old */ }
      for (let v = lab, z; v <= T1; v += lab) { let x = X(v); const o = stems.find(o => !o.up && Math.abs(x - o.at) < 19); if (o) { if (Math.abs(x - o.at) < 12) continue; x = o.at + Math.sign(x - o.at) * 19; } z = `600 14px ${MZ}`; g.font = z; g.textAlign = "center"; g.fillText(v.toLocaleString("en-US") + "M", x, by + bh + 18); }
      g.restore();
      const al = reduced ? 1 : ss((t0 - .5) / .5); for (const o of stems) { const up = o.up, y0 = up ? by - 1 : by + bh + 2, a0 = Math.round(up ? o.a : o.at) + .5, sx = Math.round(o.sx) + .5, x = Math.abs(sx - a0) < 3 ? a0 : sx, y1 = up ? L.ty + 3 : by + bh + 29; g.globalAlpha = al * (k && k !== o.k ? .45 : 1); g.strokeStyle = "#5E420C"; g.lineWidth = 1; g.beginPath(); g.moveTo(a0, y0); if (Math.abs(x - a0) > 1) { const ym = up ? by - 7 : by + bh + 22.5; g.lineTo(a0, ym); g.lineTo(x, ym); } g.lineTo(x, y1); g.stroke(); g.save(); g.translate(a0, up ? by - 1 : by + bh + 2); g.rotate(Math.PI / 4); g.fillStyle = "#C99A2E"; g.fillRect(-2.6, -2.6, 5.2, 5.2); g.strokeRect(-2.6, -2.6, 5.2, 5.2); g.restore(); } g.globalAlpha = 1;
    }
    const clipZone = (g, p, z) => { const c2 = p["z" + z[0] + "_" + z[1]] ??= zone(p.r, z[0], z[1], nPet(p.r)); g.clip(c2, "evenodd"); };
    function draw() {
      const g = G, d = DPR; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      if (!page) paintPage();
      const intro = !reduced && t0 < ENT; g.drawImage(page, 0, 0);
      if (intro) { // the pigment of the two leaves spreads outward from the fold
        const q = ss(t0 / .75); if (q < 1) { g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = "#F8F1E0"; const [a, b] = L.R; if (!L.ph) { const veil = (x0, x1, y, h) => { const z = g.createLinearGradient(x0, 0, x1, 0); z.addColorStop(0, "rgba(248,241,224,1)"); z.addColorStop(1, "rgba(248,241,224,0)"); return z; }, m = 160, xa = a[0] + a[2] * (1 - q), xb = b[0] + b[2] * q, y = a[1] - 6, h = a[3] + 24; g.fillRect(a[0] - 8, y, Math.max(0, xa - a[0] + 8 - m), h); g.fillStyle = veil(xa - m, xa); g.fillRect(Math.max(a[0] - 8, xa - m), y, xa - Math.max(a[0] - 8, xa - m), h); g.fillStyle = "#F8F1E0"; g.fillRect(xb + m, y, Math.max(0, b[0] + b[2] + 8 - xb - m), h); g.fillStyle = veil(xb + m, xb); g.fillRect(xb, y, Math.min(m, b[0] + b[2] + 8 - xb), h); } else { g.globalAlpha = 1 - q; g.fillRect(a[0] - 4, a[1] - 4, a[2] + 8, a[3] + 14); g.fillRect(b[0] - 4, b[1] - 4, b[2] + 8, b[3] + 14); g.globalAlpha = 1; } } }
      g.setTransform(d, 0, 0, d, 0, 0); drawRule(g, hot, prev);
      for (const p of P) {
        const u = intro ? (t0 - p.go) / .75 : 1; if (u <= 0) continue; const now1 = range(hot, p), was = range(prev, p), whole = z => z === FULL ? 1 : .26, w = lerp(whole(was), whole(now1), e);
        g.setTransform(d, 0, 0, d, p.x * d, p.y * d);
        if (!p.sp) { g.globalAlpha = .8; g.strokeStyle = p.ok ? "#E3BC62" : OCH; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, p.r, 0, TAU); g.stroke(); continue; }
        const im = () => g.drawImage(p.sp, -p.e, -p.e, 2 * p.e, 2 * p.e);
        if (u < 1) { // first the compass line, then the gold and the pigments from the heart outward
          const s = out3(u); g.globalAlpha = 1 - s * .6; g.strokeStyle = p.ok ? "#EBCB7A" : OCH; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, p.r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, u * 1.8)); g.stroke(); g.save(); g.beginPath(); g.arc(0, 0, Math.max(.1, (p.r + 12) * ss((u - .12) / .88)), 0, TAU); g.clip(); g.globalAlpha = 1; im(); g.restore(); continue; }
        if (w < .995 && p.r > 4) { g.globalAlpha = 1; g.fillStyle = p.ok ? "#1C2C80" : "#F9F2E1"; g.beginPath(); g.arc(0, 0, p.r - .5, 0, TAU); g.fill(); } g.globalAlpha = w; im(); if (w < .995) for (const [z, al] of [[now1, e], [was, 1 - e]]) if (z && z !== FULL && al > .01) { g.save(); clipZone(g, p, z); g.globalAlpha = al; im(); g.restore(); g.save(); g.beginPath(); g.arc(0, 0, p.r * H0 + .8, 0, TAU); g.clip(); g.globalAlpha = al; im(); g.restore(); }
      }
      g.globalAlpha = 1;
    }
    // the lamp: a pool of light that follows the hand, or wanders over the leaves by itself
    function drawLamp(dt) {
      if (!lit) return; const idle = now - lp.moved > 2.2, y0 = L.R[0][1], h = L.R[1][1] + L.R[1][3] - y0;
      if (idle) { const t = now * .11; lp.tx = W * (.5 + .42 * Math.sin(t)); lp.ty = y0 + h * (.5 + .3 * Math.sin(t * 2.3 + 1)); }
      const k = 1 - Math.exp(-dt * (idle ? .8 : 9)); lp.x += (lp.tx - lp.x) * k; lp.y += (lp.ty - lp.y) * k; lp.ta = idle ? .7 : .95; lp.a += (lp.ta - lp.a) * (1 - Math.exp(-dt * 2)); const S = LS, x = lp.x - S / 2, y = lp.y - S / 2, g = GL;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, S * LD, S * LD); g.drawImage(lit, -Math.round(x * LD), -Math.round((y - L.ly) * LD)); g.setTransform(LD, 0, 0, LD, 0, 0);
      g.globalCompositeOperation = "destination-in"; const q = lampG ??= (() => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, "rgba(0,0,0,1)"); r.addColorStop(.35, "rgba(0,0,0,.72)"); r.addColorStop(.7, "rgba(0,0,0,.2)"); r.addColorStop(1, "rgba(0,0,0,0)"); return r; })(); g.fillStyle = q; g.fillRect(0, 0, S, S);
      lamp.style.transform = `translate3d(${(Math.round(x * LD) / LD).toFixed(2)}px,${(Math.round(y * LD) / LD).toFixed(2)}px,0)`; lamp.style.opacity = (lp.a * (hot ? .25 : 1)).toFixed(3);
    }
    let lampG = null;
    function frame(ts) {
      raf = 0; if (dead || !vis) return; now = ts / 1000; const dt = last ? Math.min(.1, now - last) : .016; last = now; if (!W) return;
      if (todo.length) { const s = performance.now(); do bake(todo.shift()); while (todo.length && (reduced || performance.now() - s < (L.ph ? 6 : 9))); dirty = 1; }
      if (!reduced) { t0 += t0 === 0 ? .001 : dt; if (t0 < ENT + .3) names.style.opacity = ss((t0 - .95) / .5).toFixed(2); } else t0 = 9;
      if (e < 1) { e = Math.min(1, e + dt / .28); dirty = 1; } if (t0 < ENT + .1) dirty = 1;
      if (dirty) { dirty = 0; draw(); }
      if (reduced) { if (todo.length || dirty) wake(); return; }
      if (t0 > ENT && !todo.length) { if (!lit) { litJob = litJob || paintLit(); litJob.next(); if (lit) litJob = null; } else if (now - lp.moved < 2.2) drawLamp(dt); else if ((odd = (odd + 1) % (L.ph ? 4 : 3)) === 0) drawLamp(dt * 3); }
      wake();
    }
    const wake = () => { if (!raf && vis && !document.hidden && !dead) raf = requestAnimationFrame(frame); };

    const start = () => { layout(); lp.x = lp.tx = W * .4; lp.y = lp.ty = L.R ? L.R[0][1] + 150 : 0; };
    const relay = () => { litJob = null; lampG = null; for (const k in flower) delete flower[k]; P.forEach(p => { p.sp = null; for (const k in p) if (/^z[\d.]+_/.test(k)) delete p[k]; }); setHov(null); layout(); if (t0 > ENT) t0 = 9; wake(); };
    const ro = new ResizeObserver(() => { if (ready && Math.abs(root.clientWidth - W) > 1) relay(); }); ro.observe(root);
    const io = new IntersectionObserver(q => { vis = q[q.length - 1].isIntersecting; last = 0; wake(); }); io.observe(box);
    on(document, "visibilitychange", () => { last = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
    // the lettering is measured with the real faces: wait for them (briefly) before the page is laid out
    const FONTS = [`600 30px 'Markazi Text'`, `500 12px 'Alegreya Sans'`, `700 13px 'Alegreya Sans'`]; let ready = false;
    if (!document.fonts || FONTS.every(f => document.fonts.check(f))) { ready = true; start(); }
    else { box.style.height = (root.clientWidth < 900 ? 1200 : 760) + "px"; const got = Promise.all(FONTS.map(f => document.fonts.load(f).catch(() => 0))); Promise.race([got, new Promise(q => setTimeout(q, 1200))]).then(() => { if (dead) return; ready = true; start(); wake(); }); got.then(() => { if (!dead && ready && !FONTS.every(f => document.fonts.check(f))) relay(); }); }
    return { destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ac.abort(); box.remove(); P.forEach(p => p.sp = null); page = lit = null; }, setMode() { if (ready) relay(); } };
  }
};

export default PROJECTS;
