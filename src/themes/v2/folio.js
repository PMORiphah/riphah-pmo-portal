// Folio (Version 2.0, preview only). The portal set like a modern annual report on bright, cool stock: true-black ink,
// an ink sidebar with a book-spine rule and an oxblood bookmark, engraved thick-thin rules, a hairline fiscal-year folio
// numeral in the masthead, ledger tables and one serif voice (Source Serif 4, optical sizes,
// real weights, tabular lining figures). Paper does not move: no loops, only a once-per-session "ink settles" moment.
// Nothing here runs until the builder is called (R1): the production bundle, which drops V2, carries none of it.
import { chrome2, font, live } from "./kit2.js";

let cache = null;

export default function folio() {
  if (cache) return cache;
  const K = "folio", H = `html[data-theme="${K}"]`;
  // palette: true-black ink on cool white stock, one oxblood accent
  const INK = "#111111", INK2 = "#2E2E2C", MUTED = "#555552", DIM = "#6A6A66";
  const PAGE = "#FAFAF8", HI = "#F2F2EF", SIDE = "#141414";
  const OX = "#8E3522", OX2 = "#A3402B", OXL = "#C46A55";
  const SERIF = "'Source Serif 4', 'Spectral', Georgia, serif";
  // the fiscal year the portal is in (July starts the new one), so the folio never goes stale
  const now = new Date(), y0 = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const FY = `${y0}–${String((y0 + 1) % 100).padStart(2, "0")}`;
  // engraved rules
  const RULE = (c, top, h) => `linear-gradient(${c}, ${c}) 0 ${top}px / 100% ${h}px no-repeat`;
  const THICK_THIN = `${RULE(INK, 0, 3)}, ${RULE(INK, 5, 1)}`;
  const COLS = "repeating-linear-gradient(90deg, #1111110D 0 1px, transparent 1px 8.333%)";
  const SH = "inset 0 1px 0 rgba(17,17,17,.70), 0 0 0 1px rgba(17,17,17,.10)";
  const SH_LG = "0 0 0 1px rgba(17,17,17,.12), 0 18px 40px -24px rgba(17,17,17,.35)";
  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"]
    .map((k) => `${H} [data-kpi="${k}"] > div`).join(", ");

  cache = {
    key: K, name: "Folio", mode: "light", group: "2.0",
    blurb: "The portal set like an annual report on bright cool stock: optical-size serif, engraved rules, a fiscal-year folio and ink-sharp figures.",
    swatch: { side: SIDE, page: PAGE, hero: "#FFFFFF", accent: OX, line: INK },
    fonts: [
      font("Source Serif 4", "v2/folio-sourceserif.woff2", "200 900"),
      font("Source Serif 4", "v2/folio-sourceserif-italic.woff2", "200 900", "italic"),
      font("IBM Plex Mono", "plex-mono-500.woff2", "500"),
    ],
    font: { display: SERIF, mono: "'IBM Plex Mono', ui-monospace, monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.01em" },
      h1: { fontWeight: 600, letterSpacing: "-0.01em" },
      h2: { fontWeight: 600, letterSpacing: "-0.01em" },
      metricXL: { fontFamily: SERIF, fontWeight: 600, letterSpacing: "-0.01em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: SERIF, fontWeight: 600, letterSpacing: "-0.01em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: SERIF, fontWeight: 600, letterSpacing: "-0.005em", fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontSize: 10.5, letterSpacing: "0.08em" },
    },
    r: { sm: 0, md: 2, lg: 2, xl: 4 },
    brand: { blue: "#2E5E8C", blueBright: "#3D6E9E", gold: OX, goldDeep: "#6E2818", blueText: "#2E5E8C", goldText: OX },
    data: { positive: "#3E8A66", info: "#3D6E9E", warning: "#C88F2A", danger: "#A8432E", violet: "#6E5B9A", cyan: "#3A8C93", neutral: "#8A8A84" },
    dataText: { positive: "#2F6B4F", info: "#2E5E8C", warning: "#8A5A12", danger: OX, violet: "#5B4A8E", cyan: "#1F6670", neutral: MUTED },
    tokens: {
      page: PAGE, pageAlt: "#F4F4F1", surface: "#FFFFFF", surfaceRaised: "#FFFFFF", surfaceHi: HI,
      surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: SIDE, sidebarFg: "#CFCFCB", sidebarFgSoft: "#A9A9A4", sidebarFgOn: PAGE, sidebarName: PAGE,
      sidebarBorder: "rgba(250,250,248,.12)", sidebarHover: "rgba(250,250,248,.06)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#FAFAF8F7",
      border: "#11111122", borderStrong: INK, borderAccent: "#8E352266",
      text: INK, textSoft: INK2, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: "#11111130", inputFocus: OX,
      rowAlt: "transparent", rowHover: HI, rowActive: "#EAEAE6",
      shadowSm: "0 0 #0000", shadow: SH, shadowLg: SH_LG,
      glowSoft: (c) => `inset 0 2px 0 ${c}, 0 0 0 1px ${c}66`,
      glowRingHover: (c) => `inset 0 2px 0 ${c}, 0 0 0 1.5px ${c}`,
      wash: "14", washStrong: "22", badge: "1A", ring: "55", glow: "22",
      goldText: OX, cursorLight: "transparent", cursorLightHero: "transparent",
      ambient: "none",
      hero: "#FFFFFF", heroBorder: "transparent",
      heroFg: INK, heroFgSoft: INK2, heroFgMuted: MUTED, heroFgDim: DIM,
      heroDivider: "#11111122", heroAccent: INK,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: OX, blueBright: OX2, gold: OX,
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: "transparent", navShadow: "none", navOn: PAGE,
      rail: "transparent", railExtra: "display: none !important;", tile: "transparent",
      icon: PAGE, hoverIcon: PAGE, hoverTile: "transparent", tabOn: PAGE,
      tabArt: `background: ${SIDE};`,
    }) + `
${H} body { background: ${PAGE} !important; font-variant-numeric: lining-nums tabular-nums; }
${H} .pmo-grid { display: none !important; }

/* ── sidebar: an ink spine with a double hairline rule and an oxblood bookmark ribbon ── */
${H} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${H} [data-sidebar]::before { background: linear-gradient(90deg, rgba(250,250,248,.2) 1px, transparent 1px 4px, rgba(250,250,248,.2) 4px 5px) right 8px top / 5px 100% no-repeat; }
${H} [data-sidebar]::after { inset: 0 28px auto auto; width: 6px; height: 72px; background: ${OX};
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%); will-change: auto; }
${H}[data-arrive] [data-sidebar]::after { animation: folRibbon .8s cubic-bezier(.2,.7,.2,1) both; will-change: transform; }
@keyframes folRibbon { from { translate: 0 -40px } to { translate: 0 0 } }
${H} [data-sidebar] [data-nav] { border-radius: 0 !important; }
/* the active page: its label underlined by a short oxblood rule, lightened for the ink */
${H} [data-sidebar] [data-nav][aria-current="page"] > div + span { flex: 0 1 auto !important; margin-right: auto; padding-bottom: 4px; margin-bottom: -4px;
  background: linear-gradient(${OXL}, ${OXL}) left bottom / 100% 2px no-repeat !important; }
${H} [data-sidebar] [data-tour="brand"] { box-shadow: none; }
/* avatar, role, badges and dashes (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: ${PAGE} !important; color: ${INK} !important; box-shadow: none !important;
  font-family: ${SERIF} !important; font-weight: 700 !important; }
${H} [data-role-label] { background: ${OX} !important; color: #FFFFFF !important; box-shadow: none !important; border-color: transparent !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${OX} !important; color: #FFFFFF !important; box-shadow: 0 0 0 1px rgba(250,250,248,.28) !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${OX} !important; color: #FFFFFF !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: ${OXL} !important; opacity: 1 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${OX} !important; opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: #A9A9A4 !important; }

/* ── top bar: a newspaper masthead's thin double rule ── */
${H} [data-topbar] { border-bottom: 0 !important; box-shadow: 0 1px 0 #11111130, 0 3px 0 ${PAGE}, 0 4px 0 #11111130 !important; }
/* where a full-width masthead (the projects strip, a project header) meets the top bar, its engraved rule takes over */
html:has([data-tour="projects-hero"], [data-tour="detail-hero"])[data-theme="${K}"] [data-topbar] { box-shadow: none !important; }
${H} [data-tour="page-title"] { font-weight: 600; letter-spacing: -0.01em; text-wrap: balance; }

/* ── phone tab bar: ink with light labels; the active tab carries a 2 px oxblood top rule ── */
${H} #pmo-bottom-tabs { border-top: 0 !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs button.pmo-hot { box-shadow: inset 0 2px 0 ${OXL}; }
${H} #pmo-bottom-tabs .pmo-live-dot { display: none !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }

/* ── the dashboard hero: a report masthead ── */
${H} [data-tour="hero"] { border-radius: 0 !important; box-shadow: inset 0 3px 0 ${INK}, inset 0 5px 0 #FFFFFF, inset 0 6px 0 ${INK}, inset 0 -1px 0 #11111130 !important; }
${H} [data-tour="hero"] > .pmo-scan { border-radius: 0 !important; background: ${COLS};
  -webkit-mask: linear-gradient(#000, #000) left 28px bottom 14px / 220px 2px no-repeat, linear-gradient(90deg, rgba(0,0,0,.35), #000 60%);
          mask: linear-gradient(#000, #000) left 28px bottom 14px / 220px 2px no-repeat, linear-gradient(90deg, rgba(0,0,0,.35), #000 60%); }
/* hairlines break around lettering, as in an engraved plate */
${H} [data-tour="hero"] :is(div, span), ${H} div:has(> [data-tour="detail-hero"]) :is(div, span, h2, button) { text-shadow: 0 0 2px #FFFFFF, 0 0 5px #FFFFFF; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding-bottom: 34px !important; } }
/* the fiscal-year folio: a large hairline numeral, cropped by the masthead, a touch of parallax under the hand */
${H} [data-tour="hero"] > .pmo-scan::before { content: "${FY}"; inset: auto; right: -0.06em; bottom: -0.28em; height: auto; border-radius: 0;
  font-family: ${SERIF}; font-weight: 300; font-size: 168px; line-height: 1; letter-spacing: -0.02em; white-space: nowrap;
  font-variation-settings: 'opsz' 60; font-optical-sizing: none; color: transparent; -webkit-text-stroke: 1px rgba(17,17,17,.12);
  translate: calc((var(--px, .5) - .5) * 10px) calc((var(--py, .5) - .5) * 6px); transition: translate .5s cubic-bezier(.2,.7,.2,1); }
/* the oxblood rule under the verdict */
${H} [data-tour="hero"] > .pmo-scan::after { inset: auto auto 14px 28px; width: 220px; height: 2px; border-radius: 0; background: ${OX}; transform-origin: left; }
/* the verdict: the true italic, an ink halo */
${H} .pmo-verdict { font-family: ${SERIF} !important; font-style: italic; font-weight: 500 !important; letter-spacing: -0.005em !important; }
${H} .pmo-verdict::before { background: radial-gradient(closest-side, rgba(17,17,17,.07), transparent); }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.01em !important; text-wrap: balance; }

/* ── the projects strip: the thick-thin rule and the column rules, static ── */
${H} [data-tour="projects-hero"] { box-shadow: inset 0 -1px 0 #11111130 !important; }
${H} [data-tour="projects-hero"]::before { border-radius: inherit; background: ${THICK_THIN}; }
${H} [data-tour="projects-hero"] { padding-top: 20px !important; }
/* ── the project header (R6): the thick-thin rule, and a smaller folio at the right ── */
${H} div:has(> [data-tour="detail-hero"])::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${THICK_THIN}; }
${H} div:has(> [data-tour="detail-hero"])::after { content: "${FY}"; position: absolute; inset: auto; right: 24px; top: 82px; z-index: 0; pointer-events: none; white-space: nowrap;
  font-family: ${SERIF}; font-weight: 300; font-size: 80px; line-height: 1; letter-spacing: -0.02em; font-variation-settings: 'opsz' 60; font-optical-sizing: none;
  color: transparent; -webkit-text-stroke: 1px rgba(17,17,17,.10); }
${H} div:has(> [data-tour="detail-hero"]) > * { position: relative; z-index: 1; }

/* ── cards: white columns, each ruled by an ink top line and a hairline box (the shadow token) ── */
${CARD} { background-image: none !important; background-color: #FFFFFF !important; }
/* every tinted card wash (KPI, Cashflows, Campus, Investments tiles) prints flat on the stock */
${H} .pmo-world [style*="linear-gradient(158deg"] { background-image: none !important; background-color: #FFFFFF !important; }
${FEAT} { background: linear-gradient(${INK}, ${INK}) top / 100% 2px no-repeat !important; background-color: #FFFFFF !important; }
${H} [data-tour="tab-strip"] > div:last-child { background: ${OX} !important; box-shadow: none !important; }
${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .035em !important; }
@media (max-width: 1599px) { ${H} [data-kpi] div[style*="line-clamp"] { font-size: 10px !important; letter-spacing: .03em !important; } }
/* tabs: no tinted plate behind the current tab, only the oxblood rule under it */
${H} [data-tour="tab-strip"] button[data-tab][style*="linear-gradient"] { background: transparent !important; }
${H} table span[style*="border-radius: 999px"], ${H} [data-tour="detail-badges"] span[style*="border-radius: 999px"], ${H} [data-project-card] span[style*="border-radius: 999px"] { border-radius: 2px !important; }
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; }
/* the edit pencil waits at the card's foot (its own inline opacity still wakes it), so the uppercase labels get the width */
@media (min-width: 1340px) {
  ${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
}
/* on a laptop the seven columns stay one ruled row: the icon tiles give their width to the words (a report needs no pictograms) */
@media (min-width: 1260px) and (max-width: 1339px) {
  ${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(7, minmax(0, 1fr)) !important; }
  ${H} [data-tour="kpi-strip"] [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { display: none !important; }
}
@media (min-width: 720px) {
  ${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div { padding-left: 13px !important; padding-right: 12px !important; }
}
${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
@media (max-width: 719px) { ${H} [data-kpi] button[aria-label^="Edit"] { right: 4px; bottom: 4px; background: transparent !important; border-color: transparent !important; } }
/* print inks used as text are set in their darker press colour, so every word clears 4.5:1 on the stock */
${H} [style*="color: rgb(200, 143, 42)"] { color: #8A5A12 !important; }
${H} [style*="color: rgb(62, 138, 102)"] { color: #2F6B4F !important; }
${H} [style*="color: rgb(58, 140, 147)"] { color: #1F6670 !important; }
${H} [style*="color: rgb(138, 138, 132)"] { color: ${MUTED} !important; }
/* print has no glow: primary buttons sit flat on the stock */
${H} button.pmo-focusable[style*="2px 10px"] { box-shadow: none !important; }
${H} [role="tooltip"] { box-shadow: ${SH_LG} !important; border: 1px solid ${INK} !important; border-radius: 2px !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${INK} !important; border-radius: 2px !important; box-shadow: ${SH_LG} !important; }

/* ── tables: a ledger, a double rule over the uppercase head, hairline rows ── */
${H} table thead th { background: #FFFFFF !important; color: ${INK} !important; font-family: 'Inter', sans-serif !important; font-size: 10.5px !important;
  text-transform: uppercase; letter-spacing: .08em !important; font-weight: 600 !important; line-height: 1.25 !important;
  box-shadow: inset 0 2px 0 ${INK}, inset 0 -1px 0 ${INK} !important; }
${H} table tbody td { border-bottom-color: #11111114 !important; }
${H} table tbody tr:hover > td { background-color: ${HI}; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${OX} !important; }
${H} table td, ${H} table th { font-variant-numeric: lining-nums tabular-nums; }

/* ── charts: print inks, horizontal hairlines, one ink baseline ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: #11111112 !important; stroke-dasharray: none !important; }
${H} .recharts-cartesian-grid-vertical { display: none; }
${H} .recharts-yAxis .recharts-cartesian-axis-line { display: none; }
${H} .recharts-xAxis .recharts-cartesian-axis-line { stroke: #11111199 !important; }
${H} .recharts-cartesian-axis-tick-line { stroke: #11111140; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-family: 'Inter', sans-serif; font-size: 10.5px; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop { stop-opacity: .12; }
${H} .recharts-sector { stroke: #FFFFFF; stroke-width: 2px; }
${H} .recharts-reference-line line { stroke: ${OX} !important; stroke-dasharray: 4 3; }
${H} .recharts-tooltip-cursor { fill: #11111108; stroke: #11111130; }

/* ── the signature moment, "Ink settles" ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: folPress .9s cubic-bezier(.2,.7,.1,1) both; will-change: transform, opacity; }
@keyframes folPress { from { translate: -8px -8px; opacity: 0 } to { translate: 0 0; opacity: 1 } }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { animation: folRule .7s cubic-bezier(.2,.7,.1,1) .3s both; }
@keyframes folRule { from { scale: 0 1 } to { scale: 1 1 } }
${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: ${INK}; pointer-events: none;
  transform-origin: left; scale: 0 1; animation: folBeat .8s cubic-bezier(.2,.7,.1,1) .35s both; }
${[2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${n}) > div::after, ${H}[data-moment] [data-tour="health-cards"] > div:nth-child(${n}) > div::after { animation-delay: ${350 + (n - 1) * 50}ms; }`).join("\n")}
@keyframes folBeat { 0% { scale: 0 1; opacity: 1 } 60% { scale: 1 1; opacity: 1 } 100% { scale: 1 1; opacity: 0 } }

/* ── phones: the folio in the top-right of the stacked masthead, no plate, nothing moves ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-bottom: 16px !important; }
  ${H} [data-tour="hero"] > .pmo-scan { background: ${COLS}; -webkit-mask: none; mask: none; }
  ${H} [data-tour="hero"] > .pmo-scan::before { writing-mode: vertical-rl; top: 20px; right: -0.24em; bottom: auto; font-size: 110px; translate: 0 0; transition: none; animation: none !important; }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
  ${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after { display: none; }
  ${H} [data-tour="page-title"] { font-size: 24px !important; }
  ${H} div:has(> [data-tour="detail-hero"])::after { display: none; }
}
/* ── reduced motion: fully static, which is the intended look (R8) ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; translate: 0 0; opacity: 1; transition: none; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; scale: 1 1; }
${H}[data-calm] [data-sidebar]::after { animation: none; translate: 0 0; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { display: none; }
`,
    live(o) { live(o, 1300, 900); },
  };
  return cache;
}
