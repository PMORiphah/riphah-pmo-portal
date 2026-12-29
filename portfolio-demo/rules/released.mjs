// A visitor's list without a released budget: a dash and "Not in your list" on every page and in every look, never 0 and never 0%, and nothing
// worked out from it (still to be released, not yet paid, how much of the plan is drawn). The question is asked in one place:
// releasedKnown() in src/live/performance.js. Used by brand.mjs right after UNKNOWN_RULES (rules/unknown.mjs), which do the same for payments.
// Also here: Cashflows and the Monthly Report name what of an own list's plan lies outside the year.
const HELPERS = "../portfolio-demo/src/live/performance.js";
const NO = '"Your list has no released budget, so what has been released is not known."';
const REPORT_BLANK = `
  if (!releasedKnown()) {
    for (const k of ["released_total", "released_projects", "released_pct_of_df", "released_on_approved", "approved_not_released"]) headline[k] = null;
    for (const list of [register, top, movedToApproved, ...Object.values(breakdown)]) if (Array.isArray(list)) for (const x of list) x.released = null;
    for (const m of funding) { m.released = null; m.released_cum = null; }
    if (month) Object.assign(month, { released: null, released_count: 0, released_list: [], corrections: 0, corrections_list: [], backdated: 0 });
    Object.assign(attention, { approved_nothing_released: [], released_before_approval: [] });
  }

  else if (!releaseDated()) for (const m of funding) { m.released = null; m.released_cum = null; }      // released, but nobody says when: no month can be named

  return {
    no_released: !releasedKnown(), no_release_dates: !releasedKnown() || !releaseDated(),
    calc_version: CALC_VERSION,`;

export const RELEASED_RULES = [
  ["released: helpers", /import \{ paymentsKnown, whyNoIndex, /, "import { paymentsKnown, releasedKnown, whyNoIndex, "],

  // ── the bars and legends that every page shares ──
  ["released: shared bars, helper", 'import { CountUp, useViewport, dataProps, Dialog, Modal, Button } from "./ui.jsx";', `import { CountUp, useViewport, dataProps, Dialog, Modal, Button } from "./ui.jsx";\nimport { releasedKnown } from "${HELPERS}";`],
  ["released: shared bars, hover", 'released !== undefined ? `Released ${fmtPKR(released)}` : null,', 'released !== undefined && releasedKnown() ? `Released ${fmtPKR(released)}` : null,'],
  ["released: shared legend", '{ label:"Approved", color:STEP.approved }, { label:"Released", color:STEP.released },\n', '{ label:"Approved", color:STEP.approved }, ...(releasedKnown() ? [{ label:"Released", color:STEP.released }] : []),\n'],

  // ── dashboard ──
  ["released: head, hover", '${d.approved_count} approved · ${fmtM(d.budget_consumed)} released`}', '${d.approved_count} approved${releasedKnown() ? ` · ${fmtM(d.budget_consumed)} released` : ""}`}'],
  ["released: head, spoken", 'aria-label={`Approved ${fmtM(ap)} and released ${fmtM(rl)} of', 'aria-label={`Approved ${fmtM(ap)}${releasedKnown() ? ` and released ${fmtM(rl)}` : ""} of'],
  ["released: head", "Released {fmtM(rl)}</span>", 'Released {releasedKnown() ? fmtM(rl) : "not in your list"}</span>'],
  ["released: budget, figure", 'const rlKv = { ...kv("budget_released", "", (+d.total_capex > 0 ?', 'const relKnown = releasedKnown(), rlKv = { ...kv("budget_released", "", !relKnown ? "Not in your list" : (+d.total_capex > 0 ?'],
  ["released: budget, dash", '" of total CAPEX" : "")), value:fmtM(d.budget_consumed) };', '" of total CAPEX" : "")), value: relKnown ? fmtM(d.budget_consumed) : "—" };'],
  ["released: budget, list", 'onCardClick={() => toggleCard("budget_released")} isSelected', 'onCardClick={relKnown ? () => toggleCard("budget_released") : undefined} isSelected'],
  ["released: budget, joints", "        if (!payKnown) steps[4].join = { p:null };\n", "        if (!relKnown) steps[3].join = { p:null };\n        if (!payKnown || !relKnown) steps[4].join = { p:null };\n"],
  ["released: living, list behind it", 'released:"budget_released", releasedEarly:"released_early", unpaid: payKnown ?', 'released: relKnown ? "budget_released" : "approved_projects", releasedEarly:"released_early", unpaid: !relKnown ? "approved_projects" : payKnown ?'],
  ["released: living, list behind the rest", 'approvedNotReleased:"approved_unreleased"', 'approvedNotReleased: relKnown ? "approved_unreleased" : "approved_projects"'],
  ["released: living, said", "data={livingData({ noPay:!payKnown, d,", "data={livingData({ noPay:!payKnown, noRel:!relKnown, d,"],
  ["released: not yet paid, vessel", "m:payKnown ? unpaid / 1e6 : 0,", "m:payKnown && relKnown ? unpaid / 1e6 : 0,"],
  ["released: not yet paid, list", 'onCardClick={payKnown ? () => toggleCard("released_unpaid") : undefined}', 'onCardClick={payKnown && relKnown ? () => toggleCard("released_unpaid") : undefined}'],
  ["released: not yet paid, figure", 'value={payKnown ? fmtM(unpaid) : "—"} sub={!payKnown ?', 'value={payKnown && relKnown ? fmtM(unpaid) : "—"} sub={!relKnown ? "Your list has no released budget" : !payKnown ?'],
  ["released: not yet paid, bar", "visual={payKnown ? <SparkBar T={T} value={unpaid}", "visual={payKnown && relKnown ? <SparkBar T={T} value={unpaid}"],
  ["released: top list, hover", '`Approved ${fmt(x.bac)}`, `Released ${fmt(x.rel)}`].join', '`Approved ${fmt(x.bac)}`, `Released ${releasedKnown() ? fmt(x.rel) : "not in your list"}`].join'],
  ["released: sum of a list", '["Released", relSum, T.textOf(STEP.released)]', '["Released", releasedKnown() ? relSum : null, T.textOf(STEP.released)]'],
  ["released: planned and released", "color:T.textOf(STEP.released) }}>{fmtM(actTotal)}</div>", 'color:T.textOf(STEP.released) }}>{releasedKnown() ? fmtM(actTotal) : "—"}</div>'],
  ["released: planned and released, hover", "line={`${fmtM(actTotal)} released against ${fmtM(planTotal)} planned.`}\n                  stat={`${pct.toFixed(1)}% of the recommended portfolio`}>",
    'line={releasedKnown() ? `${fmtM(actTotal)} released against ${fmtM(planTotal)} planned.` : "Your list has no released budget, so only the plan is drawn."}\n                  stat={releasedKnown() ? `${pct.toFixed(1)}% of the recommended portfolio` : undefined}>'],

  // ── Sites ──
  ["released: sites", '{ label:"Released",  value:fmtM(k.released), sub:`${pct(k.released, k.dfBudget)}% of DF`,', '{ label:"Released",  value: releasedKnown() ? fmtM(k.released) : "—", sub: releasedKnown() ? `${pct(k.released, k.dfBudget)}% of DF` : "Not in your list",'],
  ["released: sites, line", "% approved · ${pct(k.released, k.dfBudget)}% released`}", '% approved · ${releasedKnown() ? `${pct(k.released, k.dfBudget)}% released` : "released not in your list"}`}'],

  // ── the page of one project ──
  ["released: a project, bar", '["Released", released, STEP.released],\n', '...(releasedKnown() ? [["Released", released, STEP.released]] : []),\n'],
  ["released: a project, tile", ': "Nothing released yet", f: base ? rel / base : 0 },', ': releasedKnown() ? "Nothing released yet" : "Not in your list", f: base ? rel / base : 0 },'],
  ["released: a project, tasks", '            : "This project is approved but no budget has been released yet.";', '            : !releasedKnown() ? "Your list has no released budget." : "This project is approved but no budget has been released yet.";'],
  ["released: a project, tasks open", "const inExecution = details.workflow_stage === \"approved\" && funded;", 'const inExecution = details.workflow_stage === "approved" && (funded || !releasedKnown());'],
  ["released: a project, sentence", ': paid ? "no release recorded" : "nothing released yet"}${paid ?', ': !releasedKnown() ? "released not in your list" : paid ? "no release recorded" : "nothing released yet"}${paid ?'],
  ["released: a project, summary", 'value={fmtFull(details.amount_released)} />', 'value={releasedKnown() ? fmtFull(details.amount_released) : "Not in your list"} />'],
  ["released: a project, still to come", "value={fmtFull(parseFloat(details.bac||0) - parseFloat(details.amount_released||0))} vc={EMERALD} />", 'value={releasedKnown() ? fmtFull(parseFloat(details.bac||0) - parseFloat(details.amount_released||0)) : "—"} vc={releasedKnown() ? EMERALD : T.dim} />'],
  ["released: a project, earned value", ': "Earned value starts when the budget is released"}', ': releasedKnown() ? "Earned value starts when the budget is released" : "Earned value starts with a % complete and an actual cost"}'],

  // ── the four living looks: what is not known is no amount anywhere ──
  ["released: living, taken in", "typed = {}, noPay = false }) {", "typed = {}, noPay = false, noRel = false }) {"],
  ["released: living, still to be released", "approvedNotReleased: Math.max(0, approved - relAp),", "approvedNotReleased: noRel ? 0 : Math.max(0, approved - relAp),"],
  ["released: living, kept", "  return {\n    noPay, su, suProposals, df,", "  return {\n    noPay, noRel, su, suProposals, df,"],
  // river
  ["released: river, V", "return { noPay: D.noPay, su, df,", "return { noPay: D.noPay, noRel: D.noRel, su, df,"],
  ["released: river, share", '["released", V.early > .05 ? "" :', '["released", V.noRel || V.early > .05 ? "" :'],
  ["released: river, share of paid", '["paid", V.noPay ? "" :', '["paid", V.noPay || V.noRel ? "" :'],
  ["released: river, figure", 'released: ["Released", F(V.released), V.early', 'released: V.noRel ? ["Released", "—", ["not in your list"]] : ["Released", F(V.released), V.early'],
  ["released: river, paid", '...ph(`${pct(V.paid, V.released)} of released`)]],', '...(V.noRel ? [] : ph(`${pct(V.paid, V.released)} of released`))]],'],
  ["released: river, still to be released", 'approvedNotReleased: ["Approved, not yet released", F(V.anr), []],', 'approvedNotReleased: V.noRel ? ["Approved", F(V.anr), ["released not in your list"]] : ["Approved, not yet released", F(V.anr), []],'],
  ["released: river, name of the pool", 'txt.approvedNotReleased[0] = "Approved,<br>not yet released";', 'if (!V.noRel) txt.approvedNotReleased[0] = "Approved,<br>not yet released";'],
  ["released: river, phone", '</b>approved, ${tw("approved, not yet released", 13, 500) > Lw ? "not<br>yet released" : "not yet released"}`', '</b>approved, ${V.noRel ? "released<br>not in your list" : tw("approved, not yet released", 13, 500) > Lw ? "not<br>yet released" : "not yet released"}`'],
  ["released: river, what waits", 'wait = [[V0.remaining, "approval"], [V0.anr, "release"],', 'wait = [[V0.remaining, "approval"], [V0.noRel ? 0 : V0.anr, "release"],'],
  ["released: river, not yet paid", 'unpaid: V.noPay ? ["Released", F(V.unpaid), ["payments not in your list"]] :', 'unpaid: V.noRel ? ["Released, not yet paid", "—", ["not in your list"]] : V.noPay ? ["Released", F(V.unpaid), ["payments not in your list"]] :'],
  ["released: river, words", 'released: ["Released", V0.early > 0 ?', `released: ["Released", V0.noRel ? ${NO} : V0.early > 0 ?`],
  ["released: river, words on paid", '`What has been paid so far: ${share(V0.paid, V0.released)} of the released budget.`', 'V0.noRel ? "What has been paid so far. Your list has no released budget to compare it with." : `What has been paid so far: ${share(V0.paid, V0.released)} of the released budget.`'],
  ["released: river, words on the rest", '["Approved, not yet released", split(', `["Approved, not yet released", V0.noRel ? ${NO} : split(`],
  ["released: river, words on not yet paid", '["Released, not yet paid", V0.noPay ?', `["Released, not yet paid", V0.noRel ? ${NO} : V0.noPay ?`],
  ["released: river, line below", "const paid = V0.df > 0 && V0.noPay ? `", "const paid = V0.df > 0 && V0.noPay && V0.noRel ? `${F(V0.approved)} of the ${F(V0.df)} recommended is approved.` : V0.df > 0 && V0.noPay ? `"],
  ["released: river, what is left of an approved project", ': ", nothing released yet"}.`;', ': V0.noRel ? "" : ", nothing released yet"}.`;'],
  // vessels
  ["released: vessels, nothing said to wait", "relIn = Math.min(n0(D.releasedOnApproved), ap),", "relIn = D.noRel ? ap : Math.min(n0(D.releasedOnApproved), ap),"],
  ["released: vessels, nothing flows on", '[ap - relIn, "approvedNotReleased", "amber"]], pass: relIn },', '[ap - relIn, "approvedNotReleased", "amber"]], pass: D.noRel ? 0 : relIn },'],
  ["released: vessels, words", 'released: ["cyanT", "Budget released", M(D.released), pl(D.releasedN), `', `released: ["cyanT", "Budget released", D.noRel ? "—" : M(D.released), D.noRel ? "" : pl(D.releasedN), D.noRel ? ${NO} : \``],
  ["released: vessels, paid", '`${M(D.paid)} has been paid, ${pc(D.paid, D.released)} of what was released.`', '`${M(D.paid)} has been paid${D.noRel ? "" : `, ${pc(D.paid, D.released)} of what was released`}.`'],
  ["released: vessels, share of paid", 'paid: D.noPay ? ["", "not in your list"] : [pc(D.paid, D.released), "of released"] };', 'paid: D.noPay ? ["", "not in your list"] : D.noRel ? null : [pc(D.paid, D.released), "of released"] };'],
  ["released: vessels, under the glass", "const onAp = `", 'const onAp = D.noRel ? "not in your list" : `'],
  ["released: vessels, no nought", '${k === "paid" && D.noPay ? "—" : big(D[k])}', '${(k === "paid" && D.noPay) || (k === "released" && D.noRel) ? "—" : big(D[k])}'],
  // dial
  ["released: dial, words", 'released: { n: "Budget released", v: D.released, a: 0, b: D.released, k: "cyan", u:', `released: D.noRel ? { n: "Budget released", v: 0, a: 0, b: 0, k: "cyan", u: "not in your list", c: "not in your list", s: ${NO}, p: "" } : { n: "Budget released", v: D.released, a: 0, b: D.released, k: "cyan", u:`],
  ["released: dial, before approval", 'c: pc(D.releasedEarly, D.released) + " of released", s: early ?', `c: D.noRel ? "not in your list" : pc(D.releasedEarly, D.released) + " of released", s: D.noRel ? ${NO} : early ?`],
  ["released: dial, paid", 'u: D.noPay ? "not in your list" : pc(D.paid, D.released) + " of released", c: D.noPay ? "not in your list" : pc(D.paid, D.released) + " of released",', 'u: D.noPay ? "not in your list" : D.noRel ? "paid so far" : pc(D.paid, D.released) + " of released", c: D.noPay ? "not in your list" : D.noRel ? "paid so far" : pc(D.paid, D.released) + " of released",'],
  ["released: dial, no nought", /i === I\.paid && D\.noPay \?/g, "((i === I.paid && D.noPay) || (D.noRel && [I.released, I.releasedEarly, I.approvedNotReleased, I.unpaid].includes(i))) ?"],
  ["released: dial, readings", 'reading("released", g); under("",', 'reading("released", g); if (!D.noRel) under("",'],
  ["released: dial, readings before approval", ' under("releasedEarly", early ?', ' if (!D.noRel) under("releasedEarly", early ?'],
  ["released: dial, what has not moved on", 'if (q !== "suCut" || D.suCut > 0) reading(q, grp(Q));', 'if ((q !== "suCut" || D.suCut > 0) && !(D.noRel && (q === "approvedNotReleased" || q === "unpaid"))) reading(q, grp(Q));'],
  ["released: dial, cell of the rest", 'cell("approvedNotReleased", "Not yet released", pc(', 'cell("approvedNotReleased", "Not yet released", D.noRel ? "not in your list" : pc('],
  ["released: dial, cell", 'cell("released", "Budget released", early ?', 'cell("released", "Budget released", D.noRel ? "not in your list" : early ?'],
  ["released: dial, cell of not yet paid", 'cell("unpaid", D.noPay ? "Payments not known"', 'cell("unpaid", D.noRel ? "Not yet paid" : D.noPay ? "Payments not known"'],
  ["released: dial, cell of not yet paid, below", 'D.noPay ? "of what is released" :', 'D.noRel ? "not in your list" : D.noPay ? "of what is released" :'],
  ["released: dial, cell of paid", 'cell("paid", "Payments made", D.noPay ? "not in your list" :', 'cell("paid", "Payments made", D.noPay ? "not in your list" : D.noRel ? "paid so far" :'],
  ["released: dial, cell before approval", 'cell("releasedEarly", "Released early", early ?', 'cell("releasedEarly", "Released early", D.noRel ? "not in your list" : early ?'],
  // every project
  ["released: projects, sentence", '${D.noPay ? "and " : ""}${c("r", per(D.released) + " are released")}', '${D.noRel ? (D.noPay ? "and what is released or paid is not in your list" : "what is released is not in your list") : `${D.noPay ? "and " : ""}${c("r", per(D.released) + " are released")}`}'],
  ["released: projects, words on approved", '`${F(D.approved)} is approved on ${pl(D.approvedN)}; ${F(D.approvedNotReleased)} of it is still to be released.`', '`${F(D.approved)} is approved on ${pl(D.approvedN)}${D.noRel ? "" : `; ${F(D.approvedNotReleased)} of it is still to be released`}.`'],
  ["released: projects, words", "released: `${F(D.released)} is released on", `released: D.noRel ? ${NO} : \`\${F(D.released)} is released on`],
  ["released: projects, words on the rest", "unpaid: D.noPay ? `Your list", `unpaid: D.noRel ? ${NO} : D.noPay ? \`Your list`],
  ["released: projects, words on paid", "`${F(D.paid)} is paid on ${pl(nPaid)}, ${pc(D.paid, D.released)} of what was released.`", "`${F(D.paid)} is paid on ${pl(nPaid)}${D.noRel ? \"\" : `, ${pc(D.paid, D.released)} of what was released`}.`"],
  ["released: projects, figure", 'released: fig("released", "Released", F(D.released),', 'released: D.noRel ? fig("released", "Released", "—", "not in<br>your list", PIG.unp[1], "not in your list") : fig("released", "Released", F(D.released),'],
  ["released: projects, paid", '`${pl(nPaid)}<br>${pc(D.paid, D.released)} of released`, PIG.paid[1], pc(D.paid, D.released) + " of released"),', '`${pl(nPaid)}${D.noRel ? "" : `<br>${pc(D.paid, D.released)} of released`}`, PIG.paid[1], D.noRel ? pl(nPaid) : pc(D.paid, D.released) + " of released"),'],
  ["released: projects, group", '<span class="s">${F(D.releasedOnApproved)} of their ${F(D.approved)} is released, ${pc(D.releasedOnApproved, D.approved)}</span>`', '<span class="s">${D.noRel ? `${F(D.approved)}, released not in your list` : `${F(D.releasedOnApproved)} of their ${F(D.approved)} is released, ${pc(D.releasedOnApproved, D.approved)}`}</span>`'],
  ["released: projects, group awaiting", ': "Nothing released on them yet", off', ': D.noRel ? "Not approved yet" : "Nothing released on them yet", off'],
  ["released: projects, legend", '"<u>Approved, to</u><s>To</s> be released", Math.max(0, D.approved - relAp)]].forEach(', 'D.noRel ? (D.noPay ? "Approved" : "<u>Approved, to</u><s>To</s> be paid") : "<u>Approved, to</u><s>To</s> be released", Math.max(0, D.approved - relAp)]].filter((x, i) => !D.noRel || i !== 1).forEach('],
  ["released: projects, hover", 'row(PIG.appr[1], "Approved, to be released", p.ap - p.rel)', 'row(PIG.appr[1], D.noRel ? "Approved" : "Approved, to be released", p.ap - p.rel)'],

  // ── Project Cashflows ──
  ["released: cashflows, tile", 'value={`PKR ${fmtM(totals.drawn)}`}\n            sub={`${pctDrawn.toFixed(1)}% drawn`}', 'value={releasedKnown() ? `PKR ${fmtM(totals.drawn)}` : "—"}\n            sub={releasedKnown() ? `${pctDrawn.toFixed(1)}% drawn` : "Not in your list"}'],
  ["released: cashflows, tile, hover", "insight={`${fmtM(totals.drawn)} released against ${fmtM(headTotal)}", `insight={!releasedKnown() ? ${NO} : \`\${fmtM(totals.drawn)} released against \${fmtM(headTotal)}`],
  // The monthly plan of an own list holds only what falls in the year: the released amounts are compared with the whole of it.
  ["plan: cashflows, of plan", "const pctPlan  = totals.capexTotal ? (totals.drawn/totals.capexTotal*100) : 0;", "const planAll = !filtered && outsideYear() ? headTotal : totals.capexTotal, pctPlan = planAll ? (totals.drawn/planAll*100) : 0;"],
  ["plan: cashflows, of plan, unknown", "nothing = noDates && !totals.drawn;", "nothing = (noDates && !totals.drawn) || !!(filtered && outsideYear());"],
  ["plan: cashflows, of plan, name", /(\}\)\(\)\}\n +<div>\n +<div style=\{\{ \.\.\.TYPE\.label, color:T\.muted, marginBottom:3 \}\}>)Of plan<\/div>/, '$1{!filtered && outsideYear() ? "Of CAPEX" : "Of plan"}</div>'],
  ["plan: cashflows, of plan, hover", "line={`${fmtM(totals.drawn)} released against ${fmtM(totals.capexTotal)} planned.`}\n              stat={`${pctPlan.toFixed(1)}% of the monthly plan`}>", `line={releasedKnown() ? \`\${fmtM(totals.drawn)} released against \${fmtM(planAll)} planned.\` : ${NO}}\n              stat={nothing ? undefined : \`\${pctPlan.toFixed(1)}% of the \${planAll === totals.capexTotal ? "monthly plan" : "whole plan"}\`}>`],
  ["released: cashflows, figure", "color:T.textOf(STEP.released) }}>{fmtM(totals.drawn)}</div>", 'color:T.textOf(STEP.released) }}>{releasedKnown() ? fmtM(totals.drawn) : "—"}</div>'],

  ["plan: cashflows, no peak", "    const peak  = monthly.reduce((a,b) => (b.total > (a?.total ?? -1) ? b : a), null);", "    const peak  = peakOf(monthly.reduce((a,b) => (b.total > (a?.total ?? -1) ? b : a), null), monthly);"],
  ["plan: cashflows, no peak, drawn", "{totals.peak && !(isCompact && nowLabel", "{totals.peak && !totals.peak.flat && !(isCompact && nowLabel"],
  ["plan: cashflows, no peak, hover", "insight={totals.peak ? `The heaviest", 'insight={totals.peak?.flat ? "The plan is the same in every month." : totals.peak ? `The heaviest'],
  ["released: cashflows, helper", 'import { cashLine, releaseLine, isEven, planOnly, isOwnList } from "../portfolio-demo/src/demoImport.js";', `import { cashLine, releaseLine, isEven, planOnly, isOwnList } from "../portfolio-demo/src/demoImport.js";\nimport { outsideYear, peakOf, releasedKnown } from "${HELPERS}";`],

  // ── Monthly Report ──
  ["released: report, helper", `import { behindPlan } from "${HELPERS}";`, `import { behindPlan, outsideYear, releaseDated, releasedKnown } from "${HELPERS}";`],
  ["released: report, not known", "\n  return {\n    calc_version: CALC_VERSION,", REPORT_BLANK],
  ["released: report, a dash for nothing known", "export const fmtM = (n, d = 1) => `", 'export const fmtM = (n, d = 1) => n == null ? "—" : `'],
  ["released: report, no share of nothing known", "export const fmtPct = (x, d = 1) => `", 'export const fmtPct = (x, d = 1) => x == null ? "—" : `'],
  ["released: report, tile", 'value={`PKR ${fmtM(h.released_total)}`} sub={`${fmtPct(h.released_pct_of_df)} of DF Recommended · ${h.released_projects} project${h.released_projects === 1 ? "" : "s"}`} delta={', 'value={f.no_released ? "—" : `PKR ${fmtM(h.released_total)}`} sub={f.no_released ? "Not in your list" : `${fmtPct(h.released_pct_of_df)} of DF Recommended · ${h.released_projects} project${h.released_projects === 1 ? "" : "s"}`} delta={f.no_released ? null : '],
  ["released: report, tile of the rest", 'value={`PKR ${fmtM(h.approved_not_released)}`} sub="approved budget less released, on approved projects" delta={', 'value={f.no_released ? "—" : `PKR ${fmtM(h.approved_not_released)}`} sub={f.no_released ? "Released not in your list" : "approved budget less released, on approved projects"} delta={f.no_released ? null : '],
  ["released: report, card", 'value={`PKR ${fmtM(h.released_total)}`} color={STEP.released} meter={h.released_pct_of_df || 0}\n            sub={<>', 'value={f.no_released ? "—" : `PKR ${fmtM(h.released_total)}`} color={STEP.released} meter={h.released_pct_of_df || 0}\n            sub={f.no_released ? "Not in your list" : <>'],
  ["released: report, card of the rest", 'value={`PKR ${fmtM(h.approved_not_released)}`} color={T.warning}\n            sub={', 'value={f.no_released ? "—" : `PKR ${fmtM(h.approved_not_released)}`} color={T.warning}\n            sub={f.no_released ? "Released not in your list" : '],
  ["released: report, headline", "title={`PKR ${fmtM(h.released_total)} released of PKR ${fmtM(h.df_total)};", "title={`${f.no_released ? `PKR ${fmtM(h.approved_bac)} approved of PKR ${fmtM(h.df_total)}` : `PKR ${fmtM(h.released_total)} released of PKR ${fmtM(h.df_total)}`};"],
  ["released: report, this month", "    {f.month ? <>\n      <li>PKR <b>{fmtM(f.month.released)}</b>", "    {f.no_released ? <li>What was released is not in your list.</li> : f.month ? <>\n      <li>PKR <b>{fmtM(f.month.released)}</b>"],
  ["released: report, list moved to approved", /fmtPKR\(p\.released\)\}(<\/td><\/tr>\)\} \/>|<\/Fact>\n)/g, 'p.released == null ? "—" : fmtPKR(p.released)}$1'],
  ["released: report, share of a site", 'g.df ? fmtPct(g.released / g.df, 0) : "—"', 'g.df && g.released != null ? fmtPct(g.released / g.df, 0) : "—"'],
  ["released: report, words of a site", '· released {fmtM(g.released)} ({g.df && g.released != null ? fmtPct(g.released / g.df, 0) : "—"})</div>', '{f.no_released ? "" : <> · released {fmtM(g.released)} ({g.df ? fmtPct(g.released / g.df, 0) : "—"})</>}</div>'],
  ["released: report, words of a group", 's"} · released ${fmtM(g.released)}`} value={fmtM(g.df)} />)}', 's"}${f.no_released ? "" : ` · released ${fmtM(g.released)}`}`} value={fmtM(g.df)} />)}'],
  ["released: report, head of a group", "{l} · projects · DF Rec. · released</div>", '{l} · projects · DF Rec.{f.no_released ? "" : " · released"}</div>'],
  ["released: report, funding", 'sub="Cumulative; released by each project\'s budget release date"', 'sub={f.no_release_dates ? f.no_released ? "Cumulative. Your list has no released budget, so only the plan is drawn" : "Cumulative. Your list gives no release dates, so only the plan is drawn" : "Cumulative; released by each project\'s budget release date"}'],
  ["released: report, funding card", 'insight="Cumulative; released by each project\'s budget release date"', 'insight={f.no_release_dates ? f.no_released ? "Cumulative. Your list has no released budget, so only the plan is drawn" : "Cumulative. Your list gives no release dates, so only the plan is drawn" : "Cumulative; released by each project\'s budget release date"}'],
  ["released: report, sites", 'sub="CAPEX; approved = stage Approved or Closed · bars: approved (gold) and released (teal) against DF Recommended"', 'sub={f.no_released ? "CAPEX; approved = stage Approved or Closed · bars: approved (gold) against DF Recommended · released is not in your list" : "CAPEX; approved = stage Approved or Closed · bars: approved (gold) and released (teal) against DF Recommended"}'],
  ["released: report, legend", /( +)(<span><span style=\{\{ display:"inline-block", width:18, borderTop:`3px solid \$\{C\.gold\}`, verticalAlign:"middle" \}\} \/> Released<\/span>)/, "$1{!f.no_release_dates && $2}"],
  ["released: report, legend of the cards", '{ label:"Released", color:pal.rel, line:true }]} />', '...(f.no_release_dates ? [] : [{ label:"Released", color:pal.rel, line:true }])]} />'],
  ["released: report, month by month", "· planned (dashed) and released (gold), PKR</span>", '· planned{f.no_release_dates ? "" : " (dashed) and released (gold)"}, PKR</span>'],
  ["released: report, how the chart places it", /\{" "\}(This chart places each project's released amount in the month [^\n]*?during the month\.)\n/g, '{f.no_release_dates ? "" : <> $1</>}\n'],
  ["released: report, what released means", /\{" "\}Released means disbursed to the project, not spent\./g, '{f.no_released ? "" : " Released means disbursed to the project, not spent."}'],
  ["released: report, investments", '· PKR ${fmtM(h.investment_released)} released`}', '${f.no_released ? "" : ` · PKR ${fmtM(h.investment_released)} released`}`}'],
  ["released: report, latest", '["Released", <>PKR {fmtM(latest.headline.released_total)}</>, `${fmtPct(latest.headline.released_pct_of_df, 0)} of recommended`]', '["Released", latest.headline.released_total == null ? "—" : <>PKR {fmtM(latest.headline.released_total)}</>, latest.headline.released_total == null ? "not in your list" : `${fmtPct(latest.headline.released_pct_of_df, 0)} of recommended`]'],
  ["plan: report", /The cash-flow plan \(PKR \{fmtM\(f\.funding\.plan_total\)\} on current projects, CAPEX including PMDC\) has not been revised since it was loaded; \{planNote\(f, h\)\}/g,
    "{reportPlan(f.funding.plan_total, h.df_total, fmtM) || <>The cash-flow plan (PKR {fmtM(f.funding.plan_total)} on current projects, CAPEX including PMDC) has not been revised since it was loaded; {planNote(f, h)}</>}"],
  ["plan: report, helper", 'const ymOf = (r) => String(r.period).slice(0, 7);', `import { reportPlan } from "${HELPERS}";\nconst ymOf = (r) => String(r.period).slice(0, 7);`],
  ["plan: report, releases of earlier years", "  if (preFy) funding.forEach(", "  if (preFy && !outsideYear()) funding.forEach("],

  // ── Sites, compared ──
  ["released: compare, helper", 'import { goldText } from "./ds.jsx";\n', `import { goldText } from "./ds.jsx";\nimport { releasedKnown } from "${HELPERS}";\n`],
  ["released: compare, column", "show: r => fmtM(r.released), sub: r => `${pct(r.releasedRate)} of DF`,", 'show: r => releasedKnown() ? fmtM(r.released) : "—", sub: r => releasedKnown() ? `${pct(r.releasedRate)} of DF` : "not in your list",'],
  ["released: compare, column, colour", 'sort: r => r.releasedRate, good: r => r.releasedRate,', 'sort: r => r.releasedRate, good: r => releasedKnown() ? r.releasedRate : null,'],
  ["released: compare, fastest", "  if (ranked.length < 2) return null;", "  if (ranked.length < 2 || !releasedKnown()) return null;"],
  ["released: compare, head to head", 'show: r => `PKR ${fmtM(r.released)}`, sub: r => `${pct(r.releasedRate)} of DF Recommended` }', 'show: r => releasedKnown() ? `PKR ${fmtM(r.released)}` : "—", sub: r => releasedKnown() ? `${pct(r.releasedRate)} of DF Recommended` : "Not in your list" }'],
  ["released: compare, pairs", '  add("Fastest vs slowest release",', '  if (releasedKnown()) add("Fastest vs slowest release",'],
  ["released: compare, cards", " · {pct(r.releasedRate)} released</span>", '{releasedKnown() ? ` · ${pct(r.releasedRate)} released` : ""}</span>'],
  ["released: compare, line", " approved · released PKR {fmtM(totals.released)}", ' approved · {releasedKnown() ? `released PKR ${fmtM(totals.released)}` : "released not in your list"}'],
  ["released: compare, file", "Math.round(r.released), Math.round(r.releasedRate * 1000) / 10,", '...(releasedKnown() ? [Math.round(r.released), Math.round(r.releasedRate * 1000) / 10] : ["", ""]),'],
];
