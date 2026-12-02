// Margalla (Version 2.0, preview only). DEPTH PARALLAX: the real Margalla Hills as seen from Islamabad, alive in real
// time. Four ridge lines were digitised from public SRTM elevation tiles (AWS Terrain Tiles, terrarium z12) by casting
// 512 sight lines from F-6/F-7 (33.718 N, 73.064 E, eye 25 m above ground) across 136 degrees of the northern horizon,
// one ridge per distance band (1.5-4.2 km foothills, 4.2-7.5 km the main Margalla crest with Daman-e-Koh and Pir
// Sohawa, 7.5-17 km the ranges behind, 17-48 km the Murree hills), each normalised to 0..255 and packed as a 512 x 4
// luminance texture (the base64 below, 2 KB). The air and light follow the real sun over Islamabad: its elevation and
// azimuth are computed from the clock in UTC (PKT = UTC+5, never the device zone) for 33.72 N 73.06 E, so dawn mist,
// noon haze, the golden hour, dusk and a moonlit night with city glow arrive when they arrive outside.
//
// Two WebGL layers on the shared living engine (living.js):
//  - app: one fixed canvas behind the whole app: the sidebar (an olive-pine hillside with ridges and mist at its foot,
//    city lights after dark), the sky in the gutters with high cirrus, a distant blue ridge behind the top bar, the
//    near ridge's foot at the bottom of every page, card contact shadows thrown away from the real sun, and a shaft of
//    sunlight that falls through the gutters toward the hovered card;
//  - hero: the panorama inside the dashboard header (4 ridges, per-layer parallax, mist between the ridges, sun or
//    moon on its real bearing, valley lights at night), hazed to a pale plate under every figure.
// Engine gaps filled here (living.js has no world mode, no textures, no moment clock): the profile texture is bound
// through the layer's own WebGL context on the first draw of every (re)built context; the moment, the sun, the
// cloud-shadow pulse, the phone scroll parallax and the touch are computed in this file.
// Nothing here runs until the builder is called: the production bundle, which drops V2, carries none of it.
import { chrome2, svg, font, alive, layer, livingCss, enterCss, GLSL } from "./kit2.js";

const PROF_B64 = "VFRUU1FNSUZERURFRUNBQD5AQUFGRENGPzw4LyslHxkVExMWGR0hJCgtMjg+RUtPUFBOTEpJR0VCPTcyMC4uLCQdFxISERgjMDw/OCwhFhAMBwYEBAMDAwIBAAABAwYICgsLCw0QFRwlMDtHUVphZ210e4KHjI+QkpOUlZaXmJqbnJ2dnJycnJybmpmYlpWTkY6MiYaEgX9+fXx8fX6Ag4aJjY6OjImEf3lyamNcVlFNSkdDPz0+QkhPV2BocHZ7f4OHi4+UmJyhpq22wMnQ1NXW19fY19XQy8XAvLm3tbKuqKCXjoeDgIGDiI6Wnqattr/J1eDq8vj9///9+/f08e7r5+Tg3dzb3N3e3t3b2NbT0M7MzM3NzczLycfEwb25trGtqKKclo6GfXVtaGZna3F1eXt8fX1/goaMkJSXmJeUj4qGhISFhYSBfnp2cnBwcXN1eH2CiY+TlJORjoqHg4F/gIGCgoF/f359end0cnFydHh7foCAgH99fHt8gIaNlZyip6qsrayrqqimpKGdmJSQjYuLjZCSlJSUlZWWl5mcnqCgoaKio6Kgnp6hpauvsrOzsa2ooZqSjIiGhYWEg4F/f35/gIB/fn1+gIWKkZaanZ2cmJSQjIeDfXl2c3JycXBwcHN1d3d1cm9ta2lnZWNiYWBgX15fXl1dX2NobnFsbW1ucHJ1eHt/hImOkZSXmp6goqSlpqampqWin52cm5ubm5uam52hpaeopqOfnJmYl5ianaCioqCblY+LiIeGhoWEgX15dnRycG9ubW1tbm9wcnN1d3l6e319fX19fXx7ent8fn+AgYKEhYaGhoaGh4iKi42Oj5CRk5WWmJqbnJydn6GipKaoqqyur7CwsbGysrKxsK6sq6qpqKinpaSjpKissLGys7O1tra3uLq8vb2+vr6+v8DBw8XJzNDT1tjZ2tra2djX1dPQzs3Nzc3Nzs7Pz8/PzszMzc/R09XY2tzc2dXSzszKyMfGxcfK0NTX2dve4OLj4uLk6Ozx9ff5+fr6+vr59/X08vDv8PLz9PT09/r8/f7///77+PXz8fHw8O7s6ufl4+Hg4ODg397d3Nvb293e4ODh4ODf39/g4uTm5uXj39za2NbU09LU2Nzf397b2NTQzMnHx8nLzdDT19re4ePk5ebm5ePf2dTPy8W/ubW2ur/CxcbIycnKy83R1dnc29jU0M3Nzs/NysfDwb+8ube2t7m6ube1s7Gvq6ejn5yamZeUj4qGg4F/fHl2cWtlX1lUT01MS0hEPzs5ODc1NDQ1Nzo7Ozs6OTc2NTU2Nzg3NC8rJyMhHx0cGxoaGx4gIB8cGRYVExENCAQCAAACBQgLDhAQDQkFAwQHCoyPkpSVlJKPi4iGhoeJjJCTlZWUkY6PkpeanJybnJ+jpqinpaaoqqurqaimpaWnqq+ztLKvra6xtLm9wMLCw8PDxMTFxMXGxsfIycrLy8vLysbCvru4t7a1tba2uLi4uLi5ubm4t7a3uLm6u7y9v8HBwsLCwcDAwcPFxsjKzc/Qz8/R09TW19nc3+Lk5ufp6uvr6+ro5+bl5OPi4uHg397e3tzb2NbU09HQ0NDR0tTV1dXV1dTV1tjZ2tra29zd3t7d3dva2dfX1tfa3uHk6Ozx9ff5+vr6+vr6+vr7/P3+/////v37+vn49/Xz8O3q5+Xk5OXl5eTk5eXl5OLg3t3d3Nvb2trZ2tra2trb3d/h4+Xm6ezu8fP19/n6+vj08Ovn49/b2NbV09LR0NHS09TV1dTSz83MzdHV19jY2NjY19fW1dPRzcvKycjGw765tK+trayrqqqsrrK4vMDCw8XHycvKyMTAvbm1sayopKCcmpiXlZOSlJmdnp6dnJuZmJeYmZmYl5aVlJKPjIiEgHt2cWxmYFtWUUxHQj87ODUzMTEzNDc5PUBCQkA+OjczMC0qJyUjIR8eHyAhISAgHx4dHR4eICMlJSYnJyUiHhwbGxoXFBEODAwMDQ0NDAsKCgkJCAkJCgoKCgkJCQkIBwcHBgYFBAQEBAMDAgEBAAAAQ0RFRUVGR0lMT1NYXF9iZWhsb3Fyc3V4e31/gYSIi46SlpueoaGgnZePhX13c29ramptcHR3eXt8fHt4dG1mXlhUUlJTVVdXV1hbX2NobnN4fICDhomMj5OXnKKnq66wsrS3u8DFys/T19vg5Ofn5uXp7fL3+/7//vz59fHv7Ojj3tnTzsnEv7q2saumoZyXkYyHgn14dXFvcHR6f4WMkpieo6issLS5v8TJztLW2NnZ2drb3N3e3dzb2tve4+js8fX5+/z8+vj18u/u7u7v8PDx8fDw7+/v8PDw8fP29vX19fb39/j39vX09PLw7Obh39/f39/f39/f39/f39/e3NnW0s/LxsC7t7Oxr6+vr66trKysq6ytr7K1uLzBydHW2tze4OPl5+ns7e/x8vP09vb29fPx7+zq6eno5+Xj4NzZ1tXU09LQzsvJxsTAvbq3tbKwrqyrqaainZmTjYeBfHdzbmljXllVUExHQTw5NjQyMTAuKygkIiIlJyosLi8wMTIzMzIxLy0sLCwsKyooJiQhHx0cHR0dHR0dHR0dHRwcHBsaGRkZGRgYFhQSEhERERAQDw8PDw4ODg0NDQ0NDg8QEREREBAQEREREhMTExMTEhEPDQsKCgoKCQkIBwYGBwcHBwYFBQUFBQUEBAQDAwQEBAQDAwICAQAAAAEECAs=";
let PROF = null;
const prof = () => {
  if (PROF) return PROF;
  const s = atob(PROF_B64); PROF = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) PROF[i] = s.charCodeAt(i);
  return PROF;
};
// row 0 = farthest (Murree hills) .. row 3 = nearest (foothills); value 0..1 at x 0..1 (linear between samples)
const sample = (row, x) => { const p = prof(), f = Math.max(0, Math.min(511, x * 511)), i = Math.floor(f), j = Math.min(511, i + 1), t = f - i;
  return (p[row * 512 + i] * (1 - t) + p[row * 512 + j] * t) / 255; };

// ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const N_CARD = 12;
const CARD_DECL = Array.from({ length: N_CARD }, (_, i) => `uniform vec4 u_c${i};`).join("");
const CARD_SUM = Array.from({ length: N_CARD }, (_, i) => `card(p, u_c${i}, sh, occ);`).join("");

const COMMON = `
uniform sampler2D u_prof; uniform float u_ok;
float PR(float x, float row){ return texture2D(u_prof, vec2(clamp(x, .001, .999), row)).r * u_ok; }
vec3 lum3(vec3 c){ return vec3(dot(c, vec3(.2126, .7152, .0722))); }
// a row of conifer tips (two staggered rows, random heights): CSS px above the crest at x (CSS px along the ridge)
float pines(float x, float w, float a, float b){
  float c = x / w, i = floor(c), f = fract(c);
  float t1 = (a + (b - a) * h21(vec2(i, 11.))) * max(0., 1. - abs(f - .5) * 2. * (.95 + .5 * h21(vec2(i, 5.))));
  float c2 = c + .5, i2 = floor(c2), f2 = fract(c2);
  float t2 = (a + (b - a) * h21(vec2(i2, 23.))) * .78 * max(0., 1. - abs(f2 - .5) * 2. * (.95 + .5 * h21(vec2(i2, 9.))));
  return max(t1, t2);
}
`;

// the panorama inside the dashboard header (internal px of the hero canvas, GL y-up)
const HERO = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + COMMON + `
uniform vec3 u_top; uniform vec3 u_hor; uniform vec3 u_sunc; uniform float u_mie;
uniform vec3 u_k0; uniform vec3 u_k1; uniform vec3 u_k2; uniform vec3 u_k3;
uniform vec3 u_mistc; uniform float u_mistA; uniform float u_lit; uniform float u_rim; uniform float u_night;
uniform vec3 u_haze; uniform vec4 u_sun; uniform vec4 u_moon; uniform vec2 u_drift; uniform vec2 u_tw;
uniform float u_rev; uniform vec2 u_cloud; uniform float u_lights; uniform vec4 u_touch; uniform float u_shift; uniform float u_dayk;
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
uniform vec4 u_ph; uniform float u_car; uniform vec4 u_vt;
// the plate under a figure: a wide, soft rounded field (feathered 40 px), so the mist reads as air, never as a box
float prot(vec2 p, vec4 r){ if (r.z <= 0.) return 1.; vec2 c = r.xy + r.zw * .5; float R = 24. * u_dpr;
  return smoothstep(0., 46. * u_dpr, sdBox(p - c, r.zw * .5 + vec2(30., 6.) * u_dpr - R) - R); }
float BH, AA, X0, GLOW, CS, TXK;
vec3 ridge(float k, vec3 base, float air, float crest, float yy, float facing){
  float rimd = max((crest - yy) * BH / u_dpr, 0.);
  vec3 c = mix(base, u_hor, air);
  float nc = exp(-rimd / (12. + 7. * k));
  c *= 1. + .22 * facing * u_lit * nc;
  c = mix(c, c * (u_sunc * 1.45 + .12), max(facing, 0.) * u_lit * .36 * nc);
  // the low sun rakes across the whole face: sunlit slopes warm and bright, the turned-away slopes in cool shade
  float fl = facing * u_lit * (1. - .35 * u_night);
  c *= 1. + .15 * fl;
  c = mix(c, c * (u_sunc * 1.30 + .06), max(fl, 0.) * .26);
  c = mix(c, c * vec3(.90, .94, 1.04), max(-fl, 0.) * .30);
  // the forest on the faces of the two nearer ridges (fixed to the ridge: it moves with its parallax)
  // tree crowns (round, ~3 CSS px) and broad gullies running down the slope (~40 px): woodland, never rain
  if (k > 1.5) {
    float crown = vn(vec2(TXK * .36, rimd * .42 + k * 7.)) * .62 + vn(vec2(TXK * .83 + 4.1, rimd * .9 + k * 3.)) * .38;
    float gx = TXK / 46. + rimd * .006 * sin(TXK * .013 + k);
    float gully = vn(vec2(gx, rimd / 70. + k * 5.));
    float slope = smoothstep(2., 10., rimd);
    c *= 1. - slope * ((.075 + .03 * (k - 2.)) * (crown - .5) * 2. + .10 * (gully - .5));
  }
  c = mix(c, mix(u_hor, u_mistc, .5), (1. - exp(-rimd / (22. + k * 10.))) * (.14 + .05 * k));
  c += u_sunc * exp(-rimd / 1.3) * u_rim * (.30 + .70 * max(facing, 0.)) * .62;
  c += u_sunc * GLOW * (.08 + .12 * (3. - k));
  // cumulus shadows sweeping over the hills on sunny days, the slopes between them lit
  c *= 1. - .30 * CS * mix(.5, 1., u_dayk) * (.55 + .45 * k / 3.);
  c *= 1. + .09 * (1. - CS) * u_dayk * (.4 + u_lit);
  return c;
}
void main(){
  vec2 p = gl_FragCoord.xy; float d = u_dpr; float W = u_res.x, Hh = u_res.y;
#ifdef PHONE
  float bandH = 146. * d, bandY = 9. * d;
  float u = p.x / W; float x0 = mix(.24, .66, u);
#else
  float bandH = min(Hh * .72, 152. * d), bandY = 0.;
  float u = p.x / W; float x0 = mix(.012, .988, u);
#endif
  BH = bandH; AA = 1.1 / bandH; X0 = x0; CS = 0.;
  float yy = (p.y - bandY) / bandH;
  float pxo = clamp(u_pointer.x, 0., 1.) - .5;
  float sh = u_shift;
  float x3 = x0 + pxo * .040 + sh * .024, x2 = x0 + pxo * .022 + sh * .013, x1 = x0 + pxo * .011 + sh * .006, xf = x0 + pxo * .004 + sh * .002;
  float V = .05;
#ifdef PHONE
  float SX0 = .24, SPAN = .42;
#else
  float SX0 = .012, SPAN = .976;
#endif
  float tx = (x3 - SX0) / SPAN * W / d, tx2 = (x2 - SX0) / SPAN * W / d;
  // the pine canopy on the crests: individual conifer tips (CSS px, drawn at device resolution, analytic edge)
  float bcss = bandH / d;
  float pk = smoothstep(.62, 1.15, d);   // the pine tips need >= ~1 internal px per CSS px; below that the crest stays smooth
  float tree = (pk * pines(tx, 6.2, 2.2, 4.6) + (1. - pk) * 2. + (vn(vec2(tx * .045, 3.)) - .5) * 3.) / bcss;
  float tree2 = (pk * pines(tx2 + 31., 4.4, 1.1, 2.4) + (1. - pk) * 1. + (vn(vec2(tx2 * .06, 5.)) - .5) * 1.6) / bcss;
  float h3 = PR(x3, .875), h2 = PR(x2, .625), h1 = PR(x1, .375);
  float c3 = V + .03 + .30 * h3, c2 = V + .14 + .44 * h2;
  float sc = min(u_scroll, 300.) * d / bandH;   // scroll parallax: far ridges sink behind the near ones as the header leaves
  c2 -= .14 * sc;
  float r3 = c3 + tree, r2 = c2 + tree2, r1 = V + .33 + .34 * h1 - .28 * sc;
#ifdef PHONE
  float r0 = V + .56 + .24 * PR(xf, .125) - .42 * sc;   // the Murree hills, faint behind everything
#else
  float r0 = V + .50 + .28 * PR(xf, .125) - .42 * sc;
#endif
  // sky: horizon to zenith, the sun's (or moon's) glow on its real bearing
  float sy = clamp((p.y - bandY - .30 * bandH) / max(1., Hh - bandY - .30 * bandH), 0., 1.);
  vec3 skyP = mix(u_hor, u_top, smoothstep(0., 1., sy));
  vec3 sky = skyP;
  float horY = bandY + .56 * bandH;
  vec2 SP = vec2(u_sun.x * W, horY + u_sun.y * bandH * .07);
  vec2 sv = (p - SP) / Hh; float sd = length(sv);
  GLOW = u_mie * u_sun.w * (exp(-sd * 2.2) * .55 + exp(-sd * 9.) * .6);
  float hband = u_mie * u_sun.w * .55 * exp(-abs(p.x - SP.x) / W * 2.) * exp(-abs(yy - .60) * 2.4);
  // light shafts from the sun, slowly turning through the air (they also light the mist further down)
  float RAYS = 0.;
  // the glow breathes (11 s) and the shafts turn slowly through the air
  GLOW *= .90 + .10 * sin(u_ph.w * 3.5) + .06 * sin(u_ph.w * 1.3 + 1.);
  if (u_sun.w > .01 && u_night < .9) {
    float ang = atan(sv.y, sv.x);
    float rr = vn(vec2(ang * 7. + u_ph.x * 1.9, 1.)) * .6 + vn(vec2(ang * 17. - u_ph.x * 2.6, 4.)) * .4;
    RAYS = smoothstep(.40, .88, rr) * u_sun.w * (.22 + u_mie) * (1. - u_night);
    GLOW += RAYS * exp(-sd * 1.5) * .26;
  }
  sky += u_sunc * (GLOW + hband);
  // depth in the air: a luminous band low over the far range, warmer and brighter toward the sun's side
  float sside = u_sun.x < .5 ? 1. - u : u;
  float lowAir = exp(-abs(yy - .62) / .16);
  sky = mix(sky, mix(u_hor, vec3(1., .99, .96), .55), lowAir * .26 * (1. - .5 * u_night));
  sky += u_sunc * (.06 + .22 * u_mie) * u_lit * exp(-(1. - sside) * 2.4) * exp(-abs(yy - .66) / .30) * (1. - u_night);
  sky += vec3(.20, .12, .05) * u_night * exp(-max(yy - .35, 0.) / .30);
  // fair-weather cloud drifting over the range, its shape slowly changing (catches the sun's colour; thin at night)
  float cy = (p.y - bandY) / bandH;
  if (cy > .5) {
    // long stratus streaks drifting east to west (~12 px/s), their shapes slowly changing
    vec2 cp = vec2(p.x / d / 300. - u_ph.x * 1.2, cy * 5.2 + u_drift.y * .3);
    float cl = vn(cp);
    cl = cl * .62 + vn(cp * vec2(2.4, 2.1) + vec2(7.1 + u_ph.x * .8, 0.)) * .38;
    cl = smoothstep(.46, .74, cl) * smoothstep(.5, .92, cy) * (1. - .45 * u_night);
    vec3 cc = mix(vec3(1.), u_sunc, .35) * (1. - .12 * u_night);
    cc = mix(cc, cc * .9 + u_sunc * .12, smoothstep(.0, .5, GLOW));
    sky = mix(sky, cc, cl * .74);
  }
  // a bank of fair-weather cumulus far beyond the Murree hills, standing on the horizon, sunlit on their tops
  if (yy > .50 && yy < 1.12 && yy > min(r0, r1) - .03) {
    float cxp = p.x / d;
    #ifdef PHONE
    float hb0 = .74;
#else
    float hb0 = .67;
#endif
    float hb = hb0 + .16 * vn(vec2(cxp / 160. - u_ph.x * .20, 1.3)) + .06 * vn(vec2(cxp / 44. - u_ph.x * .28, 4.2));
    float cu = smoothstep(hb + .022, hb - .05, yy) * smoothstep(.50, .64, yy);
    float under = smoothstep(hb - .03, hb - .17, yy);
    vec3 cuc = mix(mix(vec3(1., .995, .985), u_sunc, .28), u_hor * .95 + vec3(0., .008, .025), under * .55);
    cuc += u_sunc * .07 * u_lit * sside * (1. - under);
    sky = mix(sky, cuc, cu * .52 * (1. - .45 * u_night));
  }
  float disc = smoothstep(u_sun.z * d + 1.2, u_sun.z * d - .6, length(p - SP)) * u_sun.w * step(-1.5, u_sun.y);
  sky = mix(sky, mix(vec3(1., .985, .94), u_sunc, .22), disc);
#ifdef PHONE
  vec2 mp = vec2(u_moon.x * W, bandY + bandH * (.90 + .03 * u_moon.y));   // over the range
#else
  // in the clear air between the verdict and the CPI figure, drifting a little through the night
  float gapX = (u_vt.z > 0. && u_pc.z > 0.) ? mix(u_vt.x + u_vt.z, u_pc.x, .5) : .35 * W;
  vec2 mp = vec2(gapX + (u_moon.x - .5) * 36. * d, bandY + bandH * (.80 + .02 * u_moon.y));
#endif
  float md = length(p - mp) / d;
  float mR = 7.6, mdisc = clamp((mR - md) * d + .5, 0., 1.) * u_moon.w;
  vec3 mcol = mix(vec3(1., .998, .99), vec3(.955, .962, .975), pow(clamp(md / mR, 0., 1.), 5.) * .8);
  // the ridges, composited far to near with a one-pixel soft edge (nothing behind a solid near ridge is shaded)
  if (yy < r1 + AA) CS = smoothstep(.46, .80, vn(vec2(x0 * 2.6 - u_ph.y, yy * 1.3 + 3.)) * .75 + vn(vec2(x0 * 6.1 - u_ph.y * 1.4, yy * 2.2 + 8.)) * .25);
  float k3 = 1. - smoothstep(-AA, AA, yy - r3), k2 = 1. - smoothstep(-AA, AA, yy - r2), k1 = 1. - smoothstep(-AA, AA, yy - r1), k0 = 1. - smoothstep(-AA, AA, yy - r0);
  float sgn = sign(u_sun.x - .5) * step(.04, u_lit);
  vec3 col = sky;
  if (k3 < 1.) {
    if (k2 < 1.) {
      if (k1 < 1. && k0 > 0.) col = mix(col, ridge(0., u_k0, .60, r0, yy, 0.), k0);
      if (k1 > 0.) col = mix(col, ridge(1., u_k1, .42, r1, yy, 0.), k1);
    }
    TXK = tx2;
  if (k2 > 0.) col = mix(col, ridge(2., u_k2, .20, c2, yy, clamp(-((PR(x2 + .016, .625) - PR(x2 - .016, .625)) * 3.6 + (PR(x2 + .005, .625) - PR(x2 - .005, .625)) * 6.) * sgn, -1., 1.)), k2);
  }
  TXK = tx;
  if (k3 > 0.) col = mix(col, ridge(3., u_k3, 0., c3, yy, clamp(-((PR(x3 + .016, .875) - PR(x3 - .016, .875)) * 3.6 + (PR(x3 + .005, .875) - PR(x3 - .005, .875)) * 6.) * sgn, -1., 1.)), k3);
  float layer = yy < r3 ? 3. : yy < r2 ? 2. : yy < r1 ? 1. : yy < r0 ? 0. : -1.;
  float below = layer > 2.5 ? 0. : layer > 1.5 ? c3 : layer > .5 ? max(c2, c3) : layer > -.5 ? max(r1, max(c2, c3)) : max(max(r0, r1), max(c2, c3));
  // mist: veils lying just above each nearer crest, two layers drifting at their own speeds between the ridges
  // cloud banks rolling along the range: domain-warped, the nearer banks drifting faster (depth), lit on their tops
  // each gap between ridges has its own bank, drifting at its depth's speed (the nearest fastest), slowly reshaping and
  // swelling; the banks are shaped (clear gaps between them), so the range reads through and the air visibly moves
  float dk = clamp(layer + 1., 0., 4.) / 4.;
  float lsp = .30 + 1.05 * dk;
#ifdef PHONE
  float tz = u_ph.z * 2.0;
#else
  float tz = u_ph.z;
#endif
  float wv = vn(vec2(x0 * 7.5 - tz * .55 * lsp, yy * 5.5 + 2. + layer * 3.1));
  vec2 mq = vec2(x0 * 4.4 + tz * lsp + .55 * wv, yy * 6.5 + layer * 1.9 + u_drift.y * .6);
  float n1 = vn(mq);
#ifndef PHONE
  n1 = n1 * .64 + vn(mq * vec2(2.3, 2.6) + vec2(-tz * .35, 3.7)) * .36;
#else
  n1 = n1 * .7 + vn(mq * vec2(2.1, 2.4) + vec2(-tz * .3, 3.7)) * .3;
#endif
  float bank = smoothstep(.40, .68, n1);
  float swell = 1. + .14 * sin(u_ph.w * 1.6 + x0 * 7. + layer * 1.3);
  float above = max(yy - below, 0.);
  float mist = exp(-above / ((.05 + .10 * n1) * swell)) * u_mistA * (.14 + 1.5 * bank) * 1.3;
  if (layer < -.5) mist *= .5;
#ifdef PHONE
  if (layer > 2.5) mist = u_mistA * .70 * exp(-yy / .17) * (.18 + 1.25 * bank);
#else
  if (layer > 2.5) mist = u_mistA * .55 * exp(-yy / .08) * (.3 + 1. * bank);
#endif
  // valley fog lying level in the saddles of the nearer crest: a still lake of air, its surface slowly breathing
  if (layer > .5 && layer < 2.5) {
    float lvl = layer > 1.5 ? V + .155 : V + .36 - .14 * sc;
    lvl += .016 * (n1 - .5) + .006 * sin(u_ph.w * 1.3 + x0 * 5.);
    float pool = smoothstep(lvl + .018, lvl - .04, yy) * smoothstep(0., .05, lvl - below);
    mist = max(mist, pool * u_mistA * (1.05 + .35 * bank));
  }
  if (u_touch.z > 0.) mist *= 1. - u_touch.z * exp(-dot(p - u_touch.xy, p - u_touch.xy) / pow(70. * d, 2.));
#ifndef PHONE
  vec2 pq = (p - u_pointer * u_res) / d;
  mist *= 1. - .55 * u_energy * exp(-dot(pq, pq) / 5200.) * step(0., u_pointer.y) * step(u_pointer.y, 1.);
#endif
  // the mist carries the sun (forward scattering) by day and the city's warm glow at night
  vec3 mc = mix(mix(u_mistc, u_hor, .35) * .93, u_mistc * 1.02 + u_sunc * .05, smoothstep(.0, .09, above)) + u_sunc * GLOW * .55;
  mc = mix(mc, vec3(1.), .16 * bank);   // the banks are luminous: lit from within by the hour's light
  mc = mix(mc, vec3(.96, .78, .56), u_night * exp(-max(yy, 0.) / .22) * .62);
  col = mix(col, mc, clamp(mist, 0., .86));
  col += u_sunc * RAYS * exp(-sd * 1.05) * (clamp(mist, 0., 1.) * .9 + .06) * .42;
  // the low sun's shafts rake across the range from its side, gilding the mist they pass through
  float rk = u_lit * (1. - u_night) * (.35 + u_mie);
  if (rk > .02 && layer > -.5) {
    vec2 cq2 = p / d;
    float sdir = u_sun.x < .5 ? 1. : -1.;
    float qq = cq2.y + cq2.x * .30 * sdir;
    float bm = vn(vec2(qq / 26. + u_ph.x * .5, 2.7));
    float shaft = smoothstep(.42, .80, bm) * exp(-(1. - sside) * 1.6);
    col += mix(u_sunc, vec3(1., .82, .52), .45) * shaft * rk * (clamp(mist, 0., 1.) * .55 + .045) * .55;
  }
  // night: the city glows along the valley, its lights twinkle (0.25 Hz), the road to Pir Sohawa climbs the crest
  if (u_night > .01) {
    col = mix(col, vec3(.98, .70, .40), u_night * exp(-max(yy + .02, 0.) / .085) * .34);
    if (yy < .2 && yy > -.02) {
      vec2 cq = vec2(p.x / d / 8., (p.y - bandY) / d / 5.5);
      vec2 ci = floor(cq), cf = fract(cq);
      float hh = h21(ci + 17.);
      float dens = 1. - smoothstep(.0, .2, yy);
      if (hh > 1. - .66 * dens) {
        vec2 lp = vec2(.2 + .6 * h21(ci + 3.), .25 + .5 * h21(ci + 9.));
        float ld = length((cf - lp) * vec2(8., 5.5));
        float edge = min(min(cf.x, 1. - cf.x) * 8., min(cf.y, 1. - cf.y) * 5.5);
        float big = step(.93, h21(ci + 21.));
        float tw = .6 + .4 * sin(6.2831853 * (u_tw.x + hh * 4.));
        float on = smoothstep(hh * .9, hh * .9 + .06, u_lights);
        vec3 lc = mix(vec3(1., .72, .38), vec3(1., .94, .82), h21(ci + 5.));
        col += lc * (smoothstep(.9 + big * .6, .05, ld) * 1.05 + exp(-ld * (1.25 - big * .35)) * .26 * smoothstep(0., .9, edge)) * tw * on * u_night;
      }
    }
    // the traffic on the valley road: a slow procession of headlights one way, tail lights the other (~14 px/s)
    {
      float ry = .016 + .005 * sin(x0 * 23.);
      float rd = (yy - ry) * bcss;
      if (abs(rd) < 3.5) {
        float dir = rd > 0. ? 1. : -1., xs = p.x / d;
        float cq = xs / 15. - u_car * dir, ci = floor(cq), cf = fract(cq);
        float on = step(.58, h21(vec2(mod(ci, 64.), dir * 7. + 3.)));
        float ld = length(vec2((cf - .5) * 15., rd - dir * 1.2));
        col += mix(vec3(1., .40, .26), vec3(1., .93, .80), step(0., dir)) * (smoothstep(1.35, .2, ld) * .95 + exp(-ld * .9) * .18 * smoothstep(3.5, 2.2, abs(rd))) * on * u_night * u_lights;
      }
    }
    // the road to Daman-e-Koh and Pir Sohawa: a thread of lights climbing the main crest (north-east of F-6)
    float tr = (x2 - .618) / .17;
    if (tr > 0. && tr < 1. && layer > 1.5 && layer < 2.5) {
      float ti = floor(tr * 36.), tc = (ti + .5) / 36.;
      float xc0 = .618 + .17 * tc - (x2 - x0);
      float yc = mix(.015, c2 - .04, smoothstep(.0, .78, tc)) + .014 * sin(tc * 23. + 1.3) + .006 * sin(tc * 61.);
#ifdef PHONE
      vec2 lc2 = vec2((xc0 - .24) / .42 * W, bandY + yc * bandH);
#else
      vec2 lc2 = vec2((xc0 - .012) / .976 * W, bandY + yc * bandH);
#endif
      float ld = length(p - lc2) / d;
      float hh = h21(vec2(ti, 41.));
      float on = smoothstep(tc * .85, tc * .85 + .08, u_lights) * step(.30, hh);
      float tw = .7 + .3 * sin(6.2831853 * (u_tw.x + hh * 3.));
      col += vec3(1., .80, .52) * (smoothstep(1.25, .1, ld) * .85 + exp(-ld * .8) * .22) * on * tw * u_night * (.55 + .45 * hh);
    }
  }
  // a cloud shadow glides across the ridges, far to near (page and tab changes)
  if (u_cloud.y > 0. && layer > -.5) {
    float cx = -.35 + 1.7 * (u_cloud.x + (3. - layer) * .06 - .18);
    col *= 1. - .18 * exp(-pow((u - cx) / .16, 2.)) * (.7 + .3 * n1) * u_cloud.y;
  }
  // under every figure the hills give way to the sky's own air: no box, no hole, just clearer sky
  float m = min(min(prot(p, u_pv), prot(p, u_pc)), min(prot(p, u_ps), prot(p, u_pt)));
  vec3 haze = mix(skyP, u_haze, mix(.16, .55, max(u_night, 1. - u_dayk)));
#ifdef PHONE
  // the band settles into the pale air the figures sit on (no hard cut at the canvas foot)
  col = mix(col, u_haze, smoothstep(16. * d, 0., p.y) * .92);
#endif
  col = mix(haze, col, m);
  // the moon rides in the clear air (drawn over the haze, so it stays the brightest thing in the night): a cool veil
  // close around it, a wide soft halo, then the clean disc; nearer ridges still pass in front of it
  if (u_moon.w > .001 && layer < -.5) {
    col = mix(col, col * vec3(.86, .885, .95), u_moon.w * exp(-md * .045) * .85);
    col += vec3(.90, .93, 1.) * u_moon.w * (exp(-md * .012) * .08 + exp(-md * .22) * .20);
    col = mix(col, mcol, mdisc);
  }
  // the mist lifts (once per session): far ridges first, the nearest last, then the sky clears
  if (u_rev < 1.) {
    float th = layer < -.5 ? .50 : .10 + .17 * layer;
    col = mix(col, vec3(.972, .976, .968), 1. - smoothstep(th, th + .32, u_rev));
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// the world behind the app (internal px of the viewport, GL y-up)
const APP = (phone) => (phone ? "#define PHONE\n" : "") + GLSL + COMMON + `
uniform vec3 u_top; uniform vec3 u_hor; uniform vec3 u_sunc; uniform vec3 u_cirr; uniform vec3 u_mast; uniform vec3 u_foot; uniform vec3 u_foot2;
uniform vec3 u_sa; uniform vec3 u_sb; uniform vec3 u_s0; uniform vec3 u_s1; uniform vec3 u_s2; uniform vec3 u_smist; uniform vec3 u_stint;
uniform vec2 u_drift; uniform vec2 u_tw; uniform float u_night; uniform float u_lights; uniform float u_mistA;
uniform vec3 u_k1; uniform vec3 u_k2; uniform vec4 u_sunF; uniform vec2 u_shad; uniform vec2 u_cloud; uniform float u_desk;
uniform vec4 u_side; uniform vec4 u_nav; uniform vec2 u_ap; uniform float u_mie; uniform float u_lit2;
${CARD_DECL}
void card(vec2 p, vec4 r, vec2 sh, inout float occ){
  if (r.z <= 0.) return;
  vec2 c = r.xy + r.zw * .5, hb = r.zw * .5;
  float s = sdBox(p - c - sh, hb);
  occ += (1. - smoothstep(-6. * u_dpr, 26. * u_dpr, s)) * .035;
  float s0 = sdBox(p - c, hb);
  occ += (1. - smoothstep(0., 3. * u_dpr, s0)) * .03;
}
void main(){
  vec2 p = gl_FragCoord.xy; float d = u_dpr; vec2 q = p / d; vec2 vp = u_res / d;
  float aw = max(1.2, .9 / d);   // edge width: never under one internal pixel (no stair steps when upscaled)
  vec3 col;
  bool side = u_desk > .5 && u_side.z > 0. && p.x >= u_side.x && p.x <= u_side.x + u_side.z;
  if (side) {
    col = u_sb;   // under the sidebar's own layer (never seen)
  } else {
    // the sky over the app: the hour's gradient, high cirrus drifting across it, light shafts from the sun
    float ty = q.y / vp.y;
    col = mix(u_hor, u_top, smoothstep(0., 1., ty));
    float c1 = vn(vec2(q.x * .0036 + u_ap.x, q.y * .013 + u_drift.y * .2));
#ifndef PHONE
    c1 = c1 * .62 + vn(vec2(q.x * .0110 - u_ap.x * .7, q.y * .042 + 3.)) * .38;
    c1 = smoothstep(.46, .80, c1);
#else
    c1 = smoothstep(.50, .88, c1);
#endif
    col = mix(col, u_cirr, c1 * smoothstep(.05, .75, ty) * .78);
    vec2 sv = (p - u_sunF.xy) / d; float sdist = length(sv);
    vec3 warm = mix(u_sunc, vec3(1., .84, .58), .55);
#ifndef PHONE
    float ang = atan(sv.y, sv.x);
    float rr = vn(vec2(ang * 6. + u_ap.y, 2.)) * .6 + vn(vec2(ang * 15. - u_ap.y * 1.4, 5.)) * .4;
    col += warm * smoothstep(.46, .92, rr) * exp(-sdist / (vp.y * .75)) * (.10 + .26 * u_mie) * u_sunF.z * (1. - u_night * .7);
#endif
    col += u_sunc * exp(-sdist / 260.) * (.05 + .16 * u_mie) * u_sunF.z;
    if (q.y < 190.) {
      float xf = .30 + q.x / vp.x * .52 + (u_pointer.x - .5) * .014;
      float rb = 34. + 112. * PR(xf + .04, .625);
      float rf = 8. + 70. * PR(xf, .875);
      col = mix(col, u_foot2, smoothstep(rb + aw, rb - aw, q.y) * .88);
      float vm = vn(vec2(q.x * .006 + u_ap.x * 1.6, q.y * .03 + u_drift.y));
      col = mix(col, u_hor, smoothstep(rb, rb - 70., q.y) * smoothstep(rf + 2., rf + 34., q.y) * (.25 + .35 * vm));
      col = mix(col, u_foot, smoothstep(rf + aw, rf - aw, q.y));
    }
    // a soft shaft of sunlight from the sun toward the hovered card, through the gutters
    if (u_focusA > .01) {
      vec2 s = u_sunF.xy, t = u_focus.xy + u_focus.zw * .5;
      vec2 pa = p - s, ba = t - s; float hl = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
      float dist = length(pa - ba * hl) / d;
      float wdt = mix(16., 120., hl);
      col = mix(col, warm, exp(-pow(dist / wdt, 2.)) * smoothstep(0., .25, hl) * (.45 + .55 * hl) * u_focusA * .30 * u_sunF.z);
      // where it lands: a warm pool of light around the card, in the gutters
      float fd = sdBox(p - t, u_focus.zw * .5) / d;
      col = mix(col, warm, exp(-max(fd, 0.) / 30.) * step(0., fd) * u_focusA * .68 * u_sunF.z);
    }
    // every surface casts a soft shadow away from the real sun
    vec2 sh = u_shad * d; float occ = 0.;
    ${CARD_SUM}
    col *= 1. - min(occ, .26);
    if (u_cloud.y > 0.) {
      float cx = -.45 + 1.9 * (u_cloud.x - .25);
      col *= 1. - .07 * exp(-pow((q.x / vp.x - cx) / .2, 2.)) * (.6 + .4 * c1) * u_cloud.y;
    }
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// the sidebar (its own layer at device resolution, internal px, GL y-up): an olive-pine hillside; ridges, pines and slow
// mist stack in its lower 42 %, never above #2C3622 under the labels; city lights at the foot after dark
const SIDE = GLSL + COMMON + `
uniform vec3 u_sunc; uniform vec2 u_drift; uniform vec2 u_tw; uniform float u_lights; uniform float u_mistA; uniform vec3 u_stint;
uniform float u_lit2; uniform vec2 u_ap;
void main(){
  vec2 p = gl_FragCoord.xy; float d = u_dpr; vec2 q = p / d; float H = u_res.y;
  vec3 sa = vec3(.118, .153, .086), sb = vec3(.078, .102, .055), s0 = vec3(.142, .180, .112), s1 = vec3(.100, .133, .074), s2 = vec3(.058, .080, .038);
  vec3 smist = vec3(.172, .212, .132);
  float sy = p.y / H;
  vec3 col = mix(sb, sa, smoothstep(0., 1., sy));
  col += u_stint * smoothstep(.55, 1., sy) * .22;
  float zone = H * .42, zc = zone / d;
  float yy = p.y / zone;
  {
    float xs = .30 + q.x / 880.;
    float pk = smoothstep(.62, 1.15, d);
    float r2 = .04 + .40 * PR(xs, .875) + pk * pines(q.x + 7., 4.6, 1.4, 3.4) / zc;
    float r1 = .22 + .48 * PR(xs + .03, .625) + pk * pines(q.x + 40., 3.6, .8, 1.9) / zc;
    float r0 = .42 + .45 * PR(xs + .06, .375);
    float e = .85 / zone;
    float q2 = 1. - smoothstep(r2 - e, r2 + e, yy), q1 = 1. - smoothstep(r1 - e, r1 + e, yy), q0 = 1. - smoothstep(r0 - e, r0 + e, yy);
    col += mix(u_sunc, vec3(.70, .66, .48), .5) * exp(-max(yy - r0, 0.) / .30) * .085 * (1. - q0);   // the hour's light behind the hills
    col = mix(col, s0, q0); col = mix(col, s1, q1); col = mix(col, s2, q2);
    float crest = q2 > .5 ? r2 : q1 > .5 ? r1 : q0 > .5 ? r0 : 9.;
    float below = q2 > .5 ? 0. : q1 > .5 ? r2 : q0 > .5 ? max(r1, r2) : max(r0, max(r1, r2));
    col = mix(col, mix(vec3(.212, .259, .169), vec3(.29, .28, .17), u_lit2), exp(-max(crest - yy, 0.) * zone / d / 1.1) * .85);   // crest line, sunlit at the low sun
    // mist banks drifting along the valleys (nearer faster), slowly reshaping
    float lay = q2 > .5 ? 2. : q1 > .5 ? 1. : q0 > .5 ? 0. : -1.;
    float sp = .6 + .5 * lay;
    float n = vn(vec2(q.x * .028 + u_ap.x * 4.5 * sp, yy * 3.2 + lay * 2.3 + u_drift.y)) * .7 + vn(vec2(q.x * .07 - u_ap.x * 3., yy * 7. + 5.)) * .3;
    float bank = smoothstep(.32, .72, n);
    float mist = exp(-max(yy - below, 0.) / (.07 + .09 * n)) * u_mistA * (.25 + 1.1 * bank) * (yy < r2 ? .45 : 1.);
    col = mix(col, smist + u_sunc * .025, clamp(mist, 0., .82));
    if (u_lights > .01 && q.y < 60.) {
      vec2 cq = vec2(q.x / 9., q.y / 7.), ci = floor(cq), cf = fract(cq);
      float hh = h21(ci + 31.);
      if (hh > .74) {
        vec2 lp = vec2(.3 + .4 * h21(ci + 2.), .3 + .4 * h21(ci + 8.));
        float ld = length((cf - lp) * vec2(9., 7.));
        float tw = .55 + .45 * sin(6.2831853 * (u_tw.x + hh * 3.));
        float on = smoothstep(hh * .85, hh * .85 + .08, u_lights);
        col += vec3(.40, .29, .13) * smoothstep(1.4, .2, ld) * tw * on;
      }
    }
  }
  gl_FragColor = vec4(col + dither(), 1.);
}`;

// ── the sun over Islamabad (NOAA low-precision formulas; accurate to well under a degree) ───────────────────────────
const LAT = 33.72, LON = 73.06, RAD = Math.PI / 180;
function sunAt(ms) {
  const n = ms / 86400000 + 2440587.5 - 2451545.0;
  const g = ((357.529 + 0.98560028 * n) % 360) * RAD, q = (280.459 + 0.98564736 * n) % 360;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, e = (23.439 - 0.00000036 * n) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  const ha = ((gmst * 15 + LON) * RAD - ra);
  const la = LAT * RAD;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { el: el / RAD, az: ((az / RAD) + 360) % 360, am: Math.sin(ha) < 0 };
}

// ── the light: palettes by sun elevation (evening and morning), blended smoothly ────────────────────────────────────
// keys: top hor sunc (vec3) mie; hero ridges k0 (far) .. k3 (near), valley, mist mistA, lit, rim, night, haze (the plate
// under hero figures), app sky (atop ahor: kept at luminance >= .64 so loose text in the gutters keeps AA), cirrus,
// mast (distant ridge), foot / foot2 (the near ridge's foot), sidebar tint.
const PAL = {
  night: { top: "#B4C0D9", hor: "#CBD0E0", sunc: "#E3E8F2", mie: .10, k0: "#8893B2", k1: "#5F6B8E", k2: "#3C486A", k3: "#232C46", valley: "#3A4352",
    mist: "#C2CADA", mistA: .32, lit: 0, rim: .30, night: 1, haze: "#E3E8F0", atop: "#CDD5E3", ahor: "#C9D2E2", cirr: "#DCE2EC", mast: "#8E9AB6", foot: "#A9B4C4", foot2: "#BBC4D3", stint: "#20283A" },
  blue: { top: "#B8C2D8", hor: "#D9D7E3", sunc: "#E9C7B9", mie: .28, k0: "#8A92AC", k1: "#6F7893", k2: "#525C78", k3: "#39435A", valley: "#4A5262",
    mist: "#CED3E2", mistA: .40, lit: .05, rim: .18, night: .72, haze: "#E2E5EE", atop: "#CED4E4", ahor: "#D6D6E3", cirr: "#E6E6EF", mast: "#97A0BB", foot: "#B1B8C7", foot2: "#C1C6D4", stint: "#2C2A3A" },
  dusk: { top: "#CAC8E0", hor: "#F3D3C0", sunc: "#F2A174", mie: .80, k0: "#A898B4", k1: "#8A7895", k2: "#5E5772", k3: "#3E4256", valley: "#6B6670",
    mist: "#EBD5D2", mistA: .46, lit: .35, rim: .60, night: .22, haze: "#F4E8E4", atop: "#D3D1E6", ahor: "#F0DED3", cirr: "#F6E4DC", mast: "#A598B4", foot: "#C2BBC2", foot2: "#D1C7CC", stint: "#3A2A22" },
  gold: { top: "#D3DCEB", hor: "#F6E2C3", sunc: "#F0AE58", mie: .66, k0: "#9A8FA0", k1: "#8D7F70", k2: "#6B6A45", k3: "#4A5530", valley: "#B9B49A",
    mist: "#F2E5CF", mistA: .34, lit: .75, rim: .90, night: 0, haze: "#F7F0E4", atop: "#D9E0EC", ahor: "#F3E7D3", cirr: "#FBF1E2", mast: "#A9A0A6", foot: "#C8CAB4", foot2: "#D8D6C4", stint: "#3A2E18" },
  day: { top: "#D2E1F0", hor: "#EEF1EA", sunc: "#FFF1D8", mie: .26, k0: "#6F87A6", k1: "#5B7564", k2: "#4F6A3A", k3: "#3E5530", valley: "#D3DACB",
    mist: "#EEF1EE", mistA: .38, lit: .50, rim: .26, night: 0, haze: "#F4F6F2", atop: "#D6E3F0", ahor: "#EEF1EA", cirr: "#F8FAFB", mast: "#8FA6C4", foot: "#C9D3BF", foot2: "#D6DDD6", stint: "#1E2A16" },
  noon: { top: "#CFE0F1", hor: "#F0F2EC", sunc: "#FFF7E8", mie: .12, k0: "#7590AE", k1: "#62796A", k2: "#526D3E", k3: "#425932", valley: "#D6DCCE",
    mist: "#F2F4F1", mistA: .30, lit: .16, rim: .12, night: 0, haze: "#F5F7F3", atop: "#D4E3F1", ahor: "#F0F2EC", cirr: "#FAFBFC", mast: "#93AAC7", foot: "#CBD4C1", foot2: "#D8DFD8", stint: "#1E2A16" },
};
// mornings are cooler and mistier; the same stops otherwise
const AM = {
  blue: { ...PAL.blue, hor: "#D3D6E6", sunc: "#E7C3C3", mistA: .52, mist: "#D4D8E6" },
  dusk: { ...PAL.dusk, top: "#CBD0E6", hor: "#F4DAD2", sunc: "#F3AE90", mistA: .62, mist: "#EEE0E2", k0: "#B5AFC6", k1: "#9A96AE", atop: "#D3D6E8", ahor: "#F1E2DE" },
  gold: { ...PAL.gold, hor: "#F5E6D2", sunc: "#F2B878", mistA: .48, mist: "#F3EADD", lit: .6, rim: .7 },
  day: { ...PAL.day, mistA: .44 },
};
const STOPS = [[-14, "night"], [-7, "blue"], [-2.5, "dusk"], [3, "gold"], [12, "day"], [35, "noon"]];
const hex3 = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const PALV = {}; const AMV = {};
const vecify = (o) => { const r = {}; for (const k in o) r[k] = typeof o[k] === "string" ? hex3(o[k]) : o[k]; return r; };
function lightAt(el, am) {
  for (const k in PAL) { PALV[k] = PALV[k] || vecify(PAL[k]); AMV[k] = AMV[k] || vecify(AM[k] || PAL[k]); }
  const src = am ? AMV : PALV;
  let a = STOPS[0], b = STOPS[0];
  if (el <= STOPS[0][0]) a = b = STOPS[0]; else if (el >= STOPS[STOPS.length - 1][0]) a = b = STOPS[STOPS.length - 1];
  else for (let i = 0; i < STOPS.length - 1; i++) if (el >= STOPS[i][0] && el < STOPS[i + 1][0]) { a = STOPS[i]; b = STOPS[i + 1]; break; }
  let t = a === b ? 0 : (el - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t);
  const A = src[a[1]], B = src[b[1]], out = {};
  for (const k in A) out[k] = Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * t) : A[k] + (B[k] - A[k]) * t;
  return out;
}
const ridgeD = (row, x0, x1, n, w, h, base, amp) => { let d = `M0 ${h}`; for (let i = 0; i <= n; i++) { const x = i / n;
  d += `L${(x * w).toFixed(1)} ${(h - base - amp * sample(row, x0 + (x1 - x0) * x)).toFixed(1)}`; } return d + `L${w} ${h}Z`; };
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const svgUrl = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
// crisp vector hills for the masthead, the projects strip and the project header, in the colours of this hour
function hillArt(L) {
  const mast = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 64' preserveAspectRatio='none'><defs><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='.45' stop-color='${css3(L.hor)}' stop-opacity='0'/><stop offset='1' stop-color='${css3(mixc(L.hor, [1, 1, 1], .3))}' stop-opacity='.78'/></linearGradient></defs>
<path d='${ridgeD(0, .10, .90, 220, 1600, 64, 22, 24)}' fill='${css3(mixc(L.mast, L.hor, .5))}'/><path d='${ridgeD(1, .06, .94, 220, 1600, 64, 4, 30)}' fill='${css3(L.mast)}'/><rect width='1600' height='64' fill='url(#m)'/></svg>`;
  // the strip: three crisp ridges anchored at its foot (fixed 64 px tall, never stretched), pale with distance, the
  // nearest with a hairline of the hour's light on its crest; faded out under the figures at both ends
  const ridgeL = (row, x0, x1, n, w, h, base, amp) => { let d = ""; for (let i = 0; i <= n; i++) { const x = i / n;
    d += `${i ? "L" : "M"}${(x * w).toFixed(1)} ${(h - base - amp * sample(row, x0 + (x1 - x0) * x)).toFixed(1)}`; } return d; };
  const strip = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 64' preserveAspectRatio='none'><defs><linearGradient id='w' x1='0' y1='0' x2='1' y2='0'><stop offset='.30' stop-color='#fff' stop-opacity='0'/><stop offset='.44' stop-color='#fff'/><stop offset='.70' stop-color='#fff'/><stop offset='.84' stop-color='#fff' stop-opacity='0'/></linearGradient><mask id='k'><rect width='1200' height='64' fill='url(#w)'/></mask><linearGradient id='f' x1='0' y1='0' x2='0' y2='1'><stop offset='.62' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#fff' stop-opacity='.55'/></linearGradient></defs>
<g mask='url(#k)'><path d='${ridgeD(0, .04, .96, 300, 1200, 64, 30, 30)}' fill='${css3(mixc(L.k0, L.hor, .66))}'/><path d='${ridgeD(2, .06, .97, 300, 1200, 64, 12, 40)}' fill='${css3(mixc(L.k1, L.hor, .48))}'/><path d='${ridgeD(3, .03, .95, 300, 1200, 64, 0, 30)}' fill='${css3(mixc(L.k2, L.hor, .30))}'/><path d='${ridgeL(3, .03, .95, 300, 1200, 64, 0, 30)}' fill='none' stroke='${css3(mixc(L.sunc, [1, 1, 1], .25))}' stroke-width='1' stroke-opacity='.8' vector-effect='non-scaling-stroke'/><rect width='1200' height='64' fill='url(#f)'/></g></svg>`;
  const det = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 150' preserveAspectRatio='none'><defs><linearGradient id='w' x1='0' y1='0' x2='1' y2='0'><stop offset='.46' stop-color='#fff' stop-opacity='0'/><stop offset='.68' stop-color='#fff'/></linearGradient><mask id='k'><rect width='1200' height='150' fill='url(#w)'/></mask><linearGradient id='f' x1='0' y1='0' x2='0' y2='1'><stop offset='.72' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#fff' stop-opacity='.5'/></linearGradient></defs>
<g mask='url(#k)'><path d='${ridgeD(0, .30, .98, 300, 1200, 150, 26, 26)}' fill='${css3(mixc(L.k0, L.hor, .62))}'/><path d='${ridgeD(2, .36, .99, 300, 1200, 150, 10, 36)}' fill='${css3(mixc(L.k1, L.hor, .42))}'/><path d='${ridgeD(3, .30, .97, 300, 1200, 150, 0, 26)}' fill='${css3(mixc(L.k2, L.hor, .24))}'/><path d='${ridgeL(3, .30, .97, 300, 1200, 150, 0, 26)}' fill='none' stroke='${css3(mixc(L.sunc, [1, 1, 1], .25))}' stroke-width='1' stroke-opacity='.8' vector-effect='non-scaling-stroke'/><rect width='1200' height='150' fill='url(#f)'/></g></svg>`;
  return { mast: svgUrl(mast), strip: svgUrl(strip), det: svgUrl(det) };
}
const css3 = (v) => `rgb(${v.map((x) => Math.round(x * 255)).join(",")})`;

let cache = null;

export default function margalla() {
  if (cache) return cache;
  const K = "margalla", H = `html[data-theme="${K}"]`;
  // palette
  const PAGE = "#F5F6F1", HI = "#F1F3EB", TEXT = "#161E12", SOFT = "#2F3A29", MUTED = "#4D5946", DIM = "#4F5B48";
  const PINE = "#3B6B2C", PINE2 = "#467D35", SUN = "#D98A2B", SUN_DEEP = "#B8701C", SUN_TEXT = "#8E540C";
  const SIDE = "#1A2112", SIDE_FG = "#E8EDDC", SIDE_SOFT = "#B3BE9F";
  const EASE = "cubic-bezier(.16,1,.3,1)";
  // fixed data colours the app writes inline (risk levels, RACI letters, avatars, WhatsApp, gold tabs) are tuned for a dark
  // page; on these pale greens they take the deep ink of the same hue (text only: the sidebar and tab bar keep theirs)
  const RECOLOR = [["37, 211, 102", "#0B7A3B"], ["242, 169, 59", "#8E540C"], ["232, 166, 60", "#8A5405"], ["216, 176, 74", "#765605"],
    ["217, 138, 43", "#8E540C"], ["34, 196, 168", "#08705F"], ["74, 155, 224", "#1F5FA0"], ["229, 72, 77", "#A3202A"], ["14, 143, 110", "#0A7459"],
    ["185, 116, 10", "#8A5405"], ["255, 107, 107", "#B42328"], ["240, 106, 106", "#B42328"], ["178, 106, 16", "#965808"]];
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;
  const KPI = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div`;
  const KPI_B = (x) => `${H} [data-tour="kpi-strip"] > div > div${x}, ${H} [data-tour="health-cards"] > div > div${x}`;
  const PHDR = `${H} div:has(> [data-tour="detail-hero"])`;
  const LBL = "font-family: 'Instrument Sans', 'Inter', sans-serif; font-weight: 600; font-variation-settings: 'wdth' 85;";
  const FIG = "'Instrument Sans', 'Inter Tight', 'Inter', sans-serif";
  const SH_CARD = `calc(var(--mg-shx, 0) * 1px) calc(var(--mg-shy, 5) * 1px + 6px) 22px -12px rgba(22,30,18,.30), calc(var(--mg-shx, 0) * .3px) calc(var(--mg-shy, 5) * .3px + 1px) 3px -1px rgba(22,30,18,.08)`;
  const EDGE = `inset calc(var(--mg-ex, 0) * 1px) 0 0 rgba(255,246,228,.95), inset 0 1px 0 #FFFFFF`;

  // the static ridges (sidebar fallback on phones and before the canvas, phone tab-bar skyline)
  const pathOf = (row, x0, x1, n, w, h, base, amp) => { let d = `M0 ${h}`; for (let i = 0; i <= n; i++) { const x = i / n; d += `L${(x * w).toFixed(1)} ${(h - base - amp * sample(row, x0 + (x1 - x0) * x)).toFixed(1)}`; } return d + `L${w} ${h}Z`; };
  const sideHills = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 244 300' preserveAspectRatio='xMidYMax slice'>
<path d='${pathOf(1, .36, .64, 60, 244, 300, 126, 135)}' fill='#2C3622'/><path d='${pathOf(2, .33, .61, 60, 244, 300, 66, 144)}' fill='#232C1A'/><path d='${pathOf(3, .30, .58, 60, 244, 300, 12, 120)}' fill='#181F10'/></svg>`);
  const tabRidge = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 16' preserveAspectRatio='none'><path d='${pathOf(2, .2, .7, 90, 400, 16, 3, 11)}' fill='${SIDE}'/></svg>`);

  cache = {
    key: K, name: "Margalla", mode: "light", group: "2.0",
    blurb: "The real Margalla skyline, lit by the actual hour in Islamabad: mist at dawn, gold at dusk, city glow at night.",
    swatch: { side: SIDE, page: PAGE, hero: "#E4EBF2", accent: SUN, line: PINE },
    fonts: [font("Instrument Sans", "v2/margalla-instrumentsans.woff2", "400 700"), font("Instrument Serif", "v2/margalla-instrumentserif-italic.woff2", "400", "italic")],
    font: { display: "'Instrument Sans', 'Inter', sans-serif" },
    type: {
      display: { fontWeight: 600, letterSpacing: "-0.015em", fontVariationSettings: "'wdth' 92" },
      h1: { fontWeight: 600, letterSpacing: "-0.015em", fontVariationSettings: "'wdth' 92" },
      h2: { fontWeight: 600, letterSpacing: "-0.015em", fontVariationSettings: "'wdth' 92" },
      label: { fontFamily: "'Instrument Sans', 'Inter', sans-serif", fontWeight: 600, fontSize: 10.5, letterSpacing: "0.08em", fontVariationSettings: "'wdth' 85" },
      metricXL: { fontFamily: FIG, fontWeight: 600, letterSpacing: "-0.02em", fontVariationSettings: "'wdth' 92", fontVariantNumeric: "tabular-nums lining-nums" },
      metric: { fontFamily: FIG, fontWeight: 600, letterSpacing: "-0.02em", fontVariationSettings: "'wdth' 92", fontVariantNumeric: "tabular-nums lining-nums" },
      metricSm: { fontFamily: FIG, fontWeight: 600, letterSpacing: "-0.02em", fontVariationSettings: "'wdth' 92", fontVariantNumeric: "tabular-nums lining-nums" },
    },
    r: { sm: 6, md: 10, lg: 12, xl: 16 },
    brand: { blue: PINE, blueBright: PINE2, gold: SUN, goldDeep: SUN_DEEP, goldText: SUN_TEXT, blueText: PINE, navy: "#2A3A20", navyDeep: "#1A2112" },
    data: { positive: "#2D7A3A", info: "#2F6EA8", warning: "#965808", danger: "#C5382E", neutral: "#5D6A58", violet: "#6A4FB0", cyan: "#147E8A" },
    dataText: { positive: "#1F5D29", info: "#2F6EA8", warning: "#7F4B0B", danger: "#B5352B", neutral: "#56634F", violet: "#6A4FB0", cyan: "#11707B" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: "#FFFFFF", surfaceRaised: "#FFFFFF", surfaceHi: HI,
      surfaceFloat: "#FFFFFF", surfaceOver: "#FFFFFF", glass: "#FFFFFF",
      sidebar: `linear-gradient(180deg, #1E2716, #141A0E)`, sidebarFg: SIDE_FG, sidebarFgSoft: SIDE_SOFT, sidebarFgOn: "#FFFFFF", sidebarName: "#FFFFFF",
      sidebarBorder: "rgba(232,237,220,.12)", sidebarHover: "rgba(232,237,220,.07)", sidebarLogoFilter: "brightness(0) invert(1)",
      header: "rgba(245,246,241,.72)",
      border: "rgba(22,30,18,.08)", borderStrong: "rgba(22,30,18,.14)", borderAccent: "rgba(59,107,44,.35)",
      text: TEXT, textSoft: SOFT, muted: MUTED, dim: DIM, onAccent: "#FFFFFF",
      inputBg: "#FFFFFF", inputBorder: "rgba(22,30,18,.16)", inputFocus: PINE,
      rowAlt: "transparent", rowHover: "rgba(59,107,44,.05)", rowActive: "rgba(59,107,44,.09)",
      shadowSm: "0 1px 2px rgba(22,30,18,.06)",
      shadow: "0 1px 2px rgba(22,30,18,.06), 0 14px 30px -16px rgba(22,30,18,.26)",
      shadowLg: "0 2px 4px rgba(22,30,18,.06), 0 24px 46px -18px rgba(22,30,18,.32)",
      glowSoft: (c) => `0 0 0 1px ${c}55, 0 14px 30px -16px rgba(22,30,18,.26)`,
      glowRingHover: (c) => `0 0 0 1.5px ${c}, 0 16px 32px -14px ${c}55`,
      wash: "16", washStrong: "26", badge: "1F", ring: "55", glow: "30",
      goldText: SUN_TEXT, cursorLight: "rgba(217,138,43,.05)", cursorLightHero: "transparent", ambient: "none",
      hero: "linear-gradient(180deg, #D6E3F0, #EEF1EA)", heroBorder: "rgba(255,255,255,.7)",
      heroFg: TEXT, heroFgSoft: SOFT, heroFgMuted: MUTED, heroFgDim: DIM, heroDivider: "rgba(22,30,18,.10)", heroAccent: PINE,
      heroMotifA: "transparent", heroMotifB: "transparent", heroGlowA: "transparent", heroGlowB: "transparent",
      blue: PINE, blueBright: PINE2, gold: SUN,
    },
    css: chrome2(K, {
      tip: "#FFFFFF", navActive: "rgba(232,237,220,.11)", navShadow: "inset 0 0 0 1px rgba(232,237,220,.10), inset 0 1px 0 rgba(255,255,255,.06)", navOn: "#FFFFFF",
      rail: SUN, railGlow: "0 0 10px rgba(217,138,43,.55)", tile: "rgba(232,237,220,.08)", icon: "#F2D4A8", hoverIcon: "#FFFFFF", hoverTile: "rgba(232,237,220,.06)",
      tabOn: "#F2C27F",
      tabArt: `background: linear-gradient(90deg, transparent, rgba(255,255,255,.34) 30%, rgba(255,255,255,.12) 60%, transparent) 0 4px / 60% 9px no-repeat; inset: 0 -60% 0 -60%; animation: mgTabMist 30s linear infinite;`,
    }) + `
${H} body { background: ${PAGE} !important; }
${H} .pmo-grid { display: none !important; }
${H} body, ${H} table { font-variant-numeric: tabular-nums; }
${H} ::selection { background: rgba(59,107,44,.20); color: ${TEXT}; }
${livingCss(K, { see: { shell: "transparent", page: "rgba(245,246,241,0.32)" }, tilt: false })}
${enterCss(K, { rise: 8, ms: 680, step: 70, ease: EASE })}
/* far to near: the strip and charts first, then the KPI cards, then the table rows */
${H}[data-enter] [data-tour="projects-hero"], ${H}[data-enter] .recharts-wrapper { animation-delay: 0ms; }
${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${H}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${n}), ${H}[data-enter] [data-tour="health-cards"] > div:nth-child(${n}) { animation-delay: ${70 + Math.min(n - 1, 4) * 20}ms; }`).join("\n")}
${Array.from({ length: 12 }, (_, i) => `${H}[data-enter] tbody > tr:nth-child(${i + 1}) { animation-delay: ${140 + Math.min(i, 8) * 10}ms; }`).join("\n")}
canvas.pmo-living-app, canvas.pmo-living-hero { animation: mgFade .6s ease-out backwards; }
/* a tab change keeps the panorama (only a page change brings it in again) */
${H}[data-enter-kind="tab"] [data-tour="hero"] > .pmo-scan { animation: none !important; }
@keyframes mgFade { from { opacity: 0; } }

/* ── the sidebar: an olive-pine hillside (drawn behind the app on computers; the static hills on phones) ── */
${H} [data-sidebar] { border-right: 0 !important; }
@media (min-width: 720px) { ${H} [data-sidebar] { box-shadow: 1px 0 0 rgba(22,30,18,.25) !important; } }
@media (max-width: 719px) { ${H} [data-sidebar] { box-shadow: none !important; } }
${H} [data-sidebar]::before { background: ${sideHills} bottom / 100% 42% no-repeat; }
@media (min-width: 720px) { ${H}[data-living-sidebar="gl"] [data-sidebar]::before, ${H}[data-living-sidebar="still"] [data-sidebar]::before { background: none; } }
${H} [data-sidebar] [data-nav] { border-radius: 10px !important; position: relative; transition: background .2s ease, color .2s ease !important; }
${H} [data-sidebar] [data-nav]:not([aria-current])::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: linear-gradient(0deg, rgba(242,212,168,.16), rgba(242,212,168,0) 72%); opacity: 0; transform: translateY(6px); transition: opacity .3s ease, transform .3s ${EASE}; }
${H} [data-sidebar] [data-nav]:not([aria-current]):hover::after { opacity: 1; transform: none; }
${H} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${H} [data-sidebar] button[aria-label$="sidebar"], ${H} [data-sidebar] > button[title$="sidebar"] { background: #263020 !important; border-color: rgba(232,237,220,.28) !important; color: ${SIDE_FG} !important; box-shadow: 0 0 0 3px rgba(20,26,14,.6) !important; }
${H} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${SUN}, ${SUN_DEEP}) !important; color: #20160A !important; box-shadow: 0 0 0 2px rgba(20,26,14,.8), 0 0 0 3px rgba(242,194,127,.35) !important; }
${H} [data-role-label] { color: #F2D4A8 !important; background: rgba(217,138,43,.14) !important; border-color: transparent !important; box-shadow: inset 0 0 0 1px rgba(217,138,43,.30); }
${H} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${SUN} !important; color: #20160A !important; box-shadow: none !important; }
${H} #pmo-bottom-tabs span[aria-label$="new"] { background: ${SUN} !important; color: #20160A !important; box-shadow: none !important; }
${H} [data-tour="brand"] div[style*="width: 13px"] { background: ${SUN} !important; opacity: 1 !important; }
${H} [data-topbar] span[style*="width: 11px"] { background: ${PINE} !important; opacity: 1 !important; }
${H} #pmo-bottom-tabs .pmo-ico-glow, ${H} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }

/* ── top bar: valley-air glass, no blur over the living layer ── */
${H} [data-topbar] { border-bottom: 1px solid rgba(22,30,18,.08) !important; box-shadow: 0 1px 0 rgba(255,255,255,.65) inset !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${H} [data-tour="page-title"] { font-weight: 600 !important; letter-spacing: -0.015em !important; font-variation-settings: 'wdth' 92; }

/* ── the masthead is a stage: the Margallas behind every page title, which sits on a feathered scrim plate ── */
${LIVE} [data-topbar] { background: var(--mg-mastart, none) bottom / 100% 64px no-repeat, linear-gradient(180deg, rgba(245,246,241,.06), rgba(245,246,241,.20)) !important; border-bottom-color: rgba(22,30,18,.07) !important; }
${LIVE} [data-topbar] > div:has(> [data-tour="page-title"]) { flex: 0 1 auto !important; margin-right: auto; min-width: 0; background: rgba(245,246,241,.82); border-radius: 12px;
  padding: 5px 14px 6px; margin-left: -14px; box-shadow: 0 0 16px 7px rgba(245,246,241,.62); }
${LIVE} [data-topbar] > span:not(:has(button)) { background: rgba(245,246,241,.82); border-radius: 10px; padding: 3px 8px; box-shadow: 0 0 12px 5px rgba(245,246,241,.55); }
${LIVE} [data-topbar] button { background-color: rgba(250,251,247,.86) !important; box-shadow: 0 1px 2px rgba(22,30,18,.06), 0 0 0 1px rgba(22,30,18,.07) !important; }
${LIVE} [data-topbar] button:hover { background-color: #FFFFFF !important; }

/* ── the dashboard header: the panorama (drawn under every figure; the figures sit on mist) ── */
${H} [data-tour="hero"] { border-color: rgba(255,255,255,.75) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 1px 2px rgba(22,30,18,.06), ${SH_CARD} !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding-top: 26px !important; padding-bottom: 124px !important; align-items: flex-start !important; } }
${H} [data-tour="hero"] > .pmo-scan { background: var(--mg-poster, linear-gradient(180deg, #D6E3F0, #EEF1EA)) center / cover no-repeat; }
${H} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { background: rgba(22,30,18,.10) !important; align-self: auto !important; height: 64px; }
${H} [data-tour="hero"] > div:not(.pmo-scan), ${H} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
${H} .pmo-verdict { font-family: 'Instrument Serif', Georgia, serif !important; font-style: italic !important; font-weight: 400 !important; letter-spacing: -0.01em !important; font-variation-settings: normal !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] .pmo-verdict { font-size: 36px !important; line-height: 1.05; } }
${H} .pmo-verdict::before { background: radial-gradient(closest-side, rgba(255,255,255,.9), rgba(255,255,255,0)); opacity: .55; inset: -12px -26px; }
${H} .pmo-hot .pmo-verdict::before { animation: none; }
/* the light lands on the figures as the mist lifts (once per session): a sweep in the same contrast class */
@keyframes mgSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${H}[data-mg-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${H}[data-mg-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${H}[data-mg-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 38%, ${SUN_TEXT} 46%, #6E4108 50%, ${SUN_TEXT} 54%, currentColor 62% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: mgSweep .4s ease-out both; }
${H}[data-mg-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${H}[data-mg-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: glass .62, the sky and a distant ridge behind it ── */
@media (min-width: 720px) {
  ${LIVE} [data-tour="projects-hero"] { background: var(--mg-stripart, none) bottom / 100% 64px no-repeat, linear-gradient(90deg, rgba(255,255,255,.80) 0 27%, rgba(255,255,255,.14) 40%, rgba(255,255,255,.14) 73%, rgba(255,255,255,.80) 85%) !important; }
  ${LIVE} div:has(> [data-tour="detail-hero"]) { background: var(--mg-detart, none) bottom / 100% 150px no-repeat, linear-gradient(90deg, rgba(255,255,255,.70) 0 42%, rgba(255,255,255,.24) 72%) !important; }
}
${H} [data-tour="projects-hero"] { background: rgba(255,255,255,.56) !important; border-color: rgba(255,255,255,.75) !important; box-shadow: inset 0 1px 0 #FFFFFF, ${SH_CARD} !important; }
${H} [data-tour="projects-hero"] { isolation: isolate; }
${PHDR} { background: rgba(255,255,255,.58) !important; box-shadow: inset 0 1px 0 #FFFFFF, ${SH_CARD} !important; border-color: rgba(255,255,255,.75) !important; }
${H} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.015em !important; }
${H} [data-tour="detail-approved"] > div:nth-child(2) { color: ${PINE} !important; }

/* ── KPI cards: white concrete plates lit by the real sun (the card and its figures never move) ── */
${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 16px !important; }
${KPI} { background: #FFFFFF !important; transform: none !important; isolation: isolate; border-color: var(--mg-edge, rgba(22,30,18,.08)) !important;
  box-shadow: ${EDGE}, 0 0 0 0 transparent, ${SH_CARD} !important; transition: border-color .4s ease, box-shadow .4s ease !important; }
${KPI_B("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: linear-gradient(180deg, rgba(241,243,235,.9), rgba(255,255,255,0) 30%), linear-gradient(0deg, rgba(59,107,44,.05), transparent 36%);
  box-shadow: inset 0 -2px 0 rgba(59,107,44,.55);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; }
${KPI_B("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .35s ease;
  background: radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(217,138,43,.07), transparent 70%); }
${KPI_B("[data-spot]::after")} { opacity: 1; }
${KPI_B("[data-mg-lp]")} { border-color: rgba(217,138,43,.55) !important; box-shadow: ${EDGE}, 0 0 0 3px rgba(217,138,43,.16), ${SH_CARD} !important; }
${H} [data-kpi] > div .pmo-cursor-light { display: none; }
${H} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${H} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }
/* other cards take the sun's shadow too */
${H} .pmo-page div:has(> .recharts-responsive-container), ${H} [data-tour="projects-table"] { box-shadow: inset 0 1px 0 #FFFFFF, ${SH_CARD} !important; }

/* ── tab strip: a pine bar with a soft sun-amber glow at its centre, arriving as if from far ── */
${H} [data-tour="tab-strip"] { border-bottom-color: rgba(22,30,18,.10) !important; background: rgba(245,246,241,.86); border-radius: 12px 12px 0 0; }
${H} [data-tour="tab-strip"] > div:last-child { height: 3px !important; bottom: -2px !important; border-radius: 3px !important;
  background: radial-gradient(40% 220% at 50% 50%, #F2B45E, rgba(242,180,94,0) 70%), ${PINE} !important; box-shadow: 0 2px 10px -2px rgba(217,138,43,.55) !important;
  transition: left .6s ${EASE}, width .6s ${EASE} !important; }
${H}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: mgFar .6s ${EASE} both; }
@keyframes mgFar { from { transform: scaleX(.96); opacity: .4; } }
${H} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(245,246,241,.82); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }

/* ── tables: a concrete header plate; a sunlit wash from the sun's side on the hovered row ── */
${H} table thead th { background: ${HI} !important; color: ${SOFT} !important; ${LBL} font-size: 10.5px !important; letter-spacing: .08em !important; text-transform: uppercase;
  box-shadow: inset 0 -1px 0 rgba(22,30,18,.12) !important; border-bottom-color: transparent !important; }
${H} [data-tour="projects-thead"] > tr:first-child > th { padding-top: 11px !important; padding-bottom: 8.5px !important; line-height: 14px !important; }
${H} table tbody td { border-bottom-color: rgba(22,30,18,.06) !important; }
${H} table, ${H} [data-tour="projects-table"], ${H} [data-tour="projects-filters"] { background-color: #FFFFFF !important; }
${H} table tbody tr > td { background-color: #FFFFFF; }
${H} table tbody tr:hover > td { background: linear-gradient(var(--mg-wash, 90deg), rgba(217,138,43,.08), rgba(217,138,43,0) 55%), #FFFFFF !important; }
${H} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${PINE} !important; }
${H} table tbody td > span[aria-hidden="true"][style*="width: 96px"] { background: linear-gradient(90deg, transparent, #FFFFFF 55%) !important; }

/* ── charts: the cumulative area is a hill (pine to clear), drawn far to near; soft pine glow on the lines ── */
${H} .recharts-cartesian-grid-horizontal line { stroke: rgba(22,30,18,.07) !important; stroke-dasharray: 0 !important; }
${H} .recharts-cartesian-grid-vertical line, ${H} .recharts-cartesian-axis-line, ${H} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${H} .recharts-cartesian-axis-tick-value, ${H} .recharts-cartesian-axis-tick text { fill: ${MUTED} !important; font-variant-numeric: tabular-nums; }
${H} #pmoActualFill stop:first-child { stop-color: ${PINE}; stop-opacity: .34; }
${H} #pmoActualFill stop:last-child { stop-color: ${PINE}; stop-opacity: 0; }
${H} #pmoPlannedFill stop:first-child { stop-opacity: .12; }
${H} .recharts-line-curve, ${H} .recharts-area-curve { filter: drop-shadow(0 0 3px rgba(59,107,44,.35)); }
${H} .recharts-cartesian-grid { animation: mgGrid .5s ease-out backwards; }
@keyframes mgGrid { from { opacity: 0; } }
${H} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: mgBar .68s ${EASE} .12s backwards; }
${H} .recharts-bar-rectangle path { stroke: rgba(255,255,255,.85); stroke-width: 1px; paint-order: stroke; }
@keyframes mgBar { from { transform: scaleY(.0); opacity: .2; } }
${H} .recharts-area, ${H} .recharts-line { animation: mgLine .9s ${EASE} .24s backwards; }
@keyframes mgLine { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
${H} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${H} .recharts-tooltip-cursor { fill: rgba(59,107,44,.06) !important; }
${H} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid rgba(59,107,44,.28) !important; box-shadow: 0 14px 30px -14px rgba(22,30,18,.32) !important; }
${H} [role="tooltip"] { border-color: rgba(22,30,18,.14) !important; box-shadow: 0 24px 44px -22px rgba(22,30,18,.38), 0 0 0 1px rgba(22,30,18,.06) !important; }
${H} .mg-sun-dot { fill: ${SUN}; stroke: #FFFFFF; stroke-width: 1.5px; pointer-events: none; }

/* buttons press; the pine primary is magnetic */
${H} button:active { scale: .975; }
/* the risk register's hard-coded navy buttons take the pine of the other primary buttons */
${H} .pmo-world button[style*="background: rgb(24, 80, 120)"] { background: ${PINE} !important; }
/* the edit pencil waits at the card's foot on computers, so the condensed labels get the whole width */
${H} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
${H} [data-kpi] div[style*="opacity: 0.55"], ${H} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; }
/* every KPI label whole at 1280-1440 px: a narrower cut of the same face, a tighter track, a smaller icon tile */
${H} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .05em !important; font-variation-settings: 'wdth' 76 !important; }
${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
${H} [data-kpi] div:has(> div[style*="width: 28px"]) { gap: 7px !important; }

/* ── legibility: every word and control readable against what is really behind it ── */
${RECOLOR.map(([c, to]) => `${H} :where([style^="color: rgb(${c})"], [style*="; color: rgb(${c})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *)) { color: ${to} !important; }`).join("\n")}
/* quiet controls rest at a readable strength (they were 40 % ghosts); Delete turns red only under the pointer */
${H} [data-kpi] button[aria-label^="Edit"] { opacity: .86 !important; color: ${MUTED} !important; }
${H} [data-kpi] button[aria-label^="Edit"]:hover { opacity: 1 !important; color: ${PINE} !important; }
${H} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${H} td button[aria-label="Edit project"] { color: ${MUTED} !important; }
${H} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${MUTED} !important; }
${H} tbody tr:hover button[aria-label="Delete project"] { color: #B42328 !important; }
/* the unread dot keeps its pulse as a ring of sun, never by fading its figure */
@keyframes mgDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(217,138,43,.55); } 60% { box-shadow: 0 0 0 5px rgba(217,138,43,0); } }
${H} .past-dot { animation: mgDot 2.6s ease-out infinite !important; opacity: 1 !important; }
${H}[data-calm] .past-dot { animation: none !important; }
/* the project header's badges and buttons sit on white glass, never on the hills */
${H} [data-tour="detail-badges"] > span, ${H} [data-tour="detail-hero"] button { box-shadow: inset 0 0 0 100px rgba(255,255,255,.66), 0 1px 2px rgba(22,30,18,.06) !important; }
/* Updates: the list and the thread are white panes standing in the valley air */
${H} [data-tour="updates-list"] { background: linear-gradient(180deg, rgba(255,255,255,.96), rgba(250,251,247,.94)) !important; box-shadow: inset -1px 0 0 rgba(22,30,18,.08), ${SH_CARD} !important; }
${H} [data-tour="updates-thread"] { background: rgba(252,253,250,.86) !important; }
${H} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid rgb(242, 169, 59)"] { border-bottom-color: ${PINE} !important; color: ${PINE} !important; }

/* ── phone tab bar: the skyline (the same profile), sky colours by the hour, a mist band crossing in 30 s ── */
${H} #pmo-bottom-tabs { background: ${tabRidge} 0 0 / 100% 16px no-repeat, linear-gradient(180deg, var(--mg-tab1, #D2E1F0) 0, var(--mg-tab2, #EEF1EA) 13px, ${SIDE} 13px, #141A0E) !important;
  border-top: 0 !important; box-shadow: 0 -8px 22px -14px rgba(20,26,14,.6) !important; }
@keyframes mgTabMist { from { transform: translate3d(-30%, 0, 0); } to { transform: translate3d(30%, 0, 0); } }
${H} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 3px !important; top: 15px !important; background: #F2C27F !important; box-shadow: 0 0 10px rgba(242,194,127,.7) !important; }

/* ── a cloud shadow passes over the masthead hills and the projects strip on a page change (1.6 s) ── */
${H} [data-topbar]::after, ${H} [data-tour="projects-hero"]::before { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; z-index: -1; opacity: 0;
  background: radial-gradient(50% 70% at 50% 100%, rgba(22,30,18,.13), rgba(22,30,18,0)) -70% 100% / 46% 100% no-repeat; }
${H}[data-mg-cloud] [data-topbar]::after, ${H}[data-mg-cloud] [data-tour="projects-hero"]::before { animation: mgCloudPass 1.6s cubic-bezier(.45,0,.3,1) both; }
${H}[data-mg-cloud] [data-tour="projects-hero"]::before { animation-delay: .18s; }
@keyframes mgCloudPass { 0% { background-position: -70% 100%; opacity: 0; } 18%, 82% { opacity: 1; } 100% { background-position: 170% 100%; opacity: 0; } }

/* ── black kites (cheel) circling over the range in daylight: three vector birds on compositor-only transforms ── */
${H} .mg-kites { position: absolute; inset: 0; pointer-events: none; overflow: hidden; border-radius: inherit; opacity: 0; transition: opacity 2.4s ease; }
${H}[data-mg-birds] .mg-kites { opacity: 1; }
${H} .mg-kite { position: absolute; width: 0; height: 0; animation: mgKx var(--d) ease-in-out infinite alternate; animation-delay: var(--dl); }
${H} .mg-kite > i { position: absolute; display: block; animation: mgKy var(--d) ease-in-out infinite alternate, mgBank calc(var(--d) * 2) ease-in-out infinite; animation-delay: calc(var(--dl) - var(--d) / 2), var(--dl); }
@keyframes mgBank { 0%, 50%, 100% { rotate: 0deg; scale: 1; } 25% { rotate: 9deg; scale: 1.06; } 75% { rotate: -9deg; scale: .94; } }
${H} .mg-kite svg { display: block; width: var(--w); height: auto; transform-origin: 50% 55%; margin: calc(var(--w) * -.15) 0 0 calc(var(--w) * -.5); animation: mgFlap var(--f) linear infinite; animation-delay: var(--dl); fill: rgba(28,36,30,var(--o)); }
@keyframes mgKx { from { transform: translate3d(calc(var(--r) * -1), 0, 0); } to { transform: translate3d(var(--r), 0, 0); } }
@keyframes mgKy { from { transform: translate3d(0, calc(var(--r) * -.26), 0); } to { transform: translate3d(0, calc(var(--r) * .26), 0); } }
@keyframes mgFlap { 0%, 80%, 100% { transform: scaleY(1) rotate(0deg); } 84% { transform: scaleY(.4) rotate(-2deg); } 88% { transform: scaleY(1.06); } 92% { transform: scaleY(.45) rotate(2deg); } 96% { transform: scaleY(1); } }
${H}[data-calm] .mg-kites, ${H}[data-mg-fog] .mg-kites { display: none; }
@media (max-width: 719px) { ${H} .mg-kite { bottom: auto !important; top: var(--pt); } }

/* ── reduced motion: the still frame of the current hour ── */
${H}[data-calm] #pmo-bottom-tabs::before { animation: none; transform: none; }

/* ── phone: the top 184 px of the stacked header is the ridge band; the figures sit below it on mist ── */
@media (max-width: 719px) {
  ${H} [data-tour="hero"] { padding-top: 192px !important; }
  ${H} [data-tour="hero"] > .pmo-scan { background: var(--mg-poster-phone, var(--mg-haze, #F4F6F2)) top / 100% 184px no-repeat, var(--mg-haze, #F4F6F2); }
  ${H} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { height: 184px !important; bottom: auto !important; border-radius: 16px 16px 0 0 !important; }
  ${H} [data-tour="kpi-strip"], ${H} [data-tour="health-cards"] { gap: 14px !important; }
  ${H} [data-sidebar] { background: linear-gradient(180deg, #1E2716, #141A0E) !important; }
}
`,
    live(o) {
      const calm = !!o.calm;
      alive(o, { see: PAGE, tiltMax: 2.5 });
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
  const pp = (v, m) => { const x = v % (2 * m); return m - Math.abs(m - x); };   // ping-pong: never jumps
  const fr = (v) => v - Math.floor(v);
  const MKEY = "pmo-v2-moment-margalla";

  // the clock: the real sun (a test override in hours PKT: localStorage pmo-margalla-hour)
  const clockMs = () => {
    let h = null; try { const v = localStorage.getItem("pmo-margalla-hour"); if (v !== null && v !== "") h = parseFloat(v); } catch {}
    const ms = Date.now();
    if (h == null || !isFinite(h)) return ms;
    const day = Math.floor((ms + 5 * 3600e3) / 86400e3) * 86400e3 - 5 * 3600e3;
    return day + h * 3600e3;
  };

  const S = {
    stamp: -1, t: 0, L: null, sun: null, lightAt: -1e9,
    rev: 1, lightsK: 1, cloud: null, touch: null, mz: calm ? 1.36 : 0,
    shift: { v: 0, w: 0, t: 0 }, lastScroll: null, lastScrollT: 0,
    mo: { state: "done", t0: 0, k: 1, base: 0, at: 0, swept: false, lastTxt: "", lastChange: 0 },
  };
  let seen = false; try { seen = !!sessionStorage.getItem(MKEY); } catch {}
  if (!seen && !calm && !sim) { S.mo.state = "wait"; S.rev = 0; S.lightsK = 0; }

  function relight() {
    const s = sunAt(clockMs()); S.sun = s; S.L = lightAt(s.el, s.am);
    // css: the sun's shadow and sunlit edge on every card, the hour's sky on the phone tab bar, the hero poster
    const az = s.az * RAD, sx = Math.sin(az), behind = -Math.cos(az);
    const day = s.el > -3, Lh = 4 + 8 * (1 - Math.min(1, Math.max(0, s.el) / 60));
    const shx = day ? -sx * Lh * .9 : 0, shy = day ? Math.max(0, behind) * Lh * .4 : 2;
    const ex = day && Math.abs(sx) > .3 ? (sx > 0 ? -1 : 1) : 0;
    const st = html.style;
    S.shad = [shx, -shy - 6];
    st.setProperty("--mg-shx", shx.toFixed(1)); st.setProperty("--mg-shy", shy.toFixed(1)); st.setProperty("--mg-ex", String(ex));
    st.setProperty("--mg-wash", sx > 0 ? "270deg" : "90deg");
    const L = S.L;
    st.setProperty("--mg-edge", `rgba(${Math.round(L.sunc[0] * 200)},${Math.round(L.sunc[1] * 170)},${Math.round(L.sunc[2] * 120)},${(.10 + .14 * Math.min(1, L.mie * 1.4)).toFixed(2)})`);
    st.setProperty("--mg-tab1", css3(L.top)); st.setProperty("--mg-tab2", css3(L.hor));
    const fog = S.mo.state === "wait";
    st.setProperty("--mg-poster", fog ? `linear-gradient(180deg, #F3F5F1, #F7F8F5)` : poster(L));
    st.setProperty("--mg-poster-phone", fog ? `linear-gradient(180deg, #F3F5F1, #F7F8F5)` : posterPhone(L));
    st.setProperty("--mg-haze", css3(L.haze));
    const art = hillArt(L); st.setProperty("--mg-mastart", art.mast); st.setProperty("--mg-stripart", art.strip); st.setProperty("--mg-detart", art.det);
    S.lightAt = now();
  }
  // the poster under the hero canvas (before it is built, or if WebGL is missing): the same ridges as SVG, this hour
  function poster(L) {
    const W = 1200, Hh = 226, bandH = 152, V = .05;
    const yOf = (y) => (Hh - y * bandH).toFixed(1);
    const path = (row, base, amp) => { let d = `M0 ${Hh}`; for (let i = 0; i <= 160; i++) { const x = i / 160; d += `L${(x * W).toFixed(1)} ${yOf(base + amp * sample(row, .012 + .976 * x))}`; } return d + `L${W} ${Hh}Z`; };
    const s = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${Hh}' preserveAspectRatio='none'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${css3(L.top)}'/><stop offset='.8' stop-color='${css3(L.hor)}'/></linearGradient></defs>
<rect width='${W}' height='${Hh}' fill='url(#s)'/><path d='${path(0, V + .50, .28)}' fill='${css3(L.k0)}' opacity='.4'/><path d='${path(1, V + .33, .34)}' fill='${css3(L.k1)}' opacity='.58'/><path d='${path(2, V + .14, .44)}' fill='${css3(L.k2)}' opacity='.85'/><path d='${path(3, V + .03, .30)}' fill='${css3(L.k3)}'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}") bottom / 100% 226px no-repeat, linear-gradient(180deg, ${css3(L.top)}, ${css3(L.hor)})`;
  }
  function posterPhone(L) {
    const W = 400, Hh = 184, bandH = 146, bandY = 9, V = .05;
    const yOf = (y) => (Hh - bandY - y * bandH).toFixed(1);
    const path = (row, base, amp) => { let d = `M0 ${Hh}`; for (let i = 0; i <= 100; i++) { const x = i / 100; d += `L${(x * W).toFixed(1)} ${yOf(base + amp * sample(row, .24 + .42 * x))}`; } return d + `L${W} ${Hh}Z`; };
    const s = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${Hh}' preserveAspectRatio='none'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${css3(L.top)}'/><stop offset='.8' stop-color='${css3(L.hor)}'/></linearGradient></defs>
<rect width='${W}' height='${Hh}' fill='url(#s)'/><path d='${path(1, V + .33, .34)}' fill='${css3(L.k1)}' opacity='.5'/><path d='${path(2, V + .14, .44)}' fill='${css3(L.k2)}' opacity='.85'/><path d='${path(3, V + .03, .30)}' fill='${css3(L.k3)}'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  }
  relight();
  setInterval(() => { if (!document.hidden) relight(); }, 5 * 60e3);

  const springStep = (s, target, dt, k = 120, c = 20) => { const a = k * (target - s.v) - c * s.w; s.w += a * dt; s.v += s.w * dt; };
  function step() {
    const n = now(); if (n - S.stamp < 4) return; const rdt = S.stamp < 0 ? 0 : Math.min(2, (n - S.stamp) / 1000), dt = Math.min(.05, rdt); S.stamp = n;
    S.t = calm ? 40 : (n - T0) / 1000;
    // the mist's own clock: a little livelier when the high sun's cloud shadows are gone (dawn, golden hour, dusk, night)
    if (!calm) S.mz += rdt * .042 * (1 + .55 * (1 - Math.max(0, Math.min(1, ((S.sun ? S.sun.el : 20) - 4) / 10))) + .25 * (S.L ? S.L.night : 0));
    if (n - S.lightAt > 60e3) relight();
    springStep(S.shift, S.shift.t, dt); S.shift.t *= Math.exp(-dt * 3);
    moment(n);
  }
  const mt = (n) => S.mo.base + (n - S.mo.t0) / 1000 * S.mo.k;
  function moment(n) {
    const M = S.mo;
    if (M.state === "done") { S.rev = 1; S.lightsK = 1; return; }
    if (M.state === "wait") {
      if (n - (M.at || 0) < 200) return; M.at = n;
      if (html.getAttribute("data-living-hero") !== "gl") return;
      const h = document.querySelector('[data-tour="hero"]'); if (!h) return;
      const r = h.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) return;
      M.state = "run"; M.t0 = n; M.k = 1; M.base = 0; M.lastChange = n;
      const fast = () => { if (M.state !== "run") return; const tm = mt(now()); M.base = tm; M.t0 = now(); M.k = Math.max(1, (3 - tm) / .3); };
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((e) => addEventListener(e, fast, { passive: true, once: true }));
      return;
    }
    const tm = mt(n);
    // the count-up: the Total CAPEX text stops changing
    const tot = document.querySelector('[data-tour="hero-total"] > div:nth-child(2) > span:last-child');
    const txt = tot ? tot.textContent : "";
    if (txt !== M.lastTxt) { M.lastTxt = txt; M.lastChange = n; }
    const e = Math.min(1, tm / 2.0); S.rev = 1 - Math.pow(1 - e, 2.2);
    const counted = n - M.lastChange > 180 || M.k > 1;
    if (!M.swept && ((tm >= 2.0 && counted) || tm >= 2.55)) {
      M.swept = true; M.sweptAt = tm; html.setAttribute("data-mg-sweep", ""); setTimeout(() => html.removeAttribute("data-mg-sweep"), 720);
    }
    S.lightsK = M.swept ? Math.min(1, (tm - M.sweptAt) / .55) : 0;
    if (tm >= 3 && M.swept) { M.state = "done"; S.rev = 1; S.lightsK = 1; try { sessionStorage.setItem(MKEY, "1"); } catch {} relight(); }
  }

  // the profile texture, bound through the layer's own context on the first draw of every (re)built context
  const binder = (get) => { let cv = null, tex = null;
    return () => { step(); const h = get(), c = h && h.canvas; if (!c) return 0;
      let gl = null; try { gl = c.getContext("webgl") || c.getContext("experimental-webgl"); } catch {}
      if (!gl || gl.isContextLost()) { tex = null; return 0; }
      if (c !== cv || !tex) {
        cv = c; tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 512, 4, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, prof());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        c.addEventListener("webglcontextrestored", () => { tex = null; }, { once: true });
      }
      return 1; }; };

  // sun / moon in the panorama: x from the real azimuth (the view looks north: east is on the right), y = elevation
  const sunU = () => { const s = S.sun; const a = ((s.az + 180) % 360) - 180;   // east positive
    const x = .5 + a / 136, vis = Math.max(0, Math.min(1, (112 - Math.abs(a)) / 30)) * Math.max(0, Math.min(1, (s.el + 5) / 4));
    const glowVis = Math.max(0, Math.min(1, (150 - Math.abs(a)) / 40)) * Math.max(0, Math.min(1, (s.el + 5) / 4));
    return [Math.max(-.2, Math.min(1.2, x)), s.el, phone ? 11 : 13, Math.max(vis, glowVis * .8)]; };
  // the moon: rises on the right after dusk, sets on the left before dawn (an arc through the night, not an ephemeris)
  const moonU = () => { const s = S.sun; const f = ((s.az - 180 + 360) % 360) / 360;
    const vis = Math.max(0, Math.min(1, (-s.el - 4) / 6));
    return [1 - f, .8 + 1.6 * Math.sin(Math.PI * Math.max(0, Math.min(1, (f - .15) / .7))), 7, vis]; };
  const cloudU = () => { if (!S.cloud) return [0, 0]; const a = (now() - S.cloud) / 1600; if (a >= 1) { S.cloud = null; return [0, 0]; } return [a, Math.sin(Math.PI * Math.min(1, a * 1.15))]; };
  const L = (k) => () => S.L[k];
  const shared = {
    u_top: L("top"), u_hor: L("hor"), u_sunc: L("sunc"), u_mistc: L("mist"), u_mistA: L("mistA"), u_night: L("night"),
    u_drift: () => [pp(S.t * .11, 90), pp(S.t * .018, 40)], u_tw: () => [fr(S.t * .25), 0],
    u_lights: () => Math.max(0, Math.min(1, (-S.sun.el - 2) / 4)) * S.lightsK, u_cloud: cloudU,
  };

  let app = null, hero = null;
  // ── app layer ──
  const SEL = (n) => `[data-tour="kpi-strip"] > div:nth-child(${n}) > div, [data-tour="health-cards"] > div:nth-child(${n}) > div`;
  const rects = { u_side: "[data-sidebar]", u_nav: "[data-sidebar] > nav" };
  for (let i = 0; i < 7; i++) rects["u_c" + i] = SEL(i + 1);
  rects.u_c7 = '[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])';
  rects.u_c8 = '.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]';
  rects.u_c9 = ".pmo-page .pmo-reveal > div";
  rects.u_c10 = ".pmo-page .pmo-reveal + .pmo-reveal > div";
  rects.u_c11 = '.pmo-page .pmo-card-in, [data-tour="projects-filters"]';
  const heroRect = () => { const el = document.querySelector('[data-tour="hero"]'); return el; };
  let heroCache = { el: null, r: null, at: 0 };
  const appU = {
    u_ok: binder(() => app), ...shared,
    u_cirr: L("cirr"), u_mast: L("mast"), u_k1: L("k1"), u_k2: L("k2"), u_foot: L("foot"), u_foot2: L("foot2"),
    u_top: () => S.L.atop, u_hor: () => S.L.ahor,
    u_sa: [.118, .153, .086], u_sb: [.078, .102, .055], u_s0: [.142, .180, .112], u_s1: [.100, .133, .074], u_s2: [.060, .082, .040],
    u_smist: [.165, .204, .126], u_stint: L("stint"),
    u_shad: () => S.shad,
    u_sunF: () => {
      // the sun in app pixels: on its bearing above the dashboard header, else top right
      const c = app && app.canvas; const k = c && c._hr ? c.width / c._hr.width : .5, hh = c ? c.height : innerHeight * .5;
      const n = now(); if (n - heroCache.at > 300) { heroCache.at = n; const el = heroRect(); heroCache.r = el ? el.getBoundingClientRect() : null; }
      const r = heroCache.r, s = sunU(), str = S.sun.el > -3 ? 1 : .35;
      if (r && r.width && r.bottom > 0) return [(r.left + r.width * Math.max(.06, Math.min(.94, s[0]))) * k, hh - (r.top + 10) * k, str, 0];
      return [innerWidth * .85 * k, hh * .97, str, 0];
    },
    u_desk: phone ? 0 : 1, u_mie: L("mie"), u_lit2: () => Math.min(1, S.L.rim * S.L.lit * 1.4), u_ap: () => [pp(S.t * .04, 3000), pp(S.t * .09, 3000)],
  };
  app = layer({ where: "app", name: "app", fragment: APP(phone), uniforms: { ...appU, u_tick: 0 }, rects, fallback: "#F5F6F1",
    still: 40, scale: phone ? .4 : .5, budget: phone ? 220000 : 900000 });

  // ── hero layer ──
  const heroU = {
    u_ok: binder(() => hero), ...shared,
    u_mie: L("mie"), u_k0: L("k0"), u_k1: L("k1"), u_k2: L("k2"), u_k3: L("k3"),
    u_mistA: () => Math.max(.44, S.L.mistA), u_lit: L("lit"), u_rim: L("rim"), u_haze: L("haze"), u_sun: sunU, u_moon: moonU,
    u_ph: () => [pp(S.t * .030, 3000), pp(S.t * .028, 3000), pp(S.mz, 3000), pp(S.t * .16, 3000)],
    u_car: () => (S.t * .9) % 64, u_rev: () => S.rev, u_dayk: () => Math.max(0, Math.min(1, (S.sun.el - 4) / 10)), u_shift: () => Math.max(-1.2, Math.min(1.2, S.shift.v)),
    u_touch: () => { const t = S.touch; if (!t) return [0, 0, 0, 0]; const a = (now() - t.t) / 600; if (a >= 1) { S.touch = null; return [0, 0, 0, 0]; }
      const c = hero && hero.canvas; if (!c || !c._hr) return [0, 0, 0, 0]; const k = c.width / c._hr.width;
      return [(t.x - c._hr.left) * k, c.height - (t.y - c._hr.top) * k, 1 - a * a, 0]; },
    u_tick: 0,
  };
  // the panorama is crisp art: device resolution (2 internal px per CSS px on a retina Mac or iPhone)
  hero = layer({ where: "hero", name: "hero", fragment: HERO(phone), uniforms: heroU, still: 40, scale: "device",
    rects: { u_pv: '[data-tour="hero"] > div:has(.pmo-verdict) > div:has(> .pmo-verdict)', u_pc: '[data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"])',
      u_ps: '[data-tour="hero"] div:has(> [data-tour="hero-spi-hint"])', u_pt: '[data-tour="hero-total"]', u_vt: '[data-tour="hero"] .pmo-verdict' } });

  // ── sidebar layer (computers): the hillside at device resolution, 30 fps is plenty for slow mist ──
  let side = null;
  if (!phone) side = layer({ where: "sidebar", name: "sidebar", fragment: SIDE, still: 40, scale: "device", fps: 30, fallback: "linear-gradient(180deg, #1E2716, #141A0E)",
    uniforms: { u_ok: binder(() => side), u_sunc: L("sunc"), u_drift: shared.u_drift, u_tw: shared.u_tw, u_lights: shared.u_lights, u_mistA: L("mistA"),
      u_stint: L("stint"), u_lit2: () => Math.min(1, S.L.rim * S.L.lit * 1.4), u_ap: () => [pp(S.t * .04, 3000), pp(S.t * .09, 3000)], u_tick: 0 } });

  // reduced motion: the still frame of the current hour, re-drawn every 5 minutes as an image change
  if (calm) { setInterval(() => { if (document.hidden) return; relight(); app.set("u_tick", Math.random()); hero.set("u_tick", Math.random()); if (side) side.set("u_tick", Math.random()); }, 5 * 60e3); return; }

  chartLife();
  // the kites: three vector birds inside the panorama (re-added if React replaces the header)
  const KITE = `<svg viewBox="0 0 40 12" aria-hidden="true"><path d="M20 6.2C17 4.6 13 3.2 8.5 3.4 5.5 3.5 2.6 4.6 0 6.4c3-.8 5.8-1 8.6-.5 4 .7 7.8 1.9 10 3.3l.6 2 .8-1 .8 1 .6-2c2.2-1.4 6-2.6 10-3.3 2.8-.5 5.6-.3 8.6.5-2.6-1.8-5.5-2.9-8.5-3-4.5-.2-8.5 1.2-11.5 2.8z"/></svg>`;
  const kiteHtml = [["39%", 84, 54, "52s", "-7s", "10.5s", 19, .62, 86], ["46%", 96, 40, "44s", "-29s", "13s", 15, .52, 74], ["74%", 90, 46, "58s", "-41s", "12s", 13, .45, 92]]
    .map(([l, b, r, dd, dl, f, w, op, pt]) => `<span class="mg-kite" style="left:${l};bottom:${b}px;--r:${r}px;--d:${dd};--dl:${dl};--f:${f};--w:${w}px;--o:${op};--pt:${pt}px"><i>${KITE}</i></span>`).join("");
  setInterval(() => {
    if (document.hidden) return;
    const host = document.querySelector('[data-tour="hero"] > .pmo-scan');
    if (host && !host.querySelector(".mg-kites")) { const k = document.createElement("div"); k.className = "mg-kites"; k.setAttribute("aria-hidden", "true"); k.innerHTML = kiteHtml; host.appendChild(k); }
    const on = S.sun && S.sun.el > 3 && S.mo.state === "done" && html.getAttribute("data-living-hero") === "gl";
    if (on !== html.hasAttribute("data-mg-birds")) html.toggleAttribute("data-mg-birds", on);
  }, 1000);
  if (phone) { let open = false; setInterval(() => { const sb = document.querySelector("[data-sidebar]"); if (!sb || innerWidth >= 720) return;
    const r = sb.getBoundingClientRect(), o = r.right > 40 && r.left > -20; if (o === open) return; open = o; o ? app.pause() : app.resume(); }, 400); }

  // a cloud shadow crosses far to near on a page or tab change
  let cloudT = 0;
  document.addEventListener("click", (e) => { const el = e.target && e.target.closest && e.target.closest("[data-nav],[data-tab]"); if (!el) return; S.cloud = now();
    html.removeAttribute("data-mg-cloud"); void 0; requestAnimationFrame(() => { html.setAttribute("data-mg-cloud", ""); clearTimeout(cloudT); cloudT = setTimeout(() => html.removeAttribute("data-mg-cloud"), 1900); }); }, { capture: true, passive: true });
  if (coarse) {
    // a touch parts the mist around the finger; scroll velocity slides the near ridge most, then it settles
    addEventListener("touchstart", (e) => { const t = e.touches && e.touches[0]; if (t) S.touch = { x: t.clientX, y: t.clientY, t: now() }; }, { passive: true });
    document.addEventListener("scroll", (e) => { const el = e.target && e.target.nodeType === 1 ? e.target : document.scrollingElement; if (!el) return;
      const n = now(), y = el.scrollTop; if (S.lastScroll != null && n - S.lastScrollT < 200) { const v = (y - S.lastScroll) / Math.max(8, n - S.lastScrollT);
        S.shift.t = Math.max(-1.2, Math.min(1.2, S.shift.t * .6 + v * .5)); } S.lastScroll = y; S.lastScrollT = n; }, { passive: true, capture: true });
    // a long-press on a card brightens its sunlit edge
    const CARD_SEL = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
    let lpT = 0, lpEl = null;
    addEventListener("touchstart", (e) => { const c = e.target && e.target.closest && e.target.closest(CARD_SEL); clearTimeout(lpT); if (!c) return;
      lpT = setTimeout(() => { lpEl = c; c.setAttribute("data-mg-lp", ""); }, 450); }, { passive: true });
    const endLp = () => { clearTimeout(lpT); if (lpEl) { const el = lpEl; lpEl = null; setTimeout(() => el.removeAttribute("data-mg-lp"), 600); } };
    addEventListener("touchend", endLp, { passive: true }); addEventListener("touchcancel", endLp, { passive: true });
    addEventListener("touchmove", () => clearTimeout(lpT), { passive: true });
  }
}

// Alive data: the last point of a line is a still sun-amber dot; every 18 s a soft light passes along the cumulative line.
// Paths are read once per chart, never per frame.
function chartLife() {
  const NS = "http://www.w3.org/2000/svg", seen = new WeakSet();
  const curves = () => document.querySelectorAll(".recharts-area-curve, .recharts-line-curve");
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.bottom > 0 && r.top < innerHeight; };
  const dot = (path) => {
    if (path.getAttribute("stroke-dasharray")) return;
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len) return;
    const pt = path.getPointAtLength(len), c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y); c.setAttribute("r", "4"); c.setAttribute("class", "mg-sun-dot");
    path.parentNode.appendChild(c);
  };
  const pass = (path) => {
    let len = 0; try { len = path.getTotalLength(); } catch {} if (!len || len < 80) return;
    const o = path.cloneNode(false); o.removeAttribute("class"); o.setAttribute("fill", "none"); o.setAttribute("stroke", "#FFF4DC");
    o.setAttribute("stroke-width", "3"); o.setAttribute("stroke-linecap", "round"); o.style.pointerEvents = "none";
    o.style.filter = "drop-shadow(0 0 4px rgba(217,138,43,.85))"; o.setAttribute("stroke-dasharray", `90 ${len + 100}`);
    path.parentNode.appendChild(o);
    const a = o.animate([{ strokeDashoffset: 90 }, { strokeDashoffset: -len }], { duration: 2200, easing: "cubic-bezier(.45,0,.25,1)" });
    a.onfinish = () => o.remove();
  };
  setInterval(() => {
    if (document.hidden) return;
    curves().forEach((p) => { if (seen.has(p) || !visible(p)) return; seen.add(p); setTimeout(() => dot(p), 1400); });
  }, 1200);
  setInterval(() => {
    if (document.hidden) return;
    const solid = [...curves()].filter((p) => !p.getAttribute("stroke-dasharray") && visible(p));
    if (solid[0]) pass(solid[0]);
  }, 18000);
}
