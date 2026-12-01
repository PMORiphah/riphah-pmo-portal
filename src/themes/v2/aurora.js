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
  // One curtain, baked as an SVG in a 1000 × 200 box stretched over its layer: a luminous lower border that follows a
  // wave (the brightest, sharpest part of a real aurora), fine rays rising from it that fade with height, coloured by
  // altitude (oxygen green low, nitrogen violet high, the colour comes from a fixed altitude ramp seen through the
  // rays), a soft body of light just above the border and a faint violet crown. The curtain is brighter where it folds.
  const TAU = Math.PI * 2;
  const makeCurtain = ({ s0 = 20261201, violet = true, low = 166, folds = [[170, .9, 70], [410, 1, 90], [650, .95, 80], [880, .7, 70]], crown = .15, edge = 1, gain = 1, dens = 1 } = {}) => {
    seed = s0;
    const lowY = (x) => low + 8 * Math.sin((x / 1000) * TAU * 2.1 + .6) + 4 * Math.sin((x / 1000) * TAU * 5.3 + 1.7) + 1.5 * Math.sin((x / 1000) * TAU * 13 + .2);
    const env = (x) => { let v = .28; for (const [c, a, w] of folds) v = Math.max(v, a * Math.exp(-((x - c) ** 2) / (2 * w * w))); return v; };
    const xs = Array.from({ length: 41 }, (_, i) => i * 25);
    const lowPath = `M${xs.map((x) => `${x},${f1(lowY(x))}`).join("L")}`;
    const bodyPath = `M${xs.map((x) => `${x},${f1(lowY(x) - 60)}`).join("L")}L${xs.slice().reverse().map((x) => `${x},${f1(lowY(x) + 1)}`).join("L")}Z`;
    const envStops = Array.from({ length: 21 }, (_, i) => { const x = i * 50; return `<stop offset='${i / 20}' stop-color='#fff' stop-opacity='${(env(x) * Math.min(1, x / 60, (1000 - x) / 60 + .05)).toFixed(3)}'/>`; }).join("");
    const ray = [];
    for (let x = 1; x < 999;) {
      const c = Math.min(1, env(x) * (.45 + .75 * rnd()));
      const len = 24 + 138 * Math.pow(c, 1.1) * (.35 + .65 * Math.pow(rnd(), .5)), w = .6 + rnd() * 1.5, foot = lowY(x) + 1.5;
      ray.push(`<rect x='${f1(x)}' y='${f1(foot - len)}' width='${f1(w)}' height='${f1(len)}' fill-opacity='${(.3 + .7 * c).toFixed(2)}'/>`);
      x += (1.8 + rnd() * 4.2) / dens;
    }
    // (dimmer through the middle of the box, where the hero's captions sit, brightening toward the lower border)
    const alt = violet ? `<stop offset='0' stop-color='#9D7BEA' stop-opacity='0'/><stop offset='.18' stop-color='#9D7BEA' stop-opacity='.5'/><stop offset='.42' stop-color='#8E8FDC' stop-opacity='.55'/><stop offset='.62' stop-color='#5FC7AE' stop-opacity='.58'/><stop offset='.76' stop-color='#4FD8A0' stop-opacity='.85'/>`
      : `<stop offset='0' stop-color='#4FD8A0' stop-opacity='0'/><stop offset='.45' stop-color='#4FD8A0' stop-opacity='.3'/><stop offset='.66' stop-color='#4FD8A0' stop-opacity='.5'/>`;
    const crownEl = violet ? `<g fill='#9D7BEA' opacity='${crown}' filter='url(#cb)'>${folds.map(([c, a]) => `<ellipse cx='${c}' cy='${f1(lowY(c) - 105)}' rx='170' ry='30' fill-opacity='${a}'/>`).join("")}</g>` : "";
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 200' preserveAspectRatio='none'><defs><linearGradient id='alt' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='200'>${alt}<stop offset='.82' stop-color='#4FD8A0'/><stop offset='1' stop-color='#4FD8A0'/></linearGradient><linearGradient id='fall' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#fff'/><stop offset='.1' stop-color='#fff' stop-opacity='.78'/><stop offset='.28' stop-color='#fff' stop-opacity='.38'/><stop offset='.6' stop-color='#fff' stop-opacity='.13'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient><linearGradient id='env'>${envStops}</linearGradient><linearGradient id='bod' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#4FD8A0' stop-opacity='.42'/><stop offset='.3' stop-color='#4FD8A0' stop-opacity='.16'/><stop offset='1' stop-color='#4FD8A0' stop-opacity='0'/></linearGradient><filter id='rb' x='-2%' y='-10%' width='104%' height='120%'><feGaussianBlur stdDeviation='.9 2.5'/></filter><filter id='bb' x='-5%' y='-30%' width='110%' height='160%'><feGaussianBlur stdDeviation='4 3'/></filter><filter id='eb' x='-5%' y='-50%' width='110%' height='200%'><feGaussianBlur stdDeviation='5 3'/></filter><filter id='es' x='-5%' y='-50%' width='110%' height='200%'><feGaussianBlur stdDeviation='1.3 .9'/></filter><filter id='cb' x='-30%' y='-80%' width='160%' height='260%'><feGaussianBlur stdDeviation='40 16'/></filter><mask id='rm' maskUnits='userSpaceOnUse' x='0' y='0' width='1000' height='200'><g fill='url(#fall)' filter='url(#rb)'>${ray.join("")}</g></mask><mask id='em' maskUnits='userSpaceOnUse' x='0' y='0' width='1000' height='200'><rect width='1000' height='200' fill='url(#env)'/></mask></defs><g mask='url(#em)' opacity='${gain}'>${crownEl}<path d='${bodyPath}' fill='url(#bod)' filter='url(#bb)'/><rect width='1000' height='200' fill='url(#alt)' mask='url(#rm)'/><path d='${lowPath}' fill='none' stroke='#4FD8A0' stroke-opacity='${(.5 * edge).toFixed(2)}' stroke-width='12' filter='url(#eb)'/><path d='${lowPath}' fill='none' stroke='#B8FBDD' stroke-opacity='${(.75 * edge).toFixed(2)}' stroke-width='2.6' filter='url(#es)'/></g></svg>`);
  };
  const curtain = makeCurtain();
  // a second, fainter and higher curtain behind the first (static), for depth
  const faint = makeCurtain({ s0: 7, low: 150, folds: [[120, .7, 90], [520, .8, 110], [900, .6, 80]], crown: .1, edge: 0, gain: .4, dens: .7 });
  // the strip's shorter curtain and the project header's green-only one
  const curtainStrip = makeCurtain({ s0: 31, low: 170, folds: [[250, .9, 110], [620, 1, 120]], crown: .16, edge: .7 });
  const curtainGreen = makeCurtain({ s0: 53, violet: false, low: 186, folds: [[420, .8, 120], [800, 1, 120]], edge: .22, gain: .75 });

  // ── the horizon: a dark ridge along the bottom of the right half, a lit top edge and a faint snowline ──
  const ridgeTop = [];
  for (let x = 0; x <= 1200; x += 24) {
    const y = 50 - 22 * Math.pow(Math.sin(Math.PI * Math.min(1, x / 1200)), 0.6) * (0.55 + 0.45 * Math.sin(x / 140 + 0.8)) - 7 * Math.abs(Math.sin(x / 61)) - rnd() * 3;
    ridgeTop.push([x, f1(Math.max(8, Math.min(54, y)))]);
  }
  const ridge = `M0 60L${ridgeTop.map((p) => p.join(" ")).join("L")}L1200 60Z`;
  const ridgeLine = `M${ridgeTop.map((p) => p.join(" ")).join("L")}`;
  const snow = ridgeTop.filter((p) => p[1] < 30).map((p) => `M${p[0] - 9} ${f1(p[1] + 4)}l9 -2.5l9 2.5`).join("");
  const horizonSvg = (fade) => svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 60' preserveAspectRatio='none'>${fade ? "<defs><linearGradient id='f'><stop offset='0' stop-color='#fff' stop-opacity='0'/><stop offset='.22' stop-color='#fff'/><stop offset='.78' stop-color='#fff'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></linearGradient><mask id='m' maskUnits='userSpaceOnUse' x='0' y='0' width='1200' height='60'><rect width='1200' height='60' fill='url(#f)'/></mask></defs><g mask='url(#m)'>" : "<g>"}<path d='${ridge}' fill='#05090C'/><path d='${ridgeLine}' fill='none' stroke='#CFDDD8' stroke-opacity='.16' stroke-width='1' vector-effect='non-scaling-stroke'/><path d='${snow}' fill='none' stroke='#ECF3F0' stroke-opacity='.08' stroke-width='1' vector-effect='non-scaling-stroke'/></g></svg>`);
  const horizon = horizonSvg(false), horizonFaded = horizonSvg(true);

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
    repeating-linear-gradient(90deg, transparent 0 5px, ${G(.05)} 5px 6px);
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
/* (a little more room at the foot of the header holds the horizon and the curtain's bright lower border, under the
   figures, so the brightest light never sits behind text) */
${H} [data-tour="hero"] { padding-bottom: 56px !important; text-shadow: 0 0 8px rgba(11,18,22,.9), 0 0 2px rgba(11,18,22,.8); }
${H} [data-tour="hero"] [role="tooltip"] { text-shadow: none; }
${H} [data-tour="hero"] > .pmo-scan {
  background: ${horizon} right bottom / 62% 24px no-repeat, linear-gradient(0deg, ${G(.05)}, transparent 45%);
  -webkit-mask: linear-gradient(90deg, transparent 0 38%, #000 62%, #000 74%, rgba(0,0,0,.45) 80%, rgba(0,0,0,.45) 100%);
  mask: linear-gradient(90deg, transparent 0 38%, #000 62%, #000 74%, rgba(0,0,0,.45) 80%, rgba(0,0,0,.45) 100%); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: -10% -6% 0 30%; border-radius: 0; background: ${curtain} 0 0 / 100% 100% no-repeat;
  transform-origin: 50% 100%; animation: auroraSway 40s ease-in-out infinite alternate; }
@keyframes auroraSway { from { transform: translate3d(-2%, 0, 0) skewX(-5deg) } to { transform: translate3d(2%, 0, 0) skewX(5deg) } }
/* the nearer layer: the ridge again (so the light sits behind the hills), grain against banding, and a second, fainter,
   higher curtain offset to the left for depth (static) */
${H} [data-tour="hero"] > .pmo-scan::after { inset: 0; border-radius: 0;
  background: ${horizon} right bottom / 62% 24px no-repeat, ${GRAIN} 0 0 / 180px 180px, ${faint} 20% 0 / 70% 100% no-repeat;
  animation: auroraNearIn 1.2s ease-out both; }
@keyframes auroraNearIn { from { opacity: 0 } to { opacity: 1 } }
/* only two ambient loops (the curtain and the sidebar veil): the verdict's halo and its dot's ring rest while idle and
   wake only while the pointer is on the header, as before */
${H} .pmo-verdict::before { animation: none; opacity: .3; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 1.4s ease-in-out infinite; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} .pmo-hot .pmo-verdict-dot::after { animation: pmoRing 1.5s cubic-bezier(.2,.7,.3,1) infinite; }
${H} [data-tour="hero"] .pmo-verdict { font-family: 'Sora', sans-serif !important; font-weight: 600 !important; letter-spacing: -0.02em; }

/* ── the Projects strip and the project header: the same sky, still ── */
${H} [data-tour="projects-hero"] { background-image: linear-gradient(0deg, ${G(.04)}, transparent 60%) !important; background-color: #0B1216 !important; }
${H} [data-tour="projects-hero"]::before { inset: 0 14% 0 36%; opacity: .7;
  background: ${horizonFaded} center bottom / 100% 12px no-repeat, ${curtainStrip} 0 0 / 100% calc(100% - 3px) no-repeat;
  -webkit-mask: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); mask: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR}::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit; opacity: .6;
  background: ${curtainGreen} 100% 0 / 52% 100% no-repeat;
  -webkit-mask: linear-gradient(90deg, transparent 55%, #000 85%); mask: linear-gradient(90deg, transparent 55%, #000 85%); }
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
  font-size: 10.5px !important; line-height: 16px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 ${G(.30)} !important; border-bottom-color: transparent !important; }
${H} table thead th > * { vertical-align: top !important; }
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
  ${H} [data-tour="hero"] { padding-bottom: 36px !important; text-shadow: none; }
  ${H} [data-tour="hero"] > .pmo-scan { background: ${horizon} center bottom / 100% 18px no-repeat, linear-gradient(0deg, ${G(.05)}, transparent 25%);
    -webkit-mask: none; mask: none; }
  ${H} [data-tour="hero"] > .pmo-scan::before { animation: none !important; transform: none; scale: 1; opacity: .75; will-change: auto; inset: 58% -4% 0 40%; background-size: 170% 100%; background-position: 65% 0;
    -webkit-mask: linear-gradient(90deg, transparent, #000 40%); mask: linear-gradient(90deg, transparent, #000 40%); }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
  ${H} [data-sidebar]::after { display: none; }
  ${H} [data-tour="projects-hero"]::before { inset: 0 0 0 38%; opacity: .55; }
}
`,
    live(o) { live(o, 2000, 1600); },
  };
  return cache;
}
