// Kashi Glaze (Version 2.0, preview only). Lahore kashi tilework as the material: turquoise (firozi) glaze on a
// green-cast cobalt-black, cream grout, and one glint that crosses the tiles now and then. The tile is the khatam
// star-and-cross, drawn first as compass-and-ruler construction lines and then laid with glazed pieces. Ornament lives
// in three places only: the sidebar crown, the hero's right third, and the phone tab bar's band. Ochre is kept for the
// Total CAPEX figure. Every SVG is built inside the builder and memoised (R1).
import { chrome2, font, live } from "./kit2.js";

let cache = null;

export default function kashi() {
  if (cache) return cache;
  const K = "kashi", H = `html[data-theme="${K}"]`;
  // ── palette ──
  const PAGE = "#071A2A", SURF = "#0C2438", RAISED = "#11304A", HI = "#163856", SIDE = "#0A2A40", SIDE2 = "#061522";
  const FIROZI = "#3FB6B2", FIROZI2 = "#5CC6C2", FIROZI_D = "#2A8F8B", COBALT = "#123A80", CREAM = "#E8D9B0";
  const GLAZE = "#F4EFE4", OCHRE = "#E3B341", TEXT = "#F4EFE4", SOFT = "#E8DFC6", MUTED = "#A9C0CC", DIM = "#93ABB8";
  const ON = "#071A2A";
  const G = (a) => `rgba(232,217,176,${a})`; // cream grout
  const F = (a) => `rgba(63,182,178,${a})`;  // firozi

  // ── the khatam star-and-cross, as geometry ──
  // Stars sit on a checkerboard of spacing s (corners and centre of a 2s tile), their tips touching diagonally; the
  // crosses between them are squares of side s with a notch on each edge where a star point enters.
  const RT = Math.SQRT2, PI = Math.PI;
  const starPts = (cx, cy, s, k = 1) => { const R = s / RT * k, r = s * Math.hypot(0.5, (RT - 1) / 2) * k, p = [];
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 8; p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)], [cx + r * Math.cos(b), cy + r * Math.sin(b)]); }
    return p; };
  const crossPts = (cx, cy, s, k = 1) => { const h = 0.5 * s * k, n = (RT - 1) / 2 * s * k, d = (1 - 1 / RT) * s * k;
    return [[h, h], [n, h], [0, d], [-n, h], [-h, h], [-h, n], [-d, 0], [-h, -n], [-h, -h], [-n, -h], [0, -d], [n, -h], [h, -h], [h, -n], [d, 0], [h, n]].map(([x, y]) => [cx + x, cy + y]); };
  // the inner square of a cross (a lozenge turned 45 degrees)
  const lozPts = (cx, cy, e) => [[cx, cy - e], [cx + e, cy], [cx, cy + e], [cx - e, cy]];
  // inset a polygon by d (the grout): each edge moves inward, neighbouring edges meet in a mitre
  const inset = (p, d) => {
    let A = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; A += x1 * y2 - x2 * y1; }
    const sg = A > 0 ? 1 : -1, L = p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy), ux = dx / m, uy = dy / m;
      return [a[0] - sg * uy * d, a[1] + sg * ux * d, ux, uy]; });
    return L.map((l, i) => { const q = L[(i - 1 + L.length) % L.length], det = q[2] * l[3] - q[3] * l[2];
      const t = ((l[0] - q[0]) * l[3] - (l[1] - q[1]) * l[2]) / det; return [q[0] + q[2] * t, q[1] + q[3] * t]; });
  };
  // Coordinates are written in half pixels (viewBox twice the tile size) and rounded to whole units: crisp at 3x, short.
  const fx = (v) => Math.round(v * 2).toString();
  const P = (p) => "M" + p.map(([x, y]) => fx(x) + " " + fx(y)).join("L") + "Z";
  // A lean data URI (only the characters a data URI must escape), so every tile stays under 2 KB.
  const uri = (x) => `url("data:image/svg+xml,${x.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "%22")}")`;
  const doc = (w, h, body) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w * 2} ${h * 2}'>${body}</svg>`;

  // A tile of side 2s: stars at the four corners and the centre, crosses at the edge midpoints. Each piece is drawn
  // once at the origin and placed with <use>. look = { star, starIn, star2, star2In, cross, crossIn } (fill attributes);
  // gap = grout width; bed = optional grout colour behind the pieces.
  const mosaic = (s, gap, look, bed, defs = "") => {
    const L = 2 * s, g = gap / 2, e = s * 0.13;
    const shapes = `<path id='S' fill-rule='evenodd' d='${P(inset(starPts(0, 0, s), g))}${P(inset(starPts(0, 0, s, 0.46), -g))}'/>` +
      `<path id='I' d='${P(inset(starPts(0, 0, s, 0.46), g))}'/>` +
      `<path id='X' fill-rule='evenodd' d='${P(inset(crossPts(0, 0, s), g))}${P(lozPts(0, 0, e + gap * 0.71))}'/>` +
      `<path id='D' d='${P(lozPts(0, 0, e))}'/>`;
    const at = (id, [x, y]) => `<use href='#${id}'${x ? ` x='${fx(x)}'` : ""}${y ? ` y='${fx(y)}'` : ""}/>`;
    const grp = (f, id, pts) => `<g ${f}>${pts.map((c) => at(id, c)).join("")}</g>`;
    const corners = [[0, 0], [L, 0], [0, L], [L, L]], mids = [[s, 0], [0, s], [L, s], [s, L]];
    const body = grp(look.star, "S", corners) + grp(look.starIn, "I", corners) + grp(look.star2, "S", [[s, s]]) + grp(look.star2In, "I", [[s, s]]) +
      grp(look.cross, "X", mids) + grp(look.crossIn, "D", mids);
    return uri(doc(L, L, `<defs>${shapes}${defs}</defs>${bed ? `<rect width='${L * 2}' height='${L * 2}' fill='${bed}'/>` : ""}${body}`));
  };
  // The construction drawing of the same tile: the lattice, each star's circle, its two squares and its eight radii.
  // (stroked solid inside a group that carries the opacity, so where lines meet they never add up to a bright knot)
  const net = (s, col, op) => {
    const L = 2 * s, R = s / RT, ri = s * 0.23, c = [[0, 0], [L, 0], [0, L], [L, L], [s, s]], u = fx;
    let d = "";
    c.forEach(([x, y]) => {
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, cs = Math.cos(a), sn = Math.sin(a); // the eight radii, from the inner circle to the tips
        d += `M${u(x + ri * cs)} ${u(y + ri * sn)}L${u(x + R * cs)} ${u(y + R * sn)}`; }
      d += `M${u(x - R)} ${u(y)}L${u(x)} ${u(y - R)}L${u(x + R)} ${u(y)}L${u(x)} ${u(y + R)}Z`;               // the turned square
      d += `M${u(x - s / 2)} ${u(y - s / 2)}h${u(s)}v${u(s)}h-${u(s)}Z`; });                                  // the upright square
    const circ = c.map(([x, y]) => `<circle cx='${u(x)}' cy='${u(y)}' r='${u(R)}'/><circle cx='${u(x)}' cy='${u(y)}' r='${u(ri)}'/>`).join("");
    return uri(doc(L, L, `<g fill='none' stroke='${col}' stroke-width='2' opacity='${op}'><path d='${d}'/>${circ}</g>`));
  };

  // hero: 96 px tile (s = 48)
  const heroNet = net(48, CREAM, 0.18);
  const heroNetFaint = net(48, CREAM, 0.1); // the drawing alone, where figures stand on it
  // each piece is glazed: lighter where the light falls (top left), deeper at the foot
  const gl = (id, a, b) => `<linearGradient id='${id}' x2='.8' y2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient>`;
  // (full colours: the pieces now lie only in the hero's free ground at strength, and at a third of it under figures)
  const glazeDefs = gl("t", "#6AD6D1", "#1D7F7B") + gl("c", "#3D7BDD", "#123A80") + gl("k", "#1C4B9C", "#0B275C");
  const heroGlaze = mosaic(48, 1.4, {
    star: "fill='url(#t)' fill-opacity='.92'", starIn: "fill='#0F3478'",
    star2: "fill='url(#c)'", star2In: "fill='url(#t)'",
    cross: "fill='url(#k)' fill-opacity='.92'", crossIn: `fill='${OCHRE}' fill-opacity='.9'`,
  }, null, glazeDefs);
  // sidebar crown: 56 px tile (s = 28), solid pieces on a cream grout bed (the layer itself is at .22)
  const crown = mosaic(28, 1, {
    star: `fill='${FIROZI}'`, starIn: `fill='${GLAZE}'`, star2: "fill='#1F56A6'", star2In: `fill='${FIROZI}'`, cross: `fill='${COBALT}'`, crossIn: `fill='${OCHRE}'`,
  }, G(0.3));
  // the page wall: the construction tile, very faint (.pmo-grid keeps its parallax)
  const wallNet = net(48, CREAM, 0.025);
  // the tab bar band: 4 px of firozi / cobalt / cream pieces with cream grout
  // (a Lahore border course: long pointed glazed bricks, firozi and cobalt in turn, set in a cream joint, with a small
  //  ochre key where the points meet; half-pixel units so the joints stay crisp at 3x)
  const band = uri(`<svg xmlns='http://www.w3.org/2000/svg' width='16' height='4' viewBox='0 0 32 8'><rect width='32' height='8' fill='${CREAM}' fill-opacity='.42'/><path d='M1.5 4L4 1H12L14.5 4L12 7H4Z' fill='${FIROZI}'/><path d='M17.5 4L20 1H28L30.5 4L28 7H20Z' fill='#2F66BE'/><path d='M16 2.2L17.2 4L16 5.8L14.8 4Z M0 2.2L1.2 4L0 5.8Z M32 2.2V5.8L30.8 4Z' fill='${OCHRE}'/></svg>`);
  // the featured cards' 10 px star
  const tinyStar = uri(doc(10, 10, `<path fill='${FIROZI}' fill-opacity='.5' d='${P(starPts(5, 5, 7.07))}'/>`));

  const FEAT = ["total_capex", "su_requested", "carry_forward", "pcds_received", "active_projects", "approved"].map((k) => `${H} [data-kpi="${k}"][data-kpi] > div`); // (one more attribute than BODIES, so the star layer wins)
  const BODIES = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const GLAZE_BG = "radial-gradient(120% 60% at 30% 0%, rgba(255,255,255,.07), transparent 45%), linear-gradient(0deg, rgba(255,255,255,.03), transparent 8px)";
  const METRIC = { fontFamily: "'Inter Tight', 'Inter', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" };
  const KUFI = "font-family: 'Reem Kufi', 'Readex Pro', sans-serif !important; font-weight: 600 !important; letter-spacing: .01em; word-spacing: .14em;";
  const shadow = "inset 0 1px 0 rgba(255,255,255,.08), 0 0 0 1px rgba(232,217,176,.14), 0 18px 36px -22px rgba(0,0,0,.8)";

  cache = {
    key: K, name: "Kashi Glaze", mode: "dark", group: "2.0",
    blurb: "Lahore kashi tilework as the material: turquoise glaze on cobalt-black, cream grout and one glint crossing the tiles.",
    swatch: { side: SIDE2, page: PAGE, hero: "#0A2236", accent: FIROZI, line: OCHRE },
    fonts: [
      font("Reem Kufi", "v2/kashi-reemkufi.woff2", "400 700"),
      font("Readex Pro", "v2/kashi-readex.woff2", "160 700"),
      font("Inter Tight", "v2/inter-tight.woff2", "100 900"),
    ],
    font: { display: "'Readex Pro', 'Inter', sans-serif" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.01em" },
      h1: { fontWeight: 600, letterSpacing: "-0.01em" },
      h2: { fontWeight: 600, letterSpacing: "-0.01em" },
      // Readex Pro's figures are proportional (no tnum in the latin file), so figures use Inter Tight (spec fallback)
      metricXL: METRIC, metric: METRIC, metricSm: METRIC,
      label: { fontSize: 10.5, letterSpacing: "0.08em" },
    },
    r: { sm: 2, md: 4, lg: 6, xl: 8 },
    brand: { blue: "#6FB3E0", blueBright: "#8CC4EA", gold: FIROZI, goldDeep: FIROZI_D, blueText: "#205A8F", goldText: "#1E6E6B" },
    data: { positive: "#5CC6A6", info: "#7FB2F0", warning: OCHRE, danger: "#F07A7A", violet: "#B59AE0", cyan: "#4FC9D4", neutral: "#9AA8C2" },
    tokens: {
      page: PAGE, pageAlt: "#061624", surface: SURF, surfaceRaised: RAISED, surfaceHi: HI,
      surfaceFloat: SURF, surfaceOver: SURF, glass: SURF,
      sidebar: `linear-gradient(180deg, ${SIDE}, ${SIDE2})`, sidebarFg: SOFT, sidebarFgSoft: "#B9C9D2",
      sidebarFgOn: ON, sidebarName: TEXT,
      sidebarBorder: G(0.14), sidebarHover: F(0.10), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "#071A2AF5",
      border: G(0.12), borderStrong: G(0.22), borderAccent: "#3FB6B266",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: ON,
      inputBg: "#0A1F31", inputBorder: G(0.18), inputFocus: FIROZI,
      rowAlt: "transparent", rowHover: F(0.08), rowActive: F(0.14),
      shadowSm: "inset 0 1px 0 rgba(255,255,255,.08)",
      shadow,
      shadowLg: `${shadow}, 0 2px 6px rgba(0,0,0,.4)`,
      glowSoft: (c) => `0 0 0 1px ${c}99, inset 0 1px 0 rgba(255,255,255,.08)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 0 4px ${c}22, inset 0 1px 0 rgba(255,255,255,.10)`,
      wash: "18", washStrong: "2A", badge: "24", ring: "55", glow: "40",
      goldText: "#6FD0CC", cursorLight: F(0.05), cursorLightHero: F(0.06),
      ambient: "none",
      hero: "radial-gradient(90% 140% at 22% 100%, #0D2E47, transparent 60%), linear-gradient(180deg, #0A2236, #071A2A)",
      heroBorder: G(0.14), heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM,
      heroDivider: G(0.14), heroAccent: OCHRE,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: FIROZI, blueBright: FIROZI2, gold: FIROZI,
    },
    css: chrome2(K, {
      tip: SURF,
      navActive: "linear-gradient(180deg, #4BC2BE, #3FB6B2)",
      navShadow: "inset 0 0 0 1px rgba(232,217,176,.45), inset 0 1px 0 rgba(255,255,255,.25)",
      navOn: ON, rail: TEXT, railGlow: "none", tile: "transparent", icon: ON,
      hoverIcon: FIROZI, hoverTile: "transparent", tabOn: FIROZI,
      tabArt: `background: ${band} top / 18px 4px repeat-x, ${SIDE};`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} ::selection { background: ${F(0.4)}; color: #FFFFFF; }
/* the wall behind the tiles: the construction drawing at a whisper (keeps its parallax) */
${H} .pmo-grid { background-image: ${wallNet} !important; background-size: 96px 96px !important; }

/* ── sidebar: the mosaic crown over the brand block, flat ground under the navigation, one glint now and then ── */
${H} [data-sidebar]::before { background: ${crown} left top / 56px 56px repeat; opacity: .22;
  -webkit-mask: linear-gradient(#000 0 104px, rgba(0,0,0,.45) 170px, transparent 330px); mask: linear-gradient(#000 0 104px, rgba(0,0,0,.45) 170px, transparent 330px); }
${H} [data-sidebar]::after { inset: -20%; background: linear-gradient(115deg, transparent 40%, rgba(255,255,255,.10) 50%, transparent 60%);
  translate: -120% 0; animation: kashiGlint 16s linear infinite; }
@keyframes kashiGlint { 0%, 81% { translate: -120% 0 } 100% { translate: 220% 0 } }
/* a soft glazed highlight follows the hand down the sidebar */
${H} [data-sidebar] > [data-tour="brand"]::before { content: ""; position: absolute; left: -40px; right: -40px; top: 0; height: 180px; z-index: -1; pointer-events: none;
  background: radial-gradient(closest-side, rgba(255,255,255,.07), transparent); opacity: 0;
  translate: 0 calc(var(--sy, 90px) - 90px); transition: opacity .5s ease, translate .15s linear; }
${H} [data-sidebar][data-near] > [data-tour="brand"]::before { opacity: 1; }
/* arriving: the crown settles down from the top while the firozi plate is set in */
${H}[data-arrive] [data-sidebar]::before { animation: kashiCrown .9s cubic-bezier(.2,.7,.1,1) both; }
@keyframes kashiCrown { from { opacity: 0; translate: 0 -12px } to { opacity: .22; translate: 0 0 } }
${H}[data-arrive] [data-sidebar] [data-nav][aria-current="page"] { transform-origin: 50% 0; animation: kashiPlate .9s cubic-bezier(.2,.7,.1,1) both; }
@keyframes kashiPlate { from { opacity: 0; transform: scaleY(.6) } to { opacity: 1; transform: none } }
${H} [data-sidebar] [data-nav] { border-radius: 4px !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { border-radius: 1px !important; }
${H} [data-sidebar] .pmo-ico-glow, ${H} #pmo-bottom-tabs .pmo-ico-glow { filter: none !important; animation: none !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${SIDE} !important; border-color: ${G(0.3)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px ${PAGE} !important; }
/* avatar, role, badges and dashes in firozi (R10) */
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${FIROZI}, ${FIROZI_D}) !important; color: ${ON} !important;
  box-shadow: 0 0 0 2px ${SIDE2}, 0 0 0 3px ${G(0.35)} !important; font-weight: 700 !important; }
${H} [data-role-label] { background: ${F(0.16)} !important; color: #7FD6D2 !important; border-color: ${F(0.4)} !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${FIROZI} !important; color: ${ON} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${FIROZI} !important; color: ${ON} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${FIROZI} !important; opacity: 1 !important; }
/* the role line sits on the crown: it takes the brighter sidebar ink so it reads at 7:1 over the glaze */
${H} [data-tour="brand"] div[style*="width: 13px"] + div { color: ${SOFT} !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${F(0.06)} !important; color: ${SOFT} !important; }

/* ── top bar and titles ── */
${H} [data-topbar] { border-bottom: 1px solid ${G(0.12)} !important; box-shadow: none !important; }
${H} [data-tour="page-title"], ${H} .pmo-verdict, ${H} [data-tour="detail-hero"] h2 { ${KUFI} }

/* ── the dashboard hero: the construction drawing, and the glaze laid into it at full strength only where the ground is
   free. The free ground is measured, not guessed: the verdict's text never runs past 330 px (its note has max-width
   330), and the CPI / SPI / Total group sits a near-constant ~670 px in from the right. So the pieces glaze up fully
   between the two (from 1440 px up; at 1920 a wide panel), lie at a third of that under the CPI and SPI figures, and
   leave the Total's zone altogether. Net and pieces share one box and one phase, so the pieces always sit in the net. ── */
${H} [data-tour="hero"] > .pmo-scan { background: ${heroNetFaint} 0 center / 96px 96px repeat;
  -webkit-mask: linear-gradient(90deg, transparent max(350px, calc(100% - 1200px)), #000 max(440px, calc(100% - 1110px)), #000 calc(100% - 300px), transparent calc(100% - 205px));
          mask: linear-gradient(90deg, transparent max(350px, calc(100% - 1200px)), #000 max(440px, calc(100% - 1110px)), #000 calc(100% - 300px), transparent calc(100% - 205px)); }
/* glazed pieces, inked net with them: full in the free ground (first layer), and elsewhere only along the top and bottom
   edges, where no text stands, thinning to a whisper across the band of the figures (second layer; the two add) */
${H} [data-tour="hero"] > .pmo-scan::before { background: ${heroGlaze} 0 center / 96px 96px repeat, ${heroNet} 0 center / 96px 96px repeat; opacity: .5;
  -webkit-mask: linear-gradient(90deg, #000 calc(100% - 712px), transparent calc(100% - 676px)), linear-gradient(180deg, rgba(0,0,0,.62), rgba(0,0,0,.16) 30px, rgba(0,0,0,.16) calc(100% - 30px), rgba(0,0,0,.62));
  -webkit-mask-composite: source-over;
  mask: linear-gradient(90deg, #000 calc(100% - 712px), transparent calc(100% - 676px)) add, linear-gradient(180deg, rgba(0,0,0,.62), rgba(0,0,0,.16) 30px, rgba(0,0,0,.16) calc(100% - 30px), rgba(0,0,0,.62)); }
${H} [data-tour="hero"] > .pmo-scan::after { background: linear-gradient(115deg, transparent 45%, rgba(255,255,255,.09) 50%, transparent 55%);
  translate: -40% 0; opacity: 0; animation: kashiHeroGlint 22s linear infinite; will-change: transform, opacity; }
/* the band crosses the glazed ground and the figures' zone; the scan's own mask keeps it out of the Total */
@keyframes kashiHeroGlint { 0%, 86% { translate: -40% 0; opacity: 0 } 88% { opacity: 1 } 97% { opacity: 1 } 100% { translate: 25% 0; opacity: 0 } }
/* the signature moment, kiln firing: the drawn net first, then the pieces glaze into it, one glint, the cards catch it */
${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: kashiFire 1.4s cubic-bezier(.2,.7,.1,1) .5s both; }
@keyframes kashiFire { from { opacity: 0; scale: 1.03 } to { opacity: .5; scale: 1 } }
${H}[data-moment] [data-tour="hero"] > .pmo-scan::after { animation: kashiHeroGlintOnce 1.1s cubic-bezier(.4,0,.3,1) 1.7s both; }
@keyframes kashiHeroGlintOnce { 0% { translate: -40% 0; opacity: 0 } 15% { opacity: 1 } 75% { opacity: 1 } 100% { translate: 25% 0; opacity: 0 } }
${H} [data-tour="kpi-strip"] > div > div::after, ${H} [data-tour="health-cards"] > div > div::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: radial-gradient(120% 60% at 30% 0%, rgba(255,255,255,.14), transparent 50%); opacity: 0; }
${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${H}[data-moment] [data-tour="kpi-strip"] > div:nth-child(${i}) > div::after, ${H}[data-moment] [data-tour="health-cards"] > div:nth-child(${i}) > div::after { animation: kashiCatch .7s ease-in-out ${1800 + (i - 1) * 60}ms both; }`).join("\n")}
@keyframes kashiCatch { 0%, 100% { opacity: 0 } 45% { opacity: 1 } }

/* ── projects strip and project header: the same rule, glaze only on free ground ──
   strip: a short glazed panel in the open middle, between the left figures (they end near 420 px) and the right pair
   (Approved / Carry fwd, ~300 px from the right); header: a fragment rising from the bottom-right corner, under the
   DF / Approved figures and the Discussion button, never behind them (R6: ::before only, the PCR edge stays). */
${H} [data-tour="projects-hero"]::before { background: ${heroGlaze} 0 center / 72px 72px repeat, ${heroNet} 0 center / 72px 72px repeat; opacity: .38;
  -webkit-mask: linear-gradient(90deg, transparent 440px, #000 600px, #000 calc(100% - 460px), transparent calc(100% - 320px));
          mask: linear-gradient(90deg, transparent 440px, #000 600px, #000 calc(100% - 460px), transparent calc(100% - 320px)); }
${H} div:has(> [data-tour="detail-hero"])::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${heroGlaze} right bottom / 72px 72px repeat, ${heroNet} right bottom / 72px 72px repeat; opacity: .45;
  -webkit-mask: radial-gradient(440px 70px at 100% 100%, #000 30%, transparent); mask: radial-gradient(440px 70px at 100% 100%, #000 30%, transparent); }

/* ── cards: glazed bodies, the cream joint is in the shadow token; featured cards carry a small firozi star ── */
${BODIES} { background-image: ${GLAZE_BG} !important; background-color: ${SURF} !important; }
${FEAT.join(", ")} { background-image: ${tinyStar}, ${GLAZE_BG} !important; background-position: right 9px top 9px, 0 0, 0 0 !important;
  background-size: 10px 10px, auto, auto !important; background-repeat: no-repeat !important; }
${H} [data-tour="tab-strip"] > div:last-child { background: ${FIROZI} !important; box-shadow: none !important; }
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: .85 !important; }
${H} .raci-card { background: ${GLAZE_BG}, ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${F(0.08)}, transparent 70%) !important; }
${H} [role="tooltip"] { border: 1px solid ${G(0.18)} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${SIDE} !important; border: 1px solid ${FIROZI} !important; box-shadow: 0 18px 36px -18px rgba(0,0,0,.8) !important; }

/* ── tables ── */
${H} table thead th { background: ${SIDE} !important; color: ${SOFT} !important; text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important;
  box-shadow: inset 0 -1px 0 ${FIROZI} !important; }
/* the register's header row stays at 34 px, so the sticky filter row (top 36) never overlaps it */
${H} [data-tour="projects-thead"] > tr:first-child > th { padding-top: 10px !important; padding-bottom: 8px !important; line-height: 14px !important; height: 34px; box-sizing: border-box; }
${H} [data-tour="projects-thead"] > tr:first-child > th > * { vertical-align: middle; line-height: 14px; }
${H} table tbody td { border-bottom-color: rgba(255,255,255,.05) !important; font-variant-numeric: tabular-nums lining-nums; }
${H} table tbody tr:hover > td { background-color: ${F(0.08)}; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${FIROZI} !important; }

/* ── charts ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${G(0.07)} !important; stroke-dasharray: 2 5 !important; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line { display: none; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-color: ${FIROZI}; stop-opacity: .36; }
${H} .recharts-sector { stroke: ${PAGE}; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${F(0.06)} !important; stroke: ${F(0.2)}; }

/* ── phones: the corner of the hero only, no loops; the tab bar wears the band ── */
@media (max-width: 719px) {
  /* the glaze keeps to the corner beside "Portfolio health", tall and narrow, clear of the verdict and the figures */
  ${H} [data-tour="hero"] > .pmo-scan { background-position: right -24px top -24px;
    -webkit-mask: radial-gradient(130px 160px at 100% 0, #000 25%, transparent); mask: radial-gradient(130px 160px at 100% 0, #000 25%, transparent); }
  ${H} [data-tour="hero"] > .pmo-scan::before { opacity: .4; background-position: right -24px top -24px; -webkit-mask: none; mask: none; }
  ${H} [data-tour="hero"] > .pmo-scan::after, ${H} [data-sidebar]::after { display: none; }
  ${H}[data-moment] [data-tour="hero"] > .pmo-scan::before { animation: none; }
  ${FEAT.join(", ")} { background-size: 0 0, auto, auto !important; }
  ${H} [data-kpi] button[aria-label^="Edit"] { background: transparent !important; border-color: ${G(0.16)} !important; color: ${SOFT} !important; }
  ${H} [data-tour="page-title"] { font-size: 19px !important; word-spacing: .08em; }
  ${H} #pmo-bottom-tabs { border-top: 0 !important; }
  ${H} #pmo-bottom-tabs .pmo-live-dot { top: auto !important; bottom: calc(2px + env(safe-area-inset-bottom, 0px)) !important; width: 16px !important; height: 2px !important;
    border-radius: 1px !important; box-shadow: none !important; }
}
/* ── reduced motion: the drawn net with the glazed pieces, still (R8) ── */
${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { animation: none; opacity: .5; scale: 1; }
${H}[data-calm] [data-tour="hero"] > .pmo-scan::after, ${H}[data-calm] [data-sidebar]::after { animation: none; opacity: 0; }
${H}[data-calm] [data-sidebar]::before { animation: none; opacity: .22; translate: 0 0; }
${H}[data-calm] [data-sidebar] [data-nav][aria-current="page"] { animation: none; opacity: 1; transform: none; }
${H}[data-calm] [data-tour="kpi-strip"] > div > div::after, ${H}[data-calm] [data-tour="health-cards"] > div > div::after { animation: none; opacity: 0; }
@media (max-width: 719px) { ${H}[data-calm] [data-tour="hero"] > .pmo-scan::before { opacity: .4; } }
`,
    live(o) { live(o, 3000, 1000); },
  };
  return cache;
}
