// Drafts for the office: an update request, a reply, a status request, a lesson, a risk, the note of the monthly report.
// Each one is put together from what the portal holds about the project; nothing is sent or saved here. "Try again" gives
// another version: the same facts in other words, or the next risk or lesson that fits.
import { STAGE, addDays, clip, countOf, daysBetween, listOf, lowWords, money, quoted, sumOf, upperFirst, when, wordFor } from "./say.js";
import { attention, firstName, holdUp, lowerStart, monthName, percentDone } from "./facts.js";
import { newest } from "./view.js";
import { polish } from "./writer.js";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** The day `n` working days from now: "Tuesday, 20 October". */
export function workday(v, n) {
  let d = v.today;
  while (n > 0) { d = addDays(d, 1); if (![0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay())) n--; }
  return `${WEEKDAYS[new Date(d + "T12:00:00Z").getUTCDay()]}, ${when(d)}`;
}
/** How a person is addressed: by first name, with a title by title and last name. */
const callName = (name) => { const m = /^(Dr|Prof|Professor|Engr|Brig|Col)\.? .*?([^ ]+)$/.exec(String(name || "").trim()); return m ? `${m[1].replace(/^Professor$/, "Prof")}${m[1].length < 5 ? "." : ""} ${m[2]}` : firstName(name); };
const itemName = (d) => lowerStart(clip(d.revised_title || d.title, 60));

// Which version of a draft comes next: another one every time it is asked for again.
const turns = new Map();
const turnOf = (key) => { const n = turns.get(key) || 0; turns.set(key, n + 1); return n; };
const pick = (list, n) => { const some = list.filter(Boolean); return some[n % some.length]; };

// ── to the project manager ──
/** "Please send an update": what the office needs to know next, by where the project stands. */
function askUpdate(v, p, { remind, note, n, to }) {
  const w = lowWords(), who = (to ? [to] : v.managers(p.id)).map(callName), end = when(p.end_date), done = percentDone(p), left = v.items(p.id).filter((d) => !v.arrived(d)), day = workday(v, 3), asked = v.waiting(p.id);
  const names = listOf(left.slice(0, 5).map(itemName)), more = left.length > 5 ? ` and ${wordFor(left.length - 5)} more` : "", soon = p.end_date ? daysBetween(v.today, p.end_date) : null;
  const open = remind
    ? pick([`this is a short reminder: ${asked ? `on ${when(asked)} ` : ""}we asked for an update on ${p.name} and have not had it yet. Please send it by ${day}.`, `we are still waiting for the update on ${p.name}${asked ? ` that we asked for on ${when(asked)}` : ""}. Please send it by ${day}, even if some points are still open.`], n)
    : pick([`please send us a short update on ${p.name} by ${day}.`, `we are putting the latest figures together and need a short update on ${p.name} by ${day}.`], n);
  const dark = p.pct_complete == null;      // the visitor's list does not say how much is done
  const now = dark && v.running(p) ? `${v.late(p) ? `The planned finish of ${end} has passed. ` : ""}How far is the work, ${v.late(p) ? "and when will it be finished" : end ? `and does the finish on ${end} still hold` : "and when will it be finished"}?`
    : p.workflow_stage === "closed" ? "The project is closed. Please confirm that the completion certificate, the warranties and the test reports are in Documents."
    : v.late(p) ? pick([`The planned finish of ${end} has passed and the portal shows ${done}%. Please give us the new finish date and say what is holding the project up.`, `The portal shows ${done}%, and the planned finish of ${end} is behind us. What is left to do, and when will it be done?`], n)
    : v.running(p) && !done ? `It has been approved${Number(p.amount_released) ? ` and ${money(p.amount_released)} has been released` : ""}, but no progress has been reported yet. When does the work start?`
    : v.behind(p) ? pick([`The portal shows ${done}% complete with ${v.timeGone(p)}% of the time gone. Please tell us what is behind and how you plan to catch up.`, `With ${v.timeGone(p)}% of the time gone the project stands at ${done}%. Is the finish on ${end} still realistic, and what would help you most?`], n)
    : v.running(p) && soon != null && soon <= 45 ? `It is due on ${end} and stands at ${done}%. Will it finish on time?`
    : v.running(p) ? pick([`The portal shows ${done}% complete, in line with the plan. Is that still right, and does the finish on ${end} hold?`, `At ${done}% the project is on schedule. Please confirm the figure and name anything that could move the finish on ${end}.`], n)
    : p.workflow_stage === "pdd_not_submitted" ? `The start is planned for ${p.start_date ? when(p.start_date) : "this year"}, and the proposal has not come in yet. When can we expect it, and is anything holding it up?`
    : `It is at ${(STAGE[p.workflow_stage] || "review").toLowerCase()} at the moment. Is anything still missing from your side, and are the prices in the quotations still valid?`;
  const items = left.length && v.running(p) ? pick([`For ${left.length === 1 ? "the item" : `the ${wordFor(left.length)} items`} still to come (${names}${more}), please say whether ${left.length === 1 ? "it is" : "they are"} ordered and when ${left.length === 1 ? "it arrives" : "they arrive"}.`, `Please add the delivery ${left.length === 1 ? "date" : "dates"} for ${names}${more}.`], n) : "";
  const facts = !items && v.approved(p) && v.knows("payments_made") && Number(p.amount_released) > Number(p.payments_made || 0) && p.workflow_stage !== "closed" ? `${money(Number(p.amount_released) - Number(p.payments_made || 0))} of the released budget has not been paid out yet; please say what it is for and when the next invoice is due.` : "";
  return { text: [`Dear ${listOf(who) || w.manager},`, "", [open, note && polish(note, { field: "note" })].filter(Boolean).join(" "), "", [now, items, facts].filter(Boolean).join(" "), "", "Thank you,", w.office].join("\n") };
}
/** One message to a project manager about several projects: those that are late, else what needs a look. → { text, list } */
export function askPerson(v, person, late) {
  const w = lowWords(), mine = v.capex.filter((p) => v.managerIds(p.id).includes(person.id) && p.workflow_stage !== "closed"), slow = mine.filter((p) => v.running(p) && (v.late(p) || v.behind(p))), hot = attention(v, mine).map((x) => x.p);
  const list = (slow.length ? slow : late ? [] : hot.length ? hot : mine.filter((p) => v.running(p))).slice(0, 5), n = turnOf(`person/${person.id}`);
  if (list.length < 2) return { list, text: list.length ? askUpdate(v, list[0], { remind: false, n, to: person.name }).text : "" };
  const line = (p) => { const done = percentDone(p), end = when(p.end_date); return `- ${p.name}: ${v.late(p) ? `the planned finish of ${end} has passed${p.pct_complete == null ? "" : ` and the portal shows ${done}%`}. When will it be finished, and what is holding it up?` : v.behind(p) ? `${done}% complete with ${v.timeGone(p)}% of the time gone. What is behind, and how do you plan to catch up?` : v.running(p) && p.pct_complete == null ? `how far is the work${end ? `, and does the finish on ${end} still hold` : ""}?` : v.running(p) ? `${done}% complete, planned to finish on ${end}. Does that date still hold?` : `at ${(STAGE[p.workflow_stage] || "review").toLowerCase()} at the moment. Is anything still missing from your side?`}`; };
  return { list, text: [`Dear ${callName(person.name)},`, "", pick([`please send us a short update on these ${wordFor(list.length)} projects by ${workday(v, 3)}:`, `we are putting the latest figures together and need a word from you on ${wordFor(list.length)} projects by ${workday(v, 3)}:`], n), "", ...list.map(line), "", "Thank you,", w.office].join("\n") };
}
/** A manager's own update: what the portal holds about the project, in the manager's words. Only what is new on site is missing. */
export function ownUpdate(v, p) {
  const done = percentDone(p), items = v.items(p.id), here = items.filter(v.arrived), left = items.filter((d) => !v.arrived(d)), end = when(p.end_date), released = Number(p.amount_released) || 0, paid = Number(p.payments_made) || 0;
  const some = (list) => listOf([...list.slice(0, 4).map(itemName), ...(list.length > 4 ? [`${wordFor(list.length - 4)} more`] : [])]), up = v.running(p) && left.length ? holdUp(v, p) : "";
  const state = p.pct_complete == null && v.running(p) ? `[How far is the work?] The planned finish ${v.late(p) ? `of ${end} has passed` : `is ${end || "not set"}`}.` : p.workflow_stage === "closed" ? "The project is closed." : v.late(p) ? `We are at ${done}%. The planned finish of ${end} has passed.` : v.behind(p) ? `We are at ${done}% with ${v.timeGone(p)}% of the time gone, so we are behind the plan. The planned finish is ${end}.` : v.running(p) && done ? `We are at ${done}%, in line with the plan. The planned finish is ${end}.` : v.running(p) ? `The project is approved; the work has not started yet. The planned finish is ${end}.` : `The project is at ${(STAGE[p.workflow_stage] || "review").toLowerCase()}.`;
  return [state, items.length && v.running(p) && (here.length ? `Arrived so far: ${some(here)} (${here.length} of ${countOf(items.length, "item")}).` : `None of the ${countOf(items.length, "item")} has arrived yet.`), left.length && v.running(p) && (/^still to come:/.test(up) ? upperFirst(up) : `Still to come: ${some(left)}.`), released > 0 && `${money(released)} of the budget is released and ${paid ? `${money(paid)} is paid` : "nothing is paid yet"}.`, "New since the last update: [please add what happened on site]."].filter(Boolean).join("\n\n");
}
/** "Please send the status" of a project of an earlier year. */
function askStatus(v, p, { n }) {
  const w = lowWords(), months = v.monthsOpen(p), why = String(p.reason_open || "").trim(), day = workday(v, 3);
  const known = p.status_pct != null ? `Your last status, of ${when(p.status_at)}, was ${Math.round(p.status_pct)}%.` : p.last_followed_up ? `Our last follow-up was on ${when(p.last_followed_up)}.` : "";
  return { text: [`Dear ${p.pm_name ? callName(p.pm_name) : w.manager},`, "",
    pick([`please send us the status of ${p.name} (${p.fiscal_year}) by ${day}: how far it is in percent, what is still to do and when it can be closed.`, `${p.name} is one of the projects of ${p.fiscal_year} that we would like to close. Please tell us by ${day} how far it is in percent and what still stands in the way.`], n), "",
    [months ? `Its budget was released ${countOf(months, "month")} ago.` : "", known, why && !/^no progress$|^in progress$/i.test(why) ? `The reason we have on file is: ${lowerStart(why.replace(/\.$/, ""))}. Is that still so?` : /^no progress$/i.test(why) ? "The portal shows no progress at the moment." : ""].filter(Boolean).join(" "), "", "Thank you,", w.office].filter((x, i, a) => x || a[i - 1]).join("\n") };
}

// ── a reply on the Updates page ──
const DATE = /\b(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day\b(?:,? (?:the )?\d{1,2}(?:st|nd|rd|th)?(?: [A-Z][a-z]+)?)?|(?:the )?\d{1,2}(?:st|nd|rd|th)? (?:January|February|March|April|May|June|July|August|September|October|November|December)(?: 20\d\d)?)/i;
/** The things of a project that a message speaks of, in the message's own words: "the simulators". */
function thingIn(v, p, text) {
  const words = String(text).toLowerCase().match(/[a-z][a-z-]{3,}/g) || [], titles = v.items(p.id).map((d) => String(d.revised_title || d.title).toLowerCase());
  const dull = /^(with|from|high|adult|patient|student|unit|units|item|items|this|that|project|supply|installation|works?|complete|module|single|double|person|quality|training)$/;
  return words.find((w) => !dull.test(w) && w.length > 4 && titles.some((t) => new RegExp(`\\b${w.replace(/s$/, "")}s?\\b`).test(t))) || "";
}
function reply(v, p, { context, n }) {
  const w = lowWords(), quote = /Replying to ([^:\n]+): ([\s\S]*?)(?=\nLatest posts:|\nThe PMO's own words|$)/.exec(context), own = /own words so far: ([\s\S]+)$/.exec(context)?.[1]?.trim();
  const posts = v.posts(p.id), latest = posts[0], to = quote ? { author_name: quote[1].trim(), body: quote[2].trim() } : latest ? { author_name: latest.author_name, body: quoted(latest.body), role: latest.author_role, kind: latest.kind, at: latest.created_at } : null;
  const day = workday(v, 2), isOffice = (x) => x && (x.role ? x.role === "pmo" : posts.find((c) => c.author_name === x.author_name)?.author_role === "pmo"), who = v.managers(p.id).map(callName);
  if (own && own.length > 12) {
    const text = polish(own, { field: "note" }), name = to && !isOffice(to) ? callName(to.author_name) : who[0];
    return { text: name && !new RegExp(`\\b${name.split(" ").pop()}\\b`, "i").test(text) ? `${name}, ${lowerStart(text)}` : text };
  }
  if (!to) {                                                                 // nothing said yet: the first words of the conversation
    const what = v.late(p) ? `the planned finish of ${when(p.end_date)} has passed. When will ${p.name} be done, and what is left?` : v.running(p) && p.pct_complete == null ? `how far is the work on ${p.name}${p.end_date ? `, and does the finish on ${when(p.end_date)} still hold` : ""}?` : v.running(p) && !percentDone(p) ? `${p.name} is approved. When does the work start, and is everything ordered?`
      : v.running(p) ? `${p.name} stands at ${percentDone(p)}%. Is the finish on ${when(p.end_date)} still right?` : p.workflow_stage === "pdd_not_submitted" ? `the start of ${p.name} is planned for ${p.start_date ? when(p.start_date) : "this year"}. When can we expect the proposal?`
      : p.workflow_stage === "closed" ? `${p.name} is closed, well done. Please make sure that the completion papers and the warranties are in Documents.` : `${p.name} is at ${(STAGE[p.workflow_stage] || "review").toLowerCase()}. Is anything still open on your side?`;
    return { text: who.length ? `${listOf(who)}, ${lowerStart(what)}` : upperFirst(what) };
  }
  const name = callName(to.author_name), said = to.body, thing = thingIn(v, p, said), date = DATE.exec(said)?.[0], left = v.items(p.id).filter((d) => !v.arrived(d)), next = left.find((d) => !thing || !String(d.revised_title || d.title).toLowerCase().includes(thing.replace(/s$/, "")));
  // The office asked last and nobody has answered: a friendly reminder.
  if (isOffice(to)) {
    const days = to.at ? daysBetween(to.at.slice(0, 10), v.today) : 0;
    return { text: pick([`${listOf(who) || "Hello"}, a short reminder of the question above${days > 1 ? `, it is ${countOf(days, "day")} old now` : ""}. ${/\?/.test(said) ? "A line is enough" : "Please let us know where this stands"}, by ${day} if you can.`,
      `${listOf(who) || "Hello"}, we would like to close this point. Could you answer by ${day}? If something is holding it up, tell us, and we look for a way together.`], n) };
  }
  const the = thing ? `the ${thing}` : "this", ask = next && v.running(p) ? ` When do you expect the ${lowerStart(clip(next.revised_title || next.title, 60)).replace(/^the /, "")}?` : v.running(p) && p.end_date && !v.late(p) ? ` Does the finish on ${when(p.end_date)} still hold?` : "";
  if (/\?\s*$/.test(said)) {
    const docs = v.documents(p.id).slice(0, 2).map((a) => v.reading(a.id)?.title || a.file_name.replace(/\.[a-z]+$/i, "").replace(/[_-]+/g, " "));
    if (/\b(paper|document|report|drawing|plan|quotation|file|letter)s?\b/i.test(said) && docs.length) return { text: `${name}, the papers are in the project under Documents. The latest ${docs.length > 1 ? "are" : "is"} ${listOf(docs)}. If you need another one, say which, and we add it.` };
    if (/\bwhen\b|\bhow long\b|\bdate\b/i.test(said) && p.end_date) return { text: `${name}, by the plan ${p.name} runs from ${when(p.start_date)} to ${when(p.end_date)}${v.running(p) ? ` and stands at ${percentDone(p)}% today` : ""}. I will ask ${who.length ? listOf(who) : `the ${w.manager}`} to confirm the date for ${the} here by ${day}.` };
    if (/\b(cost|budget|price|paid|release[sd]?|money)\b/i.test(said)) return { text: `${name}, ${v.approved(p) ? `${money(p.bac)} is approved for this project${[v.knows("amount_released") && `${money(p.amount_released)} has been released`, v.knows("payments_made") && `${money(p.payments_made)} paid`].filter(Boolean).map((x) => `, ${x}`).join("").replace(/, ([^,]*paid)$/, " and $1")}` : `finance recommends ${money(p.df_recommended_amount)}, and the project is not approved yet`}. If you need the detail behind a figure, tell us which one.` };
    return { text: pick([`${name}, thank you for asking. We will check this${who.length && !who.includes(name) ? ` with ${listOf(who)}` : ""} and answer here by ${day}.`, `${name}, noted. I will come back to you here by ${day} with a clear answer${thing ? ` on the ${thing}` : ""}.`], n) };
  }
  if (/\b(change request|scope|extra|additional|more closets|above the (?:approved )?budget|costing)\b/i.test(said) || (/\b(cost|price|budget)\b/i.test(said) && /\d/.test(said)))
    return { text: pick([`Thank you, ${name}. Please put the cost and the reason into a change request${v.documents(p.id).some((a) => /pcr|change request/i.test(a.file_name)) ? ", if the one in Documents does not cover it yet" : ""}, and we take it to finance this week. Nothing extra should be ordered before it is approved.`, `Noted, ${name}. We will look at the figures with finance and answer here by ${day}. Until then please keep to the approved budget.`], n) };
  if (/\b(delay\w*|late[r]?\b|behind|slip\w*|after the (?:baseline|plan)|cannot|can't|stuck|waiting|waits? for|not yet|now expected|expected by|postponed)\b/i.test(said))
    return { text: pick([`Thank you for the clear answer, ${name}. Please put ${date ? `${date} into the schedule as the new date for ${the}` : `the new date for ${the} into the schedule`}, and tell us at once if it moves again.${v.running(p) && p.end_date && !v.late(p) ? ` What can go on in the meantime, so that the finish on ${when(p.end_date)} holds?` : " What can go on in the meantime?"}`,
      `Thank you, ${name}. ${date ? `We have noted ${date}` : "We have noted the new situation"}. What would bring it forward, and who has to decide it? If it helps, we speak to the supplier from our side as well.`], n) };
  if (date && /\b(book\w*|start\w*|come[s]?|arriv\w*|deliver\w*|visit\w*|meet\w*|fixed for|test\w*|ship\w*)\b/i.test(said))
    return { text: pick([`Thank you, ${name}. We have noted ${date}. Please post the result here the same day, with a photo if you can.${ask}`, `Good, ${name}. ${upperFirst(date)} is in our plan. Tell us here if anything moves before then.${ask}`], n) };
  if (/\b(done|finished|complete[d]?|arrived|delivered|on site|passed|are in|is in|installed|ready|handed over|running|works? well|good)\b/i.test(said)) {
    const items = v.items(p.id), here = items.filter(v.arrived);
    return { text: pick([`Thank you, ${name}, that is good progress. ${items.length && here.length ? `The portal now shows ${here.length} of ${countOf(items.length, "item")} as arrived.` : "Please keep the photos coming, they help everybody."}${ask}`, `Well done, ${name}, and please pass that on to the team.${ask || " What is the next step, and when is it due?"}`], n) };
  }
  return { text: pick([`Thank you, ${name}, noted.${ask || ` What is the next step, and when is it due?`}`, `Thank you for the update, ${name}. Please keep us posted here.${ask}`], n) };
}

// ── a lesson ──
/** What can be learned from a project, by what its own records show; the most telling first. */
function lessons(v, p) {
  const out = [], done = percentDone(p), items = v.items(p.id), left = items.filter((d) => !v.arrived(d)), here = items.filter(v.arrived), pcr = v.changes(p.id)[0], w = lowWords();
  const add = (title, category, phase, happened, well, wrong, next) => out.push({ title, category, phase, what_happened: happened, what_went_well: well || "Not recorded.", what_went_wrong: wrong || "Not recorded.", recommendation: next });
  const arrived = here.length ? `${here.length === items.length ? "All" : `${here.length} of`} ${countOf(items.length, "item")} arrived.` : "";
  if (pcr) {
    const more = Number(pcr.additional_cost) > 0, signed = (pcr.approvals || []).filter((a) => a.date).map((a) => a.date).sort(), days = signed.length > 1 ? daysBetween(signed[0], signed[signed.length - 1]) : null;
    add(more ? "Survey the whole scope before the budget is fixed" : "Try a small quantity before buying the full number", more ? "budget" : "process", "planning",
      `The change request of ${when(pcr.pcr_date)}, “${pcr.change_name}”, ${more ? `added ${money(pcr.additional_cost)} to a budget of ${money(pcr.baseline_cost)}` : "changed what is bought within the same budget"}. ${quoted(clip(pcr.problem, 260))}`,
      days != null ? `The change was signed by everybody within ${countOf(days || 1, "day")}.` : "The change was written down with its cost before anything was ordered.",
      more ? "The need was found only after the budget had been approved." : "The first quantity was planned without a trial.",
      more ? "Walk through every room and closet with the vendor before the proposal, and count what the new equipment has to connect to." : "Test one piece in daily use for two weeks, then decide on the number.");
  }
  if (p.workflow_stage === "closed" && p.actual_end_date) {
    const by = p.end_date ? daysBetween(p.end_date, p.actual_end_date) : 0;
    add(by > 0 ? "Plan a week for the last corrections" : "Hand over room by room", "schedule", "closeout", `The project finished on ${when(p.actual_end_date)}${by > 0 ? `, ${countOf(by, "day")} after its planned finish of ${when(p.end_date)}` : by < 0 ? `, ${countOf(-by, "day")} before its planned finish` : ", on its planned day"}.`,
      [arrived, Number(p.amount_released) <= Number(p.bac) ? "The approved budget was enough." : ""].filter(Boolean).join(" "), by > 0 ? `The last ${by === 1 ? "day was" : `${by} days were`} not in the plan.` : "", by > 0 ? "End the works one week before the planned finish and keep that week for the inspection and the last corrections." : "Agree the order of the handover with the users at the start, and inspect each room when it is ready.");
  }
  if (v.late(p)) add("Fix the last delivery date before promising a finish", "vendor", "execution", `The planned finish of ${when(p.end_date)} passed${p.pct_complete == null ? "" : ` with the project at ${done}%`}${left.length ? `; ${left.length === 1 ? `${itemName(left[0])} is` : `${wordFor(left.length)} items are`} still to come` : ""}.`,
    arrived, `The project ran ${countOf(daysBetween(p.end_date, v.today), "day")} past its planned finish so far.`, "Ask the supplier for a written date for every batch before the finish is announced, and plan the finish two weeks after the last one.");
  else if (v.behind(p)) add("Order what takes longest in the week of the release", "schedule", "execution", `${upperFirst(done + "%")} of the work was done with ${v.timeGone(p)}% of the time gone${left.length ? `; ${wordFor(left.length)} of ${countOf(items.length, "item")} ${left.length === 1 ? "was" : "were"} still to come` : ""}.`,
    arrived, left.length ? `The works wait for ${listOf(left.slice(0, 2).map(itemName))}.` : "Progress stayed behind the plan.", `Put the items with the longest delivery first: order them in the week the budget is released, and write their dates into the schedule.`);
  if (Number(p.amount_released) > 0 && !v.approved(p)) add("Say in writing what an early release covers", "budget", "planning", `${money(p.amount_released)} was released on ${when(p.budget_release_date) || "an early date"}, before the project was approved.`, "The preparations could start without waiting for the approval.", "What the release covers had to be asked for afterwards.", "Name the works and the limit in the release letter, and keep every order for equipment until the approval.");
  if (v.running(p) && done && !v.late(p) && !v.behind(p)) add("Short updates every week keep a project on its plan", "communication", "execution", p.end_date ? `The project stands at ${done}% with ${v.timeGone(p)}% of its time gone, on schedule.` : `The project stands at ${done}%.`,
    [arrived, v.posts(p.id).length > 1 ? `${countOf(v.posts(p.id).length, "post")} on the Updates page kept everybody informed.` : ""].filter(Boolean).join(" "), left.length ? `${upperFirst(wordFor(left.length))} ${left.length === 1 ? "item is" : "items are"} still to come.` : "", "Keep the weekly post with a photo, and name the next delivery and its date each time.");
  if (v.running(p) && !done && p.pct_complete != null) add("Agree the first day of work before the approval", "schedule", "planning", `The project was approved with a budget of ${money(p.bac)}, and no progress has been reported yet${p.start_date ? `; the planned start is ${when(p.start_date)}` : ""}.`, "The budget was approved as finance recommended it.", p.start_date && p.start_date < v.today ? "The planned start passed without a start on site." : "", `Agree the start with the contractor and the users while the proposal is under review, so that the work begins in the week of the release.`);
  if (!v.approved(p)) add("Hand in the proposal three months before the start", "process", "planning", p.workflow_stage === "pdd_not_submitted" ? `The start is planned for ${p.start_date ? when(p.start_date) : "this year"}, and the proposal has not been submitted yet.` : `The project is at ${(STAGE[p.workflow_stage] || "review").toLowerCase()}; its start is planned for ${p.start_date ? when(p.start_date) : "this year"}.`, "",
    p.start_date && daysBetween(v.today, p.start_date) < 60 ? `Only ${countOf(Math.max(0, daysBetween(v.today, p.start_date)), "day")} are left for the review and the approval.` : "", "Hand in the proposal with its quotations at least three months before the planned start, so that the reviews and the order fit in between.");
  if (items.length > 2) add("Check every delivery against the order on the day", "vendor", "execution", `${countOf(items.length, "item")} were planned for this project; ${here.length} ${here.length === 1 ? "has" : "have"} arrived so far.`, arrived, left.length ? `${upperFirst(wordFor(left.length))} ${left.length === 1 ? "item is" : "items are"} still to come.` : "", `Tick each item in the portal on the day it arrives and add a photo, so that the ${w.office} sees at once what is missing.`);
  return out;
}
const LESSON_LABELS = { process: "Process", technical: "Technical", vendor: "Vendor / Contractor", budget: "Budget", schedule: "Schedule", communication: "Communication", stakeholder: "Stakeholder", planning: "Planning", execution: "Execution", closeout: "Closeout" };
function lesson(v, p, n) {
  const had = v.by("lessons_learned_full", "project_id", p.id).map((l) => l.title), all = lessons(v, p).filter((l) => !had.includes(l.title)), l = all[n % all.length];
  if (!l) return { error: "Everything this project shows is in the register already." };
  return { text: [`Title: ${l.title}`, `Category: ${LESSON_LABELS[l.category]}`, `Phase: ${LESSON_LABELS[l.phase]}`, `What happened: ${l.what_happened}`, `What went well: ${l.what_went_well}`, `What went wrong: ${l.what_went_wrong}`, `Recommendation: ${l.recommendation}`].join("\n"), fields: { ...l } };
}

// ── a risk ──
// What usually goes wrong on works like these. `on` = the projects it fits (name, items), `like` = words that show the register has it.
const RISKS = [
  { on: /solar rooftop|solar panel|photovolt/i, like: /grid|utility|net.?meter|connection/i, title: "The grid connection is approved after the panels are ready", category: "regulatory", probability: "medium", impact: "medium",
    text: () => "The panels may only feed the network once the electricity company has agreed. If the application waits for the end of the works, finished panels stand idle.", plan: () => "Hand in the application now with the drawings of the first block, and ask for a date for the inspection." },
  { on: /network|switch|data cent|server|ups\b|erp|wi-?fi/i, like: /cut-?over|interrupt|downtime|outage/i, title: "The change-over stops daily work", category: "technical", probability: "low", impact: "high",
    text: (p) => `${p.name} replaces something that everybody uses. A failed change-over would stop teaching and office work for hours.`, plan: () => "Change over on a weekend, test the way back first and keep the old equipment connected for two weeks." },
  { on: /fire alarm/i, like: /old alarm|switched off|fire watch/i, title: "The old alarm is off before the new one works", category: "safety", probability: "low", impact: "high",
    text: (p) => `During the change parts of ${p.campus} could be without a working alarm. A fire in these hours would be found late.`, plan: () => "Run both systems side by side, change one floor at a time and put a fire watch in place on the days of the change." },
  { on: /simulator|monitor|robot|x-?ray|radiograph|microscope|dental unit|imaging|lab equipment|smart board|av upgrade/i, like: /train|key user/i, title: "The users are not trained when the equipment arrives", category: "resource", probability: "medium", impact: "medium",
    text: (p, v) => `${upperFirst(v.items(p.id)[0] ? itemName(v.items(p.id)[0]) : "The new equipment")} needs people who can run it from the first day. Without training before the delivery the room is ready but stays unused for weeks.`, plan: () => "Book the vendor's training together with the delivery date, name two key users and keep their time free." },
  { on: /refurbish|renovation|fit-?out|washroom|kitchen|upgrade.*lab|lab.*(upgrade|renovation)|ward block/i, like: /hidden|pipe|wiring|damp|old wall/i, title: "Hidden damage shows once the walls are open", category: "technical", probability: "medium", impact: "medium",
    text: (p) => `The state of the old pipes and cables at ${p.campus} is only seen when the works have begun. Repairs that nobody priced would cost both time and budget.`, plan: () => "Open two test spots before the works start, and agree unit prices for extra repairs in the contract." },
  { on: /hospital|riverside|ward|theatre|icu|pharmacy/i, like: /patient|noise|dust|infection/i, title: "The works disturb patients next door", category: "safety", probability: "medium", impact: "medium",
    text: (p) => `${p.name} is carried out in a hospital that stays open. Noise, dust and blocked corridors can reach the wards beside it.`, plan: () => "Agree quiet hours with the head nurse, seal the site against dust and keep one corridor free at all times." },
  { on: /roof|boundary wall|shade|ramp|floodlight|parking|sports|solar water|waterproof/i, like: /rain|wind|weather/i, title: "Bad weather stops the work outside", category: "schedule", probability: "medium", impact: "low",
    text: (p) => `Most of the work on ${p.name} is done in the open. A week of rain or strong wind moves every later step.`, plan: () => "Plan the open work for the driest weeks, keep covers on site and add one spare week before the finish." },
  { on: /air condition|laundry|generator|kitchen|server|ups\b|heater|gym|smart board|floodlight|kiosk/i, like: /power|electric|load|steam/i, title: "The power supply is too weak for the new load", category: "technical", probability: "medium", impact: "high",
    text: (p) => `${p.name} adds load to a supply that was laid out years ago. If the main cable is too small, the new units cannot run together.`, plan: () => "Measure the free capacity before the order, and put any new cable into the proposal." },
  { on: /furniture|locker|shelv|seating|cabinet|lounge|common room/i, like: /sample|size|damag|quality/i, title: "The delivered pieces differ from the sample", category: "vendor", probability: "low", impact: "medium",
    text: (p) => `${p.name} is made in one series. A wrong size or a poor finish would be found only when everything has arrived.`, plan: () => "Sign off one sample before the series is made, and check ten pieces of every delivery before it is accepted." },
  { on: /cctv|camera|visitor|kiosk|counselling|records|archive/i, like: /privacy|data protection|personal/i, title: "Personal data is kept longer than allowed", category: "regulatory", probability: "low", impact: "medium",
    text: (p) => `${p.name} stores information about people. Without a rule for how long it is kept and who may see it, complaints are likely.`, plan: () => "Agree in writing how long the data is kept and who has access before the system goes live." },
  { on: /licen[cs]e|e-?book|platform|software/i, like: /few|adoption|usage|readers/i, title: "Too few people use the platform in the first term", category: "resource", probability: "medium", impact: "medium",
    text: (p) => `The licences of ${p.name} are paid for from the first day. If teachers and students do not hear about them in time, a part of the budget is spent without use.`, plan: () => "Show the platform in the first week of the term and look at the usage every month." },
  { on: /cafeteria|kitchen|laundry|washroom|hostel|admission|library|gym/i, like: /stays? open|occupan|service stops|closed during/i, title: "The service stops while the old equipment is out", category: "schedule", probability: "medium", impact: "medium",
    text: (p) => `People depend on this service every day. If old and new do not overlap, ${p.campus} is without it for days.`, plan: () => "Work in two halves, so that one is always open, and tell the users the dates two weeks before." },
  // For every project
  { on: /./, when: (v, p) => !v.approved(p), like: /approv/i, title: "The approval comes later than the plan assumes", category: "schedule", probability: "medium", impact: "medium",
    text: (p) => `The start is planned for ${p.start_date ? when(p.start_date) : "this year"}, but the project is ${p.workflow_stage === "pdd_not_submitted" ? "still without a proposal" : `still at ${(STAGE[p.workflow_stage] || "review").toLowerCase()}`}. Every week of delay moves the whole plan.`, plan: () => "Answer open questions of the review within two days, and order nothing before the approval." },
  { on: /./, when: (v, p) => p.workflow_stage !== "closed", like: /price|budget request|cost more/i, title: "Prices rise before the order is placed", category: "financial", probability: "medium", impact: "medium",
    text: (p, v) => `The budget of ${money(v.approved(p) ? p.bac : p.df_recommended_amount)} rests on quotations that are only valid for a limited time. A later order could cost more than planned.`, plan: (p) => `Ask the vendors to hold their prices${p.start_date && p.start_date > todayOf(p) ? ` until ${monthName(p.start_date)}` : ""}, and place the order in the week the budget is released.` },
  { on: /./, when: (v, p) => v.running(p) && v.items(p.id).some((d) => !v.arrived(d)), like: /deliver|slip|late|behind|batch/i, title: "The last delivery moves the finish", category: "vendor", probability: "medium", impact: "medium",
    text: (p, v) => `${upperFirst(itemName(v.items(p.id).filter((d) => !v.arrived(d)).slice(-1)[0]))} is still to come, and the finish on ${when(p.end_date)} leaves little room after it.`, plan: () => "Get a written delivery date from the supplier, and plan the installation so that everything else is ready before." },
  { on: /./, like: /handover|warrant|manual|completion paper/i, title: "Papers are missing at the handover", category: "resource", probability: "low", impact: "low",
    text: () => "Warranties, manuals and test reports are easy to get before the last payment and hard to get after it. Without them the first repair is paid twice.", plan: () => "Collect the papers with every delivery, and keep the last payment until all of them are in Documents." },
];
let todayOf = () => "";
function risk(v, p, n) {
  todayOf = () => v.today;
  const about = `${p.name} ${v.items(p.id).map((d) => d.revised_title || d.title).join(" ")}`, own = v.by("project_risks", "project_id", p.id).concat(v.by("project_risks_scored", "project_id", p.id)).map((r) => `${r.title} ${r.description || ""} ${r.mitigation_plan || ""}`).join(" ");
  const fit = RISKS.filter((r) => (r.on.test(p.name) || (r.on.source !== "." && r.on.test(about))) && (!r.when || r.when(v, p)) && !r.like.test(own) && !own.includes(r.title)).sort((a, b) => (b.on.test(p.name) ? 1 : 0) - (a.on.test(p.name) ? 1 : 0));
  const r = fit[n % fit.length];
  if (!r) return { error: "The usual risks of a project like this are in the register already." };
  const f = { title: r.title, description: r.text(p, v), category: r.category, probability: r.probability, impact: r.impact, mitigation_plan: r.plan(p, v) }, label = { ...LESSON_LABELS, financial: "Financial", regulatory: "Regulatory", resource: "Resource", safety: "Safety" };
  return { text: [`Title: ${f.title}`, `Description: ${f.description}`, `Category: ${label[f.category]}`, `Probability: ${upperFirst(f.probability)}`, `Impact: ${upperFirst(f.impact)}`, `Mitigation: ${f.mitigation_plan}`].join("\n"), fields: f };
}

// ── the office's note on page 1 of the monthly report ──
function reportNote(v, context, n) {
  const title = /report "([^"]+)"/.exec(context)?.[1], reports = v.rows("board_reports").filter((r) => r.status !== "discarded").sort(newest("period")), rep = reports.find((r) => r.title === title) || reports.find((r) => r.status === "draft") || reports[0];
  const h = rep?.figures?.headline, m = rep?.figures?.month, own = /Current note: ([\s\S]+)$/.exec(context)?.[1]?.trim(), t = v.totals(v.capex), month = rep ? monthName(String(rep.period).slice(0, 7) + "-01").split(" ")[0] : "this month";
  const hot = attention(v, v.capex).slice(0, 2), wait = v.capex.filter((p) => p.workflow_stage === "mt_review"), released = h?.released_total ?? t.released, inMonth = Number(m?.released) || 0;
  const first = pick([
    `${h?.approved_count ?? t.approvedCount} of ${h?.capex_count ?? t.count} projects are approved with a budget of ${money(h?.approved_bac ?? t.approved)}; ${money(released)} has been released${inMonth ? `, ${money(inMonth)} of it in ${month}` : ""}.`,
    `${inMonth ? `In ${month} ${money(inMonth)} was released${m.released_count ? ` on ${countOf(m.released_count, "project")}` : ""}, which brings the total to ${money(released)}` : `${money(released)} has been released so far`}. ${h?.approved_count ?? t.approvedCount} of ${h?.capex_count ?? t.count} projects are approved.`], n);
  const look = hot.length ? `Worth a look: ${hot.map((x) => `${x.p.name} (${x.reasons[0].text})`).join(" and ")}.` : "No project is late, behind its plan or over budget.";
  const decide = wait.length ? `${upperFirst(wordFor(wait.length))} ${wait.length === 1 ? "project waits" : "projects wait"} for the management review, together ${money(sumOf(wait, (p) => p.df_recommended_amount))}.` : "";
  return { text: [own && polish(own, { field: "note" }), first, look, decide].filter(Boolean).join(" ").slice(0, 790) };
}

/** body = { kind, project_id?, past_project_id?, context? } → { text, fields? } or { error }. */
export function draft(v, body) {
  const kind = String(body.kind || ""), p = body.project_id ? v.project(body.project_id) : null, past = body.past_project_id ? v.pastById(body.past_project_id) : null, context = String(body.context || "");
  if (!v.isPmo) return { error: "Drafts are for the PMO." };
  const n = turnOf(`${kind}/${p?.id || past?.id || ""}`);
  if (kind === "monthly_summary") return reportNote(v, context, n);
  if (kind === "ask_status" || (kind === "ask_update" && past && !p)) return past ? askStatus(v, past, { n }) : { error: "Name the project." };
  if (!p && !(kind === "lesson" && past)) return { error: "Name the project." };
  if (kind === "ask_update") return askUpdate(v, p, { remind: /reminder/i.test(context) || (!context && !!v.waiting(p.id)), note: /Current note: ([\s\S]+)$/.exec(context)?.[1]?.trim(), n });
  if (kind === "reply") return reply(v, p, { context, n });
  if (kind === "risk") return risk(v, p, n);
  if (kind === "lesson") return p ? lesson(v, p, n) : pastLesson(v, past);
  return { error: "Unknown draft kind." };
}
function pastLesson(v, p) {
  const months = v.monthsOpen(p), why = String(p.reason_open || "").trim(), rest = Number(p.approved_amount || 0) - Number(p.released_amount || 0);
  const l = { title: p.status === "closed" ? "Close the file in the month of the handover" : "Agree the closing date together with the release", category: "process", phase: "closeout",
    what_happened: `The project of ${p.fiscal_year} is ${p.status === "closed" ? "closed" : `still open${months ? `, ${countOf(months, "month")} after its budget was released` : ""}`}.`,
    what_went_well: rest < 1 ? "The approved budget was released in full." : "Not recorded.", what_went_wrong: p.status === "closed" ? "Not recorded." : why && !/^in progress$/i.test(why) ? `${why.replace(/\.$/, "")}.` : "Not recorded.",
    recommendation: "Write down with the release what counts as finished and by when, and ask for the status every month until the project is closed." };
  return { text: [`Title: ${l.title}`, `Category: Process`, `Phase: Closeout`, `What happened: ${l.what_happened}`, `What went well: ${l.what_went_well}`, `What went wrong: ${l.what_went_wrong}`, `Recommendation: ${l.recommendation}`].join("\n"), fields: l };
}
