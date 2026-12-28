// Portfolio demo: currency. The invented data is kept in one base currency (PKR). Every row the page reads is turned into the
// visitor's currency on its way out of the in-page database, and every row it saves is turned back on its way in, at the demo's
// round rates (demoWords.js). Three kinds of amounts:
//   numbers in their own columns (COLUMNS), numbers inside a JSON column (INSIDE), and amounts written in a text ("PKR 4,125,000",
//   "PKR 3.5M"), wherever the text stands: a comment, a check, a daily briefing, a line of the activity log.
// Counts, percentages, ratios and the cost of the AI readings (US dollars) are never touched.
import { CURRENCIES, compact } from "./demoWords.js";
import { noteTyped } from "./demoNames.js";

const PROJECT = ["su_requested_amount", "df_recommended_amount", "bac", "amount_released", "payments_made", "actual_cost"];
const PERFORMANCE = ["earned_value", "planned_value", "eac", "cost_variance", "schedule_variance"];
const DASH = ["carry_forward_amount", "payments_pending_amount", "su_requested_total", "df_recommended_total", "approved_total", "budget_reduction",
  "total_capex", "budget_consumed", "budget_remaining", "payments_made_total", "total_ev", "total_pv", "total_ac"];
const PAST = ["approved_amount", "released_amount"], BENEFIT = ["budget", "revenue"];
export const COLUMNS = {
  projects: PROJECT, project_metrics: [...PROJECT, ...PERFORMANCE], portfolio_dashboard: DASH, portfolio_metrics: DASH,
  investment_metrics: ["su_requested_total", "df_recommended_total", "approved_total", "released_total", "payments_made_total"],
  at_risk_projects: ["df_recommended_amount"], project_cashflows: ["amount"], cashflow_monthly: ["amount", "capex", "pmdc", "investment", "capex_total", "total"],
  carry_forward_projects: ["amount"], past_projects: PAST, past_project_summary: PAST, project_payments: ["gross", "tax", "net"],
  project_deliverables: ["unit_cost", "total", "prev_unit_cost", "prev_total", "revised_unit_cost", "revised_total"],
  inventory_items: ["net_price", "total", "open_value", "to_invoice_value"], epdd_pdds: ["grand_total", "estimated_total"],
  benefits_realized: ["value_pkr"], benefits_realized_full: ["value_pkr"], benefit_realization: BENEFIT, benefit_realization_list: BENEFIT,
  pmo_achievements: ["value_pkr"], project_pcrs: ["baseline_cost", "additional_cost", "revised_cost"], pmo_pr_documents: ["total_amount"],
  sap_projects: ["total_budget", "released", "commitment", "expenditure", "available_budget", "prior_released"],
};
const PDD = ["unit_cost", "total", "grand_total", "estimated_total"], LINES = ["unit_price", "unit_cost", "amount", "price", "total", "net", "gross", "tax", "value"];
const INSIDE = {
  epdd_pdds: { pdd: PDD, raw: PDD, approvals: ["recommendation_cost"] }, epdd_reviews: { checks: ["df"] },
  project_pcrs: { deliverables: PDD }, pmo_pr_documents: { reading: [...LINES, "total_amount"] },
  inventory_items: { raw: ["Net Price", "Total", "Net Order Value", "Still to be delivered (value)", "Still to be invoiced (val.)"] },
  sap_projects: { kept: ["sap"] },                                     // "Leave as is": the SAP figure it was left at
  ai_suggestions: { body: [...LINES, "min", "max", "usual", "budget", "released", "approved", "df"] },
  ai_test_runs: { expected: [...LINES, "df", "approved", "bac", "released", "payments", "paid", "budget", "su", "remaining", "unpaid", "gap", "sum",
    "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"] },
  // The monthly report's frozen figures.
  board_reports: { figures: ["df", "df_total", "bac", "approved_bac", "released", "released_total", "released_on_approved", "approved_not_released", "investment_df",
    "investment_released", "pmdc_df", "plan", "plan_cum", "released_cum", "plan_total", "plan_on_deleted", "released_undated", "amount", "change", "total", "approved",
    "backdated", "corrections"] },
};
const KEYS = Object.fromEntries(Object.entries(INSIDE).map(([t, cols]) => [t, Object.fromEntries(Object.entries(cols).map(([c, k]) => [c, new Set(k)]))]));
const NONE = new Set();
// Figures that are the difference of others: worked out again from the rounded ones, so that every line on the screen adds up.
const REST = {
  project_payments: { tax: ["gross", "net"] }, sap_projects: { available_budget: ["released", "commitment", "expenditure"] },
  project_metrics: { schedule_variance: ["earned_value", "planned_value"], cost_variance: ["earned_value", "amount_released"] },
};

// ── numbers ──
// Whole units on the page, cents only in small prices; with amounts kept in steps of 500 nothing is rounded at all.
const whole = (x) => { const r = Math.round(x); return Math.abs(x) >= 100 || Math.abs(x - r) < 1e-6 ? r : Math.round(x * 100) / 100; };
const isAmount = (v) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) && isFinite(Number(v));

// ── amounts written in a text ──
const NUM = String.raw`[-−]?\d[\d,]*(?:\.\d+)?`, UNIT = String.raw`(?:\s?(billion|million|thousand|bn|mn|[BMKk])\b)?`;
const finder = (codes) => new RegExp(String.raw`\b(?:${codes})\s?(${NUM})${UNIT}(?:(\s?(?:to|and|–|—|-)\s?)(${NUM})${UNIT})?`, "g");
const PKR = finder("PKR"), OWN = Object.fromEntries(Object.keys(CURRENCIES).map((c) => [c, finder(c)]));
const plain = (n) => parseFloat(n.replace(/,/g, "").replace("−", "-")), times = (u) => (!u ? 1 : /^b/i.test(u) ? 1e9 : /^m/i.test(u) ? 1e6 : 1e3);
// The same way of writing, in the other currency: digits stay digits, "3.5M" stays short, "3.5 million" keeps its word.
const write = (n, unit, k) => {
  const v = plain(n) * times(unit) * k;
  const word = /^(?:billion|million|thousand)$/.test(unit || "");
  if (!unit || (word && Math.abs(v) < 1e6)) { const w = whole(v); return w.toLocaleString("en", { minimumFractionDigits: w % 1 ? 2 : 0 }); }
  return word ? compact(v).replace(/[BM]$/, (u) => ({ B: " billion", M: " million" }[u])) : compact(v);
};
const inText = (s, find, k, to) => s.replace(find, (m, a, ua, gap, b, ub) => {
  if (b == null) return `${to} ${write(a, ua, k)}`;
  // "PKR 1.2M to 1.5M", "PKR 5,000 – 7,000": both are amounts. "PKR 5,000 and 3 chairs": only the first.
  const both = ub || (/,\d{3}/.test(b) && !/and/.test(gap));
  return both ? `${to} ${write(a, ua || (plain(a) < 1000 ? ub : ua), k)}${gap}${write(b, ub, k)}` : `${to} ${write(a, ua, k)}${gap}${b}${ub || ""}`;
});

// A text goes out once and may come back unchanged (a form saves every field it holds): then the stored text is put back as it was.
const sent = new Map();
const remember = (shown, stored) => { if (shown !== stored) { if (sent.size > 20000) sent.clear(); sent.set(shown, stored); } return shown; };
const textOut = (s, c) => (s.includes("PKR") ? remember(inText(s, PKR, 1 / c.rate, c.code), s) : s);
// Texts that name an amount without its currency: the arithmetic of a cost line, the largest item of a document that was read.
const BIG = String.raw`-?\d{1,3}(?:,\d{3})+`, LINE = [new RegExp(String.raw`(?<=\d × | = )${BIG}|(?<=, entered |add up to |total says |\(difference )${BIG}`, "g")], LARGEST = [new RegExp(String.raw`(?<=^[^:]+: )${BIG}$`)];
const BARE = { epdd_reviews: LINE, epdd_file_readings: LARGEST, document_readings: LARGEST };
const textBare = (s, c, find) => remember(textOut(find.reduce((t, re) => t.replace(re, (n) => write(n, "", 1 / c.rate)), s), c), s);
const textIn = (s, c, ours) => {
  if (sent.has(s)) return sent.get(s);
  if (ours) return s.includes("PKR") ? inText(s, PKR, c.rate, "PKR") : s;             // written by the portal itself: it always says PKR
  // Typed by the visitor: an amount in their own currency follows a later change of currency, if it comes back exactly as they wrote it.
  if (s.includes(c.code)) { const kept = inText(s, OWN[c.code], c.rate, "PKR"); if (inText(kept, PKR, 1 / c.rate, c.code) === s) return kept; }
  // … and rupees they really mean stay rupees (an invisible joiner keeps the word out of the swap).
  return s.includes("PKR") ? s.replace(/\bPKR(?=\s?[-−]?\d)/g, "P\u2060KR") : s;
};

// ── inside JSON: the same object comes back when nothing in it is an amount ──
const deep = (v, keys, num, text) => {
  if (typeof v === "string") return text(v);
  if (!v || typeof v !== "object") return v;
  let out = v;
  const put = (k, x) => { if (out === v) out = Array.isArray(v) ? [...v] : { ...v }; out[k] = x; };
  for (const k of Object.keys(v)) {
    const x = v[k], y = keys.has(k) && isAmount(x) ? num(x) : deep(x, keys, num, text);
    if (y !== x) put(k, y);
  }
  return out;
};

// ── published figures of the dashboard ──
const SHORT = new RegExp(`^\\s*(${NUM})\\s?([BMK])\\s*$`, "i");
const kpiOut = (s, c) => { const m = SHORT.exec(s); return m ? remember(compact(plain(m[1]) * times(m[2]) / c.rate, 2), s) : textOut(s, c); };
const kpiIn = (s, c) => {
  if (sent.has(s)) return sent.get(s);
  const m = SHORT.exec(s.replace(new RegExp(`^\\s*(?:${c.code}|PKR)\\s*`, "i"), ""));
  return m ? `${+(plain(m[1]) * times(m[2]) * c.rate / 1e6).toFixed(4)}M` : textIn(s, c);
};
function setting(key, v, c, out) {
  const num = (x) => (out ? whole(Number(x) / c.rate) : Math.round(Number(x) * c.rate * 100) / 100), text = (s) => (out ? textOut(s, c) : textIn(s, c));
  if (key === "dashboard_kpis" && v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, card]) => {
    if (!card || typeof card !== "object") return [k, card];
    const next = deep(card, new Set(["amount"]), num, text);
    return [k, typeof card.value === "string" && card.value ? { ...next, value: out ? kpiOut(card.value, c) : kpiIn(card.value, c) } : next];
  }));
  // Release targets are kept in millions; the editor and the bars work in the visitor's own unit (window.__dmUnit).
  if (key === "dashboard_breakdowns") {
    const by = 1e6 / c.rate / (c.code === "PKR" ? 1e6 : 1e3);
    return deep(v, new Set(["bac", "df", "released"]), (x) => Math.round(Number(x) * (out ? by : 1 / by) * 1e4) / 1e4, text);
  }
  return deep(v, NONE, num, text);
}

// ── SAP's own summary tables: columns by name, figures written as text ──
const SAP_AMOUNT = /BUDGET|RELEASED|COMMITMENT|EXPENDITURE|AVAILABLE/i;
const breakdown = (row, k) => {
  const at = (row.columns || []).map((n, i) => (SAP_AMOUNT.test(n) && !/%/.test(n) ? i : -1)).filter((i) => i >= 0), set = new Set(at);
  return (row.rows || []).map((r) => (Array.isArray(r) ? r.map((x, i) => (set.has(i) && isAmount(String(x).replace(/,/g, "")) ? String(whole(Number(String(x).replace(/,/g, "")) * k)) : x)) : r));
};

/** A row as the page sees it (f = 1 / rate) or as it is stored (f = rate). Always a new row when something changes. */
export function convertRow(table, row, f) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return row;
  const out = f < 1;
  if (!out) noteTyped(table, row);
  if (f === 1) return row;
  const rate = Math.round(out ? 1 / f : f), code = Object.keys(CURRENCIES).find((c) => CURRENCIES[c].rate === rate) || "USD", c = { rate, code };
  const num = (x) => (out ? whole(Number(x) / rate) : Math.round(Number(x) * rate * 100) / 100);
  const ours = table === "activity_log" || table === "notifications_log";
  const text = (s) => (out ? (BARE[table] ? textBare(s, c, BARE[table]) : textOut(s, c)) : textIn(s, c, ours));
  let next = row;
  const set = (k, v) => { if (v === row[k]) return; if (next === row) next = { ...row }; next[k] = v; };
  const cols = COLUMNS[table] || [], inside = KEYS[table] || {};
  for (const k of Object.keys(row)) {
    const v = row[k];
    if (v == null || typeof v === "boolean") continue;
    if (cols.includes(k)) { if (isAmount(v)) set(k, num(v)); continue; }
    if (table === "settings" && k === "value") { set(k, setting(row.key, v, c, out)); continue; }
    if (table === "activity_log" && k === "details") { set(k, logged(row, v, f)); continue; }
    if (table === "sap_breakdowns" && k === "rows") { set(k, breakdown(row, out ? 1 / rate : rate)); continue; }
    if (typeof v === "string" || typeof v === "object") set(k, deep(v, inside[k] || NONE, num, text));
  }
  if (out) for (const [k, [from, ...less]] of Object.entries(REST[table] || {})) {
    const left = (r) => less.reduce((v, x) => v - Number(r[x]), Number(r[from]));
    if (isAmount(row[k]) && isAmount(row[from]) && less.every((x) => isAmount(row[x])) && Math.abs(left(row) - Number(row[k])) < 1) set(k, left(next));
  }
  // What SAP changed: every figure in it is an amount, except quantities.
  if (table === "sap_changes" && !/qty|year|status/.test(row.field || "")) for (const k of ["old", "new"]) if (isAmount(row[k])) set(k, num(row[k]));
  if (table === "activity_log" && row.entity_type === "project_cashflows" && typeof next.summary === "string")
    set("summary", next.summary.replace(/, (-?[\d,]+) \((capex|pmdc|investment)/, (m, n, b) => `, ${num(plain(n)).toLocaleString("en")} (${b}`));
  return next;
}
// A line of the activity log holds the whole row, or what changed in it (old and new): converted like the row itself.
function logged(row, d, f) {
  const t = row.entity_type;
  if (!d || typeof d !== "object" || !t || t === "activity_log") return d;
  const one = (r) => (r && typeof r === "object" ? convertRow(t, t === "settings" ? { key: d.label ?? r.key, ...r } : r, f) : r);
  if (d.old || d.new) return { ...d, old: one(d.old), new: one(d.new) };
  return one(d);
}
/** The converter for the visitor's currency, as the in-page database uses it. In the base currency rows pass as they are; what the
 *  visitor types is remembered either way (demoNames.js), so that the swap of words leaves it alone. */
export function moneyFor(brand) {
  const rate = (CURRENCIES[brand?.currency] || CURRENCIES.USD).rate;
  return { out: rate === 1 ? (table, row) => row : (table, row) => convertRow(table, row, 1 / rate), in: (table, row) => convertRow(table, row, rate) };
}
/** The amounts in a text (for tests and other parts of the demo). */
export const convText = (s, f) => { if (typeof s !== "string" || f === 1) return s; const rate = Math.round(f < 1 ? 1 / f : f), code = Object.keys(CURRENCIES).find((c) => CURRENCIES[c].rate === rate) || "USD"; return f < 1 ? textOut(s, { rate, code }) : textIn(s, { rate, code }); };
export const MONEY = COLUMNS;
