import{a as nt,c as it,l as st,e as lt,b as U,G as V}from"./kit2-hyZT-1r8.js";import{ae as Z}from"./index-B3re_hwj.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const O=16,tt=12,pt=Array.from({length:O},(f,t)=>`uniform vec4 u_t${t};`).join(""),dt=Array.from({length:O},(f,t)=>`wake(p, u_t${t}, w, we);`).join(""),ct=Array.from({length:tt},(f,t)=>`uniform vec4 u_c${t};`).join(""),ht=Array.from({length:tt},(f,t)=>`card(p, u_c${t}, sh, pg, inC, w);`).join(""),K=`
uniform vec2 u_off; uniform vec2 u_vp;
uniform vec2 u_d1; uniform vec2 u_d2; uniform vec2 u_ph1; uniform vec2 u_ph2; uniform vec2 u_phr; uniform vec2 u_phs;
uniform float u_sharp; uniform float u_sun; uniform float u_appr;
uniform vec4 u_ring; uniform vec4 u_drop; uniform float u_shear; uniform vec4 u_lz; uniform vec2 u_lw;
${pt}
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
`,ut=V+K+`
uniform vec4 u_side; uniform vec4 u_nav; uniform vec4 u_acct; uniform vec4 u_brand;
uniform float u_lift; uniform vec4 u_lp; uniform float u_lpA;
${ct}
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
  if (!inSide) { ${ht} }
  if (inC > .5) { gl_FragColor = vec4(.965, .985, .99, 1.); return; }
  #ifndef PHONE
  ${dt}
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
    if (side.z > 0.) col = mix(col, vec3(.30, .55, .60), exp(-wd / 34.) * .16);
    col = mix(col, vec3(.66, .78, .81), (1. - su) * .5);
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`,mt=V+K+`
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt; uniform float u_stage;
vec4 fullW(vec4 r){ if (u_stage > .5) { float W = u_res.x; r.x = 14. * u_dpr; r.z = W - 28. * u_dpr; } return r; }
float pd(vec2 lp, vec4 r){ if (r.z < 1.) return 999.; r = fullW(r) / u_dpr; vec2 hb = r.zw * .5; return sdBox(lp - r.xy - hb, hb - 6.) - 18.; }
float pdV(vec2 lp, vec4 r){ if (r.z < 1.) return 999.; r = fullW(r) / u_dpr; vec2 hb = r.zw * .5; return sdBox(lp - r.xy - hb - vec2(-6., 0.), hb - vec2(0., 2.)) - 18.; }
// on phones the stacked blocks share ONE glass column (from the verdict's top to the total's foot), with hairlines between
float column(vec2 lp){
  vec4 a = u_pv / u_dpr, b = u_pt / u_dpr; if (u_pv.z < 1. || u_pt.z < 1.) return 999.;
  float top = a.y + a.w + 14., bot = b.y - 10.; vec2 hb = vec2((u_res.x / u_dpr - 12.) * .5, (top - bot) * .5);
  return sdBox(lp - vec2(6. + hb.x, bot + hb.y), hb - 18.) - 18.;
}
// phones: the light stays in the band above the column; the slim rims beside the glass are calm water (no stray glints)
float bandOnly(vec2 lp){ if (u_stage < .5 || u_pv.z < 1.) return 1.; float top = (u_pv.y + u_pv.w) / u_dpr + 14.; return smoothstep(top - 26., top + 8., lp.y); }
float plates(vec2 lp){ if (u_stage > .5) return column(lp); return min(min(pdV(lp, u_pv), pd(lp, u_pc)), min(pd(lp, u_ps), pd(lp, u_pt))); }
float hair(vec2 lp, vec4 hi, vec4 lo){ if (hi.z < 1. || lo.z < 1.) return 0.; float y = (hi.y + lo.y + lo.w) * .5 / u_dpr;
  return exp(-pow((lp.y - y) * u_dpr / 1.1, 2.)) * smoothstep(30., 44., lp.x) * smoothstep(30., 44., u_res.x / u_dpr - lp.x); }
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; vec2 hs = u_res / u_dpr; float su = sunAt(p);
  float px = 1. / u_dpr;
  float dm = plates(lp);
  float yv = lp.y / hs.y, xv = lp.x / hs.x;
  float sun = sunPool(p);
  // water body: sunlit turquoise at the surface (top), deeper teal toward the lower right
  vec3 deepC = vec3(.075, .45, .56), midC = vec3(.18, .62, .70), surfC = vec3(.50, .84, .87);
  float dep = clamp(yv * .78 + (1. - xv) * .30 - .08 + .12 * sun, 0., 1.);
  vec3 water = mix(deepC, midC, smoothstep(0., .55, dep));
  water = mix(water, surfC, smoothstep(.45, 1.05, dep));
  vec3 col = water;
  if (dm > -1.5) {
    vec2 w = vec2(0.); float we = 0.;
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
    float w0 = mix(.075, .015, su) * dof;
    float mag = clamp(at, 0., 1.);
    float scn = u_stage > .5 ? 1.55 : 1.;
    vec3 b1 = beam(v1, wfl(w0 * mix(1.9, .62, fA), SC_FINE / scn), mix(.38, 1.3, fA * fA) * mix(1.1, .62, zs));
    vec3 b2 = beam(v2, wfl(w0 * .62 * mix(1.9, .7, fB), SC_BIG / scn), mix(.30, 1.4, fB * fB) * mix(.5, 1.2, zs) * (1. + .45 * mag));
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
    float dS = plates(lp - vec2(9., -11.));
    float shp = (1. - smoothstep(-4., 20., dS)) * smoothstep(-1., 1.5, dm);
    float seam = exp(-pow((dS - 14.) / 2.6, 2.)) * smoothstep(0., 6., dm) * smoothstep(-2., 8., dS);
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
    // a bright refraction line where the water meets each plate
    col = mix(col, vec3(1.), exp(-pow((dm - 1.6) / 1.1, 2.)) * .55);
    col = mix(col, vec3(.56, .70, .74), (1. - su) * .45);
  }
  if (dm < 1.) {
    // a frosted plate: near white with the faintest tint of the water, brighter toward the top, a crisp inner highlight
    // along its upper edge and a turquoise hairline along its foot
    float up = plates(lp + vec2(0., 1.5)) - dm;
    vec3 plate = mix(vec3(.958, .984, .988), water, .07);
    plate = mix(plate, vec3(1.), .35 * smoothstep(-60., 0., -abs(dm)) * smoothstep(-.2, 1.2, up));
    float inner = exp(-pow((dm + 1.3) / .8, 2.));
    plate = mix(plate, vec3(1.), inner * smoothstep(-.4, 1., up) * .9);
    plate = mix(plate, vec3(.20, .60, .66), inner * smoothstep(.3, -1., up) * .30);
    if (u_stage > .5) {
      // phones: the noon light drifts through the glass as soft brighter pools (only ever toward white, so text gains contrast)
      vec2 gq = p / 150. + vec2(u_d1.x * 10., -u_d1.y * 14.);
      float pool = smoothstep(.42, .9, vn(gq + vec2(1.3, .4))) * smoothstep(.28, .8, vn(rot(.7) * gq * 1.7 + 5.3));
      float cool = smoothstep(.55, .95, vn(gq * .8 + 11.7 + vec2(.6, 2.1)));
      plate = mix(plate, vec3(.86, .94, .955), cool * .85 * su);
      plate = mix(plate, vec3(1.), pool * su);
      plate = mix(plate, vec3(.20, .55, .62), (hair(lp, u_pv, u_pc) + hair(lp, u_pc, u_ps) + hair(lp, u_ps, u_pt)) * .22);
    }
    float tA = 1. - smoothstep(-px, px * .5, dm);
    col = mix(col, plate, tA);
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`,ft=V+K+`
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
  float w0 = mix(.075, .016, su);
  vec3 b1 = beam(v1, wfl(w0 * mix(1.9, .62, fA), SC_FINE), mix(.35, 1.25, fA * fA) * mix(1.05, .45, zs));
  vec3 b2 = beam(v2, wfl(w0 * .62 * mix(1.9, .7, fB), SC_BIG), mix(.30, 1.3, fB * fB) * mix(.5, 1.15, zs) * (1. + .4 * mag));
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
}`;let I=null;function $t(){if(I)return I;const f="meridian",t=`html[data-theme="${f}"]`,b="#F4FAFB",x="#F0F8F9",S="#0C2230",w="#263F4E",i="#3E5664",p="#475F6B",c="#0A5E9E",u="#0C6FB8",v="#F2A93B",F="#0E8597",e="#08303E",l=d=>`rgba(14,133,151,${d})`,R=d=>`rgba(10,94,158,${d})`,A=d=>`rgba(255,255,255,${d})`,z="rgba(232,246,248,0.70)",M="rgba(236,248,250,0.40)",$="0 1px 2px rgba(12,34,48,.06), 0 14px 34px -14px rgba(10,94,158,.22)",y="cubic-bezier(.34,1.56,.64,1)",C="linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",P=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div`,W=`${t} [data-tour="kpi-strip"] > div > div[data-spot], ${t} [data-tour="health-cards"] > div > div[data-spot]`,T=d=>`${t} [data-tour="kpi-strip"] > div > div${d}, ${t} [data-tour="health-cards"] > div > div${d}`,D=`${t} div:has(> [data-tour="detail-hero"])`,j=[["37, 211, 102","#0B7A3B"],["242, 169, 59","#8F5A06"],["232, 166, 60","#8A5405"],["216, 176, 74","#765605"],["34, 196, 168","#08705F"],["74, 155, 224","#1F5FA0"],["229, 72, 77","#B42328"],["14, 143, 110","#0A7459"],["185, 116, 10","#8A5405"]],G=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;return I={key:f,name:"Noon",mode:"light",group:"2.0",blurb:"Noon light through clear water; cards stand in the pool and focus it. The sun reaches deeper as more projects are approved.",swatch:{side:e,page:b,hero:"#E8F6F8",accent:c,line:F},fonts:[Z("Schibsted Grotesk","v2/meridian-schibsted.woff2","400 900"),Z("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:"'Noon Punct', 'Schibsted Grotesk', 'Inter', sans-serif",mono:"'JetBrains Mono', ui-monospace, monospace"},type:{display:{fontWeight:700,letterSpacing:"-0.02em"},h1:{fontWeight:650,letterSpacing:"-0.02em"},h2:{fontWeight:650,letterSpacing:"-0.02em"},metricXL:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:650,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metric:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:650,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metricSm:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:600,letterSpacing:"-0.01em",fontVariantNumeric:"tabular-nums lining-nums"},label:{fontFamily:"'Schibsted Grotesk', sans-serif",fontSize:10.5,fontWeight:650,letterSpacing:"0.07em"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:8,md:10,lg:14,xl:18},brand:{blue:c,blueBright:u,gold:v,goldDeep:"#D98A1F",goldText:"#8F5A06",blueText:c},data:{positive:"#0A7459",info:"#2266D4",warning:"#9A6006",danger:"#C42F2F",neutral:"#5E7380",violet:"#6E4BD8",cyan:"#0B7F95"},dataText:{positive:"#08604A",warning:"#7E4E05",danger:"#A82A2A",cyan:"#0A6E81",info:"#2266D4",violet:"#6E4BD8",neutral:"#4E6370"},tokens:{page:b,pageAlt:b,surface:"#FFFFFF",surfaceRaised:"#FFFFFF",surfaceHi:x,surfaceFloat:"#FFFFFF",surfaceOver:"#FFFFFF",glass:"#FFFFFF",sidebar:"linear-gradient(180deg, #0A3640, #06222C)",sidebarFg:"#E2F3F5",sidebarFgSoft:"#A9CDD4",sidebarFgOn:"#FFFFFF",sidebarName:"#FFFFFF",sidebarBorder:"rgba(169,205,212,.16)",sidebarHover:"rgba(127,216,224,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(244,250,251,0.82)",border:"rgba(12,34,48,.08)",borderStrong:"rgba(12,34,48,.14)",borderAccent:R(.35),text:S,textSoft:w,muted:i,dim:p,onAccent:"#FFFFFF",inputBg:"#FFFFFF",inputBorder:"rgba(12,34,48,.16)",inputFocus:c,rowAlt:"transparent",rowHover:l(.06),rowActive:l(.1),shadowSm:"0 1px 2px rgba(12,34,48,.06)",shadow:$,shadowLg:"0 2px 4px rgba(12,34,48,.06), 0 22px 44px -16px rgba(10,94,158,.30)",glowSoft:d=>`0 0 0 1px ${d}55, ${$}`,glowRingHover:d=>`0 0 0 1.5px ${d}, 0 16px 34px -14px ${d}66`,wash:"16",washStrong:"26",badge:"1F",ring:"55",glow:"30",goldText:"#8F5A06",cursorLight:l(.05),cursorLightHero:"transparent",ambient:"none",hero:z,heroBorder:A(.75),heroFg:S,heroFgSoft:w,heroFgMuted:i,heroFgDim:p,heroDivider:"rgba(12,34,48,.10)",heroAccent:c,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:c,blueBright:u,gold:v},css:it(f,{tip:"#FFFFFF",navActive:"rgba(127,216,224,.13)",navShadow:"inset 0 0 0 1px rgba(127,216,224,.22), inset 0 1px 0 rgba(255,255,255,.08)",navOn:"#FFFFFF",rail:"#7FD8E0",railGlow:"0 0 10px rgba(127,216,224,.55)",tile:"rgba(127,216,224,.12)",icon:"#BFF0F4",hoverIcon:"#FFFFFF",hoverTile:"rgba(127,216,224,.10)",tabOn:"#BFF0F4",tabArt:"background: radial-gradient(40% 120% at 30% 0%, rgba(127,216,224,.22), transparent 70%), radial-gradient(30% 90% at 80% 100%, rgba(127,216,224,.14), transparent 70%); inset: 0 -40% 0 -40%; animation: noonTabA 16s ease-in-out infinite alternate;"})+`
@font-face { font-family: 'Noon Punct'; src: url(/riphah-pmo-portal/themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0025, U+002C, U+002E, U+003A; }
${t} body { background: ${b} !important; }
${t} .pmo-grid { display: none !important; }
${t} body, ${t} table { font-variant-numeric: tabular-nums; }
${t} ::selection { background: ${l(.22)}; color: ${S}; }
${st(f,{see:{shell:"transparent",page:"rgba(244,250,251,0.32)"},tilt:!1})}
${lt(f,{rise:10,ms:480,step:40,ease:y})}
${[1,2,3,4,5,6,7,8].map(d=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${d}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-child(${d}) { animation-delay: ${Math.abs(d-4)*40}ms; }`).join(`
`)}

/* ── the sidebar is the deep end: transparent while the pool is drawn behind it (desktop), deep water otherwise ── */
${t} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${t} [data-sidebar]::before { background: linear-gradient(180deg, rgba(127,216,224,.0), rgba(127,216,224,.0)); }
@media (min-width: 720px) { ${G} [data-sidebar] { background: transparent !important; box-shadow: inset -1px 0 0 rgba(127,216,224,.30), inset -2px 0 10px -6px rgba(127,216,224,.35) !important; } }
${t} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .2s ease, color .2s ease !important; }
${t} [data-sidebar] [data-nav] > div { transition: box-shadow .46s ${y}, background .2s ease !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: 0 0 0 1.5px rgba(127,216,224,.65), 0 0 12px -2px rgba(127,216,224,.5) !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: #0D3D49 !important; border-color: rgba(127,216,224,.35) !important; color: #E2F3F5 !important; box-shadow: 0 0 0 3px rgba(6,34,44,.6) !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, #7FD8E0, ${u}) !important; color: #04202A !important; box-shadow: 0 0 0 2px rgba(6,34,44,.8), 0 0 0 3px rgba(127,216,224,.35) !important; }
${t} [data-role-label] { color: #BFF0F4 !important; background: rgba(127,216,224,.12) !important; box-shadow: inset 0 0 0 1px rgba(127,216,224,.28); }
${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${v} !important; color: #2A1A02 !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${v} !important; color: #2A1A02 !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"] { background: #7FD8E0 !important; opacity: 1 !important; }
${t} [data-topbar] span[style*="width: 11px"] { background: ${F} !important; opacity: 1 !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(127,216,224,.07) !important; color: #CDE6EA !important; }

/* ── top bar: water-glass, no blur over the living layer ── */
${t} [data-topbar] { border-bottom: 1px solid rgba(12,34,48,.07) !important; box-shadow: 0 1px 0 rgba(255,255,255,.7) inset !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-tour="page-title"] { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: aqua glass over the pool; the glints are drawn inside it, never under a figure ── */
${t} [data-tour="hero"] { box-shadow: inset 0 1px 0 ${A(.9)}, inset 0 -1px 0 ${l(.18)}, ${$} !important; }
@media (min-width: 720px) { ${t} [data-tour="hero"] { padding-top: 90px !important; padding-bottom: 30px !important; } }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] .pmo-verdict { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
@media (min-width: 720px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 32px !important; } }
${t} .pmo-verdict::before { background: radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0)); opacity: .7; inset: -14px -30px; }
${t} .pmo-hot .pmo-verdict::before { animation: none; }
${t} [data-tour="hero"] > div:not(.pmo-scan), ${t} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
/* the light sweep at the end of the count-up (once per session): a hue glide through the figures, same contrast class */
@keyframes noonSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${t}[data-noon-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${t}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${t}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 38%, #00707F 47%, #005C8A 53%, currentColor 62% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: noonSweep .42s ease-out both; }
${t}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${t}[data-noon-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: the same glass, the water behind them ── */
${t} [data-tour="projects-hero"], ${D} { position: relative; isolation: isolate; }
${t} [data-tour="projects-hero"] { background: ${M} !important; box-shadow: inset 0 1px 0 ${A(.9)}, inset 0 -1px 0 ${l(.18)}, ${$} !important; border-color: ${A(.75)} !important; }
${t} [data-tour="projects-hero"]::before { background: none; }
${D} { background: ${M} !important; box-shadow: inset 0 1px 0 ${A(.9)}, inset 0 -1px 0 ${l(.18)}, ${$} !important; }
${t} [data-tour="detail-hero"] h2 { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
${t} [data-tour="detail-hero"] > div:first-child > div:first-child { width: fit-content; max-width: 100%; padding: 2px 8px; background: ${l(.12)}; color: ${w} !important; border-radius: 6px; box-shadow: inset 0 0 0 1px ${l(.18)}; }
${t} [data-tour="detail-approved"] > div:nth-child(2) { color: ${c} !important; }

/* ── KPI cards: glass blocks standing in the pool (the card and its figures never move; only the backplate tilts) ── */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 13px !important; }
@media (min-width: 1760px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${P} { background: #FFFFFF !important; transform: none !important; isolation: isolate;
  border-color: var(--edge, ${l(.16)}) !important;
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${l(.18)}, ${$} !important;
  transition: border-color .4s ease !important; }
${W} {
  background-image: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${l(.13)}, transparent 70%), radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(127,216,224,.12), transparent 70%) !important; }
${T("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1;
  background: linear-gradient(180deg, rgba(232,246,248,.85), rgba(255,255,255,0) 34%), linear-gradient(0deg, ${l(.07)}, transparent 42%), radial-gradient(120% 60% at 100% 100%, ${l(.06)}, transparent 60%);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) scale(1.002); transform-origin: 50% 50%; transition: none; }
${T("::after")} { content: ""; position: absolute; inset: -1px; border-radius: inherit; padding: 1.5px; pointer-events: none; z-index: 3;
  background: linear-gradient(135deg, #FFFFFF, #6FD6E4 38%, ${u} 75%, #6FD6E4); opacity: 0;
  -webkit-mask: ${C}; -webkit-mask-composite: xor; mask: ${C}; mask-composite: exclude; }
${t}[data-noon-rim] [data-tour="kpi-strip"] > div > div::after, ${t}[data-noon-rim] [data-tour="health-cards"] > div > div::after { animation: noonRim .62s ${y} var(--rim-delay, 0ms) both; }
@keyframes noonRim { 0% { opacity: 0; transform: scale(.985); } 38% { opacity: 1; transform: scale(1.012); } 70% { opacity: .55; transform: scale(.997); } 100% { opacity: 0; transform: scale(1); } }
${t} [data-kpi] > div .pmo-cursor-light { display: none; }
/* the labels get the room the pencil took: the pencil floats in the corner and shows on hover (fine pointers) */
${t} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .02em !important; }
@media (min-width: 720px) {
  ${t} [data-tour="kpi-strip"] > div > div.pmo-near { padding-left: 13px !important; padding-right: 13px !important; }
  ${t} [data-tour="kpi-strip"] .pmo-near div[style*="width: 28px"][style*="height: 28px"] { width: 26px !important; height: 26px !important; }
  ${t} [data-tour="kpi-strip"] .pmo-near div:has(> div[title]) { gap: 7px !important; }
}
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: #FFFFFF !important; z-index: 4; transition: opacity .2s ease !important; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* phones: the pencil steps down to the card's foot, beside "View projects", so the label keeps the whole width */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"] .pmo-near { position: relative; }
  ${t} [data-tour="kpi-strip"] .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; right: 10px; bottom: 9px; width: 30px !important; height: 30px !important; background: #FFFFFF !important; z-index: 4; }
}
${t} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${t} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }

/* ── tab strip: a liquid cerulean bar with a white bead that overshoots and settles ── */
${t} [data-tour="tab-strip"] > div:last-child { height: 3px !important; bottom: -2px !important; border-radius: 3px !important;
  background: linear-gradient(90deg, ${c}, ${u} 70%, #3FA9D6) !important; box-shadow: 0 2px 10px -1px ${R(.45)} !important;
  transition: left .46s ${y}, width .46s ${y} !important; }
/* loose dim text right under the tabs (the Project Health hint) sits on a plate */
${t} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(244,250,251,.86); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }
${t} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; right: 7px; top: .5px; width: 9px; height: 1.5px; border-radius: 2px; background: #FFFFFF; opacity: .95; }
${t} [data-tour="tab-strip"] { border-bottom-color: rgba(12,34,48,.10) !important; background: rgba(244,250,251,.84); border-radius: 12px 12px 0 0;
  box-shadow: 0 -2px 16px 6px rgba(244,250,251,.42); }

/* ── tables ── */
${t} table thead th { background: ${x} !important; color: ${i} !important; font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 650 !important;
  font-size: 10.5px !important; letter-spacing: .07em !important; text-transform: uppercase; box-shadow: inset 0 -1px 0 ${l(.22)} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: rgba(12,34,48,.06) !important; }
/* tables and lists are solid: text never sits on the water */
${t} table, ${t} [data-tour="projects-table"], ${t} [data-tour="projects-filters"] { background-color: #FFFFFF !important; }
${t} table tbody tr > td { background-color: #FFFFFF; }
${t} table tbody td:first-child { transition: box-shadow .46s ${y}; }
${t} table tbody tr:hover > td { background: ${l(.06)} !important; }
${t} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${c} !important; }
${t} table [style*="monospace"], ${t} [data-tour="projects-table"] code { font-family: 'JetBrains Mono', monospace !important; color: ${w}; }

/* ── charts: aqua areas, glowing strokes, bars that rise with a springy overshoot ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: rgba(12,34,48,.07) !important; stroke-dasharray: 2 5; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${i} !important; font-variant-numeric: tabular-nums; }
${t} #pmoActualFill stop:first-child { stop-color: ${F}; stop-opacity: .30; }
${t} #pmoActualFill stop:last-child { stop-color: ${F}; stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .14; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { filter: drop-shadow(0 0 4px rgba(14,133,151,.35)); }
${t} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: noonBar .52s ${y} backwards; }
${[2,3,4,5,6,7,8,9,10,11,12].map(d=>`${t} .recharts-bar-rectangle:nth-child(${d}) { animation-delay: ${Math.min(360,(d-1)*30)}ms; }`).join(`
`)}
@keyframes noonBar { from { transform: scaleY(.55); opacity: .3; } }
${t} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${l(.06)} !important; }
${t} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${l(.3)} !important; box-shadow: 0 12px 28px -12px rgba(10,94,158,.30) !important; }
${t} [role="tooltip"] { border-color: ${l(.28)} !important; }
${t} .raci-card { background: #FFFFFF !important; }

/* primary buttons: cerulean, they press */
${t} button[style*="background: rgb(10, 94, 158)"], ${t} button[style*="background: rgb(12, 111, 184)"] { color: #FFFFFF !important; }
${t} button:active { scale: .975; }

/* ── phone tab bar: a deep-pool band, two caustic bands drifting, and a sunlit band as wide as the approved share ── */
${t} #pmo-bottom-tabs { background: linear-gradient(180deg, #0B3A45, #062029) !important; border-top: 0 !important; box-shadow: 0 -10px 24px -14px rgba(6,34,44,.55) !important; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 2px; width: calc(var(--noon-appr, .4) * 100%); pointer-events: none; z-index: 0;
  background: linear-gradient(90deg, rgba(242,169,59,.0), ${v} 30%, #FFE3A8 92%, #FFFFFF); box-shadow: 0 0 12px 1px rgba(242,169,59,.55); transition: width 4s ease; }
@keyframes noonTabA { from { transform: translate3d(-12%, 0, 0); } to { transform: translate3d(12%, 0, 0); } }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 24px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; top: 0 !important; background: #BFF0F4 !important; box-shadow: 0 0 10px rgba(127,216,224,.7) !important; }

/* ── reduced motion: crisp noon, frozen ── */
${t}[data-calm] #pmo-bottom-tabs::before { animation: none; transform: none; }

/* ── legibility: every word readable against what is really behind it ── */
/* fixed data colours written inline by the app (risk levels, RACI letters, WhatsApp, the gold accent) are tuned for a
   dark page; on this light pool they take the deep version of the same hue (text only; the sidebar and tab bar keep theirs) */
${j.map(([d,E])=>`${t} :where([style^="color: rgb(${d})"], [style*="; color: rgb(${d})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *)) { color: ${E} !important; }`).join(`
`)}
/* the "View projects" hint sits at full strength in a quiet slate-teal (it was a 55 % ghost) */
${t} [data-kpi] > .pmo-near > div[style*="opacity: 0.55"] { opacity: 1 !important; color: #2F6276 !important; }
/* row actions read at rest; Delete turns red only under the pointer */
${t} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${t} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${i} !important; }
/* the unread dot keeps its pulse as a ring of light, never by fading its figure */
@keyframes noonDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(242,169,59,.55); } 60% { box-shadow: 0 0 0 5px rgba(242,169,59,0); } }
${t} .past-dot { animation: noonDot 2.6s ease-out infinite !important; opacity: 1 !important; }
${t}[data-calm] .past-dot { animation: none !important; }
/* PM avatar: the gold disc deepens so its white initial reads */
${t} div[style*="rgb(138, 88, 16)"] { background: linear-gradient(135deg, #B0701A, #6B4108) !important; }
/* badges and buttons in the project header sit on frosted glass, not on the water */
${t} [data-tour="detail-badges"] > span, ${t} [data-tour="detail-hero"] button { box-shadow: inset 0 0 0 100px rgba(255,255,255,.62) !important; }
/* Updates: the list and the thread are frosted panes standing in the pool */
${t} [data-tour="updates-list"] { background: linear-gradient(180deg, rgba(250,253,253,.94), rgba(244,250,251,.90)) !important; box-shadow: inset -1px 0 0 rgba(14,133,151,.16), 6px 0 24px -18px rgba(10,94,158,.35); }
${t} [data-tour="updates-thread"] { background: rgba(247,252,252,.80) !important; }
${t} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid rgb(242, 169, 59)"] { border-bottom-color: ${c} !important; color: ${c} !important; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="hero"] { padding-top: 170px !important; }
  ${t} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(244,250,251,.82); border-radius: 12px; padding: 10px 12px; margin: -6px -6px 0; }
  ${t}[data-living-hero="gl"] [data-tour="hero"] > div:has(.pmo-verdict), ${t}[data-living-hero="still"] [data-tour="hero"] > div:has(.pmo-verdict) { background: transparent; }
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-sidebar] { background: linear-gradient(180deg, #0A3640, #06222C) !important; }
}
`,live(d){const E=!!d.calm;nt(d,{see:b,tiltMax:3}),vt(E)}},I}function vt(f){const t=document.documentElement,b=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,x=b||innerWidth<720,S=!!window.__PMO_SIM__,w=14,i=x?.5:.32,p=()=>performance.now(),c=p(),u=(o,a)=>{const r=o%(2*a);return a-Math.abs(a-r)},v=o=>o-Math.floor(o),F=o=>4*Math.abs(v(o)-.5)-1,e={stamp:-1,t:w,trail:[],tr:[],ring:null,drop:null,lift:{v:0,w:0,t:0},lp:{v:0,w:0,t:0,rect:null},shear:{v:0,w:0,t:0},appr:{v:.4,t:.4},sharp:1,sun:1,mo:{state:"done",t0:0,k:1,base:0,at:0,rimDone:!1,sweepDone:!1},lastScroll:null,lastScrollT:0};let l=null,R=null,A=null;const z=()=>{const o=l&&l.canvas;return o&&o._hr&&o._hr.height||innerHeight},M=(o,a)=>[o,z()-a],$="pmo-v2-moment-meridian";let y=!1;try{y=!!sessionStorage.getItem($)}catch{}!y&&!f&&!S&&(e.mo.state="wait"),e.mo.state==="wait"&&(e.sharp=0,e.sun=0);const C=(o,a,r,n=170,s=14)=>{const m=n*(a-o.v)-s*o.w;o.w+=m*r,o.v+=o.w*r};function P(){const o=p();if(o-e.stamp<4)return;const a=e.stamp<0?0:Math.min(.05,(o-e.stamp)/1e3);e.stamp=o;const r=f?w:(o-c)/1e3;e.t=r,C(e.lift,e.lift.t,a),C(e.lp,e.lp.t,a),C(e.shear,e.shear.t,a,120,11),e.shear.t*=Math.exp(-a*6),e.appr.v+=(e.appr.t-e.appr.v)*(f?1:1-Math.exp(-a/1.4));const n=[],s=e.trail.length;for(let m=0;m<s;m++){const h=e.trail[m],g=(o-h.t)/1e3,k=s-1-m,B=Math.min(1,(16-k)/4)*(g<2.6?1:0);n.push([h.x,z()-h.y,g,Math.max(0,B)])}e.tr=n,W(o)}function W(o){const a=e.mo;if(a.state==="done"){e.sharp=1,e.sun=1;return}if(a.state==="wait"){if(o-(a.at||0)<250||(a.at=o,t.getAttribute("data-living-app")!=="gl"))return;const m=document.querySelector('[data-tour="hero"]');if(!m)return;const h=m.getBoundingClientRect();if(h.bottom<0||h.top>innerHeight||!h.width)return;const g=m.querySelector('div:has(> [data-tour="hero-spi-hint"])'),k=m.querySelector('[data-tour="hero-total"]');let B=h.left+h.width*.78,L=h.top+h.height*.5;if(g&&k){const _=g.getBoundingClientRect(),H=k.getBoundingClientRect();B=H.left>_.right+10?(_.right+H.left)/2:(_.left+_.right)/2,L=Math.max(h.top+16,Math.min(_.top,H.top)-22)}a.drop={x:B,y:L},a.state="run",a.t0=o,a.k=1,a.base=0;const rt=()=>{if(a.state!=="run")return;const _=T(p());a.base=_,a.t0=p(),a.k=Math.max(1,(3-_)/.3)};["pointerdown","keydown","wheel","touchstart"].forEach(_=>addEventListener(_,rt,{passive:!0,once:!0}));return}const r=T(o),n=Math.min(1,r/1.6),s=n*n*(3-2*n);if(e.sharp=s,e.sun=s,r>=1.6){const m=r-1.6,[h,g]=M(a.drop.x,a.drop.y);e.drop=[h,g,m,520],a.rimDone||(a.rimDone=!0,j(a.drop.x,a.drop.y,520,0,1/a.k))}if(r>=2.3&&!a.sweepDone&&(a.sweepDone=!0,t.setAttribute("data-noon-sweep",""),setTimeout(()=>t.removeAttribute("data-noon-sweep"),900)),r>=3){a.state="done",e.drop=null,e.sharp=1,e.sun=1;try{sessionStorage.setItem($,"1")}catch{}}}const T=o=>e.mo.base+(o-e.mo.t0)/1e3*e.mo.k;let D=0;function j(o,a,r,n,s=1){const m=document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');if(!m.length)return;let h=0;m.forEach(g=>{const k=g.getBoundingClientRect(),B=Math.hypot(k.left+k.width/2-o,k.top+k.height/2-a),L=Math.max(0,(B/r-n)*1e3*s);h=Math.max(h,L),g.style.setProperty("--rim-delay",Math.round(L)+"ms")}),t.removeAttribute("data-noon-rim"),requestAnimationFrame(()=>t.setAttribute("data-noon-rim","")),clearTimeout(D),D=setTimeout(()=>t.removeAttribute("data-noon-rim"),h+900)}const G=(o,a)=>()=>(P(),e.tr[a]||[0,0,9,0]),d=o=>{const a={u_off:()=>{const r=o(),n=r&&r.canvas,s=n&&n._hr;return!s||r===l?[0,0]:[s.left,z()-s.top-s.height]},u_vp:()=>[innerWidth,z()],u_d1:()=>(P(),[u(e.t*i*.0062,40),u(e.t*i*.0024,40)]),u_d2:()=>[-u(e.t*i*.0052,40)+7.3,u(e.t*i*.0018,40)+3.1],u_ph1:()=>[v(e.t*i/132.4),v(e.t*i/167.2)],u_ph2:()=>[v(e.t*i/151.5+.37),v(e.t*i/192.9+.11)],u_phr:()=>[v(e.t/21),v(e.t/29)],u_phs:()=>[v(e.t*i/71),v(e.t*i/97)],u_lz:()=>[F(e.t*i/300+.1),F(e.t*i/410+.6),F(e.t*i/350+.35),F(e.t*i/470+.8)],u_lw:()=>[F(e.t*i/380+.45),F(e.t*i/330+.2)],u_sharp:()=>e.sharp,u_sun:()=>e.sun,u_appr:()=>e.appr.v,u_ring:()=>{if(!e.ring)return[0,0,-1,0];const r=(p()-e.ring.t)/1e3;if(r>2.2)return e.ring=null,[0,0,-1,0];const[n,s]=M(e.ring.x,e.ring.y);return[n,s,r,e.ring.v]},u_drop:()=>e.drop||[0,0,-1,0],u_shear:()=>e.shear.v};for(let r=0;r<O;r++)a["u_t"+r]=G(e.tr,r);return a},E=o=>{o>=0&&o<=1&&(e.appr.t=o,f&&(e.appr.v=o),t.style.setProperty("--noon-appr",o.toFixed(3)),f&&l&&l.set("u_appr",o))},X=()=>{const o=window.__PMO_PORTFOLIO__;if(o&&o.approvedShare>=0)return E(o.approvedShare);const a=document.querySelector('[data-kpi="approved"]');if(!a)return;const r=(a.textContent||"").match(/(\d+)\s*of\s*(\d+)/);r&&+r[2]>0&&E(+r[1]/+r[2])};addEventListener("pmo:portfolio",o=>{const a=o&&o.detail;a&&a.approvedShare>=0&&E(a.approvedShare)}),t.style.setProperty("--noon-appr",".4"),X(),setInterval(()=>{document.hidden||X()},2e3);const et=o=>`[data-tour="kpi-strip"] > div:nth-child(${o}) > div, [data-tour="health-cards"] > div:nth-child(${o}) > div`,q={u_side:"[data-sidebar]",u_nav:"[data-sidebar] > nav",u_acct:'[data-sidebar] [data-tour="account-tools"]',u_brand:'[data-sidebar] > [data-tour="brand"]'},ot={u_pv:'[data-tour="hero"] > div:has(.pmo-verdict)',u_pc:'[data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"])',u_ps:'[data-tour="hero"] div:has(> [data-tour="hero-spi-hint"])',u_pt:'[data-tour="hero-total"]'};for(let o=0;o<7;o++)q["u_c"+o]=et(o+1);q.u_c7='[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',q.u_c8='.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',q.u_c9=".pmo-page .pmo-reveal > div",q.u_c10=".pmo-page .pmo-reveal + .pmo-reveal > div",q.u_c11='.pmo-page .pmo-card-in:not(tr), [data-tour="projects-filters"]';const N=d(()=>l);N.u_lift=()=>e.lift.v,N.u_lp=()=>{const o=e.lp.rect;if(!o||!l||!l.canvas)return[0,0,0,0];const a=l.canvas,r=a.width/(a._hr?a._hr.width:innerWidth);return[o.left*r,(z()-o.bottom)*r,o.width*r,o.height*r]},N.u_lpA=()=>Math.max(0,e.lp.v),l=U({where:"app",name:"app",fragment:(x?`#define PHONE
`:"")+ut,uniforms:N,rects:q,fallback:"#F4FAFB",still:w,scale:x?.4:.5});const Y=d(()=>R);Y.u_stage=x?1:0,R=U({where:"hero",name:"hero",fragment:mt,uniforms:Y,still:w,scale:"device",rects:ot});const at=d(()=>A);if(A=U({where:'[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',name:"stage",fragment:ft,uniforms:at,still:w,scale:"device"}),f)return;if(gt(),x){let o=!1;setInterval(()=>{const a=document.querySelector("[data-sidebar]");if(!a||innerWidth>=720)return;const r=a.getBoundingClientRect(),n=r.right>40&&r.left>-20;n!==o&&(o=n,n?l.pause():l.resume())},400)}const J='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',Q=(o,a)=>{const r=e.trail,n=r[r.length-1],s=p();n&&(Math.hypot(o-n.x,a-n.y)<36||s-n.t<60)&&s-n.t<120||n&&Math.hypot(o-n.x,a-n.y)<8||(r.push({x:o,y:a,t:s}),r.length>O&&r.shift())};if(b){addEventListener("touchmove",r=>{const n=r.touches&&r.touches[0];n&&Q(n.clientX,n.clientY)},{passive:!0});let o=0;addEventListener("touchstart",r=>{const n=r.touches&&r.touches[0];if(!n)return;e.ring={x:n.clientX,y:n.clientY,t:p(),v:260};const s=r.target&&r.target.closest&&r.target.closest(J);clearTimeout(o),s&&(o=setTimeout(()=>{e.lp.rect=s.getBoundingClientRect(),e.lp.t=1},450))},{passive:!0});const a=()=>{clearTimeout(o),e.lp.t=0};addEventListener("touchend",a,{passive:!0}),addEventListener("touchcancel",a,{passive:!0}),addEventListener("touchmove",()=>{clearTimeout(o),e.lp.t&&(e.lp.t=0)},{passive:!0}),document.addEventListener("scroll",r=>{const n=r.target&&r.target.nodeType===1?r.target:document.scrollingElement;if(!n)return;const s=p(),m=n.scrollTop;if(e.lastScroll!=null&&s-e.lastScrollT<200){const h=(m-e.lastScroll)/Math.max(8,s-e.lastScrollT);e.shear.t=Math.max(-1.2,Math.min(1.2,e.shear.t*.6+h*.35))}e.lastScroll=m,e.lastScrollT=s},{passive:!0,capture:!0})}else{addEventListener("pointermove",a=>{a.pointerType!=="touch"&&Q(a.clientX,a.clientY)},{passive:!0});let o=null;addEventListener("pointerover",a=>{const r=a.target&&a.target.closest&&a.target.closest(J);r!==o&&(o=r,e.lift.t=r?1:0)},{passive:!0}),document.addEventListener("pointerleave",()=>{o=null,e.lift.t=0},{passive:!0})}document.addEventListener("click",o=>{const a=o.target&&o.target.closest&&o.target.closest("[data-nav]"),r=!a&&o.target&&o.target.closest&&o.target.closest("[data-tab]"),n=a||r;if(!n)return;const s=n.getBoundingClientRect(),m=a?s.right-12:s.left+s.width/2,h=s.top+s.height/2,g=a?1300:700;e.ring={x:m,y:h,t:p(),v:g},setTimeout(()=>j(m,h,g,.35),350)},{capture:!0,passive:!0}),b||setInterval(()=>{if(document.hidden)return;const o=document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');if(!o.length)return;const a=(p()-c)/1e3;o.forEach((r,n)=>{const s=.5+.5*Math.sin(a*.55+n*.9)*Math.cos(a*.23-n*.4),m=(.14+.3*s*e.sun).toFixed(2),h=`rgba(${Math.round(14+80*s)},${Math.round(133+60*s)},${Math.round(151+50*s)},${m})`;r._edge!==h&&(r._edge=h,r.style.setProperty("--edge",h))})},500)}function gt(){const f="http://www.w3.org/2000/svg",t=new WeakSet,b=()=>document.querySelectorAll(".recharts-area-curve, .recharts-line-curve"),x=i=>{const p=i.getBoundingClientRect();return p.width>40&&p.bottom>0&&p.top<innerHeight},S=i=>{let p=0;try{p=i.getTotalLength()}catch{}if(!p)return;const c=i.getPointAtLength(p),u=document.createElementNS(f,"circle");u.setAttribute("cx",c.x),u.setAttribute("cy",c.y),u.setAttribute("r","4"),u.setAttribute("fill","none"),u.setAttribute("stroke","#0E8597"),u.setAttribute("stroke-width","1.5"),u.style.pointerEvents="none",u.style.transformBox="fill-box",u.style.transformOrigin="center",i.parentNode.appendChild(u);const v=u.animate([{transform:"scale(.6)",opacity:.9},{transform:"scale(4.2)",opacity:0}],{duration:1100,easing:"cubic-bezier(.2,.7,.3,1)"});v.onfinish=()=>u.remove()},w=i=>{let p=0;try{p=i.getTotalLength()}catch{}if(!p||p<80)return;const c=i.cloneNode(!1);c.removeAttribute("class"),c.setAttribute("fill","none"),c.setAttribute("stroke","#FFFFFF"),c.setAttribute("stroke-width","2.5"),c.setAttribute("stroke-linecap","round"),c.style.pointerEvents="none",c.style.filter="drop-shadow(0 0 4px rgba(127,216,224,.9))",c.setAttribute("stroke-dasharray",`70 ${p+80}`),i.parentNode.appendChild(c);const u=c.animate([{strokeDashoffset:70},{strokeDashoffset:-p}],{duration:1600,easing:"cubic-bezier(.45,0,.25,1)"});u.onfinish=()=>c.remove()};setInterval(()=>{document.hidden||b().forEach(i=>{t.has(i)||x(i)&&(t.add(i),setTimeout(()=>S(i),1300))})},1200),setInterval(()=>{if(document.hidden)return;const i=[...b()].filter(p=>!p.getAttribute("stroke-dasharray")&&x(p));i[0]&&w(i[0])},14e3)}export{$t as default};
