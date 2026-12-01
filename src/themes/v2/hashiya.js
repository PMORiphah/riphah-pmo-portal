// Hashiya (Version 2.0, preview only; round 2, the LIVING theme). GILD.
// Mughal and Persian book art, alive and restrained. Two motifs only: a burnished, tooled gold shamsa (strictly abstract:
// a 16-ray petal crown, a knot ring and a punched ground, no inscription, no text) and zar-afshan, gold-flecked paper.
// A thin jadwal frame carries the data (its gold rule is gilded, right to left from the top-right corner, to the share of
// the DF Recommended budget already released); the lapis margin carries a gold vine on its outer edge. Reveals run right
// to left, the nastaliq direction: a pen of light, then the gold.
//
// Two WebGL layers from the living engine:
//  - "app": the gold-flecked paper behind the whole app (fibre, flakes that catch the light only inside a lamp radius,
//    mount shadows under every card, the gilding wave on a page change) and the lapis lazuli of the sidebar;
//  - "hero": the dashboard header at full resolution: the shamsa (relief, anisotropic burnish whose highlight turns
//    toward the pointer, punched ground, lapis knot ring and rays), the stage paper, and glass plates under every figure.
// Engine gaps filled in this file (living.js has no world mode, App.jsx sends no pmo:portfolio, no data-counted, no
// hero-verdict/cpi/spi hooks): card rects with cached offsets shifted by the scroll position, text-extent protect rects,
// the lamp, the moment (Tazhib), the page-change wave, the frame's data binding, a read-only tap on portfolio_dashboard.
import { chrome2, font, pointer, alive, layer, livingCss, enterCss, GLSL, rgb } from "./kit2.js";

const N_CARDS = 12;
const PEN = "cubic-bezier(.45,0,.2,1)";   // the gild beat: a pen reveal (700 ms), then a 300 ms gold fill

// ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Coordinates: q = CSS px of the viewport, y down. Every rect arrives in the same space (x, y, w, h).
const COMMON = GLSL + `
uniform vec4 u_lamp;   // lamp x, y (css), radius, strength
uniform vec4 u_wave;   // gilding wave: front x (css), amplitude, -, -
uniform vec4 u_band;   // the slow passing light: direction (unit), position along it (css), strength
uniform vec4 u_sun;    // u_sun.x: a slow sheen travelling down the lapis (css y), y its strength
float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// handmade paper: a slow cloud, a fine tooth and sparse long fibres (static)
vec3 paperCol(vec2 q, vec3 base){
  vec2 a = rot(.52) * q;
  float f = smoothstep(.76, .97, vn(vec2(a.x * .03, a.y * .36)));
  float cl = vn(q * .0042 + 3.) * .65 + vn(q * .011 + 9.) * .35 - .5;
  vec3 c = base * (1. + .06 * cl + .02 * (h21(floor(q * .9)) - .5));
  return mix(c, base * 1.025 + .01, f * .3);
}
// zar-afshan: one irregular gold flake per occupied cell (it never crosses its cell, so one cell is read per pixel).
// amt = body alpha, gk = glint gain, eb = extra light near a card edge. Glints are a soft lobe: a flake brightens as
// its own orientation lines up with the lamp, inside the lamp radius only.
vec3 flakes(vec2 q, vec3 col, float cell, float dens, float smin, float smax, float amt, float gk, float eb){
  vec2 id = floor(q / cell);
  float hp = h21(id + 11.7);
  if (hp > dens) return col;
  vec2 hh = vec2(h21(id + 1.3), h21(id + 4.9));
  float s = mix(smin, smax, pow(h21(id + 8.1), 1.8));
  vec2 c = (id + .2 + .6 * hh) * cell;
  vec2 d = q - c; float L = length(d);
  float o = 6.2832 * h21(id + 2.2); vec2 od = vec2(cos(o), sin(o));
  // the light it catches: the lamp (a soft lobe inside its radius) and the slow passing light (u_band)
  vec2 ld = u_lamp.xy - c; float dl = length(ld);
  float g = pow(max(0., dot(ld / max(dl, 1.), od)), 10.) * exp(-(dl * dl) / (u_lamp.z * u_lamp.z)) * u_lamp.w * (1. + eb);
  float bd = dot(c, u_band.xy) - u_band.z;
  g += exp(-bd * bd / 9000.) * u_band.w * (.18 + .82 * pow(abs(dot(od, vec2(.8, .6))), 6.)) * (.6 + .4 * h21(id + 9.4)) * (1. + .6 * eb);
  float bd2 = dot(c, u_band.xy) - u_band.z - 1400.;
  g += exp(-bd2 * bd2 / 9000.) * u_band.w * (.18 + .82 * pow(abs(dot(od, vec2(-.6, .8))), 6.)) * (.6 + .4 * h21(id + 7.1)) * (1. + .6 * eb);
  // the gilding wave: flakes brighten in turn as its front passes
  if (u_wave.y > .001) g += exp(-pow((c.x - u_wave.x) / 70., 2.)) * u_wave.y * (.55 + .45 * h21(id + 5.5));
  g = clamp(g, 0., 1.5);
  float spk = smoothstep(.8, 1.4, g) * step(2.4, s);
  if (L > s * 2.6 + 2. + spk * s * 4.) return col;
  float an = atan(d.y, d.x);
  float rr = s * (.74 + .16 * sin(3. * an + 6.2832 * hh.x) + .1 * sin(5. * an + 6.2832 * hh.y) + .05 * sin(8. * an + hp * 40.));
  float px = .75 / u_dpr;
  float cov = 1. - smoothstep(-px, px, L - rr);
  float fold = dot(d, vec2(-od.y, od.x)) > 0. ? 1. : -1.;
  float facet = .5 + .24 * fold * (h21(id + 6.6) - .3) + .22 * h21(id + 3.3);
  // beaten leaf: pale warm gold with a folded facet (never a brown speck)
  vec3 body = mix(vec3(.70, .52, .17), vec3(.97, .84, .48), facet);
  body *= .92 + .14 * smoothstep(.2, 1., 1. - L / max(rr, .01));
  vec3 lit = mix(body, vec3(1., .96, .80), clamp(g, 0., 1.));
  col = mix(col, lit, cov * amt);
  col += vec3(1., .86, .5) * g * gk * .34 * exp(-pow(max(L - rr, 0.) / (s * 1.6), 2.)) * (1. - cov);
  // a strong glint flares: a fine four-ray star, as gold leaf does in a raking light
  if (spk > .001) {
    float st = exp(-abs(d.y) * 1.6) * exp(-abs(d.x) / (s * 1.5)) + exp(-abs(d.x) * 1.6) * exp(-abs(d.y) / (s * 1.5));
    col += vec3(1., .93, .74) * st * spk * gk * .55 * (1. - cov * .5);
  }
  return col;
}
`;

const cardsMacro = Array.from({ length: N_CARDS }, (_, i) => `CARD(u_c${i})`).join(" ");
const APP = (phone) => (phone ? "#define PHONE 1\n" : "") + COMMON + `
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_main; uniform vec4 u_hero; uniform vec4 u_skip;
uniform vec4 u_fc;     // the card held on a phone (long-press) or under a fine pointer: css rect; u_fa its strength
uniform float u_fa;
${Array.from({ length: N_CARDS }, (_, i) => `uniform vec4 u_c${i};`).join("")}
#define CARD(R) if (R.z > 1.) { float d_ = sdR(q, R, 6.); dm = min(dm, d_); float s_ = sdR(q - vec2(0., 5.), R + vec4(3., 0., -6., 0.), 10.); sh = min(sh, s_); }

vec3 lapis(vec2 q, vec4 S){
  vec2 p = (q - S.xy) * .011;
  float m = vn(p * 1.1 + vec2(4.1, 1.7)) * .6 + vn(p * 2.6 + 3.) * .3 + vn(p * 6.3 + 1.) * .1;
  vec3 c = mix(vec3(.050, .082, .265), vec3(.112, .170, .470), smoothstep(.22, .82, m));
  c = mix(c, vec3(.15, .22, .56), .3 * smoothstep(.62, .92, vn(p * 3.9 + 9.)));
  // calcite: faint pale wisps (4 %)
  float w = abs(vn(vec2(p.x * 1.4 + m * 1.6, p.y * 2.2)) - .5);
  c = mix(c, vec3(.80, .84, .93), .042 * (1. - smoothstep(0., .03, w)));
  // polished stone: a broad soft sheen at the lamp's height
  c += vec3(.024, .036, .075) * exp(-pow((q.y - u_lamp.y) / 230., 2.)) * u_lamp.w;
  // a slow sheen travels down the polished stone, raked across its mottling
  float sy = q.y - u_sun.x + (q.x - S.x) * .55;
  c += vec3(.030, .048, .110) * exp(-sy * sy / 5200.) * u_sun.y * (.55 + .9 * smoothstep(.3, .8, m));
  return c;
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = vec2(fc.x, u_res.y - fc.y) / u_dpr;
  vec3 col;
  vec3 PAPER = vec3(.937, .902, .827);   // #EFE6D3
  if (u_side.z > 1. && sdR(q, u_side, 0.) < 0.) {
    col = lapis(q, u_side);
    // under the navigation the stone never gets lighter than #283E7E
    if (u_navr.z > 1. && sdR(q, u_navr, 0.) < 6.) col = min(col, vec3(.157, .243, .494));
    if (u_wave.y > .001) col += vec3(.06, .05, .02) * exp(-pow((q.y - u_wave.z) / 26., 2.)) * (1. - smoothstep(u_side.x, u_side.x + u_side.z, u_wave.x)) * u_wave.y;
    gl_FragColor = vec4(col + dither(), 1.); return;
  }
  if (u_skip.x > .5 && u_hero.z > 1. && sdR(q, u_hero, 4.) < -3.) { gl_FragColor = vec4(PAPER, 1.); return; }
  col = paperCol(q, PAPER);
  float inMain = u_main.z > 1. && sdR(q, u_main, 0.) < 0. ? 1. : 0.;
  float dm = 1e4, sh = 1e4;
  ${cardsMacro}
  // the lamp warms the paper a little where it stands
  vec2 lq = q - u_lamp.xy;
  col += vec3(.045, .032, .010) * exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 3.6)) * u_lamp.w;
  { float bd = dot(q, u_band.xy) - u_band.z, bd2 = bd - 1400.; col += vec3(.030, .021, .006) * (exp(-bd * bd / 52000.) + exp(-bd2 * bd2 / 52000.)) * u_band.w; }
  // mount shadows: every card sits on the paper
  if (dm > 0.) col *= 1. - (.085 * exp(-max(sh, 0.) / 8.) + .05 * exp(-dm / 1.6));
  // flakes: full in the shell, half density and at most .30 alpha inside the page column; margins catch more light
  float eb = dm < 1e3 ? 1.1 * exp(-max(dm, 0.) / 30.) : 0.;
  if (u_fa > .01 && u_fc.z > 1.) { float df = sdR(q, u_fc, 6.); eb += u_fa * 2.2 * exp(-max(df, 0.) / 26.); }
#ifdef PHONE
  float cell = 78.;
#else
  float cell = 66.;
#endif
  if (dm > 0.) {
    col = flakes(q, col, cell, mix(.72, .36, inMain), 2.0, 5.2, mix(1., .30, inMain), mix(1., .7, inMain), eb);
    if (inMain < .5) col = flakes(q + 7.3, col, 19., .20, .55, 1.1, .75, .5, eb * .6);   // fine dust: the shell only
  }
  // the wave's warm band (a page change)
  if (u_wave.y > .001) col += vec3(.040, .030, .010) * exp(-pow((q.x - u_wave.x) / 150., 2.)) * u_wave.y * (1. - .5 * inMain);
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`;

// the hero: stage paper, the shamsa, glass plates under the figures (premultiplied alpha; opaque inside the hero)
const HERO = (phone) => (phone ? "#define PHONE 1\n" : "") + COMMON + `
uniform vec4 u_org;    // canvas origin in viewport css px
uniform vec4 u_sh;     // shamsa centre x, y (css), radius, mode (1 full, 2 quarter)
uniform vec4 u_bur;    // burnish angle, burnish gain, sweep, gild (0..1, the moment's fill)
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
const float TAU = 6.2831853;
#define PROT(R) if (R.z > 1.) { vec2 hc = R.xy + .5 * R.zw; m = min(m, smoothstep(0., 20., sdBox(q - hc, .5 * R.zw + 14.))); }

// relief height, material (1 gold, 2 tooled gold ground, 3 lapis) and coverage at u (units of R); e = one css px in u
vec3 shamsa(vec2 u, float e, out float mat){
  float r = length(u), a = atan(u.y, u.x);
  mat = 0.;
  const float R0 = .32, R1 = .35, R2 = .465, R3 = .50, R4 = .80, R5 = .85;
  if (r > R5) {
    if (r > 1.03) return vec3(0.);
    // 32 lapis rays, alternating lengths, tapering to a point
    float k = 32., sct = a * k / TAU + .5, t = fract(sct) - .5;
    float len = mod(floor(sct), 2.) < .5 ? 1. : .935;
    float s = clamp((r - R5) / (len - R5), 0., 1.);
    float w = .15 * pow(1. - s, 1.3) + .01;
    float dpx = (abs(t) - w) * (TAU * r / k) / e;
    float cov = (1. - smoothstep(-.7, .7, dpx)) * (1. - smoothstep(len - 1.4 * e, len, r));
    mat = 3.; return vec3(.35 * cov * (1. - s), cov, 0.);
  }
  float cov = 1. - smoothstep(R5 - 1.2 * e, R5, r);
  if (r > R4) {   // the outer ring: raised gold with a fine groove
    mat = 1.; float mid = (R4 + R5) * .5;
    float h = .55 + .35 * (1. - smoothstep(0., (R5 - R4) * .5, abs(r - mid))) - .45 * (1. - smoothstep(0., 1.1 * e, abs(r - mid)));
    h *= 1. - smoothstep(R5 - 1.5 * e, R5, r);
    return vec3(h, cov, 0.);
  }
  if (r > R3) {   // the crown: 16 pointed petals of burnished gold on lapis
    float k = 16., t = fract(a * k / TAU + .5) - .5;
    float s = (r - R3) / (R4 - R3);
    float w = .46 * pow(max(sin(3.14159 * s), 0.), .9) * (1. - .18 * s);
    float dpx = (abs(t) - w) * (TAU * r / k) / e;
    if (dpx < 0.) {
      mat = 1.;
      float d01 = clamp(-dpx / max(w * (TAU * r / k) / e, 1.), 0., 1.);
      float h = .3 + .3 * smoothstep(0., 3., -dpx) + .32 * sqrt(d01);   // a beveled edge, then a domed cushion
      h += .22 * (1. - smoothstep(0., 1., abs(t) * (TAU * r / k) / e)) * smoothstep(.08, .3, s) * (1. - smoothstep(.7, .96, s));
      h -= .32 * (1. - smoothstep(0., .9, abs(dpx + 3.4)));
      return vec3(h, cov, 0.);
    }
    float ridge = 1. - smoothstep(0., 1.3, dpx);
    if (ridge > .5) { mat = 1.; return vec3(.32 + .45 * ridge, cov, 0.); }
    mat = 3.; return vec3(.08, cov, 0.);
  }
  if (r > R2) { mat = 1.; return vec3(.5 + .3 * (1. - smoothstep(0., (R3 - R2) * .5, abs(r - (R2 + R3) * .5))), cov, 0.); }
  if (r > R1) {   // the lapis knot ring: two gold strands interlaced
    float mid = (R1 + R2) * .5, amp = (R2 - R1) * .3;
    float s1 = (r - (mid + amp * sin(8. * a))) / e, s2 = (r - (mid - amp * sin(8. * a))) / e;
    float top = sin(16. * a) > 0. ? s1 : s2, und = sin(16. * a) > 0. ? s2 : s1;
    float tw = 1. - smoothstep(.9, 1.8, abs(top)), uw = (1. - smoothstep(.9, 1.8, abs(und))) * smoothstep(1.4, 3., abs(top));
    float g = max(tw, uw);
    if (g > .5) { mat = 1.; return vec3(.35 + .45 * max(tw, uw * .75), cov, 0.); }
    mat = 3.; return vec3(.05, cov, 0.);
  }
  if (r > R0) { mat = 1.; return vec3(.45 + .35 * (1. - smoothstep(0., (R1 - R0) * .5, abs(r - (R0 + R1) * .5))), cov, 0.); }
  // the centre: a tooled ground of punched dots around a small raised boss
  mat = 2.;
  if (r < .075) { mat = 1.; return vec3(.55 + .4 * sqrt(max(0., 1. - pow(r / .075, 2.))), cov, 0.); }
  // an eight-pointed star of two squares: a raised fillet along its outline
  vec2 ua = abs(u), ub = abs(vec2(u.x + u.y, u.x - u.y) * .7071);
  float st = min(max(ua.x, ua.y), max(ub.x, ub.y)) - .19;
  float fil = 1. - smoothstep(.6, 1.6, abs(st) / e);
  if (fil > .02) { mat = 1.; return vec3(.32 + .5 * fil, cov, 0.); }
  if (st < 0.) { mat = 1.; float d01 = clamp(-st / .19, 0., 1.); return vec3(.36 + .22 * sqrt(d01), cov, 0.); }
  vec2 g = u / e / 4.2; vec2 f = fract(g) - .5;
  float dd = length(f) * 4.2;
  float h = .3 - .5 * (1. - smoothstep(.0, 1.25, dd)) * (1. - pow(min(dd / 1.25, 1.), 2.));
  return vec3(h, cov, 0.);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  vec3 BASE = vec3(.965, .933, .867);   // the page in the frame, #F6EEDD
  vec3 col = paperCol(q, BASE);
  float m = 1.;
  PROT(u_pv) PROT(u_pc) PROT(u_ps) PROT(u_pt)
  vec2 lq = q - u_lamp.xy;
  col += vec3(.036, .026, .008) * exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 3.)) * u_lamp.w * m;
  { float bd = dot(q, u_band.xy) - u_band.z, bd2 = bd - 1400.; col += vec3(.030, .021, .006) * (exp(-bd * bd / 52000.) + exp(-bd2 * bd2 / 52000.)) * u_band.w * m; }
  // the stage flakes (full strength, nothing under the figures)
#ifdef PHONE
  col = flakes(q, col, 46., .6 * m, 1.9, 4.8, .9 * m, 1., 0.);
#else
  col = flakes(q, col, 44., .58 * m, 1.9, 4.8, .9 * m, 1., 0.);
#endif
  col = flakes(q + 5.1, col, 17., .2 * m, .55, 1.1, .8 * m, .5, 0.);

  if (u_sh.z > 1.) {
    float R = u_sh.z, e = 1. / R;
    vec2 u = (q - u_sh.xy) / R;
    float r = length(u);
    if (r < 1.05) {
      float mat; vec3 s0 = shamsa(u, e, mat);
      if (s0.y > .002) {
        float mx, my;
        vec3 sx = shamsa(u + vec2(e, 0.), e, mx), sy = shamsa(u + vec2(0., e), e, my);
        vec3 N = normalize(vec3(-(sx.x - s0.x) * 1.7, -(sy.x - s0.x) * 1.7, 1.));
        float phi = u_bur.x;
        vec3 Ld = normalize(vec3(cos(phi) * .78, sin(phi) * .78, .62));
        vec3 Hv = normalize(Ld + vec3(0., 0., 1.));
        vec3 T = vec3(-u.y, u.x, 0.) / max(r, 1e-4); T = normalize(T - N * dot(T, N));
        float th = dot(T, Hv), sTH = sqrt(max(0., 1. - th * th));
        float df = max(dot(N, Ld), 0.);
        float bl = pow(max(dot(N, Hv), 0.), 46.);
        vec3 c;
        if (mat > 2.5) {   // lapis
          vec3 lp = mix(vec3(.05, .08, .27), vec3(.11, .17, .46), vn(u * 9. + 3.));
          c = lp * (.72 + .45 * df) + vec3(.55, .65, 1.) * bl * .45;
        } else {
          float an = (pow(sTH, 70.) * 1.25 + pow(sTH, 9.) * .28) * mix(.6, 1., smoothstep(.22, .34, r));   // softer on the centre boss
          float dull = mat > 1.5 ? .55 : 1.;   // the tooled ground is matte: it sparkles in its dots, not in a sheet
          vec3 alb = vec3(.79, .60, .18);
          vec3 Lp = normalize(vec3((u_lamp.xy - q) / R, 1.1));
          float hp = pow(max(dot(N, normalize(Lp + vec3(0., 0., 1.))), 0.), 70.) * u_lamp.w * exp(-dot(u_lamp.xy - q, u_lamp.xy - q) / (R * R * 9.));
          vec3 hdr = alb * (.48 + .64 * df) + vec3(1., .84, .5) * (u_bur.y * an * dull + 1.1 * bl + 1.3 * hp + u_bur.z * pow(sTH, 30.) * 1.6);
          c = hdr / (1. + hdr * .55) * 1.34;
          c = mix(c, vec3(.43, .31, .07), .35 * (1. - df) * (1. - an));   // the shadow side: #6E4E12
        }
        float edge = clamp(length(vec2(sx.x - s0.x, sy.x - s0.x)) * 2.2, 0., 1.);
        // the Tazhib: before the gold arrives the medallion is an ink drawing on the paper; the gold floods outward
        float gr = u_bur.w * 1.12;
        float gild = 1. - smoothstep(gr - .04, gr, r);
        vec3 ink = mix(col, vec3(.42, .33, .18), .55 * max(edge, mat > 2.5 ? .25 : .08) * s0.y);
        vec3 gold = mix(col, c, s0.y);
        vec3 outc = mix(ink, gold, gild);
        outc += vec3(1., .86, .5) * .55 * exp(-pow((r - gr) / .035, 2.)) * step(.001, u_bur.w) * step(u_bur.w, .999) * s0.y;
        col = mix(col, outc, m);
      }
    }
    // outside the medallion: a soft shadow cast away from the light, and warm light thrown back by the gold
    vec2 l2 = vec2(cos(u_bur.x), sin(u_bur.x));
    vec2 w2 = (q - u_sh.xy) / R;
    float rr = length(w2), rs = length(w2 + l2 * .05);
    if (rr > .845) {   // (the gold disc ends at .85; the rays beyond it are thin)
      col *= 1. - .12 * (1. - smoothstep(.84, .97, rs)) * m;
      float face = max(0., dot(w2 / rr, l2));
      col += vec3(.10, .066, .0) * exp(-(rr - .85) / .16) * pow(face, 3.) * u_bur.w * m;
      // the tarsi': a crown of fine hairline rays, lapis and gold by turns, spreading across the page (as around a
      // manuscript's shamsa); the gold ones on the light's side flash as the burnish turns
      if (rr > 1.06 && rr < 2.8 && u_bur.w > .001 && m > .01) {
        float a = atan(w2.y, w2.x), k = 64., sct = a * k / TAU + .5, t = fract(sct) - .5, idx = mod(floor(sct), 4.);
        float len = idx < .5 ? 2.75 : (idx > 1.5 && idx < 2.5 ? 2.05 : 1.55);
        float reach = 1.02 + (len - 1.02) * u_bur.w;
        float dpx = abs(t) * TAU * rr * R / k;
        float wpx = idx < .5 ? .42 : .30;
        float fe = min(min(q.x - u_org.x, u_org.x + u_org.z - q.x), min(q.y - u_org.y, u_org.y + u_org.w - q.y));
        float line = (1. - smoothstep(wpx, wpx + .85, dpx)) * smoothstep(1.06, 1.22, rr) * (1. - smoothstep(reach * .55, reach, rr)) * smoothstep(20., 36., fe);
        vec2 dir = w2 / rr;
        float lit = pow(max(0., dot(dir, l2)), 8.);
        vec3 rc = mod(idx, 2.) < .5 ? mix(vec3(.66, .48, .13), vec3(1., .88, .52), lit) : vec3(.16, .23, .56);
        col = mix(col, rc, line * (mod(idx, 2.) < .5 ? .5 + .5 * lit : .42) * m);
        // the ray's tip: a tiny gold dot on the long ones
        if (idx < .5) { float ac = floor(sct) * TAU / k; float td = length(w2 - vec2(cos(ac), sin(ac)) * (reach * .9)) * R;
          col = mix(col, vec3(.86, .66, .22) + .3 * lit, (1. - smoothstep(.9, 1.8, td)) * m * u_bur.w * smoothstep(20., 36., fe)); }
      }
    }
  }
  // the glass under the figures: the page colour at .66 over the paper
  col = mix(col, vec3(.984, .965, .922), .66 * (1. - m));
  if (u_wave.y > .001) col += vec3(.035, .026, .009) * exp(-pow((q.x - u_wave.x) / 150., 2.)) * u_wave.y * m;
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`;

export const __hashiya = { APP, HERO, N_CARDS };   // test hook
let cache = null;

export default function hashiya() {
  if (cache) return cache;
  const K = "hashiya", H = `html[data-theme="${K}"]`;
  // palette
  const PAGE = "#F4ECDC", SURF = "#FBF6EB", RAISED = "#FFFBF2", HI = "#F3EBDA";
  const LAPIS = "#17256A", LAPIS_UI = "#24318F", LAPIS_B = "#2E3FAE", NAVCAP = "#283E7E";
  const GOLD = "#C99A2E", GOLD_D = "#A27A1E", GOLD_T = "#7C5A15", GOLD_L = "#F2D58A", SHADOW_G = "#6E4E12", VERM = "#B23A26";
  const TEXT = "#161B33", SOFT = "#34385A", MUTED = "#55536A", DIM = "#5E5B70";
  const SF = "#F1E9D6", SF2 = "#C9C0E0";
  const INK = (a) => `rgba(22,27,51,${a})`, G = (a) => `rgba(201,154,46,${a})`, P = (a) => `rgba(244,236,220,${a})`;
  const MARKAZI = "'Markazi Text', Georgia, serif", SANS = "'Alegreya Sans', 'Inter Tight', system-ui, sans-serif";
  const MONO = "'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace";
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;
  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi] > div`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const FEAT = ["su_requested", "carry_forward", "total_capex"].map((k) => `${H} [data-kpi="${k}"] > div`).join(", ");
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  // the mount: a gold hairline (its light follows the lamp: --edge) and a soft shadow on the paper
  const MOUNT = `0 0 0 1px var(--edge, ${G(.5)}), 0 1px 0 rgba(255,255,255,.7), 0 2px 3px rgba(80,60,20,.08), 0 12px 24px -16px rgba(80,60,20,.30)`;
  const TRIPLE = `0 0 0 1px var(--edge, ${G(.75)}), 0 0 0 2px ${RAISED}, 0 0 0 3px ${LAPIS_UI}, 0 2px 3px rgba(80,60,20,.08), 0 14px 26px -16px rgba(80,60,20,.34)`;

  // ── the vine: log-spiral tendrils with almond leaves climbing a sinuous stem (a static, crisp SVG strip) ──
  const r1 = (n) => Math.round(n * 10) / 10;
  const vine = (stroke, fill, op) => {
    const w = 14, h = 210; let d = "M7 0", leaves = "", curls = "";
    for (let y = 0; y <= h; y += 3) d += `L${r1(7 + 2.6 * Math.sin((y / h) * Math.PI * 4))} ${y}`;
    for (let k = 0; k < 7; k++) {
      const y = 12 + k * 30, x = 7 + 2.6 * Math.sin((y / h) * Math.PI * 4), side = k % 2 ? 1 : -1;
      // an almond leaf
      const tx = x + side * 5.6, ty = y - 6.5;
      leaves += `<path d='M${r1(x)} ${y}Q${r1(x + side * 1.4)} ${r1(y - 6.8)} ${r1(tx)} ${r1(ty)}Q${r1(x + side * 5)} ${r1(y - 1)} ${r1(x)} ${y}Z'/>`;
      // a log-spiral tendril on the other side
      let cd = ""; const ox = x - side * .6, oy = y + 8;
      for (let i = 0; i <= 14; i++) { const th = i * .42, rr = 4.2 * Math.exp(-.16 * th); const px = ox - side * (rr * Math.cos(th) - 4.2) * -1, py = oy - rr * Math.sin(th); cd += `${i ? "L" : "M"}${r1(px)} ${r1(py)}`; }
      curls += `<path d='${cd}'/>`;
    }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><g opacity='${op}'><path d='${d}' fill='none' stroke='${stroke}' stroke-width='.9'/><g fill='none' stroke='${stroke}' stroke-width='.7' stroke-linecap='round'>${curls}</g><g fill='${fill}'>${leaves}</g></g></svg>`)}")`;
  };
  const VINE = vine(GOLD, GOLD, .85), VINE_LIT = vine(GOLD_L, "#FFE9A8", 1);
  // the gold leaf of a rule: a static anisotropic sheen (it catches the light as the element moves over it)
  const LEAF_H = `linear-gradient(90deg, ${GOLD_D}, ${GOLD_L} 18%, ${GOLD} 34%, #E7C46C 52%, ${GOLD_D} 66%, ${GOLD_L} 82%, ${GOLD})`;
  const LEAF_V = LEAF_H.replace("90deg", "180deg");
  // the hero's jadwal: lapis (outer), gold/ink (gilded to the released share), vermilion (inner); right to left
  const rule = (c, i, t, q) => [
    `linear-gradient(${c}, ${c}) right ${i}px top ${i}px / calc(var(--${q}1, 1) * (100% - ${2 * i}px)) ${t}px no-repeat`,
    `linear-gradient(${c}, ${c}) left ${i}px top ${i}px / ${t}px calc(var(--${q}2, 1) * (100% - ${2 * i}px)) no-repeat`,
    `linear-gradient(${c}, ${c}) left ${i}px bottom ${i}px / calc(var(--${q}3, 1) * (100% - ${2 * i}px)) ${t}px no-repeat`,
    `linear-gradient(${c}, ${c}) right ${i}px bottom ${i}px / ${t}px calc(var(--${q}4, 1) * (100% - ${2 * i}px)) no-repeat`].join(", ");
  const goldRule = (i, t) => [
    `${LEAF_H} right ${i}px top ${i}px / calc(var(--g1, 0) * (100% - ${2 * i}px)) ${t}px no-repeat`,
    `${LEAF_V} left ${i}px top ${i}px / ${t}px calc(var(--g2, 0) * (100% - ${2 * i}px)) no-repeat`,
    `${LEAF_H} left ${i}px bottom ${i}px / calc(var(--g3, 0) * (100% - ${2 * i}px)) ${t}px no-repeat`,
    `${LEAF_V} right ${i}px bottom ${i}px / ${t}px calc(var(--g4, 0) * (100% - ${2 * i}px)) no-repeat`].join(", ");
  const goldRuleFull = (i, t) => [
    `${LEAF_H} left ${i}px top ${i}px / calc(100% - ${2 * i}px) ${t}px no-repeat`, `${LEAF_V} left ${i}px top ${i}px / ${t}px calc(100% - ${2 * i}px) no-repeat`,
    `${LEAF_H} left ${i}px bottom ${i}px / calc(100% - ${2 * i}px) ${t}px no-repeat`, `${LEAF_V} right ${i}px top ${i}px / ${t}px calc(100% - ${2 * i}px) no-repeat`].join(", ");
  const FRAME = `radial-gradient(9px circle at var(--pen-x, -40px) var(--pen-y, -40px), rgba(255,246,214,.98), rgba(242,213,138,.55) 45%, transparent 70%), `
    + goldRule(10, 3) + ", " + rule(INK(.38), 11, 1, "p") + ", " + rule("rgba(23,37,106,.78)", 6, 1, "p") + ", " + rule("rgba(178,58,38,.78)", 15, 1, "p");

  cache = {
    key: K, name: "Hashiya", mode: "light", group: "2.0",
    blurb: "A burnished shamsa on gold-flecked paper with a lapis margin. The gilded share of the frame is the DF released.",
    swatch: { side: LAPIS, page: PAGE, hero: "#F6EEDD", accent: GOLD, line: LAPIS_UI },
    fonts: [
      font("Markazi Text", "v2/hashiya-markazi.woff2", "400 700"),
      font("Alegreya Sans", "v2/hashiya-alegreyasans-500.woff2", "500"),
      font("Alegreya Sans", "v2/hashiya-alegreyasans-700.woff2", "700"),
      font("Inter Tight", "v2/inter-tight.woff2", "100 900"),
      font("JetBrains Mono", "v2/jetbrains-mono.woff2", "100 800"),
    ],
    font: { display: SANS, body: SANS, mono: MONO },
    type: {
      display: { fontWeight: 700, letterSpacing: "0" },
      h1: { fontWeight: 700, letterSpacing: "0" }, h2: { fontWeight: 700, letterSpacing: "0" },
      metricXL: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      metric: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      metricSm: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      label: { fontFamily: SANS, fontWeight: 700, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFamily: MONO, fontWeight: 500, fontVariantNumeric: "tabular-nums", letterSpacing: "0" },
    },
    r: { sm: 3, md: 4, lg: 5, xl: 6 },
    brand: { blue: LAPIS_UI, blueBright: LAPIS_B, gold: GOLD, goldDeep: GOLD_D, goldText: GOLD_T, blueText: LAPIS_UI },
    data: { positive: "#2E7D4F", info: "#1F4C9F", warning: "#9C6511", danger: VERM, neutral: "#625E70", violet: "#5E3F94", cyan: "#1F6E7A" },
    dataText: { positive: "#256B43", info: "#1F4C9F", warning: "#83540C", danger: "#9E3220", neutral: MUTED, violet: "#523A80", cyan: "#175F68" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: RAISED, surfaceOver: RAISED, glass: RAISED,
      sidebar: LAPIS, sidebarFg: SF, sidebarFgSoft: SF2, sidebarFgOn: "#FFFFFF", sidebarName: SF,
      sidebarBorder: G(.35), sidebarHover: "rgba(242,213,138,.10)", sidebarLogoFilter: "brightness(0) invert(.88) sepia(.9) saturate(2.6) hue-rotate(-4deg)",
      header: P(.84),
      border: INK(.10), borderStrong: INK(.18), borderAccent: G(.5),
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: RAISED, inputBorder: INK(.16), inputFocus: LAPIS_UI,
      rowAlt: "transparent", rowHover: G(.08), rowActive: "rgba(36,49,143,.08)",
      shadowSm: `0 0 0 1px ${G(.45)}, 0 6px 14px -12px rgba(80,60,20,.35)`,
      shadow: MOUNT,
      shadowLg: `0 0 0 1px ${G(.6)}, 0 24px 44px -24px rgba(80,60,20,.45)`,
      glowSoft: (c) => `0 0 0 1px ${c}99, 0 12px 24px -16px rgba(80,60,20,.4)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 0 0 4px ${c}1F, 0 14px 28px -18px rgba(80,60,20,.45)`,
      wash: "16", washStrong: "26", badge: "1F", ring: "55", glow: "30",
      goldText: GOLD_T, cursorLight: "transparent", cursorLightHero: "transparent", ambient: "none",
      hero: "rgba(251,246,235,0.66)", heroBorder: "transparent",
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: G(.45), heroAccent: LAPIS_UI,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: LAPIS_UI, blueBright: LAPIS_B, gold: GOLD,
    },
    css: chrome2(K, {
      tip: RAISED, navActive: LEAF_H, navShadow: `inset 0 0 0 1px ${GOLD_L}, 0 2px 8px -2px rgba(0,0,0,.45)`, navOn: TEXT,
      rail: VERM, railGlow: "none", railExtra: "border-radius: 0 !important;",
      tile: "transparent", icon: TEXT, hoverIcon: GOLD_L, hoverTile: "transparent", tabOn: GOLD_L,
      tabArt: "",
    }) + livingCss(K, { see: { shell: "transparent", page: P(.32) }, tilt: false, magnet: true })
      + enterCss(K, { rise: 6, ms: 700, step: 45, ease: PEN }) + `
${H} body { background: #EFE6D3 !important; font-variant-numeric: lining-nums; }
${H} .pmo-grid { display: none !important; }
${H} ::selection { background: ${G(.35)}; color: ${TEXT}; }
${H} { --edge: ${G(.5)}; }
/* a canvas shows only once it has drawn (an undrawn WebGL canvas is black); the first live frame fades in */
${H} body > canvas.pmo-living, ${H} .pmo-scan > canvas.pmo-living { opacity: 0; transition: opacity .6s ${PEN}; }
${H}:is([data-living-app="gl"], [data-living-app="2d"], [data-living-app="still"], [data-living-app="paused"]) body > canvas.pmo-living { opacity: 1; }
${H}:is([data-living-hero="gl"], [data-living-hero="2d"], [data-living-hero="still"], [data-living-hero="paused"]) .pmo-scan > canvas.pmo-living { opacity: 1; }
/* Alegreya Sans defaults to oldstyle figures: every figure set in it is lining and tabular */
${H} [style*="Alegreya"], ${H} [style*="Alegreya"] * { font-variant-numeric: lining-nums tabular-nums !important; }
/* the risk register's literal colours, as text, take mineral inks on paper */
${H} [style^="color: rgb(229, 72, 77)"], ${H} [style*="; color: rgb(229, 72, 77)"] { color: #9E3220 !important; text-shadow: none !important; }
${H} [style^="color: rgb(232, 166, 60)"], ${H} [style*="; color: rgb(232, 166, 60)"] { color: #83540C !important; text-shadow: none !important; }
${H} [style^="color: rgb(216, 176, 74)"], ${H} [style*="; color: rgb(216, 176, 74)"] { color: #6E520E !important; text-shadow: none !important; }
${H} [style^="color: rgb(34, 196, 168)"], ${H} [style*="; color: rgb(34, 196, 168)"] { color: #175F68 !important; text-shadow: none !important; }
${H} [style^="color: rgb(201, 154, 46)"], ${H} [style*="; color: rgb(201, 154, 46)"] { color: ${GOLD_T} !important; }
${H} button[style*="color: rgb(156, 101, 17)"], ${H} [style^="color: rgb(156, 101, 17)"], ${H} [style*="; color: rgb(156, 101, 17)"] { color: #83540C !important; }
/* project codes set in monospace take the lapis mono */
${H} button[style*="color: rgb(124, 90, 21)"][style*="font-family: monospace"] { color: ${LAPIS_UI} !important; font-family: ${MONO} !important; font-weight: 500; font-size: 12px !important; }
${H} [style^="color: rgb(74, 155, 224)"], ${H} [style*="; color: rgb(74, 155, 224)"] { color: #1F4C9F !important; }

/* ── the lapis margin: the canvas draws the stone while it is live ── */
${H} [data-sidebar] { background: linear-gradient(180deg, #1B2B78, ${LAPIS} 45%, #111C55) !important; border-right: 0 !important; box-shadow: 2px 0 5px -3px rgba(10,16,50,.35) !important; }
${LIVE} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${LIVE} [data-sidebar] { background: linear-gradient(180deg, #1B2B78, ${LAPIS} 45%, #111C55) !important; } }
/* the jadwal along its edge, and the vine on its outer 14 px (dim); the lit vine follows the light down (mask) */
${H} [data-sidebar]::before { background:
  linear-gradient(90deg, transparent calc(100% - 4px), ${GOLD} calc(100% - 4px) calc(100% - 2px), ${LAPIS} calc(100% - 2px) calc(100% - 1px), ${VERM} calc(100% - 1px)),
  ${VINE} right 5px top 0 / 14px 210px repeat-y; }
${H} [data-sidebar]::after { left: auto; width: 14px; right: 5px; background: ${VINE_LIT} 0 0 / 14px 210px repeat-y;
  -webkit-mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
          mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
  will-change: auto; }
${H} [data-sidebar] > [data-tour="brand"] { border-bottom-color: ${G(.45)} !important; }
${H} [data-sidebar] > [data-tour="account-tools"] { border-top-color: ${G(.45)} !important; }
${H} [data-sidebar] > [data-tour="brand"] div[style*="width: 13px"], ${H} [data-topbar] span[style*="width: 11px"] { background: ${GOLD} !important; opacity: 1 !important; }
${H} [data-sidebar] > [data-tour="brand"] * { color: ${SF}; }
/* the active row: a plate of gold leaf; its sheen is fixed to the window, so it catches the light as the plate moves */
${H} [data-sidebar] [data-nav][aria-current="page"] { background-attachment: fixed !important; background-size: 520px 100% !important; font-weight: 700; }
${H} [data-sidebar] [data-nav][aria-current="page"] svg { stroke: ${TEXT} !important; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 6px !important; bottom: 6px !important; }
${H} [data-sidebar] [data-nav] { border-radius: 3px !important; transition: background-color .3s ${PEN}, color .3s ${PEN} !important; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, rgba(242,213,138,.04), rgba(242,213,138,.13)) !important; color: #FFFFFF !important; }
/* a page change: the gilding wave ends on the active row */
${H}[data-enter-kind="page"] [data-sidebar] [data-nav][aria-current="page"] { animation: hsNavGild 1.2s ${PEN} both; }
@keyframes hsNavGild { 0%, 62% { filter: brightness(1) } 80% { filter: brightness(1.28) } 100% { filter: brightness(1) } }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${GOLD} !important; color: ${LAPIS} !important; box-shadow: 0 0 0 2px ${LAPIS}, 0 4px 10px -4px rgba(0,0,0,.5) !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${GOLD_L}, ${GOLD} 55%, ${GOLD_D}) !important; color: ${TEXT} !important;
  box-shadow: 0 0 0 1.5px ${LAPIS}, 0 0 0 2.5px ${G(.8)} !important; font-family: ${SANS} !important; }
${H} [data-role-label] { background: ${GOLD} !important; color: ${TEXT} !important; border-color: transparent !important; box-shadow: none !important; }
${H} [data-tour="account-tools"] div[style*="opacity: 0.75"], ${H} [data-tour="account-tools"] div[style*="opacity: 0.72"] { opacity: 1 !important; color: ${SF2} !important; }
${H} [data-nav] > div ~ span[style*="min-width"] { background: ${GOLD} !important; color: ${TEXT} !important; box-shadow: 0 0 0 1px ${LAPIS} !important; }
${H} [data-sidebar] [data-tour="account-tools"] button { color: ${SF} !important; border-color: ${G(.4)} !important; background: rgba(255,255,255,.04) !important; }

/* ── phone tab bar (CSS only): a lapis strip, a gold rule gilded to the released share (right to left), a slow sheen ── */
${H} #pmo-bottom-tabs { background: linear-gradient(180deg, #1B2B78, ${LAPIS}) !important; border-top: 0 !important; box-shadow: 0 -6px 18px -10px rgba(10,16,50,.5) !important; }
${H} #pmo-bottom-tabs::before { inset: 0; background:
  linear-gradient(90deg, ${GOLD_D}, ${GOLD_L} 30%, ${GOLD} 60%, ${GOLD_L}) right 0 top 0 / calc(var(--hs-rs, .5) * 100%) 2px no-repeat,
  linear-gradient(${G(.35)}, ${G(.35)}) 0 0 / 100% 2px no-repeat,
  linear-gradient(rgba(178,58,38,.7), rgba(178,58,38,.7)) 0 3px / 100% 1px no-repeat; }
${H} #pmo-bottom-tabs::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 60%; z-index: -1; pointer-events: none;
  background: linear-gradient(100deg, transparent 20%, rgba(242,213,138,.16) 45%, rgba(255,240,200,.28) 50%, rgba(242,213,138,.16) 55%, transparent 80%);
  transform: translate3d(180%, 0, 0); animation: hsTabSheen 14s ${PEN} infinite; will-change: transform; }
@keyframes hsTabSheen { 0%, 64% { transform: translate3d(180%, 0, 0) } 100% { transform: translate3d(-110%, 0, 0) } }
${H} #pmo-bottom-tabs button { color: ${SF} !important; }
${H} #pmo-bottom-tabs button svg { stroke: ${SF} !important; }
${H} #pmo-bottom-tabs button.pmo-hot, ${H} #pmo-bottom-tabs button.pmo-hot svg { color: ${GOLD_L} !important; stroke: ${GOLD_L} !important; }
${H} #pmo-bottom-tabs .pmo-live-dot { background: ${GOLD_L} !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${GOLD} !important; color: ${TEXT} !important; }
${H} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${H} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(14,20,56,.42) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: paper glass, a gold and lapis double rule ── */
${H} [data-topbar] { border-bottom-color: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
  box-shadow: 0 2px 0 -1px rgba(23,37,106,.35) !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: ${LEAF_H}; background-size: 640px 100%; }
${H}[data-enter-kind="page"] [data-topbar]::after, ${H}[data-enter] [data-tour="projects-hero"]::before, ${H}[data-enter] ${PHDR.replace(H + " ", "")}::after { animation: hsPen 1.1s ${PEN} both; }
@keyframes hsPen { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
${H} [data-tour="page-title"] { font-family: ${MARKAZI} !important; font-weight: 600 !important; font-size: 27px !important; letter-spacing: 0 !important; line-height: 1.05 !important; color: ${TEXT} !important; }
${H} [data-pt="toolbar"] { background: ${P(.92)} !important; }

/* ── the dashboard header: a page in its jadwal; the canvas paints the paper and the shamsa ── */
${H} [data-tour="hero"] { background: #F6EEDD !important; border: 0 !important; box-shadow: 0 1px 0 rgba(255,255,255,.7), 0 3px 4px rgba(80,60,20,.08), 0 22px 40px -26px rgba(80,60,20,.45) !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding: 70px 44px 70px 44px !important; } }
@media (min-width: 1600px) { ${H} [data-tour="hero"] { padding: 82px 52px !important; } }
/* phones: the canvas paints only the 236 px stage at the top (sharper, cheaper); it feathers into the paper below */
@media (max-width: 719px) { ${H} [data-tour="hero"] > .pmo-scan > canvas.pmo-living { height: 248px !important; bottom: auto !important;
  -webkit-mask: linear-gradient(#000 78%, transparent); mask: linear-gradient(#000 78%, transparent); } }
/* narrower windows: the CPI and SPI captions break after the middle dot, so the shamsa keeps its room */
@media (min-width: 900px) and (max-width: 1439px) { ${H} [data-tour="hero-cpi-hint"] { max-width: 86px; } ${H} [data-tour="hero-spi-hint"] { max-width: 106px; } }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
${H} [data-tour="hero"] > .pmo-scan::after { inset: 0; z-index: 1; background: ${FRAME}; border-radius: inherit; }
${H}[data-hs-pre] [data-tour="hero"] > .pmo-scan { --p1: 0; --p2: 0; --p3: 0; --p4: 0; --g1: 0; --g2: 0; --g3: 0; --g4: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; z-index: 2; }
${H} [data-tour="hero"] .pmo-verdict { font-family: ${MARKAZI} !important; font-weight: 600 !important; font-size: 36px !important; line-height: 1 !important; letter-spacing: 0 !important; }
${H} .pmo-verdict::before { animation: none; opacity: .12; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.6s ease-in-out infinite; }
/* the climax of the Tazhib: one 400 ms burnished sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${H}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2), ${H}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${H}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: currentColor; background: linear-gradient(100deg, var(--hc, ${LAPIS_UI}) 0 36%, #5C420C 44%, #3E2C06 50%, #5C420C 56%, var(--hc, ${LAPIS_UI}) 64% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; background-color: var(--hc, ${LAPIS_UI}); }
${H}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: hsSweep .4s linear both; }
${H}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { --hc: ${TEXT}; color: transparent !important; animation: hsSweep .4s linear .12s both; }
${H}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { --hc: ${TEXT}; color: transparent !important; animation: hsSweep .4s linear .24s both; }
${H}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${MUTED}; }
@keyframes hsSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── the projects strip and the project header: paper glass in a jadwal ── */
${H} [data-tour="projects-hero"] { background: rgba(251,246,235,.66) !important; border-color: transparent !important; box-shadow: 0 0 0 1px ${G(.55)}, 0 2px 3px rgba(80,60,20,.07), 0 16px 30px -22px rgba(80,60,20,.4) !important; }
${H} [data-tour="projects-hero"]::before { inset: 5px; border-radius: 3px; background: none; box-shadow: inset 0 0 0 1px ${G(.75)}, inset 0 0 0 3px rgba(251,246,235,.4), inset 0 0 0 4px rgba(23,37,106,.4); }
${PHDR} { background: rgba(251,246,235,.66) !important; }
${PHDR}::after { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${goldRuleFull(9, 2)}, ${rule("rgba(23,37,106,.6)", 5, 1, "x")}, ${rule("rgba(178,58,38,.6)", 13, 1, "x")}; }
${PHDR} > * { position: relative; z-index: 1; }
${H} [data-tour="detail-hero"] h2 { font-family: ${MARKAZI} !important; font-weight: 600 !important; font-size: 32px !important; letter-spacing: 0 !important; line-height: 1.08 !important;
  background: ${LEAF_H} right bottom / 100% 1.5px no-repeat; padding-bottom: 6px; display: inline-block; }
${H}[data-enter] [data-tour="detail-hero"] h2 { animation: hsUnder 1s ${PEN} .2s backwards; }
@keyframes hsUnder { from { background-size: 0% 1.5px } }
${H} [data-tour="detail-approved"] div[style*="color: rgb(201, 154, 46)"], ${H} [data-tour="detail-approved"] div[style*="color: rgb(36, 49, 143)"] { color: ${LAPIS_UI} !important; }

/* ── KPI cards: manuscript panels. Gold hairline (lit by the lamp), the featured three in a triple jadwal; a tilting
   backplate (sheen and bevel) behind flat figures; a burnished spotlight ── */
${CARDS} { background-color: ${SURF} !important; background-image: linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,0) 34%) !important; box-shadow: ${MOUNT} !important; isolation: isolate; transform: none !important;
  transition: box-shadow .4s ${PEN} !important; }
${FEAT} { box-shadow: ${TRIPLE} !important; }
${each(CARDS, "::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(125deg, rgba(255,255,255,.0) 30%, rgba(255,247,222,.75) 46%, rgba(255,255,255,0) 60%) calc(50% + var(--tilt-y, 0deg) * 40) 0 / 260% 100% no-repeat,
    linear-gradient(180deg, rgba(255,255,255,.6), transparent 22%, transparent 80%, rgba(162,122,30,.07));
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 rgba(162,122,30,.12);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${each(CARDS, "::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(170px circle at var(--spot-x, 50%) var(--spot-y, 0%), ${G(.09)}, transparent 70%); opacity: 0; transition: opacity .45s ${PEN}; }
${H} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${H} [data-tour="health-cards"] > div > div[data-spot]::after, ${H} [data-kpi] > div[data-spot]::after { opacity: 1; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
@media (max-width: 1599px) { ${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .05em !important; } }
${H} .pmo-near[style*="0px 0px 0px 4px"] { box-shadow: 0 0 0 1.5px ${LAPIS_UI}, 0 0 0 4px rgba(36,49,143,.14), 0 14px 26px -16px rgba(80,60,20,.4) !important; }
@media (hover: hover) and (pointer: fine) {
  ${H} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; bottom: 8px; right: 8px; width: 24px !important; height: 24px !important; opacity: 0 !important; background: ${RAISED} !important; border-color: ${G(.5)} !important; z-index: 2; }
  ${H} .pmo-near:hover > div > button[aria-label^="Edit "], ${H} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* the dashboard gaps widen so the paper and its gold show between the panels */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
${H} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 24px !important; } }
${H} .raci-card { background: ${SURF} !important; }
/* entrances run right to left (the rightmost card first) */
${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${H}[data-enter] [data-tour="kpi-strip"] > div:nth-last-child(${i}), ${H}[data-enter] [data-tour="health-cards"] > div:nth-last-child(${i}) { animation-delay: ${(i - 1) * 45}ms; }`).join("\n")}

/* ── tooltips: solid paper with a gold rule ── */
${H} [role="tooltip"], ${H} .recharts-tooltip-wrapper > div { background: ${RAISED} !important; border: 1px solid ${G(.6)} !important; border-top: 2px solid ${GOLD} !important; border-radius: 4px !important;
  box-shadow: 0 18px 36px -18px rgba(80,60,20,.45) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── tab strip: a gold-leaf indicator (its sheen is fixed to the window, so it catches light as it glides) over a lapis rule ── */
${H} [data-tour="tab-strip"] { background: radial-gradient(130% 170% at 40% 50%, ${P(.86)} 55%, ${P(.6)} 80%, transparent); border-radius: 8px; border-bottom-color: rgba(23,37,106,.25) !important; }
${H} [data-tour="tab-strip"] > div:last-child { background: ${LEAF_H} !important; background-attachment: fixed !important; background-size: 420px 100% !important; height: 3px !important;
  box-shadow: 0 1px 0 ${LAPIS_UI} !important; transition: left .7s ${PEN}, width .7s ${PEN} !important; }
${H} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; }
${H} [data-tour="tab-strip"] button[data-tab][aria-selected="true"] { color: ${TEXT} !important; }
${H}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: hsTabGild .7s ${PEN} both; }
@keyframes hsTabGild { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
/* loose page text sits on a soft paper plate */
${H} .pmo-page h2, ${H} .pmo-page h3 { text-shadow: 0 0 10px ${P(.95)}, 0 0 2px ${P(.95)}; }

/* ── tables: a ledger under a gold and lapis double rule ── */
${H} .pmo-page table { background-color: ${SURF}; }
${H} table thead th { background: ${HI} !important; color: ${LAPIS_UI} !important; font-family: ${SANS} !important; font-weight: 700 !important;
  text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important; line-height: 1.15 !important;
  box-shadow: inset 0 -1px 0 ${GOLD}, inset 0 -2px 0 ${HI}, inset 0 -3px 0 ${LAPIS_UI} !important; border-bottom-color: transparent !important; }
${H} table tbody td { border-bottom-color: ${INK(.07)} !important; }
${H} table tbody tr > td:first-child { background-image: ${LEAF_V}; background-size: 0 100%; background-position: 0 0; background-repeat: no-repeat; transition: background-size .3s ${PEN}, background-color .3s ${PEN} !important; }
${H} table tbody tr:hover > td { background-color: ${G(.07)}; }
${H} table tbody tr:hover > td:first-child { background-size: 3px 100%; }
${H} table td, ${H} table th { font-variant-numeric: lining-nums tabular-nums; }
${H} table td[style*="monospace"], ${H} table td [style*="JetBrains"], ${H} table td[style*="JetBrains"], ${H} table td code, ${H} [data-tour="detail-hero"] div[style*="monospace"], ${H} [data-tour="detail-hero"] div[style*="JetBrains"] { color: ${LAPIS_UI} !important; font-weight: 500; }

/* ── charts: lapis, gold, vermilion, pistachio; the line inks in left to right on a gold underline ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: ${G(.22)} !important; stroke-dasharray: 1 4 !important; }
${H} .recharts-cartesian-grid-vertical, ${H} .recharts-cartesian-axis-line { display: none; }
${H} .recharts-cartesian-axis-tick-line { stroke: ${G(.35)}; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums lining-nums; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { stroke-width: 2px; stroke-linecap: round; filter: drop-shadow(0 1.6px 0 ${G(.75)}); }
${H} #pmoActualFill stop:first-child { stop-opacity: .2; }
${H} #pmoPlannedFill stop { stop-color: ${GOLD}; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .16; }
${H} .recharts-sector { stroke: ${SURF}; stroke-width: 2px; }
${H} .recharts-reference-line line { stroke: ${VERM} !important; stroke-dasharray: 4 3; }
${H} .recharts-tooltip-cursor { fill: ${G(.08)} !important; stroke: ${G(.35)}; }
${H} .recharts-area-dot circle:last-of-type, ${H} .recharts-line-dots circle:last-of-type { fill: ${GOLD} !important; stroke: ${RAISED} !important; stroke-width: 2px; }
${H}[data-enter] .recharts-line-curve, ${H}[data-enter] .recharts-area-curve, ${H}[data-enter] .recharts-area-area, ${H}[data-enter] .recharts-bar-rectangles { animation: hsInk .9s ${PEN} .1s backwards; }
@keyframes hsInk { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a burnish passes along the gold underline every 16 s (a small element on the line's own path: no SVG repaint) */
${H} .hs-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(242,213,138,0), rgba(255,240,196,.95) 80%, #FFF6DA); box-shadow: 0 0 6px 1px ${G(.6)};
  offset-rotate: auto; offset-anchor: 100% 0%; offset-distance: 0%; }
${H} .hs-bead.hs-go { will-change: transform, opacity; animation: hsBead 3.2s ${PEN} 1 both; }
@keyframes hsBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 86% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }
/* the brand colour where the app uses it as a data series: lapis */
${H} .pmo-page div[style*="background: linear-gradient(90deg, rgb(36, 49, 143)"]:not([data-tour="tab-strip"] > div) { background: linear-gradient(90deg, ${LAPIS_UI}, ${GOLD}) !important; }

/* ── buttons: the lapis primary is magnetic; every button presses to .98 ── */
${H} button { transition: scale .3s ${PEN}, background-color .2s, color .2s, box-shadow .3s !important; }
${H} button:active { scale: .98; }
${H}[data-calm] button:active { scale: none; }
${H} button[style*="background: rgb(36, 49, 143)"] { color: #FFFFFF !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 0 ${G(.6)}, 0 8px 18px -10px rgba(23,37,106,.6) !important; }
${H} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${P(.8)} !important; }

/* ── reduced motion: gilded and still ── */
${H}[data-calm] #pmo-bottom-tabs::after, ${H}[data-calm] .hs-bead { animation: none !important; }
${H}[data-calm] .hs-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-tour="hero"] { padding: 236px 22px 24px !important; }
  ${H} [data-tour="page-title"] { font-size: 23px !important; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${H} [data-tour="detail-hero"] h2 { font-size: 25px !important; }
  ${H} [data-sidebar]::after { display: none; }
}
@media (forced-colors: active), print {
  ${H} [data-tour="hero"] > .pmo-scan::after, ${PHDR}::after, ${each(CARDS, "::before")}, ${H} .hs-bead { display: none !important; }
}
`,
    live(o) {
      pointer(o);
      const A = alive(o, { see: PAGE, tiltMax: 2, tilt: '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div', magnet: 'button[style*="background: rgb(36, 49, 143)"]' });
      world(o);
      try { if (window.__pmoHashiya) window.__pmoHashiya.layers = () => A.layers; } catch {}
    },
  };
  return cache;
}

// ── the world: measurement, data, the lamp, the moment ─────────────────────────────────────────────────────────────
function world(o) {
  if (typeof document === "undefined") return;
  const DOC = document, html = DOC.documentElement;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  const Z = [0, 0, 0, 0];
  const TAU = Math.PI * 2;
  const S = {
    cards: [], pads: [], side: Z, navr: Z, main: Z, hero: null, scan: null, shp: null, st: new Map(), lastF: -1, vals: null,
    lamp: { x: innerWidth * .6, y: innerHeight * .4, tx: 0, ty: 0, moved: -1e9, tt: -1e9, tpx: 0, tpy: 0, w: .8 },
    wave: { t0: -1e9, small: false, endY: 0 },
    share: .5, shareT: .5, shareCss: -1, phi: Math.PI / 4, vel: 0, scrollY: 0,
    focus: { el: null, a: 0, rec: null },
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 }, frameKey: "",
  };
  const KEY = "pmo-v2-moment-hashiya";
  let done = false; try { done = !!sessionStorage.getItem(KEY); } catch {}
  if (done || window.__PMO_SIM__ || calm()) S.moment.state = "done";
  else html.setAttribute("data-hs-pre", "");

  // ── data: the share of the DF Recommended budget already released (the gilded share of the frame) ──
  const take = (d) => {
    if (!d) return;
    let v = d.releasedShare != null ? +d.releasedShare : (+d.df_recommended_total > 0 ? (+d.budget_consumed || 0) / +d.df_recommended_total : NaN);
    if (isFinite(v)) S.shareT = Math.max(0, Math.min(1, v));
    if (calm() || S.moment.state === "wait") { S.share = S.shareT; }
  };
  addEventListener("pmo:portfolio", (e) => take(e.detail));
  if (window.__PMO_PORTFOLIO__) take(window.__PMO_PORTFOLIO__);
  try {
    const f0 = window.fetch;
    if (f0 && !f0.__hashiya) {
      const tap = function (input) {
        const p = f0.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input && input.url) || "";
          if (/portfolio_dashboard/.test(url)) p.then((r) => { try { r.clone().json().then((j) => take(Array.isArray(j) ? j[0] : j)).catch(() => {}); } catch {} }).catch(() => {});
        } catch {}
        return p;
      };
      tap.__hashiya = true; window.fetch = tap;
    }
  } catch {}

  // ── measurement (layout reads only here; scheduled, never per frame) ──
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"]';
  const SURFS = ["rgb(251, 246, 235)", "rgb(255, 251, 242)", "rgb(243, 235, 218)"];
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
    return rr > l ? { left: l, top: t, width: rr - l, height: b - t, right: rr, bottom: b } : null;
  };
  function scan() {
    scCache = new WeakMap();
    const t0 = now(); S.nScan = (S.nScan || 0) + 1; S.scanAt = t0;
    const vh = innerHeight, vw = innerWidth;
    const side = DOC.querySelector("[data-sidebar]");
    let sideR = 0;
    if (side) {
      const r = side.getBoundingClientRect();
      const visible = r.right > 4 && r.left < vw - 4 && r.width > 40;
      S.side = visible ? [r.left, r.top, r.width, r.height] : Z; if (visible) sideR = r.right;
      const rows = side.querySelectorAll("[data-nav]"), nav = side.querySelector("nav");
      if (visible && rows.length && nav) {
        const nr = nav.getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
        S.navr = [r.left, nr.top - 4, r.width, Math.max(nr.bottom, Math.min(r.bottom, last.bottom + 10)) - nr.top + 4];
      } else S.navr = Z;
      const act = side.querySelector('[data-nav][aria-current="page"]');
      if (act) { const ar = act.getBoundingClientRect(); S.wave.endY = ar.top + ar.height / 2; }
    } else { S.side = S.navr = Z; }
    const top = DOC.querySelector("[data-topbar]"); const tb = top ? top.getBoundingClientRect().bottom : 0;
    S.main = [sideR, tb, vw - sideR, vh - tb];
    S.hero = null; S.scan = null; S.pads = []; S.shp = null;
    const hero = DOC.querySelector('[data-tour="hero"]');
    if (hero) {
      const hr = hero.getBoundingClientRect();
      if (hr.height && hr.bottom > -40 && hr.top < vh + 40) {
        S.hero = rec(hero, hr);
        const sc = hero.querySelector(":scope > .pmo-scan"); if (sc) S.scan = rec(sc, sc.getBoundingClientRect());
        const v = hero.querySelector(".pmo-verdict"), vb = v && v.closest('[data-tour="hero"] > div');
        const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot = DOC.querySelector('[data-tour="hero-total"]');
        const boxes = [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot].map((b) => { const tb2 = textBox(b); return tb2 ? rec(b, tb2) : null; });
        S.pads = boxes;
        // the shamsa: the free gap right of the verdict's text (desktop), a stage at the top (phone)
        if (vw <= 719) {
          const R = Math.min(94, hr.width * .3);
          S.shp = { dx: hr.width / 2, dy: 118, R, mode: 1 };
        } else if (vb && boxes[0]) {
          const vr = vb.getBoundingClientRect(); const div = vb.nextElementSibling;
          const right = div ? div.getBoundingClientRect().left : vr.right;
          const x0 = boxes[0].x + boxes[0].w + 18, x1 = right - 16, gap = x1 - x0;
          if (gap >= 120) {
            const R = Math.min(gap * .44, hr.height / 2 - 24);
            S.shp = { dx: (x0 + x1) / 2 - hr.left, dy: hr.height / 2, R, mode: 1 };
          } else {
            const R = Math.min(hr.height * .62, 120);
            S.shp = { dx: hr.width - 16, dy: hr.height - 14, R, mode: 2 };
          }
        }
        // the frame geometry for the perimeter path
        S.fw = hr.width - 20; S.fh = hr.height - 20;
      }
    }
    // surfaces: the named cards plus every top-level paper surface inside the page (mount shadows, edge light)
    const set = new Set(DOC.querySelectorAll(FIXED_CARDS));
    const page = DOC.querySelector(".pmo-page");
    if (page) for (const el of page.querySelectorAll("div")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg) continue;
      if (SURFS.some((c) => bg.indexOf(c) === 0)) set.add(el);
    }
    const PH = DOC.querySelector('[data-tour="detail-hero"]'); if (PH && PH.parentElement) set.add(PH.parentElement);
    const all = [];
    for (const el of set) {
      if (el.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 110 || r.height < 50) continue;
      all.push({ el, r });
    }
    const tops = all.filter((a) => !all.some((b) => b !== a && b.el.contains(a.el)));
    const list = [];
    for (const { el, r } of tops) { if (r.bottom < -vh * .6 || r.top > vh * 1.6 || r.right < 0 || r.left > vw) continue; list.push(rec(el, r)); }
    const dist = (c) => (c.y + c.h < 0 ? -(c.y + c.h) : c.y > vh ? c.y - vh : 0);
    list.sort((a, b) => dist(a) - dist(b));
    S.cards = list.slice(0, N_CARDS);
    if (S.focus.el) S.focus.rec = S.cards.find((c) => c.el === S.focus.el) || null;
    observe();
    if (S.onScan) S.onScan();
    S.frameKey = "";   // the frame lengths are rewritten
    S.scanMs = (S.scanMs || 0) + now() - t0;
  }
  let scanT = 0, scanRaf = 0;
  const scanSoon = (ms = 200) => { if (scanT && ms > 60) return; clearTimeout(scanT); scanT = setTimeout(() => { scanT = 0; if (!scanRaf) scanRaf = requestAnimationFrame(() => { scanRaf = 0; scan(); }); }, ms); };
  let ro = null; const watched = new Set();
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
    S.vel = Math.max(-1, Math.min(1, S.vel + (y - prev) / 260)); S.scrollY = y;
    if (now() - lastScan > 700) { lastScan = now(); scanSoon(260); }
  }, { passive: true, capture: true });
  // a page change: the gilding wave runs right to left and ends on the active row; a tab change: a smaller wave
  new MutationObserver((list) => {
    for (const m of list) if (m.target.getAttribute && m.target.getAttribute("aria-current") === "page") { S.wave.t0 = now(); S.wave.small = false; scanSoon(60); setTimeout(() => scanSoon(0), 1150); break; }
  }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  DOC.addEventListener("click", (e) => { const t = e.target && e.target.closest && e.target.closest("[data-tab]"); if (t) { S.wave.t0 = now(); S.wave.small = true; setTimeout(() => scanSoon(0), 700); } }, { capture: true, passive: true });
  // the card under a fine pointer (from the engine's spotlight) or held 450 ms on a phone: its margin flakes catch light
  const TILTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
  if (!coarse) {
    new MutationObserver(() => {
      const el = DOC.querySelector("[data-spot]"); const c = el && el.matches(TILTS) ? el : null;
      if (c !== S.focus.el) { S.focus.el = c; S.focus.rec = c ? (S.cards.find((k) => k.el === c) || null) : null; }
    }).observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["data-spot"] });
    addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; S.lamp.tx = e.clientX; S.lamp.ty = e.clientY; S.lamp.moved = now(); }, { passive: true });
  } else {
    let lp = 0;
    addEventListener("touchstart", (e) => {
      const t = e.touches[0]; if (!t) return;
      S.lamp.tpx = t.clientX; S.lamp.tpy = t.clientY; S.lamp.tt = now();
      const card = e.target && e.target.closest && e.target.closest(TILTS);
      clearTimeout(lp); if (card) lp = setTimeout(() => { S.focus.el = card; S.focus.rec = S.cards.find((k) => k.el === card) || null; }, 450);
    }, { passive: true });
    addEventListener("touchmove", (e) => { const t = e.touches[0]; if (!t) return; S.lamp.tpx = t.clientX; S.lamp.tpy = t.clientY; S.lamp.tt = now(); clearTimeout(lp); }, { passive: true });
    const up = () => { clearTimeout(lp); S.focus.el = null; S.focus.rec = null; };
    addEventListener("touchend", up, { passive: true }); addEventListener("touchcancel", up, { passive: true });
  }

  // ── the moment: Tazhib (3 s at most) ──
  const LEN = 3000;
  const resolve = () => { const M = S.moment; if (M.state !== "run") return; M.state = "stop"; M.stopAt = now(); M.from = Math.min(LEN, now() - M.t0); };
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, resolve, { passive: true });
  const mt = () => { const M = S.moment; if (M.state === "run") return Math.min(LEN, now() - M.t0); if (M.state === "stop") return Math.min(LEN, M.from + (LEN - M.from) * Math.min(1, (now() - M.stopAt) / 300)); return M.state === "done" ? LEN : 0; };
  const finish = () => { const M = S.moment; if (M.state === "done") return; M.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} setTimeout(() => html.removeAttribute("data-hs-sweep"), 900); };
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // the perimeter path of the frame, from the top-right corner right to left (top, left side, bottom, right side)
  const edges = (L, W, Hh) => [Math.max(0, Math.min(1, L / W)), Math.max(0, Math.min(1, (L - W) / Hh)), Math.max(0, Math.min(1, (L - W - Hh) / W)), Math.max(0, Math.min(1, (L - 2 * W - Hh) / Hh))];
  const penAt = (L, W, Hh) => {   // the pen tip in the frame's px (relative to the hero's top-left, inset 10)
    if (L <= W) return [10 + W - L, 10];
    if (L <= W + Hh) return [10, 10 + (L - W)];
    if (L <= 2 * W + Hh) return [10 + (L - W - Hh), 10 + Hh];
    return [10 + W, 10 + Hh - (L - 2 * W - Hh)];
  };
  function writeFrame(pen, gold, tip) {
    const el = S.scan && S.scan.el; if (!el || !S.fw) return;
    const W = S.fw, Hh = S.fh, P = 2 * (W + Hh);
    const p = edges(pen * P, W, Hh), g = edges(Math.min(pen, gold) * P, W, Hh);
    const key = p.map((x) => x.toFixed(3)).join() + "|" + g.map((x) => x.toFixed(3)).join() + "|" + (tip ? 1 : 0);
    if (key === S.frameKey) return; S.frameKey = key;
    for (let i = 0; i < 4; i++) { el.style.setProperty("--p" + (i + 1), p[i].toFixed(4)); el.style.setProperty("--g" + (i + 1), g[i].toFixed(4)); }
    if (tip && pen < 1) { const [x, y] = penAt(pen * P, W, Hh); el.style.setProperty("--pen-x", x.toFixed(1) + "px"); el.style.setProperty("--pen-y", y.toFixed(1) + "px"); }
    else { el.style.removeProperty("--pen-x"); el.style.removeProperty("--pen-y"); }
  }

  // ── per frame: everything the shaders read, computed once a frame from cached rects (no layout) ──
  const cur = (c) => (c ? [c.x, c.y - (stOf(c.sc) - c.st0), c.w, c.h] : Z);
  let lastT = now(), lyQ = -1, sideEl = null;
  function frame() {
    const t = now(); if (S.vals && t - S.lastF < 4) return S.vals; const dt = Math.min(.1, (t - lastT) / 1000); lastT = t; S.lastF = t;
    const still = calm();
    const sec = still ? 18 : (t - T0) / 1000;
    if (S.scanAt == null) scan();
    const hero = cur(S.hero), sc = S.scan ? cur(S.scan) : hero;
    const M = S.moment;
    if (M.state === "wait") {
      if (still || window.__PMO_SIM__) { M.state = "done"; html.removeAttribute("data-hs-pre"); }
      else if (hero[2] > 1 && hero[1] < innerHeight && hero[1] + hero[3] > 0 && (html.getAttribute("data-living-hero") === "gl" || t - T0 > 2600)) { M.state = "run"; M.t0 = t; html.removeAttribute("data-hs-pre"); }
    }
    const tm = mt();
    if ((M.state === "run" || M.state === "stop") && tm >= LEN) finish();
    if ((M.state === "run" || M.state === "stop") && !M.swept && tm > 2150) { M.swept = true; html.setAttribute("data-hs-sweep", ""); }
    // the released share eases to the data over 4 s
    S.share += (S.shareT - S.share) * (still ? 1 : 1 - Math.exp(-dt / 1.3));
    if (Math.abs(S.share - S.shareCss) > .004) { S.shareCss = S.share; html.style.setProperty("--hs-rs", S.share.toFixed(3)); S.frameKey = ""; }
    // the frame: the pen paints the rules (0-1.2 s), the gold runs to the released share
    const pen = M.state === "wait" ? 0 : M.state === "done" ? 1 : ease(Math.min(1, tm / 1200));
    writeFrame(pen, S.share, M.state === "run" || M.state === "stop");
    const gild = M.state === "wait" ? 0 : M.state === "done" ? 1 : ease(Math.max(0, Math.min(1, (tm - 1200) / 800)));
    // the lamp: follows a fine pointer (160 ms); otherwise it is carried slowly across the page; on phones a touch
    // places it for 600 ms and scrolling speed lifts it
    const Lm = S.lamp, vw = innerWidth, vh = innerHeight;
    // idle: a slow figure of eight; while the header is on screen it is carried along the header's band, so the
    // flakes of the page in the frame catch it in turn and the shamsa's burnish turns to face it
    let tx = vw * (.5 + .44 * Math.sin(sec * .072)), ty = vh * (.42 + .3 * Math.sin(sec * .101 + 1.1)), k = 1 - Math.exp(-dt / 1.1), w = .9;
    if (hero[2] > 1 && hero[1] + hero[3] > 0 && hero[1] < vh) { ty = hero[1] + hero[3] * (.5 + .55 * Math.sin(sec * .113 + .6)); }
    if (!coarse && t - Lm.moved < 5000) { tx = Lm.tx; ty = Lm.ty; k = 1 - Math.exp(-dt / .16); w = 1; }
    if (coarse) {
      S.vel *= Math.exp(-dt / .35);
      ty = vh * (.5 - .35 * S.vel) + vh * .2 * Math.sin(sec * .09); w = .7 + .3 * Math.min(1, Math.abs(S.vel) * 2);
      if (t - Lm.tt < 600) { tx = Lm.tpx; ty = Lm.tpy; k = 1 - Math.exp(-dt / .08); w = 1; }
    }
    if (still) { tx = vw * .34; ty = vh * .3; k = 1; w = .8; }
    Lm.x += (tx - Lm.x) * k; Lm.y += (ty - Lm.y) * k; Lm.w += (w - Lm.w) * (still ? 1 : 1 - Math.exp(-dt / .4));
    const lamp = [Lm.x, Lm.y, coarse ? 150 : 160, Lm.w];
    // the lit vine follows the lamp's height (written on the sidebar only, in 6 px steps)
    if (!coarse) {
      if (!sideEl || !sideEl.isConnected) sideEl = DOC.querySelector("[data-sidebar]");
      const ly = Math.round(Lm.y / 6) * 6;
      if (sideEl && ly !== lyQ) { lyQ = ly; sideEl.style.setProperty("--hs-ly", ly + "px"); }
    }
    // the shamsa: centre, radius; the burnish turns toward the pointer (else it turns slowly by itself)
    let sh = Z;
    if (S.shp && hero[2] > 1) sh = [hero[0] + S.shp.dx, hero[1] + S.shp.dy, S.shp.R, S.shp.mode];
    if (S.dbg && S.dbg.noSh) sh = Z;
    // at rest the light walks slowly round the medallion (one turn in 26 s), from wherever the pointer left it
    if (t - Lm.moved < 5000 || S.idlePhi == null) S.idlePhi = S.phi; else S.idlePhi += dt * TAU / 26;
    let phiT;
    if (still) phiT = -Math.PI / 4;
    else if (coarse) phiT = S.scrollY * .007 + sec * .12;
    else if (sh[2] > 1) phiT = t - Lm.moved < 5000 ? Math.atan2(Lm.y - sh[1], Lm.x - sh[0]) : S.idlePhi;
    else phiT = sec * TAU / 30;
    let dphi = ((phiT - S.phi) % TAU + TAU * 1.5) % TAU - Math.PI;
    S.phi += still ? dphi : dphi * (1 - Math.exp(-dt / .22));
    let sweep = 0, phi = S.phi;
    if (M.state === "run" || M.state === "stop") { const sp = Math.max(0, Math.min(1, (tm - 2000) / 600)); if (sp > 0 && sp < 1) { sweep = Math.sin(Math.PI * sp); phi += Math.PI * ease(sp); } }
    // the gilding wave (1.2 s): from the right edge of the window, right to left, to the active row
    const age = (t - S.wave.t0) / 1000;
    const x0 = S.side[2] > 1 ? S.side[0] + S.side[2] * .5 : 0;
    const wv = still || age > 1.2 ? [0, 0, 0, 0] : [vw + 120 - ease(age / 1.2) * (vw + 120 - x0), (S.wave.small ? .55 : 1) * Math.sin(Math.PI * Math.min(1, age / 1.2)), S.wave.endY, 0];
    // the slow passing light: a broad band crossing the page diagonally (two bands 1400 px apart, 9 s per crossing);
    // the sheen down the lapis (one pass in 11 s, then a rest)
    const BD = [.83, .56];
    const span = BD[0] * vw + BD[1] * vh;
    const band = still ? [BD[0], BD[1], span * .42, .55] : [BD[0], BD[1], -300 + ((sec * 155) % 1400), coarse ? .85 : .75];
    const sp = (sec % 11) / 11;
    const sun = still ? [vh * .3, .5, 0, 0] : [-260 + sp * 1.25 * (vh + 520), Math.sin(Math.PI * Math.min(1, sp * 1.25)) * .9, 0, 0];
    // the held card
    const F = S.focus; const ftgt = F.el && !still ? 1 : 0; F.a += (ftgt - F.a) * (1 - Math.exp(-dt / .18));
    S.vals = { hero, sc, sh, lamp, wv, band, sun, bur: [phi, 1, sweep, gild], fc: F.rec ? cur(F.rec) : Z, fa: F.a };
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  const heroLive = () => { const s = html.getAttribute("data-living-hero"); return s === "gl" || s === "still" || s === "paused"; };
  const common = { u_lamp: v("lamp"), u_wave: v("wv"), u_band: v("band"), u_sun: v("sun") };
  const appU = { ...common, u_side: () => (frame(), S.side), u_navr: () => S.navr, u_main: () => S.main, u_hero: v("hero"),
    u_skip: () => [heroLive() ? 1 : 0, 0, 0, 0], u_fc: v("fc"), u_fa: v("fa") };
  for (let i = 0; i < N_CARDS; i++) appU["u_c" + i] = () => (frame(), cur(S.cards[i]));
  const heroU = { ...common, u_org: () => { const s = frame().sc; return [s[0], s[1], s[2], s[3]]; }, u_sh: v("sh"), u_bur: v("bur") };
  ["u_pv", "u_pc", "u_ps", "u_pt"].forEach((n, i) => { heroU[n] = () => (frame(), cur(S.pads[i])); });

  try { window.__pmoHashiya = { dbg: (d) => { S.dbg = d; }, vals: () => ({ ...frame(), side: S.side, main: S.main, cards: S.cards.map(cur), pads: S.pads.map(cur), shp: S.shp, moment: S.moment.state, share: S.share, nScan: S.nScan, scanMs: Math.round(S.scanMs || 0) }) }; } catch {}
  const appL = layer({ where: "app", fragment: APP(coarse), uniforms: appU, still: 18, fallback: "#EFE6D3", scale: coarse ? 0.55 : 0.55, budget: coarse ? 220000 : 900000 });
  layer({ where: "hero", fragment: HERO(coarse), uniforms: heroU, still: 18, scale: coarse ? 2.0 : 1.0, budget: coarse ? 180000 : 420000 });
  scanSoon(50);
  // without a live layer (no WebGL, reduced motion) the frame and the moment are still clocked, once a second
  setInterval(() => { if (!DOC.hidden && now() - S.lastF > 1500) frame(); }, 1000);
  // phones: the canvas rests while the drawer is open over it
  S.onScan = () => { if (!coarse || !appL) return; const open = S.side[2] > 1; if (open !== S.drawer) { S.drawer = open; open ? appL.pause() : appL.resume(); } };
  // every card's gold hairline takes the lamp's light (twice a second, quantised: a card repaints only when it changes)
  setInterval(() => {
    if (DOC.hidden) return;
    const f = S.vals; if (!f) return;
    for (const c of S.cards) {
      const r = cur(c); const dx = Math.max(r[0] - f.lamp[0], 0, f.lamp[0] - r[0] - r[2]), dy = Math.max(r[1] - f.lamp[1], 0, f.lamp[1] - r[1] - r[3]);
      const bd = (r[0] + r[2] / 2) * f.band[0] + (r[1] + r[3] / 2) * f.band[1] - f.band[2], bd2 = bd - 1400;
      const kb = (Math.exp(-bd * bd / (170 * 170)) + Math.exp(-bd2 * bd2 / (170 * 170))) * f.band[3] * .8;
      const kq = Math.round(Math.min(1, Math.exp(-(dx * dx + dy * dy) / (200 * 200)) * f.lamp[3] + kb) * 3) / 3;
      const k2 = `rgba(${Math.round(201 + 41 * kq)},${Math.round(154 + 59 * kq)},${Math.round(46 + 92 * kq)},${(.5 + .45 * kq).toFixed(2)})`;
      if (c.edge !== k2) { c.edge = k2; c.el.style.setProperty("--edge", k2); }
    }
  }, 500);
  // a burnish passes along the cumulative line's gold underline every 16 s
  if (!coarse) {
    let gT = 0;
    const bead = () => {
      gT = 0;
      for (const old of DOC.querySelectorAll(".hs-bead")) if (!old.__src || !old.__src.isConnected) old.remove();
      const src = DOC.querySelector(".recharts-area-curve, .recharts-line-curve"); const wrap = src && src.closest(".recharts-wrapper");
      if (!src || !wrap || !src.getAttribute("d")) return;
      let g = wrap.querySelector(":scope > .hs-bead");
      if (!g) { g = DOC.createElement("i"); g.className = "hs-bead"; g.setAttribute("aria-hidden", "true"); wrap.appendChild(g); g.__src = src; g.addEventListener("animationend", () => g.classList.remove("hs-go")); }
      const d = src.getAttribute("d"); if (g.__d !== d) { g.__d = d; g.style.offsetPath = `path("${d}")`; }
    };
    new MutationObserver(() => { if (!gT) gT = setTimeout(bead, 900); }).observe(DOC.body, { childList: true, subtree: true });
    setInterval(() => { if (DOC.hidden || calm()) return; const g = DOC.querySelector(".hs-bead"); if (g && !g.classList.contains("hs-go")) g.classList.add("hs-go"); }, 16000);
  }
}
