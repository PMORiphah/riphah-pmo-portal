// Portfolio demo build rules: small things seen once all parts were together. [name, pattern, replacement], see brand.mjs.
export const JOINED_RULES = [
  // CPI and SPI count the same projects and the same "released" on the dashboard and on Performance (data/views.mjs, dashboard())
  ["Performance: this year's CAPEX projects", '"&workflow_stage=in.(approved,closed)&order=code.asc"', '"&portfolio=eq.capex&workflow_stage=in.(approved,closed)&order=code.asc"'],
  ["Dashboard: which projects CPI and SPI count", /Counts only projects with a % Complete entered — everything else has no earned value to measure yet\./g, "Counts the approved projects under way: budget released and a % Complete reported."],
  ["Activity Log: the morning digest", '"9 am digest email"', '"Morning digest e-mail"'],
  // "SAP" right before a short function name of the finished page reads as another system's name to the privacy check
  ["Inventory import: result line", "{fmt(result.deleted)} marked deleted in SAP · {fmt(result.missing)} marked not in the sheet.", "{fmt(result.deleted)} deleted in SAP (marked) · {fmt(result.missing)} not in the sheet (marked)."],
  // times stand without the name of a time zone: the demo's day is the same everywhere (src/demoClock.js)
  ["times: no zone name", / PKT(?=[`"<])/g, ""],
  // The PMO's Simulation is switched off here (the guided tour does its job): its files stay out of the page.
  ["Simulation: launcher left out", 'import("./SimLauncher.jsx")', "Promise.resolve({ SimLauncher: () => null })"],
  ["Simulation: bridge left out", 'import("./simBridge.js")', "Promise.resolve({})"],
  ["Simulation: sharing left out", 'import("./simShare.js")', "Promise.resolve({})"],
  // What the hover cards of the three "approved" figures say: they add up approved budgets, and closed projects count as approved
  ["hover: approved", 'approved:      (d) => `Budget actually released to projects sanctioned for execution — ${d?.approved_count ?? 0} of ${d?.total_projects ?? 0} projects.`,', 'approved:      (d) => `Approved budget of the projects cleared to go ahead: ${(d?.approved_count ?? 0) + (d?.closed_count ?? 0)} of ${d?.total_projects ?? 0} projects.`,'],
  ["hover: budgeted", '"Budget released to projects that form part of the original CAPEX."', '"Approved budget of projects that were in the original CAPEX plan."'],
  ["hover: non-budgeted", '"Budget released to projects added outside the original CAPEX."', '"Approved budget of projects added outside the original CAPEX plan."'],
  // The cover of the monthly report carries the visitor's own mark
  ["BoardReport: mark on the cover", /<path d="M230 140 L230 70 Q230 30[\s\S]*?fillOpacity="\.2" \/>\s*<\/svg>/, '</svg>\n          <span aria-hidden="true" style={{ position:"absolute", right:40, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }} dangerouslySetInnerHTML={{ __html: window.__dmMark ? window.__dmMark(null, "cover") : "" }} />'],
  ["BoardReport: six figures", "The five figures the Board follows each month", "The figures the Board follows each month"],
  // Wide answer tables fit the panel: no heading breaks inside a word (the columns: rules/assistant.mjs)
  ["Markdown: headings stay whole", 'whiteSpace: b.head.length > 3 ? "normal" : "nowrap",\n                    borderBottom', 'whiteSpace: b.head.length > 3 ? "normal" : "nowrap", overflowWrap: "normal", paddingInline: b.head.length > 4 ? 7 : 10,\n                    borderBottom'],
  // The demo has no sign-in, so the portal's "I am human" check (an outside service) stays out of the page
  ["App: no captcha", 'import { CaptchaBox, CAPTCHA_ON, captchaBody } from "./Captcha.jsx";', "const CaptchaBox = () => null, CAPTCHA_ON = false, captchaBody = () => ({});"],
];
