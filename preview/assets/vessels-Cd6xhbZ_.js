import{l as kt,G as Lt}from"./living-rDmKhUQK.js";const n="c-vessels",S=(r,t,_)=>r<t?t:r>_?_:r,de=(r,t,_)=>r+(t-r)*_,P={gold:[1,.845,.515],pale:[.845,.925,.94],blue:[.3,.575,.875],amber:[1,.7,.455],green:[.31,.735,.54],aqua:[.24,.775,.885],violet:[.655,.565,.905],slate:[.575,.67,.745]},fe=(r,t=1)=>`rgb(${r.map(_=>Math.round(255*Math.pow(_,t))).join(",")})`,J=r=>`vec3(${r.map(t=>t.toFixed(4)).join(",")})`,qe=.112,bt=r=>[0,1,2,3,4,5].map(r).join(""),Nt=Lt+`
uniform vec4 u_g0; uniform vec4 u_g1; uniform vec4 u_g2; uniform vec4 u_g3; uniform vec4 u_grid;
${bt(r=>`uniform vec4 u_v${r}; uniform vec4 u_l${r}; uniform vec4 u_s${r}; uniform vec4 u_d${r};`)}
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
vec3 C1(float i){ return i < .5 ? ${J(P.gold)} : i < 1.5 ? ${J(P.blue)} : i < 2.5 ? ${J(P.green)} : i < 3.5 ? ${J(P.aqua)} : i < 4.5 ? ${J(P.violet)} : ${J(P.slate)}; }
vec3 C2(float i){ return i < .5 ? ${J(P.pale)} : ${J(P.amber)}; }
const vec3 C3 = ${J(P.amber)};
float sq(float x){ return x * x; }
float aa(float d){ return clamp(d * u_dpr + .5, 0., 1.); }              // d in CSS px, > 0 inside
float ln(float d, float w){ return exp(-d * d / (w * w)); }
// a line in CSS px: never thinner than the picture can draw, only fainter (weak machines draw it smaller)
float lx(float d, float w){ float k = max(w, .72 / u_dpr); return exp(-d * d / (k * k)) * min(1., .35 + .65 * w / k); }
// the eye looks down a little: every circle is the same ellipse, so heights stay true to one scale
const float KV = ${qe.toFixed(3)};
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
  float id = 0., bd = 1e5; vec4 v; ${bt(r=>`v = u_v${r}; if (abs(p.x - v.x) < bd) { bd = abs(p.x - v.x); id = ${r}.; }`)}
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
    if (p.x < PIER + 1.) { ${[0,1,2,3,4].map(r=>`if (abs(p.x - u_v${r}.x - 40.) < R * 2.6) col = sunThrough(p, ${r}., col, wet);`).join(" ")} } else col = sunThrough(p, 5., col, wet);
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
  ${[0,1,2,3].map(r=>`if (p.x > u_v${r}.x + R - 1. && p.x < u_v${r+1}.x - R + 1.) col = rill(p, ${r}., col);`).join(`
  `)}
  col = tank(p, id, col);
  // a tank and what stands in it steps back while another is being read
  gl_FragColor = vec4(min(col, vec3(1.)) + dither(), 1.);
}`;function zt(r,t,_){const k=t.dpr,{L:p,S:T}=_;r.setTransform(k,0,0,k,0,0);const E=r.createLinearGradient(0,0,0,p.yFar);E.addColorStop(0,"#F6FAFA"),E.addColorStop(1,"#DDEFF1"),r.fillStyle=E,r.fillRect(0,0,p.W,p.yFar),r.fillStyle="#8FD3DA",r.fillRect(0,p.yFar,p.pier,p.yNear-p.yFar),r.fillStyle="#EFEDE6",r.fillRect(p.pier,p.yFar,p.W,p.yNear-p.yFar),r.fillStyle="#F7FAFA",r.fillRect(0,p.yNear,p.W,p.H),r.fillStyle="#FFFFFF",r.fillRect(p.pier-9,0,9,p.yNear);const v=()=>qe,U=p.R-p.wall,he=(c,I,h,B,M=U)=>{r.fillStyle=B,r.beginPath(),r.ellipse(c,p.base-I,M,M*v(),0,0,Math.PI),r.ellipse(c,p.base-h,M,M*v(),0,Math.PI,0,!0),r.closePath(),r.fill()};T.forEach((c,I)=>{const h=p.vx[I];he(h,-p.foot,c.rim,"rgba(255,255,255,.5)",p.R),he(h,-p.foot,0,fe(c.c[0],.8),p.R);let B=0;c.h.forEach((L,K)=>{L*c.fill<.2||(he(h,B,B+L*c.fill,fe(c.c[K],.9)),B+=L*c.fill)});const M=c.c[c.h.reduce((L,K,ie)=>K>.4?ie:L,0)];if(r.fillStyle=B>.4?fe(M,.34):"rgba(255,255,255,.5)",r.beginPath(),r.ellipse(h,p.base-B,U,U*v(),0,0,7),r.fill(),B>.4&&(r.strokeStyle=fe(M,2.6),r.lineWidth=1.6,r.beginPath(),r.ellipse(h,p.base-B,U,U*v(),0,0,Math.PI),r.stroke()),r.strokeStyle="rgba(50,110,118,.7)",r.lineWidth=1.2,r.beginPath(),r.ellipse(h,p.base-c.rim,p.R,p.R*v(c.rim),0,0,7),r.stroke(),r.beginPath(),r.moveTo(h-p.R,p.base-c.rim),r.lineTo(h-p.R,p.base+p.foot),r.moveTo(h+p.R,p.base-c.rim),r.lineTo(h+p.R,p.base+p.foot),r.stroke(),I<4&&c.pass>.4&&c.ext>.02){r.fillStyle=fe(c.c[0],.8);const L=h+p.R;r.fillRect(L,p.base-c.pass*c.fill,(p.vx[I+1]-p.R-L)*c.ext,Math.min(9,c.pass))}})}const ge="'Noon Punct','Schibsted Grotesk',var(--sans,Inter),sans-serif",_t=`
.${n}{position:relative;overflow:hidden;color:var(--ink);font-family:var(--sans,Inter,system-ui,sans-serif);touch-action:pan-y;font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;background:linear-gradient(180deg,#F5FAFA,#DFF0F2 64%,#F6FAFA 82%)}
.${n} [hidden]{display:none!important}
.${n}-pool{position:absolute;left:0;top:0;right:0;pointer-events:none;isolation:isolate}
.${n}-in{position:absolute;inset:0}
.${n}-bar{position:absolute;left:0;right:0;top:0;padding:17px 26px 0 24px;display:flex;align-items:flex-start;gap:28px;pointer-events:none}
.${n}-bar h2{font:700 23px/1.3 ${ge};margin:0;letter-spacing:-.024em;white-space:nowrap;flex:1}
.${n}-cap{font-size:13.5px;line-height:1.45;color:var(--soft);min-height:40px;padding:6px 16px 0 0;text-wrap:pretty}
.${n}-cap.on{color:var(--ink);font-weight:500}
.${n}-go{pointer-events:auto;flex:none;min-height:44px;border-radius:999px;border:0;background:#0A5E9E;color:#fff;font:600 14px var(--sans,Inter,sans-serif);padding:0 20px;cursor:pointer;white-space:nowrap;box-shadow:0 8px 18px -10px rgba(10,94,158,.7),inset 0 1px 0 rgba(255,255,255,.25)}
.${n} .b{position:absolute;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px;isolation:isolate;touch-action:pan-y;transition:opacity .3s ease}
.${n} .b::before{content:"";position:absolute;inset:-7px -10px;border-radius:12px;background:rgba(255,255,255,.0);transition:background .25s ease,box-shadow .25s ease;z-index:-1}
.${n} .b.tall::before{bottom:-26px}
.${n} .k::before{right:-5px}
.${n} .b.on::before{background:rgba(255,255,255,.72);box-shadow:0 0 0 1px rgba(14,133,151,.20),0 10px 24px -16px rgba(10,60,90,.45)}
.${n} .b:focus-visible,.${n}-go:focus-visible,.${n}-card .x:focus-visible{outline:2px solid #0A5E9E;outline-offset:5px}
.${n}-go:focus-visible,.${n}-card .x:focus-visible{outline-offset:2px}
.${n}.focus .b:not(.on):not(.rel){opacity:.8}
.${n} .n{display:block;font-size:13px;line-height:17px;font-weight:600;color:var(--soft);white-space:nowrap}
.${n} .f{display:block;font:680 36px/1.12 ${ge};letter-spacing:-.032em;white-space:nowrap}
.${n} .f i{font-style:normal;font-weight:480;font-size:.62em;letter-spacing:0;margin-left:.06em}
.${n} .s{display:block;font-size:12.5px;line-height:17px;color:var(--muted);white-space:nowrap}
.${n} .k.one{padding:0}.${n} .k.one::before{inset:-1px -8px}.${n} .k.one .w{color:var(--muted);line-height:17px}
.${n} .s b,.${n} .k b{font-weight:650;color:var(--soft)}
.${n} .k .v{display:block;font:680 19px/24px ${ge};letter-spacing:-.022em;white-space:nowrap}
.${n} .k .v i{font-style:normal;font-weight:480;font-size:.72em;letter-spacing:0;margin-left:.05em}
.${n} .k .w{display:block;font-size:12.5px;line-height:16.5px;color:var(--soft);text-wrap:pretty}
.${n} .k.two{display:flex;align-items:baseline;gap:7px}
.${n} .k.two .w{white-space:nowrap}
.${n} .k.two::before{inset:0 -8px}
.${n} .k.two .v{font-size:14.5px;line-height:19px;font-weight:660}
.${n} .drop{display:inline-block;width:11px;height:11px;border-radius:2px 50% 50% 50%;transform:rotate(45deg);margin:0 9px 0 2px;vertical-align:.06em;box-shadow:inset 1px 1px 1.5px rgba(255,255,255,.75),inset -1px -1px 2px rgba(0,30,40,.22),0 0 0 .75px rgba(10,50,70,.42),0 1px 2px rgba(10,60,80,.30)}
.${n}-cap .drop{margin:0 7px 0 3px;width:10px;height:10px}
.${n} .k.two .drop{width:9px;height:9px;margin:0 2px 0 3px;align-self:center;flex:none}
.${n} .t{position:absolute;font:550 12px/14px ${ge};color:#4A6572;white-space:nowrap}
.${n} .rule{position:absolute;width:1px;background:linear-gradient(180deg,rgba(14,80,95,.20),rgba(14,80,95,.05))}
.${n} svg.pegs{display:block;margin-top:7px;overflow:visible}
@keyframes ${n}-in{from{opacity:0;transform:translateY(8px)}}
.${n} .in{animation:${n}-in .7s cubic-bezier(.2,.7,.2,1) backwards}
.${n}.ph{padding-bottom:6px;background:linear-gradient(180deg,#F7FBFB,#F3F9FA)}
.${n}.ph .${n}-in{position:static}
.${n}.ph .${n}-bar{position:relative;display:block;padding:16px 16px 0}
.${n}.ph .${n}-bar h2{font-size:20px}
.${n}.ph .${n}-cap{font-size:13px;line-height:18px;margin-top:3px;min-height:0;padding:0}
.${n} .tag{position:absolute;text-align:center;transform:translateX(-50%);white-space:nowrap;font:660 12.5px/15px ${ge};letter-spacing:-.02em;pointer-events:none}
.${n} .tag.nm{font:600 12px/14px ${ge};letter-spacing:-.03em;color:var(--soft)}
.${n} .r{position:relative;margin:0 14px;padding:5px 0 5px;border-top:1px solid rgba(14,80,95,.13)}
.${n} .r.dry{margin:0;padding:5px 14px 5px;background:linear-gradient(180deg,#F4F0E7,#FAF8F3)}
.${n} .r .b{position:relative;display:block;width:100%;min-height:44px}
.${n} .r .b::before{inset:-3px -7px}
.${n} .r .h .n{font-size:14.5px;line-height:20px;color:var(--ink)}
.${n} .r .h .s{line-height:18px}
.${n} .r .h .f{position:absolute;right:0;top:3px;font-size:26px;line-height:34px}
.${n} .r .q{display:flex;align-items:flex-start;gap:8px}
.${n} .r .q .b{flex:1 1 0;width:auto;padding-top:3px}
.${n} .r .k .v{font-size:16.5px;line-height:21px}
.${n} .r .k .v .drop{width:9px;height:9px;margin-right:7px}
.${n} .r .k .w{font-size:12.5px;line-height:16px}
.${n}-card{margin:2px 14px 12px;background:#fff;border:1px solid rgba(14,133,151,.24);border-radius:14px;padding:13px 14px;font-size:14px;line-height:1.45;box-shadow:0 14px 28px -20px rgba(10,60,90,.5)}
.${n}-card p{margin:0 0 11px}.${n}-card div{display:flex;gap:8px}
.${n}-card .x{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(12,34,48,.18);background:none;color:var(--soft);font:600 14px var(--sans,Inter,sans-serif);cursor:pointer}
@media (prefers-reduced-motion:reduce){.${n} *{transition:none!important;animation:none!important}}
@media (forced-colors:active){.${n} .drop{forced-color-adjust:none}}
@media print{.${n} .in{animation:none}}
`;let Tt=0,Ce=null;const Mt=()=>{if(Ce===null)try{const r=document.createElement("canvas"),t=r.getContext("webgl",{failIfMajorPerformanceCaveat:!0}),_=t&&t.getExtension("WEBGL_debug_renderer_info"),k=_?String(t.getParameter(_.UNMASKED_RENDERER_WEBGL)):"";Ce=!t||/swiftshader|llvmpipe|software|basic render/i.test(k);const p=t&&t.getExtension("WEBGL_lose_context");p&&p.loseContext()}catch{Ce=!1}return Ce},Yt={name:"Tanks",idea:"Five glass tanks of the same width in a sunlit pool: the height of the liquid is the budget, and what moves on crosses to the next at the height it has.",mount(r,{D:t,mode:_,reduced:k,openList:p}){if(!document.getElementById(n+"-css")){const e=document.createElement("style");e.id=n+"-css",e.textContent=_t,document.head.appendChild(e)}const T=e=>Math.max(0,+e||0),E=e=>(+e||0).toLocaleString("en-US"),v=(e,o="project")=>`${E(e)} ${o}${+e==1?"":"s"}`,U=e=>+e==1?"is":"are",he=e=>(+e||0).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1}),c=e=>he(e)+"M",I=e=>he(e)+"<i>M</i>",h=(e,o,i=0)=>{const l=o>0?e/o*100:0;return(i===0&&l>0&&l<1?"<1":i===0&&l>99&&l<100?"99":l.toFixed(i))+"%"},B=e=>e[1]==="A"||e[1]==="C",M=T(t.su),L=T(t.df),K=T(t.approved),ie=T(t.released),Pe=T(t.paid),Je=T(t.carry),Be=T(t.releasedEarly),Oe=Math.min(Be,(t.P||[]).reduce((e,o)=>B(o)?e:e+T(o[6]),0)),be=Math.min(Pe,Math.max(0,ie-T(t.unpaid))),Ze=S(Be-Oe,0,ie-be),Re=Math.min(L,M),Ee=Math.min(K,L),Ae=Math.min(T(t.releasedOnApproved),K),je=Be>=.05,ye=Math.max(M,L,K,ie,Pe,Je,1),Ie=(()=>{const e=Math.pow(10,Math.floor(Math.log10(ye))-1);return[1,2,5,10,20,50].map(o=>o*e).find(o=>ye/o<=3.9)})(),N=[{k:"su",a:[[Re,"su","gold"],[M-Re,"suCut","pale"]],pass:Re},{k:"df",a:[[Ee,"df","blue"],[L-Ee,"remaining","amber"]],pass:Ee},{k:"approved",a:[[Ae,"approved","green"],[K-Ae,"approvedNotReleased","amber"]],pass:Ae},{k:"released",a:[[be,"released","aqua"],[ie-be-Ze,"unpaid","amber"],[Ze,"releasedEarly","amber"]],pass:be},{k:"paid",a:[[Pe,"paid","violet"]],pass:0},{k:"carry",a:[[Je,"carry","slate"]],pass:0}];N.forEach(e=>{e.sum=e.a.reduce((o,i)=>o+i[0],0)});const Z={su:["goldT","SU requested",c(t.su),v(t.suProposals,"proposal"),`${v(t.suProposals,"proposal")} asked for ${c(t.su)} in total.`,[[0,-1]]],df:["blueT","DF recommended",c(t.df),v(t.dfN),`DF recommended ${c(t.df)} for ${v(t.dfN)}, ${h(t.df,t.su)} of what was requested.`,[[1,-1],[0,0]],0],approved:["tealT","Approved",c(t.approved),`${E(t.approvedN)} of ${v(t.projects)}`,`${E(t.approvedN)} of ${v(t.projects)} ${U(t.approvedN)} approved, worth ${c(t.approved)}: ${h(t.approved,t.df)} of what DF recommended.`,[[2,-1],[1,0]],1],released:["cyanT","Budget released",c(t.released),v(t.releasedN),`${c(t.released)} is released on ${v(t.releasedN)}`+(je?`: ${c(t.releasedOnApproved)} on approved ones and ${c(t.releasedEarly)} before approval.`:", all of it on approved ones."),[[3,-1],[2,0]],2],paid:["violetT","Payments made",c(t.paid),"",`${c(t.paid)} has been paid, ${h(t.paid,t.released)} of what was released.`,[[4,-1],[3,0]],3],carry:["soft","Carry forward",c(t.carry),v(t.carryN,"prior-FY project"),`${c(t.carry)} on ${v(t.carryN)} comes from earlier years. It is never mixed with this year's budget.`,[[5,-1]]],pcd:["ink","PCDs received",E(t.pcd),`of ${v(t.projects)}`,`PCDs are received for ${E(t.pcd)} of ${v(t.projects)}. This counts projects, not budget.`,[]],suCut:["ink","Not recommended by DF",c(t.suCut),h(t.suCut,t.su)+" of SU",`${c(t.suCut)} of the request was not recommended by DF.`,[[0,1]]],remaining:["amberT","Remaining CAPEX",c(t.remaining),h(t.remaining,t.df,1)+" of DF",`${c(t.remaining)} on ${v(t.remainingN)} is recommended by DF and awaiting approval, ${h(t.remaining,t.df,1)} of DF.`,[[1,1]]],budgeted:["tealT","Budgeted",c(t.budgeted),v(t.budgetedN),`${E(t.budgetedN)} of the ${v(t.approvedN,"approved project")} ${U(t.budgetedN)} budgeted, worth ${c(t.budgeted)}.`,[[2,-1]]],nonBudgeted:["ink","Non-budgeted",c(t.nonBudgeted),v(t.nonBudgetedN),`${E(t.nonBudgetedN)} of the ${v(t.approvedN,"approved project")} ${U(t.nonBudgetedN)} non-budgeted, worth ${c(t.nonBudgeted)}.`,[[2,-1]]],approvedNotReleased:["amberT","Approved, not yet released",c(t.approvedNotReleased),h(t.approvedNotReleased,t.approved)+" of approved",`${c(t.approvedNotReleased)} is approved but not yet released; ${c(t.releasedOnApproved)} (${h(t.releasedOnApproved,t.approved)}) has been.`,[[2,1]]],unpaid:["amberT","Released, not yet paid",c(t.unpaid),h(t.unpaid,t.released)+" of released",`${c(t.unpaid)} on ${v(t.unpaidN)} is released but not yet paid, ${h(t.unpaid,t.released)} of all that was released.`,[[3,1],[3,2]]],releasedEarly:["ink","Released before approval",c(t.releasedEarly),v(t.releasedEarlyN),`${c(t.releasedEarly)} was released on ${v(t.releasedEarlyN)} not approved yet, so it is not part of Approved.`+(Oe>=.05?` ${c(Oe)} of it is paid.`:""),[[3,2]]]},He={df:[h(t.df,t.su),"of SU"],approved:[h(t.approved,t.df),"of DF"],paid:[h(t.paid,t.released),"of released"]},De={su:["suCut"],df:["remaining"],approved:["approvedNotReleased","budgeted","nonBudgeted"],released:["releasedEarly","unpaid"]},Ye={su:0,suCut:0,df:1,remaining:1,approved:2,budgeted:2,nonBudgeted:2,approvedNotReleased:2,released:3,unpaid:3,releasedEarly:3,paid:4,carry:5,pcd:6},Fe=N.map(e=>e.k),We=e=>e==="paid"?"View payments":e==="su"?"View proposals":e==="suCut"?"View details":"View projects",A=document.createElement("div");A.className=n,r.appendChild(A);const et=`${n}-pool-${++Tt}`,Q=document.createElement("div"),H=document.createElement("div");Q.className=`${n}-pool`,Q.id=et,Q.setAttribute("aria-hidden","true"),H.className=`${n}-in`,A.append(Q,H);let s=null,Se=!0,ke=0,tt=0,ot=!0,Le=null,Y=null,xe,C,re,Ne=[];function yt(){const e=A.clientWidth;if(e<880){const F=S((e-320)/300,0,1),G=5,$=Math.round(e*.165),y=e-$,q=(y-G-8)/5,ee=Math.round(q*.42),X=Math.round(de(158,210,F)),j=24+X,d=6,m=[0,1,2,3,4].map(R=>5+q*(R+.5));return m.push(y+$/2+1),nt({ph:1,W:e,H:j+d+32,R:ee,wall:de(3,4.5,F),foot:d,Hi:X,base:j,vx:m,pier:y,sc:(X-12)/ye,yFar:j-8,yNear:j+d+24,free:11,minH:36,tb:[]})}const o=S((e-1060)/420,0,1.25),i=S((1060-e)/260,0,1),l=50+(ye>=1e4?10:0),a=Math.round(de(190,240,o)-i*28),g=e-a,f=(g-l+de(14,22,o))/5,x=Math.round(f*.405),b=[0,1,2,3,4].map(F=>Math.round(l+x+F*f));b.push(Math.round(g+24+x));const w=Math.round(222+S((e-1e3)/400,0,1)*36),u=170+w;return at(nt({ph:0,W:e,s:o,n:i,R:x,wall:de(7,9,o),foot:11,gut:l,Hi:w,vx:b,pier:g,pitch:f,dryW:a,sc:(w-14)/ye,free:18,minH:58,tb:[]}),u)}function at(e,o){return e.base=o,e.yFar=o-13,e.yNear=o+e.foot+40,e.H=e.yNear+15,e}function nt(e){return e.rim=N.map((o,i)=>Math.min(e.Hi,Math.max(e.minH,o.sum*e.sc+e.free))),e}const O=N.map((e,o)=>({h:[],c:e.a.map(i=>P[i[2]]),a:0,va:0,b:0,vb:0,fill:k?1:0,ext:k?1:0,dim:[1,1,1],to:[1,1,1],r:1,rTo:1,ph:o*1.7,pass:0,rim:0}));let Ve=-1,ze=0,it=k?1:0,Ue=.5,Ke=-1,Qe=.5,rt=-1,_e=0;const wt=e=>1-Math.pow(1-S(e,0,1),3),st=e=>(e=S(e,0,1),e*e*(3-2*e));function lt(){const e=performance.now();if(k){O.forEach(a=>{a.dim=a.to.slice(),a.r=a.rTo});return}if(e-ze<3)return;const o=ze?Math.min(.05,(e-ze)/1e3):0;ze=e,Ve<0&&(Ve=e);const i=(e-Ve)/1e3,l=1-Math.exp(-o*9);it=st((i-.1)/1.3),Ue+=(Qe-Ue)*(1-Math.exp(-o*5)),Ke=rt,_e*=Math.exp(-o*1.5),O.forEach((a,g)=>{if(i<2.4){const f=g===5?.35:g*.17,x=a.fill;a.fill=wt((i-.12-f)/.95),a.ext=st((i-.3-f)/.42),a.fill>0&&a.fill<.9&&(a.va+=Math.sin(i*11+g*2)*420*o*(a.fill-x>0?1:0))}else a.fill=a.ext=1;for(let f=0;f<2;f++){const x=o/2;a.va+=(-62*a.a-2.1*a.va)*x,a.a+=a.va*x,a.vb+=(-150*a.b-2.9*a.vb)*x,a.b+=a.vb*x}a.a=S(a.a,-13,13),a.b=S(a.b,-8,8);for(let f=0;f<3;f++)a.dim[f]+=(a.to[f]-a.dim[f])*l;a.r+=(a.rTo-a.r)*l})}const $t=e=>S(N[e].sum*s.sc/26,0,1)*(s.ph?.42:1),me={u_g0:()=>(lt(),[s.W,s.H,s.base,s.foot]),u_g1:()=>[s.R,s.wall,s.Hi,s.pier],u_g2:()=>[s.yFar,s.yNear,it,s.ph?1:0],u_g3:()=>[Ue,Ke<0?.75:Ke,k?1:0,Math.min(1,_e)],u_grid:()=>[s.ph?0:Ie*s.sc,s.ph?0:Ie*s.sc/5,0,0]};N.forEach((e,o)=>{const i=O[o],l=a=>e.a.slice(0,a).reduce((g,f)=>g+f[0],0);me["u_v"+o]=()=>[s.vx[o],s.rim[o],i.ext,o<4?Math.min(e.pass,N[o+1].sum)*s.sc*de(0,1,i.fill):0],me["u_l"+o]=()=>{const a=s.sc*i.fill;return[l(1)*a,l(2)*a,e.sum*a,s.tb[o]||0]},me["u_s"+o]=()=>{const a=$t(o);return[i.a*a,i.b*a,k?0:(s.ph?.3:.45)*a,i.ph]},me["u_d"+o]=()=>[i.dim[0],i.dim[1],i.dim[2],i.r]});let se=null;const ct=()=>{k&&se&&se.set("u_grid",me.u_grid)},D=(e,o,i,l=H)=>{const a=document.createElement("div");return a.className=e,o&&(a.innerHTML=o),i&&(a.style.cssText=i),l.appendChild(a),a},ue=e=>{const o=document.createRange();return o.selectNodeContents(e),o.getBoundingClientRect().width},Ge=(e,o)=>{k||!ot||(e.classList.add("in"),e.style.animationDelay=o+"s",e.addEventListener("animationend",i=>i.target===e&&e.classList.remove("in")))},ve=e=>`var(--${Z[e][0]})`,we=e=>`<span class="drop" style="background:linear-gradient(135deg,${fe(P[e],.8)},${fe(P[e],2)})"></span>`;function le(e,o,i,l,a,g=H){const f=document.createElement("button");f.type="button",f.className="b "+o,f.dataset.k=e,f.style.cssText=l,f.innerHTML=i;const x=Z[e],b=He[e];return f.setAttribute("aria-label",`${x[1]}, ${e==="pcd"?`${x[2]} ${x[3]}, a count, not budget`:[x[2],x[3],b&&b.join(" ")].filter(Boolean).join(", ")}. ${We(e)}.`),g.appendChild(f),Ge(f,a),f}const pt=e=>{const o=Math.max(1,t.projects|0,t.pcd|0),i=t.pcd|0,l=S(Math.ceil(o/Math.max(1,Math.round(o*5.2/e))/10)*10,10,60),a=Math.min(6.4,e/(l+l/10-1)),g=11;let f="",x="",b=0;for(let w=0;w<o;w++){const u=w%l,z=((u+Math.floor(u/10))*a+1).toFixed(1);b=Math.floor(w/l);const F=`M${z} ${b*g}v7`;w<i?f+=F:x+=F}return`<svg class="pegs" aria-hidden="true" width="${e}" height="${(b+1)*g}"><path d="${x}" fill="none" stroke="#9DB4BC" stroke-width="1.6" stroke-linecap="round"/><path d="${f}" fill="none" stroke="#0C2230" stroke-width="2.2" stroke-linecap="round"/></svg>`},dt=[[M-Re>=.05&&["suCut","pale",`Not recommended by DF, <b>${h(t.suCut,t.su)}</b>&nbsp;of&nbsp;SU`]],[L-Ee>=.05&&["remaining","amber",`Remaining CAPEX, awaiting approval, <b>${h(t.remaining,t.df,1)}</b>&nbsp;of&nbsp;DF`]],[K-Ae>=.05&&["approvedNotReleased","amber","Approved, not yet released"],["budgeted",null,`Budgeted, ${E(t.budgetedN)}`],["nonBudgeted",null,`Non-budgeted, ${E(t.nonBudgetedN)}`]],[ie-be>=.05&&["unpaid","amber",`Released, not yet paid, <b>${h(t.unpaid,t.released)}</b>&nbsp;of&nbsp;released`]],[],[]].map(e=>e.filter(Boolean)),ft=`<b>${h(t.releasedOnApproved,t.approved)}</b> of approved: <b>${c(t.releasedOnApproved)}</b>`,Rt=`plus <b>${c(t.releasedEarly)}</b> before approval`;function Te(){const e=document.activeElement,o=e&&H.contains(e)&&e.dataset?e.dataset.k:null;s=yt(),tt=s.W,H.innerHTML="",Ne=[],Y=null,A.className=n+(s.ph?" ph":""),N.forEach((l,a)=>{O[a].h=l.a.map(g=>g[0]*s.sc),O[a].rim=s.rim[a],O[a].pass=l.pass*s.sc});const i=D(n+"-bar",`<h2>${s.ph?"This year's budget":"FY 2026-27 budget"}</h2><div class="${n}-cap" aria-live="polite"></div>`);if(xe=i.lastChild,C=document.createElement("button"),C.type="button",C.className=n+"-go",C.hidden=!0,C.onclick=l=>{l.stopPropagation(),p(Y||Le)},s.ph?At(i):Et(i),ot=!1,se?ct():se=kt({where:"#"+et,name:"tanks",fragment:Nt,uniforms:me,scale:"device",budget:s.ph?62e4:23e5,still:9,fps:Mt()?15:void 0,draw2d:(l,a)=>{lt(),zt(l,a,{L:s,S:O})}}),o){const l=H.querySelector(`.b[data-k="${o}"]`);l&&l.focus({preventScroll:!0})}ce(null,1)}function Et(e){const{W:o,R:i,vx:l,rim:a,sc:g}=s;Q.style.top="0",e.append(C),e.style.right=o-s.pier+14+"px",e.firstChild.style.cssText="flex:none;margin-right:26px",e.style.gap="0",C.style.marginLeft="auto",xe.style.flex="1";const f=66,x=de(32,38,s.s)-s.n*5,b=d=>d<4?s.pitch-14:d===4?s.pier-l[4]+i-14:o-l[5]+i-12,w=(d,m)=>{const R=b(m)+6;ue(d)>R&&(d.style.cssText+=";font-size:12px;letter-spacing:-.02em"),ue(d)>R&&(d.style.whiteSpace="normal",d.style.maxWidth=R+"px")},u=[],z=(d,m)=>{u[d]=Math.max(u[d]||0,m.offsetTop+m.offsetHeight)};if(Fe.forEach((d,m)=>{const R=He[d],te=[Z[d][3],R&&`<b>${R[0]}</b> ${R[1]}`].filter(Boolean);d==="released"&&te.push(ft);const W=le(d,"h",`<span class="n">${Z[d][1]}</span><span class="f" style="color:${ve(d)}">${I(t[d])}</span>${te.map(ae=>`<span class="s">${ae}</span>`).join("")}`,`left:${l[m]-i}px;top:${f}px`,.1+m*.11),V=W.querySelector(".f");V.style.fontSize=x+"px";const pe=ue(V);pe>b(m)&&(V.style.fontSize=Math.max(18,Math.floor(x*b(m)/pe))+"px"),W.querySelectorAll(".s").forEach(ae=>{w(ae,m)});const oe=W.querySelector(".s");d==="carry"&&oe&&ue(oe)>b(m)&&(oe.textContent=v(t.carryN)),z(m,W)}),je){const d=le("releasedEarly","k one",`<span class="w">${Rt}</span>`,`left:${l[3]-i}px;top:${u[3]}px`,.5),m=d.firstChild;m.style.whiteSpace="nowrap",w(m,3),H.querySelector('[data-k="released"]').classList.add("tall"),z(3,d)}const F=Math.max(u[1],u[2],u[3]||0,u[4])+11,G=N[0].a[1][0]*g<64||i<62;dt.forEach((d,m)=>{let R=m?F:u[0]+11;d.forEach(([te,W,V],pe)=>{const oe=m===2&&W===null,ae=m===0&&!G,ne=le(te,"k"+(oe?" two":""),`<span class="v" style="color:${ve(te)}">${W&&!ae?we(W):""}${I(t[te])}</span><span class="w">${V}</span>`,`left:${l[m]-i}px;top:${R}px;max-width:${b(m)}px`,.5+m*.1+pe*.05);if(ae){ne.dataset.inside="1",ne.lastChild.style.whiteSpace="nowrap",ne.lastChild.innerHTML=`Not recommended<br>by DF, <b>${h(t.suCut,t.su)}</b> of SU`;const gt=i<73;gt&&(ne.lastChild.style.cssText+=";font-size:12px;letter-spacing:-.015em"),ne.style.left=l[0]-i+s.wall+(i<67?6:gt?12:17)+"px",ne.style.maxWidth="none";return}R+=ne.offsetHeight+(oe?0:5),z(m,ne)})});const $=b(4),y=le("pcd","k",`<span class="v">${E(t.pcd)} <span style="font-weight:560;font-size:14px;letter-spacing:-.01em">of ${v(t.projects)}</span></span><span class="w">PCDs received, a count, not budget</span>${pt(Math.min($-6,176))}`,`left:${l[4]-i}px;top:${F}px;max-width:${$}px`,1);y.querySelector(".v").style.color=ve("pcd"),z(4,y);const q=D("k",`<span class="w">From earlier years, kept apart from this year's budget.</span>`,`position:absolute;left:${l[5]-i}px;top:${F+2}px;max-width:${b(5)}px`);Ge(q,1),z(5,q);const ee=qe*i;at(s,Math.ceil(Math.max(...u.map((d,m)=>d+a[m]+ee+(m?13:11))))),s.tb=u;const X=s.base,j=H.querySelector("[data-inside]");if(j){const d=N[0].a[0][0]*g,m=N[0].sum*g;j.style.top=Math.round(X-(d+m)/2+ee+1-j.offsetHeight/2)+"px"}for(let d=0;d*g<a[0]+2;d+=Ie)D("t",E(d),`left:0;width:${s.gut-9}px;text-align:right;top:${X-d*g-15}px${d?"":";color:#0E303D"}`);A.style.height=Q.style.height=s.H+"px"}const ht=()=>`PKR million, one scale. ${we("amber")}Amber is still waiting.`;function At(e){const{W:o,H:i,vx:l,base:a,rim:g}=s;A.style.height="",xe.innerHTML=ht();const f=e.offsetHeight+4;Q.style.top=f+"px",Q.style.height=i+"px";const x=D("","",`position:relative;height:${i}px;margin-top:4px`),b=["SU","DF","Approved","Released","Paid","Earlier"];Fe.forEach(($,y)=>{Ge(D("tag nm",b[y],`left:${l[y]+[0,0,-4,4,2,0][y]}px;top:${a-g[y]-qe*s.R-18}px;color:${ve($)}`,x),.1+y*.1)});const w=($,y)=>{const q=D("r"+(y?" dry":""),"");return q.dataset.i=$,Ne.push(q),q},u={su:"gold",df:"blue",approved:"green",released:"aqua",paid:"violet",carry:"slate"};Fe.forEach(($,y)=>{const q=w(y,y===5),ee=He[$],X=le($,"h",`<span class="n">${we(u[$])}${Z[$][1]}</span><span class="f" style="color:${ve($)}">${I(t[$])}</span><span class="s">${[$==="carry"?`${v(t.carryN)} from earlier years`:Z[$][3],ee&&`<b>${ee[0]}</b> ${ee[1]}`,$==="released"&&ft].filter(Boolean).join(" · ")}</span>`,"",.15+y*.08,q),j=X.querySelector(".f"),d=o-30-Math.max(ue(X.querySelector(".n")),0)-12,m=ue(j);m>d&&(j.style.fontSize=Math.floor(26*d/m)+"px");const R=dt[y].slice();if(y===3&&je&&R.push(["releasedEarly",null,""]),!R.length)return;y===2&&R.length>2&&R.push(R.shift());const te={suCut:"Not recommended by DF",remaining:`Remaining CAPEX, awaiting approval, <b>${h(t.remaining,t.df,1)}</b>&nbsp;of&nbsp;DF`,approvedNotReleased:"Not yet released",unpaid:`Not yet paid, <b>${h(t.unpaid,t.released)}</b>&nbsp;of&nbsp;released`,releasedEarly:`before approval, ${v(t.releasedEarlyN)}`},W=D("q","","",q);R.forEach(([V,pe,oe])=>{const ae=le(V,"k",`<span class="v" style="color:${ve(V)}">${pe?we(pe):""}${I(t[V])}</span><span class="w">${te[V]||oe}</span>`,"",.3+y*.08,W);y===2&&(ae.style.flex="1 1 auto")})});const z=w(6);le("pcd","h",`<span class="n">PCDs received</span><span class="f">${E(t.pcd)}</span><span class="s">of ${v(t.projects)} · a count, not budget</span>`,"",.7,z).insertAdjacentHTML("beforeend",pt(o-30)),re=D(n+"-card","<p></p><div></div>"),re.hidden=!0;const G=document.createElement("button");G.type="button",G.className="x",G.textContent="Close",G.onclick=$=>{$.stopPropagation(),Me(null)},re.lastChild.append(C,G),C.hidden=!1,x.dataset.pic="1"}function ce(e,o){if(e===Le&&!o)return;Le=e,A.classList.toggle("focus",!!e);const i=e&&Z[e];H.querySelectorAll("[data-k]").forEach(l=>{const a=l.dataset.k;l.classList.toggle("on",a===e),l.classList.toggle("rel",!!e&&a!==e&&(e+a==="unpaidreleasedEarly"||(De[e]||[]).includes(a)||(De[a]||[]).includes(e)))}),O.forEach((l,a)=>{l.to=[0,1,2].map(g=>!i||!i[5].length||i[5].some(([f,x])=>f===a&&(x<0||x===g))?1:0),l.rTo=!i||!i[5].length||i[6]===a?1:0}),s.ph?o&&(xe.innerHTML=ht()):(xe.classList.toggle("on",!!e),xe.innerHTML=e?i[4]:`PKR million, one scale: water height is the amount. <span style="white-space:nowrap">${we("amber")}Amber is still waiting at that step.</span>`,C.hidden=!(e&&Y),C.textContent=e?We(e):""),se&&ct()}const Ft=()=>{let e=A.parentElement;for(;e;){const o=getComputedStyle(e).overflowY;if((o==="auto"||o==="scroll")&&e.scrollHeight>e.clientHeight+1)return e;e=e.parentElement}return document.scrollingElement};function Me(e){if(Y=e,!s.ph)return ce(e,1);const o=e?Ne[Ye[e]]:re.previousElementSibling,i=o?o.getBoundingClientRect().top:0;if(re.hidden=!e,e&&(re.firstChild.textContent=Z[e][4],C.textContent=We(e),Ne[Ye[e]].after(re)),o){const l=o.getBoundingClientRect().top-i,a=Math.abs(l)>1&&Ft();a&&(a.scrollTop+=l)}ce(e)}let $e=!1,xt=0,mt=0;function ut(e){const o=e.target.closest&&e.target.closest("[data-k]");let i=o?o.dataset.k:null,l=-1,a=0,g=-1;const f=Q.getBoundingClientRect(),x=e.clientX-f.left,b=e.clientY-f.top,w=s.base-b;if(b>0&&b<s.yNear)for(let u=0;u<6;u++)Math.abs(x-s.vx[u])<s.R+(s.ph?6:1)&&w<s.rim[u]+8?(l=u,a=(x-s.vx[u])/s.R):u<4&&x>s.vx[u]+s.R&&x<s.vx[u+1]-s.R&&Math.abs(w-N[u].pass*s.sc+5)<18&&(g=u);if(!i&&l>=0){let u=0;i=N[l].k;for(const z of N[l].a){const F=z[0]*s.sc;if(w>=u&&w<u+F){i=z[1];break}u+=F}}return!i&&g>=0&&(i=Fe[g+1]),{x,y:b,i:l,u:a,h:w,k:i,g}}const Xe=(e,o,i,l=1)=>{const a=O[e];!a||k||(a.va+=S(o,-40,40)*2.6*l,a.vb+=S(i,-30,30)*-1.6*l)};[["pointermove",e=>{if(e.pointerType==="touch")return;const o=ut(e),i=o.x-xt||0,l=o.y-mt||0;xt=o.x,mt=o.y,Qe=S(o.x/s.W,0,1),rt=S(o.y/s.H,0,1),o.y>s.yFar&&o.y<s.yNear&&o.x<s.pier&&(_e=Math.min(1,_e+Math.hypot(i,l)*.02)),o.i>=0?Xe(o.i,i,l):o.g>=0&&(Xe(o.g,i,l,.4),Xe(o.g+1,i,l,.4)),s.ph||(Y=null),ce(o.k||Y),A.style.cursor=o.k?"pointer":""}],["pointerleave",e=>{e.pointerType!=="touch"&&(ce(Y),Qe=.5)}],["pointerdown",e=>{$e=e.pointerType==="touch"},!0],["click",e=>{if(e.target.closest(`.${n}-go,.${n}-card`))return;const o=ut(e);if(!o.k)return Me(null);const i=Ye[o.k];O[i]&&(O[i].vb+=90),$e&&e.detail?Me(Y===o.k&&s.ph?null:o.k):p(o.k)}],["focusin",e=>{const o=e.target.closest(".b");o&&!$e&&(s.ph||(Y=null),ce(o.dataset.k))}],["focusout",e=>{!$e&&!A.contains(e.relatedTarget)&&ce(Y)}],["keydown",e=>{$e=!1,e.key==="Escape"&&Le&&Me(null)},!0]].forEach(e=>A.addEventListener(...e)),Te();const St=()=>{ke||(ke=requestAnimationFrame(()=>{ke=0,Se&&A.clientWidth&&A.clientWidth!==tt&&Te()}))},vt=new ResizeObserver(St);return vt.observe(r),document.fonts&&document.fonts.status==="loading"&&document.fonts.ready.then(()=>{Se&&A.clientWidth&&Te()}),{setMode(){Se&&Te()},destroy(){Se=!1,cancelAnimationFrame(ke),vt.disconnect(),se&&se.destroy(),A.remove()}}}};export{Yt as default};
