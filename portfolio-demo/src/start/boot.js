// The page's very first script, in the <head>, before anything is painted: which look the visitor has chosen on this
// device, and whether the start screen opens or (a reload, another role, a link with ?role=) the portal straight away.
//   ?role=pmo | manager | management   opens the portal in that role        ?start   shows the start screen again
//   ?look=monsoon | aqua | prestige | imperial | light | dark              opens in that look
// __BOOT__ (build.mjs): { look: [theme, mode, page colour, short name] }.
/* global __BOOT__ */
import { ROLE_KEY, ENTERED_KEY, roleOf } from "./who.js";

// Some browsers keep no site data (a setting, or a company's rule): there even reading localStorage throws, in the portal's own code
// too. Then the page keeps what it needs in its memory, and in the tab's own name, which survives a reload.
{
  const old = (() => { try { return JSON.parse(window.name.startsWith("cpp:") ? window.name.slice(4) : "{}"); } catch { return {}; } })(), all = {};
  for (const name of ["localStorage", "sessionStorage"]) {
    try { void window[name].length; } catch {
      const m = new Map(Object.entries(old[name] || {})); all[name] = m;
      const keep = () => { try { window.name = "cpp:" + JSON.stringify(Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Object.fromEntries(v)]))); } catch { /* this page only */ } };
      const box = { getItem: (k) => m.get(String(k)) ?? null, setItem: (k, v) => { m.set(String(k), String(v)); keep(); }, removeItem: (k) => { m.delete(String(k)); keep(); },
        clear: () => { m.clear(); keep(); }, key: (n) => [...m.keys()][n] ?? null, get length() { return m.size; } };
      try { Object.defineProperty(window, name, { value: box, configurable: true }); } catch { /* then as before */ }
    }
  }
}

const d = document.documentElement, q = new URLSearchParams(location.search), ids = Object.keys(__BOOT__);
const get = (s, k) => { try { return window[s].getItem(k); } catch { return null; } };
const set = (s, k, v) => { try { v == null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch { /* a private window */ } };
const L = "localStorage", S = "sessionStorage";

const asked = String(q.get("look") || "").toLowerCase(), wish = ids.find((id) => id === asked || __BOOT__[id][3] === asked);
if (wish) { const [theme, mode] = __BOOT__[wish]; set(L, "pmo-theme", theme); if (!theme) set(L, "pmo-mode", mode === "light" ? "light" : null); }
const theme = get(L, "pmo-theme"), look = ids.find((id) => theme && __BOOT__[id][0] === theme) || (get(L, "pmo-mode") === "light" ? "original-light" : "original-dark");
d.dataset.look = look;
document.querySelector('meta[name="theme-color"]')?.setAttribute("content", __BOOT__[look][2]);

// What covered the page when it went (the tour's curtain between two people, the portal's own change of look) covers it
// again before anything is painted; the program takes over from there (early.js keeps it, tour/curtain.js, themeApply.js).
for (const k of ["cpp-demo-curtain", "cpp-demo-apply"]) {
  try {
    const c = JSON.parse(get(S, k) || "null");
    if (!c || Date.now() - c.at > 15000) continue;
    const t = document.createElement("template"); t.innerHTML = c.html;
    const el = t.content.firstElementChild; el.dataset.kept = ""; el.style.setProperty("--d", `${c.at - Date.now()}ms`);
    d.appendChild(el);
  } catch { /* nothing kept, or not readable */ }
}
set(S, "cpp-demo-apply", null);

const role = ["review", "guide", "approval", "skills", "story"].includes(q.get("deck")) ? "pmo" : roleOf(q.get("role"));   // ?deck= opens a sample presentation
if (role) { set(L, ROLE_KEY, role); set(S, ROLE_KEY, role); set(S, ENTERED_KEY, "explore"); }
if (q.has("start")) set(S, ENTERED_KEY, null);
d.dataset.front = get(S, ENTERED_KEY) ? "open" : "start";
