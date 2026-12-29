// Earned value on a visitor's own list: what a project has cost is its actual cost when the list has one, else the budget released.
import { isEven, isOwnList } from "./ownData.js";
import { tables } from "../demoStore.js";
import { metrics, underWay } from "../../data/views.mjs";
export { underWay };

const n = (v) => Number(v) || 0;
export const costOf = (r) => n(r.actual_cost) || n(r.amount_released);
/** The name of that figure: the portal calls it "Released (AC)" as long as the two agree. */
export const costName = (rows) => (!releasedKnown() || rows.some((r) => n(r.actual_cost) > 0 && Math.abs(n(r.actual_cost) - n(r.amount_released)) > 5) ? "Actual cost (AC)" : "Released (AC)");
/** Earned value of the projects that have the other side of the comparison. */
export const earnedOf = (rows, has) => rows.filter((r) => has(r) > 0).reduce((s, r) => s + n(r.earned_value), 0);
/** The budget flag of a project under way: "Not started" would be wrong beside its progress when only the cost or the budget is missing. */
export const budgetFlag = (r) => (r.budget_flag === "not_started" && ["approved", "closed"].includes(r.workflow_stage) && n(r.pct_complete) > 0 ? (n(r.bac) > 0 ? "no_cost" : "no_budget") : r.budget_flag);

/** Performance on a visitor's own list. Earned value stands beside the plan, and beside the cost, of the same projects only; what is spent is
 *  the cost of everything under way, as in the table below. null = the sample, whose figures cover the same projects anyway. */
export function ownSums(rows) {
  if (!isOwnList()) return null;
  const S = (list, f) => list.reduce((s, r) => s + n(f(r)), 0), known = rows.filter((r) => n(r.pct_complete) > 0);
  const paired = known.filter((r) => n(r.bac) > 0 && costOf(r) > 0), planned = known.filter((r) => n(r.planned_value) > 0);
  return { going: rows.length, known: known.length, cost: costKnown() ? S(rows, costOf) : null, costN: paired.length, costOf: S(paired, costOf), earnedOfCost: S(paired, (r) => r.earned_value),
    planN: planned.length, plan: S(planned, (r) => r.planned_value), earnedOfPlan: S(planned, (r) => r.earned_value), earned: S(known, (r) => r.earned_value) };
}
const some = (k, all) => (k < all ? ` in ${k} of ${all} projects` : "");
/** The line under the headline and under the cards. */
export function ownLine(s, fmt, name, late, unknown, over) {
  if (!s.going) return "The figures come once an approved project of your list is under way";
  const cost = s.cost == null ? "cost not in your list" : `${fmt(s.cost)} ${name.replace(/^./, (c) => c.toLowerCase())}`;
  return [s.known ? (s.planN ? `Earned ${fmt(s.earnedOfPlan)} of ${fmt(s.plan)} planned${some(s.planN, s.going)}` : `Earned ${fmt(s.earned)}${some(s.known, s.going)}`) : "Progress not in your list", cost, __dmLim("anyEnd") === false ? "no planned dates" : `${late} delayed`, unknown > 0 && __dmLim("anyEnd") !== false && `schedule of ${unknown} not known`, s.costN > 0 && `${over} over budget`].filter(Boolean).join(" · ");
}
/** The headline: what can be judged, and of how many projects. */
function ownTitle(rows, cost, schedule) {
  const s = ownSums(rows), all = `${s.going} ${s.going === 1 ? "project" : "projects"} under way`;
  if (!s.known) return rows.some((r) => r.pct_complete == null) ? `${all}: your list does not say how much is done` : `${all}: no progress reported yet`;
  const say = (what, v, k, good, bad, none, limit) => (v == null ? none : k < s.going / 2 ? `${what} known for only ${k}` : v >= limit ? good : bad);
  return `${all}: ${say("cost", cost, s.costN, "cost on track", "cost overrunning", "no cost recorded", __dmLim("cpi"))}, ${say("schedule", schedule, s.planN, "schedule on track", "schedule behind", "no planned dates", __dmLim("spi"))}`;
}
/** The cards "On schedule", "Delayed" and "Over budget": [figure, line]. k: { approved, onTime, delayed, undated, unknown, over }. */
const NO_DATES = ["—", "No planned dates"], blind = (k) => (k.undated > 0 && k.undated === k.approved) || (k.unknown > 0 && __dmLim("anyEnd") === false);
export const onTimeCard = (k, usual) => (blind(k) ? NO_DATES : k.unknown > 0 ? [k.onTime || "—", k.onTime ? `${k.unknown} more: progress not in your list` : "Progress not in your list"] : [k.onTime, k.undated > 0 ? `${k.undated} more: no planned dates` : usual]);
export const lateCard = (k, usual) => (blind(k) ? NO_DATES : [k.delayed, k.unknown > 0 && __dmLim("progress") === false ? "Planned finish has passed" : usual]);
export const overCard = (k, usual) => (k.unknown > 0 && !k.over && __dmLim("progress") === false ? ["—", "Progress not in your list"] : [k.over, usual]);
export const cardsOf = (d) => ({ approved: d.approved_count, onTime: d.on_time_count, delayed: d.delayed_count, undated: d.undated_count, unknown: d.unknown_count, over: d.over_budget_count });
/** Under the gauges: how many projects the index speaks of. */
export const covered = (d, k) => (d.going_count ? `${k} of ${d.going_count} under way` : `${d.reporting_progress_count ?? 0} of ${d.total_projects ?? 0} ${(d.total_projects ?? 0) === 1 ? "project" : "projects"}`);
/** Is there any cost in the list, and what stands in a cell for one project: a dash where the list gives none. */
export const costKnown = () => said("actual_cost") || releasedKnown();
export const costCell = (r, fmt) => (isOwnList() && !costOf(r) ? "—" : fmt(costOf(r)));
/** The two chips of a row: work that is done without a planned finish is "Closed", and a budget nobody can judge has no chip. */
export const scheduleChip = (r) => (r.workflow_stage === "closed" && r.schedule_flag === "no_dates" ? "closed" : r.schedule_flag);
export const budgetSaid = (r) => r.budget_flag !== "not_known" && !(isOwnList() && !costKnown());
/** Under "Payments made" on a project's page. */
export const paidSub = (paid, rel) => (rel && paid ? `${Math.round(paid / rel * 100)}% of released` : isOwnList() && paid ? "From your list" : !paymentsKnown() ? "Not in your list" : "No payments recorded");
/** Words under "Payments made": nobody at Finance has confirmed a figure of the visitor's own list. */
export const paidNote = () => (isOwnList() ? "From your list" : "Finance-confirmed transfers");

/** Performance: the headline. */
export function executingTitle(rows, cost, schedule) {
  if (rows.length && isOwnList()) return ownTitle(rows, cost, schedule);
  if (!rows.length) return isOwnList() ? "No approved project has progress yet" : "No project is executing with progress and budget released yet";
  const say = (v, good, bad, none, limit = 0.95) => (v == null ? none : v >= limit ? good : bad);
  return `${rows.length} ${rows.length === 1 ? "project" : "projects"} executing${rows.every((r) => n(r.amount_released) > 0) ? " with budget released" : ""}: ${say(cost, "cost on track", "cost overrunning", "no cost recorded", __dmLim("cpi"))}, ${say(schedule, "schedule on track", "schedule behind", "no planned dates", __dmLim("spi"))}`;
}

/** Dashboard: the line under "This year's budget, from request to payment". Only the steps that have an amount to compare with. */
export const budgetLine = (pc, su, df, ap, rl, pd) => [su > 0 && `${pc(df, su)} of the SU request recommended by DF`, df > 0 && `${pc(ap, df)} of DF approved`, !releasedKnown() ? (pd == null ? "releases and payments not in your list" : "releases not in your list") : rl > 0 && (pd == null ? "payments not in your list" : `${pc(pd, rl)} of released funds paid`)].filter(Boolean).join(" · ") || "No amounts recorded yet";

const capexNow = () => tables.projects.filter((p) => (p.portfolio || "capex") === "capex");
/** Does the list say when anything was released? Without a day, no month can be said to have had a release. */
export const releaseDated = () => !isOwnList() || capexNow().some((p) => n(p.amount_released) > 0 && p.budget_release_date);
/** What of the recommended budgets the monthly plan of an own list leaves out, because its months lie before or after this fiscal year. */
export const outsideYear = () => (isOwnList() ? Math.max(0, Math.round(capexNow().reduce((s, p) => s + n(p.df_recommended_amount), 0) - tables.project_cashflows.reduce((s, r) => s + (r.bucket === "investment" ? 0 : n(r.amount)), 0))) : 0);
/** How the plan came about, in one short line. outside: what falls outside the year (0 while the page is filtered). */
export function planLine(outside, fmt) {
  const rows = capexNow().filter((p) => n(p.df_recommended_amount) > 0), blind = rows.filter((p) => !p.start_date || !p.end_date).length;
  const how = !blind ? "each budget is spread evenly over its planned months" : blind === rows.length ? "your list has no planned dates, so each budget is spread evenly over FY 2026-27" : "each budget is spread evenly over its planned months, those without both dates over FY 2026-27";
  return how + (Math.round(outside) > 0 ? ` · ${fmt(outside)} of the plan falls outside FY 2026-27` : "");
}
/** Project Cashflows: what the monthly profile says above the chart. */
export function cashLine(usual, peak, evenly, fmt, outside = 0) {
  if (!isOwnList()) return usual;
  if (!peak?.total) return "No monthly plan yet: it needs a recommended budget and planned dates";
  return `${peak.flat ? "Every month carries the same," : `${peak.label} carries the heaviest load at`} ${fmt(peak.total)}${evenly ? ` · ${planLine(outside, fmt)}` : ""}`;
}
/** The peak of a plan; of a plan that is the same in every month there is none. */
export const peakOf = (peak, monthly) => (isOwnList() && peak?.total > 0 && monthly.length === 12 && monthly.every((x) => Math.abs(x.total - peak.total) <= Math.max(12, peak.total * 0.002)) ? { ...peak, flat: true, month: null, label: "Every month" } : peak);
/** Monthly Report: the sentence about the plan, for a plan that was spread evenly; null = the report's own. */
export const reportPlan = (plan, df, fmt) => (isEven(tables.project_cashflows) ? `The monthly plan holds PKR ${fmt(plan)} in FY 2026-27: ${planLine(df - plan, (v) => `PKR ${fmt(v)}`)}.` : null);
/** … and under the chart that compares it with the releases. released: the projects with a released amount. */
export function releaseLine(released) {
  if (!releasedKnown()) return "Your list has no released amounts, so only the plan is drawn.";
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
    : !releasedKnown() ? { tone: "watch", title: "Releases are not in your list", body: "Only the plan is drawn. Say in the import window which column holds the released budget, and it is drawn beside it." }
      : { tone: "watch", title: "No release recorded yet", body: "Nothing is released so far, so only the plan is drawn." };
}
/** true when the visitor's list names neither organisations nor segments: one bar called "Unclassified" would tell nothing. */
export const noUnits = (...names) => isOwnList() && names.flat().every((k) => k === "Unclassified");

/** Late, as every page counts it: an active project whose schedule flag (data/views.mjs) says so. Worked out from the planned dates and the
 *  % complete; a list's own mark counts only where that cannot be done. */
export const isLate = (p, now) => p.workflow_stage === "approved" && metrics(p, String(now || new Date().toISOString()).slice(0, 10)).schedule_flag === "delayed";
/** Monthly report: the late projects of the visitor's list, the latest first: the first ten, and how many there are. */
export function behindPlan(projects, now) {
  if (!isOwnList()) return { behind_plan: [], behind_count: 0 };
  const day = String(now).slice(0, 10), today = Date.parse(day), since = (iso) => Math.round((today - Date.parse(iso)) / DAY), days = (k) => `${k} ${k === 1 ? "day" : "days"} ago`;
  const all = projects.filter((p) => isLate(p, day)).map((p) => {
    const done = Math.round(n(p.pct_complete)), gone = Math.round(metrics(p, day).time_elapsed_fraction * 100), id = p.id, name = p.name;
    if (p.end_date && since(p.end_date) > 0 && done < 100) return { id, name, rank: 1e4 + since(p.end_date), text: `planned finish passed ${days(since(p.end_date))}${p.pct_complete == null ? "" : `, ${done}% done`}` };
    if (p.manual_schedule_flag) return { id, name, rank: 0, text: "marked as late" };
    return { id, name, rank: gone - done, text: done > 0 ? `${done}% done with ${gone}% of the time gone` : `not begun, planned start was ${days(since(p.start_date))}` };
  }).sort((a, b) => b.rank - a.rank);
  return { behind_plan: all.slice(0, 10), behind_count: all.length };
}

// ── what the list does not say ──
/** false while a visitor's list has given no payments at all: neither in a column of its own nor typed in since. A column full of zeros is an answer. */
const said = (field, elsewhere = () => false) => {
  if (!isOwnList()) return true;
  const capex = tables.projects.filter((p) => (p.portfolio || "capex") === "capex");
  return capex.some((p) => n(p[field]) > 0) || elsewhere(capex) || (tables.activity_log || []).some((e) => e.action === "import" && e.entity_type === "projects" && e.details?.has?.includes(field));
};
export const paymentsKnown = () => said("payments_made", (capex) => { const ids = new Set(capex.map((p) => p.id)); return (tables.project_payments || []).some((p) => ids.has(p.project_id)); });
/** The same for the released budget: false = the list has no such column, so it is a dash and "Not in your list", never 0 and never 0%. */
export const releasedKnown = () => said("amount_released");
/** A released amount for a page: null (a dash) while the list does not say. */
export const releasedOr = (v) => (releasedKnown() ? v : null);
/** Why CPI or SPI is a dash: of the portfolio (d) or of one project (p). */
export function whyNoIndex(which, d, p) {
  if (p && p.pct_complete == null) return "progress not in your list";
  if (!p && !(d.reporting_progress_count > 0) && __dmLim("unknown") > 0) return "Progress not in your list";
  if (p) return !(n(p.pct_complete) > 0) ? "no progress reported yet" : !(n(p.bac) > 0) ? "no approved budget" : which === "cpi" ? "no cost recorded" : p.schedule_flag === "no_dates" || !p.end_date ? "no planned dates" : "nothing planned yet";
  return !(d.reporting_progress_count > 0) ? "No progress reported yet" : which === "cpi" ? "No cost recorded" : __dmLim("dates") === false ? "No planned dates" : "Nothing planned yet";
}
/** Sites: the first line. */
export function scheduleLine(k) {
  if (!k.approved) return `No project executing yet · ${k.closed} closed`;
  const rest = Math.max(0, k.approved - k.onTime - k.delayed - k.undated - (k.unknown || 0));
  if (k.unknown && __dmLim("anyEnd") === false) return ["Neither planned dates nor progress in your list", `${k.closed} closed`].join(" · ");
  if (k.unknown) return [k.onTime && `${k.onTime} of ${k.approved} active projects on schedule`, k.onTime || __dmLim("progress") !== false ? `${k.delayed} delayed` : `${k.delayed} of ${k.approved} active projects past the planned finish`, `${k.unknown} not known: progress not in your list`, rest && `${rest} not started`, k.undated && `${k.undated} without planned dates`, `${k.closed} closed`].filter(Boolean).join(" · ");
  const end = `${rest ? ` · ${rest} not started` : ""}${k.undated ? ` · ${k.undated} without planned dates` : ""} · ${k.closed} closed`;
  return k.undated === k.approved ? `${k.approved} active ${k.approved === 1 ? "project" : "projects"} · schedule not known, the list has no planned dates · ${k.closed} closed` : `${k.onTime} of ${k.approved} active projects on schedule · ${k.delayed} delayed${end}`;
}
/** The assistant and the briefing: "on schedule" is only said about projects that have dates. Works on the finished answer. */
export function onlyWhatIsKnown(answer) {
  if (!isOwnList() || !answer || typeof answer !== "object") return answer;
  const going = tables.projects.filter((p) => (p.portfolio || "capex") === "capex" && p.workflow_stage === "approved"), blind = going.filter((p) => !p.end_date), all = going.length > 0 && blind.length === going.length;
  const noPay = !paymentsKnown();
  if (!blind.length && !noPay) return answer;
  const NOT = "without planned dates the schedule is not known", names = blind.map((p) => p.name).filter(Boolean), none = tables.projects.every((p) => !p.end_date);
  const line = (s) => {
    let t = s.replace(/\bAll (\d+) running projects are on schedule/, (_, k) => (all ? `${k} projects are running; ${NOT}` : `The running projects with planned dates are on schedule`))
      .replace(/^Your projects are on their plan/, all ? `Your list has no planned dates, so the schedule is not known` : "Your projects with planned dates are on their plan");
    if (noPay) t = t.replace(/\*\*[^*\d]*0\*\* has been paid( [^.*]*?)? out of (\*\*[^*]+\*\*) released/, (_, where = "", sum) => `${sum} has been released${where}. What has been paid is not known: the list has no payments`)
      .replace(/ has been released and (?:[A-Z]{3}|[$€£])?\s*0 paid\./, " has been released. Payments are not in the list.").replace(/(?: and|,) (?:[A-Z]{3}|[$€£])?\s*0 paid\b/g, "")
      .replace(/(\S+\s?\S+) of the released budget has not been paid out yet; please say what it is for and when the next invoice is due\./, "Please say how much of the released $1 has been paid, and when the next invoice is due.");
    if (all) t = t.replace(/ Of (\d+) approved projects? 0 are on schedule, 0 behind their plan and (\d+) over budget\./, (_, n1, over) => ` Of ${n1} approved ${n1 === "1" ? "project" : "projects"} ${over} ${over === "1" ? "is" : "are"} over budget; ${NOT}.`).replace(/\bNo (?:running )?project( [^.]*?)? is (?:behind its plan|past its planned finish)( today)?\./g, (_, where = "") => `Whether a project${where} is behind is not known: the list has no planned dates.`)
      .replace(/\bNothing( of it)? is late(?:, behind its plan| or behind its plan)?( or over budget)?\./g, (_, a = "", b = "") => (b ? `Nothing${a} is over budget; ${NOT}.` : `${NOT[0].toUpperCase()}${NOT.slice(1)}.`))
      .replace(/no project is past its planned finish, behind its plan or over budget/, `no project is over budget; ${NOT}`).replace(/No project is late, behind its plan or over budget/, `No project is over budget; ${NOT}`)
      .replace(/ is not behind its plan and not over budget/g, " is not over budget");
    if (none) t = t.replace(/^\*\*0 projects\*\* have a planned (?:finish|start) in [^.]*\./, "The list has no planned dates, so what is due is not known.");
    for (const name of names) if (t.includes(name)) {
      t = t.replace(name + " has not started; no planned dates are recorded.", `No planned dates are recorded for ${name}, so its schedule is not known.`);
      t = t.split("\n").map((row) => { const at = row.indexOf(name); return at < 0 ? row : row.slice(0, at) + row.slice(at).replace(/^([^.|]*? is \d+% complete) and (?:on its plan|on schedule)(?:: \d+% of its time has gone)?/, "$1"); }).join("\n");
    }
    return t;
  };
  const walk = (x) => (typeof x === "string" ? line(x) : Array.isArray(x) ? x.map(walk) : x && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) : x);
  const said = walk(answer);
  if (noPay && /not yet paid|nothing has been paid|is not paid yet|nothing paid yet/i.test(String(said.answer || ""))) Object.assign(said, { answer: "What has been paid is not known: the list has no payments. What has been released stands on the dashboard.", headline: null, projects: [] });
  if ((noPay && said.headline?.label === "payments made") || (none && /planned (?:finish|start)/.test(said.headline?.label || ""))) said.headline = null;
  return said;
}
