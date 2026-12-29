// Earned value on a visitor's own list: what a project has cost is its actual cost when the list has one, else the budget released.
import { isOwnList } from "./ownData.js";

const n = (v) => Number(v) || 0;
export const costOf = (r) => n(r.actual_cost) || n(r.amount_released);
/** The name of that figure: the portal calls it "Released (AC)" as long as the two agree. */
export const costName = (rows) => (rows.some((r) => n(r.actual_cost) > 0 && Math.abs(n(r.actual_cost) - n(r.amount_released)) > 5) ? "Actual cost (AC)" : "Released (AC)");
/** Earned value of the projects that have the other side of the comparison. */
export const earnedOf = (rows, has) => rows.filter((r) => has(r) > 0).reduce((s, r) => s + n(r.earned_value), 0);
/** The budget flag of a project under way: "Not started" would be wrong beside its progress when only the cost or the budget is missing. */
export const budgetFlag = (r) => (r.budget_flag === "not_started" && ["approved", "closed"].includes(r.workflow_stage) && n(r.pct_complete) > 0 ? (n(r.bac) > 0 ? "no_cost" : "no_budget") : r.budget_flag);

/** Performance: the headline. */
export function executingTitle(rows, cost, schedule) {
  if (!rows.length) return isOwnList() ? "No approved project has progress yet" : "No project is executing with progress and budget released yet";
  const say = (v, good, bad, none, limit = 0.95) => (v == null ? none : v >= limit ? good : bad);
  return `${rows.length} ${rows.length === 1 ? "project" : "projects"} executing${rows.every((r) => n(r.amount_released) > 0) ? " with budget released" : ""}: ${say(cost, "cost on track", "cost overrunning", "no cost recorded", __dmLim("cpi"))}, ${say(schedule, "schedule on track", "schedule behind", "no planned dates", __dmLim("spi"))}`;
}

/** Dashboard: the line under "This year's budget, from request to payment". Only the steps that have an amount to compare with. */
export const budgetLine = (pc, su, df, ap, rl, pd) => [su > 0 && `${pc(df, su)} of the SU request recommended by DF`, df > 0 && `${pc(ap, df)} of DF approved`, rl > 0 && `${pc(pd, rl)} of released funds paid`].filter(Boolean).join(" · ") || "No amounts recorded yet";

/** Project Cashflows: what the monthly profile says above the chart. */
export function cashLine(usual, peak, evenly, fmt) {
  if (!isOwnList()) return usual;
  if (!peak?.total) return "No monthly plan yet: it needs a recommended budget and planned dates";
  return `${peak.label} carries the heaviest load at ${fmt(peak.total)}${evenly ? " · each budget is spread evenly over its planned months" : ""}`;
}
/** … and under the chart that compares it with the releases. released: the projects with a released amount. */
export function releaseLine(released) {
  const dated = released.filter((r) => r.budget_release_date).length;
  return dated ? `Release dates are recorded against ${dated} ${dated === 1 ? "project" : "projects"}, so the actual line reflects only those.`
    : released.length ? "The released amounts have no release dates, so only the plan is drawn." : "No budget release recorded yet, so only the plan is drawn.";
}

// ── a list without releases is not "behind": it does not say ──
const DAY = 864e5, releases = (rows) => rows.filter((r) => n(r.amount_released) > 0);
/** true when nothing in the visitor's list can be drawn as released: no release at all, or none with a date. */
export const planOnly = (rows) => isOwnList() && !releases(rows).some((r) => r.budget_release_date);
export const releasedAll = (rows, dated) => (isOwnList() ? releases(rows).reduce((s, r) => s + n(r.amount_released), 0) : dated);
/** What stands above the chart then, in place of "Release is well behind plan". */
export function releaseNote(usual, rows, fmt) {
  if (!usual || !planOnly(rows)) return usual;
  const all = releasedAll(rows, 0);
  return all > 0 ? { tone: "watch", title: "Released, without release dates", body: `${fmt(all)} is released. Your list gives no release dates, so only the plan is drawn.` }
    : { tone: "watch", title: "No release recorded yet", body: "Your list has no released amounts, so only the plan is drawn." };
}
/** true when the visitor's list names neither organisations nor segments: one bar called "Unclassified" would tell nothing. */
export const noUnits = (...names) => isOwnList() && names.flat().every((k) => k === "Unclassified");

/** Monthly report: projects of the visitor's list behind their own dates, the latest first, at most ten. */
export function behindPlan(projects, now) {
  if (!isOwnList()) return [];
  const today = Date.parse(String(now).slice(0, 10));
  return projects.filter((p) => p.workflow_stage === "approved" && p.end_date && !p.actual_end_date && n(p.pct_complete) < 100).map((p) => {
    const from = Date.parse(p.start_date || ""), to = Date.parse(p.end_date), done = Math.round(n(p.pct_complete)), days = Math.round((today - to) / DAY);
    const gone = from < to ? Math.round(Math.min(1, Math.max(0, (today - from) / (to - from))) * 100) : null;
    if (days > 0) return { id: p.id, name: p.name, rank: 1e4 + days, text: `planned finish passed ${days} ${days === 1 ? "day" : "days"} ago, ${done}% done` };
    return done > 0 && gone > 0 && done / gone < 0.95 ? { id: p.id, name: p.name, rank: gone - done, text: `${done}% done with ${gone}% of the time gone` } : null;
  }).filter(Boolean).sort((a, b) => b.rank - a.rank).slice(0, 10);
}
