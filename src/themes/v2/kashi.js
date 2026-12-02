// Kashi (Version 2.0, preview only). KINETIC TILES: Lahore's own glazed tilework, the cuerda-seca floral panels of
// Wazir Khan and the Lahore Fort set in fired brick, rendered as a living wall. Every tile is a physical glazed facet:
// its glaze domes up between the dark manganese lines, it reflects a courtyard window and a lamp, and its whole face
// tilts toward the pointer. The pointer it turns to is a past position chosen by distance (a tile d cells away reads
// where the pointer was d x 40 ms ago), so a wave of glints rolls outward across the wall like a kinetic facade, with
// no per-tile state. The fired (glazed) share of the panels is the share of projects approved; the rest stay as
// handsome matte biscuit terracotta. Motifs are generic Lahore cartouches only (rosette, cypress-and-vase, leaf
// scroll, border tile): no calligraphy, no arches, no religious imagery. Framed as the city's craft heritage.
//
// Three WebGL layers on the shared living engine (living.js):
//  - hero:    the dashboard header. Glazed friezes along its top and bottom edges at full strength, one rosette
//             cartouche in the divider column, and the same wall behind a pane of smoked glass under the figures
//             (art = 0 under every figure). On phones: the top of the stacked header is a full-bleed two-row frieze.
//  - sidebar: (computers) Lahori brick laid in thin courses, a raking lamp that follows the hand, a glazed frieze band
//             under the crest and a tile dado in any free wall below the navigation.
//  - app:     the hall behind everything: a midnight cobalt tile wall in the gutters (kept dark for AA), every card set
//             into it with a grout channel, a contact shadow and a rim on the lit side, and short friezes along the
//             Projects strip and the project header.
// Engine gaps filled here (living.js has no world mode, textures, trail arrays, moment clock or data feed): the static
// crazing texture is baked once and bound through each layer's own context; the 16-sample pointer trail is passed as
// eight vec4 uniforms; the Kiln moment, the page-change glint wave, the fired share (from a pmo:portfolio event,
// window.__PMO_PORTFOLIO__, else the Approved projects card's "N of M") and the phone scroll light live in this file.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, svg, font, alive, layer, livingCss, enterCss, GLSL } from "./kit2.js";

// ── shared GLSL: trail, motifs, the glazed tile ─────────────────────────────────────────────────────────────────────
const TR_DECL = Array.from({ length: 8 }, (_, i) => `uniform vec4 u_t${i};`).join("");
// where the pointer was d samples (40 ms each) ago, linear between samples
const TR_FN = "vec2 trail(float d){ d = clamp(d, 0., 15.); vec2 s = vec2(0.);" +
  Array.from({ length: 16 }, (_, i) => `s += u_t${i >> 1}.${i & 1 ? "zw" : "xy"} * max(0., 1. - abs(d - ${i}.));`).join("") + " return s; }";

// Every crisp edge (the manganese lines, the tile edge, the grout) is anti-aliased analytically over one device pixel
// (aa = 1 / half-tile in device px), so the art stays razor-sharp at any scale the engine renders it.
const TILE = `
uniform sampler2D u_craze; uniform float u_ok;
uniform vec2 u_org; uniform vec2 u_eye; uniform vec3 u_light; uniform vec2 u_ph; uniform float u_share;
uniform vec4 u_wave; uniform float u_still; uniform float u_hand;
${TR_DECL}
${TR_FN}
vec2 css(vec2 p){ return vec2(p.x / u_dpr, (u_res.y - p.y) / u_dpr) + u_org; }
float L_, C_, WK_ = 0., MV_ = 0.; vec2 TP_ = vec2(-9999.), DIR_ = vec2(1., 0.);
void sh(float d, float c){ L_ = min(L_, abs(d)); if (d < 0.) C_ = c; }
float sdE(vec2 p, vec2 ab){ return (length(p / ab) - 1.) * min(ab.x, ab.y); }
float sdRB(vec2 p, vec2 b, float r){ return sdBox(p, b - r) - r; }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
float sdVes(vec2 p, float r, float d){ p = abs(p); float b = sqrt(r * r - d * d);
  return ((p.y - b) * d > p.x * b) ? length(p - vec2(0., b)) : length(p - vec2(-d, 0.)) - r; }
// each motif has its own ground: rosettes on lapis, cypresses on tin cream, scrolls on saffron, borders on turquoise
float groundOf(float id){ return id < .5 ? 1. : id < 1.5 ? 5. : id < 2.5 ? 3. : 2.; }
// q: tile space, -1..1, y up. Colour classes: 1 lapis, 2 turquoise, 3 saffron, 4 leaf green, 5 tin cream.
void motif(vec2 q, float id){
  L_ = 9.; C_ = groundOf(id);
  if (id < .5) {
    // rosette on lapis: a cream ring, eight turquoise petals with small cream petals between, a saffron heart
    float r = length(q);
    sh(abs(r - .66) - .045, 5.);
    float a = atan(q.y, q.x), sec = .7853982;
    vec2 pr = rot(floor(a / sec + .5) * sec) * q;
    sh(sdE(pr - vec2(.39, 0.), vec2(.19, .095)), 2.);
    vec2 pr2 = rot((floor(a / sec) + .5) * sec) * q;
    sh(sdE(pr2 - vec2(.43, 0.), vec2(.09, .045)), 5.);
    sh(r - .17, 3.);
    sh(r - .065, 4.);
  } else if (id < 1.5) {
    // cypress and vase in a cartouche: a tall cypress rising from a vase, two flowering stems curving out of its mouth
    // to pointed tulips in the upper corners (no round dots beside the tree: two dots over a vase read as a face)
    sh(abs(sdRB(q, vec2(.80, .84), .30)) - .032, 1.);
    vec2 m = vec2(abs(q.x), q.y);
    sh(sdSeg(m, vec2(.10, -.20), vec2(.30, .02)) - .020, 4.);
    sh(sdSeg(m, vec2(.30, .02), vec2(.44, .30)) - .020, 4.);
    sh(sdE(rot(-.95) * (m - vec2(.30, -.13)), vec2(.13, .05)), 2.);
    sh(sdE(rot(.35) * (m - vec2(.47, .07)), vec2(.11, .042)), 2.);
    sh(sdVes(rot(-.42) * (m - vec2(.50, .44)), .20, .13), 1.);
    sh(sdVes(rot(-.42) * (m - vec2(.50, .44)), .11, .075), 3.);
    sh(sdE(q - vec2(0., -.52), vec2(.25, .19)), 3.);
    sh(sdBox(q - vec2(0., -.27), vec2(.075, .07)), 3.);
    sh(sdBox(q - vec2(0., -.185), vec2(.15, .028)), 1.);
    sh(sdVes(q - vec2(0., .30), .66, .53), 4.);
    sh(sdBox(q - vec2(0., .28), vec2(.014, .30)), 2.);
  } else if (id < 2.5) {
    // leaf scroll: a vine with turquoise leaves and lapis blossoms
    float k = 3.7699, yv = .27 * sin(k * q.x), sl = .27 * k * cos(k * q.x);
    sh((abs(q.y - yv) - .03) / sqrt(1. + sl * sl), 4.);
    vec2 l1 = q - vec2(-.42, .18); sh(sdE(rot(-.9) * l1, vec2(.15, .065)), 2.);
    vec2 l2 = q - vec2(.42, -.18); sh(sdE(rot(-.9) * l2, vec2(.15, .065)), 2.);
    vec2 l3 = q - vec2(0., .10); sh(sdE(rot(.7) * l3, vec2(.12, .05)), 2.);
    sh(length(q - vec2(-.42, -.30)) - .11, 1.); sh(length(q - vec2(-.42, -.30)) - .045, 5.);
    sh(length(q - vec2(.42, .30)) - .11, 1.); sh(length(q - vec2(.42, .30)) - .045, 5.);
  } else {
    // border tile on turquoise: a lapis band, a cream lozenge, a saffron heart
    sh(abs(sdRB(q, vec2(.66), .12)) - .07, 1.);
    vec2 d = rot(.7853982) * q;
    sh(sdBox(d, vec2(.31)), 5.);
    sh(sdBox(d, vec2(.17)), 1.);
    sh(length(q) - .09, 3.);
  }
  // shared on every tile, so neighbours always complete them: a four-petal flower at each corner, a lapis half-dot at
  // each edge midpoint
  vec2 p = abs(q) - 1.;
  sh(sdE(rot(3.926991) * p - vec2(.25, 0.), vec2(.17, .085)), 4.);
  sh(length(p) - .11, 3.);
  sh(min(length(vec2(abs(q.x) - 1., q.y)), length(vec2(q.x, abs(q.y) - 1.))) - .075, 2.);
}
// the glaze of each colour where it lies thick (the domed middle of a field) and where it thins against the line
void glazePair(float c, out vec3 thick, out vec3 thin){
  if (c < 1.5)      { thick = vec3(.050, .105, .400); thin = vec3(.185, .310, .690); }   // lapis cobalt
  else if (c < 2.5) { thick = vec3(.030, .370, .385); thin = vec3(.280, .680, .640); }   // turquoise
  else if (c < 3.5) { thick = vec3(.600, .360, .085); thin = vec3(.870, .690, .370); }   // saffron
  else if (c < 4.5) { thick = vec3(.120, .300, .150); thin = vec3(.360, .540, .300); }   // leaf green
  else              { thick = vec3(.840, .790, .670); thin = vec3(.955, .925, .845); }   // tin cream
}
vec3 glazeMid(float c){ vec3 a, b; glazePair(c, a, b); return mix(a, b, .45); }

// the face tilt toward the trail: a tile d cells from the live pointer turns to where it was d x 40 ms ago, with a
// little overshoot (a further 120 ms back, extrapolated). Only the hand tilts the tiles (u_hand); at rest the wall is
// still and only the light moves across it.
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
// the glint wave. Page change (u_wave.w = 1): a front leaves the active item and travels one 52 px cell per 40 ms,
// turning every tile to the lamp. At rest (w = 0): a single gleam walks the frieze, one cell per 150 ms, catching each
// glazed face in turn without turning it (only light moves at rest).
float wSpd(){ return u_wave.w > .5 ? .040 : .150; }
float wDur(){ return u_wave.w > .5 ? 2.4 : 6.6; }
float waveAt(vec2 cc){
  if (u_wave.z > wDur() || u_wave.w < .5) return 0.;
  float dg = (abs(cc.x - u_wave.x) + abs(cc.y - u_wave.y)) / 52.;
  float f = u_wave.z / .040;
  return exp(-(dg - f) * (dg - f) / 1.6) * (1. - smoothstep(1.6, 2.4, u_wave.z));
}
// glaze dome profile: the glaze rises from the manganese line in a meniscus and is flat on top
float dome(float L, float w){ float x = clamp((L - w) / .22, 0., 1.); return x * (2. - x); }
// one glazed (or biscuit) tile. pc: pixel (viewport css), cc: tile centre, S: tile size (css), id: motif, ga: glaze
// 0 biscuit .. 1 glazed, fl: flash, full: 1 = glaze dome normals (3 motif evaluations), 0 = flat (1 evaluation)
vec3 tile(vec2 pc, vec2 cc, float S, float id, float ga, float fl, float full, float hv){
  float hS = S * .5 * u_dpr, aa = 1. / hS;
  vec2 q0 = (pc - cc) / (S * .5) * vec2(1., -1.);
  float w = max(.017, .80 / hS);                       // half width of the manganese line (>= 0.8 device px)
  float g = max(.034, 1.15 / hS);                      // grout half width
  vec2 tl = tiltAt(cc, S) + (vec2(h21(cc * .37), h21(cc * .71 + 3.)) - .5) * .030;
  float wv = waveAt(cc);
  float gw = clamp(max(WK_, wv), 0., 1.);
  tl = mix(tl, glintN(cc), gw * .6);
  // the glint itself: a bar of light glancing across the face in the direction the hand (or the wave) travels
  vec2 dq = vec2(DIR_.x, -DIR_.y);
  float al = dot(TP_ - cc, DIR_) / (S * .5), pe = dot(TP_ - cc, vec2(-DIR_.y, DIR_.x)) / (S * .5);
  float gb = exp(-pow(dot(q0, dq) - al * .8, 2.) / .045) * MV_ * exp(-pe * pe / 3.);
  if (u_wave.z < wDur()) { vec2 wd = normalize(cc - u_wave.xy + 1e-3), wq = vec2(wd.x, -wd.y);
    float f = u_wave.z / wSpd(), dg = (abs(cc.x - u_wave.x) + abs(cc.y - u_wave.y)) / 52.;
    gb = max(gb, exp(-pow(dot(q0, wq) - (f - dg) * 1.6, 2.) / .10) * (1. - smoothstep(wDur() - 1., wDur(), u_wave.z)) * (u_wave.w > .5 ? 1. : .60)); }
  // the face hinges on its bed: it foreshortens along its tilt and a dark sliver of the bed opens on the far side
  vec2 t2 = vec2(tl.x, -tl.y); float tm = length(t2);
  vec2 q = q0;
  if (tm > 1e-4) { vec2 nn = t2 / tm; float tg = min(tm, .22); vec2 tc = nn * tg;
    q = (q0 + nn * dot(q0, nn) * (sqrt(1. + tg * tg) - 1.)) * (1. + dot(tc, q0) * .22) * 1.02; }
  float e = 1. - max(abs(q.x), abs(q.y));
  float e0 = 1. - max(abs(q0.x), abs(q0.y));
  vec2 bul = vec2(0.); float pool = 1.;
  float ex = max(1.0 / hS, .008);
  if (full > .5 && ga < .01) {
    // biscuit: one derivative along the daylight is enough for the relief (2 evaluations instead of 3)
    vec2 kd = vec2(-.63, .78);
    motif(q + kd * ex, id); float hk = dome(L_, w);
    motif(q, id); float h0 = dome(L_, w);
    float gk = (hk - h0) / ex; bul = vec2(-kd.x * gk, kd.y * gk) * .050; pool = h0;
  } else if (full > .5) {
    motif(q + vec2(ex, 0.), id); float hx = dome(L_, w);
    motif(q + vec2(0., ex), id); float hy = dome(L_, w);
    motif(q, id); float h0 = dome(L_, w);
    bul = vec2(-(hx - h0), (hy - h0)) / ex * .050; pool = h0;
  } else { motif(q, id); pool = dome(L_, w); }
  float line = 1. - smoothstep(w - aa, w + aa, L_);
  // the tile edge is a rounded bevel: the face rolls off into the grout
  float bev = 1. - smoothstep(0., .11, e);
  vec2 bn = vec2(q.x > abs(q.y) ? 1. : q.x < -abs(q.y) ? -1. : 0., q.y > abs(q.x) ? -1. : q.y < -abs(q.x) ? 1. : 0.);
  // each glazed face is a shallow cushion (thicker in the middle), so a reflection slides across it as the light moves
  vec2 pil = vec2(q.x, -q.y) * .20 * (.4 + .6 * smoothstep(.0, .5, e));
  vec3 N = normalize(vec3(tl + pil + bul * (1. - line) + bn * bev * .6, 1.));
  vec3 V = normalize(vec3(u_eye - pc, 1100.));
  vec3 Lk = normalize(vec3(-.50, -.62, .60));                                 // daylight from the upper left
  vec3 Lp = normalize(vec3(u_light.xy - pc, 150.));                          // the lamp (wanders at rest, follows the hand)
  vec2 dl = pc - u_light.xy;
  float LR = u_res.x / u_dpr < 500. ? 150. : 240.;
  float lampF = u_light.z * exp(-dot(dl, dl) / (LR * LR));
  float dK = max(dot(N, Lk), 0.), dP = max(dot(N, Lp), 0.);
  float cz = u_ok > .5 ? texture2D(u_craze, fract(q * .82 + vec2(hv * 3.1, hv * 7.7))).r * .85 : 0.;
  // glaze: thick and deep in the middle of each field, thinner and paler against the line; a slow mottling as fired
  vec3 thick, thin; glazePair(C_, thick, thin);
  vec3 base = mix(thin, thick, pool * .85 + .15) * (.95 + .10 * hv) * (.93 + .12 * vn(pc * .05 + hv * 17.));
  vec3 gl = base * (.60 + .40 * dK + .36 * dP * lampF);
  vec3 R = reflect(-V, N);
  float sa = 6.2831853 * u_ph.y;
  // the courtyard window in the glaze (tall, with mullions, sliding with the sun over 90 s), a dim ceiling above it
  float wx = R.x - .30 * sin(sa + 1.3);
  float win = smoothstep(.25, .19, abs(wx)) * smoothstep(-.30, -.38, R.y) * smoothstep(-.72, -.64, R.y);
  win *= .55 + .45 * smoothstep(.03, .06, abs(fract(wx * 2.4 + .5) - .5));
  float sky = smoothstep(.05, -.7, R.y) * .07;
  vec3 Hp = normalize(Lp + V), Hk = normalize(Lk + V);
  float hP = max(dot(N, Hp), 0.), hK = max(dot(N, Hk), 0.);
  float spP = (pow(hP, 110.) * 1.5 * (.30 + .70 * u_hand) + pow(hP, 16.) * .16) * lampF;
  float spK = pow(hK, 80.) * .30 * (1. - u_still * .3);
  float gloss = (1. - line) * (1. - .55 * cz);                                // the crazing breaks every reflection
  gl = gl * (1. - .22 * win) + (mix(vec3(.94, .97, 1.), base, .2) * win * .50 + vec3(.55, .65, .80) * sky) * gloss;
  gl += vec3(1., .96, .88) * (spP + spK) * gloss;
  gl += vec3(1., .95, .84) * (fl * .55 + wv * .10 + gb * .58) * gloss + base * gw * .12 * (1. - line);
  gl *= 1. - .045 * cz * (1. - line);
  float gx = max(max(gl.r, gl.g), gl.b); if (gx > .86) gl *= (.86 + .26 * (1. - exp(-(gx - .86) * 2.4))) / gx;
  // the manganese line: matte, nearly black, a hair of light on its lit side
  vec3 mn = vec3(.085, .052, .040) * (.85 + .35 * dK + .4 * dP * lampF);
  gl = mix(gl, mn, line);
  // biscuit: dark unglazed fired clay, the drawing in manganese, the fields a hair proud, lit by the raking lamp
  vec3 Nb = normalize(vec3(tl + bul * .7 + bn * bev * .6, 1.));
  vec3 bb = vec3(.300, .158, .105) * (.88 + .20 * hv);
  float grain = .90 + .10 * vn(pc * .9 + hv * 31.) + .07 * vn(pc * .11 + hv * 5.);
  vec3 bi = bb * grain * (.68 + .38 * max(dot(Nb, Lk), 0.) + .24 * max(dot(Nb, Lp), 0.) * lampF);
  bi += vec3(.95, .60, .38) * pow(max(dot(Nb, Hp), 0.), 9.) * .07 * lampF;
  bi += vec3(.86, .66, .50) * gb * .18 * (1. - line);
  bi = mix(bi, vec3(.085, .050, .038) * (.9 + .5 * lampF), line * .80);
  vec3 c = mix(bi, gl, ga);
  c *= .80 + .20 * smoothstep(0., .12, e);
  // beyond the face: the bed in shadow, its lip lit on the side the face turned away from
  vec3 bed = vec3(.050, .032, .024) * (1. + 2.5 * max(0., dot(normalize(q0 + 1e-4), -t2)));
  c = mix(bed, c, smoothstep(-aa, aa, e));
  float gr = 1. - smoothstep(g - aa, g + aa, e0);
  return mix(c, vec3(.078, .058, .048) * (.9 + .2 * hv), gr);
}
`;

// ── the dashboard header ─────────────────────────────────────────────────────────────────────────────────────────────
const HERO = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + TILE + `
uniform vec4 u_kiln; uniform float u_grout;
uniform vec4 u_pd;
// the Kiln: a front of heat runs out from the centre over 1.9 s; every tile glows as it passes, and the fired ones (up
// to the approved share) take their glaze with one soft flash
float HT;
float glazeK(float rank, out float fl){
  float share = u_share;
  float fired = 1. - smoothstep(share - .003, share + .003, rank);
  float st = rank * 1.9;
  float t = u_kiln.x;
  HT = t < 0. || t > 8. ? 0. : exp(-pow((t - st + .05) / .17, 2.));
  fl = fired * step(st, t) * exp(-max(t - st, 0.) * 6.);
  return fired * smoothstep(st, st + .22, t);
}
vec3 heat(vec3 c){ return c * (1. + HT * .30) + vec3(1., .62, .30) * HT * .24; }
// a border course of glazed lozenges between gilt rules along the inner edge of each frieze
vec3 course(vec2 hp, float y0, float W, vec3 col){
  float v = hp.y - y0; if (v < -1. || v > 8.) return col;
  float aa = .75 / u_dpr;
  float u = mod(hp.x, 14.) - 7.;
  float d = (abs(u) / 6.0 + abs(v - 3.5) / 2.7) - 1.;
  float rank = abs(hp.x - W * .5) / (W * .5);
  float ga = 1. - smoothstep(u_share - .003, u_share + .003, rank);
  vec3 a = mix(vec3(.26, .14, .09), vec3(.10, .44, .44), ga), b = mix(vec3(.20, .11, .07), vec3(.10, .17, .46), ga);
  vec3 c = d < 0. ? b * (1.05 - .25 * (v / 7.)) : a;
  c = mix(c, vec3(.07, .045, .035), 1. - smoothstep(.0, aa * 1.2, abs(d) * 3.));
  // gilt rules above and below
  float rl = min(abs(v - .5), abs(v - 6.5));
  vec3 gilt = vec3(.80, .60, .28) * (.75 + .5 * exp(-dot(hp + u_org - u_light.xy, hp + u_org - u_light.xy) / (240. * 240.)) * u_light.z);
  c = mix(c, gilt, 1. - smoothstep(.45 - aa, .45 + aa, rl));
  return mix(col, c, smoothstep(-aa, aa, min(v, 7. - v)));
}
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p); vec2 hp = pc - u_org;
  float W = u_res.x / u_dpr, Hh = u_res.y / u_dpr;
  vec3 base = vec3(.040, .080, .152);
  vec3 col;
  vec2 dl = pc - u_light.xy; float lampF = u_light.z * exp(-dot(dl, dl) / (320. * 320.));
#ifdef PHONE
  // a full-bleed frieze: two rows of tiles between two border courses
  float S = W / 6., b = floor(clamp((Hh - 2. * S - 4.) * .5, S * .22, S * .42)), y0 = (Hh - 2. * S - 2. * b) * .5;
  float yy = hp.y - y0;
  if (yy > b && yy < b + 2. * S) {
    vec2 cell = vec2(floor(hp.x / S), floor((yy - b) / S));
    vec2 cc = u_org + vec2((cell.x + .5) * S, y0 + b + (cell.y + .5) * S);
    float hv = h21(cell + 3.1);
    float id = mod(cell.x + cell.y, 2.); if (hv > .80) id = 2.;
    float rank = abs(cc.x - (u_org.x + W * .5)) / (W * .5) * .92 + .05 * h21(cell + 9.) + cell.y * .02;
    float fl; float ga = glazeK(rank, fl);
    col = heat(tile(pc, cc, S, id, ga, fl, 1., hv));
    col *= 1. - (1. - ga) * .30 * smoothstep(.35, 1., rank);
  } else {
    float bs = b; float yb = yy < b ? yy : yy - b - 2. * S;
    vec2 cell = vec2(floor(hp.x / bs), yy < b ? -1. : 9.);
    vec2 cc = u_org + vec2((cell.x + .5) * bs, yy < b ? y0 + bs * .5 : y0 + b + 2. * S + bs * .5);
    float hv = h21(cell + 1.7);
    float rk = abs(cc.x - (u_org.x + W * .5)) / (W * .5);
    float fl; float ga = glazeK(rk, fl);
    col = (yb >= 0. && yb <= b) ? tile(pc, cc, bs, 3., ga, fl, 1., hv) : base;
    col *= 1. - (1. - ga) * .30 * smoothstep(.35, 1., rk);
    if (yy < 0. || yy > 2. * S + 2. * b) col = base;
  }
  col = mix(col, base, smoothstep(Hh - 14., Hh, hp.y));
#else
  float S = W / floor(W / 60. + .5); S = min(S, 64.);
  float CB = 8.;                                                    // the border course under/over each frieze
  bool top = hp.y < S, bot = hp.y > Hh - S;
  vec2 cell = vec2(floor(hp.x / S), top ? 0. : 3.);
  vec2 cc = u_org + vec2((cell.x + .5) * S, top ? S * .5 : Hh - S * .5);
  float hv = h21(cell + 3.1);
  float ncol = floor(W / S + .5);
  float id = mod(cell.x + (bot ? 1. : 0.), 2.); if (hv > .84) id = 2.; if (cell.x < .5 || cell.x > ncol - 1.5) id = 3.;
  float rank = abs(cc.x - (u_org.x + W * .5)) / (W * .5) * .96 + .03 * h21(cell + 9.) + (bot ? .006 : 0.);
  float fl; float ga = glazeK(rank, fl);
  if (top || bot) {
    col = heat(tile(pc, cc, S, id, ga, fl, 1., hv));
    // the unfired ends fall into shadow, so the glazed run in the centre is lit like a museum panel
    col *= 1. - (1. - ga) * .34 * smoothstep(.40, 1., rank);
  } else {
    // smoked glass between the friezes: the friezes' colour bleeds faintly into it, the lamp passes behind it
    col = base;
    float yt = hp.y - S - CB, yb = (Hh - S - CB) - hp.y;
    float xr = abs(hp.x - W * .5) / (W * .5);
    float glazeNear = 1. - smoothstep(u_share - .05, u_share + .10, xr);
    vec3 bleed = mix(vec3(.10, .055, .035), vec3(.045, .16, .20), glazeNear);
    col += bleed * (exp(-yt / 22.) + exp(-yb / 22.)) * .55;
    col += vec3(.020, .030, .045) * exp(-pow((hp.x - W * (.5 + .45 * sin(6.2831853 * u_ph.y))) / (W * .16), 2.)) * (1. - u_still);
    // the cartouche in the divider column: one rosette at full strength in a gilt frame
    if (u_pd.z > 0.) {
      vec2 dc = u_pd.xy + u_pd.zw * .5; float Sd = min(62. * u_dpr, u_pd.w * .92);
      vec2 dq = p - dc;
      float fb = sdBox(dq, vec2(Sd * .5 + 3.5 * u_dpr));
      col = mix(col, vec3(.01, .02, .045), (1. - smoothstep(0., 9. * u_dpr, fb)) * .55);
      if (fb < 1.5) {
        vec2 dcc = css(dc);
        float fl2; float gd = glazeK(0., fl2);
        vec3 t2 = tile(pc, dcc, Sd / u_dpr, 0., gd, fl2, 1., .37);
        float inner = fb + 3.5 * u_dpr;
        float lit = .70 + .55 * clamp(-dq.y / Sd + .5, 0., 1.) + .35 * lampF;
        vec3 frame = vec3(.82, .62, .28) * lit;
        frame *= .82 + .30 * smoothstep(-3.5 * u_dpr, -1.6 * u_dpr, -abs(inner + 1.75 * u_dpr) * 2.);
        col = mix(mix(col, frame, smoothstep(.75, -.75, fb)), t2, smoothstep(.75, -.75, inner));
      }
    }
  }
  // the grout lights in saffron along both friezes at the end of the Kiln, then keeps a warm trace
  if ((top || bot) && u_grout > 0.) {
    float x = hp.x / W;
    float q = 1. - max(abs((pc.x - cc.x) / (S * .5)), abs((pc.y - cc.y) / (S * .5)));
    float gr = 1. - smoothstep(.0, 1.6 / (S * .5), q);
    float lit = u_grout < 1.5 ? exp(-pow((x - u_grout * 1.2 + .1) * 7., 2.)) + .5 * step(x, u_grout * 1.2 - .1) : .30;
    col += vec3(.80, .54, .16) * gr * lit * .8 * (u_grout < 1.5 ? 1. : ga);
  }
  col = course(hp, S, W, col); col = course(hp, Hh - S - 7., W, col);
#endif
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the sidebar: a quiet burnished plaster wall, a slim glazed course under the crest ──────────────────────────────
const SIDE = GLSL + TILE + `
uniform vec4 u_brand; uniform vec4 u_navr; uniform vec4 u_last; uniform vec4 u_act;
vec3 wall(vec2 sp, vec2 pc){
  // lime plaster burnished over brick: the coursing shows through only as a whisper
  float ch = 9., bl = 30., aa = .8 / u_dpr;
  float row = floor(sp.y / ch);
  float bx = (sp.x + mod(row, 2.) * bl * .5) / bl;
  vec2 f = vec2(fract(bx) * bl, fract(sp.y / ch) * ch);
  float ed = min(min(f.x, bl - f.x), min(f.y, ch - f.y));
  float joint = 1. - smoothstep(.55 - aa, .55 + aa, ed);
  vec3 c = vec3(.112, .066, .050) * (.90 + .16 * fbm(sp * vec2(.012, .02) + 3.)) * (.97 + .05 * vn(sp * .35));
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
  float W = u_res.x / u_dpr;
  vec3 col = wall(sp, pc);
  if (u_wave.z < 2.4 && u_wave.w > .5 && u_act.z > 0.) {
    float dg = length(pc - u_wave.xy) / 52.; float f = u_wave.z / .040;
    col *= 1. + .22 * exp(-(dg - f) * (dg - f) / 2.) * (1. - smoothstep(.8, 1.6, u_wave.z));
  }
  float navTop = (u_res.y - (u_navr.y + u_navr.w)) / u_dpr, navBot = (u_res.y - u_navr.y) / u_dpr;
  float lastBot = u_last.z > 0. ? (u_res.y - u_last.y) / u_dpr : navBot;
  bool inNav = u_navr.z > 0. && sp.y > navTop && sp.y < min(navBot, lastBot + 4.);
  col = min(col, vec3(inNav ? .19 : .23, inNav ? .11 : .13, inNav ? .080 : .095));
  // the slim course under the crest: gilt rule, a row of small glazed border tiles (glazed up to the share), gilt rule
  if (u_brand.z > 0.) {
    float bb = (u_res.y - u_brand.y) / u_dpr - 1.;
    float S = W / max(6., floor(W / 26. + .5));
    float y0 = bb - S - 8.;
    float aa = .75 / u_dpr;
    if (sp.y > y0 - 6. && sp.y < bb - 2.) {
      float n = floor(W / S + .5);
      if (sp.y >= y0 && sp.y < y0 + S) {
        float ci = floor(sp.x / S);
        vec2 cc = u_org + vec2((ci + .5) * S, y0 + S * .5);
        float hv = h21(vec2(ci, 1.) + 5.3);
        float rank = abs(ci + .5 - n * .5) / (n * .5) * .96 + .03 * hv;
        float ga = 1. - smoothstep(u_share - .003, u_share + .003, rank);
        col = tile(pc, cc, S, 3., ga, 0., 1., hv);
        col *= 1. - (1. - ga) * .25 * smoothstep(.4, 1., rank);
      } else {
        float rl = min(abs(sp.y - (y0 - 2.5)), abs(sp.y - (y0 + S + 2.5)));
        vec3 gilt = vec3(.74, .55, .25) * (.8 + .5 * u_light.z * exp(-pow((pc.x - u_light.x) / 120., 2.)));
        col = mix(col * .7, gilt, 1. - smoothstep(.5 - aa, .5 + aa, rl));
      }
    }
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the hall behind the app: a soft midnight glaze field (no drawing: it lives at low resolution) ───────────────────
const N_CARD = 12;
const CARD_DECL = Array.from({ length: N_CARD }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_SUM = Array.from({ length: N_CARD }, (_, i) => `card(p, u_c${i}, ld, occ, rim, inC);`).join("");
const APP = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + TILE + `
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

// ── CSS art: the same tiles drawn as SVG (phone tab bar, drawer, the Projects strip and project header, fallbacks) ──
const C = { cream: "#EFE6CF", creamD: "#D6C9A6", cobalt: "#1B2E86", cobaltL: "#3550B0", turq: "#2E9D99", turqL: "#5CC2BB", ochre: "#C08A2C", ochreL: "#DDB167", green: "#33613A", line: "#160D0A", grout: "#120C09", bisc: "#4A2A1D", biscL: "#5C3626" };
function tileSvg(s, glazed) {
  // three tiles (rosette on lapis, cypress-and-vase on tin cream, leaf scroll on saffron), 100 x 100 units each; glazed
  // fields are domed (radial gradients), lines are fine manganese
  const k = (v) => (glazed ? v : "none");
  const st = glazed ? C.line : "#2A1810", sw = glazed ? 1.6 : 1.4;
  const S = `stroke='${st}' stroke-width='${sw}'`;
  const tileOf = (ground, body) => `<rect x='.5' y='.5' width='99' height='99' fill='${glazed ? `url(#${ground})` : C.bisc}'/>${body}` +
    [[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='8' fill='${k("url(#go)")}' ${S}/>`).join("") +
    [[50, 0], [0, 50], [100, 50], [50, 100]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='4' fill='${k("url(#gt)")}' ${S}/>`).join("") +
    (glazed ? `<rect x='.5' y='.5' width='99' height='99' fill='url(#gs)'/>` : `<rect x='.5' y='.5' width='99' height='99' fill='url(#bs)'/>`) +
    `<rect x='.5' y='.5' width='99' height='99' rx='2' fill='none' stroke='${C.grout}' stroke-width='2.4'/>`;
  let ro = `<circle cx='50' cy='50' r='33' fill='none' stroke='${glazed ? C.cream : st}' stroke-width='${glazed ? 4.2 : 1.4}'/>`;
  for (let i = 0; i < 8; i++) ro += `<ellipse cx='69.5' cy='50' rx='9.5' ry='4.8' transform='rotate(${i * 45} 50 50)' fill='${k("url(#gt)")}' ${S}/>`;
  for (let i = 0; i < 8; i++) ro += `<ellipse cx='71.5' cy='50' rx='4.5' ry='2.2' transform='rotate(${i * 45 + 22.5} 50 50)' fill='${k(C.cream)}' ${S}/>`;
  ro += `<circle cx='50' cy='50' r='8.5' fill='${k("url(#go)")}' ${S}/><circle cx='50' cy='50' r='3.2' fill='${k(C.green)}' ${S}/>`;
  const side = (f) => `<g transform='${f}'><path d='M55 60 Q66 50 72 35' fill='none' stroke='${glazed ? C.green : st}' stroke-width='${glazed ? 2 : 1.3}'/>` +
    `<ellipse cx='65' cy='56.5' rx='6.5' ry='2.5' transform='rotate(54 65 56.5)' fill='${k("url(#gt)")}' ${S}/><ellipse cx='73.5' cy='46.5' rx='5.5' ry='2.1' transform='rotate(-20 73.5 46.5)' fill='${k("url(#gt)")}' ${S}/>` +
    `<path d='M75 20 C80 25 80 31 75 35 C70 31 70 25 75 20Z' transform='rotate(24 75 28)' fill='${k("url(#gc)")}' ${S}/></g>`;
  const cy = `<rect x='10' y='8' width='80' height='84' rx='15' fill='none' stroke='${glazed ? C.cobalt : st}' stroke-width='${glazed ? 3 : 1.4}'/>` +
    side("") + side("translate(100 0) scale(-1 1)") +
    `<ellipse cx='50' cy='76' rx='12.5' ry='9.5' fill='${k("url(#go)")}' ${S}/><rect x='46.25' y='60' width='7.5' height='7' fill='${k(C.ochre)}' ${S}/><rect x='42.5' y='57.8' width='15' height='2.8' fill='${k(C.cobalt)}' ${S}/>` +
    `<path d='M50 15.5 C58 27 58 43 50 54.5 C42 43 42 27 50 15.5Z' fill='${k(C.green)}' ${S}/><path d='M50 19V52' stroke='${k(C.turq)}' stroke-width='1.2'/>`;
  const sc = `<path d='M8 50 C20 26 34 26 50 50 S80 74 92 50' fill='none' stroke='${glazed ? C.green : st}' stroke-width='${glazed ? 3.2 : 1.4}'/>` +
    `<ellipse cx='29' cy='41' rx='8' ry='3.2' transform='rotate(-50 29 41)' fill='${k("url(#gt)")}' ${S}/><ellipse cx='71' cy='59' rx='8' ry='3.2' transform='rotate(-50 71 59)' fill='${k("url(#gt)")}' ${S}/>` +
    `<circle cx='29' cy='65' r='6' fill='${k("url(#gc)")}' ${S}/><circle cx='29' cy='65' r='2.2' fill='${k(C.cream)}' ${S}/><circle cx='71' cy='35' r='6' fill='${k("url(#gc)")}' ${S}/><circle cx='71' cy='35' r='2.2' fill='${k(C.cream)}' ${S}/>`;
  const rg = (id, a, b) => `<radialGradient id='${id}' cx='.42' cy='.38' r='.7'><stop offset='0' stop-color='${b}'/><stop offset='1' stop-color='${a}'/></radialGradient>`;
  const defs = `<defs>${glazed ? rg("gc", C.cobalt, C.cobaltL) + rg("gw", C.creamD, C.cream) + rg("gy", C.ochre, C.ochreL) + rg("go", C.ochre, C.ochreL) + rg("gt", C.turq, C.turqL) +
    `<linearGradient id='gs' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.20'/><stop offset='.38' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.16'/></linearGradient>`
    : `<linearGradient id='bs' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.06'/><stop offset='1' stop-color='#000' stop-opacity='.20'/></linearGradient>`}</defs>`;
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${s * 3}' height='${s}' viewBox='0 0 300 100'>${defs}${tileOf("gc", ro)}<g transform='translate(100 0)'>${tileOf("gw", cy)}</g><g transform='translate(200 0)'>${tileOf("gy", sc)}</g></svg>`;
}

let cache = null;

export default function kashi() {
  if (cache) return cache;
  const K = "kashi", H = `html[data-theme="${K}"]`;
  // ── palette (cobalt-led content, brick margin) ──
  const PAGE = "#06101F", SURF = "#0B1830", RAISED = "#0F1F3B", HI = "#142748", FLOAT = "#0E1C36";
  const BRICK = "#1D110C", NAVCAP = "#3E2016", SIDE_FG = "#F2E4D4", SIDE_SOFT = "#CDB29E";
  const TEXT = "#F1ECE0", SOFT = "#D3CCBB", MUTED = "#A7AEBD", DIM = "#939AAB";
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
  const brick = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='18' viewBox='0 0 60 18'><rect width='60' height='18' fill='#1D110C'/>` +
    `<path d='M0 .25h60M0 9.25h60M.25 0v9M30.25 0v9M15.25 9v9M45.25 9v9' stroke='#170D09' stroke-width='.5'/></svg>`);
  const tilesG = svg(tileSvg(48, true)), tilesB = svg(tileSvg(48, false));
  // the slim border course (phone tab bar, tab strip art): gilt rules and a row of lozenges, glazed or biscuit; 14 x 10
  const course = (g) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='10' viewBox='0 0 14 10'><rect width='14' height='10' fill='#140C08'/>` +
    `<path d='M7 2.2 L12.6 5 L7 7.8 L1.4 5Z' fill='${g ? "#1E3590" : "#3B2318"}' stroke='#0E0805' stroke-width='.5'/><path d='M7 3.6 L9.8 5 L7 6.4 L4.2 5Z' fill='${g ? "#4FB8B1" : "#4E2F21"}'/>` +
    `<rect y='0' width='14' height='.8' fill='#C29A4E'/><rect y='9.2' width='14' height='.8' fill='#8A6A33'/></svg>`);
  const stripG = course(true), stripB = course(false);

  cache = {
    key: K, name: "Kashi", mode: "dark", group: "2.0",
    blurb: "A kinetic wall of Lahore glazed tiles that tilts toward you. The fired tiles show the share of projects approved.",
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
${H}:not([data-living-sidebar="gl"]):not([data-living-sidebar="still"]):not([data-living-sidebar="paused"]) [data-sidebar] > [data-tour="brand"]::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: 9px; height: 26px; pointer-events: none; background: ${tilesG} 0 0 / 78px 26px repeat-x; box-shadow: 0 -3px 0 -2px ${OCHRE}AA, 0 3px 0 -2px ${OCHRE}AA; }
${H} [data-sidebar] [data-nav] { border-radius: 9px !important; position: relative; transition: background .2s ease, color .2s ease !important; }
${H} [data-sidebar] [data-nav] > div { border-radius: 7px !important; transition: box-shadow .35s ${EASE}, background .25s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: inset 0 0 0 1px ${T(0.55)}, 0 0 0 3px ${T(0.12)} !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"], ${H} [data-sidebar] > button[title$="sidebar"] { background: #3A1C11 !important; border-color: rgba(242,228,212,.28) !important; color: ${SIDE_FG} !important; box-shadow: 0 0 0 3px rgba(20,8,4,.7) !important; }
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

/* ── the dashboard header: friezes above and below, the figures on smoked glass between ── */
${H} [data-tour="hero"] { border-color: ${G(0.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 40px -24px rgba(0,0,0,.9) !important; }
@media (min-width: 720px) {
  ${H} [data-tour="hero"] { padding-top: 88px !important; padding-bottom: 88px !important; }
  ${H} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { width: 62px !important; align-self: center !important; height: 66px; margin: 0 -10px; background: transparent !important; }
}
${H} [data-tour="hero"] > .pmo-scan { background: linear-gradient(180deg, transparent 0 60px, rgba(8,20,40,.94) 60px calc(100% - 60px), transparent calc(100% - 60px)), ${tilesB} 0 0 / 180px 60px repeat-x, ${tilesB} 0 100% / 180px 60px repeat-x, #0A1428; }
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
  background: ${tilesB} 50% 0 / calc(var(--kz-fh, 42px) * 3) 100% repeat-x; border-radius: 3px; opacity: 1 !important; inset: auto 12px 6px 12px;
  box-shadow: 0 0 0 1px rgba(0,0,0,.55), 0 -1px 0 ${OCHRE}55; }
${H} [data-tour="projects-hero"]::after, ${PHDR}::after { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: linear-gradient(100deg, transparent 42%, rgba(255,255,255,.42) 50%, transparent 58%) -60% 0 / 40% 100% no-repeat, ${tilesG} 50% 0 / calc(var(--kz-fh, 42px) * 3) 100% repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-gw, calc(var(--kz-share, .3) * 50%)))); animation: kzFriezeGlint 11s ease-in-out infinite; border-radius: 3px; }
${PHDR} { --kz-fh: 38px; }
@keyframes kzFriezeGlint { 0%, 80% { background-position: -60% 0, 50% 0; } 100% { background-position: 160% 0, 50% 0; } }
${H}[data-enter] [data-tour="projects-hero"]::after, ${H}[data-enter] ${PHDR.slice(H.length + 1)}::after { animation: kzFriezeArrive 1.1s ease-out both; }
@keyframes kzFriezeArrive { from { background-position: -60% 0, 50% 0; } to { background-position: 160% 0, 50% 0; } }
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
/* other cards are solid plates set in the wall */
${H} .pmo-page div:has(> .recharts-responsive-container), ${H} [data-tour="projects-table"] { box-shadow: ${EDGE}, 0 0 0 1px rgba(0,0,0,.5), 0 10px 22px -16px rgba(0,0,0,.95) !important; transition: box-shadow .4s ease !important; }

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
  ${H} [data-tour="hero"] { padding-top: 188px !important; background: #0A1428 !important; }
  ${H} [data-tour="hero"] > .pmo-scan { background: ${tilesB} 0 42px / 174px 58px repeat-x, #0A1428; }
  ${H} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { height: 172px !important; bottom: auto !important; border-radius: 14px 14px 0 0 !important; }
  ${H} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(10,20,40,.80); border-radius: 12px; padding: 10px 12px; margin: -6px -4px 0; }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-sidebar] { background: ${brick} 0 0 / 60px 18px, ${BRICK} !important; }
  ${H} [data-sidebar] > [data-tour="brand"]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 9px; height: 26px; pointer-events: none; background: ${tilesG} 0 0 / 78px 26px repeat-x; box-shadow: 0 -3px 0 -2px ${OCHRE}AA, 0 3px 0 -2px ${OCHRE}AA; }
}
`,
    live(o) {
      const calm = !!o.calm;
      alive(o, { see: PAGE, tiltMax: 3 });
      start(calm, { tilesG, tilesB });
    },
  };
  return cache;
}

// ── the living part ─────────────────────────────────────────────────────────────────────────────────────────────────
function start(calm, art) {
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
  const fit = () => { if (document.hidden) return;
    for (const [sel, h] of [['[data-tour="projects-hero"]', 42], ['div:has(> [data-tour="detail-hero"])', 38]]) {
      const el = document.querySelector(sel); if (!el) continue; const w = el.clientWidth - 24; if (w <= 0) continue;
      const n = SH.t <= 0 ? 0 : Math.max(1, 2 * Math.round((SH.t * w / h - 1) / 2) + 1), v = (n * h / 2).toFixed(1) + "px";
      if (el.style.getPropertyValue("--kz-gw") !== v) el.style.setProperty("--kz-gw", v); } };
  fit(); setInterval(fit, 1000);

  // ── state ──
  const S = {
    stamp: -1, t: 0, hand: 0, handApp: 0, near: 0, sideR: 0, ptr: { x: innerWidth * .62, y: 180, at: -1e9, in: false }, pres: 0, real: 0,
    hist: [], tr: Array.from({ length: 8 }, () => [0, 0, 0, 0]), light: [innerWidth * .62, 180, 0],
    region: null, regionAt: -1e9, wave: [0, 0, 9, 0], waveT0: -1e9, waveSide: false, touch: null, scrollY: 0,
    edgeAt: 0, edge: "", edgeList: -1e9, edgeEls: [],
    kiln: { state: "done", t0: 0, base: 0, k: 1, swept: false, sweptAt: 0, lastTxt: "", lastChange: 0, at: 0 }, grout: 2,
  };
  let seen = false; try { seen = !!sessionStorage.getItem(MKEY); } catch {}
  if (!seen && !calm && !sim) { S.kiln.state = "wait"; S.grout = 0; }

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
        ax = r.l + r.w * (.5 + .42 * Math.sin(sy * .0065 + S.t * .30)); ay = r.t + (r.hero ? 108 : r.h - 22); az = .85;
      } else {
        const tt = S.t;
        ax = r.l + r.w * (.5 + .42 * Math.sin(tt * 6.2832 / 56)); ay = r.t + (r.hero ? r.h * (.5 + .12 * Math.sin(tt * 6.2832 / 17.3)) : r.h - 24); az = .8;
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

  // ── the Kiln: the panel fires tile by tile up to the approved share, the grout lights, the light lands on the figures ──
  const kt = (n) => S.kiln.base + (n - S.kiln.t0) / 1000 * S.kiln.k;
  function kiln(n) {
    const M = S.kiln;
    if (M.state === "done") return;
    if (M.state === "wait") {
      if (n - M.at < 200) return; M.at = n;
      if (html.getAttribute("data-living-hero") !== "gl") return;
      const h = document.querySelector('[data-tour="hero"]'); if (!h) return;
      const r = h.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
      M.state = "run"; M.t0 = n; M.k = 1; M.base = 0; M.lastChange = n;
      const fast = () => { if (M.state !== "run") return; const tm = kt(now()); M.base = tm; M.t0 = now(); M.k = Math.max(1, (3 - tm) / .3); };
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((e) => addEventListener(e, fast, { passive: true, once: true }));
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
    S.grout = M.swept ? Math.min(1, (tm - M.sweptAt) / .55) : 0;
    if (tm >= 3 && M.swept) { M.state = "done"; S.grout = 2; try { sessionStorage.setItem(MKEY, "1"); } catch {} }
  }
  const kilnU = () => [S.kiln.state === "done" ? 99 : S.kiln.state === "wait" ? -1 : kt(now()), 0, 0, 0];

  // ── the crazing: a Voronoi crack map baked once (128 x 128), bound through each layer's own context ──
  let CRAZE = null;
  const craze = () => {
    if (CRAZE) return CRAZE;
    const N = 128, G = 8, pts = [], out = new Uint8Array(N * N);
    let s = 1234567; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([(i + .15 + .7 * rnd()) / G, (j + .15 + .7 * rnd()) / G]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, gi = Math.floor(u * G), gj = Math.floor(v * G); let d1 = 9, d2 = 9;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const ii = (gi + a + G) % G, jj = (gj + b + G) % G, p = pts[jj * G + ii];
        const px = p[0] + Math.floor((gi + a) / G) * 0 + (gi + a < 0 ? -1 : gi + a >= G ? 1 : 0), py = p[1] + (gj + b < 0 ? -1 : gj + b >= G ? 1 : 0);
        const d = Math.hypot(u - px, v - py); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const e = (d2 - d1) * N; out[y * N + x] = Math.round(255 * Math.max(0, 1 - e / 1.1));
    }
    return (CRAZE = out);
  };
  const binder = (get) => { let cv = null, tex = null;
    return () => { step(); const hd = get(), c = hd && hd.canvas; if (!c) return 0;
      let gl = null; try { gl = c.getContext("webgl") || c.getContext("experimental-webgl"); } catch {}
      if (!gl || gl.isContextLost()) { tex = null; return 0; }
      if (c !== cv || !tex) {
        cv = c; tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 128, 128, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, craze());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        c.addEventListener("webglcontextrestored", () => { tex = null; }, { once: true });
      }
      return 1; }; };

  const org = (get) => () => { const hd = get(), c = hd && hd.canvas, r = c && c._hr; return r ? [r.left, r.top] : [0, 0]; };
  const shared = (get, isApp) => {
    const u = { u_ok: binder(get), u_org: org(get), u_eye: () => [innerWidth * .55, innerHeight * .42], u_light: () => S.light, u_ph: () => [(S.t / 40) % 1, (S.t / 90) % 1], u_share: () => SH.v,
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
  hero = layer({ where: "hero", name: "hero", fragment: HERO(phone), uniforms: { ...shared(() => hero), u_kiln: kilnU, u_grout: () => S.grout },
    still: 18, scale: "device",
    rects: { u_pd: '[data-tour="hero"] > div[style^="width: 1px; align-self: stretch"]' } });

  // ── the sidebar (computers) ──
  if (!phone) side = layer({ where: "sidebar", name: "sidebar", fragment: SIDE, uniforms: { ...shared(() => side) }, alpha: false,
    still: 18, scale: "device", fps: 30,
    rects: { u_brand: '[data-sidebar] > [data-tour="brand"]', u_navr: "[data-sidebar] > nav", u_last: "[data-sidebar] > nav > div:last-child",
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
