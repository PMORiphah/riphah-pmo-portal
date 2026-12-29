// The Monthly Report, and figures that stand in more than one place (runs after the rules that change words and looks).
// Report on paper: a cover to the edges, six sheets, "page n of N" from the printer's own page count, no table of 48 projects on two sheets.

const HELPERS = `const ymOf = (r) => String(r.period).slice(0, 7);
// The last day the figures cover: a report "as at 1 Oct, 00:00" is a report as at 30 September.
const asDay = (iso) => fmtDay(new Date(Date.parse(iso) - 1).toISOString());
// Round steps for a scale, at most five of them, in the visitor's own currency.
const roundTicks = (max) => {
  const p = 10 ** Math.floor(Math.log10(max)), step = [0.2, 0.25, 0.5, 1, 2].map((s) => s * p).find((s) => max / s <= 5.0001) || 2 * p;
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => i * step);
};
const canCountPages = typeof CSSMarginRule !== "undefined";`;

const PAPER = `
  html.br-printing .br-page { zoom: 1; padding: 0 10mm !important; }
  html.br-printing .br-page:last-child { zoom: .93; padding: 0 10.75mm !important; }
  html.br-printing .br-page:last-child td, html.br-printing .br-page:last-child th { padding: 3.4px 5px !important; }
  html.br-printing .br-cover { margin: 0 -10mm !important; padding: 17mm 10mm 10mm !important; }
  html.br-printing .br-cover-rule { margin: 0 -10mm 24px !important; }
  html.br-printing tr, html.br-printing li, html.br-printing svg { break-inside: avoid; }
  html.br-printing .br-page th { font-size: 8.5px !important; }
  html.br-printing thead { display: table-header-group; }
  html.br-printing .br-h { break-after: avoid; break-inside: avoid; }`;

// The footer is written by the printer (margin boxes): only it knows how many sheets there are. A browser without them keeps the line under each part.
const PRINT = `const printFooter = () => {
  const foot = [...document.querySelectorAll(".br-print-root .br-page .br-foot > span")].slice(0, 2).map((s) => s.textContent.trim());
  const el = document.getElementById("br-print-foot") || document.head.appendChild(Object.assign(document.createElement("style"), { id:"br-print-foot" }));
  const q = (s) => '"' + String(s || "").replace(/[\\\\"]/g, "\\\\$&").replace(/\\s+/g, " ") + '"', look = "font: 7.5pt Inter, 'Segoe UI', Arial, sans-serif; color: #53697F; vertical-align: middle;";
  el.textContent = canCountPages ? "@page { @bottom-left { content: " + q(foot[0]) + "; padding-left: 10mm; " + look + " } @bottom-right { content: " + q((foot[1] || "").replace(/page \\d+$/, "page ")) + " counter(page) \\" of \\" counter(pages); padding-right: 10mm; " + look + " } }\\n@media print { html.br-printing .br-foot { display: none !important; } }" : "";
  return foot;
};
const printReport = async () => {`;

export const REPORT_RULES = [
  // ── paper ──
  ["report: sheet margins", "@page { size: A4; margin: 11mm 10mm; }", "@page { size: A4; margin: 12mm 0 15mm; }\n@page :first { margin-top: 0; }"],
  ["report: sheets", /\n  html\.br-printing \.br-page \{ zoom: \.955; \}\n  html\.br-printing \.br-cover \{[^\n]*\n  html\.br-printing \.br-cover-rule \{[^\n]*?\}(?=`|\n)/, PAPER],
  ["report: helpers", "const ymOf = (r) => String(r.period).slice(0, 7);", HELPERS],
  ["report: page n of N", "const printReport = async () => {", PRINT],
  ["report: the file has the report's name", '  document.documentElement.classList.add("br-printing");\n  const done = () => { document.documentElement.classList.remove("br-printing");',
    '  const foot = printFooter(), was = document.title;\n  document.title = [document.querySelector(".br-print-root .br-cover > div:nth-of-type(2)")?.textContent, (foot[1] || "").split(" · ")[0]].filter(Boolean).join(", ");\n  document.documentElement.classList.add("br-printing");\n  const done = () => { document.title = was; document.documentElement.classList.remove("br-printing");'],
  ["report: headings stay with their part", '<div style={{ margin:"4px 0 12px", borderLeft:`4px solid ${C.gold}`, paddingLeft:12 }}>', '<div className="br-h" style={{ margin:"4px 0 12px", borderLeft:`4px solid ${C.gold}`, paddingLeft:12 }}>'],
  // How to read the report stands on the second sheet, before the figures it explains, not alone behind the register.
  ["report: definitions before the figures", /(<div style=\{\{ fontSize:11\.5 \}\}>None\.<\/div>\}\n)(      <\/>\)\}\n[\s\S]*?)(        <div className="br-avoid" style=\{\{ marginTop:18 \}\}>\n          <H>Definitions and what this report does not cover<\/H>[\s\S]*?<\/ul>\n        <\/div>\n)(      <\/>\)\}\n    <\/div>)/,
    (m, a, b, c, d) => a + c.replace("marginTop:18", "marginTop:26").replace("Definitions and what this report does not cover", "How to read this report") + b + d],
  ["report: register on one sheet", 'widths={["30%", "11%", "14%", "14%", "13%", "9%", "9%"]}', 'widths={["34.5%", "12%", "15%", "12.5%", "11%", "7.5%", "7.5%"]}'],
  ["report: stage on one line", 'return <span style={{ display:"inline-flex", alignItems:"baseline", gap:5, color:LT.textOf(c), fontSize:10.5,', 'return <span style={{ display:"inline-flex", alignItems:"baseline", gap:5, whiteSpace:"nowrap", color:LT.textOf(c), fontSize:10.5,'],
  ["report: largest on one line each", 'widths={["40%", "13%", "17%", "10%", "10%", "10%"]}', 'widths={["37%", "15%", "18%", "12%", "9%", "9%"]}'],

  // ── charts: round scales, figures beside their own bar ──
  ["report: round scale", /  const max = Math\.max\(1, \.\.\.months\.map\(m => Math\.max\((m\.plan \|\| 0, m\.released \|\| 0|m\.plan_cum, m\.released_cum \|\| 0)\)\)\);/g, "  const ticks = roundTicks(Math.max(1, ...months.map(m => Math.max($1)))), max = ticks[ticks.length - 1];"],
  ["report: round scale, bars", "  const ticks = [0, .5, 1].map(t => t * max);\n", ""],
  ["report: round scale, line", "  const ticks = [0, .25, .5, .75, 1].map(t => t * max);\n", ""],
  ["report: figure over its bar", 'x={cx + 1 + bw / 2} y={y(m.released) - 4} fontSize="8.5" textAnchor="middle"', 'x={cx + 1} y={y(m.released) - 4} fontSize="8.5" textAnchor="start"'],

  // ── words ──
  ["report: day on the cover", /as at the end of \$\{f\.period\} \(\$\{(fmtDay\(new Date\(new Date\(f\.as_at\)\.getTime\(\) - 1\)\.toISOString\(\)\))\}\)/g, "as at ${$1}"],
  // "In execution" would say that work goes on at projects that have not begun: the stage is called what it is called everywhere else.
  ["report: approved stage", 'approved: "Approved (in execution)"', 'approved: "Approved"'],
  ["report: approved and closed", "${h.approved_in_execution} in execution, ${h.approved_closed} closed", "${h.approved_in_execution} active, ${h.approved_closed} closed"],
  ["report: approved and closed, cards", "{h.approved_in_execution} in execution, {h.approved_closed} closed.", "{h.approved_in_execution} active, {h.approved_closed} closed."],
  ["report: day of the figures", /fmtDay\((f|latest|r)\.as_at\)/g, "asDay($1.as_at)"],
  ["report: one project", /\$\{(h\.capex_count|h\.approved_count|h\.released_projects|h\.pmdc_count|h\.investment_count|g\.count|f\.past\.no_progress|f\.register\.length)\} projects/g, '${$1} project${$1 === 1 ? "" : "s"}'],
  ["report: one project, cards", />\{(h\.capex_count|h\.approved_count|g\.count|f\.past\.no_progress)\} projects/g, '>{$1} {$1 === 1 ? "project" : "projects"}'],
  ["report: one project still open", />projects still open</g, '>{f.past.open === 1 ? "project" : "projects"} still open<'],
  ["report: one line", /on \{f\.carry\.count\} lines/g, 'on {f.carry.count} {f.carry.count === 1 ? "line" : "lines"}'],
  ["report: one line, cards", "sub={`${s.count} lines`}", 'sub={`${s.count} ${s.count === 1 ? "line" : "lines"}`}'],
  ["report: largest group", /\$\{big\.count\} of \$\{(tot|stageTotal)\} projects/g, '${big.count} of ${$1} project${$1 === 1 ? "" : "s"}'],
  ["report: removed projects", / is planned on a project that no longer exists\./g, " is planned on projects that were removed."],
  ["report: releases without a date", /\$\{f\.funding\.released_undated\} released project\(s\) have no release date and are not in the monthly figures\./g, '${f.funding.released_undated === 1 ? "1 project with a release has" : f.funding.released_undated + " projects with a release have"} no release date and are not in the monthly figures.'],
  ["report: plan and recommended", '"it matches DF Recommended."', '"it adds up to the recommended budget."'],
  ["report: plan beside recommended", "`DF Recommended is PKR ${", "`the recommended budget is PKR ${"],
  ["report: who wrote the note", />— Project Management Office</g, ">Project Management Office<"],
  ["report: a proposal is not a project", /A PDD approved on [^.<]*? is not an approved project\./g, "A proposal that the PMO has approved is not yet an approved project."],
  ["report: where payments stand", "What has been paid and how far the work is stands in the portal, project by project.", "What has been paid, and how far the work has come, is shown in the portal, project by project."],
  ["report: no version number", / Calculation \{f\.calc_version\}\./g, ""],
  ["report: earlier years", /Finance's pending payments from FY 2025-26; not part of FY 2026-27 CAPEX/g, "Payments still due on projects of earlier years; not part of FY 2026-27 CAPEX"],
  ["report: both amounts with their currency", "released of ${fmtM(h.df_total)};", "released of PKR ${fmtM(h.df_total)};"],
  ["report: nothing approved", /\{fmtM\(p\.bac\)\}(<\/td>|<\/Fact>)/g, '{p.bac ? fmtM(p.bac) : "—"}$1'],
  ["report: nothing released", /\{fmtM\(p\.released\)\}(<\/td>|<\/Fact>)/g, '{p.released ? fmtM(p.released) : "—"}$1'],
  // The first month offered: last month while it has no report, else the month that is running.
  ["report: first month offered", "return months.includes(last) ? last : cur; });", "return months.includes(last) && !reports.some(r => r.status !== \"discarded\" && r.kind === \"monthly\" && ymOf(r) === last) ? last : cur; });"],

  // ── one figure, one meaning ──
  // Active projects = on schedule + delayed + not started, on the dashboard, on Sites and on Performance.
  ["figures: active projects, dashboard", /\{\.\.\.kv\("active_projects", d\.approved_count,\s*"Currently executing"\)\}/, '{...kv("active_projects", d.approved_count, __dmActive(d.approved_count, d.on_time_count, d.delayed_count))}'],
  ["figures: active projects, sites", 'value={String(k.approved)} sub="Currently executing"', "value={String(k.approved)} sub={__dmActive(k.approved, k.onTime, k.delayed)}"],
  ["figures: active projects, sites, line", "active projects on schedule · ${k.delayed} delayed · ${k.closed} closed`", "active projects on schedule · ${k.delayed} delayed${k.approved > k.onTime + k.delayed ? ` · ${k.approved - k.onTime - k.delayed} not started` : \"\"} · ${k.closed} closed`"],
  ["figures: performance filters", 'fn: r => r.schedule_flag === "on_time" },', 'fn: r => r.workflow_stage === "approved" && r.schedule_flag === "on_time" },'],
  ["figures: performance filters, delayed", '{ id:"delayed", label:"Delayed",      fn: r => r.schedule_flag === "delayed" },', '{ id:"delayed", label:"Delayed",      fn: r => r.workflow_stage === "approved" && r.schedule_flag === "delayed" },\n    { id:"waiting", label:"Not started",  fn: r => r.workflow_stage === "approved" && !["on_time", "delayed"].includes(r.schedule_flag) },'],
  ["figures: performance filters, over", '{ id:"over",    label:"Over Budget",  fn: r => r.budget_flag === "over" },', '{ id:"over",    label:"Over Budget",  fn: r => r.workflow_stage === "approved" && r.budget_flag === "over" },'],
  ["figures: performance line", 'const delayedN = rows.filter(r => r.schedule_flag === "delayed").length;\n  const overN = rows.filter(r => r.budget_flag === "over").length;', 'const delayedN = rows.filter(r => r.workflow_stage === "approved" && r.schedule_flag === "delayed").length;\n  const overN = rows.filter(r => r.workflow_stage === "approved" && r.budget_flag === "over").length;'],
  // 14 approved and 2 closed: "16 approved" beside a card that says 14 would be two figures under one name.
  ["figures: sites, first line", '${k.approved + k.closed} approved`;', '${k.approved + k.closed} approved${k.closed ? " or closed" : ""}`;'],
  // The picture of cost against schedule shows the projects that CPI and SPI count, not the finished ones.
  ["figures: cost and schedule picture", "p => +p.cpi > 0 && +p.spi > 0\n", 'p => p.workflow_stage === "approved" && +p.cpi > 0 && +p.spi > 0\n'],
  ["figures: approved projects", 'overviewKpis.approvedCount+" of "+d.total_projects+" projects"', 'overviewKpis.approvedCount+" of "+d.total_projects+" projects"+(d.closed_count ? ", "+d.closed_count+" closed" : "")'],
  // A month's project count is the list that opens under it: CAPEX, without the investment projects.
  ["figures: projects of a month", "m[k].projects.add(r.project_id || r.project_name);", 'if (r.bucket !== "investment") m[k].projects.add(r.project_id || r.project_name);'],

  // ── plain sentences ──
  ["words: where the pipeline waits", /(The pipeline is held at [^\n]*?) — /, "$1: "],
  ["words: approved so far", 'with a reviewer, and {d.approved_count || 0} {(d.approved_count || 0) === 1 ? "has" : "have"} been approved.', 'with a reviewer, and {(d.approved_count || 0) + (d.closed_count || 0)} {(d.approved_count || 0) + (d.closed_count || 0) === 1 ? "has" : "have"} been approved{d.closed_count ? `, ${d.closed_count} of them closed` : ""}.'],
  ["words: priorities", "Share of approved budget by strategic priority — hover a slice for its detail", "Share of approved budget by strategic priority. Hover a slice for its detail"],
  ["words: targets", "Every organisation and segment on one scale — solid is approved budget, the dashed ghost is target", "Every organisation and segment on one scale: solid is the approved budget, the dashed outline is the target"],
  ["words: released", "planned — ${pct.toFixed(1)}% of the recommended portfolio.", "planned: ${pct.toFixed(1)}% of the recommended portfolio."],
  ["words: automatic", "Auto — calculated from CPI & SPI", "Automatic: worked out from CPI and SPI"],
  ["words: release dates", '"planned" : "total CAPEX"} — from recorded budget release dates.', '"planned" : "total CAPEX"}, from recorded budget release dates.'],

  // ── the limits and the verdict of Settings count everywhere (the portal's pages have 0.95 written into them) ──
  ["limits: verdict", "const worst = Math.min(has(cpi) ? cpi : 9, has(spi) ? spi : 9);", `const lc = __dmLim("cpi"), ls = __dmLim("spi"), hand = __dmLim("verdict");
  if (hand === "Good") return { key:"healthy", label:"Healthy", color:DATA.positive, note:"Set by hand in Settings." };
  if (hand === "At Risk") return { key:"risk", label:"At Risk", color:DATA.danger, note:"Set by hand in Settings." };
  if (hand === "Critical") return { key:"critical", label:"Critical", color:DATA.danger, note:"Set by hand in Settings." };
  const by = (v, l) => (l === 0.95 ? v : v - l + 0.95), worst = Math.min(has(cpi) ? by(cpi, lc) : 9, has(spi) ? by(spi, ls) : 9);`],
  ["limits: status", "export const perfStatus = (v) => {", 'export const perfStatus = (v, limit = 0.95) => {'],
  ["limits: status, steps", 'if (v >= 0.95) return { label:"Healthy", color:DATA.positive };\n  if (v >= 0.90)', 'if (v >= limit) return { label:"Healthy", color:DATA.positive };\n  if (v >= limit - 0.05)'],
  ["limits: status of CPI", "perfStatus(d.portfolio_cpi)", 'perfStatus(d.portfolio_cpi, __dmLim("cpi"))'],
  ["limits: status of SPI", "perfStatus(d.portfolio_spi)", 'perfStatus(d.portfolio_spi, __dmLim("spi"))'],
  ["limits: hover text", "${status.label} · threshold 0.95`", "${status.label} · limit ${__dmLim(label.toLowerCase())}`"],
  ["limits: reasons", "if (v > 0 && v < 0.95) reasons.push({ k:lbl, text:`${lbl} ${fmtR(v)} below 0.95`", "const lim = __dmLim(lbl.toLowerCase()); if (v > 0 && v < lim) reasons.push({ k:lbl, text:`${lbl === 'CPI' ? 'Over cost' : 'Behind plan'} · ${lbl} ${fmtR(v)}`"],
  ["limits: gauge", "GAUGE_MAX = 1.2, GAUGE_LINE = 0.95;", "GAUGE_MAX = 1.2;"],
  ["limits: gauge, line", "function HeroGauge({ HT, label, value, color, replay, size = 92 }) {\n", 'function HeroGauge({ HT, label, value, color, replay, size = 92 }) {\n  const GAUGE_LINE = Math.max(GAUGE_MIN, __dmLim(String(label).toLowerCase())), GAUGE_LOW = Math.max(GAUGE_MIN, GAUGE_LINE - 0.05);\n'],
  ["limits: gauge, zones", "[[GAUGE_MIN, 0.9, DATA.danger], [0.9, GAUGE_LINE,", "[[GAUGE_MIN, GAUGE_LOW, DATA.danger], [GAUGE_LOW, GAUGE_LINE,"],
  ["limits: gauge, words", "threshold 0.95` : `${label}: no data yet`", "limit ${GAUGE_LINE}` : `${label}: no data yet`"],
  ["limits: picture", "const TH = 0.95;", 'const TC = __dmLim("cpi"), TS = __dmLim("spi");'],
  ["limits: picture, both", "r.cpi >= TH && r.spi >= TH", "r.cpi >= TC && r.spi >= TS"],
  ["limits: picture, none", "r.cpi < TH && r.spi < TH", "r.cpi < TC && r.spi < TS"],
  ["limits: picture, range", "Math.min(TH - 0.05, ...vals), hi = Math.max(TH + 0.05,", "Math.min(TC - 0.05, TS - 0.05, ...vals), hi = Math.max(TC + 0.05, TS + 0.05,"],
  ["limits: picture, worst", "Math.max(0, TH - r.cpi) + Math.max(0, TH - r.spi)", "Math.max(0, TC - r.cpi) + Math.max(0, TS - r.spi)"],
  ["limits: picture, lines", "getPixelForValue(TH), yT = scales.y.getPixelForValue(TH)", "getPixelForValue(TS), yT = scales.y.getPixelForValue(TC)"],
  ["limits: picture, count", "const c = +p.cpi >= 0.95, sc = +p.spi >= 0.95;", 'const c = +p.cpi >= __dmLim("cpi"), sc = +p.spi >= __dmLim("spi");'],
  ["limits: picture, legend", 'label:"Threshold 0.95"', 'label: __dmLim("cpi") === __dmLim("spi") ? `Limit ${__dmLim("cpi")}` : "Limits of Settings"'],
  ["limits: picture, the same projects", "<CpiSpiScatterChart T={T} rows={dashProjects}", "<CpiSpiScatterChart T={T} rows={plottable}"],
  ["limits: sites, on schedule", 'sub="SPI ≥ 0.95"', 'sub={`SPI ${__dmLim("spi")} or more`}'],
  ["limits: sites, delayed", 'sub="SPI < 0.95"', 'sub={`SPI below ${__dmLim("spi")} or finish passed`}'],
  ["limits: sites, over", 'sub="CPI < 0.95"', 'sub={`CPI below ${__dmLim("cpi")}`}'],
  ["limits: performance", "const okCost = portCPI != null && portCPI >= 0.95, okSched = portSPI != null && portSPI >= 0.95;", 'const okCost = portCPI != null && portCPI >= __dmLim("cpi"), okSched = portSPI != null && portSPI >= __dmLim("spi");'],
  ["limits: said after saving", "Configuration saved. Changes take effect on the next page load.", "Configuration saved. The dashboard, Sites and Performance use it from now on."],
  ["limits: dashboard, on schedule", /(d\.on_time_count,\s*)"SPI ≥ 0\.95"/, '$1`SPI ${__dmLim("spi")} or more`'],
  ["limits: dashboard, delayed", /(d\.delayed_count,\s*)"SPI < 0\.95"/, '$1`SPI below ${__dmLim("spi")} or finish passed`'],
  ["limits: dashboard, over", /(d\.over_budget_count,\s*)"CPI < 0\.95"/, '$1`CPI below ${__dmLim("cpi")}`'],
  // ── one of a thing ──
  ["words: one proposal", 'suList.length ? `From ${suList.length} proposals` : "From "+(d.total_projects-(d.carry_forward_count||0))+" new proposals"', 'suList.length ? `From ${suList.length} proposal${suList.length === 1 ? "" : "s"}` : `From ${d.total_projects-(d.carry_forward_count||0)} new proposal${d.total_projects-(d.carry_forward_count||0) === 1 ? "" : "s"}`'],
  // "Nothing has been added to the portfolio yet" is not true for a manager who has no project.
  ["words: manager without a project", ': "Nothing has been added to the portfolio yet.")', ': "No project is assigned to you yet. The PMO assigns projects to their managers.")'],
  ["words: manager without a project, cards", 'message={rows.length === 0 ? "Nothing has been added to the portfolio yet."', 'message={rows.length === 0 ? (isPMO ? "Add your first project, or import a filled-in template." : "No project is assigned to you yet. The PMO assigns projects to their managers.")'],
  // "Switch the role to look at it as they do" works for the two people the demo can be looked at as: they stand first and say so.
  ["report: whom the visitor can be", ".then(r => setPeople((r || []).filter(u => u.id !== session.user_id)))", ".then(r => setPeople((r || []).filter(u => u.id !== session.user_id).sort((a, b) => !!DEMO_IS[b.username] - !!DEMO_IS[a.username])))"],
  ["report: whom the visitor can be, names", "function RecipientsModal({", 'const DEMO_IS = { swhitcombe: "Senior management", nfairweather: "Project manager", "project.manager": "Project manager" };\nfunction RecipientsModal({'],
  ["report: whom the visitor can be, mark", "fontWeight:600 }}>{p.full_name || p.username}</span>\n                <span", 'fontWeight:600 }}>{p.full_name || p.username}{DEMO_IS[p.username] && <span style={{ marginLeft:8, fontSize:11, fontWeight:600, color:T.textOf(BRAND.gold) }}>{`you, when viewing as ${DEMO_IS[p.username]}`}</span>}</span>\n                <span'],
  ["report: one reader in the log", 'to ${now.length} people` :', 'to ${now.length} ${now.length === 1 ? "person" : "people"}` :'],
  // 3 proposals wait in PMO Review and 2 projects stand at "Proposal submitted": the newest are not recorded in Projects yet.
  ["figures: proposals just arrived", 'sub:"new since intake began"', 'sub: counts.unseen ? "just arrived: not recorded as submitted in Projects yet" : "every new one has been opened"'],
  ["figures: proposals submitted", 'value:d.pdds_submitted || 0,          note:"With the PMO"', 'value:d.pdds_submitted || 0,          note:"Recorded by the PMO"'],
  // 1.27M here and 925K on the dashboard: SAP counts the investment projects and what was released in earlier years too.
  ["figures: released in SAP", '"FY 2026-27 projects, all years"', '"in SAP, all years, investment projects included"'],
  ["report: released, in words", /is money disbursed to a project, not money spent\./g, "is budget paid out to a project; it says nothing yet about what was spent."],
  // A reader on the phone has one button beside Back: it fits on the first line.
  ["report: one line of buttons for a reader", '{isMobile && <div style={{ flexBasis:"100%", height:0 }} />}', '{isMobile && isPMO && <div style={{ flexBasis:"100%", height:0 }} />}'],
  ["report: one line of buttons for a reader, title", 'flex: isMobile ? "1 1 calc(100% - 110px)" : 1 }}>\n          <div style={{ ...TYPE.h3', 'flex: isMobile && isPMO ? "1 1 calc(100% - 110px)" : "1 1 0" }}>\n          <div style={{ ...TYPE.h3, ...(isMobile && !isPMO ? { fontSize:15, lineHeight:1.25 } : null)'],
  ["report: the whole title for a reader on the phone", 'color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{rep.title}</div>', 'color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace: isMobile && !isPMO ? "normal" : "nowrap" }}>{rep.title}</div>'],
  ["words: one day", "? `${daysBetween(t.done_at, mail.released_on)} days after it was made`", '? `${daysBetween(t.done_at, mail.released_on)} day${daysBetween(t.done_at, mail.released_on) === 1 ? "" : "s"} after it was made`'],
  ["words: hover texts", /(title=\{`\$\{[a-z.]+\}) — /g, "$1: "],
  ["words: headings of the sheets", / — how to fill this in"/g, ': how to fill this in"'],
  ["words: approved of one project", /(\$\{(d|data)\.approvedCount \|\| 0\} approved of \$\{\2\.count \|\| 0\} project)s`/g, '$1${$2.count === 1 ? "" : "s"}`'],
  ["words: a role in one line", "Project Manager — can view assigned projects and post comments", "Project Manager: sees assigned projects and posts comments"],
  ["words: telephone example", /\+92 ?300 ?1234567/g, "+00 000 000 0123"],
  ["words: telephone hover text", "Click to edit — international format, e.g.", "Click to edit, in international format, e.g."],
  ["limits: said in the headline of Settings", " · changes take effect on the next page load", " · changes count as soon as they are saved"],
  ["words: one project, dashboard cards", /(overviewKpis\.\w+\+" of "\+d\.total_projects\+" project)s"/g, '$1" + (d.total_projects === 1 ? "" : "s")'],
  ["words: one project, headline", /(of \$\{d\.total_projects \?\? 0\} project)s`/g, '$1${d.total_projects === 1 ? "" : "s"}`'],
  ["words: one project, under the total", "{d.total_projects} projects · {fyLabel}", '{d.total_projects} project{d.total_projects === 1 ? "" : "s"} · {fyLabel}'],
  ["words: one project, subtitles", /`\$\{d\.total_projects\} projects/g, '`${d.total_projects} project${d.total_projects === 1 ? "" : "s"}'],
  ["words: one project, cash flows", /\$\{(totals\.projects|port\.projects \?\? totals\.projects|totals\.invProjects)\} projects ·/g, '${$1} project${($1) === 1 ? "" : "s"} ·'],
  ["words: one project, filtered cash flows", "across {totals.projects} projects", 'across {totals.projects} project{totals.projects === 1 ? "" : "s"}'],
  ["words: one project, lists", "{rows.length} projects\n", '{rows.length} project{rows.length === 1 ? "" : "s"}\n'],
  ["words: one project, recommended", "`${dashProjects.filter(p => (+p.df_recommended_amount || 0) > 0).length} DF Rec Projects`", '((n) => `${n} recommended project${n === 1 ? "" : "s"}`)(dashProjects.filter(p => (+p.df_recommended_amount || 0) > 0).length)'],
];
