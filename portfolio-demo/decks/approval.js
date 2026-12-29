// Sample presentation 4: how a capital project is approved, from the first document to the released budget.
import { short, count, needs, cap, keep, curve, arc, arch, sheetOf, plane, loop, block, NUM, SANS, SERIF, r1, alpha, mix } from "./kit.js";
import { curveY } from "./review.js";

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const DOORS = [["Finance", "Is the budget there, and is the figure right?"], ["Executive Director", "Does it serve the plan of the year?"], ["Senior management", "Shall we do it?"]];

export const approval = {
  id: "approval", title: "How a project is approved", sub: "From one document to a released budget", date: "August 2026", sort: "2026-08-17", cat: "Training", tone: "mist",
  cards: [0, 3, 4, 6],
  slides: [
    { name: "How a project is approved", draw(p, L, t, D) {
      p.label(L.M, L.port ? 150 : 128, D.org); p.next(); const b = p.title("How a project\nis approved", { y: L.port ? 330 : 236, size: L.port ? 122 : 132, lh: 1.02, track: -2, w: 1200 }); p.next();
      p.body(L.M, b + 72, "One document, three doors, and nothing gets lost in between.", { w: L.port ? 720 : 520 }); const base = L.port ? L.H * 0.74 : 742, k = L.port ? [150, 180, 215] : [160, 200, 246], line = [[-20, base]]; let x = L.port ? 80 : 832;
      for (const w of k) { x += w / 2; line.push(...arch(x, base, w, w * 1.62)); x += w / 2 + (L.port ? 40 : 46); } line.push([L.W + 20, base]); return { line };
    } },
    { name: "It starts with one document", draw(p, L, t, D) {
      const cx = L.port ? L.W / 2 : 1190, base = L.port ? L.H * 0.46 : 770, w = L.port ? 480 : 470, h = L.port ? 620 : 610, x = cx - w / 2 + 52, y0 = base - h + 74, S = D.skill;
      const e = p.title("It starts with *one document*.", { y: L.port ? L.H * 0.53 : 200, w: L.port ? 770 : 640 }); p.next(2); p.body(L.M, e + 44, "Six questions, and every one has a reason. The requesting department writes the answers once; nobody types them again.", { w: L.port ? 770 : 560 });
      const A = [["What is missing today?", 0.92], ["What shall be better?", 0.7], ["What does each item cost?", 1], ["When does it start and finish?", 0.6], ["What could go wrong?", 0.8], ["Who quoted, and how much?", 0.74]], step = (h - 110) / A.length;
      A.forEach(([k, v], i) => { const y = y0 + i * step; p.next(); p.text(x, y, k, { size: L.port ? 24 : 21, weight: 600 }); p.put(`<rect x="${r1(x)}" y="${r1(y + 32)}" width="${r1((w - 104) * v)}" height="7" rx="3.5" fill="${t.hair}"/><rect x="${r1(x)}" y="${r1(y + 49)}" width="${r1((w - 104) * v * 0.72)}" height="7" rx="3.5" fill="${t.faint}"/>`); }); void S;
      return { line: [[-20, base], ...sheetOf(cx, base, w, h), [L.W + 20, base]] };
    } },
    { name: "The portal checks first", draw(p, L, t, D) {
      const A = [["Complete", "every question answered"], ["Adds up", "lines, totals, quantities"], ["Dates", "a start, a finish, enough time"], ["Quotations", "read and compared line by line"], ["Inside the budget", "against the plan of the year"]], e = p.title("The portal checks *before* anybody reads.", { w: L.port ? 770 : 1300 }); p.next(2);
      if (L.port) { const x = L.M + 20, y0 = e + 150, step = (L.H - 330 - y0) / 4, line = [[x, y0 - 110]]; A.forEach(([k, s], i) => { const y = y0 + i * step; line.push([x, y - 26], [x - 6, y - 4], [x + 10, y + 14], [x + 44, y - 34], [x, y + 60]); p.next(2); p.text(x + 90, y - 24, k, { size: 40, weight: 600 }); p.small(x + 90, y + 26, s, { size: 30 }); }); line.push([x, L.H - 210]); return { line }; }
      const y = 520, w = (L.W - 2 * L.M) / 5, line = [[-20, y]]; A.forEach(([k, s], i) => { const x = L.M + i * w + 6; line.push([x, y], [x + 26, y + 30], [x + 84, y - 56], [x + 108, y]); p.next(2); p.text(L.M + i * w, y + 74, k, { size: 26, weight: 600 }); p.small(L.M + i * w, y + 114, s, { size: 18.5, w: w - 40 }); }); line.push([L.W + 20, y]);
      const n = D.checks; if (n?.n) { p.next(2); p.figure(L.M, e + 74, String(n.n), { size: 76, fill: t.acc }); p.small(L.M + block(0, 0, String(n.n), { font: NUM, weight: 500, size: 76, track: -2.5 }).w + 26, e + 90, n.ready ? `proposals checked this year,\n${n.ready} ready at the first try` : "proposals checked\nthis year", { size: 20 }); } return { line };
    } },
    { name: "Three doors, one after the other", draw(p, L, t, D) {
      const N = [D.stages.df, D.stages.ed, D.stages.mt], e = p.title("Three doors, *one after the other*.", { w: L.port ? 770 : 1200 }); p.next(2);
      if (L.port) { const x = L.M + 90, y0 = e + 90, hh = (L.H - 250 - y0) / 3, line = [[-20, y0 + hh - 60]]; DOORS.forEach(([k, s], i) => { const b = y0 + (i + 1) * hh - 60; line.push(...arch(x + 20, b, 150, 230)); if (i < 2) line.push([x - 55, b]); p.next(2); p.text(x + 20, b - 130, String(N[i].n), { font: NUM, weight: 500, size: 62, anchor: "middle", fill: t.acc }); p.text(x + 150, b - 176, k, { size: 38, weight: 600 }); p.small(x + 150, b - 124, s, { size: 29, w: 520 }); }); line.push([L.W + 20, y0 + 3 * hh - 60]); return { line }; }
      const base = 700, w = 1376 / 3, line = [[-20, base]]; DOORS.forEach(([k, s], i) => { const cx = L.M + (i + 0.5) * w, ww = 190 + i * 24, hh = 300 + i * 34; line.push(...arch(cx, base, ww, hh)); p.next(2); p.text(cx, base - 178, String(N[i].n), { font: NUM, weight: 500, size: 84, anchor: "middle", fill: t.acc, track: -2 }); p.small(cx, base - 92, N[i].n === 1 ? "waits here" : "wait here", { size: 18, anchor: "middle" }); p.text(cx, base + 30, k, { size: 26, weight: 600, anchor: "middle" }); p.small(cx, base + 66, s, { size: 19, anchor: "middle" }); }); line.push([L.W + 20, base]); return { line };
    } },
    { name: "Sent back is not rejected", draw(p, L, t) {
      const A = ["The quotation is for another quantity.", "The total does not match its lines.", "Nobody is named to answer questions."], e = p.title("Sent back is *not rejected*.", { y: L.port ? L.H * 0.5 : 200, w: L.port ? 770 : 620 }); p.next(2);
      let y = p.body(L.M, e + 44, "Three things explain most of the round trips:", { w: L.port ? 770 : 560 }) + (L.port ? 56 : 44); A.forEach((k, i) => { p.next(); p.text(L.M, y, String(i + 1), { font: NUM, weight: 500, size: L.port ? 32 : 24, fill: t.acc }); y = p.text(L.M + (L.port ? 54 : 42), y, k, { size: L.port ? 33 : 24, w: L.port ? 710 : 540 }) + (L.port ? 40 : 28); });
      const cx = L.port ? 450 : 1150, cy = L.port ? L.H * 0.24 : 400, r = L.port ? 210 : 220; p.next(); const mark = (k, x, yy, anchor) => p.next(2).put(block(x, yy, k, { size: L.port ? 29 : 22, weight: 600, anchor, fill: t.ink }).svg); const g = L.port ? 0 : 26;
      if (L.port) { mark("sent back", cx, cy - 72, "middle"); mark("corrected", cx, cy - 12, "middle"); mark("sent again", cx, cy + 48, "middle"); } else { mark("sent back", cx + r + g, cy - 8, "start"); mark("corrected", cx, cy - r - 46, "middle"); mark("sent again", cx - r - g, cy - 8, "end"); }
      p.next(); for (const [a, rot] of [[0, -90], [-90, 180], [180, 90]]) { const q = (a * Math.PI) / 180; p.put(`<path d="M-9 -11L9 0L-9 11" transform="translate(${r1(cx + r * Math.cos(q))} ${r1(cy + r * Math.sin(q))}) rotate(${rot})" fill="${t.bg}" stroke="${t.line}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`); }
      return { line: [[-20, cy + r], ...arc(cx, cy, r, 90, -270, 90), [L.W + 20, cy + r]] };
    } },
    { name: "Then the budget moves", draw(p, L, t, D) {
      needs(D.approved > 0 && D.released > 0); const S = [["Approved", D.approved, "the ceiling"], ["Released", D.released, "in the project's hands"], ["Paid", D.paid, "to the suppliers"]], e = p.title("Approved, released, paid. *Three different things.*", { w: L.port ? 770 : 1180 }); p.next(2);
      if (L.port) { const y0 = e + 120, hh = (L.H - 260 - y0) / 3, line = [[L.M, y0 - 30]]; S.forEach(([k, v, s], i) => { const y = y0 + i * hh, w = (v / S[0][1]) * 350; line.push([L.M + w, y - 30], [L.M + w, y + hh - 30]); p.next(2); const x = L.M + 410; p.text(x, y + 20, short(v), { font: NUM, weight: 500, size: 74, num: true, track: -1.6, fill: i ? t.ink : t.acc }); p.text(x, y + 96, k, { size: 34, weight: 600 }); p.small(x, y + 142, s, { size: 28 }); }); line.push([L.M, y0 + 3 * hh - 30]); return { line }; }
      const base = 760, h = 330, w = 1376 / 3, line = [[-20, base], [L.M, base]]; S.forEach(([k, v, s], i) => { const y = base - (v / S[0][1]) * h, x = L.M + i * w; line.push([x, y], [x + w, y]); p.next(2); const b = p.text(x + 26, y + 34, short(v), { font: NUM, weight: 500, size: 62, num: true, track: -1.4, fill: i ? t.ink : t.acc }); p.text(x + 26, b + 24, k, { size: 24, weight: 600 }); p.small(x + 26 + block(0, 0, k, { size: 24, weight: 600 }).w + 14, b + 27, s, { size: 19 }); }); line.push([L.W - L.M, base], [L.W + 20, base]); return { line, area: base };
    } },
    { name: "Ready to send one?", draw(p, L, t) {
      const x = L.port ? 520 : 1130, y = L.port ? L.H * 0.24 : 330, s = L.port ? 250 : 300, e = p.title("Ready to send one?", { y: L.port ? L.H * 0.46 : 250, size: L.port ? 92 : 88, w: L.port ? 770 : 640 }); p.next(2); let yy = e + (L.port ? 64 : 58);
      for (const k of ["A cost table that adds up", "Two quotations for every large item", "A finish date you believe yourself"]) { p.next(); p.put(`<path d="M${L.M + 2} ${r1(yy + 9)}l9 10l17 -23" fill="none" stroke="${t.line}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`); yy = p.text(L.M + 48, yy, k, { size: L.port ? 35 : 27 }) + (L.port ? 46 : 34); }
      const ring = (cx, cy, r) => arc(cx, cy, r, 60, -285, 12), trail = L.port ? loop([[-20, y + 360], [130, y + 350], ...ring(262, y + 196, 74), [420, y + 190], [x - 24, y + 60], [x, y]], 14) : loop([[-20, 792], [420, 800], [720, 744], ...ring(868, 584, 84), [1010, 600], [1102, 460], [x, y]], 14); return { line: [...trail, ...plane(x, y, s)] };
    } },
  ],
};
void cap; void count; void keep; void curve; void arc; void SANS; void SERIF; void alpha; void mix; void curveY; void cut;
