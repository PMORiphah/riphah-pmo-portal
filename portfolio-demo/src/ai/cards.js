// The dashboard's own figures, asked by the name on their card, and the questions a director asks next: which projects are late and
// why, who was paid what, a site's share, one person's risks. They come first in ask.js, so a card and its answer never differ.
import { STAGE, bullets, capital, countOf, dayText, lowWords, money, quoted, share, sumOf, tableOf, upperFirst } from "./say.js";
import { behindLine, behindTable, chip, holdUp, nextQuestions, page, percentDone, projectSource, sentences } from "./facts.js";
import { personStory, poolOf } from "./topics.js";

const n0 = (x) => Number(x) || 0;
/** Released and not yet paid, project by project, as the dashboard adds it up. */
const openOf = (p) => Math.max(0, n0(p.amount_released) - n0(p.payments_made));
const net = (m) => n0(m.net ?? m.gross);
const whole = (q) => !q.on.project && !q.on.past && !q.on.sap && !q.on.sapList && !q.on.proposal && !q.on.supplier && !q.on.po;
const OTHER = / (sap|orders?|ordered|suppliers?|vendors?|past|earlier|months?|monthly|weeks?|proposals?|tasks?|items?|deliverables?|invoices?|updates?|purchase|prs?|risks?|photos?|documents?|benefits?|revenue|how do i|how can i) /;
/** Asked for a list, a ranking or a grouping, not for the one figure. */
const GROUPED = / (by|per|each|every|which|who|whom|whose|largest|biggest|smallest|highest|lowest|top|most|least|list|compare|when|why|percent|percentage|share|only|more|less|over|under|between|above|below) /;
/** One figure of the whole portfolio, of a site or of a manager. */
const figure = (q) => whole(q) && !q.has(OTHER) && !GROUPED.test(q.full) && !(q.period && (q.period.unit !== "year" || q.period.to < "2026-07-01"));
const dash = (v, id = "cmd") => [v.isManager ? page("Projects", "proj") : page("Dashboard", id)];
const where = (label) => (label ? ` ${label}` : "");
const site = (v) => (v.isManager ? ["Which of my projects need attention?", "What is still to arrive?"] : [`Released budget by ${lowWords().site}`, "Which projects need attention this week?"]);
const card = (id, test, tell) => ({ id, test, tell: (v, q) => { const { pool, label } = poolOf(v, q.on); if (!pool.length) return null; const r = tell(v, q, pool, label); return r && { kind: id, projects: [], sources: dash(v), ...r }; } });

const UNPAID = / released?(?: budget| money| funds?| amount)?(?: and| but| yet| is| was| has| have| been| still)* (?:not|un)(?: yet)?(?: been)? ?(?:paid|spent)| unpaid releases?| released (?:less|minus) paid| (?:not|un)(?: yet)?(?: been)? ?(?:paid|spent)(?: out)? (?:\w+ ){0,4}released /;
const unpaid = card("released not paid", (q) => whole(q) && !q.has(OTHER) && UNPAID.test(q.full) && !/ (nothing|no) (?:\w+ )?(?:paid|payments?) /.test(q.full), (v, q, pool, label) => {
  const list = pool.filter((p) => openOf(p) > 0).sort((a, b) => openOf(b) - openOf(a)), all = sumOf(list, openOf), rel = sumOf(pool, (p) => p.amount_released), paid = sumOf(pool, (p) => p.payments_made), none = list.filter((p) => !n0(p.payments_made));
  if (!list.length) return { answer: `Everything released${where(label)} has been paid: ${money(rel)}.`, followups: site(v) };
  return { headline: money(all), answer: [`**${money(all)}** is released, not yet paid${where(label)}: ${money(rel)} released, ${money(paid)} paid.${none.length ? ` ${none.length === 1 ? `On ${none[0].name} nothing has been paid yet.` : `On ${countOf(none.length, "project")} nothing has been paid yet.`}` : ""}`, "",
    tableOf(["Project", "Released", "Paid", "Not yet paid"], list.slice(0, 6).map((p) => [p.name, money(p.amount_released), money(p.payments_made), money(openOf(p))])), ...(list.length > 6 ? ["", `The 6 largest of ${list.length}.`] : [])].join("\n"),
    projects: list.slice(0, 4).map(chip), followups: ["How much was paid per project?", ...site(v)].slice(0, 3) };
});

const REMAINING = / remaining (?:capex|capital|budget|recommended)| capex (?:remaining|left|remains)| (?:left|remains?|remaining|still|yet|waiting) (?:\w+ ){0,3}(?:to (?:be )?)?approv(?:e|ed|al) | (?:awaiting|before) approval | (?:not|un)(?: yet)?(?: been)? ?approved /;
const remaining = card("remaining capex", (q) => figure(q) && REMAINING.test(q.full) && !q.has(/ (released?|paid|closed|reviews?|stage|manager|start|started) /) && (q.has(/ (capex|budget|amount|money|recommended|capital|remaining|left|remains?) /) || / how much /.test(q.full)) && !(/ projects? /.test(q.full) && !/ how much |capex|remaining /.test(q.full)), (v, q, pool, label) => {
  const rec = sumOf(pool, (p) => p.df_recommended_amount), ok = pool.filter(v.approved), app = sumOf(ok, (p) => p.bac), left = rec - app, wait = pool.filter((p) => !v.approved(p)), due = sumOf(wait, (p) => p.df_recommended_amount), cuts = ok.filter((p) => n0(p.bac) < n0(p.df_recommended_amount)), rel = sumOf(ok, (p) => p.amount_released);
  return { headline: money(left), answer: [`Remaining CAPEX${where(label)} is **${money(left)}**: ${money(rec)} recommended by finance less ${money(app)} approved. ${Math.abs(left - due) > 1 ? `${money(due)} of it waits on ${countOf(wait.length, "project")} not approved yet${left > due && cuts.length ? `; the other ${money(left - due)} was not granted when ${countOf(cuts.length, "project")} ${cuts.length === 1 ? "was" : "were"} approved` : ""}` : `It waits on ${countOf(wait.length, "project")}`}.`, "",
    tableOf(["Stage", "Projects", "Recommended"], ["pdd_not_submitted", "identified", "df_review", "ed_review", "mt_review"].map((s) => [s, wait.filter((p) => p.workflow_stage === s)]).filter(([, r]) => r.length).map(([s, r]) => [STAGE[s], String(r.length), money(sumOf(r, (p) => p.df_recommended_amount))])), ...(app > rel ? ["", `Of the approved budget, ${money(app - rel)} is still to be released.`] : [])].join("\n"),
    followups: ["Which projects are in management review?", "How much is released, not yet paid?", ...site(v)].slice(v.isManager ? 1 : 0, v.isManager ? 3 : 3) };
});

const requested = card("requested", (q) => figure(q) && q.has(/ (requested|request|requests|asked for) /) && !q.has(/ (change|changes|answered|open|pending|not|unanswered|reduced|cut|status) /) && (/ how much | total | amount | sum | what (?:is|was) | budget /.test(q.full) || / (requested|request) (?:capex |budget |amount )?$/.test(q.full)), (v, q, pool, label) => {
  const own = sumOf(pool, (p) => p.su_requested_amount), rec = sumOf(pool, (p) => p.df_recommended_amount), list = label || v.isManager ? [] : (v.setting("dashboard_kpis")?.su_requested?.list || []), all = sumOf(list, (r) => r.amount);
  const cut = own > rec ? `, ${money(own - rec)} less` : "", part = `for the ${countOf(pool.length, "project")} ${label || (v.isManager ? "you manage" : "of this year")}`;
  if (!all) return { headline: money(own), answer: `**${money(own)}** was requested ${part}; finance recommended ${money(rec)}${cut}.`, followups: site(v) };
  return { headline: money(all), answer: [`**${money(all)}** was requested in all ${countOf(list.length, "proposal")} of the departments: that is the card Requested on the dashboard.`, "", `**${money(own)}** of requests stand behind the ${countOf(pool.length, "project")} of this year; finance recommended ${money(rec)} for them${cut}.`].join("\n"), followups: ["Remaining CAPEX", "Which projects have the highest request?", ...site(v)].slice(0, 3) };
});

/** The budget that finance took off: of all proposals, and of this year's projects. */
const cut = card("budget reduction", (q) => figure(q) && (/ (?:budget |total )?(?:reduction|reductions|savings? by finance) | not recommended | how much (?:\w+ ){0,4}(?:cut|reduced|taken off|turned down) /.test(q.full)), (v, q, pool, label) => {
  const own = sumOf(pool, (p) => p.su_requested_amount), rec = sumOf(pool, (p) => p.df_recommended_amount), list = label || v.isManager ? [] : (v.setting("dashboard_kpis")?.su_requested?.list || []), all = sumOf(list, (r) => r.amount);
  if (own <= rec && all <= rec) return null;
  return { headline: money((all || own) - rec), answer: [...(all > rec ? [`**${money(all - rec)}** of the ${money(all)} requested in ${countOf(list.length, "proposal")} was not recommended by finance.`, ""] : []), `For the ${countOf(pool.length, "project")} ${label || (v.isManager ? "you manage" : "of this year")} it is ${all > rec ? "" : "**"}${money(own - rec)}${all > rec ? "" : "**"}: ${money(own)} requested, ${money(rec)} recommended.`].join("\n"), followups: ["How much is requested?", "Remaining CAPEX", ...site(v)].slice(v.isManager ? 2 : 0, 3 + (v.isManager ? 1 : 0)) };
});

const recommended = card("recommended", (q) => figure(q) && !q.has(/ (requested|approved|released|paid|not|less|cut|review) /) && (/ how much (?:\w+ ){0,3}recommend/.test(q.full) || /^ (?:what (?:is|was) )?(?:the |our )?(?:total |finance |df )*(?:recommended|capex)(?: capex| budget| amount| total| portfolio| by finance)* $/.test(q.full)), (v, q, pool, label) => {
  const rec = sumOf(pool, (p) => p.df_recommended_amount), ok = pool.filter(v.approved), list = label || v.isManager ? [] : (v.setting("dashboard_kpis")?.su_requested?.list || []), all = sumOf(list, (r) => r.amount);
  return { headline: money(rec), answer: `**${money(rec)}** is recommended by finance for ${countOf(pool.length, "project")}${where(label)}${all > rec ? `, ${share(rec, all)} of the ${money(all)} requested` : ""}. ${money(sumOf(ok, (p) => p.bac))} of it is approved, on ${countOf(ok.length, "project")}.`, followups: ["Remaining CAPEX", "How much is requested?", ...site(v)].slice(v.isManager ? 2 : 0, 4).slice(0, 3) };
});

const toSpend = card("left to spend", (q) => figure(q) && !q.has(/ (released|nothing|projects with) /) && (/ (?:unspent|left to (?:spend|pay)|(?:still|yet) to (?:spend|pay|be paid|be spent)|(?:money|budget) (?:is |do we have )?left|(?:left|remains?) of the (?:approved )?budget) /.test(q.full) || (/ how much /.test(q.full) && / (?:not|un)(?: yet)?(?: been)? ?(?:spent|paid)(?: out)? /.test(q.full))), (v, q, pool, label) => {
  const ok = pool.filter(v.approved), app = sumOf(ok, (p) => p.bac), paid = sumOf(ok, (p) => p.payments_made), rel = sumOf(pool, (p) => p.amount_released), paidAll = sumOf(pool, (p) => p.payments_made), open = sumOf(pool, openOf), early = sumOf(pool.filter((p) => !v.approved(p)), openOf);
  return { headline: money(app - paid), answer: [`**${money(app - paid)}** of the approved ${money(app)}${where(label)} is not paid yet.`, "", bullets([`**Paid:** ${money(paidAll)}`, `**Released, not yet paid:** ${money(open)} (${money(rel)} released)${early > 0 ? `; ${money(early)} of it was released before the approval` : ""}`, `**Approved, still to be released:** ${money(app - (rel - sumOf(pool.filter((p) => !v.approved(p)), (p) => p.amount_released)))}`])].join("\n"), followups: ["How much is released, not yet paid?", ...site(v)].slice(0, 3) };
});

const handed = card("handed over", (q) => whole(q) && !q.has(/ (items?|deliverables?|date|late|when|how do i|mean|means|what is a|sap|past) /) && / (?:hand(?:ed|ing)? ?over|handovers?|pcds?(?: received)?|closing papers?) /.test(q.full), (v, q, pool, label) => {
  const list = pool.filter((p) => p.workflow_stage === "closed").sort((a, b) => String(b.actual_end_date || "").localeCompare(String(a.actual_end_date || "")));
  if (!list.length) return { answer: `No project${where(label)} is handed over yet.`, followups: site(v) };
  return { headline: countOf(list.length, "project"), answer: [`**${list.length} of ${countOf(pool.length, "project")}**${where(label)} ${list.length === 1 ? "is" : "are"} finished, handed over and closed.`, "", tableOf(["Project", "Finished on", "Approved", "Paid"], list.map((p) => [p.name, dayText(p.pcd_received_date || p.actual_end_date), money(p.bac), money(p.payments_made)]))].join("\n"), projects: list.slice(0, 5).map(chip), followups: [`Tell me about ${list[0].name}`, ...(v.isManager ? [] : ["Which finished projects bring a benefit?"]), ...site(v)].slice(0, 3) };
});

/** Approved = the stage is Approved or Closed, as on the card. */
const approved = card("approved", (q) => whole(q) && !q.period && /^ (?:(?:which|what|list|show|give|me|all|the|our|total|how much|is|are|was|has been|of|projects?|budget|amount|capex) )*approved(?: (?:projects?|budget|amount|capex|so far|in total|by now|already|total|yet|at [a-z ]+))* $/.test(q.full), (v, q, pool, label) => {
  const ok = pool.filter(v.approved).sort((a, b) => Number(b.bac) - Number(a.bac)), done = ok.filter((p) => p.workflow_stage === "closed").length, all = sumOf(ok, (p) => p.bac);
  if (!ok.length) return { answer: `No project${where(label)} is approved yet.`, followups: site(v) };
  return { headline: money(all), answer: [`**${countOf(ok.length, "project")}** of ${pool.length}${where(label)} ${ok.length === 1 ? "is" : "are"} approved, with **${money(all)}**${done ? `; ${done} of them ${done === 1 ? "is" : "are"} finished and closed` : ""}. ${money(sumOf(ok, (p) => p.amount_released))} is released on them.`, "", tableOf(["Project", "Approved", "Released", "Done"], ok.map((p) => [p.name, money(p.bac), money(p.amount_released), `${percentDone(p)}%`]))].join("\n"), projects: ok.slice(0, 4).map(chip), list: ok.map((project) => ({ project })), followups: ["Which projects are approved but have nothing released?", "Remaining CAPEX", ...site(v)].slice(0, 3) };
});

// ── payments: per project, and to the suppliers ──
const inSpan = (q) => { const s = (q.period?.past || q.period?.begun) && q.period.unit !== "year" ? q.period : null; return [s, (m) => !s || (m.paid_on >= s.from && m.paid_on <= s.to)]; };
const perProject = card("payments", (q) => whole(q) && / (?:paid|payments?|pay|spent) (?:\w+ ){0,3}(?:per|by|each|every) (?:single )?projects? | project ?wise /.test(q.full) && / (?:paid|payments?|pay|spent) /.test(q.full), (v, q, pool, label) => {
  const [span, keep] = inSpan(q), rows = pool.map((p) => { const ms = v.payments(p.id).filter(keep); return { p, n: ms.length, sum: span || ms.length ? sumOf(ms, net) : n0(p.payments_made) }; }).filter((r) => r.sum > 0).sort((a, b) => b.sum - a.sum);
  if (!rows.length) return { answer: `Nothing has been paid${where(label)}${span ? ` ${span.label}` : ""} yet.`, followups: site(v) };
  const all = sumOf(rows, (r) => r.sum), n = sumOf(rows, (r) => r.n);
  return { headline: money(all), answer: [`**${money(all)}** has been paid on ${countOf(rows.length, "project")}${where(label)}${span ? ` ${span.label}` : ""}${n ? `, in ${countOf(n, "payment")}` : ""}, after tax.`, "", tableOf(["Project", "Payments", "Paid"], rows.slice(0, 15).map((r) => [r.p.name, r.n ? String(r.n) : "—", money(r.sum)]))].join("\n"),
    projects: rows.slice(0, 4).map((r) => chip(r.p)), sources: [v.isManager ? page("Projects", "proj") : page("Payments made, on the dashboard", "cmd")], followups: ["Who received the most?", "How much is released, not yet paid?", "What was the largest payment?"] };
});
const toSuppliers = card("payments", (q) => whole(q) && / (?:paid|pay|payments?|spent) (?:\w+ ){0,3}(?:to|by|per|with|each) (?:\w+ ){0,2}(?:suppliers?|vendors?|contractors?|payees?) | (?:suppliers?|vendors?|contractors?) (?:\w+ ){0,3}(?:been )?paid /.test(q.full), (v, q, pool, label) => {
  const [span, keep] = inSpan(q), ms = pool.flatMap((p) => v.payments(p.id)).filter(keep), by = new Map();
  if (!ms.length) return { answer: `Nothing has been paid${where(label)}${span ? ` ${span.label}` : ""} yet.`, followups: site(v) };
  for (const m of ms) { const e = by.get(m.payee) || { n: 0, sum: 0 }; e.n++; e.sum += net(m); by.set(m.payee, e); }
  const list = [...by].sort((a, b) => b[1].sum - a[1].sum), all = sumOf(ms, net);
  return { headline: money(all), answer: [`**${money(all)}** was paid to ${countOf(list.length, "supplier")}${where(label)} ${span ? span.label : "this financial year"}, in ${countOf(ms.length, "payment")}, after tax.`, "", tableOf(["Paid to", "Payments", "Paid"], list.slice(0, 10).map(([who, e]) => [who, String(e.n), money(e.sum)])), ...(list.length > 10 ? ["", `The 10 largest of ${list.length}.`] : [])].join("\n"),
    sources: [v.isManager ? page("Projects", "proj") : page("Payments made, on the dashboard", "cmd")], followups: [`What was paid to ${list[0][0]}?`, "How much was paid per project?", ...(v.isPmo ? ["Which suppliers have the most orders?"] : [])] };
});

// ── a site's or a manager's share ──
const ofWhole = card("share", (q) => whole(q) && (q.on.site || q.on.person) && q.names.sites.length < 2 && / (?:share|percent|percentage|proportion|part|fraction) /.test(q.full) && !q.has(/ (?:spent|paid|released|used|left) /) && !q.has(/ (risks?|late|complete|done|orders?|sap) /), (v, q, pool, label) => {
  const all = v.totals(v.capex), t = v.totals(pool), say = (x, y) => `${money(x)} of ${money(y)}, **${share(x, y) || "0%"}**`, what = q.has(/ paid | payments? /) ? ["paid", "paid"] : q.has(/ released? /) ? ["released", "released"] : q.has(/ approved /) ? ["approved", "approved"] : ["recommended", "recommended by finance"];
  return { headline: share(t[what[0]], all[what[0]]), answer: [`**${share(t[what[0]], all[what[0]]) || "0%"}** of the budget ${what[1]} is ${label}: ${money(t[what[0]])} of ${money(all[what[0]])}, on ${countOf(t.count, "project")} of ${all.count}.`, "", bullets([["recommended", "Recommended"], ["approved", "Approved"], ["released", "Released"], ["paid", "Paid"]].filter(([k]) => k !== what[0]).map(([k, name]) => `${name}: ${say(t[k], all[k])}`))].join("\n"), followups: [`Tell me about ${q.on.site || q.on.person.name}`, `Show the budget by ${lowWords().site}`, ...site(v)].slice(0, 3) };
});

// ── "50% complete or more" ──
const PROGRESS = /\b(\d{1,3})\s?(?:%|per ?cent)(?:\s+(?:complete|completed|done|finished|progress|ready))?\s+(or|and) (more|above|over|higher|better|less|below|under|fewer|lower)\b/i;
const progress = card("progress", (q) => whole(q) && PROGRESS.test(q.text) && !/\b(?:budget|released|paid|spent)\b/i.test(q.text), (v, q, pool, label) => {
  const m = PROGRESS.exec(q.text), at = +m[1], up = /more|above|over|higher|better/i.test(m[3]), list = pool.filter((p) => v.approved(p) && (up ? percentDone(p) >= at : percentDone(p) <= at)).sort((a, b) => (up ? 1 : -1) * (percentDone(b) - percentDone(a)));
  if (!list.length) return { answer: `No approved project${where(label)} is ${at}% complete or ${m[3].toLowerCase()}.`, followups: site(v) };
  return { headline: countOf(list.length, "project"), answer: [`**${countOf(list.length, "project")}**${where(label)} ${list.length === 1 ? "is" : "are"} ${at}% complete or ${m[3].toLowerCase()}. Only approved projects are counted.`, "", tableOf(["Project", "Done", "Finish"], list.map((p) => [p.name, `${percentDone(p)}%`, p.workflow_stage === "closed" ? "Closed" : dayText(p.end_date)]))].join("\n"), projects: list.slice(0, 5).map(chip), sources: [page("Projects", "proj")], followups: ["Which projects are late?", ...site(v)].slice(0, 3) };
});

// ── people: never ranked; their projects are ──
const best = card("people", (q) => whole(q) && !q.on.person && !q.has(/ (by|budget|project managers? with|supplier|vendor|month|year|achievements?|orders?) /) && (/ (?:best|worst|better|strongest|weakest|good|bad|top|laziest|smartest|most (?:reliable|efficient|productive|effective)|least (?:reliable|efficient|productive|effective)|(?:best|worst) performing|top performing) (?:project )?(?:managers?|pms?|person|people|colleagues?|employees?|officers?|members?|team members?|performers?) | who (?:is|are) (?:the )?(?:best|worst|laziest|smartest) | who (?:performs?|works?) (?:the )?(?:best|worst|hardest) /.test(q.full)), (v, q, pool) => {
  const w = lowWords();
  if (v.isManager) return { answer: "I do not rank people. I can tell you how your own projects stand.", sources: [], followups: ["Which of my projects need attention?", "What do I have to do today?"] };
  const by = new Map(); for (const p of pool) for (const who of v.managers(p.id)) { const e = by.get(who) || { all: 0, run: 0, late: 0 }; e.all++; if (v.running(p)) { e.run++; if (v.late(p) || v.behind(p)) e.late++; } by.set(who, e); }
  const list = [...by].filter(([, e]) => e.run).sort((a, b) => b[1].run - a[1].run || a[0].localeCompare(b[0]));
  return { answer: ["I do not rank people: the projects differ too much, and a late delivery is not always the manager's doing. This is how the running projects stand:", "", tableOf([capital(w.manager), "Running", "On time", "Late"], list.map(([who, e]) => [who, String(e.run), String(e.run - e.late), String(e.late)]))].join("\n"), sources: [page("Performance", "perf")], followups: ["Which projects are late?", "Who has the most projects?", "Who is in the team?"] };
});
const personRisks = {
  id: "person risks", test: (q, v) => !v.isManager && !!q.on.person && !q.on.project && q.has(/ risks? /) && q.hasAny(/ (belongs?|own|owns|owned|owner|responsible|in the name of|hold|holds|handle|handles|care of|carry|carries) /),
  tell(v, q) {
    const who = q.on.person.name, list = v.capex.flatMap((p) => v.risks(p.id).map((r) => ({ p, r }))).filter((x) => x.r.owner === who), rank = ["critical", "high", "medium", "low"]; list.sort((a, b) => rank.indexOf(a.r.severity) - rank.indexOf(b.r.severity));
    if (!list.length) return { answer: `No open risk is in the name of **${who}**.`, kind: "risks", projects: [], sources: [page("Risk Register", "risks")], followups: [`Tell me about ${who}`, "What are the high risks?"] };
    return { answer: [`**${countOf(list.length, "open risk")}** ${list.length === 1 ? "is" : "are"} in the name of ${who}.`, "", tableOf(["Risk", "Project", "Severity"], list.map(({ p, r }) => [r.title, p.name, upperFirst(r.severity)]))].join("\n"), kind: "risks", projects: [...new Map(list.map((x) => [x.p.id, x.p])).values()].slice(0, 5).map(chip), sources: [page("Risk Register", "risks")], followups: [`Tell me about ${who}`, "What are the high risks?", "Which projects need attention this week?"] };
  },
};
const personLoad = { id: "person load", test: (q) => !!q.on.person && !q.on.project && / projects? /.test(q.full) && q.hasAny(/ (worth|value|valued) /), tell: (v, q) => personStory(v, q.on.person) };

// ── late, and why ──
const LATE = / (late|delay|delays|delayed|behind|overdue|slow|slower|slipping|slipped|past (?:their|the|its) (?:planned|finish|deadline)|not on (?:time|track|schedule)) /;
const NOT_LATE = / (managers?|pms?|most|largest|biggest|smallest|how many|orders?|suppliers?|vendors?|sap|proposals?|items?|deliverables?|deliver(?:y|ies)|risks?|budget|payments?|paid|released|than|days?|how long|tasks?|updates?|requests?|cpi|spi|documents?|photos?|percent|by|steps?|stage|reviews?|approvals?|earlier|last year) /;
const late = {
  id: "late", test: (q) => !q.on.project && (q.why || !(q.has(/ or /) && !q.has(/ (?:late|behind(?: schedule| plan)?|delayed|overdue|slipping) or (?:late|behind|delayed|overdue|slipping) /)) && !q.hasAny(/ (?:past|closed|completed|finished|done) projects? | projects? (?:which |that )?(?:have |were |was |are )?(?:finished|completed|closed) /)) && whole(q) && !(q.period && !q.why) && (q.why ? LATE.test(q.full) && !q.has(/ (orders?|proposals?|tasks?|suppliers?|vendors?|sap) /) || (!q.content.filter((x) => !/^(why|reason|reasons|cause|causes|holding|holds|blocking)$/.test(x)).length && (q.last === "late" || !q.last)) : LATE.test(q.full) && !/ (overdue|past (?:their|the|its) ) ?/.test(q.full) && / (which|what|show|list|any|are|is|tell|give) | projects? (?:are |is )?(?:late|delayed|behind) |^ (?:late|delayed) projects /.test(q.full) && / projects? |^ (?:what|which|anything|who)(?: is| are) (?:late|delayed|behind) /.test(q.full) && !NOT_LATE.test(q.full)),
  tell(v, q) {
    const { pool, label } = poolOf(v, q.on), over = / (overdue|past (?:their|the|its) )/.test(q.full), list = pool.filter((p) => v.running(p) && (v.late(p) || (!over && v.behind(p)))).sort((a, b) => String(a.end_date).localeCompare(String(b.end_date))), gone = list.filter(v.late), mine = v.isManager && !label ? " of yours" : "";
    const src = [v.isManager ? page("Timeline & Schedule", "schedule") : page("Performance", "perf"), page("Updates", "upd")];
    if (!list.length) return { answer: `No running project${label ? ` ${label}` : mine} is ${over ? "past its planned finish" : "behind its plan"} today.`, kind: "late", projects: [], sources: src.slice(0, 1), followups: ["What is due in the next 30 days?", ...site(v)].slice(0, 3) };
    const one = list.length === 1, shown = list.slice(0, 8), again = q.last === "late" && !LATE.test(q.full);   // "why?" after the list: only the reasons
    return { answer: [...(again ? [] : [`**${countOf(list.length, "project")}**${label ? ` ${label}` : mine} ${one ? "is" : "are"} ${over ? "past the planned finish" : "behind the plan"}.`, "",
      behindTable(v, shown), "", behindLine(v, list), ""]), `**What holds ${one ? "it" : "them"} up**`, "", bullets(shown.map((p) => `**${p.name}:** ${holdUp(v, p)}`)), ...(list.length > shown.length ? ["", `${list.length - shown.length} more are not shown.`] : [])].join("\n"),
      headline: countOf(list.length, "project"), kind: "late", projects: shown.slice(0, 5).map(chip), list: list.map((project) => ({ project })), sources: src, followups: [`Why is ${list[0].name} late?`, ...(v.isManager ? ["What is still to arrive?"] : ["Which managers have late projects?", "What are the high risks?"])] };
  },
};

// ── a date that stands in a text: "when do the examinations start?" ──
const DAY_WORD = /\b\d{1,2}(?:st|nd|rd|th)?(?: (?:january|february|march|april|may|june|july|august|september|october|november|december)\b)/i;
const BEGIN = [[/ (starts?|begins?|starting|beginning) /, /\b(?:start|begin)/i], [/ (ends?|finish|finishes|over) /, /\b(?:end|finish|over)/i], [/ (arrives?|comes?|due|deliver\w*) /, /\b(?:arriv|com|due|deliver)/i], [/ (open|opens) /, /\bopen/i]];
const inTexts = {
  id: "a date in a text", test: (q) => q.when && q.names.how === "part" && !q.on.past,
  tell(v, q) {
    const verb = BEGIN.find(([re]) => re.test(q.full)); if (!verb) return null;
    const p0 = q.on.project, words = q.full.trim().split(" ").filter((w) => w.length > 5 && !verb[1].test(w) && !/^(planned|project|projects|exactly|really|currently)$/.test(w));
    // Only a word that is not in the project's own name: "the examinations", not "the examination hall furniture".
    if (words.length !== 1 || (p0 && String(p0.name).toLowerCase().split(/\W+/).includes(words[0]))) return null;
    const root = words[0].replace(/s$/, ""), fits = (s) => new RegExp(`\\b${root}`, "i").test(s) && verb[1].test(s) && DAY_WORD.test(s);
    for (const p of p0 ? [p0] : v.capex) {
      const texts = [...(v.brief(p.id)?.attention || []).map((a) => a.text), ...v.posts(p.id).map((c) => c.body), ...v.items(p.id).map((d) => d.note)].filter(Boolean).flatMap((t) => sentences(quoted(t))), hit = texts.find(fits);
      if (hit) return { answer: `${hit.replace(/([^.])$/, "$1.")}\n\nThat is written in the records of **${p.name}**${p.end_date && v.running(p) ? `, which is ${percentDone(p)}% complete` : ""}.`, kind: "a date in a text", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) };
    }
    return null;
  },
};

export const CARDS = [late, best, personRisks, personLoad, unpaid, approved, handed, perProject, toSuppliers, ofWhole, progress, remaining, cut, requested, toSpend, recommended, inTexts];
