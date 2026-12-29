// Portfolio demo: what the portal's database does by itself when something is saved.
//   before(t, row, old)      stamps and guards: who and when, a delivered percentage, a frozen report, a role only the
//                            super admin may change; the copy of the row is changed in place, or the change is refused
//   after(t, op, row, old)   what follows from it: the actual start from a release date, an update's lines onto the
//                            Deliverables tab, a renamed site on every project, the carry-forward card, removed children
// Used by demoBackend.js for every change, whoever makes it. Who may change what is in demoPolicy.js.
const TEAM = ["head_pmo", "manager_pmo", "exec_pmo", "po1", "po2", "mto1"];
const CREDITED = TEAM.slice(0, 5);
const PR_MAKERS = new Set(["exec_pmo", "po1", "po2"]);
const REVISED = ["revised_title", "revised_qty", "revised_unit", "revised_unit_cost", "revised_total", "revised_reason"];
const APPROVED_PDD = new Set(["PMO Approved", "All Approved"]);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const text = (s) => String(s ?? "").trim();
const numberOf = (v) => { const s = String(v ?? "").replace(/[^0-9.-]/g, ""); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null; };
/** A deliverable line that is an item: not a contingency, sales-tax or income-tax line. */
export const isItem = (t) => !/^\s*(\d+(\.\d+)?\s*%\s*)?(contingenc|sales\s*tax|gst\b|withholding|income\s*tax)/i.test(String(t ?? ""));

// What a new row holds in the columns the page did not send.
export const DEFAULTS = {
  projects: { portfolio: "capex", workflow_stage: "pdd_not_submitted", su_requested_amount: 0, df_recommended_amount: 0, bac: 0, amount_released: 0, payments_made: 0,
    actual_cost: 0, pct_complete: 0, is_carry_forward: false, payments_pending: false, scope_change: false, pcr: false },
  project_tasks: { pct_complete: 0, status: "not_started", is_milestone: false, sort_order: 0 }, past_project_tasks: { pct_complete: 0, status: "not_started", is_milestone: false, sort_order: 0 },
  comments: { kind: "comment", is_read_by_pmo: false }, past_project_updates: { kind: "message" },
  project_risks: { status: "open", probability: "medium", impact: "medium" }, project_deliverables: { source: "pmo", currency: "PKR", confirmed: true, superseded: false, status: "not_started" },
  project_attachments: { kind: "document", sort_order: 0 }, project_cashflows: { bucket: "capex" }, past_projects: { status: "open" },
  project_todos: { done: false, removed: false }, pmo_tasks: { priority: "normal", done: false, removed: false },
  pmo_achievements: { category: "other", credit: "team", removed: false }, pmo_pr_documents: { confirmed: false, removed: false },
  project_pcrs: { confirmed: false }, benefit_realization: { removed: false }, inventory_items: { is_service: false, sap_deleted: false },
  board_reports: { kind: "monthly", status: "draft" }, board_report_recipients: { removed: false }, google_allowlist: { active: true },
  user_profiles: { is_active: true, notify_email: true, whatsapp_opt_in: false }, ai_suggestions: { status: "open" },
};
// The columns of tables that start empty (their first row has no neighbour to copy them from).
export const COLUMNS = {
  past_project_tasks: ["past_project_id", "parent_id", "name", "owner", "start_date", "end_date", "baseline_start", "baseline_end", "pct_complete", "is_milestone", "status", "sort_order", "notes", "created_by", "created_at", "updated_at"],
  project_pcrs: ["project_id", "attachment_id", "file_name", "pcr_date", "form_project_id", "form_project_name", "strategic_unit", "change_name", "pcr_label", "problem", "description", "justification", "impact", "change_types", "currency",
    "baseline_cost", "additional_cost", "revised_cost", "baseline_duration", "start_date", "finish_date", "deliverables", "approvals", "checks", "model", "read_at", "confirmed", "confirmed_at", "confirmed_by", "created_at", "updated_at"],
  pmo_pr_documents: ["task_id", "kind", "file_name", "file_path", "mime_type", "size_bytes", "reading", "model", "read_at", "read_error", "item_count", "approved_vendor", "total_amount", "currency", "released_on", "email_subject",
    "confirmed", "confirmed_at", "confirmed_by", "removed", "created_at", "created_by", "updated_at"],
  snapshots: ["created_at"],
};
const CREATED_BY = new Set(["project_todos", "project_payments", "pmo_tasks", "pmo_achievements", "pmo_pr_documents", "benefit_realization", "board_reports", "past_projects", "project_tasks", "past_project_tasks", "project_risks", "projects"]);
// Rows that go with their parent: [child table, its column]. "keep" only loses the link.
const CHILDREN = {
  projects: [["project_assignments", "project_id"], ["comments", "project_id"], ["project_tasks", "project_id"], ["project_attachments", "project_id"], ["project_risks", "project_id"], ["project_raci", "project_id"],
    ["project_cashflows", "project_id"], ["lessons_learned", "project_id"], ["benefits_realized", "project_id"], ["project_payments", "project_id"], ["project_todos", "project_id"], ["project_pcrs", "project_id"], ["project_deliverables", "project_id"],
    ["epdd_pdds", "linked_project_id", "keep"], ["pmo_tasks", "project_id", "keep"], ["pmo_achievements", "project_id", "keep"], ["inventory_items", "project_id", "keep"]],
  past_projects: [["past_project_updates", "past_project_id"], ["past_project_tasks", "past_project_id"], ["past_pm_messages", "past_project_id", "keep"], ["pmo_tasks", "past_project_id", "keep"], ["pmo_achievements", "past_project_id", "keep"], ["inventory_items", "past_project_id", "keep"]],
  comments: [["comments", "parent_id"], ["comment_reads", "comment_id"]],
  project_tasks: [["project_tasks", "parent_id"]], past_project_tasks: [["past_project_tasks", "parent_id"]],
  user_profiles: [["project_assignments", "user_id"], ["project_raci", "user_id", "keep"], ["past_projects", "pm_user_id", "keep"], ["past_pm_messages", "pm_user_id"], ["past_chat_reads", "user_id"], ["comment_reads", "user_id"], ["board_report_recipients", "user_id"]],
};
// No two rows alike in these columns.
const UNIQUE = {
  project_assignments: [["user_id", "project_id"]], inventory_items: [["po_number", "po_item"]], benefit_realization: [["fiscal_year", "category", "project_code"]],
  campuses: [["name"]], sectors: [["name"]], segments: [["name"]], regions: [["name"]], user_profiles: [["username"]], project_pcrs: [["attachment_id"]],
};

/**
 * db: { me, tables, nowIso(), today(), fail(message, code), insert(t, row), update(t, row, patch), remove(t, row) }
 * (insert / update / remove make a change in the database's own name: triggers and the log line, no access check).
 */
export function makeTriggers(db) {
  const { me, tables, nowIso, today, fail } = db;
  const all = (t) => tables[t] || [];
  const pmo = me.role === "pmo";
  const superAdmin = () => all("super_admins").some((s) => s.user_id === me.id);
  const isSuper = (id) => all("super_admins").some((s) => s.user_id === id);

  /** Every column a row of this table has, with the database's defaults (the row is filled in place). */
  function fill(t, row) {
    const sample = all(t)[0];
    for (const k of sample ? Object.keys(sample) : COLUMNS[t] || []) if (!(k in row) && k !== "id") row[k] = undefined;
    for (const [k, v] of Object.entries(DEFAULTS[t] || {})) if (row[k] === undefined) row[k] = v;
    for (const k of ["created_at", "uploaded_at", "assigned_at", "added_at", "first_seen_at", "imported_at"]) if (k in row && row[k] == null) row[k] = nowIso();
    if (t === "comment_reads" || t === "past_chat_reads") row.read_at ??= nowIso();
    if (!("created_at" in row) && !sample && COLUMNS[t]) row.created_at = nowIso();
    if ("updated_at" in row && row.updated_at == null) row.updated_at = nowIso();
    if (CREATED_BY.has(t) && row.created_by == null) row.created_by = me.id;
    for (const k of Object.keys(row)) if (row[k] === undefined) row[k] = null;
    if (t === "pmo_achievements" || t === "project_pcrs") for (const k of ["credits", "change_types", "deliverables", "approvals", "checks"]) if (k in row && row[k] == null) row[k] = [];
  }

  function before(t, row, old) {
    if (old && "updated_at" in old) row.updated_at = nowIso();
    for (const cols of UNIQUE[t] || []) {
      if (cols.some((c) => row[c] == null || row[c] === "") || (old && cols.every((c) => same(row[c], old[c])))) continue;
      const low = (v) => (t === "user_profiles" ? String(v).toLowerCase() : String(v));
      if (all(t).some((x) => x !== old && cols.every((c) => x[c] != null && low(x[c]) === low(row[c])))) fail(`duplicate key value violates unique constraint "${t}_${cols.join("_")}_key"`, "23505");
    }
    switch (t) {
      case "projects":
        if (row.budget_release_date && row.budget_release_date !== old?.budget_release_date) row.actual_start_date = row.budget_release_date;
        if (row.campus_id !== old?.campus_id || !old) { const c = all("campuses").find((x) => x.id === row.campus_id); row.campus = c ? c.name : row.campus_id ? row.campus : (old ? null : row.campus ?? null); }
        break;
      case "past_projects":
        if (row.budget_release_date && row.budget_release_date !== old?.budget_release_date) row.actual_start_date = row.budget_release_date;
        break;
      case "project_tasks": case "past_project_tasks":
        // The agreed plan (baseline) is the PMO's: a manager's change to it is refused.
        if (!pmo && (old ? !same(row.baseline_start, old.baseline_start) || !same(row.baseline_end, old.baseline_end) : row.baseline_start || row.baseline_end)) fail("Only the PMO can change the baseline", "42501");
        break;
      case "comments": commentBefore(row, old); break;
      case "past_project_updates":
        if (old) {
          if (["kind", "pct_complete", "justification"].some((k) => !same(row[k], old[k])) || (old.kind !== "message" && old.kind != null && ["past_project_id", "body", "author_id", "author_name", "author_role", "created_at"].some((k) => !same(row[k], old[k]))))
            fail("A status request or answer cannot be changed", "42501");
        } else {
          if (row.kind !== "message") row.created_at = nowIso();
          const n = Number(row.pct_complete), okAnswer = row.pct_complete != null && Number.isInteger(n) && n >= 0 && n <= 100 && text(row.justification).length >= 10;
          if (row.kind === "status" ? !okAnswer : row.pct_complete != null || row.justification != null) fail('new row for relation "past_project_updates" violates check constraint "past_updates_status_chk"', "23514");
        }
        break;
      case "past_pm_messages":
        if (!text(row.body) || row.body.length > 4000) fail('new row for relation "past_pm_messages" violates check constraint "past_pm_messages_body_check"', "23514");
        break;
      case "project_deliverables": {
        const revised = REVISED.some((k) => !same(row[k], old?.[k]));
        if (revised) {
          if (!text(row.revised_title) && REVISED.some((k) => row[k] != null && row[k] !== "")) fail("A revision needs the revised item", "23514");
          const on = !!text(row.revised_title), u = all("user_profiles").find((x) => x.id === me.id);
          Object.assign(row, { revised_at: on ? nowIso() : null, revised_by: on ? me.id : null, revised_by_name: on ? u?.full_name || u?.username || null : null });
        }
        break;
      }
      case "project_todos": case "pmo_tasks":
        if (!text(row.title)) fail(`new row for relation "${t}" violates check constraint "${t}_title_check"`, "23514");
        if (old) { row.created_at = old.created_at; row.created_by = old.created_by; if (old.removed) row.removed = true; } else row.removed = false;
        if (row.done && !old?.done) { row.done_at = nowIso(); if (t === "pmo_tasks") row.done_by = me.id; }
        else if (row.done) { row.done_at = old.done_at; if (t === "pmo_tasks") row.done_by = old.done_by; }
        else { row.done_at = null; if (t === "pmo_tasks") { row.done_by = null; row.pr_made_by = null; } }
        if (t === "pmo_tasks") {
          const named = (row.project_id ? 1 : 0) + (row.past_project_id ? 1 : 0);
          if (row.list === "pending_pr" ? named > 1 : named) fail('new row for relation "pmo_tasks" violates check constraint "pmo_tasks_pr_project"', "23514");
          if (row.pr_made_by && (row.list !== "pending_pr" || !PR_MAKERS.has(row.pr_made_by))) fail('new row for relation "pmo_tasks" violates check constraint "pmo_tasks_pr_made_by_check"', "23514");
        }
        break;
      case "pmo_achievements":
        if (!text(row.title) || !row.achieved_on) fail("An achievement needs a title and a date", "23514");
        if (row.project_id && row.past_project_id) fail("An achievement names one project at most", "23514");
        if (row.value_pkr != null && Number(row.value_pkr) < 0) fail("The value cannot be negative", "23514");
        row.credits = CREDITED.filter((k) => (row.credits || []).includes(k)); row.credit = row.credits[0] || "team";
        if (old) { row.created_at = old.created_at; row.created_by = old.created_by; if (old.removed) row.removed = true; } else row.removed = false;
        break;
      case "pmo_pr_documents":
        if (old) { for (const k of ["task_id", "kind", "file_path", "created_at", "created_by"]) row[k] = old[k]; if (old.removed) row.removed = true; }
        else { row.removed = false; if (!all("pmo_tasks").some((x) => x.id === row.task_id && x.list === "pending_pr")) fail("A PR document belongs to a Pending PR task", "23514"); }
        confirmed(row, old);
        break;
      case "project_pcrs": confirmed(row, old); break;
      case "benefit_realization": {
        const u = all("user_profiles").find((x) => x.id === me.id);
        row.updated_by = me.id; row.updated_by_name = u?.full_name || u?.username || null;
        if (row.category !== "revenue" && (row.revenue != null || row.revenue_as_of != null)) fail('new row for relation "benefit_realization" violates check constraint "benefit_revenue_only"', "23514");
        for (const k of ["budget", "revenue"]) if (row[k] != null && Number(row[k]) < 0) fail(`The ${k} cannot be negative`, "23514");
        break;
      }
      case "project_payments":
        for (const k of ["gross", "tax", "net"]) if (Number(row[k]) < 0) fail(`new row for relation "project_payments" violates check constraint "project_payments_${k}_check"`, "23514");
        break;
      case "inventory_items": {
        const qty = Number(row.qty) || 0, open = Number(row.open_qty) || 0, value = Number(row.open_value) || 0;
        row.delivery_status = open <= 0 && value <= 0 ? "delivered" : open > 0 && open < qty ? "partly" : "not_delivered";
        break;
      }
      case "board_reports":
        if (!old) break;
        if (old.status === "draft") { if (row.status === "published") { row.published_by = me.id; row.published_at = nowIso(); } break; }
        if (["period", "title", "kind", "status", "as_at", "figures", "calc_version", "note", "created_by", "created_at", "published_by", "published_at"].some((k) => !same(row[k], old[k])))
          fail(`This report is already ${old.status}; it can no longer change`, "P0001");
        break;
      case "board_report_recipients": if (!old && row.added_by == null) row.added_by = me.id; break;
      case "google_allowlist": {
        row.email = text(row.email).toLowerCase();
        const sup = superAdmin();
        if (!sup && row.role === "pmo" && !old) fail("Only the super admin can add a PMO account", "P0001");
        if (!sup && old && !same(row.role, old.role)) fail("Only the super admin can change roles", "P0001");
        if (!sup && old?.role === "pmo" && (!same(row.active, old.active) || !same(row.email, old.email))) fail("Only the super admin can change a PMO account", "P0001");
        if (!old) { row.added_by = me.id; row.added_at = nowIso(); }
        break;
      }
      case "user_profiles":
        if (!old) break;
        if (!same(row.role, old.role) && !superAdmin()) fail("Only the super admin can change roles", "P0001");
        if (isSuper(old.id) && old.id !== me.id && ["is_active", "email", "username"].some((k) => !same(row[k], old[k]))) fail("Only the super admin can change the super admin account", "P0001");
        break;
      case "sap_projects":
        if (row.prior_released != null && Number(row.prior_released) < 0) fail("The earlier release cannot be negative", "23514");
        break;
      case "ai_suggestions":
        if (old && row.status !== old.status) { row.decided_at = row.status === "open" ? null : nowIso(); row.decided_by = row.status === "open" ? null : me.id; }
        break;
      default:
    }
  }
  function confirmed(row, old) {
    if (row.confirmed && !old?.confirmed) { row.confirmed_at = nowIso(); row.confirmed_by = me.id; }
    if (!row.confirmed) { row.confirmed_at = null; row.confirmed_by = null; }
  }
  // Ordinary posts are free; a request for an update and the manager's answer are checked and stay as they were sent.
  function commentBefore(row, old) {
    if (old) {
      const kind = old.kind || "comment";
      if (!same(row.kind || "comment", kind) || !same(row.project_id, old.project_id) || (kind !== "comment" && ["body", "data", "author_id", "author_name", "author_role", "created_at", "parent_id"].some((k) => !same(row[k], old[k]))))
        fail("A request or update cannot be changed", "42501");
      return;
    }
    const parent = row.parent_id && all("comments").find((c) => c.id === row.parent_id);
    if (parent) row.project_id = parent.project_id;
    if (row.kind === "comment") return;
    row.created_at = nowIso();
    if (row.parent_id) fail('new row for relation "comments" violates check constraint "comments_kind_root_chk"', "23514");
    if (row.kind !== "update") return;
    const d = row.data || {}, lines = Array.isArray(d.lines) ? d.lines : [];
    if (!["on_track", "at_risk", "delayed"].includes(d.overall) || typeof d.pct !== "number" || d.pct < 0 || d.pct > 100 || text(row.body).length < 20)
      fail('new row for relation "comments" violates check constraint "comments_update_shape_chk"', "23514");
    const bad = lines.filter((l) => !["arrived", "ordered", "not_yet"].includes(l?.status)).length;
    if (bad) fail(`Every deliverable needs a status: Arrived, Ordered or Not yet (${bad} not valid)`, "23514");
    if (new Set(lines.map((l) => l.id)).size !== lines.length) fail("A deliverable is listed twice in this update", "23514");
    const missing = all("project_deliverables").filter((x) => x.project_id === row.project_id && x.confirmed && !x.superseded && isItem(x.title) && !lines.some((l) => l.id === x.id && text(l.comment).length >= 2)).length;
    if (missing) fail(`Every deliverable needs a status and a comment (${missing} missing)`, "23514");
  }

  function after(t, op, row, old) {
    if (t === "carry_forward_projects") carryCard();
    if (op === "DELETE") return;
    if (t === "comments" && op === "INSERT" && row.kind === "update") {
      const there = new Set(["delivered", "installed", "handed_over"]);
      for (const l of row.data?.lines || []) {
        const d = all("project_deliverables").find((x) => x.id === l.id && x.project_id === row.project_id && x.confirmed && !x.superseded);
        if (!d) continue;
        const was = there.has(d.status);
        db.update("project_deliverables", d, {
          status: l.status === "arrived" ? (was ? d.status : "delivered") : l.status === "ordered" ? "ordered" : "not_started",
          status_date: l.status === "not_yet" ? null : l.status === "arrived" ? (was && d.status_date) || today() : (d.status === "ordered" && d.status_date) || today(),
          note: text(l.comment).slice(0, 500),
        });
      }
    }
    if ((t === "past_project_updates" || (t === "past_pm_messages" && row.past_project_id)) && op === "INSERT") {
      const p = all("past_projects").find((x) => x.id === row.past_project_id);
      if (p) db.update("past_projects", p, { last_followed_up: today() });
    }
    if (t === "epdd_pdds" && row.linked_project_id && (op === "INSERT" || ["pdd", "epdd_status", "linked_project_id"].some((k) => !same(row[k], old[k])))) syncDeliverables(row.linked_project_id);
    if (t === "project_attachments" && op === "INSERT") syncDeliverables(row.project_id);
    if (t === "campuses" && op === "UPDATE" && row.name !== old.name) for (const p of all("projects")) if (p.campus_id === row.id) db.update("projects", p, { campus: row.name });
    if (t === "google_allowlist") {
      const u = all("user_profiles").find((x) => text(x.email).toLowerCase() === row.email);
      if (u && !isSuper(u.id) && ["full_name", "designation", "role"].some((k) => !same(u[k], row[k]))) db.update("user_profiles", u, { full_name: row.full_name, designation: row.designation, role: row.role });
    }
  }
  /** What goes, or loses its link, with a removed row; called before the row itself is taken out. */
  function cascade(t, row) {
    for (const [child, col, keep] of CHILDREN[t] || []) for (const c of [...all(child)]) if (c[col] === row.id && c !== row) { if (keep) db.update(child, c, { [col]: null }); else db.remove(child, c); }
  }

  // The dashboard's Carry Forward card always says the list's own total.
  function carryCard() {
    const s = all("settings").find((x) => x.key === "dashboard_kpis"), rows = all("carry_forward_projects"), card = s?.value?.carry_forward;
    if (!card) return;
    const total = rows.reduce((n, r) => n + (Number(r.amount) || 0), 0), next = { ...card, value: (total / 1e6).toFixed(1) + "M", sub: `${rows.length} projects from prior FY` };
    if (!same(card, next)) db.update("settings", s, { value: { ...s.value, carry_forward: next } });
  }

  const hasDeliverables = (id) => all("projects").some((p) => p.id === id && p.portfolio === "capex")
    && (all("epdd_pdds").some((e) => e.linked_project_id === id && APPROVED_PDD.has(e.epdd_status))
      || all("project_attachments").some((a) => a.project_id === id && /^e?pdd|charter/i.test(a.file_name || ""))
      || all("project_deliverables").some((d) => d.project_id === id && d.source === "pcr" && !d.superseded));
  /** The linked proposal's cost table becomes the project's deliverables; a changed price keeps the old one beside it. */
  function syncDeliverables(id) {
    if (!id || !hasDeliverables(id)) return;
    const when = (e) => String(e.changed_at || e.source_updated_at || e.first_seen_at || "");
    const e = all("epdd_pdds").filter((x) => x.linked_project_id === id).sort((a, b) => APPROVED_PDD.has(b.epdd_status) - APPROVED_PDD.has(a.epdd_status) || when(b).localeCompare(when(a)))[0];
    if (!e) return;
    const items = e.pdd?.items || [], mine = () => all("project_deliverables").filter((d) => d.project_id === id);
    items.forEach((it, i) => {
      const n = i + 1, line = { pdd_id: e.id, title: text(it.description) || `Line ${n}`, qty: numberOf(it.qty), unit: it.unit ?? null, unit_cost: numberOf(it.unit_cost), total: numberOf(it.total), currency: e.pdd?.currency || e.currency || "PKR", superseded: false };
      const have = mine().find((d) => d.source === "pdd" && d.line_no === n);
      if (!have) return db.insert("project_deliverables", { project_id: id, source: "pdd", line_no: n, sort_order: n, ...line });
      const moved = ["qty", "unit_cost", "total"].some((k) => (have[k] ?? null) !== (line[k] ?? null) && Number(have[k]) !== Number(line[k]));
      if (moved) Object.assign(line, { prev_unit_cost: have.unit_cost, prev_total: have.total, price_changed_at: nowIso() });
      if (Object.keys(line).some((k) => !same(have[k], line[k]))) db.update("project_deliverables", have, line);
    });
    for (const d of mine()) if (!d.superseded && ((d.source === "pdd" && d.line_no > items.length) || (d.source === "charter" && items.length))) db.update("project_deliverables", d, { superseded: true });
  }
  return { fill, before, after, cascade, hasDeliverables, syncDeliverables };
}
