// Portfolio demo: what the portal gained since 3 November, in the demo's invented world: SAP projects of ten years, benefits,
// achievements, the PMO's own tasks, change requests, AI notes and readings, the sign-in list. Everything here is fictional; the
// same seed always gives the same rows. Called by gen.mjs after extra.mjs; works on the tables it is given.
import { recomputeViews } from "./views.mjs";

const plus = (d, n) => new Date(Date.parse(d.slice(0, 10) + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const iso = (d, t = "06:00:00Z") => `${d}T${t}`;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PC = {   // profit centre → name, site (or site by store), Trust / University
  1010: ["Facilities Northbridge", "Northbridge", "EU"], 1020: ["IT Services", "Northbridge", "EU"], 1030: ["University Library", "Northbridge", "EU"],
  1040: ["Lakeside Campus Administration", "Lakeside", "EU"], 1050: ["Eastgate Campus Administration", "Eastgate", "EU"], 1060: ["Westfield School of Sciences", "Westfield", "EU"],
  1070: ["Student Affairs", "Hostels", "EU"], 2010: ["Hillview Medical College", "Hillview", "ET"], 2020: ["Hillview Dental College", "Hillview", "ET"],
  3010: ["Riverside Teaching Hospital", "Riverside Hospital", "ET"], "0010": ["Central Office Administration", "Central Office", "ET"], "0020": ["Investments Office", "Central Office", "ET"],
};
const NO_NAME = ["4090", "4110"];                              // profit centres missing from the setting: "Site not known"
const SYNC = "2026-10-15T05:10:00Z";                           // the last SAP read

export function todayTables(t, { NOW, uid, storyId }) {
  const DAY = NOW.slice(0, 10), R = rng(20261015);
  const pick = (a) => a[Math.floor(R() * a.length)], int = (a, b) => a + Math.floor(R() * (b - a + 1)), round = (n, s = 500) => Math.round(n / s) * s;
  const users = t.user_profiles, PMO = users.find((u) => u.role === "pmo"), pms = users.filter((u) => u.role === "project_manager" && u.is_active), guests = users.filter((u) => u.role === "guest");
  const P = t.projects, code = new Map(P.map((p) => [p.code, p])), carried = {}, STORY = P.find((p) => p.id === storyId), open = t.past_projects.filter((p) => p.status === "open");
  const DESIG = { pmo: "Project Management Office", project_manager: "Manager Projects", guest: "Director" };
  users.forEach((u) => Object.assign(u, { designation: DESIG[u.role], updated_at: u.created_at, secondary_email: null, last_seen_at: null }));

  // Columns added since: requests, statuses and updates in the conversations; revised deliverables
  t.comments.forEach((c) => { c.kind ??= "comment"; c.data ??= null; });
  t.past_project_updates.forEach((u) => { u.kind ??= "message"; u.pct_complete ??= null; u.justification ??= null; });
  t.project_deliverables.forEach((d) => Object.assign(d, { pcr_id: null, revised_title: null, revised_qty: null, revised_unit: null, revised_unit_cost: null, revised_total: null, revised_reason: null, revised_at: null, revised_by: null, revised_by_name: null }));
  t.project_tasks.forEach((x) => Object.assign(x, { predecessor_id: null, created_by: PMO.id }));

  // PMO Workspace
  const task = (list, title, due, o = {}) => ({ id: uid("7a5b0001"), list, title, note: null, priority: "normal", due_date: due, project_id: null, past_project_id: null, done: false, done_at: null, done_by: null, pr_made_by: null, removed: false, created_by: PMO.id, created_at: iso(plus(DAY, -int(3, 20))), updated_at: iso(plus(DAY, -1)), ...o });
  const TASKS = { pmo_todo: ["Send the October report to the board", "Check the cash-flow plan with Finance", "File the signed proposals"], head_pmo: ["Review the risk register", "Meet the Finance team"], manager_pmo: ["Visit the Hillview site", "Close the audit points", "Agree the vendor list"], exec_pmo: ["Update the procurement tracker", "Prepare the steering slides"], po1: ["Collect status from the managers", "Refresh the dashboard notes"], po2: ["Scan the delivery notes", "Call the kiosk vendor"], mto1: ["Tidy the document folders", "Photograph the finished labs"] };
  t.pmo_tasks = Object.entries(TASKS).flatMap(([list, xs]) => xs.concat("Weekly follow-up").map((title, i) => { const done = i === xs.length; return task(list, title, i === 2 ? null : plus(DAY, int(-2, 14)), { priority: ["high", "normal", "low"][i % 3], done, done_at: done ? iso(plus(DAY, -2)) : null, done_by: done ? PMO.id : null }); }));
  P.filter((p) => p.amount_released > 0).slice(0, 8).forEach((p, i) => { const done = i > 4; t.pmo_tasks.push(task("pending_pr", `PR for ${p.name}`, null, { project_id: p.id, done, done_at: done ? iso(plus(DAY, -i)) : null, done_by: done ? PMO.id : null, pr_made_by: done ? ["exec_pmo", "po1", "po2"][i % 3] : null })); });
  t.pmo_achievements = [["Library reading room opened", "delivery", 8200000], ["Bulk order saved on microscopes", "savings", 1150000], ["One form for all proposals", "process", null], ["PMO named in the annual report", "recognition", null], ["Projects portal in daily use", "digital", null], ["Reception kiosks handed over", "delivery", 1180000]]
    .map(([title, category, value_pkr], i) => ({ id: uid("ac410001"), title, achieved_on: plus("2026-07-14", i * 16), details: "A short note on what was done and who helped.", category, credit: i % 3 ? "team" : "exec_pmo", credits: i % 3 ? [] : ["exec_pmo", "po1"], project_id: null, past_project_id: null, value_pkr, removed: false, created_by: PMO.id, created_at: iso(plus("2026-07-15", i * 16)), updated_at: iso(plus("2026-07-15", i * 16)) }));
  t.pmo_pr_documents = [];

  // Benefits Realization (the list; the view adds the status)
  const cats = ["revenue", "student_experience", "patient_experience"];
  const ben = (p, fy, category, i) => ({ id: uid("be9f0001"), sr: i + 1, fiscal_year: fy, category, project_code: p.code, project_name: p.name, campus: p.campus, budget: p.approved_amount || p.bac || null, revenue: category === "revenue" && i === 0 ? 900000 : null, revenue_as_of: category === "revenue" && i === 0 ? "2026-09-30" : null, description: null, removed: false, created_by: PMO.id, created_at: iso("2026-10-05"), updated_at: iso("2026-10-05"), updated_by: PMO.id });
  t.benefit_realization = [...t.past_projects.filter((p) => p.fiscal_year === "FY 25-26").map((p, i) => ben(p, "FY 25-26", cats[i % 3], i)), ...P.filter((p) => ["closed", "approved"].includes(p.workflow_stage) && p.portfolio === "capex").slice(0, 10).map((p, i) => ben(p, "FY 26-27", cats[(i + 1) % 3], i))];

  // ── SAP: 510 projects ──
  const COUNT = { "17-18": 6, "18-19": 9, "19-20": 12, "20-21": 18, "21-22": 27, "22-23": 41, "23-24": 62, "24-25": 97, "25-26": 138, "26-27": 100 };
  const WHAT = ["Proc. of Lab Equipment", "Renov. of Faculty Offices", "CCTV Cameras Inst.", "Supply & Inst. of AC Units", "Furniture for Class Rooms", "Upgrad. of Computer Lab", "Civil Works-Ground Floor", "UPS & Batteries", "Drinking Water Treatment Unit", "Electrical Works Phase II", "Biomed Equip", "Multimedia for Lecture Halls", "Office Renovation", "Rooftop Solar Array 50 KW", "Network Switches", "Paint & Polish Works", "Boundary Wall Repair", "Library Books & Racks", "Lift Maint. & Upgrade", "Fire Safety Equipment", "Generator Overhaul", "Hostel Beds & Mattresses", "Dental Units", "Kitchen Equipment", "Parking Shed", "Roof Water Proofing", "Lab Consumables Store", "Sports Ground Levelling", "ERP Module Licences", "Exam Hall Chairs"];
  const TAG = { Northbridge: "NB", Hostels: "HST", Lakeside: "LKS", Eastgate: "EGT", Westfield: "WFD", Hillview: "HVW", "Riverside Hospital": "RVH", "Central Office": "HO" };
  const siteOf = (k) => PC[k]?.[1] || "";
  const terse = (s) => s.replace(/Renovation/g, "Renov.").replace(/Replacement/g, "Replc.").replace(/Installation/g, "Inst.").replace(/Upgrade/g, "Upgrad.").replace(/Equipment/g, "Equip").replace(/Laboratory/g, "Lab");
  const S = new Map(), yearOf = (c) => { const y = Number(c.slice(3, 5)); return `${y - 1}-${y}`; };
  const status = (r, spent, left) => r <= 0 ? "Not released" : left < -0.5 ? "Over budget" : spent / r >= 0.95 ? "Critical" : spent / r >= 0.75 ? "Watch" : "Healthy";
  const put = (sap_id, description, launch_year, released, o = {}) => {
    const age = 27 - Number(launch_year.slice(3)), prior_released = o.prior || 0;
    const use = o.use ?? (age === 0 ? R() * 0.6 : age === 1 ? 0.35 + R() * 0.65 : R() < 0.06 ? 1.01 + R() * 0.08 : 0.86 + R() * 0.14), ord = age === 0 ? R() * 0.35 : age === 1 ? R() * 0.2 : R() < 0.15 ? R() * 0.06 : 0;
    const expenditure = o.spent ?? round(released * use, 1), commitment = o.ordered ?? round(Math.max(0, use > 1 ? 0 : released * Math.min(ord, 1 - use)), 1), left = released - commitment - expenditure;
    const from = 2000 + Number(launch_year.slice(0, 2)), yrs = Array.from({ length: age > 0 && R() < 0.35 ? 2 : 1 }, (_, i) => String(from + i)); if (prior_released) yrs.push("2026"); if (o.years) yrs.splice(0, 9, ...o.years);
    const q = R() < 0.09 ? int(1, 60) : null, moved = plus("2026-10-15", -int(age === 0 ? 0 : 1, age === 0 ? 20 : age === 1 ? 40 : 4));
    S.set(sap_id, { sap_id, description, launch_year, budget_year: [...new Set(yrs)].join(", "), total_budget: R() < 0.05 ? released + round(released * 0.1) : released, released, commitment, expenditure, available_budget: Math.max(0, left), planned_qty: q == null ? null : String(q), actual_qty: q == null ? null : String(int(0, q)), utilization_display: R() < 0.12 && released > 0 ? `${((expenditure / released) * 100).toFixed(1)}%` : null, status: status(released, expenditure, left),
      first_seen: "2026-10-08T07:20:00Z", changed_at: moved <= "2026-10-08" ? "2026-10-08T07:20:00Z" : iso(moved, "05:10:00Z"), seen_at: SYNC, prior_released, kept: {}, removed: false });
  };
  // the portal's own projects first, so their figures agree (a few are left to differ, for SAP Check)
  P.forEach((p, i) => { const prior = carried[p.code] || 0, off = [40, 44].includes(i) ? 350000 : 0, rel = p.amount_released + prior + off; put(p.code, terse(p.name), yearOf(p.code), rel, { prior, spent: i % 7 === 3 && p.actual_cost ? round(p.actual_cost * 0.8, 1) : p.actual_cost + prior, ordered: round(rel * 0.04, 1) * (rel > p.actual_cost + prior ? 1 : 0) }); });
  t.past_projects.forEach((p, i) => { if (!S.has(p.code)) put(p.code, terse(p.name), yearOf(p.code), p.released_amount + (i === 5 ? 120000 : 0)); });
  t.carry_forward_projects.forEach((c) => { if (!S.has(c.code)) put(c.code, terse(c.name), yearOf(c.code), round(Math.abs(c.amount) * (1.6 + R() * 2), 100)); });
  for (const [y, want] of Object.entries(COUNT)) {
    const yy = y.slice(3), all = Object.keys(PC).filter((k) => k !== "0020"); let have = [...S.values()].filter((s) => s.launch_year === y).length, i = 0;
    while (have < want) {
      const short = Number(yy) <= 21 || (Number(yy) <= 23 && R() < 0.5), k = R() < 0.03 && !short ? pick(NO_NAME) : pick(all), org = PC[k]?.[2] || "ET"; i++;
      const id = short ? (i % 4 ? `${org}.${yy}-${String(i).padStart(3, "0")}` : `CPX-${yy}${String(i).padStart(2, "0")}`) : `${org}.${yy}${k}-${String(40 + i % 59).padStart(2, "0")}`;
      if (S.has(id)) continue;
      const site = siteOf(k), d = `${pick(WHAT)} ${R() < 0.5 ? TAG[site] || "" : site}`.trim(), big = R();
      put(id, R() < 0.25 ? d.toUpperCase() : d, y, yy === "27" && R() < 0.3 ? 0 : round((big < 0.04 ? 2.5e7 + R() * 9e7 : big < 0.3 ? 4e6 + R() * 1.4e7 : 1.2e5 + R() * 3.8e6), 500)); have++;
    }
  }
  t.sap_projects = [...S.values()].sort((a, b) => a.sap_id < b.sap_id ? -1 : 1);
  t.sap_syncs = [["2026-10-08T07:20:00Z", "8 Oct 2026", 0, 510], ["2026-10-14T05:05:00Z", "14 Oct 2026", 24, 0], [SYNC, "15 Oct 2026", 29, 2]].map(([at, report_date, changed, added], i) => ({ id: `sample-${i + 1}`, captured_at: at, received_at: at, report_date, report_mode: "cached", projects: i === 2 ? 510 : 508, changed, added, last_same_at: i === 2 ? "2026-10-15T09:00:00Z" : null }));
  t.sap_syncs[0].added = 508;
  const cand = t.sap_projects.filter((s) => s.released > 0 && Number(s.launch_year.slice(3)) >= 26); t.sap_changes = [];
  for (let i = 0; i < 58; i++) { const s = cand[(i * 7) % cand.length], field = ["expenditure", "commitment", "released", "expenditure"][i % 4], late = i % 2, v = s[field], at = late ? SYNC : "2026-10-14T05:05:00Z"; s.changed_at = at > s.changed_at ? at : s.changed_at;
    t.sap_changes.push({ id: i + 1, sync_id: late ? "sample-3" : "sample-2", sap_id: s.sap_id, at, field, old: field === "commitment" ? v + round(s.released * 0.05, 1) : Math.max(0, v - round(s.released * (0.03 + R() * 0.12), 1)), new: v }); }
  t.sap_projects.filter((s) => s.launch_year === "26-27" && !code.has(s.sap_id)).slice(0, 2).forEach((s, i) => { s.first_seen = SYNC; s.changed_at = SYNC; t.sap_changes.push({ id: 59 + i, sync_id: "sample-3", sap_id: s.sap_id, at: SYNC, field: "new", old: null, new: s.released }); });
  t.sap_changes.sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : b.id - a.id);

  // PS's own summary tables, as ps-intake/page.ts reads them (amounts as plain strings, the rest as shown)
  const AREA = (s) => /lab|biomed|dental|equip|microscope|monitor/i.test(s.description) ? "Laboratory & Medical Equipment" : /cctv|network|computer|ups|erp|multimedia|server|kiosk|wi-fi|firewall/i.test(s.description) ? "Information Technology" : /renov|civil|wall|roof|paint|block|refurb|ramp/i.test(s.description) ? "Civil Works" : /furniture|chair|bed|rack|seat|library/i.test(s.description) ? "Furniture & Library" : /solar|electric|generator|ac units|water|lift|fire/i.test(s.description) ? "Electrical & Mechanical" : "General";
  const PLANT = (s) => s.sap_id.startsWith("EU") ? "2100 - University" : s.sap_id.startsWith("CPX") ? "Not assigned" : /\d{2}20\d\d-|3010/.test(s.sap_id) ? "1200 - Trust Hospitals" : "1100 - Trust";
  const FYL = (s) => "20" + s.launch_year, COL = ["TOTAL BUDGET", "RELEASED", "COMMITMENT", "EXPENDITURE", "AVAILABLE"], FLD = ["total_budget", "released", "commitment", "expenditure", "available_budget"];
  const pct = (a, b) => b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "0.0%";
  const table = (view, nth, heads, keys, cols) => { const g = new Map(); for (const s of t.sap_projects) { const k = keys.map((f) => f(s)).join("|"); (g.get(k) || g.set(k, []).get(k)).push(s); }
    const row = (lab, xs) => { const sum = FLD.map((f) => xs.reduce((a, s) => a + s[f], 0)), v = { PROJECTS: String(xs.length), "RELEASED %": pct(sum[1], sum[0]), "UTILIZATION %": pct(sum[3], sum[1]) }; COL.forEach((c, i) => { v[c] = String(sum[i]); }); return [...lab, ...cols.map((c) => v[c])]; };
    return { view, n: nth, columns: [...heads, ...cols], rows: [...g].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, xs]) => row(k.split("|"), xs)) }; };
  const full = ["PROJECTS", ...COL, "UTILIZATION %"];
  t.sap_breakdowns = [table("category", 0, ["FUNCTIONAL AREA"], [AREA], full), table("plant", 0, ["PLANT"], [PLANT], full), table("year", 0, ["YEAR"], [FYL], ["PROJECTS", "TOTAL BUDGET", "RELEASED", "RELEASED %", "COMMITMENT", "EXPENDITURE", "AVAILABLE"]),
    table("pivots", 0, ["FUNCTIONAL AREA", "FISCAL YEAR"], [AREA, FYL], ["PROJECTS", "RELEASED", "EXPENDITURE", "UTILIZATION %"]), table("pivots", 1, ["PLANT", "FISCAL YEAR"], [PLANT, FYL], ["PROJECTS", "RELEASED", "EXPENDITURE", "UTILIZATION %"])];


  // Settings, the sign-in list, AI rows
  const set = (key, value) => { const r = t.settings.find((s) => s.key === key); if (r) r.value = value; else t.settings.push({ key, value }); };
  const team = t.settings.find((s) => s.key === "team_config").value; delete team.deputy_pmo;
  for (const [k, name] of Object.entries({ mto1: "Mina Ashworth", mto2: "Noor Kendall" })) team[k] = { name, desc: "Works with the project managers on every site.", photo: "" };
  set("head_pmo", { user_ids: [] }); set("review_viewers", { user_ids: [] }); set("campus_viewers", { viewers: {} }); set("request_cc", { user_ids: [] }); set("sap_all_years", { guests: true });
  set("goals_reminders", { enabled: false, emails: {} }); set("welcome_email", { cc: ["pmo@university.example"], password: "sample-only" });
  set("inventory_asset_classes", { groups: Object.fromEntries([...new Set(t.inventory_items.map((x) => x.material_group))].map((g) => [g, /Furniture|IT|AV|Medical|HVAC|Security|Safety/.test(g) ? "equipment" : "building"])), default: "building", names: [], lines: {} });
  t.google_allowlist = users.filter((u) => u.role !== "pmo").map((u) => ({ email: u.email, full_name: u.full_name, designation: u.designation, role: u.role, active: u.is_active, note: null, added_by: PMO.id, added_at: iso("2026-08-17"), updated_at: iso("2026-08-17") }));
  t.super_admins = [{ user_id: PMO.id, added_at: iso("2026-08-17") }];
  for (const k of ["ai_usage", "ai_daily", "ai_suggestions", "ai_test_runs", "document_readings", "media_readings", "project_briefs", "epdd_file_readings", "inventory_readings"]) t[k] ??= [];
  recomputeViews(t, DAY);
  return { docs: {}, assets: [] };
}
