// A visitor's own list that does not say how much is done, or says it of a few projects only: progress is "not known" there, never 0% and
// never "not started", and only a passed finish is late. Earned value stands beside the plan and the cost of the same projects. What is known
// comes from data/views.mjs (schedule_flag "not_known", going_count, cpi_count …) and src/live/performance.js. Used by brand.mjs as the last rules.
const HELPERS = "../portfolio-demo/src/live/performance.js";
export const OWN3_RULES = [
  ["own3: helpers", 'import { OriginalBudget } from "./OriginalBudget.jsx";', `import { OriginalBudget } from "./OriginalBudget.jsx";\nimport { underWay, ownSums, ownLine, costCell, paidSub, scheduleChip, budgetSaid, budgetFlag as budgetOf } from "${HELPERS}";`],

  // ── the verdict of the portfolio: an index of a few projects is shown, but does not judge the whole ──
  ["own3: verdict", "const health = healthOf(d.portfolio_cpi, d.portfolio_spi);", "const health = healthOf(d.cpi_thin ? null : d.portfolio_cpi, d.spi_thin ? null : d.portfolio_spi);"],
  ["own3: why there is none", 'note: __dmLim("progress") === false ?', 'note: __dmLim("why") ? __dmLim("why") : __dmLim("progress") === false ?'],
  ["own3: judged on one side", 'rest = !cost ? "Judged on the schedule alone', 'rest = __dmLim("alone") ? __dmLim("alone") : !cost ? "Judged on the schedule alone'],
  ["own3: CPI of a few", 'const cpi = perfStatus(d.portfolio_cpi, __dmLim("cpi"));', 'const few = { label:"Few projects", color:DATA.neutral }, cpi = d.cpi_thin && d.portfolio_cpi > 0 ? few : perfStatus(d.portfolio_cpi, __dmLim("cpi"));'],
  ["own3: SPI of a few", 'const spi = perfStatus(d.portfolio_spi, __dmLim("spi"));', 'const spi = d.spi_thin && d.portfolio_spi > 0 ? few : perfStatus(d.portfolio_spi, __dmLim("spi"));'],
  ["own3: no reason from a few", "lowIdx(\"CPI\", d.portfolio_cpi, cpi); lowIdx(\"SPI\", d.portfolio_spi, spi);", 'if (cpi !== few) lowIdx("CPI", d.portfolio_cpi, cpi); if (spi !== few) lowIdx("SPI", d.portfolio_spi, spi);'],
  ["own3: over budget, dashboard", /kv\("over_budget",\s*d\.over_budget_count,\s*(`[^`]*`)\)/, 'kv("over_budget", ...overCard(cardsOf(d), $1))'],
  ["own3: over budget, sites", /value=\{String\(k\.over\)\}\s*sub=\{(`[^`]*`)\}/, "value={String(overCard(k)[0])} sub={overCard(k, $1)[1]}"],
  ["own3: nothing to plot", "message={`CPI and SPI are calculated from a project's baseline", "message={__dmLim(\"unknown\") > 0 && __dmLim(\"progress\") === false ? \"The chart needs to know how much of each project is done. Your list does not say it; add a column with % complete, or type it in a project with Edit.\" : `CPI and SPI are calculated from a project's baseline"],
  ["own3: list, schedule", 'const SCHED = { on_time:{ l:"On time", c:EMERALD }, delayed:{ l:"Delayed", c:ROSE } };', 'const SCHED = { on_time:{ l:"On time", c:EMERALD }, delayed:{ l:"Delayed", c:ROSE }, not_known:{ l:"Not known", c:DATA.neutral } };'],

  // ── targets: a visitor's list has none until they are typed in ──
  ["own3: approved, no target", 'title="Approved against target"\n          sub="Every organisation and segment on one scale: solid is the approved budget, the dashed outline is the target"',
    'title={noTargets ? "Approved budget by unit" : "Approved against target"}\n          sub={noTargets ? "What is approved in each; no targets are set" : "Every organisation and segment on one scale: solid is the approved budget, the dashed outline is the target"}'],
  ["own3: are there targets", "  // Strategic priorities carry no configured target. Ranking", '  const noTargets = __dmLim("own") === true && ![...Object.values(orgTgts), ...Object.values(segTgts)].some((t) => t?.bac > 0), unnamed = (names) => __dmLim("own") === true && names.every((k) => k === "Unclassified");\n  // Strategic priorities carry no configured target. Ranking'],
  ["own3: no organisations named", '<div>\n                <div style={{ ...TYPE.label, color:T.muted, marginBottom:SP.md }}>By organisation</div>', '<div style={unnamed(orgRows.map((r) => r.key)) ? { display:"none" } : undefined}>\n                <div style={{ ...TYPE.label, color:T.muted, marginBottom:SP.md }}>By organisation</div>'],
  ["own3: no segments named", '<div>\n                <div style={{ ...TYPE.label, color:T.muted, marginBottom:SP.md }}>By segment</div>', '<div style={unnamed(segmentRows.map((r) => r.key)) ? { display:"none" } : undefined}>\n                <div style={{ ...TYPE.label, color:T.muted, marginBottom:SP.md }}>By segment</div>'],
  ["own3: no ring without a target", "          <ProgressRing T={T} value={pct} color={c} size={compact ? 60 : 68}\n            stroke={compact ? 6 : 7} delay={index * 70} />", '          {(target > 0 || __dmLim("own") !== true) && <ProgressRing T={T} value={pct} color={c} size={compact ? 60 : 68}\n            stroke={compact ? 6 : 7} delay={index * 70} />}'],

  // ── Performance ──
  ["own3: Performance reads the state", '"pct_complete,bac,actual_cost,amount_released,earned_value,planned_value,time_elapsed_fraction," +', '"pct_complete,own_state,bac,actual_cost,amount_released,earned_value,planned_value,time_elapsed_fraction," +'],
  ["own3: executing is under way", 'rows.filter(r => r.workflow_stage === "approved" && r.pct_complete > 0),\n    [rows]', "rows.filter(underWay),\n    [rows]"],
  ["own3: the same projects on both sides", "  const portCPI = totalAC > 0 ? evCost / totalAC : null, portSPI = totalPV > 0 ? evPlan / totalPV : null;\n  const portCV  = totalAC > 0 ? evCost - totalAC : null, portSV = totalPV > 0 ? evPlan - totalPV : null;",
    "  const own = ownSums(executing);\n  const portCPI = own ? (own.costOf > 0 ? own.earnedOfCost / own.costOf : null) : totalAC > 0 ? evCost / totalAC : null, portSPI = totalPV > 0 ? evPlan / totalPV : null;\n  const portCV  = own ? (own.costOf > 0 ? own.earnedOfCost - own.costOf : null) : totalAC > 0 ? evCost - totalAC : null, portSV = totalPV > 0 ? evPlan - totalPV : null;"],
  ["own3: line of Performance", "          sub={`Earned ${fmtM(totalEV)}", '          sub={own ? ownLine(own, fmtM, acName, delayedN, rows.filter((r) => r.workflow_stage === "approved" && r.schedule_flag === "not_known").length, overN) : `Earned ${fmtM(totalEV)}'],
  ["own3: planned value of the known ones", "const totalPV = executing.reduce((s, r) => s + (parseFloat(r.planned_value) || 0), 0);", "const totalPV = executing.reduce((s, r) => s + (r.pct_complete > 0 ? parseFloat(r.planned_value) || 0 : 0), 0);"],
  ["own3: earned value card", '{ label:"Earned value", value: fmtM(totalEV), sub: totalPV > 0 ?', '{ label:"Earned value", value: own && !own.known ? "—" : fmtM(totalEV), sub: own && !own.known ? (own.going ? "Progress not in your list" : "No project under way") : own && own.planN < own.going ? (own.planN ? `${fmtM(own.earnedOfPlan)} of ${fmtM(totalPV)} planned, in the ${own.planN} of ${own.going} projects with both` : "planned value not known") : totalPV > 0 ?'],
  ["own3: its bars", 'color: BRAND.gold, visual: executing.length ? <PairBars T={T} rows={[\n                { label:"Earned (EV)", v:totalEV, text:fmtM(totalEV), c:EMERALD }', 'color: BRAND.gold, visual: (own ? own.planN : executing.length) ? <PairBars T={T} rows={[\n                { label:"Earned (EV)", v:own ? own.earnedOfPlan : totalEV, text:fmtM(own ? own.earnedOfPlan : totalEV), c:EMERALD }'],
  ["own3: its meter", "meter: totalPV > 0 ? Math.min(1, totalEV / totalPV) : 0 }", "meter: totalPV > 0 ? Math.min(1, (own ? own.earnedOfPlan : totalEV) / totalPV) : 0 }"],
  ["own3: cost card", '{ label:acName, value: fmtM(totalAC), sub:`${executing.length} project${executing.length === 1 ? "" : "s"} actively executing`', '{ label:acName, value: own && own.cost == null ? "—" : fmtM(own ? own.cost : totalAC), sub: own && own.cost == null ? (own.going ? "Not in your list" : "No project under way") : own ? `${own.going} project${own.going === 1 ? "" : "s"} under way${own.known && own.costN < own.going ? ` · work done known for ${own.costN}` : ""}` : `${executing.length} project${executing.length === 1 ? "" : "s"} actively executing`'],
  ["own3: its bars, cost", 'color: STEP.released, visual: executing.length ? <PairBars T={T} rows={[\n                { label:acName, v:totalAC, text:fmtM(totalAC), c:STEP.released }, { label:"Earned (EV)", v:totalEV, text:fmtM(totalEV), c:EMERALD }',
    'color: STEP.released, visual: (own ? own.costN : executing.length) ? <PairBars T={T} rows={[\n                { label:acName, v:own ? own.costOf : totalAC, text:fmtM(own ? own.costOf : totalAC), c:STEP.released }, { label:"Earned (EV)", v:own ? own.earnedOfCost : totalEV, text:fmtM(own ? own.earnedOfCost : totalEV), c:EMERALD }'],
  ["own3: its meter, cost", "meter: totalEV > 0 ? Math.min(1, totalAC / Math.max(totalEV, totalAC)) : 0 }", "meter: own ? (own.costOf > 0 ? Math.min(1, own.costOf / Math.max(own.earnedOfCost, own.costOf)) : 0) : totalEV > 0 ? Math.min(1, totalAC / Math.max(totalEV, totalAC)) : 0 }"],
  ["own3: curve of the known ones", "    const ps = executing.map(r => ({ b:+r.bac || 0,", "    const ps = executing.filter((r) => r.pct_complete > 0).map(r => ({ b:+r.bac || 0,"],
  ["own3: left out of the curve", "const left = executing.length - ps.length;", "const left = executing.filter((r) => r.pct_complete > 0).length - ps.length, blind = executing.filter((r) => r.pct_complete == null).length;"],
  ["own3: what the curve knows", "bac: ps.reduce((x, p) => x + p.b, 0), left,", "bac: ps.reduce((x, p) => x + p.b, 0), left, blind, n: ps.length, own: blind + left > 0 && !!own,"],
  ["own3: legend, planned", "{ label:`Planned value (PV) ${fmtM(totalPV)}`", "{ label:`Planned value (PV) ${fmtM(scurve.own ? scurve.pvC : totalPV)}`"],
  ["own3: legend, earned", "{ label:`Earned value (EV) ${fmtM(totalEV)}`", "{ label:`Earned value (EV) ${fmtM(scurve.own ? scurve.evC : totalEV)}`"],
  ["own3: legend, cost", "{ label:`${acName} ${fmtM(totalAC)}`", "{ label:`${acName} ${fmtM(scurve.own ? scurve.acC : totalAC)}`"],
  ["own3: foot of the curve", 'across ${executing.length - scurve.left} project${executing.length - scurve.left === 1 ? "" : "s"}`', 'across ${scurve.n} project${scurve.n === 1 ? "" : "s"}`\n            + (scurve.blind ? ` · ${scurve.blind} left out: your list does not say how much is done` : "")'],
  ["own3: curve, sentence", "of the ${executing.length - scurve.left} executing projects with planned dates;", "of the ${scurve.n} executing projects with planned dates;"],
  ["own3: dots of today", "ev={scurve.left ? scurve.evC : totalEV} ac={scurve.left ? scurve.acC : totalAC} pv={scurve.left ? scurve.pvC : totalPV}", "ev={scurve.left || scurve.own ? scurve.evC : totalEV} ac={scurve.left || scurve.own ? scurve.acC : totalAC} pv={scurve.left || scurve.own ? scurve.pvC : totalPV}"],
  ["own3: bars of today, planned", '{ label:"Planned (PV)", v:totalPV, text: totalPV > 0 ? fmtM(totalPV) : "—", c:GOLD }', '{ label:"Planned (PV)", v:scurve.own ? scurve.pvC : totalPV, text: totalPV > 0 ? fmtM(scurve.own ? scurve.pvC : totalPV) : "—", c:GOLD }'],
  ["own3: bars of today, earned", '                { label:"Earned (EV)", v:totalEV, text:fmtM(totalEV), c:EMERALD },\n                { label:acName, v:totalAC, text:fmtM(totalAC), c:STEP.released },\n              ]} />', '                { label:"Earned (EV)", v:scurve.own ? scurve.evC : totalEV, text:fmtM(scurve.own ? scurve.evC : totalEV), c:EMERALD },\n                { label:acName, v:scurve.own ? scurve.acC : totalAC, text:fmtM(scurve.own ? scurve.acC : totalAC), c:STEP.released },\n              ]} />'],
  ["own3: one flag is enough, phone", "<FlagBadge flag={budgetFlag(r)} />", '{budgetSaid(r) && <FlagBadge flag={budgetFlag(r)} />}'],
  ["own3: one flag is enough", "<Chip flag={budgetFlag(r)} />", '{budgetSaid(r) && <Chip flag={budgetFlag(r)} />}'],

  ["own3: done without dates, phone", "<FlagBadge flag={r.schedule_flag} />", "<FlagBadge flag={scheduleChip(r)} />"],
  ["own3: done without dates", "<Chip flag={r.schedule_flag} />", "<Chip flag={scheduleChip(r)} />"],
  ["own3: cost of one project", "<td style={tdn}>{fmtM(costOf(r))}</td>", "<td style={tdn}>{costCell(r, fmtM)}</td>"],

  // ── one project ──
  ["own3: ring, unknown", "  const p = Math.max(0, Math.min(100, Number(pct) || 0));\n  const e = elapsed", "  const p = Math.max(0, Math.min(100, Number(pct) || 0)), blind = pct == null;\n  const e = elapsed"],
  ["own3: ring, not behind", "const behind = e != null && !closed && p < e * 100 - 10;", "const behind = e != null && !closed && !blind && p < e * 100 - 10;"],
  ["own3: ring, spoken", "const tip = `${p.toFixed(1)}% complete`", 'const tip = (blind ? "Progress not in your list" : `${p.toFixed(1)}% complete`)'],
  ["own3: ring, no dot at nought", "strokeDasharray={`${(p / 100) * C} ${C}`} />", "strokeDasharray={`${(p / 100) * C} ${C}`} opacity={blind ? 0 : undefined} />"],
  ["own3: ring, figure", "{Math.round(p)}%</span>", '{blind ? "—" : `${Math.round(p)}%`}</span>'],
  ["own3: a project's budget", ': evm.budget_flag   === "over"    ? "Over Budget" : "Not Started";', ': evm.budget_flag   === "over"    ? "Over Budget" : evm.budget_flag === "not_known" ? "Not known" : __dmLim("own") === true && budgetOf(evm) !== evm.budget_flag ? (budgetOf(evm) === "no_cost" ? "No cost yet" : "No budget") : "Not Started";'],
  ["own3: a project's payments", 'sub: rel && paid ? `${Math.round(paid / rel * 100)}% of released` : "No payments recorded"', "sub: paidSub(paid, rel)"],
  // a closed project of the visitor's own: no cost in the list is not a cost of 0, and a planned finish is not the day it was done
  ["own3: closed on", "Completed on {fmtD(closedOn)}", '{__dmLim("own") === true && !details.actual_end_date ? "Planned finish" : "Completed on"} {fmtD(closedOn)}'],
  ["own3: closed, said plainly", "Project has been closed and all objectives achieved.", '{__dmLim("own") === true ? "This project is closed." : "Project has been closed and all objectives achieved."}'],
  ["own3: closed, cost", "value: closedCost != null ? fmtFull(closedCost) :", 'value: closedCost != null && (+closedCost > 0 || __dmLim("own") !== true) ? fmtFull(closedCost) :'],
  ["own3: closed, variance", "value: closedVar != null ? fmtFull(Math.abs(closedVar)) :", 'value: closedVar != null && (+closedCost > 0 || __dmLim("own") !== true) ? fmtFull(Math.abs(closedVar)) :'],
  ["own3: closed, variance in words", "sub:   closedVarPct != null ?", 'sub:   closedVarPct != null && (+closedCost > 0 || __dmLim("own") !== true) ?'],
  ["own3: earned value needs progress", "tone={T.info} compact title={Number(evm?.amount_released) > 0", 'tone={T.info} compact title={evm?.pct_complete == null ? "Your list does not say how much is done" : Number(evm?.amount_released) > 0'],
  ["own3: … and how it comes", "message={Number(evm?.amount_released) > 0 || Number(evm?.actual_cost) > 0 ?", 'message={evm?.pct_complete == null ? "Once a % complete is entered with Edit, the cost and schedule performance show here." : Number(evm?.amount_released) > 0 || Number(evm?.actual_cost) > 0 ?'],
  // the two forms keep "not known" until somebody says how much is done
  ["own3: form, unknown stays", 'pct_complete:src?.pct_complete||0,', 'pct_complete:src && src.pct_complete === null ? null : src?.pct_complete||0,'],
  ["own3: form, saved", "pct_complete:toNumber(form.pct_complete),", "pct_complete:form.pct_complete === null ? null : toNumber(form.pct_complete),"],
  ["own3: quick update, unknown stays", "pct_complete: p.pct_complete || 0,", "pct_complete: p.pct_complete === null ? null : p.pct_complete || 0,"],
  ["own3: quick update, saved", "pct_complete: toNumber(f.pct_complete),", "pct_complete: f.pct_complete === null ? null : toNumber(f.pct_complete),"],
  ["own3: box for the progress", 'value={value === 0 || value === "0" ? 0 : value} onChange={(e) => onChange(e.target.value === ""', 'value={value === 0 || value === "0" ? 0 : value ?? ""} placeholder={value === null ? "—" : undefined} onChange={(e) => onChange(e.target.value === ""'],
  ["own3: its buttons", /aria-pressed=\{v === s\} className="pmo-focusable"\n(\s*)style=\{\{ flex: 1, minHeight: 32, borderRadius: R\.sm, cursor: "pointer", font: `600 12px \$\{FONT\.body\}`, color: v === s \? T\.textOf\(c\) : T\.muted,\n\s*background: v === s \? `\$\{c\}26` : T\.inputBg, border: `1px solid \$\{v === s \? c : T\.inputBorder\}` \}\}/,
    'aria-pressed={v === s && value !== null} className="pmo-focusable"\n$1style={{ flex: 1, minHeight: 32, borderRadius: R.sm, cursor: "pointer", font: `600 12px ${FONT.body}`, color: v === s && value !== null ? T.textOf(c) : T.muted,\n$1  background: v === s && value !== null ? `${c}26` : T.inputBg, border: `1px solid ${v === s && value !== null ? c : T.inputBorder}` }}'],

  // ── Sites, compared ──
  ["own3: how many sites", "{rows.length} campuses · {totals.projects}", '{__dmLim("own") === true && rows.length === 1 ? (rows[0].campus && rows[0].campus !== "No campus" ? "1 campus" : "No campus in your list") : `${rows.length} campuses`} · {totals.projects}'],
  ["own3: no finish to pass", "show: r => r.pastFinish, tip:", 'show: r => (__dmLim("anyEnd") === false ? "—" : r.pastFinish), tip:'],
  ["own3: no finish to pass, side by side", "show: r => r.pastFinish, sub:", 'show: r => (__dmLim("anyEnd") === false ? "—" : r.pastFinish), sub:'],

  // ── the list written back to Excel: not known stays an empty cell ──
  ["own3: export", /(\n\s*)p\.pct_complete(\s+)\|\| 0,/, '$1(p.pct_complete === null && __dmLim("own") === true ? "" : p.pct_complete$2|| 0),'],

  // ── Timeline & Schedule: finished work is not late, and today is not past; progress as everywhere else ──
  ["own3: Timeline, helper", 'const lateN = scheduled.filter(r => r._e < new Date() && r.workflow_stage !== "closed").length;', 'const isPast = (r) => r._e < new Date() && r.workflow_stage !== "closed" && !(__dmLim("own") === true && (+r.pct_complete >= 100 || new Date(+r._e + 864e5) > new Date()));\n  const lateN = scheduled.filter(isPast).length;'],
  ["own3: Timeline, one bar", 'const late = r._e < new Date() && r.workflow_stage !== "closed";', "const late = isPast(r);"],
  ["own3: Timeline, progress", '["Progress", `${pct.toFixed(0)}%`],', '["Progress", !r._tasks && r.pct_complete == null ? "not in your list" : `${pct.toFixed(0)}%`],'],
  ["own3: Timeline, breakdown", '["Breakdown", "not started"]', '["Breakdown", __dmLim("own") === true ? "none yet" : "not started"]'],
];
