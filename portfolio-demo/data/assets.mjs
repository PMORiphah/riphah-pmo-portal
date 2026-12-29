// Generates every same-origin file the simulation serves for Documents and the Gallery:
// PDFs (pure JS writer, SIMULATION watermark on every page), the BOQ workbook (exceljs from the repo's
// node_modules) and JPEGs (SVG drawn here, rendered by the local Playwright Chromium). Nothing is fetched.
// Writes assets/<file_path> and asset-sizes.json { file_path: bytes }. Run after gen.mjs, then rerun gen.mjs.
import { readFileSync, writeFileSync, mkdirSync, statSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import { createRequire } from "node:module";
import { sitePhoto } from "./photos.mjs";
const require = createRequire(new URL("../../package.json", import.meta.url));
const ExcelJS = require("exceljs");
const { chromium } = await import("/opt/node22/lib/node_modules/playwright/index.mjs");

import { drawPdf } from "./pdf.mjs";

const HERE = new URL(".", import.meta.url).pathname;
const manifest = JSON.parse(readFileSync(HERE + "assets-manifest.json"));
const input = JSON.parse(readFileSync(HERE + "assets-input.json"));
const OUT = HERE + "assets/";
rmSync(OUT, { recursive: true, force: true });   // file paths carry the ids of the rows: old ones would only pile up
const sizes = {};
const save = (fp, buf) => { const f = OUT + fp; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, buf); sizes[fp] = statSync(f).size; };
const dmy = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${Number(d)} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`; };

/* ── BOQ workbook (rows: world/docs.mjs, the total is a formula) ───────── */
async function boqXlsx(story, { title, rows, total }) {
  const wb = new ExcelJS.Workbook(); wb.creator = "Capital Projects Portal demo"; wb.created = new Date("2026-07-06T09:15:00Z");
  const ws = wb.addWorksheet("BOQ", { views: [{ state: "frozen", ySplit: 3 }] });
  ws.columns = [{ width: 6 }, { width: 58 }, { width: 8 }, { width: 8 }, { width: 16 }, { width: 18 }];
  ws.addRow([`Bill of quantities: ${title} - ${story.name}, ${story.campus}`]).font = { bold: true, size: 13 };
  ws.addRow([]);
  const h = ws.addRow(["#", "Description", "Qty", "Unit", "Rate (PKR)", "Amount (PKR)"]); h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF13294B" } }; });
  rows.forEach((r, i) => ws.addRow([i + 1, r[0], r[1], r[2], r[3], { formula: `C${i + 4}*E${i + 4}`, result: r[1] * r[3] }]));
  const sum = rows.reduce((x, r) => x + r[1] * r[3], 0);
  if (sum !== total) throw new Error(`BOQ total ${sum} != ${total}`);
  ws.addRow(["", "Total", "", "", "", { formula: `SUM(F4:F${rows.length + 3})`, result: sum }]).font = { bold: true };
  ws.getColumn(5).numFmt = "#,##0"; ws.getColumn(6).numFmt = "#,##0";
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/* ── A released purchase request, as the mail program shows it (PRs tab) ── */
const mailHtml = (m) => `<html><body style="margin:0;background:#fff;font-family:'DejaVu Sans',Arial,sans-serif;color:#1F2937;width:1400px;height:560px;overflow:hidden">
  <div style="height:54px;background:#F1F4F8;border-bottom:1px solid #DCE2EA;display:flex;align-items:center;gap:26px;padding:0 28px;font-size:16px;color:#5B6675"><b style="color:#1F2937;font-size:17px">Inbox</b><span>Reply</span><span>Reply all</span><span>Forward</span><span style="margin-left:auto">${m.position}</span></div>
  <div style="padding:26px 34px 0"><div style="font-size:27px;font-weight:700;letter-spacing:-.3px">${m.subject}</div>
  <div style="display:flex;align-items:center;gap:16px;margin-top:20px"><div style="width:50px;height:50px;border-radius:50%;background:#1E5E8C;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:19px">${m.initials}</div>
  <div style="font-size:17px;line-height:1.5"><b>${m.from}</b> <span style="color:#6B7685">&lt;${m.fromMail}&gt;</span><br><span style="color:#6B7685;font-size:15.5px">to ${m.to}</span></div><div style="margin-left:auto;color:#6B7685;font-size:15.5px">${m.when}</div></div>
  <div style="font-size:18px;line-height:1.62;margin-top:24px">${m.lines.map((l) => `<div>${l || "&nbsp;"}</div>`).join("")}</div>
  <table style="border-collapse:collapse;margin-top:16px;font-size:16.5px">${m.table.map((r, i) => `<tr>${r.map((c) => `<td style="border:1px solid #D5DBE4;padding:8px 18px;${i ? "" : "background:#F1F4F8;font-weight:700"}">${c}</td>`).join("")}</tr>`).join("")}</table></div></body></html>`;

/* ── The drawing of the layout plan (SVG). The site photos are rendered pictures: photos/, data/photos.mjs ── */
const W = 1600, H = 1000;
function floorPlan(story) {
  const R = (x, y, w, h, label, sub) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFFFFF" stroke="#1B2A3A" stroke-width="6"/><text x="${x + w / 2}" y="${y + h / 2}" font-family="DejaVu Sans, Arial" font-size="30" fill="#1B2A3A" text-anchor="middle" font-weight="bold">${label}</text><text x="${x + w / 2}" y="${y + h / 2 + 38}" font-family="DejaVu Sans, Arial" font-size="22" fill="#5B6B7C" text-anchor="middle">${sub}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1100" viewBox="0 0 1600 1100"><rect width="1600" height="1100" fill="#F4F7FA"/>
  ${[...Array(33)].map((_, i) => `<line x1="${i * 50}" y1="0" x2="${i * 50}" y2="1100" stroke="#E2E8EF" stroke-width="1"/>`).join("")}${[...Array(23)].map((_, i) => `<line x1="0" y1="${i * 50}" x2="1600" y2="${i * 50}" stroke="#E2E8EF" stroke-width="1"/>`).join("")}
  <rect x="100" y="100" width="1400" height="760" fill="none" stroke="#1B2A3A" stroke-width="14"/>
  ${R(100, 100, 550, 380, "Simulation room 1", "2 adult simulators")}${R(650, 100, 300, 380, "Control room", "recording")}${R(950, 100, 550, 380, "Simulation room 2", "paediatric simulator")}
  ${R(100, 480, 600, 380, "Task training", "IV and airway trainers")}${R(700, 480, 450, 380, "Debriefing", "playback")}${R(1150, 480, 350, 380, "Store", "beds and furniture")}
  ${[[560, 480], [760, 480], [1250, 480], [380, 480], [960, 860]].map(([x, y]) => `<rect x="${x}" y="${y - 8}" width="90" height="16" fill="#F4F7FA"/><path d="M${x},${y} a90,90 0 0,1 90,-90" fill="none" stroke="#5B6B7C" stroke-width="3"/>`).join("")}
  <line x1="100" y1="900" x2="1500" y2="900" stroke="#5B6B7C" stroke-width="3"/><text x="800" y="935" font-family="DejaVu Sans, Arial" font-size="24" fill="#5B6B7C" text-anchor="middle">28.0 m</text>
  <rect x="100" y="960" width="1400" height="110" fill="#13294B"/><text x="130" y="1005" font-family="DejaVu Sans, Arial" font-size="30" fill="#FFFFFF" font-weight="bold">Layout: ${story.name}, ${story.campus}</text>
  <text x="130" y="1045" font-family="DejaVu Sans, Arial" font-size="22" fill="#C9D6E6">Drawing SL-01  ·  Scale 1:100  ·  Demo drawing</text></svg>`;
}

/* ── Build ─────────────────────────────────────────────────────────────── */
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const shot = async (svg, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.setContent(`<html><body style="margin:0">${svg}</body></html>`); return page.screenshot({ type: "jpeg", quality: 84 }); };
for (const a of manifest) {
  if (a.type === "doc") save(a.file_path, drawPdf(input.docs[a.doc], a.file_name.replace(/\.pdf$/, "")).bytes);
  else if (a.type === "boq") save(a.file_path, await boqXlsx(input.story, input.boqs[a.file_path]));
  else if (a.type === "mail") { await page.setViewportSize({ width: 1400, height: 560 }); await page.setContent(mailHtml(a.mail)); save(a.file_path, await page.screenshot({ type: "png" })); }
  else if (a.type === "layout") save(a.file_path, await shot(floorPlan(input.story), 1600, 1100));
  else if (a.type === "photo") {
    const p = sitePhoto(a.scene);
    if (!p) throw new Error("no picture for " + a.scene);
    save(a.file_path, p);
  }
  else throw new Error("unknown asset " + a.type);
}
await browser.close();
writeFileSync(HERE + "asset-sizes.json", JSON.stringify(sizes, null, 1));
console.log(Object.keys(sizes).length, "files,", Object.values(sizes).reduce((s, x) => s + x, 0), "bytes");
for (const a of manifest) console.log(String(sizes[a.file_path]).padStart(8), a.kind.padEnd(10), a.file_name);
