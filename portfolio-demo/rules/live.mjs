// Portfolio demo build rules: the visitor's own project list, and repairs of the portal's own source that the live demo of November had. [name, pattern, replacement], see brand.mjs.
export const LIVE_RULES = [
  // ── the visitor's own list (src/demoImport.js, src/live/) ──
  ["App: demo import module", 'import { OriginalBudget } from "./OriginalBudget.jsx";', 'import { OriginalBudget } from "./OriginalBudget.jsx";\nimport { DemoImport, RestoreSnapshot, isBudgeted, takeImportWish } from "../portfolio-demo/src/demoImport.js";'],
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
  // ── the finished page never spells a real site code by chance ──
  // The minifier names variables G and I: "x - 7" can end up as those two characters and a 7, which the privacy scan rightly stops. Same sums, written so that it cannot.
  ["minus seven, minus fourteen", /([\w\])]) - (7|14)\b(?![.\w])/g, "$1 + -$2"],
];
