// Portfolio demo: the tables the portal gained since 3 November, in the demo's invented world. The content stands in world/*.mjs,
// one file per subject; this file puts it into the tables. Called by gen.mjs after extra.mjs; works on the tables it is given.
import { recomputeViews } from "./views.mjs";
import { DESIGNATION, TEAM } from "./world/people.mjs";
import { benefitRows } from "./world/benefits.mjs";
import { buildSap } from "./world/sap.mjs";
import { achievementRows } from "./world/achievements.mjs";
import { activityRows, notificationRows } from "./world/activity.mjs";
import { aiRows } from "./world/ai.mjs";
import { buildWorkspace } from "./world/workspace.mjs";

export function todayTables(t, { NOW, uid, keyOf, byKey, PMO, PM, GUESTS, SIZES }) {
  const DAY = NOW.slice(0, 10), users = t.user_profiles, P = t.projects, pastBy = (code) => t.past_projects.find((p) => p.code === code);
  const set = (key, value) => { const r = t.settings.find((s) => s.key === key); if (r) r.value = value; else t.settings.push({ key, value }); };

  // Columns added since: designations, kinds of posts, who made a task
  users.forEach((u) => Object.assign(u, { designation: DESIGNATION[u.username] || null, updated_at: u.created_at, secondary_email: null }));
  t.comments.forEach((c) => { c.kind ??= "comment"; c.data ??= null; });
  t.past_project_updates.forEach((u) => { u.kind ??= "message"; u.pct_complete ??= null; u.justification ??= null; });
  t.project_tasks.forEach((x) => Object.assign(x, { predecessor_id: null, created_by: PMO.id }));

  // PMO Workspace, PMO Achievements, Benefits Realization, SAP
  const ws = buildWorkspace({ uid, PMO, byKey, pastBy, SIZES });
  t.pmo_tasks = ws.pmo_tasks; t.pmo_pr_documents = ws.pmo_pr_documents;
  t.pmo_achievements = achievementRows({ uid, PMO, byKey });
  t.benefit_realization = benefitRows({ uid, PMO });
  Object.assign(t, buildSap({ uid, projects: P.map((p) => ({ ...p, _key: keyOf(p.code) })), past: t.past_projects, benefits: t.benefit_realization, inventory: t.inventory_items }));

  // Settings only the PMO sees, and who may sign in
  set("head_pmo", { user_ids: [] }); set("review_viewers", { user_ids: [GUESTS.ed.id] }); set("request_cc", { user_ids: [GUESTS.fac.id] }); set("sap_all_years", { guests: true });
  set("campus_viewers", { viewers: { [PM.maryam.id]: ["Eastgate"] } });   // follows a second site without being its manager
  set("goals_reminders", { enabled: true, emails: Object.fromEntries([["pmo_todo", PMO.email], ...Object.entries(TEAM).filter(([k]) => k !== "mto2").map(([k, m]) => [k, `${m.mail}@university.example`])]) });
  set("welcome_email", { cc: [TEAM.manager_pmo, TEAM.exec_pmo].map((m) => `${m.mail}@university.example`), password: "demo-only" });
  t.google_allowlist = users.map((u, i) => ({ email: u.email, full_name: u.full_name, designation: u.designation, role: u.role, active: u.is_active, note: u.is_active ? null : "Left the university in August", added_by: PMO.id, added_at: `2026-08-17T06:${String(10 + i).padStart(2, "0")}:00Z`, updated_at: u.is_active ? `2026-08-17T06:${String(10 + i).padStart(2, "0")}:00Z` : "2026-08-31T08:00:00Z" }));
  t.super_admins = [{ user_id: PMO.id, added_at: "2026-08-17T06:00:00Z" }];

  for (const k of ["ai_usage", "ai_daily", "ai_suggestions", "ai_test_runs", "document_readings", "media_readings", "project_briefs", "epdd_file_readings", "inventory_readings"]) t[k] ??= [];
  recomputeViews(t, DAY);
  Object.assign(t, aiRows(t, { uid, PMO, NOW }));
  activityRows(t, { PMO, NOW }); notificationRows(t, { PMO, NOW, GUESTS });
  return { docs: ws.docs, assets: ws.assets };
}
