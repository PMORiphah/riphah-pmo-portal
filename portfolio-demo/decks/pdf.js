// Sample presentations: a real PDF file, one page per slide. Every slide is drawn on a canvas and kept as a picture, so it
// looks the same everywhere and needs no print window (phones have none worth using).
import { still, sheet } from "./player.js";

const W = 2000, H = 1125, PT = [960, 540];
const asData = async (url) => { const b = await (await fetch(url)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); };

/** @param fonts the @font-face rules with their data, because a picture of an SVG cannot use the page's fonts */
export async function makePdf(deck, D, fonts, step = () => {}) {
  const cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), c = cv.getContext("2d"), pages = [], kept = new Map();
  for (let i = 0; i < deck.slides.length; i++) {
    step(i + 1, deck.slides.length);
    let svg = still(deck, i, D, sheet(), true).replace('width="100%" height="100%"', `width="${W}" height="${H}"`).replace("<defs>", `<style>${fonts}</style><defs>`);
    for (const u of new Set([...svg.matchAll(/href="(blob:[^"]+)"/g)].map((m) => m[1]))) { if (!kept.has(u)) kept.set(u, await asData(u)); svg = svg.replaceAll(u, kept.get(u)); }
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); URL.revokeObjectURL(url);
    await im.decode(); await new Promise((ok) => setTimeout(ok, i ? 20 : 220)); c.drawImage(im, 0, 0, W, H);       // the first picture gives its fonts a moment
    if (!i) { await new Promise((ok) => setTimeout(ok, 120)); c.drawImage(im, 0, 0, W, H); }
    pages.push(new Uint8Array(await (await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.9))).arrayBuffer()));
  }
  return pdfOf(pages, deck, D);
}
const txt = (s) => new TextEncoder().encode(s);
const hexOf = (s) => "<FEFF" + [...s].flatMap((ch) => ch.codePointAt(0) > 0xffff ? [] : [ch.charCodeAt(0).toString(16).padStart(4, "0")]).join("").toUpperCase() + ">";
function pdfOf(pics, deck, D) {
  const out = [], at = []; let len = 0; const add = (b) => { const x = typeof b === "string" ? txt(b) : b; out.push(x); len += x.length; }, obj = (n, head, body) => { at[n] = len; add(`${n} 0 obj\n${head}`); if (body) { add("\nstream\n"); add(body); add("\nendstream"); } add("\nendobj\n"); };
  add("%PDF-1.4\n%\u00e2\u00e3\n"); const n = pics.length, page = (i) => 4 + i * 3;
  obj(1, "<< /Type /Catalog /Pages 2 0 R /PageLayout /SinglePage >>"); obj(2, `<< /Type /Pages /Count ${n} /Kids [${pics.map((_, i) => `${page(i)} 0 R`).join(" ")}] >>`); obj(3, `<< /Title ${hexOf(deck.title)} /Author ${hexOf(D.org)} /Subject ${hexOf("Sample presentation, all data is fictional")} >>`);
  pics.forEach((p, i) => { const k = page(i), draw = txt(`q ${PT[0]} 0 0 ${PT[1]} 0 0 cm /P Do Q`); obj(k, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT.join(" ")}] /Resources << /XObject << /P ${k + 1} 0 R >> >> /Contents ${k + 2} 0 R >>`); obj(k + 1, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.length} >>`, p); obj(k + 2, `<< /Length ${draw.length} >>`, draw); });
  const total = 4 + n * 3, start = len; add(`xref\n0 ${total}\n0000000000 65535 f \n${at.slice(1).map((v) => String(v).padStart(10, "0") + " 00000 n ").join("\n")}\ntrailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(out, { type: "application/pdf" });
}
