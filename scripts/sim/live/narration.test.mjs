// PMO Simulation (live data): the generated narration (lines.js, build.js, timing.js). PUBLIC, no data.
//
//   node scripts/sim/live/narration.test.mjs                        (invented data only)
//   SIM_FIXTURE=<private dir> node scripts/sim/live/narration.test.mjs   (+ the approved lines of today)
//
// Part 1 builds the narration from the invented snapshot (synthetic.mjs) and reaches every variant by
// changing the plan. Part 2 (skipped without SIM_FIXTURE) checks, on the private fixture, that the
// generator reproduces the approved storyboard lines with today's values word for word (golden file
// b3a-narration-expect.json in the fixture directory), the 290 spoken words and the 140.5 s total.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { selectPlan, candidatesOf } from "../../../src/sim/live/select.js";
import { buildNarration, useCandidate, SLOTS } from "../../../src/sim/live/build.js";
import { LINES, CHAPTERS, TITLES } from "../../../src/sim/live/lines.js";
import { countWords } from "../../../src/sim/live/say.js";
import * as TM from "../../../src/sim/live/timing.js";
import { projectGoverned } from "../../../src/sim/live/preflight.js";
import { syntheticTables, syntheticCtx, IDS } from "./synthetic.mjs";

const IDS_ORDER = ["o1", "o2", "s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10", "s11", "s12a", "s12b", "s13", "s14",
  "s15", "s16", "s17", "s18", "s19", "c1"];
const near = (a, b, what, eps = 0.0011) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} vs ${b}`);

// ── Part 1: invented data ────────────────────────────────────────────────────
const tables = syntheticTables();
const basePlan = selectPlan(tables, syntheticCtx());
const build = (mut = () => {}, extra = {}) => {
  const plan = structuredClone(basePlan);
  mut(plan);
  return buildNarration({ tables, plan, overrides: extra.overrides || {} }, extra.opts);
};
const lineOf = (N, id) => N.lines.find((l) => l.id === id);
const cap = (mut, id) => lineOf(build(mut), id).caption;

const N0 = build();
// The first Simulation's own lines (scenes 0-20); the packs' scenes have their own checks.
const own = (N) => N.lines.filter((l) => l.scene <= 20);
const sceneOf = (N, n) => N.scenes.find((s) => s.n === n);
const PLAYED = [...CHAPTERS.flatMap((c) => c.scenes), 20];
assert.deepEqual(own(N0).map((l) => l.id).sort(), [...IDS_ORDER].sort(), "all 23 first lines are there");
assert.deepEqual(N0.lines.map((l) => l.scene), PLAYED.flatMap((n) => N0.lines.filter((l) => l.scene === n).map(() => n)), "lines in playing order");
assert.deepEqual(N0.scenes.map((s) => s.n), PLAYED.filter((n) => N0.lines.some((l) => l.scene === n)), "scenes in playing order");
assert.deepEqual(N0.chapters.map((c) => [c.n, c.title, c.scenes]), CHAPTERS.map((c) => [c.n, c.title, c.scenes]));
assert.equal(sceneOf(N0, 20).closing, true);
assert.equal(lineOf(N0, "c1").chapter, 6);

// Structure of every line and candidate.
for (const l of own(N0)) {
  assert.equal(l.use, 0); assert.equal(l.skip, l.id === "s08", l.id);   // the invented story has no tasks
  assert.ok(l.candidates.length >= 1);
  for (const c of l.candidates) {
    assert.ok(c.caption && c.speech && c.name);
    assert.equal(c.words, countWords(c.speech), `${l.id}/${c.name} words`);
    assert.equal(c.short.words, countWords(c.short.speech), `${l.id}/${c.name} short words`);
    assert.ok(!/[{}]/.test(c.caption + c.speech + c.short.caption), `${l.id} has no unfilled slot`);
    assert.ok(!/\d/.test(c.speech), `${l.id}/${c.name} speech has no digits: ${c.speech}`);
    for (const f of c.figures) assert.ok(f.slot && f.where && typeof f.screen === "string" && f.screen.length, `${l.id} figure`);
  }
  assert.equal(new Set(l.candidates.map((c) => c.caption)).size, l.candidates.length, `${l.id} candidates are distinct`);
  const def = LINES.find((x) => x.id === l.id);
  if (def.critical) assert.ok(!l.candidates.some((c) => c.name === "bare"), `${l.id} is critical: no bare line`);
  else if (def.bare != null) assert.equal(l.candidates[l.candidates.length - 1].figures.length, 0, `${l.id} ends with a figure-free line`);
}
assert.equal(N0.totals.words, N0.lines.reduce((s, l) => s + (l.skip ? 0 : l.words), 0));
// The gold line over the sentence: every scene has its page's name, and no sentence begins with it.
for (const sc of N0.scenes) if (sc.n) assert.ok(TITLES[sc.n], `scene ${sc.n} has a name`);
for (const l of N0.lines) for (const c of l.candidates) assert.ok(l.scene === 0 || !c.caption.startsWith(TITLES[l.scene] + ":"), `${l.id} does not repeat the page's name`);
assert.deepEqual(N0.compacted, []); assert.deepEqual(N0.notes.filter((n) => !/ is left out: /.test(n)), []);   // packs without rows here say so

// The base texts (invented values).
const BASE = {
  s01: ["This year: 14 capital projects, 162.0 million rupees, 1 PCD received.",
    "This year: fourteen capital projects, one hundred sixty-two million rupees, one P C D received.", "14 capital projects, 162.0 million, 1 PCD received."],
  s02: ["Investments sit apart: 1 project, never mixed into these totals.",
    "Investments sit apart: one project, never mixed into these totals.", "Investments sit apart."],
  s03: ["4 projects still owe their PDD; 2 wait with the Executive Director.",
    "four projects still owe their P D D; two wait with the Executive Director.", "4 projects still owe their PDD."],
  s04: ["Follow the budget: 101.0 million approved, 68.0 released, payments entered for one project so far.",
    "Follow the budget: one hundred one million approved, sixty-eight released, payments entered for one project so far.", "The budget: 68.0 million released, payments entered for one project so far."],
  s05: ["Month by month, the plan peaks in April, at 15.0 million.",
    "Month by month, the plan peaks in April, at fifteen million.", "The budget is planned month by month."],
  s06: ["Let's follow one project from the list: the XQZ renovation.",
    "Let's follow one project from the list: the X Q Z renovation.", "Let's follow the XQZ renovation."],
  s07: ["Its papers are filed here. Approved, fully released, 60 percent done.",
    "Its papers are filed here. Approved, fully released, sixty percent done.", "Its papers are filed here."],
  s09: ["One calendar for every project. Red is overdue, or no PDD yet. This one is due 30 June.",
    "One calendar for every project. Red is overdue, or no P D D yet. This one is due thirtieth June.", "One calendar for every project. Red is overdue, or no PDD yet."],
  s10: ["Is our project on schedule? Yes. All projects marked delayed have reported no progress yet.",
    "Is our project on schedule? Yes. All projects marked delayed have reported no progress yet.", "Is our project on schedule? Yes."],
  s11: ["What could go wrong? 4 open risks, none of them critical.",
    "What could go wrong? four open risks, none of them critical.", "What could go wrong?"],
  s12b: ["South Campus leads on approved and released budget; East Campus has released the smallest share. Each site names its managers.",
    "South Campus leads on approved and released budget; East Campus has released the smallest share. Each site names its managers.", "One beside the other, each with its managers."],
  s13: ["Assigning managers at East Campus? A preview comes first: 2 to assign, 1 left alone.",
    "Assigning managers at East Campus? A preview comes first: two to assign, one left alone.", "Assigning managers? A preview comes first."],
  s14: ["7 people can sign in, each with a role. Alpha Person manages 4 projects.",
    "seven people can sign in, each with a role. Alpha Person manages four projects.", "Everyone who signs in has a role."],
  s16: ["Earlier years are followed too: 2 projects open, 1 without progress. Here, the manager replies.",
    "Earlier years are followed too: two projects open, one without progress. Here, the manager replies.", "Earlier years too: 2 projects open."],
  s17: ["See it on site: 6 photos and videos; here, the Sports Court.",
    "See it on site: six photos and videos; here, the Sports Court.", "See it on site, in photos and videos."],
  s19: ["This is the team behind it, and how to reach us.",
    "This is the team behind it, and how to reach us.", "The team behind it, and how to reach us."],
};
for (const [id, [c, s, sh]] of Object.entries(BASE)) {
  const l = lineOf(N0, id);
  assert.equal(l.caption, c, `${id} caption`); assert.equal(l.speech, s, `${id} speech`); assert.equal(l.short.caption, sh, `${id} short`);
}

// Every variant, reached by changing the plan.
const W = (tasks, dated = false, other = false) => ({ id: "w", other, name: "XYZ campus", tasks, dated });
const V = [
  ["c1", () => {}, "From proposal to handover, one shared record. Thank you."],
  ["c1", (p) => { p.report.variant = "published"; }, "From proposal to board report, one shared record. Thank you."],
  ["s01", (p) => { p.dashboard.closedN = 3; }, "This year: 14 capital projects, 162.0 million rupees, 3 PCDs received."],
  ["s01", (p) => { p.dashboard.closedN = 0; }, "This year: 14 capital projects, 162.0 million rupees."],
  ["s01", (p) => { p.dashboard.closedN = 3; p.dashboard.closedLive = false; }, "This year: 14 capital projects, 162.0 million rupees."],
  ["s01", () => {}, "This year: 14 capital projects, 162.0 million rupees, 1 PCD received."],
  ["s02", (p) => { p.investments.invN = 0; }, "Investments sit apart, never mixed into these totals. None is recorded yet."],
  ["s02", () => {}, "Investments sit apart: 1 project, never mixed into these totals."],
  ["s02", (p) => { p.investments.invN = 3; }, "Investments sit apart: 3 projects, never mixed into these totals."],
  ["s03", () => {}, "4 projects still owe their PDD; 2 wait with the Executive Director."],
  ["s03", (p) => { Object.assign(p.pdd, { reviewer: "in_df", reviewerN: 1 }); }, "4 projects still owe their PDD; 1 waits with Director Finance."],
  ["s03", (p) => { Object.assign(p.pdd, { reviewer: "in_mt", reviewerN: 3 }); }, "4 projects still owe their PDD; 3 wait with the Managing Trustee."],
  ["s03", (p) => { Object.assign(p.pdd, { reviewer: null, reviewerN: 0 }); }, "4 projects still owe their PDD; none waits with a reviewer."],
  ["s03", (p) => { p.pdd.notSubmitted = 0; }, "Every project has submitted its PDD; 2 wait with the Executive Director."],
  ["s03", (p) => { Object.assign(p.pdd, { notSubmitted: 0, reviewer: null, reviewerN: 0 }); }, "Every project has submitted its PDD, and none waits with a reviewer."],
  ["s04", (p) => { Object.assign(p.payments, { paidProjects: 0, variant: "none" }); }, "Follow the budget: 101.0 million approved, 68.0 released, no payment entered yet."],
  ["s04", (p) => { Object.assign(p.payments, { paidProjects: 2, variant: "few" }); }, "Follow the budget: 101.0 million approved, 68.0 released, payments entered for two projects so far."],
  ["s04", (p) => { Object.assign(p.payments, { paidProjects: 5, paidTotal: 3.2e6, variant: "paid" }); }, "Follow the budget: 101.0 million approved, 68.0 released, 3.2 paid."],
  ["s04", (p) => { Object.assign(p.payments, { released: 0, variant: "nothing" }); }, "Follow the budget: 101.0 million approved, none of it released yet."],
  ["s04", () => {}, "Follow the budget: 101.0 million approved, 68.0 released, payments entered for one project so far."],
  ["s04", (p) => { p.payments.approved = 0; }, "Follow the budget: 68.0 million released, payments entered for one project so far."],
  ["s05", () => {}, "Month by month, the plan peaks in April, at 15.0 million."],
  ["s05", (p) => { p.cashflow.peaked = true; }, "Month by month, the plan peaked in April, at 15.0 million."],
  ["s05", (p) => { p.cashflow.hasRows = false; }, "The budget is planned month by month; no plan is loaded yet."],
  ["s06", () => {}, "Let's follow one project from the list: the XQZ renovation."],
  ["s06", (p) => { p.story.kind = "closed"; }, "Let's follow a finished project from the list: the XQZ renovation."],
  ["s06", (p) => { p.story = null; }, "Every capital project is in one list, found by name or ID."],
  ["s07", () => {}, "Its papers are filed here. Approved, fully released, 60 percent done."],
  ["s07", (p) => { p.story.releasedState = "partly"; }, "Its papers are filed here. Approved, partly released, 60 percent done."],
  ["s07", (p) => { p.story.releasedState = "none"; p.story.pct = 12.5; }, "Its papers are filed here. Approved, not yet released, 12.5 percent done."],
  ["s07", (p) => { p.story.hasPddDoc = false; }, "Its papers are filed here. Approved, fully released, 60 percent done."],
  ["s07", (p) => { p.story.hasPddDoc = false; p.story.docCount = 1; p.story.stage = "closed"; }, "Its papers are filed here. Closed, fully released, 60 percent done."],
  ["s07", (p) => { p.story.docCount = 0; }, "Its papers have a place here; none is filed yet."],
  ["s08", () => {}, "The work is planned task by task."],
  ["s08", (p) => { p.wbs = W(4); }, "The work is planned task by task: 4 tasks so far."],
  ["s08", (p) => { p.wbs = W(1); }, "The work is planned task by task: 1 task so far."],
  ["s08", (p) => { p.wbs = W(26, true); }, "The work is planned in 26 tasks, each with dates."],
  ["s08", (p) => { p.wbs = W(26, true, true); }, "XYZ campus shows how work is planned: 26 tasks, each with dates."],
  ["s08", (p) => { p.wbs = W(3, false, true); }, "XYZ campus shows how work is planned: 3 tasks so far."],
  ["s09", (p) => { p.timeline.anyPdd = false; }, "One calendar for every project. Red is overdue. This one is due 30 June."],
  ["s09", (p) => { p.timeline.anyLate = false; }, "One calendar for every project. Red means no PDD yet. This one is due 30 June."],
  ["s09", (p) => { p.timeline.anyLate = false; p.timeline.anyPdd = false; }, "One calendar for every project. This one is due 30 June."],
  ["s09", (p) => { p.story.endPassed = true; }, "One calendar for every project. Red is overdue, or no PDD yet. This one was due 30 June."],
  ["s09", (p) => { p.story.endDate = "2032-01-15"; }, "One calendar for every project. Red is overdue, or no PDD yet. This one is due 15 January 2032."],
  ["s09", (p) => { p.story = null; }, "One calendar for every project. Red is overdue, or no PDD yet."],
  ["s09", (p) => { p.story = null; p.timeline.anyLate = false; p.timeline.anyPdd = false; }, "One calendar for every project."],
  ["s09", (p) => { p.story = null; p.timeline.anyPdd = false; }, "One calendar for every project. Red is overdue."],
  ["s09", (p) => { p.story = null; p.timeline.anyLate = false; }, "One calendar for every project. Red means no PDD yet."],
  ["s10", () => {}, "Is our project on schedule? Yes. All projects marked delayed have reported no progress yet."],
  ["s10", (p) => { p.performance.variant = "most"; }, "Is our project on schedule? Yes. Most projects marked delayed have reported no progress yet."],
  ["s10", (p) => { p.performance.variant = "count"; }, "Is our project on schedule? Yes. And 3 of 7 report their progress."],
  ["s10", (p) => { p.performance.variant = "none"; }, "Is our project on schedule? Yes. And 3 of 7 report their progress."],
  ["s10", (p) => { p.performance.storyShown = false; }, "Which projects are on schedule? All projects marked delayed have reported no progress yet."],
  ["s10", (p) => { p.performance.storyOnTime = false; p.performance.variant = "most"; }, "Which projects are on schedule? Most projects marked delayed have reported no progress yet."],
  ["s10", (p) => { p.story = null; p.performance.variant = "count"; }, "Which projects are on schedule? 3 of 7 report the progress that tells us."],
  ["s10", (p) => { p.story = null; p.performance.variant = "none"; }, "Which projects are on schedule? 3 of 7 report the progress that tells us."],
  ["s10", (p) => { p.performance.withPct = p.performance.rowsShown; p.performance.variant = "count"; }, "Is our project on schedule? Yes. And every one of these projects reports its progress."],
  ["s10", (p) => { p.performance.storyShown = false; p.performance.variant = "none"; p.performance.withPct = 0; }, "Which projects are on schedule, and within budget? One table tells us."],
  ["s11", () => {}, "What could go wrong? 4 open risks, none of them critical."],
  ["s11", (p) => { Object.assign(p.risks, { critical: 1, criticalOpen: 1 }); }, "What could go wrong? 4 open risks, 1 of them critical."],
  ["s11", (p) => { Object.assign(p.risks, { open: 0 }); }, "What could go wrong? Every recorded risk is closed or mitigated."],
  ["s11", (p) => { Object.assign(p.risks, { total: 0, open: 0 }); }, "What could go wrong? No risk is recorded yet."],
  ["s11", (p) => { Object.assign(p.risks, { open: 1, critical: 1, criticalOpen: 1 }); }, "What could go wrong? 1 open risk, and it is critical."],
  ["s11", (p) => { Object.assign(p.risks, { critical: 2, criticalOpen: 1 }); }, "What could go wrong? 4 open risks, 2 rated critical."],
  ["s12a", () => {}, "All 4 campuses, side by side. Let's take 3."],
  ["s12a", (p) => { p.compare.campusCount = p.compare.columns.length; }, "All 3 campuses, side by side. Let's look closer."],
  ["s12b", (p) => { p.compare.leaderVariant = "AR_S"; }, "South Campus leads on approved and released budget, North Campus on the share released; each site names its managers."],
  ["s12b", (p) => { p.compare.leaderVariant = "ARS"; }, "South Campus leads on every count, approved, released and share; each site names its managers."],
  ["s12b", (p) => { p.compare.leaderVariant = "A_R"; p.compare.leaders.R = "North Campus"; }, "South Campus leads on approved budget, North Campus on released; each site names its managers."],
  ["s12b", (p) => { p.compare.leaderVariant = "tie"; }, "Approved and released budget, one beside the other; each site names its managers."],
  ["s12b", () => {}, "South Campus leads on approved and released budget; East Campus has released the smallest share. Each site names its managers."],
  ["s13", () => {}, "Assigning managers at East Campus? A preview comes first: 2 to assign, 1 left alone."],
  ["s13", (p) => { p.assign.leftAlone = 0; }, "Assigning managers at East Campus? A preview comes first: 2 to assign."],
  ["s13", (p) => { Object.assign(p.assign, { variant: "none", toAssign: 0 }); }, "Assigning managers at East Campus? A preview comes first: nothing is left to assign."],
  ["s14", () => {}, "7 people can sign in, each with a role. Alpha Person manages 4 projects."],
  ["s14", (p) => { p.users.row.assigned = 1; }, "7 people can sign in, each with a role. Alpha Person manages 1 project."],
  ["s14", (p) => { p.users.row = null; }, "7 people can sign in, each with a role."],
  ["s15", () => {}, "Every project has its own conversation. Here, a manager reports how it stands."],
  ["s15", (p) => { p.updates.variant = "newest"; }, "Every project has its own conversation. The newest come first."],
  ["s15", (p) => { p.updates.variant = "none"; }, "Every project has its own conversation; none has begun yet."],
  ["s16", () => {}, "Earlier years are followed too: 2 projects open, 1 without progress. Here, the manager replies."],
  ["s16", (p) => { p.past.noProgress = 0; }, "Earlier years are followed too: 2 projects open. Here, the manager replies."],
  ["s16", (p) => { p.past.variant = "nothread"; }, "Earlier years are followed too: 2 projects open, 1 without progress."],
  ["s16", (p) => { p.past.variant = "nothread"; p.past.noProgress = 0; }, "Earlier years are followed too: 2 projects open."],
  ["s16", (p) => { p.past.open = 1; p.past.noProgress = 0; }, "Earlier years are followed too: 1 project open. Here, the manager replies."],
  ["s17", (p) => { p.gallery.variant = "campus"; }, "See it on site: 6 photos and videos; here, South Campus."],
  ["s17", (p) => { p.gallery.variant = "all"; }, "See it on site: 6 photos and videos."],
  ["s17", (p) => { Object.assign(p.gallery, { variant: "all", total: 5, photos: 5, videos: 0 }); }, "See it on site: 5 photos."],
  ["s17", (p) => { Object.assign(p.gallery, { variant: "all", total: 1, photos: 0, videos: 1 }); }, "See it on site: 1 video."],
  ["s17", (p) => { p.gallery.variant = "empty"; }, "Site visits have a gallery of their own; no photo is uploaded yet."],
  ["s17", (p) => { p.gallery.variant = "leftout"; }, "See it on site, in photos and videos."],
  ["s17", () => {}, "See it on site: 6 photos and videos; here, the Sports Court."],
  ["s18", () => {}, "Every month becomes a board report. February's is in draft, and flags what needs attention."],
  ["s18", (p) => { Object.assign(p.report, { variant: "published", kind: "published" }); }, "Every month becomes a board report. February's is published, and flags what needs attention."],
  ["s18", (p) => { p.report.variant = "nothing"; }, "Every month becomes a board report. February's is in draft, with nothing outstanding."],
  ["s18", (p) => { p.report.variant = "baselines"; }, "Every month becomes a board report. The starting figures are in; the first is yet to be drafted."],
  ["s18", (p) => { p.report.variant = "none"; }, "Every month becomes a board report. The first is yet to be drafted."],
  ["s18", (p) => { Object.assign(p.report, { variant: "published", kind: "published", attentionNone: true }); }, "Every month becomes a board report. February's is published, with nothing outstanding."],
];
const reached = new Map(LINES.map((L) => [L.id, new Set()]));
for (const [id, mut, want] of V) {
  const N = build(mut);
  const l = lineOf(N, id);
  assert.equal(l.caption, want, `${id} variant`);
  reached.get(id).add(l.variant);
  for (const x of N.lines) for (const c of x.candidates) assert.equal(c.words, countWords(c.speech));
}
for (const L of LINES.filter((x) => x.scene <= 20)) {
  const names = new Set(L.main.map((e) => e.name));
  for (const nm of names) {
    if (["o1", "o2", "s12a", "s19"].includes(L.id)) continue;   // one text only
    reached.get(L.id).add(N0.lines.find((x) => x.id === L.id).variant);
    assert.ok(reached.get(L.id).has(nm), `${L.id} variant "${nm}" is tested`);
  }
}

// Spoken forms of the variants that change words.
assert.equal(lineOf(build((p) => { p.story.endDate = "2032-01-15"; }), "s09").speech,
  "One calendar for every project. Red is overdue, or no P D D yet. This one is due fifteenth January twenty thirty-two.");
assert.equal(lineOf(build((p) => { p.asOf.pktDate = "2031-12-27"; p.story.endDate = "2032-01-31"; }), "s09").caption,
  "One calendar for every project. Red is overdue, or no PDD yet. This one is due 31 January.", "the coming January needs no year");
assert.equal(lineOf(build((p) => { Object.assign(p.payments, { paidProjects: 5, paidTotal: 80.42e6, variant: "paid" }); }), "s04").speech,
  "Follow the budget: one hundred one million approved, sixty-eight released, eighty point four paid.");

// Skipped scenes without a story; their time is not counted.
const Nn = build((p) => { p.story = null; });
assert.equal(lineOf(Nn, "s07").skip, true); assert.equal(lineOf(Nn, "s08").skip, true);
assert.equal(sceneOf(Nn, 7).skip, true);
assert.ok(Nn.notes.some((x) => /Scene 7 is left out/.test(x)));
near(Nn.totals.at135, TM.project(Nn.lines, Nn.scenes, 135).total, "skip total");
assert.ok(Nn.totals.at135 < N0.totals.at135 - 5);

// Scene 8 on another project comes after the followed one's scenes, in the scenes, the lines and the chapter; its own stays beside its papers.
for (const other of [false, true]) {
  const Nw = build((p) => { p.wbs = W(26, true, other); }), two = Nw.chapters.find((c) => c.n === 2).scenes, at = (n) => Nw.scenes.findIndex((s) => s.n === n);
  assert.deepEqual(two, other ? [23, 6, 24, 7, 25, 8] : [23, 6, 24, 7, 8, 25]); assert.equal(at(8), at(other ? 25 : 7) + 1);
  assert.deepEqual([...new Set(Nw.lines.map((l) => l.scene))], Nw.scenes.map((s) => s.n), "lines and scenes in one order"); assert.ok(sceneOf(Nw, 8).start >= sceneOf(Nw, other ? 25 : 7).start);
}

// The launcher's "how to say it" changes the voice only.
const Ns = build(() => {}, { overrides: { say: { [IDS.user(2)]: "Alfa Purrson" } } });
assert.equal(lineOf(Ns, "s14").caption, BASE.s14[0]);
assert.equal(lineOf(Ns, "s14").speech, "seven people can sign in, each with a role. Alfa Purrson manages four projects.");

// Figures: screen forms and selectors.
const f = (N, id) => Object.fromEntries(lineOf(N, id).figures.map((x) => [x.slot, x]));
assert.deepEqual(Object.values(f(N0, "s01")).map((x) => [x.screen, x.where]), [["14 projects", '[data-tour="hero-total"]'],
  ["162.0M", '[data-tour="hero-total"]'], ["1 of 14 projects", '[data-kpi="pcds_received"]']]);
// The closed clause: its fallback is the same line without it (a critical line must never lose its run
// to the PCDs card), and nothing is added (or checked) when none has closed or the card is typed.
{
  const c = lineOf(N0, "s01").candidates;
  assert.deepEqual(c.map((x) => x.name), ["main", "noClosed"]);
  assert.equal(c[1].caption, "This year: 14 capital projects, 162.0 million rupees.");
  assert.ok(!c[1].figures.some((x) => x.slot === "closedN"));
  assert.equal(c[0].words - c[1].words, 5, "the clause \"one P C D received\" adds five spoken words");
  for (const mut of [(p) => { p.dashboard.closedN = 0; }, (p) => { p.dashboard.closedLive = false; }]) {
    const l = lineOf(build(mut), "s01");
    assert.deepEqual(l.candidates.map((x) => x.name), ["main"]);
    assert.ok(!l.figures.some((x) => x.slot === "closedN"));
  }
  const l3 = lineOf(build((p) => { p.dashboard.closedN = 3; }), "s01");
  assert.equal(l3.speech, "This year: fourteen capital projects, one hundred sixty-two million rupees, three PCDs received.");
  assert.equal(l3.short.caption, "14 capital projects, 162.0 million, 3 PCDs received.", "the short line keeps the clause");
  assert.equal(l3.figures.find((x) => x.slot === "closedN").screen, "3 of 14 projects");
}
assert.equal(f(N0, "s03").revAre.screen, "2"); assert.equal(f(N0, "s03").revAre.where, '[data-kpi="in_ed"]');
assert.deepEqual(Object.values(f(N0, "s04")).map((x) => x.screen), ["101.0M", "68.0M", "0.5M"], "each amount with its own place on the screen");
assert.equal(f(N0, "s05").peakMonth.screen, "Apr 31");
assert.equal(f(N0, "s07").releasedState.screen, "20,000,000"); assert.equal(f(N0, "s07").pct.screen, "60.0%");
assert.equal(f(N0, "s09").endDay.screen, "30 Jun 2031");
assert.equal(f(N0, "s10")[Object.keys(f(N0, "s10"))[0]].where, `tr[data-project-id="${IDS.project(1)}"] td[data-col="pct"]`);
assert.deepEqual([f(N0, "s11").openN.screen, f(N0, "s11").critN.screen], ["4 open", "0 critical"]);
assert.equal(f(N0, "s14").signInN.screen, "7 people can sign in");
assert.equal(f(N0, "s12b").A.screen, "PKR 50.0M"); assert.equal(f(N0, "s12b").T.screen, "5% of DF Recommended");
assert.equal(f(N0, "s13").toAssign.screen, "2 projects will be assigned"); assert.equal(f(N0, "s13").leftAlone.screen, "1 left alone");
assert.equal(f(N0, "s14").pmN.where, 'tr[data-user="pm.alpha"] td[data-col="assigned"]');
assert.equal(f(N0, "s17").galleryAlias.where, `[data-tour="gallery-grid"] [data-attachment="${IDS.att(11)}"]`);
assert.equal(f(N0, "s18").Month.screen, "Draft");
assert.equal(f(build((p) => { p.compare.leaders.A = 'Camp "Q"'; p.compare.rows[0].campus = 'Camp "Q"'; }), "s12b").A.where,
  '[data-tour="compare-h2h-grid"] [data-campus="Camp \\"Q\\""] [data-metric="Approved"]', "selector values are escaped");
assert.equal(f(build((p) => { p.gallery.firstPhotoId = null; }), "s17").galleryAlias, undefined, "no photo: no tile check");
assert.ok(Object.keys(SLOTS).length > 40);

// Falling back: the rehearsal moves `use`; every field follows it.
const Nf = build();
const s04 = lineOf(Nf, "s04");
assert.deepEqual(s04.candidates.map((c) => c.name), ["all", "released", "bare"]);
useCandidate(s04, 2);
assert.equal(s04.caption, "Follow the budget, from approved to released to paid."); assert.equal(s04.variant, "bare"); assert.deepEqual(s04.figures, []);
assert.equal(s04.words, 9);
useCandidate(s04, 1);
assert.equal(s04.caption, "Follow the budget: 68.0 million released, payments entered for one project so far.");
assert.deepEqual(s04.figures.map((x) => x.slot), ["releasedM", "paidClause"], "a fallback keeps the figures it says");
near(TM.project(Nf.lines, Nf.scenes, 135).total, N0.totals.at135 - (TM.lineDuration(lineOf(N0, "s04"), 135) - TM.lineDuration(s04, 135)), "projection follows use");
assert.equal(lineOf(build((p) => { Object.assign(p.report, { variant: "published", kind: "published" }); }), "s18").candidates.at(-1).caption,
  "Every month becomes a board report.", "a bare line never carries a slot");
assert.equal(lineOf(build((p) => { p.story.endPassed = true; }), "s09").candidates.find((c) => c.name === "short").caption, "One calendar for every project. Red is overdue, or no PDD yet.");

// Timing model.
near(TM.lineSeconds(13, 135), 0.3 + 13 * 60 / 135, "line");
near(TM.sceneSeconds([{ words: 12, minHold: 5.7 }, { words: 18, minHold: 7.7 }], 135), 5.7 + 0.06 + 8.3, "two-line scene");
near(TM.sceneSeconds([{ words: 14, minHold: 6.5, extra: 0.4 }], 135), 0.3 + 14 * 60 / 135 + 0.4, "extra time");
near(TM.sceneSeconds([{ words: 10, minHold: 7.8, short: { words: 5 } }], 135, { short: true }), 7.8 * 0.7, "short keeps 70 % of the hold");
near(TM.sceneSeconds([{ words: 10, minHold: 1, skip: true }], 135), 0, "skipped");
near(TM.sceneSeconds([{ words: 10, minHold: 1 }], 135, { waits: 1.5 }), 0.3 + 10 * 60 / 135 + 1.5, "waits");
assert.equal(TM.fmtClock(139.9), "2:19"); assert.equal(TM.fmtClock(43.94), "0:43"); assert.equal(TM.fmtClock(0), "0:00");
assert.deepEqual([TM.LIMIT, TM.GOVERN_AT, TM.CUT_AT, TM.COMPACT_AT, TM.START_DELAY, TM.GAP], [240, 236, 239.5, 232, 0.3, 0.06]);
const pr = TM.project(N0.lines, N0.scenes, 135);
near(pr.total, N0.totals.at135, "total"); near(pr.chapters[1].start, pr.scenes.find((s) => CHAPTERS[1].scenes.includes(s.n)).start, "chapter 2 starts at its first scene");
for (const s of N0.scenes) near(s.start, pr.scenes.find((x) => x.n === s.n).start, `scene ${s.n} start`);
const N150 = build(() => {}, { opts: { wpm: 150 } });
near(N150.totals.atWpm, N150.totals.at150, "atWpm"); assert.ok(sceneOf(N150, 19).start < sceneOf(N0, 19).start);

// Compaction: over COMPACT_AT at 135 wpm, the lines switch to short in the fixed order until it fits.
const over = TM.COMPACT_AT - N0.totals.at135 + 2.5;   // 2.5 s more than fits
const ids = TM.compact(N0.lines, N0.scenes, { wpm: 135, waits: { 1: over } });
assert.deepEqual(ids, ["s05", "s09"]);
const shortened = N0.lines.map((l) => ({ ...l, candidates: l.candidates, use: l.use, compact: ids.includes(l.id) }));
assert.ok(TM.project(shortened, N0.scenes, 135, { waits: { 1: over } }).total <= TM.COMPACT_AT);
assert.deepEqual(TM.compact(N0.lines, N0.scenes, { wpm: 135, waits: { 1: over + 60 } }), ["s05", "s09", "s16", "s10"], "never more than the four");
assert.deepEqual(N0.lines.filter((l) => l.compact), [], "compact() does not change the lines");

// The governed projection ("with this voice" on the Begin screen): as the engine's governor plays it.
const g135 = projectGoverned(N0.lines, N0.scenes, 135);
near(g135.total, N0.totals.at135, "no governor at 135 wpm"); assert.deepEqual(g135.short, []);
const slow = Math.floor(135 * N0.totals.at135 / (TM.GOVERN_AT + 40));
const g100 = projectGoverned(N0.lines, N0.scenes, slow);
assert.ok(g100.short.length > 0 && g100.short[0] === 0, "a slow voice: the governor shortens from the first scene");
assert.ok(g100.total < TM.project(N0.lines, N0.scenes, slow).total, "the governed run is shorter than the plain one");
assert.ok(g100.total <= TM.CUT_AT && !g100.cut, `the governed run ends by the cut (${g100.total} s)`);
assert.equal(projectGoverned(N0.lines, N0.scenes, 25).total, TM.CUT_AT, "a very slow voice is cut");

// A copy the PMO shared with guests: the same plan, the data's date where the live texts say
// "current" or "today"; every other line is word for word the live one.
const shared = (N, NS, label) => {
  const o2 = lineOf(NS, "o2");
  assert.ok(!/current/i.test(o2.caption + o2.speech + o2.short.caption + o2.short.speech), `${label}: o2 says no "current"`);
  const s13 = lineOf(NS, "s13");
  for (const c of s13.candidates) assert.ok(!/today/i.test(c.caption + c.speech), `${label}: s13 says no "today"`);
  for (const l of NS.lines) {
    if (l.id === "o2" || l.id === "s13") continue;
    const b = lineOf(N, l.id);
    assert.deepEqual(l.candidates.map((c) => [c.caption, c.speech]), b.candidates.map((c) => [c.caption, c.speech]), `${label}: ${l.id} as live`);
  }
  for (const l of NS.lines) for (const c of l.candidates) assert.ok(!/\d/.test(c.speech) && !/[{}]/.test(c.caption), `${label}: ${l.id} filled, spoken in words`);
  return o2;
};
{
  const NS = build(() => {}, { opts: { shared: true } });
  const o2 = shared(N0, NS, "synthetic");
  assert.equal(o2.caption, "Data as of 10 Mar 2031: budget, projects, sites, people, reports. Budget first.");
  assert.equal(o2.speech, "Data as of tenth March: budget, projects, sites, people, reports. Budget first.");
  assert.equal(o2.short.caption, "Portal data as of 10 Mar 2031. Budget first.");
  assert.equal(o2.short.speech, "Portal data as of tenth March. Budget first.");
  const s13 = (mut) => lineOf(build(mut, { opts: { shared: true } }), "s13").caption;
  assert.equal(s13((p) => { Object.assign(p.assign, { variant: "none", toAssign: 0 }); }), "Assigning managers at East Campus? A preview comes first: nothing is left to assign.");
  assert.equal(s13(() => {}), "Assigning managers at East Campus? A preview comes first: 2 to assign, 1 left alone.", "the other s13 variants as live");
  // Words: o2 keeps the live line's 12 (the spoken date is always two), so the run is timed as live.
  const dateWords = countWords(SLOTS.dateText(basePlan).say);
  assert.equal(dateWords, 2);
  assert.equal(lineOf(NS, "o2").words, lineOf(N0, "o2").words, "o2: as many spoken words as live");
  assert.equal(NS.totals.words, N0.totals.words, `words ${NS.totals.words} vs ${N0.totals.words}`);
  assert.deepEqual(NS.compacted, N0.compacted, "the same lines in their short form as live");
  assert.ok(NS.totals.at135 <= TM.GOVERN_AT, `shared run ${NS.totals.at135} s at 135 wpm`);
  assert.equal(SLOTS.dateText(basePlan).cap, "10 Mar 2031");
}

console.log(`narration.test: part 1 ok (${V.length} variants, invented data; ${N0.totals.words} words, ${N0.totals.at135} s at 135 wpm)`);

// ── Part 2: the private fixture ──────────────────────────────────────────────
const dir = process.env.SIM_FIXTURE;
if (!dir) { console.log("narration.test: part 2 SKIP (SIM_FIXTURE unset)"); process.exit(0); }
const FX = JSON.parse(fs.readFileSync(path.join(dir, "fixture-tables.json"), "utf8"));
const EX = JSON.parse(fs.readFileSync(path.join(dir, "fixture-expect.json"), "utf8"));
const ctx = (over = {}) => ({ now: FX.meta.takenAt, me: FX.meta.me, testAccounts: FX.meta.testAccountsDetected, overrides: {}, leftOut: 0, failed: 0, ...over });
const plan = selectPlan(FX.tables, ctx());
const N = buildNarration({ tables: FX.tables, plan, overrides: {} });
// The approved wording of October went with the new script (27 Dec 2026): part 1 pins the texts, here only what real rows make of them.
for (const l of N.lines) for (const c of l.candidates) assert.ok(!/[{}]/.test(c.caption) && !/\d/.test(c.speech), `${l.id} is filled, and spoken in words`);
assert.ok(N.totals.at135 <= TM.GOVERN_AT, `${N.totals.at135} s at 135 wpm`);
assert.ok(N.compacted.every((id) => TM.COMPACT_ORDER.includes(id)));
assert.ok(N.lines.every((l) => l.use === 0));
// The figures carry today's screen forms (fixture-expect.json).
for (const x of lineOf(N, "s01").figures) if (EX.dashboard.screen[x.slot]) assert.equal(x.screen, EX.dashboard.screen[x.slot], x.slot);
assert.equal(lineOf(N, "s04").figures.find((x) => /^released/.test(x.slot)).screen, EX.payments.screen.releasedM);
assert.equal(lineOf(N, "s05").figures.find((x) => x.slot === "peakM").screen, EX.cashflow.screen.peakM);
assert.equal(lineOf(N, "s05").figures.find((x) => x.slot === "peakMonth").screen, EX.cashflow.peakLabel);
// Every launcher choice still gives a complete narration.
const C = candidatesOf(FX.tables, ctx());
let built = 0;
for (const [list, key] of [["story", "storyId"], ["updates", "updatesProjectId"], ["past", "pastId"], ["report", "reportId"],
  ["riskRow", "riskRowId"], ["usersRow", "usersUserId"], ["gallery", "galleryProjectId"]]) {
  for (const c of C[list]) {
    const p = selectPlan(FX.tables, ctx({ overrides: { [key]: c.id } }));
    const M = buildNarration({ tables: FX.tables, plan: p, overrides: {} });
    assert.equal(M.lines.length, N.lines.length);
    for (const l of M.lines) for (const k of l.candidates) assert.ok(!/[{}]/.test(k.caption) && !/\d/.test(k.speech), `${key}: ${l.id}`);
    built++;
  }
}
// The shared copy of today's data: o2 and s13 only, within the governor at 135 wpm. o2 keeps the live
// word count, so the shared run is never longer than live and no other line switches to its short form
// when it does not live.
const NS = buildNarration({ tables: FX.tables, plan, overrides: {} }, { shared: true });
shared(N, NS, "fixture");
assert.equal(countWords(SLOTS.dateText(plan).say), 2, "the spoken date is two words");
assert.equal(lineOf(NS, "o2").words, lineOf(N, "o2").words, "o2 words as live");
assert.ok(NS.totals.at135 <= N.totals.at135, `shared run ${NS.totals.at135} s, live ${N.totals.at135} s`);
assert.deepEqual(NS.compacted, N.compacted, "the same lines in their short form as live");
assert.ok(NS.totals.at135 <= TM.GOVERN_AT, `shared run ${NS.totals.at135} s at 135 wpm`);
assert.ok(NS.compacted.every((id) => TM.COMPACT_ORDER.includes(id)));
console.log(`narration.test: part 2 ok (${N.totals.words} words; ${N.totals.at135} s at 135 wpm, ${N.totals.at150} s at 150; ${built} launcher choices built; shared copy ${NS.totals.words} words, ${NS.totals.at135} s, short: ${NS.compacted.join(", ") || "none"})`);
