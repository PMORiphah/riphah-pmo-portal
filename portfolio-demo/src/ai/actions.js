// The other AI parts of the portal, worked out from the demo's data: the quick search, the day's briefing, a project's brief and
// "Catch me up". Same bodies as the real function `ai` (docs/plans/super-ai.md); amounts are in the visitor's currency.
import { outdated } from "./outdated.js";
import { STAGE, addDays, clip, countOf, daysBetween, listOf, lowWords, money, quoted, share, sumOf, upperFirst, when, wordFor } from "./say.js";
import { attention, budgetLine, changesSince, fileKind, itemsLine, lowerStart, photoDay, reasonsFor, statusLine } from "./facts.js";
import { find, searchWords } from "./find.js";
import { findNames } from "./names.js";
import { blind, namesManagers, unknown } from "./ownWork.js";

const doc = (a, r) => ({ kind: "document", attachment_id: a.id, project_id: a.project_id, label: r?.title || a.file_name.replace(/\.[a-z0-9]{2,5}$/i, ""), page: r?.facts?.[0]?.page || 1 });
const figure = (label) => ({ kind: "figure", label });
/** The pages print these as they are: no bold signs. */
const plain = (s) => String(s).replace(/\*\*/g, "");
const full = (s) => upperFirst(String(s).replace(/[.\s]+$/, "")) + ".";

// ── the quick search (Ctrl K) ──
const WHY = { project: "Project", past_project: "Past project", document: "Document", photo: "Site photo", pdd: "Proposal" };
/** What the page can open: projects, past projects, documents, photos and proposals; posts, items and risks lead to their project. */
export function search(v, body) {
  const q = String(body?.q || "").trim(), names = findNames(q, v), words = searchWords(q), out = [], seen = new Set();
  const put = (r) => { const k = `${r.type}/${r.id}`; if (!seen.has(k)) { seen.add(k); out.push(r); } };
  const person = names.people[0], site = names.sites[0], rest = names.words.filter((w) => !/^(projects?|of|at|the|in|all|show|find)$/.test(w));
  if ((person || site) && !rest.length) for (const p of v.projects.filter((x) => (person ? v.managerIds(x.id).includes(person.id) : x.campus === site)).slice(0, 6)) put({ type: "project", id: p.id, project_id: p.id, title: p.name, snippet: `${p.campus || "No site"} · ${budgetLine(v, p)}`, why: person ? `Managed by ${person.full_name}` : `At ${site}` });
  for (const h of find(v, words, { all: words.length > 1 }).concat(words.length > 1 ? find(v, words) : []).filter((h) => h.type !== "achievement").slice(0, 40)) {
    if (WHY[h.type]) put({ type: h.type, id: h.type === "past_project" ? h.past_project_id : h.id, project_id: h.project_id, title: h.title, snippet: clip(String(h.text || ""), 150), why: h.where ? `Found in the ${h.where}` : WHY[h.type] });
    else if (h.project_id && v.project(h.project_id)) { const p = v.project(h.project_id); put({ type: "project", id: p.id, project_id: p.id, title: p.name, snippet: clip(`${h.title}: ${h.text}`.replace(`${p.name}: `, "").replace(`${p.name}, `, ""), 150), why: { item: "Found in the items", post: "Found in the updates", risk: "Found in the risks", order: "Found in the orders" }[h.type] || "Found in the records" }); }
    if (out.length >= 10) break;
  }
  return { results: out.slice(0, 10).map((r) => ({ ...r, title: quoted(r.title), snippet: quoted(r.snippet) })) };
}

// ── the briefing of the day ──
export function briefing(v, body, tables) {
  const today = v.today, ready = (tables.ai_daily || []).find((r) => r.day === today && r.scope === "pmo" && r.content?.items?.length && !outdated(r, tables));
  if (ready && !body?.refresh && !v.isManager) return { content: { ...ready.content, headline: quoted(ready.content.headline), items: ready.content.items.map((i) => ({ ...i, text: quoted(i.text) })) } };
  const items = [], used = new Set(), add = (tone, text, p, source) => { if (p && used.has(p.id)) return; if (p) used.add(p.id); items.push({ tone, text: full(text), ...(p ? { project_id: p.id } : {}), source: source || (p ? { kind: "project", project_id: p.id, label: p.name } : figure("Project register")) }); };
  // Running = approved and begun, as everywhere else in the portal ("12 of 48 projects"); one that is late counts though nothing is done yet.
  const begun = (p) => (p.pct_complete == null ? p.own_state !== "not_started" : Number(p.pct_complete) > 0);
  const started = v.capex.filter((p) => v.running(p) && (begun(p) || v.late(p) || v.behind(p))), running = started.length ? started : v.capex.filter(v.running), late = running.filter(v.late), behind = running.filter((p) => v.behind(p) && !v.late(p));
  for (const { p, reasons } of attention(v, v.capex).slice(0, 4)) {
    const left = v.items(p.id).filter((d) => !v.arrived(d)), post = v.posts(p.id).find((c) => c.kind !== "update_request");
    add(reasons[0].weight >= 5 ? "bad" : "warn", `${p.name}: ${reasons.slice(0, 2).map((r) => r.text).join("; ")}${left.length && reasons[0].kind !== "waiting" ? `. Still to come: ${listOf(left.slice(0, 2).map((d) => lowerStart(clip(d.revised_title || d.title, 50))))}` : ""}`, p, post && reasons[0].kind === "waiting" ? { kind: "figure", label: "Updates", project_id: p.id } : undefined);
  }
  const fresh = changesSince(v, { since: addDays(today, -2) }).find((c) => c.kind === "document" || c.kind === "item");
  if (fresh && v.project(fresh.project_id)) { const p = v.project(fresh.project_id), a = v.documents(p.id).find((x) => x.id === fresh.attachment_id); add("good", `${p.name}: ${lowerStart(fresh.text)}`, p, a ? doc(a, v.reading(a.id)) : undefined); }
  const queue = v.isManager ? [] : v.capex.filter((p) => p.workflow_stage === "mt_review");
  if (queue.length) add("warn", `${upperFirst(wordFor(queue.length))} ${queue.length === 1 ? "project waits" : "projects wait"} for the management review, together ${money(sumOf(queue, (p) => p.df_recommended_amount))}`);
  const well = running.filter((p) => !v.late(p) && !v.behind(p) && Number(p.pct_complete) >= 60).sort((a, b) => b.pct_complete - a.pct_complete)[0];
  if (well) add("good", `${well.name} is ${Math.round(well.pct_complete)}% complete and on its plan${well.end_date ? `, due on ${when(well.end_date)}` : ""}`, well);
  const t = v.totals(v.capex), slow = late.length + behind.length, dark = blind(v) && running.some((p) => p.end_date);
  const headline = v.isManager ? (slow ? `${upperFirst(wordFor(slow))} of your ${countOf(running.length, "running project")} ${slow === 1 ? "is" : "are"} ${blind(v) ? "past the planned finish" : "behind the plan"}` : dark ? "None of your projects is past its planned finish" : "Your projects are on their plan")
    : !running.length ? (t.count && t.count === v.capex.filter((p) => p.workflow_stage === "closed").length ? `All ${countOf(t.count, "project")} are handed over and closed` : t.count ? `${countOf(t.count - t.approvedCount, "project")} worth ${money(sumOf(v.capex.filter((p) => !v.approved(p)), (p) => p.df_recommended_amount || p.su_requested_amount))} ${t.count - t.approvedCount === 1 ? "is" : "are"} still waiting for approval; none ${t.approvedCount ? "is running today" : "has started yet"}` : "The portfolio is empty: the first project brings the first figures")
    : `${slow ? `${upperFirst(wordFor(slow))} of ${running.length} running projects ${slow === 1 ? "is" : "are"} ${blind(v) ? "past the planned finish" : "behind schedule"}` : dark ? `${running.length} projects are running and none is past its planned finish` : `All ${running.length} running projects are on schedule`}${t.approved && v.knows("amount_released") ? `; ${money(t.released)} of ${money(t.approved)} approved is released` : ""}`;
  return { content: { headline, items: items.slice(0, 7), as_of: new Date().toISOString() } };
}

// ── the brief of one project ──
const WHY_IT_MATTERS = {
  late: (v, p) => { const left = v.items(p.id).filter((d) => !v.arrived(d)); return left.length ? `${upperFirst(wordFor(left.length))} ${left.length === 1 ? "item is" : "items are"} still to come, so the new finish depends on the ${left.length === 1 ? "delivery" : "deliveries"}.` : "What is left is work on the site, and it has no new date yet."; },
  behind: (v, p) => (p.end_date ? `${countOf(Math.max(0, daysBetween(v.today, p.end_date)), "day")} are left for the remaining ${100 - Math.round(p.pct_complete || 0)}% of the work.` : "The plan has no finish date to measure against."),
  over: (v, p) => `The approved budget is ${money(p.bac)}. At this rate it may not be enough.`,
  risk: (v, p) => { const r = v.risks(p.id)[0]; return r?.mitigation_plan ? `The plan against it: ${lowerStart(clip(quoted(r.mitigation_plan), 160))}` : "The register holds no plan against it yet."; },
  waiting: () => "Without it the figures on this page may be older than they look.",
  early: () => "The approval is still needed before the main orders.",
  idle: () => "The budget is there, so the first order or the first day of work can be named.",
  soon: () => "There is little room for a late delivery.",
};
export function brief(v, body) {
  const past = body.past_project_id ? v.pastById(body.past_project_id) : null, p = past ? null : v.project(body.project_id), w = lowWords();
  if (!v.isPmo) return { error: `Briefs are written for the ${w.office}.` };
  if (past) {
    const months = v.monthsOpen(past), last = v.pastPosts(past.id).find((m) => m.kind === "status") || v.pastPosts(past.id)[0], a = Number(past.approved_amount) || 0, r = Number(past.released_amount) || 0;
    return { brief: { past_project_id: past.id, situation: [`This project of ${past.fiscal_year} at ${past.campus} is ${past.status === "closed" ? "closed" : `still open${months ? `, ${countOf(months, "month")} after its budget was released` : ""}`}.`, `${money(r)} of ${money(a)} is released (${share(r, a)}).`, last ? `The last word is from ${last.author_name} on ${when(last.created_at)}${last.pct_complete != null ? `, at ${Math.round(last.pct_complete)}%` : ""}.` : "No status has been reported yet."].join(" "),
      attention: past.status === "closed" ? [] : [{ text: past.reason_open ? `Why it is still open: ${full(quoted(past.reason_open))}` : "Nobody has written down why it is still open.", why: "A project without a closing date stays open." }, ...(last ? [] : [{ text: "No status has been given.", why: "Ask the manager for one; it takes a minute to answer." }])],
      questions: [{ text: "What is left, and on which day is it done?" }, { text: "Which paper is missing to close the file?" }], sources: [figure("Open Past Projects")], confirmed: false, created_at: new Date().toISOString() } };
  }
  if (!p) return { error: "Name the project." };
  const items = itemsLine(v, p), docs = v.documents(p.id), post = v.posts(p.id).find((c) => c.kind !== "update_request"), rs = reasonsFor(v, p).slice(0, 3), left = v.items(p.id).filter((d) => !v.arrived(d)), change = v.changes(p.id).find((c) => c.revised_cost);
  const situation = [plain(statusLine(v, p)), items, `${upperFirst(budgetLine(v, p))}.`, post && `${post.author_name} wrote on ${when(post.created_at)}: “${clip(quoted(post.body), 150)}”`].filter(Boolean).join(" ");
  const watch = rs.map((r) => ({ text: full(r.text), why: (WHY_IT_MATTERS[r.kind] || (() => ""))(v, p) }));
  if (v.approved(p) && !(v.own && p.workflow_stage === "closed")) watch.push(...[!p.end_date && { text: "No planned finish is set.", why: "Without it nobody can say whether the work is on time." }, !v.managers(p.id).length && namesManagers(v) && { text: `Nobody is named as ${w.manager}.`, why: "Updates and deliveries need somebody who answers." }].filter(Boolean));
  else if (!watch.length && !v.approved(p)) watch.push({ text: `The next step is the ${(STAGE[p.workflow_stage] || "review").toLowerCase()}.`, why: "Orders can only follow the approval and the release." });
  const questions = [left.length && `On which day ${left.length === 1 ? "does" : "do"} ${lowerStart(clip(left[0].revised_title || left[0].title, 60))} arrive?`, v.behind(p) || v.late(p) ? "What would bring the finish back, and what does it cost?" : v.running(p) && v.own && unknown(p) ? "How far is the work, and what is left?" : v.running(p) ? "What has to happen this month to stay on the plan?" : null, !v.managers(p.id).length && namesManagers(v) && `Who will be the ${w.manager}?`, change && !change.confirmed && "When is the change request decided?", !v.approved(p) && (p.workflow_stage === "pdd_not_submitted" ? "Who writes the proposal, and by when?" : "What is still missing for the approval?"), v.running(p) && v.knows("amount_released") && Number(p.amount_released) < Number(p.bac) && "When is the next release needed, and for what?", v.own && p.workflow_stage === "closed" && "What should the next project do differently?"].filter(Boolean).slice(0, 3);
  const first = docs.find((a) => v.reading(a.id)) || docs[0];
  return { brief: { project_id: p.id, situation: watch.length ? situation : `${situation} Nothing is out of line today.`, attention: watch, questions: questions.map((text) => ({ text })), sources: [...docs.filter((a) => a === first || fileKind(a.file_name) === "Proposal").slice(0, 2).map((a) => doc(a, v.reading(a.id))), figure("Project register"), ...(post ? [figure("Updates")] : [])], confirmed: false, created_at: new Date().toISOString() } };
}

// ── "Catch me up" ──
export function catchup(v, body) {
  const past = body.past_project_id ? v.pastById(body.past_project_id) : null, p = past ? null : v.project(body.project_id), one = p || past;
  if (!one) return { error: "This project is not part of your view." };
  const upTo = (since) => changesSince(v, { project: p, past, since });
  let since = body.since ? String(body.since).slice(0, 10) : addDays(v.today, -14), rows = upTo(since), label = body.since ? `since ${when(since)}` : "in the last two weeks";
  if (rows.length < 3 && !body.since) { since = addDays(v.today, -60); rows = upTo(since); label = "in the last two months"; }
  if (!rows.length && !body.since) { rows = upTo("2000-01-01").slice(0, 5); label = ""; }
  if (!rows.length) return { summary: `Nothing has been recorded on ${one.name} ${label || "yet"}.`, items: [] };
  const n = (k) => rows.filter((r) => r.kind === k).length, parts = [[n("post") + n("status"), "message", "messages"], [n("document"), "new document", "new documents"], [n("item"), "delivery", "deliveries"], [n("payment"), "payment", "payments"], [n("photo"), "visit with photos", "visits with photos"], [n("record"), "change to the figures", "changes to the figures"]].filter(([k]) => k).map(([k, a, b]) => countOf(k, a, b));
  const now = p ? plain(statusLine(v, p)) : `${past.name} is ${past.status === "closed" ? "closed" : "still open"}, with ${money(past.released_amount)} of ${money(past.approved_amount)} released.`;
  const next = p && reasonsFor(v, p).find((r) => r.kind !== "late" && r.kind !== "behind");
  return { summary: [label ? `${upperFirst(label)}: ${listOf(parts)}.` : `Quiet lately. The last entry is from ${when(rows[0].at)}.`, now, next ? `To watch: ${next.text}.` : ""].filter(Boolean).join(" "),
    items: rows.slice(0, 10).map((r) => ({ text: r.text, at: r.at, source: r.source, kind: r.kind === "document" ? "document" : r.kind === "photo" ? "photo" : "figure", attachment_id: r.attachment_id, project_id: r.project_id })) };
}
export { photoDay };
