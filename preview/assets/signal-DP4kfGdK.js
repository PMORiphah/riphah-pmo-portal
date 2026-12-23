import{c as ee,f as It}from"./kit2-CPpzmWiZ.js";import{a as ae,b as oe,e as re,G as ne,l as Ot}from"./living-DuGU7C9W.js";const Rt=12,pt=12,vt=6,ct=6,dt="cubic-bezier(.22,1,.36,1)",ie=Array.from({length:Rt},(L,e)=>`CARD(u_c${e})`).join(" "),se=Array.from({length:vt},(L,e)=>`RAIN(u_rn${e})`).join(" "),le=Array.from({length:vt},(L,e)=>`RAINB(u_rn${e})`).join(" "),ce=Array.from({length:pt},(L,e)=>`PAD(u_p${e})`).join(" "),Bt=(L,e)=>(L?`#define PHONE 1
`:"")+(e?`#define APP 1
`:"")+ne+`
const vec3 BASE = vec3(.019, .027, .058);   // #05070F night glass
const vec3 SLATE = vec3(.033, .045, .085);  // #080B16 the sidebar's glass
const vec3 AMB  = vec3(1., .62, .30);       // sodium street lights
const vec3 WARM = vec3(1., .84, .64);       // lit windows
const vec3 TEAL = vec3(.34, .80, .90);      // signage, wet reflections
const vec3 RED  = vec3(1., .28, .33);       // tail lights
uniform vec4 u_org; uniform float u_skip; uniform float u_wok;
uniform vec4 u_dA; uniform vec4 u_dB;       // drift (css px): grid 90 xy, grid 160 xy | grid 260 xy, fog xy (/1000)
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_free;
uniform vec4 u_hero; uniform vec4 u_win; uniform vec4 u_rv;
${Array.from({length:Rt},(M,$)=>`uniform vec4 u_c${$};`).join("")}
${Array.from({length:pt},(M,$)=>`uniform vec4 u_p${$};`).join("")}
${Array.from({length:vt},(M,$)=>`uniform vec4 u_rn${$};`).join("")}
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
#ifdef PHONE
#define KERB .955
#else
#define KERB .958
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
    if (band > 0.) dn = smoothstep(.70, .93, yc) * (1. - smoothstep(GYE, GYE + .14, yc)) * band * (u_hero.z > 1. ? 1. - smoothstep(KERB - .012, KERB + .004, yc) : 1.);   // a band follows the cell's height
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
  vec3 c = mix(AMB, RED, .08) * (.22 * exp(-sq((yy - 1.05) / .34)) + .045 * exp(-sq((yy - .7) / .3))) * sky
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
    float dy = (yy - (u_hero.z > 1. ? KERB - .016 : .96)) / GYK - y0 + 5.;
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
  ${ie}
  if (dm < -3.) { gl_FragColor = vec4(BASE, 1.); return; }
  float tm = u_m.x;
  float side = inR(q, u_side);
  float inHero = u_hero.z > 1. && sdR(q, u_hero, 18.) < 0. ? 1. : 0.;
  float inWin = u_win.z > 1. && sdR(q, u_win, 14.) < 0. ? 1. : 0.;
#ifndef APP
  // a window's own canvas is clipped by its frame (CSS): no second, jagged edge in here
  inHero = u_hero.z > 1. ? 1. : 0.; inWin = u_hero.z > 1. ? 0. : (u_win.z > 1. ? 1. : 0.);
#endif
  float glass = max(inHero, inWin);
  float pm = 1.;
  ${ce}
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
  ${se}
  clearT = max(clearT, rainC);
  if (glass > .5 && SMALLW < .5) { rv = rivulet(q, rh); clearT = max(clearT, rv.x * (u_org.z < 720. ? .38 : .5)); }
#endif
  float clearAll = max(max(clearW, arcC), clearT);
  float fog = fogF * (1. - clearAll) + fogF * regrow;
  if (glass > .5) fog = max(fog, (1. - clearAll) * ((u_org.z < 720. ? .68 : .70) + .26 * smoothstep(.2, .8, fb)) * breath);
  // the phone's art band: a hand has wiped a wide stripe across the city (the figures below sit on the fog)
  if (inHero > .5 && u_org.z < 720.) { float yb = yOf(q); fog *= 1. - .55 * smoothstep(.66, .80, yb + wn * .06) * (1. - smoothstep(.98, 1.07, yb + wn * .06)); }
  fog = max(fog, streak * .55 * max(fogF, .6));
#ifndef APP
  if (inHero > .5) fog *= 1. - .50 * smoothstep(.70, .90, yOf(q) + wn * .05);   // low in the window the glass runs with water and stays clear
#endif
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
    ${le}
    if (rh.z > .5) drop(q, rh.xy, rh.z, pm);
    if (u_drop.x > 0. && u_drop.w > .01) drop(q, dropHead(u_drop), 4.6, u_drop.w);
  }
#endif

  // ── the city beyond: once per pixel, through the drop's lens where there is one ──
  float lensK = DM * step(3.5, DR / PX);   // a fine droplet keeps the fog's light; a lens drop is clear glass
  float fogE = fog * (1. - .55 * lensK);
  float blur = mix(mix(.10, 1., fog), .62, lensK);
  vec2 qs = mix(q, DQ, smoothstep(0., .25, lensK));
  float street = 0.;
#ifndef APP
  // the street itself, wet: below the kerb the same lights lie on the water, drawn long and broken by the rain running over it
  if (inHero > .5 && lensK < .2) { float yk = yOf(q) - KERB; if (yk > 0. && yOf(q) < GYE) { street = smoothstep(0., .012, yk);
    float rx = (vn(vec2(q.x * .010 + 3., q.y * .055 - u_m2.z * .16)) - .5) * (2. + 70. * yk) + (vn(vec2(q.x * .02, q.y * .13 + u_m2.z * .24)) - .5) * (1. + 12. * yk);
    qs = mix(q, vec2(q.x + rx, q.y - yk * 1.34 / GYK), step(0., yk)); } }
#endif
  vec3 L = glow(qs), B = pm > .02 && yOf(qs) < GYE + .3 ? (bokeh(qs, blur, glass * .10) + cityPts(qs, blur)) * pm : vec3(0.);
  L *= mix(.45, 1., pm);
  if (street > 0.) { float gl = vn(vec2(q.x * .009, q.y * .20 - u_m2.z * .26)); B *= mix(1., (.62 + .7 * smoothstep(.2, .8, gl)) * exp(-max(yOf(q) - KERB, 0.) * 7.), street); L *= mix(1., .62, street);
    B += AMB * .06 * exp(-sq((yOf(q) - KERB) / .005)) * (.4 + .6 * vn(vec2(q.x * .02, 4.))); }
  if (u_m.w > .01) B *= 1. + u_m.w * .3 * sin(q.x * .021 + q.y * .013 + u_time * 7.);
  vec3 sc = L * mix(1.10, .80, fogE) + B * mix(1.25, .74, fogE);
  sc = mix(sc, vec3(lum(sc)), .10 * fogE);
  // the fog scatters the city's light: a milky veil lit from behind, with the frosted grain of fine condensation
  float hz = vn(q * .0021 + vec2(u_dB.z * .3, 4.)), hz2 = fract(hz * 3.7 + fb);
  float mt = .5 * vn(vec2(q.x * .143 + q.y * .067, q.y * .143 - q.x * .067) + vec2(3.1, u_dB.w * 2.)) + .5 * vn(vec2(q.x * .21 - q.y * .27, q.y * .21 + q.x * .27) + 7.7);
  vec3 milk = vec3(.024, .030, .056) + mix(mix(AMB, TEAL, hz2), WARM, smoothstep(.4, .8, hz)) * (.008 + .014 * hz2) + L * .30 + B * .26;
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
    float cap = .115 + .07 * smoothstep(26., 4., u_side.x + u_side.z - q.x) + .05 * (u_free.z > 1. ? smoothstep(0., 26., q.y - u_free.y) * smoothstep(0., 22., u_free.y + u_free.w - q.y) : 0.);
    // the river enters the page from behind the sidebar's frame: its light spills over the edge
    if (u_rv.y > 1.) { float ex = u_side.x + u_side.z - q.x, my = clamp(q.y, u_rv.x, u_rv.x + u_rv.y), dy = q.y - my; float lx = exp(-ex / 7.) * .20 * exp(-sq(dy / 7.)) + exp(-ex / 34.) * .055 * exp(-sq(dy / 26.));
      col += vec3(.80, .84, .96) * lx * (.75 + .5 * vn(vec2(q.y * .11, u_m2.z * .8))) * u_rv.z; }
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
}`,fe={MONSOON:Bt,N_CARDS:Rt,N_PADS:pt};let Pt=null;function me(){if(Pt)return Pt;const L="signal",e=`html[data-theme="${L}"]`,M="#05070F",$="#0A0D1A",j="#080B16",k="#0C111F",St="#111827",E="#151C2E",a="#0F1524",R="#7CCFE4",et="#A9E2F0",D="#F0DDB4",wt="#6FB6FF",l="#4CDB8E",Ft="#6FE0E4",zt="#B79CFF",yt="#EEF1F6",gt="#CDD3DE",at="#B4BCCB",bt="#A0A9BA",m=w=>`rgba(255,255,255,${w})`,ot=w=>`rgba(5,7,15,${w})`,U=w=>`rgba(10,13,26,${w})`,V=`${e}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,$t=`${e} [data-tour="kpi-strip"] > div > div, ${e} [data-tour="health-cards"] > div > div, ${e} [data-kpi]:not(.ds-kcard) > div`,Tt=(w,O)=>w.split(", ").map(C=>C+O).join(", "),S=`${e} div:has(> [data-tour="detail-hero"])`,K="'Monsoon Fraunces','Fraunces',Georgia,serif",G="'Inter Tight','Inter',system-ui,sans-serif",kt="'JetBrains Mono','Geist Mono',monospace",_t='"opsz" 36, "SOFT" 100, "WONK" 0',rt=(()=>{let w=7;const O=()=>(w=w*16807%2147483647)/2147483647;let C="";for(let ht=0;ht<64;ht++){const it=(O()*240).toFixed(1),ft=(O()*360).toFixed(1),F=(.8+3.4*Math.pow(O(),2.4)).toFixed(2),P=F>1.6;C+=`<circle cx='${it}' cy='${ft}' r='${F}' fill='url(%23d)' stroke='rgba(0,0,0,.28)' stroke-width='${P?.6:.4}'/>`,C+=`<circle cx='${(it-F*.32).toFixed(1)}' cy='${(ft-F*.38).toFixed(1)}' r='${(F*(P?.26:.34)).toFixed(2)}' fill='rgba(235,242,255,${P?.75:.5})'/>`}return`url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='360'><defs><radialGradient id='d' cx='50%' cy='70%' r='60%'><stop offset='0' stop-color='rgba(240,190,130,.20)'/><stop offset='.7' stop-color='rgba(160,180,210,.10)'/><stop offset='1' stop-color='rgba(0,0,0,.25)'/></radialGradient></defs>${C}</svg>`.replace(/"/g,"'").replace(/</g,"%3C").replace(/>/g,"%3E")}")`})(),Q=w=>{let O=w;const C=()=>(O=O*16807%2147483647)/2147483647,nt=900,ht=["255,184,116","255,214,168","255,226,194","122,198,222","255,104,98"];let it="",ft="";ht.forEach((F,P)=>{ft+=`<radialGradient id='c${P}'><stop offset='0' stop-color='rgba(${F},.62)'/><stop offset='.66' stop-color='rgba(${F},.70)'/><stop offset='.86' stop-color='rgba(${F},.42)'/><stop offset='1' stop-color='rgba(${F},0)'/></radialGradient>`});for(let F=0;F<74;F++){const P=Math.pow(C(),1.9),At=nt*Math.pow(C(),.66),Lt=173-112*P*(.35+.65*At/nt),Dt=C()>.86,Ct=Dt?12+13*C():2.4+6*C();it+=`<circle cx='${At.toFixed(1)}' cy='${Lt.toFixed(1)}' r='${Ct.toFixed(1)}' fill='url(%23c${C()*5|0})' opacity='${((Dt?.16:.15+.34*(1-P))*(.06+.94*Math.pow(At/nt,1.3))).toFixed(2)}'/>`}return`url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='${nt}' height='180'><defs>${ft}</defs>${it}</svg>`.replace(/</g,"%3C").replace(/>/g,"%3E")}")`},I=['[data-br="hero"]','[data-pa="hero"]','[data-pp="hero"]','[data-pt="hero"]'].map(w=>`${e} ${w}`);return Pt={key:L,name:"Monsoon",mode:"dark",group:"2.0",blurb:"Rain on night glass and warm lamplight. The budget runs through the year as a river.",swatch:{side:j,page:M,hero:"#0C111F",accent:R,line:D},fonts:[It("Monsoon Fraunces","v2/signal-fraunces.woff2","100 900"),It("Inter Tight","v2/inter-tight.woff2","100 900"),It("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:K,body:G,mono:kt},type:{display:{fontWeight:560,letterSpacing:"-0.01em"},h1:{fontWeight:560,letterSpacing:"-0.01em"},h2:{fontWeight:560,letterSpacing:"-0.01em"},h3:{fontFamily:G,fontWeight:650},metricXL:{fontFamily:G,fontWeight:620,letterSpacing:"-0.025em",fontVariantNumeric:"tabular-nums lining-nums"},metric:{fontFamily:G,fontWeight:620,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metricSm:{fontFamily:G,fontWeight:620,fontVariantNumeric:"tabular-nums lining-nums"},label:{fontFamily:G,fontWeight:600,fontSize:10.5,letterSpacing:"0.07em"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:8,md:12,lg:16,xl:20},brand:{navy:"#151D33",navyDeep:"#0A0F1E",blue:R,blueBright:wt,gold:D,goldDeep:"#D2B57C",goldText:D},data:{positive:l,info:wt,warning:"#FFB547",danger:"#FF7E6E",neutral:at,violet:zt,cyan:Ft},tokens:{page:$,pageAlt:M,surface:k,surfaceRaised:St,surfaceHi:E,surfaceFloat:a,surfaceOver:a,glass:a,sidebar:j,sidebarFg:"#E6ECF5",sidebarFgSoft:"#A5B0C4",sidebarFgOn:"#FFFFFF",sidebarName:"#E6ECF5",sidebarBorder:m(.07),sidebarHover:"rgba(124,207,228,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(5,7,15,0.74)",border:m(.07),borderStrong:m(.14),borderAccent:"rgba(124,207,228,.42)",text:yt,textSoft:gt,muted:at,dim:bt,onAccent:"#041219",inputBg:"#0A0E1A",inputBorder:m(.12),inputFocus:R,rowAlt:"transparent",rowHover:"rgba(240,180,106,.06)",rowActive:"rgba(124,207,228,.10)",shadowSm:"0 1px 2px rgba(0,0,0,.5)",shadow:`inset 0 1px 0 ${m(.05)}, 0 0 0 1px var(--edge, ${m(.07)}), 0 16px 32px -20px rgba(0,0,0,.85)`,shadowLg:`inset 0 1px 0 ${m(.06)}, 0 0 0 1px ${m(.08)}, 0 30px 60px -28px rgba(0,0,0,.9)`,glowSoft:w=>`0 0 0 1px ${w}40, 0 10px 26px -12px ${w}66`,glowRingHover:w=>`0 0 0 1px ${w}66, 0 14px 30px -12px ${w}66`,wash:"14",washStrong:"24",badge:"22",ring:"4D",glow:"38",goldText:D,cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"rgba(8,11,22,0.62)",heroBorder:m(.08),heroFg:yt,heroFgSoft:gt,heroFgMuted:at,heroFgDim:bt,heroDivider:m(.1),heroAccent:"#FFF6EA",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:R,blueBright:et,gold:D},css:ee(L,{tip:a,navActive:"linear-gradient(90deg, rgba(124,207,228,.16), rgba(124,207,228,.05))",navShadow:"inset 0 0 0 1px rgba(124,207,228,.22)",navOn:"#FFFFFF",rail:R,railGlow:`0 0 8px ${R}, 0 0 18px rgba(124,207,228,.6)`,tile:"transparent",icon:et,hoverIcon:"#D8F2F9",hoverTile:"transparent",tabOn:et,tabArt:""})+oe(L,{see:{shell:"transparent",page:"rgba(7,10,28,.32)"},tilt:!1})+re(L,{rise:10,ms:640,step:45,ease:dt})+`
${e} body { background: ${M} !important; }
${e} .pmo-grid { display: none !important; }
:where(${e}) :where(button, input, select, textarea) { font-family: ${G}; }   /* controls without a face of their own speak in the theme's, not the browser's */
${e} ::selection { background: rgba(124,207,228,.4); color: #FFFFFF; }
${e} { --edge: ${m(.07)}; --glow: .35; --ms-city: ${Q(41)}; }
${e}[data-ms-street="1"] { --ms-city: ${Q(977)}; }
${e}[data-ms-street="2"] { --ms-city: ${Q(5153)}; }
${e}[data-ms-street="3"] { --ms-city: ${Q(20011)}; }
${e} body > canvas, ${e} .pmo-scan > canvas { animation: msIn .6s ease-out both; }
@keyframes msIn { from { opacity: 0 } }
/* entrances rise like condensation: the last rows first, the header last */
${e}[data-enter] [data-tour="kpi-strip"] > div:nth-child(n) > div { animation-delay: calc(var(--ms-rev, 0) * 45ms) !important; }

/* ── the canvas draws the sidebar glass, the header and the windows while it is live ── */
${V} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${V} [data-sidebar] { background: ${j} !important; } }
${V} [data-tour="hero"], ${V} [data-tour="projects-hero"], ${V} ${S.slice(e.length+1)} { background: transparent !important; }
${e} [data-tour="hero"] > .pmo-scan { background: none; }

/* ── sidebar: wet plum glass ── */
${e} [data-sidebar] { border-right: none !important; box-shadow: 1px 0 0 rgba(124,207,228,.10), 12px 0 32px -20px rgba(0,0,0,.9) !important; }
${e} [data-sidebar]::before { background: linear-gradient(90deg, transparent calc(100% - 1px), rgba(200,230,255,.14)); }
${e} [data-sidebar]::after { background-image: ${rt}; background-size: 240px 360px; background-position: 6px 40px; opacity: 1;
  /* the condensation gathers along the frame, never on a label: a margin strip on each side, faded under the brand and the account card */
  -webkit-mask-image: linear-gradient(90deg, #000 0, #000 7px, transparent 16px, transparent calc(100% - 54px), #000 calc(100% - 30px)), linear-gradient(180deg, transparent 0 92px, #000 150px, #000 calc(100% - 230px), transparent calc(100% - 180px));
  -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, #000 0, #000 7px, transparent 16px, transparent calc(100% - 54px), #000 calc(100% - 30px)), linear-gradient(180deg, transparent 0 92px, #000 150px, #000 calc(100% - 230px), transparent calc(100% - 180px)); mask-composite: intersect; }
${e} [data-sidebar] [data-nav] { position: relative; transition: background-color .5s ${dt}, color .25s ease !important; }
${e} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(124,207,228,.06) !important; }
${e} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 2px !important; }
${e} [data-sidebar] [data-nav] svg { color: #A5B0C4; }
${e} [data-sidebar] button[aria-label$="sidebar"] { background: #101A2C !important; border-color: rgba(124,207,228,.25) !important; color: #E6ECF5 !important; }
${e} [data-tour="account-tools"] [data-acct-avatar] { background: radial-gradient(circle at 35% 30%, ${et}, ${R} 55%, #2C7F95) !important; color: #041219 !important; box-shadow: 0 0 0 2px rgba(8,11,22,.9), 0 0 14px rgba(124,207,228,.45) !important; }
${e} [data-role-label] { color: #D8F2F9 !important; background: rgba(124,207,228,.14) !important; box-shadow: inset 0 0 0 1px rgba(124,207,228,.28); }
${e} [data-tour="brand"] div[style*="width: 13px"], ${e} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${R}, ${D}) !important; box-shadow: 0 0 6px rgba(124,207,228,.6); }

/* ── phone tab bar: neon bokeh through wet glass (CSS only) ── */
${e} #pmo-bottom-tabs { background: ${j} !important; border-top: none !important; box-shadow: 0 -1px 0 rgba(124,207,228,.18), 0 -12px 30px -16px rgba(0,0,0,.9) !important; }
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
${e} #pmo-bottom-tabs button.pmo-hot { color: ${et} !important; }
${e} #pmo-bottom-tabs .pmo-live-dot { width: 14px !important; height: 2px !important; border-radius: 2px !important; background: ${R} !important; box-shadow: 0 0 6px ${R}, 0 3px 0 -1px rgba(240,180,106,.35) !important; }
${e} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${e} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(4,5,14,.55) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass, one neon seam ── */
${e} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${e} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, rgba(124,207,228,.5), rgba(240,180,106,.28) 45%, ${m(.04)}); }
${e} [data-tour="page-title"] { font-family: ${K} !important; font-weight: 560 !important; font-variation-settings: ${_t}; letter-spacing: -0.01em !important; }
${e} [data-pt="toolbar"] { background: ${U(.92)} !important; }
${e} .pmo-page h2, ${e} .pmo-page h1 { font-variation-settings: ${_t}; }

/* ── the dashboard header: a wiped window ── */
${e} [data-tour="hero"] { border-color: ${m(.09)} !important; box-shadow: inset 0 1px 0 ${m(.07)}, 0 0 0 1px rgba(124,207,228,.08), 0 30px 60px -36px rgba(0,0,0,.95) !important; }
${e} [data-tour="hero"] .pmo-verdict { font-family: ${K} !important; font-weight: 560 !important; font-variation-settings: "opsz" 72, "SOFT" 100, "WONK" 0; letter-spacing: -0.01em; }
@media (min-width: 900px) { ${e} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; } ${e} [data-tour="hero"] { padding-bottom: 42px !important; padding-top: 18px !important; } }
@media (min-width: 900px) and (max-width: 1420px) { ${e} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; } }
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
${e} [data-tour="projects-hero"], ${S} { border-color: ${m(.08)} !important; box-shadow: inset 0 1px 0 ${m(.06)}, 0 0 0 1px rgba(124,207,228,.06), 0 24px 48px -32px rgba(0,0,0,.9) !important; }
${e} [data-tour="projects-hero"] > * { position: relative; }
${e} [data-tour="projects-hero"], ${S} { transform: none !important; isolation: isolate; }
${e} [data-tour="projects-hero"] > canvas, ${S} > canvas { animation: msIn .6s ease-out both; }
${S} > *:not(.pmo-drift) { position: relative; }
${e} [data-tour="projects-hero"]::before { background: none !important; }

/* ── KPI cards: dark wet-slate panels; a water sheen on a backplate that tilts, the figures stay flat ── */
${$t} { background: linear-gradient(180deg, #131A2A 0%, #0E1421 62%, #0C111D 100%) !important; border-color: transparent !important; isolation: isolate; transform: none !important;
  box-shadow: inset 0 1px 0 ${m(.06)}, 0 0 0 1px var(--edge, ${m(.07)}), 0 16px 30px -18px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
${Tt($t,"::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(calc(168deg + var(--tilt-y, 0deg) * 7), ${m(.075)} 0%, ${m(.018)} 22%, transparent 40%, transparent 72%, rgba(240,180,106,.045) 100%) !important;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${Tt($t,"::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(180px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(240,180,106,.07), transparent 70%); opacity: 0; transition: opacity .4s ease; }
${e} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${e} [data-tour="health-cards"] > div > div[data-spot]::after, ${e} [data-kpi] > div[data-spot]::after { opacity: 1; }
${e} [data-tour="kpi-strip"] > div > div > div[style*="height: 2px"][style*="top: 0px"], ${e} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] { transition: background .4s ease, box-shadow .4s ease; }
${e} [data-kpi] > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"], ${e} [data-tour="kpi-strip"] > div > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { background: ${D} !important; box-shadow: 0 0 8px rgba(240,180,106,.8) !important; }
${e} .pmo-near > .pmo-cursor-light, ${e} .pmo-near > .pmo-sheen { display: none !important; }
${e} [data-ms-slab] { box-shadow: inset 0 1px 0 ${m(.05)}, 0 0 0 1px var(--edge, ${m(.07)}), 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
${e} [data-ms-slab]:not([style*="gradient"]) { background-image: linear-gradient(180deg, rgba(150,186,226,.052), rgba(150,186,226,0) 130px), linear-gradient(0deg, rgba(240,196,130,.040), rgba(240,196,130,0) 110px) !important; }
/* KPI labels are never cut: the icon sits above the label (the label gets the card's whole width) and the pencil floats
   in the corner, shown on hover / focus (always on touch) */
${e} [data-kpi] .pmo-near { padding-left: 16px !important; padding-right: 14px !important; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] { align-items: flex-start !important; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child { flex-direction: column; align-items: flex-start !important; gap: 9px !important; flex: 1 1 auto; min-width: 0; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child > div[title] { font-size: 10px !important; letter-spacing: .055em !important; line-height: 1.25 !important; overflow-wrap: normal; word-break: keep-all; }
${e} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "] { position: absolute !important; top: 12px; right: 10px; width: 26px !important; height: 26px !important; z-index: 2; background: ${E} !important; border-color: ${m(.1)} !important; }
@media (hover: hover) and (pointer: fine) {
  ${e} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "][style*="opacity: 0.4"] { opacity: 0 !important; }
  ${e} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
  /* row actions wait for the row's hover (or keyboard focus) instead of sitting at 40 % on every row */
  ${e} td > div[style*="opacity: 0.4"] { opacity: 0 !important; }
  ${e} td > div[style*="opacity: 0.4"]:focus-within { opacity: 1 !important; }
}
/* the card hint "View projects" reads at rest (the app dims it to 55 %) */
${e} .pmo-near > div[style*="opacity: 0.55"], ${e} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; }
${e} .pmo-near > div[style*="opacity: 1"][style*="color: rgb(160, 169, 186)"], ${e} .pmo-near button[data-opens][style*="opacity: 1"] { color: ${gt} !important; }
@media (max-width: 1400px) { ${e} [data-kpi] .pmo-near > div[style*="white-space: nowrap"][style*="font-size: 30px"] { font-size: 26px !important; } }
/* the dashboard gaps widen so the window shows between the cards */
${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 12px !important; }
${e} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(116px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 24px !important; } }
${e} [role="tooltip"], ${e} .recharts-tooltip-wrapper > div { background: ${a} !important; border: 1px solid ${m(.1)} !important; box-shadow: inset 0 1px 0 ${m(.06)}, 0 0 0 1px rgba(124,207,228,.10), 0 24px 48px -20px rgba(0,0,0,.95) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${e} button { transition: scale .3s ${dt}, background-color .2s, color .2s, box-shadow .3s !important; }
${e} button:active { scale: .975; }
${e}[data-calm] button:active { scale: none; }
/* primary buttons are neon orchid with dark ink (the app writes white on them) */
${e} button[style*="background: rgb(124, 207, 228)"], ${e} button[style*="background: rgb(111, 182, 255)"] { color: #041219 !important; box-shadow: inset 0 1px 0 ${m(.35)}, 0 0 0 1px rgba(124,207,228,.6), 0 8px 22px -8px rgba(124,207,228,.7) !important; }
${e} button[style*="background: rgb(124, 207, 228)"] span, ${e} button[style*="background: rgb(111, 182, 255)"] span { color: #041219 !important; }
/* loose text over the window sits on a feathered scrim plate */
${e} [data-tour="tab-strip"] { background: linear-gradient(180deg, ${U(.98)}, ${U(.94)}); border-radius: 0; border-bottom-color: ${m(.1)} !important; isolation: isolate; box-shadow: 24px 0 0 ${U(.96)}, -24px 0 0 ${U(.96)}, 0 14px 20px -16px rgba(0,0,0,.8); }
${e} .pmo-page h2, ${e} .pmo-page h3, ${e} [data-tour="projects-filters"] *, ${e} [data-legend] * { text-shadow: 0 0 14px ${ot(.95)}, 0 0 4px ${ot(.95)}; }
${e} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${U(.92)} !important; }
/* inside a card there is nothing to hide from: rows and links lie straight on the card */
${e} .pmo-page [data-ms-slab] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; }
/* tinted (accent) buttons over the window: an opaque base, the tint drawn on top from the button's own ink */
${e} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(10, 13, 26"]) { background: #0A0E1A !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 13%, transparent) !important; }
${e} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(10, 13, 26"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 20%, transparent) !important; }
/* badges and initials that keep AA at rest */
${e} .past-dot { animation: msDot 2.6s ease-in-out infinite !important; }
@keyframes msDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(240,180,106,0), 0 2px 8px -1px rgba(240,180,106,.5) } 50% { box-shadow: 0 0 0 4px rgba(240,180,106,.16), 0 2px 10px -1px rgba(240,180,106,.75) } }
${e}[data-calm] .past-dot { animation: none !important; }
${e} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: radial-gradient(circle at 35% 30%, #FFE2BC, ${D} 55%, #B9772F) !important; color: #1A1206 !important; box-shadow: inset 0 1px 0 ${m(.5)}, 0 0 0 1px rgba(240,180,106,.35), 0 0 18px -4px rgba(240,180,106,.6); }
${e} [style*="color: rgb(74, 155, 224)"] { color: #8CC2F2 !important; }
${e} [data-tour="risk-header"] { color: ${at} !important; text-shadow: 0 0 10px ${ot(.95)}, 0 0 4px ${ot(.95)}, 0 0 2px ${ot(.95)}; }
${e} [data-tour="risk-header"] span[style*="rgb(229, 72, 77)"] { color: #FF8F8A !important; }
/* notification counts: a red deep enough for their white figure */
${e} [style*="color-mix(in srgb"][style*="90, 0, 24"], ${e} [style*="color-mix(in srgb"][style*="#5A0018"] { background: #B9423F !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${e} span[style*="background: rgb(255, 126, 110)"], ${e} div[style*="background: rgb(255, 126, 110)"], ${e} span[style*="background: rgb(255, 106, 92)"], ${e} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── page headers: the same pane, drops of rain gathering on its far side, street light along the sill ── */
${e} [data-page-hero] { border-color: ${m(.08)} !important; background: linear-gradient(180deg, rgba(14,19,34,.86), rgba(9,12,23,.90)) !important; }
${e} [data-page-hero]::before { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
  background: linear-gradient(0deg, rgba(240,180,106,.20) 0, transparent 1.5px), var(--ms-city) right bottom / auto min(180px, 100%) no-repeat, radial-gradient(46% 90% at 88% 118%, rgba(240,170,90,.17), transparent 70%), radial-gradient(34% 80% at 60% 122%, rgba(124,207,228,.10), transparent 70%); }
/* every page header is this one pane of glass: the drawn rings behind the buttons go */
${e} [data-page-hero] > svg[aria-hidden], ${I.map(w=>`${w} > svg[aria-hidden]`).join(", ")} { display: none; }
${I.join(", ")} { box-shadow: inset 0 0 0 1px ${m(.08)}, 0 18px 40px -26px rgba(0,0,0,.9) !important;
  background: linear-gradient(0deg, rgba(240,180,106,.20) 0, transparent 1.5px), var(--ms-city) right bottom / auto 180px no-repeat, radial-gradient(46% 90% at 88% 118%, rgba(240,170,90,.17), transparent 70%), radial-gradient(34% 80% at 60% 122%, rgba(124,207,228,.10), transparent 70%), linear-gradient(180deg, #0E1322, #090C17) !important; }
/* the project's budget columns: SU, DF and approved in their own light too */
${e} .evm-wf .evm-growy[style*="linear-gradient"] { background: linear-gradient(180deg, ${l}, #2E9F66) !important; box-shadow: none !important; }
${e} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.22)"] { background: ${D} !important; }
${e} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.4)"] { background: ${wt} !important; }
${e} [data-page-hero]::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit; background-image: ${rt}; background-size: 200px 300px; opacity: .9;
  -webkit-mask-image: linear-gradient(90deg, transparent 58%, rgba(0,0,0,.5) 80%, #000), linear-gradient(180deg, #000 60px, transparent 150px); -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, transparent 58%, rgba(0,0,0,.5) 80%, #000), linear-gradient(180deg, #000 60px, transparent 150px); mask-composite: intersect; }
${e} .ds-kcard { background: linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.028)), rgba(9,12,23,.72) !important; box-shadow: inset 0 1px 0 ${m(.06)} !important; }

/* ── the living budget: no box. The river runs over the page's own glass, from the sidebar to the edge of the window ── */
${e} [data-tour="kpi-strip"] > [data-living="river"] { margin-top: -16px; margin-inline: calc(-1 * var(--ms-bleed, 24px)); background: transparent !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; }

/* ── tab strip: an orchid neon tube with a cyan reflection, gliding 520 ms ── */
${e} [data-tour="tab-strip"] > div:last-child { height: 2px !important; border-radius: 2px !important; background: ${R} !important;
  box-shadow: 0 0 6px ${R}, 0 0 16px rgba(124,207,228,.55), 0 3px 0 -1px rgba(240,180,106,.3) !important;
  transition: left .52s ${dt}, width .52s ${dt} !important; }
${e} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; transition: color .3s ease !important; }

/* ── projects register: a header plate; a cyan wash condenses up the row from its bottom edge ── */
${e} table { font-feature-settings: 'tnum', 'lnum'; }
${e} .pmo-page table { background-color: ${k}; }
${e} table thead th { background: #0A0E1A !important; color: ${at} !important; font-family: ${G} !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .07em !important; box-shadow: inset 0 -1px 0 ${m(.08)} !important; border-bottom-color: transparent !important; }
${e} table tbody td { border-bottom-color: ${m(.05)} !important; }
${e} table tbody tr > td { background-image: linear-gradient(0deg, rgba(240,180,106,.085), rgba(240,180,106,.02) 70%, transparent); background-size: 100% 0%; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-size .4s ${dt}, background-color .3s ease !important; }
${e} table tbody tr:hover > td { background-size: 100% 100%; }
${e} table tbody tr:hover > td:first-child { box-shadow: inset 2px 0 0 ${R}; }
${e} table td[style*="monospace"], ${e} table td code { font-family: ${kt} !important; color: ${gt} !important; }

/* ── charts: neon strokes with a still glow, the area condenses up from the baseline, a cyan bead at the end ── */
${e} .recharts-cartesian-grid line { stroke: ${m(.06)} !important; stroke-dasharray: 2 6; }
${e} .recharts-cartesian-grid-vertical line, ${e} .recharts-cartesian-axis-line, ${e} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${e} .recharts-cartesian-axis-tick-value, ${e} .recharts-cartesian-axis-tick text { fill: ${at} !important; font-variant-numeric: tabular-nums; }
${e} .recharts-line-curve, ${e} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; filter: drop-shadow(0 0 4px rgba(124,207,228,.35)) drop-shadow(0 0 1px rgba(255,255,255,.25)); }
${e} #pmoActualFill stop:first-child { stop-opacity: .26; }
${e} #pmoActualFill stop:last-child { stop-opacity: 0; }
${e} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${e} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 rgba(255,255,255,.22)); }
${e} [data-tour="perf-filters"] button > span { opacity: .85 !important; }
/* initials on an account card: the disc is lit from above, so dark letters stay clear on it */
${e} [data-user-card] > div:nth-of-type(1) > div:first-child > div:first-child { box-shadow: inset 0 0 0 40px rgba(255,255,255,.17), inset 0 1px 0 ${m(.5)}, 0 0 0 2px ${k}, 0 0 0 3.5px ${m(.16)} !important; }
${e} .recharts-surface { overflow: visible; }
/* a phone's top ten: a long stage name wraps under its dots, it never runs into the amount */
@media (max-width: 560px) { ${e} .ds-top-row { grid-template-columns: 24px minmax(0,1fr) auto !important; gap: 9px !important; }
  ${e} .ds-top-row > span:nth-child(2) > span:first-child > span:nth-child(2) { flex-shrink: 1 !important; flex-wrap: wrap; gap: 2px 7px !important; min-width: 0; } }
${e} .recharts-sector { stroke: ${k} !important; stroke-width: 2px; }
${e} .recharts-tooltip-cursor { fill: rgba(124,207,228,.06) !important; stroke: rgba(124,207,228,.25); }
${e} .recharts-reference-line line { stroke: ${D} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${e}[data-enter] .recharts-area-area, ${e}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${dt} .1s backwards; }
${e}[data-enter] .recharts-line-curve, ${e}[data-enter] .recharts-area-curve { animation: msDraw .8s ${dt} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* ── reduced motion: the still frame ── */
${e}[data-calm] #pmo-bottom-tabs::before { animation: none !important; }

/* ── phone ── */
@media (max-width: 719px) {
  ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 14px !important; }
  ${e} [data-tour="tab-strip"] { background: linear-gradient(90deg, transparent, ${U(.95)} 18px); box-shadow: none; }
  ${e} [data-tour="hero"] { padding-top: 168px !important; padding-bottom: 22px !important; }
}
`,live(w){ae(w,{see:$,tiltMax:3,magnet:'button[style*="background: rgb(124, 207, 228)"], button[style*="background: rgb(111, 182, 255)"]'}),de(w)}},Pt}function de(L){if(typeof document>"u")return;const e=document,M=e.documentElement,$=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,j=()=>M.hasAttribute("data-calm")||!!L.calm,k=()=>performance.now(),St=k(),E=[0,0,0,0],a={cards:[],pads:[],arcPads:[],side:E,navr:E,acct:E,free:E,hero:null,win:null,st:new Map,lastF:-1e9,vals:null,foc:{el:null,a:0,v:0,rect:E,rec:null},glow:.35,glowT:.35,glowCss:-1,vel:0,en:0,gust:0,gustT:-1e9,drop:null,sdrop:null,nextDrop:0,nextSDrop:0,rain:[],nextRain:0,moment:{state:"wait",t0:0,stopAt:0,from:0}},R="pmo-v2-moment-signal";let et=!1;try{et=!!sessionStorage.getItem(R)}catch{}(et||window.__PMO_SIM__)&&(a.moment.state="done");const D=t=>{if(!t)return;let o=t.approvedShare!=null?+t.approvedShare:+t.total_projects>0?(+t.approved_count||0)/+t.total_projects:NaN;isFinite(o)&&(a.glowT=Math.max(0,Math.min(1,o))),j()&&(a.glow=a.glowT)};addEventListener("pmo:portfolio",t=>D(t.detail)),window.__PMO_PORTFOLIO__&&D(window.__PMO_PORTFOLIO__);try{const t=window.fetch;if(t&&!t.__monsoon){const o=function(r){const n=t.apply(this,arguments);try{const i=typeof r=="string"?r:r&&r.url||"";/portfolio_dashboard/.test(i)&&n.then(h=>{try{h.clone().json().then(p=>D(Array.isArray(p)?p[0]:p)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return n};o.__monsoon=!0,window.fetch=o}}catch{}const wt=2.5,l={w:0,h:0,R:null,G:null,U:null,ver:0,packed:-1,active:!1,lx:-1,ly:-1,lt:0},Ft=()=>{const t=Math.ceil(innerWidth/ct)+2,o=Math.ceil(innerHeight/ct)+2;t===l.w&&o===l.h||(l.w=t,l.h=o,l.R=new Float32Array(t*o),l.G=new Float32Array(t*o),l.U=new Uint8Array(t*o*2),l.ver++,l.active=!1)};Ft();const zt=(t,o,r)=>{const n=t/ct,i=o/ct,h=r/ct,p=Math.max(0,Math.floor(n-h)),b=Math.min(l.w-1,Math.ceil(n+h)),x=Math.max(0,Math.floor(i-h)),c=Math.min(l.h-1,Math.ceil(i+h));for(let N=x;N<=c;N++)for(let H=p;H<=b;H++){const Z=Math.hypot(H-n,N-i)/h;if(Z>=1)continue;const s=Math.max(0,Math.min(1,(Z-.5)/.5)),d=1-s*s*(3-2*s),g=N*l.w+H;d>l.R[g]&&(l.G[g]=l.R[g]<l.G[g]*.4?d:Math.max(l.G[g],d),l.R[g]=d)}l.active=!0,l.ver++},yt=(t,o,r,n,i)=>{const h=Math.hypot(r-t,n-o),p=Math.max(1,Math.ceil(h/(ct*.8)));for(let b=1;b<=p;b++)zt(t+(r-t)*b/p,o+(n-o)*b/p,i)},gt=t=>{if(!l.active)return;const o=Math.exp(-t/wt),r=l.R,n=l.G;let i=!1;for(let h=0;h<r.length;h++){const p=r[h];if(p>0){const b=p*o;b<.012?(r[h]=0,n[h]=0):(r[h]=b,i=!0)}}l.active=i,l.ver++},at=()=>{if(l.packed===l.ver)return;l.packed=l.ver;const t=l.R,o=l.G,r=l.U;for(let n=0,i=0;n<t.length;n++,i+=2)r[i]=t[n]*255|0,r[i+1]=o[n]*255|0},bt=(t,o,r)=>{if(j())return;const n=k();l.lx>=0&&n-l.lt<450?yt(l.lx,l.ly,t,o,r):zt(t,o,r),l.lx=t,l.ly=o,l.lt=n,Vt()},m=t=>{let o=null,r=null,n=-1,i=0,h=0;return()=>{const b=t(),x=b&&b.canvas;if(!x)return 0;let c=null;try{c=x.getContext("webgl")||x.getContext("experimental-webgl")}catch{}return!c||c.isContextLost()?(r=null,0):((x!==o||!r)&&(o=x,r=c.createTexture(),n=-1,i=h=0,c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,r),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),x.addEventListener("webglcontextrestored",()=>{r=null},{once:!0})),n!==l.ver&&(at(),n=l.ver,c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,r),c.pixelStorei(c.UNPACK_ALIGNMENT,1),i!==l.w||h!==l.h?(i=l.w,h=l.h,c.texImage2D(c.TEXTURE_2D,0,c.LUMINANCE_ALPHA,l.w,l.h,0,c.LUMINANCE_ALPHA,c.UNSIGNED_BYTE,l.U)):c.texSubImage2D(c.TEXTURE_2D,0,0,0,l.w,l.h,c.LUMINANCE_ALPHA,c.UNSIGNED_BYTE,l.U)),1)}},ot='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div',U=["rgb(12, 17, 31)","rgb(17, 24, 39)","rgb(21, 28, 46)","rgb(15, 21, 36)","rgb(10, 14, 26)"];let V=new WeakMap;const $t=t=>{if(V.has(t))return V.get(t);let o=null;for(let r=t.parentElement;r&&r!==e.body;r=r.parentElement){const n=getComputedStyle(r).overflowY;if((n==="auto"||n==="scroll")&&r.scrollHeight>r.clientHeight+2){o=r;break}}return V.set(t,o),o},Tt=t=>t?a.st.has(t)?a.st.get(t):t.scrollTop:0,S=(t,o)=>{const r=$t(t),n=r?r.scrollTop:0;return r&&a.st.set(r,n),{el:t,x:o.left,y:o.top,w:o.width,h:o.height,sc:r,st0:n}},K=t=>{if(!t)return null;let o=1e9,r=1e9,n=-1e9,i=-1e9;const h=e.createTreeWalker(t,NodeFilter.SHOW_TEXT),p=e.createRange();let b;for(;b=h.nextNode();){if(!b.nodeValue.trim())continue;p.selectNodeContents(b);const c=p.getBoundingClientRect();c.width&&(o=Math.min(o,c.left),r=Math.min(r,c.top),n=Math.max(n,c.right),i=Math.max(i,c.bottom))}const x=t.querySelector(".pmo-verdict-dot");if(x){const c=x.getBoundingClientRect();c.width&&(o=Math.min(o,c.left))}return n>o?{left:o,top:r,width:n-o,height:i-r}:null},G=new Set;function kt(){V=new WeakMap;const t=k();a.nScan=(a.nScan||0)+1,a.scanAt=t,Ft();const o=innerHeight,r=innerWidth,n=e.querySelector("[data-sidebar]");{const s=e.querySelector("[data-nav][aria-current]"),d=s&&s.getAttribute("data-nav")||"",g=String([...d].reduce((v,q)=>v*31+q.charCodeAt(0)>>>0,7)%4);M.getAttribute("data-ms-street")!==g&&M.setAttribute("data-ms-street",g)}if(n){const s=n.getBoundingClientRect(),d=s.right>4&&s.left<r-4&&s.width>40;a.side=d?[s.left,s.top,s.width,s.height]:E;const g=n.querySelectorAll("[data-nav]"),v=n.querySelector("nav"),q=n.querySelector('[data-tour="account-tools"]'),B=n.querySelector('[data-tour="brand"]'),_=q&&q.getBoundingClientRect(),W=B&&B.getBoundingClientRect();if(d&&g.length&&v){const Y=v.getBoundingClientRect(),f=g[g.length-1].getBoundingClientRect(),u=W&&W.height?W.top:Y.top;a.navr=[s.left,u,s.width,Math.max(Y.bottom,Math.min(s.bottom,f.bottom+6))-u];const y=f.bottom+6,A=_&&_.height?_.top-4:s.bottom;a.free=A-y>10?[s.left,y,s.width,A-y]:E}else a.navr=E,a.free=E;a.acct=d&&_&&_.height?[_.left,_.top,_.width,_.height]:E}else a.side=a.navr=a.acct=a.free=E;a.hero=null,a.win=null,a.pads=[],a.arcPads=[];const i=e.querySelector('[data-tour="hero"]');if(i){const s=i.getBoundingClientRect();if(s.height&&s.bottom>-40&&s.top<o+40){a.hero=S(i,s);const d=e.querySelector('[data-tour="hero"] .pmo-verdict'),g=d&&d.closest('[data-tour="hero"] > div'),v=e.querySelector('[data-tour="hero-cpi-hint"]'),q=e.querySelector('[data-tour="hero-spi-hint"]'),B=e.querySelector('[data-tour="hero-total"]');for(const _ of[g,v&&v.parentElement,q&&q.parentElement,B]){const W=K(_);if(W){const Y=S(_,W);a.pads.push(Y),a.arcPads.push(Y)}}}}if(!a.hero){const s=e.querySelector('[data-tour="projects-hero"]'),d=e.querySelector('[data-tour="detail-hero"]'),g=s||d&&d.parentElement;if(g){const v=g.getBoundingClientRect();if(v.height&&v.bottom>-40&&v.top<o+40)if(a.win=S(g,v),s)for(const q of s.children){const B=K(q);if(B&&B.width>4&&a.pads.length<pt-1){const _=S(q,B);a.pads.push(_),a.arcPads.push(_)}}else{const q=g.querySelector(":scope > button"),B=d.firstElementChild,_=d.lastElementChild;for(const f of[q,B,_!==B?_:null]){const u=K(f);u&&a.pads.push(S(f,u))}const W=d.querySelector("h2"),Y=K(W);Y&&a.arcPads.push(S(W,Y))}}}const h=e.querySelector('[data-tour="page-title"]');if(h&&a.pads.length<pt){const s=K(h.parentElement);s&&a.pads.push(S(h.parentElement,s))}const p=new Set(e.querySelectorAll(ot)),b=e.querySelector(".pmo-page");if(b)for(const s of b.querySelectorAll("div")){const d=s.style.background||s.style.backgroundColor;d&&U.some(g=>d.indexOf(g)===0||d.indexOf("linear-gradient")===0&&d.indexOf(g)>0&&d.indexOf(g)<40)&&p.add(s)}const x=[];for(const s of p){if(s.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"], [data-tour="projects-hero"]')||s.querySelector('[data-tour="detail-hero"]'))continue;const d=s.getBoundingClientRect();d.width<120||d.height<50||x.push({el:s,r:d})}const c=x.filter(s=>!x.some(d=>d!==s&&d.el.contains(s.el))),N=new Set;for(const{el:s}of c)N.add(s),s.hasAttribute("data-ms-slab")||s.setAttribute("data-ms-slab","");for(const s of G)N.has(s)||(s.removeAttribute("data-ms-slab"),s.style.removeProperty("--edge"),G.delete(s));for(const s of N)G.add(s);const H=[];for(const{el:s,r:d}of c)d.bottom<-o*.5||d.top>o*1.5||d.right<0||d.left>r||H.push(S(s,d));if(H.sort((s,d)=>_t(s)-_t(d)),a.cards=H.slice(0,Rt),b&&a.pads.length<pt){const s='[data-ms-slab], [data-tour="hero"], [data-tour="projects-hero"], [data-tour="tab-strip"], [data-tour="kpi-strip"], [data-tour="health-cards"], table, [role="tooltip"], [role="dialog"], .recharts-wrapper',d=[];for(const g of b.querySelectorAll('h1, h2, h3, [data-tour="risk-header"], [data-legend], [data-tour="projects-filters"], div[style*="text-transform: uppercase"], label')){if(g.closest(s)||d.some(q=>q.el.contains(g)))continue;const v=K(g);!v||v.width<8||v.top>o+40||v.top+v.height<-40||d.push({el:g,tb:v})}d.sort((g,v)=>Math.abs(g.tb.top-o/2)-Math.abs(v.tb.top-o/2));for(const{el:g,tb:v}of d){if(a.pads.length>=pt)break;a.pads.push(S(g,v))}}const Z=e.querySelectorAll('[data-tour="kpi-strip"] > div > div');Z.forEach((s,d)=>s.style.setProperty("--ms-rev",String(Z.length-1-d))),a.foc.el&&(a.foc.rec=a.cards.find(s=>s.el===a.foc.el)||null),C(),a.onScan&&a.onScan(),a.scanMs=(a.scanMs||0)+k()-t}const _t=t=>{const o=t.y,r=t.h,n=innerHeight;return o+r<0?-(o+r):o>n?o-n:0};let rt=0,Q=0;const I=(t=200)=>{rt&&t>60||(clearTimeout(rt),rt=setTimeout(()=>{rt=0,Q||(Q=requestAnimationFrame(()=>{Q=0,kt()}))},t))};let w=null;const O=new Set;function C(){if(!("ResizeObserver"in window))return;w||(w=new ResizeObserver(()=>I(120)));const t=new Set(a.cards.map(r=>r.el));a.hero&&t.add(a.hero.el),a.win&&t.add(a.win.el);const o=e.querySelector("[data-sidebar]");o&&t.add(o);for(const r of O)t.has(r)||(w.unobserve(r),O.delete(r));for(const r of t)O.has(r)||(w.observe(r),O.add(r))}new MutationObserver(t=>{const o=n=>n.nodeType===1&&!(n instanceof SVGElement)&&n.tagName!=="CANVAS"&&n.tagName!=="I"&&!r(n),r=n=>{const i=n.parentElement||n;return!!(i.closest&&i.closest('.recharts-wrapper, [role="tooltip"], .recharts-tooltip-wrapper'))};for(const n of t)if(!(n.target&&n.target.closest&&n.target.closest('.recharts-wrapper, [role="tooltip"], [data-ms-slab], '+ot))){for(const i of n.addedNodes)if(o(i)){I(220);return}for(const i of n.removedNodes)if(i.nodeType===1&&!(i instanceof SVGElement)&&i.tagName!=="CANVAS"&&i.tagName!=="I"){I(220);return}}}).observe(e.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>I(150),{passive:!0});let nt=0;e.addEventListener("scroll",t=>{const o=t.target,r=o&&o.nodeType===1?o:null;if(!r)return;const n=a.st.has(r)?a.st.get(r):r.scrollTop,i=r.scrollTop;a.st.set(r,i),a.vel=Math.max(-1,Math.min(1,a.vel+(i-n)/240)),k()-nt>700&&(nt=k(),I(260))},{passive:!0,capture:!0});const ht=t=>{j()||(a.gustT=k(),a.gustK=t,F(20))};new MutationObserver(t=>{for(const o of t)if(o.target.getAttribute&&o.target.getAttribute("aria-current")==="page"){ht(1),I(60),setTimeout(()=>I(0),1150);break}}).observe(e.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),e.addEventListener("click",t=>{t.target&&t.target.closest&&t.target.closest("[data-tab]")&&(ht(.6),setTimeout(()=>I(0),700))},{capture:!0,passive:!0});const it='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div';if(new MutationObserver(()=>{if($)return;const t=e.querySelector("[data-spot]"),o=t&&t.matches(it)?t:null;o!==a.foc.el&&(a.foc.el=o,a.foc.rec=o&&a.cards.find(r=>r.el===o)||null)}).observe(e.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),$){let t=0;addEventListener("touchstart",r=>{const n=r.touches[0];if(!n)return;l.lx=-1,bt(n.clientX,n.clientY,40);const i=r.target&&r.target.closest&&r.target.closest(it+", [data-ms-slab]");clearTimeout(t),i&&(t=setTimeout(()=>{a.foc.el=i,a.foc.rec=a.cards.find(h=>h.el===i)||null},450))},{passive:!0}),addEventListener("touchmove",r=>{const n=r.touches[0];n&&(bt(n.clientX,n.clientY,44),clearTimeout(t))},{passive:!0});const o=()=>{clearTimeout(t),a.foc.el=null,a.foc.rec=null,l.lx=-1};addEventListener("touchend",o,{passive:!0}),addEventListener("touchcancel",o,{passive:!0})}else addEventListener("pointermove",t=>{t.pointerType!=="touch"&&bt(t.clientX,t.clientY,40)},{passive:!0}),e.addEventListener("pointerleave",()=>{l.lx=-1},{passive:!0});const ft=()=>{const t=a.hero;if(!t||a.drop)return;const o=a.arcPads.map(h=>[h.x-t.x,h.x+h.w-t.x]).sort((h,p)=>h[0]-p[0]),r=[];let n=24;for(const[h,p]of o)h-n>40&&r.push([n+14,h-14]),n=Math.max(n,p);if(t.w-24-n>40&&r.push([n+14,t.w-24]),!r.length)return;const i=r[Math.random()*r.length|0];a.drop={x:i[0]+Math.random()*(i[1]-i[0]),y0:8+Math.random()*18,t0:k(),v:18+Math.random()*8}},F=t=>{const o=a.side;if(!(o[2]>1)||$)return;const r=t||110+Math.random()*60,n=o[1]+30+Math.random()*Math.max(10,o[3]-r-80);a.sdrop={x:o[0]+o[2]-9-Math.random()*6,y0:n,t0:k(),v:t?26:16,span:r}},P=(t,o,r,n)=>t&&t[2]>1&&o>t[0]-n&&o<t[0]+t[2]+n&&r>t[1]-n&&r<t[1]+t[3]+n,At=(t,o)=>{if(o<72||o>innerHeight-($?90:12)||t<6||t>innerWidth-6)return!1;for(const r of a.cards)if(P(z(r),t,o,14))return!1;for(const r of a.pads)if(P(z(r),t,o,20))return!1;return!(P(a.navr,t,o,0)||P(a.acct,t,o,4)||a.side[2]>1&&t<a.side[0]+a.side[2]&&!P(a.free,t,o,-8))},Lt=t=>{const o=z(a.hero)[2]>1?z(a.hero):z(a.win);for(let r=0;r<14;r++){let n,i;if(!(o[2]>1))return;if(n=o[0]+12+Math.random()*(o[2]-24),i=Math.max(o[1],0)+10+Math.random()*(Math.min(o[1]+o[3],innerHeight)-Math.max(o[1],0)-20),!!At(n,i)){a.rain.push({x:n,y:i,t0:t,r:($?4.2:3.4)+Math.random()*Math.random()*4.2}),a.rain.length>vt&&a.rain.shift();return}}},Dt=()=>{const t=a.moment;t.state==="run"&&(t.state="stop",t.stopAt=k(),t.from=Ct())};for(const t of["pointerdown","keydown","wheel","touchstart"])addEventListener(t,Dt,{passive:!0});const Ct=()=>{const t=a.moment;return t.state==="run"?Math.min(3,(k()-t.t0)/1e3):t.state==="stop"?Math.min(3,t.from+(3-t.from)*(k()-t.stopAt)/300):t.state==="done"?9:0},jt=()=>{const t=a.moment;if(t.state!=="done"){t.state="done";try{sessionStorage.setItem(R,"1")}catch{}setTimeout(()=>M.removeAttribute("data-ms-sweep"),900)}},z=t=>t?[t.x,t.y-(Tt(t.sc)-t.st0),t.w,t.h]:E;let Nt=k();function Vt(){k()}function X(){const t=k();if(t-a.lastF<4)return a.vals;const o=Math.min(.1,(t-Nt)/1e3);Nt=t,a.lastF=t;const r=j(),n=r?30:(t-St)/1e3;a.scanAt==null&&kt(),gt(o);const i=z(a.hero),h=z(a.win),p=a.moment;p.state==="wait"&&(r?p.state="done":M.getAttribute("data-living-app")==="gl"&&i[2]>1&&i[1]<innerHeight&&i[1]+i[3]>0&&(p.state="run",p.t0=t));let b=Ct();if(p.state==="wait"&&(b=a.hero?0:9),a.forceTm!=null&&(b=a.forceTm),(p.state==="run"||p.state==="stop")&&b>=3&&(jt(),b=9),p.state==="run"&&!p.swept){const f=e.querySelector('[data-tour="hero-total"] > div:nth-child(2)'),u=f?f.textContent:"";u!==p.lastTxt&&(p.lastTxt=u,p.lastChange=t),(b>=2.4&&t-p.lastChange>180||b>=2.7)&&(p.swept=!0,M.setAttribute("data-ms-sweep",""))}a.glow+=(a.glowT-a.glow)*(r?1:1-Math.exp(-o/1.3)),Math.abs(a.glow-a.glowCss)>.02&&(a.glowCss=a.glow,M.style.setProperty("--glow",a.glow.toFixed(2)));const x=a.foc,c=x.el&&!r?1:0;x.v+=(90*(c-x.a)-19*x.v)*o,x.a=Math.max(0,Math.min(1,x.a+x.v*o)),x.a<.002&&!c&&(x.a=0,x.v=0),x.el&&x.rec?x.rect=z(x.rec):!x.el&&x.a===0&&(x.rect=E),a.vel*=Math.exp(-o/.3),a.en+=(($&&!r?Math.min(1,Math.abs(a.vel)*1.4):0)-a.en)*(1-Math.exp(-o/.2));const N=(t-a.gustT)/1e3;a.gust=r||N>1.6?0:(a.gustK||1)*Math.sin(Math.PI*Math.min(1,N/1.6))*(1-N/1.6*.3),!r&&i[2]>1&&p.state==="done"&&(a.nextDrop||(a.nextDrop=t+4e3+Math.random()*4e3),!a.drop&&t>a.nextDrop&&(ft(),a.nextDrop=t+13e3+Math.random()*4e3)),!r&&a.side[2]>1&&!a.sdrop&&(a.nextSDrop||(a.nextSDrop=t+9e3),t>a.nextSDrop&&(F(),a.nextSDrop=t+22e3+Math.random()*6e3)),!r&&p.state==="done"&&(a.nextRain||(a.nextRain=t+1200),t>a.nextRain&&(Lt(t),a.nextRain=t+($?2600:1700)+Math.random()*2200));const H=[];for(let f=0;f<vt;f++){const u=a.rain[f];H.push(u&&!r?[u.x,u.y,(t-u.t0)/1e3,u.r]:[0,0,-1,0])}let Z=[-1,0,0,0],s=[-1,0,0,0];if(a.drop){const f=a.drop,u=(t-f.t0)/1e3,y=i[3]-10,A=f.y0+u*f.v;if(!(i[2]>1)||A-y>f.v*7)a.drop=null;else{const tt=Math.min(1,u/.4)*(A<y?1:Math.max(0,1-(A-y)/8));Z=[i[0]+f.x,i[1]+Math.min(A,y+8),i[1]+f.y0,tt],A>y&&(Z[1]=i[1]+A)}}if(a.sdrop){const f=a.sdrop,u=(t-f.t0)/1e3,y=u*f.v,A=f.span;y-A>f.v*7||!(a.side[2]>1)?a.sdrop=null:s=[f.x,f.y0+y,f.y0,Math.min(1,u/.3)*(y<A?1:Math.max(0,1-(y-A)/6))]}let d=E,g=E;const v=i[2]>1?i:h;if(v[2]>1&&a.arcPads.length){const f=a.arcPads.map(z);let u=1e9,y=-1e9,A=1e9,tt=-1e9;for(const T of f)u=Math.min(u,T[0]),y=Math.max(y,T[0]+T[2]),A=Math.min(A,T[1]),tt=Math.max(tt,T[1]+T[3]);const lt=tt-A>(y-u)*.8;if(lt){const T=f[0];u=v[0]+8,y=v[0]+v[2]-8,A=T[1],tt=T[1]+T[3]}if(v===i&&!lt){const T=lt?f[0][1]-64:(A+tt)/2,ut=lt?f[0][1]-16:v[1]+v[3]-36,Mt=(y-u)/2+20,Gt=Math.max(12,ut-T),Yt=(Mt*Mt+Gt*Gt)/(2*Gt);d=[(u+y)/2,ut-Yt,Yt,lt?32:46]}else{const T=Math.max(40,(y-u)/2),ut=lt?10:30,Mt=(T*T+ut*ut)/(2*ut);d=[(u+y)/2,(A+tt)/2-ut+Mt,Mt,(tt-A)/2+(lt?22:26)]}const qt=b>=9?1:a.hero?b<1.6?0:Math.min(1,(b-1.6)/.9):1,te=qt<.5?4*qt*qt*qt:1-Math.pow(-2*qt+2,3)/2;g=lt&&v===i?E:[u-20,y+20,te,1]}const q=(f,u)=>[n*f[0]%(u*64),n*f[1]%(u*64)],B=q([2.2,.5],100),_=q([3.4,-.4],180),W=q([4.8,.7],300);let Y=[0,0,0,300];if(!r&&p.state==="done"){a.swT||(a.swT=t+5e3,a.swDir=1,a.swC=0),t>a.swT+5200&&(a.swT=t+11e3+Math.random()*6e3,a.swDir=Math.random()<.5?1:-1,a.swC=Math.random()<.6?0:1);const f=(t-a.swT)/5200;if(f>0&&f<1){const u=innerWidth,y=a.swDir>0?f:1-f;Y=[-.35*u+y*1.7*u,Math.sin(Math.PI*f)*(.75+.25*Math.sin(f*9)),a.swC,$?130:Math.max(170,u*.13)]}}return a.vals={hero:i,win:h,tm:b,drop:Z,sdrop:s,arc:d,arcX:g,rain:H,sw:Y,dA:[B[0],B[1],_[0],_[1]],dB:[W[0],W[1],n*.01%100,n*.004%100],tw:n%1008,lane:n*15%(54*400)},a.vals}const J=t=>()=>X()[t],st={u_dA:J("dA"),u_dB:J("dB"),u_side:()=>(X(),a.side),u_navr:()=>a.navr,u_acct:()=>a.acct,u_free:()=>a.free,u_hero:J("hero"),u_win:J("win"),u_arc:J("arc"),u_arcX:J("arcX"),u_m:()=>[X().tm,.55+.85*a.glow,a.en,a.gust],u_drop:J("drop"),u_sdrop:J("sdrop"),u_foc:()=>(X(),a.foc.rect),u_m2:()=>{const t=X();return[a.foc.a,t.lane,t.tw,l.active?1:0]},u_wk:()=>[1/(l.w*ct),1/(l.h*ct),0,0]};for(let t=0;t<Rt;t++)st["u_c"+t]=()=>(X(),z(a.cards[t]));for(let t=0;t<pt;t++)st["u_p"+t]=()=>(X(),z(a.pads[t]));for(let t=0;t<vt;t++)st["u_rn"+t]=()=>X().rain[t];st.u_sw=J("sw");let Et=null,mt=null;const Kt=()=>{const t=e.querySelector('[data-living="river"] .c-river-pic'),o=t&&t.__river&&t.__river.G;if(!o||o.phone){Et=mt=null;return}(Et!==t||!mt)&&(Et=t,mt=S(t,t.getBoundingClientRect()))};setInterval(()=>{e.hidden||(mt=null,Kt())},1500),st.u_rv=()=>{if(!mt||!Et.isConnected||!(a.side[2]>1)||Math.abs(mt.x-a.side[0]-a.side[2])>6)return E;const t=Et.__river.G;return[z(mt)[1]+t.at(0,0)[1],t.V.su*t.S,1,0]};try{window.__pmoMonsoon={vals:()=>({...X(),side:a.side,navr:a.navr,free:a.free,cards:a.cards.map(z),pads:a.pads.map(z),moment:a.moment.state,glow:a.glow,nScan:a.nScan,scanMs:Math.round(a.scanMs),slabs:G.size,map:[l.w,l.h,l.active]}),wipe:(t,o,r,n)=>yt(t,o,r,n,40),momentAt:t=>{a.forceTm=t}}}catch{}const Ut=()=>{const t=M.getAttribute("data-living-hero");return t==="gl"||t==="still"},Qt=()=>{const t=M.getAttribute("data-living-win");return t==="gl"||t==="still"},Wt=()=>Qt()?2:Ut()?1:0;let xt=null,Xt=null;xt=Ot({where:"app",fragment:Bt($,!0),uniforms:{...st,u_org:()=>[0,0,innerWidth,innerHeight],u_skip:Wt,u_wok:m(()=>xt)},still:30,fallback:"#070A1C",scale:$?.4:.5,budget:$?22e4:9e5}),Xt=Ot({where:"hero",fragment:Bt($),uniforms:{...st,u_org:()=>{const t=X().hero;return[t[0]+1,t[1]+1,innerWidth,innerHeight]},u_skip:0,u_wok:m(()=>Xt)},still:30,scale:"device"});let Ht=null;Ht=Ot({where:'[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',name:"win",fragment:Bt($),uniforms:{...st,u_org:()=>{const t=X().win;return[t[0]+1,t[1]+1,innerWidth,innerHeight]},u_skip:0,u_wok:m(()=>Ht)},still:30,scale:"device"}),I(50),setInterval(()=>{if(e.hidden||rt||Q)return;const t=a.hero||a.win;if(!t||!t.el.isConnected)return;const o=t.el.getBoundingClientRect(),r=z(t);(Math.abs(o.top-r[1])>2||Math.abs(o.height-r[3])>2||Math.abs(o.left-r[0])>2)&&I(0)},1e3),a.onScan=()=>{if(!xt||(xt.set("u_skip",Wt),!$))return;const t=a.side[2]>1;t!==a.drawer&&(a.drawer=t,t?xt.pause():xt.resume())};const Jt=[240,180,106],Zt=[124,207,228];setInterval(()=>{if(e.hidden)return;const t=j()?0:(k()-St)/1e3;for(const o of a.cards){const r=z(o),n=.5+.5*Math.sin(r[0]*.0042+r[1]*.0023+t*.05),i=Math.round(n*6)/6,h=Jt.map((b,x)=>Math.round(b+(Zt[x]-b)*i)),p=`rgba(${h[0]},${h[1]},${h[2]},.26)`;o.edge!==p&&(o.edge=p,o.el.style.setProperty("--edge",p))}},500)}export{fe as __monsoon,me as default};
