// Portfolio demo: who may read and change what, for the three roles the visitor can pick.
// Mirrors the portal's real access rules (row-level security) in plain JavaScript:
//   PMO admin            everything, except what only a server function writes (AI readings, SAP figures, sent notices);
//   project manager      only the projects assigned to them (and their own past projects): reads the project, its updates, WBS,
//                        documents, deliverables, payments; writes WBS tasks, posts and answers updates, ticks deliverables
//                        (status / date / note only); never the cash flows, risk register, PMO-only pages or other projects;
//   senior management    reads the whole portfolio; posts updates; changes nothing else. The people named in the PMO's settings
//                        see more: past projects (past_viewers), every page (head_pmo), PMO Review (review_viewers).
// A manager named in campus_viewers also sees every project of a site without managing it.
// The pages hide what a role can't use; these rules are what actually decides, as in the real database.
import { dashboard, investmentMetrics } from "../data/views.mjs";

const PMO_ONLY = new Set(["activity_log", "notifications_log", "epdd_pdds", "epdd_files", "epdd_reviews", "epdd_sync_runs", "epdd_file_readings",
  "project_todos", "inventory_items", "inventory_readings", "snapshots", "pmo_tasks", "pmo_achievements", "pmo_pr_documents", "benefit_realization",
  "ai_usage", "ai_suggestions", "ai_test_runs", "google_allowlist", "super_admins", "session_summary", "tour_progress", "user_sessions", "session_events"]);
const PMO_SETTINGS = new Set(["past_viewers", "welcome_email", "simulation_share", "inventory_profit_centres", "inventory_asset_classes", "head_pmo", "review_viewers",
  "campus_viewers", "request_cc", "sap_all_years", "goals_reminders"]);
const REVIEW = new Set(["epdd_pdds", "epdd_files", "epdd_reviews", "epdd_sync_runs", "epdd_file_readings"]);
// Tables whose rows belong to one project (project_id): readable by whoever may see the project.
const BY_PROJECT = new Set(["project_assignments", "project_raci", "project_tasks", "project_attachments", "project_deliverables", "comments",
  "project_payments", "project_task_rollup", "project_update_status", "document_readings", "media_readings"]);
// All Projects (SAP): the PMO, and senior management while the PMO's setting says so; never a project manager.
const SAP = new Set(["sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns"]);
// Never shown to a project manager (the real rules return no rows to them).
const NOT_FOR_PM = new Set(["project_cashflows", "cashflow_monthly", "project_risks", "project_risks_scored", "carry_forward_projects",
  "lessons_learned", "benefits_realized", "lessons_learned_full", "benefits_realized_full", "at_risk_projects", "pdd_pending_projects"]);
// Written by a server function or the database itself, never by a page …
const SERVER_ONLY = new Set(["notifications_log", "epdd_files", "epdd_reviews", "epdd_sync_runs", "sap_syncs", "sap_changes", "sap_breakdowns", "ai_usage", "ai_daily", "ai_test_runs", "inventory_readings", "super_admins"]);
// … and the ones where the PMO may only change these columns.
const PMO_COLS = { epdd_pdds: ["seen_at", "seen_by", "linked_project_id", "link_source"], sap_projects: ["prior_released", "kept"] };
const UPDATE_ONLY = new Set(["epdd_pdds", "sap_projects", "document_readings", "media_readings", "project_briefs", "epdd_file_readings"]);

const isPmo = (me) => me.role === "pmo";
const setting = (key, t) => (t.settings || []).find((x) => x.key === key)?.value;
const listed = (key, me, t) => (setting(key, t)?.user_ids || []).includes(me.id);
const assigned = (me, t) => new Set((t.project_assignments || []).filter((a) => a.user_id === me.id).map((a) => a.project_id));
/** The projects a manager sees: the assigned ones, and those of a site they are named for in campus_viewers. */
const visible = (me, t) => {
  const ids = assigned(me, t), sites = setting("campus_viewers", t)?.viewers?.[me.id];
  if (sites?.length) for (const p of t.projects || []) if (sites.includes(p.campus)) ids.add(p.id);
  return ids;
};
const isPastManager = (id, me, t) => (t.past_projects || []).some((p) => p.id === id && p.pm_user_id === me.id);

export const isPastViewer = (me, t) => listed("past_viewers", me, t);
export const canViewProject = (pid, me, t) => me.role !== "project_manager" || visible(me, t).has(pid);
export const canViewPast = (id, me, t) => isPmo(me) || isPastViewer(me, t) || isPastManager(id, me, t);

export function read(table, rows, t, me) {
  if (table === "sap_breakdowns") rows = rows.filter((r) => r.current !== false);
  if (table === "ai_daily") return rows.filter((r) => r.scope === (isPmo(me) ? "pmo" : me.role === "guest" ? "guest" : `u:${me.id}`));
  if (isPmo(me)) return rows;
  if (listed("head_pmo", me, t)) return table === "settings" ? rows.filter((r) => r.key !== "welcome_email") : rows;
  if (REVIEW.has(table) && listed("review_viewers", me, t)) return rows;
  if (PMO_ONLY.has(table)) return [];
  const guest = me.role === "guest";
  if (SAP.has(table)) return guest && setting("sap_all_years", t)?.guests === true ? rows : [];
  switch (table) {
    case "benefit_realization_list": return guest ? rows.filter((r) => !r.removed && r.status === "eligible") : [];
    case "project_briefs": return guest ? rows.filter((r) => r.project_id || canViewPast(r.past_project_id, me, t)) : [];
    case "project_pcrs": return rows.filter((r) => r.confirmed && canViewProject(r.project_id, me, t));
    case "settings": return rows.filter((r) => !PMO_SETTINGS.has(r.key));
    case "past_projects": case "past_project_summary": return rows.filter((r) => canViewPast(r.id, me, t));
    case "past_project_updates": case "past_project_tasks": case "past_project_task_rollup": return rows.filter((r) => canViewPast(r.past_project_id, me, t));
    case "past_pm_messages": return rows.filter((r) => r.pm_user_id === me.id || isPastViewer(me, t));
    case "board_reports": {
      const mine = new Set((t.board_report_recipients || []).filter((x) => x.user_id === me.id && !x.removed).map((x) => x.report_id));
      return rows.filter((r) => r.status === "published" && mine.has(r.id));
    }
    case "board_report_recipients": return rows.filter((r) => r.user_id === me.id);
    default:
  }
  if (guest) return rows;
  // project manager
  if (NOT_FOR_PM.has(table)) return [];
  const mine = visible(me, t);
  if (table === "projects" || table === "project_metrics") return rows.filter((r) => mine.has(r.id));
  if (BY_PROJECT.has(table)) return rows.filter((r) => mine.has(r.project_id));
  // Views worked out "as the caller": only the manager's own projects count.
  const own = () => (t.projects || []).filter((p) => mine.has(p.id));
  if (table === "portfolio_dashboard" || table === "portfolio_metrics") return [dashboard(own(), today())];
  if (table === "investment_metrics") return [investmentMetrics(own())];
  return rows;
}
let TODAY = null;
/** The date the views are worked out for (the backend's clock). */
export const setToday = (d) => { TODAY = d; };
const today = () => TODAY || new Date().toISOString().slice(0, 10);

const changedCols = (row, old) => Object.keys(row).filter((k) => JSON.stringify(row[k] ?? null) !== JSON.stringify(old?.[k] ?? null));
const only = (row, old, cols) => changedCols(row, old).every((k) => cols.includes(k));

/** true when the person may make this change (op INSERT / UPDATE / DELETE; row = new values, old = before). */
export function write(table, op, row, old, me, t) {
  const r = row || old, own = (x, col = "author_id") => !!x && x[col] === me.id;
  // Everybody, the PMO included: a post carries its author's own name and role, and an answer comes from the project's manager.
  if (table === "comments" && op === "INSERT") {
    if (!own(row) || row.author_role !== me.role || !canViewProject(row.project_id, me, t)) return false;
    return row.kind === "update" ? assigned(me, t).has(row.project_id) : row.kind === "update_request" ? isPmo(me) || isPastViewer(me, t) : true;
  }
  if (table === "past_project_updates" && op === "INSERT") {
    if (!own(row) || row.author_role !== me.role || !canViewPast(row.past_project_id, me, t)) return false;
    return row.kind === "status" ? isPastManager(row.past_project_id, me, t) : row.kind === "status_request" ? isPmo(me) || isPastViewer(me, t) : true;
  }
  if (table === "past_pm_messages" && op === "INSERT") {
    const project = row.past_project_id && (t.past_projects || []).find((p) => p.id === row.past_project_id);
    return own(row) && row.author_role === me.role && (isPmo(me) || isPastViewer(me, t) || row.pm_user_id === me.id) && (!row.past_project_id || project?.pm_user_id === row.pm_user_id);
  }
  if (table === "comment_reads" || table === "past_chat_reads") return r.user_id === me.id;
  if (["user_sessions", "session_events", "tour_events", "push_subscriptions", "user_webauthn_credentials"].includes(table)) return true;
  if (table === "activity_log") return op === "INSERT" && (row.actor_id == null || row.actor_id === me.id);
  if (SERVER_ONLY.has(table)) return false;
  if (UPDATE_ONLY.has(table) && op !== "UPDATE") return false;
  if (table === "epdd_pdds" && !isPmo(me)) return listed("review_viewers", me, t) && only(row, old, PMO_COLS.epdd_pdds);
  if (PMO_COLS[table] && !only(row, old, PMO_COLS[table])) return false;
  if (table === "board_reports" && op === "DELETE") return false;
  if (isPmo(me)) return true;

  if (["pmo_tasks", "pmo_pr_documents", "pmo_achievements"].includes(table)) return listed("head_pmo", me, t);
  // A person's own account: only the tour's bookkeeping.
  if (table === "user_profiles") return op === "UPDATE" && old.id === me.id && changedCols(row, old).every((k) => k.startsWith("tutorial_"));
  if (table === "board_report_recipients") return op === "UPDATE" && old.user_id === me.id && only(row, old, ["seen_at"]);
  if (table === "comments") {
    if (!canViewProject(r.project_id, me, t)) return false;
    if (op === "UPDATE" && !own(old)) return only(row, old, ["is_read_by_pmo"]);
    return own(old) && (!row || own(row));
  }
  if (me.role !== "project_manager") return false;
  const mine = assigned(me, t);
  if (table === "project_tasks") return mine.has(r.project_id) && (!row || mine.has(row.project_id));
  if (table === "past_project_tasks") return isPastManager(r.past_project_id, me, t);
  if (table === "project_deliverables") return op === "UPDATE" && mine.has(old.project_id) && only(row, old, ["status", "status_date", "note"]);
  return false;
}

/** May this person open or upload a stored file (bucket, path)? */
export function canOpenFile(bucket, path, me, t) {
  if (isPmo(me) || listed("head_pmo", me, t)) return true;
  if (bucket !== "project-attachments") return bucket === "epdd-files" && listed("review_viewers", me, t);
  const a = (t.project_attachments || []).find((x) => x.file_path === path);
  return !!a && canViewProject(a.project_id, me, t);
}
export const canUpload = (bucket, me, t) => bucket === "project-attachments" && (isPmo(me) || listed("head_pmo", me, t));

export const policy = { read, write, canViewProject, canViewPast, isPastViewer, canOpenFile, canUpload };
