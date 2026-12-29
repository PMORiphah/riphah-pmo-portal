// The demo's tables as the signed-in person may see them (demoPolicy decides), with the joins every answer needs.
// Everything the assistant says goes through here, so it can never tell a role more than the pages show it.
import { read } from "../demoPolicy.js";
import { isOwn, knows } from "./own.js";
import { stoodIn } from "./ownWork.js";
import { isApproved, todayIso, daysBetween, sumOf } from "./say.js";

const SEVERITY = ["critical", "high", "medium", "low"];
const ARRIVED = new Set(["delivered", "installed", "handed_over"]);
/** Lines of a cost table that are no item: nobody waits for a contingency. */
const NO_ITEM = /\b(contingenc|unforeseen|tax(es)?\b|gst\b|vat\b|discount)/i;
export const newest = (key) => (a, b) => String(b[key] || "").localeCompare(String(a[key] || ""));
const listed = (rows, key) => { const m = new Map(); for (const r of rows) { const k = r[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; };

export function viewOf(me, tables) {
  const kept = new Map();
  const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
  /** The rows of a table this person may read. */
  const rows = (name) => once(name, () => read(name, tables[name] || [], tables, me));
  const by = (name, key, id) => once(`${name}/${key}`, () => listed(rows(name), key)).get(id) || [];
  const people = tables.user_profiles || [];
  const person = (id) => people.find((u) => u.id === id);
  const today = todayIso();
  const v = {
    me, tables, rows, by, person, people, today,
    /** The visitor's own list is in the portal; and does it say anything about this field? (own.js) */
    own: isOwn(tables), knows: (field) => knows(v, field),
    isPmo: me.role === "pmo", isManager: me.role === "project_manager", isSenior: me.role === "guest",
    setting: (key) => rows("settings").find((x) => x.key === key)?.value,

    // ── this year's projects ──
    projects: rows("projects"),
    capex: rows("projects").filter((p) => p.portfolio !== "investment"),
    project: (id) => rows("projects").find((p) => p.id === id),
    metrics: (id) => by("project_metrics", "id", id)[0] || {},
    /** Who manages it. A list without managers has none, whoever stands in for the role. */
    managerIds: (id) => by("project_assignments", "project_id", id).filter((a) => !v.own || v.isManager || !stoodIn(a)).map((a) => a.user_id),
    managers: (id) => v.managerIds(id).map((u) => person(u)?.full_name).filter(Boolean),
    /** Open risks, the most severe first (a project manager never sees the register). */
    risks: (id) => by("project_risks_scored", "project_id", id).filter((r) => r.status !== "closed").sort((a, b) => SEVERITY.indexOf(a.severity) - SEVERITY.indexOf(b.severity)),
    /** The items a project should receive, as confirmed; a revised line counts with its new item. */
    items: (id) => by("project_deliverables", "project_id", id).filter((d) => d.confirmed !== false && !d.superseded && !NO_ITEM.test(d.revised_title || d.title || "")).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    arrived: (d) => ARRIVED.has(d.status),
    payments: (id) => by("project_payments", "project_id", id).slice().sort(newest("paid_on")),
    /** Posts of a project, the newest first. */
    posts: (id) => by("comments", "project_id", id).slice().sort(newest("created_at")),
    changes: (id) => by("project_pcrs", "project_id", id),
    brief: (id) => by("project_briefs", "project_id", id)[0],
    /** An update the office asked for and nobody has answered yet. */
    waiting: (id) => by("project_update_status", "project_id", id)[0]?.pending_since || null,
    tasks: (id) => by("project_tasks", "project_id", id),

    // ── documents and photos ──
    files: (id, kind) => by("project_attachments", "project_id", id).filter((a) => (a.kind === "site_visit" ? "photo" : "document") === kind).sort(newest("uploaded_at")),
    documents: (id) => v.files(id, "document"),
    photos: (id) => v.files(id, "photo"),
    reading: (attachment) => by("document_readings", "attachment_id", attachment).find((r) => r.status !== "failed"),
    caption: (attachment) => by("media_readings", "attachment_id", attachment).find((r) => r.status !== "failed"),

    // ── past projects, all years ──
    past: rows("past_project_summary").length ? rows("past_project_summary") : rows("past_projects"),
    pastById: (id) => v.past.find((p) => p.id === id),
    pastPosts: (id) => by("past_project_updates", "past_project_id", id).slice().sort(newest("created_at")),
    sap: rows("sap_projects").filter((p) => !p.removed),
    sapById: (id) => rows("sap_projects").find((p) => p.sap_id === id),

    // ── how a project does, by the portal's own rules ──
    late: (p) => !!p.end_date && p.end_date < today && !p.actual_end_date && p.workflow_stage !== "closed" && !(Number(p.pct_complete) >= 100),
    behind: (p) => p.workflow_stage === "approved" && v.metrics(p.id).schedule_flag === "delayed",
    over: (p) => p.workflow_stage === "approved" && v.metrics(p.id).budget_flag === "over",
    /** The share of its time that has passed, in percent. */
    timeGone: (p) => Math.round((v.metrics(p.id).time_elapsed_fraction || 0) * 100),
    running: (p) => p.workflow_stage === "approved",
    approved: isApproved,
    totals: (list) => ({ count: list.length, recommended: sumOf(list, (p) => p.df_recommended_amount), approved: sumOf(list.filter(isApproved), (p) => p.bac), approvedCount: list.filter(isApproved).length,
      released: sumOf(list, (p) => p.amount_released), paid: sumOf(list, (p) => p.payments_made), requested: sumOf(list, (p) => p.su_requested_amount) }),
    /** An order line in plain words (the SAP text is short and in capitals). */
    itemName: (r) => by("inventory_readings", "inventory_item_id", r.id)[0]?.plain_name || r.description,
    /** Months since the budget of a past project was released, counted as on its page (ageOf in PastProjects.jsx). */
    monthsOpen: (p) => (v.daysOpen(p) == null ? null : Math.round(v.daysOpen(p) / 30.44)),
    daysOpen: (p) => { const from = p.budget_release_date || p.start_date || p.actual_start_date; return from ? daysBetween(from, today) : null; },
  };
  return v;
}

/** Skills_lab-beds.jpg → "skills lab beds" */
export const fileTitle = (name) => String(name || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/^Site visit\s*/i, "").replace(/\b20\d\d-\d\d-\d\d\b/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
