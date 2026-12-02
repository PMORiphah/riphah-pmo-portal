import{a as zt,c as Lt,l as Ht,e as Wt,G as Ot,r as Nt,b as qt}from"./kit2-C-Hai3bg.js";import{ad as Pt,ae as Bt}from"./index-ySXGsBiH.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const wt=12,Ft=4,g="cubic-bezier(.45,0,.55,1)",jt=Array.from({length:wt},(N,t)=>`CARD(u_c${t})`).join(" "),It=Array.from({length:Ft},(N,t)=>`PAD(u_p${t})`).join(" "),Et=(N,t="app")=>(N?`#define PHONE 1
`:"")+`#define ${t.toUpperCase()} 1
`+Ot+`
uniform vec3 u_base; uniform vec3 u_ph; uniform vec4 u_org; uniform float u_skip; uniform float u_skipS;
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_brand; uniform vec4 u_mast; uniform vec4 u_hero;
${Array.from({length:wt},(s,$)=>`uniform vec4 u_c${$};`).join("")}
${Array.from({length:Ft},(s,$)=>`uniform vec4 u_p${$};`).join("")}
uniform vec4 u_lift;   // the card whose light swells (css rect)
uniform vec4 u_m;      // x power (Backlight, 1 = lit), y swell 0..1, z warmth 0..1 (approved share), w seam flare
uniform vec4 u_sw;     // page-change wave: origin x, y (css), age (s), amplitude
uniform vec4 u_lt;     // drifting hotspot x, y (css), its intensity, scroll swell (phones)
uniform vec4 u_tp;     // touch lamp x, y (css), intensity; w = sidebar hover row y (css) or -1
uniform vec4 u_seam;   // x header seam (css), y sidebar seam (css), z wall seam (css), w power origin y (css)
uniform vec2 u_cc;     // clear-coat softbox offset (smoothed pointer, 0..1)
uniform float u_crisp; // 1 = the dashboard header: its figure blocks sit on crisp inlaid glass plates
const float TAU = 6.2831853;

float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
float fbm3(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
#if defined(PHONE) || defined(APP)
  for (int i = 0; i < 2; i++) { s += a * vn(p); p = m * p; a *= .5; }
#else
  for (int i = 0; i < 3; i++) { s += a * vn(p); p = m * p; a *= .5; }
#endif
  return s; }
vec3 capTo(vec3 c, vec3 cap){ return cap * (1. - exp(-c / max(cap, vec3(1e-4)))); }

float stoneA1, stoneA2, stoneA3, stoneAng; vec2 stoneW;   // the broad band phases of the last stone() call (for the scattered light)
float gAp;   // radians of band phase per INTERNAL pixel (set by stone()): the lines below are band-limited by it
// a lamination line pow(sin(a), n), band-limited: where the internal resolution cannot hold a line of exponent n, the
// exponent drops so the line is at least ~1.5 internal px wide, and its strength drops so the ink stays the same.
// (analytic anti-aliasing: no staircase at any scale; a sharp line at device resolution, a soft one at 0.3)
float lineBL(float a, float n, float m){ float r = max(m * gAp, 1e-4); float ne = min(n, 2.4 / (r * r));
  return pow(max(0., sin(a)), max(ne, 1.)) * sqrt(ne / n) * (1. - smoothstep(1.1, 2.2, r)); }
// band position t (0 thick and dark .. 1 pale), thin layers, honey vein, relief slope
vec4 stone(vec2 p, vec2 C, float k, float S){
  gAp = k * 1.8 / (S * u_dpr);
  vec2 w = vec2(vn(p * .45), vn(p * .45 + 5.2));            // broad swirls of the deposit
  float f = fbm3(p * .8 + 1.9 * w);
  float d = length(p - C);
  float ph = k * d + 4.2 * f + 2.4 * w.x + 1.9 * sin(d * 2.3 + 3.1 * w.y);   // uneven band spacing: strata bunch, then open out
  // laminations: very broad translucent bands, layers, clustered fine strata, hairlines
  float a1 = ph * .55, a2 = ph * 1.6 + 1.1 * f + 1.3, a3 = ph * 4.7 + 2. * f + .7, a4 = ph * 12.3 + 3.1 * f + 2.9;
  stoneA1 = a1; stoneA2 = a2; stoneA3 = a3; stoneW = w;
#if defined(PHONE) && defined(HERO)
  float dens = smoothstep(.10, .62, w.y);                  // the phone's short band: fine strata almost everywhere
#else
  float dens = smoothstep(.28, .78, w.y);                  // fine strata gather in some zones, broad clear stone elsewhere
#endif
  float f4 = 1. - smoothstep(.9, 2., 12.3 * gAp);          // the finest sine fades out before it can alias
  float L = .50 * sin(a1) + .30 * sin(a2) + .14 * sin(a3) * (.4 + .6 * dens) + .05 * sin(a4) * dens * f4;
  float cloud = .5 + .5 * sin(p.x * 1.9 + p.y * 1.4 + 4. * w.x + 2. * f);
  float t = clamp(.5 + .6 * L + .3 * (f - .5) + .16 * (cloud - .5), 0., 1.);
  float thin = lineBL(a3, 22., 4.7) * .85 * dens + lineBL(a2, 36., 1.6) * .7 + lineBL(a4, 12., 12.3) * .35 * dens * smoothstep(.35, .7, t);
  // honey hairlines: long meandering cracks across the bands, broken in places. Width in CSS px, edge in internal px.
#ifdef APP
  float g = dot(p, vec2(.83, .55)) + .9 * f + .5 * w.y + .22 * sin(p.x * 3.1 + p.y * 2.3 + 4. * w.x);
#else
  float g = dot(p, vec2(.83, .55)) + .9 * f + .5 * w.y + .22 * vn(p * 4.1 + w * 3.);
#endif
  float vv = abs(fract(g * .95 + .5) - .5);
  float cs = 1.5 / S, aa = cs / u_dpr, c0 = .5 * cs, wv = max(c0, .9 * aa);
  float vein = (c0 / wv) * (1. - smoothstep(wv - .9 * aa, wv + .9 * aa, vv));
  if (vein > .001) vein *= smoothstep(.38, .6, vn(p * .9 + 7.3)) * (.7 + .3 * cloud);
  float slope = .45 * cos(a1) + .3 * cos(a2) + .25 * cos(a3);
  stoneAng = atan(p.y - C.y, p.x - C.x) * d;   // arc length along the band
  return vec4(t, thin, vein, slope);
}

#define CARD(R) if (R.z > 1.) { float d_ = sdR(q, R, 12.); if (d_ < dm) dm = d_; }
#define PAD(R) if (R.z > 1.) { float d_ = sdR(q, R + mix(vec4(-8., -6., 16., 12.), vec4(-15., -11., 30., 22.), u_crisp), mix(14., 12., u_crisp)); if (d_ < dp) dp = d_; }

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  float W = u_org.z, Hh = u_org.w;
  if (u_skip > .5 && u_hero.z > 1. && sdR(q, u_hero, 20.) < -2.) { gl_FragColor = vec4(u_base, 1.); return; }
  if (u_skipS > .5 && u_side.z > 1. && sdR(q, u_side, 0.) < -2.) { gl_FragColor = vec4(u_base, 1.); return; }

  float inHero = u_hero.z > 1. ? 1. - smoothstep(-1., 1., sdR(q, u_hero, 18.)) : 0.;
  float inSide = u_side.z > 1. ? step(sdR(q, u_side, 0.), 0.) : 0.;

  // three bookmatched slabs
  vec2 p, C; float S, seamD, k;
  if (inSide > .5) {
    float sy = u_seam.y; S = 230.; k = 8.;
    p = vec2(q.x - u_side.x, sy - abs(q.y - sy)) / S + vec2(4.1, 7.4); C = vec2(4.1 + 1.9, 7.4 + .9);
    seamD = abs(q.y - sy);
  } else if (inHero > .5) {
    float sx = u_seam.x; S = W < 720. ? 120. : 230.; k = 7.5;
    // phones: a part of the slab further from the deposit's centre, where the strata run long and mineral
    p = vec2(sx - abs(q.x - sx), q.y - u_hero.y) / S + (W < 720. ? vec2(12.9, 3.3) : vec2(11.3, 2.)); C = vec2(11.3 - .6, 2. - 2.6);
    seamD = abs(q.x - sx);
  } else {
    float cx = u_seam.z; S = 330.; k = 7.5;
    p = vec2(cx - abs(q.x - cx), q.y) / S + vec2(23., 5.); C = vec2(23. + .55, 5. - 1.9);
    seamD = abs(q.x - cx);
  }
  // surfaces first: under a solid card or a header pad the stone is never seen, so it is not computed there
  float dm = 1e4, dp = 1e4;
#ifdef APP
  ${jt}
#endif
#ifndef SIDE
  ${It}
#endif
  if ((inHero < .5 && inSide < .5 && dm < -3.) || (inHero > .5 && dp < -3.)) { gl_FragColor = vec4(u_base + dither(), 1.); return; }
  vec4 st = stone(p, C, k, S);
  float t = st.x, thin = st.y, vein = st.z;

  // ── the backlight: base fill, a hotspot drifting on a slow Lissajous, three pools swelling inside the stone ──
  float B = .24;
  vec2 dh = q - u_lt.xy; B += 1.25 * u_lt.z * exp(-dot(dh, dh) / (2. * pow(.27 * max(W, 600.), 2.)));
  for (int i = 0; i < 3; i++) { float fi = float(i);
    vec2 pc = vec2(W * (.18 + .33 * fi), Hh * (.28 + .3 * fract(fi * .618 + .2)));
    vec2 dd = q - pc; float sw = .5 + .5 * sin(TAU * (u_ph.z + fi / 3.));
    B += .34 * sw * sw * exp(-dot(dd, dd) / (2. * pow(.2 * max(W, 600.), 2.))); }
  // the header's own light rests behind its seam and swells at the climax
  if (inHero > .5) { float ys = (q.y - (u_hero.y + .5 * u_hero.w)) / max(u_hero.w, 80.);
    B += (.55 + .5 * u_m.w + .32 * sin(TAU * u_ph.z)) * exp(-seamD * seamD / 9000.) * exp(-ys * ys * 1.6); }
  // the sidebar's light pools in its free stone, around the seam
  if (inSide > .5) { float dy = q.y - u_seam.y; B += .35 * exp(-dy * dy / 26000.); }
  // a touch places a lamp behind the stone (phones); scrolling swells the whole backlight
  if (u_tp.z > .001) { vec2 dt = q - u_tp.xy; B += .9 * u_tp.z * exp(-dot(dt, dt) / 9000.); }
  B *= 1. + .3 * u_lt.w;
  // the page-change wave: light runs outward from the sidebar, along the bands
  if (u_sw.w > .001) { float r = length((q - u_sw.xy) * vec2(1., 1.6)); float front = u_sw.z / 1.4 * (W + 300.);
    float wv = exp(-pow((r - front) / 170., 2.)) * u_sw.w; B += wv * (.35 + 1.8 * thin + .4 * t); }

  // ── the Backlight moment: the light spreads from the header seam; thin bands bloom first ──
  float pw = 1.;
  if (u_m.x < .999) { float R = u_m.x * (length(vec2(W, Hh)) + 400.); float r0 = length(q - vec2(u_seam.x, u_seam.w));
    pw = 1. - smoothstep(R - 420., R, r0);
    // the light front: a soft ring running outward from the seam, the thin layers catching it first
    float fr = (r0 - (R - 230.)) / 150.; B += (1. - u_m.x) * 1.4 * exp(-fr * fr) * (.35 + 2.2 * thin); }
  float pwThin = smoothstep(0., .45, pw), pwBody = smoothstep(.25, 1., pw);

  // ── colour: light passing THROUGH the slab. Thick bands stay deep emerald, thin ones glow pale jade ──
  vec3 c0 = vec3(.020, .086, .058), c1 = vec3(.055, .231, .165), c2 = vec3(.122, .420, .298), c3 = vec3(.561, .820, .682);
  // milky zones: broad regions where the stone turns paler and more translucent (and others deeper)
  float milk = smoothstep(.52, .84, stoneW.x * .55 + stoneW.y * .45);
  vec3 glowC = mix(mix(vec3(.31, .816, .753), vec3(.659, .831, .541), u_m.z), vec3(.373, .878, .722), .3);
  // the deep layer: broad light bands lying BELOW the polished surface. They shift a little against the surface
  // strata as the pointer moves (parallax of light inside the stone; the stone itself never moves).
  vec2 nrm = (p - C) / max(length(p - C), 1e-3);
  float par = k * dot((u_cc - .5) * vec2(.30, -.24), nrm);
  float deep = .5 + .5 * (.62 * sin(stoneA1 + par + .7) + .38 * sin(stoneA2 * .5 + .5 * par + 2.1));
  // light currents: slow sheets of light ebbing diagonally through the slab (continuous phases, no wrap)
  float cur = .5 + .5 * sin(TAU * (dot(q, vec2(.74, .46)) / 760. + .22 * stoneW.x - u_ph.x * 3.));
  float cur2 = .5 + .5 * sin(TAU * (dot(q, vec2(-.38, .92)) / 540. + .3 * stoneW.y + u_ph.y * 2.));
  float flow = .62 + .55 * cur * cur + .28 * cur2;
  // light streams slowly along the laminations (glints running through the thin layers)
  float stream = .5 + .5 * sin(stoneAng * 3.1 - TAU * u_ph.y * 6. + stoneA2 * .35);
  float stream2 = .5 + .5 * sin(stoneAng * 1.7 + TAU * u_ph.x * 5. - stoneA1 * .5 + 1.9);
  float glint = .25 + 1.6 * stream * stream * stream + .6 * stream2 * stream2;
  // transmission (0 opaque .. >1 clear): thin layers and milky zones let the most light through
  float T = (.05 + 1.05 * pow(t, 2.3) + .42 * milk) * (.55 + .62 * deep) * flow + 1.25 * thin * glint;
  vec3 tc = mix(vec3(.030, .245, .160), vec3(.180, .600, .420), smoothstep(.08, .75, T));
  tc = mix(tc, vec3(.700, .955, .840), smoothstep(.95, 2.3, T));
  tc = mix(tc, glowC, .28);
  float E = B * T * mix(.18, 1., .35 * pwBody + .65 * pwThin);
  vec3 refl = mix(c0, c1, smoothstep(.0, .7, t)) * .62 * mix(.35, 1., pwBody);
  vec3 col = refl + tc * (1. - exp(-E * 1.5)) * 1.22;
  // crisp dark boundaries between strata (what makes polished onyx read as stone, not smoke)
  float dk = lineBL(-stoneA3, 16., 4.7) * .55 + lineBL(-stoneA2, 30., 1.6) * .35;
  col *= 1. - dk * smoothstep(.15, .7, t);
  // light scattered inside: a soft halo that follows only the broad bands
  float scat = .5 + .5 * (.62 * sin(stoneA1 + par) + .38 * sin(stoneA2));
  col += glowC * B * B * (.03 + .12 * scat * scat) * pwBody;
  col = mix(col, vec3(.851, .702, .416) * (.42 + .5 * min(B, 1.4)), vein * .66 * pwBody);
  float trans = T;

  // ── polished clear-coat: a broad softbox reflection that slides as the pointer moves ──
  vec2 uv = q / vec2(W, Hh);
  float cc = 0.;
#ifndef PHONE
  vec2 bc = vec2(.60 - .36 * (u_cc.x - .5), .18 - .22 * (u_cc.y - .5));
  vec2 bu = (uv + .004 * st.w * vec2(.7, .7) - bc) * vec2(W / Hh, 1.); bu = mat2(.90, .44, -.44, .90) * bu;
  float box = 1. - smoothstep(-.02, .20, sdBox(bu, vec2(.80, .03)) - .035);
  float cosA = clamp(1. - .9 * length(uv - vec2(.5, .42)), 0., 1.);
  float F = .04 + .96 * pow(1. - cosA, 5.);
  cc = box * (.55 + 3.2 * F) * pw;
#else
  cc = (1. - smoothstep(.0, .35, length((uv - vec2(.78, .12)) * vec2(1., 1.8)))) * .55 * pw;
#endif
  vec3 ccC = vec3(.86, .95, .91);

  // ── embedded surfaces: soft occlusion, a thin cool rim where each edge meets the stone ──
  if (dm > 0. && dm < 200.) {
    col *= mix(.48, 1., 1. - exp(-max(dm - 1., 0.) / 24.));
    col += vec3(.45, .86, .76) * exp(-abs(dm - 2.2) / 1.5) * .10 * min(B, 1.3) * pw;
  }
  // the hover swell: light bleeds out from under the hovered card's edges (outside only, fixed for the hover)
  vec3 swl = vec3(0.);
  if (u_lift.z > 1. && u_m.y > .001) { float eL = sdR(q, u_lift, 12.);
    if (eL >= 0.) swl = mix(glowC, vec3(.56, .82, .68), .3) * (exp(-eL / 30.) * .34 + exp(-eL / 6.) * .26) * u_m.y * (.8 + .25 * min(trans, 2.)); }

  // ── zones ──
  vec3 art = col - u_base;
  float joint = 1. - .55 * (1. - smoothstep(3., 7., seamD));
  float stage = inHero;
  // the sidebar: dark under the labels, full stone below the navigation, nickel-cool light on the hovered row
  float navCap = (u_navr.z > 1. && q.y < u_navr.y + u_navr.w) || (u_acct.z > 1. && q.y > u_acct.y - 6.) ? 1. : 0.;
  float brandCap = u_brand.z > 1. ? step(sdR(q, u_brand, 0.), 0.) : 0.;
  float inMast = u_mast.z > 1. ? 1. - smoothstep(-4., 3., sdR(q, u_mast, 0.)) : 0.;
  vec3 GUT = vec3(.092, .215, .160), NAV = vec3(.075, .204, .149), BRAND = vec3(.090, .244, .180), MAST = vec3(.130, .300, .224), STG = vec3(.74, .95, .86);
  vec3 gut = capTo(max(art, 0.) * 1.7, GUT - u_base) + min(art, 0.) * .7;
  gut *= mix(1., joint, 1. - inSide);
  gut *= .70 + .46 * cur * cur + .12 * cur2;   // sheets of light ebbing behind the cards (intensity only)
  gut += ccC * cc * .08;
  gut = min(gut, GUT * 1.25 - u_base);
  gut = min(gut + swl, GUT * 1.7 - u_base);   // the hover swell may rise above the gutter cap: no text sits beside a card
  vec3 stg = capTo(max(art, 0.) * 1.15, STG - u_base) + min(art, 0.) + ccC * cc * .2;
  // header pads: the art is 0 under every figure (contrast is the glass over the base colour)
  float m = smoothstep(0., 36., dp); m *= m * (3. - 2. * m);
  // crisp plates: black glass inlaid in the slab, a short contact shadow and a polished light-catching rim
  float mc = smoothstep(0., 1.4, dp) * mix(.34, 1., 1. - exp(-max(dp, 0.) / 20.));
  m = mix(m, mc, u_crisp);
  float hj = 1. - .5 * (1. - smoothstep(.6, 2.2, seamD));
  stg *= m * hj;
  stg += (vec3(.50, .80, .70) * (.10 + .16 * min(B, 1.4)) * exp(-abs(dp - .9) / .6) + glowC * .05 * exp(-max(dp, 0.) / 7.) * min(B, 1.4)) * u_crisp * step(0., dp) * pw;
  stg += glowC * .5 * u_m.w * exp(-seamD * seamD / 60.) * m;
  vec3 sideFull = capTo(max(art, 0.), STG * .82 - u_base) + min(art, 0.) + ccC * cc * .10;
  sideFull *= 1. - .5 * (1. - smoothstep(.5, 2., seamD));
  vec3 sideCap = capTo(max(art * .6, 0.), mix(NAV, BRAND, brandCap) - u_base) + min(art, 0.) * .5;
  vec3 sd = mix(sideFull, sideCap, max(navCap, brandCap));
  vec3 mst = capTo(max(art, 0.), MAST - u_base) + min(art, 0.) + ccC * cc * .05;
  vec3 outc = mix(gut, mst, inMast);
  outc = mix(outc, stg, stage);
  outc = mix(outc, sd, inSide);
  gl_FragColor = vec4(max(u_base + outc, 0.) + dither(), 1.);
}`,Qt={ONYX:Et,N_CARDS:wt,N_PADS:Ft};let St=null;function te(){if(St)return St;const N="nero",t=`html[data-theme="${N}"]`,s="#050D0A",$="#04170F",C="#0D1713",rt="#121E19",S="#15221C",it="#101B16",u="#5FC79A",a="#7DD6AE",U="#8FD1AE",T="#D9B36A",gt="#B08A45",$t="#C2303A",Z="#EEF3EE",Q="#CFDDD4",tt="#9FB0A6",st="#8B9C92",bt="#FFFFFF",z="#04140C",p=b=>`rgba(95,199,154,${b})`,D=b=>`rgba(143,209,174,${b})`,I=b=>`rgba(217,179,106,${b})`,A=b=>`rgba(184,188,194,${b})`,B=b=>`rgba(255,255,255,${b})`,M=b=>`rgba(220,235,226,${b})`,X=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,W=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi] > div`,et=`${t} div:has(> [data-tour="detail-hero"])`,dt=`${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`,xt="font-family: 'Bodoni Moda', 'Didot', serif !important; font-optical-sizing: auto; letter-spacing: -0.005em !important;",Y="'Hanken Grotesk','Inter',system-ui,sans-serif",ct={fontFamily:Y,fontWeight:560,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},pt=`inset 0 1px 0 ${B(.08)}, 0 0 0 1px var(--edge, ${D(.1)})`,at='[data-tour="hero-total"] > div:nth-child(2)',ht='[data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child',vt='[data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child',yt=(b,mt,Mt)=>{let kt="";for(let ot=3;ot<=mt;ot++)for(let nt=1;nt<=ot;nt++){const Ct=Math.round(Math.abs(nt-(ot+1)/2)*Mt);kt+=`${t}[data-enter] ${b}:nth-child(${nt}):nth-last-child(${ot-nt+1}) { animation-delay: ${Ct}ms; }
`}return kt};return St={key:N,name:"Onyx",mode:"dark",group:"2.0",blurb:"Backlit jade Chagai onyx, bookmatched at the hero. The stone's glow warms with the share of projects approved.",swatch:{side:$,page:s,hero:"#0A1410",accent:u,line:T},fonts:[Bt("Bodoni Moda","v2/nero-bodoni.woff2","400 900"),Bt("Hanken Grotesk","v2/nero-hanken.woff2","100 900"),Bt("Geist Mono","geist-mono.woff2","100 900")],font:{display:Y,body:Y,mono:"'Geist Mono','JetBrains Mono',monospace"},type:{display:{fontWeight:600,letterSpacing:"-0.015em"},h1:{fontWeight:600,letterSpacing:"-0.015em"},h2:{fontWeight:600,letterSpacing:"-0.015em"},h3:{fontWeight:600},metricXL:{...ct},metric:{...ct},metricSm:{...ct},label:{fontFamily:Y,fontWeight:650,fontSize:10.5,letterSpacing:"0.08em"},mono:{fontFamily:"'Geist Mono',monospace",fontFeatureSettings:"'zero' 1"}},r:{sm:6,md:10,lg:12,xl:16},brand:{blue:u,blueBright:a,gold:T,goldDeep:gt,blueText:a,goldText:T,navy:"#15221C",navyDeep:"#0D1713"},data:{positive:"#7EDFA8",info:"#8DB4E8",warning:"#F29B54",danger:"#F06A6A",neutral:tt,violet:"#C59BE0",cyan:"#6FD3D0"},tokens:{page:s,pageAlt:s,surface:C,surfaceRaised:rt,surfaceHi:S,surfaceFloat:it,surfaceOver:it,glass:it,sidebar:$,sidebarFg:"#DCEBE2",sidebarFgSoft:"#A9C1B4",sidebarFgOn:bt,sidebarName:Z,sidebarBorder:M(.07),sidebarHover:p(.07),sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(5,13,10,0.72)",border:M(.07),borderStrong:M(.14),borderAccent:p(.42),text:Z,textSoft:Q,muted:tt,dim:st,onAccent:z,inputBg:"#09120E",inputBorder:M(.11),inputFocus:u,rowAlt:"transparent",rowHover:rt,rowActive:S,shadowSm:`inset 0 1px 0 ${B(.06)}`,shadow:pt,shadowLg:`${pt}, 0 24px 48px -24px rgba(0,0,0,.85)`,glowSoft:b=>`0 0 0 1px ${b}73, inset 0 1px 0 ${B(.06)}`,glowRingHover:()=>`0 0 0 1px ${u}, 0 0 0 4px ${p(.16)}, inset 0 1px 0 ${B(.08)}`,wash:"14",washStrong:"24",badge:"22",ring:"55",glow:"40",goldText:T,cursorLight:p(.035),cursorLightHero:"transparent",ambient:"none",hero:"rgba(10,20,16,0.62)",heroBorder:M(.09),heroFg:Z,heroFgSoft:Q,heroFgMuted:tt,heroFgDim:st,heroDivider:M(.08),heroAccent:"#EAF7EF",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:u,blueBright:a,gold:T},css:Lt(N,{tip:it,navActive:`linear-gradient(90deg, ${p(.16)}, ${p(.05)} 70%, transparent)`,navShadow:`inset 0 1px 0 ${B(.06)}, inset 0 0 0 1px ${p(.16)}`,navOn:bt,rail:`linear-gradient(180deg, ${U}, ${u})`,railGlow:`0 0 10px ${p(.6)}`,tile:"transparent",icon:U,hoverIcon:Z,hoverTile:"transparent",tabOn:U,tabArt:`background: ${$};`})+Ht(N,{see:{shell:"transparent",page:"rgba(5,13,10,.36)"},tilt:!1,magnet:!1})+Wt(N,{rise:0,ms:760,step:40,ease:g})+`
${t} body { background: radial-gradient(120% 90% at 62% 18%, #0A2418, ${s} 62%) fixed, ${s} !important; }
${t} .pmo-grid { display: none !important; }
${t} ::selection { background: ${p(.35)}; color: ${bt}; }
${t} { --edge: ${D(.1)}; --onyx-warm: .35; }
/* entrances are brightness fades, never rises: staggered centre-out */
@keyframes lvRise { from { opacity: 0; } }
${yt('[data-tour="kpi-strip"] > div',8,70)}${yt('[data-tour="health-cards"] > div',6,70)}

/* ── while the stone is live, the canvas paints the sidebar and the header ── */
${X} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${X} [data-sidebar] { background: ${$} !important; } }
${X} [data-tour="hero"] { background: rgba(10,20,16,.10) !important; }
${X} [data-tour="hero"] > div[style*="width: 1px"] { opacity: 0; }
${X} [data-tour="projects-hero"] { background-color: rgba(10,20,16,.44) !important; }
${X} ${et.replace(t+" ","")} { background: rgba(10,20,16,.44) !important; }

/* ── sidebar: an emerald slab; a 1 px polished nickel edge whose highlight slides to the row under the hand ── */
${t} [data-sidebar] { background: linear-gradient(180deg, #06201A, ${$} 40%, #03120C) !important; }
${t} [data-sidebar]::before { left: auto; width: 1px; z-index: 1;
  background: linear-gradient(180deg, ${A(.1)}, ${A(.32)} 30%, ${A(.18)} 70%, ${A(.08)}); }
${t} [data-sidebar]::after { left: auto; right: 0; width: 1px; height: 180px; bottom: auto; z-index: 2; will-change: transform, opacity;
  background: linear-gradient(180deg, transparent, ${A(.55)} 30%, #FFFFFF 50%, ${A(.55)} 70%, transparent);
  transform: translateY(calc(var(--onyx-ry, 30vh) - 90px)); opacity: .55; transition: transform .6s ${g}, opacity .6s ${g}; }
${t} [data-sidebar][data-onyx-row]::after { opacity: 1; }
${t}[data-onyx-flash] [data-sidebar]::after { animation: onyxFlash .7s ${g} both; }
@keyframes onyxFlash { 0% { opacity: .5 } 35% { opacity: 1; height: 100%; transform: none } 100% { opacity: .55 } }
${t} [data-sidebar] [data-nav] { transition: background .5s ${g}, color .3s ${g} !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${p(.08)}, transparent 85%) !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] { transition: none !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 2px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 2px 2px 0 !important; animation: onyxRail .5s ${g} both; }
@keyframes onyxRail { from { opacity: 0; filter: brightness(2.2); } }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${rt} !important; border-color: ${A(.35)} !important; color: ${Q} !important; box-shadow: 0 0 0 3px ${$} !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: ${u} !important; color: ${z} !important; box-shadow: 0 0 0 2px ${$}, 0 0 14px ${p(.35)} !important; font-family: ${Y} !important; font-weight: 700 !important; }
${dt} { background: ${u} !important; color: ${z} !important; box-shadow: none !important; }
${t} [data-nav="upd"] > div ~ span[style*="min-width"] { color: ${z} !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${T}, ${u}) !important; }
${t} [data-role-label] { color: ${z} !important; background: ${u} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${u} !important; color: ${z} !important; box-shadow: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${C} !important; color: ${Q} !important; }
${t} [data-tour="account-tools"] > div { background-color: rgba(4,23,15,.55); }

/* ── phone tab bar (CSS only): banded jade under a nickel edge whose highlight drifts; warmed by the approved share ── */
${t} #pmo-bottom-tabs { border-top-color: ${A(.3)} !important; }
${t} #pmo-bottom-tabs::before { inset: 0 -40% 0 -40%; will-change: transform;
  background:
    linear-gradient(180deg, rgba(4,23,15,.0), rgba(4,23,15,.55) 70%),
    repeating-linear-gradient(104deg, ${p(0)} 0 18px, ${p(.1)} 26px, ${D(.22)} 28px, ${p(.06)} 31px, ${p(0)} 44px, rgba(3,14,10,.4) 60px, ${p(0)} 74px),
    radial-gradient(60% 140% at 50% 120%, color-mix(in srgb, #4FD0C0 calc((1 - var(--onyx-warm)) * 100%), #A8D48A) , transparent 70%),
    linear-gradient(180deg, #0B2A1E, ${$});
  opacity: .95; animation: onyxTab 18s ${g} infinite alternate; }
@keyframes onyxTab { from { transform: translateX(-4%) } to { transform: translateX(4%) } }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; top: 0; width: 34%; height: 1px; pointer-events: none; z-index: 1; will-change: transform;
  background: linear-gradient(90deg, transparent, ${B(.9)}, transparent); animation: onyxTabEdge 14s ${g} infinite alternate; }
@keyframes onyxTabEdge { from { transform: translateX(-10%) } to { transform: translateX(200%) } }
${t} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${D(.16)}, transparent 70%) !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${U} !important; box-shadow: 0 0 8px ${p(.8)} !important; }
/* the drawer's scrim: no blur over the live canvas */
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,10,7,.76) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: dark glass at .72, a nickel hairline, the page title in Bodoni on a feathered plate ── */
${t} [data-topbar] { border-bottom-color: ${A(.14)} !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, ${A(.55)}, ${D(.25)} 30%, transparent 65%); }
${t} [data-tour="page-title"] { ${xt} font-weight: 600 !important; font-variation-settings: 'opsz' 28; font-size: 23px !important; line-height: 1.2 !important; }
${t} [data-pt="toolbar"] { background: rgba(5,13,10,.86) !important; }

/* ── the dashboard header: the bookmatched stage. The light rests behind the seam; every figure sits on clear glass ── */
${t} [data-tour="hero"] { padding-bottom: 54px !important; border-color: ${M(.1)} !important; box-shadow: inset 0 1px 0 ${A(.22)}, 0 30px 60px -40px rgba(0,0,0,.9) !important; }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] .pmo-verdict { ${xt} font-weight: 600 !important; font-variation-settings: 'opsz' 30; font-weight: 700 !important; font-size: 32px !important; letter-spacing: 0 !important; }
${t} .pmo-verdict::before { animation: none; opacity: .18; transform: none; }
${t} .pmo-hot .pmo-verdict::before { animation: thVerdict 3.2s ${g} infinite; }
${t} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
/* the Backlight's climax: one 400 ms light sweep across Total CAPEX, then CPI and SPI (the figures return to solid) */
${t}[data-onyx-sweep] ${at} { --c: #EAF7EF; }
${t}[data-onyx-sweep] ${ht}, ${t}[data-onyx-sweep] ${vt} { --c: ${Z}; }
${t}[data-onyx-sweep] ${at}, ${t}[data-onyx-sweep] ${ht}, ${t}[data-onyx-sweep] ${vt} {
  background: linear-gradient(100deg, var(--c) 0 38%, #F3E3BE 45%, #FFFFFF 50%, #DDF5E8 55%, var(--c) 62% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text; }
${t}[data-onyx-sweep] ${at} { color: transparent !important; animation: onyxSweep .4s linear both; }
${t}[data-onyx-sweep] ${ht} { color: transparent !important; animation: onyxSweep .4s linear .12s both; }
${t}[data-onyx-sweep] ${vt} { color: transparent !important; animation: onyxSweep .4s linear .24s both; }
${t}[data-onyx-sweep] ${at} > span { -webkit-text-fill-color: ${tt}; }
@keyframes onyxSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── Projects strip and project header: glass on the text side, the stone through the gaps ── */
${t} [data-tour="projects-hero"] { background-color: rgba(10,20,16,.62) !important; background-image: linear-gradient(180deg, ${D(.05)}, transparent 60%) !important; box-shadow: inset 0 1px 0 ${A(.2)}, inset 0 -1px 0 ${M(.05)} !important; }
${t} [data-tour="projects-hero"]::before { background: none; }
${t} [data-tour="projects-hero"] > * { position: relative; }
${et} { background: rgba(10,20,16,.62) !important; }
${et} > *:not(.pmo-drift) { position: relative; }
${t} [data-tour="detail-hero"] h2 { ${xt} font-weight: 600 !important; font-variation-settings: 'opsz' 28; position: relative; }
${t} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -9px; width: 88px; height: 1px; background: linear-gradient(90deg, ${A(.9)}, ${D(.5)} 60%, transparent);
  box-shadow: 0 0 8px ${p(.45)}; animation: onyxRule .9s ${g} .25s both; }
@keyframes onyxRule { from { opacity: 0 } }

/* ── surfaces: solid lit stone panels; no light ever moves behind a figure ── */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(136px, 100%), 1fr)) !important; }
@media (max-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-kpi] > .pmo-near { padding-left: 14px !important; padding-right: 13px !important; }
  ${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 25px !important; height: 25px !important; } }
${W} { background-image: linear-gradient(180deg, ${B(.03)}, transparent 40%) !important; background-color: ${C} !important; transform: none !important;
  box-shadow: inset 0 1px 0 ${B(.08)}, 0 0 0 1px ${M(.06)}, 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: none !important; }
/* objects never move: no lift, no rise, no press on any card */
${t} .pmo-near, ${t} [data-tour="kpi-strip"] > div, ${t} [data-tour="health-cards"] > div, ${t} [data-kpi], ${t} [data-kpi] > div { transform: none !important; translate: none !important; scale: none !important; }
/* the 1 px light-catching rim lives on its own layer (no blur), so its 400 ms swell never repaints the card's shadow */
${t} .pmo-near::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 1;
  background: linear-gradient(180deg, ${B(.025)}, transparent 30%); box-shadow: inset 0 0 0 1px var(--edge, ${D(.1)}); transition: box-shadow .4s ${g}; }
${t} .pmo-near::after, ${W.split(", ").map(b=>b+"::after").join(", ")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0;
  background: radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 30%), ${I(.06)}, transparent 70%); transition: opacity .6s ${g}; }
${t} .pmo-near[data-spot]::after, ${W.split(", ").map(b=>b+"[data-spot]::after").join(", ")} { opacity: 1; }
/* the honey hairline swells with the light */
${t} .pmo-near > div[style*="height: 2px"][style*="top: 0px"] { background: linear-gradient(90deg, transparent, ${T} 30%, ${T} 70%, transparent) !important; opacity: .32; transition: opacity .6s ${g}, box-shadow .6s ${g}; box-shadow: none !important; }
${t} .pmo-near[data-spot] > div[style*="height: 2px"][style*="top: 0px"] { opacity: 1; box-shadow: 0 0 10px ${I(.55)} !important; }
/* KPI labels: engraved sentence case (narrower than capitals, so every word stays whole down to 1280 px), up to 3 lines */
${t} .pmo-near div[title][style*="line-clamp"] { text-transform: none !important; font-size: 11.5px !important; font-weight: 600 !important; letter-spacing: .01em !important;
  line-height: 1.22 !important; -webkit-line-clamp: 3 !important; line-clamp: 3 !important; color: ${Q} !important;
}
/* every figure in a row of cards starts on the same line: the label row is two label lines tall (three on phones);
   the icon and a one-line label stay centred in it */
${t} .pmo-near div:has(> div > div[title][style*="line-clamp"]) { min-height: 28.1px; }
@media (max-width: 719px) { ${t} .pmo-near div:has(> div > div[title][style*="line-clamp"]) { min-height: 42.1px; } }
${t} [data-kpi] div[style*="opacity: 0.55"] { opacity: .9 !important; }
${t} .pmo-near[style*="0px 0px 0px 4px"]::before { box-shadow: inset 0 0 0 1px ${u}; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: ${S} !important; border-color: ${M(.12)} !important; z-index: 2; transition: opacity .3s ${g} !important; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
${t} .raci-card { background: linear-gradient(180deg, ${B(.03)}, transparent 45%), ${C} !important; }
${t} .raci-card .raci-amb { background: radial-gradient(circle, ${p(.06)}, transparent 70%) !important; }
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: ${it} !important; border: 1px solid ${A(.32)} !important; box-shadow: 0 24px 48px -20px rgba(0,0,0,.9) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
/* loose text in the gutters sits on a feathered scrim plate */
${t} [data-tour="tab-strip"] { background: radial-gradient(130% 160% at 30% 50%, rgba(5,13,10,.88) 55%, rgba(5,13,10,.6) 80%, transparent); border-radius: 12px; }
${t} .pmo-page h2, ${t} .pmo-page h3 { text-shadow: 0 0 1px ${s}, 0 0 6px ${s}, 0 0 14px rgba(5,13,10,.9); }

/* ── buttons: a light swell from inside, never a scale ── */
${t} [data-topbar] button, ${t} .pmo-page button:not([data-tab]):not([role="tab"]) { transition: box-shadow .3s ${g}, background-color .3s ${g}, color .3s ${g} !important; }
${t} [data-topbar] button:hover, ${t} .pmo-page button:not([data-tab]):not([role="tab"]):not(:disabled):hover { box-shadow: inset 0 0 0 1px ${p(.38)}, inset 0 0 16px ${p(.16)}, 0 0 18px -6px ${p(.45)} !important; }
${t} button:active { scale: none; }
${t} button[style*="background: rgb(95, 199, 154)"], ${t} button[style*="background: rgb(125, 214, 174)"], ${t} a[style*="background: rgb(95, 199, 154)"] { color: ${z} !important; }
${t} button[style*="background: rgb(95, 199, 154)"] svg, ${t} button[style*="background: rgb(125, 214, 174)"] svg { stroke: ${z} !important; }

/* ── tab strip: a polished nickel bar with a jade core; it crossfades (the position never animates) ── */
${t} [data-tour="tab-strip"] > div:last-child { background: linear-gradient(180deg, #EEF1F3 0 1px, ${u} 1px) !important; box-shadow: 0 0 10px ${p(.55)}, 0 0 2px ${B(.5)} !important;
  height: 2px !important; border-radius: 1px !important; transition: none !important; }
${t} .onyx-ghost { position: absolute; bottom: -1px; height: 2px; border-radius: 1px; pointer-events: none; background: linear-gradient(180deg, #EEF1F3 0 1px, ${u} 1px); box-shadow: 0 0 10px ${p(.55)}; }
${t} [data-tour="tab-strip"] button[data-tab] { transition: color .5s ${g}, background .5s ${g} !important; }
${t} [data-tour="tab-strip"] button[data-tab][style*="rgba(95, 199, 154, 0.08)"] { background: linear-gradient(${D(.07)}, transparent) !important; }

/* ── tables: a header plate under a nickel hairline; rows take a jade light from the left with a honey edge ── */
${t} table { font-feature-settings: 'tnum', 'lnum'; }
${t} .pmo-page table { background: rgba(5,13,10,.72); }
${t} table thead th { background: #0A120F !important; color: ${tt} !important; font-family: ${Y} !important; font-weight: 650 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .08em !important; box-shadow: inset 0 -1px 0 ${A(.34)} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${M(.055)} !important; transition: background-color .4s ${g} !important; }
${t} table tbody tr:hover > td { background-color: #0F1D17 !important; }
${t} table tbody tr > td:first-child { position: relative; }
${t} table tbody tr > td:first-child::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 420px; pointer-events: none; opacity: 0; transition: opacity .4s ${g};
  background: linear-gradient(90deg, ${p(.14)}, ${p(.04)} 45%, transparent), linear-gradient(${T}, ${T}) 0 0 / 2px 100% no-repeat; }
${t} table tbody tr:hover > td:first-child::after { opacity: 1; }
${t} table td[style*="monospace"], ${t} table td code, ${t} table td [style*="monospace"] { color: ${Q} !important; font-family: 'Geist Mono', monospace !important; }

/* ── charts: lines light up (opacity and a glow bloom, no draw-in), areas fade, a honey bead, a band of light ── */
${t} .recharts-cartesian-grid line { stroke: ${M(.05)} !important; stroke-dasharray: 2 6; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${tt} !important; font-variant-numeric: tabular-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 1.9px; stroke-linecap: round; stroke-linejoin: round; animation: onyxLine .9s ${g} both; }
@keyframes onyxLine { 0% { opacity: 0; filter: drop-shadow(0 0 0 ${p(0)}) } 60% { opacity: 1; filter: drop-shadow(0 0 9px ${p(.7)}) } 100% { opacity: 1; filter: none } }
${t} .recharts-area-area { animation: onyxFade 1.1s ${g} .2s both; }
@keyframes onyxFade { from { opacity: 0 } }
${t} #pmoActualFill stop:first-child { stop-opacity: .30; }
${t} #pmoActualFill stop:last-child { stop-opacity: 0; }
${t} .recharts-bar-rectangle { filter: drop-shadow(0 -1px 0 ${D(.7)}); }
${t} .recharts-bar-rectangle path { fill-opacity: .84; }
${t} .recharts-sector { stroke: ${C} !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${p(.05)} !important; stroke: ${p(.18)}; }
${t} .recharts-reference-line line { stroke: ${T} !important; stroke-dasharray: 4 4; stroke-opacity: .55; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: ${T} !important; stroke: #FFF4DC !important; animation: onyxBead 1.8s ${g} 1s both; }
@keyframes onyxBead { 0% { filter: drop-shadow(0 0 0 ${I(0)}) } 45% { filter: drop-shadow(0 0 10px ${I(.95)}) } 100% { filter: none } }
${t} .onyx-band-win { position: absolute; width: 150px; pointer-events: none; overflow: hidden; z-index: 1; opacity: 0; will-change: transform, opacity;
  -webkit-mask: linear-gradient(90deg, transparent, #000 40%, #000 60%, transparent); mask: linear-gradient(90deg, transparent, #000 40%, #000 60%, transparent);
  animation: onyxWin 16s ${g} 3s infinite; }
${t} .onyx-band-win > svg { position: absolute; left: 0; top: 0; overflow: visible; will-change: transform; animation: onyxWinIn 16s ${g} 3s infinite; }
@keyframes onyxWin { 0% { transform: translateX(-150px); opacity: 0 } 2% { opacity: 1 } 16% { opacity: 1 } 19% { transform: translateX(var(--w, 1000px)); opacity: 0 } 100% { transform: translateX(var(--w, 1000px)); opacity: 0 } }
@keyframes onyxWinIn { 0% { transform: translateX(150px) } 19% { transform: translateX(calc(-1 * var(--w, 1000px))) } 100% { transform: translateX(calc(-1 * var(--w, 1000px))) } }
${t} path.onyx-band { fill: none !important; stroke: #F1F7E6; stroke-width: 2.2px; stroke-linecap: round; pointer-events: none; }
${t} path.onyx-band.onyx-band-soft { stroke: ${U}; stroke-width: 9px; stroke-opacity: .22; }

/* person discs and the institutional navy leftovers: jade on deep green */
${t} div[style*="rgb(138, 88, 16))"], ${t} div[style*="rgb(10, 48, 96))"], ${t} div[style*="rgb(16, 96, 160))"] { background: linear-gradient(135deg, ${U}, ${u}) !important; color: ${z} !important; text-shadow: none !important; }
${t} button[style*="background: rgb(21, 34, 28)"][style*="color: rgb(255, 255, 255)"], ${t} button[style*="background: rgb(24, 80, 120)"] { background: ${u} !important; color: ${z} !important; box-shadow: none !important; }


/* ── legibility: every badge, dimmed control and loose label passes 4.5:1 against the pixels behind it ── */
/* unread counts: white on a deep garnet (the portal's rose is too light under white text) */
${t} span[style*="background: rgb(240, 106, 106)"][style*="color: rgb(255, 255, 255)"],
${t} [data-nav="upd"] > div ~ span[style*="min-width"] { background: ${$t} !important; color: #FFFFFF !important; box-shadow: 0 0 0 1px rgba(255,190,190,.22), 0 0 10px rgba(196,47,55,.45) !important; }
/* the Past Projects unread dot: solid honey; its pulse is a glow, never a fade of the figure */
${t} .past-dot { opacity: 1 !important; animation: onyxDot 2.6s ${g} infinite !important; background: ${T} !important; color: #1A1206 !important; }
@keyframes onyxDot { 0%, 100% { box-shadow: 0 0 0 0 ${I(0)}, 0 2px 6px -1px ${I(.5)} } 50% { box-shadow: 0 0 0 3px ${I(.18)}, 0 0 12px ${I(.6)} } }
${t}[data-calm] .past-dot { animation: none !important; }
/* row actions rest at a readable strength */
${t} div[style*="opacity: 0.4"]:has(> button[aria-label="Edit project"]) { opacity: .85 !important; }
/* the risk register's critical count: a brighter coral on the stone */
${t} [data-tour="risk-header"] span[style*="color: rgb(229, 72, 77)"] { color: #FF8F8F !important; }
${t} [data-tour="risk-header"] { text-shadow: 0 0 2px ${s}, 0 0 8px ${s}, 0 0 16px rgba(5,13,10,.9); }
/* Updates: the conversation list is a lit panel set into the stone */
${t} [data-tour="updates-list"] { background: linear-gradient(180deg, ${B(.03)}, transparent 30%), ${C} !important; box-shadow: inset -1px 0 0 ${A(.18)}, 18px 0 36px -26px rgba(0,0,0,.9) !important; }

/* ── reduced motion: the lit stone, still ── */
${t}[data-calm] [data-sidebar]::after { transition: none !important; animation: none !important; }
${t}[data-calm] #pmo-bottom-tabs::before, ${t}[data-calm] #pmo-bottom-tabs::after { animation: none !important; }
${t}[data-calm] .onyx-band-win { display: none; }
${t}[data-calm] .recharts-line-curve, ${t}[data-calm] .recharts-area-area, ${t}[data-calm] .recharts-area-dot circle { animation: none !important; }

/* ── phone: the top of the stacked header is a full-bleed stone stage with its seam at the centre ── */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding-top: 150px !important; padding-bottom: 22px !important; }
  ${t} [data-tour="hero"] .pmo-verdict { font-size: 27px !important; }
  ${t} [data-tour="page-title"] { font-size: 20px !important; }
}
`,live(b){Pt(b),zt(b,{see:s,tilt:!1,magnet:!1}),Xt(b,{PAGE:s})}},St}function Xt(N,{PAGE:t}){if(typeof document>"u")return;const s=document,$=s.documentElement,C=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,rt=()=>$.hasAttribute("data-calm")||!!N.calm,S=()=>performance.now(),it=S(),u=[0,0,0,0],a={cards:[],pads:[],side:u,mast:u,navr:u,acct:u,brand:u,hero:null,seamX:-1,freeTop:0,freeBot:0,st:new Map,lastF:-1,vals:null,lift:{el:null,a:0,rect:u,rec:null,keep:u},wave:{t0:-1e9,x:0,y:0},touch:{x:0,y:0,t:-1e9},vel:0,swell:0,cc:[.5,.5],ptr:[.5,.5],share:.35,shareT:.35,warmCss:-1,rowY:-1,moment:{state:"wait",t0:0,stopAt:0,from:0}},U="pmo-v2-moment-nero";let T=!1;try{T=!!sessionStorage.getItem(U)}catch{}(T||window.__PMO_SIM__)&&(a.moment.state="done");const gt=e=>{if(!e)return;let n=e.approvedShare!=null?+e.approvedShare:+e.total_projects>0?(+e.approved_count||0)/+e.total_projects:NaN;isFinite(n)&&(a.shareT=Math.max(0,Math.min(1,n))),rt()&&(a.share=a.shareT,Z())},$t=()=>Math.max(0,Math.min(1,a.share/.6)),Z=()=>{const e=$t();Math.abs(e-a.warmCss)>.02&&(a.warmCss=e,$.style.setProperty("--onyx-warm",e.toFixed(2)))};addEventListener("pmo:portfolio",e=>gt(e.detail)),window.__PMO_PORTFOLIO__&&gt(window.__PMO_PORTFOLIO__);try{const e=window.fetch;if(e&&!e.__onyx){const n=function(o){const r=e.apply(this,arguments);try{const c=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(c)&&r.then(f=>{try{f.clone().json().then(d=>gt(Array.isArray(d)?d[0]:d)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return r};n.__onyx=!0,window.fetch=n}}catch{}const Q=["rgb(13, 23, 19)","rgb(18, 30, 25)","rgb(21, 34, 28)","rgb(16, 27, 22)","rgb(10, 18, 15)"],tt='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"], [data-tour="updates-list"]';let st=new WeakMap;const bt=e=>{if(st.has(e))return st.get(e);let n=null;for(let o=e.parentElement;o&&o!==s.body;o=o.parentElement){const r=getComputedStyle(o).overflowY;if((r==="auto"||r==="scroll")&&o.scrollHeight>o.clientHeight+2){n=o;break}}return st.set(e,n),n},z=e=>e?a.st.has(e)?a.st.get(e):e.scrollTop:0,p=(e,n)=>{const o=bt(e),r=o?o.scrollTop:0;return o&&a.st.set(o,r),{el:e,x:n.left,y:n.top,w:n.width,h:n.height,sc:o,st0:r}},D=e=>{if(!e)return null;let n=1e9,o=1e9,r=-1e9,c=-1e9;const f=s.createTreeWalker(e,NodeFilter.SHOW_TEXT),d=s.createRange();let v;for(;v=f.nextNode();){if(!v.nodeValue.trim())continue;d.selectNodeContents(v);const k=d.getBoundingClientRect();k.width&&(n=Math.min(n,k.left),o=Math.min(o,k.top),r=Math.max(r,k.right),c=Math.max(c,k.bottom))}for(const k of e.querySelectorAll("svg, [class*='dot']")){const i=k.getBoundingClientRect();i.width&&i.width<40&&(n=Math.min(n,i.left),o=Math.min(o,i.top),c=Math.max(c,i.bottom))}return r>n?{left:n,top:o,width:r-n,height:c-o}:null},I=(e,n)=>{const o=[],r=s.createTreeWalker(e,NodeFilter.SHOW_TEXT),c=s.createRange();let f;for(;f=r.nextNode();){if(!f.nodeValue.trim())continue;c.selectNodeContents(f);const i=c.getBoundingClientRect();i.width&&o.push({l:i.left,t:i.top,r:i.right,b:i.bottom})}for(const i of e.querySelectorAll("button, svg, input")){const m=i.getBoundingClientRect();m.width&&m.width<400&&o.push({l:m.left,t:m.top,r:m.right,b:m.bottom})}const d=(i,m)=>Math.max(0,Math.max(i.l,m.l)-Math.min(i.r,m.r))+Math.max(0,Math.max(i.t,m.t)-Math.min(i.b,m.b))*1.6,v=(i,m)=>({l:Math.min(i.l,m.l),t:Math.min(i.t,m.t),r:Math.max(i.r,m.r),b:Math.max(i.b,m.b)});let k=!0;for(;k;){k=!1;for(let i=0;i<o.length&&!k;i++)for(let m=i+1;m<o.length;m++)if(d(o[i],o[m])<40){o[i]=v(o[i],o[m]),o.splice(m,1),k=!0;break}}for(;o.length>n;){let i=0,m=1,w=1e9;for(let x=0;x<o.length;x++)for(let F=x+1;F<o.length;F++){const _=d(o[x],o[F]);_<w&&(w=_,i=x,m=F)}o[i]=v(o[i],o[m]),o.splice(m,1)}return o.map(i=>({left:i.l,top:i.t,width:i.r-i.l,height:i.b-i.t}))};function A(){st=new WeakMap;const e=S();a.nScan=(a.nScan||0)+1,a.scanAt=e;const n=innerHeight,o=innerWidth,r=s.querySelector("[data-sidebar]");if(r){const l=r.getBoundingClientRect(),h=l.right>4&&l.left<o-4&&l.width>40;a.side=h?[l.left,l.top,l.width,l.height]:u;const E=r.querySelectorAll("[data-nav]"),P=r.querySelector("nav"),y=r.querySelector('[data-tour="account-tools"]'),L=r.querySelector('[data-tour="brand"]'),R=y&&y.getBoundingClientRect(),j=L&&L.getBoundingClientRect();let G=l.top;if(h&&E.length){const H=E[0].getBoundingClientRect(),K=E[E.length-1].getBoundingClientRect(),O=P?P.getBoundingClientRect():{top:H.top,bottom:K.bottom},ft=Math.max(O.top,H.top-8),At=Math.min(O.bottom,K.bottom+8);a.navr=[l.left,ft,l.width,Math.max(0,At-ft)],G=At}else a.navr=u;a.acct=h&&R&&R.height?[R.left,R.top,R.width,R.height]:u,a.brand=h&&j&&j.height?[j.left,j.top,j.width,j.height]:u;const q=a.acct[3]?a.acct[1]:l.bottom;a.freeTop=G,a.freeBot=q}else a.side=a.navr=a.acct=a.brand=u;const c=s.querySelector("[data-topbar]"),f=c&&c.getBoundingClientRect();a.mast=f&&f.height&&f.width>100?[f.left,f.top,f.width,f.height]:u,a.hero=null,a.pads=[],a.seamX=-1;const d=s.querySelector('[data-tour="hero"]'),v=s.querySelector('[data-tour="projects-hero"]'),k=s.querySelector('[data-tour="detail-hero"]'),i=d||v||k&&k.parentElement;if(i){const l=i.getBoundingClientRect();if(l.height&&l.bottom>-40&&l.top<n+40)if(a.hero=p(i,l),i===d){const h=d.querySelector(".pmo-verdict"),E=h&&h.closest('[data-tour="hero"] > div'),P=s.querySelector('[data-tour="hero-cpi-hint"]'),y=s.querySelector('[data-tour="hero-spi-hint"]'),L=s.querySelector('[data-tour="hero-total"]'),R=[E,P&&P.parentElement,y&&y.parentElement,L];if(l.width<720){const q=R.map(D).filter(Boolean);if(q.length){const H=Math.min(...q.map(O=>O.top)),K=Math.max(...q.map(O=>O.top+O.height));a.pads.push(p(d,{left:l.left+14,top:H,width:l.width-28,height:K-H}))}}else{const q=D(R[0]);q&&a.pads.push(p(R[0],q));const H=R.slice(1).map(D).filter(Boolean);if(H.length){const K=Math.min(...H.map(J=>J.left)),O=Math.min(...H.map(J=>J.top)),ft=Math.max(...H.map(J=>J.left+J.width)),At=Math.max(...H.map(J=>J.top+J.height));a.pads.push(p(R[3]||R[1],{left:K,top:O,width:ft-K,height:At-O}))}}const j=d.querySelector(':scope > div[style*="width: 1px"]'),G=j&&j.getBoundingClientRect();G&&G.height>10&&l.width>720?a.seamX=G.left+G.width/2:l.width>720&&a.pads.length>1?a.seamX=(a.pads[0].x+a.pads[0].w+a.pads[1].x)/2:a.seamX=l.left+l.width/2}else{for(const y of I(i,4))a.pads.push(p(i,y));const h=a.pads.map(y=>[y.x,y.x+y.w]).sort((y,L)=>y[0]-L[0]);let E=-1,P=l.left+l.width*.62;for(let y=0;y+1<h.length;y++){const L=h[y+1][0]-h[y][1];L>E&&(E=L,P=(h[y][1]+h[y+1][0])/2)}h.length&&l.right-h[h.length-1][1]>E&&(P=(h[h.length-1][1]+l.right)/2),a.seamX=P}}const m=new Set(s.querySelectorAll(tt)),w=s.querySelector(".pmo-page");if(w)for(const l of w.querySelectorAll("div")){const h=l.style.background||l.style.backgroundColor;h&&Q.some(E=>h.indexOf(E)>=0)&&m.add(l)}const x=s.querySelector('[data-tour="detail-hero"]');x&&x.parentElement&&m.add(x.parentElement);const F=[];for(const l of m){if(l.closest('[role="tooltip"], [role="dialog"], [data-sidebar], #pmo-bottom-tabs, [data-tour="hero"]')||l.matches("table, .pmo-scroll")||l.querySelector("table")&&!l.querySelector(".recharts-wrapper")||a.hero&&(l===a.hero.el||a.hero.el.contains(l)))continue;const h=l.getBoundingClientRect();h.width<70||h.height<34||h.bottom<-n*.6||h.top>n*1.6||h.right<0||h.left>o||F.push(p(l,h))}const _=F.filter(l=>!F.some(h=>h!==l&&h.el.contains(l.el)));_.sort((l,h)=>B(l)-B(h)),a.cards=_.slice(0,wt),a.lift.el&&(a.lift.rec=a.cards.find(l=>l.el===a.lift.el)||null),xt(),a.onScan&&a.onScan(),a.scanMs=(a.scanMs||0)+S()-e}const B=e=>{const n=e.y,o=e.h,r=innerHeight;return n+o<0?-(n+o):n>r?n-r:0};let M=0,X=0;const W=(e=200)=>{M&&e>60||(clearTimeout(M),M=setTimeout(()=>{M=0,X||(X=requestAnimationFrame(()=>{X=0,A()}))},e))};let et=null;const dt=new Set;function xt(){if(!("ResizeObserver"in window))return;et||(et=new ResizeObserver(()=>W(120)));const e=new Set(a.cards.map(o=>o.el));a.hero&&e.add(a.hero.el);const n=s.querySelector("[data-sidebar]");n&&e.add(n);for(const o of dt)e.has(o)||(et.unobserve(o),dt.delete(o));for(const o of e)dt.has(o)||(et.observe(o),dt.add(o))}new MutationObserver(e=>{for(const n of e){for(const o of n.addedNodes)if(o.nodeType===1){W(160);return}for(const o of n.removedNodes)if(o.nodeType===1){W(160);return}}}).observe(s.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>W(150),{passive:!0});let Y=0;s.addEventListener("scroll",e=>{const n=e.target,o=n&&n.nodeType===1?n:null;if(!o)return;const r=a.st.has(o)?a.st.get(o):o.scrollTop,c=o.scrollTop;a.st.set(o,c),a.vel=Math.min(1,a.vel+Math.abs(c-r)/900),S()-Y>700&&(Y=S(),W(260))},{passive:!0,capture:!0});let ct=0,pt="";const at=()=>{if(S()-ct<500)return;ct=S();const e=s.querySelector('[data-sidebar] [data-nav][aria-current="page"]'),n=s.querySelector("[data-sidebar]"),o=e?e.getBoundingClientRect():null,r=n?n.getBoundingClientRect():null;a.wave={t0:S(),x:r&&r.width>40?r.right:0,y:o&&o.height?o.top+o.height*.5:innerHeight*.3},W(60),setTimeout(()=>W(0),1150)};new MutationObserver(e=>{for(const n of e){if(n.attributeName==="aria-current"&&n.target.getAttribute&&n.target.getAttribute("aria-current")==="page"){at();break}if(n.attributeName==="data-enter-kind"&&$.getAttribute("data-enter-kind")==="page"){at();break}}}).observe(s.documentElement,{attributes:!0,subtree:!0,attributeFilter:["aria-current","data-enter-kind"]}),setInterval(()=>{const e=s.querySelector('[data-nav][aria-current="page"]'),n=e?e.getAttribute("data-nav"):"";n!==pt&&(pt&&at(),pt=n)},250);const ht='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';if(new MutationObserver(()=>{const e=s.querySelector("[data-spot]"),n=e&&e.matches(ht)?e:null;n!==a.lift.el&&!C&&(a.lift.el=n,a.lift.rec=n&&a.cards.find(o=>o.el===n)||null)}).observe(s.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),C){let e=0;addEventListener("touchstart",o=>{const r=o.touches[0];if(!r)return;a.touch={x:r.clientX,y:r.clientY,t:S()};const c=o.target&&o.target.closest&&o.target.closest(ht);clearTimeout(e),c&&(e=setTimeout(()=>{a.lift.el=c,a.lift.rec=a.cards.find(f=>f.el===c)||null},450))},{passive:!0});const n=()=>{clearTimeout(e),a.lift.el=null,a.lift.rec=null};addEventListener("touchend",n,{passive:!0}),addEventListener("touchcancel",n,{passive:!0})}else{addEventListener("pointermove",n=>{n.pointerType!=="touch"&&(a.ptr=[n.clientX/innerWidth,n.clientY/innerHeight])},{passive:!0});let e=null;s.addEventListener("pointerover",n=>{const o=n.target&&n.target.closest&&n.target.closest("[data-sidebar] [data-nav]"),r=o&&o.closest("[data-sidebar]");if(o&&r){const c=o.getBoundingClientRect(),f=r.getBoundingClientRect();r.style.setProperty("--onyx-ry",Math.round(c.top-f.top+c.height/2)+"px"),r.setAttribute("data-onyx-row",""),e=r}else e&&!(n.target&&n.target.closest&&n.target.closest("[data-sidebar]"))&&(e.removeAttribute("data-onyx-row"),e=null)},{passive:!0})}const vt=()=>{const e=s.querySelector("[data-sidebar]"),n=e&&e.querySelector('[data-nav][aria-current="page"]');if(e&&n&&!e.hasAttribute("data-onyx-row")){const o=n.getBoundingClientRect(),r=e.getBoundingClientRect();e.style.setProperty("--onyx-ry",Math.round(o.top-r.top+o.height/2)+"px")}};setInterval(()=>{s.hidden||vt()},1500);let yt=null,b=null,mt=null;const Mt=()=>{const e=s.querySelector('[data-tour="tab-strip"]');let n=e&&e.lastElementChild;if(n&&n.classList.contains("onyx-ghost")||n===yt||(yt=n,b&&b.disconnect(),mt=n?n.style.left:null,!n))return;b=new MutationObserver(()=>{const r=n.style.left,c=o;if(o=n.style.width,r===mt)return;const f=mt;if(mt=r,rt()||!f||!n.animate)return;const d=s.createElement("div");d.className="onyx-ghost",d.style.left=f,d.style.width=c||n.style.width,e.insertBefore(d,n),d.animate([{opacity:1},{opacity:0}],{duration:300,easing:"cubic-bezier(.45,0,.55,1)"}).onfinish=()=>d.remove(),n.animate([{opacity:0,filter:"brightness(2.4) blur(1px)"},{opacity:1,filter:"brightness(1.6)",offset:.6},{opacity:1,filter:"none"}],{duration:500,easing:"cubic-bezier(.45,0,.55,1)"})});let o=n.style.width;b.observe(n,{attributes:!0,attributeFilter:["style"]})};setInterval(()=>{s.hidden||Mt()},700);const kt=()=>{const e=a.moment;e.state==="run"&&(e.state="stop",e.stopAt=S(),e.from=nt())};for(const e of["pointerdown","keydown","wheel","touchstart"])addEventListener(e,kt,{passive:!0});const ot=e=>e<=0?0:e>=1?1:.5-.5*Math.cos(Math.PI*e),nt=()=>{const e=a.moment;return e.state==="run"?Math.min(1,(S()-e.t0)/3e3):e.state==="stop"?Math.min(1,e.from+(1-e.from)*(S()-e.stopAt)/300):e.state==="done"?1:0},Ct=()=>{const e=a.moment;if(e.state!=="done"){e.state="done";try{sessionStorage.setItem(U,"1")}catch{}setTimeout(()=>$.removeAttribute("data-onyx-sweep"),900)}},lt=e=>e&&e.el.isConnected?[e.x,e.y-(z(e.sc)-e.st0),e.w,e.h]:u;let Rt=S();function ut(){const e=S();if(e===a.lastF)return a.vals;const n=Math.min(.1,(e-Rt)/1e3);Rt=e,a.lastF=e;const o=rt(),r=o?0:(e-it)/1e3;a.scanAt==null&&A();const c=lt(a.hero),f=!!(a.hero&&a.hero.el.matches('[data-tour="hero"]')),d=a.moment;d.state==="wait"&&(o?d.state="done":$.getAttribute("data-living-app")==="gl"&&f&&c[2]>1&&c[1]<innerHeight&&c[1]+c[3]>0&&(d.state="run",d.t0=e));const v=nt();(d.state==="run"||d.state==="stop")&&v>=1&&Ct(),d.state==="run"&&!d.swept&&e-d.t0>2050&&(d.swept=!0,$.setAttribute("data-onyx-sweep",""),$.setAttribute("data-onyx-flash",""),setTimeout(()=>$.removeAttribute("data-onyx-flash"),800));const k=d.state==="wait"?f?0:1:d.state==="done"?1:ot(Math.min(1,v/.667)),i=d.state==="done"?9:v*3-2.05,m=Math.exp(-i*i/.09);a.share+=(a.shareT-a.share)*(o?1:1-Math.exp(-n/1.3)),Z();const w=a.lift,x=w.el&&!o?1:0;w.p=Math.max(0,Math.min(1,(w.p||0)+(x?n:-n)/.6)),w.a=ot(w.p),w.el&&w.rec?w.keep=lt(w.rec):!w.el&&w.a===0&&(w.keep=u);const F=[r/120%1,r/86%1,r/37%1],_=innerWidth,l=innerHeight;let h=_*(.58+.26*Math.sin(F[0]*6.2832)),E=l*(.42+.26*Math.sin(F[1]*6.2832+1));o&&(h=a.seamX>0?a.seamX:_*.55,E=c[2]>1?c[1]+c[3]*.6:l*.25);const P=o?.75:.72+(C?.14:.2)*Math.sin(r*.26),y=a.wave,L=(e-y.t0)/1e3,R=o||L>1.6?0:Math.pow(1-L/1.6,1.5),j=o?0:Math.max(0,1-(e-a.touch.t)/600);a.vel*=Math.exp(-n/.5),a.swell+=(Math.min(1,a.vel*3)-a.swell)*(1-Math.exp(-n/1.2));const G=o?1:1-Math.exp(-n/.45);a.cc[0]+=((o?.12:a.ptr[0])-a.cc[0])*G,a.cc[1]+=((o?.35:a.ptr[1])-a.cc[1])*G;const q=a.side,H=q[2]>1?a.freeBot>a.freeTop+40?a.freeTop+(a.freeBot-a.freeTop)*.7:q[1]+q[3]*.8:-1e4,K=a.hero&&a.seamX>0?a.seamX-(a.hero?(z(a.hero.sc)-a.hero.st0)*0:0):_*.6,O=q[2]>1?(q[0]+q[2]+_)/2:_/2,ft=c[2]>1?c[1]+c[3]*.5:l*.3;return a.vals={ph:F,hero:c,lt:[h,E,P,o?0:a.swell],tp:[a.touch.x,a.touch.y,j,-1],sw:[y.x,y.y,Math.max(0,L),R],m:[k,w.a,$t(),m],seam:[K,H,O,ft],cc:a.cc.slice(),lift:w.keep},a.vals}const V=e=>()=>ut()[e],_t={u_base:Nt(t),u_ph:V("ph"),u_side:()=>(ut(),a.side),u_navr:()=>a.navr,u_acct:()=>a.acct,u_brand:()=>a.brand,u_mast:()=>a.mast,u_hero:V("hero"),u_lift:V("lift"),u_m:V("m"),u_sw:V("sw"),u_lt:V("lt"),u_tp:V("tp"),u_seam:V("seam"),u_cc:V("cc"),u_crisp:()=>a.hero&&a.hero.w>720&&a.hero.el.matches('[data-tour="hero"]')?1:0};for(let e=0;e<wt;e++)_t["u_c"+e]=()=>(ut(),lt(a.cards[e]));for(let e=0;e<Ft;e++)_t["u_p"+e]=()=>(ut(),lt(a.pads[e]));try{window.__pmoOnyx={vals:()=>({...ut(),side:a.side,navr:a.navr,cards:a.cards.map(lt),pads:a.pads.map(lt),moment:a.moment.state,share:a.share,nScan:a.nScan,scanMs:Math.round(a.scanMs)})}}catch{}const Dt=e=>{const n=$.getAttribute("data-living-"+e);return n==="gl"||n==="still"},Tt=qt({where:"app",fragment:Et(C,"app"),uniforms:{..._t,u_org:()=>[0,0,innerWidth,innerHeight],u_skip:()=>Dt("hero")?1:0,u_skipS:0},still:14,fallback:t,scale:C?.4:.5,budget:C?16e4:9e5});if(qt({where:"hero",fragment:Et(C,"hero"),uniforms:{..._t,u_org:()=>{const e=ut().hero;return[e[0]+1,e[1]+1,innerWidth,innerHeight]},u_skip:0,u_skipS:0},still:14,scale:"device"}),W(50),a.onScan=()=>{if(!C||!Tt)return;const e=a.side[2]>1;e!==a.drawer&&(a.drawer=e,e?Tt.pause():Tt.resume())},setInterval(()=>{if(s.hidden||!a.vals)return;const e=a.vals.lt,n=innerWidth;for(const o of a.cards){const r=lt(o),c=r[0]+r[2]/2,f=r[1]+r[3]/2,d=Math.hypot(c-e[0],f-e[1])/n;let v=Math.max(0,Math.min(1,1.1-d*1.7));v=Math.round((.08+.16*v*v)*25)/25;const i=o.el===a.lift.el?"rgba(168,226,196,.55)":`rgba(143,209,174,${v.toFixed(2)})`;o.edge!==i&&(o.edge=i,o.el.style.setProperty("--edge",i))}},500),!C){let e=0;const n="http://www.w3.org/2000/svg",o=()=>{e=0;for(const x of s.querySelectorAll(".onyx-band-win"))(!x.__src||!x.__src.isConnected)&&x.remove();const r=s.querySelector(".recharts-area-curve, .recharts-line-curve"),c=r&&r.ownerSVGElement,f=c&&c.parentElement;if(!r||!r.getAttribute("d")||!f)return;let d=f.querySelector(":scope > .onyx-band-win");if(!d){d=s.createElement("div"),d.className="onyx-band-win",d.setAttribute("aria-hidden","true");const x=s.createElementNS(n,"svg");x.setAttribute("class","onyx-band-layer");const F=s.createElementNS(n,"g");x.appendChild(F);for(const _ of["onyx-band onyx-band-soft","onyx-band"]){const l=s.createElementNS(n,"path");l.setAttribute("class",_),F.appendChild(l)}d.appendChild(x),f.appendChild(d)}d.__src=r;const v=d.firstChild,k=+(c.getAttribute("width")||c.clientWidth),i=+(c.getAttribute("height")||c.clientHeight),m=c.getAttribute("viewBox");v.setAttribute("width",k),v.setAttribute("height",i),m?v.setAttribute("viewBox",m):v.removeAttribute("viewBox"),d.style.left=c.offsetLeft+"px",d.style.top=c.offsetTop+"px",d.style.height=i+"px",d.style.setProperty("--w",k+"px");try{const x=r.getCTM(),F=c.getCTM(),_=F&&x?F.inverse().multiply(x):null;_&&v.firstChild.setAttribute("transform",`matrix(${_.a} ${_.b} ${_.c} ${_.d} ${_.e} ${_.f})`)}catch{}const w=r.getAttribute("d");for(const x of v.querySelectorAll("path"))x.getAttribute("d")!==w&&x.setAttribute("d",w)};new MutationObserver(()=>{e||(e=setTimeout(o,900))}).observe(s.body,{childList:!0,subtree:!0})}}export{Qt as __onyx,te as default};
