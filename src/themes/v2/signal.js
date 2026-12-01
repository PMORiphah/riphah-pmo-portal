// Signal (Version 2.0, preview only). A generic Swiss-school operations board: anthracite signage, signal-yellow
// wayfinding, flat graphic cards under a black sign-header bar, a departure-board head on the Projects register and a
// quiet split-flap PKT time. Grey by default, colour by exception: overdue and at-risk figures are the loudest things
// on screen, and interaction (links, selection, focus) is signage blue. No clock dial, no second hand, no railway
// clock: a station board only. Nothing here runs until the builder is called (R1): the production bundle, which drops
// V2, carries none of it.
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

// The PKT time on the hero's .pmo-scan layer (--sig-time), aligned to the minute. Runs outside pointer()/once(), so it
// also updates under reduced motion (without the flip).
function sigClock(calm) {
  let fmt;
  try { fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  catch { return; }
  let el = null, val = "", t1 = 0, t2 = 0, raf = 0;
  const now = () => `'PKT ${fmt.format(new Date())}'`;
  const apply = (flip) => {
    const cur = document.querySelector("[data-tour='hero'] > .pmo-scan");
    if (!cur) { el = null; return; }
    const v = now();
    if (cur !== el) { el = cur; val = v; cur.style.setProperty("--sig-time", v); return; }
    if (v === val) return;
    val = v; cur.style.setProperty("--sig-time", v);
    if (flip && !calm) { cur.setAttribute("data-flip", ""); setTimeout(() => cur.removeAttribute("data-flip"), 400); }
  };
  const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = 0; };
  const sync = () => {
    stop(); apply(true);
    const d = new Date(); const ms = 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 30;
    t1 = setTimeout(() => { apply(true); t2 = setInterval(() => apply(true), 60000); }, ms);
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else sync(); });
  // the hero remounts when the dashboard is opened again: put the time back on the new layer
  const mo = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!el || !el.isConnected || !document.contains(el)) apply(false); else if (document.querySelector("[data-tour='hero'] > .pmo-scan") !== el) apply(false); }); });
  const start = () => { mo.observe(document.body, { childList: true, subtree: true }); sync(); };
  if (document.body) start(); else addEventListener("DOMContentLoaded", start, { once: true });
}

export default function signal() {
  if (cache) return cache;
  const K = "signal", H = `html[data-theme="${K}"]`;
  // palette
  const INK = "#111111", INK2 = "#2A2A2A", MUTED = "#4F4F4F", DIM = "#5E5E5E";
  const ANTH = "#1F1F1F", Y = "#FFD100", YT = "#7A5D00", BLUE = "#0A5BC4", BLUE2 = "#084CA6";
  const PAGE = "#F2F2F0", LINE = "#E2E2DE", RED = "#EB0000";
  const FONT = "'Signal Dot', 'Overpass', 'Inter', sans-serif", MONO = "'Overpass Mono', ui-monospace, monospace";
  // pictograms: a thick-stroke directional arrow (signage, never a logo)
  const arrow = (c, w = 2.6) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'><path d='M1 6H10M6.2 2L10.2 6L6.2 10' fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='square' stroke-linejoin='miter'/></svg>`);
  const ARROW_PLATE = arrow(INK);
  // the wayfinding band: 120 x 10, signal yellow, a black arrow running right
  const BAND = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='10' viewBox='0 0 120 10'><rect width='120' height='10' fill='${Y}'/><path d='M92 5H111M106.5 1.2L110.8 5L106.5 8.8' fill='none' stroke='${INK}' stroke-width='2.2' stroke-linecap='square'/></svg>`);
  // the big arrow pictogram at the foot of the sidebar (white 4 %)
  const BIG_ARROW = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'><path d='M40 180L170 50M80 50H170V140' fill='none' stroke='#fff' stroke-opacity='.045' stroke-width='26' stroke-linecap='square' stroke-linejoin='miter'/></svg>`);
  const SEAMS = "repeating-linear-gradient(180deg, transparent 0 131px, rgba(255,255,255,.05) 131px 132px)";
  const SH = "inset 0 3px 0 #111111, 0 0 0 1px rgba(17,17,17,.09)";
  const SH_LG = "inset 0 3px 0 #111111, 0 0 0 1px rgba(17,17,17,.10), 0 18px 40px -20px rgba(0,0,0,.35)";
  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"].map((k) => `${H} [data-kpi="${k}"] > div.pmo-near`).join(", ");

  cache = {
    key: K, name: "Signal", mode: "light", group: "2.0",
    blurb: "An operations board: anthracite signage, signal-yellow wayfinding, a departure-board register and a split-flap PKT time.",
    swatch: { side: ANTH, page: PAGE, hero: "#FFFFFF", accent: Y, line: BLUE },
    fonts: [
      font("Overpass", "v2/signal-overpass.woff2", "100 900"),
      font("Overpass Mono", "v2/signal-overpassmono.woff2", "300 700"),
    ],
    font: { display: FONT, mono: MONO },
    type: {
      display: { fontWeight: 700, letterSpacing: "-0.01em" },
      h1: { fontWeight: 700, letterSpacing: "-0.01em" },
      h2: { fontWeight: 700, letterSpacing: "-0.01em" },
      label: { fontFamily: "'Signal Dot', 'Overpass', sans-serif", fontWeight: 700, fontSize: 10.5, letterSpacing: "0.06em" },
      metricXL: { fontFamily: "'Signal Dot', 'Overpass', sans-serif", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: "'Signal Dot', 'Overpass', sans-serif", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: "'Signal Dot', 'Overpass', sans-serif", fontWeight: 700, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      mono: { fontFamily: MONO },
    },
    r: { sm: 0, md: 2, lg: 2, xl: 4 },
    brand: { blue: BLUE, blueBright: "#2A74D4", gold: Y, goldDeep: YT, blueText: BLUE, goldText: YT },
    data: { positive: "#0F7B3E", info: BLUE, warning: Y, danger: RED, violet: "#6A3FB5", cyan: "#0B7A8F", neutral: "#8A8A86" },
    dataText: { positive: "#0F7B3E", info: BLUE, warning: YT, danger: "#C60018", violet: "#5A33A0", cyan: "#0B6A7C", neutral: MUTED },
    tokens: {
      page: PAGE, pageAlt: "#EDEDEA", surface: "#FFFFFF", surfaceRaised: "#FFFFFF", surfaceHi: "#F7F7F5",
      surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: "linear-gradient(180deg, #1F1F1F, #161616)",
      sidebarFg: "#E9E9E6", sidebarFgSoft: "#BDBDB8", sidebarFgOn: INK, sidebarName: "#FFFFFF",
      sidebarBorder: "rgba(255,255,255,.08)", sidebarHover: "rgba(255,255,255,.06)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#FFFFFFF7",
      border: "#11111118", borderStrong: INK, borderAccent: "#0A5BC466",
      text: INK, textSoft: INK2, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: "#11111130", inputFocus: BLUE,
      rowAlt: "transparent", rowHover: PAGE, rowActive: "#E8E8E5",
      shadowSm: "0 0 #0000", shadow: SH, shadowLg: SH_LG,
      glowSoft: (c) => `inset 0 3px 0 #111111, 0 0 0 1.5px ${c}`,
      glowRingHover: (c) => `inset 0 3px 0 #111111, 0 0 0 2px ${c}`,
      wash: "1A", washStrong: "2C", badge: "22", ring: "66", glow: "30",
      goldText: YT, cursorLight: "transparent", cursorLightHero: "transparent",
      ambient: "none",
      hero: "#FFFFFF", heroBorder: "#11111118",
      heroFg: INK, heroFgSoft: INK2, heroFgMuted: MUTED, heroFgDim: DIM,
      heroDivider: "#11111120", heroAccent: INK,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: BLUE, blueBright: BLUE2, gold: Y,
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: Y, navShadow: "none", navOn: INK,
      rail: INK, railGlow: "none", tile: "transparent", icon: INK, hoverIcon: Y, hoverTile: "transparent",
      tabOn: Y,
      tabArt: `background: linear-gradient(${Y}, ${Y}) top / 100% 2px no-repeat, ${ANTH};`,
    }) + `
/* Overpass's middle dot sits tight against the next word ("PMO ·FY"); the shared Inter Tight file supplies just that mark */
@font-face { font-family: 'Signal Dot'; src: url(${import.meta.env.BASE_URL}themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+00B7; }
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} table { font-variant-numeric: tabular-nums; }

/* ── sidebar: signage panels (seams every 132 px), a big arrow pictogram at the foot ── */
${H} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${H} [data-sidebar]::before { background: ${BIG_ARROW} right -46px bottom 196px / 220px 220px no-repeat, ${SEAMS}; }
/* the wayfinding marker: a 3 px yellow bar on the left edge follows the pointer */
${H} [data-sidebar]::after { inset: 0 auto auto 0; width: 3px; height: 28px; background: ${Y};
  translate: 0 calc(var(--sy, 120px) - 14px); opacity: 0; transition: opacity .15s ease; }
${H} [data-sidebar][data-near]::after { opacity: 1; }
/* a 4 px yellow bar under the crest block, on its rule; it extends from the left on arrival */
${H} [data-sidebar] > [data-tour="brand"]::after { content: ""; position: absolute; left: 16px; bottom: -2px; width: 40px; height: 4px;
  background: ${Y}; pointer-events: none; transform-origin: left center; }
${H}[data-arrive] [data-sidebar] > [data-tour="brand"]::after { animation: sigExtend .6s cubic-bezier(.2,.7,.2,1) both; }
@keyframes sigExtend { from { transform: scale(0, 1) } to { transform: scale(1, 1) } }
/* the active row: a yellow plate with a small arrow pictogram */
${H} [data-sidebar] [data-nav] { border-radius: 2px !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] { background: ${ARROW_PLATE} right 10px center / 12px 12px no-repeat, ${Y} !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { display: none !important; }
/* the collapsed rail: the plate stays, the arrow would sit on the icon */
${H} [data-sidebar] [data-nav][aria-current="page"][style*="justify-content: center"] { background: ${Y} !important; }
/* the collapsed crest is an opaque image (light lines on black, no alpha), which the white-crest filter turns into a
   white square: grey it and screen it onto the anthracite instead, so its black ground drops out and the lines show */
${H} [data-sidebar] [data-tour="brand"] img[alt="Riphah"] { filter: grayscale(1) contrast(2.4) !important; mix-blend-mode: screen; opacity: 1 !important; }
${H} [data-sidebar] [data-nav] > div + span { font-family: ${FONT}; font-weight: 600; letter-spacing: .005em; }
${H} [data-sidebar] [data-nav][aria-current="page"] > div + span { font-weight: 700; }
${H} [data-sidebar] .pmo-ico-glow, ${H} #pmo-bottom-tabs .pmo-ico-glow { filter: none !important; animation: none !important; }
/* yellow only on the Administration label and the brand label */
${H} [data-sidebar] nav > div:not([data-nav]) > span, ${H} [data-tour="brand"] div[style*="letter-spacing"] { color: ${Y} !important; }
/* the account card sits on solid anthracite (the seams stop above it); the notification note is opaque */
${H} [data-sidebar] > [data-tour="account-tools"] { background: #161616; position: relative; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; background: #242424 !important; color: #BDBDB8 !important; border-radius: 2px !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] b, ${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] strong { color: #E9E9E6; }
/* R10: avatar, role, badges, dashes */
${H} [data-tour="account-tools"] > div > div:first-child { background: ${Y} !important; color: ${INK} !important; box-shadow: none !important; border-radius: 2px !important; }
${H} [data-role-label] { background: ${Y} !important; color: ${INK} !important; border-radius: 2px !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${INK} !important; color: ${Y} !important; box-shadow: inset 0 0 0 1px rgba(255,209,0,.55) !important; border-radius: 2px !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${Y} !important; color: ${INK} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${Y} !important; opacity: 1 !important; }

/* ── top bar: white, one hairline ── */
${H} [data-topbar] { border-bottom: 1px solid #11111118 !important; box-shadow: none !important; }
${H} [data-tour="page-title"] { font-family: ${FONT}; font-weight: 800; letter-spacing: -0.015em; }
${H} .pmo-verdict, ${H} [data-tour="detail-hero"] h2 { font-family: ${FONT}; font-weight: 750; letter-spacing: -0.02em; }

/* ── phone tab bar: anthracite, a 2 px yellow rule, the active tab in yellow ── */
${H} #pmo-bottom-tabs { border-top: 0 !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { display: none !important; }

/* ── the dashboard hero: a 4 px black rule, the wayfinding band top-right, the split-flap time bottom-right ── */
${H} [data-tour="hero"] { box-shadow: inset 0 4px 0 ${INK} !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding-bottom: 42px !important; } }
${H} [data-tour="hero"] > .pmo-scan { background: ${BAND} right 0 top 4px / 120px 10px no-repeat; }
${H} [data-tour="hero"] > .pmo-scan::before { display: none; }
${H} [data-tour="hero"] > .pmo-scan::after { content: var(--sig-time, ""); inset: auto 16px 8px auto; height: auto;
  font: 600 11px/16px 'Overpass Mono', ui-monospace, monospace; letter-spacing: .12em; color: ${Y}; white-space: pre;
  padding: 2px 3px 2px 4px; border-radius: 2px; background-color: transparent;
  background-image: linear-gradient(transparent 7.5px, rgba(0,0,0,.75) 7.5px 8.5px, transparent 8.5px),
    linear-gradient(rgba(255,255,255,.07) 0 50%, transparent 50%),
    repeating-linear-gradient(90deg, ${ANTH} 0 calc(1ch + .12em - 1px), #0B0B0B calc(1ch + .12em - 1px) calc(1ch + .12em)),
    linear-gradient(#0B0B0B, #0B0B0B);
  background-origin: content-box, content-box, content-box, border-box; background-clip: content-box, content-box, content-box, border-box;
  transform-origin: 50% 50%; will-change: auto; }
${H} [data-tour="hero"] > .pmo-scan[data-flip]::after, ${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { animation: sigFlip .38s cubic-bezier(.3,.7,.3,1) both; }
@keyframes sigFlip { from { transform: scale(1, .15) } to { transform: scale(1, 1) } }
/* the verdict: no halo, no breathing; its dot is a flat disc with a black ring */
${H} .pmo-verdict::before { display: none; }
${H} .pmo-verdict-dot::after { animation: none !important; opacity: 0 !important; }
${H} .pmo-verdict-dot { box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 3.5px ${INK}; }
${H} .pmo-hot .pmo-verdict-dot { animation: none !important; }

/* ── the moment: board update. The time flips in and every card's sign header is drawn in ── */
${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 6px; background: #FFFFFF; border-radius: inherit; pointer-events: none; z-index: 2;
  transform-origin: right center; animation: sigBeat .7s cubic-bezier(.65,0,.35,1) .25s both; }
${[2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${n}) > div::after, ${H}[data-moment] [data-tour="health-cards"] > div:nth-child(${n}) > div::after { animation-delay: ${250 + (n - 1) * 50}ms; }`).join("\n")}
@keyframes sigBeat { from { transform: scale(1, 1) } to { transform: scale(0, 1) } }

/* ── projects strip and project header: the band and arrow, a black top rule ── */
${H} [data-tour="projects-hero"] { box-shadow: inset 0 4px 0 ${INK} !important; }
${H} [data-tour="projects-hero"]::before { background: ${BAND} right 0 top 4px / 120px 10px no-repeat; border-radius: inherit; }
${H} div:has(> [data-tour="detail-hero"])::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${BAND} right 0 top 4px / 84px 10px no-repeat, linear-gradient(${INK}, ${INK}) 0 0 / 100% 4px no-repeat; }
${H} div:has(> [data-tour="detail-hero"]) > * { position: relative; }

/* ── cards: flat white sign panels; featured cards carry a yellow band under the black header ── */
${CARD}, ${H} [data-kpi] > div.pmo-near { background-image: none !important; background-color: #FFFFFF !important; }
${FEAT} { background: linear-gradient(${Y}, ${Y}) 0 3px / 100% 3px no-repeat !important; background-color: #FFFFFF !important; }
/* the card's status hairline sits under the sign header (or is the yellow band itself on featured cards) */
${H} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] { top: 3px !important; height: 3px !important; opacity: 1 !important; background-size: 1000% 100% !important; background-repeat: no-repeat !important; }
${FEAT.split(", ").map((s) => `${s} > div[style*="height: 2px"][style*="top: 0px"]`).join(", ")} { display: none !important; }
${H} [data-kpi] [style*="opacity: 0.55"] { opacity: 1 !important; }
/* stat tiles (Cashflows and others): the same flat sign panel */
${H} .pmo-in[style*="--near-light"] { background-image: none !important; background-color: #FFFFFF !important; }
${H} .pmo-in[style*="--near-light"] > div[style*="height: 2px"][style*="top: 0px"] { top: 3px !important; height: 3px !important; opacity: 1 !important; background-size: 1000% 100% !important; background-repeat: no-repeat !important; }
/* yellow is a fill, never ink on white: yellow icons become black pictograms on a solid yellow plate, yellow text
   takes the dark signal-yellow text colour, yellow sparklines are drawn in black over their yellow wash */
${H} .pmo-world svg[stroke="#FFD100"] { stroke: ${INK} !important; }
${H} .pmo-world div[style*="height: 2"]:has(> svg[stroke="#FFD100"]) { background: ${Y} !important; border-color: ${Y} !important; }
${H} .pmo-world [style*=" color: rgb(255, 209, 0)"], ${H} .pmo-world [style^="color: rgb(255, 209, 0)"] { color: ${YT} !important; }
${H} .pmo-world [data-kpi] path[stroke="#FFD100"] { stroke: ${INK} !important; }
/* the edit pencil waits at the card's foot, so the labels get the width ("SU REQUESTED" no longer clips, phones included) */
${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
@media (max-width: 719px) { ${H} [data-kpi] button[aria-label^="Edit"] { right: 4px; bottom: 2px; background: transparent !important; border-color: transparent !important; } }
/* tabs: a yellow lead and a black indicator; the active tab's icon in black */
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(90deg, ${Y} 0 24px, ${INK} 24px) !important; height: 3px !important; border-radius: 0 !important; box-shadow: none !important; bottom: -1px !important; }
${H} [data-tour="tab-strip"] [data-tab][style*="font-weight: 700"] svg { color: ${INK} !important; stroke: ${INK} !important; }
${H} [data-tour="tab-strip"] [data-tab] { font-family: ${FONT} !important; }
/* status chips: squared signage tags */
${H} span[style*="border-radius: 999px"][style*="line-height: 1.5"] { border-radius: 2px !important; }
/* floating panels: white with the sign header */
${H} [role="tooltip"] { box-shadow: ${SH_LG} !important; border-radius: 2px !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${INK} !important; border-radius: 2px !important; box-shadow: 0 12px 28px -16px rgba(0,0,0,.4) !important; }

/* ── tables: the Projects register head is the departure board; every other table a white sign head ── */
${H} table thead th { background: #FFFFFF !important; color: ${INK} !important; box-shadow: inset 0 3px 0 ${INK}, inset 0 -1px 0 #11111130 !important; }
${H} [data-tour="projects-thead"] th { background: ${ANTH} !important; color: ${Y} !important; box-shadow: inset 0 -1px 0 #000 !important;
  font-family: ${FONT} !important; font-weight: 700 !important; font-size: 11px !important; line-height: 1.2 !important; padding-top: 9.5px !important; padding-bottom: 7.5px !important; letter-spacing: .06em !important; text-transform: uppercase; }
${H} [data-tour="projects-thead"] th span { color: ${Y} !important; }
${H} table tbody td { border-bottom-color: ${LINE} !important; }
${H} table tbody tr:hover > td { background-color: ${PAGE}; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 3px 0 0 ${INK} !important; }

/* ── charts: flat signage ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: #11111112 !important; stroke-dasharray: none !important; }
${H} .recharts-cartesian-grid-vertical { display: none; }
${H} .recharts-yAxis .recharts-cartesian-axis-line { display: none; }
${H} .recharts-xAxis .recharts-cartesian-axis-line { stroke: ${INK} !important; stroke-width: 1.5px; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-family: ${FONT}; font-size: 10.5px; font-variant-numeric: tabular-nums; }
${H} .recharts-bar-rectangle path { stroke: #11111166; stroke-width: 1px; }
${H} #pmoActualFill stop { stop-opacity: .14; }
${H} #cfCap stop, ${H} #cfPmdc stop, ${H} [id^="pmoSlice"] stop, ${H} [id^="pmoShare"] stop { stop-opacity: 1; }
${H} .recharts-sector { stroke: #FFFFFF; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(17,17,17,.05); stroke: rgba(17,17,17,.35); }
${H} .recharts-reference-line line { stroke: ${INK} !important; }

/* ── phones: the flap at the foot of the stacked hero; no marker ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] > .pmo-scan::after { right: 12px; bottom: 10px; }
  ${H} [data-tour="projects-hero"]::before { background-size: 72px 7px; }
}
/* ── review fixes ── */
/* the collapse control: a small black sign tab with a yellow chevron (it was a white disc with a near-white chevron) */
${H} button[aria-label="Collapse sidebar"], ${H} button[aria-label="Expand sidebar"] { background: ${INK} !important; border: 1px solid rgba(255,255,255,.24) !important;
  color: ${Y} !important; box-shadow: 0 0 0 2px ${PAGE} !important; border-radius: 2px !important; }
/* the collapsed rail: the active plate is centred and full width (it was a 26 px sliver at the left), no big arrow */
${H} [data-sidebar] [data-nav][style*="justify-content: center"] { width: 48px; box-sizing: border-box; }
${H} [data-sidebar]:has([data-nav][style*="justify-content: center"])::before { background: ${SEAMS}; }
/* pictograms: every icon tile is a sign. Black with a white pictogram by default, yellow with black for the gold
   roles, red with white for danger: grey and black by default, colour by exception */
${H} .pmo-world div[style^="width: 2"][style*="height: 2"][style*="justify-content: center"]:has(> svg[stroke^="#"]) { background: ${INK} !important; border-color: ${INK} !important; }
${H} .pmo-world div[style^="width: 2"][style*="height: 2"][style*="justify-content: center"] > svg[stroke^="#"] { stroke: #FFFFFF !important; }
${H} .pmo-world div[style^="width: 2"][style*="height: 2"][style*="justify-content: center"]:has(> svg[stroke="#FFD100"]) { background: ${Y} !important; border-color: ${Y} !important; }
${H} .pmo-world div[style^="width: 2"][style*="height: 2"][style*="justify-content: center"] > svg[stroke="#FFD100"] { stroke: ${INK} !important; }
${H} .pmo-world div[style^="width: 2"][style*="height: 2"][style*="justify-content: center"]:has(> svg[stroke="#EB0000"]) { background: ${RED} !important; border-color: ${RED} !important; }
/* flat signage: bars and panels lose the Original's fades (the solid end colour fills the bar) */
${H} .pmo-world div[style*="linear-gradient(90deg, rgba("][style*="), rgb("] { background-size: 100000% 100% !important; background-position: 100% 0 !important; }
${H} .pmo-world div[style*="linear-gradient(rgb("][style*=", 0.8))"] { background-size: 100% 100000% !important; background-position: 0 0 !important; }
${H} .pmo-world div[style*="linear-gradient(158deg, rgb(255, 255, 255) 0%"]:not([data-kpi] > div) { background-image: none !important; background-color: #FFFFFF !important; }
${H} [data-kpi] svg linearGradient stop { stop-opacity: .12; }
${H} #pmoPlannedFill stop { stop-opacity: .05; }
/* the active tab is a white sign tab on the grey page (no blue wash) */
${H} [data-tour="tab-strip"] [data-tab][style*="linear-gradient"] { background: #FFFFFF !important; }
/* the Cashflows legend: the bar swatches were invisible (a gradient stroke on a flat line) */
${H} .recharts-legend-icon[stroke="url(#cfCap)"] { stroke: ${BLUE}; }
${H} .recharts-legend-icon[stroke="url(#cfPmdc)"] { stroke: ${Y}; }
/* the row hover's "Open" fade matches the hover tint (it was a white block), and the chip is a squared tag */
${H} tbody span[aria-hidden="true"][style*="linear-gradient(90deg, transparent, rgb(255, 255, 255) 55%)"] { background: linear-gradient(90deg, transparent, ${PAGE} 55%) !important; }
${H} tbody span.pmo-rise { border-radius: 2px !important; }
/* the risk scale's literal colours read at ~2:1 on white: as ink they take signage-dark versions (the fills stay) */
${[["216, 176, 74", YT], ["232, 166, 60", "#9A4A00"], ["34, 196, 168", "#0B6A5C"], ["229, 72, 77", "#C60018"]].map(([c, t]) => `${H} .pmo-world [style^="color: rgb(${c})"], ${H} .pmo-world [style*=" color: rgb(${c})"] { color: ${t} !important; }`).join("\n")}
/* the Risk Register's navy action button joins the signage blue of every other primary button */
${H} .pmo-world button[style*="background: rgb(24, 80, 120)"] { background: ${BLUE} !important; border-color: ${BLUE} !important; }
/* timeline bars: squared, and the yellow (review) bar gets an edge that shows on white */
${H} .pmo-world div[style*="height: 15px; border-radius: 4px"] { border-radius: 1px !important; }
${H} .pmo-world div[style*="border: 1px solid rgba(255, 209, 0, 0.6)"] { border-color: #C9A200 !important; background-color: rgba(255,209,0,.34) !important; }
/* the PCR card's round icon disc becomes a yellow sign */
${H} .pmo-world div[style*="border-radius: 50%"]:has(> svg[stroke="#7A5D00"]) { background: ${Y} !important; border-color: ${Y} !important; border-radius: 2px !important; }
${H} .pmo-world div[style*="border-radius: 50%"] > svg[stroke="#7A5D00"] { stroke: ${INK} !important; }
/* person avatars: a flat yellow sign with a black initial (it was a white initial on a gold gradient disc, ~1.3:1) */
${H} .pmo-world div[style*="border-radius: 50%"][style*="linear-gradient(135deg, rgb(255, 209, 0)"] { background: ${Y} !important; color: ${INK} !important; border-radius: 2px !important; }
/* the Original's soft decorative glows behind panels have no place on flat signage */
${H} .pmo-world div[style^="position: absolute"][style*="border-radius: 50%"][style*="radial-gradient(circle"] { display: none !important; }
/* scrollbars: a graphite bar, squared */
${H} .pmo-scroll::-webkit-scrollbar-thumb { background: rgba(17,17,17,.26) !important; background-clip: content-box !important; border-radius: 0 !important; }
${H} .pmo-scroll::-webkit-scrollbar-thumb:hover { background: rgba(17,17,17,.5) !important; background-clip: content-box !important; }

/* ── reduced motion: the still pose (R8) ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; transform: none; }
${H}[data-calm] [data-sidebar] > [data-tour="brand"]::after { animation: none; transform: none; }
${H}[data-calm] [data-sidebar]::after { display: none; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { animation: none; content: none; }
`,
    live(o) { live(o, 1600, 600); sigClock(o && o.calm); },
  };
  return cache;
}
