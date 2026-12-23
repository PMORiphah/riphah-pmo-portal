// Monsoon (Version 2.0, preview only; schema key "signal", the round-1 key, kept so a saved choice still finds it; code
// key "monsoon"). CONDENSE AND WIPE: a monsoon night in Lahore or Islamabad seen from the office window. The glass fogs
// over from the bottom like breath; beyond it a deep indigo city glows in out-of-focus rose and cyan neon. The pointer or
// a finger wipes the fog clear, leaving finger streaks and droplets that sag along the wiped edges, and the glass fogs
// over again in about 6 s. Every card keeps a thin halo of clear glass around it, as if its warmth kept the glass clear.
// The city beyond brightens as more projects are approved. Motion grammar: condense and wipe (bottom-first rises,
// ease-out-quint 640 ms; wipes are 900 ms in-out arcs; the fog returns exponentially over ~6 s). No ripples, no
// springy overshoot, no breathing points.
//
// Two WebGL layers on the shared living engine (living.js), one program:
//  - app:  the window behind the whole app: the fogged city in the gutters, the wet plum glass of the sidebar, the
//          Projects strip and the project header as fogged windows with a pre-cleared arc behind their main text, the
//          clear halos and contact shadows round every solid card, static beads, the wipe and its droplets;
//  - hero: the same window inside the dashboard header at a sharper resolution: fogged glass with one wiped arc behind
//          the verdict, CPI, SPI and Total CAPEX (art = 0 under each figure), beads in the free glass, a drop that slides
//          down a gap every ~15 s leaving a cleared trail.
// Engine gaps filled in this file (living.js has no world mode, no u_card array, no trail, no texture, no moment clock;
// App.jsx sends no pmo:portfolio, no data-counted, no hero-verdict/cpi/spi hooks):
//  - the wipe is a small wipe map (viewport / 6) kept in JS (two channels: R = clearance, decaying exponentially; G =
//    the stroke's profile, static, for the finger streaks and the droplet line) and uploaded as a texture through each
//    layer's own context (unlimited trail length, exact 6 s return; the brief's 16 capsule samples could only hold
//    ~0.6 s of a fast stroke);
//  - card / pad / sidebar rects are measured here (resize, mutation, scroll offsets; never a layout read per frame);
//  - data: pmo:portfolio / window.__PMO_PORTFOLIO__ if ever sent, else a read-only tap on the portfolio_dashboard
//    response (a clone; the request is never altered): approvedShare = approved_count / total_projects;
//  - the sliding drops, the long-press halo, the gust, the moment (Breath and First Rain) are clocked here.
// Round 2 (jury pass): the city is a dense band of small neon lights low in each window under larger soft discs (whole
// discs only: density is decided per cell); fogged glass is a milky, lit veil with a frosted grain, clear glass the deep
// night; rivulets run down the glass at <= 30 px/s and leave clear lines with a bead at the foot; a raindrop lands every
// few seconds (ring, bead, a small clearing that fogs back); every 11-17 s a passing car's light slides across the fog
// and the droplets glint; the moment opens on the clear city, fogs over from the bottom, then a hand-wipe smile reveals
// the city band behind the figures; loose page text gets a dark scrim plate in the shader.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, font, alive, layer, livingCss, enterCss, GLSL } from "./kit2.js";

const N_CARDS = 12, N_PADS = 12, N_RAIN = 6, CELL = 6;
const QUINT = "cubic-bezier(.22,1,.36,1)";      // condense: ease-out-quint
const WIPE = "cubic-bezier(.65,0,.35,1)";       // a wipe: in-out arc

// ── the window ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Coordinates: q = CSS px of the viewport, y down. Rects arrive in the same space (x, y, w, h).
// Round 3 (Dec 2026): one evaluation of the city per pixel, at a refracted coordinate (a water drop shows the city
// beyond sharp, inverted and magnified, the way a real drop on a window does); every drop is anti-aliased analytically
// in internal pixels (PX), so the hero and the windows are drawn at device resolution and stay razor-sharp. The app
// layer (APP) carries only the soft things (fog, glow, far bokeh, the wipe): no crisp detail is ever drawn at low res.
const CARDS = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");
const RAINS = Array.from({ length: N_RAIN }, (_, i) => `RAIN(u_rn${i})`).join(" ");
const RAINBS = Array.from({ length: N_RAIN }, (_, i) => `RAINB(u_rn${i})`).join(" ");
const PADS = Array.from({ length: N_PADS }, (_, i) => `PAD(u_p${i})`).join(" ");
const MONSOON = (phone, app) => (phone ? "#define PHONE 1\n" : "") + (app ? "#define APP 1\n" : "") + GLSL + `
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
${Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("")}
${Array.from({ length: N_PADS }, (_, i) => `uniform vec4 u_p${i};`).join("")}
${Array.from({ length: N_RAIN }, (_, i) => `uniform vec4 u_rn${i};`).join("")}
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
#define RAINB(R) if (R.z >= 0.) { float d_ = length(q - R.xy); if (R.z < .42) ring += .16 * exp(-sq((d_ - R.w * (.8 + R.z * 9.)) / (.9 + PX))) * (1. - R.z / .42); \
  drop(q, R.xy + vec2(0., min(R.z, 30.) * .16), R.w, smoothstep(0., .06, R.z) * (1. - smoothstep(20., 28., R.z)) * pm); }
#define CARD(R) if (R.z > 1.) { dm = min(dm, sdR(q, R, 14.)); }
#define PAD(R) if (R.z > 1.) { vec2 c_ = R.xy + .5 * R.zw; vec2 hb_ = .5 * R.zw + 8.; float rr_ = min(hb_.y, 26.); pm = min(pm, smoothstep(0., 44., sdBox(q - c_, hb_ - rr_) - rr_)); }

void main(){
  PX = 1. / max(u_dpr, .1);
  vec2 q = u_org.xy + vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) * PX;
  GYK = 1. / u_org.w;
  if ((u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 18.) < -2.) || (u_skip > 1.5 && u_win.z > 1. && sdR(q, u_win, 14.) < -2.)) { gl_FragColor = vec4(BASE + glow(q) + dither(), 1.); return; }
  float dm = 1e4;
  ${CARDS}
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
  ${PADS}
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
  ${RAINS}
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
    ${RAINBS}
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
    float rx = (vn(vec2(q.x * .012 + 3., q.y * .22 - u_m2.z * .30)) - .5) * (4. + 60. * yk) + (vn(vec2(q.x * .03, q.y * .55 + u_m2.z * .5)) - .5) * (2. + 18. * yk);
    qs = mix(q, vec2(q.x + rx, q.y - (yk + yk * .55) / GYK), step(0., yk)); } }
#endif
  vec3 L = glow(qs), B = pm > .02 && yOf(qs) < GYE + .3 ? (bokeh(qs, blur, glass * .10) + cityPts(qs, blur)) * pm : vec3(0.);
  L *= mix(.45, 1., pm);
  if (street > 0.) { float gl = vn(vec2(q.x * .012, q.y * .42 - u_m2.z * .5)); B *= mix(1., (.55 + 1.1 * smoothstep(.25, .75, gl)) * exp(-max(yOf(q) - KERB, 0.) * 4.), street); L *= mix(1., .62, street);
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
}`;

export const __monsoon = { MONSOON, N_CARDS, N_PADS };   // test hook
let cache = null;

export default function signal() {
  if (cache) return cache;
  const K = "signal", H = `html[data-theme="${K}"]`;
  const PAGE = "#05070F", SIDE = "#080B16", SURF = "#0C111F", RAISED = "#111827", HI = "#151C2E", FLOAT = "#0F1524";
  const ORCH = "#7CCFE4", ORCH2 = "#A9E2F0", CY = "#F0B46A", RO = "#F0B46A";
  const TEXT = "#EEF1F6", SOFT = "#CDD3DE", MUTED = "#B4BCCB", DIM = "#A0A9BA";
  const W = (a) => `rgba(255,255,255,${a})`, P = (a) => `rgba(5,7,15,${a})`;
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;
  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi]:not(.ds-kcard) > div`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const FR = "'Monsoon Fraunces','Fraunces',Georgia,serif", TIGHT = "'Inter Tight','Inter',system-ui,sans-serif";
  const MONO = "'JetBrains Mono','Geist Mono',monospace";
  const FRV = `"opsz" 36, "SOFT" 100, "WONK" 0`;
  // the sidebar's water: condensation drops drawn as vector art (crisp at any resolution), one 240 x 360 tile
  const DROPS = (() => {
    let z = 7; const rnd = () => ((z = (z * 16807) % 2147483647) / 2147483647);
    let g = "";
    for (let i = 0; i < 64; i++) {
      const x = (rnd() * 240).toFixed(1), y = (rnd() * 360).toFixed(1), r = (0.8 + 3.4 * Math.pow(rnd(), 2.4)).toFixed(2);
      const big = r > 1.6;
      g += `<circle cx='${x}' cy='${y}' r='${r}' fill='url(%23d)' stroke='rgba(0,0,0,.28)' stroke-width='${big ? .6 : .4}'/>`;
      g += `<circle cx='${(x - r * .32).toFixed(1)}' cy='${(y - r * .38).toFixed(1)}' r='${(r * (big ? .26 : .34)).toFixed(2)}' fill='rgba(235,242,255,${big ? .75 : .5})'/>`;
    }
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='360'><defs><radialGradient id='d' cx='50%' cy='70%' r='60%'><stop offset='0' stop-color='rgba(240,190,130,.20)'/><stop offset='.7' stop-color='rgba(160,180,210,.10)'/><stop offset='1' stop-color='rgba(0,0,0,.25)'/></radialGradient></defs>${g}</svg>`;
    return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
  })();
  // the same street, small, for the page headers: soft discs low on the far side of the pane (still vector art, one tile)
  const CITY = (() => {
    let z = 41; const rnd = () => ((z = (z * 16807) % 2147483647) / 2147483647);
    const pal = ["255,184,116", "255,214,168", "255,226,194", "122,198,222", "255,104,98"]; let g = "", d = "";
    pal.forEach((c, i) => { d += `<radialGradient id='c${i}'><stop offset='0' stop-color='rgba(${c},.62)'/><stop offset='.66' stop-color='rgba(${c},.70)'/><stop offset='.86' stop-color='rgba(${c},.42)'/><stop offset='1' stop-color='rgba(${c},0)'/></radialGradient>`; });
    for (let i = 0; i < 46; i++) { const u = Math.pow(rnd(), 1.8), x = 520 * Math.pow(rnd(), .72), y = 172 - 118 * u, big = rnd() > .84, q = big ? 13 + 12 * rnd() : 2.6 + 6.5 * rnd(); g += `<circle cx='${x.toFixed(1)}' cy='${y.toFixed(1)}' r='${q.toFixed(1)}' fill='url(%23c${rnd() * 5 | 0})' opacity='${((big ? .16 : .15 + .34 * (1 - u)) * (.2 + .8 * x / 520)).toFixed(2)}'/>`; }
    return `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='520' height='180'><defs>${d}</defs>${g}</svg>`.replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
  })();
  const PAID = ["#4CDB8E", "#7BE4EE", "#B79CFF"];                // approved, released, paid
  const BARS = `${H} [title*="DF recommended "][title*="Approved "] > [aria-hidden]`, KEYS = `${H} :is([data-legend-money], [data-chart="top-df"], [data-chart="top-pending"], [data-tour="investments-panel"], [data-reader-section="sites"]) [role="list"]`;
  const HEROES = ['[data-br="hero"]', '[data-pa="hero"]', '[data-pp="hero"]', '[data-pt="hero"]'].map((q) => `${H} ${q}`);

  cache = {
    key: K, name: "Monsoon", mode: "dark", group: "2.0",
    blurb: "Rain on night glass and warm lamplight. The budget runs through the year as a river.",
    swatch: { side: SIDE, page: PAGE, hero: "#0C111F", accent: ORCH, line: CY },
    fonts: [font("Monsoon Fraunces", "v2/signal-fraunces.woff2", "100 900"), font("Inter Tight", "v2/inter-tight.woff2", "100 900"), font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800")],
    font: { display: FR, body: TIGHT, mono: MONO },
    type: {
      display: { fontWeight: 560, letterSpacing: "-0.01em" },
      h1: { fontWeight: 560, letterSpacing: "-0.01em" }, h2: { fontWeight: 560, letterSpacing: "-0.01em" },
      h3: { fontFamily: TIGHT, fontWeight: 650 },
      metricXL: { fontFamily: TIGHT, fontWeight: 620, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: TIGHT, fontWeight: 620, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: TIGHT, fontWeight: 620, fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontFamily: TIGHT, fontWeight: 600, fontSize: 10.5, letterSpacing: "0.07em" },
      mono: { fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 8, md: 12, lg: 16, xl: 20 },
    brand: { navy: "#151D33", navyDeep: "#0A0F1E", blue: ORCH, blueBright: ORCH2, gold: CY, goldDeep: "#C98A3E", goldText: CY },
    data: { positive: "#57D68D", info: "#6FB6FF", warning: "#FFB547", danger: "#FF7E6E", neutral: MUTED, violet: "#B79CFF", cyan: CY },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#E6ECF5", sidebarFgSoft: "#A5B0C4", sidebarFgOn: "#FFFFFF", sidebarName: "#E6ECF5",
      sidebarBorder: W(.07), sidebarHover: "rgba(124,207,228,.08)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(5,7,15,0.74)",
      border: W(.07), borderStrong: W(.14), borderAccent: "rgba(124,207,228,.42)",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#041219",
      inputBg: "#0A0E1A", inputBorder: W(.12), inputFocus: ORCH,
      rowAlt: "transparent", rowHover: "rgba(240,180,106,.06)", rowActive: "rgba(124,207,228,.10)",
      shadowSm: "0 1px 2px rgba(0,0,0,.5)",
      shadow: `inset 0 1px 0 ${W(.05)}, 0 0 0 1px var(--edge, ${W(.07)}), 0 16px 32px -20px rgba(0,0,0,.85)`,
      shadowLg: `inset 0 1px 0 ${W(.06)}, 0 0 0 1px ${W(.08)}, 0 30px 60px -28px rgba(0,0,0,.9)`,
      glowSoft: (c) => `0 0 0 1px ${c}40, 0 10px 26px -12px ${c}66`,
      glowRingHover: (c) => `0 0 0 1px ${c}66, 0 14px 30px -12px ${c}66`,
      wash: "14", washStrong: "24", badge: "22", ring: "4D", glow: "38",
      goldText: CY, cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(8,11,22,0.62)", heroBorder: W(.08),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: W(.10), heroAccent: "#FFF6EA",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: ORCH, blueBright: ORCH2, gold: CY,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: "linear-gradient(90deg, rgba(124,207,228,.16), rgba(124,207,228,.05))", navShadow: `inset 0 0 0 1px rgba(124,207,228,.22)`, navOn: "#FFFFFF",
      rail: ORCH, railGlow: `0 0 8px ${ORCH}, 0 0 18px rgba(124,207,228,.6)`, tile: "transparent", icon: ORCH2, hoverIcon: "#D8F2F9", hoverTile: "transparent",
      tabOn: ORCH2, tabArt: "",
    }) + livingCss(K, { see: { shell: "transparent", page: "rgba(7,10,28,.32)" }, tilt: false }) +
      enterCss(K, { rise: 10, ms: 640, step: 45, ease: QUINT }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: rgba(124,207,228,.4); color: #FFFFFF; }
${H} { --edge: ${W(.07)}; --glow: .35; }
${H} body > canvas, ${H} .pmo-scan > canvas { animation: msIn .6s ease-out both; }
@keyframes msIn { from { opacity: 0 } }
/* entrances rise like condensation: the last rows first, the header last */
${H}[data-enter] [data-tour="kpi-strip"] > div:nth-child(n) > div { animation-delay: calc(var(--ms-rev, 0) * 45ms) !important; }

/* ── the canvas draws the sidebar glass, the header and the windows while it is live ── */
${LIVE} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${LIVE} [data-sidebar] { background: ${SIDE} !important; } }
${LIVE} [data-tour="hero"], ${LIVE} [data-tour="projects-hero"], ${LIVE} ${PHDR.slice(H.length + 1)} { background: transparent !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }

/* ── sidebar: wet plum glass ── */
${H} [data-sidebar] { border-right: none !important; box-shadow: 1px 0 0 rgba(124,207,228,.10), 12px 0 32px -20px rgba(0,0,0,.9) !important; }
${H} [data-sidebar]::before { background: linear-gradient(90deg, transparent calc(100% - 1px), rgba(200,230,255,.14)); }
${H} [data-sidebar]::after { background-image: ${DROPS}; background-size: 240px 360px; background-position: 6px 40px; opacity: 1;
  /* the condensation gathers along the frame, never on a label: a margin strip on each side, faded under the brand and the account card */
  -webkit-mask-image: linear-gradient(90deg, #000 0, #000 7px, transparent 16px, transparent calc(100% - 54px), #000 calc(100% - 30px)), linear-gradient(180deg, transparent 0 92px, #000 150px, #000 calc(100% - 230px), transparent calc(100% - 180px));
  -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, #000 0, #000 7px, transparent 16px, transparent calc(100% - 54px), #000 calc(100% - 30px)), linear-gradient(180deg, transparent 0 92px, #000 150px, #000 calc(100% - 230px), transparent calc(100% - 180px)); mask-composite: intersect; }
${H} [data-sidebar] [data-nav] { position: relative; transition: background-color .5s ${QUINT}, color .25s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(124,207,228,.06) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 2px !important; }
${H} [data-sidebar] [data-nav] svg { color: #A5B0C4; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: #101A2C !important; border-color: rgba(124,207,228,.25) !important; color: #E6ECF5 !important; }
${H} [data-tour="account-tools"] [data-acct-avatar] { background: radial-gradient(circle at 35% 30%, ${ORCH2}, ${ORCH} 55%, #2C7F95) !important; color: #041219 !important; box-shadow: 0 0 0 2px rgba(8,11,22,.9), 0 0 14px rgba(124,207,228,.45) !important; }
${H} [data-role-label] { color: #D8F2F9 !important; background: rgba(124,207,228,.14) !important; box-shadow: inset 0 0 0 1px rgba(124,207,228,.28); }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${ORCH}, ${CY}) !important; box-shadow: 0 0 6px rgba(124,207,228,.6); }

/* ── phone tab bar: neon bokeh through wet glass (CSS only) ── */
${H} #pmo-bottom-tabs { background: ${SIDE} !important; border-top: none !important; box-shadow: 0 -1px 0 rgba(124,207,228,.18), 0 -12px 30px -16px rgba(0,0,0,.9) !important; }
${H} #pmo-bottom-tabs::before { inset: -60% -30%; background:
  radial-gradient(9% 34% at 14% 40%, rgba(240,180,106,calc(.30 + var(--glow) * .35)), transparent 70%),
  radial-gradient(12% 44% at 38% 66%, rgba(240,180,106,.34), transparent 72%),
  radial-gradient(8% 30% at 62% 34%, rgba(220,232,250,.22), transparent 70%),
  radial-gradient(11% 40% at 84% 60%, rgba(240,180,106,calc(.22 + var(--glow) * .35)), transparent 72%),
  radial-gradient(60% 90% at 50% 120%, rgba(90,140,200,calc(.10 + var(--glow) * .25)), transparent 70%);
  filter: blur(3px); animation: msTab 26s ease-in-out infinite alternate; will-change: transform; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image: radial-gradient(circle at 30% 30%, rgba(255,255,255,.55) 0 1px, rgba(255,255,255,.08) 1.5px, transparent 2.6px),
    radial-gradient(circle at 30% 30%, rgba(255,255,255,.45) 0 .8px, rgba(255,255,255,.06) 1.2px, transparent 2px);
  background-size: 47px 31px, 29px 23px; background-position: 7px 1px, 19px 3px; opacity: .6;
  -webkit-mask-image: linear-gradient(180deg, #000 0, #000 5px, transparent 9px); mask-image: linear-gradient(180deg, #000 0, #000 5px, transparent 9px); }
@keyframes msTab { 0% { transform: translate3d(-6%, 0, 0) } 100% { transform: translate3d(6%, -4%, 0) } }
${H} #pmo-bottom-tabs button { color: #A5B0C4 !important; }
${H} #pmo-bottom-tabs button.pmo-hot { color: ${ORCH2} !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 14px !important; height: 2px !important; border-radius: 2px !important; background: ${ORCH} !important; box-shadow: 0 0 6px ${ORCH}, 0 3px 0 -1px rgba(240,180,106,.35) !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(4,5,14,.55) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass, one neon seam ── */
${H} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, rgba(124,207,228,.5), rgba(240,180,106,.28) 45%, ${W(.04)}); }
${H} [data-tour="page-title"] { font-family: ${FR} !important; font-weight: 560 !important; font-variation-settings: ${FRV}; letter-spacing: -0.01em !important; }
${H} [data-pt="toolbar"] { background: ${P(.88)} !important; }
${H} .pmo-page h2, ${H} .pmo-page h1 { font-variation-settings: ${FRV}; }

/* ── the dashboard header: a wiped window ── */
${H} [data-tour="hero"] { border-color: ${W(.09)} !important; box-shadow: inset 0 1px 0 ${W(.07)}, 0 0 0 1px rgba(124,207,228,.08), 0 30px 60px -36px rgba(0,0,0,.95) !important; }
${H} [data-tour="hero"] .pmo-verdict { font-family: ${FR} !important; font-weight: 560 !important; font-variation-settings: "opsz" 72, "SOFT" 100, "WONK" 0; letter-spacing: -0.01em; }
@media (min-width: 900px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; } ${H} [data-tour="hero"] { padding-bottom: 76px !important; } }
@media (min-width: 900px) and (max-width: 1420px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; } }
${H} .pmo-verdict::before { animation: none; opacity: .14; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 3s ease-in-out infinite; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${H} [data-tour="hero-total"] > div:nth-child(2) { text-shadow: 0 0 22px rgba(240,180,106,.25); }
/* the climax: one 400 ms neon light sweep across Total CAPEX, then CPI and SPI (never darker than the figure) */
${H}[data-ms-sweep] [data-tour="hero-total"] > div:nth-child(2), ${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: currentColor; background: linear-gradient(100deg, transparent 0 38%, #FFFFFF 44%, #FFE3BF 50%, #CDF7FC 56%, transparent 62% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; }
${H}[data-ms-sweep] [data-tour="hero-total"] > div:nth-child(2) { animation: msSweep .4s linear both; }
${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { animation: msSweep .4s linear .12s both; }
${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { animation: msSweep .4s linear .24s both; }
@keyframes msSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── windows: the Projects strip and the project header are fogged glass with a cleared arc ── */
${H} [data-tour="projects-hero"], ${PHDR} { border-color: ${W(.08)} !important; box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px rgba(124,207,228,.06), 0 24px 48px -32px rgba(0,0,0,.9) !important; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${H} [data-tour="projects-hero"], ${PHDR} { transform: none !important; isolation: isolate; }
${H} [data-tour="projects-hero"] > canvas, ${PHDR} > canvas { animation: msIn .6s ease-out both; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="projects-hero"]::before { background: none !important; }

/* ── KPI cards: dark wet-slate panels; a water sheen on a backplate that tilts, the figures stay flat ── */
${CARD} { background: linear-gradient(180deg, #131A2A 0%, #0E1421 62%, #0C111D 100%) !important; border-color: transparent !important; isolation: isolate; transform: none !important;
  box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px var(--edge, ${W(.07)}), 0 16px 30px -18px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
${each(CARD, "::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(calc(168deg + var(--tilt-y, 0deg) * 7), ${W(.075)} 0%, ${W(.018)} 22%, transparent 40%, transparent 72%, rgba(240,180,106,.045) 100%) !important;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${each(CARD, "::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(180px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(240,180,106,.07), transparent 70%); opacity: 0; transition: opacity .4s ease; }
${H} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${H} [data-tour="health-cards"] > div > div[data-spot]::after, ${H} [data-kpi] > div[data-spot]::after { opacity: 1; }
${H} [data-tour="kpi-strip"] > div > div > div[style*="height: 2px"][style*="top: 0px"], ${H} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] { transition: background .4s ease, box-shadow .4s ease; }
${H} [data-kpi] > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"], ${H} [data-tour="kpi-strip"] > div > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { background: ${CY} !important; box-shadow: 0 0 8px rgba(240,180,106,.8) !important; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} [data-ms-slab] { box-shadow: inset 0 1px 0 ${W(.05)}, 0 0 0 1px var(--edge, ${W(.07)}), 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
/* KPI labels are never cut: the icon sits above the label (the label gets the card's whole width) and the pencil floats
   in the corner, shown on hover / focus (always on touch) */
${H} [data-kpi] .pmo-near { padding-left: 16px !important; padding-right: 14px !important; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] { align-items: flex-start !important; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child { flex-direction: column; align-items: flex-start !important; gap: 9px !important; flex: 1 1 auto; min-width: 0; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child > div[title] { font-size: 10px !important; letter-spacing: .055em !important; line-height: 1.25 !important; overflow-wrap: normal; word-break: keep-all; }
${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "] { position: absolute !important; top: 12px; right: 10px; width: 26px !important; height: 26px !important; z-index: 2; background: ${HI} !important; border-color: ${W(.10)} !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "][style*="opacity: 0.4"] { opacity: 0 !important; }
  ${H} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
  /* row actions wait for the row's hover (or keyboard focus) instead of sitting at 40 % on every row */
  ${H} td > div[style*="opacity: 0.4"] { opacity: 0 !important; }
  ${H} td > div[style*="opacity: 0.4"]:focus-within { opacity: 1 !important; }
}
/* the card hint "View projects" reads at rest (the app dims it to 55 %) */
${H} .pmo-near > div[style*="opacity: 0.55"], ${H} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; }
${H} .pmo-near > div[style*="opacity: 1"][style*="color: rgb(160, 169, 186)"], ${H} .pmo-near button[data-opens][style*="opacity: 1"] { color: ${SOFT} !important; }
@media (max-width: 1400px) { ${H} [data-kpi] .pmo-near > div[style*="white-space: nowrap"][style*="font-size: 30px"] { font-size: 26px !important; } }
/* the dashboard gaps widen so the window shows between the cards */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 12px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(116px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${W(.10)} !important; box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px rgba(124,207,228,.10), 0 24px 48px -20px rgba(0,0,0,.95) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} button { transition: scale .3s ${QUINT}, background-color .2s, color .2s, box-shadow .3s !important; }
${H} button:active { scale: .975; }
${H}[data-calm] button:active { scale: none; }
/* primary buttons are neon orchid with dark ink (the app writes white on them) */
${H} button[style*="background: rgb(124, 207, 228)"], ${H} button[style*="background: rgb(169, 226, 240)"] { color: #041219 !important; box-shadow: inset 0 1px 0 ${W(.35)}, 0 0 0 1px rgba(124,207,228,.6), 0 8px 22px -8px rgba(124,207,228,.7) !important; }
${H} button[style*="background: rgb(124, 207, 228)"] span, ${H} button[style*="background: rgb(169, 226, 240)"] span { color: #041219 !important; }
/* loose text over the window sits on a feathered scrim plate */
${H} [data-tour="tab-strip"] { background: linear-gradient(180deg, ${P(.97)}, ${P(.90)}); border-radius: 0; border-bottom-color: ${W(.10)} !important; isolation: isolate; box-shadow: 24px 0 0 ${P(.95)}, -24px 0 0 ${P(.95)}, 0 16px 22px -14px rgba(0,0,0,.85); }
${H} .pmo-page h2, ${H} .pmo-page h3, ${H} [data-tour="projects-filters"] *, ${H} [data-legend] * { text-shadow: 0 0 14px ${P(.95)}, 0 0 4px ${P(.95)}; }
${H} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${P(.92)} !important; }
/* inside a card there is nothing to hide from: rows and links lie straight on the card */
${H} .pmo-page [data-ms-slab] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; }
/* tinted (accent) buttons over the window: an opaque base, the tint drawn on top from the button's own ink */
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(5, 7, 15"]) { background: #0A0E1A !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 13%, transparent) !important; }
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(5, 7, 15"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 20%, transparent) !important; }
/* badges and initials that keep AA at rest */
${H} .past-dot { animation: msDot 2.6s ease-in-out infinite !important; }
@keyframes msDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(240,180,106,0), 0 2px 8px -1px rgba(240,180,106,.5) } 50% { box-shadow: 0 0 0 4px rgba(240,180,106,.16), 0 2px 10px -1px rgba(240,180,106,.75) } }
${H}[data-calm] .past-dot { animation: none !important; }
${H} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: radial-gradient(circle at 35% 30%, #FFE2BC, ${CY} 55%, #B9772F) !important; color: #1A1206 !important; box-shadow: inset 0 1px 0 ${W(.5)}, 0 0 0 1px rgba(240,180,106,.35), 0 0 18px -4px rgba(240,180,106,.6); }
${H} [style*="color: rgb(74, 155, 224)"] { color: #8CC2F2 !important; }
${H} [data-tour="risk-header"] { color: ${MUTED} !important; text-shadow: 0 0 10px ${P(.95)}, 0 0 4px ${P(.95)}, 0 0 2px ${P(.95)}; }
${H} [data-tour="risk-header"] span[style*="rgb(229, 72, 77)"] { color: #FF8F8A !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${H} span[style*="background: rgb(255, 126, 110)"], ${H} div[style*="background: rgb(255, 126, 110)"], ${H} span[style*="background: rgb(255, 106, 92)"], ${H} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── page headers: the same pane, drops of rain gathering on its far side, street light along the sill ── */
${H} [data-page-hero] { border-color: ${W(.08)} !important; background: linear-gradient(180deg, rgba(14,19,34,.86), rgba(9,12,23,.90)) !important; }
${H} [data-page-hero]::before { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
  background: linear-gradient(0deg, rgba(240,180,106,.20) 0, transparent 1.5px), ${CITY} right bottom / auto min(180px, 100%) no-repeat, radial-gradient(46% 90% at 88% 118%, rgba(240,170,90,.17), transparent 70%), radial-gradient(34% 80% at 60% 122%, rgba(124,207,228,.10), transparent 70%); }
/* every page header is this one pane of glass: the drawn rings behind the buttons go */
${H} [data-page-hero] > svg[aria-hidden], ${HEROES.map((q) => `${q} > svg[aria-hidden]`).join(", ")} { display: none; }
${HEROES.join(", ")} { box-shadow: inset 0 0 0 1px ${W(.08)}, 0 18px 40px -26px rgba(0,0,0,.9) !important;
  background: linear-gradient(0deg, rgba(240,180,106,.20) 0, transparent 1.5px), ${CITY} right bottom / auto 180px no-repeat, radial-gradient(46% 90% at 88% 118%, rgba(240,170,90,.17), transparent 70%), radial-gradient(34% 80% at 60% 122%, rgba(124,207,228,.10), transparent 70%), linear-gradient(180deg, #0E1322, #090C17) !important; }
/* approved green, released aqua, paid violet: every small bar and its key speaks the river's colours */
${H} [data-hero-money] > div:first-child > span:nth-child(1), ${H} [data-hero-money] > div:nth-child(2) > span:nth-child(1) > span,
${BARS} > .ds-grow[style*="rgb(240, 180, 106)"], ${H} .ds-top-row .ds-grow[style*="rgb(240, 180, 106)"], ${KEYS} > :nth-child(2):nth-last-child(2) > span[style*="rgb(240, 180, 106)"],
${H} [data-money-bar] > div:first-child > .ds-grow[style*="rgb(255, 246, 234)"], ${H} [data-money-bar] > div:nth-child(2) > :nth-child(2) > span, ${H} [data-ov="money"] > :nth-child(1) .ds-grow[style*="rgb(240, 180, 106)"] { background: ${PAID[0]} !important; }
${H} [data-hero-money] > div:first-child > span:nth-child(2), ${H} [data-hero-money] > div:nth-child(2) > span:nth-child(2) > span,
${BARS} > .ds-grow[style*="rgb(87, 214, 141)"], ${H} .ds-top-row .ds-grow[style*="rgb(87, 214, 141)"], ${KEYS} > :nth-child(3):last-child > span[style*="rgb(87, 214, 141)"],
${H} [data-money-bar] > div:nth-child(2) > :nth-child(3) > span, ${H} [data-ov="money"] > :nth-child(2) .ds-grow { background: ${PAID[1]} !important; }
${BARS} > .ds-grow[style*="top: 50%"], ${H} [data-money-bar] > div:nth-child(2) > :nth-child(4) > span, ${H} [data-ov="money"] > :nth-child(3) .ds-grow { background: ${PAID[2]} !important; }
${H} [data-ov="money"] > :nth-child(1)[style*="rgb(240, 180, 106)"] { border-top-color: ${PAID[0]} !important; } ${H} [data-ov="money"] > :nth-child(2) { border-top-color: ${PAID[1]} !important; } ${H} [data-ov="money"] > :nth-child(3) { border-top-color: ${PAID[2]} !important; }
/* the same on the campus header's Approved and Released tiles */
${[[3, 0], [4, 1]].map(([n, k]) => { const c = `${H} [data-campus-hero] .ds-kcard:nth-child(${n})`; return `${c} > span[aria-hidden]:first-child, ${c} .ds-grow { background: ${PAID[k]} !important; } ${c} > div:nth-child(2) > span:first-child { background: ${PAID[k]}2E !important; } ${c} > div:nth-child(2) > span:first-child svg { stroke: ${PAID[k]} !important; }`; }).join("\n")}
${H} [data-page-hero]::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit; background-image: ${DROPS}; background-size: 200px 300px; opacity: .9;
  -webkit-mask-image: linear-gradient(90deg, transparent 58%, rgba(0,0,0,.5) 80%, #000), linear-gradient(180deg, #000 60px, transparent 150px); -webkit-mask-composite: source-in; mask-image: linear-gradient(90deg, transparent 58%, rgba(0,0,0,.5) 80%, #000), linear-gradient(180deg, #000 60px, transparent 150px); mask-composite: intersect; }
${H} .ds-kcard { background: linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.028)), rgba(9,12,23,.72) !important; box-shadow: inset 0 1px 0 ${W(.06)} !important; }

/* ── the living budget: no box. The river runs over the page's own glass, from the sidebar to the edge of the window ── */
${H} [data-tour="kpi-strip"] > [data-living="river"] { margin-inline: calc(-1 * var(--ms-bleed, 24px)); background: transparent !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; }

/* ── tab strip: an orchid neon tube with a cyan reflection, gliding 520 ms ── */
${H} [data-tour="tab-strip"] > div:last-child { height: 2px !important; border-radius: 2px !important; background: ${ORCH} !important;
  box-shadow: 0 0 6px ${ORCH}, 0 0 16px rgba(124,207,228,.55), 0 3px 0 -1px rgba(240,180,106,.3) !important;
  transition: left .52s ${QUINT}, width .52s ${QUINT} !important; }
${H} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; transition: color .3s ease !important; }

/* ── projects register: a header plate; a cyan wash condenses up the row from its bottom edge ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} .pmo-page table { background-color: ${SURF}; }
${H} table thead th { background: #0A0E1A !important; color: ${MUTED} !important; font-family: ${TIGHT} !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .07em !important; box-shadow: inset 0 -1px 0 ${W(.08)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${W(.05)} !important; }
${H} table tbody tr > td { background-image: linear-gradient(0deg, rgba(240,180,106,.085), rgba(240,180,106,.02) 70%, transparent); background-size: 100% 0%; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-size .4s ${QUINT}, background-color .3s ease !important; }
${H} table tbody tr:hover > td { background-size: 100% 100%; }
${H} table tbody tr:hover > td:first-child { box-shadow: inset 2px 0 0 ${ORCH}; }
${H} table td[style*="monospace"], ${H} table td code { font-family: ${MONO} !important; color: ${SOFT} !important; }

/* ── charts: neon strokes with a still glow, the area condenses up from the baseline, a cyan bead at the end ── */
${H} .recharts-cartesian-grid line { stroke: ${W(.06)} !important; stroke-dasharray: 2 6; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; filter: drop-shadow(0 0 4px rgba(124,207,228,.35)) drop-shadow(0 0 1px rgba(255,255,255,.25)); }
${H} #pmoActualFill stop:first-child { stop-color: #57D68D; stop-opacity: .26; }
${H} #pmoActualFill stop:last-child { stop-color: #57D68D; stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${H} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 rgba(255,255,255,.22)); }
${H} [data-tour="perf-filters"] button > span { opacity: .85 !important; }
/* initials on an account card: the disc is lit from above, so dark letters stay clear on it */
${H} [data-user-card] > div:nth-of-type(1) > div:first-child > div:first-child { box-shadow: inset 0 0 0 40px rgba(255,255,255,.17), inset 0 1px 0 ${W(.5)}, 0 0 0 2px ${SURF}, 0 0 0 3.5px ${W(.16)} !important; }
${H} .recharts-surface { overflow: visible; }
/* a phone's top ten: the stage and the amount never touch */
@media (max-width: 560px) { ${H} .ds-top-row { grid-template-columns: 24px minmax(0,1fr) auto !important; gap: 9px !important; }
  ${H} .ds-top-row > span:nth-child(2) > span:first-child > span:nth-child(2) { flex-shrink: 1 !important; flex-wrap: wrap; gap: 2px 7px !important; min-width: 0; } }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(124,207,228,.06) !important; stroke: rgba(124,207,228,.25); }
${H} .recharts-reference-line line { stroke: ${CY} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${CY} !important; stroke: #E9FCFF !important; stroke-width: 1.5px; filter: drop-shadow(0 0 4px rgba(240,180,106,.9)); }
${H}[data-enter] .recharts-area-area, ${H}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${QUINT} .1s backwards; }
${H}[data-enter] .recharts-line-curve, ${H}[data-enter] .recharts-area-curve { animation: msDraw .8s ${QUINT} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a neon light passes along the cumulative line every 14 s (a small element on the line's own path) */
${H} .ms-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(240,180,106,0), rgba(255,214,160,.9) 75%, #FFFFFF); box-shadow: 0 0 8px 1px rgba(240,180,106,.8), 0 0 16px 3px rgba(124,207,228,.4);
  offset-rotate: auto; offset-anchor: 100% 50%; offset-distance: 0%; }
${H} .ms-bead.ms-go { will-change: transform, opacity; animation: msBead 3.6s ${WIPE} 1 both; }
@keyframes msBead { 0% { offset-distance: 0%; opacity: 0 } 8% { opacity: 0 } 18% { opacity: 1 } 88% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }   /* dark until its tail has left the axis labels */

/* ── reduced motion: the still frame ── */
${H}[data-calm] #pmo-bottom-tabs::before, ${H}[data-calm] .ms-bead { animation: none !important; }
${H}[data-calm] .ms-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="tab-strip"] { background: linear-gradient(90deg, transparent, ${P(.94)} 18px); box-shadow: none; }
  ${H} [data-tour="hero"] { padding-top: 168px !important; padding-bottom: 22px !important; }
}
`,
    live(o) {
      alive(o, { see: PAGE, tiltMax: 3, magnet: 'button[style*="background: rgb(124, 207, 228)"], button[style*="background: rgb(169, 226, 240)"]' });
      world(o, { PAGE });
    },
  };
  return cache;
}

// ── the world: measurement, the wipe map, data, drops, the moment ─────────────────────────────────────────────────
function world(o) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  const Z = [0, 0, 0, 0];
  const S = {
    cards: [], pads: [], arcPads: [], side: Z, navr: Z, acct: Z, free: Z, hero: null, win: null,
    st: new Map(), lastF: -1e9, vals: null,
    foc: { el: null, a: 0, v: 0, rect: Z, rec: null },
    glow: .35, glowT: .35, glowCss: -1, vel: 0, en: 0, gust: 0, gustT: -1e9,
    drop: null, sdrop: null, nextDrop: 0, nextSDrop: 0, rain: [], nextRain: 0,
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 },
  };
  const KEY = "pmo-v2-moment-signal";
  let done = false; try { done = !!sessionStorage.getItem(KEY); } catch {}
  if (done || window.__PMO_SIM__) S.moment.state = "done";

  // ── data: the share of projects approved lights the city ──
  const take = (d) => {
    if (!d) return;
    let v = d.approvedShare != null ? +d.approvedShare : (+d.total_projects > 0 ? (+d.approved_count || 0) / +d.total_projects : NaN);
    if (isFinite(v)) S.glowT = Math.max(0, Math.min(1, v));
    if (calm()) { S.glow = S.glowT; }
  };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__monsoon) {
      const tap = function (input) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__monsoon = true; window.fetch = tap;
    }
  } catch {}

  // ── the wipe map (viewport / CELL): R = clearance, decays over ~6 s; G = the stroke's profile ──
  const TAU = 2.5;
  const M = { w: 0, h: 0, R: null, G: null, U: null, ver: 0, packed: -1, active: false, lx: -1, ly: -1, lt: 0 };
  const sizeMap = () => {
    const w = Math.ceil(innerWidth / CELL) + 2, h = Math.ceil(innerHeight / CELL) + 2;
    if (w === M.w && h === M.h) return;
    M.w = w; M.h = h; M.R = new Float32Array(w * h); M.G = new Float32Array(w * h); M.U = new Uint8Array(w * h * 2); M.ver++; M.active = false;
  };
  sizeMap();
  const stamp = (x, y, rad) => {
    const cx = x / CELL, cy = y / CELL, rr = rad / CELL;
    const x0 = Math.max(0, Math.floor(cx - rr)), x1 = Math.min(M.w - 1, Math.ceil(cx + rr));
    const y0 = Math.max(0, Math.floor(cy - rr)), y1 = Math.min(M.h - 1, Math.ceil(cy + rr));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i - cx, j - cy) / rr; if (d >= 1) continue;
      const t = Math.max(0, Math.min(1, (d - .5) / .5)), b = 1 - t * t * (3 - 2 * t);
      const k = j * M.w + i;
      if (b > M.R[k]) { M.G[k] = M.R[k] < M.G[k] * .4 ? b : Math.max(M.G[k], b); M.R[k] = b; }
    }
    M.active = true; M.ver++;
  };
  const stroke = (x0, y0, x1, y1, rad) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / (CELL * .8)));
    for (let i = 1; i <= n; i++) stamp(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, rad);
  };
  const decay = (dt) => {
    if (!M.active) return;
    const f = Math.exp(-dt / TAU), R = M.R, G = M.G; let any = false;
    for (let k = 0; k < R.length; k++) { const r = R[k]; if (r > 0) { const v = r * f; if (v < .012) { R[k] = 0; G[k] = 0; } else { R[k] = v; any = true; } } }
    M.active = any; M.ver++;
  };
  const pack = () => {
    if (M.packed === M.ver) return; M.packed = M.ver;
    const R = M.R, G = M.G, U = M.U;
    for (let k = 0, j = 0; k < R.length; k++, j += 2) { U[j] = (R[k] * 255) | 0; U[j + 1] = (G[k] * 255) | 0; }
  };
  const wipeAt = (x, y, rad) => {
    if (calm()) return;
    const t = now();
    if (M.lx >= 0 && t - M.lt < 450) stroke(M.lx, M.ly, x, y, rad); else stamp(x, y, rad);
    M.lx = x; M.ly = y; M.lt = t; kickWipe();
  };
  // each layer binds its own copy of the map texture through its own context (re-made after a context loss)
  const binders = [];
  const binder = (get) => {
    let cv = null, tex = null, ver = -1, tw = 0, th = 0;
    const b = () => {
      const h = get(), c = h && h.canvas; if (!c) return 0;
      let gl = null; try { gl = c.getContext("webgl") || c.getContext("experimental-webgl"); } catch {}
      if (!gl || gl.isContextLost()) { tex = null; return 0; }
      if (c !== cv || !tex) {
        cv = c; tex = gl.createTexture(); ver = -1; tw = th = 0;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        c.addEventListener("webglcontextrestored", () => { tex = null; }, { once: true });
      }
      if (ver !== M.ver) {
        pack(); ver = M.ver;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (tw !== M.w || th !== M.h) { tw = M.w; th = M.h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, M.w, M.h, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, M.U); }
        else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, M.w, M.h, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, M.U);
      }
      return 1;
    };
    binders.push(b); return b;
  };

  // ── measurement (layout reads only here; scheduled, never per frame) ──
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div';
  const SOLID = ["rgb(12, 17, 31)", "rgb(17, 24, 39)", "rgb(21, 28, 46)", "rgb(15, 21, 36)", "rgb(10, 14, 26)"];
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
    const dot = el.querySelector(".pmo-verdict-dot"); if (dot) { const r = dot.getBoundingClientRect(); if (r.width) l = Math.min(l, r.left); }
    return rr > l ? { left: l, top: t, width: rr - l, height: b - t } : null;
  };
  const marked = new Set();
  function scan() {
    scCache = new WeakMap();
    const t0 = now(); S.nScan = (S.nScan || 0) + 1; S.scanAt = t0;
    sizeMap();
    const vh = innerHeight, vw = innerWidth;
    const side = DOC.querySelector("[data-sidebar]");
    if (side) {
      const r = side.getBoundingClientRect();
      const visible = r.right > 4 && r.left < vw - 4 && r.width > 40;
      S.side = visible ? [r.left, r.top, r.width, r.height] : Z;
      const rows = side.querySelectorAll("[data-nav]"), nav = side.querySelector("nav");
      const acct = side.querySelector('[data-tour="account-tools"]'), brand = side.querySelector('[data-tour="brand"]');
      const ar = acct && acct.getBoundingClientRect(), br = brand && brand.getBoundingClientRect();
      if (visible && rows.length && nav) {
        const nr = nav.getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
        const top = br && br.height ? br.top : nr.top;
        S.navr = [r.left, top, r.width, Math.max(nr.bottom, Math.min(r.bottom, last.bottom + 6)) - top];
        const fy = last.bottom + 6, fb = ar && ar.height ? ar.top - 4 : r.bottom;
        S.free = fb - fy > 10 ? [r.left, fy, r.width, fb - fy] : Z;
      } else { S.navr = Z; S.free = Z; }
      S.acct = visible && ar && ar.height ? [ar.left, ar.top, ar.width, ar.height] : Z;
    } else { S.side = S.navr = S.acct = S.free = Z; }
    // the windows and the text that sits on them
    S.hero = null; S.win = null; S.pads = []; S.arcPads = [];
    const hero = DOC.querySelector('[data-tour="hero"]');
    if (hero) {
      const hr = hero.getBoundingClientRect();
      if (hr.height && hr.bottom > -40 && hr.top < vh + 40) {
        S.hero = rec(hero, hr);
        const v = DOC.querySelector('[data-tour="hero"] .pmo-verdict'), vb = v && v.closest('[data-tour="hero"] > div');
        const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot = DOC.querySelector('[data-tour="hero-total"]');
        for (const b of [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot]) { const tb = textBox(b); if (tb) { const p = rec(b, tb); S.pads.push(p); S.arcPads.push(p); } }
      }
    }
    if (!S.hero) {
      const strip = DOC.querySelector('[data-tour="projects-hero"]'), dh = DOC.querySelector('[data-tour="detail-hero"]');
      const box = strip || (dh && dh.parentElement);
      if (box) {
        const br = box.getBoundingClientRect();
        if (br.height && br.bottom > -40 && br.top < vh + 40) {
          S.win = rec(box, br);
          if (strip) { for (const ch of strip.children) { const tb = textBox(ch); if (tb && tb.width > 4 && S.pads.length < N_PADS - 1) { const p = rec(ch, tb); S.pads.push(p); S.arcPads.push(p); } } }
          else {
            const back = box.querySelector(":scope > button"), left = dh.firstElementChild, right = dh.lastElementChild;
            for (const b of [back, left, right !== left ? right : null]) { const tb = textBox(b); if (tb) S.pads.push(rec(b, tb)); }
            const name = dh.querySelector("h2"); const tn = textBox(name); if (tn) S.arcPads.push(rec(name, tn));
          }
        }
      }
    }
    const title = DOC.querySelector('[data-tour="page-title"]');
    if (title && S.pads.length < N_PADS) { const tb = textBox(title.parentElement); if (tb) S.pads.push(rec(title.parentElement, tb)); }
    // solid cards: the named ones plus every top-level solid surface of the page
    const set = new Set(DOC.querySelectorAll(FIXED_CARDS));
    const page = DOC.querySelector(".pmo-page");
    if (page) for (const el of page.querySelectorAll("div")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg) continue;
      if (SOLID.some((c) => bg.indexOf(c) === 0 || bg.indexOf("linear-gradient") === 0 && bg.indexOf(c) > 0 && bg.indexOf(c) < 40)) set.add(el);
    }
    const all = [];
    for (const el of set) {
      if (el.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"], [data-tour="projects-hero"]')) continue;
      if (el.querySelector('[data-tour="detail-hero"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 120 || r.height < 50) continue;
      all.push({ el, r });
    }
    const top = all.filter((a) => !all.some((b) => b !== a && b.el.contains(a.el)));
    const keep = new Set();
    for (const { el } of top) { keep.add(el); if (!el.hasAttribute("data-ms-slab")) el.setAttribute("data-ms-slab", ""); }
    for (const el of marked) if (!keep.has(el)) { el.removeAttribute("data-ms-slab"); el.style.removeProperty("--edge"); marked.delete(el); }
    for (const el of keep) marked.add(el);
    const list = [];
    for (const { el, r } of top) { if (r.bottom < -vh * .5 || r.top > vh * 1.5 || r.right < 0 || r.left > vw) continue; list.push(rec(el, r)); }
    list.sort((a, b) => dist(a) - dist(b));
    S.cards = list.slice(0, N_CARDS);
    // loose text on the open glass (section headings, legends, filter labels) gets a dark scrim plate in the shader
    if (page && S.pads.length < N_PADS) {
      const SKIP = '[data-ms-slab], [data-tour="hero"], [data-tour="projects-hero"], [data-tour="tab-strip"], [data-tour="kpi-strip"], [data-tour="health-cards"], table, [role="tooltip"], [role="dialog"], .recharts-wrapper';
      const loose = [];
      for (const el of page.querySelectorAll('h1, h2, h3, [data-tour="risk-header"], [data-legend], [data-tour="projects-filters"], div[style*="text-transform: uppercase"], label')) {
        if (el.closest(SKIP) || loose.some((x) => x.el.contains(el))) continue;
        const tb = textBox(el); if (!tb || tb.width < 8) continue;
        if (tb.top > vh + 40 || tb.top + tb.height < -40) continue;
        loose.push({ el, tb });
      }
      loose.sort((a, b) => Math.abs(a.tb.top - vh / 2) - Math.abs(b.tb.top - vh / 2));
      for (const { el, tb } of loose) { if (S.pads.length >= N_PADS) break; S.pads.push(rec(el, tb)); }
    }
    // KPI entrances rise bottom-first, right to left (the last cards first)
    const kp = DOC.querySelectorAll('[data-tour="kpi-strip"] > div > div'); kp.forEach((el, i) => el.style.setProperty("--ms-rev", String(kp.length - 1 - i)));
    if (S.foc.el) S.foc.rec = S.cards.find((c) => c.el === S.foc.el) || null;
    observe();
    if (S.onScan) S.onScan();
    S.scanMs = (S.scanMs || 0) + now() - t0;
  }
  const dist = (c) => { const y = c.y, h = c.h, vh = innerHeight; return y + h < 0 ? -(y + h) : y > vh ? y - vh : 0; };

  let scanT = 0, scanRaf = 0;
  const scanSoon = (ms = 200) => { if (scanT && ms > 60) return; clearTimeout(scanT); scanT = setTimeout(() => { scanT = 0; if (!scanRaf) scanRaf = requestAnimationFrame(() => { scanRaf = 0; scan(); }); }, ms); };
  let ro = null;
  const watched = new Set();
  function observe() {
    if (!("ResizeObserver" in window)) return;
    if (!ro) ro = new ResizeObserver(() => scanSoon(120));
    const want = new Set(S.cards.map((c) => c.el)); if (S.hero) want.add(S.hero.el); if (S.win) want.add(S.win.el);
    const side = DOC.querySelector("[data-sidebar]"); if (side) want.add(side);
    for (const el of watched) if (!want.has(el)) { ro.unobserve(el); watched.delete(el); }
    for (const el of want) if (!watched.has(el)) { ro.observe(el); watched.add(el); }
  }
  new MutationObserver((list) => {
    // layout-relevant changes only: HTML elements outside charts, tooltips and the engine's own nodes
    const rel = (n) => n.nodeType === 1 && !(n instanceof SVGElement) && n.tagName !== "CANVAS" && n.tagName !== "I" && !(m0(n));
    const m0 = (n) => { const t = n.parentElement || n; return !!(t.closest && t.closest('.recharts-wrapper, [role="tooltip"], .recharts-tooltip-wrapper')); };
    for (const m of list) { if (m.target && m.target.closest && m.target.closest('.recharts-wrapper, [role="tooltip"], [data-ms-slab], ' + FIXED_CARDS)) continue;
      for (const n of m.addedNodes) if (rel(n)) { scanSoon(220); return; } for (const n of m.removedNodes) if (n.nodeType === 1 && !(n instanceof SVGElement) && n.tagName !== "CANVAS" && n.tagName !== "I") { scanSoon(220); return; } }
  }).observe(DOC.body, { childList: true, subtree: true });
  addEventListener("resize", () => scanSoon(150), { passive: true });
  let lastScan = 0;
  DOC.addEventListener("scroll", (e) => {
    const t = e.target, el = t && t.nodeType === 1 ? t : null; if (!el) return;
    const prev = S.st.has(el) ? S.st.get(el) : el.scrollTop, y = el.scrollTop; S.st.set(el, y);
    S.vel = Math.max(-1, Math.min(1, S.vel + (y - prev) / 240));
    if (now() - lastScan > 700) { lastScan = now(); scanSoon(260); }
  }, { passive: true, capture: true });
  // page or tab change: a gust (the fog swirls, the city shimmers, one sidebar bead slides 20 px)
  const gust = (k) => { if (calm()) return; S.gustT = now(); S.gustK = k; startSDrop(20); };
  new MutationObserver((list) => {
    for (const m of list) if (m.target.getAttribute && m.target.getAttribute("aria-current") === "page") { gust(1); scanSoon(60); setTimeout(() => scanSoon(0), 1150); break; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  DOC.addEventListener("click", (e) => { const t = e.target && e.target.closest && e.target.closest("[data-tab]"); if (t) { gust(.6); setTimeout(() => scanSoon(0), 700); } }, { capture: true, passive: true });
  // the focus card: the one the engine spotlights (fine pointers) or a 450 ms long-press (phones) gets a wider halo
  const TILTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div';
  new MutationObserver(() => {
    if (coarse) return;
    const el = DOC.querySelector("[data-spot]"); const c = el && el.matches(TILTS) ? el : null;
    if (c !== S.foc.el) { S.foc.el = c; S.foc.rec = c ? (S.cards.find((k) => k.el === c) || null) : null; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["data-spot"] });
  if (coarse) {
    let lp = 0;
    addEventListener("touchstart", (e) => {
      const t = e.touches[0]; if (!t) return;
      M.lx = -1; wipeAt(t.clientX, t.clientY, 40);
      const card = e.target && e.target.closest && e.target.closest(TILTS + ", [data-ms-slab]");
      clearTimeout(lp); if (card) lp = setTimeout(() => { S.foc.el = card; S.foc.rec = S.cards.find((k) => k.el === card) || null; }, 450);
    }, { passive: true });
    addEventListener("touchmove", (e) => { const t = e.touches[0]; if (!t) return; wipeAt(t.clientX, t.clientY, 44); clearTimeout(lp); }, { passive: true });
    const up = () => { clearTimeout(lp); S.foc.el = null; S.foc.rec = null; M.lx = -1; };
    addEventListener("touchend", up, { passive: true }); addEventListener("touchcancel", up, { passive: true });
  } else {
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; wipeAt(e.clientX, e.clientY, 40); }, { passive: true });
    DOC.addEventListener("pointerleave", () => { M.lx = -1; }, { passive: true });
  }

  // ── sliding drops ──
  const startDrop = () => {
    const h = S.hero; if (!h || S.drop) return;
    // a gap between the text pads (never under a figure)
    const pads = S.arcPads.map((p) => [p.x - h.x, p.x + p.w - h.x]).sort((a, b) => a[0] - b[0]);
    const gaps = []; let x = 24;
    for (const [a, b] of pads) { if (a - x > 40) gaps.push([x + 14, a - 14]); x = Math.max(x, b); }
    if (h.w - 24 - x > 40) gaps.push([x + 14, h.w - 24]);
    if (!gaps.length) return;
    const g = gaps[(Math.random() * gaps.length) | 0];
    S.drop = { x: g[0] + Math.random() * (g[1] - g[0]), y0: 8 + Math.random() * 18, t0: now(), v: 18 + Math.random() * 8 };
  };
  const startSDrop = (dist) => {
    const s = S.side; if (!(s[2] > 1) || coarse) return;
    const span = dist || 110 + Math.random() * 60;
    const y0 = s[1] + 30 + Math.random() * Math.max(10, s[3] - span - 80);
    S.sdrop = { x: s[0] + s[2] - 9 - Math.random() * 6, y0, t0: now(), v: dist ? 26 : 16, span };
  };

  // ── rain: a drop lands on the glass every few seconds, in the open glass only (never on a card, a figure or a label) ──
  const inside = (r, x, y, m) => r && r[2] > 1 && x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m;
  const okSpot = (x, y) => {
    if (y < 72 || y > innerHeight - (coarse ? 90 : 12) || x < 6 || x > innerWidth - 6) return false;
    for (const c of S.cards) if (inside(cur(c), x, y, 14)) return false;
    for (const p of S.pads) if (inside(cur(p), x, y, 20)) return false;
    if (inside(S.navr, x, y, 0) || inside(S.acct, x, y, 4)) return false;
    if (S.side[2] > 1 && x < S.side[0] + S.side[2] && !inside(S.free, x, y, -8)) return false;
    return true;
  };
  const spawnRain = (t) => {
    const box = cur(S.hero)[2] > 1 ? cur(S.hero) : cur(S.win);
    for (let k = 0; k < 14; k++) {
      let x, y;
      if (!(box[2] > 1)) return;
      x = box[0] + 12 + Math.random() * (box[2] - 24); y = Math.max(box[1], 0) + 10 + Math.random() * (Math.min(box[1] + box[3], innerHeight) - Math.max(box[1], 0) - 20);
      if (!okSpot(x, y)) continue;
      S.rain.push({ x, y, t0: t, r: (coarse ? 4.2 : 3.4) + Math.random() * Math.random() * 4.2 });
      if (S.rain.length > N_RAIN) S.rain.shift();
      return;
    }
  };

  // ── the moment: Breath and First Rain ──
  const resolve = () => { const Mo = S.moment; if (Mo.state !== "run") return; Mo.state = "stop"; Mo.stopAt = now(); Mo.from = momentS(); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, resolve, { passive: true });
  const momentS = () => { const Mo = S.moment; if (Mo.state === "run") return Math.min(3, (now() - Mo.t0) / 1000); if (Mo.state === "stop") return Math.min(3, Mo.from + (3 - Mo.from) * (now() - Mo.stopAt) / 300); return Mo.state === "done" ? 9 : 0; };
  const finish = () => { const Mo = S.moment; if (Mo.state === "done") return; Mo.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} setTimeout(() => html.removeAttribute("data-ms-sweep"), 900); };

  // ── per frame: everything the shader reads, from cached rects (no layout) ──
  const cur = (c) => (c ? [c.x, c.y - (stOf(c.sc) - c.st0), c.w, c.h] : Z);
  let lastT = now(), wipeK = 0;
  function kickWipe() { wipeK = now(); }
  function frame() {
    const t = now(); if (t - S.lastF < 4) return S.vals; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; S.lastF = t;
    const still = calm();
    const sec = still ? 30 : (t - T0) / 1000;
    if (S.scanAt == null) scan();
    decay(dt);
    const hero = cur(S.hero), win = cur(S.win);
    // the moment
    const Mo = S.moment;
    if (Mo.state === "wait") {
      if (still) Mo.state = "done";
      else if (html.getAttribute("data-living-app") === "gl" && hero[2] > 1 && hero[1] < innerHeight && hero[1] + hero[3] > 0) { Mo.state = "run"; Mo.t0 = t; }
    }
    let tm = momentS();
    if (Mo.state === "wait") tm = S.hero ? 0 : 9;
    if (S.forceTm != null) tm = S.forceTm;
    if ((Mo.state === "run" || Mo.state === "stop") && tm >= 3) { finish(); tm = 9; }
    if (Mo.state === "run" && !Mo.swept) {
      const tot = DOC.querySelector('[data-tour="hero-total"] > div:nth-child(2)'); const txt = tot ? tot.textContent : "";
      if (txt !== Mo.lastTxt) { Mo.lastTxt = txt; Mo.lastChange = t; }
      if ((tm >= 2.4 && t - Mo.lastChange > 180) || tm >= 2.7) { Mo.swept = true; html.setAttribute("data-ms-sweep", ""); }
    }
    // the city glow eases to the data over 4 s
    S.glow += (S.glowT - S.glow) * (still ? 1 : 1 - Math.exp(-dt / 1.3));
    if (Math.abs(S.glow - S.glowCss) > .02) { S.glowCss = S.glow; html.style.setProperty("--glow", S.glow.toFixed(2)); }
    // focus halo spring (critically damped: no overshoot)
    const F = S.foc, target = F.el && !still ? 1 : 0;
    F.v += (90 * (target - F.a) - 19 * F.v) * dt; F.a = Math.max(0, Math.min(1, F.a + F.v * dt)); if (F.a < .002 && !target) { F.a = 0; F.v = 0; }
    if (F.el && F.rec) F.rect = cur(F.rec); else if (!F.el && F.a === 0) F.rect = Z;
    // scroll: phones thin the fog a little while moving
    S.vel *= Math.exp(-dt / .3);
    S.en += ((coarse && !still ? Math.min(1, Math.abs(S.vel) * 1.4) : 0) - S.en) * (1 - Math.exp(-dt / .2));
    // the gust
    const ga = (t - S.gustT) / 1000; S.gust = still || ga > 1.6 ? 0 : (S.gustK || 1) * Math.sin(Math.PI * Math.min(1, ga / 1.6)) * (1 - ga / 1.6 * .3);
    // the drops
    if (!still && hero[2] > 1 && Mo.state === "done") {
      if (!S.nextDrop) S.nextDrop = t + 4000 + Math.random() * 4000;
      if (!S.drop && t > S.nextDrop) { startDrop(); S.nextDrop = t + 13000 + Math.random() * 4000; }
    }
    if (!still && S.side[2] > 1 && !S.sdrop) { if (!S.nextSDrop) S.nextSDrop = t + 9000; if (t > S.nextSDrop) { startSDrop(); S.nextSDrop = t + 22000 + Math.random() * 6000; } }
    if (!still && Mo.state === "done") {
      if (!S.nextRain) S.nextRain = t + 1200;
      if (t > S.nextRain) { spawnRain(t); S.nextRain = t + (coarse ? 2600 : 1700) + Math.random() * 2200; }
    }
    const rain = [];
    for (let i = 0; i < N_RAIN; i++) { const R = S.rain[i]; rain.push(R && !still ? [R.x, R.y, (t - R.t0) / 1000, R.r] : [0, 0, -1, 0]); }
    let drop = [-1, 0, 0, 0], sdrop = [-1, 0, 0, 0];
    if (S.drop) {
      const D = S.drop, el = (t - D.t0) / 1000, yb = hero[3] - 10, yh = D.y0 + el * D.v;
      if (!(hero[2] > 1) || yh - yb > D.v * 7) S.drop = null;
      else { const a = Math.min(1, el / .4) * (yh < yb ? 1 : Math.max(0, 1 - (yh - yb) / 8)); drop = [hero[0] + D.x, hero[1] + Math.min(yh, yb + 8), hero[1] + D.y0, a];
        if (yh > yb) drop[1] = hero[1] + yh; }
    }
    if (S.sdrop) {
      const D = S.sdrop, el = (t - D.t0) / 1000, d = el * D.v, end = D.span;
      if (d - end > D.v * 7 || !(S.side[2] > 1)) S.sdrop = null;
      else sdrop = [D.x, D.y0 + d, D.y0, Math.min(1, el / .3) * (d < end ? 1 : Math.max(0, 1 - (d - end) / 6))];
    }
    // the windows' cleared arc (hero, Projects strip or project header), revealed by the moment's hand wipe 1.6-2.5 s
    let arc = Z, arcX = Z;
    const box = hero[2] > 1 ? hero : win;
    if (box[2] > 1 && S.arcPads.length) {
      const ps = S.arcPads.map(cur);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of ps) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0] + p[2]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1] + p[3]); }
      const phoneStack = (y1 - y0) > (x1 - x0) * .8;
      if (phoneStack) { const p = ps[0]; x0 = box[0] + 8; x1 = box[0] + box[2] - 8; y0 = p[1]; y1 = p[1] + p[3]; }
      if (box === hero && !phoneStack) {
        // the dashboard header: one hand-wipe smile, from behind the figures down through the city band and up again
        const yE = phoneStack ? ps[0][1] - 64 : (y0 + y1) / 2, yL = phoneStack ? ps[0][1] - 16 : box[1] + box[3] - 36;
        const half = (x1 - x0) / 2 + 20, sg = Math.max(12, yL - yE), R = (half * half + sg * sg) / (2 * sg);
        arc = [(x0 + x1) / 2, yL - R, R, phoneStack ? 32 : 46];
      } else {
        const half = Math.max(40, (x1 - x0) / 2), s = phoneStack ? 10 : 30, R = (half * half + s * s) / (2 * s);
        arc = [(x0 + x1) / 2, (y0 + y1) / 2 - s + R, R, (y1 - y0) / 2 + (phoneStack ? 22 : 26)];
      }
      const rv = tm >= 9 ? 1 : (S.hero ? (tm < 1.6 ? 0 : Math.min(1, (tm - 1.6) / .9)) : 1);
      const e = rv < .5 ? 4 * rv * rv * rv : 1 - Math.pow(-2 * rv + 2, 3) / 2;
      arcX = phoneStack && box === hero ? Z : [x0 - 20, x1 + 20, e, 1];   // a phone's stacked figures keep plain fogged glass
    }
    const off = (sp, S0) => [((sec * sp[0]) % (S0 * 64)), ((sec * sp[1]) % (S0 * 64))];
    const g0 = off([2.2, .5], 100), g1 = off([3.4, -.4], 180), g2 = off([4.8, .7], 300);
    // a passing car: every 11-17 s a soft light crosses the glass in 5 s, left to right or back
    let sw = [0, 0, 0, 300];
    if (!still && Mo.state === "done") {
      if (!S.swT) { S.swT = t + 5000; S.swDir = 1; S.swC = 0; }
      if (t > S.swT + 5200) { S.swT = t + 11000 + Math.random() * 6000; S.swDir = Math.random() < .5 ? 1 : -1; S.swC = Math.random() < .6 ? 0 : 1; }
      const e = (t - S.swT) / 5200;
      if (e > 0 && e < 1) { const W = innerWidth, k = S.swDir > 0 ? e : 1 - e;
        sw = [-.35 * W + k * 1.7 * W, Math.sin(Math.PI * e) * (.75 + .25 * Math.sin(e * 9.)), S.swC, coarse ? 130 : Math.max(170, W * .13)]; }
    }
    S.vals = { hero, win, tm, drop, sdrop, arc, arcX, rain, sw,
      dA: [g0[0], g0[1], g1[0], g1[1]], dB: [g2[0], g2[1], (sec * .010) % 100, (sec * .004) % 100], tw: sec % 1008, lane: (sec * 15) % (54 * 400) };
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  const uniforms = {
    u_dA: v("dA"), u_dB: v("dB"),
    u_side: () => (frame(), S.side), u_navr: () => S.navr, u_acct: () => S.acct, u_free: () => S.free,
    u_hero: v("hero"), u_win: v("win"), u_arc: v("arc"), u_arcX: v("arcX"),
    u_m: () => { const f = frame(); return [f.tm, .55 + .85 * S.glow, S.en, S.gust]; },
    u_drop: v("drop"), u_sdrop: v("sdrop"),
    u_foc: () => (frame(), S.foc.rect), u_m2: () => { const f = frame(); return [S.foc.a, f.lane, f.tw, M.active ? 1 : 0]; },
    u_wk: () => [1 / (M.w * CELL), 1 / (M.h * CELL), 0, 0],
  };
  for (let i = 0; i < N_CARDS; i++) uniforms["u_c" + i] = () => (frame(), cur(S.cards[i]));
  for (let i = 0; i < N_PADS; i++) uniforms["u_p" + i] = () => (frame(), cur(S.pads[i]));
  for (let i = 0; i < N_RAIN; i++) uniforms["u_rn" + i] = () => frame().rain[i];
  uniforms.u_sw = v("sw");
  // the living river (src/living/river.js): where its water touches the left edge of the page, so the sidebar's glass can catch its light
  let rvEl = null, rvRec = null;
  const river = () => {
    const pic = DOC.querySelector('[data-living="river"] .c-river-pic'), G = pic && pic.__river && pic.__river.G; if (!G || G.phone) { rvEl = rvRec = null; return; }
    if (rvEl !== pic || !rvRec) { rvEl = pic; rvRec = rec(pic, pic.getBoundingClientRect()); }
  };
  setInterval(() => { if (!DOC.hidden) { rvRec = null; river(); } }, 1500);
  uniforms.u_rv = () => { if (!rvRec || !rvEl.isConnected || !(S.side[2] > 1) || Math.abs(rvRec.x - S.side[0] - S.side[2]) > 6) return Z; const G = rvEl.__river.G, r = cur(rvRec); return [r[1] + G.at(0, 0)[1], G.V.su * G.S, 1, 0]; };

  try { window.__pmoMonsoon = { vals: () => ({ ...frame(), side: S.side, navr: S.navr, free: S.free, cards: S.cards.map(cur), pads: S.pads.map(cur), moment: S.moment.state, glow: S.glow, nScan: S.nScan, scanMs: Math.round(S.scanMs), slabs: marked.size, map: [M.w, M.h, M.active] }), wipe: (x0, y0, x1, y1) => stroke(x0, y0, x1, y1, 40), momentAt: (v) => { S.forceTm = v; } }; } catch {}
  const heroLive = () => { const s = html.getAttribute("data-living-hero"); return s === "gl" || s === "still"; };
  const winLive = () => { const s = html.getAttribute("data-living-win"); return s === "gl" || s === "still"; };
  let appL = null, heroL = null;
  appL = layer({ where: "app", fragment: MONSOON(coarse, true), uniforms: { ...uniforms, u_org: () => [0, 0, innerWidth, innerHeight], u_skip: () => (winLive() ? 2 : heroLive() ? 1 : 0), u_wok: binder(() => appL) },
    still: 30, fallback: "#070A1C", scale: coarse ? 0.4 : 0.5, budget: coarse ? 220000 : 900000 });
  heroL = layer({ where: "hero", fragment: MONSOON(coarse), uniforms: { ...uniforms, u_org: () => { const h = frame().hero; return [h[0] + 1, h[1] + 1, innerWidth, innerHeight]; }, u_skip: 0, u_wok: binder(() => heroL) },
    still: 30, scale: "device" });
  // the Projects strip and the project header draw their window in their own canvas (their own layer)
  let winL = null;
  winL = layer({ where: '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])', name: "win", fragment: MONSOON(coarse),
    uniforms: { ...uniforms, u_org: () => { const w = frame().win; return [w[0] + 1, w[1] + 1, innerWidth, innerHeight]; }, u_skip: 0, u_wok: binder(() => winL) },
    still: 30, scale: "device" });
  scanSoon(50);
  // a once-a-second check that the window under the text has not moved since the last scan (an entrance or a late
  // badge can move the header without resizing it): one rect read, a rescan only when it moved
  setInterval(() => {
    if (DOC.hidden || scanT || scanRaf) return;
    const w = S.hero || S.win; if (!w || !w.el.isConnected) return;
    const r = w.el.getBoundingClientRect(), c = cur(w);
    if (Math.abs(r.top - c[1]) > 2 || Math.abs(r.height - c[3]) > 2 || Math.abs(r.left - c[0]) > 2) scanSoon(0);
  }, 1000);
  // phones: the canvas rests while the drawer is open over it
  S.onScan = () => { if (!coarse || !appL) return; const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } };
  // every card's 1 px edge picks up the nearest neon (twice a second, only when it changes visibly)
  const ROSE = [240, 180, 106], CYAN = [124, 207, 228];
  setInterval(() => {
    if (DOC.hidden) return;
    const sec = calm() ? 0 : (now() - T0) / 1000;
    for (const c of S.cards) {
      const r = cur(c); const k = .5 + .5 * Math.sin(r[0] * .0042 + r[1] * .0023 + sec * .05);
      const q = Math.round(k * 6) / 6; const col = ROSE.map((a, i) => Math.round(a + (CYAN[i] - a) * q));
      const s = `rgba(${col[0]},${col[1]},${col[2]},.26)`;
      if (c.edge !== s) { c.edge = s; c.el.style.setProperty("--edge", s); }
    }
  }, 500);
  // a neon light passes along the cumulative line every 14 s
  if (!coarse) {
    let gT = 0;
    const glint = () => {
      gT = 0;
      for (const old of DOC.querySelectorAll(".ms-bead")) if (!old.__src || !old.__src.isConnected) old.remove();
      const src = DOC.querySelector(".recharts-area-curve, .recharts-line-curve");
      const wrap = src && src.closest(".recharts-wrapper");
      if (!src || !wrap || !src.getAttribute("d")) return;
      let g = wrap.querySelector(":scope > .ms-bead");
      if (!g) { g = DOC.createElement("i"); g.className = "ms-bead"; g.setAttribute("aria-hidden", "true"); wrap.appendChild(g); g.__src = src;
        g.addEventListener("animationend", () => g.classList.remove("ms-go")); }
      const d = src.getAttribute("d");
      if (g.__d !== d) { g.__d = d; g.style.offsetPath = `path("${d}")`; }
    };
    new MutationObserver(() => { if (!gT) gT = setTimeout(glint, 900); }).observe(DOC.body, { childList: true, subtree: true });
    setInterval(() => { if (DOC.hidden || calm()) return; const g = DOC.querySelector(".ms-bead"); if (g && !g.classList.contains("ms-go")) g.classList.add("ms-go"); }, 14000);
  }
}
