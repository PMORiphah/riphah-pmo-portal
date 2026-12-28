// The drawing of the Simulation's set (artEngine.js runs it): a hall at night, arches of glass with gold light running up them, still water in front.
// Two passes: the air (small and soft) and the picture (sharp: arches and water). Every pixel of light is one value looked up on a ramp of its own hue,
// from deep to pale, so gold stays gold however bright it gets.

export const VS = `#version 300 es
void main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tN; uniform vec2 uS; uniform float uT, uFloor; out vec4 o;
float sat(float v){ return clamp(v, 0., 1.); }
`;

// ---- the air: deep navy, a cool light far behind over the water, slow curtains of it rising into the dark ----
export const FS_AIR = HEAD + `
uniform float uK; uniform vec4 uBlue, uCalm;
void main(){
  vec2 p = vec2(gl_FragCoord.x, uS.y / uK - gl_FragCoord.y) * uK, q = p / uS.y; float fl = uFloor / uS.y, t = uT, up = clamp(1. - q.y / fl, 0., 1.4);
  float calm = 1. - uCalm.w * exp(-dot((p - uCalm.xy) / uCalm.z, (p - uCalm.xy) / uCalm.z)), x = (p.x - uBlue.x) / uBlue.y, near = exp(-x * x);
  vec4 A = texture(tN, vec2(q.x * .30 + t * .0030, .20 + q.y * .05)), B = texture(tN, vec2(q.x * .74 - t * .0042, .66 + q.y * .09 + t * .0011)), M = texture(tN, vec2(q.x * .17 - t * .0036, q.y * .34 + t * .0021));
  float folds = smoothstep(.25, 1., A.r) * .7 + smoothstep(.35, 1., B.g) * .45, rise = exp(-up * 2.3) * (1. - exp(-up * 9.));
  vec3 c = mix(vec3(.024, .070, .165), vec3(.008, .021, .056), pow(up, .6));
  c += vec3(.045, .215, .590) * exp(-up * 5.2) * (.50 + .70 * M.b) * (.40 + .60 * near) * uBlue.z;
  c += vec3(.030, .150, .420) * folds * rise * (.30 + .70 * near) * uBlue.w;
  o = vec4(c * calm + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);
}`;

// ---- the picture ----
export const FS_SET = HEAD + `
uniform sampler2D tA; uniform float uPx;
uniform vec4 uArch;            // the great arch: centre, half width, how far it is drawn (0 to 1), its light
uniform vec2 uTube;            // thickness of its glass (px), length of its legs (half widths)
uniform float uFlare; uniform vec2 uRings, uIn;   // the spark at its tip; the ripples of light around it and where they begin at the left; inside it: how dark, how much light rises from the water
uniform vec4 uRow; uniform vec2 uRowT; uniform vec4 uWin[6];   // six arches in a row: first centre, pitch, half width, light; thickness, legs; each: drawn, lit, hover, -
const float TH = 0.9250, DL = 0.2793, R2 = 3.0577, TIP = 1.4005, BEND = 0.7986; const vec2 C2 = vec2(2.4420, 3.2406);   // the crest's own outline: a leg, a round shoulder, a flame tip
float total(float leg){ return leg + TH + R2 * DL; }
// how far the arch's line is (+ outside), how far along it from the foot, and the same distance with the tip rounded off (for light); in half widths, y up from the water
vec3 arch(vec2 p, float leg){
  p.x = abs(p.x); vec2 a = vec2(p.x, p.y - leg), b = a - C2; float tip = length(a - vec2(0., TIP));
  float across = p.y < leg ? 1. : a.y < BEND ? sqrt(1. - a.y * a.y) : a.y < TIP ? C2.x - sqrt(R2 * R2 - b.y * b.y) : -1., sg = p.x < across ? -1. : 1.;
  vec3 r = vec3(length(vec2(p.x - 1., p.y - clamp(p.y, 0., leg))), clamp(p.y, 0., leg), 0.); r.z = r.x;
  float ta = atan(a.y, a.x), d = abs(length(a) - 1.); if (ta > 0. && ta < TH && d < r.x) r = vec3(d, leg + ta, d);
  float tb = atan(-b.y, -b.x); d = abs(R2 - length(b)); if (tb < TH && tb > TH - DL && d < r.x) r = vec3(d, leg + TH + R2 * (TH - tb), d);
  float j = length(a - vec2(.6018, BEND)); if (j < r.x) r = vec3(j, leg + TH, j);   // where shoulder and flame meet
  if (tip < r.z) { r.z = tip; r.y = leg + TH + R2 * DL; r.x = tb <= TH - DL && tb > TH - DL - .12 ? d : tip; }
  return vec3(r.x * sg, r.y, r.z * sg); }
// gold light in the air: it takes the blue away before it adds itself, so it never turns grey or pink
vec3 glow(vec3 c, float a){ a = min(a, 1.); float q = 1. - a; return c * q * q * q + mix(vec3(.92, .38, .04), vec3(1., .82, .46), a) * a * mix(.72, 1., a); }
vec3 ramp(float L){ return mix(mix(vec3(.30, .135, .020), vec3(.93, .585, .165), smoothstep(0., .58, L)), vec3(1., .955, .80), smoothstep(.52, 1.04, L)); }
// a tube of glass with light running through it: d across (px), s along (px), front = how far the light has come (px)
vec4 tube(float d, float s, float R, float front, float light, float seed){
  float ad = abs(d), cover = sat((R - ad) / uPx + .5); if (cover <= 0.) return vec4(0.);
  float W = clamp(R * .17, 1.1, 3.4), H = R - W, p = clamp(d / H, -1., 1.), z = sqrt(max(0., 1. - p * p)), q = clamp(d / R, -1., 1.), wet = sat((H - ad) / uPx + .5) * smoothstep(-1.5, 1.5, front - s + z * H * .5);
  float Y = asin(p * .995) * .6366, X = s - uT * 34.;
  vec4 A = texture(tN, vec2(X / 900., Y * .10 + seed)), B = texture(tN, vec2((X - uT * 14.) / 380., Y * .22 + seed + .4));
  float ph = Y * 6. + (A.r - .5) * 11. + (B.g - .5) * 3., f1 = pow(.5 + .5 * sin(ph + .8 * sin(ph)), 3.) * smoothstep(.28, .8, A.b), f2 = pow(.5 + .5 * sin(ph * 1.4 + A.g * 8.), 1.7);
  float edge = smoothstep(.62, 1., abs(p)), L = .30 + .22 * exp(-p * p * 2.2) + .28 * f2 + .52 * f1 * (.3 + .7 * z) - .20 * edge;
  L += exp(-abs(front - s) / 26.) * .5 + (light - 1.) * .25;
  vec3 col = ramp(L) * min(light * 1.05, 1.);
  float wander = texture(tN, vec2(s / 700. - uT * .013, .13 + seed)).a, win = smoothstep(.20, .02, abs(q + .50)) * (.35 + .65 * smoothstep(.2, .75, wander)), low = smoothstep(.07, .01, abs(q - .80)) * .5;
  float rim = smoothstep(1.35, .15, abs(R - .7 - ad) / max(uPx, .8));
  vec4 r = vec4(vec3(.20, .30, .46) * (.10 + .22 * pow(abs(q), 4.)), .30); r = mix(r, vec4(col, 1.), wet);
  r.rgb += vec3(1., .97, .90) * win * mix(.20, .50, wet) + mix(vec3(.55, .68, .88), vec3(1., .90, .66), wet) * (rim * mix(.42, .60, wet) + low * .25);
  return vec4(min(r.rgb, 1.) , max(r.a, rim * .6)) * cover; }
// what the arches add around themselves (light in the air), and their glass; soft: seen through the water, only their light matters
vec3 scene(vec2 p, float soft){
  vec3 c = texture(tA, vec2(p.x / uS.x, 1. - p.y / uS.y)).rgb; float t = uT;
  if (uArch.w > .003 && uArch.y > 1.) { float W = uArch.y, k = W / 300.; vec3 g = arch(vec2(p.x - uArch.x, uFloor - p.y) / W, uTube.y); float d = g.x * W, s = g.y * W, S = total(uTube.y) * W, front = uArch.z * (S + 40.) - 10., R = uTube.x * mix(.72, 1., smoothstep(0., uTube.y + .25, g.y)), e = max(abs(g.z) * W - R, 0.), on = smoothstep(-30., 60., front - s) * uArch.w;
    if (g.z > 0.) { float far = g.z * W / k, wave = mod(t * 30., 420.) - 40.; vec3 ring = vec3(0.); for (int i = 0; i < 4; i++) { float at = 44. + 46. * float(i) + 9. * float(i * i), hot = exp(-pow((at - wave) / 42., 2.)); ring += mix(vec3(.24, .47, .88), vec3(1., .70, .28), hot) * smoothstep(1.25 * uPx + .35, .2, abs(far - at) * k) * (.30 - .055 * float(i)) * (1. + 1.6 * hot); } c += ring * uRings.x * uArch.w * smoothstep(uRings.y, uRings.y + 90., p.x); }
    else { float y = (uFloor - p.y) / W, x = (p.x - uArch.x) / W; vec4 n = texture(tN, vec2(x * .16 + .3 + t * .0040, y * .12 - t * .010)), m = texture(tN, vec2(x * .34 - t * .0060, y * .20 - t * .016));
      c = mix(c, mix(vec3(.020, .060, .150), vec3(.011, .032, .084), sat(y / 1.5)) * (.8 + .4 * m.b), uIn.x);
      float bed = exp(-y * mix(2.9, 1.7, n.r) - x * x * .5); c = glow(c, uIn.y * uArch.w * (bed * bed * .62 + bed * .26 * m.g)); }
    c = glow(c, on * (exp(-e / (8. * k)) * .50 + exp(-e / (30. * k)) * .20));
    float tip = length(vec2(p.x - uArch.x, uFloor - p.y - (uTube.y + TIP) * W)); c += vec3(1., .86, .56) * uFlare * (exp(-tip / (16. * k)) + .32 * exp(-tip / (80. * k)));
    if (soft > .5) c = mix(c, ramp(.80) * uArch.w, smoothstep(R * 1.5, R * .2, abs(d)) * on * .95);
    else { vec4 q = tube(d, s, R, front, 1., .2); q *= min(uArch.w * 1.4, 1.); c = c * (1. - q.a) + q.rgb; } }
  if (uRow.w > .003) { float i = floor((p.x - uRow.x) / uRow.y + .5); if (i > -.5 && i < 5.5) { vec4 w = uWin[int(i)]; float W = uRow.z; vec2 l = vec2(p.x - uRow.x - i * uRow.y, uFloor - p.y);
      vec3 g = arch(l / W, uRowT.y); float d = g.x * W, S = total(uRowT.y) * W, s = g.y * W, front = w.x * (S + 24.) - 6., R = uRowT.x, e = max(abs(g.z) * W - R, 0.), on = smoothstep(-12., 24., front - s) * uRow.w, lit = w.y + w.z * .8;
      if (d < 0. && l.y > 0.) { float h = l.y / ((uRowT.y + TIP) * W); vec4 n = texture(tN, vec2(l.x / 460. + i * .17 + t * .006, l.y / 700. - t * .016)); vec3 pane = mix(c * .55, mix(vec3(.014, .042, .108), vec3(.026, .080, .180), h), .7);
        float bed = exp(-h * mix(5.6, 2.1, w.z) * mix(1.25, .75, n.r)); c = mix(c, glow(pane, .92 * (1. - exp(-lit * (bed * bed * .85 + bed * .28)))), uRow.w); }   // never quite full: no hard edge
      c = glow(c, on * (exp(-e / 6.) * .36 + exp(-e / 22.) * .15) * (.45 + .55 * lit) * smoothstep(.5, .34, abs(l.x / uRow.y)));
      if (soft > .5) c = mix(c, ramp(.7), smoothstep(R * 1.8, R * .2, abs(d)) * on * .9);
      else { vec4 q = tube(d, s, R, front, .82 + .3 * lit, .31 + i * .13) * uRow.w; c = c * (1. - q.a) + q.rgb; } } }
  return c; }
void main(){
  vec2 p = vec2(gl_FragCoord.x * uPx, uS.y - gl_FragCoord.y * uPx); vec3 c;
  if (p.y < uFloor) c = scene(p, 0.);
  else { // still water: the picture again, upside down, broken into streaks by slow ripples that grow towards the eye
    float v = p.y - uFloor, h = v / max(uS.y - uFloor, 1.), z = 1. / (h * .92 + .055); vec2 w = vec2((p.x - uS.x * .5) / uS.y * z, z * .55);
    vec4 a = texture(tN, w * vec2(.30, .36) + vec2(uT * .004, uT * .016)), b = texture(tN, w * vec2(.74, .95) + vec2(-uT * .007, uT * .027)); float sy = (a.r - .5) * 1.1 + (b.g - .5) * .6, sx = (a.b - .5) * .5 + (b.a - .5) * .4;
    vec2 r = vec2(p.x + sx * v * .55, uFloor - v * (1. + sy * 1.25) - sy * 5.); r.y = min(r.y, uFloor - .5); float fres = mix(.80, .34, smoothstep(0., .9, h));
    c = scene(r, 1.) * fres + vec3(.004, .012, .030); c += vec3(.55, .68, .95) * pow(sat(sy * 1.7), 5.) * .05 * (1. - h);
    c *= mix(1., .55, smoothstep(.35, 1., h)); c += vec3(.35, .55, .85) * exp(-v / 1.3) * .14; }
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;   // no steps in the dark on a projector
  o = vec4(c, 1.);
}`;
