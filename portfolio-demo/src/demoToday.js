// Portfolio demo: what the backend and the saving in this browser both need to know about the portal's tables, and the
// database's helper functions of November and December 2026. What the database does by itself is in demoTriggers.js, the words of
// the Activity Log in demoLog.js, who may read and change what in demoPolicy.js.
export const TODAY_TABLES = ["pmo_tasks", "pmo_achievements", "pmo_pr_documents", "benefit_realization", "inventory_items", "inventory_readings",
  "ai_usage", "ai_daily", "ai_suggestions", "ai_test_runs", "document_readings", "media_readings", "project_briefs", "epdd_file_readings",
  "sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns", "google_allowlist", "super_admins", "sim_shares", "sim_share_recipients"];
/** Worked out from the tables after every change (data/views.mjs), never changed or saved themselves. */
export const VIEWS = new Set(["portfolio_metrics", "portfolio_dashboard", "project_metrics", "investment_metrics", "cashflow_monthly", "at_risk_projects",
  "pdd_pending_projects", "project_task_rollup", "project_risks_scored", "lessons_learned_full", "benefits_realized_full", "past_project_summary",
  "past_project_task_rollup", "session_summary", "tour_progress", "project_update_status", "benefit_realization_list"]);
/** Primary keys that are not "id". */
export const KEYS = { settings: ["key"], comment_reads: ["user_id", "comment_id"], past_chat_reads: ["user_id", "thread"], board_report_recipients: ["report_id", "user_id"],
  push_subscriptions: ["endpoint"], google_allowlist: ["email"], super_admins: ["user_id"], sap_projects: ["sap_id"], sap_breakdowns: ["view", "n"], ai_daily: ["day", "scope"] };
/** Bookkeeping tables: kept in memory, never logged, never saved (they would only grow). */
export const NOT_SAVED = new Set(["user_sessions", "session_events", "tour_events", "push_subscriptions", "user_webauthn_credentials"]);
/** The in-page address files are uploaded to; nothing is sent there (demoBackend.js keeps the file in this browser). */
export const FILE_HOST = "files.demo.invalid";

/** The helper functions the pages call, answered for the person the demo runs as (db: see demoTriggers.js). */
export function helperFunctions(db) {
  const { me, tables, fail } = db, all = (t) => tables[t] || [];
  const setting = (k) => all("settings").find((s) => s.key === k)?.value || null, inList = (k) => (setting(k)?.user_ids || []).includes(me.id);
  const pmo = me.role === "pmo", superAdmin = () => all("super_admins").some((s) => s.user_id === me.id);
  const seesSap = () => pmo || inList("head_pmo") || (me.role === "guest" && setting("sap_all_years")?.guests === true);
  const pcr = (id) => {
    if (!pmo) fail("Only the PMO can add PCR deliverables", "P0001");
    return all("project_pcrs").find((x) => x.id === id) || fail("PCR reading not found", "P0001");
  };
  const linesOf = (id) => all("project_deliverables").filter((d) => d.pcr_id === id);
  return {
    is_super_admin: superAdmin, is_head_pmo: () => inList("head_pmo"), is_review_viewer: () => inList("review_viewers"),
    google_access: () => ({ listed: true, active: true, super_admin: superAdmin() }),
    can_view_sap: seesSap,
    sap_sites: () => (seesSap() ? Object.entries(setting("inventory_profit_centres")?.profit_centres || {}).map(([code, v]) => ({ code, name: v.name, site: v.site || null })) : []),
    // A confirmed change request's items on the Deliverables tab, after the lines that are there; taken off and added again, they
    // are the same lines with their ticks and notes.
    add_pcr_deliverables: ({ p_pcr }) => {
      const r = pcr(p_pcr);
      if (!r.confirmed) fail("Confirm the PCR reading first", "P0001");
      const have = linesOf(p_pcr);
      if (have.length) { for (const d of have) if (d.superseded) db.update("project_deliverables", d, { superseded: false }); return have.length; }
      const own = all("project_deliverables").filter((d) => d.project_id === r.project_id);
      const line = Math.max(0, ...own.filter((d) => d.source === "pcr").map((d) => d.line_no || 0)), sort = Math.max(0, ...own.map((d) => d.sort_order || 0));
      const items = (r.deliverables || []).filter((x) => String(x.item || "").trim());
      items.forEach((x, i) => db.insert("project_deliverables", { project_id: r.project_id, source: "pcr", pcr_id: r.id, line_no: line + i + 1, sort_order: sort + i + 1, title: String(x.item).trim(),
        qty: x.qty ?? null, unit: x.unit || null, unit_cost: x.unit_cost ?? null, total: x.total ?? null, currency: r.currency || "PKR" }));
      return items.length;
    },
    remove_pcr_deliverables: ({ p_pcr }) => {
      pcr(p_pcr);
      const rows = linesOf(p_pcr).filter((d) => !d.superseded);
      for (const d of rows) db.update("project_deliverables", d, { superseded: true });
      return rows.length;
    },
  };
}
