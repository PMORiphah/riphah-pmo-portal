// Portfolio demo: the rest of the fictional data (added in stage 2), for the pages that were empty:
// itemised payments, inventory (purchase-order lines), to-dos, lessons learned, benefits, the e-mail /
// push log, and the PMO-only inventory setting. Everything is invented and derived from the tables
// gen.mjs already made, with a fixed random seed, so every run gives the same file.
import { paymentRows } from "./world/payments.mjs";
import { buildInventory, GROUPS, NAME_RULES } from "./world/inventory.mjs";
import { PROFIT_CENTRES } from "./world/sapnames.mjs";

export function extraTables(t, { NOW, uid, byKey }) {
  let s = 20261015;
  const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const day = (d) => new Date(String(d).slice(0, 10) + "T00:00:00Z").getTime();
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const between = (a, b) => iso(day(a) + Math.floor(rnd() * Math.max(1, (day(b) - day(a)) / 864e5)) * 864e5);
  const TODAY = NOW.slice(0, 10);
  const PMO = t.user_profiles.find((u) => u.role === "pmo");
  const byId = (id) => t.projects.find((p) => p.id === id);
  const story = t.projects.find((p) => p.code === "ET.272010-05");
  const pmOf = (pid) => t.user_profiles.find((u) => u.id === t.project_assignments.find((a) => a.project_id === pid)?.user_id);

  // (the PCR tick comes with the projects)
  // The demo has its own guided tour: the portal's tour invite card is not offered at sign-in.
  for (const u of t.user_profiles) { u.tutorial_offered_at ||= "2026-07-05T06:00:00Z"; u.tutorial_dismissed_at ||= "2026-07-05T06:00:10Z"; }

  /* ── Itemised payments: world/payments.mjs (payments made = the sum of the net amounts) ── */
  const project_payments = paymentRows({ uid, byKey, PMO, deptOf: (p) => p.campus || "Central Office" });

  /* ── Inventory: world/inventory.mjs ── */
  const { items: inventory_items, readings: inventory_readings } = buildInventory(t, { uid });
  t.settings.push({ key: "inventory_asset_classes", value: { groups: GROUPS, default: "building", names: NAME_RULES, lines: {} } });
  t.settings.push({ key: "inventory_profit_centres", value: { sites: ["Northbridge", "Lakeside", "Eastgate", "Westfield", "Hostels", "Hillview", "Riverside Hospital", "Central Office"], profit_centres: { ...PROFIT_CENTRES, "0020": { name: "Investments Office", site: "Central Office" } }, stores: {} } });

  /* ── PMO to-do lists ── */
  const todo = (p, title, due, done, created) => ({ id: uid("70d00001"), project_id: p.id, title, due_date: due, done, done_at: done ? `${due}T10:00:00Z` : null,
    removed: false, created_by: PMO.id, created_at: `${created}T06:00:00Z`, updated_at: `${done ? due : created}T10:00:00Z` });
  const approved = t.projects.filter((p) => p.portfolio === "capex" && p.workflow_stage === "approved");
  const project_todos = [
    todo(story, "Confirm simulator delivery date with the vendor", "2026-10-20", false, "2026-10-08"),
    todo(story, "Collect warranty certificates for the patient simulators", "2026-11-05", false, "2026-10-10"),
    todo(story, "Site visit after medical gas works", "2026-10-09", true, "2026-09-30"),
    todo(story, "Share revised floor plan with Facilities", "2026-09-25", true, "2026-09-18"),
    ...approved.filter((p) => p.id !== story.id).slice(0, 5).flatMap((p, i) => [
      todo(p, pick(["Chase the second running bill", "Ask the manager for an updated WBS", "Check the delivery note against the PO", "Book the handover inspection"]), i % 3 ? between("2026-10-16", "2026-11-20") : between("2026-10-05", "2026-10-14"), i % 3 === 0, "2026-10-01")]),
  ];

  /* ── Lessons learned and benefits realised (closed and well-advanced projects) ── */
  const closed = t.projects.filter((p) => p.workflow_stage === "closed");
  const done = [...closed, ...approved.filter((p) => p.pct_complete >= 60)].slice(0, 6);
  const L = (p, title, category, phase, happened, well, wrong, rec, at) => ({ id: uid("1e550001"), project_id: p.id, title, category, phase, what_happened: happened,
    what_went_well: well, what_went_wrong: wrong, recommendation: rec, logged_by_name: PMO.username, created_at: `${at}T07:30:00Z`, updated_at: `${at}T07:30:00Z` });
  const byCode = (c) => t.projects.find((p) => p.code === c);
  const lessons_learned = [
    L(byCode("EU.271060-06"), "Order the furniture in the week of the release", "schedule", "planning", "The budget was released on 10 July and the furniture was ordered on 11 August. The painted room stood empty for three weeks.",
      "The room was painted in time.", "The order waited until the room was ready.", "Raise the purchase request for furniture in the week the budget is released.", "2026-09-22"),
    L(done[1] || done[0], "Get three quotations before the proposal, not after", "vendor", "planning", "The proposal used one indicative quote; the final price was 14% higher.",
      "Finance approved the difference quickly.", "The budget had to be revised mid-project.", "Attach at least two comparable quotations to every proposal.", "2026-09-10"),
    L(done[2] || done[0], "Weekly photo updates kept everyone aligned", "communication", "execution", "The manager posted site photos every Friday.",
      "Fewer status meetings; issues were spotted early.", "—", "Ask every manager for weekly photos on active sites.", "2026-10-02"),
    L(done[3] || done[0], "Plan works around the exam calendar", "stakeholder", "execution", "Noise from works overlapped with mid-term exams for one week.",
      "The contractor moved to night shifts at short notice.", "The exam calendar was not checked when planning.", "Check the academic calendar before fixing site dates.", "2026-08-28"),
    L(byCode("ET.270010-04"), "Collect the warranties on the day of the handover", "process", "closeout", "The kiosks opened on 24 August. The warranty papers and the service contact of the supplier were in the project folder only on 4 September.",
      "Both kiosks ran from the first day.", "For eleven days nobody knew whom to call if one had stopped.", "Take the completion certificate, the warranties and the service contact on the day of the handover.", "2026-09-05"),
    L(byCode("ET.272010-05"), "Put the customs papers into the order", "vendor", "execution", "The simulators were awarded on 11 September. The agent needed three certificates for the customs, and the maker sent them only when he was asked, so the clearance moved to the end of November.",
      "The trainers came by another way and were not held up.", "The list of papers was agreed after the award, not in it.", "Attach the list of customs papers to every order from abroad and pay the advance when they are here.", "2026-10-08"),
    L(byCode("ET.272010-05"), "Count and test on the day of delivery", "process", "execution", "The 12 arms and six airway heads were counted, labelled and tried on the day they came. Beds and furniture had been checked in the same way a week before.",
      "One bent trolley wheel was found while the driver was still there, and the supplier replaces it at his cost.", "Two tutors had to leave a class, because the date of the delivery was only known the evening before.", "Ask the supplier for the date a week ahead and book two people of the department for the count.", "2026-10-13"),
  ];
  const B = (p, title, category, status, description, measure, value, on, at) => ({ id: uid("be7e0001"), project_id: p.id, title, category, status, description, measure,
    value_pkr: value, realized_on: on, logged_by_name: PMO.username, created_at: `${at}T08:00:00Z`, updated_at: `${at}T08:00:00Z` });
    const benefits_realized = [
    B(byCode("ET.270010-04"), "Shorter wait at the enquiry desk", "time_saving", "realized", "The queue at the enquiry desk fell after the two kiosks opened.", "Average wait: 18 min → 6 min", null, "2026-09-14", "2026-09-15"),
    B(byCode("EU.271060-06"), "More students come for advice", "quality", "realized", "Office hours moved from locked offices into the lounge.", "Students a week: 25 → 65", null, "2026-10-09", "2026-10-13"),
    B(byCode("EU.271050-05") || done[0], "The whole year sits its exam at once", "capacity", "partial", "180 of the 240 new desks are in use. The September tests ran in one sitting instead of two.", "Seats in one sitting: 120 → 180, 240 with the last delivery", null, "2026-09-28", "2026-10-05"),
    B(byCode("EU.271040-05") || done[0], "Lower electricity bills", "cost_saving", "expected", "The panels carry the day load of two blocks once the inverters run.", "Units from the grid: a fifth less a month", null, null, "2026-10-05"),
    B(story, "More practice hours for students", "capacity", "expected", "Two more simulator bays once the lab opens.", "Practice slots per week: 40 → 72", null, null, "2026-10-08"),
    B(byCode("EU.271020-04") || done[0], "Fewer network outages", "quality", "expected", "After the cut-over in November two core switches carry the network. One can fail and nobody notices.", "Outages per month: 5 → 0", null, null, "2026-10-06"),
  ].filter((x) => x.project_id);

  /* ── E-mail and push log (what the portal sent) ── */
  const notifications_log = [];   // filled by world/activity.mjs

  return { project_payments, inventory_items, inventory_readings, project_todos, lessons_learned, benefits_realized, notifications_log, snapshots: [], epdd_sync_runs: [
    { id: 1, started_at: "2026-10-15T07:50:00Z", finished_at: "2026-10-15T07:50:06Z", trigger: "cron", ok: true, listed: 12, new_count: 0, updated_count: 0, details_read: 0, files_stored: 0, files_failed: 0, error: null }] };
}
