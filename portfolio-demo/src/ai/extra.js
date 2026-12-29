// A few more questions about this year's projects that the engine of the first demo did not know: what is missing (no release, no
// manager, no progress), how many days are left, one year of SAP against another.
import { ASKS_ME, NUMBERS, countOf, dayText, daysBetween, listOf, lowWords, money, monthText, share, sumOf, tableOf, upperFirst, when, wordsOf, STAGE } from "./say.js";
import { chip, page, projectSource, nextQuestions, itemsLine } from "./facts.js";
import { poolOf } from "./topics.js";

const NONE = "(?:no|nothing|none|zero|without|not (?:yet |been |any )*|havent|hasnt|have not|never|isnt|arent|nobody)";
const MISSING = [
  { id: "release", re: new RegExp(` (?:${NONE}(?: any| yet| a| been| budget| money| funds?| amount| single)* releas\\w*|(?:no|nothing|zero|without) (?:\\w+ )?(?:budget |money |funds? |amount )?releas\\w*|(?:no|zero|without) releas\\w*(?: budget| amount| money)?|unreleased|(?:budget|money|funds?|release) (?:is |are |was |has )?(?:still )?(?:pending|not released|missing|not yet released)|released (?:budget |amount )?(?:is |of )?(?:zero|nothing|none|0)) `), keep: (v) => (p) => !(Number(p.amount_released) > 0), say: "nothing released yet" },
  { id: "manager", re: / (?:no|without|missing|lacks?|need|needs|nobody|not assigned|unassigned)(?: a| an| any)? (?:project )?(?:manager|managers|pm|pms|lead|owner|person)| and no (?:project )?manager|(?:manager|pm) (?:is )?missing| unassigned | nobody (?:manages|runs|leads) /, keep: (v) => (p) => !v.managers(p.id).length, say: "no project manager" },
  { id: "progress", re: / (?:no|without|zero|not made any|0) (?:any )?progress|(?:not|never|havent|have not|hasnt) (?:yet )?moved|no work (?:done|yet)|nothing (?:done|has happened|happened) | 0 (?:percent )?(?:complete|done) /, keep: (v) => (p) => !(Number(p.pct_complete) > 0), say: "no progress reported" },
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
    return { answer: [`**${all.length} of ${countOf(v.capex.length, "project")}** are approved, with a budget of ${money(sumOf(all, (p) => p.bac))}. ${closed ? `${closed} of them ${closed === 1 ? "is" : "are"} finished and closed. ` : ""}${money(sumOf(all, (p) => p.amount_released))} has been released to them.`, "", "The largest:", "", tableOf(["Project", "Approved", "Released"], top.map((p) => [p.name, money(p.bac), money(p.amount_released)]))].join("\n"), kind: "approved count", projects: top.map(chip), sources: [page("Projects", "proj")], followups: ["Which approved projects have nothing released yet?", "Which projects are in management review?"] };
  },
};
const waiting = {
  id: "waiting", test: (q) => / update requests? (?:is |are )?not answered/.test(q.full) || !ASKS_ME.test(q.full) && q.hasAny(/ (?:unanswered|open|pending|outstanding) (?:update )?requests? | updates? (?:is |are )?(?:still )?(?:missing|outstanding|not sent) /),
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
// ── what was asked for and is not kept, or has to be put together ──
const startedLate = {
  id: "started late", test: (q) => !q.on.past && q.hasAny(/ (?:started|began|begun|kicked off) (?:too |very )?(?:late|later than|behind|after (?:the |their |its )?(?:planned|plan))| late (?:start|starts|starters?) | (?:start|started) (?:was |were )?(?:late|delayed) /),
  tell(v, q) {
    const { pool, label } = poolOf(v, q.on), began = (q.on.project ? [q.on.project] : pool || v.capex).filter((p) => p.actual_start_date && p.start_date), slow = began.filter((p) => p.actual_start_date > p.start_date).sort((a, b) => daysBetween(b.start_date, b.actual_start_date) - daysBetween(a.start_date, a.actual_start_date)), open = (q.on.project ? [] : pool || v.capex).filter((p) => v.approved(p) && !p.actual_start_date && p.start_date && p.start_date < v.today), w = label ? ` ${label}` : "";
    const rest = open.length ? `\n\n${open.length === 1 ? `**${open[0].name}** is approved, but should have started on ${when(open[0].start_date)} and has not.` : `${open.length} more are approved and past their planned start, but have not started: ${listOf(open.slice(0, 5).map((p) => p.name))}.`}` : "";
    const answer = !began.length ? `No project${w} has started yet.` : !slow.length ? `None of the ${began.length} projects${w} that have started began after its planned start.`.replace("None of the 1 projects", "The one project").replace("that have started began", began.length === 1 ? "that has started did not begin" : "that have started began") + rest : [`**${countOf(slow.length, "project")}** of the ${began.length} that have started${w} began after the planned start:`, "", tableOf(["Project", "Planned start", "Started", "Days late"], slow.slice(0, 10).map((p) => [p.name, when(p.start_date), when(p.actual_start_date), String(daysBetween(p.start_date, p.actual_start_date))]))].join("\n") + rest;
    return { answer, kind: "started late", projects: [...slow, ...open].slice(0, 6).map(chip), list: slow.map((p) => ({ project: p })), sources: [page("Timeline & Schedule", "schedule")], followups: ["Which projects are late?", "Which projects have not started yet?"] };
  },
};
const runningOut = {
  id: "running out", test: (q) => !q.on.past && q.hasAny(/ (?:run|runs|running|ran) (?:out of|short of|low on) (?:the |our |their )?(?:budget|budgets|money|funds?|cash) | (?:budget|money|funds?|cash) (?:is |are )?(?:running|run|runs) (?:out|low|short)/),
  tell(v, q) {
    if (q.on.project) return enough.tell(v, q);
    const { pool, label } = poolOf(v, q.on), all = pool || v.capex, ok = all.filter(v.approved), bac = sumOf(ok, (p) => p.bac), rel = sumOf(all, (p) => p.amount_released), paid = sumOf(all, (p) => p.payments_made), over = all.filter(v.over), mine = v.isManager && !label ? "your projects" : `the projects${label ? ` ${label}` : ""}`;
    const near = all.filter((p) => v.running(p) && Number(p.amount_released) > 0).map((p) => ({ p, part: Number(p.payments_made) / Number(p.amount_released) })).sort((a, b) => b.part - a.part), full = near.filter((x) => x.part >= 0.9);
    if (!bac) return { answer: `Nothing is approved for ${mine} yet, so no budget can run out.`, kind: "running out", projects: [], sources: [page("Dashboard", "cmd")], followups: ["Which projects are under review?"] };
    return { answer: [`Of the **${money(bac)}** approved for ${mine}, **${money(rel)}** is released and **${money(paid)}** of that is paid, so ${money(Math.max(0, rel - paid))} is released and not paid yet, and ${money(Math.max(0, bac - sumOf(ok, (p) => p.amount_released)))} is still to be released. ${over.length ? `${listOf(over.map((p) => `**${p.name}**`))} ${over.length === 1 ? "is" : "are"} over budget.` : "No project is over budget."}`, ...(near.length ? ["", `${full.length ? `${countOf(full.length, "running project")} ${full.length === 1 ? "has" : "have"} used 90% or more of what is released` : "No running project has used 90% of what is released"}. The closest:`, "", tableOf(["Project", "Released", "Paid", "Used"], near.slice(0, 6).map(({ p }) => [p.name, money(p.amount_released), money(p.payments_made), share(p.payments_made, p.amount_released)]))] : [])].join("\n"),
      kind: "running out", projects: near.slice(0, 6).map((x) => chip(x.p)), list: near.map((x) => ({ project: x.p })), sources: [page("Dashboard", "cmd")], followups: ["How much is left to release?", "Which projects are over budget?"] };
  },
};
const extended = {
  id: "extended", test: (q) => !q.on.past && !q.names.projects.some((p) => / extension | extended /.test(` ${wordsOf(p.name).join(" ")} `)) && q.hasAny(/ (?:extension|extensions|extended|time extension|more time|postponed|pushed back|moved (?:out|back)|new finish date|revised (?:finish|end|date|dates)) /) && !q.has(/ (extension lead|floor|building|camera|cameras) /),
  tell(v, q) {
    const { pool, label } = poolOf(v, q.on), all = q.on.project ? [q.on.project] : pool || v.capex, asked = all.filter((p) => p.pcr || v.changes(p.id).length), past = all.filter(v.late), one = q.on.project;
    return { answer: one ? `The portal keeps one planned finish for **${one.name}**: ${one.end_date ? when(one.end_date) : "none yet"}. An earlier date is not kept, so I can't say whether it was moved.${asked.length ? " It has a change request; its tab “PCR” shows what was asked for." : ""}` : [`The portal keeps one planned finish for each project and not the dates before it, so I can't list the ones that were given more time${label ? ` ${label}` : ""}.`, "", `What I can say: ${asked.length ? `${listOf(asked.slice(0, 6).map((p) => `**${p.name}**`))} ${asked.length === 1 ? "has" : "have"} a change request` : "no project has a change request"}, and ${past.length ? `${listOf(past.slice(0, 6).map((p) => `**${p.name}**`))} ${past.length === 1 ? "is" : "are"} past the planned finish` : "none is past its planned finish"}.`].join("\n"),
      kind: "extended", projects: [...new Set([...asked, ...past])].slice(0, 6).map(chip), sources: [page("Projects", "proj")], followups: ["Which projects have change requests?", "Which projects are past their planned finish?"] };
  },
};
const approvers = {
  id: "approvers", test: (q) => !q.any && !q.back && (q.hasAny(/ who (?:approves|signs|decides|gives (?:the )?approval|has to approve|must approve|can approve|needs to approve)(?: off)?(?: on)? (?:the |our |a |new )*(?:projects?|budgets?|money|releases?|them|it|this) | how (?:does|do|is|are) (?:a |the |our )?projects? (?:get |getting )?approved /)),
  tell: () => ({ answer: "A project passes three reviews, one after the other: **finance**, then **executive**, then **management**. After the last one it is approved and its budget can be released. The demo names its project managers, not the people who approve.", kind: "approvers", projects: [], sources: [page("Dashboard", "cmd")], followups: ["How many projects are at each stage?", "Which projects are under review?"] }),
};
const titles = {
  id: "titles", test: (q) => !q.on.person && q.hasAny(/ (?:who (?:is|are|was)|whos|name of|name) (?:the |our |your )?(?:\w+ ){0,2}(?:director|directors|trustee|trustees|chairman|chairperson|chair|chancellor|ceo|cfo|president|sponsor|dean|board)(?= |$)/),
  tell: () => ({ answer: "The demo names its project managers and the team of the PMO, not the people who approve.", kind: "titles", projects: [], sources: [page("Team & About", "team")], followups: ["Who works in the PMO?", "Who are the project managers?", "How do projects get approved?"] }),
};
const ends = {
  id: "first and last", test: (q) => (!q.period || / (?:latest|earliest|last|first) /.test(q.full)) && !q.has(/ (?:next|last|first|coming) (?:day|week|month|quarter|half|year|\d+)/) && !q.on.project && !q.on.past && !q.back && q.hasAny(/ (?:which|what) (?:projects? )?(?:is |are |will be )?(?:the )?(?:(?:finish(?:es|s)?|ends?|completed?|starts?|begins?|due|to (?:finish|start|end))(?: the)? (?:last|first|next|soonest|earliest|latest)|(?:last|first|next) (?:projects? )?(?:to )(?:finish|end|start|begin|be completed)) /),
  tell(v, q) {
    const start = q.has(/ (?:starts?|begins?) /), late = q.has(/ (?:last|latest) /), { pool, label } = poolOf(v, q.on), key = start ? "start_date" : "end_date", list = (pool || v.capex).filter((p) => p[key] && p.workflow_stage !== "closed" && !(start && p.actual_start_date) && (late || p[key] >= v.today)).sort((a, b) => a[key].localeCompare(b[key]) * (late ? -1 : 1)), top = list.filter((p) => p[key] === list[0][key]), what = start ? "start" : "finish", w = label ? ` ${label}` : "";
    if (!list.length) return { answer: `No open project${w} has a planned ${what} ahead.`, kind: "planned dates", projects: [], sources: [page("Timeline & Schedule", "schedule")], followups: ["Which projects are late?"] };
    return { answer: [`${listOf(top.slice(0, 5).map((p) => `**${p.name}**`))}${top.length > 5 ? ` and ${top.length - 5} more` : ""} ${top.length === 1 ? "has" : "share"} the ${late ? "latest" : "next"} planned ${what}${w}: ${dayText(list[0][key])}.`, "", tableOf(["Project", `Planned ${what}`], list.slice(0, 5).map((p) => [p.name, dayText(p[key])]))].join("\n"), kind: "planned dates", on: top.length === 1 ? { project: top[0] } : undefined, projects: top.slice(0, 5).map(chip), list: top.map((p) => ({ project: p })), sources: [page("Timeline & Schedule", "schedule")], followups: ["What is due in the next 30 days?", "Which projects are late?"] };
  },
};
const whereOne = {
  id: "where one", test: (q) => !!q.on.project && q.hasAny(/^ (?:and |so )?where (?:is|are) (?:it|this|that|the project|this project)? ?$|^ (?:and |so )?(?:(?:at|in) )?(?:which|what) (?:site|campus|place) (?:is|does) (?:it|this|that)(?: project)?(?: belong)?(?: at| in| to)? $/),
  tell(v, q) { const p = q.on.project; return { answer: p.campus ? `**${p.name}** is at ${p.campus}.` : `No ${lowWords().site} is recorded for **${p.name}**.`, kind: "where one", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }; },
};
/** Asked before the cards, whose words they share ("late", "budget"). */
export const FIRST = [titles, whereOne, ends, startedLate, runningOut, extended, approvers];
export const EXTRA = [waiting, lastWord, enough, priorities, approvedCount, years, missing, daysLeft, months, loads, worth, approval];
