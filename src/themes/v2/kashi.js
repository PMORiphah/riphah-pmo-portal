// Kashi (Version 2.0, preview only). KINETIC TILES: Lahore's own cuerda-seca tilework (the glazed panels of Wazir Khan
// and the Lahore Fort) distilled to its most restrained geometry: an eight-point lapis star, a tin-white star inside it
// with a saffron heart, on a turquoise field whose corners meet in saffron lozenges. The fired (glazed) share of each
// course is the share of projects approved; the rest is the same drawing on dark unfired slip, waiting for the kiln.
// No calligraphy, no arches, no religious imagery: a geometric craft pattern, framed as the city's heritage.
//
// How it stays crisp everywhere: every tile, rule and frame is drawn as SVG/CSS at device resolution (it never goes
// through a canvas, so no GPU, software renderer or perf guard can blur it). The living part is LIGHT: a WebGL layer
// over the friezes, blended with `screen`, that only ever adds light. Each glazed face is a shallow cushion that turns
// toward the pointer (a tile d cells away reads where the pointer was d x 40 ms ago, so a wave of glints rolls along
// the wall), reflects a courtyard window and a wandering lamp, and catches the gleam that walks the frieze at rest.
// Light is soft by nature, so it may render at any internal scale without a seam.
//
// Layers on the shared living engine (living.js):
//  - hero:    light over the dashboard header's single glazed course (screen blend; black = no change): a sheen that
//             glides along it, gilt sparkles, a gleam along the gilt rules, and a lattice of stars etched into the
//             smoked glass that shows only where the wandering lamp (or the hand) falls.
//  - sidebar: (computers) burnished lime plaster over brick with a raking lamp; the glazed course under the crest is CSS.
//  - app:     the hall behind everything: a midnight cobalt tile wall in the gutters (kept dark for AA), every card set
//             into it with a contact shadow and a rim on the lit side.
// The 16-sample pointer trail is passed as eight vec4 uniforms; the Kiln moment (the glaze spreads from the centre tile
// by tile), the page-change glint wave, the fired share (from a pmo:portfolio event, window.__PMO_PORTFOLIO__, else the
// Approved projects card's "N of M") and the phone scroll light live in this file.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, svg, font, alive, layer, livingCss, enterCss, GLSL } from "./kit2.js";

// ── shared GLSL: the trail, the tilt, the glint wave ─────────────────────────────────────────────────────────────────
const TR_DECL = Array.from({ length: 8 }, (_, i) => `uniform vec4 u_t${i};`).join("");
// where the pointer was d samples (40 ms each) ago, linear between samples
const TR_FN = "vec2 trail(float d){ d = clamp(d, 0., 15.); vec2 s = vec2(0.);" +
  Array.from({ length: 16 }, (_, i) => `s += u_t${i >> 1}.${i & 1 ? "zw" : "xy"} * max(0., 1. - abs(d - ${i}.));`).join("") + " return s; }";

const BASE = `
uniform vec3 u_light; uniform vec2 u_org; uniform vec2 u_eye; uniform vec2 u_ph; uniform float u_share;
uniform vec4 u_wave; uniform float u_still; uniform float u_hand;
${TR_DECL}
${TR_FN}
vec2 css(vec2 p){ return vec2(p.x / u_dpr, (u_res.y - p.y) / u_dpr) + u_org; }
float WK_ = 0., MV_ = 0.; vec2 TP_ = vec2(-9999.), DIR_ = vec2(1., 0.);
// the face tilt toward the trail: a tile d cells from the live pointer turns to where it was d x 40 ms ago, with a
// little overshoot. Only the hand tilts the tiles (u_hand); at rest only the light moves.
vec2 tiltAt(vec2 cc, float S){
  vec2 P0 = u_t0.xy;
  float d = (abs(cc.x - P0.x) + abs(cc.y - P0.y)) / 52.;
  vec2 tp = trail(d), tq = trail(d + 3.);
  tp += (tp - tq) * .4;
  vec2 v = tp - cc; float r = length(v);
  float mv = clamp(length(tp - tq) / (S * .7), 0., 1.);
  WK_ = exp(-r * r / (S * S * 1.1)) * mv * u_light.z * u_hand;
  MV_ = mv * u_light.z * u_hand; TP_ = tp; DIR_ = length(tp - tq) > .5 ? normalize(tp - tq) : vec2(1., 0.);
  return v / (S * 3.3) * exp(-r / (S * 4.0)) * u_light.z * u_hand;
}
// the normal a face needs to throw the lamp straight at the eye
vec2 glintN(vec2 cc){ vec3 Lc = normalize(vec3(u_light.xy - cc, 230.)), Vc = normalize(vec3(u_eye - cc, 1100.)), Hc = normalize(Lc + Vc); vec2 t = Hc.xy / Hc.z; float m = length(t); return m > .34 ? t * (.34 / m) : t; }
// the glint wave. Page change (u_wave.w = 1): a front leaves the active item and travels one 52 px cell per 40 ms. At
// rest (w = 0): a single gleam walks the frieze, one cell per 150 ms.
float wSpd(){ return u_wave.w > .5 ? .040 : .150; }
float wDur(){ return u_wave.w > .5 ? 2.4 : 6.6; }
float waveAt(vec2 cc){
  if (u_wave.z > wDur() || u_wave.w < .5) return 0.;
  float dg = (abs(cc.x - u_wave.x) + abs(cc.y - u_wave.y)) / 52.;
  float f = u_wave.z / .040;
  return exp(-(dg - f) * (dg - f) / 1.6) * (1. - smoothstep(1.6, 2.4, u_wave.z));
}
`;

// the light on one tile (screen-blended over the crisp SVG tile): ga 1 = glazed (gloss, window, glints), 0 = unfired
// slip (a faint matte sheen only). Everything is soft and falls to black on the grout, so any internal scale is clean.
const LIGHT = `
uniform vec4 u_kiln;
float HT = 0., FL = 0.;
void kilnAt(float rank, float ga){
  float t = u_kiln.x, st = rank * 1.9;
  HT = (t < 0. || t > 8.) ? 0. : exp(-pow((t - st + .05) / .20, 2.));
  FL = (t < 0. || t > 8.) ? 0. : ga * step(st, t) * exp(-max(t - st, 0.) * 5.);
}
vec3 light(vec2 pc, vec2 cc, float S, float ga, float hv, float LR){
  vec2 q0 = (pc - cc) / (S * .5) * vec2(1., -1.);
  float e = 1. - max(abs(q0.x), abs(q0.y));
  float face = smoothstep(.03, .14, e);
  vec2 tl = tiltAt(cc, S) + (vec2(h21(cc * .37), h21(cc * .71 + 3.)) - .5) * .05;
  float wv = waveAt(cc);
  float gw = clamp(max(WK_, wv), 0., 1.);
  tl = mix(tl, glintN(cc), gw * .6);
  // the glint: a bar of light glancing across the face in the direction the hand (or the wave) travels
  vec2 dq = vec2(DIR_.x, -DIR_.y);
  float al = dot(TP_ - cc, DIR_) / (S * .5), pe = dot(TP_ - cc, vec2(-DIR_.y, DIR_.x)) / (S * .5);
  float gb = exp(-pow(dot(q0, dq) - al * .8, 2.) / .06) * MV_ * exp(-pe * pe / 3.);
  if (u_wave.z < wDur()) { vec2 wd = normalize(cc - u_wave.xy + 1e-3), wq = vec2(wd.x, -wd.y);
    float f = u_wave.z / wSpd(), dg = (abs(cc.x - u_wave.x) + abs(cc.y - u_wave.y)) / 52.;
    gb = max(gb, exp(-pow(dot(q0, wq) - (f - dg) * 1.6, 2.) / .12) * (1. - smoothstep(wDur() - 1., wDur(), u_wave.z)) * (u_wave.w > .5 ? 1. : .70)); }
  vec2 t2 = vec2(tl.x, -tl.y);
  // a shallow cushion: the reflection slides across the face as the light moves
  vec3 N = normalize(vec3(tl + vec2(q0.x, -q0.y) * .24, 1.));
  vec3 V = normalize(vec3(u_eye - pc, 1100.));
  vec3 Lp = normalize(vec3(u_light.xy - pc, 150.));
  vec2 dl = pc - u_light.xy;
  float lampF = u_light.z * exp(-dot(dl, dl) / (LR * LR));
  vec3 Hp = normalize(Lp + V), Lk = normalize(vec3(-.50, -.62, .60)), Hk = normalize(Lk + V);
  float hP = max(dot(N, Hp), 0.), hK = max(dot(N, Hk), 0.);
  float spP = (pow(hP, 70.) * .85 * (.45 + .55 * u_hand) + pow(hP, 12.) * .16) * lampF;
  float spK = pow(hK, 50.) * .16 * (1. - u_still * .3);
  vec3 R = reflect(-V, N);
  float sa = 6.2831853 * u_ph.y;
  // the courtyard window in the glaze (tall, with mullions, sliding with the sun over 90 s)
  float wx = R.x - .30 * sin(sa + 1.3);
  float win = smoothstep(.25, .17, abs(wx)) * smoothstep(-.28, -.38, R.y) * smoothstep(-.74, -.64, R.y);
  win *= .45 + .55 * smoothstep(.03, .07, abs(fract(wx * 2.4 + .5) - .5));
  // the sheen: a broad warm light glides along the frieze (one band every 13 s), bending over each cushioned face, so
  // the glaze is never dead even with no lamp near
  float shd = mod(pc.x * .8 + pc.y * .35 + N.x * 90. - u_ph.x * 2600., 866.667) - 433.333;
  float sh = exp(-shd * shd / (110. * 110.)) * (.55 + .45 * smoothstep(.2, .9, e));
  // gilt sparkles: now and then a point of the star (or its saffron heart) flashes, one tile at a time
  float hh = h21(cc * .131 + 7.7), sph = fract(u_time / 7.3 + hh);
  float sa2 = smoothstep(0., .035, sph) * (1. - smoothstep(.035, .12, sph)) * (1. - u_still);
  float ang = floor(h21(cc * .53 + 2.1) * 10.) * .7853982;
  vec2 so = h21(cc * .29 + 4.4) < .3 ? vec2(0.) : vec2(cos(ang), sin(ang)) * S * .45;
  vec2 sd = pc - cc - so;
  float spk = (exp(-abs(sd.x) / (S * .11)) * exp(-sd.y * sd.y / 3.) + exp(-abs(sd.y) / (S * .11)) * exp(-sd.x * sd.x / 3.)) * .8 + exp(-dot(sd, sd) / (S * S * .006));
  vec3 g = vec3(1., .96, .88) * (spP + spK) + vec3(.82, .90, 1.) * win * .22 + vec3(1., .94, .82) * (gb * .50 + FL * .55)
         + vec3(.95, .93, .86) * sh * .30 * (1. - u_still) + vec3(.40, .55, .70) * gw * .05;
  // unfired slip: matte, the lamp reads only as a faint warm pool and the glint as a whisper
  float dP = max(dot(normalize(vec3(tl + vec2(q0.x, -q0.y) * .10, 1.)), Lp), 0.);
  float pk = LR < 200. ? 1.9 : 1.;   // phones: a stronger pool on the slip, so the small frieze still breathes
  vec3 m = vec3(.62, .52, .40) * (.15 * pk * dP * lampF) + vec3(.80, .70, .55) * gb * .07 + vec3(.45, .55, .70) * sh * .035 * pk * (1. - u_still);
  vec3 c = mix(m, g, ga) * face + vec3(1., .93, .74) * spk * sa2 * ga;
  // the kiln front: heat runs through the joints of every tile once (an ember rim, never a muddy fill)
  float rim = 1. - smoothstep(.0, .20, e);
  c += vec3(1., .62, .26) * HT * (.42 * rim + .05);
  return c;
}
`;

// ── the dashboard header: light over the crisp course (u_g = tile size (css px), columns, glazed tiles now) ────────
const HERO = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + BASE + LIGHT + `
uniform vec3 u_g;
float glazedAt(float ci){ return step(abs(ci + .5 - u_g.y * .5), u_g.z * .5 - .01); }
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p); vec2 hp = pc - u_org;
  float W = u_res.x / u_dpr, Hh = u_res.y / u_dpr, S = max(u_g.x, 8.), nc = max(u_g.y, 1.);
  vec3 col = vec3(0.);
#ifdef PHONE
  float y0 = 10.;
  if (hp.y > y0 && hp.y < y0 + S) {
    // the one glazed course across the top of the stage
    float ci = floor(hp.x / S);
    vec2 cc = u_org + vec2((ci + .5) * S, y0 + S * .5);
    float ga = glazedAt(ci);
    kilnAt(abs(ci + .5 - nc * .5) / (nc * .5), ga);
    col = light(pc, cc, S, ga, h21(vec2(ci, 1.) + 3.1), 150.);
  } else if (hp.y > y0 + S + 10.) {
    // the glass below: a slow pool of light drifts through it, showing the etched lattice
    vec2 lc = u_org + vec2(W * (.5 + .38 * sin(u_time * .21)), Hh * (.48 + .30 * sin(u_time * .13 + 1.1)));
    vec2 dl = (pc - lc) * vec2(1., .9);
    float pool = exp(-dot(dl, dl) / (180. * 180.)) * (1. - u_still * .4);
    float Cc = 64.;
    vec2 q = mod(hp - vec2(W * .5, y0 + S + 10.), Cc) - Cc * .5;
    float r0 = Cc * .30;
    float sdf = min(sdBox(q, vec2(r0)), sdBox(vec2(q.x + q.y, q.x - q.y) * .70710678, vec2(r0)));
    float lw = max(1.5, 1.15 / u_dpr);
    float ln = (1. - smoothstep(lw * .3, lw, abs(sdf))) * min(1., 1.9 / lw + .2);
    col = (vec3(.036, .040, .050) * pool + vec3(.80, .64, .36) * ln * pool * .14 * smoothstep(y0 + S + 14., y0 + S + 50., hp.y)) * smoothstep(Hh, Hh - 70., hp.y);
  }
#else
  if (hp.y < S) {
    // the one glazed course along the top edge
    float ci = floor(hp.x / S);
    vec2 cc = u_org + vec2((ci + .5) * S, S * .5);
    float ga = glazedAt(ci);
    kilnAt(abs(ci + .5 - nc * .5) / (nc * .5), ga);
    col = light(pc, cc, S, ga, h21(vec2(ci, 0.) + 3.1), 240.);
  } else if (hp.y < S + 10.) {
    // the gilt rules of the border course: a gleam runs along them every ~20 s and the lamp warms them
    float yy = hp.y - S, ga = glazedAt(floor(hp.x / S));
    float rl = exp(-pow(yy - .4, 2.) / 1.6) + .7 * exp(-pow(yy - 9.6, 2.) / 1.6);
    float gx = hp.x - (mod(u_time * 95., W + 1000.) - 500.);
    vec2 dl = pc - u_light.xy;
    float lampG = u_light.z * exp(-dot(dl, dl) / (220. * 220.));
    col = vec3(1., .80, .46) * rl * (exp(-gx * gx / (70. * 70.)) * .62 * (1. - u_still) + lampG * .26) * (.40 + .60 * ga);
  } else {
    // the smoked glass: the lamp is only a breath, and a lattice of stars etched into the glass shows where it falls
    vec2 dl = (pc - u_light.xy) * vec2(1., 1.25);
    float pool = u_light.z * exp(-dot(dl, dl) / (250. * 250.));
    float Cc = 76.;
    vec2 q = mod(hp - vec2(W * .5, S + 10.), Cc) - Cc * .5;
    float r0 = Cc * .30;
    float sdf = min(sdBox(q, vec2(r0)), sdBox(vec2(q.x + q.y, q.x - q.y) * .70710678, vec2(r0)));
    float lw = max(1.25, 1.15 / u_dpr);   // never thinner than one internal pixel (a soft line, not a broken one)
    float ln = (1. - smoothstep(lw * .28, lw, abs(sdf))) * min(1., 1.6 / lw + .2);
    float fade = smoothstep(S + 14., S + 46., hp.y);
    // a second, fainter light drifts slowly through the glass on its own path, so the etching is always somewhere
    vec2 d2 = (hp - vec2(W * (.5 + .45 * sin(u_time * .09 + 2.)), Hh * (.64 + .22 * sin(u_time * .23)))) * vec2(.8, 1.4);
    float pool2 = exp(-dot(d2, d2) / (190. * 190.)) * (1. - u_still);
    col = vec3(.040, .044, .052) * pool + vec3(.80, .64, .36) * ln * (pool * .085 + pool2 * .07) * fade;
  }
#endif
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the sidebar: a quiet burnished plaster wall over brick, a raking lamp (the glazed course is CSS) ─────────────────
const SIDE = GLSL + BASE + `
uniform vec4 u_navr; uniform vec4 u_last; uniform vec4 u_act;
vec3 wall(vec2 sp, vec2 pc){
  // lime plaster burnished over brick: the coursing shows through only as a whisper
  float ch = 9., bl = 30., aa = .8 / u_dpr;
  float row = floor(sp.y / ch);
  float bx = (sp.x + mod(row, 2.) * bl * .5) / bl;
  vec2 f = vec2(fract(bx) * bl, fract(sp.y / ch) * ch);
  float ed = min(min(f.x, bl - f.x), min(f.y, ch - f.y));
  float joint = 1. - smoothstep(.55 - aa, .55 + aa, ed);
  vec3 c = vec3(.100, .066, .056) * (.90 + .16 * fbm(sp * vec2(.012, .02) + 3.)) * (.97 + .05 * vn(sp * .35));
  c *= 1. - .07 * joint;
  vec2 dl = pc - u_light.xy;
  float lampN = u_light.z * exp(-dot(dl, dl) / (170. * 170.));
  c *= 1. + .45 * lampN;
  float sy = fract(u_ph.x) * (u_res.y / u_dpr + 600.) - 300.;
  c *= 1. + .08 * exp(-pow((sp.y - sy + sp.x * .5) / 160., 2.)) * (1. - u_still);
  return c;
}
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p); vec2 sp = pc - u_org;
  vec3 col = wall(sp, pc);
  if (u_wave.z < 2.4 && u_wave.w > .5 && u_act.z > 0.) {
    float dg = length(pc - u_wave.xy) / 52.; float f = u_wave.z / .040;
    col *= 1. + .22 * exp(-(dg - f) * (dg - f) / 2.) * (1. - smoothstep(.8, 1.6, u_wave.z));
  }
  float navTop = (u_res.y - (u_navr.y + u_navr.w)) / u_dpr, navBot = (u_res.y - u_navr.y) / u_dpr;
  float lastBot = u_last.z > 0. ? (u_res.y - u_last.y) / u_dpr : navBot;
  bool inNav = u_navr.z > 0. && sp.y > navTop && sp.y < min(navBot, lastBot + 4.);
  // the wall behind the navigation never gets light enough to trouble its text
  col = min(col, vec3(inNav ? .17 : .21, inNav ? .11 : .13, inNav ? .085 : .10));
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the hall behind the app: a soft midnight glaze field (no drawing: it lives at low resolution) ───────────────────
const N_CARD = 12;
const CARD_DECL = Array.from({ length: N_CARD }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_SUM = Array.from({ length: N_CARD }, (_, i) => `card(p, u_c${i}, ld, occ, rim, inC);`).join("");
const APP = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + BASE + `
uniform vec4 u_side; uniform float u_desk;
${CARD_DECL}
void card(vec2 p, vec4 r, vec2 ld, inout float occ, inout float rim, inout float inC){
  if (r.z <= 0.) return;
  vec2 c = r.xy + r.zw * .5, hb = r.zw * .5;
  float s = sdBox(p - c, hb - 12. * u_dpr) - 12. * u_dpr;
  if (s < 0.) { inC = 1.; return; }
  float sc = s / u_dpr;
  float s2 = (sdBox(p - c + ld * 3.5 * u_dpr, hb - 12. * u_dpr) - 12. * u_dpr) / u_dpr;
  occ = max(occ, (1. - smoothstep(0., 3., sc)) * .60);
  occ = max(occ, (1. - smoothstep(-2., 9., s2)) * .40);
  vec2 nrm = normalize(p - c - clamp(p - c, -hb + 12. * u_dpr, hb - 12. * u_dpr) + 1e-4);
  rim = max(rim, exp(-abs(sc - 3.) / 1.4) * max(0., dot(nrm, -ld)));
}
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p);
  vec3 page = vec3(.024, .063, .122);
  if (u_desk > .5 && u_side.z > 0. && p.x <= u_side.x + u_side.z + 1.) { gl_FragColor = vec4(page, 1.); return; }
  // large dark glazed tiles, read only by the light on their domes and a soft grout shadow
  float S = 96.;
  vec2 cell = floor(pc / S), cc = (cell + .5) * S;
  float hv = h21(cell + 1.3);
  vec2 q = (pc - cc) / (S * .5) * vec2(1., -1.);
  vec2 tl = tiltAt(cc, S) * 1.25;
  float wv = waveAt(cc);
  tl = mix(tl, glintN(cc), clamp(max(WK_, wv * .8), 0., 1.));
  float e = 1. - max(abs(q.x), abs(q.y));
  vec3 N = normalize(vec3(tl + vec2(q.x, -q.y) * .22 + (vec2(hv, fract(hv * 7.3)) - .5) * .06, 1.));
  vec3 Lp = normalize(vec3(u_light.xy, 300.) - vec3(pc, 0.));
  vec3 Hp = normalize(Lp + normalize(vec3(u_eye - pc, 1100.)));
  float sp = pow(max(dot(N, Hp), 0.), 18.) * u_light.z;
  float band = exp(-pow((pc.x * .55 + pc.y - (fract(u_ph.x) * 2.4 - .7) * (u_res.y / u_dpr + 900.)) / 300. + (N.x + N.y) * 2.5, 2.));
  vec3 col = vec3(.034, .070, .140) * (.86 + .26 * hv) * (.93 + .14 * vn(pc * .02 + hv * 9.));
  col += vec3(.14, .26, .36) * (sp * .18 + wv * .16) + vec3(.06, .10, .15) * band * .50;
  col *= .80 + .20 * smoothstep(0., .14, e);
  col = mix(col, vec3(.012, .022, .042), 1. - smoothstep(.0, .045, e));
  vec2 ld = normalize(u_light.xy - pc + vec2(0., -200.) + 1e-3);
  float occ = 0., rim = 0., inC = 0.;
  ${CARD_SUM}
  col *= 1. - occ;
  col += vec3(.36, .70, .70) * rim * .16;
  vec3 lin = col * col; float Y = dot(lin, vec3(.2126, .7152, .0722));
  if (Y > .034) col *= sqrt(.034 / Y);
  if (inC > .5) col = page;
  gl_FragColor = vec4(col + dither(), 1.);
}`;


// ── the tiles, drawn as SVG (crisp at any resolution): the hero friezes, the sidebar course, the Projects strip and
//    project header, the phone tab bar ─────────────────────────────────────────────────────────────────────────────
const C = { cream: "#EAE0C6", creamL: "#FBF5E6", lapis: "#1A338E", lapisL: "#3A5CC4", turq: "#16807C", turqL: "#3FB3AA",
  ochre: "#B07A1C", ochreL: "#E3B158", line: "#120A07", grout: "#080506" };
const fx = (n) => +n.toFixed(2);
// an eight-point star (two squares) of outer radius r about (cx, cy)
function star(cx, cy, r) {
  const a = r * Math.SQRT1_2, b = r - a, pts = [];
  for (let q = 0; q < 4; q++) for (const [x, y] of [[r, 0], [a, b], [a, a], [b, a]]) {
    const [X, Y] = q === 0 ? [x, y] : q === 1 ? [-y, x] : q === 2 ? [-x, -y] : [y, -x];
    pts.push(`${fx(cx + X)},${fx(cy + Y)}`);
  }
  return `M${pts.join("L")}Z`;
}
// one 100 x 100 tile of the star-and-cross field. Glazed: lapis star, tin-white star, saffron heart, turquoise field,
// saffron lozenges where four tiles meet, fine manganese lines (cuerda seca). Unfired: the same drawing on dark slip.
function starTile(glazed) {
  const corners = [[0, 0], [100, 0], [0, 100], [100, 100]], mids = [[50, 0], [0, 50], [100, 50], [50, 100]];
  const loz = (x, y, f, L) => `<path d='M${x - 10} ${y}L${x} ${y - 10}L${x + 10} ${y}L${x} ${y + 10}Z' fill='${f}' ${L}/>`;
  if (glazed) {
    const L = `stroke='${C.line}' stroke-width='1.7' stroke-linejoin='round'`;
    const rg = (id, a, b, cx = .36, cy = .30) => `<radialGradient id='${id}' cx='${cx}' cy='${cy}' r='.80'><stop offset='0' stop-color='${b}'/><stop offset='.66' stop-color='${a}'/></radialGradient>`;
    return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs>${rg("s", C.lapis, C.lapisL)}${rg("t", C.turq, C.turqL, .28, .22)}${rg("w", C.cream, C.creamL)}${rg("o", C.ochre, C.ochreL)}` +
      `<linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.14'/><stop offset='.45' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.26'/></linearGradient></defs>` +
      `<rect width='100' height='100' fill='url(#t)'/><path d='${star(51, 51.6, 46)}' fill='#02060F' fill-opacity='.30'/><path d='${star(50, 50, 46)}' fill='url(#s)' ${L}/>` +
      `<path d='${star(51, 51.4, 24)}' fill='#000' fill-opacity='.30'/><path d='${star(50, 50, 24)}' fill='url(#w)' ${L}/>` +
      `<path d='${star(50, 50, 9)}' fill='url(#o)' ${L}/>${corners.map(([x, y]) => loz(x, y, "url(#o)", L)).join("")}` +
      `${mids.map(([x, y]) => `<circle cx='${x}' cy='${y}' r='3.1' fill='${C.lapis}' ${L}/>`).join("")}` +
      `<rect width='100' height='100' fill='url(#h)'/><path d='M1.3 98.7V1.3H98.7' fill='none' stroke='#fff' stroke-opacity='.20' stroke-width='1.2'/>` +
      `<rect x='.45' y='.45' width='99.1' height='99.1' fill='none' stroke='${C.grout}' stroke-width='.9'/></svg>`;
  }
  const L = `stroke='#5E5546' stroke-width='1.1' stroke-linejoin='round'`;
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs><linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.05'/><stop offset='1' stop-color='#000' stop-opacity='.26'/></linearGradient></defs>` +
    `<rect width='100' height='100' fill='#131A28'/><path d='${star(50, 50, 46)}' fill='#18203A' ${L}/><path d='${star(50, 50, 24)}' fill='#1C2642' ${L}/>` +
    `<path d='${star(50, 50, 9)}' fill='#131A28' ${L}/>${corners.map(([x, y]) => loz(x, y, "#1B2131", L)).join("")}` +
    `<rect width='100' height='100' fill='url(#h)'/><path d='M1.3 98.7V1.3H98.7' fill='none' stroke='#fff' stroke-opacity='.05' stroke-width='1.2'/>` +
    `<rect x='.45' y='.45' width='99.1' height='99.1' fill='none' stroke='#04060B' stroke-width='1.2'/></svg>`;
}
let cache = null;

export default function kashi() {
  if (cache) return cache;
  const K = "kashi", H = `html[data-theme="${K}"]`;
  // ── palette (cobalt-led content, brick margin) ──
  const PAGE = "#06101F", SURF = "#0B1830", RAISED = "#0F1F3B", HI = "#142748", FLOAT = "#0E1C36";
  const BRICK = "#19110E", NAVCAP = "#3E2016", SIDE_FG = "#F2E4D4", SIDE_SOFT = "#CDB29E";
  const TEXT = "#F1ECE0", SOFT = "#D6CFBF", MUTED = "#B7BECB", DIM = "#A5ACBC";
  const TURQ = "#3CCBC4", TURQ2 = "#5ED8D2", OCHRE = "#D9A441", OCHRE_D = "#B0802A", CREAM = "#E6D8B6", ON = "#04201F";
  const EASE = "cubic-bezier(.3,1.3,.5,1)", EASE_OUT = "cubic-bezier(.16,1,.3,1)";
  const G = (a) => `rgba(230,216,182,${a})`;
  const T = (a) => `rgba(60,203,196,${a})`;
  const KPI = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const KPI_B = (x) => `${H} [data-tour="kpi-strip"] > div > div${x}, ${H} [data-tour="health-cards"] > div > div${x}`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const FIG = "'Inter Tight', 'Inter', sans-serif";
  const METRIC = { fontFamily: FIG, fontWeight: 560, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums lining-nums" };
  const CARD_SH = "inset 0 1px 0 rgba(255,255,255,.07), inset 0 -1px 0 rgba(0,0,0,.45), 0 10px 26px -18px rgba(0,0,0,.9)";
  const EDGE = `inset calc(var(--kz-lx, 0) * 1px) calc(var(--kz-ly, -1) * 1px) 0 rgba(150,235,228,.30)`;

  // Lahori brick in thin courses (sidebar fallback, phone drawer): 30 x 9 px bricks, running bond
  // burnished lime plaster with the brick coursing barely showing (sidebar fallback, phone drawer): 30 x 9 px courses
  const brick = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='18' viewBox='0 0 60 18'><rect width='60' height='18' fill='#19110E'/>` +
    `<path d='M0 .25h60M0 9.25h60M.25 0v9M30.25 0v9M15.25 9v9M45.25 9v9' stroke='#140C0A' stroke-width='.5'/></svg>`);
  const tilesG = svg(starTile(true)), tilesB = svg(starTile(false));
  // the slim border course (phone tab bar, tab strip art): gilt rules and a row of lozenges, glazed or biscuit; 14 x 10
  const course = (g) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='10' viewBox='0 0 14 10'><rect width='14' height='10' fill='${g ? "#0B0D14" : "#0C111B"}'/>` +
    `<path d='M7 2.2 L12.6 5 L7 7.8 L1.4 5Z' fill='${g ? "#1E3A9C" : "#1A2236"}' stroke='${g ? "#05060A" : "#3A3830"}' stroke-width='.5'/><path d='M7 3.6 L9.8 5 L7 6.4 L4.2 5Z' fill='${g ? "#3FB3AA" : "#222C44"}'/>` +
    `<rect y='0' width='14' height='.8' fill='#C29A4E'/><rect y='9.2' width='14' height='.8' fill='#8A6A33'/></svg>`);
  const stripG = course(true), stripB = course(false);
  // a gilt fillet at both ends of the glazed run: the fired panel reads as one framed piece set into the unfired wall
  const GILT = "linear-gradient(90deg, #E9C27A 0 1px, #8A6526 1px 2px, rgba(0,0,0,.45) 2px 4px, transparent 4px calc(100% - 4px), rgba(0,0,0,.45) calc(100% - 4px) calc(100% - 2px), #8A6526 calc(100% - 2px) calc(100% - 1px), #E9C27A calc(100% - 1px))";

  cache = {
    key: K, name: "Kashi", mode: "dark", group: "2.0",
    blurb: "A living frieze of Lahore star tiles that catches the light as you move. The glazed tiles show the share of projects approved.",
    swatch: { side: BRICK, page: PAGE, hero: "#0A1428", accent: TURQ, line: OCHRE },
    fonts: [font("Readex Pro", "v2/kashi-readex.woff2", "160 700"), font("Inter Tight", "v2/inter-tight.woff2", "100 900"),
      font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800")],
    font: { display: "'Readex Pro', 'Inter', sans-serif", mono: "'JetBrains Mono', 'IBM Plex Mono', monospace" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.01em" },
      h1: { fontWeight: 600, letterSpacing: "-0.01em" },
      h2: { fontWeight: 600, letterSpacing: "-0.01em" },
      // Readex Pro's latin file has proportional figures only (no tnum), so every figure is Inter Tight, tabular
      metricXL: METRIC, metric: METRIC, metricSm: METRIC,
      label: { fontFamily: "'Readex Pro', 'Inter', sans-serif", fontWeight: 600, fontSize: 10.5, letterSpacing: "0.08em" },
    },
    r: { sm: 4, md: 8, lg: 10, xl: 14 },
    brand: { blue: TURQ, blueBright: TURQ2, gold: OCHRE, goldDeep: OCHRE_D, goldText: OCHRE, blueText: TURQ, navy: "#0B1830", navyDeep: PAGE },
    data: { positive: "#5FD3B0", info: "#7AA7FF", warning: "#F0B44C", danger: "#FF6B6B", neutral: "#A3AABA", violet: "#B39AFF", cyan: "#66D9F2" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: FLOAT, surfaceOver: FLOAT, glass: SURF,
      sidebar: BRICK, sidebarFg: SIDE_FG, sidebarFgSoft: SIDE_SOFT, sidebarFgOn: "#FFFFFF", sidebarName: "#FFFFFF",
      sidebarBorder: "rgba(242,228,212,.12)", sidebarHover: "rgba(242,228,212,.06)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(6,16,31,.74)",
      border: G(0.08), borderStrong: G(0.15), borderAccent: T(0.45),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: ON,
      inputBg: "#0A1629", inputBorder: G(0.16), inputFocus: TURQ,
      rowAlt: "transparent", rowHover: T(0.07), rowActive: T(0.12),
      shadowSm: "inset 0 1px 0 rgba(255,255,255,.06)",
      shadow: CARD_SH, shadowLg: `${CARD_SH}, 0 24px 48px -24px rgba(0,0,0,.9)`,
      glowSoft: (c) => `0 0 0 1px ${c}88, inset 0 1px 0 rgba(255,255,255,.08)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 0 4px ${c}22, inset 0 1px 0 rgba(255,255,255,.10)`,
      wash: "16", washStrong: "28", badge: "24", ring: "55", glow: "40",
      goldText: OCHRE, cursorLight: T(0.05), cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(8,20,40,.62)", heroBorder: G(0.14),
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: "transparent", heroAccent: "#F6EEDC",
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: TURQ, blueBright: TURQ2, gold: OCHRE,
    },
    css: chrome2(K, {
      tip: FLOAT,
      navActive: `linear-gradient(180deg, #16305A, #0F2347)`,
      navShadow: `inset 0 0 0 1px ${T(0.42)}, inset 0 1px 0 rgba(255,255,255,.14), 0 6px 16px -10px rgba(0,0,0,.9)`,
      navOn: "#FFFFFF", rail: OCHRE, railGlow: "0 0 10px rgba(217,164,65,.6)",
      tile: `radial-gradient(circle at 35% 30%, ${TURQ2}, #1E8F8A)`, tileExtra: `box-shadow: inset 0 0 0 1px rgba(255,255,255,.25), 0 0 0 2px ${OCHRE}55 !important;`,
      icon: ON, hoverIcon: "#FFFFFF", hoverTile: "rgba(242,228,212,.07)", tabOn: TURQ2,
      tabArt: `background: ${stripB} 0 0 / 14px 10px repeat-x, ${BRICK};`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} body, ${H} table { font-variant-numeric: tabular-nums; }
${H} ::selection { background: ${T(0.35)}; color: #FFFFFF; }
${livingCss(K, { see: { shell: "transparent", page: "rgba(6,16,31,.30)" }, tilt: false })}
${enterCss(K, { rise: 10, ms: 480, step: 40, ease: EASE })}
/* KPI cards rise diagonally from the top-left by grid position (two tiers of the same wave) */
${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${n}), ${H}[data-enter] [data-tour="health-cards"] > div:nth-child(${n}) { animation-delay: ${(n - 1) * 40}ms; }`).join("\n")}
canvas.pmo-living-app, canvas.pmo-living-hero, canvas.pmo-living-sidebar { animation: kzFade .6s ease-out backwards; }
${H}[data-enter-kind="tab"] [data-tour="hero"] > .pmo-scan { animation: none !important; }
@keyframes kzFade { from { opacity: 0; } }

/* ── sidebar: fired brick (drawn live on computers; the crisp brick under it is the fallback and the phone drawer) ── */
${H} [data-sidebar] { background: ${brick} 0 0 / 60px 18px, ${BRICK} !important; box-shadow: 1px 0 0 rgba(0,0,0,.6), 2px 0 0 rgba(217,164,65,.10) !important; border-right: 0 !important; }
${H} [data-sidebar] > [data-tour="brand"] { padding-bottom: 48px !important; border-bottom-color: rgba(0,0,0,.5) !important; }
${H} [data-sidebar] > [data-tour="brand"]::after, ${H} [data-sidebar] > [data-tour="brand"]::before {
  content: ""; position: absolute; left: 0; right: 0; bottom: 9px; height: 26px; pointer-events: none; background: ${tilesB} 0 0 / var(--kz-sw, 26px) 26px repeat-x; }
${H} [data-sidebar] > [data-tour="brand"]::after { box-shadow: 0 -3px 0 -2px ${OCHRE}99, 0 3px 0 -2px ${OCHRE}99; }
${H} [data-sidebar] > [data-tour="brand"]::before { z-index: 1; background: linear-gradient(100deg, transparent 42%, rgba(255,250,235,.55) 50%, transparent 58%) -80% 0 / 45% 100% no-repeat, ${tilesG} 0 0 / var(--kz-sw, 26px) 26px repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-sg, 13px))); animation: kzCourseGlint 13s ease-in-out 2s infinite; }
@keyframes kzCourseGlint { 0%, 82% { background-position: -80% 0, 0 0; } 100% { background-position: 180% 0, 0 0; } }
${H} [data-sidebar] [data-nav] { border-radius: 9px !important; position: relative; transition: background .2s ease, color .2s ease !important; }
${H} [data-sidebar] [data-nav] > div { border-radius: 7px !important; transition: box-shadow .35s ${EASE}, background .25s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: inset 0 0 0 1px ${T(0.55)}, 0 0 0 3px ${T(0.12)} !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"], ${H} [data-sidebar] > button[title$="sidebar"] { background: #2C1914 !important; border-color: rgba(242,228,212,.28) !important; color: ${SIDE_FG} !important; box-shadow: 0 0 0 3px rgba(20,8,4,.7) !important; }
${H} [data-tour="account-tools"] { border-top-color: rgba(0,0,0,.45) !important; box-shadow: inset 0 1px 0 rgba(242,228,212,.06); }
${H} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${TURQ2}, #1E8F8A) !important; color: ${ON} !important; box-shadow: 0 0 0 2px #1A0A05, 0 0 0 3px ${OCHRE}88 !important; font-weight: 700 !important; }
${H} [data-role-label] { color: #B4F3EE !important; background: ${T(0.12)} !important; border-color: transparent !important; box-shadow: inset 0 0 0 1px ${T(0.35)}; }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${TURQ} !important; color: ${ON} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${TURQ} !important; color: ${ON} !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: ${OCHRE} !important; opacity: 1 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${TURQ} !important; opacity: 1 !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(20,8,4,.55) !important; color: ${SIDE_SOFT} !important; }

/* ── top bar: cobalt-night glass (no blur over the living layer), an ochre hairline ── */
${H} [data-topbar] { border-bottom: 1px solid ${G(0.10)} !important; box-shadow: inset 0 -1px 0 rgba(0,0,0,.35), 0 1px 0 rgba(217,164,65,.08) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-tour="page-title"] { font-weight: 600 !important; letter-spacing: -0.01em !important; }

/* ── the dashboard header: one slim glazed course along its top edge (the fired panel framed in gilt, the unfired
   biscuit fading into the wall towards the ends), the figures on smoked glass below; a gilt hairline divides them ── */
${H} [data-tour="hero"] { border-color: ${G(0.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 40px -24px rgba(0,0,0,.9) !important; }
@media (min-width: 720px) {
  ${H} [data-tour="hero"] { padding-top: calc(var(--kz-S, 40px) + 36px) !important; padding-bottom: 30px !important; }
  ${H} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { position: relative; width: 1px !important; align-self: stretch !important; margin: 4px 0;
    background: linear-gradient(180deg, transparent, rgba(194,145,63,.75) 22%, #E9C27A 50%, rgba(194,145,63,.75) 78%, transparent) !important; overflow: visible; }
  /* a glint runs down the gilt now and then; a small gilt lozenge sits at its middle */
  ${H} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"]::after { content: ""; position: absolute; left: -1px; width: 3px; top: 0; bottom: 0; pointer-events: none; opacity: 0;
    background: radial-gradient(1.5px 26px at 50% 50%, #FFF6DC, rgba(255,230,170,.55) 45%, transparent); transform: translateY(-55%); animation: kzGiltRun 9s ease-in-out 3s infinite; will-change: transform, opacity; }
  ${H} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"]::before { content: ""; position: absolute; left: -4px; top: calc(50% - 4.5px); width: 9px; height: 9px; transform: rotate(45deg); pointer-events: none;
    background: linear-gradient(135deg, #F7DA95, #B98A3A 55%, #7E5A22); box-shadow: 0 0 0 1.5px #0A1428, 0 0 10px rgba(233,194,122,.45); }
  ${H} [data-tour="hero"] > .pmo-scan {
    background: linear-gradient(90deg, rgba(10,21,40,.94), rgba(10,21,40,.70) 16%, rgba(10,21,40,.42) 34%, rgba(10,21,40,.30) 45%, rgba(10,21,40,.30) 55%, rgba(10,21,40,.42) 66%, rgba(10,21,40,.70) 84%, rgba(10,21,40,.94)) 0 0 / 100% calc(var(--kz-S, 40px) + 10px) no-repeat,
      ${stripB} 0 var(--kz-S, 40px) / 14px 10px repeat-x, ${tilesB} 0 0 / var(--kz-S, 40px) var(--kz-S, 40px) repeat-x,
      linear-gradient(180deg, rgba(0,0,0,.50), transparent) 0 calc(var(--kz-S, 40px) + 10px) / 100% 14px no-repeat,
      radial-gradient(calc(var(--kz-hg, 0px) * 1.25 + 40px) 64px at 50% calc(var(--kz-S, 40px) + 10px), rgba(63,179,170,.11), transparent),
      radial-gradient(70% 140% at 50% 100%, #0E1D3A, #0A1528 70%, #08111F);
  }
  ${H} [data-tour="hero"] > .pmo-scan::before {
    background: ${GILT} 50% 0 / calc(var(--kz-hg, 0px) * 2) calc(var(--kz-S, 40px) + 10px) no-repeat,
      ${stripG} 0 var(--kz-S, 40px) / 14px 10px repeat-x, ${tilesG} 0 0 / var(--kz-S, 40px) var(--kz-S, 40px) repeat-x;
    clip-path: inset(0 calc(50% - var(--kz-hg, 0px)) calc(100% - var(--kz-S, 40px) - 10px) calc(50% - var(--kz-hg, 0px)));
  }
}
@keyframes kzGiltRun { 0%, 62% { transform: translateY(-55%); opacity: 0; } 68% { opacity: 1; } 94% { opacity: 1; } 100% { transform: translateY(55%); opacity: 0; } }
${H}[data-calm] [data-tour="hero"] > div[style^="width: 1px"]::after, ${H}[data-calm] [data-tour="hero"] > div[style^="width: 1px"]::before { animation: none; }
/* the light: a WebGL layer that only adds light (screen), so the crisp tiles under it are never resampled */
${H} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { mix-blend-mode: screen; }
${H} [data-tour="hero"] > div:not(.pmo-scan), ${H} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
${H} .pmo-verdict { font-weight: 600 !important; letter-spacing: -0.01em !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 32px !important; line-height: 1.08; } }
${H} .pmo-verdict::before { opacity: .22; inset: -10px -24px; }
/* the light lands on the figures at the end of the Kiln: one sweep each, in the same contrast class, then solid */
@keyframes kzSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${H}[data-kz-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${H}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${H}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 38%, #FFE7A8 46%, #FFFFFF 50%, #FFE7A8 54%, currentColor 62% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: kzSweep .4s ease-out both; }
${H}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${H}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: glass .62 on the text, a short frieze along the foot ── */
${H} [data-tour="projects-hero"] { background: linear-gradient(180deg, rgba(8,20,40,.62) calc(100% - 52px), rgba(8,20,40,.10) calc(100% - 50px)) !important; border-color: ${G(0.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.45), 0 14px 30px -20px rgba(0,0,0,.9) !important; padding-bottom: 62px !important; }
${PHDR} { background: linear-gradient(180deg, rgba(8,20,40,.66) calc(100% - 47px), rgba(8,20,40,.10) calc(100% - 45px)) !important; border-color: ${G(0.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.45), 0 14px 30px -20px rgba(0,0,0,.9) !important; padding-bottom: 58px !important; }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.01em !important; text-decoration: underline 2px ${OCHRE}; text-underline-offset: 7px; text-decoration-skip-ink: none; }
${H} [data-tour="detail-hero"] [style*="monospace"], ${H} [data-tour="detail-hero"] code { font-family: 'JetBrains Mono', monospace !important; }
/* their friezes: crisp drawn tiles, biscuit at the ends and glazed in the centre up to the approved share; a glint
   crosses them every 11 s and on arrival */
${H} [data-tour="projects-hero"]::before, ${PHDR}::before { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: ${tilesB} 0 0 / var(--kz-fw, var(--kz-fh, 42px)) 100% repeat-x; border-radius: 3px; opacity: 1 !important; inset: auto 12px 6px 12px;
  box-shadow: 0 0 0 1px rgba(0,0,0,.55), 0 -1px 0 ${OCHRE}55;
  -webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,.30), rgba(0,0,0,.62) 22%, #000 42%, #000 58%, rgba(0,0,0,.62) 78%, rgba(0,0,0,.30));
  mask-image: linear-gradient(90deg, rgba(0,0,0,.30), rgba(0,0,0,.62) 22%, #000 42%, #000 58%, rgba(0,0,0,.62) 78%, rgba(0,0,0,.30)); }
${H} [data-tour="projects-hero"]::after, ${PHDR}::after { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: linear-gradient(100deg, transparent 42%, rgba(255,255,255,.42) 50%, transparent 58%) -60% 0 / 40% 100% no-repeat, ${GILT} 50% 0 / calc(var(--kz-gw, 0px) * 2) 100% no-repeat, ${tilesG} 0 0 / var(--kz-fw, var(--kz-fh, 42px)) 100% repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-gw, calc(var(--kz-share, .3) * 50%)))); animation: kzFriezeGlint 8s ease-in-out infinite; border-radius: 3px; }
${PHDR} { --kz-fh: 38px; }
@keyframes kzFriezeGlint { 0%, 55% { background-position: -60% 0, 50% 0, 0 0; } 100% { background-position: 160% 0, 50% 0, 0 0; } }
${H}[data-enter] [data-tour="projects-hero"]::after, ${H}[data-enter] ${PHDR.slice(H.length + 1)}::after { animation: kzFriezeArrive 1.1s ease-out both; }
@keyframes kzFriezeArrive { from { background-position: -60% 0, 50% 0, 0 0; } to { background-position: 160% 0, 50% 0, 0 0; } }
${H}[data-calm] [data-tour="projects-hero"]::after, ${H}[data-calm] ${PHDR.slice(H.length + 1)}::after { animation: none; }

/* ── KPI cards: glazed cobalt plaques (the card and its figures stay flat; the glaze facet behind them tilts) ── */
${H} .pmo-page div:has(> .recharts-responsive-container) { margin-top: 4px; }
${KPI} { background: linear-gradient(180deg, ${RAISED}, ${SURF}) !important; transform: none !important; isolation: isolate; border-color: ${G(0.10)} !important;
  box-shadow: ${EDGE}, 0 0 0 1px rgba(0,0,0,.55), 0 10px 22px -16px rgba(0,0,0,.95) !important; transition: box-shadow .4s ease, border-color .4s ease !important; }
${KPI_B("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(130% 70% at 30% -10%, rgba(255,255,255,.09), transparent 55%), linear-gradient(180deg, #13284A, #0C1A33 70%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), inset 0 -1px 0 rgba(0,0,0,.4), inset 0 2px 0 0 ${OCHRE}AA;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; }
${KPI_B("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .3s ease;
  background: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,.10), transparent 70%), radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${T(0.06)}, transparent 70%); }
${KPI_B("[data-spot]::after")} { opacity: 1; }
${KPI_B("[data-kz-lp]")} { border-color: ${T(0.6)} !important; box-shadow: ${EDGE}, 0 0 0 3px ${T(0.16)}, 0 10px 22px -16px rgba(0,0,0,.95) !important; }
${H} [data-kpi] > div .pmo-cursor-light { display: none; }
${H} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${H} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: .9 !important; }
/* the dashboard gaps widen so the tile wall shows between the plaques (a card is never narrower than 140 px) */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 16px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
/* loose text in the gutters: a feathered halo of the page colour under every heading */
${H} .pmo-page h2, ${H} .pmo-page h3, ${H} [data-tour="page-title"] { text-shadow: 0 0 14px rgba(6,16,31,.95), 0 0 3px rgba(6,16,31,.9); }
/* small capitals labels keep a dark halo, so a passing glow (the assistant, a lamp) never thins them */
${H} .pmo-page div[style*="text-transform: uppercase"] { text-shadow: 0 0 3px rgba(6,16,31,.85), 0 0 1px rgba(6,16,31,.9); }
/* other cards are solid plates set in the wall */
${H} .pmo-page div[style*="background"]:has(> .recharts-responsive-container), ${H} [data-tour="projects-table"] { box-shadow: ${EDGE}, 0 0 0 1px rgba(0,0,0,.5), 0 10px 22px -16px rgba(0,0,0,.95) !important; transition: box-shadow .4s ease !important; }

/* ── tab strip: a turquoise glaze bar between ochre rules; it glides with a small overshoot, a glint crosses it ── */
${H} [data-tour="tab-strip"] { border-bottom-color: ${G(0.10)} !important; background: rgba(6,16,31,.82); border-radius: 10px 10px 0 0; }
${H} [data-tour="tab-strip"] > div:last-child { height: 4px !important; bottom: -2px !important; border-radius: 1px !important; overflow: hidden;
  background: linear-gradient(180deg, ${OCHRE} 0 1px, ${TURQ2} 1px, #1E9C96 3px, ${OCHRE} 3px) !important; box-shadow: 0 0 12px -2px ${T(0.7)} !important;
  transition: left .42s ${EASE}, width .42s ${EASE} !important; }
${H} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent); transform: translateX(-120%); }
${H}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child::after { animation: kzBarGlint .5s ease-out .38s; }
@keyframes kzBarGlint { from { transform: translateX(-120%); } to { transform: translateX(120%); } }
${H} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(6,16,31,.80); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }

/* ── tables: a header plate with a cream grout hairline; the hovered row takes a turquoise wash and an ochre edge ── */
${H} table thead th { background: #08142A !important; color: ${SOFT} !important; font-family: 'Readex Pro', 'Inter', sans-serif; font-weight: 600; font-size: 10.5px !important; letter-spacing: .08em !important; text-transform: uppercase;
  box-shadow: inset 0 -1px 0 ${G(0.22)} !important; border-bottom-color: transparent !important; }
${H} [data-tour="projects-thead"] > tr:first-child > th { padding-top: 10px !important; padding-bottom: 8px !important; line-height: 14px !important; height: 34px; box-sizing: border-box; }
${H} table tbody td { border-bottom-color: rgba(230,216,182,.05) !important; }
${H} table, ${H} [data-tour="projects-table"], ${H} [data-tour="projects-filters"] { background-color: ${SURF} !important; }
${H} table tbody tr > td { background-color: ${SURF}; }
${H} table tbody tr:hover > td { background: linear-gradient(90deg, ${T(0.10)}, ${T(0.03)} 60%), ${SURF} !important; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${OCHRE} !important; }
${H} table tbody td > span[aria-hidden="true"][style*="width: 96px"] { background: linear-gradient(90deg, transparent, ${SURF} 55%) !important; }
${H} table td [style*="monospace"] { font-family: 'JetBrains Mono', monospace !important; }

/* ── charts: bars rise like tiles being set, the line draws in, a bead glints on the last point ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${G(0.07)} !important; stroke-dasharray: 2 5 !important; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-color: ${TURQ}; stop-opacity: .32; }
${H} #pmoActualFill stop:last-child { stop-color: ${TURQ}; stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .12; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { filter: drop-shadow(0 0 3px rgba(60,203,196,.45)); }
${H} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: kzBar .48s ${EASE} .1s backwards; }
${Array.from({ length: 12 }, (_, i) => `${H} .recharts-bar-rectangle:nth-child(${i + 2}) { animation-delay: ${100 + (i + 1) * 30}ms; }`).join("\n")}
${H} .recharts-bar-rectangle path { stroke: rgba(230,216,182,.55); stroke-width: 1px; stroke-dasharray: 0 0; paint-order: stroke; }
@keyframes kzBar { from { transform: scaleY(0); } }
${H} .recharts-area, ${H} .recharts-line { animation: kzLine .9s ${EASE_OUT} .22s backwards; }
@keyframes kzLine { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
${H} .recharts-sector { stroke: ${PAGE} !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: ${T(0.06)} !important; }
${H} .recharts-tooltip-wrapper > div { background: ${FLOAT} !important; border: 1px solid ${OCHRE}88 !important; box-shadow: 0 18px 36px -18px rgba(0,0,0,.85) !important; }
${H} [role="tooltip"] { border: 1px solid ${OCHRE}66 !important; box-shadow: 0 24px 44px -22px rgba(0,0,0,.9) !important; }
${H} .kz-bead { fill: ${TURQ2}; stroke: #FFFFFF; stroke-width: 1.5px; pointer-events: none; transform-box: fill-box; transform-origin: center; animation: kzBead .9s ${EASE} both; }
@keyframes kzBead { 0% { transform: scale(0); } 55% { transform: scale(1.8); filter: drop-shadow(0 0 6px #fff); } 100% { transform: scale(1); } }

/* buttons press; the turquoise primary is magnetic */
${H} button:active { scale: .975; }
${H} .pmo-world button[style*="background: rgb(24, 80, 120)"] { background: ${TURQ} !important; color: ${ON} !important; }
${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
/* every KPI label stays whole (no clipped word at 1280-1440): a tighter label, a smaller badge, slimmer side padding */
${H} [data-kpi] > div { padding-left: 13px !important; padding-right: 12px !important; }
${H} [data-kpi] div[title][style*="line-clamp"] { font-size: 9.6px !important; letter-spacing: .035em !important; }
${H} [data-kpi] div:has(> div[title][style*="line-clamp"]) { gap: 7px !important; }
${H} [data-kpi] div:has(> div[title][style*="line-clamp"]) > div:first-child:not([title]) { width: 24px !important; height: 24px !important; }

/* ── every small mark readable: badges, row actions, pencils and fixed data colours, each set into the design ── */
${H} span[style*="background: rgb(255, 107, 107)"] { background: #C8323C !important; color: #FFFFFF !important; box-shadow: 0 0 0 1.5px rgba(6,16,31,.9) !important; }
${H} button[style*="background: rgb(60, 203, 196)"], ${H} button[style*="background: rgb(60, 203, 196)"] svg { color: ${ON} !important; }
${H} [data-kpi] button[aria-label^="Edit"], ${H} .pmo-near button[aria-label^="Edit hover text"] { opacity: 1 !important; color: ${MUTED} !important; }
${H} [data-kpi] button[aria-label^="Edit"]:hover, ${H} .pmo-near button[aria-label^="Edit hover text"]:hover { color: ${TURQ2} !important; }
${H} td div[style*="opacity: 0.4"]:has(> button[aria-label="Edit project"]) { opacity: 1 !important; }
${H} td button[aria-label="Edit project"] { color: ${MUTED} !important; }
${H} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${MUTED} !important; }
${H} tbody tr:hover button[aria-label="Delete project"] { color: #FF8A8A !important; }
${H} .past-dot[style*="min-width: 18px"] { animation: kzDot 2.6s ease-in-out infinite !important; opacity: 1 !important; background: ${OCHRE} !important; color: #1A1206 !important; }
@keyframes kzDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(217,164,65,.55); } 50% { box-shadow: 0 0 0 5px rgba(217,164,65,0); } }
${H} div[style*="color: rgb(74, 155, 224)"] { color: #8DC2F2 !important; }
${H} div[style*="color: rgb(34, 196, 168)"] { color: #5FE0C8 !important; }
${H} [data-tour="risk-header"] span[style*="color: rgb(229, 72, 77)"] { color: #FF8589 !important; }

/* ── phone tab bar: a strip of tiles along its top edge (glazed up to the approved share), a glint every 12 s ── */
${H} #pmo-bottom-tabs { background: ${BRICK} !important; border-top: 0 !important; box-shadow: 0 -8px 22px -14px rgba(0,0,0,.8) !important; }
${H} #pmo-bottom-tabs::before { background: ${stripB} 0 0 / 14px 10px repeat-x, ${brick} 0 10px / 60px 18px, ${BRICK}; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 10px; pointer-events: none; z-index: -1;
  background: linear-gradient(100deg, transparent 40%, rgba(255,255,255,.6) 50%, transparent 60%) -100% 0 / 50% 10px no-repeat, ${stripG} 0 0 / 14px 10px repeat-x;
  clip-path: inset(0 calc((1 - var(--kz-share, .3)) * 100%) 0 0); animation: kzTabGlint 12s ease-in-out infinite; }
@keyframes kzTabGlint { 0%, 78% { background-position: -100% 0, 0 0; } 100% { background-position: 250% 0, 0 0; } }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 2px !important; top: 15px !important; background: ${TURQ2} !important; box-shadow: 0 0 10px ${T(0.7)} !important; }

/* ── reduced motion: the still frame ── */
${H}[data-calm] #pmo-bottom-tabs::after { animation: none; }

/* ── phone: the top of the stacked header is a full-bleed frieze stage; the verdict sits on a plate below it ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-top: calc(var(--kz-S, 48px) + 46px) !important; background: #0A1428 !important; }
  ${H} [data-tour="hero"] > .pmo-scan {
    background: linear-gradient(90deg, rgba(10,20,40,.88), rgba(10,20,40,.45) 30%, rgba(10,20,40,.25) 50%, rgba(10,20,40,.45) 70%, rgba(10,20,40,.88)) 0 0 / 100% calc(20px + var(--kz-S, 48px)) no-repeat,
      ${stripB} 0 0 / 14px 10px repeat-x, ${tilesB} 0 10px / var(--kz-S, 48px) var(--kz-S, 48px) repeat-x, ${stripB} 0 calc(10px + var(--kz-S, 48px)) / 14px 10px repeat-x,
      linear-gradient(180deg, rgba(0,0,0,.55), transparent) 0 calc(20px + var(--kz-S, 48px)) / 100% 16px no-repeat, #0A1428; }
  ${H} [data-tour="hero"] > .pmo-scan::before {
    background: ${GILT} 50% 0 / calc(var(--kz-hg, 0px) * 2) calc(20px + var(--kz-S, 48px)) no-repeat, ${stripG} 0 0 / 14px 10px repeat-x, ${tilesG} 0 10px / var(--kz-S, 48px) var(--kz-S, 48px) repeat-x,
      ${stripG} 0 calc(10px + var(--kz-S, 48px)) / 14px 10px repeat-x;
    clip-path: inset(0 calc(50% - var(--kz-hg, 0px)) calc(100% - 20px - var(--kz-S, 48px)) calc(50% - var(--kz-hg, 0px))); }
  /* the light layer covers the course and the upper glass only (verdict, CPI, SPI): half the pixels to blend */
  ${H} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { height: calc(var(--kz-S, 48px) + 330px) !important; bottom: auto !important; }
  ${H} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(10,20,40,.80); border-radius: 12px; padding: 10px 12px; margin: -6px -4px 0; }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-sidebar] { background: ${brick} 0 0 / 60px 18px, ${BRICK} !important; }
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

// ── the living part ─────────────────────────────────────────────────────────────────────────────────────────────────
function start(calm) {
  const html = document.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const phone = coarse || innerWidth < 720;
  const sim = !!window.__PMO_SIM__;
  const now = () => performance.now();
  const T0 = now();
  const MKEY = "pmo-v2-moment-kashi";
  const EDGE_SEL = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, .pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]';

  // ── the fired share: approved / total projects (pmo:portfolio, window.__PMO_PORTFOLIO__, else the Approved card) ──
  const SH = { v: .3, t: .3, at: now() };
  const GE = { S: 40, nc: 29, now: 0 };
  try { const s = parseFloat(sessionStorage.getItem("pmo-kashi-share")); if (s >= 0 && s <= 1) SH.v = SH.t = s; } catch {}
  const setShare = (s) => { if (!(s >= 0 && s <= 1)) return; SH.t = s; if (calm) SH.v = s; try { sessionStorage.setItem("pmo-kashi-share", String(s)); } catch {}
    html.style.setProperty("--kz-share", s.toFixed(3)); };
  const fromObj = (d) => { if (!d) return; if (d.totalCount > 0 && d.approvedCount >= 0) setShare(d.approvedCount / d.totalCount); else if (d.approvedShare >= 0) setShare(d.approvedShare); };
  addEventListener("pmo:portfolio", (e) => fromObj(e.detail));
  fromObj(window.__PMO_PORTFOLIO__);
  const readCard = () => { if (document.hidden) return; const c = document.querySelector('[data-kpi="approved"]'); if (!c) return;
    const m = /(\d+)\s+of\s+(\d+)/.exec(c.textContent || ""); if (m && +m[2] > 0) setShare(+m[1] / +m[2]); };
  html.style.setProperty("--kz-share", SH.t.toFixed(3));
  if (!window.__PMO_PORTFOLIO__) { readCard(); setInterval(readCard, 1500); }
  // the CSS friezes (Projects strip, project header) glaze a whole, odd number of tiles about their centre
  // the CSS friezes (Projects strip, project header, sidebar course): a whole number of tiles across, the glazed run a
  // centred block of whole tiles (its count has the parity of the row, so it starts and ends on a joint)
  const fit = () => { if (document.hidden) return;
    for (const [sel, h, pad, wp, gp] of [['[data-tour="projects-hero"]', 42, 24, "--kz-fw", "--kz-gw"], ['div:has(> [data-tour="detail-hero"])', 38, 24, "--kz-fw", "--kz-gw"], ['[data-sidebar] > [data-tour="brand"]', 26, 0, "--kz-sw", "--kz-sg"]]) {
      const el = document.querySelector(sel); if (!el) continue; const w = el.clientWidth - pad; if (w <= 0) continue;
      const nc = Math.max(1, Math.round(w / h)), tw = w / nc, want = SH.t * nc;
      let n = SH.t <= 0 ? 0 : Math.round(want); if ((nc - n) % 2) n += want > n ? 1 : -1; n = Math.max(SH.t > 0 ? 2 - nc % 2 : 0, Math.min(nc, n));
      const fw = tw.toFixed(2) + "px", gw = (n * tw / 2).toFixed(2) + "px";
      if (el.style.getPropertyValue(wp) !== fw) el.style.setProperty(wp, fw);
      if (el.style.getPropertyValue(gp) !== gw) el.style.setProperty(gp, gw); } };
  fit(); setInterval(fit, 1000);

  // ── state ──
  const S = {
    stamp: -1, t: 0, hand: 0, handApp: 0, near: 0, sideR: 0, ptr: { x: innerWidth * .62, y: 180, at: -1e9, in: false }, pres: 0, real: 0,
    hist: [], tr: Array.from({ length: 8 }, () => [0, 0, 0, 0]), light: [innerWidth * .62, 180, 0],
    region: null, regionAt: -1e9, wave: [0, 0, 9, 0], waveT0: -1e9, waveSide: false, touch: null, scrollY: 0,
    edgeAt: 0, edge: "", edgeList: -1e9, edgeEls: [],
    kiln: { state: "done", t0: 0, base: 0, k: 1, swept: false, sweptAt: 0, lastTxt: "", lastChange: 0, at: 0, seenAt: 0 }, geoAt: 0,
  };
  let seen = false; try { seen = !!sessionStorage.getItem(MKEY); } catch {}
  if (!seen && !calm && !sim) S.kiln.state = "wait";

  if (!coarse) {
    addEventListener("pointermove", (e) => { S.ptr.x = e.clientX; S.ptr.y = e.clientY; S.ptr.at = now(); S.ptr.in = true; }, { passive: true });
    addEventListener("pointerout", (e) => { if (!e.relatedTarget) S.ptr.in = false; }, { passive: true });
    addEventListener("blur", () => { S.ptr.in = false; }, { passive: true });
  }

  // the region the idle light wanders through: the dashboard header, else the Projects strip / project header
  const regionRect = (n) => {
    if (n - S.regionAt < 400) return S.region; S.regionAt = n;
    const el = document.querySelector('[data-tour="hero"]') || document.querySelector('[data-tour="projects-hero"]') || document.querySelector('div:has(> [data-tour="detail-hero"])');
    const r = el ? el.getBoundingClientRect() : null;
    const sbe = document.querySelector("[data-sidebar]"); S.sideR = sbe && innerWidth >= 720 ? sbe.getBoundingClientRect().right : 0;
    S.region = r && r.width && r.bottom > 0 && r.top < innerHeight ? { l: r.left, t: r.top, w: r.width, h: r.height, hero: el.getAttribute("data-tour") === "hero" } : null;
    return S.region;
  };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function step() {
    const n = now(); if (n - S.stamp < 4) return; const dt = S.stamp < 0 ? 0 : Math.min(.05, (n - S.stamp) / 1000); S.stamp = n;
    S.t = calm ? 18 : (n - T0) / 1000;
    // fired share eases over ~4 s
    SH.v += (SH.t - SH.v) * (1 - Math.exp(-dt * 1.1));
    // the light source: the real pointer, and when it rests (or on phones) a light that wanders the header
    const r = regionRect(n);
    let ax = innerWidth * .62, ay = -400, az = 0;
    if (r) {
      if (phone) {
        const sy = S.scrollY;
        ax = r.l + r.w * (.5 + .44 * Math.sin(sy * .0065 + S.t * .30)); ay = r.t + (r.hero ? 10 + GE.S * (.5 + .6 * Math.sin(S.t * .21)) : r.h - 22); az = .85;
      } else {
        const tt = S.t;
        ax = r.l + r.w * (.5 + .42 * Math.sin(tt * 6.2832 / 56)); ay = r.t + (r.hero ? r.h * (.44 + .38 * Math.sin(tt * 6.2832 / 17.3)) : r.h - 24); az = .8;
      }
    }
    let tk = 0;
    if (S.touch) { const a = (n - S.touch.t) / 600; if (a >= 1) S.touch = null; else { const k = 1 - a * a; tk = k; ax += (S.touch.x - ax) * k; ay += (S.touch.y - ay) * k; az = Math.max(az, k); } }
    const idle = (n - S.ptr.at) / 1000;
    const wantReal = !phone && S.ptr.in ? 1 - sm(2.5, 3.8, idle) : 0;
    S.real += (wantReal - S.real) * (1 - Math.exp(-dt * 5));
    const k = S.real;
    // the tiles of the header (and the sidebar course) turn only for a hand that is on or near them; the hall for any
    let near = 0;
    if (!phone && S.ptr.in) {
      const sb = !!(S.sideR && S.ptr.x < S.sideR);
      if (sb) near = 1; else if (r) { const dx = Math.max(r.l - S.ptr.x, 0, S.ptr.x - r.l - r.w), dy = Math.max(r.t - S.ptr.y, 0, S.ptr.y - r.t - r.h); near = Math.max(0, 1 - Math.hypot(dx, dy) / 90); }
    }
    S.near += (near - S.near) * (1 - Math.exp(-dt * 6));
    S.hand = calm ? 0 : Math.max(k * S.near, tk);
    S.handApp = calm ? 0 : Math.max(k, tk);
    let lx = ax + (S.ptr.x - ax) * k, ly = ay + (S.ptr.y - ay) * k; const lz = az + (1 - az) * k;
    // the still frame: the light rests at the upper right of the glazed run
    if (calm && r && r.hero) { lx = r.l + r.w * (.5 + SH.v * .5) - 40; ly = r.t + 24; }
    S.pres += ((r || k > .05 || S.touch ? lz : 0) - S.pres) * (1 - Math.exp(-dt * 4));
    S.light[0] = lx; S.light[1] = ly; S.light[2] = calm ? .55 : S.pres;
    // the trail: positions sampled every frame, read back at 0, 40, 80 … 600 ms ago
    const h = S.hist; h.push(n, lx, ly); while (h.length > 3 && n - h[0] > 720) h.splice(0, 3);
    let j = h.length - 3;
    for (let i = 0; i < 16; i++) {
      const at = n - i * 40;
      while (j > 0 && h[j] > at) j -= 3;
      let x, y; if (h[j] <= at && j + 3 < h.length) { const t0 = h[j], t1 = h[j + 3], f = t1 > t0 ? (at - t0) / (t1 - t0) : 0; x = h[j + 1] + (h[j + 4] - h[j + 1]) * f; y = h[j + 2] + (h[j + 5] - h[j + 2]) * f; }
      else { x = h[j + 1]; y = h[j + 2]; }
      const v = S.tr[i >> 1], o = (i & 1) * 2; v[o] = calm ? lx : x; v[o + 1] = calm ? ly : y;
    }
    // the page-change wave; at rest, every 9 s a softer wave of turning tiles rolls along the friezes from one end
    if (!calm && r && r.hero && S.real < .1 && n - S.waveT0 > 11000) {
      S.waveSide = !S.waveSide; S.wave[0] = S.waveSide ? r.l - 30 : r.l + r.w + 30; S.wave[1] = r.t + 26; S.wave[3] = 0; S.waveT0 = n; }
    S.wave[2] = Math.min(9, (n - S.waveT0) / 1000);
    kiln(n);
    if (S.kiln.state === "run" || n - S.geoAt > 240) { S.geoAt = n; geo(); }
    // the lit side of every card follows the light (computers; 2 Hz, eased by CSS). Set on the cards themselves, never
    // on html: a custom property on the root restyles the whole document.
    if (!phone && n - S.edgeAt > 500) { S.edgeAt = n;
      const q = (v) => (Math.round(v * 2) / 2).toFixed(1);
      const ex = Math.max(-1, Math.min(1, (lx - innerWidth / 2) / (innerWidth / 2))), ey = Math.max(-1, Math.min(1, (ly - innerHeight / 2) / (innerHeight / 2)));
      const lxv = q(-ex), lyv = q(-ey * .8 + .4), v = lxv + "," + lyv;
      if (v !== S.edge || n - S.edgeList > 3000) {
        if (n - S.edgeList > 3000) { S.edgeList = n; S.edgeEls = [...document.querySelectorAll(EDGE_SEL)]; }
        S.edge = v; for (const el of S.edgeEls) { el.style.setProperty("--kz-lx", lxv); el.style.setProperty("--kz-ly", lyv); } } }
  }

  // ── the Kiln: the glaze spreads from the centre tile by tile up to the approved share, the light lands on the figures ──
  const kt = (n) => S.kiln.base + (n - S.kiln.t0) / 1000 * S.kiln.k;
  let kraf = 0;
  const kloop = () => { kraf = 0; if (S.kiln.state !== "run" || document.hidden) return; step(); kraf = requestAnimationFrame(kloop); };
  function kiln(n) {
    const M = S.kiln;
    if (M.state === "done") return;
    if (M.state === "wait") {
      if (n - M.at < 200) return; M.at = n;
      const h = document.querySelector('[data-tour="hero"]'); if (!h) return;
      const r = h.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) { M.seenAt = 0; return; }
      if (!M.seenAt) M.seenAt = n;
      // starts once the light is ready (or after 1.2 s without it: the tiles are CSS, the kiln needs no WebGL)
      if (html.getAttribute("data-living-hero") !== "gl" && n - M.seenAt < 1200) return;
      M.state = "run"; M.t0 = n; M.k = 1; M.base = 0; M.lastChange = n;
      const fast = () => { if (M.state !== "run") return; const tm = kt(now()); M.base = tm; M.t0 = now(); M.k = Math.max(1, (3 - tm) / .3); };
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((e) => addEventListener(e, fast, { passive: true, once: true }));
      if (!kraf) kraf = requestAnimationFrame(kloop);
      return;
    }
    const tm = kt(n);
    const tot = document.querySelector('[data-tour="hero-total"] > div:nth-child(2)');
    const txt = tot ? tot.textContent : "";
    if (txt !== M.lastTxt) { M.lastTxt = txt; M.lastChange = n; }
    const counted = n - M.lastChange > 180 || M.k > 1;
    if (!M.swept && ((tm >= 2.0 && counted) || tm >= 2.4)) {
      M.swept = true; M.sweptAt = tm; html.setAttribute("data-kz-sweep", ""); setTimeout(() => html.removeAttribute("data-kz-sweep"), 900);
    }
    if (tm >= 3 && M.swept) { M.state = "done"; try { sessionStorage.setItem(MKEY, "1"); } catch {} }
  }
  const kilnU = () => [S.kiln.state === "done" ? 99 : S.kiln.state === "wait" ? -1 : kt(now()), 0, 0, 0];

  // ── the friezes' geometry: a whole number of tiles across, the glazed run centred on whole tiles ──
  function geo() {
    const el = document.querySelector('[data-tour="hero"]'); if (!el) return;
    const w = el.clientWidth; if (!w) return;
    const ph = innerWidth < 720, nc = ph ? 7 : Math.max(6, Math.round(w / 40)), sz = w / nc;
    const want = SH.v * nc;
    let nT = SH.v <= 0.001 ? 0 : Math.round(want);
    if ((nc - nT) % 2) nT += want > nT ? 1 : -1;
    nT = Math.max(SH.v > 0.001 ? 2 - nc % 2 : 0, Math.min(nc, nT));
    let nNow = nT;
    const M = S.kiln;
    if (M.state === "wait") nNow = 0;
    else if (M.state === "run") { const hMax = kt(now()) / 1.9 * nc / 2; nNow = Math.min(nT, nc % 2 ? 2 * Math.floor(hMax) + 1 : 2 * Math.floor(hMax + .5)); }
    GE.S = sz; GE.nc = nc; GE.now = nNow;
    const sv = sz.toFixed(2) + "px", hv = (nNow * sz / 2).toFixed(2) + "px";
    if (el._kzS !== sv) { el._kzS = sv; el.style.setProperty("--kz-S", sv); }
    if (el._kzH !== hv) { el._kzH = hv; el.style.setProperty("--kz-hg", hv); }
  }
  setInterval(() => { if (!document.hidden) step(); }, 250);
  addEventListener("resize", () => { S.geoAt = 0; }, { passive: true });

  const org = (get) => () => { const hd = get(), c = hd && hd.canvas, r = c && c._hr; return r ? [r.left, r.top] : [0, 0]; };
  // u_light is read first each frame: it advances the shared state once per frame for every layer
  const shared = (get, isApp) => {
    const u = { u_light: () => { step(); return S.light; }, u_org: org(get), u_eye: () => [innerWidth * .55, innerHeight * .42], u_ph: () => [(S.t / 40) % 1, (S.t / 90) % 1], u_share: () => SH.v,
      u_wave: () => S.wave, u_still: calm ? 1 : 0, u_hand: () => (isApp ? S.handApp : S.hand) };
    for (let i = 0; i < 8; i++) u["u_t" + i] = () => S.tr[i];
    return u;
  };

  let app = null, hero = null, side = null;
  // ── the hall ──
  const SEL = (n) => `[data-tour="kpi-strip"] > div:nth-child(${n}) > div, [data-tour="health-cards"] > div:nth-child(${n}) > div`;
  const rects = { u_side: "[data-sidebar]" };
  for (let i = 0; i < 7; i++) rects["u_c" + i] = SEL(i + 1);
  rects.u_c7 = '[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  rects.u_c8 = '.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]';
  rects.u_c9 = ".pmo-page .pmo-reveal > div";
  rects.u_c10 = ".pmo-page .pmo-reveal + .pmo-reveal > div";
  rects.u_c11 = '.pmo-page .pmo-card-in, [data-tour="projects-filters"]';
  app = layer({ where: "app", name: "app", fragment: APP(phone), uniforms: { ...shared(() => app, true), u_desk: phone ? 0 : 1 }, rects, fallback: "#06101F",
    still: 18, scale: phone ? .4 : .5, budget: phone ? 220000 : 700000 });

  // ── the dashboard header ──
  hero = layer({ where: "hero", name: "hero", fragment: HERO(phone), uniforms: { ...shared(() => hero), u_kiln: kilnU, u_g: () => [GE.S, GE.nc, GE.now] },
    still: 18, scale: 1, alpha: false });

  // ── the sidebar (computers) ──
  if (!phone) side = layer({ where: "sidebar", name: "sidebar", fragment: SIDE, uniforms: { ...shared(() => side) }, alpha: false,
    still: 18, scale: "device", fps: 30,
    rects: { u_navr: "[data-sidebar] > nav", u_last: "[data-sidebar] > nav > div:last-child",
      u_act: '[data-sidebar] [data-nav][aria-current="page"]' } });

  if (calm) return;
  chartLife();

  // a page change: a glint wave leaves the active navigation item, runs through the sidebar tiles, then the friezes
  new MutationObserver((list) => {
    for (const m of list) if (m.target.getAttribute && m.target.getAttribute("aria-current") === "page" && m.target.hasAttribute("data-nav")) {
      const r = m.target.getBoundingClientRect(); if (!r.width && !phone) continue;
      S.wave[0] = r.width ? r.left + 37 : 40; S.wave[1] = r.width ? r.top + r.height / 2 : 60; S.wave[3] = 1; S.waveT0 = now(); break;
    }
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });

  if (phone) {
    // the drawer: pause the hall while it is open
    let open = false; setInterval(() => { const sb = document.querySelector("[data-sidebar]"); if (!sb || innerWidth >= 720) return;
      const r = sb.getBoundingClientRect(), o = r.right > 40 && r.left > -20; if (o === open) return; open = o; o ? app.pause() : app.resume(); }, 400);
    // scroll drives the light along the frieze; a touch turns the nearby tiles toward the finger (600 ms)
    document.addEventListener("scroll", (e) => { const el = e.target && e.target.nodeType === 1 ? e.target : document.scrollingElement; if (el) S.scrollY = el.scrollTop; }, { passive: true, capture: true });
    addEventListener("touchstart", (e) => { const t = e.touches && e.touches[0]; if (t) S.touch = { x: t.clientX, y: t.clientY, t: now() }; }, { passive: true });
    // a long-press on a card: a rim glint
    const CARD_SEL = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
    let lpT = 0, lpEl = null;
    addEventListener("touchstart", (e) => { const c = e.target && e.target.closest && e.target.closest(CARD_SEL); clearTimeout(lpT); if (!c) return;
      lpT = setTimeout(() => { lpEl = c; c.setAttribute("data-kz-lp", ""); }, 450); }, { passive: true });
    const endLp = () => { clearTimeout(lpT); if (lpEl) { const el = lpEl; lpEl = null; setTimeout(() => el.removeAttribute("data-kz-lp"), 600); } };
    addEventListener("touchend", endLp, { passive: true }); addEventListener("touchcancel", endLp, { passive: true });
    addEventListener("touchmove", () => clearTimeout(lpT), { passive: true });
  }
}

// Alive data: when a line's data lands, a turquoise bead glints once on its last point; every 14 s a glint glides
// along the cumulative line. Paths are read once per chart, never per frame.
function chartLife() {
  const NS = "http://www.w3.org/2000/svg", seen = new WeakSet();
  const curves = () => document.querySelectorAll(".recharts-area-curve, .recharts-line-curve");
  const visible = (p) => { const r = p.getBoundingClientRect(); return r.width > 40 && r.bottom > 0 && r.top < innerHeight; };
  const bead = (path) => {
    if (path.getAttribute("stroke-dasharray")) return;
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len) return;
    const pt = path.getPointAtLength(len), c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.setAttribute("r", "4"); c.setAttribute("class", "kz-bead");
    path.parentNode.appendChild(c);
  };
  const pass = (path) => {
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len || len < 80) return;
    const o = path.cloneNode(false); o.removeAttribute("class"); o.setAttribute("fill", "none"); o.setAttribute("stroke", "#E9FFFD");
    o.setAttribute("stroke-width", "3"); o.setAttribute("stroke-linecap", "round"); o.style.pointerEvents = "none";
    o.style.filter = "drop-shadow(0 0 5px rgba(94,216,210,.95))"; o.setAttribute("stroke-dasharray", `70 ${len + 100}`);
    path.parentNode.appendChild(o);
    const a = o.animate([{ strokeDashoffset: 70 }, { strokeDashoffset: -len }], { duration: 2000, easing: "cubic-bezier(.45,0,.25,1)" });
    a.onfinish = () => o.remove();
  };
  setInterval(() => {
    if (document.hidden) return;
    curves().forEach((p) => { if (seen.has(p) || !visible(p)) return; seen.add(p); setTimeout(() => bead(p), 1150); });
  }, 1000);
  setInterval(() => {
    if (document.hidden) return;
    const solid = [...curves()].filter((p) => !p.getAttribute("stroke-dasharray") && visible(p));
    if (solid[0]) pass(solid[0]);
  }, 14000);
}
