// Monsoon (Version 2.0; schema key "signal", the round-1 key, kept so a saved choice still finds it). A rainy night seen
// through the office window: a wet avenue under amber lamps, a few cars, the Margalla hills behind, drops on the glass.
//
// The picture is one rendered plate (monsoonRoad.js, public/themes/art/monsoon-road.webp), always at the screen's own resolution.
//  - the dashboard header and the Projects strip / project header are alive (monsoonLive.js): traffic, rippling wet road, mist, rain,
//    running drops, far lightning. Reduced motion, the Simulation and a browser without WebGL2 get the still picture;
//  - every page header shows another corner of the same city as a still (blob URL in --ms-city), the sidebar a very small one;
//  - the living budget (src/living/river.js) looks out of the same window.
// Where the words stand is measured (textOn): the scene is shaded there and no light, rain or drop is drawn on them.
// Until the plate is here, or if it never comes, the panes keep their plain midnight. Nothing runs until the builder is called.
import { chrome2, font, alive, layer, livingCss, enterCss } from "./kit2.js";
import { layout, crop, drawScene, still, picture, slices, loadPlate, loadLive } from "./monsoonRoad.js";
import { live, liveFailed } from "./monsoonLive.js";

const QUINT = "cubic-bezier(.22,1,.36,1)";      // condense: ease-out-quint

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

let cache = null;

export default function signal() {
  if (cache) return cache;
  const K = "signal", H = `html[data-theme="${K}"]`;
  const PAGE = "#060F28", PANE = "#081433", SIDE = "#081433", SURF = "#0F1D3D", RAISED = "#15274F", HI = "#1C3262", FLOAT = "#122347", WELL = "#0A1630";
  const ORCH = "#7ED8F2", ORCH2 = "#B4ECFB", CY = "#FFCB6B";
  // the budget's five steps, the same five lights as the river: SU lamplight, DF blue, approved green, released aqua, paid violet. Amber only ever means waiting.
  const DFB = "#6DB3FF", APPR = "#45E39A", RELD = "#4FE6EE", PAIDV = "#B896FF";
  const TEXT = "#F6F9FF", SOFT = "#D8E2F5", MUTED = "#BCCAE6", DIM = "#A9B9DA";
  const WAIT = "#FFAE3D";
  const W = (a) => `rgba(255,255,255,${a})`, E = (a) => `rgba(150,196,255,${a})`;
  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi]:not(.ds-kcard) > div`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const GLASS = `linear-gradient(180deg, #17305F 0%, #11234A 46%, #0E1B3A 100%)`, RIM = `inset 0 1px 0 rgba(200,226,255,.22), inset 0 0 0 1px ${E(.20)}, 0 16px 28px -20px rgba(2,7,28,.7)`, RIM_HOT = `inset 0 1px 0 rgba(255,226,170,.5), inset 0 0 0 1px rgba(255,190,96,.62), 0 18px 30px -18px rgba(2,7,28,.7)`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const SANS = "'Geist','Inter',system-ui,sans-serif";
  const MONO = "'Geist Mono',ui-monospace,monospace";
  const HEROES = ['[data-br="hero"]', '[data-pa="hero"]', '[data-pp="hero"]', '[data-pt="hero"]'].map((q) => `${H} ${q}`);

  cache = {
    key: K, name: "Monsoon", mode: "dark", group: "2.0",
    blurb: "Rain on night glass and warm lamplight. The budget runs through the year as a river.",
    swatch: { side: SIDE, page: PAGE, hero: "#0F1D3D", accent: ORCH, line: CY },
    fonts: [font("Monsoon Blank", "v2/signal-blank.woff2", "100 900"), font("Geist", "v2/signal-geist.woff2", "100 900"), font("Geist Mono", "v2/signal-geist-mono.woff2", "100 900")],
    font: { display: SANS, body: SANS, mono: MONO },
    type: {
      display: { fontWeight: 680, letterSpacing: "-0.01em" },
      h1: { fontWeight: 660, letterSpacing: "-0.01em" }, h2: { fontWeight: 650, letterSpacing: "-0.01em" }, h3: { fontWeight: 650 },
      metricXL: { fontWeight: 680, letterSpacing: "0", fontKerning: "none", fontVariantNumeric: "proportional-nums lining-nums" },
      metric: { fontWeight: 680, letterSpacing: "0", fontKerning: "none", fontVariantNumeric: "proportional-nums lining-nums" },
      metricSm: { fontWeight: 660, letterSpacing: "0", fontKerning: "none", fontVariantNumeric: "proportional-nums lining-nums" },
      body: { fontWeight: 500 }, bodySm: { fontWeight: 500, fontSize: 12.5 }, caption: { fontWeight: 500, fontSize: 12 },
      label: { fontWeight: 700, fontSize: 11, letterSpacing: "0.05em" },
      mono: { fontSize: 12, letterSpacing: "0" },
    },
    r: { sm: 8, md: 12, lg: 16, xl: 20 },
    brand: { navy: "#17294F", navyDeep: "#0A1630", blue: ORCH, blueBright: DFB, gold: CY, goldDeep: "#D9A64E", goldText: CY },
    data: { positive: APPR, info: DFB, warning: WAIT, danger: "#FF7F74", neutral: MUTED, violet: PAIDV, cyan: RELD },
    tokens: {
      page: PANE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#E6ECF5", sidebarFgSoft: "#C6D4EE", sidebarFgOn: "#FFFFFF", sidebarName: "#E6ECF5",
      sidebarBorder: E(.16), sidebarHover: "rgba(126,216,242,.08)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#081433",
      border: E(.16), borderStrong: E(.30), borderAccent: "rgba(126,216,242,.42)",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#041219",
      inputBg: WELL, inputBorder: E(.30), inputFocus: ORCH,
      rowAlt: "transparent", rowHover: "rgba(255,176,72,.06)", rowActive: "rgba(126,216,242,.10)",
      shadowSm: "0 1px 2px rgba(0,0,0,.5)",
      shadow: `inset 0 1px 0 rgba(200,226,255,.18), 0 0 0 1px ${E(.18)}, 0 16px 28px -20px rgba(2,7,28,.7)`,
      shadowLg: `inset 0 1px 0 rgba(200,226,255,.22), 0 0 0 1px ${E(.26)}, 0 30px 60px -26px rgba(2,7,28,.8)`,
      glowSoft: (c) => `0 0 0 1px ${c}40, 0 10px 26px -12px ${c}66`,
      glowRingHover: (c) => `0 0 0 1px ${c}66, 0 14px 30px -12px ${c}66`,
      wash: "14", washStrong: "24", badge: "22", ring: "4D", glow: "38",
      goldText: CY, cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "#081433", heroBorder: E(.22),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: E(.24), heroAccent: "#FFFFFF",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: ORCH, blueBright: ORCH2, gold: CY,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: "linear-gradient(90deg, rgba(126,216,242,.20), rgba(126,216,242,.07))", navShadow: `inset 0 0 0 1px rgba(126,216,242,.34), inset 0 1px 0 rgba(200,240,255,.16)`, navOn: "#FFFFFF",
      rail: ORCH, railGlow: `0 0 10px rgba(126,216,242,.8)`, tile: "transparent", icon: ORCH2, hoverIcon: "#D8F2F9", hoverTile: "transparent",
      tabOn: ORCH2, tabArt: "",
    }) + livingCss(K, { see: { shell: "transparent", page: "transparent" }, tilt: false }) +
      enterCss(K, { rise: 10, ms: 640, step: 45, ease: QUINT }) + `
/* ── ground: deep midnight, a little light from the street at the top ── */
${H} body { background: radial-gradient(46% 120px at 74% 100%, rgba(255,164,64,.10), rgba(255,164,64,0)), radial-gradient(34% 110px at 40% 100%, rgba(64,214,235,.075), rgba(64,214,235,0)), radial-gradient(1200px 620px at 78% -120px, #112A60 0%, rgba(17,42,96,0) 70%), linear-gradient(180deg, #091639 0%, #081433 46%, ${PAGE} 100%) fixed !important; font-weight: 500; }
@media (max-width: 719px) { ${H} body { background: linear-gradient(180deg, #0A193E 0%, #081433 420px, ${PAGE} 100%) !important; } }
${H} .pmo-grid { display: none !important; }
${H} { font-variant-ligatures: no-contextual no-discretionary-ligatures; font-feature-settings: "liga" 0; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; --edge: ${E(.17)}; --ms-city: none; --ms-side: none; }
:where(${H}) :where(button, input, select, textarea) { font-family: ${SANS}; font-weight: 500; }   /* controls without a face of their own speak in the theme's, not the browser's */
${H} ::selection { background: rgba(126,216,242,.4); color: #FFFFFF; }
${H} ::placeholder { color: ${DIM} !important; opacity: 1 !important; }
/* the smallest type in the portal is 11.5 px here (labels in capitals 11) */
${H} [style*="font-size: 8.5px"], ${H} [style*="font-size: 9px"], ${H} [style*="font-size: 9.5px"], ${H} [style*="font-size: 10px"], ${H} [style*="font-size: 10.5px"], ${H} [style*="font-size: 11px"] { font-size: 11.5px !important; letter-spacing: .005em !important; }
${H} [style*="text-transform: uppercase"][style*="font-size: 1"], ${H} [style*="text-transform: uppercase"][style*="font-size: 9"] { font-size: 11px !important; font-weight: 700 !important; letter-spacing: .05em !important; }
${H} [data-tour="hero"] > .pmo-scan > canvas, ${H} [data-tour="projects-hero"] > canvas, ${PHDR} > canvas { animation: msIn .5s ease-out both; }
@keyframes msIn { from { opacity: 0 } }
/* the strip arrives once: without this the app's own arrival would play again when the theme's has ended */
${H}:not([data-enter]) [data-tour="projects-hero"], ${H}:not([data-enter]) [data-tour="detail-hero"] { animation: none !important; }

/* ── sidebar: the same pane, rain along its frame ── */
${H} [data-sidebar] { background: var(--ms-side) left bottom / 288px auto no-repeat, radial-gradient(130% 70px at 42% 100%, rgba(255,160,56,.17), rgba(255,160,56,0)), linear-gradient(180deg, #0B1838, #081230 46%, #060E22) !important; border-right: none !important; box-shadow: inset -1px 0 0 ${E(.20)}, 14px 0 30px -22px rgba(2,7,28,.7) !important; }
${H} [data-sidebar]::before, ${H} [data-sidebar]::after { display: none; }
${H} [data-sidebar] [data-nav] { position: relative; font-weight: 550 !important; transition: background-color .4s ${QUINT}, color .25s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]) { color: #DCE6F8 !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(126,216,242,.08) !important; color: #FFFFFF !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 8px !important; bottom: 8px !important; border-radius: 3px !important; }
${H} [data-sidebar] [data-nav] svg { color: #A9C0E8; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${E(.36)} !important; color: #FFFFFF !important; }
${H} [data-tour="account-tools"] { background: rgba(6,14,34,.62) !important; }
${H} [data-tour="account-tools"] [data-acct-avatar] { background: linear-gradient(180deg, #C9F2FF, ${ORCH} 60%, #48A9CE) !important; color: #04141F !important; box-shadow: 0 0 0 2px #081433, 0 0 0 3px rgba(126,216,242,.5) !important; font-family: ${SANS} !important; font-weight: 700 !important; }
${H} [data-role-label] { color: #E4F7FD !important; background: rgba(126,216,242,.18) !important; box-shadow: inset 0 0 0 1px rgba(126,216,242,.36); }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${WAIT} !important; }

/* ── phone tab bar: plain midnight, one bright hairline ── */
${H} #pmo-bottom-tabs { background: linear-gradient(180deg, #0C1A40, #081230) !important; border-top: none !important; box-shadow: 0 -1px 0 ${E(.42)}, 0 -14px 30px -18px rgba(2,7,28,.8) !important; }
${H} #pmo-bottom-tabs::before { background: none; }
${H} #pmo-bottom-tabs button { color: #C6D4EE !important; font-weight: 600 !important; }
${H} #pmo-bottom-tabs button.pmo-hot { color: ${ORCH2} !important; }
${H} #pmo-bottom-tabs button span[aria-label$=" new"] { min-width: 19px !important; height: 19px !important; line-height: 19px !important; padding: 0 5px !important; box-sizing: border-box !important; top: -9px !important; right: -15px !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; background: ${ORCH} !important; box-shadow: 0 0 10px rgba(126,216,242,.8) !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,8,22,.66) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar ── */
${H} [data-topbar] { background: linear-gradient(180deg, #0D1D43, #0A1737) !important; border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: ${E(.22)}; }
${H} [data-tour="page-title"] { font-weight: 680 !important; letter-spacing: -0.01em !important; }
${H} [data-topbar] button, ${H} [data-topbar] input { background-color: ${RAISED} !important; border-color: ${E(.24)} !important; color: ${TEXT} !important; }
${H} [data-topbar] button:hover { background-color: ${HI} !important; border-color: ${E(.4)} !important; }
${H} [data-pt="toolbar"] { background: #0A1838 !important; }

/* ── the dashboard header: the night itself ── */
${H} [data-tour="hero"] { background: radial-gradient(34% 58% at 41% 66%, rgba(255,168,84,.11), rgba(255,168,84,0)), linear-gradient(180deg, #081533 0%, #10244F 63%, #0B1A3C 66%, #071230 100%) !important; border-color: ${E(.26)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.20), 0 24px 50px -30px rgba(2,7,28,.8) !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { font-weight: 700 !important; letter-spacing: -0.015em !important; white-space: nowrap; }
${H} [data-tour="hero-cpi-hint"], ${H} [data-tour="hero-spi-hint"] { line-height: 1.35 !important; }
/* two calm lines, "Schedule performance" / "14 of 48 projects": the middle dot between them has no ink (its own one-glyph face) */
${H} [data-tour="hero-cpi-hint"], ${H} [data-tour="hero-spi-hint"] { font-family: 'Monsoon Blank', ${SANS} !important; }
@media (min-width: 900px) { ${H} [data-tour="hero-cpi-hint"] { max-width: 116px; } ${H} [data-tour="hero-spi-hint"] { max-width: 140px; } }
@media (max-width: 899px) { ${H} [data-tour="hero-cpi-hint"] { max-width: 116px; } ${H} [data-tour="hero-spi-hint"] { max-width: 142px; } }
/* figures: no tightening anywhere, so the point in 447.5M is always clear */
${H} [style*="letter-spacing: -0.02"], ${H} [style*="letter-spacing: -0.03"], ${H} [style*="letter-spacing: -0.04"], ${H} [style*="letter-spacing: -0.015"], ${H} [style*="letter-spacing: -0.5px"], ${H} [style*="letter-spacing: -0.3px"] { letter-spacing: 0 !important; font-kerning: none; }
@media (min-width: 900px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 35px !important; } ${H} [data-tour="hero"] { padding-bottom: 72px !important; padding-top: 18px !important; } }
@media (min-width: 900px) and (max-width: 1420px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; } }
${H} .pmo-verdict::before { display: none; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${H} [data-tour="hero"] div { text-shadow: none !important; }

/* ── windows: the Projects strip and the project header ── */
${H} [data-tour="projects-hero"], ${PHDR} { background: #081433 !important; border-color: ${E(.26)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.18), 0 20px 40px -30px rgba(2,7,28,.7) !important; transform: none !important; isolation: isolate; }
${H} [data-tour="projects-hero"] > *:not(canvas), ${PHDR} > *:not(.pmo-drift):not(canvas) { position: relative; }
${H} [data-tour="projects-hero"]::before, ${H} [data-tour="projects-hero"]::after { content: none !important; }

/* ── cards: midnight glass one clear step above the page, a bright hairline, light on the top edge ── */
${CARD} { background: ${GLASS} !important; border-color: transparent !important; isolation: isolate; transform: none !important; box-shadow: ${RIM} !important; }
${each(CARD, "::before")}, ${each(CARD, "::after")} { display: none !important; }
${H} [data-tour="kpi-strip"] > div > div[data-spot], ${H} [data-tour="health-cards"] > div > div[data-spot], ${H} [data-kpi] > div[data-spot] { box-shadow: ${RIM_HOT} !important; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} [data-ms-slab] { box-shadow: ${RIM} !important; border-color: transparent !important; }
${H} [data-ms-slab]:not([style*="gradient"]) { background-image: linear-gradient(180deg, rgba(120,170,255,.085), rgba(120,170,255,0) 150px) !important; }
/* the AI cards: gold light on the left, no violet mist */
${H} .ai-card, ${H} [data-ai-briefing] { background: linear-gradient(180deg, #162B58, #0F1D3D) padding-box, linear-gradient(100deg, rgba(255,190,90,.9), rgba(126,216,242,.45) 42%, ${E(.22)}) border-box !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.12), 0 18px 34px -26px rgba(2,7,28,.7) !important; }
${H} .aib-aurora { display: none !important; }
${H} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 50% 42%, #FFE7B4 0, #FFC052 46%, #F08A1C 100%) !important; box-shadow: 0 0 0 3px rgba(255,174,61,.18), 0 0 22px rgba(255,160,40,.45) !important; }
${H} [data-ai-briefing-line] > span:first-child svg { color: #3A1B00 !important; stroke: #3A1B00 !important; }
/* KPI labels are never cut: the icon sits above the label (the label gets the card's whole width) and the pencil floats
   in the corner, shown on hover / focus (always on touch) */
${H} [data-kpi] .pmo-near { padding-left: 16px !important; padding-right: 14px !important; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] { align-items: flex-start !important; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child { flex-direction: column; align-items: flex-start !important; gap: 9px !important; flex: 1 1 auto; min-width: 0; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child > div[title] { font-size: 11px !important; letter-spacing: .03em !important; line-height: 1.25 !important; overflow-wrap: normal; word-break: keep-all; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "] { position: absolute !important; top: 12px; right: 10px; width: 26px !important; height: 26px !important; z-index: 2; background: ${HI} !important; border-color: ${E(.24)} !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "][style*="opacity: 0.4"] { opacity: 0 !important; }
  ${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
  /* row actions wait for the row's hover (or keyboard focus) instead of sitting at 40 % on every row */
  ${H} td > div[style*="opacity: 0.4"] { opacity: 0 !important; }
  ${H} td > div[style*="opacity: 0.4"]:focus-within { opacity: 1 !important; }
}
/* the card hint "View projects" reads at rest (the app dims it to 55 %) */
${H} .pmo-near > div[style*="opacity: 0.55"], ${H} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; }
@media (max-width: 1400px) { ${H} [data-kpi] .pmo-near > div[style*="white-space: nowrap"][style*="font-size: 30px"] { font-size: 26px !important; } }
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 12px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(116px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: #17305F !important; border: 1px solid ${E(.36)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.2), 0 20px 44px -16px rgba(2,7,28,.8) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} button { transition: scale .3s ${QUINT}, background-color .2s, color .2s, border-color .2s, box-shadow .3s !important; }
${H} button:active { scale: .975; }
${H}[data-calm] button:active { scale: none; }
/* primary buttons: ice light with dark ink (the app writes white on them) */
${H} button[style*="background: rgb(126, 216, 242)"]:not(.ds-grow), ${H} button[style*="background: rgb(109, 179, 255)"]:not(.ds-grow) { background: linear-gradient(180deg, #B4ECFB, #6FCDEB) !important; color: #03131F !important; font-weight: 650 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.7), 0 8px 20px -10px rgba(126,216,242,.8) !important; }
${H} button[style*="background: rgb(126, 216, 242)"] span, ${H} button[style*="background: rgb(109, 179, 255)"] span { color: #03131F !important; }
/* gold buttons, badges and switches: a lamp, lit from above */
${H} button[style*="background: rgb(255, 203, 107)"]:not(.ds-grow), ${H} span[style*="background: rgb(255, 203, 107)"][style*="border-radius: 999px"] { background: linear-gradient(180deg, #FFD88A, #FFB740) !important; color: #2A1500 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.65); }
${H} button[style*="background: rgb(255, 203, 107)"]:not(.ds-grow) span { color: #2A1500 !important; }
/* gauges: blue glass, only the part reached is lit */
${H} .pmo-page svg[aria-label*="gauge"] path[opacity="0.28"] { stroke: transparent; }
${H} .pmo-page svg[aria-label*="gauge"] path[stroke="rgba(255,255,255,0.12)"] { stroke: rgba(150,196,255,.20); }
${H} [data-tour="hero"] svg[role="img"] path[stroke-opacity="0.26"], ${H} [data-tour="hero"] svg[role="img"] path[stroke-opacity="0.12"] { stroke: #96C4FF; stroke-opacity: .20; }
/* the risk matrix: midnight glass, each cell tinted and edged in its own pure light */
${H} [data-cell] { background: linear-gradient(0deg, var(--near-light, transparent), transparent 62%), #11244F !important; }
${H} [data-cell] span { text-shadow: none !important; }
@supports (color: rgb(from red r g b / 1)) { ${H} [data-cell] { border-color: rgb(from var(--near-light) r g b / .72) !important; } }
/* reasons, notes and warnings: midnight glass; the colour is the light of the dot and the edge, never a brown wash */
${H} .pmo-page button.pmo-reason.pmo-focusable.pmo-btn[style][type] { background: #12244E !important; box-shadow: none !important; }
${H} .pmo-page button.pmo-reason.pmo-focusable.pmo-btn[style][type]:hover { background: #1A3267 !important; }
${H} .pmo-page :is(div, span)[style*="background: rgba(255, 174, 61, 0."][style*="padding"] { background: #12244F !important; border-color: rgba(255,174,61,.55) !important; }
${H} .pmo-page :is(div, span)[style*="background: rgba(255, 127, 116, 0."][style*="padding"] { background: #12244F !important; border-color: rgba(255,127,116,.55) !important; }
/* a project's four figures under its bar: two and two, or all in one line */
@media (min-width: 720px) and (max-width: 1699px) { ${H} [data-money-bar] > div:last-child { display: grid !important; grid-template-columns: repeat(2, max-content); gap: 4px 22px !important; } }
@media (min-width: 1700px) { ${H} [data-money-bar] > div:last-child { flex-wrap: nowrap !important; } }
/* the tab strip lies on the page: only its hairline. On a project's page it stays pinned and takes the page's own midnight */
${H} [data-tour="tab-strip"] { background: transparent; border-radius: 0; border-bottom-color: ${E(.22)} !important; box-shadow: none; }
${H} [data-tabstrip] > .pmo-tabs-clip { background: linear-gradient(#0A1839, #0A1839) 0 0 / 100% calc(100% - 10px) no-repeat !important; }
${H} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${RAISED} !important; }
/* inside a card there is nothing to hide from: rows and links lie straight on the card */
${H} .pmo-page [data-ms-slab] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; }
/* tinted (accent) buttons: an opaque base, the tint drawn on top from the button's own ink */
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(8, 20, 51"]) { background: ${WELL} !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 15%, transparent) !important; }
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(8, 20, 51"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 24%, transparent) !important; }
/* fields: a well cut into the glass */
${H} .pmo-page input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), ${H} .pmo-page select, ${H} .pmo-page textarea { background-color: ${WELL} !important; border-color: ${E(.30)} !important; color: ${TEXT} !important; }
${H} .pmo-page input:focus, ${H} .pmo-page select:focus, ${H} .pmo-page textarea:focus { border-color: ${ORCH} !important; box-shadow: 0 0 0 3px rgba(126,216,242,.22) !important; }
/* a label that breathes would fade below a readable strength */
${H} span.ds-breathe { animation: none !important; opacity: 1 !important; }
${H} .past-dot { box-shadow: 0 0 0 3px rgba(255,174,61,.18) !important; animation: none !important; }
${H} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: linear-gradient(180deg, #FFE9BC, #FFC25A 60%, #E8922A) !important; color: #241200 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.6), 0 0 0 1px rgba(255,190,90,.4); }
${H} [style*="color: rgb(74, 155, 224)"] { color: #93C8FF !important; }
${H} [data-tour="risk-header"] { color: ${MUTED} !important; }
${H} [data-tour="risk-header"] span[style*="rgb(229, 72, 77)"] { color: #FF9A92 !important; }
/* notification counts: a red deep enough for their white figure */
${H} [style*="color-mix(in srgb"][style*="90, 0, 24"], ${H} [style*="color-mix(in srgb"][style*="#5A0018"] { background: #C9302F !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${H} span[style*="background: rgb(255, 127, 116)"], ${H} div[style*="background: rgb(255, 127, 116)"], ${H} span[style*="background: rgb(255, 106, 92)"], ${H} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── page headers: the same street, low on the right of the pane ── */
${H} [data-page-hero]:not([data-tour="projects-hero"]), ${HEROES.join(", ")} { border-color: ${E(.26)} !important; background: var(--ms-city) center / 100% 100% no-repeat, linear-gradient(180deg, #10244F 0%, #0B1A3B 60%, #081430 100%) !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.20), 0 20px 40px -30px rgba(2,7,28,.7) !important; }
${HEROES.join(", ")} { box-shadow: inset 0 0 0 1px ${E(.24)}, inset 0 1px 0 rgba(200,226,255,.20), 0 20px 40px -30px rgba(2,7,28,.7) !important; }
${H} [data-page-hero]:not([data-tour="projects-hero"])::before, ${H} [data-page-hero]:not([data-tour="projects-hero"])::after { content: none; }
${H} [data-page-hero] > svg[aria-hidden], ${HEROES.map((q) => `${q} > svg[aria-hidden]`).join(", ")} { display: none; }
/* the project's budget columns: SU, DF and approved in their own light too */
${H} .evm-wf .evm-growy[style*="linear-gradient"] { background: linear-gradient(180deg, #7BF3BE, ${APPR} 30%, #25B877) !important; box-shadow: none !important; }
${H} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.22)"] { background: ${CY} !important; }
${H} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.4)"] { background: ${DFB} !important; }
${H} .ds-kcard { background: linear-gradient(180deg, #17305F, #112449) !important; border-color: ${E(.24)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.16) !important; }

/* ── the living budget: no box. The river runs over the page's own glass, from the sidebar to the edge of the window ── */
${H} [data-tour="kpi-strip"] > [data-living="river"] { margin-top: -16px; margin-inline: calc(-1 * var(--ms-bleed, 24px)); background: transparent !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; }

/* ── tab strip marker: one line of ice light, gliding 520 ms ── */
${H} [data-tour="tab-strip"] > div:last-child { height: 3px !important; border-radius: 3px 3px 0 0 !important; background: ${ORCH} !important; box-shadow: 0 0 12px rgba(126,216,242,.55) !important; transition: left .52s ${QUINT}, width .52s ${QUINT} !important; }
${H} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; font-weight: 600 !important; transition: color .3s ease !important; }

/* ── tables ── */
${H} table { font-variant-numeric: tabular-nums lining-nums; }
${H} .pmo-page table { background-color: ${SURF}; }
${H} table thead th { background: #152B58 !important; color: #DCE7FB !important; font-family: ${SANS} !important; font-weight: 700 !important; font-size: 11px !important; text-transform: uppercase; letter-spacing: .045em !important; box-shadow: inset 0 -1px 0 ${E(.26)}, inset 0 1px 0 ${E(.12)} !important; border-bottom-color: transparent !important; }
${H} table thead tr + tr th, ${H} table thead tr + tr td { background: #10234A !important; }
${H} table tbody td { border-bottom-color: ${E(.12)} !important; }
${H} table tbody tr > td { transition: background-color .2s ease !important; }
${H} table tbody tr:hover > td { background-color: #17305E !important; }
${H} table tbody tr:hover > td:first-child { box-shadow: inset 3px 0 0 ${WAIT}; }
${H} table td[style*="monospace"], ${H} table td code { font-family: ${MONO} !important; color: ${SOFT} !important; }

/* ── charts: solid, luminous, on clean glass ── */
${H} .recharts-cartesian-grid line { stroke: ${E(.15)} !important; stroke-dasharray: none; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${SOFT} !important; font-size: 11.5px; font-weight: 500; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2.8px; stroke-linecap: round; }
/* bars are solid light to the foot; only areas fade */
${H} .recharts-wrapper linearGradient:not([id*="Fill"]):not([id^="pmoS"]):not(#cfCum) stop, ${H} :is(linearGradient[id^="pmoSlice"], linearGradient[id^="pmoShare"], linearGradient[id^="donutGrad"]) stop { stop-opacity: 1; }
${H} .recharts-wrapper linearGradient:not([id*="Fill"]):not([id^="pmoS"]):not(#cfCum) stop:last-child { stop-opacity: .92; }
${H} #pmoActualFill stop:first-child { stop-opacity: .40; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${H} #pmoGapFill stop { stop-color: #FF4D6D; }
${H} #pmoGapFill stop:first-child { stop-opacity: .46; }
${H} #pmoGapFill stop:last-child { stop-opacity: .22; }
/* months still to come: clear glass with an ice outline, lightest at the top (its fill, #msPlan, is put in the page by world()). The peak month keeps its amber outline */
${H} .recharts-bar-rectangle path[fill-opacity="0.55"], ${H} .recharts-bar-rectangle path[fill-opacity="0.5"] { fill: url(#msPlan); fill-opacity: 1 !important; stroke-width: 1.3px; }
${H} .recharts-bar-rectangle path[fill-opacity="0.55"][stroke="none"], ${H} .recharts-bar-rectangle path[fill-opacity="0.5"][stroke="none"] { stroke: #A6E8FA; stroke-opacity: .9; }
${H} .recharts-bar-rectangle path[stroke="${CY}"], ${H} .recharts-bar-rectangle path[stroke="${CY.toLowerCase()}"] { stroke: ${WAIT}; stroke-width: 2px; }
${H} .recharts-bar-rectangle path[fill-opacity="0.55"][fill*="Pmdc"] { fill: url(#msPlanB); }
${H} .recharts-bar-rectangle path[fill-opacity="0.55"][fill*="Pmdc"][stroke="none"] { stroke: ${WAIT}; }
${H} [data-tour="perf-filters"] button > span { opacity: .9 !important; }
/* initials on an account card: the disc is lit from above, so dark letters stay clear on it */
${H} [data-user-card] > div:nth-of-type(1) > div:first-child > div:first-child { box-shadow: inset 0 0 0 40px rgba(255,255,255,.17), inset 0 1px 0 ${W(.5)}, 0 0 0 2px ${SURF}, 0 0 0 3.5px ${W(.16)} !important; }
${H} .recharts-surface { overflow: visible; }
/* a phone's top ten: a long stage name wraps under its dots, it never runs into the amount */
@media (max-width: 560px) { ${H} .ds-top-row { grid-template-columns: 24px minmax(0,1fr) auto !important; gap: 9px !important; }
  ${H} .ds-top-row > span:nth-child(2) > span:first-child > span:nth-child(2) { flex-shrink: 1 !important; flex-wrap: wrap; gap: 2px 7px !important; min-width: 0; } }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(126,216,242,.10) !important; stroke: rgba(126,216,242,.4); }
${H} .recharts-reference-line line { stroke: ${CY} !important; stroke-dasharray: 4 4; stroke-opacity: .85; }
${H}[data-enter] .recharts-area-area, ${H}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${QUINT} .1s backwards; }
${H}[data-enter] .recharts-line-curve, ${H}[data-enter] .recharts-area-curve { animation: msDraw .8s ${QUINT} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-sidebar] { background: linear-gradient(180deg, #0D1D43, ${SIDE}) !important; }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="projects-hero"] { padding-bottom: 74px !important; }
  ${H} [data-tour="hero"] { padding-top: 180px !important; padding-bottom: 22px !important; }
}
`,
    live(o) {
      alive(o, { see: PANE, tiltMax: 3, magnet: 'button[style*="background: rgb(126, 216, 242)"], button[style*="background: rgb(109, 179, 255)"]' });
      world(o, [SURF, RAISED, HI, FLOAT, WELL]);
    },
  };
  return cache;
}

// ── the runtime: where the words are, the pictures for the CSS, the two living windows ───────────────────────────────
function world(o, solids) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement, now = () => performance.now();
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const Q = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));

  // ── the page headers: another corner of the same city for every page, as a picture in --ms-city (on the header itself) ──
  let plate = null; const near = (A, B) => A.length && A.every((r) => B.some((o) => r[0] > o[0] - 13 && r[1] > o[1] - 13 && r[2] < o[2] + 13 && r[3] < o[3] + 13));      // the words stand where they stood (12 px)
  const pics = {};
  // paints (in small pieces) and shows; a page seen before comes back at once
  const show = (el, name, key, gen) => {
    const p = pics[name] || (pics[name] = { made: new Map() }), put = (u) => el.style.setProperty(name, `url("${u}")`); if (p.key === key && p.el === el) return; if (p.job) p.job(); p.job = null; p.key = key; p.el = el;
    if (p.made.has(key)) { put(p.made.get(key)); return; }
    const save = (c, type, q) => c.toBlob((b) => {
      if (b && type === "image/webp" && b.type !== type) { save(c, "image/jpeg", .92); return; }      // Safari cannot write webp and would give a heavy png
      c.width = 0; if (!b) { if (p.key === key) p.key = ""; return; } const u = URL.createObjectURL(b); p.made.set(key, u); if (p.key === key) put(u); for (const k of [...p.made.keys()].slice(0, -6)) if (k !== p.key) { URL.revokeObjectURL(p.made.get(k)); p.made.delete(k); }
    }, type, q);
    p.job = slices(gen(), (c) => { p.job = null; if (c) save(c, name === "--ms-side" ? "image/png" : "image/webp", .93); else p.key = ""; }, name !== "--ms-side");
  };
  const HERO = '[data-page-hero]:not([data-tour="projects-hero"]), [data-br="hero"], [data-pa="hero"], [data-pp="hero"], [data-pt="hero"]';
  // what each view is about, in plate units: from x, to x, how high it reaches above the horizon, and the largest scale
  const VIEWS = { road: [525, 865, 131, 1.15], bend: [585, 860, 94, 1.5], right: [745, 1020, 112, 1.35], left: [350, 610, 131, 1.15], hills: [1170, 1500, 62, 1.25] };
  const OF = { camp: "road", perf: "bend", risks: "right", past: "left", achievements: "left", goals: "road", inventory: "hills", benefits: "road", reports: "road", review: "left", sap: "right", users: "bend", log: "left", set: "road" };
  // the crop for a pane whose horizon may lie at any of `hzs`: the view goes where it finds the most open glass, as large as fits there, its lamps whole
  const corner = ([x0, x1, up, max], W, H, hzs, all, words, { down = 0, dear = 1.2 } = {}) => {
    let best = null;
    for (const hz of hzs) for (let x = W * .3; x < W * .97; x += W / 48) for (let s = max; s >= .36; s -= .04) { const a = x - (x1 - x0) / 2 * s, b = x + (x1 - x0) / 2 * s, t = hz - up * s, e = hz + down * s; if (a < 0 || b > W - 6 || t < 4 || e > H) continue; let hit = 0; for (const [list, d] of [[words, 2.6], [all, dear]]) for (const r of list) hit += d * Math.max(0, Math.min(b, r[2]) - Math.max(a, r[0])) * Math.max(0, Math.min(e, r[3]) - Math.max(t, r[1])); const mid = down ? .7 : .72, v = s - hit / ((b - a) * (e - t)) - .4 * Math.abs(x / W - mid); if (!best || v > best[0]) best = [v, x, s, hz]; }
    const [, x, s, hy] = best || [0, W * .72, .4, hzs[0]]; let end = 0; for (const [, b, c] of words) if (b < hy - 6 && c < W * .82) end = Math.max(end, c);
    return crop(W, H, { px: (x0 + x1) / 2, x, hy, s, a: Math.max(0, Math.min(end, W * .8, x - (x1 - x0) / 2 * s + 30)), seed: x0 + Math.round(W / 40) });
  };
  // the road ends above the first row of cards: they are glass, and nothing may shine through them
  const cityPic = (id, W, H, all, words, top) => {
    const cards = top > 40 && H - top > 40, ph = W < 620, L = corner(VIEWS[OF[id]] || VIEWS.road, W, H, [cards ? Math.max(40, top - (ph ? 18 : 34)) : H - (ph ? 22 : Math.min(46, H * .34))], all, words); if (cards) L.low = [top - (ph ? 14 : 24), top - 4, 1];
    return still({ W, H, q: Q(), img: plate, rects: words, keep: cards ? [...all, [0, top - 8, W, H]] : all, phone: false }, L);
  };
  // the sidebar: where the menu ends and the account box begins, the far end of the avenue, very small and quiet
  const sidePic = function* (h, y0, y1) { const w = 288, q = Q(), c = canvasOf(w * q, h * q), room = y1 - y0; if (room < 30) return c; const x = c.getContext("2d"), hy = Math.min(40, room * .62), s = Math.min(.42, hy / 126), o = canvasOf(w * q, (room + 60) * q), y = o.getContext("2d");
    drawScene(y, { W: w, H: room + 60, q, img: plate, rects: [], phone: false }, crop(w, room + 60, { px: 770, x: w * .5, hy, s, seed: 1 })); y.scale(q, q); y.globalCompositeOperation = "destination-in"; const g = y.createLinearGradient(0, 0, 0, room + 60); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.22, "rgba(0,0,0,.75)"); g.addColorStop(.7, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)"); y.fillStyle = g; y.fillRect(0, 0, w, room + 60);
    x.drawImage(o, 0, y0 * q); return c; };
  const C = { host: null };      // the page header on screen: what was measured last, and what its picture was made for
  const pictures = () => {
    const host = DOC.querySelector(HERO); if (host !== C.host) { C.host = host; C.key = ""; C.n = 0; C.made = null; } if (!plate) return;
    if (host && host.offsetWidth > 80) {
      const nav = DOC.querySelector("[data-nav][aria-current]"), id = (nav && nav.getAttribute("data-nav")) || "", W = host.offsetWidth, H = host.offsetHeight, rects = textOn(host), top = cardTop(host), above = top ? rects.filter((r) => r[1] < top - 8) : rects, key = above.map((r) => r.join()).join(";"), k = `${id} ${W}x${H}@${Q()} ${top}`, m = C.made;
      if (!(m && m.k === k && near(above, m.rects))) {
        // the picture waits until the words above the cards stand still
        if (key !== C.key && C.n++ < 6) { C.key = key; scanSoon(120); } else { C.n = 0; C.made = { k, rects: above }; show(host, "--ms-city", `${k} ${key}`, () => cityPic(id, W, H, rects, rects.words, top)); }
      }
    }
    const bar = innerWidth >= 720 && DOC.querySelector("[data-sidebar]");
    if (bar) { const b = bar.getBoundingClientRect(), nav = bar.querySelectorAll("[data-nav]"), box = bar.querySelector('[data-tour="account-tools"]'), h = Math.round(b.height), y0 = nav.length ? Math.round(nav[nav.length - 1].getBoundingClientRect().bottom - b.top) + 8 : h, y1 = Math.round((box ? box.getBoundingClientRect().top : b.bottom - 60) - b.top) - 8; if (h > 200) show(bar, "--ms-side", `s${h} ${y0} ${y1} ${Q()}`, () => sidePic(h, Math.max(y0, y1 - 84), y1)); }
  };

  // ── measurement (scheduled, never per frame): the text on the two windows, and the page's solid cards ──
  let timer = 0; const scanSoon = (ms = 200) => { if (timer) return; timer = setTimeout(() => { timer = 0; requestAnimationFrame(scan); }, ms); };
  const V = { hero: { rects: [], key: "" }, win: { rects: [], key: "" } };
  const WIN = '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  const textOn = (host) => {
    const hr = host.getBoundingClientRect(), out = [], add = (r, m = 0) => { if (r.width < .5 || r.height < 2 || r.width * r.height > hr.width * hr.height * .6) return; const x = Math.floor((r.left - hr.left - m) / 6) * 6, y = Math.floor((r.top - hr.top - m) / 4) * 4; out.push([x, y, Math.ceil((r.right - hr.left + m - x) / 6) * 6, Math.ceil((r.bottom - hr.top + m - y) / 4) * 4]); };
    const tw = DOC.createTreeWalker(host, NodeFilter.SHOW_TEXT), rg = DOC.createRange(); let n;
    out.words = [];      // the lines of text alone; `out` itself also holds buttons, gauges, bars and rules
    while ((n = tw.nextNode()) && out.length < 90) { if (!n.nodeValue.trim() || (n.parentElement && n.parentElement.closest('[role="tooltip"]'))) continue; rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); add(r); if (r.width > 1) out.words.push([r.left - hr.left, r.top - hr.top, r.right - hr.left, r.bottom - hr.top].map(Math.round)); }
    for (const e of host.querySelectorAll('svg:not([aria-hidden="true"] *), button, input, select, .ds-kcard, [data-kpi], [style*="border-radius"], [style*="overflow: hidden"], [style*="width: 1px"]')) { if (out.length > 130) break; if (!e.closest('.pmo-scan, [role="tooltip"]')) add(e.getBoundingClientRect()); }
    for (const a of out) if (a[0] < hr.width * .42 && a[2] < hr.width * .6) { a[2] += a[0]; a[0] = 0; }      // to the left of a line of text the pane stays calm
    for (const a of out) { a[2] += a[0]; a[3] += a[1]; }      // [left, top, right, bottom]
    out.key = out.map((a) => a.join()).join(";"); return out;
  };
  // where the first row of cards in a page header begins (0 = no cards)
  const cardTop = (host) => { const h = host.getBoundingClientRect(); let t = 1e9; for (const e of host.querySelectorAll('.ds-kcard, [data-kpi], div[style*="border-radius"], section, button[style*="border-radius"]')) { const r = e.getBoundingClientRect(); if (r.height < 54 || r.width < 110 || r.width > h.width * .97 && r.height > h.height * .8 || r.left - h.left > h.width * .34 || r.top - h.top < 40) continue; t = Math.min(t, r.top - h.top); } return t > 1e8 ? 0 : Math.round(t / 2) * 2; };
  const marked = new Set(), rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; }, SOLID = solids.map(rgbOf);
  function scan() {
    for (const [k, sel] of [["hero", '[data-tour="hero"]'], ["win", WIN]]) { const e = DOC.querySelector(sel); if (!e) continue; const r = textOn(e); if (r.key !== V[k].key) { V[k].rects = r; V[k].key = r.key; if (V[k].calm) V[k].wake(); } }
    if (!plate && asked) fetchCity(); pictures();
    // every top-level solid surface of the page becomes a card of the theme (the hairline and the light on its top edge)
    const page = DOC.querySelector(".pmo-page"), keep = new Set(); if (!page) return;
    for (const el of page.querySelectorAll("div, section")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg || !SOLID.some((c) => bg.indexOf(c) === 0 || (bg.indexOf("linear-gradient") === 0 && bg.indexOf(c) > 0 && bg.indexOf(c) < 40))) continue;
      if (el.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-tour="hero"], [data-tour="projects-hero"], [data-ai-briefing]') || el.querySelector('[data-tour="detail-hero"]') || el.offsetWidth < 120 || el.offsetHeight < 50) continue;
      let p = el.parentElement, inside = false; for (; p && p !== page; p = p.parentElement) if (keep.has(p)) { inside = true; break; } if (!inside) keep.add(el);
    }
    for (const el of marked) if (!keep.has(el)) { el.removeAttribute("data-ms-slab"); marked.delete(el); }
    for (const el of keep) if (!marked.has(el)) { el.setAttribute("data-ms-slab", ""); marked.add(el); }
  }
  new MutationObserver((list) => { for (const m of list) { const t = m.target; if (t.closest && t.closest('.recharts-wrapper, [role="tooltip"], .c-river, .av-root')) continue; for (const n of m.addedNodes) if (n.nodeType === 1 && !(n instanceof SVGElement) && n.tagName !== "CANVAS") { scanSoon(); return; } } }).observe(DOC.body, { childList: true, subtree: true });
  addEventListener("resize", () => scanSoon(150), { passive: true });
  setInterval(() => { if (!DOC.hidden) scanSoon(0); }, 2500);       // late badges and counted-up figures move the text without adding nodes
  scanSoon(0);

  // the fill of a month still to come (CSS points at it by id)
  if (!DOC.getElementById("msPlan")) { const s = DOC.createElement("div"); s.setAttribute("aria-hidden", "true"); s.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; const g = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".46"/><stop offset="1" stop-color="${c}" stop-opacity=".12"/></linearGradient>`; s.innerHTML = `<svg width="0" height="0"><defs>${g("msPlan", "#7EE0FF")}${g("msPlanB", "#FFAE3D")}</defs></svg>`; DOC.body.appendChild(s); }

  // ── the two living windows: the dashboard header and the Projects strip / project header ──
  const KEY = "pmo-v2-moment-signal", SIM = !!window.__PMO_SIM__; let met = false, moving = null; try { met = !!sessionStorage.getItem(KEY); } catch {}      // moving = the art of the living road, once it is here
  let HQ = false; try { HQ = localStorage.getItem("pmo-living-hq") === "1"; } catch {}      // test captures only
  // How many pictures a second: as many as the screen shows, up to 60 (30 on a phone or to save power). When the page falls behind, the road takes fewer; it is never
  // blurred and never stops. A screen that itself shows only 30 is told from a slow machine: its beat is steady, and fewer pictures of the road do not make it quicker
  const pace = { step: 0, n: 0, sum: 0, last: 0, min: 1e3, since: 0, good: 0, wait: 12, was: 0, slow: 0, up: 0, thrift: false, gaps: coarse ? [32, 40, 48] : [17, 32, 48, 64, 80],
    tick(t) { const d = t - this.last; this.last = t; if (d <= 0 || d > 400) { this.fresh(t); return; } this.n++; this.sum += d; this.min = Math.min(this.min, d);
      if (t - this.since < 1500 || HQ) return; const avg = this.sum / this.n, steady = this.min > .8 * avg, lim = Math.max(coarse ? 28 : 25, this.slow);
      if (avg > lim) { this.good = 0; if (this.up && t - this.up < 6000) this.wait = Math.min(this.wait * 2, 240); this.up = 0; if (this.step === 1 && steady && this.was && avg > this.was * .9) { this.slow = avg * 1.2; this.step = 0; } else { if (!this.step) this.was = steady ? avg : 0; this.step = Math.min(this.gaps.length - 1, this.step + 1); } }
      else if (++this.good > this.wait && this.step) { this.step--; this.good = 0; this.up = t; } this.fresh(t); },
    fresh(t) { this.since = t; this.n = this.sum = 0; this.min = 1e3; },
    get gap() { return Math.max(this.gaps[this.step], this.thrift ? 32 : 0); } };
  try { const n = navigator; if (n.connection && n.connection.saveData) pace.thrift = true; else if (n.getBattery) n.getBattery().then((b) => { const f = () => { pace.thrift = !b.charging && b.level < .2; }; f(); b.addEventListener("levelchange", f); b.addEventListener("chargingchange", f); }).catch(() => {}); } catch { /* not told */ }
  let touched = now(); for (const e of ["pointermove", "keydown", "scroll", "touchstart"]) addEventListener(e, () => { touched = now(); }, { passive: true, capture: true });
  function pane(kind) {
    const v = V[kind], sel = kind === "hero" ? '[data-tour="hero"]' : WIN; let P = null, job = null, at = 0, tries = 0, seen = "", host = null, last = null, drawn = 0, raf = 0, inView = true, held = false, rested = SIM, kept = false, shown = 0;
    // The engine's own canvas only tells where the window is, how large it is and whether anything rests (its guard may put it to sleep on a slow page: `tend` has a
    // clock of its own). The live picture has its own canvas and its own loop; `sheet` holds the still picture, or the old view while it melts into a new one; `foot` is the calm lower part of a phone's header.
    const sheet = canvasOf(1, 1), x = sheet.getContext("2d"); sheet.className = "pmo-living pmo-living-sheet"; sheet.setAttribute("aria-hidden", "true"); const foot = sheet.cloneNode();
    // the crop: the header's own layout, or for the windows the road low on the right, just above the bar
    const compose = function* (W, H, q, calm, opt) {
      const phone = W < 620, words = v.rects.words || [], o = { W, H, q, img: plate, rects: words, keep: v.rects, phone: phone && kind === "hero" }; let L;
      if (kind === "hero") { L = layout(W, H, words.length ? words : [[0, 0, W * .3, H]], phone); if (phone) o.band = Math.min(H, L.hy + 190 * L.s);
        // a narrow window: the figures wrap and stand where the road would lie. The road moves to the largest open piece of glass
        else if (words.some((r) => r[1] > L.hy + 6 && r[2] > W * .45) || words.filter((r) => r[1] > L.hy + 6).length > 2) { const hz = []; for (let y = 90; y < H - 40; y += 14) hz.push(y); L = corner(VIEWS.road, W, H, hz, v.rects, words, { down: 74, dear: 2.6 }); if (H - L.hy > 150 * L.s) L.low = [L.hy + 70 * L.s, L.hy + 145 * L.s, 1]; } }
      else { const h = DOC.querySelector(WIN), mix = h && h.querySelector('[data-stage-mix] > [role="group"]'), hz = [];
        if (mix && !phone) hz.push(Math.round(mix.getBoundingClientRect().top - h.getBoundingClientRect().top) - 7); else if (phone) hz.push(H - 26); else for (let y = H - 104; y <= H - 64; y += 8) hz.push(y);
        L = corner(phone ? VIEWS.bend : VIEWS.road, W, H, hz, v.rects, words, { dear: mix ? .7 : 2.6 }); L.bar = !!mix; }
      if (calm || !moving || liveFailed()) return { still: yield* still(o, L) };
      const base = o.band < H ? picture(o, L) : null; yield; const r = yield* live({ ...o, img: moving.empty, water: moving.water, cars: moving.cars }, L, opt);
      return r ? Object.assign(r, { base }) : { still: yield* still(o, L) };
    };
    const drop = () => { if (job) job(); job = null; if (P && P.free) P.free(); P = null; kept = false; sheet.width = foot.width = 1; };
    // another size: the last picture stays, cut off rather than stretched and well shaded because the words have moved, until the new one melts through
    const keep = (W, H) => { if (P && !P.dead) { const y = P.frame ? P.band : P.H; if (P.frame) { P.frame(0); sheet.width = P.w; sheet.height = P.h; x.drawImage(P.canvas, 0, 0); } if (job) job(); job = null; if (P.free) P.free(); x.fillStyle = "rgba(6,14,38,.62)"; x.fillRect(0, 0, sheet.width, sheet.height); Object.assign(sheet.style, { animation: "none", transition: "none", opacity: "1", width: `${P.W}px`, height: `${y}px` }); P = null; kept = true; foot.width = 1; } else if (!kept) drop(); };
    const begin = (W, H, q, calm, opt = {}) => {
      const key = v.key, rects = v.rects; let melt = false; if (job) job();
      // just before the new view takes the canvas, the old one is kept on the sheet; it melts away over the new one
      opt.swap = () => { if (kept || P && P.still && opt.melt) { Object.assign(sheet.style, { animation: "none", transition: "none", opacity: "1" }); melt = true; return; } if (!opt.melt || !P || P.dead || P.W !== W || P.H !== H || P.q !== q) return; P.frame(0); sheet.width = P.w; sheet.height = P.h; x.drawImage(P.canvas, 0, 0); Object.assign(sheet.style, { animation: "none", transition: "none", opacity: "1", width: "100%", height: `${P.band}px` }); melt = true; };
      job = slices(compose(W, H, q, calm, opt), (r) => { job = null; if (!r) return; const c = L.canvas; if (!c || !c.parentNode) { if (r.free) r.free(); P = null; return; }
        if (r.still) { if (P && P.free) P.free(); const p = r.still; sheet.width = p.width; sheet.height = p.height; Object.assign(sheet.style, { animation: kept ? "none" : "", transition: "", opacity: "", width: "100%", height: "100%" }); kept = false; x.drawImage(p, 0, 0); p.width = 0; foot.width = 1; P = { still: true, early: moving === null }; }
        else { const n = r.canvas; if (n.parentNode !== c.parentNode) { n.style.cssText = c.style.cssText; sheet.before(n); } n.style.height = r.band < H ? `${r.band}px` : "100%"; if (r.base) { foot.width = r.base.width; foot.height = r.base.height; foot.getContext("2d").drawImage(r.base, 0, 0); r.base.width = 0; r.base = null; } P = r; kept = false; view.disconnect(); inView = true; view.observe(n); P.frame(0);
          if (melt) { void sheet.offsetWidth; sheet.style.transition = "opacity .45s ease-out"; sheet.style.opacity = "0"; setTimeout(() => { if (P === r) { sheet.width = 1; sheet.style.width = "100%"; } }, 600); } else sheet.width = 1; go(); }
        Object.assign(P, { W, H, q, key, rects, calm }); }, !P);
    };
    // the loop of the live picture
    const loop = (t) => { raf = 0; if (!P || !P.frame || P.dead || held || DOC.hidden || !inView || !P.canvas.isConnected) return; raf = requestAnimationFrame(loop); pace.tick(t); if (t - drawn < Math.max(pace.gap, t - touched > 60000 ? 32 : 0) - 4) return; const dt = Math.min(.1, (t - drawn) / 1000); drawn = t; P.frame(dt); };
    const go = () => { if (!raf) raf = requestAnimationFrame(loop); }, view = new IntersectionObserver((e) => { inView = e[e.length - 1].isIntersecting; if (inView) go(); });
    DOC.addEventListener("visibilitychange", () => { if (!DOC.hidden) go(); });
    if (HQ) (window.__msLive = window.__msLive || {})[kind] = { hold(on) { held = on; if (!on) go(); }, step(dt) { if (P && P.frame) P.frame(dt); }, get P() { return P; }, pace };
    if (!coarse) addEventListener("pointermove", (e) => { const h = L.canvas; if (e.pointerType === "touch" || !h || !P || !P.rub || !e.target.closest || !e.target.closest(sel)) { last = null; return; } const b = h.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (last) P.rub(last[0], last[1], x, y); last = [x, y]; }, { passive: true });
    const L = layer({ where: kind === "hero" ? "hero" : WIN, name: kind, scale: .05, budget: 400, fps: 12, still: 30, calm: SIM ? true : null, draw2d(_, f) { rested = f.calm; tend(); } });
    const tend = () => {
      const f = { calm: rested }, t = now(), el = DOC.querySelector(sel); if (!el || !L.canvas || !L.canvas.isConnected || !L.canvas._css) { if (host && !el) { host = null; drop(); } return; } const box = L.canvas.parentNode, [W, H] = L.canvas._css; v.calm = f.calm; v.wake = L._wake;
      if (el !== host) { host = el; shown = t; drop(); tries = 0; seen = ""; last = null; }
      if (sheet.parentNode !== box) { sheet.style.cssText = foot.style.cssText = L.canvas.style.cssText; box.insertBefore(sheet, L.canvas.nextSibling); if (coarse) box.insertBefore(foot, L.canvas.nextSibling); }
      if (P && P.dead) { P = null; sheet.width = 1; }      // the graphics context went away, or the other window took it: begin again
      if (!f.calm) fetchLive(); if (!plate) return; if (!f.calm && moving === null && !P && t - Math.max(plateAt, shown) < 1200) return;      // the pane's own midnight shows; when only the living art is late, the still picture comes first
      const q = Math.min(Q(), Math.sqrt(4e6 / (W * H)));
      if (!P && !job) {      // first find out where the words stand (figures count up, fonts arrive): twice the same answer, or 0.8 s
        if (!f.calm && t - at < 110) return; at = t; v.calm = false; scan(); v.calm = f.calm; if (!f.calm && v.key !== seen && tries++ < 7) { seen = v.key; return; }
        const first = kind === "hero" && !met && !f.calm; if (first) { met = true; try { sessionStorage.setItem(KEY, "1"); } catch { /* private window */ } }
        begin(W, H, q, f.calm, { arrive: first && !!moving });
      } else if (P && !job) {
        if (P.W !== W || P.H !== H || P.q !== q || P.calm !== f.calm) { keep(W, H); v.calm = false; scan(); begin(W, H, q, f.calm); }      // another size: the words have moved, so nothing of the old picture may stand behind them
        else if (P.key !== v.key) {      // the words changed: once they stand still, only a real move composes the view again, and the old one melts into it
          if (near(v.rects, P.rects)) P.key = v.key;
          else if (f.calm || P.still) begin(W, H, q, f.calm); else if (seen !== v.key) { seen = v.key; at = t; } else if (t - at > 900) begin(W, H, q, false, { melt: true, prev: P.drops });
        }
      }
      if (P && P.still && !job && !f.calm && moving && !liveFailed() && (P.early || t - at > 4000)) { at = t; begin(W, H, q, false, { melt: true }); }      // the living art has come, or the context was lost while the view was being made: once more
      if (P && P.frame && !raf) go();
    };
    setInterval(() => { if (!DOC.hidden && !rested) tend(); }, 120);
    return L;
  }
  let asked = 0, plateAt = 0, liveAsked = 0, liveTries = 0; const panes = [];
  const wakeAll = () => { for (const p of panes) p._wake(); };
  const fetchCity = () => { if (plate || asked && now() - asked < 4000) return; asked = now(); loadPlate().then((im) => { if (!im || plate) return; plate = im; plateAt = now(); scanSoon(0); wakeAll(); }); };
  const fetchLive = () => { if (SIM || moving || liveAsked && (moving === null || liveTries > 5 || now() - liveAsked < 30000)) return; liveAsked = now(); liveTries++; loadLive().then((a) => { moving = a || false; wakeAll(); }); };      // only where something may move
  panes.push(pane("hero"), pane("win"));
  fetchCity(); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) fetchLive(); addEventListener("online", fetchCity);
}
