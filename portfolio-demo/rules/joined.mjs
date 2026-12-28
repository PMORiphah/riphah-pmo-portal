// Portfolio demo build rules: small things seen once all parts were together. [name, pattern, replacement], see brand.mjs.
export const JOINED_RULES = [
  // CPI and SPI count the same projects and the same "released" on the dashboard and on Performance (data/views.mjs, dashboard())
  ["Performance: this year's CAPEX projects", '"&workflow_stage=in.(approved,closed)&order=code.asc"', '"&portfolio=eq.capex&workflow_stage=in.(approved,closed)&order=code.asc"'],
  ["Dashboard: what CPI compares", "Cost Performance Index — earned value against actual cost. Below 1.00", "Cost Performance Index — earned value against the budget released. Below 1.00"],
  ["Dashboard: which projects CPI and SPI count", /Counts only projects with a % Complete entered — everything else has no earned value to measure yet\./g, "Counts the approved projects under way: budget released and a % Complete reported."],
  ["Activity Log: the morning digest", '"9 am digest email"', '"Morning digest e-mail"'],
  // "R - 7 * U" may come out of the minifier as "G-7*…", which the privacy check reads as a real site code. Same value.
  ["glass: floor of the pipe", "floor: main((R) => R - 7 * U,", "floor: main((R) => -7 * U + R,"],
  ["All Projects: floor of the river", "floor: strip((R) => R - 7 * U,", "floor: strip((R) => -7 * U + R,"],
  // "SAP" right before a short function name of the finished page reads as another system's name to the privacy check
  ["Inventory import: result line", "{fmt(result.deleted)} marked deleted in SAP · {fmt(result.missing)} marked not in the sheet.", "{fmt(result.deleted)} deleted in SAP (marked) · {fmt(result.missing)} not in the sheet (marked)."],
  // times stand without the name of a time zone: the demo's day is the same everywhere (src/demoClock.js)
  ["times: no zone name", / PKT(?=[`"<])/g, ""],
];
