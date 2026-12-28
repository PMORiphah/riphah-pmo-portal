// Draws the demo's documents as small vector PDFs (standard fonts, no libraries). A document is a list of pages, a page a list of
// blocks: kv (label and value grid), h (heading), p (paragraph), t (table), ul (list), note, bars, sign (signatures), stamp, plan.
import { deflateSync } from "node:zlib";

const W = 595, H = 842, MX = 42, CW = W - 2 * MX, FOOT = "Demo document. Every name, company and figure on this page is invented.";
/* Widths of the two standard fonts, in thousandths of the size, from the space (32) to the tilde (126). */
const REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const WIN = { "\u2013": 150, "\u2014": 151, "\u2018": 145, "\u2019": 146, "\u201c": 147, "\u201d": 148, "\u2022": 149, "\u2026": 133, "\u2212": 45 };
const EXTRA = { 133: 1000, 145: 222, 146: 222, 147: 333, 148: 333, 149: 350, 150: 556, 151: 1000, 176: 400, 178: 333, 183: 278, 215: 584 };
const bytes = (s) => [...String(s)].map((c) => WIN[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63));
export const width = (s, size, bold) => bytes(s).reduce((a, b) => a + (b >= 32 && b <= 126 ? (bold ? BOLD : REG)[b - 32] : EXTRA[b] ?? 556), 0) * size / 1000;
const lit = (s) => "(" + bytes(s).map((b) => (b === 40 || b === 41 || b === 92 ? "\\" + String.fromCharCode(b) : b < 32 || b > 126 ? "\\" + b.toString(8).padStart(3, "0") : String.fromCharCode(b))).join("") + ")";
const n = (x) => String(Math.round(x * 100) / 100);
const rng = (seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };

const NAVY = [0.075, 0.165, 0.31], INK = [0.13, 0.16, 0.2], GREY = [0.42, 0.46, 0.52], LINE = [0.82, 0.84, 0.88], PALE = [0.955, 0.963, 0.977], GOLD = [0.76, 0.6, 0.2];
const HOUSE = [[0.09, 0.35, 0.5], [0.5, 0.17, 0.2], [0.12, 0.38, 0.27], [0.33, 0.24, 0.5], [0.62, 0.35, 0.1], [0.15, 0.26, 0.47], [0.05, 0.42, 0.44]];

class Page {
  constructor() { this.o = []; }
  fill(c) { this.o.push(`${c.map(n).join(" ")} rg`); return this; }
  stroke(c, w = 0.6) { this.o.push(`${c.map(n).join(" ")} RG ${n(w)} w`); return this; }
  box(x, y, w, h, c) { this.fill(c); this.o.push(`${n(x)} ${n(y)} ${n(w)} ${n(h)} re f`); return this; }
  frame(x, y, w, h, c, lw) { this.stroke(c, lw); this.o.push(`${n(x)} ${n(y)} ${n(w)} ${n(h)} re S`); return this; }
  line(x1, y1, x2, y2, c, lw) { this.stroke(c, lw); this.o.push(`${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`); return this; }
  text(s, x, y, size, { bold, c = INK, align = "l", rot } = {}) {
    if (s == null || s === "") return this;
    const w = width(s, size, bold), px = align === "r" ? x - w : align === "c" ? x - w / 2 : x;
    this.fill(c);
    this.o.push(rot ? `BT /${bold ? "B" : "R"} ${n(size)} Tf ${n(Math.cos(rot))} ${n(Math.sin(rot))} ${n(-Math.sin(rot))} ${n(Math.cos(rot))} ${n(x)} ${n(y)} Tm ${lit(s)} Tj ET` : `BT /${bold ? "B" : "R"} ${n(size)} Tf ${n(px)} ${n(y)} Td ${lit(s)} Tj ET`);
    return this;
  }
}
const wrap = (s, size, max, bold) => { const out = []; for (const para of String(s ?? "").split("\n")) { let l = ""; for (const w of para.split(" ")) { const t = l ? l + " " + w : w; if (width(t, size, bold) > max && l) { out.push(l); l = w; } else l = t; } out.push(l); } return out; };

/** A signature as somebody would write it: a few joined strokes, always the same for the same name. */
function signature(p, name, x, y, w) {
  const r = rng(name), k = Math.min(w, 86), pts = []; let cx = x + 4;
  p.stroke([0.1, 0.17, 0.42], 0.9 + r() * 0.35);
  const loops = 4 + Math.floor(r() * 3), step = (k - 10) / loops;
  let d = `${n(cx)} ${n(y + 4 + r() * 5)} m`;
  for (let i = 0; i < loops; i++) { const up = 9 + r() * (i === 0 ? 14 : 8), dn = -3 - r() * 5; d += ` ${n(cx + step * 0.25)} ${n(y + up)} ${n(cx + step * 0.75)} ${n(y + up * (0.6 + r() * 0.5))} ${n(cx + step * 0.6)} ${n(y + 3)} c`; d += ` ${n(cx + step * 0.5)} ${n(y + dn)} ${n(cx + step * 0.9)} ${n(y + dn * 0.6)} ${n(cx + step)} ${n(y + 3 + r() * 4)} c`; cx += step; }
  p.o.push(d + " S"); p.o.push(`${n(x + 2)} ${n(y - 3 + r() * 3)} m ${n(x + k * 0.5)} ${n(y + 1 + r() * 3)} ${n(x + k * 0.8)} ${n(y - 4)} ${n(x + k)} ${n(y + 1 + r() * 4)} c S`);
  void pts;
}
/** The small mark of an organisation: a crest for the office, a simple shape for a company. */
function mark(p, x, y, s, name, c, office) {
  if (office) { p.fill(c); p.o.push(`${n(x)} ${n(y + s)} m ${n(x + s * 0.86)} ${n(y + s)} l ${n(x + s * 0.86)} ${n(y + s * 0.42)} l ${n(x + s * 0.86)} ${n(y + s * 0.16)} ${n(x + s * 0.6)} ${n(y + s * 0.05)} ${n(x + s * 0.43)} ${n(y)} c ${n(x + s * 0.26)} ${n(y + s * 0.05)} ${n(x)} ${n(y + s * 0.16)} ${n(x)} ${n(y + s * 0.42)} c h f`);
    p.box(x + s * 0.16, y + s * 0.62, s * 0.54, s * 0.08, [1, 1, 1]); for (const i of [0, 1, 2]) p.box(x + s * (0.2 + i * 0.18), y + s * 0.3, s * 0.09, s * 0.3, [1, 1, 1]); p.box(x + s * 0.16, y + s * 0.22, s * 0.54, s * 0.06, GOLD); return; }
  const kind = Math.floor(rng(name)() * 4); p.fill(c);
  if (kind === 0) { p.o.push(`${n(x)} ${n(y)} m ${n(x + s / 2)} ${n(y + s)} l ${n(x + s)} ${n(y)} l h f`); p.fill([1, 1, 1]); p.o.push(`${n(x + s * 0.3)} ${n(y + s * 0.14)} m ${n(x + s / 2)} ${n(y + s * 0.56)} l ${n(x + s * 0.7)} ${n(y + s * 0.14)} l h f`); }
  else if (kind === 1) { p.box(x, y, s * 0.46, s, c); p.box(x + s * 0.54, y, s * 0.46, s * 0.62, c); p.box(x + s * 0.54, y + s * 0.7, s * 0.46, s * 0.3, GOLD); }
  else if (kind === 2) { p.o.push(`${n(x + s / 2)} ${n(y)} m ${n(x + s)} ${n(y + s / 2)} l ${n(x + s / 2)} ${n(y + s)} l ${n(x)} ${n(y + s / 2)} l h f`); p.fill([1, 1, 1]); p.o.push(`${n(x + s / 2)} ${n(y + s * 0.3)} m ${n(x + s * 0.7)} ${n(y + s / 2)} l ${n(x + s / 2)} ${n(y + s * 0.7)} l ${n(x + s * 0.3)} ${n(y + s / 2)} l h f`); }
  else { p.box(x, y, s, s, c); p.fill([1, 1, 1]); p.o.push(`${n(x + s * 0.2)} ${n(y + s * 0.2)} m ${n(x + s * 0.2)} ${n(y + s * 0.8)} ${n(x + s * 0.2)} ${n(y + s * 0.8)} ${n(x + s * 0.8)} ${n(y + s * 0.8)} c ${n(x + s * 0.8)} ${n(y + s * 0.62)} l ${n(x + s * 0.42)} ${n(y + s * 0.62)} ${n(x + s * 0.4)} ${n(y + s * 0.6)} ${n(x + s * 0.4)} ${n(y + s * 0.2)} c h f`); }
}

function header(p, spec, first, c) {
  const vendor = spec.style === "vendor", form = spec.style === "form";
  if (!first) { p.text(spec.title, MX, H - 40, 8.5, { bold: true, c }); p.text(spec.sub || "", W - MX, H - 40, 8, { c: GREY, align: "r" }); p.line(MX, H - 47, W - MX, H - 47, LINE, 0.6); return H - 68; }
  if (form) { p.box(0, H - 66, W, 66, c); mark(p, MX, H - 50, 30, spec.org, [0.16, 0.29, 0.5], true); p.text(spec.org, MX + 36, H - 32, 10.5, { bold: true, c: [1, 1, 1] }); p.text(spec.dept || "", MX + 36, H - 45, 7.5, { c: [0.78, 0.84, 0.93] }); p.box(0, H - 69, W, 3, GOLD);
    p.text(spec.title, W - MX, H - 34, 14, { bold: true, c: [1, 1, 1], align: "r" }); p.text(fit(spec.sub, 8, 300), W - MX, H - 48, 8, { c: [0.85, 0.89, 0.96], align: "r" }); return H - 92; }
  mark(p, MX, H - 66, 28, spec.org, c, !vendor); p.text(spec.org, MX + 38, H - 48, vendor ? 14 : 11.5, { bold: true, c }); p.text(vendor ? "Supply, installation and service" : spec.dept || "", MX + 38, H - 61, 7.8, { c: GREY });
  p.text(spec.title, W - MX, H - 48, 15, { bold: true, c: INK, align: "r" }); p.text(fit(spec.sub, 8.5, 260), W - MX, H - 61, 8.5, { c: GREY, align: "r" }); p.line(MX, H - 76, W - MX, H - 76, c, 1.4); return H - 98;
}
const fit = (s, size, max) => { let t = String(s ?? ""); while (width(t, size) > max && t.length > 4) t = t.slice(0, -2); return t === String(s ?? "") ? t : t.replace(/\s+\S*$/, "") + " …"; };

const DRAW = {
  kv(p, b, y, c) { const cols = b.cols || 3, w = CW / cols; for (let i = 0; i < b.rows.length; i += cols) { const row = b.rows.slice(i, i + cols), cells = row.map(([, v]) => wrap(v, 9, w - 14, true)), h = Math.max(...cells.map((l) => l.length)) * 11.5 + 17;
      p.box(MX, y - h, CW, h - 2, i / cols % 2 ? [0.985, 0.988, 0.994] : PALE); row.forEach(([k], j) => { const x = MX + j * w + 8; p.text(k, x, y - 10, 7, { c: GREY }); cells[j].forEach((l, q) => p.text(l, x, y - 21 - q * 11.5, 9, { bold: true, c: INK })); }); y -= h; } void c; return y - 12; },
  h(p, b, y, c) { p.text(b.t, MX, y - 6, 10.5, { bold: true, c }); p.box(MX, y - 11.5, 22, 1.4, GOLD); return y - 24; },
  p(p, b, y) { for (const l of wrap(b.t, 9.4, CW, b.b)) { p.text(l, MX, y - 3, 9.4, { bold: b.b, c: INK }); y -= 13.2; } return y - 5; },
  ul(p, b, y, c) { for (const s of b.rows) { p.box(MX + 2, y - 1.8, 3, 3, c); for (const l of wrap(s, 9.2, CW - 14)) { p.text(l, MX + 12, y - 3, 9.2, { c: INK }); y -= 12.6; } y -= 2; } return y - 5; },
  note(p, b, y, c) { const L = wrap(b.t, 9, CW - 24), h = L.length * 12.4 + 12; p.box(MX, y - h + 4, CW, h, PALE); p.box(MX, y - h + 4, 3, h, GOLD); L.forEach((l, i) => p.text(l, MX + 13, y - 8 - i * 12.4, 9, { c })); return y - h - 8; },
  t(p, b, y, c) { const sum = b.cols.reduce((a, q) => a + q[1], 0), k = CW / sum, xs = []; let x = MX; for (const q of b.cols) { xs.push([x, q[1] * k, q[2]]); x += q[1] * k; }
    const cell = (s, i, yy, o) => { const [cx, w, al] = xs[i]; p.text(s, al === "r" ? cx + w - 6 : cx + 6, yy, o.size, { ...o, align: al }); };
    p.box(MX, y - 13, CW, 16, c); b.cols.forEach((q, i) => cell(q[0], i, y - 8.6, { size: 7.8, bold: true, c: [1, 1, 1] })); y -= 15;
    b.rows.forEach((r, ri) => { const L = r.map((v, i) => wrap(v, 8.6, xs[i][1] - 11)), h = Math.max(...L.map((l) => l.length)) * 11 + 5.5; if (ri % 2) p.box(MX, y - h + 2, CW, h, [0.975, 0.98, 0.99]); L.forEach((l, i) => l.forEach((s, q) => cell(s, i, y - 8 - q * 11, { size: 8.6, c: INK }))); y -= h; p.line(MX, y + 2, W - MX, y + 2, LINE, 0.4); });
    if (b.total) { p.box(MX, y - 15, CW, 17, PALE); p.text(b.total[0], MX + 6, y - 9.5, 9, { bold: true, c }); p.text(b.total[1], xs.at(-1)[2] === "r" ? W - MX - 6 : xs.at(-2)[0] + xs.at(-2)[1] - 6, y - 9.5, 9.4, { bold: true, c, align: "r" }); y -= 17; } return y - 12; },
  bars(p, b, y, c) { for (const [label, v, max, say] of b.rows) { p.text(label, MX, y - 7, 8.8, { c: INK }); p.box(MX + 120, y - 10, (CW - 170) * v / max, 11, v === max ? [0.62, 0.68, 0.77] : c); p.text(say, MX + 126 + (CW - 170) * v / max, y - 7.5, 9, { bold: true, c: INK }); y -= 19; } return y - 8; },
  sign(p, b, y) { const k = b.rows.length > 4 ? 3 : b.rows.length, w = CW / k; y -= 10; for (let i = 0; i < b.rows.length; i += k) { b.rows.slice(i, i + k).forEach(([role, name, date], j) => { const x = MX + j * w; p.text(role, x, y - 4, 7.4, { c: GREY }); if (date) signature(p, name + role, x, y - 26, w - 20); p.line(x, y - 33, x + w - 16, y - 33, LINE, 0.7); p.text(name || "", x, y - 43, 8.6, { bold: true, c: INK }); p.text(date || "pending", x, y - 53, 7.8, { c: date ? GREY : [0.7, 0.42, 0.08] }); }); y -= 70; } return y; },
  stamp(p, b, y) { const x = W - MX - 132; const a = 0.12, col = [0.13, 0.42, 0.28]; p.o.push("q", `${n(Math.cos(a))} ${n(Math.sin(a))} ${n(-Math.sin(a))} ${n(Math.cos(a))} ${n(x)} ${n(y - 20)} cm`); p.frame(0, 0, 118, 34, col, 1.6); p.frame(2.6, 2.6, 112.8, 28.8, col, 0.5); p.text(b.t, 59, 19, 11, { bold: true, c: col, align: "c" }); p.text(b.d, 59, 8, 7.6, { c: col, align: "c" }); p.o.push("Q"); return y - 6; },
  plan(p, b, y, c) { const pw = CW - 30, ph = 372, x0 = MX + 24, top = y - 26; p.line(x0, top + 14, x0 + pw, top + 14, GREY, 0.6); for (const x of [x0, x0 + pw]) p.line(x, top + 9, x, top + 19, GREY, 0.6); p.box(x0 + pw / 2 - 26, top + 9, 52, 10, [1, 1, 1]); p.text(b.width, x0 + pw / 2, top + 11, 8.5, { bold: true, c: GREY, align: "c" });
    const MAXY = Math.max(...b.rooms.map((r) => r[1] + r[3])), sx = pw / 100, sy = ph / MAXY; b.rooms.forEach(([rx, ry, rw, rh, name, note], i) => { const x = x0 + rx * sx, yy = top - (ry + rh) * sy, w = rw * sx, h = rh * sy; p.box(x, yy, w, h, /unchanged|open during/.test(note) ? [0.97, 0.97, 0.97] : i % 2 ? [0.925, 0.945, 0.975] : [0.955, 0.968, 0.985]); p.frame(x, yy, w, h, c, 1.8);
      const dw = Math.min(26, w * 0.3); p.box(x + w * 0.62 - dw / 2, yy + (ry === 0 ? 0 : h) - 1.4, dw, 2.8, [1, 1, 1]); p.stroke(GREY, 0.5); const s = ry === 0 ? 1 : -1, ox = x + w * 0.62 - dw / 2, oy = yy + (ry === 0 ? 0 : h); p.o.push(`${n(ox)} ${n(oy)} m ${n(ox)} ${n(oy + s * dw)} l ${n(ox + dw * 0.55)} ${n(oy + s * dw)} ${n(ox + dw)} ${n(oy + s * dw * 0.55)} ${n(ox + dw)} ${n(oy)} c S`);
      const L = wrap(name, 10, w - 14, true); L.forEach((l, q) => p.text(l, x + w / 2, yy + h / 2 + 5 - q * 11.5, 10, { bold: true, c: INK, align: "c" })); wrap(note, 8, w - 14).forEach((l, q) => p.text(l, x + w / 2, yy + h / 2 - 7 - (L.length - 1) * 11.5 - q * 9.5, 8, { c: GREY, align: "c" })); });
    const by = top - ph - 58; p.frame(W - MX - 220, by, 220, 44, c, 1); p.line(W - MX - 220, by + 22, W - MX, by + 22, c, 0.6); p.line(W - MX - 110, by, W - MX - 110, by + 44, c, 0.6); [["Drawing", b.no], ["Scale", b.scale], ["Date", b.date], ["Drawn by", "Facilities"]].forEach(([k, v], i) => { const x = W - MX - 220 + (i % 2) * 110 + 6, yy = by + (i < 2 ? 33 : 11); p.text(k, x, yy + 3, 6.4, { c: GREY }); p.text(v, x, yy - 6, 8.6, { bold: true, c: INK }); });
    const nx = MX + 26, ny = by + 20; p.stroke(c, 1); p.fill(c); p.o.push(`${n(nx)} ${n(ny + 22)} m ${n(nx - 8)} ${n(ny - 10)} l ${n(nx)} ${n(ny - 3)} l h f ${n(nx)} ${n(ny + 22)} m ${n(nx + 8)} ${n(ny - 10)} l ${n(nx)} ${n(ny - 3)} l h S`); p.text("N", nx, ny + 25, 8, { bold: true, c, align: "c" }); return by - 12; },
};

/** spec → the bytes of the PDF. Pages that run over continue on a new page. */
export function drawPdf(spec, title) {
  const c = spec.style === "vendor" ? HOUSE[Math.floor(rng(spec.org + "x")() * HOUSE.length)] : NAVY, pages = [];
  spec.pages.forEach((blocks) => { let p = new Page(), y = header(p, spec, !pages.length, c); pages.push(p);
    p.o.unshift(`BT /B 118 Tf 0.957 0.962 0.972 rg 0.77 0.64 -0.64 0.77 150 250 Tm (DEMO) Tj ET`);
    for (const b of blocks) { const need = b.k === "sign" ? 78 * Math.ceil(b.rows.length / 4) : b.k === "h" ? 60 : b.k === "t" ? 60 : 26; if (y - need < 48) { p = new Page(); pages.push(p); y = header(p, spec, false, c); } y = DRAW[b.k](p, b, y, c); if (y < 34) throw new Error(`${title}: page ${pages.length} runs over (${Math.round(y)})`); } });
  pages.forEach((p, i) => { p.line(MX, 34, W - MX, 34, LINE, 0.5); p.text(FOOT, MX, 24, 6.8, { c: GREY }); p.text(`Page ${i + 1} of ${pages.length}`, W - MX, 24, 6.8, { c: GREY, align: "r" }); });
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  pages.forEach((p, i) => { const z = deflateSync(Buffer.from(p.o.join("\n"), "latin1"), { level: 9 }); objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${6 + i * 2} 0 R /Resources << /Font << /R 3 0 R /B 4 0 R >> >> >>`, [`<< /Length ${z.length} /Filter /FlateDecode >>\nstream\n`, z, "\nendstream"]); });
  objs.push(`<< /Title ${lit(title)} /Creator (Demo document) >>`);
  const parts = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")], at = []; let len = parts[0].length; const put = (b) => { parts.push(b); len += b.length; };
  objs.forEach((o, i) => { at.push(len); put(Buffer.from(`${i + 1} 0 obj\n`)); for (const x of Array.isArray(o) ? o : [o]) put(Buffer.isBuffer(x) ? x : Buffer.from(x, "latin1")); put(Buffer.from("\nendobj\n")); });
  const xref = len; put(Buffer.from(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((a) => String(a).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  return { bytes: Buffer.concat(parts), pages: pages.length };
}
