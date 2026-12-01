// Nero Marble (Version 2.0, preview only). Black book-matched marble with fractal white veins and polished nickel
// details. Colour exists only for data (grey by default); the stone sits in the sidebar and the right half of the
// dashboard header; the polish lives in the nickel (rails, rules, the tab indicator, table header rules). Stone never
// moves: light moves only across the polish (a slow reflection down the sidebar, a specular under the hand).
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

export default function nero() {
  if (cache) return cache;
  const K = "nero", H = `html[data-theme="${K}"]`;

  // ── palette ──
  const PAGE = "#0F1011", PAGE_ALT = "#0C0D0E", SURF = "#17191A", RAISED = "#1E2122", HI = "#24282A", FLOAT = "#1B1E1F", INPUT = "#141617";
  const TEXT = "#ECE8E1", SOFT = "#C9C4BB", MUTED = "#A6A097", DIM = "#948F87";
  const NAVY = "#262A2C", NAVY_DEEP = "#121415";
  const NICKEL = "#D5DAD7", NICKEL_DEEP = "#A9B0AC", VERD = "#7CC7AE", BLUE = "#8FB6DA";
  const L = (a) => `rgba(236,232,225,${a})`;     // stone-white at alpha a
  const N = (a) => `rgba(213,218,215,${a})`;     // nickel at alpha a
  const W = (a) => `rgba(255,255,255,${a})`;

  // ── the veins: procedural, generated once here (never at module load) ──
  // An iso-band of fractal noise gives true branching veins of varying thickness: luminanceToAlpha, then a table
  // transfer that keeps only a thin band around the middle grey. A second, lower-frequency pass adds the soft
  // secondary veins. The slab is a <symbol> drawn twice, mirrored about the centre line: a book-match.
  const band = (n, peak) => Array.from({ length: n }, (_, i) => (i === (n - 1) / 2 ? peak : 0)).join(" ");
  const veinFilter = (id, x, y, w, h, o) => `<filter id='${id}' x='${x}' y='${y}' width='${w}' height='${h}' filterUnits='userSpaceOnUse' color-interpolation-filters='sRGB'>`
    + `<feTurbulence type='fractalNoise' baseFrequency='${o.f1}' numOctaves='5' seed='${o.seed}' result='a'/>`
    + `<feColorMatrix in='a' type='luminanceToAlpha' result='la'/>`
    + `<feComponentTransfer in='la' result='p'><feFuncA type='table' tableValues='${band(61, .9)}'/></feComponentTransfer>`
    + `<feComponentTransfer in='la' result='h'><feFuncA type='table' tableValues='${band(21, .9)}'/></feComponentTransfer>`
    + `<feTurbulence type='fractalNoise' baseFrequency='${o.f2 || "0.0018"}' numOctaves='4' seed='${o.seed + 7}' result='b'/>`
    + `<feColorMatrix in='b' type='luminanceToAlpha' result='lb'/>`
    + `<feComponentTransfer in='lb' result='s'><feFuncA type='table' tableValues='${band(31, .5)}'/></feComponentTransfer>`
    + `<feFlood flood-color='#E8E6E1' flood-opacity='${o.a2}'/><feComposite in2='s' operator='in' result='sc'/>`
    + `<feFlood flood-color='#E8E6E1' flood-opacity='${o.aH}'/><feComposite in2='h' operator='in' result='hc'/>`
    + `<feFlood flood-color='#F4F2EE' flood-opacity='${o.a1}'/><feComposite in2='p' operator='in' result='pc'/>`
    + `<feMerge><feMergeNode in='sc'/><feMergeNode in='hc'/><feMergeNode in='pc'/></feMerge></filter>`;
  // The noise is drawn in a rotated frame so the veins run on a diagonal, then clipped to the half-slab; the second
  // <use> mirrors it about the centre line, so every vein meets its twin at the seam (chevrons, as in a cut block).
  const half = (w, h, o) => {
    // the filter region is the half-slab's bounding box in the rotated frame (no wasted noise outside it)
    const t = Math.abs(o.rot) * Math.PI / 180, c = Math.cos(t), n = Math.sin(t);
    const bw = Math.ceil(w * c + h * n) + 2, bh = Math.ceil(w * n + h * c) + 2, x = Math.round(w / 2 - bw / 2), y = Math.round(h / 2 - bh / 2);
    return { defs: `${veinFilter("v", x, y, bw, bh, o)}<clipPath id='c'><rect width='${w}' height='${h}'/></clipPath>`,
      body: `<g clip-path='url(#c)'><g transform='rotate(${o.rot} ${w / 2} ${h / 2})'><rect x='${x}' y='${y}' width='${bw}' height='${bh}' filter='url(#v)'/></g></g>` };
  };
  const slab = (w, h, o) => { const s = half(w, h, o);
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${w * 2}' height='${h}' viewBox='0 0 ${w * 2} ${h}'><defs>${s.defs}<symbol id='s' overflow='visible'>${s.body}</symbol></defs><use href='#s'/><use href='#s' transform='translate(${w * 2} 0) scale(-1 1)'/></svg>`); };

  const SIDE_SLAB = slab(122, 900, { seed: 2027, rot: -55, f1: "0.003 0.012", a1: .22, aH: .045, a2: .07 });
  const HERO_SLAB = slab(600, 200, { seed: 2027, rot: -20, f1: "0.003 0.012", a1: .28, aH: .06, a2: .12 });
  // phones get their own narrow slab for the right edge of the header (book-matched, seam near the edge, clear of the text)
  const PHONE_SLAB = slab(110, 380, { seed: 2027, rot: -55, f1: "0.0042 0.015", f2: "0.0024", a1: .40, aH: .07, a2: .12 });
  const HEAD_SLAB = slab(300, 160, { seed: 42, rot: -15, f1: "0.006 0.02", f2: "0.004", a1: .42, aH: .07, a2: .10 });
  // a single vein fragment for the featured cards: unmirrored, fading out towards the card's figure
  const FRAG = (() => { const f = half(240, 150, { seed: 2029, rot: -28, f1: "0.006 0.02", f2: "0.004", a1: 1, aH: .25, a2: .3 });
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='150'><defs>${f.defs}<radialGradient id='g' cx='1' cy='1' r='1'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient><mask id='m'><rect width='240' height='150' fill='url(#g)'/></mask></defs><g mask='url(#m)' opacity='.16'>${f.body}</g></svg>`); })();
  // grain: luminance-only noise, so it dithers the stone without tinting it
  const grain = (a) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .93  0 0 0 0 .92  0 0 0 0 .9  0 0 0 ${a} 0'/></filter><rect width='160' height='160' filter='url(#n)'/></svg>`);
  const GRAIN = grain(0.05), GRAIN_PAGE = grain(0.025);
  // the honed plinth under the Total figure: a nickel rule with a faint white fill below it
  const PLINTH = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='14'><defs><linearGradient id='f' x2='1'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.25' stop-color='#fff'/><stop offset='1' stop-color='#fff'/></linearGradient><linearGradient id='r' x2='1'><stop offset='0' stop-color='#D5DAD7' stop-opacity='0'/><stop offset='.3' stop-color='#D5DAD7'/><stop offset='1' stop-color='#D5DAD7'/></linearGradient></defs><rect y='1' width='240' height='13' fill='url(#f)' opacity='.07'/><rect width='240' height='1' fill='url(#r)' opacity='.45'/></svg>`);

  const NICKEL_BAR = `linear-gradient(90deg, ${NICKEL_DEEP}, #FFFFFF 50%, ${NICKEL_DEEP})`;
  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"].map((k) => `${H} [data-kpi="${k}"][data-kpi] > div`).join(", ");
  const CARDS_AFTER = `${H} [data-tour="kpi-strip"] > div > div::after, ${H} [data-tour="health-cards"] > div > div::after`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;
  const BODONI = `font-family: 'Bodoni Moda', 'Didot', serif !important; font-weight: 600 !important; font-optical-sizing: auto; letter-spacing: -0.005em !important;`;
  const METRIC = { fontFamily: "'Hanken Grotesk',sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums", fontFeatureSettings: "'zero' 1" };

  cache = {
    key: K, name: "Nero Marble", mode: "dark", group: "2.0",
    blurb: "Black book-matched marble with fractal white veins and polished nickel details. Light moves only across the polish.",
    swatch: { side: "#0A0B0C", page: PAGE, hero: "#141617", accent: NICKEL, line: VERD },
    fonts: [
      font("Bodoni Moda", "v2/nero-bodoni.woff2", "400 900"),
      font("Hanken Grotesk", "v2/nero-hanken.woff2", "100 900"),
      font("Geist Mono", "geist-mono.woff2", "100 900"),
    ],
    font: { display: "'Hanken Grotesk','Inter',sans-serif", mono: "'Geist Mono',monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.015em" }, h1: { fontWeight: 600, letterSpacing: "-0.015em" }, h2: { fontWeight: 600, letterSpacing: "-0.015em" },
      metricXL: { ...METRIC }, metric: { ...METRIC }, metricSm: { ...METRIC },
      label: { fontFamily: "'Hanken Grotesk',sans-serif", fontWeight: 650, fontSize: 10.5, letterSpacing: "0.09em" },
      mono: { fontFamily: "'Geist Mono',monospace" },
    },
    r: { sm: 4, md: 8, lg: 12, xl: 14 },
    brand: { blue: BLUE, blueBright: "#A8C6E3", gold: NICKEL, goldDeep: NICKEL_DEEP, blueText: BLUE, goldText: NICKEL,
      // the institutional navy (primary buttons, the Goals / Achievements / Benefits headers) becomes graphite stone;
      // the CSS below turns those buttons slate blue and those headers into the same stone as the dashboard
      navy: NAVY, navyDeep: NAVY_DEEP },
    data: { positive: VERD, info: BLUE, warning: "#E3C27C", danger: "#EE8579", violet: "#B9A8E0", cyan: "#7FCBD3", neutral: "#9C978F" },
    tokens: {
      page: PAGE, pageAlt: PAGE_ALT, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: "linear-gradient(180deg,#16181A,#0A0B0C)", sidebarFg: "#CFCAC1", sidebarFgSoft: MUTED, sidebarFgOn: "#FFFFFF", sidebarName: TEXT,
      sidebarBorder: L(.08), sidebarHover: L(.05), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#0F1011F5",
      border: L(.08), borderStrong: L(.16), borderAccent: "rgba(213,218,215,.4)",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: PAGE,
      inputBg: INPUT, inputBorder: L(.12), inputFocus: VERD,
      rowAlt: "transparent", rowHover: RAISED, rowActive: HI,
      shadowSm: `inset 0 1px 0 ${W(.05)}`,
      shadow: `inset 0 1px 0 ${W(.06)}, 0 0 0 1px ${L(.09)}`,
      shadowLg: `inset 0 1px 0 ${W(.06)}, 0 0 0 1px ${L(.10)}, 0 18px 40px -24px rgba(0,0,0,.8), 0 2px 6px rgba(0,0,0,.4)`,
      glowSoft: (c) => `0 0 0 1px ${c}80, inset 0 1px 0 ${W(.06)}`,
      glowRingHover: (c) => `0 0 0 1px ${c}CC, 0 0 0 4px ${c}1A, inset 0 1px 0 ${W(.08)}`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "33",
      goldText: NICKEL, cursorLight: W(.035), cursorLightHero: W(.05), ambient: "none",
      hero: "linear-gradient(180deg,#141617,#101213)", heroBorder: L(.10),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: L(.10), heroAccent: "#F2EEE6",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: BLUE, blueBright: "#A8C6E3", gold: NICKEL,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: HI, navShadow: `inset 0 1px 0 ${W(.07)}, inset 0 0 0 1px ${N(.10)}`, navOn: "#FFFFFF",
      rail: `linear-gradient(180deg, ${VERD} 0 6px, ${NICKEL} 6px)`, railGlow: "none", tile: "transparent", icon: NICKEL, hoverIcon: TEXT, hoverTile: "transparent",
      tabOn: NICKEL, tabArt: `background: ${NICKEL_BAR} top/100% 1px no-repeat, ${INPUT};`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { background-image: ${GRAIN_PAGE} !important; background-size: 160px 160px !important; -webkit-mask-image: none !important; mask-image: none !important; }
${H} ::selection { background: ${N(.28)}; color: #FFFFFF; }
${H} #pmo-bottom-tabs .pmo-live-dot { background: ${VERD} !important; box-shadow: none !important; }

/* ── sidebar: a book-matched slab of black marble; a reflection crosses its polish once every 48 s ── */
${H} [data-sidebar]::before {
  background: linear-gradient(180deg, rgba(12,13,14,.78), rgba(12,13,14,.55) 70px, rgba(12,13,14,0) 128px), ${GRAIN} 0 0 / 160px 160px, ${SIDE_SLAB} center top / cover no-repeat;
  box-shadow: inset -1px 0 0 ${W(.06)}; transform-origin: top; }
${H} [data-sidebar]::after { inset: -20%; translate: -110% -60%;
  background: linear-gradient(105deg, transparent 30%, ${W(.05)} 50%, transparent 70%);
  animation: neroReflect 48s linear infinite; }
@keyframes neroReflect { 0%, 87.5% { translate: -110% -60% } 100% { translate: 110% 60% } }
/* the hand carries a specular spot down the polish */
${H} [data-sidebar] > [data-tour="brand"]::before { content: ""; position: absolute; left: 12px; top: 0; width: 220px; height: 220px; z-index: -1; pointer-events: none; border-radius: 50%;
  background: radial-gradient(closest-side, ${W(.06)}, transparent); translate: 0 calc(var(--sy, 100px) - 110px); opacity: 0;
  transition: opacity .5s ease, translate .22s ease-out; }
${H} [data-sidebar][data-near] > [data-tour="brand"]::before { opacity: 1; }
${H}[data-arrive] [data-sidebar]::before { animation: neroArrive 1.2s ease-out both; }
@keyframes neroArrive { from { opacity: 0 } to { opacity: 1 } }
${H}[data-arrive] [data-sidebar] [data-nav][aria-current="page"] > span:first-child { transform-origin: top; animation: neroRail .9s cubic-bezier(.2,.7,.1,1) .3s both; }
@keyframes neroRail { from { scale: 1 0 } to { scale: 1 1 } }
${H} [data-sidebar] [data-nav] { transition: background .14s ease, color .14s ease !important; }
/* labels read as letters cut into the polish: a dark halo of the stone keeps every vein off them */
${H} [data-sidebar] [data-nav] > span:not([style*="min-width"]), ${H} [data-sidebar] nav > div:not([data-nav]), ${H} [data-sidebar] [data-tour="brand"] { text-shadow: 0 0 1px #0E0F10, 0 0 4px #0E0F10, 0 0 9px #0E0F10, 0 0 16px #0E0F10; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 8px !important; bottom: 8px !important; border-radius: 0 2px 2px 0 !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > div svg { color: ${NICKEL} !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${HI} !important; border-color: ${N(.22)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px #0E0F10 !important; }
${H} [data-sidebar] [data-tour="brand"] img[alt="Riphah"] { filter: grayscale(1) contrast(2.6) brightness(1.1) !important; mix-blend-mode: screen; }
${H} [data-tour="account-tools"] > div > div:first-child { background: ${NICKEL} !important; color: ${PAGE} !important; box-shadow: 0 0 0 2px #0D0E0F, 0 0 0 3px ${N(.25)} !important; font-family: 'Hanken Grotesk', sans-serif !important; font-weight: 700 !important; }
${BADGES} { background: ${NICKEL} !important; color: ${PAGE} !important; box-shadow: none !important; text-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${NICKEL} !important; opacity: .7 !important; }
${H} [data-role-label] { color: ${PAGE} !important; background: ${NICKEL} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${NICKEL} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${W(.035)} !important; color: ${SOFT} !important; }

/* ── top bar: a nickel rule; the page title cut in Bodoni ── */
${H} [data-topbar] { border-bottom-color: ${N(.16)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-tour="page-title"] { ${BODONI} font-size: 22px !important; line-height: 1.2 !important; }

/* ── the dashboard header: stone on the right half only, a specular under the hand ── */
/* (the mask sits on the stone itself, not on .pmo-scan, so the specular and the polishing pass can cross the whole header) */
${H} [data-tour="hero"] > .pmo-scan::before { will-change: auto;
  -webkit-mask: linear-gradient(90deg, transparent 0 40%, #000 62%, #000 76%, rgba(0,0,0,.55) 82%, rgba(0,0,0,.55) 100%);
  mask: linear-gradient(90deg, transparent 0 40%, #000 62%, #000 76%, rgba(0,0,0,.55) 82%, rgba(0,0,0,.55) 100%);
  background: ${PLINTH} right 22px bottom 0 / 240px 14px no-repeat, ${HERO_SLAB} calc(62% + 144px) center / 1200px 200px repeat-x; }
${H} [data-tour="hero"] > .pmo-scan::after { inset: auto; left: 0; top: 0; width: 520px; height: 520px; border-radius: 50%;
  background: radial-gradient(closest-side, ${W(.07)}, transparent 70%);
  translate: calc(var(--lx, -999px) - 260px) calc(var(--ly, -999px) - 260px); opacity: 0;
  transition: opacity .5s ease, translate .18s ease-out; will-change: transform, opacity; }
${H} [data-tour="hero"][data-lit] > .pmo-scan::after { opacity: 1; }
${H} [data-tour="hero"] .pmo-verdict { ${BODONI} }
/* text over stone keeps a dark halo of the field, so a vein never runs through a caption */
${H} [data-tour="hero"] > :not(.pmo-scan):not(.pmo-drift):not(svg):not(:has(.pmo-verdict)) { text-shadow: 0 0 1px #121415, 0 0 3px #121415, 0 0 6px #121415, 0 0 10px #121415, 0 0 18px #121415, 0 0 28px #121415; }
${H} [data-tour="hero"] [data-tour="hero-total"] > div:nth-child(2) { letter-spacing: -0.025em; }

/* ── the Projects strip and the project header: the same stone, still ── */
${H} [data-tour="projects-hero"]::before { background: ${HERO_SLAB} right center / 1200px 200px no-repeat; opacity: .55;
  -webkit-mask: linear-gradient(90deg, transparent 50%, #000); mask: linear-gradient(90deg, transparent 50%, #000); border-radius: inherit; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR}::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${HEAD_SLAB} right center / 600px 160px no-repeat; opacity: .45;
  -webkit-mask: linear-gradient(90deg, transparent 55%, #000); mask: linear-gradient(90deg, transparent 55%, #000); }
${PHDR}::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; z-index: 0; pointer-events: none; border-radius: inherit;
  background: linear-gradient(90deg, ${N(.04)}, ${N(.30)} 70%, ${N(.06)}); }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] h2 { ${BODONI} }

/* ── surfaces: polished stone tiles, colour only in the data ── */
${CARDS} { background-image: ${GRAIN_PAGE}, linear-gradient(180deg, ${W(.022)}, transparent 42%) !important; background-size: 160px 160px, auto !important; background-color: ${SURF} !important; }
/* primary buttons are slate blue with stone-black text (9:1), not white on a pale blue */
${H} [style*="background: rgb(143, 182, 218)"][style*="color: rgb(255, 255, 255)"], ${H} [style*="background: rgb(168, 198, 227)"][style*="color: rgb(255, 255, 255)"] { color: ${PAGE} !important; }
${FEAT} { background-image: ${FRAG}, ${GRAIN_PAGE}, linear-gradient(180deg, ${W(.022)}, transparent 42%) !important; background-position: right bottom, 0 0, 0 0 !important;
  background-size: 240px 150px, 160px 160px, auto !important; background-repeat: no-repeat !important; background-color: ${SURF} !important; }
${H} .raci-card { background: linear-gradient(180deg, ${W(.022)}, transparent 42%), ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${W(.05)}, transparent 70%) !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px ${L(.10)}, 0 18px 40px -24px rgba(0,0,0,.8) !important; }
/* the "View projects" hint under each KPI is readable at rest (the Original keeps it at .55, under AA) */
${H} [data-kpi] div[style*="opacity: 0.55"] { opacity: .9 !important; }
/* the polish: a nickel tab indicator */
${H} [data-tour="tab-strip"] > div:last-child { background: ${NICKEL_BAR} !important; box-shadow: none !important; }
${H} [data-tour="tab-strip"] button[data-tab] { transition: color .14s ease, background .14s ease !important; }

/* ── tables: a register under a nickel rule ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} table thead th { background: ${FLOAT} !important; color: ${MUTED} !important; font-family: 'Hanken Grotesk', sans-serif !important; font-weight: 650 !important;
  font-size: 10.5px !important; line-height: 13px !important; text-transform: uppercase; letter-spacing: .09em !important;
  box-shadow: inset 0 -1px 0 ${N(.30)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${L(.06)} !important; }
${H} table tbody tr:hover > td { background: ${RAISED} !important; transition: background .12s ease; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${VERD} !important; }

/* ── charts: monochrome chrome, so the data carries the colour ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${L(.07)} !important; stroke-dasharray: 2 5; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-size: 11px; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 1.75px; stroke-linecap: round; stroke-linejoin: round; }
${H} #pmoActualFill stop:first-child { stop-opacity: .30; }
${H} .recharts-sector { stroke: ${PAGE} !important; stroke-width: 2px; }
${H} .recharts-active-dot circle { stroke: ${PAGE} !important; stroke-width: 3px; }
${H} .recharts-tooltip-cursor { fill: ${N(.06)} !important; stroke: ${N(.14)}; }
${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${L(.12)} !important; }

/* ── Original leftovers ── */
/* primary buttons on the institutional navy (now graphite) and the hard-coded #185078: slate blue with stone-black text */
${H} button[style*="background: rgb(38, 42, 44)"][style*="color: rgb(255, 255, 255)"], ${H} button[style*="background: rgb(24, 80, 120)"] { background: ${BLUE} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} button[style*="background: rgb(38, 42, 44)"][style*="color: rgb(255, 255, 255)"] svg, ${H} button[style*="background: rgb(24, 80, 120)"] svg { color: ${PAGE} !important; stroke: ${PAGE} !important; }
/* the Goals, Achievements and Benefits headers: the dashboard's stone on the right, still */
${H} [style*="135deg, rgb(18, 20, 21), rgb(38, 42, 44))"], ${H} [style*="140deg, rgb(18, 20, 21), rgb(38, 42, 44))"] {
  background: linear-gradient(180deg, transparent 0, transparent 110px, #121415 210px), linear-gradient(90deg, #141617 0, #141617 38%, rgba(20,22,23,.66) 66%, rgba(20,22,23,.36) 100%),
    ${HERO_SLAB} right top / 1200px 200px no-repeat, linear-gradient(180deg, #141617, #101213) !important; }
${H} [style*="140deg, rgb(18, 20, 21), rgb(38, 42, 44))"] { background: linear-gradient(180deg, ${W(.03)}, transparent 50%), ${RAISED} !important; }
/* person discs: polished nickel with stone-black initials, like the sidebar avatar */
${H} div[style*="rgb(138, 88, 16))"], ${H} div[style*="rgb(10, 48, 96))"], ${H} div[style*="rgb(16, 96, 160))"] { background: linear-gradient(135deg, #ECEFED, ${NICKEL_DEEP}) !important; color: ${PAGE} !important; text-shadow: none !important; }
/* the Goals toolbar's navy glass */
${H} [data-pt="toolbar"] { background: rgba(15,16,17,.88) !important; }
/* dialog scrims: neutral smoked glass instead of navy */
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(8,9,10,.74) !important; }
/* KPI labels get the full width: the edit pencil floats in the card's corner (on a computer it shows on hover or focus) */
${H} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .06em !important; }
${H} .pmo-near button[aria-label^="Edit "] { position: absolute !important; top: 6px; right: 6px; width: 26px !important; height: 26px !important; padding: 0 !important; z-index: 2;
  display: grid !important; place-items: center; background: ${HI} !important; border-color: ${L(.12)} !important; }
@media (max-width: 719px) {
  ${H} .pmo-near div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .045em !important; padding-right: 12px; }
}
@media (hover: hover) and (pointer: fine) and (min-width: 720px) {
  ${H} .pmo-near button[aria-label^="Edit "] { top: 10px; right: 10px; opacity: 0 !important; transition: opacity .15s ease !important; }
  ${H} .pmo-near:hover button[aria-label^="Edit "], ${H} .pmo-near button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}

/* ── the moment, once per session: a polishing pass ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { inset: 0 auto 0 0; width: 45%; height: auto; border-radius: 0; opacity: 1; transition: none;
  background: linear-gradient(105deg, transparent, ${W(.16)}, transparent);
  animation: neroPass 1.1s cubic-bezier(.2,.7,.1,1) both; }
@keyframes neroPass { from { translate: -120% 0 } to { translate: 330% 0 } }
${CARDS_AFTER} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1; opacity: 0;
  background: linear-gradient(105deg, transparent 35%, ${W(.12)} 50%, transparent 65%); }
${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after { animation: neroBeat .6s ease-in-out .9s both; }
${[2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${n}) > div::after, ${H}[data-moment] [data-tour="health-cards"] > div:nth-child(${n}) > div::after { animation-delay: ${900 + (n - 1) * 70}ms; }`).join("\n")}
@keyframes neroBeat { 0% { opacity: 0 } 50% { opacity: .9 } 100% { opacity: 0 } }

/* ── reduced motion: the still frame is the book-matched slab ── */
${H}[data-calm] [data-sidebar]::after { animation: none; opacity: 0; }
${H}[data-calm] [data-sidebar]::before { animation: none; opacity: 1; }
${H}[data-calm] [data-sidebar] [data-nav][aria-current="page"] > span:first-child { animation: none; scale: 1 1; }
${H}[data-calm] [data-sidebar] > [data-tour="brand"]::before { display: none; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; opacity: 0; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { animation: none; opacity: 0; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] > .pmo-scan::before { -webkit-mask: linear-gradient(262deg, #000 0, rgba(0,0,0,.75) 14%, transparent 36%); mask: linear-gradient(262deg, #000 0, rgba(0,0,0,.75) 14%, transparent 36%); opacity: .8; background: ${PHONE_SLAB} right -52px top / 220px 100% no-repeat; }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
  ${H} [data-tour="hero"] > * { text-shadow: none !important; }
  /* no animated layer on a phone: the verdict's halo holds still, the KPI beat is skipped */
  ${H} .pmo-verdict::before { animation: none !important; opacity: .3; }
  ${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after { animation: none !important; opacity: 0; }
  ${PHDR}::before { opacity: .3; }
  ${H} [data-sidebar]::after { display: none; }
  ${H} [data-tour="detail-hero"] h2 { font-size: 22px !important; }
}
`,
    live(o) { live(o, 1900, 1200); },
  };
  return cache;
}
