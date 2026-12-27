// All Projects: what the list is showing, as choices, words and tables. Pure (tested by scripts/sap/allProjects.test.mjs).
import { byYear, choices, filterRows, yearLabel } from "./data.js";

export const NONE = Object.freeze({ year: null, org: "", site: "", status: "", place: "", over: false, q: "" });
export const isOn = (f) => Object.keys(NONE).some((k) => (k === "q" ? f.q.trim() : f[k] !== NONE[k]));

/** Which of the portal's lists a project is on. Whoever may not read past projects is not told that one is only in SAP. */
export const placeName = (p, pastSeen = true) => ({ current: "FY 2026-27", open: "Open past projects", closed: "Closed past projects", sap: pastSeen ? "Only in SAP" : "Not in FY 2026-27" })[p] || p;
export const siteName = (s) => (s === "none" ? "Site not known" : s);

const az = (a, b) => String(a.value).localeCompare(String(b.value), "en", { numeric: true, sensitivity: "base" });
/** Every filter's choices with how many projects each would show, given everything else that is chosen. */
export function facets(rows, f) {
  const rest = (k) => filterRows(rows, { ...f, [k]: NONE[k] });
  // a chosen value stays on offer, even when the other filters leave nothing of it
  const list = (from, k) => { const c = choices(from, k); if (f[k] && f[k] !== "none" && !c.some((x) => x.value === f[k])) c.push({ value: f[k], count: 0 }); return c; };
  const org = rest("org"), site = rest("site"), status = rest("status"), place = rest("place"), lost = site.filter((r) => !r.site).length;
  return {
    year: byYear(rest("year")).reverse().map((y) => ({ value: y.year ?? "none", label: y.label, count: y.count })),
    org: choices(rows, "org").sort(az).reverse().map(({ value }) => ({ value, count: org.filter((r) => r.org === value).length })), siteAll: site.length, statusAll: status.length, placeAll: place.length,
    site: [...list(site, "site").sort(az), ...(lost || f.site === "none" ? [{ value: "none", count: lost }] : [])],
    status: list(status, "status").sort((a, b) => b.count - a.count || az(a, b)),
    place: ["current", "open", "closed", "sap"].map((value) => ({ value, count: place.filter((r) => r.place === value).length })).filter((p) => p.count || p.value === f.place),
    over: filterRows(rows, { ...f, over: true }).length, anyOver: rows.some((r) => r.over),
  };
}

/** What is chosen, one chip each: [{ key, label }]. */
export function chips(f, pastSeen) {
  return [f.year != null && ["year", yearLabel(f.year === "none" ? null : +f.year)], f.org && ["org", f.org], f.site && ["site", siteName(f.site)], f.status && ["status", f.status], f.place && ["place", placeName(f.place, pastSeen)],
    f.over && ["over", "Over-spent"], f.q.trim() && ["q", `“${f.q.trim()}”`]].filter(Boolean).map(([key, label]) => ({ key, label }));
}

/** A share in whole per cent that never rounds something to nothing, nor nearly all to all. */
export function percent(a, b) {
  if (!(b > 0)) return null;
  const p = (a / b) * 100;
  return p > 0 && p < 1 ? "under 1%" : p > 99 && p < 100 ? "99%" : `${Math.round(p)}%`;
}
/** "138 projects · released 1,256.3M · 70% spent · 268.9M left" as [before, figure, after]; M writes an amount. */
export function sentence(t, M) {
  const say = [["", t.count.toLocaleString("en"), t.count === 1 ? "project" : "projects"]];
  if (!t.count) return say;
  if (t.released > 0) say.push(["released", M(t.released), ""], ["", percent(t.spent, t.released), "spent"]); else say.push(["nothing released yet", "", ""]);
  if (t.released > 0 || t.left < -0.5) say.push(t.left < -0.5 ? ["over by", M(-t.left), ""] : ["", M(t.left), "left"]);
  return say;
}

/** What went past the release, and how a project's bar is divided: shares of its whole length. */
export function split(r) {
  const used = r.spent + r.ordered, whole = Math.max(r.released, used), at = (v) => (whole > 0 ? v / whole : 0);
  return { whole, spent: at(r.spent), ordered: at(r.ordered), left: at(Math.max(0, r.left)), past: r.over ? at(used - Math.max(0, r.released)) : 0 };
}
/** SAP's description, when it says something else than the portal's name (capitals and spaces aside). */
export const otherName = (r) => { const w = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); return r.description && w(r.description) !== w(r.name) ? r.description : null; };

// ── PS's own summary tables ──
// heading in PS → [plain words, kind, which amount]
const PS = {
  "FUNCTIONAL AREA": ["Functional area", "name"], PLANT: ["Plant", "name"], YEAR: ["Fiscal year", "name"], "FISCAL YEAR": ["Fiscal year", "name"], PROJECTS: ["Projects", "count"],
  "TOTAL BUDGET": ["Budget in SAP", "amount", "budget"], RELEASED: ["Released", "amount", "released"], "RELEASED BUDGET": ["Released", "amount", "released"], COMMITMENT: ["Ordered", "amount", "ordered"], EXPENDITURE: ["Spent", "amount", "spent"],
  AVAILABLE: ["Left", "amount", "left"], "AVAILABLE BUDGET": ["Left", "amount", "left"], UTILIZATION: ["Used", "share"], "UTILIZATION %": ["Used", "share"], "RELEASED %": ["Share released", "share"],
};
export const VIEWS = { category: "By functional area", plant: "By plant", year: "By year", pivots: "Cross-tables" };
const plain = (s) => { const t = String(s || "").trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
const figure = (v) => { const t = String(v ?? "").replace(/,/g, "").trim(); return /^-?\d+(\.\d+)?%?$/.test(t) ? parseFloat(t) : null; };

/** One PS table ready to show. A cell is { text, n }; n is null when PS's text is not a plain number ("2.73B"): shown as it is.
 *  total: PS's own total line when it has one, else the sum of the columns that can be read (own: false). */
export function readTable({ columns = [], rows = [] }) {
  const cols = columns.map((c, i) => {
    const ps = String(c ?? "").trim(), known = PS[ps.toUpperCase()], all = rows.map((r) => r[i]).filter((v) => v != null && v !== "");
    const kind = known?.[1] || (all.length && all.every((v) => figure(v) != null) ? (all.some((v) => /%\s*$/.test(v)) ? "share" : "amount") : "name");
    return { i, ps, label: known?.[0] || plain(ps), kind, of: known?.[2] || null };
  });
  const names = cols.filter((c) => c.kind === "name"), above = {};
  const cell = (c, v) => { const n = c.kind === "name" ? null : figure(v); return { n, text: n == null || c.kind === "share" ? String(v ?? "") : n.toLocaleString("en", { maximumFractionDigits: 0 }) }; };
  const isTotal = (r) => names.some((c) => /^(grand |overall )?total\b/i.test(String(r[c.i] ?? "").trim()));
  const read = (r) => cols.map((c) => cell(c, r[c.i]));
  // a group's name written once stands for the lines under it
  const lines = rows.filter((r) => !isTotal(r)).map((r) => read(names.length > 1 ? cols.map((c) => { if (c.kind !== "name") return r[c.i]; const v = String(r[c.i] ?? "").trim() || above[c.i] || ""; above[c.i] = v; return v; }) : r));
  const own = rows.filter(isTotal).at(-1), sum = (c) => { const v = lines.map((l) => l[c.i].n); return ["amount", "count"].includes(c.kind) && v.length && v.every((n) => n != null) ? v.reduce((a, b) => a + b, 0) : null; };
  const total = own ? read(own) : cols.map((c) => { const n = sum(c); return { n, text: n == null ? "" : n.toLocaleString("en", { maximumFractionDigits: 0 }) }; });
  if (!own && names[0]) total[names[0].i] = { n: null, text: "Total" };
  return { cols, lines, total, own: !!own, max: cols.map((c) => Math.max(0, ...lines.map((l) => l[c.i].n || 0))) };
}

/** A cross-table (two names, then figures) as a grid: PS's own figures, only laid out by year. Null when it is not one. */
export function grid(t) {
  const [a, b, ...more] = t.cols.filter((c) => c.kind === "name"), measures = t.cols.filter((c) => c.kind !== "name");
  if (!a || !b || more.length || !measures.length || !t.lines.length) return null;
  const uniq = (c) => [...new Set(t.lines.map((l) => l[c.i].text))], down = uniq(a), across = uniq(b).sort((x, y) => x.localeCompare(y, "en", { numeric: true }));
  const at = new Map(t.lines.map((l) => [`${l[a.i].text}\n${l[b.i].text}`, l]));
  if (at.size !== t.lines.length || across.length > 16) return null;
  const sum = (ls, m) => { const v = ls.map((l) => l[m.i].n); return m.kind === "share" || !v.length || v.some((n) => n == null) ? null : v.reduce((x, y) => x + y, 0); };
  return { a, b, down, across, measures, cell: (x, y, m) => at.get(`${x}\n${y}`)?.[m.i] || null, max: (m) => Math.max(0, ...t.lines.map((l) => l[m.i].n || 0)),
    rowSum: (x, m) => sum(t.lines.filter((l) => l[a.i].text === x), m), colSum: (y, m) => sum(t.lines.filter((l) => l[b.i].text === y), m), all: (m) => sum(t.lines, m) };
}
