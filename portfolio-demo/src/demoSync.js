// Portfolio demo: PMO Review's readings of the proposal system. "Check now" finds one prepared proposal, with its files, its checks
// (the portal's own, data/review.mjs) and the assistant's reading; after that there is nothing new. The line "read 12 minutes ago"
// keeps to its half hour however late the demo is opened.
import { reviewPdd } from "../data/review.mjs";
import { drawPdf } from "./demoPdf.js";

const PROJECT = "EU.271050-01";                       // the plan project the prepared proposal is for
const money = (n) => Math.round(n).toLocaleString("en-US"), num = (n) => String(n).padStart(3, "0");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dmy = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return `${d} ${MON[m - 1]} ${y}`; };
const addDays = (iso, n) => new Date(Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

const FORM = {
  items: [["Interactive smart board, 75 inch, with wall mount", 12, "No", 465000, "Shows a lecture in every room; touch and pen tried by two teachers"], ["Room speakers and wireless microphone", 12, "Set", 38000, "Heard in the last row"],
    ["Docking station and cabling for the teacher's laptop", 12, "Set", 32000, "Any laptop connects with one cable"], ["Electrical points and installation", 1, "Job", 360000, "Electrical test certificate"], ["Training for 40 teachers", 1, "Job", 120000, "Attendance list signed"]],
  problem: "Twelve classrooms still use projectors from 2014. Nine lamps have failed this year, and in the afternoon sun the picture cannot be read from the back rows, so 28 lectures a week are moved or held without slides.",
  opportunity: "The classrooms are empty for three weeks in December, and two suppliers hold the boards in stock at last year's price until 30 November 2026.",
  proposed_solution: "Replace the projectors in all twelve classrooms with 75 inch smart boards, one cable for any laptop and speakers for the room, and train 40 teachers before the spring term.",
  objectives: "Put twelve smart boards into use by 31 March 2027 and train 40 teachers before the spring term.",
  success_criteria: "12 of 12 rooms in use, 40 teachers trained, and no lecture moved for a failed projector in the first 60 days.",
  stakeholders: "1,150 students, 62 teachers, IT Services, Facilities and the PMO.",
  related_target: "Modern teaching rooms on every campus by the end of the fiscal year.",
  description: "Smart boards for the twelve classrooms of the Eastgate campus, with sound, cabling and training.",
  risks: [["The boards arrive after the December break", "Medium"], ["Old walls need a stronger mount", "Low"], ["Teachers go back to their own projectors", "Low"]],
};
const TOTAL = FORM.items.reduce((s, [, q, , u]) => s + q * u, 0);
const VENDORS = [["Clearview AV Solutions", "CV-4471", 1, "Boards from stock, installed during the December break"], ["Bluegate Technologies", "BT-2026-318", 1.055, "Delivery within eight weeks"]];

/** The proposals are read now: → { added: 0 | 1, at }. */
export function readProposals(db) {
  const t = db.tables, at = db.nowIso(), rows = t.epdd_pdds || [], plan = (t.projects || []).find((p) => p.code === PROJECT && p.portfolio === "capex");
  const fits = plan && plan.campus === "Eastgate" && Number(plan.df_recommended_amount) >= TOTAL && !rows.some((r) => r.linked_project_id === plan.id);
  freshRun(t, true);
  if (!fits) return { added: 0, at };
  const id = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1, year = "2027";
  const no = `PDD-${year}-${num(rows.reduce((m, r) => Math.max(m, Number(String(r.pdd_number || "").split("-").pop()) || 0), 0) + 1)}`;
  const made = proposal(db, plan, id, no, at);
  db.run(() => {
    db.insert("epdd_pdds", made.row);
    for (const f of made.files) { db.insert("epdd_files", f.row); db.insert("epdd_file_readings", f.reading); }
    const rv = check(t, made.row);
    db.insert("epdd_reviews", { pdd_id: id, content_hash: made.row.content_hash, status: "done", verdict: rv.verdict, summary: rv.summary, checks: rv.checks, model: "rules-3", created_at: at, finished_at: at });
    db.insert("epdd_reviews", { pdd_id: id, content_hash: made.row.content_hash, status: "done", verdict: null, summary: "Nothing further to look at.", checks: made.ai, model: labelOf(t), created_at: at, finished_at: at });
    const row = (t.epdd_pdds || []).find((r) => r.id === id);
    if (rv.linked) db.update("epdd_pdds", row, { linked_project_id: rv.linked.id, link_source: "auto" });
  });
  for (const f of made.files) db.files.put(`epdd-files/${f.row.storage_path}`, f.blob);
  return { added: 1, at };
}
const labelOf = (t) => (t.epdd_reviews || []).find((r) => /^ai-/.test(r.model || ""))?.model || "ai-4:Claude (a prepared example)";
const planOf = (t) => (t.projects || []).filter((p) => p.portfolio === "capex").map((p) => ({ ...p, cost_centers: { name: (t.cost_centers || []).find((c) => c.id === p.cost_center_id)?.name || null } }));
const check = (t, row) => reviewPdd(row, (t.epdd_files || []).filter((f) => f.pdd_id === row.id && !/^charter/.test(f.category)), planOf(t));

/** The checks of one proposal again, after it was linked to another project. */
export function checkAgain(db, id) {
  const t = db.tables, row = (t.epdd_pdds || []).find((r) => String(r.id) === String(id));
  if (!row) return 0;
  const rv = check(t, row), at = db.nowIso();
  db.run(() => {
    if (row.link_source !== "pmo") { const lid = rv.linkSource === "auto" ? rv.linked?.id ?? null : null; if (lid !== (row.linked_project_id ?? null)) db.update("epdd_pdds", row, { linked_project_id: lid, link_source: lid ? "auto" : null }); }
    db.insert("epdd_reviews", { pdd_id: row.id, content_hash: row.content_hash, status: "done", verdict: rv.verdict, summary: rv.summary, checks: rv.checks, model: "rules-3", created_at: at, finished_at: at });
  });
  return 1;
}
/** The assistant's reading again: the demo's readings are prepared, so it stays as it is. */
export function readAgain(db, id) {
  const last = (db.tables.epdd_reviews || []).filter((r) => String(r.pdd_id) === String(id) && /^ai-/.test(r.model || "")).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  if (last) db.run(() => db.update("epdd_reviews", last, { created_at: db.nowIso(), finished_at: db.nowIso() }));
  return last ? 1 : 0;
}

/** The last reading of the proposal system lies in the running half hour (only in memory, never saved). */
export function freshRun(t, now = false) {
  const runs = t.epdd_sync_runs; if (!Array.isArray(runs) || !runs.length) return;
  const last = runs.reduce((a, b) => (String(b.started_at) > String(a.started_at) ? b : a)), half = 30 * 6e4, time = Date.now();
  const at = now ? time : Math.floor((time - 6 * 6e4) / half) * half + 6 * 6e4;
  if (!now && Date.parse(last.started_at) >= at) return;
  last.started_at = new Date(at - 7000).toISOString(); last.finished_at = new Date(at).toISOString(); last.ok = true; last.error = null;
}

function proposal(db, plan, id, no, at) {
  const t = db.tables, users = t.user_profiles || [], today = db.today(), cc = (t.cost_centers || []).find((c) => c.id === plan.cost_center_id)?.name || null;
  const pm = users.find((u) => u.id === (t.project_assignments || []).find((a) => a.project_id === plan.id)?.user_id) || users.find((u) => u.role === "project_manager");
  const it = users.find((u) => u.username === "iashdown") || pm, head = ["Dr. Waqar Millbrook", "Campus Director, Eastgate"], sent = addDays(today, -1), site = plan.campus;
  const items = FORM.items.map(([description, qty, unit, unit_cost]) => ({ description, qty, unit, unit_cost, total: qty * unit_cost }));
  const slots = [], files = []; let fid = (t.epdd_files || []).reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
  const table = (lines, title) => ({ k: "t", cols: [["#", 22], ["Item", 232], ["Qty", 40, "r"], ["Unit", 40], ["Unit cost (PKR)", 90, "r"], [title, 91, "r"]], rows: lines.map((l, i) => [String(i + 1), l.description, money(l.qty), l.unit, money(l.unit_cost), money(l.total)]), total: ["Total", money(lines.reduce((s, l) => s + l.total, 0))] });
  const add = (category, group, title, name, spec, reading) => {
    const blob = drawPdf(spec), storage_path = `${id}/${category}/${name}`;
    files.push({ blob, row: { id: ++fid, pdd_id: id, category, title, file_name: name, storage_path, size_bytes: blob.size, mime: "application/pdf", status: "stored", error: null, sha256: `demo-${fid}`, attempts: 1, first_seen_at: at, fetched_at: at },
      reading: { epdd_file_id: fid, pdd_id: id, file_name: name, category, ...reading, facts: reading.facts.map(([label, value, page = 1]) => ({ label, value, page })), pages: spec.pages.length, status: "read", error: null, model: "claude-opus-5-6", confirmed: false, created_at: at } });
    if (category !== "charter") slots.push({ group, category, title, file: name });
  };
  const sub = `${no}  |  ${plan.name}`, form = { style: "form", org: "THE UNIVERSITY", sub };
  add("general", "General", "Deliverables (Annexure A)", "Deliverables_Annexure_A.pdf", { ...form, dept: "ANNEXURE A", title: "Deliverables", pages: [[
    { k: "p", t: "What the project hands over, and how each item is accepted. The project manager and the department sign every line." },
    { k: "t", cols: [["#", 22], ["Deliverable", 220], ["Qty", 50, "r"], ["Accepted when", 223]], rows: FORM.items.map(([d, q, u, , ok], i) => [String(i + 1), d, `${q} ${u}`, ok]) },
    { k: "h", t: "Handover" }, { k: "p", t: `All ${items.length} deliverables are handed over by ${dmy(plan.end_date)}. Manuals and warranty papers go to IT Services.` },
    { k: "sign", rows: [["Prepared by", pm.full_name, dmy(sent)], ["Agreed by", head[0], dmy(sent)]] }]] },
  { doc_type: "Deliverables list", title: `Deliverables of ${plan.name}`, summary: `${items.length} deliverables, each with the test that closes it. Everything is handed over by ${dmy(plan.end_date)}.`, facts: [["Handover by", dmy(plan.end_date)], ["First test", FORM.items[0][4]], ["Papers go to", "IT Services"]] });
  add("general", "General", "Business Plan (Annexure B)", "Business_Plan_Annexure_B.pdf", { ...form, dept: "ANNEXURE B", title: "Business plan", pages: [[
    { k: "h", t: "Why now" }, { k: "p", t: FORM.opportunity }, { k: "h", t: "Options considered" },
    { k: "t", cols: [["Option", 215], ["Result", 300]], rows: [["New lamps for the old projectors", "Cheapest today, but the picture stays too dark for afternoon classes"], ["Smart boards in all twelve rooms", "Chosen: one system for every teacher, no lamps to replace"], ["Smart boards in six rooms", "Half of the lectures would still be moved"]] },
    { k: "h", t: "What it costs to run" }, { k: "p", t: "The boards need no lamps, which saves about PKR 310,000 a year. A three-year warranty is included in the price." },
    { k: "note", t: `One-off cost PKR ${money(TOTAL)}, inside the capital plan of FY 2026-27.` }]] },
  { doc_type: "Business plan", title: `Business plan: ${plan.name}`, summary: "Three options were compared; smart boards in all twelve rooms were chosen. The boards need no lamps, which saves about PKR 310,000 a year.", facts: [["Chosen option", "Smart boards in all twelve rooms"], ["Saving per year", "PKR 310,000"], ["Warranty", "Three years"], ["One-off cost", `PKR ${money(TOTAL)}`]] });
  const offers = VENDORS.map(([vendor, ref, factor, note], i) => {
    const lines = items.map((x) => { const unit_cost = Math.round(x.unit_cost * factor / 500) * 500; return { ...x, unit_cost, total: unit_cost * x.qty }; }), total = lines.reduce((s, l) => s + l.total, 0);
    add("simpleprocurement", "Simple Procurement", `Quotation ${i + 1}`, `Quotation_${vendor.replace(/\W+/g, "_")}.pdf`, { style: "vendor", org: vendor, title: "Quotation", sub: `${ref}  |  ${dmy(addDays(today, -9 + i))}`, pages: [[
      { k: "kv", cols: 2, rows: [["To", "Project Management Office, Central Office"], ["Subject", plan.name], ["Delivery address", site], ["Valid until", "30 November 2026"]] }, table(lines, "Amount (PKR)"),
      { k: "h", t: "Terms" }, { k: "p", t: `${note}. 30% advance against a bank guarantee, the balance on delivery and acceptance. Three years of on-site warranty.` }, { k: "sign", rows: [["For the company", "Sales office", dmy(addDays(today, -9 + i))]] }]] },
    { doc_type: "Quotation", title: `${vendor}: ${plan.name}`, summary: `${vendor} offers ${items.length} items for PKR ${money(total)}. ${note}. The offer is valid until 30 November 2026.`, facts: [["Total", `PKR ${money(total)}`], ["Quotation no.", ref], ["Valid until", "30 November 2026"], ["Warranty", "Three years"]] });
    return [vendor, total];
  });
  const steps = [{ kind: "decision", role: head[1], name: head[0], status: "Recommended", when: `${dmy(today)} 09:20 AM`.replace(/^(\d) /, "0$1 "), reason: null, recommendation_cost: null, update_reason: null, updated_by: null }];
  add("charter", "Proposal", "PDD (PDF)", `${no}_${plan.name.replace(/\W+/g, "_")}.pdf`, { ...form, dept: "PROJECT PROPOSAL PORTAL", title: "Project Definition Document", pages: [[
    { k: "kv", rows: [["Project", plan.name], ["Campus / site", site], ["Budget", "Budgeted"], ["Submitted by", pm.full_name], ["Cost centre", cc], ["Submitted", dmy(sent)], ["Planned start", dmy(plan.start_date)], ["Planned finish", dmy(plan.end_date)], ["Grand total (PKR)", money(TOTAL)]] },
    ...[["Problem", FORM.problem], ["Opportunity", FORM.opportunity], ["Proposed solution", FORM.proposed_solution], ["Objectives", FORM.objectives], ["Success criteria", FORM.success_criteria], ["People affected", FORM.stakeholders]].flatMap(([h, p]) => [{ k: "h", t: h }, { k: "p", t: p }])], [
    { k: "h", t: "Cost table" }, table(items, "Total (PKR)"), { k: "h", t: "Risks" }, { k: "t", cols: [["Risk", 405], ["Impact", 110]], rows: FORM.risks },
    { k: "h", t: "Decisions so far" }, { k: "t", cols: [["Role", 180], ["Name", 165], ["Decision", 90], ["Date", 80, "r"]], rows: steps.map((s) => [s.role, s.name, s.status, s.when.slice(0, 11)]) }]] },
  { doc_type: "Project proposal", title: `${plan.name}: proposal ${no.replace("PDD-", "")}`, summary: `${FORM.description} ${items.length} cost lines add up to PKR ${money(TOTAL)}; the largest is the smart boards. Planned from ${dmy(plan.start_date)} to ${dmy(plan.end_date)}.`, facts: [["Grand total", `PKR ${money(TOTAL)}`], ["Planned finish", dmy(plan.end_date)], ["Largest item", `${items[0].description}: ${money(items[0].total)}`, 2], ["Main risk", FORM.risks[0][0], 2]] });
  const months = Math.max(1, Math.round((Date.parse(plan.end_date) - Date.parse(plan.start_date)) / 2629746e3));
  const row = { id, pdd_number: no, project_name: plan.name, campus: site, initiated_by: pm.full_name, initiated_by_designation: pm.designation || "Project Manager", initiated_by_email: pm.email, su_head: head.join(", "), project_type: "Budgeted", cost_center: cc, grand_total: TOTAL, estimated_total: TOTAL, currency: "PKR",
    start_date: plan.start_date, finish_date: plan.end_date, submitted_on: sent, received_at: at, epdd_status: "Campus Director Approved", epdd_status_code: null, queue: "manage", epdd_url: null, source_created_at: `${sent}T11:40:00Z`, source_updated_at: at, content_hash: `demo-${id}`, raw: {}, is_history: false, detail_needed: false,
    detail_synced_at: at, linked_project_id: null, link_source: null, first_seen_at: at, last_synced_at: at, changed_at: null, seen_at: null, seen_by: null, approvals: steps,
    pdd: { project_name: plan.name, campus: site, project_type: "Budgeted", cost_center: cc, currency: "PKR", date: sent, start_date: plan.start_date, finish_date: plan.end_date, estimated_duration: `${months} months`, problem: FORM.problem, opportunity: FORM.opportunity, proposed_solution: FORM.proposed_solution, objectives: FORM.objectives,
      success_criteria: FORM.success_criteria, stakeholders: FORM.stakeholders, related_target: FORM.related_target, description: FORM.description, risks: FORM.risks.map(([risk, impact]) => ({ risk, impact })), experts: [{ name: it.full_name, email: it.email, contact: null }], strategic_priorities: [plan.strategic_priority].filter(Boolean), strategic_themes: ["Teaching spaces"],
      items, grand_total: TOTAL, estimated_total: TOTAL, doc_types: ["General", "Simple Procurement"], file_slots: slots } };
  const line = (cid, label, verdict, detail, more) => ({ id: cid, group: "AI reading", label, status: "pass", verdict, detail, ...more });
  const ai = [line("ai_problem", "Problem is clear", "clear", 'It counts the failed lamps and the lectures that are moved: "Nine lamps have failed this year".'),
    line("ai_objectives", "Objectives are measurable", "measurable", 'A number of rooms, a number of teachers and a date: "Put twelve smart boards into use by 31 March 2027".'),
    line("ai_success_criteria", "Success criteria are measurable", "measurable", 'Each point can be counted at handover: "40 teachers trained".'),
    line("ai_risks", "Risks are realistic", "realistic", 'The December break is the right first risk: "The boards arrive after the December break".'),
    line("ai_specs", "Items are specified", "specified", "Size, number and mounting of the boards are stated; the works are one lump sum with a test certificate."),
    line("ai_quotes", "Quotations match the cost table", null, `${offers[0][0]}: PKR ${money(offers[0][1])} matches the grand total. It is the lowest of ${offers.length} offers.`, { items: offers.map(([v, n]) => `${v}: PKR ${money(n)}`) })];
  return { row, files, ai };
}
