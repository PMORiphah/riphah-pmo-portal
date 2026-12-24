import{a as ut,c as ft,l as mt,b as it,G as lt}from"./kit2-PJdCpW76.js";import{aZ as nt,a$ as V}from"./index-CY6K9QeW.js";import"./react-TgjMUsKx.js";import"./icons-DXRdNB_F.js";import"./vendor-LTMlMF5J.js";const ct=`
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
`,gt=`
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
`,dt=`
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
`,ht=12,vt=Array.from({length:ht},(m,e)=>`uniform vec4 u_c${e};`).join(""),xt=Array.from({length:ht},(m,e)=>`card(p, u_c${e}, sh, rim, inC);`).join(""),bt=m=>(m?`#define PHONE
`:"")+lt+ct+dt+`
uniform vec4 u_side; uniform vec4 u_hero; uniform float u_desk; uniform vec4 u_k0; uniform vec4 u_k1; uniform vec4 u_fx;
uniform vec2 u_ph; uniform float u_slew; uniform vec2 u_par; uniform vec3 u_flow; uniform vec4 u_lens; uniform float u_lensT; uniform vec4 u_tap;
${vt}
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
  ${xt}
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
}`,yt=m=>(m?`#define PHONE
`:"")+lt+ct+gt+dt+`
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
}`,wt=lt+ct+`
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
}`;function _t(m,e,$){let d="";for(let S=0;S<6;S++){const g=Math.PI/180*(60*S-90);d+=`${(m+$*Math.cos(g)).toFixed(2)},${(e+$*Math.sin(g)).toFixed(2)} `}return d.trim()}function pt(m){const e=[];for(let u=-2;u<=2;u++)for(let b=-2;b<=2;b++){const k=Math.max(Math.abs(u),Math.abs(b),Math.abs(-u-b));k>=1&&k<=2&&e.push([u,b])}const $=Math.ceil(m*8.66+8),d=Math.ceil(m*8+8),S=$/2,g=d/2,c=e.map(([u,b],k)=>{const t=S+m*Math.sqrt(3)*(u+b/2),C=g+m*1.5*b;return`<polygon points='${_t(t,C,m-.9)}' fill='url(#g${k%3})'/>`}).join(""),x=[-90,30,150].map(u=>{const b=[Math.cos(u*Math.PI/180),Math.sin(u*Math.PI/180)];return`M${(S+b[0]*m*.45).toFixed(1)} ${(g+b[1]*m*.45).toFixed(1)}L${(S+b[0]*m*4.2).toFixed(1)} ${(g+b[1]*m*4.2).toFixed(1)}`}).join("");return V(`<svg xmlns='http://www.w3.org/2000/svg' width='${$}' height='${d}' viewBox='0 0 ${$} ${d}'><defs><linearGradient id='g0' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#FFF1C8'/><stop offset='.35' stop-color='#E2B860'/><stop offset='1' stop-color='#6E4E12'/></linearGradient><linearGradient id='g1' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='#E2B860'/><stop offset='.6' stop-color='#9C7428'/><stop offset='1' stop-color='#5A3E0E'/></linearGradient><linearGradient id='g2' x1='.2' y1='0' x2='.8' y2='1'><stop offset='0' stop-color='#F2D48E'/><stop offset='.5' stop-color='#C99A44'/><stop offset='1' stop-color='#6E4E12'/></linearGradient><radialGradient id='b'><stop offset='0' stop-color='#E2B860' stop-opacity='.16'/><stop offset='1' stop-color='#E2B860' stop-opacity='0'/></radialGradient></defs><ellipse cx='${S}' cy='${g}' rx='${(m*5.5).toFixed(1)}' ry='${(m*5).toFixed(1)}' fill='url(#b)'/>${c}<path d='${x}' stroke='#09060F' stroke-opacity='.72' stroke-width='1.2'/><circle cx='${S}' cy='${g}' r='${(m*.42).toFixed(1)}' fill='#0A0712' stroke='#E2B860' stroke-opacity='.6'/></svg>`)}let at=null;function Mt(){if(at)return at;const m="observatory",e=`html[data-theme="${m}"]`,$="#04050C",d="#0A0C17",S="#0F1220",g="#13162A",c="#0D1020",x="#0F0A22",u="#E3DFF0",b="#A49CC0",k="#EEF0F8",t="#CDD1E2",C="#9EA4BC",M="#8B91A8",F="#B49CFF",T="#C8B6FF",W="#8FB8FF",ot="#6A93DE",q="#120A2A",p=o=>`rgba(180,156,255,${o})`,L=o=>`rgba(255,255,255,${o})`,H="cubic-bezier(.05,.7,.1,1)",X=`${e} [data-tour="kpi-strip"] > div > div, ${e} [data-tour="health-cards"] > div > div`,N=o=>`${e} [data-tour="kpi-strip"] > div > div${o}, ${e} [data-tour="health-cards"] > div > div${o}`,U=`${e} div:has(> [data-tour="detail-hero"])`,j=`${e} [data-tour="hero"] > .pmo-scan`,Y=(o=87)=>`font-family: 'Martian Mono', ui-monospace, monospace !important; font-variation-settings: 'wdth' ${o};`,Z="font-family: 'Cormorant Garamond', Georgia, serif !important; font-style: italic !important; font-weight: 600 !important;",K={fontFamily:"'Inter Tight', 'Inter', sans-serif",fontWeight:600,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},G=`inset 0 1px 0 ${p(.16)}, 0 0 0 1px rgba(0,0,0,.6), 0 14px 30px -20px rgba(0,0,0,.95)`,R=pt(15),J=pt(11),Q=V("<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M1 8V1h7' fill='none' stroke='#B49CFF' stroke-opacity='.42' stroke-width='1'/></svg>"),rt=V("<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M23 16v7h-7' fill='none' stroke='#B49CFF' stroke-opacity='.30' stroke-width='1'/></svg>"),B=(o,i=1)=>V(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'><path d='M7 0L7.9 6.1 14 7 7.9 7.9 7 14 6.1 7.9 0 7 6.1 6.1Z' fill='${o}' fill-opacity='${i}'/><circle cx='7' cy='7' r='1.6' fill='#FFFFFF'/></svg>`),D=(o=>()=>{o|=0,o=o+1831565813|0;let i=Math.imul(o^o>>>15,1|o);return i=i+Math.imul(i^i>>>7,61|i)^i,((i^i>>>14)>>>0)/4294967296})(71);let tt="";for(let o=0;o<46;o++)tt+=`<circle cx='${(D()*600).toFixed(1)}' cy='${(D()*240).toFixed(1)}' r='${(.6+D()*.9).toFixed(2)}' fill='#DDE4FF' fill-opacity='${(.25+D()*.55).toFixed(2)}'/>`;const P=V(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='240' viewBox='0 0 600 240'>${tt}</svg>`);let et="";for(let o=0;o<16;o++)et+=`<circle cx='${(D()*390).toFixed(1)}' cy='${(10+D()*46).toFixed(1)}' r='${(.5+D()*.5).toFixed(2)}' fill='#DDE4FF' fill-opacity='${(.18+D()*.3).toFixed(2)}'/>`;const a=V(`<svg xmlns='http://www.w3.org/2000/svg' width='390' height='58' viewBox='0 0 390 58'>${et}</svg>`),r=`radial-gradient(38% 120% at 56% 20%, rgba(106,79,216,.42), transparent 70%), radial-gradient(22% 70% at 48% 30%, rgba(181,90,58,.30), transparent 70%), radial-gradient(30% 90% at 70% 10%, rgba(63,168,168,.18), transparent 70%), ${P} 0 0 / 600px 240px repeat, #070912`;return at={key:m,name:"First Light",mode:"dark",group:"2.0",blurb:"A segmented gold mirror and a deep field your pointer lenses. The nebula exposes deeper as projects complete.",swatch:{side:x,page:$,hero:"#120E2E",accent:F,line:"#E2B860"},fonts:[nt("Inter Tight","v2/inter-tight.woff2","100 900"),nt("Martian Mono","v2/observatory-martian.woff2","100 800"),nt("Cormorant Garamond","v2/observatory-cormorant-italic.woff2","300 700","italic")],font:{display:"'Inter Tight','Inter',sans-serif",mono:"'Martian Mono',ui-monospace,monospace"},type:{display:{fontWeight:600,letterSpacing:"-0.02em",fontStyle:"normal"},h1:{fontWeight:600,letterSpacing:"-0.02em",fontStyle:"normal"},h2:{fontWeight:600,letterSpacing:"-0.01em",fontStyle:"normal"},metricXL:K,metric:K,metricSm:K,label:{fontFamily:"'Inter Tight', 'Inter', sans-serif",fontWeight:600,fontSize:10.5,letterSpacing:"0.08em"},mono:{fontVariationSettings:"'wdth' 87",letterSpacing:"-0.01em",fontWeight:400}},r:{sm:6,md:10,lg:14,xl:18},brand:{blue:F,blueBright:T,gold:W,goldDeep:ot,goldText:"#A9C4FF",blueText:T,navy:d,navyDeep:$},data:{positive:"#5ACFA8",info:"#7FA9F0",warning:"#E9BA5C",danger:"#F06A55",neutral:"#9EA4BC",violet:F,cyan:"#5FC8D8"},tokens:{page:$,pageAlt:$,surface:d,surfaceRaised:S,surfaceHi:g,surfaceFloat:c,surfaceOver:c,glass:c,sidebar:x,sidebarFg:u,sidebarFgSoft:b,sidebarFgOn:"#FFFFFF",sidebarName:"#FFFFFF",sidebarBorder:"rgba(227,223,240,.10)",sidebarHover:"rgba(180,156,255,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(4,5,12,.72)",border:L(.07),borderStrong:L(.14),borderAccent:p(.42),text:k,textSoft:t,muted:C,dim:M,onAccent:q,inputBg:"#090B15",inputBorder:L(.12),inputFocus:F,rowAlt:"transparent",rowHover:p(.06),rowActive:p(.11),shadowSm:`inset 0 1px 0 ${L(.05)}`,shadow:G,shadowLg:`${G}, 0 26px 50px -26px rgba(0,0,0,.95)`,glowSoft:o=>`0 0 0 1px ${o}80, inset 0 1px 0 rgba(255,255,255,.06)`,glowRingHover:o=>`0 0 0 1.5px ${o}, 0 0 0 4px ${o}1F, inset 0 1px 0 rgba(255,255,255,.08)`,wash:"14",washStrong:"24",badge:"22",ring:"55",glow:"3A",goldText:"#A9C4FF",cursorLight:p(.05),cursorLightHero:"transparent",ambient:"none",hero:"rgba(7,9,18,.62)",heroBorder:p(.16),heroFg:k,heroFgSoft:t,heroFgMuted:C,heroFgDim:M,heroDivider:"transparent",heroAccent:"#F2EEFF",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:F,blueBright:T,gold:W},css:ft(m,{tip:c,navActive:`linear-gradient(90deg, ${p(.2)}, ${p(.07)} 70%, transparent)`,navShadow:`inset 0 0 0 1px ${p(.3)}, inset 0 1px 0 ${L(.06)}`,navOn:"#FFFFFF",rail:`radial-gradient(circle at 50% 50%, #FFFFFF 0 1.5px, transparent 2.5px), ${F}`,railGlow:`0 0 10px ${p(.7)}`,tile:p(.18),tileExtra:`box-shadow: inset 0 0 0 1px ${p(.45)} !important;`,icon:"#FFFFFF",hoverIcon:"#FFFFFF",hoverTile:p(.1),tabOn:T,tabArt:`background: ${a} center / 390px 58px no-repeat, linear-gradient(180deg, #120D28, ${x});`})+`
${e} body { background: ${$} !important; }
${e} .pmo-grid { display: none !important; }
${e} body, ${e} table { font-variant-numeric: tabular-nums; }
${e} ::selection { background: ${p(.35)}; color: #FFFFFF; }
${mt(m,{see:{shell:"transparent",page:"rgba(4,5,12,.28)"},tilt:!1})}
canvas.pmo-living-app, canvas.pmo-living-sidebar { animation: flCross .6s ease-out backwards; }
canvas.pmo-living-hero { animation: flCross .6s ease-out backwards; }
@keyframes flCross { from { opacity: 0; } }
/* the photographic curve 1 - exp(-3t), sampled: nothing slides, things rise from black */
@keyframes flExpose { 0% { opacity: 0; } 10% { opacity: .26; } 20% { opacity: .45; } 30% { opacity: .59; } 40% { opacity: .70; } 55% { opacity: .81; } 70% { opacity: .88; } 85% { opacity: .93; } 100% { opacity: 1; } }

/* ── page change: expose in DOM rank order (hero total, KPI strip, charts), opacity only ── */
${e}[data-enter] [data-tour="hero-total"] { animation: flExpose 700ms linear backwards; }
${[1,2,3,4,5,6,7,8].map(o=>`${e}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${o}), ${e}[data-enter] [data-tour="health-cards"] > div:nth-child(${o}) { animation: flExpose 700ms linear ${45+(o-1)*45}ms backwards; }`).join(`
`)}
${Array.from({length:12},(o,i)=>`${e}[data-enter] tbody > tr:nth-child(${i+1})`).join(", ")} { animation: flExpose 700ms linear backwards; }
${Array.from({length:11},(o,i)=>`${e}[data-enter] tbody > tr:nth-child(${i+2}) { animation-delay: ${Math.min(360,(i+1)*30)}ms; }`).join(`
`)}
${e}[data-enter] [data-tour="projects-hero"], ${e}[data-enter] [data-tour="detail-hero"] { animation: flExpose 700ms linear backwards; }
${e}[data-enter] .recharts-wrapper { animation: flExpose 700ms linear 380ms backwards; }
${e}[data-calm][data-enter] * { animation: none !important; }

/* ── sidebar: violet-black, the mirror in a bay under the crest (drawn live; the SVG mirror is the fallback and the
   phone drawer) ── */
${e} [data-sidebar] { background: radial-gradient(120% 40% at 50% 0%, #17103A, transparent 70%), ${x} !important; border-right: 0 !important; box-shadow: 1px 0 0 rgba(0,0,0,.7), 2px 0 0 ${p(.06)} !important; }
${e} [data-sidebar] > [data-tour="brand"] { padding-bottom: 150px !important; border-bottom-color: ${p(.12)} !important; }
@media (max-height: 819px) { ${e} [data-sidebar] > [data-tour="brand"] { padding-bottom: 122px !important; } }
${e} [data-sidebar][style*="width: 68px"] > [data-tour="brand"] { padding-bottom: 84px !important; }
${e}:not([data-living-sidebar="gl"]):not([data-living-sidebar="still"]):not([data-living-sidebar="paused"]) [data-sidebar] > [data-tour="brand"]::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: 6px; height: 138px; pointer-events: none; background: ${R} center / contain no-repeat; }
@media (max-height: 819px) { ${e}:not([data-living-sidebar="gl"]):not([data-living-sidebar="still"]):not([data-living-sidebar="paused"]) [data-sidebar] > [data-tour="brand"]::after { height: 110px; } }
${e} [data-sidebar][style*="width: 68px"] > [data-tour="brand"]::after { background-image: ${J} !important; height: 70px !important; }
${e}[data-fl-wait] [data-sidebar] > [data-tour="brand"]::after { opacity: .3; }
/* the collapsed rail's crest is an opaque image: inverted and screened, so it reads as a white crest on the night */
${e} [data-sidebar][style*="width: 68px"] > [data-tour="brand"] img { filter: grayscale(1) brightness(.85) contrast(1.6) !important; mix-blend-mode: screen; }
${e} [data-sidebar] [data-nav] { border-radius: 10px !important; transition: background .3s ${H}, color .2s ease !important; }
${e} [data-sidebar] [data-nav] > div { border-radius: 8px !important; }
${e} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: inset 0 0 0 1px ${p(.45)} !important; }
${e} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 8px !important; bottom: 8px !important; border-radius: 2px !important; }
${e} [data-sidebar] button[aria-label$="sidebar"], ${e} [data-sidebar] > button[title$="sidebar"] { background: #1A1338 !important; border-color: ${p(.35)} !important; color: ${u} !important; box-shadow: 0 0 0 3px ${x} !important; }
${e} [data-tour="account-tools"] { border-top-color: ${p(.12)} !important; background: linear-gradient(180deg, rgba(15,10,34,.0), rgba(10,7,24,.92) 30%) !important; }
${e} [data-tour="account-tools"] [data-acct-avatar] { background: radial-gradient(circle at 35% 30%, ${T}, #6F55D6) !important; color: ${q} !important; box-shadow: 0 0 0 2px ${x}, 0 0 0 3px ${p(.5)} !important; font-weight: 700 !important; }
${e} [data-role-label] { color: ${T} !important; background: ${p(.12)} !important; border-color: transparent !important; box-shadow: inset 0 0 0 1px ${p(.32)}; }
${e} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${F} !important; color: ${q} !important; box-shadow: none !important; }
${e} #pmo-bottom-tabs span[aria-label$="new"] { background: ${F} !important; color: ${q} !important; box-shadow: none !important; }
${e} [data-tour="brand"] div[style*="width: 13px"] { background: ${W} !important; opacity: .8 !important; }
${e} [data-topbar] span[style*="width: 11px"] { background: ${F} !important; opacity: 1 !important; }
${e} #pmo-bottom-tabs .pmo-ico-glow, ${e} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }
${e} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(8,5,20,.7) !important; color: ${b} !important; }

/* ── top bar: night glass .72 (no blur over the living layer); page titles in Cormorant italic ── */
${e} [data-topbar] { border-bottom: 1px solid ${p(.1)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
@media (min-width: 720px) { ${e} [data-tour="page-title"] { ${Z} font-size: 28px !important; line-height: 1.05 !important; letter-spacing: 0 !important; } }

/* ── the dashboard header: a deep field above the figures, full strength in the gaps, glass under the figures ── */
${e} [data-tour="hero"] { border-color: ${p(.18)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.6), 0 24px 50px -30px rgba(0,0,0,.95), inset 0 1px 0 ${L(.05)} !important; }
@media (min-width: 720px) { ${e} [data-tour="hero"] { padding-top: 116px !important; padding-bottom: 26px !important; } }
${e} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { background: transparent !important; }
${j} { background: ${r}; }
${e}[data-fl-wait] [data-tour="hero"] > .pmo-scan { background: #070912; }
${j}::after { background: linear-gradient(180deg, transparent 0 60%, rgba(4,5,12,.0)) !important; }
${e} [data-tour="hero"] > div:not(.pmo-scan), ${e} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
${e} .pmo-verdict { ${Z} letter-spacing: 0 !important; line-height: 1 !important; }
@media (min-width: 720px) { ${e} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; } }
${e} .pmo-verdict::before { opacity: .18; inset: -12px -26px; animation-name: flVerdict; }
@keyframes flVerdict { 0%, 100% { opacity: .24; transform: scale(.975) } 50% { opacity: .40; transform: scale(1.025) } }
/* the Total in the same proportional face as CPI and SPI (lining, tabular figures) */
${e} [data-tour="hero-total"] > div:nth-child(2) { font-family: 'Inter Tight', 'Inter', sans-serif !important; font-weight: 600 !important; letter-spacing: -0.02em !important; font-variant-numeric: tabular-nums lining-nums !important; }
${e} [data-tour="hero-total"] > div:nth-child(2) > span:first-child { font-family: 'Inter Tight', sans-serif !important; letter-spacing: .06em !important; font-weight: 600 !important; }
/* First Light: the light lands on the figures as the count-up finishes, one sweep each, then solid */
@keyframes flSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${e}[data-fl-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${e}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${e}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 36%, #DCD2FF 45%, #FFFFFF 50%, #DCD2FF 55%, currentColor 64% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: flSweep .4s ease-out both; }
${e}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${e}[data-fl-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: glass .62, the sky shows through ── */
${e} [data-tour="projects-hero"] { background: rgba(7,9,18,.62) !important; border-color: ${p(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 36px -24px rgba(0,0,0,.95) !important; }
${e} [data-tour="projects-hero"]::before { background: radial-gradient(40% 140% at 78% 0%, rgba(106,79,216,.20), transparent 70%), radial-gradient(20% 90% at 64% 100%, rgba(181,90,58,.10), transparent 70%); opacity: 1; }
/* computers: the sky layer paints a short deep field in the empty middle of the strip and the header, and glass under
   their text, so the strip itself goes clear while that layer runs */
@media (min-width: 720px) {
  ${e}[data-living-app="gl"] [data-tour="projects-hero"], ${e}[data-living-app="gl"] ${U.slice(e.length+1)} { background: transparent !important; }
  /* Wave 2: the Projects strip is now a PageHero whose text spans the width, so the sky layer finds no empty
     gap to paint in; keep a nebula of its own (violet core, ember rim) instead of flat space */
  ${e}[data-living-app="gl"] [data-tour="projects-hero"]::before { opacity: 1 !important;
    background: radial-gradient(1.2px 1.2px at 71% 22%, rgba(255,255,255,.85), transparent 100%), radial-gradient(1px 1px at 86% 64%, rgba(255,255,255,.7), transparent 100%),
      radial-gradient(1.4px 1.4px at 93% 30%, rgba(230,220,255,.8), transparent 100%), radial-gradient(1px 1px at 63% 78%, rgba(255,255,255,.6), transparent 100%),
      radial-gradient(38% 130% at 84% 0%, rgba(120,90,235,.52), transparent 68%), radial-gradient(30% 95% at 66% 115%, rgba(196,98,60,.34), transparent 70%),
      radial-gradient(22% 70% at 96% 78%, rgba(80,120,230,.28), transparent 70%), linear-gradient(90deg, transparent 45%, rgba(40,30,90,.35)) !important; }
}
${e} [data-tour="projects-hero"] > * { position: relative; }
${U} { background: rgba(7,9,18,.64) !important; border-color: ${p(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 36px -24px rgba(0,0,0,.95) !important; }
${e} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.02em !important; }
${e} [data-tour="detail-hero"] [style*="monospace"], ${e} [data-tour="detail-hero"] code { ${Y(87)} color: ${T} !important; }

/* ── KPI cards: instrument panels against the sky (the card and its figures stay flat; the backplate tilts) ── */
${X} { background: ${d} !important; transform: none !important; isolation: isolate; border-color: ${L(.07)} !important;
  box-shadow: inset 0 1px 0 ${p(.3)}, 0 0 0 1px rgba(0,0,0,.65), 0 14px 26px -18px rgba(0,0,0,.95) !important; transition: box-shadow .42s ${H}, border-color .42s ${H} !important; }
${N("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: ${Q} 7px 7px / 24px 24px no-repeat, ${rt} right 7px bottom 7px / 24px 24px no-repeat,
    radial-gradient(140% 80% at 30% -20%, ${p(.1)}, transparent 55%), linear-gradient(180deg, ${g}, ${d} 75%);
  box-shadow: inset 0 1px 0 ${p(.45)}, inset 0 -1px 0 rgba(0,0,0,.5);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; }
${N("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .42s ${H};
  background: radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(200,214,255,.06), transparent 70%), linear-gradient(90deg, transparent 8%, ${T} 50%, transparent 92%) 0 0 / 100% 2px no-repeat; }
${N("[data-spot]::after")} { opacity: 1; }
${N("[data-fl-lp]")} { border-color: ${p(.6)} !important; box-shadow: inset 0 1px 0 ${p(.5)}, 0 0 0 3px ${p(.16)}, 0 14px 26px -18px rgba(0,0,0,.95) !important; }
${e} [data-kpi] > div .pmo-cursor-light { display: none; }
${e} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${e} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }
${e} [data-kpi] div[style*="opacity: 0.55"], ${e} [data-kpi] button[style*="opacity: 0.55"] { opacity: .9 !important; }
${e} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
/* KPI labels stay whole at 1280-1440: a slightly smaller, tighter caption and a smaller icon tile give the longest
   words ("RECOMMENDED", "NON-BUDGETED") a full line */
${e} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .035em !important; }
${e} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 22px !important; height: 22px !important; }
${e} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] svg { width: 12px !important; height: 12px !important; }
${e} [data-kpi] div:has(> div[style*="width: 28px"][style*="height: 28px"]) { gap: 7px !important; }
@media (min-width: 720px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 14px !important; } }
@media (min-width: 1700px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 24px !important; } }
@media (max-width: 719px) { ${e} [data-tour="kpi-strip"], ${e} [data-tour="health-cards"] { gap: 14px !important; } }
/* other cards are solid plates with a violet hairline bevel */
${e} .pmo-page div:has(> .recharts-responsive-container), ${e} [data-tour="projects-table"] { box-shadow: inset 0 1px 0 ${p(.22)}, 0 0 0 1px rgba(0,0,0,.55), 0 14px 26px -18px rgba(0,0,0,.95) !important; }

/* ── tab strip: a violet line with a small four-spike star at its centre; it exposes in place, never glides ── */
${e} [data-tour="tab-strip"] { border-bottom-color: ${L(.07)} !important; background: rgba(4,5,12,.86); border-radius: 12px 12px 0 0; }
${e} [data-tour="tab-strip"] > div:last-child { height: 1.5px !important; bottom: 0 !important; border-radius: 1px !important; overflow: visible !important;
  background: linear-gradient(90deg, transparent, ${F} 18%, ${T} 50%, ${F} 82%, transparent) !important; box-shadow: 0 0 10px ${p(.55)} !important; transition: none !important; }
${e} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; background: ${B(T)} center / 14px 14px no-repeat; }
${e}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: flExpose 420ms linear backwards; }
${e} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(4,5,12,.80); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }

/* ── tables: a star catalogue. Martian Mono heads; the hovered row exposes a cool wash and a violet edge ── */
${e} table thead th { background: ${c} !important; color: ${C} !important; ${Y(80)} font-size: 10px !important; font-weight: 500 !important;
  text-transform: uppercase; letter-spacing: .06em !important; box-shadow: inset 0 -1px 0 ${p(.3)} !important; border-bottom-color: transparent !important; }
${e} table tbody td { border-bottom-color: ${L(.05)} !important; }
${e} table, ${e} [data-tour="projects-table"], ${e} [data-tour="projects-filters"] { background-color: ${d} !important; }
${e} table tbody tr > td { background-color: ${d}; transition: background-color .42s ${H}, box-shadow .42s ${H}; }
${e} table tbody tr:hover > td { background-color: #121528 !important; }
${e} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${F} !important; }
${e} table tbody td > span[aria-hidden="true"][style*="width: 96px"] { background: linear-gradient(90deg, transparent, ${d} 55%) !important; }
${e} table td [style*="monospace"] { ${Y(87)} }

/* ── charts: a dotted coordinate grid; series expose in rank order (cumulative line, areas, bars); a spiked star
   twinkles on the last point and a highlight passes along the cumulative line every 16 s ── */
${e} .recharts-cartesian-grid-horizontal line, ${e} .recharts-cartesian-grid-vertical line { stroke: ${p(.2)} !important; stroke-dasharray: 1 6 !important; stroke-linecap: round; }
${e} .recharts-cartesian-axis-line, ${e} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${e} .recharts-cartesian-axis-tick-value, ${e} .recharts-cartesian-axis-tick text { fill: ${C} !important; font-variant-numeric: tabular-nums; }
${e} #pmoActualFill stop:first-child { stop-opacity: .30; }
${e} #pmoActualFill stop:last-child { stop-opacity: 0; }
${e} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${e} .recharts-line-curve, ${e} .recharts-area-curve { stroke-linecap: round; stroke-linejoin: round; }
${e} .recharts-line { animation: flExpose 700ms linear 60ms backwards; }
${e} .recharts-area { animation: flExpose 700ms linear 180ms backwards; }
${e} .recharts-bar-rectangle { animation: flExpose 700ms linear 300ms backwards; }
${Array.from({length:14},(o,i)=>`${e} .recharts-bar-rectangle:nth-child(${i+2}) { animation-delay: ${300+(i+1)*45}ms; }`).join(`
`)}
${e} .recharts-sector { stroke: ${$} !important; stroke-width: 2px; }
${e} .recharts-active-dot circle { stroke: ${$} !important; stroke-width: 3px !important; }
${e} .recharts-tooltip-cursor { fill: ${p(.06)} !important; }
${e} .recharts-tooltip-wrapper > div { background: ${c} !important; border: 1px solid ${p(.4)} !important; box-shadow: 0 20px 40px -20px rgba(0,0,0,.9) !important; }
${e} [role="tooltip"] { border: 1px solid ${p(.35)} !important; box-shadow: 0 24px 44px -22px rgba(0,0,0,.9) !important; }
${e} .recharts-reference-line line { stroke: ${W} !important; stroke-dasharray: 3 5; stroke-opacity: .7; }
${e} .fl-star { pointer-events: none; transform-box: fill-box; transform-origin: center; animation: flTw 3.33s ease-in-out infinite, flExpose .7s linear backwards; }
@keyframes flTw { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
${e}[data-calm] .fl-star { animation: none; }

/* ── readable at rest: quiet controls stay quiet but legible (>= 3:1), unread dots pulse with a ring, not their ink ── */
${e} [data-kpi] button[aria-label^="Edit"][style*="opacity: 0.4"] { opacity: .9 !important; color: ${C} !important; }
${e} table tbody td > div[style*="opacity: 0.4"] { opacity: .82 !important; }
${e} .past-dot[style*="min-width"] { animation: none !important; opacity: 1 !important; position: relative; box-shadow: 0 0 0 1px rgba(4,5,12,.6), 0 2px 10px -2px ${W}AA !important; }
${e} .past-dot[style*="min-width"]::after { content: ""; position: absolute; inset: -3px; border-radius: inherit; border: 1.5px solid ${W}; pointer-events: none; animation: flRing 2.6s ease-out infinite; }
@keyframes flRing { 0% { opacity: .75; transform: scale(.86); } 70%, 100% { opacity: 0; transform: scale(1.35); } }
${e}[data-calm] .past-dot::after { animation: none; opacity: 0; }
/* fixed data colours: the RACI blue is lifted so its letter reads on its own tint */
${e} [style^="color: rgb(74, 155, 224)"], ${e} [style*="; color: rgb(74, 155, 224)"] { color: #8EC3F5 !important; }

/* buttons press; the violet primary is magnetic and carries dark ink (white on violet fails AA) */
${e} button:active { scale: .975; }
${e} [style*="background: rgb(180, 156, 255)"], ${e} [style*="background: rgb(200, 182, 255)"] { color: ${q} !important; }
${e} [style*="background: rgb(180, 156, 255)"] svg, ${e} [style*="background: rgb(200, 182, 255)"] svg { stroke: ${q} !important; color: ${q} !important; }
/* count badges painted white on the coral danger hue carry dark ink (white on it is 3:1) */
${e} [style*="background: rgb(240, 106, 85)"][style*="color: rgb(255, 255, 255)"] { color: #1A0703 !important; }
/* avatars painted white on a light accent gradient (ice or violet) get a deep violet disc instead */
${e} [style*="linear-gradient(135deg, rgb(143, 184, 255)"][style*="color: rgb(255, 255, 255)"], ${e} [style*="linear-gradient(135deg, rgb(180, 156, 255)"][style*="color: rgb(255, 255, 255)"] { background: radial-gradient(circle at 35% 30%, #7A63DA, #2E2268) !important; box-shadow: inset 0 0 0 1px ${p(.45)} !important; }

/* ── phone tab bar: the mirror at full strength, seven gold segments whose sheen sweeps every 14 s, over still stars ── */
${e} #pmo-bottom-tabs { background: ${x} !important; border-top: 0 !important; box-shadow: 0 -10px 24px -14px rgba(0,0,0,.85), inset 0 1px 0 ${p(.14)} !important; }
/* the mirror's rim: one gold hairline along the top edge, brightest at the centre, breathing slowly */
${e} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 12%; right: 12%; top: 0; height: 1px; pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(226,184,96,.55) 22%, #F2D48E 46%, #FFF1C8 50%, #F2D48E 54%, rgba(226,184,96,.55) 78%, transparent);
  box-shadow: 0 0 8px rgba(226,184,96,.35); animation: flHair 9s ease-in-out infinite; }
@keyframes flHair { 0%, 100% { opacity: .62; } 50% { opacity: 1; } }
${e} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 2px !important; border-radius: 2px !important; top: 16px !important; background: ${T} !important; box-shadow: 0 0 10px ${p(.7)} !important; }
${e}[data-calm] #pmo-bottom-tabs::after { animation: none; }

/* ── phone: the top 190 px of the stacked header is a full-bleed deep field; the verdict sits on a plate below it ── */
@media (max-width: 719px) {
  ${e} [data-tour="hero"] { padding-top: 196px !important; }
  ${j} { background: radial-gradient(70% 90px at 60% 90px, rgba(106,79,216,.45), transparent 75%), radial-gradient(40% 60px at 40% 110px, rgba(181,90,58,.25), transparent 75%), ${P} 0 0 / 600px 240px repeat-x, #070912; background-size: auto, auto, 600px 220px, auto; background-repeat: no-repeat, no-repeat, repeat-x, no-repeat; }
  ${j} > canvas.pmo-living-hero { height: 196px !important; bottom: auto !important; border-radius: 18px 18px 0 0 !important; }
  ${e} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(7,9,18,.80); border-radius: 12px; padding: 10px 12px; margin: -8px -4px 0; }
  ${e} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${e} [data-sidebar] > [data-tour="brand"] { padding-bottom: 130px !important; }
  ${e} [data-sidebar] > [data-tour="brand"]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 6px; height: 118px; pointer-events: none; background: ${R} center / contain no-repeat; }
}
`,live(o){const i=!!o.calm;ut(o,{see:$,tiltMax:3}),$t(i)}},at}const st=190;function $t(m){const e=document.documentElement,$=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,d=$||innerWidth<720,S=!!window.__PMO_SIM__,g=()=>performance.now(),c=()=>m||e.hasAttribute("data-calm"),x=g(),u="pmo-v2-moment-observatory",b='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',k=a=>1-Math.exp(-3*Math.max(0,a)),t={stamp:-1,t:0,dt:0,D:.5,Dt:.5,ptr:{x:-1,y:-1,at:-1e9,in:!1},lens:{x:0,y:0,a:0,ta:0},pulse:{r:[0,0,1,1],t0:-1e9,el:null},tap:[0,0,0,0],tapT0:-1e9,slew:0,slewV:0,slewT:0,slewSign:1,par:[0,0],parT:[0,0],vel:0,lastSc:0,lastScAt:0,rexT0:-1e9,k0:[0,0,0,0],k1:[0,0,0,0],side:{sy:.35,syT:.35,shim:0,nh:[0,0,0,0],nhA:0,nhT:0,nhEl:null,bay:[0,0,0,0],nav:[0,0,0,0]},hero:{pv:[0,0,0,0],pc:[0,0,0,0],ps:[0,0,0,0],pt:[0,0,0,0],st:Array.from({length:8},()=>[0,0,0,0]),core:[500,40],el:null},mo:{state:"done",t0:0,base:0,k:1,flareAt:-1,lastTxt:"",lastChange:0,at:0}};let C=!1;try{C=!!sessionStorage.getItem(u)}catch{}!C&&!c()&&!S&&(t.mo.state="wait",e.setAttribute("data-fl-wait",""));const M=a=>{if(!a)return;let r=a.pctComplete!=null?+a.pctComplete:NaN;if(!isFinite(r)){const o=+a.total_capex||+a.df_recommended_total||+a.approved_total;o>0&&a.total_ev!=null&&(r=+a.total_ev/o)}isFinite(r)&&(r>1.5&&(r/=100),t.Dt=Math.max(0,Math.min(1,r)),c()&&(t.D=t.Dt,Q()))};addEventListener("pmo:portfolio",a=>M(a.detail)),window.__PMO_PORTFOLIO__&&M(window.__PMO_PORTFOLIO__);try{const a=window.fetch;if(a&&!a.__fl){const r=function(o){const i=a.apply(this,arguments);try{const n=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(n)&&i.then(s=>{try{s.clone().json().then(l=>M(Array.isArray(l)?l[0]:l)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return i};r.__fl=!0,window.fetch=r}}catch{}const F=(a,r)=>{if(!a)return[0,0,0,0];let o=1e9,i=1e9,n=-1e9,s=-1e9;const l=document.createTreeWalker(a,NodeFilter.SHOW_TEXT),_=document.createRange();let f;for(;f=l.nextNode();){if(!f.nodeValue.trim())continue;_.selectNodeContents(f);const w=_.getBoundingClientRect();w.width&&(o=Math.min(o,w.left),i=Math.min(i,w.top),n=Math.max(n,w.right),s=Math.max(s,w.bottom))}return a.querySelectorAll("svg, [class*='dot'], span[style*='border-radius: 50%']").forEach(w=>{const h=w.getBoundingClientRect();h.width&&h.width<40&&(o=Math.min(o,h.left),i=Math.min(i,h.top),n=Math.max(n,h.right),s=Math.max(s,h.bottom))}),n>o?[o-r.left,i-r.top,n-o,s-i]:[0,0,0,0]},T=(a,r,o,i)=>i.some(n=>n[2]>0&&a>n[0]-o&&a<n[0]+n[2]+o&&r>n[1]-o&&r<n[1]+n[3]+o);function W(){const a=document.querySelector('[data-tour="hero"]'),r=t.hero;if(!a){r.el=null;return}const o=a.getBoundingClientRect();if(!o.width)return;r.el!==a&&(r.el=a,Y()),r.pv=F(a.querySelector(":scope > div:has(.pmo-verdict)"),o),r.pc=F(a.querySelector('div:has(> [data-tour="hero-cpi-hint"])'),o),r.ps=F(a.querySelector('div:has(> [data-tour="hero-spi-hint"])'),o),r.pt=F(a.querySelector('[data-tour="hero-total"]'),o);const i=o.width,n=o.height,s=[r.pv,r.pc,r.ps,r.pt],l=r.st;if(l.forEach(y=>{y[0]=y[1]=y[2]=y[3]=0}),d){const y=st;[[.16,62,.82],[.44,150,.62],[.7,44,.95],[.88,168,.55]].forEach(([A,I,z],O)=>{l[O]=[i*A,Math.min(I,y-30),z,O*.27]}),r.core=[i*.58,96],c()&&l.forEach((A,I)=>{I!==2&&(A[2]=0)});return}const _=s.reduce((y,A)=>A[2]>0?Math.min(y,A[1]):y,n),f=Math.max(30,_-10);r.pt[2]>0?l[0]=[Math.min(i-14,r.pt[0]+r.pt[2]-4),Math.max(16,r.pt[1]-30),.95,.1]:l[0]=[i-60,f*.45,.95,.1];const w=r.pv[2]>0?r.pv[0]+r.pv[2]:i*.3,h=r.pc[2]>0?r.pc[0]:i*.62;r.core=[h-w>160?(w+h)/2+(h-w)*.08:i*.52,f*.62];const v=[[.05,.3,.62],[.17,.62,.8],[.3,.22,.48],[.41,.48,.9],[.6,.3,.58],[.73,.66,.72],[.86,.2,.5]];let E=1;for(const[y,A,I]of v){if(E>6)break;const z=i*y,O=Math.max(14,f*A);T(z,O,30,s)||Math.hypot(z-l[0][0],O-l[0][1])<70||(l[E]=[z,O,I,y*3.7],E++)}if(h-w>150){const y=w+(h-w)*.62,A=r.pc[1]+r.pc[3]*.5||n*.7;T(y,A,28,s)||(l[7]=[y,A,.52,.77])}if(c())for(let y=1;y<8;y++)l[y][2]=0}function ot(){const a=document.querySelector("[data-sidebar]");if(!a)return;const r=a.getBoundingClientRect();if(!r.width)return;const o=a.querySelector(':scope > [data-tour="brand"]'),i=a.querySelector(":scope > nav"),n=a.querySelector(':scope > [data-tour="account-tools"]');if(o){const s=o.getBoundingClientRect(),_=(o.firstElementChild?o.firstElementChild.getBoundingClientRect():s).bottom-r.top+4,f=s.bottom-r.top;t.side.bay=[0,_,r.width,Math.max(0,f-_)]}if(i){const s=i.getBoundingClientRect(),l=n?n.getBoundingClientRect().top:s.bottom;t.side.nav=[0,s.top-r.top,r.width,l-s.top]}}function q(){const a=document.querySelector('[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])');if(!a||d){t.k0=t.k1=[0,0,0,0];return}const r=a.getBoundingClientRect();if(!r.width)return;const o=[],i=document.createTreeWalker(a,NodeFilter.SHOW_TEXT),n=document.createRange();let s;for(;s=i.nextNode();)if(s.nodeValue.trim()){n.selectNodeContents(s);for(const v of n.getClientRects())v.width&&o.push(v)}if(a.querySelectorAll("button, svg, [role='button']").forEach(v=>{const E=v.getBoundingClientRect();E.width&&o.push(E)}),!o.length){t.k0=t.k1=[0,0,0,0];return}const l=o.map(v=>[v.left-r.left,v.right-r.left]).sort((v,E)=>v[0]-E[0]);let _=-1,f=0,w=l[0][1];for(let v=1;v<l.length;v++)l[v][0]-w>f&&(f=l[v][0]-w,_=w),w=Math.max(w,l[v][1]);const h=v=>{let E=1e9,y=1e9,A=-1e9,I=-1e9;for(const z of o){const O=z.left-r.left;v(O)&&(E=Math.min(E,O),y=Math.min(y,z.top-r.top),A=Math.max(A,z.right-r.left),I=Math.max(I,z.bottom-r.top))}return A>E?[E,y,A-E,I-y]:[0,0,0,0]};if(f<120){t.k0=h(()=>!0),t.k1=[0,0,0,0];return}t.k0=h(v=>v<=_),t.k1=h(v=>v>_)}let p=0,L="";const H=()=>{if(!document.hidden&&(W(),q(),d||ot(),c())){const a=JSON.stringify([t.hero.pv,t.hero.pt,t.hero.st,t.side.bay,t.side.nav,t.D]);a!==L&&(L=a,Q())}},X=a=>{clearTimeout(p),p=setTimeout(H,a)};setInterval(()=>{document.hidden||H()},1e3),addEventListener("resize",()=>X(160),{passive:!0}),setTimeout(H,60),$||(addEventListener("pointermove",a=>{t.ptr.x=a.clientX,t.ptr.y=a.clientY,t.ptr.at=g(),t.ptr.in=!0},{passive:!0}),addEventListener("pointerout",a=>{a.relatedTarget||(t.ptr.in=!1)},{passive:!0}),addEventListener("blur",()=>{t.ptr.in=!1},{passive:!0}),document.addEventListener("pointerover",a=>{const r=a.target&&a.target.closest?a.target:null;if(!r)return;const o=r.closest(b);if(o!==t.pulse.el&&(t.pulse.el=o,o&&!c())){const n=o.getBoundingClientRect();t.pulse.r=[n.left+n.width/2,n.top+n.height/2,n.width/2,n.height/2],t.pulse.t0=g()}const i=r.closest("[data-sidebar] [data-nav]");if(i!==t.side.nhEl)if(t.side.nhEl=i,i){const n=i.closest("[data-sidebar]").getBoundingClientRect(),s=i.getBoundingClientRect();t.side.nh=[s.left-n.left,s.top-n.top,s.width,s.height],t.side.nhT=1}else t.side.nhT=0},{passive:!0}));const N=a=>t.mo.base+(a-t.mo.t0)/1e3*t.mo.k;function U(a){const r=t.mo;if(r.state==="done")return;if(r.state==="wait"){if(a-r.at<150)return;r.at=a;const l=e.getAttribute("data-living-hero");if(l==="off"){r.state="done",e.removeAttribute("data-fl-wait");return}if(l!=="gl")return;const _=document.querySelector('[data-tour="hero"]');if(!_)return;const f=_.getBoundingClientRect();if(f.bottom<0||f.top>innerHeight||!f.width)return;r.state="run",r.t0=a,r.k=1,r.base=0,r.lastChange=a;const w=()=>{if(r.state!=="run")return;const h=N(g());r.base=h,r.t0=g(),r.k=Math.max(1,(3-h)/.3)};["pointerdown","keydown","wheel","touchstart"].forEach(h=>addEventListener(h,w,{passive:!0,once:!0}));return}const o=N(a),i=document.querySelector('[data-tour="hero-total"] > div:nth-child(2)'),n=i?i.textContent:"";n!==r.lastTxt&&(r.lastTxt=n,r.lastChange=a);const s=a-r.lastChange>200||r.k>1;if(r.flareAt<0&&(o>=2.15&&s||o>=2.6)&&(r.flareAt=o,e.setAttribute("data-fl-sweep",""),setTimeout(()=>e.removeAttribute("data-fl-sweep"),900)),o>=3||r.flareAt>=0&&o>=r.flareAt+.45){r.state="done",e.removeAttribute("data-fl-wait");try{sessionStorage.setItem(u,"1")}catch{}}}function j(a){const r=t.mo;if(c()||r.state==="done")return[1,1,2,0];if(r.state==="wait")return document.querySelector('[data-tour="hero"]')?[0,0,0,0]:[1,1,2,0];const o=N(a),i=k(o/1.1*1.25),n=o<1.1?0:k((o-1.1)/1.2),s=o<1.1?0:Math.min(2,(o-1.1)/1.2*1.05),l=r.flareAt<0?0:Math.max(0,1-Math.abs((o-r.flareAt)/.15-1));return[i,n,s,l]}function Y(){t.mo.state==="done"&&!c()&&(t.rexT0=g())}new MutationObserver(()=>{e.getAttribute("data-enter-kind")==="page"&&e.hasAttribute("data-enter")&&!c()&&(t.slewT+=t.slewSign*2*Math.PI/180,t.slewSign=-t.slewSign,t.rexT0=g(),X(320))}).observe(e,{attributes:!0,attributeFilter:["data-enter"]});function Z(){const a=g();if(a-t.stamp<4)return;const r=t.stamp<0?0:Math.min(.5,(a-t.stamp)/1e3),o=Math.min(.05,r);if(t.stamp=a,t.dt=o,t.t=(a-x)/1e3,c()){t.D=t.Dt;return}t.D+=(t.Dt-t.D)*(1-Math.exp(-o/1.2));const i=t.ptr.in?t.ptr.x/innerWidth-.5:0,n=t.ptr.in?t.ptr.y/innerHeight-.5:0;t.parT[0]=-i,t.parT[1]=-n+t.vel*.004,t.vel*=Math.exp(-o*3);for(let h=0;h<2;h++)t.par[h]+=(t.parT[h]-t.par[h])*(1-Math.exp(-r*3.6));const s=5,l=t.slew-t.slewT-t.vel*4e-5;t.slewV+=(-s*s*l-2*s*t.slewV)*o,t.slew+=t.slewV*o;const _=R&&R.canvas&&R.canvas._hr;if(_&&t.ptr.in&&!d){const h=t.ptr.x-_.left,v=t.ptr.y-_.top,E=h>0&&v>0&&h<_.width&&v<_.height;if(t.lens.ta=E?1:0,E){const y=t.lens.a<.02?1:1-Math.exp(-o*16);t.lens.x+=(h-t.lens.x)*y,t.lens.y+=(v-t.lens.y)*y}}else t.touchHero||(t.lens.ta=0);t.lens.a+=(t.lens.ta-t.lens.a)*(1-Math.exp(-o*(t.lens.ta>t.lens.a?6:4)));const f=t.side;if(t.ptr.in&&t.ptr.x<250&&!d){const h=document.querySelector("[data-sidebar]"),v=h&&h.clientHeight||innerHeight;f.syT=Math.max(0,Math.min(1,t.ptr.y/v))}const w=f.sy;if(f.sy+=(f.syT-f.sy)*(1-Math.exp(-o*3.5)),f.shim=Math.min(1,f.shim*Math.exp(-o*1.4)+Math.abs(f.sy-w)*6),f.nhA+=(f.nhT-f.nhA)*(1-Math.exp(-o*9)),t.tap[3]>0){const h=(a-t.tapT0)/600;t.tap[3]=h>=1?0:1-h,t.touchHero&&(t.lens.ta=h>=1?0:1,h>=1&&(t.touchHero=!1))}U(a)}const K=a=>()=>(Z(),a());let G=null,R=null,J=null;const Q=()=>{[G,R,J].forEach(a=>{a&&a.canvas&&a.set("u_still",1)})},rt=a=>`[data-tour="kpi-strip"] > div:nth-child(${a}) > div, [data-tour="health-cards"] > div:nth-child(${a}) > div`,B={u_side:"[data-sidebar]",u_hero:'[data-tour="hero"]'};for(let a=0;a<7;a++)B["u_c"+a]=rt(a+1);B.u_c7='[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',B.u_c8='.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',B.u_c9=".pmo-page .pmo-reveal > div",B.u_c10=".pmo-page .pmo-reveal + .pmo-reveal > div",B.u_c11='.pmo-page .pmo-card-in, [data-tour="projects-filters"]';const D=()=>{const a=t.t/(d?14:21)%1;return[a*84,(a+.5)%1*84,1-Math.abs(2*a-1)]},tt=()=>{const a=(g()-t.pulse.t0)/600;return c()||a>=1?1:Math.max(0,a)};G=it({where:"app",name:"app",fragment:bt(d),rects:B,fallback:"#04050C",still:18,scale:d?.4:.9,budget:d?22e4:14e5,uniforms:{u_desk:d?0:1,u_still:c()?1:0,u_ph:K(()=>[t.t/140%1,t.t/260%1]),u_slew:()=>t.slew,u_par:()=>t.par,u_lens:()=>t.pulse.r,u_lensT:tt,u_tap:()=>t.tap,u_k0:()=>t.k0,u_k1:()=>t.k1,u_flow:D,u_fx:()=>{const a=g();return[(a-t.rexT0<2e3?.3+.7*k((a-t.rexT0)/700):1)*(1.1+1.2*t.D),t.D,t.t/15%1,c()?1:0]}}});const P={t0:-1e9,next:9+Math.random()*10,v:[0,0,0,-1]},et=()=>{if(c())return[0,0,0,-1];const a=R&&R.canvas&&R.canvas._hr;if(t.t>=P.next&&a&&a.width>200){P.next=t.t+20+Math.random()*20,P.t0=t.t;const o=d?st*.7:t.hero.core[1],i=Math.random()<.5,n=a.width*(.1+.6*Math.random())+(i?0:200),s=Math.max(8,o*(.08+.3*Math.random()));P.v=[n,s,(i?0:Math.PI)+(i?1:-1)*(.12+.16*Math.random()),0]}const r=(t.t-P.t0)/.9;return P.v[3]=r>=0&&r<1?r:-1,P.v};if(R=it({where:"hero",name:"hero",fragment:yt(d),still:18,scale:"device",fallback:"#070912",uniforms:{u_still:c()?1:0,u_band:st,u_dr:()=>{const a=6.2831853*t.t/(d?100:150);if(c())return[0,0,1];const r=d?.06*Math.sin(6.2831853*t.t/13)+.04*Math.sin(6.2831853*t.t/21+1):.045*Math.sin(6.2831853*t.t/16);return[Math.cos(a)*(d?50:17),Math.sin(a)*(d?38:8.5),1+r]},u_pv:K(()=>t.hero.pv),u_pc:()=>t.hero.pc,u_ps:()=>t.hero.ps,u_pt:()=>t.hero.pt,u_s0:()=>t.hero.st[0],u_s1:()=>t.hero.st[1],u_s2:()=>t.hero.st[2],u_s3:()=>t.hero.st[3],u_s4:()=>t.hero.st[4],u_s5:()=>t.hero.st[5],u_s6:()=>t.hero.st[6],u_s7:()=>t.hero.st[7],u_lp:()=>[t.lens.x,t.lens.y,t.lens.a,d?40:48],u_ex:()=>{const a=g(),r=j(a),o=a-t.rexT0<2e3?.3+.7*k((a-t.rexT0)/700):1;return[(.07+.93*r[1])*o*(1.1+1.2*t.D),t.D,r[2],r[3]]},u_flow:D,u_core:()=>t.hero.core,u_par:()=>t.par,u_ph:()=>[t.t/(d?80:100)%1,t.t/(d?128:160)%1],u_sw:()=>t.t/19%1,u_met:et}}),d||(J=it({where:"sidebar",name:"sidebar",fragment:wt,alpha:!1,still:18,scale:"device",fps:30,fallback:"#0F0A22",uniforms:{u_still:c()?1:0,u_bay:K(()=>t.side.bay),u_nav:()=>t.side.nav,u_nh:()=>t.side.nhA>.01?t.side.nh:[0,0,0,0],u_ph:()=>[t.t/23%1,t.t/31%1],u_gw:()=>c()?0:t.t/8.5%1,u_mir:()=>[j(g())[0],t.side.shim+t.side.nhA*.15,t.side.sy,c()?1:0]}})),!c()&&(kt(),d)){let a=!1;setInterval(()=>{const n=document.querySelector("[data-sidebar]");if(!n||innerWidth>=720)return;const s=n.getBoundingClientRect(),l=s.right>40&&s.left>-20;l!==a&&(a=l,l?(G.pause(),R.pause()):(G.resume(),R.resume()))},400),document.addEventListener("scroll",n=>{const s=n.target&&n.target.nodeType===1?n.target:document.scrollingElement;if(!s)return;const l=g(),_=s.scrollTop;if(l-t.lastScAt<300){const f=(_-t.lastSc)/Math.max(8,l-t.lastScAt)*1e3;t.vel+=(Math.max(-3e3,Math.min(3e3,f))-t.vel)*.3}t.lastSc=_,t.lastScAt=l},{passive:!0,capture:!0}),addEventListener("touchstart",n=>{const s=n.touches&&n.touches[0];if(!s)return;t.tap=[s.clientX,s.clientY,0,1],t.tapT0=g();const l=R.canvas&&R.canvas._hr;l&&s.clientX>l.left&&s.clientX<l.left+l.width&&s.clientY>l.top&&s.clientY<l.top+l.height&&(t.lens.x=s.clientX-l.left,t.lens.y=s.clientY-l.top,t.touchHero=!0,t.lens.ta=1)},{passive:!0});let r=0,o=null;addEventListener("touchstart",n=>{const s=n.target&&n.target.closest&&n.target.closest(b);clearTimeout(r),s&&(r=setTimeout(()=>{o=s,s.setAttribute("data-fl-lp","");const l=s.getBoundingClientRect();t.pulse.r=[l.left+l.width/2,l.top+l.height/2,l.width/2,l.height/2],t.pulse.t0=g()},450))},{passive:!0});const i=()=>{if(clearTimeout(r),o){const n=o;o=null,setTimeout(()=>n.removeAttribute("data-fl-lp"),600)}};addEventListener("touchend",i,{passive:!0}),addEventListener("touchcancel",i,{passive:!0}),addEventListener("touchmove",()=>clearTimeout(r),{passive:!0})}}function kt(){const m="http://www.w3.org/2000/svg",e=new WeakSet,$=()=>document.querySelectorAll(".recharts-area-curve, .recharts-line-curve"),d=c=>{const x=c.getBoundingClientRect();return x.width>40&&x.bottom>0&&x.top<innerHeight},S=c=>{if(c.getAttribute("stroke-dasharray"))return;let x=0;try{x=c.getTotalLength()}catch{}if(!x)return;const u=c.getPointAtLength(x),b=document.createElementNS(m,"path"),k=u.x,t=u.y,C=10,M=1.2;b.setAttribute("d",`M${k} ${t-C}L${k+M} ${t-M}L${k+C} ${t}L${k+M} ${t+M}L${k} ${t+C}L${k-M} ${t+M}L${k-C} ${t}L${k-M} ${t-M}Z`),b.setAttribute("fill","#F2EEFF"),b.setAttribute("class","fl-star"),b.style.filter="drop-shadow(0 0 4px rgba(200,182,255,.95))",(c.ownerSVGElement||c.parentNode).appendChild(b)},g=c=>{let x=0;try{x=c.getTotalLength()}catch{}if(!x||x<80)return;const u=c.cloneNode(!1);u.removeAttribute("class"),u.setAttribute("fill","none"),u.setAttribute("stroke","#EEE8FF"),u.setAttribute("stroke-width","2.5"),u.setAttribute("stroke-linecap","round"),u.style.pointerEvents="none",u.style.filter="drop-shadow(0 0 5px rgba(180,156,255,.9))",u.setAttribute("stroke-dasharray",`60 ${x+100}`),u.style.opacity=".8",c.parentNode.appendChild(u);const b=u.animate([{strokeDashoffset:60},{strokeDashoffset:-x}],{duration:2400,easing:"cubic-bezier(.45,0,.25,1)"});b.onfinish=()=>u.remove()};setInterval(()=>{document.hidden||$().forEach(c=>{e.has(c)||!d(c)||(e.add(c),setTimeout(()=>S(c),1100))})},1e3),setInterval(()=>{if(document.hidden)return;const c=[...$()].filter(x=>!x.getAttribute("stroke-dasharray")&&d(x));c[0]&&g(c[0])},16e3)}export{Mt as default};
