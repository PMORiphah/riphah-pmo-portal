// Portal hooks for the live simulation (contract §I): static check that every data-* hook the
// director relies on is in the portal source, as often as stated and next to the element it marks.
// Also checks the portal-side removals of the fictional-data branches. No data, no network.
//
//   node scripts/sim/live/hooks.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const REPO = new URL("../../../", import.meta.url).pathname;
const src = (f) => fs.readFileSync(path.join(REPO, f), "utf8");
const cache = new Map();
const lines = (f) => { if (!cache.has(f)) cache.set(f, src(f).split("\n")); return cache.get(f); };

let passed = 0;
const failures = [];
const check = (name, fn) => {
  try { fn(); passed++; } catch (e) { failures.push(`${name}: ${e.message}`); }
};

/**
 * `attr` must occur `count` times in `file` (as an exact substring), and every occurrence must have
 * one of the `near` anchors within `within` lines; every anchor must be next to some occurrence.
 */
function hook(n, file, attr, near, { count = 1, within = 3 } = {}) {
  check(`#${n} ${file} ${attr}`, () => {
    const L = lines(file);
    const at = [];
    L.forEach((l, i) => { let k = -1; while ((k = l.indexOf(attr, k + 1)) !== -1) at.push(i); });
    assert.equal(at.length, count, `found ${at.length} times, expected ${count}`);
    const anchors = Array.isArray(near) ? near : [near];
    const close = (i, a) => L.slice(Math.max(0, i - within), i + within + 1).some((l) => l.includes(a));
    for (const i of at) assert.ok(anchors.some((a) => close(i, a)), `line ${i + 1}: none of the anchors nearby`);
    for (const a of anchors) assert.ok(at.some((i) => close(i, a)), `anchor ${JSON.stringify(a)} has no hook nearby`);
  });
}

// ── §I hooks ─────────────────────────────────────────────────────────────────
const A = "src/App.jsx";
hook(1, A, 'data-tour="brand"', "height:brandH", { within: 1 });
hook(2, A, 'data-tour="page-title"', "<h1 ");
hook(4, A, "data-tour={`hero-${label.toLowerCase()}-hint`}", "{hint}</div>", { within: 0 });
hook(5, A, 'data-tour="hero-total"', "Total CAPEX portfolio</div>", { within: 5 });
hook(6, A, 'data-tour="projects-hero"', "ref={summaryNear}", { within: 2 });
hook(7, A, 'data-tour="sites-campus"', "value={sel} active={!!sel}", { within: 1 });
hook("8-9", A, 'data-col="pct"', ['label="% Done"', "{/* % complete */}"], { count: 2, within: 1 });
hook(10, A, 'data-col="schedule"', "r.schedule_flag", { within: 1 });
hook(11, A, 'data-tour="detail-badges"', "{evm.name}</h2>", { within: 1 });
hook(12, A, 'data-tour="detail-approved"', "Approved budget</div>", { within: 1 });
hook(13, A, "data-strip={label.toLowerCase()}", "<div key={label}", { within: 0 });
hook(14, A, 'data-tour="users-header"', "{users.length} user", { within: 2 });
// User Management as cards (the portal's own view) and as the table (the Simulation's): each figure twice, the headings once more.
hook(15, A, 'data-col="username"', ["data-user={u.username}", "{u.username}{u.designation"], { count: 2, within: 1 });
hook(16, A, 'data-col="email"', "{u.email ||", { count: 2, within: 0 });
hook(17, A, 'data-col="phone"', ["{phoneEl}", "{P.phoneEl}"], { count: 2, within: 1 });
hook(18, A, 'data-col="fullname"', ["{u.full_name ||", "{nameOf(u)}"], { count: 2, within: 1 });
hook("18,20", A, 'data-col="role"', ["{roleEl}", "{P.roleEl}", 'label="Role"'], { count: 3, within: 1 });
hook("19,20", A, 'data-col="assigned"', ["{assignedEl}", "{P.assignedEl}", "Assigned Projects</th>"], { count: 3, within: 1 });
hook(21, A, 'data-author-role={role || ""}', "data-comment={comment.id}", { within: 0 });
hook(22, A, "data-tour={`updates-tab-${tab.id}`}", "key={tab.id}", { within: 0 });
hook(23, A, 'title="Present the portal on its live data, read-only"', 'data-tour="sim-launch"', { within: 1 });

hook(24, "src/CampusCompare.jsx", "data-metric={m.label}", "key={m.label}", { count: 2, within: 0 });   // phone cards, head to head
hook(25, "src/CampusCompare.jsx", 'data-tour="compare-summary"', "totals.projects} CAPEX projects", { within: 1 });
hook(26, "src/Timeline.jsx", 'data-tour="timeline-campus"', "value={campus}", { within: 0 });
hook(27, "src/Timeline.jsx", 'data-tour="timeline-caption"', "{scheduled.length} scheduled", { within: 1 });
hook("28a", "src/PhotoWall.jsx", "data-tour={hook}", "function ChipSelect({ T, value, onChange, label, options, hook,", { within: 4 });
hook("28b", "src/PhotoWall.jsx", 'hook="gallery-campus"', 'label="All campuses"', { within: 0 });
hook(29, "src/PhotoWall.jsx", 'data-tour="gallery-count"', "activeFilterCount > 0", { within: 1 });
hook(30, "src/PhotoWall.jsx", 'data-kind={vid ? "video" : "photo"}', "data-attachment={item.id}", { within: 0 });
hook("30b", "src/PhotoWall.jsx", 'data-kind={isVideo(fItem) ? "video" : "photo"}', "data-attachment={fItem.id}", { within: 0 });   // the large first tile
hook(31, "src/PastProjects.jsx", 'data-card={c.label.toLowerCase().replace(/\\s+/g, "-")}', "key={c.label}", { within: 1 });
hook(32, "src/PastProjects.jsx", 'data-tour="past-search"', "Search name, ID, campus or manager", { within: 1 });
hook(34, "src/PastProjects.jsx", 'data-tour="past-thread-head"', "Follow-up {msgs", { within: 1 });
hook(35, "src/PastProjects.jsx", "data-msg={m.id} data-author-role={m.author_role}", "m.author_id !== row.pm_user_id", { within: 2 });
hook(36, "src/RiskRegister.jsx", 'data-tour="risk-header"', 'risks === null ? "Loading the register…"', { within: 1 });
hook(37, "src/RiskRegister.jsx", 'data-tour="risk-count"', "shown.length} of", { within: 1 });
hook("38a", "src/BoardReport.jsx", "data-tile={hook}", "const Tile = ({ label, value, sub, delta, hook })", { within: 1 });
hook("38b", "src/BoardReport.jsx", 'hook="capex"', 'label="Total CAPEX portfolio"', { within: 0 });
hook("38c", "src/BoardReport.jsx", 'hook="approved"', 'label="Approved" value=', { within: 0 });
hook("38d", "src/BoardReport.jsx", 'hook="released"', 'label="Released" value=', { within: 0 });
hook("39a", "src/BoardReport.jsx", 'data-tour="report-attention-head"', ">Needs attention</H>", { within: 0 });
hook("39b", "src/BoardReport.jsx", 'data-tour="report-attention"', "<AttentionItems att={att} />", { within: 1 });
hook(40, "src/BoardReport.jsx", 'data-tour="report-chip"', "{chip[0]}</span>", { within: 0 });
hook("40b", "src/BoardReport.jsx", 'data-tour="report-head"', "background:C.navy, color:\"#fff\", margin:\"-36px -44px 0\"", { within: 0 });
hook("41a", "src/Cashflows.jsx", 'hook="cf-peak"', 'label="Peak month"', { within: 0 });
hook("41b", "src/Cashflows.jsx", "data-tour={hook}", "function StatTile(", { within: 8 });
hook(42, "src/InvestmentsTab.jsx", 'data-tour="inv-banner"', 'alignItems:"flex-start", gap:SP.md', { within: 1 });
hook(43, "src/InvestmentsTab.jsx", "data-inv={k.label}", "key={k.label}", { within: 0 });
hook(44, "src/InvestmentsTab.jsx", 'data-tour="inv-register"', "Investment Register", { within: 1 });
hook(45, "src/Tasks.jsx", 'data-tour="wbs-header"', "Work Breakdown</div>", { within: 1 });
hook(46, "src/Tasks.jsx", 'data-tour="wbs-empty"', "No tasks yet.", { within: 2 });

check("#33 ui.jsx SortHeader forwards data-* only", () => {
  const s = src("src/ui.jsx");
  assert.match(s, /export function SortHeader\(\{[^}]*\.\.\.rest \}\)/);
  const body = s.slice(s.indexOf("export function SortHeader("), s.indexOf("export function SortHeader(") + 400);
  assert.ok(body.includes("<th {...dataProps(rest)}"), "<th {...dataProps(rest)} missing");
  assert.match(s, /export const dataProps = \(o\) => Object\.fromEntries\(Object\.entries\(o \|\| \{\}\)\.filter\(\(\[k\]\) => k\.startsWith\("data-"\)\)\)/);
});
check("#3 Section forwards data-* (needed by money-flow)", () => {
  const s = src("src/ui.jsx");
  const at = s.indexOf("export function Section(");
  assert.ok(at > 0 && s.slice(at, at + 300).includes("<div {...dataProps(rest)}"));
});
check("#7/#26 Select and #32 Input spread ...rest on their control", () => {
  const s = src("src/ui.jsx");
  const sel = s.indexOf("export function Select("), inp = s.indexOf("export function Input(");
  assert.ok(/<button\s+\{\.\.\.rest\}/.test(s.slice(sel, sel + 6000)), "Select: <button {...rest}");
  assert.ok(/<input\s+\{\.\.\.rest\}/.test(s.slice(inp, inp + 1500)), "Input: <input {...rest}");
});

// ── existing hooks the scenes use (contract §I, "unchanged") ─────────────────
const PORTAL_FILES = ["src/App.jsx", "src/ui.jsx", "src/CampusCompare.jsx", "src/Timeline.jsx", "src/PhotoWall.jsx",
  "src/PastProjects.jsx", "src/RiskRegister.jsx", "src/BoardReport.jsx", "src/Cashflows.jsx", "src/InvestmentsTab.jsx", "src/Tasks.jsx"];
const ALL = PORTAL_FILES.map(src).join("\n");
const EXISTING_TOUR = ["hero", "kpi-strip", "investments-panel", "pipeline-stages", "projects-search",
  "projects-table", "detail-hero", "detail-documents", "doc-card", "detail-wbs", "wbs-table", "perf-filters", "perf-table",
  "risk-matrix", "risk-table", "campus-view", "compare-table", "compare-mode", "compare-h2h-grid", "h2h-open", "h2h-pms",
  "assign-pm", "pm-select", "bulk-preview", "users-table", "updates-list", "updates-thread", "past-cards", "past-thread",
  "gallery-grid", "lightbox", "report-viewer", "report-summary", "report-toolbar", "report-back", "team-about", "team-org",
  "team-contact", "timeline", "timeline-card", "cf-monthly", "cf-pmdc", "sim-launch"];
for (const t of EXISTING_TOUR) check(`existing data-tour="${t}"`, () => assert.ok(new RegExp(`(data-tour|hook)="${t}"`).test(ALL)));
const EXISTING_ATTR = ["data-kpi", "data-stage", "data-cell", "data-risk", "data-campus", "data-view", "data-mode", "data-col",
  "data-user", "data-comment", "data-project-id", "data-past", "data-report", "data-attachment", "data-member", "data-file",
  "data-filter", "data-wbs-row", "data-value"];
for (const a of EXISTING_ATTR) check(`existing ${a}`, () => assert.ok(ALL.includes(`${a}=`)));

// ── every selector the scenes use ────────────────────────────────────────────
// Read from the scenes themselves (scenes.js with its HOOKS, lines.js, and one file per added scene): each [data-…] must be in
// today's pages, with its value when it names one. A value a page puts together is listed with the code that makes it.
const files = (d) => fs.readdirSync(path.join(REPO, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : /\.jsx?$/.test(e.name) ? [`${d}/${e.name}`] : []));
const PAGES = files("src").filter((f) => !/^src\/sim\/(packs|live|scenes)/.test(f)).map(src).join("\n");   // with the presentation's own overlay
const HINT = "data-tour={`hero-${label.toLowerCase()}-hint`}", CARD = 'data-card={c.label.toLowerCase().replace(/\\s+/g, "-")}';
const SAP = '"data-tour": `sap-${label.toLowerCase()}`';
const MADE = { "hero-cpi-hint": [HINT, 'label="CPI"'], "hero-spi-hint": [HINT, 'label="SPI"'], "updates-tab-all": ["data-tour={`updates-tab-${tab.id}`}", '{ id:"all",   label:"All Projects" }'],
  "sap-released": [SAP, '["Released", t.released'], "sap-spent": [SAP, '["Spent", t.spent'],
  "still-open": [CARD, 'label:"Still open"'], "no-progress": [CARD, 'label:"No progress"'] };
const SELECTOR = /(\b(?:t[rdh]|button|input|div|span|a)\b)?\[(data-[a-z0-9-]+)(?:([*^$~|])?="([^"]*)")?\]/g;
const wrong = (tag, attr, op, value) => {
  const open = tag ? `<${tag}\\b[^\\n]*\\s` : "\\s";
  if (!new RegExp(`${open}${attr}(?=[=\\s/>])`).test(PAGES) && (tag || !PAGES.includes(`"${attr}"`))) return "no page has it";
  if (value == null || /[{$]/.test(value)) return null;                                     // the value comes from the data
  if (new RegExp(`${attr}"?(=|: )"${value}${op === "^" ? "" : '"'}`).test(PAGES)) return null;
  if (MADE[value]) return MADE[value].every((s) => PAGES.includes(s)) ? null : "the page no longer makes this value";
  return PAGES.includes(`${attr}={`) && PAGES.includes(`"${value}"`) ? null : "no page gives it this value";   // given through a prop or a list
};
const USED = new Map();
for (const f of ["src/sim/scenes.js", "src/sim/live/lines.js", ...files("src/sim/packs")])
  for (const [raw, tag, attr, op, value] of src(f).replace(/\\"/g, '"').matchAll(SELECTOR)) USED.set(`${f} ${raw}`, [tag, attr, op, value]);
for (const [where, parts] of USED) check(where, () => { const w = wrong(...parts); assert.ok(!w, w); });
for (const [f, attr] of files("src/sim/packs").flatMap((f) => [...src(f).matchAll(/H\.attr\("(data-[a-z0-9-]+)"/g)].map((m) => [f, m[1]])))
  check(`${f} ${attr}`, () => assert.equal(wrong(null, attr), null));
check("the check notices a hook that is gone", () => {
  assert.ok(USED.size > 100);
  assert.ok(wrong(null, "data-tour", undefined, "payments-flow") && wrong("tr", "data-kpi") && wrong(null, "data-no-such-hook"));
});

// ── Simulation button and removals (contract §A, B4) ─────────────────────────
check("Simulation button: live tooltip, getSession passed, no 'fictional'", () => {
  const s = src(A);
  const at = s.indexOf("function SidebarSimButton(");
  const body = s.slice(at, s.indexOf("\nfunction Sidebar(", at));
  assert.ok(at > 0 && body.length > 0);
  assert.ok(!/fictional/i.test(body), "SidebarSimButton mentions 'fictional'");
  assert.ok(body.includes("getSession={getSession}"), "SimLauncher gets getSession");
  assert.ok(!body.includes("supa={supa}"), "SimLauncher no longer gets supa");
  assert.ok(s.includes("const getSession = useCallback(() => sessionRef.current, []);"));
  assert.ok(s.includes('{primaryIcons.includes("sim") && <SidebarSimButton T={T} session={session} getSession={getSession} icon />}'));
});
check("stopAll on sign-out: guarded, lazy, never in production", () => {
  const s = src(A);
  assert.ok(!/^import[^\n]*simBridge/m.test(s), "App.jsx must not import simBridge statically");
  const fn = s.slice(s.indexOf("function stopSimBridge()"), s.indexOf("function stopSimBridge()") + 260);
  assert.ok(fn.includes("if (!SIM_ENABLED || !simBridgeUsed) return;"), "guard");
  assert.ok(fn.includes('import("./simBridge.js").then((m) => m.stopAll?.())'), "lazy import");
  assert.ok(s.includes("useEffect(() => { if (!session) stopSimBridge(); }, [session]);"), "effect on session end");
  assert.ok(/const handleLogout = async \(\) => \{\n\s+stopSimBridge\(\);/.test(s), "handleLogout stops first");
  assert.ok(s.includes("simBridgeUsed = true; setOpen(true);"), "flag set when the launcher opens");
  assert.equal((s.match(/import\("\.\/simBridge\.js"\)/g) || []).length, 1);
});
// ── a copy the PMO shared with guests: the simulation tab's side ─────────────
check("shared: index.js gives SimRoot the share and Refresh only when live", () => {
  const s = src("src/sim/index.js");
  assert.ok(s.includes('onRefresh: mode === "live" ? refresh : null'), "onRefresh is live only");
  assert.ok(s.includes("show(h(SimRoot, { key: snapshot.fingerprint, snapshot, narration, backend, share, onExit: exit,"), "share passed");
  assert.ok(s.includes("buildNarration(snapshot, { shared: !!share })"), "shared narration");
  assert.ok(s.includes("window.__PMO_SIM__.setAsOf(snapshot.takenAt, !!share)"), "the print label knows");
  assert.ok(s.includes('if (current.mode !== "live") return { ok: false, error: TEXT.sharedNoRefresh };'), "refresh refuses a shared copy");
  assert.ok(!/\bfreshness\(/.test(s), "every freshness check goes through freshnessFor");
});
check("shared: SimRoot drops Test voice and Refresh, renders SharedStart, keeps every other Start rule", () => {
  const s = src("src/sim/SimRoot.jsx");
  assert.ok(s.includes("const voiceNeedsTest = !shared && narrator.voiceOn && !testResult;"), "no Test-voice rule when shared");
  assert.ok(s.includes("? <SharedStart leaving={leaving} again={appKey > 0} data={sharedView} voice={voice} onStart={startRun} onExit={exit} />"), "SharedStart");
  assert.ok(s.includes(": <BeginScreen leaving={leaving} again={appKey > 0} data={begin} voice={voice} onStart={startRun} onRefresh={doRefresh} />"), "the PMO's Begin screen");
  assert.ok(s.includes('{(phase === "rehearsing" || st.phase === "begin" || leaving) && (shared'), "Restart (phase begin) returns to SharedStart");
  assert.ok(s.includes("onRefresh={onRefresh ? doRefresh : null}"), "no Refresh on the closing card without onRefresh");
  assert.ok(s.includes("const fresh = freshnessFor(snapshot.takenAt, now, share);"), "the share's freshness rule");
  assert.ok(s.includes("useInterval(() => setNow(Date.now()), 15000, !shared);"), "no 15 s re-check when shared");
  for (const rule of ["[!isolation.ok,", "[prep.stage !== \"done\",", "[!!report && !report.critical.ok,", "[!fp,", "[!appReady || !appReady.ok,",
    "[fresh.state === \"refused\", fresh.text],", "[voices.loading,"]) assert.ok(s.includes(rule), `rule kept: ${rule}`);
  assert.ok(!/\bfreshness\(/.test(s), "every freshness check goes through freshnessFor");
  assert.ok(s.includes("watchStart: shared"), "the start watch only for a shared copy");
  assert.ok(s.includes("narrator.blocked = !p.ok;"), "a refused probe starts captions-only");
  assert.ok(s.includes("`Portal data as of ${asOfText} PKT · shared by the PMO · read-only · nothing is sent`"), "shared badge");
  assert.ok(s.includes("`Live portal data as of ${hhmm} PKT · read-only · nothing is sent`"), "live badge unchanged");
});
check("shared: SharedStart has no Test voice, no Refresh, no presenter notes; the countdown runs only while visible", () => {
  const s = src("src/sim/director/SharedStart.jsx");
  const code = s.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  for (const bad of ["Test voice", "data-sim-refresh", "Refresh data", "onRefresh", "notices", "For the presenter", "Run report"]) {
    assert.ok(!code.includes(bad), `no ${bad}`);
  }
  assert.ok(code.includes("export const COUNTDOWN = 5;"));
  assert.ok(code.includes('document.addEventListener("visibilitychange", on);'), "listens for visibility");
  assert.ok(code.includes("const counting = ready && visible && !cancelled && !leaving && !d.probing;"), "counts only while visible and ready");
  assert.ok(code.includes('if (fired || document.visibilityState !== "visible") return;'), "fires only while visible");
  assert.ok(code.includes("onStartRef.current({ auto: true });"), "the countdown starts the run itself");
  assert.ok(code.includes("onClick={() => onStart({ auto: false })}"), "Start now is a click (the voice's gesture)");
  assert.ok(code.includes('data-sim-ui="begin"') && code.includes("data-sim-start"), "the Begin screen's hooks (keys, harness)");
  assert.ok(code.includes("Shared by the PMO · portal data as of"), "the shared wording");
});
check("shared: the dock's voice switch, the voice chip and the closing card", () => {
  const dock = src("src/sim/director/Dock.jsx"), ov = src("src/sim/director/Overlay.jsx"), cc = src("src/sim/director/ClosingCard.jsx");
  assert.ok(dock.includes("{voice && ("), "the dock's voice switch only with a voice prop");
  assert.ok(ov.includes("Click anywhere for voice") && ov.includes("export function VoiceChip"), "the chip");
  assert.ok(ov.includes("if (onPress && e.isTrusted !== false) onPress();"), "the shield's click turns the voice on");
  assert.ok(cc.includes("{onRefresh && ("), "Refresh only with onRefresh");
  assert.ok(src("src/sim/director/PresenterCard.jsx").includes("portal data as of {asOfText || hhmm} PKT"));
});

// ── 22 Oct 2026 (PMO): closed projects in scene 1, both Payments Made cards in the simulation ──
check("PCDs Received card: data-kpi=\"pcds_received\" (kpiKey, no KPI_HOOK rename)", () => {
  const s = src(A);
  assert.ok(s.includes('<div data-kpi={KPI_HOOK[kpiKey] || kpiKey}'), "the card's data-kpi");
  assert.ok(/const KPI_HOOK = \{[^}]*\}/.test(s) && !/const KPI_HOOK = \{[^}]*pcds_received/.test(s), "KPI_HOOK leaves pcds_received alone");
  assert.equal((s.match(/kpiKey="pcds_received"/g) || []).length, 1);
  assert.ok(/kpiKey="pcds_received"[^\n]*String\(d\.closed_count \?\? 0\), `\$\{d\.closed_count \?\? 0\} of \$\{d\.total_projects \?\? 0\} projects`/.test(s),
    "value closed_count, sub \"N of M projects\" (the figure the narration checks)");
});
check("Payments Made: no simulation switch left; both cards open their window", () => {
  for (const f of [A, "src/InvestmentsTab.jsx", "src/PaymentsWindow.jsx"]) assert.ok(!src(f).includes("IN_SIM"), `${f}: IN_SIM`);
  const s = src(A);
  assert.ok(s.includes('onCardClick={() => setPayOpen(true)} opens="View payments" opensRef={payCtaRef}'), "CAPEX card opens");
  assert.ok(s.includes("{payOpen && (\n        <CapexPaymentsWindow"), "CAPEX window");
  const inv = src("src/InvestmentsTab.jsx");
  assert.ok(/\{ label: "Payments Made", value: payFailed/.test(inv), "the sixth investments card");
  assert.ok(src("src/PaymentsWindow.jsx").includes('data-pay="window"'), "the window's hook");
});

check("WelcomeEmail.jsx: no simulation branch", () => {
  const s = src("src/WelcomeEmail.jsx");
  for (const bad of ["IN_SIM", "__PMO_SIM__", "sim/files", "simulation.example"]) assert.ok(!s.includes(bad), bad);
  assert.ok(s.includes('const PORTAL = "https://pmoriphah.github.io/riphah-pmo-portal/";'));
  assert.ok(s.includes('new URL(import.meta.env.BASE_URL || "/", window.location.origin).href'));
});
check("AskPanel.jsx: portal starters only", () => {
  const s = src("src/AskPanel.jsx");
  assert.ok(!s.includes("__PMO_SIM__"));
  assert.ok(!s.includes("starters()"));
  // The tour's own question leads the list for guests and managers only; the Simulation is always the PMO.
  assert.match(s, /\{\(isPM \? PM_STARTERS\.filter\([^\n]*\) : \[\.\.\.\(TOURS_ON && tourRole \? PM_STARTERS\.slice\(0, 1\) : \[\]\), \.\.\.\(AI_ON \? AI_STARTERS : STARTERS\)\]\)\.map\(/);
  assert.match(s, /const tourRole = [^;\n]*(guest|project_manager)[^;\n]*;/);
});
check("fictional assets removed, fonts kept", () => {
  for (const p of ["src/sim/data", "public/sim/files", "scripts/sim/gen.mjs", "scripts/sim/assets.mjs"])
    assert.ok(!fs.existsSync(path.join(REPO, p)), `${p} still exists`);
  assert.ok(fs.existsSync(path.join(REPO, "public/sim/fonts/fonts.css")), "public/sim/fonts/fonts.css missing");
});

// Not a failure here (other streams own these files), but reported: code still pointing at removed files.
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : /\.(m?js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []) : [];
const stale = [...walk(path.join(REPO, "src")), ...walk(path.join(REPO, "scripts/sim"))]
  .filter((f) => !f.endsWith("hooks.test.mjs"))
  .filter((f) => /(from\s+|import\()\s*["'`][^"'`]*(\.\/data\/|sim\/data\/)|path\.join\([^)]*src\/sim\/data/.test(fs.readFileSync(f, "utf8")))
  .map((f) => path.relative(REPO, f));

if (stale.length) console.log(`WARN still importing src/sim/data: ${stale.join(", ")}`);
if (failures.length) {
  for (const f of failures) console.log("FAIL", f);
  console.log(`${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`PASS hooks.test.mjs: ${passed} checks`);
