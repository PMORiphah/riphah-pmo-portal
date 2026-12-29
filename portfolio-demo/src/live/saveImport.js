// Carries out what the preview showed: a snapshot first (Activity Log can restore it), then through the portal's own requests new sites and
// other choices, changed and new projects and their managers; last the projects that are not in the list leave with all that belongs to
// them (ownData.js). A project the portal knew keeps its identity, so its documents, updates and risks stay with it.
import { key } from "./vocabulary.js";
import { CHOICES, BLANK } from "./projectValues.js";
import { OWN_MANAGER, portfolioNow, leave } from "./ownData.js";

const BATCH = 100;
const newId = () => crypto.randomUUID?.() || "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** A sign-in name from a person's name: "Zoë O'Brien-Hart" → zoe.o.brien.hart (a number behind it when it is taken). */
export function usernameOf(name, taken) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, ".").replace(/^\.|\.$/g, "").toLowerCase() || "manager";
  let u = base;
  for (let n = 2; taken.has(u); n++) u = base + n;
  taken.add(u);
  return u;
}

/**
 * plan: from planImport(); opts: { supa, session, lookups, fileName, keepOthers (projects that are not in the list stay), onStep(text, percent) }.
 * → { imported, updated, added, removed }
 */
export async function saveImport(plan, { supa, session, lookups, fileName, keepOthers, onStep }) {
  const token = session.access_token, get = (path) => supa("/rest/v1/" + path, {}, token);
  const send = (path, body, prefer = "return=minimal") => supa("/rest/v1/" + path, { method: "POST", body: JSON.stringify(body), headers: { Prefer: prefer } }, token);
  const remove = (path) => supa("/rest/v1/" + path, { method: "DELETE", headers: { Prefer: "return=minimal" } }, token);
  const gone = keepOthers ? [] : plan.gone;

  onStep("Saving a snapshot of today’s portfolio", 4);
  const now = portfolioNow(), before = now.project_count;
  const snapshotId = (await send("snapshots", { label: `Before import on ${new Date().toLocaleDateString("en-GB")}: ${count(before, "project")}`, snapshot_type: "pre_import", captured_by: session.user_id, data: now }, "return=representation"))[0].id;

  onStep("Adding new places and departments", 10);
  const ids = Object.fromEntries(CHOICES.map(([table]) => [table, new Map((lookups[table] || []).map((x) => [x.name.toLowerCase(), x.id]))]));
  for (const [table] of CHOICES) for (const name of plan.newValues[table]) { const r = await send(table, { name }, "return=representation"); if (r?.[0]) ids[table].set(name.toLowerCase(), r[0].id); }

  /** Names of sites and other choices become their ids; the site's name is kept beside its id by the database itself. */
  const columns = (values) => {
    const out = { ...values };
    for (const [table, id, field] of CHOICES) if (field in values) { delete out[field]; out[id] = values[field] ? ids[table].get(values[field].toLowerCase()) || null : null; if (field === "campus" && !out[id]) out.campus = null; }
    return out;
  };
  const updates = [], additions = [], starts = [], leads = [], late = [], imported = [];
  for (const row of plan.rows) {
    const id = row.was?.id || newId(), sent = columns(row.was ? Object.fromEntries(Object.entries(row.changes).map(([field, [, now]]) => [field, now])) : row.values);
    imported.push(id);
    if (!row.was) additions.push({ ...BLANK, ...sent, id });
    else if (Object.keys(sent).length) updates.push({ ...sent, id });
    // The release date of the budget sets the actual start (a rule of the database); the list's own actual start is written after it.
    const start = (row.keepStart ? null : row.values.actual_start_date) || row.was?.actual_start_date || null;
    if (sent.budget_release_date && start !== sent.budget_release_date) starts.push({ id, actual_start_date: start });
    if (row.managers.length) leads.push({ project: id, names: row.managers, known: !!row.was });
    if ((row.stage?.late || row.mark) && row.values.manual_schedule_flag === "delayed") late.push(id);
  }

  const upsert = (list) => send("projects?on_conflict=id", list, "resolution=merge-duplicates,return=minimal"), all = Math.max(1, updates.length + additions.length);
  let done = 0;
  for (const [list, verb] of [[updates, "Updating"], [additions, "Adding"]]) for (let i = 0; i < list.length; i += BATCH) {
    const part = list.slice(i, i + BATCH);
    onStep(list.length > BATCH ? `${verb} projects ${i + 1} to ${i + part.length} of ${list.length}` : `${verb} ${count(list.length, "project")}`, 18 + Math.round(66 * done / all));
    await upsert(part);
    done += part.length;
  }
  if (starts.length) await upsert(starts);

  if (leads.length) {
    onStep("Assigning the project managers", 86);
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
    const known = leads.filter((l) => l.known).map((l) => l.project);
    if (known.length) await remove(`project_assignments?project_id=in.(${known.join(",")})`);
    await send("project_assignments", links);
  }

  onStep(gone.length ? "Taking out the projects that are not in the list" : "Bringing the figures up to date", 92);
  leave(gone.map((p) => p.id), snapshotId, imported);
  onStep("Writing the activity log", 97);
  await send("activity_log", { actor_id: session.user_id, actor_name: session.full_name || session.username, actor_role: session.role, action: "import", entity_type: "projects", entity_id: String(snapshotId),
    summary: `Imported ${count(plan.rows.length, "project")} from ${fileName} (${plan.updated} updated, ${plan.added} added, ${gone.length} removed)`,
    details: { snapshot_id: snapshotId, imported: plan.rows.length, updated: plan.updated, added: plan.added, removed: gone.length, projects_in_snapshot: before, filename: fileName, has: plan.facts.has, heads: plan.facts.heads, ...(late.length && { late }) } });
  onStep("", 100);
  return { imported: plan.rows.length, updated: plan.updated, added: plan.added, removed: gone.length };
}
