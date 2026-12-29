// One JSON store of invented data for the check kit: the portal's tables and views, plus the SAP tables.
// Everything here is fictional. The same seed always gives the same store.
//   import { build } from "./data.mjs"           → { tables, meta }
//   node scripts/check/data.mjs [out.json]        → writes it, or prints the row counts
// Base: docs/plans/pmo-simulation/prototype/gen.mjs (48 CAPEX + 3 investment projects), run in a temporary folder.
import { mkdtempSync, copyFileSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { aiRows } from "./data-ai.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROTO = join(HERE, "../../docs/plans/pmo-simulation/prototype");
const SYNC = "2026-12-27T05:10:00Z";                         // the last SAP read
const iso = (d, t = "06:00:00Z") => `${d}T${t}`;
const plus = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function base() {
  const dir = mkdtempSync(join(tmpdir(), "pmo-check-"));
  try {
    for (const f of ["gen.mjs", "reportCalc.mjs", "review.mjs", "asset-sizes.json"]) copyFileSync(join(PROTO, f), join(dir, f));
    execFileSync(process.execPath, ["gen.mjs"], { cwd: dir, stdio: "ignore" });
    // SAP's own ID form: IT/RU . 2-digit year (27 = FY 26-27) . 4-digit profit centre - running number; a cost centre is the profit centre + 000
    const raw = readFileSync(join(dir, "seed.json"), "utf8")
      .replaceAll("EU.271040-05", "RU.261040-09").replaceAll("ET.273010-05", "IT.263010-09")   // two projects carried over from FY 25-26
      .replace(/\b(E[UT])\.2([345])9(\d{3})-/g, (_, o, y, c) => `${o === "EU" ? "RU" : "IT"}.2${+y + 1}${c}0-`)
      .replace(/\bEU\./g, "RU.").replace(/\bET\./g, "IT.").replace(/\(Code:9(\d{3})000\)/g, "(Code:$10000)");
    // Names as long as the real ones (40 to 60 characters), in every table that repeats them.
    return JSON.parse(Object.entries(LONG).reduce((x, [a, b]) => x.replaceAll(a, b), raw));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const LONG = { "Main Library Digital Commons": "Renovation and Furnishing of Main Library Digital Commons", "Dental Unit Chairs Replacement": "Replacement of Dental Unit Chairs at Hillview Dental College",
  "Hospital Pharmacy Automation": "Hospital Pharmacy Automation and Cold Chain Storage", "Westfield Biology Lab Renovation": "Renovation of Biology and Biochemistry Labs at Westfield", "Riverside OPD Waiting Area": "Riverside Hospital OPD Waiting Area and Reception Upgrade" };
const PC = {   // profit centre → name, site (or site by store), Trust / University
  1010: ["Facilities Northbridge", "Northbridge", "RU"], 1020: ["IT Services", { 2101: "Northbridge", 2106: "Hostels" }, "RU"], 1030: ["University Library", "Northbridge", "RU"],
  1040: ["Lakeside Campus Administration", "Lakeside", "RU"], 1050: ["Eastgate Campus Administration", "Eastgate", "RU"], 1060: ["Westfield School of Sciences", "Westfield", "RU"],
  1070: ["Student Affairs", "Hostels", "RU"], 2010: ["Hillview Medical College", "Hillview", "IT"], 2020: ["Hillview Dental College", "Hillview", "IT"],
  3010: ["Riverside Teaching Hospital", "Riverside Hospital", "IT"], "0010": ["Central Office Administration", "Central Office", "IT"], "0020": ["Investments Office", "Central Office", "IT"],
};
const NO_NAME = ["4090", "4110"];                              // profit centres missing from the setting: "Site not known"

export function build() {
  const seed = base(), t = seed.tables, R = rng(20261227);
  const pick = (a) => a[Math.floor(R() * a.length)], int = (a, b) => a + Math.floor(R() * (b - a + 1)), round = (n, s = 500) => Math.round(n / s) * s;
  let n = 0; const uid = (p) => `${p}-0000-4000-8000-${String(++n).padStart(12, "0")}`;
  const PMO = t.user_profiles.find((u) => u.role === "pmo"), users = t.user_profiles, pms = users.filter((u) => u.role === "project_manager" && u.is_active), guests = users.filter((u) => u.role === "guest");
  const P = t.projects, code = new Map(P.map((p) => [p.code, p])), HEAD = guests[2], VIEWER = guests[3];
  const DESIG = { pmo: "Project Management Office", project_manager: "Manager Projects", guest: "Director" };
  users.forEach((u, i) => Object.assign(u, { designation: DESIG[u.role], updated_at: u.created_at, secondary_email: null, last_seen_at: iso("2026-12-27", `0${i % 9}:10:00Z`) }));
  PMO.full_name = "PMO Demo"; for (const k of ["comments", "past_project_updates", "past_pm_messages"]) for (const r of t[k]) if (r.author_id === PMO.id) r.author_name = "PMO Demo";
  t.cost_centers.forEach((c) => { c.code = c.code.slice(1) + "0"; });
  for (const k of ["projects", "project_metrics"]) t[k].forEach((p, i) => { p.pcr = [34, 36, 40].includes(i); });
  const LIB = P[34];   // the project the Simulation follows: everything a project can hold

  // ── Past Projects: 16 from the base, the two carried-over ones, two more ──
  const pastRow = (o) => ({ campus: o.campus, status: "open", reason_open: "In Progress", notes: null, last_followed_up: null, end_date: null, revised_end_date: null, actual_end_date: null, created_by: PMO.id, created_at: iso("2026-09-15"), updated_at: iso("2026-09-15"),
    pm_user_id: pms[0].id, start_date: o.budget_release_date, actual_start_date: o.budget_release_date, ...o, id: uid("9a570002") });
  const carried = { "RU.261040-09": 9000000, "IT.263010-09": 12000000 };
  const morePast = Object.entries(carried).map(([c, v]) => { const p = code.get(c), a = t.project_assignments.find((x) => x.project_id === p.id);
    return pastRow({ code: c, name: p.name, campus: p.campus, fiscal_year: "FY 25-26", approved_amount: v, released_amount: v, pm_user_id: a?.user_id || pms[0].id, budget_release_date: "2026-02-10" }); });
  morePast.push(pastRow({ code: "RU.251030-05", name: "Library Study Pods", campus: "Northbridge", fiscal_year: "FY 24-25", approved_amount: 3360000, released_amount: 3360000, pm_user_id: pms[1].id, budget_release_date: "2025-01-20", reason_open: "No progress" }),
    pastRow({ code: "IT.262010-06", name: "Hillview Simulation Room Audio", campus: "Hillview", fiscal_year: "FY 25-26", approved_amount: 5475000, released_amount: 5475000, pm_user_id: guests[0].id, budget_release_date: "2025-10-06" }));
  t.past_projects.push(...morePast);
  t.past_project_updates.forEach((u) => Object.assign(u, { kind: "message", pct_complete: null, justification: null }));
  const open = t.past_projects.filter((p) => p.status === "open");
  open.slice(0, 9).forEach((p, i) => {
    t.past_project_updates.push({ id: uid("0b0a0002"), past_project_id: p.id, author_id: PMO.id, author_name: PMO.full_name, author_role: "pmo", body: "Status requested\nPlease say how far the work is and what is still open.", created_at: iso(plus("2026-12-01", i)), kind: "status_request", pct_complete: null, justification: null });
    const u = users.find((x) => x.id === p.pm_user_id);
    const WHY = ["Snags are closed and the completion document is with Finance for the final payment.", "All furniture is in place. We are waiting for the last delivery of partitions, which the vendor has promised for the first week of January.",
      "The contractor returned to site on 8 December. Flooring and paint are finished; the reception desk and the signs are left.", "Work on site is finished. The final bill is under review, and we expect to close the project in January.",
      "Two of the five rooms are done. The rest wait for the exam period to end, so the crew returns on 4 January.", "Equipment has arrived and passed inspection; installation starts as soon as the electrical work is signed off."];
    if (i < 6) { const pct = [70, 85, 60, 95, 40, 60][i]; t.past_project_updates.push({ id: uid("0b0a0002"), past_project_id: p.id, author_id: u.id, author_name: u.full_name, author_role: u.role, body: `Status: ${pct}% completed. ${WHY[i]}`, created_at: iso(plus("2026-12-03", i)), kind: "status", pct_complete: pct, justification: WHY[i] }); }
  });
  const sumRow = t.past_project_summary[0];
  t.past_project_summary = t.past_projects.map((p) => {
    const ups = t.past_project_updates.filter((u) => u.past_project_id === p.id).sort((a, b) => a.created_at < b.created_at ? 1 : -1), pm = users.find((u) => u.id === p.pm_user_id);
    const st = ups.find((u) => u.kind === "status"), rq = ups.filter((u) => u.kind === "status_request"), wait = rq.filter((u) => !st || u.created_at > st.created_at).pop();
    return { ...Object.fromEntries(Object.keys(sumRow).map((k) => [k, p[k] ?? null])), pm_name: pm?.full_name || null, pm_email: pm?.email || null, update_count: ups.length, last_update_at: ups[0]?.created_at || null, last_update_role: ups[0]?.author_role || null, days_since_followup: null,
      status_requested_at: rq[0]?.created_at || null, status_requested_by: rq[0]?.author_name || null, status_pending_since: wait?.created_at || null, status_at: st?.created_at || null, status_pct: st?.pct_complete ?? null, status_justification: st?.justification || null, status_by: st?.author_name || null };
  });
  const task = (fk, id, name, i, o = {}) => ({ id: uid("7a5c0001"), [fk]: id, parent_id: null, name, owner: "Site team", start_date: plus("2026-03-01", i * 20), end_date: plus("2026-03-25", i * 24), baseline_start: plus("2026-03-01", i * 20), baseline_end: plus("2026-03-20", i * 22), pct_complete: 100, is_milestone: false, status: "done", notes: null, sort_order: i, predecessor_id: null, created_by: PMO.id, created_at: iso("2026-09-20"), updated_at: iso("2026-09-20"), ...o });
  t.past_project_tasks = ["Order placed", "Delivery", "Installation", "Handover"].map((x, i) => task("past_project_id", open[0].id, x, i, i > 2 ? { pct_complete: 40, status: "in_progress" } : {}));
  t.past_project_task_rollup = [{ past_project_id: open[0].id, task_count: 4, milestone_count: 0, tasks_start: "2026-03-01", tasks_end: t.past_project_tasks[3].end_date, baseline_start: "2026-03-01", baseline_end: t.past_project_tasks[3].baseline_end, last_updated: iso("2026-09-20"), weighted_pct: 85 }];

  // ── columns and tables added since the base was written ──
  t.comments.forEach((c) => Object.assign(c, { kind: "comment", data: null }));
  const asked = P.filter((p) => p.workflow_stage === "approved" && p.portfolio === "capex").slice(1, 5), au = (p) => users.find((u) => u.id === t.project_assignments.find((a) => a.project_id === p.id)?.user_id) || pms[0];
  const comment = (p, by, kind, body, at, data = null) => { const c = { id: uid("c0aa0002"), project_id: p.id, parent_id: null, author_id: by.id, author_name: by.full_name, author_role: by.role, body, is_read_by_pmo: by === PMO, created_at: at, updated_at: at, kind, data }; t.comments.push(c); return c; };
  t.project_update_status = asked.map((p, i) => { const q = comment(p, PMO, "update_request", "Update requested\nPlease share where the work stands before the monthly report.", iso(plus("2026-12-14", i)));
    // P[33] and the library answer, with a comment on every item, as the form asks of them.
    const SAY = { arrived: ["All received, checked and stored in the locked room.", "Delivered in full; the inspection note is signed.", "In use since the first week of December."], ordered: ["Ordered in November; the vendor has confirmed the second week of January.", "Purchase order issued, first lot expected on 11 January.", "With customs; the agent expects release before the new year.", "The vendor is on site and finishes by 8 January."], not_yet: ["To be ordered once the floor boxes are fitted.", "Waits for the final room plan."] };
    const REPORT = [["The beds, the furniture and the task trainers are in use. The simulators are still with customs, so installation moves to January and the handover date needs to follow.", "at_risk", 44],
      ["Partitions are up on both levels and the lighting is being fitted. The study pods and the screens are in place. Kiosks and shelving arrive in the second week of January, and the handover on 31 January still holds.", "on_track", 48]];
    const items = t.project_deliverables.filter((d) => d.project_id === p.id), a = i < 2 ? comment(p, au(p), "update", REPORT[i][0], iso(plus("2026-12-17", i * 5), "09:40:00Z"), { overall: REPORT[i][1], pct: REPORT[i][2],
      lines: items.map((d, j, _all, said = (SAY.said ||= {})) => { const st = i ? (j < 2 ? "arrived" : j < 4 ? "ordered" : "not_yet") : d.status === "delivered" ? "arrived" : "ordered"; return { id: d.id, status: st, comment: SAY[st][(said[st] = (said[st] ?? -1) + 1) % SAY[st].length] }; }) }) : null;
    return { project_id: p.id, request_id: q.id, requested_at: q.created_at, requested_by: PMO.full_name, pending_since: a ? null : q.created_at, update_id: a?.id || null, updated_at: a?.created_at || null, updated_by: a?.author_name || null, overall: a?.data.overall || null, pct: a?.data.pct ?? null }; });
  t.project_deliverables.forEach((d) => Object.assign(d, { pcr_id: null, revised_title: null, revised_qty: null, revised_unit: null, revised_unit_cost: null, revised_total: null, revised_reason: null, revised_at: null, revised_by: null, revised_by_name: null }));
  // Sending an update writes each line's state onto the deliverable, as in the database.
  t.comments.filter((c) => c.kind === "update").flatMap((c) => c.data.lines).forEach((l) => { const d = t.project_deliverables.find((x) => x.id === l.id); if (d && d.status === "not_started" && l.status === "ordered") Object.assign(d, { status: "ordered", status_date: "2026-12-17", note: l.comment }); });
  t.project_tasks.forEach((x) => Object.assign(x, { predecessor_id: null, created_by: PMO.id }));
  t.project_raci.forEach((x) => Object.assign(x, { created_by: PMO.id, created_at: iso("2026-08-20"), updated_at: iso("2026-08-20") }));
  t.project_cashflows.forEach((x, i) => Object.assign(x, { source_row: i + 2, created_by: PMO.id }));
  t.board_report_recipients.forEach((x) => { x.pushed_at = null; });
  // The seed's reports are August and September; seen on 27 December the last one is November's.
  const LATER = { "2026-08": "2026-10", "2026-09": "2026-11", "2026-10": "2026-12", August: "October", September: "November", Aug: "Oct", Sep: "Nov" };
  t.board_reports = JSON.parse(JSON.stringify(t.board_reports).replace(/2026-(?:08|09|10)|August|September|\bAug\b|\bSep\b/g, (m) => LATER[m]));
  const queued = t.epdd_pdds.find((x) => x.queue === "manage"), checked = t.epdd_reviews.find((r) => r.pdd_id === queued.id);   // two more proposals wait on the PMO
  [["Student Counselling Rooms", "Lakeside", 3240000, "2026-12-22T06:40:00Z", "ready"], ["Pharmacy Practice Lab Benches", "Westfield", 6870000, "2026-12-24T09:15:00Z", "ready"]].forEach(([project_name, campus, total, at, verdict], i) => {
    const id = queued.id + 1 + i;
    t.epdd_pdds.push({ ...structuredClone(queued), id, pdd_number: `PDD-2027-0${id - 100}`, project_name, campus, grand_total: total, estimated_total: total, received_at: at, submitted_on: at.slice(0, 10), start_date: "2027-01-15", finish_date: "2027-04-30", changed_at: null, seen_at: i ? null : at, linked_project_id: null, link_source: null, pdd: { ...queued.pdd, project_name, campus, grand_total: total, estimated_total: total } });
    t.epdd_reviews.push({ ...checked, id: checked.id + 1 + i, pdd_id: id, verdict, summary: "Ready for decision.", checks: checked.checks.filter((c) => c.status !== "fail"), created_at: at, finished_at: at }); });
  t.epdd_pdds.forEach((x) => { x.removed_at = null; x.last_synced_at = x.changed_at || x.received_at; });
  t.epdd_files.forEach((x) => Object.assign(x, { storage_path: `${x.pdd_id}/${x.category}/${x.file_name}`, error: null, source_url: null, fetched_at: x.fetched_at || "2026-12-24T09:20:00+00:00" }));
  t.epdd_sync_runs = [0, 1, 2].map((i) => ({ id: i + 1, started_at: iso("2026-12-27", `0${6 - i}:00:00Z`), finished_at: iso("2026-12-27", `0${6 - i}:00:20Z`), trigger: "extension", ok: true, error: null, details_read: 0, files_stored: 0, files_failed: 0 }));
  t.project_payments = P.filter((p) => p.payments_made > 0).flatMap((p) => { const k = p.payments_made > 5e6 ? 3 : 1, part = Math.floor(p.payments_made / k);
    return Array.from({ length: k }, (_, i) => { const net = i === k - 1 ? p.payments_made - part * (k - 1) : part, gross = Math.round(net / 0.93);
      return { id: uid("9a910001"), project_id: p.id, paid_on: plus("2026-08-12", i * 31 + (n % 9)), dept: p.campus, payee: pick(["Meridian Traders (sample)", "Oakfield Engineering (sample)", "Bluebird Systems (sample)", "Granite & Co. (sample)"]), particulars: pick(["Mobilisation advance", "Running bill", "Supply of equipment", "Installation charges"]), gross, tax: gross - net, net, source: "Sample payment record, row " + (n % 300), created_by: PMO.id, created_at: iso("2026-10-21"), updated_at: iso("2026-10-21") }; }); });
  const STORY = P.find((p) => p.id === seed.storyId), lesson = (title, category, phase, i) => { const p = i ? P[33 + i] : STORY; return { id: uid("1e550001"), project_id: p.id, title, category, phase, what_happened: "The order was placed two weeks later than planned.", what_went_well: "The site team kept the rooms in use.", what_went_wrong: "Specifications were agreed too late.", recommendation: "Freeze the specification before asking for quotations.", logged_by: PMO.id, logged_by_name: PMO.full_name, created_at: iso(plus("2026-11-02", i * 9)), updated_at: iso(plus("2026-11-02", i * 9)), project_name: p.name, project_code: p.code, project_campus: p.campus }; };
  t.lessons_learned_full = [lesson("Agree specifications first", "process", "planning", 0), lesson("Book access to wards early", "schedule", "execution", 3), lesson("One point of contact per vendor", "vendor", "execution", 5)]; t.lessons_learned = t.lessons_learned_full;
  const c2 = P.filter((p) => p.workflow_stage === "closed");
  t.benefits_realized_full = [c2[0], STORY].map((p, i) => ({ id: uid("be9e0001"), project_id: p.id, title: ["Shorter waiting time at reception", "More seats for faculty"][i], category: ["time_saving", "capacity"][i], status: ["realized", "expected"][i], description: "Measured after the handover.", measure: "Weekly count", value_pkr: [450000, null][i], realized_on: ["2026-11-20", null][i], logged_by: PMO.id, logged_by_name: PMO.full_name, created_at: iso("2026-11-21"), updated_at: iso("2026-11-21"), project_name: p.name, project_code: p.code, project_campus: p.campus })); t.benefits_realized = t.benefits_realized_full;
  t.project_todos = [STORY, ...P.filter((p) => p.amount_released > 0 && p !== STORY).slice(0, 2)].flatMap((p, k) => ["Ask Finance for the release letter", "Collect the delivery note", "Update the schedule"].map((title, i) => ({ id: uid("70d00001"), project_id: p.id, title, due_date: plus("2026-12-20", i * 6 + k), done: i === 2, done_at: i === 2 ? iso("2026-12-18") : null, removed: false, created_by: PMO.id, created_at: iso("2026-12-10"), updated_at: iso("2026-12-10") })));

  // PCR documents and readings
  t.project_pcrs = P.filter((p) => p.pcr).map((p, i) => { const id = uid("a77a0002"), add = p === LIB ? 4100000 : round(p.bac * 0.15);
    t.project_attachments.push({ id, project_id: p.id, kind: "document", file_name: `PCR_1_${p.name}.pdf`, file_path: `${p.id}/${id}-PCR_1.pdf`, file_size: 412000, mime_type: "application/pdf", sort_order: 9, uploaded_at: iso("2026-10-18"), uploaded_by: PMO.id, uploaded_by_name: "Project Management Office" });
    return { id: uid("9c900001"), project_id: p.id, attachment_id: id, file_name: `PCR_1_${p.name}.pdf`, pcr_date: "2026-10-12", change_name: "Additional works after the site survey", pcr_label: "1st PCR", strategic_unit: p.campus, form_project_id: p.code, form_project_name: p.name, problem: "The survey found damp behind two walls.", description: "Extra waterproofing and new cable routes.", justification: "The rooms cannot open without it.", impact: "One month later than planned.", change_types: ["budget", "schedule"], currency: "PKR", baseline_cost: p.bac, additional_cost: add, revised_cost: p.bac + add, baseline_duration: "4 months", start_date: p.start_date, finish_date: p.end_date, deliverables: [{ item: "Waterproofing", qty: 1, unit: "Job", unit_cost: add - 200000, total: add - 200000 }, { item: "Cable routes", qty: 4, unit: "No", unit_cost: 50000, total: 200000 }], approvals: [], checks: [], model: "sample", read_at: iso("2026-10-20"), confirmed: i < 2, confirmed_by: i < 2 ? PMO.id : null, confirmed_at: i < 2 ? iso("2026-10-20") : null, created_at: iso("2026-10-20"), updated_at: iso("2026-10-20") }; });
  // That project's list: two items here, one bought as something else, and the two the change request added
  { const r = t.project_pcrs[0], own = t.project_deliverables.filter((d) => d.project_id === r.project_id), last = own.at(-1);
    own.slice(0, 2).forEach((d, i) => Object.assign(d, { status: "delivered", status_date: plus("2026-11-20", i * 9) }));
    Object.assign(last, { status: "ordered", status_date: "2026-12-02", revised_title: "Acoustic panels with fire-rated fabric, and reading chairs", revised_qty: last.qty, revised_unit: last.unit, revised_unit_cost: Math.round(last.unit_cost * 1.05), revised_total: Math.round(last.total * 1.05), revised_reason: "The first fabric did not pass the fire test.", revised_at: iso("2026-12-02"), revised_by: PMO.id, revised_by_name: PMO.full_name });
    r.deliverables.forEach((x, i) => t.project_deliverables.push({ ...last, id: uid("de100001"), source: "pcr", pdd_id: null, pcr_id: r.id, line_no: i + 1, sort_order: 100 + i, title: x.item, qty: x.qty, unit: x.unit, unit_cost: x.unit_cost, total: x.total,
      status: "not_started", status_date: null, ...Object.fromEntries(Object.keys(last).filter((k) => k.startsWith("revised_")).map((k) => [k, null])) })); }

  // The library's papers, and its work in phases and tasks (26 rows with the milestones), dated from start to finish
  { const told = t.comments.find((c) => c.kind === "update" && c.project_id === LIB.id);   // its update covers the change request's items too
    t.project_deliverables.filter((d) => d.project_id === LIB.id).forEach((d, i) => { const l = told.data.lines.find((x) => x.id === d.id) || (told.data.lines.push({ id: d.id }), told.data.lines.at(-1));
      Object.assign(l, i < 2 ? {} : i === 4 ? { status: "ordered", comment: "The new fabric is ordered; panels and chairs come together on 14 January." } : i > 4 ? { status: "not_yet", comment: "Starts when the partitions are closed." } : {}); d.note = l.comment; if (l.status === "ordered" && d.status === "not_started") Object.assign(d, { status: "ordered", status_date: "2026-12-22" }); });
    [["Quotation_Oakfield Interiors_Study Pods and Shelving.pdf", "pdf"], ["BOQ_Digital Commons Civil and Electrical Works.xlsx", "vnd.openxmlformats-officedocument.spreadsheetml.sheet"], ["Layout_Digital Commons Levels 1 and 2.pdf", "pdf"]].forEach(([file_name, type], i) => { const id = uid("a77a0002");
    t.project_attachments.push({ id, project_id: LIB.id, kind: "document", file_name, file_path: `${LIB.id}/${id}-${file_name}`, file_size: 380000 + i * 91000, mime_type: `application/${type}`, sort_order: 3 + i, uploaded_at: iso(plus("2026-07-24", i * 6)), uploaded_by: PMO.id, uploaded_by_name: "Project Management Office" }); });
  const own = au(LIB).full_name.split(" ")[0];
  const WBS = [["Design and approvals", ["Room plan agreed with the library committee", "2026-07-20", "2026-08-05", 100], ["Electrical and data drawings", "2026-07-28", "2026-08-14", 100], ["Bill of quantities checked", "2026-08-10", "2026-08-21", 100], ["Design signed off", "2026-08-24", "2026-08-24", 100, 1]],
    ["Procurement", ["Quotations compared and vendor chosen", "2026-08-12", "2026-08-31", 100], ["Study pods and screens ordered", "2026-08-25", "2026-09-04", 100], ["Shelving and loan laptops ordered", "2026-11-09", "2026-11-27", 100]],
    ["Civil and electrical works", ["Old stacks moved and floor cleared", "2026-08-24", "2026-09-11", 100], ["Partitions and glazing", "2026-09-14", "2026-11-13", 85], ["Lighting and floor boxes", "2026-11-02", "2027-01-15", 25], ["Carpet, ceiling and paint", "2026-12-14", "2027-01-20", 10]],
    ["Furniture and equipment", ["Study pods installed", "2026-09-14", "2026-09-30", 100], ["Collaboration screens mounted", "2026-09-21", "2026-10-02", 100], ["Shelving delivered and fitted", "2027-01-04", "2027-01-20", 0], ["Loan laptops set up", "2027-01-11", "2027-01-26", 0]],
    ["Network and systems", ["Data points and wireless coverage", "2026-12-01", "2027-01-20", 10], ["Room booking and self-checkout", "2027-01-04", "2027-01-27", 0]],
    ["Opening", ["Staff briefing", "2027-01-18", "2027-01-22", 0], ["Snags closed", "2027-01-20", "2027-01-29", 0], ["Handover to the library", "2027-01-31", "2027-01-31", 0, 1]]];
  let nth = 0; const at = "2026-12-22T09:30:00Z", days = (x) => Math.max(1, (Date.parse(x.end_date) - Date.parse(x.start_date)) / 864e5), late = { "Lighting and floor boxes": 7, "Carpet, ceiling and paint": 10, "Data points and wireless coverage": 5 };
  const put1 = (o) => { t.project_tasks.push(o); return o; }, row = (parent_id, name, a, b, pct, stone) => ({ id: uid("7a5c0001"), project_id: LIB.id, parent_id, name, owner: own, start_date: a, end_date: b, baseline_start: a, baseline_end: b && plus(b, -(late[name] || 0)), pct_complete: pct, is_milestone: !!stone, status: pct >= 100 ? "done" : pct ? "in_progress" : "not_started", sort_order: ++nth, notes: null, created_at: iso("2026-08-03"), updated_at: at, predecessor_id: null, created_by: PMO.id });
  const leaves = WBS.flatMap(([name, ...kids]) => { const done = kids.every((k) => k[3] >= 100), begun = kids.some((k) => k[3] > 0), head = put1({ ...row(null, name, null, null, 0), status: done ? "done" : begun ? "in_progress" : "not_started" }); return kids.map((k) => put1(row(head.id, ...k))); });
  const work = leaves.filter((x) => !x.is_milestone);
  t.project_task_rollup.push({ project_id: LIB.id, task_count: leaves.length, milestone_count: leaves.length - work.length, tasks_start: LIB.start_date, tasks_end: LIB.end_date, baseline_start: LIB.start_date, baseline_end: LIB.end_date, last_updated: at, weighted_pct: Math.round(work.reduce((a, x) => a + days(x) * x.pct_complete, 0) / work.reduce((a, x) => a + days(x), 0)) });
  // Its site photos are the newest, and the only ones of its campus
  t.project_attachments.filter((x) => x.kind === "site_visit").forEach((x) => { if (x.project_id === LIB.id) Object.assign(x, { file_name: x.file_name.replace("2026-09-30", "2026-12-18").replace("2026-08-24", "2026-12-11"), uploaded_at: x.uploaded_at.replace("2026-09-30", "2026-12-18").replace("2026-08-24", "2026-12-11") }); else if (x.project_id === P[35].id) x.project_id = P[43].id; }); }

  // PMO Workspace and Achievements
  const TASKS = { pmo_todo: ["Send the monthly report", "Check the cash-flow plan", "File the signed charters"], head_pmo: ["Review the risk register", "Meet the Finance team"], manager_pmo: ["Visit Hillview site", "Close the audit points", "Agree the vendor list"], exec_pmo: ["Update the procurement tracker", "Prepare the steering slides"], po1: ["Collect status from managers", "Refresh the dashboard notes", "Archive last year's files"], po2: ["Verify delivery notes", "Photograph the new labs"], mto1: ["Learn the SAP reports", "Tidy the document names"] };
  const by = { exec_pmo: 1, po1: 1, po2: 1 };
  t.pmo_tasks = Object.entries(TASKS).flatMap(([list, xs]) => xs.concat("Weekly follow-up").map((title, i) => { const done = i === xs.length, at = plus("2026-11-20", int(0, 20)); return { id: uid("7a5b0001"), list, title, note: i === 1 ? "Keep it to one page." : null, priority: ["high", "normal", "low"][i % 3], due_date: i === 2 ? null : plus("2026-12-20", int(0, 24)), project_id: null, past_project_id: null, done, done_at: done ? iso(plus("2026-12-15", int(0, 12))) : null, done_by: done ? PMO.id : null, pr_made_by: null, removed: false, created_by: PMO.id, created_at: iso(at), updated_at: iso(at) }; }));
  P.filter((p) => p.amount_released > 0).slice(0, 8).forEach((p, i) => { const done = i > 4; t.pmo_tasks.push({ id: uid("7a5b0001"), list: "pending_pr", title: `PR for ${p.name}`, note: null, priority: "normal", due_date: null, project_id: p.id, past_project_id: null, done, done_at: done ? iso(plus("2026-12-10", i)) : null, done_by: done ? PMO.id : null, pr_made_by: done ? Object.keys(by)[i % 3] : null, removed: false, created_by: PMO.id, created_at: iso(done ? plus("2026-11-24", i * 2) : plus("2026-12-01", i * 3)), updated_at: iso("2026-12-20") }); });
  t.pmo_tasks.push({ ...t.pmo_tasks.at(-1), id: uid("7a5b0001"), title: "PR for the network cabinets", project_id: null, past_project_id: open[1].id, done: false, done_at: null, done_by: null, pr_made_by: null });
  t.pmo_achievements = [["Library reading room opened", "delivery", 8200000], ["Bulk order saved on microscopes", "savings", 1150000], ["One form for all charters", "process", null], ["PMO named in the annual report", "recognition", null], ["Projects portal in daily use", "digital", null], ["Reception kiosks handed over", "delivery", 1180000], ["Delivery notes checked on site", "process", null], ["Hostel washrooms finished early", "delivery", 640000]]
    .map(([title, category, value_pkr], i) => ({ id: uid("ac410001"), title, achieved_on: plus("2026-07-14", i * 21), details: "A short note on what was done and who helped.", category, credit: i % 3 ? "team" : "exec_pmo", credits: i % 3 ? [] : ["exec_pmo", "po1"], project_id: i === 5 ? c2[1]?.id || null : null, past_project_id: null, value_pkr, removed: false, created_by: PMO.id, created_at: iso(plus("2026-07-15", i * 21)), updated_at: iso(plus("2026-07-15", i * 21)) }));
  t.pmo_pr_documents = [];

  // Carry forward: valid IDs
  const pcs = Object.keys(PC).filter((k) => k !== "0020");
  t.carry_forward_projects.forEach((c, i) => { const k = pcs[i % pcs.length]; c.code = `${PC[k][2]}.${i % 5 === 4 ? 25 : 26}${k}-${String(20 + i)}`; });

  // Benefits Realization
  const ben = (p, fy, category, i, status) => ({ id: uid("be9f0001"), sr: i + 1, fiscal_year: fy, category, project_code: p.code, project_name: p.name, campus: p.campus, budget: status === "eligible" ? (p.approved_amount || p.bac || null) : null, revenue: category === "revenue" && i === 0 ? 900000 : null, revenue_as_of: category === "revenue" && i === 0 ? "2026-11-30" : null, description: i % 2 ? null : "Rooms are open again and used every day.", removed: false, created_by: PMO.id, created_at: iso("2026-11-05"), updated_by: PMO.id, updated_by_name: PMO.full_name, updated_at: iso("2026-11-10"), status });
  const cats = ["revenue", "student_experience", "patient_experience"];
  t.benefit_realization_list = [...t.past_projects.filter((p) => p.fiscal_year === "FY 25-26").map((p, i) => ben(p, "FY 25-26", cats[i % 3], i, i < 6 || p.status === "closed" ? "eligible" : "open_past")), ...P.filter((p) => ["closed", "approved"].includes(p.workflow_stage) && p.portfolio === "capex").slice(0, 10).map((p, i) => ben(p, "FY 26-27", cats[(i + 1) % 3], i, p.workflow_stage === "closed" ? "eligible" : "stage:" + p.workflow_stage)), ...c2.map((p, i) => ben(p, "FY 26-27", cats[1 + i], 20 + i, "eligible"))].filter((x, i, a) => a.findIndex((y) => y.project_code === x.project_code) === i);
  t.benefit_realization = t.benefit_realization_list;

  // ── SAP: 510 projects ──
  const COUNT = { "17-18": 6, "18-19": 9, "19-20": 12, "20-21": 18, "21-22": 27, "22-23": 41, "23-24": 62, "24-25": 97, "25-26": 138, "26-27": 100 };
  const WHAT = ["Proc. of Lab Equipment", "Renov. of Faculty Offices", "CCTV Cameras Inst.", "Supply & Inst. of AC Units", "Furniture for Class Rooms", "Upgrad. of Computer Lab", "Civil Works-Ground Floor", "UPS & Batteries", "Water Filtration Plant", "Electrical Works Phase II", "Biomed Equip", "Multimedia for Lecture Halls", "Office Renovation", "Solar System 50 KVA", "Network Switches", "Paint & Polish Works", "Boundary Wall Repair", "Library Books & Racks", "Lift Maint. & Upgrade", "Fire Safety Equipment", "Generator Overhaul", "Hostel Beds & Mattresses", "Dental Units", "Kitchen Equipment", "Parking Shed", "Roof Water Proofing", "Lab Consumables Store", "Sports Ground Levelling", "ERP Module Licences", "Exam Hall Chairs"];
  const TAG = { Northbridge: "NB", Hostels: "HST", Lakeside: "LKS", Eastgate: "EGT", Westfield: "WFD", Hillview: "HVW", "Riverside Hospital": "RVH", "Central Office": "HO" };
  const siteOf = (k) => { const s = PC[k]?.[1]; return !s ? "" : typeof s === "string" ? s : "Northbridge"; };
  const terse = (s) => s.replace(/Renovation/g, "Renov.").replace(/Replacement/g, "Replc.").replace(/Installation/g, "Inst.").replace(/Upgrade/g, "Upgrad.").replace(/Equipment/g, "Equip").replace(/Laboratory/g, "Lab");
  const S = new Map(), yearOf = (c) => { const y = Number(c.slice(3, 5)); return `${y - 1}-${y}`; };
  const status = (r, spent, left) => r <= 0 ? "Not released" : left < -0.5 ? "Over budget" : spent / r >= 0.95 ? "Critical" : spent / r >= 0.75 ? "Watch" : "Healthy";
  const put = (sap_id, description, launch_year, released, o = {}) => {
    const age = 27 - Number(launch_year.slice(3)), prior_released = o.prior || 0;
    const use = o.use ?? (age === 0 ? R() * 0.6 : age === 1 ? 0.35 + R() * 0.65 : R() < 0.06 ? 1.01 + R() * 0.08 : 0.86 + R() * 0.14), ord = age === 0 ? R() * 0.35 : age === 1 ? R() * 0.2 : R() < 0.15 ? R() * 0.06 : 0;
    const expenditure = o.spent ?? round(released * use, 1), commitment = o.ordered ?? round(Math.max(0, use > 1 ? 0 : released * Math.min(ord, 1 - use)), 1), left = released - commitment - expenditure;
    const from = 2000 + Number(launch_year.slice(0, 2)), yrs = Array.from({ length: age > 0 && R() < 0.35 ? 2 : 1 }, (_, i) => String(from + i)); if (prior_released) yrs.push("2026"); if (o.years) yrs.splice(0, 9, ...o.years);
    const q = R() < 0.09 ? int(1, 60) : null, moved = plus("2026-12-27", -int(age === 0 ? 0 : 1, age === 0 ? 20 : age === 1 ? 40 : 4));
    S.set(sap_id, { sap_id, description, launch_year, budget_year: [...new Set(yrs)].join(", "), total_budget: R() < 0.05 ? released + round(released * 0.1) : released, released, commitment, expenditure, available_budget: Math.max(0, left), planned_qty: q == null ? null : String(q), actual_qty: q == null ? null : String(int(0, q)), utilization_display: R() < 0.12 && released > 0 ? `${((expenditure / released) * 100).toFixed(1)}%` : null, status: status(released, expenditure, left),
      first_seen: "2026-12-23T07:20:00Z", changed_at: moved <= "2026-12-23" ? "2026-12-23T07:20:00Z" : iso(moved, "05:10:00Z"), seen_at: SYNC, prior_released, kept: {}, removed: false });
  };
  // the portal's own projects first, so their figures agree (a few are left to differ, for SAP Check)
  P.forEach((p, i) => { const prior = carried[p.code] || 0, off = [40, 44].includes(i) ? 350000 : 0, rel = p.amount_released + prior + off; put(p.code, terse(p.name), yearOf(p.code), rel, { prior, spent: i % 7 === 3 && p.actual_cost ? round(p.actual_cost * 0.8, 1) : p.actual_cost + prior, ordered: round(rel * 0.04, 1) * (rel > p.actual_cost + prior ? 1 : 0) }); });
  t.past_projects.forEach((p, i) => { if (!S.has(p.code)) put(p.code, terse(p.name), yearOf(p.code), p.released_amount + (i === 5 ? 120000 : 0)); });
  t.carry_forward_projects.forEach((c) => { if (!S.has(c.code)) put(c.code, terse(c.name), yearOf(c.code), round(Math.abs(c.amount) * (1.6 + R() * 2), 100)); });
  for (const [y, want] of Object.entries(COUNT)) {
    const yy = y.slice(3), all = Object.keys(PC).filter((k) => k !== "0020"); let have = [...S.values()].filter((s) => s.launch_year === y).length, i = 0;
    while (have < want) {
      const short = Number(yy) <= 21 || (Number(yy) <= 23 && R() < 0.5), k = R() < 0.03 && !short ? pick(NO_NAME) : pick(all), org = PC[k]?.[2] || "IT"; i++;
      const id = short ? (i % 4 ? `${org}.${yy}-${String(i).padStart(3, "0")}` : `CPX-${yy}${String(i).padStart(2, "0")}`) : `${org}.${yy}${k}-${String(40 + i % 59).padStart(2, "0")}`;
      if (S.has(id)) continue;
      const site = siteOf(k), d = `${pick(WHAT)} ${R() < 0.5 ? TAG[site] || "" : site}`.trim(), big = R();
      put(id, R() < 0.25 ? d.toUpperCase() : d, y, yy === "27" && R() < 0.3 ? 0 : round((big < 0.04 ? 2.5e7 + R() * 9e7 : big < 0.3 ? 4e6 + R() * 1.4e7 : 1.2e5 + R() * 3.8e6), 500)); have++;
    }
  }
  t.sap_projects = [...S.values()].sort((a, b) => a.sap_id < b.sap_id ? -1 : 1);
  t.sap_syncs = [["2026-12-23T07:20:00Z", "23 Dec 2026", 0, 510], ["2026-12-26T05:05:00Z", "26 Dec 2026", 24, 0], [SYNC, "27 Dec 2026", 29, 2]].map(([at, report_date, changed, added], i) => ({ id: `sample-${i + 1}`, captured_at: at, received_at: at, report_date, report_mode: "cached", projects: i === 2 ? 510 : 508, changed, added, last_same_at: i === 2 ? "2026-12-27T09:00:00Z" : null }));
  t.sap_syncs[0].added = 508;
  const cand = t.sap_projects.filter((s) => s.released > 0 && Number(s.launch_year.slice(3)) >= 26); t.sap_changes = [];
  for (let i = 0; i < 58; i++) { const s = cand[(i * 7) % cand.length], field = ["expenditure", "commitment", "released", "expenditure"][i % 4], late = i % 2, v = s[field], at = late ? SYNC : "2026-12-26T05:05:00Z"; s.changed_at = at > s.changed_at ? at : s.changed_at;
    t.sap_changes.push({ id: i + 1, sync_id: late ? "sample-3" : "sample-2", sap_id: s.sap_id, at, field, old: field === "commitment" ? v + round(s.released * 0.05, 1) : Math.max(0, v - round(s.released * (0.03 + R() * 0.12), 1)), new: v }); }
  t.sap_projects.filter((s) => s.launch_year === "26-27" && !code.has(s.sap_id)).slice(0, 2).forEach((s, i) => { s.first_seen = SYNC; s.changed_at = SYNC; t.sap_changes.push({ id: 59 + i, sync_id: "sample-3", sap_id: s.sap_id, at: SYNC, field: "new", old: null, new: s.released }); });
  t.sap_changes.sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : b.id - a.id);

  // PS's own summary tables, as ps-intake/page.ts reads them (amounts as plain strings, the rest as shown)
  const AREA = (s) => /lab|biomed|dental|equip|microscope|monitor/i.test(s.description) ? "Laboratory & Medical Equipment" : /cctv|network|computer|ups|erp|multimedia|server|kiosk|wi-fi|firewall/i.test(s.description) ? "Information Technology" : /renov|civil|wall|roof|paint|block|refurb|ramp/i.test(s.description) ? "Civil Works" : /furniture|chair|bed|rack|seat|library/i.test(s.description) ? "Furniture & Library" : /solar|electric|generator|ac units|water|lift|fire/i.test(s.description) ? "Electrical & Mechanical" : "General";
  const PLANT = (s) => s.sap_id.startsWith("RU") ? "2100 - University" : s.sap_id.startsWith("CPX") ? "Not assigned" : /\d{2}20\d\d-|3010/.test(s.sap_id) ? "1200 - Trust Hospitals" : "1100 - Trust";
  const FYL = (s) => "20" + s.launch_year, COL = ["TOTAL BUDGET", "RELEASED", "COMMITMENT", "EXPENDITURE", "AVAILABLE"], FLD = ["total_budget", "released", "commitment", "expenditure", "available_budget"];
  const pct = (a, b) => b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "0.0%";
  const table = (view, nth, heads, keys, cols) => { const g = new Map(); for (const s of t.sap_projects) { const k = keys.map((f) => f(s)).join("|"); (g.get(k) || g.set(k, []).get(k)).push(s); }
    const row = (lab, xs) => { const sum = FLD.map((f) => xs.reduce((a, s) => a + s[f], 0)), v = { PROJECTS: String(xs.length), "RELEASED %": pct(sum[1], sum[0]), "UTILIZATION %": pct(sum[3], sum[1]) }; COL.forEach((c, i) => { v[c] = String(sum[i]); }); return [...lab, ...cols.map((c) => v[c])]; };
    return { view, n: nth, columns: [...heads, ...cols], rows: [...g].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, xs]) => row(k.split("|"), xs)) }; };
  const full = ["PROJECTS", ...COL, "UTILIZATION %"];
  t.sap_breakdowns = [table("category", 0, ["FUNCTIONAL AREA"], [AREA], full), table("plant", 0, ["PLANT"], [PLANT], full), table("year", 0, ["YEAR"], [FYL], ["PROJECTS", "TOTAL BUDGET", "RELEASED", "RELEASED %", "COMMITMENT", "EXPENDITURE", "AVAILABLE"]),
    table("pivots", 0, ["FUNCTIONAL AREA", "FISCAL YEAR"], [AREA, FYL], ["PROJECTS", "RELEASED", "EXPENDITURE", "UTILIZATION %"]), table("pivots", 1, ["PLANT", "FISCAL YEAR"], [PLANT, FYL], ["PROJECTS", "RELEASED", "EXPENDITURE", "UTILIZATION %"])];

  // ── Inventory: 150 order lines ──
  const ITEMS = [["Split AC 2 Ton", "11001"], ["Laptop Core i7", "12014"], ["LED Display 65 inch", "12014"], ["Hospital Bed 3 Function", "11020"], ["Microscope Binocular", "11020"], ["Porcelain Tiles 24x24", "13024"], ["Cement OPC Bags", "13024"], ["Cable 4mm Copper", "13010"], ["Emulsion Paint 14L", "13024"], ["Glass Partition", "13010"], ["Office Chair Mesh", "11040"], ["Gloves Nitrile Box", "15001"], ["Printer Toner", "15001"], ["Installation Services", "19000"]];
  const inv = t.sap_projects.filter((s) => ["25-26", "26-27"].includes(s.launch_year) && s.released > 0), past = new Map(t.past_projects.map((p) => [p.code, p]));
  const own = inv.filter((s) => code.has(s.sap_id) || past.has(s.sap_id)), rest = inv.filter((s) => !own.includes(s)).slice(0, 14);
  t.inventory_items = Array.from({ length: 150 }, (_, i) => { const s = i < 105 ? own[i % own.length] : rest[i % rest.length], [description, material_group] = ITEMS[i % ITEMS.length], qty = int(1, 40), net_price = round(4000 + R() * R() * 420000, 100), left = i % 5 === 0 ? qty : i % 7 === 0 ? Math.floor(qty / 2) : 0, total = qty * net_price, svc = material_group === "19000";
    const r = { id: uid("19e00001"), po_number: String(4500010000 + Math.floor(i / 3)), po_item: String((i % 3 + 1) * 10), fiscal_year: "FY " + s.launch_year, sap_project_code: s.sap_id, sap_project_name: s.description, sap_network: String(5000100 + (i % 40)), project_id: code.get(s.sap_id)?.id || null, past_project_id: past.get(s.sap_id)?.id || null, po_date: plus(s.launch_year === "26-27" ? "2026-07-15" : "2025-08-10", int(0, s.launch_year === "26-27" ? 150 : 300)), po_type: svc ? "ZSRV" : "ZPRJ", purchasing_group: "P01", supplier_code: String(100200 + i % 11), supplier_name: ["Meridian Traders", "Oakfield Engineering", "Bluebird Systems", "Granite & Co.", "Summit Medical", "Harbour Electric", "Cedar Furnishers", "Northern Tiles", "Bright Office", "Falcon Services", "Delta Supplies"][i % 11] + " (sample)", material: svc ? null : String(30001000 + i), description, material_group, is_service: svc, plant: s.sap_id.startsWith("RU") ? "2100" : "1100", profit_center: String(pick([2101, 2106, 1101, 1103])), qty, unit: svc ? "AU" : "EA", net_price, total, currency: "PKR", open_qty: left, open_value: left * net_price, to_invoice_qty: left, to_invoice_value: left * net_price, delivery_status: !left ? "delivered" : left < qty ? "partly" : "not_delivered", sap_deleted: i % 61 === 60, not_in_sheet_since: i === 77 ? iso("2026-12-01") : null, source: `sample.xlsx row ${i + 2}`, imported_at: iso("2026-11-25"), updated_at: iso("2026-11-25") };
    r.raw = { "Purchasing Document": r.po_number, Item: r.po_item, "Short Text": description, "WBS Element": s.sap_id, "Order Quantity": qty, "Net Price": net_price }; return r; });

  // ── Settings, access lists, logs ──
  const set = (key, value) => { const r = t.settings.find((s) => s.key === key); if (r) r.value = value; else t.settings.push({ key, value }); };
  const team = t.settings.find((s) => s.key === "team_config").value; delete team.deputy_pmo;
  const TEAM = { head_pmo: "Dr. Ayesha Hartley", manager_pmo: "Usman Clarke", exec_pmo: "Haris Penrose", po1: "Sadia Merriman", po2: "Talha Ainsworth", mto1: "Bilal Farrow", mto2: "Noor Kendall" };
  for (const [k, name] of Object.entries(TEAM)) team[k] = { photo: "", desc: "Works with the project managers on every campus.", ...(team[k] || {}), name };
  set("head_pmo", { user_ids: [HEAD.id] }); set("past_viewers", { user_ids: [VIEWER.id] }); set("review_viewers", { user_ids: [] }); set("campus_viewers", { viewers: {} }); set("request_cc", { user_ids: [] });
  set("welcome_email", { cc: ["pmo@university.example"], password: "sample-only" }); set("goals_reminders", { enabled: false, emails: {} });
  set("inventory_profit_centres", { sites: ["Northbridge", "Lakeside", "Hillview", "Riverside Hospital", "Eastgate", "Westfield", "Central Office", "Hostels"], profit_centres: Object.fromEntries(Object.entries(PC).map(([k, [name, s]]) => [k, typeof s === "string" ? { name, site: s } : { name, by_store: s }])), stores: { 1101: "Northbridge" } });
  set("inventory_asset_classes", { groups: { 11001: "equipment", 11020: "equipment", 11040: "equipment", 12014: "equipment", 13010: "building", 13024: "building", 15001: "consumable" }, default: "building", names: [], lines: {} });
  t.settings.forEach((s) => { s.updated_at = iso("2026-12-20"); });
  t.google_allowlist = users.filter((u) => u.role !== "pmo").map((u) => ({ email: u.email, full_name: u.full_name, designation: u.designation, role: u.role, active: true, note: null, added_by: PMO.id, added_at: iso("2026-11-17"), updated_at: iso("2026-11-17") }));
  t.super_admins = [{ user_id: PMO.id, added_at: iso("2026-11-17") }];
  t.notifications_log = [0, 1, 2, 3].map((i) => ({ id: uid("90710001"), channel: ["comment-email", "epdd-email", "goals-reminder", "past-pm-email"][i], status: "sent", recipient_id: users[i + 1].id, recipient_address: users[i + 1].email, project_code: P[34 + i].code, detail: "sample", created_at: iso(plus("2026-12-20", i)) }));
  const act = (i, u, action, entity_type, entity_id, summary, details = {}) => ({ id: 100 + i, actor_id: u.id, actor_name: u.username, actor_role: u.role, action, entity_type, entity_id, summary, details, created_at: iso(plus("2026-12-27", -Math.floor(i / 4)), `0${8 - (i % 4) * 2}:15:00Z`) });
  for (let i = 0; i < 40; i++) { const p = P[(i * 5) % P.length], u = i % 3 ? PMO : users[1 + i % 7];
    t.activity_log.push(i % 3 ? act(i, u, "updated", "projects", p.id, `Project "${p.name}" updated`, { changed: ["pct_complete"], old: { pct_complete: 20 }, new: { pct_complete: 35 }, label: p.name }) : act(i, u, "login", "session", null, `${u.full_name} signed in`)); }
  t.activity_log.push(act(41, PMO, "import", "inventory_items", null, "SAP sheet imported: 150 lines"));
  // No calls to the assistant are logged: the kit's own stand-in answers it. What it wrote earlier is in data-ai.mjs.
  for (const k of ["snapshots", "ai_usage", "epdd_file_readings", "inventory_readings", "ai_test_runs", "session_summary", "session_events", "user_sessions", "tour_events", "push_subscriptions", "user_webauthn_credentials", "sim_shares", "sim_share_recipients", "milestones", "tour_progress"]) t[k] = [];
  aiRows(t, { uid, day: SYNC.slice(0, 10) });
  return { tables: t, meta: { pmo: PMO.id, guest: guests[0].id, project_manager: pms[0].id, head: HEAD.id, storyId: seed.storyId } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = build();
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(s)); else for (const [k, v] of Object.entries(s.tables)) console.log(String(v.length).padStart(5), k);
}
