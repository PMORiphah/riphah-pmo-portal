// The page's very first script, in the <head>, before anything is painted: which look the visitor has chosen on this
// device, and whether the start screen opens or (a reload, another role, a link with ?role=) the portal straight away.
//   ?role=pmo | manager | management   opens the portal in that role        ?start   shows the start screen again
//   ?look=monsoon | aqua | prestige | imperial | light | dark              opens in that look
// __BOOT__ (build.mjs): { look: [theme, mode, page colour, short name] }.
/* global __BOOT__ */
import { ROLE_KEY, ENTERED_KEY, roleOf } from "./who.js";

const d = document.documentElement, q = new URLSearchParams(location.search), ids = Object.keys(__BOOT__);
const get = (s, k) => { try { return window[s].getItem(k); } catch { return null; } };
const set = (s, k, v) => { try { v == null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch { /* a private window */ } };
const L = "localStorage", S = "sessionStorage";

const asked = String(q.get("look") || "").toLowerCase(), wish = ids.find((id) => id === asked || __BOOT__[id][3] === asked);
if (wish) { const [theme, mode] = __BOOT__[wish]; set(L, "pmo-theme", theme); if (!theme) set(L, "pmo-mode", mode === "light" ? "light" : null); }
const theme = get(L, "pmo-theme"), look = ids.find((id) => theme && __BOOT__[id][0] === theme) || (get(L, "pmo-mode") === "light" ? "original-light" : "original-dark");
d.dataset.look = look;
document.querySelector('meta[name="theme-color"]')?.setAttribute("content", __BOOT__[look][2]);

const role = roleOf(q.get("role"));
if (role) { set(L, ROLE_KEY, role); set(S, ENTERED_KEY, "explore"); }
if (q.has("start")) set(S, ENTERED_KEY, null);
d.dataset.front = get(S, ENTERED_KEY) ? "open" : "start";
