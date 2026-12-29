// What comes when: the day an item is expected, what it means when it is late, and what is planned on a day or in a week.
// The portal has no field for these days. They stand in the items' notes, the work plans, the posts, the minutes and the risks,
// so an answer here reads them there and says where it found them.
import { MONTHS, addDays, bullets, capital, clip, countOf, daysBetween, listOf, lowWords, quoted, tableOf, upperFirst, when, wordFor } from "./say.js";
import { chip, changesStory, documentSource, lowerStart, nextQuestions, page, projectSource, sentences } from "./facts.js";
import { yearOf } from "./period.js";

// ── the days a text names ──
const DAYS = /\b(?:(\d{1,2})(?:st|nd|rd|th)?(?: ?(?:and|to|-|–) ?(\d{1,2})(?:st|nd|rd|th)?)? )?(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b(?: (20\d\d))?/g;
const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
/** [{ from, to, words }] of "Cut-over on 14 and 15 November"; a day without a year is one of this financial year. */
function datesIn(text, today) {
  const y0 = yearOf(today), out = [];
  // "Moved from 10 to 30 November" speaks of one day, not of all between them.
  for (const x of String(text || "").replace(/\b(from|between) \d{1,2} to (?=\d)/gi, "$1 ").matchAll(DAYS)) {
    const m = MONTHS.findIndex((n) => n.startsWith(x[3].toLowerCase().slice(0, 3))), y = x[4] ? +x[4] : m >= 6 ? y0 : y0 + 1; if (/^May$/.test(x[3]) && !x[1]) continue;
    const from = iso(y, m, x[1] ? +x[1] : 1), to = x[1] ? iso(y, m, +(x[2] || x[1])) : iso(y, m + 1, 0), prep = /\b(by|on|from|in|for|before|after|until|around)\s+$/i.exec(text.slice(0, x.index))?.[1]?.toLowerCase();
    out.push({ from, to, day: !!x[1], words: `${prep && !(prep === "for" && !x[1]) ? prep : x[1] ? "on" : "in"} ${x[1] ? `${x[1]}${x[2] ? ` and ${x[2]}` : ""} ` : ""}${capital(MONTHS[m])}` });
  }
  return out;
}
const nameOf = (d) => d.revised_title || d.title || "";
const stems = (text) => String(text).toLowerCase().split(/[^a-z]+/).filter((x) => x.length > 3 && !/^(?:with|from|this|that|part|small|large|unit|first|last|second|other|sets?|both|high|fidelity|phase|project|install\w*|works?|other|units?|supply|adult|system|central|station)$/.test(x)).map((x) => x.replace(/(?:ies|es|s)$/, ""));
const shares = (a, b) => { const low = String(b).toLowerCase(); return stems(a).some((x) => low.includes(x)); };

/** The day an item is expected: from its note, from the item it comes with, or from the work plan. null = nobody has given one. */
export function expectedOf(v, d, deep = 0) {
  const next = datesIn(d.note, v.today).filter((x) => x.to >= v.today).pop();
  if (next) return { ...next, at: next.to, by: "note" };
  const twin = !deep && /\bwith the ([a-z -]+)/i.exec(d.note || ""), other = twin && v.items(d.project_id).find((x) => x.id !== d.id && shares(twin[1], nameOf(x)));
  if (other) return expectedOf(v, other, 1);
  const task = v.tasks(d.project_id).filter((t) => !t.is_milestone && t.end_date >= v.today && shares(nameOf(d), t.name)).sort((a, b) => b.end_date.localeCompare(a.end_date))[0];
  return task ? { from: task.start_date, to: task.end_date, at: task.end_date, words: `by ${when(task.end_date)}`, by: "plan", task: task.name } : null;
}
/** What the posts, the minutes and the risks say about something, one sentence each, the newest first. */
function told(v, p, test) {
  const posts = v.posts(p.id).filter((c) => c.kind !== "update_request").flatMap((c) => sentences(c.body).filter(test).slice(0, 2).map((s) => ({ s, who: `${c.author_name} on ${when(c.created_at)}`, at: c.created_at, src: page("Updates", "upd") })));
  const files = v.documents(p.id).flatMap((a) => { const r = v.reading(a.id); return r ? sentences(r.summary).filter(test).map((s) => ({ s, who: r.title, at: r.created_at, src: documentSource(a, r) })) : []; });
  return { posts, files };
}
const line = (x) => `**${upperFirst(x.who)}:** “${clip(quoted(x.s), 220)}”`;

/** The words of a question that were taken as the name of a project: "the kiosk" can be an item too. */
const cutOf = (q) => q.full.split(" ").filter((x) => x.length > 2 && !q.s.includes(` ${x} `));
/** The items a question names: by all its words, else by the last one; in the project it names, when it names one. */
export const hitsOf = (v, words, p) => {
  const all = (p ? [p] : v.projects).flatMap((x) => v.items(x.id)), holds = (d, w) => new RegExp(`\\b${w.length > 4 ? w.replace(/(?:ies|es|s)$/, "") : w.replace(/s$/, "")}`, "i").test(nameOf(d));
  return words.length ? [words, words.slice(-1)].map((ws) => all.filter((d) => ws.every((w) => holds(d, w)))).find((h) => h.length) || [] : [];
};

// ── when does it arrive? ──
const VERB = / (?:arrive|arrives|arriving|arrival|arrived|expected|expect|come|comes|coming|came|customs|clear|clears|cleared|clearance|deliver|delivered|delivery|deliveries|due|land|lands|ship|ships|shipped|shipment|here|get|receive|received) /;
const VERBS = /^(?:arriv\w*|expect\w*|com(?:e|es|ing)|came|customs?|clear\w*|deliver\w*|due|lands?|ship\w*|here|get|receiv\w*|new|still|yet|items?|deliverables?|date|day|next|soon|finally|long|things?|goods|port|site|equipment|machines?|stuff|everything|all|rest|parts?|supposed|likely|exactly|hand|hands|arrangement|order\w*)$/;
const NOT_ITEMS = / (?:cost|budget|budgets|price|risk|risks|supplier|suppliers|vendor|po|purchase|purchases|inventory|sap|proposal|proposals|finish|finished|complete|completed|report|change|changed|changes|payment|payments|paid|released|task|tasks|update|updates|who|draft|write|how many|how much|benefit|benefits) /;
export function arrives(v, q, ctx) {
  // "And the study pods?" right after such an answer.
  const again = ctx.kind === "items" && VERB.test(` ${String(ctx.asked || "").toLowerCase().replace(/[^a-z]+/g, " ")} `) && /^\W*(?:and|what about|how about)\b/i.test(q.text);
  if (NOT_ITEMS.test(q.full) || !(again || VERB.test(q.full)) || q.on.past || q.on.sap || q.on.supplier || q.on.po || (q.on.proposal && !q.on.project) || q.why || LATE.test(q.text)) return null;
  const ask = again || q.when || / (?:expected|expect|coming|come|comes|customs|clear|clearance|due|soon|how long|still) /.test(q.full), p = again ? q.named.project : q.on.project, words = q.content.filter((x) => x.length > 1 && !VERBS.test(x));
  const named = hitsOf(v, words, p), here = named.length || (p && !words.length) || again ? named : hitsOf(v, cutOf(q), p);
  if (p && q.when && !v.items(p.id).length) return { answer: `The portal holds no list of items for **${p.name}**. It is ${Math.round(Number(p.pct_complete) || 0)}% complete${p.end_date ? `, and its planned finish ${p.end_date < v.today ? "was" : "is"} ${when(p.end_date)}` : ""}.`, kind: "items", on: { project: p }, projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p, ["items"]) };
  if (words.length && !here.length) return null;
  if (!here.length && !(p && q.when) && !(!p && !q.on.person && ask && !q.any && (q.period ? q.period.to >= v.today : true) && / (?:deliver\w*|items?|arriv\w*|shipments?) /.test(q.full) && (q.when || q.period || / (?:next|expected|coming) /.test(q.full)))) return null;
  if (here.length && !ask && here.every(v.arrived)) return null;
  // Everything that is still to come, by its day.
  const all = here.length ? here : (p ? v.items(p.id) : v.capex.filter((x) => !q.on.site || x.campus === q.on.site).flatMap((x) => v.items(x.id))).filter((d) => !v.arrived(d)), span = !p && !here.length && q.period?.to >= v.today ? q.period : null;
  if (p && !all.length) return null;
  const rows = all.map((d) => ({ d, x: v.arrived(d) ? null : expectedOf(v, d), p: v.project(d.project_id) })).sort((a, b) => String(a.x?.at || "9").localeCompare(String(b.x?.at || "9"))), projects = [...new Set(rows.map((r) => r.p))];
  const shown = span ? rows.filter((r) => r.x && r.x.at >= span.from && (r.x.by === "plan" ? r.x.at : r.x.from) <= span.to) : rows;
  if (span && !shown.length) { const next = rows.find((r) => r.x?.at > span.to); return { answer: `No item is expected ${span.label}.${next ? ` The next one is ${lowerStart(nameOf(next.d))} for **${next.p.name}**, ${next.x.words}.` : ""}`, kind: "items", projects: next ? [chip(next.p)] : [], sources: [page("Deliverables of the projects", "proj")], followups: ["What is still to arrive?"] }; }
  const cell = (r) => (v.arrived(r.d) ? `Arrived${r.d.status_date ? ` ${when(r.d.status_date)}` : ""}` : r.x ? upperFirst(r.x.words) : "No day given"), open = rows.filter((r) => !v.arrived(r.d));
  if (projects.length > 1) return { answer: [here.length ? `${upperFirst(wordFor(rows.length))} items match:` : `**${countOf(shown.length, "item")}** ${shown.length === 1 ? "is" : "are"} ${span ? `expected ${span.label}` : "still to arrive. The next ones"}:`, "", tableOf(["Item", "Project", "Expected"], shown.slice(0, 8).map((r) => [clip(nameOf(r.d), 60), r.p.name, cell(r)])), ...(shown.length > 8 ? ["", `${shown.length - 8} more come later or have no day yet.`] : []), "", "The days come from the managers' notes and the work plans."].join("\n"),
    kind: "items", projects: [...new Set(shown.map((r) => r.p))].slice(0, 5).map(chip), sources: [page("Deliverables of the projects", "proj")], followups: [`When do the items of ${shown[0].p.name} arrive?`, "Which projects need attention this week?"] };
  const one = projects[0], days = [...new Set(open.map((r) => r.x?.words || ""))], few = open.length && open.length <= 3, subject = listOf(open.map((r) => lowerStart(clip(nameOf(r.d), 60))));
  const head = !open.length ? `**${upperFirst(listOf(rows.map((r) => lowerStart(clip(nameOf(r.d), 60)))))}** (${one.name}): arrived${rows[0].d.status_date ? ` on ${when(rows[0].d.status_date)}` : ""}.`
    : few && days.length === 1 ? `**${upperFirst(subject)}** (${one.name}): not arrived yet, ${days[0] ? `expected **${days[0]}**` : "and no day is given"}.` : `**${one.name}:** ${open.length} of ${countOf(here.length ? rows.length : v.items(one.id).length, "item")} ${open.length === 1 ? "is" : "are"} still to arrive${open.find((r) => r.x) ? `, the first ${open.find((r) => r.x).x.words}` : ""}.`;
  const about = (t) => open.some((r) => shares(nameOf(r.d), t)) || (/customs/i.test(t) && open.some((r) => /customs/i.test(r.d.note || ""))), given = new Set(open.flatMap((r) => datesIn(r.d.note, v.today).map((x) => x.to))), dated = (t) => { const x = datesIn(t, v.today); return x.some((y) => y.to >= v.today) && x.some((y) => !given.has(y.to)) && about(t); }, say = open.length ? told(v, one, dated) : { posts: [], files: [] }, quotes = here.length ? [...say.posts.slice(0, 2), ...say.files.slice(0, 1)] : say.posts.slice(0, 1);
  const table = !(few && days.length === 1) && open.length ? ["", tableOf(["Item", "Expected"], open.slice(0, 8).map((r) => [clip(nameOf(r.d), 70), cell(r)]))] : [], note = open.length <= 3 && [...new Set(open.map((r) => r.d.note).filter(Boolean))].slice(0, 2).map((n) => `**Note at the item:** “${quoted(n)}”`);
  const plan = [...new Set(open.filter((r) => r.x?.task && few).map((r) => `**Work plan:** ${lowerStart(r.x.task)}, ${when(r.x.from)} to ${when(r.x.to)}`))];
  return { answer: [head, ...table, ...(note?.length || plan.length || quotes.length ? ["", bullets([...(note || []), ...plan, ...quotes.map(line)])] : []), ...(open.length && one.end_date ? ["", `The planned finish of the project ${one.end_date < v.today ? "was" : "is"} ${when(one.end_date)}.`] : [])].join("\n"), kind: "items", on: { project: one, items: here.length ? open.map((r) => r.d.id) : undefined }, projects: [chip(one)], sources: [projectSource(one), ...[...new Map(quotes.map((x) => [x.src.label, x.src])).values()]],
    followups: [open.length && `What if the items of ${one.name} are late?`, ...nextQuestions(v, one, ["items"])].filter(Boolean).slice(0, 3) };
}

// ── and if it is late? ──
const LATE = /\b(?:what if|what happens (?:if|when)|what (?:would|will) happen (?:if|when)|and if|suppose|but if|if)\b.*\b(?:late|later|delay\w*|slip\w*|longer|stuck|held up|(?:not|n't|never) (?:come|arrive|clear|be here|get here|make it|on time)|(?:not|n't|never)\b.*\b(?:in time|on time)|miss\w*)\b/i;
export function ifLate(v, q, ctx) {
  if (!LATE.test(q.text) || q.on.past || / (?:i|we) (?:pay|answer|reply|post|submit) /.test(q.full)) return null;
  const words = q.content.filter((x) => x.length > 1 && !VERBS.test(x) && !/^(?:not|late|later|delay\w*|slip\w*|longer|stuck|happens?|suppose|miss\w*|time|held|would|will|never)$/.test(x)), hits = hitsOf(v, words, q.named.project);
  const p = q.named.project || (hits.length ? v.project(hits[0].project_id) : ctx.on?.project); if (!p) return null;
  const before = !q.named.project && !hits.length && ctx.on?.items, items = (hits.length ? hits.filter((d) => d.project_id === p.id) : v.items(p.id).filter((d) => !before || before.includes(d.id))).filter((d) => !v.arrived(d)), rows = items.map((d) => ({ d, x: expectedOf(v, d) })).filter((r) => r.x).sort((a, b) => a.x.at.localeCompare(b.x.at)), last = rows[rows.length - 1];
  const says = told(v, p, (t) => /\b(?:holds?|held|only if|as long as|if they|if it|second plan|in time)\b/i.test(t)), quotes = [...says.files.slice(0, 1), ...says.posts.slice(0, 1)];
  const weigh = (r) => (items.some((d) => shares(nameOf(d), `${r.title} ${r.description}`)) ? 2 : 0) + (/deliver|late|delay|ship|vendor|slip/i.test(`${r.title} ${r.description}`) ? 1 : 0), risk = [...v.risks(p.id)].sort((a, b) => weigh(b) - weigh(a))[0], use = risk && weigh(risk) > 0 ? risk : null;
  const gap = last && p.end_date ? daysBetween(last.x.at, p.end_date) : null;
  const same = new Set(rows.map((r) => r.x.words)).size === 1, what = `${items.length === 1 ? "It is" : same && rows.length === items.length ? "They are" : "The last of them is"} expected ${last?.x.words}`;
  const room = !p.end_date ? `**${p.name}** has no planned finish yet.` : last && gap >= 0 ? `${what}, and **${p.name}** should finish on ${when(p.end_date)}: that leaves **${countOf(gap, "day")}**.` : `**${p.name}** should ${p.end_date < v.today ? "have finished" : "finish"} on ${when(p.end_date)}${p.end_date < v.today ? "" : `, ${countOf(daysBetween(v.today, p.end_date), "day")} from now`}.`;
  const lines = [use && `**What it would mean:** ${quoted(use.description || use.title)}`, use?.mitigation_plan && `**What is done about it:** ${quoted(use.mitigation_plan)}`, ...quotes.map(line)].filter(Boolean);
  return { answer: [room, "", lines.length ? bullets(lines) : `Nothing is written about a delay yet. The ${lowWords().manager} can say how firm the date is.`].join("\n"), kind: "if late", on: { project: p }, projects: [chip(p)], sources: [projectSource(p), use && page("Risk register", "risks"), ...quotes.map((x) => x.src)].filter(Boolean).slice(0, 4), followups: nextQuestions(v, p, use ? ["risks"] : []) };
}

// ── what happens on a day, or in a week ──
const PLAN = / (?:happen|happens|happening|takes place|place|planned|scheduled|due|going on|coming|comes|on|events?|event|agenda|calendar|plan|visits?|anything|something|what) /;
const OTHERS = / (?:tasks?|orders?|items?|deliver\w*|arrive\w*|released?|paid|payments?|posts?|posted|approved|finish\w*|start\w*|end|ends|late|overdue|budget|spent|spi|cpi|draft|write|report|changed|new|risks?|photos?|documents?|proposals?|sap|i|me|my|we do|focus|attention|how many|which projects?|cash|spend|deadlines?|milestones?) /;
const weekend = (today) => { const d = new Date(today + "T12:00:00Z").getUTCDay(); return addDays(today, (6 - d + 7) % 7); };
function spanOf(v, q) {
  const s = q.full, wk = / (this|the|next|coming|on the) weekend /.exec(s), p = q.period;
  if (wk && !/ \d/.test(s)) { const sat = addDays(weekend(v.today), wk[1] === "next" ? 7 : 0); return { from: sat, to: addDays(sat, 1), label: `on the weekend of ${when(sat)}` }; }
  const wd = !p && / (?:on|this|next|coming) (monday|tuesday|wednesday|thursday|friday|saturday|sunday) /.exec(s);
  if (wd) { const n = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"].indexOf(wd[1]), d = addDays(v.today, ((n - new Date(v.today + "T12:00:00Z").getUTCDay() + 7) % 7) || 7); return { from: d, to: d, label: `on ${capital(wd[1])}, ${when(d)}` }; }
  if (!p) return null;
  if (p.unit === "day" && / (?:around|about|near|close to|round) /.test(s)) return { from: addDays(p.from, -3), to: addDays(p.from, 3), label: `around ${when(p.from)}` };
  if (p.unit === "day" && / week (?:of|from|starting|beginning) /.test(s)) { const mon = addDays(p.from, -((new Date(p.from + "T12:00:00Z").getUTCDay() + 6) % 7)); return { from: mon, to: addDays(mon, 6), label: `in the week of ${when(mon)}` }; }
  if (p.unit === "day" && p.from !== p.to) return p;
  if (p.unit === "day" || p.unit === "week" || p.unit === "span" || p.unit === "month" || (p.from === v.today && p.to > v.today)) return daysBetween(p.from, p.to) <= 31 && (daysBetween(p.from, p.to) <= 14 || / (?:happens?|takes place|going on|happening) /.test(s)) ? p : null;
  return null;
}
/** Everything with a day in it, from the first of the span on: [{ from, to, p, text }]. */
function planned(v, pool, wide) {
  const out = [], ids = new Set(pool.map((p) => p.id));
  for (const p of pool) {
    const tasks = v.tasks(p.id).filter((t) => t.start_date || t.end_date);
    for (const t of tasks) {
      if (t.is_milestone || t.start_date === t.end_date) out.push({ from: t.end_date || t.start_date, to: t.end_date || t.start_date, p, text: lowerStart(t.name), first: true });
      else if (daysBetween(t.start_date, t.end_date) <= 3) out.push({ from: t.start_date, to: t.end_date, p, text: `${lowerStart(t.name)}, until ${when(t.end_date)}`, first: true });
      else { out.push({ from: t.start_date, to: t.start_date, p, text: `start of “${lowerStart(t.name)}”` }); if (Number(t.pct_complete) < 100) out.push({ from: t.end_date, to: t.end_date, p, text: `end of “${lowerStart(t.name)}”` }); }
    }
    if (p.workflow_stage !== "closed") { if (p.end_date && !tasks.some((t) => t.is_milestone && t.end_date === p.end_date)) out.push({ from: p.end_date, to: p.end_date, p, text: "planned finish", first: true }); if (v.approved(p) && p.start_date && !p.actual_start_date && !tasks.length) out.push({ from: p.start_date, to: p.start_date, p, text: "planned start" }); }
  }
  if (v.isPmo && wide) {
    for (const t of v.rows("pmo_tasks").filter((x) => !x.done && !x.removed && x.due_date)) out.push({ from: t.due_date, to: t.due_date, p: v.project(t.project_id), text: t.title, task: true });
  }
  if (v.isPmo) for (const t of v.rows("project_todos").filter((x) => !x.done && !x.removed && x.due_date && ids.has(x.project_id))) out.push({ from: t.due_date, to: t.due_date, p: v.project(t.project_id), text: `${v.project(t.project_id).name}: ${lowerStart(t.title)}`, task: true });
  return out.filter((e) => e.from);
}
/** The same from the words people wrote: one sentence for a day of a project. */
function written(v, pool, wide) {
  const out = [], add = (text, p, more) => { const all = sentences(String(text || "").replace(/^Update requested\s*/, "")); for (const [i, s0] of all.entries()) {
    // "It meets on 21 October." needs the sentence before it.
    const s = i && /^(?:It|He|She|They|This|That)\b/.test(s0) ? `${all[i - 1]} ${s0}` : s0; if (s !== s0 && !datesIn(s0, v.today).length) continue;
    for (const d of datesIn(s, v.today)) if (d.day) out.push({ from: d.from, to: d.to, p, quote: s, ...more });
    // "For the examinations from the 19th": the next such day after the post.
    for (const x of more.at ? s.matchAll(/\bthe (\d{1,2})(?:st|nd|rd|th)\b/g) : []) { const at = more.at.slice(0, 10), y = +at.slice(0, 4), m = +at.slice(5, 7) - 1, d = [iso(y, m, +x[1]), iso(y, m + 1, +x[1])].find((e) => e >= at); if (+x[1] < 29) out.push({ from: d, to: d, p, quote: s, ...more }); }
  } };
  for (const p of pool) {
    for (const c of v.posts(p.id)) add(c.body, p, { who: c.author_name, at: c.created_at });
    for (const d of v.items(p.id)) if (!v.arrived(d) && d.note) add(`${nameOf(d)}: ${d.note}`, p, {});
    for (const r of v.risks(p.id)) add(r.description, p, {});
    for (const a of v.documents(p.id)) { const r = v.reading(a.id); if (r && /minutes/i.test(r.doc_type || "")) add(r.summary, p, {}); }
  }
  if (wide) for (const p of v.past) for (const m of v.pastPosts(p.id)) add(m.body, p, { who: m.author_name, at: m.created_at, past: true });
  return out;
}
export function dayAhead(v, q) {
  const s = q.full; if (!PLAN.test(s) || OTHERS.test(s.replace(/ (?:my|our) projects /, " projects ")) || q.who || q.why || q.on.past || q.on.sap || q.on.supplier || (q.on.proposal && !q.on.project) || q.on.person || q.names.projects.length > 1) return null;
  const span = spanOf(v, q); if (!span) return null;
  const left = q.content.filter((x) => !q.named.project?.name.toLowerCase().includes(x) && !/^(?:happen\w*|takes?|place|planned|scheduled|due|coming|comes|events?|agenda|calendar|plan|visits?|weekend|week|around|near|close|round|mon|tues|wednes|thurs|fri|satur|sun\w*|\w+day|special|important|going|time|date|day|days|there|see|diary|programme|schedule|expect|expected|sites?|campus|university|projects?|portfolio)$/.test(x));
  // "The solar project": every project with that word in its name.
  const like = left.length ? v.projects.filter((x) => left.every((w) => x.name.toLowerCase().includes(w))) : []; if (left.length && !like.length) return null;
  const p = q.named.project || (like.length === 1 ? like[0] : null), site = q.named.site, wide = !p && !site && !like.length, pool = p ? [p] : like.length ? like : v.projects.filter((x) => !site || x.campus === site), one = span.from === span.to;
  // A day that is over: what the portal has kept of it.
  if (span.to >= v.today && / (?:happened|did|was|were|has|have|had) /.test(s)) return null;
  if (span.to < v.today) return changesStory(v, { project: p, since: span.from, until: span.to, label: span.label });
  const inside = (e) => e.from <= span.to && e.to >= span.from && e.to >= v.today, plan = planned(v, pool, wide), seen = new Set(), once = (k) => !seen.has(k) && seen.add(k);
  const list = plan.filter(inside).filter((e) => once(`${e.p?.id}|${e.from}|${e.text}`)), tasks = list.filter((e) => e.task), rest = list.filter((e) => !e.task);
  // A sentence somebody wrote about the day stands beside the plan, unless it says the same; one for each project and day.
  const plain = (e) => (/^The /.test(e.quote) ? 0 : /^(?:It|They|This|That|Yes|No|Please|I|We)\b/.test(e.quote) ? 2 : 1);
  for (const e of written(v, pool, wide).filter(inside).sort((a, b) => plain(a) - plain(b))) if (!rest.some((x) => x.p === e.p && (x.quote ? x.from === e.from && x.quote !== e.quote && !one : x.from === e.from && shares(x.text, e.quote))) && once(`${e.p.id}|${e.quote}`)) rest.push({ ...e, text: `${e.who ? `${e.who}: ` : ""}“${clip(quoted(e.quote), 170)}”` });
  const w = lowWords(), looked = listOf(["the work plans", "the planned finishes", ...(v.isPmo ? [`the tasks of the ${w.office}`] : []), "the notes at the items", "what people wrote"]), mine = v.isManager && wide ? " for your projects" : p ? ` for ${p.name}` : like.length ? ` for the projects with “${left.join(" ")}” in the name` : site ? ` for the projects at ${site}` : "", src = [page("Timeline & Schedule", "schedule"), page("Updates", "upd"), ...(tasks.length ? [page("PMO Workspace", "goals")] : [])];
  const next = plan.filter((e) => e.from > span.to && !e.task).sort((a, b) => a.from.localeCompare(b.from))[0];
  const more = [next && `What is planned on ${when(next.from)}?`, v.isManager ? "Which of my projects need attention?" : "Which projects need attention this week?"].filter(Boolean);
  if (!list.length && !rest.length) return { answer: `Nothing is planned${mine} ${span.label}. I looked through ${looked}.${next ? `\n\nThe next date after it is **${when(next.from)}**, ${next.p.name}: ${next.text}.` : ""}`, kind: "day ahead", projects: next ? [chip(next.p)] : [], sources: src, followups: more };
  // A day: line by project. A week: the ten that matter most, by day; the office's tasks stand together at the end.
  const weigh = (e) => (e.first ? 0 : e.quote ? 1 : 2), by = [...rest].sort((a, b) => weigh(a) - weigh(b)), shown = one ? by : by.slice(0, 10).sort((a, b) => a.from.localeCompare(b.from)), day = (e) => when(e.from < v.today ? v.today : e.from), groups = new Map();
  for (const e of shown) groups.set(one ? e.p.id : e, [...(groups.get(one ? e.p.id : e) || []), e]);
  const lines = [...groups.values()].map((g) => `${one ? "" : `**${day(g[0])}** · `}${one ? `**${g[0].p.name}:**` : `${g[0].p.name}:`} ${[g.filter((e) => !e.quote).map((e) => e.text).join("; "), g.filter((e) => e.quote).map((e) => e.text).join(" ")].filter(Boolean).join(". ")}`), due = tasks.sort((a, b) => a.from.localeCompare(b.from)).slice(0, one ? 6 : 4).map((e) => `${upperFirst(e.text)}${one ? "" : `, due ${day(e)}`}`);
  return { answer: [`This is planned${mine} ${span.label}:`, ...(lines.length ? ["", bullets(lines)] : []), ...(by.length > shown.length ? ["", `${by.length - shown.length} more ${by.length - shown.length === 1 ? "date is" : "dates are"} not shown.`] : []), ...(tasks.length ? ["", `**${upperFirst(wordFor(tasks.length))} ${tasks.length === 1 ? "task" : "tasks"} of the ${w.office}** ${tasks.length === 1 ? "is" : "are"} due${tasks.length > due.length ? ", the first ones" : ""}:`, "", bullets(due)] : [])].join("\n"),
    kind: "day ahead", projects: [...new Map(shown.filter((e) => !e.past).map((e) => [e.p.id, e.p])).values()].slice(0, 5).map(chip), sources: src, followups: more };
}

/** "When does the Vice Chancellor visit?": the sentence somebody wrote that holds these words and a day to come. */
export function dayOf(v, q) {
  const root = (x) => x.replace(/(?:ies|es|s)$/, ""), words = q.when && !q.on.past && !q.on.person ? q.content.map(root) : [];
  if (words.length < 2 || / (?:finish|planned|budget|approved|released|paid|arrive|po|order|late) /.test(q.full)) return null;
  const hit = written(v, q.on.project ? [q.on.project] : v.projects, false).filter((e) => e.from >= v.today && words.every((w) => new RegExp(`\\b${w}`, "i").test(e.quote))).sort((a, b) => a.from.localeCompare(b.from))[0];
  return hit ? { answer: `On **${when(hit.from)}**${hit.who ? `, as ${hit.who} wrote` : ""}: “${clip(quoted(hit.quote), 220)}”\n\nThat stands in the records of **${hit.p.name}**.`, kind: "a date in a text", on: { project: hit.p }, projects: [chip(hit.p)], sources: [projectSource(hit.p), ...(hit.who ? [page("Updates", "upd")] : [])], followups: [`What happens on ${when(hit.from)}?`, ...nextQuestions(v, hit.p)].slice(0, 3) } : null;
}
