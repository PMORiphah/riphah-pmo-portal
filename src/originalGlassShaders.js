// The drawing of the Original look's living glass (see originalGlass.js, which lays out the tubes and runs the clock).
// Everything a tube shows is worked out from four numbers carried by its strip: distance along it, distance from its
// axis, how thick the liquid is there and how thick the wall is, plus the liquid's travel time.
//
// Colours never blow out: every liquid pixel is one value of light (0..1) looked up on a ramp of its own hue, from deep
// (light that crossed a lot of liquid) to pale (light that crossed almost none).

export const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tN, tC; uniform float uT, uLight, uPx, uUnit, uFront, uSpeed; uniform vec2 uPulse; uniform vec3 uFocus, uPtr;
float sat(float v){ return clamp(v, 0., 1.); }
vec4 nz(vec2 p){ return texture(tN, p); }
vec3 vivid(vec3 c, float k){ float l = dot(c, vec3(.3, .55, .15)); return clamp(mix(vec3(l), c, k), .012, 1.); }
float beat(float tau){ float x = tau - uPulse.x; return uPulse.y * (x > 0. ? exp(-x * x / 700.) : exp(-x * x / 7000.)); }
// a fold of silk: one flank steep, one long and soft
float silk(float ph, float k){ return pow(.5 + .5 * sin(ph + .8 * sin(ph)), k); }
vec3 ramp(vec3 c, float L, float full){
  vec3 cs = vivid(c, 1.10 + .22 * full), deep, mid, hi;
  if (uLight < .5) { deep = pow(cs, vec3(1.45)) * .56; mid = cs * .98; hi = mix(pow(cs, vec3(.36)), vec3(1., .985, .95), .34 - .16 * full); }
  else { deep = pow(cs, vec3(1.75)) * .96; mid = mix(cs, vec3(1.), .08); hi = mix(pow(cs, vec3(.30)), vec3(1.), .52 - .22 * full); }
  return mix(mix(deep, mid, smoothstep(.0, .60, L)), hi, smoothstep(.52, 1.06, L)); }
vec2 h2(float n){ return fract(sin(vec2(n * 127.1 + 3.1, n * 311.7 + 1.7)) * 43758.5453); }
`;

export const VT = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; uniform vec2 uSize;
out float vS, vD, vH, vW, vSl, vTau, vU, vRow; out vec4 vC; out vec2 vP;
void main(){ vP = aP; vS = aA.x; vD = aA.y; vH = aA.z; vW = aA.w; vSl = aB.x; vTau = aB.y; vU = aB.z; vRow = aB.w; vC = aC; gl_Position = vec4(aP.x / uSize.x * 2. - 1., 1. - aP.y / uSize.y * 2., 0., 1.); }`;
const IN = `in float vS, vD, vH, vW, vSl, vTau, vU, vRow; in vec4 vC; in vec2 vP; out vec4 o; // vC: opacity, how much glass, where a ring breaks the reflection, and how far light may reach beside it
uniform float uLen, uDim, uCalm, uSeed, uAll; uniform vec2 uDry[2]; uniform vec4 uLayer[2]; uniform vec2 uGap[2]; uniform vec3 uLayerC[2]; uniform float uTop;
float inFocus(){ return smoothstep(uFocus.x - 14., uFocus.x + 14., vS) * smoothstep(uFocus.y + 14., uFocus.y - 14., vS); }
// 1 where the glass is empty: no budget has reached this far; the liquid ends in a rounded meniscus
float dryAt(float bulge, float px){ float v = 0.; for (int i = 0; i < 2; i++) if (uDry[i].y > uDry[i].x) v = max(v, smoothstep(-px, px, vS - uDry[i].x - bulge) * smoothstep(-px, px, uDry[i].y - bulge - vS)); return v; }
`;

// ---- a tube of glass with liquid running through it ----
export const FS_TUBE = HEAD + IN + `
void main(){
  float H = max(vH, .01), W = vW, R = H + W, d = vD, ad = abs(d), k = 1. / sqrt(1. + vSl * vSl), px = uPx, U = uUnit, glass = vC.y;
  float cover = sat((R - ad) * k / px + .5), big = smoothstep(3., 20., H / U), inF = mix(1., inFocus(), 1. - uAll), hot = uFocus.z;
  float level = mix(1., mix(.40, 1.04, inF), hot) * uDim, full = hot * inF * step(.99, uDim);
  float pulse = beat(vTau) * (1. - hot);
  vec3 base = texture(tC, vec2(vU, vRow)).rgb; vec4 halo = vec4(0.);
  if (uLight < .5 && cover < 1.) { // the light the glass gives to the dark around it
    float away = max(ad - R, 0.) / U, arrived = smoothstep(-6., 26., uFront - vTau) * (1. - dryAt(0., 12.));
    float a = (exp(-away / 8.) * .13 + exp(-away / 24.) * .085) * mix(.34, 1., big) * smoothstep(min(38., vC.w), min(12., vC.w * .3), away) * glass * arrived * (1. + 1.3 * pulse) * mix(1., mix(.35, 1.35, inF), hot) * uDim * smoothstep(uTop, uTop + 16. * U, vS);
    halo = vec4(vivid(base, 1.15) * a, 0.); }
  if (cover <= 0.) { o = halo * vC.x; return; }

  float p = clamp(d / H, -1., 1.), z = sqrt(max(0., 1. - p * p)), q = clamp(d / R, -1., 1.), wet = sat((H - ad) * k / px + .5);
  float Y = asin(p * .995) * .6366, X = vTau - uT * uSpeed;
  // silk: broad folds of light that run with the flow, at two depths and two paces
  vec4 A = nz(vec2(X / 1500., Y * .09 + .30 + uSeed)), B = nz(vec2((X - uT * 9.) / 640., Y * .20 + .62 + uSeed));
  float n = mix(1.15, 3.1, sqrt(sat(H / (78. * U)))) * 3.1416;
  float ph = Y * n + (A.r - .5) * 11. + (B.g - .5) * 3.4, ph2 = Y * n * 1.45 - (A.g - .5) * 10. + (B.r - .5) * 4. + uT * .10;
  float f1 = silk(ph, 3.4) * smoothstep(.30, .80, A.b), f2 = silk(ph2, 1.7) * smoothstep(.22, .85, B.a);
  // two colours meet as folds that lie over each other, not at a seam
  float drift = ((A.g - .5) * 74. + (silk(ph2, 1.) - .5) * 40. * z) * U * mix(.35, 1., big);
  vec4 lut = texture(tC, vec2(vU + drift / uLen, vRow)); vec3 c = mix(lut.rgb, vec3(1., .95, .86), lut.a * .22);
  float lay = 0.; for (int i = 0; i < 2; i++) if (uLayer[i].z > 0.) { float e = d - (H - uLayer[i].w - uLayer[i].z), m = smoothstep(-px, px, e) * smoothstep(px, -px, e - uLayer[i].z) * smoothstep(uLayer[i].x, uLayer[i].x + 26. * U, vS) * smoothstep(uLayer[i].y, uLayer[i].y - 34. * U, vS); c = mix(c, uLayerC[i], m * .94); lay = max(lay, m); }

  float core = exp(-p * p * 2.2), edge = smoothstep(.66, 1., abs(p)), lens = exp(-pow((p - .60) / .19, 2.));
  // points of light that ride with the liquid, at its own speed: a pale bead with a short tail
  float gl = 0., bead = 0.;
  for (int j = 0; j < 2; j++) { float fj = float(j), C = 44. + 15. * fj, u = X / C + .37 * fj, id = floor(u); vec2 h = h2(id + 57. * fj + uSeed * 91.);
    float x = (fract(u) - .35 - .4 * h.x) * C, yy = (p - (h.y * 1.3 - .65) * mix(.55, 1., big)) * H, on = mix(1., step(.52, h.x) * smoothstep(.1, .7, sin(uT * (.7 + h.y * .5) + h.x * 50.)), big);
    float l = x > 0. ? 1.9 : 8.5, wide = mix(1., 1.15, big) * max(U, .6) + .25 * px; gl += on * exp(-x * x / (l * l)) * exp(-yy * yy / (wide * wide)); bead += on * exp(-x * x / (l * l * 2.6)) * exp(-yy * yy / (H * H * .34)) * (1. - big); }
  float L; if (uLight < .5) { L = .20 + .16 * core + .32 * f2 + .62 * f1 * (.30 + .70 * z) + lens * (.12 + .24 * f2) - .16 * edge - .05 * smoothstep(-.1, -.9, p) + .12 * (1. - big); }
  else L = .34 + .24 * core + .26 * f2 + .50 * f1 * (.35 + .65 * z) + lens * (.06 + .18 * f2) - .36 * edge - .10 * (1. - big);
  L += lut.a * .04 + pulse * (.16 + .26 * core) + bead * .22 + gl * .40 + full * .04;
  float lamp = uPtr.z * exp(-dot(vP - uPtr.xy, vP - uPtr.xy) / (4200. * U)) * (.3 + .7 * z); L += lamp * .16;
  if (vW < .01) L = max(L, .46) + .1 * core;                                  // a free thread: no glass to shade it
  vec3 col = ramp(c, L, full); col += (uLight < .5 ? .34 : .55) * sat(gl) * vec3(1., .98, .94);
  // the front of the liquid while the glass fills: curved, with foam behind it
  float gap = uFront - vTau - p * p * 13. * uCalm * mix(.5, 1., big) + (nz(vec2(vTau / 420. + uT * .05, Y * .24)).a - .5) * 20. * uCalm, fill = smoothstep(-1.2, 1.6, gap);
  if (gap < 90.) { float cells = smoothstep(.42, .70, nz(vec2(vTau / 74. - uT * .05, Y * .62)).b), foam = exp(-max(gap, 0.) / 15.) * (.55 + .45 * cells) + exp(-abs(gap - 2.) / 3.) * .5; col = mix(col, mix(c, vec3(1.), uLight < .5 ? .72 : .80), sat(foam) * .85); }
  float bulge = H * .42 * z; wet *= fill * (1. - dryAt(bulge, px * .8)) * smoothstep(uTop + 5.5, uTop + 6.5, vS);
  { float men = 0.; for (int i = 0; i < 2; i++) if (uDry[i].y > uDry[i].x) men = max(men, exp(-abs(vS - uDry[i].x - bulge + 1.4) / 1.5)); col = mix(col, mix(c, vec3(1.), .75), men * .7); }
  if (uLight < .5) { float grey = dot(col, vec3(.3, .55, .15)); col = mix(mix(vec3(grey), col, mix(.62, 1., sat(level))), col, inF) * min(level, 1.); }
  else col = mix(mix(vec3(dot(col, vec3(.33))), vec3(1.), .55), col, sat(level));

  // the glass around it
  float open_ = 0.; for (int i = 0; i < 2; i++) if (uGap[i].y > uGap[i].x) open_ = max(open_, smoothstep(uGap[i].x - .7, uGap[i].x + .3, vS) * smoothstep(uGap[i].y + .7, uGap[i].y - .3, vS)); // where an arm leaves, it brings its own wall
  float walls = glass * step(.01, W) * (1. - open_ * step(H * .6, d)), fat = smoothstep(2.6, 4.6, W / max(U, .7)), hw = max(.130, 1.0 * px / R), wq = (q + .50 + clamp(vSl, -.5, .5) * .16) / hw;
  float wander = nz(vec2(vS / (900. * U) - uT * .016, .13 + uSeed)).a, win = smoothstep(-1.10, -.80, wq) * smoothstep(1.15, .20, wq) * (.45 + .55 * smoothstep(.15, .75, wander)) * vC.z * walls;
  win += .26 * smoothstep(.34, .0, abs(wq - 1.72)) * smoothstep(.3, .8, wander) * fat * vC.z * walls;
  float low = smoothstep(.055, .012, abs(q - .815)) * (.45 + .55 * smoothstep(.75, .2, wander)) * mix(.35, 1., fat) * vC.z * walls;
  float rim = smoothstep(.72 * px + .34, .72 * px - .16, abs(R - .62 - ad) * k) * walls, inner = smoothstep(1.05, .1, abs(ad - H) * k) * fat * walls;
  float shine = mix(.55, 1., sat(level)); vec3 cs = vivid(c, 1.1); vec4 r;
  if (uLight < .5) {
    float away = sat((ad - H) / max(W, .5)); vec4 g = vec4(mix(cs * .30, vec3(.62, .74, .92) * .24, away) * (1. - .45 * dryAt(0., 8.)) * mix(.5, 1., smoothstep(-6., 20., uFront - vTau)) * shine, .42);
    vec4 empty = vec4(vec3(.62, .76, .98) * (.035 + .10 * pow(abs(q), 5.)), .10); g = ad > H ? g : empty; g *= walls;
    r = mix(g, vec4(col, .985), wet);
    r.rgb += vec3(1., .985, .955) * win * .44 * shine + mix(cs, vec3(1.), .62) * (rim * .62 + low * .30 + inner * .13) * shine;
    r.rgb = min(r.rgb, vec3(1.)); r.a = max(r.a, rim * .7);
  } else {
    vec4 g = ad > H ? vec4(vec3(.955, .975, 1.), 1.) * .86 : vec4(vec3(.90, .94, .985), 1.) * .42; g *= walls;
    r = mix(g, vec4(col, .975), wet); r = mix(r, vec4(1.), sat(win * .82 + low * .55 + inner * .30));
    vec3 ink = mix(vivid(base, 1.2) * .60, vec3(.12, .24, .42), .34); r = mix(r, vec4(ink, 1.), rim * mix(.60, .52, fat) * mix(.6, 1., sat(level)));
  }
  o = (r * cover + halo * (1. - cover)) * vC.x;
}`;

// ---- what the glass gives to the panel under it: a coloured shade, and in daylight a few pools of gathered light ----
export const FS_FLOOR = HEAD + IN + `
uniform float uReach; uniform vec4 uPool[3];
void main(){
  float R = vH + vW, e = vD - R, y = max(e, 0.) / uUnit, big = smoothstep(2., 26., R / uUnit); if (e < -R) discard;
  float on = smoothstep(-6., 30., uFront - vTau) * (1. - dryAt(0., 14.)) * vC.y * vC.x * smoothstep(uTop, uTop + 22. * uUnit, vS), far = min(uReach, vC.w), fade = smoothstep(far, far * .30, y), inF = mix(1., inFocus(), 1. - uAll), lit = mix(1., mix(.45, 1.2, inF), uFocus.z) * uDim, pulse = beat(vTau) * (1. - uFocus.z);
  vec3 c = vivid(texture(tC, vec2(vU, vRow)).rgb, 1.2);
  if (uLight < .5) { o = vec4(c * exp(-y / 10.) * fade * smoothstep(-4., 3., e) * .10 * mix(.2, 1., big) * on * lit * (1. + pulse), 0.); return; }
  float sh = (exp(-y / 9.) * .62 + exp(-y / 20.) * .20) * mix(.40, 1., big) * fade * smoothstep(-6., 3., e) * on * mix(.5, 1., sat(lit)) * (1. + pulse * .3); vec4 r = vec4(mix(c, vec3(1.), .14), 1.) * sh;
  float gathered = 0.; for (int i = 0; i < 3; i++) if (uPool[i].z > 0.) { float x = abs(vS - uPool[i].x - 5. * sin(uT * .23 + float(i) * 2.)) / uPool[i].y, t = y / (uPool[i].z * (1. + .08 * sin(uT * .31 + float(i)))), a = max(0., 1. - t), arm = .92 * pow(a, 1.5); // two folds of light that meet in a point
    float w = .20 + .16 * a; gathered = max(gathered, (exp(-pow((x - arm) / w, 2.)) * (.55 + .45 * t) + .55 * smoothstep(arm + .15, arm - .35, x)) * smoothstep(1.35, .80, t) * smoothstep(-1., 5., e) * uPool[i].w); }
  r = mix(r, vec4(mix(c, vec3(1.), .90), 1.) * max(r.a, .7), sat(gathered * 1.35) * on * fade * mix(.5, 1., sat(lit)));
  r += vec4(vec3(.05, .12, .24), 1.) * exp(-y / 2.6) * .16 * smoothstep(-2., 1., e) * vC.y * vC.x * fade * (1. - r.a); o = r;
}`;

// ---- quads ----
export const VQ = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; uniform vec4 uBox; uniform vec2 uSize; out vec2 vP; void main(){ vP = uBox.xy + aQ * uBox.zw; gl_Position = vec4(vP.x / uSize.x * 2. - 1., 1. - vP.y / uSize.y * 2., 0., 1.); }`;

// a slim polished collar seated on the glass; when the light goes through it, it flares and blooms into the liquid
export const FS_RING = HEAD + `in vec2 vP; out vec4 o; uniform vec4 uRing; uniform vec3 uCol; uniform vec4 uRk; uniform vec4 uAx; // uRing: centre, half depth, half height · uRk: half width, glow, lit, opacity · uAx: upright?, glass radius, liquid radius, wet
void main(){
  vec2 v = vP - uRing.xy, p = uAx.x > .5 ? vec2(-v.y, v.x) : v; float rx = uRing.z, ry = uRing.w, bw = uRk.x, a = clamp(p.y / ry, -1., 1.), arc = sqrt(1. - a * a), px = uPx, glow = uRk.y, U = uUnit;
  float ends = sat((ry - abs(p.y)) / px + .5), e = p.x + rx * arc, e2 = p.x - rx * arc, front = sat((bw - abs(e)) / px + .5) * ends, back = sat((bw * .8 - abs(e2)) / px + .5) * ends * (1. - front), inside = sat((uAx.y - abs(p.y)) / px + .5);
  vec3 c = vivid(uCol, 1.1); float u = clamp(e / bw, -1., 1.);
  float env = .34 + .22 * arc + 1.05 * exp(-pow((a + .62) / .12, 2.)) + .42 * exp(-pow((a - .66) / .15, 2.)) + .16 * exp(-pow((a - .02) / .22, 2.)) - .16 * smoothstep(.80, 1., abs(a));
  env *= 1. - .34 * smoothstep(.1, 1., u); env += .22 * exp(-pow((u + .70) / .22, 2.)); env += glow * .55;
  vec3 dk = uLight < .5 ? pow(c, vec3(1.3)) * .34 : pow(c, vec3(1.5)) * .52, md = uLight < .5 ? mix(c, vec3(1.), .20) : mix(c, vec3(1.), .12), m = mix(mix(dk, md, smoothstep(.1, .72, env)), vec3(1., .99, .96), smoothstep(.70, 1.30, env));
  vec4 q = vec4(0.);
  float shade = (exp(-max(abs(e) - bw, 0.) / (2.4 * U + .6)) * (e > 0. ? .46 : .24)) * inside * (1. - front); q = vec4(uLight < .5 ? vec3(0.) : vec3(.04, .10, .2) * shade * .5, shade * (uLight < .5 ? .75 : .5)) * mix(.5, 1., uRk.z);
  vec3 bk = mix(dk, md, .35 + .5 * exp(-pow((a - .5) / .3, 2.)) + glow * .4); q = mix(q, vec4(bk, 1.), back * (uLight < .5 ? .42 : .46));
  q = mix(q, vec4(m, 1.), front); q.rgb = mix(q.rgb, q.rgb * mix(.42, 1., uRk.z), uLight < .5 ? 1. : 0.); if (uLight > .5) q *= mix(.5, 1., uRk.z);
  if (glow > .003) { float t = p.x / (24. * U + 5.), b = exp(-t * t) * sqrt(max(0., 1. - pow(min(abs(p.y) / max(uAx.z, .1), 1.), 2.))) * uAx.w * (1. - front) + exp(-abs(p.x) / (9. * U + 3.)) * exp(-max(0., abs(p.y) - ry * .9) / (5. * U + 2.)) * .5 * (1. - front) * (1. - inside);
    if (uLight < .5) q.rgb += mix(c, vec3(1., .98, .94), .45) * b * glow * .58; else q = mix(q, vec4(mix(c, vec3(1.), .78), 1.), sat(b * glow * .62)); }
  o = vec4(min(q.rgb, vec3(1.)), q.a) * uRk.w;
}`;

// small bubbles carried by the liquid
export const VB = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec4 aI; uniform vec2 uSize; out vec2 vQ; out float vR, vA; void main(){ vQ = aQ * 2. - 1.; vR = aI.z; vA = aI.w; vec2 p = aI.xy + vQ * (aI.z + 1.5); vQ *= (aI.z + 1.5) / aI.z; gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }`;
export const FS_BUB = HEAD + `in vec2 vQ; in float vR, vA; out vec4 o; void main(){ float r = length(vQ), body = sat((1. - r) * vR / uPx + .5), rim = smoothstep(.50, .93, r), up = smoothstep(.5, -.9, vQ.y), sp = exp(-dot(vQ - vec2(-.34, -.42), vQ - vec2(-.34, -.42)) * 15.), lo = exp(-dot(vQ - vec2(.26, .44), vQ - vec2(.26, .44)) * 4.5);
  float w = rim * (.30 + .50 * up) + sp * .95 + lo * .40, dk = (1. - rim) * .20; o = uLight < .5 ? vec4(vec3(1., .99, .96) * w, min(1., w * .8 + dk)) * body * vA : vec4(vec3(1.) * w + vec3(.1, .22, .4) * rim * (1. - up) * .30, min(1., w + rim * (1. - up) * .30)) * body * vA; }`;

// the open top of the upright glass, seen a little from above: the rim and the liquid's surface
export const FS_MOUTH = HEAD + `in vec2 vP; out vec4 o; uniform vec4 uM; uniform vec4 uM2; uniform vec3 uCol; // uM: centre x, rim y, glass radius, liquid radius · uM2: flattening, surface y, arrived, dim
float ell(vec2 p, vec2 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
void main(){
  float px = uPx, f = uM2.x; vec2 a = vP - vec2(uM.x, uM.y), s = vP - vec2(uM.x, uM2.y); float dr = ell(a, vec2(uM.z, uM.z * f)), ds = ell(s, vec2(uM.w, uM.w * f)); vec4 r = vec4(0.);
  float rr = length(s / vec2(uM.w, uM.w * f)), wave = .5 + .5 * sin(rr * 9. - uT * 2.2), n = nz(vec2(s.x / 260. + uT * .02, s.y / 60. + .4)).g;
  float L = .62 + .20 * wave * exp(-rr * .9) + .22 * smoothstep(.45, .85, n) - .18 * smoothstep(.75, 1., rr); r = mix(r, vec4(ramp(uCol, L, 0.), .98), sat(-ds / px + .5) * uM2.z);
  float line = smoothstep(1.2, .2, abs(ds + .4)) * smoothstep(-.2, .5, s.y / (uM.w * f)); r = mix(r, vec4(mix(uCol, vec3(1.), .8), 1.), line * .8 * uM2.z);
  float inside = sat(-dr / px + .5); r += vec4(uLight < .5 ? vec3(.7, .82, 1.) * .07 : vec3(.9, .95, 1.) * .3, uLight < .5 ? .03 : .3) * inside * (1. - r.a);
  float t = 1.15, rim = sat((t - abs(dr)) / px + .5), up = a.y / (uM.z * f), sp = exp(-pow((a.x / uM.z + .55) / .22, 2.)) + .5 * exp(-pow((a.x / uM.z - .7) / .14, 2.)); vec3 g = uLight < .5 ? mix(uCol, vec3(1.), .52) * (.55 + .25 * step(0., up)) + sp * .5 : mix(mix(uCol * .55, vec3(.12, .24, .42), .3), vec3(1.), sat(sp * .8));
  r = mix(r, vec4(min(g, vec3(1.)), 1.), rim * mix(.6, 1., step(0., up)) * (uLight < .5 ? .95 : .8)); o = r * uM2.w;
}`;

// ---- the crystal vessel in a card, and the stream that falls into it ----
export const FS_VIAL = HEAD + `in vec2 vP; out vec4 o; uniform vec4 uV; uniform vec4 uL; uniform vec3 uCol; uniform vec4 uW; uniform vec2 uB; // uV: axis x, port y, mouth y, inner floor y · uL: half width, level 0..1, stream half width, wall · uW: travel time at the port, arrived, liveliness, dim · uB: thickness of the base, opacity
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
void main(){
  float x = vP.x - uV.x, y = vP.y, a = uL.x, W = uL.w, R = a + W, px = uPx, top = uV.z, fl = uV.w, H = fl - top, lvl = uL.y, live = uW.z, arrived = uW.y, base = uB.x, jet = uL.z; vec3 c = uCol, cs = vivid(c, 1.12), pale = mix(c, vec3(1.), .66);
  float rad = min(a * .50, 12.), sI = box(vec2(x, y - (top - 40. + fl) * .5), vec2(a, (fl - top + 40.) * .5), rad), sO = box(vec2(x, y - (top - 40. + fl + base) * .5), vec2(R, (fl + base - top + 40.) * .5), rad + 2.);
  float below = smoothstep(-px, px, y - top), inI = sat(-sI / px + .5), inO = sat(-sO / px + .5) * below, q = clamp(x / R, -1., 1.), xn = clamp(x / a, -1., 1.), arc = sqrt(max(0., 1. - xn * xn)), on_ = step(.004, lvl), pulse = beat(uW.x + (y - uV.y) * .5) * (1. - uFocus.z);
  float ry = a * .155, surf = fl - lvl * H, thin = smoothstep(4., 2., jet); vec4 r = vec4(0.);
  // light that has gone through the crystal and lies on the card
  { float bot = fl + base, wetK = smoothstep(0., .1, lvl), g = exp(-max(sO, 0.) / 7.) * smoothstep(top + H * .25, bot, y) * .20 + exp(-pow(x / (R * .95), 2.) - pow((y - bot - 4.) / 5.5, 2.)) * .50; g *= (1. - inO) * mix(.25, 1., wetK) * (1. + pulse); float lineC = exp(-pow(x / (R * .55), 2.) - pow((y - bot - 4.5) / 1.7, 2.)) * (1. - inO) * wetK;
    r = uLight < .5 ? vec4(cs * g * .62 + pale * lineC * .34, 0.) : vec4(mix(cs, vec3(1.), .25), 1.) * g * .62; if (uLight > .5) r = mix(r, vec4(mix(c, vec3(1.), .82), 1.), lineC * .6); }
  float fres = pow(abs(q), 4.); { float g = uLight < .5 ? .05 + .17 * fres : .20 + .34 * fres; vec3 t = uLight < .5 ? mix(c, vec3(.8, .9, 1.), .6) : mix(vec3(.90, .945, .99), c, .10); vec4 w = vec4(t * g, uLight < .5 ? g * .6 : g); r = r * (1. - w.a * inO) + w * inO; }
  // the stream: rounded where it leaves the lip, then wavering, a bright core between clear sides
  float t0 = max(y - uV.y, 0.), wob = smoothstep(4., 60., t0) * (nz(vec2(uV.x * .013, y / 210. - uT * .62)).r - .5) * mix(2.6, 5., thin), breath = (nz(vec2(uV.x * .017 + .4, y / 120. - uT * .8)).g - .5) * .10 * smoothstep(2., 40., t0);
  float br = smoothstep(surf - 62., surf - 12., y) * thin, dropw = br > 0. ? sqrt(max(0., 1. + br * 1.7 * sin(y * .50 - uT * 11.) - br * .25)) : 1., jw = (jet * (1. + breath - .04 * smoothstep(0., 40., t0)) + jet * .10 * exp(-t0 / 4.)) * dropw + thin * .25, jx = x - wob;
  float tip = mix(uV.y, surf + ry * .9 + 3., arrived), s = sat((jw - abs(jx)) / px + .5) * smoothstep(uV.y - 1., uV.y + 1., y) * smoothstep(tip + 1., tip - 1., y + jx * jx / max(jet, 2.) * .5 * (1. - step(.999, arrived))) * step(.001, arrived), sp = clamp(jx / max(jw, .3), -1., 1.), sz = sqrt(1. - sp * sp);
  float run = nz(vec2(sp * .16 + uV.x * .01, y / 420. - uT * .62)).b, run2 = nz(vec2(sp * .30 + .5, y / 260. - uT * .85)).g, sL = .06 + .26 * sz + .30 * smoothstep(.30, .9, run) * sz + .30 * smoothstep(.45, .95, run2) * sz + .50 * exp(-pow((sp + .38) / .17, 2.)) * (.55 + .45 * run2) + .30 * exp(-pow((sp - .62) / .13, 2.));
  r = mix(r, vec4(ramp(c, sL + pulse * .3 + thin * .22, 0.), 1.), s * mix(.74, .97, smoothstep(0., .7, sz)));
  // the liquid standing in it
  float dimple = 2.2 * exp(-pow(x / (jet + 4.), 2.)) * arrived * live, rip = live * (sin(abs(x) * .52 - uT * 6.5) * exp(-abs(x) / (a * .7)) * .8 + sin(x * .13 + uT * 1.5) * .55), front = surf + ry * arc + rip * .7, back = surf - ry * arc + rip * .4, liq = inI * smoothstep(-px, px, y - front) * on_, disc = inI * smoothstep(-px, px, y - back) * smoothstep(px, -px, y - front) * on_;
  vec2 u = vec2(x / 520. + uV.x * .007, y / 460.); vec4 N = nz(u + vec2(uT * .012, -uT * .016)); float fold_ = silk(x / a * 2.6 + (N.r - .5) * 9., 2.4) * smoothstep(.2, .8, N.b);
  float deepY = sat((y - surf) / max(fl - surf, 1.)), plume = exp(-pow(x / (jet * (1.15 + .5 * deepY) + 3.), 2.)) * exp(-max(y - surf, 0.) / (20. + jet)) * arrived * live, cup = exp(-pow(x / (a * .62), 2.) - pow((y - fl + 4.) / 7., 2.));
  float LL = uLight < .5 ? .06 + .22 * arc + .36 * fold_ * arc + .34 * exp(-pow((xn - .62) / .15, 2.)) + plume * .46 + cup * .44 - .12 * deepY - .14 * smoothstep(.80, 1., abs(xn)) + pulse * .3 : .30 + .22 * arc + .24 * fold_ * arc + plume * .36 + cup * .42 - .10 * deepY - .28 * smoothstep(.74, 1., abs(xn)) + pulse * .3;
  vec3 lc = ramp(c, LL, 0.);
  { float g = 6.2, bub = 0.; for (int j = 0; j < 2; j++) { vec2 cell = vec2(x + 3.1 * float(j), y + uT * (9. + 7. * float(j))) / g, id = floor(cell), h = h2(id.x * 13. + id.y * 57. + float(j) * 7.), pp = (fract(cell) - .3 - .4 * h) * g; float rr = .45 + .95 * h.x * h.x; bub += smoothstep(rr + .5, rr - .4, length(pp)) * step(.60, h.y); } lc = mix(lc, vec3(1.), sat(bub) * sat(plume * 1.5) * .60); }
  r = mix(r, vec4(lc, .985), liq);
  { float rr = length(vec2(x / a, (y - surf) / ry)), ring = .5 + .5 * sin(rr * 11. - uT * 5.), jr = (jet + 2.5) / a, foamR = exp(-pow((rr - jr - .10 - .03 * sin(uT * 3.)) / .10, 2.)) * (.55 + .45 * smoothstep(.35, .7, nz(vec2(atan(y - surf, x) * .16, uT * .12)).a)), hole = exp(-pow(rr / max(jr, .12), 2.)); 
    vec3 dc = ramp(c, .66 + .26 * ring * live * smoothstep(1.05, .2, rr) - .16 * hole * arrived - .10 * smoothstep(.7, 1., rr), 0.); float here = sat((jw - abs(jx)) / px + .5) * smoothstep(px, -px, y - surf - ry * .18 - jw * .16 * sz) * arrived; r = mix(r, vec4(dc, .985), disc * (1. - here));
    r = mix(r, vec4(vec3(1., .99, .97), 1.), foamR * disc * arrived * live * mix(.72, .9, uLight) * (1. - here)); float line = smoothstep(1.15, .2, abs(y - front)) * inI * on_; r = mix(r, vec4(mix(c, vec3(1.), .82), 1.), line * .62);
    // the ring of foam where the stream goes in
    float fj = jet + 2.2 + .5 * sin(uT * 2.3), fx = clamp(x / fj, -1., 1.), fy = surf + ry * .62 * fj / a * 1.5 * sqrt(1. - fx * fx) - 1., fn = nz(vec2(x / 46. + uT * .07, uT * .05)).b, froth = smoothstep(1.7, .3, abs(y - fy) - 1.1 * fn) * step(abs(x), fj) * (.40 + .60 * fn); r = mix(r, vec4(mix(c, vec3(1.), .90), 1.), froth * arrived * inI * on_ * mix(.85, .7, thin)); }
  if (arrived > .5 && live > .2) for (int j = 0; j < 4; j++) { float fj = float(j), T = uT * (1.05 + .13 * fj) + fj * .37, id = floor(T), t = fract(T); vec2 h = h2(id + fj * 19. + uV.x); float side = mod(fj, 2.) * 2. - 1.; vec2 pp = vec2(side * (jet + 2. + (5. + 7. * h.x) * t), surf - (9. + 9. * h.y) * 4. * t * (1. - t) * mix(1., .6, thin)); float rr = mix(1.25, .85, thin) * (1. - .3 * t); float dd = length(vec2(x, y) - pp); r = mix(r, vec4(mix(c, vec3(1.), .7), 1.), sat((rr - dd) / px + .5) * inI * smoothstep(.95, .8, t)); }
  // the thick base: a lens of light in clear crystal
  { float inB = inO * (1. - inI) * smoothstep(fl - rad, fl - rad * .3, y), by = (y - fl - base * .46) / (base * .30), len = exp(-pow(x / (a * .66), 2.) * 1.3 - by * by), spk = exp(-pow((x + a * .34) / 4.5, 2.) - pow((y - fl - base * .40) / 1.3, 2.)), wetK = smoothstep(0., .1, lvl);
    vec3 bc = uLight < .5 ? cs * .20 + mix(cs, pale, .5) * len * (.25 + .60 * wetK) : mix(mix(vec3(.93, .965, 1.), cs, .16), mix(c, vec3(1.), .5), len * .75 * wetK); bc += vec3(1.) * spk * .7 * (.4 + .6 * wetK); r = mix(r, vec4(min(bc, vec3(1.)), uLight < .5 ? .75 : .92), inB); }
  // the front of the crystal: one tall window, its answer on the other side, fine edges and faint quarter marks
  float hy = smoothstep(top + 3., top + 16., y) * smoothstep(fl + 1., fl - 18., y), wl = smoothstep(-.86, -.76, q) * smoothstep(-.46, -.66, q) * hy, wr = smoothstep(.76, .82, q) * smoothstep(.90, .85, q) * hy, edge = smoothstep(1.25 * px + .35, .15, abs(sO + .5)) * below, ied = smoothstep(1.2, .1, abs(sI)) * below * smoothstep(top, top + 14., y);
  float mark = 0.; for (int i = 1; i < 4; i++) mark = max(mark, smoothstep(.85, .3, abs(y - (fl - H * float(i) * .25)))); mark *= smoothstep(a * .62, a * .66, x) * smoothstep(a * .95, a * .91, x);
  float lr = R * .155, mr = length(vec2(x / R, (y - top) / lr)), mk1 = length(vec2(x / (R * R), (y - top) / (lr * lr))), mouth = abs(mr * (mr - 1.) / max(mk1, 1e-4)), lipA = smoothstep(1.5, .5, mouth) * (y > top ? 1. : .5) * (1. + .6 * exp(-pow((q + .5) / .2, 2.)));
  if (uLight < .5) { r.rgb += vec3(1., .985, .955) * (wl * .30 + wr * .16) + mix(c, vec3(1.), .62) * (edge * .50 + ied * .10 + mark * .17 + lipA * .52); r.a = max(r.a, max(edge * .4, lipA * .4)); r.rgb = min(r.rgb, vec3(1.)); }
  else { r = mix(r, vec4(1.), sat(wl * .78 + wr * .5)); vec3 ink = mix(cs * .60, vec3(.12, .24, .42), .34); r = mix(r, vec4(ink, 1.), sat(edge * .46 + ied * .10 + mark * .20 + lipA * .44)); }
  float dim = uW.w; if (uLight < .5) o = vec4(r.rgb * dim, r.a) * uB.y; else o = mix(vec4(vec3(r.a), r.a), r, .35 + .65 * dim) * mix(.55, 1., dim) * uB.y;
}`;

// what a card shows over itself stays clear of the glass; the glass fades away around it
export const FS_HOLE = HEAD + `in vec2 vP; out vec4 o; uniform vec4 uR; uniform vec3 uQ; void main(){ vec2 q = abs(vP - uR.xy) - uR.zw + uQ.x; float d = min(max(q.x, q.y), 0.) + length(max(q, 0.)) - uQ.x; o = vec4(smoothstep(uQ.z, 0., d) * uQ.y); }`;
