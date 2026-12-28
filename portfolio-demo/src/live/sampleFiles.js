// Two Excel files made in the page: a sample list for visitors who have none at hand, written the way such lists look in many offices
// (title lines, headings over two rows, areas with sub-totals, thousands of pounds, rough dates), and a simple template to fill in.
import { SITE_WORDS, MANAGER_WORDS } from "../demoBrand.js";

const excel = async () => { const m = await import("exceljs"); return new (m.default ?? m).Workbook(); };
const day = (iso) => new Date(iso + "T00:00:00Z"), fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } }), INK = "FF17324D", SOFT = "FFE8EEF5", LINE = { style: "thin", color: { argb: "FFC9D5E2" } };

export const SAMPLE_NAME = "Harbour works 2026-27.xlsx";
const AREAS = [
  ["Quayside", [
    ["Q-01", "North Quay wall repair", "North Quay", "Isla Bennett", "High", "On site", 2400, 2350, 1180, "2026-07-06", "2027-02-26", 0.48],
    ["Q-02", "Ferry terminal canopy", "North Quay", "Isla Bennett", "Medium", "Tender", 860, 845, null, "Nov 2026", "Apr 2027", 0],
    ["Q-03", "Fish market cold store", "Market Hall", "Marcus Tolland", "High", "In progress", 1150, 1120, 640, "2026-07-01", "2026-12-18", 0.62],
    ["Q-04", "Harbour lighting", "North Quay", "Marcus Tolland", "Low", "Design", 310, null, null, "Q1 2027", "Q2 2027", 0],
  ]],
  ["Old Town", [
    ["T-01", "Library roof renewal", "Harbour Library", "Tove Lindahl", "High", "Complete", 480, 475, 462, "2026-07-01", "2026-09-18", 1],
    ["T-02", "Market Hall lifts", "Market Hall", "Tove Lindahl", "Medium", "Behind schedule", 390, 390, 210, "2026-07-20", "2026-10-09", 0.55],
    ["T-03", "Town square paving", "Old Town Square", "Rhys Calder", "Medium", "Awaiting approval", 1250, null, null, "2027-01-11", "2027-06-25", 0],
    ["T-04", "Archive climate control", "Harbour Library", "Rhys Calder", "Low", "On hold", 140, null, null, null, null, null],
  ]],
  ["Parks and schools", [
    ["P-01", "Riverside playground", "Riverside Park", "Rhys Calder", "Medium", "Complete", 220, 220, 228, "2026-07-06", "2026-08-28", 1],
    ["P-02", "Boat pond refurbishment", "Riverside Park", "Rhys Calder", "Low", "Planned", 175, null, null, "2027-03-01", "2027-05-28", 0],
    ["S-01", "Elm Street windows", "Elm Street School", "Isla Bennett", "High", "In progress", 760, 745, 505, "2026-07-13", "2026-11-27", 0.7],
    ["S-02", "Elm Street kitchen", "Elm Street School", "Isla Bennett", "Medium", "Approved", 540, 530, null, "2026-10-19", "2027-03-26", 0],
  ]],
];

export async function sampleList() {
  const wb = await excel(), ws = wb.addWorksheet("Works", { views: [{ state: "frozen", ySplit: 7 }] });
  ws.columns = [8, 30, 20, 18, 11, 20, 11, 11, 11, 13, 13, 9].map((width) => ({ width }));
  ws.addRow(["Harbour District, capital works 2026-27"]).font = { bold: true, size: 15, color: { argb: INK } };
  ws.addRow(["Position at 9 October 2026"]).font = { color: { argb: "FF5B7086" } };
  ws.addRow([]);
  ws.addRow(["All amounts in £ thousands"]).font = { italic: true, color: { argb: "FF5B7086" } };
  ws.addRow([]);
  ws.addRow(["Ref", "Works", "Location", "Lead", "Priority", "Status", "Budget", null, null, "Programme", null, "% done"]);
  ws.addRow([null, null, null, null, null, null, "Planned", "Approved", "Spent", "Start", "Finish"]);
  for (const r of ["G6:I6", "J6:K6", ...["A", "B", "C", "D", "E", "F", "L"].map((c) => `${c}6:${c}7`)]) ws.mergeCells(r);
  for (const n of [6, 7]) ws.getRow(n).eachCell({ includeEmpty: true }, (c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(INK); c.alignment = { vertical: "middle", horizontal: "center" }; });
  const sums = [];
  const sumRow = (text, parts) => {
    const row = ws.addRow([null, text, null, null, null, null, ...[0, 1, 2].map((i) => parts.reduce((s, p) => s + p[i], 0))]);
    row.eachCell({ includeEmpty: true }, (c) => { c.font = { bold: true }; c.border = { top: LINE }; });
    return row;
  };
  for (const [area, works] of AREAS) {
    const title = ws.addRow([area]);
    ws.mergeCells(title.number, 1, title.number, 12);
    title.font = { bold: true, color: { argb: INK } }; title.getCell(1).fill = fill(SOFT);
    for (const w of works) ws.addRow(w.map((v, i) => ((i === 9 || i === 10) && /^\d{4}-/.test(v || "") ? day(v) : v)));
    const part = [6, 7, 8].map((i) => works.reduce((s, w) => s + (w[i] || 0), 0));
    sums.push(part); sumRow(`Sub-total ${area}`, [part]);
  }
  sumRow("Total programme", sums);
  ws.addRow([]);
  ws.addRow(["* Budgets include fees and a 5% allowance"]).font = { italic: true, color: { argb: "FF5B7086" } };
  for (const c of ["G", "H", "I"]) ws.getColumn(c).numFmt = "#,##0";
  for (const c of ["J", "K"]) ws.getColumn(c).numFmt = "dd mmm yyyy";
  ws.getColumn("L").numFmt = "0%";
  const notes = wb.addWorksheet("Notes");
  notes.getColumn(1).width = 60;
  for (const t of ["Reviewed every second Friday", "Questions: the works office"]) notes.addRow([t]);
  return wb.xlsx.writeBuffer();
}

/** An empty list with the columns that matter, lists to choose from, and three examples; in the visitor's currency and words. */
export async function templateList({ currency, site, manager }) {
  const wb = await excel(), ws = wb.addWorksheet("Projects", { views: [{ state: "frozen", ySplit: 1 }] });
  const place = (SITE_WORDS[site] || SITE_WORDS.site)[0], lead = (MANAGER_WORDS[manager] || MANAGER_WORDS.pm)[0];
  const cols = [["Project ID", 13], ["Project Name", 34], [place, 18], ["Department", 18], [lead, 22], ["Stage", 18], ["Priority", 14], [`Budget (${currency})`, 17], [`Approved Budget (${currency})`, 24],
    [`Actual Cost (${currency})`, 20], ["Start Date", 14], ["End Date", 14], ["% Complete", 12], ["Notes", 40]];
  ws.columns = cols.map(([header, width]) => ({ header, width }));
  ws.getRow(1).height = 24;
  ws.getRow(1).eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = fill(INK); c.alignment = { vertical: "middle" }; });
  for (const r of [["A-101", "Reception refit", "Head office", "Facilities", "Alex Morgan", "In progress", "High", 180000, 175000, 64000, day("2026-08-03"), day("2026-12-11"), 0.4, "Example: replace these three lines with your own"],
    ["A-102", "Server room cooling", "Head office", "IT", "Jamie Lee", "Under review", "Medium", 95000, null, null, day("2027-01-11"), day("2027-03-26"), 0, null],
    ["A-103", "Warehouse doors", "Depot", "Logistics", "Alex Morgan", "Completed", "Low", 42000, 42000, 41200, day("2026-07-06"), day("2026-09-04"), 1, null]]) ws.addRow(r).font = { color: { argb: "FF5B7086" } };
  for (const c of ["H", "I", "J"]) ws.getColumn(c).numFmt = "#,##0";
  for (const c of ["K", "L"]) ws.getColumn(c).numFmt = "dd mmm yyyy";
  ws.getColumn("M").numFmt = "0%";
  const choose = (list) => ({ type: "list", allowBlank: true, showErrorMessage: false, formulae: [`"${list.join(",")}"`] });
  for (let r = 2; r <= 300; r++) { ws.getCell(`F${r}`).dataValidation = choose(["Idea", "Submitted", "Under review", "Approved", "In progress", "Delayed", "Completed"]); ws.getCell(`G${r}`).dataValidation = choose(["High", "Medium", "Low"]); }
  const help = wb.addWorksheet("How to fill it in");
  help.columns = [{ width: 26 }, { width: 96 }];
  for (const [a, b] of [["Only two columns are needed", "Project ID or Project Name, and one amount. Leave out whatever you do not have."], ["Amounts", `Whole amounts in ${currency}. For thousands or millions write it in the heading, for example “Budget (${currency} thousands)”.`],
    ["Dates", "Any usual way of writing them, also a month or a quarter: 1 Jul 2026, 07/2026, Q3 2026."], ["Stage", "Choose one from the list or use your own word; the preview shows how it is read before anything is saved."],
    ["Your own list", "You do not need this template: the portal also reads a list with your own headings, title lines and totals."]]) { const row = help.addRow([a, b]); row.getCell(1).font = { bold: true, color: { argb: INK } }; row.getCell(2).alignment = { wrapText: true, vertical: "top" }; }
  return wb.xlsx.writeBuffer();
}
