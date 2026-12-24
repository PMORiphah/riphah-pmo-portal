// The portal's looks (23 Dec 2026, PMO): the Original in light and dark, and four living themes (Monsoon, Noon, Onyx,
// Hashiya). Imported first by main.jsx so the chosen theme is in place before theme.js builds its token sets. Never on
// the simulation page. The choice lives on this device ("pmo-theme", and "pmo-mode" for the Original's light or dark);
// changing the theme reloads the page. A theme that no longer exists falls back to the Original.
//
// The themes are large (WebGL art), so each is its own chunk, downloaded only when chosen. theme.js needs the colours
// synchronously, before the app's modules run, so the chosen theme's colours are kept on this device
// ("pmo-theme-cache"); its CSS and living art arrive a moment later while the page is held invisible (at most HOLD_MS).
// When a deploy changed the theme's colours, the cache is renewed and the page reloads once.
import { maintenanceOn } from "./backendCheck.js";
import { V2_META, isTheme, loadTheme } from "./themes/index.js";
import { openApply, resumeApply, applyPending, portalDrawn } from "./themeApply.js";

// To withdraw from production: limit this to the preview base ("/riphah-pmo-portal/preview/").
export const THEMES_ON = true;
const KEY = "pmo-theme";
const CACHE = "pmo-theme-cache";
const RELOADED = "pmo-theme-reloaded";   // sessionStorage: the one reload that renews the cache has happened
const HOLD_MS = 4000;
// The sign-in screen always shows the Original look (PMO, 1 Dec 2026): a chosen theme is applied only while a
// session is stored on this device. App.jsx reloads once after sign-in (themeWaiting) and once after sign-out.
const SESSION_KEY = "pmo_session";   // same key as src/auth.js
let waiting = null;                  // a theme is chosen but not applied because nobody is signed in

export function hasStoredSession() {
  if (typeof window === "undefined") return false;
  if (maintenanceOn()) return false;   // the maintenance notice is shown on the Original sign-in page
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store.getItem(SESSION_KEY);
      if (raw) { const s = JSON.parse(raw); if (s && s.access_token && s.user_id) return true; }
    } catch {}
  }
  return false;
}
// True when a theme is chosen on this device but this page was loaded without it (signed out at load).
export function themeWaiting() { return !!waiting && !activeTheme(); }

export function themeList() { return THEMES_ON ? V2_META : []; }

// The Original's light or dark, kept on this device. The simulation always runs in the dark Original.
const MODE = "pmo-mode";
const inSim = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-pmo-sim");
export function readMode() { try { return !inSim() && localStorage.getItem(MODE) === "light" ? "light" : "dark"; } catch { return "dark"; } }
export function saveMode(mode) { if (inSim()) return; try { mode === "light" ? localStorage.setItem(MODE, "light") : localStorage.removeItem(MODE); } catch { /* private window */ } }

export function activeTheme() {
  return (THEMES_ON && typeof window !== "undefined" && window.__PMO_THEME__ && window.__PMO_THEME__.key) || null;
}

// The part of a theme theme.js reads (plain data, so it can be kept on the device).
const payload = (t) => ({ key: t.key, mode: t.mode, tokens: t.tokens, data: t.data, dataText: t.dataText, font: t.font, type: t.type, r: t.r, brand: t.brand });
function readCache(key) {
  try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); return c && c.key === key ? c : null; } catch { return null; }
}
function writeCache(t) { try { localStorage.setItem(CACHE, JSON.stringify(payload(t))); } catch {} }

const ORIGINAL_META = { key: null, name: "Original", mode: "dark", swatch: { side: "#0D2440", page: "#070E1B", hero: "#14395C", accent: "#E0A94A", line: "#4A9BE0" } };

// Choosing a theme opens the "Applying theme" screen (src/themeApply.js), fetches the theme's code, then
// reloads; the next load picks the screen up where it left off and closes it once the themed portal is drawn.
export function chooseTheme(key, meta) {
  const m = (meta && meta.swatch ? meta : null) || themeList().find((t) => t.key === key) || ORIGINAL_META;
  const ap = openApply({ ...m, key: key || null }, 0);
  const t0 = Date.now();
  const living = isTheme(key);
  ap.step(12, living ? "Waking the living engine" : "Loading the Original", 52);
  const go = () => {
    ap.step(Math.max(ap.shown(), 70), "Opening the portal", 74);
    setTimeout(() => {
      ap.save();
      try { key ? localStorage.setItem(KEY, key) : localStorage.removeItem(KEY); } catch {}
      try { sessionStorage.removeItem(RELOADED); } catch {}
      location.reload();
    }, 320);
  };
  // never a flash: give the title time to assemble (a living theme a little longer)
  const later = () => setTimeout(go, Math.max(0, (living ? 1700 : 1200) - (Date.now() - t0)));
  if (living) {
    // fetch the theme before reloading, so the next load has its colours (and the chunk is in the browser cache)
    loadTheme(key).then((build) => { ap.step(56, "Mixing the colours", 66); writeCache(build()); }).catch(() => {}).finally(later);
  } else { ap.step(40, "Mixing the colours", 62); later(); }
}

// Close a resumed "Applying theme" screen once the portal is on screen.
function finishApply(ap) {
  if (!ap) return;
  ap.step(86, "Setting the light", 96);
  portalDrawn().then(() => setTimeout(() => ap.finish(), 250));
}

// Put a theme's CSS, fonts and living layer on the page.
function dress(t, calm) {
  const html = document.documentElement;
  html.setAttribute("data-theme", t.key);
  html.style.colorScheme = t.mode;
  const faces = (t.fonts || []).map((f) => `@font-face{font-family:'${f.family}';src:url(${f.url}) format('woff2');font-weight:${f.weight};font-style:${f.style};font-display:swap}`).join("\n");
  const st = document.createElement("style"); st.id = "pmo-theme-css"; st.textContent = faces + "\n" + t.css;
  document.head.appendChild(st);
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta && t.swatch) meta.setAttribute("content", t.mode === "light" ? t.swatch.page : t.swatch.side);
  const go = () => { try { t.live && t.live({ calm }); } catch (e) { console.warn("theme live layer failed", e); } };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", go) : setTimeout(go, 0);
}

function boot() {
  const html = document.documentElement;
  if (html.hasAttribute("data-pmo-sim") || /\/simulation(\.html)?$/.test(location.pathname)) return;
  let key = null;
  try {
    const q = new URLSearchParams(location.search).get("theme");
    if (q !== null) { q && q !== "original" ? localStorage.setItem(KEY, q) : localStorage.removeItem(KEY); }
    key = localStorage.getItem(KEY);
  } catch {}
  // a theme that was withdrawn (13 of them on 23 Dec 2026): back to the Original, for good
  if (key && !isTheme(key)) { key = null; try { localStorage.removeItem(KEY); localStorage.removeItem(CACHE); } catch {} }
  if (!key) { if (applyPending(null)) finishApply(resumeApply(null)); return; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!hasStoredSession()) { waiting = key; return; }   // sign-in screen: Original look
  const cached = readCache(key);
  const ap = resumeApply(key);   // coming from the chooser: the "Applying theme" screen covers the page
  // otherwise hold the page invisible until the theme's CSS is on it (never longer than HOLD_MS)
  if (!ap) html.style.opacity = "0";
  let shown = false;
  const show = () => {
    if (shown) return; shown = true;
    if (ap) { finishApply(ap); return; }
    html.style.transition = "opacity .32s ease"; html.style.opacity = "";
  };
  const timer = setTimeout(show, HOLD_MS);
  if (cached) {
    window.__PMO_THEME__ = cached;
    html.setAttribute("data-theme", key);
    html.style.colorScheme = cached.mode;
    if (calm) html.setAttribute("data-calm", "");
  }
  loadTheme(key).then((build) => {
    const t = build();
    const fresh = payload(t);
    if (!cached || JSON.stringify(fresh) !== JSON.stringify(cached)) {
      writeCache(t);
      // the colours this page started with are missing or out of date: reload once with the right ones
      let again = false;
      try { again = !sessionStorage.getItem(RELOADED); sessionStorage.setItem(RELOADED, "1"); } catch {}
      if (again) { if (ap) ap.save(); location.reload(); return; }
      if (!cached) { clearTimeout(timer); show(); return; }   // no reload allowed: stay on the Original
    } else { try { sessionStorage.removeItem(RELOADED); } catch {} }
    dress(t, calm);
    requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(timer); show(); }));
  }).catch((e) => { console.warn("theme failed to load", e); clearTimeout(timer); show(); });
}

if (THEMES_ON) boot();
