// A visitor's own list in the portal: the assistant answers from that list, in the list's words, and says what the list does not say.
//   ownTables(tables)  what an answer may look through: the sample's orders, tasks, past years … stay on their pages, no answer quotes them
//   ownFirst(v, …)     the questions this file answers itself: what the list says nothing about, sums of one or several amounts
//   listWords(v, …)    the visitor's words ("job", "contract value", "billed") put into the portal's for the other files, and back again
//   inListWords(v, …)  the finished answer: no released or paid figure the list never gave, no "recommended by finance"
import seed from "../../data/seed.json";
import { bullets, countOf, dayText, listOf, lowWords, money, share, STAGE, sumOf, tableOf, todayIso, upperFirst, wordFor, wordsOf } from "./say.js";
import { attention, chip, page, projectSource } from "./facts.js";
import { blind, contractOf, headsOf, namesManagers, noManagers, nowhere, oneBudget, plainHead, stateOf, stoodIn, unsaid, work } from "./ownWork.js";

const n0 = (x) => Number(x) || 0, isCapex = (p) => (p.portfolio || "capex") === "capex";
const samples = new Map(), idOf = (r) => r.id ?? r.sap_id ?? null;
const sampleIds = (t) => { if (!samples.has(t)) samples.set(t, new Set((seed.tables[t] || []).map(idOf).filter((x) => x !== null))); return samples.get(t); };
/** true once the visitor's list has replaced the sample's projects (the same rule as isOwnList in live/ownData.js, without the page's store). */
export const isOwn = (tables) => { const all = tables?.projects || []; return all.length > 0 && !all.some((p) => sampleIds("projects").has(p.id)); };

/** People, places and settings stay; everything else of the sample is not the visitor's. */
const KEPT = new Set(["user_profiles", "settings", "campuses", "cost_centers", "sectors", "segments", "regions", "project_assignments"]);
export function ownTables(tables, me) {
  if (!isOwn(tables)) return tables;
  const out = { ...tables };
  // a list without managers: the sample's manager only stands in, so that the role has projects to show; no answer names that person
  if (me?.role !== "project_manager") out.project_assignments = (tables.project_assignments || []).filter((a) => !stoodIn(a));
  for (const t of Object.keys(tables)) if (!KEPT.has(t) && Array.isArray(tables[t]) && sampleIds(t).size) out[t] = tables[t].filter((r) => !sampleIds(t).has(idOf(r)));
  // the computed views of the past projects carry other keys: they go with the projects they belong to
  const past = new Set((out.past_projects || []).map((p) => p.id));
  for (const t of Object.keys(out)) if (/^past_project_/.test(t) && Array.isArray(out[t])) out[t] = out[t].filter((r) => past.has(r.past_project_id ?? r.id));
  // A list seldom has an actual start. Where progress is reported, or the list says that the work is going on, it has started; without this every running project would count as not started.
  const today = todayIso(); out.projects = out.projects.map((p) => (p.actual_start_date || !(p.workflow_stage === "closed" || Number(p.pct_complete) > 0 || p.own_state === "running") ? p : { ...p, actual_start_date: p.start_date && p.start_date <= today ? p.start_date : today }));
  return out;
}

// ── what the list says ──
const imports = (v) => (v.tables.activity_log || []).filter((e) => e.action === "import" && e.entity_type === "projects" && e.details);
/** The one budget of a list is written into requested, recommended and approved: figures that are all the same say nothing of their own. */
const ONE = { su_requested_amount: ["df_recommended_amount", "bac"], df_recommended_amount: ["bac"] }, unlike = (a, b) => a > 0 && b > 0 && Math.abs(a - b) > Math.max(1, a * 0.002);
/** false = the list has no such column and nobody has typed one in since. */
export function knows(v, field) {
  if (!v.own) return true;
  const log = imports(v), all = v.tables.projects.filter(isCapex);
  if (field === "su_requested_amount" && log.some((e) => e.details.has?.includes("df_recommended_amount") && e.details.has.includes(field))) return all.some((p) => unlike(n0(p.su_requested_amount), n0(p.df_recommended_amount)));
  if (ONE[field]) return all.some((p) => ONE[field].some((f) => unlike(n0(p[field]), n0(p[f]))));
  if (log.some((e) => e.details.has?.includes(field))) return true;
  if (field === "payments_made" && (v.tables.project_payments || []).length) return true;
  return all.some((p) => (typeof p[field] === "string" ? p[field] : n0(p[field]) > 0));
}
/** Does the list give any amount for what a project may cost? */
const priced = (v) => !v.own || v.tables.projects.some((p) => isCapex(p) && (n0(p.bac) > 0 || n0(p.df_recommended_amount) > 0));
/** The heading of the list's own column, when the import wrote it down. */
const headOf = (v, field) => imports(v).map((e) => e.details.heads?.[field]).filter(Boolean).pop() || "";

/** The list's own word for an amount, when its heading is known: "Certified to Date" → "certified"; else the portal's. */
const WORDS = { amount_released: /\b(billed|invoiced|certified|drawn|claimed)\b/i, payments_made: /\b(received|collected)\b/i };
const wordOf = (v, field, usual) => WORDS[field]?.exec(headOf(v, field))?.[1]?.toLowerCase() || usual;

// ── the words for the amounts, as builders, estates offices and finance people say them ──
const AMOUNTS = [
  { id: "requested", field: "su_requested_amount", re: "requested|requests?|asked for|applied for|bid for", word: () => "requested" },
  { id: "contract", field: "bac", re: "(?:total |original |full |combined |overall |current )*contract(?:s|ed)? (?:values?|sums?|amounts?|amts?|prices?|totals?|budgets?)|(?:total |full |combined |overall )*award(?:ed)? (?:values?|sums?|amounts?|prices?)|(?:total |combined )*(?:value|worth|sum|amount|total) of (?:all |the |our |my |these )*contracts?|contracted(?: value| amount| sum)?|under contract|awarded|order book|contracts? (?=worth|add|come|total)", word: (m) => (/award\w* [vsap]/.test(m) ? "award value" : "contract value"), noun: true },
  { id: "approved", field: "bac", re: "(?:approved|committed|authori[sz]ed|sanctioned|agreed)(?: capital)?(?: budgets?| amounts?| sums?| allocations?| funds?| funding| money)?|approvals?", word: () => "approved" },
  { id: "budget", field: "df_recommended_amount", re: "(?:capital |total |overall |full |whole )*(?:allocat(?:ed|ions?)|budgets?|budgeted|funding|recommended|recommendations?|programme value|portfolio value|project values?|total values?|overall value|value|worth)", word: (m) => (/alloc/.test(m) ? "allocated" : "budget"), noun: (m) => !/alloc/.test(m) },
  { id: "billed", field: "amount_released", re: "to (?:bill|invoice|certify|draw|claim)|(?:total |amount )?(?:billed|billings?|invoiced|certified|drawn(?: down)?|draws|drawdowns?|claimed|valued|valuations?)(?: amount| value| to date| so far)*", word: (m) => (/bill/.test(m) ? "billed" : /invoic/.test(m) ? "invoiced" : /certif/.test(m) ? "certified" : /draw/.test(m) ? "drawn" : /claim/.test(m) ? "claimed" : "valued") },
  { id: "released", field: "amount_released", re: "(?:budgets? |funds? |money )?(?:releas(?:ed?|es)|disbursed)(?: budgets?| amounts?| funds?| so far| to date)*", word: () => "released" },
  { id: "spent", field: "actual_cost", re: "(?:total |actual |capital |job |project |the )*(?:spent|spend|spending|expenditures?|expenses?|outlay|costs?|costed)(?: to date| so far| incurred)*", word: () => "spent" },
  { id: "paid", field: "payments_made", re: "(?:total )?(?:paid(?: out)?|payments?(?: made)?|received|collected|receipts|cash in)(?: to date| so far)*", word: (m) => (/receiv|receipt|cash in/.test(m) ? "received" : /collect/.test(m) ? "collected" : "paid") },
];
/** The list's own headings as words for its amounts: "award value", "certified to date". Left out where the words above know them already. */
function headed(v) {
  const h = headsOf(v); if (h.asked) return h.asked;
  const KIND = { su_requested_amount: "requested", df_recommended_amount: "budget", bac: "contract", amount_released: "released", payments_made: "paid", actual_cost: "spent" }, out = [], a = h.amounts, seen = new Set();
  for (const f of ["bac", "df_recommended_amount", "su_requested_amount", "amount_released", "payments_made", "actual_cost"]) {
    const words = a[f]; if (!words || seen.has(words)) continue; seen.add(words);
    const id = f === "bac" || (f === "df_recommended_amount" && oneBudget(v)) ? "contract" : KIND[f], usual = AMOUNTS.find((x) => x.id === id), whole = id === "contract" || id === "requested" || id === "budget";
    if (/^(?:budgets?|total budget|approved(?: budget| amount)?|requested|released|spent|paid|value|total|amount|costs?|(?:capital |total |revised )*(?:budgets?|allocat(?:ed|ions?)))$/.test(words)) continue;
    if (!whole && AMOUNTS.some((x) => x.field === usual.field && new RegExp(`^(?:${x.re})$`).test(words))) continue;
    out.push({ id, field: usual.field, re: words.replace(/s$/, "s?"), word: whole ? () => words : usual.word, noun: whole });
  }
  return (h.asked = out);
}
/** "scheme", "job": the visitor's own word for a project. */
const NOUNS = / (jobs?|schemes?|contracts?|works|builds?|sites jobs) /, nounOf = (full) => { const m = NOUNS.exec(full.replace(/ contracts? (?:values?|sums?|amounts?|amts?|prices?|totals?|budgets?) /g, " ")); return !m ? "project" : m[1] === "works" ? "project" : m[1].replace(/s$/, ""); };
/** The amounts a question names, in its order. "Approved budget" is one amount, "budget and spend" are two. */
export function amountsIn(full, v) {
  let s = full; const found = [];
  for (const a of [...(v ? headed(v) : []), ...AMOUNTS]) for (const m of [...s.matchAll(new RegExp(` (${a.re})(?= )`, "g"))]) {
    if (!found.some((f) => f.id === a.id)) found.push({ ...a, at: m.index, end: m.index + m[0].length, said: m[1].trim(), label: a.word(m[1]), isNoun: typeof a.noun === "function" ? a.noun(m[1]) : !!a.noun });
    s = s.slice(0, m.index) + " " + "#".repeat(m[0].length - 1) + s.slice(m.index + m[0].length);
  }
  found.sort((a, b) => a.at - b.at);
  // "How much of the budget is spent", "the budget released": the budget only says of what
  return found.filter((f) => f.id !== "budget" || !/worth|value/.test(f.said) || found.length === 1 || / and | versus | vs /.test(full));
}

const LEAVE = / (?:which|top|largest|biggest|smallest|highest|lowest|most|least|by|per|each|every|month|months|monthly|quarter|average|mean|means|meaning|difference|differ|compare|compared|versus|vs|than|why|when|who|whom|whose|sap|past|proposals?|suppliers?|vendors?|orders?|if|forecast|where|add|record|enter|update|draft|write|charge|build this|risk|risks|items?|deliverables?|documents?|photos?|cpi|spi|late|overdue|behind|closed|running|finished|completed|ongoing|active|priority|carry|benefits?|revenue|people|manager|managers|last|next|tomorrow|yesterday|week|today|breakdown|split|chart|table|january|february|march|april|may|june|july|august|september|october|november|december|over|above|below|under|between|exceed\w*|variance|tax|vat|largest|excluding|except|without|not|nothing|no|before|after|during|since|until) /;
const PERCENT = / (?:percent|percentage|per cent|share|proportion|how much of|what part|fraction) /;
const LEFT = / (?:left|remain(?:s|ing)?|balance|still (?:to be|to|has to|have to)|to (?:bill|invoice|certify|draw|claim|spend|release)|yet to(?: be)?|unspent|unbilled|uninvoiced|unreleased|available|to go) /;
const OWED = / (?:unpaid|owe|owed|owes|owing|outstanding|receivables?|payables?|debtors?|creditors?|not (?:been |yet )*(?:paid|received|collected)(?: yet)?|unsettled|open (?:invoices?|bills?|payments?)|(?:invoices?|bills?) (?:\w+ )?(?:open|due|pending)|pending payments?|payments? (?:\w+ ){0,2}pending|still to (?:be )?(?:pay|paid|receive|received|collect|collected)|yet to (?:be )?(?:pay|paid|receive|received|collected)|(?:left|have|need) to (?:be )?(?:pay|paid)) /;
const NOT_OWED = / (?:which projects?|nothing|answers?|reply|replies|updates?|explanation|items?|deliver\w*|orders?|purchase|tasks?|requests?|risks?|proposals?|decisions?|approvals?|documents?|sap|year|years|past|favou?r|percent|percentage|what does|mean|means|difference|suppliers? (?:has|have)|month|months|september|october|by site|by campus|per project|per site) /;

/** The projects a question is about, and how the answer calls them. */
function poolOf(v, q, noun) {
  const { project: p, site, person } = q.named, of = (list, label) => ({ list, label });
  if (p) return of([p], ` on **${p.name}**`);
  if (site && person) return of(v.capex.filter((x) => x.campus === site && v.managerIds(x.id).includes(person.id)), ` for ${person.name} at ${site}`);
  if (site) return of(v.capex.filter((x) => x.campus === site), ` at **${site}**`);
  if (person) return of(v.capex.filter((x) => v.managerIds(x.id).includes(person.id)), ` for **${person.name}**`);
  return of(v.capex, v.isManager ? ` on your ${noun}s` : "");
}
const sources = (v, q) => [q.named.project ? projectSource(q.named.project) : v.isManager ? page("Projects", "proj") : page("Dashboard", "cmd")];
const doesNotSay = (words) => `Your list does not say how much is ${listOf(words).replace(/ and ([^ ]+)$/, " or $1")}.`;
/** What the question calls the amount when the list has none: "billed", "paid", "the contract value". */
const goOn = (v, q) => { const site = lowWords().site; return q.named.project ? [`Tell me about ${q.named.project.name}`] : [`Show the budget by ${site}`, "Which projects need attention this week?", ...(knows(v, "actual_cost") ? ["How much have we spent?"] : [])].slice(0, 3); };

/** "What is unpaid?", "what do we still owe?": released (billed) less paid (received). The same words on the sample and on a list. */
export function unpaid(v, q, noun = "project") {
  const s = q.full; if (!OWED.test(s) || NOT_OWED.test(s) || (!v.own && / releas/.test(s)) || q.on.sap || q.on.past || q.on.supplier || q.on.po || q.why) return null;
  const said = amountsIn(s, v), word = said.find((a) => a.id === "billed")?.label || (/ invoices? | unpaid invoices? /.test(s) && v.own ? "billed" : wordOf(v, "amount_released", "released")), got = / (?:receiv\w*|collect\w*|debtors?|owed to us|owe us|owes us) /.test(s) ? "received" : wordOf(v, "payments_made", "paid");
  const rel = knows(v, "amount_released"), pay = knows(v, "payments_made"), base = { kind: "bills", sources: sources(v, q), projects: q.named.project ? [chip(q.named.project)] : [], followups: goOn(v, q) };
  if (!rel || !pay) {
    const { list, label } = poolOf(v, q, noun), have = rel ? [sumOf(list, (p) => p.amount_released), word] : pay ? [sumOf(list, (p) => p.payments_made), got] : knows(v, "actual_cost") ? [sumOf(list, (p) => p.actual_cost), "spent"] : null;
    return { ...base, answer: `${!rel && !pay ? `Your list says nothing about ${got === "received" ? "money received" : "payments"}, so what is still open is not known.` : `Your list does not say how much is ${rel ? got : word}, so what is still open is not known.`}${have ? ` It says that **${money(have[0])}** is ${have[1]}${label}.` : ""}` };
  }
  const { list, label } = poolOf(v, q, noun), open = (p) => Math.max(0, n0(p.amount_released) - n0(p.payments_made)), rows = list.filter((p) => open(p) > 0).sort((a, b) => open(b) - open(a)), all = sumOf(rows, open), one = !!q.named.project;
  const a = sumOf(list, (p) => p.amount_released), b = sumOf(list, (p) => p.payments_made);
  if (!rows.length) return { ...base, answer: a ? `Nothing is open${label}: all ${money(a)} ${word} is ${got}.` : `Nothing has been ${word}${label} yet, so nothing is open.` };
  return { ...base, headline: money(all), answer: [`**${money(all)}** is ${word} but not yet ${got}${label}: ${money(a)} ${word}, ${money(b)} ${got}.${v.own ? "" : " The portal keeps no unpaid bills, so this is the nearest figure to them."}`,
    ...(one || rows.length < 2 ? [] : ["", tableOf([upperFirst(noun), upperFirst(word), upperFirst(got), "Still open"], rows.slice(0, 6).map((p) => [p.name, money(p.amount_released), money(p.payments_made), money(open(p))])), ...(rows.length > 6 ? ["", `The 6 largest of ${rows.length}.`] : [])])].join("\n"),
    projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), followups: one ? [`Tell me about ${q.named.project.name}`] : ["How much has been paid?", `Released budget by ${lowWords().site}`] };
}

/** One, two or three amounts of the whole list, a site, a manager or a project. On the sample only when two or more are asked for. */
export function amounts(v, q, noun = "project") {
  const s = q.full, asked = amountsIn(s, v); if (v.own && !asked.length && LEFT.test(s) && / (?:money|cash|funds?|capital|how much) /.test(s) && knows(v, "actual_cost")) asked.push({ ...AMOUNTS.find((a) => a.id === (knows(v, "bac") ? "approved" : "budget")), at: 0, end: 0, said: "", label: "budget", isNoun: true });
  if (!asked.length || q.on.sap || q.on.past || q.on.supplier || q.on.po || q.on.proposal || q.period || q.why) return null;
  const left = LEFT.test(s), percent = PERCENT.test(s);
  if (!v.own && !(asked.length === 1 && asked[0].id === "contract" && !left && !percent && !/order book|awarded/.test(asked[0].said)) && (asked.length < 2 || left || percent || !/ (?:and|plus|as well as) /.test(s) || new Set(asked.map((a) => a.field)).size < 2 || !/ (?:how much|what (?:is|are|was|were|s)|whats|tell me|show me|give me|total) /.test(s))) return null;
  const rest = asked.reduceRight((t, a) => t.slice(0, a.at + 1) + " " + t.slice(a.end), s);
  if (LEAVE.test(rest) || (/ (?:projects?|jobs?|schemes?) (?:that|with|are|is|have|has) /.test(rest) && !/ how (?:much|many) /.test(s))) return null;
  // what is left over is only grammar: any other word means another question
  const ownWords = v.own ? headsOf(v).words : [], strange = q.content.filter((w) => !ownWords.includes(w) && !amountsIn(` ${w} `, v).length && !/^(?:contracts?|contracted|projects?|jobs?|schemes?|works?|builds?|underspen[dt]|backlog|value|values|sum|amount|amounts|amt|price|money|total|totals|budget|budgets|capital|programme|program|portfolio|list|left|remain\w*|balance|still|yet|available|unspent|unbilled|uninvoiced|unreleased|percent|percentage|share|proportion|part|fraction|overall|whole|full|altogether|together|combined|far|date|so|client|customer|company|book|order|cash|funds?|funding|pay|get|got|gone|go|job|original|current|under|worth|bill|invoice|certify|draw|claim|spend|release|figure|figures|number|numbers|many|much)$/.test(w));
  if (strange.length) return null;
  const { list, label } = poolOf(v, q, noun), p = q.named.project; if (!list.length) return null;
  const sum = (a) => sumOf(list, (x) => (a.id === "budget" ? budgetOf(v, x) : a.id === "contract" && v.own ? contractOf(v, x) : a.field === "bac" && !v.approved(x) ? 0 : x[a.field])), with_ = (a) => list.filter((x) => (a.id === "budget" ? budgetOf(v, x) : a.id === "contract" && v.own ? contractOf(v, x) : a.field === "bac" && !v.approved(x) ? 0 : n0(x[a.field])) > 0).length;
  const fields = asked.filter((a, i) => asked.findIndex((b) => b.field === a.field && b.id === a.id) === i), known = fields.filter((a) => knows(v, a.id === "budget" && !knows(v, a.field) ? "bac" : a.field)), lost = fields.filter((a) => !known.includes(a));
  const base = { kind: "amounts", sources: sources(v, q), projects: p ? [chip(p)] : [], followups: goOn(v, q) };
  const missing = lost.length ? doesNotSay([...new Set(lost.map((a) => (a.id === "contract" ? "contracted" : a.label === "budget" ? "budgeted" : a.label)))]) : "";
  const near = !known.length && !p && lost.some((a) => /^(?:spent|paid|released|billed)$/.test(a.id)) && [["actual_cost", "spent"], ["amount_released", "released"], ["payments_made", "paid"]].find(([f]) => knows(v, f) && !lost.some((a) => a.field === f));
  if (near) return { ...base, answer: `${missing} It says that **${money(sumOf(list, (x) => x[near[0]]))}** is ${wordOf(v, near[0], near[1])}${label}.` };
  if (!known.length) { const own = knows(v, "bac") || knows(v, "df_recommended_amount") ? sumOf(list, (x) => budgetOf(v, x)) : 0; return { ...base, answer: `${missing}${own ? ` It gives a budget of **${money(own)}**${label}${label ? "" : ` for the ${countOf(list.length, noun)}`}.` : ""}` }; }
  const many = (a) => { const k = with_(a); return p ? "" : k === list.length ? `${countOf(k, noun)}` : `${k} of ${countOf(list.length, noun)}`; };
  // "What is left to bill": one amount less another
  if (left && !lost.length) {
    const done = known.filter((a) => !/^(?:requested|contract|approved|budget)$/.test(a.id)), b = done[0] || (/ (?:unspent|spend|left|remain\w*|available|balance) /.test(s) && knows(v, "actual_cost") ? { ...AMOUNTS.find((a) => a.id === "spent"), label: "spent" } : / unbilled | uninvoiced /.test(s) && knows(v, "amount_released") ? { ...AMOUNTS.find((a) => a.id === "billed"), label: "billed" } : null);
    if (!b || done.length > 1) return missing ? { ...base, answer: missing } : null;
    const top = b.id === "paid" && knows(v, "amount_released") ? { ...AMOUNTS.find((a) => a.id === "released"), label: "released" } : known.find((a) => a !== b) || { ...AMOUNTS.find((a) => a.id === (knows(v, "bac") ? "approved" : "budget")), label: knows(v, "bac") ? "approved" : "budget" };
    const x = sum(top), y = sum(b); if (!x) return p || label ? null : { ...base, answer: doesNotSay(["budgeted"]) };
    return { ...base, headline: money(Math.max(0, x - y)), answer: `**${money(Math.max(0, x - y))}** is still to be ${b.label}${label}: ${money(y)} of the ${money(x)} ${top.label} is ${b.label} (${share(y, x) || "0%"}).` };
  }
  if (left) return { ...base, answer: missing };
  const bit = (a, i) => { if (v.own && i && !a.isNoun && !sum(a)) return `nothing is ${a.label}${p ? " on it" : ""} yet`; const x = sum(a), whole = i ? sum(known[0]) : 0, rate = i && known.length === 2 && whole && x <= whole * 1.5 && !/^(?:requested|contract|budget)$/.test(a.id) ? `, ${share(x, whole)} of it` : "";
    return a.isNoun ? `${i ? "the" : "The"} ${a.label}${p ? label.replace(/^ on /, " of ") : label}${!i && !p && !label ? ` of ${/ of /.test(many(a)) ? "" : "the "}${many(a).replace(/^1 (?!of)/, "")}` : ""} is **${money(x)}**${rate}` : `**${money(x)}** is ${a.label}${i ? "" : `${label}${p || (label && known.length > 1) || label.startsWith(" on your") ? "" : ` on ${many(a)}`}`}${rate}`; };
  if (percent && known.length === 1 && !/^(?:requested|contract|approved|budget)$/.test(known[0].id)) known.unshift({ ...AMOUNTS.find((a) => a.id === (knows(v, "bac") ? "approved" : "budget")), label: knows(v, "bac") ? "approved" : "budget", isNoun: false });
  if (percent && known.length > 1 && !lost.length) { const whole = known.find((a) => /^(?:requested|contract|approved|budget)$/.test(a.id)) || known[0], part = known.find((a) => a !== whole), x = sum(part), y = sum(whole); if (y) return { ...base, headline: share(x, y), answer: `**${Math.round((x / y) * 100)}%**${label}: ${money(x)} of the ${money(y)} ${whole.label} is ${part.label}.` }; }
  if (percent) return missing ? { ...base, answer: missing } : null;
  const only = known.length === 1 ? known[0] : null, req = !v.own && known.find((a) => a.id === "requested") && !label ? v.setting("dashboard_kpis")?.su_requested?.list || [] : [];
  return { ...base, headline: only ? money(sum(only)) : undefined, answer: `${listOf(known.map(bit))}.${only && /^(?:billed|released|spent|paid)$/.test(only.id) && !p && knows(v, "bac") ? ratioLine(v, only, list, sum(only)) : ""}${only?.id === "contract" && v.own ? partApproved(v, list, sum(only), p, noun) : ""}${missing ? ` ${missing}` : ""}${req.length ? ` In all ${req.length} proposals ${money(sumOf(req, (r) => r.amount))} was requested; the figure here is for the projects of this year.` : ""}` };
}
/** The one budget of a project of the list: what is allocated to it, else what is approved. */
const budgetOf = (v, p) => n0(p.df_recommended_amount) || n0(p.bac);
/** How much of the contract value is approved, when some of it still waits. */
const partApproved = (v, list, x, one, noun) => { const ok = list.filter(v.approved), y = sumOf(ok, (p) => p.bac); return x - y <= Math.max(1, x * 0.0005) ? "" : one ? " It is not approved yet." : y > 0 ? ` ${money(y)} of it is approved, on ${countOf(ok.length, noun)}.` : " None of it is approved yet."; };
const ratioLine = (v, a, list, x) => { const y = sumOf(list.filter(v.approved), (p) => p.bac); return y > 0 && x > 0 ? ` That is ${share(x, y)} of the ${money(y)} approved.` : ""; };

const BY = [["campus", /^(?:sites?|campus(?:es)?|locations?|jobsites?|areas?|districts?|regions?|hospitals?|buildings?|plants?|facilit(?:y|ies)|zones?|places?)$/], ["manager", /^(?:managers?|pms?|leads?|superintendents?|supers?|coordinators?|persons?|people|who|officers?|engineers?)$/], ["stage", /^(?:stages?|status(?:es)?|states?)$/], ["project", /^(?:projects?|jobs?|schemes?|contracts?|works)$/]];
/** "Spend by site", "which job has billed the most", "who has spent more than 80% of the budget": what the engine cannot sort by. */
function ranked(v, q, noun) {
  const s = q.full.replace(/ (?:project|job|contract|scheme|contracts|estates) (?=(?:managers?|leads?|coordinators?) )/g, " "), a = amountsIn(s, v).find((x) => /^(?:billed|released|paid|spent)$/.test(x.id)); if (!a || q.named.project || q.period || LEFT.test(s) || / (?:largest|biggest|last|latest|first|single|smallest) (?:single )?(?:payments?|invoices?|bills?) /.test(s) || / (?:month|months|monthly|quarter|when|why|not|nothing|no|without|over budget|average) /.test(s)) return null;
  const words = s.trim().split(" "), kind = (w) => BY.find(([, re]) => re.test(w || ""))?.[0], by = / (?:by|per|for each|for every|each|every|across)(?: the| all)? ([a-z]+)/.exec(s)?.[1], most = / (?:most|largest|biggest|highest|top|greatest) /.test(s), least = / (?:least|smallest|lowest|fewest) /.test(s);
  const rate = / (?:more|over|above|less|under|below|at least)(?: than)? (\d+(?:\.\d+)?)\s?(?:%|percent|per cent)/.exec(s) || / (?:more|over|above|less|under|below|at least)(?: than)? (\d+(?:\.\d+)?)\s?(?:%|percent|per cent)/i.exec(` ${String(q.text || "").toLowerCase()} `), sum = !rate && /\b(more than|over|above|less than|under|below|at least)\s+[^\d\s]{0,4}\s?(\d[\d,]*(?:\.\d+)?)\s?(k|thousand|m|mn|million|bn|billion)\b/i.exec(q.text || ""), group = kind(by) || (most || least || rate || sum ? kind(words.find((w) => /^(?:which|what|who|top)$/.test(w) ? kind(w) : kind(w))) || "project" : null);
  if (!group || !(by || most || least || rate || sum)) return null;
  if (!knows(v, a.field)) return null;
  const { list, label } = poolOf(v, q, noun), rows = new Map(), put = (k, p) => rows.set(k, [...(rows.get(k) || []), p]);
  for (const p of list) if (group === "project") put(p.name, p); else if (group === "manager") for (const m of v.managers(p.id)) put(m, p); else put(group === "stage" ? STAGE[p.workflow_stage] : p.campus || "No site", p);
  const all = [...rows].map(([name, ps]) => ({ name, ps, x: sumOf(ps, (p) => p[a.field]), y: sumOf(ps, (p) => budgetOf(v, p)) })), called = by && !/^(?:sites?|managers?|pms?|who|people|places?)$/.test(by) ? upperFirst(/^campus/.test(by) ? "campus" : by.replace(/ies$/, "y").replace(/s$/, "")) : "", head = group !== "project" && called ? called : group === "campus" ? upperFirst(lowWords().site) : group === "manager" ? upperFirst(lowWords().manager) : group === "stage" ? "Stage" : upperFirst(noun), base = { kind: "amounts", sources: sources(v, q), projects: [], followups: goOn(v, q) };
  const more = amountsIn(s, v).filter((b, i, l) => b.field !== a.field && /^(?:billed|released|paid|spent)$/.test(b.id) && knows(v, b.field) && l.findIndex((c) => c.field === b.field) === i), whole = / contracts? (?:values?|sums?|amounts?|prices?) /.test(s) ? "Contract value" : "Budget";
  const paid = priced(v), table = (r, max) => [tableOf([head, upperFirst(a.label), ...more.map((b) => upperFirst(b.label)), ...(paid ? [whole, "Share"] : [])], r.slice(0, max).map((g) => [g.name, money(g.x), ...more.map((b) => money(sumOf(g.ps, (p) => p[b.field]))), ...(paid ? [g.y ? money(g.y) : "—", g.y ? share(g.x, g.y) || "0%" : "—"] : [])])), ...(r.length > max ? ["", `The first ${max} of ${r.length}.`] : [])];
  if (rate) {
    const n = Number(rate[1]), under = /less|under|below/.test(rate[0]), hits = all.filter((g) => g.y > 0 && (under ? (g.x / g.y) * 100 < n : (g.x / g.y) * 100 > n)).sort((b, c) => (c.x / c.y - b.x / b.y) * (under ? -1 : 1)), what = `${under ? "less" : "more"} than ${n}% of the budget is ${a.label}`;
    return { ...base, answer: hits.length ? [`On **${countOf(hits.length, noun)}**${label} ${what}:`, "", ...table(hits, 8)].join("\n") : `On no ${noun}${label} ${what}.`, projects: group === "project" ? hits.slice(0, 4).map((g) => chip(g.ps[0])) : [], list: hits.flatMap((g) => g.ps).map((project) => ({ project })) };
  }
  if (sum) {
    const n = Number(sum[2].replace(/,/g, "")) * (/^(?:k|t)/i.test(sum[3]) ? 1e3 : /^m/i.test(sum[3]) ? 1e6 : 1e9) * (globalThis.__DEMO_BRAND__?.rate || 1), under = /less|under|below/i.test(sum[1]), hits = all.filter((g) => (under ? g.x < n : g.x > n)).sort((b, c) => (c.x - b.x) * (under ? -1 : 1)), what = `${under ? "less" : "more"} than ${money(n)} is ${a.label}`;
    return { ...base, answer: hits.length ? [`On **${countOf(hits.length, noun)}**${label} ${what}:`, "", ...table(hits, 8)].join("\n") : `On no ${noun}${label} ${what}.`, projects: group === "project" ? hits.slice(0, 4).map((g) => chip(g.ps[0])) : [], list: hits.flatMap((g) => g.ps).map((project) => ({ project })) };
  }
  all.sort((b, c) => (least && !most ? b.x - c.x : c.x - b.x));
  const top = Number(/ top (\d+) /.exec(s)?.[1]) || (group === "project" ? 5 : 12), first = all[0]; if (!first?.x && !least) return { ...base, answer: `Nothing is ${a.label}${label} yet.` };
  const place = group === "campus" ? `at **${first.name}**` : group === "manager" ? `on the ${noun}s of **${first.name}**` : group === "stage" ? `at the stage **${first.name}**` : `on **${first.name}**`;
  return { ...base, headline: most || least ? money(first.x) : undefined, answer: [most || least ? `The ${least && !most ? "least" : "most"} is ${a.label} ${place}: **${money(first.x)}**${first.y ? ` of ${money(first.y)}` : ""}.` : `**${money(sumOf(list, (p) => p[a.field]))}** is ${a.label}${label}, by ${head.toLowerCase()}; the most ${place}:`, "", ...table(all, top)].join("\n"), projects: group === "project" ? all.slice(0, 4).map((g) => chip(g.ps[0])) : [], list: group === "project" ? all.slice(0, top).map((g) => ({ project: g.ps[0] })) : undefined };
}
/** "Which jobs are under-billed?": the share billed beside the share done. */
function billing(v, q, noun) {
  const m = / (under|over) ?(billed|invoiced|certified|claimed) | (?:billed|invoiced|certified) (?:(?:too )?(little|much)|(behind|ahead)|less|more) (?:than|of) (?:the |their |its )?(?:progress|work|done|complete) /.exec(q.full); if (!m) return null;
  const word = m[2] || "billed", under = m[1] ? m[1] === "under" : !!(m[3] === "little" || m[4] === "behind"), base = { kind: "amounts", sources: sources(v, q), projects: [], followups: goOn(v, q) };
  if (!knows(v, "amount_released")) return { ...base, answer: doesNotSay([word]) };
  if (blind(v)) return { ...base, answer: "Your list does not say how much is done, so what is billed cannot be compared with it.".replace("billed", word) };
  const { list, label } = poolOf(v, q, noun), part = (p) => (n0(p.amount_released) / n0(p.bac)) * 100, gap = (p) => (under ? 1 : -1) * (n0(p.pct_complete) - part(p)), hits = list.filter((p) => n0(p.bac) > 0 && p.workflow_stage !== "closed" && gap(p) >= 1).sort((a, b) => gap(b) - gap(a));
  return { ...base, answer: hits.length ? [`On **${countOf(hits.length, noun)}**${label} ${under ? "less" : "more"} is ${word} than the work done:`, "", tableOf([upperFirst(noun), "Done", upperFirst(word), "Budget"], hits.slice(0, 8).map((p) => [p.name, `${n0(p.pct_complete)}%`, `${Math.round(part(p))}%`, money(p.bac)])), ...(hits.length > 8 ? ["", `The 8 widest of ${hits.length}.`] : [])].join("\n") : `On no ${noun}${label} is ${under ? "less" : "more"} ${word} than the work done.`, projects: hits.slice(0, 4).map(chip), list: hits.map((project) => ({ project })) };
}
/** Not started, as the list says it (stateOf in ownWork.js). */
function notStarted(v, q, noun) {
  if (!/ (?:not|never|havent|hasnt|yet to|still to|waiting to) (?:\w+ ){0,2}(?:start|started|begin|begun|commence|commenced) /.test(q.full) || q.named.project || / (?:why|when|budget|month|paid|spent|released|billed) /.test(q.full)) return null;
  const { list, label } = poolOf(v, q, noun), rows = list.filter((p) => stateOf(p) === "not_started").sort((a, b) => String(a.start_date || "9").localeCompare(String(b.start_date || "9")));
  return { kind: "not started", sources: [page("Projects", "proj")], projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), followups: goOn(v, { named: {} }), answer: rows.length ? [`**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "has" : "have"} not started.`, "", tableOf([upperFirst(noun), upperFirst(lowWords().site), "Planned start", "Budget"], rows.slice(0, 10).map((p) => [p.name, p.campus || "—", dayText(p.start_date), budgetOf(v, p) ? money(budgetOf(v, p)) : "—"])), ...(rows.length > 10 ? ["", `The first 10 of ${rows.length}.`] : [])].join("\n") : `Every ${noun}${label} has started.` };
}
/** What waits for an approval: with its budget, or with what was requested when the list gives no other amount. */
function waiting(v, q, noun) {
  if (!/ (?:wait\w*|await\w*|pending|not|un|under|still|yet|without|before) (?:\w+ ){0,3}(?:approv\w*|review|authori[sz]\w*|sanction\w*) | unapproved | (?:in|under|at) review /.test(q.full) || q.named.project || / (?:releas\w*|spent|paid|billed|proposals?|why|finance|executive|month|by|per) /.test(q.full)) return null;
  const { list, label } = poolOf(v, q, noun), rows = list.filter((p) => !v.approved(p)), some = rows.some((p) => budgetOf(v, p)), of = (p) => budgetOf(v, p) || n0(p.su_requested_amount), word = some ? "budget" : "requested", all = sumOf(rows, of);
  return { kind: "waiting", sources: [page("Projects", "proj")], projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), followups: goOn(v, { named: {} }), headline: countOf(rows.length, noun), answer: rows.length ? [`**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "is" : "are"} not approved yet${all ? `: ${money(all)} ${word}` : ""}.`, "", tableOf([upperFirst(noun), upperFirst(lowWords().site), "Stage", some ? "Budget" : "Requested"], rows.slice(0, 10).map((p) => [p.name, p.campus || "—", STAGE[p.workflow_stage], money(of(p))])), ...(rows.length > 10 ? ["", `The first 10 of ${rows.length}.`] : [])].join("\n") : `Every ${noun}${label} is approved.` };
}
/** Three short questions the subjects do not know: what was cut, who is furthest, what ends before the year does. */
function small(v, q, noun) {
  const s = q.full, { list, label } = poolOf(v, q, noun), base = { sources: [page("Projects", "proj")], projects: [], followups: goOn(v, q) };
  if (/ (?:cut|cuts|reduced|reductions?|trimmed|turned down|declined) /.test(s) && / (?:requests?|requested|budgets?|bids?|asked|approv\w*|much|what) /.test(s) && !q.named.project) {
    if (!knows(v, "su_requested_amount") || !knows(v, "bac")) return { ...base, kind: "amounts", answer: "Your list does not give a requested and an approved amount side by side, so what was cut is not known." };
    const ok = list.filter((p) => v.approved(p) && n0(p.su_requested_amount) > 0), x = sumOf(ok, (p) => p.su_requested_amount), y = sumOf(ok, (p) => p.bac);
    return { ...base, kind: "amounts", headline: money(x - y), answer: `**${money(Math.max(0, x - y))}** less was approved than requested${label}: ${money(y)} of ${money(x)} on the ${countOf(ok.length, noun)} approved so far.` };
  }
  if (/ (?:furthest|farthest) | most advanced | closest to (?:completion|finishing|done|the end) | nearly (?:done|finished|complete) /.test(s) && knows(v, "pct_complete")) {
    const rows = list.filter((p) => p.workflow_stage !== "closed" && n0(p.pct_complete) > 0).sort((a, b) => b.pct_complete - a.pct_complete); if (!rows.length) return null;
    return { ...base, kind: "progress", projects: rows.slice(0, 3).map(chip), list: rows.slice(0, 5).map((project) => ({ project })), answer: [`**${rows[0].name}** is the furthest along of the ${noun}s still running${label}: ${n0(rows[0].pct_complete)}% done.`, "", tableOf([upperFirst(noun), "Done", "Planned finish"], rows.slice(0, 5).map((p) => [p.name, `${n0(p.pct_complete)}%`, dayText(p.end_date)]))].join("\n") };
  }
  const end = / (?:before|by) (?:the )?(?:end of )?(?:the |this )?(?:(financial|fiscal|budget) )?year(?: end| s end)? /.exec(s);
  if (end && / (?:finish\w*|complet\w*|end|ends|done|hand(?:ed)? over|deliver\w*) /.test(s) && !/ (?:spend|spent|budget (?!year)|money) /.test(s) && list.some((p) => p.end_date)) {
    const y = Number(v.today.slice(0, 4)), to = end[1] ? `${v.today.slice(5) > "06-30" ? y + 1 : y}-06-30` : `${y}-12-31`, rows = list.filter((p) => p.workflow_stage !== "closed" && p.end_date && p.end_date >= v.today && p.end_date <= to).sort((a, b) => a.end_date.localeCompare(b.end_date));
    return { ...base, kind: "planned dates", projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), answer: rows.length ? [`**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "has" : "have"} a planned finish from today to ${dayText(to)}:`, "", tableOf([upperFirst(noun), upperFirst(lowWords().site), "Planned finish", "Done"], rows.slice(0, 10).map((p) => [p.name, p.campus || "—", dayText(p.end_date), `${n0(p.pct_complete)}%`])), ...(rows.length > 10 ? ["", `The first 10 of ${rows.length}.`] : [])].join("\n") : `No running ${noun}${label} has a planned finish by ${dayText(to)}.` };
  }
  // what comes to its end in the next days: only what still runs
  const soon = / (?:in|within|over|during) the (?:next|coming) (?:(\d+) )?(day|week|month)s? /.exec(s) || / (?:next|coming) (?:(\d+) )?(day|week|month)s? /.exec(s);
  if (soon && !(soon[2] === "month" && !soon[1] && !/ the (?:next|coming) /.test(soon[0])) && / (?:due|finish\w*|complet\w*|end|ends|ending|hand(?:ed)? over|deadlines?) /.test(s) && list.some((p) => p.end_date)) {
    const many = Number(soon[1]) || 1, unit = soon[2], to = new Date(Date.parse(`${v.today}T00:00:00Z`) + many * { day: 1, week: 7, month: 30 }[unit] * 864e5).toISOString().slice(0, 10), rows = list.filter((p) => p.workflow_stage !== "closed" && p.end_date && p.end_date >= v.today && p.end_date <= to).sort((a, b) => a.end_date.localeCompare(b.end_date)), when = `in the next ${many > 1 || soon[1] ? countOf(many, unit) : unit}`;
    return { ...base, kind: "planned dates", projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), answer: rows.length ? [`**${countOf(rows.length, noun)}**${label} ${rows.length === 1 ? "has" : "have"} a planned finish ${when}:`, "", tableOf([upperFirst(noun), upperFirst(lowWords().site), "Planned finish", "Done"], rows.slice(0, 10).map((p) => [p.name, p.campus || "—", dayText(p.end_date), `${n0(p.pct_complete)}%`])), ...(rows.length > 10 ? ["", `The first 10 of ${rows.length}.`] : [])].join("\n") : `No running ${noun}${label} has a planned finish ${when}.` };
  }
  if (/ (?:spend|spent|use|underspend|overspend) /.test(s) && / (?:will|going to|on track to|forecast|expect(?:ed)?|likely|year end|end of the year|by the end) /.test(s)) {
    const x = sumOf(list, (p) => p.actual_cost), y = sumOf(list, (p) => budgetOf(v, p));
    return { ...base, kind: "amounts", answer: `Your list says what was spent, not what will be.${knows(v, "actual_cost") && y ? ` So far ${money(x)} of the ${money(y)} budget is spent${label} (${share(x, y) || "0%"}).` : ""}`.replace(/^Your list says what was spent, not what will be\.$/, "Your list does not say how much is spent, so a forecast is not possible.") };
  }
  return null;
}
/** "When will the last job finish?" */
export function lastFinish(v, q, noun = "project") {
  if (!/ when /.test(q.full) || !/ (?:last|final) (?:project|job|scheme|contract|one) (?:\w+ ){0,3}(?:finish|finished|complete|completed|end|ends|finishes|done|over|handed over) | (?:everything|all(?: the| our| of)*(?: projects| jobs| schemes| contracts)?|the (?:whole )?(?:programme|program|portfolio)) (?:be |is |are )?(?:finish(?:ed)?|completed?|done|over|end(?:ed)?) /.test(q.full)) return null;
  const { list, label } = poolOf(v, q, noun), open = list.filter((p) => p.workflow_stage !== "closed" && p.end_date).sort((a, b) => String(b.end_date).localeCompare(String(a.end_date))); if (!open.length) return null;
  return { kind: "schedule", answer: `The last planned finish${label} is **${dayText(open[0].end_date)}**: ${open[0].name}${open[0].campus ? ` at ${open[0].campus}` : ""}.`, sources: [projectSource(open[0])], projects: [chip(open[0])], list: [{ project: open[0] }], followups: ["What is due in the next 30 days?", `Tell me about ${open[0].name}`] };
}
/** Which of these further questions does the list answer? */
export const askable = (v, questions, understood) => (!v.own ? questions : (questions || []).filter((t) => !saysNothing(v, understood(t))));

// ── what a list says nothing about ──
/** [the words of the question, how the answer calls it, the tables that would hold it] */
const NOTHING = [
  [/ (?:change (?:requests?|orders?)|variations?|variation orders?|vos?|scope changes?) /, "change orders", ["project_pcrs"]],
  [/ sap | purchasing system /, "SAP", ["sap_projects"]],
  [/ (?:past|earlier|previous|older|old|former) (?:projects?|jobs?|schemes?|contracts?|years?)| (?:earlier|previous|past|last) (?:financial |fiscal )?years? | carr(?:y|ied) forward /, "earlier years", ["past_projects", "carry_forward_projects"]],
  [/ achieve(?:ments?|d)? | accomplish\w* | awards? /, "achievements", ["pmo_achievements"]],
  [/ (?:benefits?|revenue|roi|payback|return on) /, "benefits or revenue", ["benefit_realization"]],
  [/ (?:margins?|profits?|profitab\w*|markup|mark up|overheads?) /, "margins", []],
  [/ backlog /, "a backlog", []],
  [/ (?:retentions?|retainage) /, "retention", []],
  [/ (?:subcontractors?|subbies|sub contractors?) /, "subcontractors", ["project_payments", "inventory_items"]],
  [/ (?:suppliers?|vendors?|manufacturers?) /, "suppliers", ["inventory_items", "project_payments"]],
  [/ (?:purchase (?:orders?|requests?|requisitions?)|orders?(?! of | book )|ordered|po|pos|prs?|inventory|stock|warehouse) /, "purchase orders", ["inventory_items", "pmo_tasks"]],
  [/ (?:deliver(?:y|ies|ed)|deliverables?|arrived?|arrives|arriving|items|equipment|assets|materials?) /, "deliveries", ["project_deliverables", "inventory_items"]],
  [/ (?:largest|biggest|last|latest|recent|first|single|smallest|which|when|who|whom|september|october|august|july|month|week) (?:\w+ ){0,4}(?:payments?|invoices?|bills?|paid) | (?:payments?|invoices?|paid) (?:in|on|to|from|since|during|last|this) /, "single payments", ["project_payments"]],
  [/ (?:risks?|hazards?|threats?) /, "risks", ["project_risks"]],
  [/ (?:photos?|pictures?|images?|site visits?|videos?) /, "photos", ["project_attachments"]],
  [/ (?:documents?|files?|drawings?|charters?|specifications?|quotations?|quotes?|certificates?|warrant(?:y|ies)) /, "documents", ["project_attachments"]],
  [/ (?:proposals?|pdds?|business cases?) /, "proposals", ["epdd_pdds"]],
  [/ (?:tasks?|to dos?|todos?|goals?) /, "tasks", ["pmo_tasks", "project_tasks", "project_todos"]],
  [/ (?:lessons?) /, "lessons learned", ["lessons_learned"]],
  [/ (?:updates?|messages?|comments?|posts?) /, "updates", ["comments", "project_update_status"]],
  [/ (?:permits?|planning permission|licen[cs]es?) /, "permits", []], [/ (?:insurances?|bonds?|guarantees?) /, "insurance or bonds", []], [/ (?:safety|accidents?|incidents?|injur\w+) /, "safety", []],
  [/ (?:tenders?|bids?|bidders?) /, "tenders", []], [/ (?:headcount|crews?|labou?r|man hours|staffing|workers) /, "labour", []], [/ (?:energy|carbon|co2|emissions?) /, "energy or carbon", []], [/ (?:interest|loans?|grants?|donors?|funders?|funding sources?) /, "where the funds come from", []], [/ (?:taxes|tax|vat) /, "tax", ["project_payments"]],
];
const DATES = / (?:late|overdue|delayed|behind(?: schedule)?|on (?:time|schedule|track)|slipp\w+|deadlines?|due|finish(?:es|ing)?|complet(?:es|ion|ing)|handovers?|handed over|end(?:s|ing)? (?:in|this|next)|start(?:s|ing)?|dates?|schedule|spi) /;
/** Names of the list out of the question: "Orders Road depot" asks for no order. */
const nameless = (v, q) => { let s = q.full.replace(/ (?:most |more )?at risk /, "  "); const words = [q.named.project?.name, q.named.site, q.named.person?.name].filter(Boolean).flatMap((n) => n.toLowerCase().split(/[^a-z0-9]+/)).filter((w) => w.length > 2); for (const w of words) s = s.split(` ${w} `).join("  "); return s.replace(/ {2,}/g, " "); };
/** The list's own headings out of it too: "award value" asks for no achievement. */
const headless = (v, s) => headed(v).reduce((t, a) => t.replace(new RegExp(` (?:${a.re})(?= )`, "g"), a.noun ? " budget" : a.id === "spent" ? " spent" : a.id === "paid" ? " paid" : " released"), s);
function saysNothing(v, q) {
  const s = headless(v, nameless(v, q)) + (/ (?:in|from|of) sap /.test(q.full) ? " sap " : ""), empty = (tables) => tables.every((t) => !(v.tables[t] || []).length);
  if (/ (?:how (?:do|can|should|would) (?:i|we|you)|where (?:do|can|is|are) (?:i|we|the)|what (?:does|is) (?:a |an )?\w+(?: \w+)? mean|which pages?|page|button|can (?:i|we|you|it)) /.test(s)) return null;
  const hit = NOTHING.find(([re, , tables]) => re.test(s) && empty(tables)), say = (answer) => ({ answer, kind: "not in the list", projects: [], sources: [], followups: goOn(v, { named: {} }) });
  if (hit) return say(`Your list says nothing about ${hit[1]}.`);
  const all = v.tables.projects.filter(isCapex), none = (f) => all.every((p) => !p[f]);
  if (none("end_date") && DATES.test(s) && !/ (?:budget|over budget|cost|closed|finished|completed|released|billed) /.test(s) && !(!none("start_date") && / start(?:s|ing|ed)? /.test(s))) return say(none("start_date") ? "What is late or due is not known: the list has no planned dates." : "What is late or due is not known: the list has no planned finish dates.");
  if (!priced(v) && (amountsIn(s, v).some((a) => /^(?:contract|approved|budget)$/.test(a.id)) || (/ (?:largest|biggest|smallest|most expensive|cheapest|highest|average|top) /.test(s) && !/ (?:manager|managers|who|site|campus) /.test(s)))) return say(doesNotSay(["budgeted"]));
  if (/ (?:start(?:ed)?|began|begun) (?:too |very )?late(?:r)? | late starts? | actual(?:ly)? start(?:ed)? /.test(s) && !imports(v).some((e) => e.details.has?.includes("actual_start_date"))) return say("Your list has the planned starts, not the days the work really started.");
  if (/ release(?:d|s)? /.test(s) && / (?:when|date|dates|day|month|september|october|august|july|last|recent) /.test(s) && !knows(v, "budget_release_date")) return say("Your list does not say when a budget was released.");
  if (/ (?:over ?budget|overrun\w*|over ?spen[dt]\w*) /.test(s) && !knows(v, "actual_cost") && !v.tables.projects.some((p) => n0(p.actual_cost) > 0)) return say("Your list does not say what the projects have cost, so whether one is over budget is not known.");
  if (/ (?:over ?budget|overrun\w*|over ?spen[dt]\w*|cpi|cost performance|overspend) /.test(s) && !knows(v, "actual_cost") && !knows(v, "amount_released")) return say("Your list does not say what the projects have cost, so whether one is over budget is not known.");
  if (/ (?:progress|percent complete|complete|how far) /.test(s) && !knows(v, "pct_complete") && !all.some((p) => n0(p.pct_complete) > 0 && p.workflow_stage !== "closed")) return say("Your list does not say how far the projects are.");
  if (/ (?:progress|percent complete|how far) /.test(s) && blind(v)) return say("Your list does not say how far the projects are.");
  // any other question about an amount the list never gave (largest, by site, which …)
  const lost = amountsIn(s, v).filter((a) => /^(?:billed|released|paid|spent)$/.test(a.id) && !knows(v, a.field)); if (lost.length && !/ over budget /.test(s)) return say(doesNotSay([...new Set(lost.map((a) => a.label))]));
  return null;
}

/** "Where do we stand overall?" from the list alone. */
function overview(v, q, noun) {
  if (q.any || !/ (?:where do we stand|overview|overall (?:status|picture|position)|how are we doing|how is (?:the|our) (?:portfolio|programme|program)(?: doing)?|big picture|summar(?:y|ise|ize)(?: of)?(?: the| our| my)?(?: portfolio| list| projects)?|state of (?:the|our) (?:portfolio|programme)|portfolio status|status of (?:the|our|all)(?: the)? (?:portfolio|programme|projects|jobs|schemes)|how do we stand|(?:tell|report|present|figures?|numbers?|say|brief(?:ing)?|update|inform) (?:\w+ ){0,5}(?:board|trustees|council|committee|directors?|management|governors)) /.test(q.full) || q.period || / (?:risks?|month|week|by|per|which|late|sap|past) /.test(q.full)) return null;
  const pool = v.capex, hot = attention(v, pool), closed = pool.filter((p) => p.workflow_stage === "closed").length, ok = pool.filter(v.approved), t = v.totals(pool), waits = pool.length - ok.length, whole = sumOf(pool, (p) => budgetOf(v, p));
  const parts = [["actual_cost", "spent"], ["amount_released", "released"], ["payments_made", "paid"]].filter(([f]) => knows(v, f) && sumOf(pool, (p) => p[f]) > 0).filter(([f], i, list) => !(f === "actual_cost" && list.some(([g]) => g === "payments_made") && sumOf(pool, (p) => p.actual_cost) === t.paid)).map(([f, w]) => `${money(sumOf(pool, (p) => p[f]))} is ${wordOf(v, f, w)}`);
  const amount = (list) => { const b = sumOf(list, (p) => budgetOf(v, p)); return b || !sumOf(list, (p) => p.su_requested_amount) ? (b ? money(b) : "—") : `${money(sumOf(list, (p) => p.su_requested_amount))} requested`; };
  const lines = [`${v.isManager ? "You manage" : "Your list holds"} **${countOf(pool.length, noun)}**${whole ? ` with a budget of **${money(whole)}**` : ""}${closed ? `; ${closed === pool.length ? "all" : closed} ${closed === 1 ? "is" : "are"} closed` : ""}${waits ? `${closed ? " and" : ";"} ${waits} ${waits === 1 ? "is" : "are"} not approved yet` : ""}.${parts.length ? ` ${upperFirst(listOf(parts))}.` : ""}${pool.some((p) => p.end_date) ? "" : " The schedule is not known: the list has no planned finish dates."}${blind(v) && pool.some((p) => p.end_date) ? ` Your list does not say how far the ${noun}s are, so only a planned finish that has passed counts as late.` : ""}`, "",
    tableOf(["Stage", `${upperFirst(noun)}s`, "Budget"], Object.keys(STAGE).map((s) => [s, pool.filter((p) => p.workflow_stage === s)]).filter(([, r]) => r.length).map(([s, r]) => [STAGE[s], String(r.length), amount(r)]))];
  if (hot.length) lines.push("", `**${upperFirst(wordFor(hot.length))} ${hot.length === 1 ? `${noun} needs` : `${noun}s need`} attention**${hot.length > 3 ? ", first of all:" : ":"}`, bullets(hot.slice(0, 3).map((x) => `**${x.p.name}:** ${x.reasons[0].text}`)));
  return { answer: lines.join("\n"), kind: "standing", projects: hot.slice(0, 3).map((x) => chip(x.p)), list: pool.map((project) => ({ project })), sources: [page("Project register", "proj")], followups: [...(hot.length ? ["Which projects need attention this week?"] : []), v.isManager ? "What is due in the next 30 days?" : `Show the budget by ${lowWords().site}`, `Tell me about ${(hot[0]?.p || pool[0])?.name}`] };
}

/** The question as it was typed where it is about amounts: "contract" (the spelling check, which knows the sample's words only, makes "contractor" of it),
    and "the largest job", "the biggest site" as the one that it is. */
export function asSaid(v, q, raw = "") {
  if (!/contractor/i.test(raw)) { const plain = (t) => t.replace(/\bcontractors?\b/g, "contract"); q = { ...q, full: plain(q.full), content: q.content.map(plain) }; }
  if (/\bspen[dt]/i.test(raw) && !/ spen[dt] /.test(q.full)) q = { ...q, full: q.full.replace(/ (?:paid|payments?) /g, " spent ") };
  const top = / (?:on|for|of|at|in) (?:the |our |my )?(?:largest|biggest) (project|job|scheme|contract|site|campus|location|area|hospital|jobsite|district)(?: s)? /.exec(q.full); if (!top || q.named.project || q.named.site || !v.capex.length) return q;
  const one = /project|job$|scheme|contract/.test(top[1]), most = (list, of) => [...list].sort((a, b) => of(b) - of(a))[0], cut = { full: q.full.replace(top[0], " "), content: q.content.filter((w) => !["largest", "biggest", top[1]].includes(w)) };
  return { ...q, ...cut, named: { ...q.named, ...(one ? { project: most(v.capex, (p) => budgetOf(v, p)) } : { site: most([...new Set(v.capex.map((p) => p.campus).filter(Boolean))], (s) => sumOf(v.capex.filter((p) => p.campus === s), (p) => budgetOf(v, p))) }) } };
}
/** "And at Northgate?", "by site" after an amount: the same question again, for that. */
export function goOnFrom(v, before, asked) {
  const m = /^[^\p{L}\p{N}]*((?:(?:and|so|what about|how about|or|now|then) )*)((?:at|in|for|by|per|on|of) )?(?:the )?([\p{L}\p{M}\p{N}_'’&.\- ]{2,60}?)[^\p{L}\p{M}\p{N}]*$/iu.exec(asked); if (!m || !(m[1] || m[2])) return asked;
  const low = m[3].toLowerCase(), named = v.projects.find((p) => p.name.toLowerCase() === low)?.name || v.projects.find((p) => (p.campus || "").toLowerCase() === low)?.campus || v.people.find((u) => u.full_name?.toLowerCase() === low)?.full_name, by = /^(?:by|per) $/i.test(m[2] || "") && BY.some(([, re]) => re.test(low.replace(/^(?:project|job|estates?|contract) /, "")));
  if (!named && !by) return asked;
  const names = [...new Set(v.projects.flatMap((p) => [p.name, p.campus]).filter(Boolean))].sort((a, b) => b.length - a.length); let base = before.replace(/[?.!\s]+$/, "").replace(/ (?:by|per) (?:project |job |estates? )?\w+$/i, "");
  for (const n of names) { const i = base.toLowerCase().indexOf(n.toLowerCase()); if (i > 0) { base = `${base.slice(0, i).replace(/ (?:(?:at|in|for|on|of)(?: the)? )?$/i, "")} ${base.slice(i + n.length)}`.trim(); break; } }
  return by ? `${base} by ${low}` : `${base} ${v.people.some((u) => u.full_name === named) ? "for" : "at"} ${named}`;
}
/** The own list's first word on a question, or null: then the rest of the assistant answers. */
/** "Which projects have not been paid?", "which jobs are not billed yet?": the running projects with nothing under that heading. */
function without(v, q, noun) {
  const s = q.full; if (!/ (?:which|what|how many|list|show) (?:\w+ ){0,3}(?:projects?|jobs?|schemes?|contracts?|works?) /.test(s) || / (?:left|still to|more than|fully|amount) /.test(s)) return null;
  const m = / (?:unpaid|unbilled|(?:not|never|nothing|no|without|havent|hasnt|arent|isnt|t) (?:\w+ ){0,3}(paid|payments?|collected|received|billed|bills?|invoiced|invoices?|certified|released|spent|spend|costs?)|(spent|paid|billed|released|received|cost) (?:nothing|zero)) /.exec(s); if (!m) return null;
  const w = m[1] || m[2] || m[0].trim(), [field, usual] = /unpaid|pa(?:id|y)|collect|receiv/.test(w) ? ["payments_made", /collected|received/.test(w) ? w : "paid"] : /spen|cost/.test(w) ? ["actual_cost", "spent"] : ["amount_released", /bill/.test(w) ? "billed" : /invoic/.test(w) ? "invoiced" : /certified/.test(w) ? "certified" : "released"];
  const said = wordOf(v, field, usual), base = { kind: "amounts", projects: [], followups: ["Where do we stand overall?", "What is the largest project?"] };
  if (!knows(v, field) && !(field === "actual_cost" && v.tables.projects.some((p) => n0(p[field]) > 0))) return { ...base, answer: doesNotSay([usual]) };
  const { list, label } = poolOf(v, q, noun), rows = list.filter((p) => v.approved(p) && !(n0(p[field]) > 0));
  return { ...base, projects: rows.slice(0, 4).map(chip), list: rows.map((project) => ({ project })), answer: rows.length ? [`Nothing is ${said} yet on **${countOf(rows.length, noun)}**${label}:`, "", tableOf([upperFirst(noun), upperFirst(lowWords().site), "Budget"], rows.slice(0, 10).map((p) => [p.name, p.campus || "—", budgetOf(v, p) ? money(budgetOf(v, p)) : "—"])), ...(rows.length > 10 ? ["", `The first 10 of ${rows.length}.`] : [])].join("\n") : `On every approved ${noun}${label} something is ${said} already.` };
}

/** "Are these figures real?" about a list the visitor brought. */
export const whoseFigures = (v, text) => { const s = ` ${String(text).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  return v.own && s.length < 80 && !/ (?:company|university|hospital|portal|client|photos?|pictures?) /.test(s) && (/ (?:is|are) (?:this|these|those|the|my|our|it|they)(?: (?:data|figures|numbers|projects|amounts|list))? (?:real|fake|fictional|invented|made up|dummy|sample|test|true|correct|right)(?: (?:data|figures|numbers|projects))? /.test(s) || / where (?:do|does|is|are) (?:the|this|these|my|our)(?: (?:data|figures|numbers|projects))? .*from /.test(s))
    ? { answer: "These are the figures of **your list**, as you brought it in: nothing of the sample data is left in them, and they stay in this browser.", followups: ["Where do we stand overall?", "Which projects need attention this week?"] } : null; };
export function ownFirst(v, q, raw = "") {
  q = asSaid(v, q, raw);
  // "How much is left to bill?" behind an answer about one project is about that project; any other question that leans on the last answer is not for this file
  if (q.back) { if (!q.on.project || !(amountsIn(q.full, v).length || OWED.test(q.full))) return null; q = { ...q, named: { ...q.named, project: q.on.project }, on: { project: q.on.project } }; }
  q = { ...q, full: q.full.replace(/ (?:underspen[dt]|under spen[dt]) /g, " budget left to spend ").replace(/ backlog /g, (m) => (knows(v, "amount_released") ? " contract value left to bill " : m)) };
  const noun = nounOf(raw ? ` ${raw.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} ` : q.full);
  const told = noManagers(v, q) || nowhere(v, q, raw) || work(v, q, noun, poolOf) || overview(v, q, noun) || lastFinish(v, q, noun) || without(v, q, noun) || unpaid(v, q, noun) || waiting(v, q, noun) || small(v, q, noun) || billing(v, q, noun) || notStarted(v, q, noun) || ranked(v, q, noun) || amounts(v, q, noun) || saysNothing(v, q);
  return told && { ...told, on: Object.fromEntries(["project", "site", "person"].filter((k) => q.named[k]).map((k) => [k, q.named[k]])) };
}

// ── the visitor's words, there and back ──
const swap = (text, pairs) => pairs.reduce((s, [re, to]) => s.replace(re, to), text);
/** The question with the list's own headings and short names put into words that everybody here knows: "Budget CHF", "go-live", "Moloney". */
export function readable(v, raw) {
  let text = raw; const held = [], swapIn = (re, to) => { text = text.replace(re, to); };
  const log = imports(v).flatMap((e) => Object.entries(e.details.heads || {})), esc = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), said = { su_requested_amount: "requested", df_recommended_amount: "budget", bac: "approved budget", amount_released: "released", payments_made: "paid", actual_cost: "spent" };
  // a heading with its unit, typed as it stands in the list: "Budget CHF"
  for (const [f, head] of log) if (said[f] && plainHead(head) !== wordsOf(head).join(" ") && !(f === "su_requested_amount" && oneBudget(v))) swapIn(new RegExp(`${esc(head)}(?![a-z])`, "gi"), plainHead(head) && AMOUNTS.some((a) => new RegExp(`^(?:${a.re})$`).test(plainHead(head))) ? plainHead(head) : said[f]);
  // "Go-live" is the planned finish, "Commencement" the planned start
  for (const [f, head] of log) if (/^(?:start|end)_date$/.test(f)) { const core = String(head).replace(/\([^)]*\)|\b(?:date|planned|plan)\b/gi, " ").trim(); if (core.length > 1 && !/start|begin|finish|end|complet|due|deadline|handover/i.test(core)) swapIn(new RegExp(`\\b${esc(core).replace(/[-\s]+/g, "[-\\s]?")}\\b`, "gi"), (m, i, all) => (/^\s*dates?\b/i.test(all.slice(i + m.length)) ? "planned " : "") + (f === "end_date" ? "finish" : "start")); }
  // "Moloney" is enough where only one manager of the list has that name
  const bosses = namesManagers(v) ? v.people.filter((u) => u.role === "project_manager" && v.projects.some((p) => v.managerIds(p.id).includes(u.id))) : [], lastOf = (u) => String(u.full_name || "").trim().split(/\s+/).pop();
  for (const u of bosses) { const l = lastOf(u); if (l.length > 2 && !text.toLowerCase().includes(u.full_name.toLowerCase()) && bosses.filter((x) => lastOf(x).toLowerCase() === l.toLowerCase()).length === 1 && !v.projects.some((p) => `${p.name} ${p.campus || ""}`.toLowerCase().includes(l.toLowerCase()))) { const m = new RegExp(`(?:\\b(?:Eng|Engr|Ing|Dr|Mr|Mrs|Ms|Herr|Frau|[A-Z])\\.? ){0,2}\\b${esc(l)}(?![\\wäöüß])`, "i"); swapIn(m, () => { held.push(u.full_name); return `\u0001${held.length - 1}\u0002`; }); } }
  return text.replace(/\u0001(\d+)\u0002/g, (_, i) => held[i]);
}
/** → { text, back }: the question in the portal's words, and what to put back in the answer. */
export function listWords(v, raw) {
  let text = raw; const back = [], names = [...new Set(v.projects.flatMap((p) => [p.name, p.campus]).filter(Boolean))].filter((n) => raw.toLowerCase().includes(n.toLowerCase())), held = [];
  for (const n of names.sort((a, b) => b.length - a.length)) text = text.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => { held.push(m); return `\u0001${held.length - 1}\u0002`; });
  const put = (re, to, undo) => { if (re.test(text)) { text = text.replace(re, to); if (undo) back.push(...undo); } };
  // the list's own headings: "award value" is its budget, "region" its site
  const site = headsOf(v).site, here = lowWords().site; if (site && site !== here) put(new RegExp(`\\b${site.replace(/y$/, "(?:y|ie)")}(s?)\\b`, "gi"), (m, ...x) => here + (/s$/i.test(m) && !/s$/.test(site) ? "s" : ""), [[new RegExp(`\\b${here}s\\b`, "g"), site.replace(/y$/, "ie") + "s"], [new RegExp(`\\b${here}\\b`, "g"), site], [new RegExp(`\\| ${upperFirst(here)} (?=\\|)`, "g"), `| ${upperFirst(site)} `]]);
  for (const a of headed(v)) if (a.id === "contract") put(new RegExp(`\\b(?:${a.re})\\b`, "gi"), "budget", [[/(?<!approved |released )\bbudget\b/g, a.word()], [/\| Budget \|/g, `| ${upperFirst(a.word())} |`]]);
  if (oneBudget(v)) put(/\bcontract (?:values?|sums?|amounts?|amts?|prices?)\b/gi, "budget", [[/(?<!approved |released )\bbudget\b/g, "contract value"], [/\| Budget \|/g, "| Contract value |"]]);
  put(/\bcontract (?:values?|sums?|amounts?|amts?|prices?)\b/gi, "approved budget", [[/\bapproved budget\b/g, "contract value"], [/\| Approved \|/g, "| Contract value |"]]);
  put(/\bcontracted\b/gi, "approved");
  const bill = /\b(billed|invoiced|certified|drawn)(?: to date| so far)?\b/i.exec(text)?.[1]?.toLowerCase();
  if (bill) put(/\b(?:billed|invoiced|certified|drawn)(?: to date| so far)?\b/gi, "released", [[/\breleased\b/g, bill], [/\bReleased\b/g, upperFirst(bill)]]);
  const got = /\b(received|collected)\b/i.exec(text)?.[1]?.toLowerCase();
  if (got && !/\b(?:update|message|item|answer)/i.test(text)) put(/\b(?:received|collected)\b/gi, "paid", [[/\bpaid\b/g, got], [/\bPaid\b/g, upperFirst(got)]]);
  const boss = /\b((?:(?:estates?|scheme|project|site|job|contract) )?(?:leads?|coordinators?|superintendents?|supers))\b(?! times?)/i.exec(text)?.[1]?.toLowerCase().replace(/s$/, "");
  if (boss) put(new RegExp(`\\b${boss}(s?)\\b`, "gi"), (m, x) => `project manager${x}`, [[/\bproject managers\b/g, `${boss}s`], [/\bproject manager\b/g, boss], [/\bProject manager\b/g, upperFirst(boss)]]);
  put(/\b(?:(?:are|is) )?(?:most )?at risk\b/gi, "need attention");
  put(/\b(?:capital )?allocations?\b/gi, "budget"); put(/\bexpenditures?\b/gi, "spend");
  const noun = /\b(job|scheme|contract)s?\b/i.exec(text)?.[1]?.toLowerCase();
  if (noun) { const re = new RegExp(`\\b${noun}(s?)\\b(?! ?(?:manager|title|description))`, "gi"); put(re, (m, x) => `project${x}`, [[/\bprojects\b(?! manager)/g, noun + "s"], [/\bproject\b(?! manager)/g, noun], [/\| Projects \|/g, `| ${upperFirst(noun)}s |`], [/\| Project \|/g, `| ${upperFirst(noun)} |`]]); }
  return { text: text.replace(/\u0001(\d+)\u0002/g, (_, i) => held[i]), back };
}
const DROP = { Released: "amount_released", "Not released": "amount_released", "Not yet paid": "payments_made", Paid: "payments_made", Requested: "su_requested_amount", Spent: "actual_cost" };
/** Columns of a table that the list never gave are left out. */
function tables(v, text) {
  if (!text.includes("\n| ---")) return text;
  const lines = text.split("\n"), cells = (l) => l.replace(/^\| ?| ?\|$/g, "").split(" | ");
  for (let i = 0; i + 1 < lines.length; i++) if (lines[i].startsWith("| ") && lines[i + 1].startsWith("| ---")) {
    const head = cells(lines[i]), out = new Set(head.map((h, k) => ((DROP[h] && !knows(v, DROP[h])) || (!priced(v) && /^(?:Budget|Recommended|Approved|Contract value|Approved budget|CPI)$/.test(h)) ? k : -1)).filter((k) => k > 0));
    if (!out.size) continue;
    for (let j = i; j < lines.length && lines[j].startsWith("|"); j++) lines[j] = `| ${cells(lines[j]).filter((_, k) => !out.has(k)).join(" | ")} |`;
  }
  return lines.join("\n");
}
const SUM = "(?:\\*\\*)?(?:[A-Z]{3}|[$€£])[\\s\\u00a0]?[\\d.,]+[KMB]?(?:\\*\\*)?";
const NIL = "(?:[A-Z]{3}|[$€£])[\\s\\u00a0]?0(?![\\d.,]\\d|\\d)";
/** A finished text about the visitor's list. said: the question, so that "recommended" stays when the visitor said it. */
export function inListWords(v, text, back = [], said = "", all = undefined) {
  if (typeof text !== "string" || !text) return text;
  let t = tables(v, text);
  if (!/recommend/i.test(said)) {
    const same = knows(v, "bac") && !knows(v, "df_recommended_amount");
    t = swap(t, [[new RegExp(`, ${SUM} recommended by finance(?=, ${SUM} approved)`, "g"), same ? "" : (m) => m.replace("recommended by finance", "budget")], [/ recommended by finance(?:, not approved yet)/g, " budget, not approved yet"], [/ recommended by finance/g, " budget"], [/\bby finance recommendation\b/g, "by budget"], [/\| Recommended \|/g, "| Budget |"], [/\brecommended budget\b/g, "budget"], [new RegExp(`(together ${SUM}) recommended`, "g"), "$1"], [new RegExp(`(${SUM}) recommended\\b`, "g"), "$1 budget"], [/finance recommends /g, "the budget is "], [/Nothing is budget on (.+?) yet, so none comes first\./g, "Your list gives no budget for $1, so none comes first."]]);
  }
  if (!knows(v, "amount_released")) t = swap(t, [[new RegExp(`(?:,| and|;) (?:nothing (?:has been )?released(?: yet)?|${SUM} (?:has been )?released(?: so far)?(?: \\(\\d+%\\))?|${SUM} of ${SUM} approved is released)`, "g"), ""], [new RegExp(`,? with ${SUM} released(?: so far)?`, "g"), ""], [new RegExp(` and ${SUM} has been released(?=[.,;])`, "g"), ""]]).split("\n").filter((l) => !/\*\*Release:\*\*/.test(l)).join("\n");
  if (!imports(v).some((e) => e.details.has?.includes("actual_start_date"))) t = swap(t, [[/\bStarted on \d{1,2} \w+ \d{4}/g, "Work has started"], [/\bstarted on \d{1,2} \w+ \d{4}/g, "has started"]]);
  t = swap(t, [[new RegExp(`(${SUM}) budget, \\1 approved\\b`, "g"), "$1 budget"]]);
  if (!knows(v, "payments_made")) t = swap(t, [[/ No payments are recorded\./g, ""]]);
  if (!knows(v, "su_requested_amount")) t = swap(t, [[new RegExp(` \\((?:requested|finance recommended) ${SUM}(?:, (?:finance recommended|the budget is) ${SUM})?\\)`, "g"), ""]]);
  // a list gives no reasons for a delay: said once in the figures, not under every project
  t = t.replace(/\n- \*\*[^\n]*\*\* the portal holds no reason yet\.[^\n]*/g, "").replace(/\n+\*\*What holds (?:them|it) up\*\*\s*(?=\n\n|$)/g, "");
  t = t.replace(/There is no (\w+)((?: [^.\n]*)?) at Closed\./g, "No $1$2 is closed yet.");
  t = t.replace(new RegExp(`(\\b[Bb]udget) of ${NIL}(?= )`, "g"), "$1");
  // a project the list gives no amount for: no amount, instead of a nought
  t = swap(t, [[new RegExp(`(?:: |, | with |\\. )?(?:a budget of )?(?:\\*\\*)?${NIL}(?:\\*\\*)? (?:budget, not approved yet)`, "g"), (m) => (/^[.]/.test(m) ? ". Not approved yet" : /^[:,]/.test(m) ? `${m[0]} not approved yet` : "Not approved yet")], [new RegExp(`(?:: |, | with )(?:a budget of )?${NIL} (?:budget|approved)(?=[,.;:\\n]|$)`, "g"), ""], [new RegExp(`${NIL} (?:budget|approved), `, "g"), ""], [new RegExp(`^(\\|.*)\\| ${NIL} (?=\\|)`, "gm"), (m, x) => (/\| Paid \||\| Released \|/.test(t) ? m : `${x}| — `)]]);
  // the list's own heading for what the portal calls released: "Billed to Date", "Certified"
  const own = wordOf(v, "amount_released", ""), got = wordOf(v, "payments_made", ""), said2 = back.map(([re]) => String(re)).join(" ");
  if (own && !/eleased/.test(said2)) t = swap(t, [[/\breleased\b/g, own], [/\bReleased\b/g, upperFirst(own)]]);
  if (got && !/\baid\b/.test(said2.replace(/\\b/g, " "))) t = swap(t, [[/\bpaid\b/g, got], [/\bPaid\b/g, upperFirst(got)]]);
  t = t.replace(/No (project)((?: [^.\n|]*?)?) has no (project manager|site manager|[a-z ]*manager|[a-z ]*lead)\./g, "Every $1$2 has a $3.").replace(/\bbudget budget\b/g, "budget");
  return swap(unsaid(v, t, all), back);
}
