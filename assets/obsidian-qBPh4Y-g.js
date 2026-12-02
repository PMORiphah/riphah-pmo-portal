import{a as Et,c as Mt,l as Ct,e as Lt,G as Pt,r as $t,b as gt}from"./kit2-jpf_4KWD.js";import{ad as Ht,ae as yt}from"./index-DqdIeZ5u.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const dt=12,lt=4,k="cubic-bezier(.22,.9,.24,1)",Bt=Array.from({length:dt},(E,t)=>`CARD(u_c${t})`).join(" "),Wt=Array.from({length:lt},(E,t)=>`PAD(u_p${t})`).join(" "),_t=`#define HEROPASS 1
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
`,st=(E,t)=>(t?_t:"")+(E?`#define PHONE 1
`:"")+Pt+`
uniform vec3 u_base; uniform vec3 u_champ; uniform vec3 u_ph;
uniform vec4 u_org; uniform float u_skip;
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_hero; uniform vec4 u_brand; uniform vec4 u_mast;
${Array.from({length:dt},(L,d)=>`uniform vec4 u_c${d};`).join("")}
${Array.from({length:lt},(L,d)=>`uniform vec4 u_p${d};`).join("")}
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
  ${Bt}
  ${Wt}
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
}`,Ut={SILK:st,HERODEF:_t,N_CARDS:dt,N_PADS:lt};let it=null;function jt(){if(it)return it;const E="obsidian",t=`html[data-theme="${E}"]`,L="#08080A",d="#070708",S="#111114",b="#17171B",U="#1E1E23",$="#141417",T="#E8D9BF",w="#FF7A3D",Y="#FF9460",v="#FFFFFF",a="#F2EEE8",N="#CFC8BE",P="#A39C92",J="#8F887E",l=D=>`rgba(232,217,191,${D})`,g=D=>`rgba(255,255,255,${D})`,x=D=>`rgba(255,122,61,${D})`,j=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,ct=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi] > div`,I=`${t} div:has(> [data-tour="detail-hero"])`,pt=`${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`,H="'Mona Sans','Inter',system-ui,sans-serif",Q=`inset 0 1px 0 ${g(.05)}, 0 0 0 1px var(--edge, ${g(.07)})`;return it={key:E,name:"Obsidian Silk",mode:"dark",group:"2.0",blurb:"Black silk under a studio light; the cards rest on the cloth. The ember thread's length is the share of DF released.",swatch:{side:d,page:L,hero:"#0B0B0D",accent:w,line:T},fonts:[yt("Mona Sans","v2/obsidian-mona.woff2","200 900"),yt("Geist Mono","geist-mono.woff2","100 900")],font:{display:H,body:H,mono:"'Geist Mono','JetBrains Mono',monospace"},type:{display:{fontWeight:640,letterSpacing:"-0.02em",fontStretch:"112%"},h1:{fontWeight:600,letterSpacing:"-0.015em",fontStretch:"106%"},h2:{fontWeight:600,letterSpacing:"-0.015em",fontStretch:"106%"},h3:{fontWeight:600,fontStretch:"104%"},metricXL:{fontFamily:H,fontWeight:560,letterSpacing:"-0.02em",fontStretch:"100%",fontVariantNumeric:"proportional-nums lining-nums"},metric:{fontFamily:H,fontWeight:560,letterSpacing:"-0.02em",fontStretch:"100%",fontVariantNumeric:"proportional-nums lining-nums"},metricSm:{fontFamily:H,fontWeight:560,fontStretch:"100%",fontVariantNumeric:"proportional-nums lining-nums"},label:{fontFamily:H,fontWeight:620,fontSize:10.5,letterSpacing:"0.08em",fontStretch:"86%"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:6,md:9,lg:12,xl:16},brand:{blue:w,blueBright:Y,gold:T,goldDeep:"#B9A98C",blueText:Y,goldText:T,navy:"#1E1E23",navyDeep:"#111114"},data:{positive:"#4FD1A5",info:"#7CA8FF",warning:"#F5B54A",danger:"#FF5F6D",neutral:"#9A948C",violet:"#B08CFF",cyan:"#5CCFE6"},tokens:{page:L,pageAlt:L,surface:S,surfaceRaised:b,surfaceHi:U,surfaceFloat:$,surfaceOver:$,glass:$,sidebar:d,sidebarFg:"#D9D3CA",sidebarFgSoft:"#9A938A",sidebarFgOn:v,sidebarName:a,sidebarBorder:g(.07),sidebarHover:l(.05),sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(8,8,10,0.68)",border:g(.07),borderStrong:g(.14),borderAccent:l(.4),text:a,textSoft:N,muted:P,dim:J,onAccent:"#1A0E06",inputBg:"#0D0D10",inputBorder:g(.11),inputFocus:w,rowAlt:"transparent",rowHover:b,rowActive:U,shadowSm:`inset 0 1px 0 ${g(.05)}`,shadow:Q,shadowLg:`${Q}, 0 24px 48px -24px rgba(0,0,0,.85)`,glowSoft:D=>`0 0 0 1px ${D}73, inset 0 1px 0 ${g(.06)}`,glowRingHover:()=>`0 0 0 1px ${w}, 0 0 0 4px ${w}26, inset 0 1px 0 ${g(.08)}`,wash:"14",washStrong:"24",badge:"22",ring:"55",glow:"40",goldText:T,cursorLight:l(.04),cursorLightHero:"transparent",ambient:"none",hero:"rgba(11,11,13,0.62)",heroBorder:g(.08),heroFg:a,heroFgSoft:N,heroFgMuted:P,heroFgDim:J,heroDivider:"transparent",heroAccent:v,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:w,blueBright:Y,gold:T},css:Mt(E,{tip:$,navActive:`linear-gradient(90deg, ${l(.1)}, ${l(.03)} 70%, transparent)`,navShadow:`inset 0 1px 0 ${l(.1)}, inset 0 0 0 1px ${l(.1)}`,navOn:v,rail:w,railGlow:`0 0 8px ${x(.55)}`,tile:"transparent",icon:v,hoverIcon:a,hoverTile:"transparent",tabOn:v,tabArt:`background: linear-gradient(180deg, #121215, ${d} 70%);`})+Ct(E,{see:{shell:"transparent",page:"rgba(8,8,10,.64)"},tilt:!1})+Lt(E,{rise:12,ms:700,step:50,ease:k})+`
${t} body { background: ${L} !important; }
${t} .pmo-grid { display: none !important; }
${t} ::selection { background: ${x(.35)}; color: ${v}; }
${t} { --ignite: 0; --edge: ${g(.07)}; }

/* ── the canvas draws the sidebar and the header while it is live ── */
${j} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${j} [data-sidebar] { background: ${d} !important; } }
${j} [data-tour="hero"] { background: rgba(8,8,10,.10) !important; }
${j} [data-tour="projects-hero"] { background-color: rgba(8,8,10,.12) !important; }
${j} div:has(> [data-tour="detail-hero"]) { background: rgba(8,8,10,.12) !important; }

/* ── sidebar: the unlit filament, the ember thread and its bead ── */
${t} [data-sidebar]::before { background:
  linear-gradient(180deg, transparent, rgba(255,140,90,.10) 12%, rgba(255,140,90,.10)) calc(100% - 7px) 0 / 1.5px 100% no-repeat,
  linear-gradient(90deg, transparent, ${g(.05)}) right / 1px 100% no-repeat; }
${t} [data-sidebar]::after { inset: auto 4px 0 auto; width: 9px; height: calc(var(--ignite) * 100%); z-index: 0; will-change: auto;
  background:
    radial-gradient(4.5px 5px at 50% 50%, #FFE3D0, ${x(.8)} 45%, transparent 75%) 50% 110% / 9px 12px no-repeat,
    linear-gradient(0deg, ${w}, ${Y}) center / 1.5px 100% no-repeat,
    linear-gradient(0deg, ${x(.3)}, ${x(.12)}) center / 6px 100% no-repeat;
  -webkit-mask: linear-gradient(0deg, #000 calc(100% - 18px), transparent); mask: linear-gradient(0deg, #000 calc(100% - 18px), transparent);
  transition: height 1.2s ${k}; animation: silkBead 9s linear 3s infinite; }
@keyframes silkBead { 0% { background-position: 50% 108%, center, center } 13% { background-position: 50% -8%, center, center } 13.01%, 100% { background-position: 50% 108%, center, center } }
${t}[data-silk-quick] [data-sidebar]::after { transition-duration: .5s; }
${t} [data-sidebar] [data-nav] { transition: background .24s ${k}, color .24s ${k} !important; }
${t} [data-sidebar] [data-nav] > div { transition: transform .24s ${k}; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${l(.06)}, transparent 80%) !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { transform: translateX(2px); }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 2px 2px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${b} !important; border-color: ${l(.22)} !important; color: ${N} !important; box-shadow: 0 0 0 3px ${d} !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: ${w} !important; color: #1A0E06 !important; box-shadow: 0 0 0 2px ${d}, 0 0 14px ${x(.35)} !important; font-family: ${H} !important; }
${pt} { background: ${w} !important; color: #1A0E06 !important; box-shadow: none !important; }
${t} [data-nav="upd"] > div ~ span[style*="min-width"] { color: #FFFFFF !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${w}, ${T}) !important; }
${t} [data-role-label] { color: ${T} !important; background: ${l(.08)} !important; box-shadow: inset 0 0 0 1px ${l(.18)}; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${w} !important; color: #1A0E06 !important; box-shadow: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${S} !important; color: ${N} !important; }
${t} [data-tour="account-tools"] > div { background-color: rgba(7,7,8,.55); }

/* ── phone tab bar: satin, with the ember thread along its top edge lit to the share released ── */
${t} #pmo-bottom-tabs::before { background:
  linear-gradient(115deg, transparent 20%, ${l(.07)} 38%, transparent 52%, ${l(.05)} 70%, transparent 84%) 0 0 / 200% 100%,
  linear-gradient(180deg, #141417, ${d} 75%); animation: silkTab 14s ${k} infinite alternate; }
@keyframes silkTab { from { transform: translateX(0) } to { transform: translateX(-12%) } }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; height: 7px; width: calc(var(--ignite) * 100%); pointer-events: none; z-index: 1;
  background:
    radial-gradient(5px 3.5px at 50% 20%, #FFE3D0, ${x(.8)} 45%, transparent 75%) -12px 0 / 12px 7px no-repeat,
    linear-gradient(90deg, ${w}, ${Y}) 0 0 / 100% 1.5px no-repeat,
    linear-gradient(180deg, ${x(.32)}, transparent) 0 0 / 100% 7px no-repeat;
  -webkit-mask: linear-gradient(90deg, #000 calc(100% - 16px), transparent); mask: linear-gradient(90deg, #000 calc(100% - 16px), transparent);
  transition: width 1.2s ${k}; animation: silkTabBead 12s linear 2s infinite; }
@keyframes silkTabBead { 0% { background-position: -12px 0, 0 0, 0 0 } 14% { background-position: calc(100% + 12px) 0, 0 0, 0 0 } 14.01%, 100% { background-position: -12px 0, 0 0, 0 0 } }
${t} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${l(.1)}, transparent 70%) !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${w} !important; box-shadow: 0 0 6px ${x(.6)} !important; }
/* the drawer's scrim: no blur over the live canvas */
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(4,4,5,.74) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass, one hairline that catches the light at its left end ── */
${t} [data-topbar] { border-bottom-color: ${g(.06)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, ${l(.45)}, transparent 45%); }
${t} [data-tour="page-title"] { font-weight: 600 !important; letter-spacing: -0.015em !important; font-stretch: 106%; }
${t} [data-pt="toolbar"] { background: rgba(8,8,10,.86) !important; }

/* ── the dashboard header: the stage. Silk fills the band, gathered around four pressed pads ── */
${t} [data-tour="hero"] { padding-bottom: 64px !important; border-color: ${g(.09)} !important; box-shadow: inset 0 1px 0 ${l(.12)}, 0 30px 60px -40px rgba(0,0,0,.9) !important; }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] .pmo-verdict { font-weight: 640 !important; font-stretch: 112%; letter-spacing: -0.02em; }
${t} .pmo-verdict::before { animation: none; opacity: .22; transform: none; }
${t} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.4s ease-in-out infinite; }
${t} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
/* the climax of the Unveiling: one 400 ms light sweep across Total CAPEX, then CPI and SPI (figures stay solid) */
${t}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2) { --c: #FFFFFF; }
${t}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${t}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { --c: ${a}; }
${t}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2), ${t}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${t}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  background: linear-gradient(100deg, var(--c) 0 40%, #FFE9C4 46%, #FFFFFF 50%, #FFE9C4 54%, var(--c) 60% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text;
  text-shadow: 0 0 18px ${l(0)}; }
${t}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: silkSweep .4s linear both; }
${t}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { color: transparent !important; animation: silkSweep .4s linear .12s both; }
${t}[data-silk-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { color: transparent !important; animation: silkSweep .4s linear .24s both; }
${t}[data-silk-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${P}; }
@keyframes silkSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── Projects strip and project header: dark glass over the pressed silk ── */
${t} [data-tour="projects-hero"] { background-color: rgba(11,11,13,.62) !important; background-image: linear-gradient(180deg, ${l(.04)}, transparent 60%) !important; box-shadow: inset 0 1px 0 ${l(.1)}, inset 0 -1px 0 ${g(.05)} !important; }
${t} [data-tour="projects-hero"]::before { background: none; }
${t} [data-tour="projects-hero"] > * { position: relative; }
${t} [data-tour="projects-hero"], ${I} { position: relative; isolation: isolate; }
${I} { background: rgba(11,11,13,.62) !important; }
${I}::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; z-index: 0; pointer-events: none; background: linear-gradient(90deg, ${l(.05)}, ${l(.28)} 30%, ${l(.05)}); }
${I} > *:not(.pmo-drift) { position: relative; }
${t} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.015em !important; font-stretch: 106%; position: relative; }
${t} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -9px; width: 64px; height: 2px; border-radius: 1px; background: linear-gradient(90deg, ${w}, ${x(0)}); box-shadow: 0 0 8px ${x(.45)};
  transform-origin: left; animation: silkUnder .9s ${k} .2s both; }
@keyframes silkUnder { from { transform: scaleX(0) } to { transform: scaleX(1) } }

/* ── surfaces: solid black satin tiles resting on the cloth ── */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 16px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(136px, 100%), 1fr)) !important; }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${ct} { background-image: linear-gradient(180deg, ${g(.035)}, transparent 42%) !important; background-color: ${S} !important; transform: none !important; transition: box-shadow .4s ${k}, border-color .4s ${k} !important; }
${t} .pmo-near::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 1;
  background: linear-gradient(115deg, transparent 32%, ${l(.07)} 48%, transparent 62%) calc(62% - var(--spot-x, 90px) * .35) 0 / 260% 100% no-repeat;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: opacity .4s ${k}; }
${t} .pmo-near[data-spot]::after, ${t} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${t} [data-tour="health-cards"] > div > div[data-spot]::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0;
  background: radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${l(.07)}, transparent 65%); }
${t} .pmo-near > div[style*="height: 2px"][style*="top: 0px"] { height: 10px !important; border-radius: 11px 11px 0 0; transition: filter .4s ${k};
  -webkit-mask: linear-gradient(#000 0 2px, transparent 2px); mask: linear-gradient(#000 0 2px, transparent 2px); }
${t} .pmo-near[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { filter: brightness(1.35) saturate(.7); }
${t} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .035em !important; font-stretch: 75%; }
${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 26px !important; height: 26px !important; }
${t} [data-kpi] > div > div[style*="color: rgb(255, 122, 61)"] { color: ${a} !important; }
${t} .pmo-near[style*="0px 0px 0px 4px"]::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; z-index: 1; background: none; box-shadow: inset 0 0 0 1px ${w}; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: ${U} !important; border-color: ${g(.12)} !important; z-index: 2; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
${t} .raci-card { background: linear-gradient(180deg, ${g(.035)}, transparent 45%), ${S} !important; }
${t} .raci-card .raci-amb { background: radial-gradient(circle, ${l(.06)}, transparent 70%) !important; }
${t} [style*="rgb(17, 17, 20), rgb(30, 30, 35))"] { background: linear-gradient(115deg, #141417, #0E0E11) !important; }
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: ${$} !important; border: 1px solid ${l(.3)} !important; box-shadow: 0 24px 48px -20px rgba(0,0,0,.9) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} button:active { scale: .975; }
${t}[data-calm] button:active { scale: none; }
/* loose text in the gutters sits on a feathered scrim plate */
${t} button[style*="background: transparent"]:not([data-sidebar] button):not(#pmo-bottom-tabs button):not([data-tour="tab-strip"] button) { background-color: rgba(8,8,10,.86) !important; }
${t} [data-tour="tab-strip"] { background: radial-gradient(120% 140% at 30% 50%, rgba(8,8,10,.86) 55%, rgba(8,8,10,.55) 80%, transparent); border-radius: 12px; }

/* ── tab strip: a 2 px ember thread with a bead travelling along it ── */
${t} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(90deg, ${x(.6)}, ${w} 30%, ${Y} 70%, ${x(.6)}) !important; box-shadow: 0 0 8px ${x(.5)} !important; height: 2px !important; border-radius: 1px !important;
  transition-timing-function: ${k} !important; transition-duration: .8s !important; overflow: visible; }
${t} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; top: -2px; left: 0; right: 0; height: 6px;
  background: radial-gradient(7px 3px at 50% 50%, #FFF0E4, ${x(.7)} 55%, transparent) center / 16px 6px no-repeat; animation: silkTabRun 7s ease-in-out infinite; }
@keyframes silkTabRun { 0% { transform: translateX(-50%); opacity: 0 } 12% { opacity: 1 } 44% { opacity: 1 } 56%, 100% { transform: translateX(50%); opacity: 0 } }
${t} [data-tour="tab-strip"] button[data-tab] { transition: color .3s ${k}, background .3s ${k} !important; }
${t} [data-tour="tab-strip"] button[data-tab][style*="rgba(255, 122, 61, 0.08)"] { background: linear-gradient(${l(.06)}, transparent) !important; }

/* ── projects register: a header plate with a champagne hairline, satin row sheen, ember edge ── */
${t} table { font-feature-settings: 'tnum', 'lnum'; }
${t} table thead th { background: #0D0D10 !important; color: ${P} !important; font-family: ${H} !important; font-stretch: 88%; font-weight: 620 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 ${l(.24)} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${g(.055)} !important; }
${t} table tbody tr > td { background-image: linear-gradient(180deg, ${l(.055)}, ${l(.015)} 50%, transparent 50%); background-size: 100% 200%; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-position .5s ${k}, background-color .3s ${k} !important; }
${t} table tbody tr:hover > td { background-position: 0 0; background-color: ${b} !important; }
${t} table tbody tr > td:first-child { position: relative; }
${t} table tbody tr:not([data-pcr]):not([data-closed]) > td:first-child::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 2px; background: ${w}; box-shadow: 0 0 8px ${x(.5)};
  transform: scaleY(0); transform-origin: top; transition: transform .5s ${k}; pointer-events: none; }
${t} table tbody tr:hover > td:first-child::before { transform: scaleY(1); }
${t} table td[style*="monospace"], ${t} table td code, ${t} table td [style*="monospace"] { color: ${N} !important; }
${t} table span[style*="background: rgb(255, 122, 61)"] { background: ${T} !important; opacity: .45 !important; }

/* ── charts: glowing strokes, lines draw then areas settle, a still champagne pearl at the end ── */
${t} .recharts-cartesian-grid line { stroke: ${g(.05)} !important; stroke-dasharray: 2 6; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${P} !important; font-variant-numeric: tabular-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 1.9px; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 5px color-mix(in srgb, currentColor 45%, transparent)); }
${t} .recharts-area-curve[stroke="#4FD1A5"], ${t} .recharts-line-curve[stroke="#4FD1A5"] { filter: drop-shadow(0 0 5px rgba(79,209,165,.45)); }
${t} #pmoActualFill stop:first-child { stop-opacity: .30; }
${t} #pmoActualFill stop:last-child { stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .14; }
${t} .recharts-bar-rectangle path { stroke: ${l(0)}; }
${t} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 ${l(.35)}); }
${t} .recharts-sector { stroke: ${S} !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${l(.05)} !important; stroke: ${l(.16)}; }
${t} .recharts-reference-line line { stroke: ${T} !important; stroke-dasharray: 4 4; stroke-opacity: .55; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: ${T} !important; stroke: #FFFFFF !important; filter: drop-shadow(0 1px 2px rgba(0,0,0,.8)); }
${t}[data-enter] .recharts-area-area { animation: silkSettle .8s ${k} .5s backwards; }
@keyframes silkSettle { from { clip-path: inset(0 0 100% 0) } to { clip-path: inset(0 0 0 0) } }
${t} path.silk-glint { fill: none !important; stroke: #FFF2DA; stroke-width: 2.2px; stroke-linecap: round; pointer-events: none; stroke-dasharray: 46 6000; stroke-dashoffset: 46;
  filter: drop-shadow(0 0 4px ${l(.9)}); animation: silkGlint 12s ${k} 2.5s infinite; }
@keyframes silkGlint { 0% { stroke-dashoffset: 46; opacity: 0 } 3% { opacity: 1 } 40% { opacity: 1 } 46% { stroke-dashoffset: calc(-1 * var(--len, 1400px)); opacity: 0 } 100% { stroke-dashoffset: calc(-1 * var(--len, 1400px)); opacity: 0 } }

/* primary buttons are ember: their text is ink */
${t} button[style*="background: rgb(255, 122, 61)"], ${t} button[style*="background: rgb(255, 148, 96)"], ${t} a[style*="background: rgb(255, 122, 61)"] { color: #1A0E06 !important; }

/* ── legibility: hints, row actions, badges and initials keep AA at rest ── */
${t} .pmo-near > div[style*="opacity: 0.55"], ${t} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; color: ${P} !important; }
${t} .pmo-near > div[style*="opacity: 1"][style*="color: rgb(143, 136, 126)"], ${t} .pmo-near button[data-opens][style*="opacity: 1"] { color: ${T} !important; }
${t} td > div[style*="opacity: 0.4"] { opacity: .86 !important; }
/* the Updates thread is open cloth (no surface): its dim hints read in muted with a dark halo over the folds */
${t} [data-tour="updates-thread"] div[style*="color: rgb(143, 136, 126)"] { color: ${P} !important; text-shadow: 0 0 6px rgba(8,8,10,.95), 0 0 14px rgba(8,8,10,.8); }
${t} span[style*="background: rgb(255, 95, 109)"][style*="color: rgb(255, 255, 255)"] { background: linear-gradient(180deg, #D0313F, #B5222F) !important; text-shadow: 0 1px 0 rgba(60,0,8,.35); }
${t} .past-dot { animation: silkDot 2.6s ease-in-out infinite !important; }
@keyframes silkDot { 0%, 100% { box-shadow: 0 0 0 0 ${l(0)}, 0 2px 8px -1px ${l(.5)} } 50% { box-shadow: 0 0 0 4px ${l(.16)}, 0 2px 10px -1px ${l(.7)} } }
${t} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: linear-gradient(135deg, #F3E9D6, #B9A98C) !important; color: #1A1206 !important; box-shadow: inset 0 1px 0 ${g(.5)}, 0 0 0 1px ${l(.3)}; }
${t}[data-calm] .past-dot { animation: none !important; }

/* ── reduced motion: the still frame (thread lit to the share, no bead, no sweep) ── */
${t}[data-calm] [data-sidebar]::after, ${t}[data-calm] #pmo-bottom-tabs::after { animation: none !important; transition: none !important; background-position: 50% 120%, center, center; }
${t}[data-calm] #pmo-bottom-tabs::after { background-position: -20px 0, 0 0, 0 0; }
${t}[data-calm] [data-tour="tab-strip"] > div:last-child::after, ${t}[data-calm] path.silk-glint { display: none; }
${t}[data-calm] #pmo-bottom-tabs::before { animation: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding-top: 116px !important; padding-bottom: 20px !important; }
  /* narrow cards: long labels take a third line rather than an ellipsis */
  ${t} .pmo-near div[title][style*="line-clamp"] { -webkit-line-clamp: 3 !important; letter-spacing: .02em !important; }
}
`,live(D){Ht(D),Et(D,{see:L,tiltMax:3}),It(D,{PAGE:L,CHAMP:T})}},it}const qt='[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';function It(E,{PAGE:t,CHAMP:L}){if(typeof document>"u")return;const d=document,S=d.documentElement,b=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,U=()=>S.hasAttribute("data-calm")||!!E.calm,$=()=>performance.now(),T=$(),w=b?.9:.47,Y=b?0:22,v=[0,0,0,0],a={cards:[],pads:[],side:v,mast:v,navr:v,acct:v,brand:v,hero:null,st:new Map,lastF:-1,vals:null,lift:{el:null,a:0,v:0,rect:v,rec:null},swell:{t0:-1e9,x:0,y:0},ptr:{x:-1,y:-1,side:0,sideT:0,e:0},light:{x:innerWidth*.62,y:innerHeight*.2,tx:innerWidth*.62,ty:innerHeight*.2,moved:0,touch:0,tt:-1e9},vel:0,share:.5,shareT:.5,igniteCss:-1,moment:{state:"wait",t0:0,stopAt:0,from:0}},N="pmo-v2-moment-obsidian";let P=!1;try{P=!!sessionStorage.getItem(N)}catch{}(P||window.__PMO_SIM__)&&(a.moment.state="done");const J=e=>{if(!e)return;const o=e.releasedShare!=null?+e.releasedShare:+e.df_recommended_total>0?(+e.budget_consumed||0)/+e.df_recommended_total:NaN;isFinite(o)&&(a.shareT=Math.max(.02,Math.min(1,o))),(U()||a.moment.state==="done")&&Math.abs(a.shareT-a.igniteCss)>.01&&(a.igniteCss=a.shareT,S.style.setProperty("--ignite",a.shareT.toFixed(3)))};addEventListener("pmo:portfolio",e=>J(e.detail)),window.__PMO_PORTFOLIO__&&J(window.__PMO_PORTFOLIO__);try{const e=window.fetch;if(e&&!e.__silk){const o=function(r,n){const c=e.apply(this,arguments);try{const m=typeof r=="string"?r:r&&r.url||"";/portfolio_dashboard/.test(m)&&c.then(f=>{try{f.clone().json().then(y=>J(Array.isArray(y)?y[0]:y)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return c};o.__silk=!0,window.fetch=o}}catch{}const l=["rgb(17, 17, 20)","rgb(23, 23, 27)","rgb(30, 30, 35)","rgb(13, 13, 16)","rgb(20, 20, 23)"],g='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"], [data-tour="projects-table"], [data-tour="tab-strip"]';let x=new WeakMap;const j=e=>{if(x.has(e))return x.get(e);let o=null;for(let r=e.parentElement;r&&r!==d.body;r=r.parentElement){const n=getComputedStyle(r).overflowY;if((n==="auto"||n==="scroll")&&r.scrollHeight>r.clientHeight+2){o=r;break}}return x.set(e,o),o},ct=e=>e?a.st.has(e)?a.st.get(e):e.scrollTop:0,I=(e,o)=>{const r=j(e),n=r?r.scrollTop:0;return r&&a.st.set(r,n),{el:e,x:o.left,y:o.top,w:o.width,h:o.height,sc:r,st0:n}},pt=e=>{if(!e)return null;let o=1e9,r=1e9,n=-1e9,c=-1e9;const m=d.createTreeWalker(e,NodeFilter.SHOW_TEXT),f=d.createRange();let y;for(;y=m.nextNode();){if(!y.nodeValue.trim())continue;f.selectNodeContents(y);const i=f.getBoundingClientRect();i.width&&(o=Math.min(o,i.left),r=Math.min(r,i.top),n=Math.max(n,i.right),c=Math.max(c,i.bottom))}const A=e.querySelector(".pmo-verdict-dot, [class*='dot']");if(A){const i=A.getBoundingClientRect();i.width&&(o=Math.min(o,i.left))}return n>o?{left:o,top:r,width:n-o,height:c-r}:null},H=(e,o)=>{const r=[],n=d.createTreeWalker(e,NodeFilter.SHOW_TEXT),c=d.createRange();let m;for(;m=n.nextNode();){if(!m.nodeValue.trim())continue;c.selectNodeContents(m);const i=c.getBoundingClientRect();i.width&&r.push({l:i.left,t:i.top,r:i.right,b:i.bottom})}for(const i of e.querySelectorAll("button, svg, input")){const h=i.getBoundingClientRect();h.width&&h.width<400&&r.push({l:h.left,t:h.top,r:h.right,b:h.bottom})}const f=(i,h)=>Math.max(0,Math.max(i.l,h.l)-Math.min(i.r,h.r))+Math.max(0,Math.max(i.t,h.t)-Math.min(i.b,h.b))*1.6,y=(i,h)=>({l:Math.min(i.l,h.l),t:Math.min(i.t,h.t),r:Math.max(i.r,h.r),b:Math.max(i.b,h.b)});let A=!0;for(;A;){A=!1;for(let i=0;i<r.length&&!A;i++)for(let h=i+1;h<r.length;h++)if(f(r[i],r[h])<40){r[i]=y(r[i],r[h]),r.splice(h,1),A=!0;break}}for(;r.length>o;){let i=0,h=1,B=1e9;for(let u=0;u<r.length;u++)for(let M=u+1;M<r.length;M++){const O=f(r[u],r[M]);O<B&&(B=O,i=u,h=M)}r[i]=y(r[i],r[h]),r.splice(h,1)}return r.map(i=>({left:i.l,top:i.t,width:i.r-i.l,height:i.b-i.t}))};function Q(){x=new WeakMap;const e=$();a.nScan=(a.nScan||0)+1,a.scanAt=e;const o=innerHeight,r=innerWidth,n=d.querySelector("[data-sidebar]");if(n){const p=n.getBoundingClientRect(),s=p.right>4&&p.left<r-4&&p.width>40;a.side=s?[p.left,p.top,p.width,p.height]:v;const G=n.querySelectorAll("[data-nav]"),W=n.querySelector("nav");if(s&&G.length&&W){const R=W.getBoundingClientRect(),at=G[G.length-1].getBoundingClientRect(),mt=Math.min(R.bottom,at.bottom+10);a.navr=[p.left,R.top-4,p.width,mt-R.top+4]}else a.navr=v;const q=n.querySelector('[data-tour="account-tools"]'),Z=n.querySelector('[data-tour="brand"]'),_=q&&q.getBoundingClientRect(),F=Z&&Z.getBoundingClientRect();a.acct=s&&_&&_.height?[_.left,_.top,_.width,_.height]:v,a.brand=s&&F&&F.height?[F.left,F.top,F.width,F.height]:v}else a.side=a.navr=a.acct=a.brand=v;const c=d.querySelector("[data-topbar]"),m=c&&c.getBoundingClientRect();a.mast=m&&m.height&&m.width>100?[m.left,m.top,m.width,m.height]:v,a.hero=null,a.pads=[];const f=d.querySelector('[data-tour="hero"]'),y=d.querySelector('[data-tour="projects-hero"]'),A=d.querySelector('[data-tour="detail-hero"]'),i=f||y||A&&A.parentElement;if(i){const p=i.getBoundingClientRect();if(p.height&&p.bottom>-40&&p.top<o+40)if(a.hero=I(i,p),i===f){const s=d.querySelector('[data-tour="hero"] .pmo-verdict'),G=s&&s.closest('[data-tour="hero"] > div'),W=d.querySelector('[data-tour="hero-cpi-hint"]'),q=d.querySelector('[data-tour="hero-spi-hint"]'),Z=d.querySelector('[data-tour="hero-total"]');for(const _ of[G,W&&W.parentElement,q&&q.parentElement,Z]){const F=pt(_);F&&a.pads.push(I(_,F))}if(r<720&&a.pads.length>1){const _=Math.min(...a.pads.map(R=>R.x)),F=Math.max(...a.pads.map(R=>R.x+R.w));for(const R of a.pads)R.x=_,R.w=F-_}}else for(const s of H(i,4))a.pads.push(I(i,s))}const h=new Set(d.querySelectorAll(g)),B=d.querySelector(".pmo-page");if(B)for(const p of B.querySelectorAll("div")){const s=p.style.background||p.style.backgroundColor;s&&l.some(G=>s.indexOf(G)>=0)&&h.add(p)}const u=d.querySelector('[data-tour="detail-hero"]');u&&u.parentElement&&h.add(u.parentElement);const M=[];for(const p of h){if(p.closest('[role="tooltip"], [role="dialog"], [data-sidebar], #pmo-bottom-tabs, [data-tour="hero"]')||a.hero&&(p===a.hero.el||a.hero.el.contains(p)))continue;const s=p.getBoundingClientRect();s.width<70||s.height<34||s.bottom<-o*.6||s.top>o*1.6||s.right<0||s.left>r||M.push(I(p,s))}const O=M.filter(p=>!M.some(s=>s!==p&&s.el.contains(p.el)));O.sort((p,s)=>D(p)-D(s)),a.cards=O.slice(0,12),a.lift.el&&(a.lift.rec=a.cards.find(p=>p.el===a.lift.el)||null),St(),a.onScan&&a.onScan(),a.scanMs=(a.scanMs||0)+$()-e}const D=e=>{const o=e.y,r=e.h,n=innerHeight;return o+r<0?-(o+r):o>n?o-n:0};let rt=0,ht=0;const X=(e=200)=>{rt&&e>60||(clearTimeout(rt),rt=setTimeout(()=>{rt=0,ht||(ht=requestAnimationFrame(()=>{ht=0,Q()}))},e))};let ot=null;const nt=new Set;function St(){if(!("ResizeObserver"in window))return;ot||(ot=new ResizeObserver(()=>X(120)));const e=new Set(a.cards.map(r=>r.el));a.hero&&e.add(a.hero.el);const o=d.querySelector("[data-sidebar]");o&&e.add(o);for(const r of nt)e.has(r)||(ot.unobserve(r),nt.delete(r));for(const r of e)nt.has(r)||(ot.observe(r),nt.add(r))}new MutationObserver(e=>{for(const o of e)if(o.addedNodes.length||o.removedNodes.length){for(const r of o.addedNodes)if(r.nodeType===1){X(160);return}for(const r of o.removedNodes)if(r.nodeType===1){X(160);return}}}).observe(d.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>X(150),{passive:!0});let bt=0;d.addEventListener("scroll",e=>{const o=e.target,r=o&&o.nodeType===1?o:null;if(!r)return;const n=a.st.has(r)?a.st.get(r):r.scrollTop,c=r.scrollTop;a.st.set(r,c),a.vel=Math.max(-1,Math.min(1,a.vel+(c-n)/260)),$()-bt>700&&(bt=$(),X(260))},{passive:!0,capture:!0}),new MutationObserver(e=>{for(const o of e)if(o.target.getAttribute&&o.target.getAttribute("aria-current")==="page"){const r=o.target.getBoundingClientRect();a.swell={t0:$(),x:r.left+r.width*.5,y:r.top+r.height*.5},X(60),setTimeout(()=>X(0),1150);break}}).observe(d.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]});const vt='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';if(new MutationObserver(()=>{const e=d.querySelector("[data-spot]"),o=e&&e.matches(vt)?e:null;o!==a.lift.el&&(a.lift.el=o,a.lift.rec=o&&a.cards.find(r=>r.el===o)||null)}).observe(d.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),b){let e=0;addEventListener("touchstart",r=>{const n=r.touches[0];if(!n)return;a.light.tx=n.clientX,a.light.ty=n.clientY+innerHeight*.3,a.light.tt=$();const c=r.target&&r.target.closest&&r.target.closest(vt);clearTimeout(e),c&&(e=setTimeout(()=>{a.lift.el=c,a.lift.rec=a.cards.find(m=>m.el===c)||null},450))},{passive:!0});const o=()=>{clearTimeout(e),a.lift.el=null,a.lift.rec=null};addEventListener("touchend",o,{passive:!0}),addEventListener("touchcancel",o,{passive:!0})}else addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;a.light.tx=e.clientX,a.light.ty=e.clientY,a.light.moved=$(),a.ptr.e=Math.min(1,a.ptr.e+Math.hypot(e.clientX-a.ptr.x,e.clientY-a.ptr.y)/600),a.ptr.x=e.clientX,a.ptr.y=e.clientY;const o=a.side;a.ptr.sideT=o[2]>1&&e.clientX>=o[0]&&e.clientX<=o[0]+o[2]?1:0},{passive:!0}),d.addEventListener("pointerleave",()=>{a.ptr.sideT=0},{passive:!0});const At=()=>{const e=a.moment;e.state==="run"&&(e.state="stop",e.stopAt=$(),e.from=xt(),S.setAttribute("data-silk-quick",""))};for(const e of["pointerdown","keydown","wheel","touchstart"])addEventListener(e,At,{passive:!0});const Ft=e=>e<=0?0:e>=1?1:e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2,xt=()=>{const e=a.moment;return e.state==="run"?Math.min(1,($()-e.t0)/3e3):e.state==="stop"?Math.min(1,e.from+(1-e.from)*($()-e.stopAt)/300):e.state==="done"?1:0},Tt=()=>{const e=a.moment;if(e.state!=="done"){e.state="done";try{sessionStorage.setItem(N,"1")}catch{}setTimeout(()=>S.removeAttribute("data-silk-sweep"),900)}},V=e=>e?[e.x,e.y-(ct(e.sc)-e.st0),e.w,e.h]:v;let ft=$();function z(){const e=$();if(e===a.lastF)return a.vals;const o=Math.min(.1,(e-ft)/1e3),r=Math.min(1,(e-ft)/1e3);ft=e,a.lastF=e;const n=U(),c=n?14:(e-T)/1e3;a.scanAt==null&&Q();const m=V(a.hero),f=a.moment;f.state==="wait"&&(n?f.state="done":S.getAttribute("data-living-app")==="gl"&&m[2]>1&&a.hero&&a.hero.el.matches('[data-tour="hero"]')&&m[1]<innerHeight&&m[1]+m[3]>0&&(f.state="run",f.t0=e,S.setAttribute("data-silk-moment","")));const y=xt();(f.state==="run"||f.state==="stop")&&y>=1&&Tt(),f.state==="run"&&!f.swept&&e-f.t0>1650&&(f.swept=!0,S.setAttribute("data-silk-sweep",""));const A=!!(a.hero&&a.hero.el.matches('[data-tour="hero"]')),i=f.state==="wait"?A?0:1:f.state==="done"?1:Ft(Math.min(1,y/.533)),h=f.state==="done"?n?1:0:Math.max(0,Math.min(1,(y-.5)/.15))*(1-Math.max(0,(y-.8)/.2));a.share+=(a.shareT-a.share)*(n?1:1-Math.exp(-o/1.3));let B=a.shareT;(f.state==="wait"||f.state==="run"&&e-f.t0<400)&&(B=0),Math.abs(B-a.igniteCss)>.01&&(a.igniteCss=B,S.style.setProperty("--ignite",B.toFixed(3)));const u=a.lift,M=u.el&&!n?1:0,O=9,p=1.15;u.v+=(O*O*(M-u.a)-2*p*O*u.v)*o,u.a+=u.v*o,u.a<.001&&!M&&(u.a=0,u.v=0),u.el&&u.rec?u.rect=V(u.rec):!u.el&&u.a===0&&(u.rect=v);const s=a.light,G=e-s.moved>4e3;let W=s.tx,q=s.ty;if(b){const C=Math.max(0,1-(e-s.tt)/600);W=innerWidth*(.62+.16*Math.sin(c*.05))*(1-C)+s.tx*C,q=innerHeight*(.12+.06*Math.sin(c*.06))*(1-C)+(s.ty-innerHeight*.3)*C,s.touch=C}else if(G){const C=Math.min(1,(e-s.moved-4e3)/9e3),kt=C*C*(3-2*C);W=s.tx+kt*innerWidth*.16*Math.sin(c*.07),q=s.ty+kt*innerHeight*.07*Math.sin(c*.09+1)}n&&(W=innerWidth*.64,q=innerHeight*.12);const Z=n?1:1-Math.exp(-r/(b?.55:.3));s.x+=(W-s.x)*Z,s.y+=(q-s.y)*Z,a.vel*=Math.exp(-o/.5);const _=a.swell,F=(e-_.t0)/1e3,R=n||F>1.4?0:Math.pow(1-F/1.4,2);a.sph=(a.sph||0)+(n?0:a.vel*o*.09);const at=(c+Y)*w,mt=[(at*.0042+a.sph)%1,(at*.0069+a.sph*.7)%1,(at*.0105+a.sph*.4)%1].map(C=>(C+1)%1),K=a.ptr;K.side+=(K.sideT-K.side)*(n?1:1-Math.exp(-o/.25)),K.e*=Math.exp(-r/.7);const Rt=n?0:b?.8*s.touch:K.e*(1-K.side);return a.vals={ph:mt,hero:m,ptr:[b?s.tx:K.x,b?s.ty-innerHeight*.3:K.y,n?0:K.side,Rt],reveal:i,plinth:h,lift:u.a,sw:[_.x,_.y,Math.max(0,F),R],lt:[s.x,s.y-(b?0:innerHeight*.3),s.touch,Math.abs(a.vel)],drift:c*.012},a.vals}const tt=e=>()=>z()[e],et={u_base:$t(t),u_champ:$t(L),u_ph:tt("ph"),u_side:()=>(z(),a.side),u_navr:()=>a.navr,u_acct:()=>a.acct,u_brand:()=>a.brand,u_mast:()=>a.mast,u_hero:tt("hero"),u_lift:()=>z()&&a.lift.rect,u_m:()=>{const e=z();return[e.reveal,e.lift,e.drift,e.plinth]},u_sw:tt("sw"),u_lt:tt("lt"),u_ptr:tt("ptr")};for(let e=0;e<dt;e++)et["u_c"+e]=()=>(z(),V(a.cards[e]));for(let e=0;e<lt;e++)et["u_p"+e]=()=>(z(),V(a.pads[e]));try{window.__pmoSilk={vals:()=>({...z(),side:a.side,navr:a.navr,acct:a.acct,brand:a.brand,cards:a.cards.map(V),pads:a.pads.map(V),moment:a.moment.state,share:a.share,nScan:a.nScan,scanMs:Math.round(a.scanMs)})}}catch{}const wt=e=>{const o=S.getAttribute("data-living-"+e);return o==="gl"||o==="still"},Dt=()=>a.hero&&a.hero.el.matches('[data-tour="hero"]')?wt("hero"):wt("strip"),ut=gt({where:"app",fragment:st(b),uniforms:{...et,u_org:()=>[0,0,innerWidth,innerHeight],u_skip:()=>Dt()?1:0},still:14,fallback:t,scale:b?.4:.45,budget:b?12e4:9e5});if(gt({where:"hero",fragment:st(b,!0),uniforms:{...et,u_org:()=>{const e=z().hero;return[e[0]+1,e[1]+1,innerWidth,innerHeight]},u_skip:0},still:14,scale:"device"}),gt({where:qt,name:"strip",fragment:st(b,!0),uniforms:{...et,u_org:()=>{const e=z().hero;return[e[0],e[1],innerWidth,innerHeight]},u_skip:0},still:14,scale:"device"}),X(50),a.onScan=()=>{if(!b||!ut)return;const e=a.side[2]>1;e!==a.drawer&&(a.drawer=e,e?ut.pause():ut.resume())},setInterval(()=>{if(d.hidden)return;const e=a.light,o=innerWidth,r=U();for(const n of a.cards){const c=V(n),m=c[0]+c[2]/2,f=c[1],y=Math.hypot(m-e.x,(f-(e.y-innerHeight*.3))*1.4)/o,A=r?.12:Math.max(0,Math.min(1,1.15-y*1.6)),i=Math.round((.07+.26*A*A)*100)/100;n.edge!==i&&(n.edge=i,n.el.style.setProperty("--edge",`rgba(232,217,191,${i})`))}},500),!b){let e=0;const o=()=>{e=0;for(const c of d.querySelectorAll("path.silk-glint"))(!c.__src||!c.__src.isConnected)&&c.remove();const r=d.querySelector(".recharts-area-curve, .recharts-line-curve");if(!r||!r.getAttribute("d"))return;let n=r.parentNode.querySelector("path.silk-glint");if(n||(n=d.createElementNS("http://www.w3.org/2000/svg","path"),n.setAttribute("class","silk-glint"),n.setAttribute("aria-hidden","true"),r.parentNode.appendChild(n),n.__src=r),n.getAttribute("d")!==r.getAttribute("d")){n.setAttribute("d",r.getAttribute("d"));try{n.style.setProperty("--len",Math.round(r.getTotalLength())+"px")}catch{}}};new MutationObserver(()=>{e||(e=setTimeout(o,900))}).observe(d.body,{childList:!0,subtree:!0})}}export{Ut as __silk,jt as default};
