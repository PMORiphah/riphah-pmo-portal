// Portfolio demo entry: fictional data in the in-page backend, the visitor's chosen role, the real
// portal's App. Nothing leaves the page: the backend answers every request to the demo address and
// refuses everything else. Changes are saved in this browser only; "Reset demo" puts the data back.
import { choice } from "./start/gate.js";   // first: everything below waits here until the start screen has its answer
import "./brandBoot.js";   // then colours and logo, before the portal's theme loads
import "./demoLooks.js";   // the looks' fonts and pictures, as part of the page
import "./demoDecks.js";   // the sample presentations
import "../../src/themeBoot.js";   // the look chosen on this device, before the portal's colours are read
import React from "react";
import { standIn, isOwnList, storyProject, nameSampleManager, sampleManager } from "./live/ownData.js";
import { createRoot } from "react-dom/client";
import { ENTERED_KEY, roleOf, readRole, keepRole } from "./start/who.js";
import { installBackend, prepareSession } from "./demoBackend.js";
import { policy, setToday } from "./demoPolicy.js";
import { serverFeature } from "./demoServer.js";
import { aiFunction } from "./ai/index.js";
import { onlyWhatIsKnown } from "./live/performance.js";
import { notify } from "./demoNotify.js";
import { setDemoDay } from "./demoClock.js";
import { DAY, tables, save, changedAt } from "./demoStore.js";
import "./demoStoreCarry.js";   // after a new edition of the page: the visitor's own things come along
import { loadFiles, saveFile, clearFiles } from "./demoFiles.js";
import { DemoBar, BAR_H } from "./demoShell.jsx";
import { makePlaces } from "./demoPlaces.js";
import "./demoKeys.js";
import "./demoSamples.js";
import { guardLinks } from "./demoLinks.js";
import { lockReason, showLock } from "./demoLock.js";
import { track, setContext, flushThen, ANALYTICS_HOST, analyticsOn } from "./demoAnalytics.js";   // started by the start screen (start/early.js)
import { guidedTour, roleFor } from "./demoTour.jsx";
import { loadBrand, saveBrand, installText, compact, CURRENCIES, DEFAULTS, isDefault, KEY as BRAND_KEY } from "./demoBrand.js";
import { writeLook } from "./start/looks.js";
import { moneyFor } from "./demoMoney.js";
import { Customise } from "./demoCustomise.jsx";
import { setMoneyFormat } from "./ai/say.js";

// Where the demo may run (domain lock, no framing): anywhere else, a notice and nothing more.
const locked = lockReason();
if (locked) { showLock(locked); await new Promise(() => {}); }

setDemoDay(DAY);
setToday(DAY);

// ── who the visitor is ──
export const PERSONAS = {
  pmo: { username: "pmo.admin", label: "PMO admin" },
  project_manager: { username: "nfairweather", label: "Project manager" },
  guest: { username: "swhitcombe", label: "Senior management" },
};
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
// ?deck=review opens that sample presentation (the copied link of PMO Workspace > Presentations): the office's own page, so
// start/boot.js has already made the visitor the PMO.
const deckLink = window.__DEMO_DECKS__.find((d) => d.id === new URLSearchParams(location.search).get("deck"))?.id;
if (deckLink) { window.__DEMO_DECK__.first = deckLink; safe(() => localStorage.setItem("pmo-workspace-view", "presentations")); }

// ── the generated documents and photos, as blob: links ──
const media = { ...window.__FRONT__?.files("project-attachments/"), ...window.__FRONT__?.files("epdd-files/") };

// … and the visitor's own uploads, kept in this browser.
const own = changedAt ? await loadFiles() : {};
for (const [key, blob] of Object.entries(own)) media[key] = URL.createObjectURL(blob);

// ── the portal for the role chosen on the start screen (src/start/*), or on an earlier visit in this tab ──
const { role: chosen, mode } = choice;
// The guided tour begins in the office's own view, and comes back to the role that was chosen.
const ownTour = isOwnList() && (mode === "tour" || mode === "highlights");      // asked for a tour, but the visitor's own list is in the portal
const role = mode === "explore" || deckLink || ownTour ? chosen : roleFor(mode, chosen);
if (role !== chosen) keepRole(role);
const shellRoot = document.createElement("div");
shellRoot.id = "demo-shell";
document.body.insertBefore(shellRoot, document.getElementById("root"));      // first in the page, as it stands first on the screen
const shell = createRoot(shellRoot);
// Every reload is covered by the page the next one begins with (start/cover.js): no flash in between.
let leaving = false;               // reloaded on purpose: what is kept for the next page has been decided
const go = async (to) => { leaving = true; await window.__FRONT__?.leave?.(to); location.replace(location.pathname); };
const reloadClean = (to) => flushThen(() => go(to === "start" ? "start" : "open"));
// Back to the start screen: signing out, or "Start screen" in the demo bar's menu.
const startScreen = () => { safe(() => sessionStorage.removeItem(ENTERED_KEY)); reloadClean("start"); };

nameSampleManager();
const me = standIn(role, (role === "project_manager" && sampleManager()) || tables.user_profiles.find((u) => u.username === PERSONAS[role]?.username) || tables.user_profiles.find((u) => u.role === "pmo"));   // the visitor's own manager after an import
// With a visitor's own list in the portal the assistant's first questions speak of one of its projects.
window.__DEMO_OWN_LIST__ = () => {
  if (!isOwnList()) return null;
  const mine = new Set(tables.project_assignments.filter((a) => a.user_id === me.id).map((a) => a.project_id));
  return { name: storyProject(undefined, role === "project_manager" ? { projects: tables.projects.filter((p) => mine.has(p.id)) } : tables)?.name || "" };
};
const store = { tables, meta: { me: { id: me.id, username: me.username, full_name: me.full_name, role: me.role } } };

const TOUR_NEXT = "cpp-demo-tour-next";
/** then.tour: the tour begins once the sample is back. */
const reset = async (then) => {
  track("feature_used", { feature: "reset" });
  await new Promise((r) => flushThen(r));
  await clearFiles();
  const keep = readRole(), was = safe(() => sessionStorage.getItem(ENTERED_KEY));
  // The visitor's own look stays: "Make it yours", the chosen look and light or dark.
  const looks = [BRAND_KEY, "pmo-theme", "pmo-theme-cache", "pmo-mode"].map((k) => [k, safe(() => localStorage.getItem(k))]);
  const ids = ["cpp-demo-vid", "cpp-demo-vid-seen"].map((k) => [k, safe(() => localStorage.getItem(k))]);       // one visitor stays one visitor
  const visit = ["cpp-demo-sid", "cpp-demo-src", "cpp-demo-events", "cpp-demo-sent"].map((k) => [k, safe(() => sessionStorage.getItem(k))]);
  safe(() => localStorage.clear()); safe(() => sessionStorage.clear());
  for (const [k, v] of ids) if (v != null) safe(() => localStorage.setItem(k, v));
  for (const [k, v] of visit) if (v != null) safe(() => sessionStorage.setItem(k, v));
  if (keep) keepRole(keep);
  for (const [k, v] of looks) if (v != null) safe(() => localStorage.setItem(k, v));
  if (was) safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));
  if (then?.tour) safe(() => sessionStorage.setItem(TOUR_NEXT, then.tour));
  reloadClean();
};
const switchRole = (r) => {
  const x = roleOf(r) || "pmo";
  track("role_switch", { from: role, to: x });
  keepRole(x); safe(() => sessionStorage.setItem(ENTERED_KEY, "explore"));
  reloadClean();
};
// ── the guided tour, in its own root; its place survives a reload (a step as another person, or in another look) ──
const tour = guidedTour({ role, chosen, mode: deckLink || ownTour ? "explore" : mode, switchRole, customise: () => openCustomise(), keepView: () => keepView(),
  setRole: keepRole });
// It tells the story of the sample's projects. With a visitor's own list in their place the bar asks first whether they may come back.
const startTour = (from) => (isOwnList() ? dispatchEvent(new CustomEvent("demo-tour-sample", { detail: typeof from === "string" ? from : "pick" })) : tour.start(from));
setContext({ role });
// Pages and projects the visitor opens (the portal reports each render; only changes count).
let lastPage = null, lastProject = null;
const places = makePlaces({ nameOf: (id) => tables.projects.find((p) => p.id === id)?.name, touring: () => tour.running() });
const onView = (page, projectId) => {
  if (page !== lastPage) { lastPage = page; track("tab_view", { tab: page }); }
  if (projectId && projectId !== lastProject) {
    const p = tables.projects.find((x) => x.id === projectId);
    track("project_opened", { project_code: p?.code || null });   // fictional codes only
  }
  lastProject = projectId || null;
  places.went(page, projectId || null);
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
  tables,   // the invented data, for the sample presentations and the tests
  unhandled: [], role, mode, personas: PERSONAS, switchRole, reset, startTour, tour: null, onView, signOut: () => startScreen(),
  projectId: (code) => tables.projects.find((p) => p.code === code)?.id || null,   // for the tests
  changedAt,
};
// ── "Make it yours": currency conversion, the assistant's amounts, words on screen ──
const brand = loadBrand();
const rate = (CURRENCIES[brand.currency] || CURRENCIES[DEFAULTS.currency]).rate;
const money = moneyFor(brand);
setMoneyFormat((v) => `${brand.currency} ${compact((Number(v) || 0) / rate)}`);
installText(brand);
const VIEW_KEY = "cpp-demo-view";
let customiseOpen = false;
const customiseRoot = createRoot(Object.assign(document.body.appendChild(document.createElement("div")), { id: "demo-customise" }));
const closeCustomise = () => { customiseOpen = false; customiseRoot.render(null); };
// A visitor's own project list (src/demoImport.js): its window belongs to the PMO's Projects page.
const LIST_KEY = "cpp-demo-own-list";
const bringList = async () => {
  track("feature_used", { feature: "own_list_open" });
  closeCustomise();
  if (role === "pmo") return (await import("./demoImport.js")).openImport();
  safe(() => sessionStorage.setItem(LIST_KEY, "1")); switchRole("pmo");
};
const keepView = () => { const v = window.__DEMO__.view; if (v) safe(() => sessionStorage.setItem(VIEW_KEY, JSON.stringify(v))); };
// A reload (F5, or a phone that let the tab go) comes back to the same page and project.
addEventListener("pagehide", () => { if (!leaving && !tour.running()) keepView(); });
const applyLook = (b, look) => {
  saveBrand(b);
  safe(() => sessionStorage.setItem("cpp-demo-doing", b.name.trim() ? `Setting up ${b.name.trim()}` : isDefault(b) && !look ? "Back to the defaults" : "Setting up your version"));      // said over the frame while the page comes back (start/cover.js)
  if (look) { writeLook(look); document.documentElement.dataset.look = look; }   // the page that covers the reload is already in the new look
  keepView();
  reloadClean();
};
const openCustomise = () => {
  if (customiseOpen) return;
  customiseOpen = true;
  track("feature_used", { feature: "customise_open" });
  customiseRoot.render(<Customise brand={brand} onApply={applyLook} onClose={closeCustomise} onList={bringList} />);
};
window.__DEMO__.customise = openCustomise;
window.__DEMO__.touring = tour.running;

installBackend({
  store, media, money, allowOrigins: analyticsOn() ? [ANALYTICS_HOST] : [], policy, today: () => DAY, onWrite: save, onUpload: saveFile, ownFiles: Object.keys(own), serverFeature, assistant: (name, body, ...rest) => { if (name === "ask") track("feature_used", { feature: "assistant" }); const said = aiFunction(name, body, ...rest); return said?.then ? said.then(onlyWhatIsKnown) : onlyWhatIsKnown(said); }, notify,
  onUnhandled: (info) => { window.__DEMO__.unhandled.push(info); },
  onSignOut: startScreen,
});
guardLinks(notify);
prepareSession(store);

document.documentElement.style.setProperty("--demo-bar", BAR_H + "px");
const appRoot = document.getElementById("root");
appRoot.style.marginTop = BAR_H + "px";
// Choosing a role by hand ends a running tour (it would otherwise take the visitor back to its step).
const chooseRole = (r) => { tour.forget(); switchRole(r); };
shell.render(<DemoBar role={role} onRole={chooseRole} onCustomise={openCustomise} onTour={(from) => startTour(from)} onReset={reset} onStart={startScreen} onList={bringList} />);
// Drop ?role= / ?start from the address so a reload keeps the visitor's own choices.
if (location.search) history.replaceState(null, "", location.pathname + location.hash);

const { default: App } = await import("../../src/App.jsx");
createRoot(appRoot).render(<App />);
// Wait for the portal to finish its first render (its navigation object), then start or resume the tour.
const whenNav = (f, n = 0) => (window.__DEMO__.nav || n > 60 ? f() : setTimeout(() => whenNav(f, n + 1), 100));
const resuming = tour.arrive(whenNav);
const next = ownTour ? mode : safe(() => sessionStorage.getItem(TOUR_NEXT));
safe(() => sessionStorage.removeItem(TOUR_NEXT));
if (next) whenNav(() => setTimeout(() => startTour(next === "pick" ? undefined : next), 600));
// After "Apply": back to the page and project the visitor was on.
const lastView = safe(() => JSON.parse(sessionStorage.getItem(VIEW_KEY) || "null"));
safe(() => sessionStorage.removeItem(VIEW_KEY));
if (lastView && !resuming) whenNav(() => {
  if (lastView.page) window.__DEMO__.nav.setPage(lastView.page);
  if (lastView.projectId) setTimeout(() => window.__DEMO__.openProject?.(lastView.projectId), 150);
});
if (safe(() => sessionStorage.getItem(LIST_KEY))) { safe(() => sessionStorage.removeItem(LIST_KEY)); whenNav(() => setTimeout(bringList, 500)); }
if (deckLink) whenNav(() => window.__DEMO__.nav.setPage("goals"));
