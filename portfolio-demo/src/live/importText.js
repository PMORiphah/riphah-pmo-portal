// The words of the preview: how the list was read, what follows from it, what to check. Plain sentences for somebody who has never seen
// the portal. Words of the portal ("campus", "project manager") follow "Make it yours" on screen; what the visitor wrote is wrapped by
// asTyped(), so it stays as they wrote it.
import { noteLines, MOST_PROJECTS } from "./readFile.js";

const SWAPPED = /\b(campus(?:es)?|sites?|project managers?|managers?|pms?|pmo|pkr|rupees?|project management office|your organisation)\b/gi;
/** The visitor's own text: an invisible joiner after the first letter keeps "Campus Wi-Fi" from being changed by the word swap. */
export const asTyped = (text) => String(text ?? "").replace(SWAPPED, (w) => w[0] + "\u2060" + w.slice(1));
const num = (n) => n.toLocaleString("en"), count = (n, one, many = one + "s") => `${num(n)} ${n === 1 ? one : many}`;
const both = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`), quoted = (list) => both(list.map((x) => `“${asTyped(x)}”`));
export const unitName = (scale, currency) => (scale === 1 ? `whole amounts in ${currency}` : `${scale === 1e3 ? "thousands" : scale === 1e6 ? "millions" : scale === 1e9 ? "billions" : `units of ${num(scale)}`} of ${currency}`);

/** Fields as the preview names them. */
export const FIELD_NAMES = {
  code: "Project ID", name: "Project name", campus: "Campus", manager: "Project manager", workflow_stage: "Stage", priority: "Priority", budget: "Budget", su_requested_amount: "Requested budget",
  df_recommended_amount: "Recommended budget", bac: "Approved budget", amount_released: "Budget released", payments_made: "Payments made", actual_cost: "Actual cost", pct_complete: "% complete",
  start_date: "Planned start", end_date: "Planned finish", actual_start_date: "Actual start", actual_end_date: "Actual finish", budget_release_date: "Release date", pcd_received_date: "Completion document received",
  cost_center_name: "Cost centre", sector_name: "Segment", region_name: "Region", segment_name: "Organisation", strategic_priority: "Strategic priority", fiscal_year: "Fiscal year", project_type: "Project type",
  notes: "Notes", is_carry_forward: "Carry forward", scope_change: "Change in scope", pcr: "Change request", payments_pending: "Payments pending", manual_schedule_flag: "Schedule status",
  manual_budget_flag: "Budget status", duration_months: "Duration",
};
export const PRIORITY_NAMES = { top_priority: "1st priority", second_priority: "2nd priority", third_priority: "3rd priority", carry_forward: "Carry forward" };

/**
 * plan: from planImport(); { currency, stageLabel(stage) } → { read, left, check }: lists of lines, the most important first.
 * read = how the list was read and what follows from it; left = rows that are no projects; check = what a person should look at.
 */
export function importLines(plan, { currency, stageLabel, keep = false, manager = "" }) {
  const { facts, says } = plan, mine = asTyped(currency), read = [], check = [];
  const label = (stage) => `“${stageLabel(stage)}”`, are = (n) => (n === 1 ? "is" : "are"), says_ = (n, one, many) => (n === 1 ? one : many);

  // ── amounts ──
  for (const [cur, rate] of facts.converted) read.push(`Amounts in ${asTyped(cur)} become ${mine} at the demo's own rate: 1 ${asTyped(cur)} = ${+rate.toPrecision(4)} ${mine}.`);
  for (const { said, currency: cur, scale } of facts.unitLines) read.push(`The line “${asTyped(said)}” sets the unit: amounts are read as ${unitName(scale, asTyped(cur))}.`);
  if (facts.assumed) read.push(`${quoted(facts.assumed.heads.slice(0, 3))}: no currency in the heading, read as ${asTyped(facts.assumed.currency)} like ${facts.assumed.like ? `“${asTyped(facts.assumed.like)}”` : "the rest of the list"}.`);
  if (facts.free.heads.length) read.push(`No unit is given for ${quoted(facts.free.heads.slice(0, 3))}: read as ${unitName(facts.free.scale, asTyped(facts.free.currency))}.`);
  if (facts.adopted) check.push(`Amounts are in ${asTyped(facts.adopted)}, a currency the demo has no rate for. They are kept as they stand and shown as ${mine}.`);
  if (facts.leftOut.length) check.push(`Amounts in ${both(facts.leftOut.map(asTyped))} are left out: the demo has no rate for ${says_(facts.leftOut.length, "it", "them")}.`);
  if (facts.found > plan.rows.length && facts.found > MOST_PROJECTS) check.push(`The list has ${num(facts.found)} projects. The demo keeps the first ${num(MOST_PROJECTS)} in your browser.`);
  const known = plan.rows.length - plan.added;
  if (facts.noAmounts) check.push(!known ? "No amounts were found in this list, so every budget reads 0." : `No amounts were found in this list: ${count(known, "known project")} ${says_(known, "keeps its", "keep their")} budget${plan.added ? `, ${count(plan.added, "new project")} ${says_(plan.added, "reads", "read")} 0` : ""}.`);

  if (facts.unusedAmounts.length) check.push(`Not used: the amounts under ${quoted(facts.unusedAmounts.slice(0, 5))}. The portal has no column for ${says_(facts.unusedAmounts.length, "it", "them")}.`);
  if (!keep && manager && plan.rows.length && !plan.rows.some((row) => row.leads.length)) read.unshift(`Your list names no project managers. ${manager} from the sample ${plan.rows.length === 1 ? "gets the project" : "gets every second project"}, so that the project manager’s view has something to show.`);

  // ── budget and approval ──
  if (says.budgetForRecommended) read.push("The list has no recommended amounts: the approved budget is used for them too.");
  if (says.approvedByBudget) read.push(`${count(says.approvedByBudget, "project")} with an approved budget and no status ${says_(says.approvedByBudget, "counts", "count")} as ${label("approved")}.`);
  if (says.heldBack) read.push(`${count(says.heldBack, "project")} ${are(says.heldBack)} not approved yet: ${says_(says.heldBack, "its amount", "their amounts")} under “${asTyped(facts.approvedHead)}” ${says_(says.heldBack, "counts", "count")} as recommended.`);
  if (says.worked) read.push(`${count(says.worked, "project")} with work done but no status ${says_(says.worked, "counts", "count")} as ${label("approved")}${says.workedDone ? ` (${num(says.workedDone)} at 100% as ${label("closed")})` : ""}${says.workedBudget ? `, with ${says_(says.worked, "its", "their")} budget as the approved budget` : ""}.`);
  if (says.noStage) read.push(`${count(says.noStage, "project")} without a status ${says_(says.noStage, "starts", "start")} at ${label("identified")}.`);

  // ── progress and dates ──
  const begun = says.begun + plan.stageWords.reduce((n, w) => n + w.startSet, 0);
  // Where the planned start is missing or still ahead, something else has to serve as the start: say what.
  const instead = [[says.begunRelease, "on the release of the budget"], [says.begunFinish, "on the planned finish"], [says.begunToday, "today"]].filter(([n]) => n), late = instead.reduce((n, [x]) => n + x, 0), onPlan = begun - late;
  if (onPlan) read.push(`${count(onPlan, "project")} with work done ${says_(onPlan, "counts", "count")} as started on ${says_(onPlan, "its", "their")} planned start.`);
  if (late) read.push(`${count(late, "project")} with work done ${says_(late, "has", "have")} no planned start that has passed, so ${says_(late, "it counts", "they count")} as started ${instead.length === 1 ? instead[0][1] : both(instead.map(([n, when]) => `${when} (${num(n)})`))}.`);
  if (says.ended) read.push(`${count(says.ended, "finished project")} ${says_(says.ended, "takes", "take")} the planned finish as the actual finish.`);
  if (says.fullByStage) read.push(`${count(says.fullByStage, "closed project")} without a percentage ${says_(says.fullByStage, "counts", "count")} as 100% done.`);
  if (facts.shares.length) read.push(`${quoted(facts.shares)} holds shares: 0.35 is read as 35%.`);
  if (facts.roughDates.length) read.push(`Months and quarters under ${quoted(facts.roughDates)} count from their first day for a start, to their last day for a finish.`);
  if (facts.dates) read.push(`“${facts.dates.example}” could be read both ways: read with the ${facts.dates.dayFirst ? "day" : "month"} first.`);
  if (says.noProgress) read.push("The list does not say how much work is done, so approved projects show 0%.");
  if (says.evenPlan) read.push(`No monthly plan in the list: ${says.evenPlan === 1 ? "the budget of 1 project is" : `the budgets of ${num(says.evenPlan)} projects are`} spread evenly from planned start to planned finish.`);
  if (says.otherManager) read.push(`${count(says.otherManager, "known project")} ${says_(says.otherManager, "gets", "get")} another project manager.`);
  if (says.typed) read.push(`${count(says.typed, "project")} without a project type ${says_(says.typed, "counts", "count")} as Budgeted.`);
  if (facts.unusedSheets.length) read.push(`Not read: the ${says_(facts.unusedSheets.length, "sheet", "sheets")} ${quoted(facts.unusedSheets)}.`);

  const lines = (list) => noteLines(list).map((line) => asTyped(line) + ".");
  return { read, left: lines(plan.notes.filter((n) => n.left)), check: [...check, ...lines(plan.notes.filter((n) => !n.left))] };
}
