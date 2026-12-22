const CONCEPTS = {};
// "Every project": one line of money, and the projects themselves under it. One canvas for the line and the ground, one for the discs, HTML for text and controls.
// Every figure, count and sentence comes from D; every colour from the CSS variables of the host.
const K = "c-projects";
const CSS = `
.${K}{--hi:color-mix(in srgb,var(--ink) 8%,transparent);--su:color-mix(in srgb,var(--goldT) 46%,var(--soft));position:relative;width:100%;overflow:hidden;color:var(--ink);font-family:var(--sans,Inter,system-ui,sans-serif);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;
 background:radial-gradient(70% 60% at 24% 0%,color-mix(in srgb,var(--blue) 11%,transparent),transparent 74%),linear-gradient(180deg,color-mix(in srgb,var(--surface) 95%,var(--blue)) 0%,var(--surface) 55%,color-mix(in srgb,var(--surface) 74%,var(--page)) 100%)}
.${K} canvas{position:absolute;left:0;top:0;display:block;touch-action:pan-y}
.${K}-glow{position:absolute;left:-260px;top:-260px;width:520px;height:520px;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(closest-side,color-mix(in srgb,var(--ink) 9%,transparent),transparent)}
.${K}.lt .${K}-glow{background:radial-gradient(closest-side,color-mix(in srgb,var(--blue) 13%,transparent),transparent)}
.${K} button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;border-radius:10px}
.${K}-h{position:absolute;margin:0!important;font-family:var(--serif,Fraunces,Georgia,serif);font-weight:600;letter-spacing:-.008em;color:var(--ink);white-space:nowrap;text-align:left}
.${K}-h b{white-space:nowrap;font-weight:600;font-variant-numeric:lining-nums tabular-nums}
.${K}-f{position:absolute;padding:3px 9px 4px!important;transition:background .2s;white-space:nowrap;min-height:44px}
.${K}-f:hover,.${K}-f[aria-pressed=true]{background:var(--hi)}
.${K}-f span,.${K}-f b{display:block}
.${K}-f .n{font-size:13px;font-weight:600;line-height:17px;color:var(--c)}
.${K}-f b{font-weight:680;font-size:28px;line-height:31px;letter-spacing:-.028em;color:var(--ink)}
.${K}-f .s{font-size:12.5px;line-height:15px;color:var(--soft);font-weight:450}
.${K}-f.pt b{font-size:21px;line-height:25px;font-weight:660}
.${K}-f.r{text-align:right}
@keyframes ${K}-in{from{opacity:0}to{opacity:1}}.${K}-f{animation:${K}-in .6s .1s both}.${K}-f.pt{animation-delay:.7s}
.${K}-t{position:absolute;opacity:0;transform:translateY(6px);transition:opacity .45s,transform .6s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.${K}-t.in{opacity:1;transform:none;pointer-events:auto}
.${K}-t>.b{display:flex;flex-direction:column;justify-content:flex-start;padding:2px 8px 4px!important;margin:-2px 0 0 -8px!important;min-height:44px}
.${K}-t>button.b:hover{background:var(--hi)}
.${K}-t .h{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px}
.${K}-t .h i{font:600 19px/24px var(--serif,Fraunces,Georgia,serif);font-style:normal}
.${K}-t .h b{font-size:19px;line-height:24px;font-weight:660;letter-spacing:-.02em;white-space:nowrap}
.${K}-t .s{display:block;font-size:12.5px;line-height:17px;color:var(--soft)}
.${K}-t.sm .h i{font-size:16.5px;line-height:21px}.${K}-t.sm .h b{font-size:18px;line-height:21px}
.${K}-t.dim .h i,.${K}-t.dim .h b{font-size:15px;line-height:20px;color:var(--soft)}
.${K}-bt{position:absolute;display:flex;gap:4px}
.${K}-bt button{padding:4px 9px!important;min-height:44px;font-size:12.5px;line-height:17px;color:var(--soft);white-space:nowrap}
.${K}-bt button b{display:block;font-size:16px;line-height:19px;color:var(--ink);font-weight:640;letter-spacing:-.01em}
.${K}-bt button:hover,.${K}-bt button[aria-pressed=true]{background:var(--hi)}
.${K}-bt .st,.${K}-go,.${K}-tab button{align-self:center;padding:0 15px!important;min-height:44px;border:1px solid color-mix(in srgb,var(--ink) 26%,transparent)!important;border-radius:999px!important;color:var(--ink)!important;font-weight:600!important;font-size:13px!important;white-space:nowrap;transition:background .2s,border-color .2s}
.${K}-go{position:absolute;border-color:var(--goldT)!important;color:var(--goldT)!important}.${K}-go:hover{background:color-mix(in srgb,var(--gold) 15%,transparent)!important}
.${K} [hidden]{display:none!important}
.${K}-tab{position:absolute;display:flex;gap:8px}.${K}-tab button{flex:1;padding:0 4px!important;text-align:center!important;color:var(--soft)!important}
.${K}-tab button[aria-pressed=true]{background:var(--hi);border-color:var(--c)!important;color:var(--ink)!important}
.${K}-ft{position:absolute;left:0;right:0;bottom:0;border-top:1px solid var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}
.${K}-r{position:absolute;top:0;height:100%;border-radius:0!important;white-space:nowrap;display:flex;flex-direction:column;align-items:flex-start}
.${K}-r .hb,.${K}-r .sl{height:8px;margin:9px 0 3px;flex:none}
.${K}-r .n{display:block;font-size:13px;font-weight:600;line-height:16px;color:var(--soft)}
.${K}-r .v{display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:var(--soft);line-height:24px}
.${K}-r .v b{font-size:21px;line-height:24px;font-weight:660;letter-spacing:-.02em;color:var(--ink)}
.${K}-r .hb{display:block;border-radius:4px;background:color-mix(in srgb,var(--muted) 62%,transparent);box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 22%,transparent)}
.${K}-r .sl{display:flex;gap:6px}.${K}-r .sl u{width:8px;height:8px;flex:none;border-radius:50%;background:color-mix(in srgb,var(--tealT) 78%,transparent)}
.${K}-r:hover .n,.${K}-r[aria-pressed=true] .n{text-decoration:underline;text-underline-offset:3px;color:var(--ink)}
.${K}-c{position:absolute;margin:0!important;font-size:12.5px;line-height:18px;color:var(--soft);display:flex;flex-direction:column;justify-content:center}
.${K}-c em{font-style:normal;font-weight:600;color:var(--ink)}
.${K}-k{white-space:nowrap;margin-right:14px}.${K}-k:before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--k);margin-right:6px;vertical-align:-1px;box-sizing:border-box}
.${K}-k.o:before{background:none;border:1.8px solid var(--k)}
.${K}-tip{position:absolute;left:0;top:0;z-index:5;width:max-content;max-width:290px;padding:10px 13px 11px;border-radius:12px;background:linear-gradient(var(--raised),var(--raised)),linear-gradient(var(--surface),var(--surface)),var(--page);color:var(--soft);border:1px solid color-mix(in srgb,var(--ink) 20%,transparent);box-shadow:0 14px 34px -10px rgba(3,10,20,.55);font-size:13px;line-height:18px;opacity:0;visibility:hidden;transition:opacity .14s,visibility .14s;pointer-events:none}
.${K}-tip.on{opacity:1;visibility:visible}.${K}-tip b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:14.5px;font-weight:650;line-height:19px;color:var(--ink);margin-bottom:2px;overflow-wrap:anywhere}.${K}-tip em{font-style:normal;color:var(--ink);font-weight:600}.${K}-tip button{display:none}
.${K}-tip.touch{pointer-events:auto}.${K}-tip.touch button{display:block;min-height:44px;width:100%;margin-bottom:-8px!important;color:var(--goldT);font-weight:600}
.${K}-kb{position:absolute;border-radius:14px;pointer-events:none}
.${K}-kb:focus-visible{outline:2px solid var(--gold);outline-offset:-3px}
.${K}.ph .${K}-f{animation:none}.${K}.ph .${K}-h{white-space:normal;text-wrap:balance}
.${K}.ph .${K}-f{padding:0 4px!important;line-height:21px;display:flex;flex-direction:column}.${K}.ph .${K}-f.r{align-items:flex-end}.${K}.ph .${K}-f .n{font-size:12.5px;line-height:16px;letter-spacing:-.01em}.${K}.ph .${K}-f .n u{text-decoration:none;font-weight:450;color:var(--soft)}
.${K}.ph .${K}-f b{display:inline;font-size:19px;line-height:21px}.${K}.ph .${K}-f.pt b{font-size:15.5px}.${K}.ph .${K}-f .s{display:inline;font-size:12px;line-height:21px;margin:0 0 0 6px}.${K}.ph .${K}-f.pt .s{margin:0 6px 0 0}.${K}.ph .${K}-f .v{height:21px}.${K}-f q{quotes:none}.${K}-f q.a,.${K}.nw .${K}-f q{display:none}.${K}.nw .${K}-f q.a{display:inline}.${K}.nw .${K}-f .n{font-size:12px;letter-spacing:-.022em}
.${K}.ph .${K}-t .h i,.${K}.ph .${K}-t .h b{font-size:16px;line-height:21px}.${K}.ph .${K}-t .s{font-size:12px;line-height:16px}
.${K}.ph .${K}-r .v{font-size:12px;line-height:16px;display:block}.${K}.ph .${K}-r .v b{display:block;line-height:23px;font-size:19px}
.${K}.ph .${K}-c{font-size:12px;line-height:17px;display:block}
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
  idea: "One line of money and every project under it: each disc is one project, filled by how far its money has got. Choose a figure and they regroup and resize around it.",
  mount(root, { D, mode, reduced, openList, openProject }) {
    if (!document.getElementById(K + "-css")) { const s = document.createElement("style"); s.id = K + "-css"; s.textContent = CSS; document.head.append(s); }
    const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; p && p.append(e); return e; };
    const box = el("div", K, null, root), bg = el("canvas", "", null, box), glow = el("div", K + "-glow", null, box), cv = el("canvas", "", null, box), gB = bg.getContext("2d"), gD = cv.getContext("2d"); let g = gD, dirty = 9;
    cv.setAttribute("aria-hidden", "true"); bg.setAttribute("aria-hidden", "true");
    const F = v => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
    const ok = p => p.s === "A" || p.s === "C", sum = (l, f) => l.reduce((a, p) => a + f(p), 0), E = 1e-6;
    const pc = (a, b, d = 0) => b > 0 ? (a / b * 100).toFixed(d) + "%" : "0%", pl = (n, w = "project") => `${n.toLocaleString("en-US")}\u00a0${w}${n === 1 ? "" : "s"}`, be = n => n === 1 ? "is" : "are";
    let L = { ph: root.clientWidth < 960 };

    /* ---------- money on one line, in the order it moves: paid, released, approved, recommended, requested. Every total is a length from the left, every part a stretch of it ---------- */
    const T1 = Math.max(D.su, D.df, D.approved, D.released, E), S1 = Math.max(T1, D.carry);
    const IV = { su: [0, D.su], df: [0, D.df], approved: [0, D.approved], released: [0, D.released], paid: [0, D.paid], unpaid: [D.paid, D.released], remaining: [D.approved, Math.max(D.approved, D.df)], suCut: [D.df, Math.max(D.df, D.su)] };
    const PC = []; [...new Set([0, D.paid, D.released, D.approved, D.df, D.su])].sort((a, b) => a - b).forEach((v, i, l) => { if (!i) return; const a = l[i - 1], m = (a + v) / 2; if (v - a > E) PC.push([a, v, m < D.paid ? "paid" : m < D.released ? "unp" : m < D.approved ? "appr" : m < D.df ? "wait" : "su"]); });

    /* ---------- discs ---------- */
    const P = D.P.map(([n, s, bud, df, ap, rel, paid, name], i) => ({ i, n, s, bud, df, ap, rel, paid, m: Math.max(df, ap, rel, paid, .01), name: name ? String(name) : "", fa: -1, fr: -1, fp: -1, ga: -1, gr: -1, gp: -1, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, al: 1, sc: 0, fill: 0, ph: i * 2.399 % 6.283, go: 0, r: 1, lt: -9 }));
    const nameOf = p => p.name || "Project " + p.n, due = p => p.rel - p.paid > .005, all = [P => P.ap, P => P.rel, P => P.paid];
    // a view = the amount each disc shows (its area), what fills it, and territories. A project belongs to the first that takes it; empty territories are left out; a project with none is off the picture (phone only)
    const view = (o, ...gs) => { const free = new Set(P); o.g = gs.filter(Boolean).map(q => { q.l = P.filter(p => free.has(p) && q.f(p)); q.l.forEach(p => free.delete(p)); return q; }).filter(q => q.l.length).map(q => { if (typeof q.val === "function") q.val = q.val(q.l); if (typeof q.name === "function") q.name = q.name(q.l.length); q.sub = typeof q.sub === "function" ? q.sub(q.l) : q.sub; return q; }); o.off = free; return o; };
    const N = l => pl(l.length), G = (id, name, f, val, sub, list, hue, o) => ({ id, name, f, val, sub, list, hue, ...o });
    let V, tab = D.approvedN ? "ap" : "aw", ring = 0;
    function views() {
      const ph = L.ph, dim = (id, name, f, list) => ph ? null : G(id, name, f, "", "", list, "", { dim: 1 }), stage = (s, name) => G(s, name, p => p.s === s, l => F(sum(l, p => p.df)), N, "remaining", "wait", { sm: s !== "N" });
      const base = (f, l) => p => { const m = Math.max(f(p), ...l.map(q => q ? q(p) : 0), .01); return l.map(q => q ? q(p) / m : 0); };
      V = {
        df: view({ amt: p => p.df, fills: base(p => p.df, all), what: "its DF amount", key: ph ? tab === "ap" ? "pua" : "wu" : "puaw" },
          ph && tab !== "ap" ? null : G("ap", n => ph ? "" : `${n} approved ${n === 1 ? "project" : "projects"}`, ok, "", () => `${pc(D.releasedOnApproved, D.approved)} of the approved budget is released`, ph ? "" : "approved", "appr", { split: 1 }),
          ph && tab !== "aw" ? null : G("aw", n => ph ? "" : `${n} awaiting approval`, p => !ok(p), "", () => D.releasedEarly > E ? `${F(D.releasedEarly)} already released on ${D.releasedEarlyN} of them` : "Nothing released on them yet", ph ? "" : "remaining", "wait", { stages: 1 })),
        approved: view({ on: ok, amt: p => ok(p) ? p.ap : 0, fills: base(p => p.ap, all), what: "its approved budget", key: "pua" },
          G("b", "Budgeted", p => ok(p) && p.bud, F(D.budgeted), l => N(l) + ", in the original CAPEX", "budgeted", "appr"), G("nb", "Non-budgeted", ok, F(D.nonBudgeted), N, "nonBudgeted", "appr", { sm: 1 }), dim("aw", n => `${n} not approved`, () => true, "remaining")),
        released: view({ on: p => p.rel > 0, amt: p => p.rel, fills: base(p => p.rel, [null, all[1], all[2]]), what: "its released amount", key: "pu" },
          G("r", "On approved projects", p => p.rel > 0 && ok(p), F(D.releasedOnApproved), l => `${N(l)}, ${pc(D.releasedOnApproved, D.approved)} of the approved budget`, "released", "rel"), G("e", "Before approval", p => p.rel > 0, F(D.releasedEarly), N, "releasedEarly", "rel", { sm: 1 }), dim("z", n => `${n} with nothing released`, () => true, "")),
        unpaid: view({ on: due, amt: p => due(p) ? p.rel - p.paid : 0, fills: base(p => p.rel, [null, all[1], null]), what: "the amount not yet paid", key: "u" },
          G("np", "Nothing paid yet", p => due(p) && !p.paid, l => F(sum(l, p => p.rel)), N, "unpaid", "unp"), G("pp", "Part paid, rest to pay", due, l => F(sum(l, p => p.rel - p.paid)), N, "unpaid", "unp"), dim("z", n => `${n} with nothing waiting`, () => true, "")),
        paid: view({ on: p => p.paid > 0, amt: p => p.paid, fills: base(p => p.paid, [null, null, all[2]]), what: "its paid amount", key: "p" },
          G("pp", "Paid, more to pay", p => p.paid > 0 && due(p), l => F(sum(l, p => p.paid)), N, "paid", "paid"), G("fp", "Paid in full", p => p.paid > 0, l => F(sum(l, p => p.paid)), N, "paid", "paid", { sm: 1 }), dim("z", n => `${n} with no payment`, () => true, "")),
        remaining: view({ on: p => !ok(p), amt: p => ok(p) ? 0 : p.df, fills: base(p => p.df, all), what: "its DF amount", key: "wu" },
          stage("N", "PDD not submitted"), stage("D", "DF review"), stage("E", "ED review"), stage("M", "MT review"), G("x", "Other stage", p => !ok(p), l => F(sum(l, p => p.df)), N, "remaining", "wait", { sm: 1 }), dim("ap", n => `${n} approved`, () => true, "approved")),
        pcd: view({ on: p => p.s === "C", eq: 1, amt: () => 1, fills: p => [p.s === "C" ? 1 : 0, 0, 0], what: "", key: "" },
          G("c", "Closed", p => p.s === "C", "", N, "pcd", "appr"), G("op", "Approved, still open", ok, "", N, "approved", "", { sm: 1 }), G("aw", "Awaiting approval", () => true, "", N, "remaining", "", { sm: 1 }))
      };
    }
    const nPaid = P.filter(p => p.paid > 0).length, nPdd = P.filter(p => p.s === "N").length, c = (k, t) => `<b style="color:var(--${k}T)">${t}</b>`, per = v => { const x = D.df > 0 ? v / D.df * 100 : 0; return v > E && x < 1 ? "under 1" : String(Math.round(x)); };
    // one sentence at a time, at the top: the whole portfolio at rest, the chosen figure otherwise
    const SAY = {
      rest: D.df > E ? `Of every 100 rupees recommended by DF, ${c("teal", per(D.approved) + " are approved")}, ${c("cyan", per(D.released) + " are released")} and ${c("violet", per(D.paid) + " are paid")}.` : `DF has not recommended any budget yet.`,
      su: `${pl(D.suProposals, "proposal")} asked for ${F(D.su)}. DF recommended ${pc(D.df, D.su)} of it.`,
      suCut: `${F(D.suCut)} of the ${F(D.su)} requested was not recommended by DF.`,
      df: `DF recommended ${F(D.df)} for ${pl(D.projects)}, ${pc(D.df, D.su)} of what was requested.`,
      approved: `${F(D.approved)} is approved on ${pl(D.approvedN)}; ${F(D.approvedNotReleased)} of it is still to be released.`,
      approvedNotReleased: `${F(D.approvedNotReleased)} of the approved budget is still to be released.`,
      released: `${F(D.released)} is released on ${pl(D.releasedN)}, ${D.releasedEarly > E ? `${F(D.releasedEarly)} of it before approval.` : "all of it on approved projects."}`,
      unpaid: `${F(D.unpaid)} is released but not yet paid: ${pc(D.unpaid, D.released)} of all released money.`,
      paid: `${F(D.paid)} is paid on ${pl(nPaid)}, ${pc(D.paid, D.released)} of what was released.`,
      remaining: `${F(D.remaining)} still waits for approval${nPdd ? `; ${nPdd} of its ${pl(D.remainingN)} ${nPdd === 1 ? "has" : "have"} no PDD yet.` : ` on ${pl(D.remainingN)}.`}`,
      carry: `${F(D.carry)} belongs to ${pl(D.carryN)} of earlier years. It is never added to this year's money.`,
      pcd: `${D.pcd} of ${pl(D.projects)} ${be(D.pcd)} closed with the PCD received.`,
      budgeted: `${F(D.budgeted)} is approved on ${pl(D.budgetedN)} of the original CAPEX budget.`,
      nonBudgeted: `${F(D.nonBudgeted)} is approved on ${pl(D.nonBudgetedN)} added after the original budget.`
    };
    const HOT = { su: () => false, suCut: () => false, carry: () => false, df: () => true, approved: ok, approvedNotReleased: p => ok(p) && p.ap - p.rel > .005, released: p => p.rel > 0, unpaid: due, paid: p => p.paid > 0, remaining: p => !ok(p), pcd: p => p.s === "C", budgeted: p => ok(p) && p.bud, nonBudgeted: p => ok(p) && !p.bud };
    const viewOf = k => V[k] ? k : /udgeted|NotRel/.test(k || "") ? "approved" : "df";

    /* ---------- text and controls ---------- */
    const head1 = el("p", K + "-h", SAY.rest, box); head1.setAttribute("aria-live", "polite"); head1.setAttribute("role", "status");
    const go = el("button", K + "-go", "View projects", box); go.hidden = true;
    // name, figure, note: a wide wording and one for the phone's rows
    const fig = (k, n, v, s, c, part, pn, ps) => { const b = el("button", K + "-f" + (part ? " pt" : ""), "", box); b.dataset.k = k; b.style.setProperty("--c", c); b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", SAY[k]); b.w = `<span class="n">${n}</span><b>${v}</b><span class="s">${s}</span>`; b.p = `<span class="n">${pn || n}</span><span class="v">${part && ps ? `<span class="s">${ps}</span>` : ""}<b>${v}</b>${!part && ps ? `<span class="s">${ps}</span>` : ""}</span>`; return b; };
    const early = D.releasedEarly > E, B = {
      su: fig("su", "SU requested", F(D.su), pl(D.suProposals, "proposal"), "var(--su)", 0, `SU requested<u>, ${pl(D.suProposals, "proposal")}</u>`, ""),
      suCut: fig("suCut", "Not recommended by DF", F(D.suCut), pc(D.suCut, D.su) + " of SU", "var(--soft)", 1, "Not recommended", ""),
      df: fig("df", "DF recommended", F(D.df), `${pl(D.projects)}, ${pc(D.df, D.su)} of SU`, "var(--blueT)", 0, `DF recommended<u>, ${pl(D.projects)}</u>`, pc(D.df, D.su) + " of SU"),
      remaining: fig("remaining", "Remaining CAPEX", F(D.remaining), pc(D.remaining, D.df, 1) + " of DF, not approved", "var(--amberT)", 1, "Remaining CAPEX", pc(D.remaining, D.df, 1) + " of DF"),
      approved: fig("approved", "Approved", F(D.approved), `${pl(D.approvedN)}, ${pc(D.approved, D.df)} of DF`, "var(--tealT)", 0, `Approved<u>, ${D.approvedN} of ${pl(D.projects)}</u>`, pc(D.approved, D.df) + " of DF"),
      approvedNotReleased: fig("approvedNotReleased", "Not yet released", F(D.approvedNotReleased), "", "var(--tealT)", 1),
      released: fig("released", "Released", F(D.released), pl(D.releasedN) + (early ? `, ${D.releasedEarlyN} not yet approved` : ""), "var(--cyanT)", 0, `Released<u>, ${pl(D.releasedN)}</u>`, early ? F(D.releasedEarly) + " <q>before </q><q class=\"a\">pre-</q>approval" : ""),
      unpaid: fig("unpaid", "Released, not yet paid", F(D.unpaid), pc(D.unpaid, D.released) + " of released", "var(--amberT)", 1, "Not yet paid", pc(D.unpaid, D.released)),
      paid: fig("paid", "Payments made", F(D.paid), pc(D.paid, D.released) + " of released", "var(--violetT)", 1)
    };
    B.paid.p = `<span class="n">Payments made<u>, ${pl(nPaid)}</u></span><span class="v"><b>${F(D.paid)}</b><span class="s">${pc(D.paid, D.released)} of released</span></span>`;
    // the phone's rows: what a step holds, and the part of it that has not moved on
    const ROW = [["su", "suCut", [[0, Math.min(D.df, D.su), "sug"], [D.df, D.su, "su"]]], ["df", "remaining", [[0, Math.min(D.approved, D.df), "dfb"], [D.approved, D.df, "wait"]]], ["approved", "approvedNotReleased", [[0, D.approved - D.approvedNotReleased, "appr"], [D.approved - D.approvedNotReleased, D.approved, "anr"]]], ["released", "unpaid", [[0, D.paid, "relc"], [D.paid, D.released, "unp"]]], ["paid", "", [[0, D.paid, "paid"]]]];
    const titles = el("div", "", null, box), tabs = el("div", K + "-tab", `<button data-tab="ap" style="--c:var(--tealT)">${D.approvedN} approved</button><button data-tab="aw" style="--c:var(--amberT)">${D.remainingN} awaiting approval</button>`, box), back1 = el("div", K + "-tab", `<button data-tab="all">Show all</button>`, box);
    const kb = el("div", K + "-kb", null, box); kb.tabIndex = 0; kb.setAttribute("role", "group"); kb.setAttribute("aria-label", `${pl(D.projects)}. Arrow keys move between them, Enter opens one.`);
    const ft = el("div", K + "-ft", null, box);
    const carry = el("button", K + "-r", `<span class="hb"></span><span class="n">Carry forward</span><span class="v"><b>${F(D.carry)}</b><span>${pl(D.carryN)} from prior FY,<br> not this year's money</span></span>`, ft); carry.dataset.k = "carry"; carry.setAttribute("aria-label", "Carry forward: " + SAY.carry);
    const pcd = el("button", K + "-r", `<span class="sl">${D.pcd <= 20 ? "<u></u>".repeat(D.pcd) : ""}</span><span class="n">PCDs received</span><span class="v"><b>${D.pcd}</b><span>of ${pl(D.projects)}</span></span>`, ft); pcd.dataset.k = "pcd"; pcd.setAttribute("aria-label", "PCDs received: " + SAY.pcd);
    const cap = el("div", K + "-c", null, ft);
    const tip = el("div", K + "-tip", null, box); tip.setAttribute("role", "status");

    /* ---------- colours ---------- */
    let C, SP, U = {};
    const uni = (...s) => { const q = gD.createLinearGradient(-.22, -1, .22, 1); s.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    function paint() {
      const li = mode === "light", cs = getComputedStyle(root), ground = [li ? 255 : 10, li ? 255 : 20, li ? 255 : 34];
      const col = k => { const v = cs.getPropertyValue("--" + k).trim(); px.clearRect(0, 0, 1, 1); px.fillStyle = "#888"; if (v) px.fillStyle = v; px.fillRect(0, 0, 1, 1); const d = px.getImageData(0, 0, 1, 1).data; return mix(ground, [d[0], d[1], d[2]], d[3] / 255); };
      const sf = col("surface"), ink = col("ink"), am = col("amber"), mu = col("muted"), so = col("soft"), [ht, st] = hsl(col("teal")), [hv, sv] = hsl(col("violet")), [hm, sm] = hsl(am), [hc, sc] = hsl(col("cyan")), sat = v => cl(v, .34, .74);
      // amber = money waiting: solid liquid for "to be paid", an amber rim round empty glass for "to be approved". Violet = paid, teal = approved and not released.
      const A = c => tone(ht, sat(st) * (li && c < 2 ? .7 : .84), c), PV = c => tone(hv, sat(sv) * .86, c), Y = c => tone(hm, cl(sm, .5, li ? .88 : .74), c), CY = c => tone(hc, sat(sc), c), wr = li ? Y(3.1) : mix(am, ink, .06);
      const T = k => css(col(k + "T")), su = mix(col("goldT"), so, .54);
      C = { li, ink: css(ink), wait: css(wr), appr: css(li ? A(3.6) : A(1.9)), dark: css(tone(hm, .7, 17)), k: { su: css(su), suCut: css(so), df: T("blue"), approved: T("teal"), approvedNotReleased: T("teal"), released: T("cyan"), unpaid: T("amber"), remaining: T("amber"), paid: T("violet") }, hx: { wait: li ? Y(2.2) : am, appr: A(2.2), rel: CY(2.1), unp: li ? Y(2.2) : am, paid: PV(3) },
        bar: { paid: li ? [PV(3.4), PV(5.2), PV(7.5)] : [PV(2.8), PV(4.8), PV(7.8)], unp: li ? [Y(1.5), Y(1.95), Y(2.7)] : [Y(1.6), Y(2.2), Y(3.6)], appr: li ? [A(2), A(2.7), A(3.8)] : [A(2.4), A(4), A(6.5)], wait: li ? [mix(sf, am, .08), mix(sf, am, .16), mix(sf, am, .28)] : [mix(sf, am, .3), mix(sf, am, .16), mix(sf, am, .26)], su: [mix(sf, mu, .04), mix(sf, mu, .08), mix(sf, mu, .16)], sug: [mix(sf, su, .9), mix(sf, su, .72), mix(sf, su, .56)], dfb: (([h, s]) => li ? [tone(h, sat(s), 3), tone(h, sat(s), 4.4), tone(h, sat(s), 6)] : [tone(h, sat(s), 2.5), tone(h, sat(s), 4), tone(h, sat(s), 6.4)])(hsl(col("blue"))), relc: li ? [CY(2.4), CY(3.4), CY(5)] : [CY(1.8), CY(2.7), CY(4.6)] },
        edge: { paid: css(PV(li ? 5 : 2.6)), unp: css(Y(li ? 2.6 : 1.5)), appr: css(A(li ? 3.6 : 2)), wait: css(wr), su: css(mix(sf, mu, .8)), sug: css(su), dfb: T("blue"), relc: T("cyan") } }; C.bar.anr = [mix(sf, A(2), .14), mix(sf, A(2), .2), mix(sf, A(2), .3)]; C.edge.anr = C.edge.appr;
      const L4 = (f, a) => uni(...a.map(([o, c]) => [o, css(f(c))]));
      U.unp = L4(Y, li ? [[0, 1.45], [.3, 1.68], [.68, 2.1], [1, 3]] : [[0, 1.5], [.28, 1.85], [.66, 2.7], [1, 4]]);
      U.paid = L4(PV, li ? [[0, 4.5], [.24, 5.3], [.6, 6.6], [1, 9.5]] : [[0, 4.5], [.24, 5.2], [.6, 6.6], [1, 11]]);
      U.appr = L4(A, li ? [[0, 4.5], [.4, 5.2], [1, 7.5]] : [[0, 5], [.3, 6.6], [1, 11.5]]);
      box.style.setProperty("--kp", css(PV(li ? 5.4 : 4))); box.style.setProperty("--ku", css(Y(li ? 1.8 : 2.1))); box.style.setProperty("--ka", css(A(li ? 5.2 : 5))); box.style.setProperty("--kw", C.wait);
      const gW = li ? [mix(sf, [255, 255, 255], .7), mix(sf, am, .05), mix(sf, am, .3)] : [mix(sf, ink, .2), mix(sf, ink, .08), mix(sf, am, .3)], gA = li ? [mix(sf, [255, 255, 255], .7), mix(sf, A(2), .1), mix(sf, A(2), .4)] : [mix(sf, A(2), .32), mix(sf, A(2), .14), mix(sf, A(2), .36)];
      const lvls = [48, 96, 192, 384, 640], spr = f => lvls.map(z => { const c = document.createElement("canvas"); c.width = c.height = z; const x = c.getContext("2d"); x.translate(z / 2, z / 2); x.scale(z / 2.72, z / 2.72); f(x); return c; });
      const lin = (x, st) => { const q = x.createLinearGradient(-.3, -1, .3, 1); st.forEach((c, i) => q.addColorStop([0, .5, 1][i], css(c))); return q; }, rad = (x, a, ...st) => { const q = x.createRadialGradient(...a); st.forEach(([o, c]) => q.addColorStop(o, c)); x.fillStyle = q; x.fillRect(-1.36, -1.36, 2.72, 2.72); }, dot = (x, r = 1) => { x.beginPath(); x.arc(0, 0, r, 0, 7); };
      const sh = li ? css(mix(ink, [60, 60, 70], .5), .26) : "rgba(0,2,7,.7)", sh0 = li ? css(mix(ink, [60, 60, 70], .5), 0) : "rgba(0,2,7,0)";
      const shade = x => rad(x, [.03, .15, .62, .03, .15, 1.2], [0, sh], [1, sh0]);
      const w = a => `rgba(255,255,255,${a})`;
      const gloss = (x, far) => { x.save(); dot(x); x.clip();
        rad(x, [-.08, -.12, .66, 0, 0, 1.01], [0, "rgba(10,12,24,0)"], [.72, li ? "rgba(30,26,40,.04)" : "rgba(6,8,18,.12)"], [1, li ? "rgba(30,26,40,.2)" : "rgba(6,8,18,.48)"]);
        rad(x, [.34, .78, 0, .34, .78, .66], [0, css(far, li ? .24 : .2)], [1, css(far, 0)]); // light that came through, gathering at the far side
        // one window of light, upper left: a crisp crescent following the rim, and its soft core
        x.save(); x.beginPath(); x.arc(0, 0, .93, 0, 7); x.arc(.1, .13, .885, 0, 7, true); x.clip("evenodd"); rad(x, [-.62, -.7, .02, -.62, -.7, .86], [0, w(li ? .95 : .74)], [.36, w(li ? .6 : .36)], [1, w(0)]); x.restore();
        x.save(); x.rotate(-.72); x.translate(0, -.7); x.scale(1, .3); rad(x, [0, 0, 0, 0, 0, .44], [0, w(li ? .5 : .28)], [1, w(0)]); x.restore();
        x.restore(); };
      const glass = (x, st) => { dot(x); x.fillStyle = lin(x, st); x.fill(); };
      SP = { uA: spr(x => { shade(x); glass(x, gA); }), uW: spr(x => { shade(x); glass(x, gW); }), ov: spr(x => gloss(x, [255, 255, 255])), ovW: spr(x => gloss(x, li ? [255, 255, 255] : mix(am, [255, 255, 255], .25))) }; U.gA = css(gA[1]); U.gW = css(gW[1]);
      box.classList.toggle("lt", li); dirty = 9;
    }

    /* ---------- layout ---------- */
    const DOT = 2.2; let lastKK = null; let W = 0, H = 0, DPR = 1, OY = 0, CH = 0, maxD = 2, slow = 0, seen = 0, cur = "df", sel = null, hotK = null, cache = {}, stems = [], hs = 24;
    const X = m => L.bx + m / S1 * L.bw;
    // each item wants its ideal place o.ix; what would touch is moved aside
    const spread = (l, lo, hi, gap) => { let x = lo; l.forEach(o => { o.x = Math.max(o.ix, x); x = o.x + o.w + gap; }); let r = hi; for (let i = l.length; i--;) { l[i].x = Math.max(lo, Math.min(l[i].x, r - l[i].w)); r = l[i].x - gap; } return l.reduce((a, o) => a + Math.abs(o.x - o.ix), 0); };
    const lvl = l => { const rt = l.filter(o => o.tie > 0), lt = l.filter(o => o.tie < 0); l.forEach(o => { o.lv = o.tie > 0 ? rt.length - rt.indexOf(o) : o.tie < 0 ? lt.indexOf(o) + 1 : 0; }); };
    // discs are baked at full sharpness (BD); on a phone the canvas itself runs lighter while things move and turns sharp when they settle
    let BD = 1, mD = 1.25, moving = true; const fit = () => { BD = Math.min(maxD, devicePixelRatio || 1); DPR = L.ph && moving && !reduced ? Math.min(BD, mD) : BD; lastKK = null; bg.width = cv.width = Math.round(W * DPR); bg.height = Math.round(H * DPR); cv.height = Math.round(CH * DPR); dirty = 9; };
    function layout(soft) {
      const w = root.clientWidth; if (!w) return; W = w; const ph = w < 960; box.classList.toggle("ph", ph); box.classList.toggle("nw", w < 336);
      const pad = ph ? 12 : w > 1200 ? 28 : 20; L = { ph, pad, bx: pad, bw: w - 2 * pad }; views(); if (!V[cur]) cur = "df";
      const plain = t => t.replace(/<[^>]+>/g, ""), hf = `600 24px ${SERIF}`, longest = Math.max(...Object.values(SAY).map(t => tw(plain(t), hf)));
      if (ph) { hs = w < 335 ? 18 : 19; const lines = Math.max(...Object.values(SAY).map(t => wrap(plain(t).split(" ").map(x => [x, hf]), (L.bw - 8) * 24 / hs))); L.hh = Math.max(2, lines) * 24; L.ry = 14 + L.hh + 8; L.rh = 53; L.by = L.ry; L.bh = 7; L.tab = L.ry + 5 * L.rh + 6; L.fy = L.tab + 52; L.fh = Math.max(326, Math.min(420, L.bw * .9 + 40)); L.foot = 152; }
      else { hs = cl(24 * (L.bw - 158) / longest, 15, w > 1250 ? 25 : 22.5); L.ty = 53; L.by = 131; L.bh = 18; L.fy = 233; L.fh = 303; L.foot = 64; }
      H = L.fy + L.fh + L.foot - (ph ? 2 : 2); box.style.height = H + "px"; const at = (b, x, y, ww) => { b.style.left = x + "px"; b.style.top = y + "px"; b.style.width = ww ? ww + "px" : ""; };
      head1.style.cssText = `left:${pad}px;top:${ph ? 14 : 12}px;width:${ph ? L.bw + "px" : "auto"};font-size:${hs.toFixed(2)}px;line-height:${ph ? 24 : 32}px`;
      OY = ph ? L.fy - 4 : L.by - 8; CH = L.fy + L.fh + (ph ? 6 : 14) - OY; fit(); bg.style.width = cv.style.width = W + "px"; bg.style.height = H + "px"; cv.style.height = CH + "px"; cv.style.top = OY + "px"; dirty = 9;
      for (const k in B) { const b = B[k]; b.innerHTML = ph ? b.p : b.w; b.classList.toggle("pt", k === "paid" ? !ph : /suCut|remaining|NotRel|unpaid/.test(k)); b.classList.remove("r"); b.style.width = ""; }
      B.approvedNotReleased.hidden = !ph; B.suCut.hidden = D.suCut <= E; stems = [];
      if (ph) { ROW.forEach(([a, b], i) => { const y = L.ry + i * L.rh; at(B[a], pad - 4, y); if (b) { const q = B[b]; q.classList.add("r"); at(q, w - pad + 4 - q.offsetWidth, y); } B[a].style.height = L.rh - 3 + "px"; if (b) B[b].style.height = L.rh - 3 + "px"; }); }
      else {
        const lo = pad - 2, hi = w - pad, it = (k, a, b) => ({ k, b: B[k], a, z: b, w: B[k].offsetWidth + 1 });
        // totals stand at the end of their length, on whichever side of the mark leaves everyone in place
        const top = ["released", "approved", "df", "su"].map(k => it(k, X(IV[k][1]))).sort((a, b) => a.a - b.a); let best = 1e9, pick = 0;
        for (let m = 0; m < 1 << top.length; m++) { top.forEach((o, i) => o.ix = m >> i & 1 ? o.a : o.a - o.w); const c = spread(top, lo, hi, 16) + top.filter((o, i) => m >> i & 1).length * .1; if (c < best) { best = c; pick = m; } }
        top.forEach((o, i) => { o.s = pick >> i & 1; o.ix = o.s ? o.a : o.a - o.w; o.up = 1; }); spread(top, lo, hi, 16); top.forEach(o => { o.sx = o.s ? o.x : o.x + o.w; o.tie = o.sx > o.a + 1 ? 1 : o.sx < o.a - 1 ? -1 : 0; o.b.classList.toggle("r", !o.s); at(o.b, o.x, L.ty); });
        // parts sit under their own stretch and need no line to it, unless they cannot
        const low = ["paid", "unpaid", "remaining", "suCut"].filter(k => !B[k].hidden && (IV[k][1] - IV[k][0] > E || k !== "suCut")).map(k => it(k, X(IV[k][0]), X(IV[k][1]))); B.suCut.hidden = !low.some(o => o.k === "suCut"); low.forEach(o => { o.tight = o.w - 18 > o.z - o.a + 26; o.ix = o.a - 9 + (o.tight ? Math.min(8, (o.z - o.a) / 2 + 2) : 0); });
        spread(low, pad - 9, w - pad + 9, 12); low.forEach(o => { const t = o.x + 9; o.sx = o.x + 2; o.need = o.tight || t < o.a - 2 || t > o.z - 14; o.tie = o.need ? (o.sx > o.z - 1 ? 1 : o.sx < o.a ? -1 : 0) : 0; if (o.need) { if (o.tie) o.at = (o.a + o.z) / 2; else o.at = o.sx; } at(o.b, o.x, L.by + L.bh + 9); });
        lvl(top); lvl(low); stems = [...top, ...low.filter(o => o.need)];
      }
      go.style.cssText = ph ? `right:${pad}px;top:${L.tab}px;width:${(L.bw - 8) / 2}px;text-align:center` : `right:${pad}px;top:6px`;
      tabs.style.cssText = `left:${pad}px;top:${L.tab}px;width:${L.bw}px`; back1.style.cssText = `left:${pad}px;top:${L.tab}px;width:${(L.bw - 8) / 2}px`;
      ft.style.height = L.foot + "px"; const cb = Math.max(3, D.carry / S1 * L.bw); carry.querySelector(".hb").style.width = cb + "px"; carry.querySelector("br").style.display = ph ? "" : "none"; pcd.querySelector(".sl").style.visibility = "";
      const put = (e, x, y, ww, h) => { e.style.left = x + "px"; e.style.top = y + "px"; e.style.width = ww ? ww + "px" : ""; e.style.height = h + "px"; }, marks = D.pcd <= 20 ? D.pcd * 14 - 6 : 0, pw = Math.max(148, marks);
      if (ph) { const q = w - pad - Math.max(116, Math.min(marks, L.bw * .5)); put(carry, pad, 0, 0, 92); put(pcd, q, 0, w - pad - q, 92); put(cap, pad, 95, L.bw, L.foot - 98); if (pad + cb + 10 > q) pcd.querySelector(".sl").style.visibility = "hidden"; }
      else { const cw = carry.querySelector(".v").offsetWidth, far = pad + Math.max(cb, cw) + 36, room = w - pad - far - pw - 36, under = room < 440, q = under ? Math.max(pad + cw + 36, Math.min(far, w - pad - pw - 476)) : far; // a long carry-forward bar runs over its neighbours; they step under it
        L.over = under && q + pw + 36 < pad + cb; put(carry, pad, 0, 0, L.foot); put(pcd, q, 0, 0, L.foot); put(cap, q + pw + 36, under && q + pw + 36 < pad + cb ? 16 : 0, w - pad - q - pw - 36, L.foot - (under && q + pw + 36 < pad + cb ? 16 : 0)); if (q < pad + cb + 10) pcd.querySelector(".sl").style.visibility = "hidden"; }
      put(kb, 4, L.fy + 40, w - 8, L.fh - 44); mark();
      cache = {}; if (soft) { radii(solve(cur), 1); return; } place(cur, true);
    }
    let baking = [];
    // within a view every disc is on one area scale: its area is the amount written on it. A project with nothing to show is a dot
    function radii(S, now1) {
      const q = V[cur]; P.forEach(p => {
        const o = p.r, r = S.r[p.i], was = p.hid; p.hid = q.off.has(p); if (p.hid) { p.lb = null; return; } if (r !== o) { p.r = r; p.sc = was ? 0 : p.sc * o / r; }
        const was1 = p.amt; p.amt = q.eq ? 0 : q.amt(p); const [a, b, c] = q.fills(p); p.ga = LV(a); p.gr = LV(b); p.gp = LV(c); if (p.fill < .5) { p.fa = p.ga; p.fr = p.gr; p.fp = p.gp; } if (p.un && Math.abs(p.fa - p.ga) + Math.abs(p.fr - p.gr) + Math.abs(p.fp - p.gp) > .01) p.im = null; if (Math.abs(r - o) > .5 || was1 !== p.amt) p.lb = null;
      }); labels(); baking = P.filter(p => !p.hid).sort((a, b) => b.r - a.r); const bare = baking.filter(p => !p.un && !p.im);
      if (now1 || reduced) { bake(baking); baking = []; } else if (bare.length) { bake(bare); baking = baking.filter(p => !bare.includes(p)); }
    } // a regroup keeps the old picture and repaints a few discs per frame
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
      const mine = cache, q0 = V[v], gs = q0.g, out = { r: P.map(p => p.r), pos: P.map(p => [p.x, p.y]), rect: [] }, ph = L.ph, foot = ph ? 2 : 6; if (!gs.length) return mine[v] = out;
      const on = P.filter(p => !q0.off.has(p)), A = p => q0.amt(p), tot = sum(on, A), lim = ph ? 92 : 112;
      const size = k => on.forEach(p => { const a = A(p), q = a > .004 ? Math.max(DOT + .3, Math.sqrt(a) * k) : DOT; out.r[p.i] = q; p.pr = q + (q < 3 ? 2.6 : ph ? 1.2 : 1.6) + (v === "pcd" && p.s === "C" ? 3 : 0); });
      let k = tot > E ? Math.sqrt(.6 * L.bw * L.fh / tot / Math.PI) : 1; size(k);
      for (let d = .87; d > .4; d -= d > .62 ? .02 : .04) {
        if (tot > E) for (let t = 0; t < 4; t++) { out.rect = rects(v); let m = 9; gs.forEach((q, i) => { const [, , w, h, th] = out.rect[i], big = Math.max(...q.l.map(p => p.pr)); if (big < 6) return; const a = q.l.reduce((s, p) => s + p.pr * p.pr, 0) * Math.PI; m = Math.min(m, d * w * (h - th - foot) / a, (Math.min(w, h - th - foot, 2 * lim) / 2 / big) ** 2); }); k *= Math.sqrt(m); size(k); }
        out.rect = rects(v); let bad = 0; const last = d - .04 <= .4;
        for (let i = 0; i < gs.length && (bad < 1.4 || last); i++) { const [x, y, w, h, th] = out.rect[i], q = gs[i], tight = q.dim ? 1 : 0; bad = Math.max(bad, pack(q.l, x, y + th + (tight ? 10 : 0), w, tight ? Math.min(h - th - foot - 10, 130) : h - th - foot, out.pos)); yield; if (cache !== mine) return; size(k); }
        if (bad < 1.4) break;
      }
      return mine[v] = out;
    }
    function solve(v) { if (!cache[v]) { const s = solving(v); while (!s.next().done); } return cache[v]; }
    // text measured for real, so a long territory name or a narrow one never runs into the discs
    const mw = {}, tw = (t, f) => mw[f + t] ??= (px.font = f, px.measureText(t).width), wrap = (words, w) => { let n = 1, x = 0; for (const [t, f] of words) { const a = tw(t, f), sp = x ? tw(" ", f) : 0; if (x && x + sp + a > w) { n++; x = a; } else x += sp + a; } return n; };
    let SERIF = "serif", SANS = "sans-serif";
    function head(q, w) { // [height, are the side buttons on their own row, width of the text, small]
      const sm = q.sm || w < 240, z = L.ph ? 16 : q.dim ? 15 : sm ? 17.5 : 19, lh = L.ph ? 21 : q.dim ? 20 : sm ? 21 : 24, fi = `600 ${z}px ${SERIF}`, fb = `700 ${z}px ${SANS}`, fs = `500 ${L.ph ? 12 : 12.5}px ${SANS}`, sl = L.ph ? 16 : 17;
      const side = q.split ? 24 + Math.max(tw(F(D.budgeted), `700 16px ${SANS}`), tw("Budgeted · " + D.budgetedN, fs)) + Math.max(tw(F(D.nonBudgeted), `700 16px ${SANS}`), tw("Non-budgeted · " + D.nonBudgetedN, fs)) + 30 : q.stages ? 122 : 0;
      const T = q.name ? q.name.split(" ").map(t => [t, fi]) : [], vw = q.val ? tw(q.val, fb) + 10 : 0, S = q.sub ? q.sub.split(" ").map(t => [t, fs]) : [], one = l => l.reduce((a, [t, f]) => a + tw(t, f) + tw(" ", f), 0);
      const below = q.split && (L.ph || one(T) + vw + side > w || one(S) + side > w), tw2 = side && !below ? w - side : w; return [Math.max((T.length || vw ? (one(T) + vw <= tw2 ? 1 : wrap(T, tw2) + (vw ? 1 : 0)) * lh : 0) + (S.length ? wrap(S, tw2) * sl : 0), side && !below && !q.split ? 38 : 0) + (below ? 48 : 0) + (L.ph ? 6 : 8), below, tw2, sm];
    }
    function rects(v) {
      const gs = V[v].g, rect = [], h = L.fh, area = q => q.dim ? 0 : Math.max(1, q.l.reduce((a, p) => a + p.pr * p.pr, 0));
      if (L.ph) { // the fullest territory gets a row of its own, small ones share one
        const ar = gs.map(area), tt = ar.reduce((a, b) => a + b, 0), rows = []; gs.forEach((q, i) => { const l = rows[rows.length - 1]; if (ar[i] / tt < .34 && l && l.sh && l.length < 3) l.push(i); else { const r = [i]; r.sh = ar[i] / tt < .34; rows.push(r); } });
        const wd = rows.map(r => split(r.map(i => ar[i]), L.bw, 12, 90)), hd = rows.map((r, k) => Math.max(...r.map((i, c) => head(gs[i], wd[k][c])[0])))
        const wt = rows.map((r, k) => Math.max(...r.map((i, c) => Math.max(ar[i] * 4.4, 2.05 * Math.max(...gs[i].l.map(p => p.pr)) * wd[k][c]) / wd[k][c]))), ww = wt.reduce((a, b) => a + b, 0); // the height a row needs: for its area, or for its largest disc
        const free = h - hd.reduce((a, b) => a + b + 8, 0), hs = wt.map(a => Math.max(40, a / ww * free)), big = hs.indexOf(Math.max(...hs)); hs[big] -= hs.reduce((a, b) => a + b, 0) - free;
        let yy = L.fy; rows.forEach((r, k) => { let xx = L.pad; r.forEach((i, c) => { rect[i] = [xx, yy, wd[k][c], hs[k] + hd[k], hd[k]]; xx += wd[k][c] + 12; }); yy += hs[k] + hd[k] + 8; });
      } else { const gap = 34, ws = split(gs.map(area), L.bw, gap, 128); let xx = L.pad; gs.forEach((q, i) => { rect[i] = [xx, L.fy, ws[i], h, head(q, ws[i])[0]]; xx += ws[i] + gap; }); const th = Math.max(...rect.map((r, i) => gs[i].dim ? 0 : r[4])); rect.forEach((r, i) => { if (!gs[i].dim) r[4] = th; }); }
      return rect;
    }
    function split(a, w, gap, mn) { let fr = w - gap * (a.length - 1), fix = a.map(() => 0); for (let t = 0; t < 4; t++) { const rest = a.reduce((s, v, i) => s + (fix[i] ? 0 : v), 0), f = fr - fix.reduce((s, v) => s + v, 0); a.forEach((v, i) => { if (!fix[i] && v / rest * f < mn) fix[i] = mn; }); } if (fix.every(Boolean)) return a.map(() => fr / a.length); const rest = a.reduce((s, v, i) => s + (fix[i] ? 0 : v), 0), f = fr - fix.reduce((s, v) => s + v, 0); return a.map((v, i) => fix[i] || v / rest * f); }

    let grounds = [], t0 = 0, moveT = -9;
    function place(v, hard) {
      const S = solve(v), gs = V[v].g, was = P.map(p => p.hid); cur = v; radii(S);
      P.forEach(p => { if (p.hid) return; p.tx = S.pos[p.i][0]; p.ty = S.pos[p.i][1]; if (hard && t0 > ENT || reduced || was[p.i] && t0 > .1) { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; p.go = 0; } else if (!hard) p.go = now + .02 + .22 * (p.i % 23) / 23 + .1 * Math.abs(p.tx - p.x) / W; });
      if (!hard) moveT = now;
      const af = document.activeElement, refocus = af && titles.contains(af) ? af.dataset.k || af.dataset.list || "x" : null; titles.innerHTML = "";
      gs.forEach((q, i) => {
        const [x, y, w] = S.rect[i], [, below, tw2, sm] = head(q, w), t = el("div", `${K}-t${q.dim ? " dim" : sm ? " sm" : ""}`, null, titles); t.style.cssText = `left:${x}px;top:${y}px;width:${w}px;transition-delay:${reduced ? 0 : (hard ? .5 : .12) + i * .07}s`;
        const b = el(q.list ? "button" : "div", "b", `${q.name || q.val ? `<span class="h">${q.name ? `<i>${q.name}</i>` : ""}${q.val ? `<b>${q.val}</b>` : ""}</span>` : ""}<span class="s">${q.sub}</span>`, t); b.style.maxWidth = tw2 + 14 + "px"; if (q.list) { b.dataset.list = q.list; b.setAttribute("aria-label", `${[q.name + (q.val ? " " + q.val : ""), q.sub].filter(Boolean).join(", ")}. Open the list.`); }
        if (q.split) { const s = el("div", K + "-bt", `<button data-k="budgeted" aria-pressed="${sel === "budgeted"}" aria-label="${esc(SAY.budgeted)}"><b>${F(D.budgeted)}</b>Budgeted · ${D.budgetedN}</button><button data-k="nonBudgeted" aria-pressed="${sel === "nonBudgeted"}" aria-label="${esc(SAY.nonBudgeted)}"><b>${F(D.nonBudgeted)}</b>Non-budgeted · ${D.nonBudgetedN}</button>`, t); s.style.cssText = below ? `left:-9px;top:${S.rect[i][4] - (L.ph ? 52 : 50)}px` : "right:-9px;top:-2px"; }
        if (q.stages) { const s = el("div", K + "-bt", `<button class="st" data-k="remaining" aria-label="Awaiting approval by stage">See by stage</button>`, t); s.style.cssText = "right:0;top:-3px"; }
        reduced ? t.classList.add("in") : requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("in")));
      });
      if (refocus) { const f = titles.querySelector(`[data-k=${refocus}],[data-list=${refocus}]`) || titles.querySelector("button"); f && f.focus({ preventScroll: true }); }
      grounds = grounds.filter(b => b.a > .02).map(b => ({ ...b, to: 0 })).concat(gs.map((q, i) => ({ q, r: S.rect[i] })).filter(o => o.q.hue).map(({ q, r }) => ({ hue: q.hue, x: r[0], w: r[2], y: r[1], h: r[3], a: reduced ? 1 : 0, to: 1 })));
      wake();
    }
    function choose(k) { // figure pressed: explain, regroup; pressed again: its list
      if (sel === k) return openList(k);
      sel = k; hideTip(); const v = viewOf(k); if (v !== cur) place(v); mark(); wake();
    }
    function reset() { hideTip(); if (sel) { sel = null; if (cur !== "df") place("df"); mark(); wake(); } }
    let said = "";
    function mark() {
      const k = hotK || sel; stir = now; quiet = 0; const t = SAY[k || "rest"]; if (t !== said) { head1.innerHTML = said = t; if (!reduced && t0 > .3 && head1.animate) head1.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }); }
      const q = V[cur], gap = sum(P.filter(p => !ok(p)), p => p.df) - D.remaining;
      cap.innerHTML = `<div>${q.eq ? "Here every project is <em>one equal disc</em>: a count, not money." : `Each disc is one project; its area is <em>${q.what}</em>.${cur === "df" || cur === "remaining" ? "" : L.ph ? "" : " Dots have none."}`}${cur === "remaining" && Math.abs(gap) > .05 ? ` The stages add up to ${F(D.remaining + gap)} of DF.` : L.ph || q.eq || W < 1060 || L.over ? "" : " Line and grey bar share one scale."}</div><div>${q.key.split("").map(k => `<span class="${K}-k${k === "w" ? " o" : ""}" style="--k:var(--k${k})">${{ p: "paid", u: "to be paid", a: "to be released", w: "awaiting approval" }[k]}</span>`).join("")}</div>`;
      go.hidden = !sel; go.textContent = sel === "su" ? "View proposals" : sel === "paid" ? "View payments" : sel === "suCut" ? "View details" : "View projects"; tabs.hidden = !L.ph || !!sel; back1.hidden = !L.ph || !sel;
      for (const b of box.querySelectorAll("[data-k]")) b.setAttribute("aria-pressed", String(b.dataset.k === sel)); for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
    }

    /* ---------- pointer ---------- */
    const M = { x: -999, y: -999, vx: 0, vy: 0, on: false }; let hov = null, tapped = null;
    const pickAt = (x, y, touch) => { let b = null, bd = 1e9; for (const p of P) { if (p.hid) continue; const d = Math.hypot(p.x - x, p.y - y) - p.r; if (d < (touch ? Math.max(8, 23 - p.r) : 4) && d < bd) { bd = d; b = p; } } return b; };
    function setHov(p, touch) {
      if (p === hov) return; hov = p; stir = now; quiet = 0; cv.style.cursor = p ? "pointer" : ""; if (!p) return hideTip();
      const w = v => `<em>${F(v)}</em>`, l1 = ok(p) ? `Approved budget ${w(p.ap)}` : "Not approved yet";
      tip.innerHTML = `<b>${esc(nameOf(p))}</b>${STAGE[p.s] || ""} · DF ${w(p.df)}<br>${l1}, ${p.rel ? `released ${w(p.rel)}` : "nothing released"}${p.paid ? `<br>Paid ${w(p.paid)}${p.rel ? `, ${pc(p.paid, p.rel)} of released` : ""}` : p.rel ? "<br>Nothing paid yet" : ""}<button>Open project</button>`;
      tip.classList.toggle("touch", !!touch); tip.classList.add("on"); const tw = tip.offsetWidth, th = tip.offsetHeight, side = p.r + 16; let x, y;
      // beside the disc, inside the field, so the figures stay readable
      if (!L.ph && (p.x + side + tw < W - 8 || p.x - side - tw > 8)) { x = p.x + side + tw < W - 8 ? p.x + side : p.x - side - tw; y = cl(p.y - th / 2, L.fy + 4, L.fy + L.fh - th - 6); }
      else { x = p.x - tw / 2; y = p.y - p.r - th - 12; if (y < L.fy - 60) y = p.y + p.r + 12; if (y + th > H - 4) y = H - th - 4; }
      tip.style.transform = `translate(${Math.round(cl(x, 8, W - tw - 8))}px,${Math.round(y)}px)`; wake();
    }
    function hideTip() { hov = null; stir = now; quiet = 0; tapped = null; tip.classList.remove("on"); }
    const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const ac = new AbortController(), on = (t, e, f, o) => t.addEventListener(e, f, { signal: ac.signal, ...o });
    let kbIx = -1; const kb0 = () => { if (kbIx < 0 || P[kbIx].hid) kbIx = P.findIndex(p => !p.hid); return kbIx >= 0; };
    on(cv, "pointermove", e => { if (e.pointerType === "touch") return; const [x, y] = pos(e); if (M.on) { M.vx += (x - M.x) * .5; M.vy += (y - M.y) * .5; } M.x = x; M.y = y; M.on = true; glow.style.opacity = 1; glow.style.transform = `translate(${x}px,${y}px)`; stir = now; quiet = 0; setHov(pickAt(x, y)); wake(); });
    on(cv, "pointerleave", e => { if (e.pointerType === "touch") return; M.on = false; glow.style.opacity = 0; stir = now; quiet = 0; if (!tip.classList.contains("touch")) hideTip(); wake(); });
    on(cv, "click", e => { const [x, y] = pos(e), touch = e.pointerType === "touch", p = pickAt(x, y, touch); if (!p) { hideTip(); if (y > L.fy && !touch) reset(); return; } if (!touch || tapped === p) return openProject(p.n); setHov(p, true); tapped = p; p.va += .9; });
    on(tip, "click", () => hov && openProject(hov.n));
    on(box, "click", e => { const b = e.target.closest("button"); if (!b || tip.contains(b)) return; if (b === go) return openList(sel); if (b.dataset.tab === "all") return reset(); if (b.dataset.tab) { if (tab === b.dataset.tab) return; tab = b.dataset.tab; views(); cache = {}; hideTip(); place("df"); mark(); return; } if (b.dataset.list) return openList(b.dataset.list); if (b.dataset.k) choose(b.dataset.k); });
    const hv = e => { const b = e.target.closest && e.target.closest("[data-k]"), k = b ? b.dataset.k : null; if (k !== hotK) { hotK = k; mark(); wake(); } };
    on(box, "pointerover", e => e.pointerType !== "touch" && hv(e)); on(box, "pointerleave", () => { if (hotK) { hotK = null; mark(); wake(); } });
    on(box, "focusin", e => { if (e.target.matches(":focus-visible")) hv(e); }); on(box, "focusout", () => { if (hotK) { hotK = null; mark(); wake(); } });
    on(kb, "keydown", e => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (d) { e.preventDefault(); if (!kb0()) return; if (hov) { const a = P[kbIx]; let b = null, bs = 1e9; for (const p of P) if (p !== a && !p.hid) { const dx = p.x - a.x, dy = p.y - a.y, al = dx * d[0] + dy * d[1], of = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (al > 1 && al + of * 2 < bs) { bs = al + of * 2; b = p; } } if (b) kbIx = b.i; } setHov(P[kbIx]); } else if (e.key === "Enter" && kbIx >= 0) openProject(P[kbIx].n); });
    on(box, "keydown", e => { if (e.key === "Escape") reset(); });
    on(kb, "focus", () => { if (kb.matches(":focus-visible") && kb0()) setHov(P[kbIx]); }); on(kb, "blur", hideTip);

    /* ---------- motion ---------- */
    const ENT = 1.7; let now = 0, last = 0, raf = 0, vis = true, quiet = 0, odd = 0, av = .016, stir = 0;
    function step(dt, Q) {
      const ent = t0 < ENT + .6, col = ent ? ss((t0 - 1) / .8) : ss((now - moveT - .55) / .7);
      for (const p of Q) {
        if (now < p.go) continue; let tx = p.tx, ty = p.ty;
        if (hov && hov !== p) { const dx = p.x - hov.x, dy = p.y - hov.y, d = Math.hypot(dx, dy) || 1, q = 1 - (d - hov.r - p.r) / 85; if (q > 0) { const f = q * q * 13 / d; tx += dx * f; ty += dy * f; } }
        else if (M.on && !hov) { const dx = p.x - M.x, dy = p.y - M.y, d = Math.hypot(dx, dy) || 1, q = 1 - (d - p.r) / 60; if (q > 0) { const f = q * q * 8 / d; tx += dx * f; ty += dy * f; } }
        const k = 62 / (1 + p.r / 130), c = 2 * Math.sqrt(k) * .74, ax = (tx - p.x) * k - p.vx * c, ay = (ty - p.y) * k - p.vy * c;
        p.vx += ax * dt; p.vy += ay * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (M.on && (M.vx || M.vy)) { const d = Math.hypot(p.x - M.x, p.y - M.y), q = 1 - (d - p.r) / 70; if (q > 0) p.va += cl(M.vx, -40, 40) * .022 * Math.min(1, q); }
        p.va += (-p.a * 46 - p.va * 2.3 - cl(ax, -2600, 2600) * .012) * dt; p.a = cl(p.a + p.va * dt, -.62, .62);
      }
      M.vx = M.vy = 0;
      if (col > 0) for (let i = 0; i < Q.length; i++) { const a = Q[i]; for (let j = i + 1; j < Q.length; j++) { const b = Q[j], R = a.r + b.r + 1.2, dx = b.x - a.x; if (dx > R || dx < -R) continue; const dy = b.y - a.y; if (dy > R || dy < -R) continue; const d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 < .01) continue; const d = Math.sqrt(d2), o = (R - d) / d * .4 * col, wa = b.r * b.r / (a.r * a.r + b.r * b.r); a.x -= dx * o * wa; a.y -= dy * o * wa; b.x += dx * o * (1 - wa); b.y += dy * o * (1 - wa); } }
    }
    const lerp = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt * s)), glide = (a, b, dt) => Math.abs(a - b) < .004 ? b : lerp(a, b, dt, 4.5);
    function frame(ts) {
      raf = 0; const dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts; now += dt; t0 += dt;
      // a device that cannot keep up gets a lighter picture, once or twice, never a stutter
      if (!quiet && t0 > .5 && maxD > 1.25) { seen++; slow += dt; if (seen > 16) { if (L.ph && moving) { if (slow / seen > .021 && mD > 1) { mD = 1; fit(); } } else if (slow / seen > .026 && (devicePixelRatio || 1) > 1.25) { maxD = Math.max(1.25, Math.min(maxD, devicePixelRatio) - .5); fit(); baking = P.filter(p => !p.hid).sort((a, b) => b.r - a.r); } seen = slow = 0; } }
      { const m = t0 < ENT + .7 || now - moveT < 1.7; if (m !== moving) { moving = m; if (L.ph && BD > 1.25) fit(); } }
      quiet = now - stir < 1.3 || now - moveT < 2.4 || t0 < 3.2 ? 0 : quiet + dt; av += (dt - av) * .06; if (quiet > .3 && (odd = (odd + 1) % (av > .021 ? 4 : 2))) { wake(); return; }
      const n = dt > .02 ? 3 : 2, Q = P.filter(p => !p.hid); if (!reduced) for (let i = 0; i < n; i++) step(dt / n, Q);
      const HF = hotK && HOT[hotK], on = V[cur].on, d1 = reduced ? 9 : dt;
      for (const p of P) { if (p.hid) { p.sc = reduced ? 0 : lerp(p.sc, 0, dt, 12); if (p.sc < .02) p.sc = 0; continue; } const lit = HF ? HF(p) : sel && !V[sel] && HOT[sel] ? HOT[sel](p) : on ? on(p) : true; p.al = lerp(p.al, lit ? 1 : .5, d1, 9); p.sc = reduced ? 1 : lerp(p.sc, t0 > p.i * .004 && now > p.go - .1 ? (hov === p ? 1.05 : 1) : p.sc, dt, 6); p.fill = reduced ? 1 : ss((t0 - .55 - (p.i % 17) * .025) / .95); if (now > p.go) { p.fa = glide(p.fa, p.ga, d1); p.fr = glide(p.fr, p.gr, d1); p.fp = glide(p.fp, p.gp, d1); } }
      grounds.forEach(b => b.a = lerp(b.a, b.to, d1, L.ph ? 14 : 5));
      if (baking.length && now - moveT > .95 && t0 > ENT + .3) { bake(baking.splice(0, av > .021 ? 4 : 8)); if (!baking.length) dirty = 2; } // once the discs have arrived
      draw(Q); if (!reduced) wake();
    }
    const idle = window.requestIdleCallback || (f => setTimeout(f, 120)); let dead = false;
    let job = null, of = null; const warm = () => { if (dead) return; if (of !== cache) job = null; if (!job) { const v = Object.keys(V).find(v => !cache[v]); if (!v) return; job = solving(v); of = cache; } if (job.next().done) job = null; setTimeout(() => idle(warm), 30); };
    if (!reduced) setTimeout(() => idle(warm), 2600);
    const wake = () => { if (!raf && vis && !document.hidden) raf = requestAnimationFrame(frame); };

    /* ---------- drawing ---------- */
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    function liquid(y, fill, amp, x0) { // unit space; y = height of the surface
      if (y <= -.985) return; g.beginPath(); if (y >= .999) g.arc(0, 0, 1, 0, 6.2832); else { const x = Math.sqrt(1 - y * y), t = Math.asin(y); g.arc(0, 0, 1, -t, Math.PI + t); g.bezierCurveTo(-x * .4, -y - amp, x * .4, -y + amp, x, -y); }
      g.fillStyle = fill; g.fill(); if (x0 && y < .985) { const x = Math.sqrt(1 - y * y); g.beginPath(); g.moveTo(-x, -y); g.bezierCurveTo(-x * .4, -y - amp, x * .4, -y + amp, x, -y); g.strokeStyle = x0; g.stroke(); }
    }
    const B2 = 2.72;
    // each disc is baked at its real size: glass under, glass over (rim), its label, and a whole one for discs with no liquid surface
    function bake(l) {
      const lv = s => { const z = s * B2; return z <= 48 ? 0 : z <= 104 ? 1 : z <= 210 ? 2 : z <= 420 ? 3 : 4; }, ring = cur === "pcd";
      for (const p of l) {
        const s = p.r * BD, okp = ok(p), money = p.ap || p.rel || p.paid, w = 1 / p.r, big = p.r > 5, rg = ring && p.s === "C", B = Math.max(B2, 2 + (rg ? 9 : 3) / p.r), z = Math.max(4, Math.ceil(s * B)), L4 = lv(s); p.B = B; p.live = [p.ga, p.gr, p.gp].some(v => v > -.985 && v < .995);
        const mk = (f, q = z) => { const c = document.createElement("canvas"); c.width = c.height = q; const x = c.getContext("2d"); x.translate(q / 2, q / 2); x.scale(s, s); f(x); return c; };
        const top = x => {
          if (big) x.drawImage((money ? SP.ov : SP.ovW)[L4], -1.36, -1.36, B2, B2);
          x.beginPath(); x.arc(0, 0, Math.max(.4, 1 - .6 * w), 0, 7); x.lineWidth = (big ? 1.4 : 1) * w; x.strokeStyle = okp ? C.appr : C.wait; x.stroke();
          if (rg) { x.beginPath(); x.arc(0, 0, 1 + 2.8 * w, 0, 7); x.strokeStyle = C.ink; x.lineWidth = 1.5 * w; x.stroke(); }
        };
        const under = x => { if (big) x.drawImage((okp ? SP.uA : SP.uW)[L4], -1.36, -1.36, B2, B2); else { x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fillStyle = okp ? U.gA : U.gW; x.fill(); } };
        p.un = money ? mk(under) : null; p.ov = money ? mk(top) : null;
        p.im = p.live ? null : mk(x => { under(x); const f = p.gp >= .995 ? U.paid : p.gr >= .995 ? U.unp : p.ga >= .995 ? U.appr : 0; if (f) { x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fillStyle = f; x.fill(); } top(x); });
        const had = p.lb; p.lb = p.lab ? mk(x => {
          const { y, fs, ls, h } = p.lab, u = -y, ly = ([[2, p.gp], [1, p.gr], [0, p.ga]].find(([, v]) => u < v) || [3])[0]; // the liquid the text sits on
          const dk = ly === 1 || ly === 3 && C.li; x.fillStyle = ly === 1 ? C.dark : ly === 3 ? C.ink : "#fff"; x.shadowColor = dk ? "rgba(255,255,255,.4)" : "rgba(8,6,24,.55)"; x.shadowBlur = 3 * BD; x.shadowOffsetY = dk ? 0 : .5 * BD; x.textAlign = "center"; x.textBaseline = "middle"; x.scale(w, w);
          let yy = y * p.r - h / 2 + fs / 2 + .5; x.font = `650 ${fs}px ${SANS}`; x.fillText(p.amt.toFixed(1) + "M", 0, yy); yy += fs / 2 + 9; x.font = `${dk ? 550 : 500} 12px ${SANS}`; for (const t of ls) { x.fillText(t, 0, yy); yy += 14; }
        }, Math.ceil(2 * s)) : null; if (p.lb && !had) p.lt = now;
      }
    }
    function disc(p, over) {
      const r = t0 < 2.4 && !reduced ? Math.min(p.r * p.sc, Math.max(L.ph ? 0 : 2, (p.y - OY) * .8)) : p.r * p.sc; if (r < .4 || !p.un && !p.im) return; const s = r * DPR, x = p.x * DPR, f = p.un ? p.fill : 1, h = s * p.B / 2; let y = p.y - (g === gD ? OY : 0); g.globalAlpha = p.al;
      if (p.im && f >= 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(p.im, x - h, y * DPR - h, 2 * h, 2 * h); }
      else {
        if (!reduced) y += Math.sin(now * .55 + p.ph) * Math.min(1.3, r * .03); y *= DPR; const w = 1 / r, big = r > 5;
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(p.un || p.im, x - h, y - h, 2 * h, 2 * h); if (!p.un) return;
        const lv = q => f >= 1 ? q : -1 + (q + 1) * f, amp = big ? (reduced ? .02 : Math.sin(now * 1.1 + p.ph) * .03) + cl(p.va * .035, -.16, .16) : 0;
        const an = p.a + (reduced ? 0 : Math.sin(now * .7 + p.ph * 1.7) * .02), men = r > 9 ? "rgba(255,255,255,.6)" : 0;
        g.setTransform(s, 0, 0, s, x, y); g.lineWidth = Math.max(1.1, r * .015) * w; g.rotate(an);
        if (p.fa > p.fr + .004) liquid(lv(p.fa), U.appr, amp, p.fa < .985 ? men : 0);
        if (p.fr > p.fp + .004) liquid(lv(p.fr), U.unp, amp, men);
        liquid(lv(p.fp), U.paid, -amp, men);
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(p.ov, x - h, y - h, 2 * h, 2 * h);
      }
      const ta = ss((p.al - .55) / .35) * ss((f - .7) / .3) * (reduced ? 1 : ss((now - p.lt) / .35)) * ss((p.sc - .75) / .2); if (p.lb && r > p.r * .8 && ta > .02) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = ta; g.drawImage(p.lb, x - s, (p.im && f >= 1 ? y * DPR : y) - s, 2 * s, 2 * s); }
      if (over) { g.globalAlpha = 1; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.beginPath(); g.arc(p.x, p.y - OY, r + 1.5, 0, 6.2832); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); }
    }
    // the amount (and on a large disc the project's name) sits where no surface line crosses it; small discs stay quiet
    function labels() {
      for (const p of P) {
        p.lab = null; if (p.hid || p.r <= (L.ph ? 23 : 26) || p.amt < .05) continue; const fs = +cl(p.r * .3, 12, 25).toFixed(1), sf = [p.ga, p.gr, p.gp].filter(v => v > -.97 && v < .97);
        const R = p.r - 1, aw = tw(p.amt.toFixed(1) + "M", `650 ${fs}px ${SANS}`) / 2 + 4, seat = h => { let b = null, bs = -9; for (let y = -.52; y <= .52; y += .04) { const e = Math.max(Math.abs(y * p.r - h / 2 + 2), Math.abs(y * p.r - h / 2 + fs - 2)); if (Math.abs(y) * p.r + h / 2 > p.r * .84 || e * e + aw * aw > R * R) continue; const c = Math.min(...sf.map(v => Math.abs(-v - y)), 1) * p.r - h / 2; if (c < 3) continue; const s = Math.min(c, 9) * .05 - Math.abs(y); if (s > bs) { bs = s; b = y; } } return b; };
        for (const n of p.name && p.r > 46 ? [2, 1, 0] : [0]) {
          const h = fs + (n ? 3 + n * 14 : 0), y = seat(h); if (y == null) continue; const ls = [];
          if (n) { const ws = p.name.split(/\s+/), f = `500 12px ${SANS}`, wAt = k => 2 * Math.sqrt(Math.max(0, p.r * p.r - (Math.abs(y * p.r - h / 2 + fs + 9 + k * 14) + 6) ** 2)) - 14; let i = 0; for (let k = 0; k < n && i < ws.length; k++) { let t = ws[i], a = wAt(k); if (tw(t, f) > a) break; i++; while (i < ws.length && tw(t + " " + ws[i], f) <= a) t += " " + ws[i++]; if (k === n - 1 && i < ws.length) { while (t && tw(t + "…", f) > a) t = t.slice(0, -1); t = t.replace(/[\s:,;.&(-]+$/, "") + "…"; } ls.push(t); } if (ls.length < Math.min(n, ls.length + (i < ws.length ? 1 : 0)) || !ls.length || i < ws.length && !ls[ls.length - 1].endsWith("…")) continue; if (ls[ls.length - 1].endsWith("…") && (ls[ls.length - 1].length < 5 || ls.join("").length < 13)) continue; }
          p.lab = { y, fs, ls, h: fs + (ls.length ? 3 + ls.length * 14 : 0) }; break;
        }
      }
    }
    function draw(Q) {
      let rest; const kk = hotK + "|" + sel, mv = grounds.some(b => Math.abs(b.a - b.to) > .01); rest = !reduced && quiet > .3 && !mv; if (rest !== wasRest) { wasRest = rest; dirty = 2; }
      alt = !alt; if ((dirty > 0 || mv || t0 < 1.2 || kk !== lastKK) && (alt || reduced || av < .021 || kk !== lastKK || rest)) { lastKK = kk; dirty--; g = gB; back(); if (rest) for (const p of Q) if (p.im) disc(p); g = gD; }
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, CH);
      for (let i = P.length; i--;) { const p = P[i]; if (p !== hov && !(rest && p.im) && (!p.hid || p.sc)) disc(p); } if (hov) disc(hov, 1);
      g.globalAlpha = 1;
    }
    let wasRest = false, alt = false;
    function seg(x0, x1, y, h, c, l, r) { // one stretch of money; l, r = rounded end
      const w = x1 - x0; if (w <= .3) return; const R = Math.min(h / 2, w / 2), rd = [l ? R : 1.5, r ? R : 1.5, r ? R : 1.5, l ? R : 1.5], q = g.createLinearGradient(0, y, 0, y + h), a = g.globalAlpha; C.bar[c].forEach((v, i) => q.addColorStop(i / 2, css(v))); g.fillStyle = q; rr(x0, y, w, h, rd); g.fill();
      if (w > 3) { g.strokeStyle = C.edge[c]; g.lineWidth = 1; g.globalAlpha = a * (c === "su" ? .8 : .9); if (c === "su") g.setLineDash([4, 3]); rr(x0 + .5, y + .5, w - 1, h - 1, rd); g.stroke(); g.setLineDash([]); }
      if (w > 14 && c !== "su") { g.globalAlpha = a * (C.li ? .6 : .36); rr(x0 + 5, y + Math.max(1.5, h * .16), w - 10, h > 12 ? 2 : 1, 1); g.fillStyle = "#fff"; g.fill(); } g.globalAlpha = a;
    }
    function back() {
      g.setTransform(DPR, 0, 0, DPR, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const e = reduced ? 1 : ss(t0 / .9), by = L.by, bh = L.bh, y1 = by + bh, k = hotK && IV[hotK] ? hotK : sel && IV[sel] ? sel : /udgeted|NotRel/.test(hotK || sel || "") ? "approved" : null;
      // each territory stands on a little light of its own colour, with no edge that could cut through a label
      for (const b of grounds) {
        const c = C.hx[b.hue], x0 = b.x - 14, w = b.w + 28, q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, css(c, C.li ? .13 : .15)); q.addColorStop(.55, css(c, C.li ? .06 : .07)); q.addColorStop(1, css(c, 0));
        g.save(); g.globalAlpha = b.a * e; g.translate(b.x + b.w / 2, b.y + b.h * .56); g.scale(w * .62, b.h * .56); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
      }
      g.globalAlpha = 1;
      if (L.ph) { // five steps, each as long as what it holds; the outlined or amber end is the part that has not moved on
        ROW.forEach(([a, b, s], i) => { const y = L.ry + i * L.rh + 39, hot = !k || k === a || k === b || hotK === b || sel === b, en = s[s.length - 1][1]; g.save(); g.globalAlpha = hot ? 1 : .32; g.beginPath(); g.rect(0, y - 2, L.bx + L.bw * (reduced ? 1 : ss((t0 - i * .1) / .8)), bh + 4); g.clip(); s.forEach(([u, v, c], j) => seg(X(u) + (j ? .75 : 0), X(v) - (v < en ? .75 : 0), y, bh, c, !u, v >= en)); g.restore(); });
        return;
      }
      const iv = k ? IV[k] : null; g.save(); g.beginPath(); g.rect(L.bx - 2, by - 14, L.bw * e + 4, bh + 24); g.clip();
      for (const [a, b, c] of PC) { g.globalAlpha = !iv || a >= iv[0] - .01 && b <= iv[1] + .01 ? 1 : .3; seg(X(a) + (a ? .75 : 0), X(b) - (b < T1 - E ? .75 : 0), by, bh, c, a <= E, b >= T1 - E); }
      g.restore();
      // a stem at the end of each total; an elbow keeps a label that had to step aside tied to its place
      for (const o of stems) {
        const a = cl(o.up ? o.a : o.at, L.bx + .6, L.bx + L.bw - .6), x = o.tie ? o.sx : a, y = o.up ? by - 1 : y1 + 1, end = o.up ? L.ty + 4 : y1 + 28, yl = o.up ? by - 1 - o.lv * 3.5 : y1 + 1 + o.lv * 3.5, rd = Math.min(3, Math.abs(x - a) / 2); g.strokeStyle = C.k[o.k]; g.lineWidth = k === o.k ? 2 : 1.25; g.globalAlpha = e * (k && k !== o.k ? .5 : .9);
        g.beginPath(); g.moveTo(a, y); if (o.tie) { g.lineTo(a, yl); g.arcTo(x, yl, x, end, rd); } g.lineTo(x, end); g.stroke();
      }
      if (iv && iv[1] - iv[0] > E) { const up = /^(su|df|approved|released)$/.test(k), y = up ? by - 4 : y1 + 4; g.globalAlpha = 1; g.strokeStyle = C.k[k]; g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.moveTo(X(iv[0]) + 2, y); g.lineTo(X(iv[1]) - 2, y); g.stroke(); g.lineCap = "butt"; }
    }

    /* ---------- go ---------- */
    { const cs = getComputedStyle(root), v = k => cs.getPropertyValue(k).trim(); SANS = v("--sans") || "Inter,system-ui,sans-serif"; SERIF = v("--serif") || "Fraunces,Georgia,serif"; }
    paint(); layout();
    if (!reduced) P.forEach(p => { if (L.ph) { p.x = p.tx == null ? W / 2 : p.tx * .8 + W * .1; p.y = L.fy; } else { const a = ok(p) ? IV.approved : IV.remaining; p.x = X(a[0]) + (X(a[1]) - X(a[0])) * ((p.i * .618) % 1); p.y = L.by + L.bh / 2; } p.vy = 60; p.go = .12 + (p.i % 29) * .013; }); else t0 = 9;
    mark();
    const ro = new ResizeObserver(() => { if (Math.abs(root.clientWidth - W) > 1) { layout(); if (reduced) wake(); } }); ro.observe(root);
    const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; last = 0; if (vis) wake(); }); io.observe(box);
    on(document, "visibilitychange", () => { last = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
    document.fonts && document.fonts.status !== "loaded" && document.fonts.ready.then(() => { if (!dead) { for (const k in mw) delete mw[k]; layout(t0 > ENT); if (t0 > ENT) place(cur); } }); wake();
    return { destroy() { dead = true; cancelAnimationFrame(raf); raf = 1; vis = false; ro.disconnect(); io.disconnect(); ac.abort(); box.remove(); }, setMode(m) { mode = m; paint(); baking = []; bake(P.filter(p => !p.hid)); P.forEach(p => { if (p.hid) p.un = p.ov = p.im = p.lb = null; }); stir = now; quiet = 0; mark(); wake(); } };
  }
};

export default CONCEPTS.projects;
