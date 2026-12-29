// Sample presentation 2: one project told as a story, from the proposal to the handover.
import { short, pct, count, cap, keep, day, dayShort, flat, curve, loop, arc, arch, block, NUM, SANS, SERIF, r1, alpha } from "./kit.js";
import { curveY } from "./review.js";

const DAY = 864e5, ms = (s) => Date.parse(String(s).slice(0, 10) + "T00:00:00Z"), MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const iso = (s) => { const m = /(\d{1,2}) (\w{3}) (\d{4})/.exec(s || ""); return m ? `${m[3]}-${String(MON[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null; };
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
// A hospital bed in one stroke, 200 wide, standing on y = 0.
const BED = [[0, 0], [12, 0], [12, -86], [12, -48], [24, -48], [30, -63], [60, -63], [67, -48], [178, -48], [178, -66], [178, -22], [12, -22], [178, -22], [178, 0], [200, 0]];
const HEART = [[0, 0], [34, 0], [48, -20], [62, 0], [80, 0], [94, 26], [112, -120], [132, 58], [146, 0], [168, 0], [186, -30], [206, 0], [240, 0]];
const items = (S, re) => S.lines.filter((x) => re.test(x.name)).reduce((s, x) => s + Number(x.qty || 0), 0);

export const skills = {
  id: "skills", title: "Clinical Skills Lab", sub: "One project, from proposal to handover", date: "October 2026", sort: "2026-10-13", cat: "Projects", tone: "deep",
  ok: (D) => !!(D.skill?.lines?.length && D.skill.tasks.length > 3),
  cards: [0, 4, 2, 6],
  slides: [
    { name: "Clinical Skills Lab", draw(p, L, t, D) {
      const y = L.port ? L.H - 330 : 742, x = L.port ? 470 : 640, k = L.port ? 1.15 : 1.25;
      p.label(L.M, L.port ? L.H * 0.44 : 128, D.org); p.next();
      const b = p.title("Clinical\nSkills Lab", { y: L.port ? L.H * 0.49 : 232, size: L.port ? 138 : 144, lh: 1.0, track: -2 }); p.next();
      p.body(L.M, b + 46, "From the first proposal to the handover: the story of one project.", { w: L.port ? 700 : 560, fill: t.ink });
      return { photo: D.photo("skills-lab-beds"), line: [[-20, y], [x, y], ...HEART.map(([a, c]) => [x + a * k, y + c * k]), [L.W + 20, y]] };
    } },
    { name: "Why it is needed", draw(p, L, t, D) {
      const S = D.skill, A = [[items(S, /bed/i), "ward beds"], [items(S, /simulator/i), "patient simulators"], [items(S, /trainer/i), "task trainers"]].filter((a) => a[0]);
      const e = p.title("One room where a mistake *teaches* and harms nobody.", { w: L.port ? 770 : 1000 }); p.next(2);
      const n = L.port ? 4 : 8, w = (L.W - 2 * L.M) / n, k = w / 200, base = L.port ? L.H - 330 : 712, line = [[-20, base]];
      for (let i = 0; i < n; i++) line.push(...BED.map(([x, y]) => [L.M + i * w + x * k, base + y * k])); line.push([L.W + 20, base]);
      A.forEach(([v, s], i) => { p.next(); const x = L.port ? L.M : L.M + i * 430, y = L.port ? e + 120 + i * 230 : e + 84, b = p.figure(x, y, String(v), { size: L.port ? 120 : 112, fill: i ? t.ink : t.acc }); p.body(L.port ? x + 230 : x, L.port ? y + 34 : b + 34, s, { size: L.port ? 38 : 24 }); });
      return { line };
    } },
    { name: "Where the budget goes", draw(p, L, t, D) {
      const S = [...D.skill.lines].sort((a, b) => b.v - a.v), total = S.reduce((s, x) => s + x.v, 0), sim = S.filter((x) => /simulator/i.test(x.name)).reduce((s, x) => s + x.v, 0);
      const e = p.title(`*${pct(sim / total)}* of the budget is patient simulators.`, { w: L.port ? 770 : 760 }); p.next(2); let c = 0;
      if (L.port) {
        const y0 = e + 90, hh = (L.H - 250 - y0) / S.length, max = 300, line = [[L.M, y0]];
        S.forEach((x, i) => { c += x.v; const w = (c / total) * max, y = y0 + i * hh; line.push([L.M + w, y], [L.M + w, y + hh]); p.next(); p.text(L.M + max + 54, y + 20, short(x.v), { font: NUM, weight: 500, size: 40, num: true, track: -0.8 }); p.small(L.M + max + 54, y + 62, cut(x.name, 31), { size: 27 }); });
        return { line };
      }
      const x0 = L.M, w = (L.W - 2 * L.M) / S.length, base = 762, h = 500, line = [[-20, base], [x0, base]];
      S.forEach((x, i) => { c += x.v; const y = base - (c / total) * h; line.push([x0 + i * w, y], [x0 + (i + 1) * w, y]); p.next(); const nm = block(0, 0, x.name, { size: 16.5, w: w - 26, lh: 1.3 }), ly = i < 2 ? y - 34 - nm.bottom - 34 : y + 26; p.text(x0 + i * w + 14, ly, short(x.v), { font: NUM, weight: 500, size: 28, num: true, track: -0.5 }); p.small(x0 + i * w + 14, ly + 34, x.name, { size: 16.5, w: w - 26, lh: 1.3 }); });
      line.push([L.W + 20, base - h]); p.next(); p.label(L.W - L.M, base - h - 40, `Total ${D.currency} ${short(total, 0)}`, { anchor: "end", fill: t.acc }); return { line, area: base };
    } },
    { name: "Approved in weeks", draw(p, L, t, D) {
      const S = D.skill, sent = S.pdd.submitted_on, rec = iso((S.pdd.approvals?.find((a) => a.role === "Head PMO") || S.pdd.approvals?.[0])?.when), A = [[sent, "Proposal sent", "One document: need, cost table, dates, quotations."], rec && [rec, "PMO approves it", "The automatic checks and a second pair of eyes agree."], [S.relDate, "Budget released", `${D.currency} ${short(S.rel)} to start with, and the work begins.`]].filter((x) => x && x[0]);
      const days = Math.round((ms(S.relDate) - ms(sent)) / DAY), e = p.title(`From the proposal to the first budget in *${keep(days + " days")}*.`, { w: L.port ? 770 : 1000 }); p.next(2);
      if (L.port) { const x = L.M + 26, y0 = e + 170, step = (L.H - 420 - y0) / (A.length - 1), line = [[x + 40, y0 - 120]]; A.forEach(([d, a, b], i) => { const y = y0 + i * step, xx = x + [0, 34, 6][i]; line.push([xx, y]); p.next(2); p.dot(xx, y, 12); p.text(x + 110, y - 50, day(d), { font: NUM, weight: 500, size: 40, fill: t.acc }); const q = p.text(x + 110, y + 4, a, { size: 36, weight: 600 }); p.small(x + 110, q + 26, b, { size: 29, w: L.W - L.M - x - 120 }); }); line.push([x + 40, L.H - 230]); return { line: curveY(line) }; }
      const x0 = L.M + 40, x1 = 1130, X = (d) => x0 + ((ms(d) - ms(sent)) / (ms(S.relDate) - ms(sent))) * (x1 - x0), ys = [640, 560, 430], line = [[-20, 660]];
      A.forEach(([d, a, b], i) => { const x = X(d), y = ys[i]; line.push([x, y]); p.next(2); p.dot(x, y, 9); p.text(x, y + 46, day(d), { font: NUM, weight: 500, size: 30, fill: t.acc }); const q = p.text(x, y + 92, a, { size: 25, weight: 600 }); p.small(x, q + 17, b, { w: 330, size: 19 }); });
      line.push([L.W + 20, 330]); return { line: curve(line), area: L.H + 10 };
    } },
    { name: "The plan and the truth", draw(p, L, t, D) {
      const T = D.skill.tasks.filter((x) => !x.mile || /handover/i.test(x.name)).slice(0, 12), e = p.title("One line shows where the work *really* is.", { w: L.port ? 770 : 1380 }); p.next(2);
      const d0 = Math.min(...T.map((x) => ms(x.s))) - 4 * DAY, d1 = Math.max(...T.map((x) => ms(x.e))) + 6 * DAY, x0 = L.port ? L.M + 372 : L.M + 420, x1 = L.W - L.M, X = (d) => x0 + ((d - d0) / (d1 - d0)) * (x1 - x0), y0 = e + (L.port ? 120 : 116), y1 = L.port ? L.H - 330 : 742, rh = (y1 - y0) / T.length, now = X(D.now), line = [[now, y0 - 40]];
      for (let m = 8; m <= 12; m++) { const x = X(Date.UTC(2026, m - 1, 1)); if (x >= x0 - 2 && (!L.port || m % 2)) p.put(`${`<line x1="${r1(x)}" x2="${r1(x)}" y1="${y0 - 14}" y2="${y1}" stroke="${t.faint}" stroke-width="1.4"/>`}${block(x + 8, y1 + 20, ["Aug", "Sep", "Oct", "Nov", "Dec"][m - 8], { size: L.port ? 24 : 16, fill: t.mut }).svg}`); }
      T.forEach((x, i) => { const y = y0 + i * rh, s = ms(x.s), en = ms(x.e), bh = L.port ? 20 : 16, by = y + rh / 2 - bh / 2, w = Math.max(10, X(en) - X(s)); p.next(i % 2); 
        p.put(`<rect x="${r1(X(s))}" y="${r1(by)}" width="${r1(w)}" height="${bh}" rx="${bh / 2}" fill="${alpha(t.ink, 0.16)}"/>${x.pct ? `<rect x="${r1(X(s))}" y="${r1(by)}" width="${r1(Math.max(bh, (w * x.pct) / 100))}" height="${bh}" rx="${bh / 2}" fill="${alpha(t.ink, x.pct === 100 ? 0.42 : 0.62)}"/>` : ""}`);
        if (L.port) { const nm = block(0, 0, x.name, { size: 25, w: 340, lh: 1.22 }); p.small(L.M, by + bh / 2 - nm.bottom / 2, x.name, { size: 25, w: 340, lh: 1.22, fill: x.pct === 100 ? t.mut : t.ink }); } else p.small(L.M, by - 1, cut(x.name, 40), { size: 19, fill: x.pct === 100 ? t.mut : t.ink });
        const real = x.pct >= 100 || s > D.now ? now : X(s + (en - s) * (x.pct / 100)); line.push([real, by + bh / 2]); });
      line.push([now, y1 + (L.port ? 60 : 30)]); p.next(3); p.label(now, y0 - (L.port ? 84 : 68), dayShort(D.today), { anchor: "middle", fill: t.acc });
      p.small(L.M, y1 + (L.port ? 76 : 20), L.port ? "Left of today: behind. On the line: on time." : "Left of today: behind the plan.", { size: L.port ? 28 : 17 }); return { line, quiet: false };
    } },
    { name: "What has arrived", draw(p, L, t, D) {
      const A = D.skill.deliverables.slice(0, 8), got = A.filter((x) => x.got).length, y0 = L.port ? L.H * 0.42 : L.top, e = p.title(`${cap(count(got, "delivery", "deliveries"))} in, *${count(A.length - got, "to go", "to go")}*.`, { y: y0, w: L.port ? 770 : 640 }); p.next(2);
      let y = e + (L.port ? 70 : 62); const x = L.M, line = [[L.port ? x + 14 : -20, y - 30], [x + 14, y - 30]], step = L.port ? Math.min(86, (L.H - 200 - y) / A.length) : Math.min(64, (770 - y) / A.length);
      [...A].sort((a, b) => b.got - a.got).forEach((q) => { const s = L.port ? 30 : 22; if (q.got) line.push([x + 14, y + 6], [x + 4, y + 6], [x + 14, y + 17], [x + 34, y - 8], [x + 14, y + 17]); p.next(); if (!q.got) p.put(`<circle cx="${x + 14}" cy="${y + 8}" r="${L.port ? 11 : 9}" fill="${t.bg}" stroke="${t.hair}" stroke-width="2.5"/>`); p.text(x + 60, y - (L.port ? 3 : 0), `${q.qty ? q.qty + " × " : ""}${cut(q.name, L.port ? 40 : 38)}`, { size: s, fill: q.got ? t.ink : t.mut, weight: q.got ? 600 : 400 }); y += step; });
      line.push([x + 14, L.port ? L.H - 160 : L.H + 20]); return { photo: D.photo("skills-lab-gas") || D.photo("skills-lab-beds"), line, quiet: true };
    } },
    { name: "The one risk that matters", draw(p, L, t, D) {
      const S = D.skill, x = S.tasks.find((q) => q.be && ms(q.e) > ms(q.be)) || S.tasks.at(-1), late = Math.max(0, Math.round((ms(x.e) - ms(x.be || x.e)) / DAY)), end = S.end, spare = Math.round((ms(end) - ms(x.e)) / DAY);
      const e = p.title(late ? `The simulators come *${keep(late + " days")}* later. The handover holds.` : "The simulators set the pace.", { w: L.port ? 770 : 1050 }); p.next(2);
      const from = ms("2026-10-10"), to = ms(end) + 8 * DAY, px = L.port, base = px ? e + 560 : 600, X = (d) => L.M + ((ms(d) - from) / (to - from)) * (L.W - 2 * L.M), a = X(D.today), b = X(x.be), c = X(x.e), d = X(end), hop = Math.min(210, (c - b) * 0.9 + 60);
      const line = [[-20, base], [b, base], ...arc((b + c) / 2, base, (c - b) / 2, 180, 360).map(([u, v]) => [u, base - ((base - v) / ((c - b) / 2)) * hop]), [L.W + 20, base]];
      const mark = (xx, up, big, small, o = {}) => { p.next(); p.dot(xx, base, px ? 11 : 9, o.fill || t.line, !o.dim); p.text(xx + (o.dx || 0), up ? base - 96 : base + 40, big, { font: NUM, weight: 500, size: px ? 34 : 28, anchor: o.anchor || "middle", fill: o.text || t.ink }); p.small(xx + (o.dx || 0), up ? base - 54 : base + (px ? 84 : 76), small, { size: px ? 26 : 18, anchor: o.anchor || "middle", w: px ? 190 : 230 }); };
      mark(a, false, "Today", dayShort(D.today)); mark(b, false, dayShort(x.be), "planned", { dim: true, fill: t.hair, text: t.mut }); mark(c, px, dayShort(x.e), "new arrival", { text: t.acc, anchor: px ? "start" : "middle", dx: px ? 24 : 0 }); mark(d, false, dayShort(end), "handover", { anchor: px ? "end" : "middle" });
      p.next(); p.text((b + c) / 2, base - hop - (px ? 60 : 50), keep(`+${late} days`), { font: NUM, weight: 500, size: px ? 40 : 34, anchor: "middle", fill: t.acc });
      p.next(2); const y = px ? base + 230 : base + 146; p.body(L.M, y, `${cap(count(spare, "day"))} remain for installation, training and handover. ${S.risk?.fix || "The vendor reports every week."}`, { w: px ? 770 : 980, size: px ? 33 : 24 }); return { line };
    } },
    { name: "Handover on 29 December", draw(p, L, t, D) {
      const S = D.skill, N = S.tasks.filter((x) => ms(x.e) > D.now && x.pct < 100).sort((a, b) => a.e.localeCompare(b.e)).slice(0, 5), cx = L.port ? L.W / 2 : L.W - 430, base = L.port ? L.H * 0.36 : 742, w = L.port ? 320 : 400, h = L.port ? 400 : 500;
      const e = p.title(`The doors open on *${keep(day(S.end))}*.`, { y: L.port ? base + 100 : 150, w: L.port ? 770 : 760, size: L.port ? 84 : 80 }); p.next(2); let y = e + (L.port ? 80 : 74);
      N.forEach((q) => { p.next(); p.text(L.M, y, dayShort(q.e), { font: NUM, weight: 500, size: L.port ? 32 : 24, fill: t.acc, num: true }); y = p.text(L.M + (L.port ? 170 : 130), y, cut(q.name, L.port ? 36 : 44), { size: L.port ? 32 : 24 }) + (L.port ? 48 : 36); });
      p.next(2); const m = cx, k = w * 0.3; p.put(`<path d="M${m} ${base - h * 0.62}v${k}M${m - k / 2} ${base - h * 0.62 + k / 2}h${k}" stroke="${t.line}" stroke-width="${w * 0.075}" stroke-linecap="round" fill="none"/>`);
      return { line: [[-20, base], ...arch(cx, base, w, h), [L.W + 20, base]] };
    } },
  ],
};
void flat; void loop; void SANS; void SERIF;
