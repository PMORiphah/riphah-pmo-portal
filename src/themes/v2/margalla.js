// Margalla (Version 2.0, preview only). Islamabad modernism, abstracted: white folded concrete planes in real concrete
// greys with crisp 1 px ridges, Margalla-green hills in a dark green sidebar, sky blue and sandstone as the only accents.
// Daylight moves slowly across the folds; a cloud shadow drifts over the hills. Never a building outline, never a
// named landmark, never low-poly. Nothing runs until the builder is called (R1).
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

export default function margalla() {
  if (cache) return cache;
  const K = "margalla", H = `html[data-theme="${K}"]`;
  // palette
  const INK = "#1D2A23", INK2 = "#2E3C34", MUTED = "#4F6156", FOREST = "#1D3127", PINE = "#2F4A3A";
  const GREEN = "#2F6B4E", GREEN2 = "#3A7D5C", SKY = "#2E6E9E", SAND = "#D9A066", SAND_DEEP = "#A0582A";
  const PAGE = "#EEF1EC", HI = "#F7F9F6", RIDGE = "#355440";
  const C1 = "#F7F9F6", C2 = "#E1E6DF", C3 = "#D3DAD2"; // concrete: lit, half-lit, shade

  // ── the five folded planes (1200 x 120, drawn on the right 55%; stretched to the hero, strokes stay 1 px) ──
  // Five planes folded about one long diagonal ridge (A-B): a lit, board-marked plane on the sun side, a shade plane
  // beyond the ridge, half-lit planes past each valley fold. Ordered so the Total CAPEX figure sits on light planes.
  const P = {
    f0: "560,-10 930,-10 720,130",    // sun side of the ridge, lit
    f1: "560,-10 720,130 480,130",    // past the valley fold, half-lit
    f2: "930,-10 720,130 990,130",    // beyond the ridge, in shade
    f3: "930,-10 1210,-10 990,130",   // half-lit
    f4: "1210,-10 1210,130 990,130",  // lit corner
  };
  const ridges = "M560 -10L720 130M930 -10L720 130M930 -10L990 130M990 130L1210 -10M560 -10L480 130";
  const NS = "vector-effect='non-scaling-stroke'";
  const board = (y0, y1, step) => { let d = ""; for (let y = y0; y <= y1; y += step) d += `M470 ${y}H1210`; return d; };
  const folds = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 120' preserveAspectRatio='none'>
<defs><clipPath id='c'><polygon points='${P.f0}'/><polygon points='${P.f1}'/><polygon points='${P.f2}'/><polygon points='${P.f3}'/><polygon points='${P.f4}'/></clipPath></defs>
<polygon points='${P.f0}' fill='${C1}'/><polygon points='${P.f1}' fill='${C2}'/><polygon points='${P.f2}' fill='${C3}'/><polygon points='${P.f3}' fill='${C2}'/><polygon points='${P.f4}' fill='${C1}'/>
<g clip-path='url(#c)'><path d='${board(6, 120, 9)}' stroke='#1D2A23' stroke-opacity='.04' fill='none' ${NS}/></g>
<path d='${ridges}' stroke='#1D2A23' stroke-opacity='.14' fill='none' ${NS}/>
<path d='M927.6 -10L717.6 130' stroke='#FFFFFF' stroke-opacity='.95' fill='none' ${NS}/></svg>`);
  // the lit facets: daylight warms the sun-facing planes and lifts the lower right one; the fold into shade stays dark
  const lit = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 120' preserveAspectRatio='none'>
<polygon points='${P.f0}' fill='#FFF8EE'/><polygon points='${P.f4}' fill='#FFF8EE'/><polygon points='${P.f1}' fill='#FFFFFF' fill-opacity='.5'/><polygon points='${P.f3}' fill='#FFFFFF' fill-opacity='.5'/></svg>`);
  // one fold for the projects strip and the project header (top-right corner): the same fold, smaller: a lit plane fading in from the left, the ridge with its arris, a half-lit plane beyond
  const corner = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 140' preserveAspectRatio='none'>
<defs><linearGradient id='l' x1='0' x2='1'><stop offset='0' stop-color='${C1}' stop-opacity='0'/><stop offset='.55' stop-color='${C1}'/></linearGradient>
<linearGradient id='v' x1='0' x2='1'><stop offset='0' stop-color='#1D2A23' stop-opacity='0'/><stop offset='1' stop-color='#1D2A23' stop-opacity='.1'/></linearGradient></defs>
<polygon points='60,-5 320,-5 225,145 10,145' fill='url(#l)'/><polygon points='320,-5 410,-5 410,145 225,145' fill='${C2}'/>
<path d='M140 -5L90 145' stroke='url(#v)' fill='none' ${NS}/>
<path d='M320 -5L225 145' stroke='#1D2A23' stroke-opacity='.15' fill='none' ${NS}/><path d='M318.2 -5L223.2 145' stroke='#FFFFFF' stroke-opacity='.95' fill='none' ${NS}/></svg>`);

  // ── the Margalla hills: three ridges, back to front, with 1 px crest lines (the back crest is the faintest, so nav
  //    text keeps 7:1 even where it crosses it) ──
  const back = "M0 118C28 104 52 76 90 80C122 84 146 50 182 58C208 64 228 86 244 80";
  const mid = "M0 170C36 150 70 162 108 142C146 122 188 150 244 130";
  const front = "M0 236C48 214 100 230 150 212C188 198 220 214 244 204";
  const hills = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 244 300' preserveAspectRatio='xMidYMax slice'>
<path d='${back}V300H0Z' fill='${RIDGE}'/><path d='${mid}V300H0Z' fill='#2A4535'/><path d='${front}V300H0Z' fill='#1A2C22'/>
<g fill='none' stroke='#EEF1EC'><path d='${back}' stroke-opacity='.035'/><path d='${mid}' stroke-opacity='.1'/><path d='${front}' stroke-opacity='.12'/></g></svg>`);
  // the tab bar's top edge: one gentle ridge profile
  const ridgeBand = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 10' preserveAspectRatio='none'><path d='M0 6C60 2 110 7 170 3C230 0 300 6 400 2V10H0Z' fill='${RIDGE}'/></svg>`);

  // ── the architectural chamfer on featured cards ──
  // The cut paints the corner in the page colour (over the card's own hairline) and draws the new 1 px edge,
  // so the card reads as a chamfered slab, not a folded note. Vector, so it stays sharp at 1x and 3x.
  const cut = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='19' height='19' viewBox='0 0 19 19'><polygon points='2,0 19,0 19,17' fill='${PAGE}'/><path d='M2 0L19 17' stroke='#1D2A23' stroke-opacity='.2' stroke-width='1.3' fill='none'/></svg>`);
  const flash = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='19' height='19' viewBox='0 0 19 19'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#FFF4E4' stop-opacity='0'/><stop offset='.5' stop-color='#FFF4E4'/><stop offset='1' stop-color='#FFF4E4' stop-opacity='0'/></linearGradient></defs><polygon points='0,0 2,0 19,17 19,19' fill='url(#g)'/><path d='M2 0L19 17' stroke='${SAND}' stroke-width='1.6' fill='none'/></svg>`);
  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"].map((k) => `${H} [data-kpi="${k}"] > div`);
  const featured = FEAT.join(", ");
  const featuredAfter = FEAT.map((s) => s + "::after").join(", ");
  const featuredWrap = FEAT.map((s) => s.replace(" > div", "") + "::after");
  const LBL = "font-family: 'Instrument Sans', 'Inter', sans-serif; font-weight: 600; font-variation-settings: 'wdth' 85;";

  cache = {
    key: K, name: "Margalla", mode: "light", group: "2.0",
    blurb: "Islamabad modernism: white folded concrete planes against Margalla-green hills, with daylight moving across the folds.",
    swatch: { side: PINE, page: PAGE, hero: "#FFFFFF", accent: SAND, line: SKY },
    fonts: [font("Instrument Sans", "v2/margalla-instrumentsans.woff2", "400 700")],
    font: { display: "'Instrument Sans', 'Inter', sans-serif" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.015em", fontVariationSettings: "'wdth' 90" },
      h1: { fontWeight: 600, letterSpacing: "-0.015em", fontVariationSettings: "'wdth' 90" },
      h2: { fontWeight: 600, letterSpacing: "-0.015em", fontVariationSettings: "'wdth' 90" },
      label: { fontFamily: "'Instrument Sans', 'Inter', sans-serif", fontWeight: 600, fontSize: 10.5, letterSpacing: "0.08em", fontVariationSettings: "'wdth' 85" },
      metricXL: { fontFamily: "'Instrument Sans', 'Inter', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariationSettings: "'wdth' 92", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: "'Instrument Sans', 'Inter', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariationSettings: "'wdth' 92", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: "'Instrument Sans', 'Inter', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariationSettings: "'wdth' 92", fontVariantNumeric: "tabular-nums lining-nums" },
    },
    r: { sm: 4, md: 8, lg: 10, xl: 12 },
    brand: { blue: SKY, blueBright: "#3A82B8", gold: SAND, goldDeep: SAND_DEEP, blueText: "#1E5A86", goldText: "#8A5418" },
    data: { positive: "#2C6B4E", info: SKY, warning: "#C98A3E", danger: "#B23A3A", violet: "#6A5AA8", cyan: "#2A7F8F", neutral: "#7A877F" },
    dataText: { positive: "#2C6B4E", info: "#1E5A86", warning: "#7E4C14", danger: "#A23232", violet: "#5A4A98", cyan: "#1F6A78", neutral: MUTED },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: "#FFFFFF", surfaceRaised: "#FFFFFF", surfaceHi: HI,
      surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: `linear-gradient(180deg, ${PINE}, ${FOREST})`, sidebarFg: "#F4F6F2", sidebarFgSoft: "#D0DCD3",
      sidebarFgOn: FOREST, sidebarName: "#FFFFFF",
      sidebarBorder: "rgba(238,241,236,.12)", sidebarHover: "rgba(238,241,236,.07)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#FFFFFFF7",
      border: "#1D2A2314", borderStrong: "#1D2A2326", borderAccent: "#2F6B4E55",
      text: INK, textSoft: INK2, muted: MUTED, dim: MUTED, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: "#1D2A2322", inputFocus: SKY,
      rowAlt: "transparent", rowHover: "#2E6E9E0F", rowActive: "#2F6B4E14",
      shadowSm: "0 1px 0 #FFFFFF inset, 0 6px 14px -10px rgba(29,42,35,.28), 0 0 0 1px rgba(29,42,35,.07)",
      shadow: "0 1px 0 #FFFFFF inset, 0 12px 26px -18px rgba(29,42,35,.32), 0 0 0 1px rgba(29,42,35,.08)",
      shadowLg: "0 24px 44px -22px rgba(29,42,35,.38), 0 0 0 1px rgba(29,42,35,.08)",
      glowSoft: (c) => `0 0 0 1px ${c}66, 0 12px 26px -18px rgba(29,42,35,.32)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 14px 28px -16px ${c}55`,
      wash: "18", washStrong: "28", badge: "1E", ring: "55", glow: "30",
      goldText: SAND_DEEP, cursorLight: "rgba(46,110,158,.04)", cursorLightHero: "rgba(217,160,102,.06)",
      ambient: "none",
      hero: "linear-gradient(180deg, #FFFFFF, #E9EEE8)", heroBorder: "#1D2A231A",
      heroFg: INK, heroFgSoft: INK2, heroFgMuted: "#3E4F45", heroFgDim: "#3E4F45",
      heroDivider: "#1D2A231F", heroAccent: FOREST,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: GREEN, blueBright: GREEN2, gold: SAND,
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: PAGE, navShadow: "inset 0 1px 0 #FFFFFF", navOn: FOREST,
      rail: SAND, railGlow: "none", tile: "transparent", icon: GREEN, hoverIcon: "#FFFFFF", hoverTile: "transparent",
      tabOn: SAND,
      tabArt: `background: ${ridgeBand} top / 100% 10px no-repeat, linear-gradient(180deg, ${PINE}, ${FOREST});`,
    }) + `
${H} #pmo-bottom-tabs button.pmo-hot > span:last-child { color: #EEF1EC !important; }
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }

/* ── sidebar: board-marked concrete above, the Margalla hills below, a cloud shadow passing over them ── */
${H} [data-sidebar]::before {
  background: ${hills} bottom / 100% 34% no-repeat,
    repeating-linear-gradient(180deg, rgba(255,255,255,.04) 0 1px, transparent 1px 9px) top / 100% 40% no-repeat;
  -webkit-mask: linear-gradient(#000, #000) bottom / 100% 34% no-repeat, linear-gradient(180deg, #000, rgba(0,0,0,.6)) top / 100% 40% no-repeat;
          mask: linear-gradient(#000, #000) bottom / 100% 34% no-repeat, linear-gradient(180deg, #000, rgba(0,0,0,.6)) top / 100% 40% no-repeat; }
${H} [data-sidebar]::after { inset: auto -40% 0 -40%; height: 34%;
  background: radial-gradient(30% 60% at 50% 50%, rgba(0,0,0,.14), transparent 70%);
  animation: margCloud 70s linear infinite; }
@keyframes margCloud { 0% { translate: -50% 0; opacity: 0 } 8% { opacity: 1 } 92% { opacity: 1 } 100% { translate: 50% 0; opacity: 0 } }
${H}[data-arrive] [data-sidebar]::before { animation: margRise .9s cubic-bezier(.2,.7,.1,1) both; }
@keyframes margRise { from { translate: 0 10px; opacity: 0 } to { translate: 0 0; opacity: 1 } }
${H} [data-sidebar] [data-nav] { border-radius: 8px !important; }
/* avatar, role, badges, dashes (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${GREEN}, ${GREEN2}) !important; color: #FFFFFF !important;
  box-shadow: 0 0 0 2px rgba(238,241,236,.18) !important; }
${H} [data-role-label] { background: ${SAND} !important; color: ${FOREST} !important; border-color: transparent !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${SAND} !important; color: ${FOREST} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${SAND} !important; color: ${FOREST} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${SAND} !important; opacity: 1 !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }

/* ── top bar ── */
${H} [data-topbar] { border-bottom: 1px solid #1D2A231A !important; box-shadow: none !important; }
${H} [data-tour="page-title"] { font-weight: 600; letter-spacing: -0.015em; font-variation-settings: 'wdth' 90; }

/* ── the dashboard hero: five folded concrete planes on the right, daylight passing across them ── */
${H} [data-tour="hero"] > .pmo-scan {
  background: linear-gradient(180deg, rgba(143,184,216,.25), transparent) top / 100% 10px no-repeat;
  -webkit-mask: linear-gradient(90deg, transparent 40%, #000 70%);
          mask: linear-gradient(90deg, transparent 40%, #000 70%); }
${H} [data-tour="hero"] > .pmo-scan::before { background: ${folds} right center / min(100%, 1250px) 100% no-repeat; }
${H} [data-tour="hero"] > .pmo-scan::after { inset: 0 -12px; background: ${lit} right 12px center / min(calc(100% - 24px), 1250px) 100% no-repeat;
  opacity: .8; translate: calc((var(--px, .5) - .5) * 12px) 0; transition: translate .6s ease-out;
  animation: margDay 40s ease-in-out infinite alternate; will-change: opacity, transform; }
@keyframes margDay { from { opacity: .8 } to { opacity: .3 } }
${H} .pmo-verdict, ${H} [data-tour="detail-hero"] h2 { font-weight: 600; letter-spacing: -0.015em; font-variation-settings: 'wdth' 90; }
${H} .pmo-verdict { --vg: rgba(217,160,102,.45); }
/* a concrete-white halo under the hero's small print, so a ridge line never runs straight through a caption */
${H} [data-tour="hero"] :is(div, span):not(.pmo-verdict) { text-shadow: 0 0 1px rgba(247,249,246,.95), 0 0 5px rgba(247,249,246,.9); }

/* ── signature moment: sunrise across the folds; the featured chamfers catch the sun ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { animation: margSun 1.6s cubic-bezier(.2,.7,.1,1) backwards, margDay 40s ease-in-out 1.6s infinite alternate; }
@keyframes margSun { from { translate: -40px 0; opacity: 0 } }
${featuredWrap.join(", ")} { content: ""; position: absolute; top: -1px; right: -1px; width: 19px; height: 19px; pointer-events: none;
  background: ${flash} right top / 19px 19px no-repeat; opacity: 0; }
${featuredWrap.map((s, i) => `${H}[data-moment] ${s.slice(H.length + 1)} { animation: margCatch .7s ease-in-out ${1200 + i * 60}ms both; }`).join("\n")}
@keyframes margCatch { 0%, 100% { opacity: 0 } 45% { opacity: 1 } }

/* ── projects strip and project header: one fold in the top-right corner ── */
${H} [data-tour="projects-hero"]::before { background: ${corner} right top / min(44%, 460px) 100% no-repeat; }
${H} div:has(> [data-tour="detail-hero"])::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${corner} right top / min(44%, 520px) 100% no-repeat; opacity: .9; }

/* ── cards: white, lit from the top-left by the shadow token; featured cards carry the chamfer ── */
${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div { background-image: none !important; background-color: #FFFFFF !important; }
${featured} { border-top-right-radius: 0 !important; }
${featuredAfter} { content: ""; position: absolute; top: -2px; right: -2px; width: 19px; height: 19px; pointer-events: none;
  background: ${cut} right top / 19px 19px no-repeat; }
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(90deg, ${SAND} 0 10px, ${GREEN} 10px) !important; box-shadow: none !important; }
${H} [role="tooltip"] { border-color: #1D2A231F !important; box-shadow: 0 24px 44px -22px rgba(29,42,35,.38), 0 0 0 1px rgba(29,42,35,.08) !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid #2F6B4E55 !important; box-shadow: 0 18px 34px -20px rgba(29,42,35,.4) !important; }

/* ── AA in daylight: the sandstone and amber fills, where the portal uses them as text, take their ink variants ── */
${H} .pmo-world [style*="; color: rgb(217, 160, 102)"], ${H} .pmo-world [style^="color: rgb(217, 160, 102)"] { color: #8A5418 !important; }
${H} .pmo-world [style*="; color: rgb(201, 138, 62)"], ${H} .pmo-world [style^="color: rgb(201, 138, 62)"] { color: #7E4C14 !important; }
${H} .pmo-world [style*="; color: rgb(122, 135, 127)"], ${H} .pmo-world [style^="color: rgb(122, 135, 127)"] { color: ${MUTED} !important; }
/* the edit pencil waits at the card's foot on computers, so the condensed labels get the whole width */
@media (min-width: 720px) {
  ${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
}
/* the faded "View projects" cue at full strength (it was 2.3:1 on white) */
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; }

/* ── tables: a concrete header plate, board-marked ── */
${H} table thead th { background: repeating-linear-gradient(180deg, rgba(29,42,35,.03) 0 1px, transparent 1px 6px), #E4E9E2 !important; color: ${FOREST} !important;
  ${LBL} font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 #1D2A2326 !important; }
/* the header row stays at 34 px so the sticky filter row (top 36) never overlaps it */
${H} [data-tour="projects-thead"] > tr:first-child > th { padding-top: 11px !important; padding-bottom: 8.5px !important; line-height: 14px !important; }
${H} [data-tour="projects-thead"] > tr:first-child > th > span { vertical-align: middle; }
${H} table tbody td { border-bottom-color: #1D2A2312 !important; }
${H} table tbody tr:hover > td { background-color: #2E6E9E0F; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${GREEN} !important; }

/* ── charts: the place's palette, horizontal hairlines, tabular ticks ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: #1D2A2314 !important; stroke-dasharray: 0 !important; }
${H} .recharts-cartesian-grid-vertical, ${H} .recharts-cartesian-axis-line { display: none; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-color: ${SKY}; stop-opacity: .2; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} .recharts-sector { stroke: #FFFFFF; stroke-width: 2px; }
${H} .recharts-reference-line line { stroke: ${SAND_DEEP} !important; stroke-dasharray: 4 4; }

/* ── phones: the folds stand still on the right, no loops ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] > .pmo-scan {
    -webkit-mask: linear-gradient(90deg, transparent 30%, #000 78%), linear-gradient(180deg, #000 40%, transparent) top / 100% 230px no-repeat;
    -webkit-mask-composite: source-in;
            mask: linear-gradient(90deg, transparent 30%, #000 78%), linear-gradient(180deg, #000 40%, transparent) top / 100% 230px no-repeat;
            mask-composite: intersect; }
  ${H} [data-tour="hero"] > .pmo-scan::before { opacity: .6; background-position: right top; background-size: 640px 230px; }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
  ${H} [data-sidebar]::after { display: none; }
}
/* ── reduced motion: the still pose (R8) ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; opacity: .55; translate: 0 0; }
${H}[data-calm] [data-sidebar]::after { animation: none; opacity: 0; }
${H}[data-calm] [data-sidebar]::before { animation: none; opacity: 1; translate: 0 0; }
${featuredWrap.map((s) => `${H}[data-calm] ${s.slice(H.length + 1)}`).join(", ")} { animation: none; opacity: 0; }
`,
    live(o) { live(o, 2400, 900); },
  };
  return cache;
}
