// Observatory (Version 2.0, preview only). The portfolio as a clear night over a deep blue-green sky: silver-white
// starlight, one warm star colour used rarely, a star-atlas graticule in the sidebar and an orrery seen from straight
// above behind the dashboard header, in which only the planets turn (160 s and 420 s per turn). Cartographic and calm:
// no zodiac, no sci-fi, no meteor. Every star field is generated here with a seeded PRNG (mulberry32, fixed seeds), so
// the sky is the same on every load. Nothing is built until the builder is called (R1).
import { chrome2, svg, font, live } from "./kit2.js";

let cache = null;

export default function observatory() {
  if (cache) return cache;
  const K = "observatory", H = `html[data-theme="${K}"]`;

  // ── palette ──
  const PAGE = "#06121A", PAGE2 = "#051019", SURF = "#0B1B25", RAISED = "#102330", HI = "#152B3A", FLOAT = "#0E1F2A";
  const SIDE_TOP = "#0A1A24", SIDE = "#040C12", INPUT = "#091821";
  const TEXT = "#E6EEF0", SOFT = "#C3D2D7", MUTED = "#9DB2BA", DIM = "#86A0A9", STAR = "#F3F6F7";
  const TEAL = "#A8D0D8", TEAL2 = "#C2E0E6", WARM = "#F0B98D", WARM_D = "#C98F63";
  const S = (a) => `rgba(199,214,219,${a})`;   // starlight (silver) at alpha a
  const T = (a) => `rgba(168,208,216,${a})`;   // silver-teal at alpha a

  // ── seeded sky ──
  const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f1 = (n) => +n.toFixed(1), f2 = (n) => +n.toFixed(2);
  // n stars in w x h; `ok(x, y)` says where a star may sit; `bias` > 1 packs them toward the bottom
  function stars(seed, n, w, h, { r = [0.4, 1.4], o = [0.25, 0.8], ok = () => true, bias = 1, fill = "#E6EEF0" } = {}) {
    const rnd = mulberry32(seed); let out = "", placed = 0, guard = 0;
    while (placed < n && guard++ < n * 400) {
      const x = rnd() * w, y = Math.pow(rnd(), 1 / bias) * h;
      if (!ok(x, y)) continue;
      const rr = r[0] + rnd() * (r[1] - r[0]), oo = o[0] + rnd() * (o[1] - o[0]);
      out += `<circle cx='${f1(x)}' cy='${f1(y)}' r='${f2(rr)}' fill='${fill}' fill-opacity='${f2(oo)}'/>`; placed++;
    }
    return out;
  }
  // a four-point star glint (two crossed thin diamonds) of half-length l at x, y
  const glint = (x, y, l, op, c = "#FFFFFF") => {
    const w = l * 0.16;
    return `<path d='M${x} ${y - l}L${x + w} ${y}L${x} ${y + l}L${x - w} ${y}ZM${x - l} ${y}L${x} ${y - w}L${x + l} ${y}L${x} ${y + w}Z' fill='${c}' fill-opacity='${op}'/><circle cx='${x}' cy='${y}' r='${f2(l * 0.22)}' fill='${c}' fill-opacity='${Math.min(1, op + 0.1)}'/>`;
  };
  const doc = (w, h, body, extra = "") => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' ${extra}>${body}</svg>`);

  // ── the celestial graticule: an orthographic sphere (curved meridians as ellipse arcs, straight parallels) ──
  function graticule(cx, cy, R, stroke, { meridians = [15, 30, 45, 60, 75], parallels = [-60, -45, -30, -15, 0, 15, 30, 45, 60], width = 1 } = {}) {
    let d = `<circle cx='${cx}' cy='${cy}' r='${R}'/>`;
    for (const m of meridians) d += `<ellipse cx='${cx}' cy='${cy}' rx='${f1(R * Math.sin(m * Math.PI / 180))}' ry='${R}'/>`;
    d += `<path d='M${cx} ${cy - R}V${cy + R}`;
    for (const p of parallels) { const y = cy + R * Math.sin(p * Math.PI / 180), hw = R * Math.cos(p * Math.PI / 180); d += `M${f1(cx - hw)} ${f1(y)}H${f1(cx + hw)}`; }
    d += `'/>`;
    return `<g fill='none' stroke='${stroke}' stroke-width='${width}'>${d}</g>`;
  }

  // ── sidebar: graticule + a 60-star field (none across the label column, x 40-200), a faint Milky Way band ──
  const SW = 244, SH = 1100;
  const sideOk = (x) => x < 20 || x > 228;   // stars only in the outer margins: never under a label, icon or badge
  const sideSky = doc(SW, SH, `<defs><radialGradient id='m'><stop offset='0' stop-color='#C7D6DB' stop-opacity='.06'/><stop offset='.6' stop-color='#C7D6DB' stop-opacity='.025'/><stop offset='1' stop-color='#C7D6DB' stop-opacity='0'/></radialGradient><linearGradient id='pf' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='244' y2='0'><stop offset='0' stop-color='#A8D0D8' stop-opacity='.10'/><stop offset='.07' stop-color='#A8D0D8' stop-opacity='.10'/><stop offset='.25' stop-color='#A8D0D8' stop-opacity='0'/><stop offset='.75' stop-color='#A8D0D8' stop-opacity='0'/><stop offset='.93' stop-color='#A8D0D8' stop-opacity='.10'/><stop offset='1' stop-color='#A8D0D8' stop-opacity='.10'/></linearGradient></defs>
<ellipse cx='130' cy='760' rx='560' ry='92' fill='url(#m)' transform='rotate(-58 130 760)'/>
${graticule(122, 640, 470, T(0.10), { parallels: [] })}
${(() => { let d = ""; for (const pl of [-60, -45, -30, -15, 0, 15, 30, 45, 60]) { const y = 640 + 470 * Math.sin(pl * Math.PI / 180), hw = 470 * Math.cos(pl * Math.PI / 180); d += `M${f1(122 - hw)} ${f1(y)}H${f1(122 + hw)}`; }
  return `<path d='${d}' fill='none' stroke='url(#pf)' stroke-width='1'/>`; })()}
${stars(11, 60, SW, SH, { ok: sideOk, bias: 1.8 })}`);
  // the drifting layer: 18 brighter stars on a 240 px tile (seamless when it moves by one tile)
  const driftTile = doc(SW, 240, (() => {
    const rnd = mulberry32(29); let s = "", n = 0;
    while (n < 18) { const x = rnd() * SW, y = rnd() * 240; if (!(x < 15 || x > 231)) continue; const r = 0.8 + rnd() * 0.8;
      s += n % 6 === 0 ? glint(f1(x), f1(y), 3.4, 0.9, "#F3F6F7") : `<circle cx='${f1(x)}' cy='${f1(y)}' r='${f2(r)}' fill='#F3F6F7' fill-opacity='${f2(0.7 + rnd() * 0.3)}'/>`; n++; }
    return s;
  })());
  const brandGlint = doc(18, 18, glint(9, 9, 9, 0.95, "#FFFFFF"));

  // ── the orrery, seen from straight above: three still circles, 72 ticks on the outer, the sun, one parked planet ──
  const O = 480, OC = 240;   // 480 px square, centre (240, 240): placed so its centre sits at calc(100% - 120px) 50%
  const orrery = (ringOp = 0.18, sun = true) => {
    let ticks = "";
    for (let i = 0; i < 72; i++) {
      if (i >= 53 && i <= 55) continue;   // 265-275 deg: the outer ring crosses the SPI readout there, so it is a bare hairline
      const a = i * 5 * Math.PI / 180, long = i % 6 === 0, r0 = 230 - (long ? 5 : 3), r1 = 230 + (long ? 5 : 3);
      ticks += `M${f1(OC + Math.sin(a) * r0)} ${f1(OC - Math.cos(a) * r0)}L${f1(OC + Math.sin(a) * r1)} ${f1(OC - Math.cos(a) * r1)}`;
    }
    const park = (deg, r) => [f1(OC + Math.sin(deg * Math.PI / 180) * r), f1(OC - Math.cos(deg * Math.PI / 180) * r)];
    const [px, py] = park(288, 160);   // in the top margin over the SPI column, clear of every label (y ~ 11 px)
    return `<g fill='#B8D0D8' fill-opacity='.016'><circle cx='${OC}' cy='${OC}' r='230'/><circle cx='${OC}' cy='${OC}' r='160'/><circle cx='${OC}' cy='${OC}' r='90'/></g>
<g fill='none' stroke='#B8D0D8' stroke-opacity='${ringOp}' stroke-width='1'><circle cx='${OC}' cy='${OC}' r='90'/><circle cx='${OC}' cy='${OC}' r='160'/><circle cx='${OC}' cy='${OC}' r='230'/></g><path d='${ticks}' fill='none' stroke='#C7D6DB' stroke-opacity='${f2(Math.min(1, ringOp * 1.25))}' stroke-width='1' stroke-linecap='round'/>
${sun ? `<circle cx='${OC}' cy='${OC}' r='70' fill='url(#corona)'/><circle cx='${OC}' cy='${OC}' r='12' fill='url(#sun)'/><circle cx='${OC}' cy='${OC}' r='3' fill='#F3F6F7' fill-opacity='.45'/>` : ""}
<circle cx='${px}' cy='${py}' r='2.6' fill='#C3D2D7' fill-opacity='.9'/><circle cx='${px}' cy='${py}' r='5.5' fill='none' stroke='#C3D2D7' stroke-opacity='.28'/>`;
  };
  const sunDef = `<defs><radialGradient id='corona'><stop offset='0' stop-color='#C2E0E6' stop-opacity='.14'/><stop offset='1' stop-color='#C2E0E6' stop-opacity='0'/></radialGradient><radialGradient id='sun'><stop offset='0' stop-color='#F3F6F7' stop-opacity='.35'/><stop offset='1' stop-color='#F3F6F7' stop-opacity='0'/></radialGradient></defs>`;
  const heroOrrery = doc(O, O, sunDef + orrery(0.21));
  const phoneOrrery = doc(O, O, sunDef + orrery(0.5));
  // a faint 40-star field for the hero sky (1400 x 180 tile, anchored right; kept off the text rows by the mask)
  const heroStars = doc(1400, 180, stars(53, 40, 1400, 180, { r: [0.4, 1.1], o: [0.2, 0.55], ok: (x, y) => {
    const fr = 1400 - x, hy = y - 29.5;   // px from the hero's right edge, px from its top
    if (fr > 760) return false;
    return hy < 15 || hy > 106 || (fr > 186 && fr < 204) || (fr > 430 && fr < 448);
  } }));
  // wide screens: a fainter scatter for the open sky between the verdict and CPI (the mask opens it only where it is empty)
  const midStars = doc(2400, 180, stars(61, 46, 2400, 180, { r: [0.4, 0.9], o: [0.18, 0.45], ok: (x, y) => y - 29.5 > 6 && y - 29.5 < 115 }));
  // the projects strip: graticule arcs and 20 stars, the right end only
  // (820 x 140, anchored right and centred on the ~70 px strip: stars stay clear of the Approved / Carry fwd figures,
  //  the 230 px at its right end, and of the figures' rows at its left)
  const stripArt = doc(820, 140, `${graticule(350, 270, 250, T(0.2), { meridians: [20, 40, 60, 80], parallels: [-75, -60, -45, -30] })}${stars(71, 20, 820, 140, { ok: (x, y) => x < 600 && x > 120 && (y < 50 || y > 90 || x < 520), r: [0.4, 1.3], o: [0.3, 0.8] })}`);
  // the project header: one constellation (6 stars joined by dashed hairlines), at the right
  // (low and wide, 380 x 54, it sits under the DF / Approved figures and the Discussion button, never on them)
  const cons = [[14, 40], [78, 22], [150, 34], [212, 10], [290, 26], [362, 44]];
  const consPath = "M" + [0, 1, 2, 3, 4, 5].map((i) => cons[i].join(" ")).join("L") + "M" + cons[2].join(" ") + "L" + cons[4].join(" ");
  const constellation = doc(380, 54, `<path d='${consPath}' fill='none' stroke='#A8D0D8' stroke-opacity='.25' stroke-dasharray='3 4' stroke-linecap='round'/>
${cons.map(([x, y], i) => i === 3 ? glint(x, y, 5.5, 0.85, "#F3F6F7") : `<circle cx='${x}' cy='${y}' r='${i % 2 ? 1.7 : 2.2}' fill='#E6EEF0' fill-opacity='${i % 2 ? 0.6 : 0.8}'/>`).join("")}
${stars(89, 10, 380, 54, { r: [0.4, 0.9], o: [0.2, 0.45] })}`);
  // featured cards: a three-star constellation fragment, top right
  const fragment = doc(40, 26, `<g opacity='.18'><path d='M5 20L19 9L35 14' fill='none' stroke='#A8D0D8' stroke-width='.8' stroke-dasharray='2 2.5'/><circle cx='5' cy='20' r='1.6' fill='#E6EEF0'/><circle cx='19' cy='9' r='2.1' fill='#E6EEF0'/><circle cx='35' cy='14' r='1.4' fill='#E6EEF0'/></g>`);
  // the page: 1 % star dust behind every card (on .pmo-grid, which keeps its compositor parallax)
  const dust = doc(320, 320, stars(97, 26, 320, 320, { r: [0.4, 0.9], o: [0.35, 0.9] }));
  // the phone tab bar: 14 still stars and a graticule arc
  const tabStars = doc(390, 58, stars(113, 14, 390, 58, { r: [0.4, 1], o: [0.3, 0.7], ok: (x) => [39, 117, 195, 273, 351].every((c) => Math.abs(x - c) > 28) }));   // only in the gaps between the five tabs
  const tabArc = doc(390, 58, `<g fill='none' stroke='#A8D0D8' stroke-opacity='.16'><ellipse cx='195' cy='170' rx='300' ry='150'/><ellipse cx='195' cy='190' rx='230' ry='150'/></g>`, "preserveAspectRatio='none'");
  const tabStar = doc(10, 10, glint(5, 5, 5, 1, TEAL));

  // ── shared selectors ──
  const BODIES = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"].map((k) => `${H} [data-kpi="${k}"] > div.pmo-near`).join(", ");   // .pmo-near: outranks the plain body rule
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const SCAN = `${H} [data-tour="hero"] > .pmo-scan`;
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;
  const MARTIAN = (w = 87) => `font-family: 'Martian Mono', ui-monospace, monospace !important; font-variation-settings: 'wdth' ${w};`;
  const CORMORANT = "font-family: 'Cormorant Garamond', Georgia, serif !important; font-style: italic !important; font-weight: 600 !important;";
  const CARD_BG = `linear-gradient(180deg, ${T(0.05)}, transparent 40%)`;
  const METRIC = { fontFamily: "'Inter Tight', 'Inter', sans-serif", fontWeight: 600, fontVariantNumeric: "tabular-nums lining-nums", fontFeatureSettings: "'zero' 1" };
  const shadow = `inset 0 1px 0 rgba(255,255,255,.05), 0 0 0 1px ${T(0.12)}, 0 20px 44px -26px rgba(0,0,0,.85)`;
  // the hero's figures sit at fixed distances from its right edge (Total 29-181 px, SPI 209-425, CPI 453-644 at every
  // desktop width), so the mask is measured from the right too: calm sky under the verdict and CPI, full strength over
  // the SPI column (hairlines only; the warm planet dims while it crosses the figures), 45 % behind the Total
  const HERO_MASK = "linear-gradient(90deg, transparent calc(100% - 680px), #000 calc(100% - 436px), #000 calc(100% - 200px), rgba(0,0,0,.45) calc(100% - 186px), rgba(0,0,0,.45) 100%)";

  // (a second window, only on screens 1600 px and wider, between the verdict block, 380 px from the left, and CPI)
  const MID_MASK = "linear-gradient(90deg, transparent 400px, rgba(0,0,0,.75) 480px, rgba(0,0,0,.75) calc(100% - 780px), transparent calc(100% - 700px))";

  cache = {
    key: K, name: "Observatory", mode: "dark", group: "2.0",
    blurb: "The portfolio as a clear night: a blue-green sky, a star-atlas sidebar and a top-down orrery whose planets turn slowly behind the hero.",
    swatch: { side: SIDE, page: PAGE, hero: SURF, accent: TEAL, line: WARM },
    fonts: [
      font("Inter Tight", "v2/inter-tight.woff2", "100 900"),
      font("Martian Mono", "v2/observatory-martian.woff2", "100 800"),
      font("Cormorant Garamond", "v2/observatory-cormorant-italic.woff2", "300 700", "italic"),
    ],
    font: { display: "'Inter Tight','Inter',sans-serif", mono: "'Martian Mono',ui-monospace,monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.02em", fontStyle: "normal" },
      h1: { fontWeight: 600, letterSpacing: "-0.02em", fontStyle: "normal" },
      h2: { fontWeight: 600, letterSpacing: "-0.02em", fontStyle: "normal" },
      metricXL: METRIC, metric: METRIC, metricSm: METRIC,
      label: { fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontVariationSettings: "'wdth' 87", letterSpacing: "-0.01em", fontWeight: 400 },
    },
    r: { sm: 6, md: 10, lg: 14, xl: 16 },
    brand: { blue: "#8EC3E8", blueBright: "#A8D3EE", gold: WARM, goldDeep: WARM_D, blueText: "#205A8F", goldText: "#7E5716" },
    data: { positive: "#7BE0B5", info: "#8EC3E8", warning: "#F4D58A", danger: "#FF8593", violet: "#C3A6F0", cyan: "#7FD8E6", neutral: "#98AAB2" },
    tokens: {
      page: PAGE, pageAlt: PAGE2, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: `linear-gradient(180deg, ${SIDE_TOP}, ${SIDE})`, sidebarFg: "#C7D6DB", sidebarFgSoft: MUTED, sidebarFgOn: "#FFFFFF", sidebarName: TEXT,
      sidebarBorder: S(0.08), sidebarHover: T(0.06), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#06121AF5",
      border: S(0.08), borderStrong: S(0.16), borderAccent: T(0.40),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: PAGE,
      inputBg: INPUT, inputBorder: S(0.14), inputFocus: TEAL,
      rowAlt: "transparent", rowHover: T(0.05), rowActive: T(0.10),
      shadowSm: "inset 0 1px 0 rgba(255,255,255,.04)",
      shadow,
      shadowLg: `${shadow}, 0 2px 6px rgba(0,0,0,.4)`,
      glowSoft: (c) => `0 0 0 1px ${c}80, inset 0 1px 0 rgba(255,255,255,.05)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 0 4px ${c}1A, inset 0 1px 0 rgba(255,255,255,.06)`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "3A",
      goldText: WARM, cursorLight: T(0.05), cursorLightHero: T(0.06), ambient: "none",
      hero: "radial-gradient(70% 140% at 85% 0%, #0F2A36, transparent 60%), linear-gradient(180deg, #081822, #0B1B25)",
      heroBorder: T(0.12), heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: "#A3B8C0", heroFgDim: DIM, heroDivider: T(0.12), heroAccent: STAR,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: TEAL, blueBright: TEAL2, gold: WARM,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: HI, navShadow: `inset 0 1px 0 rgba(255,255,255,.05), inset 0 0 0 1px ${T(0.12)}`, navOn: "#FFFFFF",
      rail: `radial-gradient(circle at 50% 3px, #FFFFFF 0 2px, transparent 3px), ${TEAL}`, railGlow: "none",
      tile: "transparent", icon: TEAL, hoverIcon: TEXT, hoverTile: "transparent", tabOn: TEAL,
      tabArt: `background: ${tabStars} center / 390px 58px no-repeat, ${tabArc} center / cover no-repeat, #081822;`,
    }) + `
${H} body { background: ${PAGE} !important; }
/* silver-teal buttons carry night-sky text (the primary button and a few links paint white on T.blue inline) */
${H} [style*="background: rgb(168, 208, 216)"][style*="color: rgb(255, 255, 255)"], ${H} [style*="background: rgb(194, 224, 230)"][style*="color: rgb(255, 255, 255)"] { color: ${PAGE} !important; box-shadow: none !important; }
${H} ::selection { background: ${T(0.35)}; color: #FFFFFF; }
/* the page: 1 % star dust behind the cards (keeps .pmo-grid's compositor parallax and its own mask) */
${H} .pmo-grid { background-image: ${dust} !important; background-size: 320px 320px !important; opacity: .16; }

/* ── sidebar: a star atlas. Graticule, a still star field in the outer margins and a faint Milky Way; a drifting layer
   of brighter stars, also only in the margins ── */
${H} [data-sidebar]::before { background: ${sideSky} left bottom / ${SW}px ${SH}px no-repeat;
  -webkit-mask: linear-gradient(90deg, #000 0 24px, rgba(0,0,0,.2) 50px, rgba(0,0,0,.2) 196px, #000 224px); mask: linear-gradient(90deg, #000 0 24px, rgba(0,0,0,.2) 50px, rgba(0,0,0,.2) 196px, #000 224px); }
${H} [data-sidebar]::after { inset: -240px 0 0 0; background: ${driftTile} left top / ${SW}px 240px repeat-y;
  opacity: .7; animation: obsDrift 180s linear infinite, obsTwinkle 13s ease-in-out infinite alternate; }
@keyframes obsDrift { from { translate: 0 0 } to { translate: 0 240px } }
@keyframes obsTwinkle { from { opacity: .55 } to { opacity: .85 } }
${H}[data-arrive] [data-sidebar]::before { animation: obsDomeSide .9s cubic-bezier(.2,.7,.1,1) both; }
@keyframes obsDomeSide { from { opacity: 0; translate: 0 -16px } to { opacity: 1; translate: 0 0 } }
/* the brand glint: a small four-point star that follows the hand down the right margin */
${H} [data-sidebar] > [data-tour="brand"]::before { content: ""; position: absolute; right: 7px; top: 0; width: 18px; height: 18px; z-index: 1; pointer-events: none;
  background: ${brandGlint} center / 18px 18px no-repeat; translate: 0 calc(var(--sy, 100px) - 9px); opacity: 0; transition: opacity .5s ease, translate .2s ease-out; }
${H} [data-sidebar][data-near] > [data-tour="brand"]::before { opacity: .9; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; border-radius: 1px !important; }
${H} [data-sidebar] .pmo-ico-glow, ${H} #pmo-bottom-tabs .pmo-ico-glow { filter: none !important; animation: none !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${T(0.25)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px ${PAGE} !important; }
/* avatar, role, badges and dashes (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${TEAL}, ${WARM}) !important; color: ${PAGE} !important;
  box-shadow: 0 0 0 2px ${SIDE}, 0 0 0 3px ${T(0.25)} !important; font-family: 'Inter Tight', sans-serif !important; font-weight: 700 !important; }
${H} [data-role-label] { background: ${T(0.12)} !important; color: ${TEAL2} !important; border-color: ${T(0.3)} !important; box-shadow: none !important; }
${BADGES} { background: ${TEAL} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${TEAL} !important; color: ${PAGE} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${WARM} !important; opacity: .9 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${T(0.05)} !important; color: ${SOFT} !important; }

/* ── top bar and titles ── */
${H} [data-topbar] { border-bottom: 1px solid ${T(0.10)} !important; box-shadow: none !important; }
@media (min-width: 720px) { ${H} [data-tour="page-title"] { ${CORMORANT} font-size: 28px !important; line-height: 1 !important; letter-spacing: 0 !important; } }
${H} [data-tour="page-title"] { font-weight: 600; letter-spacing: -0.02em; }
${H} .pmo-verdict { ${CORMORANT} font-size: 34px !important; line-height: 1 !important; letter-spacing: 0 !important; --vg: ${T(0.30)}; }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: a top-down orrery. Still rings, a sun, one parked planet; two planets turn ── */
${SCAN} { background: ${heroOrrery} right -120px center / ${O}px ${O}px no-repeat, ${heroStars} right center / 1400px 180px no-repeat;
  -webkit-mask: ${HERO_MASK}; mask: ${HERO_MASK}; }
@media (min-width: 1600px) {
  ${SCAN} { background: ${heroOrrery} right -120px center / ${O}px ${O}px no-repeat, ${heroStars} right center / 1400px 180px no-repeat, ${midStars} left center / 2400px 180px no-repeat;
    -webkit-mask: ${HERO_MASK}, ${MID_MASK}; mask: ${HERO_MASK}, ${MID_MASK}; }
}
/* the inner planet on ring 1 (r 90) and the warm outer planet on ring 3 (r 230): circles turning about the sun */
/* (each box is the orbit's diameter plus 8 px, with the planet drawn 4 px inside its top edge, so it is never cut in half) */
${SCAN}::before { inset: auto; top: 50%; right: 26px; width: 188px; height: 188px; margin-top: -94px; border-radius: 50%;
  background: radial-gradient(circle at 50% 4px, #E6EEF0 0 2.5px, transparent 3.5px); opacity: .8;
  animation: obsOrbitA 160s linear -121s infinite; will-change: transform, opacity; }
${SCAN}::after { inset: auto; top: 50%; right: -114px; width: 468px; height: 468px; margin-top: -234px; border-radius: 50%;
  background: radial-gradient(circle at 50% 4px, ${WARM} 0 3px, transparent 4px); opacity: .8;
  rotate: 200deg; animation: obsOrbitB 420s linear infinite; will-change: transform, opacity; }
/* the inner planet shows on two short arcs: on the right it would cross the Total, so it stays faint there (.25 before
   the 45 % mask); on the left it runs past the end of the SPI caption, so it dims while it passes that row (237-262 deg) */
@keyframes obsOrbitA { from { rotate: 0deg; opacity: .25 } 38.9% { opacity: .25 } 40.3% { opacity: .8 } 65.3% { opacity: .8 } 66.4% { opacity: .14 } 72.8% { opacity: .14 } 74.2% { opacity: .8 } 87.5% { opacity: .8 } 88.9% { opacity: .25 } to { rotate: 360deg; opacity: .25 } }
/* the warm planet is only in view while it crosses the SPI column (256-284 deg); within 10 deg of 270 it is behind the
   figures, so it dims there, like a planet passing behind the glass */
@keyframes obsOrbitB { from { rotate: 200deg } 15.5% { opacity: .8 } 16.7% { opacity: .22 } 22.2% { opacity: .22 } 23.4% { opacity: .8 } to { rotate: 560deg } }
/* a night-sky halo round every figure and caption in the header: a ring or a planet never touches a glyph */
${H} [data-tour="hero"] *:not(.pmo-scan) { text-shadow: 0 0 1px #0A1C27, 0 0 3px rgba(10,28,39,.92), 0 0 8px rgba(10,28,39,.65); }
${H} [data-tour="hero-total"] > div:nth-child(2) { ${MARTIAN(87)} font-weight: 500 !important; letter-spacing: -0.02em !important; }

/* ── projects strip and project header (R6) ── */
${H} [data-tour="projects-hero"]::before { background: ${stripArt} right center / 820px 140px no-repeat; opacity: .6; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR}::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${constellation} right 26px bottom 4px / 380px 54px no-repeat; opacity: 1; }
${PHDR} > *:not(.pmo-drift) { position: relative; }

/* ── surfaces: solid night cards with a hairline rim; featured cards carry a constellation fragment ── */
${BODIES} { background-image: ${CARD_BG} !important; background-color: ${SURF} !important; }
${FEAT} { background-image: ${fragment}, ${CARD_BG} !important; background-position: right 12px bottom 12px, 0 0 !important; background-size: 40px 26px, auto !important; background-repeat: no-repeat !important; }
${H} [data-tour="tab-strip"] > div:last-child { background: radial-gradient(circle at 100% 50%, #FFFFFF 0 2px, transparent 4px), linear-gradient(90deg, transparent, ${TEAL}) !important; box-shadow: none !important; }
${H} .raci-card { background: ${CARD_BG}, ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${T(0.07)}, transparent 70%) !important; }
${H} [role="tooltip"] { border: 1px solid ${T(0.25)} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${T(0.25)} !important; box-shadow: 0 18px 40px -18px rgba(0,0,0,.85) !important; }

/* ── tables: a star catalogue ── */
${H} table thead th { background: ${FLOAT} !important; color: ${MUTED} !important; ${MARTIAN(80)} font-size: 10px !important; font-weight: 500 !important;
  text-transform: uppercase; letter-spacing: .06em !important; box-shadow: inset 0 -1px 0 ${T(0.28)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${S(0.06)} !important; font-variant-numeric: tabular-nums lining-nums; }
${H} table tbody tr:hover > td { background-color: ${T(0.05)} !important; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${TEAL} !important; }

/* ── charts: dotted horizon lines, silver ticks, a lit release curve ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${T(0.12)} !important; stroke-dasharray: 1 6 !important; stroke-linecap: round; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-family: 'Inter', sans-serif; font-size: 10.5px; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 1.5px; stroke-linecap: round; stroke-linejoin: round; }
${H} #pmoActualFill stop:first-child { stop-opacity: .28; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} .recharts-active-dot circle { stroke: ${PAGE} !important; stroke-width: 3px !important; }
${H} .recharts-sector { stroke: ${PAGE} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${T(0.06)} !important; stroke: ${T(0.2)}; }
${H} .recharts-reference-line line { stroke: ${WARM} !important; stroke-dasharray: 3 5; stroke-opacity: .7; }

/* ── the signature moment, 'dome opening': the sky fades up, the planets rise after it, a star appears on each card ── */
${H}[data-moment] [data-tour="hero"] > .pmo-scan { animation: obsDome 1.4s cubic-bezier(.2,.7,.1,1) both; }
@keyframes obsDome { from { opacity: 0 } to { opacity: 1 } }
/* (the orbit stays first in the list with the same timing, so it keeps turning when the moment ends) */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: obsOrbitA 160s linear -121s infinite, obsRise 1.2s cubic-bezier(.2,.7,.1,1) .6s backwards; }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { animation: obsOrbitB 420s linear infinite, obsRise 1.2s cubic-bezier(.2,.7,.1,1) .6s backwards; }
@keyframes obsRise { from { opacity: 0; scale: .94 } to { opacity: .8; scale: 1 } }
${H} [data-tour="kpi-strip"] > div > div::after, ${H} [data-tour="health-cards"] > div > div::after { content: ""; position: absolute; top: 10px; right: 12px; width: 4px; height: 4px;
  border-radius: 50%; background: ${STAR}; box-shadow: 0 0 6px 1px ${S(0.6)}; opacity: 0; pointer-events: none; z-index: 2; }
${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${i}) > div::after, ${H}[data-moment] [data-tour="health-cards"] > div:nth-child(${i}) > div::after { animation: obsStar .6s ease-in-out ${1200 + (i - 1) * 60}ms both; }`).join("\n")}
@keyframes obsStar { 0%, 100% { opacity: 0; scale: .4 } 50% { opacity: 1; scale: 1 } }

/* ── reduced motion: the still frame (R8): planets parked right of the figures ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan { animation: none; opacity: 1; }
/* (the spec's 40 / 300 deg fall outside the 121 px header; these are the nearest text-free parking places: the inner
   planet in the gap between SPI and the Total, the warm planet in the bottom margin under the SPI caption) */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; rotate: 270deg; opacity: .8; scale: 1; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after { animation: none; rotate: 258deg; opacity: .8; scale: 1; }
${H}[data-calm] [data-sidebar]::after { animation: none; opacity: .7; translate: 0 0; }
${H}[data-calm] [data-sidebar]::before { animation: none; opacity: 1; translate: 0 0; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { animation: none; opacity: 0; }

/* ── phones: the orrery rings in the top-right corner, still; no animated layers ── */
@media (max-width: 719px) {
  ${SCAN} { background: ${phoneOrrery} right -140px top -140px / 240px 240px no-repeat; opacity: .35;
    -webkit-mask: linear-gradient(210deg, #000, transparent 50%); mask: linear-gradient(210deg, #000, transparent 50%); }
  ${SCAN}::before, ${SCAN}::after, ${H} [data-sidebar]::after { display: none; }
  ${H} .pmo-grid { opacity: 0; }   /* no dust over the content on a phone: the tab bar carries the stars */
  ${H} .pmo-verdict { font-size: 28px !important; }
  /* the project header stacks on phones: the constellation moves to the empty corner beside "Back to Projects" */
  ${PHDR}::before { background-position: right 10px top 12px; background-size: 228px 32px; opacity: .85; }
  ${H}[data-moment] [data-tour="hero"] > .pmo-scan { animation: none; }
  ${H} [data-tour="projects-hero"]::before { background-position: left 40px top; opacity: .35;
    -webkit-mask: linear-gradient(200deg, #000, transparent 60%); mask: linear-gradient(200deg, #000, transparent 60%); }
  ${H} #pmo-bottom-tabs .pmo-live-dot { width: 10px !important; height: 10px !important; top: 2px !important; border-radius: 0 !important; box-shadow: none !important;
    background: ${tabStar} center / 10px 10px no-repeat !important; }
}
`,
    live(o) { live(o, 2200, 900); },
  };
  return cache;
}
