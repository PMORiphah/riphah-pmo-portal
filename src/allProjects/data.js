// All Projects: every SAP project of every year, joined to what the portal holds under the same ID.
// Pure (tested by scripts/sap/allProjects.test.mjs). SAP words in plain English: expenditure = spent, commitment = ordered.
const n = (v) => Number(v) || 0;
export const key = (c) => String(c || "").trim().toUpperCase();
export const full = (v) => Math.round(n(v)).toLocaleString("en");
/** part of whole in whole per cent, as text: one rounding for the whole page. It never makes something nothing, nor nearly all
 *  everything. Null when there is nothing to take a share of. */
export function pct(part, whole) {
  if (!(whole > 0) || part == null) return null;
  const p = (part / whole) * 100;
  return p > 0 && p < 1 ? "under 1%" : p > 99 && p < 100 ? "99%" : `${Math.round(p)}%`;
}
/** The year the portal's own Projects and dashboard are about, and whose earlier releases the PMO entered (prior_released). It
 *  changes when the PMO moves the portal on, not on the first of July. */
export const PORTAL_YEAR = "FY 2026-27";
const words = (s) => String(s || "").toLowerCase().split(/\s+/).filter(Boolean);

/** "26-27", "2026-27", "FY 26-27", "2026/2027", "2026", "FY26" → 2026, the calendar year it starts in. Two years count only when
 *  the second follows the first, so a date is never read as a year. Null when it cannot be read. */
export function startYear(s) {
  const t = String(s ?? "").trim(), y = (v) => (v.length === 4 ? +v : 2000 + +v), two = t.match(/^\D*(\d{4}|\d{2})\s*[-–/]\s*(\d{4}|\d{2})\D*$/), one = t.match(/^\D*(20\d{2})\D*$|^FY\D*(\d{2})\D*$/i);
  if (two) return (y(two[1]) + 1) % 100 === y(two[2]) % 100 ? y(two[1]) : null;
  return one ? y(one[1] || one[2]) : null;
}
export const yearLabel = (y) => (y ? `FY ${y}-${String((y + 1) % 100).padStart(2, "0")}` : "Year not known");
export const yearShort = (y) => (y ? `${String(y % 100).padStart(2, "0")}-${String((y + 1) % 100).padStart(2, "0")}` : "Not known");

/** What an SAP ID says: IT = Trust, RU = Riphah; then the 2-digit year it ends in and the 4-digit profit centre, as in
 *  IT.261107-04. Older IDs that are written another way give only what they carry. */
export function readId(id) {
  const s = key(id), m = s.match(/^(IT|RU)[.\s]*(\d{2})(\d{4})[-/]/);
  return { org: /^IT/.test(s) ? "Trust" : /^RU/.test(s) ? "Riphah" : null, year: m ? 1999 + +m[2] : null, centre: m ? m[3] : null };
}

/** Status wording is SAP's own and may change: only its tone is guessed, from plain words. */
export function statusTone(s) {
  const t = String(s || "").toLowerCase();
  if (!t) return "none";
  if (/over|exceed|critical|red|block|overdue/.test(t)) return "bad";
  if (/watch|warn|risk|amber|high|low|under|attention|partial/.test(t)) return "warn";
  if (/health|good|green|normal|on track|ok\b/.test(t)) return "good";
  if (/close|complete|finish|full|teco/.test(t)) return "done";
  return "none";
}

/** settings.inventory_profit_centres or the rows of rpc/sap_sites → Map(code → { name, site }). */
export function siteMap(src) {
  if (!src) return new Map();
  if (Array.isArray(src)) return new Map(src.map((r) => [String(r.code), { name: r.name || null, site: r.site || null }]));
  return new Map(Object.entries(src.profit_centres || {}).map(([c, v]) => [c, { name: v.name || null, site: v.site || null }]));
}

/** One row per SAP project, largest release first. */
export function shape({ sap = [], projects = [], past = [], carry = [], benefits = [], sites = null }) {
  const by = (list, f) => { const m = new Map(); for (const r of list) { const k = key(r[f]); if (k.length > 2) (m.get(k) || m.set(k, []).get(k)).push(r); } return m; };
  const P = by(projects, "code"), Q = by(past, "code"), C = by(carry, "code"), B = by(benefits, "project_code"), S = sites instanceof Map ? sites : siteMap(sites);
  return sap.filter((s) => !s.removed).map((s) => {
    const k = key(s.sap_id), read = readId(s.sap_id), project = P.get(k)?.[0] || null, old = Q.get(k)?.[0] || null, centre = read.centre ? S.get(read.centre) || null : null;
    const year = startYear(s.launch_year) ?? read.year, tone = statusTone(s.status), released = n(s.released), spent = n(s.expenditure), ordered = n(s.commitment), left = released - spent - ordered, over = left < -0.5;
    return {
      id: s.sap_id, description: s.description || "", name: project?.name || old?.name || s.description || s.sap_id, year, org: read.org, centre: read.centre, centreName: centre?.name || null,
      site: project?.campus || old?.campus || centre?.site || null, status: s.status || null, tone: tone === "bad" && !over ? "warn" : tone,   // red is for over-spent projects only
      budget: n(s.total_budget), released, spent, ordered, left, over, used: released > 0 ? (spent + ordered) / released : null,
      budgetYear: s.budget_year ?? null, availableShown: s.available_budget ?? null, plannedQty: s.planned_qty ?? null, actualQty: s.actual_qty ?? null, utilization: s.utilization_display ?? null,
      priorReleased: n(s.prior_released), firstSeen: s.first_seen || null, seenAt: s.seen_at || null,
      project, past: old, carry: C.get(k) || [], benefits: B.get(k) || [],
      place: project ? "current" : old && old.status !== "closed" ? "open" : old ? "closed" : "sap",
      find: [s.sap_id, s.description, project?.name, old?.name, yearLabel(year), yearShort(year), read.org, centre?.name, centre?.site, project?.campus, old?.campus, s.status].filter(Boolean).join(" ").toLowerCase(),
    };
  }).sort((a, b) => b.released - a.released || (a.id < b.id ? -1 : 1));
}

export const totals = (rows) => rows.reduce((t, r) => { t.count++; t.budget += r.budget; t.released += r.released; t.spent += r.spent; t.ordered += r.ordered; t.left += r.left; if (r.over) t.over++; return t; },
  { count: 0, budget: 0, released: 0, spent: 0, ordered: 0, left: 0, over: 0 });

/** Oldest year first (years with no project are not invented); projects whose year cannot be read come last, as year null. */
export function byYear(rows) {
  const m = new Map(); for (const r of rows) (m.get(r.year) || m.set(r.year, []).get(r.year)).push(r);
  return [...m.entries()].sort(([a], [b]) => (a ?? 9999) - (b ?? 9999)).map(([year, list]) => ({ year, label: yearLabel(year), short: yearShort(year), rows: list, biggest: list[0] || null, ...totals(list) }));
}

/** f = { year, org, site, status, place, over, q }: empty or null means all. year "none" and site "none" = not known. */
export function filterRows(rows, f = {}) {
  const w = words(f.q);
  return rows.filter((r) => (f.year == null || f.year === "" || (f.year === "none" ? r.year == null : r.year === +f.year)) && (!f.org || r.org === f.org) && (!f.site || (f.site === "none" ? !r.site : r.site === f.site))
    && (!f.status || r.status === f.status) && (!f.place || r.place === f.place || (f.place === "past" && (r.place === "open" || r.place === "closed"))) && (!f.over || r.over) && w.every((x) => r.find.includes(x)));
}
const TEXT = new Set(["name", "id", "site", "status", "org", "description", "budgetYear", "utilization", "plannedQty", "actualQty"]);
export function sortRows(rows, by = "released", dir = "desc") {
  const s = dir === "asc" ? 1 : -1, empty = (v) => v == null || v === "";
  return [...rows].sort((a, b) => { const x = a[by], y = b[by]; if (empty(x) !== empty(y)) return empty(x) ? 1 : -1;
    return (TEXT.has(by) ? s * String(x ?? "").localeCompare(String(y ?? ""), "en", { sensitivity: "base", numeric: true }) : s * (n(x) - n(y))) || b.released - a.released || (a.id < b.id ? -1 : 1); });
}
/** The choices a filter offers, with how many projects each has. */
export const choices = (rows, f) => { const m = new Map(); for (const r of rows) if (r[f] != null && r[f] !== "") m.set(r[f], (m.get(r[f]) || 0) + 1); return [...m.entries()].map(([value, count]) => ({ value, count })); };
