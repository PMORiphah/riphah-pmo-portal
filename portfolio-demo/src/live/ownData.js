// When a visitor's own list takes the place of the sample's projects, everything that belongs to the removed projects leaves with them:
// documents, updates, risks, cash flow, proposals, deliverables, suggestions … No page talks about a project that is gone. The rows are
// kept in the snapshot taken before the import, so restoring that snapshot (Activity Log) brings all of it back, to the last digit.
// Works on the demo's own tables directly, as one change of the database; nothing is made up for the visitor's projects.
import seed from "../../data/seed.json";
import { recomputeViews } from "../../data/views.mjs";
import { tables, save, DAY } from "../demoStore.js";
import { key } from "./vocabulary.js";

const isCapex = (p) => (p.portfolio || "capex") === "capex", num = (v) => Number(v) || 0, copy = (x) => structuredClone(x);
const sampleIds = new Set(seed.tables.projects.map((p) => p.id));
/** true for the projects that the demo came with. */
export const isSample = (p) => sampleIds.has(p.id);
/** Managers that an import created: their ids start like this, so they can go when none of their projects is left. */
export const OWN_MANAGER = "f11e0000";
const isOwnManager = (user) => String(user.id).startsWith(OWN_MANAGER);
/** Rows of a monthly plan that an import worked out (evenPlan below). */
const EVEN = "cf0e0000";
export const isEven = (rows) => rows.length > 0 && rows.every((r) => r.bucket === "investment" || String(r.id).startsWith(EVEN));

// ── rows on their way out and back: a row of the sample is kept as its place in the sample (small), any other as it is ──
const places = new Map();        // table → Map(row as text → its place in the sample)
const placeOf = (t, row) => {
  if (!places.has(t)) places.set(t, new Map((seed.tables[t] || []).map((r, i) => [JSON.stringify(r), i])));
  return places.get(t).get(JSON.stringify(row));
};
export function pack(t, rows) {
  const s = [], r = [];
  for (const row of rows) { const i = placeOf(t, row); if (i === undefined) r.push(copy(row)); else s.push(i); }
  return { s, r };
}
export const unpack = (t, x) => (Array.isArray(x) ? copy(x) : [...(x?.s || []).map((i) => copy(seed.tables[t][i])), ...copy(x?.r || [])]);

const rowKey = (row) => (row.id != null ? "id " + row.id : JSON.stringify(row));
/** Adds rows that are not there; the sample's rows stand in the sample's order, the visitor's after them. */
function putIn(t, rows) {
  const have = new Set((tables[t] || []).map(rowKey)), all = [...(tables[t] || []), ...rows.filter((r) => !have.has(rowKey(r)))];
  const order = new Map((seed.tables[t] || []).map((r, i) => [rowKey(r), i])), at = (r) => order.get(rowKey(r)) ?? 1e9;
  tables[t] = all.map((r, i) => [r, i]).sort(([a, i], [b, j]) => at(a) - at(b) || i - j).map(([r]) => r);
}
const takeOut = (t, rows) => { const out = new Set(rows); if (out.size) tables[t] = tables[t].filter((r) => !out.has(r)); };

/** The computed views: the tables that working out the views replaces. */
function viewNames() {
  const before = { ...tables };
  recomputeViews(tables, DAY);
  return new Set(Object.keys(tables).filter((t) => tables[t] !== before[t]));
}

// ── what belongs to a project ──
/** Rows that hang on another row: [table, its column, the other table]. */
const HANGS_ON = [["board_report_recipients", "report_id", "board_reports"], ["comments", "parent_id", "comments"], ["comment_reads", "comment_id", "comments"], ["epdd_files", "pdd_id", "epdd_pdds"], ["epdd_reviews", "pdd_id", "epdd_pdds"], ["epdd_file_readings", "pdd_id", "epdd_pdds"],
  ["inventory_readings", "inventory_item_id", "inventory_items"], ["pmo_pr_documents", "task_id", "pmo_tasks"], ["document_readings", "attachment_id", "project_attachments"], ["media_readings", "attachment_id", "project_attachments"]];
/** Free texts of the portal's own team, of the assistant and of the logs: a row that names a removed project goes, linked or not. */
const TEXTS = ["pmo_tasks", "pmo_achievements", "ai_suggestions", "ai_test_runs", "activity_log", "notifications_log"];

/** { table: [rows] } of everything that belongs to these projects. noneLeft: no project of the sample stays; another: no project of before stays. */
function belongings(projects, noneLeft, another) {
  const ids = new Set(projects.map((p) => p.id)), codes = new Set(projects.filter((p) => sampleIds.has(p.id)).map((p) => p.code)), views = viewNames(), out = {};
  const take = (t, test) => { const rows = Array.isArray(tables[t]) ? tables[t].filter(test) : []; if (rows.length) out[t] = [...new Set([...(out[t] || []), ...rows])]; };
  for (const t of Object.keys(tables)) if (t !== "projects" && !views.has(t)) take(t, (r) => ids.has(t === "epdd_pdds" ? r.linked_project_id : t === "carry_forward_projects" ? r.id : r.project_id));
  const names = projects.filter((p) => sampleIds.has(p.id)).map((p) => p.name);
  for (const t of TEXTS) take(t, (r) => !r.project_id && !r.past_project_id && ((text) => names.some((n) => text.includes(n)))(JSON.stringify(r)));
  take("benefit_realization", (r) => r.fiscal_year === "FY 26-27" && codes.has(r.project_code));
  if (another) take("board_reports", () => true);                                                    // a monthly report speaks of the portfolio it was built from
  take("ai_daily", () => true);                                                                     // today's briefing was written about the old portfolio
  if (noneLeft) {                                                                                   // lists that only speak of the sample's year: proposals, carry forward
    const sample = (t) => new Set((seed.tables[t] || []).map((r) => r.id));
    for (const t of ["epdd_pdds", "carry_forward_projects"]) { const s = sample(t); take(t, (r) => s.has(r.id)); }
  }
  for (const [t, col, parent] of HANGS_ON) if (out[parent]) { const gone = new Set(out[parent].map((r) => r.id)); take(t, (r) => gone.has(r[col])); }
  const assigned = new Set((tables.project_assignments || []).filter((a) => !(out.project_assignments || []).includes(a)).map((a) => a.user_id));
  take("user_profiles", (u) => isOwnManager(u) && !assigned.has(u.id));
  return out;
}

// ── figures typed on the dashboard ──
const requested = (p) => num(p.su_requested_amount), sampleSetting = (k) => seed.tables.settings.find((s) => s.key === k)?.value;
/** The dashboard's settings for the projects as they are now. before: the projects before the change. */
function typedFigures(before) {
  const now = tables.projects.filter(isCapex), nowById = new Map(now.map((p) => [p.id, p])), was = new Map(before.filter(isCapex).map((p) => [key(p.name), p])), wasIds = new Set(before.map((p) => p.id));
  const noneLeft = !now.some((p) => sampleIds.has(p.id)), out = {};
  const cards = tables.settings.find((s) => s.key === "dashboard_kpis")?.value, sample = sampleSetting("dashboard_kpis") || {};
  if (cards) {
    const next = copy(cards);
    // A typed figure of the sample ("948.17M", "16 of 48 projects") gives way to the live one; what the visitor typed stays.
    for (const [k, card] of Object.entries(next)) if (card && typeof card === "object") for (const f of ["value", "sub", "insight"]) if (typeof card[f] === "string" && /\d/.test(card[f]) && card[f] === sample[k]?.[f]) card[f] = "";
    if (Array.isArray(next.su_requested?.list)) {
      const kept = noneLeft && !before.some((p) => isCapex(p) && !sampleIds.has(p.id)) ? [] : next.su_requested.list.flatMap((line) => {
        const p = was.get(key(line.name)), is = p && nowById.get(p.id);
        return !p ? (noneLeft ? [] : [line]) : !is ? [] : [requested(is) === requested(p) ? line : { ...line, amount: requested(is) }];
      });
      next.su_requested.list = [...kept, ...now.filter((p) => !wasIds.has(p.id) && requested(p) > 0).map((p) => ({ name: p.name, amount: requested(p) }))].map((line, i) => ({ ...line, sr: i + 1 }));
      if (noneLeft) { delete next.su_requested.source; delete next.su_requested.imported; }
    }
    if (next.carry_forward?.value) {
      const list = tables.carry_forward_projects || [], total = list.reduce((n, r) => n + num(r.amount), 0);
      Object.assign(next.carry_forward, { value: (total / 1e6).toFixed(1) + "M", sub: `${list.length} ${list.length === 1 ? "project" : "projects"} from prior FY` });
    }
    out.dashboard_kpis = next;
  }
  if (noneLeft && JSON.stringify(tables.settings.find((s) => s.key === "dashboard_breakdowns")?.value) === JSON.stringify(sampleSetting("dashboard_breakdowns"))) out.dashboard_breakdowns = {};
  return out;
}

// ── a first monthly plan ──
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, 6 + i, 1)).toISOString().slice(0, 10));                    // the demo's fiscal year
const dayNo = (iso) => Date.parse(iso + "T00:00:00Z") / 864e5, PRIORITY = { top_priority: "1st Priority", second_priority: "2nd Priority", third_priority: "3rd Priority" };
/** Project lists hardly ever have a month-by-month plan. The recommended budget of each project is spread evenly over its planned days, from
 *  planned start to planned finish; the months of this fiscal year are kept, what falls before or after it is told beside the chart
 *  (outsideYear in performance.js). Without dates it is spread over the fiscal year; with one date, from or to that day. */
function evenPlan(ids) {
  const wanted = new Set(ids), named = new Set(tables.project_cashflows.filter((r) => wanted.has(r.project_id) && !String(r.id).startsWith(EVEN)).map((r) => r.project_id));
  const name = (t, id) => tables[t].find((x) => x.id === id)?.name || null, first = dayNo(MONTHS[0]), last = dayNo("2027-07-01"), rows = [];
  for (const p of tables.projects) {
    const amount = Math.round(num(p.df_recommended_amount));
    if (!wanted.has(p.id) || named.has(p.id) || !isCapex(p) || !amount) continue;
    const end = p.end_date ? dayNo(p.end_date) + 1 : last, from = p.start_date ? dayNo(p.start_date) : Math.min(first, end - 1), to = Math.max(end, from + 1), upTo = (x) => Math.round(amount * (Math.min(to, Math.max(from, x)) - from) / (to - from));
    MONTHS.forEach((month, i) => {
      const sum = !p.start_date && !p.end_date ? Math.round(amount * (i + 1) / 12) - Math.round(amount * i / 12)      // no dates at all: the same in every month
        : upTo(i < 11 ? dayNo(MONTHS[i + 1]) : last) - upTo(dayNo(month));
      if (sum <= 0) return;
      rows.push({ id: `${EVEN}-0000-4000-8000-${String(p.id).replace(/[^0-9a-f]/gi, "").slice(-10)}${String(i).padStart(2, "0")}`, project_id: p.id, project_name: p.name, campus: p.campus || null, sector: name("sectors", p.sector_id), organization: name("segments", p.segment_id),
        cost_centre: name("cost_centers", p.cost_center_id), project_type: p.project_type || null, priority: PRIORITY[p.priority] || null, month, amount: sum, bucket: "capex", planned_start: p.start_date, planned_end: p.end_date, created_at: new Date().toISOString() });
    });
  }
  const old = tables.project_cashflows.filter((r) => wanted.has(r.project_id) && !named.has(r.project_id));
  takeOut("project_cashflows", old);
  tables.project_cashflows = [...tables.project_cashflows, ...rows];
  return old;
}

function settle() {
  nameSampleManager();
  recomputeViews(tables, DAY);
  save(tables);
  window.dispatchEvent(new Event("demo-projects"));                                                 // the menu's figures and the demo bar read again
}

// ── the changes themselves ──
/** What a snapshot keeps of the portfolio as it stands: the projects, and (once they have gone) what left with them. */
export const portfolioNow = () => ({ currency: "PKR", project_count: tables.projects.length, captured_at: new Date().toISOString(), projects: pack("projects", tables.projects) });

/** After an import: the projects with these ids go with all that belongs to them, typed figures give way, the imported projects get a first
 *  monthly plan; the snapshot keeps what was. */
export function leave(goneIds, snapshotId, imported = []) {
  const snapshot = tables.snapshots.find((s) => s.id === snapshotId), before = snapshot ? unpack("projects", snapshot.data.projects) : tables.projects, ids = new Set(goneIds);
  const gone = tables.projects.filter((p) => ids.has(p.id)), noneLeft = !tables.projects.some((p) => isCapex(p) && sampleIds.has(p.id) && !ids.has(p.id)), away = belongings(gone, noneLeft, before.filter(isCapex).every((p) => ids.has(p.id)));
  takeOut("projects", gone);
  for (const [t, rows] of Object.entries(away)) takeOut(t, rows);
  lendProjects(imported);
  const oldPlan = evenPlan(imported);
  if (oldPlan.length) away.project_cashflows = [...(away.project_cashflows || []), ...oldPlan];
  if (noneLeft && tables.carry_forward_projects) for (const p of tables.projects) {
    if (p.is_carry_forward && !tables.carry_forward_projects.some((c) => c.id === p.id)) tables.carry_forward_projects.push({ id: p.id, code: p.code, region: null, name: p.name, amount: num(p.bac) || num(p.df_recommended_amount), status: null, created_at: p.created_at || null });
  }
  const settings = [];
  for (const [k, now] of Object.entries(typedFigures(before))) {
    const row = tables.settings.find((s) => s.key === k);
    if (JSON.stringify(row.value) === JSON.stringify(now)) continue;
    settings.push({ key: k, was: row.value, now });
    tables.settings = tables.settings.map((s) => (s === row ? { ...s, value: copy(now) } : s));
  }
  if (snapshot) tables.snapshots = tables.snapshots.map((s) => (s === snapshot ? { ...s, data: { ...s.data, away: Object.fromEntries(Object.entries(away).map(([t, rows]) => [t, pack(t, rows)])), settings } } : s));
  forgetOldSnapshots();
  settle();
}

/** Puts the portfolio of a snapshot back: its projects and what left with them. nextId: the snapshot that keeps what goes now. */
export function comeBack(snapshotId, nextId) {
  const { data } = tables.snapshots.find((s) => s.id === snapshotId), wanted = unpack("projects", data.projects), ids = new Set(wanted.map((p) => p.id));
  leave(tables.projects.filter((p) => !ids.has(p.id)).map((p) => p.id), nextId);
  tables.projects = tables.projects.filter((p) => !ids.has(p.id));
  putIn("projects", wanted);
  for (const [t, x] of Object.entries(data.away || {})) {
    const rows = unpack(t, x), planned = new Set(t === "project_cashflows" ? rows.map((r) => r.project_id) : []);
    if (planned.size) takeOut(t, tables[t].filter((r) => planned.has(r.project_id)));                  // a plan comes back whole, not beside the newer one
    putIn(t, rows);
  }
  for (const { key: k, was } of data.settings || []) tables.settings = tables.settings.map((s) => (s.key === k ? { ...s, value: copy(was) } : s));
  settle();
  return wanted.length;
}

/** Whole rows are kept for the last three snapshots only (a browser keeps about 5 MB); older ones stay in the log without their rows. */
function forgetOldSnapshots() {
  const full = tables.snapshots.filter((s) => s.data?.projects).sort((a, b) => String(b.created_at || b.data.captured_at).localeCompare(String(a.created_at || a.data.captured_at)));
  const old = new Set(full.slice(3).filter((s) => (s.data.projects.r || s.data.projects).length > 20));
  if (old.size) tables.snapshots = tables.snapshots.map((s) => (old.has(s) ? { ...s, data: { project_count: s.data.project_count, captured_at: s.data.captured_at } } : s));
}

// ── questions the pages and the start of the demo ask ──
/** What goes with these projects, in numbers a person cares about. */
export function hangingOn(ids) {
  const set = new Set(ids), count = (t, test = () => true) => (tables[t] || []).filter((r) => set.has(r.project_id) && test(r)).length;
  return { files: count("project_attachments"), updates: count("comments"), todos: count("project_todos", (r) => !r.removed) };
}
/** The ids of the projects whose "delayed" came from a status word of an import, not from a person. */
export const lateByImport = (log) => new Set((log || []).flatMap((e) => e.details?.late || []));
/** true once a visitor's list has replaced the sample's projects. */
export const isOwnList = (t = tables) => { const all = t.projects || []; return all.length > 0 && !all.some((p) => sampleIds.has(p.id)); };

/** Who "Project manager" is after an import: the sample's manager has no project any more, so the visitor's manager with the most projects steps in. */
export function standIn(role, usual, t = tables) {
  if (role !== "project_manager") return usual;
  const count = new Map();
  for (const a of t.project_assignments || []) count.set(a.user_id, (count.get(a.user_id) || 0) + 1);
  if (count.get(usual?.id)) return usual;
  const own = (t.user_profiles || []).filter((u) => u.role === "project_manager" && u.is_active !== false && count.get(u.id)).sort((a, b) => isOwnManager(b) - isOwnManager(a) || count.get(b.id) - count.get(a.id));
  return own[0] || usual;
}

/** The sample's manager: the one a visitor is as "Project manager". */
const usualManager = () => seed.tables.user_profiles.find((u) => u.username === "nfairweather");
export const sampleManager = (t = tables) => (t.user_profiles || []).find((u) => u.id === usualManager()?.id && u.is_active !== false) || null;
/** A list without managers would leave that person with an empty portal: every second project of the list is theirs then (the preview says so). */
const LENT = "a551", isLent = (a) => String(a.id).startsWith(LENT);
/** … and then that person is nobody in particular: an invented name with an e-mail address would read like a person of the visitor's own firm. */
export function nameSampleManager(t = tables) {
  const me = sampleManager(t), usual = usualManager(), mine = me ? (t.project_assignments || []).filter((a) => a.user_id === me.id) : [];
  if (!me || !usual) return;
  const lent = isOwnList(t) && mine.length > 0 && mine.every(isLent), to = lent ? { full_name: "Project manager (sample)", username: "project.manager", designation: null, email: null, phone: null }
    : { full_name: usual.full_name, username: usual.username, designation: usual.designation ?? null, email: usual.email, phone: usual.phone };
  const other = lent ? me.full_name === usual.full_name : me.full_name === "Project manager (sample)";      // a name the visitor typed stays
  if (other) t.user_profiles = t.user_profiles.map((u) => (u === me ? { ...u, ...to } : u));
}
function lendProjects(imported) {
  const me = sampleManager(), managers = new Set(tables.user_profiles.filter((u) => u.role === "project_manager").map((u) => u.id)), ids = new Set(tables.projects.map((p) => p.id));
  if (!me || !imported.length || tables.project_assignments.some((a) => managers.has(a.user_id) && ids.has(a.project_id))) return;
  const now = new Date().toISOString(), mine = imported.filter((id, i) => i % 2 === 0 && ids.has(id));
  tables.project_assignments = [...tables.project_assignments, ...mine.map((id) => ({ id: LENT + String(id).slice(4), project_id: id, user_id: me.id, assigned_by: null, assigned_at: now }))];
}

/** The project to show off: the sample's story project while it is there, else the visitor's largest one that is under way. */
export function storyProject(code = "ET.272010-05", t = tables) {
  const all = t.projects || [], usual = all.find((p) => p.code === code);
  if (usual) return usual;
  const size = (p) => num(p.bac) || num(p.df_recommended_amount), best = (list) => [...list].sort((a, b) => size(b) - size(a))[0];
  return best(all.filter((p) => p.workflow_stage === "approved" && num(p.pct_complete) > 0)) || best(all.filter((p) => p.workflow_stage === "approved")) || best(all) || null;
}
