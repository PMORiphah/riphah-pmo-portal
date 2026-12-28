// The PS report page (HTML) → the report: every project with its figures, and PS's own summary tables.
// Until version 1.1 the PMO's Chrome extension did this reading itself (tools/ps-sync). It moved here on 28 Dec 2026, so that a
// change of PS's page can be followed without installing anything on the PMO's computer. The rules are the same: nothing is
// guessed, amounts are exact decimal text, and a page that does not look as expected is refused with the reason.
import { DOMParser, type Element, type HTMLDocument, type Node } from "jsr:@b-fuze/deno-dom";

export type Project = Record<string, unknown> & { project_id: string; shown?: Record<string, string> };
export type Table = { view: string; columns: string[]; rows: string[][] };
export type Report = { projects: Project[]; breakdowns: Table[]; report: { date_label: string | null; mode: string; tables_note?: string }; rounded: number; unreadable: number };

const COLS = ["#", "PROJECT ID", "DESCRIPTION", "LAUNCH YEAR", "BUDGET YEAR", "TOTAL BUDGET", "RELEASED", "COMMITMENT", "EXPENDITURE", "AVAILABLE", "PLANNED QTY", "ACTUAL QTY", "UTILIZATION %", "STATUS"];
const MONEY = ["total_budget", "released_budget", "commitment", "expenditure", "available_budget"];
const MONEY_COLS = ["TOTAL BUDGET", "RELEASED", "RELEASED BUDGET", "COMMITMENT", "EXPENDITURE", "AVAILABLE", "AVAILABLE BUDGET"];
const TABLE_COLS = ["#", "FUNCTIONAL AREA", "YEAR", "PLANT", "FISCAL YEAR", "PROJECTS", "RELEASED %", "UTILIZATION", "UTILIZATION %", "BAR", "BUDGET BAR", ...MONEY_COLS];
const NONE = /^(?:[-–—]|N\/A)?$/i;

const clean = (s?: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
// As the browser shows it: what is hidden does not count, and a new line or a new block is a space.
const hidden = (e: Element) => e.hasAttribute("hidden") || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(e.getAttribute("style") ?? "");
const shownOf = (n: Node): string => {
  if (n.nodeType !== 1) return n.nodeType === 3 ? n.textContent ?? "" : "";
  const e = n as Element; if (hidden(e) || /^(?:SCRIPT|STYLE|TEMPLATE|TEXTAREA|NOSCRIPT)$/.test(e.tagName)) return "";
  const t = [...e.childNodes].map(shownOf).join(""); return /^(?:BR|DIV|P|LI|H[1-6]|TR|TD|OPTION)$/.test(e.tagName) ? ` ${t} ` : t;
};
const text = (e?: Element | null) => clean(e ? [...e.childNodes].map(shownOf).join("") : "");
/** The rows of a table itself: not those of a table inside a cell. */
const rowsOf = (t: Element, parts: RegExp) => [...t.children].filter((p) => parts.test(p.tagName)).flatMap((p) => [...p.children].filter((r) => r.tagName === "TR"));
const heading = (e: Element) => text(e).toUpperCase().replace(/[^A-Z#% ]/g, "").trim();
const num = (s: string) => Number(s.replaceAll(",", ""));
function need(ok: unknown, why: string): asserts ok { if (!ok) throw new Error(why); }
const all = (root: Element | HTMLDocument, s: string) => [...root.querySelectorAll(s)] as unknown as Element[];
const cellsOf = (row: Element) => [...row.children].filter((c) => c.tagName === "TD" || c.tagName === "TH");
const spanOf = (c: Element) => Math.max(1, Number(c.getAttribute("colspan")) || 1);

/** "1,234.50" → "1234.50"; null when it is not a full amount. */
function decimal(raw: string): string | null {
  let s = clean(raw).replace(/−/g, "-").replace(/^(?:PKR|Rs\.?)\s*/i, "").replace(/\s*PKR$/i, "");
  if (/^\(.+\)$/.test(s)) s = "-" + s.slice(1, -1).trim();
  if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d+)?$/.test(s)) return null;
  s = s.replaceAll(",", "").replace(/^(-?)0+(?=\d)/, "$1");
  return s.replace(/[-.]/g, "").length > 30 || (s.split(".")[1] ?? "").length > 8 ? null : s;
}
// PS may show a large amount shortened ("2.73B"). The full figure is taken only from what PS itself keeps in that project's row,
// and only when it rounds to what is shown.
const UNIT: Record<string, number> = { k: 1e3, thousand: 1e3, lakh: 1e5, lac: 1e5, m: 1e6, mn: 1e6, million: 1e6, crore: 1e7, cr: 1e7, b: 1e9, bn: 1e9, billion: 1e9 };
function short(raw: string) {
  const m = clean(raw).replace(/−/g, "-").replace(/^(?:PKR|Rs\.?)\s*/i, "").replace(/\s*(?:PKR|Rs\.?)$/i, "").match(/^(\()?(-?[\d,]+(?:\.(\d+))?)\s*([a-z]+)\.?\)?$/i);
  const unit = m && UNIT[m[4].toLowerCase()];
  return unit ? { value: num(m![2]) * unit * (m![1] ? -1 : 1), slack: unit * 10 ** -(m![3] ?? "").length * 0.51 } : null;
}
function keptInRow(row: Element | null, key: string, cell: Element, shown: { value: number; slack: number }): string | null {
  const fits = (v: string | null) => v !== null && Math.abs(Number(v) - shown.value) <= shown.slack;
  const own = /[{,]\s*"([a-z_]+)"\s*:\s*"?(-?[\d.]+)"?/g;
  for (const m of (row?.getAttribute("onclick") ?? "").matchAll(own)) if (m[1] === key && fits(decimal(m[2]))) return decimal(m[2]);
  for (const e of [cell, ...all(cell, "*")]) for (const a of e.getAttributeNames()) {
    if (/^(?:class|style|id|colspan|rowspan|href|src)$/i.test(a)) continue;
    const v = e.getAttribute(a) ?? "";
    for (const piece of [v, ...(v.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? [])]) { const d = decimal(piece); if (fits(d) && !/^-?\d{1,3}(?:\.\d{1,2})?$/.test(d!)) return d; }
  }
  return null;
}

function project(row: Element, cells: Element[], count: { rounded: number; unreadable: number }): Project {
  const f = cells.map(text), [, id, description, launch_year, budget_year] = f;
  need(id && !NONE.test(id) && id.length <= 100 && !id.includes("…"), "A project ID is missing or cut off.");
  need(description && description.length <= 1000 && launch_year.length <= 45 && budget_year.length <= 250 && f[13].length <= 100, `${id}: a field is missing or too long.`);
  const p: Project = { project_id: id, description, launch_year, budget_year };
  MONEY.forEach((k, j) => {
    const shown = f[j + 5], s = short(shown); let v = decimal(shown);
    if (v === null && s) v = keptInRow(row, k, cells[j + 5], s);
    p[k] = v;
    if (v === null) { count[s ? "rounded" : "unreadable"]++; (p.shown ??= {})[k] = shown.slice(0, 60); }
  });
  // Quantities and percentages are shown as PS shows them; they never stand in for an amount.
  for (const [i, k] of [[10, "planned_qty"], [11, "actual_qty"], [12, "utilization_display"]] as [number, string][]) {
    need(f[i].length <= 65, `${id}: an unexpected quantity or percentage.`);
    p[k] = NONE.test(f[i]) ? null : f[i];
  }
  p.status = f[13] || null;
  return p;
}

function summaryTables(doc: HTMLDocument): Table[] {
  const out: Table[] = [];
  for (const [view, name] of [["category", "By Functional Area"], ["plant", "By Plant"], ["year", "By Year"], ["pivots", "Cross-Tab Pivots"]]) {
    const pane = `psTab-${view}`, away = (e: Element | null): boolean => !!e && e.id !== pane && (hidden(e) || away(e.parentElement));      // the tab itself may be a hidden one
    const tables = all(doc, `#${pane} table`).filter((t) => !away(t));
    need(tables.length >= (view === "pivots" ? 2 : 1), `The table "${name}" is missing.`);
    for (const t of tables) {
      const [head, ...body] = rowsOf(t, /^T(?:HEAD|BODY|FOOT)$/).filter((r) => !hidden(r)).map(cellsOf).filter((c) => c.length);
      need(head && body.length, `The table "${name}" is empty.`);
      const names = head.map(heading);
      need(names.includes("PROJECTS") && names.includes("EXPENDITURE") && names.every((n) => TABLE_COLS.includes(n)), `The columns of "${name}" have changed.`);
      const keep = names.map((n, i) => [n, i] as [string, number]).filter(([n]) => !["#", "BAR", "BUDGET BAR"].includes(n));
      out.push({ view, columns: keep.map(([n]) => n), rows: body.map((r) => {
        const wide = r.flatMap((c) => [c, ...Array<null>(spanOf(c) - 1).fill(null)]), v = wide.map(text);
        need(v.length === names.length, `A row of "${name}" is incomplete.`);
        return keep.map(([n, i]) => {
          need(v[i].length <= 200, `A value in "${name}" is too long.`);
          if (n === "PROJECTS") need(/^[\d,]+$/.test(v[i]), `A number of projects is missing in "${name}".`);
          if (!MONEY_COLS.includes(n)) return v[i];
          const cell = wide[i], s = cell && short(v[i]);
          return decimal(v[i]) ?? (s ? keptInRow(null, "", cell, s) : null) ?? v[i];
        });
      }) });
    }
  }
  return out;
}

/** Fields in the order of the alphabet, as Chrome handed them over in version 1.1: an unchanged report keeps its fingerprint. */
const inOrder = <T>(v: T): T => (Array.isArray(v) ? v.map(inOrder) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, inOrder(x)])) : v) as T;

/** Throws with a plain sentence when the page is not the complete report. */
export function readPage(html: string): Report {
  const doc = new DOMParser().parseFromString(html, "text/html");
  need(doc, "The page could not be read.");
  const said = text(doc.querySelector(".ps-alert-note")), whole = said.match(/^Based on all ([\d,]+) projects? in the portfolio/i);
  need(whole, said ? `PS shows only a part of the projects ("${said.slice(0, 80)}").` : "PS did not show how many projects there are.");
  const expected = num(whole[1]); need(expected > 0 && expected <= 10_000, "PS shows no projects.");
  const table = doc.querySelector("#psDetailTable"); need(table, "PS did not show its table of projects.");
  const inBody = rowsOf(table, /^TBODY$/), head = rowsOf(table, /^THEAD$/).find((r) => !hidden(r)) ?? inBody[0];
  need(head && cellsOf(head).map(heading).join("|") === COLS.join("|"), "The column names of the project table have changed.");
  // PS shows ten rows at a time and its pager hides the others: they count. Hidden rows are left out only where PS counts fewer projects.
  const every = inBody.filter((r) => r !== head).map((r) => ({ r, cells: cellsOf(r) })).filter((x) => x.cells.length > 1);
  const rows = every.length === expected ? every : every.filter(({ r }) => !hidden(r));
  need(rows.length === expected, `PS counts ${expected} projects but its table has ${every.length}.`);
  const count = { rounded: 0, unreadable: 0 }, seen = new Set<string>();
  const projects = rows.map(({ r, cells }, i) => {
    need(cells.length === COLS.length, `Row ${i + 1} of the project table is incomplete.`);
    need(num(text(cells[0])) === i + 1, "The project table is not numbered from 1 to the end.");
    const p = project(r, cells, count), id = p.project_id.toUpperCase();
    need(!seen.has(id), `${p.project_id} is in the table twice.`); seen.add(id);
    return p;
  }).sort((a, b) => (a.project_id < b.project_id ? -1 : a.project_id > b.project_id ? 1 : 0));
  const marks = all(doc, ".ps-factive").filter((e) => !hidden(e)).map(text);
  const report: Report["report"] = { date_label: marks.find((s) => /^\d{1,2} [A-Za-z]{3} \d{4}$/.test(s)) ?? null,
    mode: marks.some((s) => /Cached/i.test(s)) ? "cached" : marks.some((s) => /Live Data/i.test(s)) ? "live" : "unknown" };
  // The summary tables are extra: if one cannot be read, the projects still count and the reason is noted.
  let breakdowns: Table[] = [];
  try { breakdowns = summaryTables(doc); } catch (e) { report.tables_note = e instanceof Error ? e.message : String(e); }
  return { projects: inOrder(projects), breakdowns: inOrder(breakdowns), report, ...count };
}
