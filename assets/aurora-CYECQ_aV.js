import{a as Lt,c as Pt,l as Ct,e as Tt,G as Bt,r as rt,b as Rt}from"./kit2-CqjuCb-O.js";import{ad as Ht,ae as xt}from"./index-DD9DSpPw.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const it=12,gt=4,z="cubic-bezier(.37,0,.63,1)",pt="cubic-bezier(.3,1.18,.52,1)",Ot=Array.from({length:it},(u,t)=>`CARD(u_c${t})`).join(" "),It=Array.from({length:gt},(u,t)=>`PAD(u_p${t})`).join(" "),wt=u=>(u?`#define PHONE 1
`:"")+Bt+`
uniform vec3 u_base; uniform vec3 u_cA; uniform vec3 u_cP; uniform vec3 u_cS; uniform vec3 u_cR;
uniform vec4 u_org; uniform float u_skip;
uniform vec3 u_off; uniform float u_warm; uniform float u_lite;
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_acct; uniform vec4 u_brand; uniform vec4 u_hero; uniform vec4 u_zone;
${Array.from({length:it},(t,h)=>`uniform vec4 u_c${h};`).join("")}
${Array.from({length:gt},(t,h)=>`uniform vec4 u_p${h};`).join("")}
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
  ${Ot}
  ${It}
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
}`,Kt={LUMEN:wt,N_CARDS:it,N_PADS:gt};let ht=null;function Yt(){if(ht)return ht;const u="aurora",t=`html[data-theme="${u}"]`,h="#EDEEF2",x="#F3F4F7",y="#FFFFFF",k="#F3F4F8",c="#17181D",_="#2A2C33",g="#E9BF97",S="#9AA7D3",b="#CBB6D2",L="#9A5A24",f="#111318",A="#2B2F3A",e="#4B5060",I="#565B6B",w=$=>`rgba(17,19,24,${$})`,n=$=>`rgba(255,255,255,${$})`,bt=[["37, 211, 102","#0B7A3B"],["242, 169, 59","#8A520C"],["232, 166, 60","#8A5405"],["216, 176, 74","#735405"],["217, 138, 43","#8A520C"],["34, 196, 168","#08705F"],["74, 155, 224","#1F5FA0"],["229, 72, 77","#A8222B"],["14, 143, 110","#0A7459"],["185, 116, 10","#875205"],["255, 107, 107","#B42328"],["240, 106, 106","#B42328"],["178, 106, 16","#8F5408"],["196, 122, 61","#8F5220"]],et=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,Z=`${t}[data-living-hero="gl"], ${t}[data-living-hero="still"], ${t}[data-living-hero="paused"]`,K=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi] > div`,nt=`${t} [data-lm-slab]`,j=`${t} div:has(> [data-tour="detail-hero"])`,st=($,E)=>$.split(", ").map(Y=>Y+E).join(", "),C="'Sora','Inter Tight',system-ui,sans-serif",T="'Inter Tight','Inter',system-ui,sans-serif",q="rgba(64,74,120,.20)",G=`inset 0 1px 0 ${n(.95)}, inset -1px -1px 0 ${n(.55)}, inset 0 0 0 1px var(--edge, ${n(.45)})`,U=`${G}, 0 1px 1px rgba(52,60,100,.06), 0 18px 36px -22px ${q}`;return ht={key:u,name:"Lumen",mode:"light",group:"2.0",blurb:"A beam of white light enters a glass prism in the header and fans into a slow, living spectrum. Every card is a glass slab bending the flowing light, which warms as more of the released budget is paid out.",swatch:{side:"#F3F4F7",page:h,hero:"#FFFFFF",accent:L,line:S},fonts:[xt("Sora","v2/aurora-sora.woff2","100 800"),xt("Inter Tight","v2/inter-tight.woff2","100 900"),xt("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:C,body:T,mono:"'JetBrains Mono','Geist Mono',monospace"},type:{display:{fontWeight:600,letterSpacing:"-0.025em"},h1:{fontWeight:600,letterSpacing:"-0.02em"},h2:{fontWeight:600,letterSpacing:"-0.02em"},h3:{fontFamily:T,fontWeight:650},metricXL:{fontFamily:T,fontWeight:620,letterSpacing:"-0.025em",fontVariantNumeric:"tabular-nums lining-nums"},metric:{fontFamily:T,fontWeight:620,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},metricSm:{fontFamily:T,fontWeight:620,fontVariantNumeric:"tabular-nums lining-nums"},label:{fontFamily:T,fontWeight:600,fontSize:10.5,letterSpacing:"0.06em"},mono:{fontFeatureSettings:"'zero' 1"}},r:{sm:8,md:12,lg:18,xl:24},brand:{blue:c,blueBright:_,gold:L,goldDeep:"#7E4718",goldText:"#8A5A08",blueText:"#2459C9"},data:{positive:"#127A55",info:"#2459C9",warning:"#8A5A08",danger:"#B8322E",neutral:"#5A5F6E",violet:"#6447C9",cyan:"#0D6E7E"},dataText:{positive:"#0C5F42"},tokens:{page:h,pageAlt:h,surface:y,surfaceRaised:y,surfaceHi:k,surfaceFloat:y,surfaceOver:y,glass:y,sidebar:x,sidebarFg:f,sidebarFgSoft:e,sidebarFgOn:f,sidebarName:f,sidebarBorder:w(.07),sidebarHover:n(.6),sidebarLogoFilter:"none",header:"rgba(237,238,242,0.80)",border:w(.08),borderStrong:w(.14),borderAccent:w(.24),text:f,textSoft:A,muted:e,dim:I,onAccent:"#FFFFFF",inputBg:"#FFFFFF",inputBorder:w(.12),inputFocus:"#2459C9",rowAlt:"transparent",rowHover:"rgba(154,167,211,.10)",rowActive:"rgba(154,167,211,.16)",shadowSm:"0 1px 2px rgba(52,60,100,.08)",shadow:U,shadowLg:`${G}, 0 30px 60px -28px rgba(64,74,120,.32)`,glowSoft:$=>`0 0 0 1px ${$}2E, 0 10px 26px -12px ${$}55`,glowRingHover:$=>`0 0 0 1px ${$}55, 0 14px 30px -12px ${$}55`,wash:"14",washStrong:"24",badge:"1C",ring:"4D",glow:"38",goldText:"#8A5A08",cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"rgba(255,255,255,0.55)",heroBorder:n(.9),heroFg:f,heroFgSoft:A,heroFgMuted:e,heroFgDim:I,heroDivider:w(.1),heroAccent:"#17181D",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:c,blueBright:_,gold:L},css:Pt(u,{tip:y,navActive:n(.9),navShadow:`inset 0 1px 0 #FFFFFF, 0 1px 2px rgba(52,60,100,.10), 0 8px 18px -10px ${q}, 0 0 0 1px ${w(.05)}`,navOn:f,rail:`linear-gradient(180deg, ${g}, ${b} 45%, ${S})`,railGlow:"0 0 10px rgba(203,182,210,.7)",tile:"transparent",icon:c,hoverIcon:c,hoverTile:"transparent",tabOn:c,tabArt:""})+Ct(u,{see:{shell:"transparent",page:"rgba(237,238,242,.30)"},tilt:!1})+Tt(u,{rise:6,ms:640,step:40,ease:z})+`
${t} body { background: ${h} !important; }
${t} .pmo-grid { display: none !important; }
${t} ::selection { background: rgba(154,167,211,.45); color: ${f}; }
${t} { --edge: ${n(.45)}; --warm: .5; }
${t} body > canvas { animation: lmIn .6s ${z} both; }
${t} .pmo-scan > canvas { animation: lmIn .6s ${z} both; }
@keyframes lmIn { from { opacity: 0 } }

/* ── the canvas draws the sidebar glass and the header while it is live ── */
${et} [data-sidebar] { background: transparent !important; }
@media (max-width: 719px) { ${et} [data-sidebar] { background: ${x} !important; } }
${t} [data-tour="hero"] { transition: background-color .6s ${z}; }
${et} [data-tour="hero"] { background: rgba(255,255,255,.18) !important; }
${Z} { --lm-hero: 1; }
${t}[data-living-hero="gl"] [data-tour="hero"], ${t}[data-living-hero="still"] [data-tour="hero"], ${t}[data-living-hero="paused"] [data-tour="hero"] { background: transparent !important; }

/* ── sidebar: frosted pearl glass with a thick refracting right edge ── */
${t} [data-sidebar] { border-right: none !important; box-shadow: 1px 0 0 ${n(.9)}, 10px 0 30px -18px ${q} !important; }
${t} [data-sidebar]::before { background: linear-gradient(90deg, transparent calc(100% - 1px), ${n(.95)}); }
${t} [data-sidebar] [data-nav] { position: relative; transition: background-size .45s ${z}, color .24s ${z} !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]) { background: linear-gradient(90deg, ${n(.92)}, ${n(.55)} 70%, ${n(0)}) 0 0 / 0% 100% no-repeat !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background-size: 100% 100% !important; }
${t} [data-sidebar] [data-nav] > div { transition: transform .5s ${pt}; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { transform: translateX(2px); }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 10px !important; bottom: 10px !important; border-radius: 0 3px 3px 0 !important; }
${t} [data-sidebar] [data-nav] svg { color: ${e}; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: #FFFFFF !important; border-color: ${w(.1)} !important; color: ${A} !important; box-shadow: 0 2px 8px -2px ${q} !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: linear-gradient(135deg, ${g}, ${b} 50%, ${S}) !important; color: ${f} !important; box-shadow: 0 0 0 2px #FFFFFF, 0 6px 14px -6px ${q} !important; font-family: ${C} !important; }
${t} [data-role-label] { color: ${A} !important; background: ${n(.8)} !important; box-shadow: inset 0 0 0 1px ${w(.08)}; }
${t} [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: linear-gradient(90deg, ${g}, ${S}) !important; }
${t} [data-tour="account-tools"] > div { background-color: ${n(.55)}; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"] { opacity: 1 !important; color: ${e} !important; }

/* ── phone tab bar: a thick glass bar over its own flowing light (CSS only) ── */
${t} #pmo-bottom-tabs { background: transparent !important; border-top: none !important; box-shadow: 0 -10px 30px -18px ${q} !important; }
${t} #pmo-bottom-tabs::before { inset: -40%; background:
  radial-gradient(38% 60% at 22% 40%, rgba(233,191,151,calc(.35 + var(--warm) * .5)), transparent 70%),
  radial-gradient(40% 70% at 70% 55%, rgba(154,167,211,calc(.85 - var(--warm) * .45)), transparent 70%),
  radial-gradient(36% 60% at 48% 30%, rgba(157,203,191,.7), transparent 72%),
  radial-gradient(30% 50% at 90% 30%, rgba(203,182,210,calc(.3 + var(--warm) * .5)), transparent 72%), ${h};
  animation: lmTabFlow 24s ${z} infinite alternate; will-change: transform; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: linear-gradient(180deg, ${n(.62)}, ${n(.5)}); box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${n(.5)}, inset 0 6px 10px -8px ${n(1)}; }
@keyframes lmTabFlow { 0% { transform: translate3d(-8%, 0, 0) } 50% { transform: translate3d(4%, -6%, 0) } 100% { transform: translate3d(9%, 3%, 0) } }
${t} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${n(.9)}, transparent 75%) !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 4px !important; height: 4px !important; background: ${c} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs button { color: ${e} !important; }
${t} #pmo-bottom-tabs button.pmo-hot { color: ${c} !important; }
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(40,42,60,.32) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: pearl glass, one specular hairline ── */
${t} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, ${n(1)}, ${n(.6)} 40%, ${w(.06)}); }
${t} [data-tour="page-title"] { font-family: ${C} !important; font-weight: 600 !important; letter-spacing: -0.025em !important; }
${t} [data-pt="toolbar"] { background: rgba(237,238,242,.9) !important; }

/* ── the dashboard header: the thickest slab ── */
${t} [data-tour="hero"] { border-color: ${n(.95)} !important; box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${n(.6)}, 0 2px 2px rgba(52,60,100,.05), 0 30px 60px -32px rgba(64,74,120,.38) !important; }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] .pmo-verdict { font-family: ${C} !important; font-weight: 600 !important; letter-spacing: -0.025em; }
@media (min-width: 900px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 34px !important; } }
${t} .pmo-verdict::before { animation: none; opacity: .16; transform: none; }
${t} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.4s ease-in-out infinite; }
${t} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
/* the climax of the Pour: one 400 ms coloured light sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${t}[data-lm-sweep] [data-tour="hero-total"] > div:nth-child(2), ${t}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${t}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: ${f}; background: linear-gradient(100deg, var(--c) 0 38%, #4A57B0 45%, #A8622A 50%, #7A4E6A 55%, var(--c) 62% 100%) 120% 0 / 300% 100% no-repeat, var(--c); -webkit-background-clip: text; background-clip: text; }
${t}[data-lm-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: lmSweep .4s linear both; }
${t}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { color: transparent !important; animation: lmSweep .4s linear .12s both; }
${t}[data-lm-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { color: transparent !important; animation: lmSweep .4s linear .24s both; }
${t}[data-lm-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${e}; }
@keyframes lmSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── slabs: a translucent rim (the canvas bends the light inside it) around a frosted interior plate ── */
${K}, ${nt}, ${t} [data-tour="projects-hero"], ${j} {
  background: ${n(.2)} !important; border-color: transparent !important; isolation: isolate;
  box-shadow: ${U} !important; }
${t} [data-lm-pos] { position: relative; }
${st(K,"::before")}, ${nt}::before, ${t} [data-tour="projects-hero"]::before, ${j}::before {
  content: ""; position: absolute; inset: 6px; border-radius: 12px; z-index: -1; pointer-events: none; opacity: 1 !important; transform: none;
  background: ${n(.88)} !important; box-shadow: 0 0 0 .5px ${w(.05)}, 0 1px 3px rgba(52,60,100,.12), inset 0 1px 0 #FFFFFF; transition: none; }
${t} [data-lm-slab="t"]::before { background: ${n(.92)} !important; }
${t} [data-lm-slab][data-lm-tight]::before { inset: 3px; border-radius: 12px; }
${t} [data-tour="projects-hero"]::before { background: ${n(.8)} !important; }
${t} [data-tour="projects-hero"] > * { position: relative; }
${j} > *:not(.pmo-drift) { position: relative; }
/* KPI and health cards: a field-tinted top hairline, a specular layer that tilts (the plate and figures stay flat),
   and a soft white bloom that follows the pointer inside the rim only */
${K} { transition: box-shadow .5s ${z} !important; transform: none !important; }
${t} [data-tour="kpi-strip"] > div > div > div[style*="height: 2px"][style*="top: 0px"], ${t} [data-kpi] > div > div[style*="height: 2px"][style*="top: 0px"] {
  left: 18px !important; right: 18px !important; top: 4px !important; border-radius: 2px; opacity: .9 !important; }
${st(K,"::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1; padding: 6px;
  background:
    radial-gradient(140px circle at var(--spot-x, 50%) var(--spot-y, 0%), ${n(.95)}, ${n(0)} 70%),
    linear-gradient(125deg, ${n(0)} 30%, ${n(.75)} 46%, ${n(0)} 60%) calc(60% - var(--spot-x, 80px) * .4) 0 / 240% 100% no-repeat;
  -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  opacity: 0; transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: opacity .45s ${z}; }
${t} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${t} [data-tour="health-cards"] > div > div[data-spot]::after, ${t} [data-kpi] > div[data-spot]::after { opacity: 1; }
${t} [data-kpi] > div[data-spot], ${t} [data-tour="kpi-strip"] > div > div[data-spot] { box-shadow: ${G}, 0 2px 3px rgba(52,60,100,.06), 0 28px 44px -24px rgba(64,74,120,.34) !important; }
${t} .pmo-near > .pmo-cursor-light, ${t} .pmo-near > .pmo-sheen { display: none !important; }
${t} .pmo-near div[title][style*="line-clamp"] { letter-spacing: .05em !important; }
${t} .pmo-near[style*="0px 0px 0px 4px"] { box-shadow: ${G}, 0 0 0 2px ${c}, 0 20px 36px -22px ${q} !important; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 14px; right: 14px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: #FFFFFF !important; border-color: ${w(.1)} !important; z-index: 2; }
  /* KPI labels keep the card's full width: the icon floats in the top-right corner and the pencil takes its place on
     hover; the label may use a third line, so no word is ever cut */
  ${t} [data-kpi] .pmo-near > div:has(> div > div[title]) { position: relative; padding-right: 28px; }
  ${t} [data-kpi] .pmo-near > div:has(> div > div[title]) > div > div:first-child:not([title]) { position: absolute; right: 0; top: -3px; width: 24px !important; height: 24px !important; }
  ${t} [data-kpi] .pmo-near > div:has(> div > div[title]) > button[aria-label^="Edit "] { top: -4px; right: -2px; width: 28px !important; height: 28px !important; }
  ${t} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .03em !important; -webkit-line-clamp: 3 !important; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* the dashboard gaps widen so the light shows between the slabs */
/* (narrower windows keep a 12 px gap so no figure is ever cut: a card is never narrower than 140 px) */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 12px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${t} .raci-card { background: ${n(.9)} !important; }
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: #FFFFFF !important; border: 1px solid ${w(.08)} !important; box-shadow: inset 0 1px 0 #FFFFFF, 0 0 0 .5px ${n(1)}, 0 24px 48px -20px rgba(52,60,100,.35) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} button { transition: scale .35s ${pt}, background-color .2s, color .2s, box-shadow .3s !important; }
${t} button:active { scale: .975; }
${t}[data-calm] button:active { scale: none; }
/* loose text in the gutters sits on a feathered scrim plate */
${t} [data-tour="tab-strip"] { background: radial-gradient(130% 160% at 35% 50%, rgba(237,238,242,.84) 55%, rgba(237,238,242,.55) 80%, transparent); border-radius: 14px; border-bottom-color: ${w(.06)} !important; isolation: isolate; }
${t} .pmo-page h2, ${t} .pmo-page h3 { text-shadow: 0 0 12px rgba(237,238,242,.95), 0 0 2px rgba(237,238,242,.9); }

/* ── tab strip: the indicator is a small glass capsule that slides on a spring ── */
${t} [data-tour="tab-strip"] > div:last-child { top: 5px !important; bottom: 5px !important; height: auto !important; z-index: -1; border-radius: 12px !important;
  background: linear-gradient(180deg, ${n(.98)}, ${n(.86)}) !important;
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 ${n(.6)}, 0 0 0 1px ${n(.9)}, 0 0 0 2px rgba(154,167,211,.22), 0 8px 16px -8px ${q} !important;
  transition: left .62s ${pt}, width .62s ${pt} !important; }
${t} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; transition: color .3s ${z} !important; }

/* ── projects register: a header plate, and a band of light that flows across the row under the pointer ── */
${t} table { font-feature-settings: 'tnum', 'lnum'; }
${t} .pmo-page table { background-color: ${n(.95)}; }
${t} table thead th { background: ${k} !important; color: ${e} !important; font-family: ${T} !important; font-weight: 600 !important;
  font-size: 10.5px !important; text-transform: uppercase; letter-spacing: .06em !important; box-shadow: inset 0 -1px 0 ${w(.08)}, inset 0 1px 0 #FFFFFF !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${w(.055)} !important; }
${t} table tbody tr > td { background-image: linear-gradient(90deg, transparent, rgba(154,167,211,.16) 35%, rgba(233,191,151,.14) 65%, transparent); background-size: 300% 100%; background-position: 100% 0; background-repeat: no-repeat;
  transition: background-position .5s ${z}, background-color .3s ${z} !important; }
${t} table tbody tr:hover > td { background-position: 0 0; }
${t} table td[style*="monospace"], ${t} table td code { color: ${A} !important; }

/* ── charts: field hues deepened for contrast, a soft tinted glow, draw-in on the flow beat, a glass bead at the end ── */
${t} .recharts-cartesian-grid line { stroke: ${w(.07)} !important; stroke-dasharray: 2 6; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${e} !important; font-variant-numeric: tabular-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 3px 5px rgba(64,74,120,.28)); }
${t} #pmoActualFill stop:first-child { stop-opacity: .26; }
${t} #pmoActualFill stop:last-child { stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .12; }
${t} .recharts-bar-rectangle { filter: drop-shadow(0 4px 6px rgba(64,74,120,.18)); }
${t} .recharts-sector { stroke: #FFFFFF !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: rgba(154,167,211,.10) !important; stroke: rgba(154,167,211,.3); }
${t} .recharts-reference-line line { stroke: ${L} !important; stroke-dasharray: 4 4; stroke-opacity: .6; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: #FFFFFF !important; stroke: ${S} !important; stroke-width: 2.5px; filter: drop-shadow(0 2px 3px rgba(64,74,120,.45)); }
${t}[data-enter] .recharts-line-curve, ${t}[data-enter] .recharts-area-curve, ${t}[data-enter] .recharts-area-area, ${t}[data-enter] .recharts-bar-rectangles { animation: lmDraw .9s ${z} .12s backwards; }
@keyframes lmDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a light flows along the cumulative line every 12 s (a small element on the line's own path: no SVG repaint) */
${t} .lm-bead { position: absolute; left: 0; top: 0; width: 64px; height: 4px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, ${n(0)}, ${n(.95)} 80%, #FFFFFF); box-shadow: 0 0 6px 1px rgba(233,191,151,.75), 0 0 14px 2px rgba(154,167,211,.45);
  offset-rotate: auto; offset-anchor: 100% 50%; offset-distance: 0%; }
${t} .lm-bead.lm-go { will-change: transform, opacity; animation: lmBead 3.4s ${z} 1 both; }
@keyframes lmBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 86% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }
/* the ink is for controls; where the app uses the brand colour as a data series it becomes deep periwinkle */
${t} svg stop[stop-color="#17181D"] { stop-color: #4A57B0; }
${t} svg [stroke="#17181D"] { stroke: #4A57B0; }
${t} svg [fill="#17181D"] { fill: #4A57B0; }
${t} .recharts-surface stop[stop-color="#8A5A08"] { stop-color: #E0824F; }
${t} .recharts-surface [fill="#8A5A08"] { fill: #E0824F; }
${t} .pmo-page div[style*="background: rgb(23, 24, 29)"], ${t} .pmo-page span[style*="background: rgb(23, 24, 29)"] { background: linear-gradient(90deg, #4A57B0, #7D88C4) !important; }
${t} .pmo-page div[style*="background: linear-gradient(90deg, rgb(23, 24, 29)"]:not([data-tour="tab-strip"] > div) { background: linear-gradient(90deg, #4A57B0, #8E9CCB) !important; }
/* ghost buttons over the light get a frosted pill */
${t} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${n(.9)} !important; }
${t} .pmo-page button[style*="background: rgba("]:not([data-tab]) { background-image: linear-gradient(${n(.9)}, ${n(.9)}) !important; }
/* primary buttons are ink: white text, a magnet */
${t} button[style*="background: rgb(23, 24, 29)"] { color: #FFFFFF !important; box-shadow: inset 0 1px 0 ${n(.18)}, 0 8px 18px -10px rgba(23,24,29,.6) !important; }

/* ── legibility: every word and control readable against what is really behind it, in every frame ── */
${bt.map(([$,E])=>`${t} :where([style^="color: rgb(${$})"], [style*="; color: rgb(${$})"]):not(:where([data-sidebar] *, #pmo-bottom-tabs *)) { color: ${E} !important; }`).join(`
`)}
/* quiet hints and row actions rest at full strength in a soft ink (they were 40-55 % ghosts); Delete reddens only under the pointer */
${t} [data-kpi] div[style*="opacity: 0.55"], ${t} [data-kpi] button[style*="opacity: 0.55"] { opacity: 1 !important; color: ${e} !important; }
${t} td > div[style*="opacity: 0.4"] { opacity: 1 !important; }
${t} td button[aria-label="Edit project"] { color: ${e} !important; }
${t} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${e} !important; }
${t} tbody tr:hover button[aria-label="Delete project"] { color: #B42328 !important; }
${t} [data-kpi] button[aria-label^="Edit"] { color: ${e} !important; }
/* the unread dot: copper with white figures, its pulse is a ring of light (the figure never fades) */
@keyframes lmDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(154,90,36,.45); } 60% { box-shadow: 0 0 0 5px rgba(154,90,36,0); } }
${t} .past-dot { animation: lmDot 2.6s ${z} infinite !important; opacity: 1 !important; color: #FFFFFF !important; background: ${L} !important; }
${t}[data-calm] .past-dot { animation: none !important; }
${t} [style*="color: rgb(26, 18, 6)"] { color: #FFFFFF !important; }
${t} button[style*="background: rgb(24, 80, 120)"] { background: ${c} !important; color: #FFFFFF !important; box-shadow: inset 0 1px 0 ${n(.18)}, 0 8px 18px -10px rgba(23,24,29,.6) !important; }
${t} [data-tour="hero"] div[style*="width: 1px"][style*="align-self: stretch"] { background: linear-gradient(180deg, ${n(0)}, ${n(.95)} 30%, ${n(.95)} 70%, ${n(0)}) !important; box-shadow: 1px 0 0 rgba(64,74,120,.10); }
/* loose captions in the gutters sit on small frosted plates */
${t} [data-tour="risk-header"] { width: fit-content; padding: 2px 10px; margin-left: -10px; border-radius: 999px; background: ${n(.82)}; box-shadow: inset 0 0 0 1px ${n(.9)}, 0 4px 12px -8px ${q}; }
${t} .pmo-page button.pmo-btn[style*="width: 100%"][style*="background: none"] { background: linear-gradient(90deg, ${n(.88)}, ${n(.72)} 55%, ${n(0)}) !important; border-radius: 10px !important; padding: 6px 10px !important; margin-bottom: 6px; }
/* Updates: the list is a pane of frosted pearl glass, the reading pane a thinner glass over the light */
${t} [data-tour="updates-list"] { background: linear-gradient(180deg, ${n(.95)}, ${n(.9)}) !important; box-shadow: inset -1px 0 0 ${w(.06)}, 8px 0 24px -18px ${q}; }
${t} [data-tour="updates-thread"] { background: ${n(.58)} !important; }
${t} [data-tour="updates-list"] button[data-tour^="updates-tab-"] { color: ${A} !important; }
${t} [data-tour="updates-list"] button[data-tour^="updates-tab-"][style*="border-bottom: 2px solid"]:not([style*="transparent"]) { color: ${f} !important; border-bottom-color: ${L} !important; }

/* ── reduced motion: the still frame ── */
${t}[data-calm] #pmo-bottom-tabs::before, ${t}[data-calm] .lm-bead { animation: none !important; }
${t}[data-calm] .lm-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding-top: 172px !important; padding-bottom: 22px !important; }
  /* phone KPI labels keep their full width: the pencil moves to the card's foot, beside "View projects" */
  ${t} [data-kpi] .pmo-near { position: relative; }
  ${t} [data-kpi] .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: auto !important; right: 12px; bottom: 10px; width: 28px !important; height: 28px !important; z-index: 2; }
  ${t} [data-kpi] div[title][style*="line-clamp"] { font-size: 10px !important; letter-spacing: .03em !important; -webkit-line-clamp: 3 !important; overflow-wrap: normal; }
}
`,live($){Ht($),Lt($,{see:h,tiltMax:3,magnet:'button[style*="background: rgb(23, 24, 29)"]'}),Wt($,{PAGE:h,APR:"#F2B184",PERI:"#8E9FE8",SEA:"#80D2BD",ROSE:"#DFA3CC"})}},ht}const mt=u=>u-Math.floor(u);function ft(u,t){let h=mt(u*.1031),x=mt(t*.1031),y=mt(u*.1031);const k=h*(x+33.33)+x*(y+33.33)+y*(h+33.33);return h+=k,x+=k,y+=k,mt((h+x)*y)}function ut(u,t){const h=Math.floor(u),x=Math.floor(t),y=u-h,k=t-x,c=y*y*(3-2*y),_=k*k*(3-2*k),g=ft(h,x),S=ft(h+1,x),b=ft(h,x+1),L=ft(h+1,x+1);return g+(S-g)*c+(b+(L-b)*c-(g+(S-g)*c))*_}const At=(u,t,h)=>{const x=Math.max(0,Math.min(1,(h-u)/(t-u)));return x*x*(3-2*x)};function Dt(u,t,h,x,y,k){let c=u/h*1.3-x[0],_=t/h*1.3;const g=ut(c*.62,_*.62+x[1]),S=ut(c*.62+5.2,_*.62+1.3-x[2]);c+=(g-.5)*1.7,_+=(S-.5)*1.7;const b=At(.2,.8,ut(c*.5+11.3,_*.5+2.1)),L=ut(c*.5-4.7,_*.5+17.9),f=At(.22,.78,L+(y-.5)*1.15),A=[0,0,0];for(let e=0;e<3;e++){const I=k.P[e]+(k.S[e]-k.P[e])*b,w=k.A[e]+(k.R[e]-k.A[e])*b;A[e]=I+(w-I)*f}return A}function Wt(u,{PAGE:t,APR:h,PERI:x,SEA:y,ROSE:k}){if(typeof document>"u")return;const c=document,_=c.documentElement,g=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,S=()=>_.hasAttribute("data-calm")||!!u.calm,b=()=>performance.now(),L=b(),f=[0,0,0,0],A={A:rt(h),P:rt(x),S:rt(y),R:rt(k)},e={cards:[],pads:[],side:f,navr:f,acct:f,brand:f,hero:null,st:new Map,lastF:-1,vals:null,lift:{el:null,a:0,v:0,rect:f,rec:null},wave:{t0:-1e9},light:{x:innerWidth*.2,y:-innerHeight*.1,tx:innerWidth*.2,ty:-innerHeight*.1,moved:-1e9,touch:0,tt:-1e9,px:0,py:0},lite:0,vel:0,rimE:0,rimV:0,warm:.5,warmT:.5,warmCss:-1,sph:0,moment:{state:"wait",t0:0,stopAt:0,from:0}},I="pmo-v2-moment-aurora";let w=!1;try{w=!!sessionStorage.getItem(I)}catch{}(w||window.__PMO_SIM__)&&(e.moment.state="done");const n=a=>{if(!a)return;let i=a.paidShare!=null?+a.paidShare:+a.budget_consumed>0?(+a.payments_made_total||0)/+a.budget_consumed:NaN;isFinite(i)&&(e.warmT=Math.max(0,Math.min(1,i))),S()&&Math.abs(e.warmT-e.warmCss)>.01&&(e.warm=e.warmT,e.warmCss=e.warmT,_.style.setProperty("--warm",e.warmT.toFixed(3)))};addEventListener("pmo:portfolio",a=>n(a.detail)),window.__PMO_PORTFOLIO__&&n(window.__PMO_PORTFOLIO__);try{const a=window.fetch;if(a&&!a.__lumen){const i=function(o){const l=a.apply(this,arguments);try{const s=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(s)&&l.then(d=>{try{d.clone().json().then(v=>n(Array.isArray(v)?v[0]:v)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return l};i.__lumen=!0,window.fetch=i}}catch{}const bt='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"]',et=["rgb(255, 255, 255)","rgb(243, 244, 248)"];let Z=new WeakMap;const K=a=>{if(Z.has(a))return Z.get(a);let i=null;for(let o=a.parentElement;o&&o!==c.body;o=o.parentElement){const l=getComputedStyle(o).overflowY;if((l==="auto"||l==="scroll")&&o.scrollHeight>o.clientHeight+2){i=o;break}}return Z.set(a,i),i},nt=a=>a?e.st.has(a)?e.st.get(a):a.scrollTop:0,j=(a,i)=>{const o=K(a),l=o?o.scrollTop:0;return o&&e.st.set(o,l),{el:a,x:i.left,y:i.top,w:i.width,h:i.height,sc:o,st0:l}},st=a=>{if(!a)return null;let i=1e9,o=1e9,l=-1e9,s=-1e9;const d=c.createTreeWalker(a,NodeFilter.SHOW_TEXT),v=c.createRange();let H;for(;H=d.nextNode();){if(!H.nodeValue.trim())continue;v.selectNodeContents(H);const m=v.getBoundingClientRect();m.width&&(i=Math.min(i,m.left),o=Math.min(o,m.top),l=Math.max(l,m.right),s=Math.max(s,m.bottom))}const D=a.querySelector(".pmo-verdict-dot, [class*='dot']");if(D){const m=D.getBoundingClientRect();m.width&&(i=Math.min(i,m.left))}return l>i?{left:i,top:o,width:l-i,height:s-o}:null},C=new Set,T=a=>{const i=a.getBoundingClientRect(),o=a.querySelectorAll("*"),l=Math.min(o.length,240);for(let s=0;s<l;s++){const d=o[s];if(!d.firstChild||d.firstChild.nodeType!==3||!d.firstChild.nodeValue.trim())continue;const v=d.getBoundingClientRect();if(v.width&&(v.left-i.left<13||i.right-v.right<13||v.top-i.top<11||i.bottom-v.bottom<11))return!0}return!1};function q(){Z=new WeakMap;const a=b();e.nScan=(e.nScan||0)+1,e.scanAt=a;const i=innerHeight,o=innerWidth,l=c.querySelector("[data-sidebar]");if(l){const r=l.getBoundingClientRect(),p=r.right>4&&r.left<o-4&&r.width>40;e.side=p?[r.left,r.top,r.width,r.height]:f;const M=l.querySelectorAll("[data-nav]"),W=l.querySelector("nav");if(p&&M.length&&W){const O=W.getBoundingClientRect(),ot=M[M.length-1].getBoundingClientRect();e.navr=[r.left,O.top-4,r.width,Math.max(O.bottom,Math.min(r.bottom,ot.bottom+10))-O.top+4]}else e.navr=f;const X=l.querySelector('[data-tour="account-tools"]'),tt=l.querySelector('[data-tour="brand"]'),F=X&&X.getBoundingClientRect(),R=tt&&tt.getBoundingClientRect();e.acct=p&&F&&F.height?[F.left,F.top,F.width,F.height]:f,e.brand=p&&R&&R.height?[R.left,R.top,R.width,R.height]:f}else e.side=e.navr=e.acct=e.brand=f;e.hero=null,e.pads=[];const s=c.querySelector('[data-tour="hero"]');if(s){const r=s.getBoundingClientRect();if(r.height&&r.bottom>-40&&r.top<i+40){e.hero=j(s,r);const p=c.querySelector('[data-tour="hero"] .pmo-verdict'),M=p&&p.closest('[data-tour="hero"] > div'),W=c.querySelector('[data-tour="hero-cpi-hint"]'),X=c.querySelector('[data-tour="hero-spi-hint"]'),tt=c.querySelector('[data-tour="hero-total"]');for(const F of[M,W&&W.parentElement,X&&X.parentElement,tt]){const R=st(F);R&&e.pads.push(j(F,R))}if(o<=719&&e.pads.length>1){const F=e.pads,R=Math.min(...F.map(P=>P.x)),O=Math.min(...F.map(P=>P.y)),ot=Math.max(...F.map(P=>P.x+P.w)),N=Math.max(...F.map(P=>P.y+P.h));e.pads=[{...F[0],x:Math.min(R,r.left+16),y:O,w:Math.max(ot,r.right-16)-Math.min(R,r.left+16),h:N-O}]}}}const d=new Set(c.querySelectorAll(bt)),v=c.querySelector(".pmo-page");if(v)for(const r of v.querySelectorAll("div")){const p=r.style.background||r.style.backgroundColor;p&&et.some(M=>p.indexOf(M)===0||p.indexOf(M+" 0%")>0)&&d.add(r)}const H=c.querySelector('[data-tour="detail-hero"]');H&&H.parentElement&&d.add(H.parentElement);const D=[];for(const r of d){if(r.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"]'))continue;const p=r.getBoundingClientRect();p.width<120||p.height<60||D.push({el:r,r:p})}const m=D.filter(r=>!D.some(p=>p!==r&&p.el.contains(r.el))),Q=new Set;for(const{el:r}of m)Q.add(r),r.hasAttribute("data-lm-slab")||(r.setAttribute("data-lm-slab",r.querySelector("table")?"t":""),getComputedStyle(r).position==="static"&&r.setAttribute("data-lm-pos",""),r.__lmT=0),r.__lmT<3&&!r.hasAttribute("data-lm-tight")&&(r.__lmT++,T(r)&&r.setAttribute("data-lm-tight",""));for(const r of C)Q.has(r)||(r.removeAttribute("data-lm-slab"),r.removeAttribute("data-lm-pos"),r.removeAttribute("data-lm-tight"),C.delete(r));for(const r of Q)C.add(r);const at=[];for(const{el:r,r:p}of m)p.bottom<-i*.6||p.top>i*1.6||p.right<0||p.left>o||at.push(j(r,p));at.sort((r,p)=>G(r)-G(p)),e.cards=at.slice(0,it),e.lift.el&&(e.lift.rec=e.cards.find(r=>r.el===e.lift.el)||null),zt(),e.onScan&&e.onScan(),e.scanMs=(e.scanMs||0)+b()-a}const G=a=>{const i=a.y,o=a.h,l=innerHeight;return i+o<0?-(i+o):i>l?i-l:0};let U=0,$=0;const E=(a=200)=>{U&&a>60||(clearTimeout(U),U=setTimeout(()=>{U=0,$||($=requestAnimationFrame(()=>{$=0,q()}))},a))};let Y=null;const lt=new Set;function zt(){if(!("ResizeObserver"in window))return;Y||(Y=new ResizeObserver(()=>E(120)));const a=new Set(e.cards.map(o=>o.el));e.hero&&a.add(e.hero.el);const i=c.querySelector("[data-sidebar]");i&&a.add(i);for(const o of lt)a.has(o)||(Y.unobserve(o),lt.delete(o));for(const o of a)lt.has(o)||(Y.observe(o),lt.add(o))}new MutationObserver(a=>{for(const i of a){for(const o of i.addedNodes)if(o.nodeType===1){E(160);return}for(const o of i.removedNodes)if(o.nodeType===1){E(160);return}}}).observe(c.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>E(150),{passive:!0});let $t=0;c.addEventListener("scroll",a=>{const i=a.target,o=i&&i.nodeType===1?i:null;if(!o)return;const l=e.st.has(o)?e.st.get(o):o.scrollTop,s=o.scrollTop;e.st.set(o,s),e.vel=Math.max(-1,Math.min(1,e.vel+(s-l)/220)),b()-$t>700&&($t=b(),E(260))},{passive:!0,capture:!0}),new MutationObserver(a=>{for(const i of a)if(i.target.getAttribute&&i.target.getAttribute("aria-current")==="page"){e.wave.t0=b(),E(60),setTimeout(()=>E(0),1150);break}}).observe(c.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),c.addEventListener("click",a=>{a.target&&a.target.closest&&a.target.closest("[data-tab]")?(e.wave.t0=b(),e.wave.small=!0,setTimeout(()=>E(0),700)):e.wave.small=!1},{capture:!0,passive:!0});const yt='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';if(new MutationObserver(()=>{const a=c.querySelector("[data-spot]"),i=a&&a.matches(yt)?a:null;i!==e.lift.el&&!g&&(e.lift.el=i,e.lift.rec=i&&e.cards.find(o=>o.el===i)||null)}).observe(c.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),g){let a=0;addEventListener("touchstart",o=>{const l=o.touches[0];if(!l)return;e.light.px=l.clientX,e.light.py=l.clientY,e.light.tt=b();const s=o.target&&o.target.closest&&o.target.closest(yt+", [data-lm-slab]");clearTimeout(a),s&&(a=setTimeout(()=>{e.lift.el=s,e.lift.rec=e.cards.find(d=>d.el===s)||null},450))},{passive:!0}),addEventListener("touchmove",o=>{const l=o.touches[0];l&&(e.light.px=l.clientX,e.light.py=l.clientY,e.light.tt=b(),clearTimeout(a))},{passive:!0});const i=()=>{clearTimeout(a),e.lift.el=null,e.lift.rec=null};addEventListener("touchend",i,{passive:!0}),addEventListener("touchcancel",i,{passive:!0})}else addEventListener("pointermove",a=>{a.pointerType!=="touch"&&(e.light.tx=a.clientX,e.light.ty=a.clientY,e.light.moved=b())},{passive:!0});const St=()=>{const a=e.moment;a.state==="run"&&(a.state="stop",a.stopAt=b(),a.from=kt())};for(const a of["pointerdown","keydown","wheel","touchstart"])addEventListener(a,St,{passive:!0});const qt=a=>a<=0?0:a>=1?1:.5-.5*Math.cos(Math.PI*a),kt=()=>{const a=e.moment;return a.state==="run"?Math.min(1,(b()-a.t0)/3e3):a.state==="stop"?Math.min(1,a.from+(1-a.from)*(b()-a.stopAt)/300):a.state==="done"?1:0},Et=()=>{const a=e.moment;if(a.state!=="done"){a.state="done";try{sessionStorage.setItem(I,"1")}catch{}setTimeout(()=>_.removeAttribute("data-lm-sweep"),900)}},V=a=>a?[a.x,a.y-(nt(a.sc)-a.st0),a.w,a.h]:f;let _t=b();function B(){const a=b();if(a===e.lastF)return e.vals;const i=Math.min(.1,(a-_t)/1e3);_t=a,e.lastF=a;const o=S(),l=o?21:(a-L)/1e3;e.scanAt==null&&q();const s=V(e.hero),d=e.moment;d.state==="wait"&&(o?d.state="done":_.getAttribute("data-living-app")==="gl"&&s[2]>1&&s[1]<innerHeight&&s[1]+s[3]>0&&(d.state="run",d.t0=a));const v=kt();(d.state==="run"||d.state==="stop")&&v>=1&&Et(),d.state==="run"&&!d.swept&&a-d.t0>2050&&(d.swept=!0,_.setAttribute("data-lm-sweep",""));const H=!!e.hero,D=d.state==="wait"?H?0:1:d.state==="done"?1:qt(Math.min(1,v/.7));e.warm+=(e.warmT-e.warm)*(o?1:1-Math.exp(-i/1.3)),Math.abs(e.warm-e.warmCss)>.02&&(e.warmCss=e.warm,_.style.setProperty("--warm",e.warm.toFixed(2)));const m=e.lift,Q=m.el&&!o?1:0;m.v+=(120*(Q-m.a)-18*m.v)*i,m.a+=m.v*i,Math.abs(m.a)<.001&&!Q&&Math.abs(m.v)<.01&&(m.a=0,m.v=0),m.el&&m.rec?m.rect=V(m.rec):!m.el&&m.a===0&&(m.rect=f),e.vel*=Math.exp(-i/.25);const at=o?0:Math.min(1,Math.abs(e.vel)*1.6);e.rimV+=(120*(at-e.rimE)-18*e.rimV)*i,e.rimE=Math.max(0,e.rimE+e.rimV*i);const r=e.light;let p=innerWidth*(.3+.22*Math.sin(l*.045)),M=innerHeight*(-.05+.12*Math.sin(l*.034+1.1));!g&&a-r.moved<6e3&&(p=r.tx,M=r.ty),g&&a-r.tt<1400&&(p=r.px,M=r.py-160),o&&(p=innerWidth*.2,M=-innerHeight*.1);const W=o?1:1-Math.exp(-i/.45);r.x+=(p-r.x)*W,r.y+=(M-r.y)*W,r.touch=g&&!o?Math.max(0,1-(a-r.tt)/600):0;const X=(l*.0065+e.sph)%1e3;e.sph+=o?0:Math.abs(e.vel)*i*.25;const tt=[X,l*.009%1e3,l*.0075%1e3],F=(a-e.wave.t0)/1e3,R=1.2,O=e.side[2]>1?e.side[0]+e.side[2]:0,ot=o||F>R?[0,0,0,0]:[O+F/R*(innerWidth-O+300)-150,(e.wave.small?.6:1)*Math.sin(Math.PI*Math.min(1,F/R)),0,0];let N=-1e4;if(s[2]>1&&!o){const vt=l%14/1.8;vt<1&&(N=s[0]-120+vt*(s[2]+240)),d.state==="run"&&a-d.t0>1500&&a-d.t0<2500&&(N=s[0]-120+(a-d.t0-1500)/1e3*(s[2]+240))}let P=f;return s[2]>1&&(P=innerWidth<=719?[s[0]+4,s[1]+150,s[2]-8,s[3]-154]:[s[0],s[1],s[2],s[3]],N>-1e3&&(N=N)),e.vals={off:tt,hero:s,zone:P,pour:D,wv:ot,streak:N,lt:[g?r.px:r.x,g?r.py:r.y,r.touch,0],kl:[r.x,r.y]},e.vals}const J=a=>()=>B()[a],ct={u_base:rt(t),u_cA:A.A,u_cP:A.P,u_cS:A.S,u_cR:A.R,u_off:J("off"),u_warm:()=>(B(),e.warm),u_lite:()=>e.lite,u_side:()=>(B(),e.side),u_navr:()=>e.navr,u_acct:()=>e.acct,u_brand:()=>e.brand,u_hero:J("hero"),u_zone:J("zone"),u_lift:()=>B()&&e.lift.rect,u_m:()=>{const a=B();return[a.pour,Math.max(0,e.lift.a),e.rimE,a.streak]},u_wv:J("wv"),u_lt:J("lt"),u_kl:J("kl")};for(let a=0;a<it;a++)ct["u_c"+a]=()=>(B(),V(e.cards[a]));for(let a=0;a<gt;a++)ct["u_p"+a]=()=>(B(),V(e.pads[a]));try{window.__pmoLumen={vals:()=>({...B(),side:e.side,navr:e.navr,cards:e.cards.map(V),pads:e.pads.map(V),moment:e.moment.state,warm:e.warm,nScan:e.nScan,scanMs:Math.round(e.scanMs),slabs:C.size})}}catch{}const Mt=()=>_.getAttribute("data-living-hero")==="gl"||_.getAttribute("data-living-hero")==="still",dt=Rt({where:"app",fragment:wt(g),uniforms:{...ct,u_org:()=>[0,0,innerWidth,innerHeight],u_skip:()=>Mt()?1:0},still:21,fallback:t,scale:g?.4:.5,budget:g?22e4:9e5});Rt({where:"hero",fragment:wt(g),uniforms:{...ct,u_org:()=>{const a=B().hero;return[a[0]+1,a[1]+1,innerWidth,innerHeight]},u_skip:0},still:21,scale:g?1.45:"device"}),E(50);const Ft=setInterval(()=>{try{const a=dt.debug();a&&a.state&&a.state!=="pending"&&(e.lite=a.software?1:0,clearInterval(Ft))}catch{clearInterval(Ft)}},300);if(e.onScan=()=>{if(!g||!dt)return;const a=e.side[2]>1;a!==e.drawer&&(e.drawer=a,a?dt.pause():dt.resume())},setInterval(()=>{if(c.hidden)return;const a=e.vals;if(a)for(const i of e.cards){const o=V(i),l=Dt(o[0]+12,o[1]+o[3]*.3,Math.min(innerHeight,innerWidth*1.25),a.off,e.warm,A),s=v=>Math.min(255,Math.round(v*255/16)*16),d=`rgba(${s(l[0])},${s(l[1])},${s(l[2])},.75)`;i.edge!==d&&(i.edge=d,i.el.style.setProperty("--edge",d))}},500),!g){let a=0;const i=()=>{a=0;for(const v of c.querySelectorAll(".lm-bead"))(!v.__src||!v.__src.isConnected)&&v.remove();const o=c.querySelector(".recharts-area-curve, .recharts-line-curve"),l=o&&o.closest(".recharts-wrapper");if(!o||!l||!o.getAttribute("d"))return;let s=l.querySelector(":scope > .lm-bead");s||(s=c.createElement("i"),s.className="lm-bead",s.setAttribute("aria-hidden","true"),l.appendChild(s),s.__src=o,s.addEventListener("animationend",()=>s.classList.remove("lm-go")));const d=o.getAttribute("d");s.__d!==d&&(s.__d=d,s.style.offsetPath=`path("${d}")`)};new MutationObserver(()=>{a||(a=setTimeout(i,900))}).observe(c.body,{childList:!0,subtree:!0}),setInterval(()=>{if(c.hidden||S())return;const o=c.querySelector(".lm-bead");o&&!o.classList.contains("lm-go")&&o.classList.add("lm-go")},12e3)}}export{Kt as __lumen,Yt as default};
