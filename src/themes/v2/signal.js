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
const CARDS = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");
const RAINS = Array.from({ length: N_RAIN }, (_, i) => `RAIN(u_rn${i})`).join(" ");
const RAINBS = Array.from({ length: N_RAIN }, (_, i) => `RAINB(u_rn${i})`).join(" ");
const PADS = Array.from({ length: N_PADS }, (_, i) => `PAD(u_p${i})`).join(" ");
const MONSOON = (phone) => (phone ? "#define PHONE 1\n" : "") + GLSL + `
const vec3 BASE = vec3(.027, .039, .110);   // #070A1C indigo night
const vec3 PLUM = vec3(.118, .047, .149);   // #1E0C26 wet plum glass
const vec3 ROSE = vec3(1., .435, .620);     // #FF6F9E
const vec3 CYAN = vec3(.310, .847, .918);   // #4FD8EA
const vec3 COOL = vec3(.812, .890, 1.);     // #CFE3FF
const vec3 VIOL = vec3(.624, .482, 1.);     // #9F7BFF
uniform vec4 u_org; uniform float u_skip; uniform float u_wok;
uniform vec4 u_dA; uniform vec4 u_dB;       // drift (css px): grid 90 xy, grid 160 xy | grid 260 xy, fog xy (/1000)
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_free;
uniform vec4 u_hero; uniform vec4 u_win;
${Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("")}
${Array.from({ length: N_PADS }, (_, i) => `uniform vec4 u_p${i};`).join("")}
${Array.from({ length: N_RAIN }, (_, i) => `uniform vec4 u_rn${i};`).join("")}
uniform vec4 u_arc;    // the pre-cleared arc: centre x, y, radius, half width (css)
uniform vec4 u_arcX;   // x from, x to, reveal 0..1, on
uniform vec4 u_m;      // x moment seconds (9 = done), y city glow, z scroll thinning, w gust
uniform vec4 u_drop;   // sliding drop: x (<0 none), head y, start y, head alpha
uniform vec4 u_sdrop;  // sidebar drop
uniform vec4 u_foc;    // long-pressed / hovered card (css rect)
uniform vec4 u_m2;     // x focus strength, y lite, z twinkle clock (s), w unused
uniform vec4 u_sw;     // a passing car's light: band centre x (css), strength, warm 0 / cyan 1, width
uniform vec4 u_wk;     // 1 / (map w * cell), 1 / (map h * cell)
uniform sampler2D u_wipe;

vec4 h42(vec2 p){ vec4 p4 = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); p4 += dot(p4, p4.wzxy + 33.33);
  return fract((p4.xxyz + p4.yzzw) * p4.zywx); }
float hexd(vec2 v){ v = abs(v); return max(v.x * .866 + v.y * .5, v.y); }
vec3 pal(float h){ return h < .35 ? ROSE : h < .65 ? CYAN : h < .90 ? COOL : VIOL; }
float sq(float x){ return x * x; }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
float inR(vec2 p, vec4 r){ return r.z > 1. && p.x >= r.x && p.x < r.x + r.z && p.y >= r.y && p.y < r.y + r.w ? 1. : 0.; }
float fbmF(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
#ifdef PHONE
  for (int i = 0; i < 3; i++) { s += a * vn(p); p = m * p; a *= .5; } return s / .875;
#else
  for (int i = 0; i < 3; i++) { s += a * vn(p); p = m * p; a *= .5; } return s / .875;
#endif
}

float SMALLW = 0.;  // a short window (the Projects strip): no giant discs in it
float GYS = 1. / 900.;   // GY per css px
float SWP = 0.;   // the passing light, set per pixel (droplets glint as it crosses)
float GY = -1.;   // set per pixel: the window-relative height inside the header / strip (else the viewport's)
// one grid of out-of-focus lights: a 6-blade aperture disc per occupied cell. Sharp (wiped glass): an even disc with
// a slightly brighter rim, crisp edge, colours at full neon. Fogged: the light spreads into a wider, softer disc with a
// scattered halo round it (the condensation glows with it). Discs stay within .15 cell of their cell's centre and the
// halo ends by .8 cell, so the 2 x 2 nearest cells are all a pixel can see.
vec3 grid(vec2 q, float S, vec2 off, float dens, float blur, float g, vec3 band){
  vec2 p = (q + off) / S; vec2 id = floor(p - .5);
  vec3 acc = vec3(0.);
  for (int j = 0; j <= 1; j++) for (int i = 0; i <= 1; i++) {
    vec2 cid = id + vec2(float(i), float(j));
    vec4 h = h42(cid + g * 37.1);
    // a band's density follows the height of the cell's centre (never the pixel's: a disc is whole or absent)
    float dn = band.z > 0. ? smoothstep(.72, 1.02, band.x + ((cid.y + .5) * S - off.y) * band.y) * band.z : dens;
    if (h.x > dn) continue;
    vec4 k = fract(h.wzyx * 7.13 + .37);
    vec2 v = (p - (cid + .5 + (h.yz - .5) * .3)) * S;
    float r = (.13 + .16 * k.x) * S;
    float rb = r * (1. + .32 * blur);
    float d = mix(length(v), hexd(v), .32 * (1. - blur));
    float soft = max(mix(.9, .55 * rb, blur * blur), 1.15 / u_dpr);
    float a = 1. - smoothstep(rb - soft, rb + soft * .35, d);
    float halo = blur * exp(-d * d / (rb * rb * 1.5)) * (1. - smoothstep(.42 * S, .78 * S, d));
    if (a + halo < .003) continue;
    float rim = smoothstep(rb * .62, rb - .6, d) * a * (1. - blur) * (S > 200. ? .3 : 1.);   // a giant disc has no ring: it would read as a bubble
    float tw = .80 + .20 * sin(6.2831853 * (k.y + u_m2.z * (.03 + .06 * k.z)));
    vec3 pc = pal(h.w);
    float cool = h.w >= .65 && h.w < .9 ? 1. : 0.;   // white lights: no glassy ring, a little dimmer (else they read as bubbles)
    rim *= 1. - .65 * cool;
    float amp = (.30 + .70 * k.w * k.w) * (1. - .22 * cool) * tw * mix(1.15, .62, k.x * step(150., S));   // the biggest discs are the faintest
    acc += (pc * (a * (.58 + .70 * rim) * mix(1., .70, blur) + halo * .44) + vec3(.6, .65, .75) * rim * .12) * amp;
  }
  return acc;
}
vec3 bokeh(vec2 q, float blur, float dk, float yy){
  vec3 b = vec3(0.);
  // the city itself, low in the window: a dense band of small lights
  if (yy > .62) b += grid(q, 54., u_dA.xy * .7 + vec2(0., 11.), 0., blur, 3., vec3(yy - q.y * GYS, GYS, .66)) * 1.05;
#ifndef PHONE
  b += grid(q, 96., u_dA.xy, .40 + dk, blur, 0., vec3(0.)) * .78;
#endif
  if (SMALLW < .5) b += grid(q, 168., u_dA.zw, .50 + dk, blur, 1., vec3(0.)) * .86;
  if (SMALLW < .5) b += grid(q, 280., u_dB.xy, .56 + dk * .5, blur, 2., vec3(0.)) * .74;
  return b;
}
// the city glow low on the window (its strength = the share of projects approved, never below a calm night)
vec3 glow(vec2 q){
  float yy = GY >= 0. ? GY : q.y / u_org.w;
  float band = exp(-sq((yy - 1.04) / .36));
  float sky = .55 + .6 * vn(vec2(q.x * .0034 + 3.7, 1.3));
  float lowC = exp(-sq((yy - .95) / .3)) * exp(-sq((q.x / u_org.z - .25) / .35));
  float band2 = exp(-sq((yy - .80) / .22));
  return (mix(VIOL, ROSE, .75) * (GY >= 0. ? .24 : .26) * band * sky + mix(CYAN, VIOL, .4) * .085 * band2 * (1.2 - sky) + CYAN * .08 * lowC + vec3(.008, .016, .04) * exp(-sq((yy - .45) / .6))) * u_m.y;
}
// the far city: small points of light low in the window (windows, street lights) and two lanes of slow traffic;
// sharp where the glass is clear, a soft smear of light where it is fogged
vec3 cityPts(vec2 q, float yy, float blur){
#ifdef PHONE
  return vec3(0.);
#endif
  if (yy < .62 || blur > .62) return vec3(0.);
  vec3 c = vec3(0.);
  float S = 21.;
  vec2 p = q / S + vec2(u_dB.x * .003, 0.); vec2 id = floor(p), f = fract(p) - .5;
  vec4 h = h42(id + 311.);
  float sh = 1. - smoothstep(.25, .62, blur);
  if (h.x < smoothstep(.62, .98, yy) * .55) {
    vec2 o = (h.yz - .5) * .5; float d = length((f - o) * S);
    float r = 1.5 + 1.5 * h.w;
    float tw = .7 + .3 * sin(6.2831853 * (h.z + u_m2.z * (.04 + .12 * h.y)));
    vec3 pc = h.w < .45 ? vec3(1., .82, .62) : pal(fract(h.y * 3.1));
    c += pc * exp(-d * d / (r * r)) * .9 * tw * sh;
  }
  // traffic: headlights drifting one way, tail lights the other, in two thin lanes
  for (int k = 0; k < 2; k++) {
    float dir = k == 0 ? 1. : -1., y0 = k == 0 ? 0. : 6.;
    float dy = (yy - .955) / GYS - y0;   // px from the lane
    float lx = q.x + dir * u_m2.y; float cell = floor(lx / 54.), fx = lx - cell * 54.;
    vec4 hc = h42(vec2(cell, float(k) * 7.3) + 5.1);
    if (hc.x < .55 && abs(dy) < 8.) {
      float cx = 12. + 30. * hc.y; float so = mix(.7, 4.5, blur);
      vec3 lc = k == 0 ? vec3(1., .93, .8) : vec3(1., .25, .35);
      float e = exp(-(sq(fx - cx) + sq(dy)) / (1.6 + so * so)) + exp(-(sq(fx - cx - 4.) + sq(dy)) / (1.6 + so * so));
      c += lc * e * mix(.8, .14, blur);
    }
  }
  return c;
}
// a bead of water: a small lens showing the city sharp, upside down and magnified, never fogged
vec3 bead(vec3 col, vec2 q, vec2 c, float r, float vis){
  vec2 v = (q - c) / r; float d2 = dot(v, v);
  if (d2 >= 1. || vis < .01) return col;
  float d = sqrt(d2), rp = r * u_dpr, aa = min(.5, 1.3 / rp);
  float m = (1. - smoothstep(1. - aa - .08, 1., d)) * vis;
  vec3 lens;
  if (rp < 5.) {
    // a small bead (a few internal pixels): a darker body, a lit lower edge and one highlight, no detail to alias
    lens = col * .55 + BASE * .3 + pal(fract(c.x * .0131 + c.y * .0077)) * .22 * clamp(.3 + v.y, 0., 1.);
    lens += vec3(.85, .9, 1.) * .34 * (1. + 2. * SWP) * smoothstep(.75, .1, length(v + vec2(.35, .38)));
  } else {
    vec2 rq = c - v * r * 6. - vec2(0., r * 4.);
    lens = BASE + vec3(.03, .035, .07) + glow(rq) * 1.8 + grid(rq, 280., u_dB.xy, .8, .1, 2., vec3(0.)) * 1.1;
    lens *= 1. - .62 * smoothstep(.4, 1., d) * (.35 + .65 * clamp(.5 + v.y, 0., 1.));
    lens += vec3(.92, .95, 1.) * .32 * (1. + 2. * SWP) * exp(-dot(v + vec2(.34, .40), v + vec2(.34, .40)) * 18.);
    lens += (ROSE + CYAN) * .09 * smoothstep(.5, .95, d) * clamp(v.y, 0., 1.);
    vec2 cv = v - vec2(.05, .42);
    lens += pal(fract(c.x * .0131 + c.y * .0077)) * .5 * exp(-dot(cv, cv) * 10.);   // the city, inverted, glowing in the drop's lower half
  }
  return mix(col, lens, m);
}
// rivulets: drops that ran down the glass earlier. One per 64 px column at most: a thin wavy line of clear glass with a
// bead at its foot. Each column renews every 36 s (offset per column): the drop runs down at <= 30 css px/s, the line
// stays clear, then condenses back over its last 12 s, so somewhere on the glass a drop is always slowly running.
vec4 rivulet(vec2 q, out vec3 head){
  head = vec3(-1.);
  float W = 64.; float cx = floor(q.x / W);
  vec4 h = h42(vec2(cx, 91.7));
  float T = u_m2.z + h.z * 36., ep = floor(T / 36.), age = T - ep * 36.;
  vec4 e = h42(vec2(cx, ep) + 17.3);
  if (e.x > .62) return vec4(0.);
  float top = 70. + e.y * (u_org.w - 40.) - 120.;
  float len = 50. + 230. * e.z * e.z, v = 16. + 12. * e.w;
  float run = min(len, age * v);
  float x0 = (cx + .22 + .56 * e.w) * W;
  float yy = clamp(q.y, top, top + run);
  float xs = x0 + 3.2 * sin(yy * .034 + e.z * 6.) + 1.4 * sin(yy * .107 + e.y * 9.);
  float hx = x0 + 3.2 * sin((top + run) * .034 + e.z * 6.) + 1.4 * sin((top + run) * .107 + e.y * 9.);
  float fade = 1. - smoothstep(24., 36., age);
  head = vec3(hx, top + run + 2., (run < len ? 4.4 : 3.6 + 1.4 * e.y) * smoothstep(0., .5, age) * (1. - smoothstep(33., 36., age)));
  if (q.y < top - 2. || q.y > top + run + 1.) return vec4(0., 0., 0., fade);
  float w = 1.2 + 1.6 * (q.y - top) / max(len, 1.);
  float line = (1. - smoothstep(w * .5, w + 1.1 / u_dpr + .6, abs(q.x - xs))) * smoothstep(top - 2., top + 14., q.y);
  return vec4(line * fade, xs, 0., fade);
}
float wipeR(vec2 p){ return u_wok > .5 ? texture2D(u_wipe, p * u_wk.xy).r : 0.; }
// the pre-cleared arc of a window (hero / strip / project header), revealed left to right by the moment's hand wipe
float arcD(vec2 p){ return abs(length(p - u_arc.xy) - u_arc.z) - u_arc.w; }
float arcAlong(vec2 p){
  float a = smoothstep(u_arcX.x - 70., u_arcX.x + 10., p.x) * (1. - smoothstep(u_arcX.y - 10., u_arcX.y + 70., p.x));
  float front = mix(u_arcX.x - 90., u_arcX.y + 90., u_arcX.z);
  return a * (1. - smoothstep(front - 70., front, p.x));
}
// a sliding drop's cleared trail (24 px/s, the trail fogs back over ~6 s)
float trail(vec2 q, vec4 D){
  if (D.x < 0. || q.y < D.z - 4. || q.y > D.y + 2.) return 0.;
  float xs = D.x + 2.6 * sin(q.y * .043 + 1.7) + 1.2 * sin(q.y * .13);
  float ag = (D.y - q.y) / 24.;
  return exp(-ag / 2.4) * (1. - smoothstep(2.2, 4.4, abs(q.x - xs))) * smoothstep(D.z - 4., D.z + 4., q.y);
}
vec2 dropHead(vec4 D){ float y = D.y; return vec2(D.x + 2.6 * sin(y * .043 + 1.7) + 1.2 * sin(y * .13), y); }

#define RAIN(R) if (R.z >= 0.) { float d_ = length(q - R.xy); rainC = max(rainC, exp(-R.z / 2.3) * (1. - smoothstep(R.w * 1.5, R.w * 2.7, d_ + wn * 7.))); }
#define RAINB(R) if (R.z >= 0.) { float d_ = length(q - R.xy); if (R.z < .42) col += vec3(.85, .9, 1.) * .16 * exp(-sq((d_ - R.w * (.8 + R.z * 9.)) / 1.4)) * (1. - R.z / .42) * pm; \
  col = bead(col, q, R.xy + vec2(0., min(R.z, 30.) * .18), R.w, smoothstep(0., .06, R.z) * (1. - smoothstep(20., 28., R.z)) * pm); }
#define CARD(R) if (R.z > 1.) { dm = min(dm, sdR(q, R, 14.)); }
#define PAD(R) if (R.z > 1.) { vec2 c_ = R.xy + .5 * R.zw; vec2 hb_ = .5 * R.zw + 6.; float rr_ = min(hb_.y, 26.); pm = min(pm, smoothstep(0., 32., sdBox(q - c_, hb_ - rr_) - rr_)); }

void main(){
  vec2 q = u_org.xy + vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
  // the app pass leaves the header to its own sharper canvas while that one is live
  if ((u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 18.) < -2.) || (u_skip > 1.5 && u_win.z > 1. && sdR(q, u_win, 14.) < -2.)) { gl_FragColor = vec4(BASE + glow(q) + dither(), 1.); return; }
  // solid cards: nothing of the window shows through them
  float dm = 1e4;
  ${CARDS}
  if (dm < -3.) { gl_FragColor = vec4(BASE, 1.); return; }
  float tm = u_m.x;
  float side = inR(q, u_side);
  float inHero = u_hero.z > 1. && sdR(q, u_hero, 18.) < 0. ? 1. : 0.;
  float inWin = u_win.z > 1. && sdR(q, u_win, 14.) < 0. ? 1. : 0.;
  float glass = max(inHero, inWin);
  float pm = 1.;
  ${PADS}
  GYS = 1. / u_org.w;
  if (inHero > .5) { float hh = u_org.z < 720. ? min(u_hero.w, 236.) : u_hero.w; GY = .45 + .6 * (q.y - u_hero.y) / hh; GYS = .6 / hh; } else if (inWin > .5) { GY = .5 + .55 * (q.y - u_win.y) / u_win.w; GYS = .55 / u_win.w; SMALLW = u_win.w < 130. ? 1. : 0.; }
  if (pm < .02) { gl_FragColor = vec4(BASE + glow(q) * .14 + dither(), 1.); return; }   // deep under a figure: dark glass only
  float wn = vn(q * .085) - .5;

  // the wipe map: R = clearance (decays), G = the stroke's profile (static: streaks and the droplet line)
  float Rw = 0., Gw = 0.;
  if (u_wok > .5) { vec4 t = texture2D(u_wipe, q * u_wk.xy); Rw = t.r; Gw = t.a; }
  float fresh = Gw > .01 ? clamp(Rw / Gw, 0., 1.) : 0.;

  // condensation: one fbm, thicker low on the glass, swirled by a gust on a page change
  vec2 fq = q * .0045 + u_dB.zw + u_m.w * vec2(.9 * sin(q.y * .006 + 1.), .6 * cos(q.x * .005));
  float fb = fbmF(fq);
  float fogF = .52 + .48 * smoothstep(.2, .8, fb);
  fogF = clamp(fogF * mix(.86, 1.12, q.y / u_org.w), 0., 1.);
  // the moment, 0-1 s: the breath rises from the bottom of the window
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
  float clearT = max(trail(q, u_drop), trail(q, u_sdrop));
  // raindrops that land on the glass clear a small round of fog that condenses back over ~6 s
  float rainC = 0.;
  ${RAINS}
  clearT = max(clearT, rainC);
  vec3 rh; vec4 rv = rivulet(q, rh);
  clearT = max(clearT, rv.x);
  float clearAll = max(max(clearW, arcC), clearT);
  float fog = fogF * (1. - clearAll) + fogF * regrow;
  if (glass > .5) fog = max(fog, (1. - clearAll) * ((u_org.z < 720. ? .5 : .72) + .28 * smoothstep(.2, .8, fb)) * breath);
  fog = max(fog, streak * .55 * max(fogF, .6));
  // each card keeps a halo of clear glass round it; the hovered or long-pressed card a wider one
  float halo = dm > 0. ? 1. - smoothstep(6., 18., dm) : 0.;
  if (u_m2.x > .001) { float df = sdR(q, u_foc, 14.); if (df > 0.) halo = max(halo, (1. - smoothstep(6., 18. + 44. * u_m2.x, df)) * u_m2.x); }
  fog *= 1. - .86 * halo;
  fog *= 1. - .16 * u_m.z;
  fog = mix(1., clamp(fog, 0., 1.), pm);   // under the figures the glass stays fogged and dim

  // the city beyond, softened and dimmed by the fog (35 % and greyer when fogged), the fog lit from behind
  float blur = mix(.14, 1., fog);
  vec3 L = glow(q), B = bokeh(q, blur, glass * .14, GY >= 0. ? GY : q.y / u_org.w) + cityPts(q, GY >= 0. ? GY : q.y / u_org.w, blur);
  if (u_m.w > .01) B *= 1. + u_m.w * .3 * sin(q.x * .021 + q.y * .013 + u_time * 7.);
  vec3 sc = L * mix(1.2, .95, fog) + B * mix(1.25, .78, fog);
  sc = mix(sc, vec3(lum(sc)), .12 * fog);
  // the fog scatters the city's light: a milky, softly coloured veil, lighter than clear glass, with the frosted grain
  // of fine condensation in it (never grey smoke). Clear glass is the deep night itself.
  float hz = vn(q * .0021 + vec2(u_dB.z * .3, 4.)), hz2 = fract(hz * 3.7 + fb);
  float mt = vn(q * .21 + vec2(3.1, u_dB.w * 2.));
  vec3 milk = vec3(.020, .024, .050) + mix(mix(ROSE, VIOL, hz2), CYAN, smoothstep(.35, .75, hz)) * (.012 + .022 * hz2) + L * .42 + B * .30;
  milk *= .80 + .40 * mt * smoothstep(.35, .9, fog);
  // now and then a car passes on the street below: a broad soft light slides across the fogged glass
  float swp = u_sw.y > .001 ? u_sw.y * exp(-sq((q.x - u_sw.x + (q.y - u_org.w * .5) * .45) / u_sw.w)) : 0.;
  vec3 swc = mix(vec3(1., .80, .62), CYAN, u_sw.z); SWP = swp;
  milk += swc * swp * .05 * (.6 + .8 * mt);
  vec3 col = BASE * (.72 + .28 * fog) + sc + milk * fog;
  col += (vec3(.10, .10, .16) + L * .8) * wedge;   // the hand's wet edge as it sweeps
  // a rivulet's water catches the light along both its edges
  float rspec = smoothstep(.08, .45, rv.x) * (1. - smoothstep(.55, .98, rv.x));
  col += (vec3(.42, .46, .62) * .32 + L * .7 + B * .45 + swc * swp * .5) * rspec * pm;
  // the wiped edge: condensation piles up along it in a faint bright line
  col += (vec3(.05, .055, .09) + L * .4) * clearW * (1. - clearW) * 2.2 * (1. - fresh * .3);
  col += (ROSE * .35 + CYAN * .65) * halo * .035 * (1. - fog);   // the clear halo catches the neon

  // beads on the fogged glass (none where it was wiped)
  {
    vec2 cell = floor(q / 30.); vec4 bh = h42(cell + 13.7);
    float dens = side > .5 ? .12 : glass > .5 ? .2 : .08;
    if (bh.x < dens) {
#ifdef PHONE
      vec2 c = (cell + .3 + .4 * bh.yz) * 30.; float r = 4.5 + 6. * bh.w * bh.w;
#else
      vec2 c = (cell + .3 + .4 * bh.yz) * 30.; float r = 3.6 + 5. * bh.w * bh.w;
#endif
      float vis = smoothstep(.45, .7, fogF) * (1. - smoothstep(.1, .3, wipeR(c)));
      if (glass > .5) vis *= 1. - (1. - smoothstep(-14., 4., arcD(c))) * arcAlong(c);
      vis *= 1. - (dm > 0. ? 1. - smoothstep(4., 14., dm) : 0.);
      // the moment, 1.0-1.6 s: a few drops strike the glass (a small ring, a brief light), then the bead forms
      if (tm < 2.) { float ti = 1. + .6 * fract(bh.y * 7.31);
        if (bh.w > .82 && glass > .5) {
          float a = tm - ti, dd = length(q - c);
          vis *= smoothstep(0., .08, a);
          if (a > 0. && a < .34) col += vec3(.9, .95, 1.) * .14 * exp(-sq((dd - (3. + a * 50.)) / 1.6)) * (1. - a / .34);
          if (a > 0. && a < .15) col *= 1. + .12 * (1. - a / .15) * exp(-dd * dd / 500.);
        } else vis *= smoothstep(.6, 1.1, tm);
      }
      col = bead(col, q, c, r, vis);
    }
    // the hand wipe leaves a line of droplets along its edges
    if (glass > .5 && u_arcX.w > .5) {
      vec2 c2 = floor(q / 11.); vec4 b2 = h42(c2 + 77.1);
      vec2 cc = (c2 + .25 + .5 * b2.yz) * 11.; float de = arcD(cc);
      float on = exp(-sq((de - 3.) / 5.)) * arcAlong(cc) * step(b2.x, .62) * smoothstep(1.7, 2.3, tm);
      if (on > .05) col = bead(col, q, cc + vec2(0., 2. + 3. * b2.w), 1.8 + 2.2 * b2.w * b2.w, on);
    }
  }
#ifndef PHONE
  // droplets along the wiped edges, sagging lower as the stroke ages
  if (u_wok > .5 && u_m2.w > .5) {
    for (int k = 0; k < 2; k++) {
      vec2 cell = floor(q / 13.) - vec2(0., float(k)); vec4 bh = h42(cell + 51.3);
      if (bh.x < .6) {
        vec2 anc = (cell + .5) * 13.; vec4 wt = texture2D(u_wipe, anc * u_wk.xy);
        float onE = smoothstep(.12, .2, wt.a) * (1. - smoothstep(.36, .48, wt.a)) * smoothstep(.05, .14, wt.r);
        if (onE > .01) { float ag = 1. - clamp(wt.r / max(wt.a, .001), 0., 1.);
          col = bead(col, q, anc + (bh.yz - .5) * 9. + vec2(0., ag * 14. * (.5 + bh.w)), 1.6 + 1.8 * bh.w, onE); }
      }
    }
  }
#endif
  // the raindrops that have landed: a faint ring as each strikes, then a bead that slowly sags
  ${RAINBS}
  // the rivulet's bead: at the foot of the line, or running at its head
  if (rh.z > .5) col = bead(col, q, rh.xy, rh.z, pm * (1. - side * .3));
  // the sliding drops
  if (u_drop.x > 0. && u_drop.w > .01) col = bead(col, q, dropHead(u_drop), 5., u_drop.w);
  if (u_sdrop.x > 0. && u_sdrop.w > .01) col = bead(col, q, dropHead(u_sdrop), 4., u_sdrop.w);

  // a faint contact shadow round each card
  if (dm > 0.) col *= 1. - .34 * exp(-dm / 2.6);

  // ── zones ──
  if (side > .5) {
    // the sidebar: wet plum glass, a dimmer city; under labels never brighter than #2E1A3A
    col = PLUM + (col - BASE) * .5 + vec3(.03, .01, .04) * exp(-(q.y - u_side.y) / 280.);
    col += vec3(.06, .03, .08) * exp(-((u_side.x + u_side.z) - q.x) / 1.5);   // the wet edge
    float capT = max(max(inR(q, u_navr), inR(q, u_acct)), 0.);
    float edgeS = q.x > u_side.x + u_side.z - 22. ? 1. : 0.;
    // caps in the same (encoded) luma as lum(): #2E1A3A under the labels = .128; PLUM itself = .0695
    float cap = inR(q, u_free) > .5 ? .24 : edgeS > .5 ? .2 : capT > .5 ? .128 : .16;
    // a soft knee: the city still shows as a dim plum glow under the labels, never brighter than the cap
    vec3 ad = max(col - PLUM, 0.); float a = lum(ad), room = cap - lum(PLUM);
    col = PLUM + ad * (a > 1e-4 ? room * (1. - exp(-a / room)) / a : 1.);
  }
  // text pads: the figures sit on dark, deeply fogged glass (the city only a faint glow under them)
  col = mix(BASE + (col - BASE) * .14, col, pm);
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`;

export const __monsoon = { MONSOON, N_CARDS, N_PADS };   // test hook
let cache = null;

export default function signal() {
  if (cache) return cache;
  const K = "signal", H = `html[data-theme="${K}"]`;
  const PAGE = "#070A1C", SIDE = "#1E0C26", SURF = "#0E1226", RAISED = "#131830", HI = "#171C38", FLOAT = "#111630";
  const ORCH = "#F06ADF", ORCH2 = "#F58BE6", CY = "#4FD8EA", RO = "#FF6F9E";
  const TEXT = "#EEF0F8", SOFT = "#CACEE0", MUTED = "#A0A6C0", DIM = "#8D93AD";
  const W = (a) => `rgba(255,255,255,${a})`, P = (a) => `rgba(7,10,28,${a})`;
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;
  const CARD = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const FR = "'Monsoon Fraunces','Fraunces',Georgia,serif", TIGHT = "'Inter Tight','Inter',system-ui,sans-serif";
  const MONO = "'JetBrains Mono','Geist Mono',monospace";
  const FRV = `"opsz" 36, "SOFT" 100, "WONK" 0`;

  cache = {
    key: K, name: "Monsoon", mode: "dark", group: "2.0",
    blurb: "Monsoon night through fogged glass; wipe it clear with a finger. The city beyond brightens as approvals rise.",
    swatch: { side: SIDE, page: PAGE, hero: "#0E1226", accent: ORCH, line: CY },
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
    brand: { blue: ORCH, blueBright: ORCH2, gold: CY, goldDeep: "#2FB5C8", goldText: CY },
    data: { positive: "#57D68D", info: "#6FB6FF", warning: "#FFB547", danger: "#FF6A5C", neutral: MUTED, violet: "#B79CFF", cyan: CY },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#EEE2F2", sidebarFgSoft: "#B9A3C6", sidebarFgOn: "#FFFFFF", sidebarName: "#EEE2F2",
      sidebarBorder: W(.07), sidebarHover: "rgba(240,106,223,.08)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(7,10,28,0.72)",
      border: W(.07), borderStrong: W(.14), borderAccent: "rgba(240,106,223,.42)",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#22061E",
      inputBg: "#0B0F22", inputBorder: W(.12), inputFocus: ORCH,
      rowAlt: "transparent", rowHover: "rgba(79,216,234,.06)", rowActive: "rgba(240,106,223,.10)",
      shadowSm: "0 1px 2px rgba(0,0,0,.5)",
      shadow: `inset 0 1px 0 ${W(.05)}, 0 0 0 1px var(--edge, ${W(.07)}), 0 16px 32px -20px rgba(0,0,0,.85)`,
      shadowLg: `inset 0 1px 0 ${W(.06)}, 0 0 0 1px ${W(.08)}, 0 30px 60px -28px rgba(0,0,0,.9)`,
      glowSoft: (c) => `0 0 0 1px ${c}40, 0 10px 26px -12px ${c}66`,
      glowRingHover: (c) => `0 0 0 1px ${c}66, 0 14px 30px -12px ${c}66`,
      wash: "14", washStrong: "24", badge: "22", ring: "4D", glow: "38",
      goldText: CY, cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(10,14,36,0.62)", heroBorder: W(.08),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: W(.10), heroAccent: "#FFF0FA",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: ORCH, blueBright: ORCH2, gold: CY,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: "linear-gradient(90deg, rgba(240,106,223,.16), rgba(240,106,223,.05))", navShadow: `inset 0 0 0 1px rgba(240,106,223,.22)`, navOn: "#FFFFFF",
      rail: ORCH, railGlow: `0 0 8px ${ORCH}, 0 0 18px rgba(240,106,223,.6)`, tile: "transparent", icon: ORCH2, hoverIcon: "#F7D4F1", hoverTile: "transparent",
      tabOn: ORCH2, tabArt: "",
    }) + livingCss(K, { see: { shell: "transparent", page: "rgba(7,10,28,.32)" }, tilt: false }) +
      enterCss(K, { rise: 10, ms: 640, step: 45, ease: QUINT }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: rgba(240,106,223,.4); color: #FFFFFF; }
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
${H} [data-sidebar] { border-right: none !important; box-shadow: 1px 0 0 rgba(240,106,223,.10), 12px 0 32px -20px rgba(0,0,0,.9) !important; }
${H} [data-sidebar]::before { background: linear-gradient(90deg, transparent calc(100% - 1px), rgba(255,200,240,.16)); }
${H} [data-sidebar] [data-nav] { position: relative; transition: background-color .5s ${QUINT}, color .25s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(240,106,223,.06) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 2px !important; }
${H} [data-sidebar] [data-nav] svg { color: #B9A3C6; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: #2A1434 !important; border-color: rgba(240,106,223,.25) !important; color: #EEE2F2 !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${ORCH2}, ${ORCH} 55%, #9B3F8F) !important; color: #22061E !important; box-shadow: 0 0 0 2px rgba(30,12,38,.9), 0 0 14px rgba(240,106,223,.45) !important; }
${H} [data-role-label] { color: #F7D4F1 !important; background: rgba(240,106,223,.14) !important; box-shadow: inset 0 0 0 1px rgba(240,106,223,.28); }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${ORCH}, ${CY}) !important; box-shadow: 0 0 6px rgba(240,106,223,.6); }
${H} [data-tour="account-tools"] > div { background-color: rgba(30,12,38,.72); }

/* ── phone tab bar: neon bokeh through wet glass (CSS only) ── */
${H} #pmo-bottom-tabs { background: ${SIDE} !important; border-top: none !important; box-shadow: 0 -1px 0 rgba(240,106,223,.18), 0 -12px 30px -16px rgba(0,0,0,.9) !important; }
${H} #pmo-bottom-tabs::before { inset: -60% -30%; background:
  radial-gradient(9% 34% at 14% 40%, rgba(255,111,158,calc(.30 + var(--glow) * .35)), transparent 70%),
  radial-gradient(12% 44% at 38% 66%, rgba(79,216,234,.34), transparent 72%),
  radial-gradient(8% 30% at 62% 34%, rgba(207,227,255,.22), transparent 70%),
  radial-gradient(11% 40% at 84% 60%, rgba(255,111,158,calc(.22 + var(--glow) * .35)), transparent 72%),
  radial-gradient(60% 90% at 50% 120%, rgba(159,123,255,calc(.10 + var(--glow) * .25)), transparent 70%);
  filter: blur(3px); animation: msTab 26s ease-in-out infinite alternate; will-change: transform; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image: radial-gradient(circle at 30% 30%, rgba(255,255,255,.55) 0 1px, rgba(255,255,255,.08) 1.5px, transparent 2.6px),
    radial-gradient(circle at 30% 30%, rgba(255,255,255,.45) 0 .8px, rgba(255,255,255,.06) 1.2px, transparent 2px);
  background-size: 47px 31px, 29px 23px; background-position: 7px 5px, 19px 14px; opacity: .6; }
@keyframes msTab { 0% { transform: translate3d(-6%, 0, 0) } 100% { transform: translate3d(6%, -4%, 0) } }
${H} #pmo-bottom-tabs button { color: #B9A3C6 !important; }
${H} #pmo-bottom-tabs button.pmo-hot { color: ${ORCH2} !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 14px !important; height: 2px !important; border-radius: 2px !important; background: ${ORCH} !important; box-shadow: 0 0 6px ${ORCH}, 0 3px 0 -1px rgba(79,216,234,.35) !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(4,5,14,.55) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass, one neon seam ── */
${H} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, rgba(240,106,223,.5), rgba(79,216,234,.28) 45%, ${W(.04)}); }
${H} [data-tour="page-title"] { font-family: ${FR} !important; font-weight: 560 !important; font-variation-settings: ${FRV}; letter-spacing: -0.01em !important; }
${H} [data-pt="toolbar"] { background: ${P(.88)} !important; }
${H} .pmo-page h2, ${H} .pmo-page h1 { font-variation-settings: ${FRV}; }

/* ── the dashboard header: a wiped window ── */
${H} [data-tour="hero"] { border-color: ${W(.09)} !important; box-shadow: inset 0 1px 0 ${W(.07)}, 0 0 0 1px rgba(240,106,223,.08), 0 30px 60px -36px rgba(0,0,0,.95) !important; }
${H} [data-tour="hero"] .pmo-verdict { font-family: ${FR} !important; font-weight: 560 !important; font-variation-settings: "opsz" 72, "SOFT" 100, "WONK" 0; letter-spacing: -0.01em; }
@media (min-width: 900px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; } ${H} [data-tour="hero"] { padding-bottom: 76px !important; } }
${H} .pmo-verdict::before { animation: none; opacity: .14; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 3s ease-in-out infinite; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${H} [data-tour="hero-total"] > div:nth-child(2) { text-shadow: 0 0 22px rgba(255,111,158,.25); }
/* the climax: one 400 ms neon light sweep across Total CAPEX, then CPI and SPI (never darker than the figure) */
${H}[data-ms-sweep] [data-tour="hero-total"] > div:nth-child(2), ${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: currentColor; background: linear-gradient(100deg, transparent 0 38%, #FFFFFF 44%, #FFD3E6 50%, #CDF7FC 56%, transparent 62% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; }
${H}[data-ms-sweep] [data-tour="hero-total"] > div:nth-child(2) { animation: msSweep .4s linear both; }
${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { animation: msSweep .4s linear .12s both; }
${H}[data-ms-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { animation: msSweep .4s linear .24s both; }
@keyframes msSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── windows: the Projects strip and the project header are fogged glass with a cleared arc ── */
${H} [data-tour="projects-hero"], ${PHDR} { border-color: ${W(.08)} !important; box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px rgba(240,106,223,.06), 0 24px 48px -32px rgba(0,0,0,.9) !important; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${H} [data-tour="projects-hero"], ${PHDR} { transform: none !important; isolation: isolate; }
${H} [data-tour="projects-hero"] > canvas, ${PHDR} > canvas { animation: msIn .6s ease-out both; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="projects-hero"]::before { background: none !important; }

/* ── KPI cards: dark wet-slate panels; a water sheen on a backplate that tilts, the figures stay flat ── */
${CARD} { background: linear-gradient(180deg, #151A34 0%, #0F1329 62%, #0D1125 100%) !important; border-color: transparent !important; isolation: isolate; transform: none !important;
  box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px var(--edge, ${W(.07)}), 0 16px 30px -18px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
${each(CARD, "::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(calc(168deg + var(--tilt-y, 0deg) * 7), ${W(.075)} 0%, ${W(.018)} 22%, transparent 40%, transparent 72%, rgba(79,216,234,.045) 100%) !important;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${each(CARD, "::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(180px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(255,111,158,.07), transparent 70%); opacity: 0; transition: opacity .4s ease; }
${H} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${H} [data-tour="health-cards"] > div > div[data-spot]::after, ${H} [data-kpi] > div[data-spot]::after { opacity: 1; }
${H} [data-tour="kpi-strip"] > div > div > div[style*="height: 2px"][style*="top: 0px"], ${H} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] { transition: background .4s ease, box-shadow .4s ease; }
${H} [data-kpi] > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"], ${H} [data-tour="kpi-strip"] > div > div[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { background: ${CY} !important; box-shadow: 0 0 8px rgba(79,216,234,.8) !important; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} [data-ms-slab] { box-shadow: inset 0 1px 0 ${W(.05)}, 0 0 0 1px var(--edge, ${W(.07)}), 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: box-shadow .4s ease !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { opacity: .35; transition: opacity .3s ease; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "] { opacity: 1; }
}
/* the dashboard gaps widen so the window shows between the cards */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${W(.10)} !important; box-shadow: inset 0 1px 0 ${W(.06)}, 0 0 0 1px rgba(240,106,223,.10), 0 24px 48px -20px rgba(0,0,0,.95) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} button { transition: scale .3s ${QUINT}, background-color .2s, color .2s, box-shadow .3s !important; }
${H} button:active { scale: .975; }
${H}[data-calm] button:active { scale: none; }
/* primary buttons are neon orchid with dark ink (the app writes white on them) */
${H} button[style*="background: rgb(240, 106, 223)"], ${H} button[style*="background: rgb(245, 139, 230)"] { color: #22061E !important; box-shadow: inset 0 1px 0 ${W(.35)}, 0 0 0 1px rgba(240,106,223,.6), 0 8px 22px -8px rgba(240,106,223,.7) !important; }
/* loose text over the window sits on a feathered scrim plate */
${H} [data-tour="tab-strip"] { background: ${P(.93)}; border-radius: 14px; border-bottom-color: ${W(.06)} !important; isolation: isolate; box-shadow: 0 0 0 1px ${W(.05)}, 0 0 0 7px ${P(.9)}, 0 12px 26px -10px rgba(0,0,0,.9); }
${H} .pmo-page h2, ${H} .pmo-page h3, ${H} [data-tour="projects-filters"] *, ${H} [data-legend] * { text-shadow: 0 0 14px ${P(.95)}, 0 0 4px ${P(.95)}; }
${H} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${P(.92)} !important; }
/* tinted (accent) buttons over the window: an opaque base, the tint drawn on top from the button's own ink */
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not([style*="background: rgba(7, 10, 28"]) { background: #0B0F22 !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 13%, transparent) !important; }
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]):not([style*="background: rgba(7, 10, 28"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 20%, transparent) !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${H} span[style*="background: rgb(255, 106, 92)"], ${H} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── tab strip: an orchid neon tube with a cyan reflection, gliding 520 ms ── */
${H} [data-tour="tab-strip"] > div:last-child { height: 2px !important; border-radius: 2px !important; background: ${ORCH} !important;
  box-shadow: 0 0 6px ${ORCH}, 0 0 16px rgba(240,106,223,.55), 0 3px 0 -1px rgba(79,216,234,.3) !important;
  transition: left .52s ${QUINT}, width .52s ${QUINT} !important; }
${H} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; transition: color .3s ease !important; }

/* ── projects register: a header plate; a cyan wash condenses up the row from its bottom edge ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} .pmo-page table { background-color: ${SURF}; }
${H} table thead th { background: #0B0F22 !important; color: ${MUTED} !important; font-family: ${TIGHT} !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .07em !important; box-shadow: inset 0 -1px 0 ${W(.08)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${W(.05)} !important; }
${H} table tbody tr > td { background-image: linear-gradient(0deg, rgba(79,216,234,.085), rgba(79,216,234,.02) 70%, transparent); background-size: 100% 0%; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-size .4s ${QUINT}, background-color .3s ease !important; }
${H} table tbody tr:hover > td { background-size: 100% 100%; }
${H} table tbody tr:hover > td:first-child { box-shadow: inset 2px 0 0 ${ORCH}; }
${H} table td[style*="monospace"], ${H} table td code { font-family: ${MONO} !important; color: ${SOFT} !important; }

/* ── charts: neon strokes with a still glow, the area condenses up from the baseline, a cyan bead at the end ── */
${H} .recharts-cartesian-grid line { stroke: ${W(.06)} !important; stroke-dasharray: 2 6; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; filter: drop-shadow(0 0 4px rgba(240,106,223,.35)) drop-shadow(0 0 1px rgba(255,255,255,.25)); }
${H} #pmoActualFill stop:first-child { stop-color: ${RO}; stop-opacity: .30; }
${H} #pmoActualFill stop:last-child { stop-color: ${RO}; stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${H} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 rgba(255,255,255,.22)); }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(240,106,223,.06) !important; stroke: rgba(240,106,223,.25); }
${H} .recharts-reference-line line { stroke: ${CY} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${CY} !important; stroke: #E9FCFF !important; stroke-width: 1.5px; filter: drop-shadow(0 0 4px rgba(79,216,234,.9)); }
${H}[data-enter] .recharts-area-area, ${H}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${QUINT} .1s backwards; }
${H}[data-enter] .recharts-line-curve, ${H}[data-enter] .recharts-area-curve { animation: msDraw .8s ${QUINT} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a neon light passes along the cumulative line every 14 s (a small element on the line's own path) */
${H} .ms-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(255,111,158,0), rgba(255,170,205,.9) 75%, #FFFFFF); box-shadow: 0 0 8px 1px rgba(255,111,158,.8), 0 0 16px 3px rgba(240,106,223,.4);
  offset-rotate: auto; offset-anchor: 100% 50%; offset-distance: 0%; }
${H} .ms-bead.ms-go { will-change: transform, opacity; animation: msBead 3.6s ${WIPE} 1 both; }
@keyframes msBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 88% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }

/* ── reduced motion: the still frame ── */
${H}[data-calm] #pmo-bottom-tabs::before, ${H}[data-calm] .ms-bead { animation: none !important; }
${H}[data-calm] .ms-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 206px !important; padding-bottom: 22px !important; }
}
`,
    live(o) {
      alive(o, { see: PAGE, tiltMax: 3, magnet: 'button[style*="background: rgb(240, 106, 223)"], button[style*="background: rgb(245, 139, 230)"]' });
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
    if (M.lx >= 0 && t - M.lt < 160) stroke(M.lx, M.ly, x, y, rad); else stamp(x, y, rad);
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
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  const SOLID = ["rgb(14, 18, 38)", "rgb(19, 24, 48)", "rgb(23, 28, 56)", "rgb(17, 22, 48)", "rgb(11, 15, 34)"];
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
      for (const el of page.querySelectorAll('h1, h2, h3, [data-legend], [data-tour="projects-filters"], div[style*="text-transform: uppercase"], label')) {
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
  const TILTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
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
      if (box[2] > 1 && Math.random() < .5) { x = box[0] + 12 + Math.random() * (box[2] - 24); y = box[1] + 10 + Math.random() * (box[3] - 20); }
      else { x = Math.random() * innerWidth; y = 72 + Math.random() * (innerHeight - 72); }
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
      arcX = [x0 - 20, x1 + 20, e, 1];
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
        sw = [-.35 * W + k * 1.7 * W, Math.sin(Math.PI * e) * (.75 + .25 * Math.sin(e * 9.)), S.swC, Math.max(220, W * .2)]; }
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

  try { window.__pmoMonsoon = { vals: () => ({ ...frame(), side: S.side, navr: S.navr, free: S.free, cards: S.cards.map(cur), pads: S.pads.map(cur), moment: S.moment.state, glow: S.glow, nScan: S.nScan, scanMs: Math.round(S.scanMs), slabs: marked.size, map: [M.w, M.h, M.active] }), wipe: (x0, y0, x1, y1) => stroke(x0, y0, x1, y1, 40), momentAt: (v) => { S.forceTm = v; } }; } catch {}
  const heroLive = () => { const s = html.getAttribute("data-living-hero"); return s === "gl" || s === "still"; };
  const winLive = () => { const s = html.getAttribute("data-living-win"); return s === "gl" || s === "still"; };
  let appL = null, heroL = null;
  appL = layer({ where: "app", fragment: MONSOON(coarse), uniforms: { ...uniforms, u_org: () => [0, 0, innerWidth, innerHeight], u_skip: () => (winLive() ? 2 : heroLive() ? 1 : 0), u_wok: binder(() => appL) },
    still: 30, fallback: "#070A1C", scale: coarse ? 0.4 : 0.5, budget: coarse ? 220000 : 900000 });
  heroL = layer({ where: "hero", fragment: MONSOON(coarse), uniforms: { ...uniforms, u_org: () => { const h = frame().hero; return [h[0] + 1, h[1] + 1, innerWidth, innerHeight]; }, u_skip: 0, u_wok: binder(() => heroL) },
    still: 30, scale: coarse ? 0.6 : 0.75, budget: coarse ? 160000 : 420000 });
  // the Projects strip and the project header draw their window in their own canvas (their own layer)
  let winL = null;
  winL = layer({ where: '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])', name: "win", alpha: false, fragment: MONSOON(coarse),
    uniforms: { ...uniforms, u_org: () => { const w = frame().win; return [w[0] + 1, w[1] + 1, innerWidth, innerHeight]; }, u_skip: 0, u_wok: binder(() => winL) },
    still: 30, scale: coarse ? 0.6 : 0.8, budget: coarse ? 160000 : 260000 });
  scanSoon(50);
  // phones: the canvas rests while the drawer is open over it
  S.onScan = () => { if (!coarse || !appL) return; const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } };
  // every card's 1 px edge picks up the nearest neon (twice a second, only when it changes visibly)
  const ROSE = [255, 111, 158], CYAN = [79, 216, 234];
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
