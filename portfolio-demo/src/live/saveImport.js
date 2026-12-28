// Carries out what the preview showed, through the portal's own requests: a snapshot first (Activity Log can restore it), new sites and
// other choices, changed and new projects, their managers, and the projects that are not in the list go. Projects keep their identity, so
// everything that hangs on them (documents, updates, risks) stays with them, and comes back when the snapshot is restored.
import { key } from "./vocabulary.js";
import { tolerance } from "./readFile.js";
import { MONEY_FIELDS } from "./vocabulary.js";
import { matchChoice, PROJECT_TYPES, STRATEGIC_PRIORITIES } from "../../../src/projectDefaults.js";

/** Managers that an import created: their ids start like this, so they can go when none of their projects is left (ownData.js). */
export const OWN_MANAGER = "f11e0000";
export const isOwnManager = (user) => String(user.id).startsWith(OWN_MANAGER);

const BATCH = 100;
const LOOKUPS = [["sectors", "sector_id", "sector_name"], ["regions", "region_id", "region_name"], ["segments", "segment_id", "segment_name"],
  ["cost_centers", "cost_center_id", "cost_center_name"], ["campuses", "campus_id", "campus"]];
const typeOf = (text) => (!text ? null : /\bnon\b|\bun-?budgeted\b|\bnot (?:in )?budget/i.test(text) ? "Non Budgeted" : matchChoice(text, PROJECT_TYPES.map(([v]) => v)));
const newId = () => crypto.randomUUID?.() || "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

/** Whole months between two dates, as the portal counts them. */
const wholeMonths = (a, b, calc) => (a && b ? calc(a, b) : null);

/** The database columns of a row: undefined where the file says nothing. */
function columnsOf(row, ids, months) {
  const f = row.f, c = { code: f.code === undefined ? undefined : f.code || "-", name: row.noName ? undefined : f.name, fiscal_year: f.fiscal_year,
    strategic_priority: f.strategic_priority && matchChoice(f.strategic_priority, STRATEGIC_PRIORITIES), project_type: f.project_type === undefined ? undefined : typeOf(f.project_type),
    priority: f.priority, workflow_stage: f.workflow_stage === null ? "identified" : f.workflow_stage, pct_complete: f.pct_complete === null ? 0 : f.pct_complete,
    manual_schedule_flag: f.manual_schedule_flag, manual_budget_flag: f.manual_budget_flag, notes: f.notes, budget_release_date: f.budget_release_date,
    start_date: f.start_date, end_date: f.end_date, actual_start_date: f.actual_start_date, actual_end_date: f.actual_end_date, pcd_received_date: f.pcd_received_date };
  if (f.strategic_priority === null) c.strategic_priority = null;
  for (const [table, column, field] of LOOKUPS) c[column] = f[field] === undefined ? undefined : f[field] ? ids[table].get(f[field].toLowerCase()) || null : null;
  for (const m of MONEY_FIELDS) c[m] = f[m] === undefined ? undefined : f[m] || 0;
  for (const y of ["is_carry_forward", "scope_change", "pcr", "payments_pending"]) c[y] = f[y] === undefined ? undefined : !!f[y];
  const own = parseInt(f.duration_months, 10) || null;
  c.duration_months = f.start_date !== undefined || f.end_date !== undefined || f.duration_months !== undefined ? months(f.start_date || null, f.end_date || null) ?? own : undefined;
  return c;
}
/** What the list changes on a project the portal knows; an amount within its rounding is no change. */
function changesOf(columns, was, tol) {
  const out = {};
  for (const [k, v] of Object.entries(columns)) {
    if (v === undefined) continue;
    const old = was[k];
    const same = typeof v === "number" ? Math.abs(v - (Number(old) || 0)) <= (MONEY_FIELDS.includes(k) ? tol[k] ?? tolerance() : 0) + 1e-9 : typeof v === "boolean" ? v === !!old : (v || null) === (old || null);
    if (!same) out[k] = v;
  }
  return out;
}

/** A sign-in name from a person's name: "Zoë O'Brien-Hart" → zoe.o.brien.hart (a number behind it when it is taken). */
function usernameOf(name, taken) {
  let u = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, ".").replace(/^\.|\.$/g, "").toLowerCase() || "manager";
  for (let n = 2; taken.has(u); n++) u = u.replace(/\d*$/, "") + n;
  taken.add(u);
  return u;
}

/**
 * plan: from planImport(); opts: { supa, session, lookups, currency, fileName, keepOthers, months(a, b), onStep(text, percent), confirm(text), atRisk(goneIds) }.
 * → { done: true, imported, updated, added, removed } or { done: false } when the visitor said no.
 */
export async function saveImport(plan, { supa, session, lookups, currency, fileName, keepOthers, months, onStep, confirm, todoNote }) {
  const token = session.access_token, get = (path) => supa("/rest/v1/" + path, {}, token);
  const send = (path, body, prefer = "return=minimal") => supa("/rest/v1/" + path, { method: "POST", body: JSON.stringify(body), headers: { Prefer: prefer } }, token);
  const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
  const gone = keepOthers ? [] : plan.gone, goneIds = new Set(gone.map((p) => p.id));

  onStep("Checking for uploaded files", 3);
  const current = await get("projects?select=*");
  if (gone.length) {
    const files = ((await get("project_attachments?select=id,file_name,kind,project_id").catch(() => [])) || []).filter((a) => goneIds.has(a.project_id)), todos = await todoNote?.(goneIds);
    if (files.length || todos) {
      const docs = files.filter((a) => a.kind === "document").length, media = files.filter((a) => a.kind === "site_visit").length;
      const what = [docs && count(docs, "document"), media && count(media, "site visit file")].filter(Boolean).join(" and ");
      if (!(await confirm({ removed: gone.length, files: files.length ? `${what} attached to ${count(new Set(files.map((a) => a.project_id)).size, "project")}` : "", todos: todos || "" }))) return { done: false };
    }
  }

  onStep("Saving a snapshot of the current data", 6);
  const snapshot = await send("snapshots", { label: `Before import on ${new Date().toLocaleDateString("en-GB")} — ${count(current.length, "project")}`, snapshot_type: "pre_import",
    captured_by: session.user_id, data: { project_count: current.length, currency, projects: current, captured_at: new Date().toISOString() } }, "return=representation");
  const snapshotId = snapshot?.[0]?.id;

  onStep("Creating new sites and other choices", 10);
  const ids = Object.fromEntries(LOOKUPS.map(([table]) => [table, new Map((lookups[table] || []).map((x) => [x.name.toLowerCase(), x.id]))]));
  for (const [table] of LOOKUPS) for (const name of plan.newValues[table]) { const r = await send(table, { name }, "return=representation"); if (r?.[0]) ids[table].set(name.toLowerCase(), r[0].id); }

  // ── what changes, and what is new ──
  const updates = [], additions = [], starts = [], leads = [];
  // The release date of the budget sets the actual start (a rule of the database); the list's own actual start is written after it.
  const keepStart = (id, columns, start) => { if (columns.budget_release_date && start && start !== columns.budget_release_date) starts.push({ id, actual_start_date: start }); };
  for (const row of plan.rows) {
    const was = plan.hits.has(row) ? current.find((p) => p.id === plan.hits.get(row).id) : null, columns = columnsOf(row, ids, (a, b) => wholeMonths(a, b, months));
    if (!was) {
      const p = { id: newId(), code: "-", name: "Untitled project", workflow_stage: "identified", fiscal_year: null, strategic_priority: null, project_type: null, priority: null, notes: null, pct_complete: 0,
        sector_id: null, region_id: null, segment_id: null, cost_center_id: null, campus_id: null, campus: null, budget_release_date: null, start_date: null, end_date: null, actual_start_date: null,
        actual_end_date: null, pcd_received_date: null, manual_schedule_flag: null, manual_budget_flag: null, is_carry_forward: false, scope_change: false, pcr: false, payments_pending: false, duration_months: null,
        ...Object.fromEntries(MONEY_FIELDS.map((m) => [m, 0])), portfolio: "capex" };
      for (const [k, v] of Object.entries(columns)) if (v !== undefined && !(v === null && (k === "name" || k === "code"))) p[k] = v;
      additions.push(p); keepStart(p.id, p, row.f.actual_start_date);
      if (row.managers.length) leads.push({ project: p.id, names: row.managers });
      continue;
    }
    if (columns.code === "-") delete columns.code;
    delete columns.duration_months;
    const change = changesOf(columns, was, row.tol), start = ("start_date" in change ? change : was).start_date || null, end = ("end_date" in change ? change : was).end_date || null;
    if ("start_date" in change || "end_date" in change || !start || !end) {
      const m = wholeMonths(start, end, months) ?? (row.f.duration_months === undefined ? was.duration_months : parseInt(row.f.duration_months, 10) || null);
      if ((m ?? null) !== (was.duration_months ?? null)) change.duration_months = m ?? null;
    }
    if ("campus_id" in change && !change.campus_id) change.campus = null;
    if (Object.keys(change).length) { updates.push({ id: was.id, ...change }); keepStart(was.id, change, row.keepStart ? was.actual_start_date : row.f.actual_start_date); }
    if (row.managers.length) leads.push({ project: was.id, names: row.managers, replace: true });
  }

  const upsert = (list) => send("projects?on_conflict=id", list, "resolution=merge-duplicates,return=minimal"), all = Math.max(1, updates.length + additions.length);
  let done = 0;
  for (const [list, verb] of [[updates, "Updating"], [additions, "Adding"]]) for (let i = 0; i < list.length; i += BATCH) {
    const part = list.slice(i, i + BATCH);
    onStep(`${verb} projects ${i + 1} to ${i + part.length} of ${list.length}`, 22 + Math.round(68 * done / all));
    await upsert(part);
    done += part.length;
  }
  if (starts.length) await upsert(starts);

  if (leads.length) {
    onStep("Adding project managers", 90);
    const users = (await get("user_profiles?select=id,username,full_name,role")) || [], byName = new Map(users.filter((u) => u.role === "project_manager").map((u) => [key(u.full_name), u.id]));
    const taken = new Set(users.map((u) => u.username)), people = [], links = [], now = new Date().toISOString();
    for (const { project, names } of leads) for (const name of names) {
      let id = byName.get(key(name));
      if (!id) {
        id = OWN_MANAGER + newId().slice(8);
        byName.set(key(name), id);
        people.push({ id, username: usernameOf(name, taken), full_name: name, role: "project_manager", designation: null, email: null, phone: null, is_active: true, notify_email: false, whatsapp_opt_in: false, created_at: now,
          updated_at: now, tutorial_offered_at: null, tutorial_last_step: null, tutorial_completed_at: null, tutorial_dismissed_at: null });
      }
      links.push({ id: newId(), project_id: project, user_id: id, assigned_by: session.user_id, assigned_at: now });
    }
    if (people.length) await send("user_profiles", people);
    const replaced = leads.filter((l) => l.replace).map((l) => l.project);
    if (replaced.length) await supa(`/rest/v1/project_assignments?project_id=in.(${replaced.join(",")})`, { method: "DELETE", headers: { Prefer: "return=minimal" } }, token);
    await send("project_assignments", links);
  }

  if (gone.length) {
    onStep("Removing projects that are not in the list", 93);
    await supa(`/rest/v1/projects?id=in.(${[...goneIds].join(",")})`, { method: "DELETE", headers: { Prefer: "return=minimal" } }, token);
  }
  onStep("Writing the activity log", 97);
  await send("activity_log", { actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role, action: "import", entity_type: "projects", entity_id: snapshotId ? String(snapshotId) : null,
    summary: `Imported ${count(plan.rows.length, "project")} from Excel (${updates.length} updated, ${additions.length} added, ${gone.length} removed)`,
    details: { snapshot_id: snapshotId, imported: plan.rows.length, updated: updates.length, added: additions.length, removed: gone.length, projects_in_snapshot: current.length, filename: fileName } });
  onStep("", 100);
  return { done: true, imported: plan.rows.length, updated: updates.length, added: additions.length, removed: gone.length };
}
