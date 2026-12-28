// A few more questions about this year's projects that the engine of the first demo did not know: what is missing (no release, no
// manager, no progress), how many days are left, one year of SAP against another.
import { countOf, daysBetween, listOf, lowWords, money, share, sumOf, tableOf, upperFirst, when, STAGE } from "./say.js";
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
export const EXTRA = [years, missing, daysLeft];
