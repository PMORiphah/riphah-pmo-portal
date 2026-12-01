// Hashiya (Version 2.0, preview only). An illuminated manuscript page from the region's contemporary miniature
// tradition: warm wasli paper, a pistachio hashiya (margin) flecked with gold (zar-afshan), jadwal triple rules in lapis,
// gold and vermilion, and one neo-miniature gesture, a single sheet of gold leaf with a hard torn edge and a fine crackle.
// Riphah's navy and gold rendered in mineral pigments. The full jadwal is kept to three places (the dashboard hero, the
// project header, featured cards); every other card carries one gold hairline. Paper never moves: the only loop is the
// sidebar's gold catching the light (opacity), plus a pointer burnish and a once-per-session "Gilding" moment.
// Nothing here runs until the builder is called (R1): the production bundle, which drops V2, carries none of it.
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

export default function hashiya() {
  if (cache) return cache;
  const K = "hashiya", H = `html[data-theme="${K}"]`;
  // ── mineral palette ──
  const WASLI = "#F3EAD6", PAPER = "#FBF6EA", PAPER_HI = "#FFFDF6", LAPIS = "#1F2C66", LAPIS2 = "#2C4E9A";
  const GOLD = "#C9A04A", GOLD_D = "#7E5716", VERM = "#B4432B", INK = "#1F2747", INK2 = "#2E365A";
  const MUTED = "#5A5446", DIM = "#6A6252", PISTA = "#DCE2CC", PISTA2 = "#C9D2B5", ON = "#F7F0DF";
  const SANS = "'Alegreya Sans', 'Inter', sans-serif", TITLE = "'Markazi Text', Georgia, serif";

  // a small deterministic random source, so the art is identical on every load
  let seed = 7121994;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const r1 = (n) => Math.round(n * 10) / 10;

  // ── paper grain: fractal noise in a warm umber, painted once (multiply-like, about 4 %) ──
  const grain = (a) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .33  0 0 0 0 .26  0 0 0 0 .16  ${a} 0 0 0 0'/></filter><rect width='160' height='160' filter='url(#n)'/></svg>`);
  const GRAIN = grain(0.085);

  // ── zar-afshan: gold specks and a few hard-edged flakes, kept out of the label column ──
  // returns [specks svg body, highlight svg body] for a strip w × h; the highlights reuse some flake positions
  const flakePoly = (cx, cy, s) => {
    const n = 4 + Math.floor(rnd() * 3), a0 = rnd() * Math.PI * 2, p = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.7, rr = s * (0.55 + rnd() * 0.6); p.push(`${r1(cx + rr * Math.cos(a))},${r1(cy + rr * Math.sin(a))}`); }
    return p.join(" ");
  };
  const flecks = (w, h, n, opMin, opMax, flakeEvery = 6) => {
    let body = "", hi = "";
    for (let i = 0; i < n; i++) {
      const x = 2 + rnd() * (w - 4), y = 2 + rnd() * (h - 4), op = (opMin + rnd() * (opMax - opMin)).toFixed(2);
      if (i % flakeEvery === 0) {
        const pts = flakePoly(x, y, 1.8 + rnd() * 2.4);
        body += `<polygon points='${pts}' fill-opacity='${op}'/>`;
        hi += `<polygon points='${pts}'/>`;
      } else {
        const r = r1(0.45 + rnd() * 0.85);
        body += `<circle cx='${r1(x)}' cy='${r1(y)}' r='${r}' fill-opacity='${op}'/>`;
        if (rnd() < 0.3) hi += `<circle cx='${r1(x)}' cy='${r1(y)}' r='${r}'/>`;
      }
    }
    return [body, hi];
  };
  const tile = (w, h, inner) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${inner}</svg>`);
  // left margin strip (x 0-38 of the sidebar) and right margin strip (just inside the jadwal)
  const [fL, hL] = flecks(38, 320, 30, 0.42, 0.72, 5);
  const [fR, hR] = flecks(30, 280, 22, 0.42, 0.72, 5);
  const FLECK_L = tile(38, 320, `<g fill='${GOLD}'>${fL}</g>`), FLECK_R = tile(30, 280, `<g fill='${GOLD}'>${fR}</g>`);
  const SHINE_L = tile(38, 320, `<g fill='#F2D48A'>${hL}</g>`), SHINE_R = tile(30, 280, `<g fill='#F2D48A'>${hR}</g>`);
  // the phone tab bar: flecks anywhere, at half strength
  const [fT] = flecks(160, 60, 26, 0.2, 0.36, 6);
  const FLECK_T = tile(160, 60, `<g fill='${GOLD}'>${fT}</g>`);
  // a faint non-figurative vine climbing the outer edge: a sinuous stem with paired almond leaves and small buds
  const vine = (() => {
    const h = 240; let d = "M16 0", leaves = "";
    for (let y = 0; y <= h; y += 6) { const x = 16 + 6 * Math.sin((y / h) * Math.PI * 4); d += `L${r1(x)} ${y}`; }
    for (let k = 0; k < 8; k++) {
      const y = 15 + k * 30, x = 16 + 6 * Math.sin((y / h) * Math.PI * 4), side = k % 2 ? 1 : -1, len = 9 + (k % 3) * 1.5;
      const tx = x + side * len, ty = y - 7;
      leaves += `<path d='M${r1(x)} ${y}Q${r1(x + side * len * 0.35)} ${r1(y - 9)} ${r1(tx)} ${r1(ty)}Q${r1(x + side * len * 0.75)} ${r1(y - 1)} ${r1(x)} ${y}Z'/>`;
      if (k % 2 === 0) leaves += `<circle cx='${r1(x - side * 5)}' cy='${y + 5}' r='1.3'/>`;
    }
    return tile(38, h, `<g opacity='.11'><path d='${d}' fill='none' stroke='#2E4126' stroke-width='1.1'/><g fill='#2E4126'>${leaves}</g></g>`);
  })();

  // ── the gold leaf: two squares of leaf laid edge over edge, the way a gilder lays them. Each square has a hard,
  // slightly torn edge (short straight segments, small bites, broken corners) and catches the light at its own angle
  // (two-stop gilding, #E2C27A -> #B8862F, turned differently per square); the overlap shows as a deeper seam; a soft
  // specular band and a fine craquelure are clipped to the sheet; a few loose flakes sit beside it. Drawn to stretch
  // over the box it gilds (preserveAspectRatio none: the crackle tolerates the small stretch). ──
  const leafArt = (() => {
    const W = 240, Hh = 124;
    // one square: corners walked in short straight steps with a fine zigzag, a few small bites, the corners chipped
    const square = (C) => {
      const pts = [];
      for (let e = 0; e < 4; e++) {
        const [ax, ay] = C[e], [bx, by] = C[(e + 1) % 4], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
        const steps = Math.max(6, Math.round(L / 6.5));
        let bite = 0;
        for (let k = 1; k < steps; k++) {   // k = 0 is the corner itself: it breaks off
          const t = (k + (k > 1 && k < steps - 1 ? (rnd() - 0.5) * 0.6 : 0)) / steps;
          if (bite <= 0 && k > 1 && k < steps - 2 && rnd() < 0.08) bite = 1 + Math.floor(rnd() * 2);
          const depth = bite > 0 ? -(1.8 + rnd() * 2.2) : (k % 2 ? 1 : -1) * (0.25 + rnd() * 0.7);
          bite--;
          pts.push([ax + (bx - ax) * t - nx * depth, ay + (by - ay) * t - ny * depth]);
        }
      }
      return pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
    };
    // two squares of leaf, a touch out of true, the right one laid a little higher and over the left one
    const A = square([[12, 13], [134, 10], [136, 114], [10, 116]]);
    const B = square([[118, 6], [229, 9], [231, 108], [117, 111]]);
    // the overlap strip of the two (x 117-136), a deeper tone where the leaf is doubled
    const O = "118,10 135,10 136,111 117,111";
    // craquelure: a jittered lattice on a torus (so the 60 px tile repeats seamlessly), partly joined into fine cells
    const g = 4.5, nT = 12, T = 54, J = [];
    for (let a = 0; a < nT; a++) { J[a] = []; for (let b = 0; b < nT; b++) J[a][b] = [(rnd() - 0.5) * g * 0.8, (rnd() - 0.5) * g * 0.8, rnd() < 0.55, rnd() < 0.45]; }
    const pt = (a, b) => { const q = J[((a % nT) + nT) % nT][((b % nT) + nT) % nT]; return [a * g + q[0], b * g + q[1]]; };
    let cr = "";
    for (let a = -1; a <= nT; a++) for (let b = -1; b <= nT; b++) {
      const q = J[((a % nT) + nT) % nT][((b % nT) + nT) % nT], [x, y] = pt(a, b);
      if (q[2]) { const [x2, y2] = pt(a + 1, b); cr += `M${r1(x)} ${r1(y)}L${r1(x2)} ${r1(y2)}`; }
      if (q[3]) { const [x2, y2] = pt(a, b + 1); cr += `M${r1(x)} ${r1(y)}L${r1(x2)} ${r1(y2)}`; }
    }
    // loose flakes beside the edges
    let fl = "";
    [[4, 40], [5, 92], [236, 30], [237, 78], [70, 121], [182, 3], [160, 118]].forEach(([x, y], i) => { fl += `<polygon points='${flakePoly(x, y, (i % 3 ? 1.3 : 2) + rnd() * 1.1)}'/>`; });
    return (op) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${Hh}' viewBox='0 0 ${W} ${Hh}' preserveAspectRatio='none'><defs>`
      + `<linearGradient id='a' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#E2C27A'/><stop offset='1' stop-color='#B8862F'/></linearGradient>`
      + `<linearGradient id='b' x1='1' y1='0' x2='.15' y2='1'><stop offset='0' stop-color='#E2C27A'/><stop offset='1' stop-color='#B8862F'/></linearGradient>`
      + `<linearGradient id='s' x1='0' y1='0' x2='1' y2='.5'><stop offset='.18' stop-color='#FFF6D8' stop-opacity='0'/><stop offset='.36' stop-color='#FFF6D8' stop-opacity='.55'/><stop offset='.47' stop-color='#FFF6D8' stop-opacity='0'/><stop offset='.66' stop-color='#FFF6D8' stop-opacity='0'/><stop offset='.74' stop-color='#FFF6D8' stop-opacity='.3'/><stop offset='.82' stop-color='#FFF6D8' stop-opacity='0'/></linearGradient>`
      + `<clipPath id='c'><polygon points='${A}'/><polygon points='${B}'/></clipPath>`
      + `<pattern id='k' width='${T}' height='${T}' patternUnits='userSpaceOnUse'><path d='${cr}' fill='none' stroke='#7A561A' stroke-opacity='.17' stroke-width='.45'/></pattern></defs>`
      + `<g opacity='${op}'><polygon points='${A}' fill='url(#a)'/><polygon points='${B}' fill='url(#b)'/>`
      + `<polygon points='${O}' fill='#9C7124' fill-opacity='.16'/>`
      + `<g fill='#C99A45'>${fl}</g>`
      + `<g clip-path='url(#c)'><rect width='${W}' height='${Hh}' fill='url(#s)'/><rect width='${W}' height='${Hh}' fill='url(#k)'/></g>`
      + `<g fill='none' stroke='#8E6420' stroke-opacity='.55' stroke-width='.6' stroke-linejoin='miter'><polygon points='${A}'/><polygon points='${B}'/></g></g></svg>`);
  })();
  const LEAF = leafArt(1);

  // ── jadwal pieces ──
  const SIDE_JADWAL = `linear-gradient(90deg, ${LAPIS} 0 1px, ${WASLI} 1px 4px, ${GOLD} 4px 6px, ${WASLI} 6px 9px, ${VERM} 9px 10px) right top / 10px 100% no-repeat`;
  const LINE = (c, inset) => [
    `linear-gradient(${c}, ${c}) left ${inset}px top ${inset}px / calc(100% - ${inset * 2}px) 1px no-repeat`,
    `linear-gradient(${c}, ${c}) left ${inset}px bottom ${inset}px / calc(100% - ${inset * 2}px) 1px no-repeat`,
    `linear-gradient(${c}, ${c}) left ${inset}px top ${inset}px / 1px calc(100% - ${inset * 2}px) no-repeat`,
    `linear-gradient(${c}, ${c}) right ${inset}px top ${inset}px / 1px calc(100% - ${inset * 2}px) no-repeat`,
  ].join(", ");

  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const FEAT_KEYS = ["su_requested", "total_capex", "carry_forward", "pcds_received", "active_projects", "approved"];
  // approved / active projects are featured only where the page features them (health cards, campus cards), not in the CAPEX strip
  const FK = (k) => (k === "approved" || k === "active_projects") ? `:not([data-tour="kpi-strip"]) > [data-kpi="${k}"]` : `[data-kpi="${k}"]`;
  const FEAT_AFTER = FEAT_KEYS.map((k) => `${H} ${FK(k)} > div::after`).join(", ");
  const SH = "0 0 0 1px #C9A04A66, 0 1px 0 #FFFFFF, 0 14px 28px -22px rgba(90,74,42,.45)";
  const SH_LG = "0 0 0 1px #C9A04A66, 0 24px 44px -24px rgba(90,74,42,.5)";

  cache = {
    key: K, name: "Hashiya", mode: "light", group: "2.0",
    blurb: "An illuminated manuscript page: wasli paper, a pistachio margin flecked with gold, jadwal rules and one gold-leaf gesture.",
    swatch: { side: PISTA, page: WASLI, hero: "#FBF4E2", accent: LAPIS, line: GOLD },
    fonts: [
      font("Markazi Text", "v2/hashiya-markazi.woff2", "400 700"),
      font("Alegreya Sans", "v2/hashiya-alegreyasans-500.woff2", "500"),
      font("Alegreya Sans", "v2/hashiya-alegreyasans-700.woff2", "700"),
      font("Inter Tight", "v2/inter-tight.woff2", "100 900"),
    ],
    font: { display: SANS, mono: "'Inter Tight', 'IBM Plex Mono', ui-monospace, monospace" },
    type: {
      display: { fontWeight: 700, letterSpacing: "0" },
      h1: { fontWeight: 700, letterSpacing: "0" },
      h2: { fontWeight: 700, letterSpacing: "0" },
      metricXL: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      metric: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      metricSm: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      label: { fontFamily: SANS, fontWeight: 700, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFamily: "'Inter Tight', ui-monospace, monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "0" },
    },
    r: { sm: 2, md: 3, lg: 4, xl: 6 },
    brand: { blue: LAPIS2, blueBright: "#3560B5", gold: GOLD, goldDeep: GOLD_D, blueText: LAPIS2, goldText: GOLD_D },
    data: { positive: "#2F7A5C", info: LAPIS2, warning: "#C08A2A", danger: VERM, violet: "#6B4E9A", cyan: "#1F7A85", neutral: "#7D7566" },
    // text inks one step deeper than the spec's, so status text clears 4.5:1 on its own badge wash and over the hero paper
    dataText: { positive: "#24644A", info: LAPIS2, warning: "#7A4E0C", danger: "#96341F", violet: "#523A80", cyan: "#175F68", neutral: MUTED },
    tokens: {
      page: WASLI, pageAlt: "#EFE4CC", surface: PAPER, surfaceRaised: PAPER_HI, surfaceHi: WASLI,
      surfaceFloat: PAPER_HI, surfaceOver: PAPER_HI, glass: PAPER_HI,
      sidebar: `linear-gradient(180deg, ${PISTA}, ${PISTA2})`,
      sidebarFg: INK, sidebarFgSoft: "#242C22", sidebarFgOn: ON, sidebarName: INK,
      sidebarBorder: "#1F27471F", sidebarHover: "#1F274710", sidebarLogoFilter: "none",
      header: "#F3EAD6F7",
      border: "#6B5A3A2E", borderStrong: "#1F274740", borderAccent: "#C9A04A99",
      text: INK, textSoft: INK2, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: PAPER_HI, inputBorder: "#1F274730", inputFocus: LAPIS2,
      rowAlt: "transparent", rowHover: "#C9A04A14", rowActive: "#2C4E9A14",
      shadowSm: "0 0 0 1px #C9A04A55, 0 1px 0 #FFFFFF, 0 8px 18px -16px rgba(90,74,42,.4)",
      shadow: SH, shadowLg: SH_LG,
      glowSoft: (c) => `0 0 0 1px ${c}99, 0 14px 28px -22px rgba(90,74,42,.45)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 0 4px ${c}1F, 0 14px 28px -20px rgba(90,74,42,.5)`,
      wash: "18", washStrong: "28", badge: "22", ring: "55", glow: "30",
      goldText: GOLD_D, cursorLight: "rgba(201,160,74,.05)", cursorLightHero: "rgba(201,160,74,.07)",
      ambient: GRAIN,
      hero: "linear-gradient(180deg, #FBF4E2, #F3E7CC)", heroBorder: "transparent",
      heroFg: INK, heroFgSoft: INK2, heroFgMuted: "#504B3E", heroFgDim: "#5E574A",
      heroDivider: "#1F274724", heroAccent: LAPIS,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: LAPIS2, blueBright: "#3560B5", gold: GOLD,
    },
    css: chrome2(K, {
      tip: PAPER_HI, navActive: LAPIS, navShadow: "inset 0 0 0 1px #C9A04A99", navOn: ON,
      rail: GOLD, railGlow: "none", railExtra: "border-radius: 0 !important;",
      tile: "transparent", icon: ON, hoverIcon: VERM, hoverTile: "transparent", tabOn: LAPIS,
      tabArt: `background: linear-gradient(180deg, ${LAPIS} 0 1px, transparent 1px 4px, ${GOLD} 4px 6px, transparent 6px 9px, ${VERM} 9px 10px) top / 100% 10px no-repeat, ${FLECK_T} 0 12px / 160px 60px, linear-gradient(180deg, ${PISTA}, ${PISTA2});`,
    }) + `
${H} { --hs-leaf: ${LEAF}; --hs-grain: ${GRAIN}; }
${H} body { background: var(--hs-grain), ${WASLI} !important; font-variant-numeric: lining-nums; }
${H} .pmo-grid { display: none !important; }
/* Alegreya Sans defaults to oldstyle figures (a zero reads as a small "o"); an inline tabular-nums elsewhere resets
   lining back to the default, so every figure set in it is forced to lining, tabular */
${H} [style*="Alegreya"], ${H} [style*="Alegreya"] * { font-variant-numeric: lining-nums tabular-nums !important; }
/* the risk register's own literal severity colours are fills; as text they take mineral inks on paper */
${H} [style^="color: rgb(229, 72, 77)"], ${H} [style*="; color: rgb(229, 72, 77)"] { color: #96341F !important; text-shadow: none !important; }
${H} [style^="color: rgb(232, 166, 60)"], ${H} [style*="; color: rgb(232, 166, 60)"] { color: #8A4310 !important; text-shadow: none !important; }
${H} [style^="color: rgb(216, 176, 74)"], ${H} [style*="; color: rgb(216, 176, 74)"] { color: #6E520E !important; text-shadow: none !important; }
${H} [style^="color: rgb(34, 196, 168)"], ${H} [style*="; color: rgb(34, 196, 168)"] { color: #175F68 !important; text-shadow: none !important; }

/* ── the sidebar: the hashiya margin ── */
${H} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${H} [data-sidebar]::before {
  background: ${SIDE_JADWAL}, ${FLECK_R} right 12px top 40px / 30px 280px repeat-y, ${FLECK_L} left 0 top 0 / 38px 320px repeat-y, ${vine} left 0 top 60px / 38px 240px repeat-y; }
/* the burnish: brighter highlights on the same flecks; the gold catches the light now and then (opacity only) */
${H} [data-sidebar]::after {
  background: ${SHINE_R} right 12px top 40px / 30px 280px repeat-y, ${SHINE_L} left 0 top 0 / 38px 320px repeat-y;
  opacity: 0; animation: hashBurnish 10s ease-in-out infinite; will-change: opacity; }
@keyframes hashBurnish { 0%, 100% { opacity: 0 } 50% { opacity: .7 } }
/* warm paper light under the hand */
${H} [data-sidebar] > [data-tour="brand"]::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 200px; z-index: -1; pointer-events: none;
  background: radial-gradient(closest-side, rgba(255,248,230,.6), rgba(255,248,230,0));
  translate: 0 calc(var(--sy, 100px) - 100px); opacity: 0; transition: opacity .4s ease, translate .12s linear; }
${H} [data-sidebar][data-near] > [data-tour="brand"]::before { opacity: 1; }
${H} [data-sidebar] > [data-tour="brand"] { border-bottom-color: #C9A04A99 !important; border-image: linear-gradient(90deg, #C9A04A99 calc(100% - 13px), transparent calc(100% - 13px)) 1; }
${H} [data-sidebar] > [data-tour="account-tools"] { border-top-color: #C9A04A99 !important; border-image: linear-gradient(90deg, #C9A04A99 calc(100% - 13px), transparent calc(100% - 13px)) 1; }
/* the collapse control sits on the jadwal: a paper roundel with a gold ring */
${H} [data-sidebar] > button[aria-label$="sidebar"] { background: ${PAPER_HI} !important; border-color: ${GOLD} !important; color: ${LAPIS} !important; box-shadow: 0 0 0 2px ${WASLI}, 0 4px 10px -6px rgba(90,74,42,.5) !important; }
${H} [data-sidebar] [data-nav] { border-radius: 3px !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; }
/* the account: a lapis roundel, a gilded role pill, lapis badges, gold dashes (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${LAPIS}, ${LAPIS2}) !important; color: #FFFFFF !important;
  box-shadow: 0 0 0 1.5px ${GOLD}, 0 0 0 3px #F3EAD6AA !important; }
${H} [data-role-label] { background: ${GOLD} !important; color: ${INK} !important; border-color: transparent !important; box-shadow: none !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${LAPIS} !important; color: ${ON} !important; box-shadow: 0 0 0 1px #C9A04A99 !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${LAPIS} !important; color: ${ON} !important; box-shadow: 0 0 0 1px ${GOLD} !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${GOLD} !important; opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: #242C22 !important; }
/* arriving: the flecks settle, top down */
${H}[data-arrive] [data-sidebar]::before { animation: hashArrive 1.4s cubic-bezier(.2,.7,.2,1) both; }
@keyframes hashArrive { from { opacity: 0; translate: 0 -10px } to { opacity: 1; translate: 0 0 } }

/* ── top bar: one gold hairline; titles in Markazi ── */
${H} [data-topbar] { border-bottom: 1px solid #C9A04A66 !important; box-shadow: none !important; }
${H} [data-tour="page-title"] { font-family: ${TITLE} !important; font-weight: 600 !important; font-size: 25px !important; letter-spacing: 0 !important; line-height: 1.1 !important; }
${H} .pmo-verdict { font-family: ${TITLE} !important; font-weight: 600 !important; font-size: 35px !important; line-height: 1 !important; letter-spacing: 0 !important; }
${H} .pmo-verdict::before { background: radial-gradient(closest-side, var(--vg, rgba(201,160,74,.4)), transparent); opacity: .18; }
${H} [data-tour="detail-hero"] h2 { font-family: ${TITLE} !important; font-weight: 600 !important; font-size: 31px !important; letter-spacing: 0 !important; line-height: 1.1 !important; }

/* ── the dashboard hero: a page framed by the full jadwal, one gold leaf at the right ── */
${H} [data-tour="hero"] { box-shadow: inset 0 0 0 1px #1F2C66B3, inset 0 0 0 5px #FBF4E2, inset 0 0 0 7px ${GOLD}, inset 0 0 0 10px #FBF4E2, inset 0 0 0 11px #B4432BB3 !important; }
${H} [data-tour="hero"] > .pmo-scan { background: var(--hs-grain);
  -webkit-mask: linear-gradient(90deg, transparent 45%, #000 70%); mask: linear-gradient(90deg, transparent 45%, #000 70%); }
${H} [data-tour="hero"] > .pmo-scan::before, ${H} [data-tour="hero"] > .pmo-scan::after { content: none; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding: 27px 34px !important; } }
/* the one gold leaf is laid under the Total itself, so it gilds exactly that figure at every width and never reaches
   the CPI / SPI beside it; the leaf (::before) and the burnishing stone (::after) paint under the Total's text */
${H} [data-tour="hero-total"] > * { position: relative; z-index: 1; }
${H} [data-tour="hero-total"]::before { content: ""; position: absolute; inset: -15px -17px -13px -15px; z-index: 0; pointer-events: none;
  background: var(--hs-leaf) 0 0 / 100% 100% no-repeat; opacity: .72; }
${H} [data-tour="hero-total"]::after { content: ""; position: absolute; inset: -15px -17px -13px -15px; z-index: 0; pointer-events: none;
  -webkit-mask: var(--hs-leaf) 0 0 / 100% 100% no-repeat; mask: var(--hs-leaf) 0 0 / 100% 100% no-repeat;
  background: linear-gradient(100deg, rgba(255,250,232,0) 25%, rgba(255,250,232,.95) 50%, rgba(255,250,232,0) 75%) no-repeat;
  background-size: 180px 100%; background-position: right 420px top 0;
  mix-blend-mode: overlay; opacity: 0; transition: opacity .5s ease, background-position .2s linear; }
/* a burnishing stone under the hand: it lifts the gold it passes and leaves the paper as it was (overlay) */
${H} [data-tour="hero"][data-lit] [data-tour="hero-total"]:hover::after { opacity: .9;
  background-position: right calc((1 - var(--px, 2)) * 100vw - 137px) top 0; }
/* the Total sits on the gold leaf like a title on an illuminated panel: its small print takes the deeper ink */
${H} [data-tour="hero-total"] span, ${H} [data-tour="hero-total"] > div:first-child, ${H} [data-tour="hero-total"] > div:last-child { color: ${INK} !important; }

/* ── the projects strip: a slim gold inset line and a small leaf, static ── */
${H} [data-tour="projects-hero"]::before { border-radius: inherit; background: ${LINE("#C9A04A99", 6)}; }
/* the page's key figures at the right (approved, carry forward) are written on a small gilded panel, as the Total is */
${H} [data-tour="projects-hero"] > div[style*="margin-left: auto"] > * { position: relative; z-index: 1; }
${H} [data-tour="projects-hero"] > div[style*="margin-left: auto"]::before { content: ""; position: absolute; inset: -5px -14px -4px -18px; z-index: 0; pointer-events: none;
  background: var(--hs-leaf) 0 0 / 100% 100% no-repeat; opacity: .54; }
${H} [data-tour="projects-hero"] > div[style*="margin-left: auto"] div[style*="color: rgb(36, 100, 74)"] { color: #184B37 !important; }

/* ── the project header (R6): its own box-shadow (the amber PCR edge) is untouched ── */
/* the approved budget is written on a small gilded panel (gold = approved), in a deeper burnished ink */
${H} [data-tour="detail-approved"] { position: relative; }
${H} [data-tour="detail-approved"] > * { position: relative; z-index: 1; }
${H} [data-tour="detail-approved"]::before { content: ""; position: absolute; inset: -9px -14px -8px -14px; z-index: 0; pointer-events: none;
  background: var(--hs-leaf) 0 0 / 100% 100% no-repeat; opacity: .56; }
${H} [data-tour="detail-approved"] div[style*="color: rgb(201, 160, 74)"] { color: #50380C !important; }
${H} div:has(> [data-tour="detail-hero"])::after { content: ""; position: absolute; inset: 5px 5px 5px 9px; z-index: 0; pointer-events: none; border-radius: inherit;
  box-shadow: inset 0 0 0 1px #1F2C6666, inset 0 0 0 4px ${PAPER}, inset 0 0 0 6px ${GOLD}; }
${H} div:has(> [data-tour="detail-hero"]) > * { position: relative; z-index: 1; }

/* ── cards: paper with one gold hairline (the shadow token); featured cards ruled with the jadwal ── */
/* the RACI card paints its own cool white in light mode: it takes the paper instead */
${H} .raci-card { background: linear-gradient(160deg, ${PAPER_HI}, ${PAPER} 70%) !important; }
${CARD} { background-color: ${PAPER} !important; background-image: linear-gradient(180deg, rgba(255,255,255,.5), rgba(255,255,255,0) 30%) !important; }
${FEAT_AFTER} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  box-shadow: inset 0 0 0 1px #1F2C6670; background: ${LINE("#C9A04ACC", 4)}; }
/* KPI labels get the width: the edit pencil waits at the card's foot (its own inline opacity still wakes it) */
${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; }
/* fills used directly as text (Discussion button, "Delayed", the approved budget) write in their text inks instead */
${H} button[style*="color: rgb(192, 138, 42)"], ${H} [style^="color: rgb(192, 138, 42)"], ${H} [style*="; color: rgb(192, 138, 42)"] { color: #7A4E0C !important; }
${H} [style^="color: rgb(201, 160, 74)"], ${H} [style*="; color: rgb(201, 160, 74)"] { color: ${GOLD_D} !important; }
${H} [style^="color: rgb(125, 117, 102)"], ${H} [style*="; color: rgb(125, 117, 102)"] { color: ${MUTED} !important; }
@media (max-width: 1599px) { ${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .05em !important; } }
/* 1180-1339 px: the seven CAPEX cards stay on one row (they wrapped 6 + 1) */
@media (min-width: 1180px) and (max-width: 1439px) {
  ${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(132px, 100%), 1fr)) !important; }
  ${H} [data-tour="kpi-strip"] [data-kpi] div[style*="line-clamp"] { font-size: 10px !important; letter-spacing: .04em !important; }
}
@media (min-width: 720px) {
  ${CARD} { padding-left: 13px !important; padding-right: 12px !important; }
  ${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
}
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(180deg, ${LAPIS} 0 1px, ${GOLD} 1px 2px, ${VERM} 2px 3px) !important; height: 3px !important; box-shadow: none !important; }
${H} [role="tooltip"] { border: 1px solid ${GOLD} !important; box-shadow: ${SH_LG} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${PAPER_HI} !important; border: 1px solid ${GOLD} !important; border-radius: 3px !important; box-shadow: ${SH_LG} !important; }

/* ── tables: a ledger with a double gold rule under an uppercase head ── */
${H} table thead th { background: ${WASLI} !important; color: ${LAPIS} !important; font-family: ${SANS} !important; font-weight: 700 !important;
  text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important; line-height: 1.15 !important;
  box-shadow: inset 0 -1px 0 ${GOLD}, inset 0 -2px 0 ${WASLI}, inset 0 -3px 0 ${GOLD} !important; }
${H} table tbody td { border-bottom-color: #1F274714 !important; }
${H} table tbody tr:hover > td { background-color: #C9A04A12; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${VERM} !important; }
${H} table td, ${H} table th { font-variant-numeric: lining-nums tabular-nums; }

/* ── charts: mineral pigments on paper, dotted gold rules ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: rgba(201,160,74,.2) !important; stroke-dasharray: 1 4 !important; }
${H} .recharts-cartesian-grid-vertical { display: none; }
${H} .recharts-cartesian-axis-line { display: none; }
${H} .recharts-cartesian-axis-tick-line { stroke: rgba(201,160,74,.35); }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums lining-nums; }
${H} #pmoActualFill stop:first-child { stop-color: #2F7A5C; stop-opacity: .22; }
${H} #pmoPlannedFill stop { stop-color: ${GOLD}; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .2; }
${H} .recharts-sector { stroke: ${PAPER}; stroke-width: 2px; }
${H} .recharts-reference-line line { stroke: ${VERM} !important; stroke-dasharray: 4 3; }
${H} .recharts-tooltip-cursor { fill: #C9A04A12; stroke: #C9A04A55; }

/* ── phone tab bar ── */
${H} #pmo-bottom-tabs { border-top: 0 !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { background: ${GOLD} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }

/* ── the signature moment, "Gilding": the leaf is laid, the burnishing stone crosses it, the frames are ruled ── */
${H}[data-moment] [data-tour="hero-total"]::before { animation: hashGild 1.1s cubic-bezier(.2,.7,.1,1) both; will-change: transform, opacity; }
@keyframes hashGild { from { opacity: 0; scale: .96; rotate: -1deg } to { opacity: .72; scale: 1; rotate: 0deg } }
${H}[data-moment] [data-tour="hero-total"]::after { transition: none; animation: hashStone .8s cubic-bezier(.45,.05,.4,1) .7s both; }
/* the stone crosses the leaf once (its band is clipped to the leaf by the mask; a small area, painted for 0.8 s) */
@keyframes hashStone { 0% { background-position: right 300px top 0; opacity: 0 } 12% { opacity: 1 } 88% { opacity: 1 } 100% { background-position: right -200px top 0; opacity: 0 } }
${FEAT_KEYS.map((k, i) => `${H}[data-moment] ${FK(k)} > div::after { animation: hashRule .5s ease-out ${1200 + i * 60}ms both; }`).join("\n")}
@keyframes hashRule { from { opacity: 0 } to { opacity: 1 } }

/* ── phones ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { box-shadow: inset 0 0 0 1px ${GOLD} !important; }
  ${H} [data-tour="page-title"] { font-size: 22px !important; }
  ${H} .pmo-verdict { font-size: 28px !important; }
  ${H} [data-tour="detail-hero"] h2 { font-size: 24px !important; }
  ${H} [data-tour="hero"] > .pmo-scan { -webkit-mask: none; mask: none; }
  ${H} [data-tour="hero-total"]::before { inset: -12px -20px -10px -14px; opacity: .64; animation: none !important; }
  ${H} [data-tour="hero-total"]::after { display: none; }
  ${H} [data-sidebar]::after { display: none; }
}

/* ── reduced motion: the still frame (R8) ── */
${H}[data-calm] [data-sidebar]::after { animation: none; opacity: 0; }
${H}[data-calm] [data-sidebar]::before { animation: none; opacity: 1; translate: 0 0; }
${H}[data-calm] [data-tour="hero-total"]::before { animation: none; opacity: .72; scale: 1; rotate: 0deg; }
${H}[data-calm] [data-tour="hero-total"]::after { animation: none; opacity: 0; transition: none; }
${FEAT_KEYS.map((k) => `${H}[data-calm] ${FK(k)} > div::after`).join(", ")} { animation: none; opacity: 1; }
@media (forced-colors: active), print {
  ${H} [data-tour="detail-approved"]::before, ${H} div:has(> [data-tour="detail-hero"])::after, ${FEAT_AFTER},
  ${H} [data-tour="hero-total"]::before, ${H} [data-tour="hero-total"]::after, ${H} [data-tour="projects-hero"] > div[style*="margin-left: auto"]::before { display: none !important; }
}
/* phones: nothing animates (the frames and the leaf are simply there) */
@media (max-width: 719px) {
  ${FEAT_KEYS.map((k) => `${H}[data-moment] ${FK(k)} > div::after`).join(", ")} { animation: none; opacity: 1; }
  ${H}[data-arrive] [data-sidebar]::before { animation: none; }
  ${H}[data-calm] [data-tour="hero-total"]::before { opacity: .64; }
}
`,
    live(o) { live(o, 2000, 1400); },
  };
  return cache;
}
