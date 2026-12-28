import{c as dt,f as rt}from"./kit2-CGa-B6_l.js";import{a as ct,b as ht,e as ut,l as K,G as X}from"./living-rDmKhUQK.js";const W=16,it=12,mt=Array.from({length:W},(g,t)=>`uniform vec4 u_t${t};`).join(""),gt=Array.from({length:W},(g,t)=>`wake(p, u_t${t}, w, we);`).join(""),ft=Array.from({length:it},(g,t)=>`uniform vec4 u_c${t};`).join(""),bt=Array.from({length:it},(g,t)=>`card(p, u_c${t}, sh, pg, inC, w);`).join(""),J=`
uniform vec2 u_off; uniform vec2 u_vp;
uniform vec2 u_d1; uniform vec2 u_d2; uniform vec2 u_ph1; uniform vec2 u_ph2; uniform vec2 u_phr; uniform vec2 u_phs;
uniform float u_sharp; uniform float u_sun; uniform float u_appr;
uniform vec4 u_ring; uniform vec4 u_drop; uniform float u_shear; uniform vec4 u_lz; uniform vec2 u_lw;
${mt}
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
`,vt=X+J+`
uniform vec4 u_side; uniform vec4 u_nav; uniform vec4 u_acct; uniform vec4 u_brand;
uniform float u_lift; uniform vec4 u_lp; uniform float u_lpA; uniform float u_quiet;
${ft}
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
  if (!inSide) { ${bt} }
  if (inC > .5) { gl_FragColor = vec4(.965, .985, .99, 1.); return; }
  #ifndef PHONE
  ${gt}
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
}`,xt=X+J+`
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
}`,wt=X+J+`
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
}`;let H=null;function kt(){if(H)return H;const g="meridian",t=`html[data-theme="${g}"]`,w="#F4FAFB",F="#F0F8F9",y="#0C2230",v="#263F4E",n="#3E5664",l="#475F6B",d="#0A5E9E",h="#1960BE",b="#EDB23C",_="#0E8597",a="#08303E",s=c=>`rgba(14,133,151,${c})`,D=c=>`rgba(10,94,158,${c})`,k=c=>`rgba(255,255,255,${c})`,q="rgba(232,246,248,0.70)",B="rgba(236,248,250,0.40)",$="0 1px 2px rgba(12,34,48,.06), 0 14px 34px -14px rgba(10,94,158,.22)",A="cubic-bezier(.34,1.56,.64,1)",C="linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",I=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div`,U=`${t} [data-tour="kpi-strip"] > div > div[data-spot], ${t} [data-tour="health-cards"] > div > div[data-spot]`,M=c=>`${t} [data-tour="kpi-strip"] > div > div${c}, ${t} [data-tour="health-cards"] > div > div${c}`,T=`${t} div:has(> [data-tour="detail-hero"])`,N=[["37, 211, 102","#0B7A3B"],["237, 178, 60","#8F5A06"],["232, 166, 60","#8A5405"],["216, 176, 74","#765605"],["34, 196, 168","#08705F"],["74, 155, 224","#1F5FA0"],["229, 72, 77","#B42328"],["14, 143, 110","#0A7459"],["185, 116, 10","#8A5405"],["217, 118, 26","#7E4E05"],["217, 138, 31","#7E4E05"]],f=`${t} :is(${["[data-pa=hero]","[data-pt=hero]","[data-br=hero]","[data-team-strip]"].join(",")})`,L=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;return H={key:g,name:"Aqua",mode:"light",group:"2.0",blurb:"Midday sun through clear water. The budget stands in five glass tanks.",swatch:{side:a,page:w,hero:"#E8F6F8",accent:d,line:_},fonts:[rt("Schibsted Grotesk","v2/meridian-schibsted.woff2","400 900"),rt("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:"'Noon Punct', 'Schibsted Grotesk', 'Inter', sans-serif",mono:"'JetBrains Mono', ui-monospace, monospace"},type:{display:{fontWeight:700,letterSpacing:"-0.02em"},h1:{fontWeight:650,letterSpacing:"-0.02em"},h2:{fontWeight:650,letterSpacing:"-0.02em"},metricXL:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:650,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metric:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:650,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metricSm:{fontFamily:"'Noon Punct', 'Schibsted Grotesk', sans-serif",fontWeight:600,letterSpacing:"-0.01em",fontVariantNumeric:"tabular-nums lining-nums"},label:{fontFamily:"'Schibsted Grotesk', sans-serif",fontSize:10.5,fontWeight:650,letterSpacing:"0.07em"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:8,md:10,lg:14,xl:18},brand:{navy:"#0C4A57",navyDeep:"#062F3A",blue:d,blueBright:h,gold:b,goldDeep:"#D98A1F",goldText:"#8F5A06",blueText:d},data:{positive:"#1C8551",info:"#2266D4",warning:"#D9761A",danger:"#C42F2F",neutral:"#5E7380",violet:"#7450DC",cyan:"#0C9ABB"},dataText:{positive:"#0B6239",warning:"#7E4E05",danger:"#A82A2A",cyan:"#086882",info:"#1B57B8",violet:"#6E4BD8",neutral:"#4E6370"},tokens:{page:w,pageAlt:w,surface:"#FFFFFF",surfaceRaised:"#FFFFFF",surfaceHi:F,surfaceFloat:"#FFFFFF",surfaceOver:"#FFFFFF",glass:"#FFFFFF",sidebar:"linear-gradient(180deg, #0A3640, #06222C)",sidebarFg:"#E2F3F5",sidebarFgSoft:"#A9CDD4",sidebarFgOn:"#FFFFFF",sidebarName:"#FFFFFF",sidebarBorder:"rgba(169,205,212,.16)",sidebarHover:"rgba(127,216,224,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(244,250,251,0.82)",border:"rgba(12,34,48,.08)",borderStrong:"rgba(12,34,48,.14)",borderAccent:D(.35),text:y,textSoft:v,muted:n,dim:l,onAccent:"#FFFFFF",inputBg:"#FFFFFF",inputBorder:"rgba(12,34,48,.16)",inputFocus:d,rowAlt:"transparent",rowHover:s(.06),rowActive:s(.1),shadowSm:"0 1px 2px rgba(12,34,48,.06)",shadow:$,shadowLg:"0 2px 4px rgba(12,34,48,.06), 0 22px 44px -16px rgba(10,94,158,.30)",glowSoft:c=>`0 0 0 1px ${c}55, ${$}`,glowRingHover:c=>`0 0 0 1.5px ${c}, 0 16px 34px -14px ${c}66`,wash:"16",washStrong:"26",badge:"1F",ring:"55",glow:"30",goldText:"#8F5A06",cursorLight:s(.05),cursorLightHero:"transparent",ambient:"none",hero:q,heroBorder:k(.75),heroFg:y,heroFgSoft:v,heroFgMuted:n,heroFgDim:l,heroDivider:"rgba(12,34,48,.10)",heroAccent:d,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:d,blueBright:h,gold:b},css:dt(g,{tip:"#FFFFFF",navActive:"rgba(127,216,224,.13)",navShadow:"inset 0 0 0 1px rgba(127,216,224,.22), inset 0 1px 0 rgba(255,255,255,.08)",navOn:"#FFFFFF",rail:"#7FD8E0",railGlow:"0 0 10px rgba(127,216,224,.55)",tile:"rgba(127,216,224,.12)",icon:"#BFF0F4",hoverIcon:"#FFFFFF",hoverTile:"rgba(127,216,224,.10)",tabOn:"#BFF0F4",tabArt:"background: radial-gradient(40% 120% at 30% 0%, rgba(127,216,224,.22), transparent 70%), radial-gradient(30% 90% at 80% 100%, rgba(127,216,224,.14), transparent 70%); inset: 0 -40% 0 -40%; animation: noonTabA 16s ease-in-out infinite alternate;"})+`
@font-face { font-family: 'Noon Punct'; src: url(/riphah-pmo-portal/preview/themes/fonts/v2/inter-tight.woff2) format('woff2'); font-weight: 100 900; font-display: swap; unicode-range: U+0025, U+002C, U+002E, U+003A-003B; }
${t} body { background: ${w} !important; }
${t} .pmo-grid { display: none !important; }
${t} body, ${t} table { font-variant-numeric: tabular-nums; }
${t} h1, ${t} h2, ${t} h3 { font-variant-numeric: proportional-nums lining-nums; }
/* the bell stays whole: its count sits on the corner, not on the bell */
${t} [data-topbar] button > span[style*="min-width: 15px"] { top: -3px !important; right: -4px !important; }
${t} ::selection { background: ${s(.22)}; color: ${y}; }
${ht(g,{see:{shell:"transparent",page:"rgba(244,250,251,0.32)"},tilt:!1})}
${ut(g,{rise:10,ms:480,step:40,ease:A})}
${[1,2,3,4,5,6,7,8].map(c=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${c}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-child(${c}) { animation-delay: ${Math.abs(c-4)*40}ms; }`).join(`
`)}

/* ── the sidebar is the deep end: transparent while the pool is drawn behind it (desktop), deep water otherwise ── */
${t} [data-sidebar] { box-shadow: none !important; border-right: 0 !important; }
${t} [data-sidebar]::before { background: linear-gradient(180deg, rgba(127,216,224,.0), rgba(127,216,224,.0)); }
@media (min-width: 720px) { ${L} [data-sidebar] { background: transparent !important; box-shadow: inset -1px 0 0 rgba(127,216,224,.30), inset -2px 0 10px -6px rgba(127,216,224,.35) !important; } }
${t} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .2s ease, color .2s ease !important; }
${t} [data-sidebar] [data-nav] > div { transition: box-shadow .46s ${A}, background .2s ease !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: 0 0 0 1.5px rgba(127,216,224,.65), 0 0 12px -2px rgba(127,216,224,.5) !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: #0D3D49 !important; border-color: rgba(127,216,224,.35) !important; color: #E2F3F5 !important; box-shadow: 0 0 0 3px rgba(6,34,44,.6) !important; }
${t} [data-tour="account-tools"] [data-acct-avatar] { background: linear-gradient(135deg, #7FD8E0, ${h}) !important; color: #04202A !important; box-shadow: 0 0 0 2px rgba(6,34,44,.8), 0 0 0 3px rgba(127,216,224,.35) !important; }
${t} [data-role-label] { color: #BFF0F4 !important; background: rgba(127,216,224,.12) !important; box-shadow: inset 0 0 0 1px rgba(127,216,224,.28); }
${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${b} !important; color: #2A1A02 !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${b} !important; color: #2A1A02 !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"] { background: #7FD8E0 !important; opacity: 1 !important; }
${t} [data-topbar] span[style*="width: 11px"] { background: ${_} !important; opacity: 1 !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(127,216,224,.07) !important; color: #CDE6EA !important; }

/* section names in the deep end: pale aqua, at full strength (they were gold ink on dark water) */
${t} [data-sidebar] [role="presentation"] > span { color: #9ADCE4 !important; opacity: 1 !important; }
${t} [data-sidebar] [role="presentation"] > div { background: linear-gradient(90deg, rgba(127,216,224,.30), rgba(127,216,224,.04)) !important; }

/* ── the banners the app paints for a dark page (achievements, goals, benefits, team): here they are the same sunlit
   shallows as every other page's header, with white cards standing in them ── */
${f} { position: relative; isolation: isolate; color: ${y} !important; background: linear-gradient(180deg, #F3FBFC, #DDF1F4) !important; border: 1px solid ${k(.75)} !important;
  box-shadow: inset 0 1px 0 ${k(.9)}, inset 0 -1px 0 ${s(.18)}, ${$} !important; }
${f} > svg[aria-hidden="true"], ${t} [data-page-hero] > svg[width="360"], ${t} [data-team-strip] > div[aria-hidden="true"]:first-child { display: none !important; }
${f} [style*="color: rgb(255, 255, 255)"] { color: ${y} !important; text-shadow: none !important; } :where(${f} text[style*="fill: rgb(255, 255, 255)"]) { fill: ${y} !important; }
${f} [style*="color: rgba(255, 255, 255"] { color: ${v} !important; } :where(${f} text[style*="fill: rgba(255, 255, 255"]) { fill: ${v} !important; }
${f} [style*="color: rgb(127, 232, 212)"] { color: #0B6239 !important; }
${f} [style*="color: rgb(255, 154, 174)"] { color: #A82A2A !important; }
${f} [style*="filter: brightness"] { filter: none !important; color: ${v} !important; }
${f} [style*="1px solid rgba(255, 255, 255"] { background: rgba(255,255,255,.94) !important; border-color: ${s(.18)} !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${f} [style*="background: rgba(255, 255, 255, 0.12)"]:not([style*="1px solid"]) { background: rgba(12,34,48,.10) !important; }
${f} [role="tab"][aria-selected="true"], ${f} button[aria-pressed="true"] { background: #D6EDF1 !important; box-shadow: inset 0 0 0 1px ${s(.45)} !important; color: ${y} !important; }
${t} [data-sidebar] .pmo-foot-ico > span { color: #FFFFFF; background: #06222C; }
${f} [style*="background: rgba(0, 0, 0"] { background: rgba(12,34,48,.05) !important; }
${f} circle[stroke^="rgba(255"] { stroke: rgba(12,34,48,.12); }
${f} [data-pa-value] { background: linear-gradient(120deg, rgba(255,247,228,.96), rgba(255,255,255,.95) 62%) !important; border-color: rgba(200,140,30,.32) !important; }

/* ── the living budget: a courtyard at noon, set in the same pool ── */
${t} [data-living] { border-color: #FFFFFF !important; border-radius: 18px !important; box-shadow: 0 1px 2px rgba(12,34,48,.08), 0 26px 50px -26px rgba(8,70,92,.50) !important; background: #F5FAFA !important; }

/* panels inside a page header: clear glass, not grey */
${t} [data-page-hero] div[style*="background: rgba(12, 34, 48, 0.05)"] { background: rgba(255,255,255,.62) !important; border-color: ${s(.18)} !important; }
${t} [data-page-hero] b[style*="color: rgb(255, 255, 255)"], ${t} [data-page-hero] strong[style*="color: rgb(255, 255, 255)"], ${t} [data-page-hero] span[style="color: rgb(255, 255, 255);"] { color: ${y} !important; }
${t} div[style*="rgb(6, 47, 58) 0%"][style*="125deg"] > div:first-child { color: #FFD58E !important; }

/* the gold button in a project's header: sunlight, not brown */
${t} [data-tour="detail-hero"] button[style*="background: rgb(126, 78, 5)"] { background: linear-gradient(180deg, #F8BD5C, ${b}) !important; color: #2A1A02 !important; border-color: #E09A2B !important; box-shadow: 0 8px 18px -10px rgba(190,120,20,.75), inset 0 1px 0 rgba(255,255,255,.5) !important; }

/* ── today's briefing: a pane of clear glass with the sun in it ── */
${t} [data-ai-briefing] { background: linear-gradient(90deg, rgba(255,250,238,.98), rgba(255,255,255,.98) 26%, rgba(246,252,252,.98)) !important; border: 1px solid #FFFFFF !important; box-shadow: inset 0 -1px 0 ${s(.16)}, ${$} !important; }
${t} [data-ai-briefing] .aib-aurora { opacity: .35; }
${t} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 36% 30%, #FFE7B0, #F6B54C 58%, #E3942A) !important; box-shadow: 0 0 0 4px rgba(246,181,76,.16), 0 6px 14px -6px rgba(190,120,20,.6) !important; }

/* ── top bar: water-glass, no blur over the living layer ── */
${t} [data-topbar] { border-bottom: 1px solid rgba(12,34,48,.07) !important; box-shadow: 0 1px 0 rgba(255,255,255,.7) inset !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-tour="page-title"] { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }

/* ── the dashboard header: aqua glass over the pool; the glints are drawn inside it, never under a figure ── */
${t} [data-tour="hero"] { box-shadow: inset 0 1px 0 ${k(.9)}, inset 0 -1px 0 ${s(.18)}, ${$} !important; }
@media (min-width: 720px) { ${t} [data-tour="hero"] { padding: 34px 46px 58px 46px !important; align-items: flex-start !important; border-color: transparent !important; } ${t} [data-tour="hero"] > div[style*="align-self: stretch"][style*="width: 1px"] { display: none; } }
@media (min-width: 1240px) { ${t} [data-tour="hero"] { flex-wrap: nowrap !important; gap: clamp(18px, 2.6vw, 44px) !important; } ${t} [data-tour="hero"] > div:has(.pmo-verdict) { min-width: 0 !important; } }
@media (min-width: 720px) and (max-width: 1599px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: clamp(22px, 8.2vw - 88px, 32px) !important; white-space: nowrap; }
  ${t} [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]), ${t} [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) { max-width: none; flex: 0 0 178px; } }
@media (min-width: 1340px) and (max-width: 1399px) { ${t} [data-tour="hero"] { padding-left: 32px !important; padding-right: 32px !important; } ${t} [data-hero-money] { width: 214px !important; } }
@media (min-width: 1340px) and (max-width: 1599px) { ${t} [data-tour="hero"] { gap: clamp(20px, 13.5vw - 164px, 30px) !important; } ${t} [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) { flex: 0 0 208px !important; } ${t} [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) { flex: 0 0 232px !important; } ${t} [data-tour="hero-cpi-hint"], ${t} [data-tour="hero-spi-hint"] { white-space: nowrap; letter-spacing: -.012em; } }
@media (min-width: 1340px) and (max-width: 1399px) { ${t} [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) { flex-basis: 199px !important; } ${t} [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) { flex-basis: 223px !important; } }
@media (min-width: 720px) and (max-width: 1339px) { ${t} [data-tour="hero"] { padding-left: 40px !important; padding-right: 40px !important; gap: 30px !important; } ${t} [data-tour="hero"] .pmo-verdict { font-size: 20px !important; } }
@media (min-width: 720px) { ${t} [data-tour="hero-cpi-hint"], ${t} [data-tour="hero-spi-hint"] { font-size: 12px !important; } }
${t} [data-hero-money] > div:first-child { background: rgba(12,34,48,.13) !important; height: 6px !important; }
${t} [data-hero-money] > div:last-child { font-size: 12px !important; color: ${v} !important; gap: 8px !important; }
@media (min-width: 720px) { ${t} [data-hero-money] { width: 226px !important; padding-right: 0 !important; } ${t} [data-tour="hero-total"] { padding-right: 0 !important; } }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] .pmo-verdict { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
@media (min-width: 1600px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 32px !important; } }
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
${t} [data-tour="projects-hero"], ${T} { position: relative; isolation: isolate; }
${t} [data-tour="projects-hero"] { background: ${B} !important; box-shadow: inset 0 1px 0 ${k(.9)}, inset 0 -1px 0 ${s(.18)}, ${$} !important; border-color: ${k(.75)} !important; }
${t} [data-tour="projects-hero"]::before { background: none; }
${t} [data-page-hero] { background: ${B} !important; box-shadow: inset 0 1px 0 ${k(.9)}, inset 0 -1px 0 ${s(.18)}, ${$} !important; }
${T} { background: ${B} !important; box-shadow: inset 0 1px 0 ${k(.9)}, inset 0 -1px 0 ${s(.18)}, ${$} !important; }
${t} [data-tour="detail-hero"] h2 { font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
${t} [data-tour="detail-hero"] > div:first-child > div:first-child { width: fit-content; max-width: 100%; padding: 2px 8px; background: ${s(.12)}; color: ${v} !important; border-radius: 6px; box-shadow: inset 0 0 0 1px ${s(.18)}; }

/* ── KPI cards: glass blocks standing in the pool (the card and its figures never move; only the backplate tilts) ── */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 13px !important; }
@media (min-width: 1760px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${I} { background: #FFFFFF !important; transform: none !important; isolation: isolate;
  border-color: var(--edge, ${s(.16)}) !important;
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${s(.18)}, ${$} !important;
  transition: border-color .4s ease !important; }
${U} {
  background-image: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${s(.13)}, transparent 70%), radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(127,216,224,.12), transparent 70%) !important; }
${M("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1;
  background: linear-gradient(180deg, rgba(232,246,248,.85), rgba(255,255,255,0) 34%), linear-gradient(0deg, ${s(.07)}, transparent 42%), radial-gradient(120% 60% at 100% 100%, ${s(.06)}, transparent 60%);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) scale(1.002); transform-origin: 50% 50%; transition: none; }
${M("::after")} { content: ""; position: absolute; inset: -1px; border-radius: inherit; padding: 1.5px; pointer-events: none; z-index: 3;
  background: linear-gradient(135deg, #FFFFFF, #6FD6E4 38%, ${h} 75%, #6FD6E4); opacity: 0;
  -webkit-mask: ${C}; -webkit-mask-composite: xor; mask: ${C}; mask-composite: exclude; }
${t}[data-noon-rim] [data-tour="kpi-strip"] > div > div::after, ${t}[data-noon-rim] [data-tour="health-cards"] > div > div::after { animation: noonRim .62s ${A} var(--rim-delay, 0ms) both; }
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
  background: linear-gradient(90deg, ${d}, ${h} 70%, #3FA9D6) !important; box-shadow: 0 2px 10px -1px ${D(.45)} !important;
  transition: left .46s ${A}, width .46s ${A} !important; }
/* loose dim text right under the tabs (the Project Health hint) sits on a plate */
${t} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(244,250,251,.86); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }
${t} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; right: 7px; top: .5px; width: 9px; height: 1.5px; border-radius: 2px; background: #FFFFFF; opacity: .95; }
${t} [data-tour="tab-strip"] { border-bottom-color: rgba(12,34,48,.10) !important; background: rgba(244,250,251,.84); border-radius: 12px 12px 0 0;
  box-shadow: 0 -2px 16px 6px rgba(244,250,251,.42); }

/* ── tables ── */
${t} table thead th { background: ${F} !important; color: ${n} !important; font-family: 'Schibsted Grotesk', sans-serif !important; font-weight: 650 !important;
  font-size: 10.5px !important; letter-spacing: .07em !important; text-transform: uppercase; box-shadow: inset 0 -1px 0 ${s(.22)} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: rgba(12,34,48,.06) !important; }
/* tables and lists are solid: text never sits on the water */
${t} table, ${t} [data-tour="projects-table"], ${t} [data-tour="projects-filters"] { background-color: #FFFFFF !important; }
${t} table tbody tr > td { background-color: #FFFFFF; }
${t} table tbody td:first-child { transition: box-shadow .46s ${A}; }
${t} table tbody tr:hover > td { background: ${s(.06)} !important; }
${t} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${d} !important; }
${t} table [style*="monospace"], ${t} [data-tour="projects-table"] code { font-family: 'JetBrains Mono', monospace !important; color: ${v}; }

/* ── charts: aqua areas, glowing strokes, bars that rise with a springy overshoot ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: rgba(12,34,48,.07) !important; stroke-dasharray: 2 5; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${n} !important; font-variant-numeric: tabular-nums; }
${t} #pmoActualFill stop:first-child { stop-color: ${_}; stop-opacity: .30; }
${t} #pmoActualFill stop:last-child { stop-color: ${_}; stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${t} #pmoGapFill stop { stop-color: #F2A074; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { filter: drop-shadow(0 0 4px rgba(14,133,151,.35)); }
${t} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: noonBar .52s ${A} backwards; }
${[2,3,4,5,6,7,8,9,10,11,12].map(c=>`${t} .recharts-bar-rectangle:nth-child(${c}) { animation-delay: ${Math.min(360,(c-1)*30)}ms; }`).join(`
`)}
@keyframes noonBar { from { transform: scaleY(.55); opacity: .3; } }
${t} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${s(.06)} !important; }
${t} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${s(.3)} !important; box-shadow: 0 12px 28px -12px rgba(10,94,158,.30) !important; }
${t} [role="tooltip"] { border-color: ${s(.28)} !important; }
${t} .raci-card { background: #FFFFFF !important; }

/* the approved column of a project's budget, in the colour approved has everywhere */
${t} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(16, 42, 71, 0.2)"] { background: ${b} !important; } ${t} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(16, 42, 71, 0.38)"] { background: ${h} !important; }
${t} .evm-wf .evm-growy[style*="linear-gradient"] { background: #1C8551 !important; box-shadow: none !important; }
${t} [data-tour="hero-total"] > div:nth-child(2) { color: ${h} !important; }
${t} [data-tour="detail-approved"] > div:nth-child(2) { color: #0B6239 !important; }

/* primary buttons: cerulean, they press */
${t} button[style*="background: rgb(10, 94, 158)"], ${t} button[style*="background: rgb(25, 96, 190)"] { color: #FFFFFF !important; }
${t} button:active { scale: .975; }

/* ── phone tab bar: a deep-pool band, two caustic bands drifting, and a sunlit band as wide as the approved share ── */
${t} #pmo-bottom-tabs { background: linear-gradient(180deg, #0B3A45, #062029) !important; border-top: 0 !important; box-shadow: 0 -10px 24px -14px rgba(6,34,44,.55) !important; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 2px; width: calc(var(--noon-appr, .4) * 100%); pointer-events: none; z-index: 0;
  background: linear-gradient(90deg, rgba(237,178,60,.0), ${b} 30%, #FFE3A8 92%, #FFFFFF); box-shadow: 0 0 12px 1px rgba(237,178,60,.55); transition: width 4s ease; }
@keyframes noonTabA { from { transform: translate3d(-12%, 0, 0); } to { transform: translate3d(12%, 0, 0); } }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 24px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; top: 0 !important; background: #BFF0F4 !important; box-shadow: 0 0 10px rgba(127,216,224,.7) !important; }

/* ── reduced motion: crisp noon, frozen ── */
${t}[data-calm] #pmo-bottom-tabs::before { animation: none; transform: none; }

/* ── legibility: every word readable against what is really behind it ── */
/* fixed data colours written inline by the app (risk levels, RACI letters, WhatsApp, the gold accent) are tuned for a
   dark page; on this light pool they take the deep version of the same hue (text only; the sidebar and tab bar keep theirs) */
${N.map(([c,O])=>`${t} :where([style^="color: rgb(${c})"], [style*="; color: rgb(${c})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *, [data-br-cover], [data-br-cover] *)) { color: ${O} !important; }`).join(`
`)}
/* the "View projects" hint sits at full strength in a quiet slate-teal (it was a 55 % ghost) */
${t} [data-kpi] > .pmo-near > div[style*="opacity: 0.55"] { opacity: 1 !important; color: #2F6276 !important; }
/* row actions read at rest; Delete turns red only under the pointer */
${t} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${t} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${n} !important; }
/* counts in filters and tabs, and late days in the bell, at full strength */
${t} [data-tour="updates-list"] [role="group"] button > span, ${t} aside[aria-label="Notifications"] [role="tab"] > span { opacity: 1 !important; }
${t} [data-tour="perf-filters"] button > span, ${t} .ds-tr > div[role="button"] span[style*="opacity: 0.8"] { opacity: 1 !important; }
${t} .pt-chip[aria-pressed="true"] > span { background: rgba(255,255,255,.96) !important; color: ${d} !important; }
${t} aside[aria-label="Notifications"] span.ds-breathe { animation: none !important; opacity: 1 !important; }
/* the unread dot keeps its pulse as a ring of light, never by fading its figure */
@keyframes noonDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(237,178,60,.55); } 60% { box-shadow: 0 0 0 5px rgba(237,178,60,0); } }
${t} .past-dot { animation: noonDot 2.6s ease-out infinite !important; opacity: 1 !important; }
${t}[data-calm] .past-dot { animation: none !important; }
/* PM avatar: the gold disc deepens so its white initial reads */
${t} div[style*="rgb(138, 88, 16)"] { background: linear-gradient(135deg, #B0701A, #6B4108) !important; }
/* badges and buttons in the project header sit on frosted glass, not on the water */
${t} [data-tour="detail-badges"] > span[style*="border"]:not([data-pending-pr]), ${t} [data-pcr-badge] > span, ${t} [data-tour="detail-hero"] button:not([style*="color: rgb(255, 255, 255)"]):not([data-pcr-badge]) { box-shadow: inset 0 0 0 100px rgba(255,255,255,.62) !important; }
/* Updates: the list and the thread are frosted panes standing in the pool */
${t} [data-tour="updates-list"] { background: linear-gradient(180deg, rgba(250,253,253,.94), rgba(244,250,251,.90)) !important; box-shadow: inset -1px 0 0 rgba(14,133,151,.16), 6px 0 24px -18px rgba(10,94,158,.35); }
${t} [data-tour="updates-thread"] { background: rgba(247,252,252,.80) !important; }
${t} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid rgb(237, 178, 60)"] { border-bottom-color: ${d} !important; color: ${d} !important; }

/* small print at full strength: counts on the chosen tab, the investment note, View payments, New on a PDD, initials */
${t} [data-tour="tab-strip"] button > span[style*="color: rgb(25, 96, 190)"] { color: #074A80 !important; }
${t} [data-tour="inv-banner"] { background: linear-gradient(90deg, rgba(247,246,254,.94), rgba(248,252,253,.90)) !important; box-shadow: 0 8px 22px -16px rgba(10,60,90,.45); }
${t} button[data-opens] { opacity: 1 !important; color: ${d} !important; }
${t} .rev-dot { animation: none !important; opacity: 1 !important; }
${t} div[style*="border-radius: 50%"][style*="color: rgb(8, 19, 31)"] { color: #000A12 !important; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="hero"] { padding-top: 146px !important; }
  ${t} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(244,250,251,.82); border-radius: 12px; padding: 10px 12px; margin: -6px -6px 0; }
  ${t}[data-living-hero="gl"] [data-tour="hero"] > div:has(.pmo-verdict), ${t}[data-living-hero="still"] [data-tour="hero"] > div:has(.pmo-verdict) { background: transparent; }
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  /* Top 10: the stage is told by its word; the row of dots gives its room to the amount */
  ${t} .ds-top-list .ds-top-row { grid-template-columns: 24px minmax(0, 1fr) auto !important; gap: 10px !important; padding-left: 0 !important; padding-right: 2px !important; }
  ${t} .ds-top-list .ds-top-row span[role="img"] > span[aria-hidden="true"] { display: none !important; }
  ${t} [data-sidebar] { background: linear-gradient(180deg, #0A3640, #06222C) !important; }
  ${t} [data-sidebar] [data-tour="account-tools"] button { color: #CDE6EA !important; }
  ${t} .pmo-more-tile:not([aria-current]) svg, ${t} .pmo-more-sheet button svg { color: #9FE3EA !important; stroke: #9FE3EA !important; }
}
`,live(c){const O=!!c.calm;ct(c,{see:w,tiltMax:3}),yt(O)}},H}function yt(g){const t=document.documentElement,w=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,F=w||innerWidth<720,y=!!window.__PMO_SIM__,v=14,n=F?.5:.32,l=()=>performance.now(),d=l(),h=(e,o)=>{const r=e%(2*o);return o-Math.abs(o-r)},b=e=>e-Math.floor(e),_=e=>4*Math.abs(b(e)-.5)-1,a={stamp:-1,t:v,trail:[],tr:[],ring:null,drop:null,lift:{v:0,w:0,t:0},lp:{v:0,w:0,t:0,rect:null},shear:{v:0,w:0,t:0},appr:{v:.4,t:.4},sharp:1,sun:1,mo:{state:"done",t0:0,k:1,base:0,at:0,rimDone:!1,sweepDone:!1},lastScroll:null,lastScrollT:0,quiet:-1,quietT:-1};let s=null,D=null,k=null;const q=()=>{const e=s&&s.canvas;return e&&e._hr&&e._hr.height||innerHeight},B=(e,o)=>[e,q()-o],$="pmo-v2-moment-meridian";let A=!1;try{A=!!sessionStorage.getItem($)}catch{}!A&&!g&&!y&&(a.mo.state="wait"),a.mo.state==="wait"&&(a.sharp=0,a.sun=0);const C=(e,o,r,i=170,p=14)=>{const m=i*(o-e.v)-p*e.w;e.w+=m*r,e.v+=e.w*r};function I(){const e=l();if(e-a.stamp<4)return;const o=a.stamp<0?0:Math.min(.05,(e-a.stamp)/1e3);a.stamp=e;const r=g?v:(e-d)/1e3;a.t=r,C(a.lift,a.lift.t,o),C(a.lp,a.lp.t,o),C(a.shear,a.shear.t,o,120,11),a.shear.t*=Math.exp(-o*6),a.quiet+=(Math.max(0,a.quietT)-a.quiet)*(1-Math.exp(-o/.35)),a.appr.v+=(a.appr.t-a.appr.v)*(g?1:1-Math.exp(-o/1.4));const i=[],p=a.trail.length;for(let m=0;m<p;m++){const u=a.trail[m],x=(e-u.t)/1e3,S=p-1-m,R=Math.min(1,(16-S)/4)*(x<2.6?1:0);i.push([u.x,q()-u.y,x,Math.max(0,R)])}a.tr=i,U(e)}function U(e){const o=a.mo;if(o.state==="done"){a.sharp=1,a.sun=1;return}if(o.state==="wait"){if(e-(o.at||0)<250||(o.at=e,t.getAttribute("data-living-app")!=="gl"))return;const m=document.querySelector('[data-tour="hero"]');if(!m)return;const u=m.getBoundingClientRect();if(u.bottom<0||u.top>innerHeight||!u.width)return;const x=m.querySelector('div:has(> [data-tour="hero-spi-hint"])'),S=m.querySelector('[data-tour="hero-total"]');let R=u.left+u.width*.78,j=u.top+u.height*.5;if(x&&S){const E=x.getBoundingClientRect(),Y=S.getBoundingClientRect();R=Y.left>E.right+10?(E.right+Y.left)/2:(E.left+E.right)/2,j=Math.max(u.top+16,Math.min(E.top,Y.top)-22)}o.drop={x:R,y:j},o.state="run",o.t0=e,o.k=1,o.base=0;const lt=()=>{if(o.state!=="run")return;const E=M(l());o.base=E,o.t0=l(),o.k=Math.max(1,(3-E)/.3)};["pointerdown","keydown","wheel","touchstart"].forEach(E=>addEventListener(E,lt,{passive:!0,once:!0}));return}const r=M(e),i=Math.min(1,r/1.6),p=i*i*(3-2*i);if(a.sharp=p,a.sun=p,r>=1.6){const m=r-1.6,[u,x]=B(o.drop.x,o.drop.y);a.drop=[u,x,m,520],o.rimDone||(o.rimDone=!0,N(o.drop.x,o.drop.y,520,0,1/o.k))}if(r>=2.3&&!o.sweepDone&&(o.sweepDone=!0,t.setAttribute("data-noon-sweep",""),setTimeout(()=>t.removeAttribute("data-noon-sweep"),900)),r>=3){o.state="done",a.drop=null,a.sharp=1,a.sun=1;try{sessionStorage.setItem($,"1")}catch{}}}const M=e=>a.mo.base+(e-a.mo.t0)/1e3*a.mo.k;let T=0;function N(e,o,r,i,p=1){const m=document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');if(!m.length)return;let u=0;m.forEach(x=>{const S=x.getBoundingClientRect(),R=Math.hypot(S.left+S.width/2-e,S.top+S.height/2-o),j=Math.max(0,(R/r-i)*1e3*p);u=Math.max(u,j),x.style.setProperty("--rim-delay",Math.round(j)+"ms")}),t.removeAttribute("data-noon-rim"),requestAnimationFrame(()=>t.setAttribute("data-noon-rim","")),clearTimeout(T),T=setTimeout(()=>t.removeAttribute("data-noon-rim"),u+900)}const Q=(e,o)=>()=>(I(),a.tr[o]||[0,0,9,0]),f=e=>{const o={u_off:()=>{const r=e(),i=r&&r.canvas,p=i&&i._hr;return!p||r===s?[0,0]:[p.left,q()-p.top-p.height]},u_vp:()=>[innerWidth,q()],u_d1:()=>(I(),[h(a.t*n*.0062,40),h(a.t*n*.0024,40)]),u_d2:()=>[-h(a.t*n*.0052,40)+7.3,h(a.t*n*.0018,40)+3.1],u_ph1:()=>[b(a.t*n/132.4),b(a.t*n/167.2)],u_ph2:()=>[b(a.t*n/151.5+.37),b(a.t*n/192.9+.11)],u_phr:()=>[b(a.t/21),b(a.t/29)],u_phs:()=>[b(a.t*n/71),b(a.t*n/97)],u_lz:()=>[_(a.t*n/300+.1),_(a.t*n/410+.6),_(a.t*n/350+.35),_(a.t*n/470+.8)],u_lw:()=>[_(a.t*n/380+.45),_(a.t*n/330+.2)],u_sharp:()=>a.sharp,u_sun:()=>a.sun,u_appr:()=>a.appr.v,u_ring:()=>{if(!a.ring)return[0,0,-1,0];const r=(l()-a.ring.t)/1e3;if(r>2.2)return a.ring=null,[0,0,-1,0];const[i,p]=B(a.ring.x,a.ring.y);return[i,p,r,a.ring.v]},u_drop:()=>a.drop||[0,0,-1,0],u_shear:()=>a.shear.v};for(let r=0;r<W;r++)o["u_t"+r]=Q(a.tr,r);return o},L=e=>{e>=0&&e<=1&&(a.appr.t=e,g&&(a.appr.v=e),t.style.setProperty("--noon-appr",e.toFixed(3)),g&&s&&s.set("u_appr",e))},c=()=>{const e=window.__PMO_PORTFOLIO__;if(e&&e.approvedShare>=0)return L(e.approvedShare);const o=document.querySelector('[data-kpi="approved"]');if(!o)return;const r=(o.textContent||"").match(/(\d+)\s*of\s*(\d+)/);r&&+r[2]>0&&L(+r[1]/+r[2])};addEventListener("pmo:portfolio",e=>{const o=e&&e.detail;o&&o.approvedShare>=0&&L(o.approvedShare)}),t.style.setProperty("--noon-appr",".4"),c(),setInterval(()=>{document.hidden||c()},2e3),setInterval(()=>{const e=document.querySelector('[data-tour="hero"], #pmo-login')?0:1;e!==a.quietT&&(a.quietT=e,(g||a.quiet<0)&&(a.quiet=e),g&&s&&s.set("u_quiet",e))},200);const nt=e=>`${e===1?'[data-tour="kpi-strip"] > [data-living], ':""}[data-tour="kpi-strip"] > div:nth-child(${e}) > div, [data-tour="health-cards"] > div:nth-child(${e}) > div`,z={u_side:"[data-sidebar]",u_nav:"[data-sidebar] > nav",u_acct:'[data-sidebar] [data-tour="account-tools"]',u_brand:'[data-sidebar] > [data-tour="brand"]'},st={u_pv:'[data-tour="hero"] > div:has(.pmo-verdict)',u_pc:'[data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"])',u_ps:'[data-tour="hero"] div:has(> [data-tour="hero-spi-hint"])',u_pt:'[data-tour="hero"] div:has(> [data-tour="hero-total"])'};for(let e=0;e<7;e++)z["u_c"+e]=nt(e+1);z.u_c7='[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',z.u_c8='.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',z.u_c9=".pmo-page .pmo-reveal > div",z.u_c10=".pmo-page .pmo-reveal + .pmo-reveal > div",z.u_c11='.pmo-page .pmo-card-in:not(tr), [data-tour="projects-filters"]';const P=f(()=>s);P.u_lift=()=>a.lift.v,P.u_quiet=()=>Math.max(0,a.quiet),P.u_lp=()=>{const e=a.lp.rect;if(!e||!s||!s.canvas)return[0,0,0,0];const o=s.canvas,r=o.width/(o._hr?o._hr.width:innerWidth);return[e.left*r,(q()-e.bottom)*r,e.width*r,e.height*r]},P.u_lpA=()=>Math.max(0,a.lp.v),s=K({where:"app",name:"app",fragment:(F?`#define PHONE
`:"")+vt,uniforms:P,rects:z,fallback:"#F4FAFB",still:v,scale:F?.4:.5});const Z=f(()=>D);Z.u_stage=F?1:0,D=K({where:"hero",name:"hero",fragment:xt,uniforms:Z,still:v,scale:"device",rects:st});const pt=f(()=>k);k=K({where:'[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"]), [data-page-hero], [data-pa=hero], [data-pt=hero], [data-br=hero]',name:"stage",fragment:wt,uniforms:pt,still:v,scale:"device"});let tt=0;const G=()=>{clearTimeout(tt),tt=setTimeout(()=>{let e=document.querySelector(".pmo-page [data-living], .pmo-page [data-tour], .pmo-page section, .pmo-page .pmo-reveal > div");for(;e&&e!==document.body&&!(e.scrollHeight>e.clientHeight+4&&/auto|scroll/.test(getComputedStyle(e).overflowY));)e=e.parentElement;e&&e!==document.body&&e.dispatchEvent(new Event("scroll"))},120)};document.addEventListener("animationend",e=>{e.target&&e.target.closest&&e.target.closest(".pmo-page")&&!e.target.closest("[data-living]")&&G()},{passive:!0});let V=null,et=null;if(setInterval(()=>{if(document.hidden)return;const e=document.querySelector('[data-living], [data-tour="kpi-strip"] > div > div, .pmo-page .pmo-reveal > div');if(!e){V=null;return}let o=e.parentElement;for(;o&&o!==document.body&&!(o.scrollTop||o.scrollHeight>o.clientHeight+4&&/auto|scroll/.test(getComputedStyle(o).overflowY));)o=o.parentElement;const r=Math.round(e.getBoundingClientRect().top+(o?o.scrollTop:0));(e!==et||Math.abs(r-V)>1)&&G(),et=e,V=r},800),g)return;if($t(),F){let e=!1;setInterval(()=>{const o=document.querySelector("[data-sidebar]");if(innerWidth>=720)return;const r=o&&o.getBoundingClientRect(),i=!!r&&r.right>40&&r.left>-20;i!==e&&(e=i,i?s.pause():s.resume())},400)}const at='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',ot=(e,o)=>{const r=a.trail,i=r[r.length-1],p=l();i&&(Math.hypot(e-i.x,o-i.y)<36||p-i.t<60)&&p-i.t<120||i&&Math.hypot(e-i.x,o-i.y)<8||(r.push({x:e,y:o,t:p}),r.length>W&&r.shift())};if(w){addEventListener("touchmove",r=>{const i=r.touches&&r.touches[0];i&&ot(i.clientX,i.clientY)},{passive:!0});let e=0;addEventListener("touchstart",r=>{const i=r.touches&&r.touches[0];if(!i)return;a.ring={x:i.clientX,y:i.clientY,t:l(),v:260};const p=r.target&&r.target.closest&&r.target.closest(at);clearTimeout(e),p&&(e=setTimeout(()=>{a.lp.rect=p.getBoundingClientRect(),a.lp.t=1},450))},{passive:!0});const o=()=>{clearTimeout(e),a.lp.t=0};addEventListener("touchend",o,{passive:!0}),addEventListener("touchcancel",o,{passive:!0}),addEventListener("touchmove",()=>{clearTimeout(e),a.lp.t&&(a.lp.t=0)},{passive:!0}),document.addEventListener("scroll",r=>{const i=r.target&&r.target.nodeType===1?r.target:document.scrollingElement;if(!i)return;const p=l(),m=i.scrollTop;if(a.lastScroll!=null&&p-a.lastScrollT<200){const u=(m-a.lastScroll)/Math.max(8,p-a.lastScrollT);a.shear.t=Math.max(-1.2,Math.min(1.2,a.shear.t*.6+u*.35))}a.lastScroll=m,a.lastScrollT=p},{passive:!0,capture:!0})}else{addEventListener("pointermove",o=>{o.pointerType!=="touch"&&ot(o.clientX,o.clientY)},{passive:!0});let e=null;addEventListener("pointerover",o=>{const r=o.target&&o.target.closest&&o.target.closest(at);r!==e&&(e=r,a.lift.t=r?1:0)},{passive:!0}),document.addEventListener("pointerleave",()=>{e=null,a.lift.t=0},{passive:!0})}document.addEventListener("click",e=>{const o=e.target&&e.target.closest&&e.target.closest("[data-nav]"),r=!o&&e.target&&e.target.closest&&e.target.closest("[data-tab]"),i=o||r;if(!i)return;const p=i.getBoundingClientRect(),m=o?p.right-12:p.left+p.width/2,u=p.top+p.height/2,x=o?1300:700;a.ring={x:m,y:u,t:l(),v:x},setTimeout(()=>N(m,u,x,.35),350),setTimeout(G,1e3),setTimeout(G,2e3)},{capture:!0,passive:!0}),w||setInterval(()=>{if(document.hidden)return;const e=document.querySelectorAll('[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div');if(!e.length)return;const o=(l()-d)/1e3;e.forEach((r,i)=>{const p=.5+.5*Math.sin(o*.55+i*.9)*Math.cos(o*.23-i*.4),m=(.14+.3*p*a.sun).toFixed(2),u=`rgba(${Math.round(14+80*p)},${Math.round(133+60*p)},${Math.round(151+50*p)},${m})`;r._edge!==u&&(r._edge=u,r.style.setProperty("--edge",u))})},500)}function $t(){const g="http://www.w3.org/2000/svg",t=new WeakSet,w=()=>document.querySelectorAll(".recharts-area-curve, .recharts-line-curve"),F=n=>{const l=n.getBoundingClientRect();return l.width>40&&l.bottom>0&&l.top<innerHeight},y=n=>{let l=0;try{l=n.getTotalLength()}catch{}if(!l)return;const d=n.getPointAtLength(l),h=document.createElementNS(g,"circle");h.setAttribute("cx",d.x),h.setAttribute("cy",d.y),h.setAttribute("r","4"),h.setAttribute("fill","none"),h.setAttribute("stroke","#0E8597"),h.setAttribute("stroke-width","1.5"),h.style.pointerEvents="none",h.style.transformBox="fill-box",h.style.transformOrigin="center",n.parentNode.appendChild(h);const b=h.animate([{transform:"scale(.6)",opacity:.9},{transform:"scale(4.2)",opacity:0}],{duration:1100,easing:"cubic-bezier(.2,.7,.3,1)"});b.onfinish=()=>h.remove()},v=n=>{let l=0;try{l=n.getTotalLength()}catch{}if(!l||l<80)return;const d=n.cloneNode(!1);d.removeAttribute("class"),d.setAttribute("fill","none"),d.setAttribute("stroke","#FFFFFF"),d.setAttribute("stroke-width","2.5"),d.setAttribute("stroke-linecap","round"),d.style.pointerEvents="none",d.style.filter="drop-shadow(0 0 4px rgba(127,216,224,.9))",d.setAttribute("stroke-dasharray",`70 ${l+80}`),n.parentNode.appendChild(d);const h=d.animate([{strokeDashoffset:70},{strokeDashoffset:-l}],{duration:1600,easing:"cubic-bezier(.45,0,.25,1)"});h.onfinish=()=>d.remove()};setInterval(()=>{document.hidden||w().forEach(n=>{t.has(n)||F(n)&&(t.add(n),setTimeout(()=>y(n),1300))})},1200),setInterval(()=>{if(document.hidden)return;const n=[...w()].filter(l=>!l.getAttribute("stroke-dasharray")&&F(l));n[0]&&v(n[0])},14e3)}export{kt as default};
