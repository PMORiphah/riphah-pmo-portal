// Intaglio (Version 2.0, preview only; schema key "folio", the round-1 key, kept so a saved choice still finds it;
// code key "intaglio").
// ENGRAVE. The portal is printed like a banknote, the native art form of money. Ivory security paper carries guilloche
// engraved in raised intaglio ink that catches a raking light; a loupe reveals microtext hidden in the lines; an optically
// variable foil strip runs down the oxblood sidebar, foiled up to the share of DF released; once per session the page is
// held to the light and a watermark and a windowed security thread appear behind the portfolio. Motion grammar: a burin,
// crisp and linear, always left to right (cubic-bezier(0,0,1,1), 420-900 ms, no overshoot, no rise).
//
// Layers (shared living engine): "app" (WebGL, soft, low resolution by design: the security paper behind the whole app:
// grain, cloud, sparse red and blue fibres, the paper debossed around every card under a raking light, a wave band
// behind the masthead) and "kine" (canvas 2D, a 12 px kinegram strip at the sidebar's right edge). The engraving itself
// (dashboard header, Projects strip, project header) is VECTOR SVG built by world() (see "the engraving, as vector art"):
// a braided frame, a lattice of compound waves, guilloche chains in split-fountain ink, an engraved sunburst and a
// medallion with microtext, whose two rosette families turn in opposite directions; the browser draws every line at
// device resolution, and all motion is compositor-only CSS. The sidebar's oxblood guilloche is drawn once into a bitmap.
// Engine gaps filled in this file (living.js has no world mode, no u_card array, App.jsx sends no pmo:portfolio, no
// data-counted and no hero-verdict/cpi/spi hooks): card / text-block / sidebar rects are measured here (resize, mutation,
// scroll offsets; never a layout read per frame); data = pmo:portfolio or window.__PMO_PORTFOLIO__ if ever sent, else a
// read-only tap on the portfolio_dashboard response (a clone; the request is never altered); the raking light, the loupe
// (raw pointer shared by shader and CSS), the moire sweep, the moment and the kinegram are clocked here.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, font, svg, alive, layer, livingCss, enterCss, GLSL, rgb } from "./kit2.js";

let cache = null;
const N_CARDS = 12, N_PADS = 4;
const LIN = "cubic-bezier(0,0,1,1)";

// ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Coordinates: q = CSS px of the viewport, y down. Every rect arrives in the same space (x, y, w, h).
const PAD_D = Array.from({ length: N_PADS }, (_, i) => `uniform vec4 u_p${i};`).join("");
const PAD_LOOP = Array.from({ length: N_PADS }, (_, i) => `PAD(u_p${i})`).join(" ");
const CARD_D = Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_LOOP = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");

const COMMON = `
#define TAU 6.2831853
uniform vec3 u_base;   // paper
uniform vec4 u_org;    // layer origin in the viewport (css), viewport size
uniform vec4 u_ph;     // x guilloche phase (rad, slow), y light phase, z moire sweep x (css), w sweep amplitude (rad)
uniform vec4 u_L;      // raking light: x, y (css), strength, reach (css)
uniform vec4 u_m;      // x backlight, y watermark, z released share, w loupe
uniform vec4 u_st;     // the stage rect (dashboard header, Projects strip or project header)
uniform float u_tick;
uniform vec4 u_sh;     // the passing light (a banknote tilted under a lamp): x position along SD (viewport css), y half width, z strength, w flow phase (rad)
const vec2 SD = vec2(.9443, -.3290);
float sheenAt(vec2 q){ float s = (dot(q, SD) - u_sh.x) / max(u_sh.y, 1.); return u_sh.z * exp(-s * s); }
const vec3 INK1 = vec3(.118, .173, .290);   // intaglio blue-black #1E2C4A
const vec3 INK2 = vec3(.118, .357, .282);   // security green #1E5B48
float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
vec2 lightDir(vec2 q, out float Ls){ vec2 t = u_L.xy - q; float d = length(t);
  Ls = u_L.z * (.38 + .62 * exp(-d * d / (2. * u_L.w * u_L.w))); return t / max(d, 1.); }
`;

// ── the engraving, as vector art ──────────────────────────────────────────────────────────────────────────────────
// The dashboard header, the Projects strip and a project header carry real SVG engraving: the browser draws every line
// at device resolution with its own anti-aliasing (razor sharp on a retina iPhone or Mac, no moire, no pixel steps,
// whatever the GL engine's resolution). Motion is compositor-only: the medallion's two rosette families turn slowly in
// opposite directions (their crossings bloom and travel like a banknote tilted in the hand), the lattice's second family
// glides a few px, and a light passes every few seconds. Nothing is redrawn per frame; the paths are rebuilt only when
// the header changes size.
const NS = "http://www.w3.org/2000/svg";
const f2 = (v) => Math.round(v * 100) / 100;
const poly = (n, fn, close) => { let s = ""; for (let i = 0; i <= n; i++) { const p = fn(i / n); s += (i ? "L" : "M") + f2(p[0]) + " " + f2(p[1]); } return s + (close ? "Z" : ""); };
const svgEl = (w, h, inner, cls) => `<svg xmlns="${NS}" class="${cls || ""}" width="${f2(w)}" height="${f2(h)}" viewBox="0 0 ${f2(w)} ${f2(h)}" aria-hidden="true" focusable="false">${inner}</svg>`;
const IK1 = "#1E2C4A", IK2 = "#1E5B48", IKC = "#8A2236";
const MICRO = "RIPHAH INTERNATIONAL UNIVERSITY · PROJECT MANAGEMENT OFFICE · CAPITAL EXPENDITURE FY 2026-27 · ";

// a rosette family: M closed curves r = r0 + b sin(k t + 2 pi i / M), centre (c, c)
function rosette(c, r0, b, k, M, n) {
  let d = ""; for (let i = 0; i < M; i++) { const ph = 2 * Math.PI * i / M;
    d += poly(n, (u) => { const t = u * 2 * Math.PI, r = r0 + b * Math.sin(k * t + ph); return [c + r * Math.cos(t), c + r * Math.sin(t)]; }, true); }
  return d;
}
// the medallion: a static rope ring with microtext and a spirograph core, plus two rosette families that turn
function medallion(D, phone) {
  const c = D / 2, R = D / 2 - .8, sw = phone ? .62 : .55;
  const ring = (rr, w, col, op) => `<circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(rr)}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}"/>`;
  // rope: N strands of one sine wave braided round the rim
  const kR = Math.max(24, Math.round(2 * Math.PI * R * .94 / 9.5)), Rm = R * .935, Ar = R * .05;
  let rope = ""; for (let i = 0; i < 4; i++) { const ph = i * Math.PI / 2;
    rope += poly(kR * 14, (u) => { const t = u * 2 * Math.PI, r = Rm + Ar * Math.sin(kR * t + ph); return [c + r * Math.cos(t), c + r * Math.sin(t)]; }, true); }
  // microtext ring
  const rt = R * .83, fs = Math.max(3.4, Math.min(5, R * .07));
  const circ = 2 * Math.PI * rt, reps = Math.max(1, Math.floor(circ / (MICRO.length * fs * .62)));
  const ptxt = `M ${f2(c - rt)} ${f2(c)} a ${f2(rt)} ${f2(rt)} 0 1 1 ${f2(2 * rt)} 0 a ${f2(rt)} ${f2(rt)} 0 1 1 ${f2(-2 * rt)} 0`;
  const id = "igm" + Math.round(D) + (phone ? "p" : "");
  // the core: 18 small circles round the centre (a spirograph star) and a claret pearl
  let core = ""; const cr = R * .15, co = R * .13; for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * Math.PI; core += `<circle cx="${f2(c + co * Math.cos(a))}" cy="${f2(c + co * Math.sin(a))}" r="${f2(cr)}"/>`; }
  const base = svgEl(D, D,
    `<g fill="none" stroke-linejoin="round">` +
    `<circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(R * .995)}" fill="#FAF8F1" fill-opacity=".86" stroke="none"/>` +
    `<path d="${rope}" stroke="${IK1}" stroke-opacity=".92" stroke-width="${sw * 1.08}"/>` +
    ring(R * .872, sw, IK1, .86) + ring(R * .79, sw * .9, IK1, .72) +
    `<path id="${id}" d="${ptxt}" stroke="none"/>` +
    `<text font-family="'IBM Plex Mono', ui-monospace, monospace" font-size="${f2(fs)}" letter-spacing="${f2(fs * .08)}" fill="${IK2}" fill-opacity=".92"><textPath href="#${id}" textLength="${f2(circ - fs)}" lengthAdjust="spacing">${MICRO.repeat(reps)}</textPath></text>` +
    `</g>`, "ig-mb");
  // the core prints over the holographic heart (a foil disc inside the inner ring)
  const coreS = svgEl(D, D, `<g fill="none"><g stroke="${IKC}" stroke-opacity=".86" stroke-width="${sw * .95}">${core}</g>` + ring(R * .3, sw * 1.1, IK1, .8) +
    `<circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(Math.max(1.6, R * .035))}" fill="${IKC}" stroke="none"/></g>`, "ig-mk");
  const holo = `<div class="ig-holo" style="left:${f2(c - R * .3)}px;top:${f2(c - R * .3)}px;width:${f2(R * .6)}px;height:${f2(R * .6)}px"><div class="ig-holo-a"><div class="ig-holo-b"></div></div><i></i></div>`;
  const n = Math.round(Math.max(360, D * 3.2));
  const rotA = svgEl(D, D, `<path d="${rosette(c, R * .58, R * .16, D < 120 ? 9 : 12, D < 120 ? 6 : 9, n)}" fill="none" stroke="${IK2}" stroke-opacity=".96" stroke-width="${sw * 1.12}"/>`, "ig-ma");
  const rotB = svgEl(D, D, `<path d="${rosette(c, R * .5, R * .17, D < 120 ? 7 : 9, D < 120 ? 5 : 7, n)}" fill="none" stroke="${IK1}" stroke-opacity=".82" stroke-width="${sw * 1.06}"/>`, "ig-mc");
  return { base, rotA, rotB, coreS, holo };
}
// the lattice: two families of compound waves crossing, as tiles the browser rasterises at device resolution
const TILE_W = 96, TILE_H = 5;
function latticeTile(fam, phone) {
  const lw = phone ? .62 : .6, s = fam ? -1 : 1, col = fam ? IK1 : IK2, op = fam ? .34 : .38;
  let d = ""; for (const dy of [-TILE_H, 0, TILE_H])
    d += poly(96, (u) => { const x = u * TILE_W; return [x, TILE_H / 2 + dy + s * (2.7 * Math.sin(2 * Math.PI * x / TILE_W + (fam ? 1.1 : 0)) + .95 * Math.sin(2 * Math.PI * x / 32))]; });
  return `url('data:image/svg+xml,${encodeURIComponent(svgEl(TILE_W, TILE_H, `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${lw}"/>`)).replace(/'/g, "%27")}')`;
}
// the frame: a braided rope of 4 strands running round a rounded rectangle
function braid(x, y, w, h, rad, A, lam) {
  const L = 2 * (w + h - 4 * rad) + 2 * Math.PI * rad;
  const at = (s) => {   // point and outward normal at arc length s (clockwise from the top-left corner's end)
    s = ((s % L) + L) % L; const top = w - 2 * rad, side = h - 2 * rad, q = Math.PI * rad / 2;
    const seg = [[top, 0], [q, 1], [side, 2], [q, 3], [top, 4], [q, 5], [side, 6], [q, 7]];
    for (const [len, k] of seg) { if (s <= len) {
      switch (k) {
        case 0: return [x + rad + s, y, 0, -1];
        case 2: return [x + w, y + rad + s, 1, 0];
        case 4: return [x + w - rad - s, y + h, 0, 1];
        case 6: return [x, y + h - rad - s, -1, 0];
        default: { const corner = (k - 1) / 2, a0 = -Math.PI / 2 + corner * Math.PI / 2, a = a0 + s / rad;
          const cx = corner === 0 || corner === 1 ? x + w - rad : x + rad, cy = corner === 0 ? y + rad : corner === 1 ? y + h - rad : corner === 2 ? y + h - rad : y + rad;
          return [cx + rad * Math.cos(a), cy + rad * Math.sin(a), Math.cos(a), Math.sin(a)]; } }
    } s -= len; }
    return [x + rad, y, 0, -1];
  };
  const waves = Math.max(8, Math.round(L / lam)), n = Math.round(L / 1.25);
  let d = ""; for (let i = 0; i < 4; i++) { const ph = i * Math.PI / 2;
    d += poly(n, (u) => { const p = at(u * L), o = A * Math.sin(2 * Math.PI * waves * u + ph); return [p[0] + p[2] * o, p[1] + p[3] * o]; }, true); }
  return d;
}


// the security paper behind the whole app
const PAPER = (phone) => (phone ? "#define PHONE 1\n" : "") + GLSL + COMMON + `
uniform float u_skip; uniform vec4 u_mast;
${CARD_D}
float sdRn(vec2 p, vec4 r, float rad, out vec2 n){ vec2 c = r.xy + .5 * r.zw; vec2 s = sign(p - c + 1e-4); vec2 d = abs(p - c) - .5 * r.zw + rad;
  vec2 dm = max(d, 0.); float L = length(dm);
  n = L > 0. ? s * dm / L : (d.x > d.y ? vec2(s.x, 0.) : vec2(0., s.y));
  return L + min(max(d.x, d.y), 0.) - rad; }
#define CARD(R) if (R.z > 1.) { vec2 n_; float d_ = sdRn(q, R, 12., n_); if (d_ < dm) { dm = d_; nm = n_; } }
void main(){
  vec2 q = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
  if (u_skip > .5 && u_st.z > 1. && sdR(q, u_st, 0.) < -2.) { gl_FragColor = vec4(u_base, 1.); return; }
  float dm = 1e4; vec2 nm = vec2(0.);
  ${CARD_LOOP}
  if (dm < -2.) { gl_FragColor = vec4(u_base, 1.); return; }
  vec3 col = u_base;
  // the paper: grain and a slow cloud in the pulp (no fibres: at the layer's low resolution they read as specks)
  float gr = h21(floor(q * 1.3) + 3.7) - .5;
  float cl = vn(q * .016 + 4.) - .5;
  col *= 1. + gr * .026 + cl * .032;
  float Ls; vec2 Ld = lightDir(q, Ls);
  col *= .985 + .03 * Ls;
  // every card is printed into the paper: the paper around it is pressed, lit on the side facing the light
  float shn = sheenAt(q);
  col += vec3(1., .97, .9) * .018 * shn;
  if (dm < 16.) {
    float k = exp(-max(dm, 0.) / 4.5);
    float nd = dot(nm, Ld);
    col *= 1. - (.085 * k * max(-nd, 0.) * Ls + .04 * (1. - smoothstep(0., 3., dm)));
    col += vec3(1., .985, .94) * .07 * k * max(nd, 0.) * Ls;
    float rim = exp(-max(dm, 0.) / 2.2);
    col += vec3(1., .86, .55) * rim * shn * .16;
  }
#ifndef PHONE
  // the masthead: a straight wave band behind the page title
  if (u_mast.z > 1. && q.y > u_mast.y && q.y < u_mast.y + u_mast.w) {
    float s = max(6., 4. / u_dpr);
    float A = (q.y + 2.4 * sin(q.x * .05 + u_ph.x) + 1.1 * sin(q.x * .13 - u_ph.x)) / s;
    float B = (q.y - 2.4 * sin(q.x * .05 + u_ph.x * 1.1 + 1.) - 1.1 * sin(q.x * .13 + u_ph.x)) / s;
    float lw = .45 + .6 / u_dpr, aa = .75 / u_dpr;
    float la = 1. - smoothstep(lw - aa, lw + aa, abs(A - floor(A + .5)) * s);
    float lb = 1. - smoothstep(lw - aa, lw + aa, abs(B - floor(B + .5)) * s);
    float fx = smoothstep(u_mast.x, u_mast.x + 90., q.x) * (1. - smoothstep(u_mast.x + u_mast.z - 90., u_mast.x + u_mast.z, q.x));
    float fy = sin(3.1416 * clamp((q.y - u_mast.y) / u_mast.w, 0., 1.));
    col = mix(col, INK1, la * .55 * fx * fy);
    col = mix(col, INK2, lb * .45 * fx * fy);
  }
#endif
  gl_FragColor = vec4(col + dither(), 1.);
}`;

export default function folio() {
  if (cache) return cache;
  const K = "folio", H = `html[data-theme="${K}"]`;
  // ── palette ──
  const PAGE = "#F2F0E8", SURF = "#FCFBF6", RAISED = "#FFFFFF", HI = "#F1EEE4";
  const SIDE = "#3A0E18", SIDE2 = "#521C28", CLARET = "#8A2236", CLARET2 = "#A12A41";
  const FOIL = "#B48A3C", FOIL2 = "#8F6A26", FOILT = "#7A5A1E";
  const TEXT = "#151A24", SOFT = "#2E3444", MUTED = "#4E5260", DIM = "#5A5E6B", BB = "#1E2C4A", GREEN = "#1E5B48";
  const SERIF = "'Source Serif 4', 'Spectral', Georgia, serif";
  const MONO = "'IBM Plex Mono', ui-monospace, monospace";
  const I = (a) => `rgba(30,44,74,${a})`, Ik = (a) => `rgba(21,26,36,${a})`, Cl = (a) => `rgba(138,34,54,${a})`, Fo = (a) => `rgba(180,138,60,${a})`;
  const Cr = (a) => `rgba(245,232,228,${a})`;
  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const each = (suf) => CARDS.split(", ").map((s) => s + suf).join(", ");
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const STAGE = `${H} [data-tour="projects-hero"], ${PHDR}`;
  const TOTAL = `[data-tour="hero-total"] > div:nth-child(2)`;
  const CPI = `[data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child`;
  const SPI = `[data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child`;
  const FIG = { fontFamily: SERIF, fontWeight: 600, letterSpacing: "-0.01em", fontVariantNumeric: "lining-nums tabular-nums", fontVariationSettings: "'opsz' 20" };
  // fixed data colours the app writes inline (risk levels, RACI letters, avatars, WhatsApp, gold tabs, the positive and
  // warning greens and ambers) are tuned for a dark page; on ivory paper they take the deep ink of the same hue (text only:
  // the oxblood sidebar and the tab bar keep theirs). Fills and bars keep the brighter data colours.
  const RECOLOR = [["37, 211, 102", "#0B7A3B"], ["242, 169, 59", "#86560E"], ["232, 166, 60", "#865205"], ["216, 176, 74", "#735405"],
    ["217, 138, 43", "#8A520C"], ["34, 196, 168", "#076E5D"], ["74, 155, 224", "#1F5C9C"], ["229, 72, 77", "#A3202A"], ["14, 143, 110", "#0A7158"],
    ["185, 116, 10", "#865205"], ["255, 107, 107", "#AE2229"], ["240, 106, 106", "#AE2229"], ["178, 106, 16", "#8F5608"],
    ["180, 138, 60", FOILT], ["154, 106, 18", "#76540E"], ["29, 122, 85", "#145E42"]];
  const SPECTRUM = "linear-gradient(90deg, #C9A04E, #E7D9A2 12%, #8FD3C1 26%, #8BB6E8 40%, #C6A2E6 54%, #EBA7B6 68%, #E6C98A 82%, #C9A04E)";

  cache = {
    key: K, name: "Intaglio", mode: "light", group: "2.0",
    blurb: "Banknote engraving in relief: guilloché, loupe, watermark. The foil strip fills with the share of DF released.",
    swatch: { side: SIDE, page: PAGE, hero: "#FAF8F1", accent: CLARET, line: BB },
    fonts: [
      font("Source Serif 4", "v2/folio-sourceserif.woff2", "200 900"),
      font("Source Serif 4", "v2/folio-sourceserif-italic.woff2", "200 900", "italic"),
      font("IBM Plex Mono", "plex-mono-500.woff2", "500"),
    ],
    font: { display: SERIF, mono: MONO },
    type: {
      display: { fontWeight: 620, letterSpacing: "-0.01em", fontVariationSettings: "'opsz' 32" },
      h1: { fontWeight: 600, letterSpacing: "-0.01em", fontVariationSettings: "'opsz' 32" },
      h2: { fontWeight: 600, letterSpacing: "-0.01em", fontVariationSettings: "'opsz' 32" },
      metricXL: { ...FIG }, metric: { ...FIG }, metricSm: { ...FIG, letterSpacing: "-0.005em" },
      label: { fontSize: 10, fontWeight: 650, letterSpacing: "0.11em" },
      mono: { fontFamily: MONO, fontWeight: 500 },
    },
    r: { sm: 3, md: 5, lg: 6, xl: 8 },
    brand: { blue: CLARET, blueBright: CLARET2, gold: FOIL, goldDeep: FOIL2, goldText: FOILT, blueText: CLARET, navy: BB, navyDeep: "#151F36" },
    data: { positive: "#1D7A55", info: "#24508F", warning: "#9A6A12", danger: "#A8303F", neutral: "#5E6266", violet: "#5F4A9A", cyan: "#1A6F78" },
    dataText: { positive: "#1D7A55", info: "#24508F", warning: "#7E5A10", danger: "#A8303F", neutral: MUTED, violet: "#5F4A9A", cyan: "#1A6F78" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: SIDE, sidebarFg: "#F5E8E4", sidebarFgSoft: "#D6B3B5", sidebarFgOn: "#FFFFFF", sidebarName: "#F5E8E4",
      sidebarBorder: Cr(.12), sidebarHover: Cr(.06), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(242,240,232,.84)",
      border: Ik(.10), borderStrong: Ik(.18), borderAccent: Cl(.40),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: Ik(.18), inputFocus: CLARET,
      rowAlt: "transparent", rowHover: "#F7F3E6", rowActive: HI,
      shadowSm: `0 1px 0 ${Ik(.06)}`,
      shadow: `0 0 0 1px ${Ik(.10)}, 0 8px 18px -14px ${I(.35)}`,
      shadowLg: `0 0 0 1px ${Ik(.12)}, 0 22px 44px -24px ${I(.45)}`,
      glowSoft: (c) => `0 0 0 1px ${c}55, 0 10px 22px -16px ${I(.4)}`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 10px 22px -16px ${I(.4)}`,
      wash: "16", washStrong: "26", badge: "1F", ring: "55", glow: "26",
      goldText: FOILT, cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(252,251,246,.66)", heroBorder: Ik(.12),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: Ik(.12), heroAccent: BB,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: CLARET, blueBright: CLARET2, gold: FOIL,
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: `linear-gradient(90deg, ${Cr(.13)}, ${Cr(.04)} 75%, transparent)`, navShadow: `inset 0 0 0 1px ${Fo(.28)}`, navOn: "#FFFFFF",
      rail: `linear-gradient(180deg, #E9D79B, ${FOIL} 55%, ${FOIL2})`, tile: "transparent", icon: "#F3DDA4", hoverIcon: "#FFFFFF", hoverTile: "transparent",
      tabOn: "#F3DDA4", tabArt: `background: ${SIDE};`,
    }) + livingCss(K, { see: { shell: "transparent", page: "rgba(242,240,232,.32)" }, tilt: false })
      + enterCss(K, { rise: 0, ms: 420, step: 40, ease: LIN }) + `
${H} body { background: ${PAGE} !important; font-variant-numeric: lining-nums tabular-nums; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${Cl(.22)}; color: ${TEXT}; }
${H} { --edge: ${I(.14)}; --ig-share: .5; }

/* ── entrances: a burin's wipe, left to right, linear (content is fully visible at rest) ── */
@keyframes lvRise { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes lvFade { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }

/* ── sidebar: an oxblood security panel, cream guilloche drawn once into a bitmap (no work per frame) ── */
${H} [data-sidebar] { background: ${SIDE} !important; box-shadow: inset -1px 0 0 ${Fo(.35)} !important; border-right: 0 !important; }
${H} [data-sidebar]::before { background: var(--ig-vrib, none) right 14px top / 10px auto repeat-y, var(--ig-side, none) left top / 260px auto repeat-y; }
${H} [data-sidebar]::after { display: none; }
${H} [data-ig-kine] { position: absolute; top: 0; bottom: 0; right: 0; width: 12px; z-index: -1; isolation: isolate; pointer-events: none;
  background: linear-gradient(180deg, #6A3440, #7A4650 calc((1 - var(--ig-share)) * 100% - 90px), #D9C07A calc((1 - var(--ig-share)) * 100% + 30px), #9FD2C2 80%, #B9A4DE); }
${H}[data-living-kine="2d"] [data-ig-kine], ${H}[data-living-kine="still"] [data-ig-kine] { background: none; }
${H} [data-ig-kine]::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 1px; background: ${Fo(.55)}; z-index: 1; }
${H} [data-sidebar] [data-tour="brand"] { position: relative; }
${H} [data-sidebar] [data-tour="brand"]::after { content: ""; position: absolute; left: 0; right: 12px; bottom: 0; height: 9px; pointer-events: none;
  background: var(--ig-ribbon, none) left center / auto 9px repeat-x; opacity: .95; }
${H} [data-sidebar] [data-nav] { border-radius: 4px !important; transition: background .24s ${LIN}, color .24s ${LIN} !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${Cr(.08)}, transparent 85%) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; border-radius: 0 !important; animation: igRail .42s ${LIN} both; transform-origin: top; }
@keyframes igRail { from { transform: scaleY(0); } }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${SIDE2} !important; border-color: ${Fo(.55)} !important; color: #F3DDA4 !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
/* avatar: a blue-black medallion in a foil ring */
${H} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, #2C3E63, ${BB} 70%) !important; color: #F3DDA4 !important;
  box-shadow: 0 0 0 1.5px ${FOIL}, 0 0 0 3px ${SIDE}, 0 0 0 4px ${Fo(.45)} !important; font-family: ${SERIF} !important; font-weight: 700 !important; }
${H} [data-role-label] { background: ${FOIL} !important; color: #241605 !important; box-shadow: none !important; border-color: transparent !important; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: #E9D79B !important; color: #2A1A06 !important; box-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: #E9D79B !important; color: #2A1A06 !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: ${FOIL} !important; opacity: 1 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${CLARET} !important; opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: #D6B3B5 !important; }
${H} [data-tour="account-tools"] > div { background-color: rgba(58,14,24,.62); }

/* ── phone tab bar (CSS only): the oxblood panel, a foil strip along its top edge lit to the share released ── */
${H} #pmo-bottom-tabs { border-top: 0 !important; box-shadow: 0 -1px 0 ${Fo(.4)} !important; }
${H} #pmo-bottom-tabs::before { background: var(--ig-side, none) left top / 260px auto repeat, ${SIDE}; opacity: 1; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 2px; width: calc(var(--ig-share) * 100%); pointer-events: none; z-index: 1;
  background: ${SPECTRUM} 0 0 / 390px 2px repeat-x; animation: igFoilBar 10s linear infinite; transition: width 4s linear; }
@keyframes igFoilBar { to { background-position: 390px 0; } }
${H} #pmo-bottom-tabs button.pmo-hot { background: linear-gradient(180deg, ${Fo(.16)}, transparent 70%) !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { background: #F3DDA4 !important; box-shadow: none !important; }
/* the drawer's scrim: no blur over the live canvas */
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(28,10,14,.55) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: ivory glass at .84, the masthead's double rule, the page title in the serif on a feathered plate ── */
${H} [data-topbar] { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; border-bottom: 0 !important;
  box-shadow: 0 1px 0 ${Ik(.30)}, 0 3px 0 rgba(242,240,232,.9), 0 4px 0 ${Ik(.16)} !important; }
${H} [data-tour="page-title"] { font-weight: 600 !important; font-variation-settings: 'opsz' 32; letter-spacing: -0.01em !important;
  text-shadow: 0 0 2px ${PAGE}, 0 0 8px ${PAGE}, 0 0 14px rgba(242,240,232,.9); }
${H} [data-pt="toolbar"] { background: rgba(242,240,232,.9) !important; }

/* ── the dashboard header: the engraved stage. Figures sit on clear paper; the engraving runs through the gaps ── */
${H} [data-tour="hero"] { padding-top: 64px !important; padding-bottom: 46px !important; border-color: ${Ik(.16)} !important;
  box-shadow: 0 0 0 1px ${I(.0)}, inset 0 0 0 3px rgba(252,251,246,.0), 0 14px 30px -22px ${I(.45)} !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] > div[style*="width: 1px"] { opacity: 0; }
@media (min-width: 1420px) { ${H} [data-tour="hero"] > div[style*="width: 1px"] { margin: 0 34px; } }
/* a serial in claret along the top edge, like a banknote's */
${H} [data-tour="hero"] > .pmo-scan::after { inset: 14px 26px auto auto; height: auto; width: auto; content: "SERIES FY 2026-27 · PMO · Nº A 0001" / ""; top: 24px; right: 36px;
  font: 500 10px/1 ${MONO}; letter-spacing: .2em; color: ${CLARET}; white-space: nowrap; padding: 5px 9px 5px 12px; margin: 0; border-radius: 2px; background: #FAF8F1;
  box-shadow: 0 0 0 1px ${Cl(.42)}, 0 0 0 3px #FAF8F1, 0 0 0 4px ${Cl(.2)}, 0 0 10px 5px rgba(250,248,241,.85); }
  font: 500 10px/1 ${MONO}; letter-spacing: .2em; color: ${CLARET}; white-space: nowrap; padding: 5px 16px; margin: -5px -16px; background: linear-gradient(90deg, rgba(250,248,241,0), #FAF8F1 14px, #FAF8F1 calc(100% - 14px), rgba(250,248,241,0)); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: 8px; border-radius: 6px; box-shadow: inset 0 0 0 1px ${I(.42)}; z-index: 1; will-change: auto; }
/* the vector engraving (built by world(): lattice tiles, a braided frame, a guilloche bar, the medallion, cartouches) */
${H} [data-ig-art] { position: absolute !important; left: 0; top: 0; margin: 0 !important; overflow: hidden; pointer-events: none; contain: layout paint; background: #FAF8F1; }
${H} [data-ig-art="stage"] { z-index: -1; border-radius: inherit; }
${H} [data-ig-art] > * { position: absolute; }
${H} .ig-iris { inset: 0; background: linear-gradient(90deg, rgba(176,222,198,.72), rgba(242,222,170,.66) 45%, rgba(238,196,208,.66) 80%, rgba(198,212,244,.64)); }
${H} .ig-lat { inset: 0; background-size: 96px 5px; background-position: 0 0; }
${H} .ig-lat2 { left: 0; right: 0; }
@keyframes igGlide { to { transform: translateX(96px); } }
${H} .ig-fr { left: 0; top: 0; }
${H} .ig-fr, ${H} .ig-mb { filter: drop-shadow(.45px .6px .25px rgba(30,44,74,.28)); }
${H} .ig-med { border-radius: 50%; }
${H} .ig-med > svg, ${H} .ig-rot, ${H} .ig-rot > svg { position: absolute; left: 0; top: 0; }
${H} .ig-rot { width: 100%; height: 100%; will-change: transform; }
/* the holographic heart: a foil disc whose thin-film colour turns slowly by itself and follows the hand (or the scroll) */
${H} .ig-holo { position: absolute; border-radius: 50%; overflow: hidden; isolation: isolate; box-shadow: inset 0 0 0 .6px ${I(.55)}, 0 0 0 1.2px rgba(250,248,241,.9); }
${H} .ig-holo-a, ${H} .ig-holo-b { position: absolute; inset: -22%; will-change: transform; }
${H} .ig-holo-b { border-radius: 50%; animation: igTurn 16s linear infinite;
  background: conic-gradient(from 10deg, #E6C06E, #F4E3A6, #93D8C0, #86B4EA, #C29EEA, #EFA6BA, #EBC97E, #93D8C0, #A9C2F0, #E6C06E); }
${H} .ig-holo > i { position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle at 34% 28%, rgba(255,255,255,.7), rgba(255,255,255,0) 46%), repeating-conic-gradient(rgba(255,255,255,.3) 0 1.6deg, rgba(255,255,255,0) 1.6deg 5deg); }
/* optically variable ink: the light's window over a foil copy of the frame and the chains */
${H} .ig-shine { left: 0; top: 0; height: 100%; width: 230px; overflow: hidden; will-change: transform; transform: translateX(-320px); animation: igPass 7s linear infinite 1.5s;
  -webkit-mask: linear-gradient(90deg, transparent, #000 38%, #000 62%, transparent); mask: linear-gradient(90deg, transparent, #000 38%, #000 62%, transparent); }
${H} .ig-shine-in { position: absolute; left: 0; top: 0; will-change: transform; transform: translateX(320px); animation: igPassIn 7s linear infinite 1.5s; }
@keyframes igPassIn { 0% { transform: translateX(320px); } 74%, 100% { transform: translateX(calc(-1 * var(--w, 1200px) - 20px)); } }

/* the motion is compositor-only CSS: the two rosette families turn in opposite directions (the crossings bloom and
   travel), the sunburst turns on phones, and a light passes over the engraving every 7 s; as it passes, the engraved lines under it turn to foil (optically variable ink) */
${H} .ig-ra { animation: igTurn 150s linear infinite; }
${H} .ig-rc { animation: igTurn 210s linear infinite reverse; }
@media (min-width: 720px) { ${H} .ig-ra { animation-duration: 115s; } ${H} .ig-rc { animation-duration: 165s; } }
${H} .ig-sun { pointer-events: none; }
@media (max-width: 719px) { ${H} .ig-sun { will-change: transform; animation: igTurn 300s linear infinite; } }
${H} .ig-mt { background: ${svg("<svg xmlns='http://www.w3.org/2000/svg' width='150' height='5'><text x='0' y='3.6' font-family='IBM Plex Mono, monospace' font-size='2.9' textLength='150' lengthAdjust='spacing' fill='#1E2C4A' fill-opacity='.62'>RIPHAH · PMO · FY 2026-27 · RIPHAH · PMO · FY 2026-27 · </text></svg>")} 0 0 / 150px 5px; }
${H} .ig-pass { inset: 0; overflow: hidden; }
${H} .ig-pass > i { position: absolute; top: 0; height: 100%; left: 0; width: calc(var(--w, 1200px) * .9); will-change: transform; mix-blend-mode: multiply;
  background: linear-gradient(100deg, rgba(255,255,255,0) 4%, rgba(200,236,222,.9) 22%, rgba(250,236,196,.9) 40%, rgba(246,212,222,.9) 58%, rgba(214,220,248,.9) 76%, rgba(255,255,255,0) 96%);
  opacity: .28; transform: translateX(calc(var(--w, 1200px) * -.9)); animation: igIri 150s linear infinite -40s; }
@media (max-width: 719px) { ${H} .ig-pass > i { opacity: .32; animation-duration: 120s; animation-delay: -34s; }
  ${H} .ig-pass > b { opacity: .75; } ${H} .ig-pass > b, ${H} .ig-shine, ${H} .ig-shine-in { animation-duration: 10s; } }
@keyframes igIri { to { transform: translateX(var(--w, 1200px)); } }
${H} .ig-pass > b { position: absolute; top: 0; height: 100%; left: 0; width: 250px; will-change: transform;
  background: linear-gradient(106deg, rgba(255,240,206,0) 26%, rgba(255,240,206,.28) 43%, rgba(255,250,236,.42) 50%, rgba(255,240,206,.28) 57%, rgba(255,240,206,0) 74%); transform: translateX(-320px); animation: igPass 7s linear infinite 1.5s; }
@keyframes igPass { 0% { transform: translateX(-320px); } 74%, 100% { transform: translateX(calc(var(--w, 1200px) + 20px)); } }
${H} .ig-plates { inset: 0; }
${H} .ig-mg { inset: 0; border-radius: inherit; pointer-events: none; }
${H} .ig-plates > .ig-plate { position: absolute; }
${H} .ig-plate { border-radius: 18px; background: #FAF8F1; box-shadow: 0 0 6px 6px #FAF8F1, 0 0 16px 12px rgba(250,248,241,.75); }
${H} .ig-wm { opacity: 0; }
${H} .ig-glow { left: 0; top: 0; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%; opacity: 0; will-change: transform, opacity; mix-blend-mode: soft-light;
  background: radial-gradient(closest-side, rgba(255,236,190,.95), rgba(255,236,190,.35) 45%, rgba(255,236,190,0)); transition: opacity .3s ${LIN}; }
${H} .ig-lens { left: 0; top: 0; width: 184px; height: 184px; border-radius: 50%; overflow: hidden; opacity: 0; will-change: transform, opacity; transition: opacity .2s ${LIN};
  box-shadow: 0 0 0 1px ${I(.7)}, 0 0 0 4px rgba(250,248,241,.95), 0 0 0 4.6px ${I(.45)}, 0 14px 28px -10px ${I(.45)}, inset 0 0 0 1px rgba(255,255,255,.6), inset 10px 14px 24px -12px rgba(255,255,255,.7); }
${H} .ig-lens-in { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
${H} .ig-lens-in > * { position: absolute; }
/* held to the light: the paper glows from behind, the medallion thins and a watermark shows through (once per session) */
${H}[data-ig-held] .ig-wm { animation: igWm 3.2s ${LIN} both; }
${H}[data-ig-held] [data-ig-art="hero"] > .ig-med { animation: igThin 3.2s ${LIN} both; }
${H}[data-ig-held] [data-ig-art="hero"] > .ig-iris { animation: igBack 3.2s ${LIN} both; }
@keyframes igWm { 0% { opacity: 0; } 30%, 62% { opacity: 1; } 100% { opacity: 0; } }
@keyframes igThin { 0% { opacity: 1; } 30%, 62% { opacity: .1; } 100% { opacity: 1; } }
@keyframes igBack { 0%, 100% { filter: none; opacity: 1; } 40% { opacity: .25; } }
${H}[data-calm] [data-ig-art] * { animation: none !important; }
${H}[data-calm] .ig-pass, ${H}[data-calm] .ig-shine { display: none; }
${H} [data-tour="hero"] .pmo-verdict { font-family: ${SERIF} !important; font-size: 34px !important; font-weight: 620 !important; font-variation-settings: 'opsz' 60; letter-spacing: -0.012em !important; }
${H} .pmo-verdict::before { background: radial-gradient(closest-side, rgba(250,248,241,.95), rgba(250,248,241,0)); opacity: .9; animation: none; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: none; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${H} [data-tour="hero-total"] > div:nth-child(2) { color: ${BB} !important; }
/* Held to the Light: as the backlight passes, one 400 ms light sweep across Total CAPEX, then CPI and SPI (back to solid) */
${H}[data-ig-sweep] ${TOTAL} { --c: ${BB}; }
${H}[data-ig-sweep] ${CPI}, ${H}[data-ig-sweep] ${SPI} { --c: ${TEXT}; }
${H}[data-ig-sweep] ${TOTAL}, ${H}[data-ig-sweep] ${CPI}, ${H}[data-ig-sweep] ${SPI} {
  background: linear-gradient(100deg, var(--c) 0 38%, ${FOILT} 45%, ${CLARET} 50%, ${FOILT} 55%, var(--c) 62% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text; }
${H}[data-ig-sweep] ${TOTAL} { color: transparent !important; animation: igSweep .4s ${LIN} both; }
${H}[data-ig-sweep] ${CPI} { color: transparent !important; animation: igSweep .4s ${LIN} .12s both; }
${H}[data-ig-sweep] ${SPI} { color: transparent !important; animation: igSweep .4s ${LIN} .24s both; }
${H}[data-ig-sweep] ${TOTAL} > span { -webkit-text-fill-color: ${MUTED}; }
@keyframes igSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── Projects strip and project header: glass on the text side, the engraving through the gaps ── */
${STAGE} { isolation: isolate; }
${H} [data-tour="projects-hero"] { background-color: rgba(252,251,246,.66) !important; background-image: none !important;
  box-shadow: inset 0 -1px 0 ${Ik(.16)}, inset 0 -3px 0 rgba(252,251,246,.6), inset 0 -4px 0 ${Ik(.08)} !important; }
${H} [data-tour="projects-hero"]::before { background: none; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR} { background: rgba(252,251,246,.66) !important; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] > div:first-child > div:first-child { color: ${CLARET} !important; font-family: ${MONO} !important; font-weight: 500; letter-spacing: .14em !important; }
${H} [data-tour="detail-hero"] h2 { font-weight: 620 !important; font-variation-settings: 'opsz' 32; position: relative; }
${H} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -9px; width: 96px; height: 1px; background: ${CLARET};
  box-shadow: 0 3px 0 -0px rgba(252,251,246,0), 0 2px 0 0 ${Cl(.0)}; transform-origin: left; animation: igRule .9s ${LIN} .2s both; }
@keyframes igRule { from { transform: scaleX(0); } }

/* ── KPI cards: engraved certificates, a double rule, a corner rosette; the backplate tilts under the raking light ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; }
@media (max-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 16px !important; } }
${CARDS} { background: #FFFFFF !important; border-color: transparent !important; transform: none !important; isolation: isolate; transition: box-shadow .42s ${LIN} !important;
  box-shadow: inset 0 0 0 1px ${I(.30)}, inset 0 0 0 3px #FFFFFF, inset 0 0 0 4px ${I(.18)}, 0 0 0 1px var(--edge, ${I(.14)}), 0 10px 22px -18px ${I(.45)} !important; }
${H} .pmo-near, ${H} [data-tour="kpi-strip"] > div, ${H} [data-tour="health-cards"] > div, ${H} [data-kpi] { transform: none !important; translate: none !important; }
${each("::before")} { content: ""; position: absolute; inset: 4px; border-radius: 3px; pointer-events: none; z-index: -1; opacity: 1;
  background: linear-gradient(calc(112deg + var(--tilt-y, 0deg) * 9), transparent 32%, rgba(206,236,224,.32) 41%, rgba(250,238,206,.46) 47%, rgba(246,222,230,.4) 53%, rgba(220,226,248,.3) 59%, transparent 68%) 0 0 / 100% 100% no-repeat;
  transform: perspective(520px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; transition: none; }
${each(":not([data-tilt])::before")} { background: none; }
${each("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: -1; opacity: 0;
  background: radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 30%), ${Fo(.12)}, ${Fo(.0)} 70%); transition: opacity .42s ${LIN}; }
${each("[data-spot]::after")} { opacity: 1; }
/* the 2 px hairline turns into foil while lit */
${H} .pmo-near > div[style*="height: 2px"][style*="top: 0px"] { left: 4px !important; right: 4px !important; top: 4px !important; height: 1.5px !important; opacity: .9 !important; transition: none !important; }
${each("[data-spot] > div[style*=\"height: 2px\"][style*=\"top: 0px\"]")} { background: ${SPECTRUM} !important; opacity: 1 !important; }
${H} [data-kpi] div[style*="opacity: 0.55"] { opacity: .9 !important; }
/* certificate headers: no app icon tiles; the label takes the line (no clipped words at 1280-1680 px) */
${H} [data-tour="kpi-strip"] div[style*="width: 28px"][style*="height: 28px"] { display: none !important; }
${H} [data-tour="kpi-strip"] div[style*="space-between"] > button { position: absolute !important; top: 10px; right: 8px; }
${H} [data-tour="kpi-strip"] div[style*="space-between"] > div:first-child { padding-right: 22px; }
${H} [data-tour="kpi-strip"] div[style*="line-clamp"] { letter-spacing: .06em !important; color: ${SOFT} !important; line-height: 1.32 !important; min-height: 2.64em; }
${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
${H} .raci-card { background: #FFFFFF !important; }
${H} .pmo-world [style*="linear-gradient(158deg"]:not(${CARDS.replace(/html\[data-theme="folio"\] /g, "")}) { background-image: none !important; background-color: ${SURF} !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 0 !important; border-radius: 4px !important;
  box-shadow: inset 0 0 0 1px ${I(.40)}, inset 0 0 0 3px #FFFFFF, inset 0 0 0 4px ${I(.18)}, 0 22px 44px -22px ${I(.5)} !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
/* loose text in the gutters sits on a feathered paper plate */
${H} [data-tour="tab-strip"] { background: radial-gradient(140% 170% at 30% 50%, rgba(242,240,232,.92) 55%, rgba(242,240,232,.7) 80%, rgba(242,240,232,0)); }
${H} .pmo-page h2, ${H} .pmo-page h3 { text-shadow: 0 0 2px ${PAGE}, 0 0 7px ${PAGE}, 0 0 14px rgba(242,240,232,.9); }

/* ── buttons: the claret primary has a magnet; every button presses to .98 ── */
${H} button:not(:disabled):active { scale: .98; }
${H} button.pmo-focusable[style*="2px 10px"] { box-shadow: none !important; }

/* ── tab strip: a 2 px foil strip whose iridescence stays put as it glides (linear, 480 ms) ── */
${H} [data-tour="tab-strip"] > div:last-child { background: ${SPECTRUM} fixed 0 0 / 560px 2px repeat-x !important; box-shadow: none !important; height: 2px !important; border-radius: 0 !important;
  transition: left .48s ${LIN}, width .48s ${LIN} !important; }
${H} [data-tour="tab-strip"] button[data-tab][style*="linear-gradient"] { background: transparent !important; }

/* ── tables: a ledger; double rule under the head; rows take an ivory wash and a claret serial mark engraves in ── */
${H} table td, ${H} table th { font-variant-numeric: lining-nums tabular-nums; }
${H} .pmo-page table { background: ${SURF}; }
${H} table thead th { background: #FFFFFF !important; color: ${SOFT} !important; font-weight: 650 !important; font-size: 10px !important; text-transform: uppercase; letter-spacing: .065em !important;
  box-shadow: inset 0 -1px 0 ${Ik(.55)}, inset 0 -3px 0 #FFFFFF, inset 0 -4px 0 ${Ik(.30)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${Ik(.07)} !important; }
${H} table tbody tr:hover > td { background-color: #F7F3E6 !important; }
${H} table tbody tr > td:first-child { position: relative; }
${H} table tbody tr > td:first-child::after { content: ""; position: absolute; left: 0; top: 22%; bottom: 22%; width: 22px; pointer-events: none; transform: scaleX(0); transform-origin: left;
  background: linear-gradient(${CLARET}, ${CLARET}) 0 0 / 2px 100% no-repeat, linear-gradient(${Cl(.55)}, ${Cl(.55)}) 0 50% / 100% 1px no-repeat; transition: transform .24s ${LIN}; }
${H} table tbody tr:hover > td:first-child::after { transform: scaleX(1); }
${H} table td[style*="monospace"], ${H} table td code, ${H} table td [style*="monospace"] { color: ${CLARET} !important; font-family: ${MONO} !important; font-weight: 500; }

/* ── charts: matte ink lines that engrave in, hatched areas, a claret last point with an engraved ring ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${Ik(.08)} !important; stroke-dasharray: none !important; }
${H} .recharts-cartesian-grid-vertical { display: none; }
${H} .recharts-xAxis .recharts-cartesian-axis-line { stroke: ${Ik(.55)} !important; }
${H} .recharts-yAxis .recharts-cartesian-axis-line { display: none; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 1.6px; stroke-linecap: butt; animation: igEngrave .9s ${LIN} both; }
@keyframes igEngrave { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
${H} .recharts-area-area { animation: igEngrave .9s ${LIN} both;
  -webkit-mask: repeating-linear-gradient(135deg, #000 0 1.2px, rgba(0,0,0,.42) 1.2px 4.5px); mask: repeating-linear-gradient(135deg, #000 0 1.2px, rgba(0,0,0,.42) 1.2px 4.5px); }
${H} #pmoActualFill stop:first-child { stop-opacity: .34; }
${H} #pmoActualFill stop:last-child { stop-opacity: .04; }
${H} .recharts-bar-rectangle path { stroke: ${Ik(.6)}; stroke-width: 1px; }
${H} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${Ik(.04)} !important; stroke: ${Ik(.2)}; }
${H} .recharts-reference-line line { stroke: ${CLARET} !important; stroke-dasharray: 4 3; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${CLARET} !important; stroke: #FFFFFF !important; stroke-width: 1.5px; }
${H} path.ig-glint { fill: none !important; stroke: #FFF7DE !important; stroke-width: 2.4px !important; stroke-linecap: round; pointer-events: none; clip-path: none !important; animation: none !important; mix-blend-mode: normal; }
${H} .ig-ring { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; pointer-events: none; z-index: 2;
  background: repeating-conic-gradient(${Cl(.75)} 0 6deg, transparent 6deg 15deg); -webkit-mask: radial-gradient(circle, transparent 6.2px, #000 6.6px, #000 8.4px, transparent 8.8px); mask: radial-gradient(circle, transparent 6.2px, #000 6.6px, #000 8.4px, transparent 8.8px);
  animation: igTurn 24s linear infinite; }
@keyframes igTurn { to { transform: rotate(360deg); } }

/* institutional navy leftovers: blue-black medallions */
${H} div[style*="rgb(138, 88, 16))"], ${H} div[style*="rgb(10, 48, 96))"], ${H} div[style*="rgb(16, 96, 160))"] { background: radial-gradient(circle at 35% 30%, #2C3E63, ${BB} 70%) !important; color: #F3DDA4 !important; text-shadow: none !important; box-shadow: 0 0 0 1.5px ${FOIL} !important; }

/* ── legibility: every word and control readable against what is really behind it ── */
${RECOLOR.map(([c, to]) => `${H} :where([style^="color: rgb(${c})"], [style*="; color: rgb(${c})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *)) { color: ${to} !important; }`).join("\n")}
/* quiet controls rest as engraved ink, never as 40 % ghosts; Delete turns claret only under the pointer */
${H} [data-kpi] button[aria-label^="Edit"] { opacity: .9 !important; color: ${MUTED} !important; }
${H} [data-kpi] button[aria-label^="Edit"]:hover { opacity: 1 !important; color: ${CLARET} !important; }
${H} div[style*="opacity: 0.4"]:has(> button[aria-label="Edit project"]) { opacity: 1 !important; }
${H} button[aria-label="Edit project"] { color: ${MUTED} !important; }
${H} tbody tr:not(:hover) button[aria-label="Delete project"], ${H} .pmo-lift:not(:hover) button[aria-label="Delete project"] { color: ${MUTED} !important; }
${H} button[aria-label="Delete project"]:hover { color: #A3202A !important; }
/* the unread dot keeps its pulse as a ring of foil, never by fading its figure */
@keyframes igDot { 0%, 100% { box-shadow: 0 0 0 0 ${Fo(.55)}; } 60% { box-shadow: 0 0 0 5px ${Fo(0)}; } }
${H} .past-dot { animation: igDot 2.6s ${LIN} infinite !important; opacity: 1 !important; }
${H}[data-calm] .past-dot { animation: none !important; }

/* ── reduced motion: crisp, still ── */
${H}[data-calm] #pmo-bottom-tabs::after { animation: none !important; }
${H}[data-calm] .recharts-line-curve, ${H}[data-calm] .recharts-area-curve, ${H}[data-calm] .recharts-area-area { animation: none !important; }
${H}[data-calm] .ig-ring, ${H}[data-calm] path.ig-glint { display: none !important; }

/* ── phone: the top 220 px of the stacked header is a full-bleed engraved stage; the verdict sits on paper below ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 188px !important; padding-bottom: 22px !important; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 28px !important; }
  ${H} [data-tour="hero"] > .pmo-scan::after { content: "SERIES FY 2026-27 · Nº A 0001" / ""; top: 30px; right: auto; left: 30px; font-size: 8.5px; letter-spacing: .14em; padding: 4px 7px 4px 9px; }
  ${H} [data-tour="hero"] > .pmo-scan::before { bottom: auto; height: 156px; }
  ${H} [data-tour="page-title"] { font-size: 20px !important; }
  ${H} [data-ig-kine] { display: none; }
}
`,
    live(o) {
      alive(o, { see: PAGE, tilt: CARDS.replace(/html\[data-theme="folio"\] /g, ""), tiltMax: 2, magnet: true });
      world(o, { PAGE });
    },
  };
  return cache;
}

// ── the sidebar's engraving, drawn once into bitmaps (blob URLs on html as CSS variables) ─────────────────────────────
function sideArt(html) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const make = (w, h, paint) => { const c = document.createElement("canvas"); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const x = c.getContext("2d"); if (!x) return null; x.scale(dpr, dpr); paint(x); return c; };
  const put = (name, c) => { if (!c || !c.toBlob) return; c.toBlob((b) => { if (b) html.style.setProperty(name, `url(${URL.createObjectURL(b)})`); }); };
  // the field: two crossed families of wave lines, cream at the composite cap (under labels at most #521C28)
  put("--ig-side", make(260, 420, (x) => {
    x.lineWidth = .7;
    for (let fam = 0; fam < 2; fam++) {
      x.strokeStyle = fam ? "rgba(236,190,196,.115)" : "rgba(245,226,212,.12)";
      for (let y0 = -14; y0 < 434; y0 += 7) { x.beginPath();
        for (let px = 0; px <= 260; px += 3) { const s = fam ? -1 : 1;
          const y = y0 + s * (3.1 * Math.sin(px * .0725 + y0 * .015 * 6.2832 / 6.3) + 1.3 * Math.sin(px * .181 - y0 * .03));
          px ? x.lineTo(px, y) : x.moveTo(px, y); }
        x.stroke(); }
    }
  }));
  // a rosette medallion low in the panel (free stone below the navigation; same cap)
  put("--ig-side-med", make(260, 260, (x) => {
    x.lineWidth = .7; const cx = 130, cy = 130;
    for (let fam = 0; fam < 2; fam++) for (let i = 0; i < 22; i++) { const r0 = 30 + i * 4.4; x.strokeStyle = fam ? "rgba(236,190,196,.12)" : "rgba(245,226,212,.125)"; x.beginPath();
      for (let a = 0; a <= 360; a++) { const t = a / 360 * Math.PI * 2;
        const r = r0 * (1 + (fam ? -.075 : .075) * Math.sin((fam ? 13 : 12) * t + i * .32)) + 2.2 * Math.sin(7 * t);
        const X = cx + r * Math.cos(t), Y = cy + r * Math.sin(t); a ? x.lineTo(X, Y) : x.moveTo(X, Y); }
      x.closePath(); x.stroke(); }
  }));
  // a vertical border ribbon beside the kinegram: interlaced sine lines in foil and cream (right of every label)
  put("--ig-vrib", make(10, 120, (x) => {
    x.lineWidth = .6;
    for (let i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? "rgba(233,215,155,.62)" : "rgba(245,226,212,.42)"; x.beginPath();
      for (let py = 0; py <= 120; py += 1) { const X = 5 + 3.9 * Math.sin(py / 120 * Math.PI * 2 * 5 + i * Math.PI / 3); py ? x.lineTo(X, py) : x.moveTo(X, py); }
      x.stroke(); }
  }));
  // the border ribbon under the crest: a narrow guilloche band in foil and cream
  put("--ig-ribbon", make(120, 9, (x) => {
    x.lineWidth = .6;
    for (let i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? "rgba(233,215,155,.75)" : "rgba(245,226,212,.5)"; x.beginPath();
      for (let px = 0; px <= 120; px += 1) { const y = 4.5 + 3.4 * Math.sin(px / 120 * Math.PI * 2 * 6 + i * Math.PI / 3); px ? x.lineTo(px, y) : x.moveTo(px, y); }
      x.stroke(); }
  }));
}

// ── the kinegram strip (canvas 2D): an arch and "PMO" flip with the viewing angle in thin-film colour ────────────────
function kinegram() {
  let key = "", A = null, B = null, P = null, tile = 30;
  const build = (w, h, dpr) => {
    tile = Math.round(34 * dpr);
    const mk = (paint) => { const c = document.createElement("canvas"); c.width = w; c.height = tile; const x = c.getContext("2d"); paint(x, w, tile); return c; };
    A = mk((x, W, T) => {   // a generic pointed arch (never the crest)
      const cx = W / 2, base = T * .86, hw = W * .3, top = T * .14;
      x.fillStyle = "#fff"; x.beginPath(); x.moveTo(cx - hw, base); x.lineTo(cx - hw, T * .48);
      x.quadraticCurveTo(cx - hw, T * .26, cx, top); x.quadraticCurveTo(cx + hw, T * .26, cx + hw, T * .48); x.lineTo(cx + hw, base); x.closePath(); x.fill();
      x.globalCompositeOperation = "destination-out"; x.beginPath(); const ih = hw * .45;
      x.moveTo(cx - ih, base); x.lineTo(cx - ih, T * .55); x.quadraticCurveTo(cx - ih, T * .42, cx, T * .34); x.quadraticCurveTo(cx + ih, T * .42, cx + ih, T * .55); x.lineTo(cx + ih, base); x.closePath(); x.fill();
    });
    B = mk((x, W, T) => {   // "PMO", stacked, as an outline
      x.strokeStyle = "#fff"; x.lineWidth = Math.max(1, W / 11); x.font = `700 ${Math.round(T * .3)}px monospace`; x.textAlign = "center"; x.textBaseline = "middle";
      ["P", "M", "O"].forEach((c, i) => x.strokeText(c, W / 2, T * (.2 + i * .3)));
    });
    P = document.createElement("canvas"); P.width = w; P.height = h; const px = P.getContext("2d");   // the printed, unfoiled pattern
    px.strokeStyle = "rgba(236,190,196,.55)"; px.lineWidth = Math.max(1, dpr * .6);
    for (let y = -w; y < h + w; y += Math.round(2.6 * dpr)) { px.beginPath(); px.moveTo(0, y); px.lineTo(w, y + w * .9); px.stroke(); }
  };
  return (ctx, f) => {
    const { w, h, dpr, u } = f; const k = `${w}x${h}`;
    if (k !== key) { key = k; build(w, h, dpr); }
    const [ang, share, rowY, rowA] = u.u_k, [spec, sweep, ph] = u.u_k2;
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    const top = Math.round(h * (1 - share));
    // one continuous strip of foil, top to bottom: thin-film colour whose hue follows the viewing angle; the part not yet
    // released is the same foil under an oxblood varnish that thins smoothly into the bare foil at the share (no seam)
    const g = ctx.createLinearGradient(0, 0, 0, h); const base = ang * 300 + spec * 360 + sweep * 220;
    for (let i = 0; i <= 12; i++) { const t = i / 12; const hue = (base + t * 520) % 360;
      g.addColorStop(t, `hsl(${hue.toFixed(0)}, ${f.calm ? 34 : 46}%, ${(70 + 9 * Math.sin(t * 11 + ph * 6.28)).toFixed(0)}%)`); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // the printed line pattern runs the whole length
    ctx.globalAlpha = .3; ctx.drawImage(P, 0, 0); ctx.globalAlpha = 1;
    if (top > 0) { const ramp = Math.max(90 * dpr, h * .2), v = ctx.createLinearGradient(0, 0, 0, h), k = (y) => Math.max(0, Math.min(1, y / h));
      v.addColorStop(0, "rgba(70,20,32,.74)"); v.addColorStop(k(top - ramp), "rgba(70,20,32,.66)");
      v.addColorStop(k(top - ramp * .45), "rgba(70,20,32,.4)"); v.addColorStop(k(top), "rgba(70,20,32,.12)"); v.addColorStop(k(top + ramp * .35), "rgba(70,20,32,0)"); v.addColorStop(1, "rgba(70,20,32,0)");
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h); }
    // the two images flip with the angle: a crossfade per tile, shown as a complementary colour (difference), all the way
    ctx.globalCompositeOperation = "difference";
    for (let y = 0; y < h; y += tile) { const hh = Math.min(tile, h - y); if (hh <= 0) continue;
      const wA = .5 + .5 * Math.sin((ang * 2 + y / h * 2.2 + ph) * Math.PI * 2 + sweep * 9); const s = wA * wA * (3 - 2 * wA);
      const a = y + tile < top ? .42 : .58;
      ctx.globalAlpha = a * s; ctx.drawImage(A, 0, 0, w, hh, 0, y, w, hh); ctx.globalAlpha = a * (1 - s); ctx.drawImage(B, 0, 0, w, hh, 0, y, w, hh); }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    // a silver sheen that slides along the foil with the viewing angle
    if (h - top > 4) { const sy = top + (h - top) * ((ang * 1.7 + sweep) % 1), sg = ctx.createLinearGradient(0, sy - 60 * dpr, 0, sy + 60 * dpr);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(.5, "rgba(255,255,255,.42)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg; ctx.fillRect(0, Math.max(top, sy - 60 * dpr), w, 120 * dpr); }
    // at rest a glint climbs the whole strip every 5 s (the strip catching the light)
    if (!f.calm) { const gp = (f.t % 5) / 1.6; if (gp < 1) { const gy = h * (1 - gp), gg = ctx.createLinearGradient(0, gy - 50 * dpr, 0, gy + 50 * dpr);
      gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(.5, `rgba(255,246,222,${(.7 * Math.sin(Math.PI * gp)).toFixed(2)})`); gg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gg; ctx.fillRect(0, gy - 50 * dpr, w, 100 * dpr); ctx.globalCompositeOperation = "source-over"; } }
    // a flash at the height of the row under the hand
    if (rowA > .01) { const ry = rowY * dpr, rg = ctx.createLinearGradient(0, ry - 40 * dpr, 0, ry + 40 * dpr);
      rg.addColorStop(0, "rgba(255,255,255,0)"); rg.addColorStop(.5, `rgba(255,250,235,${(.85 * rowA).toFixed(2)})`); rg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = rg; ctx.fillRect(0, ry - 40 * dpr, w, 80 * dpr); ctx.globalCompositeOperation = "source-over"; }
  };
}

// ── the world: measurement, data, light, loupe, clocks, the moment ───────────────────────────────────────────────────
function world(o, { PAGE }) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  const Z = [0, 0, 0, 0];
  const S = {
    cards: [], pads: [], spads: [], hero: null, stage: null, side: Z, mast: Z, st: new Map(), lastF: -1, vals: null,
    ptr: { x: -1, y: -1, t: -1e9 }, touch: { x: 0, y: 0, t: -1e9 }, L: null, loupe: 0,
    share: .5, shareT: .5, shareCss: -1, sweep: { t0: -1e9 }, row: { y: -1, t: -1e9 },
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 }, wm: [0, 0, 0, -1e4],
  };
  const KEY = "pmo-v2-moment-folio";
  let done = false; try { done = !!sessionStorage.getItem(KEY); } catch {}
  if (done || window.__PMO_SIM__) S.moment.state = "done";

  // ── data: the share of DF released (budget_consumed of df_recommended_total) ──
  const take = (d) => {
    if (!d) return;
    const v = d.releasedShare != null ? +d.releasedShare : (+d.df_recommended_total > 0 ? (+d.budget_consumed || 0) / +d.df_recommended_total : NaN);
    if (isFinite(v)) S.shareT = Math.max(0, Math.min(1, v));
    if (calm()) { S.share = S.shareT; setShare(); }
  };
  // (the CSS copy is written once per new value, never per frame: a custom property on html restyles the whole page)
  const setShare = () => { if (Math.abs(S.shareT - S.shareCss) > .002) { S.shareCss = S.shareT; html.style.setProperty("--ig-share", S.shareT.toFixed(3)); } };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__ig) {
      const tap = function (input) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__ig = true; window.fetch = tap;
    }
  } catch {}

  // ── measurement (layout reads only here; scheduled, never per frame) ──
  const SURFACES = ["rgb(252, 251, 246)", "rgb(255, 255, 255)", "rgb(241, 238, 228)"];
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  let scCache = new WeakMap();
  const scrollerOf = (el) => {
    if (scCache.has(el)) return scCache.get(el);
    let sc = null;
    for (let e = el.parentElement; e && e !== DOC.body; e = e.parentElement) {
      const oy = getComputedStyle(e).overflowY; if ((oy === "auto" || oy === "scroll") && e.scrollHeight > e.clientHeight + 2) { sc = e; break; } }
    scCache.set(el, sc); return sc;
  };
  const stOf = (sc) => (sc ? (S.st.has(sc) ? S.st.get(sc) : sc.scrollTop) : 0);
  const rec = (el, r) => { const sc = scrollerOf(el); const st = sc ? sc.scrollTop : 0; if (sc) S.st.set(sc, st); return { el, x: r.left, y: r.top, w: r.width, h: r.height, sc, st0: st }; };
  const textBox = (el) => {
    if (!el) return null;
    let l = 1e9, t = 1e9, rr = -1e9, b = -1e9;
    const tw = DOC.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rg = DOC.createRange(); let n;
    while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (!r.width) continue;
      l = Math.min(l, r.left); t = Math.min(t, r.top); rr = Math.max(rr, r.right); b = Math.max(b, r.bottom); }
    for (const d of el.querySelectorAll("svg, [class*='dot']")) { const r = d.getBoundingClientRect(); if (r.width && r.width < 40) { l = Math.min(l, r.left); t = Math.min(t, r.top); b = Math.max(b, r.bottom); } }
    return rr > l ? { left: l, top: t, width: rr - l, height: b - t } : null;
  };
  const clusters = (el, n) => {
    const boxes = [];
    const tw = DOC.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rg = DOC.createRange(); let nd;
    while ((nd = tw.nextNode())) { if (!nd.nodeValue.trim()) continue; rg.selectNodeContents(nd); const r = rg.getBoundingClientRect(); if (r.width) boxes.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); }
    for (const b of el.querySelectorAll("button, svg, input, span[style*='border-radius']")) { const r = b.getBoundingClientRect(); if (r.width && r.width < 400) boxes.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); }
    const gap = (a, b) => Math.max(0, Math.max(a.l, b.l) - Math.min(a.r, b.r)) + Math.max(0, Math.max(a.t, b.t) - Math.min(a.b, b.b)) * 1.6;
    const join = (a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) });
    let merged = true;
    while (merged) { merged = false;
      for (let i = 0; i < boxes.length && !merged; i++) for (let j = i + 1; j < boxes.length; j++) if (gap(boxes[i], boxes[j]) < 40) { boxes[i] = join(boxes[i], boxes[j]); boxes.splice(j, 1); merged = true; break; } }
    while (boxes.length > n) { let bi = 0, bj = 1, bg = 1e9;
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const g = gap(boxes[i], boxes[j]); if (g < bg) { bg = g; bi = i; bj = j; } }
      boxes[bi] = join(boxes[bi], boxes[bj]); boxes.splice(bj, 1); }
    return boxes.map((b) => ({ left: b.l, top: b.t, width: b.r - b.l, height: b.b - b.t }));
  };
  // the theme's own nodes: the kinegram host in the sidebar, the microtext in the header's art layer
  const ensureNodes = () => {
    const side = DOC.querySelector("[data-sidebar]");
    if (side && !side.querySelector(":scope > [data-ig-kine]")) { const k = DOC.createElement("div"); k.setAttribute("data-ig-kine", ""); k.setAttribute("aria-hidden", "true"); side.appendChild(k); }
    const scan = DOC.querySelector('[data-tour="hero"] > .pmo-scan');
    // phones: the engraving gets its own host, the framed vignette only (so it renders at full device resolution)
  };
  // ── the vector engraving (see the art section above): built on scan, rebuilt only when a size or text block moves ──
  const TILES = [latticeTile(0, coarse), latticeTile(1, coarse)];
  function syncArt(host, mode, padsAbs) {
    if (!host) return null;
    const hr = host.getBoundingClientRect(); if (!hr.width || !hr.height) return null;
    const phone = mode === "hero" && hr.width < 720;
    const W = Math.round(hr.width), H = phone ? 172 : Math.round(hr.height);
    const rel = phone ? [] : padsAbs.map((p) => [p.x - hr.left, p.y - hr.top, p.w, p.h]).filter((r) => r[2] > 1 && r[3] > 1);
    // the medallion sits in the widest gap between the text blocks (phones: at the band's right)
    let med = null, gap = null;
    if (phone) { const D = 134; med = [W - 27 - D / 2, H / 2 + 10, D]; gap = [26, W - 31 - D - 6]; }
    else {
      const xs = rel.map((r) => [r[0] - 6, r[0] + r[2] + 6]).sort((a, b) => a[0] - b[0]);
      let best = 0; for (let i = 0; i + 1 < xs.length; i++) { const g = xs[i + 1][0] - xs[i][1]; if (g > best) { best = g; gap = [xs[i][1], xs[i + 1][0]]; } }
      if (gap) { const D = Math.floor(Math.min(gap[1] - gap[0] - 8, H - (mode === "hero" ? 34 : 22), mode === "hero" ? 168 : 150));
        if (D >= 64) med = [(gap[0] + gap[1]) / 2, H / 2, D]; }
    }
    const key = [mode, W, H, phone ? 1 : 0, ...rel.flat().map(Math.round), med ? med.map(Math.round).join(":") : "-"].join(",");
    let el = host.querySelector(":scope > [data-ig-art]");
    if (el && el.__key === key) return el;
    if (!el) { el = DOC.createElement("div"); el.setAttribute("data-ig-art", mode); el.setAttribute("aria-hidden", "true"); host.insertBefore(el, host.firstChild); }
    el.__key = key; el.style.width = W + "px"; el.style.height = H + "px"; el.style.setProperty("--w", W + "px");
    // the frame (a braided rope inside the edge) and, across a wide gap, a guilloche bar running behind the medallion
    const ins = phone ? 11 : mode === "hero" ? 13 : 7, fr = braid(ins, ins, W - 2 * ins, H - 2 * ins, phone ? 7 : 6, phone ? 3.1 : 2.9, phone ? 11 : 12);
    let bar = "";
    if (gap && gap[1] - gap[0] > (med ? med[2] + 90 : 120)) {
      const x0 = gap[0] + 6, x1 = gap[1] - 6, cy = med ? med[1] : H / 2, A = Math.min(phone ? 13 : 15, H * .16), lam = 46;
      const n = Math.round((x1 - x0) / 1.5);
      for (let i = 0; i < 6; i++) { const ph = i * Math.PI / 3;
        bar += poly(n, (u) => { const x = x0 + (x1 - x0) * u, env = Math.pow(Math.sin(Math.PI * u), .35);
          return [x, cy + A * env * Math.sin(2 * Math.PI * (x - x0) / lam + ph) * (1 + .18 * Math.sin(2 * Math.PI * (x - x0) / (lam * 5)))]; }); }
    }
    const sw = coarse ? .62 : .55;
    const chain = (x0, x1, cy, A, ph0, lam = 38, P = 228) => { let d = ""; const n = Math.round((x1 - x0) / 1.2);
      for (let i = 0; i < 6; i++) { const ph = ph0 + i * Math.PI / 3;
        d += poly(n, (u) => { const x = x0 + (x1 - x0) * u, env = P ? Math.min(1, Math.sin(Math.PI * u) * 6) * (.42 + .58 * Math.abs(Math.cos(Math.PI * (x - x0) / P))) : Math.pow(Math.sin(Math.PI * u), .7);
          return [x, cy + A * env * Math.sin(2 * Math.PI * (x - x0) / lam + ph)]; }); }
      return d; };
    let bands = "";
    if (phone) { const x1 = W - 27 - 134 - 10; bands += chain(ins + 14, x1, H / 2 + 10, 12, 0, 26, 0) + chain(ins + 14, x1, H - ins - 21, 5, 1.3, 20, 0); }
    if (mode === "hero" && !phone && rel.length) {
      const top = Math.min(...rel.map((r) => r[1])) - 9, bot = Math.max(...rel.map((r) => r[1] + r[3])) + 9;
      const tA = Math.min(9, (top - ins - 8) / 2 - 3), bA = Math.min(9, (H - ins - 8 - bot) / 2 - 3);
      if (tA > 4) bands += chain(ins + 22, W * .58, (ins + 5 + top) / 2, tA, 0);
      if (bA > 4) bands += chain(ins + 22, W - ins - 22, (bot + H - ins - 5) / 2, bA, 1.3);
    }
    let h = `<div class="ig-iris"></div><div class="ig-lat" style="background-image:${TILES[0]}"></div><div class="ig-lat ig-lat2" style="background-image:${TILES[1]}"></div>`;
    // the chains and the bar are printed in split-fountain ink (green, bronze, claret, blue across the note)
    const gid = "igirs" + mode, iris = `<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="${IK2}"/><stop offset=".38" stop-color="#7A5A1E"/><stop offset=".68" stop-color="${IKC}"/><stop offset="1" stop-color="${IK1}"/></linearGradient></defs>`;

    if (med) {   // an engraved sunburst round the medallion: fine rays fading out over half a radius
      const D = med[2], R1 = D * .5, R2 = D * (phone ? .74 : .82), nR = Math.round(D * 1.25), B = Math.ceil(R2 * 2 + 4), bc = B / 2;
      let rays = ""; for (let i = 0; i < nR; i++) { const a = i / nR * 2 * Math.PI, w = Math.sin(a * 6) * .04;
        rays += `M${f2(bc + R1 * Math.cos(a))} ${f2(bc + R1 * Math.sin(a))}L${f2(bc + R2 * Math.cos(a + w))} ${f2(bc + R2 * Math.sin(a + w))}`; }
      h += `<div class="ig-sun" style="left:${f2(med[0] - bc)}px;top:${f2(med[1] - bc)}px">${svgEl(B, B, `<defs><radialGradient id="igsun${mode}" gradientUnits="userSpaceOnUse" cx="${bc}" cy="${bc}" r="${f2(R2)}"><stop offset="${f2(R1 / R2)}" stop-color="${IK1}" stop-opacity=".74"/><stop offset="1" stop-color="${IK1}" stop-opacity="0"/></radialGradient></defs><path d="${rays}" fill="none" stroke="url(#igsun${mode})" stroke-width="${sw}"/>`)}</div>`; }
    const frH = svgEl(W, H, iris + `<path d="${fr}" fill="none" stroke="${IK1}" stroke-opacity=".9" stroke-width="${sw * 1.08}"/>` + (bar ? `<path d="${bar}" fill="none" stroke="url(#${gid})" stroke-opacity=".86" stroke-width="${sw * 1.08}"/>` : "") + (bands ? `<path d="${bands}" fill="none" stroke="url(#${gid})" stroke-opacity=".84" stroke-width="${sw * 1.08}"/>` : ""), "ig-fr");
    // optically variable ink: as the light passes, the engraved lines under it turn to foil (a moving window over a gold copy)
    const ovi = `<defs><linearGradient id="igovi${mode}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="#B07A1C"/><stop offset=".5" stop-color="#C4922E"/><stop offset="1" stop-color="#1F7A5E"/></linearGradient></defs>`;
    const shH = () => `<div class="ig-shine"><div class="ig-shine-in" style="width:${W}px;height:${H}px">` + medS + svgEl(W, H, ovi + `<g fill="none" stroke="url(#igovi${mode})" stroke-width="${sw * 1.45}" stroke-opacity=".92"><path d="${fr}"/>` + (bar ? `<path d="${bar}"/>` : "") + (bands ? `<path d="${bands}"/>` : "") + `</g>`) + `</div></div>`;
    let medH = "", medS = "";
    if (med) { const m = medallion(med[2], coarse);
      // the turning rosette, in foil, for the light's window (same animation, so it stays in step with the ink copy)
      medS = `<div style="position:absolute;left:${f2(med[0] - med[2] / 2)}px;top:${f2(med[1] - med[2] / 2)}px;width:${med[2]}px;height:${med[2]}px"><div class="ig-rot ig-ra">${m.rotA.replace(`stroke="${IK2}"`, 'stroke="#B8862A"')}</div></div>`;
      medH = `<div class="ig-med" style="left:${f2(med[0] - med[2] / 2)}px;top:${f2(med[1] - med[2] / 2)}px;width:${med[2]}px;height:${med[2]}px">${m.base}${m.holo}${m.coreS}<div class="ig-rot ig-ra">${m.rotA}</div><div class="ig-rot ig-rc">${m.rotB}</div></div>`; }
    // desktop header: held to the light (a watermark appears where the medallion was), the raking light and the loupe
    if (mode === "hero" && !phone) {
      if (med) { const D = med[2], aw = D * .36, ah = D * .7, x0 = D / 2 - aw / 2, y1 = D / 2 + ah * .48, y0 = y1 - ah;
        const arch = (k) => { const w = aw * k, x = D / 2 - w / 2, top = y1 - ah * k, sh = ah * k * .38;
          return `M${f2(x)} ${f2(y1)} L${f2(x)} ${f2(top + sh)} Q${f2(x)} ${f2(top + sh * .28)} ${f2(D / 2)} ${f2(top)} Q${f2(x + w)} ${f2(top + sh * .28)} ${f2(x + w)} ${f2(top + sh)} L${f2(x + w)} ${f2(y1)} Z`; };
        h += `<div class="ig-wm" style="left:${f2(med[0] - D / 2)}px;top:${f2(med[1] - D / 2)}px;width:${D}px;height:${D}px">${svgEl(D, D,
          `<defs><radialGradient id="igwmg" cx=".5" cy=".6" r=".55"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></radialGradient>` +
          `<radialGradient id="igwmh" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#FFFDF4" stop-opacity=".92"/><stop offset="1" stop-color="#FFFDF4" stop-opacity="0"/></radialGradient>` +
          `<filter id="igwmf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(D * .012)}"/></filter></defs>` +
          `<circle cx="${D / 2}" cy="${D / 2}" r="${f2(D * .5)}" fill="url(#igwmh)"/>` +
          `<g filter="url(#igwmf)"><path d="${arch(1.06)}" fill="${IK1}" fill-opacity=".07"/><path d="${arch(1)}" fill="#C9C2AE" fill-opacity=".34"/><path d="${arch(.72)}" fill="url(#igwmg)"/></g>`)}</div>`; void x0; void y0; }
      h += `<div class="ig-glow"></div>`;
    }
    h += `<div class="ig-plates">`;
    for (const r of rel) h += `<div class="ig-plate" style="left:${f2(r[0] - 12)}px;top:${f2(r[1] - 9)}px;width:${f2(r[2] + 24)}px;height:${f2(r[3] + 18)}px"></div>`;
    h += `</div>` + frH + medH + shH();   // the frame and the chains print over the plates (they never cross a text block)
    // the note tilted under a lamp: one wide, soft thin-film sheen drifts across the whole note (plates and medallion
    // included, as one sheet), and a narrower warm light follows it every 11 s
    h += `<div class="ig-pass"><i></i><b></b></div>`;
    // a clean margin of paper outside the frame (the lattice, the tint and the sheen stop at the rope, as on a printed note)
    h += `<div class="ig-mg" style="box-shadow: inset 0 0 0 ${Math.max(2, ins - 4.6)}px #FAF8F1, inset 0 0 2px ${Math.max(2, ins - 4.6)}px rgba(250,248,241,.7)"></div>`;
    el.innerHTML = h;
    if (mode === "hero" && !phone && !coarse) {   // the loupe: the same engraving, magnified 2.2x inside a lens that follows the hand
      const lens = DOC.createElement("div"); lens.className = "ig-lens";
      const inn = DOC.createElement("div"); inn.className = "ig-lens-in"; inn.style.width = W + "px"; inn.style.height = H + "px";
      for (const n of el.querySelectorAll(":scope > .ig-iris, :scope > .ig-lat:not(.ig-lat2), :scope > .ig-fr, :scope > .ig-sun, :scope > .ig-med")) inn.appendChild(n.cloneNode(true));
      const mt = DOC.createElement("div"); mt.className = "ig-lat ig-mt"; inn.insertBefore(mt, inn.children[2] || null);   // the second family, seen close up, is microtext
      for (const t of inn.querySelectorAll("[id]")) t.removeAttribute("id");
      for (const t of inn.querySelectorAll("textPath")) t.setAttribute("href", "#" + el.querySelector(".ig-med path[id]").id);
      // the cartouches stay where they are inside the lens (not magnified), so a figure never sits on magnified lines
      const pl = DOC.createElement("div"); pl.className = "ig-lens-in"; pl.style.width = W + "px"; pl.style.height = H + "px";
      for (const n of el.querySelectorAll(":scope > .ig-plates > .ig-plate")) pl.appendChild(n.cloneNode(true));
      lens.appendChild(inn); lens.appendChild(pl); el.appendChild(lens); el.__lensPl = pl;
      el.__lens = lens; el.__lensIn = inn; el.__glow = el.querySelector(".ig-glow"); el.__lp = "";
    }
    return el;
  }
  function scan() {
    scCache = new WeakMap();
    const t0 = now(); S.nScan = (S.nScan || 0) + 1; S.scanAt = t0;
    ensureNodes();
    const vh = innerHeight, vw = innerWidth;
    const side = DOC.querySelector("[data-sidebar]");
    if (side) { const r = side.getBoundingClientRect(); const vis = r.right > 4 && r.left < vw - 4 && r.width > 40;
      S.side = vis ? [r.left, r.top, r.width, r.height] : Z;
      const rows = side.querySelectorAll("[data-nav]"), acct = side.querySelector('[data-tour="account-tools"]');
      if (vis && rows.length) { const last = rows[rows.length - 1].getBoundingClientRect(), ar = acct && acct.getBoundingClientRect();
        const free = (ar && ar.height ? ar.top : r.bottom) - last.bottom; side.style.setProperty("--ig-free", Math.round(free) + "px"); }
    } else S.side = Z;
    const top = DOC.querySelector("[data-topbar]"); const tr = top && top.getBoundingClientRect();
    S.mast = tr && tr.height && tr.width > 100 ? [tr.left, tr.top, tr.width, tr.height] : Z;
    // the dashboard header and its four text blocks
    S.hero = null; S.pads = [];
    const hero = DOC.querySelector('[data-tour="hero"]');
    if (hero) { const hr = hero.getBoundingClientRect();
      if (hr.height && hr.bottom > -40 && hr.top < vh + 40) {
        S.hero = rec(hero, hr);
        const v = hero.querySelector(".pmo-verdict"), vb = v && v.closest('[data-tour="hero"] > div');
        const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot = DOC.querySelector('[data-tour="hero-total"]');
        const blocks = [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot];
        if (hr.width < 720) { const boxes = blocks.map(textBox).filter(Boolean);
          if (boxes.length) { const t = Math.min(...boxes.map((x) => x.top)), bt = Math.max(...boxes.map((x) => x.top + x.height));
            S.pads.push(rec(hero, { left: hr.left + 10, top: t - 4, width: hr.width - 20, height: bt - t + 8 })); }
        } else for (const b of blocks) { const tb = textBox(b); if (tb) S.pads.push(rec(b, tb)); }
        // the watermark and the thread: in the widest gap between the figure blocks (the right half)
        const ps = S.pads.map((p) => [p.x, p.x + p.w]).sort((a, b) => a[0] - b[0]);
        let bx = hr.left + hr.width * .7, best = -1;
        for (let i = 0; i + 1 < ps.length; i++) { const g = ps[i + 1][0] - ps[i][1], c = (ps[i][1] + ps[i + 1][0]) / 2; if (g > best) { best = g; bx = c; } }
        S.wmLocal = [bx - hr.left, hr.height - 8, Math.min(hr.height * .86, 150), bx - hr.left - Math.min(hr.height * .86, 150) * .34];
      } }
    // the stage elsewhere: the Projects strip or a project header
    S.stage = null; S.spads = [];
    const strip = DOC.querySelector('[data-tour="projects-hero"]'), ph = DOC.querySelector('[data-tour="detail-hero"]');
    const stEl = !hero && (strip || (ph && ph.parentElement));
    if (stEl) { const r = stEl.getBoundingClientRect();
      if (r.height && r.bottom > -40 && r.top < vh + 40) { S.stage = rec(stEl, r); for (const tb of clusters(stEl, 4)) S.spads.push(rec(stEl, tb)); } }
    S.art = S.hero ? syncArt(DOC.querySelector('[data-tour="hero"] > .pmo-scan'), "hero", S.pads) : null;
    S.stageArt = S.stage ? syncArt(S.stage.el, "stage", S.spads) : null;
    // surfaces: the named cards plus every solid panel painted with a surface colour inside the page
    const set = new Set(DOC.querySelectorAll(FIXED_CARDS));
    const page = DOC.querySelector(".pmo-page");
    if (page) for (const el of page.querySelectorAll("div")) { const bg = el.style.background || el.style.backgroundColor; if (!bg) continue;
      if (SURFACES.some((c) => bg.indexOf(c) >= 0)) set.add(el); }
    const list = [];
    for (const el of set) {
      if (el.closest('[role="tooltip"], [role="dialog"], [data-sidebar], #pmo-bottom-tabs, [data-tour="hero"], [data-tour="projects-hero"]')) continue;
      if (el.matches("table, .pmo-scroll")) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 70 || r.height < 34) continue;
      if (r.bottom < -vh * .6 || r.top > vh * 1.6 || r.right < 0 || r.left > vw) continue;
      list.push(rec(el, r));
    }
    const out = list.filter((a) => !list.some((b) => b !== a && b.el.contains(a.el)));
    out.sort((a, b) => dist(a) - dist(b));
    S.cards = out.slice(0, N_CARDS);
    observe();
    if (S.onScan) S.onScan();
    S.scanMs = (S.scanMs || 0) + now() - t0;
  }
  const dist = (c) => { const y = c.y, h = c.h, vh = innerHeight; return y + h < 0 ? -(y + h) : y > vh ? y - vh : 0; };
  let scanT = 0, scanRaf = 0;
  const scanSoon = (ms = 200) => { if (scanT && ms > 60) return; clearTimeout(scanT); scanT = setTimeout(() => { scanT = 0; if (!scanRaf) scanRaf = requestAnimationFrame(() => { scanRaf = 0; scan(); }); }, ms); };
  let ro = null; const watched = new Set();
  function observe() {
    if (!("ResizeObserver" in window)) return;
    if (!ro) ro = new ResizeObserver(() => scanSoon(120));
    const want = new Set(S.cards.map((c) => c.el)); if (S.hero) want.add(S.hero.el); if (S.stage) want.add(S.stage.el);
    const side = DOC.querySelector("[data-sidebar]"); if (side) want.add(side);
    for (const el of watched) if (!want.has(el)) { ro.unobserve(el); watched.delete(el); }
    for (const el of want) if (!watched.has(el)) { ro.observe(el); watched.add(el); }
  }
  new MutationObserver((list) => {
    for (const m of list) { for (const n of m.addedNodes) if (n.nodeType === 1 && !(n.matches && n.matches("[data-ig-kine], [data-ig-sheen], [data-ig-art], [data-v2-micro], canvas"))) { scanSoon(160); return; }
      for (const n of m.removedNodes) if (n.nodeType === 1) { scanSoon(160); return; } }
  }).observe(DOC.body, { childList: true, subtree: true });
  addEventListener("resize", () => scanSoon(150), { passive: true });
  let lastScan = 0, lastScrollY = 0;
  DOC.addEventListener("scroll", (e) => {
    const t = e.target, el = t && t.nodeType === 1 ? t : null; if (!el) return;
    S.st.set(el, el.scrollTop); lastScrollY = el.scrollTop;
    if (now() - lastScan > 700) { lastScan = now(); scanSoon(260); }
  }, { passive: true, capture: true });

  // ── the moire sweep: a linear 1.4 s phase shift across the engraving and the strip on a page or tab change ──
  let lastPath = "";
  const sweep = () => { if (now() - S.sweep.t0 < 600) return; S.sweep.t0 = now(); scanSoon(60); setTimeout(() => scanSoon(0), 1150); };
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.attributeName === "data-enter-kind" && html.hasAttribute("data-enter")) { sweep(); break; }
      if (m.attributeName === "data-enter" && html.hasAttribute("data-enter")) { sweep(); break; }
    }
  }).observe(html, { attributes: true, attributeFilter: ["data-enter", "data-enter-kind"] });
  setInterval(() => { const a = DOC.querySelector('[data-nav][aria-current="page"]'), k = a ? a.getAttribute("data-nav") : ""; if (k !== lastPath) { if (lastPath) sweep(); lastPath = k; } }, 300);

  // ── pointer: the raking light follows it (fine pointers); the loupe reads the same raw signal as the microtext ──
  if (!coarse) {
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; S.ptr.x = e.clientX; S.ptr.y = e.clientY; S.ptr.t = now(); }, { passive: true });
    DOC.addEventListener("pointerleave", () => { S.ptr.t = -1e9; }, { passive: true });
    addEventListener("blur", () => { S.ptr.t = -1e9; });
    // the kinegram flashes at the height of the nav row under the hand
    DOC.addEventListener("pointerover", (e) => {
      const row = e.target && e.target.closest && e.target.closest("[data-sidebar] [data-nav]"); const sb = row && row.closest("[data-sidebar]");
      if (row && sb) { const a = row.getBoundingClientRect(), b = sb.getBoundingClientRect(); S.row = { y: a.top - b.top + a.height / 2, t: now() }; }
    }, { passive: true });
  } else {
    addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) S.touch = { x: t.clientX, y: t.clientY, t: now() }; }, { passive: true });
  }

  // ── the moment: Held to the Light ──
  const resolve = () => { const M = S.moment; if (M.state !== "run") return; M.state = "stop"; M.stopAt = now(); M.from = momentP(); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, resolve, { passive: true });
  const momentP = () => { const M = S.moment; if (M.state === "run") return Math.min(1, (now() - M.t0) / 3000); if (M.state === "stop") return Math.min(1, M.from + (1 - M.from) * (now() - M.stopAt) / 300); return M.state === "done" ? 1 : 0; };
  const finish = () => { const M = S.moment; if (M.state === "done") return; M.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} setTimeout(() => html.removeAttribute("data-ig-sweep"), 900); };

  // ── per frame: everything the shaders read, computed once a frame from cached rects (no layout) ──
  const cur = (c) => (c && c.el.isConnected ? [c.x, c.y - (stOf(c.sc) - c.st0), c.w, c.h] : Z);
  let lastT = now(), microX = null, microY = null;
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
  function frame() {
    const t = now(); if (S.vals && t - S.lastF < 6) return S.vals; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; S.lastF = t;
    const still = calm();
    const sec = still ? 0 : (t - T0) / 1000;
    if (S.scanAt == null) scan();
    const hero = cur(S.hero), stage = S.hero ? hero : cur(S.stage);
    const W = innerWidth, Hh = innerHeight;
    // the moment starts the first time the engraving is live while the dashboard header is on screen
    const M = S.moment;
    if (M.state === "wait") {
      if (still) M.state = "done";
      else if (S.art && hero[2] > 1 && hero[1] < Hh && hero[1] + hero[3] > 0) { M.state = "run"; M.t0 = t; }
    }
    const mp = momentP();
    if ((M.state === "run" || M.state === "stop") && mp >= 1) finish();
    if (M.state === "run" && !M.held) { M.held = true; html.setAttribute("data-ig-held", ""); setTimeout(() => html.removeAttribute("data-ig-held"), 3300); }
    if (M.state === "run" && !M.swept && t - M.t0 > 2000) { M.swept = true; html.setAttribute("data-ig-sweep", ""); }
    const mt = M.state === "done" || M.state === "wait" ? 9 : mp * 3;                  // seconds into the moment
    const back = mt < 2 ? Math.sin(Math.PI * mt / 2) : 0;                               // the backlight rises and passes (0-2 s)
    const wmk = mt < 2.4 ? Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, mt / 2.4))), .8) : 0;
    const spec = mt < 1.8 ? mt / 1.8 : 0;                                                // the kinegram runs through the spectrum once
    // data: the foil eases over 4 s
    S.share += (S.shareT - S.share) * (still ? 1 : 1 - Math.exp(-dt / 1.3)); setShare();
    // the raking light: at the pointer (fine), a touch (600 ms) or the scroll position (phones), else a slow drift
    let tx, ty, reach = 340;
    const ptrOn = !coarse && t - S.ptr.t < 4000;
    if (still) { tx = (stage[2] > 1 ? stage[0] : 0) - 120; ty = (stage[2] > 1 ? stage[1] : 0) - 160; reach = 900; }
    else if (coarse) {
      const sy = lastScrollY; tx = W * (.5 + .44 * Math.sin(sy * .009 + sec * .05)); ty = (hero[2] > 1 ? hero[1] + 40 : Hh * .2) + 40 * Math.cos(sy * .006);
      const tk = Math.max(0, 1 - (t - S.touch.t) / 600); if (tk > 0) { tx += (S.touch.x - tx) * tk; ty += (S.touch.y - ty) * tk; }
    } else if (ptrOn) { tx = S.ptr.x; ty = S.ptr.y; }
    else { const a = sec / 15 * 6.2832, b = sec / 21 * 6.2832; const st = stage[2] > 1 ? stage : [W * .2, 80, W * .7, 140];
      tx = st[0] + st[2] * (.6 + .32 * Math.sin(a)); ty = st[1] + st[3] * (.35 + .55 * Math.sin(b + 1)); }
    if (!S.L || still) S.L = [tx, ty]; else { const k = 1 - Math.exp(-dt / (ptrOn ? .12 : .5)); S.L[0] += (tx - S.L[0]) * k; S.L[1] += (ty - S.L[1]) * k; }
    // the loupe: over the header, fine pointers only
    const over = ptrOn && hero[2] > 1 && S.ptr.x > hero[0] && S.ptr.x < hero[0] + hero[2] && S.ptr.y > hero[1] && S.ptr.y < hero[1] + hero[3];
    S.loupe = Math.max(0, Math.min(1, S.loupe + (over && !still ? dt : -dt) / .2));
    // the vector loupe and the raking light (transforms only; written when they change)
    const A = S.art;
    if (A && A.__lens) {
      const lx = S.ptr.x - hero[0] - 1, ly = S.ptr.y - hero[1] - 1;
      let onText = false; for (const pr of S.pads) { const r = cur(pr); if (S.ptr.x > r[0] - 16 && S.ptr.x < r[0] + r[2] + 16 && S.ptr.y > r[1] - 12 && S.ptr.y < r[1] + r[3] + 12) { onText = true; break; } }
      const lo = over && !still && !onText ? 1 : 0, go = over && !still ? 1 : 0;
      const key = `${Math.round(lx)},${Math.round(ly)},${lo},${go}`;
      if (key !== A.__lp) { A.__lp = key;
        A.__lens.style.transform = `translate(${f2(lx - 92)}px, ${f2(ly - 92)}px)`; A.__lens.style.opacity = lo;
        A.__lensIn.style.transform = `translate(${f2(92 - lx * 2.2)}px, ${f2(92 - ly * 2.2)}px) scale(2.2)`;
        A.__lensPl.style.transform = `translate(${f2(92 - lx)}px, ${f2(92 - ly)}px)`;
        if (A.__glow) { A.__glow.style.transform = `translate(${f2(lx)}px, ${f2(ly)}px)`; A.__glow.style.opacity = go; } }
    }
    // the holographic heart turns with the hand's angle round the medallion (fine pointers) or with the scroll (phones)
    const HA = S.art || S.stageArt;
    if (HA && !still) {
      if (!HA.__holo || HA.__holoKey !== HA.__key) { HA.__holoKey = HA.__key; HA.__holo = [...HA.querySelectorAll(".ig-holo-a")]; const m = HA.querySelector(":scope > .ig-med"); HA.__mc = m ? [m.offsetLeft + m.offsetWidth / 2, m.offsetTop + m.offsetHeight / 2] : null; }
      const box = S.art ? hero : stage;
      let deg = 0;
      if (!coarse && ptrOn && HA.__mc && box[2] > 1) { const dx = S.ptr.x - (box[0] + HA.__mc[0]), dy = S.ptr.y - (box[1] + HA.__mc[1]); deg = Math.atan2(dy, dx) * 57.3 * 1.6 + Math.hypot(dx, dy) * .25; }
      else if (coarse) deg = lastScrollY * .45 + Math.max(0, 1 - (t - S.touch.t) / 900) * 90;
      S.holoD = S.holoD == null ? deg : S.holoD + (deg - S.holoD) * (1 - Math.exp(-dt / .25));
      const dk = Math.round(S.holoD);
      if (dk !== HA.__hd) { HA.__hd = dk; for (const e of HA.__holo) e.style.transform = `rotate(${dk}deg)`; }
    }
    if (S.micro && S.hero) {
      const lx = Math.round(S.ptr.x - hero[0] - 1 - hero[2] / 2), ly = Math.round(S.ptr.y - hero[1] - 1);
      if (lx !== microX || ly !== microY) { microX = lx; microY = ly; S.micro.style.setProperty("--lx", lx + "px"); S.micro.style.setProperty("--ly", ly + "px"); }
      if (S.padMaskFor !== S.nScan) { S.padMaskFor = S.nScan;   // the microtext never sits under a figure: the lens minus every text block
        const ox = hero[0] + 1 + hero[2] / 2, oy = hero[1] + 1, pr = S.pads.map(cur).filter((r) => r[2] > 1);
        const lens = "radial-gradient(circle 106px at var(--lx, -999px) var(--ly, -999px), #000 60%, transparent 100%)", blk = "linear-gradient(#000, #000)";
        const st = S.micro.style, L = (a) => [...a].join(", ");
        st.webkitMaskImage = st.maskImage = L([lens, ...pr.map(() => blk)]);
        st.webkitMaskPosition = st.maskPosition = L(["0 0", ...pr.map((r) => `${Math.round(r[0] - ox - 8)}px ${Math.round(r[1] - oy - 8)}px`)]);
        st.webkitMaskSize = st.maskSize = L(["100% 100%", ...pr.map((r) => `${Math.round(r[2] + 16)}px ${Math.round(r[3] + 16)}px`)]);
        st.webkitMaskRepeat = st.maskRepeat = L(["no-repeat", ...pr.map(() => "no-repeat")]);
        st.maskComposite = L(["subtract", ...pr.map(() => "add")]); }
      const on = S.loupe > .05; if (on !== S.loupeOn) { S.loupeOn = on; on ? html.setAttribute("data-ig-loupe", "") : html.removeAttribute("data-ig-loupe"); }
    }
    // the moire sweep
    const age = (t - S.sweep.t0) / 1000, sw = still || age > 1.4 ? 0 : 1;
    const sx = stage[2] > 1 ? stage[0] - 200 + (stage[2] + 400) * ease(age / 1.4) : -1e4;
    // the rosette: its centre beyond the stage's bottom-right corner
    const dprI = Math.min(devicePixelRatio || 1, 2);
    let rc, env;
    if (stage[2] > 1) {
      const phone = stage[2] < 720 && S.hero;
      if (phone) { const sb = stage[1] + 214; rc = [stage[0] + stage[2] * .66, stage[1] + 118, 0, 0];   // phones: a whole medallion in the framed vignette
        env = [14, 330, sb, .92]; }
      else { rc = [stage[0] + stage[2] + 130, stage[1] + stage[3] + 250, 0, 0];
        env = [Math.hypot(130, 250) + 10, Math.hypot(stage[2] + 130, stage[3] + 250), 0, S.hero ? .9 : .78]; }
    } else { rc = [0, 0, 0, 0]; env = [0, 0, 0, 0]; }
    const wl = S.wmLocal || [0, 0, 0, -1e4];
    // the passing light: every 11 s a soft band crosses the viewport diagonally in 4.2 s (linear, like a banknote tilted
    // under a lamp); on a page change it passes at once; reduced motion: none
    let shx = -1e4, shz = 0;
    if (!still) { const per = 11, run = 4.2; let u = ((sec + 3) % per) / run; const pa = (t - S.sweep.t0) / 1000;
      if (pa >= 0 && pa < 1.6) u = pa / 1.6;
      if (u < 1) { const lo = -420, hi = W * .944 + 420; shx = lo + (hi - lo) * u; shz = Math.sin(Math.PI * u) * .9 + .1; } }
    S.vals = {
      sh: [shx, coarse ? 90 : 130, shz, still ? 1.3 : sec * .085 + 1.3],
      ph: [sec * .02 + 1.3, sec / 40, sx, sw * 2.6 * Math.sin(Math.PI * ease(age / 1.4))],
      L: [S.L[0], S.L[1], still ? .9 : 1, reach],
      m: [back, wmk, S.share, S.loupe],
      raw: [S.ptr.x, S.ptr.y, 110, 2.2],
      st: stage, hero, rc, env, dprI,
      wm: S.hero ? [hero[0] + 1 + wl[0], hero[1] + 1 + wl[1], wl[2], hero[0] + 1 + wl[3]] : [0, 0, 0, -1e4],
      k: [ (ptrOn ? S.ptr.y / Hh : .5 + .25 * Math.sin(sec / 9)) + sec * .01, S.share, S.row.y, still ? 0 : Math.max(0, 1 - (t - S.row.t) / 700) ],
      k2: [spec, sw ? ease(age / 1.4) : 0, sec / 30 % 1],
    };
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  // line spacing and width follow each layer's own resolution (spacing >= 4 internal px, width >= 1.25 internal px)
  const rcFor = (phoneK) => () => { const f = frame(); return [f.rc[0], f.rc[1], phoneK ? 6.6 : 5.2, f.dprI]; };
  const pads = (arr) => { const u = {}; for (let i = 0; i < N_PADS; i++) u["u_p" + i] = () => (frame(), cur(arr()[i])); return u; };
  const common = { u_ph: v("ph"), u_L: v("L"), u_m: v("m"), u_st: v("st"), u_sh: v("sh"), u_tick: 0 };

  try { window.__pmoIntaglio = { vals: () => ({ ...frame(), cards: S.cards.map(cur), pads: S.pads.map(cur), spads: S.spads.map(cur), moment: S.moment.state, share: S.share, nScan: S.nScan, scanMs: Math.round(S.scanMs) }) }; } catch {}

  // the paper behind the whole app
  const appU = { ...common, u_base: rgb(PAGE), u_org: [0, 0, 0, 0], u_mast: () => (frame(), S.mast),
    u_skip: 0 };
  for (let i = 0; i < N_CARDS; i++) appU["u_c" + i] = () => (frame(), cur(S.cards[i]));
  const appL = layer({ where: "app", name: "app", fragment: PAPER(coarse), uniforms: appU, still: 14, fallback: PAGE, scale: coarse ? 0.4 : 0.5, budget: coarse ? 220000 : 900000, fps: 24, idleFps: 15 });
  // the kinegram strip at the sidebar's right edge (canvas 2D, full device resolution)
  if (!coarse) layer({ where: "[data-ig-kine]", name: "kine", draw2d: kinegram(), uniforms: { u_k: v("k"), u_k2: v("k2") },
    scale: Math.min(devicePixelRatio || 1, 2), budget: 60000, still: 14, fps: 24, idleFps: 15 });
  scanSoon(50);
  // reduced motion: the still frame is redrawn once the rects are known
  const redrawStill = () => { if (!calm()) return; const n = Math.random(); for (const l of [appL]) l && l.set && l.set("u_tick", n); };
  S.onScan = () => { redrawStill();
    if (coarse && appL) { const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } } };
  // the sidebar's engraving: drawn once when the browser is idle
  const idle = (fn) => (typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
  idle(() => { try { sideArt(html); } catch {} });
  // every embedded card's 1 px rim catches the light: cool ink far from it, warm paper near it (twice a second)
  const edgeTick = () => {
    if (DOC.hidden || !S.vals) return;
    const L = S.vals.L, Wd = Math.max(600, innerWidth);
    for (const c of S.cards) {
      const r = cur(c), cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
      const d = Math.hypot(cx - L[0], cy - L[1]) / Wd; let a = Math.max(0, Math.min(1, 1.15 - d * 2.2)); a = Math.round(a * 8) / 8;
      const val = a > .05 ? `rgba(180,138,60,${(.18 + .32 * a).toFixed(2)})` : "rgba(30,44,74,.14)";
      if (c.edge !== val) { c.edge = val; c.el.style.setProperty("--edge", val); }
    }
  };
  setInterval(edgeTick, 500);
  // charts: a fine highlight passes along the cumulative line every 16 s; the last point wears an engraved ring
  if (!coarse) {
    const glint = () => {
      if (calm() || DOC.hidden) return;
      const src = DOC.querySelector(".recharts-area-curve") || DOC.querySelector(".recharts-line-curve");
      if (!src || !src.getAttribute("d") || !src.getTotalLength) return;
      let g = src.parentNode.querySelector(":scope > path.ig-glint");
      if (!g || g.__d !== src.getAttribute("d")) { g && g.remove(); g = src.cloneNode(false); g.removeAttribute("id"); g.setAttribute("class", "ig-glint"); g.setAttribute("aria-hidden", "true");
        g.__d = src.getAttribute("d"); g.__len = src.getTotalLength(); src.after(g); }
      const L = g.__len || 1000; g.style.strokeDasharray = `46 ${L + 200}`;
      if (g.animate) g.animate([{ strokeDashoffset: 46, opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .9 }, { strokeDashoffset: -L, opacity: 0 }], { duration: 2400, easing: "linear", fill: "both" });
    };
    setTimeout(() => { glint(); setInterval(glint, 16000); }, 3500);
    const ring = () => {
      if (DOC.hidden) return;
      for (const old of DOC.querySelectorAll(".ig-ring")) if (!old.__dot || !old.__dot.isConnected) old.remove();
      const dots = DOC.querySelectorAll(".recharts-area-dots, .recharts-line-dots"); if (!dots.length) return;
      const grp = dots[0], last = grp.querySelectorAll("circle"); const c = last[last.length - 1]; if (!c) return;
      const wrap = c.ownerSVGElement && c.ownerSVGElement.parentElement; if (!wrap) return;
      let el = wrap.querySelector(":scope > .ig-ring"); if (!el) { el = DOC.createElement("div"); el.className = "ig-ring"; el.setAttribute("aria-hidden", "true"); wrap.appendChild(el); }
      el.__dot = c; el.style.left = c.getAttribute("cx") + "px"; el.style.top = c.getAttribute("cy") + "px";
    };
    setInterval(ring, 2000);
  }
}
