import{a as rt,c as it,l as nt,e as st,b as U,G as V}from"./kit2-C-Hai3bg.js";import{ae as Q}from"./index-ySXGsBiH.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const W=16,Z=12,pt=Array.from({length:W},(f,t)=>`uniform vec4 u_t${t};`).join(""),lt=Array.from({length:W},(f,t)=>`wake(p, u_t${t}, w, we);`).join(""),dt=Array.from({length:Z},(f,t)=>`uniform vec4 u_c${t};`).join(""),ct=Array.from({length:Z},(f,t)=>`card(p, u_c${t}, sh, pg, inC, w);`).join(""),K=`
uniform vec2 u_off; uniform vec2 u_vp;
uniform vec2 u_d1; uniform vec2 u_d2; uniform vec2 u_ph1; uniform vec2 u_ph2; uniform vec2 u_phr; uniform vec2 u_phs;
uniform float u_sharp; uniform float u_sun; uniform float u_appr;
uniform vec4 u_ring; uniform vec4 u_drop; uniform float u_shear;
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
  w += 5. * vec2(sin(q.y / 41. + 6.2831853 * u_phr.x), cos(q.x / 47. - 6.2831853 * u_phr.y));
  // a finer, slower warp rounds the cell walls into the soft curves of real caustics
  w += (vec2(vn(q / 78. + u_d2 * .6), vn(q / 78. + 9.1 - u_d2 * .6)) - .5) * 30.;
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
`,ht=V+K+`
uniform vec4 u_side; uniform vec4 u_nav; uniform vec4 u_acct; uniform vec4 u_brand;
uniform float u_lift; uniform vec4 u_lp; uniform float u_lpA;
${dt}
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
  if (!inSide) { ${ct} }
  if (inC > .5) { gl_FragColor = vec4(.965, .985, .99, 1.); return; }
  #ifndef PHONE
  ${lt}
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
  float e1 = vor(qb / 150. + u_d1, u_ph1);
  #ifndef PHONE
  float e2 = vor(rot(.55) * qb / 196. + u_d2, u_ph2);
  #else
  float e2 = 1.;
  #endif
  // out of focus: gaussian lines ~10-14 px wide, the crossings a little hotter
  float s1 = exp(-e1 * e1 / .0058), s2 = exp(-e2 * e2 / .0072);
  float caus = s1 * .62 + s2 * .48 + s1 * s2 * .9;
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
}`,ut=V+K+`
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
    vec2 qb = bend(q);
    vec2 v1 = vor3(qb / 150. + u_d1, u_ph1), v2 = vor3(rot(.55) * qb / 196. + u_d2, u_ph2);
    // focus: a slow field along the net. Where it is high the lines pull thin and burn; where low they spread and dim.
    float fA = vn(qb / 170. + vec2(sin(6.2831853 * u_phs.x), cos(6.2831853 * u_phs.y)) * .22);
    float fB = vn(rot(.9) * qb / 210. - vec2(cos(6.2831853 * u_phs.y), sin(6.2831853 * u_phs.x)) * .22 + 4.2);
    float w0 = mix(.075, .015, su);
    vec3 b1 = beam(v1, w0 * mix(1.9, .62, fA), mix(.35, 1.35, fA * fA));
    vec3 b2 = beam(v2, w0 * 1.1 * mix(1.9, .7, fB), mix(.28, 1.15, fB * fB));
    float core = b1.x + b2.x * .85;
    float bloom = b1.y + b2.y * .8;
    float knot = b1.z + b2.z * .8 + b1.y * b2.y * 1.6;
    // a broad, slow sheet of light from a larger, higher swell: the brilliant patches of a real pool floor
    float sheet = smoothstep(.45, .95, vn(rot(-.35) * qb / 300. + vec2(cos(6.2831853 * u_phs.y), sin(6.2831853 * u_phs.x)) * .6 + 3.1));
    float region = .62 + .5 * vn(q / 520. + vec2(sin(6.2831853 * u_phs.x), cos(6.2831853 * u_phs.y)) * .45 - u_d2 * .25);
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
    // the cores: white, faintly warm where they burn hottest
    float wA = clamp(core * .95 * lit + seam * .65 + max(rip, 0.) * .8, 0., 1.);
    col = mix(col, vec3(1., .995, .975), wA);
    col = mix(col, col * vec3(.72, .82, .86), max(-rip, 0.) * .35);
    // knots flare: a hot warm-white point with its own halo, a hint of dispersion at the rim
    float hot = clamp(knot * lit * (1. + max(rip, 0.)), 0., 2.5);
    col += vec3(.55, .48, .30) * smoothstep(.2, 1.8, hot) * .35 * su;
    col = mix(col, vec3(1., .98, .90), smoothstep(.6, 1.6, hot) * .85 * su);
    float g = glitter(q, 13.) * smoothstep(.35, 1.1, core) * su * bo;
    col = mix(col, vec3(1.), clamp(g, 0., 1.) * .9);
    col = min(col, vec3(1.));
    // the sun's own reflection breathes along the surface at the top
    vec2 gd = (lp - vec2(hs.x * (.68 + .05 * sin(6.2831853 * u_phs.x)), hs.y - 6.)) / vec2(300., 60.);
    float glare = exp(-dot(gd, gd)) * (.8 + .2 * sin(6.2831853 * u_phs.y + 1.)) * su;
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
      vec2 gq = p / 150. + vec2(u_d1.x * 6., -u_d1.y * 9.);
      float pool = smoothstep(.42, .9, vn(gq + vec2(sin(6.2831853 * u_phr.x), cos(6.2831853 * u_phr.y)) * .32)) * smoothstep(.28, .8, vn(rot(.7) * gq * 1.7 + 5.3 - vec2(cos(6.2831853 * u_phr.y), sin(6.2831853 * u_phr.x)) * .26));
      float cool = smoothstep(.55, .95, vn(gq * .8 + 11.7 + vec2(cos(6.2831853 * u_phr.x), sin(6.2831853 * u_phr.y)) * .3));
      plate = mix(plate, vec3(.86, .94, .955), cool * .85 * su);
      plate = mix(plate, vec3(1.), pool * su);
      plate = mix(plate, vec3(.20, .55, .62), (hair(lp, u_pv, u_pc) + hair(lp, u_pc, u_ps) + hair(lp, u_ps, u_pt)) * .22);
    }
    float tA = 1. - smoothstep(-px, px * .5, dm);
    col = mix(col, plate, tA);
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`,mt=V+K+`
void main(){
  vec2 lp = gl_FragCoord.xy / u_dpr; vec2 p = lp + u_off; vec2 hs = u_res / u_dpr; float su = sunAt(p);
  vec2 w = vec2(0.); float we = 0.;
  wake(p, u_t0, w, we); wake(p, u_t1, w, we); wake(p, u_t2, w, we); wake(p, u_t3, w, we); wake(p, u_t4, w, we); wake(p, u_t5, w, we);
  float rb = ringAt(p, u_ring, 22., w);
  vec2 q = p + w; q.y -= u_scroll * .12;
  vec2 qb = bend(q);
  vec2 v1 = vor3(qb / 150. + u_d1, u_ph1), v2 = vor3(rot(.55) * qb / 196. + u_d2, u_ph2);
  float fA = vn(qb / 170. + vec2(sin(6.2831853 * u_phs.x), cos(6.2831853 * u_phs.y)) * .22);
  float fB = vn(rot(.9) * qb / 210. - vec2(cos(6.2831853 * u_phs.y), sin(6.2831853 * u_phs.x)) * .22 + 4.2);
  float w0 = mix(.075, .016, su);
  vec3 b1 = beam(v1, w0 * mix(1.9, .62, fA), mix(.35, 1.3, fA * fA));
  vec3 b2 = beam(v2, w0 * 1.1 * mix(1.9, .7, fB), mix(.28, 1.1, fB * fB));
  float core = b1.x + b2.x * .85, bloom = b1.y + b2.y * .8, knot = b1.z + b2.z * .8 + b1.y * b2.y * 1.6;
  float region = .55 + .5 * vn(q / 520. + vec2(sin(6.2831853 * u_phs.x), cos(6.2831853 * u_phs.y)) * .9 - u_d2 * .25);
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
}`;let O=null;function _t(){if(O)return O;const f="meridian",t=`html[data-theme="${f}"]`,x="#F4FAFB",F="#F0F8F9",S="#0C2230",w="#263F4E",s="#3E5664",p="#475F6B",d="#0A5E9E",h="#0C6FB8",v="#F2A93B",o="#0E8597",g="#08303E",m=l=>`rgba(14,133,151,${l})`,B=l=>`rgba(10,94,158,${l})`,y=l=>`rgba(255,255,255,${l})`,P="rgba(232,246,248,0.70)",C="rgba(236,248,250,0.40)",k="0 1px 2px rgba(12,34,48,.06), 0 14px 34px -14px rgba(10,94,158,.22)",_="cubic-bezier(.34,1.56,.64,1)",M="linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",H=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div`,j=`${t} [data-tour="kpi-strip"] > div > div[data-spot], ${t} [data-tour="health-cards"] > div > div[data-spot]`,R=l=>`${t} [data-tour="kpi-strip"] > div > div${l}, ${t} [data-tour="health-cards"] > div > div${l}`,D=`${t} div:has(> [data-tour="detail-hero"])`,I=[["37, 211, 102","#0B7A3B"],["242, 169, 59","#8F5A06"],["232, 166, 60","#8A5405"],["216, 176, 74","#765605"],["34, 196, 168","#08705F"],["74, 155, 224","#1F5FA0"],["229, 72, 77","#B42328"],["14, 143, 110","#0A7459"],["185, 116, 10","#8A5405"]],L=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;return O={key:f,name:"Noon",mode:"light",group:"2.0",blurb:"Noon light through clear water; cards stand in the pool and focus it. The sun reaches deeper as more projects are approved.",swatch:{side:g,page:x,hero:"#E8F6F8",accent:d,line:o},fonts:[Q("Schibsted Grotesk","v2/meridian-schibsted.woff2","400 900"),Q("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:"'Noon Punct', 'Schibsted Grotesk', 'Inter', sans-serif",mono:"'JetBrains Mono', ui-monospace, monospace"},type:{display:{fontWeight:700,letterSpacing:"-0.02em"},h1:{fontWeight:650,letterSpacing:"-0.02em"},h2:{fontWeight:650,letterSpacing:"-0.02em"},metricXL:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:650,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metric:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:650,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metricSm:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:600,letterSpacing:"-0.01em",fontVariantNumeric:"tabular-nums lining-nums"},label:{fontFamily:"'Schibsted Grotesk', sans-serif",fontSize:10.5,fontWeight:650,letterSpacing:"0.07em"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:8,md:10,lg:14,xl:18},brand:{blue:d,blueBright:h,gold:v,goldDeep:"#D98A1F",goldText:"#8F5A06",blueText:d},data:{positive:"#0A7459",info:"#2266D4",warning:"#9A6006",danger:"#C42F2F",neutral:"#5E7380",violet:"#6E4BD8",cyan:"#0B7F95"},dataText:{positive:"#08604A",warning:"#7E4E05",danger:"#A82A2A",cyan:"#0A6E81",info:"#2266D4",violet:"#6E4BD8",neutral:"#4E6370"},tokens:{page:x,pageAlt:x,surface:"#FFFFFF",surfaceRaised:"#FFFFFF",surfaceHi:F,surfaceFloat:"#FFFFFF",surfaceOver:"#FFFFFF",glass:"#FFFFFF",sidebar:"linear-gradient(180deg, #0A3640, #06222C)",sidebarFg:"#E2F3F5",sidebarFgSoft:"#A9CDD4",sidebarFgOn:"#FFFFFF",sidebarName:"#FFFFFF",sidebarBorder:"rgba(169,205,212,.16)",sidebarHover:"rgba(127,216,224,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(244,250,251,0.82)",border:"rgba(12,34,48,.08)",borderStrong:"rgba(12,34,48,.14)",borderAccent:B(.35),text:S,textSoft:w,muted:s,dim:p,onAccent:"#FFFFFF",inputBg:"#FFFFFF",inputBorder:"rgba(12,34,48,.16)",inputFocus:d,rowAlt:"transparent",rowHover:m(.06),rowActive:m(.1),shadowSm:"0 1px 2px rgba(12,34,48,.06)",shadow:k,shadowLg:"0 2px 4px rgba(12,34,48,.06), 0 22px 44px -16px rgba(10,94,158,.30)",glowSoft:l=>`0 0 0 1px ${l}55, ${k}`,glowRingHover:l=>`0 0 0 1.5px ${l}, 0 16px 34px -14px ${l}66`,wash:"16",washStrong:"26",badge:"1F",ring:"55",glow:"30",goldText:"#8F5A06",cursorLight:m(.05),cursorLightHero:"transparent",ambient:"none",hero:P,heroBorder:y(.75),heroFg:S,heroFgSoft:w,heroFgMuted:s,heroFgDim:p,heroDivider:"rgba(12,34,48,.10)",heroAccent:d,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:d,blueBright:h,gold:v},css:it(f,{tip:"#FFFFFF",navActive:"rgba(127,216,224,.13)",navShadow:"inset 0 0 0 1px rgba(127,216,224,.22), inset 0 1px 0 rgba(255,255,255,.08)",navOn:"#FFFFFF",rail:"#7FD8E0",railGlow:"0 0 10px rgba(127,216,224,.55)",tile:"rgba(127,216,224,.12)",icon:"#BFF0F4",hoverIcon:"#FFFFFF",hoverTile:"rgba(127,216,224,.10)",tabOn:"#BFF0F4",tabArt:"background: radial-gradient(40% 120% at 30% 0%, rgba(127,216,224,.22), transparent 70%), radial-gradient(30% 90% at 80% 100%, rgba(127,216,224,.14), transparent 70%); inset: 0 -40% 0 -40%; animation: noonTabA 16s ease-in-out infinite alternate;"})+`
@font-face { font-family: 'Noon Punct'; src: url(/riphah-pmo-portal/themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0025, U+002C, U+002E, U+003A; }
${t} body { background: ${x} !important; }
${t} .pmo-grid { display: none !important; }
${t} body, ${t} table { font-variant-numeric: tabular-nums; }
${t} ::selection { background: ${m(.22)}; color: ${S}; }
${nt(f,{see:{shell:"transparent",page:"rgba(244,250,251,0.32)"},tilt:!1})}
${st(f,{rise:10,ms:480,step:40,ease:_})}
${[1,2,3,4,5,6,7,8].map(l=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${l}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-child(${l}) { animation-delay: ${Math.abs(l-4)*40}ms; }`).join(`
`)}

/* ── the sidebar is the deep end: transparent while the pool is drawn behind it (desktop), deep water otherwise ── */
${t} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${t} [data-sidebar]::before { background: linear-gradient(180deg, rgba(127,216,224,.0), rgba(127,216,224,.0)); }
@media (min-width: 720px) { ${L} [data-sidebar] { background: transparent !important; box-shadow: inset -1px 0 0 rgba(127,216,224,.30), inset -2px 0 10px -6px rgba(127,216,224,.35) !important; } }
${t} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .2s ease, color .2s ease !important; }
${t} [data-sidebar] [data-nav] > div { transition: box-shadow .46s ${_}, background .2s ease !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: 0 0 0 1.5px rgba(127,216,224,.65), 0 0 12px -2px rgba(127,216,224,.5) !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: #0D3D49 !important; border-color: rgba(127,216,224,.35) !important; color: #E2F3F5 !important; box-shadow: 0 0 0 3px rgba(6,34,44,.6) !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, #7FD8E0, ${h}) !important; color: #04202A !important; box-shadow: 0 0 0 2px rgba(6,34,44,.8), 0 0 0 3px rgba(127,216,224,.35) !important; }
${t} [data-role-label] { color: #BFF0F4 !important; background: rgba(127,216,224,.12) !important; box-shadow: inset 0 0 0 1px rgba(127,216,224,.28); }
${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${v} !important; color: #2A1A02 !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${v} !important; color: #2A1A02 !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"] { background: #7FD8E0 !important; opacity: 1 !important; }
${t} [data-topbar] span[style*="width: 11px"] { background: ${o} !important; opacity: 1 !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(127,216,224,.07) !important; color: #CDE6EA !important; }

/* ── top bar: water-glass, no blur over the living layer ── */
${t} [data-topbar] { border-bottom: 1px solid rgba(12,34,48,.07) !important; box-shadow: 0 1px 0 rgba(255,255,255,.7) inset !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-tour="page-title"] { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: aqua glass over the pool; the glints are drawn inside it, never under a figure ── */
${t} [data-tour="hero"] { box-shadow: inset 0 1px 0 ${y(.9)}, inset 0 -1px 0 ${m(.18)}, ${k} !important; }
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
${t} [data-tour="projects-hero"] { background: ${C} !important; box-shadow: inset 0 1px 0 ${y(.9)}, inset 0 -1px 0 ${m(.18)}, ${k} !important; border-color: ${y(.75)} !important; }
${t} [data-tour="projects-hero"]::before { background: none; }
${D} { background: ${C} !important; box-shadow: inset 0 1px 0 ${y(.9)}, inset 0 -1px 0 ${m(.18)}, ${k} !important; }
${t} [data-tour="detail-hero"] h2 { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
${t} [data-tour="detail-hero"] > div:first-child > div:first-child { width: fit-content; max-width: 100%; padding: 2px 8px; background: ${m(.12)}; color: ${w} !important; border-radius: 6px; box-shadow: inset 0 0 0 1px ${m(.18)}; }
${t} [data-tour="detail-approved"] > div:nth-child(2) { color: ${d} !important; }

/* ── KPI cards: glass blocks standing in the pool (the card and its figures never move; only the backplate tilts) ── */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 13px !important; }
@media (min-width: 1760px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${H} { background: #FFFFFF !important; transform: none !important; isolation: isolate;
  border-color: var(--edge, ${m(.16)}) !important;
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${m(.18)}, ${k} !important;
  transition: border-color .4s ease !important; }
${j} {
  background-image: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${m(.13)}, transparent 70%), radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(127,216,224,.12), transparent 70%) !important; }
${R("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1;
  background: linear-gradient(180deg, rgba(232,246,248,.85), rgba(255,255,255,0) 34%), linear-gradient(0deg, ${m(.07)}, transparent 42%), radial-gradient(120% 60% at 100% 100%, ${m(.06)}, transparent 60%);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) scale(1.002); transform-origin: 50% 50%; transition: none; }
${R("::after")} { content: ""; position: absolute; inset: -1px; border-radius: inherit; padding: 1.5px; pointer-events: none; z-index: 3;
  background: linear-gradient(135deg, #FFFFFF, #6FD6E4 38%, ${h} 75%, #6FD6E4); opacity: 0;
  -webkit-mask: ${M}; -webkit-mask-composite: xor; mask: ${M}; mask-composite: exclude; }
${t}[data-noon-rim] [data-tour="kpi-strip"] > div > div::after, ${t}[data-noon-rim] [data-tour="health-cards"] > div > div::after { animation: noonRim .62s ${_} var(--rim-delay, 0ms) both; }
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
  background: linear-gradient(90deg, ${d}, ${h} 70%, #3FA9D6) !important; box-shadow: 0 2px 10px -1px ${B(.45)} !important;
  transition: left .46s ${_}, width .46s ${_} !important; }
/* loose dim text right under the tabs (the Project Health hint) sits on a plate */
${t} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(244,250,251,.86); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }
${t} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; right: 7px; top: .5px; width: 9px; height: 1.5px; border-radius: 2px; background: #FFFFFF; opacity: .95; }
${t} [data-tour="tab-strip"] { border-bottom-color: rgba(12,34,48,.10) !important; background: rgba(244,250,251,.84); border-radius: 12px 12px 0 0;
  box-shadow: 0 -2px 16px 6px rgba(244,250,251,.42); }

/* ── tables ── */
${t} table thead th { background: ${F} !important; color: ${s} !important; font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 650 !important;
  font-size: 10.5px !important; letter-spacing: .07em !important; text-transform: uppercase; box-shadow: inset 0 -1px 0 ${m(.22)} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: rgba(12,34,48,.06) !important; }
/* tables and lists are solid: text never sits on the water */
${t} table, ${t} [data-tour="projects-table"], ${t} [data-tour="projects-filters"] { background-color: #FFFFFF !important; }
${t} table tbody tr > td { background-color: #FFFFFF; }
${t} table tbody td:first-child { transition: box-shadow .46s ${_}; }
${t} table tbody tr:hover > td { background: ${m(.06)} !important; }
${t} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${d} !important; }
${t} table [style*="monospace"], ${t} [data-tour="projects-table"] code { font-family: 'JetBrains Mono', monospace !important; color: ${w}; }

/* ── charts: aqua areas, glowing strokes, bars that rise with a springy overshoot ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: rgba(12,34,48,.07) !important; stroke-dasharray: 2 5; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${s} !important; font-variant-numeric: tabular-nums; }
${t} #pmoActualFill stop:first-child { stop-color: ${o}; stop-opacity: .30; }
${t} #pmoActualFill stop:last-child { stop-color: ${o}; stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .14; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { filter: drop-shadow(0 0 4px rgba(14,133,151,.35)); }
${t} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: noonBar .52s ${_} backwards; }
${[2,3,4,5,6,7,8,9,10,11,12].map(l=>`${t} .recharts-bar-rectangle:nth-child(${l}) { animation-delay: ${Math.min(360,(l-1)*30)}ms; }`).join(`
`)}
@keyframes noonBar { from { transform: scaleY(.55); opacity: .3; } }
${t} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${m(.06)} !important; }
${t} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${m(.3)} !important; box-shadow: 0 12px 28px -12px rgba(10,94,158,.30) !important; }
${t} [role="tooltip"] { border-color: ${m(.28)} !important; }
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
${I.map(([l,q])=>`${t} :where([style^="color: rgb(${l})"], [style*="; color: rgb(${l})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *)) { color: ${q} !important; }`).join(`
`)}
/* the "View projects" hint sits at full strength in a quiet slate-teal (it was a 55 % ghost) */
${t} [data-kpi] > .pmo-near > div[style*="opacity: 0.55"] { opacity: 1 !important; color: #2F6276 !important; }
/* row actions read at rest; Delete turns red only under the pointer */
${t} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${t} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${s} !important; }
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
${t} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid rgb(242, 169, 59)"] { border-bottom-color: ${d} !important; color: ${d} !important; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="hero"] { padding-top: 92px !important; }
  ${t} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(244,250,251,.82); border-radius: 12px; padding: 10px 12px; margin: -6px -6px 0; }
  ${t}[data-living-hero="gl"] [data-tour="hero"] > div:has(.pmo-verdict), ${t}[data-living-hero="still"] [data-tour="hero"] > div:has(.pmo-verdict) { background: transparent; }
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-sidebar] { background: linear-gradient(180deg, #0A3640, #06222C) !important; }
}
`,live(l){const q=!!l.calm;rt(l,{see:x,tiltMax:3}),ft(q)}},O}function ft(f){const t=document.documentElement,x=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,F=x||innerWidth<720,S=!!window.__PMO_SIM__,w=14,s=F?1:.38,p=()=>performance.now(),d=p(),h=(e,a)=>{const r=e%(2*a);return a-Math.abs(a-r)},v=e=>e-Math.floor(e),o={stamp:-1,t:w,trail:[],tr:[],ring:null,drop:null,lift:{v:0,w:0,t:0},lp:{v:0,w:0,t:0,rect:null},shear:{v:0,w:0,t:0},appr:{v:.4,t:.4},sharp:1,sun:1,mo:{state:"done",t0:0,k:1,base:0,at:0,rimDone:!1,sweepDone:!1},lastScroll:null,lastScrollT:0};let g=null,m=null,B=null;const y=()=>{const e=g&&g.canvas;return e&&e._hr&&e._hr.height||innerHeight},P=(e,a)=>[e,y()-a],C="pmo-v2-moment-meridian";let k=!1;try{k=!!sessionStorage.getItem(C)}catch{}!k&&!f&&!S&&(o.mo.state="wait"),o.mo.state==="wait"&&(o.sharp=0,o.sun=0);const _=(e,a,r,i=170,n=14)=>{const u=i*(a-e.v)-n*e.w;e.w+=u*r,e.v+=e.w*r};function M(){const e=p();if(e-o.stamp<4)return;const a=o.stamp<0?0:Math.min(.05,(e-o.stamp)/1e3);o.stamp=e;const r=f?w:(e-d)/1e3;o.t=r,_(o.lift,o.lift.t,a),_(o.lp,o.lp.t,a),_(o.shear,o.shear.t,a,120,11),o.shear.t*=Math.exp(-a*6),o.appr.v+=(o.appr.t-o.appr.v)*(f?1:1-Math.exp(-a/1.4));const i=[],n=o.trail.length;for(let u=0;u<n;u++){const c=o.trail[u],b=(e-c.t)/1e3,A=n-1-u,z=Math.min(1,(16-A)/4)*(b<2.6?1:0);i.push([c.x,y()-c.y,b,Math.max(0,z)])}o.tr=i,H(e)}function H(e){const a=o.mo;if(a.state==="done"){o.sharp=1,o.sun=1;return}if(a.state==="wait"){if(e-(a.at||0)<250||(a.at=e,t.getAttribute("data-living-app")!=="gl"))return;const u=document.querySelector('[data-tour="hero"]');if(!u)return;const c=u.getBoundingClientRect();if(c.bottom<0||c.top>innerHeight||!c.width)return;const b=u.querySelector('div:has(> [data-tour="hero-spi-hint"])'),A=u.querySelector('[data-tour="hero-total"]');let z=c.left+c.width*.78,T=c.top+c.height*.5;if(b&&A){const $=b.getBoundingClientRect(),G=A.getBoundingClientRect();z=G.left>$.right+10?($.right+G.left)/2:($.left+$.right)/2,T=Math.max(c.top+16,Math.min($.top,G.top)-22)}a.drop={x:z,y:T},a.state="run",a.t0=e,a.k=1,a.base=0;const at=()=>{if(a.state!=="run")return;const $=j(p());a.base=$,a.t0=p(),a.k=Math.max(1,(3-$)/.3)};["pointerdown","keydown","wheel","touchstart"].forEach($=>addEventListener($,at,{passive:!0,once:!0}));return}const r=j(e),i=Math.min(1,r/1.6),n=i*i*(3-2*i);if(o.sharp=n,o.sun=n,r>=1.6){const u=r-1.6,[c,b]=P(a.drop.x,a.drop.y);o.drop=[c,b,u,520],a.rimDone||(a.rimDone=!0,D(a.drop.x,a.drop.y,520,0,1/a.k))}if(r>=2.3&&!a.sweepDone&&(a.sweepDone=!0,t.setAttribute("data-noon-sweep",""),setTimeout(()=>t.removeAttribute("data-noon-sweep"),900)),r>=3){a.state="done",o.drop=null,o.sharp=1,o.sun=1;try{sessionStorage.setItem(C,"1")}catch{}}}const j=e=>o.mo.base+(e-o.mo.t0)/1e3*o.mo.k;let R=0;function D(e,a,r,i,n=1){const u=document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');if(!u.length)return;let c=0;u.forEach(b=>{const A=b.getBoundingClientRect(),z=Math.hypot(A.left+A.width/2-e,A.top+A.height/2-a),T=Math.max(0,(z/r-i)*1e3*n);c=Math.max(c,T),b.style.setProperty("--rim-delay",Math.round(T)+"ms")}),t.removeAttribute("data-noon-rim"),requestAnimationFrame(()=>t.setAttribute("data-noon-rim","")),clearTimeout(R),R=setTimeout(()=>t.removeAttribute("data-noon-rim"),c+900)}const I=(e,a)=>()=>(M(),o.tr[a]||[0,0,9,0]),L=e=>{const a={u_off:()=>{const r=e(),i=r&&r.canvas,n=i&&i._hr;return!n||r===g?[0,0]:[n.left,y()-n.top-n.height]},u_vp:()=>[innerWidth,y()],u_d1:()=>(M(),[h(o.t*s*.0062,40),h(o.t*s*.0024,40)]),u_d2:()=>[-h(o.t*s*.008,40)+7.3,h(o.t*s*.0022,40)+3.1],u_ph1:()=>[v(o.t*s/132.4),v(o.t*s/167.2)],u_ph2:()=>[v(o.t*s/151.5+.37),v(o.t*s/192.9+.11)],u_phr:()=>[v(o.t/21),v(o.t/29)],u_phs:()=>[v(o.t*s/71),v(o.t*s/97)],u_sharp:()=>o.sharp,u_sun:()=>o.sun,u_appr:()=>o.appr.v,u_ring:()=>{if(!o.ring)return[0,0,-1,0];const r=(p()-o.ring.t)/1e3;if(r>2.2)return o.ring=null,[0,0,-1,0];const[i,n]=P(o.ring.x,o.ring.y);return[i,n,r,o.ring.v]},u_drop:()=>o.drop||[0,0,-1,0],u_shear:()=>o.shear.v};for(let r=0;r<W;r++)a["u_t"+r]=I(o.tr,r);return a},l=e=>{e>=0&&e<=1&&(o.appr.t=e,f&&(o.appr.v=e),t.style.setProperty("--noon-appr",e.toFixed(3)),f&&g&&g.set("u_appr",e))},q=()=>{const e=window.__PMO_PORTFOLIO__;if(e&&e.approvedShare>=0)return l(e.approvedShare);const a=document.querySelector('[data-kpi="approved"]');if(!a)return;const r=(a.textContent||"").match(/(\d+)\s*of\s*(\d+)/);r&&+r[2]>0&&l(+r[1]/+r[2])};addEventListener("pmo:portfolio",e=>{const a=e&&e.detail;a&&a.approvedShare>=0&&l(a.approvedShare)}),t.style.setProperty("--noon-appr",".4"),q(),setInterval(()=>{document.hidden||q()},2e3);const tt=e=>`[data-tour="kpi-strip"] > div:nth-child(${e}) > div, [data-tour="health-cards"] > div:nth-child(${e}) > div`,E={u_side:"[data-sidebar]",u_nav:"[data-sidebar] > nav",u_acct:'[data-sidebar] [data-tour="account-tools"]',u_brand:'[data-sidebar] > [data-tour="brand"]'},et={u_pv:'[data-tour="hero"] > div:has(.pmo-verdict)',u_pc:'[data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"])',u_ps:'[data-tour="hero"] div:has(> [data-tour="hero-spi-hint"])',u_pt:'[data-tour="hero-total"]'};for(let e=0;e<7;e++)E["u_c"+e]=tt(e+1);E.u_c7='[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',E.u_c8='.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',E.u_c9=".pmo-page .pmo-reveal > div",E.u_c10=".pmo-page .pmo-reveal + .pmo-reveal > div",E.u_c11='.pmo-page .pmo-card-in:not(tr), [data-tour="projects-filters"]';const N=L(()=>g);N.u_lift=()=>o.lift.v,N.u_lp=()=>{const e=o.lp.rect;if(!e||!g||!g.canvas)return[0,0,0,0];const a=g.canvas,r=a.width/(a._hr?a._hr.width:innerWidth);return[e.left*r,(y()-e.bottom)*r,e.width*r,e.height*r]},N.u_lpA=()=>Math.max(0,o.lp.v),g=U({where:"app",name:"app",fragment:(F?`#define PHONE
`:"")+ht,uniforms:N,rects:E,fallback:"#F4FAFB",still:w,scale:F?.4:.5});const X=L(()=>m);X.u_stage=F?1:0,m=U({where:"hero",name:"hero",fragment:ut,uniforms:X,still:w,scale:"device",rects:et});const ot=L(()=>B);if(B=U({where:'[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',name:"stage",fragment:mt,uniforms:ot,still:w,scale:"device"}),f)return;if(vt(),F){let e=!1;setInterval(()=>{const a=document.querySelector("[data-sidebar]");if(!a||innerWidth>=720)return;const r=a.getBoundingClientRect(),i=r.right>40&&r.left>-20;i!==e&&(e=i,i?g.pause():g.resume())},400)}const Y='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',J=(e,a)=>{const r=o.trail,i=r[r.length-1],n=p();i&&(Math.hypot(e-i.x,a-i.y)<36||n-i.t<60)&&n-i.t<120||i&&Math.hypot(e-i.x,a-i.y)<8||(r.push({x:e,y:a,t:n}),r.length>W&&r.shift())};if(x){addEventListener("touchmove",r=>{const i=r.touches&&r.touches[0];i&&J(i.clientX,i.clientY)},{passive:!0});let e=0;addEventListener("touchstart",r=>{const i=r.touches&&r.touches[0];if(!i)return;o.ring={x:i.clientX,y:i.clientY,t:p(),v:260};const n=r.target&&r.target.closest&&r.target.closest(Y);clearTimeout(e),n&&(e=setTimeout(()=>{o.lp.rect=n.getBoundingClientRect(),o.lp.t=1},450))},{passive:!0});const a=()=>{clearTimeout(e),o.lp.t=0};addEventListener("touchend",a,{passive:!0}),addEventListener("touchcancel",a,{passive:!0}),addEventListener("touchmove",()=>{clearTimeout(e),o.lp.t&&(o.lp.t=0)},{passive:!0}),document.addEventListener("scroll",r=>{const i=r.target&&r.target.nodeType===1?r.target:document.scrollingElement;if(!i)return;const n=p(),u=i.scrollTop;if(o.lastScroll!=null&&n-o.lastScrollT<200){const c=(u-o.lastScroll)/Math.max(8,n-o.lastScrollT);o.shear.t=Math.max(-1.2,Math.min(1.2,o.shear.t*.6+c*.35))}o.lastScroll=u,o.lastScrollT=n},{passive:!0,capture:!0})}else{addEventListener("pointermove",a=>{a.pointerType!=="touch"&&J(a.clientX,a.clientY)},{passive:!0});let e=null;addEventListener("pointerover",a=>{const r=a.target&&a.target.closest&&a.target.closest(Y);r!==e&&(e=r,o.lift.t=r?1:0)},{passive:!0}),document.addEventListener("pointerleave",()=>{e=null,o.lift.t=0},{passive:!0})}document.addEventListener("click",e=>{const a=e.target&&e.target.closest&&e.target.closest("[data-nav]"),r=!a&&e.target&&e.target.closest&&e.target.closest("[data-tab]"),i=a||r;if(!i)return;const n=i.getBoundingClientRect(),u=a?n.right-12:n.left+n.width/2,c=n.top+n.height/2,b=a?1300:700;o.ring={x:u,y:c,t:p(),v:b},setTimeout(()=>D(u,c,b,.35),350)},{capture:!0,passive:!0}),x||setInterval(()=>{if(document.hidden)return;const e=document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');if(!e.length)return;const a=(p()-d)/1e3;e.forEach((r,i)=>{const n=.5+.5*Math.sin(a*.55+i*.9)*Math.cos(a*.23-i*.4),u=(.14+.3*n*o.sun).toFixed(2),c=`rgba(${Math.round(14+80*n)},${Math.round(133+60*n)},${Math.round(151+50*n)},${u})`;r._edge!==c&&(r._edge=c,r.style.setProperty("--edge",c))})},500)}function vt(){const f="http://www.w3.org/2000/svg",t=new WeakSet,x=()=>document.querySelectorAll(".recharts-area-curve, .recharts-line-curve"),F=s=>{const p=s.getBoundingClientRect();return p.width>40&&p.bottom>0&&p.top<innerHeight},S=s=>{let p=0;try{p=s.getTotalLength()}catch{}if(!p)return;const d=s.getPointAtLength(p),h=document.createElementNS(f,"circle");h.setAttribute("cx",d.x),h.setAttribute("cy",d.y),h.setAttribute("r","4"),h.setAttribute("fill","none"),h.setAttribute("stroke","#0E8597"),h.setAttribute("stroke-width","1.5"),h.style.pointerEvents="none",h.style.transformBox="fill-box",h.style.transformOrigin="center",s.parentNode.appendChild(h);const v=h.animate([{transform:"scale(.6)",opacity:.9},{transform:"scale(4.2)",opacity:0}],{duration:1100,easing:"cubic-bezier(.2,.7,.3,1)"});v.onfinish=()=>h.remove()},w=s=>{let p=0;try{p=s.getTotalLength()}catch{}if(!p||p<80)return;const d=s.cloneNode(!1);d.removeAttribute("class"),d.setAttribute("fill","none"),d.setAttribute("stroke","#FFFFFF"),d.setAttribute("stroke-width","2.5"),d.setAttribute("stroke-linecap","round"),d.style.pointerEvents="none",d.style.filter="drop-shadow(0 0 4px rgba(127,216,224,.9))",d.setAttribute("stroke-dasharray",`70 ${p+80}`),s.parentNode.appendChild(d);const h=d.animate([{strokeDashoffset:70},{strokeDashoffset:-p}],{duration:1600,easing:"cubic-bezier(.45,0,.25,1)"});h.onfinish=()=>d.remove()};setInterval(()=>{document.hidden||x().forEach(s=>{t.has(s)||F(s)&&(t.add(s),setTimeout(()=>S(s),1300))})},1200),setInterval(()=>{if(document.hidden)return;const s=[...x()].filter(p=>!p.getAttribute("stroke-dasharray")&&F(p));s[0]&&w(s[0])},14e3)}export{_t as default};
