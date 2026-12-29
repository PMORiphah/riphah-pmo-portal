// Talks about groups: sites, managers, stages, priorities, cost centres, regions, goals, months, suppliers and years.
//
//   "Which sites have late projects?"   group site, condition [late], measure number of projects   "2 sites have late projects …"
//   "how many each?"                    the same group, the same condition: one line for each
//   "who has the most?"                 another group (managers), the same condition
//   "and by released budget?"           the same group, another measure
//   "which projects are those?"         back to projects, with the same conditions (talk.js goes on from there)
//
// readGroup    one question → the group it names, what is counted or added up, the conditions; null = it names no group
// groupTurn    a question by group, or a turn that goes on with the group answer before → the answer, with `groups` to go on from
// Conditions are read and tested by talk.js, so "late" means the same here as everywhere else. What the portal does not keep by a
// group (hours per person, cost overruns per supplier) is said in one sentence; nothing is dropped in silence.
import { NUMBERS, STAGE, brandNow, capital, countOf, listOf, lowWords, money, monthText, rateNow, sumOf, tableOf, upperFirst, wordsOf } from "./say.js";
import { page, percentDone, yearName } from "./facts.js";
import { PLAIN, amountOf, group, personIs, readTalk, rowsFor, siteIs, tellTalk, theseTalk } from "./talk.js";
import { understand } from "./question.js";

const n0 = (x) => Number(x) || 0, round1 = (x) => Math.round(x * 10) / 10;
const done = (p) => p.workflow_stage === "closed" || p.status === "closed";
const PRIORITY = { top_priority: "First priority", second_priority: "Second priority", third_priority: "Third priority" };
const nameIn = (v, table, id) => String(v.rows(table).find((r) => r.id === id)?.name || "").replace(/\s*\(Code:[^)]*\)/, "");
const people = (v, p) => (p.pm_name !== undefined ? [p.pm_name].filter(Boolean) : v.managers(p.id));
const monthsIn = (list) => [...list].sort();

// ── the groups ──
// words = how a visitor calls it; one / many = how the answer calls it; keys = the groups a project belongs to; order = a natural order;
// back = the condition that leads from one group to its projects.
const GROUPS = {
  site: { words: () => `sites?|campus(?:es)?|locations?|places?|branch(?:es)?|plants?${brandNow().site === "region" ? "|regions?" : ""}`, at: "at", one: (w) => w.site, many: (w) => w.sites, keys: (v, p) => (p.campus ? [p.campus] : []), back: (v, keys) => siteIs(keys), from: ["Campus / Sites", "camp"] },
  manager: { words: () => "(?:project )?(?:managers?|leads?|engineers?(?: in charge)?|pms?)|persons?|people", at: "with", one: (w) => w.manager, many: (w) => w.managers, keys: people, back: (v, keys) => personIs(keys.map((k) => ({ id: v.people.find((x) => x.full_name === k)?.id, name: k }))), from: ["Projects", "proj"] },
  stage: { words: () => "(?:approval )?(?:stages?|steps?|status(?:es)?)", at: "at", one: () => "stage", many: () => "stages", keys: (v, p) => (STAGE[p.workflow_stage] ? [STAGE[p.workflow_stage]] : []), order: () => Object.values(STAGE), from: ["Dashboard", "cmd"] },
  priority: { words: () => "priorit(?:y|ies)(?: levels?)?", at: "with", one: () => "priority", many: () => "priorities", keys: (v, p) => (PRIORITY[p.priority] ? [PRIORITY[p.priority]] : []), order: () => Object.values(PRIORITY), from: ["Projects", "proj"] },
  centre: { words: () => "(?:cost cent(?:re|er)s?|departments?|units?)", at: "at", one: () => "cost centre", many: () => "cost centres", keys: (v, p) => [nameIn(v, "cost_centers", p.cost_center_id)].filter(Boolean), from: ["Projects", "proj"] },
  region: { words: () => "regions?", at: "in", one: () => "region", many: () => "regions", keys: (v, p) => [nameIn(v, "regions", p.region_id)].filter(Boolean), from: ["Projects", "proj"] },
  goal: { words: () => "(?:strategic )?(?:goals?|objectives?|themes?|aims?)|strategic priorit(?:y|ies)", at: "for", one: () => "strategic priority", many: () => "strategic priorities", keys: (v, p) => [p.strategic_priority].filter(Boolean), from: ["Projects", "proj"] },
  month: { words: () => "months?", at: "in", one: () => "month", many: () => "months", records: true, order: (keys) => monthsIn(keys), say: monthText, from: ["Cashflows", "cashflow"] },
  supplier: { words: () => "suppliers?|vendors?|contractors?|compan(?:y|ies)|firms?|payees?", at: "with", one: () => "supplier", many: () => "suppliers", records: true, from: ["Inventory", "inventory"] },
  year: { words: () => "(?:financial |fiscal |launch )?years?", at: "in", one: () => "year", many: () => "years", records: true, order: (keys) => monthsIn(keys), say: yearName, from: ["All Projects", "allprojects"] },
};
/** The words are tried from the longest: "strategic priorities" are goals, not priorities. */
const KINDS = ["goal", "centre", "region", "site", "manager", "stage", "priority", "month", "supplier", "year"];
const wordsFor = (kind) => GROUPS[kind].words();

// ── what is counted or added up ──
// unit n = a number, m = an amount, p = percent; most / least complete "has …"; by = "USD 925K <by> at 8 sites".
const amount = (f, name, by) => ({ id: f, unit: "m", most: `the largest ${name}`, least: `the smallest ${name}`, name, by, col: capital(by.split(" ")[0]), of: (v, l) => (/^to/.test(f) ? sumOf(l.filter((p) => v.approved(p)), (p) => amountOf(p, f)) : f === "appr" ? sumOf(l.filter((p) => p.workflow_stage === undefined || v.approved(p)), (p) => amountOf(p, f)) : sumOf(l, (p) => amountOf(p, f))) });
const records = (id, one, many, of) => ({ id, unit: "n", one, name: many, most: `the most ${many}`, least: `the fewest ${many}`, by: many, col: capital(many), of: (v, l) => sumOf(l, (p) => of(v, p)) });
const MEASURES = {
  rec: amount("rec", "budget recommended by finance", "recommended by finance"), appr: amount("appr", "approved budget", "approved"), req: amount("req", "requested budget", "requested"),
  rel: amount("rel", "released budget", "released"), paid: amount("paid", "paid amount", "paid"), toRelease: { ...amount("toRelease", "approved budget still to be released", "approved and still to be released"), col: "To release" }, toSpend: { ...amount("toSpend", "approved budget not paid yet", "approved and not paid yet"), col: "Not paid" },
  share: { id: "share", unit: "p", most: "the highest share released", least: "the lowest share released", name: "share of the approved budget that is released", by: "of the approved budget is released", col: "Share", of: (v, l) => { const a = MEASURES.appr.of(v, l); return a ? round1((sumOf(l, (p) => amountOf(p, "rel")) / a) * 100) : null; } },
  sharePaid: { id: "sharePaid", unit: "p", most: "the highest share paid", least: "the lowest share paid", name: "share of the approved budget that is paid", by: "of the approved budget is paid", col: "Share", of: (v, l) => { const a = MEASURES.appr.of(v, l); return a ? round1((sumOf(l, (p) => amountOf(p, "paid")) / a) * 100) : null; } },
  avg: { id: "avg", unit: "m", most: "the largest average budget per project", least: "the smallest average budget per project", name: "average budget per project", by: "recommended per project on average", col: "Average", of: (v, l) => (l.length ? sumOf(l, (p) => amountOf(p, "rec")) / l.length : null) },
  progress: { id: "progress", unit: "p", most: "the highest average progress", least: "the lowest average progress", name: "average progress of the approved projects", by: "complete on average", col: "Progress", of: (v, l) => { const a = l.filter((p) => v.approved(p)); return a.length ? Math.round(sumOf(a, percentDone) / a.length) : null; } },
  photos: records("photos", "photo", "site photos", (v, p) => v.photos(p.id).length), documents: records("documents", "document", "documents", (v, p) => v.documents(p.id).length), messages: records("messages", "message", "messages", (v, p) => v.posts(p.id).length),
  items: records("items", "item", "items still to arrive", (v, p) => v.items(p.id).filter((d) => !v.arrived(d)).length), changes: records("changes", "change request", "change requests", (v, p) => v.changes(p.id).length),
};
const EXTRA = [["photos", / (?:site )?(?:photos?|pictures?|images?)(?= )/], ["documents", / (?:documents?|files?)(?= )/], ["messages", / (?:messages?|comments?|updates?|posts?)(?= )/], ["items", / (?:(?:open|outstanding|missing) )?(?:items?|deliver(?:y|ies))(?: (?:still )?(?:to (?:arrive|come)|missing|outstanding|not arrived|open))?(?= )/], ["changes", / (?:change requests?|pcrs?)(?= )/],
  ["avg", / (?:average|mean|typical)(?: (?:(?:project )?(?:budget|size|cost|value|project)s?))?(?: (?:per|of a|for a) project)?(?= )/], ["progress", / (?:(?:average|overall|mean) )?progress(?= )| (?:furthest|farthest|most advanced)(?: along)?(?= )/],
  ["sharePaid", / how much of (?:the |their |its )?(?:approved )?(?:budget|money)(?: (?:has|have|is|was|been|already|so far))* (?:paid|spent)(?= )/], ["share", / how much of (?:the |their |its )?(?:approved )?(?:budget|money)(?: (?:has|have|is|was|been|already|so far))* released(?= )/],
  ["sharePaid", / (?:share|percentage|percent|part|proportion|rate)(?: of (?:the |their |its )?(?:approved )?(?:budget|money))?(?: (?:that |which )?(?:is|was|has been))? (?:paid|spent)(?= )/], ["share", / (?:(?:share|percentage|percent|part|proportion|rate)(?: of (?:the |their |its )?(?:approved )?(?:budget|money))?(?: (?:that |which )?(?:is|was|has been))? released?|release (?:share|rate|percentage))(?= )/],
  ["rec", / (?:recommended (?:budget|amount|money)|recommendations?|budget recommended(?: by finance)?)(?= )/], ["appr", / (?:(?:approved|sanctioned) (?:budget|amount|money)|budget approved)(?= )/], ["rel", / (?:released (?:budget|amount|money)|budget released)(?= )/], ["paid", / (?:paid (?:budget|amount|money)|budget paid|payments(?: made)?)(?= )/], ["req", / (?:requested (?:budget|amount|money)|budget requested)(?= )/]];
const risksOf = (level) => ({ id: "risks", level, unit: "n", one: `open ${level ? `${level} ` : ""}risk`, name: `open ${level ? `${level} ` : ""}risks`, most: `the most open ${level ? `${level} ` : ""}risks`, least: `the fewest open ${level ? `${level} ` : ""}risks`, by: `open ${level ? `${level} ` : ""}risks`, col: level ? `${capital(level)} risks` : "Open risks", of: (v, l) => sumOf(l, (p) => v.risks(p.id).filter((r) => !level || r.severity === level).length) });
/** "late projects at Hillview": the projects of the conditions, as a noun of many or of one. */
const nounOf = (v, conds, n = 2) => {
  const owner = conds.find((c) => c.owner)?.owner, text = conds.some((c) => c.these) ? (n === 1 ? "project of these" : "of these projects") : group(v, n, conds.filter((c) => !c.owner), false).replace(new RegExp(`\\b${n} `), "");
  return owner ? text.replace(/\bprojects?\b/, (m) => `${m} of ${owner}`) : text;
};
const countIn = (v, conds) => { const many = nounOf(v, conds), one = nounOf(v, conds, 1); return { id: "count", unit: "n", one, name: many, most: `the most ${many}`, least: `the fewest ${many}`, by: many, col: many.length <= 18 && !conds.some((c) => c.these) ? upperFirst(many) : "Projects", of: (_, l) => l.length }; };

// What is kept by month, by supplier and by year: rows of their own.
const live = (v) => v.rows("inventory_items").filter((r) => !r.sap_deleted), inBase = (r) => (r.currency && r.currency !== "PKR" ? 0 : n0(r.total));
const some = (rows, ids, key = "project_id") => (ids ? rows.filter((r) => ids.has(r[key])) : rows), only = (v) => new Set(v.capex.map((p) => p.id));
const paidRows = (v, ids) => some(v.rows("project_payments"), ids || only(v)).filter((r) => String(r.paid_on || ""));
const OWN = {
  supplier: {
    ordered: { unit: "m", re: / (?:orders?|ordered|purchases?|purchased|bought|supplied|budget|money|value|amount|spend(?:ing)?|business|volume|deals?|contracts?)(?= )/, rows: (v, ids) => some(live(v), ids), key: (r) => r.supplier_name, val: inBase, most: "the largest orders", least: "the smallest orders", name: "order value", by: "ordered", col: "Ordered", extra: [["Lines", (l) => String(l.length)]] },
    orders: { unit: "n", re: / (?:number of orders|how many orders|orders(?= (?:counted|in number)))(?= )/, rows: (v, ids) => some(live(v), ids), key: (r) => r.supplier_name, count: (l) => new Set(l.map((r) => r.po_number)).size, one: "order", most: "the most orders", least: "the fewest orders", name: "orders", by: "orders", col: "Orders", extra: [["Lines", (l) => String(l.length)], ["Ordered", (l) => money(sumOf(l, inBase))]] },
    lines: { unit: "n", re: / (?:(?:order )?lines?|positions?)(?= )/, rows: (v, ids) => some(live(v), ids), key: (r) => r.supplier_name, val: () => 1, one: "order line", most: "the most order lines", least: "the fewest order lines", name: "order lines", by: "order lines", col: "Lines", extra: [["Ordered", (l) => money(sumOf(l, inBase))]] },
    open: { unit: "m", re: / (?:(?:still )?to (?:come|arrive|deliver|be delivered)|(?:open|outstanding|undelivered|missing) (?:orders?|deliver(?:y|ies)|items?)|(?:orders? )?(?:not (?:yet )?(?:been )?(?:delivered|arrived)|outstanding|undelivered))(?: yet)?(?= )/, rows: (v, ids) => some(live(v), ids), key: (r) => r.supplier_name, val: (r) => (r.currency && r.currency !== "PKR" ? 0 : n0(r.open_value)), most: "the most still to deliver", least: "the least still to deliver", name: "orders still to come", by: "still to come", col: "Still to come", extra: [["Ordered", (l) => money(sumOf(l, inBase))]] },
    paid: { unit: "m", re: / (?:paid|payments?|received|got|earned)(?: (?:made|amounts?|money|out|to))*(?= )/, rows: paidRows, key: (r) => r.payee, val: (r) => n0(r.net), most: "been paid the most", least: "been paid the least", name: "payments", by: "paid, after tax,", col: "Paid", extra: [["Payments", (l) => String(l.length)]], from: ["Payments made, on the dashboard"] },
    projects: { unit: "n", re: / projects?(?= )/, rows: (v, ids) => some(live(v), ids).filter((r) => r.sap_project_code), key: (r) => r.supplier_name, count: (l) => new Set(l.map((r) => r.sap_project_code)).size, one: "project", most: "orders on the most projects", least: "orders on the fewest projects", name: "projects", by: "projects with orders", col: "Projects", extra: [["Ordered", (l) => money(sumOf(l, inBase))]] },
  },
  month: {
    planned: { unit: "m", re: / (?:cash ?flows?|planned|plan|budget|money|spend(?:ing)?|expensive|busiest|needed?|amount|forecast)(?= )/, rows: (v, ids) => some(v.rows("project_cashflows"), ids || only(v)), key: (r) => String(r.month).slice(0, 7), val: (r) => n0(r.amount), most: "the largest plan", least: "the smallest plan", name: "planned budget", by: "planned", col: "Planned" },
    finish: { unit: "n", re: / (?:projects? )?(?:that |which )?(?:are |is )?(?:(?:planned )?(?:to )?(?:finish(?:es|ing)?|ends?|ending|due|complet(?:e|es|ing|ion)s?|deadlines?|planned finish(?:es)?)|handed over)(?: projects?)?(?= )/, rows: (v, ids) => some(v.capex, ids, "id").filter((p) => p.end_date && !done(p)), key: (r) => r.end_date.slice(0, 7), val: () => 1, one: "project with its planned finish", most: "the most projects with their planned finish", least: "the fewest projects with their planned finish", name: "planned finishes", by: "open projects by their planned finish", col: "Finishing", from: ["Timeline & Schedule", "schedule"] },
    start: { unit: "n", re: / (?:projects? )?(?:that |which )?(?:are |is )?(?:planned )?(?:to )?(?:start(?:s|ing)?|begin(?:s|ning)?)(?: projects?)?(?= )/, rows: (v, ids) => some(v.capex, ids, "id").filter((p) => p.actual_start_date || p.start_date), key: (r) => (r.actual_start_date || r.start_date).slice(0, 7), val: () => 1, one: "project that starts", most: "the most projects that start", least: "the fewest projects that start", name: "project starts", by: "projects by their start", col: "Starting", from: ["Timeline & Schedule", "schedule"] },
    paid: { unit: "m", re: / (?:paid|payments?|spent)(?: (?:made|amounts?|out))*(?= )/, rows: paidRows, key: (r) => String(r.paid_on).slice(0, 7), val: (r) => n0(r.net), most: "the largest payments", least: "the smallest payments", name: "payments", by: "paid, after tax,", col: "Paid", extra: [["Payments", (l) => String(l.length)]], from: ["Payments made, on the dashboard"] },
    released: { unit: "m", re: / (?:releases?|released)(?: (?:budgets?|amounts?|money))?(?= )/, rows: (v, ids) => some(v.capex, ids, "id").filter((p) => p.budget_release_date && n0(p.amount_released)), key: (r) => r.budget_release_date.slice(0, 7), val: (r) => n0(r.amount_released), most: "the largest release", least: "the smallest release", name: "released budget", by: "released", col: "Released", extra: [["Projects", (l) => String(l.length)]], from: ["Projects", "proj"] },
  },
  year: {
    released: { unit: "m", re: / (?:releases?|released|money|amount)(?: (?:budgets?|amounts?|money))?(?= )/, val: (r) => n0(r.released), most: "the largest release", least: "the smallest release", name: "released budget", by: "released", col: "Released" },
    spent: { unit: "m", re: / (?:spent|spend(?:ing)?|expenditures?|costs?|expensive)(?= )/, val: (r) => n0(r.expenditure), most: "the highest spending", least: "the lowest spending", name: "spending", by: "spent", col: "Spent" },
    budget: { unit: "m", re: / (?:sap )?(?:total )?budgets?(?= )/, val: (r) => n0(r.total_budget), most: "the largest budget", least: "the smallest budget", name: "budget", by: "budget", col: "Budget" },
    projects: { unit: "n", re: / projects?(?= )/, val: () => 1, one: "project", most: "the most projects", least: "the fewest projects", name: "projects", by: "projects", col: "Projects" },
  },
};
for (const [kind, set] of Object.entries(OWN)) for (const [id, m] of Object.entries(set)) { m.id = id; m.own = kind; if (kind === "year") Object.assign(m, { rows: (v) => v.sap, key: (r) => r.launch_year, extra: id === "projects" ? [["Released", (l) => money(sumOf(l, (r) => r.released))]] : [["Projects", (l) => String(l.length)]] }); }
/** The measure that comes closest when a group does not keep the one asked for, and when nothing is said about it. */
const NEAR = { supplier: { rel: "paid", paid: "paid", released: "paid", items: "open", first: "ordered" }, month: { rel: "released", paid: "paid", released: "released", count: "finish", first: "planned" }, year: { rel: "released", released: "released", paid: "spent", spent: "spent", rec: "budget", appr: "budget", budget: "budget", count: "projects", first: "projects" } };
const HOME = { orders: "count", ordered: "count", lines: "count", open: "items", projects: "count", planned: "rec", finish: "count", start: "count", released: "rel", spent: "paid", budget: "rec", paid: "paid" };

// ── reading ──
const UP = "most|highest|largest|biggest|greatest|top(?! priority)|more|higher|larger|bigger|greater|leading|busiest|ahead", DOWN = "least|fewest|lowest(?! priority)|smallest|less|fewer|lower|smaller|quietest";
const SUP = new RegExp(` (?:the |has the |have the )?(?:(${UP})|(${DOWN})|(best|better|strongest)|(worst|worse|weakest|poorest))(?! than)(?= )`);
const NOT_KEPT = / (hours?|overtime|salar(?:y|ies)|wages?|headcount|staff|employees|satisfaction|complaints?|ratings?|scores?|marks?|quality|productivity|absences?|holidays?|energy|emissions?|carbon|(?:cost |budget )?overruns?|over(?: the)? budget|warrant(?:y|ies)|discounts?|lead times?|meetings?|e ?mails?|calls|profits?|mood|kilometres?|accidents?)(?= )/;
const FILL = / (?:comes?|came|first|ranks?|ranked|ranking|leads?|leading|sort|sorted|order|ordered|compared?|comparison|compares?|holds?|hold|carr(?:y|ies)|each|every|split|broken|down|grouped|group|breakdown|distribution|distributed|spread|overview|number|count|amount|figures?|numbers?|stand|stands|there|where|descending|ascending|table|chart|among|amongst|within|among them|of them|of these|of those|of the|them|those|these|out of|got|place|places|in total|so far|currently|right now|today|now|one|ones|my|our|own|all|has|have|had|having|does|do|did|is|are|was|were|that|which|who|with|the|for|at|in|of|on|to|by|and|per|a|an|it|its|their|any|please|show|me|list|give|tell|make|made|using|use|many|much|how|what|been|be|gets?|same|exactly|only|just|overall|ever|this financial year|this year|then|also|about)(?= )/g;
const clean = (t) => { let a, b = t; do { a = b; b = b.replace(FILL, " ").replace(/\s+/g, " "); } while (a !== b); return b.trim(); };
const cut = (t, re) => { const m = re.exec(t); return m ? [m, `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, " ")] : [null, t]; };
const THIS_YEAR = / (?:in |for |of )?(?:this|the current) (?:financial |fiscal )?year(?= )/;
const plainText = (q) => spoken(/ (?:sites?|managers?|who|stages?|priorit\w+|centres?|regions?|goals?) /.test(q.full) && THIS_YEAR.test(q.full) ? { ...q, full: q.full.replace(THIS_YEAR, "") } : q).replace(/ (?:is |are )?(?:the )?most expensive(?= $)/, " has the most budget").replace(/ (?:the )?most expensive (?=(?:site|manager|stage|region|goal|centre)s? )/, " most budget ");
const spoken = (q) => (/ (?:suppliers?|vendors?|contractors?|compan(?:y|ies)) /.test(q.full) ? q.full.replace(/ (?:depend|rely|work|buy|purchase|order|deal) (?:on|upon|with|from)(?= )/, "") : q.full).replace(/ (?:i |we )?(?:need|want|would like|am looking for)(?: to (?:know|see|have))?(?: (?:the |some |my |our )?(?:numbers?|figures?|data|information|info))?(?= )/, " ").replace(/ for (?:the |my |our |a )?(?:board(?: meeting)?|meeting|boss|director)(?= )/, "").replace(/ nothing (late|behind|overdue)(?= )/g, " no $1 projects").replace(/ (?:furthest|farthest)(?: along| ahead)?(?= )| most advanced(?= )/g, " most progress").replace(/ needs? (?:me|us|help|care|support|a look|the) most(?= )/, " with the most projects that need attention").replace(/ slowest(?= )/, " least progress").replace(/ most (?:delayed|overdue|late)(?= (managers?|sites?|stages?|regions?|priorit\w+|goals?) )/, " most late projects").replace(/ most (?:delayed|overdue)(?= )/, " most late projects").replace(/ (?:are|is|were|was) (?:never|not) (late|behind(?: schedule)?|overdue)(?= )/g, " with no $1 projects").replace(/ (?:do |does |did )?(?:not|never|no) (?:get|gets|got|receive[sd]?|have|has) (?:any )?(?:money|budget|funds?)(?= )/g, " nothing released").replace(/ (?:pm|pms) /g, " manager ").replace(/ (?:whats|what is) /g, " what is ").replace(/ (?:pls|plz|please|kindly|i mean|i meant|to lose|you know|sir|madam|dear|guys|roughly|exactly|we|us|you|did|really|actually|basically|maybe|perhaps|btw|doing|performing|going)(?= )/g, "").replace(/ (?:(most|more) )?(?:loaded|overloaded|busy|workload|work load)(?= )/g, (m, x) => (x ? ` ${x} projects` : " projects")).replace(/ (?:serve|serves|cover|covers|support|supports)(?= )/g, "").replace(/ (?:are|is|stands?) empty(?= )/g, " with no projects").replace(/ busiest(?= (?:manager|site|stage))/, " most projects").replace(/ (?:pay|pays|paying)(?= )/g, " paid ").replace(/  +/g, " ");

/** How a turn begins that goes on with the one before. */
const OPENER = /^ (?:(?:and|so|but|ok|okay|now|then|great|thanks|well|also|or|yes|no|hm|please) )*(?:(?:what|how) about )?(?:(?:and|the) )*/;
/** Which group a question names, and the question without it: { kind, how, rest }. */
function named(t, v) {
  for (const kind of KINDS) {
    const W = wordsFor(kind), found = (how, re) => { const m = re.exec(t); return m && { kind, how, m, rest: `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, " ") }; };
    if (kind === "site" && / (?:at|in|on) (?:the |that |this )?(?:site|place) /.test(t)) continue;
    const hit = found("by", new RegExp(` (?:for |of |at |in |on |from |with |does |do |has |have )?(?:each|every|per|by(?: the)?|(?:split|grouped|sorted|broken down|divided|distributed|spread|shared) (?:by|over|across|between|among)(?: the| our| all)*|across(?: all)?(?: the)?|between(?: all)?(?: the)?|among(?: all)?(?: the)?)(?: of (?:the|our|my))?(?: single| individual)? (?:${W})(?= )`))
      || found("compare", new RegExp(` (?:compare|comparing|comparison of|rank|ranking of|sort|order)(?: me)?(?: all)?(?: of)?(?: the| our| my)? (?:${W})(?= )`)) || found("compare", new RegExp(` (?:${W}) (?:comparison|ranking|compared)(?= )`))
      || found("how many", new RegExp(` how many (?:of (?:the|our|my) )?(?:${W})(?= )`))
      || found("which", new RegExp(` (?:(?:at|in|on|for|by|from|with|of) )?(?:which|what)(?: of (?:the|our|my|these|those))?(?: (?:two|three|\\d))? (?:${W})(?= )`))
      || found("which", new RegExp(`^ (?:(?:show|list|give|tell|name|find|see)(?: me| us)? )?(?:all )?(?:the |our |my )?(?:${W})(?= (?:with(?:out)?|that|who|where|having|which) )`))
      || found("the", new RegExp(` (?:the )(?=(?:\\w+ )?(?:${UP}|${DOWN}|best|worst) (?:\\w+ )?(?:${W}) )`)) && found("the", new RegExp(` (?:${W})(?= )`));
    if (hit && !(kind === "priority" && hit.how === "the" && / (?:first|second|third|top|high|highest|medium|low|lowest|1st|2nd|3rd) priorit/.test(t))) return hit;
  }
  // "Top 3 managers by budget", "bottom three sites".
  for (const kind of KINDS) {
    const m = new RegExp(`^ (?:(?:the|our|my|show|me|give|us|list|who|which|what|are|is|and|now|name) )*(?:(top|largest|biggest|highest|first|best|busiest)|(bottom|smallest|lowest|last|worst|weakest))(?: (\\d{1,2}|two|three|four|five|six|ten))? (?:${wordsFor(kind)})(?= )`).exec(t);
    if (m && !(kind === "priority" && !m[3])) return { kind, how: "compare", m, limit: { two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10 }[m[3]] || Number(m[3]) || 0, rest: `${/best|worst|weakest/.test(m[0]) ? (m[1] ? " best" : " worst") : m[1] ? " most" : " least"}${t.slice(m[0].length).replace(/^ (?:by|in|with|for|on)(?: the)? /, " ").replace(/ (?:most|least|largest|smallest) /, " ")}` };
  }
  // "And the managers?", "by stage?" behind another group.
  for (const kind of KINDS) { const m = new RegExp(`^${OPENER.source.replace(/^\^/, "")}(?:by |per |for )?(?:the |all the |all )?(?:${wordsFor(kind)})(?: (?:then|too|please|instead))? $`).exec(t); if (m) return { kind, how: "also", m, rest: " " }; }
  // "Who has the most late projects?", "who has late projects?"
  const who = / (?:who|whom)(?: of (?:them|these|those|the managers))?(?: else)?(?= )/.exec(t);
  if (who && (SUP.test(t) || / who (?:has|have|got) .*projects /.test(t) || / who (?:is|are) (?:running )?(?:late|behind|overdue) /.test(t))) return { kind: "manager", how: "who", m: who, rest: t.replace(who[0], " ") };
  return null;
}
/** Conditions and measure of the words that are left. → { conds, measure, level, none, sup, rest } */
function readRest(t, v, kind, from) {
  if (!GROUPS[kind]?.records) t = t.replace(/ (?:in |for |of )?(?:this (?:financial |fiscal )?year|so far|currently|at the moment|right now|as of today|these days)(?= )/g, "");
  const out = { conds: [], measure: "", level: "", none: false, sup: "", pair: false, rest: "", words: false };
  let m;
  [m, t] = cut(t, / (?:no|not any|without(?: any| an?)?|zero|not have(?: any| an?)?|not a single)(?= (?:\w+ ){0,3}(?:projects?|risks?|photos?|documents?|updates?|messages?|change requests?|payments?|orders?|open orders?) )/); if (m && !/ (?:managers?|proposals?) /.test(t)) out.none = true; else if (m) t = ` ${m[0].trim()}${t}`;
  if (!out.none && !/ projects? /.test(t)) { [m, t] = cut(t, / (?:nothing|no budget|no money|not anything)(?= (?:is |was |has been |have been )?(?:released|paid|approved|requested|planned|ordered) )/); if (m) out.none = true; }
  if (/ late(?:st)? projects? | (?:most|more|fewest|fewer|least|less) late /.test(t)) t = t.replace(/ latest /, " late ");
  // "Sites with more than 5 projects", "managers with over 100K released": a limit on the group, not on its projects.
  [m, t] = cut(t, / (more than|over|above|at least|less than|fewer than|under|below|at most|exactly) (\d[\d.,]*|one|two|three|four|five|six|seven|eight|nine|ten) ?(k|m|thousand|million)?(?: (?:dollars?|euros?|pounds?|dirhams?|riyals?|rupees?|usd|eur|gbp|aed|sar|pkr))?(?= (?:\w+ ){0,3}(?:projects?|risks?|photos?|documents?|messages?|updates?|items?|change requests?|orders?|lines?|released|paid|approved|recommended|requested) | *$)/);
  if (m) { const x = (NUMBERS[m[2]] ?? Number(m[2].replace(/,/g, ""))) * ({ k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }[m[3]] || 1); out.having = { op: m[1], x, words: `${m[1]} ` }; t = t.replace(/ (?:projects? )?(?=(?:released|paid|recommended|requested) $)/, " "); }
  [m, t] = cut(t, SUP); if (m) { out.sup = m[1] ? "up" : m[2] ? "down" : m[3] ? "best" : "worst"; out.word = m[1] || m[2] || m[3] || m[4]; out.pair = /^(?:more|less|fewer|better|worse|\w+er)$/.test(out.word); }
  // "Projects with high risks" are projects, "high risks" are risks.
  let risky = false;
  if (!v.isManager) [m, t] = cut(t, / projects? (?:with|that have|which have|having|carrying|at) (?:an? |any |the )?(?:open )?(?:high|critical|serious|big|major)(?: or (?:high|critical))? risks?(?= )/); if (m && !v.isManager) { risky = true; t = `${t.trimEnd()} projects `; } else if (!v.isManager) { [m, t] = cut(t, / (?:high|critical|top|serious) risk projects?(?= )/); if (m) { risky = true; t = `${t.trimEnd()} projects `; } }
  let approved = false; if (/ approved projects? .*(?:cost|costs|worth|budget|money|amount|spent|released?|paid) /.test(t)) { [m, t] = cut(t, / approved(?= projects? )/); approved = !!m; }
  if (risky || approved) out.conds = [...(risky ? [PLAIN.risky()] : []), ...(approved ? [PLAIN.approved()] : [])];
  if (GROUPS[kind]?.records) {
    // Rows of their own: the measure first, then the conditions of the projects they belong to.
    const set = OWN[kind], order = kind === "supplier" ? ["open", "paid", "orders", "lines", "ordered", "projects"] : kind === "month" ? ["released", "paid", "finish", "start", "planned"] : ["released", "spent", "budget", "projects"];
    if (NOT_KEPT.test(t)) { out.kept = NOT_KEPT.exec(t)[1]; return out; }
    if (kind === "supplier" && / orders /.test(t) && !/ (?:open|outstanding|undelivered|missing) orders | orders (?:not|to come|outstanding|still) /.test(t) && (/^(?:most|more|fewest|fewer|least|less)$/.test(out.word || "") || / how many /.test(t))) t = t.replace(/ (?:how many )?orders(?= )/, " number of orders");
    for (const id of order) { [m, t] = cut(t, set[id].re); if (m) { out.measure = id; if (id !== "projects") t = t.replace(/ projects?(?= )/, " "); break; } }
    if (!out.measure && kind === "month" && / projects? /.test(t)) { out.measure = "finish"; t = t.replace(/ projects?(?= )/, " "); }
    if (kind === "year") { t = t.replace(/ (?:in |from )?sap(?= )/, " "); }
  } else {
    let perProject; [perProject, t] = cut(t, / (?:per|for each|on each|for every) project(?= )/);
    if (perProject) { const x = cut(t, / (?:recommended )?(?:budget|cost|costs|amount|value|money|size)(?= )/); { const w = / (released|paid|spent|approved|requested) /.exec(t); if (w) { out.kept = `${w[1]} per project`; return out; } } t = x[1]; out.measure = "avg"; }
    if (!out.measure) for (const [id, re] of EXTRA) { [m, t] = cut(t, re); if (m) { out.measure = id; t = t.replace(/ projects?(?= )/, " "); break; } }
    t = t.replace(/ (?:cost |budget )?overruns?(?= )/, " over budget");
    if (/ priority(?: ones| projects?)? $/.test(t) && !/ (?:top|first|second|third|high|highest|low|lowest|medium|1st|2nd|3rd) priority/.test(t)) return { ...out, rest: "priority" };
  }
  const left = clean(t.replace(/ (?:projects?)(?= )/g, " ")), project = / projects? /.test(t);
  if (left || project) {
    // "Released", without a project in the question, asks for the budget; "approved projects" are projects.
    const q = understand(` ${t.replace(/ (?:number|count) of /g, " ").trim()} `, v, {}), read = readTalk(q, project || out.measure ? null : { ask: "figure", field: "rel", conds: [] }, v);
    out.conds = [...out.conds, ...read.conds];
    out.rest = [...read.rest, ...(read.time ? ["time"] : [])].filter((w) => !clean(` ${w} `) ? false : true).join(" ");
    if (q.named.project || q.named.past || q.named.supplier || q.names.unsure.length || q.named.sap || q.named.proposal) out.rest = `${out.rest} name`;
    if (v.isManager && (read.ask === "risks" || / risks? /.test(t))) out.closed = true, out.rest = "";
    if (!out.rest && !out.measure) {
      if (read.ask === "risks") { out.measure = "risks"; out.level = read.level; if (/ (?:projects) (?:with|that have|having) /.test(t)) out.measure = "count"; }
      else if (read.ask === "figure") out.measure = read.field === "worth" || read.field === "same" || read.field === "all" ? "rec" : read.field === "again" ? "share" : read.field;
      else if (read.ask === "progress") out.measure = "progress";
      else if (/^(?:|list|count)$/.test(read.ask)) out.measure = project || read.conds.some((c) => !/^(?:site|manager)$/.test(c.kind)) ? "count" : "";
      else { out.rest = `${out.rest} ${read.ask}`.trim(); out.vague = true; }
    } else if (!out.rest && !/^(?:|list|count|progress)$/.test(read.ask) && !(read.ask === "figure" && /same|worth/.test(read.field))) { out.rest = read.ask; out.vague = true; }
    if (out.rest) { const k = NOT_KEPT.exec(` ${out.rest} `); if (k) { out.kept = k[1]; out.rest = ""; } }
  }
  out.words = !!(out.measure || out.conds.length || out.sup);
  // No marks are given: "best" and "worst" need something that can be counted.
  return out;
}
/** One question that names a group. null = none, or it asks for something else. */
export function readGroup(q, v) {
  if (q.named.project || q.named.past || q.named.proposal || q.named.sap || q.named.sapList || q.named.po || q.names.unsure.length) return null;
  const t = plainText(q), g = named(t, v); if (!g) return null;
  if (g.kind === "month" && / (?:this|next|last|each|every) month /.test(t) && g.how !== "by" && g.how !== "which") return null;
  const more = named(g.rest, v); if (more && !(g.kind === "manager" && more.how === "who")) return { ...g, two: true };
  if (more) g.rest = more.rest;
  // "At which stage are they?", "which priority is it?": one thing asks for its own place.
  if (g.how === "which" && /^ (?:(?:and|so) )?(?:is|are|was|were|does) (?:it|they|these|those|the|this|that) /.test(` ${g.rest.trim()} `) && !SUP.test(g.rest) && !/^(?:site|manager)$/.test(g.kind)) return null;
  const own = readRest(g.rest, v, g.kind);
  return { ...g, ...own };
}

// ── counting ──
const measureOf = (v, G) => (GROUPS[G.kind].records ? OWN[G.kind][G.measure] : G.measure === "count" ? countIn(v, G.conds) : G.measure === "risks" ? risksOf(G.level) : MEASURES[G.measure]);
const worldOf = (conds) => conds.filter((c) => /^(?:world|site|manager|year|these)$/.test(c.kind));
/** Every group with its rows and its value; groups without anything are kept with 0, so that nobody is "the lowest" by being left out. */
function count(v, G) {
  const D = GROUPS[G.kind], m = measureOf(v, G), by = new Map(), put = (k, r) => { if (!by.has(k)) by.set(k, []); if (r) by.get(k).push(r); };
  let pool, alone = [];
  if (D.records) { const ids = G.conds.length ? new Set(rowsFor(v, G.conds).map((p) => p.id)) : null; pool = m.rows(v, ids); for (const r of pool) if (m.key(r)) put(m.key(r), r); }
  else {
    pool = rowsFor(v, G.conds);
    if (G.mode === "without" && G.kind === "stage" && !G.conds.length) for (const k of D.order()) put(k);
    for (const p of rowsFor(v, worldOf(G.conds))) for (const k of D.keys(v, p)) put(k);
    for (const p of pool) { const ks = D.keys(v, p); if (!ks.length) alone.push(p); for (const k of ks) put(k, p); }
  }
  if (G.members) { for (const k of [...by.keys()]) if (!G.members.includes(k)) by.delete(k); for (const k of G.members) if (!by.has(k)) by.set(k, []); }
  // A condition on one site: only that site is a group here, and only the managers of one person's projects.
  const value = (l) => (m.of ? m.of(v, l) : m.count ? m.count(l) : sumOf(l, m.val));
  const inside = [...new Set([...by.values()].flat())];
  return { D, m, alone, pool: inside, total: value(inside), rows: [...by].map(([key, rows]) => ({ key, rows, value: value(rows) })) };
}
const show = (m, x) => (x == null ? "—" : m.unit === "m" ? money(x) : m.unit === "p" ? `${x}%` : String(x));
const many = (m, x) => (m.unit === "n" ? `${x} ${x === 1 ? m.one : m.name}` : show(m, x));
const bold = (l) => listOf(l.map((x) => `**${x}**`));
const RANK = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
/** A bad thing or a good one? "Best" is the fewest late projects, and the most released. */
const bad = (G) => G.measure === "risks" || G.measure === "items" || G.measure === "open" || G.measure === "toRelease" || G.conds.some((c) => /^(?:late|overdue|over|attention|noRelease|noPayment|notStarted|noProposal|noManager|notApproved|risky|hasRisk)$/.test(c.id));
const good = (G) => /^(?:rel|paid|share|sharePaid|progress|appr)$/.test(G.measure) || G.conds.some((c) => /^(?:onTime|within|closed|approved|noRisk)$/.test(c.id));

/** The answer of a group question. G = { kind, conds, measure, level, members, mode, low, nth, note } */
export function tellGroup(v, G) {
  const low = G.low && /^(?:rank|nth|gap)$/.test(G.mode), { D, m, rows: all, total, alone } = count(v, G), w = lowWords(), one = D.one(w), manyName = D.many(w), say = D.say || ((k) => k);
  const kept = all.filter((x) => x.value != null), full = kept.filter((x) => x.value > 0), none = kept.filter((x) => !x.value), names = (l) => l.map((x) => say(x.key));
  const natural = D.order ? D.order([...all.map((x) => x.key)]) : null, sorted = [...full].sort((a, b) => (b.value - a.value) * (low ? -1 : 1) || b.rows.length - a.rows.length || String(a.key).localeCompare(String(b.key)));
  const level = (r) => { const steps = [...new Set(sorted.map((x) => x.value))]; return sorted.filter((x) => x.value === steps[r]); }, lead = level(0);
  const src = [m.from || D.from].map(([label, id]) => page(label, id)), note = G.note ? `${G.note} ` : "";
  const end = (answer, focus = [], order = sorted) => ({ answer: [].concat(answer).filter((x) => x != null).join("\n"), kind: "groups", projects: [], list: [], sources: src, followups: next(v, G, focus, all, m),
    groups: { ...G, note: "", limit: 0, having: null, shown: G.limit && order.length > G.limit ? order.slice(0, G.limit).map((x) => x.key) : null, focus: focus.map((x) => x.key), order: order.map((x) => x.key), members: G.mode === "have" && !G.members ? order.map((x) => x.key) : G.members }, focusRows: focus });
  const of = (l) => (m.unit === "p" || l.length > 1 || G.low || total <= l[0].value ? "" : m.unit === "m" ? `, ${Math.round((l[0].value / total) * 100)}% of ${money(total)}` : ` of ${total}`);
  const on = G.measure === "count" || D.records || !G.conds.length ? "" : ` on ${nounOf(v, G.conds)}`;
  const limits = D.records && G.conds.length ? ` on ${nounOf(v, G.conds)}` : on;

  // The table: the group, what was asked for, and one or two figures beside it.
  const beside = D.records ? m.extra || [] : G.measure === "count" ? [["Recommended", (l) => money(sumOf(l, (p) => amountOf(p, "rec")))], ["Released", (l) => money(sumOf(l, (p) => amountOf(p, "rel")))]] : /^(?:rel|share|toRelease)$/.test(G.measure) ? [["Approved", (l) => money(MEASURES.appr.of(v, l))], ...(G.measure === "rel" ? [] : [["Released", (l) => money(sumOf(l, (p) => amountOf(p, "rel")))]]), ...(G.measure === "rel" ? [["Projects", (l) => String(l.length)]] : [])]
    : G.measure === "sharePaid" || G.measure === "toSpend" ? [["Approved", (l) => money(MEASURES.appr.of(v, l))], ["Paid", (l) => money(sumOf(l, (p) => amountOf(p, "paid")))]] : G.measure === "risks" && !G.level ? [["High or critical", (l) => String(sumOf(l, (p) => v.risks(p.id).filter((r) => /high|critical/.test(r.severity)).length))], ["Projects", (l) => String(l.length)]] : [["Projects", (l) => String(l.length)]];
  if (G.conds.some((c) => c.id === "past") && G.measure === "count") beside.splice(0, 1, ["Approved", (l) => money(sumOf(l, (p) => amountOf(p, "appr")))]);
  const table = (rows) => { const list = rows.slice(0, G.limit || (G.kind === "month" ? 14 : 12)); return [tableOf([upperFirst(one), m.col, ...beside.map((c) => c[0])], list.map((x) => [say(x.key), show(m, x.value), ...beside.map((c) => c[1](x.rows))])), ...(rows.length > list.length ? ["", `The first ${list.length} of ${rows.length}.`] : [])]; };
  const inOrder = natural ? [...full].sort((a, b) => natural.indexOf(a.key) - natural.indexOf(b.key)) : sorted;
  const without = alone.length && G.mode !== "have" && G.measure === "count" ? `${upperFirst(countOf(alone.length, "project"))} ${alone.length === 1 ? "has" : "have"} no ${one}${G.kind === "manager" ? " yet" : ""}.` : null;
  const rest = none.length && none.length <= 6 && !(G.kind === "stage" && G.conds.some((c) => c.kind === "stage")) ? `Without any: ${listOf(names(none))}.` : null;

  if (!full.length && G.members?.length && G.members.length < 5) return end(`${note}${G.members.length === 1 ? "" : G.members.length === 2 ? "Neither: " : "None of them: "}${bold(G.members.map(say))} ${G.members.length === 1 ? "has" : "have"} ${m.unit === "n" ? `no ${m.name}` : `nothing ${m.by.replace(/,.*$/, "")}`}${limits}.`, [], []);
  if (!kept.length || (!full.length && G.mode !== "without")) return end(`${note}${G.measure === "count" ? `No ${one} has any ${nounOf(v, G.conds)}.` : m.unit === "n" ? `No ${one} has any ${m.name}${limits}.` : `Nothing is ${m.by.replace(/,.*$/, "")}${limits} yet, at no ${one}.`.replace(", at no", G.kind === "site" ? ", at no" : ", for no")}`, [], []);

  if (G.mode === "without") {
    if (!none.length) return end([`${note}Every ${one} has ${m.unit === "n" ? `at least one ${m.one}` : `something ${m.by.replace(/,.*$/, "")}`}. **${say([...full].sort((a, b) => a.value - b.value)[0].key)}** has the least: ${many(m, [...full].sort((a, b) => a.value - b.value)[0].value)}.`, "", ...table([...full].sort((a, b) => a.value - b.value))], []);
    const g = end(`${note}${none.length === 1 ? `${bold(names(none))} is the only ${one} without ${m.unit === "n" ? m.name : `anything ${m.by.replace(/,.*$/, "")}`}` : `**${countOf(none.length, one, manyName)}** have ${m.unit === "n" ? `no ${m.name}` : `nothing ${m.by.replace(/,.*$/, "")} yet`}: ${bold(names(none))}`}.${full.length ? ` The other ${full.length === 1 ? "one has" : `${full.length} have`} ${m.unit === "n" ? (m.unit === "n" && total === 1 ? "one" : `${total} in total`) : `${show(m, total)} together`}.` : ""}`, none, none);
    g.groups.members = none.map((x) => x.key); return g;
  }
  if (G.having && G.mode === "have") {
    const { op, x } = G.having, home = m.unit === "m" ? x * rateNow() : x, ok = { "more than": (y) => y > home, over: (y) => y > home, above: (y) => y > home, "at least": (y) => y >= home, "less than": (y) => y < home, "fewer than": (y) => y < home, under: (y) => y < home, below: (y) => y < home, "at most": (y) => y <= home, exactly: (y) => y === home }[op];
    const hits = all.filter((r) => r.value != null && ok(r.value)).sort((a, b) => b.value - a.value), what = m.unit === "n" ? `${op} ${x} ${x === 1 ? m.one : m.name}` : m.unit === "m" ? `${op} ${money(home)} ${m.by.replace(/,.*$/, "")}` : `${op} ${x}% ${G.measure === "progress" ? "done on average" : m.by.replace(/,.*$/, "").replace(/ is (\w+)$/, " $1")}`;
    if (!hits.length) return end(`${note}No ${one} has ${what}${limits}.`, [], []);
    const g = end(hits.length === 1 ? `${note}Only **${say(hits[0].key)}** has ${what}${limits}: **${show(m, hits[0].value)}**.` : [`${note}**${countOf(hits.length, one, manyName)}** of ${all.length} have ${what}${limits}:`, "", ...table(hits)], hits.length === 1 ? hits : [], hits); g.groups.members = hits.map((r) => r.key); g.groups.limited = true; return g;
  }
  // One of them: "and Lakeside?"
  if (G.mode === "one") {
    const was = !G.was ? null : count(v, { ...G, measure: G.was }), before = was?.rows.find((r) => r.key === G.pick);
    const x = kept.find((r) => r.key === G.pick); if (!x) return end(`${note}**${say(G.pick)}** has ${m.unit === "n" ? `no ${m.name}` : `nothing ${m.by.replace(/,.*$/, "")}`}${limits}.`);
    const steps = [...new Set([...full].sort((a, b) => b.value - a.value).map((r) => r.value))], r = steps.indexOf(x.value), same = full.filter((y) => y.value === x.value && y !== x);
    return end(`${note}**${say(x.key)}**${m.unit === "n" ? ` has **${x.value || "no"}** ${x.value === 1 ? m.one : m.name}` : `: **${show(m, x.value)}** ${m.by.replace(/,$/, "")}`}${limits}${before && before.value != null ? `, against ${show(was.m, before.value)} ${was.m.by.replace(/,.*$/, "")}` : ""}${x.value && full.length > 2 ? `: ${r === 0 ? "the most" : r === steps.length - 1 ? "the least" : `${same.length ? "joint " : ""}${RANK[r] || `number ${r + 1}`}`} of ${full.length} ${manyName}${same.length && same.length < 4 ? `, with ${listOf(names(same))}` : ""}` : ""}.`.replace("**: the", "**, the"), [x], [x]);
  }
  if (G.mode === "part") {
    const pick = (G.focus?.length ? full.filter((x) => G.focus.includes(x.key)) : sorted), sum = G.members ? count(v, { ...G, members: null }).total : total, twice = !G.members && sumOf(full, (x) => x.value) > total ? `A project with two ${manyName} counts for both.` : null, part = (x) => `${Math.round((x.value / sum) * 100)}%`;
    if (m.unit === "p" || m.id === "avg" || !pick.length) return end(`${note}That is an average already, so there is no share of a whole to give.`, []);
    if (pick.length <= 3) return end(`${note}${listOf(pick.map((x) => `**${say(x.key)}** has **${part(x)}**`))} of all ${m.unit === "n" ? m.name : `that is ${m.by.replace(/,.*$/, "")}`}${limits}: ${listOf(pick.map((x) => show(m, x.value)))} of ${show(m, sum)}.`, pick);
    return end([`${note}The share of each ${one} in ${m.unit === "n" ? `${sum} ${m.name}` : `the ${show(m, sum)} ${m.by.replace(/,.*$/, "")}`}${limits}:`, "", tableOf([upperFirst(one), "Share", m.col], sorted.slice(0, 14).map((x) => [say(x.key), part(x), show(m, x.value)])), ...(twice ? ["", twice] : [])], []);
  }
  if (G.mode === "nth") {
    const l = level(G.nth === -1 ? new Set(sorted.map((x) => x.value)).size - 1 : G.nth), r = G.nth === -1 ? "last" : RANK[G.nth];
    if (!l.length || (G.nth === 0 && !l.length)) return end(`${note}There is no ${r} one: ${full.length === 1 ? `only ${say(full[0].key)} has any` : `the ${full.length} ${manyName} share ${new Set(sorted.map((x) => x.value)).size === 1 ? "one place" : `${new Set(sorted.map((x) => x.value)).size} places`}`}.`, []);
    return end(`${note}${upperFirst(r)} ${l.length > 1 ? "are" : "is"} ${bold(names(l))} with ${l.length > 1 ? `${many(m, l[0].value)} each` : many(m, l[0].value)}${limits}${G.nth > 0 ? `, after ${listOf(names(lead))} (${show(m, lead[0].value)})` : ""}.`, l, l);
  }
  if (G.mode === "gap") {
    const second = level(1); if (!second.length || lead.length > 1) return end(`${note}There is no gap at the top: ${listOf(names(lead))} ${lead.length > 1 ? "are level" : "is the only one"} with ${many(m, lead[0].value)}.`, lead);
    const gap = m.unit === "p" ? `${round1(Math.abs(lead[0].value - second[0].value))} points` : show(m, Math.abs(lead[0].value - second[0].value));
    return end(`${note}By **${gap}**: ${bold(names(lead))} has ${many(m, lead[0].value)}, ${listOf(names(second))} ${second.length > 1 ? "have" : "has"} ${show(m, second[0].value)}.`, lead);
  }
  if (G.mode === "rank") {
    // Two named groups, side by side: "which has more?"
    if (G.members?.length === 2) {
      const [a, b] = [...kept].sort((x, y) => (y.value - x.value) * (G.low ? -1 : 1));
      if (!b) return end(`${note}Only **${say(a.key)}** has a figure here: ${many(m, a.value)}${limits}.`, [a]);
      if (a.value === b.value) return end(`${note}Neither has ${G.low ? (m.unit === "n" ? "fewer" : "less") : "more"}: ${bold(names([a, b]))} both have ${a.value ? `**${many(m, a.value)}**` : m.unit === "n" ? `no ${m.one}` : `nothing ${m.by.replace(/,.*$/, "")}`}${limits}.`, []);
      return end(`${note}**${say(a.key)}** has ${G.low ? (m.unit === "n" ? "fewer" : "less") : "more"}: ${a.value ? `**${many(m, a.value)}**` : m.unit === "n" ? `**no ${m.one}**` : "**nothing**"}${m.unit === "n" ? "" : ` ${m.by.replace(/,$/, "")}`}${limits}, against ${b.value ? show(m, b.value) : "none"} for ${say(b.key)}.`, [a]);
    }
    if (full.length === 1 && none.length && !low) return end(`${note}Only **${say(lead[0].key)}** has ${m.unit === "n" ? m.name : `anything ${m.by.replace(/,.*$/, "")}`}${limits}: **${show(m, lead[0].value)}**.`, lead);
    if (full.length === 1 && !none.length) return end(`${note}There is only one: **${say(lead[0].key)}**, with ${many(m, lead[0].value)}${limits}.`, lead);
    // Nobody is the lowest by being left out: the ones with nothing come first in the sentence.
    const zero = G.low && none.length ? (none.length > 8 ? `${countOf(none.length, one, manyName)} have` : `${bold(names(none))} ${none.length === 1 ? "has" : "have"}`) + ` ${m.unit === "n" ? `no ${m.unit === "n" && none.length === 1 ? m.one : m.name}` : `nothing ${m.by.replace(/,.*$/, "")}${limits} yet`}. Of the others, ` : "";
    const phrase = G.low ? m.least : m.most, tie = lead.length > 1, x = lead[0].value;
    // "The most" and "the fewest" read the same here, so the talk goes on with the most.
    if (tie && lead.length === full.length && !zero) G = { ...G, low: false };
    if (tie && lead.length === full.length) return end([`${note}${zero || (full.length === kept.length ? "All are level: " : "")}${lead.length > 8 ? `**${countOf(lead.length, one, manyName)}**` : bold(names(lead))} have ${many(m, x)} each${limits}.`, "", ...table(sorted)], zero ? none : []);
    return end([`${note}${zero}${lead.length > 6 ? `**${countOf(lead.length, one, manyName)}**` : bold(names(lead))} ${tie ? "have" : "has"} ${phrase}${limits}: **${show(m, x)}**${tie ? " each" : of(lead)}.`, "", ...table(sorted), ...(without ? ["", without] : [])], zero ? (none.length === 1 ? none : lead) : lead);
  }
  if (G.mode === "have" && !G.having && (m.unit === "p" || m.id === "avg")) return tellGroup(v, { ...G, mode: "rank" });
  if (G.mode === "have") {
    const same = lead.length === full.length, count1 = full.length === 1;
    if (count1) return end(`${note}Only **${say(lead[0].key)}** has ${m.unit === "n" ? m.name : `anything ${m.by.replace(/,.*$/, "")}`}${limits}: **${show(m, lead[0].value)}**${G.measure === "count" && lead[0].rows.length <= 4 ? `, ${listOf(lead[0].rows.map((p) => p.name))}` : ""}.`, lead);
    return end([`${note}**${full.length === kept.length && kept.length > 2 ? "All " : ""}${countOf(full.length, one, manyName)}** have ${m.unit === "n" ? m.name : `something ${m.by.replace(/,.*$/, "")}`}${limits}${same ? `, ${show(m, lead[0].value)} each` : `, ${lead.length > 3 ? countOf(lead.length, one, manyName) : bold(names(lead))} the most (${show(m, lead[0].value)}${lead.length > 1 ? " each" : ""})`}:`, "", ...table(sorted)], []);
  }
  // One line for each of them.
  const mean = m.unit === "p" || m.id === "avg";
  if (full.length === 1) return end(`${note}Only **${say(lead[0].key)}** has ${mean ? "a figure for this" : m.unit === "n" ? m.name : `anything ${m.by.replace(/,.*$/, "")}`}${limits}: **${show(m, lead[0].value)}**.`, lead);
  const first = `${mean ? "the highest is" : m.unit === "m" ? "the largest part is" : "the most are"} ${D.at} ${lead.length > 3 ? countOf(lead.length, one, manyName) : bold(names(lead))} (${show(m, lead[0].value)}${lead.length > 1 ? " each" : ""})`;
  return end([`${note}**${mean ? upperFirst(m.name) : many(m, total)}**${m.unit === "m" && !mean ? ` ${m.by.replace(/,$/, ",")}` : ""}${limits}${m.unit === "m" && !mean ? "," : ""} by ${one}${lead.length === full.length ? `, ${show(m, lead[0].value)} each` : `; ${first}`}:`.replace(/,,+/g, ","), "", ...table(inOrder), ...([without, rest && G.mode === "by" && m.unit !== "p" ? rest : null].filter(Boolean).length ? ["", [without, rest].filter(Boolean).join(" ")] : [])], [], inOrder);
}

/** Three turns that go on from here, each of them understood. */
function next(v, G, focus, all, m) {
  const w = lowWords(), out = [], late = G.conds.some((c) => /^(?:late|overdue)$/.test(c.id)), D = GROUPS[G.kind], enough = all.filter((x) => x.value).length > 1;
  if (!enough) { if (G.kind === "site" && focus.length === 1) return [`Which projects at ${focus[0].key} need attention?`, `Show the photos of ${focus[0].key}`]; return [v.isManager ? "Which of my projects need attention?" : "Where do we stand overall?", ...(v.isManager ? [] : ["Which projects need attention this week?"])]; }
  if (G.mode === "rank" || G.mode === "nth" || G.mode === "gap") out.push(G.low ? "And the most?" : m.unit === "n" ? "And the fewest?" : "And the least?"); else if (G.mode === "have" && G.measure === "count" && late) out.push("Why?"); else out.push(`Which ${D.one(w)} has the most?`);
  if (!D.records && !G.conds.some((c) => c.these)) {
    if (focus.length && focus.length <= 3 && focus.some((x) => x.rows.length)) out.push("Which projects are those?"); else if (late) out.push("Which projects are those?");
    if (G.measure === "count" && !late && !G.conds.some((c) => c.id === "past")) out.push("And by released budget?");
    if (!v.isManager) out.push(G.kind === "manager" ? `And the ${w.sites}?` : `And the ${w.managers}?`); else if (G.kind !== "stage") out.push("And by stage?");
  } else if (G.kind === "supplier") out.push(...(G.measure === "paid" ? ["Which payments were made this month?"] : ["Which orders have not arrived?", ...(v.rows("project_payments").length ? ["And by payments?"] : [])]));
  else if (G.kind === "month") out.push(...(G.measure === "paid" ? ["Who received the largest payments?"] : ["And by payments?"]), "What is due in the next 30 days?"); else out.push(G.measure === "projects" ? "And by released budget?" : "And by number of projects?");
  return out.slice(0, 3);
}

// ── a turn ──
const closedFor = (v, what) => ({ answer: `${what} not part of a project manager's view.`, kind: "closed", sources: [], projects: [], followups: ["Which of my projects need attention?", "What can a project manager do here?"] });
/** What the portal keeps by this group, for a question about something it does not keep. */
const keeps = (v, kind) => (kind === "supplier" ? (v.rows("inventory_items").length ? "their orders, what is still to come and what was paid" : "what was paid to them") : kind === "month" ? `${v.rows("project_cashflows").length ? "the plan, " : ""}payments, starts and planned finishes` : kind === "year" ? "projects, budget, released and spent" : `projects, how many of them are late, ${v.isManager ? "" : "open risks, "}and the budget recommended, approved, released and paid`);
export const notKept = (v, kind, what) => { const w = lowWords(), D = GROUPS[kind], one = D.one(w), l = `for each ${one}`; return { answer: `The portal does not keep ${what ? `“${what}”` : "that"} by ${one}. What it keeps ${l}: ${keeps(v, kind)}.`, kind: "groups", sources: [], projects: [], followups: kind === "supplier" ? (v.rows("inventory_items").length ? ["Which supplier has the largest orders?", "Which orders have not arrived?"] : ["Who received the largest payments?"]) : kind === "month" ? ["What is due in the next 30 days?"] : kind === "year" ? ["Projects by year"] : [`Projects by ${kind === "manager" && v.isManager ? "stage" : one}`, v.isManager ? "Which of my projects need attention?" : `Which ${D.many(w)} have late projects?`] }; };

/** The measure asked for, or the closest one the group keeps, with a word about it. */
function fit(G, asked) {
  const D = GROUPS[G.kind];
  if (D.records) { if (OWN[G.kind][asked]) return { ...G, measure: asked }; const near = NEAR[G.kind][asked] || NEAR[G.kind].first; return { ...G, measure: near }; }
  if (asked === "risks" || asked === "count" || MEASURES[asked]) return { ...G, measure: asked };
  return { ...G, measure: HOME[asked] || "count" };
}
const settle = (v, G) => {
  // "Best" and "worst" without a measure: the portal gives no marks, so the projects that need attention are counted.
  if (/^(?:best|worst)$/.test(G.sup)) {
    if (!bad(G) && !good(G)) { if (GROUPS[G.kind].records) { G.low = (G.sup === "worst") !== (G.kind === "month"); } else { G.note = "The portal gives no marks; this counts the projects that need attention."; G.conds = [...G.conds, PLAIN.attention()]; G.measure = "count"; G.low = G.sup === "best"; } }
    else G.low = bad(G) ? G.sup === "best" : G.sup === "worst";
  } else if (G.sup) G.low = G.sup === "down";
  return G;
};
const start = (G) => ({ conds: [], measure: "", level: "", members: null, mode: "by", low: false, nth: 0, note: "", limit: 0, ...G });
/** The talk on projects that goes on from a group answer. */
const talkOf = (v, r) => {
  const G = r.groups, D = GROUPS[G.kind]; if (D.records) return null;
  const few = r.focusRows?.length && r.focusRows.length <= 3 ? r.focusRows : null, back = few && D.back?.(v, few.map((x) => x.key));
  if (back) return { conds: [...G.conds.filter((c) => c.kind !== back.kind), back], fresh: [], ask: "list", field: "" };
  if (few?.some((x) => x.rows.length)) return theseTalk([...new Set(few.flatMap((x) => x.rows.map((p) => p.id)))]);
  if (G.members?.length && G.kind === "site") return { conds: [...G.conds.filter((c) => c.kind !== "site"), siteIs(G.members)], fresh: [], ask: "list", field: "" };
  if (G.members?.length && !G.conds.length) { const ids = [...new Set(count(v, G).pool.map((p) => p.id))]; return ids.length ? theseTalk(ids) : null; }
  return { conds: G.conds, fresh: [], ask: "list", field: "" };
};
const finish = (v, G) => {
  if (v.isManager && G.kind === "manager") return { answer: `You see the projects assigned to you; the ${lowWords().office} keeps the list of all ${lowWords().managers}.`, kind: "closed", sources: [page("Projects", "proj")], projects: [], followups: ["What stage are my projects at?", "Which of my projects need attention?"] };
  if (v.isManager && (G.measure === "risks" || G.conds.some((c) => c.kind === "risk"))) return closedFor(v, "The risk register is");
  const r = tellGroup(v, G), talk = talkOf(v, r), one = r.focusRows.length === 1 ? r.focusRows[0].key : "";
  delete r.focusRows;
  return { ...r, talk, on: one && G.kind === "site" ? { site: one } : one && G.kind === "manager" ? { person: { id: v.people.find((u) => u.full_name === one)?.id, name: one } } : undefined };
};
/** The groups of an answer another part has given ("Compare the sites", "Compare Northbridge and Lakeside"): what a next turn goes on with. */
export function groupsBehind(v, q) {
  const sites = q.names.sites, who = q.names.people, g = readGroup(q, v);
  if (g && !g.two && !g.rest && !g.kept && !g.closed && !g.measure && !g.sup && !g.conds.length && !GROUPS[g.kind].records && !(v.isManager && g.kind === "manager")) return start({ kind: g.kind, measure: "count", mode: "by" });
  if (sites.length > 1 && !q.named.project && / (?:compare|comparison|versus|vs|against|or|and|between) /.test(q.full)) return start({ kind: "site", members: sites, measure: "count", mode: "by", focus: [], order: sites });
  if (who.length > 1 && !v.isManager && !q.named.project && / (?:compare|comparison|versus|vs|against|or|and|between) /.test(q.full)) return start({ kind: "manager", members: who.map((x) => x.name), measure: "count", mode: "by", focus: [], order: who.map((x) => x.name) });
  return null;
}

/** The financial year of today, as SAP writes it: "26-27". */
const yearNow = (v) => { const y = Number(v.today.slice(2, 4)) - (Number(v.today.slice(5, 7)) < 7 ? 1 : 0); return `${y}-${y + 1}`; };
/** "And second priority?" behind the priorities: the one group these words name. */
const oneOf = (v, kind, conds) => { const c = conds[0], D = GROUPS[kind]; if (conds.length !== 1 || D.records || !(c.kind === kind || kind === "stage" && /^(?:finance|executive|management|sent|noProposal|closed)$/.test(c.id))) return ""; const keys = [...new Set(rowsFor(v, conds).flatMap((p) => D.keys(v, p)))]; return keys.length === 1 ? keys[0] : ""; };
const noMarks = (v, ctx) => ({ answer: "I do not rank people, and the portal gives them no marks. It shows what is due, what is late and what was said about it; the judgement stays with you.", kind: "groups", sources: [], projects: [], talk: ctx.talk || null, groups: ctx.groups || null, followups: v.isManager ? ["Which of my projects need attention?"] : [`Which ${lowWords().managers} have late projects?`, `Projects by ${lowWords().manager}`] });

/**
 * q = understand(), ctx = what the turn before was about ({ groups, talk }). → an answer with { groups, talk, on }, { projects talk } or null.
 */
export function groupTurn(v, q, ctx) {
  const plainQ = plainText(q);
  // Judging people is not what a portal is for.
  if (/ (?:would|should|can|could|shall)(?: (?:i|we|you))? (?:fire|sack|dismiss|promote|get rid of|blame|punish|reward) /.test(q.full) || / (?:rate|score|grade|judge|evaluate|assess) (?:the |our |my |your |these |those )?(?:project )?(?:managers?|people|team|them|him|her)(?= )/.test(plainQ)) return noMarks(v, ctx);
  const prev = ctx.groups || null, g = readGroup(q, v), opened = OPENER.exec(plainText(q))[0].trim().length > 0, talk = ctx.talk?.conds?.length ? ctx.talk : null;
  if (g?.two) return null;
  // "Sites with more than 40%?" behind shares or progress: a limit on what the table shows.
  const pct = prev && !GROUPS[prev.kind].records && (prev.measure === "progress" || /^share/.test(prev.measure)) && (!g || g.kind === prev.kind && (!g.measure || g.measure === "count" || g.measure === prev.measure)) && / (more than|over|above|at least|less than|fewer than|under|below|at most|exactly) (\d{1,3}(?:\.\d+)?) ?(?:%|percent|per cent)?(?= *$| (?:released|paid|complete|done) *$)/.exec(plainQ);
  if (pct && / (?:which|who|what|only|just|those|the ones|with|has|have|above|over|below|under) /.test(plainQ) && !/ projects? /.test(plainQ)) return finish(v, { ...prev, was: "", sup: "", note: "", nth: 0, low: false, focus: undefined, order: undefined, members: prev.limited ? null : prev.members, mode: "have", having: { op: pct[1], x: Number(pct[2]) } });
  const span = / (?:per|by|each|every|which|what|busiest|a) (?:is the )?(?:busiest )?(quarter|weekday|week|day)(?= )/.exec(plainQ);
  if (span && !g && !/ (?:next|this|last|coming|past) /.test(plainQ) && / (?:projects?|budgets?|payments?|paid|planned|released|finish\w*|busiest|best|worst|most|least) /.test(plainQ)) return { answer: `The portal counts by month and by financial year, not by ${span[1]}.`, kind: "groups", sources: [], projects: [], talk, groups: prev, followups: ["What is planned per month?", "How many projects finish each month?"] };
  if (g) {
    if (g.closed) return closedFor(v, "The risk register is");
    if (g.kept) return notKept(v, g.kind, g.kept);
    // "Which site is second?"
    const place = prev?.kind === g.kind && /^ (?:(?:is|are|comes?|came|was|has|the|in|on) )*(second|third|fourth|fifth|last|2nd|3rd)(?: (?:place|one|most|largest|biggest|highest))? $/.exec(` ${(g.rest || "").trim()} `);
    if (place) return finish(v, { ...prev, was: "", note: "", mode: "nth", focus: undefined, order: undefined, nth: { second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, fifth: 4, last: -1 }[place[1]] });
    if (prev && /^ (?:(?:has|have|got|with|had) )*(?:none|nothing|zero)(?: at all)? $/.test(` ${(g.rest || "").trim()} `)) return finish(v, { ...fit({ ...prev, kind: g.kind, members: null }, prev.measure), was: "", note: "", mode: "without", focus: undefined, order: undefined });
    if (g.rest) return null;
    if (g.having && !g.measure && !g.conds.length && prev) return finish(v, { ...fit({ ...prev, kind: g.kind, members: null }, prev.measure), was: "", sup: "", note: "", low: false, focus: undefined, order: undefined, mode: "have", having: g.having });
    if (g.limit && !g.measure && !g.conds.length && g.sup !== "best" && g.sup !== "worst" && !GROUPS[g.kind].records) g.measure = "rec";
    // "Only his projects by stage" when nobody was named: ask, never count everybody's.
    const his = / (?:his|her) /.test(q.full) && !g.conds.some((c) => c.kind === "manager"), him = his && (talk || { conds: [] }).conds.concat(prev?.conds || []).find((c) => c.kind === "manager");
    if (him) g.conds = [...g.conds, him]; else if (his) return { answer: `Please name the ${lowWords().manager}.`, kind: "groups", sources: [], projects: [], groups: prev, talk, followups: v.isManager ? ["Which of my projects need attention?"] : [`Projects by ${lowWords().manager}`] };
    const one = prev?.kind === g.kind && (!g.measure || g.measure === "count") && !g.sup && opened ? oneOf(v, g.kind, g.conds) : "";
    if (one) return finish(v, { ...prev, was: "", sup: "", note: "", nth: 0, focus: undefined, order: undefined, mode: "one", pick: one, members: null });
    const them = / (?:them|those|these|they|of it|of that|of this|of the (?:late|closed|approved)) /.test(q.full), bare = !g.measure && !g.conds.length;
    if (g.how === "also" && !prev) return null;
    if (!g.words && g.how === "how many") return null;              // "how many sites are there?"
    if (GROUPS[g.kind].records && !(bare && prev?.kind === g.kind) && !has(v, g.kind, fit(start({ kind: g.kind }), g.measure || "first").measure)) { if (g.kind === "month" && !g.measure) g.measure = "finish"; else return null; }
    let G = start({ kind: g.kind, conds: g.conds, level: g.level, sup: g.sup, limit: g.limit || 0, asMeasure: g.how === "compare" });
    if (bare && (opened || them || !g.sup || prev?.kind === g.kind) && (prev || talk) && g.how !== "compare") {
      // "And the managers?", "by stage?", "who has the most?": the conditions and the measure of the turn before.
      const from = prev || { conds: talk.conds, measure: talk.ask === "figure" && MEASURES[talk.field] ? talk.field : talk.ask === "risks" && !v.isManager ? "risks" : "count", level: talk.level || "" };
      G.conds = from.conds.filter((c) => c.kind !== g.kind); G.level = from.level;
      G = fit(G, from.measure || "count");
      if (prev && prev.kind === g.kind) G.members = prev.members;
      if (GROUPS[g.kind].records && prev && !GROUPS[prev.kind].records) G.note = OWN[g.kind][from.measure] || G.measure === NEAR[g.kind][from.measure] ? "" : "";
      G.mode = g.sup ? "rank" : prev && /^(?:rank|have)$/.test(prev.mode) ? prev.mode : g.how === "which" && G.conds.length ? "have" : "by"; if (!g.sup && prev) G.low = prev.low;
    } else {
      if (bare && !g.sup && g.how !== "compare" && g.how !== "by" && !/^(?:centre|region|goal|priority)$/.test(g.kind)) return null;                     // "which sites do we have?"
      if (bare && g.how === "compare") return null;                                                // the comparison of ask.js, with everything it knows
      if (them && (prev || talk)) G.conds = [...(prev || talk).conds.filter((c) => !g.conds.some((x) => x.kind === c.kind)), ...g.conds];
      G = fit(G, g.measure || (GROUPS[g.kind].records ? "first" : g.sup && !/^(?:best|worst)$/.test(g.sup) && /largest|biggest|highest|smallest|lowest|larger|bigger|smaller/.test(g.word) ? "rec" : "count"));
      if (g.having) G.having = g.having;
      if (bare && !g.sup) g.how = "by";
      G.mode = g.having && !g.sup ? "have" : g.none ? "without" : g.sup ? "rank" : g.how === "by" || g.how === "compare" ? "by" : "have";
    }
    // "Per site: projects, late, risks, released": one figure at a time, and the answer says so.
    if (/:[^:]*,[^:]*,/.test(q.text || "") && g.how === "by") G = { ...start({ kind: g.kind }), measure: "count", note: "One table holds a few figures; ask for late projects, open risks or payments as the next question." };
    if (G.kind === "manager" && /^(?:best|worst)$/.test(g.sup) && !bad(G) && !good(G)) return noMarks(v, ctx);
    if (g.sup) settle(v, G);
    return finish(v, G);
  }
  // No group named: does it go on with the one before?
  const t0 = plainText(q), t = ` ${t0.replace(OPENER, " ").trim()} `, words = t.trim().split(" ").length, each = / (?:each|apiece|every one|each one|each of them)(?= )/.test(t);
  // "Compare those" behind the first two of a list.
  if (prev && /^ compare (?:those|them|these|the)(?: (?:two|2|first two|top two))? $/.test(t0.replace(/^ (?:and|ok|so|now|please) /, " ")) && prev.order?.length > 1) return finish(v, { ...prev, was: "", sup: "", note: "", nth: 0, focus: undefined, order: undefined, mode: "rank", low: false, members: (prev.shown || prev.order).slice(0, 2) });
  if (!prev && /^ (?:how (?:many|much) )?(?:(?:is|are|of|for|in|on) )*(?:each|apiece)(?: one| of them)? $/.test(t) && !(each && { who: 1, where: 1 }[talk?.ask]) && !talk?.conds.some((c) => /^(?:review|open|notApproved)$/.test(c.id))) return { answer: `For each what? By ${lowWords().site}, by stage or by priority, for example.`, kind: "groups", sources: [], projects: [], talk, groups: null, followups: [`By ${lowWords().site}`, "By stage", "By priority"] };
  if (!prev) {
    // "How many each?" after the projects under review: by their stage, the groups of that answer.
    const by = each && !/ how much /.test(t) && { who: "manager", where: "site" }[talk?.ask]; if (by && !(by === "manager" && v.isManager)) { const r = readRest(t.replace(/ (?:each|apiece)(?: one| of them)?(?= )/, " "), v, by); if (!r.rest && !r.conds.length) return finish(v, fit(start({ kind: by, conds: talk.conds }), r.measure || "count")); }
    if (each && talk && talk.conds.some((c) => /^(?:review|open|notApproved)$/.test(c.id)) && !/ how much /.test(t)) { const r = readRest(t.replace(/ (?:each|apiece)(?: one| of them)?(?= )/, " "), v, "stage"); if (!r.rest && !r.conds.length) return finish(v, fit(start({ kind: "stage", conds: talk.conds }), r.measure || "count")); }
    return null;
  }
  const D = GROUPS[prev.kind], go = (more) => finish(v, { ...prev, was: "", sup: "", note: "", nth: 0, focus: undefined, order: undefined, ...more });
  if (words > 16) return null;
  // Back to the projects.
  if (!D.records && (/^ (?:(?:which|what|show|list|name|see|give|tell|open)(?: me| us)?(?: the| all| all the)? (?:projects?|ones?)|(?:which|what) (?:projects|ones)|(?:show|list|name|see|give)(?: me| us)? (?:them|those|these)(?: projects| all)?|which are (?:those|they|these))(?: (?:are|is|were) (?:those|these|they|that|this|it|included|meant))?(?: (?:exactly|please|then|by name))* $/.test(t))) return { back: true };
  if (/^ (?:what|which) are (?:they|those|these) $|^ (?:show|list|name|tell)(?: me)? (?:them|those) $/.test(t) && !D.records) return { back: true, what: true };
  if (/^ (?:(?:the )?(?:difference|gap|distance)|by how (?:much|many)|(?:what|how (?:big|large)) is the (?:difference|gap)|how (?:many|much) more)(?: (?:between (?:them|(?:the )?(?:two|first and (?:the )?second|1st and 2nd))|is that|then|exactly))* $/.test(t)) return go({ mode: "gap" });
  const nth = /^ (?:(?:which|who|what)(?: \w+)? (?:is|has|comes|was|are|come) )?(?:the |in )?(second|third|fourth|fifth|last|next|next one|number (?:two|2|three|3)|2nd|3rd|runner up)(?: one| place| most| largest| biggest| highest| best)?(?: (?:then|please|in line))? $/.exec(t);
  if (nth) { const n = { second: 1, "2nd": 1, "number two": 1, "number 2": 1, "runner up": 1, third: 2, "3rd": 2, "number three": 2, "number 3": 2, fourth: 3, fifth: 4, last: -1, next: prev.mode === "nth" ? prev.nth + 1 : 1, "next one": prev.mode === "nth" ? prev.nth + 1 : 1 }[nth[1]]; return go({ mode: "nth", nth: n }); }
  if (/^ (?:why|why (?:is|are|so|does|do) (?:that|it|this|they|many|few|much|there|he|she|so many|so much|late)(?: so)?(?: (?:so|like that|the case|late|many|few|much|have so many))?|how come|what is the reason|for what reason) $/.test(t)) return { why: true };
  if (/^ (?:(?:(?:what|which|how (?:much|many|big))(?: is| s)?(?: the| a| of the| of)? )?(?:share|percentage|percent|per cent|part|total)|(?:as|in) (?:a )?(?:share|percentage|percent))(?: (?:is|are|of|the|that|this|it|they|them|those|all|total|whole|portfolio|for each|each))* $/.test(t) && !/ (?:released|paid) /.test(t)) return go({ mode: "part", focus: prev.focus });
  if (/^ (?:how (?:many|much) is that (?:in total|altogether|together)|(?:in|the) total|(?:all )?together|altogether|(?:what is )?the (?:total|sum)) $/.test(t)) { const { m, total } = count(v, prev), r = go({ mode: "by" }); return { ...r, answer: `${m.unit === "p" ? "Over all" : "Together"}: **${many(m, total)}**${m.unit === "m" ? ` ${m.by.replace(/,$/, "")}` : ""}${prev.conds.length && prev.measure !== "count" ? ` on ${nounOf(v, prev.conds)}` : ""}.` }; }
  // One of the groups by its name: "and Lakeside?" Another site or person: a condition.
  const its = prev.kind === "site" ? q.names.sites : prev.kind === "manager" ? q.names.people.map((x) => x.name) : [];
  const bareNames = !clean(` ${q.s.replace(OPENER, " ").replace(/ (?:compared?|versus|vs|with|against|how|what|about|does|do) /g, " ")} `);
  if (its.length === 1 && bareNames && (opened || words <= 4)) return go({ mode: "one", pick: its[0], members: prev.members?.includes(its[0]) ? prev.members : null });
  if (q.any && !q.names.sites.length && !q.names.people.length) return null;
  if (/ (?:owe|owed|owing|debts?|unpaid invoices?|invoices? due) /.test(t0) && prev.kind === "supplier") return { ...notKept(v, "supplier", "what is still owed"), groups: prev, talk: ctx.talk || null };
  // "Is this year better?", "and this month?"
  if (/^ (?:(?:which|who|what)(?: ones?| \w+)? )?(?:has|have|got|with|had) (?:none|nothing|zero|no one)(?: at all)? $/.test(t)) return go({ mode: "without" });
  if (/^ (?:is|are|was|were) (?:that|this|it|they|those|these) (?:a lot|lots|much|many|high|low|normal|ok|okay|bad|good|big|small|little)(?: or not)? $/.test(t)) return go({ mode: "part", focus: prev.focus });
  const now = D.order && prev.kind !== "stage" && prev.kind !== "priority" && new RegExp(` (?:this|the current) ${prev.kind} `).test(t) && words <= 6 && !/ projects? /.test(t) ? (prev.kind === "month" ? v.today.slice(0, 7) : yearNow(v)) : null;
  if (now) return go({ mode: "one", pick: now, members: null });
  if (/^ (?:(?:what|how much|how many) (?:is|are)?(?: that)? ?)?(?:the )?(?:grand |sub )?(?:total|totals|sum|sum total|in total|altogether|all together|overall)(?: (?:is|of|that|all|them|then|is that))* $/.test(t)) return go({ mode: "by" });
  // "Who is over 200K?", "only those above 100K": a limit on the group.
  const lim = / (more than|over|above|at least|less than|fewer than|under|below|at most|exactly) (\d[\d.,]*) ?(k|m|thousand|million)?(?: (?:dollars?|euros?|pounds?|dirhams?|riyals?|rupees?|usd|eur|gbp|aed|sar|pkr|of them))? $/.exec(t);
  if (lim && /^ (?:(?:who|which|what|only|just|those|these|them|ones?|the|show|me|is|are|has|have|got|with|that|of) )+$/.test(`${t.slice(0, lim.index)} `)) return go({ mode: "have", members: prev.limited ? null : prev.members, having: { op: lim[1], x: Number(lim[2].replace(/,/g, "")) * ({ k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }[lim[3]] || 1) } });
  // "And the month after?", "back to all sites", "is he better than the others?"
  const step = D.order && prev.focus?.length === 1 && / (after|before|next|previous|following|later|earlier) /.exec(t);
  if (step && words <= 5 && !/ projects? /.test(t)) { const order = D.order(count(v, { ...prev, members: null }).rows.map((x) => x.key)), to = order[order.indexOf(prev.focus[0]) + (/before|previous|earlier/.test(step[1]) ? -1 : 1)]; if (to) return go({ mode: "one", pick: to, members: null }); return { answer: `There is no ${D.one(lowWords())} ${/before|previous|earlier/.test(step[1]) ? "before" : "after"} that one with a figure.`, kind: "groups", sources: [], projects: [], groups: prev, talk: ctx.talk || null, followups: ["Where do we stand overall?"] }; }
  if (new RegExp(`^ (?:(?:go |back |now |to |for |show |me |with |again ))*(?:all|every)(?: (?:the|of|them|projects?|${wordsFor("site")}|${wordsFor("manager")}|${wordsFor(prev.kind)}))+(?: again)? $`).test(t)) return go({ mode: "by", members: null, conds: prev.conds.filter((c) => !/^(?:site|manager)$/.test(c.kind)) });
  if (prev.focus?.length === 1 && / (?:better|worse|good|bad)(?: than (?:the )?(?:others?|rest|average|most))? $/.test(t) && !D.records) return go({ mode: "one", pick: prev.focus[0], note: "The portal gives no marks, only figures." });
  // "What was planned that month?", "how does that compare with the plan?": the one in focus, by another measure.
  const at = prev.focus?.length === 1 && new RegExp(` (?:for |in |at |of |with |from |by |to )?(?:that|this|the same|its|their) (?:${wordsFor(prev.kind)})(?= )`).exec(t), set = prev.focus?.length === 1 && / compare[sd]? (?:with|to|against) /.test(t);
  if (at || set) { const x = readRest(` ${t.replace(at ? at[0] : / $/, " ").replace(/ (?:how|what about|compare[sd]?|with|against|to|that|this|it)(?= )/g, "").trim()} `, v, prev.kind); if (!x.rest && x.measure && !x.conds.length && !x.closed) return go({ ...fit({ ...prev }, x.measure), level: x.level, mode: "one", pick: prev.focus[0], was: x.measure !== prev.measure ? prev.measure : "" }); }
  // Anything with a subject of its own starts anew.
  const r = readRest(` ${t.replace(/ (?:each|apiece|every one)(?: one| of them)?(?= )/, " ").replace(/^ (?:by|sort(?:ed)? (?:them |it |that )?by|rank(?:ed)? (?:them |it )?by|order(?:ed)? (?:them |it )?by|in terms of|measured (?:by|in)|according to)(?: the)?(?= )/, " ").replace(/^ (?:which|who|where|what)(?: one| of (?:them|these|those|the two)| two)?(?: (?:has|is|have|are|had|comes))?(?= )/, " ").trim()} `, v, prev.kind);
  if (/ of (?:his|her|their|its) projects? | (?:his|her|their|its) (?:late |approved |open )?projects? /.test(t0)) return null;
  const own = / (?:which|what|how many|show|list) (?:\w+ ){0,2}projects? (?:are|is|have|has|do|did|was|were|need|will) /.test(t0) && !r.sup && !each || / (?:top|largest|biggest|smallest|cheapest|most expensive|highest|lowest)(?: (?:\d+|two|three|four|five|six|ten))? projects? /.test(t0) || / (?:how many|how much) /.test(t0) && !each && !r.sup;
  if (r.closed) return closedFor(v, "The risk register is");
  if (own || r.rest) return r.kept && !own ? notKept(v, prev.kind, r.kept) : null;
  if (r.kept) return notKept(v, prev.kind, r.kept);
  const conds = [...prev.conds.filter((c) => !r.conds.some((x) => x.kind === c.kind)), ...r.conds], fragment = opened || each || r.sup || /^ (?:which|who)(?: ones?| of them)? (?:has|have|is|are|had) / .test(t) || / (?:only|just|by) /.test(` ${t0} `) || words <= 3;
  if (!fragment) return null;
  let G = { ...prev, conds, level: r.level || (r.measure ? "" : prev.level), sup: r.sup, note: "", nth: 0, focus: undefined, order: undefined };
  // After "compare them by late projects", "now by open risks" counts all risks, not those of the late projects.
  if (r.measure && r.measure !== "count" && !r.conds.length && prev.asMeasure && prev.measure === "count") G.conds = prev.conds.filter((c) => /^(?:site|manager|world)$/.test(c.kind));
  // "And what about second priority?" behind the priorities: that one of them.
  if (prev.kind === "stage" && t === " approved " && opened) return go({ mode: "one", pick: STAGE.approved, members: null });
  const one = (!r.measure || r.measure === "count" && !/ projects? /.test(t)) && !r.sup && words <= 7 ? oneOf(v, prev.kind, r.conds) : "";
  if (one) return go({ mode: "one", pick: one, members: null });
  if (r.having) return finish(v, { ...fit(G, r.measure || prev.measure), members: prev.limited ? null : prev.members, mode: "have", having: r.having });
  // "And fewer open risks?" counts all risks of the two sites, not those of their late projects.
  if (r.measure && r.measure !== "count" && r.sup && !r.conds.length && prev.members?.length === 2) G.conds = prev.conds.filter((c) => /^(?:site|manager|world)$/.test(c.kind));
  // Other projects, other groups; "which of these" keeps to the ones that were shown.
  if (r.conds.length && prev.members && prev.members.length !== 2) G.members = null;
  if (prev.shown && / of (?:these|those|them) /.test(t0)) G.members = prev.shown;
  if (r.measure) G = fit(G, r.measure); else if (r.conds.length && /^(?:risks)$/.test(prev.measure) === false && GROUPS[prev.kind].records === undefined && prev.measure === "count") G.measure = "count";
  if (each && / how much /.test(t0) && !r.measure) G = measureOf(v, prev).unit === "m" ? G : fit(G, "rec");
  if (each && / how many /.test(t0) && !r.measure && measureOf(v, prev).unit !== "n") G = fit(G, "count");
  if (!r.sup && !each && !r.measure && !r.conds.length) return null;
  if (r.sup) { G.mode = "rank"; if (G.kind === "manager" && /^(?:best|worst)$/.test(r.sup) && !bad(G) && !good(G)) return noMarks(v, ctx); settle(v, G); } else { G.mode = r.none ? "without" : each || prev.mode === "one" || prev.mode === "nth" || prev.mode === "gap" ? "by" : prev.mode === "without" ? "have" : prev.mode; }
  if (/^(?:rank|have|by)$/.test(G.mode) && prev.mode === "without") G.members = null;
  return finish(v, G);
}
const has = (v, kind, id) => OWN[kind][id].rows(v, null).length > 0;

/** "Which projects are those?" and "why?" after a group answer. */
export function groupProjects(v, ctx, { why, what }) {
  const G = ctx.groups, t = ctx.talk, w = lowWords(); if (!t) return why ? { answer: "The portal keeps the figures here, not a reason for them.", kind: "groups", projects: [], sources: [], followups: ["Where do we stand overall?"], groups: G } : null;
  const list = rowsFor(v, t.conds);
  if (what && G.measure === "risks" && t.conds.length) why = true;
  if (!why) {
    if (!list.length) return null;
    if (!t.conds.length && !G.focus?.length && G.measure === "count") return null;
    // The projects behind a number of risks, photos or items are the ones that have them, not all at the place.
    if (!/^(?:count|rec|req|avg|progress|share|sharePaid)$/.test(G.measure) && !MEASURES[G.measure]?.name.includes("budget") && G.measure !== "paid") { const m = measureOf(v, G), ids = list.filter((p) => m.of(v, [p]) > 0).map((p) => p.id); if (!ids.length) return null; const t2 = G.measure === "risks" && !G.level ? { ...t, conds: [...t.conds.filter((c) => c.kind !== "risk"), PLAIN.hasRisk()] } : theseTalk(ids); return { ...tellTalk(v, { ...t2, fresh: [], ask: "list" }), talk: t2 }; } const m = G.measure === "count" || G.measure === "risks" ? "" : MEASURES[G.measure] && /^(?:rel|paid|appr|req)$/.test(G.measure) ? G.measure : ""; const r = tellTalk(v, m ? { ...t, fresh: [], ask: "figure", field: m } : { ...t, fresh: [], ask: "list" }); return r && { ...r, talk: r.these ? theseTalk(r.these) : t };
  }
  if (t.conds.some((c) => /^(?:late|overdue)$/.test(c.id)) || (G.conds.length && list.some((p) => v.running(p) && (v.late(p) || v.behind(p))) && G.conds.some((c) => c.id === "attention"))) return { ...tellTalk(v, { ...t, fresh: [], ask: "why" }), talk: t, groups: G };
  if (G.measure === "risks" && t.conds.length) return { ...tellTalk(v, { ...t, fresh: [], ask: "risks", level: G.level }), talk: t, groups: G };
  // Items, photos, messages, risks: the projects that have them, each with its own number.
  const M1 = G.measure === "count" ? null : measureOf(v, G);
  if (M1?.unit === "n" && !GROUPS[G.kind].records && M1.of) {
    const own = list.map((p) => [p, M1.of(v, [p])]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]), at = ctx.on?.site || ctx.on?.person?.name;
    if (own.length) return { answer: [`The portal keeps no reason for a number, but it shows what is behind it${at ? ` for **${at}**` : ""}:`, "", tableOf(["Project", upperFirst(w.site), M1.col], own.slice(0, 8).map(([p, x]) => [p.name, p.campus, String(x)])), ...(own.length > 8 ? ["", `The first 8 of ${own.length}.`] : [])].join("\n"), kind: "groups", projects: [], sources: [page("Projects", "proj")], followups: ["Which of them is the largest?", ...(v.isManager ? [] : ["Who manages them?"])], groups: null, talk: theseTalk(own.map((x) => x[0].id)) };
  }
  const f = MEASURES[G.measure] && /^(?:rec|appr|rel|paid|req)$/.test(G.measure) ? G.measure : "rec", rows = [...list].filter((p) => G.measure === "count" || amountOf(p, f) > 0).sort((a, b) => amountOf(b, f) - amountOf(a, f)), who = ctx.on?.site || ctx.on?.person?.name;
  if (!rows.length) return { answer: `The portal keeps the figures, not a reason for them.`, kind: "groups", projects: [], sources: [], followups: [`Projects by ${G.kind === "manager" ? "stage" : w.site}`], groups: G, talk: t };
  return { answer: [`The portal keeps no reason for a number, but it shows what is behind it${who ? ` for **${who}**` : ""}:`, "", tableOf(["Project", ...(G.kind === "site" && who ? [] : [upperFirst(w.site)]), "Stage", capital(MEASURES[f].by.split(" ")[0])], rows.slice(0, 8).map((p) => [p.name, ...(G.kind === "site" && who ? [] : [p.campus]), STAGE[p.workflow_stage] || "—", money(amountOf(p, f))])), ...(rows.length > 8 ? ["", `The first 8 of ${rows.length}.`] : [])].join("\n"), kind: "groups", projects: [], sources: [page("Projects", "proj")], followups: ["Which of them is the largest?", ...(v.isManager ? [] : ["Who manages them?"])], groups: G, talk: t };
}
