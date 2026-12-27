import { Award, Building2, CalendarDays, Layers, MessagesSquare, Palette, Users, Wallet } from "lucide-react";
import { activeTheme } from "./themeBoot.js";
import { LIVING_FOR } from "./living/views.js";
import { choose, find, fire, wait } from "./tour/act.js";

/* ═══════════════════════════════════════════════════════════════════════════
   WHAT THE TOUR ON A COMPUTER SHOWS (rebuilt 27 Dec 2026, PMO)

   In the assistant's voice, two or three short sentences a step. Every step of the earlier tours is here, with the new ones the PMO
   approved. A step is only in the list when it is true for the person: `f` holds what they may open and do (tour/facts.js).

   A step: { id, section, title, body, page, tab, project, at, … }. `at` is what the light stands on, `via` what is pressed on the way,
   `show` what the assistant does there (it returns how to undo it), `shut` closes a window that `via` opened. DeskTour.jsx explains the rest.

   What each person may do, checked against the database rules:
     Senior management reads the whole portfolio and may write on Updates.
     A manager plans tasks, ticks deliverables and answers requests on their own projects; somebody who follows a campus reads there.
     Only the PMO adds documents, photos and figures.
   ═══════════════════════════════════════════════════════════════════════════ */

const keyK = () => (/Mac/.test(navigator.platform || "") ? "Command and K" : "Ctrl and K");

// ── What the assistant does at a step ────────────────────────────────────
// Points at the parts of the budget picture one after the other and rests on what is released. The hook is the same in every look.
const sweepBudget = async (el, live) => {
  const parts = ["su", "df", "approved", "released"].map((k, n) => el.querySelector(`[data-at="f${n}"]`) || el.querySelector(`[data-k="${k}"]`)).filter(Boolean);
  let on = null;
  for (const p of parts) { if (!live()) break; fire.unhover(on); fire.hover(on = p); await wait(p === parts[parts.length - 1] ? 300 : 900); }
  return () => fire.unhover(on);
};
// Presses the stage with the fewest projects, so its short list can be shown whole. The light stays on the path while the sentence is
// read, and only then goes down to the list.
const pressStage = async (el, live, lead, tap) => {
  await wait(2200);
  if (!live()) return;
  const count = (b) => +(b.textContent.match(/\d+/) || [0])[0], stages = [...el.querySelectorAll("[data-stage]")].filter((b) => count(b) > 0);
  const one = stages.sort((a, b) => count(a) - count(b)).find((b) => count(b) > 1) || stages[0];
  if (!one) return;
  await tap(one);
  if (!live()) return;
  fire.click(one);
  await wait(1900);
  if (live()) await lead("#dash-project-list", { top: true });
  return () => { if (find("#dash-project-list")) fire.click(find(`[data-stage="${one.dataset.stage}"]`)); };
};
const CAMPUS = '[data-tour="sites-campus"]';
const pickCampus = async (el, live, lead, tap) => {
  await wait(1100);
  if (!live()) return;
  await tap(find(CAMPUS));
  if (!live()) return;
  const picked = await choose(find(CAMPUS), (o) => live() && o[Math.min(2, o.length - 1)], async (menu) => { await lead(menu, { sheen: false }); await wait(500); const o = [...menu.querySelectorAll('[role="option"]')]; if (live()) await tap(o[Math.min(2, o.length - 1)] || menu); });
  if (live()) await lead("[data-campus-hero]");
  return picked && (() => choose(find(CAMPUS), (o) => o.find((x) => /^all/i.test(x.textContent.trim())) || o[0]));
};
const rankByReleased = async (el, live, lead, tap) => {
  await wait(1300);
  const head = [...el.querySelectorAll("th")].find((h) => /^released/i.test(h.textContent.trim()));
  if (!live() || !head) return;
  await tap(head); if (live()) fire.click(head);
};
const pressRisk = async (el, live, lead, tap) => {
  await wait(1300);
  const n = (b) => +(b.textContent.match(/\d+/) || [0])[0], cell = [...el.querySelectorAll("[data-cell]")].sort((a, b) => n(b) - n(a))[0];
  if (!live() || !cell) return;
  await tap(cell);
  if (!live()) return;
  fire.click(cell);
  return () => { const c = find(`[data-cell="${cell.dataset.cell}"]`); if (c) fire.click(c); };
};
// Points at the first file, so that its arrow for saving shows.
const pointAtFile = async (el, live) => { await wait(900); const file = live() && el.querySelector('[data-tour="doc-card"]'); fire.hover(file || null); return () => fire.unhover(file || null); };
// Reads the first thing, then takes the light on to the second.
const thenTo = (sel, ms = 2600) => async (el, live, lead) => { await wait(ms); if (live()) await lead(sel); };
// Two letters only: from the third the search also asks the paid reader.
const typeTwo = (letters) => async (el, live) => {
  const box = el.querySelector("input");
  el.style.maxHeight = `${innerHeight - el.getBoundingClientRect().top - 226}px`;     // a long answer scrolls inside the window and stays clear of the card
  for (let n = 1; n <= letters.length && live(); n++) { await wait(n === 1 ? 700 : 320); if (live()) fire.type(box, letters.slice(0, n)); }
};
const shutSearch = () => find("[data-smart-search-veil]")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
const twoLetters = (p) => ((p?.name || "").match(/[A-Za-z]{3,}/)?.[0] || "La").slice(0, 2);

// ── The budget picture, named by the look ────────────────────────────────
const BUDGET = {
  funnel: ["The budget, flowing", "It runs from what was requested to what has been paid. The thicker the stream, the larger the amount. Point at any part and it answers."],
  river: ["The budget as a river", "It runs from what was requested to what has been paid. The wider the river, the larger the amount. Point at any part and it answers."],
  vessels: ["The budget in glass", "Five tanks, from what was requested to what has been paid. The sixth, from earlier years, stands apart. Point at any of them and it answers."],
  dial: ["The budget on a dial", "A full turn is everything requested. Each ring turns only as far as that budget has come. Point at any part and it answers."],
  projects: ["Every project, in gold", "The bars run from what was requested to what has been paid. Each flower below is one project, and a larger flower is a larger budget."],
};
const budget = () => BUDGET[LIVING_FOR[activeTheme()]?.key] || BUDGET.funnel;

// ── Steps both tours have ────────────────────────────────────────────────
// A project's header band and its tabs, as one piece. Imperial draws a square gold frame round the band.
const HEAD = { at: ':has(> [data-tour="detail-hero"])', with: ['[data-tour="tab-strip"]'], rad: activeTheme() === "hashiya" ? 3 : 16 };
const looks = (page) => ({ id: "look", section: "Yours", page, at: "[data-theme-chooser-panel]", up: true, live: true, fit: true, deep: 0.6, wait: 8000,
  via: { at: '[data-tour="theme-chooser"]', unless: "[data-theme-chooser-panel]" },
  shut: () => { if (find("[data-theme-chooser-panel]")) fire.click(find('[data-tour="theme-chooser"]')); },
  title: "Your look", body: `Six looks, with the same figures in each. Press the one you like and it stays on this computer.${activeTheme() ? "" : " The sun and moon switch light and dark."}` });
const gallery = (section) => ({ id: "gallery", section, page: "photowall", at: ["[data-gallery-feature]", "[data-gallery-hero]"], with: ["[data-gallery-filters]"], rad: 16,
  title: "The sites in pictures", body: "The newest photos and videos from every site. Choose a campus or a month to see only those." });
const me = (body) => ({ id: "me", section: "Yours", at: '[data-tour="assistant-launcher"]', round: true, grow: 6, home: true, title: "And this is me", body });

// ── Senior management ────────────────────────────────────────────────────
function forGuest(f) {
  const [pic, says] = budget(), p = f.sample;
  return [
    { id: "hero", section: "Budget", page: "cmd", tab: "budgeting", at: '[data-tour="hero"]', show: async (el) => { fire.hover(el); return () => fire.unhover(el); },
      title: "Start here", body: "This is the whole portfolio in one line: what it is worth, and whether it runs to plan. The figures are live." },
    { id: "budget", section: "Budget", page: "cmd", tab: "budgeting", at: ["[data-funnel]", '[data-tour="kpi-strip"] [data-living]', '[data-tour="kpi-strip"]'], until: "[data-money-row]", live: true, show: sweepBudget, title: pic, body: says },
    { id: "tabs", section: "Budget", page: "cmd", at: '[data-tour="tab-strip"]',
      title: "Four ways to look", body: "The CAPEX budget, the investments, where every PDD stands, and how delivery is going." },
    { id: "invest", section: "Budget", page: "cmd", tab: "investments", at: '[data-tour="investments-panel"]', top: true,
      title: "Kept apart", body: "Investment projects are followed apart from CAPEX. Their figures never mix into the totals you just saw." },
    { id: "stages", section: "Budget", page: "cmd", tab: "pipeline", at: '[data-tour="pipeline-stages"]', grow: 10, rad: 14, show: pressStage,
      title: "Where every project stands", body: "Every project is somewhere on this path, from its first document to approval. A stage opens its own list. Watch." },
    { id: "health", section: "Budget", page: "cmd", tab: "execution", at: '[data-tour="health-cards"]',
      title: "Is it on track?", body: "Cost and schedule for the approved projects. Where there is not enough to go on yet, it says so." },

    { id: "table", section: "Projects", page: "proj", at: '[data-tour="projects-table"]', top: true,
      title: "Every project, one table", body: "Any heading sorts the table, and any row opens its project." },
    { id: "filters", section: "Projects", page: "proj", at: '[data-tour="projects-filters"]',
      title: "Narrow it down", body: "Type part of a name, or pick an organisation, a stage or a priority. The filters add up." },
    { id: "campus", section: "Projects", page: "camp", at: "[data-campus-hero]", via: { at: '[data-view="sites"]', unless: "[data-campus-hero]" }, seat: "right", show: pickCampus,
      title: "Campus by campus", body: "Choose one, and every figure on the page counts only that campus. Watch." },
    { id: "compare", section: "Projects", page: "camp", at: '[data-tour="compare-table"]', show: rankByReleased,
      via: [{ at: '[data-view="compare"]', unless: '[data-tour="compare-mode"]' }, { at: '[data-mode="all"]', unless: '[data-tour="compare-table"]' }],
      title: "Campuses side by side", body: "Green is ahead, amber needs attention. Here they are ranked by the budget released; any heading ranks them its own way." },
    { id: "duel", section: "Projects", page: "camp", at: '[data-tour="compare-h2h-grid"]', top: true,
      via: [{ at: '[data-view="compare"]', unless: '[data-tour="compare-mode"]' }, { at: '[data-mode="h2h"]', unless: '[data-mode="h2h"][aria-selected="true"]' }, { at: "[data-pair]", unless: '[data-tour="compare-h2h-grid"]' }],
      title: "Head to head", body: "Put two or three campuses next to each other. The one that leads on a line wears the crown." },
    { id: "value", section: "Projects", page: "perf", at: "[data-perf-hero]",
      title: "Earned value", body: "What the finished work is worth, against the budget released and against the plan. Every project with enough data is below." },
    { id: "risks", section: "Projects", page: "risks", at: '[data-tour="risk-header"]', seat: "foot", show: pressRisk,
      title: "What could go wrong", body: "Every risk on record, most of them from the project charters. Further right is more likely, higher up hurts more. A square opens its risks." },
    { id: "calendar", section: "Projects", page: "schedule", at: '[data-tour="schedule-page"]', top: true,
      title: "When things happen", body: "Every project against the calendar: what overlaps, what comes next, and what has slipped." },

    ...(p ? [
      { id: "project", section: "One project", project: true, tab: "overview", ...HEAD,
        title: "One project, in full", body: "Its stage, priority, progress and budget sit across the top. Each tab below opens one part of its story." },
      ...(f.brief ? [{ id: "brief", section: "One project", project: true, tab: "overview", at: "[data-ai-project-brief]",
        title: "The short version", body: "I have read its record and its papers. Where it stands, what needs attention, and what to ask. A green mark means the PMO has checked it." }] : []),
      { id: "journey", section: "One project", project: true, tab: "timeline", at: '[data-tour="detail-timeline"]', top: true,
        title: "How it got here", body: "The approval journey so far. A date appears once it is recorded." },
      { id: "papers", section: "One project", project: true, tab: "documents", at: '[data-tour="detail-documents"]', top: true, show: pointAtFile,
        title: "The papers", body: "The PDD, the quotations and the approvals. A file opens here, and its arrow saves you a copy." },
      { id: "site", section: "One project", project: true, tab: "sitevisit", at: '[data-tour="detail-sitevisit"]', top: true,
        title: "On site", body: "See the work without the journey: photos and videos from each visit, full screen if you wish." },
    ] : []),

    ...(f.past ? [{ id: "past", section: "Results", page: "past", at: ["[data-past-hero]", "[data-past]"],
      title: "Earlier projects, still open", body: `Projects from earlier years that are not closed yet, with their latest status.${f.viewer ? " You can ask any manager for an update here." : ""}` }] : []),
    { id: "benefits", section: "Results", page: "benefits", at: '[data-br="hero"]',
      title: "What each is meant to bring", body: "Completed projects and the benefit expected from each: revenue, a better student experience, or better care for patients." },
    ...(f.reports ? [{ id: "report", section: "Results", page: "reports", at: ["[data-report-card]", "[data-reports-hero]"],
      title: "Your monthly reports", body: "The PMO shares its monthly report with you here. Open one to read it, or save it as a PDF." }] : []),
    ...(f.all ? [{ id: "years", section: "Results", page: "allprojects", at: "[data-years-picture]",
      title: "Every year, from SAP", body: "All projects of all years, as SAP records them: the budget, what is ordered, what is spent and what is left." }] : []),

    { id: "updates", section: "People", page: "upd", at: '[data-tour="updates-page"]', top: true,
      title: "The conversation", body: "Notes and questions stay with the project they belong to. Open one to read them or to write, and the PMO is told." },
    gallery("People"),
    { id: "team", section: "People", page: "team", at: '[data-tour="team-org"]', top: true, show: thenTo('[data-tour="team-contact"]', 3200),
      title: "The people behind it", body: "Who the PMO is, and how to reach them when you need a person rather than a number." },

    { id: "search", section: "Yours", page: "cmd", at: "[data-smart-search]", seat: "foot", deep: 0.35, wait: 8000, via: { at: '[data-tour="search-open"]', unless: "[data-smart-search]" },
      show: typeTwo(twoLetters(p)), shut: shutSearch,
      title: "Find anything", body: `Press ${keyK()} on any page. Two letters are enough to find a project or a page.` },
    looks("cmd"),
    { ...me("Ask me about a figure, a project, a risk, or why two numbers differ. I answer from the portal's own data."), page: "cmd" },
  ];
}

// ── Project managers ─────────────────────────────────────────────────────
function forManager(f) {
  const own = f.mine;
  return [
    { id: "table", section: "Projects", page: "proj", at: '[data-tour="projects-table"]', top: true,
      title: "The projects you follow", body: "Everything you need for them is here. Press a row to open one." },
    { id: "filters", section: "Projects", page: "proj", at: '[data-tour="projects-filters"]',
      title: "Find one fast", body: "Type in the box under a heading, or pick a stage. Press a heading to sort by it." },

    ...(f.sample ? [
      { id: "project", section: "One project", project: true, tab: "overview", ...HEAD,
        title: own ? "One of yours, opened" : "One project, opened", body: "Its stage, priority, progress and budget sit across the top. Each tab below holds one part of it." },
      { id: "figures", section: "One project", project: true, tab: "financials", at: '[data-tour="detail-financials"]', top: true,
        title: "Financials", body: "Requested, recommended, approved and released, as Finance records them. If a figure looks wrong, tell the PMO." },
      { id: "journey", section: "One project", project: true, tab: "timeline", at: '[data-tour="detail-timeline"]', top: true,
        title: "How far it has come", body: "First the PDD, then the DF, ED and MT reviews, then approval. A date appears once it is recorded." },
      { id: "wbs", section: "One project", project: true, tab: "wbs", at: '[data-tour="detail-wbs"]', top: true,
        ...(own ? { title: "Your main job: the plan", body: "Break the work into tasks with dates, and keep the %\u00a0complete up to date. This is how the PMO sees your progress." }
          : { title: "The plan of the work", body: "The tasks with their dates and %\u00a0complete. The project's own manager keeps it up to date." }) },
      ...(own ? [{ id: "tasks", section: "One project", project: true, tab: "wbs", at: '[data-tour="wbs-actions"]',
        title: "Add your tasks", body: "Begin with Add task, and put smaller tasks under a larger one. Prefer Excel? Download the template, fill it in and import it." }] : []),
      ...(own && f.items ? [{ id: "items", section: "One project", project: true, tab: "deliverables", at: '[data-tour="detail-deliverables"]', top: true,
        title: "Tick what has arrived", body: "When an item is delivered, tick it here. A short note beside it can say more." }] : []),
      { id: "papers", section: "One project", project: true, tab: "documents", at: '[data-tour="detail-documents"]', top: true, show: pointAtFile,
        title: "The papers", body: "The PDD, quotations and approvals. A file opens here, and its arrow saves a copy. Only the PMO adds files, so send new ones to the PMO." },
      { id: "site", section: "One project", project: true, tab: "sitevisit", at: '[data-tour="detail-sitevisit"]', top: true,
        title: "On site", body: "Photos and videos from the site visits. Press one to see it full screen." },
    ] : []),

    { id: "updates", section: "The PMO", page: "upd", at: '[data-tour="updates-page"]', top: true,
      title: "Talk to the PMO", body: "Write progress, problems or questions under the project. The PMO answers here, and it stays on record. New marks what you have not read yet." },
    ...(f.owns ? [{ id: "asked", section: "The PMO", page: "upd", at: ['.upd-row:has([data-asked="waiting"])', '[data-tour="updates-list"]'], form: "update",
      title: "When the PMO asks", body: "A request shows on the project here, and reaches you by email. Say what has arrived and how far the work is, and send." }] : []),
    ...(f.openPast ? [
      { id: "past", section: "The PMO", page: "past", at: "[data-past]", show: thenTo('[data-tour="past-views"]'),
        title: "Your earlier projects", body: "The ones still open from earlier years. Open one to write about it, or use Chat with PMO for all of them at once. The PMO gets it by email too." },
      { id: "status", section: "The PMO", page: "past", at: ["[data-status-ask-note]", '[data-past]:has([data-chip="status-asked"])', "[data-past]"], form: "status",
        title: "When it asks for a status", body: "Open the project, give the %\u00a0completed and say what is left. It takes a minute." }] : []),
    { id: "team", section: "The PMO", page: "team", at: '[data-tour="team-about"]',
      title: "Who we are", body: "The PMO reviews every PDD, follows all CAPEX projects to delivery, and supports you on the way." },
    { id: "contact", section: "The PMO", page: "team", at: '[data-tour="team-contact"]',
      title: "How to reach us", body: "Email, phone and office hours, for when you need a person. For one project, Updates is better: it stays on record." },

    { id: "calendar", section: "Around", page: "schedule", at: '[data-tour="schedule-page"]', top: true,
      title: "Your projects on the calendar", body: "What overlaps, what comes next, and what is late." },
    gallery("Around"),

    { id: "account", section: "Yours", page: "proj", at: '[role="dialog"][aria-label="Your account"]', or: '[data-tour="account-tools"]', wait: 1600,
      via: { at: '[data-tour="account-tools"] [aria-haspopup="dialog"]', unless: '[role="dialog"][aria-label="Your account"]' },
      shut: () => { if (find('[role="dialog"][aria-label="Your account"]')) fire.click(find('[data-tour="account-tools"] [aria-haspopup="dialog"]')); },
      title: "Your account", body: "Change your password here. Where this computer allows it, you can also turn on notifications and sign in with your face or fingerprint." },
    looks("proj"),
    { ...me("Ask me about your projects: a date, a figure, what is overdue. You can take the tour again at any time from the sidebar."), page: "proj" },
  ];
}

export const stepsFor = (f) => (f.manager ? forManager(f) : forGuest(f));

/** The way ahead on the welcome card: one stop for each part. */
export const partsFor = (manager) => (manager ? [
  { name: "Projects", line: "The ones you follow", Icon: Layers },
  { name: "One project", line: "Its plan, papers and photos", Icon: Building2 },
  { name: "The PMO", line: "How to talk to it and answer it", Icon: MessagesSquare },
  { name: "Around", line: "The calendar and the gallery", Icon: CalendarDays },
  { name: "Yours", line: "Your account, your look, and me", Icon: Palette },
] : [
  { name: "Budget", line: "From requested to paid", Icon: Wallet },
  { name: "Projects", line: "Campuses, risks and dates", Icon: Layers },
  { name: "One project", line: "Its story, papers and photos", Icon: Building2 },
  { name: "Results", line: "What the work is meant to bring", Icon: Award },
  { name: "People", line: "The conversation and the team", Icon: Users },
  { name: "Yours", line: "Search, your look, and me", Icon: Palette },
]);

export const questionsFor = (manager) => (manager
  ? ["Which of my projects are overdue?", "What stage are my projects at?", "How much has been released on my projects?"]
  : ["Where do we stand overall?", "Which projects need attention this week?", "Which projects have budget released but no progress?"]);
