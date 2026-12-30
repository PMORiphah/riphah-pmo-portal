// PMO Simulation: the scenes of the run (under four minutes) on live portal data. Owner: B3b. Spec: contract §H.2,
// from the approved storyboard's ACTIONS (final.md) with the brief's overrides.
//
// buildScenes({ plan, lines, meta }) returns 21 scenes (n 0 opening … 19, 20 closing) as data for
// src/sim/director/engine.js. Every id, search text, campus and expected figure comes from the plan
// (src/sim/live/select.js) and the generated lines (src/sim/live/build.js) at launch; every element
// is found by the portal's data-* hooks. Nothing here names a person, a project, a campus or a figure.
//
// A scene: { n, chapter, page, lines:[ids], critical?, closing?, skip?, setup:[steps], beats:[steps], extra? }
//   setup  runs first, without speech, holds or word waits; its steps are "ensure" steps that do
//          nothing in a normal run and bring the screen to the scene's starting point after a jump.
//   beats  the scene itself. Steps (engine.js _step):
//     { say: id }                    start a line (the screen acts in the next frame)
//     { endLine: true }              wait for the line to end and its minimum hold to pass
//     { after: s }                   wait until the line has run s seconds (70 % in a short scene)
//     { word: w, nth?, frac?, plus?, ifWord? } / { phrase: text|fn, frac?, plus?, ifWord? }   (plus: so many seconds later)
//                                    wait until the line reaches that word (ifWord: skip the step when
//                                    the spoken text does not have it); may carry an action too
//                                    (frac: where in the line to act when the word is not in it)
//     { presenter: "card"|"dock" }   the opening's presenter card, or the caption dock
//     { figures: true }              check the current line's figures now (else at the line's end)
//     { nav: id, ready?, text? }     the sidebar page (clicked only when it is not the current one)
//     { tab: id, ready? }            a tab of the portal's tab strip (clicked only when not selected)
//     { click: t, unless?, then? }   { type: t, text }   { pick: combo, option }
//     { hover: t, at?, seek? }  { unhover: true }   { scroll: t, block? }   { key: "Escape" }
//     { wait: t, text?, count?, min?, gone? } | { test: fn }   (5 s of run time, then retry/skip;
//                                    soft: a cosmetic condition, only noted when it does not hold)
//     { spot: [t…] | null, ring?, dim?, fit? (around the words only), view? }  { mini: bool }  { hold: s, short?: s }  { store: [k, v] }
//     { do: "revealNav", arg }       a registered helper (guard.js HELPERS_OK)
//     { shows: true }                a scene without a page of its own: now it can be seen (a chapter's name goes)
//     { when: fn(api) } on any step skips it when fn() is false.
//   Targets (t) are selectors, or functions returning elements, evaluated when used (spotlights:
//   every frame). Every click, type, pick, key, storage write and helper goes through guard.js.
import { PACKS } from "./packs/index.js";
import { orderOf } from "./live/lines.js";
import { attr, one, hasText, textOf, widen, visibleRect } from "./director/dom.js";
import { sayText, sayInt, sayCampus } from "./live/say.js";

const q = (s) => document.querySelector(s);
const qa = (s) => Array.from(document.querySelectorAll(s));
const NAV = (id) => attr("data-nav", id);

// ── helpers (registered: guard.js HELPERS_OK) ────────────────────────────────────────────────────
/** On a short screen the lower sidebar items can be out of sight: scroll the sidebar's own list (never the page) to this one. */
export function revealNav(id) {
  const el = q(NAV(id)), cap = q('[data-sim-ui="caption"]');
  const nav = el?.closest("nav");
  if (!el || !nav) return;
  const r = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
  const c = cap ? cap.getBoundingClientRect() : null, over = c && c.left < r.right && c.right > r.left;
  const limit = Math.min(over ? c.top - 10 : window.innerHeight - 10, n.bottom);
  if (r.bottom > limit) nav.scrollBy({ top: r.bottom - limit + 6, behavior: "smooth" });
}
export const HELPERS = Object.freeze({ revealNav });

/** A sidebar item, only when it is on screen and not under the caption dock (rings never scroll). */
function navInView(id) {
  const el = q(NAV(id));
  const r = visibleRect(el);
  if (!r) return null;
  const cap = q('[data-sim-ui="caption"]')?.getBoundingClientRect();
  if (cap && r.top + r.height > cap.top - 2 && r.left < cap.right && r.left + r.width > cap.left) return null;
  return el;
}

// Where a timeline row's bar is: its middle (or 200 px in, for a long bar), so the hover card opens
// beside the bar the audience is looking at.
export function barPoint(row) {
  const r = (barOf(row) || row).getBoundingClientRect();
  return { x: r.left + Math.min(r.width / 2, 200), y: r.top + r.height / 2 };
}

/** The month labels under the chart's X axis (Recharts 3, else Recharts 2 markup). */
function monthLabels(chart) {
  const v3 = Array.from(chart.querySelectorAll(".recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value"));
  if (v3.length) return v3;
  return Array.from(chart.querySelectorAll(".recharts-xAxis .recharts-cartesian-axis-tick")).filter((t) => textOf(t));
}
/** The cashflow chart point for a month: a quarter band left of its axis label (inside the month's
 *  hover range whether the chart counts its bands from their start or their centre), at the middle of
 *  the plot area. */
function monthPoint(label) {
  return (chart) => {
    const ticks = monthLabels(chart);
    const centres = ticks.map((t) => { const r = t.getBoundingClientRect(); return r.left + r.width / 2; });
    const i = ticks.findIndex((t) => textOf(t) === String(label).toLowerCase());
    const grid = chart.querySelector(".recharts-cartesian-grid") || chart.querySelector(".recharts-surface") || chart;
    const g = grid.getBoundingClientRect();
    if (i < 0) return { x: g.left + g.width / 2, y: g.top + g.height / 2 };
    const gaps = centres.slice(1).map((c, k) => c - centres[k]).filter((d) => d > 0).sort((a, b) => a - b);
    const band = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
    return { x: centres[i] - band / 4, y: g.top + g.height / 2 };
  };
}
/** After a hover: the point one band left or right when the chart's tooltip shows a neighbouring
 *  month (a chart can count its bands from their start), or null when it shows the wanted month. */
function monthSeek(label) {
  return (chart, pt) => {
    const tip = chartTip()[0];
    if (!tip || !pt) return null;
    const ticks = monthLabels(chart);
    const names = ticks.map((t) => textOf(t));
    const want = names.indexOf(String(label).toLowerCase());
    const shown = names.findIndex((n) => n && hasText(tip, n));
    if (want < 0 || shown < 0 || shown === want) return null;
    const centres = ticks.map((t) => { const r = t.getBoundingClientRect(); return r.left + r.width / 2; });
    const band = centres.length > 1 ? Math.abs(centres[1] - centres[0]) : 0;
    return band ? { x: pt.x - (shown - want) * band, y: pt.y } : null;
  };
}
/** The chart's tooltip, once it shows something. */
function chartTip() {
  return qa('[data-tour="cf-monthly"] .recharts-tooltip-wrapper').filter((e) => e.offsetWidth > 20 && getComputedStyle(e).visibility !== "hidden"
    && (e.textContent || "").trim().length > 0);
}
function chartSurface() {
  return q('[data-tour="cf-monthly"] .recharts-wrapper') || q('[data-tour="cf-monthly"] .recharts-surface');
}

const selected = (el) => !!el && (el.getAttribute("aria-selected") === "true" || el.getAttribute("aria-pressed") === "true"
  || el.getAttribute("aria-current") === "true" || parseInt(getComputedStyle(el).fontWeight, 10) >= 650);

export function buildScenes({ plan, lines, meta = {} } = {}) {
  const P = plan || {};
  const byId = new Map((lines || []).map((l) => [l.id, l]));
  const skipOf = (ids) => ids.every((id) => !byId.get(id) || byId.get(id).skip);
  const campuses = meta.tables?.campuses || [];
  const profiles = meta.tables?.user_profiles || [];
  const sayName = (t) => sayText(String(t ?? ""));
  const sayC = (name) => sayText(sayCampus(name, campuses));

  // ── the plan's subjects ─────────────────────────────────────────────────────────────────────────
  const story = P.story || null;
  const SID = story?.id;
  const storyTr = SID ? `tr${attr("data-project-id", SID)}` : null;
  const due = (a) => a.uses("s09") === "due" && !a.plain("s09") && !!q(tlRow);   // scene 9 names its date
  const storyOpen = () => !!SID && !!q('[data-tab="documents"]') && hasText(q('[data-tour="detail-hero"]'), story.code);
  const projectRows = () => qa('[data-tour="projects-table"] tr[data-project-id]');
  const dfLive = !!P.dashboard?.dfLive;
  const compare = P.compare || { columns: [], tickOps: [], leaders: {} };
  const cols = compare.columns || [];
  const h2hCols = () => qa('[data-tour="compare-h2h-grid"] [data-campus]');
  const h2hCol = (c) => h2hCols().find((e) => e.getAttribute("data-campus") === c) || null;
  const metricOf = (c, m) => () => h2hCol(c)?.querySelector(attr("data-metric", m)) || null;
  const colName = (c) => () => h2hCol(c)?.firstElementChild || null;
  const tickBox = (c) => () => one(`[data-tour="compare-table"] tr${attr("data-campus", c)} input[type="checkbox"]`);
  const h2hMatches = () => {
    const shown = h2hCols().map((e) => e.getAttribute("data-campus"));
    return shown.length === cols.length && cols.every((c) => shown.includes(c));
  };
  const assign = P.assign || {};
  const users = P.users || {};
  const testNames = new Set(profiles.filter((p) => (users.testIds || []).includes(p.id)).map((p) => p.username));
  const row = users.row || null;
  const upd = P.updates || {};
  const past = P.past || {};
  const gal = P.gallery || {}, far = !gal.near && !!gal.campus, named = gal.firstPhotoId && gal.variant !== "all" ? `[data-tour="gallery-grid"] ${attr("data-attachment", gal.firstPhotoId)}` : null;
  const rep = P.report || {};
  const risks = P.risks || {};
  const updRow = upd.projectId && upd.lastCommentId ? `[data-tour="updates-list"] ${attr("data-project-id", upd.projectId)}` : null;
  const perf = P.performance || {}, onTime = !!perf.storyShown && !!perf.storyOnTime;   // scene 10 shows our project's row only with a good answer
  const tl = P.timeline || {};
  const cf = P.cashflow || {};

  // The matrix draws its active cell with a white border (RiskRegister MatrixCell), which is the cell filter's own state.
  const cellOn = () => {
    const b = q(attr("data-cell", risks.cell || ""));
    try { return !!b && getComputedStyle(b).borderTopColor.replace(/\s+/g, "") === "rgb(255,255,255)"; } catch { return false; }
  };

  // Opening a story project from wherever the screen is (setup of scenes 7 and 8 after a jump).
  const openStory = SID ? [
    { nav: "proj", ready: '[data-tour="projects-search"]', under: true, when: () => !storyOpen() },
    { type: '[data-tour="projects-search"]', text: story.searchText, when: () => !storyOpen() },
    { click: storyTr, turn: "proj", then: { wait: '[data-tab="documents"]' }, when: () => !storyOpen(), label: "story project row" },
    { wait: '[data-tab="documents"]', label: "story project open" },
  ] : [];

  // Any other project, from wherever the screen is: back to the list, its search, its row. sign: its code (or name), as its page shows it.
  const HEAD = '[data-tour="detail-hero"]', openProject = ({ id, sign, text }) => {
    const row = `tr${attr("data-project-id", id)}`, here = () => (id === SID ? storyOpen() : hasText(q(HEAD), sign)), out = () => !here();
    return [
      { spot: null, when: out },
      { click: NAV("proj"), when: () => !!q(HEAD) && out(), label: "back to the projects" },
      { nav: "proj", ready: '[data-tour="projects-search"]', under: true, when: out },
      { type: '[data-tour="projects-search"]', text, cps: 60, when: out },
      { click: row, turn: "proj", then: { wait: HEAD }, when: out, label: "the project's row" },
    ];
  };
  const wbs = P.wbs || null;

  // Compare › head to head with the plan's columns (scene 12's route, as an ensure for scene 13).
  const compareSetup = [
    { store: ["pmo-campus-view", "compare"] },
    { nav: "camp", ready: '[data-tour="campus-view"]' },
    { click: '[data-view="compare"]', unless: () => selected(q('[data-view="compare"]')), label: "Compare view" },
    { click: '[data-mode="all"]', when: () => !h2hMatches() && !!q('[data-mode="all"]') && !selected(q('[data-mode="all"]')), label: "All campuses" },
    // The boxes can only be ticked once the table has its rows.
    { test: () => h2hMatches() || !!tickBox(cols[0])() || selected(q('[data-mode="h2h"]')), label: "compare rows" },
    ...(compare.tickOps || []).map((op) => ({
      click: tickBox(op.campus), when: () => !h2hMatches() && !!tickBox(op.campus)() && tickBox(op.campus)().checked !== (op.op === "tick"),
      label: `${op.op} a campus`,
    })),
    { click: '[data-mode="h2h"]', unless: () => selected(q('[data-mode="h2h"]')), label: "Head to head" },
    { wait: '[data-tour="compare-h2h-grid"] [data-campus]', count: cols.length, label: "head to head columns" },
  ];

  // ── the words the beats wait for (from the plan, in their spoken form) ──────────────────────────
  const aliasSay = story ? sayName(story.alias) : null;
  const tagSay = story ? sayName(story.tag) : null;
  const stageSay = story ? (story.stage === "closed" ? "closed" : "approved") : null;
  const pmSay = row ? sayName((meta.say && meta.say[row.userId]) || row.fullName) : null;
  const userTr = row ? `tr${attr("data-user", row.username)}` : null, tlRow = SID ? `[data-tour="timeline"] ${attr("data-project-id", SID)}` : null;
  // Head to head: who leads on approved budget, and whose released figure is spoken of next (the leader's, or the one the line names).
  const lead = compare.leaders || {}, leadA = lead.A || cols[0], leadB = { AR_S: lead.S, A_R: lead.R }[compare.leaderVariant] || leadA;
  // The comparison ends on the managers of a site where every project has one.
  const staffed = [leadB, leadA, ...cols].find((c) => (compare.rows || []).some((r) => r.campus === c && !r.noPm)) || null;
  const PCD_CARD = '[data-kpi="pcds_received"]';
  const closedN = P.dashboard?.closedLive ? Number(P.dashboard.closedN) || 0 : 0;
  const closedSay = closedN > 0 ? `${sayInt(closedN)} ${closedN === 1 ? "P C D" : "PCDs"} received` : null;

  // ── scenes ─────────────────────────────────────────────────────────────────────────────────────
  const scenes = [
    // ── 0 · Opening (critical) ──────────────────────────────────────────────────────────────────
    {
      n: 0, chapter: 1, page: "cmd", lines: ["o1", "o2"], critical: true,
      setup: [
        { nav: "cmd", ready: '[data-tour="hero-total"]' },
        { tab: "budgeting", ready: '[data-tour="hero-total"]' },
        { scroll: '[data-tour="hero"]', block: "start", instant: true },
      ],
      beats: [
        { presenter: "card" },
        { say: "o1" },
        { endLine: true },
        // O2 starts: the card folds into the caption dock (0.5 s), which then holds the caption.
        { presenter: "dock" },
        { say: "o2" },
        // O2: the parts are named one by one; one calm light holds the menu they are in, from its first line to the last one in view.
        { word: "current", ifWord: true, spot: ['[data-sim-ui="badge"]'], dim: 0.6 },
        { word: "budget", ifWord: true, spot: [{ union: () => ["cmd", "proj", "camp", "reports", "users"].map(navInView).filter(Boolean) }], pad: 2, dim: 0.6, view: "whole" },
        // "Budget first": the light settles on the Total CAPEX block, and scene 1 continues there.
        { word: "budget", nth: 2, frac: 0.85, spot: ['[data-tour="hero-total"]'] },
      ],
    },

    // ── 1 · Capex dashboard (critical) ──────────────────────────────────────────────────────────
    {
      n: 1, chapter: 1, page: "cmd", lines: ["s01"], critical: true,
      setup: [
        { nav: "cmd", ready: '[data-tour="hero-total"]' },
        { tab: "budgeting", ready: '[data-kpi="df_recommended"]' },
        { scroll: '[data-tour="hero"]', block: "start", instant: true },
      ],
      beats: [
        { say: "s01" },
        // The year's total and, under it, the number of projects: one block, one light.
        { spot: ['[data-tour="hero-total"]'] },
        // "…, two PCDs received": its card alone, held long enough to be read, whenever the line carries the clause.
        // At the clause, or at its place in the line (real voices can miss a word).
        { phrase: closedSay, frac: 0.7, when: () => !!closedSay, scroll: PCD_CARD, block: "center", force: true },
        { when: () => !!closedSay, spot: [PCD_CARD], view: { max: 1.6 } },
        { when: () => !!closedSay, hold: 1.6, short: 1.2 },
      ],
    },

    // ── 2 · Investments ─────────────────────────────────────────────────────────────────────────
    {
      n: 2, chapter: 1, page: "cmd", lines: ["s02"],
      setup: [{ nav: "cmd", ready: '[data-tour="hero-total"]', under: true }],
      beats: [
        { say: "s02" },
        { tab: "investments", ready: '[data-inv="Investment Projects"]' },
        { shows: true },   // the page is seen with this tab open, not with the budget first
        { spot: ['[data-inv="Investment Projects"]'] },
        // "never mixed into these totals": the year's total above them, unchanged.
        { word: "mixed", frac: 0.2, spot: ['[data-tour="hero-total"]'] },
      ],
    },

    // ── 3 · PDD Status ──────────────────────────────────────────────────────────────────────────
    {
      n: 3, chapter: 1, page: "cmd", lines: ["s03"],
      setup: [{ nav: "cmd", ready: '[data-tour="hero-total"]' }],
      beats: [
        { say: "s03" },
        { tab: "pipeline", ready: '[data-tour="pipeline-stages"]' },
        // From the proposal handed in to its approval, stage by stage; then the last one.
        { spot: [{ union: ["pdds_submitted", "in_df", "in_ed", "in_mt", "approved"].map((k) => `[data-kpi="${k}"]`).join(", ") }] },
        { word: "approval", frac: 0.8, spot: ['[data-kpi="approved"]'], view: "stay" },
      ],
    },

    // ── 4 · Budget released and paid (the budget on CAPEX Overview; the Payments Status tab went 23 Dec 2026) ──
    {
      n: 4, chapter: 1, page: "cmd", lines: ["s04"],
      setup: [{ nav: "cmd", ready: '[data-tour="hero-total"]' }],
      beats: [
        { say: "s04" },
        { tab: "budgeting", ready: '[data-kpi="budget_released"]' },
        { scroll: '[data-kpi="budget_released"]', block: "center" },
        // One slow move along the glass: from the wide gold end past the blue to each figure as it is said, then back to the whole.
        { travel: [
          { on: '[data-at="f0"]', y: GLASS, left: true, zoom: 2, dy: -34, s: 1.7 },
          ...FLOW.map(([kpi, word]) => ({ on: `[data-kpi="${kpi}"]`, y: GLASS, zoom: 2, dy: -34, phrase: clause(word), plus: 0.75 })),
          { whole: true, end: 1.2 },
        ] },
        ...FLOW.map(([kpi, word]) => ({ phrase: clause(word), ifWord: true, spot: [`[data-kpi="${kpi}"]`], view: "stay" })),
        { endLine: true },
        { hold: 0.9, short: 0.6 },
      ],
    },

    // ── 5 · Cashflows ───────────────────────────────────────────────────────────────────────────
    {
      n: 5, chapter: 1, page: "cashflow", lines: ["s05"],
      beats: [
        { say: "s05" },                                   // speak first: this page renders slowest
        { nav: "cashflow", ready: '[data-tour="cf-monthly"]' },
        { wait: '[data-tour="cf-peak"]', label: "peak month tile" },
        { test: () => !!chartSurface() && monthLabels(chartSurface()).length > 0, label: "monthly chart", when: () => !!cf.hasRows },
        // At the month: the chart's own card on its bar, and the tile above that says it large.
        { word: cf.monthName || "", frac: 0.5, when: (a) => !!cf.hasRows && !a.plain("s05"),
          hover: chartSurface, at: monthPoint(cf.peakLabel), seek: monthSeek(cf.peakLabel) },
        { when: (a) => !!cf.hasRows && !a.plain("s05") && !!cf.peakLabel,
          test: () => chartTip().some((e) => hasText(e, cf.peakLabel)), label: "the peak month's tooltip", timeout: 2, soft: true },
        { when: (a) => !!cf.hasRows && !a.plain("s05"), spot: ['[data-tour="cf-peak"]'], view: { near: 2 } },
        { endLine: true },
        { unhover: true },
      ],
    },

    // ── 6 · Projects ────────────────────────────────────────────────────────────────────────────
    {
      n: 6, chapter: 2, page: "proj", lines: ["s06"],
      beats: [
        { say: "s06" },
        { nav: "proj", ready: '[data-tour="projects-search"]' },
        ...(SID ? [
          { spot: [() => widen(q('[data-tour="projects-search"]'), 260)] },
          { word: "one", frac: 0.25, type: '[data-tour="projects-search"]', text: story.searchText, cps: 15 },
          { test: () => projectRows().length === story.searchRows && !!q(storyTr), label: "the search rows" },
          { scroll: storyTr, block: "center" },
          { phrase: aliasSay, frac: 0.6, spot: [{ union: () => Array.from(q(storyTr)?.children || []).slice(2, 5) }] },   // found; Quick update (24) and Documents (7) go on from this row
        ] : [
          { spot: [() => widen(q('[data-tour="projects-search"]'), 260), '[data-tour="projects-hero"]'] },
        ]),
      ],
    },

    // ── 7 · Documents (inside the story project) ────────────────────────────────────────────────
    {
      n: 7, chapter: 2, page: "proj", lines: ["s07"],
      setup: openStory,
      beats: SID ? [
        { say: "s07" },
        ...openStory,
        // Documents at once: the Overview (with the manager's contact card) is on screen under 0.5 s.
        { tab: "documents", ready: '[data-tour="detail-documents"]' },
        { wait: '[data-tour="doc-card"]', min: 1, label: "document cards", when: () => story.docCount > 0 },
        { pad: 8, spot: [story.docCount > 0 ? { union: () => qa('[data-tour="doc-card"]').slice(0, 3).map((c) => c.closest("[data-doc-shelf]") || c) } : '[data-tour="detail-documents"]'] },
        // "Approved, partly released, 46 percent done": the project's own line of figures.
        { phrase: stageSay, frac: 0.45, when: () => story.docCount > 0, scroll: '[data-tour="detail-badges"]', block: "center", force: true },
        { when: () => story.docCount > 0, spot: ['[data-tour="detail-badges"] > :first-child', { union: '[data-strip="released"], [data-strip="progress"]' }] },
      ] : [],
    },

    // ── 8 · WBS: the story project's, or another one's when that has no tasks ───────────────────
    {
      n: 8, chapter: 2, page: "proj", lines: ["s08"],
      setup: wbs && !wbs.other ? openStory : [],
      beats: wbs ? [
        { say: "s08" },
        ...openProject({ id: wbs.id, sign: wbs.sign, text: wbs.searchText }),
        { tab: "wbs", ready: '[data-tour="wbs-header"]' },
        { wait: "[data-wbs-row]", min: 1, label: "WBS rows" },
        { spot: [{ union: () => Array.from(q('[data-tour="wbs-header"]')?.children || []).slice(0, 2) }] },
        // The two columns of dates, as far down as the caption leaves free.
        { word: "each", ifWord: true, spot: [{ union: () => [...(q('[data-tour="wbs-table"] thead')?.querySelectorAll("th") || [])].slice(2, 4)
          .concat([...document.querySelectorAll('[data-tour="wbs-table"] tbody tr')].slice(0, 4).flatMap((r) => [...r.children].slice(2, 4))) }], pad: 2, view: "stay" },
        { hold: 0.5, short: 0.25 },
      ] : [],
    },

    // ── 9 · Timeline ────────────────────────────────────────────────────────────────────────────
    {
      n: 9, chapter: 3, page: "schedule", lines: ["s09"],
      beats: [
        { say: "s09" },
        // The calendar opens where the project followed so far stands: its own bar, in its own colour.
        { nav: "schedule", ready: '[data-tour="timeline-caption"]', text: "scheduled", place: () => SID && tl.campus && q(tlRow) },
        { wait: '[data-tour="timeline"]', label: "timeline" },
        ...(SID && tl.campus ? [] : [{ word: "colours", ifWord: true, spot: [{ union: () => qa('[data-legend="timeline-stages"] button').filter((e) => !/not/i.test(e.textContent)) }], pad: 6 }]),
        ...(SID && tl.campus ? [
          { word: "colours", ifWord: true, when: () => !!q(tlRow), spot: [tlRow], pad: 4 },
          { phrase: "this one", frac: 0.7, when: due, hover: tlRow, at: barPoint },
          { when: due, wait: '[data-tour="timeline-card"]', label: "timeline hover card" },
          { when: due, spot: [{ union: () => Array.from(q('[data-tour="timeline-card"]')?.children || []).slice(0, 2) }], pad: 2 },   // its name and its dates, in the card that hangs on its bar
          { endLine: true },
          { unhover: true },
        ] : []),
      ],
    },

    // ── 10 · Performance ────────────────────────────────────────────────────────────────────────
    {
      n: 10, chapter: 3, page: "perf", lines: ["s10"],
      beats: [
        { say: "s10" },
        { nav: "perf", ready: '[data-tour="perf-table"]', place: () => SID && onTime && q(`tr${attr("data-project-id", SID)}`) },
        ...(SID && onTime ? [
          { wait: `tr${attr("data-project-id", SID)} td[data-col="pct"]`, label: "story row" },
          { scroll: `tr${attr("data-project-id", SID)}`, block: "center" },
          // Its row, then its name with the answer at the row's end: both in one picture.
          { spot: [`tr${attr("data-project-id", SID)}`], view: "whole" },
          { word: "yes", ifWord: true, spot: [`tr${attr("data-project-id", SID)} > :first-child`, `tr${attr("data-project-id", SID)} td[data-col="schedule"]`], pad: 3, view: "whole" },
          { figures: true },
        ] : []),
        // "One table": its head, which names what is compared, stays in view over every row.
        ...(SID && onTime ? [] : [{ word: "one", frac: 0.6, scroll: '[data-tour="perf-table"]', block: "start" }]),
        { word: SID && onTime ? "yes" : "one", frac: 0.9, plus: 0.6, when: (a) => !(SID && onTime) || !a.plain("s10"), spot: [{ union: '[data-tour="perf-table"] thead th' }], pad: 2, view: "whole" },
      ],
    },

    // ── 11 · Risk Register ──────────────────────────────────────────────────────────────────────
    {
      n: 11, chapter: 3, page: "risks", lines: ["s11"],
      beats: [
        { say: "s11" },
        { nav: "risks", ready: '[data-tour="risk-matrix"]' },
        { wait: '[data-tour="risk-header"] h2', label: "risk header" },
        // With critical ones among them the matrix is shown as a whole: every risk, by probability and impact.
        { spot: [risks.critical > 0 ? '[data-tour="risk-matrix"]' : '[data-tour="risk-header"] h2'], fit: !(risks.critical > 0), pad: 12 },
        ...(risks.critical > 0 ? [] : risks.cell ? [
          // Then the square of the matrix most of them stand in, opened, and what it holds. Never a risk's owner beside it.
          { word: "risks", frac: 0.6, spot: [attr("data-cell", risks.cell)] },
          { hold: 0.5 },
          { click: attr("data-cell", risks.cell), unless: cellOn, then: { test: cellOn, label: "risk list filtered" }, label: "risk matrix cell", keep: true },
        ] : []),
      ],
    },

    // ── 12 · Campus Compare ─────────────────────────────────────────────────────────────────────
    {
      n: 12, chapter: 4, page: "camp", lines: ["s12a", "s12b"],
      setup: [{ store: ["pmo-campus-view", "compare"] }],
      beats: [
        { say: "s12a" },
        { nav: "camp", ready: '[data-tour="campus-view"]', under: true },   // the comparison is what the page opens with
        { click: '[data-view="compare"]', unless: () => selected(q('[data-view="compare"]')), label: "Compare view" },
        { click: '[data-mode="all"]', unless: () => !q('[data-mode="all"]') || selected(q('[data-mode="all"]')), label: "All campuses" },
        { wait: '[data-tour="compare-table"] tr[data-campus]', min: Math.min(2, compare.campusCount || 2), label: "compare rows" },
        { wait: '[data-tour="compare-summary"]', label: "compare summary" },
        // It opens on the table itself: the row above it, which also names the slowest site, stays out of the picture.
        { scroll: '[data-tour="compare-table"]', block: "start", instant: true, force: true },
        { shows: true },
        { spot: [{ union: () => qa('[data-tour="compare-table"] tr[data-campus] > td:first-child') }], pad: 3, view: { max: 1.35 } },
        // "Let's take three": the light is on the three at once, then each box is ticked.
        { phrase: "let's", frac: 0.2 },
        { spot: cols.map((c) => ({ union: () => qa(`[data-tour="compare-table"] tr${attr("data-campus", c)} > td`).slice(0, 2) })), pad: 3, view: { max: 1.35 } },
        { hold: 0.5, short: 0.4 },
        ...(compare.tickOps || []).flatMap((op) => [
          { click: tickBox(op.campus), keep: true, unless: () => !!tickBox(op.campus)() && tickBox(op.campus)().checked === (op.op === "tick"), label: `${op.op} a campus` },
          { hold: 0.4, short: 0.3 },
        ]),
        { figures: true },
        { click: '[data-mode="h2h"]', unless: () => selected(q('[data-mode="h2h"]')), label: "Head to head" },
        { wait: '[data-tour="compare-h2h-grid"] [data-campus]', count: cols.length, label: "head to head columns" },
        { say: "s12b" },
        // Who leads on what: one figure after the other, each with the name of its campus, all the columns in view.
        { scroll: '[data-tour="compare-h2h-grid"]', block: "start", force: true },
        { spot: [colName(leadA), metricOf(leadA, "Approved")], pad: 6, view: { max: 1.22 } },
        { phrase: leadB === leadA ? "released" : sayC(leadB), frac: 0.42, spot: [colName(leadB), metricOf(leadB, "Released")], pad: 6, view: { max: 1.22 } },
        { figures: true },
        ...(staffed ? [
          { word: "each", frac: 0.6 },
          { scroll: () => h2hCol(staffed)?.querySelector('[data-tour="h2h-pms"]'), block: "center", force: true },
          { spot: [() => h2hCol(staffed)?.querySelector('[data-tour="h2h-pms"]')] },
        ] : []),
      ],
    },

    // ── 13 · Assign PM (preview, then Cancel) ───────────────────────────────────────────────────
    {
      n: 13, chapter: 4, page: "camp", lines: ["s13"], extra: 0.4,
      setup: compareSetup,
      beats: [
        { say: "s13" },
        ...(assign.campus && cols.includes(assign.campus) ? [
          { after: 0.3, click: () => h2hCol(assign.campus)?.querySelector('[data-tour="h2h-open"]'), turn: "camp", under: true, label: "Open on the campus" },
        ] : assign.campus ? [
          { click: '[data-view="sites"]', unless: () => selected(q('[data-view="sites"]')), label: "Sites view" },
          { pick: '[data-tour="sites-campus"]', option: `[role="listbox"] [role="option"]${attr("data-value", assign.campus)}`,
            unless: () => hasText(q('[data-tour="sites-campus"]'), assign.campus), label: "Sites campus" },
        ] : []),
        { test: () => selected(q('[data-view="sites"]')) && hasText(q('[data-tour="sites-campus"]'), assign.campus || "")
            && !!q('[data-tour="assign-pm"]') && !q('[data-tour="assign-pm"]').disabled, label: "sites view" },
        // The Sites view keeps the page's scroll from head to head: bring the campus and Assign PM into view.
        { scroll: '[data-tour="sites-campus"]', block: "center", instant: true },
        { shows: true },
        { spot: [{ union: '[data-tour="sites-campus"], [data-tour="assign-pm"]' }] },
        { word: "preview", frac: 0.4, click: '[data-tour="assign-pm"]', unless: () => !!q('[data-tour="bulk-preview"]'), label: "Assign PM" },
        { wait: '[data-tour="bulk-preview"]', label: "assign preview" },
        { spot: [{ union: () => { const p = q('[data-tour="bulk-preview"]'); return p ? Array.from(p.children).slice(1, 3) : []; } }], ring: true, pad: 6 },
        { endLine: true },
        { spot: null },
        { click: () => { const box = q('[data-tour="bulk-preview"]')?.closest('[role="dialog"]'); return box ? Array.from(box.querySelectorAll("button")).find((b) => /^\s*Cancel\s*$/.test(b.textContent || "")) : null; }, label: "Cancel" },
        { wait: '[data-tour="bulk-preview"]', gone: true, label: "dialog closed" },
      ],
    },

    // ── 14 · User Management ────────────────────────────────────────────────────────────────────
    {
      n: 14, chapter: 4, page: "users", lines: ["s14"],
      beats: [
        { say: "s14" },
        { do: "revealNav", arg: "users" },
        { nav: "users", ready: '[data-tour="users-table"]' },
        { wait: '[data-tour="users-header"]', text: "user", label: "users header" },
        { spot: ['[data-tour="users-header"] h2'], fit: true, pad: 12 },
        // The Role column, never the rows of test accounts.
        { word: "each", frac: 0.35, scroll: '[data-tour="users-table"]', block: "start", force: true },
        { spot: () => roleColumn(testNames) },
        ...(row ? [
          { phrase: pmSay, frac: 0.6, ifWord: true, scroll: userTr, block: "center" },
          { phrase: pmSay, frac: 0.6, ifWord: true, spot: [`${userTr} td[data-col="fullname"]`, `${userTr} td[data-col="assigned"]`], pad: 4 },
        ] : []),
      ],
    },

    // ── 15 · Updates ────────────────────────────────────────────────────────────────────────────
    {
      n: 15, chapter: 5, page: "upd", lines: ["s15"],
      beats: [
        { say: "s15" },
        { do: "revealNav", arg: "upd" },
        // The page comes into view with a conversation already open: its first view counts whom a reply is awaited from.
        { nav: "upd", ready: '[data-tour="updates-list"]', under: true },
        { click: '[data-tour="updates-tab-all"]', unless: () => selected(q('[data-tour="updates-tab-all"]')), label: "All Projects" },
        ...(updRow ? [
          { wait: updRow, label: "the thread in the list" },
          { click: updRow, unless: () => !!q(attr("data-comment", upd.lastCommentId)), label: "thread row" },
          { wait: attr("data-comment", upd.lastCommentId), label: "its newest message" },
          { shows: true },
          { spot: [updRow], view: { near: 1.6 } },
        ] : [{ shows: true }]),
        ...(upd.variant === "pm" ? [
          { word: "here", frac: 0.42 },
          { scroll: attr("data-comment", upd.lastCommentId), block: "center" },
          { spot: [attr("data-comment", upd.lastCommentId)], view: { near: 1.5 } },
        ] : updRow ? [] : [
          { spot: ['[data-tour="updates-list"]'] },
        ]),
      ],
    },

    // ── 16 · Past Projects ──────────────────────────────────────────────────────────────────────
    {
      n: 16, chapter: 5, page: "past", lines: ["s16"],
      beats: [
        { say: "s16" },
        { do: "revealNav", arg: "past" },
        // The page opens on its list, at one that stands well (the one opened next, when there is one), not on the cards of what is still open.
        { nav: "past", ready: '[data-tour="past-cards"]', ...(past.show ? { place: groupOf(attr("data-past", past.show)), block: "start" } : {}) },
        { wait: '[data-card="still-open"]', label: "still open card" },
        ...(past.show ? [{ wait: attr("data-past", past.show), label: "the past project row" }, { spot: [attr("data-past", past.show)], pad: 4 }] : []),
        ...(past.variant === "thread" ? [
          { word: "open", frac: 0.55, when: (a) => !a.plain("s16") }, { when: (a) => !a.plain("s16"), figures: true },
          { when: (a) => !a.plain("s16"), click: attr("data-past", past.id), unless: () => !!q('[data-tour="past-thread"]'), turn: "past", under: true, label: "past project row" },
          { when: (a) => !a.plain("s16"), wait: `[data-tour="past-thread"] ${attr("data-msg", past.lastMessageId)}`, label: "follow-up thread" },
          { when: (a) => !a.plain("s16"), scroll: attr("data-msg", past.lastMessageId), block: "center", instant: true },
          { when: (a) => !a.plain("s16"), shows: true },
          // The manager's newest message: its bubble.
          { when: (a) => !a.plain("s16"), spot: [`${attr("data-msg", past.lastMessageId)} > div`], pad: 10, view: { near: 1.9 } },
        ] : []),
      ],
    },

    // ── 17 · Gallery ────────────────────────────────────────────────────────────────────────────
    {
      n: 17, chapter: 5, page: "photowall", lines: ["s17"],
      beats: [
        { say: "s17" },
        { do: "revealNav", arg: "photowall" },
        // The newest photo fills the window; then the camera glides along the wall to the one that is named.
        { nav: "photowall", ready: () => (gal.total ? galleryLoaded(named) && q("[data-gallery-feature]") : q('[data-tour="gallery-count"]')) || null, ...(gal.total && !far ? { from: { fill: "[data-gallery-feature]", left: true } } : null) },
        ...(far ? [
          { pick: '[data-tour="gallery-campus"]', option: `[role="listbox"] [role="option"]${attr("data-value", gal.campus)}`,
            unless: () => hasText(q('[data-tour="gallery-campus"]'), gal.campus), label: "gallery campus" },
          { test: () => /\d+ of \d+/.test(textOf(q('[data-tour="gallery-count"]'))), label: "filtered count" },
        ] : []),
        ...(gal.total > 0 ? [
          { test: () => galleryLoaded(named), label: "gallery pictures", timeout: 8 },
          ...(named ? [
            { travel: () => (q(named)?.matches("[data-gallery-feature]") ? [{ fill: "[data-gallery-feature]", left: true, word: "site", plus: 0.6 }, { on: named, zoom: 1.12, word: "here", plus: 1.6 }]
              : [{ fill: "[data-gallery-feature]", left: true, word: "site", plus: 0.2 }, { on: named, fit: 0.8, scroll: named, word: "here", plus: 1 }]) },
            { word: "here", frac: 0.9, plus: 0.4, ifWord: true, spot: [named], view: "stay" },
          ] : [
            { travel: [{ fill: "[data-gallery-feature]", left: true, s: 1.9 }, { whole: true, end: 1 }] },
          ]),
          { figures: true },
          { endLine: true },
          { hold: 1.1, short: 1.1 },
        ] : [
          { spot: ['[data-tour="gallery-count"]'] },
        ]),
      ],
    },

    // ── 18 · Monthly Report ─────────────────────────────────────────────────────────────────────
    {
      n: 18, chapter: 6, page: "reports", lines: ["s18"],
      beats: [
        { say: "s18" },
        { do: "revealNav", arg: "reports" },
        { nav: "reports", ready: rep.id ? attr("data-report", rep.id) : "[data-report]" },
        { spot: [{ union: () => (rep.id ? texts(q(attr("data-report", rep.id)), 260) : qa("[data-report]")) }], fit: true, pad: 12 },
        ...(rep.id && ["published", "draft"].includes(rep.variant) ? [
          { figures: true },   // the month is named beside its report in the list
          { word: "report", frac: 0.4, plus: 0.2,
            click: attr("data-report", rep.id), unless: () => !!q('[data-tour="report-viewer"]'), turn: "reports", under: true, label: "the report" },
          { wait: '[data-tour="report-viewer"]', label: "the report viewer" },
          { mini: true },
          { shows: true },   // the whole page first; then its cover, and what sends it on its way
          { word: rep.variant, frac: 0.65, spot: ['[data-tour="report-head"]'], view: { max: 1.5 } },
          { word: "share", when: () => rep.variant === "published", ifWord: true, spot: [{ union: () => qa('[data-tour="report-toolbar"] button').filter((b) => /^(Recipients|Email report|Save as PDF)$/.test(b.getAttribute("aria-label") || "")) }], pad: 6 },
          { after: 7.0, when: (a) => !a.plain("s18") },
          { hold: 1.0, short: 1.0, when: (a) => a.plain("s18") },
          { endLine: true },
          { spot: null },
          { click: '[data-tour="report-back"]', label: "Back" },
          { wait: '[data-tour="report-viewer"]', gone: true, label: "report closed" },
          { mini: false },
        ] : []),
      ],
    },

    // ── 19 · Team & About ───────────────────────────────────────────────────────────────────────
    {
      n: 19, chapter: 6, page: "team", lines: ["s19"],
      beats: [
        { say: "s19" },
        { do: "revealNav", arg: "team" },
        { nav: "team", ready: '[data-tour="team-org"]', place: '[data-tour="team-org"]' },
        // The people first; then the office's own address.
        { spot: [{ union: () => qa('[data-tour="team-org"] [data-member]').slice(0, 2) }], pad: 10 },
        { word: "it", frac: 0.6, scroll: '[data-tour="team-contact"]', block: "center" },
        { spot: ['[data-tour="team-contact"]'] },
      ],
    },

    // ── 20 · Closing ────────────────────────────────────────────────────────────────────────────
    { n: 20, chapter: 6, page: null, lines: ["c1"], closing: true, beats: [{ say: "c1" }] },
  ];

  // The packs' scenes, then everything in playing order.
  const H = { q, qa, one, attr, NAV, hasText, textOf, texts, selected, widen, navInView, sayText, sayInt, sayC, sayName, plan: P, meta, story, storyOpen, openStory, openProject };
  for (const p of PACKS) {
    const mine = P[p.key];
    if (mine && p.steps && byId.has(p.lines[0].id)) scenes.push({ n: p.scene, lines: p.lines.map((l) => l.id), ...(mine.skip ? { page: null, beats: [] } : p.steps(H, mine)) });
  }
  const by = orderOf(P); scenes.sort((a, b) => by(a.n, b.n));

  for (const sc of scenes) {
    if (!sc.closing && skipOf(sc.lines)) { sc.skip = true; sc.skipReason = "the data has nothing for it to show"; }
    sc.setup ||= [];
  }
  return scenes;
}

/** The Role cells of the first run of rows that are not test accounts, as one lit area. */
function roleColumn(testNames) {
  const run = []; for (const r of qa('[data-tour="users-table"] tr[data-user]')) if (!testNames.has(r.getAttribute("data-user"))) { if (run.push(r) > 5) break; } else if (run.length > 2) break; else run.length = 0;
  return run.length ? [{ union: () => run.map((r) => r.querySelector('td[data-col="role"]')).filter(Boolean) }] : null;
}
/** The group of a list a row stands in, with its heading; the row itself when it stands far down in it. */
const groupOf = (row) => () => { const r = q(row), g = r?.parentElement?.parentElement; return g && r.getBoundingClientRect().top - g.getBoundingClientRect().top < 260 ? g : r; };
/** A timeline row's bar. */
function barOf(row) { const chart = row?.children[1]; return chart ? Array.from(chart.children).find((c) => c.offsetHeight >= 10 && c.offsetHeight <= 22 && c.offsetWidth > 3) || null : null; }
/** The parts of an element that carry its text on the left: its name and what stands under it, without the empty rest of the row. */
function texts(el, wide = 160) { const x = el.getBoundingClientRect().left; return Array.from(el.querySelectorAll("*")).filter((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.data.trim()) && e.getBoundingClientRect().left < x + wide); }
/** The words of a line up to this one, from the last comma or colon on: where its figure begins to be said. */
const clause = (word) => (a) => { const t = String(a.text() || ""), i = t.toLowerCase().search(new RegExp(`\\b${word}\\b`)); return i < 0 ? null : t.slice(Math.max(...[",", ":", ";"].map((c) => t.lastIndexOf(c, i))) + 1, i + word.length).trim(); };
/** The glass of the budget picture and the figures of this year's flow, with the word each is said with. */
const GLASS = "[data-funnel] canvas", FLOW = [["approved", "approved"], ["budget_released", "released"], ["payments_made", "pa(?:id|yments)"]];

/** The Gallery has drawn what will be seen: the first screenful and the pictures around the named one. They load at once, not only when the camera arrives. */
function galleryLoaded(named) {
  const w = window.innerWidth, h = window.innerHeight, all = qa('[data-tour="gallery-grid"] [data-attachment]'), at = named ? all.indexOf(q(named)) : -1;
  const tiles = all.filter((t, i) => { const r = t.getBoundingClientRect(); return (at >= 0 && i >= at - 3 && i <= at + 8) || (r.width > 1 && r.bottom > 0 && r.top < h && r.right > 0 && r.left < w); });
  for (const t of tiles) t.querySelector('img[loading="lazy"]')?.setAttribute("loading", "eager");
  return tiles.length > 0 && tiles.every((t) => { const img = t.querySelector("img"); return img ? img.complete && img.naturalWidth > 0 : !!t.querySelector("video"); });
}

/** Every selector-like hook the scenes rely on (for the readiness self-check and the inventory test). */
export const HOOKS = Object.freeze([
  "[data-nav]", "[data-tab]", '[data-tour="brand"]', '[data-tour="page-title"]', '[data-tour="hero"]', '[data-tour="hero-total"]',
  '[data-tour="hero-cpi-hint"]', '[data-tour="hero-spi-hint"]', '[data-kpi="df_recommended"]', '[data-kpi="budget_released"]',
  '[data-tour="investments-panel"]', '[data-tour="inv-banner"]', "[data-inv]", '[data-tour="inv-register"]',
  '[data-tour="pipeline-stages"]', '[data-kpi="payments_made"]',
  '[data-tour="cf-monthly"]', '[data-tour="cf-peak"]', '[data-tour="projects-search"]', '[data-tour="projects-hero"]',
  '[data-tour="projects-table"]', "tr[data-project-id]", '[data-tour="detail-hero"]', '[data-tour="detail-documents"]',
  '[data-tour="doc-card"][data-file]', '[data-tour="detail-badges"]', '[data-tour="detail-approved"]', "[data-strip]",
  '[data-tour="wbs-header"]', '[data-tour="wbs-empty"]', "[data-wbs-row]", '[data-tour="timeline"]', '[data-tour="timeline-caption"]',
  '[data-tour="timeline-campus"]', '[data-tour="timeline-card"]', '[data-legend="timeline-stages"]', '[data-tour="perf-table"]', 'td[data-col="pct"]',
  'td[data-col="schedule"]', '[data-filter="delayed"]', '[data-tour="risk-header"]', '[data-tour="risk-matrix"]', "[data-cell]",
  '[data-tour="risk-count"]', "[data-risk]", '[data-tour="campus-view"]', "[data-view]", "[data-mode]",
  '[data-tour="compare-summary"]', '[data-tour="compare-table"] tr[data-campus]', '[data-tour="compare-h2h-grid"] [data-campus]',
  "[data-metric]", '[data-tour="h2h-pms"]', '[data-tour="h2h-open"]', '[data-tour="sites-campus"]', '[data-tour="assign-pm"]',
  '[data-tour="bulk-preview"]', '[data-tour="users-header"]', '[data-tour="users-table"] tr[data-user]', 'td[data-col="role"]',
  'td[data-col="assigned"]', '[data-tour="updates-tab-all"]', '[data-tour="updates-list"]', "[data-comment]",
  '[data-tour="past-cards"]', "[data-card]", '[data-tour="past-search"]', "[data-past]", '[data-tour="past-thread"]',
  '[data-tour="past-thread-head"]', "[data-msg]",
  '[data-tour="gallery-campus"]', '[data-tour="gallery-count"]', '[data-tour="gallery-grid"] [data-attachment]', "[data-report]",
  '[data-tour="report-viewer"]', '[data-tour="report-chip"]', '[data-tour="report-head"]', "[data-tile]", '[data-tour="report-toolbar"]',
  '[data-tour="report-back"]', '[data-tour="team-about"]', '[data-tour="team-org"]',
  '[data-tour="team-contact"]',
]);
