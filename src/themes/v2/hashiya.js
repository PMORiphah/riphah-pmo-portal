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

  // ── the gold leaf: a hard torn polygonal edge (short straight segments), two-stop gilding, a fine clipped crackle ──
  const leaf = (w, hh, n, id) => {
    const cx = w / 2, cy = hh / 2, rx = w * 0.44, ry = hh * 0.42, pts = [];
    const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3];
    for (let i = 0; i < n; i++) {
      const t = (i + (rnd() - 0.5) * 0.6) / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      // a squarish sheet (superellipse), slow warps, then per-vertex jitter and the odd tear
      const e = 2 / 4.2, bx = Math.sign(c) * Math.pow(Math.abs(c), e), by = Math.sign(s) * Math.pow(Math.abs(s), e);
      let k = 1 + 0.07 * Math.sin(2 * t + ph[0]) + 0.05 * Math.sin(3 * t + ph[1]) + 0.03 * Math.sin(5 * t + ph[2]);
      k += (rnd() - 0.5) * 0.06;
      if (rnd() < 0.09) k -= 0.07 + rnd() * 0.09;
      pts.push([cx + bx * rx * k, cy + by * ry * k]);
    }
    const poly = pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
    // crackle: random walks with small branches, drawn once and clipped to the sheet
    let cr = "";
    for (let c = 0; c < 16; c++) {
      let x = cx + (rnd() - 0.5) * rx * 1.9, y = cy + (rnd() - 0.5) * ry * 1.9, a = rnd() * Math.PI * 2; cr += `M${r1(x)} ${r1(y)}`;
      const steps = 5 + Math.floor(rnd() * 6);
      for (let s = 0; s < steps; s++) {
        a += (rnd() - 0.5) * 1.1; const L = 9 + rnd() * 18; x += Math.cos(a) * L; y += Math.sin(a) * L; cr += `L${r1(x)} ${r1(y)}`;
        if (rnd() < 0.25) { const b = a + (rnd() < 0.5 ? 1 : -1) * (0.8 + rnd() * 0.6), bl = 6 + rnd() * 10; cr += `M${r1(x + Math.cos(b) * bl)} ${r1(y + Math.sin(b) * bl)}L${r1(x)} ${r1(y)}`; }
      }
    }
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${hh}' viewBox='0 0 ${w} ${hh}'><defs><linearGradient id='g${id}' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#E2C27A'/><stop offset='1' stop-color='#B8862F'/></linearGradient><clipPath id='c${id}'><polygon points='${poly}'/></clipPath></defs><polygon points='${poly}' fill='url(#g${id})'/><path d='${cr}' fill='none' stroke='#8A6420' stroke-opacity='.25' stroke-width='.5' clip-path='url(#c${id})'/><polygon points='${poly}' fill='none' stroke='#9A6E22' stroke-opacity='.55' stroke-width='.6' stroke-linejoin='miter'/></svg>`);
  };
  const LEAF = leaf(320, 210, 82, "h"), LEAF_S = leaf(150, 100, 64, "s");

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
  const FEAT = FEAT_KEYS.map((k) => `${H} [data-kpi="${k}"] > div`).join(", ");
  const FEAT_AFTER = FEAT_KEYS.map((k) => `${H} [data-kpi="${k}"] > div::after`).join(", ");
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
    dataText: { positive: "#2F7A5C", info: LAPIS2, warning: "#8A5A10", danger: "#A63C26", violet: "#5A3F88", cyan: "#1A6A74", neutral: MUTED },
    tokens: {
      page: WASLI, pageAlt: "#EFE4CC", surface: PAPER, surfaceRaised: PAPER_HI, surfaceHi: WASLI,
      surfaceFloat: PAPER_HI, surfaceOver: PAPER_HI, glass: PAPER_HI,
      sidebar: `linear-gradient(180deg, ${PISTA}, ${PISTA2})`,
      sidebarFg: INK, sidebarFgSoft: "#3F4A3A", sidebarFgOn: ON, sidebarName: INK,
      sidebarBorder: "#1F27471F", sidebarHover: "#1F274710", sidebarLogoFilter: "none",
      header: "#F3EAD6F7",
      border: "#1F274720", borderStrong: "#1F274740", borderAccent: "#C9A04A99",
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
      heroFg: INK, heroFgSoft: INK2, heroFgMuted: MUTED, heroFgDim: DIM,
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
${H} body { background: ${GRAIN}, ${WASLI} !important; font-variant-numeric: lining-nums; }
${H} .pmo-grid { display: none !important; }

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
${H} [data-sidebar] > [data-tour="brand"] { box-shadow: 0 1px 0 #C9A04A66; }
${H} [data-sidebar] [data-nav] { border-radius: 3px !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; }
/* the account: a lapis roundel, a gilded role pill, lapis badges, gold dashes (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${LAPIS}, ${LAPIS2}) !important; color: #FFFFFF !important;
  box-shadow: 0 0 0 1.5px ${GOLD}, 0 0 0 3px #F3EAD6AA !important; }
${H} [data-role-label] { background: ${GOLD} !important; color: ${INK} !important; border-color: transparent !important; box-shadow: none !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${LAPIS} !important; color: ${ON} !important; box-shadow: 0 0 0 1px #C9A04A99 !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${LAPIS} !important; color: ${ON} !important; box-shadow: 0 0 0 1px ${GOLD} !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${GOLD} !important; opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: #3F4A3A !important; }
/* arriving: the flecks settle, top down */
${H}[data-arrive] [data-sidebar]::before { animation: hashArrive 1.4s cubic-bezier(.2,.7,.2,1) both; }
@keyframes hashArrive { from { opacity: 0; translate: 0 -10px } to { opacity: 1; translate: 0 0 } }

/* ── top bar: one gold hairline; titles in Markazi ── */
${H} [data-topbar] { border-bottom: 1px solid #C9A04A66 !important; box-shadow: none !important; }
${H} [data-tour="page-title"] { font-family: ${TITLE} !important; font-weight: 600 !important; font-size: 1.12em !important; letter-spacing: 0 !important; line-height: 1.1 !important; }
${H} .pmo-verdict { font-family: ${TITLE} !important; font-weight: 600 !important; font-size: 1.12em; letter-spacing: 0 !important; }
${H} .pmo-verdict::before { background: radial-gradient(closest-side, var(--vg, rgba(201,160,74,.4)), transparent); opacity: .18; }
${H} [data-tour="detail-hero"] h2 { font-family: ${TITLE} !important; font-weight: 600 !important; font-size: 1.12em; letter-spacing: 0 !important; line-height: 1.1 !important; }

/* ── the dashboard hero: a page framed by the full jadwal, one gold leaf at the right ── */
${H} [data-tour="hero"] { box-shadow: inset 0 0 0 1px #1F2C6666, inset 0 0 0 5px #FBF4E2, inset 0 0 0 7px ${GOLD}, inset 0 0 0 10px #FBF4E2, inset 0 0 0 11px #B4432B80 !important; }
${H} [data-tour="hero"] > .pmo-scan { background: ${GRAIN};
  -webkit-mask: linear-gradient(90deg, transparent 45%, #000 70%); mask: linear-gradient(90deg, transparent 45%, #000 70%); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: 11px; border-radius: 0; background: ${LEAF} right -34px center / auto 150% no-repeat; opacity: .4; will-change: auto; }
${H} [data-tour="hero"] > .pmo-scan::after { inset: 11px auto 11px 0; width: 18%; border-radius: 0;
  background: linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,.55), rgba(255,255,255,0));
  translate: calc(var(--lx, -999px) - 60px) 0; opacity: 0; transition: opacity .5s ease, translate .18s linear; }
${H} [data-tour="hero"][data-lit] > .pmo-scan::after { opacity: .6; }

/* ── the projects strip: a slim gold inset line and a small leaf, static ── */
${H} [data-tour="projects-hero"]::before { border-radius: inherit; background: ${LINE("#C9A04A99", 6)}, ${LEAF_S} right 26px center / auto 74% no-repeat; }

/* ── the project header (R6): its own box-shadow (the amber PCR edge) is untouched ── */
${H} div:has(> [data-tour="detail-hero"])::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${LEAF_S} right 30px center / auto 78% no-repeat; opacity: .35; }
${H} div:has(> [data-tour="detail-hero"])::after { content: ""; position: absolute; inset: 0; left: 6px; z-index: 0; pointer-events: none; border-radius: inherit;
  box-shadow: inset 0 0 0 1px #1F2C6666, inset 0 0 0 4px ${PAPER}, inset 0 0 0 6px ${GOLD}; }
${H} div:has(> [data-tour="detail-hero"]) > * { position: relative; z-index: 1; }

/* ── cards: paper with one gold hairline (the shadow token); featured cards ruled with the jadwal ── */
${CARD} { background-color: ${PAPER} !important; background-image: linear-gradient(180deg, rgba(255,255,255,.5), rgba(255,255,255,0) 30%) !important; }
${FEAT_AFTER} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  box-shadow: inset 0 0 0 1px #1F2C663D; background: ${LINE("#C9A04A99", 4)}; }
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(180deg, ${LAPIS} 0 1px, ${GOLD} 1px 2px, ${VERM} 2px 3px) !important; height: 3px !important; box-shadow: none !important; }
${H} [role="tooltip"] { border: 1px solid ${GOLD} !important; box-shadow: ${SH_LG} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${PAPER_HI} !important; border: 1px solid ${GOLD} !important; border-radius: 3px !important; box-shadow: ${SH_LG} !important; }

/* ── tables: a ledger with a double gold rule under an uppercase head ── */
${H} table thead th { background: ${WASLI} !important; color: ${LAPIS} !important; font-family: ${SANS} !important; font-weight: 700 !important;
  text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important; line-height: 1.25 !important;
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
${H} .recharts-sector { stroke: ${PAPER}; stroke-width: 2px; }
${H} .recharts-reference-line line { stroke: ${VERM} !important; stroke-dasharray: 4 3; }
${H} .recharts-tooltip-cursor { fill: #C9A04A12; stroke: #C9A04A55; }

/* ── phone tab bar ── */
${H} #pmo-bottom-tabs { border-top: 0 !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { background: ${GOLD} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }

/* ── the signature moment, "Gilding": the leaf is laid, the burnishing stone crosses it, the frames are ruled ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: hashGild 1.1s cubic-bezier(.2,.7,.1,1) both; will-change: transform, opacity; }
@keyframes hashGild { from { opacity: 0; scale: .96; rotate: -1deg } to { opacity: .4; scale: 1; rotate: 0deg } }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { transition: none; animation: hashStone .8s cubic-bezier(.45,.05,.4,1) .7s both; will-change: transform, opacity; }
@keyframes hashStone { 0% { translate: -60% 0; opacity: 0 } 12% { opacity: .9 } 88% { opacity: .9 } 100% { translate: 600% 0; opacity: 0 } }
${FEAT_KEYS.map((k, i) => `${H}[data-moment] [data-kpi="${k}"] > div::after { animation: hashRule .5s ease-out ${1200 + i * 60}ms both; }`).join("\n")}
@keyframes hashRule { from { opacity: 0 } to { opacity: 1 } }

/* ── phones ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { box-shadow: inset 0 0 0 1px ${GOLD} !important; }
  ${H} [data-tour="hero"] > .pmo-scan { -webkit-mask: none; mask: none; }
  ${H} [data-tour="hero"] > .pmo-scan::before { inset: 0; background: ${LEAF_S} right 10px top 12px / 120px auto no-repeat; opacity: .3; animation: none !important; }
  ${H} [data-tour="hero"] > .pmo-scan::after { display: none; }
  ${H} [data-sidebar]::after { display: none; }
  ${H} div:has(> [data-tour="detail-hero"])::before { background-size: auto 56%; background-position: right 12px top 14px; }
}

/* ── reduced motion: the still frame (R8) ── */
${H}[data-calm] [data-sidebar]::after { animation: none; opacity: 0; }
${H}[data-calm] [data-sidebar]::before { animation: none; opacity: 1; translate: 0 0; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; opacity: .4; scale: 1; rotate: 0deg; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; opacity: 0; }
${FEAT_KEYS.map((k) => `${H}[data-calm] [data-kpi="${k}"] > div::after`).join(", ")} { animation: none; opacity: 1; }
`,
    live(o) { live(o, 2000, 1400); },
  };
  return cache;
}
