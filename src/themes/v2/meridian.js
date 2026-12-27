// Noon (Version 2.0, preview only; schema key "meridian", the round-1 key, kept so a saved choice still finds it).
// REFRACT. Midday sun over clear water. The portal is one pool and its cards are glass blocks standing in it: each one
// throws a soft blue-green shadow and a focused caustic seam onto the pool floor, so the light in the gutters is shaped
// by the UI itself. The floor deepens from the content into the sidebar, the deep end, where sunbeams reach down as
// far as the share of approved projects. The pointer bends the light behind it; a page change sends one ring across
// the floor that lights the KPI rims in turn; once per session the sun climbs to zenith and a drop falls by the figures.
// Three WebGL layers on the shared living engine: the pool behind the app (soft, out of focus, low resolution is fine),
// the dashboard header (the same light in focus, at device resolution, with the frosted plates the figures sit on) and
// the stage (the Projects strip / project header, pale and crisp). Only one of header / stage is ever live at a time.
// The floor is lit by two nets of different size (fine ripples, the long swell) that take turns across it, and three slow
// swells drift over it as lenses, so the net is never one even mesh; on a phone the header opens with a tall band of water.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, font, alive, layer, livingCss, enterCss, GLSL } from "./kit2.js";

// ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Shared: world coordinates are CSS px of the viewport, y up (the app canvas's own space), so the pool behind the app
// and the glints inside the header line up exactly. Rects arrive from the engine in each layer's internal px.
const N_TR = 16, N_CARD = 12;
const TR_DECL = Array.from({ length: N_TR }, (_, i) => `uniform vec4 u_t${i};`).join("");
const TR_SUM = Array.from({ length: N_TR }, (_, i) => `wake(p, u_t${i}, w, we);`).join("");
const CARD_DECL = Array.from({ length: N_CARD }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_SUM = Array.from({ length: N_CARD }, (_, i) => `card(p, u_c${i}, sh, pg, inC, w);`).join("");

const COMMON = `
uniform vec2 u_off; uniform vec2 u_vp;
uniform vec2 u_d1; uniform vec2 u_d2; uniform vec2 u_ph1; uniform vec2 u_ph2; uniform vec2 u_phr; uniform vec2 u_phs;
uniform float u_sharp; uniform float u_sun; uniform float u_appr;
uniform vec4 u_ring; uniform vec4 u_drop; uniform float u_shear; uniform vec4 u_lz; uniform vec2 u_lw;
${TR_DECL}
vec4 WR(vec4 r){ return vec4(r.xy / u_dpr + u_off, r.zw / u_dpr); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
// one pass of the 3x3 neighbourhood that tracks F1 and F2 together; returns F2 - F1 (0 on a cell border)
float vor(vec2 x, vec2 ph){
  vec2 n = floor(x), f = fract(x); float F1 = 9., F2 = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = h22(n + g);
    o = .5 + .38 * sin(6.2831853 * (o + ph));
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < F1) { F2 = F1; F1 = d; } else if (d < F2) { F2 = d; }
  }
  return sqrt(F2) - sqrt(F1);
}
// the same pass, also tracking F3: returns (F2 - F1, F3 - F1); both small at a vertex where three cells meet (a knot)
vec2 vor3(vec2 x, vec2 ph){
  vec2 n = floor(x), f = fract(x); float F1 = 9., F2 = 9., F3 = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = h22(n + g);
    o = .5 + .38 * sin(6.2831853 * (o + ph));
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < F1) { F3 = F2; F2 = F1; F1 = d; } else if (d < F2) { F3 = F2; F2 = d; } else if (d < F3) { F3 = d; }
  }
  float s1 = sqrt(F1); return vec2(sqrt(F2) - s1, sqrt(F3) - s1);
}
// focused light along a caustic line: a hot core whose width and energy vary along the line (narrow = bright, as light
// is conserved), a soft bloom around it, and a burning knot where three cells meet. Returns (core, bloom, knot).
vec3 beam(vec2 v, float w, float en){
  float x = v.x / w;
  float core = en / (1. + x * x * x * x);
  float bloom = en * exp(-v.x * v.x / (w * w * 26.));
  float kn = exp(-v.y * v.y / (w * w * 7.)) * en * en;
  return vec3(core, bloom, kn);
}
// bend the cell lattice with two octaves of slow noise so the net is made of curves, as real caustics are
vec2 bend(vec2 q){
  vec2 a = q / 260. + u_d1 * 1.3; vec2 w = (vec2(vn(a), vn(a + 7.3)) - .5) * 120.;
  #ifndef PHONE
  // a finer, slower warp rounds the cell walls into the soft curves of real caustics
  w += (vec2(vn(q / 78. + u_d2 * .6), vn(q / 78. + 9.1 - u_d2 * .6)) - .5) * 30.;
  #endif
  return q + w;
}
float net(float e, float w){ float c = 1. - smoothstep(0., w, e); c *= c; return c * c * c; }
// The floor is lit by two nets of very different size: a fine one from the small ripples and a large one from the long
// swell. A slow field decides which one rules where, so the floor shows wide luminous cells in one place and a dense
// lace in the next (never one even mesh). Scales in CSS px: shared by the pool, the header and the stage so they line up.
const float SC_FINE = 112., SC_BIG = 262.;
// a caustic line never gets thinner than ~3 render pixels: on a weak device drawing at low resolution the lines stay
// lines instead of dissolving into shimmer (at device resolution this floor is never reached)
float wfl(float w, float sc){ return max(w, 2.8 / (u_dpr * sc)); }
float zsAt(vec2 qb){ return smoothstep(.26, .74, vn(qb / 460. + vec2(cos(6.2831853 * u_phs.y), sin(6.2831853 * u_phs.x)) * .55 + 1.7)); }
// a swell passing over the floor acts as a lens: m < 0 magnifies the net beneath it (bigger, brighter cells), m > 0
// gathers it (a denser lace). |m| < .7 never folds the floor over itself.
vec2 lens(vec2 q, vec2 c, float R, float m, inout float at){ vec2 d = q - c; float g = exp(-dot(d, d) / (R * R)); at += g * -m; return d * m * g; }
// three swells drift across the host (o = its origin, s = its size, world px) over minutes, never leaving it
vec2 swells(vec2 q, vec2 o, vec2 s, inout float at){
  vec2 sc = vec2(0., u_scroll * .12);
  float R = clamp(min(s.x * .2, s.y * .9), 70., 230.);
  // they wander at most ~100 px (on a wide header too), so the floor drifts, never slides
  vec2 A = min(s * .12, vec2(100., 40.));
  vec2 c1 = o + s * vec2(.30, .55) + A * u_lz.xy * vec2(.8, 1.) - sc;
  vec2 c2 = o + s * vec2(.72, .45) + A * u_lz.zw * vec2(.7, 1.) - sc;
  vec2 c3 = o + s * vec2(.52, .40) + A * u_lw * vec2(1., .9) - sc;
  vec2 w = lens(q, c1, R * 1.25, -.48, at) + lens(q, c2, R, -.36, at) + lens(q, c3, R * .8, .52, at);
  return q + w;
}
// the pointer's wake: the light bends where it passed, then stills over 2.5 s with a springy two-cycle wobble
void wake(vec2 p, vec4 s, inout vec2 w, inout float e){
  if (s.w <= 0. || s.z > 2.6) return;
  vec2 d = p - s.xy; float r2 = dot(d, d); if (r2 > 36000.) return;
  float r = sqrt(r2);
  float env = exp(-r2 / 4600.);
  float bend = env * cos(s.z * 5.0265) * exp(-s.z * 1.35);
  float ring = exp(-pow((r - 18. - s.z * 95.) / 12., 2.)) * exp(-s.z * 2.2);
  w += d / (r + 1.) * (bend * 20. + ring * 5.) * s.w;
  e += (env * exp(-s.z * 2.) * .5 + ring * .4) * s.w;
}
// a ring (page change / tap / tab): x, y, age (s), speed (px/s). Returns a signed ripple (crest > 0, trough < 0) and
// bends the light it passes (refraction) through w.
float ringAt(vec2 p, vec4 R, float width, inout vec2 w){
  if (R.z < 0. || R.z > 2.2) return 0.;
  vec2 d = p - R.xy; float r = length(d); float rad = R.z * R.w;
  float x = (r - rad) / width;
  float env = exp(-x * x * 1.6) * (1. - smoothstep(1.1, 2.2, R.z));
  float wv = sin(x * 3.1) * env;
  w += d / (r + 1.) * env * 10.;
  return wv;
}
// the drop at zenith: a splash, then three crests that refract the caustics as they pass
float dropAt(vec2 p, inout vec2 w){
  if (u_drop.z < 0. || u_drop.z > 1.7) return 0.;
  vec2 d = p - u_drop.xy; float r = length(d); float rad = u_drop.z * u_drop.w;
  float inside = smoothstep(rad + 10., rad - 4., r);
  float trail = exp(-max(rad - r, 0.) / 105.);
  float fade = 1. - smoothstep(.8, 1.7, u_drop.z);
  float wv = sin((r - rad) * .2) * inside * trail * fade * 1.3;
  w += d / (r + 1.) * wv * 9.;
  float splash = exp(-r * r / 90.) * (1. - smoothstep(0., .3, u_drop.z)) * 1.4;
  return wv + splash;
}
// sun glitter: sparse sparks that flash briefly on the bright lines (a fast term, so it uses u_time)
float glitter(vec2 p, float cell){
  vec2 c = floor(p / cell); vec2 h = h22(c + 3.7);
  vec2 sp = (c + .2 + .6 * h) * cell; float d = length(p - sp);
  float f = pow(max(0., sin(u_time * (1.3 + 1.7 * h.y) + h.x * 6.2831853)), 24.);
  return f * exp(-d * d / 2.2) * step(.45, h.y);
}
// zenith arrives as a front of light sweeping from the top-left across the whole pool (u_sun 0..1)
float sunAt(vec2 p){ vec2 uv = p / u_vp; float f = uv.x * .62 + (1. - uv.y) * .38; return smoothstep(f - .04, f + .26, u_sun * 1.32); }
float sunPool(vec2 p){
  vec2 uv = p / u_vp;
  vec2 sp = mix(vec2(-.05, .25), vec2(.16, 1.06), u_sun);
  vec2 d = (uv - sp) * vec2(1., 1.3);
  return (.38 + .62 * exp(-dot(d, d) * 1.5)) * (.55 + .45 * u_sun);
}
`;

// The pool behind the whole app: the SAME light as the header, seen out of focus (soft fields only, so it may render at
// low resolution without steps). Cards cast soft blue-green shadows and a soft focused patch; the sidebar is the deep end.
const POOL = GLSL + COMMON + `
uniform vec4 u_side; uniform vec4 u_nav; uniform vec4 u_acct; uniform vec4 u_brand;
uniform float u_lift; uniform vec4 u_lp; uniform float u_lpA; uniform float u_quiet;
${CARD_DECL}
bool inR(vec2 p, vec4 r){ return r.z > 0. && p.x >= r.x && p.x <= r.x + r.z && p.y >= r.y && p.y <= r.y + r.w; }
void card(vec2 p, vec4 r0, inout float sh, inout float pg, inout float inC, inout vec2 w){
  if (r0.z < 1.) return;
  float lf = u_lift * (1. - step(4., length(r0.xy - u_focus.xy) + abs(r0.z - u_focus.z)));
  #ifdef PHONE
  lf = max(lf, u_lpA * (1. - step(4., length(r0.xy - u_lp.xy) + abs(r0.z - u_lp.z))));
  #endif
  vec4 r = WR(r0); vec2 hb = r.zw * .5, c = r.xy + hb;
  float d0 = sdBox(p - c, hb - 14.) - 14.;
  if (d0 < -2.) { inC = 1.; return; }
  if (d0 > 160.) return;
  float ds = sdBox(p - c - vec2(14., -16.) * (1. + .4 * lf), hb - 14.) - 14.;
  sh = max(sh, 1. - smoothstep(-14., 34. * (1. + .5 * lf), ds));
  float far = max(smoothstep(-20., 10., p.x - (c.x + hb.x)), smoothstep(-20., 10., (c.y - hb.y) - p.y));
  // the glass focuses the sun into a soft bright band beyond its shadow, and a patch past its lower right corner
  vec2 F = c + vec2(hb.x, -hb.y) + vec2(.7071, -.7071) * 46.;
  vec2 dF = p - F; float rf = 70. * (1. - .3 * lf);
  float fp = exp(-dot(dF, dF) / (rf * rf));
  pg += (fp * .9 + exp(-pow((ds - 26.) / 15., 2.)) * far * .55) * (1. + 1.6 * lf);
  w += dF * .7 * fp;
}
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; float su = sunAt(p);
  vec4 side = WR(u_side);
  float sideR = side.z > 0. ? side.x + side.z : -1.;
  bool inSide = side.z > 0. && p.x < sideR && p.y > side.y - 2. && p.y < side.y + side.w + 2.;
  vec2 w = vec2(0.); float sh = 0., pg = 0., inC = 0., we = 0.;
  if (!inSide) { ${CARD_SUM} }
  if (inC > .5) { gl_FragColor = vec4(.965, .985, .99, 1.); return; }
  #ifndef PHONE
  ${TR_SUM}
  #else
  wake(p, u_t0, w, we); wake(p, u_t1, w, we); wake(p, u_t2, w, we); wake(p, u_t3, w, we);
  #endif
  float rb = ringAt(p, u_ring, 30., w);
  float db = dropAt(p, w);
  vec2 q = p + w; q.y -= u_scroll * .12;
  #ifdef PHONE
  q.x += u_shear * (q.y - u_vp.y * .5) * .06;
  #endif
  vec2 qb = bend(q);
  float zs = zsAt(qb);
  float e1 = vor(qb / SC_FINE + u_d1, u_ph1);
  #ifndef PHONE
  float e2 = vor(rot(.55) * qb / SC_BIG + u_d2, u_ph2);
  #else
  float e2 = 1.;
  #endif
  // out of focus: gaussian lines ~10-14 px wide, the crossings a little hotter; fine lace and wide cells take turns
  float s1 = exp(-e1 * e1 / .0075), s2 = exp(-e2 * e2 / .0034);
  float caus = s1 * mix(.66, .28, zs) + s2 * mix(.30, .70, zs) + s1 * s2 * .9;
  float glow = exp(-e1 * e1 / .045) * .6 + exp(-e2 * e2 / .05) * .5;
  float region = .45 + .7 * vn(q / 560. + vec2(sin(6.2831853 * u_phr.x), cos(6.2831853 * u_phr.y)) * .9 - u_d2 * .25);
  caus *= region;
  float sun = sunPool(p);
  vec3 col;
  if (inSide) {
    // the deep end: dark water, soft teal light, slanting sunbeams that reach down as far as the approved share
    float sy = clamp((p.y - side.y) / side.w, 0., 1.);
    col = mix(vec3(.012, .082, .108), vec3(.030, .168, .204), sy * sy);
    float u = p.x + (side.y + side.w - p.y) * .2126;
    float ray = (.5 + .5 * sin(u * .045 + 6.2831853 * u_phr.x)) * (.5 + .5 * sin(u * .019 - 6.2831853 * u_phr.y + 1.3));
    ray *= ray;
    float depth = 1. - sy;
    float reach = 1. - smoothstep(u_appr - .16, u_appr + .04, depth);
    float near = (u_pointer.x * u_vp.x < sideR) ? exp(-pow((p.y - u_pointer.y * u_vp.y) / 40., 2.)) * (.35 + u_energy) : 0.;
    vec3 tw = vec3(.52, .90, .94);
    col += vec3(.09, .32, .34) * smoothstep(.12, .9, ray) * reach * (.3 + .7 * sy);
    col += tw * (caus * (.07 + .08 * reach + .10 * near) * (.5 + .5 * sy) + max(rb, 0.) * .14);
    col += vec3(.05, .15, .16) * smoothstep(.55, 1., sy) * (.6 + .4 * su);
    bool txt = inR(p, WR(u_nav)) || inR(p, WR(u_acct)) || inR(p, WR(u_brand));
    float cap = txt ? .075 : .15;
    col *= .74 + .26 * su;
    vec3 lin = pow(col, vec3(2.2)); float L = dot(lin, vec3(.2126, .7152, .0722));
    if (L > cap) col *= pow(cap / L, 1. / 2.2);
  } else {
    // the shallow floor seen through frosted water: pale aqua, the light soft and low in contrast
    float wd = p.x - sideR;
    vec3 base = mix(vec3(.835, .935, .948), vec3(.885, .958, .966), sun);
    if (side.z > 0.) base = mix(vec3(.74, .885, .905), base, smoothstep(0., 260., wd));
    col = mix(base, vec3(.74, .885, .91), (1. - smoothstep(0., .8, glow)) * .30 * (.7 + .3 * region));
    col = mix(col, vec3(.62, .86, .89), clamp(glow * .22, 0., 1.) * (1. - .6 * sh));
    col = mix(col, vec3(.24, .52, .58), sh * .14 + max(-(rb + db), 0.) * .10);
    col = mix(col, vec3(.93, .995, 1.), clamp(pg * .42, 0., .5) * (1. - .7 * sh));
    col = mix(col, vec3(.985, 1., 1.), clamp(caus * (.42 + .30 * sun) * (1. + .8 * pg + min(we, 1.)) * (1. - .75 * sh) + max(rb + db, 0.) * .5, 0., .8));
    // away from the dashboard the pool lies almost still: a pale ground for text and tables, shadows kept
    col = mix(col, mix(vec3(.925, .968, .972), vec3(.80, .90, .915), sh * .55), u_quiet * .84);
    if (side.z > 0.) col = mix(col, vec3(.30, .55, .60), exp(-wd / 34.) * .16);
    col = mix(col, vec3(.66, .78, .81), (1. - su) * .5);
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// The dashboard header: clear noon water at device resolution, every line crisp. The figures sit on frosted glass
// plates the shader draws itself (opaque, so no light ever crosses a figure); each plate stands in the water and throws
// a blue-green shadow with a focused seam of light beyond it.
const HERO = GLSL + COMMON + `
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt; uniform float u_stage;
// on phones the stacked blocks share ONE glass column (from the verdict's top to the total's foot), with hairlines between
float column(vec2 lp){
  vec4 a = u_pv / u_dpr, b = u_pt / u_dpr; if (u_pv.z < 1. || u_pt.z < 1.) return 999.;
  float top = a.y + a.w + 14., bot = b.y - 10.; vec2 hb = vec2((u_res.x / u_dpr - 12.) * .5, (top - bot) * .5);
  return sdBox(lp - vec2(6. + hb.x, bot + hb.y), hb - 18.) - 18.;
}
// phones: the light stays in the band above the column; the slim rims beside the glass are calm water (no stray glints)
float bandOnly(vec2 lp){ if (u_stage < .5 || u_pv.z < 1.) return 1.; float top = (u_pv.y + u_pv.w) / u_dpr + 14.; return smoothstep(top - 26., top + 8., lp.y); }
// on a computer the four groups stand over a white sandbank: shallow, sunlit, almost white water that deepens to
// turquoise towards the edges and the foot of the header (no plate, no frame; the shore is a slow, uneven line)
vec4 slabR(){ float t = max(max(u_pv.y + u_pv.w, u_pc.y + u_pc.w), max(u_ps.y + u_ps.w, u_pt.y + u_pt.w)) / u_dpr + 13., b = u_pv.y;
  if (u_pc.z > 0.) b = min(b, u_pc.y); if (u_ps.z > 0.) b = min(b, u_ps.y); if (u_pt.z > 0.) b = min(b, u_pt.y); b = b / u_dpr - 13.; return vec4(13., b, u_res.x / u_dpr - 26., t - b); }
float plates(vec2 lp){ if (u_stage > .5) return column(lp); if (u_pv.z < 1.) return 999.; vec4 r = slabR(); vec2 hb = r.zw * .5; return sdBox(lp - r.xy - hb, hb - 24.) - 24.; }
float vhair(vec2 lp, vec4 a, vec4 b){ if (a.z < 1. || b.z < 1. || b.x < a.x) return 0.; vec4 r = slabR(); float x = (a.x + a.z + b.x) * .5 / u_dpr;
  return exp(-pow((lp.x - x) * u_dpr / 1.1, 2.)) * smoothstep(r.y + 8., r.y + 30., lp.y) * smoothstep(r.y + r.w - 8., r.y + r.w - 30., lp.y); }
float hair(vec2 lp, vec4 hi, vec4 lo){ if (hi.z < 1. || lo.z < 1. || lo.y + lo.w > hi.y) return 0.; float y = (hi.y + lo.y + lo.w) * .5 / u_dpr;
  return exp(-pow((lp.y - y) * u_dpr / 1.1, 2.)) * smoothstep(30., 44., lp.x) * smoothstep(30., 44., u_res.x / u_dpr - lp.x); }
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; vec2 hs = u_res / u_dpr; float su = sunAt(p);
  float px = 1. / u_dpr;
  float dm = plates(lp), BEV = 1e5;
  float yv = lp.y / hs.y, xv = lp.x / hs.x;
  float sun = sunPool(p);
  // water body: sunlit turquoise at the surface (top), deeper teal toward the lower right
  vec3 deepC = vec3(.075, .45, .56), midC = vec3(.18, .62, .70), surfC = vec3(.50, .84, .87);
  float dep = clamp(yv * .78 + (1. - xv) * .30 - .08 + .12 * sun, 0., 1.);
  vec3 water = mix(deepC, midC, smoothstep(0., .55, dep));
  water = mix(water, surfC, smoothstep(.45, 1.05, dep));
  vec3 col = water;
  if (dm > -BEV) {
    vec2 w = vec2(0.); float we = 0.;
    // how deep it is here: 0 on the sandbank under the figures, 1 out in the lagoon
    float shore = clamp((dm - 2. + (vn(vec2(p.x / 210. + u_d1.x * 6., p.y / 90. - u_d1.y * 6.) * (u_stage > .5 ? 1.9 : 1.)) - .5) * (u_stage > .5 ? 58. : 26.) + (vn(p / 74. - u_d2 * 5.) - .5) * 9.) / (u_stage > .5 ? 62. : 50.), 0., 1.);
    wake(p, u_t0, w, we); wake(p, u_t1, w, we); wake(p, u_t2, w, we); wake(p, u_t3, w, we); wake(p, u_t4, w, we); wake(p, u_t5, w, we);
    wake(p, u_t6, w, we); wake(p, u_t7, w, we); wake(p, u_t8, w, we); wake(p, u_t9, w, we); wake(p, u_t10, w, we); wake(p, u_t11, w, we);
    float rb = ringAt(p, u_ring, 22., w);
    float db = dropAt(p, w);
    float rip = rb + db;
    vec2 q = p + w; q.y -= u_scroll * .12;
    // the water band the swells drift through: the whole header on a computer, the strip above the glass on a phone
    float bTop = (u_stage > .5 && u_pv.z > 0.) ? (u_pv.y + u_pv.w) / u_dpr + 14. : 0.;
    float at = 0.;
    vec2 qb = swells(bend(q), u_off + vec2(0., bTop), vec2(hs.x, hs.y - bTop), at);
    // one slow field sets both how brightly a stretch of floor is lit and which net rules it (bright stretches lie under
    // the long swell, so they carry the wide cells)
    float rgn = vn(q / 520. - u_d2 * .6);
    float zs = smoothstep(.3, .72, rgn);
    // a phone's band is narrow: the same floor seen a little closer to the surface, so its cells come in a richer count
    vec2 qn = qb * (u_stage > .5 ? 1.55 : 1.);
    vec2 v1 = vor3(qn / SC_FINE + u_d1, u_ph1), v2 = vor3(rot(.55) * qn / SC_BIG + u_d2, u_ph2);
    // focus: a slow field along the net. Where it is high the lines pull thin and burn; where low they spread and dim.
    float fA = vn(qb / 170. + u_d1 * 2.6);
    float fB = vn(rot(.9) * qb / 230. - u_d2.yx * 2.4 + 4.2);
    // depth of field: the deep end of the band (lower right) is softer and dimmer, the shallows by the surface crisp
    float dof = mix(1.4, .82, smoothstep(.05, .9, yv * .8 + (1. - xv) * .35));
    float w0 = mix(.075, .0125, su) * dof;
    float mag = clamp(at, 0., 1.);
    float scn = u_stage > .5 ? 1.55 : 1.;
    vec3 b1 = beam(v1, wfl(w0 * mix(1.9, .62, fA), SC_FINE / scn), mix(.16, 1.45, fA * fA * fA) * mix(1.1, .55, zs));
    vec3 b2 = beam(v2, wfl(w0 * .62 * mix(1.9, .7, fB), SC_BIG / scn), mix(.14, 1.5, fB * fB * fB) * mix(.45, 1.2, zs) * (1. + .45 * mag));
    float core = b1.x + b2.x * .95;
    float bloom = b1.y + b2.y * .9;
    // knots: where three cells meet the light piles up; the wide swell's knots burn hottest and carry a broad halo
    float halo = exp(-v2.y * v2.y / (w0 * w0 * .38 * 70.)) * b2.y;
    float knot = (b1.z * .85 + b2.z * 1.5 + b1.y * b2.y * 1.8 + halo * .7) * 1.35;
    // a broad, slow sheet of light from a larger, higher swell: the brilliant patches of a real pool floor
    float sheet = smoothstep(.45, .95, vn(rot(-.35) * qb / 300. + u_d1 * 3.5 + 3.1));
    float region = .62 + .5 * rgn;
    float cell = 1. - smoothstep(0., .5, bloom);
    // the floor: the cells sink a little deeper and cooler, so the light between them reads as light
    col = mix(col, col * vec3(.78, .86, .91), cell * .2);
    // plates throw a blue-green shadow down-right, and focus the sun into a seam just beyond it
    float shp = 0.;
    float seam = 0.;
    col = mix(col, vec3(.035, .30, .38), shp * .42);
    float bo = bandOnly(lp);
    float lit0 = (1. - .65 * shp) * (1. + min(we, 1.)) * (.75 + .4 * sun) * region, lit = lit0 * bo;
    // bloom: an additive aqua-white glow, so the lines light the water around them instead of sitting on it
    col += vec3(.30, .42, .40) * clamp(bloom * .55 + sheet * .22, 0., 1.) * lit0 * mix(.55, 1., bo);
    // shafts of noon light slant down through the water and fade with depth: the floor lies well below the surface
    float ru = lp.x + (hs.y - lp.y) * .42;
    float shaft = (.5 + .5 * sin(ru * .019 + 6.2831853 * u_phs.x)) * (.5 + .5 * sin(ru * .0071 - 6.2831853 * u_phs.y * 2. + 1.3));
    col += vec3(.15, .23, .21) * smoothstep(.22, .95, shaft) * smoothstep(.1, 1., yv) * (1. - .6 * shp) * su * .6;
    // the cores: white, faintly warm where they burn hottest
    float wA = clamp(core * .95 * lit + seam * .65 + max(rip, 0.) * .8, 0., 1.);
    col = mix(col, vec3(1., .995, .975), wA);
    col = mix(col, col * vec3(.72, .82, .86), max(-rip, 0.) * .35);
    // knots flare: a hot warm-white point with its own halo, a hint of dispersion at the rim
    float hot = clamp(knot * lit * (1. + max(rip, 0.)), 0., 2.5);
    col += vec3(.55, .48, .30) * smoothstep(.2, 1.8, hot) * .35 * su;
    col = mix(col, vec3(1., .98, .90), smoothstep(.45, 1.35, hot) * .9 * su);
    float g = glitter(q, 13.) * smoothstep(.35, 1.1, core) * su * bo;
    col = mix(col, vec3(1.), clamp(g, 0., 1.) * .9);
    col = min(col, vec3(1.));
    // the sun's own reflection breathes along the surface at the top
    vec2 gd = (lp - vec2(hs.x * .68, hs.y - 6.)) / vec2(300., 60.);
    float glare = exp(-dot(gd, gd)) * .9 * su;
    col = mix(col, vec3(1., .995, .97), glare * .42);
    {
      // over the sand: the same light, on white; it only ever brightens, so every figure keeps its contrast
      vec3 sand = mix(vec3(.885, .962, .968), vec3(.945, .984, .984), clamp(yv * .7 + sun * .35, 0., 1.));
      sand = mix(sand, vec3(.82, .935, .945), cell * .20);
      sand += vec3(.03, .05, .045) * clamp(bloom, 0., 1.) * region;
      sand = mix(sand, vec3(1.), clamp(core * .9 * region * (1. + min(we, 1.)) + max(rip, 0.) * .6, 0., .95));
      sand = mix(sand, vec3(1., .985, .93), smoothstep(.6, 1.6, knot * region) * .7 * su);
      sand = mix(sand, sand * vec3(.86, .93, .945), max(-rip, 0.) * .4);
      sand = mix(sand, vec3(.20, .55, .62), (u_stage > .5 ? hair(lp, u_pv, u_pc) + hair(lp, u_pc, u_ps) + hair(lp, u_ps, u_pt) : vhair(lp, u_pv, u_pc) + vhair(lp, u_pc, u_ps) + vhair(lp, u_ps, u_pt)) * .26);
      // the floor falls away from the bank: white, aqua, turquoise, teal, each a little deeper than the last
      vec3 shoal = mix(vec3(.70, .925, .935), vec3(.36, .775, .825), smoothstep(.30, .72, shore)); shoal = mix(shoal, vec3(.115, .555, .655), smoothstep(.62, 1.05, shore));
      if (u_stage > .5) shoal = mix(vec3(.70, .925, .935), water, smoothstep(.2, 1., shore));   // a phone: the band of water runs up to the sun
      vec3 lagoon = shoal * (.94 + .12 * rgn) + (min(col, vec3(1.)) - water) * mix(.55, .95, shore);
      col = mix(sand, clamp(lagoon, 0., 1.), smoothstep(.0, .46, shore));
    }
    col = mix(col, vec3(.56, .70, .74), (1. - su) * .45);
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// The Projects strip and the project header: the same water, pale and calm under text (crisp, never dark).
const STAGE = GLSL + COMMON + `
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; vec2 hs = u_res / u_dpr; float su = sunAt(p);
  vec2 w = vec2(0.); float we = 0.;
  wake(p, u_t0, w, we); wake(p, u_t1, w, we); wake(p, u_t2, w, we); wake(p, u_t3, w, we); wake(p, u_t4, w, we); wake(p, u_t5, w, we);
  float rb = ringAt(p, u_ring, 22., w);
  vec2 q = p + w; q.y -= u_scroll * .12;
  float at = 0.;
  vec2 qb = swells(bend(q), u_off, hs, at);
  float rgn = vn(q / 520. - u_d2 * .6);
  float zs = smoothstep(.3, .72, rgn), mag = clamp(at, 0., 1.);
  vec2 v1 = vor3(qb / SC_FINE + u_d1, u_ph1), v2 = vor3(rot(.55) * qb / SC_BIG + u_d2, u_ph2);
  float fA = vn(qb / 170. + u_d1 * 2.6);
  float fB = vn(rot(.9) * qb / 230. - u_d2.yx * 2.4 + 4.2);
  float w0 = mix(.075, .0125, su);
  vec3 b1 = beam(v1, wfl(w0 * mix(1.9, .62, fA), SC_FINE), mix(.14, 1.3, fA * fA * fA) * mix(1.05, .45, zs));
  vec3 b2 = beam(v2, wfl(w0 * .62 * mix(1.9, .7, fB), SC_BIG), mix(.12, 1.35, fB * fB * fB) * mix(.45, 1.15, zs) * (1. + .4 * mag));
  float core = b1.x + b2.x * .95, bloom = b1.y + b2.y * .9, knot = b1.z * .75 + b2.z * 1.3 + b1.y * b2.y * 1.6;
  float region = .55 + .5 * rgn;
  float sun = sunPool(p);
  // pale and calm under text: never darker than the frosted floor, the light only ever brightens it
  vec3 col = mix(vec3(.855, .95, .96), vec3(.905, .97, .977), smoothstep(0., 1., lp.y / hs.y * .7 + sun * .3));
  col = mix(col, vec3(.80, .925, .94), (1. - smoothstep(0., .5, bloom)) * .12);
  col += vec3(.035, .07, .065) * clamp(bloom, 0., 1.) * region;
  col = mix(col, vec3(1.), clamp(core * .92 * region * (1. + min(we, 1.)) + max(rb, 0.) * .6, 0., .95));
  col = mix(col, vec3(1., .985, .93), smoothstep(.6, 1.6, knot * region) * .8 * su);
  float g = glitter(q, 14.) * smoothstep(.4, 1.1, core) * su;
  col = mix(col, vec3(1.), clamp(g, 0., 1.));
  col = mix(col, vec3(.70, .80, .83), (1. - su) * .45);
  gl_FragColor = vec4(col + dither(), 1.);
}`;


let cache = null;

export default function meridian() {
  if (cache) return cache;
  const K = "meridian", H = `html[data-theme="${K}"]`;
  // palette
  const PAGE = "#F4FAFB", HI = "#F0F8F9", TEXT = "#0C2230", SOFT = "#263F4E", MUTED = "#3E5664", DIM = "#475F6B";
  const BLUE = "#0A5E9E", BLUE2 = "#1960BE", SUN = "#EDB23C", AQUA = "#0E8597", DEEP = "#08303E";
  const A = (a) => `rgba(14,133,151,${a})`, B = (a) => `rgba(10,94,158,${a})`, W = (a) => `rgba(255,255,255,${a})`;
  const GLASS = "rgba(232,246,248,0.70)", GLASS2 = "rgba(236,248,250,0.40)";
  const SH = "0 1px 2px rgba(12,34,48,.06), 0 14px 34px -14px rgba(10,94,158,.22)";
  const SPRING = "cubic-bezier(.34,1.56,.64,1)";
  const ringMask = "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)";
  // selectors
  const KPI = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const KPI_SPOT = `${H} [data-tour="kpi-strip"] > div > div[data-spot], ${H} [data-tour="health-cards"] > div > div[data-spot]`;
  const KPI_B = (x) => `${H} [data-tour="kpi-strip"] > div > div${x}, ${H} [data-tour="health-cards"] > div > div${x}`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const RECOLOR = [["37, 211, 102", "#0B7A3B"], ["237, 178, 60", "#8F5A06"], ["232, 166, 60", "#8A5405"], ["216, 176, 74", "#765605"],
    ["34, 196, 168", "#08705F"], ["74, 155, 224", "#1F5FA0"], ["229, 72, 77", "#B42328"], ["14, 143, 110", "#0A7459"], ["185, 116, 10", "#8A5405"], ["217, 118, 26", "#7E4E05"], ["217, 138, 31", "#7E4E05"]];
  const DEEPS = ["[data-pa=hero]", "[data-pt=hero]", "[data-br=hero]", "[data-team-strip]"];
  const D = `${H} :is(${DEEPS.join(",")})`;
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;

  cache = {
    key: K, name: "Aqua", mode: "light", group: "2.0",
    blurb: "Midday sun through clear water. The budget stands in five glass tanks.",
    swatch: { side: DEEP, page: PAGE, hero: "#E8F6F8", accent: BLUE, line: AQUA },
    fonts: [
      font("Schibsted Grotesk", "v2/meridian-schibsted.woff2", "400 900"),
      font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800"),
    ],
    // Schibsted's tabular figures also make . , : % digit-wide; a tiny face from the shared Inter Tight file supplies
    // just those four marks (unicode-range), so figures stay tabular and the punctuation stays tight.
    font: { display: "'Noon Punct', 'Schibsted Grotesk', 'Inter', sans-serif", mono: "'JetBrains Mono', ui-monospace, monospace" },
    type: {
      display: { fontWeight: 700, letterSpacing: "-0.02em" },
      h1: { fontWeight: 650, letterSpacing: "-0.02em" },
      h2: { fontWeight: 650, letterSpacing: "-0.02em" },
      metricXL: { fontFamily: "'Noon Punct', 'Schibsted Grotesk', sans-serif", fontWeight: 650, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: "'Noon Punct', 'Schibsted Grotesk', sans-serif", fontWeight: 650, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: "'Noon Punct', 'Schibsted Grotesk', sans-serif", fontWeight: 600, letterSpacing: "-0.01em", fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontFamily: "'Schibsted Grotesk', sans-serif", fontSize: 10.5, fontWeight: 650, letterSpacing: "0.07em" },
      mono: { fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 8, md: 10, lg: 14, xl: 18 },
    brand: { navy: "#0C4A57", navyDeep: "#062F3A", blue: BLUE, blueBright: BLUE2, gold: SUN, goldDeep: "#D98A1F", goldText: "#8F5A06", blueText: BLUE },
    // one colour per budget step, the same five as the water in the tanks: gold, blue, green, aqua, violet; amber only ever means waiting
    data: { positive: "#1C8551", info: "#2266D4", warning: "#D9761A", danger: "#C42F2F", neutral: "#5E7380", violet: "#7450DC", cyan: "#0C9ABB" },
    dataText: { positive: "#0B6239", warning: "#7E4E05", danger: "#A82A2A", cyan: "#086882", info: "#1B57B8", violet: "#6E4BD8", neutral: "#4E6370" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: "#FFFFFF", surfaceRaised: "#FFFFFF", surfaceHi: HI,
      surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: `linear-gradient(180deg, #0A3640, #06222C)`, sidebarFg: "#E2F3F5", sidebarFgSoft: "#A9CDD4", sidebarFgOn: "#FFFFFF", sidebarName: "#FFFFFF",
      sidebarBorder: "rgba(169,205,212,.16)", sidebarHover: "rgba(127,216,224,.08)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(244,250,251,0.82)",
      border: "rgba(12,34,48,.08)", borderStrong: "rgba(12,34,48,.14)", borderAccent: B(.35),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: "rgba(12,34,48,.16)", inputFocus: BLUE,
      rowAlt: "transparent", rowHover: A(.06), rowActive: A(.10),
      shadowSm: "0 1px 2px rgba(12,34,48,.06)",
      shadow: SH, shadowLg: "0 2px 4px rgba(12,34,48,.06), 0 22px 44px -16px rgba(10,94,158,.30)",
      glowSoft: (c) => `0 0 0 1px ${c}55, ${SH}`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 16px 34px -14px ${c}66`,
      wash: "16", washStrong: "26", badge: "1F", ring: "55", glow: "30",
      goldText: "#8F5A06", cursorLight: A(.05), cursorLightHero: "transparent", ambient: "none",
      hero: GLASS, heroBorder: W(.75),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: "rgba(12,34,48,.10)", heroAccent: BLUE,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: BLUE, blueBright: BLUE2, gold: SUN,
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: "rgba(127,216,224,.13)", navShadow: `inset 0 0 0 1px rgba(127,216,224,.22), inset 0 1px 0 rgba(255,255,255,.08)`, navOn: "#FFFFFF",
      rail: "#7FD8E0", railGlow: "0 0 10px rgba(127,216,224,.55)", tile: "rgba(127,216,224,.12)", icon: "#BFF0F4", hoverIcon: "#FFFFFF", hoverTile: "rgba(127,216,224,.10)",
      tabOn: "#BFF0F4",
      tabArt: `background: radial-gradient(40% 120% at 30% 0%, rgba(127,216,224,.22), transparent 70%), radial-gradient(30% 90% at 80% 100%, rgba(127,216,224,.14), transparent 70%); inset: 0 -40% 0 -40%; animation: noonTabA 16s ease-in-out infinite alternate;`,
    }) + `
@font-face { font-family: 'Noon Punct'; src: url(${import.meta.env.BASE_URL}themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0025, U+002C, U+002E, U+003A-003B; }
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} body, ${H} table { font-variant-numeric: tabular-nums; }
${H} h1, ${H} h2, ${H} h3 { font-variant-numeric: proportional-nums lining-nums; }
/* the bell stays whole: its count sits on the corner, not on the bell */
${H} [data-topbar] button > span[style*="min-width: 15px"] { top: -3px !important; right: -4px !important; }
${H} ::selection { background: ${A(.22)}; color: ${TEXT}; }
${livingCss(K, { see: { shell: "transparent", page: "rgba(244,250,251,0.32)" }, tilt: false })}
${enterCss(K, { rise: 10, ms: 480, step: 40, ease: SPRING })}
${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${n}), ${H}[data-enter] [data-tour="health-cards"] > div:nth-child(${n}) { animation-delay: ${Math.abs(n - 4) * 40}ms; }`).join("\n")}

/* ── the sidebar is the deep end: transparent while the pool is drawn behind it (desktop), deep water otherwise ── */
${H} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${H} [data-sidebar]::before { background: linear-gradient(180deg, rgba(127,216,224,.0), rgba(127,216,224,.0)); }
@media (min-width: 720px) { ${LIVE} [data-sidebar] { background: transparent !important; box-shadow: inset -1px 0 0 rgba(127,216,224,.30), inset -2px 0 10px -6px rgba(127,216,224,.35) !important; } }
${H} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .2s ease, color .2s ease !important; }
${H} [data-sidebar] [data-nav] > div { transition: box-shadow .46s ${SPRING}, background .2s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: 0 0 0 1.5px rgba(127,216,224,.65), 0 0 12px -2px rgba(127,216,224,.5) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: #0D3D49 !important; border-color: rgba(127,216,224,.35) !important; color: #E2F3F5 !important; box-shadow: 0 0 0 3px rgba(6,34,44,.6) !important; }
${H} [data-tour="account-tools"] [data-acct-avatar] { background: linear-gradient(135deg, #7FD8E0, ${BLUE2}) !important; color: #04202A !important; box-shadow: 0 0 0 2px rgba(6,34,44,.8), 0 0 0 3px rgba(127,216,224,.35) !important; }
${H} [data-role-label] { color: #BFF0F4 !important; background: rgba(127,216,224,.12) !important; box-shadow: inset 0 0 0 1px rgba(127,216,224,.28); }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${SUN} !important; color: #2A1A02 !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${SUN} !important; color: #2A1A02 !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: #7FD8E0 !important; opacity: 1 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${AQUA} !important; opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(127,216,224,.07) !important; color: #CDE6EA !important; }

/* section names in the deep end: pale aqua, at full strength (they were gold ink on dark water) */
${H} [data-sidebar] [role="presentation"] > span { color: #9ADCE4 !important; opacity: 1 !important; }
${H} [data-sidebar] [role="presentation"] > div { background: linear-gradient(90deg, rgba(127,216,224,.30), rgba(127,216,224,.04)) !important; }

/* ── the banners the app paints for a dark page (achievements, goals, benefits, team): here they are the same sunlit
   shallows as every other page's header, with white cards standing in them ── */
${D} { position: relative; isolation: isolate; color: ${TEXT} !important; background: linear-gradient(180deg, #F3FBFC, #DDF1F4) !important; border: 1px solid ${W(.75)} !important;
  box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; }
${D} > svg[aria-hidden="true"], ${H} [data-page-hero] > svg[width="360"], ${H} [data-team-strip] > div[aria-hidden="true"]:first-child { display: none !important; }
${D} [style*="color: rgb(255, 255, 255)"] { color: ${TEXT} !important; text-shadow: none !important; } :where(${D} text[style*="fill: rgb(255, 255, 255)"]) { fill: ${TEXT} !important; }
${D} [style*="color: rgba(255, 255, 255"] { color: ${SOFT} !important; } :where(${D} text[style*="fill: rgba(255, 255, 255"]) { fill: ${SOFT} !important; }
${D} [style*="color: rgb(127, 232, 212)"] { color: #0B6239 !important; }
${D} [style*="color: rgb(255, 154, 174)"] { color: #A82A2A !important; }
${D} [style*="filter: brightness"] { filter: none !important; color: ${SOFT} !important; }
${D} [style*="1px solid rgba(255, 255, 255"] { background: rgba(255,255,255,.94) !important; border-color: ${A(.18)} !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${D} [style*="background: rgba(255, 255, 255, 0.12)"]:not([style*="1px solid"]) { background: rgba(12,34,48,.10) !important; }
${D} [role="tab"][aria-selected="true"], ${D} button[aria-pressed="true"] { background: #D6EDF1 !important; box-shadow: inset 0 0 0 1px ${A(.45)} !important; color: ${TEXT} !important; }
${H} [data-sidebar] .pmo-foot-ico > span { color: #FFFFFF; background: #06222C; }
${D} [style*="background: rgba(0, 0, 0"] { background: rgba(12,34,48,.05) !important; }
${D} circle[stroke^="rgba(255"] { stroke: rgba(12,34,48,.12); }
${D} [data-pa-value] { background: linear-gradient(120deg, rgba(255,247,228,.96), rgba(255,255,255,.95) 62%) !important; border-color: rgba(200,140,30,.32) !important; }

/* ── the living budget: a courtyard at noon, set in the same pool ── */
${H} [data-living] { border-color: #FFFFFF !important; border-radius: 18px !important; box-shadow: 0 1px 2px rgba(12,34,48,.08), 0 26px 50px -26px rgba(8,70,92,.50) !important; background: #F5FAFA !important; }

/* panels inside a page header: clear glass, not grey */
${H} [data-page-hero] div[style*="background: rgba(12, 34, 48, 0.05)"] { background: rgba(255,255,255,.62) !important; border-color: ${A(.18)} !important; }
${H} [data-page-hero] b[style*="color: rgb(255, 255, 255)"], ${H} [data-page-hero] strong[style*="color: rgb(255, 255, 255)"], ${H} [data-page-hero] span[style="color: rgb(255, 255, 255);"] { color: ${TEXT} !important; }
${H} div[style*="rgb(6, 47, 58) 0%"][style*="125deg"] > div:first-child { color: #FFD58E !important; }

/* the gold button in a project's header: sunlight, not brown */
${H} [data-tour="detail-hero"] button[style*="background: rgb(126, 78, 5)"] { background: linear-gradient(180deg, #F8BD5C, ${SUN}) !important; color: #2A1A02 !important; border-color: #E09A2B !important; box-shadow: 0 8px 18px -10px rgba(190,120,20,.75), inset 0 1px 0 rgba(255,255,255,.5) !important; }

/* ── today's briefing: a pane of clear glass with the sun in it ── */
${H} [data-ai-briefing] { background: linear-gradient(90deg, rgba(255,250,238,.98), rgba(255,255,255,.98) 26%, rgba(246,252,252,.98)) !important; border: 1px solid #FFFFFF !important; box-shadow: inset 0 -1px 0 ${A(.16)}, ${SH} !important; }
${H} [data-ai-briefing] .aib-aurora { opacity: .35; }
${H} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 36% 30%, #FFE7B0, #F6B54C 58%, #E3942A) !important; box-shadow: 0 0 0 4px rgba(246,181,76,.16), 0 6px 14px -6px rgba(190,120,20,.6) !important; }

/* ── top bar: water-glass, no blur over the living layer ── */
${H} [data-topbar] { border-bottom: 1px solid rgba(12,34,48,.07) !important; box-shadow: 0 1px 0 rgba(255,255,255,.7) inset !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-tour="page-title"] { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: aqua glass over the pool; the glints are drawn inside it, never under a figure ── */
${H} [data-tour="hero"] { box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding: 34px 46px 58px 46px !important; align-items: flex-start !important; border-color: transparent !important; } ${H} [data-tour="hero"] > div[style*="align-self: stretch"][style*="width: 1px"] { display: none; } }
@media (min-width: 1240px) { ${H} [data-tour="hero"] { flex-wrap: nowrap !important; gap: clamp(18px, 2.6vw, 44px) !important; } ${H} [data-tour="hero"] > div:has(.pmo-verdict) { min-width: 0 !important; } }
@media (min-width: 720px) and (max-width: 1599px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: clamp(22px, 8.2vw - 88px, 32px) !important; white-space: nowrap; }
  ${H} [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]), ${H} [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) { max-width: none; flex: 0 0 178px; } }
@media (min-width: 1340px) and (max-width: 1399px) { ${H} [data-tour="hero"] { padding-left: 32px !important; padding-right: 32px !important; } ${H} [data-hero-money] { width: 214px !important; } }
@media (min-width: 1340px) and (max-width: 1599px) { ${H} [data-tour="hero"] { gap: clamp(20px, 13.5vw - 164px, 30px) !important; } ${H} [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) { flex: 0 0 208px !important; } ${H} [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) { flex: 0 0 232px !important; } ${H} [data-tour="hero-cpi-hint"], ${H} [data-tour="hero-spi-hint"] { white-space: nowrap; letter-spacing: -.012em; } }
@media (min-width: 1340px) and (max-width: 1399px) { ${H} [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) { flex-basis: 199px !important; } ${H} [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) { flex-basis: 223px !important; } }
@media (min-width: 720px) and (max-width: 1339px) { ${H} [data-tour="hero"] { padding-left: 40px !important; padding-right: 40px !important; gap: 30px !important; } ${H} [data-tour="hero"] .pmo-verdict { font-size: 20px !important; } }
@media (min-width: 720px) { ${H} [data-tour="hero-cpi-hint"], ${H} [data-tour="hero-spi-hint"] { font-size: 12px !important; } }
${H} [data-hero-money] > div:first-child { background: rgba(12,34,48,.13) !important; height: 6px !important; }
${H} [data-hero-money] > div:last-child { font-size: 12px !important; color: ${SOFT} !important; gap: 8px !important; }
@media (min-width: 720px) { ${H} [data-hero-money] { width: 226px !important; padding-right: 0 !important; } ${H} [data-tour="hero-total"] { padding-right: 0 !important; } }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
@media (min-width: 1600px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 32px !important; } }
${H} .pmo-verdict::before { background: radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0)); opacity: .7; inset: -14px -30px; }
${H} .pmo-hot .pmo-verdict::before { animation: none; }
${H} [data-tour="hero"] > div:not(.pmo-scan), ${H} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
/* the light sweep at the end of the count-up (once per session): a hue glide through the figures, same contrast class */
@keyframes noonSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${H}[data-noon-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${H}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${H}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 38%, #00707F 47%, #005C8A 53%, currentColor 62% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: noonSweep .42s ease-out both; }
${H}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${H}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: the same glass, the water behind them ── */
${H} [data-tour="projects-hero"], ${PHDR} { position: relative; isolation: isolate; }
${H} [data-tour="projects-hero"] { background: ${GLASS2} !important; box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; border-color: ${W(.75)} !important; }
${H} [data-tour="projects-hero"]::before { background: none; }
${H} [data-page-hero] { background: ${GLASS2} !important; box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; }
${PHDR} { background: ${GLASS2} !important; box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; }
${H} [data-tour="detail-hero"] h2 { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
${H} [data-tour="detail-hero"] > div:first-child > div:first-child { width: fit-content; max-width: 100%; padding: 2px 8px; background: ${A(.12)}; color: ${SOFT} !important; border-radius: 6px; box-shadow: inset 0 0 0 1px ${A(.18)}; }

/* ── KPI cards: glass blocks standing in the pool (the card and its figures never move; only the backplate tilts) ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 13px !important; }
@media (min-width: 1760px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${KPI} { background: #FFFFFF !important; transform: none !important; isolation: isolate;
  border-color: var(--edge, ${A(.16)}) !important;
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${A(.18)}, ${SH} !important;
  transition: border-color .4s ease !important; }
${KPI_SPOT} {
  background-image: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${A(.13)}, transparent 70%), radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(127,216,224,.12), transparent 70%) !important; }
${KPI_B("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1;
  background: linear-gradient(180deg, rgba(232,246,248,.85), rgba(255,255,255,0) 34%), linear-gradient(0deg, ${A(.07)}, transparent 42%), radial-gradient(120% 60% at 100% 100%, ${A(.06)}, transparent 60%);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) scale(1.002); transform-origin: 50% 50%; transition: none; }
${KPI_B("::after")} { content: ""; position: absolute; inset: -1px; border-radius: inherit; padding: 1.5px; pointer-events: none; z-index: 3;
  background: linear-gradient(135deg, #FFFFFF, #6FD6E4 38%, ${BLUE2} 75%, #6FD6E4); opacity: 0;
  -webkit-mask: ${ringMask}; -webkit-mask-composite: xor; mask: ${ringMask}; mask-composite: exclude; }
${H}[data-noon-rim] [data-tour="kpi-strip"] > div > div::after, ${H}[data-noon-rim] [data-tour="health-cards"] > div > div::after { animation: noonRim .62s ${SPRING} var(--rim-delay, 0ms) both; }
@keyframes noonRim { 0% { opacity: 0; transform: scale(.985); } 38% { opacity: 1; transform: scale(1.012); } 70% { opacity: .55; transform: scale(.997); } 100% { opacity: 0; transform: scale(1); } }
${H} [data-kpi] > div .pmo-cursor-light { display: none; }
/* the labels get the room the pencil took: the pencil floats in the corner and shows on hover (fine pointers) */
${H} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .02em !important; }
@media (min-width: 720px) {
  ${H} [data-tour="kpi-strip"] > div > div.pmo-near { padding-left: 13px !important; padding-right: 13px !important; }
  ${H} [data-tour="kpi-strip"] .pmo-near div[style*="width: 28px"][style*="height: 28px"] { width: 26px !important; height: 26px !important; }
  ${H} [data-tour="kpi-strip"] .pmo-near div:has(> div[title]) { gap: 7px !important; }
}
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: #FFFFFF !important; z-index: 4; transition: opacity .2s ease !important; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* phones: the pencil steps down to the card's foot, beside "View projects", so the label keeps the whole width */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"] .pmo-near { position: relative; }
  ${H} [data-tour="kpi-strip"] .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; right: 10px; bottom: 9px; width: 30px !important; height: 30px !important; background: #FFFFFF !important; z-index: 4; }
}
${H} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${H} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }

/* ── tab strip: a liquid cerulean bar with a white bead that overshoots and settles ── */
${H} [data-tour="tab-strip"] > div:last-child { height: 3px !important; bottom: -2px !important; border-radius: 3px !important;
  background: linear-gradient(90deg, ${BLUE}, ${BLUE2} 70%, #3FA9D6) !important; box-shadow: 0 2px 10px -1px ${B(.45)} !important;
  transition: left .46s ${SPRING}, width .46s ${SPRING} !important; }
/* loose dim text right under the tabs (the Project Health hint) sits on a plate */
${H} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(244,250,251,.86); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }
${H} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; right: 7px; top: .5px; width: 9px; height: 1.5px; border-radius: 2px; background: #FFFFFF; opacity: .95; }
${H} [data-tour="tab-strip"] { border-bottom-color: rgba(12,34,48,.10) !important; background: rgba(244,250,251,.84); border-radius: 12px 12px 0 0;
  box-shadow: 0 -2px 16px 6px rgba(244,250,251,.42); }

/* ── tables ── */
${H} table thead th { background: ${HI} !important; color: ${MUTED} !important; font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 650 !important;
  font-size: 10.5px !important; letter-spacing: .07em !important; text-transform: uppercase; box-shadow: inset 0 -1px 0 ${A(.22)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: rgba(12,34,48,.06) !important; }
/* tables and lists are solid: text never sits on the water */
${H} table, ${H} [data-tour="projects-table"], ${H} [data-tour="projects-filters"] { background-color: #FFFFFF !important; }
${H} table tbody tr > td { background-color: #FFFFFF; }
${H} table tbody td:first-child { transition: box-shadow .46s ${SPRING}; }
${H} table tbody tr:hover > td { background: ${A(.06)} !important; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${BLUE} !important; }
${H} table [style*="monospace"], ${H} [data-tour="projects-table"] code { font-family: 'JetBrains Mono', monospace !important; color: ${SOFT}; }

/* ── charts: aqua areas, glowing strokes, bars that rise with a springy overshoot ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: rgba(12,34,48,.07) !important; stroke-dasharray: 2 5; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-color: ${AQUA}; stop-opacity: .30; }
${H} #pmoActualFill stop:last-child { stop-color: ${AQUA}; stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${H} #pmoGapFill stop { stop-color: #F2A074; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { filter: drop-shadow(0 0 4px rgba(14,133,151,.35)); }
${H} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: noonBar .52s ${SPRING} backwards; }
${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `${H} .recharts-bar-rectangle:nth-child(${n}) { animation-delay: ${Math.min(360, (n - 1) * 30)}ms; }`).join("\n")}
@keyframes noonBar { from { transform: scaleY(.55); opacity: .3; } }
${H} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${A(.06)} !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${A(.30)} !important; box-shadow: 0 12px 28px -12px rgba(10,94,158,.30) !important; }
${H} [role="tooltip"] { border-color: ${A(.28)} !important; }
${H} .raci-card { background: #FFFFFF !important; }

/* the approved column of a project's budget, in the colour approved has everywhere */
${H} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(16, 42, 71, 0.2)"] { background: ${SUN} !important; } ${H} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(16, 42, 71, 0.38)"] { background: ${BLUE2} !important; }
${H} .evm-wf .evm-growy[style*="linear-gradient"] { background: #1C8551 !important; box-shadow: none !important; }
${H} [data-tour="hero-total"] > div:nth-child(2) { color: ${BLUE2} !important; }
${H} [data-tour="detail-approved"] > div:nth-child(2) { color: #0B6239 !important; }

/* primary buttons: cerulean, they press */
${H} button[style*="background: rgb(10, 94, 158)"], ${H} button[style*="background: rgb(25, 96, 190)"] { color: #FFFFFF !important; }
${H} button:active { scale: .975; }

/* ── phone tab bar: a deep-pool band, two caustic bands drifting, and a sunlit band as wide as the approved share ── */
${H} #pmo-bottom-tabs { background: linear-gradient(180deg, #0B3A45, #062029) !important; border-top: 0 !important; box-shadow: 0 -10px 24px -14px rgba(6,34,44,.55) !important; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 2px; width: calc(var(--noon-appr, .4) * 100%); pointer-events: none; z-index: 0;
  background: linear-gradient(90deg, rgba(237,178,60,.0), ${SUN} 30%, #FFE3A8 92%, #FFFFFF); box-shadow: 0 0 12px 1px rgba(237,178,60,.55); transition: width 4s ease; }
@keyframes noonTabA { from { transform: translate3d(-12%, 0, 0); } to { transform: translate3d(12%, 0, 0); } }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 24px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; top: 0 !important; background: #BFF0F4 !important; box-shadow: 0 0 10px rgba(127,216,224,.7) !important; }

/* ── reduced motion: crisp noon, frozen ── */
${H}[data-calm] #pmo-bottom-tabs::before { animation: none; transform: none; }

/* ── legibility: every word readable against what is really behind it ── */
/* fixed data colours written inline by the app (risk levels, RACI letters, WhatsApp, the gold accent) are tuned for a
   dark page; on this light pool they take the deep version of the same hue (text only; the sidebar and tab bar keep theirs) */
${RECOLOR.map(([c, to]) => `${H} :where([style^="color: rgb(${c})"], [style*="; color: rgb(${c})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *, [data-br-cover], [data-br-cover] *)) { color: ${to} !important; }`).join("\n")}
/* the "View projects" hint sits at full strength in a quiet slate-teal (it was a 55 % ghost) */
${H} [data-kpi] > .pmo-near > div[style*="opacity: 0.55"] { opacity: 1 !important; color: #2F6276 !important; }
/* row actions read at rest; Delete turns red only under the pointer */
${H} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${H} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${MUTED} !important; }
/* counts in filters and tabs, and late days in the bell, at full strength */
${H} [data-tour="updates-list"] [role="group"] button > span, ${H} aside[aria-label="Notifications"] [role="tab"] > span { opacity: 1 !important; }
${H} [data-tour="perf-filters"] button > span, ${H} .ds-tr > div[role="button"] span[style*="opacity: 0.8"] { opacity: 1 !important; }
${H} .pt-chip[aria-pressed="true"] > span { background: rgba(255,255,255,.96) !important; color: ${BLUE} !important; }
${H} aside[aria-label="Notifications"] span.ds-breathe { animation: none !important; opacity: 1 !important; }
/* the unread dot keeps its pulse as a ring of light, never by fading its figure */
@keyframes noonDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(237,178,60,.55); } 60% { box-shadow: 0 0 0 5px rgba(237,178,60,0); } }
${H} .past-dot { animation: noonDot 2.6s ease-out infinite !important; opacity: 1 !important; }
${H}[data-calm] .past-dot { animation: none !important; }
/* PM avatar: the gold disc deepens so its white initial reads */
${H} div[style*="rgb(138, 88, 16)"] { background: linear-gradient(135deg, #B0701A, #6B4108) !important; }
/* badges and buttons in the project header sit on frosted glass, not on the water */
${H} [data-tour="detail-badges"] > span[style*="border"]:not([data-pending-pr]), ${H} [data-pcr-badge] > span, ${H} [data-tour="detail-hero"] button:not([style*="color: rgb(255, 255, 255)"]):not([data-pcr-badge]) { box-shadow: inset 0 0 0 100px rgba(255,255,255,.62) !important; }
/* Updates: the list and the thread are frosted panes standing in the pool */
${H} [data-tour="updates-list"] { background: linear-gradient(180deg, rgba(250,253,253,.94), rgba(244,250,251,.90)) !important; box-shadow: inset -1px 0 0 rgba(14,133,151,.16), 6px 0 24px -18px rgba(10,94,158,.35); }
${H} [data-tour="updates-thread"] { background: rgba(247,252,252,.80) !important; }
${H} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid rgb(237, 178, 60)"] { border-bottom-color: ${BLUE} !important; color: ${BLUE} !important; }

/* small print at full strength: counts on the chosen tab, the investment note, View payments, New on a PDD, initials */
${H} [data-tour="tab-strip"] button > span[style*="color: rgb(25, 96, 190)"] { color: #074A80 !important; }
${H} [data-tour="inv-banner"] { background: linear-gradient(90deg, rgba(247,246,254,.94), rgba(248,252,253,.90)) !important; box-shadow: 0 8px 22px -16px rgba(10,60,90,.45); }
${H} button[data-opens] { opacity: 1 !important; color: ${BLUE} !important; }
${H} .rev-dot { animation: none !important; opacity: 1 !important; }
${H} div[style*="border-radius: 50%"][style*="color: rgb(8, 19, 31)"] { color: #000A12 !important; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-top: 146px !important; }
  ${H} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(244,250,251,.82); border-radius: 12px; padding: 10px 12px; margin: -6px -6px 0; }
  ${H}[data-living-hero="gl"] [data-tour="hero"] > div:has(.pmo-verdict), ${H}[data-living-hero="still"] [data-tour="hero"] > div:has(.pmo-verdict) { background: transparent; }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  /* Top 10: the stage is told by its word; the row of dots gives its room to the amount */
  ${H} .ds-top-list .ds-top-row { grid-template-columns: 24px minmax(0, 1fr) auto !important; gap: 10px !important; padding-left: 0 !important; padding-right: 2px !important; }
  ${H} .ds-top-list .ds-top-row span[role="img"] > span[aria-hidden="true"] { display: none !important; }
  ${H} [data-sidebar] { background: linear-gradient(180deg, #0A3640, #06222C) !important; }
  ${H} [data-sidebar] [data-tour="account-tools"] button { color: #CDE6EA !important; }
  ${H} .pmo-more-tile:not([aria-current]) svg, ${H} .pmo-more-sheet button svg { color: #9FE3EA !important; stroke: #9FE3EA !important; }
}
`,
    live(o) {
      const calm = !!o.calm;
      alive(o, { see: PAGE, tiltMax: 3 });
      start(calm);
    },
  };
  return cache;
}

// ── the living part ─────────────────────────────────────────────────────────────────────────────────────────────────
function start(calm) {
  const html = document.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const phone = coarse || innerWidth < 720;
  const sim = !!window.__PMO_SIM__;
  const STILL = 14;
  const TS = phone ? .5 : .32;   // the water's pace: slow enough that the floor breathes, never churns
  const now = () => performance.now();
  const T0 = now();
  const pp = (v, m) => { const x = v % (2 * m); return m - Math.abs(m - x); };   // ping-pong, never jumps
  const fr = (v) => v - Math.floor(v);
  const tri = (v) => 4 * Math.abs(fr(v) - .5) - 1;

  // ── shared frame state (computed once per frame, read by both layers) ──
  const S = {
    stamp: -1, t: STILL, trail: [], tr: [], ring: null, drop: null,
    lift: { v: 0, w: 0, t: 0 }, lp: { v: 0, w: 0, t: 0, rect: null }, shear: { v: 0, w: 0, t: 0 },
    appr: { v: .4, t: .4 }, sharp: 1, sun: 1,
    mo: { state: "done", t0: 0, k: 1, base: 0, at: 0, rimDone: false, sweepDone: false },
    lastScroll: null, lastScrollT: 0, quiet: -1, quietT: -1,
  };
  let app = null, hero = null, stage = null;
  const appH = () => { const c = app && app.canvas; return (c && c._hr && c._hr.height) || innerHeight; };
  const toW = (x, y) => [x, appH() - y];

  // the moment (once per session; never in the simulation; reduced motion shows its end)
  const MKEY = "pmo-v2-moment-meridian";
  let seen = false; try { seen = !!sessionStorage.getItem(MKEY); } catch {}
  if (!seen && !calm && !sim) S.mo.state = "wait";
  if (S.mo.state === "wait") { S.sharp = 0; S.sun = 0; }

  const springStep = (s, target, dt, k = 170, c = 14) => { const a = k * (target - s.v) - c * s.w; s.w += a * dt; s.v += s.w * dt; };

  function step() {
    const n = now(); if (n - S.stamp < 4) return; const dt = S.stamp < 0 ? 0 : Math.min(.05, (n - S.stamp) / 1000); S.stamp = n;
    const t = calm ? STILL : (n - T0) / 1000; S.t = t;
    // springs
    springStep(S.lift, S.lift.t, dt); springStep(S.lp, S.lp.t, dt); springStep(S.shear, S.shear.t, dt, 120, 11);
    S.shear.t *= Math.exp(-dt * 6);
    // the bound parameter eases over 4 s
    S.quiet += (Math.max(0, S.quietT) - S.quiet) * (1 - Math.exp(-dt / .35));
    S.appr.v += (S.appr.t - S.appr.v) * (calm ? 1 : 1 - Math.exp(-dt / 1.4));
    // trail: ages; weights fade with age and as samples get pushed out
    const tr = []; const L = S.trail.length;
    for (let i = 0; i < L; i++) { const s = S.trail[i]; const age = (n - s.t) / 1000; const rank = L - 1 - i;
      const wgt = Math.min(1, (16 - rank) / 4) * (age < 2.6 ? 1 : 0); tr.push([s.x, appH() - s.y, age, Math.max(0, wgt)]); }
    S.tr = tr;
    moment(n);
  }

  function moment(n) {
    const M = S.mo;
    if (M.state === "done") { S.sharp = 1; S.sun = 1; return; }
    if (M.state === "wait") {
      if (n - (M.at || 0) < 250) return; M.at = n;
      if (html.getAttribute("data-living-app") !== "gl") return;
      const h = document.querySelector('[data-tour="hero"]'); if (!h) return;
      const r = h.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
      // the drop lands in the gap between SPI and the total
      const spi = h.querySelector('div:has(> [data-tour="hero-spi-hint"])'), tot = h.querySelector('[data-tour="hero-total"]');
      let x = r.left + r.width * .78, y = r.top + r.height * .5;
      if (spi && tot) { const a = spi.getBoundingClientRect(), b = tot.getBoundingClientRect();
        x = b.left > a.right + 10 ? (a.right + b.left) / 2 : (a.left + a.right) / 2; y = Math.max(r.top + 16, Math.min(a.top, b.top) - 22); }
      M.drop = { x, y }; M.state = "run"; M.t0 = n; M.k = 1; M.base = 0;
      const fast = () => { if (M.state !== "run") return; const tm = mt(now()); M.base = tm; M.t0 = now(); M.k = Math.max(1, (3 - tm) / .3); };
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((e) => addEventListener(e, fast, { passive: true, once: true }));
      return;
    }
    const tm = mt(n);
    const e = Math.min(1, tm / 1.6); const ez = e * e * (3 - 2 * e);
    S.sharp = ez; S.sun = ez;
    if (tm >= 1.6) {
      const age = (tm - 1.6);
      const [wx, wy] = toW(M.drop.x, M.drop.y);
      S.drop = [wx, wy, age, 520];
      if (!M.rimDone) { M.rimDone = true; rims(M.drop.x, M.drop.y, 520, 0, 1 / M.k); }
    }
    if (tm >= 2.3 && !M.sweepDone) { M.sweepDone = true; html.setAttribute("data-noon-sweep", ""); setTimeout(() => html.removeAttribute("data-noon-sweep"), 900); }
    if (tm >= 3) { M.state = "done"; S.drop = null; S.sharp = 1; S.sun = 1; try { sessionStorage.setItem(MKEY, "1"); } catch {} }
  }
  const mt = (n) => S.mo.base + (n - S.mo.t0) / 1000 * S.mo.k;

  // KPI rims brighten in turn as a wave reaches them (delays from each card's distance to the source)
  let rimTimer = 0;
  function rims(x, y, speed, elapsed, scale = 1) {
    const cards = document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');
    if (!cards.length) return;
    let maxD = 0;
    cards.forEach((c) => { const r = c.getBoundingClientRect(); const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      const delay = Math.max(0, (d / speed - elapsed) * 1000 * scale); maxD = Math.max(maxD, delay); c.style.setProperty("--rim-delay", Math.round(delay) + "ms"); });
    html.removeAttribute("data-noon-rim"); requestAnimationFrame(() => html.setAttribute("data-noon-rim", ""));
    clearTimeout(rimTimer); rimTimer = setTimeout(() => html.removeAttribute("data-noon-rim"), maxD + 900);
  }

  // ── uniforms ──
  const vec4s = (arr, i) => () => { step(); return S.tr[i] || [0, 0, 9, 0]; };
  const common = (layerRef) => {
    const u = {
      u_off: () => { const h = layerRef(); const c = h && h.canvas; const r = c && c._hr; if (!r || h === app) return [0, 0]; return [r.left, appH() - r.top - r.height]; },
      u_vp: () => [innerWidth, appH()],
      u_d1: () => { step(); return [pp(S.t * TS * .0062, 40), pp(S.t * TS * .0024, 40)]; },
      u_d2: () => [-pp(S.t * TS * .0052, 40) + 7.3, pp(S.t * TS * .0018, 40) + 3.1],
      u_ph1: () => [fr(S.t * TS / 132.4), fr(S.t * TS / 167.2)],
      u_ph2: () => [fr(S.t * TS / 151.5 + .37), fr(S.t * TS / 192.9 + .11)],
      u_phr: () => [fr(S.t / 21), fr(S.t / 29)],
      u_phs: () => [fr(S.t * TS / 71), fr(S.t * TS / 97)],
      // the swells wander at a steady pace (triangle waves in -1..1), so the floor never speeds up or stalls
      u_lz: () => [tri(S.t * TS / 300 + .1), tri(S.t * TS / 410 + .6), tri(S.t * TS / 350 + .35), tri(S.t * TS / 470 + .8)],
      u_lw: () => [tri(S.t * TS / 380 + .45), tri(S.t * TS / 330 + .2)],
      u_sharp: () => S.sharp, u_sun: () => S.sun, u_appr: () => S.appr.v,
      u_ring: () => { if (!S.ring) return [0, 0, -1, 0]; const age = (now() - S.ring.t) / 1000; if (age > 2.2) { S.ring = null; return [0, 0, -1, 0]; } const [x, y] = toW(S.ring.x, S.ring.y); return [x, y, age, S.ring.v]; },
      u_drop: () => S.drop || [0, 0, -1, 0],
      u_shear: () => S.shear.v,
    };
    for (let i = 0; i < N_TR; i++) u["u_t" + i] = vec4s(S.tr, i);
    return u;
  };

  // the approved share binds the depth of the sunbeams (and the phone tab bar's sunlit band)
  const setAppr = (v) => { if (!(v >= 0 && v <= 1)) return; S.appr.t = v; if (calm) S.appr.v = v;
    html.style.setProperty("--noon-appr", v.toFixed(3)); if (calm && app) app.set("u_appr", v); };
  const readAppr = () => {
    const pf = window.__PMO_PORTFOLIO__; if (pf && pf.approvedShare >= 0) return setAppr(pf.approvedShare);
    const el = document.querySelector('[data-kpi="approved"]'); if (!el) return;
    const m = (el.textContent || "").match(/(\d+)\s*of\s*(\d+)/); if (m && +m[2] > 0) setAppr(+m[1] / +m[2]);
  };
  addEventListener("pmo:portfolio", (e) => { const d = e && e.detail; if (d && d.approvedShare >= 0) setAppr(d.approvedShare); });
  html.style.setProperty("--noon-appr", ".4");
  readAppr(); setInterval(() => { if (!document.hidden) readAppr(); }, 2000);

  // the pool shows on the dashboard; on every other page it lies almost still under a veil, so text and tables rest on calm
  const where = () => { const q = document.querySelector('[data-tour="hero"], #pmo-login') ? 0 : 1; if (q === S.quietT) return; S.quietT = q; if (calm || S.quiet < 0) S.quiet = q; if (calm && app) app.set("u_quiet", q); };
  setInterval(where, 200);
  // ── layers ──
  const SEL = (n) => `${n === 1 ? '[data-tour="kpi-strip"] > [data-living], ' : ""}[data-tour="kpi-strip"] > div:nth-child(${n}) > div, [data-tour="health-cards"] > div:nth-child(${n}) > div`;
  const rects = {
    u_side: "[data-sidebar]", u_nav: "[data-sidebar] > nav", u_acct: '[data-sidebar] [data-tour="account-tools"]', u_brand: '[data-sidebar] > [data-tour="brand"]',
  };
  const plates = {
    u_pv: '[data-tour="hero"] > div:has(.pmo-verdict)', u_pc: '[data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"])',
    u_ps: '[data-tour="hero"] div:has(> [data-tour="hero-spi-hint"])', u_pt: '[data-tour="hero"] div:has(> [data-tour="hero-total"])',
  };
  for (let i = 0; i < 7; i++) rects["u_c" + i] = SEL(i + 1);
  rects.u_c7 = '[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  rects.u_c8 = '.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]';
  rects.u_c9 = ".pmo-page .pmo-reveal > div";
  rects.u_c10 = ".pmo-page .pmo-reveal + .pmo-reveal > div";
  rects.u_c11 = ".pmo-page .pmo-card-in:not(tr), [data-tour=\"projects-filters\"]";

  const appU = common(() => app);
  appU.u_lift = () => S.lift.v; appU.u_quiet = () => Math.max(0, S.quiet);
  appU.u_lp = () => { const r = S.lp.rect; if (!r || !app || !app.canvas) return [0, 0, 0, 0]; const c = app.canvas, k = c.width / (c._hr ? c._hr.width : innerWidth);
    return [r.left * k, (appH() - r.bottom) * k, r.width * k, r.height * k]; };
  appU.u_lpA = () => Math.max(0, S.lp.v);
  // the pool behind the app is soft light only, so it may stay at low resolution; the header and the stage are crisp
  app = layer({ where: "app", name: "app", fragment: (phone ? "#define PHONE\n" : "") + POOL, uniforms: appU, rects, fallback: "#F4FAFB",
    still: STILL, scale: phone ? .4 : .5 });

  const heroU = common(() => hero);
  heroU.u_stage = phone ? 1 : 0;
  hero = layer({ where: "hero", name: "hero", fragment: HERO, uniforms: heroU, still: STILL, scale: "device", rects: plates });

  const stageU = common(() => stage);
  stage = layer({ where: '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"]), [data-page-hero], [data-pa=hero], [data-pt=hero], [data-br=hero]', name: "stage", fragment: STAGE, uniforms: stageU,
    still: STILL, scale: "device" });

  // an entrance has just ended: the cards stand where they will stay, so their shadows on the pool floor are measured again
  let reT = 0; const again = () => { clearTimeout(reT); reT = setTimeout(() => { let n = document.querySelector(".pmo-page [data-living], .pmo-page [data-tour], .pmo-page section, .pmo-page .pmo-reveal > div");
    while (n && n !== document.body && !(n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY))) n = n.parentElement;
    if (n && n !== document.body) n.dispatchEvent(new Event("scroll")); }, 120); };
  document.addEventListener("animationend", (e) => { if (e.target && e.target.closest && e.target.closest(".pmo-page") && !e.target.closest("[data-living]")) again(); }, { passive: true });
  // …and when something above them grew or shrank (the briefing arriving) without a scroll or a resize
  let restY = null, restEl = null; setInterval(() => { if (document.hidden) return; const c = document.querySelector('[data-living], [data-tour="kpi-strip"] > div > div, .pmo-page .pmo-reveal > div'); if (!c) { restY = null; return; }
    let n = c.parentElement; while (n && n !== document.body && !(n.scrollTop || (n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY)))) n = n.parentElement;
    const y = Math.round(c.getBoundingClientRect().top + (n ? n.scrollTop : 0)); if (c !== restEl || Math.abs(y - restY) > 1) again(); restEl = c; restY = y; }, 800);
  if (calm) return;
  chartLife();
  if (phone) { let open = false; setInterval(() => { const sb = document.querySelector("[data-sidebar]"); if (innerWidth >= 720) return;
    // the sheet is taken off the page when it closes: no sheet means closed, or the pool would stay paused for good
    const r = sb && sb.getBoundingClientRect(), o = !!r && r.right > 40 && r.left > -20; if (o === open) return; open = o; o ? app.pause() : app.resume(); }, 400); }

  // ── input: the wake, the hover lift, long-press, taps, nav and tab rings, phone scroll shear ──
  const CARD_SEL = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  const push = (x, y) => { const tr = S.trail, last = tr[tr.length - 1], n = now();
    if (last && (Math.hypot(x - last.x, y - last.y) < 36 || n - last.t < 60) && n - last.t < 120) return;
    if (last && Math.hypot(x - last.x, y - last.y) < 8) return;
    tr.push({ x, y, t: n }); if (tr.length > N_TR) tr.shift(); };
  if (!coarse) {
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") push(e.clientX, e.clientY); }, { passive: true });
    let over = null;
    addEventListener("pointerover", (e) => { const c = e.target && e.target.closest && e.target.closest(CARD_SEL); if (c !== over) { over = c; S.lift.t = c ? 1 : 0; } }, { passive: true });
    document.addEventListener("pointerleave", () => { over = null; S.lift.t = 0; }, { passive: true });
  } else {
    addEventListener("touchmove", (e) => { const t = e.touches && e.touches[0]; if (t) push(t.clientX, t.clientY); }, { passive: true });
    let lpT = 0;
    addEventListener("touchstart", (e) => { const t = e.touches && e.touches[0]; if (!t) return;
      S.ring = { x: t.clientX, y: t.clientY, t: now(), v: 260 };
      const c = e.target && e.target.closest && e.target.closest(CARD_SEL); clearTimeout(lpT);
      if (c) lpT = setTimeout(() => { S.lp.rect = c.getBoundingClientRect(); S.lp.t = 1; }, 450); }, { passive: true });
    const endLp = () => { clearTimeout(lpT); S.lp.t = 0; };
    addEventListener("touchend", endLp, { passive: true }); addEventListener("touchcancel", endLp, { passive: true });
    addEventListener("touchmove", () => { clearTimeout(lpT); if (S.lp.t) S.lp.t = 0; }, { passive: true });
    // scroll velocity shears the caustics like water sloshing, then they spring still
    document.addEventListener("scroll", (e) => { const el = e.target && e.target.nodeType === 1 ? e.target : document.scrollingElement; if (!el) return;
      const n = now(), y = el.scrollTop; if (S.lastScroll != null && n - S.lastScrollT < 200) { const v = (y - S.lastScroll) / Math.max(8, n - S.lastScrollT);
        S.shear.t = Math.max(-1.2, Math.min(1.2, S.shear.t * .6 + v * .35)); } S.lastScroll = y; S.lastScrollT = n; }, { passive: true, capture: true });
  }
  // a page change: one ring leaves the active nav item and crosses the floor in 1.4 s; the KPI rims light as it passes
  document.addEventListener("click", (e) => {
    const nav = e.target && e.target.closest && e.target.closest("[data-nav]");
    const tab = !nav && e.target && e.target.closest && e.target.closest("[data-tab]");
    const el = nav || tab; if (!el) return;
    const r = el.getBoundingClientRect(); const x = nav ? r.right - 12 : r.left + r.width / 2, y = r.top + r.height / 2;
    const v = nav ? 1300 : 700;
    S.ring = { x, y, t: now(), v };
    setTimeout(() => rims(x, y, v, .35), 350); setTimeout(again, 1000); setTimeout(again, 2000);
  }, { capture: true, passive: true });

  // the 1 px light-catching edge of each KPI card follows the low-frequency light (2 Hz, 400 ms transition)
  if (!coarse) setInterval(() => {
    if (document.hidden) return;
    const cards = document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div'); if (!cards.length) return;
    const t = (now() - T0) / 1000;
    cards.forEach((c, i) => { const s = .5 + .5 * Math.sin(t * .55 + i * .9) * Math.cos(t * .23 - i * .4);
      const a = (.14 + .30 * s * S.sun).toFixed(2); const v = `rgba(${Math.round(14 + 80 * s)},${Math.round(133 + 60 * s)},${Math.round(151 + 50 * s)},${a})`;
      if (c._edge !== v) { c._edge = v; c.style.setProperty("--edge", v); } });
  }, 500);
}


// Alive data: when a line chart lands, its last point sends out ONE ripple; every 14 s a wave of light glides along
// the cumulative line (an overlay stroke that exists only while it plays). Paths are read once per chart, never per frame.
function chartLife() {
  const NS = "http://www.w3.org/2000/svg", seen = new WeakSet();
  const curves = () => document.querySelectorAll(".recharts-area-curve, .recharts-line-curve");
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.bottom > 0 && r.top < innerHeight; };
  const ripple = (path) => {
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len) return;
    const pt = path.getPointAtLength(len), c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.setAttribute("r", "4"); c.setAttribute("fill", "none");
    c.setAttribute("stroke", "#0E8597"); c.setAttribute("stroke-width", "1.5"); c.style.pointerEvents = "none";
    c.style.transformBox = "fill-box"; c.style.transformOrigin = "center";
    path.parentNode.appendChild(c);
    const a = c.animate([{ transform: "scale(.6)", opacity: .9 }, { transform: "scale(4.2)", opacity: 0 }], { duration: 1100, easing: "cubic-bezier(.2,.7,.3,1)" });
    a.onfinish = () => c.remove();
  };
  const wave = (path) => {
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len || len < 80) return;
    const o = path.cloneNode(false); o.removeAttribute("class"); o.setAttribute("fill", "none"); o.setAttribute("stroke", "#FFFFFF");
    o.setAttribute("stroke-width", "2.5"); o.setAttribute("stroke-linecap", "round"); o.style.pointerEvents = "none";
    o.style.filter = "drop-shadow(0 0 4px rgba(127,216,224,.9))"; o.setAttribute("stroke-dasharray", `70 ${len + 80}`);
    path.parentNode.appendChild(o);
    const a = o.animate([{ strokeDashoffset: 70 }, { strokeDashoffset: -len }], { duration: 1600, easing: "cubic-bezier(.45,0,.25,1)" });
    a.onfinish = () => o.remove();
  };
  setInterval(() => {
    if (document.hidden) return;
    curves().forEach((p) => { if (seen.has(p)) return; if (!visible(p)) return; seen.add(p); setTimeout(() => ripple(p), 1300); });
  }, 1200);
  setInterval(() => {
    if (document.hidden) return;
    const solid = [...curves()].filter((p) => !p.getAttribute("stroke-dasharray") && visible(p));
    if (solid[0]) wave(solid[0]);
  }, 14000);
}
