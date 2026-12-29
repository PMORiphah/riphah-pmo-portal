// Portfolio demo build rules: the visitor's own project list, and repairs of the portal's own source that the live demo of November had. [name, pattern, replacement], see brand.mjs.
export const LIVE_RULES = [
  // ── the visitor's own list (src/demoImport.js, src/live/) ──
  ["App: demo import module", 'import { OriginalBudget } from "./OriginalBudget.jsx";', 'import { OriginalBudget } from "./OriginalBudget.jsx";\nimport { DemoImport, RestoreSnapshot, isBudgeted, takeImportWish, costOf, costName, earnedOf, budgetFlag, executingTitle, budgetLine, SampleMark } from "../portfolio-demo/src/demoImport.js";'],
  ["App: import window", "function ImportExcelModal({ T, session, lookups, onImported, onClose }) {", `function ImportExcelModal(props) { return <DemoImport {...props} kit={{ supa, loadXLSX, EXCEL_COLS, EXCEL_COL_LOOKUP, calcDurationMonths }} />; }
function PortalImportModal({ T, session, lookups, onImported, onClose }) {`],
  ["App: import opens on request", "  const [showImport,   setShowImport]   = useState(false);", `  const [showImport,   setShowImport]   = useState(() => isPMO && takeImportWish());
  useEffect(() => { const on = () => { if (isPMO && takeImportWish()) setShowImport(true); }; window.addEventListener("demo-import", on); return () => window.removeEventListener("demo-import", on); }, [isPMO]);`],
  ["App: restore a snapshot", "  return <RestoreSnapshotButtonInner T={T} session={session} entry={entry} />;", "  return <RestoreSnapshot T={T} session={session} entry={entry} supa={supa} canEdit />;"],
  ["App: actual cost in the import columns", '  "Payments Made (M)":        "payments_made",', '  "Payments Made (M)":        "payments_made",\n  "Actual Cost (M)":          "actual_cost",'],
  ["budgeted, whatever the type is called", /\bp\.project_type (=|!)== "Budgeted"/g, (all, sign) => (sign === "=" ? "isBudgeted(p)" : "!isBudgeted(p)")],
  ["living budget: budgeted", "// The living views' figures, worked out", 'import { isBudgeted } from "../../portfolio-demo/src/live/budgeted.js";\n// The living views\' figures, worked out'],
  ["form: strategic priorities of the demo", 'export const STRATEGIC_PRIORITIES = ["Managerial Services Excellence", "Teaching, Learning & Excellence", "Healthcare", "Financial Sustainability", "Investments"];',
    'export const STRATEGIC_PRIORITIES = ["Teaching & Learning Excellence", "Healthcare Quality", "Operational Excellence", "Financial Sustainability"];'],
  ["App: menu figures after an import", "  const [reviewTick, setReviewTick] = useState(0);", `  const [reviewTick, setReviewTick] = useState(0);
  useEffect(() => { const on = () => { setUnreadTick((n) => n + 1); setReviewTick((n) => n + 1); setAiTick((n) => n + 1); }; window.addEventListener("demo-projects", on); return () => window.removeEventListener("demo-projects", on); }, []);`],
  // ── Performance: sorting by EV, PV and AC (the portal asks for fields that the rows do not have); lists with a cost but no release, or without cost or dates ──
  ["Performance: sort EV", "r => +r.ev  || 0", "r => +r.earned_value || 0"], ["Performance: sort PV", "r => +r.pv  || 0", "r => +r.planned_value || 0"], ["Performance: sort AC", "r => +r.ac  || 0", "r => costOf(r)"],
  ["Performance: actual cost", '"pct_complete,bac,amount_released,earned_value,planned_value,time_elapsed_fraction," +', '"pct_complete,bac,actual_cost,amount_released,earned_value,planned_value,time_elapsed_fraction," +'],
  ["Performance: executing", 'r.workflow_stage === "approved" && r.pct_complete > 0 && r.amount_released > 0)', 'r.workflow_stage === "approved" && r.pct_complete > 0)'],
  ["Performance: portfolio figures", /const totalAC = executing\.reduce[\s\S]*?const portSV  = [^\n]*\n/, `const totalAC = executing.reduce((s, r) => s + costOf(r), 0), acName = costName(executing);
  const totalPV = executing.reduce((s, r) => s + (parseFloat(r.planned_value) || 0), 0);
  const evCost = earnedOf(executing, costOf), evPlan = earnedOf(executing, (r) => +r.planned_value);
  const portCPI = totalAC > 0 ? evCost / totalAC : null, portSPI = totalPV > 0 ? evPlan / totalPV : null;
  const portCV  = totalAC > 0 ? evCost - totalAC : null, portSV = totalPV > 0 ? evPlan - totalPV : null;
`],
  ["Performance: cost in the curve", "ac:parseFloat(r.amount_released) || 0 }))", "ac:costOf(r) }))"],
  ["Performance: cost label", /label:"Released \(AC\)"/g, "label:acName"], ["Performance: cost legend", "label:`Released (AC) ${fmtM(totalAC)}`", "label:`${acName} ${fmtM(totalAC)}`"],
  ["Performance: cost in the line", "${fmtM(totalAC)} released (AC)", "${fmtM(totalAC)} ${acName.replace(/^./, (c) => c.toLowerCase())}"],
  ["Performance: headline", /const heroTitle = executing\.length === 0\n[\s\S]*?;\n/, "const heroTitle = executingTitle(executing, portCPI, portSPI);\n"],
  ["Performance: cost in the table", "<td style={tdn}>{fmtM(r.amount_released)}</td>", "<td style={tdn}>{fmtM(costOf(r))}</td>"],
  ["Performance: budget words", '    over:        { label:"Over Budget", c:T.textOf(ROSE) },\n', '    over:        { label:"Over Budget", c:T.textOf(ROSE) },\n    no_cost:     { label:"No cost yet", c:T.dim },\n    no_budget:   { label:"No budget", c:T.dim },\n'],
  ["Performance: budget flag", /<(FlagBadge|Chip) flag=\{r\.budget_flag\} \/>/g, "<$1 flag={budgetFlag(r)} />"],
  // ── pages that a list does not fill ──
  ["App: sample mark in the top bar", "function TopBar({ T, title, subtitle,", "function TopBar({ T, title, subtitle, page,"],
  ["App: sample mark beside the title", 'overflow:"hidden", textOverflow:"ellipsis" }}>{title}</h1>', 'overflow:"hidden", textOverflow:"ellipsis" }}>{title}<SampleMark T={T} page={page} /></h1>'],
  ["App: the top bar knows its page", "T={T} title={pageInfo.title} subtitle={pageInfo.subtitle}", "T={T} title={pageInfo.title} subtitle={pageInfo.subtitle} page={page}"],
  ["PMO Review: no proposals at all", ') : view === "waiting" ? (', `) : !q && !campus && !rows?.length ? (
                  <EmptyState T={T} icon={Inbox} tone={T.info} title="No proposals yet" message="New proposals for your projects arrive here by themselves, with their figures checked and their files beside them." />
                ) : view === "waiting" ? (`],
  // ── amounts that a list does not have ──
  ["dashboard: line under the budget picture", /const insight = `\$\{pc\(df, su\)\}[^\n]*\n/, "const insight = budgetLine(pc, su, df, ap, rl, pd);\n"],
  ["Cash flow: demo helpers", 'import {\n  Wallet, TrendingUp, Layers, Building2, CalendarRange,', 'import { cashLine, releaseLine, isEven } from "../portfolio-demo/src/demoImport.js";\nimport {\n  Wallet, TrendingUp, Layers, Building2, CalendarRange,'],
  ["Cash flow: line over the profile", 'insight={totals.peak\n            ? `', 'insight={cashLine(totals.peak\n            ? `'],
  ["Cash flow: end of that line", ': "Planned spend by month, with the running cumulative across the fiscal year"}', ': "Planned spend by month, with the running cumulative across the fiscal year", totals.peak, isEven(rows), fmtM, unphased)}'],
  ["Cash flow: release dates", 'footer={`Release dates are recorded against ${rel.length} project${rel.length===1?"":"s"}, so the actual line reflects only those.`}', "footer={releaseLine(rel)}"],
  // ── Monthly Report: a visitor's list came in this month, there is nothing to report before it ──
  ["BoardReport: demo helpers", 'import { canEditPmo } from "./headView.js";\nimport { PageHero, GoldButton, KpiGrid, KCard, SectionHead, PhoneCards, NameCell, StageDots', 'import { isOwnList } from "../portfolio-demo/src/demoImport.js";\nimport { canEditPmo } from "./headView.js";\nimport { PageHero, GoldButton, KpiGrid, KCard, SectionHead, PhoneCards, NameCell, StageDots'],
  ["BoardReport: months of an own list", "while (ym >= FIRST_YM) {", "while (ym >= firstYm()) {"], ["BoardReport: months that can be built", "!future && m >= FIRST_YM;", "!future && m >= firstYm();"],
  ["BoardReport: first month", "const monthsUpToNow = () =>", "const firstYm = () => (isOwnList() ? ymNow() : FIRST_YM);\nconst monthsUpToNow = () =>"],
  ["reportCalc: demo helpers", "/* ── The projects as they stood at a moment", 'import { isOwnList } from "../portfolio-demo/src/live/ownData.js";\n/* ── The projects as they stood at a moment'],
  ["reportCalc: a list that was brought in", '} else if (e.action === "created") {\n      state.delete(id);', '} else if (e.action === "created") {\n      if (!isOwnList()) state.delete(id);      // brought in, not begun: nothing "moved to Approved" that day'],
  // ── the robot in the corner never stands on "Next" ──
  ["Projects: page buttons beside the robot", "padding:`${SP.sm}px ${vpP.isCompact ? SP.md : SP.xl}px`,\n          borderTop:`1px solid ${T.border}`, background:T.surface,", "padding:`${SP.sm}px ${vpP.isCompact ? 76 : 92}px ${SP.sm}px ${vpP.isCompact ? SP.md : SP.xl}px`,\n          borderTop:`1px solid ${T.border}`, background:T.surface,"],
  // ── search finds the visitor's projects, not the sample's other years ──
  ["search: other years", 'const allYears = pages.some((pg) => pg.id === "allprojects");', 'const allYears = pages.some((pg) => pg.id === "allprojects") && !isOwnList();'],
  ["search: demo helpers", "// Smart search (Super AI, preview only): the ⌘K", 'import { isOwnList } from "../../portfolio-demo/src/live/ownData.js";\n// Smart search (Super AI, preview only): the ⌘K'],
  // ── links in the e-mail shown in its own frame ──
  ["WelcomeEmail: links in the preview", "    if (d.scrollingElement) d.scrollingElement.scrollTop = y;", "    if (d.scrollingElement) d.scrollingElement.scrollTop = y;\n    window.__guardLinks?.(d);"],
  // ── the finished page never spells a real site code by chance ──
  // The minifier names variables G and I: "x - 7" can end up as those two characters and a 7, which the privacy scan rightly stops. Same sums, written so that it cannot.
  ["minus seven, minus fourteen", /([\w\])]) - (7|14)\b(?![.\w])/g, "$1 + -$2"],
];
