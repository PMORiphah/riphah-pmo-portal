// How far the work of a visitor's own list is, and the list's own words for it. A list often says "Snagging" or "läuft" and gives no percentage:
// then the progress is not known, never 0, and only a planned finish that has passed is late.
//   stateOf(p)        "running", "not_started", "done" or null (the list does not say)
//   blind(v)          true when the list gives no progress for any project that still runs
//   headsOf(v)        the list's own headings of its amounts and of its sites: "Award value", "Region"
//   namesManagers(v)  false when the list names nobody: the manager of the sample then only keeps the role going
//   work(v, q, noun)  the answers about running, not started, late, on schedule, progress and every status word of the list
//   unsaid(v, text)   takes "0% complete" out of a finished text about projects whose progress is not known
import { countOf, dayText, daysBetween, listOf, lowWords, money, sumOf, tableOf, upperFirst, wordsOf } from "./say.js";
import { chip, page, projectSource } from "./facts.js";

const n0 = (x) => Number(x) || 0, OPEN = (p) => p.workflow_stage !== "closed" && p.own_state !== "done", isCapex = (p) => (p.portfolio || "capex") === "capex";
const budgetOf = (p) => n0(p.df_recommended_amount) || n0(p.bac);
/** true = the list does not say how much of this project is done. */
export const unknown = (p) => p.pct_complete == null && OPEN(p);
export const stateOf = (p) => (!OPEN(p) ? "done" : p.own_state === "running" || n0(p.pct_complete) > 0 ? "running" : p.own_state || (["approved", "closed"].includes(p.workflow_stage) && p.pct_complete == null ? null : "not_started"));
export const blind = (v) => { const open = v.own ? v.capex.filter(OPEN) : [], going = open.filter(v.approved); return open.length > 0 && (going.length ? going : open).every(unknown); };

// ── the list's own headings ──
const imports = (v) => (v.tables.activity_log || []).filter((e) => e.action === "import" && e.entity_type === "projects" && e.details);
/** "Budget (EUR k)" → "budget": the words of a heading without its unit. */
const UNIT = /^(?:k|m|mn|mio|bn|tsd|thousands?|millions?|in|usd|eur|gbp|chf|aed|sar|qar|pkr|inr|cad|aud|kes|excl|incl|vat|net|gross)$/;
export const plainHead = (h) => wordsOf(String(h || "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ")).filter((w) => !UNIT.test(w)).join(" ");
const PLACE = /^(?:region|suburb|city|town|location|district|area|zone|county|state|borough|hospital|school|building|plant|property|estate|branch|store|standort|ort|stadt|ville|ciudad|sede|depot|station|campus|facility|province|country|hotel|market|precinct|ward|postcode)$/;
const heads = new WeakMap();
export function headsOf(v) {
  if (!v.own) return { amounts: {}, site: "", words: [] };
  if (heads.has(v.tables)) return heads.get(v.tables);
  const log = imports(v), of = (f) => plainHead(log.map((e) => e.details.heads?.[f]).filter(Boolean).pop()), amounts = {};
  for (const f of ["su_requested_amount", "df_recommended_amount", "bac", "amount_released", "payments_made", "actual_cost"]) if (of(f)) amounts[f] = of(f);
  const place = of("campus"), last = place.split(" ").pop(), site = PLACE.test(place) ? place : PLACE.test(last) ? last : "";
  const words = [...new Set([...Object.values(amounts), place, ...v.tables.projects.map((p) => wordsOf(p.own_status || "").join(" "))].flatMap((t) => t.split(" ")).filter((w) => w.length > 3))], out = { amounts, site, words };
  heads.set(v.tables, out); return out;
}
/** The one budget of a list stands in one column, whatever its heading: every project of the list has it, approved or not. */
export const oneBudget = (v) => { const a = headsOf(v).amounts; return !!a.df_recommended_amount && (!a.bac || a.bac === a.df_recommended_amount); };
export const contractOf = (v, p) => (oneBudget(v) ? budgetOf(p) : n0(p.bac) || (headsOf(v).amounts.df_recommended_amount ? 0 : n0(p.df_recommended_amount)));

// ── who manages the projects ──
/** The portal gives every second project of a list without managers to the sample's manager (live/ownData.js), assigned by nobody. */
export const stoodIn = (a) => a.assigned_by == null;
export const namesManagers = (v) => { if (!v.own) return true; const ids = new Set(v.tables.projects.map((p) => p.id)); return (v.tables.project_assignments || []).some((a) => ids.has(a.project_id) && !stoodIn(a)); };

// ── the questions ──
/** Words that ask nothing of their own: what is left of a question besides them belongs to somebody else's answer. */
const PLAIN = new Set(("how many much which what whats list show name names give tell me us who is are was were be been there do does did have has had we our ours my i the a an of in at on to for by still now currently today right yet already just only all any every each " +
  "project projects job jobs scheme schemes contract contracts works work site sites stage status phase state stand stands standing with that those these them it they and so number count total overall budget budgets value worth amount altogether together please can you could would " +
  "see find get being as marked called named one ones portfolio programme program list lists running").split(" "));
const RUNNING = / (?:on site|running|in progress|under way|underway|ongoing|active|in execution|in delivery|under construction|being built|work in progress|started|begun|commenced) /, NOT_YET = / (?:not|never|yet to|still to|waiting to|nothing|unstarted|didnt|havent|hasnt) (?:\w+ ){0,2}(?:start|started|begin|begun|commence|commenced|running|active|under way|underway) | unstarted | not (?:on site|in progress) (?:yet )?/;
const LATE = / (?:late|overdue|delayed|behind(?: (?:schedule|plan|their plan|time|the plan))?|past (?:their|the|its) (?:planned )?(?:finish|end|deadline|due date|completion)(?: date)?|missed (?:their|the|its) deadlines?|slipp\w+) /, TIMELY = / (?:on (?:time|track|schedule|plan|course)|ahead(?: of (?:schedule|plan|time))?) /;
/** Words of the list that the portal has a better answer for. */
const USUAL = /^(?:approved|closed|completed?|done|finished|not started|not begun|not yet started|running|in progress|under way|underway|ongoing|active|started|late|delayed|overdue|behind(?: schedule)?|on (?:time|track|schedule))$/;
const past = (v, p) => OPEN(p) && v.running(p) && !!p.end_date && p.end_date < v.today;

export function work(v, q, noun, pool) {
  // without any start in the list nobody can say what began this year
  if (v.own && q.period && / (?:start\w*|began|begun|begin\w*) /.test(q.full) && !v.tables.projects.some((p) => p.start_date) && !imports(v).some((e) => e.details.has?.includes("actual_start_date"))) return { kind: "work", projects: [], sources: [page("Projects", "proj")], followups: ["Which projects are running?", "Which projects have not started yet?"], answer: "Your list does not say when the projects start or started." };
  if (!v.own || q.period || q.why || q.on.sap || q.on.past || q.on.po || q.on.supplier) return null;
  // the question as it was typed, without the names in it
  let s = ` ${wordsOf(q.text).join(" ")} `; for (const n of [q.named.project?.name, q.named.site, q.named.person?.name].filter(Boolean)) { const w = wordsOf(n).join(" "); s = s.includes(` ${w} `) ? s.replace(` ${w} `, " ") : wordsOf(n).filter((x) => x.length > 2).reduce((t, x) => t.replace(` ${x} `, " "), s); }
  const place = headsOf(v).site, without = (t, re) => { for (let was; was !== t;) { was = t; t = t.replace(re, " "); } return t; }, rest = (...cut) => cut.reduce(without, s).split(" ").filter((w) => w && !PLAIN.has(w) && w !== place && w !== `${place}s`), one = q.named.project;
  const { list, label } = pool(v, q, noun), going = list.filter((p) => OPEN(p) && v.running(p)), late = going.filter((p) => past(v, p)).sort((a, b) => a.end_date.localeCompare(b.end_date));
  const site = upperFirst(lowWords().site), spoken = list.some((p) => p.own_status), sites = list.some((p) => p.campus), dated = list.some((p) => p.end_date);
  const base = { kind: "work", projects: [], sources: [one ? projectSource(one) : page("Projects", "proj")], followups: ["Where do we stand overall?", ...(dated ? ["Which projects are overdue?"] : []), ...(sites ? [`Show the budget by ${lowWords().site}`] : ["What is the largest project?"])] };
  const told = (rows, first, more = [], cols = []) => ({ ...base, headline: countOf(rows.length, noun), projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), answer: [first, ...(rows.length ? ["", tableOf([upperFirst(noun), ...(sites ? [site] : []), ...cols.map(([h]) => h), ...(sumOf(rows, budgetOf) ? ["Budget"] : [])], rows.slice(0, 12).map((p) => [p.name, ...(sites ? [p.campus || "—"] : []), ...cols.map(([, f]) => f(p)), ...(sumOf(rows, budgetOf) ? [budgetOf(p) ? money(budgetOf(p)) : "—"] : [])])), ...(rows.length > 12 ? ["", `The first 12 of ${rows.length}.`] : [])] : []), ...more.filter(Boolean).flatMap((t) => ["", t])].join("\n") });
  const sum = (rows) => { const x = sumOf(rows, budgetOf); return x ? `, with a budget of ${money(x)}` : ""; }, status = ["Status in your list", (p) => p.own_status || "—"], finish = ["Planned finish", (p) => dayText(p.end_date)];
  const lateLine = !dated ? "" : late.length ? `${one ? "Its planned finish" : `**${countOf(late.length, noun)}** ${late.length === 1 ? "is" : "are"} past the planned finish`}${one ? ` of ${dayText(one.end_date)} passed ${countOf(daysBetween(one.end_date, v.today), "day")} ago` : `: ${listOf([...late.slice(0, 4).map((p) => p.name), ...(late.length > 4 ? [`${late.length - 4} more`] : [])])}`}.` : one ? (one.end_date ? `Its planned finish is ${dayText(one.end_date)}.` : "") : `No ${noun} is past its planned finish.`;

  // one project whose progress the list does not give
  if (one && unknown(one)) {
    const is = `${stateOf(one) === "running" ? " It is under way" : stateOf(one) === "not_started" ? " It has not started" : ""}${one.own_status ? `${stateOf(one) ? ":" : " It says only that"} its status is “${one.own_status}”` : ""}`, tail = [is && `${is}.`, lateLine && ` ${lateLine}`].filter(Boolean).join("");
    const mine = { ...base, projects: [chip(one)], list: [{ project: one }], followups: [`Tell me about ${one.name}`] };
    if (/ (?:how far|progress|percent|percentage|how much (?:\w+ ){0,3}(?:done|complete)|how complete|status|stage|state) /.test(s) && !rest(/ (?:how far|progress|percent|percentage|done|completed?|along|status) /g).length) return { ...mine, answer: `Your list does not say how far **${one.name}** is.${tail}` };
    if ((RUNNING.test(s) || NOT_YET.test(s)) && !rest(NOT_YET, RUNNING).length) return { ...mine, answer: stateOf(one) ? `**${one.name}** ${stateOf(one) === "running" ? "is under way" : "has not started"}${one.own_status ? `: its status in your list is “${one.own_status}”` : ""}.${lateLine ? ` ${lateLine}` : ""}` : `Your list does not say whether **${one.name}** has started.` };
    if (TIMELY.test(s) && !rest(TIMELY).length) return { ...mine, answer: late.length ? `No. ${lateLine}` : `Your list does not say how far **${one.name}** is, so whether it is on schedule is not known.${lateLine ? ` ${lateLine}` : ""}` };
    if (LATE.test(s) && !rest(LATE).length && one.end_date) return { ...mine, answer: late.length ? `Yes. ${lateLine}` : v.running(one) ? `**${one.name}** is not past its planned finish of ${dayText(one.end_date)}. Your list does not say how far it is.` : `**${one.name}** is not approved yet, so it is not counted as late.` };
    return null;
  }
  if (one) return null;

  // who has the largest or smallest project, and how many are approved
  const end = /^ who (?:is responsible for|is in charge of|manages|leads|runs|looks after|is managing|is running) (?:our |the )?(?:(two|three|\d+) )?(largest|biggest|smallest) (?:project|job|scheme|contract) $/.exec(s);
  if (end && !end[1] && sumOf(v.capex, budgetOf)) { const p = [...v.capex].filter(budgetOf).sort((a, b) => (budgetOf(b) - budgetOf(a)) * (end[2] === "smallest" ? -1 : 1))[0], by = v.managers(p.id); return { ...base, projects: [chip(p)], sources: [projectSource(p)], followups: [`Tell me about ${p.name}`], answer: by.length ? `${listOf(by.map((x) => `**${x}**`))} manages **${p.name}**, the ${end[2]} ${noun} with a budget of ${money(budgetOf(p))}.` : `**${p.name}** is the ${end[2]} ${noun}, and your list names no manager for it.` }; }
  if (/ how many /.test(s) && / approved /.test(s) && !/ (?:not|un\w+) /.test(s) && !rest(/ approved /g).length) { const rows = list.filter(v.approved), shut = rows.filter((p) => !OPEN(p)).length; if (rows.length) return { ...base, headline: countOf(rows.length, noun), projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), answer: `**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "is" : "are"} approved${rows.length < list.length ? `, of ${list.length}` : ""}${sum(rows)}.${shut ? ` ${shut === rows.length ? "All" : shut} of them ${shut === 1 ? "is" : "are"} closed.` : ""}` }; }

  // a status word of the list, as it was typed there: "What is in snagging?"
  const words = [...new Set(list.map((p) => p.own_status).filter(Boolean))].map((w) => ({ w, plain: wordsOf(w).join(" ") })).filter((x) => x.plain && !USUAL.test(x.plain)).sort((a, b) => b.plain.length - a.plain.length);
  const all = [...new Set(v.capex.map((p) => p.own_status).filter(Boolean))].map((w) => wordsOf(w).join(" ")).filter((w) => w && !USUAL.test(w)), said = words.filter((x) => s.includes(` ${x.plain} `)).filter((x, i, l) => !l.slice(0, i).some((y) => y.plain.includes(x.plain) && y.plain !== x.plain));
  const none = !said.length && all.find((w) => s.includes(` ${w} `));
  if (none && !rest(new RegExp(` ${none} `)).length) return { ...base, answer: `No ${noun}${label} is “${none}”.` };
  if (said.length && !/ (?:not|without|except|no) /.test(s) && !rest(...said.map((x) => new RegExp(` ${x.plain}(?= )`, "g"))).length) {
    const rows = list.filter((p) => said.some((x) => wordsOf(p.own_status || "").join(" ") === x.plain)), names = listOf([...new Set(said.map((x) => x.plain))].map((x) => `“${said.find((y) => y.plain === x).w}”`));
    return told(rows, `**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "has" : "have"} the status ${names} in your list${sum(rows)}.`, [], [...(said.length > 1 ? [status] : []), ...(rows.some((p) => p.end_date) ? [finish] : [])]);
  }

  if (NOT_YET.test(s) && !rest(NOT_YET).length) {
    const rows = list.filter((p) => stateOf(p) === "not_started").sort((a, b) => String(a.start_date || "9").localeCompare(String(b.start_date || "9"))), quiet = list.filter((p) => stateOf(p) === null).length;
    return told(rows, rows.length ? `**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "has" : "have"} not started${sum(rows)}.` : `Every ${noun}${label} has started${quiet ? ", as far as your list says" : ""}.`, [quiet && `For ${countOf(quiet, noun)} more your list does not say whether the work has begun.`], [...(rows.some((p) => p.start_date) ? [["Planned start", (p) => dayText(p.start_date)]] : []), ...(spoken ? [status] : [])]);
  }
  if (RUNNING.test(s) && !NOT_YET.test(s) && !rest(RUNNING).length && !/ what (?:is|does|do) (?:\w+ )?(?:running|active) /.test(s) && / (?:projects?|jobs?|schemes?|contracts?|works?|what|which|many|on site) /.test(s)) {
    const rows = list.filter((p) => stateOf(p) === "running"), quiet = list.filter((p) => stateOf(p) === null).length, by = [...new Set(rows.map((p) => p.own_status).filter(Boolean))];
    return told(rows, rows.length ? `**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "is" : "are"} under way${sum(rows)}.${by.length > 1 && by.length < 7 ? ` In the words of your list: ${listOf(by.map((w) => `${rows.filter((p) => p.own_status === w).length} “${w}”`))}.` : ""}` : `No ${noun}${label} is under way${quiet ? ", as far as your list says" : ""}.`, [quiet && `For ${countOf(quiet, noun)} more your list does not say whether the work has begun.`], [...(by.length > 1 ? [status] : []), ...(rows.some((p) => p.end_date) ? [finish] : []), ...(rows.some((p) => p.pct_complete != null) ? [["Done", (p) => (p.pct_complete == null ? "—" : `${Math.round(n0(p.pct_complete))}%`)]] : [])]);
  }

  if (!blind(v) && / (?:average|mean) /.test(s) && / (?:progress|percent|percentage|completion|complete|done) /.test(s) && !rest(/ (?:average|mean|progress|percent|percentage|completion|completed?|done|running|approved) /g).length) {
    const rows = going.filter((p) => p.pct_complete != null), dark = going.length - rows.length; if (rows.length) return { ...base, answer: `The **${countOf(rows.length, noun)}** still going on${label} ${rows.length === 1 ? "is" : "are"} **${Math.round(sumOf(rows, (p) => p.pct_complete) / rows.length)}%** done on average, each counted the same.${dark ? ` For ${countOf(dark, noun)} more your list does not say.` : ""}` };
  }
  if (/ (?:planned|target) (?:finish|start) dates? | (?:finish|start) dates /.test(s) && !rest(/ (?:planned|target|finish|start|dates?|when) /g).length && dated) {
    const by = / start /.test(s) ? "start_date" : "end_date", rows = list.filter((p) => OPEN(p) && p[by]).sort((a, b) => a[by].localeCompare(b[by])), left = list.filter((p) => OPEN(p) && !p[by]).length;
    if (rows.length) return told(rows, `The planned ${by === "end_date" ? "finish" : "start"} of the **${countOf(rows.length, noun)}** still open${label}, the earliest first.`, [left && `For ${countOf(left, noun)} more your list gives none.`], [[by === "end_date" ? "Planned finish" : "Planned start", (p) => dayText(p[by])]]);
  }
  // a word that building sites and IT teams use for a status, but not this list
  const odd = / (snagging|snags|mobilis\w+|mobiliz\w+|handover|commissioning|testing|uat|defects|design|procurement|tender|rollout|on hold|paused|stopped|cancelled|canceled) /.exec(s);
  if (odd && !rest(new RegExp(` ${odd[1]} `)).length && / (?:projects?|jobs?|schemes?|works?|what|which|many) /.test(s)) return { ...base, answer: `Your list gives no ${noun} the status “${odd[1]}”.${spoken ? ` Its own words are ${listOf([...new Set(list.map((p) => p.own_status).filter(Boolean))].slice(0, 6).map((w) => `“${w}”`))}.` : ""}` };

  if (!v.capex.some((p) => p.end_date) && LATE.test(s) && !rest(LATE).length) return { ...base, answer: `What is late or due is not known: the list has no planned ${v.capex.some((p) => p.start_date) ? "finish " : ""}dates.` };
  // what cannot be judged without progress
  if (!blind(v)) return null;
  const NOT = "Your list does not say how far the projects are";
  if (dated && LATE.test(s) && !rest(LATE).filter((w) => !/^(?:most|worst|longest|dates?|any|badly|very|far)$/.test(w)).length) return told(late, late.length ? `**${countOf(late.length, noun)}**${label} ${late.length === 1 ? "is" : "are"} past the planned finish${sum(late)}, the longest overdue first.` : `No ${noun}${label} is past its planned finish.`, [`${NOT}, so only a planned finish that has passed counts as late.`], [finish, ["How late", (p) => countOf(daysBetween(p.end_date, v.today), "day")]]);
  if (/ (?:spi|cpi|schedule performance|cost performance|earned value|performance(?: index)?) /.test(s) && !/ (?:report|page|where) /.test(s)) return { ...base, answer: `Your list does not say how much is done, so cost and schedule cannot be judged: ${/ spi | schedule performance /.test(s) ? "SPI compares the work done with the work planned by today" : / cpi | cost performance /.test(s) ? "CPI compares the work done with what it cost" : "CPI and SPI both start from the work done"}.${lateLine ? ` ${lateLine}` : ""}` };
  if (TIMELY.test(s) && !rest(TIMELY).length) return { ...base, projects: late.slice(0, 4).map(chip), answer: `${NOT}, so which are on schedule is not known.${lateLine ? ` ${lateLine}` : ""}` };
  if (/ (?:how far|progress|percent (?:complete|done)|percentage (?:is )?(?:complete|done)|percent is (?:complete|done)|furthest|farthest|most advanced|how (?:much|complete) (?:\w+ ){0,3}(?:done|complete|completed|finished|are|is)) /.test(s) && !rest(/ (?:how far|progress|percent|percentage|average|mean|done|completed?|finished|along|furthest|farthest|most advanced|more|less|than|over|under|\d+) /g).length) return { ...base, projects: late.slice(0, 4).map(chip), answer: `${NOT}.${lateLine ? ` ${lateLine}` : ""}` };
  if (/ (?:over ?budget|over their budgets?|overrun\w*|over ?spen[dt]\w*|within budget|on budget) /.test(s) && v.capex.some((p) => n0(p.actual_cost) > 0)) {
    const over = going.filter((p) => n0(p.actual_cost) > budgetOf(p) && budgetOf(p) > 0).sort((a, b) => n0(b.actual_cost) - budgetOf(b) - (n0(a.actual_cost) - budgetOf(a)));
    return told(over, over.length ? `**${countOf(over.length, noun)}**${label} ${over.length === 1 ? "has" : "have"} spent more than the whole budget.` : `No ${noun}${label} has spent more than its whole budget.`, ["Your list does not say how much is done, so whether the others spend too fast for their work is not known."], [["Spent", (p) => money(p.actual_cost)]]);
  }
  return null;
}

/** Where the list names no managers, no answer names one, and nobody "has no manager" either. */
export const noManagers = (v, q) => (v.own && !v.isManager && !namesManagers(v) && ((q.named.person && v.person(q.named.person.id)?.role === "project_manager") || / (?:managers?|manages?|managed|managing|pms?|in charge|responsible|leads?|leading|runs|looks after|superintendents?|coordinators?|whose|who owns|who has|who handles|who is on) /.test(` ${wordsOf(q.text).join(" ")} `)) && !/ (?:how (?:do|can)|where (?:do|can)|page|assign|add|change|what (?:does|can|is)) /.test(` ${wordsOf(q.text).join(" ")} `)
  ? { kind: "not in the list", projects: q.named.project ? [chip(q.named.project)] : [], sources: [], followups: ["Where do we stand overall?", ...(q.named.project ? [`Tell me about ${q.named.project.name}`] : [])], answer: "Your list names no project managers." } : null);

/** "Which projects in Lisbon are late?" where the list has no Lisbon: said, never left out of the question. */
const NO_PLACE = /^(?:january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|english|german|deutsch|french|spanish|italian|portuguese|arabic|urdu|excel|word|total|quarter|summer|winter|spring|autumn|christmas|all|each|every|which|what|the|our|your|my)$/;
export function nowhere(v, q, raw) {
  if (!v.own || q.named.project || q.named.site || q.named.person || q.on.supplier) return null;
  const m = /\b(?:in|at) (?:the )?(\p{Lu}[\p{L}'’-]{3,}(?: \p{Lu}[\p{L}'’-]+)*)/u.exec(raw); if (!m) return null;
  const said = wordsOf(m[1]), site = lowWords().site; if (!said.length || said.some((w) => w.length < 3 || NO_PLACE.test(w) || w === site || v.names?.all?.has(w))) return null;
  const sites = [...new Set(v.capex.map((p) => p.campus).filter(Boolean))].sort();
  return { kind: "not in the list", projects: [], sources: [page("Projects", "proj")], followups: ["Where do we stand overall?", ...(sites.length ? [`Show the budget by ${site}`] : [])], answer: sites.length ? `Your list has no ${site} “${m[1]}”. It names ${listOf([...sites.slice(0, 8), ...(sites.length > 8 ? [`${sites.length - 8} more`] : [])])}.` : `Your list names no ${site}s, so nothing is known about “${m[1]}”.` };
}

// ── finished texts ──
const SAYS = [[/ is 0% complete and past its planned finish/g, " is past its planned finish"], [/, at 0%(?=[.;:"]|$)/g, ""], [/ and (?:the portal|it) shows 0%/g, ""], [/The portal shows 0%, and the planned finish/g, "The planned finish"], [/ and 0% (?:is done|complete)/g, ""], [/,? 0% (?:done|complete)(?= and| of)(?: and)?/g, ""], [/, 0% (?:done|complete)/g, ""],
  [/ with the project at 0%/g, ""], [/We are at 0%\. /g, ""], [/ and no progress has been reported yet/g, ", and your list does not say how far it is"], [/ and no progress has been reported/g, ", and your list does not say how far it is"], [/, but no progress has been reported yet\. When does the work start\?/g, ". How far is the work?"], [/,, /g, ", "], [/(^|: |\. )\*?\*?0%\*?\*? complete\b/g, "$1progress not in your list"], [/ (?:is|stands at) \*?\*?0%\*?\*?(?: complete)?(?=[.,;])/g, " has no progress in your list"]];
/** A text about projects whose progress the list does not give: a dash in the tables, nothing in the sentences. all: the text is about such projects only. */
export function unsaid(v, text, all = blind(v)) {
  if (!v.own || !/\b0%|no progress|\| Done \|/.test(text)) return text;
  const dark = v.tables.projects.filter((p) => isCapex(p) && unknown(p)); if (!dark.length) return text;
  const lit = v.tables.projects.filter((p) => !dark.includes(p));
  const lines = text.split("\n").map((line) => {
    if (!(all && !lit.some((p) => line.includes(p.name))) && !dark.some((p) => line.includes(p.name))) return line;
    return line.startsWith("|") ? line : SAYS.reduce((t, [re, to]) => t.replace(re, to), line);
  });
  // the column "Done" of a table: a dash, and no column at all when nobody in it has a figure
  const cells = (l) => l.replace(/^\| ?| ?\|$/g, "").split(" | ");
  for (let i = 0; i + 1 < lines.length; i++) if (lines[i].startsWith("| ") && lines[i + 1].startsWith("| ---")) {
    const head = cells(lines[i]), at = head.indexOf("Done"); let j = i + 2; if (at < 1) continue;
    for (; j < lines.length && lines[j].startsWith("|"); j++) { const c = cells(lines[j]); if (dark.some((p) => p.name === c[0])) { c[at] = "—"; lines[j] = `| ${c.join(" | ")} |`; } }
    if (lines.slice(i + 2, j).every((l) => cells(l)[at] === "—")) for (let k = i; k < j; k++) lines[k] = `| ${cells(lines[k]).filter((_, x) => x !== at).join(" | ")} |`;
  }
  return lines.join("\n");
}
