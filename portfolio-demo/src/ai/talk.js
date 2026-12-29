// What a talk is about, turn after turn: the one place where its conditions are kept, narrowed and exchanged.
//
//   "Which projects are late?"      conditions [late]                ask list
//   "how many are at Hillview?"     conditions [late, at Hillview]   ask count     "Of the 4 late projects, 1 is at Hillview"
//   "and at Lakeside?"              conditions [late, at Lakeside]   the site is exchanged, the rest stays
//   "how much is released on them?" the same conditions              ask released
//
// readTalk     one question → its conditions, what it asks, and the words that were not understood (then nobody guesses here)
// goesOn       does a question go on with the talk, or does it start anew? (a pronoun, "and …", or a fragment without a subject)
// nextTalk     the conditions of the turn before and the new ones, put together
// tellTalk     the answer, counted from the rows that carry every condition
// swapped      for the subjects that do not count projects (photos, payments of a month …): the question before with the new place, person or time in it
import { NUMBERS, STAGE, STOP_WORDS, bullets, countOf, dayText, listOf, lowWords, money, rateNow, share, sumOf, tableOf, upperFirst, wordsOf } from "./say.js";
import { attention, behindBy, behindLine, chip, holdUp, page, pastChip, percentDone, projectSource } from "./facts.js";
import { findPeriod } from "./period.js";

const n0 = (x) => Number(x) || 0;

// ── conditions ──
// { kind, id, test(v)(project), adj | post | owner = its place in "the 4 late projects at Hillview", one / many = what is said of one or several }
const adj = (id, kind, word, test, one = `is ${word}`, many = one.replace(/^is /, "are ").replace(/^has /, "have ")) => ({ kind, id, adj: word, test, one, many });
const post = (id, kind, one, test, words) => { const many = one.replace(/^is /, "are ").replace(/^has /, "have ").replace(/^(finish|start)(?:e?s)\b/, "$1"); return { kind, id, post: words || many.replace(/^are /, "").replace(/^have /, "with ").replace(/^(?=finish|start)/, "that "), test, one, many }; };
const stageIs = (...s) => () => (p) => s.includes(p.workflow_stage);
const done = (p) => p.workflow_stage === "closed" || p.status === "closed";
export const PLAIN = {
  noManager: () => post("noManager", "manager", `has no ${lowWords().manager}`, (v) => (p) => !v.managers(p.id).length && !done(p)),
  hasManager: () => post("hasManager", "manager", `has a ${lowWords().manager}`, (v) => (p) => v.managers(p.id).length > 0),
  noProposal: () => post("noProposal", "stage", "has no proposal yet", stageIs("pdd_not_submitted")),
  noRelease: () => post("noRelease", "release", "has nothing released yet", () => (p) => !n0(p.amount_released) && !done(p)),
  hasRelease: () => post("hasRelease", "release", "has a released budget", () => (p) => n0(p.amount_released) > 0),
  noPayment: () => post("noPayment", "payment", "has nothing paid yet", () => (p) => !n0(p.payments_made) && !done(p)),
  hasPayment: () => post("hasPayment", "payment", "has payments made", () => (p) => n0(p.payments_made) > 0),
  over: () => post("over", "budget", "is over budget", (v) => v.over), within: () => post("within", "budget", "is within budget", (v) => (p) => v.running(p) && v.metrics(p.id).budget_flag === "within"),
  overdue: () => post("overdue", "state", "is past the planned finish", (v) => v.late),
  late: () => adj("late", "state", "late", (v) => (p) => v.running(p) && (v.late(p) || v.behind(p))),
  onTime: () => post("onTime", "state", "is on schedule", (v) => (p) => v.running(p) && v.metrics(p.id).schedule_flag === "on_time"),
  notStarted: () => post("notStarted", "state", "has not started", () => (p) => !p.actual_start_date && !done(p), "that have not started"),
  running: () => post("running", "state", "is in progress", () => (p) => p.workflow_stage === "approved" && !!p.actual_start_date),
  notApproved: () => post("notApproved", "stage", "is not approved yet", (v) => (p) => !v.approved(p)),
  approved: () => adj("approved", "stage", "approved", (v) => v.approved),
  closed: () => adj("closed", "stage", "closed", () => done), open: () => adj("open", "stage", "open", () => (p) => !done(p), "is still open"),
  review: () => post("review", "stage", "is under review", stageIs("df_review", "ed_review", "mt_review")),
  finance: () => post("finance", "stage", "is at finance review", stageIs("df_review")), executive: () => post("executive", "stage", "is at executive review", stageIs("ed_review")), management: () => post("management", "stage", "is at management review", stageIs("mt_review")),
  sent: () => post("sent", "stage", "is at the stage “Proposal submitted”", stageIs("identified")),
  first: () => adj("first", "priority", "top-priority", () => (p) => p.priority === "top_priority", "has top priority"), second: () => adj("second", "priority", "second-priority", () => (p) => p.priority === "second_priority", "has second priority"), third: () => adj("third", "priority", "third-priority", () => (p) => p.priority === "third_priority", "has third priority"),
  attention: () => post("attention", "attention", "needs attention", (v) => { const hot = new Set(attention(v, v.projects).map((x) => x.p.id)); return (p) => hot.has(p.id); }, "that need attention"),
  noRisk: () => post("noRisk", "risk", "has no open risk", (v) => (p) => !v.risks(p.id).length), risky: () => post("risky", "risk", "has a high or critical risk", (v) => (p) => v.risks(p.id).some((r) => /critical|high/.test(r.severity))), hasRisk: () => post("hasRisk", "risk", "has an open risk", (v) => (p) => v.risks(p.id).length > 0),
  changed: () => post("changed", "changed", "has a change request", (v) => (p) => !!p.pcr || v.changes(p.id).length > 0),
  investment: () => ({ kind: "world", id: "investment", adj: "investment", test: () => (p) => p.portfolio === "investment", one: "is an investment project", many: "are investment projects" }),
  past: () => ({ kind: "world", id: "past", adj: "past", test: () => () => true, one: "is a past project", many: "are past projects" }),
};
PLAIN.attention.many = "need attention";
const NO = "(?:no|without|missing|lacks?|lacking|not have(?: an?| any)?|not got(?: an?| any)?)", REV = "(?: review| stage| approval)?", AT = "(?:at |in |with |under |for |by |waiting (?:for |at |in )?|awaiting )(?:the )?";
/** The words of the conditions, tried from the top: what is found is taken out of the question. */
const WORDS = [
  [`(?:${NO} (?:any |an? )?(?:project )?(?:managers?|pms?)|unassigned|nobody (?:manages|runs|leads)(?: them| it)?)(?: yet)?`, "noManager"],
  [`(?:have|has|with) (?:an? )(?:project )?manager`, "hasManager"],
  [`(?:${NO} (?:any |an? |their |its )?(?:submitted )?(?:proposals?|pdds?)(?: submitted)?|(?:proposals?|pdds?) (?:(?:is|are|has|have|been|still) )*not (?:yet )?(?:been )?submitted|(?:has |have )?not (?:yet )?(?:been )?submitted(?: (?:an? |any |their |its |the )?(?:proposals?|pdds?))?)(?: yet)?`, "noProposal"],
  [`(?:(?:nothing|no (?:budget |money |funds? )?)(?: has been| is| was)? ?released?|not (?:yet )?(?:been )?released)(?: yet)?`, "noRelease"], [`(?:nothing|no (?:budget |money )?)(?: has been| is| was)? ?(?:paid|payments?)(?: made)?(?: yet)?|not (?:yet )?(?:been )?paid(?: yet)?`, "noPayment"],
  ["(?:over|above|exceed(?:s|ed|ing)?)(?: the| their| its)?(?: approved)? budget|over ?spent", "over"], ["(?:within|under|on|in)(?: the| their| its)?(?: approved)? budget", "within"],
  ["over ?due|past (?:the |their |its )?(?:planned )?(?:finish|end|deadline|due)(?: dates?)?|(?:missed|passed) (?:the |their |its )?(?:planned )?(?:deadline|finish|end)(?: dates?)?", "overdue"],
  ["(?:on|ahead of) (?:the |their |its )?(?:time|track|schedule|plan)", "onTime"], ["(?:running |run |getting )?(?:late|delayed|delays?|behind|slipping|slipped)(?: (?:the |their |its )?(?:schedule|plan|time))?|not on (?:time|track|schedule|plan)", "late"],
  ["not (?:yet )?(?:been )?(?:started?|begun)(?: yet)?|(?:still |yet )to start|unstarted", "notStarted"], ["(?:in|under) (?:progress|execution|way)|underway|running|active|ongoing|on going|being executed", "running"],
  ["not (?:yet )?(?:been )?approved(?: yet)?|unapproved|still to be approved", "notApproved"],
  [`${AT}(?:senior )?(?:management|managing trustees?|trustees?|mt)${REV}|(?:management|trustees?|mt) review`, "management"], [`${AT}(?:executive(?: director)?|ed)${REV}|(?:executive|ed) review`, "executive"], [`${AT}(?:director )?(?:finance|df)(?: director| department| team)?${REV}|(?:finance|df) review`, "finance"],
  ["(?:waiting|wait|awaiting|pending|open)(?: for)?(?: an?| the| their)? ?(?:approvals?|reviews?|decisions?)|(?:under|in|at) review", "review"], ["(?:proposals?|pdds?) (?:(?:is|are|been|have|has) )*submitted|submitted(?: (?:an? |their |the )?(?:proposals?|pdds?))?", "sent"],
  ["(?:still|yet) (?:running|open)|not (?:yet )?(?:closed|finished|completed|done)(?: yet)?|unfinished", "open"], ["closed|completed|finished|handed over|complete|done", "closed"], ["approved", "approved"],
  ["(?:of )?(?:the )?(?:top|first|1st|highest|high) priority|priority (?:one|1)", "first"], ["(?:of )?(?:the )?(?:second|2nd|medium) priority|priority (?:two|2)", "second"], ["(?:of )?(?:the )?(?:third|3rd|low|lowest) priority|priority (?:three|3)", "third"],
  [`needs? (?:some |more |my |our |your )?(?:attention|help|action)`, "attention"], [`${NO} (?:any |open )*risks?`, "noRisk"], ["(?:with|have|has) (?:an? |any )?(?:open )?(?:high|critical|serious|severe)(?: (?:or|and) (?:high|critical))?(?: open)? risks?", "risky"], ["(?:with|have|has) (?:an? |any |open )*risks?", "hasRisk"],
  ["(?:with|have|has|had) (?:an? |any |approved )*(?:change requests?|pcrs?)", "changed"], ["(?:for )?(?:the )?investments?(?: projects?)?", "investment"], ["(?:past|previous|earlier|older|old|former)(?= projects?)|(?:of |from |in )?(?:the )?last (?:financial |fiscal )?year", "past"],
].map(([re, id]) => [new RegExp(` (?:${re})(?= )`), id]);
const AMOUNT = / (over|above|more than|greater than|at least|under|below|less than|at most|up to)(?: usd| eur| gbp| aed| sar| pkr)? (\d+(?: \d+)?)(?: (?:usd|eur|gbp|aed|sar|pkr|dollars?|euros?|pounds?|dirhams?|riyals?|rupees?))?( percent)?(?: (?:complete|completed|done|finished))?(?= )/;
const FIELDS = { rel: ["amount_released", "released", "released_amount"], paid: ["payments_made", "paid"], req: ["su_requested_amount", "requested"], appr: ["bac", "approved", "approved_amount"], rec: ["df_recommended_amount", "recommended by finance"] };
export const amountOf = (p, f) => { if (f === "toRelease" || f === "toSpend") return Math.max(0, amountOf(p, "appr") - amountOf(p, f === "toSpend" ? "paid" : "rel")); const [now, , was] = FIELDS[f]; return n0(p[now] ?? p[was]); };
const FIGURE = [["rel", / (?:the )?(?:releases?|released)(?: (?:budgets?|amounts?|money|funds?))?(?= )/], ["paid", / (?:the )?(?:paid|payments?|spent|cost(?: so far)?)(?: (?:out|amounts?|made|for|so far))?(?= )/], ["req", / (?:the )?(?:requested|requests?|asked for)(?: (?:budgets?|amounts?|money))?(?= )/], ["rec", / (?:the )?(?:recommended|recommendations?)(?: (?:budgets?|amounts?|by finance|by df))?(?= )/], ["appr", / (?:the )?(?:approved|sanctioned)(?: (?:budgets?|amounts?|money))?(?= )/]];
const LEFT = [["toRelease", / (?:(?:left|still|yet|remaining|remains) )*to (?:be )?released?(?= )/], ["toSpend", / (?:(?:left|still|yet|remaining|remains) )*to (?:be )?(?:spend|spent|pay|paid)(?= )| unspent(?= )/]];
/** Words that only dress a question up, once everything else is taken out. */
const FILLER = new Set(("ones project projects money budget budgets amount sum figure there them these those at in on of for by with from please exactly far still already yet now today others else first their his hers its ok okay great fine cool nice thanks thank then so " +
  "any anything show list full complete just only alone what about how total totals overall altogether together combined worth value values cost costs price big number count is are managed manage manages run runs led handled assigned responsible look after under me us mine my our does do did have has site sites").split(" "));

export const siteIs = (names) => ({ kind: "site", id: `site ${names.join("/")}`, names, post: `at ${listOf(names).replace(" and ", " or ")}`, test: () => (p) => names.includes(p.campus), one: `is at ${listOf(names).replace(" and ", " or ")}`, many: `are at ${listOf(names).replace(" and ", " or ")}` });
const siteNot = (names) => ({ kind: "site", id: `not ${names.join("/")}`, names, not: true, post: `outside ${listOf(names)}`, test: () => (p) => !names.includes(p.campus), one: `is outside ${listOf(names)}`, many: `are outside ${listOf(names)}` });
export const personIs = (who) => ({ kind: "manager", id: `person ${who.map((x) => x.name).join("/")}`, who, owner: listOf(who.map((x) => x.name)), test: (v) => (p) => (p.pm_name !== undefined || p.pm_user_id !== undefined ? who.some((x) => p.pm_user_id === x.id || p.pm_name === x.name) : v.managerIds(p.id).some((id) => who.some((x) => x.id === id))), one: `is managed by ${listOf(who.map((x) => x.name))}`, many: `are managed by ${listOf(who.map((x) => x.name))}` });
const personNot = (who) => { const is = personIs(who), names = listOf(who.map((x) => x.name)).replace(" and ", " or "); return { kind: "manager", id: `not ${is.id}`, who: undefined, not: true, post: `not managed by ${names}`, test: (v) => (p) => !is.test(v)(p), one: `is not managed by ${names}`, many: `are not managed by ${names}` }; };
const amountIs = (up, eq, amount, f) => { const say = `${up ? (eq ? "at least" : "more than") : eq ? "at most" : "less than"} ${money(amount)} ${FIELDS[f][1]}`; return { kind: "amount", id: `amount ${up}${eq}${amount}${f}`, post: `with ${say}`, test: () => (p) => { const x = amountOf(p, f); return (f === "rec" || x > 0) && (up ? (eq ? x >= amount : x > amount) : eq ? x <= amount : x < amount); }, one: `has ${say}`, many: `have ${say}`, no: (p) => `has ${money(amountOf(p, f))} ${FIELDS[f][1]}, not ${say.replace(` ${FIELDS[f][1]}`, "")}` }; };
const yearIs = (y) => { const short = `${String(y).slice(2)}-${String(y + 1).slice(2)}`; return { kind: "year", id: `year ${y}`, post: `of FY ${short}`, test: () => (p) => String(p.fiscal_year || "").replace(/20(?=\d\d)/, "").includes(short), one: `is of FY ${short}`, many: `are of FY ${short}` }; };
const partIs = (up, eq, n) => { const say = `${up ? (eq ? "at least" : "more than") : eq ? "at most" : "less than"} ${n}% complete`; return { kind: "part", id: `part ${up}${eq}${n}`, post: say, test: () => (p) => (up ? (eq ? percentDone(p) >= n : percentDone(p) > n) : eq ? percentDone(p) <= n : percentDone(p) < n), one: `is ${say}`, many: `are ${say}`, no: (p) => `is ${percentDone(p)}% complete, not ${say.replace(" complete", "")}` }; };
const dayIs = (verb, real, span) => { const key = `${real ? "actual_" : ""}${verb === "start" ? "start_date" : "end_date"}`, one = real ? `${verb}ed ${span.label}` : `${verb === "start" ? "starts" : "finishes"} ${span.label}`; return { kind: "day", id: `day ${key} ${span.from} ${span.to}`, verb, real, key, span, post: `that ${real ? one : one.replace(/^(start|finish)e?s/, "$1")}`, test: () => (p) => !!p[key] && p[key] >= span.from && p[key] <= span.to, one, many: real ? one : one.replace(/^(start|finish)e?s/, "$1") }; };
/** The projects of an answer whose conditions could not be named: they are remembered as they are. */
export const theseOf = (ids, words = "") => ({ kind: "these", id: "these", ids, these: true, words, test: () => { const set = new Set(ids); return (p) => set.has(p.id); }, one: "is one of these", many: "are among these" });

// ── one question ──
/** q = understand(); prev = the talk so far (its ask decides whether "approved" is a budget or a stage). */
export function readTalk(q, prev, v) {
  const out = { conds: [], ask: "", field: "", limit: 0, low: false, part: false, rest: [], level: "" }, raw = ` ${wordsOf(q.text).join(" ")} `;
  let t = q.s.replace(/ (?:whats|what is) /g, " what is ").replace(/ s /g, " ");
  const take = (re) => { const m = re.exec(t); if (m) t = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, " "); return m; }, add = (c) => { if (c && !out.conds.some((x) => x.id === c.id)) out.conds.push(c); };
  out.projects = / projects? /.test(t);
  const counts = / how many | number of /.test(t), wants = counts || / (?:which|any|list|show|only|what is at|what is in|projects?|ones|either|is it|are they) /.test(t);
  const asked = / how much | what is the (?:total |whole )?(?:budget|amount|cost|value) | worth | cost /.test(t);
  if (q.names.sites.length) add(/ (?:not|outside|excluding|except(?: for)?|other than|apart from)(?: at| in)?(?: the)? /.test(t) && !/ not (?:yet )?(?:been )?(?:approved|started|submitted|released|paid|closed|finished) /.test(t) ? (take(/ (?:not|outside|excluding|except(?: for)?|other than|apart from)(?: at| in)?(?: the)?(?= )/), siteNot(q.names.sites)) : siteIs(q.names.sites));
  if (q.names.people.length) { add(/ (?:not (?:managed|run|led|handled|assigned|with|for|of|by)|outside|excluding|except|other than|apart from) /.test(t) && !/ not (?:yet )?(?:been )?(?:approved|started|submitted|released|paid|closed|finished) /.test(t) ? (take(/ (?:not|outside|excluding|except(?: for)?|other than|apart from)(?= )/), personNot(q.names.people)) : personIs(q.names.people)); take(/ (?:assigned|given)(?: to)?(?= )/); take(/ (?:(?:is|are|do|does) )?(?:managed|run|led|handled|manages?|runs?|leads?|handles?|have|has|responsible)(?: by| for)?(?= )/); }
  // A share, before "how much" is read: "how much of that is paid?", "what percentage is that?"
  if (take(/ (?:what|which)(?: is the)? (?:percentage|percent|share|part)(?: of)?(?: that| it| them| the budget| this)?(?= )| how much of (?:it|that|this|them|those|these|the budget)(?= )/)) out.part = true;
  const far = take(/ how (?:complete|far|advanced|finished)(?: along)?(?= )| how much (?:of the work |work )?(?:has been|is|was) (?:done|completed|finished)(?= )/);
  // Time: a planned start or finish, or a real one ("which started in August").
  if (q.period && !/recent/.test(q.period.unit) && !(q.period.unit === "year" && q.period.past && q.period.to < v.today)) {
    // The words of the time go first: "approved by the end of June" names no finish.
    const timed = wordsOf(q.period.words); if (/ end | start | beginning /.test(` ${timed.join(" ")} `)) t = t.replace(` ${timed.join(" ")} `, " ");
    const starts = take(/ (?:planned )?(?:to )?(?:starts?|started|begins?|began|starting|beginning)(?= )/), ends = !starts && take(/ (?:planned )?(?:to )?(?:(?:be )?(?:finished|completed|done|delivered)|finish(?:es|ing)?|ends?|ended|ending|due|completes?|completing)(?= )/), was = prev?.conds?.find((c) => c.kind === "day");
    // Projects start and finish in a year of the calendar, as the dates in the tables read.
    const y = +v.today.slice(0, 4), cal = /^\W*(?:in )?(this|next) year\W*$/i.exec(q.period.words || ""); if (cal && (starts || ends || was)) { const n = cal[1].toLowerCase() === "this" ? y : y + 1; q = { ...q, period: { ...q.period, from: `${n}-01-01`, to: `${n}-12-31`, label: `in ${n}` } }; }
    if (starts || ends || was) {
      const verb = starts ? "start" : ends ? "finish" : was.verb, real = starts || ends ? / (?:started|began|ended|finished|completed|delivered)$/.test((starts || ends)[0]) && q.period.from <= v.today && !/ (?:be|will|should|planned) /.test(t) : was.real && q.period.from <= v.today;
      const words = wordsOf(q.period.words); t = ` ${t.trim().split(" ").filter((w) => !words.includes(w) || /^(how|many|which)$/.test(w)).join(" ")} `;
      add(dayIs(verb, real, q.period));
    } else { out.time = q.period; const words = wordsOf(q.period.words); t = ` ${t.trim().split(" ").filter((w) => !words.includes(w)).join(" ")} `; }
  }
  const m = take(AMOUNT);
  if (m) { const up = /over|above|more|greater|least/.test(m[1]), eq = /least|most|up to/.test(m[1]) && !/more|less/.test(m[1]), n = +m[2].split(" ").join(".");
    if (m[3]) add(partIs(up, eq, n)); else if (n >= 1000) { const f = FIGURE.find(([k, re]) => k !== "appr" && re.test(t)); if (f) take(f[1]); add(amountIs(up, eq, n * rateNow(), f ? f[0] : take(/ approved(?= )/) ? "appr" : "rec")); } else out.rest.push(m[0].trim()); }
  for (const [f, re] of LEFT) if (!out.ask && take(re)) { out.ask = "figure"; out.field = f; }
  const level = / (critical|high|medium|low)(?=(?: severity)?(?: open)? risks? )/.exec(t);
  for (const [re, id] of WORDS) {
    if (!re.test(t)) continue;
    // "And approved?" after a figure asks for the next figure; "how many are approved?" asks for projects.
    if (id === "approved" && (asked || out.part || (!wants && prev?.ask === "figure") || / approved (?:budgets?|amounts?) /.test(t))) continue;
    if (/^(?:risky|hasRisk)$/.test(id) && !/ (?:projects?|which|how many|ones) /.test(t)) continue;
    take(re); if (id === "attention") add({ ...PLAIN.attention(), many: "need attention" }); else if (id === "past" && !v.past.length) out.rest.push("past"); else add(PLAIN[id]());
  }
  if (out.conds.some((c) => c.id === "notStarted" || c.id === "open" || c.id === "running")) out.conds = out.conds.filter((c) => c.id !== "late" || !/ not on /.test(raw));
  // "Last year", "FY 24-25" of the past projects.
  const y = (+v.today.slice(5, 7) >= 7 ? 0 : -1) + +v.today.slice(0, 4), fy = / last (?:financial |fiscal )?year /.test(raw) ? y - 1 : / fy (?:20)?(\d\d) (?:20)?\d\d /.exec(raw) ? 2000 + +/ fy (?:20)?(\d\d) /.exec(raw)[1] : 0;
  if (fy && fy < y && (out.conds.some((c) => c.id === "past") || prev?.conds?.some((c) => c.id === "past"))) { add(yearIs(fy)); take(/ fy (?:20)?\d\d (?:20)?\d\d(?= )/); out.time = null; }
  // Every past project was approved once: there "approved" asks for the budget.
  if ([...out.conds, ...(prev?.conds || [])].some((c) => c.id === "past") && out.conds.some((c) => c.id === "approved")) { out.conds = out.conds.filter((c) => c.id !== "approved"); if (!wants) t = `${t}approved `; }
  // What is asked.
  const few = take(/ (?:the )?(?:(?:smallest|cheapest|lowest|least expensive) (?:\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)|(?:\d{1,2}|two|three|four|five|six|seven|eight|nine|ten) (?:smallest|cheapest|lowest|least expensive))(?= )/);
  let top = few || take(/ (?:the )?(?:(?:top|largest|biggest|highest|most expensive|costliest) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)|(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten) (?:largest|biggest|highest|most expensive))(?= )/), low = few || (!top && take(/ (?:the )?(?:smallest|cheapest|lowest|least expensive|least)(?: (?:budget|amount|one|project|money))?(?= )/)), big = !top && !low && take(/ (?:the )?(?:largest|biggest|highest|most expensive|costliest|greatest|top|most)(?: (?:budget|amount|one|project|money))?(?= )/);
  const figures = FIGURE.filter(([k, re]) => (k !== "appr" || !out.conds.some((c) => c.id === "approved")) && re.test(t)).map(([k, re]) => (take(re), k));
  if ((big || low) && / risks? /.test(t)) big = low = null; // "the biggest risks" are risks
  if (top || low || big) { out.ask = "rank"; out.low = !!low; out.limit = top ? q.limit || Number(NUMBERS[(/(?:one|two|three|four|five|six|seven|eight|nine|ten)\b/.exec(top[0]) || [])[0]] || (/\d+/.exec(top[0]) || [])[0]) || 5 : 0; out.field = figures[0] || "rec"; out.most = !figures[0] && / the (?:most|least) $/.test(q.full); }
  else if (take(/ (?:open )?(?:(?:critical|high|medium|low)(?: severity)? )?(?:open )?risks?(?= )/)) { out.ask = "risks"; out.level = level?.[1] || ""; }
  else if (take(/ (?:who|whom|whose|(?:the |their |its )?(?:project )?(?:managers?|pms?)|in charge|responsible)(?= )/)) { out.ask = "who"; while (take(/ (?:who|(?:the |their |its )?(?:project )?managers?|manages?|runs?|leads?|responsible|in charge|looks? after)(?= )/)); }
  else if (take(/ (?:where|(?:which|what|by|at which|on which) (?:sites?|campus(?:es)?|locations?))(?= )/)) out.ask = "where";
  else if (take(/ (?:(?:which|what|by|at what|at which) )?(?:stages?|status)(?= )/)) out.ask = "stage";
  else if (far || take(/ progress(?= )/)) out.ask = "progress";
  else if (!out.field && !figures.length && (/ when /.test(t) || / (?:dates?|deadlines?) /.test(t))) { take(/ when(?= )/); const s = take(/ (?:starts?|started|begin|began)(?= )/); take(/ (?:finish|finishes|ends?|due|dates?|deadlines?|ready|complete)(?= )/); out.ask = s ? "start" : "finish"; }
  else if (take(/ why(?= )/)) out.ask = "why";
  else if (out.field) out.ask = "figure";
  else if (figures.length) { if (counts || (wants && !asked && !out.part && prev?.ask !== "figure" && / (?:which|how many|any) /.test(raw))) { for (const f of figures) add(f === "rel" ? PLAIN.hasRelease() : f === "paid" ? PLAIN.hasPayment() : null); if (figures.some((f) => !/rel|paid/.test(f))) out.rest.push("?"); out.ask = counts ? "count" : ""; } else { out.ask = "figure"; out.field = figures.length > 1 ? "all" : figures[0]; } }
  else if (counts) out.ask = "count";
  else if (out.part) { out.ask = "figure"; out.field = "again"; }
  else if (/ how much /.test(t) || / (?:worth|value|cost|costs|total|budget|money|amount) /.test(t)) { out.ask = "figure"; out.field = / (?:worth|value|cost|costs|budget) /.test(t) ? "worth" : "same"; if (/ (?:for|per|of) each | each /.test(t)) { take(/ (?:for |per |of )?each(?= )/); out.ask = "each"; } }
  else if (/ (?:list|show|names?|which) /.test(t)) out.ask = "list";
  take(/ how many(?= )/); take(/ how much(?= )/); take(/ (?:in|all) (?:total|all)(?= )/);
  out.rest.push(...t.trim().split(" ").filter((w) => w && !STOP_WORDS.has(w) && !FILLER.has(w) && !/^\d$/.test(w)));
  if (out.conds.length > 1 && / or /.test(raw) && !out.conds.some((c) => c.names?.length > 1 || c.who?.length > 1)) {
    // "Late or over budget": one condition made of two.
    const two = out.conds.length === 2 ? [...out.conds] : out.conds.filter((c) => !/^(?:site|manager|world)$/.test(c.kind));
    if (two.length === 2 && !/ (?:not|no|nor|either of) /.test(raw)) { const both = (k) => two.map((c) => c[k]).join(" or ").replace(/^(is|are|has|have) (.*) or \1 /, "$1 $2 or "); out.conds = [...out.conds.filter((c) => !two.includes(c)), { kind: "either", id: `either ${two.map((c) => c.id).join("/")}`, post: `that ${both("many")}`, one: both("one"), many: both("many"), test: (w) => { const [x, y] = two.map((c) => c.test(w)); return (p) => x(p) || y(p); } }]; } else out.rest.push("or");
  }
  if (q.period?.unit === "since" && q.period.from > v.today) out.rest.push("after");
  // A manager does not see the risk register: then no condition may be built on it.
  if (v.isManager && out.conds.some((c) => c.kind === "risk")) out.rest.push("risk");
  out.ok = !out.rest.length && !out.time && !q.on.supplier && !q.on.po && !q.named.project && !q.named.past && !q.named.proposal && !q.named.sap && !q.named.sapList && !q.names.unsure.length && !q.names.shared && (out.conds.length > 0 || !!out.ask);
  return out;
}

// ── does it go on? ──
const OPENS = /^\W*(?:(?:ok(?:ay)?|so|great|thanks|thank you|fine|good|nice|well)\W+)*(?:and|but|or|what about|how about|only|just|same for|now)\b/i, SWAPS = /^\W*(?:(?:ok(?:ay)?|so|great|thanks|thank you|fine|good|nice|well)\W+)*(?:and\b|but\b|or\b|what about|how about|same for|now\b|only\b|just\b)/i;
const MANY_OF = / (?:those|these|them|they|their|theirs|hers|both|each|others) | (?:how many|which|any|none|all|some|most|number) of | how many is that | that in total | are there /;
export function markOf(q) {
  const t = ` ${wordsOf(q.text).join(" ")} `, opens = OPENS.test(q.text), many = MANY_OF.test(t) && !/ how many \w+(?: \w+)? are there | are there any /.test(t);
  const one = / (?:it|its|he|she|his|her|him|this one|that one) /.test(t) || / (?:this|that) (?:project|one) /.test(t), that = / (?:how much|how many|what|much|money|percentage|share|worth|projects?|is|was|for|on|of|about) (?:is |are |was )?(?:that|this)(?= (?!are |is |were |was |have |has |had |start|finish|month|week|year|quarter|need|will|cost))/.test(t), there = / there /.test(t) && !/ there (?:is|are|was|were|any) | (?:is|was|were) there /.test(t) && !(/ are there /.test(t) && !many);
  // Without such a word: a fragment that names no subject of its own ("any late?", "who is responsible?", "how much in total?").
  const words = t.trim().split(" ").length, subject = !/^ (?:and |so |is |is there )*anything (?:late|delayed|overdue|behind|over budget|approved|closed) $/.test(t) && !/^ (?:and |so |at |in )*(?:which|what) (?:sites?|campuses) $/.test(t) && / (?:projects?|portfolio|programme|capex|sites|campuses|anything|everything|we|i|someone) /.test(t) && !/^ (?:and |so )?(?:(?:on )?(?:which|how many|what)|the|by) projects? $/.test(t) && !/^ (?:how many|which) projects is /.test(t);
  const total = / how many projects (?:are there|do we have|are we running) (?:in total|altogether|overall|in all) /.test(t);
  const short = /^ (?:and |so )?how much (?:money |budget )?is (?:already |still )?(?:released|paid|spent|requested|approved|recommended|left)(?: (?:already|so far|to (?:release|spend)))? $/.test(t);
  const whole = subject || total || / (?:what|how much) (?:has|have|had) been /.test(t) || !short && / how much (?:money |budget )?(?:is|was|were|has|have|did|do|will) (?:\w+ ){0,3}(?:released|paid|spent|requested|approved|recommended|left|planned) /.test(t) || /^ (?:what|which) (?:is|are|was|were) (?:the |our )?(?:\w+ ){0,2}risks? /.test(t) || / who are (?:the |our )?project managers | (?:which|what) (?:project )?managers? (?:have|has|manage|run) /.test(t) || / overall | in all projects /.test(t);
  return { total, sum: / how many projects (?:is|are|was|were) (?:that|this|it) /.test(t), opens, swaps: SWAPS.test(q.text) && !/^\W*(?:and |but |so )*(?:how|which|what is|what are|who|any|are|is|when|where|why|not|only those|only the ones)\b/i.test(q.text.replace(/^\W*(?:and )?(?:what|how) about/i, "~")), many, one, that, there, plain: words <= 9 && !whole };
}

// ── the next turn ──
const APART = { closed: "closed", notStarted: "before", running: "running", late: "running", overdue: "running", onTime: "running" };
/** read = readTalk(); mark = markOf(). → the talk of this turn: every condition, and which of them are new. */
export function nextTalk(prev, read, mark) {
  let kept = [...(prev?.conds || [])]; const before = new Set(kept), fresh = [];
  const single = /^(?:year|site|manager|stage|priority|day|amount|world|part)$/;
  // "How many projects is that?" after "how much is approved at Hillview?": the ones that budget belongs to.
  if (mark.sum && read.ask === "count" && !read.conds.length && prev?.ask === "figure") { const c = { rel: PLAIN.hasRelease, paid: PLAIN.hasPayment, appr: PLAIN.approved }[prev.field]?.(); if (c && !kept.some((x) => x.id === c.id || x.kind === "world")) kept.push(c); }
  // A project is closed, in progress or not started: "how many are in progress?" after the closed ones asks for others, not for some of these.
  if (!mark.many && read.ask === "count") for (const c of read.conds) { const k = APART[c.id]; if (k && !read.conds.some((x) => x !== c && APART[x.id])) kept = kept.filter((x) => !APART[x.id] || APART[x.id] === k); }
  for (const c of read.conds) {
    const same = kept.filter((x) => x.kind === c.kind && x.id !== c.id), narrow = mark.many || (c.kind === "stage" && same.some((x) => /^(?:approved|notApproved|open|review)$/.test(x.id)) && !mark.swaps && !/^approved$/.test(c.id));
    if (same.some((x) => before.has(x)) && !narrow && (single.test(c.kind) || mark.swaps)) kept = kept.filter((x) => x.kind !== c.kind || x.id === c.id || !before.has(x));
    if (c.id === "past" || c.id === "investment") kept = kept.filter((x) => x.kind !== "world");
    if (!kept.some((x) => x.id === c.id)) { kept.push(c); fresh.push(c); }
  }
  const risky = prev?.ask === "risks" && /^(?:count|list)$/.test(read.ask) && !read.projects; // "how many at Riverside?" after "how many high risks …?"
  const again = risky ? prev : read.ask ? null : prev && /^(?:figure|risks|who|rank|where|stage|progress|finish|start|each)$/.test(prev.ask) && !mark.many && read.conds.length ? prev : null;
  const field = read.most && /^(?:figure|rank)$/.test(prev?.ask) && (FIELDS[prev.field] || /^to(?:Release|Spend)$/.test(prev.field)) ? prev.field : read.field === "same" ? (prev?.ask === "figure" && prev.field !== "all" ? prev.field : "worth") : read.field === "again" ? (prev?.ask === "figure" ? prev.field : "rel") : read.field;
  return { conds: kept, fresh, ask: risky ? "risks" : read.ask || again?.ask || "list", field: again ? again.field : field, low: again ? again.low : read.low, limit: again ? again.limit : read.limit, part: read.part, level: read.level || (again?.ask === "risks" && prev.level) || "", over: prev?.ask === "figure" ? prev.field : "rec" };
}
/** The projects that carry every one of the conditions. */
export function rowsFor(v, conds) {
  const world = conds.find((c) => c.kind === "world")?.id, these = conds.find((c) => c.these), pool = world === "past" ? v.past : world || these ? [...v.projects] : v.capex;
  const shut = conds.some((c) => c.id === "closed"), unpaid = { noPayment: "payments_made", noRelease: "amount_released" }; // "closed and not paid": then the closed ones count too
  return conds.reduce((l, c) => l.filter(shut && unpaid[c.id] ? (p) => !n0(p[unpaid[c.id]]) : c.test(v)), pool);
}

// ── the words of an answer ──
/** "4 late projects at Hillview", "Imran Ashdown's 9 projects"; the = "the 4 late projects". */
export function group(v, n, conds, the = true, bold = false) {
  const owner = conds.find((c) => c.owner)?.owner, these = conds.find((c) => c.these), pre = [...new Set(conds.map((c) => c.adj).filter(Boolean))].sort((a, b) => /^(?:past|investment)$/.test(a) - /^(?:past|investment)$/.test(b)), posts = conds.filter((c) => c.post).map((c) => (n === 1 ? c.post.replace(/^that (have|need|start|finish|are)\b/, (m, x) => `that ${{ have: "has", need: "needs", start: "starts", finish: "finishes", are: "is" }[x]}`) : c.post));
  const place = (x) => (/^at (?!.*review|the stage)|^outside/.test(x) ? 3 : /^with/.test(x) ? 2 : /^that/.test(x) ? 1 : 0);
  posts.sort((a, b) => place(a) - place(b));
  const num = n === 1 && the ? "one" : String(n), noun = `${num} ${[...pre, n === 1 ? "project" : "projects"].join(" ")}`, own = owner ? `${owner}'s ` : these ? (the ? (n === 1 ? "this " : "these ") : "") : the ? (v.isManager && !conds.some((c) => c.id === "past") ? "your " : "the ") : "";
  return `${own}${bold ? `**${noun}**` : noun}${posts.length ? ` ${posts.reduce((s, x, i) => s + (i ? (place(x) === place(posts[i - 1]) ? " and " : " ") : "") + x, "")}` : ""}`;
}
const allOf = (g, n) => (/^(?:the|these|your) /.test(g) ? `${n === 2 ? "Both" : "All"}${/^your/.test(g) ? " your" : ""} ${g.replace(/^\S+ /, "").replace(n === 2 ? /^2 / : /^$/, "")}` : `${n === 2 ? "Both" : "All"} of ${g.replace(n === 2 ? /(’s |'s )2 / : /^$/, (m, x) => x || "")}`);
const zero = (v, conds) => { const g = group(v, 2, conds, false).replace(/\b2 /, "").replace(/\bprojects\b/, "project").replace(/\bthat (have|need|start|finish)\b/, (m, x) => `that ${{ have: "has", need: "needs", start: "starts", finish: "finishes" }[x]}`), owner = conds.find((c) => c.owner)?.owner; return conds.some((c) => c.these) ? `None of these projects ${says(conds.filter((c) => !c.these), 1)}` : owner ? `${owner} has no ${g.slice(owner.length + 3)}` : v.isManager ? `You have no ${g}` : `There is no ${g}`; };
const says = (conds, n) => conds.map((c) => (n === 1 ? c.one : c.many)).join(" and ").replace(/ and (?:is|are) (?=at |outside |past |on |late|approved|closed|in |under )/g, " and ");
const denied = (s) => s.replace(/^is /, "is not ").replace(/^has (?:a |an )?no\b/, "has a").replace(/^has not /, "has ").replace(/^has (?!a )/, "does not have ").replace(/^(needs|finishes|starts)\b/, (m) => `does not ${m.replace(/(?:sh)?es$/, (x) => (x === "shes" ? "sh" : "")).replace(/s$/, "")}`);
const nameOf = (p) => p.name, siteOf = (p) => p.campus || "—", managersOf = (v, p) => (p.pm_name !== undefined ? [p.pm_name].filter(Boolean) : v.managers(p.id));
const stageOf = (p) => STAGE[p.workflow_stage] || (p.status === "closed" ? "Closed" : p.status ? "Open" : "—");
const byField = (f, low) => (a, b) => (amountOf(b, f) - amountOf(a, f)) * (low ? -1 : 1);

const isLate = (conds) => conds.some((c) => /^(?:late|overdue)$/.test(c.id) || (c.kind === "either" && /late|overdue/.test(c.id)));
/** A table of the projects: never a column that says the same in every row. */
function table(v, list, conds, max = 12) {
  const has = (k) => conds.some((c) => c.kind === k), past = conds.some((c) => c.id === "past"), day = conds.find((c) => c.kind === "day"), late = conds.some((c) => /^(?:late|overdue|onTime|running)$/.test(c.id)), amount = past ? "appr" : "rec", slow = isLate(conds);
  const rows = [...list].sort(day ? (a, b) => String(a[day.key]).localeCompare(String(b[day.key])) : late ? (a, b) => String(a.end_date || "9").localeCompare(String(b.end_date || "9")) : byField(amount)), cols = [["Project", nameOf], ...(slow || (has("site") && !conds.some((c) => c.not)) ? [] : [[upperFirst(lowWords().site), siteOf]])];
  if (day) cols.push([day.real ? (day.verb === "start" ? "Started" : "Finished") : day.verb === "start" ? "Planned start" : "Planned finish", (p) => dayText(p[day.key])]);
  else if (late) cols.push(["Finish", (p) => dayText(p.end_date)], ["Done", (p) => `${percentDone(p)}%`], ...(slow ? [["How late", (p) => (v.late(p) || v.behind(p) ? behindBy(v, p) : "On schedule")]] : []));
  else if (past) cols.push(["Year", (p) => p.fiscal_year || "—"]);
  else if (!conds.some((c) => /^(?:closed|finance|executive|management|noProposal|sent)$/.test(c.id))) cols.push(["Stage", stageOf]);
  if (cols.length < 4) cols.push([past ? "Approved" : "Recommended", (p) => money(amountOf(p, amount))]);
  return [tableOf(cols.map((c) => c[0]), rows.slice(0, max).map((p) => cols.map((c) => c[1](p)))), ...(rows.length > max ? ["", `The first ${max} of ${rows.length}.`] : [])];
}
const LINE = { rel: "released", paid: "paid", req: "requested", appr: "approved", rec: "recommended by finance", toRelease: "approved and still to be released", toSpend: "approved and not paid yet" };

/** The answer of a turn. The list is counted here and nowhere else, so its words and its figures belong together. */
export function tellTalk(v, talk) {
  const { conds, fresh, ask } = talk, list = rowsFor(v, conds), n = list.length, w = lowWords(), past = conds.some((c) => c.id === "past"), others = conds.filter((c) => !fresh.includes(c)), base = others.length || (fresh.length && !fresh.every((c) => /^(?:site|manager|world)$/.test(c.kind))) ? rowsFor(v, others) : null;
  const src = past ? [page("Open Past Projects", "past")] : n === 1 ? [projectSource(list[0])] : ask === "risks" ? [page("Risk register", "risks")] : [page("Projects", "proj")], chips = (l) => l.slice(0, 6).map(past ? pastChip : chip);
  const reply = (answer, more = {}) => ({ answer: [].concat(answer).filter((x) => x != null).join("\n"), kind: "projects", projects: n <= 8 ? chips(list) : [], sources: src, list: list.map((p) => (past ? { past: p } : { project: p })), followups: next(v, talk, list), ...more });
  const world = past ? " past" : conds.some((c) => c.id === "investment") ? " investment" : "", worth = (l) => (l.length ? `${l.length > 1 ? "together " : ""}${money(sumOf(l, (p) => amountOf(p, past ? "appr" : "rec")))} ${past ? "approved" : "recommended by finance"}` : "");
  // Past projects have their own, shorter record.
  const odd = past && conds.find((c) => /^(?:state|budget|priority|risk|attention|changed|payment|part|day)$/.test(c.kind) || (c.kind === "stage" && !/^(?:open|closed|approved)$/.test(c.id)));
  if (odd) { const l = rowsFor(v, conds.filter((c) => c.kind === "world" || /^(?:site|manager)$/.test(c.kind))), open = l.filter((p) => !done(p)); return { answer: `For a past project the portal keeps the budget, the ${w.manager}, the year and why it is still open, but not whether it ${odd.one}. Of the ${countOf(l.length, "past project")}${conds.some((c) => c.kind === "site") ? ` there` : ""}, ${open.length} ${open.length === 1 ? "is" : "are"} still open.`, kind: "projects", projects: [], sources: src, list: [], followups: ["Which past projects are still open?", "Which past projects show no progress?"] }; }
  if (ask === "name") return `For ${group(v, n, conds)}`;
  // Finished projects are not "on schedule" any more: their dates and their cost say how it went.
  const went = fresh.length === 1 && base?.length && base.every((p) => done(p) || p.actual_end_date) && /^(?:onTime|within)$/.test(fresh[0].id) ? fresh[0].id : "";
  if (went && !past) {
    const cost = went === "within", known = base.filter((p) => (cost ? n0(p.bac) : p.end_date && p.actual_end_date)), days = (p) => Math.round((Date.parse(p.actual_end_date) - Date.parse(p.end_date)) / 864e5), spent = (p) => Math.max(n0(p.actual_cost), n0(p.payments_made)), bad = known.filter((p) => (cost ? spent(p) > n0(p.bac) : days(p) > 0));
    talk.conds = others; talk.fresh = [];
    return { ...reply([`**${known.length - bad.length} of ${countOf(known.length, "finished project")}** ${known.length - bad.length === 1 ? "was" : "were"} finished ${cost ? "within the approved budget" : "on time"}${bad.length ? `, ${bad.length} ${cost ? "cost more" : "later than planned"}` : ""}:`, "", tableOf(cost ? ["Project", "Approved", "Spent"] : ["Project", "Planned finish", "Finished", "Days late"], known.map((p) => (cost ? [p.name, money(n0(p.bac)), money(spent(p))] : [p.name, dayText(p.end_date), dayText(p.actual_end_date), days(p) > 0 ? String(days(p)) : "0"])))]), projects: chips(known), list: known.map((p) => ({ project: p })) };
  }
  // Nothing there: that is an answer, and it says of how many.
  if (!n) {
    if (!base || !others.length || !fresh.length) return reply(`${zero(v, conds)}.`, { headline: `0${world} projects` });
    if (!base.length) return reply(`${zero(v, others)}.`, { headline: `0${world} projects` });
    return reply(base.length === 1 ? `**${base[0].name}**, ${group(v, 1, others)}, ${fresh.map((c) => c.no?.(base[0]) || denied(c.one)).join(" and ")}.` : `None of ${group(v, base.length, others)} ${says(fresh, 1)}.`, { headline: `0 of ${base.length}`, sources: past ? src : [page("Projects", "proj")] });
  }
  const all = group(v, n, conds), one = n === 1 ? list[0] : null, on = one ? `**${one.name}**` : all;
  if (ask === "list" || ask === "count") {
    const slow = isLate(conds) && !past, budget = slow && one && (v.late(one) || v.behind(one)) ? `${percentDone(one)}% done and ${behindBy(v, one, true)}${v.late(one) ? ` of ${dayText(one.end_date)}` : `, with the planned finish on ${dayText(one.end_date)}`}` : conds.some((c) => c.id === "approved") && !past ? `${money(sumOf(list, (p) => amountOf(p, "appr")))} approved` : worth(list).replace(/^together /, ""), lead = slow && n > 1 ? [behindLine(v, list), ""] : [], tail = `, ${n > 1 ? "together " : ""}${conds.some((c) => c.kind === "amount" && /rec$/.test(c.id)) ? budget.replace(" recommended by finance", "") : budget}`, head = { headline: countOf(n, `${world.trim()} project`.trim()) };
    if (!fresh.length) return reply(one ? `${ask === "count" ? "That is **1 project**" : "It is one project"}: **${one.name}**${conds.some((c) => c.kind === "site") ? "" : ` at ${siteOf(one)}`}, ${budget}.` : ask === "count" ? `That is ${group(v, n, conds, false, true)}${tail}.` : [`${upperFirst(group(v, n, conds, true, true))}${tail}${slow ? "." : ":"}`, "", ...lead, ...table(v, list, conds, 20)], head);
    if (!base || !others.length) return reply(one ? `${v.isManager ? "You have" : "There is"} ${group(v, 1, conds, false, true)}: **${one.name}**, ${budget}.` : [`${conds.some((c) => c.owner) ? "" : v.isManager ? "You have " : "There are "}${group(v, n, conds, false, true)}${tail}${slow ? "." : ":"}`, "", ...lead, ...table(v, list, conds)], head);
    if (base.length === 1) return reply(`Yes: **${one.name}**, ${group(v, 1, others)}, ${says(fresh, 1)}.`, head);
    if (n === base.length) return reply([`**${allOf(group(v, n, others), n)}** ${says(fresh, 2)}${tail}${slow ? "." : ":"}`, "", ...lead, ...table(v, list, conds)], head);
    return reply(one ? `Of ${group(v, base.length, others)}, **1 ${says(fresh, 1)}**: **${one.name}**, ${budget}.` : [`Of ${group(v, base.length, others)}, **${n} ${says(fresh, n)}**${tail}${slow ? "." : ":"}`, "", ...lead, ...table(v, list, conds)], head);
  }
  if (ask === "figure" || ask === "each") {
    const sum = (f) => sumOf(list, (p) => amountOf(p, f)), ok = list.filter((p) => past || v.approved(p)), app = past ? sum("appr") : sumOf(ok, (p) => amountOf(p, "appr")), f = talk.field;
    if (ask === "each" || f === "all") return reply([`${upperFirst(all)}, budget by project:`, "", tableOf(["Project", past ? "Approved" : "Recommended", "Released", past ? "Year" : "Paid"], [...list].sort(byField(past ? "appr" : "rec")).slice(0, 15).map((p) => [p.name, money(amountOf(p, past ? "appr" : "rec")), money(amountOf(p, "rel")), past ? p.fiscal_year : money(amountOf(p, "paid"))])), "", `Together: ${money(sum(past ? "appr" : "rec"))} ${past ? "approved" : "recommended"}, ${money(sum("rel"))} released${past ? "" : `, ${money(sum("paid"))} paid`}.`]);
    if (past && !/^(?:rel|appr|worth|rec)$/.test(f)) return null;
    if (f === "worth" || (past && f === "rec")) return reply(past ? `**${money(app)}** is approved for ${on}, and ${money(sum("rel"))} is released.` : `**${money(sum("rec"))}** is recommended by finance for ${on}. ${app ? `${money(app) === money(sum("rec")) ? "All" : money(app)} of it is approved${ok.length < n ? `, on ${countOf(ok.length, "project")}` : ""}, ${money(sum("rel"))} released and ${money(sum("paid"))} paid.` : `Nothing is approved yet${sum("rel") ? `, but ${money(sum("rel"))} is released` : ""}.`}`, { headline: money(past ? app : sum("rec")) });
    const x = f === "toRelease" ? sumOf(ok, (p) => Math.max(0, amountOf(p, "appr") - amountOf(p, "rel"))) : f === "toSpend" ? sumOf(ok, (p) => Math.max(0, amountOf(p, "appr") - amountOf(p, "paid"))) : f === "appr" ? app : sum(f);
    if (!x) return reply(`Nothing is ${LINE[f]} ${f === "req" || f === "rec" || f === "appr" ? "for" : "on"} ${on}${/^to/.test(f) ? "" : " yet"}.`, { headline: money(0) });
    const against = talk.part && talk.over !== f && talk.over !== "worth" && LINE[talk.over] && !/^to/.test(talk.over) ? talk.over : f === "appr" || (talk.part && !/^(?:rel|paid)$/.test(f)) ? "rec" : talk.part ? "appr" : f === "paid" ? "rel" : f === "rel" ? "appr" : "", whole = against === "appr" ? app : against ? sum(against) : 0, with_ = list.filter((p) => (f === "appr" ? v.approved(p) || past : /^to/.test(f) ? v.approved(p) && amountOf(p, "appr") > amountOf(p, f === "toRelease" ? "rel" : "paid") : amountOf(p, f) > 0));
    const note = whole && x <= whole ? ` That is **${share(x, whole)}** of the ${money(whole)} ${LINE[against]}${/^(?:rec|appr|rel)$/.test(against) && with_.length && with_.length < n && !conds.length ? " in all" : ""}.` : f === "req" ? ` Finance recommended ${money(sum("rec"))}.` : "";
    const value = (p) => (f === "toRelease" ? amountOf(p, "appr") - amountOf(p, "rel") : f === "toSpend" ? amountOf(p, "appr") - amountOf(p, "paid") : amountOf(p, f));
    return reply([`**${money(x)}** is ${LINE[f]} ${/^(?:req|rec|appr)$/.test(f) ? "for" : "on"} ${with_.length < n && with_.length ? `${with_.length} of ${group(v, n, conds)}` : on}.${note}`, ...(with_.length > 1 && with_.length <= 8 ? ["", tableOf(["Project", upperFirst(/^to/.test(f) ? "still open" : f === "rec" ? "recommended" : LINE[f])], [...with_].sort((a, b) => value(b) - value(a)).map((p) => [p.name, money(value(p))]))] : [])], { headline: money(x) });
  }
  if (ask === "rank") {
    const f = past ? (talk.field === "rel" ? "rel" : "appr") : talk.field, pool = list.filter((p) => amountOf(p, f) > 0).sort(byField(f, talk.low)), word = f === "rec" || (past && f === "appr") ? "" : ` ${LINE[f]}`, best = pool[0];
    if (!best) return reply(`Nothing is ${LINE[f]} ${f === "appr" ? "for" : "on"} ${on} yet, so none comes first.`);
    const top = pool.filter((p) => amountOf(p, f) === amountOf(best, f)), about = (p) => `${money(amountOf(p, f))} ${LINE[f]}${conds.some((c) => c.kind === "site" && !c.not) ? "" : `, at ${siteOf(p)}`}`;
    if (talk.limit > 1) { const few = pool.slice(0, Math.min(talk.limit, 15)); return reply([`The ${few.length} ${talk.low ? "smallest" : "largest"} of ${group(v, n, conds)}:`, "", tableOf(["Project", upperFirst(w.site), "Stage", upperFirst(f === "rec" ? "recommended" : LINE[f])], few.map((p) => [p.name, siteOf(p), stageOf(p), money(amountOf(p, f))]))], { list: few.map((p) => (past ? { past: p } : { project: p })), projects: chips(few), these: few.map((p) => p.id) }); }
    if (n === 1) return reply(`There is only one: **${one.name}**, ${about(one)}.`, { about: one });
    if (top.length > 1) return reply(`Of ${group(v, n, conds)}, ${listOf(top.slice(0, 5).map((p) => `**${p.name}**`))} share the first place with ${money(amountOf(best, f))} ${LINE[f]} each.`);
    return reply(word ? `Of ${group(v, n, conds)}, **${best.name}** has the ${talk.low ? "least" : "most"}${word}: ${about(best).replace(word, "")}.` : `Of ${group(v, n, conds)}, **${best.name}** is the ${talk.low ? "smallest" : "largest"}: ${about(best)}.`, { projects: chips([best]), sources: past ? src : [projectSource(best)], about: best, headline: money(amountOf(best, f)) });
  }
  if (ask === "who") {
    const by = new Map(), alone = []; for (const p of list) { const m = managersOf(v, p); if (!m.length) alone.push(p); for (const x of m) by.set(x, [...(by.get(x) || []), p]); }
    const note = alone.length ? `${alone.length === n ? "" : " "}${alone.length === n ? upperFirst(n === 1 ? `${on} has` : `none of ${all} has`) : `${listOf(alone.slice(0, 3).map(nameOf))}${alone.length > 3 ? ` and ${alone.length - 3} more` : ""} ${alone.length === 1 ? "has" : "have"}`} ${alone.length === n && n > 1 ? "a" : "no"} ${w.manager}${done(alone[0]) ? "" : " yet"}.` : "";
    if (!by.size) return reply(note);
    if (by.size === 1) { const [who, ps] = [...by][0]; return reply(`**${who}** manages ${alone.length ? `${ps.length} of ` : n > 1 ? "all of " : ""}${one ? on : all}.${note}`, { person: who }); }
    const rows = [...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    return reply([`**${by.size} ${w.managers}** share ${all}:${note ? "" : ""}`, "", n <= 8 ? tableOf(["Project", upperFirst(w.manager)], list.filter((p) => managersOf(v, p).length).map((p) => [p.name, managersOf(v, p).join(", ")])) : tableOf([upperFirst(w.manager), "Projects", past ? "Approved" : "Recommended"], rows.map(([who, ps]) => [who, String(ps.length), money(sumOf(ps, (p) => amountOf(p, past ? "appr" : "rec")))])), ...(note ? ["", note.trim()] : [])]);
  }
  if (ask === "risks") {
    if (past || v.isManager) return null;
    const LEVELS = ["critical", "high", "medium", "low"], rows = list.flatMap((p) => v.risks(p.id).map((r) => ({ p, r }))).filter((x) => !talk.level || x.r.severity === talk.level).sort((a, b) => LEVELS.indexOf(a.r.severity) - LEVELS.indexOf(b.r.severity)), few = rows.slice(0, 10);
    if (!rows.length) return reply(`No open${talk.level ? ` ${talk.level}` : ""} risk is recorded on ${on}.`, { kind: "risks" });
    if (talk.owners) return reply(rows.length === 1 ? `**${rows[0].r.owner || "Nobody yet"}** looks after it: “${rows[0].r.title}” on ${rows[0].p.name}.` : [`The people who look after the ${countOf(rows.length, `open${talk.level ? ` ${talk.level}` : ""} risk`)} on ${on}:`, "", tableOf(["Risk", "Project", "Owner"], few.map(({ p, r }) => [r.title, p.name, r.owner || "—"]))], { kind: "risks", projects: chips([...new Set(few.map((x) => x.p))]) });
    return reply([`**${countOf(rows.length, `open${talk.level ? ` ${talk.level}` : ""} risk`)}** ${rows.length === 1 ? "is" : "are"} recorded on ${on}${talk.level || rows.length < 2 ? "" : `: ${listOf(LEVELS.map((l) => [l, rows.filter((x) => x.r.severity === l).length]).filter(([, k]) => k).map(([l, k]) => `${k} ${l}`))}`}.`, "", tableOf(["Risk", "Project", "Severity"], few.map(({ p, r }) => [r.title, p.name, upperFirst(r.severity)])), ...(rows.length > 10 ? ["", `The 10 most severe of ${rows.length}.`] : [])], { kind: "risks", headline: countOf(rows.length, "open risk"), projects: chips([...new Set(few.map((x) => x.p))]) });
  }
  if (ask === "where" || ask === "stage") {
    const key = ask === "where" ? siteOf : stageOf, by = new Map(); for (const p of list) by.set(key(p), [...(by.get(key(p)) || []), p]);
    const say = (k) => (ask === "where" ? `at ${k}` : /^Approved|^Closed/.test(k) ? k.toLowerCase() : `at the stage “${k}”`);
    if (by.size === 1) return reply(`${one ? upperFirst(on) : allOf(all, n)} ${n === 1 ? "is" : "are"} ${say([...by.keys()][0])}.`);
    const order = Object.values(STAGE), rows = [...by].sort((a, b) => (ask === "stage" ? order.indexOf(a[0]) - order.indexOf(b[0]) : b[1].length - a[1].length));
    return reply([`${upperFirst(all)} are ${ask === "where" ? `at **${by.size} ${w.sites}**` : `at **${by.size} stages**`}:`, "", tableOf([ask === "where" ? upperFirst(w.site) : "Stage", "Projects", past ? "Approved" : "Recommended"], rows.map(([k, ps]) => [k, String(ps.length), money(sumOf(ps, (p) => amountOf(p, past ? "appr" : "rec")))]))]);
  }
  if (past) return null;
  if (ask === "progress" || ask === "finish" || ask === "start") {
    const rows = [...list].sort((a, b) => (ask === "progress" ? percentDone(b) - percentDone(a) : String(a[`${ask === "start" ? "start" : "end"}_date`] || "9").localeCompare(String(b[`${ask === "start" ? "start" : "end"}_date`] || "9")))), day = (real, plan) => (real ? dayText(real) : plan ? dayText(plan) : "no date yet"), closed = list.every(done);
    if (one) return reply(ask === "progress" ? `**${one.name}** is ${percentDone(one)}% complete.` : ask === "start" ? (one.actual_start_date ? `**${one.name}** started on ${dayText(one.actual_start_date)}.` : one.start_date ? `**${one.name}** is planned to start on ${dayText(one.start_date)}.` : `**${one.name}** has no start date yet.`) : one.actual_end_date ? `**${one.name}** finished on ${dayText(one.actual_end_date)}.` : one.end_date ? `**${one.name}** is planned to finish on ${dayText(one.end_date)} and is ${percentDone(one)}% complete.` : `**${one.name}** has no planned finish yet.`);
    return reply([`${ask === "progress" ? "The progress" : closed && ask === "finish" ? "The finish" : "The dates"} of ${all}:`, "", tableOf(["Project", "Start", closed ? "Finished" : "Finish", "Done"], rows.slice(0, 15).map((p) => [p.name, day(p.actual_start_date, p.start_date), day(p.actual_end_date, p.end_date), `${percentDone(p)}%`])), ...(rows.length > 15 ? ["", `The first 15 of ${rows.length}.`] : [])]);
  }
  if (ask === "why") {
    const held = list.filter((p) => v.running(p) && (v.late(p) || v.behind(p)));
    if (!held.length) return reply(`${one ? `${on} is not late.` : `None of ${all} is late.`} The portal keeps no other reason; the updates of ${one ? "the project" : "each project"} say most.`);
    return reply([`**What holds ${held.length === 1 ? "it" : "them"} up**`, "", bullets(held.slice(0, 8).map((p) => `**${p.name}:** ${holdUp(v, p)}`))], { kind: "late" });
  }
  return null;
}
/** Three questions that go on from here. */
function next(v, talk, list) {
  if (list.length === 1 && !talk.conds.some((c) => c.id === "past")) return [`Tell me about ${list[0].name}`, v.isManager ? "Which of my projects need attention?" : "Which projects need attention this week?"];
  return [talk.ask !== "figure" && "How much is released on them?", talk.ask !== "rank" && list.length > 1 && "Which of them is the largest?", talk.ask !== "who" && !v.isManager && "Who manages them?", "Which projects are late?"].filter(Boolean).slice(0, 2);
}

// ── what an answer leaves behind ──
/** The talk after a complete question: its conditions when every word was understood, else the projects of its list. */
export function startTalk(v, q, ids) {
  const t = begun(v, q, ids); if (t || ids?.length || q.on.project || q.on.past) return t;
  // Not every word was understood ("the situation at Northbridge"): the place or the person of it still holds.
  const conds = [...(q.names.sites.length ? [siteIs(q.names.sites)] : []), ...(q.names.people.length ? [personIs(q.names.people)] : [])];
  return conds.length && !q.period && !/ (?:not|outside|except|excluding|other than|apart from) /.test(q.full) ? { conds, fresh: [], ask: "list", field: "" } : null;
}
function begun(v, q, ids) {
  const read = readTalk(q, null, v), talk = read.ok ? { ...nextTalk(null, read, { many: false, swaps: false }), fresh: [] } : null;
  if (ids && ids.length >= (v.isManager ? v.projects : v.capex).length) ids = null; // no list of its own: the answer looked at everything
  if (talk && read.ask === "rank" && read.limit > 1) return { ...talk, conds: [theseOf(ids?.length === read.limit ? ids : rowsFor(v, talk.conds).sort(byField(FIELDS[read.field] ? read.field : "rec", read.low)).slice(0, read.limit).map((p) => p.id))], ask: "list" };
  if (talk) { if (ids?.length > 1 && /^(?:list|count)$/.test(talk.ask)) { const mine = rowsFor(v, talk.conds).map((p) => p.id); if (mine.length !== ids.length || mine.some((id) => !ids.includes(id))) { return { ...talk, conds: [theseOf(ids)], ask: "list" }; } } return talk; }
  return ids?.length > 1 && ids.length < v.capex.length ? { conds: [theseOf(ids)], fresh: [], ask: "list", field: "" } : null;
}
export const theseTalk = (ids) => ({ conds: [theseOf(ids)], fresh: [], ask: "list", field: "" });

/** The complete question behind a turn without conditions: the subjects of the portfolio answer it with everything they know. */
export const plainQuestion = (t) => ({ list: "How many projects are there?", count: "How many projects are there?", who: "Who are the project managers?", risks: `What are the ${t.level ? `${t.level} ` : "open "}risks?`, where: "How many projects does each site have?", stage: "How many projects are at each stage?", why: "Why are projects late?", progress: "Show the progress of the approved projects",
  rank: t.limit > 1 ? `Which are the ${t.limit} ${t.low ? "smallest" : "largest"} projects?` : `Which project ${t.field === "rec" ? `is the ${t.low ? "smallest" : "largest"}` : `has the ${t.low ? "least" : "most"} ${LINE[t.field]}`}?`,
  figure: { rel: "How much has been released?", paid: "How much has been paid?", req: "How much is requested?", rec: "How much is recommended?", appr: "How much is approved?", toRelease: "How much is left to release?", toSpend: "How much is left to spend?", worth: "How much is recommended?", all: "Where do we stand overall?" }[t.field] }[t.ask] || "");

/** "Photos of Eastgate" and then "at Hillview?": the question before, with the new place, person, time or figure in it. "" = it does not fit. */
export function swapped(v, asked, q, read) {
  const again = (read.ask === "count" && /\bhow many\b/i.test(asked)) || (read.ask === "figure" && read.field === "same" && /\b(?:how much|paid|released|payments?|budget|requested|approved)\b/i.test(asked)); // "how many at Hillview?" after "how many high risks …?"
  if (!asked || (read.ask && !again && !(read.ask === "figure" && FIELDS[read.field] && !/^\W*how much/i.test(q.text))) || read.rest.length || read.conds.some((c) => !/^(?:site|manager)$/.test(c.kind) || c.not || (c.kind === "manager" && !c.who))) return "";
  let s = asked.replace(/[?.!\s]+$/, ""), did = false;
  const put = (names, to, before) => { for (const nm of names.sort((a, b) => b.length - a.length)) { const re = new RegExp(`\\b${nm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"); if (re.test(s)) { s = s.replace(re, to); did = true; return; } } s += ` ${before} ${to}`; did = true; };
  const parts = (name) => [name, ...name.split(/\s+/).filter((x) => x.length > 3)];
  for (const c of read.conds) c.kind === "site" ? put(v.names.list.filter((e) => e.kind === "site").flatMap((e) => parts(e.name)).filter((x) => !/^(?:central|office)$/i.test(x)), listOf(c.names), "at") : put(v.names.list.filter((e) => e.kind === "person").flatMap((e) => parts(e.name)), c.owner, "of");
  const time = read.time || q.period; if (time && !read.conds.some((c) => c.kind === "day")) { const old = findPeriod(s); if (old?.words) { const i = s.toLowerCase().indexOf(old.words.trim()); if (i >= 0) { s = `${s.slice(0, i)}${time.words.trim()}${s.slice(i + old.words.trim().length)}`; did = true; } } else { s += ` ${/^(?:in|on|by|since|next|last|this|today|yesterday|tomorrow|between|from)\b/.test(time.words.trim()) ? "" : "in "}${time.words.trim()}`; did = true; } }
  if (read.ask && !again) { const to = LINE[read.field].split(" ")[0], re = /\b(?:released|paid|requested|recommended|approved|spent)\b/i; if (!re.test(s)) return ""; s = s.replace(re, to); did = true; }
  return did ? `${s.replace(/\s+/g, " ")}?` : "";
}
