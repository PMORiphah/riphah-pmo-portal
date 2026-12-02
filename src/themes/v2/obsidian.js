// Obsidian Silk (Version 2.0, preview only; schema key "obsidian", code key "silk").
// DRAPE: black silk satin laid over a product-reveal table at night, one soft studio light and a single ember thread.
// Every card rests on the cloth: the silk is pressed flat under it, bunches into folds along its edges and keeps a soft
// contact shadow, and the folds follow the cards as the page scrolls. Motion is heavy and overdamped, top-down, never
// overshoots (cubic-bezier(.22,.9,.24,1), 700-900 ms).
//
// One WebGL canvas (the living engine's "app" layer) draws one continuous bolt of silk in screen space, from the
// sidebar through the gutters into the dashboard header. Card, header-pad and sidebar rects are measured here (resize /
// mutation / scroll offsets; never a layout read per frame) and handed to the shader as uniforms.
// Engine gaps filled in this file (living.js has no world mode, no u_card array, App.jsx sends no pmo:portfolio):
//  - card rects: own measurement with cached offsets shifted by the scroll position (12 vec4 uniforms);
//  - header pads: the text extents of the verdict, CPI, SPI and Total CAPEX blocks (text-node ranges);
//  - data: pmo:portfolio / window.__PMO_PORTFOLIO__ if the app ever sends them, else a read-only tap on the
//    portfolio_dashboard response (clone, never alters the request) for the share of DF released;
//  - the card lift: own overdamped spring on the card the engine spotlights; long-press on phones;
//  - the moment (the Unveiling), the page-change swell and the light's glide are clocked here.
import { chrome2, font, pointer, alive, layer, livingCss, enterCss, GLSL, rgb } from "./kit2.js";

const N_CARDS = 12, N_PADS = 4;
const EASE = "cubic-bezier(.22,.9,.24,1)";

// ── the cloth ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Coordinates: q = CSS px of the viewport, y down. Card and pad rects arrive in the same space (x, y, w, h).
const cards = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");
const pads = Array.from({ length: N_PADS }, (_, i) => `PAD(u_p${i})`).join(" ");
// the header pass: device resolution, deeper blacks, narrower and brighter ribbons (polished satin, not smoke)
const HERODEF = `#define HEROPASS 1
#define GA .5
#define GL1 520.
#define GL2 700.
#define SIG .34
#define KEYY .15
#define KSX .6
#define KSY .21
#define KEYW 1.0
#define FILLW .4
#define FILLX -.24
#define FILLS .07
#define FILLC .1
#define CORE 1.1
#define CKY 5.5
#define BODY .2
#define BODYT vec3(1., .9, .77)
#define BRD .36
#define HALO .05
#define RIM .35
#define RIMW vec2(.55, .14)
#define SG 1.6
#define CRK .04
#define WAP .004
#define WAC .008
#define STCAP vec3(.97, .92, .83)
#define UTC vec3(.065, .06, .055)
#define UTK .25
#define PADF0 -2.
#define PADF1 44.
#define PADSH .6
#define RIBA .55
#define RIBL .55
#define TWS .028
#define SWEEP .55
`;
const SILK = (phone, hero) => (hero ? HERODEF : "") + (phone ? "#define PHONE 1\n" : "") + GLSL + `
uniform vec3 u_base; uniform vec3 u_champ; uniform vec3 u_ph;
uniform vec4 u_org; uniform float u_skip;
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_hero; uniform vec4 u_brand; uniform vec4 u_mast;
${Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("")}
${Array.from({ length: N_PADS }, (_, i) => `uniform vec4 u_p${i};`).join("")}
uniform vec4 u_lift;   // the lifted card (css rect)
uniform vec4 u_m;      // x reveal 0..1 (1 = no moment), y lift 0..1, z crumple drift, w plinth (moment climax)
uniform vec4 u_sw;     // swell origin x, y (css), age (s), amplitude
uniform vec4 u_lt;     // light x, y (css), touch glow, scroll energy
uniform vec4 u_ptr;    // raw pointer x, y (css), on the sidebar 0..1
const float TAU = 6.2831853;
#ifdef PHONE
#define FW 1.05
#define A2K .55
#ifndef SG
#define SG 1.5
#endif
#ifndef KSY
#define KSY .075
#endif
#endif
#ifndef STCAP
#define STCAP (u_champ * .72)
#endif
#ifndef RIMW
#define RIMW vec2(.9, .26)
#endif
#ifndef FILLS
#define FILLS .11
#endif
#ifndef FILLC
#define FILLC .35
#endif
#ifndef WAC
#define WAC .026
#endif
#ifndef UTK
#define UTK .2
#endif
#ifndef CRK
#define CRK .12
#endif
#ifndef UTC
#define UTC vec3(0.)
#endif
#ifndef PADF0
#define PADF0 0.
#endif
#ifndef PADF1
#define PADF1 30.
#endif
#ifndef GA
#define GA .2
#endif
#ifndef GL1
#define GL1 300.
#endif
#ifndef GL2
#define GL2 430.
#endif
#ifndef FMIN
#define FMIN .7
#endif
#ifndef GEXP
#define GEXP 64.
#endif
#ifndef SG
#define SG 2.1
#endif
#ifndef WAP
#define WAP .013
#endif
#ifndef SIG
#define SIG .2
#endif
#ifndef WIDE
#define WIDE .035
#endif
#ifndef FIBR
#define FIBR .2
#endif
#ifndef KKW
#define KKW .4
#endif
#ifndef KEYY
#define KEYY .30
#endif
#ifndef KSX
#define KSX .55
#endif
#ifndef KSY
#define KSY .1
#endif
#ifndef PSZ
#define PSZ .07
#endif
#ifndef KEYW
#define KEYW .8
#endif
#ifndef HALO
#define HALO .08
#endif
#ifndef PTRW
#define PTRW .9
#endif
#ifndef RIM
#define RIM .14
#endif
#ifndef GUTG
#define GUTG .6
#endif
#ifndef SIDG
#define SIDG 1.7
#endif
#ifndef CKX
#define CKX 1.6
#endif
#ifndef CKY
#define CKY 4.5
#endif
#ifndef FW
#define FW 1.8
#endif
#ifndef A2K
#define A2K 1.
#endif
#ifndef BRW
#define BRW .42
#endif
#ifndef BOFF
#define BOFF .05
#endif
#ifndef BSL
#define BSL 2.2
#endif
#ifndef BODY
#define BODY .42
#endif
#ifndef BRD
#define BRD .6
#endif
#ifndef CORE
#define CORE .8
#endif
#ifndef CRD
#define CRD 1.
#endif
#ifndef BODYT
#define BODYT vec3(1., .95, .88)
#endif
// the header's own fold travel: slow and heavy on a computer's wide stage, livelier on a phone's narrow one
#ifndef HPX
#if defined(HEROPASS) && !defined(PHONE)
#define HPX .5
#define HPY .45
#elif defined(HEROPASS)
#define HPX 1.2
#define HPY 1.
#else
#define HPX 2.
#define HPY 1.5
#endif
#endif
#ifndef TWS
#define TWS .045
#endif

float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
vec2 nR(vec2 p, vec4 r, float rad){ vec2 pp = p - (r.xy + .5 * r.zw); vec2 d = abs(pp) - .5 * r.zw + rad; vec2 g = max(d, 0.);
  vec2 n = dot(g, g) > 0. ? normalize(g) : (d.x > d.y ? vec2(1., 0.) : vec2(0., 1.));
  return n * vec2(pp.x < 0. ? -1. : 1., pp.y < 0. ? -1. : 1.); }
// value noise with its derivative (for the crumple's normal without extra taps)
vec3 nd(vec2 x){ vec2 i = floor(x), f = fract(x); vec2 u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
  float a = h21(i), b = h21(i + vec2(1., 0.)), c = h21(i + vec2(0., 1.)), d = h21(i + vec2(1., 1.));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx)); }
vec3 crumple(vec2 p){ vec3 s = vec3(0.); float a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); mat2 j = mat2(1.);
#ifdef PHONE
  for (int i = 0; i < 1; i++) {
#else
  for (int i = 0; i < 2; i++) {
#endif
    vec3 n = nd(p); s += a * vec3(n.x, dot(j[0], n.yz), dot(j[1], n.yz)); j = m * j; p = m * p; a *= .5; }
  return s; }
// hue-preserving soft cap: the luminance rolls off toward the cap's luminance (so contrast limits hold) while the
// colour keeps its warmth (a per-channel roll-off greyed the champagne)
vec3 capTo(vec3 c, vec3 cap){ const vec3 Y = vec3(.2126, .7152, .0722); float l = dot(c, Y), lc = max(dot(cap, Y), 1e-4);
  return c * (lc * (1. - exp(-l / lc)) / max(l, 1e-5)); }

#define CARD(R) if (R.z > 1.) { float d_ = sdR(q, R, 10.); if (d_ < dm) { dm = d_; nn = nR(q, R, 10.); lk = 1. - step(4., length(R - u_lift)); } }
#ifdef PHONE
#define PADX vec4(-12., -4., 24., 8.)
#else
#define PADX vec4(-10., -8., 20., 16.)
#endif
// the cloth's flattening reads the pads through a smooth minimum (dps): a plain min creases the distance field halfway
// between two plinths, and the brighter stage drew that crease as a thin vertical seam below them. The plinths
// themselves keep the exact distance (dp).
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
#define PAD(R) if (R.z > 1.) { float d_ = sdR(q, R + PADX, 20.); if (d_ < dp) { dp = d_; np = nR(q, R + PADX, 20.); } dps = smin(dps, d_, 36.); }

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  float S = u_org.w, W = u_org.z;
  // the app pass leaves the header to its own sharper canvas while that one is live
  if (u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 0.) < -2.) { gl_FragColor = vec4(u_base, 1.); return; }
  vec2 s = q / S * FW;

  // embedded surfaces: nearest card and nearest header pad
  float dm = 1e4, dp = 1e4, dps = 1e4, lk = 0.; vec2 nn = vec2(0., 1.), np = vec2(0., 1.);
  ${cards}
  ${pads}
  // under a solid surface nothing shows: skip the cloth (cards cover about half of a dashboard)
  if (dm < -3. && (u_hero.z < 1. || sdR(q, u_hero, 16.) > 0.)) { gl_FragColor = vec4(u_base, 1.); return; }
  float e = min(dm, dp); vec2 en = dm < dp ? nn : np; float lift = dm < dp ? lk * u_m.y : 0.;

  // three long travelling folds (phases from JS); the angles are the crests' (12, -24 and 71 degrees), bent by a slow
  // cross wave so they never run straight
  vec2 D1 = vec2(-.208, .978), D2 = vec2(.407, .914), D3 = vec2(.946, -.326);
  float bw = .11 * sin(TAU * (dot(s, D3) * .5 + u_ph.z * .6));
  vec2 gbw = .11 * cos(TAU * (dot(s, D3) * .5 + u_ph.z * .6)) * TAU * .5 * D3;
  float a1 = TAU * ((dot(s, D1) + bw) / .62 + u_ph.x), a2 = TAU * ((dot(s, D2) - .7 * bw) / .95 + u_ph.y);
  float h = .30 * (sin(a1) + .35 * sin(2. * a1 + .8)) + .36 * A2K * (sin(a2) + .3 * sin(2. * a2 + 2.1));
  vec2 G = .30 * (cos(a1) + .70 * cos(2. * a1 + .8)) * TAU / .62 * (D1 + gbw)
         + .36 * A2K * (cos(a2) + .6 * cos(2. * a2 + 2.1)) * TAU / .95 * (D2 - .7 * gbw);
#ifndef PHONE
  float a3 = TAU * (dot(s, D3) / 1.4 + u_ph.z);
  h += .3 * sin(a3); G += .3 * cos(a3) * TAU / 1.4 * D3;
#endif
  // the focal ribbon (desktop header): one long satin ribbon lies across the stage through the gap between the verdict
  // and CPI, rising to the right. It twists slowly along its length, so its light travels and its width breathes.
  float ribOn = 0., ribD = 0., ribAl = 0., ribL = 0.;
#if defined(RIBA) && !defined(PHONE)
  if (u_hero.z > 1. && u_p1.z > 1. && u_p1.x > u_p0.x + u_p0.z + 90.) {
    ribOn = 1.;
    vec2 rc = vec2(.5 * (u_p0.x + u_p0.z + u_p1.x), u_p1.y + .62 * u_p1.w);
    vec2 Dr = normalize(vec2(1., -.92)), Nr = vec2(-Dr.y, Dr.x);
    vec2 dq = q - rc; ribAl = dot(dq, Dr); ribL = clamp((u_lt.x - rc.x) / 700., -1., 1.);
    ribD = dot(dq, Nr) - 9. * sin(ribAl * .011 + 1.1) - 4. * sin(u_ph.y * TAU);
    // the cloth rises a little under it
    float sg = 40., bk = exp(-ribD * ribD / (2. * sg * sg));
    h += RIBA * bk; G += RIBA * bk * (-ribD / (sg * sg)) * Nr * S;
  }
#endif
  // the header gathers the cloth: diagonal folds run through the gaps between the pads and the strip below them
  if (u_hero.z > 1.) {
    vec2 hq = q - u_hero.xy;
    float inH = smoothstep(-30., 10., -sdR(q, u_hero, 16.));
    vec2 Dh = normalize(vec2(.62, 1.)); vec2 Dh2 = normalize(vec2(-.35, 1.));
    float bend = 26. * sin(hq.x * .006 + u_ph.y * TAU);
    float gk = clamp(W / 1200., .5, 1.), gl1 = GL1 * gk, gl2 = GL2 * gk;
    float ah = TAU * ((dot(hq, Dh) + bend) / gl1 - u_ph.x * HPX);
    float ah2 = TAU * ((dot(hq, Dh2) - .6 * bend) / gl2 + u_ph.y * HPY);
#ifdef PHONE
    float A = GA * inH, A2 = 0.;
#else
    float A = GA * inH, A2 = GA * .45 * inH;
#endif
    h += A * sin(ah) + A2 * sin(ah2);
    G += (A * cos(ah) * TAU / gl1 * Dh + A2 * cos(ah2) * TAU / gl2 * Dh2) * S;
  }
  // the cloth is pulled flat close to anything resting on it
  float flatK = mix(FMIN, 1., smoothstep(0., 110., dm)) * mix(.45, 1., smoothstep(0., 44., dps));
  h *= flatK; G *= flatK;
  // crumple: a faint irregularity in the folds (low octaves only, so it never reads as grain)
  vec3 cr = crumple(s * 3.1 + vec2(u_m.z, -.6 * u_m.z) * CRD);
  h += CRK * cr.x; G += CRK * cr.yz * 3.1;
  // a hand under the silk (pointer energy) and the touch glow on phones
  vec2 lp = u_lt.xy / S;
  if (u_ptr.w > .002) { vec2 dd = (q - u_ptr.xy) / S; float g = exp(-dot(dd, dd) * 18.); h += .35 * u_ptr.w * g; G += .35 * u_ptr.w * g * (-36. * dd); }

  // the Unveiling: a long fold slides right off the header; ahead of it the cloth still lies heavy and flat
  float covered = 0., crest = 0., trail = 0.;
  if (u_m.x < .999 && u_hero.z > 1.) {
    float band = smoothstep(u_hero.y - 70., u_hero.y - 10., q.y) * (1. - smoothstep(u_hero.y + u_hero.w + 10., u_hero.y + u_hero.w + 70., q.y));
    float xf = u_hero.x + mix(-.2, 1.3, u_m.x) * u_hero.z + 46. * sin((q.y - u_hero.y) * .018 + 1.2);
    float dx = q.x - xf;
    covered = smoothstep(-20., 40., dx) * band;
    h *= 1. - .9 * covered; G *= 1. - .9 * covered;
    // the rolling fold: steep ahead, long behind, the cloth settling in two soft ripples in its wake
    float wv = dx < 0. ? 120. : 34.;
    float rg = exp(-dx * dx / (2. * wv * wv)) * band;
    h += .9 * rg; G.x += .9 * rg * (-dx / (wv * wv)) * S;
    float rip = dx < 0. ? .06 * sin(dx * .045) * exp(dx / 220.) * band : 0.;
    h += rip; G.x += (dx < 0. ? .06 * .045 * cos(dx * .045) * exp(dx / 220.) * band * S : 0.);
    crest = exp(-(dx - 6.) * (dx - 6.) / 260.) * band;
    trail = exp(-(dx + 46.) * (dx + 46.) / 3200.) * band;
  }
  // page-change swell: one ring of cloth drapes outward from the active nav item
  if (u_sw.w > .001) {
    vec2 dv = (q - u_sw.xy) / S; float d = length(dv) + 1e-4, r = u_sw.z * .95, w = d - r;
    float env = u_sw.w * exp(-3. * abs(w)) * smoothstep(-.05, .02, -w + .02);
    h += .2 * env * sin(28. * w); G += .2 * env * 28. * cos(28. * w) * dv / d;
  }
  // compression: two or three wrinkles bunch along each edge (irregular, quickly fading), relaxed under a lifted card
  if (e > 0. && e < 90.) {
    float tco = q.x * .9 + q.y * 1.1;
    float vary = smoothstep(.15, .9, .5 + .5 * sin(tco * .027 + 2.2 * sin(tco * .0081 + u_ph.x * TAU) + 3. * cr.x));
    float pad = dm < dp ? 1. : .55;
    float env = exp(-e / (dm < dp ? 17. : 30.)) * smoothstep(0., 4., e) * vary * (1. - .7 * lift) * pad;
    float kw = (dm < dp ? .24 : .12) + .03 * sin(tco * .013);
    float wa = dm < dp ? WAC : WAP;
    h += wa * env * sin(e * kw - .9); G += wa * env * kw * cos(e * kw - .9) * en * S;
  }
  if (e < 0.) { h *= .1; G *= .1; }

  // shading. The softbox reflects in the satin as a broad soft gleam that the folds break into long streaks (Blinn on
  // the fold normal); along each crest the threads catch it (Kajiya-Kay along the thread tangent, broken by the weave).
  vec3 N = normalize(vec3(-G * SIG, 1.));
  float th0 = .12 + .2 * cr.x;
#ifndef PHONE
  // a five-harness satin: most of the face is warp floats, every fifth cell a weft float (tangent turned); both fade
  // out when an internal pixel is too large to show a thread
  float wv2 = smoothstep(.75, 1.2, u_dpr);
  vec2 wc = floor(fc * .9);
  th0 += step(mod(wc.x + 3. * wc.y, 5.), .5) * 1.5708 * wv2;
  float fib = mix(.6, vn(vec2(dot(fc, vec2(cos(th0), sin(th0))) * .05, dot(fc, vec2(-sin(th0), cos(th0))) * .85 + u_seed)), .35 + .5 * wv2);
#else
  float fib = .6;
#endif
  vec3 T = vec3(cos(th0), sin(th0), 0.); T = normalize(T - N * dot(T, N));
  // the studio: a long softbox strip above the table (fixed) and the hand-held softbox at the pointer. Both are far
  // enough away to light by direction, so every fold whose flank turns toward a light carries a ribbon of it.
  vec2 r = N.xy / N.z;
  vec3 L3 = vec3(u_lt.xy - q, .9 * S); float ld = length(L3); vec3 L = L3 / ld;
  vec3 Hp = normalize(L + vec3(0., 0., 1.)); vec2 rp = Hp.xy / Hp.z;
  vec2 dk = (r - vec2(.06 * (u_lt.x / W - .5), -KEYY)) / vec2(KSX, KSY);
  float key = exp(-dot(dk, dk)), halo = exp(-dot(dk, dk) * .09);
  vec2 dpp = (r - rp) / PSZ;
  float box = exp(-dot(dpp, dpp)) / (1. + pow(ld / (1.6 * S), 2.));
  float tH = dot(T, Hp), kk = pow(sqrt(max(0., 1. - tH * tH)), 70.);
  float diff = clamp(.6 - .9 * r.y, 0., 1.);
  float sl = length(r);
  float sparkle = 1. + FIBR * (fib - .5) + KKW * kk * fib * smoothstep(.05, .3, sl);
  // satin: the cloth's own body (dark, warm, lit on the flanks that face the softbox strip) gives every fold its volume;
  // a broad bronze sheen, the champagne gleam and a hot cream core ride on top (the falloff warms as it fades)
  float ao = mix(.5, 1., smoothstep(-.75, .45, h));
  float body = clamp(BOFF - BSL * (r.y + .04 * r.x), 0., 1.);
  vec3 cloth = mix(vec3(.016, .016, .018), BODY * BODYT, body * body) * ao;
  vec2 dkb = dk * vec2(.5, BRW), dkc = dk * vec2(CKX, CKY);
  float broad = exp(-dot(dkb, dkb)), core = exp(-dot(dkc, dkc));
  float I = KEYW * key * sparkle + PTRW * box * sparkle;
  vec3 spec = vec3(.50, .37, .25) * (BRD * broad * ao + HALO * halo)
            + u_champ * I
            + vec3(1., .96, .9) * CORE * (core * sparkle + .6 * box * box)
            + u_champ * WIDE * exp(-dot(r - rp, r - rp) * 3.);
  // a dim silver rim from low left: the flanks turned away from the key catch a second, cooler ribbon
  vec2 dkr = (r - vec2(-.2, .3)) / RIMW;
  spec += vec3(.60, .60, .62) * RIM * exp(-dot(dkr, dkr)) * sparkle * ao;
#ifdef FILLW
  // a tall fill strip at the side: the folds that turn away from the key still carry a long ribbon
  vec2 dkf = (r - vec2(FILLX, -.04)) / vec2(FILLS, .55);
  spec += mix(u_champ, vec3(.85, .86, .9), FILLC) * FILLW * exp(-dot(dkf, dkf)) * sparkle * ao;
#endif
#ifdef SWEEP
  // the stage's slow light: a broad soft band of studio light drifts across the header (one pass every 4 min, eased
  // at both ends), so the flanks of every fold it crosses warm up in turn and the whole band reads lit, not just the
  // crests. It lights the cloth by its fold slope (flanks facing up-left), never as a flat wash.
  if (u_hero.z > 1.) {
    float sx = (q.x - u_hero.x) / max(u_hero.z, 1.) - .35 * (q.y - u_hero.y) / max(u_hero.z, 1.);
    float sp = fract(u_time / 240. + .2), sc = mix(-.35, 1.35, sp * sp * (3. - 2. * sp));
    float sd = (sx - sc) / .45, swp = exp(-sd * sd);
    float face = smoothstep(-.35, .55, -(r.y * .8 + r.x * .35)) * ao;
    spec += (vec3(.50, .37, .25) * .9 + u_champ * .35) * SWEEP * swp * face * (.75 + .25 * fib);
    spec += u_champ * .25 * SWEEP * swp * key * sparkle;
  }
#endif
  // the Unveiling's crest: a sharp highlight races along the travelling fold
  spec += u_champ * crest * (.8 + .4 * fib) * 1.25;

  vec3 col = u_base + cloth + spec;
#ifdef RIBL
  if (ribOn > .5) {
    float tw = ribAl * .0068 + u_time * TWS + 1.9, ct = cos(tw), stw = sin(tw);
    float hw = 21. * (.32 + .68 * abs(ct));
    float u = ribD / hw;
    float inR = smoothstep(-30., 4., -sdR(q, u_hero, 16.));
    float a = (1. - smoothstep(1. - 1.6 / hw, 1. + .6 / hw, abs(u))) * inR;
    // its shadow on the cloth, below and to the right
    float so = max(abs(ribD - 10.) - hw * .7, 0.);
    col *= 1. - .55 * exp(-so * so / 160.) * inR * (1. - a);
    // across the band the satin curves, so a crisp streak of light rides across it as it twists
    // the studio light follows the pointer, so its gleam slides across the ribbon
    // (the offset is squashed so the streak wanders across the band but never leaves it: the ribbon always holds a light)
    float ox = stw * .85 - .45 * ribL, n = u * .5 + .4 * ox / sqrt(1. + ox * ox);
    float streak = exp(-n * n / .018), sheen = exp(-n * n / .35);
    float edge = exp(-(1. - abs(u)) * (1. - abs(u)) / .012);
    float wv = .8 + .4 * vn(vec2(ribAl * .9, u * 6.) + u_seed);
    vec3 rb = vec3(.07, .062, .055) * (.7 + .3 * abs(ct))
            + vec3(.50, .37, .25) * .22 * sheen
            + u_champ * (.95 * streak * wv + .16 * edge)
            + vec3(1., .96, .9) * .7 * streak * streak * streak;
    col = mix(col, u_base + rb, a);
  }
#endif
  // ahead of the fold the heavy cloth lies matte and dark; just behind its crest a deep shadow
  col = mix(col, u_base * (.62 + .25 * smoothstep(0., 600., q.x - u_hero.x)) + cloth * .35 + u_champ * crest * 1.2, covered);
  col *= 1. - .55 * trail;
  col += u_champ * .02 * u_lt.z * exp(-dot(s - lp, s - lp) * 30.);

  // contact shadow beneath each surface (wider and softer under a lifted card)
  if (e > 0.) { float fall = 10. + 14. * lift; float occ = mix(.18 + .34 * lift, 1., 1. - exp(-max(e - 1.5, 0.) / fall)); col *= occ; }

  // zones
  float inHero = u_hero.z > 1. ? 1. - smoothstep(-14., 2., sdR(q, u_hero, 16.)) : 0.;
  float inSide = u_side.z > 1. ? step(sdR(q, u_side, 0.), 0.) : 0.;
  // the band under the top bar's dark glass is a stage too (the glass passes 28 %)
  float inMast = u_mast.z > 1. ? 1. - smoothstep(-6., 4., sdR(q, u_mast, 0.)) : 0.;
  vec3 art = col - u_base;
  // gutters: never brighter than #5A4E42 raw (the page veil takes it to about #433A32)
  vec3 gut = (capTo(max(art, 0.) * GUTG, vec3(.135, .122, .108) - u_base) + min(art, 0.)) * smoothstep(-3., 1., dm);
  // the stage (the dashboard header): crests up to 70 % champagne, tone-mapped so they never clip
  vec3 st = capTo(max(art, 0.) * SG, STCAP) + min(art, 0.);
  // the header pads: pressed plinths, the art is 0 under every figure (deeper at the moment's climax)
  // (exact at the plinth's edge, the smooth field farther out, so no seam runs down from the gap between two)
  float dpm = dp - smoothstep(4., 30., dp) * (dp - dps);
  float m = smoothstep(PADF0, PADF1, dpm); m *= m * (3. - 2. * m);
  // under the figures the cloth still runs, pressed and dim (capped so every text keeps AA)
  vec3 stu = capTo(max(art, 0.) * UTK, UTC) + min(art, 0.) * .5;
  st = mix(stu, st, m); st -= u_base * (1. - m) * .25 * u_m.w;
#ifdef PADSH
  // the pressed edge: a soft contact shadow just outside every plinth
  if (dp > 0.) st -= (st + u_base * .7) * PADSH * exp(-dpm / 9.);
#endif
  // the sidebar: a darker weave under the labels, full sheen in the free cloth below them
  float navCap = (u_navr.z > 1. && step(sdR(q, u_navr, 0.), 0.) > .5) || (u_acct.z > 1. && sdR(q, u_acct, 0.) < 6.) ? 1. : 0.;
  float brandCap = u_brand.z > 1. ? step(sdR(q, u_brand, 0.), 0.) : 0.;
  vec3 sideCap = mix(mix(vec3(.353, .306, .259), vec3(.180, .161, .141), brandCap), vec3(.150, .137, .125), navCap) - u_base;
  vec3 sd = capTo(max(art * mix(1., SIDG, navCap), 0.), sideCap) + min(art, 0.) * .6;
  vec3 mst = capTo(max(art, 0.) * SG, u_champ * .42) + min(art, 0.);
  vec3 outc = mix(mix(gut, mst, inMast), st, inHero);
  outc = mix(outc, sd, inSide);
  if (u_ptr.z > .01 && inSide > .5) { float tx = q.x - (u_side.x + u_side.z - 7.75), ty = q.y - u_ptr.y;
    outc += vec3(1., .48, .24) * u_ptr.z * (.5 * exp(-tx * tx / 9.) + .12 * exp(-tx * tx / 160.)) * exp(-ty * ty / 2800.); }
  gl_FragColor = vec4(max(u_base + outc, 0.) + dither(), 1.);
}`;

export const __silk = { SILK, HERODEF, N_CARDS, N_PADS };   // test hook (the shader, for the tuning page)
let cache = null;

export default function obsidian() {
  if (cache) return cache;
  const K = "obsidian", H = `html[data-theme="${K}"]`;
  // palette: monochrome black and champagne; the ember is the only warm
  const PAGE = "#08080A", SIDE = "#070708", SURF = "#111114", RAISED = "#17171B", HI = "#1E1E23", FLOAT = "#141417";
  const CHAMP = "#E8D9BF", EMBER = "#FF7A3D", EMBER2 = "#FF9460", ON = "#FFFFFF";
  const TEXT = "#F2EEE8", SOFT = "#CFC8BE", MUTED = "#A39C92", DIM = "#8F887E";
  const C = (a) => `rgba(232,217,191,${a})`, W = (a) => `rgba(255,255,255,${a})`, E = (a) => `rgba(255,122,61,${a})`;
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;

  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const BADGES = `${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`;
  const MONA = "'Mona Sans','Inter',system-ui,sans-serif";
  const SHADOW = `inset 0 1px 0 ${W(.05)}, 0 0 0 1px var(--edge, ${W(.07)})`;

  cache = {
    key: K, name: "Obsidian Silk", mode: "dark", group: "2.0",
    blurb: "Black silk under a studio light; the cards rest on the cloth. The ember thread's length is the share of DF released.",
    swatch: { side: SIDE, page: PAGE, hero: "#0B0B0D", accent: EMBER, line: CHAMP },
    fonts: [font("Mona Sans", "v2/obsidian-mona.woff2", "200 900"), font("Geist Mono", "geist-mono.woff2", "100 900")],
    font: { display: MONA, body: MONA, mono: "'Geist Mono','JetBrains Mono',monospace" },
    type: {
      display: { fontWeight: 640, letterSpacing: "-0.02em", fontStretch: "112%" },
      h1: { fontWeight: 600, letterSpacing: "-0.015em", fontStretch: "106%" }, h2: { fontWeight: 600, letterSpacing: "-0.015em", fontStretch: "106%" },
      h3: { fontWeight: 600, fontStretch: "104%" },
      // proportional lining figures: Mona Sans' tabular set swaps in a slab 1 and a slashed 0, which made CPI / SPI look
      // like a different (monospace) face beside Total CAPEX
      metricXL: { fontFamily: MONA, fontWeight: 560, letterSpacing: "-0.02em", fontStretch: "100%", fontVariantNumeric: "proportional-nums lining-nums" },
      metric: { fontFamily: MONA, fontWeight: 560, letterSpacing: "-0.02em", fontStretch: "100%", fontVariantNumeric: "proportional-nums lining-nums" },
      metricSm: { fontFamily: MONA, fontWeight: 560, fontStretch: "100%", fontVariantNumeric: "proportional-nums lining-nums" },
      label: { fontFamily: MONA, fontWeight: 620, fontSize: 10.5, letterSpacing: "0.08em", fontStretch: "86%" },
      mono: { fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 6, md: 9, lg: 12, xl: 16 },
    brand: { blue: EMBER, blueBright: EMBER2, gold: CHAMP, goldDeep: "#B9A98C", blueText: EMBER2, goldText: CHAMP, navy: "#1E1E23", navyDeep: "#111114" },
    data: { positive: "#4FD1A5", info: "#7CA8FF", warning: "#F5B54A", danger: "#FF5F6D", neutral: "#9A948C", violet: "#B08CFF", cyan: "#5CCFE6" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: "#D9D3CA", sidebarFgSoft: "#9A938A", sidebarFgOn: ON, sidebarName: TEXT,
      sidebarBorder: W(.07), sidebarHover: C(.05), sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(8,8,10,0.68)",
      border: W(.07), borderStrong: W(.14), borderAccent: C(.40),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#1A0E06",
      inputBg: "#0D0D10", inputBorder: W(.11), inputFocus: EMBER,
      rowAlt: "transparent", rowHover: RAISED, rowActive: HI,
      shadowSm: `inset 0 1px 0 ${W(.05)}`,
      shadow: SHADOW,
      shadowLg: `${SHADOW}, 0 24px 48px -24px rgba(0,0,0,.85)`,
      glowSoft: (c) => `0 0 0 1px ${c}73, inset 0 1px 0 ${W(.06)}`,
      glowRingHover: () => `0 0 0 1px ${EMBER}, 0 0 0 4px ${EMBER}26, inset 0 1px 0 ${W(.08)}`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "40",
      goldText: CHAMP, cursorLight: C(.04), cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(11,11,13,0.62)", heroBorder: W(.08),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: "transparent", heroAccent: ON,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: EMBER, blueBright: EMBER2, gold: CHAMP,
    },
    css: chrome2(K, {
      tip: FLOAT, navActive: `linear-gradient(90deg, ${C(.10)}, ${C(.03)} 70%, transparent)`, navShadow: `inset 0 1px 0 ${C(.10)}, inset 0 0 0 1px ${C(.10)}`, navOn: ON,
      rail: EMBER, railGlow: `0 0 8px ${E(.55)}`, tile: "transparent", icon: ON, hoverIcon: TEXT, hoverTile: "transparent",
      tabOn: ON, tabArt: `background: linear-gradient(180deg, #121215, ${SIDE} 70%);`,
    }) + livingCss(K, { see: { shell: "transparent", page: "rgba(8,8,10,.64)" }, tilt: false }) + enterCss(K, { rise: 12, ms: 700, step: 50, ease: EASE }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${E(.35)}; color: ${ON}; }
${H} { --ignite: 0; --edge: ${W(.07)}; }

/* ── the canvas draws the sidebar and the header while it is live ── */
${LIVE} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${LIVE} [data-sidebar] { background: ${SIDE} !important; } }
${LIVE} [data-tour="hero"] { background: rgba(8,8,10,.10) !important; }
${LIVE} [data-tour="projects-hero"] { background-color: rgba(8,8,10,.12) !important; }
${LIVE} div:has(> [data-tour="detail-hero"]) { background: rgba(8,8,10,.12) !important; }

/* ── sidebar: the unlit filament, the ember thread and its bead ── */
${H} [data-sidebar]::before { background:
  linear-gradient(180deg, transparent, rgba(255,140,90,.10) 12%, rgba(255,140,90,.10)) calc(100% - 7px) 0 / 1.5px 100% no-repeat,
  linear-gradient(90deg, transparent, ${W(.05)}) right / 1px 100% no-repeat; }
${H} [data-sidebar]::after { inset: auto 4px 0 auto; width: 9px; height: calc(var(--ignite) * 100%); z-index: 0; will-change: auto;
  background:
    radial-gradient(4.5px 5px at 50% 50%, #FFE3D0, ${E(.8)} 45%, transparent 75%) 50% 110% / 9px 12px no-repeat,
    linear-gradient(0deg, ${EMBER}, ${EMBER2}) center / 1.5px 100% no-repeat,
    linear-gradient(0deg, ${E(.30)}, ${E(.12)}) center / 6px 100% no-repeat;
  -webkit-mask: linear-gradient(0deg, #000 calc(100% - 18px), transparent); mask: linear-gradient(0deg, #000 calc(100% - 18px), transparent);
  transition: height 1.2s ${EASE}; animation: silkBead 9s linear 3s infinite; }
@keyframes silkBead { 0% { background-position: 50% 108%, center, center } 13% { background-position: 50% -8%, center, center } 13.01%, 100% { background-position: 50% 108%, center, center } }
${H}[data-silk-quick] [data-sidebar]::after { transition-duration: .5s; }
${H} [data-sidebar] [data-nav] { transition: background .24s ${EASE}, color .24s ${EASE} !important; }
${H} [data-sidebar] [data-nav] > div { transition: transform .24s ${EASE}; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${C(.06)}, transparent 80%) !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { transform: translateX(2px); }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 2px 2px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${C(.22)} !important; color: ${SOFT} !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: ${EMBER} !important; color: #1A0E06 !important; box-shadow: 0 0 0 2px ${SIDE}, 0 0 14px ${E(.35)} !important; font-family: ${MONA} !important; }
${BADGES} { background: ${EMBER} !important; color: #1A0E06 !important; box-shadow: none !important; }
${H} [data-nav="upd"] > div ~ span[style*="min-width"] { color: #FFFFFF !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${EMBER}, ${CHAMP}) !important; }
${H} [data-role-label] { color: ${CHAMP} !important; background: ${C(.08)} !important; box-shadow: inset 0 0 0 1px ${C(.18)}; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${EMBER} !important; color: #1A0E06 !important; box-shadow: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${SURF} !important; color: ${SOFT} !important; }
${H} [data-tour="account-tools"] > div { background-color: rgba(7,7,8,.55); }

/* ── phone tab bar: satin, with the ember thread along its top edge lit to the share released ── */
${H} #pmo-bottom-tabs::before { background:
  linear-gradient(115deg, transparent 20%, ${C(.07)} 38%, transparent 52%, ${C(.05)} 70%, transparent 84%) 0 0 / 200% 100%,
  linear-gradient(180deg, #141417, ${SIDE} 75%); animation: silkTab 14s ${EASE} infinite alternate; }
@keyframes silkTab { from { transform: translateX(0) } to { transform: translateX(-12%) } }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 7px; width: calc(var(--ignite) * 100%); pointer-events: none; z-index: 1;
  background:
    radial-gradient(5px 3.5px at 50% 20%, #FFE3D0, ${E(.8)} 45%, transparent 75%) -12px 0 / 12px 7px no-repeat,
    linear-gradient(90deg, ${EMBER}, ${EMBER2}) 0 0 / 100% 1.5px no-repeat,
    linear-gradient(180deg, ${E(.32)}, transparent) 0 0 / 100% 7px no-repeat;
  -webkit-mask: linear-gradient(90deg, #000 calc(100% - 16px), transparent); mask: linear-gradient(90deg, #000 calc(100% - 16px), transparent);
  transition: width 1.2s ${EASE}; animation: silkTabBead 12s linear 2s infinite; }
@keyframes silkTabBead { 0% { background-position: -12px 0, 0 0, 0 0 } 14% { background-position: calc(100% + 12px) 0, 0 0, 0 0 } 14.01%, 100% { background-position: -12px 0, 0 0, 0 0 } }
${H} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${C(.10)}, transparent 70%) !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${EMBER} !important; box-shadow: 0 0 6px ${E(.6)} !important; }
/* the drawer's scrim: no blur over the live canvas */
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(4,4,5,.74) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass, one hairline that catches the light at its left end ── */
${H} [data-topbar] { border-bottom-color: ${W(.06)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, ${C(.45)}, transparent 45%); }
${H} [data-tour="page-title"] { font-weight: 600 !important; letter-spacing: -0.015em !important; font-stretch: 106%; }
${H} [data-pt="toolbar"] { background: rgba(8,8,10,.86) !important; }

/* ── the dashboard header: the stage. Silk fills the band, gathered around four pressed pads ── */
${H} [data-tour="hero"] { padding-bottom: 64px !important; border-color: ${W(.09)} !important; box-shadow: inset 0 1px 0 ${C(.12)}, 0 30px 60px -40px rgba(0,0,0,.9) !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { font-weight: 640 !important; font-stretch: 112%; letter-spacing: -0.02em; }
${H} .pmo-verdict::before { animation: none; opacity: .22; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.4s ease-in-out infinite; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
/* the climax of the Unveiling: one 400 ms light sweep across Total CAPEX, then CPI and SPI (figures stay solid) */
${H}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2) { --c: #FFFFFF; }
${H}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${H}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { --c: ${TEXT}; }
${H}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2), ${H}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${H}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  background: linear-gradient(100deg, var(--c) 0 40%, #FFE9C4 46%, #FFFFFF 50%, #FFE9C4 54%, var(--c) 60% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text;
  text-shadow: 0 0 18px ${C(.0)}; }
${H}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: silkSweep .4s linear both; }
${H}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { color: transparent !important; animation: silkSweep .4s linear .12s both; }
${H}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { color: transparent !important; animation: silkSweep .4s linear .24s both; }
${H}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${MUTED}; }
@keyframes silkSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── Projects strip and project header: dark glass over the pressed silk ── */
${H} [data-tour="projects-hero"] { background-color: rgba(11,11,13,.62) !important; background-image: linear-gradient(180deg, ${C(.04)}, transparent 60%) !important; box-shadow: inset 0 1px 0 ${C(.10)}, inset 0 -1px 0 ${W(.05)} !important; }
${H} [data-tour="projects-hero"]::before { background: none; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${H} [data-tour="projects-hero"], ${PHDR} { position: relative; isolation: isolate; }
${PHDR} { background: rgba(11,11,13,.62) !important; }
${PHDR}::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; z-index: 0; pointer-events: none; background: linear-gradient(90deg, ${C(.05)}, ${C(.28)} 30%, ${C(.05)}); }
${PHDR} > *:not(.pmo-drift) { position: relative; }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.015em !important; font-stretch: 106%; position: relative; }
${H} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -9px; width: 64px; height: 2px; border-radius: 1px; background: linear-gradient(90deg, ${EMBER}, ${E(0)}); box-shadow: 0 0 8px ${E(.45)};
  transform-origin: left; animation: silkUnder .9s ${EASE} .2s both; }
@keyframes silkUnder { from { transform: scaleX(0) } to { transform: scaleX(1) } }

/* ── surfaces: solid black satin tiles resting on the cloth ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 16px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(136px, 100%), 1fr)) !important; }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${CARDS} { background-image: linear-gradient(180deg, ${W(.035)}, transparent 42%) !important; background-color: ${SURF} !important; transform: none !important; transition: box-shadow .4s ${EASE}, border-color .4s ${EASE} !important; }
${H} .pmo-near::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 1;
  background: linear-gradient(115deg, transparent 32%, ${C(.07)} 48%, transparent 62%) calc(62% - var(--spot-x, 90px) * .35) 0 / 260% 100% no-repeat;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: opacity .4s ${EASE}; }
${H} .pmo-near[data-spot]::after, ${H} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${H} [data-tour="health-cards"] > div > div[data-spot]::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0;
  background: radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${C(.07)}, transparent 65%); }
${H} .pmo-near > div[style*="height: 2px"][style*="top: 0px"] { height: 10px !important; border-radius: 11px 11px 0 0; transition: filter .4s ${EASE};
  -webkit-mask: linear-gradient(#000 0 2px, transparent 2px); mask: linear-gradient(#000 0 2px, transparent 2px); }
${H} .pmo-near[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { filter: brightness(1.35) saturate(.7); }
${H} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .035em !important; font-stretch: 75%; }
${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 26px !important; height: 26px !important; }
${H} [data-kpi] > div > div[style*="color: rgb(255, 122, 61)"] { color: ${TEXT} !important; }
${H} .pmo-near[style*="0px 0px 0px 4px"]::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; z-index: 1; background: none; box-shadow: inset 0 0 0 1px ${EMBER}; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: ${HI} !important; border-color: ${W(.12)} !important; z-index: 2; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
${H} .raci-card { background: linear-gradient(180deg, ${W(.035)}, transparent 45%), ${SURF} !important; }
${H} .raci-card .raci-amb { background: radial-gradient(circle, ${C(.06)}, transparent 70%) !important; }
${H} [style*="rgb(17, 17, 20), rgb(30, 30, 35))"] { background: linear-gradient(115deg, #141417, #0E0E11) !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${C(.30)} !important; box-shadow: 0 24px 48px -20px rgba(0,0,0,.9) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} button:active { scale: .975; }
${H}[data-calm] button:active { scale: none; }
/* loose text in the gutters sits on a feathered scrim plate */
${H} button[style*="background: transparent"]:not([data-sidebar] button):not(#pmo-bottom-tabs button):not([data-tour="tab-strip"] button) { background-color: rgba(8,8,10,.86) !important; }
${H} [data-tour="tab-strip"] { background: radial-gradient(120% 140% at 30% 50%, rgba(8,8,10,.86) 55%, rgba(8,8,10,.55) 80%, transparent); border-radius: 12px; }

/* ── tab strip: a 2 px ember thread with a bead travelling along it ── */
${H} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(90deg, ${E(.6)}, ${EMBER} 30%, ${EMBER2} 70%, ${E(.6)}) !important; box-shadow: 0 0 8px ${E(.5)} !important; height: 2px !important; border-radius: 1px !important;
  transition-timing-function: ${EASE} !important; transition-duration: .8s !important; overflow: visible; }
${H} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; top: -2px; left: 0; right: 0; height: 6px;
  background: radial-gradient(7px 3px at 50% 50%, #FFF0E4, ${E(.7)} 55%, transparent) center / 16px 6px no-repeat; animation: silkTabRun 7s ease-in-out infinite; }
@keyframes silkTabRun { 0% { transform: translateX(-50%); opacity: 0 } 12% { opacity: 1 } 44% { opacity: 1 } 56%, 100% { transform: translateX(50%); opacity: 0 } }
${H} [data-tour="tab-strip"] button[data-tab] { transition: color .3s ${EASE}, background .3s ${EASE} !important; }
${H} [data-tour="tab-strip"] button[data-tab][style*="rgba(255, 122, 61, 0.08)"] { background: linear-gradient(${C(.06)}, transparent) !important; }

/* ── projects register: a header plate with a champagne hairline, satin row sheen, ember edge ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} table thead th { background: #0D0D10 !important; color: ${MUTED} !important; font-family: ${MONA} !important; font-stretch: 88%; font-weight: 620 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 ${C(.24)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${W(.055)} !important; }
${H} table tbody tr > td { background-image: linear-gradient(180deg, ${C(.055)}, ${C(.015)} 50%, transparent 50%); background-size: 100% 200%; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-position .5s ${EASE}, background-color .3s ${EASE} !important; }
${H} table tbody tr:hover > td { background-position: 0 0; background-color: ${RAISED} !important; }
${H} table tbody tr > td:first-child { position: relative; }
${H} table tbody tr:not([data-pcr]):not([data-closed]) > td:first-child::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 2px; background: ${EMBER}; box-shadow: 0 0 8px ${E(.5)};
  transform: scaleY(0); transform-origin: top; transition: transform .5s ${EASE}; pointer-events: none; }
${H} table tbody tr:hover > td:first-child::before { transform: scaleY(1); }
${H} table td[style*="monospace"], ${H} table td code, ${H} table td [style*="monospace"] { color: ${SOFT} !important; }
${H} table span[style*="background: rgb(255, 122, 61)"] { background: ${CHAMP} !important; opacity: .45 !important; }

/* ── charts: glowing strokes, lines draw then areas settle, a still champagne pearl at the end ── */
${H} .recharts-cartesian-grid line { stroke: ${W(.05)} !important; stroke-dasharray: 2 6; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 1.9px; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 5px color-mix(in srgb, currentColor 45%, transparent)); }
${H} .recharts-area-curve[stroke="${"#4FD1A5"}"], ${H} .recharts-line-curve[stroke="${"#4FD1A5"}"] { filter: drop-shadow(0 0 5px rgba(79,209,165,.45)); }
${H} #pmoActualFill stop:first-child { stop-opacity: .30; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .14; }
${H} .recharts-bar-rectangle path { stroke: ${C(.0)}; }
${H} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 ${C(.35)}); }
${H} .recharts-sector { stroke: ${SURF} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${C(.05)} !important; stroke: ${C(.16)}; }
${H} .recharts-reference-line line { stroke: ${CHAMP} !important; stroke-dasharray: 4 4; stroke-opacity: .55; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${CHAMP} !important; stroke: #FFFFFF !important; filter: drop-shadow(0 1px 2px rgba(0,0,0,.8)); }
${H}[data-enter] .recharts-area-area { animation: silkSettle .8s ${EASE} .5s backwards; }
@keyframes silkSettle { from { clip-path: inset(0 0 100% 0) } to { clip-path: inset(0 0 0 0) } }
${H} path.silk-glint { fill: none !important; stroke: #FFF2DA; stroke-width: 2.2px; stroke-linecap: round; pointer-events: none; stroke-dasharray: 46 6000; stroke-dashoffset: 46;
  filter: drop-shadow(0 0 4px ${C(.9)}); animation: silkGlint 12s ${EASE} 2.5s infinite; }
@keyframes silkGlint { 0% { stroke-dashoffset: 46; opacity: 0 } 3% { opacity: 1 } 40% { opacity: 1 } 46% { stroke-dashoffset: calc(-1 * var(--len, 1400px)); opacity: 0 } 100% { stroke-dashoffset: calc(-1 * var(--len, 1400px)); opacity: 0 } }

/* primary buttons are ember: their text is ink */
${H} button[style*="background: rgb(255, 122, 61)"], ${H} button[style*="background: rgb(255, 148, 96)"], ${H} a[style*="background: rgb(255, 122, 61)"] { color: #1A0E06 !important; }

/* ── legibility: hints, row actions, badges and initials keep AA at rest ── */
${H} .pmo-near > div[style*="opacity: 0.55"], ${H} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; color: ${MUTED} !important; }
${H} .pmo-near > div[style*="opacity: 1"][style*="color: rgb(143, 136, 126)"], ${H} .pmo-near button[data-opens][style*="opacity: 1"] { color: ${CHAMP} !important; }
${H} td > div[style*="opacity: 0.4"] { opacity: .86 !important; }
/* the Updates thread is open cloth (no surface): its dim hints read in muted with a dark halo over the folds */
${H} [data-tour="updates-thread"] div[style*="color: rgb(143, 136, 126)"] { color: ${MUTED} !important; text-shadow: 0 0 6px rgba(8,8,10,.95), 0 0 14px rgba(8,8,10,.8); }
${H} span[style*="background: rgb(255, 95, 109)"][style*="color: rgb(255, 255, 255)"] { background: linear-gradient(180deg, #D0313F, #B5222F) !important; text-shadow: 0 1px 0 rgba(60,0,8,.35); }
${H} .past-dot { animation: silkDot 2.6s ease-in-out infinite !important; }
@keyframes silkDot { 0%, 100% { box-shadow: 0 0 0 0 ${C(0)}, 0 2px 8px -1px ${C(.5)} } 50% { box-shadow: 0 0 0 4px ${C(.16)}, 0 2px 10px -1px ${C(.7)} } }
${H} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: linear-gradient(135deg, #F3E9D6, #B9A98C) !important; color: #1A1206 !important; box-shadow: inset 0 1px 0 ${W(.5)}, 0 0 0 1px ${C(.3)}; }
${H}[data-calm] .past-dot { animation: none !important; }

/* ── reduced motion: the still frame (thread lit to the share, no bead, no sweep) ── */
${H}[data-calm] [data-sidebar]::after, ${H}[data-calm] #pmo-bottom-tabs::after { animation: none !important; transition: none !important; background-position: 50% 120%, center, center; }
${H}[data-calm] #pmo-bottom-tabs::after { background-position: -20px 0, 0 0, 0 0; }
${H}[data-calm] [data-tour="tab-strip"] > div:last-child::after, ${H}[data-calm] path.silk-glint { display: none; }
${H}[data-calm] #pmo-bottom-tabs::before { animation: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 116px !important; padding-bottom: 20px !important; }
  /* narrow cards: long labels take a third line rather than an ellipsis */
  ${H} .pmo-near div[title][style*="line-clamp"] { -webkit-line-clamp: 3 !important; letter-spacing: .02em !important; }
}
`,
    live(o) {
      pointer(o);
      alive(o, { see: PAGE, tiltMax: 3 });
      world(o, { PAGE, CHAMP });
    },
  };
  return cache;
}

const STRIPS = '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
// ── the world: measurement, data, clocks, the moment ─────────────────────────────────────────────────────────────────
function world(o, { PAGE, CHAMP }) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  // fold travel speed: heavy, slow satin on a computer; a touch quicker on a phone, whose header shows less cloth
  // (the desktop clock starts 22 s in, where the folds are already moving through the band: the first minute is as
  // alive as the rest, never a lull and never a rush)
  const PK = coarse ? .9 : .47, PH0 = coarse ? 0 : 22;
  const Z = [0, 0, 0, 0];
  const S = {
    cards: [], pads: [], side: Z, mast: Z, navr: Z, acct: Z, brand: Z, hero: null,
    st: new Map(), lastF: -1, vals: null,
    lift: { el: null, a: 0, v: 0, rect: Z, rec: null }, swell: { t0: -1e9, x: 0, y: 0 },
    ptr: { x: -1, y: -1, side: 0, sideT: 0, e: 0 },
    light: { x: innerWidth * .62, y: innerHeight * .2, tx: innerWidth * .62, ty: innerHeight * .2, moved: 0, touch: 0, tt: -1e9 },
    vel: 0, share: .5, shareT: .5, igniteCss: -1,
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 },
  };
  const KEY = "pmo-v2-moment-obsidian";
  let done = false; try { done = !!sessionStorage.getItem(KEY); } catch {}
  if (done || window.__PMO_SIM__) S.moment.state = "done";

  // ── data: the share of DF released ──
  const take = (d) => {
    if (!d) return;
    const v = d.releasedShare != null ? +d.releasedShare : (+d.df_recommended_total > 0 ? (+d.budget_consumed || 0) / +d.df_recommended_total : NaN);
    if (isFinite(v)) S.shareT = Math.max(0.02, Math.min(1, v));
    // the reduced-motion still frame and a finished moment take the new share at once (no frame loop runs then)
    if ((calm() || S.moment.state === "done") && Math.abs(S.shareT - S.igniteCss) > .01) { S.igniteCss = S.shareT; html.style.setProperty("--ignite", S.shareT.toFixed(3)); }
  };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__silk) {
      const tap = function (input, init) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__silk = true; window.fetch = tap;
    }
  } catch {}

  // ── measurement (layout reads only here; scheduled, never per frame) ──
  const SURFACES = ["rgb(17, 17, 20)", "rgb(23, 23, 27)", "rgb(30, 30, 35)", "rgb(13, 13, 16)", "rgb(20, 20, 23)"];
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"], [data-tour="projects-table"], [data-tour="tab-strip"]';
  let scCache = new WeakMap();
  const scrollerOf = (el) => {   // the nearest ancestor that scrolls vertically (read at scan time only)
    if (scCache.has(el)) return scCache.get(el);
    let sc = null;
    for (let e = el.parentElement; e && e !== DOC.body; e = e.parentElement) {
      const oy = getComputedStyle(e).overflowY; if ((oy === "auto" || oy === "scroll") && e.scrollHeight > e.clientHeight + 2) { sc = e; break; } }
    scCache.set(el, sc); return sc;
  };
  const stOf = (sc) => (sc ? (S.st.has(sc) ? S.st.get(sc) : sc.scrollTop) : 0);
  const rec = (el, r) => { const sc = scrollerOf(el); const st = sc ? sc.scrollTop : 0; if (sc) S.st.set(sc, st); return { el, x: r.left, y: r.top, w: r.width, h: r.height, sc, st0: st }; };
  const textBox = (el) => {   // tight box around the text inside a block (its own width may be stretched by flex)
    if (!el) return null;
    let l = 1e9, t = 1e9, rr = -1e9, b = -1e9;
    const tw = DOC.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rg = DOC.createRange(); let n;
    while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (!r.width) continue;
      l = Math.min(l, r.left); t = Math.min(t, r.top); rr = Math.max(rr, r.right); b = Math.max(b, r.bottom); }
    const dot = el.querySelector(".pmo-verdict-dot, [class*='dot']"); if (dot) { const r = dot.getBoundingClientRect(); if (r.width) { l = Math.min(l, r.left); } }
    return rr > l ? { left: l, top: t, width: rr - l, height: b - t } : null;
  };
  // the text inside a header, gathered into at most n boxes (nearby words and controls join)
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
    const t0 = now(); S.nScan = (S.nScan || 0) + 1;
    S.scanAt = t0;
    const vh = innerHeight, vw = innerWidth;
    const side = DOC.querySelector("[data-sidebar]");
    if (side) {
      const r = side.getBoundingClientRect();
      const visible = r.right > 4 && r.left < vw - 4 && r.width > 40;
      S.side = visible ? [r.left, r.top, r.width, r.height] : Z;
      const rows = side.querySelectorAll("[data-nav]"), nav = side.querySelector("nav");
      if (visible && rows.length && nav) {
        const nr = nav.getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
        const bottom = Math.min(nr.bottom, last.bottom + 10);
        S.navr = [r.left, nr.top - 4, r.width, bottom - nr.top + 4];
      } else S.navr = Z;
      const acct = side.querySelector('[data-tour="account-tools"]'), brand = side.querySelector('[data-tour="brand"]');
      const ar = acct && acct.getBoundingClientRect(), br = brand && brand.getBoundingClientRect();
      S.acct = visible && ar && ar.height ? [ar.left, ar.top, ar.width, ar.height] : Z;
      S.brand = visible && br && br.height ? [br.left, br.top, br.width, br.height] : Z;
    } else { S.side = S.navr = S.acct = S.brand = Z; }
    const top = DOC.querySelector("[data-topbar]"); const tr = top && top.getBoundingClientRect();
    S.mast = tr && tr.height && tr.width > 100 ? [tr.left, tr.top, tr.width, tr.height] : Z;
    // the stage: the dashboard header (its four figure blocks are the pads), else the Projects strip or the project
    // header (their text, gathered into at most four pads)
    S.hero = null; S.pads = [];
    const hero = DOC.querySelector('[data-tour="hero"]');
    const strip = DOC.querySelector('[data-tour="projects-hero"]'), ph = DOC.querySelector('[data-tour="detail-hero"]');
    const stageEl = hero || strip || (ph && ph.parentElement);
    if (stageEl) {
      const hr = stageEl.getBoundingClientRect();
      if (hr.height && hr.bottom > -40 && hr.top < vh + 40) {
        S.hero = rec(stageEl, hr);
        if (stageEl === hero) {
          const v = DOC.querySelector('[data-tour="hero"] .pmo-verdict'), vb = v && v.closest('[data-tour="hero"] > div');
          const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot = DOC.querySelector('[data-tour="hero-total"]');
          for (const b of [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot]) { const tb = textBox(b); if (tb) S.pads.push(rec(b, tb)); }
          // phones stack the four blocks: one column of plinths, all the width of the widest
          if (vw < 720 && S.pads.length > 1) {
            const L = Math.min(...S.pads.map((p) => p.x)), R = Math.max(...S.pads.map((p) => p.x + p.w));
            for (const p of S.pads) { p.x = L; p.w = R - L; }
          }
        } else for (const tb of clusters(stageEl, 4)) S.pads.push(rec(stageEl, tb));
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
      if (S.hero && (el === S.hero.el || S.hero.el.contains(el))) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 70 || r.height < 34) continue;
      if (r.bottom < -vh * .6 || r.top > vh * 1.6 || r.right < 0 || r.left > vw) continue;
      list.push(rec(el, r));
    }
    // drop surfaces nested in another surface, keep the 12 nearest the viewport
    const out = list.filter((a) => !list.some((b) => b !== a && b.el.contains(a.el)));
    out.sort((a, b) => dist(a) - dist(b));
    S.cards = out.slice(0, 12);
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
    for (const m of list) { if (m.addedNodes.length || m.removedNodes.length) { for (const n of m.addedNodes) if (n.nodeType === 1) { scanSoon(160); return; } for (const n of m.removedNodes) if (n.nodeType === 1) { scanSoon(160); return; } } }
  }).observe(DOC.body, { childList: true, subtree: true });
  addEventListener("resize", () => scanSoon(150), { passive: true });
  // scroll: only the offset is remembered (no layout); far scrolls bring other cards into the nearest twelve
  let lastScan = 0;
  DOC.addEventListener("scroll", (e) => {
    const t = e.target, el = t && t.nodeType === 1 ? t : null; if (!el) return;
    const prev = S.st.has(el) ? S.st.get(el) : el.scrollTop, y = el.scrollTop; S.st.set(el, y);
    S.vel = Math.max(-1, Math.min(1, S.vel + (y - prev) / 260));
    if (now() - lastScan > 700) { lastScan = now(); scanSoon(260); }
  }, { passive: true, capture: true });
  // page change: the swell drapes from the active nav item; entrances settle, then re-measure
  new MutationObserver((list) => {
    for (const m of list) if (m.target.getAttribute && m.target.getAttribute("aria-current") === "page") {
      const r = m.target.getBoundingClientRect(); S.swell = { t0: now(), x: r.left + r.width * .5, y: r.top + r.height * .5 };
      scanSoon(60); setTimeout(() => scanSoon(0), 1150); break;
    }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  // the lift: the card the engine spotlights (fine pointers) or a 450 ms long-press (phones)
  const TILTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  new MutationObserver(() => {
    const el = DOC.querySelector("[data-spot]"); const c = el && el.matches(TILTS) ? el : null;
    if (c !== S.lift.el) { S.lift.el = c; S.lift.rec = c ? (S.cards.find((k) => k.el === c) || null) : null; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["data-spot"] });
  if (coarse) {
    let lp = 0;
    addEventListener("touchstart", (e) => {
      const t = e.touches[0]; if (!t) return;
      S.light.tx = t.clientX; S.light.ty = t.clientY + innerHeight * .3; S.light.tt = now();
      const card = e.target && e.target.closest && e.target.closest(TILTS);
      clearTimeout(lp); if (card) lp = setTimeout(() => { S.lift.el = card; S.lift.rec = S.cards.find((k) => k.el === card) || null; }, 450);
    }, { passive: true });
    const up = () => { clearTimeout(lp); S.lift.el = null; S.lift.rec = null; };
    addEventListener("touchend", up, { passive: true }); addEventListener("touchcancel", up, { passive: true });
  } else {
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; S.light.tx = e.clientX; S.light.ty = e.clientY; S.light.moved = now();
      S.ptr.e = Math.min(1, S.ptr.e + Math.hypot(e.clientX - S.ptr.x, e.clientY - S.ptr.y) / 600); S.ptr.x = e.clientX; S.ptr.y = e.clientY; const sd = S.side; S.ptr.sideT = sd[2] > 1 && e.clientX >= sd[0] && e.clientX <= sd[0] + sd[2] ? 1 : 0; }, { passive: true });
    DOC.addEventListener("pointerleave", () => { S.ptr.sideT = 0; }, { passive: true });
  }

  // ── the moment: the Unveiling ──
  const resolve = () => { const M = S.moment; if (M.state !== "run") return; M.state = "stop"; M.stopAt = now(); M.from = momentP(); html.setAttribute("data-silk-quick", ""); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, resolve, { passive: true });
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const momentP = () => { const M = S.moment; if (M.state === "run") return Math.min(1, (now() - M.t0) / 3000); if (M.state === "stop") return Math.min(1, M.from + (1 - M.from) * (now() - M.stopAt) / 300); return M.state === "done" ? 1 : 0; };
  const finish = () => { const M = S.moment; if (M.state === "done") return; M.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} setTimeout(() => html.removeAttribute("data-silk-sweep"), 900); };

  // ── per frame: everything the shader reads, computed once a frame from cached rects (no layout) ──
  const cur = (c) => (c ? [c.x, c.y - (stOf(c.sc) - c.st0), c.w, c.h] : Z);
  let lastT = now();
  function frame() {
    const t = now(); if (t === S.lastF) return S.vals; const dt = Math.min(.1, (t - lastT) / 1000), dtR = Math.min(1, (t - lastT) / 1000); lastT = t; S.lastF = t;
    const still = calm();
    const sec = still ? 14 : (t - T0) / 1000;
    if (S.scanAt == null) scan();
    const hero = cur(S.hero);
    // the moment starts the first time the canvas is live while the header is on screen
    const M = S.moment;
    if (M.state === "wait") {
      if (still) M.state = "done";
      else if (html.getAttribute("data-living-app") === "gl" && hero[2] > 1 && S.hero && S.hero.el.matches('[data-tour="hero"]') && hero[1] < innerHeight && hero[1] + hero[3] > 0) { M.state = "run"; M.t0 = t; html.setAttribute("data-silk-moment", ""); }
    }
    const mp = momentP();
    if ((M.state === "run" || M.state === "stop") && mp >= 1) finish();
    if (M.state === "run" && !M.swept && t - M.t0 > 1650) { M.swept = true; html.setAttribute("data-silk-sweep", ""); }
    const onDash = !!(S.hero && S.hero.el.matches('[data-tour="hero"]'));
    const reveal = M.state === "wait" ? (onDash ? 0 : 1) : M.state === "done" ? 1 : ease(Math.min(1, mp / .533));
    const plinth = M.state === "done" ? (still ? 1 : 0) : Math.max(0, Math.min(1, (mp - .5) / .15)) * (1 - Math.max(0, (mp - .8) / .2));
    // the thread: ignites from the foot during 0.4-1.6 s of the moment, then follows the data (eased over 4 s)
    S.share += (S.shareT - S.share) * (still ? 1 : 1 - Math.exp(-dt / 1.3));
    // (set rarely: a custom property on the root restyles the whole page, so the 1.2 s climb is a CSS transition)
    let ign = S.shareT;
    if (M.state === "wait" || (M.state === "run" && t - M.t0 < 400)) ign = 0;
    if (Math.abs(ign - S.igniteCss) > .01) { S.igniteCss = ign; html.style.setProperty("--ignite", ign.toFixed(3)); }
    // the lift spring: overdamped (no overshoot), ~700 ms
    const L = S.lift, target = L.el && !still ? 1 : 0, w = 9, z = 1.15;
    L.v += (w * w * (target - L.a) - 2 * z * w * L.v) * dt; L.a += L.v * dt; if (L.a < .001 && !target) { L.a = 0; L.v = 0; }
    if (L.el && L.rec) L.rect = cur(L.rec); else if (!L.el && L.a === 0) L.rect = Z;
    // the light: glides after the pointer (slowly), drifts on its own at rest, follows a touch for 600 ms
    const G = S.light, idle = t - G.moved > 4000;
    let tx = G.tx, ty = G.ty;
    if (coarse) { const k = Math.max(0, 1 - (t - G.tt) / 600); tx = innerWidth * (.62 + .16 * Math.sin(sec * .05)) * (1 - k) + G.tx * k; ty = innerHeight * (.12 + .06 * Math.sin(sec * .06)) * (1 - k) + (G.ty - innerHeight * .3) * k; G.touch = k; }
    else if (idle) { const k = Math.min(1, (t - G.moved - 4000) / 9000), kk = k * k * (3 - 2 * k);   // the drift fades in, never lurches
    tx = G.tx + kk * innerWidth * .16 * Math.sin(sec * .07); ty = G.ty + kk * innerHeight * .07 * Math.sin(sec * .09 + 1); }
    if (still) { tx = innerWidth * .64; ty = innerHeight * .12; }
    const kL = still ? 1 : 1 - Math.exp(-dtR / (coarse ? .55 : .3)); G.x += (tx - G.x) * kL; G.y += (ty - G.y) * kL;
    S.vel *= Math.exp(-dt / .5);
    const sw = S.swell, age = (t - sw.t0) / 1000, amp = still || age > 1.4 ? 0 : Math.pow(1 - age / 1.4, 2);
    // the folds travel slowly (heavy satin); scrolling drags them along with a heavy lag (the cloth follows the page, then settles)
    S.sph = (S.sph || 0) + (still ? 0 : S.vel * dt * .09);
    const fs = (sec + PH0) * PK, ph = [(fs * .0042 + S.sph) % 1, (fs * .0069 + S.sph * .7) % 1, (fs * .0105 + S.sph * .4) % 1].map((x) => (x + 1) % 1);
    const P = S.ptr; P.side += (P.sideT - P.side) * (still ? 1 : 1 - Math.exp(-dt / .25)); P.e *= Math.exp(-dtR / .7);
    const bump = still ? 0 : coarse ? .8 * G.touch : P.e * (1 - P.side);
    S.vals = { ph, hero, ptr: [coarse ? G.tx : P.x, coarse ? G.ty - innerHeight * .3 : P.y, still ? 0 : P.side, bump], reveal, plinth, lift: L.a, sw: [sw.x, sw.y, Math.max(0, age), amp], lt: [G.x, G.y - (coarse ? 0 : innerHeight * .3), G.touch, Math.abs(S.vel)], drift: sec * .012 };
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  const uniforms = {
    u_base: rgb(PAGE), u_champ: rgb(CHAMP),
    u_ph: v("ph"),
    u_side: () => (frame(), S.side), u_navr: () => S.navr, u_acct: () => S.acct, u_brand: () => S.brand, u_mast: () => S.mast,
    u_hero: v("hero"),
    u_lift: () => frame() && S.lift.rect,
    u_m: () => { const f = frame(); return [f.reveal, f.lift, f.drift, f.plinth]; },
    u_sw: v("sw"), u_lt: v("lt"), u_ptr: v("ptr"),
  };
  for (let i = 0; i < N_CARDS; i++) uniforms["u_c" + i] = () => (frame(), cur(S.cards[i]));
  for (let i = 0; i < N_PADS; i++) uniforms["u_p" + i] = () => (frame(), cur(S.pads[i]));

  try { window.__pmoSilk = { vals: () => ({ ...frame(), side: S.side, navr: S.navr, acct: S.acct, brand: S.brand, cards: S.cards.map(cur), pads: S.pads.map(cur), moment: S.moment.state, share: S.share, nScan: S.nScan, scanMs: Math.round(S.scanMs) }) }; } catch {}
  // the app pass: the whole viewport at half resolution; the header gets its own sharper pass of the same cloth
  const isLive = (n) => { const a = html.getAttribute("data-living-" + n); return a === "gl" || a === "still"; };
  const heroLive = () => (S.hero && S.hero.el.matches('[data-tour="hero"]') ? isLive("hero") : isLive("strip"));
  const appL = layer({ where: "app", fragment: SILK(coarse), uniforms: { ...uniforms, u_org: () => [0, 0, innerWidth, innerHeight], u_skip: () => (heroLive() ? 1 : 0) },
    still: 14, fallback: PAGE, scale: coarse ? 0.4 : 0.45, budget: coarse ? 120000 : 900000 });
  layer({ where: "hero", fragment: SILK(coarse, true), uniforms: { ...uniforms, u_org: () => { const h = frame().hero; return [h[0] + 1, h[1] + 1, innerWidth, innerHeight]; }, u_skip: 0 },
    still: 14, scale: "device" });
  // the Projects strip and the project header get the same sharp pass (one host at a time: they live on different pages)
  layer({ where: STRIPS, name: "strip", fragment: SILK(coarse, true), uniforms: { ...uniforms, u_org: () => { const h = frame().hero; return [h[0], h[1], innerWidth, innerHeight]; }, u_skip: 0 },
    still: 14, scale: "device" });
  scanSoon(50);
  // phones: the canvas rests while the drawer is open over it
  S.onScan = () => { if (!coarse || !appL) return; const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } };
  // every embedded card's 1 px rim catches the studio light (twice a second, only when it changes visibly)
  const edgeTick = () => {
    if (DOC.hidden) return;
    const G = S.light, W = innerWidth, still = calm();
    for (const c of S.cards) {
      const r = cur(c), cx = r[0] + r[2] / 2, cy = r[1];
      const d = Math.hypot(cx - G.x, (cy - (G.y - innerHeight * .3)) * 1.4) / W;
      const a = still ? .12 : Math.max(0, Math.min(1, 1.15 - d * 1.6));
      const v = Math.round((.07 + .26 * a * a) * 100) / 100;
      if (c.edge !== v) { c.edge = v; c.el.style.setProperty("--edge", `rgba(232,217,191,${v})`); }
    }
  };
  setInterval(edgeTick, 500);
  // the champagne glint along the cumulative line (one short dash, every 12 s)
  if (!coarse) {
    let gT = 0;
    const glint = () => {
      gT = 0;
      for (const old of DOC.querySelectorAll("path.silk-glint")) if (!old.__src || !old.__src.isConnected) old.remove();
      const src = DOC.querySelector(".recharts-area-curve, .recharts-line-curve");
      if (!src || !src.getAttribute("d")) return;
      let g = src.parentNode.querySelector("path.silk-glint");
      if (!g) { g = DOC.createElementNS("http://www.w3.org/2000/svg", "path"); g.setAttribute("class", "silk-glint"); g.setAttribute("aria-hidden", "true"); src.parentNode.appendChild(g); g.__src = src; }
      if (g.getAttribute("d") !== src.getAttribute("d")) { g.setAttribute("d", src.getAttribute("d")); try { g.style.setProperty("--len", Math.round(src.getTotalLength()) + "px"); } catch {} }
    };
    new MutationObserver(() => { if (!gT) gT = setTimeout(glint, 900); }).observe(DOC.body, { childList: true, subtree: true });
  }
}
