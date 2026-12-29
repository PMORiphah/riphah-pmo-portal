// Portfolio demo: what the guided tour says, and where it stands while it says it. Content only: what the assistant does
// at a step is in tour/acts.js, how the light and the card move in tour/DeskTour.jsx.
//
// A step: { id, title, body, you } with title and texts as a string or a function of the facts (tour/facts.js), and
//   hl       part of the two-minute highlights                 role    who the page is opened as (default: the PMO admin)
//   page     the portal page (sidebar id)                      tab     a tab of the dashboard or of the project
//   project  a project: "sample", "changed" (it has a change request) or "bought" (it has purchase requests)
//   at       what the light stands on (a selector, or several, best first)
//   with     what belongs to it and is lit with it             until   where the light stops
//   via      what is pressed on the way: { at, unless }        top     a long thing, shown from its top
//   up       above the portal's own windows                    fit     such a window is made to stand above the card
//   seat     "foot" of the window or "right" under the thing   deep    how dark the page around it is
//   live     the page can be used through the light            home    the assistant flies to its own corner
//   foot     a thing too tall for the window shows its lower part  first   the page is seen by itself before the light comes (ms)
//   act      seconds the assistant is busy there                any     needs nobody in particular
//   lite     what it says and does in the highlights instead
// `you` is the one line for the client: the problem it solves, or how it would be fitted to their organisation.

export const PARTS = [
  { name: "The portfolio", line: "Health, briefing and budget" },
  { name: "Find and update", line: "The register and the search" },
  { name: "One project", line: "From head to foot" },
  { name: "Sites, risks, time", line: "What needs attention, and when" },
  { name: "The assistant", line: "Ask, suggest, decide" },
  { name: "Approve and buy", line: "Proposals, finance system, stock" },
  { name: "Every year", line: "History, benefits, reports" },
  { name: "The team", line: "Tasks, slides and updates" },
  { name: "Who sees what", line: "Manager, management, records" },
  { name: "Make it yours", line: "The look, the name, the logo" },
];
export const CHAPTERS = PARTS.map((p) => p.name);

// The budget is drawn differently in every look (the portal's src/living/views.js).
const BUDGET = {
  funnel: ["The budget, flowing", "From what was requested to what has been paid. The wider the stream, the larger the amount, and every step opens its own list.", "The same budget, flowing"],
  river: ["The budget as a river", "From what was requested to what has been paid. The wider the river, the larger the amount, and every step opens its own list.", "The same budget, now a river"],
  vessels: ["The budget in glass", "Five tanks, from what was requested to what has been paid. The water shows the amount, and every tank opens its own list.", "The same budget, now in glass"],
  dial: ["The budget on a dial", "A full turn is everything requested. Each ring turns only as far as that budget has come, and every ring opens its own list.", "The same budget, now on a dial"],
  projects: ["Every project, in gold", "The bars run from requested to paid. Below, each flower is one project, and a larger flower is a larger budget.", "The same budget, now in gold"],
};
const budget = (c) => BUDGET[c.budget] || BUDGET.funnel;
const HEAD = { at: ':has(> [data-tour="detail-hero"])', with: ['[data-tour="tab-strip"]'], rad: 16 };

const S = (chapter, step) => ({ chapter, ...step });
export const STEPS = [
  // 1 · The portfolio
  S(0, { id: "hero", hl: true, page: "cmd", tab: "budgeting", at: '[data-tour="hero"]', live: true, act: 3,
    title: "The whole portfolio, at a glance", body: (c) => `${c.n} projects in one banner: are they healthy, are they on time, and how much budget is planned.`,
    you: "The answer is on the screen before anyone asks the question." }),
  S(0, { id: "briefing", page: "cmd", tab: "budgeting", at: "[data-ai-briefing]", act: 7,
    title: "A briefing every morning", body: "I read what has changed and write the day's briefing: what moved, what is late, and what needs a decision.",
    you: "You start the day informed, without opening ten files." }),
  S(0, { id: "budget", hl: true, page: "cmd", tab: "budgeting", at: ["[data-funnel]", '[data-tour="kpi-strip"] [data-living]', '[data-tour="kpi-strip"]'], until: "[data-money-row]", live: true, act: 6,
    title: (c) => budget(c)[0], body: (c) => budget(c)[1],
    you: "Your own approval steps take these places." }),
  S(0, { id: "payments", page: "cmd", tab: "budgeting", at: '[role="dialog"]:has([data-pay="window"])', via: { at: '[data-kpi="payments_made"]', unless: '[data-pay="window"]' }, up: true, fit: true, deep: 0.7, act: 3,
    title: "Every payment behind the total", body: "I press Payments made, and there they are: date, payee, tax and net amount, project by project.",
    you: "Finance and the project office read the same figure." }),
  S(0, { id: "stages", page: "cmd", tab: "pipeline", at: '[data-tour="pipeline-stages"]', grow: 10, rad: 14, act: 6.5,
    title: "Where each project is waiting", body: "Proposal, reviews, approval, closing. I press one stage, and its projects are listed below.",
    you: "Your stages, with your names for them, in your order." }),
  S(0, { id: "health", page: "cmd", tab: "execution", at: '[data-tour="health-cards"]',
    title: "On time and on budget?", body: "Cost and schedule of every running project, worked out from its own plan and records, never from somebody's opinion.",
    you: "Trouble shows while there is still time to act." }),

  // 2 · Find and update
  S(1, { id: "register", page: "proj", at: '[data-tour="projects-table"]', with: ["[data-projects-toolbar]"], top: true, act: 5,
    title: "Every project in one list", body: (c) => `Filter by site, manager or stage, and the list follows at once. I type “${c.word}”, and only those projects stay.`,
    you: "One list for everybody, instead of a spreadsheet per office." }),
  S(1, { id: "quick", page: "proj", at: "[data-quick-update]", via: { at: "@quick", unless: "[data-quick-update]" }, up: true, fit: true, deep: 0.7, act: 3,
    title: "Updated in seconds", body: "Stage, dates, progress and budget, changed right from the list. Only what you change is saved, and every change is logged.",
    you: "Records stay current when it is this easy." }),
  S(1, { id: "search", page: "proj", at: "[data-smart-search]", via: { at: '[data-tour="search-trigger"]', unless: "[data-smart-search]" }, up: true, deep: 0.6, seat: "foot", act: 6,
    title: (c) => `Find anything with ${c.keys}`, body: (c) => `On any page: projects, documents, proposals and past years in one search. Here I type “${c.find}”.`,
    you: "Nobody has to ask who has that file." }),

  // 3 · One project
  S(2, { id: "project", hl: true, project: "sample", tab: "overview", ...HEAD,
    title: "One project, head to foot", body: "Stage, progress and budget across the top. Behind the tabs: the plan, the papers, the site photos, the risks.",
    you: "Open it in a meeting, and every question has its answer.",
    lite: { body: "Stage, progress and budget across the top. And below, in a few lines I wrote for you: where it stands, and what needs attention.", act: 7 } }),
  S(2, { id: "brief", project: "sample", tab: "overview", at: "[data-ai-project-brief]",
    title: "The short version, written for you", body: "I have read its records and its papers. Where it stands, what needs attention, and what to ask next.",
    you: "One paragraph instead of a folder." }),
  S(2, { id: "plan", project: "sample", tab: "wbs", at: '[data-tour="detail-wbs"]', top: true,
    title: "A plan that adds itself up", body: "Phases, tasks and milestones, planned against actual. Progress adds up from the bottom by itself.",
    you: "Bring your plans from Excel, or start from a template." }),
  S(2, { id: "items", project: "sample", tab: "deliverables", at: '[data-tour="detail-deliverables"]', top: true,
    title: "Ticked off as it arrives", body: "The items and their prices come from the approved proposal. A tick says that one has arrived.",
    you: "What was promised, what came, and what is still missing." }),
  S(2, { id: "change", project: "changed", tab: "pcr", at: ["[data-pcr-reading]", '[data-tour="detail-pcr"]'], top: true,
    title: "Change requests, read for you", body: "The signed form is uploaded as it is. I read the new budget, the reason and the items, and a person confirms.",
    you: "No change of scope stays hidden in an attachment." }),
  S(2, { id: "bought", project: "bought", tab: "prs", at: "[data-prs-tab]", top: true,
    title: "Quotes, side by side", body: "A purchase request from its first day to its release, with each vendor's price and the approved one marked.",
    you: "When an auditor asks why, the answer is one press away." }),
  S(2, { id: "site", hl: true, project: "sample", tab: "sitevisit", at: '[data-tour="detail-sitevisit"]', top: true, act: 5,
    title: "See the site from your desk", body: "Photos and videos from every visit, dated and in order, from the empty room to the finished work.",
    you: "Taken on a phone, kept with the right project." }),

  // 4 · Sites, risks, time
  S(3, { id: "sites", page: "camp", at: '[data-tour="compare-table"]', via: [{ at: '[data-view="compare"]', unless: '[data-tour="compare-mode"]' }, { at: '[data-mode="all"]', unless: '[data-tour="compare-table"]' }], act: 4,
    title: (c) => `${c.sites} sites, side by side`, body: "Budget, progress, risks and late projects of every site in one table. I press a heading, and they rank themselves.",
    you: "Your branches, regions or departments take their place." }),
  S(3, { id: "risks", page: "risks", at: '[data-tour="risk-header"]', seat: "foot", act: 5,
    title: "What could go wrong", body: "Further right is more likely, higher up hurts more. I press a square, and its risks are listed.",
    you: "You talk about the few that matter, not about a long list." }),
  S(3, { id: "cashflow", page: "cashflow", at: '[data-tour="cf-monthly"]', act: 4,
    title: "When the budget is needed", body: "Month by month, what the projects will need, and where the peak is.",
    you: "Finance prepares for the expensive months before they come." }),
  S(3, { id: "calendar", page: "schedule", at: '[data-tour="schedule-page"]', top: true,
    title: "The year on one page", body: "Every project against the calendar, with a line for today: what overlaps, what comes next, what has slipped.",
    you: "Clashes show before people and rooms are booked." }),

  // 5 · The assistant
  S(4, { id: "ask", hl: true, page: "cmd", at: '[data-tour="assistant-launcher"]', round: true, grow: 6, home: true, act: 9,
    title: "Ask me in plain words", body: "This corner is where I live. I answer with the portal's own figures, and name the projects behind them.",
    you: "Here I work inside the page. In your portal, a live AI model answers." }),
  S(4, { id: "studio", page: "aistudio", at: ['[data-ai-inbox] [data-ai-kind="risk"]', "[data-ai-inbox]", "[data-ai-studio] [data-page-hero]"], top: true, act: 4,
    title: "I suggest, people decide", body: "In the background I read documents, photos and records. What I notice waits here for somebody's yes or no.",
    you: "Nothing changes until a person you trust accepts it." }),
  S(4, { id: "enhance", page: "goals", at: '[role="dialog"]:has([data-field="title"])', via: [{ at: '[data-view="goals"]', unless: '[data-page="pmo-tasks"]' }, { at: "@addtask", unless: '[role="dialog"]:has([data-field="title"])' }], up: true, fit: true, deep: 0.7, act: 11,
    title: "A rough note, made clear", body: "Write it quickly and press Enhance. Figures, dates and codes are checked, and stay as they were.",
    you: "Clear writing from everybody in the team." }),

  // 6 · Approve and buy
  S(5, { id: "review", hl: true, page: "review", at: "[data-rev-hero]", act: 10,
    title: "Proposals, checked before you read", body: "Sums, dates, missing papers, the right budget: a new proposal is checked at once, and I add a second reading.",
    you: "Reviewers judge the idea, not the arithmetic." }),
  S(5, { id: "sap", page: "sap", at: '[data-page="sap"] [data-page-hero]', act: 5,
    title: "Compared with your finance system", body: "The portal's figures next to SAP's, project by project. Where they differ, a person decides which one holds.",
    you: "Fitted to the system you have, or to the sheet it exports." }),
  S(5, { id: "stock", page: "inventory", at: '[data-chart="sites"]', act: 3,
    title: "What was bought, and where it is", body: "Every purchase order line: which project, which supplier, what has arrived, and what is still to come.",
    you: "One sheet from your finance system fills all of it." }),

  // 7 · Every year
  S(6, { id: "years", hl: true, page: "allprojects", at: ["[data-years-picture]", '[data-tour="all-hero"]'], foot: true, act: 8,
    title: (c) => `${c.years} years as one river`, body: (c) => `All ${c.all} projects of every year. Each stream is one year, and its width is the budget released. I press one, and its projects follow.`,
    you: "Old files become something you can ask." }),
  S(6, { id: "past", page: "past", at: ["[data-past-hero]", "[data-past]"], act: 4,
    title: "Old projects, not forgotten", body: "What is still open from earlier years: since when, why, and the last word from its manager.",
    you: "Nothing stays open only because nobody asked." }),
  S(6, { id: "benefits", page: "benefits", at: '[data-br="hero"]', act: 3,
    title: "What it was all for", body: "Finished projects, and the benefit expected from each: revenue, a better place to study, better care for patients.",
    you: "What was promised for the budget is followed up, too." }),
  S(6, { id: "report", hl: true, page: "reports", at: '[data-tour="report-summary"]', via: { at: "[data-report-card]", unless: '[data-tour="report-viewer"]' }, with: ['[data-tour="report-head"]'], up: true, deep: 0.8, act: 3,
    title: "The monthly report, ready to read", body: "The portal works out the month, compares it with the last one, and sets the pages. A person reads and publishes it.",
    you: "No more collecting figures the night before the meeting." }),

  // 8 · The team
  S(7, { id: "tasks", page: "goals", at: ["[data-team-strip]", '[data-pt="hero"]'], with: ['[data-pt="hero"]'], via: { at: '[data-view="goals"]', unless: '[data-page="pmo-tasks"]' },
    title: "Who does what this week", body: "The team's own tasks and purchase requests on one board: what is open, what is late, and what was finished.",
    you: "The weekly meeting starts with the facts on the screen." }),
  S(7, { id: "slides", page: "goals", at: '[data-pp="grid"]', via: { at: '[data-view="presentations"]', unless: '[data-page="pmo-presentations"]' }, top: true, act: 3,
    title: "Presentations that play themselves", body: "Board reviews, trainings and showcases live here, and play full screen in the browser.",
    you: "Nobody searches for the latest version of the slides." }),
  S(7, { id: "medals", page: "achievements", at: ['[data-pa="hero"]', '[data-tour="achieve-count"]'], act: 3,
    title: "Good work, on record", body: "What the team delivered, saved or improved, with the date, the value and the people behind it.",
    you: "At the end of the year the list is already written." }),
  S(7, { id: "updates", page: "upd", at: '[data-tour="updates-page"]', top: true, act: 3,
    title: "An update, without chasing", body: "The office presses Ask for an update. The manager gets a short form, and the answer stays with the project.",
    you: "No reminders, no lost mails, no notes from a phone call." }),

  // 9 · Who sees what
  S(8, { id: "people", page: "users", at: ['[data-tour="users-table"]', '[data-tour="users-header"]'], top: true,
    title: "Who may come in", body: "Everybody has a role. A person who is not on the list does not get in, even with a company account.",
    you: "Works with your company sign-in, Google or Microsoft." }),
  S(8, { id: "log", page: "log", at: "[data-log-id]", act: 4,
    title: "Every change, remembered", body: "Who changed what, and when, with the old value next to the new one.",
    you: "When a figure is questioned, its history answers." }),
  S(8, { id: "manager", hl: true, role: "project_manager", page: "proj", at: '[data-tour="projects-table"]', top: true,
    title: "Now as a project manager", body: (c) => `${c.manager} sees only their own projects: the plan to keep up to date, and the questions to answer. Nothing else is shown.`,
    you: "Rights are kept in the database, not only on the screen." }),
  S(8, { id: "answer", role: "project_manager", page: "upd", via: { at: "@asked", unless: "[data-update-form]" }, at: ["[data-update-form]", '[data-tour="updates-thread"]', '[data-tour="updates-page"]'], top: true, act: 3,
    title: "Answered in two minutes", body: "This is the form behind the question: how it goes, how far the work is, and what has arrived. Then Send.",
    you: "Managers spend their time on the site, not on reports." }),
  S(8, { id: "leader", role: "guest", page: "cmd", tab: "budgeting", at: '[data-tour="hero"]', act: 3,
    title: "And as senior management", body: (c) => `${c.leader} reads the whole portfolio, on any day, and cannot change a figure by accident.`,
    you: "The board looks for itself, without waiting for a report." }),

  // 10 · Make it yours
  S(9, { id: "looks", hl: true, at: "[data-theme-chooser-panel]", via: { at: '[data-tour="theme-chooser"]', unless: "[data-theme-chooser-panel]" }, up: true, fit: true, deep: 0.7, any: true, act: 5,
    title: "Six looks, the same figures", body: "Light or dark, calm or full of life. I press one, and the whole portal changes.",
    you: "Everybody chooses their own, on their own screen." }),
  S(9, { id: "changed", hl: true, page: "cmd", tab: "budgeting", first: 1500, at: ["[data-funnel]", '[data-tour="kpi-strip"] [data-living]', '[data-tour="kpi-strip"]'], until: "[data-money-row]", live: true, deep: 0.8, act: 5,
    title: (c) => budget(c)[2], body: "The figures are the ones you saw before. The light, the colours and the way the budget is drawn are new.",
    you: "Your own brand can be the seventh look." }),
  S(9, { id: "yours", hl: true, page: "cmd", at: '[data-demo="customise"]', grow: 4, act: 6,
    title: "Now put your name on it", body: "Your name, your logo, your colours, your currency. Press Apply, and this demo looks like your own portal.",
    you: "It takes a minute, and stays in this browser." }),
];

// ── How long it takes ────────────────────────────────────────────────────
// Stands in for the facts where only the number of words counts.
const LEAN = { n: 1, sites: "Eight", years: "Ten", all: 1, word: "library", find: "library", keys: "Ctrl and K", manager: "Nadia", leader: "Sana", budget: "funnel" };
/** A step's text, for these facts. */
export const said = (s, key, facts = LEAN) => { const v = s[key]; return typeof v === "function" ? v(facts) : v || ""; };
const words = (s, facts) => ["title", "body", "you"].reduce((n, k) => n + said(s, k, facts).split(/\s+/).length, 0);
/** Seconds a step stays: a relaxed reading pace, and never less than the assistant needs there. */
export const stepSeconds = (s, facts) => Math.max(6.5, words(s, facts) / 4.1 + 1.2, (s.act || 0) + 2.4);
const WALK = 2.2;       // the light's way from one step to the next, with the pages that open in between (measured: tests/tour.mjs --play)
const minutes = (list) => Math.max(1, Math.round(list.reduce((n, s) => n + stepSeconds(s) + WALK, 0) / 60));
export const HIGHLIGHTS = STEPS.filter((s) => s.hl);
export const totalMinutes = () => minutes(STEPS);
export const highlightMinutes = () => minutes(HIGHLIGHTS);
export const chapterMinutes = (k) => minutes(STEPS.filter((s) => s.chapter === k));
