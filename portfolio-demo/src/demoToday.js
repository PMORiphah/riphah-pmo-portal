// Portfolio demo: the database side of what the portal gained in November and December 2026: tables, views, keys, helper
// functions, what the database's own triggers do, and the wording of the Activity Log. Used by demoBackend.js; who may read and
// write is in demoPolicy.js.
export const TODAY_TABLES = ["pmo_tasks", "pmo_achievements", "pmo_pr_documents", "benefit_realization", "inventory_items", "inventory_readings",
  "ai_usage", "ai_daily", "ai_suggestions", "ai_test_runs", "document_readings", "media_readings", "project_briefs", "epdd_file_readings",
  "sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns", "google_allowlist", "super_admins", "sim_shares", "sim_share_recipients"];
export const TODAY_VIEWS = ["benefit_realization_list"];
export const TODAY_KEYS = { google_allowlist: ["email"], super_admins: ["user_id"], sap_projects: ["sap_id"], sap_breakdowns: ["view", "n"], ai_daily: ["day", "scope"] };

const LISTS = { pmo_todo: "PMO To-Do", pending_pr: "Pending PRs" };
const ORDER = ["head_pmo", "manager_pmo", "exec_pmo", "po1", "po2", "mto1"];

/** What the database's own triggers do to a row before it is saved (the row is changed in place). */
export function todayBefore(t, row, old, me, tables, nowIso) {
  if (t === "pmo_tasks") {
    if (!old) { row.removed ??= false; row.done ??= false; row.priority ??= "normal"; row.created_by = me.id; }
    if (row.done && !old?.done) { row.done_at = nowIso(); row.done_by = me.id; }
    if (!row.done) { row.done_at = null; row.done_by = null; row.pr_made_by = null; }
  }
  if (t === "pmo_achievements") {
    if (!old) { row.removed ??= false; row.created_by = me.id; }
    row.credits = ORDER.filter((k) => (row.credits || []).includes(k)); row.credit = row.credits[0] || "team";
  }
  if (t === "pmo_pr_documents") {
    if (!old) { row.removed ??= false; row.confirmed ??= false; row.uploaded_by = me.id; row.uploaded_at ??= nowIso(); }
    if (row.confirmed && !old?.confirmed) { row.confirmed_at = nowIso(); row.confirmed_by = me.id; }
    if (!row.confirmed) { row.confirmed_at = null; row.confirmed_by = null; }
  }
  if (t === "benefit_realization") { row.updated_by = me.id; if (!old) { row.removed ??= false; row.created_by = me.id; } if (row.category !== "revenue") { row.revenue = null; row.revenue_as_of = null; } }
  if (t === "project_deliverables" && old) {
    const cols = ["revised_title", "revised_qty", "revised_unit", "revised_unit_cost", "revised_total", "revised_reason"];
    if (cols.some((k) => JSON.stringify(row[k] ?? null) !== JSON.stringify(old[k] ?? null))) {
      const on = !!row.revised_title, u = (tables.user_profiles || []).find((x) => x.id === me.id);
      Object.assign(row, { revised_at: on ? nowIso() : null, revised_by: on ? me.id : null, revised_by_name: on ? (u?.full_name || u?.username || null) : null });
    }
  }
  if (t === "google_allowlist" && row.email) row.email = String(row.email).trim().toLowerCase();
}

/** The Activity Log line of a change, worded like the database's trigger; null = the general wording. */
export function todaySummary(t, op, row, old, { changed, verb, projName }) {
  const r = row || old, gone = row?.removed && !old?.removed;
  if (t === "pmo_tasks") return `Task ${op === "INSERT" ? "added" : gone ? "deleted" : row.done && !old.done ? "completed" : !row.done && old.done ? "reopened" : "edited"} (${LISTS[r.list] || r.list}): ${r.title}`;
  if (t === "pmo_achievements") return `Achievement ${op === "INSERT" ? "added" : gone ? "deleted" : "edited"}: ${r.title} (achieved ${r.achieved_on})`;
  if (t === "benefit_realization") return `Benefits Realization: ${op === "INSERT" ? "added" : gone ? "removed" : (changed || []).filter((k) => k !== "updated_by").join(", ") + " updated on"} ${r.project_name}`;
  if (t === "pmo_pr_documents") return `PR document ${op === "INSERT" ? "added" : gone ? "removed" : row.confirmed && !old.confirmed ? "confirmed" : "read"} on ${projName(r.project_id)}: ${r.kind === "cs" ? "CS" : "PR released email"} ${r.file_name || ""}`;
  if (t === "google_allowlist") return `Sign-in list: ${r.full_name || r.email} ${verb}`;
  if (t === "ai_suggestions") return `AI suggestion ${row?.status || verb}: ${r.title}`;
  if (t === "project_pcrs") return `PCR ${op === "INSERT" ? "read" : row.confirmed && !old.confirmed ? "confirmed" : "updated"} on ${projName(r.project_id)}: ${r.change_name || r.file_name || ""}`;
  return null;
}

/** The helper functions the pages call, answered for the person the demo runs as. */
export function todayRpc({ me, tables, written, logRow, nowIso, uuid }) {
  const setting = (k) => (tables.settings || []).find((s) => s.key === k)?.value || null, inList = (k) => (setting(k)?.user_ids || []).includes(me.id);
  const pmo = me.role === "pmo", seesSap = () => pmo || (me.role === "guest" && setting("sap_all_years")?.guests === true);
  const pcrRows = (id) => (tables.project_deliverables || []).filter((d) => d.pcr_id === id);
  return {
    is_super_admin: () => pmo, is_head_pmo: () => inList("head_pmo"), is_review_viewer: () => inList("review_viewers"),
    google_access: () => ({ listed: true, active: true, super_admin: pmo }),
    can_view_sap: () => seesSap(),
    sap_sites: () => (seesSap() ? Object.entries(setting("inventory_profit_centres")?.profit_centres || {}).map(([code, v]) => ({ code, name: v.name, site: v.site || null })) : []),
    add_pcr_deliverables: ({ p_pcr }) => {
      const r = (tables.project_pcrs || []).find((x) => x.id === p_pcr); if (!pmo || !r?.confirmed) return 0;
      const have = pcrRows(p_pcr); if (have.length) { have.forEach((d) => { d.superseded = false; }); written("project_deliverables"); return have.length; }
      const own = tables.project_deliverables.filter((d) => d.project_id === r.project_id), line = Math.max(0, ...own.filter((d) => d.source === "pcr").map((d) => d.line_no || 0)), sort = Math.max(0, ...own.map((d) => d.sort_order || 0));
      const rows = (r.deliverables || []).filter((x) => String(x.item || "").trim()).map((x, i) => ({ id: uuid(), project_id: r.project_id, source: "pcr", pdd_id: null, pcr_id: r.id, line_no: line + i + 1, title: String(x.item).trim(), qty: x.qty ?? null, unit: x.unit || null, unit_cost: x.unit_cost ?? null, total: x.total ?? null,
        currency: r.currency || "PKR", confirmed: true, superseded: false, prev_unit_cost: null, prev_total: null, price_changed_at: null, status: "not_started", status_date: null, note: null, sort_order: sort + i + 1, created_at: nowIso(), updated_at: nowIso() }));
      tables.project_deliverables.push(...rows); rows.forEach((x) => logRow("project_deliverables", "INSERT", x, null)); written("project_deliverables"); return rows.length;
    },
    remove_pcr_deliverables: ({ p_pcr }) => { if (!pmo) return 0; const rows = pcrRows(p_pcr).filter((d) => !d.superseded); rows.forEach((d) => { d.superseded = true; }); written("project_deliverables"); return rows.length; },
  };
}
