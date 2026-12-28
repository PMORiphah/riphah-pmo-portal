// The drawing of the river of All Projects (yearsLayout.js lays it out, yearsRiver.js runs it). Every pixel knows its place
// along the flow, across its year's stream and across the whole river, and which project's strand it belongs to.
// Colours never blow out: a pixel is one value of light (0..1) looked up on a ramp of its own hue, from deep to pale.
export const MAX = 40, TW = 1024;      // years at most, and how finely the strands of one stream are kept

export const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC;
uniform vec2 uSize, uOff; uniform float uPad, uT, uSway, uYears; uniform vec4 uBand[${MAX}]; uniform vec3 uCol[${MAX}], uCol2[${MAX}];
out float vD, vH, vS, vK, vQ, vQs, vFrom, vTo, vPad; out vec2 vP; flat out float fBand, vPart; flat out vec2 fRow; flat out vec4 fB; flat out vec3 fC, fC2;
void main(){
  int b = aB.w < uYears - .5 ? int(aB.w + .5) : (int(aB.w + .5) - int(uYears + .5)) / 3; vec4 B = uBand[b]; float pad = uPad > 2. ? uPad * max(aC.w, B.z) : uPad, d = aA.x * (aA.y + pad);
  float still = smoothstep(0., 190., aC.y), sway = uSway * still * (2.3 * sin(aA.z * .0060 - uT * .50) + 1.3 * sin(aA.z * .0137 - uT * .83 + 1.7));
  vec2 p = aP.xy + aP.zw * ((pad < .4 ? 0. : d) + B.x * aB.z + sway) + uOff;      // a glow nobody can see takes no room
  vD = d; vH = aA.y; vS = aA.z; vK = aA.w; vQ = aB.x; vQs = aB.y; vFrom = aC.y; vTo = aC.z; vPad = pad; vP = p; fBand = float(b); vPart = step(uYears - .5, aB.w); fRow = vec2(aB.w, aC.x); fB = B; fC = uCol[b]; fC2 = uCol2[b];
  gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.);
}`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tN, tT, tM; uniform float uT, uYears, uPx, uLight, uFront, uFlow, uEnd, uMatching, uMatchMix, uHotMix, uHot, uSwell; uniform vec3 uGround, uRest, uPtr;
in float vD, vH, vS, vK, vQ, vQs, vFrom, vTo, vPad; in vec2 vP; flat in float fBand, vPart; flat in vec2 fRow; flat in vec4 fB; flat in vec3 fC, fC2; out vec4 o;
float sat(float v){ return clamp(v, 0., 1.); }
vec4 nz(vec2 p){ return texture(tN, p); }
float rnd(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 vivid(vec3 c, float k){ float l = dot(c, vec3(.3, .55, .15)); return clamp(mix(vec3(l), c, k), .012, 1.); }
float silk(float ph, float k){ return pow(.5 + .5 * sin(ph + .8 * sin(ph)), k); }
float swell(){ float x = vS - uSwell; return x > 0. ? exp(-x * x / 3200.) : exp(-x * x / 36000.); }
vec3 ramp(vec3 c, float L){
  vec3 cs = vivid(c, 1.16), deep, mid, hi;
  if (uLight < .5) { deep = pow(cs, vec3(1.5)) * .42; mid = cs; hi = mix(pow(cs, vec3(.42)), vec3(1., .99, .96), .36); }
  else { deep = pow(cs, vec3(1.6)) * .90; mid = mix(cs, vec3(1.), .04); hi = mix(pow(cs, vec3(.32)), vec3(1.), .50); }
  return mix(mix(deep, mid, smoothstep(0., .56, L)), hi, smoothstep(.54, 1.08, L)); }
`;

// The light a stream gives to the dark around it, or its shade on a pale ground.
export const FS_HALO = HEAD + `
void main(){
  float away = max(abs(vD) - vH, 0.), big = smoothstep(1., 14., vH), a = smoothstep(vPad, vPad * .35, away) * smoothstep(44., 130., uFront - vS) * smoothstep(0., 40., vFrom - 6.) * smoothstep(0., vPart > .5 ? uEnd + 1. : 46., vTo);
  float lit = fB.y * mix(1., .22, uMatching);
  if (uLight < .5) { a *= (exp(-away / 7.) * .30 + exp(-away / 24.) * .17) * mix(.42, 1., big) * min(lit, 1.25) * (1. + .5 * swell()); o = vec4(vivid(fC, 1.12) * a, 0.); }
  else { a *= (exp(-away / 5.) * .22 + exp(-away / 17.) * .13) * mix(.4, 1., big) * min(lit, 1.1); o = vec4(mix(fC, uGround * .35, .35) * .55 * a, a); }
}`;

export const FS_FLOW = HEAD + `
void main(){
  float px = uPx, h = vH, cover = sat((h + .4 - abs(vD)) / px + .5); if (cover <= 0.) discard;
  float w = 2. * h, y = vD + h, v = clamp(y / w, 0., .9995), Q = vQ + vD * vQs, part = vPart, Y = fRow.y + y, id = fBand * 7.31, s = vS - uT * uFlow;
  vec4 th = texelFetch(tT, ivec2(int(v * ${TW}.), int(fRow.x + .5)), 0); vec4 mk = vec4(0.); if (uMatching + uHot > .001) { float mv = (fRow.x + .5) / float(textureSize(tM, 0).y), md = .4 * px / w; mk = .34 * texture(tM, vec2(v, mv)) + .33 * (texture(tM, vec2(v - md, mv)) + texture(tM, vec2(v + md, mv))); }
  float tw = (th.y - th.x) * w, l = clamp((v - th.x) / max(th.y - th.x, 1e-6), 0., 1.), big = smoothstep(1.3, 4.2, tw), wide = smoothstep(2.5, 14., w);

  // folds of light that run with the flow, shared by the whole river; then the fine threads of each stream
  vec4 A = nz(vec2(s / 2100., Y / 1500. + .31)), B = nz(vec2((s - uT * 13.) / 900., Y / 520. + .62));
  float yy = Y + (A.g - .5) * 16. + (B.r - .5) * 6.;
  vec4 C = nz(vec2((s - uT * 20.) / 980., yy / 38.)), D = nz(vec2((s - uT * 34.) / 640., yy / 13.));
  float ph = Y * .088 + (A.r - .5) * 6. + (B.g - .5) * 2.8, f1 = silk(ph, 3.2) * smoothstep(.28, .82, A.b), f2 = silk(ph * 1.45 - (A.g - .5) * 7. + (C.g - .5) * 2.2 + uT * .09, 1.7) * smoothstep(.2, .86, B.a);
  float core = exp(-Q * Q * 1.7), L = .20 + .15 * core + .29 * f2 + .50 * f1 + ((C.r - .5) * .40 + (D.g - .5) * .24) * mix(.5, 1., wide);

  // the projects: each large one is a strand of its own, with a dark line on both sides
  float e = (v - th.w) * w, own = big * (th.z - .5) * smoothstep(0., 1.6 * px, min(l, 1. - l) * tw); L += own * .18 + big * (.17 * sin(3.1416 * l) - .07) - .24 * exp(-e * e / (1.1 * max(px, .6)));
  float ye = min(y, w - y); L -= .20 * smoothstep(1.9, .2, ye) * vK * wide; L = mix(max(L, .5) + .06, L, smoothstep(1.4, 5., w));

  // points of light that ride with the water, each on its own thread
  float gl = 0.; for (int j = 0; j < 2; j++) { float fj = float(j), g = 5.4 + 3.2 * fj, row = floor(yy / g), r = rnd(vec2(row, id + fj * 9.)), P = 300. + 130. * r, X = (vS - uT * (74. + 62. * r)) / P + r * 7., c = floor(X), on = step(.50 + .18 * fj, rnd(vec2(c * 1.7 + fj, row + id))), x = (fract(X) - .72) * P, ty = (fract(yy / g) - .5) * g;
    gl += on * exp(-x * x / (x > 0. ? 9. : 2600.)) * exp(-ty * ty / (.55 + .4 * px)) * (x > 0. ? 1. : .75); }
  L += gl * .34 + swell() * (.10 + .16 * core) + uPtr.z * .20 * exp(-dot(vP - uPtr.xy, vP - uPtr.xy) / 5200.);
  L += smoothstep(.05, .0, abs(Q + .945)) * .22 * vK;                              // the far bank catches the light

  vec3 c = mix(fC, fC2, sat(.5 * (B.b - .3) + .55 * (own + .15 * big) + .3 * f1)), col = ramp(c, L); col += (uLight < .5 ? .26 : .34) * sat(gl) * vec3(1., .98, .94);
  // what is not asked for goes quiet, what is asked for keeps its light
  float found = mix(1., mix(mk.g, mk.r, uMatchMix), uMatching), hot = mix(mk.a, mk.b, uHotMix), lit = fB.y * mix(.13, 1.08, found) * mix(1., .62, uHot * (1. - hot));
  // (in the dark: its body sinks away and only fine threads in its own clear hue stay; gold, which turns brown on navy, sinks most)
  float warm = sat((c.r - c.b) * 1.3); vec3 q = uLight < .5 ? mix(uGround, ramp(c, min(L * .8 + .12, .6)), mix(.15, .06, warm) + mix(.42, .46, warm) * smoothstep(.34 + .14 * warm, .86 + .04 * warm, L)) : mix(uGround, mix(uRest, c, .22), .13 + .11 * (1. - L)); col = mix(q, col, uLight < .5 ? smoothstep(.1, 1., lit) : sat(lit)); col += max(lit - 1., 0.) * .30 * c;
  col = mix(col, uLight < .5 ? mix(ramp(c, 1.02), vec3(1.), .30) : ramp(c, .16), hot * (.72 + .2 * sin(3.1416 * v)));

  // the first time: the strands run down to today one by one, each with a bright tip. A stream begins as loose threads.
  float lag = (C.a * .6 + D.b * .4) * 90. * wide, gap = uFront - vS - lag; float a = cover * smoothstep(-1.5, 3., gap); col = mix(col, mix(c, vec3(1.), uLight < .5 ? .70 : .30), exp(-max(gap, 0.) / 34.) * .85);
  float loose = (C.b * .6 + D.r * .4) * wide;
  a *= part > .5 ? smoothstep(2., 50., vFrom) * (uEnd > 0. ? smoothstep(0., uEnd * .8, vTo - loose * uEnd * .55) : 1.) : smoothstep(0., 13., vFrom - 3. - (D.r * .5 + C.b * .5) * 40. * wide);
  if (uLight < .5) a *= 1. - .7 * (1. - smoothstep(.1, 1., lit)) * (1. - smoothstep(.3, .8, L)) * (1. - hot) * warm;   // quiet gold lets a look's own picture through: on Monsoon it was a black pipe
  o = vec4(col * a, a);
}`;
