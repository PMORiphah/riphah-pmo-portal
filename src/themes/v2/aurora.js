// Aurora (Version 2.0, preview only). A physically observed aurora over a dark horizon: oxygen-green curtains drawn
// as fine vertical rays, fading to a nitrogen-violet crown, that fold slowly as they sway behind solid lit panels.
// Two hues only, two compositor loops (the hero curtain and the sidebar veil), no glass, no blur.
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

export default function aurora() {
  if (cache) return cache;
  const K = "aurora", H = `html[data-theme="${K}"]`;
  // palette
  const PAGE = "#070C10", SURF = "#0E1519", RAISED = "#131C21", HI = "#18232A", FLOAT = "#111A1F", SIDE = "#05090C";
  const GREEN = "#4FD8A0", VIOLET = "#9D7BEA", TEXT = "#ECF3F0", SOFT = "#C6D3CF", MUTED = "#A2B3AE", DIM = "#8C9E99";
  const G = (a) => `rgba(79,216,160,${a})`, V = (a) => `rgba(157,123,234,${a})`, W = (a) => `rgba(236,243,240,${a})`;

  // a small deterministic random source, so the art is identical on every load
  let seed = 20261201;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const f1 = (n) => Math.round(n * 10) / 10;

  // grain: luminance-only fractal noise, painted once, against banding on the dark gradients
  const grain = (a) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .92  0 0 0 0 .96  0 0 0 0 .94  0 0 0 ${a} 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`);
  const GRAIN = grain(0.06), GRAIN2 = grain(0.12);

  // ── the curtain ──
  // wave edges of one curtain band in a 1000 × 200 box (stretched to the layer): a sinuous, sharper lower border near the
  // foot of the layer (it hangs just above the horizon, under the figures) and a soft upper edge; folds where both turn
  const TAU = Math.PI * 2;
  const lowY = (x) => 166 + 11 * Math.sin((x / 1000) * TAU * 2.3 + 0.6) + 5 * Math.sin((x / 1000) * TAU * 5.9 + 1.7);
  const topY = (x) => 22 + 14 * Math.sin((x / 1000) * TAU * 1.7 + 2.1) + 7 * Math.sin((x / 1000) * TAU * 4.3);
  const pts = (fn) => Array.from({ length: 51 }, (_, i) => `${i * 20},${f1(fn(i * 20))}`);
  const bandPath = `M${pts(topY).join("L")}L${pts(lowY).reverse().join("L")}Z`;
  const lowPath = `M${pts(lowY).join("L")}`;
  // the band's shape (mask): full at the lower border, fading up to the crown, both edges feathered; its strength also
  // varies along the band (brighter folds in the gaps between the hero's figures, dimmer behind them)
  const hStops = [[0, .45], [.2, .55], [.38, 1], [.5, .6], [.66, 1], [.8, .62], [1, .8]].map(([o, v]) => `<stop offset='${o}' stop-color='#fff' stop-opacity='${v}'/>`).join("");
  const bandMask = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 200' preserveAspectRatio='none'><defs><linearGradient id='a' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='200'><stop offset='0' stop-color='#fff' stop-opacity='.2'/><stop offset='.2' stop-color='#fff' stop-opacity='.5'/><stop offset='.5' stop-color='#fff' stop-opacity='.45'/><stop offset='.7' stop-color='#fff' stop-opacity='.6'/><stop offset='.86' stop-color='#fff' stop-opacity='.95'/><stop offset='1' stop-color='#fff'/></linearGradient><linearGradient id='h'>${hStops}</linearGradient><mask id='m' maskContentUnits='userSpaceOnUse'><rect width='1000' height='200' fill='url(#h)'/></mask><filter id='b' x='-5%' y='-20%' width='110%' height='140%'><feGaussianBlur stdDeviation='5 2.5'/></filter></defs><g mask='url(#m)'><path d='${bandPath}' fill='url(#a)' filter='url(#b)'/></g></svg>`);
  // the bright lower border that follows the wave, with brighter vertical streaks where the curtain folds
  const folds = [[150, .14], [385, .32], [650, .32], [880, .18]].map(([x, o]) => `<ellipse cx='${x}' cy='${f1(lowY(x) - 26)}' rx='20' ry='40' fill-opacity='${o}'/>`).join("");
  const border = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 200' preserveAspectRatio='none'><defs><filter id='b' x='-10%' y='-50%' width='120%' height='200%'><feGaussianBlur stdDeviation='6 3'/></filter><filter id='d' x='-10%' y='-50%' width='120%' height='200%'><feGaussianBlur stdDeviation='1.5 .8'/></filter><filter id='c' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='16 20'/></filter></defs><g fill='#4FD8A0' filter='url(#c)'>${folds}</g><path d='${lowPath}' fill='none' stroke='#7CF0C0' stroke-opacity='.45' stroke-width='9' filter='url(#b)'/><path d='${lowPath}' fill='none' stroke='#A6F5D2' stroke-opacity='.5' stroke-width='2' filter='url(#d)'/></svg>`);
  // the rays: one 640 px tile of irregular vertical striations (ragged tops, clustered brightness), coloured by height
  // (green body, violet crown), so the curtain never reads as a barcode
  const rayPaths = (() => {
    const buckets = [[], [], [], [], [], []];
    for (let x = 2; x < 636;) {
      const w = 0.5 + rnd() * 1.1;
      const cluster = 0.5 + 0.5 * Math.sin(x / 19 + 1.3) * Math.sin(x / 53 + 0.4);
      const b = Math.min(5, Math.floor((0.25 + 0.75 * cluster) * (0.45 + 0.55 * rnd()) * 6));
      // ray length: the bright clusters reach high into the crown, the rest stop at varied heights (a picket fence of light)
      const len = 26 + 140 * Math.pow(cluster, 0.7) * (0.3 + 0.7 * Math.pow(rnd(), 0.6));
      buckets[b].push(`M${f1(x)} ${f1(Math.max(2, 172 - len))}h${f1(w)}V200h-${f1(w)}Z`);
      x += 2 + rnd() * 4.5;
    }
    return buckets.map((d, i) => `<path fill-opacity='${(0.14 + i * 0.13).toFixed(2)}' d='${d.join("")}'/>`).join("");
  })();
  const rayTile = (stops) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='640' height='200' viewBox='0 0 640 200' preserveAspectRatio='none'><defs><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='200'>${stops}</linearGradient></defs><g fill='url(#g)'>${rayPaths}</g></svg>`);
  const rays = rayTile(`<stop offset='0' stop-color='#9D7BEA' stop-opacity='0'/><stop offset='.16' stop-color='#9D7BEA' stop-opacity='.75'/><stop offset='.46' stop-color='#86A6D2' stop-opacity='.8'/><stop offset='.72' stop-color='#4FD8A0'/><stop offset='1' stop-color='#4FD8A0'/>`);
  const raysGreen = rayTile(`<stop offset='0' stop-color='#4FD8A0' stop-opacity='0'/><stop offset='.4' stop-color='#4FD8A0' stop-opacity='.6'/><stop offset='1' stop-color='#4FD8A0'/>`);
  // the body of light (green) and its crown (violet), the spec's own layers
  const body = `linear-gradient(0deg, ${G(.30)} 0%, ${G(.18)} 45%, ${V(.26)} 74%, ${V(.10)} 92%, transparent 100%)`;
  const curtain = `${border} 0 0 / 100% 100% no-repeat, ${rays} 0 0 / 640px 100% repeat-x, ${body}`;
  const curtainGreen = `${raysGreen} 0 0 / 640px 100% repeat-x, linear-gradient(0deg, ${G(.22)}, ${G(.08)} 55%, transparent)`;
  // a second, fainter band for depth: narrower rays (2 of every 9), another wave, baked with its own shape
  const low2 = (x) => 160 + 9 * Math.sin((x / 1000) * TAU * 1.9 + 2.4) + 4 * Math.sin((x / 1000) * TAU * 6.7);
  const top2 = (x) => 46 + 12 * Math.sin((x / 1000) * TAU * 1.3 + 0.3);
  const band2 = `M${pts(top2).join("L")}L${pts(low2).reverse().join("L")}Z`;
  const faint = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 200' preserveAspectRatio='none'><defs><pattern id='p' width='9' height='200' patternUnits='userSpaceOnUse'><rect width='2' height='200' fill='url(#g)'/></pattern><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='200'><stop offset='0' stop-color='#9D7BEA' stop-opacity='0'/><stop offset='.3' stop-color='#9D7BEA' stop-opacity='.05'/><stop offset='.7' stop-color='#4FD8A0' stop-opacity='.07'/><stop offset='1' stop-color='#4FD8A0' stop-opacity='.1'/></linearGradient><filter id='b' x='-5%' y='-20%' width='110%' height='140%'><feGaussianBlur stdDeviation='6 3'/></filter><mask id='m' maskContentUnits='userSpaceOnUse'><path d='${band2}' fill='#fff' filter='url(#b)'/></mask></defs><rect width='1000' height='200' fill='url(#p)' mask='url(#m)'/></svg>`);

  // ── the horizon: a dark ridge along the bottom of the right half, a lit top edge and a faint snowline ──
  const ridgeTop = [];
  for (let x = 0; x <= 1200; x += 24) {
    const y = 50 - 22 * Math.pow(Math.sin(Math.PI * Math.min(1, x / 1200)), 0.6) * (0.55 + 0.45 * Math.sin(x / 140 + 0.8)) - 7 * Math.abs(Math.sin(x / 61)) - rnd() * 3;
    ridgeTop.push([x, f1(Math.max(8, Math.min(54, y)))]);
  }
  const ridge = `M0 60L${ridgeTop.map((p) => p.join(" ")).join("L")}L1200 60Z`;
  const ridgeLine = `M${ridgeTop.map((p) => p.join(" ")).join("L")}`;
  const snow = ridgeTop.filter((p) => p[1] < 30).map((p) => `M${p[0] - 9} ${f1(p[1] + 4)}l9 -2.5l9 2.5`).join("");
  const horizon = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 60' preserveAspectRatio='none'><path d='${ridge}' fill='#05090C'/><path d='${ridgeLine}' fill='none' stroke='#CFDDD8' stroke-opacity='.22' stroke-width='1' vector-effect='non-scaling-stroke'/><path d='${snow}' fill='none' stroke='#ECF3F0' stroke-opacity='.10' stroke-width='1' vector-effect='non-scaling-stroke'/></svg>`);

  // selectors
  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"].map((k) => `${H} [data-kpi="${k}"] > div`).join(", ");
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;
  const ringMask = "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)";
  const SHADOW = `inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px rgba(207,221,216,.09), 0 24px 48px -28px rgba(0,0,0,.9)`;

  cache = {
    key: K, name: "Aurora", mode: "dark", group: "2.0",
    blurb: "A real aurora over a dark horizon: green curtains with fine vertical rays, fading to violet at their crowns, swaying slowly behind solid lit panels.",
    swatch: { side: SIDE, page: PAGE, hero: "#0B1216", accent: GREEN, line: VIOLET },
    fonts: [font("Sora", "v2/aurora-sora.woff2", "100 800"), font("Inter Tight", "v2/inter-tight.woff2", "100 900"), font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800")],
    font: { display: "'Sora','Inter',sans-serif", mono: "'JetBrains Mono','IBM Plex Mono',monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.02em" }, h1: { fontWeight: 600, letterSpacing: "-0.02em" }, h2: { fontWeight: 600, letterSpacing: "-0.02em" },
      metricXL: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontFamily: "'Inter Tight',sans-serif", fontWeight: 600, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 8, md: 12, lg: 16, xl: 20 },
    brand: { blue: "#7AB4FF", blueBright: "#9AC6FF", gold: GREEN, goldDeep: "#2FB07E", blueText: "#7AB4FF", goldText: GREEN },
    data: { positive: "#8FDF7A", info: "#7AB4FF", warning: "#F2C46D", danger: "#FF7F98", violet: "#B19BFF", cyan: "#5ED6E8", neutral: "#9AA8A4" },
    tokens: {
      page: PAGE, pageAlt: "#060A0E", surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: "linear-gradient(180deg,#0B1418,#05090C)", sidebarFg: "#CFDDD8", sidebarFgSoft: MUTED, sidebarFgOn: "#FFFFFF", sidebarName: TEXT,
      sidebarBorder: W(.08), sidebarHover: G(.06), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#070C10F5",
      border: W(.08), borderStrong: W(.16), borderAccent: G(.40),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: PAGE,
      inputBg: "#0B1216", inputBorder: W(.12), inputFocus: GREEN,
      rowAlt: "transparent", rowHover: G(.05), rowActive: G(.10),
      shadowSm: "inset 0 1px 0 rgba(255,255,255,.07)",
      shadow: SHADOW,
      shadowLg: `${SHADOW}, 0 2px 6px rgba(0,0,0,.3)`,
      glowSoft: (c) => `0 0 0 1px ${c}80, inset 0 1px 0 rgba(255,255,255,.07)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 18px -4px ${c}66, inset 0 1px 0 rgba(255,255,255,.09)`,
      wash: "16", washStrong: "28", badge: "24", ring: "55", glow: "44",
      goldText: GREEN, cursorLight: G(.05), cursorLightHero: G(.06), ambient: "none",
      hero: "#0B1216", heroBorder: W(.10),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: W(.10), heroAccent: "#FFFFFF",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: GREEN, blueBright: "#6FE3B4", gold: VIOLET,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: HI, navShadow: `inset 0 0 0 1px ${G(.35)}, inset 0 1px 0 rgba(255,255,255,.08)`, navOn: "#FFFFFF",
      rail: GREEN, railGlow: `0 0 10px ${G(.45)}`, tile: "transparent", icon: GREEN, hoverIcon: TEXT, hoverTile: "transparent",
      tabOn: GREEN, tabArt: `background: linear-gradient(90deg, ${G(0)}, ${GREEN} 40%, ${VIOLET} 80%, ${V(0)}) top/100% 1px no-repeat, #0B1418;`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${G(.35)}; color: #FFFFFF; }

/* ── sidebar: green-black ink with grain, a violet-to-green seam on the right edge, and a faint veil of rays ── */
${H} [data-sidebar]::before {
  background: linear-gradient(180deg, ${V(.5)}, ${G(.5)} 60%, transparent) right / 1px 100% no-repeat, ${GRAIN} 0 0 / 180px 180px; }
${H} [data-sidebar]::after { inset: -15%;
  background: radial-gradient(45% 35% at 30% 40%, ${G(.12)}, transparent 70%), radial-gradient(40% 25% at 60% 10%, ${V(.10)}, transparent 70%),
    repeating-linear-gradient(90deg, transparent 0 5px, ${G(.065)} 5px 6px);
  -webkit-mask: radial-gradient(55% 40% at 32% 40%, #000 20%, transparent 72%), radial-gradient(45% 28% at 60% 12%, #000 10%, transparent 70%);
  mask: radial-gradient(55% 40% at 32% 40%, #000 20%, transparent 72%), radial-gradient(45% 28% at 60% 12%, #000 10%, transparent 70%);
  animation: auroraVeil 64s ease-in-out -20s infinite alternate; }
@keyframes auroraVeil { from { transform: translate3d(-3%, 1%, 0) skewX(-3deg) } to { transform: translate3d(3%, -1%, 0) skewX(3deg) } }
${H}[data-arrive] [data-sidebar]::after { animation: auroraVeilIn 1.6s ease-out both, auroraVeil 64s ease-in-out -20s infinite alternate; }
@keyframes auroraVeilIn { from { opacity: 0 } to { opacity: 1 } }
/* your hand on the sidebar: a green glow follows it */
${H} [data-sidebar] > [data-tour="brand"]::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 200px; z-index: -1; pointer-events: none;
  background: radial-gradient(closest-side, ${G(.12)}, transparent); translate: 0 calc(var(--sy, 100px) - 100px); opacity: 0; transition: opacity .4s ease, translate .15s linear; }
${H} [data-sidebar][data-near] > [data-tour="brand"]::before { opacity: 1; }
${H} [data-sidebar] [data-nav] { transition: background .14s ease, color .14s ease !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 2px 2px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${G(.30)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${GREEN}, ${VIOLET}) !important; color: ${PAGE} !important; box-shadow: 0 0 0 2px ${SIDE}, 0 0 0 3px ${G(.25)} !important; font-family: 'Sora', sans-serif !important; }
${BADGES} { background: ${GREEN} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${GREEN}, ${VIOLET}) !important; }
${H} [data-role-label] { color: ${GREEN} !important; background: ${G(.10)} !important; box-shadow: inset 0 0 0 1px ${G(.22)}; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${GREEN} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${W(.04)} !important; color: ${SOFT} !important; }

/* ── phone tab bar: a solid night with the green-violet hairline, a faint glow behind the active tab ── */
${H} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 80% at 50% 100%, ${G(.14)}, transparent 70%) !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${GREEN} !important; box-shadow: none !important; }

/* ── top bar: one hairline ── */
${H} [data-topbar] { border-bottom: 1px solid ${W(.08)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-tour="page-title"] { font-family: 'Sora', sans-serif !important; font-weight: 600 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: the curtain in the right half, its lower border hanging just above a dark horizon ── */
/* (a little more room at the foot of the header holds the horizon and the brightest part of the light, under the figures) */
${H} [data-tour="hero"] { padding-bottom: 60px !important; text-shadow: 0 0 14px #0B1216, 0 0 5px #0B1216, 0 0 2px #0B1216; }
${H} [data-tour="hero"] [role="tooltip"] { text-shadow: none; }
${H} [data-tour="hero"] > .pmo-scan {
  background: ${horizon} right bottom / 62% 26px no-repeat, linear-gradient(0deg, ${G(.06)}, transparent 50%);
  -webkit-mask: linear-gradient(90deg, transparent 0 38%, #000 62%, #000 74%, rgba(0,0,0,.45) 80%, rgba(0,0,0,.45) 100%);
  mask: linear-gradient(90deg, transparent 0 38%, #000 62%, #000 74%, rgba(0,0,0,.45) 80%, rgba(0,0,0,.45) 100%); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: -10% -6% 0 30%; border-radius: 0; background: ${curtain};
  -webkit-mask: ${bandMask} 0 0 / 100% 100% no-repeat; mask: ${bandMask} 0 0 / 100% 100% no-repeat;
  transform-origin: 50% 100%; animation: auroraSway 40s ease-in-out infinite alternate; }
@keyframes auroraSway { from { transform: translate3d(-2%, 0, 0) skewX(-5deg) } to { transform: translate3d(2%, 0, 0) skewX(5deg) } }
/* the nearer layer: the ridge again (so the light sits behind the hills), grain against banding, and a second, fainter
   ray band offset to the left for depth (static) */
${H} [data-tour="hero"] > .pmo-scan::after { inset: 0; border-radius: 0;
  background: ${horizon} right bottom / 62% 26px no-repeat, ${GRAIN} 0 0 / 180px 180px, ${faint} 33.3% 0 / 64% 100% no-repeat;
  animation: auroraNearIn 1.2s ease-out both; }
@keyframes auroraNearIn { from { opacity: 0 } to { opacity: 1 } }
${H} [data-tour="hero"] .pmo-verdict { font-family: 'Sora', sans-serif !important; font-weight: 600 !important; letter-spacing: -0.02em; }

/* ── the Projects strip and the project header: the same sky, still ── */
${H} [data-tour="projects-hero"] { background-image: ${horizon}, linear-gradient(0deg, ${G(.05)}, transparent 60%) !important; background-color: #0B1216 !important;
  background-repeat: no-repeat !important; background-position: 64% bottom, 0 0 !important; background-size: 48% 14px, 100% 100% !important; }
${H} [data-tour="projects-hero"]::before { inset: -10% 10% 9px 40%; opacity: .75; background: ${curtain};
  -webkit-mask: ${bandMask} 0 0 / 100% 100% no-repeat, linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent);
  -webkit-mask-composite: source-in;
  mask: ${bandMask} 0 0 / 100% 100% no-repeat, linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent); mask-composite: intersect; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR}::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit; opacity: .6;
  background: ${curtainGreen};
  -webkit-mask: linear-gradient(90deg, transparent 55%, #000), ${bandMask} 0 0 / 100% 100% no-repeat; -webkit-mask-composite: source-in;
  mask: linear-gradient(90deg, transparent 55%, #000), ${bandMask} 0 0 / 100% 100% no-repeat; mask-composite: intersect; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] h2 { font-family: 'Sora', sans-serif !important; font-weight: 600 !important; letter-spacing: -0.02em !important; }

/* primary buttons are mint: their text is ink, never white */
${H} button[style*="background: rgb(79, 216, 160)"], ${H} button[style*="background: rgb(111, 227, 180)"], ${H} a[style*="background: rgb(79, 216, 160)"] { color: ${PAGE} !important; }

/* ── surfaces: solid panels with a lit rim (in the shadow token) ── */
${CARDS} { background-image: linear-gradient(180deg, rgba(255,255,255,.05), transparent 40%) !important; background-color: ${SURF} !important; }
${FEAT} { background-image: radial-gradient(80% 40% at 50% 0%, ${G(.08)}, transparent 70%), linear-gradient(180deg, rgba(255,255,255,.05), transparent 40%) !important; }
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(90deg, ${GREEN}, ${VIOLET}) !important; box-shadow: 0 0 10px ${G(.30)} !important; }
${H} .raci-card { background: linear-gradient(180deg, rgba(255,255,255,.05), transparent 40%), ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${G(.08)}, transparent 70%) !important; }

/* ── tables ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} table thead th { background: ${FLOAT} !important; color: ${MUTED} !important; font-family: 'Inter Tight', sans-serif !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 ${G(.30)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${W(.06)} !important; }
${H} table tbody tr:hover > td { background: ${G(.05)} !important; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${GREEN} !important; }

/* ── charts ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${W(.06)} !important; stroke-dasharray: 2 5; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-opacity: .32; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .18; }
${H} .recharts-sector { stroke: ${PAGE} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${G(.06)} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${G(.30)} !important; }

/* ── the moment, once per session: the curtains rise from the horizon ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: auroraRise 1.5s cubic-bezier(.2,.7,.1,1) both, auroraSway 40s ease-in-out infinite alternate; }
@keyframes auroraRise { from { opacity: 0; scale: 1 .2 } to { opacity: 1; scale: 1 1 } }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { inset: auto 0 19px 38%; height: 1px; -webkit-mask: none; mask: none;
  background: linear-gradient(90deg, transparent, ${GREEN}, ${VIOLET}, transparent); animation: auroraHorizon 1.4s ease-in-out both; }
@keyframes auroraHorizon { 0% { opacity: 0 } 40% { opacity: 1 } 100% { opacity: 0 } }
${H} [data-tour="kpi-strip"] > div > div::after, ${H} [data-tour="health-cards"] > div > div::after { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none; z-index: 1;
  background: linear-gradient(180deg, ${GREEN}, transparent 60%); opacity: 0;
  -webkit-mask: ${ringMask}; -webkit-mask-composite: xor; mask: ${ringMask}; mask-composite: exclude; }
${H}[data-moment] [data-tour="kpi-strip"] > div > div::after, ${H}[data-moment] [data-tour="health-cards"] > div > div::after { animation: auroraBeat .8s ease-in-out 1.1s both; }
${[2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${n}) > div::after, ${H}[data-moment] [data-tour="health-cards"] > div:nth-child(${n}) > div::after { animation-delay: ${1100 + (n - 1) * 50}ms; }`).join("\n")}
@keyframes auroraBeat { 0% { opacity: 0 } 45% { opacity: .7 } 100% { opacity: 0 } }

/* ── reduced motion: the still frame ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; transform: none; scale: 1; opacity: 1; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; opacity: 1; }
${H}[data-calm] [data-sidebar]::after { animation: none; transform: none; opacity: 1; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { animation: none; opacity: 0; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-bottom: 40px !important; }
  ${H} [data-tour="hero"] > .pmo-scan { background: ${horizon} center bottom / 100% 22px no-repeat, linear-gradient(0deg, ${G(.05)}, transparent 30%);
    -webkit-mask: none; mask: none; }
  ${H} [data-tour="hero"] > .pmo-scan::before { animation: none !important; transform: none; scale: 1; opacity: .6; will-change: auto; inset: 48% -4% -30px 34%;
    -webkit-mask: linear-gradient(270deg, #000 25%, transparent 90%), ${bandMask} 0 0 / 100% 100% no-repeat; -webkit-mask-composite: source-in;
    mask: linear-gradient(270deg, #000 25%, transparent 90%), ${bandMask} 0 0 / 100% 100% no-repeat; mask-composite: intersect; }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
  ${H} [data-sidebar]::after { display: none; }
  ${H} [data-tour="projects-hero"]::before { inset: -10% 0 9px 40%; opacity: .55; }
  ${H} [data-tour="projects-hero"] { background-position: 100% bottom, 0 0 !important; background-size: 60% 12px, 100% 100% !important; }
}
`,
    live(o) { live(o, 2000, 1600); },
  };
  return cache;
}
