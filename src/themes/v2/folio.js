// Intaglio (Version 2.0, preview only; schema key "folio", the round-1 key, kept so a saved choice still finds it;
// code key "intaglio").
// ENGRAVE. The portal is printed like a banknote, the native art form of money. Ivory security paper carries guilloche
// engraved in raised intaglio ink that catches a raking light; a loupe reveals microtext hidden in the lines; an optically
// variable foil strip runs down the oxblood sidebar, foiled up to the share of DF released; once per session the page is
// held to the light and a watermark and a windowed security thread appear behind the portfolio. Motion grammar: a burin,
// crisp and linear, always left to right (cubic-bezier(0,0,1,1), 420-900 ms, no overshoot, no rise).
//
// Layers (shared living engine): "app" (WebGL, the security paper behind the whole app: grain, cloud, sparse red and blue
// fibres, the paper debossed around every card under a raking light, a wave band behind the masthead), "hero" (WebGL at
// device resolution: two crossed guilloche families of a rosette whose centre sits beyond the header's bottom-right
// corner, emboss-shaded so the engraving stands up under a light that follows the pointer, the loupe, the watermark and
// the thread), "stage" (WebGL: the same engraving through the gaps of the Projects strip or a project header) and
// "kine" (canvas 2D, a 12 px kinegram strip at the sidebar's right edge). The sidebar's oxblood guilloche is drawn once
// into a bitmap at boot (free per frame).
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

// the engraving: dashboard header (hero), or the Projects strip / project header (STAGE)
const ENGRAVING = (stage, phone) => (phone ? "#define PHONE 1\n" : "") + (stage ? "#define STAGE 1\n" : "") + GLSL + COMMON + `
uniform vec4 u_rc;     // rosette centre x, y (css), least line spacing (css)
uniform vec4 u_env;    // inner radius, outer radius, phone stage bottom (css), ink strength
uniform vec4 u_raw;    // raw pointer x, y (css), lens radius, magnification
uniform vec4 u_wm;     // watermark base x, y (css), height, thread x
uniform vec4 u_fr;     // the frame ribbon's centre line (css rect)
${PAD_D}
float SHN;             // the passing light at this pixel (0..1)
float SP, HW;          // line spacing and half width (css px): spacing >= 4 internal px, width >= 1.25 internal px
// one guilloche family, in line units: wavy rings of a rosette (k petals whose depth grows with the radius, m slow lobes)
float fam(vec2 p, float k, float m, float a, float b, float ph){
  vec2 d = p - u_rc.xy; float r = length(d); float th = atan(d.y, d.x);
  return (r * (1. + a * sin(k * th + ph)) + b * sin(m * th - 1.7 * ph)) / SP;
}
// a guilloche ribbon: N phase-shifted copies of one sine wave (k waves per turn) filling the band |r - Rb| < A, in
// two crossing line sets; f = the band's centre (0..1 of the rosette's span), a = its half width (fraction of the span)
#define RIB(f, a, k, N, ph, ink, w) { float Rb = u_env.x + span * f, A = span * a; \
  vec3 y = (R - Rb) / A; float inb = 1. - smoothstep(.8, .98, abs(y.x)); \
  if (inb > .001) { vec3 s = asin(clamp(y, -.999, .999)); \
    float Ne = max(6., floor(N * clamp(u_dpr * 1.1, .35, 1.)));   vec3 g1 = Ne * (s - k * T + ph) / TAU, g2 = Ne * (3.14159265 - s - k * T + ph) / TAU; \
    col = engrave(col, g1.x, vec2(g1.y - g1.x, g1.z - g1.x) / e, ink, al * inb * w, Ld, Ls); \
    col = engrave(col, g2.x, vec2(g2.y - g2.x, g2.z - g2.x) / e, ink, al * inb * w, Ld, Ls); } }
// raised intaglio ink: the line core, a lit flank facing the light, a dark flank and a cast shadow on the paper
vec3 engrave(vec3 col, float G, vec2 g, vec3 ink, float al, vec2 Ld, float Ls){
  float gl = max(length(g), 1e-5);
  float sd = (G - floor(G + .5)) / gl;           // signed css px from the nearest line's centre
  vec2 n = g / gl;
  float ed = min(u_dpr, max(u_rc.w, 1.));          // the coarser of the layer and the screen: lines never closer than ~4 px of either
  al *= smoothstep(3.2 / ed, 5.2 / ed, 1. / gl);
  float w = HW, aa = .75 / u_dpr;
  float core = 1. - smoothstep(w - aa, w + aa, abs(sd));
  float nd = dot(n, Ld);                          // how squarely this line faces the light
  float sig = w + 1.15 / u_dpr;
  float fl = clamp(sd / sig, -1., 1.) * exp(-sd * sd / (sig * sig * 2.4));
  float sh = fl * nd * Ls;
  float cs = sd + nd * (w + .85 / u_dpr);
  float cst = exp(-cs * cs / (sig * sig * 1.3)) * abs(nd) * (1. - core) * Ls;
  col *= 1. - cst * al * al * .42;               // faint lines cast almost no shadow (no grey smear)
  col = mix(col, ink, core * al);
  col += vec3(.98, .80, .46) * core * al * SHN * .34;   // the ink itself catches the passing light (a warm metallic glint)
  col += vec3(1., .95, .84) * max(sh, 0.) * al * (.75 + 1.5 * SHN);
  col *= 1. - max(-sh, 0.) * al * (.42 + .25 * SHN);
  return col;
}
// a generic pointed arch, base at the origin, y up (never the crest)
float sdArch(vec2 a, float h){ float w2 = h * .23, R = w2 * 1.6, y0 = h * .62;
  float body = sdBox(a - vec2(0., y0 * .5), vec2(w2, y0 * .5));
  float top = max(max(length(a - vec2(w2 - R, y0)) - R, length(a - vec2(R - w2, y0)) - R), y0 - a.y);
  return min(body, top); }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
#define PAD(R) if (R.z > 1.) { dU = smin(dU, sdR(q, R + vec4(-4., -4., 8., 8.), 10.), 22.); }
void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  SP = max(u_rc.z, 4. / u_dpr); HW = max(.42, .625 / u_dpr);
#ifdef PHONE
  if (q.y > u_env.z + 2. && u_m.x < .002) { gl_FragColor = vec4(u_base + dither(), 1.); return; }   // below the stage: clear paper
#endif
  // nothing is ever engraved under a figure or its label
  float dU = 1e4;
  ${PAD_LOOP}
  float m = smoothstep(10., 26., dU);
  SHN = sheenAt(q);
  if (m < .002 && u_m.x < .002 && u_m.y < .002 && u_m.w < .002) { gl_FragColor = vec4(u_base * .975 + dither(), 1.); return; }   // under a figure: clear paper
  vec3 col = u_base;
  float r0 = length(q - u_rc.xy);
  float env = smoothstep(u_env.x, u_env.x + 80., r0) * (1. - smoothstep(u_env.y - 240., u_env.y, r0));
#ifdef PHONE
  env *= 1. - smoothstep(u_env.z - 46., u_env.z, q.y);
#endif
  // the iris underprint (a split-fountain tint: mint, pale gold, rose)
  float ux = clamp((q.x - u_st.x) / max(u_st.z, 1.), 0., 1.);
  vec3 iris = mix(mix(vec3(.885, .945, .905), vec3(.975, .935, .835), smoothstep(.12, .62, ux)), vec3(.97, .885, .9), smoothstep(.6, 1., ux));
  col = mix(col, iris, .55 * env * m);
  float Ls; vec2 Ld = lightDir(q, Ls);
  col *= .975 + .05 * Ls * env * m;
  // the loupe: within its radius the engraving is looked up magnified
  vec2 p = q; float sc = 1., lensIn = 0.;
#ifndef STAGE
#ifndef PHONE
  if (u_m.w > .002) { vec2 dv = q - u_raw.xy; float dl = length(dv);
    lensIn = 1. - smoothstep(u_raw.z - .6, u_raw.z + .6, dl);
    if (dl < u_raw.z) { sc = 1. / mix(1., u_raw.w, u_m.w); p = u_raw.xy + dv * sc; } }
#endif
#endif
  float e = 1. / u_dpr, es = e * sc;
  float phA = u_ph.x, FL = u_sh.w;
  float phB = u_ph.x * 1.13 + 1.9 + u_ph.w * exp(-pow((q.x - u_ph.z) / 150., 2.));
  float al = u_env.w * env * m;
  if (al > .003) {
    // polar coordinates of the point and its two neighbours (one internal px apart, magnified inside the loupe)
    vec2 d0 = p - u_rc.xy, dx = d0 + vec2(es, 0.), dy = d0 + vec2(0., es);
    vec3 R = vec3(length(d0), length(dx), length(dy)), T = vec3(atan(d0.y, d0.x), atan(dx.y, dx.x), atan(dy.y, dy.x));
    T.yz = T.x + (T.yz - T.x) - TAU * floor((T.yz - T.x + 3.14159265) / TAU);   // neighbours never straddle the angle's seam
    float span = max(u_env.y - u_env.x, 200.);
    // the tint: fine wavy rings over the whole rosette (the engraved ground between the ribbons)
    vec3 F = (R * (1. + .0032 * sin(48. * T + phA)) + 2.2 * sin(28. * T - 1.7 * phA)) / (SP * 1.3);
    col = engrave(col, F.x, vec2(F.y - F.x, F.z - F.x) / e, INK2, al * .42, Ld, Ls);
#ifndef PHONE
    vec3 F2 = (R * (1. + .0032 * sin(48. * T + phB)) + 2.2 * sin(28. * T - 1.7 * phB + .5)) / (SP * 1.3 * 1.047);
    col = engrave(col, F2.x, vec2(F2.y - F2.x, F2.z - F2.x) / e, INK1, al * .26, Ld, Ls);
#endif
    // the ribbons: interlaced sine bands (N phase-shifted copies of one wave) sweeping leftward as arcs
#ifdef PHONE
    RIB(.20, .05, 6., 12., FL, INK1, .95)
    RIB(.44, .055, 9., 16., -FL, INK2, .92)
    RIB(.72, .06, 12., 20., FL * .7, INK1, .88)
#else
    RIB(.15, .044, 7., 30., FL, INK1, .84)
    RIB(.47, .056, 9., 34., -FL * .8, INK2, .92)
    RIB(.47, .056, 10., 34., FL * .8 + phB, INK1, .42)
    RIB(.80, .06, 11., 38., FL * .7, INK1, .78)
#endif
  }
  // the frame: a guilloche border ribbon running round the stage inside its edge (a banknote's border)
  if (u_fr.z > 1.) { float bw = 5.5;
    float f0 = sdR(q, u_fr, 6.);
    if (abs(f0) < bw + 2.) {
      float fx = sdR(q + vec2(e, 0.), u_fr, 6.), fy = sdR(q + vec2(0., e), u_fr, 6.);
      vec3 yb = vec3(f0, fx, fy) / bw, sx = (vec3(q.x, q.x + e, q.x) - vec3(q.y, q.y, q.y + e)) * TAU / 64.;
      float inb = 1. - smoothstep(.8, .98, abs(yb.x));
      vec3 sa = asin(clamp(yb, -.999, .999));
      vec3 h1 = 5. * (sa - sx + FL * 1.6) / TAU, h2 = 5. * (3.14159265 - sa - sx + FL * 1.6) / TAU;
      col = engrave(col, h1.x, vec2(h1.y - h1.x, h1.z - h1.x) / e, INK1, .9 * inb * m, Ld, Ls);
      col = engrave(col, h2.x, vec2(h2.y - h2.x, h2.z - h2.x) / e, INK2, .8 * inb * m, Ld, Ls);
    } }
  // the cartouches: every figure sits in an engraved frame (two hairlines round the union of the text blocks)
  if (dU < 40.) { float aa = .7 / u_dpr, w1 = max(.5, .62 / u_dpr);
#ifdef STAGE
    const float INS = 5.;
#else
    const float INS = 24.;
#endif
    // the frame never leaves the stage: it flattens against an inner margin of the band
    float dC = max(dU - 13., sdR(q, u_st + vec4(INS, INS, -2. * INS, -2. * INS), 8.));
    float c1 = 1. - smoothstep(w1 - aa, w1 + aa, abs(dC)), c2 = 1. - smoothstep(w1 * .8 - aa, w1 * .8 + aa, abs(dC + 3.5));
    col = mix(col, INK1, c1 * .62 + c2 * .34);
    col += vec3(.98, .82, .5) * (c1 + c2) * SHN * .25; }
#ifndef STAGE
#ifndef PHONE
  // the lens: an engraved double ring, its soft shadow on the paper, the glass gathering light
  if (u_m.w > .002) { vec2 dv = q - u_raw.xy; float dl = length(dv), R = u_raw.z;
    float lw = .55 / u_dpr + .3;
    float ring = (1. - smoothstep(lw - .7 / u_dpr, lw + .7 / u_dpr, abs(dl - R)))
               + .55 * (1. - smoothstep(.35 / u_dpr, 1.0 / u_dpr, abs(dl - R + 4.5)));
    float sh = (1. - smoothstep(R, R + 14., dl)) * step(R, dl);
    float cres = lensIn * smoothstep(.35, 1., dot(dv / max(dl, 1.), vec2(-.7071, -.7071))) * smoothstep(R * .55, R, dl);
    col *= 1. - sh * .16 * u_m.w * m;
    col += (vec3(.03) * lensIn + vec3(.10, .09, .06) * cres) * u_m.w * m;
    col = mix(col, INK1, min(ring, 1.) * .78 * u_m.w * m); }
#endif
  // held to the light: the paper glows from behind, a watermark and a windowed security thread appear
  if (u_m.x > .002) { float dw = length(q - u_wm.xy + vec2(0., u_wm.z * .5));
    col = mix(col, vec3(1., .99, .955), u_m.x * .48);
    col += vec3(.05, .038, .0) * u_m.x * exp(-dw * dw / (2. * 240. * 240.)); }
  if (u_m.y > .002) { vec2 a = vec2(q.x - u_wm.x, u_wm.y - q.y);
    float s = sdArch(a, u_wm.z);
    float fill = 1. - smoothstep(-1.5, 1.5, s);
    float inner = 1. - smoothstep(-1.5, 1.5, sdArch(a - vec2(0., u_wm.z * .07), u_wm.z * .78));
    float rim = exp(-s * s / 9.);
    // a multi-tone watermark: the thick paper of its border reads darker in transmitted light, the thin centre lighter
    float shade = smoothstep(.0, -10., s) * (1. - inner);
    col *= 1. - (shade * .2 + rim * .17) * u_m.y * m;
    col = mix(col, vec3(1., .997, .985), inner * .78 * u_m.y * m);
    float tx = abs(q.x - u_wm.w);
    float th = 1. - smoothstep(1.2, 1.2 + 1. / u_dpr, tx);
    float win = step(fract((q.y - u_st.y) / 26.), .56);
    vec3 tc = mix(vec3(.40, .42, .47), vec3(.86, .87, .90), .5 + .5 * sin(q.y * .35 + u_ph.y * 9.));
    col = mix(col, mix(col * .8, tc, win), th * u_m.y * m * (.5 + .4 * win)); }
#endif
  gl_FragColor = vec4(col + dither(), 1.);
}`;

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
  // the paper: grain, a slow cloud in the pulp, sparse red and blue security fibres (static)
  float gr = h21(floor(q * 1.3) + 3.7) - .5;
  float cl = vn(q * .016 + 4.) - .5;
  col *= 1. + gr * .026 + cl * .032;
  vec2 cell = floor(q / 72.); vec2 f = q - cell * 72.;
  if (h21(cell + 11.3) < .085) {
    vec2 c = 18. + 36. * vec2(h21(cell + 3.1), h21(cell + 9.7));
    float ang = h21(cell + 5.5) * TAU; vec2 dir = vec2(cos(ang), sin(ang));
    vec2 d = f - c; float al = dot(d, dir), pe = dot(d, vec2(-dir.y, dir.x));
    pe += (h21(cell + 1.7) - .5) * .05 * al * al;
    float len = 4. + 6. * h21(cell + 2.2);
    float fib = (1. - smoothstep(len - 1., len, abs(al))) * (1. - smoothstep(.2, .2 + .9 / u_dpr, abs(pe)));
    vec3 fcol = h21(cell + 4.4) > .5 ? vec3(.68, .20, .26) : vec3(.22, .35, .66);
    col = mix(col, fcol, fib * .24);
  }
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
  const LIVEH = `${H}[data-living-hero="gl"], ${H}[data-living-hero="still"]`;
  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const each = (suf) => CARDS.split(", ").map((s) => s + suf).join(", ");
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const STAGE = `${H} [data-tour="projects-hero"], ${PHDR}`;
  const TOTAL = `[data-tour="hero-total"] > div:nth-child(2)`;
  const CPI = `[data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child`;
  const SPI = `[data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child`;
  const FIG = { fontFamily: SERIF, fontWeight: 600, letterSpacing: "-0.01em", fontVariantNumeric: "lining-nums tabular-nums", fontVariationSettings: "'opsz' 20" };
  // a faint certificate rosette for the corner of every KPI card (4 % ink)
  const ros = (() => { let d = ""; for (let i = 0; i < 9; i++) { const r0 = 18 + i * 4.2; let s = "";
      for (let a = 0; a <= 120; a++) { const t = a / 120 * Math.PI * 2; const r = r0 * (1 + .07 * Math.sin(12 * t + i * .7)) + 1.6 * Math.sin(7 * t);
        s += (a ? "L" : "M") + (60 + r * Math.cos(t)).toFixed(1) + " " + (60 + r * Math.sin(t)).toFixed(1); }
      d += s + "Z"; }
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><path d='${d}' fill='none' stroke='#1E2C4A' stroke-opacity='.075' stroke-width='.6'/></svg>`); })();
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
  background: linear-gradient(180deg, ${Cl(.0)}, ${Cl(.0)} calc((1 - var(--ig-share)) * 100%), ${FOIL2} calc((1 - var(--ig-share)) * 100%), #D9C07A, #9FD2C2 70%, #B9A4DE); }
${H}[data-living-kine="2d"] [data-ig-kine], ${H}[data-living-kine="still"] [data-ig-kine] { background: none; }
${H} [data-ig-sheen] { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden;
  -webkit-mask: var(--ig-side-m, none) left top / 260px auto repeat-y; mask: var(--ig-side-m, none) left top / 260px auto repeat-y; }
${H} [data-ig-sheen] > i { position: absolute; display: block; left: -50%; right: -50%; top: 0; height: 300px; will-change: transform;
  background: linear-gradient(180deg, rgba(255,226,190,0), rgba(255,226,190,.34) 46%, rgba(255,240,214,.5) 50%, rgba(255,226,190,.34) 54%, rgba(255,226,190,0));
  transform: translateY(-320px) rotate(-16deg); }
${H}[data-ig-pass] [data-ig-sheen] > i { animation: igSheen 4.2s linear both; }
@keyframes igSheen { from { transform: translateY(-320px) rotate(-16deg); } to { transform: translateY(calc(100vh + 40px)) rotate(-16deg); } }
${H}[data-calm] [data-ig-sheen] { display: none; }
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
${H} [data-tour="hero"] { padding-top: 54px !important; padding-bottom: 36px !important; border-color: ${Ik(.16)} !important;
  box-shadow: 0 0 0 1px ${I(.0)}, inset 0 0 0 3px rgba(252,251,246,.0), 0 14px 30px -22px ${I(.45)} !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${LIVEH.split(", ").map((s) => s + ' [data-tour="hero"] > div[style*="width: 1px"]').join(", ")} { opacity: 0; }
/* a serial in claret along the top edge, like a banknote's */
${H} [data-tour="hero"] > .pmo-scan::after { inset: 14px 26px auto auto; height: auto; width: auto; content: "SERIES FY 2026-27 · PMO · Nº A 0001" / ""; top: 25px; right: 34px;
  font: 500 10px/1 ${MONO}; letter-spacing: .2em; color: ${CLARET}; white-space: nowrap; padding: 5px 16px; margin: -5px -16px; background: linear-gradient(90deg, rgba(250,248,241,0), #FAF8F1 14px, #FAF8F1 calc(100% - 14px), rgba(250,248,241,0)); }
${H} [data-tour="hero"] > .pmo-scan::before { inset: 8px; border-radius: 6px; box-shadow: inset 0 0 0 1px ${I(.42)}; outline: 1px solid ${I(.26)}; outline-offset: -14px; z-index: 1; will-change: auto; }
${H} [data-ig-vig] { position: absolute; inset: 0; isolation: isolate; pointer-events: none; }
@media (max-width: 719px) { ${H} [data-ig-vig] { bottom: auto; height: 214px; } }
${H} [data-v2-micro] { position: absolute; top: 0; bottom: 0; left: 50%; right: 0; pointer-events: none; display: none;
  background: ${svg("<svg xmlns='http://www.w3.org/2000/svg' width='86' height='6'><text x='0' y='5' font-family='monospace' font-size='5' fill='#1E5B48' fill-opacity='.4'>RIPHAH · PMO · FY 2026-27 · </text></svg>")} 0 0 / 86px 6px;
  -webkit-mask: radial-gradient(circle 110px at var(--lx, -999px) var(--ly, -999px), #000 60%, transparent 100%); mask: radial-gradient(circle 110px at var(--lx, -999px) var(--ly, -999px), #000 60%, transparent 100%); }
@media (min-resolution: 2dppx) and (hover: hover) and (pointer: fine) { ${H}[data-ig-loupe] [data-v2-micro] { display: block; } }
${H}[data-calm] [data-v2-micro] { display: none !important; }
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
  background: linear-gradient(calc(112deg + var(--tilt-y, 0deg) * 9), transparent 30%, rgba(244,232,198,.0) 38%, rgba(240,226,186,.6) 50%, rgba(244,232,198,0) 62%, transparent 70%) 0 0 / 100% 100% no-repeat,
    ${ros} right -26px bottom -26px / 120px 120px no-repeat;
  transform: perspective(520px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; transition: none; }
${each(":not([data-tilt])::before")} { background: ${ros} right -26px bottom -26px / 120px 120px no-repeat; }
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
${H} [data-tour="kpi-strip"] div[style*="line-clamp"] { letter-spacing: .06em !important; color: ${SOFT} !important; }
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
${H} table thead th { background: #FFFFFF !important; color: ${SOFT} !important; font-weight: 650 !important; font-size: 10px !important; text-transform: uppercase; letter-spacing: .11em !important;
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

/* ── reduced motion: crisp, still ── */
${H}[data-calm] #pmo-bottom-tabs::after { animation: none !important; }
${H}[data-calm] .recharts-line-curve, ${H}[data-calm] .recharts-area-curve, ${H}[data-calm] .recharts-area-area { animation: none !important; }
${H}[data-calm] .ig-ring, ${H}[data-calm] path.ig-glint { display: none !important; }

/* ── phone: the top 220 px of the stacked header is a full-bleed engraved stage; the verdict sits on paper below ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 220px !important; padding-bottom: 22px !important; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 28px !important; }
  ${H} [data-tour="hero"] > .pmo-scan::after { top: 28px; right: 30px; font-size: 9px; letter-spacing: .14em; }
  ${H} [data-tour="hero"] > .pmo-scan::before { bottom: auto; height: 196px; }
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
  // the same field as an opaque mask: a light band passing behind it lights only the engraved lines
  put("--ig-side-m", make(260, 420, (x) => {
    x.lineWidth = .8;
    for (let fam = 0; fam < 2; fam++) {
      x.strokeStyle = "#fff";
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
    if (top > 0) {   // the unfoiled part: a printed silver strip (cool metallic grey, a slow sheen), its line pattern over it
      const sg0 = ctx.createLinearGradient(0, 0, 0, top);
      for (let i = 0; i <= 6; i++) { const tt = i / 6; const l = 46 + 16 * Math.sin(tt * 7 + ang * 9 + ph * 6.28); sg0.addColorStop(tt, `hsla(350, 12%, ${l.toFixed(0)}%, .55)`); }
      ctx.fillStyle = sg0; ctx.fillRect(0, 0, w, top); ctx.drawImage(P, 0, 0, w, top, 0, 0, w, top); }
    // the foil: thin-film colour whose hue follows the viewing angle along the strip
    const g = ctx.createLinearGradient(0, top, 0, h); const base = ang * 300 + spec * 360 + sweep * 220;
    for (let i = 0; i <= 8; i++) { const t = i / 8; const hue = (base + t * 420) % 360;
      g.addColorStop(t, `hsl(${hue.toFixed(0)}, ${f.calm ? 40 : 58}%, ${(66 + 12 * Math.sin(t * 9 + ph * 6.28)).toFixed(0)}%)`); }
    ctx.fillStyle = g; ctx.fillRect(0, top, w, h - top);
    // the two images flip with the angle: a crossfade per tile, shown as a complementary colour (difference)
    ctx.globalCompositeOperation = "difference";
    // above the foil the two images are printed (pale, still flipping)
    ctx.globalCompositeOperation = "source-over";
    for (let y = 0; y < top; y += tile) { const hh = Math.min(tile, top - y); if (hh <= 0) continue;
      const wA = .5 + .5 * Math.sin((ang * 2 + y / h * 2.2 + ph) * Math.PI * 2 + sweep * 9); const s = wA * wA * (3 - 2 * wA);
      ctx.globalAlpha = .34 * s; ctx.drawImage(A, 0, 0, w, hh, 0, y, w, hh); ctx.globalAlpha = .34 * (1 - s); ctx.drawImage(B, 0, 0, w, hh, 0, y, w, hh); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "difference";
    for (let y = top - (top % tile); y < h; y += tile) {
      const yy = Math.max(y, top); const hh = Math.min(tile - (yy - y), h - yy); if (hh <= 0) continue;
      const wA = .5 + .5 * Math.sin((ang * 2 + y / h * 2.2 + ph) * Math.PI * 2 + sweep * 9);
      const s = wA * wA * (3 - 2 * wA);
      ctx.globalAlpha = .6 * s; ctx.drawImage(A, 0, yy - y, w, hh, 0, yy, w, hh);
      ctx.globalAlpha = .6 * (1 - s); ctx.drawImage(B, 0, yy - y, w, hh, 0, yy, w, hh);
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    // a silver sheen that slides along the foil with the viewing angle
    if (h - top > 4) { const sy = top + (h - top) * ((ang * 1.7 + sweep) % 1), sg = ctx.createLinearGradient(0, sy - 60 * dpr, 0, sy + 60 * dpr);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(.5, "rgba(255,255,255,.42)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg; ctx.fillRect(0, Math.max(top, sy - 60 * dpr), w, 120 * dpr); }
    // at rest a glint climbs the whole strip every 5 s (the strip catching the light)
    if (!f.calm) { const gp = (f.t % 5) / 1.6; if (gp < 1) { const gy = h * (1 - gp), gg = ctx.createLinearGradient(0, gy - 50 * dpr, 0, gy + 50 * dpr);
      gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(.5, `rgba(255,246,222,${(.7 * Math.sin(Math.PI * gp)).toFixed(2)})`); gg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gg; ctx.fillRect(0, gy - 50 * dpr, w, 100 * dpr); ctx.globalCompositeOperation = "source-over"; } }
    // the foil's edge, and a flash at the height of the row under the hand
    if (top > 0 && top < h) { ctx.fillStyle = "rgba(233,215,155,.95)"; ctx.fillRect(0, top - Math.round(dpr), w, Math.max(1, Math.round(dpr))); }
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
    if (side && !side.querySelector(":scope > [data-ig-sheen]")) { const k = DOC.createElement("div"); k.setAttribute("data-ig-sheen", ""); k.setAttribute("aria-hidden", "true"); k.appendChild(DOC.createElement("i")); side.insertBefore(k, side.firstChild); }
    if (side && !side.querySelector(":scope > [data-ig-kine]")) { const k = DOC.createElement("div"); k.setAttribute("data-ig-kine", ""); k.setAttribute("aria-hidden", "true"); side.appendChild(k); }
    const scan = DOC.querySelector('[data-tour="hero"] > .pmo-scan');
    if (scan && !scan.querySelector(":scope > [data-v2-micro]")) { const m = DOC.createElement("div"); m.setAttribute("data-v2-micro", ""); m.setAttribute("aria-hidden", "true"); scan.appendChild(m); S.micro = m; }
    else if (scan) S.micro = scan.querySelector(":scope > [data-v2-micro]");
    // phones: the engraving gets its own host, the framed vignette only (so it renders at full device resolution)
    if (scan && coarse && !scan.querySelector(":scope > [data-ig-vig]")) { const g = DOC.createElement("div"); g.setAttribute("data-ig-vig", ""); g.setAttribute("aria-hidden", "true"); scan.insertBefore(g, scan.firstChild); }
  };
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
    for (const m of list) { for (const n of m.addedNodes) if (n.nodeType === 1 && !(n.matches && n.matches("[data-ig-kine], [data-ig-sheen], [data-ig-vig], [data-v2-micro], canvas"))) { scanSoon(160); return; }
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
      else if (html.getAttribute("data-living-hero") === "gl" && hero[2] > 1 && hero[1] < Hh && hero[1] + hero[3] > 0) { M.state = "run"; M.t0 = t; }
    }
    const mp = momentP();
    if ((M.state === "run" || M.state === "stop") && mp >= 1) finish();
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
    // the sidebar's engraved field catches the same pass (a CSS animation that only exists while the light crosses)
    const pass = shz > 0 && !coarse; if (pass !== S.pass) { S.pass = pass; pass ? html.setAttribute("data-ig-pass", "") : html.removeAttribute("data-ig-pass"); }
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

  const heroLive = () => { const s = html.getAttribute("data-living-hero"); return s === "gl" || s === "still"; };
  const stageLive = () => { const s = html.getAttribute("data-living-stage"); return s === "gl" || s === "still"; };
  // the paper behind the whole app
  const appU = { ...common, u_base: rgb(PAGE), u_org: [0, 0, 0, 0], u_mast: () => (frame(), S.mast),
    u_skip: () => ((S.hero ? heroLive() : stageLive()) ? 1 : 0) };
  for (let i = 0; i < N_CARDS; i++) appU["u_c" + i] = () => (frame(), cur(S.cards[i]));
  const appL = layer({ where: "app", name: "app", fragment: PAPER(coarse), uniforms: appU, still: 14, fallback: PAGE, scale: coarse ? 0.4 : 0.5, budget: coarse ? 220000 : 900000, fps: 24, idleFps: 15 });
  // the engraving in the dashboard header, at device resolution
  let heroL = null, stageL = null;
  heroL = layer({ where: coarse ? "[data-ig-vig]" : "hero", name: "hero", fragment: ENGRAVING(false, coarse),
    uniforms: { ...common, ...pads(() => S.pads), u_base: rgb("#FAF8F1"), u_org: () => { const h = frame().hero; return [h[0] + 1, h[1] + 1, innerWidth, innerHeight]; },
      u_rc: rcFor(coarse), u_env: v("env"), u_raw: v("raw"), u_wm: v("wm"), u_fr: () => { const h = frame().hero; return h[2] > 1 ? [h[0] + 15.5, h[1] + 15.5, h[2] - 31, (h[2] < 720 ? 212 : h[3]) - 31] : Z; } },
    still: 14, scale: 2, budget: coarse ? 280000 : 430000, fps: 30, idleFps: 20 });   // the engraving moves slowly: 30 fps is plenty   // (2: full device resolution, also after the engine's software-GL cut)
  // the same engraving through the Projects strip or a project header
  if (!coarse) stageL = layer({ where: '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])', name: "stage", fragment: ENGRAVING(true, coarse),
    uniforms: { ...common, ...pads(() => S.spads), u_base: rgb("#FAF8F1"), u_org: () => { const s = frame().st; return [s[0], s[1], innerWidth, innerHeight]; },
      u_rc: rcFor(coarse), u_env: v("env"), u_raw: [0, 0, 0, 1], u_wm: [0, 0, 0, -1e4], u_fr: () => { const h = frame().st; return h[2] > 1 ? [h[0] + 15.5, h[1] + 15.5, h[2] - 31, h[3] - 31] : Z; } },
    still: 14, scale: coarse ? .8 : 2, budget: coarse ? 160000 : 300000, fps: 30, idleFps: 20 });
  // the kinegram strip at the sidebar's right edge (canvas 2D, full device resolution)
  if (!coarse) layer({ where: "[data-ig-kine]", name: "kine", draw2d: kinegram(), uniforms: { u_k: v("k"), u_k2: v("k2") },
    scale: Math.min(devicePixelRatio || 1, 2), budget: 60000, still: 14, fps: 30, idleFps: 20 });
  scanSoon(50);
  // reduced motion: the still frame is redrawn once the rects are known
  const redrawStill = () => { if (!calm()) return; const n = Math.random(); for (const l of [appL, heroL, stageL]) l && l.set && l.set("u_tick", n); };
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
