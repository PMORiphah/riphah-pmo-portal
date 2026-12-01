// Obsidian (Version 2.0, preview only). A graphite instrument lit by one soft warm-white overhead light and a single
// orange index. The light falls on the top edge of every card (the rim), pools behind the dashboard header and follows
// the hand slowly; the orange index appears only on current or selected things, like a needle. Figures stay the
// brightest thing on screen.
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

export default function obsidian() {
  if (cache) return cache;
  const K = "obsidian", H = `html[data-theme="${K}"]`;
  // palette
  const PAGE = "#0A0A0B", SURF = "#121213", RAISED = "#18181A", HI = "#1E1E20", SIDE = "#070708", INPUT = "#0D0D0E";
  const LIGHT = "#F2EDE3", ORANGE = "#FF7A3D", ON = "#F4F1EA", TEXT = "#EDEBE6", SOFT = "#CBC8C1", MUTED = "#9A978F", DIM = "#8C8982";
  const WARM = "#F5DCC8";   // "lit" figures (approved amounts): warm light, not orange
  const L = (a) => `rgba(242,237,227,${a})`;   // the light at alpha a

  // grain: fractal noise baked once into a 180 px tile; luminance-only, so it dithers the light without tinting it
  const grain = (a) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .95  0 0 0 0 .93  0 0 0 0 .89  0 0 0 ${a} 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`);
  const GRAIN = grain(0.07), GRAIN_HERO = grain(0.1);

  // the overhead light: a feathered slot of light on the rim, a pool below it and a faint wash (wide gradients: no banding)
  const lamp = `radial-gradient(58% 78% at 60% 0%, ${L(.24)}, ${L(.165)} 16%, ${L(.095)} 34%, ${L(.05)} 52%, ${L(.018)} 70%, transparent 86%),
    radial-gradient(65% 50% at 60% 105%, ${L(.08)}, transparent 72%),
    radial-gradient(95% 120% at 60% 0%, ${L(.05)}, ${L(.02)} 45%, transparent 75%)`;
  const ringMask = "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)";

  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const CARDS_AFTER = `${H} [data-tour="kpi-strip"] > div > div::after, ${H} [data-tour="health-cards"] > div > div::after`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;

  cache = {
    key: K, name: "Obsidian", mode: "dark", group: "2.0",
    blurb: "A graphite instrument lit by one soft overhead light and a single orange index. The figures stay the brightest thing on screen.",
    swatch: { side: SIDE, page: PAGE, hero: "#0C0C0D", accent: ORANGE, line: LIGHT },
    fonts: [font("Inter Tight", "v2/inter-tight.woff2", "100 900"), font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800")],
    font: { display: "'Inter Tight','Inter',sans-serif", mono: "'JetBrains Mono','IBM Plex Mono',monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.03em" }, h1: { fontWeight: 600, letterSpacing: "-0.03em" }, h2: { fontWeight: 600, letterSpacing: "-0.03em" },
      metricXL: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 6, md: 8, lg: 10, xl: 12 },
    brand: { blue: "#7FA8E8", blueBright: "#9BBCF0", gold: ORANGE, goldDeep: "#D9612A", blueText: "#7FA8E8", goldText: WARM },
    data: { positive: "#4CC9A4", info: "#7FA8E8", warning: "#E9C46A", danger: "#F27A8C", violet: "#A99BF5", cyan: "#4FD1D9", neutral: "#9A9A9F" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: HI, surfaceOver: HI, glass: HI,
      sidebar: SIDE, sidebarFg: "#A8A49C", sidebarFgSoft: "#8F8B84", sidebarFgOn: ON, sidebarName: TEXT,
      sidebarBorder: L(.06), sidebarHover: L(.04), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#0A0A0BF5",
      border: L(.07), borderStrong: L(.12), borderAccent: "#FF7A3D59",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: PAGE,
      inputBg: INPUT, inputBorder: L(.10), inputFocus: ORANGE,
      rowAlt: "transparent", rowHover: RAISED, rowActive: HI,
      shadowSm: `inset 0 1px 0 ${L(.05)}`,
      shadow: `inset 0 1px 0 ${L(.06)}, 0 0 0 1px ${L(.08)}`,
      shadowLg: `inset 0 1px 0 ${L(.06)}, 0 0 0 1px ${L(.09)}, 0 24px 48px -24px rgba(0,0,0,.8)`,
      glowSoft: (c) => `0 0 0 1px ${c}73, inset 0 1px 0 ${L(.06)}`,
      glowRingHover: (c) => `0 0 0 1px ${c}B3, 0 0 0 4px ${c}1F, inset 0 1px 0 ${L(.08)}`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "40",
      goldText: WARM, cursorLight: L(.04), cursorLightHero: L(.06), ambient: "none",
      hero: "#0C0C0D", heroBorder: L(.08),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: L(.08), heroAccent: "#FFF6E8",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: ORANGE, blueBright: "#FF8F5A", gold: LIGHT,
    },
    css: chrome2(K, {
      tip: HI, navActive: RAISED, navShadow: `inset 0 1px 0 ${L(.07)}, inset 0 0 0 1px ${L(.08)}`, navOn: ON,
      rail: ORANGE, railGlow: "none", tile: "transparent", icon: ON, hoverIcon: TEXT, hoverTile: "transparent",
      tabOn: ON, tabArt: `background: linear-gradient(90deg, transparent, ${L(.55)}, transparent) top/100% 1px no-repeat, ${SIDE};`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${ORANGE}55; color: ${ON}; }

/* ── sidebar: graphite with grain, a warm-white seam on its right edge and a moving segment of light on it ── */
${H} [data-sidebar]::before {
  background: linear-gradient(180deg, transparent, ${L(.30)} 30%, ${L(.30)} 70%, transparent) right / 1px 100% no-repeat,
    radial-gradient(130% 26% at 50% 0%, ${L(.045)}, transparent 75%),
    ${GRAIN} 0 0 / 180px 180px;
  transform-origin: top; }
${H} [data-sidebar]::after { inset: 0 0 auto auto; width: 1px; height: 160px;
  background: linear-gradient(180deg, transparent, ${LIGHT}, transparent);
  translate: 0 calc(var(--sy, 140px) - 80px); opacity: .30; transition: translate .18s ease-out, opacity .4s ease; }
${H} [data-sidebar][data-near]::after { opacity: .9; }
${H}[data-arrive] [data-sidebar]::before { animation: obsArrive .9s cubic-bezier(.16,1,.3,1) both; }
@keyframes obsArrive { from { scale: 1 0 } to { scale: 1 1 } }
${H} [data-sidebar] [data-nav] { transition: background .14s ease, color .14s ease !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 2px 2px 0 !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > div svg { color: ${ON} !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${L(.14)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: ${ORANGE} !important; color: ${PAGE} !important; box-shadow: 0 0 0 2px ${SIDE}, 0 0 0 3px ${L(.12)} !important; font-family: 'Inter Tight', sans-serif !important; }
${BADGES} { background: ${LIGHT} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${LIGHT} !important; opacity: .55 !important; }
${H} [data-role-label] { color: ${LIGHT} !important; background: ${L(.08)} !important; box-shadow: inset 0 0 0 1px ${L(.10)}; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${LIGHT} !important; color: ${PAGE} !important; box-shadow: none !important; }
/* the notification notice under the account card is dimmed to .75 by default: full strength keeps its 10 px text AA */
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${L(.04)} !important; color: ${SOFT} !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { background: ${ORANGE} !important; box-shadow: none !important; }

/* ── top bar: a hairline that catches the light at its left end ── */
${H} [data-topbar] { border-bottom-color: ${L(.07)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, ${L(.5)}, transparent 40%); }
${H} [data-tour="page-title"] { text-wrap: balance; font-weight: 600 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: one overhead light, an orange index on its rim ── */
${H} [data-tour="hero"] > .pmo-scan {
  background: linear-gradient(90deg, ${L(.10)}, ${L(.02)}) top / 100% 1px no-repeat, ${GRAIN_HERO} 0 0 / 180px 180px;
  -webkit-mask: linear-gradient(90deg, rgba(0,0,0,.25), #000 55%); mask: linear-gradient(90deg, rgba(0,0,0,.25), #000 55%); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: -8% -10% -10% 20%; border-radius: 0; background: ${lamp};
  translate: calc((var(--px, .5) - .5) * 24px) 0; transition: translate .4s ease-out; transform-origin: 60% 0;
  animation: obsBreathe 24s ease-in-out infinite alternate; will-change: transform, opacity; }
@keyframes obsBreathe { from { opacity: .8 } to { opacity: 1 } }
${H} [data-tour="hero"] > .pmo-scan::after { inset: auto; left: 60%; top: 0; width: 24px; height: 2px; border-radius: 0 0 2px 2px;
  background: ${ORANGE}; opacity: .9; }
${H} [data-tour="hero"] .pmo-verdict { letter-spacing: -0.03em; font-weight: 600 !important; }

/* ── the Projects strip and the project header: the same light, still ── */
${H} [data-tour="projects-hero"]::before { background: ${lamp}; opacity: .6; inset: -30% -10% -10% 20%; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR}::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${lamp}; opacity: .55;
  -webkit-mask: linear-gradient(90deg, transparent 45%, #000); mask: linear-gradient(90deg, transparent 45%, #000); }
${PHDR}::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; z-index: 0; pointer-events: none;
  background: linear-gradient(90deg, ${L(.04)}, ${L(.14)} 70%, ${L(.04)}); }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] div[style*="color: rgb(255, 122, 61)"] { color: ${WARM} !important; }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.03em !important; }

/* ── surfaces: the light falls on the top of every card ── */
${CARDS} { background-image: linear-gradient(180deg, ${L(.035)}, transparent 45%) !important; background-color: ${SURF} !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { box-shadow: ${`inset 0 1px 0 ${L(.06)}, 0 0 0 1px ${L(.09)}, 0 24px 48px -24px rgba(0,0,0,.8)`} !important; }
${H} [data-tour="tab-strip"] > div:last-child { background: ${ORANGE} !important; box-shadow: none !important; height: 2px !important; border-radius: 1px !important; }
${H} [data-tour="tab-strip"] button[data-tab] { transition: color .14s ease, background .14s ease !important; }

/* figures stay the brightest thing: a KPI on an orange-accented card keeps its orange icon and bar, the figure is lit text */
${H} [data-kpi] > div > div[style*="color: rgb(255, 122, 61)"] { color: ${TEXT} !important; }
/* the RACI card had its own navy glass */
${H} .raci-card { background: linear-gradient(180deg, ${L(.035)}, transparent 45%), ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${L(.07)}, transparent 70%) !important; }

/* ── tables: an instrument register ── */
${H} table { font-feature-settings: 'tnum', 'lnum', 'zero'; }
${H} table thead th { background: ${INPUT} !important; color: ${MUTED} !important; font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important;
  box-shadow: inset 0 -1px 0 ${L(.09)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${L(.06)} !important; }
${H} table span[style*="background: rgb(255, 122, 61)"] { background: ${LIGHT} !important; opacity: .38 !important; }
${H} table tbody tr:hover > td { background: ${RAISED} !important; transition: background .12s ease; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${ORANGE} !important; }

/* ── charts: hairline grid, warm ticks, solid tooltips ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${L(.06)} !important; stroke-dasharray: 2 5; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-size: 11px; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 1.75px; stroke-linecap: round; stroke-linejoin: round; }
${H} #pmoActualFill stop:first-child { stop-opacity: .30; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${L(.06)} !important; stroke: ${L(.18)}; }
${H} .recharts-reference-line line { stroke: ${LIGHT} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${H} .recharts-tooltip-wrapper > div { background: ${HI} !important; border: 1px solid ${L(.10)} !important; }

/* ── the moment, once per session: lights on ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: obsIgnite 1.2s cubic-bezier(.16,1,.3,1) both, obsBreathe 24s ease-in-out 1.2s infinite alternate; }
@keyframes obsIgnite { from { opacity: 0; scale: 1 .8 } to { opacity: 1; scale: 1 1 } }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { width: 144px; margin-left: -120px;
  background: linear-gradient(90deg, transparent, ${L(.35)} 70%, ${ORANGE} 83.4%) right / 100% 2px no-repeat;
  animation: obsNeedle .9s cubic-bezier(.16,1,.3,1) .3s both; }
@keyframes obsNeedle { 0% { translate: -60vw 0; opacity: 0 } 15% { opacity: 1 } 80% { opacity: 1 } 100% { translate: 0 0; opacity: .9 } }
${CARDS_AFTER} { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none; z-index: 1;
  background: linear-gradient(180deg, ${LIGHT}, transparent 70%); opacity: 0;
  -webkit-mask: ${ringMask}; -webkit-mask-composite: xor; mask: ${ringMask}; mask-composite: exclude; }
${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after { animation: obsRim .8s ease-in-out .6s both; }
${[2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${n}) > div::after { animation-delay: ${600 + (n - 1) * 50}ms; }`).join("\n")}
@keyframes obsRim { 0% { opacity: 0 } 45% { opacity: .8 } 100% { opacity: 0 } }

/* ── reduced motion: the still frame ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; opacity: .9; translate: 0 0; scale: 1 1; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; translate: 0 0; width: 24px; margin-left: 0; background: ${ORANGE}; opacity: .9; }
${H}[data-calm] [data-sidebar]::before { animation: none; scale: 1 1; }
${H}[data-calm] [data-sidebar]::after { translate: 0 0; opacity: .30; transition: none; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { animation: none; opacity: 0; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] > .pmo-scan { background: linear-gradient(90deg, ${L(.10)}, ${L(.02)}) top / 100% 1px no-repeat;
    -webkit-mask: linear-gradient(200deg, #000, transparent 45%); mask: linear-gradient(200deg, #000, transparent 45%); }
  ${H} [data-tour="hero"] > .pmo-scan::before { animation: none !important; translate: 0 0; opacity: .45; inset: -4% -34% 45% 22%; will-change: auto; }
  ${H} [data-tour="hero"] > .pmo-scan::after { animation: none !important; translate: 0 0; }
  ${H} [data-sidebar]::before { background: linear-gradient(180deg, transparent, ${L(.30)} 30%, ${L(.30)} 70%, transparent) right / 1px 100% no-repeat; }
  ${H} [data-sidebar]::after { display: none; }
  ${H} [data-tour="projects-hero"]::before { opacity: .45; }
}
`,
    live(o) { live(o, 1700, 900); },
  };
  return cache;
}
