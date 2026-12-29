// Questions about the portal and about this demo, not about its data: how do I …, where do I find …, what can a … do, is this real,
// who made it, can I have it. The answers are written here; which one fits is found by the words of the question.
import { ASKS_ME, bullets, countOf, lowWords, ownWords, tableOf, upperFirst } from "./say.js";
import { page } from "./facts.js";

/** The author of the demo and the one address that leaves it (also in demoShell.jsx and brand.mjs). */
export const OWNER = "Abdullah Azhar", OWNER_URL = "https://www.upwork.com/freelancers/~015400e3035d103eb3";
const LINK = `[${OWNER} on Upwork](${OWNER_URL})`;

// ── the pages ──
/** who: a = everybody, s = PMO and senior management, p = PMO only, m = PMO and managers with such projects. */
export const PAGES = [
  { id: "cmd", who: "s", name: () => "Capex Dashboard", re: / (dashboard|home page|start page|funnel|money cards|kpi|kpis|capex dashboard) /, what: () => "the whole budget from request to payment, the approvals pipeline, investments and project health" },
  { id: "proj", who: "a", name: () => "Projects", re: / (project list|projects page|project register|project page|list of projects|register) /, what: () => "every project with its stage, budget, progress and dates; one click opens the project" },
  { id: "camp", who: "s", name: () => ownWords().sites, re: / (campus|campuses|site page|sites page|site comparison|compare sites|compare campuses|regions|branches|plants) /, what: (w) => `each ${w.site} with its projects and figures, and all ${w.sites} side by side under Compare` },
  { id: "perf", who: "s", name: () => "Performance", re: / (performance|earned value|cpi|spi) /, what: () => "earned value: whether the running projects are on time and inside their budget" },
  { id: "risks", who: "s", name: () => "Risk Register", re: / (risk register|risks page|risk matrix|heat map|heatmap|risk) /, what: () => "every risk with its level, its owner and what is done about it" },
  { id: "cashflow", who: "p", name: () => "Project Cashflows", re: / (cash ?flows?|cash flow|cash flows|cash plan|spending plan) /, what: () => "the planned spending month by month, for the year and for each project" },
  { id: "schedule", who: "a", name: () => "Timeline & Schedule", re: / (timeline|schedule|gantt|calendar|bar chart) /, what: () => "all projects as bars on one calendar, planned against actual" },
  { id: "past", who: "m", name: () => "Open Past Projects", re: / (past projects|open past projects|previous projects|earlier projects|old projects) /, what: () => "projects of earlier years that are still open, with a conversation and a status for each" },
  { id: "allprojects", who: "s", name: () => "All Projects", re: / (all projects|all years|history|archive|every year) /, what: () => "every project of every financial year from SAP, as a river of years, a list and tables" },
  { id: "inventory", who: "p", name: () => "Inventory", re: / (inventory|orders|purchase orders|suppliers|stock) /, what: () => "every item ordered: supplier, project, amount and whether it has arrived" },
  { id: "benefits", who: "s", name: () => "Benefits Realization", re: / (benefits|benefits realization|benefits realisation|revenue) /, what: () => "what finished projects are expected to bring, and what is reported so far" },
  { id: "reports", who: "s", name: () => "Monthly Report", re: / (monthly report|board report|reports page|management report) /, what: () => "the report for the Board: figures of the month, compared with the month before, ready to print" },
  { id: "upd", who: "a", name: () => "Updates", re: / (updates page|updates|comments|messages|conversation|conversations|chat|thread|threads) /, what: () => "the conversation of every project: posts, questions, update requests and their answers" },
  { id: "photowall", who: "a", name: () => "Gallery", re: / (gallery|photo wall|photos|pictures|videos) /, what: () => "the photos and videos of the site visits" },
  { id: "team", who: "a", name: () => "Team & About", re: / (team page|about page|contact page|team and about) /, what: (w) => `who works in the ${w.office}, and how to reach it` },
  { id: "achievements", who: "p", name: () => "PMO Achievements", re: / (achievements|achievements page|successes) /, what: (w) => `what the ${w.office} achieved, with the date, the people and the value` },
  { id: "goals", who: "p", name: () => "PMO Workspace", re: / (workspace|tasks|goals|task board|to do|presentations|pending prs|prs) /, what: () => "the team's tasks, pending purchase requests and presentations" },
  { id: "aistudio", who: "p", name: () => "AI Studio", re: / (ai studio|suggestions|ai page|artificial intelligence) /, what: () => "suggestions the assistant prepared from documents, photos and figures; a person accepts or dismisses each one" },
  { id: "review", who: "p", name: () => "PMO Review", re: / (pmo review|review page|proposals page|proposals|review) /, what: () => "new project proposals with automatic checks, the cost table, files and the approval history" },
  { id: "sap", who: "p", name: () => "SAP Check", re: / (sap check|sap page|sap) /, what: () => "the figures of SAP beside the portal's, with every difference" },
  { id: "users", who: "p", name: () => "User Management", re: / (user management|users page|users|accounts|permissions|access rights) /, what: () => "who may sign in, in which role and for which projects" },
  { id: "log", who: "p", name: () => "Activity Log", re: / (activity log|audit trail|audit log|change log|who changed|history of changes) /, what: () => "every change: who, what, when, and the value before" },
  { id: "set", who: "p", name: () => "Settings", re: / (settings|settings page|configuration|preferences|thresholds) /, what: () => "the financial year, the limits for CPI and SPI, the dashboard texts and the appearance" },
];
/** The pages a person has in the menu. */
export const pagesFor = (v) => PAGES.filter((p) => p.who === "a" || (p.who === "s" && !v.isManager) || (p.who === "p" && v.isPmo) || (p.who === "m" && (v.isPmo || v.past.length > 0)))
  .filter((p) => p.id !== "allprojects" || v.sap.length > 0).filter((p) => p.id !== "reports" || v.isPmo || v.rows("board_reports").length > 0);

// ── how to do things ──
// obj: what it is about (needed), act: what is done with it, n: how sure the object alone is. Texts per role: pmo, pm (project
// manager), sm (senior management); `all` when they are the same. A role without a text gets `else`.
const NOT_MAILED = "In this demo nothing is e-mailed.";
const HOW = [
  { id: "payment", obj: / (payment|payments|invoice|invoices|bill|bills|pay|paid) /, act: / (add|enter|record|book|register|make|put|log|new|do|create) /, page: "proj",
    pmo: () => "On **Projects**, press the lightning sign (**Quick update**) in the project's row and choose **Add a payment**: the date, the amount before tax, the tax, who was paid and what for. Payments made on the project and on the dashboard follow by themselves, after tax.",
    else: (w) => `Payments are entered by the ${w.office}. You see what was paid in the project, tab **Financials**.`, next: ["Who received the most?", "What was the largest payment?"] },
  { id: "newproject", obj: / (project|projects) /, act: / (add|create|new|start|register|make|enter|open a new|set up) /, n: 0.6, page: "proj",
    pmo: () => "On **Projects**, press **New project**. Type the name and pick the rest from lists; the portal suggests what is usual for the cost centre. A whole list comes in from Excel with **Import**, and an approved proposal becomes a project on **PMO Review** without typing it again.",
    else: (w) => `New projects are added by the ${w.office}, usually from an approved proposal.`, next: ["Which proposals are waiting for a decision?", "How do I import projects from Excel?"] },
  { id: "editproject", obj: / (stage|stages|progress|percentage|percent|complete|figures|amount|amounts|budget|released|dates|date|details|name|project|projects) /, act: / (change|changes|edit|update|updates|move|set|correct|fix|adjust|modify|raise|increase|reduce) /, n: 0.7, page: "proj",
    pmo: () => "On **Projects**, press the lightning sign in the project's row: **Quick update** holds the stage, the progress, the approved and released amounts and the payments. The pencil beside it opens everything else. Every change is kept in the Activity Log, with the value before.",
    pm: (w) => `Your progress goes in through the project: tab **Work plan** for the tasks, tab **Deliverables** for what has arrived, and **Updates** to tell the ${w.office} how it stands. Budget, dates and stage are changed by the ${w.office}.`,
    else: (w) => `Your view is for reading: figures, dates and stages are changed by the ${w.office}. You can ask or comment on **Updates**.`, next: ["What changed this week?", "What can a project manager do here?"] },
  { id: "manager", obj: / (manager|managers|lead|leads|engineer|engineers|pm|pms) /, act: / (assign|add|change|replace|set|give|appoint|choose|put|swap|new) /, page: "camp",
    pmo: (w) => `Open the project and look at **People Responsible**: **Change PM** replaces the ${w.manager}, **Add another PM** puts a second one beside them. For a whole ${w.site} at once, use **Assign PM** on the page ${ownWords().sites}.`,
    else: (w) => `Managers are assigned by the ${w.office}.`, next: ["Which projects have no manager?", "Who manages the most projects?"] },
  { id: "photo", obj: / (photo|photos|picture|pictures|image|images|video|videos|site visit) /, act: / (add|upload|put|attach|send|share|post|save) /, page: "photowall",
    pmo: () => "Open the project, tab **Site Visit**, and press **Upload photos or video**. They also appear in the Gallery.",
    else: (w) => `Photos and videos are added by the ${w.office}. You see them in the project, tab **Site Visit**, and in the Gallery.`, next: ["Show recent site photos"] },
  { id: "document", obj: / (document|documents|file|files|pdf|quotation|quotations|drawing|drawings|attachment|attachments|charter|contract) /, act: / (add|upload|put|attach|send|share|save|store) /, page: "proj",
    pmo: () => "Open the project, tab **Documents**, choose the kind of document and press **Upload**, or drop the files there. The assistant can read them afterwards and answer from them.",
    else: (w) => `Documents are added by the ${w.office}. You can open them in the project, tab **Documents**.`, next: ["What do the latest documents say?"] },
  { id: "askstatus", obj: / (status) /, act: / (ask|request|get|chase|remind|want|collect) /, page: "past",
    pmo: () => `On **Open Past Projects**, open a project and press **Ask status**, or ask for all open projects of one manager at once and untick those that need no question. The answer comes back as a percentage with a reason. ${NOT_MAILED}`,
    pm: () => "When a status is asked for, the past project shows a small form: how far it is, in percent, and why it is still open. Fill it in and press send.",
    sm: () => `On **Open Past Projects**, open a project and press **Ask status**. The answer comes back as a percentage with a reason. ${NOT_MAILED}`,
    else: () => "", next: ["Which past projects are still open?"] },
  { id: "askupdate", obj: / (update|updates|report back|reminder|reminders|chaser) /, act: / (ask|request|get|chase|remind|want|send|collect) /, page: "upd",
    pmo: () => `On **Updates**, open the project's thread and press **Ask update**. You see the message first and can add a note, or let the assistant draft one. The manager answers with a short form: how it stands, the progress, every item and what was done. ${NOT_MAILED}`,
    pm: (w) => `When the ${w.office} asks for an update, the form is in the project's thread on **Updates**: how it stands, the progress in percent, what has happened to every item, and a few sentences. Press **Send update** when it is ready.`,
    sm: () => `On **Updates**, open the project's thread and write your question at the bottom. ${NOT_MAILED}`, next: ["What changed this week?"] },
  { id: "answer", obj: / (update request|request|requests|update|status request) /, act: / (answer|reply|respond|send|fill|give|complete|submit) /, page: "upd",
    pmo: () => "Requests go to the managers and come back as an update card in the project's thread on **Updates**. **Use this %** takes the reported progress over into the project.",
    pm: (w) => `Open **Updates** and pick the project the ${w.office} asked about. The form is in the thread: how it stands, the progress in percent, what has happened to every item, and a few sentences on what was done. Press **Send update** when it is ready.`,
    sm: () => "Requests are answered by the project managers. Their answers stand in the project's thread on **Updates**.", next: ["What do I have to do today?"] },
  { id: "comment", obj: / (comment|comments|message|messages|post|question|note|reply) /, act: / (add|write|post|send|leave|put|ask|make|reply|answer) /, n: 0.9, page: "upd",
    all: () => `On **Updates**, open the project's thread and write at the bottom. Everyone who may see the project can read it. ${NOT_MAILED}`, next: ["What changed this week?"] },
  { id: "risk", obj: / (risk|risks) /, act: / (add|create|enter|record|register|new|report|log|edit|change|close) /, page: "risks",
    pmo: () => "On **Risk Register**, press **Add Risk**: the project, what could happen, how likely and how serious it is, and what is done about it. The level follows from the two answers. The assistant can draft one from the project's own data; you check it before it is saved.",
    else: (w) => `Risks are kept by the ${w.office}. ${"Write what worries you on **Updates**, in the project's thread."}`, next: ["Which projects have high risks?"] },
  { id: "lesson", obj: / (lesson|lessons) /, act: / (add|create|write|enter|record|new|register|draft) /, page: "proj",
    pmo: () => "Open the project, tab **Lessons/Benefits**, and press **Add Lesson**. **Draft from project** writes a first version from what the portal holds; nothing is saved until you press Add Lesson.",
    else: (w) => `Lessons learned are kept by the ${w.office}.`, next: ["What lessons have we learned?"] },
  { id: "benefit", obj: / (benefit|benefits|revenue) /, act: / (add|create|write|enter|record|new|register|report|edit) /, page: "benefits",
    pmo: () => "On **Benefits Realization**, press **Add** in the section it belongs to: revenue, student experience or patient experience. The pencil on a card enters the budget and the revenue that was reported. A project's own results go into its tab **Lessons/Benefits**.",
    else: (w) => `Benefits are kept by the ${w.office}.`, next: ["Which benefits do we expect?"] },
  { id: "report", obj: / (monthly report|board report|month end report|management report|report) /, act: / (make|create|write|build|prepare|start|publish|share|send|print|generate|new|do) /, page: "reports",
    pmo: () => `On **Monthly Report**, press **New report** and pick the month. The portal works out every figure and compares it with the month before; you add a short note, or let the assistant draft it. **Publish** shares it with the people you tick, and **Save as PDF** gives the printed version. ${NOT_MAILED}`,
    else: (w) => `The monthly report is prepared by the ${w.office}. When one is shared with you, it opens at your next sign-in and stays on the page Monthly Report.`, next: ["What does the last monthly report say?"] },
  { id: "import", obj: / (excel|spreadsheet|csv|import|xlsx|sheet) /, act: / (import|upload|load|bring|add|put|from|use|own|try) /, page: "proj",
    pmo: () => "On **Projects**, press **Import** and drop an Excel or CSV file. The portal finds the columns by their headings, shows what it understood and saves nothing until you confirm. **Template** gives you the list in the right form. You can try it here with a list of your own: it stays in this browser.",
    else: (w) => `Lists are imported by the ${w.office}. You can download what you see as Excel.`, next: ["How do I export to Excel?", "Is this real data?"] },
  { id: "export", obj: / (excel|spreadsheet|csv|pdf|export|download|print|printout) /, act: / (export|download|save|print|get|send|out|to) /, page: "proj",
    pmo: () => "**Projects** has **Export** for the list as you filtered it and **Status report** for one workbook with everything. Inventory, All Projects, Open Past Projects and the comparison of sites have their own download. The monthly report is saved as a PDF.",
    else: () => "**Projects** has **Export**: it saves the list as you see it, with your filters, as an Excel file. The Monthly Report can be saved as a PDF.", next: ["How do I import projects from Excel?"] },
  { id: "sapimport", obj: / (sap sheet|sap file|sap export|inventory sheet|orders|inventory) /, act: / (import|upload|load|update|refresh|bring) /, page: "inventory",
    pmo: () => "On **Inventory**, press **Import SAP sheet** and choose the export of purchase orders. The portal compares it line by line and shows what is new, what changed and what is missing before anything is saved.",
    else: (w) => `The inventory is kept by the ${w.office}.`, next: ["Which orders have not arrived?"] },
  { id: "sapfigure", obj: / (sap|sap figure|difference|differences) /, act: / (use|take|correct|fix|update|copy|sync|refresh|adjust|solve) /, page: "sap",
    pmo: () => "**SAP Check** puts SAP's figures beside the portal's. Where they differ, **Use SAP figure** takes the SAP amount over into the project; nothing changes by itself.",
    else: (w) => `Differences with SAP are settled by the ${w.office}.`, next: ["Where do SAP and the portal differ?"] },
  { id: "password", obj: / (password|passwords|passcode|passkey|sign in|signin|login|log in) /, act: / (change|set|reset|forgot|forget|new|lost|update|use) /, page: "",
    all: () => "Your account settings are at the bottom of the side menu, beside your name: password, notifications and a passkey for this device. In this demo there is no real sign-in: you change the role in the bar above the portal.", next: ["What can a project manager do here?"] },
  { id: "theme", obj: / (theme|themes|dark|dark mode|light mode|light|colour|colours|color|colors|look|looks|design|appearance|background|skin) /, act: / (change|set|switch|use|make|turn|pick|choose|different|other|get|have) /, page: "",
    all: () => "The palette at the top right shows six looks: Original in light and dark, Monsoon, Aqua, Prestige and Imperial. Your choice stays on this device. The logo, the colours, the currency and the words of your own organisation are in the bar above the portal, under **Make it yours**.", next: ["Can I have this for my company?"] },
  { id: "approve", obj: / (proposal|proposals|pdd|pdds|project|decision) /, act: / (approve|approves|approved|reject|decide|clear|sanction|accept|return) /, n: 1.1, page: "review",
    pmo: () => "Open **PMO Review** and pick the proposal: the automatic checks, the cost table, the files and the approval history are on one page. The decision itself is taken in the proposal system, the portal only reads it. After that the project goes through finance, the executive and the management review; you move its stage with **Quick update**.",
    else: (w) => `A proposal goes to the ${w.office} first, then to finance, the executive and the management review. The project's stage shows how far it is.`, next: ["Which proposals are waiting for a decision?", "Which projects are in management review?"] },
  { id: "fromproposal", obj: / (from a proposal|from proposal|proposal into|turn a proposal|proposal to a project|from a pdd) /, n: 2, page: "review",
    pmo: () => "On **PMO Review**, open the proposal and press **Create CAPEX project**. The form comes filled in from the proposal, and what could not be matched is listed above it.",
    else: (w) => `That is done by the ${w.office}.`, next: ["Which proposals are waiting for a decision?"] },
  { id: "compare", obj: / (sites|campuses|site|campus|regions|branches|plants) /, act: / (compare|comparison|side by side|versus|vs|rank) /, n: 1.1, page: "camp",
    pmo: () => `On **${ownWords().sites}**, switch to **Compare**: every ${lowWords().site} in one table, and two or three of them head to head when you tick them. It can be saved as Excel.`,
    sm: () => `On **${ownWords().sites}**, switch to **Compare**: every ${lowWords().site} in one table, and two or three of them head to head when you tick them. It can be saved as Excel.`,
    else: () => "You see your own projects only, so there is nothing to compare.", next: [(v) => compareSites(v)] },
  { id: "pr", obj: / (pr|prs|purchase request|purchase requests|purchase requisition) /, act: / (add|create|make|clear|close|tick|finish|complete|new|raise) /, n: 1.2, page: "goals",
    pmo: () => "On **PMO Workspace**, **Add purchase** notes which project still needs its purchase request. When it is made, tick it and say who made it. The vendor comparison and the release e-mail then go into the project, tab **Purchases**, where they are read and checked.",
    else: (w) => `Purchase requests are handled by the ${w.office}.`, next: ["Which purchase requests are still pending?", "Who made the most purchase requests?"] },
  { id: "task", obj: / (task|tasks|to do|todo|goal|goals) /, act: / (add|create|new|give|assign|write|set|make|tick) /, page: "goals",
    pmo: () => "On **PMO Workspace**, press **Add task** in the column of the person, with a date and a priority. **Enhance** beside the title puts your wording right. A tick finishes the task.",
    pm: () => "The tasks of a project are in its tab **Work plan**: **Add task**, then the dates and how far it is. **Template** and **Import** save typing.",
    else: (w) => `Tasks of the team are kept by the ${w.office}.`, next: ["Which tasks are late?"] },
  { id: "achievement", obj: / (achievement|achievements|success|successes) /, act: / (add|create|write|enter|record|new|register) /, page: "achievements",
    pmo: () => "On **PMO Achievements**, press **Add achievement**: a title, the day, what was reached, who it is credited to and its value, if it has one. **Enhance** improves the wording and keeps every figure and date.",
    else: (w) => `Achievements are kept by the ${w.office}.`, next: ["What did we achieve this year?"] },
  { id: "user", obj: / (user|users|account|accounts|person|people|colleague|colleagues|access|role|roles|permission|permissions) /, act: / (add|create|invite|new|give|remove|change|delete|grant|make) /, page: "users",
    pmo: (w) => `On **User Management**, press **Create user**: the name, the e-mail and the role. A ${w.manager} then sees the projects that are assigned to them, senior management reads everything except administration. No invitation is sent from this demo.`,
    else: (w) => `Accounts are managed by the ${w.office}.`, next: ["What can a project manager do here?", "What can senior management see?"] },
  { id: "deliverable", obj: / (deliverable|deliverables|item|items|delivery|deliveries|arrival|arrived) /, act: / (tick|mark|add|confirm|record|enter|edit|revise|change|report|update|note) /, page: "proj",
    pmo: () => "Open the project, tab **Deliverables**. A tick marks an item as arrived, with today's date, and a short note can stand beside it. The list comes from the cost table of the proposal; **Revise item** keeps the first version beside a changed one.",
    pm: () => "Open the project, tab **Deliverables**, and tick the item when it has arrived. A short note can stand beside it, for example why it is late.",
    else: () => "The items of a project are in its tab **Deliverables**, ticked off by the project manager as they arrive.", next: ["What is still to arrive?"] },
  { id: "wbs", obj: / (wbs|work plan|work breakdown|milestone|milestones|schedule|plan) /, act: / (add|create|enter|edit|update|import|make|build|change) /, page: "proj",
    all: (w, v) => (v.isSenior ? "The work plan of a project is in its tab **Work plan**, kept by the project manager." : "Open the project, tab **Work plan**: phases and tasks with planned and actual dates and how far each one is. **Template** gives an Excel sheet to fill in, **Import** reads it back."), next: ["Which projects are behind schedule?"] },
  { id: "change", obj: / (change request|change requests|pcr|scope change|extra budget) /, act: / (add|enter|record|make|submit|create|register|ask|request|raise|handle) /, n: 1.3, page: "proj",
    pmo: () => "Tick **Change request** when you edit the project and put the signed change request into its Documents. The tab **Change request** then reads the old and the new budget, the reasons and the items; you check the reading and confirm it, and can take the new items over into Deliverables.",
    else: (w) => `A change of scope or budget goes to the ${w.office} as a change request. Once it is confirmed, the project shows it in the tab **Change request**.`, next: ["Which projects have a change request?"] },
  { id: "search", obj: / (search|find|look for|lookup|look up) /, n: 0.9, page: "",
    all: () => "Press **Ctrl K** (on a Mac: Cmd K), or the search field at the top. It looks through projects, earlier years, documents, site photos and pages at once. You can also simply ask me.", next: ["What do the latest documents say?", "Show recent site photos"] },
  { id: "undo", obj: / (undo|restore|reset|start over|go back|put back|original data) /, n: 1, page: "",
    all: () => "Everything you change stays in this browser. **Reset demo**, in the bar above the portal, puts every figure, post and file back as it was. Your role and your look stay.", next: ["Is this real data?"] },
  { id: "notify", obj: / (notification|notifications|alert|alerts|reminder|reminders|push|bell) /, n: 1, page: "",
    all: () => `The bell at the top collects what is new for you. In a real setup the same news also comes as a push message on your phone, and deadlines by e-mail; ${NOT_MAILED[0].toLowerCase()}${NOT_MAILED.slice(1)}`, next: ["What changed this week?"] },
  { id: "present", obj: / (presentation|presentations|slides|slide|deck|decks|present) /, n: 1, page: "goals",
    pmo: () => "**PMO Workspace** has a second tab, **Presentations**: finished slide decks that play full screen. Press **Present** and use the arrow keys.",
    else: (w) => `Presentations are kept by the ${w.office}.`, next: ["Where do we stand overall?"] },
  { id: "audit", obj: / (who changed|who edited|who deleted|audit|activity log|change log|track changes) /, n: 1.4, page: "log",
    pmo: () => "The **Activity Log** keeps every change: who, what, when, and the value before. Click a line to see old and new side by side.",
    else: (w) => `Every change is kept in an activity log that the ${w.office} can open.`, next: ["What changed this week?"] },
  { id: "tour", obj: / (tour|guided tour|walkthrough|introduction|tutorial|training) /, n: 1.2, page: "",
    all: () => "Press **Tour** in the bar above the portal, or **Take the tour** beside your name in the side menu. It walks through the pages of your role; you can stop at any time.", next: ["What can you do?"] },
  { id: "phone", obj: / (phone|mobile|iphone|android|tablet|ipad|app) /, n: 0.9, page: "",
    all: () => "The portal runs in the browser of any phone, tablet or computer; there is nothing to install. On a phone the main pages are at the bottom of the screen, everything else under **More**.", next: ["Can I have this for my company?"] },
];
const HOWISH = / (how (?:do|can|could|should|would|does|must|to|is it possible)|how i|show me how|teach me|explain how|where (?:do|can|could|should|would) (?:i|we|you|one)|where to|can i|can we|could i|may i|am i allowed|is it possible|is there a way|way to|want to|need to|would like to|steps|step by step|help me|guide|instructions|possible to|able to) /;

/** "How do I …?": the best fitting text for the person's role, or null. */
export function howTo(v, q) {
  const s = q.full, asks = HOWISH.test(s);
  if (!asks) return null;
  let best = null;
  for (const h of HOW) {
    if (!h.obj.test(s)) continue;
    const act = h.act ? h.act.test(s) : true, score = (h.n ?? 1) + (h.act ? (act ? 1 : 0) : 0.8);
    if (h.act && !act) continue;
    if (!best || score > best.score) best = { h, score };
  }
  if (!best) return null;
  const { h } = best, w = lowWords(), key = v.isPmo ? "pmo" : v.isManager ? "pm" : "sm", tell = h.all || h[key] || h.else, answer = tell(w, v);
  if (!answer) return null;
  const has = h.page && pagesFor(v).find((p) => p.id === h.page);
  return { answer, sources: has ? [page(has.name(), has.id)] : [], projects: [], kind: "how-to", followups: h.next.map((x) => (typeof x === "function" ? x(v) : x)).filter((x) => v.isPmo || !/PRs|purchase requests|orders|tasks|achieve|proposals|SAP and/.test(x)).slice(0, 3) };
}

/** "Where do I find the cash flow?", "What is on the Performance page?" */
export function whereIs(v, q) {
  const s = q.full;
  if (!/ (where (?:is|are|do|can|could|would|to)|which page|what page|open the|go to|take me to|navigate|find the|what is on the|what does the .* page|page) /.test(s) || q.on.project || q.on.past) return null;
  const mine = pagesFor(v), hit = PAGES.filter((p) => p.re.test(s) || s.includes(` ${p.name().toLowerCase()} `)), w = lowWords();
  if (!hit.length) return null;
  const p = hit.find((x) => mine.includes(x));
  if (!p) return { answer: `**${hit[0].name()}** is a page of the ${w.office}: ${hit[0].what(w)}. It is not in your menu.`, sources: [], projects: [], kind: "where", followups: ["Which pages do I have?"] };
  return { answer: `That is on **${p.name()}**, in the side menu: ${p.what(w)}.`, sources: [page(p.name(), p.id)], projects: [], kind: "where", followups: ["Which pages do I have?", v.isManager ? "Which of my projects need attention?" : "Where do we stand overall?"] };
}

// ── what a role can do ──
const asksRole = (s) => / (role|roles|manager|managers|management|director|directors|guest|guests|admin|administrator|pmo|lead|leads|engineer|engineers|allowed|see here|do here|my rights|my access|permissions|pages do i have|my menu) /.test(s) && / (what (?:can|does|do|may|is)|who can|which pages|can a|can the|may a|difference|allowed|rights|access|roles|permissions) /.test(s) && !/ (what does the pmo do|what is the pmo) /.test(s) && !ASKS_ME.test(s);
export function roles(v, q) {
  const s = q.full;
  if (/ (which pages do i have|what pages do i have|my menu|which pages can i) /.test(s)) { const w = lowWords(); return { answer: ["These pages are in your menu:", "", tableOf(["Page", "What it shows"], pagesFor(v).map((p) => [p.name(), upperFirst(p.what(w))]))].join("\n"), sources: [], projects: [], kind: "roles", followups: ["What can you do?", ...(v.isManager ? ["Which of my projects need attention?"] : ["Where do we stand overall?"])] }; }
  if (!asksRole(s) || q.on.project || q.on.past || q.on.person) return null;
  const w = lowWords(), who = / (senior|management|director|directors|guest|guests|executive|board) /.test(s) ? "sm" : / (project manager|manager|managers|lead|leads|engineer|engineers|pm|pms) /.test(s) ? "pm" : / (pmo|admin|administrator|office) /.test(s) ? "pmo" : / (i|me|my) /.test(s) ? (v.isPmo ? "pmo" : v.isManager ? "pm" : "sm") : "";
  const can = {
    pmo: [`**The ${w.office}** runs the portfolio and sees everything:`, bullets(["enters projects, budgets, payments and documents, and moves the stages", "checks new proposals, compares with SAP and follows the orders", "asks the managers for updates and keeps the risks, lessons and benefits", "prepares the monthly report, gives access to people and sees every change in the Activity Log"])],
    pm: [`**A ${w.manager}** sees only the projects that are assigned to them. They can:`, bullets([`answer the ${w.office}'s update requests and write in the project's conversation`, "keep the work plan: tasks, dates and how far they are", "tick the items that have arrived and note why something is late", "open the documents, photos and payments of their projects, and answer for projects of earlier years"]), "Budgets, stages and dates are changed by the office. The dashboard, cash flow, risks and benefits are not in their menu.".replace("the office", `the ${w.office}`)],
    sm: ["**Senior management** reads the whole portfolio:", bullets([`the dashboard, every ${w.site}, performance, risks, the timeline and the photos`, "projects of all years from SAP, and what finished projects bring", "the monthly reports that are shared with them"]), `They can comment and ask for a status, but change nothing. Proposals, orders, cash flow, tasks and administration stay with the ${w.office}.`],
  };
  if (who) return { answer: can[who].join("\n\n"), sources: [], projects: [], kind: "roles", followups: [who === "pm" ? "What can senior management see?" : "What can a project manager do here?", "Can I have this for my company?", ...(v.isPmo ? ["How do I create a user?"] : ["Which pages do I have?"])].slice(0, 3) };
  return { answer: ["There are three roles, and each one sees what it needs:", "", bullets([`**${w.office}:** every page and every change`, `**${upperFirst(w.manager)}:** only their own projects, with work plan, items and updates`, "**Senior management:** the whole portfolio, for reading"]), "", "The bar above the portal switches between them, so you can compare."].join("\n"), sources: [], projects: [], kind: "roles", followups: ["What can a project manager do here?", "What can senior management see?"] };
}

// ── about the demo itself ──
const HIRE = `Write to ${LINK} and say what you need.`;
/** The two sites with the most projects, for an example that always works. */
const twoSites = (v) => Object.entries(v.capex.reduce((m, p) => (p.campus ? { ...m, [p.campus]: (m[p.campus] || 0) + 1 } : m), {})).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([s]) => s);
export const compareSites = (v) => { const [a, b] = twoSites(v); return b ? `Compare ${a} and ${b}` : "Show the budget by site"; };
/** The portal itself, however it is called: only who is behind this is told with the name of its maker. */
const SITE = "(?:portal|demo|assistant|web ?site|site|web ?page|page|app|application|software|tool|system|robot|bot|product|dashboard)";
const ABOUT = [
  [/ ((?:costs?|prices?|priced?|quote|quotation|rates?|charges?|budget|pay|fee|fees) (?:\w+ ){0,5}(?:build|building|built|make|develop|developing|set up|setting up) (?:\w+ ){0,3}(?:this|it|one|that|portal|such|similar|same|us|me|company|organi[sz]ation)|(?:build|make|develop|set up) (?:\w+ ){0,3}(?:this|it|one|portal|same|similar) (?:\w+ ){0,5}(?:costs?|price|charge)|(?:how much|what) (?:would|do|will|does) (?:you|he|abdullah) (?:charge|cost|want|take)|(?:your|his|hourly|day|daily) rates?|what does (?:it|this|that|the portal|the system) cost|how much (?:does|is|would|will|for) (?:it|this|that|the portal|such|a portal|the system|one)(?: cost| be| to)?|price of (?:this|the portal|it|such)|pricing|quote for|cost of (?:this portal|the portal|such|building|developing)|licen[sc]e|licen[sc]ing|subscription|expensive is (?:this|it)|is (?:this|it) free|free trial|budget for (?:this portal|such)) /,
    () => `That depends on what you need: how many roles and pages, which data you have, and what it should connect to. An estimate follows from that. ${HIRE}`, ["Can I have this for my company?", "What is it built with?"], "demo"],
  [/ (how long (?:does|did|would|will|do) (?:it|this|that|you|he) (?:take|need)(?: to| you)? (?:\w+ ){0,2}(?:build|make|develop|set up|deliver|create|finish it|for us|for me)|how (?:fast|soon|quickly) (?:can|could|would|will) (?:you|he|it|this|we) (?:build|make|develop|have|be|get|deliver)|how long to (?:build|make|develop)|when can (?:it|this|you) be ready|delivery time|time to build|support|maintenance|guarantee for the portal|training) /,
    () => `That depends on the scope: a first version with your own data comes first, then page by page. ${HIRE}`, ["Can I have this for my company?", "What does it cost?"], "demo"],
  [/ (real (?:data|projects?|people|company|organi[sz]ation|figures|numbers|money|names?|university|hospital|place|photos?|pictures?)|(?:data|figures|numbers|projects|people|names|photos|pictures|this|it|these|they|company|organi[sz]ation|university|hospital|everything|all of this|any of this) (?:is |are )?(?:real|fake|fictional|invented|made up|dummy|genuine|true)|(?:is|are) (?:this|it|these|that|the data|the figures|the numbers|the projects|the people|the photos) (?:real|fake|fictional|invented|made up|dummy|genuine|true|sample|test)|sample data|dummy data|fake data|test data|whose data|which (?:company|university|organi[sz]ation) is this|where does (?:the|this) data come from|where is (?:the|this) data from) /,
    (v) => `No. Everything here is invented for the demo: the organisation, the people, the projects, the figures and the documents. The portal itself is real software: every page works, and what you change stays in this browser.`, ["Who made this portal?", "Can I have this for my company?", "How do I import projects from Excel?"], "demo"],
  [new RegExp(` (?:who (?:has |have )?(?:made|built|created|designed|developed|wrote|programmed|is behind|owns|is the (?:author|developer|designer|maker|creator|owner) of|(?:is|are) responsible for|is in charge of|runs) (?:(?:the|this|that|your|our) )?(?:whole )?${SITE}(?: itself)?(?= (?:$|and |for |with |here |demo |site |portal |please ))|who (?:made|built|created|designed|developed|programmed) (?:it|this|that|you|all this|all of this|everything)(?: here)?(?= $)|who (?:is|was) (?:the |your |its )?(?:author|developer|designer|maker|creator|programmer)|the (?:author|developer|designer|maker|creator|programmer)|your (?:creator|maker|author|developer|designer|owner)|made by whom|built by whom|abdullah|azhar) `),
    () => `${OWNER} designed and built it: the portal, this demo and the assistant. ${HIRE}`, ["Can I have this for my company?", "What is it built with?", "Is this real data?"], "demo"],
  [/ ((?:for|in|at|to) (?:my|our|us|your) (?:own )?(?:company|organi[sz]ation|business|university|hospital|office|team|firm|school|client|clients|agency|department)|(?:can|could|may|how (?:do|can|could)) (?:i|we) (?:have|get|buy|use|order|hire|license|licence|purchase|own) (?:this|it|one|you|him|something|such|a (?:portal|copy|version|system))|want (?:this|one|it|something like|a portal|such a)|need (?:this|one|something like|a portal|such a)|(?:build|make|create|develop) (?:me|us|one for|this for|something|a portal|a similar|the same)|similar (?:portal|system|one)|something like this|hire|available for (?:work|hire)|work with you|contact (?:the )?(?:author|developer|designer|him)|(?:white ?label|customi[sz]e|customi[sz]ed|customi[sz]able|adapt|adapted|tailor|tailored)|own (?:logo|colours|colors|brand|branding|currency)|my (?:logo|colours|colors|brand|branding|currency)|get in touch|freelance|freelancer|upwork) /,
    () => `Yes. ${OWNER} can build it around your organisation: your roles and approval steps, your words, your figures, your systems. **Make it yours**, in the bar above, already shows the portal with your name, logo, colours and currency.\n\n${HIRE}`, ["What does it cost?", "What is it built with?", "Can it work with our systems?"], "demo"],
  [/ (what (?:is|was) (?:it|this|that|the portal) (?:built|made|written|programmed|developed) (?:with|in|on|from|using)|(?:tech|technology|technologies|technical(?! risks?)|tech stack|stack|framework|programming language|database|backend|frontend|react|supabase|postgres|hosting|hosted|architecture|source code|open source|code)) /,
    () => `It is a web application: React on the screen and, in a real setup, a PostgreSQL database that checks for every single request what the person may see. It runs in any browser, on a computer or a phone.\n\nThis demo carries a small stand-in for the database, so everything happens in your browser. The code is not open source.`, ["Can it work with our systems?", "Is my data safe?", "Can I have this for my company?"], "demo"],
  [/ (connect|connected|integrate|integrates|integration|integrations|interface|interfaces|api|apis|our (?:systems?|erp|software|tools)|other systems|work with (?:sap|oracle|microsoft|office|teams|google|our)|oracle|dynamics|sharepoint|power bi|single sign on|sso|microsoft teams) /,
    () => `Yes, that is part of building it for you. The pages with SAP figures show how it looks when an ERP system and the portal stand side by side, and Excel works in both directions. Which systems can be connected depends on what they offer; it is the first thing to look at together.\n\n${HIRE}`, ["Where do SAP and the portal differ?", "Can I have this for my company?"], "demo"],
  [/ (privacy|private|safe|secure|security|gdpr|confidential|tracking|track me|cookies|what do you (?:save|store|record|know about me)|who can (?:see|read) (?:what i|my)|do you (?:save|store|record|remember|keep)|stored|saved where|where is it saved|is it saved|my data) /,
    () => `What you type and change stays in this browser, and **Reset demo** clears it. The demo counts anonymous usage, for example which pages are opened; your questions to me are not recorded.\n\nIn a real setup the database decides for every request what a person may see, so a ${lowWords().manager} cannot reach other people's projects even with technical tricks.`, ["What can a project manager do here?", "Is this real data?"], "demo"],
  [/ (are you (?:an? )?(?:real |actual |true )?(?:ai|robot|bot|human|person|machine|chatgpt|gpt|claude|gemini|llm|language model|computer|alive|real)|(?:which|what) (?:ai|model|llm|language model) (?:are|do|is|answers|runs)|(?:chatgpt|openai|gpt|claude|anthropic|gemini|llm|language model|copilot)|how do you (?:work|know|answer|think)|who are you|what are you|your name|what is your name|do you use ai|is this ai|artificial intelligence|where do your answers come from|how are (?:the|your) answers (?:made|written)) /,
    (v) => `I am the portal's assistant. In this demo my answers are worked out in your browser from ${v?.own ? "your list" : "the sample data"}, without a language model, so every figure is counted and not guessed.\n\nIn a real setup a language model answers from your own data and documents, lists its sources and keeps to what the person may see.`, ["What can you do?", "Is my data safe?", "Can I have this for my company?"], "demo"],
  [/ (offline|internet|without (?:a )?connection|install|installation|download (?:the|this) (?:app|portal|demo)|app store|play store|desktop app) /,
    () => "There is nothing to install: the portal opens in the browser of any computer, tablet or phone. This demo is one single page and goes on working without a connection once it is loaded.", ["Can I have this for my company?", "What is it built with?"], "demo"],
  [/ (what is this|what is this (?:portal|site|page|app|demo|system|about)|what is the portal|what does (?:this|the) (?:portal|site|app|system|demo) do|explain (?:this|the) (?:portal|site|demo|app|system)|about (?:this|the) (?:portal|demo|site|app|system)|purpose of (?:this|the) (?:portal|demo|site)|what am i looking at|why (?:should|would) (?:i|we|anyone) use) /,
    (v) => `This is a portal for a capital projects office: budgets from request to payment, approvals, progress, risks, documents, photos and reports in one place, for the office, its project managers and senior management. You are looking at a demo with invented data for ${countOf(v.projects.length, "project")} of this year${v.sap.length ? ` and ${v.sap.length} of all years` : ""}.`, ["What can you do?", "What are the three roles?", "Can I have this for my company?"], "demo"],
  [/ (bug|broken|not working|does not work|doesnt work|error|crash|crashed|frozen|stuck page|slow page) /,
    () => `Sorry about that. Reload the page first; if something still looks wrong, **Reset demo** in the bar above puts everything back. ${OWNER} is glad to hear about it: ${LINK}.`, ["What can you do?"], "demo"],
];
export function aboutDemo(v, q) {
  // "This company's largest project" and "the price of the chairs" are questions about the data.
  if (q.any && !/ (abdullah|azhar|upwork) /.test(q.full)) return null;
  // "Who made the purchase requests?" is about the data; "how much is it?" after an answer about a project is about that project.
  const thing = / (prs?|purchase|purchases|requests?|payments?|orders?|updates?|tasks?|proposals?|decisions?|comments?|risks?|reports?|documents?|photos?|budgets?|achievements?|approvals?) /.test(q.full), here = q.back && (q.on.project || q.on.past || q.on.proposal || q.on.po);
  for (const [re, tell, next, kind] of ABOUT) if (re.test(q.full) && !(thing && /^ (?:who|which|how many) /.test(q.full) && !/ (portal|demo|abdullah|azhar) /.test(q.full)) && !(here && / how much (?:does|is|would|will) (?:it|this|that) /.test(q.full) && !/ (build|portal|system|demo) /.test(q.full))) return { answer: tell(v), sources: [], projects: [], kind, followups: next.filter((x) => v.isPmo || !/SAP and|import projects/.test(x)).slice(0, 3) };
  return null;
}

/** "What can you do?" for the person's role, with examples that work. */
export function whatICanDo(v) {
  const w = lowWords(), some = v.isPmo ? [["The portfolio", "Where do we stand overall?"], ["One project", `Tell me about ${v.capex.find((p) => v.brief(p.id))?.name || v.capex.find((p) => v.running(p))?.name || v.capex[0]?.name}`], ["Lists and rankings", "Which projects are past their planned finish?"], ["Documents and photos", "What do the latest documents say?"], ["Orders and suppliers", "Which orders have not arrived?"], ["The team", "Which tasks are late?"], ["Writing", "Draft the summary for the monthly report"], ["The portal itself", "How do I add a payment?"]]
    : v.isManager ? [["Your day", "What do I have to do today?"], ["One project", `Tell me about ${v.capex.find((p) => v.running(p))?.name || v.capex[0]?.name}`], ["Dates", "What is due in the next 30 days?"], ["Deliveries", "What is still to arrive?"], ["Documents and photos", "What do the latest documents say?"], ["The portal itself", "How do I answer an update request?"]]
      : [["The portfolio", "Where do we stand overall?"], ["What needs you", "Which projects need attention this week?"], ["Comparisons", compareSites(v)], ["Documents and photos", "Show recent site photos"], ["All years", "Which year had the largest release?"], ["Benefits", "Which benefits do we expect?"], ["The portal itself", "What can senior management see?"]];
  return { answer: [`I answer from the portal's own data, and I show where each answer comes from. ${v.isManager ? `You see your own ${countOf(v.projects.length, "project")}, so I speak about those only.` : ""} Some things you can ask:`.replace(/ {2,}/g, " "), "", bullets(some.map(([a, b]) => `**${a}:** “${b}”`)), "", `Typing mistakes and short questions are fine. I read only: changes are made by you, on the pages${v.isPmo ? `, and texts I draft wait for your check` : ""}.`].join("\n"), sources: [], projects: [], kind: "help", followups: some.slice(0, 1).concat(some.slice(3, 5)).map(([, b]) => b), w: w.office };
}
