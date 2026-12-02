// Lumen (Version 2.0, preview only; schema key "aurora", code key "lumen"; replaces round 1's Aurora).
// FLOW: a slow field of dyed light (apricot, periwinkle, sea-glass and rose on pearl) flows left to right behind the
// interface, threaded with fine filaments of light. Every surface is a thick glass slab: its rim bends and splits the
// field (refraction with dispersion), its interior plate is frosted, and beneath it the field's own colour pools like
// light through glass on paper. The warm share of the light is the share of the released budget already paid out.
// THE PRISM (the header's focal light): a beam of white light crosses the header glass, strikes a small glass prism set
// between the verdict and the indices (on phones: on the open stage above the plate) and leaves it fanned into a slow,
// living spectrum that sweeps across the glass; the cards' rims carry a slow spectral glint and spectral caustics.
//
// One WebGL canvas (the living engine's "app" layer) draws the field, the slab rims, the pools, the sidebar glass and
// the gutters; a second, sharper pass of the same program draws the dashboard header (the thickest slab).
// Engine gaps filled in this file (living.js has no world mode, no u_card array, App.jsx sends no pmo:portfolio, no
// data-counted, no hero-verdict/cpi/spi hooks):
//  - slab rects: own measurement with cached offsets shifted by the scroll position (12 vec4 uniforms); every top-level
//    white surface of a page is marked [data-lm-slab] so CSS can build its glass (translucent rim + frosted plate);
//  - header protect pads: the text extents of the verdict, CPI, SPI and Total CAPEX blocks (text-node ranges);
//  - data: pmo:portfolio / window.__PMO_PORTFOLIO__ if the app ever sends them, else a read-only tap on the
//    portfolio_dashboard response (clone, never alters the request): paidShare = payments made / released;
//  - the slab lift (spring 120/18) on the card the engine spotlights, long-press on phones, the scroll rim response,
//    the Pour (the once-per-session moment), the page-change light wave and the edge tint are clocked here.
import { chrome2, font, pointer, alive, layer, livingCss, enterCss, GLSL, rgb } from "./kit2.js";

const N_CARDS = 12, N_PADS = 4;
const SINE = "cubic-bezier(.37,0,.63,1)";        // the flow beat
const SPRING = "cubic-bezier(.3,1.18,.52,1)";    // CSS stand-in for the gentle spring (stiffness 120, damping 18)

// ── the field and the glass ──────────────────────────────────────────────────────────────────────────────────────
// Coordinates: q = CSS px of the viewport, y down. Rects arrive in the same space (x, y, w, h).
const cards = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");
const pads = Array.from({ length: N_PADS }, (_, i) => `PAD(u_p${i})`).join(" ");
const LUMEN = (phone) => (phone ? "#define PHONE 1\n" : "") + GLSL + `
uniform vec3 u_base; uniform vec3 u_cA; uniform vec3 u_cP; uniform vec3 u_cS; uniform vec3 u_cR;
uniform vec4 u_org; uniform float u_skip;
uniform vec3 u_off; uniform float u_warm; uniform float u_lite;
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_brand; uniform vec4 u_hero; uniform vec4 u_zone;
${Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("")}
${Array.from({ length: N_PADS }, (_, i) => `uniform vec4 u_p${i};`).join("")}
uniform vec4 u_lift;   // the lifted slab (css rect)
uniform vec4 u_m;      // x pour 0..1 (1 = done), y lift spring, z scroll energy, w header streak x (css, <0 = none)
uniform vec4 u_wv;     // page wave: x front (css), y amplitude, z/w unused
uniform vec4 u_lt;     // touch x, y (css), z touch bloom 0..1, w unused
uniform vec2 u_kl;     // the key light (css px): it glides after the pointer, so the satin's sheen follows the hand
vec3 gL = vec3(-.42, -.62, .66);

float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
vec2 nR(vec2 p, vec4 r, float rad){ vec2 pp = p - (r.xy + .5 * r.zw); vec2 d = abs(pp) - .5 * r.zw + rad; vec2 g = max(d, 0.);
  vec2 n = dot(g, g) > 0. ? normalize(g) : (d.x > d.y ? vec2(1., 0.) : vec2(0., 1.));
  return n * vec2(pp.x < 0. ? -1. : 1., pp.y < 0. ? -1. : 1.); }
// caustics: the bright net light makes after passing through rippled glass (three folds of a travelling interference)
float caustic(vec2 p, float t){
  p = mod(p, 6.2831853) - 250.; vec2 i = p; float c = 1.;
  for (int n = 0; n < 3; n++) { float tt = t * (1. - 3.5 / float(n + 1));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + tt) / .005), p.y / (cos(i.y + tt) / .005))); }
  c = 1.17 - pow(c / 3., 1.4); return clamp(pow(abs(c), 8.), 0., 1.); }
// the light the header slab focuses: a fine caustic net with a faint spectral split (red bends least, blue most)
vec3 slabLight(vec2 q, vec4 R){
  vec2 p = (q - R.xy) / 52.;
  p += (vec2(vn(p * .35 + vec2(3.1, u_off.z * 1.2)), vn(p * .35 + vec2(8.7, -u_off.z * 1.2))) - .5) * 2.2;
  p.x -= u_off.x * 3.5;
  float t = u_off.y * 6.;
#ifdef PHONE
  t *= .5;
#else
  t *= 1.3;
#endif
  return vec3(caustic(p, t), caustic(p + vec2(.045, .02), t), caustic(p + vec2(.095, .04), t));
}
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// lift a colour toward white until it is at least this light (keeps its hue: a pastel of itself, never grey)
// (lightness is judged on squared channels, close to the linear light contrast is measured in, so a saturated dye is
// lifted as far as a grey of the same apparent lightness)
vec3 lightUp(vec3 c, float tgt){ float L = sqrt(dot(c * c, vec3(.2126, .7152, .0722))); if (L >= tgt) return c; return 1. - (1. - c) * ((1. - tgt) / max(1. - L, 1e-3)); }
// the spectrum a prism throws: t 0 = red (bent least) .. 1 = violet (bent most)
vec3 spec(float t){ return clamp(.5 + .5 * cos(6.2831853 * (clamp(t, 0., 1.) * .8 + vec3(0., -.333, -.667))), 0., 1.); }
// an equilateral triangle, apex up (screen space, y down), r = half its side; < 0 inside
float sdTri(vec2 p, float r){ const float k = 1.7320508; p.y = -p.y; p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.; p.x -= clamp(p.x, -2. * r, 0.); return -length(p) * sign(p.y); }
// THE PRISM: a beam of white light enters a glass prism (centre c, half side r) and leaves it fanned into a slow, living
// spectrum. Returns the light (rgb) and its strength (a); g = the prism's own glass (x inside 0..1, y edge light).
// din = the beam's direction, th = the fan's centre angle (rad, + = down), sp = its spread, reach = its fall-off (px)
vec4 prism(vec2 q, vec2 c, float r, vec2 din, float bx0, float th, float sp, float reach, float tm, out vec2 g){
  float h = r * 1.7320508;
  vec2 E = c + vec2(-.5 * r, -h / 6.), X = c + vec2(.5 * r, -h / 6.);
  vec3 L = vec3(0.); float A = 0.; g = vec2(0.);
  vec2 qc = q - c; float nR = 2.6 * r + 40.; bool near = r > 1. && dot(qc, qc) < nR * nR;   // the glass and its glints: only near it
  float sd = near ? sdTri(qc, r) : 1e4;
  // the incoming beam: a white core and a soft halo, ending on the prism's left face
  vec2 rel = q - E; float s = dot(rel, din), dperp = abs(dot(rel, vec2(-din.y, din.x)));
  if (s < 0. && dperp < 40. && sd > -.5) {
    float b = exp(-dperp * dperp / 1.6) * .9 + exp(-dperp * dperp / 40.) * .30 + exp(-dperp / 14.) * .06;
    b *= (.82 + .18 * sin(tm * .7 + s * .02)) * smoothstep(bx0, bx0 + 46., q.x);
    L += vec3(1.) * b; A = max(A, b);
  }
  // the fan: leaves the right face, red at the top, violet at the bottom; soft at its edges, softer further out
  vec2 f = q - X;
  if (f.x > -2. && sd > -.5) {
    float ang = atan(f.y, max(f.x, 1e-3));
    float t = (ang - (th - .5 * sp)) / sp;
    if (t > -.6 && t < 1.6) {
      float d = length(f);
      float soft = .05 + 14. / (d + 30.);
      float edge = smoothstep(-soft, soft, t) * smoothstep(-soft, soft, 1. - t);
      float fall = smoothstep(0., 10., d) * exp(-d / reach);
      // light travels outward along the fan in slow, broad pulses
      // and the whole fan breathes, slowly brightening and fading like light through a moving cloud
#ifdef PHONE
      float a = edge * fall * (.78 + .22 * sin(d * .018 - tm * .45)) * (.92 + .08 * sin(tm * .42));
#else
      float a = edge * fall * (.81 + .19 * sin(d * .016 - tm * .43)) * (.92 + .08 * sin(tm * .42));
#endif
      L += spec(t + .012 * sin(tm * .15 + d * .004)) * a; A = max(A, a);
    }
  }
  if (near) {
    g = vec2(1. - smoothstep(-.8, .8, sd), exp(-abs(sd) / .9));
    // the bloom where it strikes the glass
    { vec2 e = q - E; float bl = exp(-dot(e, e) / (1.6 * r)) * (.62 + .12 * sin(tm * 1.1)); L += vec3(1.) * bl; A = max(A, bl); }
    // inside the glass the beam crosses and starts to split
    if (g.x > .01) { vec2 ex = X - E; float u = clamp(dot(q - E, ex) / dot(ex, ex), 0., 1.);
      vec2 pr = E + ex * u; float w = 2. + 9. * u; float dd = (q.y - pr.y) / w;
      float a = exp(-dd * dd * 1.5) * g.x * .9; L += mix(vec3(1.), spec(.5 + .5 * clamp(dd, -1., 1.)), u) * a; A = max(A, a); }
    // the glass body: brighter toward the apex, a soft bloom just outside its edges
    L += vec3(1.) * (g.x * (.08 + .24 * smoothstep(c.y + h / 3., c.y - 2. * h / 3., q.y)) + exp(-max(sd, 0.) / 8.) * .11 * step(0., sd));
    // a faint partial reflection off the left face, up and away
    { vec2 dr = vec2(-.3730, -.9278); vec2 re = q - E; float rs = dot(re, dr), rp = abs(dot(re, vec2(-dr.y, dr.x)));
      if (rs > 0. && sd > 0. && rp < 24.) { float b = (exp(-rp * rp / 2.) * .38 + exp(-rp * rp / 30.) * .12) * exp(-rs / 60.) * smoothstep(nR, nR - 34., length(qc)); L += vec3(1.) * b; A = max(A, b); } }
    // light focused on the glass beneath: a small spectral pool under the base, a little to the right
    { vec2 pp = (q - (c + vec2(.45 * r, h / 3. + 5.))) / vec2(1.2 * r, 5.); float pl = exp(-dot(pp, pp)) * (.5 + .1 * sin(tm * .8));
      L += mix(vec3(1.), spec(.5 + .45 * clamp(pp.x, -1., 1.)), .55) * pl; A = max(A, pl * .8); }
    // a slow twinkle on the apex, where the glass catches the key light
    { vec2 ap = q - (c + vec2(0., -2. * h / 3.)); float tw = .72 + .28 * sin(tm * .4);
      float st = (exp(-dot(ap, ap) / 5.) + exp(-abs(ap.x) / .7) * exp(-abs(ap.y) / 9.) * .5 + exp(-abs(ap.y) / .7) * exp(-abs(ap.x) / 9.) * .5) * tw;
      L += vec3(1.) * st; A = max(A, st); }
  }
  return vec4(L, clamp(A, 0., 1.));
}
// lay the prism's light over a colour, never darker than tgt (luminance), then its glass
vec3 shine(vec3 col, vec4 P, vec2 G, float tgt, float k){
  vec3 c = clamp(col * (1. - .5 * P.a * k) + P.rgb * .8 * k, 0., 1.); c = lightUp(c, tgt);
  c = mix(c, vec3(1.), .26 * G.x); return mix(c, vec3(1.), .7 * G.y); }
// keep a colour at least this light (toward the pearl, never grey)
vec3 pale(vec3 c, float tgt){ float L = lum(c), Lb = lum(u_base); if (L >= tgt) return c;
  return u_base + (c - u_base) * clamp((Lb - tgt) / max(Lb - L, 1e-3), 0., 1.); }

// the flowing field: a satin of dyed light. A domain-warped mesh of four dyed lights (the colour) is folded like silk
// (a height field of travelling waves across the flow, lit from the top left): valleys deepen into each light's own
// darker tone, crests catch a white sheen. Everything travels left to right. def = 1 is the defocused read inside glass
// (broad folds only, no sheen). fil returns the sheen, which the glass rims split into fringes.
vec3 field(vec2 q, float def, out float fil){
  vec2 s = q / min(u_org.w, u_org.z * 1.25);
  vec2 p = s * 1.3 - vec2(u_off.x, 0.);
  vec2 w = vec2(vn(p * .62 + vec2(0., u_off.y)), vn(p * .62 + vec2(5.2, 1.3 - u_off.z)));
  p += (w - .5) * 1.8;
  if (u_lite < .5 && def < .5) p += .12 * sin(p.yx * vec2(2.3, 1.9) + 6.2831853 * u_off.zy * 2.);
  // four dyed lights on the corners of a warped colour mesh; the warm pair (apricot, rose) gains weight with the
  // share paid out, the cool pair (periwinkle, sea-glass) at low shares, never to the point of losing either
  float u = smoothstep(.2, .8, vn(p * 1.6 + vec2(11.3, 2.1)));
  float v = smoothstep(.2, .8, vn(p * 1.6 + vec2(-4.7, 17.9)));
  float wA = (1. - u) * (1. - v), wR = u * v, wP = u * (1. - v), wS = (1. - u) * v;
  wA *= wA; wR *= wR; wP *= wP; wS *= wS;
  float bias = (u_warm - .5) * 1.1;
  wA *= 1. + bias; wR *= 1. + bias; wP *= 1. - bias; wS *= 1. - bias;
  vec3 hue = (u_cA * wA + u_cR * wR + u_cP * wP + u_cS * wS) / max(wA + wR + wP + wS, 1e-4);
  hue = clamp(mix(vec3(lum(hue)), hue, 1.12), 0., 1.);
  // silk: long folds running across the flow, bent by the same warp
  vec2 d1 = vec2(.80, 1.60), d2 = vec2(-.55, 1.85);
  float g1 = dot(p, d1), g2 = dot(p, d2), ph = 6.2831853 * u_off.y;
#ifdef PHONE
  ph *= .50;   // the phone's open stage is a large share of its first screen: the folds travel slower there
#else
  ph *= .9;    // the desktop folds breathe slowly: the prism's light is the header's motion
#endif
  float a1 = g1 * 7.4 + ph, a3 = g2 * 4.3 + ph * .7;
  vec2 gr = .62 * 7.4 * cos(a1) * d1 + .30 * 4.3 * cos(a3) * d2;
  if (def < .5) { float a2 = g1 * 11.5 - g2 * 2.3 - ph * 1.4; gr += .16 * cos(a2) * (11.5 * d1 - 2.3 * d2); }
  vec3 n = normalize(vec3(-gr * (def > .5 ? .028 : .05), 1.));
  vec3 L = gL;
  float dif = dot(n, L) - L.z;
  float dens = smoothstep(.06, .80, vn(p * .9 + vec2(7., 3.)));
  vec3 col = mix(u_base, hue, mix(.34, .86, dens));
  // valleys sink into a dusk slate (never violet), crests catch a pearl sheen
  vec3 deep = clamp(mix(hue * vec3(.84, .85, .91), vec3(.47, .52, .64), .16), 0., 1.);
  col = mix(col, deep, clamp(-dif * 2.0, 0., .30));
  col = mix(col, vec3(1., .995, .985), clamp(dif * 1.7, 0., .36));
  if (def > .5) { fil = 0.; return col; }
  vec3 Hv = normalize(L + vec3(0., 0., 1.));
  fil = pow(max(dot(n, Hv), 0.), 90.) * (.35 + .65 * dens) * smoothstep(.004, .03, 1. - n.z);   // sheen on the folds only
  return col;
}

#define CARD(R) if (R.z > 1.) { float d_ = sdR(q, R, 16.); if (d_ < dm) { dm = d_; nn = nR(q, R, 16.); rc = R; lk = 1. - step(4., length(R - u_lift)); } }
#define PAD(R) if (R.z > 1.) { float d_ = sdR(q, R + vec4(-10., -9., 20., 18.), 12.); dp = min(dp, d_); }

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  gL = normalize(vec3(u_kl - q, 900.));
  float W = u_org.z;
  float fil = 0.;
  // the app pass leaves the header to its own sharper canvas while that one is live (a cheap read keeps it filled)
  if (u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 22.) < -2.) { vec3 cf = field(q, 1., fil); gl_FragColor = vec4(cf + dither(), 1.); return; }

  // nearest slab, header pads
  float dm = 1e4, dp = 1e4, lk = 0.; vec2 nn = vec2(0., -1.); vec4 rc = vec4(0.);
  ${cards}
  ${pads}
  float lift = lk * u_m.y;
  float dh = u_hero.z > 1. ? sdR(q, u_hero, 22.) : 1e4;
  // the header's glass plate (the slab proper) sits inside it, leaving an open stage of light: a band along the
  // bottom on desktop, the top of the stacked header on phones
  float dz = u_zone.z > 1. ? sdR(q, u_zone, 16.) : 1e4;
  vec2 nz = u_zone.z > 1. ? nR(q, u_zone, 16.) : vec2(0., -1.);
  float inSide = u_side.z > 1. ? step(sdR(q, u_side, 0.), 0.) : 0.;

  // the pour: the light floods in from the sidebar edge; ahead of its front the page is bare pearl
  float rev = 1., crest = 0.;
  if (u_m.x < .999) {
    float x0 = u_side.z > 1. ? u_side.x + u_side.z : 0.;
    float front = mix(x0 - 160., W + 260., u_m.x) + 38. * sin(q.y * .011 + 1.3);
    float d = q.x - front;
    rev = 1. - smoothstep(-90., 30., d);
    crest = exp(-d * d / 7000.);
  }

  // which glass is this pixel under?
  float rimW = 7., rimS = 12., rimZ = 10.;   // the header bevel is thin, so its open glass reads as one plate, never a box
  float inHero = dh < 0. ? 1. : 0.;
  float inZone = inHero > .5 && dz < 0. ? 1. : 0.;
  float inRim = dm < 0. && dm > -rimW && inHero < .5 ? 1. : 0.;
  float zoneRim = inZone > .5 && dz > -rimZ ? 1. : 0.;
  float heroLip = inHero > .5 && dh > -7. ? 1. : 0.;
  float sideRim = 0.; float sideR = 0.;
  if (inSide > .5) { sideR = (u_side.x + u_side.z) - q.x; sideRim = sideR < rimS ? 1. : 0.; }

  // the open stage (phones) looks through the slab at a closer, finer weave of the light: several dyes in one view
  // (only the stage above the plate: beside and below the plate the glass shows the calm, wide field again)
  float stg = inHero > .5 && inZone < .5 ? (u_zone.z > 1. && u_zone.y > u_hero.y + 40. ? 1. - smoothstep(u_zone.y - 30., u_zone.y + 10., q.y) : 1.) : 0.;
  vec2 qq = mix(q, u_hero.xy + (q - u_hero.xy) * 1.9 + vec2(-140., 60.), stg);
  vec3 col; vec3 fl3 = vec3(0.);
  if (inRim > .5 || zoneRim > .5 || sideRim > .5 || heroLip > .5) {
    // refraction: a rim bends the field from further inside (deeper while scrolling and when lifted) and splits it
    float r = zoneRim > .5 ? 1. + dz / rimZ : inRim > .5 ? 1. + dm / rimW : sideRim > .5 ? 1. - sideR / rimS : 1. + dh / 7.;
    vec2 n = zoneRim > .5 ? nz : inRim > .5 ? nn : sideRim > .5 ? vec2(1., 0.) : vec2(0., -1.);
    float k = r * r * ((zoneRim > .5 ? 40. : 34.) + 34. * u_m.z + 28. * lift);
    float ed = zoneRim > .5 ? -dz : inRim > .5 ? -dm : sideRim > .5 ? sideR : -dh;   // css px inside the glass edge
    k *= smoothstep(0., 3.5, ed);
    vec2 o = -n * k;
#ifdef PHONE
    float f1; col = field(qq + o, 0., f1); fl3 = vec3(f1);
#else
    // two taps: red bends least, blue most, green between (dispersion)
    float f1, f3;
    vec3 c1 = field(qq + o, 0., f1), c3 = c1; f3 = f1;
    if (u_lite < .5) c3 = field(qq + o * 1.5, 0., f3);
    col = vec3(c1.r, mix(c1.g, c3.g, .5), c3.b); fl3 = vec3(f1, mix(f1, f3, .5), f3);
#endif
    // the rim gathers light: chroma up (a card rim sits under the page veil and the slab's white), a bright lip
    col = u_base + (col - u_base) * (inRim > .5 || sideRim > .5 ? 1.45 : 1.2);
    if (inRim > .5) col = lightUp(col, .74);
    else if (zoneRim > .5 || heroLip > .5) col = mix(col, lightUp(col, .84), .6);   // the header's own bevel stays calm   // the low-res canvas spreads a rim a few px into the gutter: never darker than a label can sit by
    col = mix(col, vec3(1.), pow(r, 5.) * .3 * smoothstep(0., 1.5, ed));
  } else {
    float def = inZone > .5 || dm < -rimW - 2. ? 1. : 0.;
    col = field(qq, def, fil); fl3 = vec3(fil);
  }
  // filaments of light (white, slightly cool), split into fringes where a rim bends them
  // the sheen carries a faint nacre (thin-film) iridescence: champagne, then pearl blue, as it crosses a fold
  vec3 nac = .82 + .18 * cos(6.2831853 * (q.x * .0011 + q.y * .0007 + u_off.y * .6 + vec3(0., .33, .67)));
  col += min(fl3, vec3(.8)) * nac * vec3(.27, .27, .29);

  // the pour reveals the field and leaves a bright crest
  col = mix(u_base, col, rev);
  col = mix(col, mix(clamp(u_base + (col - u_base) * 1.8, 0., 1.), vec3(1.), .45), crest);

  // slabs: coloured light pooled beneath each, a crisp specular bloom on the edges facing the key light
  if (dm > 0. && inHero < .5) {
    float dps = sdR(q - vec2(0., 10. + 6. * lift), rc, 18.);
    float fall = 24. + 16. * lift;
    float pool = exp(-max(dps, 0.) / fall) * rev;
    vec3 sat = clamp(u_base + (col - u_base) * (1.45 + .6 * lift), 0., 1.);
    col = mix(col, sat, pool * (.34 + .3 * lift));
    // caustics: the light the slab focuses dances in a fine bright net just below it (it moves with the card)
    if (pool > .05) {
      float cl = caustic((q - rc.xy) / 34. + vec2(-u_off.x * 4., 0.), u_off.y * 9. + rc.x * .01);
      float below = .3 + .7 * smoothstep(-24., 8., q.y - (rc.y + rc.w));
      vec3 ct = mix(vec3(1.), lightUp(spec(fract((q.x - rc.x) / max(rc.z, 1.) * .9 + u_off.y * 3.)), .7), .55);
      col = mix(col, mix(sat, ct, .75), clamp(cl * 1.6, 0., 1.) * pool * below * (.85 + .3 * lift));
    }
    col *= 1. - (.045 + .03 * lift) * exp(-dm / 3.5);   // contact: the glass sits on the page
    vec2 cc = rc.xy + .5 * rc.zw; vec2 Ld = normalize(u_kl - cc + vec2(.001));
    float face = clamp(dot(nn, Ld), 0., 1.);
    col = mix(col, vec3(1.), exp(-dm / 6.) * face * face * .5 * rev);
  }
  if (inRim > .5) {
    { vec2 cc = rc.xy + .5 * rc.zw; vec2 dd = (q - cc) / (.5 * rc.zw); float a = atan(dd.y, dd.x);
      float gp = pow(.5 + .5 * cos(a - u_time * .33 - rc.x * .013 - rc.y * .009), 22.);
      col = mix(col, lightUp(spec(clamp(-dm / rimW, 0., 1.)), .76), gp * .6 * rev); }
    vec2 cc = rc.xy + .5 * rc.zw; vec2 Ld = normalize(u_kl - cc + vec2(.001));
    float r = 1. + dm / rimW;
    col = mix(col, vec3(1.), pow(r, 8.) * clamp(dot(nn, Ld), 0., 1.) * .6);
  }
  if (dh > 0. && dm > 0. && u_hero.z > 1.) {
    float dps = sdR(q - vec2(0., 12.), u_hero, 22.);
    float pool = exp(-max(dps, 0.) / 30.) * rev;
    vec3 sat = clamp(u_base + (col - u_base) * 2.3, 0., 1.);
    col = mix(col, sat, pool * .62);
    col *= 1. - .05 * exp(-dh / 4.);
    if (pool > .05) {
      float cl = caustic((q - u_hero.xy) / 38. + vec2(-u_off.x * 4., 0.), u_off.y * 9.);
      col = mix(col, mix(sat, vec3(1.), .6), cl * pool * (.3 + .7 * smoothstep(-24., 8., q.y - (u_hero.y + u_hero.w))));
    }
  }
  // the header plate's edge: a specular line where the glass begins, and a pool of light thrown onto the stage
  if (inHero > .5 && dz > 0.) {
    float sdn = exp(-max(sdR(q - vec2(0., 8.), u_zone, 16.), 0.) / 22.);
    col = mix(col, clamp(u_base + (col - u_base) * 2., 0., 1.), sdn * .55);
    col *= 1. - .05 * exp(-dz / 3.);
  }

  // the page wave (a page or tab change): one band of light flows left to right through every slab
  if (u_wv.y > .001) {
    float wb = exp(-pow((q.x - u_wv.x) / 150., 2.)) * u_wv.y;
    float onRim = inRim > .5 || zoneRim > .5 || heroLip > .5 ? 1. : 0.;
    col = mix(col, vec3(1.), wb * mix(.12, .55, onRim));
    if (onRim > .5) col = u_base + (col - u_base) * (1. + .6 * wb);
  }
  // the pour lights each rim as the flow reaches it
  if ((inRim > .5 || zoneRim > .5) && u_m.x < .999) col = mix(col, vec3(1.), crest * .6);

  // ── the prism (the header's focal light): between the verdict and the indices on desktop, on the open stage on phones
  vec4 PR = vec4(0.); vec2 PG = vec2(0.); vec2 prC = vec2(-1e4); float prR = 0.;
  if (inHero > .5) {
#ifdef PHONE
    float sh = u_zone.z > 1. ? u_zone.y - u_hero.y : 0.;
    if (sh > 80. && q.y < u_zone.y + 30.) { float r = min(30., sh * .23); vec2 c = vec2(u_hero.x + u_hero.z * .34, u_hero.y + sh * .5 + r * .29);
      prC = c; PR = prism(q, c, r, normalize(vec2(1., -.2)), u_hero.x - 30., .15 + .025 * sin(u_time * .08), .6 + .03 * sin(u_time * .06 + 1.), 460., u_time, PG);
      PR *= smoothstep(u_zone.y + 30., u_zone.y + 6., q.y); }   // the plate below the stage never pays for the prism
#else
    if (u_p1.z > 1. && u_p0.z > 1.) { float gl = u_p0.x + u_p0.z, gr = u_p1.x;
      float r = clamp((gr - gl - 44.) * .5, 0., min(42., u_zone.w * .34));
      vec2 c = vec2(.5 * (gl + gr), u_zone.y + .5 * u_zone.w + r * .29);
      prC = c; prR = r; PR = prism(q, c, r, normalize(vec2(1., -.14)), gl - 30., .13 + .02 * sin(u_time * .07), .36 + .02 * sin(u_time * .053 + 1.), 820., u_time, PG); }
#endif
  }

  // ── zones ──
  if (inZone > .5) {
    // the header plate: frosted glass, the field pale under the four text blocks (feathered, never a box)
#ifdef PHONE
    float m = smoothstep(2., 46., dp);   // a wide feather: the calm glass under the figures never shows a box edge
#else
    float m = smoothstep(4., 30., dp);   // desktop: the frosted inlays are set into a slab of living light
#endif
    vec3 calmc = mix(lightUp(col, .905), vec3(1.), .14);    // under the four text blocks: pale frosted glass that still breathes
    vec3 glassc = clamp(u_base + (col - u_base) * 1.08, 0., 1.);   // between them: the field, defocused, a little richer
    float open = smoothstep(16., 120., dp) * smoothstep(0., 46., -dz);
#ifndef PHONE
    if (prR > 1.) { vec2 hv = (q - prC) / vec2(prR * 2.3, prR * 1.9); float halo = exp(-dot(hv, hv));
      glassc = mix(mix(calmc, glassc, .25), lightUp(clamp(u_base + (col - u_base) * 1.12, 0., 1.), .74), halo); }
#endif
    vec3 inner = mix(calmc, glassc, m);
    // in the open glass, away from the figures, the slab focuses the light into a slow caustic net
    // (light only ever adds here, and the ramp is wide, so the open glass never reads as a box)
    if (open > .01) { vec3 cs = slabLight(q, u_zone);
      // only the bright threads of the net show (its mean is taken out), so the open glass keeps its tone
#ifdef PHONE
      inner += open * (max(cs - vec3(.10), 0.) * vec3(.70, .68, .63) + (cs - vec3(cs.g)) * .40); }
#else
      inner += open * (max(cs - vec3(.10), 0.) * vec3(.9, .87, .82) + (cs - vec3(cs.g)) * .6); }
#endif
    inner = shine(inner, PR, PG, mix(.885, .56, m), mix(.6, 1., m));
    // each text block sits on a frosted inlay with a crisp specular edge (top-left lit, lower-right in shade)
    if (dp < 9. && dp > -6.) { float e = exp(-abs(dp + 1.) / 1.4); inner = mix(inner, vec3(1.), e * .22); }
    col = zoneRim > .5 ? mix(inner, mix(col, vec3(1.), .04), smoothstep(.05, .7, 1. + dz / rimZ)) : inner;
    // a slow specular streak travels along the plate's top edge
    if (u_m.w > -999.) { float sx = q.x - u_m.w; float sy = q.y - u_zone.y;
      col = mix(col, vec3(1.), exp(-sx * sx / 5000.) * exp(-sy * sy / 30.) * .9); }
    col = mix(col, vec3(1.), exp(-max(q.y - u_zone.y - 1., 0.) / 2.5) * .65 * smoothstep(0., 1.5, q.y - u_zone.y));
  } else if (inHero > .5) {
    // the open stage: the field at full strength (it never carries text), the slab's caustic net laid over it
    col = clamp(u_base + (col - u_base) * mix(.9, 1.3, stg), 0., 1.);
    col = mix(pale(col, .80), col, stg);
#ifndef PHONE
    { vec3 cs = slabLight(q, u_hero); col += (cs * vec3(.34, .33, .31) + (cs - vec3(cs.g)) * .25) * smoothstep(0., 18., -dh) * mix(.3, 1., stg); }
#endif
    // (phones: the prism's beam and fan are the stage's light; the caustic net is left out to keep a phone cool)
    col = shine(lightUp(col, mix(.70, .82, stg)), PR, PG, .52, .88);
    col = mix(col, vec3(1.), exp(-max(-dh, 0.) / 2.) * .6);
  } else if (inSide > .5) {
    // the sidebar: frosted pearl glass; pale under the labels, thinner in the free glass around them
    // feathered over ~26 css px, so the low-resolution app canvas never shows a step under the labels
    float navCap = 0.;
    if (u_navr.z > 1.) navCap = max(navCap, 1. - smoothstep(-6., 20., sdR(q, u_navr, 0.)));
    if (u_acct.z > 1.) navCap = max(navCap, 1. - smoothstep(-2., 24., sdR(q, u_acct, 0.)));
    if (u_brand.z > 1.) navCap = max(navCap, 1. - smoothstep(-2., 22., sdR(q, u_brand, 0.)));
    vec3 frost = vec3(.965, .969, .984);
    if (sideRim > .5) { float r = 1. - sideR / rimS; col = mix(pale(col, .72), frost, .18); col = mix(col, vec3(1.), pow(r, 6.) * .7); }
    else col = mix(mix(pale(col, .79), frost, .24), mix(pale(col, .83), frost, .46), navCap);
    col = mix(col, vec3(1.), exp(-max(sideR - 12., 0.) / 1.2) * step(12., sideR) * .5);
  } else if (inRim < .5 && dm > 0.) {
    // gutters: under the page veil; never darker than a muted label can sit on (lifted toward white, so the light keeps
    // its colour: luminous, never milky)
    col = lightUp(col, .83);
  } else if (dm < -rimW) {
    // slab interiors sit under their frosted plates; kept light so the low-res canvas never bleeds a dark dye past a rim
    col = lightUp(col, .80);
  }
  // touch: light blooms under the finger (phones)
  if (u_lt.z > .002) { vec2 dd = (q - u_lt.xy) / 120.; col = mix(col, vec3(1.), exp(-dot(dd, dd)) * .35 * u_lt.z); }
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`;

export const __lumen = { LUMEN, N_CARDS, N_PADS };   // test hook
let cache = null;

export default function aurora() {
  if (cache) return cache;
  const K = "aurora", H = `html[data-theme="${K}"]`;
  // palette: pearl and ink; the colour lives in the light
  const PAGE = "#EDEEF2", SIDE = "#F3F4F7", SURF = "#FFFFFF", HI = "#F3F4F8";
  const INK = "#17181D", INK2 = "#2A2C33", APR = "#E9BF97", PERI = "#9AA7D3", SEA = "#9DCBBF", ROSE = "#CBB6D2";
  const GOLD = "#9A5A24", TEXT = "#111318", SOFT = "#2B2F3A", MUTED = "#4B5060", DIM = "#565B6B";
  const K0 = (a) => `rgba(17,19,24,${a})`, W = (a) => `rgba(255,255,255,${a})`;
  // fixed data colours of the app (risk levels, RACI letters, avatars, WhatsApp, badges) deepened for ink-on-pearl
  const RECOLOR = [["37, 211, 102", "#0B7A3B"], ["242, 169, 59", "#8A520C"], ["232, 166, 60", "#8A5405"], ["216, 176, 74", "#735405"],
    ["217, 138, 43", "#8A520C"], ["34, 196, 168", "#08705F"], ["74, 155, 224", "#1F5FA0"], ["229, 72, 77", "#A8222B"], ["14, 143, 110", "#0A7459"],
    ["185, 116, 10", "#875205"], ["255, 107, 107", "#B42328"], ["240, 106, 106", "#B42328"], ["178, 106, 16", "#8F5408"], ["196, 122, 61", "#8F5220"]];
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;
  const HERO_LIVE = `${H}[data-living-hero="gl"], ${H}[data-living-hero="still"], ${H}[data-living-hero="paused"]`;

  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const SLAB = `${H} [data-lm-slab]`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const SORA = "'Sora','Inter Tight',system-ui,sans-serif", TIGHT = "'Inter Tight','Inter',system-ui,sans-serif";
  const TINT = "rgba(64,74,120,.20)";   // shadows are tinted by the field, never grey
  const SPEC = `inset 0 1px 0 ${W(.95)}, inset -1px -1px 0 ${W(.55)}, inset 0 0 0 1px var(--edge, ${W(.45)})`;
  const SHADOW = `${SPEC}, 0 1px 1px rgba(52,60,100,.06), 0 18px 36px -22px ${TINT}`;

  cache = {
    key: K, name: "Lumen", mode: "light", group: "2.0",
    blurb: "A beam of white light enters a glass prism in the header and fans into a slow, living spectrum. Every card is a glass slab bending the flowing light, which warms as more of the released budget is paid out.",
    swatch: { side: "#F3F4F7", page: PAGE, hero: "#FFFFFF", accent: GOLD, line: PERI },
    fonts: [font("Sora", "v2/aurora-sora.woff2", "100 800"), font("Inter Tight", "v2/inter-tight.woff2", "100 900"), font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800")],
    font: { display: SORA, body: TIGHT, mono: "'JetBrains Mono','Geist Mono',monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.025em" },
      h1: { fontWeight: 600, letterSpacing: "-0.02em" }, h2: { fontWeight: 600, letterSpacing: "-0.02em" },
      h3: { fontFamily: TIGHT, fontWeight: 650 },
      metricXL: { fontFamily: TIGHT, fontWeight: 620, letterSpacing: "-0.025em", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: TIGHT, fontWeight: 620, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: TIGHT, fontWeight: 620, fontVariantNumeric: "tabular-nums lining-nums" },
      label: { fontFamily: TIGHT, fontWeight: 600, fontSize: 10.5, letterSpacing: "0.06em" },
      mono: { fontFeatureSettings: "'zero' 1" },
    },
    r: { sm: 8, md: 12, lg: 18, xl: 24 },
    brand: { blue: INK, blueBright: INK2, gold: GOLD, goldDeep: "#7E4718", goldText: "#8A5A08", blueText: "#2459C9" },
    data: { positive: "#127A55", info: "#2459C9", warning: "#8A5A08", danger: "#B8322E", neutral: "#5A5F6E", violet: "#6447C9", cyan: "#0D6E7E" },
    dataText: { positive: "#0C5F42" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: SURF, surfaceHi: HI, surfaceFloat: SURF, surfaceOver: SURF, glass: SURF,
      sidebar: SIDE, sidebarFg: TEXT, sidebarFgSoft: MUTED, sidebarFgOn: TEXT, sidebarName: TEXT,
      sidebarBorder: K0(.07), sidebarHover: W(.6), sidebarLogoFilter: "none",
      header: "rgba(237,238,242,0.80)",
      border: K0(.08), borderStrong: K0(.14), borderAccent: K0(.24),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: K0(.12), inputFocus: "#2459C9",
      rowAlt: "transparent", rowHover: "rgba(154,167,211,.10)", rowActive: "rgba(154,167,211,.16)",
      shadowSm: `0 1px 2px rgba(52,60,100,.08)`,
      shadow: SHADOW,
      shadowLg: `${SPEC}, 0 30px 60px -28px rgba(64,74,120,.32)`,
      glowSoft: (c) => `0 0 0 1px ${c}2E, 0 10px 26px -12px ${c}55`,
      glowRingHover: (c) => `0 0 0 1px ${c}55, 0 14px 30px -12px ${c}55`,
      wash: "14", washStrong: "24", badge: "1C", ring: "4D", glow: "38",
      goldText: "#8A5A08", cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(255,255,255,0.55)", heroBorder: W(.9),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: K0(.10), heroAccent: "#17181D",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: INK, blueBright: INK2, gold: GOLD,
    },
    css: chrome2(K, {
      tip: SURF, navActive: W(.9), navShadow: `inset 0 1px 0 #FFFFFF, 0 1px 2px rgba(52,60,100,.10), 0 8px 18px -10px ${TINT}, 0 0 0 1px ${K0(.05)}`, navOn: TEXT,
      rail: `linear-gradient(180deg, ${APR}, ${ROSE} 45%, ${PERI})`, railGlow: `0 0 10px rgba(203,182,210,.7)`, tile: "transparent", icon: INK, hoverIcon: INK, hoverTile: "transparent",
      tabOn: INK, tabArt: "",
    }) + livingCss(K, { see: { shell: "transparent", page: "rgba(237,238,242,.30)" }, tilt: false }) + enterCss(K, { rise: 6, ms: 640, step: 40, ease: SINE }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: rgba(154,167,211,.45); color: ${TEXT}; }
${H} { --edge: ${W(.45)}; --warm: .5; }
${H} body > canvas { animation: lmIn .6s ${SINE} both; }
${H} .pmo-scan > canvas { animation: lmIn .6s ${SINE} both; }
@keyframes lmIn { from { opacity: 0 } }

/* ── the canvas draws the sidebar glass and the header while it is live ── */
${LIVE} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${LIVE} [data-sidebar] { background: ${SIDE} !important; } }
${H} [data-tour="hero"] { transition: background-color .6s ${SINE}; }
${LIVE} [data-tour="hero"] { background: rgba(255,255,255,.18) !important; }
${HERO_LIVE} { --lm-hero: 1; }
${H}[data-living-hero="gl"] [data-tour="hero"], ${H}[data-living-hero="still"] [data-tour="hero"], ${H}[data-living-hero="paused"] [data-tour="hero"] { background: transparent !important; }

/* ── sidebar: frosted pearl glass with a thick refracting right edge ── */
${H} [data-sidebar] { border-right: none !important; box-shadow: 1px 0 0 ${W(.9)}, 10px 0 30px -18px ${TINT} !important; }
${H} [data-sidebar]::before { background: linear-gradient(90deg, transparent calc(100% - 1px), ${W(.95)}); }
${H} [data-sidebar] [data-nav] { position: relative; transition: background-size .45s ${SINE}, color .24s ${SINE} !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]) { background: linear-gradient(90deg, ${W(.92)}, ${W(.55)} 70%, ${W(0)}) 0 0 / 0% 100% no-repeat !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background-size: 100% 100% !important; }
${H} [data-sidebar] [data-nav] > div { transition: transform .5s ${SPRING}; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { transform: translateX(2px); }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 10px !important; bottom: 10px !important; border-radius: 0 3px 3px 0 !important; }
${H} [data-sidebar] [data-nav] svg { color: ${MUTED}; }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: #FFFFFF !important; border-color: ${K0(.10)} !important; color: ${SOFT} !important; box-shadow: 0 2px 8px -2px ${TINT} !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${APR}, ${ROSE} 50%, ${PERI}) !important; color: ${TEXT} !important; box-shadow: 0 0 0 2px #FFFFFF, 0 6px 14px -6px ${TINT} !important; font-family: ${SORA} !important; }
${H} [data-role-label] { color: ${SOFT} !important; background: ${W(.8)} !important; box-shadow: inset 0 0 0 1px ${K0(.08)}; }
${H} [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${APR}, ${PERI}) !important; }
${H} [data-tour="account-tools"] > div { background-color: ${W(.55)}; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: ${MUTED} !important; }

/* ── phone tab bar: a thick glass bar over its own flowing light (CSS only) ── */
${H} #pmo-bottom-tabs { background: transparent !important; border-top: none !important; box-shadow: 0 -10px 30px -18px ${TINT} !important; }
${H} #pmo-bottom-tabs::before { inset: -40%; background:
  radial-gradient(38% 60% at 22% 40%, rgba(233,191,151,calc(.35 + var(--warm) * .5)), transparent 70%),
  radial-gradient(40% 70% at 70% 55%, rgba(154,167,211,calc(.85 - var(--warm) * .45)), transparent 70%),
  radial-gradient(36% 60% at 48% 30%, rgba(157,203,191,.7), transparent 72%),
  radial-gradient(30% 50% at 90% 30%, rgba(203,182,210,calc(.3 + var(--warm) * .5)), transparent 72%), ${PAGE};
  animation: lmTabFlow 24s ${SINE} infinite alternate; will-change: transform; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: linear-gradient(180deg, ${W(.62)}, ${W(.50)}); box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${W(.5)}, inset 0 6px 10px -8px ${W(1)}; }
@keyframes lmTabFlow { 0% { transform: translate3d(-8%, 0, 0) } 50% { transform: translate3d(4%, -6%, 0) } 100% { transform: translate3d(9%, 3%, 0) } }
${H} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${W(.9)}, transparent 75%) !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${INK} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs button { color: ${MUTED} !important; }
${H} #pmo-bottom-tabs button.pmo-hot { color: ${INK} !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(40,42,60,.32) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: pearl glass, one specular hairline ── */
${H} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, ${W(1)}, ${W(.6)} 40%, ${K0(.06)}); }
${H} [data-tour="page-title"] { font-family: ${SORA} !important; font-weight: 600 !important; letter-spacing: -0.025em !important; }
${H} [data-pt="toolbar"] { background: rgba(237,238,242,.9) !important; }

/* ── the dashboard header: the thickest slab ── */
${H} [data-tour="hero"] { border-color: ${W(.95)} !important; box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${W(.6)}, 0 2px 2px rgba(52,60,100,.05), 0 30px 60px -32px rgba(64,74,120,.38) !important; }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] .pmo-verdict { font-family: ${SORA} !important; font-weight: 600 !important; letter-spacing: -0.025em; }
@media (min-width: 900px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 34px !important; } }
${H} .pmo-verdict::before { animation: none; opacity: .16; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.4s ease-in-out infinite; }
${H} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
/* the climax of the Pour: one 400 ms coloured light sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${H}[data-lm-sweep] [data-tour="hero-total"] > div:nth-child(2), ${H}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${H}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: ${TEXT}; background: linear-gradient(100deg, var(--c) 0 38%, #4A57B0 45%, #A8622A 50%, #7A4E6A 55%, var(--c) 62% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text; }
${H}[data-lm-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: lmSweep .4s linear both; }
${H}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { color: transparent !important; animation: lmSweep .4s linear .12s both; }
${H}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { color: transparent !important; animation: lmSweep .4s linear .24s both; }
${H}[data-lm-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${MUTED}; }
@keyframes lmSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── slabs: a translucent rim (the canvas bends the light inside it) around a frosted interior plate ── */
${CARDS}, ${SLAB}, ${H} [data-tour="projects-hero"], ${PHDR} {
  background: ${W(.20)} !important; border-color: transparent !important; isolation: isolate;
  box-shadow: ${SHADOW} !important; }
${H} [data-lm-pos] { position: relative; }
${each(CARDS, "::before")}, ${SLAB}::before, ${H} [data-tour="projects-hero"]::before, ${PHDR}::before {
  content: ""; position: absolute; inset: 6px; border-radius: 12px; z-index: -1; pointer-events: none; opacity: 1 !important; transform: none;
  background: ${W(.88)} !important; box-shadow: 0 0 0 .5px ${K0(.05)}, 0 1px 3px rgba(52,60,100,.12), inset 0 1px 0 #FFFFFF; transition: none; }
${H} [data-lm-slab="t"]::before { background: ${W(.92)} !important; }
${H} [data-lm-slab][data-lm-tight]::before { inset: 3px; border-radius: 12px; }
${H} [data-tour="projects-hero"]::before { background: ${W(.80)} !important; }
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR} > *:not(.pmo-drift) { position: relative; }
/* KPI and health cards: a field-tinted top hairline, a specular layer that tilts (the plate and figures stay flat),
   and a soft white bloom that follows the pointer inside the rim only */
${CARDS} { transition: box-shadow .5s ${SINE} !important; transform: none !important; }
${H} [data-tour="kpi-strip"] > div > div > div[style*="height: 2px"][style*="top: 0px"], ${H} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] {
  left: 18px !important; right: 18px !important; top: 4px !important; border-radius: 2px; opacity: .9 !important; }
${each(CARDS, "::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1; padding: 6px;
  background:
    radial-gradient(140px circle at var(--spot-x, 50%) var(--spot-y, 0%), ${W(.95)}, ${W(0)} 70%),
    linear-gradient(125deg, ${W(.0)} 30%, ${W(.75)} 46%, ${W(.0)} 60%) calc(60% - var(--spot-x, 80px) * .4) 0 / 240% 100% no-repeat;
  -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  opacity: 0; transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: opacity .45s ${SINE}; }
${H} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${H} [data-tour="health-cards"] > div > div[data-spot]::after, ${H} [data-kpi] > div[data-spot]::after { opacity: 1; }
${H} [data-kpi] > div[data-spot], ${H} [data-tour="kpi-strip"] > div > div[data-spot] { box-shadow: ${SPEC}, 0 2px 3px rgba(52,60,100,.06), 0 28px 44px -24px rgba(64,74,120,.34) !important; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .05em !important; }
${H} .pmo-near[style*="0px 0px 0px 4px"] { box-shadow: ${SPEC}, 0 0 0 2px ${INK}, 0 20px 36px -22px ${TINT} !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 14px; right: 14px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: #FFFFFF !important; border-color: ${K0(.10)} !important; z-index: 2; }
  /* KPI labels keep the card's full width: the icon floats in the top-right corner and the pencil takes its place on
     hover; the label may use a third line, so no word is ever cut */
  ${H} [data-kpi] .pmo-near > div:has(> div > div[title]) { position: relative; padding-right: 28px; }
  ${H} [data-kpi] .pmo-near > div:has(> div > div[title]) > div > div:first-child:not([title]) { position: absolute; right: 0; top: -3px; width: 24px !important; height: 24px !important; }
  ${H} [data-kpi] .pmo-near > div:has(> div > div[title]) > button[aria-label^="Edit "] { top: -4px; right: -2px; width: 28px !important; height: 28px !important; }
  ${H} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .03em !important; -webkit-line-clamp: 3 !important; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* the dashboard gaps widen so the light shows between the slabs */
/* (narrower windows keep a 12 px gap so no figure is ever cut: a card is never narrower than 140 px) */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 12px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${H} .raci-card { background: ${W(.9)} !important; }
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${K0(.08)} !important; box-shadow: inset 0 1px 0 #FFFFFF, 0 0 0 .5px ${W(1)}, 0 24px 48px -20px rgba(52,60,100,.35) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} button { transition: scale .35s ${SPRING}, background-color .2s, color .2s, box-shadow .3s !important; }
${H} button:active { scale: .975; }
${H}[data-calm] button:active { scale: none; }
/* loose text in the gutters sits on a feathered scrim plate */
${H} [data-tour="tab-strip"] { background: radial-gradient(130% 160% at 35% 50%, rgba(237,238,242,.84) 55%, rgba(237,238,242,.55) 80%, transparent); border-radius: 14px; border-bottom-color: ${K0(.06)} !important; isolation: isolate; }
${H} .pmo-page h2, ${H} .pmo-page h3 { text-shadow: 0 0 12px rgba(237,238,242,.95), 0 0 2px rgba(237,238,242,.9); }

/* ── tab strip: the indicator is a small glass capsule that slides on a spring ── */
${H} [data-tour="tab-strip"] > div:last-child { top: 5px !important; bottom: 5px !important; height: auto !important; z-index: -1; border-radius: 12px !important;
  background: linear-gradient(180deg, ${W(.98)}, ${W(.86)}) !important;
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${W(.6)}, 0 0 0 1px ${W(.9)}, 0 0 0 2px rgba(154,167,211,.22), 0 8px 16px -8px ${TINT} !important;
  transition: left .62s ${SPRING}, width .62s ${SPRING} !important; }
${H} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; transition: color .3s ${SINE} !important; }

/* ── projects register: a header plate, and a band of light that flows across the row under the pointer ── */
${H} table { font-feature-settings: 'tnum', 'lnum'; }
${H} .pmo-page table { background-color: ${W(.95)}; }
${H} table thead th { background: ${HI} !important; color: ${MUTED} !important; font-family: ${TIGHT} !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .06em !important; box-shadow: inset 0 -1px 0 ${K0(.08)}, inset 0 1px 0 #FFFFFF !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${K0(.055)} !important; }
${H} table tbody tr > td { background-image: linear-gradient(90deg, transparent, rgba(154,167,211,.16) 35%, rgba(233,191,151,.14) 65%, transparent); background-size: 300% 100%; background-position: 100% 0; background-repeat: no-repeat;
  transition: background-position .5s ${SINE}, background-color .3s ${SINE} !important; }
${H} table tbody tr:hover > td { background-position: 0 0; }
${H} table td[style*="monospace"], ${H} table td code { color: ${SOFT} !important; }

/* ── charts: field hues deepened for contrast, a soft tinted glow, draw-in on the flow beat, a glass bead at the end ── */
${H} .recharts-cartesian-grid line { stroke: ${K0(.07)} !important; stroke-dasharray: 2 6; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 3px 5px rgba(64,74,120,.28)); }
${H} #pmoActualFill stop:first-child { stop-opacity: .26; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .12; }
${H} .recharts-bar-rectangle { filter: drop-shadow(0 4px 6px rgba(64,74,120,.18)); }
${H} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(154,167,211,.10) !important; stroke: rgba(154,167,211,.3); }
${H} .recharts-reference-line line { stroke: ${GOLD} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: #FFFFFF !important; stroke: ${PERI} !important; stroke-width: 2.5px; filter: drop-shadow(0 2px 3px rgba(64,74,120,.45)); }
${H}[data-enter] .recharts-line-curve, ${H}[data-enter] .recharts-area-curve, ${H}[data-enter] .recharts-area-area, ${H}[data-enter] .recharts-bar-rectangles { animation: lmDraw .9s ${SINE} .12s backwards; }
@keyframes lmDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a light flows along the cumulative line every 12 s (a small element on the line's own path: no SVG repaint) */
${H} .lm-bead { position: absolute; left: 0; top: 0; width: 64px; height: 4px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, ${W(0)}, ${W(.95)} 80%, #FFFFFF); box-shadow: 0 0 6px 1px rgba(233,191,151,.75), 0 0 14px 2px rgba(154,167,211,.45);
  offset-rotate: auto; offset-anchor: 100% 50%; offset-distance: 0%; }
${H} .lm-bead.lm-go { will-change: transform, opacity; animation: lmBead 3.4s ${SINE} 1 both; }
@keyframes lmBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 86% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }
/* the ink is for controls; where the app uses the brand colour as a data series it becomes deep periwinkle */
${H} svg stop[stop-color="#17181D"] { stop-color: #4A57B0; }
${H} svg [stroke="#17181D"] { stroke: #4A57B0; }
${H} svg [fill="#17181D"] { fill: #4A57B0; }
${H} .recharts-surface stop[stop-color="#8A5A08"] { stop-color: #E0824F; }
${H} .recharts-surface [fill="#8A5A08"] { fill: #E0824F; }
${H} .pmo-page div[style*="background: rgb(23, 24, 29)"], ${H} .pmo-page span[style*="background: rgb(23, 24, 29)"] { background: linear-gradient(90deg, #4A57B0, #7D88C4) !important; }
${H} .pmo-page div[style*="background: linear-gradient(90deg, rgb(23, 24, 29)"]:not([data-tour="tab-strip"] > div) { background: linear-gradient(90deg, #4A57B0, #8E9CCB) !important; }
/* ghost buttons over the light get a frosted pill */
${H} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${W(.9)} !important; }
${H} .pmo-page button[style*="background: rgba("]:not([data-tab]) { background-image: linear-gradient(${W(.9)}, ${W(.9)}) !important; }
/* primary buttons are ink: white text, a magnet */
${H} button[style*="background: rgb(23, 24, 29)"] { color: #FFFFFF !important; box-shadow: inset 0 1px 0 ${W(.18)}, 0 8px 18px -10px rgba(23,24,29,.6) !important; }

/* ── legibility: every word and control readable against what is really behind it, in every frame ── */
${RECOLOR.map(([c, to]) => `${H} :where([style^="color: rgb(${c})"], [style*="; color: rgb(${c})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *)) { color: ${to} !important; }`).join("\n")}
/* quiet hints and row actions rest at full strength in a soft ink (they were 40-55 % ghosts); Delete reddens only under the pointer */
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; color: ${MUTED} !important; }
${H} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${H} td button[aria-label="Edit project"] { color: ${MUTED} !important; }
${H} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${MUTED} !important; }
${H} tbody tr:hover button[aria-label="Delete project"] { color: #B42328 !important; }
${H} [data-kpi] button[aria-label^="Edit"] { color: ${MUTED} !important; }
/* the unread dot: copper with white figures, its pulse is a ring of light (the figure never fades) */
@keyframes lmDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(154,90,36,.45); } 60% { box-shadow: 0 0 0 5px rgba(154,90,36,0); } }
${H} .past-dot { animation: lmDot 2.6s ${SINE} infinite !important; opacity: 1 !important; color: #FFFFFF !important; background: ${GOLD} !important; }
${H}[data-calm] .past-dot { animation: none !important; }
${H} [style*="color: rgb(26, 18, 6)"] { color: #FFFFFF !important; }
${H} button[style*="background: rgb(24, 80, 120)"] { background: ${INK} !important; color: #FFFFFF !important; box-shadow: inset 0 1px 0 ${W(.18)}, 0 8px 18px -10px rgba(23,24,29,.6) !important; }
${H} [data-tour="hero"] div[style*="width: 1px"][style*="align-self: stretch"] { background: linear-gradient(180deg, ${W(0)}, ${W(.95)} 30%, ${W(.95)} 70%, ${W(0)}) !important; box-shadow: 1px 0 0 rgba(64,74,120,.10); }
/* loose captions in the gutters sit on small frosted plates */
${H} [data-tour="risk-header"] { width: fit-content; padding: 2px 10px; margin-left: -10px; border-radius: 999px; background: ${W(.82)}; box-shadow: inset 0 0 0 1px ${W(.9)}, 0 4px 12px -8px ${TINT}; }
${H} .pmo-page button.pmo-btn[style*="width: 100%"][style*="background: none"] { background: linear-gradient(90deg, ${W(.88)}, ${W(.72)} 55%, ${W(0)}) !important; border-radius: 10px !important; padding: 6px 10px !important; margin-bottom: 6px; }
/* Updates: the list is a pane of frosted pearl glass, the reading pane a thinner glass over the light */
${H} [data-tour="updates-list"] { background: linear-gradient(180deg, ${W(.95)}, ${W(.9)}) !important; box-shadow: inset -1px 0 0 ${K0(.06)}, 8px 0 24px -18px ${TINT}; }
${H} [data-tour="updates-thread"] { background: ${W(.58)} !important; }
${H} [data-tour="updates-list"] button[data-tour^="updates-tab-"] { color: ${SOFT} !important; }
${H} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid"]:not([style*="transparent"]) { color: ${TEXT} !important; border-bottom-color: ${GOLD} !important; }

/* ── reduced motion: the still frame ── */
${H}[data-calm] #pmo-bottom-tabs::before, ${H}[data-calm] .lm-bead { animation: none !important; }
${H}[data-calm] .lm-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding-top: 172px !important; padding-bottom: 22px !important; }
  /* phone KPI labels keep their full width: the pencil moves to the card's foot, beside "View projects" */
  ${H} [data-kpi] .pmo-near { position: relative; }
  ${H} [data-kpi] .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: auto !important; right: 12px; bottom: 10px; width: 28px !important; height: 28px !important; z-index: 2; }
  ${H} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .03em !important; -webkit-line-clamp: 3 !important; overflow-wrap: normal; }
}
`,
    live(o) {
      pointer(o);
      alive(o, { see: PAGE, tiltMax: 3, magnet: 'button[style*="background: rgb(23, 24, 29)"]' });
      world(o, { PAGE, APR: "#F2B184", PERI: "#8E9FE8", SEA: "#80D2BD", ROSE: "#DFA3CC" });   // the light's dyes: clearer than the UI's swatches
    },
  };
  return cache;
}

// ── a JS mirror of the field's low-frequency colour (for the 1 px edge tint of each slab) ──────────────────────────
const fr = (x) => x - Math.floor(x);
function h21(x, y) { let a = fr(x * .1031), b = fr(y * .1031), c = fr(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d; return fr((a + b) * c); }
function vn(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h21(ix, iy), b = h21(ix + 1, iy), c = h21(ix, iy + 1), d = h21(ix + 1, iy + 1); return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy; }
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hueAt(x, y, Hh, off, warm, C) {
  let px = (x / Hh) * 1.3 - off[0], py = (y / Hh) * 1.3;
  const wx = vn(px * .62, py * .62 + off[1]), wy = vn(px * .62 + 5.2, py * .62 + 1.3 - off[2]);
  px += (wx - .5) * 1.7; py += (wy - .5) * 1.7;
  const u = sst(.2, .8, vn(px * .5 + 11.3, py * .5 + 2.1)), v = vn(px * .5 - 4.7, py * .5 + 17.9), wk = sst(.22, .78, v + (warm - .5) * 1.15);
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const cool = C.P[i] + (C.S[i] - C.P[i]) * u, wrm = C.A[i] + (C.R[i] - C.A[i]) * u; out[i] = cool + (wrm - cool) * wk; }
  return out;
}

// ── the world: measurement, data, clocks, the moment ─────────────────────────────────────────────────────────────────
function world(o, { PAGE, APR, PERI, SEA, ROSE }) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  const Z = [0, 0, 0, 0];
  const C = { A: rgb(APR), P: rgb(PERI), S: rgb(SEA), R: rgb(ROSE) };
  const S = {
    cards: [], pads: [], side: Z, navr: Z, acct: Z, brand: Z, hero: null,
    st: new Map(), lastF: -1, vals: null,
    lift: { el: null, a: 0, v: 0, rect: Z, rec: null },
    wave: { t0: -1e9 },
    light: { x: innerWidth * .2, y: -innerHeight * .1, tx: innerWidth * .2, ty: -innerHeight * .1, moved: -1e9, touch: 0, tt: -1e9, px: 0, py: 0 },
    lite: 0, vel: 0, rimE: 0, rimV: 0, warm: .5, warmT: .5, warmCss: -1, sph: 0,
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 },
  };
  const KEY = "pmo-v2-moment-aurora";
  let done = false; try { done = !!sessionStorage.getItem(KEY); } catch {}
  if (done || window.__PMO_SIM__) S.moment.state = "done";

  // ── data: the share of the released budget already paid out (warm/cool balance) ──
  const take = (d) => {
    if (!d) return;
    let v = d.paidShare != null ? +d.paidShare : (+d.budget_consumed > 0 ? (+d.payments_made_total || 0) / +d.budget_consumed : NaN);
    if (isFinite(v)) S.warmT = Math.max(0, Math.min(1, v));
    if (calm() && Math.abs(S.warmT - S.warmCss) > .01) { S.warm = S.warmT; S.warmCss = S.warmT; html.style.setProperty("--warm", S.warmT.toFixed(3)); }
  };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__lumen) {
      const tap = function (input) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__lumen = true; window.fetch = tap;
    }
  } catch {}

  // ── measurement (layout reads only here; scheduled, never per frame) ──
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"]';
  const WHITE = ["rgb(255, 255, 255)", "rgb(243, 244, 248)"];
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
    const dot = el.querySelector(".pmo-verdict-dot, [class*='dot']"); if (dot) { const r = dot.getBoundingClientRect(); if (r.width) l = Math.min(l, r.left); }
    return rr > l ? { left: l, top: t, width: rr - l, height: b - t } : null;
  };
  const marked = new Set();
  // a slab whose text comes within 13 px of an edge gets a thin glass edge, so no figure ever sits in the rim
  const tight = (el) => {
    const r = el.getBoundingClientRect(); const kids = el.querySelectorAll("*"); const n = Math.min(kids.length, 240);
    for (let i = 0; i < n; i++) { const k = kids[i]; if (!k.firstChild || k.firstChild.nodeType !== 3 || !k.firstChild.nodeValue.trim()) continue;
      const b = k.getBoundingClientRect(); if (!b.width) continue;
      if (b.left - r.left < 13 || r.right - b.right < 13 || b.top - r.top < 11 || r.bottom - b.bottom < 11) return true; }
    return false;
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
      if (visible && rows.length && nav) {
        const nr = nav.getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
        S.navr = [r.left, nr.top - 4, r.width, Math.max(nr.bottom, Math.min(r.bottom, last.bottom + 10)) - nr.top + 4];
      } else S.navr = Z;
      const acct = side.querySelector('[data-tour="account-tools"]'), brand = side.querySelector('[data-tour="brand"]');
      const ar = acct && acct.getBoundingClientRect(), br = brand && brand.getBoundingClientRect();
      S.acct = visible && ar && ar.height ? [ar.left, ar.top, ar.width, ar.height] : Z;
      S.brand = visible && br && br.height ? [br.left, br.top, br.width, br.height] : Z;
    } else { S.side = S.navr = S.acct = S.brand = Z; }
    S.hero = null; S.pads = [];
    const hero = DOC.querySelector('[data-tour="hero"]');
    if (hero) {
      const hr = hero.getBoundingClientRect();
      if (hr.height && hr.bottom > -40 && hr.top < vh + 40) {
        S.hero = rec(hero, hr);
        const v = DOC.querySelector('[data-tour="hero"] .pmo-verdict'), vb = v && v.closest('[data-tour="hero"] > div');
        const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot = DOC.querySelector('[data-tour="hero-total"]');
        for (const b of [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot]) { const tb = textBox(b); if (tb) S.pads.push(rec(b, tb)); }
        if (vw <= 719 && S.pads.length > 1) {   // stacked: one calm panel behind the whole text column (no stair of boxes)
          const P = S.pads; const l = Math.min(...P.map((a) => a.x)), t = Math.min(...P.map((a) => a.y)), r = Math.max(...P.map((a) => a.x + a.w)), b = Math.max(...P.map((a) => a.y + a.h));
          S.pads = [{ ...P[0], x: Math.min(l, hr.left + 16), y: t, w: Math.max(r, hr.right - 16) - Math.min(l, hr.left + 16), h: b - t }];
        }
      }
    }
    // slabs: the named cards plus every top-level white surface inside the page
    const set = new Set(DOC.querySelectorAll(FIXED_CARDS));
    const page = DOC.querySelector(".pmo-page");
    if (page) for (const el of page.querySelectorAll("div")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg) continue;
      if (WHITE.some((c) => bg.indexOf(c) === 0 || bg.indexOf(c + " 0%") > 0)) set.add(el);
    }
    const PH = DOC.querySelector('[data-tour="detail-hero"]'); if (PH && PH.parentElement) set.add(PH.parentElement);
    const all = [];
    for (const el of set) {
      if (el.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 120 || r.height < 60) continue;
      all.push({ el, r });
    }
    const top = all.filter((a) => !all.some((b) => b !== a && b.el.contains(a.el)));
    // mark every top-level surface as a slab (CSS builds its glass); unmark the ones that left
    const keep = new Set();
    for (const { el } of top) {
      keep.add(el);
      if (!el.hasAttribute("data-lm-slab")) {
        el.setAttribute("data-lm-slab", el.querySelector("table") ? "t" : "");
        if (getComputedStyle(el).position === "static") el.setAttribute("data-lm-pos", "");
        el.__lmT = 0;
      }
      if (el.__lmT < 3 && !el.hasAttribute("data-lm-tight")) { el.__lmT++; if (tight(el)) el.setAttribute("data-lm-tight", ""); }
    }
    for (const el of marked) if (!keep.has(el)) { el.removeAttribute("data-lm-slab"); el.removeAttribute("data-lm-pos"); el.removeAttribute("data-lm-tight"); marked.delete(el); }
    for (const el of keep) marked.add(el);
    const list = [];
    for (const { el, r } of top) {
      if (r.bottom < -vh * .6 || r.top > vh * 1.6 || r.right < 0 || r.left > vw) continue;
      list.push(rec(el, r));
    }
    list.sort((a, b) => dist(a) - dist(b));
    S.cards = list.slice(0, N_CARDS);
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
  let lastScan = 0;
  DOC.addEventListener("scroll", (e) => {
    const t = e.target, el = t && t.nodeType === 1 ? t : null; if (!el) return;
    const prev = S.st.has(el) ? S.st.get(el) : el.scrollTop, y = el.scrollTop; S.st.set(el, y);
    S.vel = Math.max(-1, Math.min(1, S.vel + (y - prev) / 220));
    if (now() - lastScan > 700) { lastScan = now(); scanSoon(260); }
  }, { passive: true, capture: true });
  // page change: the light wave flows left to right through every slab; entrances settle, then re-measure
  new MutationObserver((list) => {
    for (const m of list) if (m.target.getAttribute && m.target.getAttribute("aria-current") === "page") { S.wave.t0 = now(); scanSoon(60); setTimeout(() => scanSoon(0), 1150); break; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  // tab change inside a page: the same wave, smaller
  DOC.addEventListener("click", (e) => { const t = e.target && e.target.closest && e.target.closest("[data-tab]"); if (t) { S.wave.t0 = now(); S.wave.small = true; setTimeout(() => scanSoon(0), 700); } else S.wave.small = false; }, { capture: true, passive: true });
  // the lift: the card the engine spotlights (fine pointers) or a 450 ms long-press (phones)
  const TILTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  new MutationObserver(() => {
    const el = DOC.querySelector("[data-spot]"); const c = el && el.matches(TILTS) ? el : null;
    if (c !== S.lift.el && !coarse) { S.lift.el = c; S.lift.rec = c ? (S.cards.find((k) => k.el === c) || null) : null; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["data-spot"] });
  if (coarse) {
    let lp = 0;
    addEventListener("touchstart", (e) => {
      const t = e.touches[0]; if (!t) return;
      S.light.px = t.clientX; S.light.py = t.clientY; S.light.tt = now();
      const card = e.target && e.target.closest && e.target.closest(TILTS + ", [data-lm-slab]");
      clearTimeout(lp); if (card) lp = setTimeout(() => { S.lift.el = card; S.lift.rec = S.cards.find((k) => k.el === card) || null; }, 450);
    }, { passive: true });
    addEventListener("touchmove", (e) => { const t = e.touches[0]; if (!t) return; S.light.px = t.clientX; S.light.py = t.clientY; S.light.tt = now(); clearTimeout(lp); }, { passive: true });
    const up = () => { clearTimeout(lp); S.lift.el = null; S.lift.rec = null; };
    addEventListener("touchend", up, { passive: true }); addEventListener("touchcancel", up, { passive: true });
  } else {
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; S.light.tx = e.clientX; S.light.ty = e.clientY; S.light.moved = now(); }, { passive: true });
  }

  // ── the moment: the Pour ──
  const resolve = () => { const M = S.moment; if (M.state !== "run") return; M.state = "stop"; M.stopAt = now(); M.from = momentP(); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, resolve, { passive: true });
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : .5 - .5 * Math.cos(Math.PI * x));
  const momentP = () => { const M = S.moment; if (M.state === "run") return Math.min(1, (now() - M.t0) / 3000); if (M.state === "stop") return Math.min(1, M.from + (1 - M.from) * (now() - M.stopAt) / 300); return M.state === "done" ? 1 : 0; };
  const finish = () => { const M = S.moment; if (M.state === "done") return; M.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} setTimeout(() => html.removeAttribute("data-lm-sweep"), 900); };

  // ── per frame: everything the shader reads, computed once a frame from cached rects (no layout) ──
  const cur = (c) => (c ? [c.x, c.y - (stOf(c.sc) - c.st0), c.w, c.h] : Z);
  let lastT = now();
  function frame() {
    const t = now(); if (t === S.lastF) return S.vals; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; S.lastF = t;
    const still = calm();
    const sec = still ? 21 : (t - T0) / 1000;
    if (S.scanAt == null) scan();
    const hero = cur(S.hero);
    const M = S.moment;
    if (M.state === "wait") {
      if (still) M.state = "done";
      else if (html.getAttribute("data-living-app") === "gl" && hero[2] > 1 && hero[1] < innerHeight && hero[1] + hero[3] > 0) { M.state = "run"; M.t0 = t; }
    }
    const mp = momentP();
    if ((M.state === "run" || M.state === "stop") && mp >= 1) finish();
    if (M.state === "run" && !M.swept && t - M.t0 > 2050) { M.swept = true; html.setAttribute("data-lm-sweep", ""); }
    const onDash = !!S.hero;
    const pour = M.state === "wait" ? (onDash ? 0 : 1) : M.state === "done" ? 1 : ease(Math.min(1, mp / .7));
    // the warm/cool balance eases to the data over 4 s
    S.warm += (S.warmT - S.warm) * (still ? 1 : 1 - Math.exp(-dt / 1.3));
    if (Math.abs(S.warm - S.warmCss) > .02) { S.warmCss = S.warm; html.style.setProperty("--warm", S.warm.toFixed(2)); }
    // the lift spring (stiffness 120, damping 18)
    const L = S.lift, target = L.el && !still ? 1 : 0;
    L.v += (120 * (target - L.a) - 18 * L.v) * dt; L.a += L.v * dt; if (Math.abs(L.a) < .001 && !target && Math.abs(L.v) < .01) { L.a = 0; L.v = 0; }
    if (L.el && L.rec) L.rect = cur(L.rec); else if (!L.el && L.a === 0) L.rect = Z;
    // scroll: the rims bend harder while moving, then spring back (120 / 18)
    S.vel *= Math.exp(-dt / .25);
    const tgtE = still ? 0 : Math.min(1, Math.abs(S.vel) * 1.6);
    S.rimV += (120 * (tgtE - S.rimE) - 18 * S.rimV) * dt; S.rimE = Math.max(0, S.rimE + S.rimV * dt);
    // the key light: top-left by default, glides after the pointer, follows a touch for 600 ms
    const G = S.light;
    let tx = innerWidth * (.3 + .22 * Math.sin(sec * .045)), ty = innerHeight * (-.05 + .12 * Math.sin(sec * .034 + 1.1));   // the light wanders slowly at rest
    if (!coarse && t - G.moved < 6000) { tx = G.tx; ty = G.ty; }
    if (coarse && t - G.tt < 1400) { tx = G.px; ty = G.py - 160; }
    if (still) { tx = innerWidth * .2; ty = -innerHeight * .1; }
    const kL = still ? 1 : 1 - Math.exp(-dt / .45); G.x += (tx - G.x) * kL; G.y += (ty - G.y) * kL;
    G.touch = coarse && !still ? Math.max(0, 1 - (t - G.tt) / 600) : 0;
    // the flow (double precision phases, wrapped long before float32 runs out)
    const flow = (sec * .0065 + S.sph) % 1000;
    S.sph += still ? 0 : Math.abs(S.vel) * dt * .25;   // scrolling speeds the flow a little
    const off = [flow, (sec * .009) % 1000, (sec * .0075) % 1000];
    // the page wave
    const age = (t - S.wave.t0) / 1000, wd = 1.2;
    const x0 = S.side[2] > 1 ? S.side[0] + S.side[2] : 0;
    const wv = still || age > wd ? [0, 0, 0, 0] : [x0 + (age / wd) * (innerWidth - x0 + 300) - 150, (S.wave.small ? .6 : 1) * Math.sin(Math.PI * Math.min(1, age / wd)), 0, 0];
    // the header streak (every 14 s, 1.8 s along the top edge; once more at the Pour's climax)
    let streak = -1e4;
    if (hero[2] > 1 && !still) {
      const cyc = (sec % 14) / 1.8;
      if (cyc < 1) streak = hero[0] - 120 + cyc * (hero[2] + 240);
      if (M.state === "run" && t - M.t0 > 1500 && t - M.t0 < 2500) streak = hero[0] - 120 + ((t - M.t0 - 1500) / 1000) * (hero[2] + 240);
    }
    // the header plate inside the header: a stage band below it on desktop, above it on phones
    let zone = Z;
    if (hero[2] > 1) {
      const vw = innerWidth;
      zone = vw <= 719 ? [hero[0] + 4, hero[1] + 150, hero[2] - 8, hero[3] - 154] : [hero[0], hero[1], hero[2], hero[3]];
      if (streak > -1e3) streak = streak;
    }
    S.vals = { off, hero, zone, pour, wv, streak, lt: [coarse ? G.px : G.x, coarse ? G.py : G.y, G.touch, 0], kl: [G.x, G.y] };
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  const uniforms = {
    u_base: rgb(PAGE), u_cA: C.A, u_cP: C.P, u_cS: C.S, u_cR: C.R,
    u_off: v("off"), u_warm: () => (frame(), S.warm), u_lite: () => S.lite,
    u_side: () => (frame(), S.side), u_navr: () => S.navr, u_acct: () => S.acct, u_brand: () => S.brand,
    u_hero: v("hero"), u_zone: v("zone"),
    u_lift: () => frame() && S.lift.rect,
    u_m: () => { const f = frame(); return [f.pour, Math.max(0, S.lift.a), S.rimE, f.streak]; },
    u_wv: v("wv"), u_lt: v("lt"), u_kl: v("kl"),
  };
  for (let i = 0; i < N_CARDS; i++) uniforms["u_c" + i] = () => (frame(), cur(S.cards[i]));
  for (let i = 0; i < N_PADS; i++) uniforms["u_p" + i] = () => (frame(), cur(S.pads[i]));

  try { window.__pmoLumen = { vals: () => ({ ...frame(), side: S.side, navr: S.navr, cards: S.cards.map(cur), pads: S.pads.map(cur), moment: S.moment.state, warm: S.warm, nScan: S.nScan, scanMs: Math.round(S.scanMs), slabs: marked.size }) }; } catch {}
  const heroLive = () => html.getAttribute("data-living-hero") === "gl" || html.getAttribute("data-living-hero") === "still";
  const appL = layer({ where: "app", fragment: LUMEN(coarse), uniforms: { ...uniforms, u_org: () => [0, 0, innerWidth, innerHeight], u_skip: () => (heroLive() ? 1 : 0) },
    still: 21, fallback: PAGE, scale: coarse ? 0.4 : 0.5, budget: coarse ? 220000 : 900000 });
  layer({ where: "hero", fragment: LUMEN(coarse), uniforms: { ...uniforms, u_org: () => { const h = frame().hero; return [h[0] + 1, h[1] + 1, innerWidth, innerHeight]; }, u_skip: 0 },
    still: 21, scale: coarse ? 1.45 : "device" });   // phones: 1.45 px per css px is sharp on the glass and keeps a phone cool
  scanSoon(50);
  // a software renderer (no GPU) gets the lighter program: one refraction tap, no fine swirl
  const liteCheck = setInterval(() => { try { const d = appL.debug(); if (d && d.state && d.state !== "pending") { S.lite = d.software ? 1 : 0; clearInterval(liteCheck); } } catch { clearInterval(liteCheck); } }, 300);
  // phones: the canvas rests while the drawer is open over it
  S.onScan = () => { if (!coarse || !appL) return; const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } };
  // every slab's 1 px edge takes the field's hue where it sits (twice a second, only when it changes visibly)
  const edgeTick = () => {
    if (DOC.hidden) return;
    const f = S.vals; if (!f) return;
    for (const c of S.cards) {
      const r = cur(c); const h = hueAt(r[0] + 12, r[1] + r[3] * .3, Math.min(innerHeight, innerWidth * 1.25), f.off, S.warm, C);
      const qz = (x) => Math.min(255, Math.round(x * 255 / 16) * 16);
      const k = `rgba(${qz(h[0])},${qz(h[1])},${qz(h[2])},.75)`;
      if (c.edge !== k) { c.edge = k; c.el.style.setProperty("--edge", k); }
    }
  };
  setInterval(edgeTick, 500);   // 2 Hz; quantised, so a card repaints only when its edge visibly changes
  // a light flows along the cumulative line every 12 s (the animation runs only while it travels)
  if (!coarse) {
    let gT = 0;
    const glint = () => {
      gT = 0;
      for (const old of DOC.querySelectorAll(".lm-bead")) if (!old.__src || !old.__src.isConnected) old.remove();
      const src = DOC.querySelector(".recharts-area-curve, .recharts-line-curve");
      const wrap = src && src.closest(".recharts-wrapper");
      if (!src || !wrap || !src.getAttribute("d")) return;
      let g = wrap.querySelector(":scope > .lm-bead");
      if (!g) { g = DOC.createElement("i"); g.className = "lm-bead"; g.setAttribute("aria-hidden", "true"); wrap.appendChild(g); g.__src = src;
        g.addEventListener("animationend", () => g.classList.remove("lm-go")); }
      const d = src.getAttribute("d");
      if (g.__d !== d) { g.__d = d; g.style.offsetPath = `path("${d}")`; }
    };
    new MutationObserver(() => { if (!gT) gT = setTimeout(glint, 900); }).observe(DOC.body, { childList: true, subtree: true });
    setInterval(() => { if (DOC.hidden || calm()) return; const g = DOC.querySelector(".lm-bead"); if (g && !g.classList.contains("lm-go")) g.classList.add("lm-go"); }, 12000);
  }

}
