// Portfolio demo: the Activity Log. In the portal the database writes one line for every change by itself; this file writes the
// same lines with the same words and the same details (old and new value of each changed field), so the page that shows them
// needs no special case. logLine() returns { action, entity_id, summary, details }, or null when a change is not an activity
// (read markers, bookkeeping columns, sessions).

// Columns that change by themselves: a change to these alone is not an activity.
const IGNORE = new Set(["updated_at", "tutorial_offered_at", "tutorial_last_step", "tutorial_completed_at", "tutorial_dismissed_at",
  "last_used_at", "counter", "last_followed_up", "is_read_by_pmo", "last_synced_at", "detail_synced_at", "detail_needed", "last_seen_at"]);
// Never copied into the log.
const SECRET = new Set(["public_key", "credential_id", "raw", "pdd", "approvals"]);
// The tables whose changes are written down. Everything else (inventory lines, SAP figures, read markers …) is not:
// an import writes one line of its own.
const LOGGED = new Set(["projects", "comments", "user_profiles", "project_assignments", "project_tasks", "past_project_tasks", "past_projects",
  "past_project_updates", "past_pm_messages", "project_cashflows", "project_risks", "project_attachments", "project_raci", "carry_forward_projects",
  "settings", "lessons_learned", "benefits_realized", "campuses", "cost_centers", "sectors", "segments", "regions", "epdd_pdds",
  "project_deliverables", "board_report_recipients", "board_reports", "google_allowlist",
  "project_todos", "project_pcrs", "project_payments", "pmo_tasks", "pmo_achievements", "pmo_pr_documents", "benefit_realization"]);
const PLACES = { campuses: "Campus", cost_centers: "Cost centre", sectors: "Sector", segments: "Organisation", regions: "Region" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const cut = (s, n) => [...String(s ?? "")].slice(0, n).join("");
const amount = (v, d = 0) => (Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
/** "2026-10-15" → "15 Oct 2026" */
const dayText = (s) => { const [y, m, d] = String(s || "").slice(0, 10).split("-"); return d ? `${d} ${MONTHS[+m - 1]} ${y}` : ""; };
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => !SECRET.has(k)).map((k) => [k, o[k] ?? null]));
const without = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !SECRET.has(k) && !k.startsWith("_")));

export function logLine(t, op, row, old, tables) {
  if (!LOGGED.has(t)) return null;
  const all = (name) => tables[name] || [], r = row || old;
  // "ET.272010-05 Clinical Skills Lab Upgrade": the project's ID goes in front when it has one.
  const named = (p) => (p ? `${/[a-z0-9]/i.test(p.code || "") ? p.code + " " : ""}${p.name}`.trim() : null);
  const proj = (id) => named(all("projects").find((p) => p.id === id));
  const past = (id) => { const p = all("past_projects").find((x) => x.id === id); return p ? `${p.name}${p.fiscal_year ? ` (${p.fiscal_year})` : ""}` : null; };
  const person = (id) => { const u = all("user_profiles").find((x) => x.id === id); return u ? u.full_name || u.username : null; };
  const member = (key) => all("settings").find((s) => s.key === "team_config")?.value?.[key]?.name || key;

  const changed = op !== "UPDATE" ? [] : [...new Set([...Object.keys(row), ...Object.keys(old)])].filter((k) => !IGNORE.has(k) && !k.startsWith("_") && !same(row[k], old[k])).sort();
  if (op === "UPDATE" && !changed.length) return null;
  const has = (k) => changed.includes(k);
  let action = op === "INSERT" ? "created" : op === "UPDATE" ? "updated" : "deleted", summary = null, label = null;
  let details = op === "UPDATE" ? { changed, old: pick(old, changed), new: pick(row, changed) } : without(r);
  const verb = op === "INSERT" ? "added" : op === "UPDATE" ? "updated" : "deleted";
  const line = () => ({ action, entity_id: r.id != null ? String(r.id) : r.key ?? null, summary, details: label != null ? { ...details, label } : details });

  // These are set aside, never deleted one by one: a row that goes with its project or its task writes no line of its own.
  if (op === "DELETE" && ["project_todos", "project_pcrs", "pmo_tasks", "pmo_achievements", "pmo_pr_documents", "benefit_realization"].includes(t)) return null;

  switch (t) {
    // ── lines with their own wording and their own details ──
    case "project_todos": {
      const what = op === "INSERT" ? "added" : row.removed && !old.removed ? "removed" : row.done && !old.done ? "done" : old.done && !row.done ? "reopened" : has("title") || has("due_date") ? "edited" : null;
      if (!what) return null;
      summary = `To-do ${what} on ${proj(r.project_id) || "a project"}: ${cut(r.title, 90)}`; label = cut(r.title, 90);
      details = pick(r, ["project_id", "title", "due_date", "done", "removed"]);
      return line();
    }
    case "project_pcrs": {
      const what = op === "INSERT" ? "read" : row.confirmed && !old.confirmed ? "confirmed" : old.confirmed && !row.confirmed ? "unconfirmed" : has("read_at") ? "read again" : null;
      if (!what) return null;
      label = cut(r.change_name || r.file_name || "PCR", 90); summary = `PCR ${what} on ${proj(r.project_id) || "a project"}: ${label}`;
      details = pick(r, ["project_id", "file_name", "model", "additional_cost", "revised_cost", "confirmed"]);
      return line();
    }
    case "project_payments":
      if (op === "DELETE") return null;
      summary = `Payment ${op === "INSERT" ? "added" : "edited"} on ${proj(r.project_id) || "a project"}: PKR ${amount(r.gross, 2)} to ${cut(r.payee || "—", 80)}`;
      details = { ...pick(r, ["project_id", "paid_on", "gross", "tax", "net", "payee", "source"]), old: op === "UPDATE" ? without(old) : null };
      return line();
    case "pmo_tasks": {
      const what = op === "INSERT" ? "added" : row.removed && !old.removed ? "deleted" : row.done && !old.done ? "completed" : old.done && !row.done ? "reopened"
        : ["list", "title", "note", "priority", "due_date", "project_id", "past_project_id", "pr_made_by"].some(has) ? "edited" : null;
      if (!what) return null;
      const list = r.list === "pmo_todo" ? "PMO To-Do" : r.list === "pending_pr" ? "Pending PRs" : member(r.list);
      summary = `Task ${what} (${list}): ${cut(r.title, 90)}${what === "completed" && r.pr_made_by ? ` · PR made by ${member(r.pr_made_by)}` : ""}`; label = cut(r.title, 90);
      details = pick(r, ["list", "title", "due_date", "priority", "project_id", "past_project_id", "pr_made_by", "done", "removed"]);
      return line();
    }
    case "pmo_achievements": {
      const what = op === "INSERT" ? "added" : row.removed && !old.removed ? "deleted" : ["title", "achieved_on", "details", "category", "credits", "project_id", "past_project_id", "value_pkr"].some(has) ? "edited" : null;
      if (!what) return null;
      summary = `Achievement ${what}: ${cut(r.title, 90)} (achieved ${dayText(r.achieved_on)})`; label = cut(r.title, 90);
      details = pick(r, ["title", "achieved_on", "category", "credit", "credits", "project_id", "past_project_id", "value_pkr", "removed"]);
      return line();
    }
    case "pmo_pr_documents": {
      const what = op === "INSERT" ? "added" : row.removed && !old.removed ? "removed" : row.confirmed && !old.confirmed ? "confirmed" : old.confirmed && !row.confirmed ? "unconfirmed"
        : has("read_at") ? "read" : has("released_on") ? "release date changed" : null;
      if (!what) return null;
      const task = all("pmo_tasks").find((x) => x.id === r.task_id) || {}, cs = r.kind === "cs";
      const where = (task.project_id && proj(task.project_id)) || named(all("past_projects").find((x) => x.id === task.past_project_id)) || "a project";
      const more = cs && r.total_amount != null && (what === "read" || what === "confirmed")
        ? ` · ${r.item_count ?? 0} items · ${r.currency || "PKR"} ${amount(r.total_amount)}${r.approved_vendor ? ` · ${cut(r.approved_vendor, 60)}` : ""}`
        : !cs && r.released_on && what !== "removed" ? ` · released ${dayText(r.released_on)}` : "";
      summary = `PR document ${what} on ${where}: ${cs ? "CS" : "PR released email"} ${cut(r.file_name, 80)}${more}`; label = cut(r.file_name, 90);
      details = { task_id: r.task_id, project_id: task.project_id ?? null, past_project_id: task.past_project_id ?? null,
        ...pick(r, ["kind", "file_name", "item_count", "total_amount", "approved_vendor", "released_on", "confirmed", "removed"]) };
      return line();
    }
    case "benefit_realization": {
      const cols = changed.filter((k) => k !== "updated_by" && k !== "updated_by_name");
      if (op === "UPDATE" && !cols.length) return null;
      const what = op === "INSERT" ? "added" : cols.length === 1 && cols[0] === "removed" ? (row.removed ? "removed" : "restored") : `${cols.join(", ")} updated`;
      summary = `Benefits Realization: ${what} on ${r.project_name} (${r.fiscal_year}, ${{ revenue: "Revenue", patient_experience: "Patient Experience" }[r.category] || "Student Experience"})`;
      label = r.project_name;
      if (op === "UPDATE") details = { changed: cols, old: pick(old, cols), new: pick(row, cols) };
      return line();
    }
    // ── log_activity() ──
    case "projects":
      label = r.name;
      if (op === "UPDATE" && has("workflow_stage")) { action = "stage_changed"; summary = `Project "${r.name}" moved ${old.workflow_stage} -> ${row.workflow_stage}`; }
      else summary = `Project "${r.name}" ${op === "INSERT" ? "created" : verb}`;
      return line();
    case "comments":
      action = op === "INSERT" ? "commented" : op === "UPDATE" ? "comment_edited" : "comment_deleted";
      summary = proj(r.project_id) ? `Update ${op === "INSERT" ? "posted" : op === "UPDATE" ? "edited" : "deleted"} on ${proj(r.project_id)}` : "Comment activity on a project";
      return line();
    case "user_profiles": summary = `User "${r.username}" ${op === "INSERT" ? "created" : op === "UPDATE" ? "updated" : "removed"}`; return line();
    case "project_assignments":
      action = op === "INSERT" ? "assigned" : op === "DELETE" ? "unassigned" : "assignment_updated";
      summary = `${person(r.user_id) || "Someone"} ${op === "INSERT" ? "assigned to" : op === "DELETE" ? "removed from" : "assignment changed on"} ${proj(r.project_id) || "a project"}`;
      return line();
    case "project_tasks": case "past_project_tasks":
      if (op === "UPDATE" && (has("start_date") || has("end_date"))) {
        action = "task_date_changed";
        summary = `Task "${r.name}" moved ${old.start_date || "—"}..${old.end_date || "—"} -> ${row.start_date || "—"}..${row.end_date || "—"}`;
      } else if (op === "UPDATE" && has("pct_complete")) { action = "task_progress"; summary = `Task "${r.name}" progress ${old.pct_complete}% -> ${row.pct_complete}%`; }
      else summary = `Task "${r.name}" ${verb}`;
      return line();
    case "past_projects":
      label = r.name;
      if (op === "UPDATE" && has("pm_user_id")) { action = "assignment_updated"; summary = `Past project "${r.name}" manager changed: ${person(old.pm_user_id) || "none"} -> ${person(row.pm_user_id) || "none"}`; }
      else summary = `Past project "${r.name}" (${r.fiscal_year || "—"}) ${verb}`;
      return line();
    case "past_project_updates":
      action = op === "INSERT" ? "commented" : op === "UPDATE" ? "comment_edited" : "comment_deleted";
      summary = `Follow-up ${op === "INSERT" ? "posted" : op === "UPDATE" ? "edited" : "deleted"} on past project "${past(r.past_project_id) || "—"}": ${cut(r.body, 90)}`;
      return line();
    case "past_pm_messages":
      action = op === "INSERT" ? "commented" : op === "UPDATE" ? "comment_edited" : "comment_deleted";
      summary = `${r.author_role === "pmo" ? "Follow-up chat message to" : "Reply to PMO from"} ${person(r.pm_user_id) || "a project manager"}: ${cut(r.body, 90)}`;
      return line();
    case "project_cashflows": {
      const [y, m] = String(r.month || "").split("-");
      summary = `Cash flow ${verb}: ${proj(r.project_id) || r.project_name || "—"} ${m ? `${MONTHS[+m - 1]} ${y}` : ""}, PKR ${amount(r.amount)} (${r.bucket || "capex"})`;
      return line();
    }
    case "project_risks": label = r.title; summary = `Risk "${r.title}" ${verb} on ${proj(r.project_id) || "—"}`; return line();
    case "project_attachments":
      label = r.file_name; if (op === "INSERT") action = "uploaded";
      summary = `File "${r.file_name}" ${op === "INSERT" ? "uploaded to" : op === "UPDATE" ? "updated on" : "removed from"} ${proj(r.project_id) || "—"}`;
      return line();
    case "project_raci": summary = `RACI ${r.raci_role}: ${r.person_name || person(r.user_id) || "—"} ${verb} on ${proj(r.project_id) || "—"}`; return line();
    case "carry_forward_projects":
      label = r.name; summary = `Carry-forward "${r.name}" ${verb}${op === "UPDATE" && has("amount") ? ` (PKR ${amount(old.amount)} -> ${amount(row.amount)})` : ""}`;
      return line();
    case "settings":
      label = r.key;
      if (op === "UPDATE" && isObj(old.value) && isObj(row.value)) {
        // Only the parts inside the setting that changed.
        const keys = [...new Set([...Object.keys(row.value), ...Object.keys(old.value)])].filter((k) => !same(row.value[k], old.value[k])).sort();
        if (!keys.length) return null;
        details = { changed: keys, old: pick(old.value, keys), new: pick(row.value, keys) };
        summary = `Setting "${r.key}" updated: ${keys.join(", ")}`;
      } else summary = `Setting "${r.key}" ${verb}`;
      return line();
    case "lessons_learned": case "benefits_realized":
      label = r.title; summary = `${t === "lessons_learned" ? "Lesson learned" : "Benefit"} "${r.title}" ${verb} on ${proj(r.project_id) || "—"}`;
      return line();
    case "epdd_pdds": {
      label = r.pdd_number || "PDD";
      if (op === "INSERT") { action = "pdd_received"; summary = `${label} "${r.project_name}" (${r.campus || "—"}) arrived from e-Proposal`; }
      else if (op === "DELETE") summary = `${label} "${r.project_name}" removed`;
      else if (has("linked_project_id") || has("link_source")) {
        action = "pdd_linked";
        summary = row.linked_project_id == null ? `${label} unlinked from CAPEX project ${proj(old.linked_project_id) || "—"}`
          : `${label} linked to CAPEX project ${proj(row.linked_project_id) || "—"} (${row.link_source || "—"})`;
      } else if (has("queue") || has("epdd_status")) {
        action = "pdd_status"; summary = `${label} "${r.project_name}" on e-Proposal: ${old.epdd_status || old.queue || "—"} -> ${row.epdd_status || row.queue || "—"}`;
      } else if (has("seen_at") && row.seen_at) { action = "pdd_opened"; summary = `${label} "${r.project_name}" opened on PMO Review`; }
      else if (has("content_hash")) { action = "pdd_changed"; summary = `${label} "${r.project_name}" changed on e-Proposal`; }
      else return null;
      return line();
    }
    default:
      if (PLACES[t]) { label = r.name; summary = `${PLACES[t]} "${r.name}" ${verb}${op === "UPDATE" && has("name") ? ` (renamed from "${old.name}")` : ""}`; return line(); }
      // The tables the database names plainly ("project_deliverables updated"): here with a person's words, because
      // a visitor reads the line without knowing the tables.
      if (t === "project_deliverables") { label = r.revised_title || r.title; summary = `Deliverable "${label}" ${verb} on ${proj(r.project_id) || "a project"}`; }
      else if (t === "board_report_recipients") {
        const rep = all("board_reports").find((x) => x.id === r.report_id);
        summary = `Monthly report ${rep?.period ? `"${rep.title}"` : ""} ${op === "INSERT" ? "shared with" : row?.removed && !old?.removed ? "no longer shared with" : has("seen_at") ? "opened by" : "sharing updated for"} ${person(r.user_id) || "someone"}`.replace(/ {2,}/g, " ");
      } else if (t === "board_reports") return null;   // the page writes its own line (published, refreshed, discarded)
      else if (t === "google_allowlist") { label = r.full_name || r.email; summary = `Sign-in list: ${label} ${op === "INSERT" ? "added" : op === "DELETE" ? "removed" : has("active") ? (row.active ? "switched on" : "switched off") : "updated"}`; }
      else summary = `${t.replace(/_/g, " ")} ${verb}`;
      return line();
  }
}
