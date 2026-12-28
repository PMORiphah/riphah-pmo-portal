// A few more questions about this year's projects that the engine of the first demo did not know: what is missing (no release, no
// manager, no progress), how many days are left, one year of SAP against another.
import { NUMBERS, countOf, daysBetween, listOf, lowWords, money, monthText, share, sumOf, tableOf, upperFirst, when, STAGE } from "./say.js";
import { chip, page, projectSource, nextQuestions, itemsLine } from "./facts.js";
import { poolOf } from "./topics.js";

const NONE = "(?:no|nothing|none|zero|without|not (?:yet |been |any )*|havent|hasnt|have not|never|isnt|arent|nobody)";
const MISSING = [
  { id: "release", re: new RegExp(` (?:${NONE}(?: any| yet| a| been| budget| money| funds?| amount| single)* releas\\w*|(?:no|nothing|zero|without) (?:\\w+ )?(?:budget |money |funds? |amount )?releas\\w*|(?:no|zero|without) releas\\w*(?: budget| amount| money)?|unreleased|(?:budget|money|funds?|release) (?:is |are |was |has )?(?:still )?(?:pending|not released|missing|not yet released)|released (?:budget |amount )?(?:is |of )?(?:zero|nothing|none|0)) `), keep: (v) => (p) => !(Number(p.amount_released) > 0), say: "nothing released yet" },
  { id: "manager", re: / (?:no|without|missing|lacks?|need|needs|nobody|not assigned|unassigned)(?: a| an| any)? (?:project )?(?:manager|managers|pm|pms|lead|owner|person)| and no (?:project )?manager|(?:manager|pm) (?:is )?missing| unassigned | nobody (?:manages|runs|leads) /, keep: (v) => (p) => !v.managers(p.id).length, say: "no project manager" },
  { id: "progress", re: / (?:no|without|zero|not made any|0) (?:any )?progress|(?:not|never|havent|have not|hasnt) (?:yet )?(?:started|begun|moved)|no work (?:done|yet)|nothing (?:done|has happened|happened) | 0 (?:percent )?(?:complete|done) /, keep: (v) => (p) => !(Number(p.pct_complete) > 0), say: "no progress reported" },
  { id: "photo", re: / (?:no|without|missing)(?: any)?(?: site)? (?:photos?|pictures?|images?) /, keep: (v) => (p) => !v.photos(p.id).length, say: "no site photo", running: true },
  { id: "document", re: / (?:no|without|missing)(?: any)? (?:documents?|files?) /, keep: (v) => (p) => !v.documents(p.id).length, say: "no document" },
  { id: "payment", re: / (?:no|nothing|without|not yet|not) (?:any )?(?:payments?|paid|been paid) /, keep: (v) => (p) => !(Number(p.payments_made) > 0), say: "nothing paid yet" },
];
const stageWish = (s) => (/ (?:not|un)(?: yet)? ?approved | before (?:the |their )?approval | unapproved /.test(s) ? ["not approved yet", (v) => (p) => !v.approved(p)] : / approved /.test(s) ? ["approved", (v) => (p) => p.workflow_stage === "approved"] : / running | active | ongoing /.test(s) ? ["running", (v) => v.running] : null);
const hasRelease = (s) => / (?:budget |money |funds? |amount )?released /.test(s) && / (?:but|and|with|have|has|got) /.test(s);

const missing = {
  id: "missing",
  test: (q) => !q.on.past && !q.on.sap && !q.on.project && !q.has(/ (sap|past|order|orders|item|items|task|tasks|proposal|proposals|report|charter|charters|risk|risks) /) && MISSING.some((m) => m.re.test(q.full)),
  tell(v, q) {
    const s = q.full, wants = MISSING.filter((m) => m.re.test(s)), stage = stageWish(s), { pool, label } = poolOf(v, q.on), w = lowWords();
    const released = !wants.some((m) => m.id === "release") && hasRelease(s);
    let list = (pool || v.capex).filter((p) => p.workflow_stage !== "closed" || wants.every((m) => m.id === "manager" || m.id === "photo"));
    for (const m of wants) list = list.filter(m.keep(v));
    if (stage) list = list.filter(stage[1](v)); else if (wants.every((m) => m.running)) list = list.filter(v.running);
    if (released) list = list.filter((p) => Number(p.amount_released) > 0);
    const what = listOf([...(released ? ["a released budget"] : []), ...wants.map((m) => (m.id === "manager" ? `no ${w.manager}` : m.say))]).replace(/^a released budget and /, "a released budget but ");
    list.sort((a, b) => b.df_recommended_amount - a.df_recommended_amount);
    const one = list.length === 1, noun = `${stage ? stage[0] === "not approved yet" ? "" : stage[0] + " " : ""}project`, more = stage?.[0] === "not approved yet" ? `${one ? "is" : "are"} not approved yet and ` : "";
    if (!list.length) return { answer: `${v.isManager ? "None of your projects" : `No ${noun}${label ? ` ${label}` : ""}`} has ${what}.`, kind: "missing", sources: [page("Projects", "proj")], projects: [], followups: v.isManager ? ["Which of my projects need attention?"] : ["Which projects need attention this week?", "Where do we stand overall?"] };
    const money0 = stage?.[0] === "approved" || stage?.[0] === "running", amount = (p) => Number(released ? p.amount_released : money0 ? p.bac : p.df_recommended_amount) || 0, head = released ? "Released" : money0 ? "Approved budget" : "Recommended";
    return { answer: [`**${countOf(list.length, noun)}**${label ? ` ${label}` : ""} ${more}${one ? "has" : "have"} ${what}, ${one ? "" : "together "}${money(sumOf(list, amount))} ${released ? "released" : money0 ? "approved" : "recommended"}.`, "", tableOf(["Project", upperFirst(w.site), "Stage", head], list.slice(0, 15).map((p) => [p.name, p.campus || "—", STAGE[p.workflow_stage] || p.workflow_stage, money(amount(p))])), ...(list.length > 15 ? ["", `${list.length - 15} more are smaller.`] : [])].join("\n"),
      kind: "missing", projects: list.slice(0, 5).map(chip), sources: [page("Projects", "proj")], followups: [`Tell me about ${list[0].name}`, v.isManager ? "Which of my projects need attention?" : "Which projects need attention this week?", ...(v.isManager ? [] : ["Which projects are past their planned finish?"])] };
  },
};

const daysLeft = {
  id: "days", test: (q) => !!q.on.project && q.hasAny(/ (days?|weeks?|months?|time|long) (?:\w+ ){0,3}(left|remain|remains|remaining|to go|until|till|before)|how long (?:until|till|to go|does it have|do we have)|(?:left|remaining) (?:days|time|weeks) /),
  tell(v, q) {
    const p = q.on.project; if (!p.end_date) return { answer: `**${p.name}** has no planned finish yet, so no days can be counted.`, kind: "days", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) };
    const n = daysBetween(v.today, p.end_date), done = Math.round(Number(p.pct_complete) || 0), items = itemsLine(v, p);
    const head = p.workflow_stage === "closed" || p.actual_end_date ? `**${p.name}** is finished${p.actual_end_date ? ` since ${when(p.actual_end_date)}` : ""}.` : n >= 0 ? `**${countOf(n, "day")}** are left on ${p.name}: the planned finish is ${when(p.end_date)}, and the project is ${done}% complete with ${v.timeGone(p)}% of its time gone.` : `The planned finish of ${p.name} passed **${countOf(-n, "day")}** ago, on ${when(p.end_date)}. The project is ${done}% complete.`;
    return { answer: [head, items].filter(Boolean).join("\n\n"), kind: "days", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) };
  },
};

const YEAR = /\b(?:fy ?)?(?:20)?(\d\d)\s?[-/–]\s?(?:20)?(\d\d)\b/gi;
const years = {
  id: "years", test: (q, v) => v.sap.length > 0 && [...q.text.matchAll(YEAR)].filter((m) => (+m[1] + 1) % 100 === +m[2]).length >= 2,
  tell(v, q) {
    const want = [...new Set([...q.text.matchAll(YEAR)].map((m) => `${m[1]}-${m[2]}`))];
    const own = want.map((y) => { const ps = v.sap.filter((s) => String(s.launch_year).replace(/^20/, "") === y); return { y, n: ps.length, rel: sumOf(ps, (s) => s.released), spent: sumOf(ps, (s) => s.expenditure) , big: [...ps].sort((a, b) => b.released - a.released)[0] }; }).filter((r) => r.n);
    if (own.length < 2) return null;
    const [a, b] = [...own].sort((x, y) => y.rel - x.rel);
    return { answer: [`**FY 20${a.y}** released more: ${money(a.rel)} against ${money(b.rel)} in FY 20${b.y}.`, "", tableOf(["", ...own.map((r) => `FY 20${r.y}`)], [["Projects", ...own.map((r) => String(r.n))], ["Released", ...own.map((r) => money(r.rel))], ["Spent", ...own.map((r) => `${money(r.spent)} (${share(r.spent, r.rel)})`)], ["Average release", ...own.map((r) => money(r.rel / r.n))], ["Largest project", ...own.map((r) => r.big.description)]])].join("\n"), kind: "sap", projects: [], sources: [page("All Projects", "allprojects")], followups: ["Which year had the largest release?", "How many projects are in SAP?"] };
  },
};
const months = {
  id: "months", test: (q) => q.hasAny(/ (?:which|what) (?:is the )?months? /) && q.has(/ (highest|largest|biggest|most|peak|lowest|smallest|least|busiest|cash|planned|plan|spend|expensive) /) && !q.has(/ (sap|report) /),
  tell(v, q) {
    const ids = new Set(v.capex.map((p) => p.id)), rows = v.rows("project_cashflows").filter((r) => ids.has(r.project_id)), by = {};
    for (const r of rows) { const m = String(r.month).slice(0, 7); by[m] = (by[m] || 0) + (Number(r.amount) || 0); }
    const list = Object.entries(by).sort((a, b) => a[0].localeCompare(b[0])); if (!list.length) return { answer: "The cash-flow plan is not part of your view.", kind: "closed", sources: [], projects: [], followups: ["Which of my projects need attention?"] };
    const small = q.has(/ (lowest|smallest|least) /), top = [...list].sort((a, b) => (small ? a[1] - b[1] : b[1] - a[1]))[0], all = list.reduce((s, x) => s + x[1], 0);
    return { answer: [`**${monthText(top[0])}** is the month with the ${small ? "smallest" : "largest"} plan: ${money(top[1])}, ${share(top[1], all)} of ${money(all)} for the year.`, "", tableOf(["Month", "Planned"], list.map(([m, a]) => [monthText(m), money(a)]))].join("\n"), kind: "months", projects: [], sources: [page("Cashflows", v.isPmo ? "cashflow" : undefined)], followups: [`Which projects are planned for ${monthText(top[0])}?`, "How much has been released?"] };
  },
};
const loads = {
  id: "loads", test: (q, v) => !v.isManager && q.hasAny(/ (?:managers?|pms?|who) .*\b(more|less|fewer|at least|over|under) (?:than )?(\d+|two|three|four|five|six|seven|eight) projects/),
  tell(v, q) {
    const m = /(more|less|fewer|at least|over|under) (?:than )?(\w+) projects/.exec(q.full), n = Number(NUMBERS[m[2]] || m[2]), test = /more|over/.test(m[1]) ? (x) => x > n : m[1] === "at least" ? (x) => x >= n : (x) => x < n, by = {}, w = lowWords();
    for (const p of v.capex) for (const who of v.managers(p.id)) (by[who] ??= []).push(p);
    const list = Object.entries(by).filter(([, ps]) => test(ps.length)).sort((a, b) => b[1].length - a[1].length);
    return { answer: list.length ? [`**${countOf(list.length, w.manager)}** ${list.length === 1 ? "has" : "have"} ${m[1] === "at least" ? "at least" : m[1] + " than"} ${n} projects.`.replace("over than", "more than").replace("under than", "less than"), "", tableOf([upperFirst(w.manager), "Projects", "Recommended"], list.map(([who, ps]) => [who, String(ps.length), money(sumOf(ps, (p) => p.df_recommended_amount))]))].join("\n") : `No ${w.manager} has ${m[0]}.`, kind: "loads", projects: [], sources: [page("Projects", "proj")], followups: ["Who has the most projects?", "Which projects have no project manager?"] };
  },
};
const worth = {
  id: "worth", test: (q) => !!q.on.project && q.has(/ earned value | value earned | ev /),
  tell(v, q) { const p = q.on.project, m = v.metrics(p.id), e = Number(m.earned_value) || 0; return { answer: v.approved(p) ? `The work done on **${p.name}** is worth **${money(e)}**: ${Math.round(p.pct_complete || 0)}% of the approved ${money(p.bac)}. ${Number(p.actual_cost) ? `It cost ${money(p.actual_cost)} so far, so the project is ${e >= p.actual_cost ? "inside its budget" : "over its budget"}.` : "No cost is recorded yet."}` : `**${p.name}** is not approved yet, so it has no earned value.`, kind: "worth", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }; },
};
const approval = {
  id: "approval", test: (q) => !!q.on.project && (/ (?:who|when|what date).* approv/.test(q.full)) && !q.has(/ (change|request|not) /),
  tell(v, q) { const p = q.on.project, log = v.rows("activity_log").find((l) => l.entity_id === p.id && l.details?.new?.workflow_stage === "approved"); return { answer: !v.approved(p) ? `**${p.name}** is not approved yet. It stands at ${(STAGE[p.workflow_stage] || "review").toLowerCase()}.` : `**${p.name}** is approved with a budget of ${money(p.bac)}. ${log ? `The stage was set to approved on ${when(log.created_at)} by ${log.actor_name}.` : `The portal keeps the stage, not the day of the approval${p.budget_release_date ? `; the budget was released on ${when(p.budget_release_date)}` : ""}.`}`, kind: "approval", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }; },
};
const approvedCount = {
  id: "approved count", test: (q) => q.hasAny(/ (?:how many|number of|count of) (?:projects (?:are|have been|were|got) |of (?:them|our projects|the projects) are )?approved(?: projects)?(?: do we have| are there| so far| now)? $/),
  tell(v) {
    const all = v.capex.filter(v.approved), closed = all.filter((p) => p.workflow_stage === "closed").length, top = [...all].sort((a, b) => b.bac - a.bac).slice(0, 5);
    return { answer: [`**${all.length} of ${countOf(v.capex.length, "project")}** are approved, with a budget of ${money(sumOf(all, (p) => p.bac))}. ${closed ? `${upperFirst(countOf(closed, "").trim())} of them ${closed === 1 ? "is" : "are"} finished and closed. ` : ""}${money(sumOf(all, (p) => p.amount_released))} has been released to them.`, "", "The largest:", "", tableOf(["Project", "Approved", "Released"], top.map((p) => [p.name, money(p.bac), money(p.amount_released)]))].join("\n"), kind: "approved count", projects: top.map(chip), sources: [page("Projects", "proj")], followups: ["Which approved projects have nothing released yet?", "Which projects are in management review?"] };
  },
};
const waiting = {
  id: "waiting", test: (q) => / update requests? (?:is |are )?not answered/.test(q.full) || q.hasAny(/ (?:unanswered|open|pending|outstanding) (?:update )?requests? | updates? (?:is |are )?(?:still )?(?:missing|outstanding|not sent) /),
  tell(v) {
    const list = v.capex.map((p) => [p, v.waiting(p.id)]).filter(([, w]) => w), day = (w) => w.requested_at || w.created_at || w;
    if (!list.length) return { answer: "Every update request has been answered.", kind: "waiting", sources: [page("Updates", "upd")], projects: [], followups: ["What changed this week?"] };
    return { answer: [`**${countOf(list.length, "update request")}** ${list.length === 1 ? "is" : "are"} not answered yet.`, "", tableOf(["Project", upperFirst(lowWords().manager), "Asked on"], list.map(([p, w]) => [p.name, listOf(v.managers(p.id)), when(day(w))]))].join("\n"), kind: "waiting", projects: list.slice(0, 4).map(([p]) => chip(p)), sources: [page("Updates", "upd")], followups: v.isPmo ? [`Draft a reminder for ${list[0][0].name}`, "Which projects need attention this week?"] : ["Which projects need attention this week?"] };
  },
};
const lastWord = {
  id: "last update", test: (q) => !!q.on.project && q.hasAny(/ (?:days?|long|weeks?) (?:since|ago|was)\b.*\b(?:update|message|post|heard|news|visit|photo) | when (?:was|did) .*\b(?:last|latest)\b.*(?:update|message|post|heard|write|answer) /),
  tell(v, q) { const p = q.on.project, c = v.posts(p.id).find((x) => x.kind !== "update_request"); if (!c) return { answer: `Nobody has written on **${p.name}** yet.`, kind: "last update", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }; const n = daysBetween(String(c.created_at).slice(0, 10), v.today); return { answer: `The last word on **${p.name}** is from ${when(c.created_at)}, ${n === 0 ? "today" : n === 1 ? "yesterday" : `${countOf(n, "day")} ago`}, by ${c.author_name || "the project manager"}:\n\n${c.body}`, kind: "last update", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }; },
};
const enough = {
  id: "enough", test: (q) => !!q.on.project && q.hasAny(/ (?:enough|sufficient) (?:budget|money|funds?) | (?:budget|money|funds?) (?:is |be )?(?:enough|sufficient) | will the (?:budget|money) last /),
  tell(v, q) { const p = q.on.project, left = Number(p.bac) - Number(p.actual_cost || 0), e = Number(v.metrics(p.id).earned_value) || 0, c = Number(p.actual_cost) || 0; if (!v.approved(p)) return { answer: `**${p.name}** has no approved budget yet; finance recommends ${money(p.df_recommended_amount)}.`, kind: "enough", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) };
    const need = e > 0 && c > 0 ? Number(p.bac) * c / e : 0; return { answer: `Of the approved ${money(p.bac)}, **${money(left)}** is not spent yet. ${need ? `At today's cost for the work done, the whole project would take ${money(need)}, which is ${need <= p.bac ? "inside" : "above"} the budget.` : "No cost is recorded yet, so there is no outlook."} ${money(Math.max(0, p.bac - p.amount_released))} is still to be released.`, kind: "enough", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }; },
};
const priorities = {
  id: "priorities", test: (q) => !q.on.project && q.has(/ (strategic|strategy) /),
  tell(v) { const by = {}; for (const p of v.capex) (by[p.strategic_priority || p.strategic_alignment || "Not set"] ??= []).push(p); const list = Object.entries(by).sort((a, b) => sumOf(b[1], (p) => p.df_recommended_amount) - sumOf(a[1], (p) => p.df_recommended_amount)); if (list.length < 2) return null; return { answer: [`Most of the budget goes to **${list[0][0]}**: ${money(sumOf(list[0][1], (p) => p.df_recommended_amount))} on ${countOf(list[0][1].length, "project")}.`, "", tableOf(["Priority", "Projects", "Recommended"], list.map(([k, ps]) => [k, String(ps.length), money(sumOf(ps, (p) => p.df_recommended_amount))]))].join("\n"), kind: "priorities", projects: [], sources: [page("Projects", "proj")], followups: ["Where do we stand overall?"] }; },
};
export const EXTRA = [waiting, lastWord, enough, priorities, approvedCount, years, missing, daysLeft, months, loads, worth, approval];
