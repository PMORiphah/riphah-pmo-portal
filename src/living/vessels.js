// The living budget of Noon: five glass tanks standing in a sunlit reflecting pool, a sixth apart on dry stone.
// One linear scale: the height of the liquid is the budget. The tanks are equally wide, so height alone tells the amount.
// Where water moves on to the next step it crosses in a glass rill at exactly the height that moves on: both levels meet
// there. A tank is made to measure, a little taller than what stands in it, so the row steps down like terraces.
// The glass is ray traced (cylinder, water surface, floor, wall), so light bends and colours deepen as they really would.
// The picture is one WebGL layer on the shared living engine (paused off screen, still under reduced motion, simple 2D
// drawing where there is no WebGL); every word and figure is HTML above it. All figures come from D.
import { layer, GLSL } from "../themes/v2/living.js";

const X = "c-vessels";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;

/* ── the liquids: what clear water of each tint lets through at its deepest (0..1 RGB) ── */
const LIQ = {
  gold: [1, .845, .515], pale: [.845, .925, .94], blue: [.30, .575, .875], amber: [1, .70, .455],
  green: [.31, .735, .54], aqua: [.24, .775, .885], violet: [.655, .565, .905], slate: [.575, .67, .745],
};
const css = (c, k = 1) => `rgb(${c.map((v) => Math.round(255 * Math.pow(v, k))).join(",")})`;
const v3 = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(",")})`;

/* ───────────────────────────────────────────── the picture ───────────────────────────────────────────── */
// how far the eye looks down: a circle is an ellipse this flat, so a level reads the same at its front and at its sides
const KV = .112;
const six = (f) => [0, 1, 2, 3, 4, 5].map(f).join("");
const SCENE = GLSL + `
uniform vec4 u_g0; uniform vec4 u_g1; uniform vec4 u_g2; uniform vec4 u_g3; uniform vec4 u_grid;
${six((i) => `uniform vec4 u_v${i}; uniform vec4 u_l${i}; uniform vec4 u_s${i}; uniform vec4 u_d${i};`)}
#define W u_g0.x
#define H u_g0.y
#define BASE u_g0.z
#define FOOT u_g0.w
#define R u_g1.x
#define WALL u_g1.y
#define HI u_g1.z
#define PIER u_g1.w
#define YFAR u_g2.x
#define YNEAR u_g2.y
#define SUN u_g2.z
#define SM u_g2.w
#define T (u_time)
vec4 V(float i){ return i < .5 ? u_v0 : i < 1.5 ? u_v1 : i < 2.5 ? u_v2 : i < 3.5 ? u_v3 : i < 4.5 ? u_v4 : u_v5; }
vec4 LL(float i){ return i < .5 ? u_l0 : i < 1.5 ? u_l1 : i < 2.5 ? u_l2 : i < 3.5 ? u_l3 : i < 4.5 ? u_l4 : u_l5; }
vec4 SL(float i){ return i < .5 ? u_s0 : i < 1.5 ? u_s1 : i < 2.5 ? u_s2 : i < 3.5 ? u_s3 : i < 4.5 ? u_s4 : u_s5; }
vec4 DM(float i){ return i < .5 ? u_d0 : i < 1.5 ? u_d1 : i < 2.5 ? u_d2 : i < 3.5 ? u_d3 : i < 4.5 ? u_d4 : u_d5; }
vec3 C1(float i){ return i < .5 ? ${v3(LIQ.gold)} : i < 1.5 ? ${v3(LIQ.blue)} : i < 2.5 ? ${v3(LIQ.green)} : i < 3.5 ? ${v3(LIQ.aqua)} : i < 4.5 ? ${v3(LIQ.violet)} : ${v3(LIQ.slate)}; }
vec3 C2(float i){ return i < .5 ? ${v3(LIQ.pale)} : ${v3(LIQ.amber)}; }
const vec3 C3 = ${v3(LIQ.amber)};
float sq(float x){ return x * x; }
float aa(float d){ return clamp(d * u_dpr + .5, 0., 1.); }              // d in CSS px, > 0 inside
float ln(float d, float w){ return exp(-d * d / (w * w)); }
// a line in CSS px: never thinner than the picture can draw, only fainter (weak machines draw it smaller)
float lx(float d, float w){ float k = max(w, .72 / u_dpr); return exp(-d * d / (k * k)) * min(1., .35 + .65 * w / k); }
// the eye looks down a little: every circle is the same ellipse, so heights stay true to one scale
const float KV = ${KV.toFixed(3)};
float K(float h){ return KV; }

vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec2 vor(vec2 x, float t){
  vec2 n = floor(x), f = fract(x); float a = 9., b = 9., c = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), o = h22(n + g); o = .5 + .4 * sin(t * (.5 + .5 * o.yx) + 6.2831853 * o);
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else if (d < c) c = d;
  }
  a = sqrt(a); return vec2(sqrt(b) - a, sqrt(c) - a);
}
vec2 warp(vec2 q, float t){ return q + (vec2(vn(q * 1.7 + t * .11), vn(q * 1.7 + 9.3 - t * .09)) - .5) * .85; }

/* white stone, faintly grained */
float grain(vec2 p){ return (vn(p * vec2(.05, .16)) - .5) * .5 + (vn(p * vec2(.35, .9) + 4.) - .5) * .35 + (h21(floor(p * 1.6)) - .5) * .22; }

/* the courtyard wall: limestone courses at the scale marks, lit from below by light dancing off the pool */
vec3 wallAt(vec2 p){
  float y = p.y / YFAR, dry = step(PIER, p.x);
  float g = grain(p);
  vec3 stone = mix(vec3(.955, .974, .974), vec3(.862, .934, .942), smoothstep(.12, 1.05, y));
  stone = mix(stone, vec3(.962, .955, .938) - .035 * y, dry);
  stone += g * .020;
  // courses: the joints ARE the scale marks
  if (u_grid.x > 1. && dry < .5) {
    float hh = BASE - p.y, m = hh / u_grid.x, r = floor(m), jy = hh - floor(m + .5) * u_grid.x, on = step(.5, floor(m + .5)) * step(hh, HI + 6.);
    float ci = clamp(floor((p.x - u_v0.x + R + 12.) / (u_v1.x - u_v0.x)), 0., 4.), op = smoothstep(LL(ci).w - 1., LL(ci).w + 6., p.y);
    stone -= vec3(.17, .115, .105) * lx(jy, .7) * on * op;
    stone += .05 * lx(jy + 1.4, .7) * on * op;
  }
  if (dry < .5) {
    // the sun thrown up from the water: a broad slanting patch of moving net, and a soft rim just above the pool
    vec2 c = (p - vec2(W * .60, YFAR * .30)) / vec2(W * .30, YFAR * .40); c.x += c.y * .5;
    float ptch = exp(-dot(c, c) * 1.1), low = smoothstep(.55, 1., y) * .6;
    float m = (ptch + low) * SUN;
    if (m > .03) {
      vec2 q = warp(vec2(p.x + p.y * .28, p.y * 1.35) / (118. - 40. * SM), T * .5);
      vec2 e = vor(q, T * .34);
      float f = vn(q * .8 + T * .05);
      float net = ln(e.x, mix(.085, .22, f)) * mix(1., .45, f) + ln(e.y, .16) * .5;
      stone += vec3(.030, .062, .062) * (net * 1.25 - .30) * (m - .03);
    }
    stone += vec3(.022, .03, .028) * ptch * SUN;
  } else {
    stone += vec3(.035, .030, .020) * SUN * smoothstep(1., .1, y);
  }
  return stone;
}

/* the pool: a hand of clear water over white stone; the net in true perspective */
vec3 floorAt(vec2 p, vec2 w, out float net){
  net = 0.;
  if (p.x > PIER) { float f = (p.y - YFAR) / (YNEAR - YFAR); vec3 s = mix(vec3(.905, .900, .882), vec3(.972, .968, .955), f); return s + grain(p * vec2(1., 2.2)) * .022; }
  float f = clamp((p.y - YFAR) / (YNEAR - YFAR), 0., 1.), z = 1. / (p.y - YFAR + 78.);
  vec2 q = vec2((p.x - W * .42) * z * mix(2.05, 3.1, SM), z * mix(690., 560., SM)) + w;
  q = warp(q, T * .7);
  vec2 e = vor(q, T * .62);
  float fo = vn(q * .55 - T * .04), th = mix(.034, .012, f) + .028 * fo + .55 / (u_dpr * 60.);
  float core = 1. / (1. + sq(sq(e.x / th))), bloom = ln(e.x, .16), knot = ln(e.y, .11);
  vec3 c = mix(vec3(.315, .680, .745), vec3(.520, .845, .872), smoothstep(0., 1., f));
  c *= .92 + .10 * vn(q * .35 + 3.);
  c += vec3(.16, .13, .115) * bloom * (.4 + .6 * SUN);
  net = (core * mix(1.05, .42, fo) + knot * .8) * SUN;
  c = mix(c, vec3(1., .998, .98), clamp(net, 0., 1.) * .90);
  // the wall lies mirrored on the far water
  c = mix(c, vec3(.86, .94, .95), (1. - f) * (1. - f) * .55);
  return c;
}
/* the coping: the white stone ledge the words sit on */
vec3 copeAt(vec2 p){
  float y = (p.y - YNEAR) / max(1., H - YNEAR), dry = smoothstep(PIER - 1., PIER + 1., p.x);
  vec3 c = mix(vec3(.984, .991, .990), vec3(.945, .968, .970), y); c = mix(c, vec3(.986, .980, .966) - .02 * y, dry);
  return c + grain(p * vec2(1., 1.4)) * .016;
}
vec3 scene(vec2 p){ float n; return p.y < YFAR ? wallAt(p) : p.y < YNEAR ? floorAt(p, vec2(0.), n) : copeAt(p); }

vec3 tint(float i, float h, vec4 L){ return h < L.x ? C1(i) : h < L.y ? C2(i) : C3; }

vec3 shade(vec2 p, float i, vec3 c){
  vec4 o = V(i), L = LL(i); float d = (p.x - o.x - R * .34) / (R * 1.02); if (abs(d) > 1.9 || (p.x > PIER) != (i > 4.5)) return c;
  float h = BASE - p.y, sh = exp(-d * d * 1.9) * smoothstep(1.9, 1.3, abs(d)) * smoothstep(o.y + 26., o.y - 40., h);
  c *= 1. - vec3(.120, .070, .064) * sh;
  float a = smoothstep(L.x - 34., L.x + 34., h), b = smoothstep(L.z + 24., L.z - 40., h);
  return mix(c, c * mix(vec3(1.), mix(C1(i), C2(i), a * step(L.x + 2., L.z)), .34), sh * b * SUN);
}
/* sunlight through a tank, laid on the floor towards the lower right: coloured by the liquid it crossed, gathered to a
   burning line down the middle (the tank is a lens), dark along its glass walls */
vec3 sunThrough(vec2 p, float i, vec3 c, inout float wet){
  vec4 v = V(i), L = LL(i), D = DM(i); float soft = 1.;
  vec2 S = vec2(.330, .285), b = vec2(v.x, BASE + FOOT);
  float dy = (p.y - b.y), kb = K(0.) * R;
  float hh = dy / S.y, la = (p.x - b.x - S.x * hh) / R;
  if (abs(la) > 1.25 || hh < -90.) return c;
  float s = sqrt(max(0., 1. - la * la)), h0 = hh + kb * s / S.y * .9, h1 = hh - kb * s / S.y * .9;     // entry and exit along the ray's track
  float top = v.y, tot = L.z, far = clamp(hh / HI, 0., 1.);
  float bl = mix(.05, .34, far);
  float ins = smoothstep(1. + bl * .5, 1. - bl, abs(la)) * smoothstep(-10., 8., h0) * smoothstep(top + 22., top - 22., h1);
  if (ins < .003) return c;
  float hm = max(hh, 2.), sb = 6. + 26. * far; float liq = smoothstep(tot + sb, tot - sb, hm + kb * .5 * la * la);
  vec3 t = mix(mix(C1(i), C2(i), smoothstep(L.x - sb, L.x + sb, hm) * step(L.x + 1., tot)), vec3(1.), .06);
  t = mix(vec3(1.), pow(t, vec3(.60 * (.5 + .5 * s))), liq * mix(.45, 1., D.x));
  float edge = smoothstep(.62, 1., abs(la)) * .20 * (1. - .5 * far);
  float w = mix(.42, .10, smoothstep(0., 90., hm)) + .12 * smoothstep(90., 260., hm);
  float foc = ln(la - .03 * sin(hm * .05 + T * .4), w) * (.35 + .65 * smoothstep(0., 60., hm)) * mix(.55, 1., liq);
  vec3 sh = mix(c * t, t * vec3(.97, 1., 1.), .66) * (.95 - edge);
  sh = mix(sh, mix(t, vec3(1., .995, .97), .62), clamp(foc * SUN * .92, 0., 1.));
  return mix(c, sh, ins * mix(.95, .70, far));
}

/* where a ray that has left the glass ends: on the courtyard wall, on the pool floor, or out in the bright open air */
vec3 beyond(vec3 P, vec3 d, float i){
  float x0 = V(i).x, zw = (BASE - YFAR + FOOT) / KV, x, h;
  if (d.z < .04) return mix(vec3(.40, .64, .69), vec3(.90, .965, .97), smoothstep(-.5, .35, d.y + .55 * d.x));
  float t = (zw - P.z) / d.z, y = P.y + d.y * t; x = P.x + d.x * t; h = y + KV * zw;
  if (y < -FOOT) { t = (-FOOT - P.y) / d.y; x = P.x + d.x * t; h = -FOOT + KV * (P.z + d.z * t); }
  float side = smoothstep(R * 1.5, R * 4.2, abs(x));
  x = clamp(x, -R * 2.4, R * 2.4);
  vec2 q = vec2(i > 4.5 ? max(x0 + x, PIER + 2.) : clamp(x0 + x, 2., PIER - 12.), clamp(BASE - h, 1., YNEAR - 1.));
  return scene(q) * mix(vec3(1.), vec3(.58, .77, .80), side);
}
vec3 cw(float i, float y, vec3 L){ return mix(mix(C3, C2(i), aa(L.y - y)), C1(i), aa(L.x - y)); }
vec3 absorb(float i, vec3 L, float y0, float y1, float len, vec3 dm){
  float lo = min(y0, y1) - .6, hi = max(y0, y1) + .6, n = hi - lo;
  float f1 = clamp(min(hi, L.x) - lo, 0., n) / n, f3 = clamp(hi - max(lo, L.y), 0., n) / n;
  // the layer the eye meets first counts most, so the edge of each amount is crisp
  f1 = mix(f1, aa(L.x - y0), .78); f3 = mix(f3, aa(y0 - L.y) * step(.6, L.z - L.y), .78); float f2 = max(0., 1. - f1 - f3);
  vec3 k = -log(C1(i)) * f1 * dm.x - log(C2(i)) * f2 * dm.y - log(C3) * f3 * dm.z;
  return exp(-k * len / (1.72 * (R - WALL)) * mix(1.75, 1., smoothstep(R * .25, R * 1.3, L.z)));        // a shallow pool keeps its colour
}

/* one tank, ray traced: thick glass (1.5), clear tinted water (1.33) standing in it, the pool and the wall behind */
vec3 tank(vec2 p, float i, vec3 bg){
  vec4 v = V(i); float dx = p.x - v.x; if (abs(dx) > R + 1.) return bg;
  float h = BASE - p.y, u = clamp(dx / R, -1., 1.), s = sqrt(1. - u * u), ri = R - WALL, rim = v.y;
  float up = rim + KV * R * s, dn = -FOOT - KV * R * s;
  float cov = aa(R - abs(dx)) * aa(up - h) * aa(h - dn); if (cov <= 0.) return bg;
  vec4 L = LL(i), S = SL(i), D = DM(i); vec3 dm = mix(vec3(.30), vec3(1.), D.xyz); float ph = S.w, tot = L.z, has = step(.4, tot);
  float ux = clamp(dx / ri, -1., 1.), dis = has * (S.x * ux + S.y * (ux * ux - .33) * 1.5 + S.z * (sin(ux * 2.6 + T * 1.05 + ph) + .45 * sin(ux * 5.7 - T * 1.6 + ph * 2.))), lev = tot + dis;
  vec3 ct = tot > L.y + .4 ? C3 : tot > L.x + .4 ? C2(i) : C1(i); float dt = tot > L.y + .4 ? dm.z : tot > L.x + .4 ? dm.y : dm.x;
  vec3 deep = pow(ct, vec3(2.1)) * vec3(.52, .60, .62);
  float glx = (u_g3.x - .5) * .16, yin = h + KV * R * s;
  vec3 d = normalize(vec3(0., -KV, 1.)), A = vec3(0.), col = vec3(1.), tr = vec3(1.), add = vec3(0.);
  float go = 0., wet = 0., yF = 1e4, yQ = 1e4, srf = 0., foot = 0., lip = 0.;
  if (yin > rim) {                                                        // over the front lip, into the open mouth
    float z = (h - rim) / KV; A = vec3(dx, rim, z); lip = length(A.xz);
    if (lip < ri) go = 1.; else { A = vec3(dx, rim, R * s); col = beyond(A, d, i) * vec3(.84, .945, .945); }
  } else {
    vec3 P0 = vec3(dx, yin, -R * s), g = refract(d, vec3(u, 0., -s), 1. / 1.5);
    float a = dot(g.xz, g.xz), b = dot(P0.xz, g.xz), q = b * b - a * (R * R - ri * ri);
    float t = q > 0. ? (-b - sqrt(q)) / a : -2. * b / a; vec3 Q = P0 + g * t;
    yQ = Q.y;
    if (q > 0. && Q.y > 0.) {
      yF = Q.y - tot - has * (S.x * Q.x / ri + dis - S.x * ux); wet = has * step(yF, 0.);
      vec3 n = vec3(Q.x, 0., Q.z) / ri, r = refract(g, n, 1.5 / (wet > .5 ? 1.33 : 1.));
      if (dot(r, r) > .1) { A = Q; d = r; go = 1.; }
      else { vec3 r2 = reflect(g, n); col = beyond(Q, r2, i) * vec3(.80, .93, .93); col = mix(col, vec3(.97, .985, .98), .66 * wet); if (wet > .5) col *= pow(cw(i, Q.y, L.xyz), vec3(.95 * dt)); }
    } else if (yin < 0. || Q.y <= 0.) { foot = 1.; A = Q; d = g; }
    else {                                                                // only through the wall: the bright and dark rims of the glass
      vec3 n = -vec3(Q.x, 0., Q.z) / R, r = refract(g, n, 1.5); if (dot(r, r) < .1) r = reflect(g, n);
      col = beyond(Q, r, i) * exp(-vec3(.40, .115, .125) * t / R);
      float w = aa(lev - yin) * has; 
      col = mix(col, mix(col, vec3(.97, .985, .98), .66) * pow(cw(i, yin, L.xyz), vec3(1.05 * dt)), w * smoothstep(1., .90, abs(u)));
    }
  }
  if (go > .5) {
    float rr = dot(A.xz, A.xz) - ri * ri, fl = 0.;
    float a = dot(d.xz, d.xz), b = dot(A.xz, d.xz), tb = (-b + sqrt(max(0., b * b - a * rr))) / a;
    if (wet < .5 && has > .5 && d.y < -.001) {
      float ts = (lev - A.y) / d.y;
      if (ts < tb && ts > -.5) {                                          // down onto the water
        A += d * ts; vec2 e = A.xz / ri; srf = 1.; wet = 1.;
        float w1 = length(e - vec2(S.x * .05, .1)), rp = sin(w1 * 15. - T * 1.5 + ph);
        vec3 n = normalize(vec3((vn(A.xz / 17. + T * .22) - .5) * .20 + e.x * rp * .035 + S.x * .012, 1., (vn(A.zx / 17. - T * .19 + 5.) - .5) * .20 + e.y * rp * .035));
        vec3 rf = reflect(d, n); float F = .02 + .98 * pow(1. - clamp(-dot(d, n), 0., 1.), 5.);
        vec3 sky = mix(vec3(.66, .85, .88), vec3(1.), smoothstep(.08, .36, rf.y + rf.x * .5));
        vec2 gs = (e - vec2(-.34 + glx * 2.5, .20)) / vec2(.40, .34); sky += vec3(.5, .48, .40) * exp(-dot(gs, gs)) * SUN;
        add += sky * F * 1.05; tr *= 1. - F; d = refract(d, n, 1. / 1.33);
        rr = dot(A.xz, A.xz) - ri * ri; a = dot(d.xz, d.xz); b = dot(A.xz, d.xz); tb = (-b + sqrt(max(0., b * b - a * rr))) / a;
      }
    }
    float tf = d.y < -.001 ? A.y / -d.y : 1e4; if (tf < tb) { tb = tf; fl = 1.; }
    vec3 E = A + d * tb; float yB = E.y - tot - S.x * E.x / ri - (dis - S.x * ux);
    vec3 ab = wet > .5 ? absorb(i, L.xyz, A.y, E.y, tb, dm) : vec3(1.);
    if (fl > .5) {                                                        // the floor of the tank: white, washed by the net
      vec2 q = vec2(v.x + E.x + d.x * FOOT, BASE - (-FOOT + KV * E.z)); float n; if (i > 4.5) q.x = max(q.x, PIER + 2.);
      col = mix(floorAt(vec2(q.x, clamp(q.y, YFAR + 1., YNEAR - 1.)), vec2(0.), n), vec3(.93, .97, .97), .62);
      vec2 e = E.xz / ri; float cr = ln(length(e - vec2(-.35, .20)) - .92, .16) * smoothstep(-.4, .7, e.x);
      col = mix(col, vec3(1.), min(1., exp(-dot(e - vec2(.36, -.18), e - vec2(.36, -.18)) * 5.) + cr) * .8 * SUN); col *= 1. - .20 * smoothstep(.80, 1., length(e));
    } else {
      vec3 n = -vec3(E.x, 0., E.z) / ri, r = refract(d, n, wet > .5 ? 1.33 : 1.); if (dot(r, r) < .1) r = reflect(d, n);
      col = beyond(E, r, i) * mix(vec3(.955, .985, .985), vec3(.90, .97, .97), pow(abs(E.x) / ri, 6.));
    }
    if (wet > .5) {
      col = mix(col, vec3(.985, .985, .97), .60);
      // noon light inside the water: a leaning shaft, slow veils, and the net the surface throws down
      vec3 cu = pow(ab, vec3(1. / max(.30, tb / (1.72 * ri)))), hot = mix(cu, vec3(1.), .55); float e = A.x / ri, y = A.y, si = sqrt(max(0., 1. - e * e)), dp = max(0., tot - y);
      float lean = e - .34 - (y / HI) * .22, sh = ln(lean, .17) * (.5 + .5 * vn(vec2(e * 3. + 7. * i, y * .016 + T * .10))) + .55 * ln(lean + .42, .09) * vn(vec2(e * 6. + 3. * i, y * .02 - T * .08));
      vec2 iq = vec2(asin(clamp(e, -1., 1.)) * R * .75 + y * .16 + i * 90., y * .80 + T * 1.8) / (34. - 16. * SM), ie = vor(warp(iq, T * .5), T * .5);
      float inl = 1. / (1. + sq(sq(ie.x / .055))) * .9 + ln(ie.x, .22) * .32 + ln(ie.y, .14) * .5, hang = mix(1., .14, smoothstep(0., 130., dp)) * (1. - srf);
      ab = mix(ab, hot, clamp(sh * .50 * (1. - .6 * srf) + inl * .30 * hang, 0., .85) * (.3 + .7 * si) * SUN);
      ab = mix(ab, hot, ln(y - 3., 16.) * .30 * si * SUN * (1. - srf));
      ab *= 1. - .10 * smoothstep(20., 200., dp) * (1. - srf);
    }
    col = col * ab * tr + add * mix(vec3(1.), pow(ct, vec3(.35)), .6);
    // where two waters meet: one fine line, light riding on it
    if (wet > .5 && L.y > L.x + .6) {
      float f1 = A.y - L.x; vec3 c1 = pow(C1(i), vec3(2.)) * vec3(.62, .70, .72);
      if (srf < .5) { col = mix(col, c1, lx(f1 + .3, 1.1) * .62); col = mix(col, vec3(1.), lx(f1 - 1.6, .9) * .60); }
      if (E.y < L.x && A.y > L.x + .5) { float tt = (L.x - A.y) / d.y; vec2 e = (A + d * tt).xz / ri; col = mix(col, vec3(1.), smoothstep(.86, 1., length(e)) * .20 + ln(length(e - vec2(-.2, .25)), .4) * .16 * SUN); }
      if (tot > L.y + .6 && srf < .5) col = mix(col, vec3(.58, .33, .10), lx(A.y - L.y, .9) * .55);
    }
    if (srf > .5) col = mix(col, deep, smoothstep(.93, 1., length(A.xz) / ri) * .55);
    if (has > .5 && wet < .5) col = mix(col, deep, lx(yB, 1.) * .5);
  }
  if (foot > .5) {                                                        // the solid foot: crystal carrying the colour above it
    float w = has * step(.4, tot); vec3 cf = mix(vec3(.86, .950, .955), pow(cw(i, .5, L.xyz), vec3(.45)), w * dm.x * .16);
    vec3 E = A; float t = d.y < 0. ? (A.y + FOOT) / -d.y : 0.; E += d * min(t, R); float n; vec2 q = vec2(v.x + clamp(E.x, -R, R), BASE + FOOT - KV * E.z); if (i > 4.5) q.x = max(q.x, PIER + 2.);
    vec3 fb = mix(floorAt(vec2(q.x, clamp(q.y, YFAR + 1., YNEAR - 1.)), vec2(0.), n), vec3(.965, .98, .965), .70);
    float ft = clamp((yin + FOOT) / FOOT, 0., 1.);
    col = fb * cf; col = mix(col, mix(cf, vec3(1.), .72), (ln(ft - .46, .16) * (.35 + .65 * ln(u - .30, .40)) + .5 * ln(ft - .72, .07) * ln(u + .45, .30)) * .95 * SUN);
    col = mix(col, pow(cf, vec3(1.9)) * vec3(.62, .74, .76), smoothstep(.74, .99, abs(u)) * .70 + ln(ft - 1.02, .13) * .42);
    col = mix(col, vec3(1.), ln(ft - .10, .06) * .65); col = mix(col, pow(cf, vec3(1.8)) * .55, ln(ft, .055) * .65);
  } else if (yin < rim) {
    // the waterline on the near glass: dark, exact, a thread of light on its back
    if (u_grid.y > 1. && yin > 2. && yin < rim - 7.) {
      float k = floor(yin / u_grid.y + .5), gd = yin - k * u_grid.y, mj = step(mod(k, 5.), .5), len = mix(.12, .20, mj);
      float on = step(.5, k) * smoothstep(-.945, -.925, u) * smoothstep(-.925 + len + .012, -.925 + len - .012, u);
      col = mix(col, vec3(.07, .27, .33), lx(gd, .62) * on * mix(.50, .74, mj)); col = mix(col, vec3(1.), lx(gd + 1.25, .5) * on * .55);
    }
    if (yF < 1e3) { col = mix(col, deep, lx(yF + .4, 1.25) * has * .92 * dt); col = mix(col, vec3(1.), lx(yF - 1.6, .9) * has * .85); }
  }
  if (yQ < 1e3) { col = mix(col, vec3(1.), lx(yQ, 1.7) * .80); col = mix(col, pow(C1(i), vec3(1.8)) * .6, lx(yQ + 2.8, 1.) * .40 * has); }
  // polish on the round of the glass: one tall window of noon on the left, a thread beside it, a counter-light on the right
  float vf = smoothstep(rim - 5., rim - 26., yin) * smoothstep(3., 20., yin), br = .74 + .26 * vn(vec2(h * .03, i * 9. + T * .12));
  float g1 = smoothstep(.10, .055, abs(u + .62 - glx)) * br * (1. - .35 * smoothstep(-.62, -.50, u)), g2 = ln(u + .80 - glx * .6, .013), g3 = ln(u - .78 - glx * .5, .018) + .45 * ln(u - .69 - glx * .5, .042);
  col = mix(col, vec3(1.), (g1 * .46 + g2 * .70 + g3 * .60) * vf * SUN);
  float fr = pow(1. - s, 4.); col = mix(col, vec3(.97, 1., 1.), fr * .35 * smoothstep(1., .955, abs(u)));
  col = mix(col, vec3(.13, .37, .42), lx(R - abs(dx) - .4, 1.) * .62);
  // the lip: a rolled bead of glass, lit all the way round
  if (yin > rim - 9.) {
    float kr = KV * R, ro = length(vec2(dx / R, (h - rim) / kr)), px = kr * .62, fr2 = smoothstep(kr * .34, -kr * .34, h - rim);
    float bd = yin - rim, on = lip > ri || yin < rim ? 1. : 0., ang = .5 + .5 * sin(u * 4.6 + 1.0 + glx * 12.);
    if (yin <= rim) { col = mix(col, vec3(.76, .90, .905), smoothstep(-6.5, -3.5, bd) * .55); col = mix(col, vec3(1.), lx(bd + 2.6, 1.3) * mix(.55, 1., ang)); col = mix(col, vec3(.20, .45, .49), lx(bd + 6.2, .8) * .42); }
    if (lip > ri) { float q = (lip - ri) / WALL; col = mix(col, vec3(.80, .92, .925), .55); col = mix(col, vec3(1.), ln(q - .5, .26) * mix(.55, 1., ang)); }
    col = mix(col, vec3(.16, .40, .44), (lx((ro - .985) * px, .7) * mix(.80, .35, fr2) + lx((lip - ri) * KV * 1.4, .55) * step(rim, yin) * .62));
    vec2 gp = (vec2(u, (h - rim) / kr) - vec2(-.50 + glx, -.86)) / vec2(.16, .22); col = mix(col, vec3(1.), exp(-dot(gp, gp)) * SUN);
  }
  return mix(bg, col, cov);
}

/* the rill: a blown glass tube that carries on what moves to the next step, at the height it has */
vec3 rill(vec2 p, float i, vec3 bg){
  vec4 v = V(i), n = V(i + 1.), D = DM(i); float ps = v.w, ext = v.z; if (ps < .5 || ext <= .01) return bg;
  float x0 = v.x + R, x1 = n.x - R, xe = mix(x0, x1, ext); if (p.x < x0 - 1. || p.x > xe + 1.) return bg;
  float h = BASE - p.y, f = (p.x - x0) / (x1 - x0), gl = mix(2.6, 1.5, SM), rw = min(mix(6.5, 3.2, SM), ps * .5 + .6), ce = min(p.x - x0, x1 - p.x);
  float fl = exp(-ce / mix(3.6, 1.8, SM)), r = rw + gl + fl * mix(3.4, 1.5, SM), wv = sin(f * 5. - T * 1.6 + i) * .25 * (1. - step(.5, u_g3.z));
  float d = h - (ps - rw); if (abs(d) > r + 9.) return bg;                 // d: from the tube's axis; the water's top stands at ps
  float bt = d / r, bw = (d - wv * .5) / (rw + fl * 1.6), dmm = mix(.4, 1., D.w);
  vec3 c = mix(vec3(.90, .965, .975), C1(i + 1.), .52); vec3 o = bg * (1. - .10 * exp(-sq((d + r + 4.) / 4.)));
  vec3 gs = bg * vec3(.86, .95, .955); gs = mix(gs, vec3(.24, .48, .52), smoothstep(.80, 1., abs(bt)) * .60); gs = mix(gs, vec3(1.), ln(bt - .84, .07) * .9 + ln(bt + .80, .06) * .7);
  float sf = sqrt(max(0., 1. - bw * bw)), run = vn(vec2(p.x * .045 - T * 1.1, d * .22 + i * 7.)), rn2 = vn(vec2(p.x * .10 - T * 1.7, d * .5 + i * 3.));
  vec3 wt = bg * pow(c, vec3((.45 + .75 * sf) * dmm)); wt = mix(wt, mix(c, vec3(1.), .70), (smoothstep(.45, .90, run) * .55 + smoothstep(.62, .9, rn2) * .35) * sf * SUN);
  wt = mix(wt, pow(c, vec3(1.9)) * .72, smoothstep(.72, 1., abs(bw)) * .62 * dmm);
  wt = mix(wt, mix(c, vec3(1.), .78), ln(bw + .42, .20) * .55 * SUN);        // the sun gathered along the belly
  vec3 r3 = mix(gs, wt, aa((1. - abs(bw)) * rw)); r3 = mix(r3, vec3(1.), ln(bt - .46, .10) * .78 * (.7 + .3 * sin(f * 9. + 1.)));
  return mix(o, r3, aa((1. - abs(bt)) * r) * aa(xe - p.x));
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr; vec3 col;
  // nearest tank
  float id = 0., bd = 1e5; vec4 v; ${six((i) => `v = u_v${i}; if (abs(p.x - v.x) < bd) { bd = abs(p.x - v.x); id = ${i}.; }`)}
  if (p.y < YFAR) {
    col = wallAt(p);
    // soft tinted shade each tank leaves on the wall behind it, thrown a little to the right
    col = shade(p, id, col); if (id > .5) col = shade(p, id - 1., col);
    // water line where wall meets pool
    col = mix(col, vec3(.45, .72, .76), ln(p.y - YFAR, 5.) * (p.x < PIER ? .40 : .0)); col *= 1. - .12 * ln(p.y - YFAR, 3.) * step(PIER, p.x);
  } else if (p.y < YNEAR) {
    // ripples leave each tank's foot, and the pointer's own
    vec2 w = vec2(0.); float net; vec4 o = V(id); vec2 fd = vec2(p.x - o.x, (p.y - BASE - FOOT) / K(0.)); float fr = length(fd);
    float ring = sin((fr - R) * .33 - T * 1.7) * exp(-max(0., fr - R) / 17.) * step(R, fr) * step(id, 4.5);
    w += fd / (fr + 1.) * ring * .035;
    vec2 pd = vec2(p.x - u_g3.x * W, (p.y - u_g3.y * H) / .30); float pr = length(pd), pr2 = exp(-pr / 60.) * sin(pr * .16 - T * 5.) * u_g3.w; w += pd / (pr + 1.) * pr2 * .16;
    col = floorAt(p, w, net);
    float wet = 1.;
    if (p.x < PIER + 1.) { ${[0, 1, 2, 3, 4].map((i) => `if (abs(p.x - u_v${i}.x - 40.) < R * 2.6) col = sunThrough(p, ${i}., col, wet);`).join(" ")} } else col = sunThrough(p, 5., col, wet);
    col += vec3(.13) * max(ring, 0.) + vec3(.22) * max(pr2, 0.) * step(p.x, PIER);
    // the tank stands on its own mirror image
    if (abs(p.x - o.x) < R * 1.02 && id < 4.5) { vec4 L = LL(id); float wob = (vn(vec2(p.x * .05, p.y * .22 - T * .9)) - .5) * 16., dn = p.y - BASE - FOOT - K(-FOOT) * R * sqrt(max(0., 1. - sq((p.x - o.x) / R))), hm = dn * 2.4 + wob + 4.;
      if (dn > 0.) { float a = .40 * exp(-dn / 22.) * smoothstep(1.02, .62, abs(p.x - o.x) / R) * smoothstep(L.z + 20., L.z - 20., hm); col = mix(col, col * pow(tint(id, hm, L), vec3(.8)) + .05, a); } }
    // contact shade
    col *= 1. - .34 * exp(-max(0., fr - R * .96) / 7.) * smoothstep(0., 1., (p.y - YFAR) / 12.);
    // the front lip of the pool
    if (p.x < PIER) { col = mix(col, vec3(.13, .47, .54), ln(p.y - YNEAR, 4.5) * .55); col = mix(col, vec3(1.), lx(p.y - YNEAR + 5.5 + sin(p.x * .05 + T * .9) * .8, 1.1) * .65); }
  } else {
    col = copeAt(p);
    float e = p.y - YNEAR; col = mix(col, vec3(1.), lx(e - 2.2, 2.) * .95); col *= 1. - vec3(.10, .055, .05) * ln(e, 1.1);
    col = mix(col, col * vec3(.955, .982, .984), ln(e - 13., 7.) * .8);
  }
  // the pier: the pool ends, dry stone begins
  float pe = p.x - PIER;
  if (abs(pe) < 40. && p.y < YNEAR + 1.) {
    if (pe > 0.) col = mix(col, col * vec3(.86, .88, .89), exp(-pe / 9.) * .75); 
    col = mix(col, vec3(1.), aa(4.5 - abs(pe + 4.5)) * .92 * smoothstep(-10., 60., p.y));
    col = mix(col, vec3(.56, .70, .72), lx(pe + 9.4, .8) * .50 * smoothstep(-10., 60., p.y));
  }
  ${[0, 1, 2, 3].map((i) => `if (p.x > u_v${i}.x + R - 1. && p.x < u_v${i + 1}.x - R + 1.) col = rill(p, ${i}., col);`).join("\n  ")}
  col = tank(p, id, col);
  // a tank and what stands in it steps back while another is being read
  gl_FragColor = vec4(min(col, vec3(1.)) + dither(), 1.);
}`;

/* no WebGL: the same truth, plainly drawn */
function plain(x, f, G) {
  const k = f.dpr, { L, S } = G; x.setTransform(k, 0, 0, k, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, L.yFar); g.addColorStop(0, "#F6FAFA"); g.addColorStop(1, "#DDEFF1"); x.fillStyle = g; x.fillRect(0, 0, L.W, L.yFar);
  x.fillStyle = "#8FD3DA"; x.fillRect(0, L.yFar, L.pier, L.yNear - L.yFar); x.fillStyle = "#EFEDE6"; x.fillRect(L.pier, L.yFar, L.W, L.yNear - L.yFar); x.fillStyle = "#F7FAFA"; x.fillRect(0, L.yNear, L.W, L.H); x.fillStyle = "#FFFFFF"; x.fillRect(L.pier - 9, 0, 9, L.yNear);
  const KK = () => KV, r = L.R - L.wall;
  const slab = (cx, a, b, c, w = r) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, L.base - a, w, w * KK(a), 0, 0, Math.PI); x.ellipse(cx, L.base - b, w, w * KK(b), 0, Math.PI, 0, true); x.closePath(); x.fill(); };
  S.forEach((s, i) => { const cx = L.vx[i]; slab(cx, -L.foot, s.rim, "rgba(255,255,255,.5)", L.R); slab(cx, -L.foot, 0, css(s.c[0], .8), L.R); let a = 0; s.h.forEach((h, j) => { if (h * s.fill < .2) return; slab(cx, a, a + h * s.fill, css(s.c[j], .9)); a += h * s.fill; });
    const tc = s.c[s.h.reduce((m, h, j) => (h > .4 ? j : m), 0)]; x.fillStyle = a > .4 ? css(tc, .34) : "rgba(255,255,255,.5)"; x.beginPath(); x.ellipse(cx, L.base - a, r, r * KK(a), 0, 0, 7); x.fill(); if (a > .4) { x.strokeStyle = css(tc, 2.6); x.lineWidth = 1.6; x.beginPath(); x.ellipse(cx, L.base - a, r, r * KK(a), 0, 0, Math.PI); x.stroke(); } x.strokeStyle = "rgba(50,110,118,.7)"; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, L.base - s.rim, L.R, L.R * KK(s.rim), 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - L.R, L.base - s.rim); x.lineTo(cx - L.R, L.base + L.foot); x.moveTo(cx + L.R, L.base - s.rim); x.lineTo(cx + L.R, L.base + L.foot); x.stroke();
    if (i < 4 && s.pass > .4 && s.ext > .02) { x.fillStyle = css(s.c[0], .8); const x0 = cx + L.R; x.fillRect(x0, L.base - s.pass * s.fill, (L.vx[i + 1] - L.R - x0) * s.ext, Math.min(9, s.pass)); } });
}

/* ───────────────────────────────────────────── the words ───────────────────────────────────────────── */
const FIG = "'Noon Punct','Schibsted Grotesk',var(--sans,Inter),sans-serif";
const CSS = `
.${X}{position:relative;overflow:hidden;color:var(--ink);font-family:var(--sans,Inter,system-ui,sans-serif);touch-action:pan-y;font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;background:linear-gradient(180deg,#F5FAFA,#DFF0F2 64%,#F6FAFA 82%)}
.${X} [hidden]{display:none!important}
.${X}-pool{position:absolute;left:0;top:0;right:0;pointer-events:none;isolation:isolate}
.${X}-in{position:absolute;inset:0}
.${X}-bar{position:absolute;left:0;right:0;top:0;padding:17px 26px 0 24px;display:flex;align-items:flex-start;gap:28px;pointer-events:none}
.${X}-bar h2{font:700 23px/1.3 ${FIG};margin:0;letter-spacing:-.024em;white-space:nowrap;flex:1}
.${X}-cap{font-size:13.5px;line-height:1.45;color:var(--soft);min-height:40px;padding:6px 16px 0 0;text-wrap:pretty}
.${X}-cap.on{color:var(--ink);font-weight:500}
.${X}-go{pointer-events:auto;flex:none;min-height:44px;border-radius:999px;border:0;background:#0A5E9E;color:#fff;font:600 14px var(--sans,Inter,sans-serif);padding:0 20px;cursor:pointer;white-space:nowrap;box-shadow:0 8px 18px -10px rgba(10,94,158,.7),inset 0 1px 0 rgba(255,255,255,.25)}
.${X} .b{position:absolute;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px;isolation:isolate;touch-action:pan-y;transition:opacity .3s ease}
.${X} .b::before{content:"";position:absolute;inset:-7px -10px;border-radius:12px;background:rgba(255,255,255,.0);transition:background .25s ease,box-shadow .25s ease;z-index:-1}
.${X} .b.tall::before{bottom:-26px}
.${X} .k::before{right:-5px}
.${X} .b.on::before{background:rgba(255,255,255,.72);box-shadow:0 0 0 1px rgba(14,133,151,.20),0 10px 24px -16px rgba(10,60,90,.45)}
.${X} .b:focus-visible,.${X}-go:focus-visible,.${X}-card .x:focus-visible{outline:2px solid #0A5E9E;outline-offset:5px}
.${X}-go:focus-visible,.${X}-card .x:focus-visible{outline-offset:2px}
.${X}.focus .b:not(.on):not(.rel){opacity:.8}
.${X} .n{display:block;font-size:13px;line-height:17px;font-weight:600;color:var(--soft);white-space:nowrap}
.${X} .f{display:block;font:680 36px/1.12 ${FIG};letter-spacing:-.032em;white-space:nowrap}
.${X} .f i{font-style:normal;font-weight:480;font-size:.62em;letter-spacing:0;margin-left:.06em}
.${X} .s{display:block;font-size:12.5px;line-height:17px;color:var(--muted);white-space:nowrap}
.${X} .k.one{padding:0}.${X} .k.one::before{inset:-1px -8px}.${X} .k.one .w{color:var(--muted);line-height:17px}
.${X} .s b,.${X} .k b{font-weight:650;color:var(--soft)}
.${X} .k .v{display:block;font:680 19px/24px ${FIG};letter-spacing:-.022em;white-space:nowrap}
.${X} .k .v i{font-style:normal;font-weight:480;font-size:.72em;letter-spacing:0;margin-left:.05em}
.${X} .k .w{display:block;font-size:12.5px;line-height:16.5px;color:var(--soft);text-wrap:pretty}
.${X} .k.two{display:flex;align-items:baseline;gap:7px}
.${X} .k.two .w{white-space:nowrap}
.${X} .k.two::before{inset:0 -8px}
.${X} .k.two .v{font-size:14.5px;line-height:19px;font-weight:660}
.${X} .drop{display:inline-block;width:11px;height:11px;border-radius:2px 50% 50% 50%;transform:rotate(45deg);margin:0 9px 0 2px;vertical-align:.06em;box-shadow:inset 1px 1px 1.5px rgba(255,255,255,.75),inset -1px -1px 2px rgba(0,30,40,.22),0 0 0 .75px rgba(10,50,70,.42),0 1px 2px rgba(10,60,80,.30)}
.${X}-cap .drop{margin:0 7px 0 3px;width:10px;height:10px}
.${X} .k.two .drop{width:9px;height:9px;margin:0 2px 0 3px;align-self:center;flex:none}
.${X} .t{position:absolute;font:550 12px/14px ${FIG};color:#4A6572;white-space:nowrap}
.${X} .rule{position:absolute;width:1px;background:linear-gradient(180deg,rgba(14,80,95,.20),rgba(14,80,95,.05))}
.${X} svg.pegs{display:block;margin-top:7px;overflow:visible}
@keyframes ${X}-in{from{opacity:0;transform:translateY(8px)}}
.${X} .in{animation:${X}-in .7s cubic-bezier(.2,.7,.2,1) backwards}
.${X}.ph{padding-bottom:6px;background:linear-gradient(180deg,#F7FBFB,#F3F9FA)}
.${X}.ph .${X}-in{position:static}
.${X}.ph .${X}-bar{position:relative;display:block;padding:16px 16px 0}
.${X}.ph .${X}-bar h2{font-size:20px}
.${X}.ph .${X}-cap{font-size:13px;line-height:18px;margin-top:3px;min-height:0;padding:0}
.${X} .tag{position:absolute;text-align:center;transform:translateX(-50%);white-space:nowrap;font:660 12.5px/15px ${FIG};letter-spacing:-.02em;pointer-events:none}
.${X} .tag.nm{font:600 12px/14px ${FIG};letter-spacing:-.03em;color:var(--soft)}
.${X} .r{position:relative;margin:0 14px;padding:5px 0 5px;border-top:1px solid rgba(14,80,95,.13)}
.${X} .r.dry{margin:0;padding:5px 14px 5px;background:linear-gradient(180deg,#F4F0E7,#FAF8F3)}
.${X} .r .b{position:relative;display:block;width:100%;min-height:44px}
.${X} .r .b::before{inset:-3px -7px}
.${X} .r .h .n{font-size:14.5px;line-height:20px;color:var(--ink)}
.${X} .r .h .s{line-height:18px}
.${X} .r .h .f{position:absolute;right:0;top:3px;font-size:26px;line-height:34px}
.${X} .r .q{display:flex;align-items:flex-start;gap:8px}
.${X} .r .q .b{flex:1 1 0;width:auto;padding-top:3px}
.${X} .r .k .v{font-size:16.5px;line-height:21px}
.${X} .r .k .v .drop{width:9px;height:9px;margin-right:7px}
.${X} .r .k .w{font-size:12.5px;line-height:16px}
.${X}-card{margin:2px 14px 12px;background:#fff;border:1px solid rgba(14,133,151,.24);border-radius:14px;padding:13px 14px;font-size:14px;line-height:1.45;box-shadow:0 14px 28px -20px rgba(10,60,90,.5)}
.${X}-card p{margin:0 0 11px}.${X}-card div{display:flex;gap:8px}
.${X}-card .x{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(12,34,48,.18);background:none;color:var(--soft);font:600 14px var(--sans,Inter,sans-serif);cursor:pointer}
@media (prefers-reduced-motion:reduce){.${X} *{transition:none!important;animation:none!important}}
@media (forced-colors:active){.${X} .drop{forced-color-adjust:none}}
@media print{.${X} .in{animation:none}}
`;

let serial = 0;
// no graphics card (or one the browser will not use): the water moves at a slower pace so the page never waits for it
let soft = null;
const noCard = () => { if (soft === null) { try { const c = document.createElement("canvas"), g = c.getContext("webgl", { failIfMajorPerformanceCaveat: true }); const d = g && g.getExtension("WEBGL_debug_renderer_info"), n = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ""; soft = !g || /swiftshader|llvmpipe|software|basic render/i.test(n); const x = g && g.getExtension("WEBGL_lose_context"); x && x.loseContext(); } catch { soft = false; } } return soft; };
export default {
  name: "Tanks",
  idea: "Five glass tanks of the same width in a sunlit pool: the height of the liquid is the budget, and what moves on crosses to the next at the height it has.",
  mount(root, { D, mode, reduced, openList }) {
    if (!document.getElementById(X + "-css")) { const s = document.createElement("style"); s.id = X + "-css"; s.textContent = CSS; document.head.appendChild(s); }

    /* ---------- figures: everything is worked out from D, whatever its proportions ---------- */
    const n0 = (v) => Math.max(0, +v || 0), num = (v) => (+v || 0).toLocaleString("en-US"), pl = (n, w = "project") => `${num(n)} ${w}${+n === 1 ? "" : "s"}`, are = (n) => (+n === 1 ? "is" : "are");
    const fx = (v) => (+v || 0).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), M = (v) => fx(v) + "M", big = (v) => fx(v) + "<i>M</i>";
    const pc = (a, b, d = 0) => { const v = b > 0 ? (a / b) * 100 : 0; return (d === 0 && v > 0 && v < 1 ? "<1" : d === 0 && v > 99 && v < 100 ? "99" : v.toFixed(d)) + "%"; }, isAp = (p) => p[1] === "A" || p[1] === "C";
    const su = n0(D.su), df = n0(D.df), ap = n0(D.approved), rel = n0(D.released), paid = n0(D.paid), carry = n0(D.carry), early = n0(D.releasedEarly);
    const earlyPaid = Math.min(early, (D.P || []).reduce((t, p) => (isAp(p) ? t : t + n0(p[6])), 0)), paidIn = Math.min(paid, Math.max(0, rel - n0(D.unpaid))), earlyOpen = clamp(early - earlyPaid, 0, rel - paidIn);
    const dfIn = Math.min(df, su), apIn = Math.min(ap, df), relIn = Math.min(n0(D.releasedOnApproved), ap), hasEarly = early >= .05;
    const MAX = Math.max(su, df, ap, rel, paid, carry, 1), MAJ = (() => { const e = Math.pow(10, Math.floor(Math.log10(MAX)) - 1); return [1, 2, 5, 10, 20, 50].map((k) => k * e).find((k) => MAX / k <= 3.9); })();
    const V = [ // [million, item key, tint], bottom layer first; pass = what moves on
      { k: "su", a: [[dfIn, "su", "gold"], [su - dfIn, "suCut", "pale"]], pass: dfIn },
      { k: "df", a: [[apIn, "df", "blue"], [df - apIn, "remaining", "amber"]], pass: apIn },
      { k: "approved", a: [[relIn, "approved", "green"], [ap - relIn, "approvedNotReleased", "amber"]], pass: relIn },
      { k: "released", a: [[paidIn, "released", "aqua"], [rel - paidIn - earlyOpen, "unpaid", "amber"], [earlyOpen, "releasedEarly", "amber"]], pass: paidIn },
      { k: "paid", a: [[paid, "paid", "violet"]], pass: 0 },
      { k: "carry", a: [[carry, "carry", "slate"]], pass: 0 }];
    V.forEach((v) => { v.sum = v.a.reduce((t, a) => t + a[0], 0); });
    // colour, name, figure, sub, sentence, lit = [[tank, layer | -1]], rill
    const I = {
      su: ["goldT", "SU requested", M(D.su), pl(D.suProposals, "proposal"), `${pl(D.suProposals, "proposal")} asked for ${M(D.su)} in total.`, [[0, -1]]],
      df: ["blueT", "DF recommended", M(D.df), pl(D.dfN), `DF recommended ${M(D.df)} for ${pl(D.dfN)}, ${pc(D.df, D.su)} of what was requested.`, [[1, -1], [0, 0]], 0],
      approved: ["tealT", "Approved", M(D.approved), `${num(D.approvedN)} of ${pl(D.projects)}`, `${num(D.approvedN)} of ${pl(D.projects)} ${are(D.approvedN)} approved, worth ${M(D.approved)}: ${pc(D.approved, D.df)} of what DF recommended.`, [[2, -1], [1, 0]], 1],
      released: ["cyanT", "Budget released", M(D.released), pl(D.releasedN), `${M(D.released)} is released on ${pl(D.releasedN)}` + (hasEarly ? `: ${M(D.releasedOnApproved)} on approved ones and ${M(D.releasedEarly)} before approval.` : ", all of it on approved ones."), [[3, -1], [2, 0]], 2],
      paid: ["violetT", "Payments made", M(D.paid), "", `${M(D.paid)} has been paid, ${pc(D.paid, D.released)} of what was released.`, [[4, -1], [3, 0]], 3],
      carry: ["soft", "Carry forward", M(D.carry), pl(D.carryN, "prior-FY project"), `${M(D.carry)} on ${pl(D.carryN)} comes from earlier years. It is never mixed with this year's budget.`, [[5, -1]]],
      pcd: ["ink", "PCDs received", num(D.pcd), `of ${pl(D.projects)}`, `PCDs are received for ${num(D.pcd)} of ${pl(D.projects)}. This counts projects, not budget.`, []],
      suCut: ["ink", "Not recommended by DF", M(D.suCut), pc(D.suCut, D.su) + " of SU", `${M(D.suCut)} of the request was not recommended by DF.`, [[0, 1]]],
      remaining: ["amberT", "Remaining CAPEX", M(D.remaining), pc(D.remaining, D.df, 1) + " of DF", `${M(D.remaining)} on ${pl(D.remainingN)} is recommended by DF and awaiting approval, ${pc(D.remaining, D.df, 1)} of DF.`, [[1, 1]]],
      budgeted: ["tealT", "Budgeted", M(D.budgeted), pl(D.budgetedN), `${num(D.budgetedN)} of the ${pl(D.approvedN, "approved project")} ${are(D.budgetedN)} budgeted, worth ${M(D.budgeted)}.`, [[2, -1]]],
      nonBudgeted: ["ink", "Non-budgeted", M(D.nonBudgeted), pl(D.nonBudgetedN), `${num(D.nonBudgetedN)} of the ${pl(D.approvedN, "approved project")} ${are(D.nonBudgetedN)} non-budgeted, worth ${M(D.nonBudgeted)}.`, [[2, -1]]],
      approvedNotReleased: ["amberT", "Approved, not yet released", M(D.approvedNotReleased), pc(D.approvedNotReleased, D.approved) + " of approved", `${M(D.approvedNotReleased)} is approved but not yet released; ${M(D.releasedOnApproved)} (${pc(D.releasedOnApproved, D.approved)}) has been.`, [[2, 1]]],
      unpaid: ["amberT", "Released, not yet paid", M(D.unpaid), pc(D.unpaid, D.released) + " of released", `${M(D.unpaid)} on ${pl(D.unpaidN)} is released but not yet paid, ${pc(D.unpaid, D.released)} of all that was released.`, [[3, 1], [3, 2]]],
      releasedEarly: ["ink", "Released before approval", M(D.releasedEarly), pl(D.releasedEarlyN), `${M(D.releasedEarly)} was released on ${pl(D.releasedEarlyN)} not approved yet, so it is not part of Approved.` + (earlyPaid >= .05 ? ` ${M(earlyPaid)} of it is paid.` : ""), [[3, 2]]] };
    const conv = { df: [pc(D.df, D.su), "of SU"], approved: [pc(D.approved, D.df), "of DF"], paid: [pc(D.paid, D.released), "of released"] };
    const fam = { su: ["suCut"], df: ["remaining"], approved: ["approvedNotReleased", "budgeted", "nonBudgeted"], released: ["releasedEarly", "unpaid"] };
    const ROW = { su: 0, suCut: 0, df: 1, remaining: 1, approved: 2, budgeted: 2, nonBudgeted: 2, approvedNotReleased: 2, released: 3, unpaid: 3, releasedEarly: 3, paid: 4, carry: 5, pcd: 6 };
    const HS = V.map((v) => v.k), verb = (k) => (k === "paid" ? "View payments" : k === "su" ? "View proposals" : k === "suCut" ? "View details" : "View projects");

    const el = document.createElement("div"); el.className = X; root.appendChild(el);
    const pid = `${X}-pool-${++serial}`, pool = document.createElement("div"), box = document.createElement("div");
    pool.className = `${X}-pool`; pool.id = pid; pool.setAttribute("aria-hidden", "true"); box.className = `${X}-in`; el.append(pool, box);
    let L = null, alive = true, rz = 0, wide = 0, fresh = true, focus = null, picked = null, cap, go, card, rows = [];

    /* ---------- layout ---------- */
    function layout() {
      const w = el.clientWidth;
      if (w < 880) { // phone: one picture of the row, then the figures as a list
        const s = clamp((w - 320) / 300, 0, 1), pierW = 5, dryW = Math.round(w * .165), pier = w - dryW, pitch = (pier - pierW - 8) / 5, R = Math.round(pitch * .42), Hi = Math.round(lerp(158, 210, s)), base = 24 + Hi, foot = 6;
        const vx = [0, 1, 2, 3, 4].map((i) => 5 + pitch * (i + .5)); vx.push(pier + dryW / 2 + 1);
        return rims({ ph: 1, W: w, H: base + foot + 32, R, wall: lerp(3, 4.5, s), foot, Hi, base, vx, pier, sc: (Hi - 12) / MAX, yFar: base - 8, yNear: base + foot + 24, free: 11, minH: 36, tb: [] });
      }
      const s = clamp((w - 1060) / 420, 0, 1.25), n = clamp((1060 - w) / 260, 0, 1), gut = 50 + (MAX >= 1e4 ? 10 : 0), dryW = Math.round(lerp(190, 240, s) - n * 28), pier = w - dryW, pitch = (pier - gut + lerp(14, 22, s)) / 5, R = Math.round(pitch * .405);
      const vx = [0, 1, 2, 3, 4].map((i) => Math.round(gut + R + i * pitch)); vx.push(Math.round(pier + 24 + R));
      const Hi = Math.round(222 + clamp((w - 1000) / 400, 0, 1) * 36), base = 170 + Hi, foot = 11;
      return seat(rims({ ph: 0, W: w, s, n, R, wall: lerp(7, 9, s), foot, gut, Hi, vx, pier, pitch, dryW, sc: (Hi - 14) / MAX, free: 18, minH: 58, tb: [] }), base);
    }
    // where the row stands: the words come first, then the tanks right under them
    function seat(l, base) { l.base = base; l.yFar = base - 13; l.yNear = base + l.foot + 40; l.H = l.yNear + 15; return l; }
    // a vessel is made to measure: a little taller than what stands in it, never shallower than a good bowl
    function rims(l) { l.rim = V.map((v, i) => Math.min(l.Hi, Math.max(l.minH, v.sum * l.sc + l.free))); return l; }

    /* ---------- the water: levels rise once, then each surface is a small damped wave the pointer can push ---------- */
    const S = V.map((v, i) => ({ h: [], c: v.a.map((a) => LIQ[a[2]]), a: 0, va: 0, b: 0, vb: 0, fill: reduced ? 1 : 0, ext: reduced ? 1 : 0, dim: [1, 1, 1], to: [1, 1, 1], r: 1, rTo: 1, ph: i * 1.7, pass: 0, rim: 0 }));
    let t0 = -1, last = 0, sun = reduced ? 1 : 0, px = .5, py = -1, tx = .5, ty = -1, pe = 0;
    const eo = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3), io3 = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    function step() {
      const now = performance.now(); if (reduced) { S.forEach((s) => { s.dim = s.to.slice(); s.r = s.rTo; }); return; } if (now - last < 3) return;
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (t0 < 0) t0 = now;
      const e = (now - t0) / 1000, q = 1 - Math.exp(-dt * 9);
      sun = io3((e - .1) / 1.3); px += (tx - px) * (1 - Math.exp(-dt * 5)); py = ty; pe *= Math.exp(-dt * 1.5);
      S.forEach((s, i) => {
        if (e < 2.4) { const d = i === 5 ? .35 : i * .17, f0 = s.fill; s.fill = eo((e - .12 - d) / .95); s.ext = io3((e - .30 - d) / .42); if (s.fill > 0 && s.fill < .9) s.va += Math.sin(e * 11 + i * 2) * 420 * dt * (s.fill - f0 > 0 ? 1 : 0); } else s.fill = s.ext = 1;
        for (let n = 0; n < 2; n++) { const h = dt / 2; s.va += (-62 * s.a - 2.1 * s.va) * h; s.a += s.va * h; s.vb += (-150 * s.b - 2.9 * s.vb) * h; s.b += s.vb * h; }
        s.a = clamp(s.a, -13, 13); s.b = clamp(s.b, -8, 8); for (let j = 0; j < 3; j++) s.dim[j] += (s.to[j] - s.dim[j]) * q; s.r += (s.rTo - s.r) * q;
      });
    }
    const lim = (i) => clamp((V[i].sum * L.sc) / 26, 0, 1) * (L.ph ? .42 : 1);        // a shallow level can only ripple
    const uni = {
      u_g0: () => { step(); return [L.W, L.H, L.base, L.foot]; }, u_g1: () => [L.R, L.wall, L.Hi, L.pier], u_g2: () => [L.yFar, L.yNear, sun, L.ph ? 1 : 0],
      u_g3: () => [px, py < 0 ? .75 : py, reduced ? 1 : 0, Math.min(1, pe)], u_grid: () => [L.ph ? 0 : MAJ * L.sc, L.ph ? 0 : (MAJ * L.sc) / 5, 0, 0],
    };
    V.forEach((v, i) => { const s = S[i], cum = (n) => v.a.slice(0, n).reduce((t, a) => t + a[0], 0);
      uni["u_v" + i] = () => [L.vx[i], L.rim[i], s.ext, i < 4 ? Math.min(v.pass, V[i + 1].sum) * L.sc * lerp(.0, 1, s.fill) : 0];
      uni["u_l" + i] = () => { const k = L.sc * s.fill; return [cum(1) * k, cum(2) * k, v.sum * k, L.tb[i] || 0]; };
      uni["u_s" + i] = () => { const m = lim(i); return [s.a * m, s.b * m, reduced ? 0 : (L.ph ? .3 : .45) * m, s.ph]; };
      uni["u_d" + i] = () => [s.dim[0], s.dim[1], s.dim[2], s.r]; });
    let gl = null;
    const still = () => { if (reduced && gl) gl.set("u_grid", uni.u_grid); };

    /* ---------- building the words ---------- */
    const div = (cls, html, st, to = box) => { const d = document.createElement("div"); d.className = cls; if (html) d.innerHTML = html; if (st) d.style.cssText = st; to.appendChild(d); return d; };
    const textW = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().width; };
    const anim = (n, dl) => { if (reduced || !fresh) return; n.classList.add("in"); n.style.animationDelay = dl + "s"; n.addEventListener("animationend", (e) => e.target === n && n.classList.remove("in")); };
    const T = (k) => `var(--${I[k][0]})`, drop = (t) => `<span class="drop" style="background:linear-gradient(135deg,${css(LIQ[t], .8)},${css(LIQ[t], 2)})"></span>`;
    function button(k, cls, html, st, dl, to = box) { const b = document.createElement("button"); b.type = "button"; b.className = "b " + cls; b.dataset.k = k; b.style.cssText = st; b.innerHTML = html; const i = I[k], c = conv[k];
      b.setAttribute("aria-label", `${i[1]}, ${k === "pcd" ? `${i[2]} ${i[3]}, a count, not budget` : [i[2], i[3], c && c.join(" ")].filter(Boolean).join(", ")}. ${verb(k)}.`); to.appendChild(b); anim(b, dl); return b; }
    const pegs = (w) => { const n = Math.max(1, D.projects | 0, D.pcd | 0), got = D.pcd | 0, per = clamp(Math.ceil(n / Math.max(1, Math.round((n * 5.2) / w)) / 10) * 10, 10, 60), pit = Math.min(6.4, w / (per + per / 10 - 1)), rh = 11; let a = "", b = "", r = 0;
      for (let i = 0; i < n; i++) { const c = i % per, x = ((c + Math.floor(c / 10)) * pit + 1).toFixed(1); r = Math.floor(i / per); const d = `M${x} ${r * rh}v7`; if (i < got) a += d; else b += d; }
      return `<svg class="pegs" aria-hidden="true" width="${w}" height="${(r + 1) * rh}"><path d="${b}" fill="none" stroke="#9DB4BC" stroke-width="1.6" stroke-linecap="round"/><path d="${a}" fill="none" stroke="#0C2230" stroke-width="2.2" stroke-linecap="round"/></svg>`; };
    // what is still waiting at a step, and what else it holds: [key, tint, words]; the first is the one that matters
    const PARTS = [
      [su - dfIn >= .05 && ["suCut", "pale", `Not recommended by DF, <b>${pc(D.suCut, D.su)}</b>&nbsp;of&nbsp;SU`]],
      [df - apIn >= .05 && ["remaining", "amber", `Remaining CAPEX, awaiting approval, <b>${pc(D.remaining, D.df, 1)}</b>&nbsp;of&nbsp;DF`]],
      [ap - relIn >= .05 && ["approvedNotReleased", "amber", "Approved, not yet released"], ["budgeted", null, `Budgeted, ${num(D.budgetedN)}`], ["nonBudgeted", null, `Non-budgeted, ${num(D.nonBudgetedN)}`]],
      [rel - paidIn >= .05 && ["unpaid", "amber", `Released, not yet paid, <b>${pc(D.unpaid, D.released)}</b>&nbsp;of&nbsp;released`]], [], []].map((p) => p.filter(Boolean));
    // released is two amounts that add up: on approved projects (with its share of approved), and before approval
    const onAp = `<b>${pc(D.releasedOnApproved, D.approved)}</b> of approved: <b>${M(D.releasedOnApproved)}</b>`, before = `plus <b>${M(D.releasedEarly)}</b> before approval`;

    function build() {
      const af = document.activeElement, keep = af && box.contains(af) && af.dataset ? af.dataset.k : null; L = layout(); wide = L.W; box.innerHTML = ""; rows = []; picked = null;
      el.className = X + (L.ph ? " ph" : ""); V.forEach((v, i) => { S[i].h = v.a.map((a) => a[0] * L.sc); S[i].rim = L.rim[i]; S[i].pass = v.pass * L.sc; });
      const b = div(X + "-bar", `<h2>${L.ph ? "This year's budget" : "FY 2026-27 budget"}</h2><div class="${X}-cap" aria-live="polite"></div>`); cap = b.lastChild;
      go = document.createElement("button"); go.type = "button"; go.className = X + "-go"; go.hidden = true; go.onclick = (e) => { e.stopPropagation(); openList(picked || focus); };
      if (L.ph) phone(b); else desk(b);
      fresh = false; if (!gl) gl = layer({ where: "#" + pid, name: "tanks", fragment: SCENE, uniforms: uni, scale: "device", budget: L.ph ? 620000 : 2300000, still: 9, fps: noCard() ? 15 : undefined, draw2d: (x, f) => { step(); plain(x, f, { L, S }); } });
      else still();
      if (keep) { const k = box.querySelector(`.b[data-k="${keep}"]`); k && k.focus({ preventScroll: true }); } setFocus(null, 1);
    }

    function desk(bar) {
      const { W: w, R, vx, rim, sc } = L; pool.style.top = "0"; bar.append(go); bar.style.right = w - L.pier + 14 + "px"; bar.firstChild.style.cssText = "flex:none;margin-right:26px"; bar.style.gap = "0"; go.style.marginLeft = "auto";
      cap.style.flex = "1"; const HY = 66, fs = lerp(32, 38, L.s) - L.n * 5, colW = (i) => (i < 4 ? L.pitch - 14 : i === 4 ? L.pier - vx[4] + R - 14 : w - vx[5] + R - 12), tight = (q, i) => { const room = colW(i) + 6; if (textW(q) > room) q.style.cssText += ";font-size:12px;letter-spacing:-.02em"; if (textW(q) > room) { q.style.whiteSpace = "normal"; q.style.maxWidth = room + "px"; } }, foot = [], mark = (i, b) => { foot[i] = Math.max(foot[i] || 0, b.offsetTop + b.offsetHeight); };
      // one line of figures, name over amount over share, all on the same height
      HS.forEach((k, i) => { const c = conv[k], sub = [I[k][3], c && `<b>${c[0]}</b> ${c[1]}`].filter(Boolean); if (k === "released") { sub.push(onAp); }
        const b2 = button(k, "h", `<span class="n">${I[k][1]}</span><span class="f" style="color:${T(k)}">${big(D[k])}</span>${sub.map((q) => `<span class="s">${q}</span>`).join("")}`, `left:${vx[i] - R}px;top:${HY}px`, .1 + i * .11);
        const f = b2.querySelector(".f"); f.style.fontSize = fs + "px"; const fw = textW(f); if (fw > colW(i)) f.style.fontSize = Math.max(18, Math.floor((fs * colW(i)) / fw)) + "px";
        b2.querySelectorAll(".s").forEach((q) => { tight(q, i); });
        const s = b2.querySelector(".s"); if (k === "carry" && s && textW(s) > colW(i)) s.textContent = pl(D.carryN); mark(i, b2); });
      if (hasEarly) { const e = button("releasedEarly", "k one", `<span class="w">${before}</span>`, `left:${vx[3] - R}px;top:${foot[3]}px`, .5), q = e.firstChild; q.style.whiteSpace = "nowrap"; tight(q, 3); box.querySelector('[data-k="released"]').classList.add("tall"); mark(3, e); }
      // under each figure, on the wall over the tank it speaks of: what is still waiting there
      const y0 = Math.max(foot[1], foot[2], foot[3] || 0, foot[4]) + 11, thin = V[0].a[1][0] * sc < 64 || R < 62;
      PARTS.forEach((p, i) => { let y = i ? y0 : foot[0] + 11; p.forEach(([k, t, words], n) => { const two = i === 2 && t === null, inside = i === 0 && !thin, b2 = button(k, "k" + (two ? " two" : ""), `<span class="v" style="color:${T(k)}">${t && !inside ? drop(t) : ""}${big(D[k])}</span><span class="w">${words}</span>`, `left:${vx[i] - R}px;top:${y}px;max-width:${colW(i)}px`, .5 + i * .1 + n * .05);
        if (inside) { b2.dataset.inside = "1"; b2.lastChild.style.whiteSpace = "nowrap"; b2.lastChild.innerHTML = `Not recommended<br>by DF, <b>${pc(D.suCut, D.su)}</b> of SU`; const sm = R < 73; if (sm) b2.lastChild.style.cssText += ";font-size:12px;letter-spacing:-.015em"; b2.style.left = vx[0] - R + L.wall + (R < 67 ? 6 : sm ? 12 : 17) + "px"; b2.style.maxWidth = "none"; return; } y += b2.offsetHeight + (two ? 0 : 5); mark(i, b2); }); });
      const pw = colW(4), pb = button("pcd", "k", `<span class="v">${num(D.pcd)} <span style="font-weight:560;font-size:14px;letter-spacing:-.01em">of ${pl(D.projects)}</span></span><span class="w">PCDs received, a count, not budget</span>${pegs(Math.min(pw - 6, 176))}`, `left:${vx[4] - R}px;top:${y0}px;max-width:${pw}px`, 1); pb.querySelector(".v").style.color = T("pcd"); mark(4, pb);
      const nt = div("k", `<span class="w">From earlier years, kept apart from this year's budget.</span>`, `position:absolute;left:${vx[5] - R}px;top:${y0 + 2}px;max-width:${colW(5)}px`); anim(nt, 1); mark(5, nt);
      // the row stands as high as the tallest column of words allows
      const kr = KV * R; seat(L, Math.ceil(Math.max(...foot.map((b, i) => b + rim[i] + kr + (i ? 13 : 11))))); L.tb = foot; const base = L.base;
      const ins = box.querySelector("[data-inside]"); if (ins) { const lo = V[0].a[0][0] * sc, hi = V[0].sum * sc; ins.style.top = Math.round(base - (lo + hi) / 2 + kr + 1 - ins.offsetHeight / 2) + "px"; }
      for (let m = 0; m * sc < rim[0] + 2; m += MAJ) div("t", num(m), `left:0;width:${L.gut - 9}px;text-align:right;top:${base - m * sc - 15}px${m ? "" : ";color:#0E303D"}`);
      el.style.height = pool.style.height = L.H + "px";
    }

    const capPh = () => `PKR million, one scale. ${drop("amber")}Amber is still waiting.`;
    function phone(bar) {
      const { W: w, H: h, vx, base, rim } = L; el.style.height = ""; cap.innerHTML = capPh(); const top = bar.offsetHeight + 4; pool.style.top = top + "px"; pool.style.height = h + "px";
      const pic = div("", "", `position:relative;height:${h}px;margin-top:4px`); const nm = ["SU", "DF", "Approved", "Released", "Paid", "Earlier"];
      HS.forEach((k, i) => { anim(div("tag nm", nm[i], `left:${vx[i] + [0, 0, -4, 4, 2, 0][i]}px;top:${base - rim[i] - KV * L.R - 18}px;color:${T(k)}`, pic), .1 + i * .1); });
      const row = (i, dry) => { const r = div("r" + (dry ? " dry" : ""), ""); r.dataset.i = i; rows.push(r); return r; };
      const TINT = { su: "gold", df: "blue", approved: "green", released: "aqua", paid: "violet", carry: "slate" };
      HS.forEach((k, i) => { const r = row(i, i === 5), c = conv[k], b2 = button(k, "h", `<span class="n">${drop(TINT[k])}${I[k][1]}</span><span class="f" style="color:${T(k)}">${big(D[k])}</span><span class="s">${[k === "carry" ? `${pl(D.carryN)} from earlier years` : I[k][3], c && `<b>${c[0]}</b> ${c[1]}`, k === "released" && onAp].filter(Boolean).join(" · ")}</span>`, "", .15 + i * .08, r);
        const f = b2.querySelector(".f"), room = w - 30 - Math.max(textW(b2.querySelector(".n")), 0) - 12, fw = textW(f); if (fw > room) f.style.fontSize = Math.floor((26 * room) / fw) + "px";
        const ps = PARTS[i].slice(); if (i === 3 && hasEarly) ps.push(["releasedEarly", null, ""]); if (!ps.length) return; if (i === 2 && ps.length > 2) ps.push(ps.shift());
        const short = { suCut: "Not recommended by DF", remaining: `Remaining CAPEX, awaiting approval, <b>${pc(D.remaining, D.df, 1)}</b>&nbsp;of&nbsp;DF`, approvedNotReleased: "Not yet released", unpaid: `Not yet paid, <b>${pc(D.unpaid, D.released)}</b>&nbsp;of&nbsp;released`, releasedEarly: `before approval, ${pl(D.releasedEarlyN)}` };
        const q = div("q", "", "", r); ps.forEach(([k2, t, words]) => { const b3 = button(k2, "k", `<span class="v" style="color:${T(k2)}">${t ? drop(t) : ""}${big(D[k2])}</span><span class="w">${short[k2] || words}</span>`, "", .3 + i * .08, q); if (i === 2) b3.style.flex = "1 1 auto"; }); });
      const pr = row(6), pb = button("pcd", "h", `<span class="n">PCDs received</span><span class="f">${num(D.pcd)}</span><span class="s">of ${pl(D.projects)} · a count, not budget</span>`, "", .7, pr); pb.insertAdjacentHTML("beforeend", pegs(w - 30));
      card = div(X + "-card", `<p></p><div></div>`); card.hidden = true; const x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "Close"; x.onclick = (e) => { e.stopPropagation(); pick(null); }; card.lastChild.append(go, x); go.hidden = false;
      pic.dataset.pic = "1";
    }

    /* ---------- reading one thing at a time ---------- */
    function setFocus(k, force) {
      if (k === focus && !force) return; focus = k; el.classList.toggle("focus", !!k); const F = k && I[k];
      box.querySelectorAll("[data-k]").forEach((n) => { const q = n.dataset.k; n.classList.toggle("on", q === k); n.classList.toggle("rel", !!k && q !== k && (k + q === "unpaidreleasedEarly" || (fam[k] || []).includes(q) || (fam[q] || []).includes(k))); });
      S.forEach((s, i) => { s.to = [0, 1, 2].map((j) => (!F || !F[5].length || F[5].some(([a, b]) => a === i && (b < 0 || b === j)) ? 1 : 0)); s.rTo = !F || !F[5].length || F[6] === i ? 1 : 0; });
      if (L.ph) { if (force) cap.innerHTML = capPh(); }
      else { cap.classList.toggle("on", !!k); cap.innerHTML = k ? F[4] : `PKR million, one scale: water height is the amount. <span style="white-space:nowrap">${drop("amber")}Amber is still waiting at that step.</span>`; go.hidden = !(k && picked); go.textContent = k ? verb(k) : ""; }
      if (gl) still();
    }
    const scroller = () => { let n = el.parentElement; while (n) { const o = getComputedStyle(n).overflowY; if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight + 1) return n; n = n.parentElement; } return document.scrollingElement; };
    // touch: the explanation opens a space of its own under the row, so it never covers a figure
    function pick(k) { picked = k; if (!L.ph) return setFocus(k, 1); const r = k ? rows[ROW[k]] : card.previousElementSibling, y = r ? r.getBoundingClientRect().top : 0; card.hidden = !k; if (k) { card.firstChild.textContent = I[k][4]; go.textContent = verb(k); rows[ROW[k]].after(card); } if (r) { const d = r.getBoundingClientRect().top - y, s = Math.abs(d) > 1 && scroller(); if (s) s.scrollTop += d; } setFocus(k); }

    /* ---------- pointer ---------- */
    let touch = false, lx = 0, ly = 0;
    function at(e) {
      const t = e.target.closest && e.target.closest("[data-k]"); let k = t ? t.dataset.k : null, i = -1, u = 0, g = -1; const r = pool.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = L.base - y;
      if (y > 0 && y < L.yNear) for (let n = 0; n < 6; n++) { if (Math.abs(x - L.vx[n]) < L.R + (L.ph ? 6 : 1) && h < L.rim[n] + 8) { i = n; u = (x - L.vx[n]) / L.R; } else if (n < 4 && x > L.vx[n] + L.R && x < L.vx[n + 1] - L.R && Math.abs(h - V[n].pass * L.sc + 5) < 18) g = n; }
      if (!k && i >= 0) { let q = 0; k = V[i].k; for (const a of V[i].a) { const z = a[0] * L.sc; if (h >= q && h < q + z) { k = a[1]; break; } q += z; } }
      if (!k && g >= 0) k = HS[g + 1]; return { x, y, i, u, h, k, g };
    }
    const push = (i, dx, dy, w = 1) => { const s = S[i]; if (!s || reduced) return; s.va += clamp(dx, -40, 40) * 2.6 * w; s.vb += clamp(dy, -30, 30) * -1.6 * w; };
    const mv = (e) => { if (e.pointerType === "touch") return; const p = at(e), dx = p.x - lx || 0, dy = p.y - ly || 0; lx = p.x; ly = p.y; tx = clamp(p.x / L.W, 0, 1); ty = clamp(p.y / L.H, 0, 1);
      if (p.y > L.yFar && p.y < L.yNear && p.x < L.pier) pe = Math.min(1, pe + Math.hypot(dx, dy) * .02);
      if (p.i >= 0) push(p.i, dx, dy); else if (p.g >= 0) { push(p.g, dx, dy, .4); push(p.g + 1, dx, dy, .4); } if (!L.ph) picked = null; setFocus(p.k || picked); el.style.cursor = p.k ? "pointer" : ""; };
    const lv = (e) => { if (e.pointerType !== "touch") { setFocus(picked); tx = .5; } }, dn = (e) => { touch = e.pointerType === "touch"; };
    const ck = (e) => { if (e.target.closest(`.${X}-go,.${X}-card`)) return; const p = at(e); if (!p.k) return pick(null); const i = ROW[p.k]; if (S[i]) S[i].vb += 90; if (touch && e.detail) pick(picked === p.k && L.ph ? null : p.k); else openList(p.k); };
    const fi = (e) => { const b = e.target.closest(".b"); if (b && !touch) { if (!L.ph) picked = null; setFocus(b.dataset.k); } }, fo = (e) => { if (!touch && !el.contains(e.relatedTarget)) setFocus(picked); }, kd = (e) => { touch = false; if (e.key === "Escape" && focus) pick(null); };
    [["pointermove", mv], ["pointerleave", lv], ["pointerdown", dn, true], ["click", ck], ["focusin", fi], ["focusout", fo], ["keydown", kd, true]].forEach((a) => el.addEventListener(...a));

    build();
    const again = () => { if (!rz) rz = requestAnimationFrame(() => { rz = 0; if (alive && el.clientWidth && el.clientWidth !== wide) build(); }); };
    const ro = new ResizeObserver(again); ro.observe(root);
    if (document.fonts && document.fonts.status === "loading") document.fonts.ready.then(() => { if (alive && el.clientWidth) build(); });
    return {
      setMode() { if (alive) build(); },
      destroy() { alive = false; cancelAnimationFrame(rz); ro.disconnect(); if (gl) gl.destroy(); el.remove(); },
    };
  },
};
