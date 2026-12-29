// Sample presentation 1: the monthly portfolio review for senior management.
import { short, pct, count, needs, cap, day, dayShort, flat, curve, arch, box, block, NUM, SANS, SERIF, r1, alpha } from "./kit.js";

const DAY = 864e5, ms = (s) => Date.parse(String(s).slice(0, 10) + "T00:00:00Z");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export const review = {
  id: "review", title: "Portfolio Review", sub: "Monthly review for senior management", date: "October 2026", sort: "2026-10-15", cat: "Portfolio reviews", tone: "night",
  cards: [0, 3, 4, 5],
  slides: [
    { name: "Portfolio Review", draw(p, L, t, D) {
      const y = L.port ? L.H * 0.7 : 640;
      p.label(L.M, L.port ? 150 : 128, D.org); p.next();
      const b = p.title("Portfolio\nReview", { y: L.port ? 330 : 236, size: L.port ? 150 : 150, lh: 1.0, track: -2 }); p.next();
      p.body(L.M, b + (L.port ? 54 : 46), `October 2026. ${cap(count(D.projects.length, "capital project"))} on ${D.sites.length} ${D.words.sites}, in one fiscal year.`, { w: L.port ? 700 : 520 });
      return { line: curve([[-20, y + 60], [L.W * 0.22, y + 66], [L.W * 0.46, y + 40], [L.W * 0.7, y - (L.port ? 60 : 130)], [L.W * 0.86, y - (L.port ? 130 : 300)], [L.W + 20, y - (L.port ? 170 : 400)]]), area: L.H + 10 };
    } },
    { name: "Five projects carry the year", draw(p, L, t, D) {
      const n = D.projects.length; needs(n > 7 && D.total > 0); const top = D.projects.slice(0, 5), share = top.reduce((s, x) => s + x.df, 0) / D.total;
      const e = p.title(`${n} projects. The five largest carry *${pct(share)}* of the budget.`, { w: L.port ? 770 : 1120 }); p.next();
      const x0 = L.M, x1 = L.W - L.M, base = L.port ? L.H - 420 : 742, h = L.port ? 560 : 356, w = (x1 - x0) / n, max = D.projects[0].df, line = [[-20, base], [x0, base]];
      D.projects.forEach((q, i) => { const y = base - (q.df / max) * h; line.push([x0 + i * w, y], [x0 + (i + 1) * w, y]); }); line.push([x1, base], [L.W + 20, base]);
      p.next(3); for (let i = 0; i < 5; i++) { const y = base - (top[i].df / max) * h; p.next(0).put(`<rect x="${r1(x0 + i * w)}" y="${r1(y)}" width="${r1(w)}" height="${r1(base - y)}" fill="${alpha(t.line, 0.2)}"/>`); }
      const lx = L.port ? L.M : L.W - L.M - 560; let ly = L.port ? base + 56 : e + 44;
      top.forEach((q, i) => { p.next(); const a = p.text(lx, ly, String(i + 1), { font: NUM, weight: 500, size: L.port ? 27 : 19, fill: t.acc }); p.text(lx + (L.port ? 44 : 34), ly, cut(q.name, L.port ? 38 : 40), { size: L.port ? 28 : 20 }); p.text(L.W - L.M, ly, short(q.df), { font: NUM, weight: 500, size: L.port ? 28 : 20, anchor: "end", num: true }); ly = a + (L.port ? 34 : 19); });
      if (!L.port) p.small(x0, base + 30, `Every step is one project, the largest first. Total: ${D.currency} ${short(D.total)}.`);
      return { line, area: base };
    } },
    { name: "From asked to paid", draw(p, L, t, D) {
      needs(D.asked >= D.total && D.released > 0);
      const S = [["Asked for", D.asked, `${D.proposals} proposals`], ["Recommended", D.total, `${D.projects.length} projects`], ["Approved", D.approved, `${D.approvedN} projects`], ["Released", D.released, "to the projects"], ["Paid", D.paid, "to suppliers"]];
      const e = p.title(`Of every 100 asked for, *${Math.round((D.released / D.asked) * 100)}* are already at work.`, { w: L.port ? 770 : 1000 }); p.next(2);
      if (L.port) {
        const y0 = e + 110, hh = (L.H - 230 - y0) / 5, max = 330, tx = L.M + max + 60, line = [[L.M, y0 - 20]];
        S.forEach(([k, v, s], i) => { const y = y0 + i * hh, w = Math.max(10, (v / D.asked) * max); line.push([L.M + w, y - 20], [L.M + w, y + hh - 20]); p.next(); if (i) p.rule(L.M + w + 14, y - 20, L.W - L.M, y - 20, { stroke: t.faint }); p.text(tx, y + 14, short(v), { font: NUM, weight: 500, size: 66, num: true, track: -1.4, fill: i === 3 ? t.acc : t.ink }); p.text(tx, y + 84, k, { size: 31, weight: 600 }); p.small(tx, y + 124, s, { size: 27 }); });
        line.push([L.M, y0 + 5 * hh - 20]); return { line };
      }
      const x0 = L.M, w = (L.W - 2 * L.M) / 5, base = 752, h = 344, line = [[-20, base - (S[0][1] / D.asked) * h]];
      S.forEach(([k, v, s], i) => { const y = base - (v / D.asked) * h, x = x0 + i * w; line.push([i ? x : -20, y], [x + w, y]); p.next(); const ty = y - 112, tx = x + (i ? 20 : 2); p.text(tx, ty, short(v), { font: NUM, weight: 500, size: 50, num: true, track: -1.2, fill: i === 3 ? t.acc : t.ink }); p.text(tx, ty + 52, k, { size: 21, weight: 600 }); p.small(tx, ty + 79, s, { size: 17 }); if (i) p.rule(x, y, x, base, { dash: "2 9" }); });
      line.push([L.W + 20, line.at(-1)[1]]); p.small(x0, base + 28, `In ${D.currency}, fiscal year 2026-27.`); return { line, area: base };
    } },
    { name: "Released against the plan", draw(p, L, t, D) {
      needs(D.months.length > 5 && D.releases.length);
      let cum = 0; const plan = D.months.map((m) => (cum += m.v)), max = cum, end = ms("2027-07-01"), start = ms("2026-07-01"), x0 = L.M, x1 = L.W - L.M, base = L.port ? L.H - 330 : 742, h = L.port ? 660 : 420;
      const X = (d) => x0 + ((d - start) / (end - start)) * (x1 - x0), Y = (v) => base - (v / max) * h;
      const upTo = D.months.filter((m) => ms(m.m + "-28") < D.now - 12 * DAY).length, planned = plan[upTo - 1] || 0;
      const last = D.months[Math.max(0, upTo - 1)].m, diff = D.releases.reduce((a, q) => a + (q.d.slice(0, 7) <= last ? q.v : 0), 0) / (planned || 1), e = p.title(diff >= 0.98 ? `Budget reaches the projects *as planned*.` : `*${pct(diff)}* of the budget planned to the end of ${LONG[+last.slice(5) - 1]} had reached the projects by then.`, { w: L.port ? 770 : 1180 }); p.next(2);
      D.months.forEach((m, i) => { if (L.port && i % 2) return; p.put(block(x0 + ((i + 0.5) / 12) * (x1 - x0), base + 26, MONTHS[+m.m.slice(5) - 1], { size: L.port ? 25 : 17, fill: t.mut, anchor: "middle" }).svg); });
      const line = [[x0, base], ...plan.map((v, i) => [X(Date.UTC(2026, 7 + i, 1)), Y(v)])], got = [[x0, base]]; let r = 0; for (const q of D.releases) { r += q.v; const x = X(Math.min(ms(q.d), D.now)); if (x > got.at(-1)[0] + 1) got.push([x, Y(r)]); else got.at(-1)[1] = Y(r); } const nowX = X(D.now); if (got.at(-1)[0] < nowX - 1) got.push([nowX, Y(r)]);
      p.next(3).put(`<path d="M${curve(got).map((a) => r1(a[0]) + " " + r1(a[1])).join("L")}" fill="none" stroke="${t.two}" stroke-width="5" stroke-linecap="round"/>`); p.rule(nowX, base, nowX, base - h * 0.62, { dash: "2 8" });
      p.next(); p.dot(nowX, Y(r), 7, t.two); const tx = nowX + (L.port ? 26 : 30);
      p.text(tx, Y(r) + (L.port ? 6 : 16), short(D.released), { font: NUM, weight: 500, size: L.port ? 62 : 54, num: true, track: -1.4, fill: t.twoText }); p.small(tx, Y(r) + (L.port ? 72 : 74), `released by ${day(D.today)}`);
      p.next(); p.text(x1, Y(max) - (L.port ? 84 : 74), short(max), { font: NUM, weight: 500, size: L.port ? 50 : 40, num: true, anchor: "end", track: -1, fill: t.acc }); p.small(x1, Y(max) - (L.port ? 34 : 34), "the plan for the year", { anchor: "end" });
      return { line: curve(line), area: base };
    } },
    { name: "Where the budget goes", draw(p, L, t, D) {
      const S = D.sites; needs(S.length > 2 && S[0].df > 0); const a = S.slice(0, S.length > 4 ? 3 : 1), share = a.reduce((s, x) => s + x.df, 0) / D.total;
      const e = p.title(`${a.map((x) => x.site).join(", ").replace(/, ([^,]*)$/, " and $1")} ${a.length > 1 ? "carry" : "carries"} *${pct(share)}*.`, { w: L.port ? 770 : 1120 }); p.next(2);
      if (L.port) {
        const y0 = e + 90, step = (L.H - 240 - y0) / S.length, max = 330, line = [[L.M, y0 - 30]];
        S.forEach((s, i) => { const y = y0 + (i + 0.5) * step; if (i) line.push([L.M + 4, y0 + i * step]); line.push([L.M + 16 + (s.df / S[0].df) * max, y]); p.next(); p.text(L.M + max + 70, y - 30, s.site, { size: 33, weight: 600 }); p.small(L.M + max + 70, y + 12, `${short(s.df)} · ${count(s.n, "project")}`, { size: 28 }); });
        line.push([L.M, L.H - 236]); return { line: curveY(line) };
      }
      const x0 = L.M, w = (L.W - 2 * L.M) / S.length, base = 720, h = 330, line = [[-20, base]];
      S.forEach((s, i) => { const cx = x0 + (i + 0.5) * w, y = base - (s.df / S[0].df) * h; line.push([x0 + i * w + (i ? 0 : -6), base - 6], [cx, y]); p.next(); p.text(cx, y - 58, short(s.df), { font: NUM, weight: 500, size: 34, anchor: "middle", num: true, track: -0.8, fill: i < 3 ? t.acc : t.ink }); const nb = p.text(cx, base + 26, s.site, { size: 19, weight: 600, anchor: "middle", w: w - 12, lh: 1.25 }); p.small(cx, nb + 13, count(s.n, "project"), { size: 17, anchor: "middle" }); });
      line.push([L.W - L.M, base - 6], [L.W + 20, base]); return { line: curve(line), area: base };
    } },
    { name: "The path of an approval", draw(p, L, t, D) {
      const S = [["In preparation", D.stages.prep], ["Finance", D.stages.df], ["Executive Director", D.stages.ed], ["Senior management", D.stages.mt], ["Approved", D.stages.approved], ["Closed", D.stages.closed]], wait = D.stages.df.n + D.stages.ed.n + D.stages.mt.n;
      needs(wait); const v = D.stages.df.v + D.stages.ed.v + D.stages.mt.v, e = p.title(`${cap(count(wait, "project"))} worth *${D.currency} ${short(v)}* ${wait === 1 ? "waits" : "wait"} for a decision.`, { w: L.port ? 770 : 1060 }); p.next(2);
      const max = Math.max(...S.map((s) => s[1].n)), R = (n) => (L.port ? 30 : 30) + Math.sqrt(n / max) * (L.port ? 56 : 72);
      if (L.port) {
        const y0 = e + 190, step = (L.H - 290 - y0) / 5, x = L.M + 90, line = [[x, y0 - 130]];
        S.forEach(([k, s], i) => { const y = y0 + i * step; line.push([x + (i % 2 ? 26 : -8), y]); p.next(); ring(p, t, line.at(-1)[0], y, R(s.n), s.n, i > 0 && i < 4); p.text(x + 130, y - 22, k, { size: 33, weight: 600 }); p.small(x + 130, y + 22, `${D.currency} ${short(s.v)}`, { size: 28 }); });
        line.push([x, L.H - 180]); return { line: curveY(line) };
      }
      const y0 = 530, w = (L.W - 2 * L.M) / S.length, line = [[-20, y0 + 40]];
      S.forEach(([k, s], i) => { const x = L.M + (i + 0.5) * w, y = y0 + (i % 2 ? 34 : -30); line.push([x, y]); p.next(); ring(p, t, x, y, R(s.n), s.n, i > 0 && i < 4); p.text(x, y + R(s.n) + 30, k, { size: 20, weight: 600, anchor: "middle" }); p.small(x, y + R(s.n) + 60, `${D.currency} ${short(s.v)}`, { size: 18, anchor: "middle" }); });
      line.push([L.W + 20, y0]); return { line: curve(line) };
    } },
    { name: "What finishes next", draw(p, L, t, D) {
      const A = [...D.late.map((q) => ({ ...q, late: true })), ...D.soon].sort((a, b) => a.end.localeCompare(b.end)).slice(0, 9); needs(A.length); const e = p.title(!D.soon.length ? `*${cap(count(D.late.length, "project"))}* ${D.late.length === 1 ? "is" : "are"} late, nothing else is due in the next three months.` : `${cap(count(D.soon.length, "project"))} ${D.soon.length === 1 ? "is" : "are"} due in the next three months${D.late.length ? `, *${count(D.late.length, "is", "are").replace(/ (is|are)$/, "")}* already late` : ""}.`, { w: L.port ? 770 : 1080 }); p.next(2);
      const from = Math.min(D.now - 20 * DAY, ...A.map((q) => ms(q.end) - 5 * DAY)), to = D.now + 96 * DAY, max = Math.max(...A.map((q) => q.df));
      if (L.port) {
        const y0 = e + 90, y1 = L.H - 250, Y = (d) => y0 + ((d - from) / (to - from)) * (y1 - y0), x = L.M + 10, line = [[x, y0 - 40]]; let ly = -99; const fit = A.map((q) => (ly = Math.max(Y(ms(q.end)) - 26, ly + 86))), over = Math.max(0, fit.at(-1) - (y1 + 6)); needs(fit[0] - over >= y0 - 60 || A.length < 6); ly = -99;
        A.forEach((q) => { const y = Y(ms(q.end)), w = 46 + (q.df / max) * 130; line.push([x, y - 13], [x + w, y], [x, y + 13]); const ty = Math.max(y - 26 - over, ly + 86); ly = ty; p.next(); if (Math.abs(ty + 14 - y) > 12) p.put(`<path d="M${r1(x + w + 10)} ${r1(y)}L${x + 216} ${r1(ty + 14)}" stroke="${t.hair}" stroke-width="1.5" fill="none"/>`); p.text(x + 230, ty, cut(q.name, 30), { size: 29, weight: 600, fill: q.late ? t.bad : t.ink }); p.small(x + 230, ty + 36, `${day(q.end)} · ${q.done}% done`, { size: 26 }); });
        line.push([x, y1 + 40]); const yn = Y(D.now); p.next(); p.rule(x - 40, yn, x + 74, yn, { stroke: t.line, sw: 2.5 }); p.label(x + 90, yn - 8, "Today", { fill: t.acc }); return { line };
      }
      const base = 700, X = (d) => L.M + ((d - from) / (to - from)) * (L.W - 2 * L.M), line = [[-20, base]], rows = [], top = e + 46, gap = 66;
      A.forEach((q) => {
        const x = (q.x = X(ms(q.end)));
        const label = cut(q.name, 38), note = `${dayShort(q.end)} · ${q.done}% done`, wd = Math.max(block(0, 0, label, { size: 19, weight: 600 }).w, block(0, 0, note, { size: 17 }).w);
        let k = 0, right = false; for (; k < 9; k++) { const free = rows[k] ?? -1e9; if (x + 14 + wd < L.W - 40 && free < x - 6) { right = false; break; } if (free < x - 14 - wd - 24) { right = true; break; } }
        rows[k] = right ? x : x + 14 + wd; Object.assign(q, { k, right, label, note, wd });
      });
      const most = Math.floor((base - 76 - top) / gap); for (let i = A.length - 1; i >= 0; i--) if (A[i].k >= most) A.splice(i, 1); const used = Math.max(...A.map((q) => q.k)) + 1, room = Math.min(170, base - (top + used * gap + Math.max(0, 3 - used) * 30) - 14);
      A.forEach((q) => { q.h = room * (0.34 + 0.66 * (q.df / max)); line.push([q.x - 11, base], [q.x, base - q.h], [q.x + 11, base]); }); const rowY = (q) => top + (used - 1 - q.k) * gap + Math.max(0, 3 - used) * 30; p.next(); A.forEach((q) => p.rule(q.x, base - q.h - 8, q.x, rowY(q) - 2, { sw: 1.3 })); A.forEach((q) => { p.next(); const y = rowY(q), tx = q.right ? q.x - 14 : q.x + 14, o = { anchor: q.right ? "end" : "start" }; p.put(`<rect x="${r1(q.right ? tx - q.wd - 8 : tx - 6)}" y="${r1(y - 10)}" width="${r1(q.wd + 14)}" height="56" fill="${t.bg}"/>`); p.text(tx, y, q.label, { size: 19, weight: 600, fill: q.late ? t.bad : t.ink, ...o }); p.small(tx, y + 27, q.note, { size: 17, ...o }); });
      line.push([L.W + 20, base]); const xn = X(D.now); p.next(); p.rule(xn, base + 44, xn, base - 20, { stroke: t.line, dash: "2 8" }); p.label(xn, base + 60, "Today", { fill: t.acc, anchor: "middle" });
      for (let m = 0; m < 5; m++) { const d = Date.UTC(2026, 9 + m, 1), x = X(d); if (x > L.M && x < L.W - L.M && Math.abs(x - xn) > 80) p.put(block(x, base + 26, MONTHS[(9 + m) % 12], { size: 17, fill: t.mut, anchor: "middle" }).svg); }
      return { line };
    } },
    { name: "Risks worth your time", draw(p, L, t, D) {
      const R = D.risks; needs(R.length > 2); const top = R.slice(0, 3), high = R.filter((r) => r.p * r.i >= 6).length, e = p.title(`${R.length} open risks. *${cap(count(high, "one", "of them"))}* ${high === 1 ? "needs" : "need"} your attention.`, { w: L.port ? 770 : 1000 }); p.next(2);
      const s = L.port ? 560 : 408, x0 = L.port ? L.M + 60 : L.M + 40, y0 = L.port ? e + 90 : e + 62, c = s / 3, cx = (v) => x0 + (v - 0.5) * c, cy = (v) => y0 + s - (v - 0.5) * c, seen = {};
      const line = [[L.port ? L.M + 60 : -20, y0 + (L.port ? 0 : 0)], [x0 + c, y0], [x0 + c, y0 + c], [x0 + 2 * c, y0 + c], [x0 + 2 * c, y0 + 2 * c], [x0 + 3 * c, y0 + 2 * c], [x0 + 3 * c, y0 + s], [L.port ? x0 + s : x0 + s, y0 + s]];
      p.under([0, 1, 2, 3].map((k) => `<line x1="${x0}" x2="${x0 + s}" y1="${r1(y0 + k * c)}" y2="${r1(y0 + k * c)}" stroke="${t.faint}" stroke-width="1.5"/><line y1="${y0}" y2="${y0 + s}" x1="${r1(x0 + k * c)}" x2="${r1(x0 + k * c)}" stroke="${t.faint}" stroke-width="1.5"/>`).join(""));
      p.next(2); R.forEach((r) => { const k = r.p + "-" + r.i, n = (seen[k] = (seen[k] || 0) + 1) - 1, hot = r.p * r.i >= 6, dx = ((n % 4) - 1.5) * (c / 5), dy = (Math.floor(n / 4) - 0.5) * (c / 4.4); p.put(`<circle cx="${r1(cx(r.p) + dx)}" cy="${r1(cy(r.i) + dy)}" r="${L.port ? 13 : 9}" fill="${hot ? t.line : t.hair}"/>`); });
      p.next(); const ax = { size: L.port ? 26 : 17, fill: t.mut, anchor: "middle" }, my = y0 + s / 2 + c / 2; p.put(block(x0 + s / 2, y0 + s + 26, "How likely  →", ax).svg); p.put(`<g transform="rotate(-90 ${x0 - 40} ${my})">${block(x0 - 40, my, "How serious  →", ax).svg}</g>`);
      let x = L.port ? L.M : x0 + s + 130, y = L.port ? y0 + s + 120 : y0 + 6, w = L.W - L.M - x;
      for (const r of top) { p.next(2); const a = p.text(x, y, r.title, { size: L.port ? 32 : 26, weight: 600, w, lh: 1.3 }); const b = p.small(x, a + (L.port ? 24 : 18), `${r.project} · ${r.owner || "no owner"}`, { w, size: L.port ? 26 : 19 }); y = b + (L.port ? 52 : 44); }
      return { line, quiet: true };
    } },
    { name: "What we need from you", draw(p, L, t, D) {
      const mt = D.stages.mt.top, wait = D.waiting[0], late = D.late[0], A = [];
      if (mt) A.push([`Decide on ${mt.name}.`, `${D.currency} ${short(mt.df)}, with senior management.`]); if (wait) A.push([`Release the first budget for ${wait.name}.`, `Approved with ${D.currency} ${short(wait.bac)}, nothing released yet, start planned for ${day(wait.start)}.`]); if (late) A.push([`Confirm a new finish for ${late.name}.`, `Planned for ${day(late.end)}, ${late.done}% done.`]);
      needs(A.length); const e = p.title(`${cap(count(A.length, "decision"))}, and the plan holds.`, { w: L.port ? 770 : 1200 }).valueOf(); const x = L.M + (L.port ? 26 : 26), y0 = e + (L.port ? 130 : 96), y1 = L.port ? L.H - 300 : 760, step = (y1 - y0) / A.length, line = [[L.port ? x : -20, L.port ? e + 60 : y0 - 44], [x, y0 - 44]]; p.next(2);
      A.forEach(([a, b], i) => { const y = y0 + i * step; line.push([x, y + 10]); p.next(2); p.dot(x, y + 12, L.port ? 11 : 9); const w = L.W - L.M - x - 60, q = p.text(x + 60, y, a, { font: SERIF, size: L.port ? 48 : 40, w, lh: 1.16 }); p.body(x + 60, q + (L.port ? 26 : 18), b, { w, size: L.port ? 30 : 22 }); });
      line.push([x, L.port ? L.H - 240 : L.H + 20]); return { line };
    } },
    { name: "Next review", draw(p, L, t, D) {
      const cx = L.port ? L.W / 2 : L.W - 470, base = L.port ? L.H * 0.56 : 742, w = L.port ? 380 : 400, h = L.port ? 480 : 500;
      const ty = L.port ? base + 110 : 300, a = p.title("Next review:\n*19 November*", { y: ty, size: L.port ? 92 : 96, lh: 1.06, track: -1 }); p.next(2);
      p.body(L.M, a + 48, "The figures on these slides come straight from the portal. Change a project, open this deck again, and it tells the new story.", { w: L.port ? 760 : 620 });
      const bars = [0.42, 0.7, 0.56], bw = w * 0.11; p.next(2); bars.forEach((v, i) => { const x = cx + (i - 1) * w * 0.2 - bw / 2, bh = h * v * 0.86; p.next(); p.put(`<rect x="${r1(x)}" y="${r1(base - bh)}" width="${r1(bw)}" height="${r1(bh)}" rx="4" fill="${alpha(t.line, i === 1 ? 0.9 : 0.45)}"/>`); });
      return { line: L.port ? [[-20, base], ...arch(cx, base, w, h), [L.W + 20, base]] : [[-20, base], ...arch(cx, base, w, h), [L.W + 20, base]] };
    } },
  ],
};
function ring(p, t, x, y, r, n, hot) { p.put(`<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${t.bg}" stroke="${hot ? t.line : t.hair}" stroke-width="${hot ? 3 : 2}"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${hot ? alpha(t.line, 0.16) : "none"}"/>${block(x, y - r * 0.27, String(n), { font: NUM, weight: 500, size: r * 0.78, anchor: "middle", fill: hot ? t.acc : t.ink }).svg}`); }
/** A smooth curve for points that go down the page. */
export const curveY = (pts) => curve(pts.map(([x, y]) => [y, x])).map(([y, x]) => [x, y]);
void flat; void box; void SANS;
