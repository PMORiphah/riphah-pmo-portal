// Portfolio demo entry: fictional data in the in-page backend, the visitor's chosen role, the real
// portal's App. Nothing leaves the page: the backend answers every request to the demo address and
// refuses everything else. Changes are saved in this browser only; "Reset demo" puts the data back.
import "./brandBoot.js";   // first: colours and logo before the portal's theme loads
import "./demoLooks.js";   // the looks' fonts and pictures, as part of the page
import "./demoDecks.js";   // the sample presentations
import "../../src/themeBoot.js";   // the look chosen on this device, before the portal's colours are read
import React from "react";
import { createRoot } from "react-dom/client";
import seed from "../data/seed.json";
import mediaFiles from "../data/media.json";
import { installBackend, prepareSession } from "./demoBackend.js";
import { policy, setToday } from "./demoPolicy.js";
import { serverFeature } from "./demoServer.js";
import { assistant } from "./demoAssistant.js";
import { notify } from "./demoNotify.js";
import { setDemoDay } from "./demoClock.js";
import { recomputeViews } from "../data/views.mjs";
import { loadFiles, saveFile, clearFiles } from "./demoFiles.js";
import { EntryScreen, DemoBar, BAR_H } from "./demoShell.jsx";
import { guardLinks } from "./demoLinks.js";
import { lockReason, showLock } from "./demoLock.js";
import { track, startAnalytics, setContext, flushNow, flushThen, ANALYTICS_HOST, analyticsOn } from "./demoAnalytics.js";
import { Tour, readTour, writeTour } from "./demoTour.jsx";
import { totalMinutes } from "./tourChapters.js";
import { loadBrand, saveBrand, installText, compact, CURRENCIES, KEY as BRAND_KEY } from "./demoBrand.js";
import { convertRow } from "./demoMoney.js";
import { Customise } from "./demoCustomise.jsx";
import { setMoneyFormat } from "./demoAssistant.js";

// Where the demo may run (domain lock, no framing): anywhere else, a notice and nothing more.
const locked = lockReason();
if (locked) { showLock(locked); await new Promise(() => {}); }

const DAY = seed.NOW.slice(0, 10);
setDemoDay(DAY);
setToday(DAY);

// ── who the visitor is ──
export const PERSONAS = {
  pmo: { username: "pmo.admin", label: "PMO admin" },
  project_manager: { username: "nfairweather", label: "Project manager" },
  guest: { username: "swhitcombe", label: "Senior management" },
};
const ROLE_KEY = "cpp-demo-role";
const ALIAS = { pmo: "pmo", admin: "pmo", pm: "project_manager", project_manager: "project_manager", guest: "guest", management: "guest", senior: "guest" };
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
const params = new URLSearchParams(location.search);
const fromUrl = ALIAS[String(params.get("role") || "").toLowerCase()];
if (fromUrl) safe(() => localStorage.setItem(ROLE_KEY, fromUrl));
const ENTERED_KEY = "cpp-demo-entered";      // this tab has been past the start screen
// A link with ?role=… opens that role directly (for sharing); ?start shows the start screen again.
if (fromUrl) safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));
if (params.has("start")) safe(() => sessionStorage.removeItem(ENTERED_KEY));

// ── the data: the seed, or this browser's saved copy of it ──
const VIEWS = new Set(["portfolio_metrics", "portfolio_dashboard", "project_metrics", "investment_metrics", "cashflow_monthly", "at_risk_projects",
  "pdd_pending_projects", "project_task_rollup", "project_risks_scored", "lessons_learned_full", "benefits_realized_full", "past_project_summary",
  "past_project_task_rollup", "session_summary", "tour_progress", "project_update_status"]);
const NOT_SAVED = new Set(["user_sessions", "session_events", "tour_events", "push_subscriptions", "user_webauthn_credentials"]);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i += 7) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const SEED_V = hash(JSON.stringify(seed.tables)) + "." + Object.keys(seed.tables).length;
const DATA_KEY = "cpp-demo-data";

let tables = structuredClone(seed.tables);
const saved = safe(() => JSON.parse(localStorage.getItem(DATA_KEY) || "null"));
if (saved && saved.v === SEED_V && saved.tables && typeof saved.tables === "object") {
  for (const [k, v] of Object.entries(saved.tables)) if (Array.isArray(v) && !VIEWS.has(k)) tables[k] = v;
  recomputeViews(tables, DAY);
}

let saveTimer = null, warned = false;
function save(t) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const out = {};
    for (const [k, v] of Object.entries(t)) if (Array.isArray(v) && !VIEWS.has(k) && !NOT_SAVED.has(k)) out[k] = v;
    try { localStorage.setItem(DATA_KEY, JSON.stringify({ v: SEED_V, at: new Date().toISOString(), tables: out })); }
    catch {
      if (!warned) notify("Your browser didn't let the demo save this change; it stays until you close the tab.");
      warned = true;
    }
  }, 250);
}

// ── the generated documents and photos, as blob: links ──
const media = {};
for (const [key, uri] of Object.entries(mediaFiles)) {
  const [head, b64] = uri.split(",");
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  media[key] = URL.createObjectURL(new Blob([bytes], { type: head.slice(5, -7) }));
}

// … and the visitor's own uploads, kept in this browser.
const own = saved && saved.v === SEED_V ? await loadFiles() : {};
for (const [key, blob] of Object.entries(own)) media[key] = URL.createObjectURL(blob);

// ── the start screen, then the portal for the chosen role ──
const shellRoot = document.createElement("div");
shellRoot.id = "demo-shell";
document.body.appendChild(shellRoot);
const shell = createRoot(shellRoot);
const reloadClean = () => flushThen(() => location.replace(location.pathname));

let entered = safe(() => sessionStorage.getItem(ENTERED_KEY));
let role = ALIAS[safe(() => localStorage.getItem(ROLE_KEY))] || "pmo";
setContext({ role: entered ? role : null });
startAnalytics();
let mode = "explore";
if (!entered) {
  const capex = tables.projects.filter((p) => p.portfolio === "capex");
  const facts = [["capital projects", capex.length], ["sites", new Set(capex.map((p) => p.campus)).size],
    ["project managers", tables.user_profiles.filter((u) => u.role === "project_manager" && u.is_active).length],
    ["purchase-order lines", (tables.inventory_items || []).length], ["roles to try", 3]];
  ({ role, mode } = await new Promise((resolve) => shell.render(<EntryScreen initialRole={role} facts={facts} tourMinutes={totalMinutes()} onStart={resolve} />)));
  safe(() => localStorage.setItem(ROLE_KEY, role));
  safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));   // a reload explores; the tour starts once
  track("mode_chosen", { role, mode });
}

const me = tables.user_profiles.find((u) => u.username === PERSONAS[role]?.username) || tables.user_profiles.find((u) => u.role === "pmo");
const store = { tables, meta: { me: { id: me.id, username: me.username, full_name: me.full_name, role: me.role } } };

const reset = async () => {
  track("feature_used", { feature: "reset" });
  await new Promise((r) => flushThen(r));
  await clearFiles();
  const keep = safe(() => localStorage.getItem(ROLE_KEY)), was = safe(() => sessionStorage.getItem(ENTERED_KEY));
  const look = safe(() => localStorage.getItem(BRAND_KEY));   // the visitor's "Make it yours" choices stay
  const ids = ["cpp-demo-vid", "cpp-demo-vid-seen"].map((k) => [k, safe(() => localStorage.getItem(k))]);       // one visitor stays one visitor
  const visit = ["cpp-demo-sid", "cpp-demo-src", "cpp-demo-events", "cpp-demo-sent"].map((k) => [k, safe(() => sessionStorage.getItem(k))]);
  safe(() => localStorage.clear()); safe(() => sessionStorage.clear());
  for (const [k, v] of ids) if (v != null) safe(() => localStorage.setItem(k, v));
  for (const [k, v] of visit) if (v != null) safe(() => sessionStorage.setItem(k, v));
  if (keep) safe(() => localStorage.setItem(ROLE_KEY, keep));
  if (look) safe(() => localStorage.setItem(BRAND_KEY, look));
  if (was) safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));
  reloadClean();
};
const switchRole = (r) => {
  const x = ALIAS[r] || "pmo";
  track("role_switch", { from: role, to: x });
  safe(() => localStorage.setItem(ROLE_KEY, x)); safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));
  reloadClean();
};
// ── the guided tour, in its own root; its place survives a reload (steps that run as another role) ──
const tourEl = Object.assign(document.createElement("div"), { id: "demo-tour" });
document.body.appendChild(tourEl);
const tourRoot = createRoot(tourEl);
let touring = false;
const closeTour = (backTo) => {
  touring = false;
  tourRoot.render(null);
  if (backTo) switchRole(backTo);
};
const openTour = (state) => {
  touring = true;
  tourRoot.render(<Tour key={Date.now()} role={role} switchRole={switchRole} startState={state} onClose={closeTour} />);
};
const startTour = () => {
  if (touring) return;
  const saved = readTour();
  const resume = saved && !saved.done && saved.idx > 0 ? saved.idx : 0;
  track("tour_open", { role, resume: resume + 1 });
  openTour({ idx: resume, voice: !!saved?.voice, playing: true, returnRole: saved?.returnRole || role });
};
setContext({ role });
// Pages and projects the visitor opens (the portal reports each render; only changes count).
let lastPage = null, lastProject = null;
const onView = (page, projectId) => {
  if (page !== lastPage) { lastPage = page; track("tab_view", { tab: page }); }
  if (projectId && projectId !== lastProject) {
    const p = tables.projects.find((x) => x.id === projectId);
    track("project_opened", { project_code: p?.code || null });   // fictional codes only
  }
  lastProject = projectId || null;
};
// Features used: filters and searches (which control, never what was typed), printing, downloads.
const label = (el) => (el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.name || el.closest("label")?.textContent || el.tagName).trim().slice(0, 40);
document.addEventListener("change", (e) => {
  const el = e.target;
  if (!el?.closest?.("#root") || !/^(SELECT|INPUT)$/.test(el.tagName)) return;
  if (el.type === "file") return track("feature_used", { feature: "upload", tab: lastPage });
  track("feature_used", { feature: el.tagName === "SELECT" ? "filter" : el.type === "date" ? "date_filter" : el.type === "checkbox" ? "toggle" : "search", control: label(el), tab: lastPage });
}, true);
document.addEventListener("click", (e) => {
  // The portal's own drop-downs (role="option"): a filter or sort choice; which list, never the value.
  if (e.target.closest?.('[role="option"]') && !e.target.closest('.dm,.mc,.dt-card')) track("feature_used", { feature: "filter", control: "drop-down", tab: lastPage });
  const a = e.target.closest?.("a[download]");
  if (a) track("feature_used", { feature: "export", file_type: (a.getAttribute("download") || "").split(".").pop().slice(0, 8), tab: lastPage });
}, true);
const realPrint = window.print.bind(window);
window.print = () => { track("feature_used", { feature: "report_print", tab: lastPage }); realPrint(); };

window.__DEMO__ = {
  unhandled: [], role, mode, personas: PERSONAS, switchRole, reset, startTour, tour: null, onView,
  projectId: (code) => tables.projects.find((p) => p.code === code)?.id || null,   // for the tests
  changedAt: saved && saved.v === SEED_V ? saved.at : null,
};
// ── "Make it yours": currency conversion, the assistant's amounts, words on screen ──
const brand = loadBrand();
const rate = CURRENCIES[brand.currency]?.rate || 280;
const money = rate === 1 ? null : { out: (t, r) => convertRow(t, r, 1 / rate), in: (t, r) => convertRow(t, r, rate) };
setMoneyFormat((v) => `${brand.currency} ${compact((Number(v) || 0) / rate)}`);
installText(brand);
const VIEW_KEY = "cpp-demo-view";
let customiseOpen = false;
const customiseRoot = createRoot(Object.assign(document.body.appendChild(document.createElement("div")), { id: "demo-customise" }));
const closeCustomise = () => { customiseOpen = false; customiseRoot.render(null); };
const applyLook = (b) => {
  saveBrand(b);
  const v = window.__DEMO__.view;
  if (v) safe(() => sessionStorage.setItem(VIEW_KEY, JSON.stringify(v)));
  document.body.style.transition = "opacity .18s"; document.body.style.opacity = "0.35";
  setTimeout(reloadClean, 140);
};
const openCustomise = () => {
  if (customiseOpen) return;
  customiseOpen = true;
  track("feature_used", { feature: "customise_open" });
  customiseRoot.render(<Customise brand={brand} onApply={applyLook} onClose={closeCustomise} />);
};
window.__DEMO__.customise = openCustomise;

installBackend({
  store, media, money, allowOrigins: analyticsOn() ? [ANALYTICS_HOST] : [], policy, today: () => DAY, onWrite: save, onUpload: saveFile, ownFiles: Object.keys(own), serverFeature, assistant, notify,
  onUnhandled: (info) => { window.__DEMO__.unhandled.push(info); },
  onSignOut: () => { safe(() => sessionStorage.removeItem(ENTERED_KEY)); reloadClean(); },
});
guardLinks(notify);
prepareSession(store);

document.documentElement.style.setProperty("--demo-bar", BAR_H + "px");
const appRoot = document.getElementById("root");
appRoot.style.marginTop = BAR_H + "px";
// Choosing a role by hand ends a running tour (it would otherwise take the visitor back to its step).
const chooseRole = (r) => { const t = readTour(); if (t?.active) writeTour({ ...t, active: false, returnRole: null }); switchRole(r); };
shell.render(<DemoBar role={role} onRole={chooseRole} onCustomise={openCustomise} onTour={startTour} onReset={reset} changedAt={window.__DEMO__.changedAt} />);
// Drop ?role= / ?start from the address so a reload keeps the visitor's own choices.
if (location.search) history.replaceState(null, "", location.pathname + location.hash);

const { default: App } = await import("../../src/App.jsx");
createRoot(appRoot).render(<App />);
// Wait for the portal to finish its first render (its navigation object), then start or resume the tour.
const whenNav = (f, n = 0) => (window.__DEMO__.nav || n > 60 ? f() : setTimeout(() => whenNav(f, n + 1), 100));
const resuming = readTour();
// After "Apply": back to the page and project the visitor was on.
const lastView = safe(() => JSON.parse(sessionStorage.getItem(VIEW_KEY) || "null"));
safe(() => sessionStorage.removeItem(VIEW_KEY));
if (lastView && !resuming?.active) whenNav(() => {
  if (lastView.page) window.__DEMO__.nav.setPage(lastView.page);
  if (lastView.projectId) setTimeout(() => window.__DEMO__.openProject?.(lastView.projectId), 150);
});
if (resuming?.active) whenNav(() => openTour({ ...resuming, playing: resuming.playing !== false }));
else if (mode === "tour") whenNav(() => setTimeout(startTour, 600));
