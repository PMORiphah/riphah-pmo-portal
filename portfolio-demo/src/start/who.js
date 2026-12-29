// Who the visitor is, and whether this tab has passed the start screen. The same few keys for the page's first scripts
// (boot.js, early.js) and for the demo itself (main.jsx).
export const ROLE_KEY = "cpp-demo-role";         // sessionStorage: this tab's role; localStorage: the role chosen last
export const ENTERED_KEY = "cpp-demo-entered";   // sessionStorage: this tab is past the start screen
const ALIAS = { pmo: "pmo", admin: "pmo", pm: "project_manager", project_manager: "project_manager", manager: "project_manager", guest: "guest", management: "guest", senior: "guest" };
/** This tab's role; a new tab begins with the one chosen last in this browser. So two tabs can show two people side by side. */
export const readRole = () => { for (const s of ["sessionStorage", "localStorage"]) try { const r = roleOf(window[s].getItem(ROLE_KEY)); if (r) return r; } catch { /* site data is blocked */ } return null; };
export const keepRole = (r) => { for (const s of ["sessionStorage", "localStorage"]) try { window[s].setItem(ROLE_KEY, r); } catch { /* the same */ } };
export const roleOf = (x) => ALIAS[String(x || "").toLowerCase()] || null;
