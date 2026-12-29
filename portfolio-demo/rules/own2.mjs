// What the pages say after a visitor has brought an own project list (src/live/): a list that gives no releases, no accreditation
// programme or no organisations is not "behind" or "0%", it simply does not say. Used by brand.mjs right after the contrast rules.
const HELPERS = "../portfolio-demo/src/demoImport.js";
export const OWN2_RULES = [
  // ── one, not "1 proposals" ──
  ["dashboard: one proposal not submitted", "text:`${d.pdd_not_submitted_count} PDDs not submitted`", 'text:`${d.pdd_not_submitted_count} PDD${d.pdd_not_submitted_count === 1 ? "" : "s"} not submitted`'],

  // ── the plan alone, when nothing can be drawn as released ──
  ["chart: plan only", 'fmt, isMobile, gapName = "Behind plan" }) {', 'fmt, isMobile, gapName = "Behind plan", planOnly = false }) {'],
  ["chart: no line at zero", "const plan = r.planned ?? 0, act = r.actual ?? 0;", "if (planOnly) return { ...r, actual: null, gap: null };\n      const plan = r.planned ?? 0, act = r.actual ?? 0;"],
  ["chart: redrawn when that changes", "}, [rawData, todayKey]);", "}, [rawData, todayKey, planOnly]);"],
  ["chart: no gap then", '{todayLabel && (\n          <Area type="monotone" dataKey="gap"', '{todayLabel && !planOnly && (\n          <Area type="monotone" dataKey="gap"'],
  ["chart: no name for it", '<Area type="monotone" dataKey="actual" name="Actual"', '<Area type="monotone" dataKey="actual" legendType={planOnly ? "none" : "line"} name="Actual"'],

  // ── dashboard ──
  ["App: helpers for own lists", 'import { OriginalBudget } from "./OriginalBudget.jsx";', `import { OriginalBudget } from "./OriginalBudget.jsx";\nimport { planOnly, releasedAll, releaseNote, noUnits } from "${HELPERS}";`],
  ["dashboard: released without a date counts", "const actTotal  = data[data.length - 1].actual;", "const actTotal  = releasedAll(fyProjects, data[data.length - 1].actual), noDates = planOnly(fyProjects), nothing = noDates && !actTotal;"],
  ["dashboard: colour of that share", "color: T.textOf(pct < 25 ? T.danger : pct < 60 ? T.warning : T.positive) }}>\n                    {pct.toFixed(1)}%", 'color: nothing ? T.muted : T.textOf(pct < 25 ? T.danger : pct < 60 ? T.warning : T.positive) }}>\n                    {nothing ? "—" : `${pct.toFixed(1)}%`}'],
  ["dashboard: colour of its note", 'tone={pct < 25 ? T.danger : T.positive}\n                  title="Portfolio release progress"', 'tone={nothing ? T.info : pct < 25 ? T.danger : T.positive}\n                  title="Portfolio release progress"'],
  ["dashboard: line above the chart", "insight={planTotal > 0 ? {", "insight={releaseNote(planTotal > 0 ? {"],
  ["dashboard: end of that line", "${pct.toFixed(1)}% of the recommended portfolio.`,\n            } : null} />", "${pct.toFixed(1)}% of the recommended portfolio.`,\n            } : null, fyProjects, fmtM)} />"],
  ["dashboard: the chart itself", '<PlannedActualChart T={T} data={data} gapName="Started, not yet released"', '<PlannedActualChart T={T} data={data} planOnly={noDates} gapName="Started, not yet released"'],
  ["dashboard: line under the chart", '<div style={{ display:"flex", alignItems:"flex-start", gap:8, marginTop:SP.md,\n              padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.sm,\n              background: pct < 25', '<div style={{ display:noDates ? "none" : "flex", alignItems:"flex-start", gap:8, marginTop:SP.md,\n              padding:`${SP.sm}px ${SP.md}px`, borderRadius:R.sm,\n              background: pct < 25'],
  ["dashboard: no organisations, no targets", "<Reveal><Section T={T} tone={T.info} pad={SP.lg}>\n        <SectionTitle T={T} icon={Landmark}", '<Reveal style={noUnits(Object.keys(byOrg), segmentRows.map((r) => r.label)) ? { display:"none" } : undefined}><Section T={T} tone={T.info} pad={SP.lg}>\n        <SectionTitle T={T} icon={Landmark}'],

  // ── Performance: a cost without an approved budget is shown in its row, it does not pull the portfolio's CPI down ──
  ["Performance: cost of projects with a budget", "const totalAC = executing.reduce((s, r) => s + costOf(r), 0), acName", "const judged = (r) => (+r.bac > 0 ? costOf(r) : 0), totalAC = executing.reduce((s, r) => s + judged(r), 0), acName"],
  ["Performance: earned beside that cost", "evCost = earnedOf(executing, costOf)", "evCost = earnedOf(executing, judged)"],
  ["Performance: the same in the curve", "ac:costOf(r) }))", "ac:+r.bac > 0 ? costOf(r) : 0 }))"],

  // ── Project Cashflows ──
  ["Cash flow: helpers for own lists", 'import { cashLine, releaseLine, isEven } from', "import { cashLine, releaseLine, isEven, planOnly, isOwnList } from"],
  ["Cash flow: share of the plan", "const pctPlan  = totals.capexTotal ?", "const noDates = planOnly(rel), nothing = noDates && !totals.drawn;\n  const pctPlan  = totals.capexTotal ?"],
  ["Cash flow: its note", "tone={pctPlan < 25 ? T.danger : T.positive}", "tone={nothing ? T.info : pctPlan < 25 ? T.danger : T.positive}"],
  ["Cash flow: its ring", "const c = pctPlan < 25 ?", "const c = nothing ? T.border : pctPlan < 25 ?"],
  ["Cash flow: its figure", "color:T.textOf(pctPlan < 25 ? T.danger : pctPlan < 60 ? T.warning : T.positive) }}>\n                    {pctPlan.toFixed(1)}%", 'color:nothing ? T.muted : T.textOf(pctPlan < 25 ? T.danger : pctPlan < 60 ? T.warning : T.positive) }}>\n                    {nothing ? "—" : `${pctPlan.toFixed(1)}%`}'],
  ["Cash flow: the chart itself", "<PlannedActualChart T={T} data={released}", "<PlannedActualChart T={T} data={released} planOnly={noDates}"],
  ["Cash flow: programmes that are there", '<div style={{ display:"grid", gap:SP.lg, alignItems:"stretch", gridTemplateColumns: isCompact ? "1fr" : "1fr 1fr" }}>\n          <Reveal delay={180} style={{ display:"flex" }}>', '<div style={{ display:isOwnList() && !totals.pmdc && !totals.investment ? "none" : "grid", gap:SP.lg, alignItems:"stretch", gridTemplateColumns: isCompact || (isOwnList() && !(totals.pmdc && totals.investment)) ? "1fr" : "1fr 1fr" }}>\n          <Reveal delay={180} style={{ display:isOwnList() && !totals.pmdc ? "none" : "flex" }}>'],
  ["Cash flow: investments that are there", '<Reveal delay={220} style={{ display:"flex" }}>', '<Reveal delay={220} style={{ display:isOwnList() && !totals.investment ? "none" : "flex" }}>'],
  ["Cash flow: no dates, no plan", 'title="No cashflow data loaded yet"', 'title={isOwnList() ? "No monthly plan yet" : "No cashflow data loaded yet"}'],
  ["Cash flow: what a plan needs", /message="Import the FY 26-27 cashflow plan to populate this page\." \/>/, 'message={isOwnList() ? "A monthly plan spreads each budget over the project\'s planned start and finish. Your list has no planned dates." : "Import the FY 26-27 cashflow plan to populate this page."} />'],

  // ── Monthly Report: late projects of an own list ──
  ["reportCalc: helper for late projects", 'import { isOwnList } from "../portfolio-demo/src/live/ownData.js";\n/* ── The projects as they stood', 'import { isOwnList } from "../portfolio-demo/src/live/ownData.js";\nimport { behindPlan } from "../portfolio-demo/src/live/performance.js";\n/* ── The projects as they stood'],
  ["reportCalc: late projects", "const attention = {\n", "const attention = {\n    ...behindPlan(capex, asAt),\n"],
  ["BoardReport: late projects", "return <>\n    {att.approved_nothing_released.length > 0 &&", 'return <>\n    {att.behind_plan?.length > 0 && <li>Behind the plan, {att.behind_count} project{att.behind_count === 1 ? "" : "s"}: {att.behind_plan.map((p, i) => <span key={p.id}>{i ? "; " : ""}<b>{p.name}</b>, {p.text}</span>)}{att.behind_count > att.behind_plan.length ? `; and ${att.behind_count - att.behind_plan.length} more` : ""}.</li>}\n    {att.approved_nothing_released.length > 0 &&'],
  ["BoardReport: nothing outstanding", "{!att.approved_nothing_released.length && !att.released_before_approval.length", "{!att.behind_plan?.length && !att.approved_nothing_released.length && !att.released_before_approval.length"],
];
