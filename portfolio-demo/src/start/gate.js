// The first line of the portal's program: wait until the visitor has chosen a role and a look on the start screen (or
// until the page's first script says they had chosen before). So the portal's own code reads the right look from the
// very beginning, and choosing one costs no reload. Without that script the demo opens as the PMO admin.
import { ROLE_KEY, roleOf } from "./who.js";
const F = window.__FRONT__;
let role = "pmo"; try { role = roleOf(localStorage.getItem(ROLE_KEY)) || role; } catch { /* a private window */ }
export const choice = await (F?.choice || { role, look: null, mode: "explore", fresh: false });
if (!F) { document.getElementById("front")?.remove(); document.getElementById("f-cover")?.remove(); }
