// What the portal already knows about a project's fields (PMO, 22 Dec 2026: "give dropdown to select them,
// reducing manual effort"). Pure helpers: the fixed choices, each cost centre's usual values, the SAP project ID.

export const PROJECT_TYPES = [["Budgeted", "Budgeted"], ["Non Budgeted", "Non-Budgeted"]];   // [stored, shown]
export const STRATEGIC_PRIORITIES = ["Managerial Services Excellence", "Teaching, Learning & Excellence", "Healthcare", "Financial Sustainability", "Investments"];
export const CURRENT_FY = "FY 26-27";

const key = (v) => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
/** A stored value in the choice's own spelling ("Non-Budgeted " → "Non Budgeted"); unknown values are kept as they are. */
export const matchChoice = (v, choices) => choices.find((c) => key(c) === key(v)) || String(v ?? "").trim();
/** Fiscal years to offer: those in use, this one and the next. */
export const fiscalYears = (projects = []) => [...new Set([CURRENT_FY, "FY 27-28", ...projects.map((p) => p.fiscal_year).filter(Boolean)])].sort();

/** "DBS I-14 Campus (Code:2107000)" → { label:"DBS I-14 Campus", code:"2107000" } */
export function costCentre(name) {
  const m = String(name || "").match(/^(.*?)\s*\(Code:\s*(\d{7})\)\s*$/i);
  return m ? { label: m[1].trim(), code: m[2] } : { label: String(name || "").trim(), code: null };
}

export const USUAL_FIELDS = [["region_id", "Region"], ["segment_id", "Organization"], ["campus_id", "Campus / Site"], ["sector_id", "Segment"], ["strategic_priority", "Strategic Priority"]];

/** Cost centre id → { n, values } where a value is given only when more than half of its projects agree on it. */
export function usualValues(projects = []) {
  const by = {};
  for (const p of projects) if (p.cost_center_id) (by[p.cost_center_id] ||= []).push(p);
  const out = {};
  for (const id in by) {
    const rows = by[id], values = {};
    for (const [f] of USUAL_FIELDS) {
      const c = {};
      rows.forEach((r) => { const v = f === "strategic_priority" ? (r[f] ? matchChoice(r[f], STRATEGIC_PRIORITIES) : null) : r[f]; if (v) c[v] = (c[v] || 0) + 1; });
      const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] > rows.length / 2) values[f] = best[0];
    }
    out[id] = { n: rows.length, values };
  }
  return out;
}

/** SAP project ID start: IT (Trust, 1…) or RU (Riphah, 2…) . year . profit centre - ; "" when it can't be told. */
export function codeStart(ccName, fiscalYear) {
  const c = costCentre(ccName).code, yy = String(fiscalYear || CURRENT_FY).match(/(\d{2})\s*$/)?.[1];
  if (!c || !yy || !/^[12]/.test(c)) return "";
  return `${c[0] === "1" ? "IT" : "RU"}.${yy}${c.slice(0, 4)}-`;
}
export const isCodeStart = (code) => /^(IT|RU)\.\d{6}-$/.test(String(code || "").trim());
/** A project ID for comparing: "it. 271197-05 " reads as IT.271197-05; "-" means no ID yet. */
export const cleanCode = (code) => { const c = String(code || "").replace(/\s+/g, "").toUpperCase(); return c === "-" ? "" : c; };
/** Numbers already used with this start, e.g. ["01","02"]. */
export const usedNumbers = (start, projects = []) => !start ? [] : [...new Set(projects.map((p) => cleanCode(p.code)).filter((c) => c.startsWith(start)).map((c) => c.slice(start.length)))].sort();

/** Only what the PMO changed, so saving never writes an old value over someone else's newer one. */
export function changedOnly(payload, row) {
  const out = {};
  for (const [k, v] of Object.entries(payload)) {
    const was = row?.[k];
    const same = typeof v === "number" ? Number(was || 0) === v : typeof v === "boolean" ? !!was === v : (was ?? "") === (v ?? "");
    if (!same || !row || !(k in row)) out[k] = v;
  }
  return out;
}

const num = (v) => { const n = parseFloat(String(v ?? "").replace(/,/g, "")); return isFinite(n) ? n : 0; };
export const toNumber = num;

const UNITS = { k: 1e3, thousand: 1e3, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, m: 1e6, mn: 1e6, million: 1e6, crore: 1e7, crores: 1e7, cr: 1e7, b: 1e9, bn: 1e9, billion: 1e9 };
/** What was typed or pasted into a money box as plain number text ("Rs. 1,500,000/-", "52.4M", "1.5 million");
 *  null when it can't be read as one amount (a minus sign, other words, two dots), so the box keeps its value. */
export function readMoney(text) {
  const s = String(text ?? "").replace(/(pkr|rs|₨)\.?/gi, "").replace(/\/-?\s*$/, "").replace(/[,\s]/g, "");
  const m = s.match(/^(\d*\.?\d*)([a-z]*)\.?$/i);
  if (!m) return null;
  if (!m[2]) return s;
  const unit = UNITS[m[2].toLowerCase()], v = unit * parseFloat(m[1]);
  return v > 0 && v <= 1e11 ? String(Math.round(v * 100) / 100) : null;
}

/** What the stage calls for, as one-press suggestions: [{ text, set:{field:value} }] and gentle reminders. */
export function stageHelp(f, today) {
  const s = f.workflow_stage, tips = [], ask = [];
  const df = num(f.df_recommended_amount), bac = num(f.bac), rel = num(f.amount_released);
  if ((s === "approved" || s === "closed") && !bac && df) tips.push({ text: `Set BAC to the DF figure (${df.toLocaleString("en-US")})`, set: { bac: df } });
  if (rel > 0 && !f.budget_release_date) ask.push("Budget Released Date");
  if (s === "closed") {
    if (num(f.pct_complete) < 100) tips.push({ text: "Set % Complete to 100", set: { pct_complete: 100 } });
    if (!f.actual_end_date) { ask.push("Actual End Date"); tips.push({ text: "Actual end today", set: { actual_end_date: today } }); }
    if (!f.pcd_received_date) { ask.push("PCD Receiving Date"); tips.push({ text: "PCD received today", set: { pcd_received_date: today } }); }
  }
  return { tips, ask };
}
