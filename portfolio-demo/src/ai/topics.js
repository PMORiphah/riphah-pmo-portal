// Subjects the assistant answers itself, part 1: one project and what belongs to it (documents, photos, items, payments, change
// requests, what happened, why, how fast), people and sites, what needs attention, dates, gaps, lessons, the monthly report.
// Each subject: { id, pmo?, test(q, v) → true/false, tell(v, q) → { answer, projects, sources, followups, kind } or null }.
// null = not here: the register engine gets the question.
import { ASKS_ME, STAGE, addDays, bullets, clip, countOf, dayText, daysBetween, listOf, lowWords, money, quoted, share, sumOf, tableOf, upperFirst, when, wordFor } from "./say.js";
import { attention, holdUp, attentionStory, budgetLine, changesStory, chip, documentSource, documentStory, fileKind, groupStory, itemsLine, lowerStart, nextQuestions, page, pastChip, pastStory, percentDone, photoDay, photoSource, photoStory, projectSource, projectStory, said, sapStory, statusLine } from "./facts.js";
import { fileTitle, newest } from "./view.js";

/** The title a member of the office has, in words. */
export const TEAM = { head_pmo: "head of the PMO", manager_pmo: "manager of the PMO", deputy_pmo: "deputy manager of the PMO", exec_pmo: "executive in the PMO", po1: "executive in the PMO", po2: "projects officer in the PMO", mto1: "management trainee in the PMO", mto2: "management trainee in the PMO" };
export const teamOf = (v) => Object.entries(v.setting("team_config") || {}).filter(([k, m]) => TEAM[k] && m?.name).map(([key, m]) => ({ key, name: m.name, title: TEAM[key].replace("PMO", lowWords().office), desc: m.desc || "" }));
/** The projects a question is about when it names no single one: at a site, of a manager, or all. { pool, label } */
export function poolOf(v, on) {
  const w = lowWords();
  if (on.person) { const mine = v.capex.filter((p) => v.managerIds(p.id).includes(on.person.id)); return { pool: mine, label: `managed by ${on.person.name}` }; }
  if (on.site) return { pool: v.capex.filter((p) => p.campus === on.site), label: `at ${on.site}` };
  return { pool: v.capex, label: "", all: true, word: w.site };
}
const none = (v) => (v.isManager ? "You see your own projects only, and " : "");
/** Words of the question that are worth looking for in texts: "simulators", "warranty". */
const search = (q, skip = /^$/) => q.content.filter((x) => x.length > 2 && !skip.test(x));
const stem = (x) => x.replace(/(?:ies|es|s)$/, "").slice(0, Math.max(4, x.length - 2));
const holds = (text, words) => words.length > 0 && words.every((x) => new RegExp(`\\b${stem(x).replace(/[^a-z0-9]/g, "")}`, "i").test(text));

// ── one thing named and nothing else asked: its story ──
const story = {
  id: "story", test: (q, v) => q.only && (q.on.project || q.on.past || q.on.sap || q.on.person || q.on.supplier || q.on.site || q.on.proposal || q.on.po) && (!q.back || q.pronoun || q.picked) && !(q.on.site && / projects? /.test(q.full) && !/ (about|how|status|summary|overview|brief) /.test(q.full)),
  tell(v, q) {
    if (q.on.project && q.on.sap && q.hasAny(/ sap /)) return sapStory(v, q.on.sap);
    if (q.names.projects.length > 1) return null;                                   // two projects: the engine compares them
    if (q.on.project) return projectStory(v, q.on.project);
    if (q.on.past) return pastStory(v, q.on.past);
    if (q.on.person) return personStory(v, q.on.person);
    if (q.on.sap) return sapStory(v, q.on.sap);
    if (q.names.sites.length > 1) return null;
    if (q.on.site) { const { pool, label } = poolOf(v, q.on); return pool.length ? groupStory(v, pool, label) : { answer: `${upperFirst(`${none(v)}there is no project at ${q.on.site} this year.`)}`, kind: "standing" }; }
    return null;                                                                     // suppliers, proposals and orders: books.js
  },
};

// ── people ──
export function personStory(v, person) {
  const w = lowWords(), member = teamOf(v).find((m) => m.name === person.name), u = v.person(person.id), mine = v.capex.filter((p) => v.managerIds(p.id).includes(person.id)), inv = v.projects.filter((p) => p.portfolio === "investment" && v.managerIds(p.id).includes(person.id));
  const past = v.past.filter((p) => p.pm_user_id === person.id && p.status !== "closed"), all = [...mine, ...inv];
  if (member) {
    const open = v.isPmo ? v.rows("pmo_tasks").filter((t) => t.list === member.key && !t.done && !t.removed).sort((a, b) => String(a.due_date || "9").localeCompare(String(b.due_date || "9"))) : [], late = open.filter((t) => t.due_date && t.due_date < v.today);
    return { answer: [`**${member.name}** is ${member.title}.${member.desc ? ` ${member.desc}` : ""}`, ...(open.length ? ["", `${upperFirst(wordFor(open.length))} open ${open.length === 1 ? "task" : "tasks"}${late.length ? `, ${late.length} of them late` : ""}:`, bullets(open.slice(0, 5).map((t) => `${t.title}${t.due_date ? `, due ${when(t.due_date)}` : ""}`))] : [])].join("\n"),
      kind: "person", sources: [page("Team & About", "team"), ...(open.length ? [page("PMO Workspace", "goals")] : [])], followups: [...(v.isPmo ? ["Which tasks are late?", "Which purchase requests are still pending?"] : []), "Who is in the team?", "How do I contact the PMO?"].slice(0, 3) };
  }
  if (!all.length && !past.length) {
    if (v.isManager && person.id !== v.me.id) return { answer: `You see your own projects only, so there is nothing here about **${person.name}**.`, kind: "person", followups: ["Which of my projects need attention?", "Who is in the team?"], sources: [] };
    return { answer: `**${person.name}** ${u?.designation ? `is ${lowerStart(u.designation)}` : "uses the portal"} and manages no project this year.`, kind: "person", sources: [page("Team & About", "team")], followups: ["Who manages the most projects?", "Who is in the team?"] };
  }
  const you = person.id === v.me.id, sites = [...new Set(mine.map((p) => p.campus).filter(Boolean))], t = v.totals(mine), hot = attention(v, mine);
  const head = `${you ? "You manage" : `**${person.name}** manages`} ${countOf(all.length, "project")}${sites.length ? ` at ${listOf(sites)}` : ""}, ${money(sumOf(all, (p) => p.df_recommended_amount))} recommended by finance. ${t.approvedCount ? `${upperFirst(wordFor(t.approvedCount))} ${t.approvedCount === 1 ? "is" : "are"} approved, with ${money(t.released)} released so far.` : "None is approved yet."}`;
  const shown = [...mine].sort((a, b) => (v.approved(b) ? 1 : 0) - (v.approved(a) ? 1 : 0) || b.df_recommended_amount - a.df_recommended_amount).slice(0, 7);
  return { answer: [head, "", tableOf(["Project", "Stage", "Done", "Planned finish"], shown.map((p) => [p.name, STAGE[p.workflow_stage] || "—", v.approved(p) ? `${percentDone(p)}%` : "—", dayText(p.end_date)])), ...(all.length > shown.length ? ["", `${upperFirst(wordFor(all.length - shown.length))} more ${all.length - shown.length === 1 ? "is" : "are"} not shown.`] : []),
    ...(hot.length ? ["", `**Needs attention:** ${listOf(hot.slice(0, 3).map((x) => `${x.p.name} (${x.reasons[0].text})`))}.`] : ["", "Nothing of it is late or behind its plan."]), ...(past.length ? ["", `${countOf(past.length, "project")} of earlier years ${past.length === 1 ? "is" : "are"} still open: ${listOf(past.map((p) => p.name))}.`] : [])].join("\n"),
    kind: "person", projects: shown.slice(0, 6).map(chip), sources: [page("Project register", "proj"), ...(past.length ? [page("Open Past Projects", "past")] : [])],
    followups: [...(hot.length ? [`Tell me about ${hot[0].p.name}`] : [`Tell me about ${shown[0].name}`]), ...(you ? ["What is due in the next 30 days?", "What changed recently?"] : [`Which ${w.managers} have the most projects?`, `Which past projects does ${person.name} still have open?`])].slice(0, 3) };
}
const people = {
  id: "people", test: (q) => q.has(/ (team|colleague|colleagues|staff|contact|phone|email|address|office hours|reach|follows?|following|followed|looks after|look after|trainee|trainees|head of|in charge of the pmo) /) || (q.on.person && (q.who || q.hasAny(/ who is /))) || q.hasAny(/ who (?:is|are) (?:the )?(?:head|boss|director|executive|officer|officers|team)\b/) || (q.on.person && q.has(/ (projects?|manage|manages|managing|responsible|work|works|working|doing|busy) /) && !q.has(/ (task|tasks|pr|prs|goal|goals|achievement|achievements|largest|smallest|late|overdue|released|budget|risk|risks|past|earlier) /) && !q.howMany),
  tell(v, q) {
    const w = lowWords(), team = teamOf(v), c = v.setting("contact_info") || {};
    if (q.has(/ (contact|phone|email|address|office hours|reach|hours) /) && !q.has(/ (draft|write|send) /)) {
      if (q.on.person?.id) { const u = v.person(q.on.person.id); return { answer: `**${q.on.person.name}**${u?.designation ? `, ${lowerStart(u.designation)}` : ""}: ${u?.email || "no address in the portal"}${u?.phone ? `, ${u.phone}` : ""}. In a project, the card People Responsible shows the contact too.`, kind: "contact", sources: [page("Team & About", "team")], followups: [`What does ${q.on.person.name} manage?`, "How do I contact the PMO?"] }; }
      if (!c.email && !c.phone) return null;
      return { answer: [`You reach the ${w.office} here:`, "", bullets([c.email && `**E-mail:** ${c.email}`, c.phone && `**Phone:** ${c.phone}`, c.office && `**Office:** ${c.office}`, c.hours && `**Hours:** ${c.hours}`]), "", "These are sample details of the demo."].join("\n"), kind: "contact", sources: [page("Team & About", "team")], followups: ["Who is in the team?", "What does the PMO do?"] };
    }
    const at = q.on.site || (q.on.project && q.on.project.campus);
    if (q.has(/ (follows?|following|followed|looks after|look after) /) && at) {
      const viewers = Object.entries(v.setting("campus_viewers")?.viewers || {}).filter(([, sites]) => sites.includes(at)).map(([id]) => v.person(id)?.full_name).filter(Boolean), officers = team.filter((m) => new RegExp(at.split(" ")[0].replace(/s$/, ""), "i").test(m.desc)), managers = [...new Set(v.capex.filter((p) => p.campus === at).flatMap((p) => v.managers(p.id)))];
      const lines = [viewers.length && `${listOf(viewers.map((n) => `**${n}**`))} ${viewers.length === 1 ? "follows" : "follow"} every project at ${at}: they see all of them and can comment, without managing them.`, officers.length && `In the ${w.office}, ${listOf(officers.map((m) => `**${m.name}**`))} ${officers.length === 1 ? "looks" : "look"} after ${at}.`, managers.length && `The ${managers.length === 1 ? w.manager : w.managers} there ${managers.length === 1 ? "is" : "are"} ${listOf(managers)}.`].filter(Boolean);
      return { answer: lines.join("\n\n") || `Nobody is named for ${at} yet.`, kind: "people", sources: [page("Team & About", "team")], followups: [`Tell me about ${at}`, "Who is in the team?"] };
    }
    if (q.has(/ (team|colleague|colleagues|staff|trainee|trainees|officer|officers|head|boss|director|executive) /) && !q.on.person) {
      if (!team.length) return null;
      const one = q.has(/ (head|boss) /) ? team.filter((m) => m.key === "head_pmo") : q.has(/ trainees? /) ? team.filter((m) => /^mto/.test(m.key)) : [];
      if (one.length) return { answer: one.map((m) => `**${m.name}** is ${m.title}. ${m.desc}`).join("\n\n"), kind: "people", sources: [page("Team & About", "team")], followups: ["Who is in the team?", "How do I contact the PMO?"] };
      return { answer: [`The ${w.office} has ${countOf(team.length, "member")}:`, "", bullets(team.map((m) => `**${m.name}**, ${m.title}${m.desc ? `. ${m.desc}` : ""}`))].join("\n"), kind: "people", sources: [page("Team & About", "team")], followups: [...(v.isPmo ? [`What is ${team[Math.min(3, team.length - 1)].name} working on?`] : []), "How do I contact the PMO?", "Who manages the most projects?"].slice(0, 3) };
    }
    return q.on.person ? personStory(v, q.on.person) : null;
  },
};

// ── documents ──
const DOC_WORD = / (document|documents|file|files|pdd|pdds|charter|charters|quotation|quotations|quote|quotes|boq|drawing|drawings|layout|layouts|award|letter|letters|contract|contracts|agreement|warranty|warranties|specification|specifications|specs|scope|objective|objectives|purpose|guarantee|delivery period|payment terms|terms|minutes|bill of quantities|floor plan) /;
const DOC_KIND = [[/quot/, "Quotation"], [/pdd|charter|proposal|scope|objective|purpose/, "Proposal"], [/boq|bill of/, "Bill of quantities"], [/drawing|layout|floor plan/, "Drawing"], [/award|letter|contract|agreement/, "Letter"], [/minutes/, "Minutes"]];
const documents = {
  id: "documents", test: (q) => q.has(DOC_WORD) && !q.has(/ (without|no|missing|waiting|submitted|sent back|returned|rejected|draft|write|compose|reminder|how do|upload|add) /) && !q.howMany,
  tell(v, q) {
    const p = q.on.project, words = search(q, /^(document|file|pdd|charter|quotation|quote|boq|drawing|layout|award|letter|contract|agreement|scope|objective|purpose|proposal|minute|latest|newest|recent|say|says|read|content|contains?|inside|main|important|available|attached|list|open|bill|quantit|floor|plan|terms?|long|big|old|exactly|mention|mentioned|state|stated|written|stand|valid)s?$/);
    const files = p ? v.documents(p.id) : [], kind = DOC_KIND.find(([re]) => re.test(q.s))?.[1];
    // A fact that is written in a document: "how long is the warranty on the simulators?"
    const pool = (p ? files : v.projects.flatMap((x) => v.documents(x.id))).map((a) => ({ a, r: v.reading(a.id) })).filter((x) => x.r);
    if (words.length) {
      const facts = pool.flatMap(({ a, r }) => (r.facts || []).filter((f) => holds(`${f.label} ${f.value}`, words.filter((x) => !holds(`${a.file_name} ${r.title}`, [x])).length ? words.filter((x) => !holds(`${a.file_name} ${r.title}`, [x])) : words)).map((f) => ({ a, r, f })));
      if (facts.length) return { answer: [facts.length === 1 ? `**${facts[0].f.label}:** ${quoted(facts[0].f.value)}.` : `The documents say this about ${listOf(words)}:`, ...(facts.length === 1 ? ["", `It is in ${facts[0].r.title || fileTitle(facts[0].a.file_name)}${facts[0].f.page ? `, page ${facts[0].f.page}` : ""}.`] : ["", bullets(facts.slice(0, 6).map(({ a, r, f }) => `**${f.label}:** ${quoted(f.value)} (${r.title || fileTitle(a.file_name)}${f.page ? `, page ${f.page}` : ""})`))])].join("\n"),
        projects: [...new Set(facts.map((x) => x.a.project_id))].slice(0, 4).map((id) => v.project(id)).filter(Boolean).map(chip), sources: facts.slice(0, 4).map(({ a, r, f }) => documentSource(a, r, f.page)), kind: "documents", followups: nextQuestions(v, v.project(facts[0].a.project_id), ["documents"]) };
    }
    if (p) return documentStory(v, p, kind ? [kind.toLowerCase(), ...{ Proposal: ["pdd", "charter"], Drawing: ["layout", "plan"], "Bill of quantities": ["boq"], Letter: ["award", "contract"], Quotation: ["quot"], Minutes: ["minutes"] }[kind]] : []);
    if (q.on.past) return { answer: `The portal keeps the messages and the figures of **${q.on.past.name}**, but no documents: files belong to this year's projects.`, projects: [pastChip(q.on.past)], sources: [page("Open Past Projects", "past")], followups: [`Tell me about ${q.on.past.name}`], kind: "documents" };
    const { pool: list, label } = poolOf(v, q.on), all = list.flatMap((x) => v.documents(x.id)).filter((a) => !kind || fileKind(a.file_name) === kind).filter((a) => !words.length || holds(`${a.file_name} ${v.reading(a.id)?.title || ""} ${v.reading(a.id)?.summary || ""}`, words)).sort(newest("uploaded_at"));
    if (!all.length) return { answer: `${upperFirst(none(v))}${none(v) ? "there" : "There"} is no ${kind ? kind.toLowerCase() : "document"}${label ? ` ${label}` : ""} in the portal${words.length ? ` that mentions ${listOf(words)}` : ""}.`, kind: "documents", sources: [], followups: ["What do the latest documents say?", "Where do we stand overall?"] };
    const top = all.slice(0, 4), read = top.filter((a) => v.reading(a.id));
    return { answer: [`The newest ${kind ? kind.toLowerCase() + "s" : "documents"}${label ? ` ${label}` : ""}${words.length ? ` that mention ${listOf(words)}` : ""}:`, "", read.length ? bullets(top.map((a) => { const r = v.reading(a.id); return `**${r?.title || fileTitle(a.file_name).replace(/^PDD\s+/i, "")}** (${v.project(a.project_id)?.name}, ${when(a.uploaded_at)})${r?.summary ? `: ${quoted(clip(r.summary, 210))}` : ""}`; }))
      : tableOf(["Document", "Project", "Added"], all.slice(0, 7).map((a) => [`${fileKind(a.file_name)}: ${fileTitle(a.file_name).replace(/^(PDD|Quotation|BOQ)\s+/i, "")}`, v.project(a.project_id)?.name, when(a.uploaded_at)])), ...(all.length > top.length && read.length ? ["", `${countOf(all.length, "document")} in all.`] : [])].join("\n"),
      projects: [...new Set(top.map((a) => a.project_id))].map((id) => chip(v.project(id))), sources: top.map((a) => documentSource(a, v.reading(a.id), v.reading(a.id)?.facts?.[0]?.page)), kind: "documents", followups: [`What do the documents of ${v.project(top[0].project_id).name} say?`, "Show recent site photos", "What changed this week?"] };
  },
};

// ── site photos ──
const photos = {
  id: "photos", test: (q) => q.has(/ (photo|photos|picture|pictures|image|images|video|videos|gallery|look like|looks like|site visit|site visits|footage) /) && !q.has(/ (upload|add|how do) /),
  tell(v, q) {
    if (q.on.project) return photoStory(v, q.on.project);
    const { pool, label } = poolOf(v, q.on), span = q.period?.past && q.period.unit !== "recent" ? q.period : null, words = search(q, /^(photo|picture|image|video|gallery|look|like|site|visit|footage|recent|latest|newest|new|last)s?$/);
    const all = pool.flatMap((p) => v.photos(p.id)).map((a) => ({ a, c: v.caption(a.id), day: photoDay(a) })).filter((x) => (!span || (x.day >= span.from && x.day <= span.to)) && (!words.length || holds(`${x.a.file_name} ${x.c?.caption || ""} ${(x.c?.tags || []).join(" ")} ${x.c?.visible_work || ""}`, words))).sort((x, y) => y.day.localeCompare(x.day));
    if (!all.length) return { answer: `There ${words.length ? `is no site photo that shows ${listOf(words)}` : "are no site photos"}${label ? ` ${label}` : ""}${span ? ` ${span.label}` : ""}.`, kind: "photos", sources: [page("Gallery", "photowall")], followups: ["Show recent site photos", "What changed this week?"] };
    const count = new Set(all.map((x) => x.a.project_id)).size;
    return { answer: [`${countOf(all.length, "site photo")} of ${countOf(count, "project")}${label ? ` ${label}` : ""}${span ? ` ${span.label}` : ""}, the newest first:`, "", bullets(all.slice(0, 6).map((x) => `**${v.project(x.a.project_id).name}**, ${when(x.day)}: ${lowerStart(clip(x.c?.caption || fileTitle(x.a.file_name), 150)).replace(/\.$/, "")}.`)), "", "The Gallery shows them all."].join("\n"),
      projects: [...new Set(all.slice(0, 6).map((x) => x.a.project_id))].map((id) => chip(v.project(id))), sources: all.slice(0, 5).map((x) => photoSource(x.a)), kind: "photos", followups: [`Tell me about ${v.project(all[0].a.project_id).name}`, "What changed this week?", "Which projects need attention this week?"] };
  },
};

// ── what happened ──
const changes = {
  id: "changes", test: (q) => (q.has(/ (what|anything|something|whats) (?:is |has |have |s )?(?:new|changed|happened|happening|moved|going on)\b/) || q.has(/ (new|changed|happened|news|catch me up|whats new|activity|activities|recent changes|latest changes|latest updates|recent updates|latest news|update me) /)) && !q.has(/ (largest|smallest|budget changed|price|stage|stages|new (?:project|risk|proposal|order|task|achievement)s?|photo|photos|document|documents|sap|asked|request|requests|add|draft|write) /) && !q.hasAny(/ (request|requests|sap|ask|asked) /),
  tell(v, q) {
    const p = q.on.project, past = !p && q.on.past, span = q.period?.past ? q.period : q.period && q.period.from <= v.today && q.period.unit !== "next" ? { ...q.period, to: v.today } : null;
    const since = span?.from || addDays(v.today, p || past ? -30 : -7), label = span?.label || (p || past ? "in the last 30 days" : "in the last 7 days");
    if (p || past) return changesStory(v, { project: p, past, since, until: span?.to, label });
    const { pool, label: where, all } = poolOf(v, q.on), one = all ? v : { ...v, projects: pool };
    const r = changesStory(one, { since, until: span?.to, label: `${where ? where + " " : ""}${label}` });
    return r;
  },
};

// ── the items a project waits for ──
const ITEM_WORD = / (item|items|deliverable|deliverables|delivered|deliveries|delivery|arrive|arrives|arrived|arriving|outstanding|still to come|yet to come|come in|came in|received|receive) /;
const itemRow = (d, v) => [clip(d.revised_title || d.title, 80), d.revised_qty || d.qty ? `${Number(d.revised_qty || d.qty)} ${/^nos?\.?$/i.test(d.revised_unit || d.unit || "") ? "" : (d.revised_unit || d.unit || "").toLowerCase()}`.trim() : "—", v.arrived(d) ? `Arrived${d.status_date ? ` ${when(d.status_date)}` : ""}` : d.status === "ordered" ? "Ordered" : "Still to come"];
const items = {
  id: "items", test: (q, v) => (q.has(ITEM_WORD) && !q.who && !q.has(/ (order|orders|po|purchase|purchases|supplier|suppliers|vendor|inventory|sap|changed|budget|proposal|carry) /) && !q.on.supplier && !q.on.po) || (!q.has(/ (cost|budget|price|risk|risks) /) && q.content.length > 0 && q.content.length <= 3 && q.hasAny(/ (has|have|did|when|where|are|is|will) /) && itemHits(v, q).length > 0 && q.has(/ (here|come|there|yet|when|where|installed|ordered|site) /)),
  tell(v, q) {
    const p = q.on.project, words = search(q, /^(item|deliverable|deliver(ed|y|ies)|arriv(e|es|ed|ing)|outstanding|still|come|came|yet|receive|received|pending|late|status|list|wait|waiting|expected|due|installed|ordered|site)s?$/);
    const hits = words.length ? itemHits(v, q, words) : [];
    if (hits.length && hits.length <= 8 && (!p || hits.some((d) => d.project_id === p.id))) {
      const use = p ? hits.filter((d) => d.project_id === p.id) : hits, one = use.length === 1 && use[0];
      return { answer: one ? `**${upperFirst(clip(one.revised_title || one.title, 90))}** (${v.project(one.project_id).name}) ${v.arrived(one) ? `arrived${one.status_date ? ` on ${when(one.status_date)}` : ""}` : "has not arrived yet"}.${one.note ? ` The manager's note: “${quoted(one.note)}”` : ""}` : [`${upperFirst(wordFor(use.length))} items match:`, "", tableOf(["Item", "Project", "Status"], use.map((d) => [clip(d.revised_title || d.title, 80), v.project(d.project_id).name, itemRow(d, v)[2]]))].join("\n"),
        projects: [...new Set(use.map((d) => d.project_id))].slice(0, 5).map((id) => chip(v.project(id))), sources: [...new Set(use.map((d) => d.project_id))].slice(0, 4).map((id) => projectSource(v.project(id))), kind: "items", followups: nextQuestions(v, v.project(use[0].project_id), []) };
    }
    if (p) {
      const list = v.items(p.id), left = list.filter((d) => !v.arrived(d)), here = list.filter(v.arrived);
      if (!list.length) return { answer: `**${p.name}** has no list of items yet. It comes from the cost table of the proposal, or the ${lowWords().office} adds the items in the project, tab Deliverables.`, projects: [chip(p)], sources: [projectSource(p)], kind: "items", followups: nextQuestions(v, p, ["items"]) };
      const wantLeft = q.has(/ (still|outstanding|pending|waiting|yet|left|missing|not) /), wantHere = !wantLeft && q.has(/ (delivered|arrived|received|came) /), show = wantLeft ? left : wantHere ? here : list, notes = show.filter((d) => d.note);
      return { answer: [`**${p.name}:** ${itemsLine(v, p, wantLeft)}`, ...(show.length && !(wantLeft && show.length < 3 && !notes.length) ? ["", tableOf(["Item", "Quantity", "Status"], show.slice(0, 12).map((d) => itemRow(d, v)))] : []), ...(notes.length ? ["", ...notes.slice(0, 3).map((d) => `${upperFirst(clip(d.revised_title || d.title, 60))}: “${quoted(d.note)}”`)] : [])].join("\n"),
        projects: [chip(p)], sources: [projectSource(p)], kind: "items", followups: nextQuestions(v, p, ["items"]) };
    }
    const { pool, label } = poolOf(v, q.on), rows = pool.map((x) => ({ x, list: v.items(x.id) })).filter((r) => r.list.length).map((r) => ({ ...r, left: r.list.filter((d) => !v.arrived(d)) })), open = rows.filter((r) => r.left.length).sort((a, b) => b.left.length - a.left.length);
    if (!rows.length) return { answer: `${upperFirst(none(v))}${none(v) ? "no" : "No"} project${label ? ` ${label}` : ""} has a list of items yet.`, kind: "items", sources: [] };
    const all = sumOf(rows, (r) => r.list.length), left = sumOf(open, (r) => r.left.length);
    return { answer: [`**${left} of ${all} items** are still to arrive${label ? ` ${label}` : ""}, on ${countOf(open.length, "project")}:`, "", tableOf(["Project", "Arrived", "Still to come"], open.slice(0, 8).map((r) => [r.x.name, `${r.list.length - r.left.length} of ${r.list.length}`, listOf([...r.left.slice(0, 2).map((d) => lowerStart(clip(d.revised_title || d.title, 45))), ...(r.left.length > 2 ? [`${r.left.length - 2} more`] : [])])]))].join("\n"),
      projects: open.slice(0, 6).map((r) => chip(r.x)), sources: [page("Deliverables of the projects", "proj")], kind: "items", followups: open.length ? [`What is still to arrive on ${open[0].x.name}?`, ...(v.isPmo ? ["Which orders have not arrived?"] : []), "Which projects need attention this week?"] : ["Where do we stand overall?"] };
  },
};
function itemHits(v, q, words = q.content) { const use = words.filter((x) => x.length > 2); return use.length ? v.projects.flatMap((p) => v.items(p.id)).filter((d) => holds(d.revised_title || d.title || "", use)) : []; }

// ── change requests ──
const pcrs = {
  id: "pcr", test: (q) => q.has(/ (change request|change requests|pcr|pcrs|scope change|scope changes|changed scope|extra budget|additional budget|additional cost|budget increase|budget increases) /),
  tell(v, q) {
    const read = v.rows("project_pcrs").slice().sort(newest("pcr_date")), marked = v.projects.filter((p) => p.pcr && !read.some((r) => r.project_id === p.id)), p = q.on.project;
    if (p) {
      const mine = read.filter((r) => r.project_id === p.id), r = mine[0];
      if (!r) return { answer: p.pcr ? `**${p.name}** is marked as a change request, but its document has not been read yet.` : `**${p.name}** has no change request. Its budget is ${budgetLine(v, p)}.`, projects: [chip(p)], sources: [projectSource(p)], kind: "pcr", followups: nextQuestions(v, p, []) };
      const add = Number(r.additional_cost) || 0;
      return { answer: [`The change request of **${p.name}**${r.pcr_date ? ` of ${when(r.pcr_date)}` : ""}${r.change_name ? `, “${r.change_name}”,` : ""} takes the budget from ${money(r.baseline_cost)} to **${money(r.revised_cost)}**${add ? `, ${money(add)} more (${share(add, r.baseline_cost)})` : ""}.`, "", bullets([r.problem && `**Why:** ${clip(quoted(r.problem), 220)}`, r.description && `**What changes:** ${clip(quoted(r.description), 240)}`, r.impact && `**Effect:** ${clip(quoted(r.impact), 200)}`, r.finish_date && `**New finish:** ${dayText(r.finish_date)}`, !r.confirmed && "**Not confirmed yet:** the figures were read from the document and wait for a check"]), ...(mine.length > 1 ? ["", `There ${mine.length === 2 ? "is one more change request" : `are ${mine.length - 1} more change requests`} on this project.`] : [])].join("\n"),
        projects: [chip(p)], sources: [projectSource(p), ...(r.attachment_id ? [documentSource({ id: r.attachment_id, project_id: p.id, file_name: r.file_name || "Change request" }, { title: r.pcr_label || "Change request" })] : [])], kind: "pcr", followups: nextQuestions(v, p, []) };
    }
    if (!read.length && !marked.length) return { answer: `${upperFirst(none(v))}${none(v) ? "no" : "No"} project has a change request this year.`, kind: "pcr", sources: [page("Project register", "proj")], followups: ["Which projects are over budget?", "What changed this week?"] };
    const extra = sumOf(read, (r) => r.additional_cost), KIND = { scope: "scope", budget: "budget", deliverable: "items", schedule: "dates", time: "dates" }, open = read.filter((r) => !r.confirmed), scope = read.filter((r) => [].concat(r.change_types || []).includes("scope")), rows = read.map((r) => [`${v.project(r.project_id)?.name || "—"}${r.confirmed ? "" : " (not confirmed)"}`, `${r.change_name || "—"}${[].concat(r.change_types || []).length ? ` (${[...new Set([].concat(r.change_types).map((t) => KIND[t] || t))].join(", ")})` : ""}`, Number(r.additional_cost) ? money(r.additional_cost) : "Nothing", money(r.revised_cost)]);
    return { answer: [`**${countOf(read.length + marked.length, "project")}** ${read.length + marked.length === 1 ? "has" : "have"} a change request${extra ? `, together ${money(extra)} on top of the first budgets` : ""}.${scope.length && scope.length < read.length ? ` ${upperFirst(wordFor(scope.length))} of them ${scope.length === 1 ? "changes" : "change"} the scope.` : ""}${open.length ? ` ${upperFirst(wordFor(open.length))} ${open.length === 1 ? "is" : "are"} not confirmed yet.` : ""}`, ...(rows.length ? ["", tableOf(["Project", "What changes", "Added", "New budget"], rows)] : []), ...(marked.length ? ["", `Marked, document not read yet: ${listOf(marked.map((x) => x.name))}.`] : [])].join("\n"),
      projects: [...read.map((r) => v.project(r.project_id)), ...marked].filter(Boolean).slice(0, 6).map(chip), sources: [page("Change requests", "proj")], kind: "pcr", followups: [`Why did the budget of ${v.project(read[0]?.project_id)?.name || marked[0].name} change?`, "Which projects are over budget?", "What changed this week?"] };
  },
};

// ── payments ──
/** What a payment was for, without the project's own name: "running bill 3 against the order". */
const paidFor = (m, name) => { const t = String(m.particulars || "").replace(name || "\u0000", "").replace(/[\s,;:–-]+$/, "").trim(); return t ? lowerStart(t) : ""; };
const payments = {
  /** Who received the most: the projects of the dashboard, so that the figures agree with its card; the investments are named apart. */
  id: "payments", test: (q) => q.hasAny(/ who (received|got|earned) (the )?(most|largest|biggest)\b/) || (q.has(/ (payment|payments|payee|payees|paid|invoice|invoices|tax|taxes) /) && (q.who || q.has(/ (last|latest|newest|recent|largest|biggest|smallest|first|list|each|every|payee|payees|tax|taxes|invoice|invoices|to whom|history) /) || q.on.supplier || (q.period && q.period.past) || (q.on.project && q.has(/ (payments|invoices) /)))) && !q.has(/ (not paid|unpaid|remaining|left|carry|how do|add|by (?:month|site|manager|project)|past|earlier|order|orders|draft|pending|outstanding) /) && !q.howMany,
  tell(v, q) {
    const net = (m) => Number(m.net ?? m.gross) || 0, p = q.on.project, s = q.on.supplier, span = q.period?.past || (q.period?.begun && q.period.unit !== "year") ? q.period : null, { pool, label } = poolOf(v, q.on);
    const from = p ? [p] : q.on.site || q.on.person ? pool : v.projects, all = from.flatMap((x) => v.payments(x.id)).filter((m) => (!s || m.payee === s) && (!span || (m.paid_on >= span.from && m.paid_on <= span.to))).sort(newest("paid_on"));
    const subject = [p && `on **${p.name}**`, s && `to **${s}**`, label, span && span.label].filter(Boolean).join(" ");
    if (!all.length) {
      const total = p ? Number(p.payments_made) || 0 : 0;
      return { answer: total ? `${money(total)} has been paid on **${p.name}**; the single payments are not listed.` : `Nothing has been paid ${subject || "yet"}.`, projects: p ? [chip(p)] : [], sources: p ? [projectSource(p)] : [page("Payment record", "")], kind: "payments", followups: p ? nextQuestions(v, p, ["payments"]) : ["How much has been paid in total?", "Who received the most?"] };
    }
    // As on the dashboard: the capital projects. What the investment projects were paid is named below, never mixed in.
    const apart = p || s || q.has(/ investments? /) ? [] : all.filter((m) => v.project(m.project_id)?.portfolio === "investment");
    if (apart.length && apart.length < all.length) { const r = payments.tell({ ...v, payments: (id) => (v.project(id)?.portfolio === "investment" ? [] : v.payments(id)) }, q); return { ...r, answer: `${r.answer}\n\nThe ${countOf(apart.length, "payment")} of the investment projects ${apart.length === 1 ? "is" : "are"} not counted here: ${money(sumOf(apart, net))}.` }; }
    const total = sumOf(all, net), tax = sumOf(all, (m) => m.tax), most = [...all].sort((a, b) => net(b) - net(a)), byPayee = [...all.reduce((m, x) => m.set(x.payee, (m.get(x.payee) || 0) + net(x)), new Map())].sort((a, b) => b[1] - a[1]);
    const chips = [...new Set(all.map((m) => m.project_id))].slice(0, 6).map((id) => chip(v.project(id))), src = p ? [projectSource(p)] : [page("Payment record", v.isManager ? "" : "cmd")];
    if (q.has(/ (largest|biggest|highest|smallest) /) && q.has(/ (payment|payments|invoice|invoices) /)) { const list = q.has(/ smallest /) ? most.slice().reverse() : most, n = q.limit || (q.has(/ payments /) ? 5 : 1); if (n === 1) { const m = list[0]; return { answer: `The ${q.has(/ smallest /) ? "smallest" : "largest"} payment ${subject} is **${money(net(m))}** to ${m.payee} on ${when(m.paid_on)}${p ? "" : `, for ${v.project(m.project_id).name}`}${paidFor(m, v.project(m.project_id).name) ? `: ${paidFor(m, v.project(m.project_id).name)}` : ""}.`.replace(/ {2,}/g, " "), projects: [chip(v.project(m.project_id))], sources: src, kind: "payments", followups: ["Who received the most?", "List the last payments"] }; } }
    if (q.has(/ (last(?! (?:week|month|quarter|year|financial|fiscal) )|latest|newest|recent) /) && !q.limit && q.has(/ (payment|paid|invoice) /) && !q.has(/ payments /)) { const m = all[0]; return { answer: `The last payment ${subject} was **${money(net(m))}** to ${m.payee} on ${when(m.paid_on)}${p ? "" : `, for ${v.project(m.project_id).name}`}.`.replace(/ {2,}/g, " "), projects: [chip(v.project(m.project_id))], sources: src, kind: "payments", followups: ["List the last payments", "Who received the most?"] }; }
    if (q.has(/ (tax|taxes) /)) return { answer: `${money(tax)} of tax was kept back on ${countOf(all.length, "payment")} ${subject}: ${money(sumOf(all, (m) => m.gross))} gross, ${money(total)} paid out.`.replace(/ {2,}/g, " "), projects: chips, sources: src, kind: "payments", followups: ["Who received the most?", "List the last payments"] };
    if (!p && !s && (q.who || q.has(/ (payee|payees|most) /))) return { answer: [`**${byPayee[0][0]}** received the most${subject ? ` ${subject}` : ""}: ${money(byPayee[0][1])} of ${money(total)}.`, "", tableOf(["Paid to", "Payments", "Amount"], byPayee.slice(0, q.limit || 6).map(([n, a]) => [n, String(all.filter((m) => m.payee === n).length), money(a)]))].join("\n"), projects: chips, sources: src, kind: "payments", followups: [`What was paid to ${byPayee[0][0]}?`, "What was the largest payment?", ...(v.isPmo ? ["Which suppliers have the most orders?"] : [])] };
    const list = (q.has(/ (largest|biggest|highest) /) ? most : all).slice(0, q.limit || 8);
    return { answer: [`**${money(total)}** was paid ${subject}${subject ? " " : ""}in ${countOf(all.length, "payment")}${tax ? `, after ${money(tax)} of tax` : ""}.`, "", tableOf(p || s ? ["Date", s ? "Project" : "Paid to", "For", "Amount"] : ["Date", "Project", "Paid to", "Amount"], list.map((m) => (p || s ? [when(m.paid_on), s ? v.project(m.project_id).name : m.payee, clip(upperFirst(paidFor(m, v.project(m.project_id).name)) || "—", 60), money(net(m))] : [when(m.paid_on), v.project(m.project_id).name, m.payee, money(net(m))]))), ...(all.length > list.length ? ["", `These are the ${list.length} ${q.has(/ (largest|biggest) /) ? "largest" : "newest"}.`] : [])].join("\n"),
      projects: chips, sources: src, kind: "payments", followups: p ? nextQuestions(v, p, ["payments"]) : ["Who received the most?", "What was the largest payment?", "How much has been released and not yet paid?"] };
  },
};

// ── why, and how fast ──
const OVER = / (?:over|above|beyond|exceed\w*|out of|outside)(?: \w+){0,2} budget | over ?(?:spent|spend|spending|budget|run|running) | (?:too|so|very) (?:much|expensive|costly|high) | (?:expensive|costly|costing more|more expensive) | costs? (?:is |are )?(?:ahead|above|over|too high|higher)/;
const changeLine = (r) => `“${r.change_name}” ${Number(r.additional_cost) || Number(r.revised_cost) > Number(r.baseline_cost) ? `would take the budget from ${money(r.baseline_cost)} to ${money(r.revised_cost)}` : `leaves the budget at ${money(r.revised_cost)}`}${r.confirmed ? "" : "; it is not confirmed yet"}.`.replace(r.confirmed ? "would take" : "\u0000", "took");
/** Why one project is over its budget: what is spent against what the work is worth, the written reason, then a change request. */
function costWhy(v, p, change) {
  const m = v.metrics(p.id), cost = Number(p.actual_cost) || 0, worth = Number(m.earned_value) || 0, base = { projects: [chip(p)], sources: [projectSource(p)], kind: "why", followups: nextQuestions(v, p, []) };
  const second = change ? ["", `**${v.over(p) ? "On top of that there is a change request" : "There is a change request"}** of ${when(change.pcr_date)}: ${changeLine(change)}${v.over(p) && !change.confirmed ? " It is not part of the figures above." : ""}`] : [];
  if (!v.approved(p)) return { ...base, answer: `**${p.name}** has no approved budget yet, so it cannot be over it. Finance recommends ${money(p.df_recommended_amount)}.` };
  if (!v.over(p)) return { ...base, answer: [`**${p.name}** is not over its budget. ${cost ? `${money(cost)} is spent for work worth ${money(worth)}${m.cpi != null ? `, a CPI of ${m.cpi}` : ""}, and the approved budget is ${money(p.bac)}.` : `No cost is recorded yet; the approved budget is ${money(p.bac)}.`}`, ...second].join("\n") };
  const why = (v.brief(p.id)?.attention || []).find((a) => /\bcosts?\b|spent/i.test(a.text))?.why, left = v.items(p.id).filter((d) => !v.arrived(d)), here = v.items(p.id).filter(v.arrived);
  return { ...base, answer: [`**${p.name}** has spent ${money(cost)} for work worth ${money(worth)}: **${money(cost - worth)}** more than planned for the ${percentDone(p)}% that is done${m.cpi != null ? `, a CPI of ${m.cpi}` : ""}.`, "", `**The reason:** ${why ? quoted(why) : here.length && left.length ? `the portal keeps no written reason. ${listOf(here.slice(0, 3).map((d) => lowerStart(clip(d.revised_title || d.title, 50))))} ${here.length === 1 ? "has" : "have"} arrived and count${here.length === 1 ? "s" : ""} in the cost; ${listOf(left.slice(0, 3).map((d) => lowerStart(clip(d.revised_title || d.title, 50))))} ${left.length === 1 ? "is" : "are"} still to come.`.replace(/\. (\w)/, (x, c) => `. ${c.toUpperCase()}`) : "the portal keeps no written reason."} ${cost <= Number(p.bac) ? `The whole approved budget of ${money(p.bac)} is not used up.` : `The approved budget of ${money(p.bac)} is used up.`}`, ...second].join("\n") };
}
const why = {
  id: "why", test: (q) => q.why && !!q.on.project && !q.has(/ (cpi|spi|risk|risks|important|need|needed) /),
  tell(v, q) {
    const p = q.on.project, change = v.changes(p.id)[0], post = v.posts(p.id).find((c) => c.author_role === "project_manager") || v.posts(p.id)[0], risk = v.risks(p.id)[0], left = v.items(p.id).filter((d) => !v.arrived(d)), notes = left.filter((d) => d.note);
    if (OVER.test(q.full)) return costWhy(v, p, change);
    if (q.has(/ (budget|cost|money|more|increase|increased|change|changed|higher) /) && change) return pcrs.tell(v, { ...q, has: q.has });
    const slow = v.running(p) && (v.late(p) || v.behind(p)), facts = [slow && `**What holds it up:** ${holdUp(v, p)}`, post && !(slow && holdUp(v, p).startsWith(post.author_name)) && `**The latest word from ${post.author_name}** (${when(post.created_at)}): “${said(post, 260)}”`, risk && `**The most serious open risk** is ${risk.severity}: ${lowerStart(risk.title)}.${risk.mitigation_plan ? ` What is done about it: ${lowerStart(clip(quoted(risk.mitigation_plan), 160))}` : ""}`, change && `**A change request${change.confirmed ? "" : " is open"}** (${when(change.pcr_date)}): ${changeLine(change)}`, !slow && left.length && v.approved(p) && `**Still to arrive:** ${listOf([...left.slice(0, 3).map((d) => lowerStart(clip(d.revised_title || d.title, 60))), ...(left.length > 3 ? [`${left.length - 3} more`] : [])])}.${notes[0] ? ` Note: “${quoted(notes[0].note)}”` : ""}`].filter(Boolean);
    const good = v.approved(p) && !v.late(p) && !v.behind(p) && !v.over(p);
    return { answer: [statusLine(v, p), "", facts.length ? `${good ? "Nothing points to a delay. This is what the portal holds:" : "This is what the portal holds:"}` : "The portal holds no post, risk or note that explains it.", ...(facts.length ? ["", bullets(facts)] : [])].join("\n"), projects: [chip(p)], sources: [projectSource(p), post && page("Updates", "upd"), risk && page("Risk register", "risks")].filter(Boolean), kind: "why", followups: [`When will ${p.name} finish at this pace?`, ...nextQuestions(v, p, ["story", "risks", "changes"])].slice(0, 3) };
  },
};
const pace = {
  id: "pace", test: (q) => !!q.on.project && (q.has(/ (pace|this rate|this speed|forecast|forecasted|predict|predicted|estimate|estimated|realistic|realistically) /) || (q.has(/ (finish|finished|complete|completed|end|ready|done) /) && q.hasAny(/ (will|would|really|actually|likely|probably|expect|expected) /) && !q.has(/ (planned|plan) /))),
  tell(v, q) {
    const p = q.on.project, done = percentDone(p), start = p.actual_start_date || p.start_date;
    const base = { projects: [chip(p)], sources: [projectSource(p), page("Timeline & Schedule", v.isManager ? "schedule" : "schedule")], kind: "pace", followups: [`Why is ${p.name} ${v.late(p) ? "late" : "behind its plan"}?`, ...nextQuestions(v, p, ["story"])].slice(0, 3) };
    if (p.workflow_stage === "closed") return { ...base, answer: statusLine(v, p), followups: nextQuestions(v, p, []) };
    if (!v.approved(p) || !start || start > v.today) return { ...base, answer: `**${p.name}** has not started, so there is no pace to go by. ${p.end_date ? `Its planned finish is ${dayText(p.end_date)}` : "It has no planned finish yet"}${v.approved(p) ? "" : `, and it is at ${(STAGE[p.workflow_stage] || "review").toLowerCase()} now`}.`, followups: nextQuestions(v, p, ["story"]) };
    const gone = Math.max(1, daysBetween(start, v.today));
    if (p.pct_complete == null) return { ...base, answer: `Your list does not say how far **${p.name}** is, so there is no pace to go by.${p.end_date ? ` The planned finish is ${dayText(p.end_date)}.` : ""}` };
    if (!done) return { ...base, answer: `**${p.name}** started on ${when(start)} and no progress has been reported, so there is no pace to go by. The planned finish is ${dayText(p.end_date)}.` };
    const finish = addDays(v.today, Math.round((gone / done) * (100 - done))), over = p.end_date ? daysBetween(p.end_date, finish) : null;
    return { ...base, answer: `**${p.name}** did ${done}% in ${countOf(gone, "day")}. At that pace the work would finish around **${dayText(finish)}**${over == null ? "" : over > 3 ? `, ${countOf(over, "day")} after the planned finish of ${dayText(p.end_date)}` : over < -3 ? `, ${countOf(-over, "day")} before the planned finish of ${dayText(p.end_date)}` : ", as planned"}.\n\nThis is a straight line drawn through the progress so far, not a promise by the ${lowWords().manager}: deliveries and testing seldom move evenly.` };
  },
};

// ── what to look at ──
const attentionTopic = {
  id: "attention", test: (q) => q.has(/ (attention|worry|worries|worried|worrying|concern|concerns|concerned|trouble|troubled|problem|problems|focus|look at first|critical projects|watch|watchlist|at risk|urgent|red flags|bottleneck|bottlenecks|fire|fires|wrong|struggling|unhealthy|matter most|matters most) /) && !q.has(/ (wrong answer|risk register|proposal|proposals|order|orders|supplier|suppliers|past|sap|task|tasks) /) && !q.on.project && !q.on.past && !q.on.sap,
  tell(v, q) { const { pool, label } = poolOf(v, q.on); return attentionStory(v, pool, label); },
};
const myDay = {
  id: "day", test: (q) => q.has(/ (what|anything) .*(do|does) .*(today|now|next|first|week) |  ?(my day|my tasks|my work|my to do|todo list|to do list|waiting for me|wait for me|waits for me|waiting on me|on my desk|on my plate|my agenda|need to do|have to do|should i do|should i start|start with) /) || / (what should i do|what do i have to do|what do i need to do|what is waiting for me|what waits for me|what is on my (desk|plate)|where (?:should|do) i start|my day|my tasks|what next|what is next|priorities today|today priorities|what do you need from me|what do you want from me) /.test(q.full) || (ASKS_ME.test(q.full) && !q.on.project),
  tell(v, q) {
    if (v.isSenior && ASKS_ME.test(q.full)) return { answer: `No request waits for you. The ${lowWords().office} asks the ${lowWords().managers} for updates; what needs a decision of senior management are the projects at management review.`, kind: "day", projects: [], sources: [page("Updates", "upd")], followups: ["Which projects are at management review?", "Which update requests are not answered yet?"] };
    const hot = attention(v, v.capex), lines = [], src = [], next = [], chips = [];
    if (v.isPmo) {
      const waiting = v.rows("epdd_pdds").filter((d) => d.queue === "manage" && !d.removed_at), tasks = v.rows("pmo_tasks").filter((t) => t.list === "pmo_todo" && !t.done && !t.removed), due = tasks.filter((t) => t.due_date && t.due_date <= addDays(v.today, 2)), prs = v.rows("pmo_tasks").filter((t) => t.list === "pending_pr" && !t.done && !t.removed).sort((a, b) => a.created_at.localeCompare(b.created_at)), asked = v.capex.filter((p) => v.waiting(p.id));
      if (waiting.length) { lines.push(`**${countOf(waiting.length, "proposal")} for your decision:** ${listOf(waiting.slice(0, 3).map((d) => d.project_name))}.`); src.push(page("PMO Review", "review")); next.push("Which proposals are waiting for a decision?"); }
      if (due.length) { lines.push(`**${countOf(due.length, "task")} due now:** ${listOf(due.slice(0, 3).map((t) => `${lowerStart(t.title)}${t.due_date < v.today ? ` (since ${when(t.due_date)})` : ""}`))}.`); src.push(page("PMO Workspace", "goals")); }
      if (hot.length) { lines.push(`**${countOf(hot.length, "project")} to look at,** first ${hot[0].p.name}: ${hot[0].reasons[0].text}.`); src.push(page("Project register", "proj")); next.push(`Tell me about ${hot[0].p.name}`); chips.push(...hot.slice(0, 3).map((x) => chip(x.p))); }
      if (prs.length) { lines.push(`**${countOf(prs.length, "pending purchase")},** the oldest for ${countOf(daysBetween(prs[0].created_at, v.today), "day")}: ${prs[0].title}.`); next.push("Which purchase requests are still pending?"); }
      if (asked.length) lines.push(`**${countOf(asked.length, "update")} asked for and not sent yet:** ${listOf(asked.map((p) => p.name))}.`);
    } else if (v.isManager) {
      const asked = v.capex.filter((p) => v.waiting(p.id)), soon = v.capex.filter((p) => v.running(p) && p.end_date && p.end_date >= v.today && daysBetween(v.today, p.end_date) <= 45), pastAsked = v.past.filter((p) => p.status !== "closed" && p.status_pending_since), left = v.capex.filter((p) => v.running(p)).map((p) => ({ p, n: v.items(p.id).filter((d) => !v.arrived(d)).length })).filter((x) => x.n);
      if (asked.length) { lines.push(`**The ${lowWords().office} asked for an update** on ${listOf(asked.map((p) => `${p.name} (${when(v.waiting(p.id))})`))}. The form is in the project's thread on Updates.`); src.push(page("Updates", "upd")); }
      if (pastAsked.length) { lines.push(`**A status is asked for** on ${listOf(pastAsked.map((p) => `${p.name} (${when(p.status_pending_since)})`))}, on Open Past Projects.`); src.push(page("Open Past Projects", "past")); }
      if (hot.length) { lines.push(`**Needs attention:** ${listOf(hot.slice(0, 3).map((x) => `${x.p.name}, ${x.reasons[0].text}`))}.`); src.push(page("Project register", "proj")); next.push(`Tell me about ${hot[0].p.name}`); chips.push(...hot.slice(0, 3).map((x) => chip(x.p))); }
      if (soon.length) lines.push(`**Due soon:** ${listOf(soon.map((p) => `${p.name} on ${when(p.end_date)}, ${percentDone(p)}% complete`))}.`);
      if (left.length) { lines.push(`**Still to arrive:** ${listOf(left.slice(0, 3).map((x) => `${countOf(x.n, "item")} for ${x.p.name}`))}. Tick them in the project, tab Deliverables, when they come.`); next.push(`What is still to arrive on ${left[0].p.name}?`); }
      next.push("How do I answer an update request?");
    } else return attentionStory(v, v.capex, "");
    // "Did anyone ask me for an update?": say so when nobody did.
    if (v.isManager && ASKS_ME.test(q.full) && !lines.some((l) => / asked for /.test(l))) return { answer: `Nobody waits for an answer from you: no request of the ${lowWords().office} is open.${hot.length ? `\n\nWhat may still need you: ${listOf(hot.slice(0, 3).map((x) => `${x.p.name}, ${x.reasons[0].text}`))}.` : ""}`, kind: "day", sources: [page("Updates", "upd")], projects: hot.slice(0, 3).map((x) => chip(x.p)), followups: ["What do I have to do today?", "What changed this week?"] };
    if (!lines.length) return { answer: "Nothing waits for you today: no request is open, nothing is late and nothing is due.", kind: "day", sources: [], followups: ["Where do we stand overall?", "What changed this week?"] };
    return { answer: [`${v.isPmo ? "This is what I would look at first today" : "This is what waits for you"}:`, "", lines.map((l, i) => `${i + 1}. ${l}`).join("\n")].join("\n"), projects: chips, sources: src, kind: "day", followups: [...new Set([...next, "What changed this week?"])].slice(0, 3) };
  },
};
const standing = {
  id: "standing", test: (q) => !q.on.project && !q.on.past && !q.on.sap && (q.hasAny(/ (where do (?:we|i) stand|where are we|how are we doing|how is it going|how are things|how is everything|how do we do|big picture|state of (?:the )?(?:portfolio|projects|things|play)|status of (?:the |all |our |my )?(?:portfolio|projects)|(?:portfolio|overall|executive|management|board|quick|short|general) (?:summary|overview|status|picture|report)|give me (?:a |an |the )?(?:quick |short |brief )?(?:summary|overview|numbers|figures|picture)|summari[sz]e (?:the |all |our |my )?(?:portfolio|projects|everything)|overview of (?:the |all |our |my )?(?:portfolio|projects|everything)|summary of (?:the |all |our |my )?(?:portfolio|projects|everything)|how is (?:the|our|my) (?:portfolio|programme|program)|how are (?:the|our|my) projects|show me everything|the numbers|brief me|key figures|main figures|dashboard) /) || (q.has(/ (summary|overview|briefing) /) && q.content.length === 0)) && !q.has(/ (draft|write|compose|email|proposal|proposals|inventory|benefit|benefits|achievement|achievements|cash|risk|risks) /),
  tell(v, q) { const { pool, label } = poolOf(v, q.on); return pool.length ? groupStory(v, pool, label) : null; },
};

// ── dates ahead ──
const deadlines = {
  id: "deadlines", test: (q) => !q.on.project && !q.on.past && (q.has(/ (upcoming|coming up|next (?:deadline|deadlines|milestone|milestones|finish|finishes|start|starts)|deadlines|milestones|what is next) /) || (q.has(/ (deadline|milestone|starts? next|next to start|start next|finish next|finishes next|next to finish) /) && !q.period)) && !q.has(/ (passed|missed|late|overdue|task|tasks|past) /),
  tell(v, q) {
    const { pool, label } = poolOf(v, q.on), until = q.period && !q.period.past ? q.period.to : null, want = q.has(/ start(?:s|ing)? /) ? "start" : q.has(/ finish(?:es)?|deadline|deadlines /) ? "end" : "";
    const rows = pool.filter((p) => p.workflow_stage !== "closed").flatMap((p) => [want !== "start" && p.end_date && p.end_date >= v.today && { p, day: p.end_date, what: "Planned finish", now: v.approved(p) ? `${percentDone(p)}% complete` : (STAGE[p.workflow_stage] || "").toLowerCase() }, want !== "end" && p.start_date && p.start_date > v.today && { p, day: p.start_date, what: "Planned start", now: (STAGE[p.workflow_stage] || "").toLowerCase() }]).filter((r) => r && (!until || r.day <= until)).sort((a, b) => a.day.localeCompare(b.day));
    if (!rows.length) return { answer: `No planned start or finish lies ahead${label ? ` ${label}` : ""}${until ? ` ${q.period.label}` : ""}.`, kind: "dates", sources: [page("Timeline & Schedule", "schedule")] };
    const first = rows[0];
    return { answer: [`Next is **${first.p.name}**: its ${first.what.toLowerCase()} is on ${when(first.day)}, ${countOf(daysBetween(v.today, first.day), "day")} from now (${first.now}).`, "", tableOf(["Date", "Project", "What", "Now"], rows.slice(0, q.limit || 7).map((r) => [dayText(r.day), r.p.name, r.what, upperFirst(r.now)]))].join("\n"), projects: [...new Map(rows.slice(0, 6).map((r) => [r.p.id, r.p])).values()].map(chip), sources: [page("Timeline & Schedule", "schedule")], kind: "dates", followups: [`Tell me about ${first.p.name}`, "Which projects need attention this week?", ...(v.isPmo ? ["What do I have to do today?"] : [])] };
  },
};

// ── what is missing in the data ──
const gaps = {
  id: "gaps", test: (q) => q.has(/ (data quality|data gaps|gaps in|missing (?:data|information|details|figures|fields)|incomplete (?:data|records|information)|data (?:missing|incomplete|errors|issues)|what is missing|whats missing|(?:complete|clean) (?:is|are) (?:the|our) (?:data|records)) /) || q.hasAny(/ (what is missing|what (?:data|information) is missing|is the data complete|data quality) /),
  tell(v, q) {
    const { pool, label } = poolOf(v, q.on), open = pool.filter((p) => p.workflow_stage !== "closed");
    const list = [["no manager", open.filter((p) => !v.managerIds(p.id).length)], ["no planned dates", open.filter((p) => !p.start_date || !p.end_date)], ["no document", open.filter((p) => v.approved(p) && !v.documents(p.id).length)], ["no list of items", open.filter((p) => v.approved(p) && !v.items(p.id).length)], ["no risk in the register", v.isManager ? [] : open.filter((p) => v.approved(p) && !v.risks(p.id).length)], ["no work plan", open.filter((p) => v.approved(p) && !v.tasks(p.id).length)], ["no post for 30 days", open.filter((p) => v.running(p) && !(v.posts(p.id)[0]?.created_at.slice(0, 10) >= addDays(v.today, -30)))]].filter(([, r]) => r.length);
    if (!list.length) return { answer: `Nothing obvious is missing${label ? ` ${label}` : ""}: every project has a manager, dates and documents.`, kind: "gaps", sources: [page("Project register", "proj")] };
    return { answer: [`These gaps stand out${label ? ` ${label}` : ""}:`, "", tableOf(["What is missing", "Projects", "Which"], list.map(([what, r]) => [upperFirst(what), String(r.length), `${r.slice(0, 3).map((p) => p.name).join("; ")}${r.length > 3 ? `; ${r.length - 3} more` : ""}`])), "", "Documents, items, risks and work plans are checked on approved projects only."].join("\n"), projects: list[0][1].slice(0, 5).map(chip), sources: [page("Project register", "proj"), ...(v.isPmo ? [page("AI Studio", "aistudio")] : [])], kind: "gaps", followups: ["Which projects have no manager?", "Which projects need attention this week?", ...(v.isPmo ? ["How do I assign a manager?"] : [])] };
  },
};

// ── lessons, and what a finished project brought ──
const lessons = {
  id: "lessons", test: (q) => q.has(/ (lesson|lessons|learned|learnt|learn) /) && !q.has(/ (draft|write|add|how do) /),
  tell(v, q) {
    if (v.isManager) return { answer: `Lessons learned are kept by the ${lowWords().office} and are not part of a manager's view.`, kind: "lessons", sources: [], followups: ["Which of my projects need attention?", "What can a project manager do here?"] };
    const words = search(q, /^(lesson|learned|learnt|learn)s?$/), all = v.rows("lessons_learned_full").filter((l) => (!q.on.project || l.project_id === q.on.project.id) && (!words.length || holds(`${l.title} ${l.category} ${l.phase} ${l.what_happened} ${l.recommendation}`, words))).sort(newest("created_at"));
    if (!all.length) return { answer: `There is no lesson${q.on.project ? ` from **${q.on.project.name}**` : words.length ? ` about ${listOf(words)}` : ""} yet.`, projects: q.on.project ? [chip(q.on.project)] : [], sources: [], kind: "lessons", followups: ["What lessons have we learned?", ...(v.isPmo && q.on.project ? [`Draft a lesson from ${q.on.project.name}`] : [])] };
    return { answer: [`${countOf(all.length, "lesson")} ${all.length === 1 ? "is" : "are"} on record${q.on.project ? ` from **${q.on.project.name}**` : ""}:`, "", bullets(all.slice(0, 5).map((l) => `**${l.title}** (${l.project_name}). ${quoted(l.recommendation || l.what_happened)}`))].join("\n"), projects: [...new Set(all.slice(0, 5).map((l) => l.project_id))].map((id) => v.project(id)).filter(Boolean).map(chip), sources: [page("Lessons learned", "")], kind: "lessons", followups: [`Tell me about ${all[0].project_name}`, "Which benefits do we expect?", ...(v.isPmo ? [`Draft a lesson from ${all[0].project_name}`] : [])] };
  },
};

// ── the monthly report ──
const report = {
  id: "report", test: (q) => (q.has(/ (monthly report|board report|monthly reports|board reports|month end|management report) /) || (q.has(/ (report|reports) /) && (q.period?.unit === "month" || q.has(/ (last|latest|published|draft|share|shared|ready) /)))) && !q.has(/ (draft (?:a|the|an)|write|how do|status report|excel|export|download) /),
  tell(v, q) {
    const all = v.rows("board_reports").filter((r) => r.kind !== "reconstructed" && r.status !== "discarded").sort(newest("period")), month = q.period?.unit === "month" ? q.period.from.slice(0, 7) : "", r = month ? all.find((x) => x.period.startsWith(month)) : all[0];
    if (!r) return { answer: `There is no monthly report${month ? ` ${q.period.label}` : ""} ${v.isPmo ? "yet. You start one on the page Monthly Report with New monthly report" : "shared with you yet. You get a message when one is"}.`, kind: "report", sources: [page("Monthly Report", v.isPmo ? "reports" : "")], followups: ["Where do we stand overall?", ...(v.isPmo ? ["How do I make the monthly report?"] : [])] };
    const h = r.figures?.headline || {}, m = r.figures?.month || {};
    return { answer: [`**${r.title}** is ${r.status === "published" ? "published" : "a draft"}${r.as_at ? `, with figures as at ${when(r.as_at)}` : ""}.`, "", bullets([h.capex_count != null && `${countOf(h.capex_count, "project")}, ${money(h.df_total)} recommended by finance`, h.approved_count != null && `${h.approved_count} approved, ${money(h.approved_bac)}`, h.released_total != null && `${money(h.released_total)} released${m.released != null ? `, ${money(m.released)} of it in the month` : ""}`, r.note && `Note on page 1: “${quoted(r.note)}”`])].join("\n"), kind: "report", sources: [page("Monthly Report", "reports")], projects: [], followups: ["Where do we stand overall?", "What changed this month?", ...(v.isPmo ? ["Draft the summary for the monthly report"] : [])] };
  },
};

export const TOPICS = [why, pace, pcrs, payments, photos, documents, lessons, report, gaps, myDay, deadlines, items, changes, people, attentionTopic, standing, story];
export { itemHits };
