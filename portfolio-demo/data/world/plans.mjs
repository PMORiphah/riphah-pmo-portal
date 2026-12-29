// The invented world: work plans (WBS). The progress of a plan, weighted by the length of its tasks, is the project's own %.
// project → phases: [phase, who, [[task, start, end, done %, first planned end if it slipped, updated, who], …]]
export const PLANS = {
  A1: [["Procurement", "Nadia", [["Agree specifications with the department", "2026-08-01", "2026-08-15", 100, null, "2026-08-15", "Nadia"], ["Tender and vendor award", "2026-08-16", "2026-09-10", 100, null, "2026-09-10", "Purchasing"]]],
    ["Site works", "Nadia", [["Medical gas and electrical works", "2026-09-01", "2026-10-31", 40, null, "2026-10-13", "Contractor"], ["Partitions, flooring and ceiling", "2026-09-20", "2026-11-15", 11, null, "2026-10-13", "Contractor"]]],
    ["Equipment", "Nadia", [["Beds and lab furniture delivered", "2026-09-15", "2026-10-10", 100, null, "2026-10-05", "Nadia"], ["Task trainers delivered", "2026-10-01", "2026-10-12", 100, null, "2026-10-12", "MedSim"], ["AV debriefing system: supply and fit", "2026-10-05", "2026-11-20", 20, null, "2026-10-13", "Brightline"], ["Simulators: import and customs", "2026-09-15", "2026-11-30", 25, "2026-11-10", "2026-10-13", "MedSim"]]],
    ["Commissioning and handover", "Nadia", [["Installation and commissioning", "2026-11-20", "2026-12-15", 0, null, "2026-08-02", "MedSim"], ["Staff training", "2026-12-16", "2026-12-28", 0, null, "2026-08-02", "Lab head"], ["Handover to Clinical Skills Lab", "2026-12-29", "2026-12-29", 0, null, "2026-08-02", "Nadia"]]]],
  A2: [["Clear and build", "Omar", [["Design agreed with the library committee", "2026-07-20", "2026-08-14", 100, null, "2026-08-14", "Library"], ["Move the periodicals to the basement", "2026-07-20", "2026-08-07", 100, null, "2026-08-07", "Library"], ["Strip the floor, frames for the quiet zone", "2026-08-10", "2026-09-04", 100, null, "2026-09-04", "Contractor"]]],
    ["Pods and furniture", "Omar", [["First six pods and all screens: made, delivered, placed", "2026-07-27", "2026-09-16", 100, null, "2026-09-16", "Oakridge"], ["Acoustic panels in the quiet zone", "2026-09-07", "2026-10-02", 100, null, "2026-10-02", "Oakridge"], ["Second lot: six pods, tables and chairs", "2026-11-02", "2026-11-27", 0, null, "2026-10-06", "Oakridge"], ["Quiet booths delivered and placed", "2026-10-19", "2026-12-10", 0, null, "2026-10-06", "Oakridge"], ["Self-service kiosk", "2026-11-12", "2026-12-11", 0, null, "2026-10-06", "Library"]]],
    ["Power and data", "Imran", [["Electrical and data works", "2026-10-01", "2026-11-27", null, null, "2026-10-12", "Summit"], ["Network switched on and tested", "2026-11-30", "2026-12-11", 0, null, "2026-07-20", "IT Services"]]],
    ["Opening", "Omar", [["Booking system and staff training", "2026-12-01", "2027-01-15", 0, null, "2026-07-20", "Library"], ["Trial with 60 students", "2027-01-18", "2027-01-29", 0, null, "2026-07-20", "Library"], ["Opening of the Digital Commons", "2027-01-31", "2027-01-31", 0, null, "2026-07-20", "Omar"]]]],
  A3: [["Equipment", "Imran", [["Core switches ordered and delivered", "2026-07-28", "2026-08-30", 100, null, "2026-08-30", "Silverline"], ["New core running beside the old one", "2026-08-31", "2026-09-19", 100, null, "2026-09-19", "Silverline"]]],
    ["Preparation", "Imran", [["Survey of every wiring closet", "2026-08-24", "2026-09-15", 100, null, "2026-09-15", "IT Services"], ["Distribution switches installed", "2026-09-21", "2026-10-30", null, null, "2026-10-12", "Silverline"], ["Switches for ten more closets (change request)", "2026-10-22", "2026-11-13", 0, null, "2026-10-12", "Silverline"]]],
    ["Cut-over", "Imran", [["Cut-over weekend", "2026-11-14", "2026-11-15", 0, null, "2026-07-28", "Silverline"], ["Watching, old core removed", "2026-11-16", "2026-11-29", 0, null, "2026-07-28", "IT Services"], ["Handover to IT Services", "2026-11-30", "2026-11-30", 0, null, "2026-07-28", "Imran"]]]],
  A6: [["Floor 1", "Faisal", [["Strip out and new pipes", "2026-07-15", "2026-08-07", 100, null, "2026-08-07", "Northwind"], ["Tiles and fittings", "2026-08-10", "2026-08-31", 100, null, "2026-08-31", "Northwind"]]],
    ["Floor 2", "Faisal", [["Strip out and new pipes", "2026-08-24", "2026-09-11", 100, null, "2026-09-11", "Northwind"], ["Tiles and fittings", "2026-09-14", "2026-10-02", 100, "2026-09-28", "2026-10-02", "Northwind"]]],
    ["Floor 3", "Faisal", [["Strip out and new pipes", "2026-09-14", "2026-10-02", 100, null, "2026-10-02", "Northwind"], ["Tiles and fittings", "2026-10-01", "2026-10-24", null, null, "2026-10-13", "Northwind"]]],
    ["Handover", "Faisal", [["Snag rounds with the warden", "2026-10-12", "2026-10-30", 30, null, "2026-10-13", "Faisal"], ["Handover to Student Affairs", "2026-10-31", "2026-10-31", 0, null, "2026-07-15", "Faisal"]]]],
};
const day = (d) => Date.parse(d + "T00:00:00Z") / 864e5, weight = (a, b) => Math.max(day(b) - day(a), 1);

/** project_tasks. The one open figure (null) of a plan is worked out so that the plan ends at the project's %. */
export function planRows({ uid, byKey, by }) {
  const rows = [];
  for (const [k, phases] of Object.entries(PLANS)) {
    const p = byKey(k), all = phases.flatMap((x) => x[2]), W = all.reduce((s, t) => s + weight(t[1], t[2]), 0), open = all.find((t) => t[3] == null);
    if (open) { const rest = all.reduce((s, t) => s + (t[3] || 0) * weight(t[1], t[2]), 0), v = (p.pct_complete * W - rest) / weight(open[1], open[2]), n = Math.round(v); if (n < 1 || n > 99) throw new Error(`plan of ${k}: ${open[0]} would be ${v.toFixed(1)}%`); open[3] = n; }
    const at = `${p.start_date < "2026-08-02" ? p.start_date : "2026-08-02"}T06:00:00Z`; let so = 0;
    for (const [phase, owner, tasks] of phases) {
      const pct = tasks.map((t) => t[3]), head = { id: uid("7a5c0001"), project_id: p.id, parent_id: null, name: phase, owner, start_date: null, end_date: null, baseline_start: null, baseline_end: null, pct_complete: 0, is_milestone: false,
        status: pct.every((x) => x === 100) ? "done" : pct.every((x) => x === 0) ? "not_started" : "in_progress", sort_order: ++so, notes: null, created_at: at, updated_at: at };
      rows.push(head, ...tasks.map(([name, start_date, end_date, done, slipped, updated, who], i) => ({ id: uid("7a5c0001"), project_id: p.id, parent_id: head.id, name, owner: who, start_date, end_date, baseline_start: start_date, baseline_end: slipped || end_date, pct_complete: done, is_milestone: start_date === end_date,
        status: done === 100 ? "done" : done > 0 ? "in_progress" : "not_started", sort_order: i + 1, notes: null, created_at: at, updated_at: `${updated}T09:00:00Z` }))); }
  }
  void by; return rows;
}
