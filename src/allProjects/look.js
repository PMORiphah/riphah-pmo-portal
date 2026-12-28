// How the list of All Projects looks and moves: one colour per SAP figure, glass tubes, the bar that docks at the top.
// Only transform and opacity ever move, and only on rows in view; reduced motion shows everything finished.
import { BRAND, DATA, MOTION, STEP } from "../theme.js";
import { fmtM, goldText } from "../ds.jsx";

export const HUE = { budget: STEP.df, released: STEP.released, spent: DATA.positive, ordered: DATA.warning, left: BRAND.blueBright, over: DATA.danger };
export const TONE = { good: DATA.positive, warn: DATA.warning, bad: DATA.danger, low: DATA.info, done: DATA.info, none: DATA.neutral };
export const M = (v) => (v ? fmtM(v) : "0");
/** Figures stand in line, in every look: Imperial's face writes them old-style unless it is told. */
export const LINING = "lining-nums tabular-nums", NUM = { fontVariantNumeric: LINING, whiteSpace: "nowrap" };
/** One of several: gold when chosen. */
export const chosen = (T, on, ground = T.inputBg) => (on ? { color: goldText(T), background: `${T.gold}26`, border: `1px solid ${T.gold}` } : { color: T.textSoft, background: ground, border: `1px solid ${T.borderStrong}` });
/** The row under the pointer in a light look: the look's own tint, half as strong again, laid on the paper as one solid colour. */
export const hovered = (T) => {
  const [r, g, b, a] = T.rowHover.match(/[\d.]+/g).map(Number), paper = [1, 3, 5].map((i) => parseInt(T.surface.slice(i, i + 2), 16)), k = Math.min(1, a * 1.5);
  return `rgb(${[r, g, b].map((v, i) => Math.round(v * k + paper[i] * (1 - k))).join(",")})`;
};

/** The page's colours for the styles below. */
export const vars = (T, gut) => ({
  "--all-gut": `${gut}px`, "--all-ground": T.surface, "--all-line": T.border, "--all-line2": T.borderStrong, "--all-focus": T.inputFocus, "--all-gold": T.gold, "--all-text": T.text,
  "--all-lit": `${T.gold}${T.mode === "dark" ? "12" : "26"}`, "--all-cast": T.mode === "dark" ? "rgba(0,0,0,.34)" : "rgba(16,42,71,.11)", "--all-glass": T.mode === "dark" ? "rgba(255,255,255,.08)" : "rgba(16,42,71,.09)", "--all-rim": T.mode === "dark" ? "rgba(0,0,0,.5)" : "rgba(16,42,71,.26)",
});

/** The ground of one project's glass in the Original look; a living theme brings its own surface. */
export const GROUND = {
  light: "linear-gradient(180deg, #FFFFFF 0%, #FBFCFE 46%, #EFF4FA 100%)",
  dark: "radial-gradient(70% 70% at 20% 34%, rgba(43,140,200,.10), transparent 62%), radial-gradient(60% 60% at 92% 40%, rgba(139,124,226,.08), transparent 60%), linear-gradient(180deg, #0E2140 0%, #0A182F 48%, #081325 100%)",
};
/** Colours of the benefits a project is meant to bring, as on Benefits Realization. */
export const ROSE = "#F472B6";

/** While this page is open the assistant waits half behind the right edge, in the page's own margin, and leans in when it is pointed at:
 *  the figures here run up to that margin. Set on the root element, because the assistant stands outside the page. */
export function besideTheEdge() {
  const root = document.documentElement; root.setAttribute("data-all-page", "");
  return () => root.removeAttribute("data-all-page");
}

const CSS = `
html[data-all-page] [data-assistant-dock] { transform:translateX(109px) !important; transition:transform .45s cubic-bezier(.22,.8,.3,1) !important; }
html[data-all-page] [data-assistant-dock] > button { transform:scale(.52) !important; }
html[data-all-page] [data-assistant-dock]:is(:hover, :focus-within) { transform:translateX(82px) !important; }
html[data-all-page] [data-assistant-dock]:is(:hover, :focus-within) > button { transform:scale(.7) !important; }
@media (max-width:1023px) {
  html[data-all-page] [data-assistant-dock], html[data-all-page] [data-assistant-dock]:is(:hover, :focus-within) { transform:translateX(50px) !important; }
  html[data-all-page] [data-assistant-dock] > button, html[data-all-page] [data-assistant-dock]:is(:hover, :focus-within) > button { transform:scale(.74) !important; }
}
[data-all-project] [data-all-hero] { animation:none; }
/* the glow behind the page drifts as one scrolls, and would show its lower edge above the foot of this page */
html[data-all-page] .pmo-aurora { transform:none; }

@keyframes allTick { from { opacity:.15; transform:translateY(5px); } }
@keyframes allSheen { 0%,62% { transform:translateX(-110%); } 100% { transform:translateX(110%); } }
@keyframes allWas { 0%,45% { opacity:1; } 100% { opacity:0; } }
.all-tick { display:inline-block; animation:allTick .34s cubic-bezier(.2,.8,.3,1); }

.all-bar { position:sticky; top:0; z-index:6; container-type:inline-size; }
.all-bar::before { content:""; position:absolute; z-index:-1; inset:0 calc(-1 * var(--all-gut)); background:var(--all-ground); border-bottom:1px solid var(--all-line2);
  box-shadow:0 14px 26px -20px rgba(0,0,0,.6); opacity:0; pointer-events:none; transition:opacity .16s ease; }
.all-bar[data-docked]::before { opacity:1; }
.all-search input { font-size:14px !important; }
[data-all-scroll] .all-bar .all-search input:focus { outline:none !important; box-shadow:none !important; }
@media (max-width:1023px) { .all-search input { font-size:16px !important; } }
.all-bar:not([data-docked]) .all-rest { display:none; }
@container (max-width:1180px) { .all-long { display:none; } }
@container (max-width:1000px) { .all-orgs small { display:none; } }
@container (max-width:820px) { .all-search { flex-basis:100% !important; } }

.all-tube { position:relative; display:block; height:var(--h, 12px); border-radius:99px; overflow:hidden; background:var(--all-glass); box-shadow:inset 0 0 0 1px var(--all-line2), inset 0 1px 3px var(--all-rim); }
.all-fill { position:absolute; inset:0; transform:scaleX(0); transform-origin:0 50%; }
.all-fill > i { position:absolute; top:0; bottom:0; background-image:linear-gradient(180deg, rgba(255,255,255,.34), rgba(255,255,255,.06) 42%, rgba(0,0,0,.16)); }
.all-fill > i + i { box-shadow:-1.5px 0 0 var(--all-ground); }
.all-fill > .all-past { background-image:repeating-linear-gradient(118deg, rgba(255,255,255,.30) 0 3px, transparent 3px 7px), linear-gradient(180deg, rgba(255,255,255,.26), rgba(0,0,0,.14)); }
.all-tube::before { content:""; position:absolute; z-index:1; left:5px; right:5px; top:1.5px; height:32%; border-radius:99px; background:linear-gradient(180deg, rgba(255,255,255,.62), rgba(255,255,255,.08)); opacity:.75; }
.all-tube::after { content:""; position:absolute; z-index:1; inset:0; background:linear-gradient(100deg, transparent 38%, rgba(255,255,255,.55) 50%, transparent 62%); transform:translateX(-110%); }
[data-in] .all-fill { transform:none; transition:transform .85s cubic-bezier(.16,1,.3,1) var(--d, 0ms); }
.all-mark { position:absolute; top:-3px; bottom:-3px; width:2px; margin-right:-1px; border-radius:2px; background:var(--all-text); opacity:0; }
[data-in] .all-mark { opacity:1; transition:opacity .3s ease calc(var(--d, 0ms) + .55s); }
[data-in] .all-tube::after { animation:allSheen 7.5s cubic-bezier(.4,0,.3,1) var(--k, 0s) infinite; }
.all-grow { transform:scaleX(0); transform-origin:0 50%; }
[data-in] .all-grow { transform:none; transition:transform .8s cubic-bezier(.16,1,.3,1) var(--d, 0ms); }

.all-glow { opacity:0; transform:scale(.7); }
[data-in] .all-glow { opacity:1; transform:none; transition:opacity .5s ease var(--d, 0ms), transform .5s cubic-bezier(.16,1,.3,1) var(--d, 0ms); }

.all-sort { display:inline-flex; vertical-align:middle; align-items:center; gap:4px; margin:-4px -6px; padding:4px 6px; border:0; border-radius:6px; background:none; color:inherit; font:inherit; letter-spacing:inherit; text-transform:inherit; white-space:nowrap; cursor:pointer; }
.all-sort svg { opacity:0; transition:opacity ${MOTION.fast}; }
.all-sort:hover svg { opacity:.55; } .all-sort[data-on] svg { opacity:1; }
.all-sort:hover, .all-sort[data-on] { color:var(--all-text) !important; }
.all-go { position:absolute; right:7px; top:50%; margin-top:-8px; opacity:0; transform:translateX(-5px); transition:opacity ${MOTION.fast}, transform ${MOTION.fast}; }
.ds-tr:hover .all-go, .ds-tr:focus-within .all-go { opacity:1; transform:none; }
.ds-tr:focus-visible { outline:2px solid var(--all-focus); outline-offset:-2px; }
/* the project one comes back from glows for a moment. In a table the light lies on the cells: a row with a box of its own gets a column too many */
.all-card { position:relative; content-visibility:auto; contain-intrinsic-size:auto 196px; }
.all-card[data-was]::before, [data-tour="all-list"] .ds-tr[data-was] > td::after { content:""; position:absolute; z-index:1; inset:0; width:auto; border-radius:inherit; background:var(--all-lit); box-shadow:inset 0 0 0 2px var(--all-gold); pointer-events:none; animation:allWas 2s ease-out both; }
[data-tour="all-list"] .ds-tr[data-was] > td::after { box-shadow:inset 0 2px 0 var(--all-gold), inset 0 -2px 0 var(--all-gold); }
.ds-tr[data-was] > td { position:relative; }

.all-card { display:block; width:100%; text-align:left; font:inherit; color:inherit; cursor:pointer; transition:transform ${MOTION.fast}, border-color ${MOTION.fast}; }
.all-card:active { transform:scale(.985); }
@media (hover:hover) { .all-card:hover { transform:translateY(-2px); border-color:var(--all-line2) !important; } }
.all-pick { transition:background ${MOTION.fast}, border-color ${MOTION.fast}, color ${MOTION.fast}; }
@media (hover:hover) { .all-pick:not([aria-pressed="true"]):hover { border-color:var(--all-focus) !important; } }

/* one solid colour for the row under the pointer, also where a light look tints it see-through */
.all-pale tbody > .ds-tr:hover > td, .all-pale tbody > .ds-tr:focus-within > td { background:var(--ds-row-hover) !important; }
/* every SAP column: the project stays while the rest moves under it */
.all-wide .all-fix, .all-wide tbody > .ds-tr > td:first-child { position:sticky; left:0; }
.all-wide .all-fix::before, .all-wide tbody > .ds-tr > td:first-child::before { content:""; position:absolute; left:100%; top:0; bottom:-1px; width:12px; pointer-events:none; border-left:1px solid var(--all-line2); }
.all-wide[data-slid] .all-fix::before, .all-wide[data-slid] tbody > .ds-tr > td:first-child::before { background:linear-gradient(90deg, var(--all-cast), transparent); }
/* more columns to the right: the last of them fade out under a button that goes there */
.all-wide { position:relative; } .all-more { position:absolute; z-index:7; right:0; top:0; bottom:0; width:92px; display:flex; justify-content:flex-end; pointer-events:none; opacity:0; visibility:hidden; transition:opacity ${MOTION.fast}, visibility ${MOTION.fast}; background:linear-gradient(90deg, transparent, var(--all-ground) 88%); }
.all-wide[data-more] .all-more { opacity:1; visibility:visible; } .all-more > button { pointer-events:auto; }
.all-wide .ds-tr:hover, .all-wide .ds-tr:focus-within { transform:none; }

@media (prefers-reduced-motion: reduce) {
  .all-tick { animation:none; } .all-card[data-was]::before, [data-tour="all-list"] .ds-tr[data-was] > td::after { animation:none; opacity:0; }
  .all-fill, .all-grow, .all-glow, .all-mark { transform:none !important; transition:none !important; opacity:1; } .all-tube::after { display:none; }
  .all-card, .all-card:hover, .all-go { transform:none; transition:none; }
}

/* on paper: the page alone, at its full length, dark words on white; the moving pictures and the controls stay on the screen */
@media print {
  html[data-all-page] body *:not(:has([data-page="allprojects"]), [data-page="allprojects"], [data-page="allprojects"] *), [data-page="allprojects"] :is(canvas, input, nav, .all-more, .all-search, [data-all-view], [data-all-clear], [data-all-back], [data-all-more], [data-all-every], [data-all-to-ps], [data-all-excel]), [data-page="allprojects"] > :has(.years-river) { display:none !important; }
  html[data-all-page] :is(html, body, *):has([data-page="allprojects"]) { display:block !important; position:static !important; height:auto !important; min-height:0 !important; max-height:none !important; overflow:visible !important; transform:none !important; background:#fff !important; }
  html[data-all-page] { background:#fff !important; }
  [data-page="allprojects"] { display:block !important; padding:0 !important; }
  [data-page="allprojects"] :is(section, div, table, thead, tbody, tr, th, td, dl, li, button):not(.all-tube, .all-tube *) { background:transparent !important; box-shadow:none !important; }
  [data-page="allprojects"] :not(.all-tube, .all-tube *) { color:#0D1929 !important; }
  [data-page="allprojects"] * { print-color-adjust:exact; -webkit-print-color-adjust:exact; }
  [data-page="allprojects"] :is(.all-bar, .pmo-scroll, th, td) { position:static !important; max-height:none !important; overflow:visible !important; }
  [data-page="allprojects"] :is(tr, .all-card, dl > div, li) { break-inside:avoid; content-visibility:visible; } .all-bar .all-rest { display:block !important; }
  .all-fill, .all-grow { transform:none !important; }
}`;

/** Writes an element's height into a CSS variable. While it is hidden (a project covers the page) the last height stands: the page keeps its length and its place. */
export function heightVar(el, name, on) {
  const ro = new ResizeObserver(() => { if (el.offsetHeight) on.style.setProperty(name, `${el.offsetHeight}px`); });
  ro.observe(el); return () => ro.disconnect();
}

let done = false;
export function addLook() {
  if (done || typeof document === "undefined") return;
  done = true;
  const s = document.createElement("style"); s.setAttribute("data-all-look", ""); s.textContent = CSS; document.head.appendChild(s);
}
