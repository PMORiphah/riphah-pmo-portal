// Onyx (Version 2.0, preview only; schema key "nero", code key "onyx").
// SWELL: the portal is set into polished, bookmatched slabs of backlit Chagai onyx, the translucent green stone of
// Balochistan that luxury walls light from behind. Deep emerald, pale jade bands, honey only in hairline veins, and
// blue-green light scattering inside the stone. Objects never move: only light intensity changes. Entrances are
// brightness fades (sine in-out), hover is a 600 ms swell of light, the tab indicator crossfades.
//
// One continuous wall of stone is drawn by the living engine's "app" layer (behind the whole app, sidebar included)
// plus a sharper pass of the same stone in the dashboard header ("hero" layer). Three slabs, each bookmatched: the
// header mirrors about its seam (the centre of the open stone between its two glass plates, where the light rests), the
// sidebar about a horizontal seam low in its free stone, the app wall about the viewport centre. Every seam is a rounded
// fold (sabs), never a hard crease or a dark line, so the bookmatch reads as polished stone and not as a crack.
// Engine gaps filled in this file (living.js has no world mode, no u_card array, App.jsx sends no pmo:portfolio and
// no data-counted): card / pad / sidebar rects are measured here (resize, mutation, scroll offsets; never a layout
// read per frame); data = pmo:portfolio or window.__PMO_PORTFOLIO__ if ever sent, else a read-only tap on the
// portfolio_dashboard response (a clone; the request is never altered); the hover swell spring, the moment
// (Backlight), the page-change wave, the light's Lissajous drift and the tab indicator crossfade are clocked here.
import { chrome2, font, pointer, alive, layer, livingCss, enterCss, GLSL, rgb } from "./kit2.js";

const N_CARDS = 12, N_PADS = 4;
const SINE = "cubic-bezier(.45,0,.55,1)";

// ── the stone ────────────────────────────────────────────────────────────────────────────────────────────────────────
// Coordinates: q = CSS px of the viewport, y down. Every rect arrives in the same space (x, y, w, h).
const cardsLoop = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");
const padsLoop = Array.from({ length: N_PADS }, (_, i) => `PAD(u_p${i})`).join(" ");
const ONYX = (phone, kind = "app") => (phone ? "#define PHONE 1\n" : "") + `#define ${kind.toUpperCase()} 1\n` + GLSL + `
uniform vec3 u_base; uniform vec3 u_ph; uniform vec4 u_org; uniform float u_skip; uniform float u_skipS;
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_brand; uniform vec4 u_mast; uniform vec4 u_hero;
${Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("")}
${Array.from({ length: N_PADS }, (_, i) => `uniform vec4 u_p${i};`).join("")}
uniform vec4 u_lift;   // the card whose light swells (css rect)
uniform vec4 u_m;      // x power (Backlight, 1 = lit), y swell 0..1, z warmth 0..1 (approved share), w seam flare
uniform vec4 u_sw;     // page-change wave: origin x, y (css), age (s), amplitude
uniform vec4 u_lt;     // drifting hotspot x, y (css), its intensity, scroll swell (phones)
uniform vec4 u_tp;     // lamp behind the stone: a touch (phones) or the hand over the header (desktop); x, y (css), intensity
uniform vec4 u_seam;   // x header seam (css), y sidebar seam (css), z wall seam (css), w power origin y (css)
uniform vec2 u_cc;     // clear-coat softbox offset (smoothed pointer, 0..1)
uniform float u_crisp; // 1 = the dashboard header: its figure blocks sit on crisp inlaid glass plates
const float TAU = 6.2831853;

float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
// a soft fold: |x| with its crease rounded over r CSS px, so a bookmatch reads as polished stone, never as a crack
float sabs(float x, float r){ return sqrt(x * x + r * r) - r; }
float fbm3(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
#if defined(PHONE) || defined(APP)
  for (int i = 0; i < 2; i++) { s += a * vn(p); p = m * p; a *= .5; }
#else
  for (int i = 0; i < 3; i++) { s += a * vn(p); p = m * p; a *= .5; }
#endif
  return s; }
vec3 capTo(vec3 c, vec3 cap){ return cap * (1. - exp(-c / max(cap, vec3(1e-4)))); }

float stoneA1, stoneA2, stoneA3, stoneAng, stoneG, stoneVM; vec2 stoneW;   // the broad band phases of the last stone() call (for the scattered light)
float gAp;   // radians of band phase per INTERNAL pixel (set by stone()): the lines below are band-limited by it
// a lamination line pow(sin(a), n), band-limited: where the internal resolution cannot hold a line of exponent n, the
// exponent drops so the line is at least ~1.5 internal px wide, and its strength drops so the ink stays the same.
// (analytic anti-aliasing: no staircase at any scale; a sharp line at device resolution, a soft one at 0.3)
float lineBL(float a, float n, float m){ float r = max(m * gAp, 1e-4); float ne = min(n, 2.4 / (r * r));
  return pow(max(0., sin(a)), max(ne, 1.)) * sqrt(ne / n) * (1. - smoothstep(1.1, 2.2, r)); }
// band position t (0 thick and dark .. 1 pale), thin layers, honey vein, relief slope
vec4 stone(vec2 p, vec2 C, float k, float S){
  gAp = k * 1.8 / (S * u_dpr);
  vec2 w = vec2(vn(p * .45), vn(p * .45 + 5.2));            // broad swirls of the deposit
  float f = fbm3(p * .8 + 1.9 * w);
  float d = length(p - C);
  float ph = k * d + 4.2 * f + 2.4 * w.x + 1.9 * sin(d * 2.3 + 3.1 * w.y);   // uneven band spacing: strata bunch, then open out
  // laminations: very broad translucent bands, layers, clustered fine strata, hairlines
  float a1 = ph * .55, a2 = ph * 1.6 + 1.1 * f + 1.3, a3 = ph * 4.7 + 2. * f + .7, a4 = ph * 12.3 + 3.1 * f + 2.9;
  stoneA1 = a1; stoneA2 = a2; stoneA3 = a3; stoneW = w;
#if defined(PHONE) && defined(HERO)
  float dens = smoothstep(.10, .62, w.y);                  // the phone's short band: fine strata almost everywhere
#else
  float dens = smoothstep(.28, .78, w.y);                  // fine strata gather in some zones, broad clear stone elsewhere
#endif
  float f4 = 1. - smoothstep(.9, 2., 12.3 * gAp);          // the finest sine fades out before it can alias
  float L = .50 * sin(a1) + .30 * sin(a2) + .14 * sin(a3) * (.4 + .6 * dens) + .05 * sin(a4) * dens * f4;
  float cloud = .5 + .5 * sin(p.x * 1.9 + p.y * 1.4 + 4. * w.x + 2. * f);
  float t = clamp(.5 + .6 * L + .3 * (f - .5) + .16 * (cloud - .5), 0., 1.);
  float thin = lineBL(a3, 22., 4.7) * .85 * dens + lineBL(a2, 36., 1.6) * .7 + lineBL(a4, 12., 12.3) * .35 * dens * smoothstep(.35, .7, t);
  // honey hairlines: long meandering cracks across the bands, broken in places. Width in CSS px, edge in internal px.
#ifdef APP
  float g = dot(p, vec2(.83, .55)) + .9 * f + .5 * w.y + .22 * sin(p.x * 3.1 + p.y * 2.3 + 4. * w.x);
#else
  float g = dot(p, vec2(.83, .55)) + .9 * f + .5 * w.y + .22 * vn(p * 4.1 + w * 3.);
#endif
  float vv = abs(fract(g * .95 + .5) - .5);
  float cs = 1.5 / S, aa = cs / u_dpr, c0 = .5 * cs, wv = max(c0, .9 * aa);
  float vein = (c0 / wv) * (1. - smoothstep(wv - .9 * aa, wv + .9 * aa, vv));
#ifdef HERO
  stoneVM = smoothstep(.38, .6, vn(p * .9 + 7.3)); vein *= stoneVM * (.7 + .3 * cloud);
#else
  stoneVM = 0.; if (vein > .001) vein *= smoothstep(.38, .6, vn(p * .9 + 7.3)) * (.7 + .3 * cloud);
#endif
  stoneG = g;
  float slope = .45 * cos(a1) + .3 * cos(a2) + .25 * cos(a3);
  stoneAng = atan(p.y - C.y, p.x - C.x) * d;   // arc length along the band
  return vec4(t, thin, vein, slope);
}

#define CARD(R) if (R.z > 1.) { float d_ = sdR(q, R, 12.); if (d_ < dm) dm = d_; }
#define PAD(R) if (R.z > 1.) { float d_ = sdR(q, R + mix(vec4(-8., -6., 16., 12.), vec4(-15., -11., 30., 22.), u_crisp), mix(14., 12., u_crisp)); if (d_ < dp) dp = d_; }

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  float W = u_org.z, Hh = u_org.w;
  if (u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 20.) < -2.) { gl_FragColor = vec4(u_base, 1.); return; }
  if (u_skipS > .5 && u_side.z > 1. && sdR(q, u_side, 0.) < -2.) { gl_FragColor = vec4(u_base, 1.); return; }

  float inHero = u_hero.z > 1. ? 1. - smoothstep(-1., 1., sdR(q, u_hero, 18.)) : 0.;
  float inSide = u_side.z > 1. ? step(sdR(q, u_side, 0.), 0.) : 0.;

  // three bookmatched slabs
  vec2 p, C; float S, seamD, k;
  if (inSide > .5) {
    float sy = u_seam.y; S = 230.; k = 8.;
    p = vec2(q.x - u_side.x, sy - sabs(q.y - sy, 22.)) / S + vec2(4.1, 7.4); C = vec2(4.1 + 1.9, 7.4 + .9);
    seamD = abs(q.y - sy);
  } else if (inHero > .5) {
    float sx = u_seam.x; S = W < 720. ? 120. : 230.; k = 7.5;
    // phones: a part of the slab further from the deposit's centre, where the strata run long and mineral
    p = vec2(sx - sabs(q.x - sx, W < 720. ? 8. : 30.), q.y - u_hero.y) / S + (W < 720. ? vec2(12.9, 3.3) : vec2(11.3, 2.)); C = vec2(11.3 - .6, 2. - 2.6);
    seamD = abs(q.x - sx);
  } else {
    float cx = u_seam.z; S = 330.; k = 7.5;
    p = vec2(cx - sabs(q.x - cx, 44.), q.y) / S + vec2(23., 5.); C = vec2(23. + .55, 5. - 1.9);
    seamD = abs(q.x - cx);
  }
  // surfaces first: under a solid card or a header pad the stone is never seen, so it is not computed there
  float dm = 1e4, dp = 1e4;
#ifdef APP
  ${cardsLoop}
#endif
#ifndef SIDE
  ${padsLoop}
#endif
  if ((inHero < .5 && inSide < .5 && dm < -3.) || (inHero > .5 && dp < -3.)) { gl_FragColor = vec4(u_base + dither(), 1.); return; }
  vec4 st = stone(p, C, k, S);
  float t = st.x, thin = st.y, vein = st.z;

  // ── the backlight: base fill, a hotspot drifting on a slow Lissajous, three pools swelling inside the stone ──
  float B = .24;
  vec2 dh = q - u_lt.xy; B += 1.25 * u_lt.z * exp(-dot(dh, dh) / (2. * pow(.27 * max(W, 600.), 2.)));
  for (int i = 0; i < 3; i++) { float fi = float(i);
    vec2 pc = vec2(W * (.18 + .33 * fi), Hh * (.28 + .3 * fract(fi * .618 + .2)));
    vec2 dd = q - pc; float sw = .5 + .5 * sin(TAU * (u_ph.z + fi / 3.));
    B += .34 * sw * sw * exp(-dot(dd, dd) / (2. * pow(.2 * max(W, 600.), 2.))); }
  // a sheet of light travels slowly through the slab, corner to corner, one pass every 60 s, the first one soon after
  // the page opens (it enters and leaves off screen, so the loop never shows). Only the thin translucent layers and the honey veins catch it, so it reads
  // as light running along the strata, while the thick stone stays still
  float sPos = dot(q, vec2(.88, .47)), sAt = mix(-560., W * .88 + Hh * .47 + 560., fract(u_ph.x * 2. + .22));
  float sheet = exp(-pow((sPos - sAt) / 340., 2.));
  sheet *= step(1e-6, u_ph.x + u_ph.y);   // reduced motion (the clocks rest at 0): no sheet in the still frame
  // the header's own light rests behind its seam and swells at the climax
  if (inHero > .5) { float ys = (q.y - (u_hero.y + .5 * u_hero.w)) / max(u_hero.w, 80.);
    B += (.55 + .5 * u_m.w + .32 * sin(TAU * u_ph.z)) * exp(-seamD * seamD / 9000.) * exp(-ys * ys * 1.6); }
  // the sidebar's light pools in its free stone, around the seam
  if (inSide > .5) { float dy = q.y - u_seam.y; B += .35 * exp(-dy * dy / 26000.); }
  // a touch places a lamp behind the stone (phones); scrolling swells the whole backlight
#ifdef PHONE
  if (u_tp.z > .001) { vec2 dt = q - u_tp.xy; B += .9 * u_tp.z * exp(-dot(dt, dt) / 9000.); }
#else
  // the hand over the header: a lamp follows it slowly behind the stone (eases in and out)
  if (u_tp.z > .001) { vec2 dt = q - u_tp.xy; B += .55 * u_tp.z * exp(-dot(dt, dt) / 30000.); }
#endif
  B *= 1. + .3 * u_lt.w;
  // the page-change wave: light runs outward from the sidebar, along the bands
  if (u_sw.w > .001) { float r = length((q - u_sw.xy) * vec2(1., 1.6)); float front = u_sw.z / 1.4 * (W + 300.);
    float wv = exp(-pow((r - front) / 170., 2.)) * u_sw.w; B += wv * (.35 + 1.8 * thin + .4 * t); }

  // ── the Backlight moment: the light spreads from the header seam; thin bands bloom first ──
  float pw = 1.;
  if (u_m.x < .999) { float R = u_m.x * (length(vec2(W, Hh)) + 400.); float r0 = length(q - vec2(u_seam.x, u_seam.w));
    pw = 1. - smoothstep(R - 420., R, r0);
    // the light front: a soft ring running outward from the seam, the thin layers catching it first
    float fr = (r0 - (R - 230.)) / 150.; B += (1. - u_m.x) * 1.4 * exp(-fr * fr) * (.35 + 2.2 * thin); }
  float pwThin = smoothstep(0., .45, pw), pwBody = smoothstep(.25, 1., pw);

  // ── colour: light passing THROUGH the slab. Thick bands stay deep emerald, thin ones glow pale jade ──
  vec3 c0 = vec3(.020, .086, .058), c1 = vec3(.055, .231, .165), c2 = vec3(.122, .420, .298), c3 = vec3(.561, .820, .682);
  // milky zones: broad regions where the stone turns paler and more translucent (and others deeper)
  float milk = smoothstep(.52, .84, stoneW.x * .55 + stoneW.y * .45);
  vec3 glowC = mix(mix(vec3(.31, .816, .753), vec3(.659, .831, .541), u_m.z), vec3(.373, .878, .722), .3);
  // the deep layer: broad light bands lying BELOW the polished surface. They shift a little against the surface
  // strata as the pointer moves (parallax of light inside the stone; the stone itself never moves).
  vec2 nrm = (p - C) / max(length(p - C), 1e-3);
  float par = k * dot((u_cc - .5) * vec2(.30, -.24), nrm) + .22 * sin(TAU * u_ph.y);   // + the deep light's own slow drift
  float deep = .5 + .5 * (.62 * sin(stoneA1 + par + .7) + .38 * sin(stoneA2 * .5 + .5 * par + 2.1));
  // light currents: slow sheets of light ebbing diagonally through the slab (continuous phases, no wrap)
  float cur = .5 + .5 * sin(TAU * (dot(q, vec2(.74, .46)) / 760. + .22 * stoneW.x - u_ph.x * 3.));
  float cur2 = .5 + .5 * sin(TAU * (dot(q, vec2(-.38, .92)) / 540. + .3 * stoneW.y + u_ph.y * 2.));
  float flow = .62 + .55 * cur * cur + .28 * cur2;
  // light streams slowly along the laminations (glints running through the thin layers)
#ifdef PHONE
  const float SP1 = 6., SP2 = 5.;   // the phone's short stage keeps its quicker glints, or it would read as still
#else
  const float SP1 = 4.6, SP2 = 4.;
#endif
  float stream = .5 + .5 * sin(stoneAng * 3.1 - TAU * u_ph.y * SP1 + stoneA2 * .35);
  float stream2 = .5 + .5 * sin(stoneAng * 1.7 + TAU * u_ph.x * SP2 - stoneA1 * .5 + 1.9);
  float glint = .25 + 1.6 * stream * stream * stream + .6 * stream2 * stream2;
  // transmission (0 opaque .. >1 clear): thin layers and milky zones let the most light through
  float T = (.05 + 1.05 * pow(t, 2.3) + .42 * milk) * (.55 + .62 * deep) * flow + thin * (1.25 * glint + 1.5 * sheet);
  vec3 tc = mix(vec3(.030, .245, .160), vec3(.180, .600, .420), smoothstep(.08, .75, T));
  tc = mix(tc, vec3(.700, .955, .840), smoothstep(.95, 2.3, T));
  tc = mix(tc, glowC, .28);
  float E = B * T * mix(.18, 1., .35 * pwBody + .65 * pwThin);
  vec3 refl = mix(c0, c1, smoothstep(.0, .7, t)) * .62 * mix(.35, 1., pwBody);
  vec3 col = refl + tc * (1. - exp(-E * 1.5)) * 1.22;
  // crisp dark boundaries between strata (what makes polished onyx read as stone, not smoke)
  float dk = lineBL(-stoneA3, 16., 4.7) * .55 + lineBL(-stoneA2, 30., 1.6) * .35;
  col *= 1. - dk * smoothstep(.15, .7, t);
  // light scattered inside: a soft halo that follows only the broad bands
  float scat = .5 + .5 * (.62 * sin(stoneA1 + par) + .38 * sin(stoneA2));
  col += glowC * B * B * (.03 + .12 * scat * scat) * pwBody;
  col = mix(col, vec3(.851, .702, .416) * (.42 + .5 * min(B, 1.4) + .5 * sheet), vein * (.66 + .3 * sheet) * pwBody);
#ifdef HERO
  // depth: each honey vein has a soft glow a few px beneath the polish, offset like a reflection seen through glass;
  // it shifts against the vein as the pointer moves and as the deep light drifts
  float gv = abs(fract(stoneG * .95 + .5 + .022 + .03 * (u_cc.x - .5) + .016 * sin(TAU * u_ph.y)) - .5);
  col += vec3(.851, .702, .416) * exp(-gv * gv / .0016) * stoneVM * .15 * min(B, 1.4) * pwBody * (1. - vein);
#endif
  float trans = T;

  // ── polished clear-coat: a broad softbox reflection that slides as the pointer moves ──
  vec2 uv = q / vec2(W, Hh);
  float cc = 0.;
#ifndef PHONE
  vec2 bc = vec2(.60 - .36 * (u_cc.x - .5), .18 - .22 * (u_cc.y - .5));
  vec2 bu = (uv + .004 * st.w * vec2(.7, .7) - bc) * vec2(W / Hh, 1.); bu = mat2(.90, .44, -.44, .90) * bu;
  float box = 1. - smoothstep(-.02, .20, sdBox(bu, vec2(.80, .03)) - .035);
  float cosA = clamp(1. - .9 * length(uv - vec2(.5, .42)), 0., 1.);
  float F = .04 + .96 * pow(1. - cosA, 5.);
  cc = box * (.55 + 3.2 * F) * pw;
#else
  cc = (1. - smoothstep(.0, .35, length((uv - vec2(.78, .12)) * vec2(1., 1.8)))) * .55 * pw;
#endif
  vec3 ccC = vec3(.86, .95, .91);

  // ── embedded surfaces: soft occlusion, a thin cool rim where each edge meets the stone ──
  if (dm > 0. && dm < 200.) {
    col *= mix(.48, 1., 1. - exp(-max(dm - 1., 0.) / 24.));
    col += vec3(.45, .86, .76) * exp(-abs(dm - 2.2) / 1.5) * .10 * min(B, 1.3) * pw;
  }
  // the hover swell: light bleeds out from under the hovered card's edges (outside only, fixed for the hover)
  vec3 swl = vec3(0.);
  if (u_lift.z > 1. && u_m.y > .001) { float eL = sdR(q, u_lift, 12.);
    if (eL >= 0.) swl = mix(glowC, vec3(.56, .82, .68), .3) * (exp(-eL / 30.) * .34 + exp(-eL / 6.) * .26) * u_m.y * (.8 + .25 * min(trans, 2.)); }

  // ── zones ──
  vec3 art = col - u_base;
  float joint = 1. - .14 * (1. - smoothstep(6., 40., seamD));
  float stage = inHero;
  // the sidebar: dark under the labels, full stone below the navigation, nickel-cool light on the hovered row
  float navCap = (u_navr.z > 1. && q.y < u_navr.y + u_navr.w) || (u_acct.z > 1. && q.y > u_acct.y - 6.) ? 1. : 0.;
  float brandCap = u_brand.z > 1. ? step(sdR(q, u_brand, 0.), 0.) : 0.;
  float inMast = u_mast.z > 1. ? 1. - smoothstep(-4., 3., sdR(q, u_mast, 0.)) : 0.;
  vec3 GUT = vec3(.092, .215, .160), NAV = vec3(.075, .204, .149), BRAND = vec3(.090, .244, .180), MAST = vec3(.130, .300, .224), STG = vec3(.74, .95, .86);
  vec3 gut = capTo(max(art, 0.) * 1.7, GUT - u_base) + min(art, 0.) * .7;
  gut *= mix(1., joint, 1. - inSide);
  gut *= .70 + .46 * cur * cur + .12 * cur2;   // sheets of light ebbing behind the cards (intensity only)
  gut += ccC * cc * .08;
  gut = min(gut, GUT * 1.25 - u_base);
  gut = min(gut + swl, GUT * 1.7 - u_base);   // the hover swell may rise above the gutter cap: no text sits beside a card
  vec3 stg = capTo(max(art, 0.) * 1.15, STG - u_base) + min(art, 0.) + ccC * cc * .2;
  // header pads: the art is 0 under every figure (contrast is the glass over the base colour)
  float m = smoothstep(0., 36., dp); m *= m * (3. - 2. * m);
  // crisp plates: black glass inlaid in the slab, a short contact shadow and a polished light-catching rim
  float mc = smoothstep(0., 1.4, dp) * mix(.34, 1., 1. - exp(-max(dp, 0.) / 20.));
  m = mix(m, mc, u_crisp);
  float hj = 1.;   // no dark line on the header seam: the fold is rounded and the light rests there instead
  stg *= m * hj;
  stg += (vec3(.50, .80, .70) * (.10 + .16 * min(B, 1.4)) * exp(-abs(dp - .9) / .6) + glowC * .05 * exp(-max(dp, 0.) / 7.) * min(B, 1.4)) * u_crisp * step(0., dp) * pw;
  stg += glowC * .35 * u_m.w * exp(-seamD * seamD / 1400.) * m;
  vec3 sideFull = capTo(max(art, 0.), STG * .82 - u_base) + min(art, 0.) + ccC * cc * .10;
  sideFull *= 1. - .14 * (1. - smoothstep(4., 30., seamD));
  vec3 sideCap = capTo(max(art * .6, 0.), mix(NAV, BRAND, brandCap) - u_base) + min(art, 0.) * .5;
  vec3 sd = mix(sideFull, sideCap, max(navCap, brandCap));
  vec3 mst = capTo(max(art, 0.), MAST - u_base) + min(art, 0.) + ccC * cc * .05;
  vec3 outc = mix(gut, mst, inMast);
  outc = mix(outc, stg, stage);
  outc = mix(outc, sd, inSide);
  gl_FragColor = vec4(max(u_base + outc, 0.) + dither(), 1.);
}`;

export const __onyx = { ONYX, N_CARDS, N_PADS };   // test hook (the shader, for the tuning page)
let cache = null;

export default function nero() {
  if (cache) return cache;
  const K = "nero", H = `html[data-theme="${K}"]`;
  // ── palette (jade-led) ──
  const PAGE = "#050D0A", SIDE = "#04170F", SURF = "#0D1713", RAISED = "#121E19", HI = "#15221C", FLOAT = "#101B16";
  const JADE = "#5FC79A", JADE2 = "#7DD6AE", PALE = "#8FD1AE", HONEY = "#D9B36A", HONEY2 = "#B08A45";
  const GARNET = "#C2303A", TEXT = "#EEF3EE", SOFT = "#CFDDD4", MUTED = "#9FB0A6", DIM = "#8B9C92", ON = "#FFFFFF", INK = "#04140C";
  const J = (a) => `rgba(95,199,154,${a})`, P = (a) => `rgba(143,209,174,${a})`, Hn = (a) => `rgba(217,179,106,${a})`;
  const Nk = (a) => `rgba(184,188,194,${a})`, W = (a) => `rgba(255,255,255,${a})`, L = (a) => `rgba(220,235,226,${a})`;
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;

  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;
  const BODONI = `font-family: 'Bodoni Moda', 'Didot', serif !important; font-optical-sizing: auto; letter-spacing: -0.005em !important;`;
  const HANKEN = "'Hanken Grotesk','Inter',system-ui,sans-serif";
  const METRIC = { fontFamily: HANKEN, fontWeight: 560, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" };
  const SHADOW = `inset 0 1px 0 ${W(.08)}, 0 0 0 1px var(--edge, ${P(.10)})`;
  const TOTAL = `[data-tour="hero-total"] > div:nth-child(2)`;
  const CPI = `[data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child`;
  const SPI = `[data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child`;
  // centre-out stagger for a row of n cards (opacity only)
  const centreOut = (g, maxN, step) => { let s = ""; for (let n = 3; n <= maxN; n++) for (let i = 1; i <= n; i++) {
    const d = Math.round(Math.abs(i - (n + 1) / 2) * step); s += `${H}[data-enter] ${g}:nth-child(${i}):nth-last-child(${n - i + 1}) { animation-delay: ${d}ms; }\n`; } return s; };

  cache = {
    key: K, name: "Onyx", mode: "dark", group: "2.0",
    blurb: "Backlit jade Chagai onyx, bookmatched at the hero. The stone's glow warms with the share of projects approved.",
    swatch: { side: SIDE, page: PAGE, hero: "#0A1410", accent: JADE, line: HONEY },
    fonts: [
      font("Bodoni Moda", "v2/nero-bodoni.woff2", "400 900"),
      font("Hanken Grotesk", "v2/nero-hanken.woff2", "100 900"),
      font("Geist Mono", "geist-mono.woff2", "100 900"),
    ],
    font: { display: HANKEN, body: HANKEN, mono: "'Geist Mono','JetBrains Mono',monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.015em" }, h1: { fontWeight: 600, letterSpacing: "-0.015em" }, h2: { fontWeight: 600, letterSpacing: "-0.015em" },
      h3: { fontWeight: 600 },
      metricXL: { ...METRIC }, metric: { ...METRIC }, metricSm: { ...METRIC },
      label: { fontFamily: HANKEN, fontWeight: 650, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFamily: "'Geist Mono',monospace", fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 6, md: 10, lg: 12, xl: 16 },
    brand: { blue: JADE, blueBright: JADE2, gold: HONEY, goldDeep: HONEY2, blueText: JADE2, goldText: HONEY, navy: "#15221C", navyDeep: "#0D1713" },
    data: { positive: "#7EDFA8", info: "#8DB4E8", warning: "#F29B54", danger: "#F06A6A", neutral: MUTED, violet: "#C59BE0", cyan: "#6FD3D0" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#DCEBE2", sidebarFgSoft: "#A9C1B4", sidebarFgOn: ON, sidebarName: TEXT,
      sidebarBorder: L(.07), sidebarHover: J(.07), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(5,13,10,0.72)",
      border: L(.07), borderStrong: L(.14), borderAccent: J(.42),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: INK,
      inputBg: "#09120E", inputBorder: L(.11), inputFocus: JADE,
      rowAlt: "transparent", rowHover: RAISED, rowActive: HI,
      shadowSm: `inset 0 1px 0 ${W(.06)}`,
      shadow: SHADOW,
      shadowLg: `${SHADOW}, 0 24px 48px -24px rgba(0,0,0,.85)`,
      glowSoft: (c) => `0 0 0 1px ${c}73, inset 0 1px 0 ${W(.06)}`,
      glowRingHover: () => `0 0 0 1px ${JADE}, 0 0 0 4px ${J(.16)}, inset 0 1px 0 ${W(.08)}`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "40",
      goldText: HONEY, cursorLight: J(.035), cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(10,20,16,0.62)", heroBorder: L(.09),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: L(.08), heroAccent: "#EAF7EF",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: JADE, blueBright: JADE2, gold: HONEY,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: `linear-gradient(90deg, ${J(.16)}, ${J(.05)} 70%, transparent)`, navShadow: `inset 0 1px 0 ${W(.06)}, inset 0 0 0 1px ${J(.16)}`, navOn: ON,
      rail: `linear-gradient(180deg, ${PALE}, ${JADE})`, railGlow: `0 0 10px ${J(.6)}`, tile: "transparent", icon: PALE, hoverIcon: TEXT, hoverTile: "transparent",
      tabOn: PALE, tabArt: `background: ${SIDE};`,
    }) + livingCss(K, { see: { shell: "transparent", page: "rgba(5,13,10,.36)" }, tilt: false, magnet: false })
      + enterCss(K, { rise: 0, ms: 760, step: 40, ease: SINE }) + `
${H} body { background: radial-gradient(120% 90% at 62% 18%, #0A2418, ${PAGE} 62%) fixed, ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${J(.35)}; color: ${ON}; }
${H} { --edge: ${P(.10)}; --onyx-warm: .35; }
/* entrances are brightness fades, never rises: staggered centre-out */
@keyframes lvRise { from { opacity: 0; } }
${centreOut('[data-tour="kpi-strip"] > div', 8, 70)}${centreOut('[data-tour="health-cards"] > div', 6, 70)}

/* ── while the stone is live, the canvas paints the sidebar and the header ── */
${LIVE} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${LIVE} [data-sidebar] { background: ${SIDE} !important; } }
${LIVE} [data-tour="hero"] { background: rgba(10,20,16,.10) !important; }
${LIVE} [data-tour="hero"] > div[style*="width: 1px"] { opacity: 0; }
${LIVE} [data-tour="projects-hero"] { background-color: rgba(10,20,16,.44) !important; }
${LIVE} ${PHDR.replace(H + " ", "")} { background: rgba(10,20,16,.44) !important; }

/* ── sidebar: an emerald slab; a 1 px polished nickel edge whose highlight slides to the row under the hand ── */
${H} [data-sidebar] { background: linear-gradient(180deg, #06201A, ${SIDE} 40%, #03120C) !important; }
${H} [data-sidebar]::before { left: auto; width: 1px; z-index: 1;
  background: linear-gradient(180deg, ${Nk(.10)}, ${Nk(.32)} 30%, ${Nk(.18)} 70%, ${Nk(.08)}); }
${H} [data-sidebar]::after { left: auto; right: 0; width: 1px; height: 180px; bottom: auto; z-index: 2; will-change: transform, opacity;
  background: linear-gradient(180deg, transparent, ${Nk(.55)} 30%, #FFFFFF 50%, ${Nk(.55)} 70%, transparent);
  transform: translateY(calc(var(--onyx-ry, 30vh) - 90px)); opacity: .55; transition: transform .6s ${SINE}, opacity .6s ${SINE}; }
${H} [data-sidebar][data-onyx-row]::after { opacity: 1; }
${H}[data-onyx-flash] [data-sidebar]::after { animation: onyxFlash .7s ${SINE} both; }
@keyframes onyxFlash { 0% { opacity: .5 } 35% { opacity: 1; height: 100%; transform: none } 100% { opacity: .55 } }
${H} [data-sidebar] [data-nav] { transition: background .5s ${SINE}, color .3s ${SINE} !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${J(.08)}, transparent 85%) !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] { transition: none !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 2px 2px 0 !important; animation: onyxRail .5s ${SINE} both; }
@keyframes onyxRail { from { opacity: 0; filter: brightness(2.2); } }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${Nk(.35)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: ${JADE} !important; color: ${INK} !important; box-shadow: 0 0 0 2px ${SIDE}, 0 0 14px ${J(.35)} !important; font-family: ${HANKEN} !important; font-weight: 700 !important; }
${BADGES} { background: ${JADE} !important; color: ${INK} !important; box-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { color: ${INK} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${HONEY}, ${JADE}) !important; }
${H} [data-role-label] { color: ${INK} !important; background: ${JADE} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${JADE} !important; color: ${INK} !important; box-shadow: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${SURF} !important; color: ${SOFT} !important; }
${H} [data-tour="account-tools"] > div { background-color: rgba(4,23,15,.55); }

/* ── phone tab bar (CSS only): banded jade under a nickel edge whose highlight drifts; warmed by the approved share ── */
${H} #pmo-bottom-tabs { border-top-color: ${Nk(.30)} !important; }
${H} #pmo-bottom-tabs::before { inset: 0 -40% 0 -40%; will-change: transform;
  background:
    linear-gradient(180deg, rgba(4,23,15,.0), rgba(4,23,15,.55) 70%),
    repeating-linear-gradient(104deg, ${J(.0)} 0 18px, ${J(.10)} 26px, ${P(.22)} 28px, ${J(.06)} 31px, ${J(.0)} 44px, rgba(3,14,10,.4) 60px, ${J(.0)} 74px),
    radial-gradient(60% 140% at 50% 120%, color-mix(in srgb, #4FD0C0 calc((1 - var(--onyx-warm)) * 100%), #A8D48A) , transparent 70%),
    linear-gradient(180deg, #0B2A1E, ${SIDE});
  opacity: .95; animation: onyxTab 18s ${SINE} infinite alternate; }
@keyframes onyxTab { from { transform: translateX(-4%) } to { transform: translateX(4%) } }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; width: 34%; height: 1px; pointer-events: none; z-index: 1; will-change: transform;
  background: linear-gradient(90deg, transparent, ${W(.9)}, transparent); animation: onyxTabEdge 14s ${SINE} infinite alternate; }
@keyframes onyxTabEdge { from { transform: translateX(-10%) } to { transform: translateX(200%) } }
${H} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${P(.16)}, transparent 70%) !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${PALE} !important; box-shadow: 0 0 8px ${J(.8)} !important; }
/* the drawer's scrim: no blur over the live canvas */
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,10,7,.76) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass at .72, a nickel hairline, the page title in Bodoni on a feathered plate ── */
${H} [data-topbar] { border-bottom-color: ${Nk(.14)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, ${Nk(.55)}, ${P(.25)} 30%, transparent 65%); }
${H} [data-tour="page-title"] { ${BODONI} font-weight: 600 !important; font-variation-settings: 'opsz' 28; font-size: 23px !important; line-height: 1.2 !important; }
${H} [data-pt="toolbar"] { background: rgba(5,13,10,.86) !important; }

/* ── the dashboard header: the bookmatched stage. The light rests behind the seam; every figure sits on clear glass ── */
${H} [data-tour="hero"] { padding-bottom: 54px !important; border-color: ${L(.10)} !important; box-shadow: inset 0 1px 0 ${Nk(.22)}, 0 30px 60px -40px rgba(0,0,0,.9) !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { ${BODONI} font-weight: 600 !important; font-variation-settings: 'opsz' 30; font-weight: 700 !important; font-size: 32px !important; letter-spacing: 0 !important; }
${H} .pmo-verdict::before { animation: none; opacity: .18; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 3.2s ${SINE} infinite; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
/* the Backlight's climax: one 400 ms light sweep across Total CAPEX, then CPI and SPI (the figures return to solid) */
${H}[data-onyx-sweep] ${TOTAL} { --c: #EAF7EF; }
${H}[data-onyx-sweep] ${CPI}, ${H}[data-onyx-sweep] ${SPI} { --c: ${TEXT}; }
${H}[data-onyx-sweep] ${TOTAL}, ${H}[data-onyx-sweep] ${CPI}, ${H}[data-onyx-sweep] ${SPI} {
  background: linear-gradient(100deg, var(--c) 0 38%, #F3E3BE 45%, #FFFFFF 50%, #DDF5E8 55%, var(--c) 62% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text; }
${H}[data-onyx-sweep] ${TOTAL} { color: transparent !important; animation: onyxSweep .4s linear both; }
${H}[data-onyx-sweep] ${CPI} { color: transparent !important; animation: onyxSweep .4s linear .12s both; }
${H}[data-onyx-sweep] ${SPI} { color: transparent !important; animation: onyxSweep .4s linear .24s both; }
${H}[data-onyx-sweep] ${TOTAL} > span { -webkit-text-fill-color: ${MUTED}; }
@keyframes onyxSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── Projects strip and project header: glass on the text side, the stone through the gaps ── */
${H} [data-tour="projects-hero"] { background-color: rgba(10,20,16,.62) !important; background-image: linear-gradient(180deg, ${P(.05)}, transparent 60%) !important; box-shadow: inset 0 1px 0 ${Nk(.20)}, inset 0 -1px 0 ${L(.05)} !important; }
${H} [data-tour="projects-hero"]::before { background: none; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR} { background: rgba(10,20,16,.62) !important; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] h2 { ${BODONI} font-weight: 600 !important; font-variation-settings: 'opsz' 28; position: relative; }
${H} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -9px; width: 88px; height: 1px; background: linear-gradient(90deg, ${Nk(.9)}, ${P(.5)} 60%, transparent);
  box-shadow: 0 0 8px ${J(.45)}; animation: onyxRule .9s ${SINE} .25s both; }
@keyframes onyxRule { from { opacity: 0 } }

/* ── surfaces: solid lit stone panels; no light ever moves behind a figure ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(136px, 100%), 1fr)) !important; }
@media (max-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-kpi] > .pmo-near { padding-left: 14px !important; padding-right: 13px !important; }
  ${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 25px !important; height: 25px !important; } }
${CARDS} { background-image: linear-gradient(180deg, ${W(.03)}, transparent 40%) !important; background-color: ${SURF} !important; transform: none !important;
  box-shadow: inset 0 1px 0 ${W(.08)}, 0 0 0 1px ${L(.06)}, 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: none !important; }
/* objects never move: no lift, no rise, no press on any card */
${H} .pmo-near, ${H} [data-tour="kpi-strip"] > div, ${H} [data-tour="health-cards"] > div, ${H} [data-kpi], ${H} [data-kpi] > div { transform: none !important; translate: none !important; scale: none !important; }
/* the 1 px light-catching rim lives on its own layer (no blur), so its 400 ms swell never repaints the card's shadow */
${H} .pmo-near::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 1;
  background: linear-gradient(180deg, ${W(.025)}, transparent 30%); box-shadow: inset 0 0 0 1px var(--edge, ${P(.10)}); transition: box-shadow .4s ${SINE}; }
${H} .pmo-near::after, ${CARDS.split(", ").map((s) => s + "::after").join(", ")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0;
  background: radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 30%), ${Hn(.06)}, transparent 70%); transition: opacity .6s ${SINE}; }
${H} .pmo-near[data-spot]::after, ${CARDS.split(", ").map((s) => s + "[data-spot]::after").join(", ")} { opacity: 1; }
/* the honey hairline swells with the light */
${H} .pmo-near > div[style*="height: 2px"][style*="top: 0px"] { background: linear-gradient(90deg, transparent, ${HONEY} 30%, ${HONEY} 70%, transparent) !important; opacity: .32; transition: opacity .6s ${SINE}, box-shadow .6s ${SINE}; box-shadow: none !important; }
${H} .pmo-near[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { opacity: 1; box-shadow: 0 0 10px ${Hn(.55)} !important; }
/* KPI labels: engraved sentence case (narrower than capitals, so every word stays whole down to 1280 px), up to 3 lines */
${H} .pmo-near div[title][style*="line-clamp"] { text-transform: none !important; font-size: 11.5px !important; font-weight: 600 !important; letter-spacing: .01em !important;
  line-height: 1.22 !important; -webkit-line-clamp: 3 !important; line-clamp: 3 !important; color: ${SOFT} !important;
}
/* every figure in a row of cards starts on the same line: the label row is two label lines tall (three on phones);
   the icon and a one-line label stay centred in it */
${H} .pmo-near div:has(> div > div[title][style*="line-clamp"]) { min-height: 28.1px; }
@media (max-width: 719px) { ${H} .pmo-near div:has(> div > div[title][style*="line-clamp"]) { min-height: 42.1px; } }
${H} [data-kpi] div[style*="opacity: 0.55"] { opacity: .9 !important; }
${H} .pmo-near[style*="0px 0px 0px 4px"]::before { box-shadow: inset 0 0 0 1px ${JADE}; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: ${HI} !important; border-color: ${L(.12)} !important; z-index: 2; transition: opacity .3s ${SINE} !important; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
${H} .raci-card { background: linear-gradient(180deg, ${W(.03)}, transparent 45%), ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${J(.06)}, transparent 70%) !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${Nk(.32)} !important; box-shadow: 0 24px 48px -20px rgba(0,0,0,.9) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
/* loose text in the gutters sits on a feathered scrim plate */
${H} [data-tour="tab-strip"] { background: radial-gradient(130% 160% at 30% 50%, rgba(5,13,10,.88) 55%, rgba(5,13,10,.6) 80%, transparent); border-radius: 12px; }
${H} .pmo-page h2, ${H} .pmo-page h3 { text-shadow: 0 0 1px ${PAGE}, 0 0 6px ${PAGE}, 0 0 14px rgba(5,13,10,.9); }

/* ── buttons: a light swell from inside, never a scale ── */
${H} [data-topbar] button, ${H} .pmo-page button:not([data-tab]):not([role="tab"]) { transition: box-shadow .3s ${SINE}, background-color .3s ${SINE}, color .3s ${SINE} !important; }
${H} [data-topbar] button:hover, ${H} .pmo-page button:not([data-tab]):not([role="tab"]):not(:disabled):hover { box-shadow: inset 0 0 0 1px ${J(.38)}, inset 0 0 16px ${J(.16)}, 0 0 18px -6px ${J(.45)} !important; }
${H} button:active { scale: none; }
${H} button[style*="background: rgb(95, 199, 154)"], ${H} button[style*="background: rgb(125, 214, 174)"], ${H} a[style*="background: rgb(95, 199, 154)"] { color: ${INK} !important; }
${H} button[style*="background: rgb(95, 199, 154)"] svg, ${H} button[style*="background: rgb(125, 214, 174)"] svg { stroke: ${INK} !important; }

/* ── tab strip: a polished nickel bar with a jade core; it crossfades (the position never animates) ── */
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(180deg, #EEF1F3 0 1px, ${JADE} 1px) !important; box-shadow: 0 0 10px ${J(.55)}, 0 0 2px ${W(.5)} !important;
  height: 2px !important; border-radius: 1px !important; transition: none !important; }
${H} .onyx-ghost { position: absolute; bottom: -1px; height: 2px; border-radius: 1px; pointer-events: none; background: linear-gradient(180deg, #EEF1F3 0 1px, ${JADE} 1px); box-shadow: 0 0 10px ${J(.55)}; }
${H} [data-tour="tab-strip"] button[data-tab] { transition: color .5s ${SINE}, background .5s ${SINE} !important; }
${H} [data-tour="tab-strip"] button[data-tab][style*="rgba(95, 199, 154, 0.08)"] { background: linear-gradient(${P(.07)}, transparent) !important; }

/* ── tables: a header plate under a nickel hairline; rows take a jade light from the left with a honey edge ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} .pmo-page table { background: rgba(5,13,10,.72); }
${H} table thead th { background: #0A120F !important; color: ${MUTED} !important; font-family: ${HANKEN} !important; font-weight: 650 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 ${Nk(.34)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${L(.055)} !important; transition: background-color .4s ${SINE} !important; }
${H} table tbody tr:hover > td { background-color: #0F1D17 !important; }
${H} table tbody tr > td:first-child { position: relative; }
${H} table tbody tr > td:first-child::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 420px; pointer-events: none; opacity: 0; transition: opacity .4s ${SINE};
  background: linear-gradient(90deg, ${J(.14)}, ${J(.04)} 45%, transparent), linear-gradient(${HONEY}, ${HONEY}) 0 0 / 2px 100% no-repeat; }
${H} table tbody tr:hover > td:first-child::after { opacity: 1; }
${H} table td[style*="monospace"], ${H} table td code, ${H} table td [style*="monospace"] { color: ${SOFT} !important; font-family: 'Geist Mono', monospace !important; }

/* ── charts: lines light up (opacity and a glow bloom, no draw-in), areas fade, a honey bead, a band of light ── */
${H} .recharts-cartesian-grid line { stroke: ${L(.05)} !important; stroke-dasharray: 2 6; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 1.9px; stroke-linecap: round; stroke-linejoin: round; animation: onyxLine .9s ${SINE} both; }
@keyframes onyxLine { 0% { opacity: 0; filter: drop-shadow(0 0 0 ${J(0)}) } 60% { opacity: 1; filter: drop-shadow(0 0 9px ${J(.7)}) } 100% { opacity: 1; filter: none } }
${H} .recharts-area-area { animation: onyxFade 1.1s ${SINE} .2s both; }
@keyframes onyxFade { from { opacity: 0 } }
${H} #pmoActualFill stop:first-child { stop-opacity: .30; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 ${P(.7)}); }
${H} .recharts-bar-rectangle path { fill-opacity: .84; }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${J(.05)} !important; stroke: ${J(.18)}; }
${H} .recharts-reference-line line { stroke: ${HONEY} !important; stroke-dasharray: 4 4; stroke-opacity: .55; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${HONEY} !important; stroke: #FFF4DC !important; animation: onyxBead 1.8s ${SINE} 1s both; }
@keyframes onyxBead { 0% { filter: drop-shadow(0 0 0 ${Hn(0)}) } 45% { filter: drop-shadow(0 0 10px ${Hn(.95)}) } 100% { filter: none } }
${H} .onyx-band-win { position: absolute; width: 150px; pointer-events: none; overflow: hidden; z-index: 1; opacity: 0; will-change: transform, opacity;
  -webkit-mask: linear-gradient(90deg, transparent, #000 40%, #000 60%, transparent); mask: linear-gradient(90deg, transparent, #000 40%, #000 60%, transparent);
  animation: onyxWin 16s ${SINE} 3s infinite; }
${H} .onyx-band-win > svg { position: absolute; left: 0; top: 0; overflow: visible; will-change: transform; animation: onyxWinIn 16s ${SINE} 3s infinite; }
@keyframes onyxWin { 0% { transform: translateX(-150px); opacity: 0 } 2% { opacity: 1 } 16% { opacity: 1 } 19% { transform: translateX(var(--w, 1000px)); opacity: 0 } 100% { transform: translateX(var(--w, 1000px)); opacity: 0 } }
@keyframes onyxWinIn { 0% { transform: translateX(150px) } 19% { transform: translateX(calc(-1 * var(--w, 1000px))) } 100% { transform: translateX(calc(-1 * var(--w, 1000px))) } }
${H} path.onyx-band { fill: none !important; stroke: #F1F7E6; stroke-width: 2.2px; stroke-linecap: round; pointer-events: none; }
${H} path.onyx-band.onyx-band-soft { stroke: ${PALE}; stroke-width: 9px; stroke-opacity: .22; }

/* person discs and the institutional navy leftovers: jade on deep green */
${H} div[style*="rgb(138, 88, 16))"], ${H} div[style*="rgb(10, 48, 96))"], ${H} div[style*="rgb(16, 96, 160))"] { background: linear-gradient(135deg, ${PALE}, ${JADE}) !important; color: ${INK} !important; text-shadow: none !important; }
${H} button[style*="background: rgb(21, 34, 28)"][style*="color: rgb(255, 255, 255)"], ${H} button[style*="background: rgb(24, 80, 120)"] { background: ${JADE} !important; color: ${INK} !important; box-shadow: none !important; }


/* ── legibility: every badge, dimmed control and loose label passes 4.5:1 against the pixels behind it ── */
/* unread counts: white on a deep garnet (the portal's rose is too light under white text) */
${H} span[style*="background: rgb(240, 106, 106)"][style*="color: rgb(255, 255, 255)"],
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { background: ${GARNET} !important; color: #FFFFFF !important; box-shadow: 0 0 0 1px rgba(255,190,190,.22), 0 0 10px rgba(196,47,55,.45) !important; }
/* the Past Projects unread dot: solid honey; its pulse is a glow, never a fade of the figure */
${H} .past-dot { opacity: 1 !important; animation: onyxDot 2.6s ${SINE} infinite !important; background: ${HONEY} !important; color: #1A1206 !important; }
@keyframes onyxDot { 0%, 100% { box-shadow: 0 0 0 0 ${Hn(.0)}, 0 2px 6px -1px ${Hn(.5)} } 50% { box-shadow: 0 0 0 3px ${Hn(.18)}, 0 0 12px ${Hn(.6)} } }
${H}[data-calm] .past-dot { animation: none !important; }
/* row actions rest at a readable strength */
${H} div[style*="opacity: 0.4"]:has(> button[aria-label="Edit project"]) { opacity: .85 !important; }
/* the risk register's critical count: a brighter coral on the stone */
${H} [data-tour="risk-header"] span[style*="color: rgb(229, 72, 77)"] { color: #FF8F8F !important; }
${H} [data-tour="risk-header"] { text-shadow: 0 0 2px ${PAGE}, 0 0 8px ${PAGE}, 0 0 16px rgba(5,13,10,.9); }
/* Updates: the conversation list is a lit panel set into the stone */
${H} [data-tour="updates-list"] { background: linear-gradient(180deg, ${W(.03)}, transparent 30%), ${SURF} !important; box-shadow: inset -1px 0 0 ${Nk(.18)}, 18px 0 36px -26px rgba(0,0,0,.9) !important; }

/* ── reduced motion: the lit stone, still ── */
${H}[data-calm] [data-sidebar]::after { transition: none !important; animation: none !important; }
${H}[data-calm] #pmo-bottom-tabs::before, ${H}[data-calm] #pmo-bottom-tabs::after { animation: none !important; }
${H}[data-calm] .onyx-band-win { display: none; }
${H}[data-calm] .recharts-line-curve, ${H}[data-calm] .recharts-area-area, ${H}[data-calm] .recharts-area-dot circle { animation: none !important; }

/* ── phone: the top of the stacked header is a full-bleed stone stage with its seam at the centre ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 150px !important; padding-bottom: 22px !important; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 27px !important; }
  ${H} [data-tour="page-title"] { font-size: 20px !important; }
}
`,
    live(o) {
      pointer(o);
      alive(o, { see: PAGE, tilt: false, magnet: false });
      world(o, { PAGE });
    },
  };
  return cache;
}

// ── the world: measurement, data, clocks, the moment ─────────────────────────────────────────────────────────────────
function world(o, { PAGE }) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  const Z = [0, 0, 0, 0];
  const S = {
    cards: [], pads: [], side: Z, mast: Z, navr: Z, acct: Z, brand: Z, hero: null, seamX: -1, freeTop: 0, freeBot: 0,
    st: new Map(), lastF: -1, vals: null,
    lift: { el: null, a: 0, rect: Z, rec: null, keep: Z }, wave: { t0: -1e9, x: 0, y: 0 },
    touch: { x: 0, y: 0, t: -1e9 }, lamp: { x: 0, y: 0, a: 0 }, vel: 0, swell: 0, cc: [.5, .5], ptr: [.5, .5],
    share: .35, shareT: .35, warmCss: -1, rowY: -1,
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 },
  };
  const KEY = "pmo-v2-moment-nero";
  let done = false; try { done = !!sessionStorage.getItem(KEY); } catch {}
  if (done || window.__PMO_SIM__) S.moment.state = "done";

  // ── data: the share of projects approved (approved_count of total_projects) ──
  const take = (d) => {
    if (!d) return;
    let v = d.approvedShare != null ? +d.approvedShare : (+d.total_projects > 0 ? (+d.approved_count || 0) / +d.total_projects : NaN);
    if (isFinite(v)) S.shareT = Math.max(0, Math.min(1, v));
    if (calm()) { S.share = S.shareT; setWarm(); }
  };
  const warmth = () => Math.max(0, Math.min(1, S.share / .6));
  const setWarm = () => { const w = warmth(); if (Math.abs(w - S.warmCss) > .02) { S.warmCss = w; html.style.setProperty("--onyx-warm", w.toFixed(2)); } };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__onyx) {
      const tap = function (input) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__onyx = true; window.fetch = tap;
    }
  } catch {}

  // ── measurement (layout reads only here; scheduled, never per frame) ──
  const SURFACES = ["rgb(13, 23, 19)", "rgb(18, 30, 25)", "rgb(21, 34, 28)", "rgb(16, 27, 22)", "rgb(10, 18, 15)"];
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"], [data-tour="updates-list"]';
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
    for (const d of el.querySelectorAll("svg, [class*='dot']")) { const r = d.getBoundingClientRect(); if (r.width && r.width < 40) { l = Math.min(l, r.left); t = Math.min(t, r.top); b = Math.max(b, r.bottom); } }
    return rr > l ? { left: l, top: t, width: rr - l, height: b - t } : null;
  };
  const clusters = (el, n) => {
    const boxes = [];
    const tw = DOC.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rg = DOC.createRange(); let nd;
    while ((nd = tw.nextNode())) { if (!nd.nodeValue.trim()) continue; rg.selectNodeContents(nd); const r = rg.getBoundingClientRect(); if (r.width) boxes.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); }
    for (const b of el.querySelectorAll("button, svg, input")) { const r = b.getBoundingClientRect(); if (r.width && r.width < 400) boxes.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); }
    const gap = (a, b) => Math.max(0, Math.max(a.l, b.l) - Math.min(a.r, b.r)) + Math.max(0, Math.max(a.t, b.t) - Math.min(a.b, b.b)) * 1.6;
    const join = (a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) });
    let merged = true;
    while (merged) { merged = false;
      for (let i = 0; i < boxes.length && !merged; i++) for (let j = i + 1; j < boxes.length; j++) if (gap(boxes[i], boxes[j]) < 40) { boxes[i] = join(boxes[i], boxes[j]); boxes.splice(j, 1); merged = true; break; } }
    while (boxes.length > n) { let bi = 0, bj = 1, bg = 1e9;
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const g = gap(boxes[i], boxes[j]); if (g < bg) { bg = g; bi = i; bj = j; } }
      boxes[bi] = join(boxes[bi], boxes[bj]); boxes.splice(bj, 1); }
    return boxes.map((b) => ({ left: b.l, top: b.t, width: b.r - b.l, height: b.b - b.t }));
  };
  function scan() {
    scCache = new WeakMap();
    const t0 = now(); S.nScan = (S.nScan || 0) + 1; S.scanAt = t0;
    const vh = innerHeight, vw = innerWidth;
    const side = DOC.querySelector("[data-sidebar]");
    if (side) {
      const r = side.getBoundingClientRect();
      const visible = r.right > 4 && r.left < vw - 4 && r.width > 40;
      S.side = visible ? [r.left, r.top, r.width, r.height] : Z;
      const rows = side.querySelectorAll("[data-nav]"), nav = side.querySelector("nav");
      const acct = side.querySelector('[data-tour="account-tools"]'), brand = side.querySelector('[data-tour="brand"]');
      const ar = acct && acct.getBoundingClientRect(), br = brand && brand.getBoundingClientRect();
      let navBottom = r.top;
      if (visible && rows.length) {
        const first = rows[0].getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
        const nr = nav ? nav.getBoundingClientRect() : { top: first.top, bottom: last.bottom };
        const top = Math.max(nr.top, first.top - 8), bottom = Math.min(nr.bottom, last.bottom + 8);
        S.navr = [r.left, top, r.width, Math.max(0, bottom - top)]; navBottom = bottom;
      } else S.navr = Z;
      S.acct = visible && ar && ar.height ? [ar.left, ar.top, ar.width, ar.height] : Z;
      S.brand = visible && br && br.height ? [br.left, br.top, br.width, br.height] : Z;
      // the free stone below the navigation; the seam sits at 70 % of its height (else low in the sidebar)
      const freeBot = S.acct[3] ? S.acct[1] : r.bottom;
      S.freeTop = navBottom; S.freeBot = freeBot;
    } else { S.side = S.navr = S.acct = S.brand = Z; }
    const top = DOC.querySelector("[data-topbar]"); const tr = top && top.getBoundingClientRect();
    S.mast = tr && tr.height && tr.width > 100 ? [tr.left, tr.top, tr.width, tr.height] : Z;
    // the stage: the dashboard header (its four figure blocks are the pads), else the Projects strip or the project header
    S.hero = null; S.pads = []; S.seamX = -1;
    const hero = DOC.querySelector('[data-tour="hero"]');
    const strip = DOC.querySelector('[data-tour="projects-hero"]'), ph = DOC.querySelector('[data-tour="detail-hero"]');
    const stageEl = hero || strip || (ph && ph.parentElement);
    if (stageEl) {
      const hr = stageEl.getBoundingClientRect();
      if (hr.height && hr.bottom > -40 && hr.top < vh + 40) {
        S.hero = rec(stageEl, hr);
        if (stageEl === hero) {
          const v = hero.querySelector(".pmo-verdict"), vb = v && v.closest('[data-tour="hero"] > div');
          const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot = DOC.querySelector('[data-tour="hero-total"]');
          const blocks = [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot];
          if (hr.width < 720) {   // phones: one plate under the whole stack, the stage above it stays clear
            const boxes = blocks.map(textBox).filter(Boolean);
            if (boxes.length) { const t = Math.min(...boxes.map((x) => x.top)), bt = Math.max(...boxes.map((x) => x.top + x.height));
              S.pads.push(rec(hero, { left: hr.left + 14, top: t, width: hr.width - 28, height: bt - t })); }
          } else {   // desktop: two plates, the verdict and one for the three figures (CPI, SPI, Total)
            const tv = textBox(blocks[0]); if (tv) S.pads.push(rec(blocks[0], tv));
            const fb = blocks.slice(1).map(textBox).filter(Boolean);
            if (fb.length) { const l = Math.min(...fb.map((x) => x.left)), t = Math.min(...fb.map((x) => x.top)), r = Math.max(...fb.map((x) => x.left + x.width)), bt = Math.max(...fb.map((x) => x.top + x.height));
              S.pads.push(rec(blocks[3] || blocks[1], { left: l, top: t, width: r - l, height: bt - t })); }
          }
          // the seam: the divider column between the verdict and CPI (phones: the centre of the stage)
          const div = hero.querySelector(':scope > div[style*="width: 1px"]');
          const dr = div && div.getBoundingClientRect();
          // desktop: the centre of the open stone between the two plates, so the fold sits in clear stone, framed
          if (hr.width > 720 && S.pads.length > 1 && S.pads[1].x > S.pads[0].x + S.pads[0].w) S.seamX = (S.pads[0].x + S.pads[0].w + S.pads[1].x) / 2;
          else if (dr && dr.height > 10 && hr.width > 720) S.seamX = dr.left + dr.width / 2;
          else S.seamX = hr.left + hr.width / 2;
        } else {
          for (const tb of clusters(stageEl, 4)) S.pads.push(rec(stageEl, tb));
          // the seam of a strip: in the widest gap between its text clusters
          const xs = S.pads.map((p) => [p.x, p.x + p.w]).sort((a, b) => a[0] - b[0]);
          let best = -1, bx = hr.left + hr.width * .62;
          for (let i = 0; i + 1 < xs.length; i++) { const g = xs[i + 1][0] - xs[i][1]; if (g > best) { best = g; bx = (xs[i][1] + xs[i + 1][0]) / 2; } }
          if (xs.length && hr.right - xs[xs.length - 1][1] > best) bx = (xs[xs.length - 1][1] + hr.right) / 2;
          S.seamX = bx;
        }
      }
    }
    // surfaces: the named cards plus every solid panel painted with a surface colour inside the page
    const set = new Set(DOC.querySelectorAll(FIXED_CARDS));
    const page = DOC.querySelector(".pmo-page");
    if (page) for (const el of page.querySelectorAll("div")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg) continue;
      if (SURFACES.some((c) => bg.indexOf(c) >= 0)) set.add(el);
    }
    const PH = DOC.querySelector('[data-tour="detail-hero"]'); if (PH && PH.parentElement) set.add(PH.parentElement);
    const list = [];
    for (const el of set) {
      if (el.closest('[role="tooltip"], [role="dialog"], [data-sidebar], #pmo-bottom-tabs, [data-tour="hero"]')) continue;
      if (el.matches("table, .pmo-scroll") || (el.querySelector("table") && !el.querySelector(".recharts-wrapper"))) continue;   // registers sit on a scrim over the stone
      if (S.hero && (el === S.hero.el || S.hero.el.contains(el))) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 70 || r.height < 34) continue;
      if (r.bottom < -vh * .6 || r.top > vh * 1.6 || r.right < 0 || r.left > vw) continue;
      list.push(rec(el, r));
    }
    const out = list.filter((a) => !list.some((b) => b !== a && b.el.contains(a.el)));
    out.sort((a, b) => dist(a) - dist(b));
    S.cards = out.slice(0, N_CARDS);
    if (S.lift.el) S.lift.rec = S.cards.find((c) => c.el === S.lift.el) || null;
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
    const want = new Set(S.cards.map((c) => c.el)); if (S.hero) want.add(S.hero.el);
    const side = DOC.querySelector("[data-sidebar]"); if (side) want.add(side);
    for (const el of watched) if (!want.has(el)) { ro.unobserve(el); watched.delete(el); }
    for (const el of want) if (!watched.has(el)) { ro.observe(el); watched.add(el); }
  }
  new MutationObserver((list) => {
    for (const m of list) { for (const n of m.addedNodes) if (n.nodeType === 1) { scanSoon(160); return; } for (const n of m.removedNodes) if (n.nodeType === 1) { scanSoon(160); return; } }
  }).observe(DOC.body, { childList: true, subtree: true });
  addEventListener("resize", () => scanSoon(150), { passive: true });
  // scroll: only the offset is remembered (no layout); far scrolls bring other cards into the nearest twelve
  let lastScan = 0;
  DOC.addEventListener("scroll", (e) => {
    const t = e.target, el = t && t.nodeType === 1 ? t : null; if (!el) return;
    const prev = S.st.has(el) ? S.st.get(el) : el.scrollTop, y = el.scrollTop; S.st.set(el, y);
    S.vel = Math.min(1, S.vel + Math.abs(y - prev) / 900);
    if (now() - lastScan > 700) { lastScan = now(); scanSoon(260); }
  }, { passive: true, capture: true });
  // page change: a wave of light runs outward from the sidebar; entrances settle, then re-measure
  let lastWave = 0, lastPath = "";
  const wave = () => {
    if (now() - lastWave < 500) return; lastWave = now();
    const row = DOC.querySelector('[data-sidebar] [data-nav][aria-current="page"]'), sb = DOC.querySelector("[data-sidebar]");
    const r = row ? row.getBoundingClientRect() : null, b = sb ? sb.getBoundingClientRect() : null;
    S.wave = { t0: now(), x: b && b.width > 40 ? b.right : 0, y: r && r.height ? r.top + r.height * .5 : innerHeight * .3 };
    scanSoon(60); setTimeout(() => scanSoon(0), 1150);
  };
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.attributeName === "aria-current" && m.target.getAttribute && m.target.getAttribute("aria-current") === "page") { wave(); break; }
      if (m.attributeName === "data-enter-kind" && html.getAttribute("data-enter-kind") === "page") { wave(); break; }
    }
  }).observe(DOC.documentElement, { attributes: true, subtree: true, attributeFilter: ["aria-current", "data-enter-kind"] });
  setInterval(() => { const a = DOC.querySelector('[data-nav][aria-current="page"]'), k = a ? a.getAttribute("data-nav") : ""; if (k !== lastPath) { if (lastPath) wave(); lastPath = k; } }, 250);
  // the swell: the card the engine spotlights (fine pointers) or a 450 ms long-press (phones)
  const LIFTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  new MutationObserver(() => {
    const el = DOC.querySelector("[data-spot]"); const c = el && el.matches(LIFTS) ? el : null;
    if (c !== S.lift.el && !coarse) { S.lift.el = c; S.lift.rec = c ? (S.cards.find((k) => k.el === c) || null) : null; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["data-spot"] });
  if (coarse) {
    let lp = 0;
    addEventListener("touchstart", (e) => {
      const t = e.touches[0]; if (!t) return;
      S.touch = { x: t.clientX, y: t.clientY, t: now() };
      const card = e.target && e.target.closest && e.target.closest(LIFTS);
      clearTimeout(lp); if (card) lp = setTimeout(() => { S.lift.el = card; S.lift.rec = S.cards.find((k) => k.el === card) || null; }, 450);
    }, { passive: true });
    const up = () => { clearTimeout(lp); S.lift.el = null; S.lift.rec = null; };
    addEventListener("touchend", up, { passive: true }); addEventListener("touchcancel", up, { passive: true });
  } else {
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; S.ptr = [e.clientX / innerWidth, e.clientY / innerHeight]; }, { passive: true });
    // the nickel edge highlight slides to the height of the row under the hand
    let sideEl = null;
    DOC.addEventListener("pointerover", (e) => {
      const row = e.target && e.target.closest && e.target.closest("[data-sidebar] [data-nav]");
      const sb = row && row.closest("[data-sidebar]");
      if (row && sb) { const a = row.getBoundingClientRect(), b = sb.getBoundingClientRect(); sb.style.setProperty("--onyx-ry", Math.round(a.top - b.top + a.height / 2) + "px"); sb.setAttribute("data-onyx-row", ""); sideEl = sb; }
      else if (sideEl && !(e.target && e.target.closest && e.target.closest("[data-sidebar]"))) { sideEl.removeAttribute("data-onyx-row"); sideEl = null; }
    }, { passive: true });
  }
  // the active row is where the highlight rests
  const restRow = () => { const sb = DOC.querySelector("[data-sidebar]"); const row = sb && sb.querySelector('[data-nav][aria-current="page"]');
    if (sb && row && !sb.hasAttribute("data-onyx-row")) { const a = row.getBoundingClientRect(), b = sb.getBoundingClientRect(); sb.style.setProperty("--onyx-ry", Math.round(a.top - b.top + a.height / 2) + "px"); } };
  setInterval(() => { if (!DOC.hidden) restRow(); }, 1500);

  // ── the tab indicator crossfades: the old one fades out (300 ms), the new one swells in with a bloom (500 ms) ──
  let ind = null, indMo = null, indLeft = null;
  const watchInd = () => {
    const strip = DOC.querySelector('[data-tour="tab-strip"]'); let el = strip && strip.lastElementChild;
    if (el && el.classList.contains("onyx-ghost")) return;
    if (el === ind) return; ind = el; indMo && indMo.disconnect(); indLeft = el ? el.style.left : null;
    if (!el) return;
    indMo = new MutationObserver(() => {
      const l = el.style.left, w0 = indW; indW = el.style.width;
      if (l === indLeft) return;
      const old = indLeft; indLeft = l;
      if (calm() || !old || !el.animate) return;
      const g = DOC.createElement("div"); g.className = "onyx-ghost"; g.style.left = old; g.style.width = w0 || el.style.width; strip.insertBefore(g, el);
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "cubic-bezier(.45,0,.55,1)" }).onfinish = () => g.remove();
      el.animate([{ opacity: 0, filter: "brightness(2.4) blur(1px)" }, { opacity: 1, filter: "brightness(1.6)", offset: .6 }, { opacity: 1, filter: "none" }], { duration: 500, easing: "cubic-bezier(.45,0,.55,1)" });
    });
    let indW = el.style.width;
    indMo.observe(el, { attributes: true, attributeFilter: ["style"] });
  };
  setInterval(() => { if (!DOC.hidden) watchInd(); }, 700);

  // ── the moment: Backlight ──
  const resolve = () => { const M = S.moment; if (M.state !== "run") return; M.state = "stop"; M.stopAt = now(); M.from = momentP(); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, resolve, { passive: true });
  const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : .5 - .5 * Math.cos(Math.PI * x));   // sine in-out
  const momentP = () => { const M = S.moment; if (M.state === "run") return Math.min(1, (now() - M.t0) / 3000); if (M.state === "stop") return Math.min(1, M.from + (1 - M.from) * (now() - M.stopAt) / 300); return M.state === "done" ? 1 : 0; };
  const finish = () => { const M = S.moment; if (M.state === "done") return; M.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} setTimeout(() => html.removeAttribute("data-onyx-sweep"), 900); };

  // ── per frame: everything the shader reads, computed once a frame from cached rects (no layout) ──
  const cur = (c) => (c && c.el.isConnected ? [c.x, c.y - (stOf(c.sc) - c.st0), c.w, c.h] : Z);
  let lastT = now();
  function frame() {
    const t = now(); if (t === S.lastF) return S.vals; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; S.lastF = t;
    const still = calm();
    const sec = still ? 0 : (t - T0) / 1000;
    if (S.scanAt == null) scan();
    const hero = cur(S.hero);
    const onDash = !!(S.hero && S.hero.el.matches('[data-tour="hero"]'));
    // the moment starts the first time the canvas is live while the dashboard header is on screen
    const M = S.moment;
    if (M.state === "wait") {
      if (still) M.state = "done";
      else if (html.getAttribute("data-living-app") === "gl" && onDash && hero[2] > 1 && hero[1] < innerHeight && hero[1] + hero[3] > 0) { M.state = "run"; M.t0 = t; }
    }
    const mp = momentP();
    if ((M.state === "run" || M.state === "stop") && mp >= 1) finish();
    if (M.state === "run" && !M.swept && t - M.t0 > 2050) { M.swept = true; html.setAttribute("data-onyx-sweep", ""); html.setAttribute("data-onyx-flash", ""); setTimeout(() => html.removeAttribute("data-onyx-flash"), 800); }
    const power = M.state === "wait" ? (onDash ? 0 : 1) : M.state === "done" ? 1 : ss(Math.min(1, mp / .667));
    const fT = M.state === "done" ? 9 : mp * 3 - 2.05;
    const flare = Math.exp(-fT * fT / .09);
    // data: the warmth eases over 4 s
    S.share += (S.shareT - S.share) * (still ? 1 : 1 - Math.exp(-dt / 1.3)); setWarm();
    // the swell: 600 ms sine in and out; the light stays fixed for the hover (it never follows the pointer)
    const Lf = S.lift, target = Lf.el && !still ? 1 : 0;
    Lf.p = Math.max(0, Math.min(1, (Lf.p || 0) + (target ? dt : -dt) / .6)); Lf.a = ss(Lf.p);
    if (Lf.el && Lf.rec) Lf.keep = cur(Lf.rec); else if (!Lf.el && Lf.a === 0) Lf.keep = Z;
    // the hotspot drifts on a 60 s Lissajous; only its intensity swells
    const ph = [(sec / 120) % 1, (sec / 86) % 1, (sec / 37) % 1];
    const W = innerWidth, Hh = innerHeight;
    let hx = W * (.58 + .26 * Math.sin(ph[0] * 6.2832)), hy = Hh * (.42 + .26 * Math.sin(ph[1] * 6.2832 + 1));
    // reduced motion: the light rests behind the header seam
    if (still) { hx = S.seamX > 0 ? S.seamX : W * .55; hy = hero[2] > 1 ? hero[1] + hero[3] * .6 : Hh * .25; }
    const hi = still ? .75 : .72 + (coarse ? .14 : .17) * Math.sin(sec * .26);
    // the page-change wave
    const wv = S.wave, age = (t - wv.t0) / 1000, amp = still || age > 1.6 ? 0 : Math.pow(1 - age / 1.6, 1.5);
    // phones: a touch lamp (600 ms) and scroll velocity swelling the light (1.2 s lag)
    const tk = still ? 0 : Math.max(0, 1 - (t - S.touch.t) / 600);
    S.vel *= Math.exp(-dt / .5); S.swell += (Math.min(1, S.vel * 3) - S.swell) * (1 - Math.exp(-dt / 1.2));
    // the clear-coat softbox follows the pointer slowly
    const kc = still ? 1 : 1 - Math.exp(-dt / .45); S.cc[0] += ((still ? .12 : S.ptr[0]) - S.cc[0]) * kc; S.cc[1] += ((still ? .35 : S.ptr[1]) - S.cc[1]) * kc;
    // seams
    const sd = S.side, seamY = sd[2] > 1 ? (S.freeBot > S.freeTop + 40 ? S.freeTop + (S.freeBot - S.freeTop) * .7 : sd[1] + sd[3] * .8) : -1e4;
    const sx = S.hero && S.seamX > 0 ? S.seamX - (S.hero ? (stOf(S.hero.sc) - S.hero.st0) * 0 : 0) : W * .6;
    const wallX = sd[2] > 1 ? (sd[0] + sd[2] + W) / 2 : W / 2;
    const seamOy = hero[2] > 1 ? hero[1] + hero[3] * .5 : Hh * .3;
    // desktop: a lamp behind the stone follows the hand over the header (500 ms lag, eases in and out over 700 ms)
    let tp = [S.touch.x, S.touch.y, tk, -1];
    if (!coarse) {
      const La = S.lamp, px = S.ptr[0] * W, py = S.ptr[1] * Hh;
      const inH = !still && hero[2] > 1 && px > hero[0] && px < hero[0] + hero[2] && py > hero[1] && py < hero[1] + hero[3];
      if (inH) { if (La.a < .02) { La.x = px; La.y = py; } const kl = 1 - Math.exp(-dt / .5); La.x += (px - La.x) * kl; La.y += (py - La.y) * kl; }
      La.a += ((inH ? 1 : 0) - La.a) * (1 - Math.exp(-dt / .7)); if (La.a < .002) La.a = 0;
      tp = [La.x, La.y, La.a, -1];
    }
    S.vals = { ph, hero, lt: [hx, hy, hi, still ? 0 : S.swell], tp, sw: [wv.x, wv.y, Math.max(0, age), amp],
      m: [power, Lf.a, warmth(), flare], seam: [sx, seamY, wallX, seamOy], cc: S.cc.slice(), lift: Lf.keep };
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  const uniforms = {
    u_base: rgb(PAGE), u_ph: v("ph"),
    u_side: () => (frame(), S.side), u_navr: () => S.navr, u_acct: () => S.acct, u_brand: () => S.brand, u_mast: () => S.mast,
    u_hero: v("hero"), u_lift: v("lift"), u_m: v("m"), u_sw: v("sw"), u_lt: v("lt"), u_tp: v("tp"), u_seam: v("seam"), u_cc: v("cc"),
    u_crisp: () => (S.hero && S.hero.w > 720 && S.hero.el.matches('[data-tour="hero"]') ? 1 : 0),
  };
  for (let i = 0; i < N_CARDS; i++) uniforms["u_c" + i] = () => (frame(), cur(S.cards[i]));
  for (let i = 0; i < N_PADS; i++) uniforms["u_p" + i] = () => (frame(), cur(S.pads[i]));

  try { window.__pmoOnyx = { vals: () => ({ ...frame(), side: S.side, navr: S.navr, cards: S.cards.map(cur), pads: S.pads.map(cur), moment: S.moment.state, share: S.share, nScan: S.nScan, scanMs: Math.round(S.scanMs) }) }; } catch {}
  // the app pass: the whole viewport; the header gets its own sharper pass of the same stone
  const live = (n) => { const s = html.getAttribute("data-living-" + n); return s === "gl" || s === "still"; };
  // the app pass is the soft, far stone of the gutters (its fine lines band-limit themselves away at 0.4-0.5 px);
  // the header is a separate pass at device resolution, so every vein and lamination there is razor-sharp. (The sidebar
  // stays in the app pass: its stone sits dimmed under the navigation, a soft field, and a third context costs more.)
  const appL = layer({ where: "app", fragment: ONYX(coarse, "app"), uniforms: { ...uniforms, u_org: () => [0, 0, innerWidth, innerHeight],
    u_skip: () => (live("hero") ? 1 : 0), u_skipS: 0 },
    still: 14, fallback: PAGE, scale: coarse ? 0.4 : 0.5, budget: coarse ? 160000 : 900000 });
  layer({ where: "hero", fragment: ONYX(coarse, "hero"), uniforms: { ...uniforms, u_org: () => { const h = frame().hero; return [h[0] + 1, h[1] + 1, innerWidth, innerHeight]; }, u_skip: 0, u_skipS: 0 },
    still: 14, scale: "device" });
  scanSoon(50);
  // phones: the canvas rests while the drawer is open over it
  S.onScan = () => { if (!coarse || !appL) return; const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } };
  // every embedded card's 1 px rim catches the backlight (twice a second, only when it changes visibly)
  const edgeTick = () => {
    if (DOC.hidden || !S.vals) return;
    const lt = S.vals.lt, Wd = innerWidth;
    for (const c of S.cards) {
      const r = cur(c), cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
      const d = Math.hypot(cx - lt[0], cy - lt[1]) / Wd;
      let a = Math.max(0, Math.min(1, 1.1 - d * 1.7)); a = Math.round((.08 + .16 * a * a) * 25) / 25;
      const lit = c.el === S.lift.el;
      const val = lit ? "rgba(168,226,196,.55)" : `rgba(143,209,174,${a.toFixed(2)})`;
      if (c.edge !== val) { c.edge = val; c.el.style.setProperty("--edge", val); }
    }
  };
  setInterval(edgeTick, 500);
  // a band of light passes slowly along the cumulative line every 16 s
  if (!coarse) {
    let gT = 0;
    // (compositor only: a static bright copy of the curve seen through a narrow window; the window slides across the
    // chart while the copy inside slides back by the same amount, both as transforms, so nothing repaints)
    const NS = "http://www.w3.org/2000/svg";
    const band = () => {
      gT = 0;
      for (const old of DOC.querySelectorAll(".onyx-band-win")) if (!old.__src || !old.__src.isConnected) old.remove();
      const src = DOC.querySelector(".recharts-area-curve, .recharts-line-curve");
      const svg = src && src.ownerSVGElement, wrap = svg && svg.parentElement;
      if (!src || !src.getAttribute("d") || !wrap) return;
      let win = wrap.querySelector(":scope > .onyx-band-win");
      if (!win) { win = DOC.createElement("div"); win.className = "onyx-band-win"; win.setAttribute("aria-hidden", "true");
        const lay = DOC.createElementNS(NS, "svg"); lay.setAttribute("class", "onyx-band-layer"); const g = DOC.createElementNS(NS, "g"); lay.appendChild(g);
        for (const cls of ["onyx-band onyx-band-soft", "onyx-band"]) { const pth = DOC.createElementNS(NS, "path"); pth.setAttribute("class", cls); g.appendChild(pth); }
        win.appendChild(lay); wrap.appendChild(win); }
      win.__src = src;
      const lay = win.firstChild, W = +(svg.getAttribute("width") || svg.clientWidth), Hh = +(svg.getAttribute("height") || svg.clientHeight), vb = svg.getAttribute("viewBox");
      lay.setAttribute("width", W); lay.setAttribute("height", Hh); vb ? lay.setAttribute("viewBox", vb) : lay.removeAttribute("viewBox");
      win.style.left = svg.offsetLeft + "px"; win.style.top = svg.offsetTop + "px"; win.style.height = Hh + "px"; win.style.setProperty("--w", W + "px");
      try { const m = src.getCTM(), sm = svg.getCTM(); const r = sm && m ? sm.inverse().multiply(m) : null;
        if (r) lay.firstChild.setAttribute("transform", `matrix(${r.a} ${r.b} ${r.c} ${r.d} ${r.e} ${r.f})`); } catch {}
      const d = src.getAttribute("d");
      for (const pth of lay.querySelectorAll("path")) if (pth.getAttribute("d") !== d) pth.setAttribute("d", d);
    };
    new MutationObserver(() => { if (!gT) gT = setTimeout(band, 900); }).observe(DOC.body, { childList: true, subtree: true });
  }
}
