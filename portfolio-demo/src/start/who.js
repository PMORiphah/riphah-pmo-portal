// Who the visitor is, and whether this tab has passed the start screen. The same few keys for the page's first scripts
// (boot.js, early.js) and for the demo itself (main.jsx).
export const ROLE_KEY = "cpp-demo-role";         // localStorage: the role chosen last
export const ENTERED_KEY = "cpp-demo-entered";   // sessionStorage: this tab is past the start screen
const ALIAS = { pmo: "pmo", admin: "pmo", pm: "project_manager", project_manager: "project_manager", manager: "project_manager", guest: "guest", management: "guest", senior: "guest" };
export const roleOf = (x) => ALIAS[String(x || "").toLowerCase()] || null;
