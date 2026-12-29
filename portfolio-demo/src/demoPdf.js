// Portfolio demo: a small PDF writer for the documents that come into being while a visitor uses the demo (the files of the
// proposal that arrives with "Check now"). Standard fonts, A4, no library. A document is a list of pages, a page a list of blocks:
// { k: "kv", rows: [[label, value]], cols }, { k: "h", t }, { k: "p", t }, { k: "t", cols: [[title, width, "l"|"r"]], rows, total },
// { k: "note", t }, { k: "sign", rows: [[role, name, date]] }. The look is the one of the demo's other documents.
const W = 595, H = 842, MX = 42, CW = W - 2 * MX, FOOT = "Demo document. Every name, company and figure on this page is invented.";
const NAVY = [0.075, 0.165, 0.31], INK = [0.13, 0.16, 0.2], GREY = [0.42, 0.46, 0.52], LINE = [0.82, 0.84, 0.88], PALE = [0.955, 0.963, 0.977], GOLD = [0.76, 0.6, 0.2], WHITE = [1, 1, 1];
const VENDOR = [[0.09, 0.35, 0.5], [0.12, 0.38, 0.27], [0.33, 0.24, 0.5]];
const WIN = { "\u2013": 150, "\u2018": 145, "\u2019": 146, "\u201c": 147, "\u201d": 148, "\u2022": 149, "\u2026": 133 };
const code = (c) => WIN[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63);
const lit = (s) => `(${[...String(s)].map((c) => { const b = code(c); return b === 40 || b === 41 || b === 92 ? `\\${c}` : b < 32 || b > 126 ? `\\${b.toString(8).padStart(3, "0")}` : c; }).join("")})`;
const n = (x) => String(Math.round(x * 100) / 100);
let pen = null;
const width = (s, size, bold) => { pen ||= document.createElement("canvas").getContext("2d"); pen.font = `${bold ? "bold " : ""}100px Helvetica, Arial, "Liberation Sans", sans-serif`; return pen.measureText(String(s)).width * size / 100; };
const wrap = (s, size, max, bold) => { const out = []; let l = ""; for (const w of String(s ?? "").split(/\s+/)) { const t = l ? `${l} ${w}` : w; if (l && width(t, size, bold) > max) { out.push(l); l = w; } else l = t; } out.push(l); return out; };

/** { style: "form" | "vendor", org, dept, title, sub, pages } → a Blob with the PDF. */
export function drawPdf(spec) {
  const pages = [], main = spec.style === "vendor" ? VENDOR[spec.org.length % VENDOR.length] : NAVY;
  let o, y;
  const fill = (c) => o.push(`${c.map(n).join(" ")} rg`), box = (x, yy, w, h, c) => { fill(c); o.push(`${n(x)} ${n(yy)} ${n(w)} ${n(h)} re f`); };
  const line = (x1, y1, x2, y2, c, w = 0.6) => o.push(`${c.map(n).join(" ")} RG ${w} w ${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`);
  const text = (s, x, yy, size, { bold, c = INK, right } = {}) => { if (s == null || s === "") return; fill(c); o.push(`BT /${bold ? "B" : "R"} ${n(size)} Tf ${n(right ? x - width(s, size, bold) : x)} ${n(yy)} Td ${lit(s)} Tj ET`); };
  const open = () => {
    o = []; pages.push(o);
    if (pages.length > 1) { text(spec.title, MX, H - 40, 8.5, { bold: true, c: main }); text(spec.sub, W - MX, H - 40, 8, { c: GREY, right: true }); line(MX, H - 47, W - MX, H - 47, LINE); y = H - 68; return; }
    if (spec.style === "vendor") { box(MX, H - 66, 13, 28, main); box(MX + 16, H - 66, 12, 17, main); box(MX + 16, H - 46, 12, 8, GOLD); text(spec.org, MX + 38, H - 48, 14, { bold: true, c: main }); text("Supply, installation and service", MX + 38, H - 61, 7.8, { c: GREY });
      text(spec.title, W - MX, H - 48, 15, { bold: true, right: true }); text(spec.sub, W - MX, H - 61, 8.5, { c: GREY, right: true }); line(MX, H - 76, W - MX, H - 76, main, 1.4); y = H - 98; return; }
    box(0, H - 66, W, 66, main); box(0, H - 69, W, 3, GOLD); text(spec.org, MX, H - 32, 10.5, { bold: true, c: WHITE }); text(spec.dept, MX, H - 45, 7.5, { c: [0.78, 0.84, 0.93] });
    text(spec.title, W - MX, H - 34, 14, { bold: true, c: WHITE, right: true }); text(spec.sub, W - MX, H - 48, 8, { c: [0.85, 0.89, 0.96], right: true }); y = H - 94;
  };
  const need = (h) => { if (y - h < 50) open(); };
  const draw = {
    kv(b) { const cols = b.cols || 3, w = CW / cols; for (let i = 0; i < b.rows.length; i += cols) { const row = b.rows.slice(i, i + cols), cells = row.map(([, v]) => wrap(v, 9, w - 14, true)), h = Math.max(...cells.map((l) => l.length)) * 11.5 + 17; need(h); box(MX, y - h, CW, h - 2, PALE);
      row.forEach(([k], j) => { const x = MX + j * w + 8; text(k, x, y - 10, 7, { c: GREY }); cells[j].forEach((l, q) => text(l, x, y - 21 - q * 11.5, 9, { bold: true })); }); y -= h; } y -= 12; },
    h(b) { need(60); text(b.t, MX, y - 6, 10.5, { bold: true, c: main }); box(MX, y - 11.5, 22, 1.4, GOLD); y -= 24; },
    p(b) { for (const l of wrap(b.t, 9.4, CW)) { need(14); text(l, MX, y - 3, 9.4); y -= 13.2; } y -= 6; },
    note(b) { const L = wrap(b.t, 9, CW - 24), h = L.length * 12.4 + 12; need(h); box(MX, y - h + 4, CW, h, PALE); box(MX, y - h + 4, 3, h, GOLD); L.forEach((l, i) => text(l, MX + 13, y - 8 - i * 12.4, 9, { c: main })); y -= h + 8; },
    t(b) { need(60); const k = CW / b.cols.reduce((a, q) => a + q[1], 0), xs = []; let x = MX; for (const q of b.cols) { xs.push([x, q[1] * k, q[2] === "r"]); x += q[1] * k; }
      const cell = (s, i, yy, size, opt) => text(s, xs[i][2] ? xs[i][0] + xs[i][1] - 6 : xs[i][0] + 6, yy, size, { ...opt, right: xs[i][2] });
      box(MX, y - 13, CW, 16, main); b.cols.forEach((q, i) => cell(q[0], i, y - 8.6, 7.8, { bold: true, c: WHITE })); y -= 15;
      b.rows.forEach((r, ri) => { const L = r.map((v, i) => wrap(v, 8.6, xs[i][1] - 11)), h = Math.max(...L.map((l) => l.length)) * 11 + 5.5; need(h); if (ri % 2) box(MX, y - h + 2, CW, h, [0.975, 0.98, 0.99]); L.forEach((l, i) => l.forEach((s, q) => cell(s, i, y - 8 - q * 11, 8.6))); y -= h; });
      if (b.total) { box(MX, y - 15, CW, 17, PALE); text(b.total[0], MX + 6, y - 9.5, 9, { bold: true, c: main }); text(b.total[1], W - MX - 6, y - 9.5, 9.4, { bold: true, c: main, right: true }); y -= 17; } y -= 12; },
    sign(b) { need(70); const w = CW / b.rows.length; y -= 12; b.rows.forEach(([role, name, date], j) => { const x = MX + j * w; text(role, x, y - 4, 7.4, { c: GREY }); line(x, y - 34, x + w - 18, y - 34, LINE); text(name, x, y - 45, 8.8, { bold: true }); text(date, x, y - 56, 7.8, { c: GREY }); }); y -= 70; },
  };
  for (const blocks of spec.pages) { open(); for (const b of blocks) draw[b.k](b); }
  pages.forEach((p, i) => { o = p; line(MX, 34, W - MX, 34, LINE, 0.5); text(FOOT, MX, 24, 6.8, { c: GREY }); text(`Page ${i + 1} of ${pages.length}`, W - MX, 24, 6.8, { c: GREY, right: true }); });
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  pages.forEach((p, i) => { const s = p.join("\n"); objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${6 + i * 2} 0 R /Resources << /Font << /R 3 0 R /B 4 0 R >> >> >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`); });
  objs.push(`<< /Title ${lit(`${spec.title}: ${spec.sub}`)} /Creator (Demo document) >>`);
  let out = "%PDF-1.4\n"; const at = [];
  objs.forEach((x, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${x}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([out], { type: "application/pdf" });      // every character is plain ASCII (other letters are written as octal codes), so characters = bytes
}
