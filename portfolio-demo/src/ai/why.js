// "Why?" behind the figures of the whole portfolio: the overview, the two performance indexes, the released budget.
// The portal keeps figures, dates, posts and risks, not reasons. So an answer here names the projects that make the figure,
// adds them up by the portal's own rules (data/views.mjs) and quotes what their records say.
import { STAGE, bullets, countOf, dayText, listOf, money, quoted, sumOf, tableOf, upperFirst, when, wordFor } from "./say.js";
import { poolOf } from "./topics.js";
import { chip, holdUp, monthName, nextQuestions, page, percentDone, projectSource } from "./facts.js";

const n0 = (x) => Number(x) || 0;
const WHY = /^\W*(?:(?:and|but|so|ok|okay|hm+|then|yes) )*(?:why|how come|what (?:is|was|are) (?:the )?(?:reasons?|causes?|problem|matter|wrong|behind|causing)|what(?:'s| s) (?:the )?(?:reason|cause|problem|matter|wrong|behind)|what holds? (?:it|us|them|the portfolio|things) (?:back|up)|what makes? (?:it|that))\b/i;
const HOW = /\b(?:calculat\w*|comput\w*|work(?:ed)? (?:it |that |this |them )?out|measured?|formula|add(?:ed)? up|comes? (?:from|about)|made (?:of|up)|get (?:to )?(?:that|this|it|them))\b/i;
const INDEX = /\b(?:spi|cpi|(?:schedule|cost) performance(?: index)?)\b/i, COST = /\b(?:cpi|cost performance(?: index)?)\b/i, TIME = /\b(?:spi|schedule performance(?: index)?)\b/i;
const PULLS = /\b(?:pull|pulls|drag|drags|bring|brings|keep|keeps|hold|holds|push|pushes|make|makes|lower|lowers)\b.*\b(?:down|low|lower|below|back|under)\b|\bbelow (?:1|one)\b/i;
const dash = (v) => v.rows("portfolio_dashboard")[0] || {};
/** Approved, not closed and started: the projects that both indexes are made of. */
const underWay = (v) => v.capex.filter((p) => v.running(p) && n0(p.pct_complete) > 0);
const costOf = (p) => (n0(p.bac) > 0 ? n0(p.actual_cost) || n0(p.amount_released) : 0);
const slow = (v) => v.capex.filter((p) => v.running(p) && (v.late(p) || v.behind(p)));
const names = (list, n = 4) => listOf([...list.slice(0, n).map((p) => p.name), ...(list.length > n ? [`${list.length - n} more`] : [])]);
const performance = (v) => (v.isManager ? page("Timeline & Schedule", "schedule") : page("Performance", "perf"));

/** The SPI: the work that should be done by today and the work that is, project by project where it is short. */
function timeStory(v) {
  const rows = underWay(v).map((p) => ({ p, pv: n0(v.metrics(p.id).planned_value), ev: n0(v.metrics(p.id).earned_value) })).filter((x) => x.pv > 0), spi = dash(v).portfolio_spi;
  if (!rows.length || spi == null) return { answer: "There is no schedule performance (SPI) yet: no approved project has both a budget, dates and progress.", kind: "performance", projects: [], sources: [performance(v)] };
  const plan = sumOf(rows, (x) => x.pv), done = sumOf(rows, (x) => x.ev), short = rows.filter((x) => v.behind(x.p) || (v.late(x.p) && x.ev < x.pv)).sort((a, b) => b.pv - b.ev - (a.pv - a.ev)), rest = rows.length - short.length;
  const head = `The schedule performance (SPI) is **${spi}**: by today the plan has work worth ${money(plan)} done, and work worth ${money(done)} is.`;
  if (!short.length) return { answer: `${head} No project is behind its plan.`, kind: "performance", projects: [], sources: [performance(v)], followups: ["How is the CPI calculated?", "What is due in the next 30 days?"] };
  return { answer: [`${head} **${upperFirst(countOf(short.length, "project"))}** ${short.length === 1 ? "is" : "are"} behind the plan${rest ? "" : ", and that is all of them"}:`, "",
    tableOf(["Project", "Done", "Due today", "Work behind"], short.slice(0, 8).map(({ p, pv, ev }) => [p.name, `${percentDone(p)}%`, `${Math.min(100, v.timeGone(p))}%`, money(pv - ev)])), "",
    `**What the records say**`, "", bullets(short.slice(0, 2).map(({ p }) => `**${p.name}:** ${holdUp(v, p)}`)),
    ...(rest ? ["", `The other ${rest === 1 ? "project" : `${wordFor(rest)} projects`} under way ${rest === 1 ? "is" : "are"} on plan or ahead of it.`] : [])].join("\n"),
    kind: "performance", projects: short.slice(0, 5).map((x) => chip(x.p)), sources: [performance(v), page("Updates", "upd")], followups: [`Why is ${short[0].p.name} late?`, "How is the CPI calculated?", v.isManager ? "What is still to arrive?" : "Which managers have late projects?"] };
}

/** The CPI: what the finished work is worth and what it has cost. */
function costStory(v) {
  const rows = underWay(v).map((p) => ({ p, ac: costOf(p), ev: n0(v.metrics(p.id).earned_value) })).filter((x) => x.ac > 0), cpi = dash(v).portfolio_cpi;
  if (!rows.length || cpi == null) return { answer: "There is no cost performance (CPI) yet: no approved project has both progress and a cost.", kind: "performance", projects: [], sources: [performance(v)] };
  const over = rows.filter((x) => x.ev < x.ac).sort((a, b) => a.ev - a.ac - (b.ev - b.ac)), spent = sumOf(rows, (x) => x.ac), worth = sumOf(rows, (x) => x.ev);
  return { answer: [`The cost performance (CPI) is **${cpi}**: the work done so far is worth ${money(worth)} by its budget and has cost ${money(spent)}. ${worth >= spent ? "Above 1 the work costs less than planned." : "Below 1 the work costs more than planned."}`,
    ...(over.length ? ["", `On **${over.length === 1 ? "one project" : countOf(over.length, "project")}** the work has cost more than it is worth so far:`, "", tableOf(["Project", "Done", "Work done", "Cost"], over.slice(0, 8).map(({ p, ev, ac }) => [p.name, `${percentDone(p)}%`, money(ev), money(ac)]))] : ["", "On no project has the work cost more than it is worth."])].join("\n"),
    kind: "performance", projects: over.slice(0, 5).map((x) => chip(x.p)), sources: [performance(v)], followups: ["Why is the SPI where it is?", "Which projects are over budget?", ...(over.length ? [`Tell me about ${over[0].p.name}`] : [])] };
}

/** Behind the overview: where the time, the cost and the approvals stand, and which projects that comes from. */
function wholeStory(v, health) {
  const gap = (p) => n0(v.metrics(p.id).planned_value) - n0(v.metrics(p.id).earned_value), run = v.capex.filter((p) => v.running(p)), late = slow(v).sort((a, b) => gap(b) - gap(a)), gone = late.filter((p) => v.late(p)), over = run.filter((p) => v.over(p)), open = v.capex.filter((p) => !v.approved(p)), none = open.filter((p) => p.workflow_stage === "pdd_not_submitted"), h = dash(v), whose = v.isManager ? "your " : "";
  const first = late[0], left = sumOf(v.capex.filter((p) => v.approved(p)), (p) => Math.max(0, n0(p.bac) - n0(p.amount_released)));
  const lines = [
    late.length ? `**Time:** ${late.length} of ${whose}${countOf(run.length, "approved project")} ${late.length === 1 ? "is" : "are"} behind the plan${gone.length ? `, ${gone.length === late.length ? "and past the planned finish" : `${wordFor(gone.length)} of them past the planned finish`}` : ""}: ${names(late)}.` : run.length ? "**Time:** no approved project is behind its plan." : "",
    first && `**${late.length > 1 ? `The largest gap is on ${first.name}` : "How far behind"}:** ${percentDone(first)}% is done and ${Math.min(100, v.timeGone(first))}% is due today; ${holdUp(v, first)}`,
    run.length && (over.length ? `**Cost:** ${names(over)} ${over.length === 1 ? "is" : "are"} over budget${n0(h.portfolio_cpi) >= 1 ? `; taken together the work costs less than planned (CPI ${h.portfolio_cpi})` : h.portfolio_cpi != null ? ` (CPI ${h.portfolio_cpi})` : ""}.` : `**Cost:** no project is over budget${h.portfolio_cpi != null ? ` (CPI ${h.portfolio_cpi})` : ""}.`),
    !health && open.length && `**Approvals:** ${open.length} of ${whose}${countOf(v.capex.length, "project")} ${open.length === 1 ? "is" : "are"} not approved yet, ${money(sumOf(open, (p) => p.df_recommended_amount))} of the recommended budget${none.length ? `; ${none.length === open.length ? "none of them has a proposal" : `${none.length} of them ${none.length === 1 ? "has" : "have"} no proposal yet`}` : ""}.`,
    !health && left > 0 && v.knows("amount_released") && `**Release:** ${money(left)} of the approved budget has not been released yet.`,
  ];
  return { answer: ["**What stands behind these figures**", "", bullets(lines)].join("\n"), kind: "why", projects: late.slice(0, 4).map(chip), sources: [page("Project register", "proj"), performance(v), page("Updates", "upd")],
    followups: [...(first ? [`Why is ${first.name} late?`] : []), h.portfolio_spi != null && "Why is the SPI where it is?", none.length ? "Which projects have no proposal yet?" : "What is due in the next 30 days?"].filter(Boolean) };
}

/** Behind "925K of 2.35M is released": where the rest of the approved budget is. */
function releaseStory(v, site) {
  const rows = v.capex.filter((p) => v.approved(p) && (!site || p.campus === site)).map((p) => ({ p, left: n0(p.bac) - n0(p.amount_released) })).filter((x) => x.left > 0).sort((a, b) => b.left - a.left);
  if (!rows.length) return null;
  return { answer: [`**${money(sumOf(rows, (x) => x.left))}** of the approved budget${site ? ` at ${site}` : ""} has not been released yet. The portal keeps no reason for that, but it shows where it is:`, "",
    tableOf(["Project", "Approved", "Released", "Not released"], rows.slice(0, 6).map(({ p, left }) => [p.name, money(p.bac), money(p.amount_released), money(left)])), ...(rows.length > 6 ? ["", `These are the 6 largest of ${rows.length}.`] : [])].join("\n"),
    kind: "why", projects: rows.slice(0, 5).map((x) => chip(x.p)), sources: [page("Dashboard", "cmd")], followups: ["Which projects are approved but have nothing released?", "Which projects need attention this week?"] };
}

/** ctx = what the turn before was about. → an answer, or null when the question is about something else. */
export function behindFigures(v, raw, ctx, q, goesOn) {
  const why = WHY.test(raw), how = HOW.test(raw), words = String(raw).trim().split(/\s+/).length;
  // "Why is the SPI of X so low?": its two figures, then what holds it up.
  const one = q.on.project; if (one && INDEX.test(raw) && (why || PULLS.test(raw))) { const m = v.metrics(one.id); return m.spi == null && m.cpi == null ? null : { of: one, line: `**${one.name}** has ${listOf([m.cpi != null && `a CPI of **${m.cpi}** (cost)`, m.spi != null && `an SPI of **${m.spi}** (schedule)`])}: ${percentDone(one)}% is done, ${Math.min(100, v.timeGone(one))}% is due today.` }; }
  if (words > 16 || q.names.sites.length || q.names.people.length || Object.values({ ...q.named, sapList: undefined }).some(Boolean)) return null;
  if (INDEX.test(raw) && (why || how || PULLS.test(raw))) return COST.test(raw) && !TIME.test(raw) ? costStory(v) : timeStory(v);
  if (!goesOn || words > 9 || ctx.on?.project || ctx.on?.past || ctx.on?.person) return null;
  if (ctx.kind === "budget released" && why) return releaseStory(v, ctx.on?.site);
  if (ctx.on?.site) return null;
  if (ctx.kind === "health" && how && !why) { const a = timeStory(v), b = costStory(v); return { ...b, answer: `${b.answer.split("\n")[0]}\n\n${a.answer.split("\n")[0].replace(/ \*\*[^*]+\*\* (?:is|are) behind the plan.*$/, "")}`, projects: [], followups: ["Why is the SPI where it is?", "Which projects are over budget?"] }; }
  return /^(?:health|standing|where the portfolio stands)$/.test(ctx.kind || "") && why ? wholeStory(v, ctx.kind === "health") : null;
}

const THOSE = /^\W*(?:(?:and|so|ok|okay) )*(?:(?:which|what)(?: projects?| ones?)?(?: (?:are|is) (?:those|these|they|that|it))?|(?:show|list|name|tell)(?: me)?(?: the)? (?:them|those|these|projects?|names?))(?: (?:projects?|ones?))?(?: (?:start|begin|finish|end|close|fall|are due|come)s?)?(?: (?:then|there|in it|(?:in |for )?that month|in this month))?\W*$/i;
/** "Which projects are those?" behind the month with the most finishes: the question that lists them. */
export function monthProjects(ctx, raw) {
  const G = ctx.groups; if (G?.kind !== "month" || G.focus?.length !== 1 || !THOSE.test(raw) || !/^\d{4}-\d\d/.test(G.focus[0])) return "";
  const month = monthName(`${G.focus[0].slice(0, 7)}-01`);
  return { finish: `Which projects finish in ${month}?`, start: `Which projects start in ${month}?`, released: `What was released in ${month}?`, paid: `Which payments were made in ${month}?` }[G.measure] || "";
}

/** "Which projects were approved last month?", "what did the board decide?": the moves to Approved in the activity log. */
export function approvedIn(v, raw, q) {
  if (!v.isPmo || !q.period?.past && !q.period?.begun || q.on.project || /\b(?:proposals?|pdds?|purchase|prs?|orders?|budget|how much|paid|released?|not|never|before|since when)\b/i.test(raw)) return null;
  if (!/\b(?:approved|decided|did .*\bdecide|decisions? (?:was|were|did))\b/i.test(raw) || /\b(?:should|must|have to|need|will|can)\b/i.test(raw) || !/\b(?:projects?|what|which|who|board|management|directors?)\b/i.test(raw)) return null;
  const moves = v.rows("activity_log").filter((l) => l.details?.new?.workflow_stage === "approved" && v.project(l.entity_id)?.portfolio !== "investment" && v.project(l.entity_id)).map((l) => ({ p: v.project(l.entity_id), day: String(l.created_at).slice(0, 10) })).filter((x) => !q.on.site || x.p.campus === q.on.site).sort((a, b) => b.day.localeCompare(a.day));
  const list = moves.filter((x) => x.day >= q.period.from && x.day <= q.period.to), src = [page("Activity Log", "log")], first = v.rows("activity_log").reduce((d, l) => (l.created_at < d ? l.created_at : d), "9").slice(0, 10);
  if (!moves.length) return null;
  if (q.period.from < first) return q.period.unit === "year" || q.period.to >= first ? null : { answer: `The activity log begins on ${when(first)}. For the time before that the portal holds the stage of a project, not the day it was approved.`, kind: "approvals", projects: [], sources: src, followups: ["Which projects are approved?", "Which projects are at management review?"] };
  if (!list.length) return { answer: `No project was approved ${q.period.label}. The last approval was **${moves[0].p.name}** on ${when(moves[0].day)}.`, kind: "approvals", projects: [chip(moves[0].p)], sources: src, followups: ["Which projects are at management review?", "Where do we stand overall?"] };
  return { answer: [`**${countOf(list.length, "project")}** ${list.length === 1 ? "was" : "were"} approved ${q.period.label}, together ${money(sumOf(list, (x) => x.p.bac))}:`, "", tableOf(["Project", "Approved on", "Approved budget", "Released"], list.map(({ p, day }) => [p.name, dayText(day), money(p.bac), money(p.amount_released)]))].join("\n"), kind: "approvals", projects: list.slice(0, 5).map((x) => chip(x.p)), list: list.map((x) => ({ project: x.p })), sources: src, followups: ["Which projects are at management review?", `Tell me about ${list[0].p.name}`] };
}

/** What waits for senior management: the projects at management review. The proposals before that are the office's work. */
export function forDecision(v, raw) {
  const top = /\b(?:senior management|the board|(?:the )?management|directors?|trustees?)\b/i.test(raw), us = v.isSenior && /\b(?:we|us|our|i|me|my|pending|waiting|needed|open|due)\b/i.test(raw);
  if (!(top || us) || !/\b(?:decid\w*|decisions?|approv(?:e|al|als)|sign(?:ing)? ?off|pending (?:with|for)|waiting for us)\b/i.test(raw)) return "";
  if (/\b(?:last|past|was|were|did|been|already|how|who|when|why|minutes|purchase|prs?|orders?|finance|executive|approved|after|before)\b/i.test(raw)) return "";
  return "Which projects are at management review?";
}

/** Budget released before the approval, asked in any wording (ask.js brings them all to "without approval"). */
export function beforeApproval(v, q) {
  if (!/ without approval /.test(q.full) || !/ (?:releas\w*|budgets?|money|funds?|funded|funding) /.test(q.full)) return null;
  const p0 = q.on.project; if (p0 && (v.approved(p0) || !(n0(p0.amount_released) > 0))) return null;
  if (p0) return { answer: [`**${money(p0.amount_released)}** was released to **${p0.name}** before its approval; it is at ${String(STAGE[p0.workflow_stage] || p0.workflow_stage).toLowerCase()} today.`, ...(p0.notes ? ["", `The note at the project: “${quoted(p0.notes)}”`] : [])].join("\n"), kind: "before approval", on: { project: p0 }, projects: [chip(p0)], sources: [projectSource(p0)], followups: nextQuestions(v, p0) };
  const { pool, label } = poolOf(v, q.on), at = label ? ` ${label}` : "", list = pool.filter((p) => !v.approved(p) && n0(p.amount_released) > 0).sort((a, b) => b.amount_released - a.amount_released), src = [v.isManager ? page("Projects", "proj") : page("Dashboard", "cmd")];
  if (!list.length) return { answer: `${v.isManager && !label ? "None of your projects" : `No project${at}`} had budget released before its approval.`, kind: "before approval", projects: [], sources: src, followups: [v.isManager ? "Which of my projects need attention?" : "How much is still to be released?"] };
  const one = list.length === 1 && list[0], note = one && String(one.notes || "").trim();
  return { answer: [`**${money(sumOf(list, (p) => p.amount_released))}** was released to **${countOf(list.length, "project")}**${at} before the approval:`, "", tableOf(["Project", "Released", "Stage today"], list.map((p) => [p.name, money(p.amount_released), STAGE[p.workflow_stage] || p.workflow_stage])), ...(note ? ["", `The note at the project: “${quoted(note)}”`] : [])].join("\n"),
    kind: "before approval", ...(one ? { on: { project: one } } : {}), projects: list.slice(0, 5).map(chip), list: list.map((p) => ({ project: p })), sources: src, followups: [`Tell me about ${list[0].name}`, ...(v.isManager ? [] : ["How much is still to be released?"])] };
}
