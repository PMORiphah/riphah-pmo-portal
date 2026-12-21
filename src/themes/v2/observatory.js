// First Light (Version 2.0, preview only; schema key "observatory", code key firstlight). EXPOSE: the instrument and
// the moment of observation. The sidebar holds a gold segmented mirror of 18 hexagonal segments (two rings round an
// open centre, a tripod and a secondary in front), each a slightly curved mirror reflecting a studio of two softboxes
// under gold, shimmering as the pointer moves down the sidebar. The dashboard header is one deep field: three
// parallax nebula depths (violet, rust, teal) with rim light, faint Gaussian stars and art-directed spiked stars
// (six rays at 60 degrees plus a short horizontal pair). The pointer is a gravitational lens over the field: the
// nebula and the stars bend round it into an Einstein ring. The field's faint outer filaments expose with the
// portfolio's progress (earned value over the CAPEX total). Things never slide in: they rise from black along the
// photographic curve 1 - exp(-3t). The mirror is the only gold.
//
// Three WebGL layers on the shared engine (living.js):
//  - app:     the deep sky behind the whole app: three parallax star layers (Gaussian, never crawling), a faint
//             violet nebula wash, a baffle shadow and a cool starlight rim round every card, a lens pulse when a
//             card is first hovered, a telescope slew (2 deg) on each page change. Kept dim for AA in the gutters.
//  - hero:    the deep field (art = 0 under every figure and caption, feathered), the lens, the spiked stars, the
//             First Light moment. On phones the top 190 px of the stacked header is a full-bleed field. Region
//             layers (hero, mirror) render at device resolution; the gas drifts on a slow closed path and the core
//             breathes, so the field is alive at rest; below device resolution the edge widens analytically.
//  - sidebar: (computers) the mirror in a bay under the crest, a faint hex lattice behind the navigation.
// Engine gaps filled here (living.js has no world mode, no u_card array, no moment clock, no data feed, no trail,
// and App.jsx sends no pmo:portfolio): tight text boxes of the hero figures (text ranges, measured at 1 Hz, never per
// frame), the spiked-star placement, the lens pulse, the slew spring, the moment and its count-up detection, the
// exposure depth (pmo:portfolio / window.__PMO_PORTFOLIO__ if ever sent, else a read-only tap on the
// portfolio_dashboard response: total_ev / total_capex), touch rings and long-press on phones.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, svg, font, alive, layer, livingCss, GLSL } from "./kit2.js";

// ── shared GLSL ─────────────────────────────────────────────────────────────────────────────────────────────────────
const STARS = `
// one layer of Gaussian stars in CSS px space q (cell S css px, density dens). Radius >= 0.9 internal px; faint stars
// are dimmer, never smaller, so they never crawl. Returns (brightness, hash).
vec2 starLayer(vec2 q, float S, float dens, float seed, float rInt){
  vec2 c = floor(q / S);
  float h = h21(c + seed);
  if (h > dens) return vec2(0.);
  vec2 o = .24 + .52 * vec2(h21(c + seed + 7.13), h21(c + seed + 3.71));
  vec2 d = (q - (c + o) * S) * u_dpr;
  float b = h21(c + seed + 1.97); b = .16 + .84 * b * b * b;
  float r = max(.9, rInt * (1. + .8 * b));
  return vec2(b * exp(-dot(d, d) / (r * r)), h21(c + seed + 9.31));
}
vec3 starTint(float h){ return mix(vec3(.80, .86, 1.), vec3(1., .93, .86), smoothstep(.55, 1., h)); }
`;
// a spiked star at d (internal px from its centre): a soft core, six rays at 60 deg (one pair vertical) and a short
// horizontal pair, exponential falloff, never longer than 30 internal px
const SPIKE = `
float spike(vec2 d, float b){
  if (max(abs(d.x), abs(d.y)) > 31.) return 0.;
  float r2 = dot(d, d);
  float c = exp(-r2 / 2.4) * 1.5 + exp(-sqrt(r2) / 3.2) * .22;
  float L = 3.5 + 6. * b, sp = 0.;
  for (int k = 0; k < 3; k++) {
    float a = 1.5707963 + float(k) * 1.0471976; vec2 u = vec2(cos(a), sin(a));
    float al = abs(dot(d, u)), pe = abs(dot(d, vec2(-u.y, u.x)));
    sp += exp(-pe / .55) * exp(-al / L) * smoothstep(30., 20., al);
  }
  float alh = abs(d.x);
  sp += .42 * exp(-abs(d.y) / .5) * exp(-alh / (L * .55)) * smoothstep(18., 10., alh);
  return b * (c + sp * .95);
}
`;

const FIELD = `
float W, Hh, F_CY, F_K, F_SW, F_STILL, F_BR, F_HF, F_SH; vec2 F_CORE, F_PAR, F_PH, F_DR; vec3 F_FLOW;
// gas rising off the front (photoevaporation): two noise layers scrolling upward, crossfaded so it never jumps
float wispN(vec2 cs, float w, float d, float off){ float y = cs.y + off;
  return vn(vec2(cs.x * .035 + w * 4. + d * 2., y * .016 + d * 1.5)) * .7 + vn(vec2(cs.x * .09 + d * 3., y * .03)) * .3; }
// the height of the cliff's edge above its base line at x: a long low ridge (broad swells, little fine chatter, so it
// never reads as a trace), the pillar round the core, and on computers two sculpted massifs of different height and
// depth either side of it; pill / mass return how much of each stands at x
float edgeH(float x, float k, float cy, out float pill, out float mass){
#ifdef PHONE
  float ridge = vn(vec2(x * .011, 3.1)) * .55 + vn(vec2(x * .031, 8.7)) * .30 + vn(vec2(x * .083, 1.9)) * .15 + (vn(vec2(x * .19, 4.4)) * .07 + vn(vec2(x * .43, 6.6)) * .03) * F_HF;
  mass = 0.;
#else
  float ridge = vn(vec2(x * .0065, 3.1)) * .50 + vn(vec2(x * .017, 8.7)) * .34 + vn(vec2(x * .05, 1.9)) * .12 + (vn(vec2(x * .15, 4.4)) * .03 + vn(vec2(x * .37, 6.6)) * .015) * F_HF;
  // the main massif (right of the core, broad shoulders, a crown of smaller peaks) and a lower butte at the far left
  float a1 = (x - W * .735) / max(W * .095, 70.), a2 = (x - W * .085) / max(W * .052, 44.);
  float m1 = exp(-pow(abs(a1), 2.3)) * (.80 + .28 * vn(vec2(x * .028, 11.)) + .16 * exp(-pow((a1 + .35) / .22, 2.)) + .10 * exp(-pow((a1 - .42) / .18, 2.)));
  float m2 = exp(-pow(abs(a2), 2.8)) * (.56 + .16 * vn(vec2(x * .04, 13.)));
  mass = max(m1, m2);
#endif
  float px0 = (x - F_CORE.x) / max(54. * k, W * .05);
  pill = exp(-px0 * px0 * (1. + .8 * vn(vec2(x * .05, 2.)))) * (.75 + .35 * vn(vec2(x * .09, 6.))) + exp(-pow((x - F_CORE.x - W * .12) / 30., 2.)) * .38;
  return ridge * 34. * k + pill * cy * .62 + mass * cy * .58;
}
vec3 dustAt(vec2 cs, float yb, float knots, float sweep, vec3 rust){
  // the lit face of the cliff: billowing rust dust (domain-warped clumps, their crests lit from the core above and
  // their undersides in shadow), embedded young stars glowing through it, brightest just under the edge
  vec2 wq = cs * .016;
  vec2 q = cs + (vec2(vn(wq + 1.7), vn(wq + 8.3)) - .5) * 36.;
  float tex = fbm(q * .034);
  float lit = clamp((tex - fbm((q - vec2(-1.5, 3.2)) * .034)) * 5.5, -1., 1.);
  float face = exp(-yb / (14. + 14. * tex)) * (1. + .24 * sweep);
  float body = exp(-yb / (30. + 34. * tex));
  vec3 dust = rust * (.05 + .14 * tex) * body + rust * (.48 + .80 * tex) * face + vec3(1., .78, .55) * face * face * .25 * knots;
  dust += vec3(.98, .66, .44) * max(lit, 0.) * (.12 + .50 * face) * body * smoothstep(.30, .55, tex);   // lit crests
  dust *= 1. - .45 * max(-lit, 0.) * body;                                                              // shadowed undersides
  dust *= 1. - .55 * smoothstep(.52, .76, vn(q * .03 + 7.)) * (1. - face);   // darker gullies
  dust *= 1. + .55 * F_SH * exp(-yb / 46.);                                     // the massifs' sides: lit toward the core, shaded away
  // protostars: a few embedded stars warming the dust round them
  vec2 pc = floor(cs / 64.); float ph = h21(pc + 4.4);
  if (ph < .16 && yb > 6.) { vec2 po = (pc + .25 + .5 * vec2(h21(pc + 1.3), h21(pc + 2.9))) * 64.; vec2 dd = cs - po; float r2 = dot(dd, dd);
    dust += vec3(1., .55, .30) * (exp(-r2 / 90.) * .30 + exp(-r2 / 1.6) * .9) * (.5 + ph * 3.); }
  return dust;
}
vec3 sky(vec2 hp, vec2 src, float D, float E){
  vec3 violet = vec3(.416, .310, .847), rust = vec3(.710, .353, .227), teal = vec3(.247, .659, .659);
  float cy = F_CY, k = F_K;
  // the cliff (near): its top edge, with a ragged pillar rising into the open sky round the core
  vec2 cs = src + F_PAR * 14. * k;
  // below device resolution the finest crinkles of the edge fade out (they would alias into stair steps)
  F_HF = clamp(u_dpr * 1.6 - .3, 0., 1.);
  float pill, mass;
  float eh = edgeH(cs.x, k, cy, pill, mass);
  // the slope of the edge: faces turned toward the core catch its light, faces turned away fall into shadow
  float pq, mq;
  float slope = (edgeH(cs.x + 5., k, cy, pq, mq) - edgeH(cs.x - 5., k, cy, pq, mq)) / 10.;
  F_SH = clamp(slope * 1.6, -1., 1.) * sign(cs.x - F_CORE.x) * smoothstep(0., 40., abs(cs.x - F_CORE.x));
  float hold = max(pill, mass);
  float rag = (vn(vec2(cs.x * .16, cs.y * .05)) - .5) * (.4 + .6 * F_HF);
  float top = cy + 26. * k - eh + (vn(cs * .045 + 5.) - .5) * (10. + 8. * hold) * k + rag * (4. + 7. * mass + 1.5 * pill) * k + 9. * k * (1. - hold);
  float yb = cs.y - top;                                         // > 0 inside the cliff
  float knots = smoothstep(.70, .95, vn(vec2(cs.x * .07, 4.2)));
  #ifdef PHONE
  float sweep = exp(-pow((cs.x - (F_SW * (W + 180.) - 90.)) / 90., 2.)) * (1. - F_STILL);   // light travels along the rim (mostly in view)
#else
  float sweep = .86 * exp(-pow((cs.x - (F_SW * (W + 240.) - 120.)) / max(90., W * .07), 2.)) * (1. - F_STILL);   // light travels along the rim
#endif
  // deep in the cliff: dust only (most of the header's lower half; no gas noise is evaluated there)
  if (yb > 14.) return 1. - exp(-dustAt(cs, yb, knots, sweep, rust) * E);
  vec2 dr1 = vec2(sin(6.2831853 * F_PH.x), cos(6.2831853 * F_PH.x)), dr2 = vec2(cos(6.2831853 * F_PH.y), sin(6.2831853 * F_PH.y));
  // the gas (far): a two-step warp
  // the gas drifts slowly behind the still cliff (F_DR: a slow closed path, css px), so the field breathes at rest
  vec2 gs = src + F_DR;
  float w = fbm(gs * .0042 + F_PAR * .010 + dr1 * .22);
#ifdef PHONE
  float d = fbm(gs * .0075 + vec2(w * 2., w * 1.3) + F_PAR * .02 + dr2 * .16);
#else
  float d = fbm(gs * .0072 + F_PAR * .022 + vec2(w * 2.2, w * 1.4 - .5) + dr2 * .16);
#endif
  // filaments: ridged value noise in the warped space
  vec2 fc = gs * .016 + vec2(d * 1.6, w * 2.);
  float rg = 1. - abs(2. * vn(fc) - 1.); rg = rg * rg * (1. - .45 * abs(2. * vn(fc * 2.3 + 3.) - 1.));
  float above = max(-yb, 0.);
  float reach = exp(-above / (26. + 80. * D));                  // how far up the gas is exposed
  vec2 e = (hp - F_CORE) / vec2(max(W * .26, 150.), max(cy * 1.4, 60.));
  float env = exp(-dot(e, e) * 1.4) * F_BR;
  float gas = smoothstep(.34, .80, d);
  // wisps rising off the edge: value noise stretched upward
  float ws = mix(wispN(cs, w, d, F_FLOW.y), wispN(cs, w, d, F_FLOW.x), F_FLOW.z);
  float wisp = smoothstep(.56, .93, ws) * exp(-above / (22. + 40. * D)) * (1. - step(0., yb)) * .6 * (1. + .7 * sweep);
  float hiSky = smoothstep(0., cy * 1.1, above);                 // toward the top: black sky, the stars carry it
  vec3 F = violet * gas * (.22 + 1.15 * env) * (.25 + .75 * reach) * (1. - .55 * hiSky);
  F += violet * pow(rg, 3.) * gas * reach * (.30 + .9 * D);
  F += mix(violet, vec3(.85, .80, 1.), .4) * wisp * (.55 + .5 * env);
  // fine filaments streaming up off the front (high frequency, only close above the edge)
  float fil = 1. - abs(2. * vn(vec2(gs.x * .052 + d * 2.6 + w * 1.5, gs.y * .013)) - 1.);
  F += vec3(.72, .64, 1.) * pow(fil, 7.) * exp(-above / (16. + 34. * D)) * (1. - step(0., yb)) * (.22 + .25 * env);
  F += teal * smoothstep(.50, .86, w) * (1. - gas * .6) * exp(-above / (50. + 120. * D)) * (.34 + .50 * D) * (1. - env * .5);
  F += vec3(.60, .52, 1.) * env * .18 * (1. - hiSky * .7);       // the glow of the core
  // the ionised front: a hot rim on the cliff edge with bright knots, a rust glow just above it
  // analytic anti-aliasing: when a layer runs below device resolution the rim and the edge widen to one internal
  // pixel (energy kept), so the cliff never shows stair steps
  float aa = 1. / max(u_dpr, .25), rw = max(2.6, 1.8 * aa);
  float rim = exp(-abs(yb) / rw) * (2.6 / rw) * (1. + .8 * sweep) * (1. + (.32 * vn(vec2(cs.x * .045, u_time * .2 * (1. - F_STILL))) - .16) * mix(.4, 1., smoothstep(.3, .9, u_dpr)));   // the rim flickers; gentler where it is widened
#ifdef PHONE
  F += mix(rust * 1.7, vec3(1., .84, .66), .40) * rim * (.80 + .5 * env + .9 * knots) * (.75 + .25 * gas);
#else
  // (on computers the rim follows the drifting gas less, so the long lit edge stays steady while the gas moves past it)
  F += mix(rust * 1.7, vec3(1., .84, .66), .40) * rim * (.82 + .44 * env + .9 * knots) * (.86 + .14 * gas);
#endif
  F += (rust * exp(-above / 8.) * .55 + violet * exp(-above / 24.) * .30 + vec3(.80, .74, 1.) * knots * exp(-above / 7.) * .35) * (1. - step(0., yb));
#ifndef PHONE
  // depth: a farther range behind the cliff, hazed by the gas in front of it, with a faint cool rim of its own; it shows
  // only where it stands higher than the near edge
  vec2 cf = src + F_PAR * 6. * k;
  float fn = vn(vec2(cf.x * .0048, 31.)) * .66 + vn(vec2(cf.x * .015, 37.)) * .26 + vn(vec2(cf.x * .045, 41.)) * .08;
  float ftop = cy + 26. * k - pow(fn, 1.5) * 92. * k;
  float fyb = cf.y - ftop;
  if (fyb > -6. && yb < 0.) {
    float fb = smoothstep(0., max(2.5, 2. * aa), fyb);
    float ft = vn(cf * .045 + 3.) * .6 + vn(cf * .11 + 9.) * .4;
    vec3 far = (rust * .20 + violet * .16) * (.45 + .75 * ft) * exp(-max(fyb, 0.) / 60.) + F * .38;
    F = mix(F, far, fb * .85);
    // its rim catches the light only on the crests that face the core
    float fr = smoothstep(.45, .8, vn(vec2(cf.x * .02, 51.)));
    F += mix(violet, vec3(.95, .80, 1.), .5) * exp(-abs(fyb) / max(1.6, 1.4 * aa)) * (1.6 / max(1.6, 1.4 * aa)) * .34 * fr * (.6 + .6 * env) * smoothstep(0., 10., -yb);
  }
#endif
  if (yb > 0.) F = mix(F * exp(-yb / max(3., 1.5 * aa)), dustAt(cs, yb, knots, sweep, rust), smoothstep(0., max(3.5, 3. * aa), yb));
  return 1. - exp(-F * E);
}
`;

// ── the app sky ─────────────────────────────────────────────────────────────────────────────────────────────────────
const N_CARD = 12;
const CARD_DECL = Array.from({ length: N_CARD }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_SUM = Array.from({ length: N_CARD }, (_, i) => `card(p, u_c${i}, sh, rim, inC);`).join("");
const APP = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + STARS + FIELD + `
uniform vec4 u_side; uniform vec4 u_hero; uniform float u_desk; uniform vec4 u_k0; uniform vec4 u_k1; uniform vec4 u_fx;
uniform vec2 u_ph; uniform float u_slew; uniform vec2 u_par; uniform vec3 u_flow; uniform vec4 u_lens; uniform float u_lensT; uniform vec4 u_tap;
${CARD_DECL}
void card(vec2 p, vec4 r, inout float sh, inout float rim, inout float inC){
  if (r.z <= 0.) return;
  float rad = 14. * u_dpr;
  vec2 c = r.xy + r.zw * .5, hb = r.zw * .5;
  float s = (sdBox(p - c, hb - rad) - rad) / u_dpr;
  if (s < 0.) { inC = 1.; return; }
  sh = min(sh, smoothstep(2., 14., s));                    // the baffle: stars within 2-14 px of the edge are occluded
  rim = max(rim, exp(-pow((s - 1.7) / .85, 2.)));          // a faint cool starlight rim, 1-3 px out
}
void main(){
  vec2 p = gl_FragCoord.xy;
  vec2 pc = vec2(p.x / u_dpr, (u_res.y - p.y) / u_dpr);
  vec3 page = vec3(.016, .020, .047);
  if (u_desk > .5 && u_side.z > 0. && p.x <= u_side.x + u_side.z + 1.) { gl_FragColor = vec4(page, 1.); return; }
  if (u_hero.z > 0. && p.x > u_hero.x + 3. && p.x < u_hero.x + u_hero.z - 3. && p.y > u_hero.y + 3. && p.y < u_hero.y + u_hero.w - 3.) { gl_FragColor = vec4(page, 1.); return; }
  // the Projects strip and the project header: a short deep field in the empty middle, glass under their text
  if (u_desk > .5 && u_c7.z > 0.) {
    vec2 c7 = u_c7.xy + u_c7.zw * .5;
    if (sdBox(p - c7, u_c7.zw * .5 - 14. * u_dpr) - 14. * u_dpr < 0.) {
      vec2 org = vec2(u_c7.x / u_dpr, (u_res.y - u_c7.y - u_c7.w) / u_dpr);
      vec2 hp = pc - org; W = u_c7.z / u_dpr; Hh = u_c7.w / u_dpr;
      float gl = u_k0.z > 0. ? u_k0.x + u_k0.z : W * .3, gr = u_k1.z > 0. ? u_k1.x : W * .8;
      F_CORE = vec2(gl + (gr - gl) * .55, Hh * .38); F_CY = Hh * .52; F_K = clamp(Hh / 150., .42, .9);
      F_PAR = u_par; F_PH = u_ph; F_SW = u_fx.z; F_STILL = u_fx.w; F_FLOW = u_flow; F_DR = vec2(0.); F_BR = 1.;
      float m = 1.;
      if (u_k0.z > 0.) m = min(m, smoothstep(0., 46., sdBox(hp - u_k0.xy - u_k0.zw * .5, u_k0.zw * .5 - 10.) - 18.));
      if (u_k1.z > 0.) m = min(m, smoothstep(0., 46., sdBox(hp - u_k1.xy - u_k1.zw * .5, u_k1.zw * .5 - 10.) - 18.));
      vec3 base = vec3(.027, .035, .071);
      vec3 art = vec3(0.);
      if (m > .002) {
        art = sky(hp, hp, u_fx.y, u_fx.x);
        vec2 s1 = starLayer(hp + u_par * 6., 30., .22, 6.1, .95), s2 = starLayer(hp + u_par * 12., 54., .28, 2.9, 1.05);
        art += starTint(s1.y) * s1.x * .5 + starTint(s2.y) * s2.x * .9;
        art *= smoothstep(0., 10., hp.x) * smoothstep(0., 10., W - hp.x) * (.45 + .55 * smoothstep(0., 14., hp.y)) * (.45 + .55 * smoothstep(0., 14., Hh - hp.y));
      }
      gl_FragColor = vec4(base + min(art, vec3(1.)) * m + dither(), 1.); return;
    }
  }
  float sh = 1., rim = 0., inC = 0.;
  ${CARD_SUM}
  if (inC > .5) { gl_FragColor = vec4(page, 1.); return; }
  // the telescope slew: the whole field turns about the middle of the window
  vec2 ctr = u_res / u_dpr * .5;
  vec2 q = rot(u_slew) * (pc - ctr) + ctr;
  float ring = 0.;
  // the lens pulse when a card is first hovered: gutter stars arc round it once, then settle
  if (u_lensT < 1.) {
    vec2 lc = u_lens.xy, hb = u_lens.zw;
    vec2 dd = pc - lc;
    float d = sdBox(dd, hb);
    vec2 n = normalize(dd - clamp(dd, -hb, hb) + 1e-3);
    float t = u_lensT, A = sin(3.14159 * t) * (1. - t * .6);
    float disp = 16. * A * exp(-max(d, 0.) / 46.);
    q -= n * disp + vec2(-n.y, n.x) * disp * .7;
    ring = exp(-pow((d - 6. - 60. * t) / 6., 2.)) * (1. - t) * .9;
  }
#ifdef PHONE
  if (u_tap.w > 0.) {   // a touch: a brief Einstein ring at the finger
    vec2 dd = pc - u_tap.xy; float r = length(dd), RE = 34.;
    q -= dd * RE * RE / (r * r + 90.) * u_tap.w * .6;
    ring += exp(-pow((r - RE) / 3.5, 2.)) * u_tap.w;
  }
  vec2 a1 = starLayer(q + vec2(0., u_scroll * .03) + u_par * 6., 52., .16, 1.3, .95);
  vec2 a2 = starLayer(q + vec2(0., u_scroll * .08) + u_par * 14., 88., .22, 7.7, 1.05);
  float tw2 = 1. - (1. - u_fx.w) * .4 * (.5 + .5 * sin(6.2831853 * (u_time * (.07 + .18 * fract(a2.y * 5.7)) + a2.y * 11.)));
  vec3 sc = starTint(a1.y) * a1.x + starTint(a2.y) * a2.x * 1.2 * tw2;
#else
  vec2 a1 = starLayer(q + vec2(0., u_scroll * .02) + u_par * 4., 48., .13, 1.3, .95);
  vec2 a2 = starLayer(q + vec2(0., u_scroll * .05) + u_par * 9., 74., .17, 7.7, 1.);
  vec2 a3 = starLayer(q + vec2(0., u_scroll * .10) + u_par * 16., 112., .22, 3.1, 1.1);
  // the nearest gutter stars scintillate, each at its own slow rate (dimming only, so the gutters never brighten)
  float tw3 = 1. - (1. - u_fx.w) * .4 * (.5 + .5 * sin(6.2831853 * (u_time * (.07 + .18 * fract(a3.y * 5.7)) + a3.y * 11.)));
  float tw2 = 1. - (1. - u_fx.w) * .25 * (.5 + .5 * sin(6.2831853 * (u_time * (.05 + .12 * fract(a2.y * 3.1)) + a2.y * 17.)));
  vec3 sc = starTint(a1.y) * a1.x * .8 + starTint(a2.y) * a2.x * tw2 + starTint(a3.y) * a3.x * 1.25 * tw3;
#endif
  // a faint violet nebula wash (one fbm), only as chroma under the veil
  vec2 dr = vec2(sin(6.2831853 * u_ph.x), cos(6.2831853 * u_ph.x)) * .35;
  float n = fbm(q * .0017 + vec2(0., u_scroll * .00006) + dr + u_par * .02);
  vec3 col = page + vec3(.416, .310, .847) * smoothstep(.36, .90, n) * .24 + vec3(.25, .62, .62) * smoothstep(.52, .95, vn(q * .0016 - dr + 4.)) * .085;
  // the plane of the galaxy: a faint band crossing the window behind everything, with dark lanes
  float gd = dot(q - ctr, normalize(vec2(.42, 1.)));
  float lane = smoothstep(.45, .75, vn(q * .005 + 9. + dr * .5) * .65 + vn(q * .013 + 2.) * .35);
  col += vec3(.30, .26, .62) * exp(-gd * gd / (280. * 280.)) * (.35 + .75 * n) * (1. - .7 * lane) * .20;
  col += sc * .42 * sh * (1. + .6 * exp(-gd * gd / (300. * 300.)));
  col += vec3(.70, .66, 1.) * rim * .085;
  col += vec3(.80, .76, 1.) * ring * .07;
  // everything in the gutters stays under the brightness loose text is measured on
  col = min(col, vec3(.17, .16, .21));
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the deep field (dashboard header) ───────────────────────────────────────────────────────────────────────────────
const HERO = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + STARS + SPIKE + FIELD + `
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
uniform vec4 u_s0; uniform vec4 u_s1; uniform vec4 u_s2; uniform vec4 u_s3; uniform vec4 u_s4; uniform vec4 u_s5; uniform vec4 u_s6; uniform vec4 u_s7;
uniform vec4 u_lp; uniform vec4 u_ex; uniform vec3 u_flow; uniform vec2 u_core; uniform vec2 u_par; uniform vec2 u_ph; uniform float u_band; uniform float u_still; uniform float u_sw; uniform vec3 u_dr; uniform vec4 u_met;
float prot(vec2 hp, vec4 r){ if (r.z <= 0.) return 1.; vec2 c = r.xy + r.zw * .5; return smoothstep(0., 34., sdBox(hp - c, r.zw * .5 - 16.) - 6.); }
// the composition: a cliff of dust along the foot of the field (its lit rim the bright core of the image), violet gas
// above it, teal wisps further out, the core of the nebula over the open sky between the verdict and CPI. The faint
// outer gas and its filaments expose further the more the portfolio is done.
void main(){
  vec2 p = gl_FragCoord.xy;
  W = u_res.x / u_dpr; Hh = u_res.y / u_dpr;
  vec2 hp = vec2(p.x / u_dpr, (u_res.y - p.y) / u_dpr);
  vec3 base = vec3(.027, .035, .071);
  F_CORE = u_core; F_PAR = u_par; F_PH = u_ph; F_SW = u_sw; F_STILL = u_still; F_K = 1.; F_FLOW = u_flow; F_DR = u_dr.xy; F_BR = u_dr.z;
#ifdef PHONE
  F_CY = u_band * .70;
#else
  F_CY = u_core.y;
#endif
  float m = min(min(prot(hp, u_pv), prot(hp, u_pc)), min(prot(hp, u_ps), prot(hp, u_pt)));
#ifdef PHONE
  float stage = 1. - smoothstep(u_band - 26., u_band, hp.y);
  m *= stage;
#endif
  if (m < .002) { gl_FragColor = vec4(base + dither(), 1.); return; }
  float E = u_ex.x, D = u_ex.y, rev = u_ex.z, fl = u_ex.w;
  // the gravitational lens: p' = p - (p - c) RE^2 / (|p - c|^2 + e), nebula and star lookups bend round the pointer
  vec2 src = hp; float lk = 0., lr = 1e4, RE = u_lp.w;
  if (u_lp.z > .001) {
    vec2 dd = hp - u_lp.xy; float r2 = dot(dd, dd);
    lk = u_lp.z * smoothstep(.5, 1., m);
    src = hp - dd * (RE * RE) / (r2 + RE * RE * .85) * lk;          // softened core: the middle magnifies, never a hole
    lr = sqrt(r2);
  }
  vec3 art = sky(hp, src, D, E);
#ifndef PHONE
  // the cliff settles into the night before the line of figures, so the glass round them never shows an edge
  art *= 1. - .72 * smoothstep(F_CY + 34., F_CY + 118., hp.y);
#endif
  // the stars: brightest first while the field exposes; slow twinkle (0.2-0.5 Hz) only here, on the stage
  // twinkle: full on a sharp field; gentler where a layer runs far below device resolution (stars there are soft blobs)
  float tws = (1. - u_still) * mix(.12, 1., smoothstep(.3, .9, u_dpr));
  vec2 b1 = starLayer(src + u_par * 5., 26., .20, 2.3, .95);
  vec2 b2 = starLayer(src + u_par * 12., 46., .26, 8.1, 1.05);
  float r1 = smoothstep(1. - .5 * b1.x - .55, 1.05 - .5 * b1.x - .55, rev), r2 = smoothstep(.45 - .4 * b2.x, .55 - .4 * b2.x, rev);
  float t1 = 1. - tws * .55 * (.5 + .5 * sin(6.2831853 * (u_time * (.2 + .3 * b1.y) + b1.y * 9.)));
  float t2 = 1. - tws * .5 * (.5 + .5 * sin(6.2831853 * (u_time * (.2 + .3 * b2.y) + b2.y * 7.)));
  vec3 st = starTint(b1.y) * b1.x * t1 * r1 * .55 + starTint(b2.y) * b2.x * t2 * r2 * .95;
#ifndef PHONE
  vec2 b3 = starLayer(src + u_par * 20., 78., .30, 4.9, 1.15);
  float r3 = smoothstep(.15 - .15 * b3.x, .25 - .15 * b3.x, rev);
  // the nearest stars scintillate slowly, each at its own rate (0.08-0.28 Hz), never fully dimming
  float t3 = 1. - tws * .32 * (.5 + .5 * sin(6.2831853 * (u_time * (.08 + .2 * fract(b3.y * 7.3)) + b3.y * 5.)));
  st += starTint(b3.y) * b3.x * t3 * r3 * 1.25;
#endif
  // the art-directed spiked stars (JS places them clear of every figure); each appears at its brightness rank
  vec3 sp = vec3(0.);
  // spikes are drawn in css px (x0.9), so they keep the same size at every resolution and stay razor thin on retina
  const float SPK_K = .9;
#define SPK(S, I) if (S.z > 0.) { float vis = smoothstep(I, I + .12, rev); sp += spike((src - S.xy) * SPK_K, S.z * (I < .01 ? 1. + .2 * fl : 1.) * (1. - tws * .18 * (.5 + .5 * sin(6.2831853 * (u_time * .3 + S.w))))) * vis * vec3(.92, .94, 1.); }
  SPK(u_s0, 0.0) SPK(u_s1, .08) SPK(u_s2, .16) SPK(u_s3, .24)
#ifndef PHONE
  SPK(u_s4, .32) SPK(u_s5, .40) SPK(u_s6, .48) SPK(u_s7, .56)
#endif
  art += st + sp * .85;
  // a rare meteor high in the open sky (every 20-40 s, 0.9 s): a hairline streak with a warm head, fading in and out
  if (u_met.w > 0. && u_met.w < 1.) {
    vec2 md = vec2(cos(u_met.z), sin(u_met.z)), mn = vec2(-md.y, md.x);
    vec2 head = u_met.xy + md * u_met.w * 260.;
    vec2 rv = src - head; float al = dot(rv, md), pe = dot(rv, mn);
    float mk = exp(-pe * pe / .7) * (al < 0. ? exp(al / 70.) : exp(-al * al / 2.));
    float env = sin(3.14159 * u_met.w); env *= env;
    art += mix(vec3(.80, .78, 1.), vec3(1., .92, .82), exp(al / 14.)) * mk * env * .85 * (1. - smoothstep(F_CY * .55, F_CY * .95, hp.y));
  }
  if (lk > .001) {
    // the Einstein ring is the field's own light, smeared into an arc: bright where gas or stars are lensed, a faint
    // cool hairline over dark dust; red, green and blue land at slightly different radii (a touch of dispersion)
    vec3 rc = vec3(exp(-pow((lr - RE * 1.008) / 2.1, 2.)), exp(-pow((lr - RE) / 2.1, 2.)), exp(-pow((lr - RE * .992) / 2.1, 2.)));
    float rl = dot(art, vec3(.3, .5, .2));
    float halo = exp(-pow((lr - RE) / 12., 2.));
    art = art * (1. + .30 * lk * exp(-lr * lr / (RE * RE))) + rc * lk * (vec3(.035, .035, .055) + mix(art, vec3(rl), .4) * 1.15) + halo * lk * (art * .22 + vec3(.008, .008, .018));
  }
  // a soft fall-off into the frame
  art *= .55 + .45 * smoothstep(0., 22., hp.y) * smoothstep(0., 30., Hh - hp.y);
  art = min(art, vec3(1.));
  vec3 col = base + art * m;
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the mirror (sidebar, computers) ─────────────────────────────────────────────────────────────────────────────────
const SIDE = GLSL + STARS + `
uniform vec4 u_bay; uniform vec4 u_nav; uniform vec4 u_nh; uniform vec2 u_ph; uniform vec4 u_mir; uniform float u_gw;
// pointy-top hexagons: axial coordinates, cube rounding, cube distance, signed distance (r = apothem)
vec2 toAx(vec2 p, float R){ return vec2((.57735027 * p.x - .33333333 * p.y) / R, (.66666667 * p.y) / R); }
vec2 axPt(vec2 a, float R){ return R * vec2(1.7320508 * (a.x + a.y * .5), 1.5 * a.y); }
vec2 cubeR(vec2 a){ float x = a.x, z = a.y, y = -x - z; float rx = floor(x + .5), ry = floor(y + .5), rz = floor(z + .5);
  float dx = abs(rx - x), dy = abs(ry - y), dz = abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry; return vec2(rx, rz); }
float cubeD(vec2 a){ return max(max(abs(a.x), abs(a.y)), abs(-a.x - a.y)); }
float sdHex(vec2 p, float r){ const vec3 k = vec3(-.866025404, .5, .577350269); p = abs(p.yx); p -= 2. * min(dot(k.xy, p), 0.) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r); return length(p) * sign(p.y); }
float sbox(vec2 v, vec2 c, vec2 s, float f){ vec2 q = abs(v - c) - s; return 1. - smoothstep(0., f, max(q.x, q.y)); }
// the studio the segments reflect: a gradient sky and two softboxes
float studio(vec2 rv, float gl, float drift){
  float base = .21 + .30 * smoothstep(-1.3, 1.1, -rv.y);
  vec2 q1 = (rv - vec2(-.32 + drift * .28, -.58)) * vec2(1., 1.7);
  vec2 qa = abs(q1) - vec2(.18, .13);
  float soft = (1. - smoothstep(0., .16, max(qa.x, qa.y))) * 3.6 + exp(-dot(q1, q1) / .30) * .9;   // the big softbox: a bright panel, a soft spill
  float band = exp(-pow((rv.x * .72 - rv.y * .70 - .18 - drift * .22) / .055, 2.)) * 2.1;   // a diagonal strip light
  vec2 q2 = rv - vec2(.62, .58);
  float dark = exp(-dot(q2, q2) / .30) * .30;                                   // the dark side of the room
  vec2 q3 = rv - vec2(.12, -.28);
  return max(0., base + soft + band - dark) + exp(-dot(q3, q3) * 50.) * 2.4 * gl;   // the hand's glint
}
vec3 goldTone(float L){
  float t = L / (1. + L);                                         // Reinhard
  vec3 sh = vec3(.431, .306, .071), ba = vec3(.886, .722, .376), hi = vec3(1., .945, .784);
  vec3 c = mix(sh * .28, sh, smoothstep(.0, .32, t));
  c = mix(c, ba, smoothstep(.28, .62, t));
  return mix(c, hi, smoothstep(.64, .90, t));
}
void main(){
  vec2 p = gl_FragCoord.xy;
  vec2 sp = vec2(p.x / u_dpr, (u_res.y - p.y) / u_dpr);
  float Ws = u_res.x / u_dpr;
  vec3 base = vec3(.059, .039, .133);
  vec3 col = base * (1. - .25 * smoothstep(0., 600., sp.y));
  float align = u_mir.x, shim = u_mir.y, sy = u_mir.z, still = u_mir.w;
  // behind the navigation: the lattice continues only as faint lines (composite at most #1E1838)
  if (u_nav.w > 0. && sp.y > u_nav.y && sp.y < u_nav.y + u_nav.w) {
    float Rl = 17.;
    vec2 lp = sp - vec2(Ws * .5, u_bay.y + u_bay.w * .5);
    vec2 ax = cubeR(toAx(lp, Rl)); vec2 lo = lp - axPt(ax, Rl);
    float e = -sdHex(lo, Rl * .8660254);
    float line = exp(-e * e / .45);
    float slow = .55 + .45 * vn(ax * .35 + vec2(sin(6.2831853 * u_ph.x), cos(6.2831853 * u_ph.x)) * 1.2);
    float fade = smoothstep(u_nav.y, u_nav.y + 30., sp.y) * (1. - smoothstep(u_nav.y + u_nav.w - 40., u_nav.y + u_nav.w, sp.y));
    float hov = 0.;
    if (u_nh.z > 0.) { vec2 hc = u_nh.xy + vec2(34., u_nh.w * .5); float dh = length(sp - hc);
      vec2 hax = cubeR(toAx(hc - vec2(Ws * .5, u_bay.y + u_bay.w * .5), Rl));
      float same = step(length(hax - ax), .1);
      hov = u_mir.w < .5 ? (exp(-dh / 70.) * .9 + same * .55 * smoothstep(0., 6., e)) : 0.; }
    vec3 lineC = mix(vec3(.118, .094, .220), vec3(.20, .16, .38), hov * .8);
    col = mix(col, lineC, clamp(line * (.62 + .38 * slow) * fade + hov * .12 * fade, 0., 1.));
  }
  // the bay under the crest: a dark sky, the mirror
  if (u_bay.w > 4. && sp.y > u_bay.y - 6. && sp.y < u_bay.y + u_bay.w + 2.) {
    vec2 mc = vec2(Ws * .5, u_bay.y + u_bay.w * .52);
    float R = min((Ws - (Ws < 120. ? 10. : 34.)) / 8.66, (u_bay.w - 14.) / 8.);
    vec2 lp = sp - mc;
    float bayF = smoothstep(u_bay.y - 6., u_bay.y + 10., sp.y) * (1. - smoothstep(u_bay.y + u_bay.w - 8., u_bay.y + u_bay.w + 2., sp.y));
    // the dark sky round it, a few still stars, the gold bloom of the mirror
    vec3 bay = vec3(.030, .022, .070);
    vec2 s1 = starLayer(sp + 11., 22., .20, 5.3, 1.0);
    bay += starTint(s1.y) * s1.x * .45 * smoothstep(R * 4.6, R * 5.6, length(lp * vec2(.9, 1.)));
    float rr = length(lp / vec2(1., .92)) / (R * 4.3);
    bay += vec3(.55, .40, .14) * exp(-rr * rr * 2.0) * .16 * (.5 + .5 * align);
    col = mix(col, bay, bayF);
    vec2 ax = cubeR(toAx(lp, R));
    float ring = cubeD(ax);
    if (ring > .5 && ring < 2.5) {
      vec2 lo = lp - axPt(ax, R);
      float gap = 1.0;
      float e = -sdHex(lo, R * .8660254 - gap * .5);                // inside > 0, css px
      float hs = h21(ax + 3.7), hs2 = h21(ax + 9.1);
      float mis = 1. - align;
      // a slightly curved mirror: the normal varies radially within the segment; micro-tilt from u_ph and the hash
      vec2 tl = vec2(sin(6.2831853 * (u_ph.x + hs)), cos(6.2831853 * (u_ph.y + hs2))) * (.016 + .045 * shim) * (1. - still);
      tl += (vec2(h21(ax + 1.1), h21(ax + 5.3)) - .5) * (.07 + .55 * mis);   // each segment sits at its own tiny angle: the reflection breaks at the gaps
      vec3 N = normalize(vec3(-lo / R * .30 + tl, 1.));
      // the whole mirror is a shallow dish: the reflection moves across it; the pointer sweeps the studio down it
      vec2 rv = N.xy * 2.2 + lp / (R * 3.7);
      rv.y += (sy - .5) * 1.1;
      float L = studio(rv, shim, sin(6.2831853 * u_ph.x) * (1. - still));
      L *= mix(1., .35 + 1.3 * hs, mis);
      vec3 g = goldTone(L * .95);
      // bevel: the top edges catch the light, the lower edges fall off; Fresnel brightening at the rim
      vec2 nd = normalize(lo + 1e-4);
      float bev = exp(-max(e, 0.) / .9);
      g += vec3(1., .94, .78) * bev * max(0., -nd.y) * .38;
      g *= 1. - bev * max(0., nd.y) * .35;
      g += goldTone(2.4) * pow(1. - N.z, 1.) * 1.5;
      g *= .80 + .20 * smoothstep(0., R * .7, e);                  // each segment darkens a touch toward its edges
      // a glint travels across the mirror every few seconds: segment by segment, each catches the light and lets it go
      vec2 cc = axPt(ax, R) / (R * 3.6);
      float gp = dot(cc, vec2(.62, .78)) * .5 + .5;
      float gw = exp(-pow((gp - (u_gw * 1.8 - .4)) / .09, 2.)) * (1. - still);
      g += goldTone(5.) * gw * (.55 + .45 * smoothstep(0., R * .5, e)) * .75;
      g += vec3(1., .97, .88) * gw * exp(-pow((dot(lo / R, vec2(.62, -.78)) - (u_gw * 1.8 - .4 - gp) * 6.) / .10, 2.)) * .55;
      col = mix(vec3(.16, .10, .03), g, smoothstep(0., .8, e));
    }
    // the tripod and the secondary in front of the open centre
    float strut = 0.;
    for (int k = 0; k < 3; k++) {
      float a = -1.5707963 + float(k) * 2.0943951; vec2 u = vec2(cos(a), sin(a));
      float al = dot(lp, u), pe = abs(dot(lp, vec2(-u.y, u.x)));
      strut = max(strut, (1. - smoothstep(.35, 1.05, pe)) * step(R * .45, al) * step(al, R * 4.25));
    }
    col = mix(col, vec3(.035, .025, .06), strut * .72);
    float sr = length(lp);
    col = mix(col, vec3(.04, .03, .07), 1. - smoothstep(R * .42, R * .42 + .9, sr));
    col += goldTone(1.8) * exp(-pow((sr - R * .42) / .7, 2.)) * .55;
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── CSS art: the mirror as SVG (fallbacks, the phone drawer) ─────────────────
function hexPts(cx, cy, r) { let s = ""; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 90); s += `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)} `; } return s.trim(); }
function mirrorSvg(R) {
  const cells = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r)); if (d >= 1 && d <= 2) cells.push([q, r]); }
  const W = Math.ceil(R * 8.66 + 8), Hh = Math.ceil(R * 8 + 8), cx = W / 2, cy = Hh / 2;
  const segs = cells.map(([q, r], i) => { const x = cx + R * Math.sqrt(3) * (q + r / 2), y = cy + R * 1.5 * r; return `<polygon points='${hexPts(x, y, R - 0.9)}' fill='url(#g${i % 3})'/>`; }).join("");
  const strut = [-90, 30, 150].map((a) => { const u = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]; return `M${(cx + u[0] * R * .45).toFixed(1)} ${(cy + u[1] * R * .45).toFixed(1)}L${(cx + u[0] * R * 4.2).toFixed(1)} ${(cy + u[1] * R * 4.2).toFixed(1)}`; }).join("");
  return svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${Hh}' viewBox='0 0 ${W} ${Hh}'><defs>` +
    `<linearGradient id='g0' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#FFF1C8'/><stop offset='.35' stop-color='#E2B860'/><stop offset='1' stop-color='#6E4E12'/></linearGradient>` +
    `<linearGradient id='g1' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='#E2B860'/><stop offset='.6' stop-color='#9C7428'/><stop offset='1' stop-color='#5A3E0E'/></linearGradient>` +
    `<linearGradient id='g2' x1='.2' y1='0' x2='.8' y2='1'><stop offset='0' stop-color='#F2D48E'/><stop offset='.5' stop-color='#C99A44'/><stop offset='1' stop-color='#6E4E12'/></linearGradient>` +
    `<radialGradient id='b'><stop offset='0' stop-color='#E2B860' stop-opacity='.16'/><stop offset='1' stop-color='#E2B860' stop-opacity='0'/></radialGradient></defs>` +
    `<ellipse cx='${cx}' cy='${cy}' rx='${(R * 5.5).toFixed(1)}' ry='${(R * 5).toFixed(1)}' fill='url(#b)'/>${segs}` +
    `<path d='${strut}' stroke='#09060F' stroke-opacity='.72' stroke-width='1.2'/><circle cx='${cx}' cy='${cy}' r='${(R * .42).toFixed(1)}' fill='#0A0712' stroke='#E2B860' stroke-opacity='.6'/></svg>`);
}
let cache = null;

export default function observatory() {
  if (cache) return cache;
  const K = "observatory", H = `html[data-theme="${K}"]`;

  // ── palette: cool blue-black, a violet nebula, ice as the second signature; gold only on the mirror ──
  const PAGE = "#04050C", SURF = "#0A0C17", RAISED = "#0F1220", HI = "#13162A", FLOAT = "#0D1020";
  const SIDE = "#0F0A22", SIDE_FG = "#E3DFF0", SIDE_SOFT = "#A49CC0";
  const TEXT = "#EEF0F8", SOFT = "#CDD1E2", MUTED = "#9EA4BC", DIM = "#8B91A8";
  const VIO = "#B49CFF", VIO2 = "#C8B6FF", ICE = "#8FB8FF", ICE_D = "#6A93DE", ON = "#120A2A";
  const V = (a) => `rgba(180,156,255,${a})`;
  const W = (a) => `rgba(255,255,255,${a})`;
  const EXPOSE = "cubic-bezier(.05,.7,.1,1)";
  const KPI = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const KPI_B = (x) => `${H} [data-tour="kpi-strip"] > div > div${x}, ${H} [data-tour="health-cards"] > div > div${x}`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const SCAN = `${H} [data-tour="hero"] > .pmo-scan`;
  const MARTIAN = (w = 87) => `font-family: 'Martian Mono', ui-monospace, monospace !important; font-variation-settings: 'wdth' ${w};`;
  const CORMORANT = "font-family: 'Cormorant Garamond', Georgia, serif !important; font-style: italic !important; font-weight: 600 !important;";
  const METRIC = { fontFamily: "'Inter Tight', 'Inter', sans-serif", fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" };
  const CARD_SH = `inset 0 1px 0 ${V(0.16)}, 0 0 0 1px rgba(0,0,0,.6), 0 14px 30px -20px rgba(0,0,0,.95)`;
  const mirror = mirrorSvg(15), mirrorS = mirrorSvg(11);
  // reticle ticks in the corners of the instrument panels (static)
  const reticle = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M1 8V1h7' fill='none' stroke='#B49CFF' stroke-opacity='.42' stroke-width='1'/></svg>`);
  const reticleR = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M23 16v7h-7' fill='none' stroke='#B49CFF' stroke-opacity='.30' stroke-width='1'/></svg>`);
  const star4 = (c, op = 1) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'><path d='M7 0L7.9 6.1 14 7 7.9 7.9 7 14 6.1 7.9 0 7 6.1 6.1Z' fill='${c}' fill-opacity='${op}'/><circle cx='7' cy='7' r='1.6' fill='#FFFFFF'/></svg>`);
  // still sky for fallbacks: a seeded scatter of dim stars
  const rnd = ((a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(71);
  let dots = ""; for (let i = 0; i < 46; i++) dots += `<circle cx='${(rnd() * 600).toFixed(1)}' cy='${(rnd() * 240).toFixed(1)}' r='${(0.6 + rnd() * 0.9).toFixed(2)}' fill='#DDE4FF' fill-opacity='${(0.25 + rnd() * 0.55).toFixed(2)}'/>`;
  const skyDots = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='240' viewBox='0 0 600 240'>${dots}</svg>`);
  let tdots = ""; for (let i = 0; i < 16; i++) tdots += `<circle cx='${(rnd() * 390).toFixed(1)}' cy='${(10 + rnd() * 46).toFixed(1)}' r='${(0.5 + rnd() * 0.5).toFixed(2)}' fill='#DDE4FF' fill-opacity='${(0.18 + rnd() * 0.3).toFixed(2)}'/>`;
  const tabDots = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='390' height='58' viewBox='0 0 390 58'>${tdots}</svg>`);
  const HERO_FALLBACK = `radial-gradient(38% 120% at 56% 20%, rgba(106,79,216,.42), transparent 70%), radial-gradient(22% 70% at 48% 30%, rgba(181,90,58,.30), transparent 70%), radial-gradient(30% 90% at 70% 10%, rgba(63,168,168,.18), transparent 70%), ${skyDots} 0 0 / 600px 240px repeat, #070912`;

  cache = {
    key: K, name: "First Light", mode: "dark", group: "2.0",
    blurb: "A segmented gold mirror and a deep field your pointer lenses. The nebula exposes deeper as projects complete.",
    swatch: { side: SIDE, page: PAGE, hero: "#120E2E", accent: VIO, line: "#E2B860" },
    fonts: [
      font("Inter Tight", "v2/inter-tight.woff2", "100 900"),
      font("Martian Mono", "v2/observatory-martian.woff2", "100 800"),
      font("Cormorant Garamond", "v2/observatory-cormorant-italic.woff2", "300 700", "italic"),
    ],
    font: { display: "'Inter Tight','Inter',sans-serif", mono: "'Martian Mono',ui-monospace,monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.02em", fontStyle: "normal" },
      h1: { fontWeight: 600, letterSpacing: "-0.02em", fontStyle: "normal" },
      h2: { fontWeight: 600, letterSpacing: "-0.01em", fontStyle: "normal" },
      metricXL: METRIC, metric: METRIC, metricSm: METRIC,
      label: { fontFamily: "'Inter Tight', 'Inter', sans-serif", fontWeight: 600, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontVariationSettings: "'wdth' 87", letterSpacing: "-0.01em", fontWeight: 400 },
    },
    r: { sm: 6, md: 10, lg: 14, xl: 18 },
    brand: { blue: VIO, blueBright: VIO2, gold: ICE, goldDeep: ICE_D, goldText: "#A9C4FF", blueText: VIO2, navy: SURF, navyDeep: PAGE },
    data: { positive: "#5ACFA8", info: "#7FA9F0", warning: "#E9BA5C", danger: "#F06A55", neutral: "#9EA4BC", violet: VIO, cyan: "#5FC8D8" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: FLOAT,
      sidebar: SIDE, sidebarFg: SIDE_FG, sidebarFgSoft: SIDE_SOFT, sidebarFgOn: "#FFFFFF", sidebarName: "#FFFFFF",
      sidebarBorder: "rgba(227,223,240,.10)", sidebarHover: "rgba(180,156,255,.08)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(4,5,12,.72)",
      border: W(0.07), borderStrong: W(0.14), borderAccent: V(0.42),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: ON,
      inputBg: "#090B15", inputBorder: W(0.12), inputFocus: VIO,
      rowAlt: "transparent", rowHover: V(0.06), rowActive: V(0.11),
      shadowSm: `inset 0 1px 0 ${W(0.05)}`,
      shadow: CARD_SH, shadowLg: `${CARD_SH}, 0 26px 50px -26px rgba(0,0,0,.95)`,
      glowSoft: (c) => `0 0 0 1px ${c}80, inset 0 1px 0 rgba(255,255,255,.06)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 0 4px ${c}1F, inset 0 1px 0 rgba(255,255,255,.08)`,
      wash: "14", washStrong: "24", badge: "22", ring: "55", glow: "3A",
      goldText: "#A9C4FF", cursorLight: V(0.05), cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(7,9,18,.62)", heroBorder: V(0.16),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: "transparent", heroAccent: "#F2EEFF",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: VIO, blueBright: VIO2, gold: ICE,
    },
    css: chrome2(K, {
      tip: FLOAT,
      navActive: `linear-gradient(90deg, ${V(0.20)}, ${V(0.07)} 70%, transparent)`,
      navShadow: `inset 0 0 0 1px ${V(0.30)}, inset 0 1px 0 ${W(0.06)}`,
      navOn: "#FFFFFF", rail: `radial-gradient(circle at 50% 50%, #FFFFFF 0 1.5px, transparent 2.5px), ${VIO}`, railGlow: `0 0 10px ${V(0.7)}`,
      tile: V(0.18), tileExtra: `box-shadow: inset 0 0 0 1px ${V(0.45)} !important;`,
      icon: "#FFFFFF", hoverIcon: "#FFFFFF", hoverTile: V(0.10), tabOn: VIO2,
      tabArt: `background: ${tabDots} center / 390px 58px no-repeat, linear-gradient(180deg, #120D28, ${SIDE});`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} body, ${H} table { font-variant-numeric: tabular-nums; }
${H} ::selection { background: ${V(0.35)}; color: #FFFFFF; }
${livingCss(K, { see: { shell: "transparent", page: "rgba(4,5,12,.28)" }, tilt: false })}
canvas.pmo-living-app, canvas.pmo-living-sidebar { animation: flCross .6s ease-out backwards; }
canvas.pmo-living-hero { animation: flCross .6s ease-out backwards; }
@keyframes flCross { from { opacity: 0; } }
/* the photographic curve 1 - exp(-3t), sampled: nothing slides, things rise from black */
@keyframes flExpose { 0% { opacity: 0; } 10% { opacity: .26; } 20% { opacity: .45; } 30% { opacity: .59; } 40% { opacity: .70; } 55% { opacity: .81; } 70% { opacity: .88; } 85% { opacity: .93; } 100% { opacity: 1; } }

/* ── page change: expose in DOM rank order (hero total, KPI strip, charts), opacity only ── */
${H}[data-enter] [data-tour="hero-total"] { animation: flExpose 700ms linear backwards; }
${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${n}), ${H}[data-enter] [data-tour="health-cards"] > div:nth-child(${n}) { animation: flExpose 700ms linear ${45 + (n - 1) * 45}ms backwards; }`).join("\n")}
${Array.from({ length: 12 }, (_, i) => `${H}[data-enter] tbody > tr:nth-child(${i + 1})`).join(", ")} { animation: flExpose 700ms linear backwards; }
${Array.from({ length: 11 }, (_, i) => `${H}[data-enter] tbody > tr:nth-child(${i + 2}) { animation-delay: ${Math.min(360, (i + 1) * 30)}ms; }`).join("\n")}
${H}[data-enter] [data-tour="projects-hero"], ${H}[data-enter] [data-tour="detail-hero"] { animation: flExpose 700ms linear backwards; }
${H}[data-enter] .recharts-wrapper { animation: flExpose 700ms linear 380ms backwards; }
${H}[data-calm][data-enter] * { animation: none !important; }

/* ── sidebar: violet-black, the mirror in a bay under the crest (drawn live; the SVG mirror is the fallback and the
   phone drawer) ── */
${H} [data-sidebar] { background: radial-gradient(120% 40% at 50% 0%, #17103A, transparent 70%), ${SIDE} !important; border-right: 0 !important; box-shadow: 1px 0 0 rgba(0,0,0,.7), 2px 0 0 ${V(0.06)} !important; }
${H} [data-sidebar] > [data-tour="brand"] { padding-bottom: 150px !important; border-bottom-color: ${V(0.12)} !important; }
@media (max-height: 819px) { ${H} [data-sidebar] > [data-tour="brand"] { padding-bottom: 122px !important; } }
${H} [data-sidebar][style*="width: 68px"] > [data-tour="brand"] { padding-bottom: 84px !important; }
${H}:not([data-living-sidebar="gl"]):not([data-living-sidebar="still"]):not([data-living-sidebar="paused"]) [data-sidebar] > [data-tour="brand"]::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: 6px; height: 138px; pointer-events: none; background: ${mirror} center / contain no-repeat; }
@media (max-height: 819px) { ${H}:not([data-living-sidebar="gl"]):not([data-living-sidebar="still"]):not([data-living-sidebar="paused"]) [data-sidebar] > [data-tour="brand"]::after { height: 110px; } }
${H} [data-sidebar][style*="width: 68px"] > [data-tour="brand"]::after { background-image: ${mirrorS} !important; height: 70px !important; }
${H}[data-fl-wait] [data-sidebar] > [data-tour="brand"]::after { opacity: .3; }
/* the collapsed rail's crest is an opaque image: inverted and screened, so it reads as a white crest on the night */
${H} [data-sidebar][style*="width: 68px"] > [data-tour="brand"] img { filter: grayscale(1) brightness(.85) contrast(1.6) !important; mix-blend-mode: screen; }
${H} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .3s ${EXPOSE}, color .2s ease !important; }
${H} [data-sidebar] [data-nav] > div { border-radius: 8px !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: inset 0 0 0 1px ${V(0.45)} !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 8px !important; bottom: 8px !important; border-radius: 2px !important; }
${H} [data-sidebar] button[aria-label$="sidebar"], ${H} [data-sidebar] > button[title$="sidebar"] { background: #1A1338 !important; border-color: ${V(0.35)} !important; color: ${SIDE_FG} !important; box-shadow: 0 0 0 3px ${SIDE} !important; }
${H} [data-tour="account-tools"] { border-top-color: ${V(0.12)} !important; background: linear-gradient(180deg, rgba(15,10,34,.0), rgba(10,7,24,.92) 30%) !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${VIO2}, #6F55D6) !important; color: ${ON} !important; box-shadow: 0 0 0 2px ${SIDE}, 0 0 0 3px ${V(0.5)} !important; font-weight: 700 !important; }
${H} [data-role-label] { color: ${VIO2} !important; background: ${V(0.12)} !important; border-color: transparent !important; box-shadow: inset 0 0 0 1px ${V(0.32)}; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${VIO} !important; color: ${ON} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${VIO} !important; color: ${ON} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: ${ICE} !important; opacity: .8 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${VIO} !important; opacity: 1 !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(8,5,20,.7) !important; color: ${SIDE_SOFT} !important; }

/* ── top bar: night glass .72 (no blur over the living layer); page titles in Cormorant italic ── */
${H} [data-topbar] { border-bottom: 1px solid ${V(0.10)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
@media (min-width: 720px) { ${H} [data-tour="page-title"] { ${CORMORANT} font-size: 28px !important; line-height: 1.05 !important; letter-spacing: 0 !important; } }

/* ── the dashboard header: a deep field above the figures, full strength in the gaps, glass under the figures ── */
${H} [data-tour="hero"] { border-color: ${V(0.18)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.6), 0 24px 50px -30px rgba(0,0,0,.95), inset 0 1px 0 ${W(0.05)} !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding-top: 116px !important; padding-bottom: 26px !important; } }
${H} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { background: transparent !important; }
${SCAN} { background: ${HERO_FALLBACK}; }
${H}[data-fl-wait] [data-tour="hero"] > .pmo-scan { background: #070912; }
${SCAN}::after { background: linear-gradient(180deg, transparent 0 60%, rgba(4,5,12,.0)) !important; }
${H} [data-tour="hero"] > div:not(.pmo-scan), ${H} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
${H} .pmo-verdict { ${CORMORANT} letter-spacing: 0 !important; line-height: 1 !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; } }
${H} .pmo-verdict::before { opacity: .18; inset: -12px -26px; animation-name: flVerdict; }
@keyframes flVerdict { 0%, 100% { opacity: .24; transform: scale(.975) } 50% { opacity: .40; transform: scale(1.025) } }
/* the Total in the same proportional face as CPI and SPI (lining, tabular figures) */
${H} [data-tour="hero-total"] > div:nth-child(2) { font-family: 'Inter Tight', 'Inter', sans-serif !important; font-weight: 600 !important; letter-spacing: -0.02em !important; font-variant-numeric: tabular-nums lining-nums !important; }
${H} [data-tour="hero-total"] > div:nth-child(2) > span:first-child { font-family: 'Inter Tight', sans-serif !important; letter-spacing: .06em !important; font-weight: 600 !important; }
/* First Light: the light lands on the figures as the count-up finishes, one sweep each, then solid */
@keyframes flSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${H}[data-fl-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${H}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${H}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 36%, #DCD2FF 45%, #FFFFFF 50%, #DCD2FF 55%, currentColor 64% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: flSweep .4s ease-out both; }
${H}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${H}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: glass .62, the sky shows through ── */
${H} [data-tour="projects-hero"] { background: rgba(7,9,18,.62) !important; border-color: ${V(0.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 36px -24px rgba(0,0,0,.95) !important; }
${H} [data-tour="projects-hero"]::before { background: radial-gradient(40% 140% at 78% 0%, rgba(106,79,216,.20), transparent 70%), radial-gradient(20% 90% at 64% 100%, rgba(181,90,58,.10), transparent 70%); opacity: 1; }
/* computers: the sky layer paints a short deep field in the empty middle of the strip and the header, and glass under
   their text, so the strip itself goes clear while that layer runs */
@media (min-width: 720px) {
  ${H}[data-living-app="gl"] [data-tour="projects-hero"], ${H}[data-living-app="gl"] ${PHDR.slice(H.length + 1)} { background: transparent !important; }
  /* Wave 2: the Projects strip is now a PageHero whose text spans the width, so the sky layer finds no empty
     gap to paint in; keep a nebula of its own (violet core, ember rim) instead of flat space */
  ${H}[data-living-app="gl"] [data-tour="projects-hero"]::before { opacity: 1 !important;
    background: radial-gradient(1.2px 1.2px at 71% 22%, rgba(255,255,255,.85), transparent 100%), radial-gradient(1px 1px at 86% 64%, rgba(255,255,255,.7), transparent 100%),
      radial-gradient(1.4px 1.4px at 93% 30%, rgba(230,220,255,.8), transparent 100%), radial-gradient(1px 1px at 63% 78%, rgba(255,255,255,.6), transparent 100%),
      radial-gradient(38% 130% at 84% 0%, rgba(120,90,235,.52), transparent 68%), radial-gradient(30% 95% at 66% 115%, rgba(196,98,60,.34), transparent 70%),
      radial-gradient(22% 70% at 96% 78%, rgba(80,120,230,.28), transparent 70%), linear-gradient(90deg, transparent 45%, rgba(40,30,90,.35)) !important; }
}
${H} [data-tour="projects-hero"] > * { position: relative; }
${PHDR} { background: rgba(7,9,18,.64) !important; border-color: ${V(0.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 36px -24px rgba(0,0,0,.95) !important; }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.02em !important; }
${H} [data-tour="detail-hero"] [style*="monospace"], ${H} [data-tour="detail-hero"] code { ${MARTIAN(87)} color: ${VIO2} !important; }

/* ── KPI cards: instrument panels against the sky (the card and its figures stay flat; the backplate tilts) ── */
${KPI} { background: ${SURF} !important; transform: none !important; isolation: isolate; border-color: ${W(0.07)} !important;
  box-shadow: inset 0 1px 0 ${V(0.30)}, 0 0 0 1px rgba(0,0,0,.65), 0 14px 26px -18px rgba(0,0,0,.95) !important; transition: box-shadow .42s ${EXPOSE}, border-color .42s ${EXPOSE} !important; }
${KPI_B("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: ${reticle} 7px 7px / 24px 24px no-repeat, ${reticleR} right 7px bottom 7px / 24px 24px no-repeat,
    radial-gradient(140% 80% at 30% -20%, ${V(0.10)}, transparent 55%), linear-gradient(180deg, ${HI}, ${SURF} 75%);
  box-shadow: inset 0 1px 0 ${V(0.45)}, inset 0 -1px 0 rgba(0,0,0,.5);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; }
${KPI_B("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .42s ${EXPOSE};
  background: radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(200,214,255,.06), transparent 70%), linear-gradient(90deg, transparent 8%, ${VIO2} 50%, transparent 92%) 0 0 / 100% 2px no-repeat; }
${KPI_B("[data-spot]::after")} { opacity: 1; }
${KPI_B("[data-fl-lp]")} { border-color: ${V(0.6)} !important; box-shadow: inset 0 1px 0 ${V(0.5)}, 0 0 0 3px ${V(0.16)}, 0 14px 26px -18px rgba(0,0,0,.95) !important; }
${H} [data-kpi] > div .pmo-cursor-light { display: none; }
${H} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${H} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: .9 !important; }
${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
/* KPI labels stay whole at 1280-1440: a slightly smaller, tighter caption and a smaller icon tile give the longest
   words ("RECOMMENDED", "NON-BUDGETED") a full line */
${H} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .035em !important; }
${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 22px !important; height: 22px !important; }
${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] svg { width: 12px !important; height: 12px !important; }
${H} [data-kpi] div:has(> div[style*="width: 28px"][style*="height: 28px"]) { gap: 7px !important; }
@media (min-width: 720px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; } }
@media (min-width: 1700px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
@media (max-width: 719px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; } }
/* other cards are solid plates with a violet hairline bevel */
${H} .pmo-page div:has(> .recharts-responsive-container), ${H} [data-tour="projects-table"] { box-shadow: inset 0 1px 0 ${V(0.22)}, 0 0 0 1px rgba(0,0,0,.55), 0 14px 26px -18px rgba(0,0,0,.95) !important; }

/* ── tab strip: a violet line with a small four-spike star at its centre; it exposes in place, never glides ── */
${H} [data-tour="tab-strip"] { border-bottom-color: ${W(0.07)} !important; background: rgba(4,5,12,.86); border-radius: 12px 12px 0 0; }
${H} [data-tour="tab-strip"] > div:last-child { height: 1.5px !important; bottom: 0 !important; border-radius: 1px !important; overflow: visible !important;
  background: linear-gradient(90deg, transparent, ${VIO} 18%, ${VIO2} 50%, ${VIO} 82%, transparent) !important; box-shadow: 0 0 10px ${V(0.55)} !important; transition: none !important; }
${H} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; background: ${star4(VIO2)} center / 14px 14px no-repeat; }
${H}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: flExpose 420ms linear backwards; }
${H} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(4,5,12,.80); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }

/* ── tables: a star catalogue. Martian Mono heads; the hovered row exposes a cool wash and a violet edge ── */
${H} table thead th { background: ${FLOAT} !important; color: ${MUTED} !important; ${MARTIAN(80)} font-size: 10px !important; font-weight: 500 !important;
  text-transform: uppercase; letter-spacing: .06em !important; box-shadow: inset 0 -1px 0 ${V(0.30)} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${W(0.05)} !important; }
${H} table, ${H} [data-tour="projects-table"], ${H} [data-tour="projects-filters"] { background-color: ${SURF} !important; }
${H} table tbody tr > td { background-color: ${SURF}; transition: background-color .42s ${EXPOSE}, box-shadow .42s ${EXPOSE}; }
${H} table tbody tr:hover > td { background-color: #121528 !important; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${VIO} !important; }
${H} table tbody td > span[aria-hidden="true"][style*="width: 96px"] { background: linear-gradient(90deg, transparent, ${SURF} 55%) !important; }
${H} table td [style*="monospace"] { ${MARTIAN(87)} }

/* ── charts: a dotted coordinate grid; series expose in rank order (cumulative line, areas, bars); a spiked star
   twinkles on the last point and a highlight passes along the cumulative line every 16 s ── */
${H} .recharts-cartesian-grid-horizontal line, ${H} .recharts-cartesian-grid-vertical line { stroke: ${V(0.20)} !important; stroke-dasharray: 1 6 !important; stroke-linecap: round; }
${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-opacity: .30; }
${H} #pmoActualFill stop:last-child { stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-linecap: round; stroke-linejoin: round; }
${H} .recharts-line { animation: flExpose 700ms linear 60ms backwards; }
${H} .recharts-area { animation: flExpose 700ms linear 180ms backwards; }
${H} .recharts-bar-rectangle { animation: flExpose 700ms linear 300ms backwards; }
${Array.from({ length: 14 }, (_, i) => `${H} .recharts-bar-rectangle:nth-child(${i + 2}) { animation-delay: ${300 + (i + 1) * 45}ms; }`).join("\n")}
${H} .recharts-sector { stroke: ${PAGE} !important; stroke-width: 2px; }
${H} .recharts-active-dot circle { stroke: ${PAGE} !important; stroke-width: 3px !important; }
${H} .recharts-tooltip-cursor { fill: ${V(0.06)} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${V(0.40)} !important; box-shadow: 0 20px 40px -20px rgba(0,0,0,.9) !important; }
${H} [role="tooltip"] { border: 1px solid ${V(0.35)} !important; box-shadow: 0 24px 44px -22px rgba(0,0,0,.9) !important; }
${H} .recharts-reference-line line { stroke: ${ICE} !important; stroke-dasharray: 3 5; stroke-opacity: .7; }
${H} .fl-star { pointer-events: none; transform-box: fill-box; transform-origin: center; animation: flTw 3.33s ease-in-out infinite, flExpose .7s linear backwards; }
@keyframes flTw { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
${H}[data-calm] .fl-star { animation: none; }

/* ── readable at rest: quiet controls stay quiet but legible (>= 3:1), unread dots pulse with a ring, not their ink ── */
${H} [data-kpi] button[aria-label^="Edit"][style*="opacity: 0.4"] { opacity: .9 !important; color: ${MUTED} !important; }
${H} table tbody td > div[style*="opacity: 0.4"] { opacity: .82 !important; }
${H} .past-dot[style*="min-width"] { animation: none !important; opacity: 1 !important; position: relative; box-shadow: 0 0 0 1px rgba(4,5,12,.6), 0 2px 10px -2px ${ICE}AA !important; }
${H} .past-dot[style*="min-width"]::after { content: ""; position: absolute; inset: -3px; border-radius: inherit; border: 1.5px solid ${ICE}; pointer-events: none; animation: flRing 2.6s ease-out infinite; }
@keyframes flRing { 0% { opacity: .75; transform: scale(.86); } 70%, 100% { opacity: 0; transform: scale(1.35); } }
${H}[data-calm] .past-dot::after { animation: none; opacity: 0; }
/* fixed data colours: the RACI blue is lifted so its letter reads on its own tint */
${H} [style^="color: rgb(74, 155, 224)"], ${H} [style*="; color: rgb(74, 155, 224)"] { color: #8EC3F5 !important; }

/* buttons press; the violet primary is magnetic and carries dark ink (white on violet fails AA) */
${H} button:active { scale: .975; }
${H} [style*="background: rgb(180, 156, 255)"], ${H} [style*="background: rgb(200, 182, 255)"] { color: ${ON} !important; }
${H} [style*="background: rgb(180, 156, 255)"] svg, ${H} [style*="background: rgb(200, 182, 255)"] svg { stroke: ${ON} !important; color: ${ON} !important; }
/* count badges painted white on the coral danger hue carry dark ink (white on it is 3:1) */
${H} [style*="background: rgb(240, 106, 85)"][style*="color: rgb(255, 255, 255)"] { color: #1A0703 !important; }
/* avatars painted white on a light accent gradient (ice or violet) get a deep violet disc instead */
${H} [style*="linear-gradient(135deg, rgb(143, 184, 255)"][style*="color: rgb(255, 255, 255)"], ${H} [style*="linear-gradient(135deg, rgb(180, 156, 255)"][style*="color: rgb(255, 255, 255)"] { background: radial-gradient(circle at 35% 30%, #7A63DA, #2E2268) !important; box-shadow: inset 0 0 0 1px ${V(0.45)} !important; }

/* ── phone tab bar: the mirror at full strength, seven gold segments whose sheen sweeps every 14 s, over still stars ── */
${H} #pmo-bottom-tabs { background: ${SIDE} !important; border-top: 0 !important; box-shadow: 0 -10px 24px -14px rgba(0,0,0,.85), inset 0 1px 0 ${V(0.14)} !important; }
/* the mirror's rim: one gold hairline along the top edge, brightest at the centre, breathing slowly */
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 12%; right: 12%; top: 0; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(226,184,96,.55) 22%, #F2D48E 46%, #FFF1C8 50%, #F2D48E 54%, rgba(226,184,96,.55) 78%, transparent);
  box-shadow: 0 0 8px rgba(226,184,96,.35); animation: flHair 9s ease-in-out infinite; }
@keyframes flHair { 0%, 100% { opacity: .62; } 50% { opacity: 1; } }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 2px !important; border-radius: 2px !important; top: 16px !important; background: ${VIO2} !important; box-shadow: 0 0 10px ${V(0.7)} !important; }
${H}[data-calm] #pmo-bottom-tabs::after { animation: none; }

/* ── phone: the top 190 px of the stacked header is a full-bleed deep field; the verdict sits on a plate below it ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-top: 196px !important; }
  ${SCAN} { background: radial-gradient(70% 90px at 60% 90px, rgba(106,79,216,.45), transparent 75%), radial-gradient(40% 60px at 40% 110px, rgba(181,90,58,.25), transparent 75%), ${skyDots} 0 0 / 600px 240px repeat-x, #070912; background-size: auto, auto, 600px 220px, auto; background-repeat: no-repeat, no-repeat, repeat-x, no-repeat; }
  ${SCAN} > canvas.pmo-living-hero { height: 196px !important; bottom: auto !important; border-radius: 18px 18px 0 0 !important; }
  ${H} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(7,9,18,.80); border-radius: 12px; padding: 10px 12px; margin: -8px -4px 0; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${H} [data-sidebar] > [data-tour="brand"] { padding-bottom: 130px !important; }
  ${H} [data-sidebar] > [data-tour="brand"]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 6px; height: 118px; pointer-events: none; background: ${mirror} center / contain no-repeat; }
}
`,
    live(o) {
      const calm = !!o.calm;
      alive(o, { see: PAGE, tiltMax: 3 });
      start(calm);
    },
  };
  return cache;
}

const PBAND = 190;   // phones: the deep-field band above the figures (css px; the plate starts just under it)

// ── the living part ─────────────────────────────────────────────────────────────────────────────────────────────────
function start(calm0) {
  const html = document.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const phone = coarse || innerWidth < 720;
  const sim = !!window.__PMO_SIM__;
  const now = () => performance.now();
  const calm = () => calm0 || html.hasAttribute("data-calm");
  const T0 = now();
  const MKEY = "pmo-v2-moment-observatory";
  const CARD_SEL = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  const ease = (x) => 1 - Math.exp(-3 * Math.max(0, x));        // the photographic curve
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ── state ──
  const S = {
    stamp: -1, t: 0, dt: 0,
    D: .5, Dt: .5,                                                   // exposure depth (earned value / CAPEX), eased over 4 s
    ptr: { x: -1, y: -1, at: -1e9, in: false },
    lens: { x: 0, y: 0, a: 0, ta: 0 },                              // hero lens (css px within the hero)
    pulse: { r: [0, 0, 1, 1], t0: -1e9, el: null },                 // card lens pulse (viewport css px)
    tap: [0, 0, 0, 0], tapT0: -1e9,
    slew: 0, slewV: 0, slewT: 0, slewSign: 1,
    par: [0, 0], parT: [0, 0], vel: 0, lastSc: 0, lastScAt: 0,
    rexT0: -1e9, k0: [0, 0, 0, 0], k1: [0, 0, 0, 0],
    side: { sy: .35, syT: .35, shim: 0, nh: [0, 0, 0, 0], nhA: 0, nhT: 0, nhEl: null, bay: [0, 0, 0, 0], nav: [0, 0, 0, 0] },
    hero: { pv: [0, 0, 0, 0], pc: [0, 0, 0, 0], ps: [0, 0, 0, 0], pt: [0, 0, 0, 0], st: Array.from({ length: 8 }, () => [0, 0, 0, 0]), core: [500, 40], el: null, at: -1e9 },
    mo: { state: "done", t0: 0, base: 0, k: 1, flareAt: -1, sweptAt: -1, lastTxt: "", lastChange: 0, at: 0 },
  };
  let seen = false; try { seen = !!sessionStorage.getItem(MKEY); } catch {}
  if (!seen && !calm() && !sim) { S.mo.state = "wait"; html.setAttribute("data-fl-wait", ""); }

  // ── data: exposure depth = the portfolio's progress (earned value / CAPEX total); neutral .5 without data ──
  const take = (d) => {
    if (!d) return;
    let v = d.pctComplete != null ? +d.pctComplete : NaN;
    if (!isFinite(v)) { const tot = +d.total_capex || +d.df_recommended_total || +d.approved_total; if (tot > 0 && d.total_ev != null) v = +d.total_ev / tot; }
    if (isFinite(v)) { if (v > 1.5) v /= 100; S.Dt = Math.max(0, Math.min(1, v)); if (calm()) { S.D = S.Dt; redrawStill(); } }
  };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__fl) {
      const tap = function (input) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__fl = true; window.fetch = tap;
    }
  } catch {}

  // ── measurement (layout reads only here: at most 4 Hz during the moment, else 1 Hz, never per frame) ──
  const textBox = (el, hr) => {
    if (!el) return [0, 0, 0, 0];
    let l = 1e9, t = 1e9, rr = -1e9, b = -1e9;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rg = document.createRange(); let n;
    while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (!r.width) continue;
      l = Math.min(l, r.left); t = Math.min(t, r.top); rr = Math.max(rr, r.right); b = Math.max(b, r.bottom); }
    el.querySelectorAll("svg, [class*='dot'], span[style*='border-radius: 50%']").forEach((d) => { const r = d.getBoundingClientRect(); if (r.width && r.width < 40) { l = Math.min(l, r.left); t = Math.min(t, r.top); rr = Math.max(rr, r.right); b = Math.max(b, r.bottom); } });
    return rr > l ? [l - hr.left, t - hr.top, rr - l, b - t] : [0, 0, 0, 0];
  };
  const overlaps = (x, y, pad, boxes) => boxes.some((r) => r[2] > 0 && x > r[0] - pad && x < r[0] + r[2] + pad && y > r[1] - pad && y < r[1] + r[3] + pad);
  function measureHero() {
    const el = document.querySelector('[data-tour="hero"]'); const Hr = S.hero;
    if (!el) { Hr.el = null; return; }
    const hr = el.getBoundingClientRect(); if (!hr.width) return;
    if (Hr.el !== el) { Hr.el = el; onHeroMount(); }
    Hr.pv = textBox(el.querySelector(":scope > div:has(.pmo-verdict)"), hr);
    Hr.pc = textBox(el.querySelector('div:has(> [data-tour="hero-cpi-hint"])'), hr);
    Hr.ps = textBox(el.querySelector('div:has(> [data-tour="hero-spi-hint"])'), hr);
    Hr.pt = textBox(el.querySelector('[data-tour="hero-total"]'), hr);
    const W = hr.width, Hh = hr.height, boxes = [Hr.pv, Hr.pc, Hr.ps, Hr.pt];
    const st = Hr.st; st.forEach((s) => { s[0] = s[1] = s[2] = s[3] = 0; });
    if (phone) {
      const band = PBAND;
      [[.16, 62, .82], [.44, 150, .62], [.70, 44, .95], [.88, 168, .55]].forEach(([fx, y, b], i) => { st[i] = [W * fx, Math.min(y, band - 30), b, i * .27]; });
      Hr.core = [W * .58, 96];
      if (calm()) { st.forEach((s, i) => { if (i !== 2) s[2] = 0; }); }
      return;
    }
    // the star that flares beside the Total: just above-right of its caption, clear of its rect
    const top = boxes.reduce((m, r) => (r[2] > 0 ? Math.min(m, r[1]) : m), Hh);
    const band = Math.max(30, top - 10);
    if (Hr.pt[2] > 0) st[0] = [Math.min(W - 14, Hr.pt[0] + Hr.pt[2] - 4), Math.max(16, Hr.pt[1] - 30), .95, .1];
    else st[0] = [W - 60, band * .45, .95, .1];
    // the open sky between the verdict and CPI: the core of the nebula and one star in the gap
    const gl = Hr.pv[2] > 0 ? Hr.pv[0] + Hr.pv[2] : W * .3, gr = Hr.pc[2] > 0 ? Hr.pc[0] : W * .62;
    Hr.core = [gr - gl > 160 ? (gl + gr) / 2 + (gr - gl) * .08 : W * .52, band * .62];
    const cand = [[.05, .30, .62], [.17, .62, .80], [.30, .22, .48], [.41, .48, .90], [.60, .30, .58], [.73, .66, .72], [.86, .20, .50]];
    let k = 1;
    for (const [fx, fy, b] of cand) { if (k > 6) break; const x = W * fx, y = Math.max(14, band * fy);
      if (overlaps(x, y, 30, boxes) || Math.hypot(x - st[0][0], y - st[0][1]) < 70) continue; st[k] = [x, y, b, fx * 3.7]; k++; }
    if (gr - gl > 150) { const x = gl + (gr - gl) * .62, y = (Hr.pc[1] + Hr.pc[3] * .5) || Hh * .7; if (!overlaps(x, y, 28, boxes)) { st[7] = [x, y, .52, .77]; } }
    if (calm()) { for (let i = 1; i < 8; i++) st[i][2] = 0; }   // the still frame: one spiked star at the upper right
  }
  function measureSide() {
    const sb = document.querySelector("[data-sidebar]"); if (!sb) return;
    const r = sb.getBoundingClientRect(); if (!r.width) return;
    const br = sb.querySelector(':scope > [data-tour="brand"]'), nav = sb.querySelector(":scope > nav"), acct = sb.querySelector(':scope > [data-tour="account-tools"]');
    if (br) { const b = br.getBoundingClientRect(); const inner = br.firstElementChild ? br.firstElementChild.getBoundingClientRect() : b;
      const y0 = inner.bottom - r.top + 4, y1 = b.bottom - r.top; S.side.bay = [0, y0, r.width, Math.max(0, y1 - y0)]; }
    if (nav) { const n = nav.getBoundingClientRect(); const bot = acct ? acct.getBoundingClientRect().top : n.bottom; S.side.nav = [0, n.top - r.top, r.width, bot - n.top]; }
  }
  // the Projects strip / project header: its text as two clusters either side of the widest empty gap
  function measureStrip() {
    const el = document.querySelector('[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])');
    if (!el || phone) { S.k0 = S.k1 = [0, 0, 0, 0]; return; }
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const boxes = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const rg = document.createRange(); let n;
    while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); for (const b of rg.getClientRects()) if (b.width) boxes.push(b); }
    el.querySelectorAll("button, svg, [role='button']").forEach((b) => { const q = b.getBoundingClientRect(); if (q.width) boxes.push(q); });
    if (!boxes.length) { S.k0 = S.k1 = [0, 0, 0, 0]; return; }
    const iv = boxes.map((b) => [b.left - r.left, b.right - r.left]).sort((a, b) => a[0] - b[0]);
    let gapAt = -1, gapW = 0, reach = iv[0][1];
    for (let i = 1; i < iv.length; i++) { if (iv[i][0] - reach > gapW) { gapW = iv[i][0] - reach; gapAt = reach; } reach = Math.max(reach, iv[i][1]); }
    const uni = (f) => { let l = 1e9, t = 1e9, rr = -1e9, bb = -1e9; for (const b of boxes) { const x = b.left - r.left; if (!f(x)) continue;
      l = Math.min(l, x); t = Math.min(t, b.top - r.top); rr = Math.max(rr, b.right - r.left); bb = Math.max(bb, b.bottom - r.top); } return rr > l ? [l, t, rr - l, bb - t] : [0, 0, 0, 0]; };
    if (gapW < 120) { S.k0 = uni(() => true); S.k1 = [0, 0, 0, 0]; return; }
    S.k0 = uni((x) => x <= gapAt); S.k1 = uni((x) => x > gapAt);
  }
  let mTimer = 0;
  let sig = "";
  const remeasure = () => { if (document.hidden) return; measureHero(); measureStrip(); if (!phone) measureSide();
    if (calm()) { const s2 = JSON.stringify([S.hero.pv, S.hero.pt, S.hero.st, S.side.bay, S.side.nav, S.D]); if (s2 !== sig) { sig = s2; redrawStill(); } } };
  const schedule = (ms) => { clearTimeout(mTimer); mTimer = setTimeout(remeasure, ms); };
  setInterval(() => { if (!document.hidden) remeasure(); }, 1000);
  addEventListener("resize", () => schedule(160), { passive: true });
  setTimeout(remeasure, 60);

  // ── the hero lens, the card lens pulse, nav hover, the sidebar sweep ──
  if (!coarse) {
    addEventListener("pointermove", (e) => { S.ptr.x = e.clientX; S.ptr.y = e.clientY; S.ptr.at = now(); S.ptr.in = true; }, { passive: true });
    addEventListener("pointerout", (e) => { if (!e.relatedTarget) S.ptr.in = false; }, { passive: true });
    addEventListener("blur", () => { S.ptr.in = false; }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      const t = e.target && e.target.closest ? e.target : null; if (!t) return;
      const c = t.closest(CARD_SEL);
      if (c !== S.pulse.el) { S.pulse.el = c; if (c && !calm()) { const r = c.getBoundingClientRect(); S.pulse.r = [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; S.pulse.t0 = now(); } }
      const nv = t.closest("[data-sidebar] [data-nav]");
      if (nv !== S.side.nhEl) { S.side.nhEl = nv;
        if (nv) { const sb = nv.closest("[data-sidebar]").getBoundingClientRect(), r = nv.getBoundingClientRect(); S.side.nh = [r.left - sb.left, r.top - sb.top, r.width, r.height]; S.side.nhT = 1; }
        else S.side.nhT = 0; }
    }, { passive: true });
  }

  // ── the moment: First Light ──
  const mt = (n) => S.mo.base + (n - S.mo.t0) / 1000 * S.mo.k;
  function moment(n) {
    const M = S.mo;
    if (M.state === "done") return;
    if (M.state === "wait") {
      if (n - M.at < 150) return; M.at = n;
      const hs = html.getAttribute("data-living-hero");
      if (hs === "off") { M.state = "done"; html.removeAttribute("data-fl-wait"); return; }
      if (hs !== "gl") return;
      const h = document.querySelector('[data-tour="hero"]'); if (!h) return;
      const r = h.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
      M.state = "run"; M.t0 = n; M.k = 1; M.base = 0; M.lastChange = n;
      const fast = () => { if (M.state !== "run") return; const tm = mt(now()); M.base = tm; M.t0 = now(); M.k = Math.max(1, (3 - tm) / .3); };
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) => addEventListener(ev, fast, { passive: true, once: true }));
      return;
    }
    const tm = mt(n);
    const tot = document.querySelector('[data-tour="hero-total"] > div:nth-child(2)');
    const txt = tot ? tot.textContent : "";
    if (txt !== M.lastTxt) { M.lastTxt = txt; M.lastChange = n; }
    const counted = n - M.lastChange > 200 || M.k > 1;
    if (M.flareAt < 0 && ((tm >= 2.15 && counted) || tm >= 2.6)) {
      M.flareAt = tm; html.setAttribute("data-fl-sweep", ""); setTimeout(() => html.removeAttribute("data-fl-sweep"), 900);
    }
    if (tm >= 3 || (M.flareAt >= 0 && tm >= M.flareAt + .45)) { M.state = "done"; html.removeAttribute("data-fl-wait"); try { sessionStorage.setItem(MKEY, "1"); } catch {} }
  }
  // (align, exposure multiplier, reveal, flare) of the moment
  function momentVals(n) {
    const M = S.mo;
    if (calm() || M.state === "done") return [1, 1, 2, 0];
    if (M.state === "wait") return document.querySelector('[data-tour="hero"]') ? [0, 0, 0, 0] : [1, 1, 2, 0];
    const tm = mt(n);
    const align = ease(tm / 1.1 * 1.25);
    const ex = tm < 1.1 ? 0 : ease((tm - 1.1) / 1.2);
    const rev = tm < 1.1 ? 0 : Math.min(2, (tm - 1.1) / 1.2 * 1.05);
    const fl = M.flareAt < 0 ? 0 : Math.max(0, 1 - Math.abs((tm - M.flareAt) / .15 - 1));
    return [align, ex, rev, fl];
  }

  // ── page change: the telescope slew and the nebula re-exposes ──
  function onHeroMount() { if (S.mo.state === "done" && !calm()) S.rexT0 = now(); }
  new MutationObserver(() => {
    if (html.getAttribute("data-enter-kind") === "page" && html.hasAttribute("data-enter") && !calm()) {
      S.slewT += S.slewSign * 2 * Math.PI / 180; S.slewSign = -S.slewSign; S.rexT0 = now(); schedule(320);
    }
  }).observe(html, { attributes: true, attributeFilter: ["data-enter"] });

  // ── one step per frame (called from the first uniform read of each layer, guarded) ──
  function step() {
    const n = now(); if (n - S.stamp < 4) return; const dtR = S.stamp < 0 ? 0 : Math.min(.5, (n - S.stamp) / 1000), dt = Math.min(.05, dtR); S.stamp = n; S.dt = dt;
    S.t = (n - T0) / 1000;
    if (calm()) { S.D = S.Dt; return; }
    S.D += (S.Dt - S.D) * (1 - Math.exp(-dt / 1.2));
    // pointer parallax (very small) and, on phones, scroll velocity
    const px = S.ptr.in ? S.ptr.x / innerWidth - .5 : 0, py = S.ptr.in ? S.ptr.y / innerHeight - .5 : 0;
    S.parT[0] = -px; S.parT[1] = -py + S.vel * .004;
    S.vel *= Math.exp(-dt * 3);
    // (time constant ~0.28 s: it follows the hand softly, then is fully at rest instead of creeping for seconds)
    for (let i = 0; i < 2; i++) S.par[i] += (S.parT[i] - S.par[i]) * (1 - Math.exp(-dtR * 3.6));   // real time: settles on time on a slow GPU too
    // slew spring (critically damped, w = 5)
    const w = 5, x = S.slew - S.slewT - S.vel * .00004;
    S.slewV += (-w * w * x - 2 * w * S.slewV) * dt; S.slew += S.slewV * dt;
    // the hero lens
    const hc = heroL && heroL.canvas && heroL.canvas._hr;
    if (hc && S.ptr.in && !phone) {
      const lx = S.ptr.x - hc.left, ly = S.ptr.y - hc.top, inside = lx > 0 && ly > 0 && lx < hc.width && ly < hc.height;
      S.lens.ta = inside ? 1 : 0;
      if (inside) { const k = S.lens.a < .02 ? 1 : 1 - Math.exp(-dt * 16); S.lens.x += (lx - S.lens.x) * k; S.lens.y += (ly - S.lens.y) * k; }
    } else if (!S.touchHero) S.lens.ta = 0;
    S.lens.a += (S.lens.ta - S.lens.a) * (1 - Math.exp(-dt * (S.lens.ta > S.lens.a ? 6 : 4)));
    // the sidebar: the pointer sweeps the studio down the mirror; nav hover fades
    const sb = S.side;
    if (S.ptr.in && S.ptr.x < 250 && !phone) { const sh = document.querySelector("[data-sidebar]"); const hgt = sh ? sh.clientHeight || innerHeight : innerHeight; sb.syT = Math.max(0, Math.min(1, S.ptr.y / hgt)); }
    const prev = sb.sy; sb.sy += (sb.syT - sb.sy) * (1 - Math.exp(-dt * 3.5));
    sb.shim = Math.min(1, sb.shim * Math.exp(-dt * 1.4) + Math.abs(sb.sy - prev) * 6);
    sb.nhA += (sb.nhT - sb.nhA) * (1 - Math.exp(-dt * 9));
    // touch ring decay
    if (S.tap[3] > 0) { const a = (n - S.tapT0) / 600; S.tap[3] = a >= 1 ? 0 : 1 - a; if (S.touchHero) { S.lens.ta = a >= 1 ? 0 : 1; if (a >= 1) S.touchHero = false; } }
    moment(n);
  }
  const pick = (f) => () => { step(); return f(); };

  let appL = null, heroL = null, sideL = null;
  const redrawStill = () => { [appL, heroL, sideL].forEach((l) => { if (l && l.canvas) l.set("u_still", 1); }); };

  // ── the sky behind the app ──
  const SEL = (n) => `[data-tour="kpi-strip"] > div:nth-child(${n}) > div, [data-tour="health-cards"] > div:nth-child(${n}) > div`;
  const rects = { u_side: "[data-sidebar]", u_hero: '[data-tour="hero"]' };
  for (let i = 0; i < 7; i++) rects["u_c" + i] = SEL(i + 1);
  rects.u_c7 = '[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  rects.u_c8 = '.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]';
  rects.u_c9 = ".pmo-page .pmo-reveal > div";
  rects.u_c10 = ".pmo-page .pmo-reveal + .pmo-reveal > div";
  rects.u_c11 = '.pmo-page .pmo-card-in, [data-tour="projects-filters"]';
  const flow = () => { const a = (S.t / (phone ? 14 : 21)) % 1; return [a * 84, ((a + .5) % 1) * 84, 1 - Math.abs(2 * a - 1)]; };
  const lensT = () => { const a = (now() - S.pulse.t0) / 600; return calm() || a >= 1 ? 1 : Math.max(0, a); };
  appL = layer({ where: "app", name: "app", fragment: APP(phone), rects, fallback: "#04050C", still: 18, scale: phone ? .4 : .9, budget: phone ? 220000 : 1400000,
    uniforms: {
      u_desk: phone ? 0 : 1, u_still: calm() ? 1 : 0,
      u_ph: pick(() => [(S.t / 140) % 1, (S.t / 260) % 1]), u_slew: () => S.slew, u_par: () => S.par,
      u_lens: () => S.pulse.r, u_lensT: lensT, u_tap: () => S.tap,
      u_k0: () => S.k0, u_k1: () => S.k1, u_flow: flow,
      u_fx: () => { const n = now(), rx = n - S.rexT0 < 2000 ? .3 + .7 * ease((n - S.rexT0) / 700) : 1; return [rx * (1.1 + 1.2 * S.D), S.D, (S.t / 15) % 1, calm() ? 1 : 0]; },
    } });

  // a rare meteor: every 20-40 s a hairline crosses the open sky above the ridge in 0.9 s (never under reduced motion)
  const met = { t0: -1e9, next: 9 + Math.random() * 10, v: [0, 0, 0, -1] };
  const meteor = () => {
    if (calm()) return [0, 0, 0, -1];
    const hc = heroL && heroL.canvas && heroL.canvas._hr;
    if (S.t >= met.next && hc && hc.width > 200) {
      met.next = S.t + 20 + Math.random() * 20; met.t0 = S.t;
      const cy = phone ? PBAND * .7 : S.hero.core[1], ltr = Math.random() < .5;
      const x = hc.width * (.1 + .6 * Math.random()) + (ltr ? 0 : 200), y = Math.max(8, cy * (.08 + .3 * Math.random()));
      met.v = [x, y, (ltr ? 0 : Math.PI) + (ltr ? 1 : -1) * (.12 + .16 * Math.random()), 0];
    }
    const a = (S.t - met.t0) / .9; met.v[3] = a >= 0 && a < 1 ? a : -1; return met.v;
  };
  // ── the deep field ──
  heroL = layer({ where: "hero", name: "hero", fragment: HERO(phone), still: 18, scale: "device", fallback: "#070912",
    uniforms: {
      u_still: calm() ? 1 : 0, u_band: PBAND,
      u_dr: () => { const a = 6.2831853 * S.t / (phone ? 100 : 150); if (calm()) return [0, 0, 1];
        // the core breathes on two slow incommensurate beats, so its glow is never quite at rest (broad light: it reads the
        // same on a phone's soft canvas and on a sharp one)
        const br = phone ? .06 * Math.sin(6.2831853 * S.t / 13) + .04 * Math.sin(6.2831853 * S.t / 21 + 1) : .045 * Math.sin(6.2831853 * S.t / 16);
        return [Math.cos(a) * (phone ? 50 : 17), Math.sin(a) * (phone ? 38 : 8.5), 1 + br]; },
      u_pv: pick(() => S.hero.pv), u_pc: () => S.hero.pc, u_ps: () => S.hero.ps, u_pt: () => S.hero.pt,
      u_s0: () => S.hero.st[0], u_s1: () => S.hero.st[1], u_s2: () => S.hero.st[2], u_s3: () => S.hero.st[3],
      u_s4: () => S.hero.st[4], u_s5: () => S.hero.st[5], u_s6: () => S.hero.st[6], u_s7: () => S.hero.st[7],
      u_lp: () => [S.lens.x, S.lens.y, S.lens.a, phone ? 40 : 48],
      u_ex: () => { const n = now(), m = momentVals(n); const rx = n - S.rexT0 < 2000 ? .3 + .7 * ease((n - S.rexT0) / 700) : 1;
        return [(.07 + .93 * m[1]) * rx * (1.1 + 1.2 * S.D), S.D, m[2], m[3]]; }, u_flow: flow,
      u_core: () => S.hero.core, u_par: () => S.par, u_ph: () => [(S.t / (phone ? 80 : 100)) % 1, (S.t / (phone ? 128 : 160)) % 1], u_sw: () => (S.t / 19) % 1,
      u_met: meteor,
    } });

  // ── the mirror (computers) ──
  if (!phone) sideL = layer({ where: "sidebar", name: "sidebar", fragment: SIDE, alpha: false, still: 18, scale: "device", fps: 30, fallback: "#0F0A22",
    uniforms: {
      u_still: calm() ? 1 : 0,
      u_bay: pick(() => S.side.bay), u_nav: () => S.side.nav,
      u_nh: () => (S.side.nhA > .01 ? S.side.nh : [0, 0, 0, 0]),
      u_ph: () => [(S.t / 23) % 1, (S.t / 31) % 1],
      u_gw: () => (calm() ? 0 : (S.t / 8.5) % 1),
      u_mir: () => { const m = momentVals(now()); return [m[0], S.side.shim + S.side.nhA * .15, S.side.sy, calm() ? 1 : 0]; },
    } });

  if (calm()) return;
  chartLife();

  if (phone) {
    // the drawer: pause the sky while it is open
    let open = false; setInterval(() => { const sb = document.querySelector("[data-sidebar]"); if (!sb || innerWidth >= 720) return;
      const r = sb.getBoundingClientRect(), o = r.right > 40 && r.left > -20; if (o === open) return; open = o; if (o) { appL.pause(); heroL.pause(); } else { appL.resume(); heroL.resume(); } }, 400);
    // scroll velocity shifts the parallax depth with a slight slew
    document.addEventListener("scroll", (e) => { const el = e.target && e.target.nodeType === 1 ? e.target : document.scrollingElement; if (!el) return;
      const n = now(), y = el.scrollTop; if (n - S.lastScAt < 300) { const v = (y - S.lastSc) / Math.max(8, n - S.lastScAt) * 1000; S.vel += (Math.max(-3000, Math.min(3000, v)) - S.vel) * .3; }
      S.lastSc = y; S.lastScAt = n; }, { passive: true, capture: true });
    // a touch makes a brief Einstein ring at the finger (in the field or in the sky)
    addEventListener("touchstart", (e) => { const t = e.touches && e.touches[0]; if (!t) return; S.tap = [t.clientX, t.clientY, 0, 1]; S.tapT0 = now();
      const hc = heroL.canvas && heroL.canvas._hr; if (hc && t.clientX > hc.left && t.clientX < hc.left + hc.width && t.clientY > hc.top && t.clientY < hc.top + hc.height) {
        S.lens.x = t.clientX - hc.left; S.lens.y = t.clientY - hc.top; S.touchHero = true; S.lens.ta = 1; } }, { passive: true });
    // a long-press on a card: a lens pulse round it
    let lpT = 0, lpEl = null;
    addEventListener("touchstart", (e) => { const c = e.target && e.target.closest && e.target.closest(CARD_SEL); clearTimeout(lpT); if (!c) return;
      lpT = setTimeout(() => { lpEl = c; c.setAttribute("data-fl-lp", ""); const r = c.getBoundingClientRect(); S.pulse.r = [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; S.pulse.t0 = now(); }, 450); }, { passive: true });
    const endLp = () => { clearTimeout(lpT); if (lpEl) { const el = lpEl; lpEl = null; setTimeout(() => el.removeAttribute("data-fl-lp"), 600); } };
    addEventListener("touchend", endLp, { passive: true }); addEventListener("touchcancel", endLp, { passive: true });
    addEventListener("touchmove", () => clearTimeout(lpT), { passive: true });
  }
}

// Alive data: when a line's data lands, a small spiked star exposes on its last point and twinkles (0.3 Hz); every 16 s
// a faint highlight passes along the cumulative line. Paths are read once per chart, never per frame.
function chartLife() {
  const NS = "http://www.w3.org/2000/svg", seen = new WeakSet();
  const curves = () => document.querySelectorAll(".recharts-area-curve, .recharts-line-curve");
  const visible = (p) => { const r = p.getBoundingClientRect(); return r.width > 40 && r.bottom > 0 && r.top < innerHeight; };
  const star = (path) => {
    if (path.getAttribute("stroke-dasharray")) return;
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len) return;
    const pt = path.getPointAtLength(len), g = document.createElementNS(NS, "path");
    const x = pt.x, y = pt.y, a = 10, w = 1.2;
    g.setAttribute("d", `M${x} ${y - a}L${x + w} ${y - w}L${x + a} ${y}L${x + w} ${y + w}L${x} ${y + a}L${x - w} ${y + w}L${x - a} ${y}L${x - w} ${y - w}Z`);
    g.setAttribute("fill", "#F2EEFF"); g.setAttribute("class", "fl-star"); g.style.filter = "drop-shadow(0 0 4px rgba(200,182,255,.95))";
    (path.ownerSVGElement || path.parentNode).appendChild(g);   // on top of the chart's own end dot
  };
  const pass = (path) => {
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len || len < 80) return;
    const o = path.cloneNode(false); o.removeAttribute("class"); o.setAttribute("fill", "none"); o.setAttribute("stroke", "#EEE8FF");
    o.setAttribute("stroke-width", "2.5"); o.setAttribute("stroke-linecap", "round"); o.style.pointerEvents = "none";
    o.style.filter = "drop-shadow(0 0 5px rgba(180,156,255,.9))"; o.setAttribute("stroke-dasharray", `60 ${len + 100}`); o.style.opacity = ".8";
    path.parentNode.appendChild(o);
    const an = o.animate([{ strokeDashoffset: 60 }, { strokeDashoffset: -len }], { duration: 2400, easing: "cubic-bezier(.45,0,.25,1)" });
    an.onfinish = () => o.remove();
  };
  setInterval(() => {
    if (document.hidden) return;
    curves().forEach((p) => { if (seen.has(p) || !visible(p)) return; seen.add(p); setTimeout(() => star(p), 1100); });
  }, 1000);
  setInterval(() => {
    if (document.hidden) return;
    const solid = [...curves()].filter((p) => !p.getAttribute("stroke-dasharray") && visible(p));
    if (solid[0]) pass(solid[0]);
  }, 16000);
}
