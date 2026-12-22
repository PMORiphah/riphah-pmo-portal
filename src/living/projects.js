const CONCEPTS = {};
// "Every project": the projects themselves are the picture. One canvas for the line and its light, one for the discs, HTML for text and controls.
// Every figure, count and sentence comes from D; every colour from the CSS variables of the host.
const K = "c-projects";
const CSS = `
.${K}{--hi:color-mix(in srgb,var(--ink) 9%,transparent);position:relative;width:100%;overflow:hidden;color:var(--ink);font-family:var(--sans,Inter,system-ui,sans-serif);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;
 background:radial-gradient(80% 62% at 22% 0%,color-mix(in srgb,var(--blue) 15%,transparent),transparent 72%),radial-gradient(64% 80% at 86% 66%,color-mix(in srgb,var(--teal) 9%,transparent),transparent 74%),linear-gradient(180deg,color-mix(in srgb,var(--surface) 94%,var(--blue)) 0%,var(--surface) 58%,color-mix(in srgb,var(--surface) 72%,var(--page)) 100%)}
.${K} canvas{position:absolute;left:0;top:0;display:block;touch-action:pan-y}
.${K}-glow{position:absolute;left:-260px;top:-260px;width:520px;height:520px;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(closest-side,color-mix(in srgb,var(--ink) 11%,transparent),transparent)}
.${K}.lt .${K}-glow{background:radial-gradient(closest-side,color-mix(in srgb,var(--blue) 15%,transparent),transparent)}
.${K} button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;border-radius:10px}
.${K}-f{position:absolute;padding:4px 9px 5px!important;margin:-4px 0 0!important;transition:background .2s;white-space:nowrap;min-height:44px}
.${K}-f:hover,.${K}-f[aria-pressed=true]{background:var(--hi)}
.${K}-f .n{display:block;font-size:13px;font-weight:600;line-height:17px}
.${K}-f .v{display:flex;align-items:center;gap:10px;line-height:33px}
.${K}-f .v b{font-weight:680;font-size:30px;letter-spacing:-.028em;color:var(--ink)}
.${K}-f .s{font-size:12.5px;line-height:15px;color:var(--soft);font-weight:450}
.${K}-f.lo .v{display:block;line-height:26px}.${K}-f.lo .v b{font-size:22px}
.${K}-f.lo .s{display:block}
@keyframes ${K}-in{from{opacity:0}to{opacity:1}}.${K}:not(.ph) .${K}-f.lo,.${K}-cut{animation:${K}-in .6s .75s both}
.${K}-cut{position:absolute;padding:4px 9px 5px!important;margin:-4px 0 0!important;font-size:12.5px!important;line-height:15px!important;color:var(--soft)!important;min-height:44px;white-space:nowrap}.${K}-cut:hover{background:var(--hi)}
.${K}-cut b{display:block;color:var(--ink);font-weight:640;font-size:16px;line-height:20px;letter-spacing:-.01em}
.${K}-t{position:absolute;opacity:0;transform:translateY(6px);transition:opacity .45s,transform .6s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.${K}-t.in{opacity:1;transform:none;pointer-events:auto}
.${K}-t>.b{display:block;padding:2px 8px 4px!important;margin:-2px 0 0 -8px!important;min-height:44px}
.${K}-t>button.b:hover{background:var(--hi)}
.${K}-t .h{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px}
.${K}-t .h i{font:600 20px/25px var(--serif,Fraunces,Georgia,serif);font-style:normal}
.${K}-t .h b{font-size:20px;line-height:25px;font-weight:660;letter-spacing:-.02em;white-space:nowrap}
.${K}-t .s{display:block;font-size:12.5px;line-height:17px;color:var(--soft)}
.${K}-t.dim .h i,.${K}-t.dim .h b{font-size:16px;line-height:22px;color:var(--soft)}
.${K}-t.sm .h i{font-size:16.5px;line-height:21px}.${K}-t.sm .h b{font-size:18px;line-height:22px}
.${K}-bt{position:absolute;display:flex;gap:4px}
.${K}-bt button{padding:4px 9px!important;min-height:44px;font-size:12.5px;line-height:17px;color:var(--soft);white-space:nowrap}
.${K}-bt button b{display:block;font-size:16px;line-height:20px;color:var(--ink);font-weight:640;letter-spacing:-.01em}
.${K}-bt button:hover,.${K}-bt button[aria-pressed=true]{background:var(--hi)}
.${K}-bt .st{align-self:center;padding:0 12px!important;min-width:44px;border:1px solid color-mix(in srgb,var(--amberT) 55%,transparent)!important;border-radius:999px!important;color:var(--amberT);font-weight:600}
.${K}-ft{position:absolute;left:0;right:0;bottom:0;border-top:1px solid var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}
.${K}-r{position:absolute;top:0;padding:0!important;height:100%;border-radius:0!important;white-space:nowrap;display:flex;flex-direction:column;align-items:flex-start}
.${K}-r .n{display:block;font-size:13px;font-weight:600;line-height:17px;color:var(--goldT)}
.${K}-r .v{display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--soft);line-height:15px}
.${K}-r .v b{font-size:24px;line-height:30px;font-weight:680;letter-spacing:-.02em;color:var(--ink)}
.${K}-r .hb,.${K}-r .sl{height:10px;margin:12px 0 7px;flex:none}
.${K}-r .hb{display:block;border-radius:5px;border:1px solid var(--goldT);background:repeating-linear-gradient(115deg,color-mix(in srgb,var(--goldT) 80%,transparent) 0 1px,transparent 1px 6px)}
.${K}-r .sl{display:flex;gap:5px}.${K}-r .sl u{width:10px;height:10px;flex:none;border-radius:50%;border:1.5px solid var(--ink);background:radial-gradient(circle,var(--tealT) 0 2.4px,transparent 3px)}
.${K}-k{white-space:nowrap;color:var(--ink);font-weight:550}.${K}-k:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--k);margin:0 5px 0 2px;box-shadow:0 0 0 1px color-mix(in srgb,var(--ink) 30%,transparent)}
.${K}-r:hover .n,.${K}-r[aria-pressed=true] .n{text-decoration:underline;text-underline-offset:3px}
.${K}-c{position:absolute;display:flex;align-items:center;gap:16px}
.${K}-c p{margin:0;font-size:13.5px;line-height:18.5px;color:var(--soft);flex:1;text-wrap:pretty}
.${K}-go{flex:none;min-height:44px;padding:0 16px!important;border-radius:999px!important;border:1px solid var(--goldT)!important;font-weight:600!important;font-size:13.5px!important;color:var(--goldT)!important;transition:background .2s}
.${K}-go:hover{background:color-mix(in srgb,var(--gold) 15%,transparent)!important}.${K}-go[hidden]{display:none}
.${K}-tip{position:absolute;left:0;top:0;z-index:5;width:max-content;max-width:290px;padding:10px 13px 11px;border-radius:12px;background:linear-gradient(var(--raised),var(--raised)),linear-gradient(var(--surface),var(--surface)),var(--page);color:var(--soft);border:1px solid color-mix(in srgb,var(--ink) 20%,transparent);box-shadow:0 14px 34px -10px rgba(3,10,20,.55);font-size:13px;line-height:18px;opacity:0;visibility:hidden;transition:opacity .14s,visibility .14s;pointer-events:none}
.${K}-tip.on{opacity:1;visibility:visible}.${K}-tip b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:14.5px;font-weight:650;line-height:19px;color:var(--ink);margin-bottom:2px;overflow-wrap:anywhere}.${K}-tip em{font-style:normal;color:var(--ink);font-weight:600}.${K}-tip button{display:none}
.${K}-tip.touch{pointer-events:auto}.${K}-tip.touch button{display:block;min-height:44px;color:var(--goldT);font-weight:600}
.${K}-kb{position:absolute;border-radius:14px;pointer-events:none}
.${K}-kb:focus-visible{outline:2px solid var(--gold);outline-offset:-3px}
.${K}.ph .${K}-f{padding:3px 6px 4px!important;margin:0!important;min-height:56px}
.${K}.ph .${K}-f .n{font-size:12.5px;letter-spacing:-.015em;line-height:16px}.${K}.ph .${K}-f .v{display:block;line-height:24px}.${K}.ph .${K}-f .v b{font-size:20px}
.${K}.ph .${K}-f .s{display:block;font-size:12px}.${K}.ph .${K}-f .s em{display:none}.${K} .${K}-f .s em{font-style:normal}
.${K}.ph .${K}-t .h i{font-size:18px;line-height:23px}.${K}.ph .${K}-t .h b{font-size:18px;line-height:23px}.${K}.ph .${K}-t .s{font-size:12px;line-height:16px}
.${K}.ph .${K}-t.sm .h i,.${K}.ph .${K}-t.dim .h i,.${K}.ph .${K}-t.sm .h b,.${K}.ph .${K}-t.dim .h b{font-size:15px;line-height:20px}
.${K}.ph .${K}-r .v{font-size:12px;line-height:16px;display:block}.${K}.ph .${K}-r .v b{display:block;line-height:25px;font-size:20px}.${K}.ph .${K}-c{gap:10px}.${K}.ph .${K}-c p{font-size:12.5px;line-height:17px}
@media (prefers-reduced-motion:reduce){.${K} *{transition:none!important;animation:none!important}}
`;
const STAGE = { N: "PDD not submitted", D: "DF review", E: "ED review", M: "MT review", A: "Approved", C: "Closed, PCD received" };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* colour: the host's variables can be any CSS colour, so let the browser resolve them */
const lin1 = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lum = c => .2126 * lin1(c[0]) + .7152 * lin1(c[1]) + .0722 * lin1(c[2]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; return [d ? (M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const rgbOf = (h, s, l) => { h = (h % 360 + 360) % 360; const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const tone = (h, s, con) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; 1.05 / (lum(rgbOf(h, s, m)) + .05) > con ? a = m : b = m; } return rgbOf(h, s, a); }; // the shade of a hue that white text meets at this contrast
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => (t = cl(t, 0, 1), t * t * (3 - 2 * t));
// area share of a circle -> height of the liquid (unit circle, -1 bottom … 1 top)
const LV = (() => { const a = [], n = 400; for (let i = 0; i <= n; i++) { const y = -1 + 2 * i / n; a.push([(Math.asin(y) + y * Math.sqrt(Math.max(0, 1 - y * y))) / Math.PI + .5, y]); } return f => { if (f <= 0) return -1; if (f >= .9995) return 1; let l = 0, h = n; while (h - l > 1) { const m = l + h >> 1; a[m][0] < f ? l = m : h = m; } const [p, q] = [a[l], a[h]]; return p[1] + (q[1] - p[1]) * (f - p[0]) / (q[0] - p[0]); }; })();

CONCEPTS.projects = {
  name: "Every project",
  idea: "The projects are the picture: each disc is one project, filled by how far its money has got, and they regroup around whichever figure you choose.",
  mount(root, { D, mode, reduced, openList, openProject }) {
    if (!document.getElementById(K + "-css")) { const s = document.createElement("style"); s.id = K + "-css"; s.textContent = CSS; document.head.append(s); }
    const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; p && p.append(e); return e; };
    const box = el("div", K, null, root), bg = el("canvas", "", null, box), glow = el("div", K + "-glow", null, box), cv = el("canvas", "", null, box), gB = bg.getContext("2d"), gD = cv.getContext("2d"); let g = gD, dirty = 9;
    cv.setAttribute("aria-hidden", "true"); bg.setAttribute("aria-hidden", "true");
    const F = v => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
    const ok = p => p.s === "A" || p.s === "C", sum = (l, f) => l.reduce((a, p) => a + f(p), 0);

    let L = { ph: root.clientWidth < 960 };
    const pc = (a, b, d = 0) => b > 0 ? (a / b * 100).toFixed(d) + "%" : "0%", pl = (n, w = "project") => `${n.toLocaleString("en-US")}\u00a0${w}${n === 1 ? "" : "s"}`, E = 1e-6;

    /* ---------- money on one line: every figure is one unbroken stretch of it ---------- */
    const T1 = Math.max(D.su, D.df, D.approved, E), S1 = Math.max(T1, D.carry), a0 = T1 - D.df, a1 = T1 - D.approved, r1 = Math.min(T1, a1 + D.releasedOnApproved), r0 = Math.max(0, r1 - D.released), p0 = Math.max(0, r1 - D.paid);
    const IV = { su: [T1 - D.su, T1], df: [a0, T1], remaining: [a0, Math.max(a0, a1)], released: [r0, r1], unpaid: [r0, Math.max(r0, p0)], paid: [p0, r1], approved: [a1, T1] };
    const PC = []; [...new Set([Math.min(T1 - D.su, a0, r0), a0, a1, r0, p0, r1, T1])].sort((a, b) => a - b).forEach((v, i, l) => { if (!i) return; const a = l[i - 1], m = (a + v) / 2; if (v - a > E) PC.push([a, v, m > p0 && m < r1 ? "paid" : m > r0 && m < r1 ? "rel" : m > a1 ? "appr" : m > a0 ? "wait" : "su"]); });

    /* ---------- discs ---------- */
    const P = D.P.map(([n, s, bud, df, ap, rel, paid, name], i) => { const m = Math.max(df, ap, rel, paid, .01); return { i, n, s, bud, df, ap, rel, paid, m, name: name ? String(name) : "", dfr: Math.sqrt(df / m), fa: LV(ap / m), fr: LV(rel / m), fp: LV(paid / m), x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, al: 1, sc: 0, fill: 0, ph: i * 2.399 % 6.283, go: 0, r: 1 }; });
    const nameOf = p => p.name || "Project " + p.n, due = p => p.rel - p.paid > .005;
    // a view = territories (a project belongs to the first that takes it; empty ones are left out), the light that falls on them, and rows for the phone
    const view = (o, ...gs) => { const free = new Set(P); o.g = gs.map(q => { q.l = P.filter(p => free.has(p) && q.f(p)); q.l.forEach(p => free.delete(p)); return q; }).filter(q => q.l.length).map(q => { if (typeof q.val === "function") q.val = q.val(q.l); return q; }); const has = i => o.g.some(q => q.id === i); o.rows = o.rows.map(r => r.filter(has)).filter(r => r.length); o.beams = (o.beams || []).map(b => ({ ...b, ids: b.ids.filter(has) })).filter(b => b.ids.length && b.iv[1] - b.iv[0] > E); return o; };
    const N = l => pl(l.length), G = (id, name, f, val, sub, list, o) => ({ id, name, f, val, sub, list, ...o }), dim = { dim: 1 };
    const dimA = () => G("aw", "Awaiting approval", p => !ok(p), F(D.remaining), N, "remaining", dim), stage = (s, name) => G(s, name, p => p.s === s, l => F(sum(l, p => p.df)), N, "remaining", { sm: s !== "N" });
    const zero = () => G("z", "Nothing released", p => !p.rel && !p.paid, "", N, "", dim), onA = p => ok(p) && p.rel > 0;
    const V = {
      df: view({ rows: [["aw"], ["ap"]], beams: [{ iv: IV.remaining, ids: ["aw"], hue: "wait" }, { iv: IV.approved, ids: ["ap"], hue: "appr" }] },
        G("aw", "Awaiting approval", p => !ok(p), F(D.remaining), l => (L.ph ? `Remaining CAPEX, ${pc(D.remaining, D.df, 1)} of DF, ` : "") + N(l) + (D.releasedEarly > E ? `${L.ph ? "," : " ·"} ${F(D.releasedEarly)} already released on\u00a0${D.releasedEarlyN}` + (L.ph ? "" : " of them") : ""), "remaining", { stages: 1 }),
        G("ap", "Approved", ok, F(D.approved), () => `${D.approvedN} of ${pl(D.projects)} · ${pc(D.releasedOnApproved, D.approved)} of it released`, "approved", { split: 1 })),
      approved: view({ on: ok, amt: p => p.ap, say: "approved", rows: D.nonBudgeted > .25 * D.approved ? [["b"], ["nb"], ["aw"]] : [["nb", "aw"], ["b"]], beams: [{ iv: IV.approved, ids: ["nb", "b"], hue: "appr" }] },
        dimA(), G("nb", "Non-budgeted", p => !p.bud, F(D.nonBudgeted), N, "nonBudgeted", { sm: 1 }), G("b", "Budgeted", p => p.bud, F(D.budgeted), l => N(l) + ", in the original CAPEX", "budgeted")),
      released: view({ on: p => p.rel > 0, amt: p => p.rel, say: "released", la: [.25, 1, 1], rows: [["r"], ["e", "z"]], beams: [{ iv: [r0, a1], ids: ["e"], hue: "rel" }, { iv: [Math.max(r0, a1), r1], ids: ["r"], hue: "rel" }] },
        G("z", "Nothing released", p => !p.rel, "", N, "", dim), G("e", "Before approval", p => !ok(p), F(D.releasedEarly), N, "releasedEarly", { sm: 1 }), G("r", "Released on approved projects", ok, F(D.releasedOnApproved), l => `${N(l)} · ${pc(D.releasedOnApproved, D.approved)} of approved`, "released")),
      unpaid: view({ on: due, amt: p => p.rel - p.paid, say: "unpaid", la: [.2, 1, .28], rows: [["np"], ["pp"], ["fp", "z"]], beams: [{ iv: IV.unpaid, ids: ["np", "pp"], hue: "rel" }] },
        zero(), G("fp", "Fully paid", p => !due(p), "", N, "", dim), G("np", "Nothing paid yet", p => !p.paid, l => F(sum(l, p => p.rel)), N, "unpaid"), G("pp", "Part paid, rest to pay", () => true, l => F(sum(l, p => p.rel - p.paid)), l => N(l) + " · still to be paid", "unpaid")),
      paid: view({ on: p => p.paid > 0, amt: p => p.paid, say: "paid", la: [.2, .4, 1], rows: [["pp"], ["np"], ["z"]], beams: [{ iv: IV.paid, ids: ["pp"], hue: "paid" }] },
        zero(), G("np", "Nothing paid yet", p => !p.paid, "", N, "unpaid", dim), G("pp", "Payments made", () => true, F(D.paid), l => N(l) + " · violet is the paid part", "paid")),
      remaining: view({ on: p => !ok(p), rows: [["N"], ["D", "M"], ["E", "ap"]], beams: [{ iv: IV.remaining, ids: ["N", "D", "E", "M"], hue: "wait" }] },
        stage("N", "PDD not submitted"), stage("D", "DF review"), stage("E", "ED review"), stage("M", "MT review"), G("ap", "Approved", ok, F(D.approved), N, "approved", dim)),
      pcd: view({ on: p => p.s === "C", rows: [["c", "op"], ["aw"]] },
        dimA(), G("op", "Approved, still open", p => p.s === "A", "", N, "approved", dim), G("c", "Closed", () => true, N, "PCD received", "pcd", { sm: 1 }))
    };
    const nPaid = P.filter(p => p.paid > 0).length, nPdd = P.filter(p => p.s === "N").length, over = P.some(p => p.ap > p.df + .05), key = (k, t) => `<span class="${K}-k" style="--k:var(--${k})">${t}</span>`, isAre = n => n === 1 ? "is" : "are";
    const SAY = {
      rest: `Each disc is a project, sized by its DF amount. The liquid: ${key("sr", "released")}, ${key("sp", "paid")}, ${key("sa", "approved, not yet released")}. ${over ? `A dashed ring marks DF where more was approved. ` : ""}Choose a figure to regroup.`,
      su: `${pl(D.suProposals, "proposal")} asked for ${F(D.su)}. DF recommended ${pc(D.df, D.su)} of it${D.suCut > E ? `; ${F(D.suCut)} was not recommended` : ""}. Proposals are their own list, not these discs.`,
      df: `DF recommended ${F(D.df)} for ${pl(D.projects)}, ${pc(D.df, D.su)} of what was requested. Every one of them is a disc here, sized by that amount.`,
      approved: `${pl(D.approvedN)} hold${D.approvedN === 1 ? "s" : ""} ${F(D.approved)} of approved budget, ${pc(D.approved, D.df)} of what DF recommended. ${pc(D.releasedOnApproved, D.approved)} of it is released; ${F(D.approvedNotReleased)} is still to be released.`,
      released: `${F(D.released)} is released on ${pl(D.releasedN)}. ${D.releasedEarly > E ? `${F(D.releasedEarly)} of it is on ${pl(D.releasedEarlyN)} not approved yet.` : "All of it is on approved projects."}`,
      unpaid: `${F(D.unpaid)} is released but not yet paid, ${pc(D.unpaid, D.released)} of everything released.`,
      paid: `${F(D.paid)} is paid, ${pc(D.paid, D.released)} of what was released, on ${pl(nPaid)}.`,
      remaining: `Remaining CAPEX: ${pl(D.remainingN)}, ${F(D.remaining)}, still awaiting approval, ${pc(D.remaining, D.df, 1)} of DF. ${nPdd ? `${nPdd} of them ${nPdd === 1 ? "has" : "have"} not submitted a PDD.` : ""}`,
      carry: `${F(D.carry)} is carried forward from ${pl(D.carryN)} of earlier years. It is not this year's money, so it has its own bar (same scale) and is never added to the line or the discs.`,
      pcd: `${D.pcd} of ${pl(D.projects)} ${isAre(D.pcd)} closed with the PCD received. Closed projects carry a second ring. This counts projects, not money.`,
      budgeted: `${D.budgetedN} of the approved projects, ${F(D.budgeted)}, ${D.budgetedN === 1 ? "was" : "were"} in the original CAPEX budget.`, nonBudgeted: `${D.nonBudgetedN} of the approved projects, ${F(D.nonBudgeted)}, ${D.nonBudgetedN === 1 ? "was" : "were"} added after the original CAPEX budget.`
    };
    const SHORT = { // for a narrow caption: a phone, or a long carry-forward bar
      su: `DF recommended ${pc(D.df, D.su)} of the ${pl(D.suProposals, "proposal")}' total. They are their own list, not these discs.`,
      df: `${pc(D.df, D.su)} of what was requested. Every project is a disc, sized by its DF amount.`,
      approved: `${pc(D.releasedOnApproved, D.approved)} of the approved budget is released; ${F(D.approvedNotReleased)} is still to be released.`,
      released: D.releasedEarly > E ? `${F(D.releasedEarly)} of it is on ${pl(D.releasedEarlyN)} not approved yet.` : "All of it is on approved projects.",
      remaining: `${pc(D.remaining, D.df, 1)} of DF still awaits approval.${nPdd ? ` ${nPdd} of ${D.remainingN} ${nPdd === 1 ? "has" : "have"} not submitted a PDD.` : ""}`,
      carry: `Money from earlier years, on its own bar at the same scale. Never added to this year's line or discs.`,
      pcd: `Closed projects, PCD received: a second ring marks them. A count of projects, not money.`
    };
    const HOT = { su: () => false, carry: () => false, df: () => true, approved: ok, released: p => p.rel > 0, unpaid: due, paid: p => p.paid > 0, remaining: p => !ok(p), pcd: p => p.s === "C", budgeted: p => ok(p) && p.bud, nonBudgeted: p => ok(p) && !p.bud };

    /* ---------- text and controls ---------- */
    const fig = (k, n, v, s, c, lo) => { const b = el("button", K + "-f" + (lo ? " lo" : ""), `<span class="n" style="color:var(--${c}T)">${n}</span><span class="v"><b>${v}</b><span class="s">${s}</span></span>`, box); b.dataset.k = k; b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", `${n}: ${v}, ${s.replace(/<br>/g, ", ").replace(/<[^>]+>/g, "")}. ${SAY[k]}`); return b; };
    const B = {
      su: fig("su", "SU requested", F(D.su), pl(D.suProposals, "proposal"), "gold"),
      df: fig("df", "DF recommended", F(D.df), `${pl(D.projects)}<br>${pc(D.df, D.su)} of SU`, "blue"),
      approved: fig("approved", "Approved", F(D.approved), `${D.approvedN} of ${D.projects}<em> projects</em><br>${pc(D.approved, D.df)} of DF`, "teal"),
      remaining: fig("remaining", "Remaining CAPEX", F(D.remaining), pc(D.remaining, D.df, 1) + " of DF not approved", "amber", 1),
      released: fig("released", "Released", F(D.released), pl(D.releasedN), "cyan", 1),
      unpaid: fig("unpaid", "Released, not yet paid", F(D.unpaid), pc(D.unpaid, D.released) + " of released", "cyan", 1),
      paid: fig("paid", "Payments made", F(D.paid), pc(D.paid, D.released) + " of released", "violet", 1)
    };
    const cut = D.suCut > E ? el("button", K + "-cut", `<b>${F(D.suCut)}</b>not recommended by DF`, box) : null; if (cut) { cut.dataset.list = "suCut"; cut.setAttribute("aria-label", `${F(D.suCut)} not recommended by DF. Open the list.`); }
    const titles = el("div", "", null, box);
    const kb = el("div", K + "-kb", null, box); kb.tabIndex = 0; kb.setAttribute("role", "group"); kb.setAttribute("aria-label", `${pl(D.projects)}. Arrow keys move between them, Enter opens one.`);
    const ft = el("div", K + "-ft", null, box);
    const carry = el("button", K + "-r", `<span class="hb"></span><span class="n">Carry forward</span><span class="v"><b>${F(D.carry)}</b><span>${pl(D.carryN)} from prior FY<br>not part of this year</span></span>`, ft); carry.dataset.k = "carry"; carry.setAttribute("aria-label", "Carry forward: " + SAY.carry);
    const pcd = el("button", K + "-r", `<span class="sl">${D.pcd <= 20 ? "<u></u>".repeat(D.pcd) : ""}</span><span class="n" style="color:var(--tealT)">PCDs received</span><span class="v"><b>${D.pcd}</b><span>of ${pl(D.projects)}</span></span>`, ft); pcd.dataset.k = "pcd"; pcd.setAttribute("aria-label", "PCDs received: " + SAY.pcd);
    const cap = el("div", K + "-c", null, ft), say = el("p", "", SAY.rest, cap), go = el("button", K + "-go", "View projects", cap); say.setAttribute("aria-live", "polite"); go.hidden = true;
    const tip = el("div", K + "-tip", null, box); tip.setAttribute("role", "status");

    /* ---------- colours ---------- */
    let C, SP, U = {};
    const uni = (...s) => { const q = gD.createLinearGradient(-.22, -1, .22, 1); s.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    function paint() {
      const li = mode === "light", cs = getComputedStyle(root), ground = [li ? 255 : 10, li ? 255 : 20, li ? 255 : 34];
      const col = k => { const v = cs.getPropertyValue("--" + k).trim(); px.clearRect(0, 0, 1, 1); px.fillStyle = "#888"; if (v) px.fillStyle = v; px.fillRect(0, 0, 1, 1); const d = px.getImageData(0, 0, 1, 1).data; return mix(ground, [d[0], d[1], d[2]], d[3] / 255); };
      const sf = col("surface"), ink = col("ink"), am = col("amber"), [hc, sc] = hsl(col("cyan")), [ht, st] = hsl(col("teal")), [hv, sv] = hsl(col("violet")), sat = v => cl(v, .34, .74);
      // released and approved are neighbours in most palettes: push them apart so blue-green money and green budget never look the same
      let hr = hc, ha = ht; { const d = ((hc - ht + 540) % 360) - 180, mid = ht + d / 2; if (Math.abs(d) < 40) { hr = mid + 22; ha = mid - 12; } }
      const R = c => tone(hr, sat(sc), c), A = c => tone(ha, sat(st) * (li && c < 2 ? .62 : .82), c), PV = c => tone(hv, sat(sv) * .86, c), W = am;
      const wr = li ? tone(hsl(am)[0], .66, 3.1) : mix(am, ink, .06);
      C = { li, ink: css(ink), surf: css(sf), gold: cs.getPropertyValue("--goldT").trim() || "#c93", blue: cs.getPropertyValue("--blueT").trim() || "#48c", wait: css(wr), rel: css(li ? R(4.4) : R(2.1)), appr: css(li ? A(4) : A(1.9)), paid: css(li ? PV(5) : PV(2.9)), hx: { wait: li ? tone(hsl(am)[0], .7, 2.2) : am, appr: A(2.2), rel: R(2), paid: PV(3) },
        bar: { rel: li ? [R(2.7), R(4.4), R(6.6)] : [R(2.3), R(4.4), R(7.4)], paid: li ? [PV(3.4), PV(5.4), PV(8)] : [PV(3), PV(5.2), PV(8.4)], appr: li ? [A(1.25), A(1.45), A(1.95)] : [A(4.8), A(8), A(12)], wait: li ? [mix(sf, am, .16), mix(sf, am, .34), mix(sf, am, .62)] : [mix(sf, am, .58), mix(sf, am, .3), mix(sf, am, .52)], su: li ? [mix(sf, am, .02), mix(sf, am, .08), mix(sf, am, .2)] : [mix(sf, am, .16), mix(sf, am, .05), mix(sf, am, .13)] } };
      const L4 = (f, a) => uni(...a.map(([o, c]) => [o, css(f(c))]));
      U.rel = L4(R, li ? [[0, 3.6], [.24, 4.9], [.6, 5.7], [1, 8]] : [[0, 3.7], [.24, 5], [.6, 6.5], [1, 11]]);
      U.paid = L4(PV, li ? [[0, 4.2], [.24, 5.3], [.6, 6.6], [1, 9.5]] : [[0, 3.9], [.24, 5], [.6, 6.6], [1, 11]]);
      U.appr = L4(A, li ? [[0, 1.2], [.4, 1.38], [1, 1.75]] : [[0, 5.6], [.3, 7.6], [1, 13]]);
      box.style.setProperty("--sr", css(R(li ? 4.6 : 3.6))); box.style.setProperty("--sp", css(PV(li ? 5 : 4))); box.style.setProperty("--sa", css(A(li ? 1.5 : 8)));
      const gW = li ? [mix(sf, [255, 255, 255], .7), mix(sf, am, .06), mix(sf, am, .34)] : [mix(sf, ink, .23), mix(sf, ink, .1), mix(sf, am, .34)], gA = li ? [mix(sf, [255, 255, 255], .7), mix(sf, A(2), .1), mix(sf, A(2), .4)] : [mix(sf, A(2), .32), mix(sf, A(2), .14), mix(sf, A(2), .36)];
      const lvls = [48, 96, 192, 384, 640], spr = f => lvls.map(z => { const c = document.createElement("canvas"); c.width = c.height = z; const x = c.getContext("2d"); x.translate(z / 2, z / 2); x.scale(z / 2.72, z / 2.72); f(x); return c; });
      const lin = (x, st) => { const q = x.createLinearGradient(-.3, -1, .3, 1); st.forEach((c, i) => q.addColorStop([0, .5, 1][i], css(c))); return q; }, rad = (x, a, ...st) => { const q = x.createRadialGradient(...a); st.forEach(([o, c]) => q.addColorStop(o, c)); x.fillStyle = q; x.fillRect(-1.36, -1.36, 2.72, 2.72); }, dot = (x, r = 1) => { x.beginPath(); x.arc(0, 0, r, 0, 7); };
      const sh = li ? css(mix(ink, [20, 48, 80], .5), .30) : "rgba(0,3,9,.74)", sh0 = li ? css(mix(ink, [20, 48, 80], .5), 0) : "rgba(0,3,9,0)";
      const shade = (x, glow) => { rad(x, [.03, .15, .62, .03, .15, 1.2], [0, sh], [1, sh0]); if (glow) rad(x, [.1, .3, .5, .1, .3, 1.06], [0, css(glow, li ? .42 : .34)], [1, css(glow, 0)]); };
      const w = a => `rgba(255,255,255,${a})`;
      const gloss = (x, far) => { x.save(); dot(x); x.clip();
        rad(x, [-.08, -.12, .66, 0, 0, 1.01], [0, "rgba(2,14,28,0)"], [.72, li ? "rgba(6,34,60,.05)" : "rgba(1,9,20,.13)"], [1, li ? "rgba(6,34,60,.22)" : "rgba(1,9,20,.5)"]);
        rad(x, [.34, .78, 0, .34, .78, .66], [0, css(far, li ? .24 : .22)], [1, css(far, 0)]); // light that came through, gathering at the far side
        // one window of light, upper left: a crisp crescent following the rim, and its soft core
        x.save(); x.beginPath(); x.arc(0, 0, .93, 0, 7); x.arc(.1, .13, .885, 0, 7, true); x.clip("evenodd"); rad(x, [-.62, -.7, .02, -.62, -.7, .86], [0, w(li ? .95 : .74)], [.36, w(li ? .6 : .38)], [1, w(0)]); x.restore();
        x.save(); x.rotate(-.72); x.translate(0, -.7); x.scale(1, .3); rad(x, [0, 0, 0, 0, 0, .44], [0, w(li ? .5 : .30)], [1, w(0)]); x.restore();
        x.beginPath(); x.arc(0, 0, .955, .35, 1.75); x.lineWidth = .022; x.strokeStyle = w(li ? .5 : .26); x.lineCap = "round"; x.stroke();
        x.restore(); };
      const glass = (x, st) => { dot(x); x.fillStyle = lin(x, st); x.fill(); };
      SP = { uA: spr(x => { shade(x, R(2.4)); glass(x, gA); }), uW: spr(x => { shade(x); glass(x, gW); }), ov: spr(x => gloss(x, [255, 255, 255])), ovW: spr(x => gloss(x, li ? [255, 255, 255] : mix(am, [255, 255, 255], .25))) }; U.gA = css(gA[1]); U.gW = css(gW[1]);
      box.classList.toggle("lt", li); dirty = 9;
    }

    /* ---------- layout ---------- */
    const LAB = 21; let W = 0, H = 0, DPR = 1, OY = 0, CH = 0, maxD = 2, slow = 0, seen = 0, cur = "df", sel = null, hotK = null, cache = {}, stems = [];
    const X = m => L.bx + m / S1 * L.bw;
    // labels sit where their stretch begins; when two would touch they step aside and an elbow keeps them tied to the line
    function spread(l, lo, hi, gap, up) {
      l.sort((a, b) => a.ax - b.ax); let x = lo; l.forEach(o => { o.x = Math.max(o.ax, x); x = o.x + o.w + gap; }); let r = hi; for (let i = l.length; i--;) { l[i].x = Math.max(lo, Math.min(l[i].x, r - l[i].w)); r = l[i].x - gap; }
      const rt = l.filter(o => o.x > o.ax + 1), lt = l.filter(o => o.x < o.ax - 1); l.forEach(o => { o.up = up; o.lv = rt.includes(o) ? rt.length - rt.indexOf(o) : lt.includes(o) ? lt.indexOf(o) + 1 : 0; }); return l;
    }
    function layout(soft) {
      const w = root.clientWidth; if (!w) return; W = w; const ph = w < 960; box.classList.toggle("ph", ph);
      const pad = ph ? 12 : w > 1200 ? 28 : 20; L = { ph, pad, bx: pad, bw: w - 2 * pad };
      if (ph) { L.by = 166; L.bh = 15; L.fy = 197; L.fh = 502; L.th = 42; L.foot = 190; }
      else { L.by = 74; L.bh = 20; L.fy = 182; L.fh = w > 1250 ? 330 : 328; L.th = 48; L.foot = 86; }
      H = L.fy + L.fh + L.foot; box.style.height = H + "px";
      OY = L.by - 8; CH = L.fy + L.fh + 26 - OY; DPR = Math.min(maxD, devicePixelRatio || 1); bg.width = cv.width = Math.round(W * DPR); bg.height = Math.round(H * DPR); cv.height = Math.round(CH * DPR); bg.style.width = cv.style.width = W + "px"; bg.style.height = H + "px"; cv.style.height = CH + "px"; cv.style.top = OY + "px"; dirty = 9;
      const at = (b, x, y, ww) => { b.style.left = x + "px"; b.style.top = y + "px"; b.style.width = ww ? ww + "px" : ""; };
      B.unpaid.querySelector(".n").textContent = w > 1250 ? "Released, not yet paid" : "Not yet paid"; B.df.querySelector(".n").textContent = w < 350 ? "DF rec." : "DF recommended";
      stems = []; B.remaining.style.display = ph ? "none" : ""; if (cut) cut.style.display = ph ? "none" : "";
      if (ph) { const cw = w - 12, cx = w < 350 ? [0, .33, .67, 1] : [0, .33, .685, 1]; ["su", "df", "approved", "released", "unpaid", "paid"].forEach((k, i) => at(B[k], 6 + cx[i % 3] * cw, i < 3 ? 8 : 90, (cx[i % 3 + 1] - cx[i % 3]) * cw)); }
      else {
        const it = (k, b, m, c) => { b.style.width = ""; return { k, b, ax: X(m), w: b.offsetWidth + 1, c }; }, hi = w - pad + 8;
        const top = spread([it("su", B.su, IV.su[0], C.gold), it("df", B.df, a0, C.blue), it("approved", B.approved, a1, C.appr)], pad, hi, 14, 1);
        const low = [it("remaining", B.remaining, a0, C.wait), it("released", B.released, r0, C.rel), it("unpaid", B.unpaid, (IV.unpaid[0] + IV.unpaid[1]) / 2, C.rel), it("paid", B.paid, p0, C.paid)]; if (cut) low.push(it("cut", cut, IV.su[0], C.gold));
        // "not yet paid" may point anywhere in its stretch: choose a spot that lets "Payments made" sit at its own start
        { const u = low[2], gp = w > 1250 ? 16 : 8, z = Math.min(u.ax, X(p0) - u.w - gp); if (z > low[1].ax + low[1].w + gp) u.ax = z; }
        spread(low, pad, hi, w > 1250 ? 16 : 8, 0); stems = [...top, ...low]; stems.forEach(o => at(o.b, o.x + 1, o.up ? 12 : L.by + L.bh + 17));
      }
      ft.style.height = L.foot + "px"; const cb = D.carry / S1 * L.bw; carry.querySelector(".hb").style.width = Math.max(2, cb) + "px";
      const put = (e, x, y, ww, h) => { e.style.left = x + "px"; e.style.top = y + "px"; e.style.width = ww ? ww + "px" : ""; e.style.height = h + "px"; };
      const pw = Math.max(150, D.pcd <= 20 ? D.pcd * 15 : 0), sl = pcd.querySelector(".sl"); let rings = 1;
      if (ph) { const px = w - pad - Math.min(pw, L.bw * .5); put(carry, pad, 0, 0, 96); put(pcd, px, 0, w - pad - px, 96); put(cap, pad, 100, w - 2 * pad, L.foot - 106); rings = pad + cb + 10 < px && w - pad - px >= D.pcd * 15 - 5; }
      else { // the caption takes the wider free place: right of the PCD marks, or under a long carry-forward bar
        const cw = Math.max(200, carry.querySelector(".v").offsetWidth), far = pad + Math.max(cb, cw) + 34, room = w - pad - far - pw - 34, under = room < 430, px = under ? Math.max(Math.min(far, w - pad - pw), w - pad - pw - 80) : far, cx = pad + cw + 34; rings = pad + cb + 10 < px;
        put(carry, pad, 0, 0, L.foot); put(pcd, px, 0, 0, L.foot); under ? put(cap, cx, 28, px - cx - 34, L.foot - 32) : put(cap, far + pw + 34, 0, room, L.foot); }
      L.short = ph || cap.offsetWidth < 540; mark();
      sl.style.visibility = rings ? "" : "hidden";
      put(kb, 4, L.fy + L.th, w - 8, L.fh - L.th - 4);
      cache = {}; if (soft) { radii(solve(cur), 1); return; } place(cur, true);
    }
    // within a view every disc is on one area scale; the scale is the largest at which nothing touches
    // the amount written on a disc is the one the chosen figure adds up
    let baking = [];
    function radii(S, all) { P.forEach(p => { const o = p.r; p.r = S.r[p.i]; p.sc *= o / p.r; const q = V[cur]; p.amt = q.amt && q.on(p) ? q.amt(p) : p.df; }); labels(); baking = [...P].sort((a, b) => b.r - a.r); if (all || reduced || !P[0] || !P[0].ov && !P[0].im) { bake(baking); baking = []; } } // a regroup keeps the old picture and repaints a few discs per frame
    // deterministic relaxation, once per view and size. Sorted along the long side, so each disc only meets its neighbours. Returns [x, y] by disc and the worst overlap left.
    function pack(l, x0, y0, w, h, pos) {
      const n = l.length, tall = h > w; l = [...l].sort((a, b) => b.pr - a.pr); if (tall) [x0, y0, w, h] = [y0, x0, h, w];
      const cx = x0 + w / 2, cy = y0 + h / 2, gx = .0008 * (tall ? 1 : h / w), gy = .0008 * (tall ? h / w : 1), hal = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }, mr = n ? l[0].pr : 0;
      const A = Float64Array, x = new A(n), y = new A(n), r = new A(n), id = new Int32Array(n);
      l.forEach((p, i) => { const u = n < 3 ? .5 : .06 + .88 * hal(i + 1, 2), v = n < 3 ? .5 : .06 + .88 * hal(i + 1, 3); r[i] = p.pr; id[i] = p.i; x[i] = x0 + w * (tall ? v : u); y[i] = y0 + h * (tall ? u : v); });
      let worst = 0; for (let it = 0; it < 460; it++) {
        if (it < 260) for (let i = 0; i < n; i++) { x[i] += (cx - x[i]) * gx; y[i] += (cy - y[i]) * gy; }
        for (let i = 1; i < n; i++) { const a = x[i], b = y[i], c = r[i], d = id[i]; let j = i - 1; while (j >= 0 && x[j] > a) { x[j + 1] = x[j]; y[j + 1] = y[j]; r[j + 1] = r[j]; id[j + 1] = id[j]; j--; } x[j + 1] = a; y[j + 1] = b; r[j + 1] = c; id[j + 1] = d; }
        worst = 0;
        for (let i = 0; i < n; i++) { const ri = r[i], far = ri + mr + 4; for (let j = i + 1; j < n; j++) { const dx = x[j] - x[i]; if (dx > far) break; const R = ri + r[j]; if (dx > R) continue; const dy = y[j] - y[i]; if (dy > R || dy < -R) continue; const d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || .01; if (R - d > worst) worst = R - d; const o = (R - d) / d * .92, wa = r[j] * r[j] / (ri * ri + r[j] * r[j]), wb = 1 - wa; x[i] -= dx * o * wa; y[i] -= dy * o * wa; x[j] += dx * o * wb; y[j] += dy * o * wb; } }
        for (let i = 0; i < n; i++) { const c = r[i]; x[i] = w > 2 * c ? cl(x[i], x0 + c, x0 + w - c) : cx; y[i] = h > 2 * c ? cl(y[i], y0 + c, y0 + h - c) : cy; } if (it > 260 && worst < .15) break;
      }
      worst = 0; for (let i = 0; i < n; i++) { pos[id[i]] = tall ? [y[i], x[i]] : [x[i], y[i]]; for (let j = i + 1; j < n; j++) worst = Math.max(worst, r[i] + r[j] - Math.hypot(x[i] - x[j], y[i] - y[j])); } return worst;
    }
    // tries the largest scale first; a generator, so views nobody asked for yet can be worked out in small slices
    function* solving(v) {
      const mine = cache, gs = V[v].g, out = { r: [], pos: [], rect: [] }, ph = L.ph, foot = ph ? 2 : 8; if (!P.length) return mine[v] = out;
      const size = k => P.forEach(p => { const q = Math.max(ph ? 1.8 : 2.4, Math.sqrt(p.m) * k); out.r[p.i] = q; p.pr = q + (ph ? 1.2 : 1.6) + (p.s === "C" ? 3 : 0); });
      let k = Math.sqrt(.6 * L.bw * L.fh / sum(P, p => p.m) / Math.PI); size(k);
      for (let d = .87; d > .6; d -= .02) {
        for (let t = 0; t < 3; t++) { out.rect = rects(v); let m = 9; gs.forEach((q, i) => { const [, , w, h, th] = out.rect[i], a = q.l.reduce((s, p) => s + p.pr * p.pr, 0) * Math.PI, big = Math.max(...q.l.map(p => p.pr)); m = Math.min(m, d * w * (h - th - foot) / a, (Math.min(w, h - th - foot) / 2 / big) ** 2); }); k *= Math.sqrt(m); size(k); }
        out.rect = rects(v); let bad = 0; const last = d - .02 <= .6;
        for (let i = 0; i < gs.length && (bad < 1.4 || last); i++) { const [x, y, w, h, th] = out.rect[i]; bad = Math.max(bad, pack(gs[i].l, x, y + th, w, h - th - foot, out.pos)); yield; if (cache !== mine) return; size(k); }
        if (bad < 1.4) break;
      }
      return mine[v] = out;
    }
    function solve(v) { if (!cache[v]) { const s = solving(v); while (!s.next().done); } return cache[v]; }
    // text measured for real, so a long territory name or a narrow one never runs into the discs
    const mw = {}, tw = (t, f) => mw[f + t] ??= (px.font = f, px.measureText(t).width), wrap = (words, w) => { let n = 1, x = 0; for (const [t, f] of words) { const a = tw(t, f), sp = x ? tw(" ", f) : 0; if (x && x + sp + a > w) { n++; x = a; } else x += sp + a; } return n; };
    const subOf = q => typeof q.sub === "function" ? q.sub(q.l) : q.sub;
    let SERIF = "serif", SANS = "sans-serif";
    function head(q, w) { // [height, are the side buttons on their own row]
      const sm = q.sm || q.dim || w < 240, z = L.ph ? (sm ? 15 : 18) : q.dim ? 16 : sm ? 17.5 : 20, lh = L.ph ? (sm ? 20 : 23) : q.dim || sm ? 22 : 25, fi = `600 ${z}px ${SERIF}`, fb = `700 ${z}px ${SANS}`, fs = `500 ${L.ph ? 12 : 12.5}px ${SANS}`, sl = L.ph ? 16 : 17;
      const side = q.split ? 24 + Math.max(tw(F(D.budgeted), `700 16px ${SANS}`), tw("Budgeted · " + D.budgetedN, fs)) + Math.max(tw(F(D.nonBudgeted), `700 16px ${SANS}`), tw("Non-budgeted · " + D.nonBudgetedN, fs)) + 30 : q.stages && L.ph ? 92 : 0;
      const T = q.name.split(" ").map(t => [t, fi]), vw = q.val ? tw(q.val, fb) + 10 : 0, S = subOf(q).split(" ").map(t => [t, fs]), one = l => l.reduce((a, [t, f]) => a + tw(t, f) + tw(" ", f), 0);
      const below = q.split && (L.ph || one(T) + vw + side > w || one(S) + side > w), tw2 = side && !below ? w - side : w; return [(one(T) + vw <= tw2 ? 1 : wrap(T, tw2) + (vw ? 1 : 0)) * lh + wrap(S, tw2) * sl + (below ? 50 : 0) + (L.ph ? 6 : 8), below, tw2];
    }
    function rects(v) {
      const gs = V[v].g, rect = [], h = L.fh, area = q => q.l.reduce((a, p) => a + p.pr * p.pr, 0);
      if (L.ph) {
        const rows = V[v].rows.map(r => r.map(id => gs.findIndex(q => q.id === id))), wd = rows.map(r => split(r.map(i => area(gs[i])), L.bw, 14, 124)), hd = rows.map((r, k) => Math.max(...r.map((i, c) => head(gs[i], wd[k][c])[0])));
        const wt = rows.map(r => r.reduce((a, i) => a + area(gs[i]), 0)), tt = wt.reduce((a, b) => a + b, 0), free = h - hd.reduce((a, b) => a + b + 8, 0), hs = wt.map(a => Math.max(46, a / tt * free)), big = hs.indexOf(Math.max(...hs)); hs[big] -= hs.reduce((a, b) => a + b, 0) - free;
        let yy = L.fy; rows.forEach((r, k) => { let xx = L.pad; r.forEach((i, c) => { rect[i] = [xx, yy, wd[k][c], hs[k] + hd[k], hd[k]]; xx += wd[k][c] + 14; }); yy += hs[k] + hd[k] + 8; });
      } else { const gap = 30, ws = split(gs.map(area), L.bw, gap, 124); let xx = L.pad; gs.forEach((q, i) => { rect[i] = [xx, L.fy, ws[i], h, head(q, ws[i])[0]]; xx += ws[i] + gap; }); }
      return rect;
    }
    function split(a, w, gap, mn) { let fr = w - gap * (a.length - 1), fix = a.map(() => 0); for (let t = 0; t < 4; t++) { const rest = a.reduce((s, v, i) => s + (fix[i] ? 0 : v), 0), f = fr - fix.reduce((s, v) => s + v, 0); a.forEach((v, i) => { if (!fix[i] && v / rest * f < mn) fix[i] = mn; }); } const rest = a.reduce((s, v, i) => s + (fix[i] ? 0 : v), 0), f = fr - fix.reduce((s, v) => s + v, 0); return a.map((v, i) => fix[i] || v / rest * f); }

    let beams = [], la = [1, 1, 1], t0 = 0, moveT = -9;
    function place(v, hard) {
      const S = solve(v), gs = V[v].g; cur = v; radii(S);
      P.forEach(p => { p.tx = S.pos[p.i][0]; p.ty = S.pos[p.i][1]; if (hard && t0 > ENT || reduced) { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; } else if (!hard) p.go = now + .02 + .22 * (p.i % 23) / 23 + .1 * Math.abs(p.tx - p.x) / W; });
      if (!hard) moveT = now;
      const af = document.activeElement, refocus = af && titles.contains(af) ? af.dataset.k || "x" : null; titles.innerHTML = "";
      gs.forEach((q, i) => {
        const [x, y, w] = S.rect[i], [, below, tw2] = head(q, w), sub = subOf(q), t = el("div", `${K}-t${q.dim ? " dim" : ""}${q.sm || w < 240 ? " sm" : ""}`, null, titles); t.style.cssText = `left:${x}px;top:${y}px;width:${w}px;transition-delay:${reduced ? 0 : (hard ? .5 : .12) + i * .07}s`;
        const b = el(q.list ? "button" : "div", "b", `<span class="h"><i>${q.name}</i>${q.val ? `<b>${q.val}</b>` : ""}</span><span class="s">${sub}</span>`, t); b.style.maxWidth = tw2 + 14 + "px"; if (q.list) { b.dataset.list = q.list; b.setAttribute("aria-label", `${q.name} ${q.val}, ${sub}. Open the list.`); }
        if (q.split) { const s = el("div", K + "-bt", `<button data-k="budgeted" aria-label="Budgeted: ${esc(SAY.budgeted)}"><b>${F(D.budgeted)}</b>Budgeted · ${D.budgetedN}</button><button data-k="nonBudgeted" aria-label="Non-budgeted: ${esc(SAY.nonBudgeted)}"><b>${F(D.nonBudgeted)}</b>Non-budgeted · ${D.nonBudgetedN}</button>`, t); s.style.cssText = below ? `left:-9px;top:${S.rect[i][4] - 50}px` : "right:-9px;top:-1px"; }
        if (q.stages && L.ph) { const s = el("div", K + "-bt", `<button class="st" data-k="remaining">By stage</button>`, t); s.style.cssText = "right:0;top:1px"; }
        reduced ? t.classList.add("in") : requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("in")));
      });
      if (refocus) { const f = titles.querySelector(`[data-k=${refocus}],[data-list=${refocus}]`) || titles.querySelector("button"); f && f.focus({ preventScroll: true }); }
      const ix = id => gs.findIndex(q => q.id === id), bm = V[v].beams.flatMap(b => (L.ph ? b.ids.map(i => [i]) : [b.ids]).map(ids => { const r = ids.map(i => S.rect[ix(i)]); return { iv: b.iv, hue: b.hue, x0: r[0][0], x1: r[r.length - 1][0] + r[r.length - 1][2], y: r[0][1], h: r[0][3] }; }));
      beams = beams.filter(b => b.a > .02).map(b => ({ ...b, to: 0 })).concat(bm.map(b => ({ ...b, a: reduced ? 1 : 0, to: 1 })));
      wake();
    }
    function choose(k) { // figure pressed: explain, regroup; pressed again: its list
      if (sel === k && k !== "df") return openList(k);
      if (k === "df" && sel === "df" ) return openList("df");
      sel = k; hideTip(); const v = k === "budgeted" || k === "nonBudgeted" ? "approved" : V[k] ? k : "df"; if (v !== cur) place(v); mark(); wake();
    }
    function mark() { const k = hotK || sel; stir = now; quiet = 0; say.innerHTML = (L.short && SHORT[k] || SAY[k || "rest"]) + (k && k === sel && k === cur && V[k].say ? ` Each disc shows its ${V[k].say} amount.` : ""); go.hidden = !sel; go.textContent = sel === "su" ? "View proposals" : sel === "paid" ? "View payments" : "View projects"; for (const b of box.querySelectorAll("[data-k]")) b.setAttribute("aria-pressed", String(b.dataset.k === sel)); }

    /* ---------- pointer ---------- */
    const M = { x: -999, y: -999, vx: 0, vy: 0, on: false }; let hov = null, tapped = null;
    const pick = (x, y, sl) => { let b = null, bd = 1e9; for (const p of P) { const d = Math.hypot(p.x - x, p.y - y) - p.r; if (d < sl && d < bd) { bd = d; b = p; } } return b; };
    function setHov(p, touch) {
      if (p === hov) return; hov = p; stir = now; quiet = 0; cv.style.cursor = p ? "pointer" : ""; if (!p) return hideTip();
      const w = v => `<em>${F(v)}</em>`, l1 = ok(p) ? `Approved budget ${w(p.ap)}` : "Not approved yet";
      tip.innerHTML = `<b>${esc(nameOf(p))}</b>${STAGE[p.s] || ""} · DF ${w(p.df)}<br>${l1}, ${p.rel ? `released ${w(p.rel)}` : "nothing released"}${p.paid ? `<br>Paid ${w(p.paid)}${p.rel ? `, ${pc(p.paid, p.rel)} of released` : ""}` : p.rel ? "<br>Nothing paid yet" : ""}${p.ap > p.df + .05 ? "<br>Approved above DF: the dashed ring marks DF" : ""}<button>Open project</button>`;
      tip.classList.toggle("touch", !!touch); tip.classList.add("on"); const tw = tip.offsetWidth, th = tip.offsetHeight, side = p.r + 16; let x, y;
      // beside the disc, inside the field, so the headline figures stay readable
      if (!L.ph && (p.x + side + tw < W - 8 || p.x - side - tw > 8)) { x = p.x + side + tw < W - 8 ? p.x + side : p.x - side - tw; y = cl(p.y - th / 2, L.fy + 4, L.fy + L.fh - th - 6); }
      else { x = p.x - tw / 2; y = p.y - p.r - th - 12; if (y < L.by + L.bh) y = p.y + p.r + 12; if (y + th > H - 4) y = H - th - 4; }
      tip.style.transform = `translate(${Math.round(cl(x, 8, W - tw - 8))}px,${Math.round(y)}px)`; wake();
    }
    function hideTip() { hov = null; stir = now; quiet = 0; tapped = null; tip.classList.remove("on"); }
    const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const ac = new AbortController(), on = (t, e, f, o) => t.addEventListener(e, f, { signal: ac.signal, ...o });
    let kbIx = -1;
    on(cv, "pointermove", e => { if (e.pointerType === "touch") return; const [x, y] = pos(e); if (M.on) { M.vx += (x - M.x) * .5; M.vy += (y - M.y) * .5; } M.x = x; M.y = y; M.on = true; glow.style.opacity = 1; glow.style.transform = `translate(${x}px,${y}px)`; stir = now; quiet = 0; setHov(pick(x, y, 4)); wake(); });
    on(cv, "pointerleave", e => { if (e.pointerType === "touch") return; M.on = false; glow.style.opacity = 0; stir = now; quiet = 0; if (!tip.classList.contains("touch")) hideTip(); wake(); });
    on(cv, "click", e => { const [x, y] = pos(e), touch = e.pointerType === "touch"; const p = pick(x, y, touch ? 14 : 4); if (!p) { hideTip(); if (y > L.fy && sel) { sel = null; if (cur !== "df") place("df"); mark(); } return; } if (!touch) return openProject(p.n); if (tapped === p) return openProject(p.n); setHov(p, true); tapped = p; p.va += .9; });
    on(tip, "click", () => hov && openProject(hov.n));
    on(box, "click", e => { const b = e.target.closest("button"); if (!b) return; if (b === go) return openList(sel); if (b.dataset.list) return openList(b.dataset.list); if (b.dataset.k) choose(b.dataset.k); });
    const hv = e => { const b = e.target.closest && e.target.closest("[data-k]"), k = b ? b.dataset.k : null; if (k !== hotK) { hotK = k; mark(); wake(); } };
    on(box, "pointerover", e => e.pointerType !== "touch" && hv(e)); on(box, "pointerleave", () => { hotK = null; mark(); wake(); });
    on(box, "focusin", e => { if (e.target.matches(":focus-visible")) hv(e); }); on(box, "focusout", () => { hotK = null; mark(); wake(); });
    on(kb, "keydown", e => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (d) { e.preventDefault(); if (kbIx < 0) kbIx = 0; else { const a = P[kbIx]; let b = null, bs = 1e9; for (const p of P) if (p !== a) { const dx = p.x - a.x, dy = p.y - a.y, al = dx * d[0] + dy * d[1], of = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (al > 1 && al + of * 2 < bs) { bs = al + of * 2; b = p; } } if (b) kbIx = b.i; } setHov(P[kbIx]); } else if (e.key === "Enter" && kbIx >= 0) openProject(P[kbIx].n); }); on(box, "keydown", e => { if (e.key !== "Escape") return; hideTip(); if (sel) { sel = null; if (cur !== "df") place("df"); mark(); } });
    on(kb, "focus", () => { if (kb.matches(":focus-visible")) { if (kbIx < 0) kbIx = 0; setHov(P[kbIx]); } }); on(kb, "blur", hideTip);

    /* ---------- motion ---------- */
    const ENT = 1.7; let now = 0, last = 0, raf = 0, vis = true, quiet = 0, odd = 0, av = .016, stir = 0;
    function step(dt) {
      const ent = t0 < ENT + .6, col = ent ? ss((t0 - 1) / .8) : ss((now - moveT - .55) / .7);
      for (const p of P) {
        if (now < p.go) continue; let tx = p.tx, ty = p.ty;
        if (hov && hov !== p) { const dx = p.x - hov.x, dy = p.y - hov.y, d = Math.hypot(dx, dy) || 1, q = 1 - (d - hov.r - p.r) / 85; if (q > 0) { const f = q * q * 13 / d; tx += dx * f; ty += dy * f; } }
        else if (M.on && !hov) { const dx = p.x - M.x, dy = p.y - M.y, d = Math.hypot(dx, dy) || 1, q = 1 - (d - p.r) / 60; if (q > 0) { const f = q * q * 8 / d; tx += dx * f; ty += dy * f; } }
        const k = 62 / (1 + p.r / 130), c = 2 * Math.sqrt(k) * .74, ax = (tx - p.x) * k - p.vx * c, ay = (ty - p.y) * k - p.vy * c;
        p.vx += ax * dt; p.vy += ay * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (M.on && (M.vx || M.vy)) { const d = Math.hypot(p.x - M.x, p.y - M.y), q = 1 - (d - p.r) / 70; if (q > 0) p.va += cl(M.vx, -40, 40) * .022 * Math.min(1, q); }
        p.va += (-p.a * 46 - p.va * 2.3 - cl(ax, -2600, 2600) * .012) * dt; p.a = cl(p.a + p.va * dt, -.62, .62);
      }
      M.vx = M.vy = 0;
      if (col > 0) for (let i = 0; i < P.length; i++) { const a = P[i]; for (let j = i + 1; j < P.length; j++) { const b = P[j], R = a.r + b.r + 1.2, dx = b.x - a.x; if (dx > R || dx < -R) continue; const dy = b.y - a.y; if (dy > R || dy < -R) continue; const d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 < .01) continue; const d = Math.sqrt(d2), o = (R - d) / d * .4 * col, wa = b.m / (a.m + b.m); a.x -= dx * o * wa; a.y -= dy * o * wa; b.x += dx * o * (1 - wa); b.y += dy * o * (1 - wa); } }
    }
    const lerp = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt * s));
    function frame(ts) {
      raf = 0; const dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts; now += dt; t0 += dt;
      // a device that cannot keep up gets a lighter picture, once or twice, never a stutter
      if (!quiet && t0 > .5 && maxD > 1.25) { seen++; slow += dt; if (seen > 24) { if (slow / seen > .03 && (devicePixelRatio || 1) > 1.25) { maxD = Math.max(1.25, Math.min(maxD, devicePixelRatio) - .5); const q = P.map(p => [p.x, p.y]); layout(1); P.forEach((p, i) => { [p.x, p.y] = q[i]; }); } seen = slow = 0; } }
      quiet = now - stir < 1.3 || now - moveT < 3 || t0 < 3.5 ? 0 : quiet + dt; av += (dt - av) * .06; if (quiet > .3 && (odd = (odd + 1) % (av > .021 ? 3 : 2))) { wake(); return; }
      const n = dt > .02 ? 3 : 2; if (!reduced) for (let i = 0; i < n; i++) step(dt / n);
      const HF = hotK && HOT[hotK], on = V[cur].on, tl = V[cur].la || [1, 1, 1];
      for (const p of P) { const lit = HF ? HF(p) : on && sel !== "df" ? on(p) : true; p.al = lerp(p.al, lit ? 1 : .46, reduced ? 9 : dt, 9); p.sc = reduced ? 1 : lerp(p.sc, t0 > p.i * .004 ? (hov === p ? 1.05 : 1) : 0, dt, 7); p.fill = reduced ? 1 : ss((t0 - .55 - (p.i % 17) * .025) / .95); }
      la = la.map((v, i) => lerp(v, tl[i], reduced ? 9 : dt, 6)); beams.forEach(b => b.a = lerp(b.a, b.to, reduced ? 9 : dt, 5));
      if (baking.length && now - moveT > 1.1) bake(baking.splice(0, av > .021 ? 4 : 8)); // once the discs have arrived
      draw(); if (!reduced) wake();
    }
    const idle = window.requestIdleCallback || (f => setTimeout(f, 120)); let dead = false;
    let job = null, of = null; const warm = () => { if (dead) return; if (of !== cache) job = null; if (!job) { const v = Object.keys(V).find(v => !cache[v]); if (!v) return; job = solving(v); of = cache; } if (job.next().done) job = null; setTimeout(() => idle(warm), 30); };
    if (!reduced) setTimeout(() => idle(warm), 2600);
    const wake = () => { if (!raf && vis && !document.hidden) raf = requestAnimationFrame(frame); };

    /* ---------- drawing ---------- */
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    function liquid(y, fill, amp, x0) { // unit space; y = height of the surface
      if (y <= -.999) return; g.beginPath(); if (y >= .999) g.arc(0, 0, 1, 0, 6.2832); else { const x = Math.sqrt(1 - y * y), t = Math.asin(y); g.arc(0, 0, 1, -t, Math.PI + t); g.bezierCurveTo(-x * .4, -y - amp, x * .4, -y + amp, x, -y); }
      g.fillStyle = fill; g.fill(); if (x0 && y < .985) { const x = Math.sqrt(1 - y * y); g.beginPath(); g.moveTo(-x, -y); g.bezierCurveTo(-x * .4, -y - amp, x * .4, -y + amp, x, -y); g.strokeStyle = x0; g.stroke(); }
    }
    const B2 = 2.72;
    // each disc is baked at its real size: glass under, glass over (rim, ring), its label, and a whole one for discs with no liquid surface
    function bake(l) {
      const lv = s => { const z = s * B2; return z <= 48 ? 0 : z <= 104 ? 1 : z <= 210 ? 2 : z <= 420 ? 3 : 4; }, tl = V[cur].la || [1, 1, 1];
      for (const p of l) {
        const s = p.r * DPR, okp = ok(p), money = p.ap || p.rel || p.paid, w = 1 / p.r, big = p.r > 5, B = Math.max(B2, 2 + (p.s === "C" ? 9 : 3) / p.r), z = Math.max(4, Math.ceil(s * B)), L4 = lv(s); p.B = B; p.live = [p.fa, p.fr, p.fp].some(v => v > -.995 && v < .995);
        const mk = (f, q = z) => { const c = document.createElement("canvas"); c.width = c.height = q; const x = c.getContext("2d"); x.translate(q / 2, q / 2); x.scale(s, s); f(x); return c; };
        const top = x => {
          if (big) x.drawImage((money ? SP.ov : SP.ovW)[L4], -1.36, -1.36, B2, B2);
          x.beginPath(); x.arc(0, 0, Math.max(.4, 1 - .5 * w), 0, 7); x.lineWidth = (big ? 1.25 : 1) * w; x.strokeStyle = okp ? C.appr : C.wait; x.stroke();
          if (p.dfr < .97 && p.r > 14) { x.beginPath(); x.arc(0, 0, p.dfr, 0, 7); x.setLineDash([3 * w, 3 * w]); x.strokeStyle = C.li && !p.rel ? C.ink : "rgba(255,255,255,.8)"; x.lineWidth = w; x.stroke(); x.setLineDash([]); }
          if (p.s === "C") { x.beginPath(); x.arc(0, 0, 1 + 2.6 * w, 0, 7); x.strokeStyle = C.ink; x.lineWidth = 1.4 * w; x.stroke(); }
        };
        const under = x => { if (big) x.drawImage((money ? SP.uA : SP.uW)[L4], -1.36, -1.36, B2, B2); else { x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fillStyle = okp ? U.gA : U.gW; x.fill(); } };
        p.un = money ? mk(under) : null; p.ov = money ? mk(top) : null;
        p.im = p.live ? null : mk(x => { under(x); if (money) { x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fillStyle = p.paid / p.m >= .9995 ? U.paid : p.rel ? U.rel : U.appr; x.fill(); } top(x); });
        p.lb = p.lab ? mk(x => {
          const { y, fs, ls, h } = p.lab, u = -y, on = [[2, p.fp], [1, p.fr], [0, p.fa]].filter(([, v]) => u < v), ly = (on.find(([i]) => tl[i] >= .6) || [3])[0]; // the top liquid that is still solid in this view
          const dk = ly === 3 && !C.li ? 0 : ly === 3 || C.li && ly === 0; x.fillStyle = dk ? C.ink : ly === 3 ? C.ink : "#fff"; x.shadowColor = dk ? "rgba(255,255,255,.75)" : "rgba(0,16,34,.6)"; x.shadowBlur = 3.5 * DPR; x.shadowOffsetY = dk ? 0 : .5 * DPR; x.textAlign = "center"; x.textBaseline = "middle"; x.scale(w, w);
          let yy = y * p.r - h / 2 + fs / 2 + .5; x.font = `650 ${fs}px ${SANS}`; x.fillText(p.amt.toFixed(1) + "M", 0, yy); yy += fs / 2 + 9; x.font = `500 12px ${SANS}`; for (const t of ls) { x.fillText(t, 0, yy); yy += 14; }
        }, Math.ceil(2 * s)) : null;
      }
    }
    function disc(p, over) {
      const r = t0 < 2.4 && !reduced ? Math.min(p.r * p.sc, Math.max(2, (p.y - OY) * .8)) : p.r * p.sc; if (r < .4) return; const s = r * DPR, x = p.x * DPR, f = p.un ? p.fill : 1, h = s * p.B / 2; let y = p.y - (g === gD ? OY : 0); g.globalAlpha = p.al;
      if (p.im && f >= 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(p.im, x - h, y * DPR - h, 2 * h, 2 * h); }
      else {
        if (!reduced) y += Math.sin(now * .55 + p.ph) * Math.min(1.3, r * .03); y *= DPR; const w = 1 / r, big = r > 5;
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(p.un || p.im, x - h, y - h, 2 * h, 2 * h); if (!p.un) return;
        const lv = q => f >= 1 ? q : -1 + (q + 1) * f, amp = big ? (reduced ? .02 : Math.sin(now * 1.1 + p.ph) * .03) + cl(p.va * .035, -.16, .16) : 0;
        const an = p.a + (reduced ? 0 : Math.sin(now * .7 + p.ph * 1.7) * .02), men = r > 9 ? C.li ? "rgba(255,255,255,.8)" : "rgba(255,255,255,.55)" : 0;
        g.setTransform(s, 0, 0, s, x, y); g.lineWidth = Math.max(1.1, r * .016) * w; g.rotate(an);
        if (p.ap - p.rel > .01) { g.globalAlpha = p.al * la[0]; liquid(lv(p.fa), U.appr, amp, p.fa < .985 ? men : 0); }
        if (p.rel) { g.globalAlpha = p.al * la[1]; liquid(lv(p.fr), U.rel, amp, men); }
        if (p.paid) { g.globalAlpha = p.al * la[2]; liquid(lv(p.fp), U.paid, -amp, men); }
        g.globalAlpha = p.al; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(p.ov, x - h, y - h, 2 * h, 2 * h);
      }
      const ta = ss((p.al - .55) / .35) * ss((p.sc - .75) / .2); if (p.lb && r > p.r * .8 && ta > .02) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = ta; g.drawImage(p.lb, x - s, (p.im && f >= 1 ? y * DPR : y) - s, 2 * s, 2 * s); }
      if (over) { g.globalAlpha = 1; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.beginPath(); g.arc(p.x, p.y - OY, r + (p.s === "C" ? 5 : 1.5), 0, 6.2832); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); }
    }
    // the amount (and on a large disc the project's name) sits where no surface line crosses it
    function labels() {
      for (const p of P) {
        p.lab = null; if (p.r <= LAB || p.amt < .05) continue; const fs = +cl(p.r * .3, 12, 26).toFixed(1), sf = [p.fa, p.fr, p.fp].filter(v => v > -.97 && v < .97);
        const R = p.dfr < .97 ? p.r * p.dfr : p.r - 1, aw = tw(p.amt.toFixed(1) + "M", `650 ${fs}px ${SANS}`) / 2 + 4, seat = h => { let b = null, bs = -9; for (let y = -.52; y <= .52; y += .04) { const e = Math.max(Math.abs(y * p.r - h / 2 + 2), Math.abs(y * p.r - h / 2 + fs - 2)); if (Math.abs(y) * p.r + h / 2 > p.r * .84 || e * e + aw * aw > R * R) continue; const c = Math.min(...sf.map(v => Math.abs(-v - y)), 1) * p.r - h / 2; if (c < 3) continue; const s = Math.min(c, 9) * .05 - Math.abs(y); if (s > bs) { bs = s; b = y; } } return b; };
        for (const n of p.name && p.r > 40 ? [2, 1, 0] : [0]) {
          const h = fs + (n ? 3 + n * 14 : 0), y = seat(h); if (y == null) continue; const ls = [];
          if (n) { const ws = p.name.split(/\s+/), f = `500 12px ${SANS}`, wAt = k => 2 * Math.sqrt(Math.max(0, p.r * p.r - (Math.abs(y * p.r - h / 2 + fs + 9 + k * 14) + 6) ** 2)) - 14; let i = 0; for (let k = 0; k < n && i < ws.length; k++) { let t = ws[i], a = wAt(k); if (tw(t, f) > a) break; i++; while (i < ws.length && tw(t + " " + ws[i], f) <= a) t += " " + ws[i++]; if (k === n - 1 && i < ws.length) { while (t && tw(t + "…", f) > a) t = t.slice(0, -1); t = t.replace(/[\s:,;.&(-]+$/, "") + "…"; } ls.push(t); } if (ls.length < Math.min(n, ls.length + (i < ws.length ? 1 : 0)) || !ls.length || i < ws.length && !ls[ls.length - 1].endsWith("…")) continue; }
          p.lab = { y, fs, ls, h: fs + (ls.length ? 3 + ls.length * 14 : 0) }; break;
        }
      }
    }
    function draw() {
      let rest; const kk = hotK + "|" + sel, mv = beams.some(b => Math.abs(b.a - b.to) > .01); rest = !reduced && quiet > .3 && !mv; if (rest !== wasRest) { wasRest = rest; dirty = 2; }
      alt = !alt; if ((dirty > 0 || mv || t0 < 1.2 || kk !== lastKK) && (alt || reduced || av < .021 || kk !== lastKK || rest)) { lastKK = kk; dirty--; g = gB; back(); if (rest) for (const p of P) if (p.im) disc(p); g = gD; }
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, CH);
      for (let i = P.length; i--;) if (P[i] !== hov && !(rest && P[i].im)) disc(P[i]); if (hov) disc(hov, 1);
      g.globalAlpha = 1;
    }
    let lastKK = null, wasRest = false, alt = false;
    function back() {
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const e = reduced ? 1 : ss(t0 / .9), by = L.by, bh = L.bh, y1 = by + bh, yb = L.fy + L.fh * .82;
      // light falls from the stretch of line into its territory
      for (const b of beams) {
        const x0 = X(b.iv[0]), x1 = X(b.iv[1]), c = C.hx[b.hue], k = C.li ? 1.05 : 1, fade = (ya, yz, ...st) => { const q = g.createLinearGradient(0, ya, 0, yz); st.forEach(([o, a]) => q.addColorStop(o, css(c, a * k))); return q; }; g.globalAlpha = b.a * e;
        if (L.ph) { g.fillStyle = fade(b.y, b.y + b.h, [0, .22], [1, .03]); rr(b.x0 - 6, b.y - 2, b.x1 - b.x0 + 12, b.h + 2, 14); g.fill(); g.strokeStyle = fade(b.y, b.y + b.h, [0, .4], [.6, 0]); g.lineWidth = 1; g.stroke(); continue; }
        const l = b.x0 - 12, r = b.x1 + 12, ye = L.fy - 6, ym = y1 + (L.fy - y1) * .72, yc = y1 + (ye - y1) * .3, side = o => { g[o ? "lineTo" : "moveTo"](l, yb); g.lineTo(l, ye + 14); g.bezierCurveTo(l, yc, x0, ym, x0, y1); }, side2 = o => { g[o ? "lineTo" : "moveTo"](x1, y1); g.bezierCurveTo(x1, ym, r, yc, r, ye + 14); g.lineTo(r, yb); };
        g.fillStyle = fade(y1, yb, [0, .34], [.3, .15], [1, 0]); g.beginPath(); side(); side2(1); g.fill();
        g.strokeStyle = fade(y1, yb, [0, .5], [.05, .06], [.2, .06], [.3, .42], [.9, 0]); g.lineWidth = 1; g.beginPath(); side(); side2(); g.stroke();
      }
      // the line
      const k = hotK && IV[hotK] ? hotK : sel && IV[sel] ? sel : (hotK || sel) && /udgeted/.test(hotK || sel) ? "approved" : null, iv = k ? IV[k] : null;
      g.save(); g.beginPath(); g.rect(L.bx - 2, by - 14, L.bw * e + 4, bh + 24); g.clip();
      for (const [a, b, c] of PC) {
        const x0 = X(a) + (a ? .75 : 0), x1 = X(b) - .75, w = x1 - x0, lit = !iv || a >= iv[0] - .01 && b <= iv[1] + .01; g.globalAlpha = lit ? 1 : .3;
        const rd = [a > E ? 2 : bh / 2, b > T1 - E ? bh / 2 : 2, b > T1 - E ? bh / 2 : 2, a > E ? 2 : bh / 2]; rr(x0, by, w, bh, rd);
        const q = g.createLinearGradient(0, by, 0, y1); C.bar[c].forEach((v, i) => q.addColorStop(i / 2, css(v))); g.fillStyle = q; g.fill();
        g.strokeStyle = { su: C.gold, wait: C.wait, rel: C.rel, paid: C.paid, appr: C.appr }[c]; g.lineWidth = 1; g.globalAlpha *= c === "su" ? .75 : .9; if (c === "su") g.setLineDash([4, 3]); rr(x0 + .5, by + .5, w - 1, bh - 1, rd); g.stroke(); g.setLineDash([]);
        if (w > 12) { g.globalAlpha *= C.li ? .7 : .42; rr(x0 + 5, by + 3, w - 10, 2, 1); g.fillStyle = "#fff"; g.fill(); }
      }
      g.restore(); g.globalAlpha = e;
      // stems tie each figure to where its stretch begins; the one for "not yet paid" points at the middle of its stretch
      for (const o of stems) {
        const on = k === o.k, w = on ? 2 : 1.25, a = Math.min(L.bx + L.bw - 1, o.ax + (o.ax < L.bx + 1 ? .6 : 0)), x = o.lv ? o.x : a, y = o.up ? by : y1, end = o.up ? 14 : y1 + (o.k === "cut" ? 49 : 65), yl = o.up ? by - 1 - o.lv * 3 : y1 + 2 + o.lv * 4, rd = Math.min(3, Math.abs(x - a) / 2); g.strokeStyle = o.c; g.lineWidth = w; g.globalAlpha = e * (o.k === "cut" ? .55 : 1);
        g.beginPath(); g.moveTo(a, y); if (o.lv) { g.lineTo(a, yl); g.arcTo(x, yl, x, end, rd); } g.lineTo(x, end); g.stroke();
      }
      if (iv) { const x0 = X(iv[0]), x1 = X(iv[1]), up = k === "su" || k === "df" || k === "approved", y = up ? by - 5 : y1 + 5, d = up ? 4 : -4; g.globalAlpha = 1; g.strokeStyle = { su: C.gold, df: C.blue, approved: C.appr, remaining: C.wait, paid: C.paid }[k] || C.rel; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 1, y + d); g.lineTo(x0 + 1, y); g.lineTo(x1 - 1, y); g.lineTo(x1 - 1, y + d); g.stroke(); }
    }

    /* ---------- go ---------- */
    { const cs = getComputedStyle(root), v = k => cs.getPropertyValue(k).trim(); SANS = v("--sans") || "Inter,system-ui,sans-serif"; SERIF = v("--serif") || "Fraunces,Georgia,serif"; }
    paint(); layout();
    if (!reduced) P.forEach(p => { const a = ok(p) ? IV.approved : IV.remaining; p.x = X(a[0]) + (X(a[1]) - X(a[0])) * ((p.i * .618) % 1); p.y = L.by + L.bh / 2; p.vy = 60; p.go = .12 + (p.i % 29) * .013; }); else t0 = 9;
    mark();
    const ro = new ResizeObserver(() => { if (Math.abs(root.clientWidth - W) > 1) { layout(); if (reduced) wake(); } }); ro.observe(root);
    const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; last = 0; if (vis) wake(); }); io.observe(box);
    on(document, "visibilitychange", () => { last = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
    document.fonts && document.fonts.status !== "loaded" && document.fonts.ready.then(() => { if (!dead) { for (const k in mw) delete mw[k]; layout(t0 > ENT); if (t0 > ENT) place(cur); } }); wake();
    return { destroy() { dead = true; cancelAnimationFrame(raf); raf = 1; vis = false; ro.disconnect(); io.disconnect(); ac.abort(); box.remove(); }, setMode(m) { mode = m; paint(); stems.forEach(o => { o.c = { su: C.gold, df: C.blue, approved: C.appr, remaining: C.wait, paid: C.paid, cut: C.gold }[o.k] || C.rel; }); baking = []; bake(P); stir = now; quiet = 0; wake(); } };
  }
};

export default CONCEPTS.projects;
