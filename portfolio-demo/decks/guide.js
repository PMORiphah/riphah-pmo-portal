// Sample presentation 3: what a project manager does in the portal. Every picture is drawn by the one line.
import { short, count, needs, cap, keep, dayShort, flat, curve, loop, arc, box, tick, camera, bubble, question, block, NUM, SANS, SERIF, r1, alpha, esc } from "./kit.js";

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
/** Title on the left, picture on the right; on a phone the picture stands above the words. */
function stage(L) { return L.port ? { x: L.W / 2, y: L.H * 0.29, tx: L.M, ty: L.H * 0.56, tw: 770 } : { x: 1160, y: 446, tx: L.M, ty: 246, tw: 640 }; }
function words(p, L, s, head, text, extra) { const e = p.title(head, { x: s.tx, y: s.ty, w: s.tw, size: L.port ? 82 : 68 }); p.next(2); const b = p.body(s.tx, e + (L.port ? 46 : 38), text, { w: L.port ? 770 : 560 }); if (extra) { p.next(2); extra(b + (L.port ? 56 : 46)); } return b; }

export const guide = {
  id: "guide", title: "Working in the portal", sub: "A short guide for project managers", date: "September 2026", sort: "2026-09-07", cat: "Training", tone: "paper",
  cards: [0, 3, 2, 7],
  slides: [
    { name: "Working in the portal", draw(p, L, t, D) {
      p.label(L.M, L.port ? 150 : 128, D.org); p.next();
      const b = p.title("Working in\nthe portal", { y: L.port ? 330 : 236, size: L.port ? 136 : 140, lh: 1.0, track: -2 }); p.next();
      p.body(L.M, b + 74, `A short guide for ${D.words.managers}: what to do, when, and how long it takes.`, { w: L.port ? 720 : 560 });
      const y = L.port ? L.H * 0.72 : 640, x = L.port ? 260 : 850, s = L.port ? 470 : 430; return { line: [[-20, y], ...tick(x, y, s), [x + s * 1.6, y - s * 1.58]] };
    } },
    { name: "Your projects, and only yours", draw(p, L, t, D) {
      const who = D.skill?.pm || D.projects.find((q) => q.pm)?.pm, mine = D.projects.filter((q) => q.pm === who), n = D.projects.length, s = stage(L); needs(who && n > 3 && mine.length < n); const cols = Math.max(8, Math.ceil(Math.sqrt(n * 1.3))), rows = Math.ceil(n / cols), g = Math.min(L.port ? 84 : 78, 588 / (cols - 1), 560 / Math.max(1, rows - 1)), x0 = s.x - ((cols - 1) * g) / 2, y0 = s.y - ((rows - 1) * g) / 2 - (L.port ? 20 : 0), at = (i) => [x0 + (i % cols) * g, y0 + Math.floor(i / cols) * g];
      const idx = D.projects.map((q, i) => (q.pm === who ? i : -1)).filter((i) => i >= 0).map(at).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      p.put(D.projects.map((q, i) => { const [x, y] = at(i); return q.pm === who ? "" : `<circle cx="${r1(x)}" cy="${r1(y)}" r="9" fill="${t.hair}"/>`; }).join("")); p.next(2); idx.forEach(([x, y]) => { p.next(); p.dot(x, y, 13); });
      words(p, L, s, "Your projects, and *only yours*.", `${cap(count(n, "project"))} in the portfolio. ${who} signs in and sees ${count(mine.length, "project")}, nothing else to search through.`, (y) => { let k = 0; for (const q of mine.slice(0, 4)) { p.next(); p.text(s.tx, y + k++ * (L.port ? 52 : 38), cut(q.name, 38), { size: L.port ? 31 : 22, weight: 600 }); } });
      return { line: [...(L.port ? [[-20, idx[0][1]]] : [[-20, 800], [s.tx + 540, 800], ...curveTo([s.tx + 540, 800], idx[0])]), ...idx, [L.W + 20, idx.at(-1)[1]]], quiet: true };
    } },
    { name: "Something arrived? Tick it", draw(p, L, t, D) {
      const s = stage(L), A = D.skill?.deliverables || [], got = [...A.filter((q) => q.got).slice(0, 3), ...A.filter((q) => !q.got).slice(0, 2)]; needs(got.length > 2); const w = L.port ? 660 : 600, step = L.port ? 98 : 88, x = s.x - w / 2, y0 = s.y - (step * (got.length - 1)) / 2, line = L.port ? [] : [[-20, 800]];
      got.forEach((q, i) => { const y = y0 + i * step; p.next(); p.under(`<rect x="${r1(x)}" y="${r1(y - 34)}" width="${w}" height="${step - 14}" rx="16" fill="${t.panel}"/><rect x="${r1(x + 22)}" y="${r1(y - 14)}" width="34" height="34" rx="9" fill="none" stroke="${q.got ? t.line : t.hair}" stroke-width="2.5"/>${q.got && i ? `<path d="M${r1(x + 29)} ${r1(y + 3)}l8 9l13 -19" fill="none" stroke="${t.line}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>` : ""}`); p.text(x + 82, y - 7, `${q.qty ? q.qty + " × " : ""}${cut(q.name, 34)}`, { size: L.port ? 28 : 23, weight: q.got ? 600 : 400, fill: q.got ? t.ink : t.mut }); });
      const y = y0; const a = [x + 27, y + 1]; if (L.port) line.push([-20, y - 40], a); else line.push(...loop([[-20, 800], [s.tx + 420, 800], [x - 146, 762], [x - 78, 590], [x - 48, y + 130], [x - 20, y + 14], a], 18).slice(1)); line.push([x + 39, y + 14], [x + 39 + (y + 34) * 0.55, -20]);
      words(p, L, s, "Something arrived? *Tick it.*", "Open the project, choose Deliverables, tick what has come. The date fills itself in, and the PMO sees it at once."); return { line, quiet: true };
    } },
    { name: "Take a photo", draw(p, L, t, D) {
      const s = stage(L), w = L.port ? 620 : 600, h = L.port ? 420 : 410, base = s.y + h / 2 + 10, cy = base - h / 2 + 4, r = h * 0.37, img = D.photo("skills-lab-beds") || D.photo("skills-lab");
      p.next(3); if (img) p.put(`<defs><clipPath id="lens"><circle cx="${s.x}" cy="${r1(cy)}" r="${r1(r)}"/></clipPath></defs><image href="${img}" x="${r1(s.x - r * 1.9)}" y="${r1(cy - r * 1.1)}" width="${r1(r * 3.8)}" height="${r1(r * 2.2)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#lens)"/>`); p.put(`<circle cx="${s.x}" cy="${r1(cy)}" r="${r1(r)}" fill="none" stroke="${t.line}" stroke-width="5"/><circle cx="${r1(s.x + w * 0.4)}" cy="${r1(base - h + 54)}" r="11" fill="${t.two}"/>`);
      words(p, L, s, "Standing on site? *Take a photo.*", "Site Visit, then Upload. Straight from your phone, videos too. A minute later it hangs in the gallery."); return { line: [[-20, base], ...camera(s.x, base, w, h), [L.W + 20, base]] };
    } },
    { name: "Say how it is going", draw(p, L, t, D) {
      const s = stage(L), w = L.port ? 700 : 600, h = L.port ? 280 : 236, base = s.y + h / 2 + 60, x = s.x - w / 2, S = D.skill, q = L.port ? 38 : 31;
      p.next(3); const a = p.text(x + 44, base - h - 2, "Beds and furniture are in. Gas works start again on Monday.", { font: SERIF, size: q + 6, w: w - 90, lh: 1.22 }); p.next(); const chip = [["On track", t.good], ["At risk", t.two], ["Delayed", t.bad]]; let cx = x + 44; for (const [k, c] of chip) { const bw = block(0, 0, k, { size: L.port ? 25 : 19, weight: 600 }).w + 40, on = k === "On track"; p.next().put(`<rect x="${r1(cx)}" y="${r1(a + 34)}" width="${r1(bw)}" height="${L.port ? 54 : 44}" rx="${L.port ? 27 : 22}" fill="${on ? c : "none"}" stroke="${on ? c : t.hair}" stroke-width="2"/>${block(cx + bw / 2, a + 34 + (L.port ? 18 : 15), k, { size: L.port ? 25 : 19, weight: 600, anchor: "middle", fill: on ? t.bg : t.mut }).svg}`); cx += bw + 14; }
      words(p, L, s, "Say how it is going. *Two sentences do.*", `Updates is one conversation per project. ${S?.pm ? "Everybody who needs to know reads the same words." : ""}`); return { line: [[-20, base], ...bubble(x, base, w, h), [L.W + 20, base]] };
    } },
    { name: "When the PMO asks", draw(p, L, t) {
      const s = stage(L), h = L.port ? 470 : 440, top = s.y - h / 2 - 20, q = question(s.x, top, h), base = top + h;
      p.next(3).dot(s.x, base + 74, 15, t.two, false); words(p, L, s, "The PMO asks. *Two minutes*, and it is answered.", "One e-mail with one link. On track, at risk or delayed; how far you are; what has arrived. Send, done.");
      const y = q[0][1]; return { line: L.port ? [[-20, y], ...q, [s.x, base]] : [[-20, 800], [s.x - 420, 800], ...curveTo([s.x - 420, 800], q[0]), ...q] };
    } },
    { name: "Keep your plan alive", draw(p, L, t, D) {
      const s = stage(L), T = (D.skill?.tasks || []).filter((x) => !x.mile).slice(0, 7); needs(T.length > 3); const ms = (d) => Date.parse(d), d0 = Math.min(...T.map((x) => ms(x.s))), d1 = Math.max(...T.map((x) => ms(x.e))), w = L.port ? 720 : 620, x0 = s.x - w / 2, step = L.port ? 74 : 62, y0 = s.y - (step * T.length) / 2, X = (d) => x0 + ((ms(d) - d0) / (d1 - d0)) * w, line = [], bh = 26;
      T.forEach((x, i) => { const y = y0 + i * step, a = X(x.s), b = Math.max(a + 30, X(x.e)); line.push([a, y + bh / 2], [b, y + bh / 2]); p.next(); p.put(`<rect x="${r1(a)}" y="${r1(y)}" width="${r1(b - a)}" height="${bh}" rx="13" fill="${t.bg}" stroke="${t.hair}" stroke-width="2"/>${x.pct ? `<rect x="${r1(a)}" y="${r1(y)}" width="${r1(Math.max(bh, ((b - a) * x.pct) / 100))}" height="${bh}" rx="13" fill="${x.pct === 100 ? t.line : t.two}"/>` : ""}`); });
      line.push([L.W + 20, y0 + (T.length - 1) * step + bh / 2]); words(p, L, s, "Keep your plan *alive*.", "Work Breakdown Structure: your tasks with dates and a percentage. Move the number when the work has moved. The totals follow."); return { line, quiet: true };
    } },
    { name: "Stuck? Ask the assistant", draw(p, L, t, D) {
      const s = stage(L), w = L.port ? 420 : 400, h = L.port ? 330 : 310, base = s.y + h / 2 + 30, y = base - h; p.next(3);
      p.put(`<circle cx="${s.x - w * 0.2}" cy="${y + h * 0.46}" r="24" fill="${t.line}"/><circle cx="${s.x + w * 0.2}" cy="${y + h * 0.46}" r="24" fill="${t.line}"/><path d="M${s.x - 44} ${y + h * 0.7}q44 34 88 0" fill="none" stroke="${t.line}" stroke-width="5" stroke-linecap="round"/>`); p.next().put(`<path d="M${s.x} ${y}v-44" stroke="${t.line}" stroke-width="4" stroke-linecap="round"/><circle cx="${s.x}" cy="${y - 60}" r="15" fill="${t.two}"/>`);
      words(p, L, s, "Stuck? *Ask the assistant.*", "It knows your projects and answers in plain words, day and night.", (yy) => { for (const [i, k] of ["“What is due this month?”", "“Which items have not arrived?”"].entries()) { p.next(); p.text(s.tx, yy + i * (L.port ? 62 : 48), k, { font: SERIF, size: L.port ? 38 : 30, fill: t.acc }); } }); void D; return { line: [[-20, base], ...box(s.x - w / 2, y, w, h, 74), [L.W + 20, base]] };
    } },
    { name: "That is the whole job", draw(p, L, t, D) {
      const y = L.port ? L.H * 0.3 : 690, k = L.port ? 0.6 : 1, x = L.port ? 60 : 690, line = [[-20, y], [x, y], ...tick(x + 30 * k, y - 40 * k, 190 * k), [x + 250 * k, y - 40 * k], [x + 250 * k, y], ...camera(x + 430 * k, y, 270 * k, 180 * k), ...bubble(x + 590 * k, y, 250 * k, 130 * k, 24 * k), [L.W + 20, y]];
      p.next(3); p.put(`<circle cx="${r1(x + 430 * k)}" cy="${r1(y - 88 * k)}" r="${r1(48 * k)}" fill="none" stroke="${t.line}" stroke-width="4"/>`); const e = p.title("A tick, a photo,\ntwo sentences.\n*That is the whole job.*", { y: L.port ? L.H * 0.45 : 170, size: L.port ? 80 : 82, w: 900 }); p.next(2); p.body(L.M, e + 46, `Questions? ${D.org}, ${D.words.office}.`, { w: 640 }); return { line };
    } },
  ],
};
const curveTo = (a, b, n = 26) => Array.from({ length: n }, (_, i) => { const k = (i + 1) / n, e = k * k * (3 - 2 * k); return [a[0] + (b[0] - a[0]) * (1 - (1 - k) ** 2) , a[1] + (b[1] - a[1]) * e]; });
void short; void keep; void dayShort; void flat; void curve; void arc; void NUM; void SANS; void alpha; void esc;
