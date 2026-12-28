// The drawing of the phone tour's stage (stage.js lays the objects out and runs the clock). Every object is one of four
// things: a rounded slab (which, by its radii, is also a card, a coin, a pill or a ball), a flat mark lying on something
// (light, shadow, ring, tick), a tube along a path, or something turned on a lathe (a glass vessel, the liquid in it).
//
// Light: one studio for all looks (a wide soft lamp above left, a tall strip on the right, a thin lamp behind), with the
// air, the floor and the lamps' colour given by the look. Colours are mixed as light on light, so they never blow out.

const HEAD = `#version 300 es
precision highp float; precision highp int;
float sat(float v){ return clamp(v, 0., 1.); }
`;

const LIGHT = `
uniform vec3 uEye, uSky, uHor, uGnd, uKey, uRim; uniform vec4 uLook;   // uLook: dark look, gloss, how strong a mirror image is (0 = the real thing), clock
uniform vec2 uFade;                                                   // device pixels: where the picture has melted into the page, and where it is whole
vec3 scr(vec3 a, vec3 b){ return 1. - (1. - a) * (1. - clamp(b, 0., 1.)); }
float lum(vec3 c){ return dot(c, vec3(.3, .55, .15)); }
vec3 vivid(vec3 c, float k){ return clamp(mix(vec3(lum(c)), c, k), .008, 1.); }
vec3 ramp(vec3 c, float L){
  vec3 deep = pow(c, vec3(1.5)) * mix(.80, .46, uLook.x), hi = mix(pow(c, vec3(.36)), vec3(1.), .42);
  return mix(mix(deep, c, smoothstep(0., .55, L)), hi, smoothstep(.55, 1.08, L)); }
float lamp(vec3 d, vec3 K, vec2 s, float e){ float z = dot(d, K); if (z < .03) return 0.; vec3 X = normalize(vec3(K.z, 0., -K.x)), Y = cross(K, X);
  vec2 q = abs(vec2(dot(d, X), dot(d, Y)) / z) - s; return smoothstep(e, -e, max(q.x, q.y)); }
const vec3 K1 = vec3(-.500, .731, .464), K2 = vec3(.914, .183, .362), K3 = vec3(.12, .52, -.846);
vec3 air(vec3 d){ return mix(mix(uGnd, uHor, smoothstep(-.8, .02, d.y)), uSky, smoothstep(.02, .8, d.y)); }
vec3 lamps(vec3 d, float e){ return uKey * lamp(d, K1, vec2(.62, .34), .05 + e) + uRim * (lamp(d, K2, vec2(.11, .85), .04 + e) * .9 + lamp(d, K3, vec2(.8, .16), .06 + e) * .7); }

// kind: 0 glass · 1 metal · 2 porcelain · 3 light · 4 glass ball · 5 paper · 6 clear glass, only its shine (6.5: a soft rim, no lamps in it) · 7 liquid (l: place in the vessel) · 8 falling liquid · d: how far inside the edge of its face this point lies (0 at the edge, then negative)
vec4 shade(vec3 N, vec3 V, vec3 c, vec3 e, float kind, float a, float glow, float face, float d, vec2 q, vec3 l){
  float nv = sat(dot(N, V)), fr = pow(1. - nv, 4.), bev = 1. - face, up = q.y * .5 + .5; vec3 R = reflect(-V, N), col;
  if (kind > 7.7) {                                                   // falling liquid: a curtain of fine streams
    float an = atan(l.x, l.z), f = l.y * 1.6 + uLook.w * 3.4, s1 = sin(an * 9. + sin(f * .9 + an * 3.) * .8) * .5 + .5, s2 = sin(an * 23. + f * 1.7) * .5 + .5, s3 = smoothstep(.55, 1., sin(f * 2.3 + sin(an * 5.) * 2.4) * .5 + .5), s = s1 * .6 + s2 * .22 + s3 * .45;
    col = mix(ramp(c, .40 + .34 * s), vec3(1.), .30 * s * s); a *= sat(.30 + .62 * s); }
  else if (kind < .5) {                                                    // thick glass: light gathers along its edges, the calm face lets the colour speak
    float pale = smoothstep(.72, .95, min(c.r, min(c.g, c.b))), in1 = exp(d / .045), in2 = exp(d / .30), flat_ = smoothstep(.35, .8, face);
    float sheen = smoothstep(.0, .5, up * .9 - q.x * .28 - .36 + sin(uLook.w * .45) * .10) * smoothstep(1.32, .6, up - q.x * .4);
    float L = mix(.34 + .62 * smoothstep(-.35, .95, N.y) - .16 * N.x, .33 + .17 * up + .20 * in2 + .20 * in1 + .13 * sheen * uLook.y, flat_);
    col = ramp(c, mix(L, .50 + .06 * (L - .3), pale)); col = mix(col, e, pale * flat_ * (in1 * .30 + in2 * .10)); col = mix(col, mix(col, e, .62), pale * (1. - flat_) * smoothstep(.9, -.4, N.y));
    vec3 rimc = mix(e, vec3(1.), .25 + .35 * smoothstep(.1, 1., N.y - N.x * .3)); float edge = smoothstep(.06, .30, bev) * smoothstep(.98, .60, bev);
    col = mix(col, rimc, edge * (.40 + .55 * smoothstep(-.8, .8, N.y - N.x * .4)) * mix(1., .85, pale));
    col = scr(col, lamps(R, .02) * mix(.16 + .8 * fr, .85, edge) * uLook.y + air(R) * fr * .45); a = mix(a, 1., sat(edge * .8 + fr * .5 + in1 * .3)); }
  else if (kind < 1.5) {                                              // polished metal
    vec3 en = air(R) * .85 + lamps(R, .03) * 1.15; float L = lum(en) + .16 * N.y;
    col = mix(c * .20, c * 1.02, smoothstep(.04, .55, L)); col = mix(col, mix(c, vec3(1., .985, .95), .72), smoothstep(.55, 1.15, L)); col = scr(col, c * fr * .5); }
  else if (kind < 2.5) {                                              // glazed porcelain or lacquer
    float L = .5 + .5 * dot(N, normalize(vec3(-.42, .78, .48))); col = mix(c * mix(vec3(.60, .66, .76), vec3(.34, .40, .52), uLook.x), c, smoothstep(.10, .86, L));
    col = mix(col, e, fr * .55); col = scr(col, lamps(R, .03) * (.42 + .5 * fr) * uLook.y); }
  else if (kind < 3.5) { col = mix(c, vec3(1.), .28 * nv * uLook.x); }
  else if (kind < 4.5) {                                              // a ball of coloured glass: light enters above left and gathers below right
    vec3 T = refract(-V, N, .70); float sw = smoothstep(.15, .75, sin(l.x * 4.2 + sin(l.y * 5. + l.z * 2.) * 1.4) * .5 + .5);
    float L = .20 + .62 * smoothstep(-.15, 1., dot(N, normalize(vec3(.40, -.62, .60)))) + .20 * sw * nv - .20 * smoothstep(.55, 0., nv) + .10 * lum(air(T));
    col = ramp(c, L); col = scr(col, lamps(R, .02) * .95 + air(R) * fr * .6); col = scr(col, mix(c, vec3(1.), .6) * smoothstep(.30, .02, nv) * .45); a = mix(a, 1., fr); }
  else if (kind > 6.7) {                                              // liquid, lit from below right; its surface is a pale disc with a bright edge
    float top = smoothstep(.75, .95, N.y), sw = smoothstep(.1, .8, sin(l.x * 3.1 + sin(l.y * 4. - uLook.w * .9) * 1.3 + uLook.w * .5) * .5 + .5);
    float L = .20 + .34 * smoothstep(-.2, 1., dot(N, normalize(vec3(.46, -.30, .70)))) + .17 * sw * nv - .20 * smoothstep(.5, 0., nv) + .10 * smoothstep(-.2, .9, l.x * .3) + .11 * uLook.x;
    float rp = sin(length(l.xz * vec2(1., 1.4)) * 9. - uLook.w * 2.2) * .5 + .5; col = mix(ramp(c, L), ramp(c, .56 + .24 * rp), top); col = scr(col, lamps(R, .06) * .22 * (1. - top)); }
  else if (kind > 5.5) {                                              // clear glass
    vec3 h = lamps(R, .02); float hl = max(h.r, max(h.g, h.b)), wall = pow(1. - nv, 2.2); if (kind > 6.2) hl *= .10; col = mix(mix(ramp(c, .30), mix(mix(c, e, .5), vec3(1.), .35), uLook.x), vec3(1.), hl * .85); a = sat(a * .35 + wall * mix(.46, .62, uLook.x) + hl * mix(.55, .75, uLook.x)); }
  else { float L = .5 + .5 * dot(N, normalize(vec3(-.30, .62, .74))); col = c * mix(.80, 1.02, smoothstep(.2, .95, L)); col = mix(col, e, smoothstep(.2, .9, bev) * .5); }
  return vec4(mix(col, mix(c, vec3(1.), .12), glow), a); }
vec4 finish(vec3 col, float a, float y){
  float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; col += d / 255.;
  if (uLook.z > 0.) a *= uLook.z * exp(y * .62) * step(y, .02);
  a *= smoothstep(uFade.x, uFade.y, gl_FragCoord.y); return vec4(clamp(col, 0., 1.) * a, a); }
`;

// uPlace: where the card stands (x), and how it is turned while the finger drags it (cos, sin); w = -1 draws its mirror image
const PLACE = `uniform mat4 uVP; uniform vec4 uPlace;
vec3 place(vec3 p){ p.xz = vec2(uPlace.y * p.x + uPlace.z * p.z, -uPlace.z * p.x + uPlace.y * p.z); p.x += uPlace.x; p.y *= uPlace.w; return p; }
vec3 turn(vec3 n){ n.xz = vec2(uPlace.y * n.x + uPlace.z * n.z, -uPlace.z * n.x + uPlace.y * n.z); n.y *= uPlace.w; return n; }
`;

export const SLAB_VS = `${HEAD}${PLACE}
layout(location=0) in vec4 aK; layout(location=1) in vec3 aB;
layout(location=2) in vec4 iX; layout(location=3) in vec4 iY; layout(location=4) in vec4 iZ; layout(location=5) in vec4 iS;
layout(location=6) in vec4 iP; layout(location=7) in vec4 iC; layout(location=8) in vec4 iE; layout(location=9) in vec4 iU;
out vec3 vN, vP, vL; out vec2 vQ; out float vF; flat out vec4 fC, fE, fP, fU, fS;
void main(){
  vec2 dir = aK.xy * aK.zw, q = aK.xy * (iS.xy - iS.w) + (iS.w - iP.x + iP.x * aB.x) * dir; if (aK.x == 0.) q = vec2(0.);
  vec3 p = vec3(q, aB.z * (iS.z - iP.x) + iP.x * aB.y), n = aK.x == 0. ? vec3(0., 0., aB.z) : vec3(dir * aB.x, aB.y);
  vP = place(vec3(dot(iX.xyz, p) + iX.w, dot(iY.xyz, p) + iY.w, dot(iZ.xyz, p) + iZ.w));
  vN = turn(vec3(dot(iX.xyz, n), dot(iY.xyz, n), dot(iZ.xyz, n))); vL = p / iS.xyz; vQ = p.xy / iS.xy; vF = n.z; fC = iC; fE = iE; fP = iP; fU = iU; fS = iS;
  gl_Position = uVP * vec4(vP, 1.); }`;

export const SLAB_FS = `${HEAD}${LIGHT}
uniform sampler2D uTex; in vec3 vN, vP, vL; in vec2 vQ; in float vF; flat in vec4 fC, fE, fP, fU, fS; out vec4 o;
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP); vec2 b = abs(vQ * fS.xy) - fS.xy + fS.w; float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - fS.w;
  vec4 s = shade(N, V, fC.rgb, fE.rgb, fP.y, fP.z, fP.w, abs(vF), min(d + fP.x, 0.), vQ, vL);
  if (fE.a > 0. && vF > .2) { vec2 uv = fU.xy + (vec2(vQ.x, -vQ.y) * .5 + .5) * fU.zw; vec4 t = texture(uTex, uv) * fE.a; s.rgb = s.rgb * (1. - t.a) + t.rgb; s.a = max(s.a, t.a); }
  s.rgb *= fC.a; o = finish(s.rgb, s.a, vP.y); }`;

export const MARK_VS = `${HEAD}${PLACE}
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iO; layout(location=2) in vec4 iR; layout(location=3) in vec4 iT;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iV; layout(location=7) in vec4 iW;
out vec2 vQ; out vec3 vP; flat out vec4 fA, fB, fV, fW; flat out vec3 fK;
void main(){ vQ = aQ; vP = place(iO.xyz + iR.xyz * aQ.x + iT.xyz * aQ.y); fA = iA; fB = iB; fV = iV; fW = iW; fK = vec3(iO.w, iR.w, iT.w); gl_Position = uVP * vec4(vP, 1.); }`;

// kinds of mark (fK.x): 0 glow · 1 gauge ring · 2 tick · 3 soft shadow · 4 bar · 5 arched doorway of light · 6 beam · 7 heartbeat · 8 spark · 9 rain · 10 water light · 11 disc of light · 12 picture · 13 smile (the assistant's eyes) · 14 cross · 15 heart of glass
export const MARK_FS = `${HEAD}${LIGHT}
uniform sampler2D uTex; in vec2 vQ; in vec3 vP; flat in vec4 fA, fB, fV, fW; flat in vec3 fK; out vec4 o;
float aa(float d){ return sat(.5 - d / max(fwidth(d), 1e-5)); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 u = p - a, v = b - a; return length(u - v * sat(dot(u, v) / dot(v, v))); }
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
// a warm light laid over a pale page would stain it brown: there it is white in the middle, and light yellow round it
vec4 warm(vec3 c, float r){ float w = (1. - uLook.x) * smoothstep(.08, .24, c.g - c.b) * smoothstep(-.02, .10, c.r - c.g); return vec4(mix(c, mix(vec3(1., .99, .95), mix(c, vec3(1., .91, .62), .62), smoothstep(.05, .6, r)), w), 1. - .30 * w); }
float net(vec2 p){ vec2 i = floor(p), f = p - i; float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), r = g + .5 + .42 * sin(uLook.w * .7 + 6.283 * h2(i + g)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else b = min(b, d); } return sqrt(b) - sqrt(a); }
float beat(float x){ x = fract(x); return .10 * exp(-pow((x - .30) / .035, 2.)) - .16 * exp(-pow((x - .42) / .013, 2.)) + .92 * exp(-pow((x - .46) / .017, 2.)) - .34 * exp(-pow((x - .505) / .017, 2.)) + .17 * exp(-pow((x - .66) / .05, 2.)); }
void main(){
  int k = int(fK.x + .5); float w = fK.y, v = fK.z, a = 0., r = length(vQ); vec3 col = fA.rgb;
  if (k == 0) { a = exp(-r * r * mix(4.6, 9., w)) - .008; a *= smoothstep(1., .7, r); vec4 l = warm(col, r); col = l.rgb; a *= l.a; }
  else if (k == 1) { float d = abs(r - .84) - w, an = atan(vQ.x, vQ.y) / 6.28318; an = an < 0. ? an + 1. : an; vec2 e = .84 * vec2(sin(6.28318 * v), cos(6.28318 * v));
    float on = max(aa(d) * step(an, v), aa(min(length(vQ - e), length(vQ - vec2(0., .84))) - w) * step(.001, v)), tr = aa(d) * fB.a; on = v > .999 ? aa(d) : on;
    col = mix(fB.rgb, fA.rgb, on); a = max(on, tr); col = scr(col, vec3(.22) * on * smoothstep(w, -w, r - .84 - w * .3)); }
  else if (k == 2) { vec2 A = vec2(-.52, .02), B = vec2(-.14, -.38), C = vec2(.56, .44); float l1 = .38, t1 = sat(v / l1), t2 = sat((v - l1) / (1. - l1)); float d = seg(vQ, A, mix(A, B, max(t1, .001))); if (t2 > 0.) d = min(d, seg(vQ, B, mix(B, C, t2))); a = aa(d - w) * step(.004, v); }
  else if (k == 3) { vec2 q = abs(vQ * fV.xy) - (fV.xy - fV.z * 2.2 - fV.w); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - fV.w; a = smoothstep(fV.z * 2.1, -fV.z * .9, d); a *= a; }
  else if (k == 4) { vec2 p = vQ * fV.xy; float h = fV.y, x0 = -fV.x + h, x1 = mix(x0, fV.x - h, sat(v)); float tr = aa(length(p - vec2(clamp(p.x, x0, fV.x - h), 0.)) - h) * fB.a, on = aa(length(p - vec2(clamp(p.x, x0, x1), 0.)) - h) * step(.002, v);
    col = mix(fB.rgb, fA.rgb, on); col = scr(col, vec3(.26) * on * smoothstep(-.2, .9, vQ.y)); a = max(on, tr); }
  else if (k == 5) { vec2 p = vQ * fV.xy; float cy = fV.y - fV.x, d = p.y > cy ? length(p - vec2(0., cy)) - fV.x : abs(p.x) - fV.x; a = aa(d); float in_ = sat(-d / fV.x), hy = sat(vQ.y * .5 + .5);
    float ray = .5 + .5 * sin((p.x / (1.2 + hy)) * 9. + sin(uLook.w * .4) * 1.4), br = .5 + .5 * sin(uLook.w * .9);
    float core = exp(-pow(p.x / (fV.x * .62), 2.)) * smoothstep(-.35, .55, hy); col = mix(fB.rgb, fA.rgb, sat(.18 + .82 * core + .10 * ray * hy + .05 * br)); col = mix(col, vec3(1., .985, .94), sat(core * core * (.80 + .10 * br) * v)); col *= mix(.80, 1., smoothstep(0., .22, in_)); }
  else if (k == 6) { float x = vQ.x / mix(fV.x, 1., .5 - .5 * vQ.y); a = exp(-x * x * 3.2) * smoothstep(-1., -.1, vQ.y) * smoothstep(1.02, .75, vQ.y) * smoothstep(1., .7, abs(vQ.x)); vec4 l = warm(col, abs(x)); col = l.rgb; a *= l.a; }
  else if (k == 7) { float x = vQ.x * .5 + .5, u = x * w, y = beat(u) * .9 - .12, dy = (beat(u + .002) - beat(u - .002)) / .004 * .9 * w * .5, asp = fV.x; float d = abs(vQ.y - y) / sqrt(1. + dy * dy / (asp * asp)); float ln = aa(d - fV.y), gl = exp(-d * d / (fV.y * fV.y * 26.)); float hd = fract(v), back = fract(hd - x + 1.); float on = smoothstep(.80, 0., back); a = (ln + gl * .45) * mix(.16, 1., on) * smoothstep(1., .92, abs(vQ.x)); col = mix(col, vec3(1.), ln * smoothstep(.10, 0., back) * .8); }
  else if (k == 8) { vec2 q = abs(vQ); float s = max(0., 1. - pow(q.x, .55) - pow(q.y, .55) * 1.0); a = s * 1.6 + exp(-r * r * 26.) * .9; a = min(a, 1.) * smoothstep(1., .6, r); }
  else if (k == 9) { a = exp(-vQ.x * vQ.x * 5.) * smoothstep(-1., .7, vQ.y) * smoothstep(1., .8, vQ.y); }
  else if (k == 10) { vec2 p = vP.xz * w; float n = net(p), m = net(p * .53 + 7.3); a = (exp(-n * n * 90.) * .75 + exp(-n * n * 14.) * .28 + exp(-m * m * 60.) * .45) * smoothstep(1., .25, r); }
  else if (k == 11) { a = smoothstep(1., .84, r) * (.70 + .30 * smoothstep(.45, .88, r)); }
  else if (k == 12) { vec4 t = texture(uTex, fV.xy + (vec2(vQ.x, -vQ.y) * .5 + .5) * fV.zw); o = vec4(t.rgb, t.a) * fA.a * smoothstep(uFade.x, uFade.y, gl_FragCoord.y) * (uLook.z > 0. ? uLook.z * exp(vP.y * .62) : 1.); return; }
  else if (k == 13) { vec2 p = vec2(vQ.x, vQ.y); float d = v > .5 ? seg(p, vec2(-.62, 0.), vec2(.62, 0.)) : abs(length(p - vec2(0., -.62)) - .92) + max(0., -.02 - p.y) * 1.6; float ln = aa(d - w), gl = exp(-d * d * 14.); a = max(ln, gl * .42); col = mix(col, vec3(1.), ln * .35); }
  else if (k == 14) { vec2 q = abs(vQ); q = q.x > q.y ? q : q.yx; vec2 e = q - vec2(.86 - w * .4, w * .6); a = aa(length(max(e, 0.)) + min(max(e.x, e.y), 0.) - w * .4); }
  else if (k == 15) {                                                 // the round heart (x2 + 9/4 z2 + y2 - 1)3 = x2 y3 + 9/80 z2 y3, seen from the front: feel for its surface, then light it
    vec2 p = vQ * 1.32 + vec2(0., .12); float x2 = p.x * p.x, y3 = p.y * p.y * p.y, b = x2 + p.y * p.y - 1., f = b * b * b - x2 * y3, lo = 0., hi = .9; a = aa(f);
    for (int i = 0; i < 11; i++) { float z = (lo + hi) * .5, q = b + 2.25 * z * z; if (q * q * q - (x2 + .1125 * z * z) * y3 < 0.) lo = z; else hi = z; }
    float q = b + 2.25 * lo * lo; vec3 N = normalize(vec3(p.x * (6. * q * q - 2. * y3), p.y * (6. * q * q - (3. * x2 + .3375 * lo * lo) * p.y), lo * (13.5 * q * q - .225 * y3) + 1e-4));
    col = shade(N, vec3(0., 0., 1.), fA.rgb, fB.rgb, 4., 1., 0., 1., -1., vec2(0.), vec3(p, lo) * .8).rgb; }
  a *= fA.a; if (uLook.z > 0.) a *= uLook.z * exp(vP.y * .62);
  a *= smoothstep(uFade.x, uFade.y, gl_FragCoord.y); o = vec4(clamp(col, 0., 1.) * a, a * (1. - fW.x)); }`;

export const TUBE_VS = `${HEAD}${PLACE}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aS; uniform mat4 uM; out vec3 vN, vP, vL; out float vS;
void main(){ vL = aP; vP = place((uM * vec4(aP, 1.)).xyz); vN = turn(mat3(uM) * aN); vS = aS; gl_Position = uVP * vec4(vP, 1.); }`;
export const TUBE_FS = `${HEAD}${LIGHT}
in vec3 vN, vP, vL; in float vS; out vec4 o; uniform vec4 uC, uE, uT; uniform vec2 uCut;   // uC: colour, opacity · uE: edge colour, kind · uT: length, a light that runs along it (place, reach, strength)
void main(){ if (vS < uCut.x * uT.x || vS > uCut.y * uT.x) discard; vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(uEye - vP); vec4 s = shade(N, V, uC.rgb, uE.rgb, uE.a, uC.a, 0., 1., -1., vec2(0.), uE.a > 6.7 ? vL : N);
  if (uT.w > 0.) { float x = (vS - uT.y * uT.x) / uT.z; s.rgb = mix(s.rgb, mix(uC.rgb, vec3(1.), .7), uT.w * exp(-x * x)); }
  o = finish(s.rgb, s.a, vP.y); }`;
