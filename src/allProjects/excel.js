// All Projects as an Excel workbook: the projects now shown, the same by year, then SAP's own summary tables as SAP printed them.
// Styled like src/statusReport.js; exceljs is loaded only when the button is pressed.
import { byYear, full, totals, yearLabel } from "./data.js";
import { VIEWS, placeName, readTable } from "./view.js";

const NAVY = "FF13294B", RULE = "FFC7D0DC", INK = "FF0D1929", SOFT = "FF3A5068", RED = "FFFDE2E1", GREY = "FFF2F5F9", WHITE = "FFFFFFFF";
const PKR = "#,##0;[Red]-#,##0", PCT = "0%", COUNT = "#,##0";
const font = (o = {}) => ({ name: "Arial", size: 10, color: { argb: INK }, ...o }), fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const share = (a, b) => (b > 0 ? a / b : null), number = (v) => (v == null || v === "" ? null : /^-?\d+(\.\d+)?$/.test(String(v).replace(/,/g, "").trim()) ? Number(String(v).replace(/,/g, "")) : String(v));
const letter = (n) => { let s = ""; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const pakistan = (d, o) => d.toLocaleString("en-GB", { timeZone: "Asia/Karachi", ...o });

/** list: the projects shown, in the order shown · filters: what was chosen, in words · sapDate: the day SAP was read. */
export function buildWorkbook(ExcelJS, { list, breakdowns = [], sapDate, filters, pastSeen = true, at = new Date() }) {
  const wb = new ExcelJS.Workbook(); wb.creator = "Riphah PMO Portal"; wb.created = at;
  const made = pakistan(at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const of = `SAP figures read ${sapDate ? `on ${sapDate}` : "at the last sync"}, in PKR`;

  /** title, then notes, a total, the headings, and one row each. A column is { h, w, v(row), f, wrap, sum }. The total row follows
   *  Excel's own filters, its count too: `counted` is [one, more] of what a row is. */
  const sheet = (name, title, notes, cols, rows, { split = 1, totalLabel, counted, total, tint } = {}) => {
    const top = notes.length + 3, ws = wb.addWorksheet(name, { views: [{ state: "frozen", xSplit: split, ySplit: top, showGridLines: false }], pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${top}:${top}` } });
    ws.columns = cols.map((c) => ({ width: c.w || 14 }));
    ws.getCell("A1").value = title; ws.getCell("A1").font = font({ size: 16, bold: true }); ws.getRow(1).height = 26;
    notes.forEach((n, i) => { const c = ws.getCell(`A${i + 2}`); c.value = n; c.font = font({ color: { argb: SOFT } }); });
    const sums = ws.getRow(top - 1), heads = ws.getRow(top); heads.height = 32; sums.height = 20;
    cols.forEach((c, i) => {
      const h = heads.getCell(i + 1), s = sums.getCell(i + 1), L = letter(i + 1);
      h.value = c.h; h.font = font({ bold: true, color: { argb: WHITE } }); h.fill = fill(NAVY); h.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      const own = total?.[i] ?? null;
      s.value = i === 0 ? (counted && rows.length ? { formula: `"Total of "&TEXT(SUBTOTAL(103,A${top + 1}:A${top + rows.length}),"#,##0")&IF(SUBTOTAL(103,A${top + 1}:A${top + rows.length})=1," ${counted[0]}"," ${counted[1]}")`, result: `Total of ${full(rows.length)} ${counted[rows.length === 1 ? 0 : 1]}` } : totalLabel) : c.sum && rows.length ? { formula: `SUBTOTAL(109,${L}${top + 1}:${L}${top + rows.length})`, result: rows.reduce((a, r) => a + (Number(c.v(r)) || 0), 0) } : own;
      s.font = font({ bold: true }); s.fill = fill(GREY); s.alignment = { vertical: "middle", horizontal: i && (c.f || c.right) ? "right" : "left" }; if (c.f) s.numFmt = c.f;
    });
    rows.forEach((r) => {
      const row = ws.addRow(cols.map((c) => c.v(r) ?? null)), t = tint?.(r);
      cols.forEach((c, i) => { const cell = row.getCell(i + 1); cell.font = font(); cell.alignment = { vertical: "top", wrapText: !!c.wrap, horizontal: c.f || c.right ? "right" : "left" }; cell.border = { bottom: { style: "hair", color: { argb: RULE } } }; if (c.f && typeof cell.value === "number") cell.numFmt = c.f; if (t) cell.fill = fill(t); });
    });
    ws.autoFilter = { from: { row: top, column: 1 }, to: { row: top, column: cols.length } };
    return ws;
  };
  const amount = (h, k) => ({ h, w: 16, v: (r) => r[k], f: PKR, sum: true });
  const over = list.some((r) => r.over);

  sheet("Projects", "All Projects", [`${of}. Downloaded ${made}.`, `Shown: ${filters || "every project"}.${over ? " In red rows more is spent and ordered than was released." : ""}`], [
    { h: "SAP ID", w: 19, v: (r) => r.id }, { h: "Project", w: 46, v: (r) => r.name, wrap: true }, { h: "Description in SAP", w: 40, v: (r) => r.description, wrap: true }, { h: "Fiscal year", w: 14, v: (r) => yearLabel(r.year) },
    { h: "Organisation", w: 13, v: (r) => r.org }, { h: "Campus or site", w: 20, v: (r) => r.site || "Site not known" }, { h: "Cost centre", w: 24, v: (r) => [r.centre, r.centreName].filter(Boolean).join(" · "), wrap: true }, { h: "In the portal", w: 20, v: (r) => placeName(r.place, pastSeen) },
    amount("Budget in SAP", "budget"), amount("Released", "released"), amount("Ordered (commitment)", "ordered"), amount("Spent (expenditure)", "spent"), amount("Left", "left"),
    { h: "Spent, share of released", w: 12, v: (r) => share(r.spent, r.released), f: PCT }, { h: "Spent and ordered, share of released", w: 14, v: (r) => r.used, f: PCT }, { h: "Left as SAP shows it", w: 16, v: (r) => r.availableShown, f: PKR },
    { h: "Budget year in SAP", w: 13, v: (r) => r.budgetYear }, { h: "Planned quantity", w: 11, v: (r) => number(r.plannedQty), right: true }, { h: "Actual quantity", w: 11, v: (r) => number(r.actualQty), right: true }, { h: "Used in SAP", w: 12, v: (r) => r.utilization, right: true }, { h: "Status in SAP", w: 15, v: (r) => r.status },
  ], list, { split: 2, totalLabel: "Total", counted: ["project", "projects"], total: { 13: share(totals(list).spent, totals(list).released) }, tint: (r) => (r.over ? RED : null) });

  const years = byYear(list);
  sheet("By year", "By fiscal year", [`${of}. Downloaded ${made}.`, `Shown: ${filters || "every project"}.`], [
    { h: "Fiscal year", w: 24, v: (y) => y.label }, { h: "Projects", w: 11, v: (y) => y.count, f: COUNT, sum: true }, amount("Budget in SAP", "budget"), amount("Released", "released"), amount("Ordered (commitment)", "ordered"), amount("Spent (expenditure)", "spent"), amount("Left", "left"),
    { h: "Spent, share of released", w: 12, v: (y) => share(y.spent, y.released), f: PCT }, { h: "Projects above released", w: 12, v: (y) => y.over, f: COUNT, sum: true }, { h: "Largest release", w: 46, v: (y) => y.biggest?.name, wrap: true }, { h: "Its release", w: 16, v: (y) => y.biggest?.released, f: PKR },
  ], years, { totalLabel: "Total", total: { 7: share(totals(list).spent, totals(list).released) } });

  // SAP's tables keep SAP's own headings; text SAP shortened ("2.73B") stays text
  const many = {}; Object.keys(VIEWS).forEach((view) => breakdowns.filter((b) => b.view === view && b.rows?.length).forEach((b) => {
    const t = readTable(b), n = (many[view] = (many[view] || 0) + 1), of1 = breakdowns.filter((x) => x.view === view && x.rows?.length).length, pick = (c, cell) => (c.kind === "share" && cell.n != null && /%/.test(cell.text) ? cell.n / 100 : cell.n ?? cell.text);
    sheet(`SAP ${VIEWS[view].replace(/^By /, "by ").toLowerCase()}${of1 > 1 ? ` ${n}` : ""}`, `${VIEWS[view]}${of1 > 1 ? `: ${t.cols.filter((c) => c.kind === "name").map((c) => c.label.toLowerCase()).join(" and ")}` : ""}, as SAP shows it`, [`SAP's own table, as it stood on ${sapDate || "the last sync"}. It covers every project, whatever was chosen.`, `${t.cols.some((c) => c.of === "left") ? "SAP counts a project above its release as 0 left. " : ""}${t.own ? "The total is SAP's own." : "The total is added up from SAP's own figures."}`],
      t.cols.map((c) => ({ h: c.ps, w: c.kind === "name" ? 32 : c.kind === "amount" ? 17 : 13, v: (l) => pick(c, l[c.i]), f: c.kind === "amount" || c.kind === "count" ? PKR : c.kind === "share" ? "0.0%" : null, right: c.kind !== "name" })),
      t.lines, { split: t.cols.filter((c) => c.kind === "name").length || 1, totalLabel: "Total", total: t.cols.map((c) => (c.kind === "name" ? null : pick(c, t.total[c.i]) || null)) });
  }));
  return wb;
}

export async function downloadAllProjects(data) {
  const ExcelJS = (await import("exceljs")).default ?? (await import("exceljs")), at = new Date();
  const file = await buildWorkbook(ExcelJS, { ...data, at }).xlsx.writeBuffer(), day = at.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const url = URL.createObjectURL(new Blob([file], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })), a = Object.assign(document.createElement("a"), { href: url, download: `All_Projects_SAP_${day}.xlsx` });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
