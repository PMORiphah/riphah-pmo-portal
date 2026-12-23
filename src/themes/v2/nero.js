// Onyx (key "nero"): a fine watch shop. Green-black marble, polished, with pale jade cracks and fine veins of brass; brass
// carries the whole interface (tabs, buttons, rules, chart lines); black-green lacquer for every surface that holds figures.
// Colour means something: green is only ever "approved / healthy", amber waits, red is danger, blued steel is the second
// series. The living budget of this theme is the great dial (src/living/dial.js), set in the same slab.
//
// The stone is real geometry, computed once: a fragment shader draws one slab for the walls and one for the header, in
// strips over a few frames after the page has opened, and hands both to CSS as pictures (--slab, --stage, --vein). After
// that nothing is computed: the only things that move are three lights (a lamp on the wall, a window sliding over the
// header's polish, a glint that runs along its brass veins), all of them transforms on the compositor.
import { chrome2, font, pointer, alive, livingCss, enterCss } from "./kit2.js";

const HQ = (() => { try { return localStorage.getItem("pmo-living-hq") === "1"; } catch { return false; } })();   // test captures only
const SINE = "cubic-bezier(.45,0,.55,1)";

// ── the stone ────────────────────────────────────────────────────────────────────────────────────────────────────────
const STONE = `
precision highp float;
uniform vec2 u_res; uniform float u_k; uniform vec2 u_off; uniform float u_S; uniform float u_mode; uniform float u_light; uniform vec4 u_q[4];
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
const mat2 M = mat2(1.6, 1.2, -1.2, 1.6);
float f5(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n2(p); p = M * p + 3.1; a *= .5; } return s; }
float f3(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * n2(p); p = M * p + 3.1; a *= .5; } return s / .875; }
// distance to the nearest border of a warped cell network (the healed cracks of the stone), plus the cell's own tone
vec3 crack(vec2 p){ vec2 g = floor(p), f = fract(p), mr, mg; float md = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j), r = o + h22(g + o) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = o; } }
  float e = 9.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 o = mg + vec2(i, j), r = o + h22(g + o) - f; vec2 q = r - mr; if (dot(q, q) > 1e-4) e = min(e, dot(.5 * (mr + r), normalize(q))); }
  return vec3(e, h2(g + mg), h2(g + mg + 7.7)); }
// a hairline of half width w (stone units) at distance d, anti-aliased against the pixel size px
float hair(float d, float w, float px){ float ww = max(w, .55 * px); return (1. - smoothstep(ww - .5 * px, ww + .8 * px, d)) * min(1., w / (.55 * px) + .25); }
void main(){
  vec2 css = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_k; vec2 p = (css + u_off) / u_S; float px = 1. / (u_k * u_S);
  vec2 a = vec2(f3(p * .8), f3(p * .8 + 5.2)) - .5, b = vec2(f5(p * 1.7 + 2.2 * a + 1.7), f5(p * 1.7 + 2.2 * a + 8.3)) - .5;
  vec2 w = p + .85 * a + .32 * b;                                  // the way the rock flowed
  float cloud = f5(w * 1.25 + 3.7), fine = f3(p * 17.), grain = n2(p * 70.), g = smoothstep(.36, .78, cloud);
  // the bed of the rock: thin dark sheets, all leaning one way
  vec2 st = mat2(.80, .60, -.60, .80) * w; float strata = f5(vec2(st.x * .8, st.y * 6.5) + 2.), sheet = f3(st * vec2(7., 62.));
  // it broke along the bed and healed: long angular splinters, each a slightly different green, finer ones inside the crushed zones
  vec2 q1 = st * vec2(.74, 1.55) + .10 * b, q2 = mat2(.93, -.37, .37, .93) * st * vec2(2.3, 4.6) + .22 * b, q3 = mat2(.80, .60, -.60, .80) * st * vec2(7., 12.) + .3 * b;
  vec3 c1 = crack(q1), c2 = crack(q2 + 4.), c3 = crack(q3 + 9.);
  float zone = smoothstep(.44, .66, f3(p * .62 + 11.)), zone2 = smoothstep(.44, .66, f3(p * .95 + 31.)), crush = zone2 * smoothstep(.40, .62, f3(w * 2.3 + 17.));
  float tone = .52 + .55 * c1.y + (c2.y - .5) * (.28 + .60 * crush) + (c3.y - .5) * .42 * crush;
  vec3 col = mix(vec3(.0016, .0034, .0026), vec3(.0050, .0168, .0116), g * (.45 + 1.0 * smoothstep(.32, .68, strata)));
  col = mix(col, vec3(.0150, .0500, .0345), smoothstep(.60, .88, cloud + .20 * (fine - .5) + .16 * (c2.y - .5)) * .62);
  col *= max(.22, tone); col *= .80 + .40 * fine; col *= .70 + .62 * smoothstep(.34, .68, sheet); col += vec3(.0010, .0022, .0017) * grain * (1. + 2. * g);
  // each splinter keeps a dark rim on one side: the polish shows depth, not paint
  col *= 1. - .34 * exp(-c1.x * 20.) * zone; col *= 1. - .30 * crush * exp(-c2.x * 12.);
  // calcite: hair-fine jade seams that swell in a few places, break and start again
  float br = f5(w * 5. + 9.), t1 = pow(n2(w * 1.6 + 3.), 3.2), t2 = pow(n2(w * 3.7 + 13.), 2.);
  float v1 = hair(c1.x + .012 * (br - .5), mix(.0006, .0062, t1 * zone), px) * mix(.20, 1., zone) * smoothstep(.32, .56, br + .16 * zone);
  float v2 = hair(c2.x + .03 * (br - .5), .0052 * t2, px) * zone2 * smoothstep(.40, .58, br) * (.35 + .65 * crush);
  float v3 = hair(c3.x + .06 * (br - .5), .0050 * t2, px) * crush * smoothstep(.42, .56, br);
  vec3 calc = mix(vec3(.040, .105, .076), vec3(.30, .42, .35), clamp(t1 * 1.5 + .30 * br, 0., 1.));
  col = mix(col, vec3(.018, .058, .041), clamp(exp(-c1.x * 30.) * zone * t1 * .7, 0., 1.));
  col = mix(col, calc, clamp(v1 * .66, 0., 1.)); col = mix(col, calc * .62, v2 * .62); col = mix(col, calc * .5, v3 * .55);
  // brass: long fine veins crossing the bed of the stone, thick only where two currents met
  vec2 d = mat2(.88, .47, -.47, .88) * p; float s1 = d.y * .92 + 1.05 * a.x + .17 * b.y + .028 * f3(p * 6.) + .010 * n2(p * 21.); float ce = floor(s1); float fr = abs(fract(s1) - .5);
  float gate = smoothstep(.36, .56, n2(vec2(d.x * .9 + ce * 7.3, ce * 3.1))), th = pow(n2(vec2(d.x * 2.3, ce * 5.)), 4.);
  float m = hair(fr, mix(.0014, .0062, th), px) * gate * smoothstep(.22, .42, br);
  float s2 = d.x * .6 + .20 * b.x + .85 * a.y + .03 * f3(p * 8.) + 2.3; float m2 = hair(abs(fract(s2) - .5), .0012, px) * smoothstep(.5, .7, n2(vec2(d.y * 1.4, floor(s2) * 9.))) * .7;
  m = max(m, m2);
  float shine = .55 + .9 * pow(n2(vec2(s1 * 9., d.x * 26.)), 2.);
  // quiet areas under figures
  float q = 0.; for (int i = 0; i < 4; i++) if (u_q[i].z > 0.) { vec2 e = abs(css - u_q[i].xy) / u_q[i].zw; q = max(q, 1. - smoothstep(.55, 1.25, length(pow(e, vec2(2.4))))); }
  m *= 1. - .92 * q;
  if (u_mode > .5) { gl_FragColor = vec4(1., 1., 1., 1.) * m; return; }
  col *= 1. - .42 * q;
  col = mix(col, vec3(.62, .385, .135) * shine, clamp(m, 0., 1.) * .92);
  col *= u_light;
  col = col / (1. + col * .35); gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)) + (h2(gl_FragCoord.xy) - .5) / 255., 1.);
}
`;

// Draws a list of slabs one after another with one WebGL context, a strip at a time, each delivered as an object URL.
function quarry(jobs, done) {
  let cv, g, u, tried = 0; const loc = (P) => (n) => g.getUniformLocation(P, n);
  try {
    cv = document.createElement("canvas"); const how = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "low-power" }; g = cv.getContext("webgl2", how) || cv.getContext("webgl", how); if (!g) return;
    const P = g.createProgram(), sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(P, o); };
    sh(g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"); sh(g.FRAGMENT_SHADER, STONE); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return;
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); u = loc(P);
  } catch { return; }
  // the next strip waits until this one is really drawn, so the page is never held up behind a queue of stone
  const then = (go) => { if (!g.fenceSync) return go(); const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); const look = () => { if (g.isContextLost() || !f || g.getSyncParameter(f, g.SYNC_STATUS) === g.SIGNALED) { f && g.deleteSync(f); go(); } else requestAnimationFrame(look); }; requestAnimationFrame(look); };
  const next = () => {
    const j = jobs.shift(); if (!j) { try { g.getExtension("WEBGL_lose_context").loseContext(); } catch { /* released with the canvas */ } return; }
    const w = Math.round(j.w * j.k), h = Math.round(j.h * j.k), q = new Float32Array(16); (j.quiet || []).forEach((v, i) => { q[i] = v; });
    cv.width = w; cv.height = h; g.viewport(0, 0, w, h); g.uniform2f(u("u_res"), w, h); g.uniform1f(u("u_k"), j.k); g.uniform2f(u("u_off"), j.x, j.y); g.uniform1f(u("u_S"), j.S); g.uniform1f(u("u_mode"), j.vein ? 1 : 0); g.uniform1f(u("u_light"), j.light || 1); g.uniform4fv(u("u_q"), q);
    g.enable(g.SCISSOR_TEST); let y = 0; const rows = 128;
    const strip = () => { if (g.isContextLost()) return; const t = performance.now(); g.scissor(0, y, w, rows); g.drawArrays(g.TRIANGLES, 0, 3); y += rows;
      // a machine without a graphics card: cut the stone coarser rather than make the page wait
      if (tried === 0 && !HQ && !j.draft) { tried = 1; g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); if (performance.now() - t > 45) { [j, ...jobs].forEach((x) => { x.k *= .6; }); jobs.unshift(j); next(); return; } } then(() => { if (y < h) requestAnimationFrame(strip); else cv.toBlob((b) => { if (b) done(j.name, URL.createObjectURL(b)); next(); }, "image/webp", j.vein ? .8 : .92); }); };
    requestAnimationFrame(strip);
  };
  next();
}

let cache = null;

export default function nero() {
  if (cache) return cache;
  const K = "nero", H = `html[data-theme="${K}"]`;
  // ── palette ──
  const PAGE = "#060D0A", SIDE = "#070F0B", SURF = "#0B1410", RAISED = "#101C16", HI = "#15241C", FLOAT = "#0E1914";
  const BRASS = "#D9B26C", LIGHT = "#F0D9A6", DEEP = "#A97F41", STEEL = "#6FA1E2", STEEL2 = "#93BDF3";
  const GARNET = "#B92B36", TEXT = "#F2F4EE", SOFT = "#CDD6CE", MUTED = "#9DADA3", DIM = "#8C9D92", INK = "#191105";
  const B = (a) => `rgba(217,178,108,${a})`, W = (a) => `rgba(255,255,255,${a})`, L = (a) => `rgba(226,232,220,${a})`, P = (a) => `rgba(6,13,10,${a})`;
  // polished brass: a bright bevel, the room in the middle, the floor at the foot
  const POLISH = `linear-gradient(180deg, #F6E3B4 0, #E4C382 9%, #D2A862 48%, #B98A46 52%, #CFA45D 100%)`;
  const RULE = `linear-gradient(90deg, ${B(.85)}, ${B(.32)} 38%, ${B(.10)} 80%, transparent)`;

  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-tour] [data-kpi]:not(.ds-kcard) > div`;
  const LINTEL = `${H} [data-pa="hero"], ${H} [data-pt="hero"], ${H} [data-br="hero"]`;
  const PHDR = `${H} [data-nero="project"]`;   // (parents are marked in shop(): :has() and style changes do not go together)
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;
  const BODONI = `font-family: 'Bodoni Moda', 'Didot', serif !important; font-variation-settings: 'opsz' 28 !important; letter-spacing: 0 !important;`;
  const HANKEN = "'Hanken Grotesk','Inter',system-ui,sans-serif";
  const METRIC = { fontFamily: HANKEN, fontWeight: 600, letterSpacing: "-0.022em", fontVariantNumeric: "tabular-nums lining-nums" };
  const SHADOW = `inset 0 1px 0 ${W(.05)}, 0 0 0 1px ${B(.07)}, 0 18px 36px -24px rgba(0,0,0,.9)`;

  cache = {
    key: K, name: "Onyx", mode: "dark", group: "2.0",
    blurb: "Green-black marble and brass, like a fine watch shop. The budget is read off one great dial.",
    swatch: { side: SIDE, page: PAGE, hero: "#0C1A14", accent: BRASS, line: LIGHT },
    fonts: [
      font("Bodoni Moda", "v2/nero-bodoni.woff2", "400 900"),
      font("Hanken Grotesk", "v2/nero-hanken.woff2", "100 900"),
      font("Geist Mono", "geist-mono.woff2", "100 900"),
    ],
    font: { display: HANKEN, body: HANKEN, mono: "'Geist Mono','JetBrains Mono',monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.015em" }, h1: { fontWeight: 600, letterSpacing: "-0.015em" }, h2: { fontWeight: 600, letterSpacing: "-0.012em" },
      h3: { fontWeight: 600 },
      metricXL: { ...METRIC }, metric: { ...METRIC }, metricSm: { ...METRIC },
      label: { fontFamily: HANKEN, fontWeight: 650, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFamily: "'Geist Mono',monospace", fontFeatureSettings: "'zero' 0" },
    },
    r: { sm: 5, md: 8, lg: 11, xl: 14 },
    brand: { blue: STEEL, blueBright: STEEL2, gold: BRASS, goldDeep: DEEP, blueText: STEEL2, goldText: "#E9CB90", navy: "#15241C", navyDeep: "#0B1410" },
    data: { positive: "#5FD6A0", info: "#A9C3D9", warning: "#F2A04E", danger: "#F26D6E", neutral: MUTED, violet: "#C09BE6", cyan: "#5CCBDD" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#E3E8DF", sidebarFgSoft: "#B4C1B8", sidebarFgOn: "#FFFDF6", sidebarName: TEXT,
      sidebarBorder: B(.14), sidebarHover: B(.07), sidebarLogoFilter: "brightness(0) invert(1)",
      header: P(.78),
      border: L(.075), borderStrong: L(.15), borderAccent: B(.45),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: INK,
      inputBg: "#08100C", inputBorder: L(.13), inputFocus: BRASS,
      rowAlt: "transparent", rowHover: RAISED, rowActive: HI,
      shadowSm: `inset 0 1px 0 ${W(.05)}`, shadow: SHADOW, shadowLg: `inset 0 1px 0 ${W(.06)}, 0 0 0 1px ${B(.20)}, 0 30px 60px -24px rgba(0,0,0,.95)`,
      glowSoft: (c) => `0 0 0 1px ${c}73, inset 0 1px 0 ${W(.06)}`,
      glowRingHover: () => `0 0 0 1px ${BRASS}, 0 0 0 4px ${B(.16)}, inset 0 1px 0 ${W(.08)}`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "40",
      goldText: "#E9CB90", cursorLight: B(.035), cursorLightHero: "transparent", ambient: "none",
      hero: P(.62), heroBorder: B(.20),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: "#AFBDB3", heroFgDim: MUTED, heroDivider: B(.22), heroAccent: "#FBF6E9",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: STEEL, blueBright: STEEL2, gold: BRASS,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: `linear-gradient(90deg, ${B(.22)}, ${B(.07)} 62%, ${B(.02)})`, navShadow: `inset 0 1px 0 ${B(.20)}, inset 0 -1px 0 rgba(0,0,0,.4)`, navOn: "#FFFDF6",
      rail: POLISH, railGlow: "none", tile: "transparent", icon: LIGHT, hoverIcon: LIGHT, hoverTile: "transparent",
      tabOn: LIGHT, tabArt: `background: ${SIDE};`,
    }) + livingCss(K, { see: { shell: "transparent", page: P(.40) }, tilt: false, magnet: false })
      + enterCss(K, { rise: 6, ms: 620, step: 40, ease: "cubic-bezier(.2,.7,.2,1)" }) + `
${H} body { background: radial-gradient(120% 90% at 60% 12%, #0D1B15, ${PAGE} 62%) fixed, ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${B(.38)}; color: #fff; }
/* the wall: one slab behind the whole shop, and the lamp that wanders over its polish */
.nero-wall { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; opacity: 0; transition: opacity .9s ease; background: var(--slab, none) 50% 30% / cover; }
html[data-slab] .nero-wall { opacity: 1; }
.nero-wall::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, ${P(.32)}, ${P(.52)}); }
.nero-wall > i { position: absolute; left: 0; top: 0; width: 1100px; height: 1100px; margin: -550px 0 0 -550px; border-radius: 50%; will-change: transform; transform: translate3d(62vw, 14vh, 0); transition: transform 1.6s cubic-bezier(.2,.6,.2,1);
  background: radial-gradient(closest-side, rgba(206,232,214,.15), rgba(206,232,214,.05) 46%, transparent); }
@media print { .nero-wall { display: none; } }
@media (forced-colors: active) { .nero-wall { display: none; } }

/* ── sidebar: the same slab, standing; a drawn brass edge ── */
${H} [data-sidebar] { background: ${SIDE} !important; border-right-color: transparent !important; }
${H} [data-sidebar]::before { opacity: 0; transition: opacity .9s ease; background: linear-gradient(90deg, ${P(.62)}, ${P(.76)} 55%, ${P(.50)}), var(--slab, none) 21% 60% / auto 125%; }
${H}[data-slab] [data-sidebar]::before { opacity: 1; }
${H} [data-sidebar]::after { left: auto; right: 0; width: 2px; z-index: 2; will-change: auto; background: linear-gradient(180deg, #7D5C2C, #EBCF93 16%, #A67C3E 34%, #6D4F25 62%, #D9B26C 84%, #7D5C2C); opacity: .8; }
${H} [data-sidebar] [data-nav] { transition: background .25s ease, color .2s ease !important; border-radius: 5px !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${B(.11)}, transparent 85%) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] { font-weight: 650 !important; border-color: transparent !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 6px !important; bottom: 6px !important; border-radius: 0 2px 2px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${B(.55)} !important; color: ${LIGHT} !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
${H} [data-tour="account-tools"] [data-acct-avatar] { background: ${POLISH} !important; color: ${INK} !important; box-shadow: 0 0 0 2px ${SIDE}, 0 0 0 3px ${B(.5)} !important; font-family: ${HANKEN} !important; font-weight: 700 !important; }
${BADGES} { background: ${B(.16)} !important; color: ${LIGHT} !important; box-shadow: inset 0 0 0 1px ${B(.55)} !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${BRASS} !important; }
${H} [data-role-label] { color: ${LIGHT} !important; background: ${B(.14)} !important; box-shadow: inset 0 0 0 1px ${B(.5)} !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${BRASS} !important; color: ${INK} !important; box-shadow: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${SURF} !important; color: ${SOFT} !important; }
${H} [data-tour="account-tools"] { background-color: ${P(.45)}; }

/* ── phone tab bar and the More sheet ── */
${H} #pmo-bottom-tabs { border-top-color: transparent !important; }
${H} #pmo-bottom-tabs::before { background: linear-gradient(180deg, ${P(.30)}, ${P(.62)}), var(--slab, none) 40% 74% / 900px auto, ${SIDE}; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1.5px; pointer-events: none; z-index: 1; background: linear-gradient(90deg, #8A6532, #F0D9A6 22%, #B98C49 48%, #7D5C2C 72%, #D9B26C); }
${H} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${B(.22)}, transparent 72%) !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 18px !important; height: 3px !important; border-radius: 0 0 2px 2px !important; margin-left: -6px; background: ${LIGHT} !important; box-shadow: none !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,8,6,.78) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

${H} [data-sidebar] [data-nav] div[style*="rgba(111, 161, 226"], ${H} [data-sidebar] [data-nav] span[style*="rgba(111, 161, 226"] { background: ${B(.13)} !important; }
${H} [data-sidebar] [data-nav] svg[stroke="#6FA1E2"], ${H} [data-sidebar] [data-nav] svg[stroke="#93BDF3"] { stroke: ${LIGHT} !important; }

/* ── top bar: the title in Bodoni over a drawn brass rule ── */
${H} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: ${RULE}; }
${H} [data-tour="page-title"] { ${BODONI} font-weight: 600 !important; font-size: 24px !important; line-height: 1.2 !important; color: #FBF6E9 !important; }
${H} [data-pt="toolbar"] { background: ${P(.88)} !important; }

/* ── the dashboard header: one polished slab with a brass fillet let into it. No plates: the figures stand on the stone ── */
${H} [data-tour="hero"] { padding-bottom: 34px !important; border-color: ${B(.30)} !important; box-shadow: inset 0 1px 0 ${W(.10)}, 0 1px 0 rgba(0,0,0,.7), 0 34px 60px -40px #000 !important; background: #08110D !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] > .pmo-scan::before { will-change: auto; opacity: 0; transition: opacity .9s ease; background: radial-gradient(40% 66% at 17% 46%, ${P(.58)}, ${P(.36)} 55%, transparent), radial-gradient(50% 60% at 76% 42%, ${P(.56)}, ${P(.32)} 60%, transparent), var(--stage, none) 50% 50% / cover; }
${H}[data-stage] [data-tour="hero"] > .pmo-scan::before { opacity: 1; }
${H} [data-tour="hero"] > .pmo-scan::after { inset: 7px; border-radius: 6px; border: 1px solid ${B(.50)}; box-shadow: inset 0 1px 0 rgba(0,0,0,.5), 0 1px 0 ${W(.06)}; }
.nero-lights { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; }
/* a tall window reflected in the polish: it slides against the pointer */
.nero-lights > b { position: absolute; left: 50%; top: -30%; width: 460px; height: 160%; margin-left: -230px; will-change: transform; transform: translate3d(8%,0,0) skewX(-18deg); transition: transform 1.1s cubic-bezier(.2,.6,.2,1);
  background: linear-gradient(90deg, transparent, rgba(220,240,228,.075) 5%, rgba(220,240,228,.03) 44%, transparent 46% 53%, rgba(220,240,228,.06) 55%, rgba(220,240,228,.018) 94%, transparent); }
/* the brass veins catch the light: a slow glint runs along them, and a stronger one follows the hand */
.nero-lights > span { position: absolute; inset: 0; -webkit-mask: var(--vein, linear-gradient(transparent,transparent)) 50% 50% / cover; mask: var(--vein, linear-gradient(transparent,transparent)) 50% 50% / cover; }
.nero-lights > span > i, .nero-lights > span > u { position: absolute; top: -20%; height: 140%; will-change: transform; }
.nero-lights > span > i { left: 0; width: 420px; background: linear-gradient(90deg, transparent, rgba(255,238,196,.95) 50%, transparent); animation: neroGlint 11s ${SINE} 1.2s infinite; transform: translate3d(-460px,0,0); }
.nero-lights > span > u { left: 0; top: 0; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%; opacity: 0; transition: opacity .6s; background: radial-gradient(closest-side, #FFF1CC, rgba(255,226,160,.55) 45%, transparent); }
@keyframes neroGlint { 0% { transform: translate3d(-460px,0,0) } 62%, 100% { transform: translate3d(1700px,0,0) } }
${H} [data-tour="hero"][data-lit] .nero-lights > span > u { opacity: 1; }
${H}[data-calm] .nero-lights > span > i { animation: none !important; }
${H} [data-tour="hero"] .pmo-verdict { ${BODONI} font-weight: 600 !important; font-size: 35px !important; line-height: 1.16 !important; }
@media (min-width: 720px) and (max-width: 1320px) { ${H} [data-tour="page-title"] { font-size: 21px !important; } }
@media (min-width: 720px) and (max-width: 1420px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 29px !important; } }
/* at 1280 px the header stays on one row: tighter gaps, so Total CAPEX does not drop to a line of its own */
@media (min-width: 1230px) and (max-width: 1340px) { ${H} [data-tour="hero"] { column-gap: 18px !important; } ${H} [data-tour="hero"] .pmo-verdict { font-size: 26px !important; }
  ${H} [data-tour="hero"] div[style*="padding-right: 24px"] { padding-right: 0 !important; } ${H} [data-tour="hero"] [data-hero-money] { width: 186px !important; } }
${H} .pmo-verdict::before { animation: none; opacity: 0; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${H} [data-tour="hero"] > div[style*="width: 1px"] { background: linear-gradient(180deg, transparent, ${B(.6)} 20%, ${B(.6)} 80%, transparent) !important; }

/* ── the strips at the top of the other pages: a lintel of the same stone, dark where the words are ── */
${H} [data-tour="projects-hero"] { background-color: ${SURF} !important; background-image: none !important; border-color: ${B(.24)} !important; box-shadow: inset 0 1px 0 ${W(.07)}, 0 22px 44px -34px #000 !important; }
${H} [data-tour="projects-hero"]::before { border-radius: inherit; background: linear-gradient(90deg, ${P(.86)} 0, ${P(.74)} 52%, ${P(.44)}), var(--stage, none) 88% 34% / 1500px auto; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR} { background: linear-gradient(90deg, ${P(.90)}, ${P(.80)} 60%, ${P(.55)}), var(--stage, none) 80% 40% / 1500px auto, ${SURF} !important; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] h2 { ${BODONI} font-weight: 600 !important; position: relative; }
${H} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -8px; width: 72px; height: 2px; background: linear-gradient(180deg, #F3DDA9, #A77B38); }

/* ── surfaces: black-green lacquer, a hair of brass at the lip ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 18px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(136px, 100%), 1fr)) !important; }
@media (max-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-kpi] > .pmo-near { padding-left: 14px !important; padding-right: 13px !important; }
  ${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 25px !important; height: 25px !important; } }
${CARDS} { background-image: linear-gradient(180deg, ${W(.035)}, transparent 38%) !important; background-color: ${SURF} !important;
  box-shadow: inset 0 1px 0 ${W(.07)}, 0 0 0 1px ${B(.10)}, 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: box-shadow .3s ease !important; }
${H} .pmo-near:hover { box-shadow: inset 0 1px 0 ${B(.45)}, 0 0 0 1px ${B(.42)}, 0 20px 38px -20px #000 !important; }
${H} .pmo-near::after, ${CARDS.split(", ").map((s) => s + "::after").join(", ")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0;
  background: radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 30%), ${B(.07)}, transparent 70%); transition: opacity .4s ease; }
${H} .pmo-near[data-spot]::after, ${CARDS.split(", ").map((s) => s + "[data-spot]::after").join(", ")} { opacity: 1; }
${H} .pmo-near, ${H} [data-kpi], ${H} [data-kpi] > div { transform: none !important; translate: none !important; }
${H} [data-tour="inv-banner"] { background: linear-gradient(90deg, rgba(192,155,230,.13), rgba(192,155,230,.04)), ${SURF} !important; box-shadow: 0 0 0 1px ${B(.10)}; }
/* the living budget: the great dial fills its panel edge to edge */
${H} [data-living="dial"], ${H} [data-tour="kpi-strip"] > div > [data-living="dial"], ${H} [data-tour="kpi-strip"] [data-living="dial"] > div { background: #060D0A !important; border-color: ${B(.30)} !important; box-shadow: inset 0 1px 0 ${W(.10)}, 0 34px 60px -40px #000 !important; }
${H} [data-tour="kpi-strip"] [data-living="dial"] > div { box-shadow: none !important; }
/* KPI labels in sentence case (narrower than capitals, so every word stays whole down to 1280 px), up to 3 lines */
${H} .pmo-near div[title][style*="line-clamp"] { text-transform: none !important; font-size: 12px !important; font-weight: 600 !important; letter-spacing: .005em !important; line-height: 1.22 !important; -webkit-line-clamp: 3 !important; line-clamp: 3 !important; color: ${SOFT} !important; }
${H} [data-nero="label"] { min-height: 29.3px; }
@media (max-width: 719px) { ${H} [data-nero="label"] { min-height: 44px; } }
${H} [data-kpi] div[style*="opacity: 0.55"] { opacity: .9 !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: ${HI} !important; border-color: ${B(.35)} !important; z-index: 2; transition: opacity .3s ease !important; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
${H} .raci-card { background: linear-gradient(180deg, ${W(.03)}, transparent 45%), ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${B(.05)}, transparent 70%) !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${B(.42)} !important; box-shadow: inset 0 1px 0 ${W(.06)}, 0 24px 48px -20px rgba(0,0,0,.95) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} .pmo-page h2, ${H} .pmo-page h3 { text-shadow: none; }
/* the first line of every page, and the names of its parts, are cut in the same letter as the budget */
${H} [data-page-hero] h2 { ${BODONI} font-weight: 600 !important; font-size: 29px !important; line-height: 1.16 !important; color: #FBF6E9 !important; font-variant-numeric: lining-nums; }
${H} .pmo-page div[style*="font-size: 12px"][style*="text-transform: uppercase"][style*="letter-spacing: 2px"] { ${BODONI} font-size: 22px !important; line-height: 1.2 !important; font-weight: 600 !important; text-transform: none !important; color: #FBF6E9 !important; }
${H} [data-page-hero] .ds-breathe { display: none; }
${LINTEL.split(", ").map((x) => x + ' div[style*="font-size: 3"][style*="font-weight: 600"][style*="margin-top: 6px"]').join(", ")} { ${BODONI} font-weight: 600 !important; font-size: 31px !important; line-height: 1.16 !important; color: #FBF6E9 !important; font-variant-numeric: lining-nums; }
/* and every page opens under a lintel of the same slab: dark where the words are, open to the stone on the right */
${H} [data-page-hero]:not([data-tour="projects-hero"]), ${LINTEL} { background: linear-gradient(90deg, ${P(.88)} 0, ${P(.76)} 52%, ${P(.42)}), var(--stage, none) 88% 34% / 1500px auto, ${SURF} !important; border-color: ${B(.24)} !important; box-shadow: inset 0 1px 0 ${W(.07)}, inset 0 0 0 1px ${B(.10)}, 0 22px 44px -34px #000 !important; }
${H} .pmo-page div[style*="rgb(35, 48, 107)"] { background: linear-gradient(100deg, ${HI}, ${SURF}) !important; border-color: ${B(.30)} !important; }
/* controls that name no typeface fall back to the system's; here they speak like the rest */
:where(${H}) :where(button, input, select, textarea) { font-family: ${HANKEN}; }

/* ── buttons: solid ones are polished brass; quiet ones are lacquer with a brass lip on hover ── */
${H} [data-topbar] button, ${H} .pmo-page button:not([data-tab]):not([role="tab"]) { transition: box-shadow .2s ease, background-color .2s ease, color .2s ease, filter .2s ease !important; }
${H} [data-topbar] button:hover, ${H} .pmo-page button:not([data-tab]):not([role="tab"]):not(:disabled):not(.c-dial-r):not(.c-dial-b):not(.c-dial-c):not(.c-dial-go):not(.c-dial-grip):hover { box-shadow: inset 0 0 0 1px ${B(.62)} !important; }
${H} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow), ${H} a[style*="background: rgb(217, 178, 108)"], ${H} button[style*="background: rgb(111, 161, 226)"]:not(.ds-grow), ${H} button[style*="background: rgb(147, 189, 243)"]:not(.ds-grow), ${H} a[style*="background: rgb(111, 161, 226)"],
${H} button[style*="background: linear-gradient"][style*="rgb(217, 178, 108)"], ${H} button[style*="background: rgb(21, 36, 28)"][style*="color: rgb(255, 255, 255)"], ${H} button[style*="background: rgb(24, 80, 120)"] {
  background: ${POLISH} !important; color: ${INK} !important; border-color: #8A6532 !important; text-shadow: 0 1px 0 rgba(255,240,205,.45); box-shadow: inset 0 1px 0 rgba(255,250,232,.75), inset 0 -1px 0 rgba(90,58,16,.45), 0 1px 2px rgba(0,0,0,.6) !important; }
${H} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow):hover, ${H} button[style*="background: rgb(111, 161, 226)"]:not(.ds-grow):hover, ${H} button[style*="background: rgb(147, 189, 243)"]:not(.ds-grow):hover, ${H} button[style*="background: linear-gradient"][style*="rgb(217, 178, 108)"]:hover { filter: brightness(1.08); box-shadow: inset 0 1px 0 rgba(255,250,232,.9), inset 0 -1px 0 rgba(90,58,16,.45), 0 0 0 3px ${B(.18)} !important; }
${H} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow) svg, ${H} button[style*="background: rgb(111, 161, 226)"]:not(.ds-grow) svg, ${H} button[style*="background: rgb(147, 189, 243)"]:not(.ds-grow) svg { stroke: ${INK} !important; }

${H} button[style*="background: rgb(147, 189, 243)"]:not(.ds-grow) span, ${H} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow) span { color: ${INK} !important; }
/* words that act are brass, not blue */
${H} .pmo-page button[style*="color: rgb(111, 161, 226)"]:not(.ds-grow), ${H} .pmo-page button[style*="color: rgb(147, 189, 243)"]:not(.ds-grow) { color: ${LIGHT} !important; }
${H} .pmo-page button[style*="color: rgb(111, 161, 226)"]:not(.ds-grow) > svg, ${H} .pmo-page button[style*="color: rgb(147, 189, 243)"]:not(.ds-grow) > svg { stroke: ${BRASS} !important; }
${H} [role="tab"][aria-selected="true"][style*="rgba(111, 161, 226"], ${H} button[aria-pressed="true"][style*="rgba(111, 161, 226"], ${H} button[aria-pressed="true"][style*="rgba(147, 189, 243"] { background: ${B(.18)} !important; color: ${LIGHT} !important; box-shadow: inset 0 0 0 1px ${B(.5)} !important; border-color: transparent !important; }
${H} button[aria-pressed="true"].ds-chip, ${H} [role="tab"][aria-selected="true"][style*="rgba(255, 255, 255, 0.18)"] { background: ${POLISH} !important; color: ${INK} !important; text-shadow: 0 1px 0 rgba(255,240,205,.4); box-shadow: inset 0 1px 0 rgba(255,250,232,.7), 0 1px 2px rgba(0,0,0,.5) !important; }
${H} button[aria-pressed="true"].ds-chip span { color: ${INK} !important; }
${H} .pmo-page button[style*="background: rgba(111, 161, 226, 0.12)"] { background: ${B(.13)} !important; color: ${LIGHT} !important; border-color: ${B(.42)} !important; }
${H} .pt-link span[style*="color: rgb(147, 189, 243)"], ${H} .pmo-page button.pmo-focusable > span[style*="color: rgb(147, 189, 243)"] { color: ${TEXT} !important; text-decoration: underline; text-decoration-color: ${B(.5)}; text-decoration-thickness: 1px; text-underline-offset: 3px; }
${H} [data-report-card] span[style*="color: rgb(111, 161, 226)"] { color: ${LIGHT} !important; }
${H} .pt-link:hover span { color: ${LIGHT} !important; }
/* green belongs to "approved": a green button is a plain one here */
${H} .pmo-page button[style*="color: rgb(95, 214, 160)"][style*="background: rgba(95, 214, 160"]:not([aria-pressed]):not(.ds-grow) { background: ${B(.10)} !important; color: ${LIGHT} !important; border-color: ${B(.40)} !important; }
${H} .pmo-page button[style*="color: rgb(95, 214, 160)"][style*="background: rgba(95, 214, 160"]:not([aria-pressed]):not(.ds-grow) > svg { stroke: ${BRASS} !important; }
/* the assistant's own panels: lacquer with a brass lip instead of a violet glow */
${H} [style*="border-box border-box"] { background: linear-gradient(100deg, ${B(.11)}, ${B(.025)} 46%, transparent) padding-box, linear-gradient(${SURF}, ${SURF}) padding-box, linear-gradient(100deg, ${B(.75)}, ${B(.26)} 45%, ${L(.10)}) border-box !important; box-shadow: inset 0 1px 0 ${W(.05)}, 0 20px 40px -30px #000 !important; }
${H} .aib-aurora { display: none !important; }
${H} [data-ai-briefing-line] > span:first-child { background: ${POLISH} !important; box-shadow: 0 0 0 2px ${SURF}, 0 0 0 3px ${B(.45)} !important; }
${H} [data-ai-briefing-line] > span:first-child svg { stroke: ${INK} !important; color: ${INK} !important; }

/* ── tabs: engraved on lacquer, the open one over a bar of brass ── */
${H} [data-tour="tab-strip"] { background: linear-gradient(180deg, ${P(.94)}, ${P(.86)}) !important; border-radius: 9px; box-shadow: inset 0 0 0 1px ${B(.13)}, inset 0 -1px 0 ${B(.30)}; }
${H} [data-tour="tab-strip"] > div:last-child { background: ${POLISH} !important; box-shadow: 0 -8px 18px -4px ${B(.35)} !important; height: 3px !important; border-radius: 2px 2px 0 0 !important; }
${H} [data-tour="tab-strip"] button[data-tab] { transition: color .25s ease, background .25s ease !important; }
${H} [data-tour="tab-strip"] button[data-tab]:hover { color: ${LIGHT} !important; }
${H} [data-tour="tab-strip"] button[data-tab][style*="rgba(111, 161, 226, 0.08)"] { background: linear-gradient(180deg, transparent, ${B(.13)}) !important; }

/* ── tables: a header plate between two brass rules; quiet rows; a brass light from the left on the row in hand ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} .pmo-page table { background: ${P(.80)}; }
${H} table thead th { background: #0A130E !important; color: #B9B08F !important; font-family: ${HANKEN} !important; font-weight: 650 !important; font-size: 11px !important; text-transform: none; letter-spacing: .02em !important; box-shadow: inset 0 1px 0 ${B(.16)}, inset 0 -1px 0 ${B(.46)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${L(.06)} !important; transition: background-color .2s ease !important; }
${H} table tbody tr:hover > td { background-color: #101B15 !important; }
${H} table tbody tr > td:first-child { position: relative; }
${H} table tbody tr > td:first-child::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 420px; pointer-events: none; opacity: 0; transition: opacity .25s ease; background: linear-gradient(90deg, ${B(.13)}, ${B(.03)} 48%, transparent), ${POLISH} 0 0 / 3px 100% no-repeat; }
${H} table tbody tr:hover > td:first-child::after { opacity: 1; }
${H} table td[style*="monospace"], ${H} table td code, ${H} table td [style*="monospace"] { color: ${SOFT} !important; font-family: 'Geist Mono', monospace !important; }

/* ── charts: drawn on lacquer with a brass pen ── */
${H} .recharts-cartesian-grid line { stroke: ${B(.13)} !important; stroke-dasharray: none; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-xAxis .recharts-cartesian-axis-line { stroke: ${B(.45)} !important; }
${H} .recharts-yAxis .recharts-cartesian-axis-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: #A9B6AC !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; stroke-linejoin: round; }
${H} .recharts-surface { overflow: visible; }
/* the running total on Cashflows is drawn with the brass pen, and its key with it (green is kept for approved) */
${H} [data-nero="cum"] .recharts-line-curve[stroke="#5FD6A0"], ${H} [data-nero="cum"] [role="listitem"] line[stroke="#5FD6A0"] { stroke: ${LIGHT} !important; }
${H} #cfCum stop { stop-color: ${BRASS} !important; }
${H} #pmoActualFill stop:first-child { stop-opacity: .26; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} .recharts-bar-rectangle path { stroke: rgba(255,255,255,.22); stroke-width: .6px; fill-opacity: .88; }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${B(.06)} !important; stroke: ${B(.3)}; }
${H} .recharts-reference-line line { stroke: ${BRASS} !important; stroke-dasharray: 3 4; stroke-opacity: .7; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${BRASS} !important; stroke: #FFF4DC !important; }

/* one key for the whole portal, the same as on the dial: approved is green, released is cyan */
${H} span.ds-grow[style*="left: 0px; top: 0px; bottom: 0px"][style*="background: rgb(217, 178, 108)"], ${H} [data-hero-money] span[style*="background: rgb(217, 178, 108)"], ${H} [data-nero="ladder"] > span > span[style*="background: rgb(217, 178, 108)"], ${H} [data-money-bar] span[style*="background: rgb(251, 246, 233)"], ${H} [data-ov="money"] .ds-grow[style*="background: rgb(217, 178, 108)"] { background: #5FD6A0 !important; opacity: 1 !important; }
${H} span.ds-grow[style*="left: 0px; top: 0px; bottom: 0px"][style*="background: rgb(95, 214, 160)"], ${H} [data-hero-money] span[style*="background: rgb(95, 214, 160)"], ${H} [data-nero="ladder"] > span > span[style*="background: rgb(95, 214, 160)"], ${H} [data-money-bar] span[style*="background: rgb(95, 214, 160)"], ${H} [data-ov="money"] .ds-grow[style*="background: rgb(95, 214, 160)"] { background: #5CCBDD !important; }
${H} span.ds-grow[style*="left: 0px; top: 0px; bottom: 0px"][style*="background: rgb(95, 214, 160)"] { box-shadow: 1.5px 0 0 ${PAGE}; }
${H} .evm-wf .evm-growy[style*="rgb(217, 178, 108)"], ${H} .evm-wf .evm-growx[style*="background: rgb(217, 178, 108)"] { background: linear-gradient(180deg, #5FD6A0, #3E9E74) !important; box-shadow: none !important; }
${H} .evm-wf .evm-growy[style*="background: rgb(95, 214, 160)"], ${H} .evm-wf .evm-growx[style*="background: rgb(95, 214, 160)"] { background: linear-gradient(180deg, #5CCBDD, #3A93A5) !important; }
${H} [data-ov="money"] > div[style*="solid rgb(217, 178, 108)"] { border-top-color: #5FD6A0 !important; }
${H} [data-ov="money"] > div[style*="solid rgb(95, 214, 160)"] { border-top-color: #5CCBDD !important; }
${[["approved", "#5FD6A0", "95,214,160"], ["released", "#5CCBDD", "92,203,221"]].map(([k, c, v]) => { const Q = `${H} .ds-kcard[data-nero-fig="${k}"]`; return `${Q} > span[aria-hidden]:first-child, ${Q} .ds-grow { background: ${c} !important; }
${Q} > div:nth-child(2) > span[aria-hidden]:first-child { background: rgba(${v},.18) !important; }
${Q} > div:nth-child(2) > span[aria-hidden]:first-child svg { stroke: ${c} !important; }`; }).join("\n")}
/* the same on the Payments tab: what waits is amber, released cyan, paid violet */
${[["remaining_capex", "#F2A04E", "242,160,78"], ["budget_released", "#5CCBDD", "92,203,221"], ["payments_made", "#C09BE6", "192,155,230"]].map(([k, c, v]) => { const Q = `${H} [data-kpi="${k}"] > .pmo-near`; return `${Q} { background: linear-gradient(158deg, ${RAISED}, ${SURF} 55%, rgba(${v},.07)) !important; }
${Q} > div[style*="height: 2px"] { background: linear-gradient(90deg, transparent, ${c} 12%, rgba(${v},.27) 75%, transparent) !important; }
${Q} > div[style*="width: 28px"] { background: rgba(${v},.13) !important; border-color: rgba(${v},.16) !important; }
${Q} > div[style*="width: 28px"] > svg { stroke: ${c} !important; }
${Q} > div[style*="color: rgb(95, 214, 160)"] { color: ${c} !important; }
${Q} .pmo-breathe { background: linear-gradient(90deg, rgba(${v},.45), ${c}) !important; box-shadow: none !important; }`; }).join("\n")}
${H} [data-nero="release"] [stroke="#5FD6A0"] { stroke: #5CCBDD !important; }
${H} [data-nero="release"] [fill="#5FD6A0"] { fill: #5CCBDD !important; }
${H} #pmoActualFill stop { stop-color: #5CCBDD !important; }
${H} [data-nero="release"] [style*="color: rgb(95, 214, 160)"] { color: #5CCBDD !important; }

/* person discs and the institutional navy leftovers: brass */
${H} div[style*="rgb(138, 88, 16))"], ${H} div[style*="rgb(10, 48, 96))"], ${H} div[style*="rgb(16, 96, 160))"] { background: ${POLISH} !important; color: ${INK} !important; text-shadow: none !important; }

/* ── legibility: every badge, dimmed control and loose label passes 4.5:1 against the pixels behind it ── */
${H} span[style*="background: rgb(242, 109, 110)"][style*="color: rgb(255, 255, 255)"], ${H} [data-nav="upd"] > div ~ span[style*="min-width"] { background: ${GARNET} !important; color: #FFFFFF !important; box-shadow: 0 0 0 1px rgba(255,190,190,.25) !important; }
${H} button.ds-chip > span[style*="opacity: 0.6"], ${H} .pmo-page span[style*="opacity: 0.8"][style*="color: rgb(140, 157, 146)"] { opacity: 1 !important; }
${H} .rev-dot { animation: none !important; opacity: 1 !important; }
${H} .pmo-page div[style*="border-radius: 50%"][style*="linear-gradient(140deg, rgb(217, 178, 108)"] { background: ${POLISH} !important; color: ${INK} !important; }
/* the activity log: each day on its own sheet of lacquer, so no vein runs behind a line of text */
${H} [data-log-day] { background: ${SURF}; border-radius: 11px; padding: 0 18px 10px; box-shadow: ${SHADOW}; }
${H} [data-log-day] > div:first-child { margin: 0 -18px 6px; padding: 10px 18px 8px !important; background: #0D1813 !important; border-radius: 11px 11px 0 0; box-shadow: inset 0 1px 0 ${W(.05)}, inset 0 -1px 0 ${B(.30)}; }
${H} [data-log-day] span[style*="border-radius: 50%"][style*="linear-gradient(140deg, rgb(217, 178, 108)"] { background: ${POLISH} !important; color: ${INK} !important; }
${H} .past-dot { opacity: 1 !important; background: ${BRASS} !important; color: ${INK} !important; }
${H} [data-nero="acts"] { opacity: .85 !important; }
${H} [data-tour="risk-header"] span[style*="color: rgb(229, 72, 77)"] { color: #FF8F8F !important; }
${H} [data-tour="risk-header"] { text-shadow: 0 0 2px ${PAGE}, 0 0 8px ${PAGE}, 0 0 16px ${P(.9)}; }
${H} [data-tour="updates-list"] { background: linear-gradient(180deg, ${W(.025)}, transparent 30%), ${SURF} !important; box-shadow: inset -1px 0 0 ${B(.24)} !important; }

@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 34px !important; padding-bottom: 26px !important; }
  ${H} [data-tour="hero"] > .pmo-scan::before { background: linear-gradient(180deg, ${P(.34)}, ${P(.60)} 22%, ${P(.60)} 84%, ${P(.34)}), var(--stage, none) 62% 50% / auto 100%; }
  ${H} [data-tour="hero"] > .pmo-scan::after { inset: 7px; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${H} [data-tour="page-title"] { font-size: 21px !important; }
  ${H} [data-page-hero] h2 { font-size: 23px !important; line-height: 1.2 !important; }
  ${LINTEL.split(", ").map((x) => x + ' div[style*="font-size: 2"][style*="font-weight: 600"][style*="margin-top: 6px"]').join(", ")} { ${BODONI} font-size: 24px !important; font-weight: 600 !important; line-height: 1.2 !important; color: #FBF6E9 !important; }
  ${H} .pmo-page div[style*="font-size: 12px"][style*="text-transform: uppercase"][style*="letter-spacing: 2px"] { font-size: 19px !important; }
  .nero-lights > span { -webkit-mask: var(--vein, linear-gradient(transparent,transparent)) 62% 50% / auto 100%; mask: var(--vein, linear-gradient(transparent,transparent)) 62% 50% / auto 100%; }
}
`,
    live(o) { pointer(o); alive(o, { see: PAGE, tilt: false, magnet: false }); shop(o); },
  };
  return cache;
}

// ── the shop: cut the stone once, hang the lights ───────────────────────────────────────────────────────────────────
function shop(o) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement, calm = !!o.calm || html.hasAttribute("data-calm");
  const small = Math.min(screen.width, screen.height) < 600 || innerWidth < 720, dpr = Math.min(2, window.devicePixelRatio || 1), fine = matchMedia("(pointer: fine)").matches && !small;
  let wall = DOC.querySelector(".nero-wall"); if (!wall) { wall = DOC.createElement("div"); wall.className = "nero-wall"; wall.setAttribute("aria-hidden", "true"); wall.innerHTML = "<i></i>"; DOC.body.append(wall); }
  const lamp = wall.firstChild, sw = small ? 760 : 1640, sh = small ? 1200 : 1100, tw = small ? 1000 : 1400, th = small ? 560 : 400;
  // under the figures of the header the veins go quiet (centre x, y and half width, height, in the stage's own px)
  const quiet = small ? [500, 280, 260, 300] : [270, 185, 250, 170, 1010, 170, 380, 150];
  const slab = { name: "--slab", w: sw, h: sh, k: small ? Math.min(dpr, 1.6) : Math.min(1.5, Math.max(1, dpr)), x: 0, y: 0, S: 330, light: 1.05 };
  const jobs = [
    { ...slab, k: .5, draft: true },                                               // a quick rough cut first, so the shop is never bare
    { name: "--stage", w: tw, h: th, k: small ? Math.min(dpr, 1.6) : dpr, x: 640, y: 1180, S: 300, light: 1.9, quiet },
    slab,
    { name: "--vein", w: tw, h: th, k: small ? 1 : Math.min(dpr, 1.5), x: 640, y: 1180, S: 300, vein: 1, quiet },
  ];
  setTimeout(() => quarry(jobs, (name, url) => { html.style.setProperty(name, `url("${url}")`); const im = new Image(); im.onload = im.onerror = () => html.setAttribute("data-" + name.slice(2), ""); im.src = url; }), 60);
  // the header's lights live in its art layer; React may replace the header, so they are hung again when it comes back
  let hero = null, sheen = null, spot = null, wait = 0;
  const mark = (sel, up, v) => { for (const e of DOC.querySelectorAll(sel)) { let q = e; for (let i = 0; i < up && q; i++) q = q.parentElement; if (q && q.getAttribute("data-nero") !== v) q.setAttribute("data-nero", v); } };
  const hang = () => { wait = 0; mark('[data-tour="detail-hero"]', 1, "project"); mark('.pmo-near div[title][style*="line-clamp"]', 2, "label"); mark('button[aria-label="Edit project"]', 1, "acts"); for (const e of DOC.querySelectorAll(".ds-kcard")) { const t = (e.children[1] ? e.children[1].textContent : "").trim().toLowerCase(), f = t === "approved" || t === "released" ? t : ""; if ((e.getAttribute("data-nero-fig") || "") !== f) e.setAttribute("data-nero-fig", f); } for (const e of DOC.querySelectorAll('span[style*="width: 9px; height: 9px; border-radius: 3px; background: rgb(217, 178, 108)"]')) { const q = e.parentElement && e.parentElement.parentElement, v = q && e.parentElement.textContent.trim() === "Approved" ? "ladder" : ""; if (q && (q.getAttribute("data-nero") || "") !== v) q.setAttribute("data-nero", v); } const rel = DOC.querySelector("#pmoActualFill"); if (rel && !rel.closest('[data-nero="release"]')) { let q = rel.closest("svg"); while (q && q !== DOC.body && !/released/i.test(q.textContent)) q = q.parentElement; if (q && q !== DOC.body) q.setAttribute("data-nero", "release"); } const cum = DOC.querySelector("#cfCum"); if (cum && !cum.closest('[data-nero="cum"]')) { let q = cum.parentElement; while (q && q !== DOC.body && !q.querySelector('[role="listitem"] line')) q = q.parentElement; if (q && q !== DOC.body) q.setAttribute("data-nero", "cum"); } const h = DOC.querySelector('[data-tour="hero"] > .pmo-scan'); if (!h || h.querySelector(".nero-lights")) return; const d = DOC.createElement("div"); d.className = "nero-lights"; d.setAttribute("aria-hidden", "true"); d.innerHTML = "<b></b><span><i></i><u></u></span>"; h.append(d); hero = h.parentElement; sheen = d.firstChild; spot = d.querySelector("u"); };
  hang(); new MutationObserver(() => { if (!wait) wait = requestAnimationFrame(hang); }).observe(DOC.body, { childList: true, subtree: true });
  if (calm) return;
  if (!fine) { let n = 0; setInterval(() => { if (DOC.hidden) return; n++; lamp.style.transitionDuration = "9s"; lamp.style.transform = `translate3d(${50 + 42 * Math.sin(n * 1.3)}vw,${34 + 30 * Math.cos(n * .9)}vh,0)`; }, 9000); return; }
  let ev = null, raf = 0;
  const move = () => { raf = 0; const x = ev.clientX, y = ev.clientY; lamp.style.transform = `translate3d(${x}px,${y}px,0)`; if (hero && hero.isConnected && sheen) { const r = hero.getBoundingClientRect(); if (r.bottom > 0) { sheen.style.transform = `translate3d(${((.5 - (x - r.left) / r.width) * r.width * .55).toFixed(0)}px,0,0) skewX(-18deg)`; spot.style.transform = `translate3d(${(x - r.left).toFixed(0)}px,${(y - r.top).toFixed(0)}px,0)`; } } };
  addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; ev = e; if (!raf) raf = requestAnimationFrame(move); }, { passive: true });
}
