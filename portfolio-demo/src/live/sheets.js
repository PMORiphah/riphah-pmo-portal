// Finds the project table(s) on one sheet of a workbook: the row of headings wherever it stands (also in two lines), repeated
// headings, merged cells, lines that set a unit, and what is no project: titles between the blocks, notes under the table, rows
// that only number the columns.
import { key } from "./vocabulary.js";
import { unitLine, totalsLine } from "./amounts.js";

const textOf = (cell) => cell?.w ?? cell?.v;
/** A text from the file, short enough for a remark. */
export const short = (v) => { const t = String(v).replace(/\s+/g, " ").trim(); return t.length > 48 ? t.slice(0, 46).trim() + "…" : t; };
const SAYS_NOTHING = /^(0([.,]0+)?%?|-|–|no|n|false)$/i;

/**
 * → [{ at, cols, size, fieldsKey, own, unit, rows: [[row number, cells]], skipped: [[row number, "title" | "note", text]] }], [] when the sheet holds no projects.
 * columns: a reader from columns.js; utils: XLSX.utils.
 */
export function projectTables(sheet, utils, columns) {
  // the cells by row, without empty ones
  const cellsOf = new Map();
  for (const ref in sheet) {
    if (ref[0] === "!") continue;
    const cell = sheet[ref];
    if (!cell) continue;
    if (typeof cell.v === "string" && /^="[\s\S]*"$/.test(cell.v)) cell.v = cell.w = cell.v.slice(2, -1).replace(/""/g, '"');   // ="00123", the way some exports keep zeros
    if (cell.t === "z" || (cell.t !== "e" && (cell.v == null || String(cell.v).trim() === ""))) continue;
    const { r, c } = utils.decode_cell(ref);
    if (!cellsOf.has(r)) cellsOf.set(r, []);
    cellsOf.get(r)[c] = cell;
  }
  const rowNumbers = [...cellsOf.keys()].sort((a, b) => a - b), merges = sheet["!merges"] || [];
  /** A row's cells; a cell merged over several rows counts in each of them (where `fill` allows it). */
  const cells = (r, fill) => {
    const row = cellsOf.get(r).slice();
    for (const { s, e } of merges) if (e.r > s.r && r > s.r && r <= e.r && !row[s.c] && cellsOf.get(s.r)?.[s.c] && fill(s)) row[s.c] = cellsOf.get(s.r)[s.c];
    return row;
  };
  /** The row above as a line of group headings ("Budget" over "Requested, Approved, Released"): merged cells count in each column. */
  const groups = (r) => {
    const row = (cellsOf.get(r) || []).slice();
    for (const { s, e } of merges) if (s.r === r && e.c > s.c && row[s.c]) for (let c = s.c + 1; c <= e.c; c++) row[c] ??= row[s.c];
    return row;
  };
  const fieldsOf = (cols) => [...new Set(cols.map((c) => c.field).filter(Boolean))].sort();

  function headingRow(r, i) {
    const own = cells(r, () => true), above = groups(r - 1);
    let cols = columns.settle(Array.from({ length: own.length }, (_, c) => columns.read(textOf(own[c]))));
    if (above.some(Boolean)) {
      const both = columns.settle(Array.from({ length: Math.max(own.length, above.length) }, (_, c) => {
        const a = textOf(above[c]), b = textOf(own[c]);
        if (b == null) return columns.read(a);
        const alone = columns.read(b), joined = a == null ? null : [`${a} ${b}`, `${b} ${a}`].map(columns.read).find((x) => x.field);
        return joined && (!alone.field || joined.rank < alone.rank) ? { ...joined, head: `${a}: ${b}` } : alone;
      }));
      if (fieldsOf(both).length > fieldsOf(cols).length) cols = both;
    }
    let fields = fieldsOf(cols);
    if (!fields.includes("name") && fields.length > 1) {
      const at = columns.guessName(cols, rowNumbers.slice(i + 1, i + 300).map((n) => cellsOf.get(n)));
      if (at >= 0) { cols[at].field = "name"; cols[at].guessed = true; fields = fieldsOf(cols); }
    }
    return !fields.includes("code") && !fields.includes("name") ? null
      : { at: r, cols, size: fields.length, fieldsKey: fields.join(), own: cols.some((c) => c.own && (c.field === "code" || c.field === "name")) };
  }
  // The headings stand near the top; further down only a row that names a project column is worth a look.
  const candidates = rowNumbers.map((r, i) =>
    i >= 60 && !cellsOf.get(r).some((c) => c && typeof c.v === "string" && columns.isProjectHeading(c.v)) ? null : headingRow(r, i)).filter(Boolean);
  if (!candidates.length) return [];
  const best = candidates.reduce((a, b) => (b.size > a.size ? b : a));
  const tables = candidates.filter((c) => c === best || c.fieldsKey === best.fieldsKey || (c.own && c.size > 1 && c.size >= 0.6 * best.size));

  tables.forEach((table, i) => {
    const before = tables[i - 1], next = tables[i + 1];
    // A repeated row of headings with gaps means the same columns as the first one.
    if (before && table.cols.every((c, n) => !c.head || before.cols[n]?.field === c.field)) {
      before.cols.forEach((c, n) => { if (c?.field && !table.cols[n]?.head && !table.cols.some((x) => x?.field === c.field)) table.cols[n] = c; });
    }
    const ownFields = new Set(table.cols.filter((c) => c.own).map((c) => c.field));
    for (const c of table.cols) if (!c.own && ownFields.has(c.field)) c.field = undefined;

    table.skipped = [];
    for (const r of rowNumbers) if (r < table.at && r > (before?.at ?? -1)) {
      const said = cellsOf.get(r).filter(Boolean);
      if (!i || said.length < 3) for (const c of said) table.unit = (typeof c.v === "string" ? unitLine(c.v) : null) ?? table.unit;
    }
    table.unit ??= before?.unit;

    table.rows = rowNumbers.filter((r) => r > table.at && r < (next?.at ?? Infinity))
      // Merged cells of the data count for every row they cover, except the ID and the name: one project stays one row.
      .map((r) => [r + 1, cells(r, (s) => s.r > table.at && !["code", "name"].includes(table.cols[s.c]?.field))])
      .filter(([, row], n) => {
        if (!row.some((c, k) => c && table.cols[k]?.field && !SAYS_NOTHING.test(String(c.v).trim()))) return false;
        const filled = row.filter(Boolean).length;                                    // "1 2 3 4 …" under the headings numbers the columns
        return n > 2 || filled < 4 || row.filter((c, k) => c && +c.v === k + 1).length < 0.8 * filled;
      });
    dropTexts(table, next);
  });

  /** Rows with one text and nothing else: titles between groups of projects, the title of the next block, notes under the table. */
  function dropTexts(table, next) {
    if (table.size < 3) return;
    const textIn = (row) => { const only = row.filter(Boolean); return only.length === 1 && typeof only[0].v === "string" ? only[0] : null; };
    const fieldAt = (row) => table.cols[row.findIndex(Boolean)]?.field, hasName = table.cols.some((c) => c.field === "name"), sums = (row) => row.some((c) => c && typeof c.v === "string" && totalsLine(c.v, ""));
    const withTotals = table.rows.some(([, row]) => sums(row));
    let end = table.rows.length;                                                     // where the single texts at the end begin
    while (end > 0 && textIn(table.rows[end - 1][1])) end--;
    const [before, rowBefore] = table.rows[end - 1] || [0, []], apart = end > 1 && (table.rows[end]?.[0] > before + 1 || sums(rowBefore));
    table.rows = table.rows.filter(([r, row], n) => {
      const only = textIn(row);
      if (!only) return true;
      const inIdColumn = fieldAt(row) === "code" && hasName && !/^\S*\d\S*$/.test(only.v);   // words where the IDs stand, and nothing else
      const wide = merges.some(({ s, e }) => s.r === r - 1 && e.c > s.c + 1), shout = /[A-Z]{3}/.test(only.v) && only.v === only.v.toUpperCase();
      const why = n >= end && next ? "title" : n >= end && (apart || inIdColumn || /^(\*|notes?\b|source\b)/i.test(only.v)) ? "note" : n < end && (inIdColumn || wide || withTotals || shout || /:$/.test(only.v.trim())) ? "title" : "";
      if (why) table.skipped.push([r, why, short(only.v)]);
      return !why;
    });
  }
  return tables.filter((t) => t === best || t.rows.length);
}
