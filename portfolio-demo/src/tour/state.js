// Portfolio demo: where the tour is, and what it has to put back. Kept in this tab, because a step that runs as another person,
// or in another look, reloads the page. { active, mode, id, idx, playing, voice, done, returnRole, returnLook, returnKeys, returnView }
const KEY = "cpp-demo-tour", AFTER = "cpp-demo-after";
const safe = (f, d = null) => { try { return f(); } catch { return d; } };

export const readTour = () => safe(() => JSON.parse(sessionStorage.getItem(KEY) || "null"));
export const writeTour = (s) => safe(() => (s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY)));

// ── The look on this device ──
const LOOK = ["pmo-theme", "pmo-mode", "pmo-theme-cache"];
export const lookNow = () => Object.fromEntries(LOOK.map((k) => [k, safe(() => localStorage.getItem(k))]));
export const sameLook = (a, b) => ["pmo-theme", "pmo-mode"].every((k) => (a?.[k] || null) === (b?.[k] || null));
const put = (store, k, v) => safe(() => (v == null ? window[store].removeItem(k) : window[store].setItem(k, v)));
export const putLook = (l) => { if (l) LOOK.forEach((k) => put("localStorage", k, l[k])); };

// ── What the portal remembers about how a page was left ──
const LEFT = [["localStorage", "pmo-workspace-view"], ["localStorage", "pmo-users-view"], ["localStorage", "pmo_recent_projects"], ["sessionStorage", "pmo-campus-view"]];
export const keysNow = () => LEFT.map(([s, k]) => safe(() => window[s].getItem(k)));
export const putKeys = (v) => { if (Array.isArray(v)) LEFT.forEach(([s, k], n) => put(s, k, v[n])); };

// ── What opens once the page has come back as it was ("Make it yours", the page the visitor came from) ──
export const setAfter = (what) => put("sessionStorage", AFTER, what && JSON.stringify(what));
export const takeAfter = () => { const v = safe(() => JSON.parse(sessionStorage.getItem(AFTER) || "null")); put("sessionStorage", AFTER, null); return v; };
