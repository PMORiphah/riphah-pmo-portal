// PMO Simulation (live data): the narration templates. PUBLIC, no data.
// Owner: B3a. Every figure is a {slot} that build.js fills from the plan at launch; nothing here holds a data value.
//
// Line   { id, scene, minHold, extra?, critical?, skipWhen?(plan), skipNote?, main:[Entry], short,
//          fallbacks:["short" | Entry], bare: "short" | caption | null }
// Entry  { name, when?(plan), caption, short?, figures?:["slot[.form]@selector"], checks?:[…], minHold? }
//   main: the first entry whose `when` holds (or has none) is the data-selected candidate.
//   short: the line used when time is tight (an entry's own short wins over the line's).
//   fallbacks: "short" = the entry's short as a full candidate, keeping the figures of the slots it says.
//   bare: the figure-free last resort ("short" = the short text, which then has no slot).
//   figures: spoken slots checked on screen; checks: silent checks (kept on the short candidate too).
//   Selectors may use {storyId} {reviewer} {cell} {rowId} {A} {R} {S} {T} {assignCampus} {username}
//   {reportId} {galleryCampus} {firstPhotoId}, filled from the plan by build.js.

import { PACKS, PACK_LINES } from "../packs/index.js";
import { PAST_LABEL } from "../../allProjects/flags.js";

// The running order. A scene's number is only its name: 0 to 20 are the first Simulation's, 21 to 33 came on 28 Dec 2026 (packs/).
export const CHAPTERS = Object.freeze([
  { n: 1, title: "Budget", scenes: [0, 1, 4, 5, 2, 3, 21, 22] },
  { n: 2, title: "Projects", scenes: [23, 6, 24, 7, 8, 25] },
  { n: 3, title: "Control", scenes: [9, 10, 11, 26, 27] },
  { n: 4, title: "Sites and people", scenes: [12, 13, 14, 28] },
  { n: 5, title: "Records", scenes: [15, 16, 29, 30, 17] },
  { n: 6, title: "The PMO", scenes: [18, 31, 32, 33, 19] },
]);   // scene 20 = closing (counted in chapter 6's time)

export const CLOSING_SCENE = 20;
/** The chapters of this run: when scene 8 shows another project than the one followed, it comes after that one's scenes. */
export const chaptersOf = (plan) => (plan?.wbs?.other ? CHAPTERS.map((c) => (c.scenes.includes(8) ? { ...c, scenes: [...c.scenes.filter((n) => n !== 8), 8] } : c)) : CHAPTERS);
/** Sorts scene numbers as they play. */
export function orderOf(plan) { const at = new Map([...chaptersOf(plan).flatMap((c) => c.scenes), CLOSING_SCENE].map((n, i) => [n, i])); return (a, b) => (at.get(a) ?? 99) - (at.get(b) ?? 99); }

/** The page each scene shows, as the gold line over the sentence names it ("3/6 · Control · Risk Register"). */
export const TITLES = Object.freeze({ portal: "Riphah PMO Portal", 0: "Opening", 1: "Capex Dashboard", 2: "Investments", 3: "PDD Status", 4: "From approved to paid",
  5: "Project Cashflows", 6: "Projects", 7: "Documents", 8: "Work breakdown", 9: "Timeline & Schedule", 10: "Performance", 11: "Risk Register", 12: "Campus Compare",
  13: "Assign PM", 14: "User Management", 15: "Updates", 16: PAST_LABEL, 17: "Gallery", 18: "Monthly Report", 19: "Team & About", 20: "Closing",
  ...Object.fromEntries(PACKS.map((p) => [p.scene, p.title])) });

const HERO = '[data-tour="hero-total"]';
const PCD = '[data-kpi="pcds_received"]';
const NOT_IN = 'pddNot@[data-kpi="pdd_not_submitted"]';
const PAID = 'paidClause@[data-kpi="payments_made"]', RELEASED = '@[data-kpi="budget_released"]';
const STATE = ['stageWord@[data-tour="detail-badges"] > :first-child', 'releasedState@[data-strip="released"]',
  'releasedState.approved@[data-tour="detail-approved"]', 'pct@[data-strip="progress"]'];
const PCT = 'tag.pct@tr[data-project-id="{storyId}"] td[data-col="pct"]';
const H2H = (c, metric) => `[data-tour="compare-h2h-grid"] [data-campus="{${c}}"] [data-metric="${metric}"]`;
const CALENDAR = "One calendar for every project.";
const RED = { both: " Red is overdue, or no PDD yet.", late: " Red is overdue.", pdd: " Red means no PDD yet.", neither: "" };
const redOf = (p) => (p.timeline.anyLate && p.timeline.anyPdd ? "both" : p.timeline.anyLate ? "late" : p.timeline.anyPdd ? "pdd" : "neither");
const NO_STORY = "Scene 7 is left out: no project qualifies as the story project.";
const FEW_CAMPUSES = "Scenes 12 and 13 are left out: fewer than two campuses to compare.";
const MANAGERS = "each site names its managers.";
const onSchedule = (p) => !!p.story && p.performance.storyShown && p.performance.storyOnTime;

// The page's name stands in the gold line, so a sentence never begins with it: one person talks, and no two neighbours are built alike.
const OWN = [
  // ── 0 Opening (critical) ─────────────────────────────────────────────────
  { id: "o1", scene: 0, minHold: 0, critical: true,
    main: [{ name: "main", caption: "The Riphah PMO Portal follows capital projects, from proposal to handover." }],
    short: "Riphah PMO Portal: capital projects, one place.", fallbacks: [], bare: null },
  { id: "o2", scene: 0, minHold: 0, critical: true,
    main: [{ name: "main", caption: "We'll see current portal data: budget, projects, sites, people, reports. Budget first." }],
    short: "Current portal data. Budget first.", fallbacks: [], bare: null },

  // ── 1 Capex dashboard (critical) ─────────────────────────────────────────
  // {closedN}: ", 3 PCDs received" (PCDs Received card, PMO 22 Oct 2026); "" when none has closed or the card shows a typed
  // figure. The fallback is the same line without it, so a closed count not on screen never stops the run.
  { id: "s01", scene: 1, minHold: 7, critical: true,
    main: [{ name: "main", caption: "This year: {capexN}, {capexM} rupees{closedN}.",
      figures: [`capexN@${HERO}`, `capexM@${HERO}`, `closedN@${PCD}`] }],
    short: "{capexN}, {capexM}{closedN}.",
    fallbacks: [{ name: "noClosed", caption: "This year: {capexN}, {capexM} rupees.", short: "{capexN}, {capexM}.", figures: [`capexN@${HERO}`, `capexM@${HERO}`] }],
    bare: null },

  // ── 2 Investments ────────────────────────────────────────────────────────
  { id: "s02", scene: 2, minHold: 3.72,
    main: [
      { name: "none", when: (p) => p.investments.invN === 0, caption: "Investments sit apart, never mixed into these totals. None is recorded yet." },
      { name: "apart", caption: "Investments sit apart: {invCount}, never mixed into these totals.", figures: ['invCount@[data-inv="Investment Projects"]'] },
    ],
    short: "Investments sit apart.", fallbacks: [], bare: "Investments sit apart, never mixed into these totals." },

  // ── 3 PDD Status ─────────────────────────────────────────────────────────
  { id: "s03", scene: 3, minHold: 6.0,
    main: [
      { name: "allSubmittedNone", when: (p) => p.pdd.notSubmitted === 0 && !p.pdd.reviewer,
        caption: "Every project has submitted its PDD, and none waits with a reviewer.", short: "Every project has submitted its PDD.", checks: [NOT_IN] },
      { name: "allSubmitted", when: (p) => p.pdd.notSubmitted === 0,
        caption: "Every project has submitted its PDD; {revAre} with {holder}.", short: "Every project has submitted its PDD.",
        figures: ['revAre@[data-kpi="{reviewer}"]'], checks: [NOT_IN] },
      { name: "noReviewer", when: (p) => !p.pdd.reviewer, caption: "{pddNot}; none waits with a reviewer.", figures: [NOT_IN] },
      { name: "reviewer", caption: "{pddNot}; {revAre} with {holder}.",
        figures: [NOT_IN, 'revAre@[data-kpi="{reviewer}"]'] },
    ],
    short: "{pddNot}.", fallbacks: ["short"],
    bare: "Every project's PDD is followed to approval." },

  // ── 4 Budget: approved, released, paid ───────────────────────────────────
  { id: "s04", scene: 4, minHold: 7.4,
    main: [
      { name: "nothing", when: (p) => p.payments.variant === "nothing",
        caption: "Follow the budget: {approvedM} approved, none of it released yet.", short: "None of the budget is released yet.",
        figures: ['approvedM@[data-kpi="approved"]'], checks: [`releasedM${RELEASED}`] },
      { name: "all", when: (p) => p.payments.approved > 0, caption: "Follow the budget: {approvedM} approved, {releasedN} released, {paidClause}.",
        figures: ['approvedM@[data-kpi="approved"]', `releasedN${RELEASED}`, PAID] },
      { name: "released", caption: "Follow the budget: {releasedM} released, {paidClause}.", figures: [`releasedM${RELEASED}`, PAID] },
    ],
    // The Approved card may show a typed figure: then the other two are said alone.
    short: "The budget: {releasedM} released, {paidClause}.",
    fallbacks: [{ name: "released", when: (p) => p.payments.variant !== "nothing", caption: "Follow the budget: {releasedM} released, {paidClause}.", figures: [`releasedM${RELEASED}`, PAID] }],
    bare: "Follow the budget, from approved to released to paid." },

  // ── 5 Cashflows ──────────────────────────────────────────────────────────
  { id: "s05", scene: 5, minHold: 6.0,
    main: [
      { name: "empty", when: (p) => !p.cashflow.hasRows, caption: "The budget is planned month by month; no plan is loaded yet." },
      { name: "peak", caption: "Month by month, the plan {peaks} in {peakMonth}, at {peakM}.",
        figures: ['peakMonth@[data-tour="cf-peak"]', 'peakM@[data-tour="cf-peak"]'] },
    ],
    short: "The budget is planned month by month.", fallbacks: [], bare: "short" },

  // ── 6 Projects ───────────────────────────────────────────────────────────
  { id: "s06", scene: 6, minHold: 5.6,
    main: [
      { name: "nostory", when: (p) => !p.story, caption: "Every capital project is in one list, found by name or ID.",
        short: "Every capital project is in one list." },
      { name: "closed", when: (p) => p.story.kind === "closed", caption: "Let's follow a finished project from the list: the {alias}.",
        figures: ['alias@tr[data-project-id="{storyId}"]'] },
      { name: "progress", caption: "Let's follow one project from the list: the {alias}.",
        figures: ['alias@tr[data-project-id="{storyId}"]'] },
    ],
    short: "Let's follow the {alias}.", fallbacks: [],
    bare: "Every capital project is in one list, found by name or ID." },

  // ── 7 Documents (inside the story project) ───────────────────────────────
  { id: "s07", scene: 7, minHold: 5.2, skipWhen: (p) => !p.story, skipNote: NO_STORY,
    main: [
      { name: "empty", when: (p) => p.story.docCount === 0, caption: "Its papers have a place here; none is filed yet.", short: "Its papers have a place here." },
      { name: "filed", caption: "Its papers are filed here. {stageWord}, {releasedState}, {pct} done.", figures: STATE },
    ],
    short: "Its papers are filed here.", fallbacks: [], bare: "short" },

  // ── 8 WBS: the story project's, else another one's (plan.wbs); without tasks there is only an empty page, so it is left out ──
  { id: "s08", scene: 8, minHold: 4.6, skipWhen: (p) => !p.wbs, skipNote: "Scene 8 is left out: no project has a work breakdown yet.",
    main: [
      { name: "otherDated", when: (p) => p.wbs.other && p.wbs.dated, caption: "{wbsName} shows how work is planned: {nTasks}, each with dates.", short: "{wbsName} is planned in {nTasks}.", figures: ['nTasks@[data-tour="wbs-header"]'] },
      { name: "other", when: (p) => p.wbs.other, caption: "{wbsName} shows how work is planned: {nTasks} so far.", short: "{wbsName} is planned in {nTasks}.", figures: ['nTasks@[data-tour="wbs-header"]'] },
      { name: "dated", when: (p) => p.wbs.dated, caption: "The work is planned in {nTasks}, each with dates.", figures: ['nTasks@[data-tour="wbs-header"]'] },
      { name: "tasks", caption: "The work is planned task by task: {nTasks} so far.", figures: ['nTasks@[data-tour="wbs-header"]'] },
    ],
    short: "The work is planned in {nTasks}.", fallbacks: [], bare: "The work is planned task by task." },

  // ── 9 Timeline ───────────────────────────────────────────────────────────
  { id: "s09", scene: 9, minHold: 7.0,
    main: [
      ...Object.keys(RED).map((k) => ({ name: k, when: (p) => !!p.story?.endDate && redOf(p) === k,
        caption: `${CALENDAR}${RED[k]} This one {due} {endDay}.`, short: CALENDAR + RED[k], figures: ['endDay@[data-tour="timeline-card"]'] })),
      ...Object.keys(RED).map((k) => ({ name: `${k}NoStory`, when: (p) => redOf(p) === k, caption: CALENDAR + RED[k] })),
    ],
    short: CALENDAR, fallbacks: ["short"], bare: CALENDAR },

  // ── 10 Performance: whether projects run on time, and how many report the progress that tells it ──
  { id: "s10", scene: 10, minHold: 5.6,
    main: [
      { name: "late", when: (p) => onSchedule(p) && ["most", "all"].includes(p.performance.variant),
        caption: "Is our project on schedule? Yes. {lateMost} projects marked delayed have reported no progress yet.", short: "Is our project on schedule? Yes.", figures: [PCT] },
      { name: "all", when: (p) => onSchedule(p) && p.performance.withPct === p.performance.rowsShown,
        caption: "Is our project on schedule? Yes. And every one of these projects reports its progress.", short: "Is our project on schedule? Yes.", figures: [PCT] },
      { name: "count", when: (p) => onSchedule(p), caption: "Is our project on schedule? Yes. And {withPct} of {rowsShown} report their progress.",
        short: "Is our project on schedule? Yes.", figures: [PCT] },
      { name: "lateNoStory", when: (p) => ["most", "all"].includes(p.performance.variant),
        caption: "Which projects are on schedule? {lateMost} projects marked delayed have reported no progress yet." },
      { name: "countNoStory", when: (p) => p.performance.withPct > 0,
        caption: "Which projects are on schedule? {withPct} of {rowsShown} report the progress that tells us." },
      { name: "plain", caption: "Which projects are on schedule, and within budget? One table tells us." },
    ],
    short: "Which projects are on schedule?", fallbacks: [],
    bare: "Which projects are on schedule, and within budget? One table tells us." },

  // ── 11 Risk Register ─────────────────────────────────────────────────────
  { id: "s11", scene: 11, minHold: 5.2,
    main: [
      { name: "empty", when: (p) => p.risks.total === 0, caption: "What could go wrong? No risk is recorded yet." },
      { name: "allClosed", when: (p) => p.risks.open === 0, caption: "What could go wrong? Every recorded risk is closed or mitigated.", checks: ['openN@[data-tour="risk-header"]'] },
      { name: "open", caption: "What could go wrong? {openN}, {critN}.",
        figures: ['openN@[data-tour="risk-header"]', 'critN@[data-tour="risk-header"]'] },
    ],
    short: "What could go wrong?", fallbacks: [], bare: "What could go wrong? Every risk, by probability and impact." },

  // ── 12 Campus Compare ────────────────────────────────────────────────────
  { id: "s12a", scene: 12, minHold: 4.9, skipWhen: (p) => p.compare.columns.length < 2, skipNote: FEW_CAMPUSES,
    main: [
      { name: "every", when: (p) => p.compare.columns.length === p.compare.campusCount, caption: "All {campusN} campuses, side by side. Let's look closer.",
        figures: ['campusN@[data-tour="compare-summary"]'] },
      { name: "pick", caption: "All {campusN} campuses, side by side. Let's take {pickN}.", figures: ['campusN@[data-tour="compare-summary"]'] },
    ],
    short: "All campuses, side by side.", fallbacks: [], bare: "short" },
  { id: "s12b", scene: 12, minHold: 6.4, skipWhen: (p) => p.compare.columns.length < 2, skipNote: FEW_CAMPUSES,
    main: [
      { name: "tie", when: (p) => p.compare.leaderVariant === "tie", caption: `Approved and released budget, one beside the other; ${MANAGERS}` },
      { name: "AR_T", when: (p) => p.compare.leaderVariant === "AR_T",
        caption: `{A} leads on approved and released budget; {T} has released the smallest share. Each site names its managers.`,
        figures: [`A@${H2H("A", "Approved")}`, `A.released@${H2H("A", "Released")}`, `T@${H2H("T", "Released")}`] },
      { name: "AR_S", when: (p) => p.compare.leaderVariant === "AR_S",
        caption: `{A} leads on approved and released budget, {S} on the share released; ${MANAGERS}`,
        figures: [`A@${H2H("A", "Approved")}`, `A.released@${H2H("A", "Released")}`, `S@${H2H("S", "Released")}`] },
      { name: "ARS", when: (p) => p.compare.leaderVariant === "ARS",
        caption: `{A} leads on every count, approved, released and share; ${MANAGERS}`,
        figures: [`A@${H2H("A", "Approved")}`, `A.released@${H2H("A", "Released")}`, `A.share@${H2H("A", "Released")}`] },
      { name: "A_R", caption: `{A} leads on approved budget, {R} on released; ${MANAGERS}`,
        figures: [`A@${H2H("A", "Approved")}`, `R@${H2H("R", "Released")}`] },
    ],
    short: "One beside the other, each with its managers.",
    fallbacks: [{ name: "tie", caption: `Approved and released budget, one beside the other; ${MANAGERS}` }],
    bare: "short" },

  // ── 13 Assign PM (preview, then Cancel) ──────────────────────────────────
  { id: "s13", scene: 13, minHold: 6.4, extra: 0.4, skipWhen: (p) => !p.assign.campus || p.compare.columns.length < 2,
    skipNote: (p) => (p.compare.columns.length < 2 ? FEW_CAMPUSES : "Scene 13 is left out: no campus to open in Assign PM."),
    main: [
      { name: "none", when: (p) => p.assign.variant === "none" || p.assign.toAssign === 0,
        caption: "Assigning managers at {assignCampus}? A preview comes first: nothing is left to assign.",
        figures: ['assignCampus@[data-tour="sites-campus"]'], checks: ['toAssign@[data-tour="bulk-preview"]'] },
      { name: "toAssign", when: (p) => p.assign.leftAlone === 0,
        caption: "Assigning managers at {assignCampus}? A preview comes first: {toAssign} to assign.",
        figures: ['assignCampus@[data-tour="sites-campus"]', 'toAssign@[data-tour="bulk-preview"]'] },
      { name: "both", caption: "Assigning managers at {assignCampus}? A preview comes first: {toAssign} to assign, {leftAlone} left alone.",
        figures: ['assignCampus@[data-tour="sites-campus"]', 'toAssign@[data-tour="bulk-preview"]', 'leftAlone@[data-tour="bulk-preview"]'] },
    ],
    short: "Assigning managers? A preview comes first.", fallbacks: [], bare: "short" },

  // ── 14 User Management ───────────────────────────────────────────────────
  { id: "s14", scene: 14, minHold: 5.0,
    main: [
      { name: "noRow", when: (p) => !p.users.row, caption: "{signInN}, each with a role.", figures: ['signInN@[data-tour="users-header"]'] },
      { name: "row", caption: "{signInN}, each with a role. {pmName} manages {pmN}.",
        figures: ['signInN@[data-tour="users-header"]', 'pmName@tr[data-user="{username}"] td[data-col="fullname"]',
          'pmN@tr[data-user="{username}"] td[data-col="assigned"]'] },
    ],
    short: "Everyone who signs in has a role.", fallbacks: [], bare: "short" },

  // ── 15 Updates ───────────────────────────────────────────────────────────
  { id: "s15", scene: 15, minHold: 5.4,
    main: [
      { name: "none", when: (p) => p.updates.variant === "none", caption: "Every project has its own conversation; none has begun yet." },
      { name: "newest", when: (p) => p.updates.variant === "newest", caption: "Every project has its own conversation. The newest come first." },
      { name: "pm", caption: "Every project has its own conversation. Here, a manager reports how it stands." },
    ],
    short: "Every project has its own conversation.", fallbacks: [], bare: "short" },

  // ── 16 Past Projects ─────────────────────────────────────────────────────
  { id: "s16", scene: 16, minHold: 6.8,
    main: [
      { name: "nothreadNone", when: (p) => p.past.variant === "nothread" && p.past.noProgress === 0, minHold: 5.0,
        caption: "Earlier years are followed too: {pastOpen}.", figures: ['pastOpen@[data-card="still-open"]'] },
      { name: "nothread", when: (p) => p.past.variant === "nothread", minHold: 5.0,
        caption: "Earlier years are followed too: {pastOpen}, {noProg} without progress.",
        figures: ['pastOpen@[data-card="still-open"]', 'noProg@[data-card="no-progress"]'] },
      { name: "threadNone", when: (p) => p.past.noProgress === 0,
        caption: "Earlier years are followed too: {pastOpen}. Here, the manager replies.", figures: ['pastOpen@[data-card="still-open"]'] },
      { name: "thread", caption: "Earlier years are followed too: {pastOpen}, {noProg} without progress. Here, the manager replies.",
        figures: ['pastOpen@[data-card="still-open"]', 'noProg@[data-card="no-progress"]'] },
    ],
    short: "Earlier years too: {pastOpen}.", fallbacks: ["short"], bare: "Earlier years are followed too." },

  // ── 17 Gallery (left out when the presenter shows no photo) ──────────────
  { id: "s17", scene: 17, minHold: 5.0, skipWhen: (p) => p.gallery.variant === "leftout",
    skipNote: "Scene 17 is left out: none of the photos and videos is part of this presentation.",
    main: [
      { name: "empty", when: (p) => p.gallery.variant === "empty", caption: "Site visits have a gallery of their own; no photo is uploaded yet." },
      { name: "all", when: (p) => p.gallery.variant === "all", caption: "See it on site: {galleryItems}.", figures: ['galleryItems@[data-tour="gallery-count"]'] },
      { name: "campus", when: (p) => p.gallery.variant === "campus", caption: "See it on site: {galleryItems}; here, {galleryCampus}.",
        figures: ['galleryItems@[data-tour="gallery-count"]', 'galleryCampus@[data-tour="gallery-campus"]'] },
      { name: "subject", caption: "See it on site: {galleryItems}; here, the {galleryAlias}.",
        figures: ['galleryItems@[data-tour="gallery-count"]', 'galleryAlias@[data-tour="gallery-grid"] [data-attachment="{firstPhotoId}"]'] },
    ],
    short: "See it on site, in photos and videos.", fallbacks: [], bare: "short" },

  // ── 18 Monthly Report ────────────────────────────────────────────────────
  { id: "s18", scene: 18, minHold: 6.4,
    main: [
      { name: "publishedClear", when: (p) => p.report.variant === "published" && p.report.attentionNone,
        caption: "Every month becomes a board report. {Month}'s is published, with nothing outstanding.", figures: ['Month@[data-report="{reportId}"]'] },
      { name: "published", when: (p) => p.report.variant === "published",
        caption: "Every month becomes a board report. {Month}'s is published, and flags what needs attention.", figures: ['Month@[data-report="{reportId}"]'] },
      { name: "nothing", when: (p) => p.report.variant === "nothing",
        caption: "Every month becomes a board report. {Month}'s is in draft, with nothing outstanding.", figures: ['Month@[data-report="{reportId}"]'] },
      { name: "baselines", when: (p) => p.report.variant === "baselines",
        caption: "Every month becomes a board report. The starting figures are in; the first is yet to be drafted." },
      { name: "none", when: (p) => p.report.variant === "none", caption: "Every month becomes a board report. The first is yet to be drafted." },
      { name: "draft", caption: "Every month becomes a board report. {Month}'s is in draft, and flags what needs attention.",
        figures: ['Month@[data-report="{reportId}"]'] },
    ],
    short: "Every month becomes a board report.", fallbacks: [], bare: "short" },

  // ── 19 Team & About ──────────────────────────────────────────────────────
  { id: "s19", scene: 19, minHold: 4.7,
    main: [{ name: "main", caption: "This is the team behind it, and how to reach us." }],
    short: "The team behind it, and how to reach us.", fallbacks: [], bare: "short" },

  // ── 20 Closing ───────────────────────────────────────────────────────────
  { id: "c1", scene: 20, minHold: 0,
    main: [
      { name: "report", when: (p) => p.report.variant === "published", caption: "From proposal to board report, one shared record. Thank you." },
      { name: "main", caption: "From proposal to handover, one shared record. Thank you." },
    ],
    short: null, fallbacks: [], bare: null },   // always said whole: the governor shortens and leaves out what comes before it
];
export const LINES = Object.freeze([...OWN, ...PACK_LINES].sort((a, b) => orderOf()(a.scene, b.scene)));

/**
 * A copy the PMO shared with guests plays the same plan on data that may be days old: the texts that
 * say "current" are said with the data's date instead (buildNarration(…, { shared: true })).
 * o2 keeps the live line's 12 spoken words (the date is always two), so the run is timed as the PMO's
 * and no other line switches to its short form.
 * { lineId: { short?, main: { entryName: caption } } } [new]
 */
export const SHARED_TEXTS = Object.freeze({
  o2: { main: { main: "Data as of {dateText}: budget, projects, sites, people, reports. Budget first." },
    short: "Portal data as of {dateText}. Budget first." },
});

/** The chapter of a scene (the closing belongs to the last chapter). */
export function chapterOfScene(n) {
  if (n === CLOSING_SCENE) return CHAPTERS[CHAPTERS.length - 1].n;
  return (CHAPTERS.find((c) => c.scenes.includes(n)) || {}).n ?? null;
}
