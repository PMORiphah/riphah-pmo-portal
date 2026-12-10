import{a as Qt,c as Jt,l as Zt,e as te,G as ee,b as Rt}from"./kit2-yL_mJ0tA.js";import{ae as qt}from"./index-CqNK_SCb.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const vt=12,rt=12,ht=6,at=6,ot="cubic-bezier(.22,1,.36,1)",ae="cubic-bezier(.65,0,.35,1)",oe=Array.from({length:vt},(z,e)=>`CARD(u_c${e})`).join(" "),re=Array.from({length:ht},(z,e)=>`RAIN(u_rn${e})`).join(" "),ne=Array.from({length:ht},(z,e)=>`RAINB(u_rn${e})`).join(" "),ie=Array.from({length:rt},(z,e)=>`PAD(u_p${e})`).join(" "),At=(z,e)=>(z?`#define PHONE 1
`:"")+(e?`#define APP 1
`:"")+ee+`
const vec3 BASE = vec3(.019, .027, .058);   // #05070F night glass
const vec3 SLATE = vec3(.033, .045, .085);  // #080B16 the sidebar's glass
const vec3 AMB  = vec3(1., .62, .30);       // sodium street lights
const vec3 WARM = vec3(1., .84, .64);       // lit windows
const vec3 TEAL = vec3(.34, .80, .90);      // signage, wet reflections
const vec3 RED  = vec3(1., .28, .33);       // tail lights
uniform vec4 u_org; uniform float u_skip; uniform float u_wok;
uniform vec4 u_dA; uniform vec4 u_dB;       // drift (css px): grid 90 xy, grid 160 xy | grid 260 xy, fog xy (/1000)
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_free;
uniform vec4 u_hero; uniform vec4 u_win;
${Array.from({length:vt},(M,v)=>`uniform vec4 u_c${v};`).join("")}
${Array.from({length:rt},(M,v)=>`uniform vec4 u_p${v};`).join("")}
${Array.from({length:ht},(M,v)=>`uniform vec4 u_rn${v};`).join("")}
uniform vec4 u_arc;    // the pre-cleared arc: centre x, y, radius, half width (css)
uniform vec4 u_arcX;   // x from, x to, reveal 0..1, on
uniform vec4 u_m;      // x moment seconds (9 = done), y city glow, z scroll thinning, w gust
uniform vec4 u_drop;   // sliding drop: x (<0 none), head y, start y, head alpha
uniform vec4 u_sdrop;  // sidebar drop (unused since round 3: the sidebar's drops are vector art)
uniform vec4 u_foc;    // long-pressed / hovered card (css rect)
uniform vec4 u_m2;     // x focus strength, y lane offset, z clock (s), w wipe active
uniform vec4 u_sw;     // a passing car's light: band centre x (css), strength, warm 0 / cyan 1, width
uniform vec4 u_wk;     // 1 / (map w * cell), 1 / (map h * cell)
uniform sampler2D u_wipe;

vec4 h42(vec2 p){ vec4 p4 = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); p4 += dot(p4, p4.wzxy + 33.33);
  return fract((p4.xxyz + p4.yzzw) * p4.zywx); }
float hexd(vec2 v){ v = abs(v); return max(v.x * .866 + v.y * .5, v.y); }
vec3 pal(float h){ return h < .42 ? AMB : h < .68 ? WARM : h < .93 ? TEAL : RED; }
float sq(float x){ return x * x; }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
float inR(vec2 p, vec4 r){ return r.z > 1. && p.x >= r.x && p.x < r.x + r.z && p.y >= r.y && p.y < r.y + r.w ? 1. : 0.; }
float fbmF(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { s += a * vn(p); p = m * p; a *= .5; } return s / .875; }

float PX = 1.;       // one internal pixel, in css px
#define BREATHR .16
#define BREATHA0 .38
#define BREATHA1 .92
#ifdef PHONE
#define VEILV .085
#define VEIL0 .5
#define VEIL1 2.2
#define VEILW .16
#else
#define VEILV .105
#define VEIL0 .6
#define VEIL1 1.75
#define VEILW .11
#endif
float SMALLW = 0.;   // a short window (the Projects strip): no giant discs in it
float GY0 = 0., GYK = 1. / 900., GYE = 9.;   // window-relative height: yy = GY0 + GYK * y; the city ends at GYE
float PMG = 1.;      // the text pads' mask at this pixel
float SWP = 0.;      // the passing light at this pixel (drops glint as it crosses)
float yOf(vec2 p){ return GY0 + GYK * p.y; }

// one grid of out-of-focus lights: a 6-blade aperture disc per occupied cell, a clean edge on clear glass, spread into
// a wider soft disc with a scattered halo when fogged. Discs stay within .15 cell of their centre and the halo ends by
// .8 cell, so the 2 x 2 nearest cells are all a pixel can see.
vec3 grid(vec2 q, float S, vec2 off, float dens, float blur, float g, float band){
  vec2 p = (q + off) / S; vec2 id = floor(p - .5);
  vec3 acc = vec3(0.);
  for (int j = 0; j <= 1; j++) for (int i = 0; i <= 1; i++) {
    vec2 cid = id + vec2(float(i), float(j));
    vec4 h = h42(cid + g * 37.1);
    float dn = dens;
    float yc = yOf(vec2(0., (cid.y + .5) * S - off.y));
    if (band > 0.) dn = smoothstep(.70, .98, yc) * (1. - smoothstep(GYE, GYE + .14, yc)) * band;   // a band follows the cell's height
    else if (yc > GYE + .12) continue;   // below a phone's art band: no disc at all
    if (h.x > dn) continue;
    vec4 k = fract(h.wzyx * 7.13 + .37);
    // depth of field: the higher a light sits in the window, the further away and the softer it is
    float bl = band > 0. ? max(blur, .45 * (1. - smoothstep(.80, .97, yc))) : max(blur, .85 * (1. - smoothstep(.62, .96, yc)));
    vec2 v = (p - (cid + .5 + (h.yz - .5) * .16)) * S;
    // a photographic spread of sizes: mostly small lights, a few large discs
    float sz = k.x * k.x;
    // breath: each light's slow twinkle (one sine, 8-33 s); about half of them also swell and dim with it, as the rain
    // beyond the glass thickens and thins
#ifdef PHONE
    float tws = sin(6.2831853 * (k.y + u_m2.z * (.05 + .08 * k.z)));
#else
    float tws = sin(6.2831853 * (k.y + u_m2.z * (.03 + .05 * k.z)));
#endif
    float brt = .5 + .5 * tws;
    float brk = step(.45, fract(k.z * 5.3 + k.w));
    float r = (.05 + .22 * sz) * S * (1. + BREATHR * brk * (brt - .5));
    float rb = r * (1. + .28 * bl);
    float d = mix(length(v), hexd(v), .10 * (1. - bl) * sz);
    float soft = max(mix(.16, .62, bl) * rb * (1. - .35 * sz), PX * 1.1);
    float a = 1. - smoothstep(rb - soft, rb + soft * .45, d);
    // a soft core: brightest a little inside the edge on the large discs, a soft point on the small ones
    float core = mix(.70 + .30 * exp(-d * d / (rb * rb * .35)), .82 + .18 * smoothstep(.1, .9, d / rb), sz);
    float halo = (.35 + .65 * bl) * exp(-d * d / (rb * rb * 1.6)) * (1. - smoothstep(.27 * S, .41 * S, d));
    if (a + halo < .003) continue;
    // the faint ring of a real lens, on the largest discs only
    float rim = smoothstep(.6, .9, k.x) * smoothstep(rb * .72, rb - soft * .4, d) * a * (1. - bl) * .5;
#ifdef PHONE
    float tw = .68 + .32 * tws;
#else
    float tw = .80 + .20 * tws;
#endif
    vec3 pc = pal(h.w);
    float amp = (.32 + .68 * k.w * k.w) * tw * mix(1.15, .48, sz) * mix(1., .72, bl) * mix(1., BREATHA0 + BREATHA1 * brt, brk);
    acc += (pc * (a * core * (1. + .45 * rim) + halo * .30) + vec3(.55, .6, .7) * rim * .05) * amp;
  }
  return acc;
}
vec3 bokeh(vec2 q, float blur, float dk){
  vec3 b = vec3(0.);
#ifdef APP
  b += grid(q, 150., u_dA.zw, .34 + dk, max(blur, .6), 1., 0.) * .40;
#else
  // the city itself, low in the window: a dense band of small lights
  b += grid(q, 30., u_dA.xy * .6 + vec2(0., 7.), 0., blur, 3., .78) * 1.12;
#ifdef PHONE
  b += grid(q, 22., u_dA.xy * .4 + vec2(11., 3.), 0., blur, 4., .55) * .8;
#else
  b += grid(q, 84., u_dA.xy, .24 + dk, blur, 0., 0.) * .74;
#endif
  if (SMALLW < .5) b += grid(q, 176., u_dA.zw, .36 + dk, blur, 1., 0.) * .56;
#endif
  return b;
}
// the city glow low on the window: sodium haze on the low cloud (its strength = the share of projects approved)
vec3 glow(vec2 q){
  float yy = yOf(q);
  float sky = .62 + .5 * vn(vec2(q.x * .0031 + 3.7 + u_m2.z * .011, 1.3 + u_m2.z * .007));
  float cut = 1. - smoothstep(GYE + .05, GYE + .45, yy);
  vec3 c = mix(AMB, RED, .26) * (.25 * exp(-sq((yy - 1.05) / .34)) + .045 * exp(-sq((yy - .7) / .3))) * sky
    + TEAL * .05 * exp(-sq((yy - .80) / .20)) * (1.25 - sky)
    + vec3(.006, .011, .028) * exp(-sq((yy - .42) / .6));
  return c * cut * u_m.y;
}
// the far city: windows and street lights, and two lanes of slow traffic; sharp where the glass is clear
vec3 cityPts(vec2 q, float blur){
#ifdef APP
  return vec3(0.);
#else
  float yy = yOf(q);
  if (yy < .66 || yy > GYE + .1 || blur > .7) return vec3(0.);
  vec3 c = vec3(0.);
  float S = 17.;
  vec2 p = q / S + vec2(u_dB.x * .002, 0.); vec2 id = floor(p), f = fract(p) - .5;
  vec4 h = h42(id + 311.);
  float sh = 1. - smoothstep(.22, .7, blur);
  if (h.x < smoothstep(.66, .98, yy) * .5) {
    vec2 o = (h.yz - .5) * .5; float d = length((f - o) * S);
    float r = .9 + 1.2 * h.w + PX * .6;
    float tw = .72 + .28 * sin(6.2831853 * (h.z + u_m2.z * (.04 + .1 * h.y)));
    vec3 pc = h.w < .55 ? WARM : pal(fract(h.y * 3.1));
    c += pc * exp(-d * d / (r * r)) * .85 * tw * sh;
  }
  // traffic: headlights drifting one way, tail lights the other, in two thin lanes
  for (int k = 0; k < 2; k++) {
    float dir = k == 0 ? 1. : -1., y0 = k == 0 ? 0. : 5.;
    float dy = (yy - .96) / GYK - y0;
    float lx = q.x + dir * u_m2.y; float cell = floor(lx / 58.), fx = lx - cell * 58.;
    vec4 hc = h42(vec2(cell, float(k) * 7.3) + 5.1);
    if (hc.x < .5 && abs(dy) < 8.) {
      float cx = 12. + 30. * hc.y; float so = mix(.5, 4.5, blur) + PX * .5;
      vec3 lc = k == 0 ? WARM : RED;
      float e = exp(-(sq(fx - cx) + sq(dy)) / (1.2 + so * so)) + exp(-(sq(fx - cx - 4.) + sq(dy)) / (1.2 + so * so));
      c += lc * e * mix(.75, .12, blur);
    }
  }
  return c * (1. - smoothstep(GYE, GYE + .1, yy));
#endif
}

// ── water on the glass ──
// a drop: the nearest one wins (DM = coverage, DV = local coords, DR = radius, DQ = where the lens looks)
float DM = 0., DR = 1.; vec2 DV = vec2(0.), DQ = vec2(0.);
void drop(vec2 q, vec2 c, float r, float vis){
  if (vis < .01) return;
  // never cut by the window's frame: a drop keeps clear of the rounded edge
  float ei = max(u_hero.z > 1. ? -sdR(c, u_hero, 18.) : -1e4, u_win.z > 1. ? -sdR(c, u_win, 14.) : -1e4);
  vis *= smoothstep(r + 3., r + 10., ei);
  if (vis < .01) return;
  vec2 v = (q - c) / r; v.y = v.y * .95 - .05;   // a drop sags: a touch fuller at the bottom
  float d = length(v);
  if (d >= 1.2) return;
  float aa = 1.15 * PX / r;
  float m = (1. - smoothstep(1. - aa, 1. + aa * .35, d)) * vis;
  if (m <= DM) return;
  DM = m; DV = v; DR = r;
  // the lens: an inverted, magnified piece of the city above and behind it
  DQ = r * PX < 2.5 ? q : vec2(c.x - v.x * r * 7., (.93 - GY0) / GYK - v.y * r * 7.);
}
float wipeR(vec2 p){ return u_wok > .5 ? texture2D(u_wipe, p * u_wk.xy).r : 0.; }
float arcD(vec2 p){ return abs(length(p - u_arc.xy) - u_arc.z) - u_arc.w; }
float arcAlong(vec2 p){
  float a = smoothstep(u_arcX.x - 70., u_arcX.x + 10., p.x) * (1. - smoothstep(u_arcX.y - 10., u_arcX.y + 70., p.x));
  float front = mix(u_arcX.x - 90., u_arcX.y + 90., u_arcX.z);
  return a * (1. - smoothstep(front - 70., front, p.x));
}
// rivulets: drops that ran down the glass. One per 64 px column at most: a thin wavy line of clear glass with a drop at
// its head. Each column renews every 36 s: the drop runs down at <= 28 px/s, the line stays clear, then condenses back.
vec4 rivulet(vec2 q, out vec3 head){
  head = vec3(-1.);
  float W = 96.; float cx = floor(q.x / W);
  vec4 h = h42(vec2(cx, 91.7));
  float T = u_m2.z + h.z * 36., ep = floor(T / 36.), age = T - ep * 36.;
  vec4 e = h42(vec2(cx, ep) + 17.3);
  if (e.x > .46) return vec4(0.);
  float top = u_org.y - 20. + e.y * 200.;
  float len = 30. + 120. * e.z * e.z, v = 12. + 10. * e.w;
  float run = min(len, age * v);
  float x0 = (cx + .22 + .56 * e.w) * W;
  if (abs(q.x - x0) > 14.) return vec4(0.);   // the path wanders <= 4.3 px and its head drop is <= 4.4 px: nothing to draw here
  float yy = clamp(q.y, top, top + run);
  float xs = x0 + 3. * sin(yy * .034 + e.z * 6.) + 1.3 * sin(yy * .107 + e.y * 9.);
  float hx = x0 + 3. * sin((top + run) * .034 + e.z * 6.) + 1.3 * sin((top + run) * .107 + e.y * 9.);
  float fade = 1. - smoothstep(22., 34., age);
  head = vec3(hx, top + run + 2., (run < len ? 4.2 : 3.2 + 1.2 * e.y) * smoothstep(0., .5, age) * (1. - smoothstep(33., 36., age)));
  if (q.y < top - 6. || q.y > top + run + 1. || abs(q.x - xs) > 9.) return vec4(0.);
  // the path it cleared: a channel through the fog, widest near the drop, with a few beads left behind in it
  float w = (u_org.z < 720. ? 1.4 : 2.0) + 2.2 * smoothstep(top, top + len, q.y);
  float line = (1. - smoothstep(w * .2, w * 1.9 + PX * 1.5, abs(q.x - xs))) * smoothstep(top - 4., top + 18., q.y);
  // the water's two edges bend the city's light into thin bright lines
  float rim = exp(-sq((abs(q.x - xs) - w * 1.25) / (.55 + PX * .8))) * smoothstep(top - 2., top + 22., q.y) * (.55 + .45 * smoothstep(top, top + len, q.y));
  float bs = 13. + 5. * e.y; float bi = floor((q.y - top) / bs); vec4 hb = h42(vec2(cx * 3.1 + bi, ep));
  if (hb.x < .55 && bi >= 1.) { float by = top + (bi + .3 + .4 * hb.y) * bs; if (by < top + run - 6.) {
    float bx = x0 + 3. * sin(by * .034 + e.z * 6.) + 1.3 * sin(by * .107 + e.y * 9.) + (hb.z - .5) * 2.;
    drop(q, vec2(bx, by), 1.1 + 1.4 * hb.w, fade * PMG * (u_org.z < 720. ? .8 : 1.)); } }
  return vec4(line * fade, xs, rim * fade, fade);
}
float trail(vec2 q, vec4 D){
  if (D.x < 0. || q.y < D.z - 4. || q.y > D.y + 2.) return 0.;
  float xs = D.x + 2.6 * sin(q.y * .043 + 1.7) + 1.2 * sin(q.y * .13);
  float ag = (D.y - q.y) / 24.;
  // a thin, part-cleared path (a full clearing read as a black tear in the fog)
  float w = 1.1 + .8 * exp(-ag);
  return .42 * exp(-ag / 2.4) * (1. - smoothstep(w * .2, w * 2.2 + PX * 1.5, abs(q.x - xs))) * smoothstep(D.z - 4., D.z + 4., q.y);
}
vec2 dropHead(vec4 D){ float y = D.y; return vec2(D.x + 2.6 * sin(y * .043 + 1.7) + 1.2 * sin(y * .13), y); }
// condensation drops: a static field that slowly renews (each drop lives ~70 s, fading in and out over seconds)
void dropField(vec2 q, float k){
  if (k < .01) return;
  { vec2 cid = floor(q / 22.); vec4 h0 = h42(cid + 21.7);
    float T = u_m2.z + h0.y * 70., ep = floor(T / 70.), age = T - ep * 70.;
    vec4 h = h42(cid + ep * 13.1 + 4.2);
    if (h.x < .46) { vec2 c = (cid + .5 + (h.yz - .5) * .5) * 22.; float r = .9 + 2.6 * h.w * h.w;
      drop(q, c, r, k * smoothstep(0., 4., age) * (1. - smoothstep(64., 70., age)) * (1. - smoothstep(.1, .3, wipeR(c)))); } }
  { vec2 cid = floor(q / 62.); vec4 h0 = h42(cid + 71.3);
    float T = u_m2.z + h0.y * 90., ep = floor(T / 90.), age = T - ep * 90.;
    vec4 h = h42(cid + ep * 9.7 + 8.8);
    if (h.x < .28) { vec2 c = (cid + .5 + (h.yz - .5) * .34) * 62.; float r = 3.4 + 5.2 * pow(h.w, 1.6);
      drop(q, c, r, k * smoothstep(0., 5., age) * (1. - smoothstep(82., 90., age)) * (1. - smoothstep(.1, .3, wipeR(c)))); } }
}

#define RAIN(R) if (R.z >= 0.) { float d_ = length(q - R.xy); rainC = max(rainC, exp(-R.z / 2.3) * (1. - smoothstep(R.w * 1.5, R.w * 2.7, d_ + wn * 7.))); }
#define RAINB(R) if (R.z >= 0.) { float d_ = length(q - R.xy); if (R.z < .42) ring += .16 * exp(-sq((d_ - R.w * (.8 + R.z * 9.)) / (.9 + PX))) * (1. - R.z / .42);   drop(q, R.xy + vec2(0., min(R.z, 30.) * .16), R.w, smoothstep(0., .06, R.z) * (1. - smoothstep(20., 28., R.z)) * pm); }
#define CARD(R) if (R.z > 1.) { dm = min(dm, sdR(q, R, 14.)); }
#define PAD(R) if (R.z > 1.) { vec2 c_ = R.xy + .5 * R.zw; vec2 hb_ = .5 * R.zw + 8.; float rr_ = min(hb_.y, 26.); pm = min(pm, smoothstep(0., 44., sdBox(q - c_, hb_ - rr_) - rr_)); }

void main(){
  PX = 1. / max(u_dpr, .1);
  vec2 q = u_org.xy + vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) * PX;
  GYK = 1. / u_org.w;
  if ((u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 18.) < -2.) || (u_skip > 1.5 && u_win.z > 1. && sdR(q, u_win, 14.) < -2.)) { gl_FragColor = vec4(BASE + glow(q) + dither(), 1.); return; }
  float dm = 1e4;
  ${oe}
  if (dm < -3.) { gl_FragColor = vec4(BASE, 1.); return; }
  float tm = u_m.x;
  float side = inR(q, u_side);
  float inHero = u_hero.z > 1. && sdR(q, u_hero, 18.) < 0. ? 1. : 0.;
  float inWin = u_win.z > 1. && sdR(q, u_win, 14.) < 0. ? 1. : 0.;
  float glass = max(inHero, inWin);
  float pm = 1.;
  ${ie}
  PMG = pm;
  if (inHero > .5) {
    // the phone's header stacks the figures under an art band: the city lives in that band only
    float hh = u_org.z < 720. ? min(u_hero.w, 150.) : u_hero.w;
    GY0 = .45 - .6 * u_hero.y / hh; GYK = .6 / hh; GYE = u_org.z < 720. ? 1.04 : 9.;
  } else if (inWin > .5) { GY0 = .5 - .55 * u_win.y / u_win.w; GYK = .55 / u_win.w; SMALLW = u_win.w < 130. ? 1. : 0.; }
  float wn = vn(q * .085) - .5;

  // the wipe map: R = clearance (decays), G = the stroke's profile (static: streaks and the droplet line)
  float Rw = 0., Gw = 0.;
  if (u_wok > .5) { vec4 t = texture2D(u_wipe, q * u_wk.xy); Rw = t.r; Gw = t.a; }
  float fresh = Gw > .01 ? clamp(Rw / Gw, 0., 1.) : 0.;

  // condensation: one fbm, thicker low on the glass; it breathes: slow waves of mist roll across the glass
  vec2 fq = q * .0042 + u_dB.zw + u_m.w * vec2(.9 * sin(q.y * .006 + 1.), .6 * cos(q.x * .005));
  float fb = fbmF(fq);
  float breathW = .5 + .5 * sin(u_m2.z * .42 + fq.x * 3.1 - fq.y * 1.7 + fb * 2.2);
  float fogF = .50 + .46 * smoothstep(.2, .8, fb) + .10 * (breathW - .5);
  fogF = clamp(fogF * mix(.88, 1.1, q.y / u_org.w), 0., 1.);
  float breath = 1.;
  if (tm < 1.3 && u_hero.z > 1.) { float e = smoothstep(.3, 1.25, tm); float front = mix(u_hero.y + u_hero.w + 40., u_hero.y - 80., e);
    breath = smoothstep(front - 26. + wn * 40., front + 60. + wn * 40., q.y); fogF *= breath; }

  float clearW = smoothstep(.10, .30, Rw + wn * .1);
  float regrow = clearW * sq(1. - fresh) * .38;
  float streak = Gw > .02 ? pow(abs(sin(Gw * 30. + wn * 2.4)), 14.) * smoothstep(.12, .4, Gw) * (1. - smoothstep(.72, .96, Gw)) * fresh : 0.;
  float arcC = 0., wedge = 0.;
  if (glass > .5 && u_arcX.w > .5) {
    float dd = arcD(q), al = arcAlong(q);
    arcC = (1. - smoothstep(-16., 4., dd + wn * 16.)) * al;
    if (u_arcX.z > .001 && u_arcX.z < .999) { float fr = mix(u_arcX.x - 90., u_arcX.y + 90., u_arcX.z);
      wedge = exp(-sq((q.x - fr + 30.) / 26.)) * (1. - smoothstep(-6., 20., dd)); }
    streak = max(streak, pow(abs(sin(dd * .62 + wn * 3.)), 12.) * exp(-sq((dd + 5.) / 8.)) * al * .9);
  }
  float clearT = 0.;
  float ring = 0.;
  vec3 rh = vec3(-1.); vec4 rv = vec4(0.);
#ifndef APP
  clearT = trail(q, u_drop);
  float rainC = 0.;
  ${re}
  clearT = max(clearT, rainC);
  if (glass > .5 && SMALLW < .5) { rv = rivulet(q, rh); clearT = max(clearT, rv.x * (u_org.z < 720. ? .38 : .5)); }
#endif
  float clearAll = max(max(clearW, arcC), clearT);
  float fog = fogF * (1. - clearAll) + fogF * regrow;
  if (glass > .5) fog = max(fog, (1. - clearAll) * ((u_org.z < 720. ? .68 : .70) + .26 * smoothstep(.2, .8, fb)) * breath);
  // the phone's art band: a hand has wiped a wide stripe across the city (the figures below sit on the fog)
  if (inHero > .5 && u_org.z < 720.) { float yb = yOf(q); fog *= 1. - .55 * smoothstep(.66, .80, yb + wn * .06) * (1. - smoothstep(.98, 1.07, yb + wn * .06)); }
  fog = max(fog, streak * .55 * max(fogF, .6));
  float halo = dm > 0. ? 1. - smoothstep(6., 18., dm) : 0.;
  if (u_m2.x > .001) { float df = sdR(q, u_foc, 14.); if (df > 0.) halo = max(halo, (1. - smoothstep(6., 18. + 44. * u_m2.x, df)) * u_m2.x); }
  fog *= 1. - .86 * halo;
  fog *= 1. - .16 * u_m.z;
  fog = mix(1., clamp(fog, 0., 1.), pm);

  // the passing light of a car on the street below
  float swp = u_sw.y > .001 ? u_sw.y * exp(-sq((q.x - u_sw.x + (q.y - u_org.w * .5) * .45) / u_sw.w)) : 0.;
  vec3 swc = mix(WARM, TEAL, u_sw.z); SWP = swp;

  // ── water: condensation drops, the drops of rain that land, the rivulets' heads, the sliding drop ──
#ifndef APP
  if (glass > .5) {
    float k = smoothstep(.42, .66, fogF) * smoothstep(.25, .8, pm) * (dm > 0. ? smoothstep(6., 16., dm) : 1.);
    if (u_arcX.w > .5) { float ad = arcD(q); k *= 1. - (1. - smoothstep(-14., 6., ad)) * arcAlong(q); }
    if (tm < 2.2) k *= smoothstep(.9, 1.9, tm);
    dropField(q, k * (1. - clearT));
    // the hand wipe leaves a line of fine droplets along its edges
    if (u_arcX.w > .5) {
      vec2 c2 = floor(q / 11.); vec4 b2 = h42(c2 + 77.1);
      vec2 cc = (c2 + .25 + .5 * b2.yz) * 11.; float de = arcD(cc);
      float on = exp(-sq((de - 3.) / 5.)) * arcAlong(cc) * step(b2.x, .55) * smoothstep(1.7, 2.3, tm) * pm;
      if (on > .05) drop(q, cc + vec2(0., 1.5 + 2.5 * b2.w), 1.1 + 1.9 * b2.w * b2.w, on);
    }
    ${ne}
    if (rh.z > .5) drop(q, rh.xy, rh.z, pm);
    if (u_drop.x > 0. && u_drop.w > .01) drop(q, dropHead(u_drop), 4.6, u_drop.w);
  }
#endif

  // ── the city beyond: once per pixel, through the drop's lens where there is one ──
  float lensK = DM * step(3.5, DR / PX);   // a fine droplet keeps the fog's light; a lens drop is clear glass
  float fogE = fog * (1. - .55 * lensK);
  float blur = mix(mix(.10, 1., fog), .62, lensK);
  vec2 qs = mix(q, DQ, smoothstep(0., .25, lensK));
  vec3 L = glow(qs), B = pm > .02 && yOf(qs) < GYE + .3 ? (bokeh(qs, blur, glass * .10) + cityPts(qs, blur)) * pm : vec3(0.);
  L *= mix(.45, 1., pm);
  if (u_m.w > .01) B *= 1. + u_m.w * .3 * sin(q.x * .021 + q.y * .013 + u_time * 7.);
  vec3 sc = L * mix(1.15, .95, fogE) + B * mix(1.25, .74, fogE);
  sc = mix(sc, vec3(lum(sc)), .10 * fogE);
  // the fog scatters the city's light: a milky veil lit from behind, with the frosted grain of fine condensation
  float hz = vn(q * .0021 + vec2(u_dB.z * .3, 4.)), hz2 = fract(hz * 3.7 + fb);
  float mt = vn(q * .19 + vec2(3.1, u_dB.w * 2.));
  vec3 milk = vec3(.024, .030, .056) + mix(mix(AMB, TEAL, hz2), WARM, smoothstep(.4, .8, hz)) * (.008 + .014 * hz2) + L * .45 + B * .26;
  milk *= .84 + .32 * mt * smoothstep(.35, .9, fogE);
#ifndef APP
  // the mist rolls: slow lit veils drift across the fogged glass and the street's warmth swells in them (windows only)
  // two sheets of mist cross each other (one drifts along the glass, one rises): where they meet the glass glows
  float vw = .5 + .25 * (sin(q.x * .0105 + q.y * .0042 + u_m2.z * VEILV + fb * 4.2) + sin(q.y * .0086 - q.x * .0057 - u_m2.z * VEILV * .72 + fb * 3.1));
  float veil = vw * vw;
  milk *= VEIL0 + VEIL1 * veil;
  milk += mix(AMB, WARM, .4) * VEILW * veil * veil * pm;
#ifdef PHONE
  // the phone's tall pane: the mist itself is lit (a pale breath that wanders over the figures, never bright)
  milk += vec3(.024, .026, .038) * smoothstep(.10, .70, veil);
#endif
#endif
#ifdef PHONE
  milk += swc * swp * .016 * (.6 + .8 * mt);   // on the small pane the passing light lives in the drops' glints
#else
  milk += swc * swp * .032 * (.6 + .8 * mt);
#endif
  vec3 col = BASE * (.74 + .26 * fogE) + sc + milk * fogE;
  col += (vec3(.08, .08, .11) + L * .8) * wedge;
  col += (vec3(.045, .05, .07) + L * .4) * clearW * (1. - clearW) * 2.2 * (1. - fresh * .3);
  col += (AMB * .5 + TEAL * .5) * halo * .03 * (1. - fog);
  col += vec3(.85, .9, 1.) * ring * pm;
  col += (L * 1.6 + B * .35 + vec3(.05, .055, .07)) * rv.z * .55 * PMG;

  // the drop itself: a dark rim where the light is bent away, a bright crescent where it is focused, one highlight
  if (DM > .001) {
    float d = length(DV), rp = DR / PX;
    float rim = smoothstep(.55, 1., d), cres = smoothstep(.5, .97, d) * clamp(DV.y * 1.4 + .25, 0., 1.);
    vec2 s = DV - vec2(-.34, -.40);
    if (rp < 3.5) {
      // a fine droplet: a grain of light (it scatters the city's glow), never a dark speck
      col += (vec3(.03, .034, .045) + L * .9 + milk * .35) * (.25 + .6 * cres) * DM;
      col += vec3(.9, .93, 1.) * (.26 + 1.2 * SWP) * exp(-dot(s, s) * 5.) * DM;
    } else {
      col = col * (1. - .04 * rim * DM) + (milk * .3 + L * .35) * DM;
      col += (L * 1.2 + B * .3 + vec3(.05, .055, .07)) * cres * .6 * DM;
      col += vec3(.93, .95, 1.) * (.48 + 1.6 * SWP) * exp(-dot(s, s) * 24.) * DM;
    }
    col += vec3(.9, .94, 1.) * .10 * smoothstep(.86, .99, d) * (1. - smoothstep(.99, 1.05, d)) * clamp(-DV.y, 0., 1.) * DM;
  }

  if (dm > 0.) col *= 1. - .34 * exp(-dm / 2.6);

  // ── zones ──
  if (side > .5) {
    // the sidebar: dark slate glass, a dimmer city; under labels never brighter than the cap
    col = SLATE + (col - BASE) * .5 + vec3(.012, .016, .03) * exp(-(q.y - u_side.y) / 280.);
    col += vec3(.05, .045, .03) * exp(-((u_side.x + u_side.z) - q.x) / 1.5);   // the wet edge catches the street light
    float capT = max(inR(q, u_navr), inR(q, u_acct));
    float edgeS = q.x > u_side.x + u_side.z - 22. ? 1. : 0.;
    float cap = inR(q, u_free) > .5 ? .21 : edgeS > .5 ? .18 : capT > .5 ? .11 : .14;
    vec3 ad = max(col - SLATE, 0.); float a = lum(ad), room = cap - lum(SLATE);
    col = SLATE + ad * (a > 1e-4 ? room * (1. - exp(-a / room)) / a : 1.);
  }
#ifdef APP
  else if (glass < .5) {
    // the open glass between the cards carries page text: its light rolls off softly under a low ceiling
    vec3 ad = max(col - BASE, 0.); float a = lum(ad), room = mix(.034, .10, pm);
    col = BASE + ad * (a > 1e-4 ? room * (1. - exp(-a / room)) / a : 1.);
  }
#endif
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`,me={MONSOON:At,N_CARDS:vt,N_PADS:rt};let _t=null;function ue(){if(_t)return _t;const z="signal",e=`html[data-theme="${z}"]`,M="#05070F",v="#080B16",W="#0C111F",E="#111827",ft="#151C2E",$="#0F1524",a="#7CCFE4",V="#A9E2F0",S="#F0B46A",dt="#F0B46A",yt="#EEF1F6",s="#CDD3DE",Y="#B4BCCB",mt="#A0A9BA",u=k=>`rgba(255,255,255,${k})`,B=k=>`rgba(5,7,15,${k})`,nt=`${e}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,it=`${e} [data-tour="kpi-strip"] > div > div, ${e} [data-tour="health-cards"] > div > div, ${e} [data-kpi] > div`,pt=(k,X)=>k.split(", ").map(J=>J+X).join(", "),Q=`${e} div:has(> [data-tour="detail-hero"])`,ut="'Monsoon Fraunces','Fraunces',Georgia,serif",C="'Inter Tight','Inter',system-ui,sans-serif",kt="'JetBrains Mono','Geist Mono',monospace",$t='"opsz" 36, "SOFT" 100, "WONK" 0',I=(()=>{let k=7;const X=()=>(k=k*16807%2147483647)/2147483647;let J="";for(let Z=0;Z<64;Z++){const st=(X()*240).toFixed(1),D=(X()*360).toFixed(1),H=(.8+3.4*Math.pow(X(),2.4)).toFixed(2),tt=H>1.6;J+=`<circle cx='${st}' cy='${D}' r='${H}' fill='url(%23d)' stroke='rgba(0,0,0,.28)' stroke-width='${tt?.6:.4}'/>`,J+=`<circle cx='${(st-H*.32).toFixed(1)}' cy='${(D-H*.38).toFixed(1)}' r='${(H*(tt?.26:.34)).toFixed(2)}' fill='rgba(235,242,255,${tt?.75:.5})'/>`}return`url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='360'><defs><radialGradient id='d' cx='50%' cy='70%' r='60%'><stop offset='0' stop-color='rgba(240,190,130,.20)'/><stop offset='.7' stop-color='rgba(160,180,210,.10)'/><stop offset='1' stop-color='rgba(0,0,0,.25)'/></radialGradient></defs>${J}</svg>`.replace(/"/g,"'").replace(/</g,"%3C").replace(/>/g,"%3E")}")`})();return _t={key:z,name:"Monsoon",mode:"dark",group:"2.0",blurb:"Monsoon night through fogged glass; wipe it clear with a finger. The city beyond brightens as approvals rise.",swatch:{side:v,page:M,hero:"#0C111F",accent:a,line:S},fonts:[qt("Monsoon Fraunces","v2/signal-fraunces.woff2","100 900"),qt("Inter Tight","v2/inter-tight.woff2","100 900"),qt("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:ut,body:C,mono:kt},type:{display:{fontWeight:560,letterSpacing:"-0.01em"},h1:{fontWeight:560,letterSpacing:"-0.01em"},h2:{fontWeight:560,letterSpacing:"-0.01em"},h3:{fontFamily:C,fontWeight:650},metricXL:{fontFamily:C,fontWeight:620,letterSpacing:"-0.025em",fontVariantNumeric:"tabular-nums lining-nums"},metric:{fontFamily:C,fontWeight:620,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metricSm:{fontFamily:C,fontWeight:620,fontVariantNumeric:"tabular-nums lining-nums"},label:{fontFamily:C,fontWeight:600,fontSize:10.5,letterSpacing:"0.07em"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:8,md:12,lg:16,xl:20},brand:{blue:a,blueBright:V,gold:S,goldDeep:"#C98A3E",goldText:S},data:{positive:"#57D68D",info:"#6FB6FF",warning:"#FFB547",danger:"#FF7E6E",neutral:Y,violet:"#B79CFF",cyan:S},tokens:{page:M,pageAlt:M,surface:W,surfaceRaised:E,surfaceHi:ft,surfaceFloat:$,surfaceOver:$,glass:$,sidebar:v,sidebarFg:"#E6ECF5",sidebarFgSoft:"#A5B0C4",sidebarFgOn:"#FFFFFF",sidebarName:"#E6ECF5",sidebarBorder:u(.07),sidebarHover:"rgba(124,207,228,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(5,7,15,0.74)",border:u(.07),borderStrong:u(.14),borderAccent:"rgba(124,207,228,.42)",text:yt,textSoft:s,muted:Y,dim:mt,onAccent:"#041219",inputBg:"#0A0E1A",inputBorder:u(.12),inputFocus:a,rowAlt:"transparent",rowHover:"rgba(240,180,106,.06)",rowActive:"rgba(124,207,228,.10)",shadowSm:"0 1px 2px rgba(0,0,0,.5)",shadow:`inset 0 1px 0 ${u(.05)}, 0 0 0 1px var(--edge, ${u(.07)}), 0 16px 32px -20px rgba(0,0,0,.85)`,shadowLg:`inset 0 1px 0 ${u(.06)}, 0 0 0 1px ${u(.08)}, 0 30px 60px -28px rgba(0,0,0,.9)`,glowSoft:k=>`0 0 0 1px ${k}40, 0 10px 26px -12px ${k}66`,glowRingHover:k=>`0 0 0 1px ${k}66, 0 14px 30px -12px ${k}66`,wash:"14",washStrong:"24",badge:"22",ring:"4D",glow:"38",goldText:S,cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"rgba(8,11,22,0.62)",heroBorder:u(.08),heroFg:yt,heroFgSoft:s,heroFgMuted:Y,heroFgDim:mt,heroDivider:u(.1),heroAccent:"#FFF6EA",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:a,blueBright:V,gold:S},css:Jt(z,{tip:$,navActive:"linear-gradient(90deg, rgba(124,207,228,.16), rgba(124,207,228,.05))",navShadow:"inset 0 0 0 1px rgba(124,207,228,.22)",navOn:"#FFFFFF",rail:a,railGlow:`0 0 8px ${a}, 0 0 18px rgba(124,207,228,.6)`,tile:"transparent",icon:V,hoverIcon:"#D8F2F9",hoverTile:"transparent",tabOn:V,tabArt:""})+Zt(z,{see:{shell:"transparent",page:"rgba(7,10,28,.32)"},tilt:!1})+te(z,{rise:10,ms:640,step:45,ease:ot})+`
${e} body { background: ${M} !important; }
${e} .pmo-grid { display: none !important; }
${e} ::selection { background: rgba(124,207,228,.4); color: #FFFFFF; }
${e} { --edge: ${u(.07)}; --glow: .35; }
${e} body > canvas, ${e} .pmo-scan > canvas { animation: msIn .6s ease-out both; }
@keyframes msIn { from { opacity: 0 } }
/* entrances rise like condensation: the last rows first, the header last */
${e}[data-enter] [data-tour="kpi-strip"] > div:nth-child(n) > div { animation-delay: calc(var(--ms-rev, 0) * 45ms) !important; }

/* ── the canvas draws the sidebar glass, the header and the windows while it is live ── */
${nt} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${nt} [data-sidebar] { background: ${v} !important; } }
${nt} [data-tour="hero"], ${nt} [data-tour="projects-hero"], ${nt} ${Q.slice(e.length+1)} { background: transparent !important; }
${e} [data-tour="hero"] > .pmo-scan { background: none; }

/* ── sidebar: wet plum glass ── */
${e} [data-sidebar] { border-right: none !important; box-shadow: 1px 0 0 rgba(124,207,228,.10), 12px 0 32px -20px rgba(0,0,0,.9) !important; }
${e} [data-sidebar]::before { background: linear-gradient(90deg, transparent calc(100% - 1px), rgba(200,230,255,.14)); }
${e} [data-sidebar]::after { background-image: ${I}; background-size: 240px 360px; background-position: 6px 40px; opacity: 1;
  /* the condensation gathers along the frame, never on a label: a margin strip on each side, faded under the brand and the account card */
  -webkit-mask-image: linear-gradient(90deg, #000 0, #000 7px, transparent 16px, transparent calc(100% - 54px), #000 calc(100% - 30px)), linear-gradient(180deg, transparent 0 92px, #000 150px, #000 calc(100% - 230px), transparent calc(100% - 180px));
  -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, #000 0, #000 7px, transparent 16px, transparent calc(100% - 54px), #000 calc(100% - 30px)), linear-gradient(180deg, transparent 0 92px, #000 150px, #000 calc(100% - 230px), transparent calc(100% - 180px)); mask-composite: intersect; }
${e} [data-sidebar] [data-nav] { position: relative; transition: background-color .5s ${ot}, color .25s ease !important; }
${e} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(124,207,228,.06) !important; }
${e} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 2px !important; }
${e} [data-sidebar] [data-nav] svg { color: #A5B0C4; }
${e} [data-sidebar] button[aria-label$="sidebar"] { background: #101A2C !important; border-color: rgba(124,207,228,.25) !important; color: #E6ECF5 !important; }
${e} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${V}, ${a} 55%, #2C7F95) !important; color: #041219 !important; box-shadow: 0 0 0 2px rgba(8,11,22,.9), 0 0 14px rgba(124,207,228,.45) !important; }
${e} [data-role-label] { color: #D8F2F9 !important; background: rgba(124,207,228,.14) !important; box-shadow: inset 0 0 0 1px rgba(124,207,228,.28); }
${e} [data-tour="brand"] div[style*="width: 13px"], ${e} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${a}, ${S}) !important; box-shadow: 0 0 6px rgba(124,207,228,.6); }

/* ── phone tab bar: neon bokeh through wet glass (CSS only) ── */
${e} #pmo-bottom-tabs { background: ${v} !important; border-top: none !important; box-shadow: 0 -1px 0 rgba(124,207,228,.18), 0 -12px 30px -16px rgba(0,0,0,.9) !important; }
${e} #pmo-bottom-tabs::before { inset: -60% -30%; background:
  radial-gradient(9% 34% at 14% 40%, rgba(240,180,106,calc(.30 + var(--glow) * .35)), transparent 70%),
  radial-gradient(12% 44% at 38% 66%, rgba(240,180,106,.34), transparent 72%),
  radial-gradient(8% 30% at 62% 34%, rgba(220,232,250,.22), transparent 70%),
  radial-gradient(11% 40% at 84% 60%, rgba(240,180,106,calc(.22 + var(--glow) * .35)), transparent 72%),
  radial-gradient(60% 90% at 50% 120%, rgba(90,140,200,calc(.10 + var(--glow) * .25)), transparent 70%);
  filter: blur(3px); animation: msTab 26s ease-in-out infinite alternate; will-change: transform; }
${e} #pmo-bottom-tabs::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image: radial-gradient(circle at 30% 30%, rgba(255,255,255,.55) 0 1px, rgba(255,255,255,.08) 1.5px, transparent 2.6px),
    radial-gradient(circle at 30% 30%, rgba(255,255,255,.45) 0 .8px, rgba(255,255,255,.06) 1.2px, transparent 2px);
  background-size: 47px 31px, 29px 23px; background-position: 7px 1px, 19px 3px; opacity: .6;
  -webkit-mask-image: linear-gradient(180deg, #000 0, #000 5px, transparent 9px); mask-image: linear-gradient(180deg, #000 0, #000 5px, transparent 9px); }
@keyframes msTab { 0% { transform: translate3d(-6%, 0, 0) } 100% { transform: translate3d(6%, -4%, 0) } }
${e} #pmo-bottom-tabs button { color: #A5B0C4 !important; }
${e} #pmo-bottom-tabs button.pmo-hot { color: ${V} !important; }
${e} #pmo-bottom-tabs .pmo-live-dot { width: 14px !important; height: 2px !important; border-radius: 2px !important; background: ${a} !important; box-shadow: 0 0 6px ${a}, 0 3px 0 -1px rgba(240,180,106,.35) !important; }
${e} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${e} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(4,5,14,.55) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass, one neon seam ── */
${e} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${e} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, rgba(124,207,228,.5), rgba(240,180,106,.28) 45%, ${u(.04)}); }
${e} [data-tour="page-title"] { font-family: ${ut} !important; font-weight: 560 !important; font-variation-settings: ${$t}; letter-spacing: -0.01em !important; }
${e} [data-pt="toolbar"] { background: ${B(.88)} !important; }
${e} .pmo-page h2, ${e} .pmo-page h1 { font-variation-settings: ${$t}; }

/* ── the dashboard header: a wiped window ── */
${e} [data-tour="hero"] { border-color: ${u(.09)} !important; box-shadow: inset 0 1px 0 ${u(.07)}, 0 0 0 1px rgba(124,207,228,.08), 0 30px 60px -36px rgba(0,0,0,.95) !important; }
${e} [data-tour="hero"] .pmo-verdict { font-family: ${ut} !important; font-weight: 560 !important; font-variation-settings: "opsz" 72, "SOFT" 100, "WONK" 0; letter-spacing: -0.01em; }
@media (min-width: 900px) { ${e} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; } ${e} [data-tour="hero"] { padding-bottom: 76px !important; } }
${e} .pmo-verdict::before { animation: none; opacity: .14; transform: none; }
${e} .pmo-hot .pmo-verdict::before { animation: thVerdict 3s ease-in-out infinite; }
${e} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${e} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${e} [data-tour="hero-total"] > div:nth-child(2) { text-shadow: 0 0 22px rgba(240,180,106,.25); }
/* the climax: one 400 ms neon light sweep across Total CAPEX, then CPI and SPI (never darker than the figure) */
${e}[data-ms-sweep] [data-tour="hero-total"] > div:nth-child(2), ${e}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${e}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: currentColor; background: linear-gradient(100deg, transparent 0 38%, #FFFFFF 44%, #FFE3BF 50%, #CDF7FC 56%, transparent 62% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; }
${e}[data-ms-sweep] [data-tour="hero-total"] > div:nth-child(2) { animation: msSweep .4s linear both; }
${e}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { animation: msSweep .4s linear .12s both; }
${e}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { animation: msSweep .4s linear .24s both; }
@keyframes msSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── windows: the Projects strip and the project header are fogged glass with a cleared arc ── */
${e} [data-tour="projects-hero"], ${Q} { border-color: ${u(.08)} !important; box-shadow: inset 0 1px 0 ${u(.06)}, 0 0 0 1px rgba(124,207,228,.06), 0 24px 48px -32px rgba(0,0,0,.9) !important; }
${e} [data-tour="projects-hero"] > * { position: relative; }
${e} [data-tour="projects-hero"], ${Q} { transform: none !important; isolation: isolate; }
${e} [data-tour="projects-hero"] > canvas, ${Q} > canvas { animation: msIn .6s ease-out both; }
${Q} > *:not(.pmo-drift) { position: relative; }
${e} [data-tour="projects-hero"]::before { background: none !important; }

/* ── KPI cards: dark wet-slate panels; a water sheen on a backplate that tilts, the figures stay flat ── */
${it} { background: linear-gradient(180deg, #131A2A 0%, #0E1421 62%, #0C111D 100%) !important; border-color: transparent !important; isolation: isolate; transform: none !important;
  box-shadow: inset 0 1px 0 ${u(.06)}, 0 0 0 1px var(--edge, ${u(.07)}), 0 16px 30px -18px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
${pt(it,"::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(calc(168deg + var(--tilt-y, 0deg) * 7), ${u(.075)} 0%, ${u(.018)} 22%, transparent 40%, transparent 72%, rgba(240,180,106,.045) 100%) !important;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${pt(it,"::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(180px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(240,180,106,.07), transparent 70%); opacity: 0; transition: opacity .4s ease; }
${e} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${e} [data-tour="health-cards"] > div > div[data-spot]::after, ${e} [data-kpi] > div[data-spot]::after { opacity: 1; }
${e} [data-tour="kpi-strip"] > div > div > div[style*="height: 2px"][style*="top: 0px"], ${e} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] { transition: background .4s ease, box-shadow .4s ease; }
${e} [data-kpi] > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"], ${e} [data-tour="kpi-strip"] > div > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { background: ${S} !important; box-shadow: 0 0 8px rgba(240,180,106,.8) !important; }
${e} .pmo-near > .pmo-cursor-light, ${e} .pmo-near > .pmo-sheen { display: none !important; }
${e} [data-ms-slab] { box-shadow: inset 0 1px 0 ${u(.05)}, 0 0 0 1px var(--edge, ${u(.07)}), 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
/* KPI labels are never cut: the icon sits above the label (the label gets the card's whole width) and the pencil floats
   in the corner, shown on hover / focus (always on touch) */
${e} [data-kpi] .pmo-near { padding-left: 16px !important; padding-right: 14px !important; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] { align-items: flex-start !important; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child { flex-direction: column; align-items: flex-start !important; gap: 9px !important; flex: 1 1 auto; min-width: 0; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child > div[title] { font-size: 10px !important; letter-spacing: .055em !important; line-height: 1.25 !important; overflow-wrap: normal; word-break: keep-all; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "] { position: absolute !important; top: 12px; right: 10px; width: 26px !important; height: 26px !important; z-index: 2; background: ${ft} !important; border-color: ${u(.1)} !important; }
@media (hover: hover) and (pointer: fine) {
  ${e} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "][style*="opacity: 0.4"] { opacity: 0 !important; }
  ${e} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
  /* row actions wait for the row's hover (or keyboard focus) instead of sitting at 40 % on every row */
  ${e} td > div[style*="opacity: 0.4"] { opacity: 0 !important; }
  ${e} td > div[style*="opacity: 0.4"]:focus-within { opacity: 1 !important; }
}
/* the card hint "View projects" reads at rest (the app dims it to 55 %) */
${e} .pmo-near > div[style*="opacity: 0.55"], ${e} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; }
${e} .pmo-near > div[style*="opacity: 1"][style*="color: rgb(160, 169, 186)"], ${e} .pmo-near button[data-opens][style*="opacity: 1"] { color: ${s} !important; }
@media (max-width: 1400px) { ${e} [data-kpi] .pmo-near > div[style*="white-space: nowrap"][style*="font-size: 30px"] { font-size: 26px !important; } }
/* the dashboard gaps widen so the window shows between the cards */
${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 12px !important; }
${e} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(116px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 24px !important; } }
${e} [role="tooltip"], ${e} .recharts-tooltip-wrapper > div { background: ${$} !important; border: 1px solid ${u(.1)} !important; box-shadow: inset 0 1px 0 ${u(.06)}, 0 0 0 1px rgba(124,207,228,.10), 0 24px 48px -20px rgba(0,0,0,.95) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${e} button { transition: scale .3s ${ot}, background-color .2s, color .2s, box-shadow .3s !important; }
${e} button:active { scale: .975; }
${e}[data-calm] button:active { scale: none; }
/* primary buttons are neon orchid with dark ink (the app writes white on them) */
${e} button[style*="background: rgb(124, 207, 228)"], ${e} button[style*="background: rgb(169, 226, 240)"] { color: #041219 !important; box-shadow: inset 0 1px 0 ${u(.35)}, 0 0 0 1px rgba(124,207,228,.6), 0 8px 22px -8px rgba(124,207,228,.7) !important; }
/* loose text over the window sits on a feathered scrim plate */
${e} [data-tour="tab-strip"] { background: ${B(.93)}; border-radius: 14px; border-bottom-color: ${u(.06)} !important; isolation: isolate; box-shadow: 0 0 0 1px ${u(.05)}, 0 0 0 7px ${B(.9)}, 0 12px 26px -10px rgba(0,0,0,.9); }
${e} .pmo-page h2, ${e} .pmo-page h3, ${e} [data-tour="projects-filters"] *, ${e} [data-legend] * { text-shadow: 0 0 14px ${B(.95)}, 0 0 4px ${B(.95)}; }
${e} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${B(.92)} !important; }
/* tinted (accent) buttons over the window: an opaque base, the tint drawn on top from the button's own ink */
${e} .pmo-page button[style*="background: rgba("]:not([data-tab]):not([style*="background: rgba(5, 7, 15"]) { background: #0A0E1A !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 13%, transparent) !important; }
${e} .pmo-page button[style*="background: rgba("]:not([data-tab]):not([style*="background: rgba(5, 7, 15"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 20%, transparent) !important; }
/* badges and initials that keep AA at rest */
${e} .past-dot { animation: msDot 2.6s ease-in-out infinite !important; }
@keyframes msDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(240,180,106,0), 0 2px 8px -1px rgba(240,180,106,.5) } 50% { box-shadow: 0 0 0 4px rgba(240,180,106,.16), 0 2px 10px -1px rgba(240,180,106,.75) } }
${e}[data-calm] .past-dot { animation: none !important; }
${e} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: radial-gradient(circle at 35% 30%, #FFE2BC, ${S} 55%, #B9772F) !important; color: #1A1206 !important; box-shadow: inset 0 1px 0 ${u(.5)}, 0 0 0 1px rgba(240,180,106,.35), 0 0 18px -4px rgba(240,180,106,.6); }
${e} [style*="color: rgb(74, 155, 224)"] { color: #8CC2F2 !important; }
${e} [data-tour="risk-header"] { color: ${Y} !important; text-shadow: 0 0 10px ${B(.95)}, 0 0 4px ${B(.95)}, 0 0 2px ${B(.95)}; }
${e} [data-tour="risk-header"] span[style*="rgb(229, 72, 77)"] { color: #FF8F8A !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${e} span[style*="background: rgb(255, 126, 110)"], ${e} div[style*="background: rgb(255, 126, 110)"], ${e} span[style*="background: rgb(255, 106, 92)"], ${e} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── tab strip: an orchid neon tube with a cyan reflection, gliding 520 ms ── */
${e} [data-tour="tab-strip"] > div:last-child { height: 2px !important; border-radius: 2px !important; background: ${a} !important;
  box-shadow: 0 0 6px ${a}, 0 0 16px rgba(124,207,228,.55), 0 3px 0 -1px rgba(240,180,106,.3) !important;
  transition: left .52s ${ot}, width .52s ${ot} !important; }
${e} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; transition: color .3s ease !important; }

/* ── projects register: a header plate; a cyan wash condenses up the row from its bottom edge ── */
${e} table { font-feature-settings: 'tnum', 'lnum'; }
${e} .pmo-page table { background-color: ${W}; }
${e} table thead th { background: #0A0E1A !important; color: ${Y} !important; font-family: ${C} !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .07em !important; box-shadow: inset 0 -1px 0 ${u(.08)} !important; border-bottom-color: transparent !important; }
${e} table tbody td { border-bottom-color: ${u(.05)} !important; }
${e} table tbody tr > td { background-image: linear-gradient(0deg, rgba(240,180,106,.085), rgba(240,180,106,.02) 70%, transparent); background-size: 100% 0%; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-size .4s ${ot}, background-color .3s ease !important; }
${e} table tbody tr:hover > td { background-size: 100% 100%; }
${e} table tbody tr:hover > td:first-child { box-shadow: inset 2px 0 0 ${a}; }
${e} table td[style*="monospace"], ${e} table td code { font-family: ${kt} !important; color: ${s} !important; }

/* ── charts: neon strokes with a still glow, the area condenses up from the baseline, a cyan bead at the end ── */
${e} .recharts-cartesian-grid line { stroke: ${u(.06)} !important; stroke-dasharray: 2 6; }
${e} .recharts-cartesian-grid-vertical line, ${e} .recharts-cartesian-axis-line, ${e} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${e} .recharts-cartesian-axis-tick-value, ${e} .recharts-cartesian-axis-tick text { fill: ${Y} !important; font-variant-numeric: tabular-nums; }
${e} .recharts-line-curve, ${e} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; filter: drop-shadow(0 0 4px rgba(124,207,228,.35)) drop-shadow(0 0 1px rgba(255,255,255,.25)); }
${e} #pmoActualFill stop:first-child { stop-color: ${dt}; stop-opacity: .30; }
${e} #pmoActualFill stop:last-child { stop-color: ${dt}; stop-opacity: 0; }
${e} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${e} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 rgba(255,255,255,.22)); }
${e} .recharts-sector { stroke: ${W} !important; stroke-width: 2px; }
${e} .recharts-tooltip-cursor { fill: rgba(124,207,228,.06) !important; stroke: rgba(124,207,228,.25); }
${e} .recharts-reference-line line { stroke: ${S} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${e} .recharts-area-dot circle:last-of-type, ${e} .recharts-line-dots circle:last-of-type { fill: ${S} !important; stroke: #E9FCFF !important; stroke-width: 1.5px; filter: drop-shadow(0 0 4px rgba(240,180,106,.9)); }
${e}[data-enter] .recharts-area-area, ${e}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${ot} .1s backwards; }
${e}[data-enter] .recharts-line-curve, ${e}[data-enter] .recharts-area-curve { animation: msDraw .8s ${ot} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a neon light passes along the cumulative line every 14 s (a small element on the line's own path) */
${e} .ms-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(240,180,106,0), rgba(255,214,160,.9) 75%, #FFFFFF); box-shadow: 0 0 8px 1px rgba(240,180,106,.8), 0 0 16px 3px rgba(124,207,228,.4);
  offset-rotate: auto; offset-anchor: 100% 50%; offset-distance: 0%; }
${e} .ms-bead.ms-go { will-change: transform, opacity; animation: msBead 3.6s ${ae} 1 both; }
@keyframes msBead { 0% { offset-distance: 0%; opacity: 0 } 8% { opacity: 0 } 18% { opacity: 1 } 88% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }   /* dark until its tail has left the axis labels */

/* ── reduced motion: the still frame ── */
${e}[data-calm] #pmo-bottom-tabs::before, ${e}[data-calm] .ms-bead { animation: none !important; }
${e}[data-calm] .ms-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 14px !important; }
  ${e} [data-tour="hero"] { padding-top: 168px !important; padding-bottom: 22px !important; }
}
`,live(k){Qt(k,{see:M,tiltMax:3,magnet:'button[style*="background: rgb(124, 207, 228)"], button[style*="background: rgb(169, 226, 240)"]'}),se(k)}},_t}function se(z){if(typeof document>"u")return;const e=document,M=e.documentElement,v=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,W=()=>M.hasAttribute("data-calm")||!!z.calm,E=()=>performance.now(),ft=E(),$=[0,0,0,0],a={cards:[],pads:[],arcPads:[],side:$,navr:$,acct:$,free:$,hero:null,win:null,st:new Map,lastF:-1e9,vals:null,foc:{el:null,a:0,v:0,rect:$,rec:null},glow:.35,glowT:.35,glowCss:-1,vel:0,en:0,gust:0,gustT:-1e9,drop:null,sdrop:null,nextDrop:0,nextSDrop:0,rain:[],nextRain:0,moment:{state:"wait",t0:0,stopAt:0,from:0}},V="pmo-v2-moment-signal";let S=!1;try{S=!!sessionStorage.getItem(V)}catch{}(S||window.__PMO_SIM__)&&(a.moment.state="done");const dt=t=>{if(!t)return;let r=t.approvedShare!=null?+t.approvedShare:+t.total_projects>0?(+t.approved_count||0)/+t.total_projects:NaN;isFinite(r)&&(a.glowT=Math.max(0,Math.min(1,r))),W()&&(a.glow=a.glowT)};addEventListener("pmo:portfolio",t=>dt(t.detail)),window.__PMO_PORTFOLIO__&&dt(window.__PMO_PORTFOLIO__);try{const t=window.fetch;if(t&&!t.__monsoon){const r=function(o){const n=t.apply(this,arguments);try{const i=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(i)&&n.then(h=>{try{h.clone().json().then(d=>dt(Array.isArray(d)?d[0]:d)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return n};r.__monsoon=!0,window.fetch=r}}catch{}const yt=2.5,s={w:0,h:0,R:null,G:null,U:null,ver:0,packed:-1,active:!1,lx:-1,ly:-1,lt:0},Y=()=>{const t=Math.ceil(innerWidth/at)+2,r=Math.ceil(innerHeight/at)+2;t===s.w&&r===s.h||(s.w=t,s.h=r,s.R=new Float32Array(t*r),s.G=new Float32Array(t*r),s.U=new Uint8Array(t*r*2),s.ver++,s.active=!1)};Y();const mt=(t,r,o)=>{const n=t/at,i=r/at,h=o/at,d=Math.max(0,Math.floor(n-h)),g=Math.min(s.w-1,Math.ceil(n+h)),b=Math.max(0,Math.floor(i-h)),c=Math.min(s.h-1,Math.ceil(i+h));for(let L=b;L<=c;L++)for(let O=d;O<=g;O++){const U=Math.hypot(O-n,L-i)/h;if(U>=1)continue;const l=Math.max(0,Math.min(1,(U-.5)/.5)),p=1-l*l*(3-2*l),x=L*s.w+O;p>s.R[x]&&(s.G[x]=s.R[x]<s.G[x]*.4?p:Math.max(s.G[x],p),s.R[x]=p)}s.active=!0,s.ver++},u=(t,r,o,n,i)=>{const h=Math.hypot(o-t,n-r),d=Math.max(1,Math.ceil(h/(at*.8)));for(let g=1;g<=d;g++)mt(t+(o-t)*g/d,r+(n-r)*g/d,i)},B=t=>{if(!s.active)return;const r=Math.exp(-t/yt),o=s.R,n=s.G;let i=!1;for(let h=0;h<o.length;h++){const d=o[h];if(d>0){const g=d*r;g<.012?(o[h]=0,n[h]=0):(o[h]=g,i=!0)}}s.active=i,s.ver++},nt=()=>{if(s.packed===s.ver)return;s.packed=s.ver;const t=s.R,r=s.G,o=s.U;for(let n=0,i=0;n<t.length;n++,i+=2)o[i]=t[n]*255|0,o[i+1]=r[n]*255|0},it=(t,r,o)=>{if(W())return;const n=E();s.lx>=0&&n-s.lt<450?u(s.lx,s.ly,t,r,o):mt(t,r,o),s.lx=t,s.ly=r,s.lt=n,Ht()},pt=t=>{let r=null,o=null,n=-1,i=0,h=0;return()=>{const g=t(),b=g&&g.canvas;if(!b)return 0;let c=null;try{c=b.getContext("webgl")||b.getContext("experimental-webgl")}catch{}return!c||c.isContextLost()?(o=null,0):((b!==r||!o)&&(r=b,o=c.createTexture(),n=-1,i=h=0,c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,o),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),b.addEventListener("webglcontextrestored",()=>{o=null},{once:!0})),n!==s.ver&&(nt(),n=s.ver,c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,o),c.pixelStorei(c.UNPACK_ALIGNMENT,1),i!==s.w||h!==s.h?(i=s.w,h=s.h,c.texImage2D(c.TEXTURE_2D,0,c.LUMINANCE_ALPHA,s.w,s.h,0,c.LUMINANCE_ALPHA,c.UNSIGNED_BYTE,s.U)):c.texSubImage2D(c.TEXTURE_2D,0,0,0,s.w,s.h,c.LUMINANCE_ALPHA,c.UNSIGNED_BYTE,s.U)),1)}},Q='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',ut=["rgb(12, 17, 31)","rgb(17, 24, 39)","rgb(21, 28, 46)","rgb(15, 21, 36)","rgb(10, 14, 26)"];let C=new WeakMap;const kt=t=>{if(C.has(t))return C.get(t);let r=null;for(let o=t.parentElement;o&&o!==e.body;o=o.parentElement){const n=getComputedStyle(o).overflowY;if((n==="auto"||n==="scroll")&&o.scrollHeight>o.clientHeight+2){r=o;break}}return C.set(t,r),r},$t=t=>t?a.st.has(t)?a.st.get(t):t.scrollTop:0,I=(t,r)=>{const o=kt(t),n=o?o.scrollTop:0;return o&&a.st.set(o,n),{el:t,x:r.left,y:r.top,w:r.width,h:r.height,sc:o,st0:n}},k=t=>{if(!t)return null;let r=1e9,o=1e9,n=-1e9,i=-1e9;const h=e.createTreeWalker(t,NodeFilter.SHOW_TEXT),d=e.createRange();let g;for(;g=h.nextNode();){if(!g.nodeValue.trim())continue;d.selectNodeContents(g);const c=d.getBoundingClientRect();c.width&&(r=Math.min(r,c.left),o=Math.min(o,c.top),n=Math.max(n,c.right),i=Math.max(i,c.bottom))}const b=t.querySelector(".pmo-verdict-dot");if(b){const c=b.getBoundingClientRect();c.width&&(r=Math.min(r,c.left))}return n>r?{left:r,top:o,width:n-r,height:i-o}:null},X=new Set;function J(){C=new WeakMap;const t=E();a.nScan=(a.nScan||0)+1,a.scanAt=t,Y();const r=innerHeight,o=innerWidth,n=e.querySelector("[data-sidebar]");if(n){const l=n.getBoundingClientRect(),p=l.right>4&&l.left<o-4&&l.width>40;a.side=p?[l.left,l.top,l.width,l.height]:$;const x=n.querySelectorAll("[data-nav]"),w=n.querySelector("nav"),R=n.querySelector('[data-tour="account-tools"]'),T=n.querySelector('[data-tour="brand"]'),_=R&&R.getBoundingClientRect(),P=T&&T.getBoundingClientRect();if(p&&x.length&&w){const N=w.getBoundingClientRect(),f=x[x.length-1].getBoundingClientRect(),m=P&&P.height?P.top:N.top;a.navr=[l.left,m,l.width,Math.max(N.bottom,Math.min(l.bottom,f.bottom+6))-m];const y=f.bottom+6,A=_&&_.height?_.top-4:l.bottom;a.free=A-y>10?[l.left,y,l.width,A-y]:$}else a.navr=$,a.free=$;a.acct=p&&_&&_.height?[_.left,_.top,_.width,_.height]:$}else a.side=a.navr=a.acct=a.free=$;a.hero=null,a.win=null,a.pads=[],a.arcPads=[];const i=e.querySelector('[data-tour="hero"]');if(i){const l=i.getBoundingClientRect();if(l.height&&l.bottom>-40&&l.top<r+40){a.hero=I(i,l);const p=e.querySelector('[data-tour="hero"] .pmo-verdict'),x=p&&p.closest('[data-tour="hero"] > div'),w=e.querySelector('[data-tour="hero-cpi-hint"]'),R=e.querySelector('[data-tour="hero-spi-hint"]'),T=e.querySelector('[data-tour="hero-total"]');for(const _ of[x,w&&w.parentElement,R&&R.parentElement,T]){const P=k(_);if(P){const N=I(_,P);a.pads.push(N),a.arcPads.push(N)}}}}if(!a.hero){const l=e.querySelector('[data-tour="projects-hero"]'),p=e.querySelector('[data-tour="detail-hero"]'),x=l||p&&p.parentElement;if(x){const w=x.getBoundingClientRect();if(w.height&&w.bottom>-40&&w.top<r+40)if(a.win=I(x,w),l)for(const R of l.children){const T=k(R);if(T&&T.width>4&&a.pads.length<rt-1){const _=I(R,T);a.pads.push(_),a.arcPads.push(_)}}else{const R=x.querySelector(":scope > button"),T=p.firstElementChild,_=p.lastElementChild;for(const f of[R,T,_!==T?_:null]){const m=k(f);m&&a.pads.push(I(f,m))}const P=p.querySelector("h2"),N=k(P);N&&a.arcPads.push(I(P,N))}}}const h=e.querySelector('[data-tour="page-title"]');if(h&&a.pads.length<rt){const l=k(h.parentElement);l&&a.pads.push(I(h.parentElement,l))}const d=new Set(e.querySelectorAll(Q)),g=e.querySelector(".pmo-page");if(g)for(const l of g.querySelectorAll("div")){const p=l.style.background||l.style.backgroundColor;p&&ut.some(x=>p.indexOf(x)===0||p.indexOf("linear-gradient")===0&&p.indexOf(x)>0&&p.indexOf(x)<40)&&d.add(l)}const b=[];for(const l of d){if(l.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"], [data-tour="projects-hero"]')||l.querySelector('[data-tour="detail-hero"]'))continue;const p=l.getBoundingClientRect();p.width<120||p.height<50||b.push({el:l,r:p})}const c=b.filter(l=>!b.some(p=>p!==l&&p.el.contains(l.el))),L=new Set;for(const{el:l}of c)L.add(l),l.hasAttribute("data-ms-slab")||l.setAttribute("data-ms-slab","");for(const l of X)L.has(l)||(l.removeAttribute("data-ms-slab"),l.style.removeProperty("--edge"),X.delete(l));for(const l of L)X.add(l);const O=[];for(const{el:l,r:p}of c)p.bottom<-r*.5||p.top>r*1.5||p.right<0||p.left>o||O.push(I(l,p));if(O.sort((l,p)=>Et(l)-Et(p)),a.cards=O.slice(0,vt),g&&a.pads.length<rt){const l='[data-ms-slab], [data-tour="hero"], [data-tour="projects-hero"], [data-tour="tab-strip"], [data-tour="kpi-strip"], [data-tour="health-cards"], table, [role="tooltip"], [role="dialog"], .recharts-wrapper',p=[];for(const x of g.querySelectorAll('h1, h2, h3, [data-tour="risk-header"], [data-legend], [data-tour="projects-filters"], div[style*="text-transform: uppercase"], label')){if(x.closest(l)||p.some(R=>R.el.contains(x)))continue;const w=k(x);!w||w.width<8||w.top>r+40||w.top+w.height<-40||p.push({el:x,tb:w})}p.sort((x,w)=>Math.abs(x.tb.top-r/2)-Math.abs(w.tb.top-r/2));for(const{el:x,tb:w}of p){if(a.pads.length>=rt)break;a.pads.push(I(x,w))}}const U=e.querySelectorAll('[data-tour="kpi-strip"] > div > div');U.forEach((l,p)=>l.style.setProperty("--ms-rev",String(U.length-1-p))),a.foc.el&&(a.foc.rec=a.cards.find(l=>l.el===a.foc.el)||null),It(),a.onScan&&a.onScan(),a.scanMs=(a.scanMs||0)+E()-t}const Et=t=>{const r=t.y,o=t.h,n=innerHeight;return r+o<0?-(r+o):r>n?r-n:0};let Z=0,st=0;const D=(t=200)=>{Z&&t>60||(clearTimeout(Z),Z=setTimeout(()=>{Z=0,st||(st=requestAnimationFrame(()=>{st=0,J()}))},t))};let H=null;const tt=new Set;function It(){if(!("ResizeObserver"in window))return;H||(H=new ResizeObserver(()=>D(120)));const t=new Set(a.cards.map(o=>o.el));a.hero&&t.add(a.hero.el),a.win&&t.add(a.win.el);const r=e.querySelector("[data-sidebar]");r&&t.add(r);for(const o of tt)t.has(o)||(H.unobserve(o),tt.delete(o));for(const o of t)tt.has(o)||(H.observe(o),tt.add(o))}new MutationObserver(t=>{const r=n=>n.nodeType===1&&!(n instanceof SVGElement)&&n.tagName!=="CANVAS"&&n.tagName!=="I"&&!o(n),o=n=>{const i=n.parentElement||n;return!!(i.closest&&i.closest('.recharts-wrapper, [role="tooltip"], .recharts-tooltip-wrapper'))};for(const n of t)if(!(n.target&&n.target.closest&&n.target.closest('.recharts-wrapper, [role="tooltip"], [data-ms-slab], '+Q))){for(const i of n.addedNodes)if(r(i)){D(220);return}for(const i of n.removedNodes)if(i.nodeType===1&&!(i instanceof SVGElement)&&i.tagName!=="CANVAS"&&i.tagName!=="I"){D(220);return}}}).observe(e.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>D(150),{passive:!0});let Ft=0;e.addEventListener("scroll",t=>{const r=t.target,o=r&&r.nodeType===1?r:null;if(!o)return;const n=a.st.has(o)?a.st.get(o):o.scrollTop,i=o.scrollTop;a.st.set(o,i),a.vel=Math.max(-1,Math.min(1,a.vel+(i-n)/240)),E()-Ft>700&&(Ft=E(),D(260))},{passive:!0,capture:!0});const St=t=>{W()||(a.gustT=E(),a.gustK=t,zt(20))};new MutationObserver(t=>{for(const r of t)if(r.target.getAttribute&&r.target.getAttribute("aria-current")==="page"){St(1),D(60),setTimeout(()=>D(0),1150);break}}).observe(e.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),e.addEventListener("click",t=>{t.target&&t.target.closest&&t.target.closest("[data-tab]")&&(St(.6),setTimeout(()=>D(0),700))},{capture:!0,passive:!0});const Tt='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';if(new MutationObserver(()=>{if(v)return;const t=e.querySelector("[data-spot]"),r=t&&t.matches(Tt)?t:null;r!==a.foc.el&&(a.foc.el=r,a.foc.rec=r&&a.cards.find(o=>o.el===r)||null)}).observe(e.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),v){let t=0;addEventListener("touchstart",o=>{const n=o.touches[0];if(!n)return;s.lx=-1,it(n.clientX,n.clientY,40);const i=o.target&&o.target.closest&&o.target.closest(Tt+", [data-ms-slab]");clearTimeout(t),i&&(t=setTimeout(()=>{a.foc.el=i,a.foc.rec=a.cards.find(h=>h.el===i)||null},450))},{passive:!0}),addEventListener("touchmove",o=>{const n=o.touches[0];n&&(it(n.clientX,n.clientY,44),clearTimeout(t))},{passive:!0});const r=()=>{clearTimeout(t),a.foc.el=null,a.foc.rec=null,s.lx=-1};addEventListener("touchend",r,{passive:!0}),addEventListener("touchcancel",r,{passive:!0})}else addEventListener("pointermove",t=>{t.pointerType!=="touch"&&it(t.clientX,t.clientY,40)},{passive:!0}),e.addEventListener("pointerleave",()=>{s.lx=-1},{passive:!0});const Gt=()=>{const t=a.hero;if(!t||a.drop)return;const r=a.arcPads.map(h=>[h.x-t.x,h.x+h.w-t.x]).sort((h,d)=>h[0]-d[0]),o=[];let n=24;for(const[h,d]of r)h-n>40&&o.push([n+14,h-14]),n=Math.max(n,d);if(t.w-24-n>40&&o.push([n+14,t.w-24]),!o.length)return;const i=o[Math.random()*o.length|0];a.drop={x:i[0]+Math.random()*(i[1]-i[0]),y0:8+Math.random()*18,t0:E(),v:18+Math.random()*8}},zt=t=>{const r=a.side;if(!(r[2]>1)||v)return;const o=t||110+Math.random()*60,n=r[1]+30+Math.random()*Math.max(10,r[3]-o-80);a.sdrop={x:r[0]+r[2]-9-Math.random()*6,y0:n,t0:E(),v:t?26:16,span:o}},gt=(t,r,o,n)=>t&&t[2]>1&&r>t[0]-n&&r<t[0]+t[2]+n&&o>t[1]-n&&o<t[1]+t[3]+n,Ot=(t,r)=>{if(r<72||r>innerHeight-(v?90:12)||t<6||t>innerWidth-6)return!1;for(const o of a.cards)if(gt(q(o),t,r,14))return!1;for(const o of a.pads)if(gt(q(o),t,r,20))return!1;return!(gt(a.navr,t,r,0)||gt(a.acct,t,r,4)||a.side[2]>1&&t<a.side[0]+a.side[2]&&!gt(a.free,t,r,-8))},Nt=t=>{const r=q(a.hero)[2]>1?q(a.hero):q(a.win);for(let o=0;o<14;o++){let n,i;if(!(r[2]>1))return;if(n=r[0]+12+Math.random()*(r[2]-24),i=Math.max(r[1],0)+10+Math.random()*(Math.min(r[1]+r[3],innerHeight)-Math.max(r[1],0)-20),!!Ot(n,i)){a.rain.push({x:n,y:i,t0:t,r:(v?4.2:3.4)+Math.random()*Math.random()*4.2}),a.rain.length>ht&&a.rain.shift();return}}},Wt=()=>{const t=a.moment;t.state==="run"&&(t.state="stop",t.stopAt=E(),t.from=Dt())};for(const t of["pointerdown","keydown","wheel","touchstart"])addEventListener(t,Wt,{passive:!0});const Dt=()=>{const t=a.moment;return t.state==="run"?Math.min(3,(E()-t.t0)/1e3):t.state==="stop"?Math.min(3,t.from+(3-t.from)*(E()-t.stopAt)/300):t.state==="done"?9:0},Xt=()=>{const t=a.moment;if(t.state!=="done"){t.state="done";try{sessionStorage.setItem(V,"1")}catch{}setTimeout(()=>M.removeAttribute("data-ms-sweep"),900)}},q=t=>t?[t.x,t.y-($t(t.sc)-t.st0),t.w,t.h]:$;let Ct=E();function Ht(){E()}function G(){const t=E();if(t-a.lastF<4)return a.vals;const r=Math.min(.1,(t-Ct)/1e3);Ct=t,a.lastF=t;const o=W(),n=o?30:(t-ft)/1e3;a.scanAt==null&&J(),B(r);const i=q(a.hero),h=q(a.win),d=a.moment;d.state==="wait"&&(o?d.state="done":M.getAttribute("data-living-app")==="gl"&&i[2]>1&&i[1]<innerHeight&&i[1]+i[3]>0&&(d.state="run",d.t0=t));let g=Dt();if(d.state==="wait"&&(g=a.hero?0:9),a.forceTm!=null&&(g=a.forceTm),(d.state==="run"||d.state==="stop")&&g>=3&&(Xt(),g=9),d.state==="run"&&!d.swept){const f=e.querySelector('[data-tour="hero-total"] > div:nth-child(2)'),m=f?f.textContent:"";m!==d.lastTxt&&(d.lastTxt=m,d.lastChange=t),(g>=2.4&&t-d.lastChange>180||g>=2.7)&&(d.swept=!0,M.setAttribute("data-ms-sweep",""))}a.glow+=(a.glowT-a.glow)*(o?1:1-Math.exp(-r/1.3)),Math.abs(a.glow-a.glowCss)>.02&&(a.glowCss=a.glow,M.style.setProperty("--glow",a.glow.toFixed(2)));const b=a.foc,c=b.el&&!o?1:0;b.v+=(90*(c-b.a)-19*b.v)*r,b.a=Math.max(0,Math.min(1,b.a+b.v*r)),b.a<.002&&!c&&(b.a=0,b.v=0),b.el&&b.rec?b.rect=q(b.rec):!b.el&&b.a===0&&(b.rect=$),a.vel*=Math.exp(-r/.3),a.en+=((v&&!o?Math.min(1,Math.abs(a.vel)*1.4):0)-a.en)*(1-Math.exp(-r/.2));const L=(t-a.gustT)/1e3;a.gust=o||L>1.6?0:(a.gustK||1)*Math.sin(Math.PI*Math.min(1,L/1.6))*(1-L/1.6*.3),!o&&i[2]>1&&d.state==="done"&&(a.nextDrop||(a.nextDrop=t+4e3+Math.random()*4e3),!a.drop&&t>a.nextDrop&&(Gt(),a.nextDrop=t+13e3+Math.random()*4e3)),!o&&a.side[2]>1&&!a.sdrop&&(a.nextSDrop||(a.nextSDrop=t+9e3),t>a.nextSDrop&&(zt(),a.nextSDrop=t+22e3+Math.random()*6e3)),!o&&d.state==="done"&&(a.nextRain||(a.nextRain=t+1200),t>a.nextRain&&(Nt(t),a.nextRain=t+(v?2600:1700)+Math.random()*2200));const O=[];for(let f=0;f<ht;f++){const m=a.rain[f];O.push(m&&!o?[m.x,m.y,(t-m.t0)/1e3,m.r]:[0,0,-1,0])}let U=[-1,0,0,0],l=[-1,0,0,0];if(a.drop){const f=a.drop,m=(t-f.t0)/1e3,y=i[3]-10,A=f.y0+m*f.v;if(!(i[2]>1)||A-y>f.v*7)a.drop=null;else{const K=Math.min(1,m/.4)*(A<y?1:Math.max(0,1-(A-y)/8));U=[i[0]+f.x,i[1]+Math.min(A,y+8),i[1]+f.y0,K],A>y&&(U[1]=i[1]+A)}}if(a.sdrop){const f=a.sdrop,m=(t-f.t0)/1e3,y=m*f.v,A=f.span;y-A>f.v*7||!(a.side[2]>1)?a.sdrop=null:l=[f.x,f.y0+y,f.y0,Math.min(1,m/.3)*(y<A?1:Math.max(0,1-(y-A)/6))]}let p=$,x=$;const w=i[2]>1?i:h;if(w[2]>1&&a.arcPads.length){const f=a.arcPads.map(q);let m=1e9,y=-1e9,A=1e9,K=-1e9;for(const F of f)m=Math.min(m,F[0]),y=Math.max(y,F[0]+F[2]),A=Math.min(A,F[1]),K=Math.max(K,F[1]+F[3]);const et=K-A>(y-m)*.8;if(et){const F=f[0];m=w[0]+8,y=w[0]+w[2]-8,A=F[1],K=F[1]+F[3]}if(w===i&&!et){const F=et?f[0][1]-64:(A+K)/2,ct=et?f[0][1]-16:w[1]+w[3]-36,wt=(y-m)/2+20,Mt=Math.max(12,ct-F),Bt=(wt*wt+Mt*Mt)/(2*Mt);p=[(m+y)/2,ct-Bt,Bt,et?32:46]}else{const F=Math.max(40,(y-m)/2),ct=et?10:30,wt=(F*F+ct*ct)/(2*ct);p=[(m+y)/2,(A+K)/2-ct+wt,wt,(K-A)/2+(et?22:26)]}const xt=g>=9?1:a.hero?g<1.6?0:Math.min(1,(g-1.6)/.9):1,Kt=xt<.5?4*xt*xt*xt:1-Math.pow(-2*xt+2,3)/2;x=et&&w===i?$:[m-20,y+20,Kt,1]}const R=(f,m)=>[n*f[0]%(m*64),n*f[1]%(m*64)],T=R([2.2,.5],100),_=R([3.4,-.4],180),P=R([4.8,.7],300);let N=[0,0,0,300];if(!o&&d.state==="done"){a.swT||(a.swT=t+5e3,a.swDir=1,a.swC=0),t>a.swT+5200&&(a.swT=t+11e3+Math.random()*6e3,a.swDir=Math.random()<.5?1:-1,a.swC=Math.random()<.6?0:1);const f=(t-a.swT)/5200;if(f>0&&f<1){const m=innerWidth,y=a.swDir>0?f:1-f;N=[-.35*m+y*1.7*m,Math.sin(Math.PI*f)*(.75+.25*Math.sin(f*9)),a.swC,v?130:Math.max(170,m*.13)]}}return a.vals={hero:i,win:h,tm:g,drop:U,sdrop:l,arc:p,arcX:x,rain:O,sw:N,dA:[T[0],T[1],_[0],_[1]],dB:[P[0],P[1],n*.01%100,n*.004%100],tw:n%1008,lane:n*15%(54*400)},a.vals}const j=t=>()=>G()[t],lt={u_dA:j("dA"),u_dB:j("dB"),u_side:()=>(G(),a.side),u_navr:()=>a.navr,u_acct:()=>a.acct,u_free:()=>a.free,u_hero:j("hero"),u_win:j("win"),u_arc:j("arc"),u_arcX:j("arcX"),u_m:()=>[G().tm,.55+.85*a.glow,a.en,a.gust],u_drop:j("drop"),u_sdrop:j("sdrop"),u_foc:()=>(G(),a.foc.rect),u_m2:()=>{const t=G();return[a.foc.a,t.lane,t.tw,s.active?1:0]},u_wk:()=>[1/(s.w*at),1/(s.h*at),0,0]};for(let t=0;t<vt;t++)lt["u_c"+t]=()=>(G(),q(a.cards[t]));for(let t=0;t<rt;t++)lt["u_p"+t]=()=>(G(),q(a.pads[t]));for(let t=0;t<ht;t++)lt["u_rn"+t]=()=>G().rain[t];lt.u_sw=j("sw");try{window.__pmoMonsoon={vals:()=>({...G(),side:a.side,navr:a.navr,free:a.free,cards:a.cards.map(q),pads:a.pads.map(q),moment:a.moment.state,glow:a.glow,nScan:a.nScan,scanMs:Math.round(a.scanMs),slabs:X.size,map:[s.w,s.h,s.active]}),wipe:(t,r,o,n)=>u(t,r,o,n,40),momentAt:t=>{a.forceTm=t}}}catch{}const Vt=()=>{const t=M.getAttribute("data-living-hero");return t==="gl"||t==="still"},Yt=()=>{const t=M.getAttribute("data-living-win");return t==="gl"||t==="still"};let bt=null,Lt=null;bt=Rt({where:"app",fragment:At(v,!0),uniforms:{...lt,u_org:()=>[0,0,innerWidth,innerHeight],u_skip:()=>Yt()?2:Vt()?1:0,u_wok:pt(()=>bt)},still:30,fallback:"#070A1C",scale:v?.4:.5,budget:v?22e4:9e5}),Lt=Rt({where:"hero",fragment:At(v),uniforms:{...lt,u_org:()=>{const t=G().hero;return[t[0]+1,t[1]+1,innerWidth,innerHeight]},u_skip:0,u_wok:pt(()=>Lt)},still:30,scale:"device"});let Pt=null;Pt=Rt({where:'[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',name:"win",alpha:!1,fragment:At(v),uniforms:{...lt,u_org:()=>{const t=G().win;return[t[0]+1,t[1]+1,innerWidth,innerHeight]},u_skip:0,u_wok:pt(()=>Pt)},still:30,scale:"device"}),D(50),setInterval(()=>{if(e.hidden||Z||st)return;const t=a.hero||a.win;if(!t||!t.el.isConnected)return;const r=t.el.getBoundingClientRect(),o=q(t);(Math.abs(r.top-o[1])>2||Math.abs(r.height-o[3])>2||Math.abs(r.left-o[0])>2)&&D(0)},1e3),a.onScan=()=>{if(!v||!bt)return;const t=a.side[2]>1;t!==a.drawer&&(a.drawer=t,t?bt.pause():bt.resume())};const jt=[240,180,106],Ut=[124,207,228];if(setInterval(()=>{if(e.hidden)return;const t=W()?0:(E()-ft)/1e3;for(const r of a.cards){const o=q(r),n=.5+.5*Math.sin(o[0]*.0042+o[1]*.0023+t*.05),i=Math.round(n*6)/6,h=jt.map((g,b)=>Math.round(g+(Ut[b]-g)*i)),d=`rgba(${h[0]},${h[1]},${h[2]},.26)`;r.edge!==d&&(r.edge=d,r.el.style.setProperty("--edge",d))}},500),!v){let t=0;const r=()=>{t=0;for(const d of e.querySelectorAll(".ms-bead"))(!d.__src||!d.__src.isConnected)&&d.remove();const o=e.querySelector(".recharts-area-curve, .recharts-line-curve"),n=o&&o.closest(".recharts-wrapper");if(!o||!n||!o.getAttribute("d"))return;let i=n.querySelector(":scope > .ms-bead");i||(i=e.createElement("i"),i.className="ms-bead",i.setAttribute("aria-hidden","true"),n.appendChild(i),i.__src=o,i.addEventListener("animationend",()=>i.classList.remove("ms-go")));const h=o.getAttribute("d");i.__d!==h&&(i.__d=h,i.style.offsetPath=`path("${h}")`)};new MutationObserver(()=>{t||(t=setTimeout(r,900))}).observe(e.body,{childList:!0,subtree:!0}),setInterval(()=>{if(e.hidden||W())return;const o=e.querySelector(".ms-bead");o&&!o.classList.contains("ms-go")&&o.classList.add("ms-go")},14e3)}}export{me as __monsoon,ue as default};
