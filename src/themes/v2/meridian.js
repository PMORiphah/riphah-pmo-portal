// Noon (Version 2.0, preview only; schema key "meridian", the round-1 key, kept so a saved choice still finds it).
// REFRACT. Midday sun over clear water. The portal is one pool and its cards are glass blocks standing in it: each one
// throws a soft blue-green shadow and a focused caustic seam onto the pool floor, so the light in the gutters is shaped
// by the UI itself. The floor deepens from the content into the sidebar, the deep end, where sunbeams reach down as
// far as the share of approved projects. The pointer bends the light behind it; a page change sends one ring across
// the floor that lights the KPI rims in turn; once per session the sun climbs to zenith and a drop falls by the figures.
// Two WebGL layers (the pool behind the app, crisp glints inside the dashboard header) on the shared living engine.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, font, alive, layer, livingCss, enterCss, GLSL } from "./kit2.js";

// ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Shared: world coordinates are CSS px of the viewport, y up (the app canvas's own space), so the pool behind the app
// and the glints inside the header line up exactly. Rects arrive from the engine in each layer's internal px.
const N_TR = 16, N_CARD = 12;
const TR_DECL = Array.from({ length: N_TR }, (_, i) => `uniform vec4 u_t${i};`).join("");
const TR_SUM = Array.from({ length: N_TR }, (_, i) => `wake(p, u_t${i}, w, we);`).join("");
const CARD_DECL = Array.from({ length: N_CARD }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_SUM = Array.from({ length: N_CARD }, (_, i) => `card(p, u_c${i}, ${i === 7 ? "0." : "1."}, sh, pg, rim, inC, w);`).join("");

const COMMON = `
uniform vec2 u_off; uniform vec2 u_vp;
uniform vec2 u_d1; uniform vec2 u_d2; uniform vec2 u_ph1; uniform vec2 u_ph2; uniform vec2 u_phr;
uniform float u_sharp; uniform float u_sun; uniform float u_appr;
uniform vec4 u_ring; uniform vec4 u_drop; uniform float u_shear;
${TR_DECL}
vec4 WR(vec4 r){ return vec4(r.xy / u_dpr + u_off, r.zw / u_dpr); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
// one pass of the 3x3 neighbourhood that tracks F1 and F2 together; returns F2 - F1 (0 on a cell border)
float vor(vec2 x, vec2 ph){
  vec2 n = floor(x), f = fract(x); float F1 = 9., F2 = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = h22(n + g);
    o = .5 + .41 * sin(6.2831853 * (o + ph));
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < F1) { F2 = F1; F1 = d; } else if (d < F2) { F2 = d; }
  }
  return sqrt(F2) - sqrt(F1);
}
// bend the cell lattice with two octaves of slow noise so the net is made of curves, as real caustics are
vec2 bend(vec2 q){
  vec2 a = q / 260. + u_d1 * 3.4; vec2 w = (vec2(vn(a), vn(a + 7.3)) - .5) * 120.;
  #ifndef PHONE
  w += 11. * vec2(sin(q.y / 41. + 6.2831853 * u_phr.x), cos(q.x / 47. - 6.2831853 * u_phr.y));
  #endif
  return q + w;
}
float net(float e, float w){ float c = 1. - smoothstep(0., w, e); c *= c; return c * c * c; }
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

// The pool behind the whole app.
const POOL = GLSL + COMMON + `
uniform vec4 u_side; uniform vec4 u_nav; uniform vec4 u_acct; uniform vec4 u_brand; uniform vec4 u_hero; uniform vec4 u_dh;
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
uniform float u_lift; uniform vec4 u_lp; uniform float u_lpA;
${CARD_DECL}
bool inR(vec2 p, vec4 r){ return r.z > 0. && p.x >= r.x && p.x <= r.x + r.z && p.y >= r.y && p.y <= r.y + r.w; }
float prot(vec2 p, vec4 r){ if (r.z < 1.) return 1.; r = WR(r); vec2 hb = r.zw * .5; return smoothstep(0., 12., sdBox(p - r.xy - hb, hb - 6.) - 18.); }
float protV(vec2 p, vec4 r){ if (r.z < 1.) return 1.; r = WR(r); vec2 hb = r.zw * .5; return smoothstep(0., 12., sdBox(p - r.xy - hb, hb + vec2(-2., 18.)) - 18.); }
// a glass block standing in the pool: soft blue-green shadow down-right, a focused seam beyond it, a focal patch
void card(vec2 p, vec4 r0, float op, inout float sh, inout float pg, inout float rim, inout float inC, inout vec2 w){
  if (r0.z < 1.) return;
  float lf = u_lift * (1. - step(4., length(r0.xy - u_focus.xy) + abs(r0.z - u_focus.z)));
  #ifdef PHONE
  lf = max(lf, u_lpA * (1. - step(4., length(r0.xy - u_lp.xy) + abs(r0.z - u_lp.z))));
  #endif
  vec4 r = WR(r0); vec2 hb = r.zw * .5, c = r.xy + hb;
  float d0 = sdBox(p - c, hb - 14.) - 14.;
  if (d0 < -3.) { inC = max(inC, op); return; }
  if (d0 > 150.) return;
  vec2 sdir = vec2(.7071, -.7071);
  float ds = sdBox(p - c - vec2(16., -16.) * (1. + .35 * lf), hb - 14.) - 14.;
  sh = max(sh, (1. - smoothstep(-8., 26. * (1. + .5 * lf), ds)) * (.85 + .15 * smoothstep(0., 40., -d0 + 40.)));
  float far = max(smoothstep(-12., 6., p.x - (c.x + hb.x)), smoothstep(-12., 6., (c.y - hb.y) - p.y));
  float tight = 1. - .38 * lf;
  float seam = exp(-pow((ds - 13.) / (11. * tight), 2.)) * far;
  // the glass focuses the sun into a crisp bright bar just beyond its shadow, shimmering with the water
  float bar = exp(-pow((ds - 21.) / (4.5 * tight), 2.)) * far;
  vec2 F = c + vec2(hb.x, -hb.y) + sdir * 42.;
  vec2 dF = p - F; float rf = 64. * tight;
  float fp = exp(-dot(dF, dF) / (rf * rf));
  pg += (seam * .75 + fp) * (1. + 1.8 * lf) + lf * exp(-max(d0, 0.) / 22.) * 1.3;
  float nearS = max(smoothstep(6., -10., p.x - (c.x - hb.x)), smoothstep(-6., 10., p.y - (c.y + hb.y)));
  rim = max(rim, exp(-pow((d0 - 2.5) / 3.5, 2.)) * nearS * (1. + .6 * lf));
  rim = max(rim, bar * (.55 + .45 * lf));
  pg += bar * .8;
  w += dF * .85 * fp + (p - c) * .05 * seam;
}
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; float su = sunAt(p);
  vec4 side = WR(u_side);
  float sideR = side.z > 0. ? side.x + side.z : -1.;
  bool inSide = side.z > 0. && p.x < sideR && p.y > side.y - 2. && p.y < side.y + side.w + 2.;
  vec2 w = vec2(0.); float sh = 0., pg = 0., rim = 0., inC = 0., we = 0.;
  if (!inSide) { ${CARD_SUM} }
  // under a solid card nothing shows: skip the water (and the wake, rings and drop) there
  if (inC > .5) { gl_FragColor = vec4(.96, .98, .985, 1.); return; }
  #ifndef PHONE
  ${TR_SUM}
  #else
  wake(p, u_t0, w, we); wake(p, u_t1, w, we); wake(p, u_t2, w, we); wake(p, u_t3, w, we); wake(p, u_t4, w, we); wake(p, u_t5, w, we);
  #endif
  float rb = ringAt(p, u_ring, 26., w);
  float db = dropAt(p, w);
  float rip = rb + db;
  vec2 q = p + w; q.y -= u_scroll * .12;
  #ifdef PHONE
  q.x += u_shear * (q.y - u_vp.y * .5) * .06;
  #endif
  float wid = mix(.46, .11, su) * (1. + .5 * sin(q.x / 113. + q.y / 157. + 6.2831853 * u_phr.y) * sin(q.y / 89. - 6.2831853 * u_phr.x));
  vec2 qb = bend(q);
  float e1 = vor(qb / 150. + u_d1, u_ph1);
  float k1 = net(e1, wid * .62), g1 = net(e1, wid * 2.6);
  #ifndef PHONE
  float e2 = vor(rot(.55) * qb / 196. + u_d2, u_ph2);
  float k2 = net(e2, wid * .70), g2 = net(e2, wid * 2.7);
  float caus = k1 * .8 + k2 * .62 + k1 * k2 * 1.5;
  float glow = g1 * .55 + g2 * .45;
  #else
  float caus = k1 * 1.2; float glow = g1 * .8;
  #endif
  float shoulder = clamp(glow - caus * .9, 0., 1.);
  // slow swells of sunlight drift across the floor (the surface above is never flat)
  float region = .42 + .75 * vn(q / 560. + vec2(sin(6.2831853 * u_phr.x), cos(6.2831853 * u_phr.y)) * .9 - u_d2 * .25);
  caus *= region; shoulder *= region;
  float sun = sunPool(p);
  vec3 col;
  if (inSide) {
    // the deep end: dark water, brighter teal-white caustics, slanting sunbeams that reach down to u_appr, motes
    float sy = clamp((p.y - side.y) / side.w, 0., 1.);
    col = mix(vec3(.012, .086, .114), vec3(.031, .176, .212), sy * sy);
    float u = p.x + (side.y + side.w - p.y) * .2126;
    float ray = (.5 + .5 * sin(u * .052 + 6.2831853 * u_phr.x)) * (.5 + .5 * sin(u * .021 - 6.2831853 * u_phr.y + 1.3));
    ray = ray * ray;
    float depth = 1. - sy;
    float reach = 1. - smoothstep(u_appr - .14, u_appr + .03, depth);
    float near = (u_pointer.x * u_vp.x < sideR) ? exp(-pow((p.y - u_pointer.y * u_vp.y) / 34., 2.)) * (.4 + u_energy) : 0.;
    vec3 tw = vec3(.52, .90, .94);
    // the sunbeams: soft-edged shafts, brightest near the surface, reaching down to the approved share
    float shaft = smoothstep(.15, .9, ray) * reach * (.35 + .65 * sy);
    col += vec3(.10, .34, .36) * shaft * .9;
    col += tw * (caus * (.09 + .10 * reach + .12 * near) * (.55 + .45 * sy) + shoulder * .06 * reach + max(rb, 0.) * .18);
    // light from the surface
    col += vec3(.05, .16, .17) * smoothstep(.55, 1., sy) * (.6 + .4 * su);
    // suspended motes, rising about 2 px/s
    vec2 mc = vec2(p.x, p.y - u_time * 2.) / 46.; vec2 mi = floor(mc); vec2 mh = h22(mi + 17.);
    vec2 mp = (mi + .2 + .6 * mh) * 46.; float md = length(vec2(p.x, p.y - u_time * 2.) - mp);
    col += tw * step(.7, mh.x) * exp(-md * md / 1.8) * (.18 + .3 * reach);
    // the pool wall: a lit edge on the right
    col += tw * exp(-pow((sideR - p.x) / 1.2, 2.)) * .18;
    // text sits on this: cap the luminance under nav labels, the account card and the brand block
    bool txt = inR(p, WR(u_nav)) || inR(p, WR(u_acct)) || inR(p, WR(u_brand));
    float cap = txt ? .078 : .16;
    col *= .72 + .28 * su;
    vec3 lin = pow(col, vec3(2.2)); float L = dot(lin, vec3(.2126, .7152, .0722));
    if (L > cap) col *= pow(cap / L, 1. / 2.2);
  } else {
    // the shallow floor: luminous aqua; the cells sink to turquoise, the net burns white with turquoise shoulders,
    // the cards throw blue-green shadows and focused patches
    vec3 base = vec3(.80, .93, .95);
    float wd = p.x - sideR;
    if (side.z > 0.) base = mix(vec3(.66, .86, .89), base, smoothstep(0., 300., wd));
    vec3 ink = vec3(.184, .498, .557);
    vec4 hr = WR(u_hero);
    bool stage = inR(p, hr);
    bool dash = stage && u_dh.z > 0.;
    float cell = (1. - smoothstep(0., .7, glow));
    // cells: deeper turquoise toward the sun pool's edge, so the floor has chroma and depth, not grey
    vec3 deep = mix(vec3(.50, .80, .86), vec3(.58, .85, .90), sun);
    col = mix(base, deep, cell * (.42 + .25 * (1. - sun)) * (.7 + .3 * region));
    float shA = sh * (stage ? .36 : .30);
    float light = clamp(caus * (.65 + .8 * sun) * (1. + 2.2 * pg + min(we, 1.2)) * (1. - .8 * sh) + pg * .30 * (1. - sh) + rim * .7 + max(rip, 0.) * .8, 0., 1.);
    float inkA = shA + max(-rip, 0.) * .16;
    if (dash) {
      // under the dashboard header's glass: a soft water field only (the header layer draws the net and glints),
      // and nothing under its text
      float m = min(min(protV(p, u_pv), prot(p, u_pc)), min(prot(p, u_ps), prot(p, u_pt)));
      col = mix(base, col, m);
      inkA = (.08 + .10 * cell) * m;
      light = clamp(light * .35 + max(rip, 0.) * .6, 0., 1.) * m;
    } else if (stage) {
      // the Projects strip and the project header: clear water under thinner glass, the net at full brilliance
      light = min(1., light * 1.35);
      col = mix(col, deep, cell * .45);
      inkA = max(inkA, cell * .07);
    }
    // a lit lip and a soft shadow where the floor meets the deep end
    if (side.z > 0.) { light = max(light, exp(-pow((wd - 1.) / 1.4, 2.)) * .8); inkA = max(inkA, exp(-wd / 30.) * .22); }
    #ifndef PHONE
    if (!stage) {
      // faint pool tiles seen through the moving water
      vec2 tq = (p + w * 1.6 + vec2(sin(q.y / 90. + u_phr.x * 6.2831853), cos(q.x / 110. + u_phr.y * 6.2831853)) * 3.) / 56.;
      vec2 tf = abs(fract(tq) - .5);
      float grout = smoothstep(.47, .495, max(tf.x, tf.y));
      inkA += grout * .06 * (1. - sh * .5);
    }
    #endif
    col = mix(col, ink, min(inkA, stage ? .38 : .32));
    // the shoulders of the lines glow turquoise (chroma, so the light reads on a light page)
    col = mix(col, vec3(.30, .78, .85), shoulder * (dash ? .08 : .42) * (.5 + .6 * sun) * (1. - .7 * sh));
    // the focused patch beside each card: a cyan halo around a white-hot core
    col = mix(col, vec3(.56, .93, .97), clamp(pg * .55, 0., .55) * (1. - sh) * (dash ? 0. : 1.));
    col = mix(col, vec3(1.), light * .94);
    #ifndef PHONE
    float gl = smoothstep(1.0, 1.8, caus * (1. + pg)) * sun * (1. - sh) * (dash ? 0. : 1.);
    col = mix(col, vec3(1., .99, .94), gl * .7);
    if (caus > .35 && !dash) {
      float gz = glitter(q, 15.) * smoothstep(.35, 1.1, caus) * sun * (1. - sh);
      col = mix(col, vec3(1.), clamp(gz, 0., 1.) * .9);
    }
    #endif
    // before zenith the light is low and hazy
    col = mix(col, vec3(.60, .75, .79), (1. - su) * .52);
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// The glints inside the dashboard header (premultiplied alpha, over its aqua glass, under every figure).
const HERO = GLSL + COMMON + `
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt; uniform float u_stage;
// the text blocks sit on frosted glass tiles: signed distance to each tile (rounded 18 px), the art fades in over 12 px
// on phones the stacked tiles all span the header's width, so they line up as one even column of glass
vec4 fullW(vec4 r){ if (u_stage > .5) { float W = u_res.x; r.x = 14. * u_dpr; r.z = W - 28. * u_dpr; } return r; }
float pd(vec2 lp, vec4 r){ if (r.z < 1.) return 999.; r = fullW(r) / u_dpr; vec2 hb = r.zw * .5; return sdBox(lp - r.xy - hb, hb - 6.) - 18.; }
float pdV(vec2 lp, vec4 r){ if (r.z < 1.) return 999.; r = fullW(r) / u_dpr; vec2 hb = r.zw * .5; return sdBox(lp - r.xy - hb, hb + vec2(-2., 18.)) - 18.; }
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; vec2 hs = u_res / u_dpr; float su = sunAt(p);
  float dm = min(min(pdV(lp, u_pv), pd(lp, u_pc)), min(pd(lp, u_ps), pd(lp, u_pt)));
  float m = smoothstep(0., 12., dm);
  // a hairline of light along each tile's edge, where the glass catches the sun
  float tileRim = exp(-pow((dm - .5) / 1.1, 2.)) * .55;
  if (m < .002 && tileRim < .01) { gl_FragColor = vec4(0.); return; }
  vec2 w = vec2(0.);
  float we = 0.;
  wake(p, u_t0, w, we); wake(p, u_t1, w, we); wake(p, u_t2, w, we); wake(p, u_t3, w, we); wake(p, u_t4, w, we); wake(p, u_t5, w, we);
  wake(p, u_t6, w, we); wake(p, u_t7, w, we); wake(p, u_t8, w, we); wake(p, u_t9, w, we); wake(p, u_t10, w, we); wake(p, u_t11, w, we);
  float rb = ringAt(p, u_ring, 22., w);
  float db = dropAt(p, w);
  vec2 q = p + w; q.y -= u_scroll * .12;
  float wid = mix(.46, .11, su) * (1. + .5 * sin(q.x / 113. + q.y / 157. + 6.2831853 * u_phr.y) * sin(q.y / 89. - 6.2831853 * u_phr.x));
  vec2 qb = bend(q);
  float e1 = vor(qb / 150. + u_d1, u_ph1), e2 = vor(rot(.55) * qb / 196. + u_d2, u_ph2);
  // the stage strip (and the phone's stage) burns brighter: wider cores, so the light reads at a glance
  float stg = max(smoothstep(hs.y - 52., hs.y - 14., lp.y), u_stage * smoothstep(hs.y - 230., hs.y - 150., lp.y));
  float k1 = net(e1, wid * (.5 + .35 * stg)), k2 = net(e2, wid * (.55 + .35 * stg));
  float glow = net(e1, wid * 2.) * .6 + net(e2, wid * 2.1) * .5;
  float core = k1 * .85 + k2 * .7 + k1 * k2 * 1.6;
  float shoulder = clamp(glow - core * .9, 0., 1.);
  // a diagonal band of sunlight from the top-left corner to the bottom-right
  vec2 a = vec2(0., hs.y), b = vec2(hs.x, 0.); vec2 ab = b - a;
  float dl = abs((lp.x - a.x) * ab.y - (lp.y - a.y) * ab.x) / length(ab);
  float band = exp(-pow(dl / (52. + 30. * su), 2.)) * (.45 + .55 * su);
  // the strip above the row (and the phone's stage) carries the full water
  float stage = max(smoothstep(hs.y - 52., hs.y - 14., lp.y), u_stage * smoothstep(hs.y - 170., hs.y - 130., lp.y));
  float sun = sunPool(p);
  float lift = .55 + .45 * max(band, stage);
  // aqua ink: shoulders of the caustic lines and a whisper in the cells; the water reads as chroma on the light glass
  float rip = rb + db;
  float inkA = (shoulder * .42 + (1. - smoothstep(0., .5, glow)) * .09) * lift * (.75 + .5 * sun) + max(-rip, 0.) * .22;
  // white line cores, brightest in the band
  float wA = clamp(core * (.6 + .6 * band + .3 * stage + min(we, 1.)) * (.65 + .5 * sun) + max(rip, 0.) * .85, 0., .95);
  // glints where the light converges, with aqua halos; dispersion on the glints only
  float g = clamp((core - .75) * 1.1 * (1. + 1.5 * band + .6 * stage) * (1. + max(rip, 0.)), 0., 1.);
  vec3 disp = vec3(pow(g, 3.2), pow(g, 3.6), pow(g, 4.2));
  g = max(g, glitter(q, 13.) * smoothstep(.3, 1.1, core) * (.6 + band));
  g *= .4 + .6 * su;
  float halo = smoothstep(.0, .45, g) * .45;
  vec3 aqua = vec3(.37, .83, .89);
  // the sun's own reflection: a soft glare that breathes on the surface at the top of the header
  vec2 gd = (lp - vec2(hs.x * (.70 + .04 * sin(6.2831853 * u_phr.x)), hs.y - 26.)) / vec2(220., 70.);
  float glare = exp(-dot(gd, gd)) * (.75 + .25 * sin(6.2831853 * u_phr.y + 1.)) * su;
  float wash = band * .14 * su + stage * .05 + glare * .30;
  wA *= .45 + .55 * su;
  // composite (premultiplied): wash, ink, halo, white cores, glint fringes
  // the water seen through the clear parts of the glass: turquoise, deeper in the cells, lighter in the sun band
  float wt = (.44 + .22 * (1. - smoothstep(0., .6, glow)) + .10 * stage - .10 * band) * (.6 + .4 * su);
  vec3 rgbA = mix(vec3(.10, .56, .67), vec3(.22, .70, .78), sun) * wt; float aA = wt;
  rgbA = rgbA * (1. - wash) + vec3(1.) * wash; aA = aA + wash - aA * wash;
  rgbA = rgbA * (1. - inkA) + vec3(.055, .522, .592) * inkA; aA = aA + inkA - aA * inkA;
  rgbA = rgbA * (1. - halo) + aqua * halo; aA = aA + halo - aA * halo;
  rgbA = rgbA * (1. - wA) + vec3(1.) * wA; aA = aA + wA - aA * wA;
  float ca = clamp(max(disp.r, disp.b) * 1.3, 0., 1.);
  rgbA = rgbA * (1. - ca) + clamp(disp * 1.5 + .2, 0., 1.) * ca; aA = aA + ca - aA * ca;
  vec4 o = vec4(rgbA, aA) * m;
  o = o * (1. - tileRim) + vec4(tileRim);
  gl_FragColor = o;
}`;

let cache = null;

export default function meridian() {
  if (cache) return cache;
  const K = "meridian", H = `html[data-theme="${K}"]`;
  // palette
  const PAGE = "#F4FAFB", HI = "#F0F8F9", TEXT = "#0C2230", SOFT = "#2E4756", MUTED = "#4C6370", DIM = "#57707C";
  const BLUE = "#0A5E9E", BLUE2 = "#0C6FB8", SUN = "#F2A93B", AQUA = "#0E8597", DEEP = "#08303E";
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
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;

  cache = {
    key: K, name: "Noon", mode: "light", group: "2.0",
    blurb: "Noon light through clear water; cards stand in the pool and focus it. The sun reaches deeper as more projects are approved.",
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
    brand: { blue: BLUE, blueBright: BLUE2, gold: SUN, goldDeep: "#D98A1F", goldText: "#8F5A06", blueText: BLUE },
    data: { positive: "#0E8F6E", info: "#2266D4", warning: "#B9740A", danger: "#D63A3A", neutral: "#5E7380", violet: "#6E4BD8", cyan: "#0B7F95" },
    dataText: { positive: "#0B7559", warning: "#8F5A06", danger: "#B23030", cyan: "#0A6E81", info: "#2266D4", violet: "#6E4BD8", neutral: "#5E7380" },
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
@font-face { font-family: 'Noon Punct'; src: url(${import.meta.env.BASE_URL}themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0025, U+002C, U+002E, U+003A; }
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} body, ${H} table { font-variant-numeric: tabular-nums; }
${H} ::selection { background: ${A(.22)}; color: ${TEXT}; }
${livingCss(K, { see: { shell: "transparent", page: "rgba(244,250,251,0.32)" }, tilt: false })}
${enterCss(K, { rise: 10, ms: 480, step: 40, ease: SPRING })}
${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${n}), ${H}[data-enter] [data-tour="health-cards"] > div:nth-child(${n}) { animation-delay: ${Math.abs(n - 4) * 40}ms; }`).join("\n")}

/* ── the sidebar is the deep end: transparent while the pool is drawn behind it (desktop), deep water otherwise ── */
${H} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${H} [data-sidebar]::before { background: linear-gradient(180deg, rgba(127,216,224,.0), rgba(127,216,224,.0)); }
@media (min-width: 720px) { ${LIVE} [data-sidebar] { background: transparent !important; } }
${H} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .2s ease, color .2s ease !important; }
${H} [data-sidebar] [data-nav] > div { transition: box-shadow .46s ${SPRING}, background .2s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: 0 0 0 1.5px rgba(127,216,224,.65), 0 0 12px -2px rgba(127,216,224,.5) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: #0D3D49 !important; border-color: rgba(127,216,224,.35) !important; color: #E2F3F5 !important; box-shadow: 0 0 0 3px rgba(6,34,44,.6) !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, #7FD8E0, ${BLUE2}) !important; color: #04202A !important; box-shadow: 0 0 0 2px rgba(6,34,44,.8), 0 0 0 3px rgba(127,216,224,.35) !important; }
${H} [data-role-label] { color: #BFF0F4 !important; background: rgba(127,216,224,.12) !important; box-shadow: inset 0 0 0 1px rgba(127,216,224,.28); }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${SUN} !important; color: #2A1A02 !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${SUN} !important; color: #2A1A02 !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: #7FD8E0 !important; opacity: 1 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${AQUA} !important; opacity: 1 !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(127,216,224,.07) !important; color: #CDE6EA !important; }

/* ── top bar: water-glass, no blur over the living layer ── */
${H} [data-topbar] { border-bottom: 1px solid rgba(12,34,48,.07) !important; box-shadow: 0 1px 0 rgba(255,255,255,.7) inset !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-tour="page-title"] { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: aqua glass over the pool; the glints are drawn inside it, never under a figure ── */
${H} [data-tour="hero"] { box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding-top: 46px !important; padding-bottom: 30px !important; } }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 32px !important; } }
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
${H} [data-tour="projects-hero"] { background: ${GLASS2} !important; box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; border-color: ${W(.75)} !important; }
${H} [data-tour="projects-hero"]::before { background: none; }
${PHDR} { background: ${GLASS2} !important; box-shadow: inset 0 1px 0 ${W(.9)}, inset 0 -1px 0 ${A(.18)}, ${SH} !important; }
${H} [data-tour="detail-hero"] h2 { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
${H} [data-tour="detail-hero"] > div:first-child > div:first-child { width: fit-content; max-width: 100%; padding: 2px 8px; background: ${A(.12)}; color: ${SOFT} !important; border-radius: 6px; box-shadow: inset 0 0 0 1px ${A(.18)}; }
${H} [data-tour="detail-approved"] > div:nth-child(2) { color: ${BLUE} !important; }

/* ── KPI cards: glass blocks standing in the pool (the card and its figures never move; only the backplate tilts) ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 16px !important; }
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
${H} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .035em !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: #FFFFFF !important; z-index: 4; transition: opacity .2s ease !important; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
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
${H} #pmoPlannedFill stop:first-child { stop-opacity: .14; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { filter: drop-shadow(0 0 4px rgba(14,133,151,.35)); }
${H} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: noonBar .52s ${SPRING} backwards; }
${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `${H} .recharts-bar-rectangle:nth-child(${n}) { animation-delay: ${Math.min(360, (n - 1) * 30)}ms; }`).join("\n")}
@keyframes noonBar { from { transform: scaleY(.55); opacity: .3; } }
${H} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${A(.06)} !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${A(.30)} !important; box-shadow: 0 12px 28px -12px rgba(10,94,158,.30) !important; }
${H} [role="tooltip"] { border-color: ${A(.28)} !important; }
${H} .raci-card { background: #FFFFFF !important; }

/* primary buttons: cerulean, they press */
${H} button[style*="background: rgb(10, 94, 158)"], ${H} button[style*="background: rgb(12, 111, 184)"] { color: #FFFFFF !important; }
${H} button:active { scale: .975; }

/* ── phone tab bar: a deep-pool band, two caustic bands drifting, and a sunlit band as wide as the approved share ── */
${H} #pmo-bottom-tabs { background: linear-gradient(180deg, #0B3A45, #062029) !important; border-top: 0 !important; box-shadow: 0 -10px 24px -14px rgba(6,34,44,.55) !important; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 2px; width: calc(var(--noon-appr, .4) * 100%); pointer-events: none; z-index: 0;
  background: linear-gradient(90deg, rgba(242,169,59,.0), ${SUN} 30%, #FFE3A8 92%, #FFFFFF); box-shadow: 0 0 12px 1px rgba(242,169,59,.55); transition: width 4s ease; }
@keyframes noonTabA { from { transform: translate3d(-12%, 0, 0); } to { transform: translate3d(12%, 0, 0); } }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 24px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; top: 0 !important; background: #BFF0F4 !important; box-shadow: 0 0 10px rgba(127,216,224,.7) !important; }

/* ── reduced motion: crisp noon, frozen ── */
${H}[data-calm] #pmo-bottom-tabs::before { animation: none; transform: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-top: 150px !important; }
  ${H} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(244,250,251,.82); border-radius: 12px; padding: 10px 12px; margin: -6px -6px 0; box-shadow: 0 0 0 6px rgba(244,250,251,.0); }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-sidebar] { background: linear-gradient(180deg, #0A3640, #06222C) !important; }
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
  const now = () => performance.now();
  const T0 = now();
  const pp = (v, m) => { const x = v % (2 * m); return m - Math.abs(m - x); };   // ping-pong, never jumps
  const fr = (v) => v - Math.floor(v);

  // ── shared frame state (computed once per frame, read by both layers) ──
  const S = {
    stamp: -1, t: STILL, trail: [], tr: [], ring: null, drop: null,
    lift: { v: 0, w: 0, t: 0 }, lp: { v: 0, w: 0, t: 0, rect: null }, shear: { v: 0, w: 0, t: 0 },
    appr: { v: .4, t: .4 }, sharp: 1, sun: 1,
    mo: { state: "done", t0: 0, k: 1, base: 0, at: 0, rimDone: false, sweepDone: false },
    lastScroll: null, lastScrollT: 0,
  };
  let app = null, hero = null;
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
      u_d1: () => { step(); return [pp(S.t * .008, 40), pp(S.t * .0031, 40)]; },
      u_d2: () => [-pp(S.t * .008, 40) + 7.3, pp(S.t * .0022, 40) + 3.1],
      u_ph1: () => [fr(S.t / 6.7), fr(S.t / 8.3)],
      u_ph2: () => [fr(S.t / 7.9 + .37), fr(S.t / 10.1 + .11)],
      u_phr: () => [fr(S.t / 17), fr(S.t / 23)],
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

  // ── layers ──
  const SEL = (n) => `[data-tour="kpi-strip"] > div:nth-child(${n}) > div, [data-tour="health-cards"] > div:nth-child(${n}) > div`;
  const rects = {
    u_side: "[data-sidebar]", u_nav: "[data-sidebar] > nav", u_acct: '[data-sidebar] [data-tour="account-tools"]', u_brand: '[data-sidebar] > [data-tour="brand"]',
    u_hero: '[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])', u_dh: '[data-tour="hero"]',
    u_pv: '[data-tour="hero"] > div:has(.pmo-verdict) > div:has(> .pmo-verdict)', u_pc: '[data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"])',
    u_ps: '[data-tour="hero"] div:has(> [data-tour="hero-spi-hint"])', u_pt: '[data-tour="hero-total"]',
  };
  for (let i = 0; i < 7; i++) rects["u_c" + i] = SEL(i + 1);
  rects.u_c7 = '[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  rects.u_c8 = '.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]';
  rects.u_c9 = ".pmo-page .pmo-reveal > div";
  rects.u_c10 = ".pmo-page .pmo-reveal + .pmo-reveal > div";
  rects.u_c11 = ".pmo-page .pmo-card-in, [data-tour=\"projects-filters\"]";

  const appU = common(() => app);
  appU.u_lift = () => S.lift.v;
  appU.u_lp = () => { const r = S.lp.rect; if (!r || !app || !app.canvas) return [0, 0, 0, 0]; const c = app.canvas, k = c.width / (c._hr ? c._hr.width : innerWidth);
    return [r.left * k, (appH() - r.bottom) * k, r.width * k, r.height * k]; };
  appU.u_lpA = () => Math.max(0, S.lp.v);
  app = layer({ where: "app", name: "app", fragment: (phone ? "#define PHONE\n" : "") + POOL, uniforms: appU, rects, fallback: "#F4FAFB",
    still: STILL, scale: phone ? .4 : .5, budget: phone ? 220000 : 900000 });

  const heroU = common(() => hero);
  heroU.u_stage = phone ? 1 : 0;
  hero = layer({ where: "hero", name: "hero", fragment: POOL_HERO(), uniforms: heroU, still: STILL, scale: phone ? .6 : .75, budget: phone ? 140000 : 320000,
    rects: { u_pv: rects.u_pv, u_pc: rects.u_pc, u_ps: rects.u_ps, u_pt: rects.u_pt } });

  if (calm) return;
  chartLife();
  if (phone) { let open = false; setInterval(() => { const sb = document.querySelector("[data-sidebar]"); if (!sb || innerWidth >= 720) return;
    const r = sb.getBoundingClientRect(), o = r.right > 40 && r.left > -20; if (o === open) return; open = o; o ? app.pause() : app.resume(); }, 400); }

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
    setTimeout(() => rims(x, y, v, .35), 350);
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

function POOL_HERO() { return HERO; }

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
