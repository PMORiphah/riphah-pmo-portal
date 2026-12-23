// Hashiya (Version 2.0, preview only; round 3, the LIVING theme). GILD.
// Mughal and Persian book art, alive and restrained. Two motifs only: a burnished, tooled gold shamsa (strictly abstract:
// a 16-ray petal crown, a knot ring and a punched ground, no inscription, no text) and zar-afshan, gold-flecked paper.
// A thin jadwal frame carries the data (its gold rule is gilded, right to left from the top-right corner, to the share of
// the DF Recommended budget already released); the lapis margin carries a gold vine on its outer edge. Reveals run right
// to left, the nastaliq direction: a pen of light, then the gold.
//
// Round 3: everything with a crisp edge is VECTOR, so it is razor-sharp at any device resolution and in any capture:
//  - the shamsa is inline SVG (petals, pearls, knot, punched ground, star, boss, 32 lapis rays) plus the tarsi' hairline
//    rays round it. It never rotates (no resampling): the LIGHT turns over it, a soft anisotropic streak (a conic
//    gradient seen through a static mask of the gold) rotated by a transform toward the pointer, or slowly by itself;
//  - the flakes are SVG tiles (seeded, the same on every load): the hero's stage and a sparse tile on the main column.
// Two WebGL layers from the living engine paint only soft fields under the vector art:
//  - "app" (low resolution): the paper behind the whole app (fibre, the lamp's warmth, the passing light, mount shadows
//    under every card, the gilding wave on a page change) and the lapis lazuli of the sidebar;
//  - "hero" (device resolution): the stage paper, the shamsa's shadow, thrown light and slow breath of warm light, the
//    light the stage's flakes catch (the shader knows every flake of the tile), and glass plates under every figure.
// Engine gaps filled in this file (living.js has no world mode, App.jsx sends no pmo:portfolio, no data-counted, no
// hero-verdict/cpi/spi hooks): card rects with cached offsets shifted by the scroll position, text-extent protect rects,
// the lamp, the moment (Tazhib), the page-change wave, the frame's data binding, a read-only tap on portfolio_dashboard.
import { chrome2, font, alive, layer, livingCss, enterCss, GLSL, rgb } from "./kit2.js";

const N_CARDS = 12;
const PHONE_BAND = 172;   // phones: the art band at the top of the hero (the verdict and Total CAPEX stay on the first screen)
let SHAMSA = null;        // the vector shamsa (built once with the theme)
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
  // (the flakes are vector art over this canvas: a static tile on the page columns)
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
uniform vec4 u_leaf;   // the flake tile's origin (viewport css px)
const float TAU = 6.2831853;
${leafGlsl()}
#define PROT(R) if (R.z > 1.) { vec2 hc = R.xy + .5 * R.zw; m = min(m, smoothstep(0., 38., sdBox(q - hc, .5 * R.zw + 8.))); }

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  vec3 BASE = vec3(.965, .933, .867);   // the page in the frame, #F6EEDD
  vec3 col = paperCol(q, BASE);
  float m = 1.;
  PROT(u_pv) PROT(u_pc) PROT(u_ps) PROT(u_pt)
  vec2 lq = q - u_lamp.xy;
  col += vec3(.036, .026, .008) * exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 3.)) * u_lamp.w * m;
  // (on the page in the frame the passing light is a little warmer than on the paper outside: the leaf catches it)
  { float bd = dot(q, u_band.xy) - u_band.z, bd2 = bd - 1400.; col += vec3(.042, .030, .009) * (exp(-bd * bd / 52000.) + exp(-bd2 * bd2 / 52000.)) * u_band.w * m; }
  // the stage's flakes are vector art over this canvas (.hs-leaf); the canvas paints the light they catch
  if (m > .02) col = mix(col, leafLight(q, col), m);
  // the shamsa itself is vector art over this canvas (razor-sharp at any resolution); the canvas gives it the page:
  // a soft shadow cast away from the light, the warm light its gold throws back, and the light along the burnish
  if (u_sh.z > 1.) {
    float R = u_sh.z;
    vec2 l2 = vec2(cos(u_bur.x), sin(u_bur.x));
    vec2 w2 = (q - u_sh.xy) / R;
    float rr = length(w2), rs = length(w2 + l2 * .06);
    col *= 1. - .16 * (1. - smoothstep(.80, 1.02, rs)) * m * u_bur.w;   // (no shadow while it is still an ink drawing)
    float face = max(0., dot(w2 / max(rr, 1e-3), l2));
    col = mix(col, vec3(1., .905, .66), .62 * exp(-max(rr - .85, 0.) / .22) * (.35 + .65 * pow(face, 2.)) * u_bur.w * m * step(.84, rr));
    // a slow breath of warm light round the gold (one breath in 7 s)
    float br = .5 + .5 * sin(u_time * 6.2832 / 7. + 1.2);
    float bg = 1.;
#ifdef PHONE
    bg = 1.7;
#endif
    col = mix(col, vec3(1., .93, .74), min(.8, .6 * bg * (.5 + .5 * br) * exp(-pow(max(rr - .82, 0.) / (.27 + .09 * br), 1.5)) * step(.8, rr) * u_bur.w * (.55 + .45 * m)));
    // the burnish streak continues as light on the page, on both sides of the medallion
    float al = abs(dot(w2 / max(rr, 1e-3), vec2(-l2.y, l2.x)));
    col += vec3(.06, .045, .012) * exp(-al * al / .006) * exp(-max(rr - .9, 0.) / .9) * step(.86, rr) * u_bur.w * m;
  }
  // a breath of clear page under the figures (soft-edged, never a visible plate)
  col = mix(col, vec3(.984, .965, .922), .42 * (1. - m));
  if (u_wave.y > .001) col += vec3(.035, .026, .009) * exp(-pow((q.x - u_wave.x) / 150., 2.)) * u_wave.y * m;
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`;

// ── the shamsa as vector art (round 3): razor-sharp at any device resolution, never resampled (it does not rotate:
// the light turns over it). Units: R = 100 = the tips of the long lapis rays (u_sh.z in css px). ──
const f = (n) => (Math.round(n * 100) / 100).toString();
const P = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const pt = (r, a) => { const [x, y] = P(r, a); return f(x) + " " + f(y); };
const TAU2 = Math.PI * 2;
const circle = (r) => `M${f(r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(-r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(r)} 0Z`;
const ring = (r0, r1) => circle(r1) + circle(r0);   // evenodd annulus
// a petal of the crown at angle 0 (pointing right): pointed almond from r0 to r1, half-angle ha(s)
function petal(r0, r1, wmax, shrink = 1) {
  const n = 18, up = [], dn = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, r = r0 + (r1 - r0) * s;
    const w = wmax * shrink * Math.pow(Math.max(Math.sin(Math.PI * s), 0), .85) * (1 - .2 * s);
    up.push(pt(r, -w)); dn.push(pt(r, w));
  }
  return "M" + up.join("L") + "L" + dn.reverse().join("L") + "Z";
}
// one half of a petal (the -w side, back along its axis): the shade of a leaf folded down its midrib
function petalHalf(r0, r1, wmax, shrink = 1) {
  const n = 18, up = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, r = r0 + (r1 - r0) * s;
    up.push(pt(r, -wmax * shrink * Math.pow(Math.max(Math.sin(Math.PI * s), 0), .85) * (1 - .2 * s)));
  }
  return "M" + up.join("L") + "Z";
}
function spike(r0, r1, ha) { return `M${pt(r0, -ha)}L${pt(r1, 0)}L${pt(r0, ha)}Z`; }
function star8(s) {   // two squares of half-size s, as one outline: corners at s*sqrt2, inner crossings at s / cos(22.5deg)
  const out = []; for (let k = 0; k < 16; k++) out.push(pt(k % 2 ? s / Math.cos(Math.PI / 8) : s * Math.SQRT2, k * TAU2 / 16 + Math.PI / 4));
  return "M" + out.join("L") + "Z";
}
function strand(sign, a0, a1, mid, amp) {   // r = mid + sign*amp*sin(8a)
  const n = Math.max(4, Math.ceil((a1 - a0) / (TAU2 / 360))); const p = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push(pt(mid + sign * amp * Math.sin(8 * a), a)); }
  return "M" + p.join("L");
}
function shamsaSvg() {
  const R0 = 32, R1 = 35, R2 = 46.5, R3 = 50, R4 = 80, R5 = 85;
  const PET = 16, RAYS = 32;
  // geometry
  let rays = ""; for (let k = 0; k < RAYS; k++) { const a = k * TAU2 / RAYS; rays += `<path transform="rotate(${f(k * 360 / RAYS)})" d="${spike(R5 - 1, k % 2 ? 93 : 100, k % 2 ? .028 : .036)}"/>`; }
  const pet = petal(R3 + .6, R4 - .4, TAU2 / PET * .44), petIn = petal(R3 + 4.2, R4 - 3.4, TAU2 / PET * .44, .56);
  const petH = petalHalf(R3 + .6, R4 - .4, TAU2 / PET * .44);
  let crown = "", crownIn = "", veins = "", beads = "", halves = "";
  for (let k = 0; k < PET; k++) {
    const d = f(k * 360 / PET);
    crown += `<use href="#hsP" transform="rotate(${d})"/>`;
    crownIn += `<use href="#hsPi" transform="rotate(${d})"/>`;
    halves += `<use href="#hsPh" transform="rotate(${d})"/>`;
    veins += `<use href="#hsPv" transform="rotate(${d})"/>`;
    const am = (k + .5) * TAU2 / PET;
    beads += `<circle cx="${f(P(76.4, am)[0])}" cy="${f(P(76.4, am)[1])}" r="1.5"/><circle cx="${f(P(71.2, am)[0])}" cy="${f(P(71.2, am)[1])}" r=".95"/>`;
  }
  let pearls = ""; for (let k = 0; k < 64; k++) { const [x, y] = P(82.5, k * TAU2 / 64); pearls += `<circle cx="${f(x)}" cy="${f(y)}" r="1.05"/>`; }
  let centreDots = ""; for (let k = 0; k < 8; k++) { const [x, y] = P(9.6, k * TAU2 / 8 + TAU2 / 16); centreDots += `<circle cx="${f(x)}" cy="${f(y)}" r=".9"/>`; }
  const mid = (R1 + R2) / 2, amp = (R2 - R1) * .3;
  const sA = strand(1, 0, TAU2, mid, amp) + "Z", sB = strand(-1, 0, TAU2, mid, amp) + "Z";
  // the crossings: at a = k*pi/8; strand A over on even k, B over on odd k
  let overA = "", overB = "";
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, w = .2; (k % 2 ? (overB += strand(-1, a - w, a + w, mid, amp)) : (overA += strand(1, a - w, a + w, mid, amp))); }
  const STAR = star8(18.5), STAR_IN = star8(15.2);
  // the gold, as one shape (for masks)
  const goldShape = `<path d="${ring(R4, R5)}" fill-rule="evenodd"/><use href="#hsCrown"/><path d="${ring(R2, R3)}" fill-rule="evenodd"/><path d="${ring(R0, R1)}" fill-rule="evenodd"/>`
    + `<g fill="none" stroke-width="2.3" stroke-linejoin="round"><path d="${sA}"/><path d="${sB}"/></g><path d="${circle(R0)}"/>`;
  const defs = (id) => `<defs>
<path id="hsP" d="${pet}"/><path id="hsPi" d="${petIn}"/><path id="hsPh" d="${petH}"/><path id="hsPv" d="M${f(R3 + 3)} 0L${f(R4 - 4.5)} 0"/><g id="hsCrown">${crown}</g>
<linearGradient id="${id}H" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A3005" stop-opacity=".34"/><stop offset=".55" stop-color="#4A3005" stop-opacity=".16"/><stop offset="1" stop-color="#4A3005" stop-opacity=".06"/></linearGradient>
<radialGradient id="${id}L" cx="-.18" cy="-.24" r="1.15" gradientUnits="objectBoundingBox" fx="-.1" fy="-.1"><stop offset="0" stop-color="#3550B4"/><stop offset=".45" stop-color="#1C2C80"/><stop offset="1" stop-color="#0C154A"/></radialGradient>
<radialGradient id="${id}Lg" cx="0" cy="0" r="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2B44A6"/><stop offset=".55" stop-color="#1A2A7C"/><stop offset=".93" stop-color="#101A58"/><stop offset="1" stop-color="#0A1244"/></radialGradient>
<linearGradient id="${id}G" x1="-70" y1="-85" x2="70" y2="85" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".28" stop-color="#E4BD5C"/><stop offset=".55" stop-color="#C08F2E"/><stop offset=".8" stop-color="#9A6D1C"/><stop offset="1" stop-color="#C69A3C"/></linearGradient>
<linearGradient id="${id}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".22" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".74" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient>
<radialGradient id="${id}B" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".35" stop-color="#EFCB72"/><stop offset=".8" stop-color="#B58424"/><stop offset="1" stop-color="#7E5812"/></radialGradient>
<pattern id="${id}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern>
<linearGradient id="${id}K" x1="-60" y1="-75" x2="60" y2="75" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset=".42" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".6" stop-color="#3A2600" stop-opacity="0"/><stop offset="1" stop-color="#3A2600" stop-opacity=".3"/></linearGradient>
<mask id="${id}M" maskUnits="userSpaceOnUse" x="-104" y="-104" width="208" height="208"><g fill="#fff" stroke="#fff">${goldShape}</g></mask>
</defs>`;
  const art = (id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true">${defs(id)}
<g fill="url(#${id}Lg)" stroke="#C99A2E" stroke-width=".35" stroke-linejoin="round">${rays}</g>
<circle r="${R5}" fill="url(#${id}Lg)"/>
<circle r="${R5 + .3}" fill="none" stroke="#7C5A15" stroke-width=".6"/>
<path d="${ring(R4, R5)}" fill-rule="evenodd" fill="url(#${id}G)"/>
<g fill="none" stroke-width=".45"><circle r="${R4 + .55}" stroke="#6E4E12"/><circle r="${R5 - .55}" stroke="#6E4E12"/><circle r="${R5 - 1.1}" stroke="#FFF2C6" stroke-opacity=".6"/></g>
<g fill="#F7DE98" stroke="#6E4E12" stroke-width=".3">${pearls}</g>
<g fill="url(#${id}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${crown}</g>
<g fill="url(#${id}H)">${halves}</g>
<g fill="none" stroke-linecap="round"><g stroke="#6E4E12" stroke-width=".5" stroke-opacity=".7">${veins}</g><g stroke="#FFF4CC" stroke-width=".32" stroke-opacity=".8" transform="rotate(.6)">${veins}</g></g>
<g fill="none" stroke="#7A5612" stroke-width=".42" stroke-opacity=".8">${crownIn}</g>
<g fill="none" stroke="#FFF4CC" stroke-width=".38" stroke-opacity=".75" transform="translate(-.35 -.35)">${crownIn}</g>
<g fill="#E9C56A" stroke="#6E4E12" stroke-width=".3">${beads}</g>
<path d="${ring(R2, R3)}" fill-rule="evenodd" fill="url(#${id}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="${(R2 + R3) / 2}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="${sB}" stroke="#0E1850" stroke-width="3.6"/><path d="${sB}" stroke="url(#${id}G)" stroke-width="2.1"/><path d="${sB}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${sA}" stroke="#0E1850" stroke-width="3.6"/><path d="${sA}" stroke="url(#${id}G)" stroke-width="2.1"/><path d="${sA}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${overB}" stroke="#0E1850" stroke-width="3.6"/><path d="${overB}" stroke="url(#${id}G)" stroke-width="2.1"/><path d="${overB}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
</g>
<path d="${ring(R0, R1)}" fill-rule="evenodd" fill="url(#${id}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="${R0}" fill="#B98A2C"/><circle r="${R0}" fill="url(#${id}D)"/>
<path d="${STAR}" fill="url(#${id}G)" stroke="#5E420C" stroke-width=".7" stroke-linejoin="round"/>
<path d="${STAR_IN}" fill="none" stroke="#FFF2C6" stroke-width=".45" stroke-opacity=".8" stroke-linejoin="round"/>
<circle r="11.6" fill="url(#${id}Lg)" stroke="#6E4E12" stroke-width=".5"/>
<g fill="#F2D58A">${centreDots}</g>
<circle r="7.2" fill="url(#${id}B)" stroke="#6E4E12" stroke-width=".45"/>
<rect x="-104" y="-104" width="208" height="208" fill="url(#${id}K)" mask="url(#${id}M)"/>
</svg>`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208"><defs><path id="hsP" d="${pet}"/><g id="hsCrown">${crown}</g></defs><g fill="#fff" stroke="#fff">${goldShape}</g></svg>`;
  const ink = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${pet}"/><path id="hsPi" d="${petIn}"/></defs><g fill="none" stroke="#5A4520" stroke-opacity=".62" stroke-width=".55" stroke-linejoin="round">`
    + `${rays}<circle r="${R5}"/><circle r="${R4}"/>${crown}${crownIn}<circle r="${R3}"/><circle r="${R2}"/><path d="${sA}"/><path d="${sB}"/><circle r="${R1}"/><circle r="${R0}"/><path d="${STAR}"/><circle r="11.6"/><circle r="7.2"/></g></svg>`;
  // the petals' breath: two pale-gold copies of the crown (even and odd petals), faded in and out by turns (opacity only:
  // the compositor runs it, the vector art is never repainted)
  const lit = (grp) => { let g = "", gi = ""; for (let k = grp; k < PET; k += 2) { const d = f(k * 360 / PET); g += `<use href="#hsP" transform="rotate(${d})"/>`; gi += `<use href="#hsPi" transform="rotate(${d})"/>`; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${pet}"/><path id="hsPi" d="${petIn}"/>`
      + `<radialGradient id="hsLit${grp}" cx="0" cy="0" r="80" gradientUnits="userSpaceOnUse"><stop offset=".62" stop-color="#FFF8DE" stop-opacity="0"/><stop offset=".78" stop-color="#FFF7D8" stop-opacity=".78"/><stop offset=".9" stop-color="#FFF3C6" stop-opacity=".5"/><stop offset="1" stop-color="#FFEDB4" stop-opacity=".12"/></radialGradient></defs>`
      + `<g fill="url(#hsLit${grp})">${g}</g><g fill="none" stroke="#FFFCEC" stroke-width=".55" stroke-opacity=".9">${gi}</g></svg>`; };
  return { art, mask, ink, lit0: lit(0), lit1: lit(1) };
}
// the tarsi': hairline rays round the medallion (units: R = 100), 64 rays, lapis and gold by turns
function tarsiSvg() {
  let g = "", b = "", dots = "";
  for (let k = 0; k < 64; k++) {
    const idx = k % 4, len = idx === 0 ? 275 : idx === 2 ? 205 : 155, a = k * TAU2 / 64;
    const [x0, y0] = P(106, a), [x1, y1] = P(len, a);
    const l = `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"/>`;
    if (idx % 2 === 0) g += l; else b += l;
    if (idx === 0) { const [dx, dy] = P(len + 4, a); dots += `<circle cx="${f(dx)}" cy="${f(dy)}" r="1.5"/>`; }
  }
  // the fade is an ellipse (its radii are set from the free space round the medallion: placeSh), an SVG mask painted
  // with the art, so the compositor never has to mask a layer
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-290 -290 580 580" aria-hidden="true"><defs>`
    + `<radialGradient id="hsTf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(200 120)"><stop offset="0" stop-color="#fff"/><stop offset=".52" stop-color="#fff"/><stop offset=".76" stop-color="#8c8c8c"/><stop offset="1" stop-color="#000"/></radialGradient>`
    + `<mask id="hsTm" maskUnits="userSpaceOnUse" x="-290" y="-290" width="580" height="580"><rect x="-290" y="-290" width="580" height="580" fill="url(#hsTf)"/></mask></defs>`
    + `<g mask="url(#hsTm)"><g stroke-linecap="round" vector-effect="non-scaling-stroke">`
    + `<g stroke="#B88A26" stroke-width=".9" stroke-opacity=".75">${g}</g><g stroke="#2A3A8E" stroke-width=".7" stroke-opacity=".5">${b}</g></g><g fill="#C99A2E">${dots}</g></g></svg>`;
}
// the lachak: a quarter medallion of lapis and gold that fills each inner corner of the jadwal (as on a bound
// manuscript's cover). Units: the corner at (0,0), the piece reaches r = 100 along both rules. One copy per corner,
// each with its own ids (a hidden copy must never own the gradients the others use).
function lachakSvg(id) {
  const lobe = (a) => { const u = ((a / (Math.PI / 6)) % 1 + 1) % 1; return 80 + 13 * Math.pow(Math.sin(Math.PI * u), .7); };
  const pts = []; const n = 90;
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI / 2) * i / n; let r = lobe(a);
    const d = Math.abs(a - Math.PI / 4); if (d < .07) r += 13 * (1 - d / .07);   // a finial on the diagonal
    pts.push(pt(r, a));
  }
  const outline = "M0 0L" + pts.join("L") + "Z";
  const pet = petal(36, 72, .2), petIn = petal(40, 68.5, .2, .55);
  let petals = "", inner = "", dots = "";
  for (const deg of [15, 45, 75]) { petals += `<path transform="rotate(${deg})" d="${pet}"/>`; inner += `<path transform="rotate(${deg})" d="${petIn}"/>`; }
  for (const deg of [30, 60]) { const [x, y] = P(66, deg * Math.PI / 180); dots += `<circle cx="${f(x)}" cy="${f(y)}" r="1.9"/>`; const [x2, y2] = P(57, deg * Math.PI / 180); dots += `<circle cx="${f(x2)}" cy="${f(y2)}" r="1.1"/>`; }
  let pearls = ""; for (let k = 1; k < 12; k++) { const [x, y] = P(30.5, k * Math.PI / 24); pearls += `<circle cx="${f(x)}" cy="${f(y)}" r=".95"/>`; }
  // the light that passes over a lachak: its gold in a pale highlight (faded in and out: opacity only)
  if (id === "lit") return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><g stroke-linejoin="round">`
    + `<path d="${outline}" fill="none" stroke="#FFF6D6" stroke-width="2" stroke-opacity=".95"/><g fill="#FFF7DC" fill-opacity=".62">${petals}</g>`
    + `<g fill="none" stroke="#FFFDF2" stroke-width=".6">${inner}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="#FFF4CE" fill-opacity=".5"/></g></svg>`;
  if (id === "mask") return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110"><g fill="#fff" stroke="#fff" stroke-linejoin="round">`
    + `<path d="${outline}" fill="none" stroke-width="2.6"/><g stroke-width=".5">${petals}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" stroke="none"/></g></svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><defs>`
    + `<radialGradient id="${id}L" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2E48AC"/><stop offset=".6" stop-color="#1A2A7C"/><stop offset="1" stop-color="#0E1752"/></radialGradient>`
    + `<linearGradient id="${id}G" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".35" stop-color="#DDB052"/><stop offset=".7" stop-color="#A9781F"/><stop offset="1" stop-color="#D7AE52"/></linearGradient>`
    + `<linearGradient id="${id}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".25" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".76" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient>`
    + `<pattern id="${id}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern>`
    + `</defs>`
    + `<path d="${outline}" fill="url(#${id}L)"/>`
    + `<path d="${outline}" fill="none" stroke="#5E420C" stroke-width="3.4" stroke-linejoin="round"/>`
    + `<path d="${outline}" fill="none" stroke="url(#${id}G)" stroke-width="2.2" stroke-linejoin="round"/>`
    + `<path d="${outline}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7" stroke-linejoin="round" transform="translate(-.3 -.3)"/>`
    + `<g fill="url(#${id}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${petals}</g>`
    + `<g fill="none" stroke="#FFF4CC" stroke-width=".4" stroke-opacity=".75">${inner}</g>`
    + `<g fill="#F2D58A" stroke="#6E4E12" stroke-width=".3">${dots}</g>`
    + `<path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="url(#${id}G)" stroke="#6E4E12" stroke-width=".45"/>`
    + `<path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="#B98A2C"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="url(#${id}D)"/>`
    + `<g fill="#F7DE98" stroke="#6E4E12" stroke-width=".25">${pearls}</g>`
    + `<path d="M0 0L13 0A13 13 0 0 1 0 13Z" fill="url(#${id}L)" stroke="#6E4E12" stroke-width=".45"/>`
    + `<path d="M0 0L7 0A7 7 0 0 1 0 7Z" fill="url(#${id}G)" stroke="#6E4E12" stroke-width=".4"/>`
    + `</svg>`;
}

// zar-afshan as vector art: a tile of irregular beaten-gold flakes (crisp at any resolution; a seeded PRNG, so the tile
// is the same on every load, and the hero shader knows where every flake of tile A lies, to light it: leafGlsl)
function flakeList(seed, size, n, rmin, rmax) {
  let x = seed >>> 0; const rnd = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  const out = [];
  for (let i = 0; i < n; i++) {
    const cx = rnd() * size, cy = rnd() * size, r = rmin + (rmax - rmin) * Math.pow(rnd(), 1.8), h1 = rnd() * 6.28, h2 = rnd() * 6.28, rot = rnd() * 360, tone = rnd();
    // a torn scrap of beaten leaf: a few straight edges, a little elongated, never a round crumb
    const k = r > 1.6 ? 7 : 5, el = Math.sqrt(1 + .9 * ((h1 / 6.28) % 1)), V = [];
    for (let j = 0; j < k; j++) { const a = (j + .2 + .6 * rnd()) / k * TAU2, rr = r * (.6 + .4 * rnd()) * (1 + .1 * Math.sin(2 * a + h2)); V.push([rr * Math.cos(a) * el, rr * Math.sin(a) / el]); }
    const pts = V.map(([x, y]) => f(x) + " " + f(y));
    // the crease: a facet from the first vertex to the middle one through a point near the centre (it takes the light differently)
    const m = Math.floor(k / 2), cx0 = r * .12 * Math.cos(h2), cy0 = r * .12 * Math.sin(h2);
    const facet = "M" + V.slice(0, m + 1).map(([x, y]) => f(x) + " " + f(y)).join("L") + "L" + f(cx0) + " " + f(cy0) + "Z";
    out.push({ i, cx, cy, r, rot, tone, d: "M" + pts.join("L") + "Z", facet });
  }
  return out;
}
// light = true draws the flakes in white (a mask), light = "parts" returns [defs, body] for an inline pattern; op = opacity
function flakeTile(seed, size, n, rmin, rmax, light, op = 1) {
  let defs = "", body = "";
  for (const { i, cx, cy, r, rot, tone, d, facet } of flakeList(seed, size, n, rmin, rmax)) {
    // every flake is drawn where it wraps, so the tile repeats seamlessly
    for (const ox of [0, -size, size]) for (const oy of [0, -size, size]) {
      if (cx + ox < -r * 2 || cx + ox > size + r * 2 || cy + oy < -r * 2 || cy + oy > size + r * 2) continue;
      const tr = `translate(${f(cx + ox)} ${f(cy + oy)}) rotate(${f(rot)})`;
      if (light === true) { body += `<path transform="${tr}" d="${d}" fill="#fff"/>`; continue; }
      if (ox === 0 && oy === 0) defs += `<linearGradient id="g${seed}_${i}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${tone > .5 ? "#F4DC97" : "#E6C474"}"/><stop offset=".48" stop-color="${tone > .5 ? "#E2BC62" : "#CFA24A"}"/><stop offset=".52" stop-color="#B98B2E"/><stop offset="1" stop-color="${tone > .3 ? "#D8B25A" : "#A9802A"}"/></linearGradient>`;
      body += `<g transform="${tr}"><path d="${d}" fill="url(#g${seed}_${i})"${r > 1.6 ? ' stroke="#8A6518" stroke-opacity=".55" stroke-width=".3" stroke-linejoin="round"' : ""}/>`
        + (r > 1.2 ? `<path d="${facet}" fill="${tone > .5 ? "#FFF4CF" : "#5A3D08"}" fill-opacity="${tone > .5 ? ".42" : ".2"}"/>` : "") + `</g>`;
    }
  }
  if (light === "parts") return [defs, body];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${defs ? "<defs>" + defs + "</defs>" : ""}<g opacity="${op}">${body}</g></svg>`;
}
// the light the stage's flakes catch (drawn by the hero canvas UNDER the vector flakes: an aura and, when a flake lines
// up with the lamp or a passing band, a fine four-ray star). Soft by nature, so the canvas resolution never shows.
const LEAF_A = [7, 331, 34, 1.3, 3.9];
function leafGlsl() {
  const [seed, size, n, rmin, rmax] = LEAF_A;
  const one = (c) => `GL(${c.cx.toFixed(2)}, ${c.cy.toFixed(2)}, ${c.r.toFixed(2)}, ${(c.rot * Math.PI / 180).toFixed(3)})`;
  return `
#define GL(X, Y, R, O) { vec2 d = p - vec2(X, Y); d -= ${size}. * floor(d / ${size}. + .5); float L = length(d); if (L < R * 9.) { vec2 c = q - d, od = vec2(cos(O), sin(O)); vec2 ld = u_lamp.xy - c; float dl = length(ld); float g = pow(max(0., dot(ld / max(dl, 1.), od)), 6.) * exp(-(dl * dl) / (u_lamp.z * u_lamp.z)) * u_lamp.w * 1.3; float bd = dot(c, u_band.xy) - u_band.z, bd2 = bd - 1400.; g += (exp(-bd * bd / 9000.) + exp(-bd2 * bd2 / 9000.)) * u_band.w * (.25 + .75 * pow(abs(dot(od, vec2(.8, .6))), 4.)); if (u_wave.y > .001) g += exp(-pow((c.x - u_wave.x) / 70., 2.)) * u_wave.y * .6; g = clamp(g, 0., 1.4); col += vec3(1., .84, .46) * g * .42 * exp(-pow(max(L - R * .8, 0.) / (R * 1.5), 2.)); float sp = smoothstep(.55, 1.2, g) * step(2.6, R); if (sp > .001) col += vec3(1., .93, .74) * sp * .75 * (exp(-abs(d.y) * 1.3) * exp(-abs(d.x) / (R * 1.7)) + exp(-abs(d.x) * 1.3) * exp(-abs(d.y) / (R * 1.7))); } }
vec3 leafLight(vec2 q, vec3 col){
  // most of the page is far from every light: skip the flakes there (cheap on any GPU)
  vec2 lq = q - u_lamp.xy; float bq = dot(q, u_band.xy) - u_band.z, bq2 = bq - 1400.;
  float near = max(exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 4.)) * u_lamp.w, (exp(-bq * bq / 40000.) + exp(-bq2 * bq2 / 40000.)) * u_band.w);
  if (near < .02 && u_wave.y < .001) return col;
  vec2 p = q - u_leaf.xy;
  ${flakeList(seed, size, n, rmin, rmax).map(one).join("\n  ")}
  return col;
}
`;
}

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
  const SF = "#F1E9D6", SF2 = "#DACFB3";
  const INK = (a) => `rgba(22,27,51,${a})`, G = (a) => `rgba(201,154,46,${a})`, P = (a) => `rgba(244,236,220,${a})`;
  const MARKAZI = "'Markazi Text', Georgia, serif", SANS = "'Alegreya Sans', 'Inter Tight', system-ui, sans-serif";
  const MONO = "'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace";
  const LIVE = `${H}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`;
  const CARDS = `${H} [data-tour="kpi-strip"] > div > div, ${H} [data-tour="health-cards"] > div > div, ${H} [data-kpi]:not(.ds-kcard) > div`;
  const each = (sel, suf) => sel.split(", ").map((x) => x + suf).join(", ");
  const FEAT = ["su_requested", "carry_forward", "total_capex"].map((k) => `${H} [data-kpi="${k}"] > div`).join(", ");
  // (no :has() anywhere in this theme: on a phone a descendant :has() made every DOM insertion re-style the whole page;
  // the project header's frame and the sweep's figures are tagged by world() instead)
  const PHDR = `${H} [data-hs-phdr]`;
  // the mount: a gold hairline (its light follows the lamp: --edge) and a soft shadow on the paper
  const MOUNT = `0 0 0 1px var(--edge, ${G(.5)}), 0 1px 0 rgba(255,255,255,.7), 0 2px 3px rgba(80,60,20,.08), 0 12px 24px -16px rgba(80,60,20,.30)`;
  const TRIPLE = `0 0 0 1px var(--edge, ${G(.75)}), 0 0 0 2px ${RAISED}, 0 0 0 3px ${LAPIS_UI}, 0 2px 3px rgba(80,60,20,.08), 0 14px 26px -16px rgba(80,60,20,.34)`;

  // ── the vine: log-spiral tendrils with almond leaves climbing a sinuous stem (a static, crisp SVG strip) ──
  const r1 = (n) => Math.round(n * 10) / 10;
  const vine = (stroke, fill, op) => {
    const w = 14, h = 210; let d = "M7 0", leaves = "", curls = "";
    for (let y = 0; y <= h; y += 3) d += `L${r1(7 + 1.9 * Math.sin((y / h) * Math.PI * 4))} ${y}`;
    for (let k = 0; k < 7; k++) {
      const y = 12 + k * 30, x = 7 + 1.9 * Math.sin((y / h) * Math.PI * 4), side = k % 2 ? 1 : -1;
      // an almond leaf
      const tx = x + side * 4.4, ty = y - 6.2;
      leaves += `<path d='M${r1(x)} ${y}Q${r1(x + side * 1.1)} ${r1(y - 6.4)} ${r1(tx)} ${r1(ty)}Q${r1(x + side * 4)} ${r1(y - 1)} ${r1(x)} ${y}Z'/>`;
      // a log-spiral tendril on the other side
      let cd = ""; const ox = x - side * .6, oy = y + 8;
      for (let i = 0; i <= 14; i++) { const th = i * .42, rr = 3 * Math.exp(-.15 * th); const px = ox - side * (rr * Math.cos(th) - 3) * -1, py = oy - rr * Math.sin(th); cd += `${i ? "L" : "M"}${r1(px)} ${r1(py)}`; }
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
    + goldRule(10, 3) + ", " + rule("rgba(201,154,46,.24)", 10, 3, "p") + ", " + rule(INK(.38), 11, 1, "p") + ", " + rule("rgba(23,37,106,.78)", 6, 1, "p") + ", " + rule("rgba(178,58,38,.78)", 15, 1, "p");

  // the vector shamsa: the art, its ink drawing (before the gold arrives), the gold as a mask, the tarsi' and its mask
  if (!SHAMSA) {
    const sv = shamsaSvg(), ts = tarsiSvg();
    const u = (x) => `url("data:image/svg+xml,${encodeURIComponent(x)}")`;
    SHAMSA = { corner: u(lachakSvg("hsPg").replace('viewBox="0 0 110 110"', 'viewBox="0 0 110 110"').replace(/<svg ([^>]*)>/, '<svg $1><g transform="translate(110 0) scale(-1 1)">').replace("</svg>", "</g></svg>")), art: sv.art("hsA"), ink: sv.ink, lit0: sv.lit0, lit1: sv.lit1, tarsi: ts, mask: u(sv.mask),
      leafA: flakeTile(...LEAF_A, "parts"), leafB: flakeTile(19, 211, 26, .55, 1.15, "parts"),
      pyrite: u(flakeTile(11, 263, 30, .55, 1.45, false, .82)),
      crn: ["tl", "tr", "bl", "br"].map((c) => `<div class="${c}">${lachakSvg("hsK" + c)}<em>${lachakSvg("lit")}</em></div>`).join("") + `<p class="hs-spk"></p>` };
  }
  // the burnish of radially burnished gold: a streak through the centre toward the light and away from it, a darker
  // band across it (conic: 0deg = up; the streak is drawn at 90deg = toward +x, then the element turns to the light)
  const STREAK = (a, b, c) => `conic-gradient(from 0deg, rgba(70,44,0,${c}) 0deg 2deg, transparent 40deg, `
    + `rgba(255,228,150,.10) 58deg, rgba(255,236,176,${b}) 78deg, rgba(255,246,214,${a}) 88deg 92deg, rgba(255,236,176,${b}) 102deg, rgba(255,228,150,.10) 122deg, `
    + `transparent 140deg, rgba(70,44,0,${c}) 178deg 182deg, transparent 220deg, `
    + `rgba(255,228,150,.10) 238deg, rgba(255,236,176,${b}) 258deg, rgba(255,248,222,${a}) 268deg 272deg, rgba(255,236,176,${b}) 282deg, rgba(255,228,150,.10) 302deg, `
    + `transparent 320deg, rgba(70,44,0,${c}) 358deg 360deg)`;
  cache = {
    key: K, name: "Hashiya", mode: "light", group: "2.0",
    blurb: "A cream manuscript in lapis and gold leaf. Every project is on the page.",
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
      display: { fontFamily: MARKAZI, fontWeight: 600, letterSpacing: "0" },
      h1: { fontFamily: MARKAZI, fontSize: 24, fontWeight: 600, letterSpacing: "0" }, h2: { fontFamily: MARKAZI, fontSize: 19, fontWeight: 600, lineHeight: 1.15, letterSpacing: "0" },
      metricXL: { fontFamily: MARKAZI, fontSize: 34, fontWeight: 600, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      metric: { fontFamily: MARKAZI, fontSize: 27, fontWeight: 600, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      metricSm: { fontFamily: SANS, fontWeight: 700, letterSpacing: "0", fontFeatureSettings: "'lnum' 1, 'tnum' 1" },
      label: { fontFamily: SANS, fontWeight: 700, fontSize: 10.5, letterSpacing: "0.08em" },
      mono: { fontFamily: MONO, fontWeight: 500, fontVariantNumeric: "tabular-nums", letterSpacing: "0" },
    },
    r: { sm: 3, md: 4, lg: 5, xl: 6 },
    brand: { blue: LAPIS_UI, blueBright: LAPIS_B, gold: GOLD, goldDeep: GOLD_D, goldText: GOLD_T, blueText: LAPIS_UI },
    data: { positive: "#22663F", info: "#1F4C9F", warning: "#9C6511", danger: VERM, neutral: "#625E70", violet: "#5E3F94", cyan: "#1F6E7A" },
    dataText: { positive: "#1C5A36", info: "#1F4C9F", warning: "#83540C", danger: "#9E3220", neutral: MUTED, violet: "#523A80", cyan: "#175F68" },
    tokens: {
      page: PAGE, pageAlt: PAGE, surface: SURF, surfaceRaised: RAISED, surfaceHi: HI, surfaceFloat: RAISED, surfaceOver: RAISED, glass: RAISED,
      sidebar: LAPIS, sidebarFg: SF, sidebarFgSoft: SF2, sidebarFgOn: "#FFFFFF", sidebarName: SF,
      sidebarBorder: G(.35), sidebarHover: "rgba(242,213,138,.10)", sidebarLogoFilter: "brightness(0) invert(.88) sepia(.9) saturate(2.6) hue-rotate(-4deg)",
      header: P(.95),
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
/* the app writes the pointer's place on the root at every move; nothing in this look reads it further down, so the values
   do not inherit: a move no longer re-styles the whole page */
${["px", "py", "pvx", "pvy", "pspeed", "idle", "dwell", "scrolly"].map((k) => `@property --${k} { syntax: "*"; inherits: false; }`).join("\n")}
${H} body { font-family: ${SANS}; background: #EFE6D3 !important; font-variant-numeric: lining-nums; }
${H} .pmo-grid { display: none !important; }
/* every figure is lining, also where an inline tabular-nums would bring the oldstyle default back */
${H} body, ${H} button, ${H} input, ${H} select, ${H} textarea { font-feature-settings: "lnum" 1; }
${H} button { font-family: inherit; }
${H} ::selection { background: ${G(.35)}; color: ${TEXT}; }
${H} { --edge: ${G(.5)}; }
/* a canvas shows only once it has drawn (an undrawn WebGL canvas is black); the first live frame fades in */
${H} body > canvas.pmo-living, ${H} .pmo-scan > canvas.pmo-living { opacity: 0; transition: opacity .6s ${PEN}; }
${H}:is([data-living-app="gl"], [data-living-app="2d"], [data-living-app="still"], [data-living-app="paused"]) body > canvas.pmo-living { opacity: 1; }
${H}:is([data-living-hero="gl"], [data-living-hero="2d"], [data-living-hero="still"], [data-living-hero="paused"]) .pmo-scan > canvas.pmo-living { opacity: 1; }
/* Alegreya Sans defaults to oldstyle figures: every figure set in it is lining and tabular */
${H} [style*="Alegreya"] { font-variant-numeric: lining-nums tabular-nums !important; }   /* inherited by the children (a [style] selector with a descendant re-styled the whole subtree on every inline style change) */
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
/* the WhatsApp link: its own green, deepened to an ink that reads on paper */
${H} a[style*="color: rgb(37, 211, 102)"] { color: #17683A !important; border-color: rgba(23,104,58,.45) !important; background: rgba(23,104,58,.08) !important; }
/* row actions (edit / delete) rest at full ink: quiet by their size, never faint */
${H} tbody td div[style*="opacity: 0.4"] { opacity: 1 !important; }
/* the unread dot: always full strength; a gold ring breathes out of it instead of the number fading */
${H} .past-dot { animation: none !important; opacity: 1 !important; position: relative; }
${H} .past-dot::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; box-shadow: 0 0 0 1.5px ${GOLD};
  animation: hsDotRing 2.6s ${PEN} infinite; will-change: transform, opacity; }
@keyframes hsDotRing { 0% { transform: scale(1); opacity: .9 } 70%, 100% { transform: scale(1.6); opacity: 0 } }
${H}[data-calm] .past-dot::after { animation: none; opacity: 0; }

/* ── the lapis margin: the canvas draws the stone while it is live ── */
/* pyrite: the fine brassy specks of real lapis lazuli (a static tile, crisp at any resolution) */
${H} [data-sidebar] { background: ${SHAMSA.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${LAPIS} 45%, #111C55) !important; border-right: 0 !important; box-shadow: 2px 0 5px -3px rgba(10,16,50,.35) !important; }
${LIVE} [data-sidebar] { background: ${SHAMSA.pyrite} 37px 11px / 263px 263px !important; }
@media (max-width: 719px) { ${LIVE} [data-sidebar] { background: ${SHAMSA.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${LAPIS} 45%, #111C55) !important; } }
/* the jadwal along its edge, and the vine on its outer 14 px (dim); the lit vine follows the light down (mask) */
${H} [data-sidebar]::before { background:
  linear-gradient(90deg, transparent calc(100% - 4px), ${GOLD} calc(100% - 4px) calc(100% - 2px), ${LAPIS} calc(100% - 2px) calc(100% - 1px), ${VERM} calc(100% - 1px)),
  ${VINE} right 5px top 0 / 14px 210px repeat-y; }
${H} [data-sidebar]::after { left: auto; width: 14px; right: 5px; background: ${VINE_LIT} 0 0 / 14px 210px repeat-y;
  -webkit-mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
          mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
  will-change: auto; }
/* the vine is alive: a soft light rises along it from the foot of the margin every 14 s (transform and opacity only),
   under the lit vine that follows the lamp */
${H} .hs-sap { position: absolute; top: 0; bottom: 0; right: 4px; width: 16px; overflow: hidden; pointer-events: none; z-index: -1; }
${H} .hs-sap > i { position: absolute; left: 0; right: 0; top: 0; height: 190px; opacity: 0; will-change: transform, opacity;
  background: radial-gradient(50% 50% at 50% 50%, rgba(255,236,170,.62), rgba(242,213,138,.26) 38%, rgba(242,213,138,.08) 66%, transparent 98%);
  animation: hsSap 14s infinite; }
@keyframes hsSap { 0% { transform: translate3d(0, 100vh, 0); opacity: 0; animation-timing-function: cubic-bezier(.4,0,.6,1) } 8% { opacity: 1 } 50% { opacity: .9 } 58%, 100% { transform: translate3d(0, -200px, 0); opacity: 0 } }
@media (max-width: 719px) { ${H} .hs-sap { display: none; } }
${H}[data-calm] .hs-sap { display: none; }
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
/* the margin's vine runs clear of the plates and the account's buttons (desktop) */
@media (min-width: 720px) { ${H} [data-sidebar] [data-nav] { margin-right: 18px !important; } ${H} [data-sidebar] > [data-tour="account-tools"] { padding-right: 18px !important; }
  /* (their screen-reader names stay inside the buttons, off the gold rule) */
  ${H} [data-sidebar] .pmo-foot-ico > span[style*="nowrap"] { left: 4px; top: 4px; font-size: 2px; } }
/* the group headings: gold lettering on the stone */
${H} [data-sidebar] [role="presentation"] > span { color: ${GOLD_L} !important; opacity: 1 !important; font-size: 10.5px !important; }
${H} [data-sidebar] [role="presentation"] > :not(span:first-child) { background: linear-gradient(90deg, ${G(.75)}, ${G(.12)}) !important; opacity: 1 !important; }
/* the phone's More sheet: gold drawing on lapis tiles, the vine kept off the tiles */
${H} [data-sheet]::before, ${H} [data-sheet]::after { display: none; }
${H} [data-sheet] .pmo-more-tile svg { color: ${GOLD_L} !important; stroke: ${GOLD_L} !important; }
/* a page change: the gilding wave ends on the active row */
${H}[data-enter-kind="page"] [data-sidebar] [data-nav][aria-current="page"] { animation: hsNavGild 1.2s ${PEN} both; }
@keyframes hsNavGild { 0%, 62% { filter: brightness(1) } 80% { filter: brightness(1.28) } 100% { filter: brightness(1) } }
${H} [data-sidebar] button[aria-label$="sidebar"] { background: ${RAISED} !important; border-color: ${GOLD} !important; color: ${LAPIS} !important; box-shadow: 0 0 0 2px ${LAPIS}, 0 4px 10px -4px rgba(0,0,0,.5) !important; }
${H} [data-tour="account-tools"] [data-acct-avatar] { background: radial-gradient(circle at 35% 30%, ${GOLD_L}, ${GOLD} 55%, ${GOLD_D}) !important; color: ${TEXT} !important;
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
  box-shadow: inset 0 -1px 0 rgba(23,37,106,.35), 0 6px 10px -8px rgba(80,60,20,.25) !important; }
${H} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 1px; height: 1px; pointer-events: none; background: ${LEAF_H}; background-size: 640px 100%; }
${H}[data-enter-kind="page"] [data-topbar]::after, ${H}[data-enter] [data-tour="projects-hero"]::before, ${H}[data-enter] ${PHDR.replace(H + " ", "")}::after { animation: hsPen 1.1s ${PEN} both; }
@keyframes hsPen { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
${H} [data-tour="page-title"] { font-family: ${MARKAZI} !important; font-weight: 600 !important; font-size: 27px !important; letter-spacing: 0 !important; line-height: 1.05 !important; color: ${TEXT} !important; }
${H} [data-pt="toolbar"] { background: ${P(.92)} !important; }

/* ── the dashboard header: a page in its jadwal; the canvas paints the paper and the shamsa ── */
${H} [data-tour="hero"] { background: #F6EEDD !important; border: 0 !important; box-shadow: 0 1px 0 rgba(255,255,255,.7), 0 3px 4px rgba(80,60,20,.08), 0 22px 40px -26px rgba(80,60,20,.45) !important; }
@media (min-width: 720px) { ${H} [data-tour="hero"] { padding: 70px 44px 70px 44px !important; } }
@media (min-width: 1600px) { ${H} [data-tour="hero"] { padding: 82px 52px !important; } }
/* phones: the canvas paints only the 236 px stage at the top (sharper, cheaper); it feathers into the paper below */
@media (max-width: 719px) { ${H} [data-tour="hero"] > .pmo-scan > canvas.pmo-living { height: ${PHONE_BAND + 18}px !important; bottom: auto !important;
  -webkit-mask: linear-gradient(#000 78%, transparent); mask: linear-gradient(#000 78%, transparent); } }
/* narrower windows: the CPI and SPI captions break after the middle dot, so the shamsa keeps its room */
@media (min-width: 900px) and (max-width: 1439px) { ${H} [data-tour="hero-cpi-hint"] { max-width: 86px; } ${H} [data-tour="hero-spi-hint"] { max-width: 106px; } }
${H} [data-tour="hero"] > .pmo-scan { background: none; }
/* the jadwal is its own childless element (its lengths change during the Tazhib: a custom property written on the
   .pmo-scan re-styled every vector node inside it) */
${H} [data-tour="hero"] > .pmo-scan::after { background: none; }
${H} .hs-frm { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: ${FRAME}; border-radius: inherit; }
${H}[data-hs-pre] .hs-frm { --p1: 0; --p2: 0; --p3: 0; --p4: 0; --g1: 0; --g2: 0; --g3: 0; --g4: 0; }
${H} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; z-index: 2; }
${H} [data-tour="hero"] .pmo-verdict { font-family: ${MARKAZI} !important; font-weight: 600 !important; font-size: 36px !important; line-height: 1 !important; letter-spacing: 0 !important; }
${H} .pmo-verdict::before { animation: none; opacity: .12; transform: none; }
${H} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.6s ease-in-out infinite; }
/* approved and released keep the budget page's pigments: malachite and turquoise */
${H} [data-hero-money] > div:first-child { background: ${INK(.12)} !important; height: 6px !important; box-shadow: 0 0 0 1px ${G(.6)}; }
${H} [data-hero-money] .ds-grow:nth-child(1), ${H} [data-hero-money] > div:last-child > span:nth-child(1) > span { background: #2B7550 !important; opacity: 1 !important; }
${H} [data-hero-money] .ds-grow:nth-child(2), ${H} [data-hero-money] > div:last-child > span:nth-child(2) > span { background: #45AAAE !important; }
/* the same pigments wherever a project's budget is drawn: malachite approved, turquoise released, gold leaf paid */
${H} [data-money-bar] > div:first-child { background: #F3E8CC !important; box-shadow: inset 0 0 0 1px ${G(.75)}; }
${H} [data-money-bar] > div:first-child > .ds-grow { background: #45AAAE !important; }
${H} [data-money-bar] > div:first-child > .ds-grow[style*="opacity"], ${H} [data-money-bar] > div:last-child > span:nth-child(2) > span { background: #2B7550 !important; opacity: 1 !important; }
${H} [data-money-bar] > div:first-child > .ds-grow[style*="top: 50%"], ${H} [data-money-bar] > div:last-child > span:nth-child(4) > span { background: #DDB357 !important; }
${H} [data-money-bar] > div:last-child > span:nth-child(1) > span { background: #F3E8CC !important; box-shadow: inset 0 0 0 1px #9A7420; }
${H} [data-money-bar] > div:last-child > span:nth-child(3) > span { background: #45AAAE !important; }
${H} :is(.ds-top-row, [title*="Approved PKR"] > [aria-hidden]) .ds-grow[style*="opacity"] { background: #2B7550 !important; opacity: 1 !important; }
${H} :is(.ds-top-row, [title*="Approved PKR"] > [aria-hidden]) .ds-grow[style*="rgb(34, 102, 63)"] { background: #45AAAE !important; }
${H} [title*="Approved PKR"] > [aria-hidden] > .ds-grow[style*="top: 50%"] { background: #DDB357 !important; }
${H} [data-hs-money] > [role="listitem"]:nth-child(2) > span { background: #2B7550 !important; }
${H} [data-hs-money] > [role="listitem"]:nth-child(3) > span { background: #45AAAE !important; }
${[["linear-gradient(90deg, #E6D0A0, #F6E9CB)", "#83480F", "#E6D0A0"], ["linear-gradient(90deg, #37845D, #2B7550)", "#1C5A36", "#2B7550"], ["linear-gradient(90deg, #5BBABC, #45AAAE)", "#17626B", "#45AAAE"], ["linear-gradient(90deg, #C99A2E, #E9C878)", "#7A5510", "#DDB357"]].map(([bar, ink, sw], i) => { const row = `${H} [data-tour="money-flow"] > div > div > div:nth-child(${i + 1})[style="position: relative;"]`; return `${row} > div:last-child > div { background: ${bar} !important; box-shadow: inset 0 0 0 1px ${i ? "rgba(60,44,10,.25)" : "#96561F"}; }
${row} > div:nth-last-child(2) > div:first-child > span:first-child { background: ${sw} !important; box-shadow: inset 0 0 0 1px rgba(110,78,18,.7); }
${row} > div:nth-last-child(2) > div:last-child > span:last-child { color: ${ink} !important; }
${row} > span[aria-hidden] { background: ${G(.6)} !important; }`; }).join("\n")}
${H} button.pmo-btn[data-opens="true"] { opacity: 1 !important; color: ${SOFT} !important; }
${H} [data-budget-ladder] .evm-col[title^="SU requested"] .evm-growy { background: repeating-linear-gradient(180deg, transparent 0 7px, rgba(122,96,48,.26) 7px 8px), #EFE4CB !important; box-shadow: inset 0 0 0 1px #B99A5C !important; }
${H} [data-budget-ladder] .evm-col[title^="DF recommended"] .evm-growy { background: linear-gradient(180deg, #F6E9CB, #E6D0A0) !important; box-shadow: inset 0 0 0 1px #96561F, inset 0 0 0 3px #FBF3DE, inset 0 0 0 4px rgba(150,86,31,.5) !important; }
${H} [data-budget-ladder] .evm-col[title^="Released, not yet paid"] > .evm-fade + .evm-fade { background: repeating-linear-gradient(135deg, rgba(47,143,151,.6) 0 5px, rgba(69,170,174,.25) 5px 10px) !important; border-color: #2F8F97 !important; }
${H} [data-budget-ladder] .evm-col[title^="Released, not yet paid"] > .evm-fade:first-child { color: #17626B !important; }
${H} [data-budget-ladder] .evm-col[title^="Approved:"] .evm-growy { background: linear-gradient(180deg, #37845D, #2B7550 55%, #1F5E40) !important; box-shadow: none !important; }
${H} [data-budget-ladder] .evm-col[title^="Released:"] .evm-growy { background: linear-gradient(180deg, #5BBABC, #45AAAE 55%, #2F8F97) !important; }
${H} [data-budget-ladder] .evm-col[title^="Payments made"] .evm-growy { background: linear-gradient(180deg, #F0D48A, #DDB357 45%, #B98A2C) !important; }
${H} [data-hero-money] > div:last-child { font-size: 12px !important; color: ${SOFT} !important; }
/* the reasons sit two by two, so the medallion has its place at every width */
@media (min-width: 720px) { ${H} [data-hero-reasons] { max-width: 270px !important; } }
/* the medallion stands where the dividing line was */
${H} [data-hs-gap] > div[style*="width: 1px"] { visibility: hidden; }
/* today's briefing: a gilt-edged slip of the same paper */
${H} [data-ai-briefing] { background: linear-gradient(90deg, ${RAISED}, ${SURF}) !important; border-color: ${G(.6)} !important; box-shadow: 0 1px 0 #fff, 0 10px 22px -18px rgba(80,60,20,.5) !important; }
${H} [data-ai-briefing] > .aib-aurora { display: none !important; }
${H} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 35% 30%, #3A56BE, ${LAPIS} 72%) !important; box-shadow: 0 0 0 1.5px ${GOLD}, 0 0 0 3px ${RAISED}, 0 0 0 4px ${G(.5)} !important; }
${H} [data-ai-briefing-line] > span:first-child svg { stroke: ${GOLD_L} !important; }
${H} .pmo-reason[style*="rgba(46, 63, 174, 0.12)"] { background: #E4E8F5 !important; }
${H} .pmo-page div[style*="rgb(201, 154, 46)"][style*="color: rgb(255, 255, 255)"]:not([data-hs-dark]) { color: ${TEXT} !important; background: linear-gradient(135deg, ${GOLD_L}, ${GOLD}) !important; }
/* counts and the AI's gold text at full ink; a breathing label stays still so it can be read */
${H} [data-tour="updates-list"] [role="group"] button > span, ${H} aside [role="tablist"] button > span { opacity: 1 !important; }
${H} span:is(.ds-breathe, .rev-dot) { animation: none !important; opacity: 1 !important; }
${H} [style*="color: rgb(138, 98, 23)"] { color: ${GOLD_T} !important; }
/* pale washes: a drop of lapis or of gold in cream, never grey */
${H} [style*="background: rgba(31, 76, 159, 0.086)"] { background: #E9EDF6 !important; }
${H} [data-page-hero] [style*="background: rgba(22, 27, 51, 0.05)"] { background: rgba(201,154,46,.08) !important; border-color: ${G(.4)} !important; }
/* the climax of the Tazhib: one 400 ms burnished sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${H}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2), ${H}[data-hs-sweep] [data-hs-fig] {
  --c: currentColor; background: linear-gradient(100deg, var(--hc, ${LAPIS_UI}) 0 36%, #5C420C 44%, #3E2C06 50%, #5C420C 56%, var(--hc, ${LAPIS_UI}) 64% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; background-color: var(--hc, ${LAPIS_UI}); }
${H}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: hsSweep .4s linear both; }
${H}[data-hs-sweep] [data-hs-fig="cpi"] { --hc: ${TEXT}; color: transparent !important; animation: hsSweep .4s linear .12s both; }
${H}[data-hs-sweep] [data-hs-fig="spi"] { --hc: ${TEXT}; color: transparent !important; animation: hsSweep .4s linear .24s both; }
${H}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${MUTED}; }
@keyframes hsSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── the shamsa: vector art over the canvas; only the light moves (a transform on a masked streak) ── */
${H} .hs-shw { position: absolute; width: 0; height: 0; pointer-events: none; --R: 80; }
${H} .hs-shw > div { position: absolute; pointer-events: none; }
${H} .hs-shw svg { display: block; width: 100%; height: 100%; overflow: visible; }
${H} .hs-art, ${H} .hs-ink, ${H} .hs-lit, ${H} .hs-sheen { left: calc(var(--R) * -1.04px); top: calc(var(--R) * -1.04px); width: calc(var(--R) * 2.08px); height: calc(var(--R) * 2.08px); }
${H} .hs-ink { opacity: 0; }
${H} .hs-sheen { -webkit-mask: ${SHAMSA.mask} center / 100% 100% no-repeat; mask: ${SHAMSA.mask} center / 100% 100% no-repeat; }
${H} .hs-sheen > i { position: absolute; inset: 0; border-radius: 50%; background: ${STREAK(.86, .5, .2)}; will-change: transform; transform: rotate(-45deg); }
/* the petals breathe: the even and the odd petals take the light by turns, one breath in 8 s (opacity only) */
${H} .hs-lit { opacity: 0; animation: hsPetal 8s ease-in-out infinite; will-change: opacity; }
${H} .hs-lit.b { animation-delay: -4s; }
@keyframes hsPetal { 0%, 100% { opacity: 0 } 50% { opacity: .85 } }
${H}:is([data-hs-pre], [data-hs-ink], [data-hs-gild], [data-calm]) .hs-lit { animation: none; opacity: 0; }
${H} .hs-tarsi { left: calc(var(--R) * -2.9px); top: calc(var(--R) * -2.9px); width: calc(var(--R) * 5.8px); height: calc(var(--R) * 5.8px); }
${H} .hs-shw[data-mode="corner"] .hs-tarsi { display: none; }
/* phones: the tarsi' breathe with the warm light (opacity only: the hairlines are never resampled); on a desktop the
   canvas's breath and the turning burnish carry the life (an animated layer this large costs the compositor there) */

@keyframes hsTb { 0%, 100% { opacity: .5 } 50% { opacity: 1 } }
${H}:is([data-hs-pre], [data-hs-ink], [data-calm]) .hs-tarsi { animation: none; }
/* the lachak: quarter medallions in the four inner corners of the jadwal (vector; mirrored by exact flips) */
${H} .hs-crn { position: absolute; inset: 0; pointer-events: none; --lk: 56px; }
${H} .hs-crn > div { position: absolute; width: var(--lk); height: var(--lk); }
${H} .hs-crn svg { display: block; width: 100%; height: 100%; overflow: visible; }
${H} .hs-crn > .tl { left: 16px; top: 16px; } ${H} .hs-crn > .tr { right: 16px; top: 16px; transform: scaleX(-1); }
${H} .hs-crn > .bl { left: 16px; bottom: 16px; transform: scaleY(-1); } ${H} .hs-crn > .br { right: 16px; bottom: 16px; transform: scale(-1, -1); }
@media (min-width: 1600px) { ${H} .hs-crn { --lk: 64px; } }
@media (max-width: 719px) { ${H} .hs-crn { --lk: 42px; } ${H} .hs-crn > .bl, ${H} .hs-crn > .br { display: none; } }
${H}:is([data-hs-pre], [data-hs-ink]) .hs-crn { opacity: 0; }
${H}[data-hs-gild] .hs-crn { animation: hsCrn 1s ${PEN} .3s both; }
@keyframes hsCrn { from { opacity: 0 } to { opacity: 1 } }
/* light passes over each lachak's gold in turn (right to left, top to bottom): a pale copy of its gold fades in and out
   (opacity only; no masks, nothing repainted) */
${H} .hs-crn em { position: absolute; inset: 0; opacity: 0; animation: hsKlit 12s ease-in-out infinite; will-change: opacity; }
${H} .hs-crn > .tl em { animation-delay: .8s; } ${H} .hs-crn > .bl em { animation-delay: 1.6s; } ${H} .hs-crn > .br em { animation-delay: 2.4s; }
@keyframes hsKlit { 0%, 50% { opacity: 0 } 60% { opacity: .9 } 74%, 100% { opacity: 0 } }
${H}:is([data-hs-pre], [data-hs-ink], [data-calm]) .hs-crn em { animation: none; opacity: 0; }
/* zar-afshan catching the passing light: a four-ray glint on a few large flakes of the stage, timed by world() to the
   moment the slow band of light crosses each one (transform and opacity only) */
${H} .hs-spk { position: absolute; inset: 0; margin: 0; pointer-events: none; }
${H} .hs-spk > i { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; opacity: 0; will-change: transform, opacity;
  background: radial-gradient(circle, #FFFEF6 0 1.3px, rgba(255,238,178,.95) 2.3px, rgba(226,180,74,.5) 4.4px, rgba(226,180,74,.14) 7px, transparent 10px),
    linear-gradient(90deg, rgba(190,140,40,0) 6%, rgba(214,166,58,.5) 30%, #FFF8DE 50%, rgba(214,166,58,.5) 70%, rgba(190,140,40,0) 94%) 50% 50% / 100% 1.5px no-repeat,
    linear-gradient(0deg, rgba(190,140,40,0) 6%, rgba(214,166,58,.5) 30%, #FFF8DE 50%, rgba(214,166,58,.5) 70%, rgba(190,140,40,0) 94%) 50% 50% / 1.5px 100% no-repeat;
  animation: hsSpk ${(1400 / 155).toFixed(3)}s linear infinite; }
@keyframes hsSpk { 0%, 41% { opacity: 0; transform: scale(.25) rotate(0deg); animation-timing-function: cubic-bezier(.3,0,.4,1) } 50% { opacity: 1; transform: scale(1) rotate(24deg); animation-timing-function: cubic-bezier(.5,0,.7,1) } 61%, 100% { opacity: 0; transform: scale(.4) rotate(48deg) } }
@media (max-width: 719px) { ${H} .hs-spk > i { width: 24px; height: 24px; margin: -12px 0 0 -12px; } }
${H}[data-calm] .hs-spk { display: none; }
/* a glint runs along the gilded part of the frame's gold rule, right to left, every 9 s */
${H} .hs-glint { position: absolute; top: 9px; right: 10px; height: 5px; width: calc(var(--g1, 0) * (100% - 20px)); overflow: hidden; pointer-events: none; z-index: 2; }
${H} .hs-glint > i { position: absolute; top: 0; bottom: 0; right: 0; width: 140px; border-radius: 3px;
  background: radial-gradient(50% 50% at 50% 50%, rgba(255,251,232,.95), rgba(255,236,170,.55) 45%, transparent 75%);
  transform: translate3d(150px, 0, 0); animation: hsGlint 9s cubic-bezier(.45,0,.25,1) 2s infinite; will-change: transform; }
@keyframes hsGlint { 0% { transform: translate3d(150px, 0, 0) } 42%, 100% { transform: translate3d(calc(-1 * var(--gd, 600px)), 0, 0) } }
${H}:is([data-hs-pre], [data-hs-ink], [data-calm]) .hs-glint { display: none; }
/* (phones keep the glint: one small layer, a transform only) */
/* the Tazhib: an ink drawing first, then the gold rises into it and the rays reach out (opacity and transforms only:
   the compositor runs it, nothing is repainted) */
${H}:is([data-hs-pre], [data-hs-ink]) :is(.hs-art, .hs-sheen, .hs-tarsi) { opacity: 0; }
${H}:is([data-hs-pre], [data-hs-ink]) .hs-ink { opacity: 1; transition: opacity .3s; }
${H}[data-hs-gild] :is(.hs-art, .hs-sheen) { animation: hsGild .85s ${PEN} both; }
${H}[data-hs-gild] .hs-tarsi { animation: hsRays 1.3s ${PEN} .25s both; }
${H}[data-hs-gild] .hs-ink { animation: hsInkOut .9s ${PEN} both; }
@keyframes hsGild { from { opacity: 0; transform: scale(.9) } 40% { opacity: 1 } to { opacity: 1; transform: none } }
@keyframes hsRays { from { opacity: 0; transform: scale(.55) } to { opacity: 1; transform: none } }
@keyframes hsInkOut { from { opacity: 1 } to { opacity: 0 } }
@media (forced-colors: active), print { ${H} .hs-shw, ${H} .hs-crn, ${H} .hs-glint, ${H} .hs-sap { display: none !important; } }

/* ── the stage's zar-afshan: vector flakes over the paper; light passes over them as moving soft gradients (transforms
   only) seen through a static mask of the same flakes. Nothing under the figures (the protect mask is written in JS) ── */
${H} .hs-leaf { position: absolute; inset: 0; pointer-events: none; clip-path: inset(17px round 2px); }
${H} .hs-leaf > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
/* (the page itself carries no flakes: gold leaf lives on the header's page and, as pyrite, in the lapis) */

/* ── every page opens on an illuminated heading: a ruled page with one lachak in its corner ── */
${H} [data-page-hero] { background: linear-gradient(90deg, rgba(251,246,235,.35), rgba(255,251,242,.92) 60%) !important; border-color: transparent !important; box-shadow: 0 0 0 1px ${G(.35)}, 0 2px 3px rgba(80,60,20,.07), 0 18px 32px -24px rgba(80,60,20,.45) !important; }
${H} [data-page-hero] > svg[aria-hidden="true"] { display: none !important; }
${H} [data-page-hero]::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
  background: ${SHAMSA.corner} right 11px top 11px / var(--hs-cs, 58px) var(--hs-cs, 58px) no-repeat, ${goldRuleFull(6, 2)}, ${rule("rgba(23,37,106,.65)", 3, 1, "x")}, ${rule("rgba(178,58,38,.6)", 10, 1, "x")}; }
@media (max-width: 719px) { ${H} [data-page-hero] { --hs-cs: 34px; } }
/* (a white-on-glass button the app keeps for dark heroes: Team & About's Edit) */
${H} [data-page-hero] button[style*="color: rgb(255, 255, 255)"][style*="background: rgba(255, 255, 255, 0.08)"] { color: ${SOFT} !important; background: ${RAISED} !important; border-color: ${G(.7)} !important; }
${H} .ds-table td > span[style*="color: rgb(11, 39, 64)"] { background: linear-gradient(135deg, ${GOLD_L}, ${GOLD}) !important; color: ${TEXT} !important; }
/* the Projects heading stands as clear of its rules as the others; a chosen figure is ruled in lapis, not in black */
@media (min-width: 720px) { ${H} [data-tour="projects-hero"] { padding: 22px 28px 20px !important; } }
${H} [data-page-hero] .ds-kcard[aria-pressed="true"] { box-shadow: 0 0 0 2px ${LAPIS_UI}, 0 8px 16px -12px rgba(23,37,106,.6) !important; }
${H} [data-page-hero] h2 { letter-spacing: 0 !important; line-height: 1.12 !important; }

${H} [data-page-hero] b[style*="color: rgb(255, 255, 255)"] { color: ${TEXT} !important; }
/* the panels the app paints dark (achievements, goals, benefits; tagged by world()) are leaves of lapis, ruled in gold */
${H} [data-hs-dark] { background: ${SHAMSA.pyrite} 37px 11px / 263px 263px, radial-gradient(120% 150% at 50% 0%, #2A3E9E, #1C2C80 42%, #111B58) !important; border-color: transparent !important; color: #FFF6DC !important; }
${H} [data-hs-dark="lg"] { box-shadow: inset 0 0 0 1px #5E420C, inset 0 0 0 4px ${GOLD}, inset 0 0 0 5px #5E420C, inset 0 0 0 8px #14205F, inset 0 0 0 9px rgba(178,58,38,.75), 0 18px 32px -20px rgba(20,16,50,.55) !important; }
${H} [data-hs-dark] [style^="color: rgb(201, 154, 46)"], ${H} [data-hs-dark] [style*="; color: rgb(201, 154, 46)"] { color: ${GOLD_L} !important; }
${H} [data-hs-dark] h2, ${H} [data-hs-dark] h3 { text-shadow: none !important; color: #FFF6DC !important; }
${H} .pmo-page [data-hs-dark] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; color: ${SF} !important; }
${H} [data-hs-dark] svg.lucide:is([stroke="#2E3FAE"], [stroke="#22663F"], [stroke="#1F6E7A"], [stroke="#5E3F94"], [stroke="#B23A26"], [stroke="#C99A2E"], [stroke="#9C6511"], [stroke="#1F4C9F"]) { stroke: ${GOLD_L} !important; }
/* the mineral series, a shade lighter where they lie on lapis */
${[["46, 63, 174", "#8EA3F2"], ["31, 76, 159", "#8EA3F2"], ["34, 102, 63", "#5DBB88"], ["94, 63, 148", "#B79BE6"], ["31, 110, 122", "#5CC2C9"], ["178, 58, 38", "#EC7F68"], ["156, 101, 17", "#E3B24E"]].map(([c, v]) => `${H} [data-hs-dark] [style*="background: rgb(${c})"] { background: ${v} !important; }`).join("\n")}

/* ── the projects strip and the project header: paper glass in a jadwal ── */
${H} [data-tour="projects-hero"]::before { background: none; box-shadow: none; }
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
${H} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${H} [data-tour="health-cards"] > div > div[data-spot]::after, ${H} [data-kpi]:not(.ds-kcard) > div[data-spot]::after { opacity: 1; }
${H} .pmo-near > .pmo-cursor-light, ${H} .pmo-near > .pmo-sheen { display: none !important; }
${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
/* "View projects" rests at 55 % opacity in the app: here it stays readable on the paper (AA), and lifts to full on hover */
${H} [data-kpi]:not(.ds-kcard) > div div[style*="opacity: 0.55"], ${H} [data-tour="kpi-strip"] div[style*="opacity: 0.55"] { opacity: 1 !important; color: ${MUTED} !important; }
/* labels stay whole at every desktop width: a narrower icon tile and tighter tracking below 1600 px */
@media (min-width: 720px) and (max-width: 1599px) {
  ${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .03em !important; font-size: 10px !important; }
  ${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
}
/* one baseline across the strip: every label takes two lines' room, every "View projects" sits on the card's foot */
@media (min-width: 720px) {
  ${H} [data-kpi] > .pmo-near { display: flex !important; flex-direction: column; }
  ${H} [data-kpi] > .pmo-near > div[style*="justify-content: space-between"] { min-height: 26px; }
  ${H} [data-kpi] > .pmo-near > div:last-child:not(:first-of-type) { margin-top: auto !important; padding-top: 8px; }
}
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

/* series and grades the app names by fixed screen colours: the manuscript's own pigments, the same meaning */
${[["34, 196, 168", "#2B7550"], ["232, 181, 74", "#C99A2E"], ["240, 138, 60", "#C2622B"], ["229, 72, 77", VERM], ["244, 114, 182", "#B5486B"]].map(([c, v]) => `${H} .pmo-page :is(span, div, i)[style*="background: rgb(${c})"] { background: ${v} !important; box-shadow: none; }
${H} .pmo-page td[style*="rgb(${c})"][style*="inset"] { box-shadow: inset 3px 0 0 ${v} !important; }`).join("\n")}
${H} [data-hs-dark] :is(span, div)[style*="background: rgb(244, 114, 182)"] { background: #E58AA8 !important; }
${[["#F472B6", "#B5486B"], ["#5B9FE8", "#3F6FC4"], ["#22C4A8", "#2B7550"], ["#F08A3C", "#C2622B"]].map(([c, v]) => `${H} .pmo-page svg [fill="${c}" i] { fill: ${v} !important; } ${H} .pmo-page svg [stroke="${c}" i] { stroke: ${v} !important; } ${H} .pmo-page stop[stop-color="${c}" i] { stop-color: ${v}; }`).join("\n")}
${H} .pmo-page :is(span, div)[style*="background: rgb(91, 159, 232)"] { background: #3F6FC4 !important; }
${H} .pmo-page [data-cell] span { text-shadow: none !important; }
/* rings and dials are drawn in pigment: no halo round them */
${H} .pmo-page svg :is(path, circle)[style*="drop-shadow"], ${H} .pmo-page svg circle[filter^="url(#pr"] { filter: none !important; }
/* a figure card is one sheet of paper: no coloured haze in its corner */
${H} .pmo-page div[style*="linear-gradient(158deg, rgb(255, 251, 242)"] { background: linear-gradient(180deg, ${RAISED}, ${SURF}) !important; }
/* the bell stays visible beside its count */
${H} [data-topbar] button > svg.lucide-bell + span { top: -3px !important; right: -3px !important; box-shadow: 0 0 0 2px ${PAGE} !important; }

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
  ${H} [data-tour="hero"] { padding: ${PHONE_BAND}px 22px 24px !important; row-gap: 14px !important; }
  /* CPI and SPI side by side, so Total CAPEX opens on the first screen */
  ${H} [data-tour="hero"] > span[style*="inline-flex"]:not([style*="margin"]) { flex: 1 1 calc(50% - 10px) !important; min-width: 0 !important; }
  ${H} [data-tour="hero"] div[style*="min-width: 96px"] { min-width: 0 !important; }
  ${H} [data-tour="page-title"] { font-size: 23px !important; }
  /* KPI labels stay whole beside the phone's pencil: tighter tracking, a smaller icon tile */
  ${H} [data-kpi] div[style*="line-clamp"] { letter-spacing: .02em !important; font-size: 10px !important; }
  ${H} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
  /* the pencil leaves the label's line: a small gilt-edged button in the card's lower right corner */
  ${H} [data-kpi] > .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; right: 8px; bottom: 7px; width: 26px !important; height: 26px !important; padding: 0 !important;
    background: ${RAISED} !important; border-color: ${G(.55)} !important; z-index: 2; }
  ${H} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${H} [data-tour="detail-hero"] h2 { font-size: 25px !important; }
  ${H} [data-sidebar]::after { display: none; }
}
@media (forced-colors: active), print {
  ${H} [data-tour="hero"] > .pmo-scan::after, ${H} .hs-frm, ${PHDR}::after, ${each(CARDS, "::before")}, ${H} .hs-bead { display: none !important; }
}
`,
    live(o) {
      // (no pointer variables on the root: this theme never reads them, and writing them re-styled the whole page on every move)
      const A = alive(o, { signals: false, see: PAGE, tiltMax: 2, tilt: '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div', magnet: 'button[style*="background: rgb(36, 49, 143)"]' });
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
  // The app writes the pointer's place on <html> at every move. This look hides the only layer that reads it, and each write
  // re-styled half the page (any rule keyed on an inline style is re-tested below <html>): 5-8 ms a move, now none.
  const PTR = new Set(["--px", "--py", "--pvx", "--pvy", "--pspeed", "--idle", "--dwell"]), HST = html.style, put0 = HST.setProperty.bind(HST);
  HST.setProperty = (k, v, i) => { if (!PTR.has(k)) put0(k, v, i || ""); }; html.__hsStyle = HST;
  const coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  const calm = () => html.hasAttribute("data-calm") || !!o.calm;
  const now = () => performance.now();
  const T0 = now();
  const Z = [0, 0, 0, 0];
  const TAU = Math.PI * 2;
  // DOM writes made while a frame is computed run in a microtask, after the engine's tick: the engine reads innerWidth
  // between its layers, and a write before that read forced a style recalc in the middle of every frame
  const WQ = new Map(); let wqOn = false;
  const flushW = () => { wqOn = false; const fs = [...WQ.values()]; WQ.clear(); for (const fn of fs) fn(); };
  const later = (k, fn) => { WQ.set(k, fn); if (!wqOn) { wqOn = true; queueMicrotask(flushW); } };
  const S = {
    cards: [], pads: [], side: Z, navr: Z, main: Z, hero: null, scan: null, shp: null, st: new Map(), lastF: -1, vals: null,
    lamp: { x: innerWidth * .6, y: innerHeight * .4, tx: 0, ty: 0, moved: -1e9, tt: -1e9, tpx: 0, tpy: 0, w: .8 },
    wave: { t0: -1e9, small: false, endY: 0 },
    share: .5, shareT: .5, shareCss: -1, phi: Math.PI / 4, vel: 0, scrollY: 0,
    focus: { el: null, a: 0, rec: null },
    moment: { state: "wait", t0: 0, stopAt: 0, from: 0 }, frameKey: "",
  };
  const KEY = "pmo-v2-moment-hashiya";
  // the phone tab bar's gold rule: written on the bar itself (on the root it re-styled the whole page)
  const applyRs = () => { if (S.shareCss < 0) return; const bt = DOC.getElementById("pmo-bottom-tabs"); if (bt && bt.style.getPropertyValue("--hs-rs") !== S.shareCss.toFixed(3)) bt.style.setProperty("--hs-rs", S.shareCss.toFixed(3)); };
  const BAND_DIR = [.83, .56], BAND_DEG = Math.atan2(.56, .83) * 180 / Math.PI;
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
  const FIXED_CARDS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div, [data-tour="projects-hero"]';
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
  // ── the shamsa (vector, inside the hero's .pmo-scan, after the canvas, under every figure and the frame) ──
  const SHW = DOC.createElement("div"); SHW.className = "hs-shw"; SHW.setAttribute("aria-hidden", "true");
  SHW.innerHTML = `<div class="hs-tarsi">${SHAMSA.tarsi}</div>`
    + `<div class="hs-ink">${SHAMSA.ink}</div><div class="hs-art">${SHAMSA.art}</div><div class="hs-lit a">${SHAMSA.lit0}</div><div class="hs-lit b">${SHAMSA.lit1}</div><div class="hs-sheen"><i></i></div>`;
  const SHEEN = SHW.querySelector(".hs-sheen > i");
  const LEAF = DOC.createElement("div"); LEAF.className = "hs-leaf"; LEAF.setAttribute("aria-hidden", "true");
  LEAF.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${SHAMSA.leafA[0]}${SHAMSA.leafB[0]}`
    + `<pattern id="hsLA" width="331" height="331" patternUnits="userSpaceOnUse">${SHAMSA.leafA[1]}</pattern>`
    + `<pattern id="hsLB" x="37" y="91" width="211" height="211" patternUnits="userSpaceOnUse">${SHAMSA.leafB[1]}</pattern>`
    + `<mask id="hsLM" maskUnits="userSpaceOnUse" x="0" y="0" width="4000" height="2000"><rect width="4000" height="2000" fill="#fff"/><g fill="#000"></g></mask></defs>`
    + `<g mask="url(#hsLM)"><rect width="100%" height="100%" fill="url(#hsLA)"/><rect width="100%" height="100%" fill="url(#hsLB)"/></g></svg>`;
  const HOLES = LEAF.querySelector("mask > g"), TF = SHW.querySelector("#hsTf");
  const CRN = DOC.createElement("div"); CRN.className = "hs-crn"; CRN.setAttribute("aria-hidden", "true"); CRN.innerHTML = SHAMSA.crn;
  const FRM = DOC.createElement("div"); FRM.className = "hs-frm"; FRM.setAttribute("aria-hidden", "true");
  const GLINT = DOC.createElement("div"); GLINT.className = "hs-glint"; GLINT.setAttribute("aria-hidden", "true"); GLINT.innerHTML = "<i></i>";
  let protKey = "";
  // the glints: large flakes of tile A that are clear of the figures, the corners and the medallion (phones: only in the
  // art band), spread apart; each glints when the passing band crosses it (the band: x·(.83,.56) = -300 + 155·t mod 1400)
  const SPK = CRN.querySelector(".hs-spk"), SPK_P = 1400 / 155, BIGF = flakeList(...LEAF_A).filter((c) => c.r >= 2.3);
  let spkKey = "", spkPos = [];
  function placeSpk(hr) {
    if (!SPK) return;
    const W = hr.width, Hh = hr.height, ph = innerWidth <= 719;
    const key0 = [W, Hh, ...S.pads.filter(Boolean).map((b) => [b.x - hr.left, b.y - hr.top, b.w, b.h]).flat(), S.shp ? [S.shp.dx, S.shp.dy, S.shp.R] : 0].flat().map((v) => Math.round(v / 6)).join();
    if (key0 !== spkKey) {
      spkKey = key0;
      const lk = ph ? 42 : innerWidth >= 1600 ? 64 : 56, edge = 16 + lk + 10;
      const pads = S.pads.filter(Boolean).map((b) => [b.x - hr.left - 34, b.y - hr.top - 34, b.w + 68, b.h + 68]);
      const sh = S.shp, cand = [];
      for (let i = 0; i * 331 < W; i++) for (let j = 0; j * 331 < Hh; j++) for (const c of BIGF) {
        const x = c.cx + i * 331, y = c.cy + j * 331;
        if (x < 28 || y < 28 || x > W - 28 || y > Hh - 28 || (ph && y > PHONE_BAND - 14)) continue;
        if ((x < edge || x > W - edge) && (y < edge || y > Hh - edge)) continue;
        if (pads.some((r) => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3])) continue;
        if (sh && Math.hypot(x - sh.dx, y - sh.dy) < sh.R * 1.12) continue;
        cand.push([x, y]);
      }
      const n = ph ? 4 : 9, pick = [];
      while (pick.length < n && cand.length) {
        let bi = 0, bd = -1;
        for (let k = 0; k < cand.length; k++) { const [x, y] = cand[k]; const d = pick.length ? Math.min(...pick.map((q) => Math.hypot(q[0] - x, q[1] - y))) : -Math.abs(x - W * .3); if (d > bd) { bd = d; bi = k; } }
        if (pick.length && bd < 70) break;
        pick.push(cand.splice(bi, 1)[0]);
      }
      spkPos = pick;
      SPK.innerHTML = pick.map(([x, y]) => `<i style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"></i>`).join("");
      S.spkVp = null;
    }
    // the timing follows the hero's place in the window (re-timed when it moved more than 30 px)
    const vp = [hr.left, hr.top];
    if (S.spkVp && Math.abs(S.spkVp[0] - vp[0]) + Math.abs(S.spkVp[1] - vp[1]) < 30) return;
    S.spkVp = vp;
    const sec = (now() - T0) / 1000, els = SPK.children;
    spkPos.forEach(([x, y], k) => {
      const bd = (vp[0] + x) * BAND_DIR[0] + (vp[1] + y) * BAND_DIR[1];
      const tau = (((bd + 300) % 1400) + 1400) % 1400 / 155;
      const prog = (((sec - tau + SPK_P / 2) % SPK_P) + SPK_P) % SPK_P;
      if (els[k]) els[k].style.animationDelay = (-prog).toFixed(2) + "s";
    });
  }
  // the light rising along the vine (desktop margin)
  const SAP = DOC.createElement("div"); SAP.className = "hs-sap"; SAP.setAttribute("aria-hidden", "true"); SAP.innerHTML = "<i></i>";
  // the protect mask: everything but the figures' boxes (inflated 14 px)
  function protect(hr) {
    const rs = S.pads.filter(Boolean).map((b) => [b.x - hr.left - 14, b.y - hr.top - 14, b.w + 28, b.h + 28].map((v) => Math.round(v)));
    const key = rs.join("|") + "|" + Math.round(hr.width) + "x" + Math.round(hr.height); if (key === protKey) return; protKey = key;
    HOLES.innerHTML = rs.map((r) => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="10"/>`).join("");
  }
  let shKey = "", rotQ = 1e9;
  function placeSh(sc) {
    const p = S.shp;
    if (sc && S.hero && LEAF.parentNode !== sc) { sc.appendChild(LEAF); protKey = ""; }
    if (sc && S.hero) { if (CRN.parentNode !== sc || CRN.previousSibling !== LEAF) LEAF.after(CRN); if (GLINT.parentNode !== sc) sc.appendChild(GLINT); if (FRM.parentNode !== sc) sc.appendChild(FRM); }
    if (sc && S.hero) { const hr0 = S.hero.el.getBoundingClientRect(); protect(hr0); placeSpk(hr0); }
    if (!sc || !p || (S.dbg && S.dbg.noSh)) { if (SHW.parentNode) SHW.remove(); shKey = ""; return; }
    // last child of .pmo-scan (after the engine's canvas), so it paints over the paper and under the frame
    if (SHW.parentNode !== sc || SHW.nextSibling) sc.appendChild(SHW);
    if (CRN.nextSibling !== SHW) { sc.insertBefore(LEAF, SHW); sc.insertBefore(CRN, SHW); }
    const key = [p.dx, p.dy, p.R, p.mode, p.tw || 0, p.th || 0].map((x) => Math.round(x * 2) / 2).join();
    if (key === shKey) return; shKey = key;
    SHW.style.cssText = `left:${p.dx.toFixed(1)}px;top:${p.dy.toFixed(1)}px;--R:${p.R.toFixed(2)}`;
    // the tarsi' fade: the free space round the medallion, in the art's units (R = 100)
    if (TF) TF.setAttribute("gradientTransform", `scale(${((p.tw || p.R) * 100 / p.R).toFixed(1)} ${((p.th || p.R) * 100 / p.R).toFixed(1)})`);
    SHW.setAttribute("data-mode", p.mode === 2 ? "corner" : vwNow() <= 719 ? "stage" : "gap");
  }
  const vwNow = () => innerWidth;
  function scan() {
    scCache = new WeakMap();
    const t0 = now(); S.nScan = (S.nScan || 0) + 1; S.scanAt = t0;
    // tags first (before any read): the project header's frame, the figures the Tazhib's sweep crosses
    const PH0 = DOC.querySelector('[data-tour="detail-hero"]'); if (PH0 && PH0.parentElement && !PH0.parentElement.hasAttribute("data-hs-phdr")) PH0.parentElement.setAttribute("data-hs-phdr", "");
    for (const k of ["cpi", "spi"]) { const h = DOC.querySelector(`[data-tour="hero-${k}-hint"]`), row = h && h.previousElementSibling, sp = row && row.firstElementChild;
      if (sp && sp.getAttribute("data-hs-fig") !== k) sp.setAttribute("data-hs-fig", k); }
    applyRs();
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
      if (!coarse && SAP.parentNode !== side) side.appendChild(SAP);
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
        const cpi = DOC.querySelector('[data-tour="hero-cpi-hint"]'), spi = DOC.querySelector('[data-tour="hero-spi-hint"]'), tot0 = DOC.querySelector('[data-tour="hero-total"]'), tot = tot0 && tot0.parentElement;
        const boxes = [vb, cpi && cpi.parentElement, spi && spi.parentElement, tot].map((b) => { const tb2 = textBox(b); return tb2 ? rec(b, tb2) : null; });
        S.pads = boxes;
        // the shamsa: the free gap right of the verdict's text (desktop), a stage at the top (phone)
        if (vw <= 719) {
          const R = Math.min(66, hr.width * .19);
          S.shp = { dx: hr.width / 2, dy: 88, R, mode: 1, tw: hr.width / 2 - 20, th: PHONE_BAND - 88 - 4 };
        } else if (vb && boxes[0]) {
          // between the verdict and the CPI, in the place of the dividing line; else a quarter in the lower right corner,
          // never reaching the figures there
          const x0 = boxes[0].x + boxes[0].w + 14, x1 = (boxes[1] ? boxes[1].x : hr.right) - 18, gap = x1 - x0, fits = gap >= 92;
          if (hero.hasAttribute("data-hs-gap") !== fits) hero.toggleAttribute("data-hs-gap", fits);
          if (fits) {
            const R = Math.min(gap * .445, hr.height / 2 - 30, 118);
            S.shp = { dx: (x0 + x1) / 2 - hr.left, dy: hr.height / 2, R, mode: 1, tw: gap / 2 + 4, th: hr.height / 2 - 17 };
          } else {
            const cx = hr.right - 16, cy = hr.bottom - 14, near = boxes.filter(Boolean).map((b) => Math.hypot(Math.max(b.x - cx, 0, cx - b.x - b.w), Math.max(b.y - cy, 0, cy - b.y - b.h)));
            const R = Math.min(hr.height * .62, 120, ...near.map((d) => (d - 10) / 1.02));
            S.shp = { dx: hr.width - 16, dy: hr.height - 14, R, mode: 2 };
          }
        }
        // the frame geometry for the perimeter path
        S.fw = hr.width - 20; S.fh = hr.height - 20;
        placeSh(sc);
      }
    }
    // surfaces: the named cards plus every top-level paper surface inside the page (mount shadows, edge light)
    const set = new Set(DOC.querySelectorAll(FIXED_CARDS));
    const page = DOC.querySelector(".pmo-page"), tagDark = [];
    if (page) for (const el of page.querySelectorAll("div, section")) {
      const bg = el.style.background || el.style.backgroundColor; if (!bg) continue;
      if (!el.hasAttribute("data-hs-dark") && /rgb\((11, 39, 64|18, 60, 92)\)/.test(bg) && !el.closest(".br-doc, .br-page, [data-report-doc]")) tagDark.push(el);
      if (SURFS.some((c) => bg.indexOf(c) === 0)) set.add(el);
    }
    // the legends of the approved / released bars (they carry no hook of their own)
    for (const el of DOC.querySelectorAll('[role="list"]:not([data-hs-money])')) if (el.childElementCount === 3 && el.textContent === "DF recommendedApprovedReleased") el.setAttribute("data-hs-money", "");
    for (const el of tagDark) el.setAttribute("data-hs-dark", el.offsetWidth > 500 ? "lg" : "sm");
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
  const TILTS = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div';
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
  const finish = () => { const M = S.moment; if (M.state === "done") return; M.state = "done"; try { sessionStorage.setItem(KEY, "1"); } catch {} html.removeAttribute("data-hs-ink"); setTimeout(() => { html.removeAttribute("data-hs-sweep"); html.removeAttribute("data-hs-gild"); }, 900); };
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
    const el = FRM; if (!S.scan || !S.fw) return;
    const W = S.fw, Hh = S.fh, P = 2 * (W + Hh);
    const p = edges(pen * P, W, Hh), g = edges(Math.min(pen, gold) * P, W, Hh);
    const key = p.map((x) => x.toFixed(3)).join() + "|" + g.map((x) => x.toFixed(3)).join() + "|" + (tip ? 1 : 0);
    if (key === S.frameKey) return; S.frameKey = key;
    later("frame", () => {
    for (let i = 0; i < 4; i++) { el.style.setProperty("--p" + (i + 1), p[i].toFixed(4)); el.style.setProperty("--g" + (i + 1), g[i].toFixed(4)); }
    GLINT.style.setProperty("--g1", g[0].toFixed(4)); GLINT.style.setProperty("--gd", Math.round(g[0] * W + 150) + "px");
    if (tip && pen < 1) { const [x, y] = penAt(pen * P, W, Hh); el.style.setProperty("--pen-x", x.toFixed(1) + "px"); el.style.setProperty("--pen-y", y.toFixed(1) + "px"); }
    else { el.style.removeProperty("--pen-x"); el.style.removeProperty("--pen-y"); }
    });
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
      else if (hero[2] > 1 && hero[1] < innerHeight && hero[1] + hero[3] > 0 && (html.getAttribute("data-living-hero") === "gl" || t - T0 > 2600)) { M.state = "run"; M.t0 = t; html.setAttribute("data-hs-ink", ""); html.removeAttribute("data-hs-pre"); }
    }
    const tm = mt();
    if ((M.state === "run" || M.state === "stop") && tm >= LEN) finish();
    if ((M.state === "run" || M.state === "stop") && !M.swept && tm > 2150) { M.swept = true; html.setAttribute("data-hs-sweep", ""); }
    // the released share eases to the data over 4 s
    S.share += (S.shareT - S.share) * (still ? 1 : 1 - Math.exp(-dt / 1.3));
    if (Math.abs(S.share - S.shareCss) > .006) { S.shareCss = S.share; later("rs", applyRs); S.frameKey = ""; }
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
      if (sideEl && ly !== lyQ) { lyQ = ly; const se = sideEl; later("ly", () => se.style.setProperty("--hs-ly", ly + "px")); }
    }
    // the shamsa: centre, radius; the burnish turns toward the pointer (else it turns slowly by itself)
    let sh = Z;
    if (S.shp && hero[2] > 1) sh = [hero[0] + S.shp.dx, hero[1] + S.shp.dy, S.shp.R, S.shp.mode];
    if (S.dbg && S.dbg.noSh) sh = Z;
    // at rest the light walks slowly round the medallion (one turn in 26 s), from wherever the pointer left it
    // the burnish follows the pointer only while it is over the header (or near it); elsewhere the light keeps walking
    const near = !coarse && t - Lm.moved < 5000 && hero[2] > 1 && Lm.tx > hero[0] - 140 && Lm.tx < hero[0] + hero[2] + 140 && Lm.ty > hero[1] - 140 && Lm.ty < hero[1] + hero[3] + 140;
    if (near || S.idlePhi == null) S.idlePhi = S.phi; else S.idlePhi += dt * TAU / 24;
    let phiT;
    if (still) phiT = -Math.PI / 4;
    else if (coarse) phiT = S.scrollY * .007 + sec * .21;
    else if (sh[2] > 1) phiT = near ? Math.atan2(Lm.y - sh[1], Lm.x - sh[0]) : S.idlePhi;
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
    const BD = BAND_DIR;
    const span = BD[0] * vw + BD[1] * vh;
    const band = still ? [BD[0], BD[1], span * .42, .55] : [BD[0], BD[1], -300 + ((sec * 155) % 1400), coarse ? .85 : .75];
    const sp = (sec % 11) / 11;
    const sun = still ? [vh * .3, .5, 0, 0] : [-260 + sp * 1.25 * (vh + 520), Math.sin(Math.PI * Math.min(1, sp * 1.25)) * .9, 0, 0];
    // the held card
    const F = S.focus; const ftgt = F.el && !still ? 1 : 0; F.a += (ftgt - F.a) * (1 - Math.exp(-dt / .18));
    S.vals = { hero, sc, sh, lamp, wv, band, sun, bur: [phi, 1, sweep, gild], fc: F.rec ? cur(F.rec) : Z, fa: F.a };
    // the burnish on the vector shamsa: a soft anisotropic streak that turns with the light (a transform only)
    const deg = Math.round(((phi * 180 / Math.PI) % 360) * 10) / 10;
    if (Math.abs(deg - rotQ) > .09) { rotQ = deg; const tr = `rotate(${deg}deg)`; later("sheen", () => { SHEEN.style.transform = tr; }); }
    if ((M.state === "run" || M.state === "stop") && !M.gilt && tm > 1150) { M.gilt = true; html.setAttribute("data-hs-gild", ""); html.removeAttribute("data-hs-ink"); }
    return S.vals;
  }
  const v = (k) => () => frame()[k];
  const heroLive = () => { const s = html.getAttribute("data-living-hero"); return s === "gl" || s === "still" || s === "paused"; };
  const common = { u_lamp: v("lamp"), u_wave: v("wv"), u_band: v("band"), u_sun: v("sun") };
  const appU = { ...common, u_side: () => (frame(), S.side), u_navr: () => S.navr, u_main: () => S.main, u_hero: v("hero"),
    u_skip: () => [heroLive() ? 1 : 0, 0, 0, 0], u_fc: v("fc"), u_fa: v("fa") };
  for (let i = 0; i < N_CARDS; i++) appU["u_c" + i] = () => (frame(), cur(S.cards[i]));
  const heroU = { ...common, u_org: () => { const s = frame().sc; return [s[0], s[1], s[2], s[3]]; }, u_sh: v("sh"), u_bur: v("bur"), u_leaf: () => { const s = frame().sc; return [s[0], s[1], 0, 0]; } };
  ["u_pv", "u_pc", "u_ps", "u_pt"].forEach((n, i) => { heroU[n] = () => (frame(), cur(S.pads[i])); });

  try { window.__pmoHashiya = { dbg: (d) => { S.dbg = d; }, vals: () => ({ ...frame(), side: S.side, main: S.main, cards: S.cards.map(cur), pads: S.pads.map(cur), shp: S.shp, moment: S.moment.state, share: S.share, nScan: S.nScan, scanMs: Math.round(S.scanMs || 0) }) }; } catch {}
  const appL = layer({ where: "app", fragment: APP(coarse), uniforms: appU, still: 18, fallback: "#EFE6D3", scale: coarse ? 0.4 : 0.42, budget: coarse ? 220000 : 900000 });
  // the hero at device resolution (its flakes and rules are crisp; the shamsa itself is vector art over it)
  layer({ where: "hero", fragment: HERO(coarse), uniforms: heroU, still: 18, scale: "device" });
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
