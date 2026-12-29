// What one row of a list says as a project of the portal, and what it changes on a project the portal has already. Sites and the other
// choices stay names here, so the preview can show them; saveImport.js turns the names into the portal's ids.
import { MONEY_FIELDS } from "./vocabulary.js";
import { matchChoice, PROJECT_TYPES, STRATEGIC_PRIORITIES } from "../../../src/projectDefaults.js";

/** [table of the choices, column of the project, field of the list] */
export const CHOICES = [["sectors", "sector_id", "sector_name"], ["regions", "region_id", "region_name"], ["segments", "segment_id", "segment_name"],
  ["cost_centers", "cost_center_id", "cost_center_name"], ["campuses", "campus_id", "campus"]];
const FLAGS = ["is_carry_forward", "scope_change", "pcr", "payments_pending"];
const AS_THEY_ARE = ["fiscal_year", "priority", "manual_schedule_flag", "manual_budget_flag", "notes", "budget_release_date", "start_date", "end_date", "actual_start_date",
  "actual_end_date", "pcd_received_date", ...CHOICES.map(([, , field]) => field)];

/** A new project before the list has its say. */
export const BLANK = { code: "-", name: "Untitled project", workflow_stage: "identified", pct_complete: null, own_state: null, own_status: null, duration_months: null, portfolio: "capex", project_type: null, strategic_priority: null,
  ...Object.fromEntries([...AS_THEY_ARE.filter((f) => !CHOICES.some(([, , field]) => field === f)), "campus", ...CHOICES.map(([, id]) => id)].map((f) => [f, null])),
  ...Object.fromEntries(FLAGS.map((f) => [f, false])), ...Object.fromEntries(MONEY_FIELDS.map((f) => [f, 0])),
  amount_released: null };   // not said is not nothing: a dash on the pages

// The portal knows two types. A visitor's own ones ("Refit", "New store") are kept as they wrote them; unbudgeted.js says how they count.
const typeOf = (text) => (/\bnon\b|\bun-?budgeted\b|\bnot (?:in )?budget/i.test(text) ? "Non Budgeted" : matchChoice(text, PROJECT_TYPES.map(([stored]) => stored)));

/** The fields of a row in the portal's terms; a field the list does not speak of is not there. months(start, end) → whole months. */
export function valuesOf(row, was, months) {
  const { f } = row, out = {}, put = (field, v) => { if (v !== undefined) out[field] = v; };
  if (f.code) out.code = f.code;                                                                  // an empty cell takes neither ID nor name away
  if (f.name && !row.noName) out.name = f.name;
  for (const field of AS_THEY_ARE) put(field, f[field]);
  for (const field of MONEY_FIELDS) put(field, f[field] === undefined ? undefined : f[field] || 0);
  for (const field of FLAGS) put(field, f[field] === undefined ? undefined : !!f[field]);
  put("project_type", f.project_type === undefined ? undefined : f.project_type ? typeOf(f.project_type) : null);
  put("strategic_priority", f.strategic_priority === undefined ? undefined : f.strategic_priority ? matchChoice(f.strategic_priority, STRATEGIC_PRIORITIES) : null);
  put("workflow_stage", f.workflow_stage === null ? "identified" : f.workflow_stage);
  // How much is done: null = the list does not say (never 0 made up). A project the portal knows keeps its old meaning of an empty cell.
  put("pct_complete", f.pct_complete === null && was ? 0 : f.pct_complete);
  put("own_state", f.own_state); put("own_status", f.own_status);
  const start = "start_date" in out ? out.start_date : was?.start_date, end = "end_date" in out ? out.end_date : was?.end_date, said = parseInt(f.duration_months, 10) || undefined;
  if (start && end ? "start_date" in out || "end_date" in out : said) out.duration_months = (start && end ? months(start, end) : null) ?? said ?? null;
  return out;
}

/** { field: [before, after] } for a known project. `was` carries its choices as names too; an amount within its rounding is the same. */
export function changesOf(values, was, tol, tolerance) {
  const out = {};
  for (const [field, v] of Object.entries(values)) {
    const old = was[field] ?? null;
    const same = typeof v === "number" ? Math.abs(v - (Number(old) || 0)) <= (MONEY_FIELDS.includes(field) ? tol[field] ?? tolerance() : 0) + 1e-9
      : typeof v === "boolean" ? v === !!old : (v || null) === (old || null);
    if (!same) out[field] = [old, v];
  }
  return out;
}
