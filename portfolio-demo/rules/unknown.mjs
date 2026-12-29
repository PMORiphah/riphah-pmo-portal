// What a visitor's own list does not say is not known, and the pages say so: no planned dates = the schedule is not known (never "Healthy"
// or "on schedule"), no payments = they are not known (never "0% paid"), no progress = no CPI yet (a dash, not 0.000 in red). The figures
// come from data/views.mjs (schedule_flag "no_dates", undated_count) and src/live/performance.js. Used by brand.mjs as the last rules of the pages.
const HELPERS = "../portfolio-demo/src/live/performance.js";
export const UNKNOWN_RULES = [
  ["unknown: helpers", 'import { OriginalBudget } from "./OriginalBudget.jsx";', `import { OriginalBudget } from "./OriginalBudget.jsx";\nimport { paymentsKnown, whyNoIndex, scheduleLine, covered, cardsOf, onTimeCard, lateCard, overCard, paidNote } from "${HELPERS}";`],

  // ── the verdict of the portfolio rests on what is known ──
  ["unknown: health without progress", 'note:"No project has both a baseline and actuals recorded yet." };', 'note: __dmLim("progress") === false ? "No project under way has reported progress yet." : "No project has both a baseline and actuals recorded yet." };'],
  ["unknown: health on one side alone", '  if (worst >= 0.95) return { key:"healthy",  label:"Healthy",            color:DATA.positive, note:"Cost and schedule are tracking to plan." };',
    `  if (!has(cpi) || !has(spi)) {
    const cost = has(cpi), rest = !cost ? "Judged on the schedule alone: no cost is recorded." : __dmLim("dates") === false ? "Judged on cost alone: without planned dates the schedule is not known." : "Judged on cost alone: the schedule cannot be measured yet.";
    if (worst >= 0.95) return { key:"healthy", label: cost ? "Cost on plan" : "Schedule on plan", color:DATA.positive, note:rest };
    if (worst >= 0.90) return { key:"attention", label:"Attention Required", color:DATA.warning, note:rest };
    return worst >= 0.80 ? { key:"risk", label:"At Risk", color:DATA.danger, note:rest } : { key:"critical", label:"Critical", color:DATA.danger, note:rest };
  }
  if (worst >= 0.95) return { key:"healthy",  label:"Healthy",            color:DATA.positive, note:"Cost and schedule are tracking to plan." };`],
  // The captions under the gauges: two short lines while the head is narrow, so they never touch the total beside them.
  ["dashboard head: caption of CPI", /hint: `Cost performance · \$\{d\.reporting_progress_count \?\? 0\} of \$\{d\.total_projects \?\? 0\} [^\n]*?` \}\)\}/, 'hint: d.portfolio_cpi > 0 ? <>Cost performance{!cpt && vp.width < 1640 ? <br/> : " · "}{covered(d, d.cpi_count)}</> : whyNoIndex("cpi", d) })}'],
  ["dashboard head: caption of SPI", /hint: `Schedule performance · \$\{d\.reporting_progress_count \?\? 0\} of \$\{d\.total_projects \?\? 0\} [^\n]*?` \}\)\}/, 'hint: d.portfolio_spi > 0 ? <>Schedule performance{!cpt && vp.width < 1640 ? <br/> : " · "}{covered(d, d.spi_count)}</> : whyNoIndex("spi", d) })}'],
  ["dashboard head: room for approved and released", 'width: cpt ? "100%" : 210, alignSelf: cpt ? "stretch" : "flex-end" }}', 'width: cpt ? "100%" : "max-content", minWidth: cpt ? 0 : 210, alignSelf: cpt ? "stretch" : "flex-end" }}'],
  ["dashboard head: hover text", 'value == null ? "No project reports both a baseline and actuals yet"', "value == null ? whyNoIndex(label.toLowerCase(), d)"],

  // ── projects without planned dates: on the dashboard, on Sites, on Performance, on their own page ──
  ["unknown: active projects, dashboard", "__dmActive(d.approved_count, d.on_time_count, d.delayed_count)", "__dmActive(d.approved_count, d.on_time_count, d.delayed_count, d.undated_count, d.unknown_count)"],
  ["unknown: on schedule, dashboard", /kv\("on_schedule",\s*d\.on_time_count,\s*(`[^`]*`)\)/, 'kv("on_schedule", ...onTimeCard(cardsOf(d), $1))'],
  ["unknown: delayed, dashboard", /kv\("delayed",\s*d\.delayed_count,\s*(`[^`]*`)\)/, 'kv("delayed", ...lateCard(cardsOf(d), $1))'],
  ["unknown: sites, count", '      delayed:  filtered.filter(r => r.workflow_stage==="approved" && r.schedule_flag==="delayed").length,', '      delayed:  filtered.filter(r => r.workflow_stage==="approved" && r.schedule_flag==="delayed").length,\n      undated:  filtered.filter(r => r.workflow_stage==="approved" && r.schedule_flag==="no_dates").length,\n      unknown:  filtered.filter(r => r.workflow_stage==="approved" && r.schedule_flag==="not_known").length,'],
  ["unknown: sites, active", "__dmActive(k.approved, k.onTime, k.delayed)", "__dmActive(k.approved, k.onTime, k.delayed, k.undated, k.unknown)"],
  ["unknown: sites, line", /insight=\{k\.approved > 0 \? `\$\{k\.onTime\} of [^\n]*?` : `No project executing yet · \$\{k\.closed\} closed`\}/, "insight={scheduleLine(k)}"],
  ["unknown: sites, on schedule", /value=\{String\(k\.onTime\)\}\s*sub=\{(`[^`]*`)\}/, 'value={String(onTimeCard(k)[0])} sub={onTimeCard(k, $1)[1]}'],
  ["unknown: sites, delayed", /value=\{String\(k\.delayed\)\}\s*sub=\{(`[^`]*`)\}/, 'value={String(lateCard(k)[0])} sub={lateCard(k, $1)[1]}'],
  ["unknown: performance, nothing planned", "sub={`Earned ${fmtM(totalEV)} of ${fmtM(totalPV)} planned ·", 'sub={`Earned ${fmtM(totalEV)}${totalPV > 0 ? ` of ${fmtM(totalPV)} planned` : ""} ·'],
  ["unknown: performance, planned value", "sub:`of ${fmtM(totalPV)} planned value`", 'sub: totalPV > 0 ? `of ${fmtM(totalPV)} planned value` : "planned value not known"'],
  ["unknown: performance, planned bar", 'v:totalPV, text:fmtM(totalPV), c:BRAND.gold }', 'v:totalPV, text: totalPV > 0 ? fmtM(totalPV) : "—", c:BRAND.gold }'],
  ["unknown: performance, planned bar below", 'v:totalPV, text:fmtM(totalPV), c:GOLD }', 'v:totalPV, text: totalPV > 0 ? fmtM(totalPV) : "—", c:GOLD }'],
  ["unknown: list of projects, paid", 'label:"Paid", value:fmtM(p.payments_made || 0)', 'label:"Paid", value:fmtM(paymentsKnown() ? p.payments_made || 0 : null)'],
  ["unknown: table of projects, paid", 'color:T.textOf(VIOLET) }}>{fmtM(p.payments_made || 0)}</span>', 'color:T.textOf(VIOLET) }}>{fmtM(paymentsKnown() ? p.payments_made || 0 : null)}</span>'],
  ["unknown: financial summary, payments", 'value={fmtFull(details.payments_made)} />', 'value={paymentsKnown() ? fmtFull(details.payments_made) : "Not in your list"} />'],
  ["unknown: performance filters", '!["on_time", "delayed"].includes(r.schedule_flag) },', '!["on_time", "delayed", "no_dates", "not_known"].includes(r.schedule_flag) },\n    ...(__dmLim("unknown") > 0 ? [{ id:"unknown", label:"Not known", fn: r => r.workflow_stage === "approved" && r.schedule_flag === "not_known" }] : []),\n    ...(__dmLim("undated") > 0 ? [{ id:"undated", label:"No planned dates", fn: r => r.workflow_stage === "approved" && r.schedule_flag === "no_dates" }] : []),'],
  ["unknown: performance words", '    delayed:     { label:"Delayed",     c:T.textOf(AMBER) },\n', '    delayed:     { label:"Delayed",     c:T.textOf(AMBER) },\n    no_dates:    { label:"No dates",    c:T.muted },\n    closed:      { label:"Closed",      c:T.muted },\n    not_known:   { label:"Not known",   c:T.muted },\n'],
  ["unknown: performance line", "· ${delayedN} delayed · ${overN} over budget`", '· ${rows.some((r) => r.workflow_stage === "approved") && rows.every((r) => r.workflow_stage !== "approved" || r.schedule_flag === "no_dates") ? "schedule not known" : `${delayedN} delayed`} · ${overN} over budget`'],
  ["unknown: a project's schedule", 'evm.schedule_flag === "delayed" ? "Delayed" : "Not Started";', 'evm.schedule_flag === "delayed" ? "Delayed" : evm.schedule_flag === "no_dates" ? "No planned dates" : evm.schedule_flag === "not_known" ? "Not known" : "Not Started";'],
  ["unknown: why a project has no index", /(textOverflow:"ellipsis" \}\}>|gap:6 \}\}>)\n(\s*)\{Icon && <Icon size=\{15\} strokeWidth=\{2\.5\} style=\{\{ flexShrink:0 \}\} \/>\}\n\s*\{value\}\n\s*<\/div>/, '$1\n$2{Icon && <Icon size={15} strokeWidth={2.5} style={{ flexShrink:0 }} />}\n$2{value}\n              </div>\n              {["CPI", "SPI", ...(evm.pct_complete == null ? ["Progress"] : [])].includes(label) && value === "—" && ["approved", "closed"].includes(evm.workflow_stage) && <div data-why-none="" style={{ fontSize:11, color:T.muted, lineHeight:1.3, marginTop:2 }}>{label === "Progress" ? "not in your list" : whyNoIndex(label.toLowerCase(), null, evm)}</div>}'],
  ["unknown: time that has gone", "Time Elapsed {fmtP((parseFloat(evm.time_elapsed_fraction)||0)*100)}", 'Time Elapsed {evm.schedule_flag === "no_dates" ? "not known: no planned dates" : fmtP((parseFloat(evm.time_elapsed_fraction)||0)*100)}'],
  ["unknown: its picture", "<WorkTimeBullet T={T} pct={evm.pct_complete} elapsed={evm.time_elapsed_fraction} />", '<WorkTimeBullet T={T} pct={evm.pct_complete} elapsed={evm.schedule_flag === "no_dates" ? null : evm.time_elapsed_fraction} />'],

  // ── payments that the list does not give ──
  ["unknown: payments made, dashboard", 'const pdKv = { ...kv("payments_made", "", "Finance-confirmed transfers"), value:fmtM(d.payments_made_total) };', 'const payKnown = paymentsKnown(), pdKv = payKnown ? { ...kv("payments_made", "", paidNote()), value:fmtM(d.payments_made_total) } : { ...kv("payments_made", "", "Not in your list"), value:"—" };'],
  ["unknown: line under the title", "const insight = budgetLine(pc, su, df, ap, rl, pd);", "const insight = budgetLine(pc, su, df, ap, rl, payKnown ? pd : null);"],
  ["unknown: not yet paid, vessel", '{ id:"unpaid", from:"rl", m:unpaid / 1e6, color:C.rl,', '{ id:"unpaid", from:"rl", m:payKnown ? unpaid / 1e6 : 0, color:C.rl,'],
  ["unknown: not yet paid, list", 'onCardClick={() => toggleCard("released_unpaid")} isSelected={activeCard==="released_unpaid"}', 'onCardClick={payKnown ? () => toggleCard("released_unpaid") : undefined} isSelected={activeCard==="released_unpaid"}'],
  ["unknown: not yet paid, figure", 'value={fmtM(unpaid)} sub={released > 0 ?', 'value={payKnown ? fmtM(unpaid) : "—"} sub={!payKnown ? "Your list has no payments" : released > 0 ?'],
  ["unknown: not yet paid, bar", "visual={<SparkBar T={T} value={unpaid} total={released} color={C.rl} delay={480} />} /> },", "visual={payKnown ? <SparkBar T={T} value={unpaid} total={released} color={C.rl} delay={480} /> : null} /> },"],
  ["unknown: joints of the glass", "steps.map(s => s.m);\n", "steps.map(s => s.m);\n        if (!payKnown) steps[4].join = { p:null };\n"],
  ["unknown: living, list behind it", 'unpaid:"released_unpaid", remaining:"remaining_capex", approvedNotReleased', 'unpaid: payKnown ? "released_unpaid" : "budget_released", remaining:"remaining_capex", approvedNotReleased'],
  ["unknown: living, said", "data={livingData({ d,", "data={livingData({ noPay:!payKnown, d,"],
  ["unknown: living, taken in", "export function livingData({ d, projects, su, suProposals, carry, typed = {} }) {", "export function livingData({ d, projects, su, suProposals, carry, typed = {}, noPay = false }) {"],
  ["unknown: living, kept", "  return {\n    su, suProposals, df,", "  return {\n    noPay, su, suProposals, df,"],
  // river
  ["unknown: river, V", "return { su, df, approved, released, paid, early, relA,", "return { noPay: D.noPay, su, df, approved, released, paid, early, relA,"],
  ["unknown: river, share", '["paid", `${pct(V.paid, V.released)} of released`]];', '["paid", V.noPay ? "" : `${pct(V.paid, V.released)} of released`]];'],
  ["unknown: river, paid", 'paid: ["Payments made", F(V.paid), [', 'paid: V.noPay ? ["Payments made", "—", ["not in your list"]] : ["Payments made", F(V.paid), ['],
  ["unknown: river, not yet paid", 'unpaid: ["Released, not yet paid", F(V.unpaid), [', 'unpaid: V.noPay ? ["Released", F(V.unpaid), ["payments not in your list"]] : ["Released, not yet paid", F(V.unpaid), ['],
  ["unknown: river, words on paid", 'paid: ["Payments made", `What has been paid so far:', 'paid: V0.noPay ? ["Payments made", "Your list has no payments, so what has been paid is not known.", "violet", "View payments"] : ["Payments made", `What has been paid so far:'],
  ["unknown: river, words on the rest", 'unpaid: ["Released, not yet paid", V0.unpaid > 0 ?', 'unpaid: ["Released, not yet paid", V0.noPay ? "Your list has no payments, so how much of this is paid is not known." : V0.unpaid > 0 ?'],
  ["unknown: river, line below", "const paid = V0.df > 0 ? `", "const paid = V0.df > 0 && V0.noPay ? `${F(V0.released)} of the ${F(V0.df)} recommended is released.` : V0.df > 0 ? `"],
  ["unknown: river, waiting for", '[V0.unpaid, "payment"]]', '[V0.noPay ? 0 : V0.unpaid, "payment"]]'],
  // vessels
  ["unknown: vessels, paid", 'paid: ["violetT", "Payments made", M(D.paid), "", `', 'paid: ["violetT", "Payments made", D.noPay ? "—" : M(D.paid), "", D.noPay ? "Your list has no payments, so what has been paid is not known." : `'],
  ["unknown: vessels, share", 'paid: [pc(D.paid, D.released), "of released"] };', 'paid: D.noPay ? ["", "not in your list"] : [pc(D.paid, D.released), "of released"] };'],
  ["unknown: vessels, not yet paid", 'unpaid: ["amberT", "Released, not yet paid", M(D.unpaid), pc(D.unpaid, D.released) + " of released", `', 'unpaid: ["amberT", D.noPay ? "Released, payments not known" : "Released, not yet paid", M(D.unpaid), D.noPay ? "not in your list" : pc(D.unpaid, D.released) + " of released", D.noPay ? "Your list has no payments, so how much of this is paid is not known." : `'],
  ["unknown: vessels, its note", '`Released, not yet paid, <b>${pc(D.unpaid, D.released)}</b>&nbsp;of&nbsp;released`]', 'D.noPay ? "Released, payments not in your list" : `Released, not yet paid, <b>${pc(D.unpaid, D.released)}</b>&nbsp;of&nbsp;released`]'],
  ["unknown: vessels, its short note", "unpaid: `Not yet paid, <b>${pc(D.unpaid, D.released)}</b>&nbsp;of&nbsp;released`,", 'unpaid: D.noPay ? "Payments not in your list" : `Not yet paid, <b>${pc(D.unpaid, D.released)}</b>&nbsp;of&nbsp;released`,'],
  ["unknown: vessels, no nought", '${big(D[k])}</span>${sub', '${k === "paid" && D.noPay ? "—" : big(D[k])}</span>${sub'],
  ["unknown: vessels, no nought, phone", '${big(D[k])}</span><span class="s">', '${k === "paid" && D.noPay ? "—" : big(D[k])}</span><span class="s">'],
  // river: with few projects the two figures of the approved budget had no dry place near it and stood on the pool's own words; now anywhere dry will do
  ["river: a dry place", 'else { b = seek(pws, 126, 5, lo, W * .9, under2) || [Q.ap[0] + 26, under2];', 'else if ((b = seek(pws, 126, 5, g, W - g - pws, under2) || seek(pws, 126, 1, g, W - g - pws, 40)) || (seek(pws, 58, 3, g, W - g - pws, under2) && V.nonB > 0 !== true)) { if (b) { put(0, b[0], b[1], pws, 58, 1); put(1, b[0], b[1] + 66, pws, 58, 1); } else { b = seek(pws, 58, 3, g, W - g - pws, under2); put(0, b[0], b[1], pws, 58, 1); } } else { b = [Q.ap[0] + 26, under2];'],
  // a closed briefing with a long line on a phone: its lower padding let half of the third line look out
  ["briefing: two whole lines", 'padding:`0 ${SP.md}px ${open ? SP.sm : SP.md}px`,', 'padding:`0 ${SP.md}px ${open ? SP.sm : 0}px`, marginBottom:open ? 0 : SP.md,'],
  // dial
  ["unknown: dial, no nought", "const fig = (i) => i.f || (", 'const fig = (i) => (i === I.paid && D.noPay ? "—" : i.f) || ('],
  ["unknown: dial, spoken", '"PKR " + m1(i.v)}. ', '"PKR " + (i === I.paid && D.noPay ? "—" : m1(i.v))}. '],
  ["exact: dial, nothing left out", 'for (const q of ["suCut", "remaining", "approvedNotReleased", "unpaid"]) reading(q, grp(Q));', 'for (const q of ["suCut", "remaining", "approvedNotReleased", "unpaid"]) if (q !== "suCut" || D.suCut > 0) reading(q, grp(Q));'],
  ["exact: dial, cell of nothing left out", 'cell("suCut", "Not recommended",', 'if (D.suCut > 0) cell("suCut", "Not recommended",'],
  ["unknown: dial, paid", 'u: pc(D.paid, D.released) + " of released", c: pc(D.paid, D.released) + " of released", s: "Paid out and confirmed by Finance."', 'u: D.noPay ? "not in your list" : pc(D.paid, D.released) + " of released", c: D.noPay ? "not in your list" : pc(D.paid, D.released) + " of released", s: D.noPay ? "Your list has no payments, so what has been paid is not known." : __dmLim("own") === true ? "Paid so far, from your list." : "Paid out and confirmed by Finance."'],
  ["unknown: dial, not yet paid", 'unpaid: { n: "Released, not yet paid", v: D.unpaid, a: D.paid, b: D.paid + D.unpaid, k: "amber", h: 1, u: pc(D.unpaid, D.released) + " of released", c: pc(D.unpaid, D.released) + " of released", s: `', 'unpaid: { n: D.noPay ? "Released, payments not known" : "Released, not yet paid", v: D.unpaid, a: D.paid, b: D.paid + D.unpaid, k: "amber", h: 1, u: D.noPay ? "payments not in your list" : pc(D.unpaid, D.released) + " of released", c: D.noPay ? "payments not in your list" : pc(D.unpaid, D.released) + " of released", s: D.noPay ? "Your list has no payments, so how much of this is paid is not known." : `'],
  ["unknown: dial, on the ring", 't: ["not yet paid", "unpaid"] },', 't: D.noPay ? ["payments not known", "not known"] : ["not yet paid", "unpaid"] },'],
  ["unknown: dial, cell", 'cell("unpaid", "Not yet paid", pc(D.unpaid, D.released) + " of released");', 'cell("unpaid", D.noPay ? "Payments not known" : "Not yet paid", D.noPay ? "of what is released" : pc(D.unpaid, D.released) + " of released");'],
  ["unknown: dial, cell of paid", 'cell("paid", "Payments made", pc(D.paid, D.released) + " of released");', 'cell("paid", "Payments made", D.noPay ? "not in your list" : pc(D.paid, D.released) + " of released");'],
  // every project
  ["unknown: projects, sentence", '${c("r", per(D.released) + " are released")} and ${c("p", per(D.paid) + " are paid")}.`', '${D.noPay ? "and " : ""}${c("r", per(D.released) + " are released")}${D.noPay ? "" : ` and ${c("p", per(D.paid) + " are paid")}`}.`'],
  ["unknown: projects, words on the rest", "unpaid: `${F(D.unpaid)} is released but not yet paid:", "unpaid: D.noPay ? `Your list has no payments, so how much of the ${F(D.released)} released is paid is not known.` : `${F(D.unpaid)} is released but not yet paid:"],
  ["unknown: projects, words on paid", "paid: `${F(D.paid)} is paid on", 'paid: D.noPay ? "Your list has no payments, so what has been paid is not known." : `${F(D.paid)} is paid on'],
  ["unknown: projects, paid", 'paid: fig("paid", "Payments made", F(D.paid), `${pl(nPaid)}<br>${pc(D.paid, D.released)} of released`, PIG.paid[1], pc(D.paid, D.released) + " of released"),', 'paid: D.noPay ? fig("paid", "Payments made", "—", "not in<br>your list", PIG.paid[1], "not in your list") : fig("paid", "Payments made", F(D.paid), `${pl(nPaid)}<br>${pc(D.paid, D.released)} of released`, PIG.paid[1], pc(D.paid, D.released) + " of released"),'],
  ["unknown: projects, not yet paid", 'unpaid: part("unpaid", F(D.unpaid), "to be paid", PIG.unp[1], "To be paid", pc(D.unpaid, D.released))', 'unpaid: part("unpaid", F(D.unpaid), D.noPay ? "payments not known" : "to be paid", PIG.unp[1], D.noPay ? "Payments not known" : "To be paid", D.noPay ? "" : pc(D.unpaid, D.released))'],

  ["unknown: projects, legend", '"Paid", paAp], [{ ok: 1, fa: 1, fr: 1 }, "<u>Released, to</u><s>To</s> be paid", sum(AP, p => Math.max(0, p.rel - p.paid))]', '"Paid", D.noPay ? null : paAp], [{ ok: 1, fa: 1, fr: 1 }, D.noPay ? "Released, payments not known" : "<u>Released, to</u><s>To</s> be paid", sum(AP, p => Math.max(0, p.rel - p.paid))]'],
  ["unknown: projects, legend figure", /(`<span class="a">\$\{t\}<\/span><span class="b">\$\{)F\(v\)/, '$1v == null ? "not in your list" : F(v)'],
  ["unknown: projects, hover", 'row(PIG.unp[1], "Released, to be paid", p.rel - p.paid)', 'row(PIG.unp[1], D.noPay ? "Released" : "Released, to be paid", p.rel - p.paid)'],
  ["unknown: earned value starts", 'title={Number(evm?.amount_released) > 0 ?', 'title={Number(evm?.amount_released) > 0 || Number(evm?.actual_cost) > 0 ?'],
  ["unknown: earned value starts, its line", 'message={Number(evm?.amount_released) > 0 ?', 'message={Number(evm?.amount_released) > 0 || Number(evm?.actual_cost) > 0 ?'],
  ["unknown: a project's release", ': "nothing released yet"}${paid ?', ': paid ? "no release recorded" : "nothing released yet"}${paid ?'],

  // ── a figure that is shown rounded still counts to the last digit: "3K not recommended" was only the rounding of the total ──
  ["exact: figure behind its text", "  if (/\\d\\s*[KMB]\\b/i.test(s)) return Math.max(0, __dmRead(s) / 1e6);", `  if (/\\d\\s*[KMB]\\b/i.test(s)) {
    const said = __dmRead(s), step = __dmRead(s.replace(/\\d[\\d,]*(\\.\\d+)?/, (_, f) => (f ? "0." + "0".repeat(f.length - 2) + "1" : "1")));
    return Math.max(0, (Math.abs(said - (+live || 0)) <= step * 0.51 ? +live || 0 : said) / 1e6);
  }`],
  ["exact: nothing left out", "suCut: Math.max(0, su - df),\n", "suCut: su - df > 1e-6 ? su - df : 0,\n"],
];
