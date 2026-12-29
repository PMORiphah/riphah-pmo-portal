// What the portal's data says about one project, a group of projects or a span of time, put into sentences.
// Every figure is read or added up here from the rows this person may see; ask.js, actions.js and drafts.js only arrange it.
import { STAGE, MONTHS, addDays, bullets, capital, clip, countOf, dayText, daysBetween, listOf, lowWords, money, quoted, share, sumOf, tableOf, upperFirst, when, wordFor } from "./say.js";
import { fileTitle, newest } from "./view.js";

// ── what an answer can be opened from ──
/** A page of the portal as a source: a click opens it. */
export const page = (label, id) => ({ kind: "figure", label, ...(id ? { open: "page", id } : {}) });
export const projectSource = (p) => ({ kind: "project", project_id: p.id, label: p.name });
export const documentSource = (a, reading, pageNo) => ({ kind: "doc", attachment_id: a.id, project_id: a.project_id, label: reading?.title || fileTitle(a.file_name), ...(pageNo ? { page: pageNo } : {}) });
export const photoSource = (a) => ({ kind: "photo", attachment_id: a.id, project_id: a.project_id, label: `Site photo, ${when(photoDay(a))}` });
export const chip = (p) => ({ id: p.id, name: p.name, code: p.code });
export const pastChip = (p) => ({ id: p.id, name: p.name, code: p.code, open: "past" });
export const proposalChip = (p) => ({ id: String(p.id), name: p.project_name, code: p.pdd_number, open: "pdd" });
export const sapChip = (p) => ({ id: p.sap_id, name: p.description, code: p.sap_id, open: "sap" });
/** The day a photo was taken: in its file name when it says so. */
export const photoDay = (a) => /\b(20\d\d-\d\d-\d\d)\b/.exec(a.file_name || "")?.[1] || String(a.uploaded_at || "").slice(0, 10);

const pct = (p) => Math.round(Number(p.pct_complete) || 0);
const first = (name) => String(name || "").replace(/^(?:Dr|Mr|Mrs|Ms|Engr|Prof)\.?\s+/i, "").split(" ")[0];
/** What a file is, from its name: "PDD_Clinical Skills Lab.pdf" → "Proposal". */
export const fileKind = (name) => (/^(?:e?pdd)[_\s]|charter/i.test(name) ? "Proposal" : /quotation|^quote/i.test(name) ? "Quotation" : /^boq|bill of quant/i.test(name) ? "Bill of quantities" : /layout|plan|drawing/i.test(name) ? "Drawing"
  : /award|letter|contract/i.test(name) ? "Letter" : /pcr|change request/i.test(name) ? "Change request" : /minutes/i.test(name) ? "Minutes" : /invoice|bill\b/i.test(name) ? "Invoice" : "Document");

// ── one project ──
/** Where a project stands, in one sentence. */
export function statusLine(v, p) {
  const name = `**${p.name}**${p.campus ? ` at ${p.campus}` : ""}`, done = pct(p), gone = v.timeGone(p);
  if (p.workflow_stage === "closed") {
    const by = p.actual_end_date && p.end_date ? daysBetween(p.end_date, p.actual_end_date) : null;
    return `${name} is closed${p.actual_end_date ? `. It finished on ${when(p.actual_end_date)}${by == null ? "" : by > 0 ? `, ${countOf(by, "day")} after its planned finish` : by < 0 ? `, ${countOf(-by, "day")} before its planned finish` : ", as planned"}` : ""}.`;
  }
  if (p.workflow_stage === "approved") {
    if (p.pct_complete == null) return `${name} ${p.own_state === "running" ? "is under way" : p.own_state === "not_started" ? "is approved and has not started" : "is approved"}${p.own_status ? ` (“${p.own_status}” in your list)` : ""}.${v.late(p) ? ` Its planned finish of ${when(p.end_date)} has passed.` : p.end_date ? ` Its planned finish is ${when(p.end_date)}.` : ""}`;      // a visitor's list that does not say how much is done
    if (v.late(p)) return `${name} is ${done}% complete and past its planned finish of ${when(p.end_date)}.`;
    if (!done) return `${name} is approved, and no progress has been reported yet${p.start_date && p.start_date > v.today ? `: the start is planned for ${when(p.start_date)}` : ""}.`;
    return v.behind(p) ? `${name} is ${done}% complete with ${gone}% of its time gone, so it is behind its plan.` : `${name} is ${done}% complete and on schedule: ${gone}% of its time has gone.`;
  }
  if (p.workflow_stage === "pdd_not_submitted") return `${name} is planned for this year, but its proposal has not been submitted yet.`;
  if (p.workflow_stage === "identified") return `${name} has handed in its proposal; the review has not started yet.`;
  return `${name} is at ${(STAGE[p.workflow_stage] || p.workflow_stage || "review").toLowerCase()} and not approved yet.`;
}

/** Everything that deserves a second look on a project, the most urgent first: [{ weight, text, kind, page }]. */
export function reasonsFor(v, p) {
  const out = [], done = pct(p), m = v.metrics(p.id), add = (weight, kind, text, from) => out.push({ weight, kind, text, from });
  if (v.late(p)) { const n = daysBetween(p.end_date, v.today); add(6 + Math.min(4, n / 15), "late", `the planned finish of ${when(p.end_date)} passed ${countOf(n, "day")} ago${p.pct_complete == null ? "" : `, at ${done}%`}`, "schedule"); }
  else if (v.behind(p)) add(4 + Math.min(3, (v.timeGone(p) - done) / 10), "behind", `${done}% complete with ${v.timeGone(p)}% of the time gone`, "schedule");
  if (v.over(p) && Number(p.actual_cost) > 0) add(4, "over", `${money(p.actual_cost)} spent for work worth ${money(m.earned_value)}`, "register");
  const worst = v.risks(p.id)[0];
  if (worst && (worst.severity === "critical" || worst.severity === "high")) add(worst.severity === "critical" ? 5 : 2.5, "risk", `${worst.severity} risk: ${lowerStart(worst.title)}`, "risks");
  const asked = v.waiting(p.id);
  if (asked) add(3, "waiting", `an update was asked for on ${when(asked)} and has not come yet`, "updates");
  if (Number(p.amount_released) > 0 && !v.approved(p)) add(1.5, "early", `${money(p.amount_released)} was released before the approval`, "register");
  if (Number(p.amount_released) > 0 && v.approved(p) && !done && p.pct_complete != null && p.budget_release_date && daysBetween(p.budget_release_date, v.today) > 21) add(3, "idle", `${money(p.amount_released)} was released on ${when(p.budget_release_date)} and no progress has been reported`, "register");
  if (v.running(p) && !v.late(p) && p.end_date && daysBetween(v.today, p.end_date) <= 30 && done < 90) add(3, "soon", `due on ${when(p.end_date)}${p.pct_complete == null ? "" : ` and ${done}% complete`}`, "schedule");
  return out.sort((a, b) => b.weight - a.weight);
}
/** A title in the middle of a sentence: small first letter, unless it is a name or a code. */
export const lowerStart = (s) => String(s || "").replace(/^([A-Z])(?=[a-z]+(?:-[a-z]+)*(?:\s|,|$))/, (c) => c.toLowerCase());

/** The projects that need attention in a group, worst first: [{ p, reasons, score }]. */
export const attention = (v, pool) => pool.map((p) => { const reasons = reasonsFor(v, p); return { p, reasons, score: reasons.reduce((s, r) => s + r.weight, 0) }; })
  .filter((x) => x.reasons.some((r) => r.weight >= 2.5)).sort((a, b) => b.score - a.score || b.p.df_recommended_amount - a.p.df_recommended_amount);

/** "4 of 8 items have arrived; still to come: a, b and 2 more." */
export function itemsLine(v, p, full) {
  const items = v.items(p.id), here = items.filter(v.arrived), left = items.filter((d) => !v.arrived(d));
  if (!items.length) return "";
  if (!left.length) return items.length === 1 ? "The one item has arrived." : `All ${items.length} items have arrived.`;
  const names = left.map((d) => lowerStart(clip(d.revised_title || d.title, 60))), shown = full ? names : names.slice(0, 3);
  return `${here.length} of ${countOf(items.length, "item")} ${here.length === 1 ? "has" : "have"} arrived; still to come: ${listOf([...shown, ...(names.length > shown.length ? [`${names.length - shown.length} more`] : [])])}.`;
}
export const budgetLine = (v, p) => {
  const rel = Number(p.amount_released) || 0, paid = Number(p.payments_made) || 0;
  const base = v.approved(p) ? `${money(p.bac)} approved` : `${money(p.df_recommended_amount)} recommended by finance, not approved yet`;
  return `${base}${rel ? `, ${money(rel)} released${v.approved(p) ? ` (${share(rel, p.bac)})` : ""}` : v.approved(p) && v.knows("amount_released") ? ", nothing released yet" : ""}${paid ? `, ${money(paid)} paid` : v.own && Number(p.actual_cost) > 0 ? `, ${money(p.actual_cost)} spent` : ""}`;
};
export const planLine = (v, p) => {
  if (!p.start_date && !p.end_date) return "no dates in the plan yet";
  const left = p.end_date && p.workflow_stage !== "closed" ? daysBetween(v.today, p.end_date) : null;
  return `${p.start_date ? dayText(p.start_date) : "start open"} to ${p.end_date ? dayText(p.end_date) : "open"}${left == null || !v.running(p) ? "" : left > 0 ? `, ${countOf(left, "day")} left` : left === 0 ? ", due today" : `, ${countOf(-left, "day")} over`}`;
};
/** The words of a post, in the visitor's currency, short enough to quote. */
export const said = (c, n = 170) => clip(quoted(c.body), n);

/** The questions that go on well from a project: only ones the portal can answer for it. */
export function nextQuestions(v, p, not = []) {
  const n = p.name, all = [
    ["risks", v.risks(p.id).length && `What are the risks on ${n}?`],
    ["items", v.items(p.id).length && `What is still to arrive on ${n}?`],
    ["documents", v.documents(p.id).length && `What do the documents of ${n} say?`],
    ["changes", v.posts(p.id).length && `What changed recently on ${n}?`],
    ["photos", v.photos(p.id).length && `Show the site photos of ${n}`],
    ["payments", v.payments(p.id).length && `Who was paid on ${n}?`],
    ["manager", !v.isManager && `Who manages ${n}?`],
    ["stage", `What stage is ${n} at?`],
    ["money", `How much has been released on ${n}?`],
    ["story", `Tell me about ${n}`],
  ];
  const general = v.isManager ? ["Which of my projects need attention?", "What is due in the next 30 days?"] : ["Which projects need attention this week?", "What changed this week?"];
  return [...all.filter(([k, q]) => q && !not.includes(k)).map(([, q]) => q), ...general].slice(0, 3);
}

/** Everything about one project in a few lines. */
export function projectStory(v, p) {
  const w = lowWords(), who = v.managers(p.id), risks = v.risks(p.id), post = v.posts(p.id)[0], items = itemsLine(v, p), brief = v.brief(p.id);
  const watch = brief?.attention?.length ? brief.attention.map((a) => upperFirst(String(a.text || "").replace(/\.$/, "")) + ".") : reasonsFor(v, p).filter((r) => r.kind !== "risk").map((r) => upperFirst(r.text) + ".");
  const waits = v.waiting(p.id), change = v.changes(p.id).filter((c) => c.confirmed)[0], docs = v.documents(p.id), photo = v.photos(p.id)[0];
  const head = brief?.situation ? quoted(brief.situation) : statusLine(v, p);
  const answer = [head, "", bullets([
    `**Budget:** ${budgetLine(v, p)}.`,
    `**Plan:** ${planLine(v, p)}.`,
    who.length ? `**${capital(who.length > 1 ? w.managers : w.manager)}:** ${listOf(who)}` : `**${capital(w.manager)}:** none assigned yet`,
    items && `**Deliveries:** ${items}`,
    risks.length === 1 && `**Risks:** one open risk, ${risks[0].severity}: ${lowerStart(risks[0].title)}.`,
    risks.length > 1 && `**Risks:** ${countOf(risks.length, "open risk")}, the most serious ${risks[0].severity}: ${lowerStart(risks[0].title)}.`,
    change?.revised_cost && `**Change request:** the budget goes from ${money(change.baseline_cost)} to ${money(change.revised_cost)}.`,
    post && `**Latest update:** ${post.author_name}, ${when(post.created_at)}: “${said(post)}”`,
    waits && `**Waiting:** ${upperFirst(reasonsFor(v, p).find((r) => r.kind === "waiting").text)}.`,
  ]), ...(brief && watch.length ? ["", `**To watch:** ${quoted(watch[0])}`] : [])].join("\n");
  const pdd = docs.find((a) => fileKind(a.file_name) === "Proposal") || docs[0];
  return { answer, projects: [chip(p)], sources: [projectSource(p), pdd && documentSource(pdd, v.reading(pdd.id)), photo && photoSource(photo), post && page("Updates", "upd"), risks.length && page("Risk register", "risks")].filter(Boolean),
    followups: nextQuestions(v, p, ["story", "money", "stage", "manager"]), kind: "overview" };
}

/** One project of an earlier year that is (or was) still open. */
export function pastStory(v, p) {
  const w = lowWords(), months = v.monthsOpen(p), closed = p.status === "closed", post = v.pastPosts(p.id).filter((x) => x.kind !== "status")[0], reason = String(p.reason_open || "").trim();
  const head = closed ? `**${p.name}**${p.campus ? ` at ${p.campus}` : ""} is a project of ${p.fiscal_year} and closed.`
    : `**${p.name}**${p.campus ? ` at ${p.campus}` : ""} is a project of ${p.fiscal_year} that is still open${months ? `, ${countOf(months, "month")} after its budget was released` : ""}.`;
  const answer = [head, "", bullets([
    `**Budget:** ${money(p.approved_amount)} approved, ${money(p.released_amount)} released (${share(p.released_amount, p.approved_amount) || "0%"})`,
    p.pm_name && `**${capital(w.manager)}:** ${p.pm_name}`,
    !closed && reason && `**Why it is still open:** ${reason}`,
    p.status_pct != null && `**Latest status:** ${Math.round(p.status_pct)}% on ${when(p.status_at)}, from ${p.status_by || p.pm_name}: “${clip(quoted(p.status_justification), 200)}”`,
    p.status_pending_since && `**Waiting:** a status was asked for on ${when(p.status_pending_since)} and has not come yet`,
    p.last_followed_up && !closed && `**Last follow-up:** ${when(p.last_followed_up)}`,
    post && `**Last message:** ${post.author_name}, ${when(post.created_at)}: “${said(post)}”`,
  ])].join("\n");
  return { answer, projects: [pastChip(p)], sources: [page("Open Past Projects", "past")], kind: "past",
    followups: ["Which past projects are still open?", "Which past projects show no progress?", ...(v.isManager ? ["What stage are my projects at?"] : [`What does SAP say about ${p.name}?`])] };
}

/** One project of any year as SAP holds it. */
export function sapStory(v, s) {
  const used = Number(s.commitment || 0) + Number(s.expenditure || 0), rel = Number(s.released) || 0, over = used - rel, here = v.projects.find((p) => p.code === s.sap_id), was = v.past.find((p) => p.code === s.sap_id);
  const read = v.rows("sap_syncs").slice().sort(newest("captured_at"))[0], diff = here && Math.abs(Number(here.amount_released || 0) + Number(s.prior_released || 0) - rel) > 1 ? Number(here.amount_released || 0) + Number(s.prior_released || 0) - rel : 0;
  const answer = [`In SAP, **${s.description}** is a project of ${yearName(s.launch_year)} with a budget of ${money(s.total_budget)}.`, "", bullets([
    `**Released:** ${money(rel)}`,
    `**Spent:** ${money(s.expenditure)}${rel ? `, ${share(s.expenditure, rel)} of the release` : ""}`,
    `**Ordered, not delivered yet:** ${money(s.commitment)}`,
    over > 0 ? `**Above released:** by ${money(over)}` : rel ? `**Still free:** ${money(rel - used)}` : "",
    s.status && `**SAP status:** ${s.status}`,
    here && (diff ? `**The portal shows** ${money(here.amount_released)} released, ${money(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than SAP` : "**The portal shows** the same released amount"),
  ]), read ? `\nSAP was last read on ${when(read.captured_at)}.` : ""].join("\n");
  return { answer, projects: [here ? chip(here) : was ? pastChip(was) : sapChip(s)], sources: [page(read ? `SAP, read on ${when(read.captured_at)}` : "SAP", v.isPmo ? "sap" : "allprojects")], kind: "sap",
    followups: [here ? `Tell me about ${here.name}` : "How many projects are in SAP?", "Where do SAP and the portal differ?", "Which year had the largest release?"].filter((q) => v.isPmo || !/differ/.test(q)) };
}
/** "26-27" → "FY 2026-27" */
export const yearName = (y) => (/^\d\d-\d\d$/.test(String(y || "")) ? `FY 20${y}` : y ? String(y) : "an unknown year");

// ── a group of projects ──
const STAGES = ["pdd_not_submitted", "identified", "df_review", "ed_review", "mt_review", "approved", "closed"];
/** Where a group of projects stands: totals, stages, what to watch. `label` = "at Hillview", "managed by …" or "". */
export function groupStory(v, pool, label = "") {
  const t = v.totals(pool), hot = attention(v, pool), closed = pool.filter((p) => p.workflow_stage === "closed").length, inv = label ? [] : v.projects.filter((p) => p.portfolio === "investment");
  const who = v.isManager && !label ? "You manage" : label ? `There ${pool.length === 1 ? "is" : "are"}` : "The portfolio holds";
  const lines = [`${who} **${countOf(t.count, "project")}**${label ? ` ${label}` : ""}, ${money(t.recommended)} recommended by finance. ${t.approvedCount ? `${upperFirst(wordFor(t.approvedCount))} ${t.approvedCount === 1 ? "is" : "are"} approved with a budget of ${money(t.approved)}${closed ? `, ${closed === t.approvedCount ? "all" : closed} of them closed` : ""}` : "None is approved yet"}; ${t.released ? `${money(t.released)} has been released and ${money(t.paid)} paid` : "nothing has been released"}.`, "",
    tableOf(["Stage", "Projects", "Recommended"], STAGES.map((s) => [s, pool.filter((p) => p.workflow_stage === s)]).filter(([, r]) => r.length).map(([s, r]) => [STAGE[s], String(r.length), money(sumOf(r, (p) => p.df_recommended_amount))]))];
  if (hot.length) lines.push("", `**${upperFirst(wordFor(hot.length))} ${hot.length === 1 ? "project needs" : "projects need"} attention**${hot.length > 3 ? ", first of all:" : ":"}`, bullets(hot.slice(0, 3).map((x) => `**${x.p.name}:** ${x.reasons[0].text}`)));
  else lines.push("", "Nothing is late, behind its plan or over budget.");
  if (inv.length) lines.push("", `The ${countOf(inv.length, "investment project")} are counted apart: ${money(sumOf(inv, (p) => p.df_recommended_amount))} recommended, ${money(sumOf(inv, (p) => p.amount_released))} released.`);
  return { answer: lines.join("\n"), projects: hot.slice(0, 3).map((x) => chip(x.p)), sources: [page("Project register", "proj"), ...(hot.length ? [page("Risk register", "risks")] : [])], kind: "standing",
    followups: hot.length ? ["Which projects need attention this week?", v.isManager ? "What is due in the next 30 days?" : `Show this by ${lowWords().site}`, `Tell me about ${hot[0].p.name}`] : ["Which projects start next?", "What changed this week?", `Tell me about ${pool[0]?.name || "the largest project"}`] };
}

/** The projects of a group that need attention, with the reasons in words. */
export function attentionStory(v, pool, label = "") {
  const hot = attention(v, pool), mine = v.isManager ? " of yours" : "";
  const dated = !v.own || pool.some((p) => p.end_date), costed = !v.own || pool.some((p) => Number(p.actual_cost) > 0 && Number(p.bac) > 0);
  if (!hot.length && v.own) return { answer: !dated && !costed ? "Your list has no planned finish dates and no budget with costs beside it, so what needs attention is not known." : `Nothing${label ? ` ${label}` : mine} needs attention today: no project is ${[dated && "past its planned finish", dated && "behind its plan", costed && "over budget"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " or $1")}.${dated ? "" : " Your list has no planned finish dates, so what is late is not known."}`, sources: [page("Project register", "proj")], projects: [], kind: "attention", followups: ["Where do we stand overall?", ...(dated ? ["What is due in the next 30 days?"] : [])] };
  if (!hot.length) return { answer: `Nothing${label ? ` ${label}` : mine} needs attention today: no project is past its planned finish, behind its plan or over budget${v.isManager ? "" : ", and there is no high or critical risk"}.`, sources: [page("Project register", "proj")], projects: [], kind: "attention", followups: ["Where do we stand overall?", "What is due in the next 30 days?", "What changed this week?"] };
  const shown = hot.slice(0, 6), rest = hot.slice(6);
  const answer = [`**${countOf(hot.length, "project")}${mine}${label ? ` ${label}` : ""} ${hot.length === 1 ? "needs" : "need"} attention**${hot.length > 1 ? ", the most urgent first" : ""}:`, "",
    shown.map((x, i) => `${i + 1}. **${x.p.name}**${x.p.campus ? ` (${x.p.campus})` : ""}: ${x.reasons.slice(0, 2).map((r) => r.text).join("; ")}.`).join("\n"),
    ...(rest.length ? ["", `Also on the list: ${listOf(rest.map((x) => x.p.name))}.`] : [])].join("\n");
  const from = new Set(shown.flatMap((x) => x.reasons.slice(0, 2).map((r) => r.from)));
  return { answer, projects: shown.map((x) => chip(x.p)), kind: "attention", sources: [page("Project register", "proj"), from.has("schedule") && page("Timeline & Schedule", "schedule"), from.has("risks") && page("Risk register", "risks"), from.has("updates") && page("Updates", "upd")].filter(Boolean),
    followups: [`Tell me about ${hot[0].p.name}`, ...(v.risks(hot[0].p.id).length ? [`What are the risks on ${hot[0].p.name}?`] : []), "What is due in the next 30 days?", ...(v.isPmo ? [`Draft an update request for ${hot[0].p.name}`] : [])].slice(0, 3) };
}

// ── what happened ──
const FIELD = { workflow_stage: "stage", amount_released: "released", bac: "approved budget", pct_complete: "progress", end_date: "planned finish", start_date: "planned start", payments_made: "paid", df_recommended_amount: "finance recommendation", actual_cost: "actual cost" };
const FIELD_TEXT = (k, x) => (k === "workflow_stage" ? (STAGE[x] || "no stage").toLowerCase() : k === "pct_complete" ? `${Math.round(x || 0)}%` : /date$/.test(k) ? (x ? when(x) : "no date") : money(x || 0));
/** A line of the Activity Log about a project, in words; nothing for changes nobody asks about. */
function logLine(l) {
  const d = l.details || {}, keys = (d.changed || []).filter((k) => FIELD[k]);
  return keys.map((k) => `${FIELD[k]} ${k === "workflow_stage" ? "moved" : "changed"} from ${FIELD_TEXT(k, d.old?.[k])} to ${FIELD_TEXT(k, d.new?.[k])}`).join("; ");
}
/** Everything that happened since a day, on one project, one past project or everywhere: newest first. [{ at, text, source, project_id, attachment_id, kind }] */
export function changesSince(v, { project, past, since, until }) {
  const inside = (at) => at && String(at).slice(0, 10) >= since && (!until || String(at).slice(0, 10) <= until), out = [];
  const push = (at, kind, text, source, more = {}) => inside(at) && out.push({ at, kind, text, source, ...more });
  if (past) {
    for (const m of v.pastPosts(past.id)) push(m.created_at, m.kind === "status" ? "status" : "post", m.kind === "status" ? `${m.author_name} reported ${Math.round(m.pct_complete)}%: “${clip(quoted(m.justification || m.body), 180)}”` : m.kind === "status_request" ? `${m.author_name} asked for a status` : `${m.author_name}: “${said(m)}”`, "Follow-up");
    return out.sort(newest("at"));
  }
  for (const p of project ? [project] : v.projects) {
    const of = { project_id: p.id };
    for (const c of v.posts(p.id)) push(c.created_at, c.kind === "update_request" ? "request" : "post", c.kind === "update_request" ? `${c.author_name} asked for an update` : c.kind === "update" ? `${c.author_name} sent an update${c.data?.pct != null ? ` at ${c.data.pct}%` : ""}: “${said(c)}”` : `${c.author_name}: “${said(c)}”`, "Updates", of);
    const docs = v.documents(p.id).filter((a) => inside(a.uploaded_at));
    for (const a of docs) push(a.uploaded_at, "document", `${fileKind(a.file_name)} added: ${v.reading(a.id)?.title || fileTitle(a.file_name).replace(/^PDD\s+/i, "")}`, "Documents", { ...of, attachment_id: a.id });
    const shots = v.photos(p.id).filter((a) => inside(photoDay(a))), days = [...new Set(shots.map(photoDay))];
    for (const d of days) { const a = shots.filter((x) => photoDay(x) === d), c = v.caption(a[0].id)?.caption; push(d + "T12:00:00Z", "photo", `${a.length === 1 ? "A site photo" : `${upperFirst(wordFor(a.length))} site photos`} added${c ? `: ${lowerStart(clip(c, 120))}` : ""}`, "Site visit", { ...of, attachment_id: a[0].id }); }
    const got = v.items(p.id).filter((d) => v.arrived(d) && inside(d.status_date)), gotDays = [...new Set(got.map((d) => d.status_date))];
    for (const d of gotDays) push(d + "T11:00:00Z", "item", `Arrived: ${listOf(got.filter((x) => x.status_date === d).map((x) => lowerStart(clip(x.revised_title || x.title, 70))))}`, "Deliverables", of);
    for (const m of v.payments(p.id)) push(m.paid_on + "T10:00:00Z", "payment", `${money(m.net ?? m.gross)} paid to ${m.payee}`, "Payments", of);
    for (const r of v.risks(p.id)) push((r.date_identified || r.created_at || "").slice(0, 10) + "T09:00:00Z", "risk", `New ${r.severity} risk: ${lowerStart(r.title)}`, "Risk register", of);
    const logged = v.rows("activity_log").filter((l) => l.entity_id === p.id);
    for (const l of logged) { const t = logLine(l); if (t) push(l.created_at, "record", upperFirst(t), "Activity Log", of); }
    if (!logged.length && p.budget_release_date) push(p.budget_release_date + "T08:00:00Z", "record", `Budget released: ${money(p.amount_released)}`, "Project register", of);
  }
  return out.sort(newest("at"));
}

/** "What changed this week?" and "What changed on …?" */
export function changesStory(v, { project, past, since, until, label }) {
  const all = changesSince(v, { project, past, since, until }), subject = project || past;
  if (!all.length) {
    const lastOne = changesSince(v, { project, past, since: "2000-01-01" })[0];
    return { answer: `Nothing new ${subject ? `on **${subject.name}** ` : ""}${label}.${lastOne ? ` The last entry is from ${when(lastOne.at)}: ${lowerStart(lastOne.text)}.` : ""}`, kind: "changes", projects: subject ? [project ? chip(project) : pastChip(past)] : [], sources: [subject ? (project ? projectSource(project) : page("Open Past Projects", "past")) : page("Updates", "upd")],
      followups: project ? nextQuestions(v, project, ["changes"]) : ["Which projects need attention this week?", "Where do we stand overall?", "What is due in the next 30 days?"] };
  }
  const shown = all.slice(0, subject ? 8 : 9), nameOf = (id) => v.project(id)?.name, ids = [...new Set(all.map((x) => x.project_id).filter(Boolean))];
  const kinds = [["post", "post"], ["document", "document"], ["photo", "photo"], ["item", "delivery"], ["payment", "payment"], ["record", "change to the records"]].map(([k, one]) => [all.filter((x) => x.kind === k).length, one]).filter(([n]) => n);
  const count = kinds.slice(0, 3).map(([n, one]) => countOf(n, one, one === "delivery" ? "deliveries" : one === "change to the records" ? "changes to the records" : one + "s"));
  const lead = subject ? `**${countOf(all.length, "thing")} happened on ${subject.name}** ${label}:` : `**${countOf(all.length, "thing")} happened on ${countOf(ids.length, "project")}** ${label}: ${kinds.length > 3 ? `${count.join(", ")} and more` : listOf(count)}.`;
  const answer = [lead, "", bullets(shown.map((x) => `**${when(x.at)}**${subject ? "" : ` · ${nameOf(x.project_id)}`}: ${x.text}`)), ...(all.length > shown.length ? ["", `${upperFirst(wordFor(all.length - shown.length))} more ${all.length - shown.length === 1 ? "is" : "are"} older.`] : [])].join("\n");
  const doc = shown.find((x) => x.kind === "document"), photo = shown.find((x) => x.kind === "photo"), file = (x) => v.rows("project_attachments").find((a) => a.id === x.attachment_id);
  return { answer, kind: "changes", projects: subject ? [project ? chip(project) : pastChip(past)] : ids.slice(0, 5).map((id) => chip(v.project(id))),
    sources: [past ? page("Open Past Projects", "past") : page("Updates", "upd"), doc && documentSource(file(doc), v.reading(doc.attachment_id)), photo && photoSource(file(photo)), v.isPmo && all.some((x) => x.kind === "record") && page("Activity Log", "log")].filter(Boolean),
    followups: project ? nextQuestions(v, project, ["changes"]) : ["Which projects need attention this week?", ids[0] ? `What changed recently on ${nameOf(ids[0])}?` : "Where do we stand overall?", "What do the latest documents say?"] };
}

// ── documents and photos ──
/** A few facts of a reading that carry a figure or a date, with their pages. */
const factsOf = (r, n = 3) => (r?.facts || []).filter((f) => f && f.value).slice(0, n);
export function documentStory(v, p, words = []) {
  const docs = v.documents(p.id), read = docs.map((a) => [a, v.reading(a.id)]).filter(([, r]) => r?.summary || r?.facts?.length);
  if (!docs.length) return { answer: `There are no documents on **${p.name}** yet. They are added in the project, tab Documents.`, projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p, ["documents"]), kind: "documents" };
  const hit = words.length ? read.filter(([a, r]) => words.some((x) => `${a.file_name} ${r.doc_type} ${r.title}`.toLowerCase().includes(x))) : [], use = (hit.length ? hit : read).slice(0, hit.length ? 2 : 4);
  const answer = use.length ? [`**${p.name}** has ${countOf(docs.length, "document")}${hit.length ? "" : use.length < docs.length ? `. The main ones say` : ""}:`, "",
    use.map(([a, r]) => [`**${r.title || fileTitle(a.file_name)}** (${r.doc_type ? lowerStart(r.doc_type) : fileKind(a.file_name).toLowerCase()}${r.pages ? `, ${countOf(r.pages, "page")}` : ""}): ${quoted(clip(r.summary, 260))}`,
      ...factsOf(r, hit.length ? 6 : 2).map((f) => `  - ${f.label}: **${quoted(f.value)}**${f.page ? ` (page ${f.page})` : ""}`)].join("\n")).map((t) => `- ${t}`).join("\n")].join("\n")
    : [`**${p.name}** has ${countOf(docs.length, "document")}:`, "", tableOf(["Document", "Kind", "Added"], docs.slice(0, 8).map((a) => [fileTitle(a.file_name).replace(/^PDD\s+/i, ""), fileKind(a.file_name), when(a.uploaded_at)]))].join("\n");
  return { answer, projects: [chip(p)], sources: (use.length ? use : docs.slice(0, 4).map((a) => [a, null])).map(([a, r]) => documentSource(a, r, factsOf(r, 1)[0]?.page)), followups: nextQuestions(v, p, ["documents"]), kind: "documents" };
}
export function photoStory(v, p) {
  const shots = v.photos(p.id);
  if (!shots.length) return { answer: `There are no site photos of **${p.name}** yet.`, projects: [chip(p)], sources: [page("Gallery", "photowall")], followups: nextQuestions(v, p, ["photos"]), kind: "photos" };
  const line = (a) => { const c = v.caption(a.id); return `**${when(photoDay(a))}:** ${c?.caption ? `${upperFirst(c.caption.replace(/\.$/, ""))}.${c.visible_work ? ` ${upperFirst(String(c.visible_work).replace(/\.$/, ""))}.` : ""}` : `${upperFirst(fileTitle(a.file_name))}.`}`; };
  return { answer: [`**${p.name}** has ${countOf(shots.length, "site photo")}, the newest from ${when(photoDay(shots[0]))}:`, "", bullets(shots.slice(0, 5).map(line)), "", `The project stands at ${pct(p)}% complete.`].join("\n"),
    projects: [chip(p)], sources: shots.slice(0, 4).map(photoSource), followups: nextQuestions(v, p, ["photos"]), kind: "photos" };
}

// ── months ──
/** "October 2026" of "2026-10-01" */
export const monthName = (iso) => `${capital(MONTHS[+String(iso).slice(5, 7) - 1])} ${String(iso).slice(0, 4)}`;
/** The first and the last day of the month `n` months from the one that `iso` is in. */
export function monthSpan(iso, n = 0) {
  const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + n, from = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10), to = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
  return { from, to };
}
export { addDays, first as firstName, pct as percentDone };

// ── what holds a project up ──
/** The sentences of a text, each with its full stop. */
export const sentences = (text) => String(text).replace(/([.!?])\s+/g, "$1\u0001").split("\u0001").filter(Boolean);
const SIGNAL = /\b(?:wait\w*|until|book\w*|expect\w*|come|comes|follow\w*|after|need\w*|delay\w*|late|clear\w*|customs|test|ship\w*|only|\d+% done|not yet|by \d|on \d)\b/i;
const lastPart = (note) => { const parts = quoted(note).split(/;\s*/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean); return [...parts].reverse().find((x) => SIGNAL.test(x)) || ""; };
/** Late or behind its plan, as every list of late projects counts it. */
export const isSlow = (v, p) => v.running(p) && (v.late(p) || v.behind(p));
export const lateDays = (v, p) => (v.late(p) ? daysBetween(p.end_date, v.today) : 0);
const points = (v, p) => Math.max(0, Math.min(100, v.timeGone(p)) - pct(p));
/** "15 days late", "12 points behind"; in a sentence: "15 days past its planned finish". */
export const behindBy = (v, p, long = false) => (v.late(p) ? `${countOf(lateDays(v, p), "day")} ${long ? "past its planned finish" : "late"}` : points(v, p) ? `${countOf(points(v, p), "point")} behind${long ? " its plan" : ""}` : long ? "marked as delayed" : "Marked as delayed");
export const behindTable = (v, list) => tableOf(["Project", "Finish", "Done", "How late"], [...list].sort((a, b) => String(a.end_date || "9").localeCompare(String(b.end_date || "9"))).map((p) => [p.name, dayText(p.end_date), `${pct(p)}%`, behindBy(v, p)]));
/** The same in one or two sentences: the days past the finish, and the points behind the plan. */
export function behindLine(v, list) {
  const span = (l, one) => (l.length > 4 ? `${l[l.length - 1]} to ${countOf(l[0], one)}` : `${listOf(l.map((x, i) => (i === l.length - 1 ? countOf(x, one) : String(x))))}`), gone = list.filter(v.late).map((p) => lateDays(v, p)).sort((a, b) => b - a), rest = list.filter((p) => !v.late(p) && points(v, p)).map((p) => points(v, p)).sort((a, b) => b - a);
  return [gone.length ? `${upperFirst(wordFor(gone.length))} ${gone.length === 1 ? "is" : "are"} past the planned finish, by ${span(gone, "day")}.` : "", rest.length ? `${upperFirst(wordFor(rest.length))} ${rest.length === 1 ? "is" : "are"} ${span(rest, "point")} behind the plan: the percent due by today less the percent done.` : ""].filter(Boolean).join(" ");
}
/** What holds a project up, in one line and in the words of its own records: the items it waits for, the manager's last word, a serious risk. */
export function holdUp(v, p) {
  const left = v.items(p.id).filter((d) => !v.arrived(d)).map((d) => ({ d, why: lastPart(d.note || "") })).filter((x) => x.why).sort((a, b) => Number(b.d.total || 0) - Number(a.d.total || 0));
  const two = [left[0], left.slice(1).find((x) => /\d/.test(x.why))].filter(Boolean);
  if (two.length) return `still to come: ${listOf(two.map((x) => `${lowerStart(clip(x.d.revised_title || x.d.title, 60))} (${lowerStart(clip(x.why, 90))})`))}.`;
  const post = v.posts(p.id).find((c) => c.author_role === "project_manager" && c.kind !== "update_request");
  if (post) { const all = sentences(quoted(post.body)), use = all.filter((s) => SIGNAL.test(s)).slice(-1)[0] || all[all.length - 1]; return `${post.author_name} wrote on ${when(post.created_at)}: “${clip(use, 170)}”`; }
  const risk = v.risks(p.id)[0];
  if (risk) return `a ${risk.severity} risk is open: ${lowerStart(risk.title)}.`;
  const asked = v.waiting(p.id);
  return asked ? `not known yet: an update was asked for on ${when(asked)} and has not come.` : "the portal holds no reason yet. An update from the manager would give one.";
}
