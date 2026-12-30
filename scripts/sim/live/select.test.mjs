// PMO Simulation (live data): the scene-subject rules (src/sim/live/select.js). PUBLIC, no data.
//
//   node scripts/sim/live/select.test.mjs                       (invented data only)
//   SIM_FIXTURE=<private dir> node scripts/sim/live/select.test.mjs   (+ the golden plan of the fixture)
//
// Part 1 runs on scripts/sim/live/synthetic.mjs (invented) and checks every rule and its variants by
// mutation. Part 2 runs on the private fixture (fixture-tables.json + fixture-expect.json) and is
// skipped when SIM_FIXTURE is unset; no value from it is printed.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { selectPlan, candidatesOf, aliasOf, detectTestAccounts, testAccountCandidatesOf } from "../../../src/sim/live/select.js";
import { fmtM } from "../../../src/sim/live/format.js";
import { syntheticTables, syntheticCtx, IDS, NOW } from "./synthetic.mjs";

const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));
const T = () => structuredClone(syntheticTables());
const plan = (tables = T(), over = {}) => selectPlan(tables, syntheticCtx(over));
const proj = (t, n) => t.projects.find((p) => p.id === IDS.project(n));
/** The same with West's two projects without a manager: the three compared are then South (every project has one), North and East. */
const NE = () => { const t = T(); t.project_assignments = t.project_assignments.filter((a) => ![IDS.project(13), IDS.project(14)].includes(a.project_id)); return t; };
const met = (t, n) => t.project_metrics.find((p) => p.id === IDS.project(n));
let n = 0;
const ok = (name, fn) => { fn(); n++; void name; };

// ── Part 1: invented data ────────────────────────────────────────────────────
ok("baseline", () => {
  const p = plan();
  assert.equal(p.v, 1);
  assert.deepEqual(p.asOf, { takenAt: NOW, pktDate: "2031-03-10", utcDate: "2031-03-10", hhmm: "10:30", dateText: "10 Mar 2031", fyLabel: "FY 2030-31" });
  assert.deepEqual(p.dashboard, { capexTotal: 162e6, capexCount: 14, dfTotal: 162e6, dfLive: true, closedN: 1, closedLive: true });
  assert.deepEqual(p.investments, { invN: 1 });
  assert.deepEqual(p.payments, { approved: 101e6, released: 68e6, paidProjects: 1, paidTotal: 500000, variant: "one" });
  assert.deepEqual(p.cashflow, { hasRows: true, peakMonth: "2031-04-01", peakLabel: "Apr 31", monthName: "April", peakTotal: 15e6, peaked: false });
  const s = p.story;
  assert.equal(s.id, IDS.project(1)); assert.equal(s.kind, "progress"); assert.equal(s.searchText, "XQZ"); assert.equal(s.searchRows, 1);
  assert.equal(s.alias, "XQZ renovation"); assert.equal(s.tag, "XQZ"); assert.equal(s.aliasScreen, "XQZ");
  assert.equal(s.pmId, IDS.user(2)); assert.equal(s.docCount, 2); assert.equal(s.hasPddDoc, true); assert.equal(s.pddFile, "PDD XQZ Hall.pdf");
  assert.equal(s.releasedState, "full"); assert.equal(s.pct, 60); assert.equal(s.endDate, "2031-06-30"); assert.equal(s.endPassed, false);
  assert.equal(p.wbs, null, "no project has tasks"); assert.equal(s.campus, "North Campus");
  assert.deepEqual(p.timeline, { campus: "North Campus" });
  assert.deepEqual(p.performance, { allReport: false, storyShown: true, storyOnTime: true });
  assert.deepEqual(p.risks, { total: 5, open: 4, critical: 0, cell: "medium-high", cellN: 3, cellShown: 3, prob: "medium", impact: "high", rowId: IDS.risk(2) });
  const c = p.compare;
  assert.equal(c.campusCount, 4);
  assert.deepEqual(c.defaults, ["South Campus", "North Campus"]);
  assert.deepEqual(c.trio, ["South Campus", "West Campus", "North Campus"], "the sites where every project has its manager come first");
  assert.deepEqual(c.tickOps, [{ op: "tick", campus: "West Campus" }]);
  assert.deepEqual(c.columns, ["South Campus", "North Campus", "West Campus"]);
  assert.deepEqual(c.leaders, { A: "South Campus", R: "South Campus", S: "West Campus", T: null });
  assert.equal(c.leaderVariant, "AR_S"); assert.equal(c.tie, false); assert.equal(c.trailer, null);
  assert.deepEqual(p.assign, { campus: "North Campus", variant: "trio", total: 5, skippedClosed: 1, toAssign: 1, leftAlone: 3 });
  assert.deepEqual(p.users, { signIn: 7, testIds: [IDS.user(5)], row: { userId: IDS.user(2), username: "pm.alpha", fullName: "Alpha Person", assigned: 4 } });
  assert.deepEqual(p.updates, { projectId: IDS.project(6), code: "SX-01", lastCommentId: IDS.comment(2), count: 2, threads: 2, variant: "pm" });
  assert.deepEqual(p.past, { show: IDS.past(1), open: 2, id: IDS.past(1), code: "PX-01", messages: 4, lastMessageId: IDS.pastMsg(4), searchText: "Studio", variant: "thread" });
  const g = p.gallery;
  assert.equal(g.total, 6); assert.equal(g.photos, 5); assert.equal(g.videos, 1); assert.equal(g.projectId, IDS.project(6)); assert.equal(g.campus, "South Campus");
  assert.equal(g.filteredCount, 3); assert.equal(g.onlyProject, true); assert.equal(g.variant, "subject"); assert.equal(g.alias, "Sports Court");
  assert.equal(g.firstPhotoId, IDS.att(11));
  assert.deepEqual(p.report, { id: IDS.report(2), kind: "draft", month: "February", year: 2031, asAtText: "5 Mar 2031",
    variant: "draft", monthly: 1, stale: false, staleTiles: [] });
  assert.deepEqual(p.flags.typedTexts.map((x) => `${x.key}.${x.field}`), ["approved_projects.insight", "remaining_capex.sub"]);
  assert.deepEqual(p.flags.overrideRejected, []);
});

ok("pure, JSON-only, deterministic, no real clock, no plan tables", () => {
  const t = T();
  const a = plan(t);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, "JSON round trip");
  assert.equal(canon(plan(T())), canon(a), "same input, same plan");
  const realNow = Date.now;
  Date.now = () => { throw new Error("selectPlan read the real clock"); };
  try { plan(T()); } finally { Date.now = realNow; }
  const t2 = T();
  t2.project_raci = [{ id: "r1", project_id: IDS.project(1), raci_role: "R" }];
  t2.past_project_tasks = [{ id: "pt1", past_project_id: IDS.past(1) }];
  assert.equal(canon(plan(t2)), canon(a), "the plan does not read plan-dependent tables");
  // Only scene 8's tasks are counted from their rows, as the tab's header does; who it shows was settled before they were read.
  t2.project_task_rollup = [{ project_id: IDS.project(1), task_count: 1 }]; const before = plan(t2); assert.equal(before.wbs.tasks, 1);
  t2.project_tasks = [{ id: "t1", project_id: IDS.project(1), name: "x", start_date: "2031-01-05", end_date: "2031-02-05" }, { id: "t3", project_id: IDS.project(1), name: "z", start_date: "2031-02-06", is_milestone: true }, { id: "t2", project_id: IDS.project(2), name: "y" }];
  const b = plan(t2);
  assert.equal(b.wbs.tasks, 2); assert.equal(b.wbs.dated, true);
  assert.equal(canon({ ...b, wbs: before.wbs }), canon(before));
  assert.throws(() => selectPlan(T(), { overrides: {} }), /ctx.now/);
});

ok("scene 8's project: the followed one, another one, none", () => {
  const roll = (...l) => { const t = T(); t.project_task_rollup = l.map(([n, c]) => ({ project_id: IDS.project(n), task_count: c })); return t; };
  let w = plan(roll([1, 3], [2, 40])).wbs; assert.equal(w.id, IDS.project(1)); assert.equal(w.other, false, "its own tasks come first");
  // Another approved or closed one with the most; never one that has not been approved, nor an investment.
  const late = T().projects.filter((p) => p.portfolio === "capex" && ["approved", "closed"].includes(p.workflow_stage) && p.id !== IDS.project(1)).map((p) => p.id), early = T().projects.find((p) => p.portfolio === "capex" && !["approved", "closed"].includes(p.workflow_stage)).id, inv = T().projects.find((p) => p.portfolio !== "capex")?.id;
  const t = T(); t.project_task_rollup = [{ project_id: early, task_count: 90 }, ...(inv ? [{ project_id: inv, task_count: 80 }] : []), { project_id: late[0], task_count: 5 }, { project_id: late[1], task_count: 9 }]; w = plan(t).wbs;
  assert.equal(w.id, late[1]); assert.equal(w.other, true); assert.equal(w.tasks, 9); assert.equal(w.dated, false); assert.ok(w.searchText && w.sign && /^[A-Z0-9]/.test(w.name));
  t.project_task_rollup.reverse(); assert.equal(canon(plan(t).wbs), canon(w), "in any order of rows"); assert.equal(plan(t).story.id, IDS.project(1), "the followed project stays");
  assert.equal(plan(roll([1, 0])).wbs, null);
});

ok("dashboard, investments, payments variants", () => {
  let t = T(); t.settings[1].value.df_recommended.value = "170.0M"; assert.equal(plan(t).dashboard.dfLive, false);
  t = T(); t.investment_metrics[0].total_projects = 0; assert.equal(plan(t).investments.invN, 0);
  t = T(); t.portfolio_dashboard[0].budget_consumed = 0; assert.equal(plan(t).payments.variant, "nothing");
  t = T(); t.projects.forEach((p) => { p.payments_made = 0; }); assert.equal(plan(t).payments.variant, "none");
  t = T(); [6, 10].forEach((k) => { proj(t, k).payments_made = 1000; }); assert.equal(plan(t).payments.variant, "few");
  t = T(); [1, 6, 10, 13].forEach((k) => { proj(t, k).payments_made = 1000; }); assert.equal(plan(t).payments.variant, "paid");
});

ok("cashflow", () => {
  assert.equal(plan(T(), { now: Date.parse("2031-05-20T05:00:00Z") }).cashflow.peaked, true);
  let t = T(); t.project_cashflows = t.project_cashflows.filter((r) => r.bucket === "investment");
  assert.deepEqual(plan(t).cashflow, { hasRows: false, peakMonth: null, peakLabel: null, monthName: null, peakTotal: null, peaked: false });
  t = T(); t.project_cashflows.push({ id: "x", month: "2031-05-01", amount: 1, bucket: "pmdc" });
  assert.equal(plan(t).cashflow.peakMonth, "2031-05-01", "the larger month wins");
});

ok("story candidates, fallbacks and overrides", () => {
  let t = T(); t.project_attachments = t.project_attachments.filter((a) => !(a.project_id === IDS.project(1) && a.kind === "document"));
  let s = plan(t).story;
  assert.equal(s.id, IDS.project(13)); assert.equal(s.hasPddDoc, false); assert.equal(s.alias, "Old Library"); assert.equal(s.token, null);
  assert.equal(s.tag, "Old Library"); assert.equal(s.aliasScreen, "Library");
  t = T(); proj(t, 1).pct_complete = 0; proj(t, 13).pct_complete = 0;
  s = plan(t).story; assert.equal(s.id, IDS.project(5)); assert.equal(s.kind, "closed"); assert.equal(s.stage, "closed");
  assert.equal(s.searchText, "NX-05", "no all-caps token: the code is typed");
  t = T(); proj(t, 1).pct_complete = 0; proj(t, 13).pct_complete = 0;
  t.project_attachments = t.project_attachments.filter((a) => a.kind !== "document");
  const p0 = plan(t);
  assert.equal(p0.story, null); assert.equal(p0.timeline.campus, null); assert.equal(p0.performance.storyShown, false);
  t = T(); met(t, 1).schedule_flag = "delayed"; assert.equal(plan(t).story.id, IDS.project(13), "on schedule only");
  t = T(); met(t, 1).budget_flag = "over"; assert.equal(plan(t).story.id, IDS.project(13), "not over budget");
  t = T(); proj(t, 1).end_date = "2031-03-09"; assert.equal(plan(t).story.id, IDS.project(13), "planned end not passed");
  t = T(); proj(t, 1).end_date = "2031-03-10"; assert.equal(plan(t).story.id, IDS.project(1), "ends today: still a candidate");
  t = T(); for (let k = 0; k < 3; k++) t.projects.push({ ...proj(t, 3), id: `xx${k}`, code: `ZZ-0${k}`, name: `XQZ annex ${k}` });
  s = plan(t).story; assert.equal(s.searchText, "NX-01"); assert.equal(s.searchRows, 1);
  t = T(); proj(t, 1).bac = 30e6; assert.equal(plan(t).story.releasedState, "partly");
  t = T(); t.project_task_rollup = [{ project_id: IDS.project(1), task_count: 3 }, { project_id: IDS.project(2), task_count: 1 }];
  assert.equal(plan(t).wbs.tasks, 3, "the roll-up counts until the rows are read");
  t = T(); t.project_task_rollup = [{ project_id: IDS.project(13), task_count: 5 }]; assert.equal(plan(t).story.id, IDS.project(13), "a project with planned tasks is preferred");
  t.project_task_rollup[0].tasks_end = "2031-03-10"; assert.equal(plan(t).story.id, IDS.project(13), "its last task ends today: still a candidate");
  t.project_task_rollup[0].tasks_end = "2031-03-09"; assert.equal(plan(t).story.id, IDS.project(1), "its tasks have run out: red on the Timeline, so another project is followed");
  let p = plan(T(), { overrides: { storyId: IDS.project(13) } }); assert.equal(p.story.id, IDS.project(13)); assert.deepEqual(p.flags.overrideRejected, []);
  p = plan(T(), { overrides: { storyId: IDS.project(5) } }); assert.equal(p.story.kind, "closed", "a closed candidate may be chosen");
  p = plan(T(), { overrides: { storyId: IDS.project(2) } }); assert.equal(p.story.id, IDS.project(1)); assert.deepEqual(p.flags.overrideRejected, ["storyId"]);
  p = plan(T(), { overrides: { storyAlias: "the hall works" } }); assert.equal(p.story.alias, "the hall works"); assert.equal(p.story.tag, "XQZ");
  p = plan(T(), { overrides: { storyAlias: "something else" } }); assert.equal(p.story.alias, "XQZ renovation"); assert.deepEqual(p.flags.overrideRejected, ["storyAlias"]);
});

ok("aliasOf", () => {
  assert.deepEqual(aliasOf({ name: "Renovation & Upgradation of XQZ Block", campus: "Far Campus" }), { alias: "XQZ renovation", token: "XQZ" });
  assert.deepEqual(aliasOf({ name: "Campus Relocation Farfield To Nearby", campus: "Farfield" }), { alias: "Farfield relocation", token: "Farfield" });
  assert.deepEqual(aliasOf({ name: "Establishment of Zeta House (QRS)", campus: "QRS" }), { alias: "Zeta House", token: null });
  assert.deepEqual(aliasOf({ name: "Procurement of Lab Kits for Year One", campus: "Q" }), { alias: "Lab Kits for Year", token: null });
  assert.deepEqual(aliasOf({ name: "KIOSK Cabin Q-9", campus: "Q-9" }), { alias: "KIOSK Cabin Q-9", token: "KIOSK" });
  assert.deepEqual(aliasOf({ name: "Main Gate QRS works", campus: "QRS" }), { alias: "Main Gate QRS works", token: "QRS" }, "the campus itself is a last resort token");
  const name = (n) => aliasOf({ name: n, campus: "Far Campus" }).alias;   // read aloud, and may end a sentence
  assert.equal(name("Development of Depart. lib. XQZ"), "Development of Departmental library", "short forms are written out, no stop at the end");
  assert.equal(name("Renov.of Boys Common Rooms"), "Boys Common Rooms"); assert.equal(name("Upgrad of Hosp Facilities (Ph2)"), "Hospital Facilities");
  assert.equal(name("Construction of New cafeteria hall and Common Room"), "New cafeteria hall", "never ends in “and”"); assert.equal(name("Roof Treatment of Library, Block C"), "Roof Treatment of Library");
  assert.equal(name("Repair & Upgradation of Demo Rooms"), "Repair & Upgradation of Demo Rooms"); assert.equal(name("Provision of 8 × 40 ft containers for offices"), "Provision of 8 × 40 ft containers");
  assert.equal(name("Archive Hall Level 3"), "Archive Hall Level 3", "a whole name keeps its number"); assert.equal(name("Workstations"), "Workstations");
});

ok("performance", () => {
  let t = T(); t.project_metrics.forEach((m) => { m.pct_complete = 10; }); assert.equal(plan(t).performance.allReport, true, "every row reports its progress");
  t = T(); met(t, 1).workflow_stage = "mt_review"; assert.equal(plan(t).performance.storyShown, false);
});

ok("risks", () => {
  let t = T(); t.project_risks_scored.push({ id: "zz", project_id: IDS.project(6), probability: "high", impact: "high", status: "open", title: "Big one", severity: "critical" });
  let r = plan(t).risks; assert.equal(r.critical, 1); assert.equal(r.cell, "medium-high", "the square with the most, never the critical one for being critical");
  t = T(); t.project_risks_scored[1].status = "closed"; t.project_risks_scored[2].status = "closed";
  r = plan(t).risks; assert.equal(r.cell, "medium-high"); assert.equal(r.cellN, 3); assert.equal(r.cellShown, 1, "closed risks are not counted in the cell");
  assert.equal(r.rowId, IDS.risk(1), "no row qualifies: the cell's first row");
  t = T(); t.project_risks_scored.forEach((x) => { x.status = "closed"; }); r = plan(t).risks; assert.equal(r.cell, null); assert.equal(r.open, 0);
  t = T(); t.project_risks_scored = []; r = plan(t).risks; assert.equal(r.total, 0); assert.equal(r.cell, null);
  let p = plan(T(), { overrides: { riskRowId: IDS.risk(3) } }); assert.equal(p.risks.rowId, IDS.risk(3));
  p = plan(T(), { overrides: { riskRowId: IDS.risk(5) } }); assert.equal(p.risks.rowId, IDS.risk(2)); assert.deepEqual(p.flags.overrideRejected, ["riskRowId"]);
  t = T(); t.project_risks_scored.push({ id: "m1", project_id: IDS.project(13), probability: "medium", impact: "medium", status: "open", title: "a", severity: "medium" },
    { id: "m2", project_id: IDS.project(13), probability: "medium", impact: "medium", status: "open", title: "b", severity: "medium" });
  assert.equal(plan(t).risks.cell, "medium-high", "a tie goes to the higher severity");
});

ok("compare leaders and the equal-figure guard", () => {
  let t = NE(); proj(t, 1).bac = 41e6;       // North approved 50.0M = South 50.0M
  const three = plan(NE()).compare; assert.deepEqual(three.trio, ["South Campus", "North Campus", "East Campus"]); assert.deepEqual(three.columns, ["South Campus", "North Campus", "East Campus"]);
  assert.equal(three.leaderVariant, "AR", "East is far behind on the share released: that share is not spoken of"); assert.deepEqual(three.trailer, { campus: "East Campus", releasedRate: 0.05, pddNot: 1, projects: 3 });
  let c = plan(t).compare; assert.equal(c.tie, true); assert.equal(c.leaderVariant, "tie");
  t = NE(); proj(t, 1).bac = 41.04e6;        // 50.04M prints 50.0M too
  assert.equal(plan(t).compare.leaderVariant, "tie");
  t = NE(); proj(t, 10).amount_released = 5e6; c = plan(t).compare;   // East 25 %: not under half the median
  assert.equal(c.leaders.T, null); assert.equal(c.leaderVariant, "AR_S");
  t = NE(); proj(t, 10).amount_released = 8e6; proj(t, 6).amount_released = 59e6; c = plan(t).compare;
  assert.equal(c.leaders.S, "South Campus"); assert.equal(c.leaderVariant, "ARS");
  t = NE(); proj(t, 10).amount_released = 5e6; proj(t, 1).amount_released = 20e6; proj(t, 2).amount_released = 20e6; c = plan(t).compare;
  assert.equal(c.leaders.R, "North Campus"); assert.equal(c.leaderVariant, "A_R");
  t = NE(); proj(t, 13).campus = null; c = plan(t).compare; assert.equal(c.campusCount, 5); assert.ok(!c.trio.includes("No campus"));
  t = NE(); proj(t, 13).df_recommended_amount = 100e6; c = plan(t).compare;   // defaults become West (102) and South (88)
  assert.deepEqual(c.defaults, ["West Campus", "South Campus"]);
  assert.deepEqual(c.tickOps, [{ op: "untick", campus: "West Campus" }, { op: "tick", campus: "North Campus" }, { op: "tick", campus: "East Campus" }]);
  assert.deepEqual(c.columns, ["South Campus", "North Campus", "East Campus"]);
});

ok("assign", () => {
  let t = T(); t.project_assignments.push({ id: "a1", project_id: IDS.project(11), user_id: IDS.user(4) }, { id: "a2", project_id: IDS.project(12), user_id: IDS.user(4) });
  let a = plan(t).assign; assert.equal(a.campus, "North Campus"); assert.equal(a.variant, "other"); assert.equal(a.toAssign, 1); assert.equal(a.leftAlone, 3); assert.equal(a.skippedClosed, 1);
  t.project_assignments.push({ id: "a3", project_id: IDS.project(4), user_id: IDS.user(2) });
  proj(t, 14).id = "west-unassigned"; t.project_assignments = t.project_assignments.filter((x) => x.project_id !== IDS.project(14));
  a = plan(t).assign; assert.equal(a.campus, "West Campus");
  const o = plan((() => { const u = T(); for (const [k, n] of [["o1", 4]]) u.project_assignments.push({ id: k, project_id: IDS.project(n), user_id: IDS.user(2) }); return u; })()).assign;
  assert.equal(o.campus, "East Campus"); assert.equal(o.variant, "other", "none of the three compared has one left to assign"); assert.equal(o.toAssign, 2);
  t.project_assignments.push({ id: "a4", project_id: "west-unassigned", user_id: IDS.user(6) });
  a = plan(t).assign; assert.equal(a.variant, "none"); assert.equal(a.campus, "South Campus"); assert.equal(a.toAssign, 0);
});

ok("users", () => {
  let p = plan(T(), { testAccounts: [] }); assert.deepEqual(p.users.testIds, []);
  assert.equal(p.users.row.username, "pm.alpha");
  p = plan(T(), { testAccounts: [IDS.user(2)] }); assert.deepEqual(p.users.testIds, [IDS.user(2)], "a ticked account with assignments counts as a test account");
  assert.notEqual(p.users.row?.username, "pm.alpha", "a test account is never the named row");
  p = plan(T(), { overrides: { usersUserId: IDS.user(4) } }); assert.equal(p.users.row.username, "pm.alpha"); assert.deepEqual(p.flags.overrideRejected, ["usersUserId"]);
  p = plan(T(), { overrides: { usersUserId: IDS.user(3) } }); assert.equal(p.users.row.username, "pm.bravo");
  let t = T(); t.user_profiles.find((u) => u.id === IDS.user(4)).is_active = false; assert.equal(plan(t).users.signIn, 6, "a switched-off account cannot sign in");
  t = T(); t.user_profiles[1].full_name = ""; assert.equal(plan(t).users.row.username, "pm.bravo", "a row without a full name is not named");
  t = T(); t.project_assignments = t.project_assignments.filter((x) => ![IDS.user(2), IDS.user(3)].includes(x.user_id));
  assert.equal(plan(t).users.row, null);
  const pt = T(); pt.user_profiles[4].email = "someone@example.org"; pt.user_profiles[4].username = "pm.echo"; pt.user_profiles[4].full_name = "Echo";
  assert.deepEqual(detectTestAccounts(pt.user_profiles, pt.project_assignments), [IDS.user(5)], "test domain on an unmasked email");
  assert.deepEqual(detectTestAccounts(T().user_profiles, T().project_assignments), [IDS.user(5)], "test in the username");
  assert.deepEqual(testAccountCandidatesOf(T().user_profiles, T().project_assignments).map((u) => u.id),
    [IDS.user(2), IDS.user(3), IDS.user(4), IDS.user(5), IDS.user(6), IDS.user(7)], "every active account except the PMO's");
  p = selectPlan(T(), { ...syntheticCtx(), testAccounts: null }); assert.deepEqual(p.users.testIds, [IDS.user(5)], "no list: detected");
});

ok("updates", () => {
  let t = T(); t.comments[1].author_role = "guest"; let u = plan(t).updates; assert.equal(u.variant, "newest"); assert.equal(u.projectId, IDS.project(6), "not a manager's: the newest calm conversation is open, and only its row is lit");
  t = T(); t.comments = []; assert.equal(plan(t).updates.variant, "none");
  t = T(); t.comments.push({ id: "c9", project_id: IDS.project(13), author_role: "project_manager", created_at: "2031-03-09T11:00:00Z", body: "All shelves are delivered and installed." });
  u = plan(t).updates; assert.equal(u.projectId, IDS.project(13), "newest PM thread first");
  // The manager's own words come first: a status update before a comment, and never an auto-made or masked text.
  const say = (id, project, at, more) => ({ id, project_id: IDS.project(project), user_id: IDS.user(2), author_role: "project_manager", created_at: at, body: "The shelving is in place and the lighting is tested.", ...more });
  t = T(); t.comments = [say("u1", 13, "2031-03-08T09:00:00Z", { kind: "update" }), say("u2", 6, "2031-03-09T09:00:00Z", {})];
  assert.equal(plan(t).updates.projectId, IDS.project(13), "an update before a newer comment");
  t.comments[0].body = "Call me on (phone hidden) about the shelving please."; assert.equal(plan(t).updates.projectId, IDS.project(6), "not one with a hidden contact");
  // Only good news is opened: a newer message about something open is passed over, and with nothing else the page simply shows its list.
  for (const [body, more] of [["The shelves are delivered, the installation is still pending."], ["Work is finished but the bill is not approved yet."], ["Please find the plan of the next two weeks."],
    ["The shelving is in place and the lighting is tested.", { kind: "update", data: { overall: "delayed" } }]]) {
    t = T(); t.comments.push(say("c9", 13, "2031-03-09T11:00:00Z", { body, ...more })); assert.equal(plan(t).updates.projectId, IDS.project(6), `passed over: ${body}`);
    t = T(); t.comments = [say("c9", 13, "2031-03-09T11:00:00Z", { body, ...more })]; assert.equal(plan(t).updates.variant, "newest");
    assert.equal(plan(t).updates.projectId, /next two weeks/.test(body) ? IDS.project(13) : null, `nothing open is opened: ${body}`);
  }
  t = T(); t.comments.push(say("c9", 13, "2031-03-09T11:00:00Z", {}));
  let p = plan(t, { overrides: { updatesProjectId: IDS.project(6) } }); assert.equal(p.updates.projectId, IDS.project(6));
  p = plan(t, { overrides: { updatesProjectId: IDS.project(10) } }); assert.deepEqual(p.flags.overrideRejected, ["updatesProjectId"]);
});

ok("report: stale when a lit tile would print another figure than today's dashboard", () => {
  const t = T();
  const pd = t.portfolio_dashboard[0];
  pd.approved_total = 41.25e6;
  const r = t.board_reports.find((x) => x.id === IDS.report(2));
  const headline = { df_total: pd.total_capex, capex_count: pd.total_projects, approved_bac: pd.approved_total, released_total: pd.budget_consumed };
  r.figures = { ...r.figures, headline };
  assert.equal(plan(t).report.stale, false, "same figures: the tiles are lit");
  r.figures = { ...r.figures, headline: { ...headline, approved_bac: headline.approved_bac + 20000 } };
  assert.equal(plan(t).report.stale, false, "a difference that prints the same is not stale");
  r.figures = { ...r.figures, headline: { ...headline, released_total: headline.released_total - 7.9e6 } };
  const p = plan(t).report;
  assert.equal(p.stale, true);
  assert.deepEqual(p.staleTiles.map((x) => x.tile), ["Released"]);
  assert.ok(p.staleTiles[0].report !== p.staleTiles[0].live);
});

ok("past", () => {
  let t = T(); t.past_project_updates.push({ id: "pm9", past_project_id: IDS.past(1), author_id: IDS.user(1), created_at: "2031-03-08T10:00:00Z" });
  assert.equal(plan(t).past.variant, "nothread", "the newest message is not the manager's");
  assert.equal(plan(T(), { now: Date.parse("2031-04-10T05:00:00Z") }).past.variant, "nothread", "older than 30 days");
  t = T(); t.past_project_summary[0].released_amount = 4e6; assert.equal(plan(t).past.variant, "nothread", "fully released only");
  t = T(); t.past_project_summary.push({ ...t.past_project_summary[0], id: "p9", code: "PX-09", name: "Studio Establishment works" });
  assert.equal(plan(t).past.searchText, "PX-01", "every word is found twice: the code is typed");
  // The row that is lit without a thread: one its manager reports as nearly done, else one under way; never one without progress, waiting for an answer or with a note.
  {
    const base = { campus: "East Campus", fiscal_year: "FY 29-30", status: "open", approved_amount: 4e6, released_amount: 4e6, pm_user_id: IDS.user(2), reason_open: "In Progress" };
    const show = (...more) => { const u = T(); u.past_project_updates = []; u.past_project_summary = [u.past_project_summary[1], ...more.map((m, i) => ({ ...base, id: `s${i}`, code: `S-${i}`, name: `Works ${i}`, ...m }))]; return plan(u).past.show; };
    assert.equal(show(), null, "only one without progress: no row is lit");
    assert.equal(show({ status_pct: 70, days_since_followup: 5 }, { status_pct: 95, days_since_followup: 9 }, {}), "s1", "the furthest along");
    assert.equal(show({ status_pct: 100, days_since_followup: 60 }, { status_pct: 80, days_since_followup: 9 }), "s1", "one followed up within 30 days first");
    assert.equal(show({ status_pct: 10, days_since_followup: 2 }, { released_amount: 2e6 }, { released_amount: 4e6 }), "s2", "a report of 10 % is not shown; then the one with the most released");
    assert.equal(show({ status_pct: 95, status_pending_since: "2031-03-01T00:00:00Z" }, { status_pct: 60 }), "s1", "one that owes no answer first");
    assert.equal(show({ status_pct: 95, status_pending_since: "2031-03-01T00:00:00Z" }), "s0", "but every one may have been asked at once");
    assert.equal(show({ status_pct: 95, budget_release_date: "2029-06-01" }, { status_pct: 60, budget_release_date: "2030-12-01" }), "s1", "one released within the year first");
    assert.equal(show({ status_pct: 95, pm_user_id: null }, { status_pct: 95, reason_open: "In Progress | delivery awaited" }, { status_pct: 95, status: "closed" }), null);
  }
  let q = plan(T(), { overrides: { pastId: IDS.past(2) } }); assert.deepEqual(q.flags.overrideRejected, ["pastId"]);
  // The search: the shortest name word or all-caps token that finds the row alone.
  t = T(); t.past_project_summary[0].name = "Establishment of the QSX Studio"; assert.equal(plan(t).past.searchText, "QSX", "a short all-caps token first");
  // Only a thread whose newest message is the manager's own short note, with no contact detail anywhere (M1).
  const newest = (tt) => tt.past_project_updates.find((m) => m.id === IDS.pastMsg(4));
  for (const open of ["The order is placed, the delivery is still awaited.", "Two of the five rooms are done, the rest is on hold."]) { t = T(); newest(t).body = open; assert.equal(plan(t).past.variant, "nothread", `about something open: ${open}`); }
  t = T(); t.past_project_summary[0].reason_open = "In Progress | delivery is awaited"; assert.equal(plan(t).past.variant, "nothread", "nor one whose own row says what is open");
  t = T(); t.past_project_summary[0].status_pending_since = "2031-02-01T10:00:00Z"; assert.equal(plan(t).past.variant, "nothread", "nor one that still waits for an answer");
  t = T(); Object.assign(newest(t), { kind: "status", justification: "The survey is completed and the machine is in place.", pct_complete: 10 }); assert.equal(plan(t).past.variant, "nothread", "ten percent is not shown");
  newest(t).pct_complete = 90; assert.equal(plan(t).past.variant, "thread");
  t = T(); newest(t).body = "Done. " + "x".repeat(395); assert.equal(plan(t).past.variant, "nothread", "a newest message over 400 characters");
  t = T(); newest(t).body = "Done. " + "x".repeat(394); assert.equal(plan(t).past.variant, "thread", "400 characters is still a note");
  for (const letter of ["Dear Sir, the items are missing.", "Done. Regards", "From: someone\nSubject: delivery"]) {
    t = T(); newest(t).body = letter; assert.equal(plan(t).past.variant, "nothread", `a forwarded email or letter: ${letter.slice(0, 12)}`);
  }
  t = T(); t.past_project_updates[0].body = "Call me on (phone hidden)."; assert.equal(plan(t).past.variant, "nothread", "a masked phone in an older message");
  t = T(); newest(t).body = "Write to (email hidden)."; assert.equal(plan(t).past.variant, "nothread", "a masked email");
  t = T(); newest(t).body = null; assert.equal(plan(t).past.variant, "nothread", "a newest message without its text (the simulation tab's other threads)");
  t = T(); newest(t).body = "   "; assert.equal(plan(t).past.variant, "nothread", "an empty newest message");
  // Both tabs choose the same thread: with only the chosen thread's text kept, the plan is unchanged.
  t = T(); t.past_project_summary.push({ ...t.past_project_summary[0], id: "p8", code: "PX-08", name: "Glazing of Vault" });
  for (let i = 0; i < 5; i++) t.past_project_updates.push({ id: `p8m${i}`, past_project_id: "p8", author_id: IDS.user(2), created_at: `2031-03-0${i + 1}T11:00:00Z`, body: i === 4 ? "Dear Sir, please see the forwarded email." : "Note." });
  const full = plan(t);
  assert.equal(full.past.id, IDS.past(1), "the longer thread is passed over for its letter");
  const trimmed = structuredClone(t);
  for (const m of trimmed.past_project_updates) if (m.past_project_id !== full.past.id) m.body = null;
  assert.deepEqual(plan(trimmed).past, full.past, "the simulation tab's trimmed bodies give the same choice");
});

ok("gallery", () => {
  let t = T(); t.project_attachments = t.project_attachments.filter((a) => a.kind !== "site_visit");
  assert.equal(plan(t).gallery.variant, "empty");
  assert.equal(plan(t, { leftOut: 3 }).gallery.variant, "leftout");
  assert.equal(plan(t, { failed: 1 }).gallery.variant, "leftout");
  t = T(); t.project_attachments.push({ id: "g1", project_id: IDS.project(7), kind: "site_visit", file_name: "panel.jpg", mime_type: "image/jpeg", uploaded_at: "2031-03-09T09:00:00Z" });
  let g = plan(t).gallery; assert.equal(g.variant, "subject"); assert.equal(g.near, true, "a photo in the first rows: no campus is chosen"); assert.equal(g.filteredCount, 4); assert.equal(t.project_attachments.find((a) => a.id === g.firstPhotoId).project_id, g.projectId, "the subject's own photo");
  // Another choice may lie further down the wall: then its campus is chosen first, and said.
  t = T(); for (let i = 0; i < 9; i++) t.project_attachments.push({ id: `n${i}`, project_id: IDS.project(7), kind: "site_visit", file_name: `new-${i}.jpg`, mime_type: "image/jpeg", uploaded_at: `2031-05-0${i + 1}T09:00:00Z` });
  g = plan(t, { overrides: { galleryProjectId: IDS.project(1) } }).gallery; assert.equal(g.near, false); assert.equal(plan(t).gallery.projectId, IDS.project(7));
  t = T(); t.project_attachments = t.project_attachments.filter((a) => a.kind !== "site_visit" || a.project_id === IDS.project(15));
  g = plan(t).gallery; assert.equal(g.variant, "all"); assert.equal(g.projectId, null); assert.equal(g.firstPhotoId, IDS.att(15));
  t = T(); t.project_attachments.push({ id: "g2", project_id: IDS.project(1), kind: "site_visit", file_name: "hall-2.jpg", mime_type: "image/jpeg", uploaded_at: "2031-03-01T07:00:00Z" });
  g = plan(t).gallery; assert.equal(g.projectId, IDS.project(6), "a tie on items goes to fewer screenshots");
  g = plan(T(), { overrides: { galleryProjectId: IDS.project(1) } }).gallery; assert.equal(g.projectId, IDS.project(1)); assert.equal(g.alias, "XQZ renovation");
  assert.deepEqual(plan(T(), { overrides: { galleryProjectId: IDS.project(15) } }).flags.overrideRejected, ["galleryProjectId"], "investment media are never the subject");
});

ok("report", () => {
  let t = T(); t.board_reports[1].status = "published"; t.board_reports[1].published_at = "2031-03-06T00:00:00Z";
  let r = plan(t).report; assert.equal(r.variant, "published"); assert.equal(r.kind, "published");
  t = T(); t.board_reports = [t.board_reports[0]]; r = plan(t).report; assert.equal(r.variant, "baselines"); assert.equal(r.id, null);
  t = T(); t.board_reports = []; assert.equal(plan(t).report.variant, "none");
  t = T(); t.board_reports.push({ ...t.board_reports[1], id: "r3", period: "2031-01-01", status: "published", published_at: "2031-02-02T00:00:00Z" });
  assert.equal(plan(t).report.id, "r3", "a published report wins over a newer draft");
  t = T(); t.board_reports[1].status = "discarded"; assert.equal(plan(t).report.variant, "baselines");
  assert.deepEqual(plan(T(), { overrides: { reportId: IDS.report(1) } }).flags.overrideRejected, ["reportId"], "baselines are never presented");
});

ok("typed card texts", () => {
  const t = T(); t.settings[1].value.remaining_capex.value = "9.0M";
  assert.deepEqual(plan(t).flags.typedTexts.map((x) => x.key), ["approved_projects"]);
});

ok("candidatesOf", () => {
  const c = candidatesOf(T(), syntheticCtx());
  assert.deepEqual(c.story.map((x) => x.id), [IDS.project(1), IDS.project(13), IDS.project(5)]);
  assert.deepEqual(c.updates.map((x) => x.id), [IDS.project(6)]);
  assert.deepEqual(c.past.map((x) => x.id), [IDS.past(1)]);
  assert.deepEqual(c.report.map((x) => x.id), [IDS.report(2)]);
  assert.deepEqual(c.riskRow.map((x) => x.id), [IDS.risk(1), IDS.risk(2), IDS.risk(3)]);
  assert.deepEqual(c.usersRow.map((x) => x.id), [IDS.user(2), IDS.user(3)]);
  assert.deepEqual(c.gallery.map((x) => x.id), [IDS.project(6), IDS.project(1)]);
  for (const list of Object.values(c)) for (const x of list) assert.ok(typeof x.label === "string" && x.label.length);
});

console.log(`select.test: part 1 ok (${n} groups, invented data)`);

// ── Part 2: the private fixture ──────────────────────────────────────────────
const dir = process.env.SIM_FIXTURE;
if (!dir) { console.log("select.test: part 2 SKIP (SIM_FIXTURE unset)"); process.exit(0); }
const FX = JSON.parse(fs.readFileSync(path.join(dir, "fixture-tables.json"), "utf8"));
const EX = JSON.parse(fs.readFileSync(path.join(dir, "fixture-expect.json"), "utf8"));
const fctx = (over = {}) => ({ now: FX.meta.takenAt, me: FX.meta.me, testAccounts: FX.meta.testAccountsDetected, overrides: {}, leftOut: 0, failed: 0, ...over });
const P = selectPlan(FX.tables, fctx());
// Facts the plan no longer holds (their lines were rewritten on 27 and 30 Dec 2026) may still stand in an older expect file.
const GONE = new Set(["progN", "progClause", "invFull", "relPctText", "relPct", "wbsWide", "testClause", "kicker", "criticalOpen", "rowsShown", "delayed", "delayedNoPct", "withPct", "noProgress", "attentionNone"]);
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => !GONE.has(k)).map((k) => [k, o[k]]));
const same = (got, exp, what) => assert.deepEqual(got, exp, `${what} differs from fixture-expect.json`);
same(P.asOf.takenAt, EX.takenAt, "takenAt"); same(P.asOf.pktDate, EX.pktDay, "pktDay");
same(pick(P.dashboard, Object.keys(EX.dashboard).filter((k) => k !== "screen")), pick(EX.dashboard, Object.keys(EX.dashboard).filter((k) => k !== "screen")), "dashboard");
same(fmtM(P.dashboard.capexTotal), EX.dashboard.screen.capexM, "dashboard screen capexM");
same(`${P.dashboard.capexCount} projects`, EX.dashboard.screen.capexN, "dashboard screen capexN");
same(P.investments, pick(EX.investments, Object.keys(EX.investments)), "investments");
same(pick(P.payments, ["released", "paidProjects"]), pick(EX.payments, ["released", "paidProjects"]), "payments");
same(fmtM(P.payments.released), EX.payments.screen.releasedM, "payments screen");
same(pick(P.cashflow, ["hasRows", "peakMonth", "peakLabel", "monthName", "peaked"]), pick(EX.cashflow, ["hasRows", "peakMonth", "peakLabel", "monthName", "peaked"]), "cashflow");
same(fmtM(P.cashflow.peakTotal), EX.cashflow.screen.peakM, "cashflow screen");
same(pick(P.story, Object.keys(EX.story)), EX.story, "story");
same(P.timeline.campus, EX.timeline.campus, "timeline");
same(pick(P.performance, ["storyShown", "storyOnTime"]), pick(EX.performance, ["storyShown", "storyOnTime"]), "performance");
same(pick(P.risks, ["total", "open", "critical"]), pick(EX.risks, ["total", "open", "critical"]), "risks");
same(pick(P.compare, ["campusCount", "defaults", "trio", "tickOps", "columns", "leaders"]), pick(EX.compare, ["campusCount", "defaults", "trio", "tickOps", "columns", "leaders"]), "compare");
same(pick(P.assign, Object.keys(EX.assign)), EX.assign, "assign");
same({ testIds: P.users.testIds, rowUsername: P.users.row?.username, rowAssigned: P.users.row?.assigned }, pick(EX.users, ["testIds", "rowUsername", "rowAssigned"]), "users");
same(pick(P.updates, Object.keys(EX.updates)), EX.updates, "updates");
same(pick(P.past, Object.keys(EX.past)), pick(EX.past, Object.keys(EX.past)), "past");
same({ ...pick(P.gallery, ["total", "campus", "onlyProject", "filteredCount", "variant"]), projectCode: P.gallery.code }, EX.gallery, "gallery");
same(pick(P.report, Object.keys(EX.report)), pick(EX.report, Object.keys(EX.report)), "report");
assert.deepEqual(P.flags.overrideRejected, []);
assert.deepEqual(JSON.parse(JSON.stringify(P)), P, "fixture plan is JSON");

// Same plan once the plan tables are read (snapshot.js reads them after the first plan).
const withPlanTables = structuredClone(FX.tables);
for (const r of withPlanTables.project_task_rollup) withPlanTables.project_tasks.push({ id: "t-" + r.project_id, project_id: r.project_id });
assert.equal(canon(selectPlan(withPlanTables, fctx())), canon(P), "plan tables do not change the plan");
// Every launcher choice is accepted and keeps the rest of the rules working.
const C = candidatesOf(FX.tables, fctx());
for (const [list, key, read] of [["story", "storyId", (p) => p.story?.id], ["updates", "updatesProjectId", (p) => p.updates.projectId],
  ["past", "pastId", (p) => p.past.id], ["report", "reportId", (p) => p.report.id], ["riskRow", "riskRowId", (p) => p.risks.rowId],
  ["usersRow", "usersUserId", (p) => p.users.row?.userId], ["gallery", "galleryProjectId", (p) => p.gallery.projectId]]) {
  assert.ok(C[list].length >= 1, `fixture has ${list} candidates`);
  for (const c of C[list]) {
    const q = selectPlan(FX.tables, fctx({ overrides: { [key]: c.id } }));
    assert.equal(read(q), c.id, `${key} override accepted`); assert.deepEqual(q.flags.overrideRejected, []);
  }
}
// Masked contacts: detection needs the unmasked emails (snapshot.js runs it before masking), but the
// username/full-name rule still holds on masked rows.
assert.ok(detectTestAccounts(FX.tables.user_profiles, FX.tables.project_assignments).every((x) => FX.meta.testAccountsDetected.includes(x)));
console.log("select.test: part 2 ok (fixture plan equals fixture-expect.json; every launcher choice accepted)");
