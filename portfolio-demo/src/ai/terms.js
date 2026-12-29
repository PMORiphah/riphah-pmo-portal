// "What is the difference between released and paid?": two or more words for the budget (or the two indexes, or capital and
// investment projects) beside each other, each with what it means and what it is today. The figures are the dashboard's.
import { bullets, countOf, listOf, lowWords, money, share, sumOf, upperFirst } from "./say.js";
import { chip, page, projectSource } from "./facts.js";
import { poolOf } from "./topics.js";

const n0 = (x) => Number(x) || 0;
/** In the order the budget goes through them. The longest wording of a word comes first. */
const WORDS = [
  ["requested", "requests?|requested|asked for"], ["recommended", "recommend(?:ed|ation|ations)|df recommended"], ["approved", "approved|approval|approvals|bac"],
  ["released", "releases?|released|disbursed"], ["spent", "actual costs?|spent|spending|expenditure|cost so far"], ["paid", "paid|payments?(?: made)?|paid out"],
  ["cpi", "cpi|cost performance(?: index)?"], ["spi", "spi|schedule performance(?: index)?"],
  ["capital", "capital (?:projects?|expenditure)|capital|capex"], ["investment", "investments?(?: projects?)?"],
];
const APART = / (?:difference|gap between|(?:lower|less|smaller|higher|bigger|larger|more) than|differences|differ|differs|different|distinction|distinguish|versus|vs|compare|compared|comparison|confuse|confused|confusing|not the same|same (?:as|thing)|mix(?:ed)? up|tell apart|apart from) /;
const LIST = / (?:which|who|per|each|every|month|months|largest|biggest|smallest|highest|lowest|most|least|top|list|sap|order|orders|supplier|suppliers|past|proposal|proposals|manager|managers|role|roles|task|tasks|percent|percentage|card) /;

export function readTerms(full) {
  let s = full; const found = [];
  for (const [id, re] of [...WORDS].sort((a, b) => Number(/^(?:capital|investment|cpi|spi)$/.test(b[0])) - Number(/^(?:capital|investment|cpi|spi)$/.test(a[0])))) { const r = new RegExp(` (?:${re})(?= )`, "g"); if (r.test(s)) { found.push(id); s = s.replace(r, " "); } }
  return WORDS.map(([id]) => id).filter((id) => found.includes(id));
}

/** The meaning of each word with its figure, then what lies between them. null = the question is about something else. */
export function twoTerms(v, q) {
  const s = q.full, than = / than /.test(s) && !/ difference| gap /.test(s); if ((q.why && (!than || q.on.project)) || (than && !q.why) || LIST.test(s) || q.on.past || q.on.sap || q.on.supplier || (q.on.proposal && !q.on.project) || q.names.sites.length > 1 || q.names.projects.length > 1) return null;
  const ids = readTerms(s), pair = ids.length === 2 && / (?:the same|or) /.test(s) && / (?:mean|means|meaning|is|are) /.test(s) && !/ (?:how much|how many|show|any|has|have) /.test(s);
  if (ids.length < 2 || !(APART.test(s) || pair) || (/ (?:has|have|with) (?:a |an |the )?differen/.test(s))) return null;
  const kinds = ids.includes("capital") || ids.includes("investment");
  if (kinds) return ids.length === 2 && ids[0] === "capital" ? twoKinds(v) : null;
  if (ids.some((x) => /^[cs]pi$/.test(x)) && ids.length > 2) return null;
  const p = q.named.project, { pool, label } = p ? { pool: [p], label: `on ${p.name}` } : poolOf(v, q.named), w = lowWords(), at = label ? ` ${label}` : "", whose = v.isManager && !label ? "your projects" : "";
  const base = { kind: "terms", projects: p ? [chip(p)] : [], sources: [p ? projectSource(p) : v.isManager ? page("Projects", "proj") : page("Dashboard", "cmd")] };
  if (ids[0] === "cpi" || ids[0] === "spi") return ids.length === 2 && ids[1] === "spi" ? twoIndexes(v, p, base) : null;
  const t = v.totals(pool), ok = pool.filter(v.approved), spent = sumOf(pool, (x) => x.actual_cost), list = label || v.isManager ? [] : v.setting("dashboard_kpis")?.su_requested?.list || [], all = sumOf(list, (r) => r.amount);
  const value = { requested: t.requested, recommended: t.recommended, approved: t.approved, released: t.released, spent, paid: t.paid };
  const means = {
    requested: `what the ${w.sites} ask for, before finance has looked at it: **${money(all || t.requested)}**${all ? ` in all ${list.length} proposals, ${money(t.requested)} of it for the ${countOf(pool.length, "project")} of this year` : ""}`,
    recommended: `what the finance director recommends after the check: **${money(t.recommended)}**`,
    approved: `the budget a project gets when management has agreed: **${money(t.approved)}**${p ? "" : ` on ${countOf(ok.length, "project")}`}`,
    released: `the part of the budget that is handed to the projects so far: **${money(t.released)}**`,
    spent: `the actual cost of the work and the deliveries so far, paid or not: **${money(spent)}**`,
    paid: `what has been transferred to the suppliers out of the release: **${money(t.paid)}**`,
  };
  const left = sumOf(ok, (x) => Math.max(0, n0(x.bac) - n0(x.amount_released))), early = sumOf(pool.filter((x) => !v.approved(x)), (x) => x.amount_released), open = sumOf(pool, (x) => Math.max(0, n0(x.amount_released) - n0(x.payments_made))), wait = pool.length - ok.length;
  const between = {
    "requested recommended": () => (t.requested > t.recommended ? `Finance recommended ${money(t.requested - t.recommended)} less than was requested${all ? " for this year's projects" : ""}.` : "Finance recommended the full request."),
    "recommended approved": () => (p ? (v.approved(p) ? "" : `${p.name} is not approved yet, so only the recommendation counts so far.`) : `${money(Math.max(0, t.recommended - t.approved))} lies between them${wait ? `: ${countOf(wait, "project")} ${wait === 1 ? "is" : "are"} not approved yet` : ""}.`),
    "approved released": () => `${money(left)} of the approved budget is still to be released.${early > 0 ? ` ${money(early)} was released before the approval.` : ""}`,
    "released spent": () => `${share(spent, t.released) || "0%"} of the release is spent.`,
    "released paid": () => `${money(open)} is released, not yet paid.`,
    "spent paid": () => (spent > t.paid ? `${money(spent - t.paid)} of the cost is not paid yet.` : "Everything spent is paid."),
  };
  const gaps = ids.slice(1).map((id, i) => between[`${ids[i]} ${id}`]?.() ?? (value[ids[i]] > 0 ? `${upperFirst(id)} is ${share(value[id], value[ids[i]])} of ${ids[i]}.` : "")).filter(Boolean);
  if (pool.length && !t.recommended && !t.requested) return null;
  const go = { requested: "How much is requested?", recommended: "How much did finance recommend?", approved: "How much is approved but not released?", released: "How much is still to be released?", spent: "Which projects are over budget?", paid: "How much has been released and not yet paid?" };
  return { ...base, answer: [`These are ${ids.length === 2 ? "two" : ids.length === 3 ? "three" : "several"} different figures${at}${whose ? ` for ${whose}` : ""}:`, "", bullets(ids.map((id) => `**${upperFirst(id)}** is ${means[id]}.`)), ...(gaps.length ? ["", gaps.join(" ")] : [])].join("\n"),
    followups: p ? [`Tell me about ${p.name}`] : [...ids.slice().reverse().map((id) => go[id]), "Where do we stand overall?"] };
}

function twoIndexes(v, p, base) {
  const h = p ? v.metrics(p.id) : v.rows("portfolio_dashboard")[0] || {}, cpi = p ? h.cpi : h.portfolio_cpi, spi = p ? h.spi : h.portfolio_spi, ev = p ? h.earned_value : h.total_ev, pv = p ? h.planned_value : h.total_pv, ac = p ? Number(p.actual_cost) : h.total_ac;
  const now = (x, one, worth, other) => (x == null ? "There is no figure for it yet." : `${p ? `On ${p.name} it` : "It"} is **${x}**: ${worth} against ${other}, so ${one}.`);
  return { ...base, sources: p ? base.sources : [v.isManager ? page("Timeline & Schedule", "schedule") : page("Performance", "perf")],
    answer: ["Both compare the work done with something, and 1 is on plan:", "", bullets([
      `**CPI** (cost) asks whether the work costs what it is worth. ${now(cpi, cpi > 1 ? "the work costs less than planned" : cpi < 1 ? "the work costs more than planned" : "the cost is on plan", `work worth ${money(ev)}`, `a cost of ${money(ac)}`)}`,
      `**SPI** (schedule) asks whether the work is as far as it should be today. ${now(spi, spi > 1 ? "the work is ahead of its plan" : spi < 1 ? "the work is behind its plan" : "the work is on plan", `work worth ${money(ev)} done`, `${money(pv)} due`)}`])].join("\n"),
    followups: p ? [`Tell me about ${p.name}`] : ["Why is the SPI where it is?", "Which projects are over budget?"] };
}

function twoKinds(v) {
  const inv = v.projects.filter((p) => p.portfolio === "investment"), cap = v.capex, a = v.totals(cap), b = v.totals(inv), of = (n, t) => `**${countOf(n, "project")}** with ${money(t.recommended)} recommended, ${money(t.approved)} approved and ${money(t.released)} released`;
  return { kind: "terms", projects: inv.slice(0, 3).map(chip), sources: [v.isManager ? page("Projects", "proj") : page("Dashboard", "cmd")],
    answer: ["The portal keeps the two apart and never adds them up:", "", bullets([
      `**Capital projects** buy or build what the ${lowWords().sites} use themselves, such as labs, equipment and systems. ${v.isManager ? "You have" : "This year:"} ${of(cap.length, a)}.`,
      `**Investment projects** put budget into property that should bring an income. ${inv.length ? `${v.isManager ? "You have" : "This year:"} ${of(inv.length, b)}: ${listOf(inv.map((p) => p.name))}.` : "None of them is yours."}`])].join("\n"),
    followups: [inv.length && "Show me the investment projects", v.isManager ? "Which of my projects need attention?" : "Where do we stand overall?"].filter(Boolean) };
}
