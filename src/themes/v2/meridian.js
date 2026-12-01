// Meridian (Version 2.0, preview only). Fintech-grade clarity in Riphah's own colours: navy ink on white, crisp
// white cards lifted by navy-tinted shadows, tabular figures, and one straight, finely striated ribbon in the crest's
// teal, sky and gold, with hairline latitude ticks under it. A single vertical meridian line answers the pointer.
// Nothing here runs until the builder is called (R1): the production bundle, which drops V2, carries none of it.
import { chrome2, font, live } from "./kit2.js";

let cache = null;

export default function meridian() {
  if (cache) return cache;
  const K = "meridian", H = `html[data-theme="${K}"]`;
  // palette
  const INK = "#0B2545", INK2 = "#1C3557", MUTED = "#3E5470", DIM = "#586A80";
  const COBALT = "#2457D6", COBALT2 = "#3A6BE3", TEAL = "#14A3A8", SKY = "#6CB4EE", GOLD = "#D4A440";
  const LINE = "#DDE4EC", PAGE = "#F5F8FB", HI = "#EEF2F7";
  // the ribbon and its latitude ticks
  const RIB = `linear-gradient(90deg, ${TEAL}, ${SKY} 55%, ${GOLD})`;
  const RIB_WIDE = `linear-gradient(90deg, ${TEAL}, ${SKY} 30%, ${GOLD} 50%, ${TEAL} 70%, ${SKY} 90%)`;
  const RIB_FADE = `linear-gradient(90deg, rgba(20,163,168,.12), rgba(108,180,238,.12) 30%, rgba(212,164,64,.12) 50%, rgba(20,163,168,.12) 70%, rgba(108,180,238,.12) 90%)`;
  const STRIA = "repeating-linear-gradient(90deg, rgba(255,255,255,.24) 0 1px, transparent 1px 4px)";
  const TICKS = (a, step) => `repeating-linear-gradient(90deg, rgba(11,37,69,${a}) 0 1px, transparent 1px ${step}px)`;
  // phones get a stiller, flatter KPI shadow (the token is fixed per page load)
  const phone = typeof matchMedia === "function" && matchMedia("(max-width: 719px)").matches;
  const SH = phone ? "0 1px 3px rgba(11,37,69,.14)" : "0 1px 2px rgba(11,37,69,.07), 0 4px 10px -4px rgba(11,37,69,.12)";
  const SH_LG = "0 2px 4px rgba(11,37,69,.06), 0 16px 32px -12px rgba(11,37,69,.22)";

  cache = {
    key: K, name: "Meridian", mode: "light", group: "2.0",
    blurb: "Fintech-grade clarity in Riphah's own colours: navy ink on white, crisp cards and one straight striated meridian ribbon.",
    swatch: { side: "#FFFFFF", page: PAGE, hero: "#FFFFFF", accent: COBALT, line: TEAL },
    fonts: [
      font("Schibsted Grotesk", "v2/meridian-schibsted.woff2", "400 900"),
      font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800"),
    ],
    // Schibsted's tabular figures also make . , : % digit-wide ("1 . 037"); a tiny face built from the shared Inter Tight
    // file supplies just those four marks (unicode-range), so figures stay tabular and the punctuation stays tight.
    font: { display: "'Meridian Punct', 'Schibsted Grotesk', 'Inter', sans-serif", mono: "'JetBrains Mono', ui-monospace, monospace" },
    type: {
      display: { fontWeight: 650, letterSpacing: "-0.02em" },
      h1: { fontWeight: 650, letterSpacing: "-0.02em" },
      h2: { fontWeight: 650, letterSpacing: "-0.02em" },
      metricXL: { fontFamily: "'Meridian Punct', 'Schibsted Grotesk', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: "'Meridian Punct', 'Schibsted Grotesk', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: "'Meridian Punct', 'Schibsted Grotesk', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontSize: 10.5, letterSpacing: "0.06em" },
    },
    r: { sm: 6, md: 8, lg: 12, xl: 14 },
    brand: { blue: COBALT, blueBright: COBALT2, gold: "#C9962F", goldDeep: "#A67A1E", blueText: "#1D47B0", goldText: "#8A6516" },
    data: { positive: "#1E9E78", info: "#3A86D9", warning: "#D99A1E", danger: "#D63B57", violet: "#6E56CF", cyan: "#129BB8", neutral: "#8796A8" },
    dataText: { positive: "#0B7A5C", info: "#1F5FBF", warning: "#8F5E00", danger: "#B4263F", violet: "#5B3FD6", cyan: "#0B6F86", neutral: DIM },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: "#FFFFFF", surfaceRaised: "#FFFFFF", surfaceHi: HI,
      surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: "#FFFFFF", sidebarFg: MUTED, sidebarFgSoft: DIM, sidebarFgOn: INK, sidebarName: INK,
      sidebarBorder: LINE, sidebarHover: PAGE, sidebarLogoFilter: "none",
      header: "#FFFFFFF7",
      border: LINE, borderStrong: "#C3CEDA", borderAccent: "#2457D655",
      text: INK, textSoft: INK2, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: "#CFD8E3", inputFocus: COBALT,
      rowAlt: "transparent", rowHover: PAGE, rowActive: "#EAF0FC",
      shadowSm: "0 1px 1px rgba(11,37,69,.06), 0 2px 4px -1px rgba(11,37,69,.08)",
      shadow: SH, shadowLg: SH_LG,
      glowSoft: (c) => `0 0 0 1px ${c}59, 0 4px 10px -4px rgba(11,37,69,.12)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 10px 24px -10px ${c}66`,
      wash: "14", washStrong: "24", badge: "1A", ring: "55", glow: "30",
      goldText: "#8A6516", cursorLight: "rgba(36,87,214,.035)", cursorLightHero: "rgba(36,87,214,.04)",
      ambient: "none",
      hero: "#FFFFFF", heroBorder: LINE,
      heroFg: INK, heroFgSoft: INK2, heroFgMuted: MUTED, heroFgDim: DIM,
      heroDivider: LINE, heroAccent: INK,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: COBALT, blueBright: COBALT2, gold: "#C9962F",
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: "#EAF0FC", navShadow: "none", navOn: INK,
      rail: COBALT, railGlow: "none", tile: "transparent", icon: COBALT, hoverIcon: INK, hoverTile: HI,
      tabOn: COBALT,
      tabArt: `background: ${RIB} top / 100% 2px no-repeat, linear-gradient(${LINE}, ${LINE}) 0 2px / 100% 1px no-repeat, #FFFFFF;`,
    }) + `
@font-face { font-family: 'Meridian Punct'; src: url(${import.meta.env.BASE_URL}themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0025, U+002C, U+002E, U+003A; }
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} body, ${H} table { font-variant-numeric: tabular-nums; }

/* ── sidebar: white, a hairline edge, the ribbon and its ticks across the top ── */
${H} [data-sidebar] { border-right: 1px solid ${LINE} !important; box-shadow: none !important; }
${H} [data-sidebar]::before { background: ${RIB} top / 100% 3px no-repeat, ${TICKS(.22, 12)} 0 3px / 100% 4px no-repeat; transform-origin: left; }
${H} [data-sidebar]::after { inset: 0 0 auto 0; height: 120px;
  background: radial-gradient(60% 50% at 50% 50%, rgba(36,87,214,.07), transparent 70%);
  translate: 0 calc(var(--sy, 100px) - 60px); opacity: 0; transition: opacity .4s ease; }
${H} [data-sidebar][data-near]::after { opacity: 1; }
${H}[data-arrive] [data-sidebar]::before { animation: merArrive .8s cubic-bezier(.16,1,.3,1) both; }
@keyframes merArrive { from { scale: 0 1 } to { scale: 1 1 } }
${H} [data-sidebar] [data-nav] { border-radius: 8px !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { left: 0 !important; top: 8px !important; bottom: 8px !important; width: 3px !important; border-radius: 0 3px 3px 0 !important; }
/* avatar, role, badges, dashes (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${COBALT}, ${INK}) !important; color: #FFFFFF !important;
  box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 3px ${LINE} !important; }
${H} [data-role-label] { background: ${COBALT} !important; color: #FFFFFF !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${COBALT} !important; color: #FFFFFF !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${COBALT} !important; color: #FFFFFF !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${GOLD} !important; opacity: 1 !important; }

/* ── top bar ── */
${H} [data-topbar] { border-bottom: 1px solid ${LINE} !important; box-shadow: none !important; }
${H} [data-tour="page-title"] { font-weight: 650; letter-spacing: -0.02em; }

/* ── phone tab bar: white, the ribbon and a hairline on top, the active tab in cobalt ── */
${H} #pmo-bottom-tabs { box-shadow: 0 -6px 16px -12px rgba(11,37,69,.25) !important; border-top: 0 !important; }
/* the active tab's top bar is a short centred cobalt key (the portal's own live dot, reshaped), so the ribbon above
   the bar never reads as a progress bar filled up to the active tab */
${H} #pmo-bottom-tabs button.pmo-hot { box-shadow: none !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 30px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; top: 0 !important;
  background: ${COBALT} !important; box-shadow: none !important; opacity: 1 !important; animation: none !important; }

/* ── the dashboard hero: the meridian ribbon across the top edge, latitude ticks under it ── */
${H} [data-tour="hero"] { box-shadow: ${SH} !important; }
${H} [data-tour="hero"] > .pmo-scan {
  background: ${TICKS(.30, 80)} 0 6px / 100% 8px no-repeat, ${TICKS(.20, 16)} 0 6px / 100% 5px no-repeat;
  -webkit-mask: linear-gradient(#000, #000) 0 0 / 100% 6px no-repeat, linear-gradient(90deg, transparent 0 28%, #000 62%);
          mask: linear-gradient(#000, #000) 0 0 / 100% 6px no-repeat, linear-gradient(90deg, transparent 0 28%, #000 62%); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: 0 -10% auto -10%; height: 46px; border-radius: 0;
  background: ${STRIA} 0 0 / 100% 6px no-repeat, ${RIB_WIDE} 0 0 / 100% 6px no-repeat, ${RIB_FADE};
  -webkit-mask: linear-gradient(180deg, #000 0 6px, rgba(0,0,0,.25) 7px, transparent 46px);
          mask: linear-gradient(180deg, #000 0 6px, rgba(0,0,0,.25) 7px, transparent 46px);
  transform-origin: left; animation: merDrift 60s ease-in-out infinite alternate; }
@keyframes merDrift { from { translate: -4% 0 } to { translate: 4% 0 } }
/* the meridian: one hairline that follows the pointer across the hero */
${H} [data-tour="hero"] > .pmo-scan::after { inset: 0 auto 0 0; width: 1px; border-radius: 0;
  background: linear-gradient(180deg, ${COBALT} 0 14px, rgba(36,87,214,.35) 20px, rgba(36,87,214,0) 34px);
  translate: var(--lx, -99px) 0; opacity: 0; transition: opacity .4s ease, translate .15s ease-out; will-change: transform, opacity; }
${H} [data-tour="hero"][data-lit] > .pmo-scan::after { opacity: .8; }
/* the verdict's halo: its own colour, barely there, so the status text keeps its contrast */
/* no halo behind the verdict: the status text sits on pure white at full contrast; its dot still breathes */
${H} .pmo-verdict::before { display: none; }
${H} .pmo-verdict, ${H} [data-tour="detail-hero"] h2 { font-weight: 650; letter-spacing: -0.02em; }

/* ── the signature moment: the meridian line ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: merDraw .9s cubic-bezier(.16,1,.3,1) both, merDrift 60s ease-in-out 1s infinite alternate; }
@keyframes merDraw { from { scale: 0 1 } to { scale: 1 1 } }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { animation: merSweep 1.2s cubic-bezier(.45,.05,.3,1) both; }
@keyframes merSweep { 0% { translate: 0 0; opacity: .6 } 85% { opacity: .6 } 100% { translate: 1600px 0; opacity: 0 } }
${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 12px; background: linear-gradient(${COBALT}, ${COBALT}) top / 100% 2px no-repeat;
  border-radius: 11px 11px 0 0; pointer-events: none; z-index: 1;
  transform-origin: left; scale: 0 1; animation: merBeat .9s cubic-bezier(.16,1,.3,1) .45s both; }
${[2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${n}) > div::after { animation-delay: ${450 + (n - 1) * 50}ms; }`).join("\n")}
@keyframes merBeat { 0% { scale: 0 1; opacity: 1 } 55% { scale: 1 1; opacity: 1 } 100% { scale: 1 1; opacity: 0 } }

/* ── projects strip and project header: the ribbon, static ── */
${H} [data-tour="projects-hero"]::before { background: ${RIB} top / 100% 3px no-repeat; }
${H} div:has(> [data-tour="detail-hero"])::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${RIB} top / 100% 3px no-repeat, ${TICKS(.22, 12)} 0 3px / 100% 4px no-repeat; }

/* ── cards: white, lifted only by the navy-tinted shadow tokens ── */
/* every KPI-style card (dashboard, Campus, Cashflows, Investments) is plain white: the wash gradient goes, the status
   hairline and the token shadows carry the colour */
${H} div[style*="linear-gradient(158deg"] { background-image: none !important; background-color: #FFFFFF !important; }
/* the status hairline ran straight across the rounded top corners and stuck out past the curve: drawn as the top 2 px
   of a 12 px box with the card's inner radius, it now follows the corner exactly */
${H} div[style*="linear-gradient(158deg"] > div[style*="height: 2px"] { height: 12px !important; border-radius: 11px 11px 0 0 !important;
  background-size: 100% 2px !important; background-repeat: no-repeat !important; pointer-events: none; }
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(90deg, ${COBALT}, ${TEAL}) !important; box-shadow: none !important; }
${H} [role="tooltip"] { box-shadow: ${SH_LG} !important; border-color: ${LINE} !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${LINE} !important; box-shadow: ${SH_LG} !important; }

/* the edit pencil leaves the label row and waits at the card's foot (its own inline opacity still wakes it on hover),
   so the label gets the width; labels track a touch tighter so "DF RECOMMENDED" fits its two lines */
${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
${H} [data-kpi] div[title][style*="line-clamp"] { letter-spacing: .05em !important; }
/* seven KPI cards: one row only where every label fits (>= 1600 px); on laptops a calm 4 + 3 block on a 12-column grid
   (never six and an orphan), and on phones the seventh card takes the full width */
@media (min-width: 1100px) and (max-width: 1599px) {
  ${H} [data-tour="kpi-strip"]:has(> div:nth-child(7):last-child) { grid-template-columns: repeat(12, minmax(0, 1fr)) !important; }
  ${H} [data-tour="kpi-strip"]:has(> div:nth-child(7):last-child) > div { grid-column: span 3; }
  ${H} [data-tour="kpi-strip"]:has(> div:nth-child(7):last-child) > div:nth-child(n+5) { grid-column: span 4; }
}
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"]:has(> div:nth-child(7):last-child) > div:last-child { grid-column: 1 / -1; }
}
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }
/* the "View projects" cue and the sidebar's notification note were faded with opacity (2.3:1 and 4.1:1 on white): full strength */
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: ${DIM} !important; background: ${PAGE} !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] b { color: ${MUTED}; }
/* ── tables: a bank statement ── */
${H} table thead th { background: ${PAGE} !important; color: ${MUTED} !important; font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .06em !important;
  box-shadow: inset 0 -1px 0 ${LINE} !important; }
${H} table tbody td { border-bottom-color: #EEF2F6 !important; }
${H} table tbody tr:hover > td { background-color: ${PAGE}; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${COBALT} !important; }
/* the name cell's "Open" fade was drawn in white on the tinted row: it fades into the row's own tint */
${H} table tbody tr:hover > td > span[aria-hidden="true"][style*="linear-gradient(90deg, transparent"] { background: linear-gradient(90deg, transparent, ${PAGE} 55%) !important; }

/* ── charts ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${LINE} !important; stroke-dasharray: 3 4; }
${H} .recharts-cartesian-grid-vertical, ${H} .recharts-cartesian-axis-line { display: none; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${DIM} !important; font-size: 11px; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2px; stroke-linecap: round; stroke-linejoin: round; }
${H} #pmoActualFill stop:first-child { stop-color: ${COBALT}; stop-opacity: .20; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} .recharts-sector { stroke: #FFFFFF; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(36,87,214,.06); stroke: rgba(36,87,214,.35); }
${H} .recharts-reference-line line { stroke: ${INK} !important; stroke-dasharray: 4 4; }

/* ── phones: the ribbon static at the top, no fade, no meridian ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] > .pmo-scan { -webkit-mask: none; mask: none; background: ${TICKS(.22, 12)} 0 3px / 100% 4px no-repeat; }
  ${H} [data-tour="hero"] > .pmo-scan::before { inset: 0 0 auto 0; height: 3px; -webkit-mask: none; mask: none; background: ${RIB} 0 0 / 100% 3px no-repeat; animation: none !important; scale: 1 1; translate: 0 0; }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
}
/* ── reduced motion: the still pose (R8) ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; translate: 0 0; scale: 1; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { display: none; }
${H}[data-calm] [data-sidebar]::before { animation: none; scale: 1; }
${H}[data-calm] [data-sidebar]::after { display: none; }
`,
    live(o) { live(o, 1500, 900); },
  };
  return cache;
}
