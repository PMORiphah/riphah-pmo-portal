// Families of questions that no single subject answers: the second half of a double question, what is still to be done on a project,
// "who got the most of it?", a verdict on a figure, how many pieces of a thing were bought, and the turns that rank the list before.
// heard()    puts a question that only the turn before explains into full words ("and the month after?")
// families() answers, or returns null; ask(question) = the assistant itself, for one plain question
// finish()   adds what a date alone leaves open: that the day has passed, and which of a list are finished already
import { bullets, clip, countOf, daysBetween, dayText, listOf, lowWords, money, quoted, share, sumOf, tableOf, upperFirst, when, wordFor, wordsOf } from "./say.js";
import { addDays, behindBy, chip, isSlow, lateDays, lowerStart, monthName, monthSpan, nextQuestions, page, percentDone, projectSource } from "./facts.js";
import { findNames } from "./names.js";
import { findPeriod } from "./period.js";
import { expectedOf, hitsOf } from "./coming.js";
import { benefits, inventory } from "./books.js";
import { rowsFor } from "./talk.js";
import { goodsOf } from "./everyday.js";

const n0 = (x) => Number(x) || 0, low = (s) => ` ${wordsOf(s || "").join(" ")} `;
const LEAN = / (?:it|its|this|that|they|them|these|those|there|here) /;
/** The lines of one column of the table in an answer. */
const columnOf = (answer, head) => { const lines = String(answer || "").split("\n").filter((l) => /^\|/.test(l)).map((l) => l.split("|").map((x) => x.replace(/\*\*/g, "").trim())), at = lines[0]?.indexOf(head) ?? -1; return at < 0 ? [] : lines.slice(2).map((l) => l[at]).filter(Boolean); };

// ── a turn in full words ──
const STEP = /^\W*(?:(?:and|what|how|about|so|but|then|in|for) )*(?:the )?(?:(next|following|previous|month|week|quarter|year)(?: (?:one|month|week|quarter|year))?(?: (after|before)(?: (?:that|this))?)?)\W*$/i;
/** last = the answer before. */
export function heard(text, ctx, v) {
  // "And the month after?": the same question, one month on.
  const step = STEP.exec(text), span = step && ctx.asked && findPeriod(ctx.asked);
  if (span?.unit === "month" && (step[2] || /^(?:next|following|previous)$/i.test(step[1])) && !/week|quarter|year/i.test(text)) return ctx.asked.replace(new RegExp(span.words.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), `in ${monthName(monthSpan(span.from, /before|previous/i.test(text) ? -1 : 1).from)}`);
  if (v.isManager) { const due = /^(\W*what(?:'s| is| are)) (?:planned|scheduled) (?=(?:for )?(?:this|next|today|tomorrow|in|on)\b)(?:for )?/i; if (due.test(text)) return text.replace(due, "$1 due "); }
  const s = low(text), any = findNames(text, v), own = any.sites.length || any.people.length || any.projects.length || any.past.length || any.suppliers.length;
  if (own) return text;
  // The proposals before: "how many are waiting for us?", and the past projects before: "which has been open longest?"
  if (ctx.topic === "proposals" && / how many /.test(s) && / (?:waiting|pending|open|left|on us|for us|for me) /.test(s) && !/ (?:orders?|projects?|risks?|tasks?|sent back) /.test(s)) return "How many proposals are waiting for a decision?";
  if (/ (?:open|waiting|there|running) (?:for )?(?:the )?(?:longest|oldest)| (?:longest|oldest)(?: open| one)? | longest open /.test(s) && !/ (?:orders?|tasks?|purchase|prs?|risks?|proposals?|late|overdue) /.test(s) && (/^past/.test(ctx.kind || "") || ctx.topic === "past" || / past projects? /.test(low(ctx.asked)))) return "Which past project is open the longest?";
  return text;
}

// ── two questions in one ──
const TWO = /^(.{8,}?)[,;]? (?:and|also) (?:also )?((?:what|how|who|when|where|which|is|are|has|have|did|does)\b.{4,})$/i, OWN_SCOPE = / (?:projects?|portfolio|overall|total|altogether|all|every|each|our|we|sites?|managers?|suppliers?|us) /;
function bothOf(v, q, ask) {
  const m = TWO.exec(q.text.replace(/\W+$/, "")), first = m && !q.any && ask(m[1]), p = m && (q.named.project || (first?.projects?.length === 1 && v.project(first.projects[0].id))); if (!p || q.names.projects.length > 1) return null;
  const one = findNames(m[1], v), two = findNames(m[2], v), s = low(m[2]);
  if ((!one.projects.length && !first) || two.projects.length || two.sites.length || two.people.length || two.past.length || two.suppliers.length || OWN_SCOPE.test(s) || !/ (?:how much|how many|how far|how late|paid|released|cost|budget|risks?|supplier|manage\w*|charge|responsible|finish|ready|done|start\w*|approved|left|missing|late|arrive\w*) /.test(s)) return null;
  const about = (t) => (LEAN.test(low(t)) ? t.replace(/\b(?:it|this|that|they)\b/i, p.name).replace(/\bits\b/i, `${p.name}'s`) : `${t} ${/\b(?:manages?|runs?|leads?|finish|start)\W*$/i.test(t) ? "" : "on "}${p.name}`), a = first || ask(m[1]), b = ask(about(m[2]));
  const miss = (r) => !r || /^(?:not understood|found|off topic)$/.test(r.kind || ""); if (miss(a) || miss(b) || a.answer === b.answer) return null;
  return { ...a, answer: `${a.answer}\n\n${b.answer}`, on: { project: p }, sources: [...a.sources, ...b.sources].filter((x, i, l) => l.findIndex((y) => y.label === x.label) === i).slice(0, 4), projects: [chip(p)], followups: nextQuestions(v, p) };
}

/** "When will the simulators job be over?": an item names the project that waits for it. */
function byItem(v, q, ask) {
  if (q.any || !q.when || !/ (?:finish\w*|ready|done|complete\w*|end|ends) /.test(q.full)) return null;
  const words = q.content.filter((w) => w.length > 3 && !/^(?:finish\w*|ready|done|complete\w*|ends?|jobs?|projects?|works?|over|planned|when)$/.test(w)), ps = words.length ? [...new Set(hitsOf(v, words).map((d) => d.project_id))] : []; if (ps.length !== 1) return null;
  const p = v.project(ps[0]); return { ...ask(`When does ${p.name} finish?`), on: { project: p } };
}

// ── what is still to be done ──
const LEFT = / (?:left|remains?|remaining|missing|outstanding|still open|still to come|not (?:yet )?(?:done|finished|ready)|(?:still|yet|have|has|needs?|must|got) (?:\w+ ){0,3}?(?:be done|do|doing|happen|be finished|finish|come)|unfinished|incomplete|to be done|todo|to do) /;
const NOT_WORK = / (?:budgets?|money|release\w*|pay|paid|payments?|spend|spent|costs?|approv\w*|documents?|files?|photos?|proposals?|reports?|updates?|days?|weeks?|months?|time|long|who|tasks?|i|risks?|orders?|when|decide|decision) /;
function openWork(v, q, ctx) {
  if (!LEFT.test(q.full) || NOT_WORK.test(q.full) || q.on.past && !q.on.project || !/ (?:what|whats|which|anything|something|much|is|are|show|list) /.test(q.full)) return null;
  const p = q.named.project || (!q.any && (LEAN.test(q.full) || q.content.filter((w) => !/^(?:left|remain\w*|missing|outstanding|still|open|yet|done|finish\w*|needs?|happen|come|ready|todo|must|got|work|works|site|things?|items?|exactly)$/.test(w)).length === 0) ? ctx.on?.project : null); if (!p) return null;
  const plan = v.tasks(p.id), work = plan.filter((t) => !plan.some((x) => x.parent_id === t.id) && n0(t.pct_complete) < 100 && t.status !== "done").sort((a, b) => String(a.end_date || "9").localeCompare(String(b.end_date || "9"))), items = v.items(p.id), open = items.filter((d) => !v.arrived(d)), done = percentDone(p);
  const head = `**${p.name}** is ${done}% complete`, src = [projectSource(p)], more = { kind: "items", on: { project: p }, projects: [chip(p)], sources: src, followups: nextQuestions(v, p, ["items"]) };
  if (p.workflow_stage === "closed") return { ...more, answer: `**${p.name}** is finished and closed${p.actual_end_date ? `, on ${when(p.actual_end_date)}` : ""}.${open.length ? ` ${upperFirst(countOf(open.length, "item"))} of its list ${open.length === 1 ? "is" : "are"} not ticked as arrived.` : ""}` };
  if (!work.length && !open.length) return { ...more, answer: `${head}. The portal names no open work and no open item for it${p.end_date ? `; its planned finish ${p.end_date < v.today ? "was" : "is"} ${when(p.end_date)}` : ""}.` };
  const top = plan.length ? (t) => plan.find((x) => x.id === t.parent_id)?.name : () => "", step = (t) => `${[top(t), t.name].filter(Boolean).join(": ")}${n0(t.pct_complete) ? `, ${n0(t.pct_complete)}% done` : ""}${t.end_date ? `, ${t.end_date < v.today ? "was due" : "by"} ${when(t.end_date)}` : ""}`;
  const steps = work.length ? ["", "**Still to do, by the work plan:**", bullets(work.slice(0, 6).map(step)), ...(work.length > 6 ? ["", `${work.length - 6} more steps follow.`] : [])] : [], things = open.length ? ["", `**Still to come, ${open.length} of ${countOf(items.length, "item")}:**`, bullets(open.slice(0, 8).map((d) => `${clip(d.revised_title || d.title, 80)}${expectedOf(v, d)?.words ? `, ${expectedOf(v, d).words}` : ""}`)), ...(open.length > 8 ? ["", `${open.length - 8} more items are open.`] : [])] : [];
  return { ...more, answer: [`${head}${p.end_date ? `; its planned finish ${p.end_date < v.today ? "was" : "is"} ${when(p.end_date)}` : ""}.`, ...(/ (?:missing|come|items?|arrive) /.test(q.full) ? [...things, ...steps] : [...steps, ...things])].join("\n") };
}

// ── who got the most of it? ──
const RANKS = /\b(?:most|mostly|mainly|largest|biggest|main|top|highest)\b/i, WHOM = /^\W*(?:(?:and|so|but|mostly|mainly) )*(?:who|to whom|from whom|(?:from |to |by |with )?(?:which|what) (?:suppliers?|vendors?|contractors?|compan(?:y|ies)|builders?|firms?))\b/i;
function mostOf(v, q, ctx, ask) {
  if (!WHOM.test(q.text) || !RANKS.test(q.text) || q.any || q.text.split(" ").length > 11 || / (?:projects?|tasks?|risks?) /.test(q.full)) return null;
  const before = low(ctx.asked), paid = / (?:pay|paid|payments?|spend|spent) /.test(before) && !/ (?:unpaid|not paid|left|remaining|still|planned?|expect\w*) /.test(before), orders = ctx.topic === "inventory" || / orders? /.test(before);
  if (paid && !orders) { const span = findPeriod(ctx.asked), on = ctx.on?.project?.name || ctx.on?.site, r = ask(`Who received the most payments${on ? ` on ${on}` : ""}${span ? ` ${span.label}` : ""}?`); return /not understood|found/.test(r.kind || "") ? null : r; }
  if (!orders || !v.isPmo) return null;
  const late = / (?:not|arrived?|outstanding|open|still|missing|waiting|undelivered|pending) /.test(before), rows = v.rows("inventory_items").filter((r) => !r.sap_deleted && (!late || r.delivery_status !== "delivered") && (!ctx.on?.project || r.project_id === ctx.on.project.id) && (!ctx.on?.supplier || (r.supplier_name === ctx.on.supplier) !== / (?:else|other) /.test(q.full)) && (!ctx.on?.site || v.project(r.project_id)?.campus === ctx.on.site)), value = (r) => n0(late ? r.open_value : r.total);
  const by = [...rows.reduce((m, r) => { const e = m.get(r.supplier_name) || { n: 0, sum: 0 }; e.n++; e.sum += value(r); return m.set(r.supplier_name, e); }, new Map())].sort((a, b) => b[1].sum - a[1].sum); if (!by.length) return null;
  const all = sumOf(rows, value), [name, x] = by[0];
  return { answer: [`**${name}**: ${late ? `${x.n} of the ${countOf(rows.length, "line")} still to arrive, ${money(x.sum)} of ${money(all)}` : `${countOf(x.n, "line")} worth ${money(x.sum)}, ${share(x.sum, all)} of ${money(all)} ordered`}.`, "", tableOf(["Supplier", "Lines", late ? "Still to come" : "Ordered"], by.slice(0, 6).map(([k, e]) => [k, String(e.n), money(e.sum)]))].join("\n"), kind: "inventory", topic: "inventory", on: { supplier: name }, projects: [], sources: [page("Inventory", "inventory")], followups: [`What did we order from ${name}?`, "Which orders have not arrived?"] };
}

// ── how many pieces of a thing? ──
const BUY = / (?:delivered|arrived|received|buy|bought|order|ordered|purchase|purchased|procured?|get|got) /, single = (w) => w.replace(/(?:(ch|sh|x|ss)es|([^s])s)$/, "$1$2");
/** The thing a line is about: the last word before a comma, a "for" or a "with": "Bedside patient monitor" is a monitor, "Bedside call unit" is no bed. */
const headOf = (name) => single(wordsOf(String(name).split(/,|:|\(| for | with | of /i)[0]).slice(-1)[0] || "");
function pieces(v, q) {
  const m = / how many ((?:[a-z-]+ ){1,7}?)(?:did|have|has|were|was|do|are) (?:(?:we|the \w+|been) ){0,2}/.exec(q.full); if (!m || !v.isPmo || !BUY.test(q.full) || q.on.supplier || (/ (?:delivered|arrived|received) /.test(q.full) && q.named.project)) return null;
  const here = / (?:delivered|arrived|received) /.test(q.full), things = m[1].trim().split(/ (?:or|and) /).map((x) => x.trim()).filter(Boolean); if (things.some((x) => /^(?:orders?|items?|things?|lines?|order lines?|suppliers?|projects?)$/.test(x))) return null;
  const p = q.named.project || null, span = q.period?.past ? q.period : null, live = v.rows("inventory_items").filter((r) => !r.sap_deleted && !r.is_service && (!q.on.site || v.project(r.project_id)?.campus === q.on.site) && (!span || (r.po_date >= span.from && r.po_date <= span.to)));
  const found = things.map((x) => { const ws = x.split(" ").map(single), last = ws[ws.length - 1]; return { x, rows: live.filter((r) => { const n = v.itemName(r); return headOf(n) === last && ws.slice(0, -1).every((w) => low(n).includes(` ${w}`)); }) }; });
  if (!found.some((f) => f.rows.length)) return null;
  const n = (rows) => sumOf(rows, (r) => (here ? n0(r.qty) - (r.delivery_status === "delivered" ? 0 : n0(r.open_qty)) : r.qty)), word = (x, k) => (k === 1 ? single(x) : x), rows = found.flatMap((f) => f.rows), listed = found.flatMap((f) => (f.rows.length ? [] : [f.x]));
  // A thing that is on a project's list and not ordered as a line yet: "a deposit on ten monitors".
  const also = found.flatMap((f) => { const last = single(f.x.split(" ").slice(-1)[0]); return v.rows("inventory_items").filter((r) => !r.sap_deleted && !f.rows.includes(r) && /\b(?:deposit|advance|part payment)\b/i.test(v.itemName(r)) && wordsOf(v.itemName(r)).some((w) => single(w) === last)); });
  return { answer: [`${upperFirst(listOf(found.filter((f) => f.rows.length).map((f) => `**${n(f.rows)} ${word(f.x, n(f.rows))}**`)))} ${here ? "have arrived, by the order lines" : "were ordered"}${span ? ` ${span.label}` : ""}${q.on.site ? ` for ${q.on.site}` : ""}${here ? "" : `, for ${money(sumOf(rows, (r) => r.total))}`}.${listed.length ? ` No order line for ${listOf(listed)} was found.` : ""}`, "", tableOf(["Item", "Pieces", "Supplier", "Delivery"], rows.map((r) => [clip(v.itemName(r), 60), String(n0(r.qty)), r.supplier_name, r.delivery_status === "delivered" ? "Delivered" : r.delivery_status === "partly" ? `Partly, ${n0(r.open_qty)} to come` : "Not yet"])), ...(also.length ? ["", `Beside these there is an order for ${listOf(also.map((r) => `“${lowerStart(v.itemName(r))}”`))}.`] : [])].join("\n"), kind: "inventory", topic: "inventory", on: p ? { project: p } : {}, projects: [...new Set(rows.map((r) => v.project(r.project_id)).filter(Boolean))].slice(0, 4).map(chip), sources: [page("Inventory", "inventory")], followups: ["Which orders have not arrived?", "Which suppliers have the most orders?"] };
}

/** "Did we order the projectors for the lecture hall?": the order lines of that project, not its story. */
function orderedFor(v, q) {
  const past = !q.named.project && q.on.past; if (!v.isPmo || !(past || q.named.project) || !/ (?:did|have|has|were|was|are|is) (?:\w+ ){0,6}?(?:order|ordered|buy|bought|purchased?) /.test(q.full) || / (?:how|why|who|which|what|requests?|requisitions?) /.test(q.full) || goodsOf(q.text, v)) return null;
  const p = q.named.project || past, r = inventory.tell(v, { ...q, on: past ? { past } : { project: p }, content: [], said: "" }); return r && { ...r, topic: "inventory", on: past ? { past } : { project: p } };
}
/** "How long does an approval take?": the portal keeps the stage, not the days between. */
function approvalTime(v, q) {
  if (!v.isPmo && !q.on.project && / approved /.test(q.full) && / (?:recently|last|latest|newest) /.test(q.full) && !/ (?:month|week|year|proposals?|budget|how much) /.test(q.full)) { const ok = v.projects.filter((p) => v.approved(p) && p.portfolio !== "investment"); return { answer: `The day of an approval is not part of your view, only the stage of a project. ${upperFirst(countOf(ok.length, "project"))} ${v.isManager ? "of yours " : ""}${ok.length === 1 ? "is" : "are"} approved today.`, kind: "approvals", projects: [], sources: [], followups: ["Which projects are approved?"] }; }
  if (q.any || !/ (?:how long|how many (?:days|weeks|months)|how fast|how quickly) /.test(q.full) || !/ approv\w* /.test(q.full)) return null;
  const at = ["df_review", "ed_review", "mt_review"].map((s) => v.capex.filter((p) => p.workflow_stage === s).length);
  return { answer: `The portal keeps the stage of a project, not how long each review took, so it cannot give a time. An approval passes finance, the executive and then the management review; ${listOf([`${at[0]} ${at[0] === 1 ? "project is" : "projects are"} at finance`, `${at[1]} at the executive`, `${at[2]} at management review`])} today.`, kind: "approvals", projects: [], sources: [page("Dashboard", "cmd")], followups: ["Which projects are at management review?", "What does management review mean?"] };
}

// ── what is being done about a risk ──
const DOING = / (?:doing|do|done|plan|planning|planned|action|actions|measures?|steps?|handle|handling|deal|dealing|reduce|reducing|mitigat\w*|response|answer|solve|fix|fixing) /;
function risksPlan(v, q, ctx, raw, last) {
  const s = low(raw), after = / risks? /.test(low(ctx.asked)) || /risk/i.test(ctx.kind || ""), says = / risks? /.test(s); if (!DOING.test(s) || (v.isManager && !after) || !(says || after) || !/ (?:about|against|for|with|to) | plan | mitigat| being done /.test(s) || / (?:how do i|add|draft|write|record|project|projects) /.test(s)) return null;
  if (v.isManager) return LEAN.test(s) || says || / being done /.test(s) ? { answer: `The risk register is kept by the ${lowWords().office} and is not part of a project manager's view, so I cannot say what is planned against a risk. Ask in the conversation of the project on Updates.`, kind: "risks", projects: [], sources: [], followups: ["Which of my projects need attention?"] } : null;
  const all = v.capex.flatMap((p) => v.risks(p.id).map((r) => ({ p, r }))), shown = after ? columnOf(last?.content, "Risk").map((t) => all.find((x) => x.r.title === t)).filter(Boolean) : [], nth = / (first|second|third|fourth|fifth|last) /.exec(s), at = { first: 0, second: 1, third: 2, fourth: 3, fifth: 4 };
  const named = q.named.project ? all.filter((x) => x.p.id === q.named.project.id) : q.names.sites.length ? all.filter((x) => q.names.sites.includes(x.p.campus)) : null, sev = / (critical|high|medium|low) /.exec(s)?.[1];
  if (nth && shown.length && nth[1] !== "last" && !shown[at[nth[1]]]) return { answer: shown.length === 1 ? `Only one risk was in that list: **${shown[0].r.title}** (${shown[0].p.name}).${shown[0].r.mitigation_plan ? ` What is being done: ${quoted(shown[0].r.mitigation_plan)}` : ""}` : `Only ${wordFor(shown.length)} risks were in that list.`, kind: "risks", on: {}, projects: shown.slice(0, 3).map((x) => chip(x.p)), sources: [page("Risk register", "risks")], followups: ["Which projects have the most risks?"] };
  const list = nth && shown.length ? [nth[1] === "last" ? shown[shown.length - 1] : shown[at[nth[1]]]].filter(Boolean) : named || (LEAN.test(s) || / (?:risks|ones?) /.test(s) ? (shown.length ? shown : says ? all : []) : []), pick = list.filter((x) => !sev || nth || x.r.severity === sev); if (!pick.length) return null;
  const src = [page("Risk register", "risks"), ...(pick.length === 1 ? [projectSource(pick[0].p)] : [])], ps = [...new Set(pick.map((x) => x.p))];
  if (pick.length === 1) { const { p, r } = pick[0]; return { answer: [`**${r.title}** (${p.name}, ${r.severity}).`, "", r.mitigation_plan ? `**What is being done:** ${quoted(r.mitigation_plan)}` : "No plan against it is written in the register.", ...(r.owner ? ["", `It is in the hands of ${r.owner}.`] : [])].join("\n"), kind: "risks", on: { project: p }, projects: [chip(p)], sources: src, followups: nextQuestions(v, p, ["risks"]) }; }
  return { answer: [`What the register says about ${countOf(pick.length, "open risk")}:`, "", tableOf(["Risk", "Project", "What is being done"], pick.slice(0, 7).map(({ p, r }) => [r.title, p.name, r.mitigation_plan ? clip(quoted(r.mitigation_plan), 160) : "No plan written"])), ...(pick.length > 7 ? ["", "These are the first 7."] : [])].join("\n"), kind: "risks", on: ps.length === 1 ? { project: ps[0] } : {}, projects: ps.slice(0, 5).map(chip), sources: src, followups: ["Which projects have the most risks?"] };
}

// ── is that good or bad? ──
const JUDGES = / (?:good|bad|ok|okay|fine|healthy|worrying|worried|alarming|normal|acceptable|serious|concerning|on target) /, INDEX = (x) => (n0(x) >= 0.95 ? "healthy" : n0(x) >= 0.9 ? "to watch" : "at risk"), VERDICT = (x) => (x >= 0.95 ? "Good" : x >= 0.9 ? "Mixed, it needs attention" : x >= 0.8 ? "At risk" : "Critical");
function verdict(v, q, ctx) {
  const spent = !q.any && / (?:well|wisely|sensibly) (?:spent|used|invested) /.test(q.full);
  if (!spent && (!JUDGES.test(q.full) || !(LEAN.test(q.full) || / (?:good or bad|bad or good) /.test(q.full)) || q.any || q.text.split(" ").length > 9 || !ctx.asked || / (?:who|when|photos?|offer|price) /.test(q.full))) return null;
  const p = ctx.on?.project;
  if (p) {
    const m = v.metrics(p.id), slow = isSlow(v, p), over = v.over(p), run = v.running(p);
    return { answer: run ? `**${p.name}** ${slow || over ? `needs attention: ${listOf([slow && `it is ${behindBy(v, p, true)}`, over && "it is over budget"].filter(Boolean))}` : "is in order: it is neither behind its plan nor over budget"}.${m.cpi != null || m.spi != null ? ` ${upperFirst(listOf([m.cpi != null && `CPI **${m.cpi}** for the cost`, m.spi != null && `SPI **${m.spi}** for the time`].filter(Boolean)))}; 1 means as planned, above 1 is better.` : ""}` : `**${p.name}** is not running, so the portal has no measure for good or bad yet.`, kind: "health", on: { project: p }, projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) };
  }
  const site = !spent && ctx.on?.site; if (site) {
    const here = v.capex.filter((x) => x.campus === site), bad = here.filter((x) => isSlow(v, x) || v.over(x)), run = here.filter(v.running); if (!run.length) return { answer: `No project at **${site}** is running yet, so the portal has no measure for good or bad there.`, kind: "health", on: { site }, projects: [], sources: [page("Campus / Sites", "camp")], followups: [`Which projects are at ${site}?`] };
    return { answer: `${bad.length ? `**It needs attention.** ${bad.length} of the ${countOf(run.length, "running project")} at ${site} ${bad.length === 1 ? "is" : "are"} not as planned:\n\n${bullets(bad.map((x) => `**${x.name}:** ${listOf([isSlow(v, x) && behindBy(v, x, true), v.over(x) && "over budget"].filter(Boolean))}`))}` : `**Good.** ${run.length === 1 ? "The running project" : `None of the ${run.length} running projects`} at ${site} is ${run.length === 1 ? "neither behind its plan nor" : "behind its plan or"} over budget.`}`, kind: "health", on: { site }, projects: bad.slice(0, 4).map(chip), sources: [page("Campus / Sites", "camp")], followups: [`Which projects at ${site} need attention?`] };
  }
  const d = v.isManager ? null : v.rows("portfolio_dashboard")[0]; if (!d || (d.portfolio_cpi == null && d.portfolio_spi == null)) return null;
  const slow = v.capex.filter((x) => isSlow(v, x)), over = v.capex.filter((x) => v.over(x)), figures = [d.portfolio_cpi, d.portfolio_spi].filter((x) => x != null).map(n0);
  return { answer: `${ctx.talk?.conds?.length || spent ? "For the whole portfolio: " : ""}**${VERDICT(Math.min(...figures))}.** ${upperFirst(listOf([d.portfolio_cpi != null && `the cost side is ${INDEX(d.portfolio_cpi)} (CPI ${d.portfolio_cpi})`, d.portfolio_spi != null && `the schedule is ${INDEX(d.portfolio_spi)} (SPI ${d.portfolio_spi})`].filter(Boolean)))}; 1 means as planned, above 1 is better.${slow.length ? ` ${upperFirst(countOf(slow.length, "project"))} ${slow.length === 1 ? "is" : "are"} behind the plan` : ""}${over.length ? `${slow.length ? " and" : ""} ${slow.length ? wordFor(over.length) : upperFirst(countOf(over.length, "project"))} over budget` : ""}${slow.length || over.length ? "." : ""}`, kind: "health", on: {}, projects: slow.slice(0, 4).map(chip), sources: [page("Performance", "perf")], followups: ["Why is the SPI where it is?", "Which projects are behind the plan?", "Which projects are over budget?"] };
}

// ── the slower one, how long they have been waiting, how much more it cost ──
function waitingFor(v, q, ctx) {
  if (!v.isPmo || ctx.topic !== "proposals" || q.any || !/ (?:how long|since when|how many days) /.test(q.full)) return null;
  const wait = v.rows("epdd_pdds").filter((d) => !d.removed_at && d.queue === "manage" && !/not approved|returned|sent back|reject/i.test(d.epdd_status || "")).map((d) => ({ d, day: String(d.submitted_on || d.received_at || "").slice(0, 10) })).filter((x) => x.day).sort((a, b) => a.day.localeCompare(b.day)); if (!wait.length) return null;
  const n = (x) => daysBetween(x.day, v.today);
  return { answer: `The longest waits **${wait[0].d.project_name}**: ${countOf(n(wait[0]), "day")}, since ${when(wait[0].day)}.${wait.length > 1 ? `\n\n${bullets(wait.slice(1, 8).map((x) => `**${x.d.project_name}:** ${n(x) ? countOf(n(x), "day") : "since today"}, since ${when(x.day)}`))}` : ""}`, kind: "proposals", topic: "proposals", projects: wait.map((x) => v.project(x.d.linked_project_id)).filter(Boolean).slice(0, 5).map(chip), sources: [page("PMO Review", "review")], followups: ["Which proposals were sent back?", "How do I approve a proposal?"] };
}
const SLOWER = / (?:slower|slowest|further behind|furthest behind|farthest behind|worst off|more behind|most behind|worse|worst) /;
function slower(v, q, ctx) {
  if (!SLOWER.test(q.full) || !/ (?:which|who|what) /.test(q.full) || q.any || / (?:projects|risks?|budgets?|costs?|supplier\w*|months?|years?|finish\w*|starts?) /.test(q.full) || !ctx.asked) return null;
  const sites = findNames(ctx.asked, v).sites, pair = sites.length > 1 && !ctx.talk?.conds?.length || ctx.kind === "compare" && sites.length > 1;
  if (pair) {
    const all = sites.map((s) => ({ s, list: v.capex.filter((p) => p.campus === s && isSlow(v, p)).sort((a, b) => lateDays(v, b) - lateDays(v, a)) })), rank = (x) => lateDays(v, x.list[0] || {}) * 1000 + x.list.length, best = [...all].sort((a, b) => rank(b) - rank(a))[0];
    if (!best.list.length) return { answer: `Neither: no running project at ${listOf(sites)} is behind its plan today.`, kind: "late", projects: [], sources: [page("Performance", "perf")], followups: ["What is due in the next 30 days?"] };
    return { answer: [`**${best.s}**: **${best.list[0].name}** there is ${behindBy(v, best.list[0], true)}.`, "", bullets(all.map((x) => `**${x.s}:** ${x.list.length ? listOf(x.list.map((p) => `${p.name} (${behindBy(v, p)})`)) : "nothing behind its plan"}`))].join("\n"), kind: "late", projects: all.flatMap((x) => x.list).slice(0, 5).map(chip), list: all.flatMap((x) => x.list).map((project) => ({ project })), sources: [page("Performance", "perf")], groups: ctx.groups, followups: [`Why is ${best.list[0].name} late?`, `Which projects at ${best.s} need attention?`] };
  }
  const rows = ctx.talk?.conds?.length ? rowsFor(v, ctx.talk.conds) : (ctx.list || []).map((x) => x.project).filter(Boolean); if (rows.length < 2) return null;
  const slow = rows.filter((p) => isSlow(v, p)).sort((a, b) => lateDays(v, b) - lateDays(v, a) || v.timeGone(b) - percentDone(b) - (v.timeGone(a) - percentDone(a)));
  if (!slow.length) return { answer: "None of these projects is behind its plan today.", kind: "late", projects: [], sources: [page("Projects", "proj")], followups: ["What is due in the next 30 days?"], keepTalk: true };
  return { answer: `**${slow[0].name}** is the furthest behind: ${behindBy(v, slow[0], true)}.${slow.length > 1 ? `\n\n${bullets(slow.slice(1, 6).map((p) => `**${p.name}:** ${behindBy(v, p, true)}`))}` : " It is the only one of these behind its plan."}`, kind: "late", projects: slow.slice(0, 5).map(chip), list: slow.map((project) => ({ project })), sources: [page("Performance", "perf")], followups: [`Why is ${slow[0].name} late?`], keepTalk: true };
}
function moreCost(v, q, ctx) {
  if (ctx.kind !== "pcr" || q.any || !/ (?:how much|what|cost|costs|expensive) /.test(q.full) || !/ (?:more|extra|add|added|adds|additional|costs?|cost|rise|increase|expensive) /.test(q.full)) return null;
  const rows = v.rows("project_pcrs").filter((r) => !ctx.on?.project || r.project_id === ctx.on.project.id); if (!rows.length) return null;
  const sum = sumOf(rows, (r) => r.additional_cost), sure = rows.filter((r) => r.confirmed), one = (r) => `**${v.project(r.project_id)?.name}:** ${n0(r.additional_cost) ? `${money(r.additional_cost)} more, from ${money(r.baseline_cost)} to ${money(r.revised_cost)}` : "no change of the budget"}${r.confirmed ? "" : ", not confirmed yet"}`;
  return { answer: `**${money(sum)}** more in all.${sure.length < rows.length && sure.length ? ` ${money(sumOf(sure, (r) => r.additional_cost))} of it is confirmed.` : ""}\n\n${bullets(rows.map(one))}`, kind: "pcr", topic: "pcr", projects: rows.map((r) => v.project(r.project_id)).filter(Boolean).slice(0, 5).map(chip), sources: [page("Change requests", "proj")], followups: ["Which projects are over budget?"] };
}

// ── what a project has cost, what changed since the report before, what a benefit is worth, who was early ──
function costSoFar(v, q) {
  const p = q.on.project; if (!p || !/ (?:cost|costs|costed|spent|spend) /.test(q.full) || !/ (?:so far|already|until|till|up to|yet) /.test(q.full) || / (?:over|budget|should|will|why|who|month|per|each|every|in total and) /.test(q.full) || q.period?.unit === "month") return null;
  const cost = n0(p.actual_cost), paid = n0(p.payments_made), rel = n0(p.amount_released); if (!cost || cost === paid) return null;
  return { answer: `**${p.name}** has cost **${money(cost)}** so far: the figure “Spent” of the project. ${money(paid)} of it has been paid${rel ? `, and ${money(rel)} is released` : ""}${n0(p.bac) ? ` of ${money(p.bac)} approved` : ""}.`.replace("of it has", paid <= cost ? "of it has" : "has"), kind: "spent", on: { project: p }, projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p, ["payments"]) };
}
function reportChange(v, q, ctx) {
  if (ctx.topic !== "report" || q.any || !/ (?:changed?|changes|different|difference|compared?|comparison|moved?|new|better|worse|before) /.test(q.full) || !/ (?:since|than|with|to|from|before|month|report|last|previous) /.test(q.full) || / (?:this month|this week|today|yesterday|last week) /.test(q.full)) return null;
  const all = v.rows("board_reports").filter((r) => r.kind !== "reconstructed" && r.status !== "discarded").sort((a, b) => b.period.localeCompare(a.period)), asked = findPeriod(ctx.asked), r = (asked?.unit === "month" && all.find((x) => x.period.startsWith(asked.from.slice(0, 7)))) || all[0], a = r?.figures?.compare?.headline, b = r?.figures?.headline; if (!a || !b) return null;
  const rows = [["Approved projects", "approved_count"], ["Approved budget", "approved_bac", 1], ["Released", "released_total", 1], ["Recommended by finance", "df_total", 1], ["Projects", "capex_count"]].filter(([, k]) => a[k] != null && b[k] != null).map(([n, k, m]) => ({ n, a: m ? money(a[k]) : String(a[k]), b: m ? money(b[k]) : String(b[k]), same: n0(a[k]) === n0(b[k]) })), was = r.figures.compare.period, now = r.figures.period || monthName(r.period), diff = rows.filter((x) => !x.same);
  return { answer: [`From ${was} to ${now}, by the report: ${diff.length ? listOf(diff.slice(0, 3).map((x) => `${lowerStart(x.n)} ${x.a} to **${x.b}**`)) : "no figure changed"}.`, "", tableOf(["Figure", String(was), String(now)], rows.map((x) => [x.n, x.a, x.b]))].join("\n"), kind: "report", topic: "report", projects: [], sources: [page("Monthly Report", "reports")], followups: ["What changed this month?", "Where do we stand overall?"] };
}
function early(v, q) {
  if (!/ (?:ahead of (?:schedule|time|plan)|early|earlier than planned|before (?:its|the|their) (?:planned )?(?:finish|date|deadline)|on time|in time) /.test(q.full) || !/ (?:finished|finish|completed|closed|done|delivered|handed over) /.test(q.full) || / (?:will|going to|can|released?|budget|orders?|items?|tasks?|percent|share) /.test(q.full) || q.on.project) return null;
  const list = v.projects.filter((p) => p.workflow_stage === "closed" && p.actual_end_date && p.end_date && (!q.on.site || p.campus === q.on.site)).map((p) => ({ p, d: daysBetween(p.end_date, p.actual_end_date) })).sort((a, b) => a.d - b.d); if (!list.length) return null;
  const ontime = / (?:on time|in time) /.test(q.full), good = list.filter((x) => (ontime ? x.d <= 0 : x.d < 0)), tell = ({ p, d }) => `**${p.name}:** ${d < 0 ? `${countOf(-d, "day")} early` : d ? `${countOf(d, "day")} late` : "on the planned day"}, finished ${when(p.actual_end_date)}`;
  return { answer: `${good.length ? `**${good.length}** of the ${countOf(list.length, "finished project")} ${good.length === 1 ? "was" : "were"} ${ontime ? "on time" : "ahead of schedule"}.` : `**No**, none of the ${countOf(list.length, "finished project")} ${ontime ? "was on time" : "was ahead of schedule"}.`}\n\n${bullets(list.slice(0, 8).map(tell))}`, kind: "planned dates", projects: list.slice(0, 5).map((x) => chip(x.p)), list: list.map((x) => ({ project: x.p })), sources: [page("Timeline & Schedule", "schedule")], followups: ["Which projects are past their planned finish?", "What is due in the next 30 days?"] };
}

export function families(v, q, ctx, ask, raw, last) {
  // "Any other project that earns something?": without the one just told.
  if (ctx.kind === "benefits" && ctx.on?.benefit && !q.any && / (?:other|others|another|else) /.test(q.full)) return benefits.tell(v, { ...q, on: {}, except: ctx.on.benefit, has: (re) => q.has(re) || (ctx.on.benefit.category === "revenue" && re.test(" revenue ")) });
  return bothOf(v, q, ask) || byItem(v, q, ask) || risksPlan(v, q, ctx, raw, last) || waitingFor(v, q, ctx) || moreCost(v, q, ctx) || reportChange(v, q, ctx) || mostOf(v, q, ctx, ask) || verdict(v, q, ctx) || slower(v, q, ctx) || pieces(v, q) || orderedFor(v, q) || approvalTime(v, q) || openWork(v, q, ctx) || costSoFar(v, q) || early(v, q);
}

// ── what a date alone leaves open ──
export function finish(v, r, q) {
  if (!q || !r.answer) return r;
  const every = /^\*\*(\d+ projects?)\*\* (?:is|are) all projects/; if (every.test(r.answer)) return { ...r, answer: r.answer.replace(every, v.isManager ? "You manage **$1**" : "There are **$1**") };
  const p = r.projects?.length === 1 && v.project(r.projects[0].id);
  if (p && (/^(?:dates|planned dates)$/.test(r.kind || "") || (r.kind === "progress" && q.when)) && v.late(p) && p.workflow_stage !== "closed" && !/past|passed|late|overdue/i.test(r.answer) && / (?:finish\w*|ready|done|complete\w*|end\w*|when|open|over) /.test(q.full)) {
    const open = v.items(p.id).filter((d) => !v.arrived(d)).map((d) => expectedOf(v, d)).filter((x) => x?.at >= v.today).sort((a, b) => b.at.localeCompare(a.at))[0], work = v.tasks(p.id).filter((t) => n0(t.pct_complete) < 100 && t.end_date >= v.today).sort((a, b) => b.end_date.localeCompare(a.end_date))[0];
    return { ...r, answer: `${r.answer}\n\nThe planned finish has passed: it is ${countOf(lateDays(v, p), "day")} late, and the portal holds no new date.${open ? ` The last items are expected ${open.words}.` : work ? ` The last step of the work plan, ${lowerStart(work.name)}, ends on ${when(work.end_date)}.` : ""}` };
  }
  if (/^\*\*0 projects\*\* ha/.test(r.answer)) return { ...r, answer: r.answer.replace(/^\*\*0 projects\*\* have\b/, `None of ${v.isManager ? "your" : "the"} projects has`) };
  if (r.kind === "planned dates" && /\| Planned finish \|/.test(r.answer) && q.period && !/ (?:closed|finished|were|planned) /.test(q.full)) {
    const all = columnOf(r.answer, "Project").map((n) => v.projects.find((x) => x.name === n)).filter(Boolean), gone = all.filter((x) => x.workflow_stage === "closed"), late = all.filter((x) => v.late(x) && x.workflow_stage !== "closed");
    if ((gone.length && gone.length < all.length) || late.length) return { ...r, answer: `${r.answer}\n\n${[gone.length && `${upperFirst(wordFor(gone.length))} of them ${gone.length === 1 ? "is" : "are"} finished already: ${listOf(gone.map((x) => x.name))}.`, late.length && `${upperFirst(wordFor(late.length))} ${late.length === 1 ? "is" : "are"} past the planned finish and still running: ${listOf(late.map((x) => x.name))}.`].filter(Boolean).join(" ")}` };
  }
  return r;
}
