// The capital dial: the living budget of the Onyx theme (green-black marble, brass, fine watchmaking).
// One great watch. Angle is the measure: a full turn of the dial is everything requested, and each ring of enamel turns
// only as far as the budget has come. Every ring has the same area for the same amount (width x radius is constant), so
// angle and area both tell the truth. Carry forward and PCDs have sub-dials of their own, in their own cases.
//
// How it is made: the watch is one WebGL canvas (a fragment shader: fluted brass bezel, applied indices, enamel over
// engine turning, sapphire crystal), lit by one lamp that follows the pointer and drifts slowly when nobody touches it.
// Lettering is a 2D canvas above it, the hand and every figure are ordinary elements. No WebGL: the same rings in 2D.
// The stone behind it is the theme's own slab (--slab, made by themes/v2/nero.js).
const TAU = Math.PI * 2, RAD = Math.PI / 180, C = "c-dial";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3.2);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const m1 = (v) => v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "M";
const pct = (q, d) => { const v = q * 100; return v > 0 && v < (d ? .1 : 1) ? (d ? "<0.1%" : "<1%") : v.toFixed(d) + "%"; };
const pc = (a, b) => (b > 0 ? pct(a / b, 0) : "0%"), pc1 = (a, b) => (b > 0 ? pct(a / b, 1) : "0%");
const many = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(",")},${a})`;
const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
const W3 = [255, 255, 255], K3 = [0, 0, 0], BRASS = [217, 178, 108], IVORY = [240, 234, 218];

// ── the watch, in light ──────────────────────────────────────────────────────────────────────────────────────────────
const HEAD = `precision highp float;
uniform vec2 u_res; uniform float u_k; uniform vec2 u_K; uniform float u_on; uniform float u_s; uniform vec4 u_R; uniform vec4 u_G;
const float TAU = 6.2831853;
float px;
float sm(float d){ return clamp(.5 - d / px, 0., 1.); }                       // coverage from a signed distance in CSS px
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 rt(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
// the room: a dark shop, one tall window (the key light, where u_K points), a slim lamp opposite, a soft ceiling
float room(vec3 r){ vec2 K = normalize(u_K); float up = dot(r.xy, K);
  float e = .030 + .17 * smoothstep(-.7, 1., up) + .10 * smoothstep(.55, 1., r.z);
  vec2 q = vec2(dot(r.xy, vec2(-K.y, K.x)), up - .60);
  e += 3.1 * (1. - smoothstep(.30, .42, abs(q.x))) * (1. - smoothstep(.16, .30, abs(q.y)));
  e += .85 * (1. - smoothstep(.10, .60, abs(q.x))) * (1. - smoothstep(.04, .15, abs(up + .74)));
  return e; }
vec3 metal(vec3 n, vec3 f0){ n = normalize(n); vec3 r = vec3(2. * n.z * n.xy, 2. * n.z * n.z - 1.); float f = pow(1. - n.z, 4.);
  return mix(f0, vec3(1.), .25 * f) * room(r); }
const vec3 BR = vec3(1., .600, .195), BRL = vec3(1., .720, .320);
// grain d'orge: rows of small lens-shaped cuts, each row set half a step from the last. Returns the slope of the cut
vec2 barley(float a, float b){ float row = floor(b); vec2 q = vec2(fract(a + .5 * mod(row, 2.)) - .5, fract(b) - .5) * 3.14159; return vec2(sin(q.x) * cos(q.y), cos(q.x) * sin(q.y)); }
// a drawn wire too fine for reflections: brighter where it faces the lamp, and on the far side where the light leaves it
vec3 thin(vec2 e){ float d = dot(e, normalize(u_K)); return BRL * (.085 + .52 * pow(max(d, 0.), 3.) + .22 * pow(max(-d, 0.), 4.)); }
// light on fine engraving: t = the direction of the cut (unit, in the plane). A cut shines across itself, so a disc of
// radial cuts shows the two bright rays of a sunburst, and a waved cut shimmers
float cut(vec2 t, float n){ vec3 H = normalize(vec3(normalize(u_K) * .62, 1.)); float d = dot(t, H.xy); return pow(max(0., 1. - d * d), n); }
vec3 out4(vec3 c){ c *= u_on; c = c / (1. + .22 * c); return pow(max(c, 0.), vec3(1. / 2.2)) + (h2(gl_FragCoord.xy) - .5) / 255.; }
// a polished band between radii a > b, rounded like a wire (tilt = how steep its flanks are)
vec3 wire(vec2 e, float r, float mid, float hw, float tilt, vec3 f0){ float t = clamp((r - mid) / hw, -1., 1.); return metal(vec3(e * t * tilt, sqrt(max(.02, 1. - t * t * tilt * tilt))), f0); }
`;
const NS = 12, DIAL = HEAD + `
// u_R: case radius, bezel width, outer and inner radius of the scale. u_G: glass radius, its ring, -, -
uniform vec4 u_seg[${NS}]; uniform vec4 u_col[${NS}]; uniform float u_o[${NS}];   // from, to (turns), ring, kind | colour, lift | strength
uniform vec2 u_r[5]; uniform float u_lim[5];                                    // middle and width of each ring; how far it is drawn
uniform vec2 u_tk; uniform vec4 u_pip[5]; uniform float u_pa[5];                 // scale: small and large step (turns); jewels
uniform vec4 u_ms; uniform vec2 u_mr;                                            // the measured stretch: colour, strength; from, to
void main(){
  px = 1. / u_k; vec2 p = vec2(gl_FragCoord.x - .5 * u_res.x, .5 * u_res.y - gl_FragCoord.y) / u_k;
  float R = u_R.x, sO = u_R.z, sI = u_R.w, r = length(p), s = u_s; vec2 e = p / max(r, 1e-3);
  float th = atan(p.x, -p.y) / TAU; if (th < 0.) th += 1.;                       // turns, clockwise from twelve
  vec2 K = normalize(u_K), tg = vec2(-e.y, e.x);                                 // tg: clockwise
  // the shadow the case throws on the stone: a close dark one and a long soft one, away from the lamp
  vec2 o1 = p + K * 5. * s, o2 = p + K * 20. * s; float d1 = length(o1) - R, d2 = length(o2) - R;
  float sh = .62 * exp(-max(d1, 0.) / (7. * s)) + .48 * exp(-max(d2 + 6. * s, 0.) / (24. * s)); sh = min(.86, sh);
  float edge = 1. - smoothstep(.5 * u_res.x / u_k - 26., .5 * u_res.x / u_k - 2., r); sh *= edge;
  float body = sm(r - R); if (body <= 0.) { gl_FragColor = vec4(0., 0., 0., sh); return; }
  vec3 col;
  float bw = u_R.y, b0 = R - 2.6 * s, b1 = R - bw + 3.4 * s;                      // outer lip | flutes | inner lip
  if (r > sO) {
    // ── the fluted bezel ──
    float N = floor(TAU * R / (9.6 * max(s, .78)) / 4. + .5) * 4., u = fract(th * N) - .5, w = N * px / (TAU * r);
    float k = mix(-1., 1., smoothstep(-.7 * w, .7 * w, u)) * (1. - smoothstep(.5 - .7 * w, .5, abs(u)) * 1.);
    float fr = clamp((r - b1) / (b0 - b1), 0., 1.);
    vec3 fl = metal(vec3(tg * k * (.50 + .16 * abs(u)) + e * mix(-.20, .38, fr), 1.), BR); fl += BR * (.030 + .055 * step(0., k * dot(tg, K)));
    fl *= 1. - .62 * smoothstep(.5 - 1.5 * w - .05, .5, abs(u)); fl += BRL * .20 * (1. - smoothstep(0., 1.1 * w + .02, abs(u))) * smoothstep(-.6, 1., dot(e, K));
    fl *= mix(.30, 1., smoothstep(0., .13, fr)) * mix(.45, 1., smoothstep(0., .12, 1. - fr));
    fl *= .60 + .80 * smoothstep(-.9, 1., dot(e, K)); col = fl;
    col = mix(col, wire(e, r, R - 1.3 * s, 1.5 * s, .92, BRL), smoothstep(b0 - .5 * px, b0 + .5 * px, r));
    col = mix(wire(e, r, .5 * (b1 + sO), .5 * (b1 - sO), -.86, BRL), col, smoothstep(b1 - .5 * px, b1 + .5 * px, r));
  } else if (r > sI) {
    // ── the scale: black-green lacquer on a sloping flange, brass indices set into it ──
    float t = (r - sI) / (sO - sI);
    float rf = room(normalize(vec3(-e * .50, .85))); col = vec3(.0022, .0062, .0044) * (1. + 1.6 * cut(e, 14.)) + (rf - .10) * vec3(.0030, .0098, .0066);
    col *= mix(.35, 1., smoothstep(0., .16, 1. - t));                             // the bezel's own shade
    float lim = 1. - .55 * u_tk.x;
    float a = th / u_tk.x, near = abs(a - floor(a + .5)) * u_tk.x * TAU * r; float id = floor(a + .5), five = mod(id, 5.);
    float tl = five < .5 ? 7.2 * s : 4.6 * s, tw = five < .5 ? 1.1 : .75;
    if (id > .5 && th < lim) col = mix(col, vec3(.74, .56, .30), .85 * sm(near - .5 * tw) * sm(abs(r - (sO - 1.6 * s - .5 * tl)) - .5 * tl));
    // applied batons: a roof of polished brass, one flank to the light and one away
    float b = floor(th / u_tk.y + .5), da = (th - b * u_tk.y) * TAU; float d0 = (th > .5 ? th - 1. : th) * TAU; bool top = abs(d0) * r < 13. * s; if (top) da = d0;
    vec2 q = vec2(r * sin(da), r * cos(da) - (sO - 1.2 * s)); float L = (top ? sO - sI - 2.6 * s : .30 * (sO - sI)), hw = top ? 7.5 * s : 2.4 * max(s, .8);
    float taper = top ? hw * clamp((q.y + L) / L, 0., 1.) + .8 : hw;                // twelve o'clock: a wedge pointing at the rings
    float sd = max(abs(q.x) - taper, max(q.y, -q.y - L));
    vec2 qs = q + rt(K, -th * TAU) * vec2(1., -1.) * 1.8 * s; float sds = max(abs(qs.x) - taper, max(qs.y, -qs.y - L));
    if (b * u_tk.y < .97 || top) {
      col *= 1. - .6 * clamp(.5 - sds / (2.4 * s), 0., 1.);
      vec3 n = vec3(tg * (q.x > 0. ? .56 : -.56), 1.); float en = min(-q.y, q.y + L); if (!top && en < 1.5 * s) n = vec3(e * (q.y > -.5 * L ? .7 : -.7), 1.);
      col = mix(col, metal(n, BRL) * 1.1 + BRL * (.16 + .16 * step(0., dot(n.xy, K))), sm(sd)); }
    // the measured stretch, lit along the inner edge of the scale
    if (u_ms.w > .01) { float on = step(u_mr.x, th) * step(th, u_mr.y); col += u_ms.rgb * u_ms.w * on * (1.1 * sm(abs(r - sI - 1.1 * s) - 1.2 * s) + .10 * exp(-(r - sI) / (5. * s))); }
    col = mix(thin(e) * 1.3, col, smoothstep(sI + 1. * s, sI + 1.6 * s, r));
  } else {
    float gl = u_G.x, co = u_G.y;
    if (r > gl + co) {
      // ── the dial floor: rays cut from the centre, each one waved (flinque), under black-green enamel ──
      float wv = sin(r / (6.2 * s) + th * TAU * 12.), fine = sin(th * TAU * 180. + 2.4 * wv);
      float amp = .15; vec2 t = normalize(e + tg * amp * wv); float ray = cut(t, 30.), ray2 = cut(e, 5.);
      float fade = clamp((TAU * r / 180.) * u_k * .5 - .55, 0., 1.);               // no moire where the cuts are finer than the screen
      float eng = 1. + .34 * fine * fade;
      col = vec3(.0020, .0062, .0044) * eng + vec3(.026, .098, .066) * ray * eng * (.5 + .5 * ray2) + vec3(.0025, .0075, .0052) * ray2;
      vec3 floor_ = col;
      for (int i = 0; i < 5; i++) {
        float rc = u_r[i].x, hw = .5 * u_r[i].y, d = abs(r - rc) - hw; if (d > 3. * s) continue;
        // a fine brass wire on each side of the track (cloisonne)
        float tk = r > rc ? 1. : -1.; vec3 wr = thin(e);
        vec3 tr = floor_ * .62; tr *= mix(.35, 1., smoothstep(0., 5. * s, (r - rc) * -tk + hw)); // the track lies a little deeper
        for (int j = 0; j < ${NS}; j++) { vec4 g = u_seg[j]; if (g.z != float(i)) continue; float hi = min(g.y, u_lim[i]); if (hi <= g.x) continue;
          float dd = max(g.x - th, th - hi) * TAU * r; float cv = sm(dd); if (cv <= 0.) continue;
          vec3 c = u_col[j].rgb; float lf = u_col[j].w, o = u_o[j], x = (r - rc) / hw, br = mix(.20, 1., o) * (1. + (i == 0 ? .22 : .42) * lf);
          vec3 en;
          if (g.w < .5) {                                                          // translucent enamel over the same engraving
            // deep in the shade, clear where the sunburst lights the silver under it; every small cut has its own flank to the lamp
            float gs = max(s, .84), nr = floor(max(3., 2. * hw / (3.5 * gs)) + .5); vec2 sl = barley(th * floor(TAU * rc / (7.6 * gs)), (x * .5 + .5) * nr);
            float gr = dot(tg * sl.x * .7 + e * sl.y * -1., K), sun = .66 * cut(e, 15.) + .34 * cut(e, 2.6); vec3 gem = pow(c, vec3(1.75)); vec3 lit = mix(gem * 1.3, c, .46); if (i == 0) { gem = BR * .36; lit = vec3(.92, .585, .205); c = BR; }
            en = mix(gem * .50, lit * (1.10 + .12 * lf), clamp(.03 + .95 * sun + .13 * gr, 0., 1.)); en += (c * .8 + .08) * pow(max(gr, 0.), 4.) * (.07 + .60 * sun);
            en *= 1. - .55 * smoothstep(.72, 1., abs(x));
            float gx = room(normalize(vec3(e * x * .62, .84))); en += (.40 + .60 * c) * .16 * max(0., gx - .22);           // the fired surface, glossy and slightly domed
            float cap = sm(abs(dd + 1.1 * s) - .9 * s); if (hi < .999) en = mix(en, BRL * (.35 + .5 * abs(dot(tg, K))), cap);
          } else if (g.w < 1.5) {                                                  // waiting: only the cuts, no enamel
            float pitch = 6.2 * max(s, .78), v = fract((th * TAU * rc + (r - rc) * .85) / pitch) - .5; float ln = sm((abs(v) - .17) * pitch * .76);
            en = c * (.055 + ln * (.62 + .30 * ray)) + floor_ * .45; float rim = max(sm(abs(abs(x) * hw - hw + .9) - .6), sm(abs(dd + .7) - .7)); en = mix(en, c * .72, .85 * rim);
          } else {                                                                 // approved, not yet released: an amber edge set into the approved ring
            float in_ = sm(r - (rc - hw * .22)); float pitch = 4.6 * max(s, .8), v = fract((th * TAU * rc + (r - rc) * .85) / pitch) - .5;
            en = c * (.62 + .30 * sm((abs(v) - .22) * pitch)); en = mix(en, vec3(.004), sm(abs(r - (rc - hw * .22)) - .6)); cv *= in_; }
          tr = mix(tr, en * br, cv); }
        col = mix(col, wr, sm(abs(r - rc - tk * (hw + .75 * s)) - .8 * s)); col = mix(col, tr, sm(d)); }
      col *= mix(.45, 1., smoothstep(0., 7. * s, sI - r));                           // the flange's shade on the floor
    } else {
      // ── the centre: black enamel under its own polished ring, a border of barleycorn turning ──
      float x = r / gl; float b1_ = smoothstep(.872, .885, x) * (1. - smoothstep(.965, .985, x));
      float lat = sin(th * TAU * 36. + (x - .925) * 60.) * sin(th * TAU * 36. - (x - .925) * 60.); vec2 t = normalize(e + tg * lat * .9);
      col = vec3(.0022, .0056, .0042) * (1.15 - .5 * x) + vec3(.004, .010, .0075) * pow(max(0., dot(e, K)), 2.) * x;
      col += b1_ * (vec3(.030, .050, .036) * cut(t, 8.) + BR * .05 * smoothstep(.0, .9, lat));
      col = mix(col, BR * .30, max(sm(abs(r - gl * .865) - .5), 0.));
      col *= mix(.4, 1., smoothstep(0., .07, 1. - x));
      col = mix(col, wire(e, r, gl + .5 * co, .5 * co, .95, BRL), smoothstep(gl - .5 * px, gl + .5 * px, r));
      col = mix(col, vec3(.002), sm(abs(r - gl - co) - .6));
    }
  }
  // ── the sapphire crystal: the window again, bent by the dome, sliding against the lamp; a bright bevel round it ──
  if (r < sO) { vec2 q = p / sO; float d = dot(q, q); q = rt(q * (1. + .30 * d) - vec2(K.x, K.y) * .40, .42); q.x += q.y * .16;
    float pane = (1. - smoothstep(.250, .258, abs(abs(q.x) - .27))) * (1. - smoothstep(.62, .628, abs(q.y)));
    float moon_ = smoothstep(1.150, 1.163, length(p / sO + K * .30)) * smoothstep(.1, .95, dot(e, K));   // the crescent a domed crystal always shows
    col += vec3(.50, .84, .70) * (.0125 * pane * smoothstep(.62, -.62, q.y) * smoothstep(-.75, .6, dot(p / sO, K)) + .050 * moon_ * smoothstep(.72, 1., d)); col += vec3(.60, .76, .90) * .010 * smoothstep(.55, 1., d) * (.4 + .6 * max(0., dot(e, K)));
    col += BRL * .10 * pow(max(0., dot(e, -K)), 10.) * exp(-(sO - r) / (2.4 * s)); }
  if (r > sI) {
    // jewels: where each ring ends, carried out to the bezel
    for (int i = 0; i < 5; i++) { float A = u_pip[i].w * TAU; vec2 c = vec2(sin(A), -cos(A)) * (sO + 9. * s); vec2 d = p - c; float l = length(d), jr = 3.9 * max(s, .8);
      if (l < jr + 5. && u_pa[i] > .01) { float k2 = l / jr; vec3 g = pow(u_pip[i].rgb, vec3(1.5)) * (.40 + 1.5 * k2 * k2 * (.4 + .6 * max(0., -dot(d, K) / jr))) + 1.1 * exp(-dot(d - K * jr * .42, d - K * jr * .42) / (.06 * jr * jr));
        vec3 st = mix(wire(d / max(l, .01), l, jr + .8 * s, 1.1 * s, .9, BRL), g, sm(l - jr)); col *= 1. - .5 * u_pa[i] * clamp(.5 - (length(d + K * 1.6 * s) - jr - 1.6 * s) / (2. * s), 0., 1.); col = mix(col, st, u_pa[i] * sm(l - jr - 1.7 * s)); } }
  }
  vec3 c = out4(col); float al = body + sh * (1. - body); gl_FragColor = vec4(c * body, al);
}`;
// a sub-dial: its own brass case, a snailed (azure) floor. u_kind 0 = an arc on a scale, 1 = one mark per project
const SUB = HEAD + `
uniform float u_kind; uniform float u_a; uniform vec2 u_n; uniform vec3 u_c;       // share of the turn | marks, marks lit | colour
void main(){
  px = 1. / u_k; vec2 p = vec2(gl_FragCoord.x - .5 * u_res.x, .5 * u_res.y - gl_FragCoord.y) / u_k; float R = u_R.x, s = u_s, r = length(p); vec2 e = p / max(r, 1e-3);
  float th = atan(p.x, -p.y) / TAU; if (th < 0.) th += 1.; vec2 K = normalize(u_K), tg = vec2(-e.y, e.x);
  float sh = min(.8, .55 * exp(-max(length(p + K * 4. * s) - R, 0.) / (5. * s)) + .4 * exp(-max(length(p + K * 11. * s) - R, 0.) / (12. * s)));
  sh *= 1. - smoothstep(.5 * u_res.x / u_k - 12., .5 * u_res.x / u_k - 1., r);
  float body = sm(r - R); if (body <= 0.) { gl_FragColor = vec4(0., 0., 0., sh); return; }
  float rim = R - 6. * s, trk = R - 21. * s, fl = R - 32. * s; vec3 col;
  if (r > rim) { float x = (r - rim) / (R - rim); col = x > .52 ? wire(e, r, R - 1.5 * s, 1.7 * s, .92, BRL) : metal(vec3(-e * .62, 1.), BR); }
  else {
    float g = sin(r * 6.2832 / (1.9 * max(s, .8))); col = vec3(.0036, .0088, .0066) * (1. + .3 * g) + vec3(.022, .050, .037) * cut(tg, 22.) * (1. + .5 * g) + vec3(.003, .006, .005) * cut(tg, 4.);
    if (u_kind < .5) {
      float n = u_n.x, a = th * n, near = abs(a - floor(a + .5)) / n * TAU * r, big = mod(floor(a + .5), 5.); float tl = big < .5 ? 7. * s : 4. * s;
      col = mix(col, vec3(.74, .56, .30), .9 * sm(near - (big < .5 ? .6 : .4)) * sm(abs(r - (rim - 2. * s - .5 * tl)) - .5 * tl));
      float rc = trk, hw = 5.2 * s, d = abs(r - rc) - hw; if (d < 2.) { col = mix(col, vec3(.0012, .0026, .002), sm(d)); float on = sm((th - u_a) * TAU * r) * step(0., u_a - th);
        vec3 en = u_c * (.20 + .80 * cut(normalize(e + tg * .10 * sin(r / (2.6 * s))), 5.)) + .16 * room(normalize(vec3(e * (r - rc) / hw * .8, .8))); col = mix(col, en, on * sm(d)); col = mix(col, thin(e), sm(abs(d - .6 * s) - .7 * s)); }
      // a brass rider where it ends
      float da = (th - u_a) * TAU; vec2 q = vec2(r * sin(da), r * cos(da) - rc); float hd = (abs(q.x) * .9 + abs(q.y) * .36) - 3.4 * s; if (cos(da) > 0.) col = mix(col, metal(vec3(tg * (q.x > 0. ? .5 : -.5), 1.), BRL), sm(hd));
    } else {
      float n = u_n.x, id = floor(th * n), c0 = (fract(th * n) - .5) / n * TAU * r; float on = step(id + .5, u_n.y); float hw = min(1.5 * s, .32 * TAU * trk / n), L = on > .5 ? 7.5 * s : 5. * s;
      vec3 mk = on > .5 ? u_c * .95 : vec3(.150, .108, .046); if (on > .5) mk += .3 * room(normalize(vec3(tg * c0 / hw * .6, .8)));
      col = mix(col, mk, sm(abs(c0) - hw) * sm(abs(r - (rim - 3. * s - .5 * L * 1.6)) - L * .8)); }
    if (r < fl) { float x = r / fl; col = mix(col, vec3(.0024, .0060, .0045) * (1.2 - .4 * x), sm(r - fl)); }
    col = mix(col, thin(e), sm(abs(r - fl) - .9 * s));
    col *= mix(.45, 1., smoothstep(0., 5. * s, rim - r));
    col += vec3(.50, .84, .70) * .045 * smoothstep(1.155, 1.185, length(p / rim + K * .34)) * smoothstep(.1, .95, dot(e, K));
  }
  gl_FragColor = vec4(out4(col) * body, body + sh * (1. - body));
}`;

function glOn(cv, keep) {
  const g = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: !!keep, powerPreference: "low-power" });
  if (!g) return null;
  let soft = false; try { const x = g.getExtension("WEBGL_debug_renderer_info"); soft = /swiftshader|llvmpipe|software|basic render/i.test(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""); } catch { /* unknown card */ }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  const make = (src) => { const P = g.createProgram(), sh = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); g.attachShader(P, o); return o; };
    sh(g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"); const f = sh(g.FRAGMENT_SHADER, src); g.bindAttribLocation(P, 0, "a"); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) { const log = g.getShaderInfoLog(f) || ""; if (!g.isContextLost()) console.warn("Dial shader: " + log.slice(0, 300)); return null; }
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); const L = {};
    return { P, use() { g.useProgram(P); }, u(n, v) { const l = n in L ? L[n] : (L[n] = g.getUniformLocation(P, n)); if (l == null) return; if (typeof v === "number") g.uniform1f(l, v); else g[`uniform${v.length}f`](l, ...v); },
      arr(n, size, v) { const l = n in L ? L[n] : (L[n] = g.getUniformLocation(P, n)); if (l != null) g[`uniform${size}fv`](l, v); } }; };
  return { g, soft, make, draw(w, h) { g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); } };
}

// ── the type and the setting ─────────────────────────────────────────────────────────────────────────────────────────
const SERIF = "'Bodoni Moda','Didot',var(--serif,Georgia),serif";
const STYLE = `
.${C}{position:relative;isolation:isolate;overflow:hidden;color:#F2F4EE;font-family:var(--sans,Inter,system-ui,sans-serif);-webkit-user-select:none;user-select:none;background:#060D0A;
 --b1:rgb(217,178,108);--b2:rgba(217,178,108,.34);--b3:rgba(217,178,108,.16);--so:#C9D3CB;--mu:#9DADA3}
.${C} *{box-sizing:border-box}
.${C}-stone{position:absolute;inset:0;z-index:-2;background:var(--slab,none) 62% 38%/max(100%,1500px) auto;opacity:.95}
.${C}-shade{position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(circle at var(--cx) var(--cy),transparent var(--cr),rgba(4,9,7,.10) calc(var(--cr) + 30px),rgba(4,9,7,.74) calc(var(--cr) + 110px)),linear-gradient(180deg,rgba(4,9,7,.1),rgba(4,9,7,.32))}
.${C}-lamp{position:absolute;z-index:-1;left:0;top:0;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;pointer-events:none;will-change:transform;background:radial-gradient(closest-side,rgba(214,232,218,.085),rgba(214,232,218,.03) 45%,transparent)}
.${C} canvas{position:absolute;display:block;pointer-events:none}
.${C}-face{position:absolute}
.${C}-hit{position:absolute;border-radius:50%;cursor:pointer;touch-action:pan-y}
.${C}-hit.drag{cursor:grabbing}
.${C}-hand{position:absolute;pointer-events:none;will-change:transform;transform-origin:50% 100%}
.${C}-hand svg{position:absolute;inset:0;display:block;overflow:visible}
.${C}-grip{position:absolute;left:0;top:0;width:46px;height:46px;border-radius:50%;background:none;border:0;padding:0;cursor:grab;touch-action:pan-y}
.${C}-grip:active{cursor:grabbing}
.${C} :is(button):focus-visible{outline:2px solid var(--b1);outline-offset:2px}
.${C} :is(.${C}-r,.${C}-b):focus-visible{outline-offset:-1px}
.${C}-mid{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:50%;pointer-events:none}
.${C}-mid>div{display:flex;flex-direction:column;align-items:center;transition:opacity .16s,transform .16s}
.${C}-mid>div.sw{opacity:0;transform:translateY(3px)}
.${C}-mid .n{font-weight:600;font-size:var(--mn);line-height:1.2}
.${C}-mid .f{font:600 var(--mf)/1.02 ${SERIF};font-variation-settings:'opsz' 28;font-variant-numeric:lining-nums tabular-nums;letter-spacing:-.01em;margin:4px 0 3px;color:#FBF6E9}
.${C}-mid .c{font-weight:600;font-size:var(--ms);line-height:1.3}
.${C}-mid .s{font-size:var(--ms);line-height:1.36;color:var(--so);margin-top:3px;max-width:var(--mw);text-wrap:balance}
.${C}-go{font:600 13px/1 var(--sans,Inter,sans-serif);color:#F0D9A6;background:none;border:0;border-bottom:1px solid var(--b1);padding:5px 1px 3px;margin-top:4px;cursor:pointer;pointer-events:auto;border-radius:0}
.${C}-go:hover{color:#FFF3D6}
.${C}-col{position:absolute;display:flex;flex-direction:column;justify-content:space-between}
.${C} h3{margin:0;font:600 var(--h)/1.16 ${SERIF};font-variation-settings:'opsz' 28;color:#FBF6E9;letter-spacing:0}
.${C}-sub{margin:3px 0 0;font-size:13px;line-height:1.4;color:var(--so)}
.${C}-hd{padding-bottom:10px;border-bottom:1px solid var(--b2);position:relative}
.${C}-hd::after{content:"";position:absolute;left:0;bottom:-2px;width:64px;height:3px;background:linear-gradient(180deg,#F3DDA9,#A77B38)}
/* a reading: a line of the ledger. The figures stand in one column, digit under digit */
.${C}-r{display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:10px;align-items:baseline;width:100%;background:none;border:0;margin:0;padding:7px 0 6px;font:inherit;color:inherit;text-align:left;cursor:pointer;position:relative;border-radius:3px}
.${C}.nw .${C}-r{column-gap:8px}
.${C}-r::before{content:"";position:absolute;inset:0 -10px;border-radius:5px;opacity:0;transition:opacity .25s;background:linear-gradient(90deg,rgba(217,178,108,.15),rgba(217,178,108,.04) 70%,transparent);pointer-events:none}
.${C}-r.on::before{opacity:1}
.${C}-r>*{position:relative}
.${C}-r .t{display:block;min-width:0}
.${C}:not(.ph) .${C}-r .u{grid-column:2/-1}
.${C}-r .n{display:block;font-weight:600;font-size:var(--rn);line-height:1.26;color:#F2F4EE}
.${C}-r .u{display:block;font-size:13px;line-height:1.34;color:var(--so)}
.${C}-r .f{display:block;font-weight:600;font-size:var(--rf);line-height:1;letter-spacing:-.028em;font-variant-numeric:lining-nums tabular-nums;color:#FFFDF6;white-space:nowrap}
.${C}-k{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:700 13px/1 var(--sans,Inter,sans-serif);font-variant-numeric:tabular-nums;color:#07110C;align-self:start;grid-row:span 2;margin:4px 0 0 3px;
 background:radial-gradient(circle at 34% 24%,rgba(255,255,255,.62),transparent 38%),radial-gradient(circle at 52% 62%,var(--k) 30%,color-mix(in srgb,var(--k) 74%,#000) 74%,color-mix(in srgb,var(--k) 46%,#000));box-shadow:0 0 0 1.5px #0A120E,0 0 0 3px #B98C49,0 2px 5px 2px rgba(0,0,0,.6)}
.${C}-k.h{color:transparent;background:repeating-linear-gradient(-52deg,var(--k) 0 2px,#0A130F 2px 5.2px)}
.${C}-b{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;align-items:baseline;width:calc(100% - 37px);margin:0 0 0 37px;padding:2px 0;background:none;border:0;font:inherit;font-size:13px;line-height:19px;text-align:left;color:var(--so);cursor:pointer;border-radius:3px;position:relative}
.${C}-b b{font-weight:600;font-size:14px;color:#F2F4EE;font-variant-numeric:lining-nums tabular-nums;letter-spacing:-.01em}
div.${C}-b{cursor:default}
button.${C}-b:hover,button.${C}-b.on{color:#FFF3D6}
.${C}-g{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid var(--b3);padding:2px 0 3px}
.${C}-g:last-of-type{border-bottom-color:transparent}
.${C} :is(.${C}-r,.${C}-b) :is(.f,.n,.u,b,span){transition:color .25s}
.${C}.sel .${C}-r:not(.on) :is(.f,.n),.${C}.sel .${C}-b:not(.on) b{color:#A9B7AE}
.${C}.sel .${C}-r:not(.on) .u,.${C}.sel .${C}-b:not(.on){color:var(--mu)}
/* the sub-dials */
.${C}-subs{display:flex;justify-content:space-between;gap:10px}
.${C}:not(.ph) .${C}-ap{margin-bottom:11px;display:flex;align-items:baseline;gap:10px;padding-top:11px;border-top:1px solid var(--b2);white-space:nowrap;overflow:hidden}
.${C}-ap{font-size:13px;line-height:1.3;color:var(--so);margin:0 0 7px}
.${C}-ap b{display:block;font:600 calc(var(--h)*.8)/1.2 ${SERIF};font-variation-settings:'opsz' 28;color:#FBF6E9}
.${C}-c{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:7px;background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-align:center;cursor:pointer;border-radius:10px;min-width:0}
.${C}-c i{display:grid;place-items:center;position:relative;width:var(--cd);height:var(--cd);font-style:normal}
.${C}-c>span{position:relative;z-index:1}
.${C}-c i canvas{left:50%;top:50%;transform:translate(-50%,-50%)}
.${C}-c .f{position:relative;font-weight:600;font-size:calc(var(--cd)*.142);letter-spacing:-.03em;font-variant-numeric:lining-nums tabular-nums;color:#FFFDF6}
.${C}-c .f.big{font:600 calc(var(--cd)*.25)/1 ${SERIF};font-variation-settings:'opsz' 28;letter-spacing:0}
.${C}-c .n{display:block;font-weight:600;font-size:14px;line-height:1.25}
.${C}-c .u{display:block;font-size:12.5px;line-height:1.34;color:var(--so);text-wrap:balance}
.${C}:not(.ph) .${C}-c .u{white-space:nowrap}
.${C}-c .n{transition:color .25s}.${C}-c:hover .n,.${C}-c.on .n{color:#F0D9A6}
.${C}-fade{animation:${C}-f .8s cubic-bezier(.2,.7,.2,1) both}
@keyframes ${C}-f{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
/* phone: the watch, one line about it, the ledger in two columns, the sub-dials */
.${C}.ph{padding:13px 14px 14px}.${C}.ph .${C}-hd{padding-bottom:8px}
.${C}.ph .${C}-face{position:relative}
.${C}.ph .${C}-shade{background:radial-gradient(circle at var(--cx) var(--cy),transparent calc(var(--cr) - 20px),rgba(4,9,7,.5) calc(var(--cr) + 14px),rgba(4,9,7,.76) calc(var(--cr) + 60px))}
.${C}.ph .${C}-mid .f{margin:2px 0 1px}.${C}.ph .${C}-mid :is(.n,.c){line-height:1.18}.${C}.ph .${C}-mid .c{max-width:var(--mw);text-wrap:balance}
.${C}-say{display:flex;align-items:center;gap:12px;min-height:48px;margin:0 0 5px}
.${C}-say p{flex:1;margin:0;font-size:13.5px;line-height:1.38}
.${C}-say button{flex:none;min-height:44px;padding:0 15px;border-radius:8px;border:0;background:linear-gradient(180deg,#EFD59C,#C99C55 55%,#B2853F);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 1px 0 rgba(0,0,0,.6);color:#1B1206;font:650 13.5px var(--sans,Inter,sans-serif);cursor:pointer}
.${C}-grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));column-gap:20px}
.${C}-th{margin:0;font-size:12.5px;line-height:1.3;color:var(--so);padding:0 0 6px;border-bottom:1px solid var(--b2)}.${C}-th b{color:#F2F4EE;font-weight:600}
.${C}.ph .${C}-r{grid-template-columns:auto minmax(0,1fr);column-gap:9px;align-items:start;padding:6px 0 5px;min-height:62px;border-bottom:1px solid var(--b3);border-radius:0}
.${C}.ph .${C}-r .f{font-size:22px;line-height:1.04;margin-bottom:1px}
.${C}.ph .${C}-r .n{font-size:13px;line-height:1.24}.${C}.ph .${C}-r .u{font-size:12px;line-height:1.32}
.${C}.ph .${C}-k{width:20px;height:20px;font-size:12px;margin-top:3px}
.${C}.ph .${C}-r.sm{min-height:46px;padding:4px 0}.${C}.ph .${C}-r.sm .f{font-size:16px;margin:0}.${C}.ph .${C}-r.sm .t{display:grid;grid-template-columns:auto 1fr;column-gap:6px;align-items:baseline}.${C}.ph .${C}-r.sm .f{grid-column:1/-1}
.${C}.ph .${C}-subs{margin-top:10px;gap:16px}.${C}.ph .${C}:not(.ph) .${C}-ap{margin-bottom:11px;display:flex;align-items:baseline;gap:10px;padding-top:11px;border-top:1px solid var(--b2);white-space:nowrap;overflow:hidden}
.${C}-ap{margin:12px 0 0}.${C}.ph .${C}-ap b{display:inline;margin-right:8px}.${C}.ph .${C}-c{gap:5px}
.${C}.tb{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:34px;align-items:start}.${C}.tb>.${C}-hd{grid-column:1/-1;margin-bottom:12px}
@media (prefers-reduced-motion:reduce){.${C} *{transition:none!important;animation:none!important}}
@media print{.${C}-stone,.${C}-shade,.${C}-lamp{display:none}}
`;

export default {
name: "The capital dial",
idea: "One precise instrument: a full turn of the dial is everything requested, and each ring turns only as far as the budget has come.",
mount(root, { D, reduced, openList }) {
  if (!document.getElementById(C + "-css")) { const s = document.createElement("style"); s.id = C + "-css"; s.textContent = STYLE; document.head.append(s); }
  const suTop = D.su >= Math.max(D.df, D.approved, D.released), FULL = Math.max(D.su, D.df, D.approved, D.released, 1), turn = (v) => v / FULL, deg = (v) => (v / FULL) * 360;
  const turnTxt = `One full turn is ${m1(FULL)}${suTop ? " requested" : ""}`, onApp = pc(D.releasedOnApproved, D.approved), sameScale = D.carry <= FULL, carryFull = sameScale ? FULL : nice(D.carry * 1.05);
  let hq = false; try { hq = localStorage.getItem("pmo-living-hq") === "1"; } catch { /* private window */ }

  // ── what each figure says (every number is worked out from D) ──
  const early = D.releasedEarlyN > 0;
  const I = {
    su: { n: "SU requested", v: D.su, a: 0, b: D.su, k: "gold", u: many(D.suProposals, "proposal"), c: suTop ? "One full turn of the dial" : pc(D.su, FULL) + " of the full turn", s: `Asked for in ${many(D.suProposals, "proposal")}.`, go: "View proposals" },
    df: { n: "DF recommended", v: D.df, a: 0, b: D.df, k: "blue", u: `${many(D.projects, "project")}, ${pc(D.df, D.su)} of SU`, c: pc(D.df, D.su) + " of SU requested", s: `Recommended by DF for ${many(D.projects, "project")}.` },
    rest: { n: "Approved so far", v: D.approved, a: 0, b: D.approved, k: "teal", f: pc(D.approved, D.df), c: "of what DF recommended", s: `${D.approvedN} of ${many(D.projects, "project")}. Turn the hand to explore.`, p: `Approved on ${D.approvedN} of ${many(D.projects, "project")}.`, of: "approved" },
    approved: { n: "Approved", v: D.approved, a: 0, b: D.approved, k: "teal", u: `${D.approvedN} of ${many(D.projects, "project")}, ${pc(D.approved, D.df)} of DF`, c: pc(D.approved, D.df) + " of DF recommended", s: `Approved on ${D.approvedN} of ${many(D.projects, "project")}.` },
    budgeted: { n: "Budgeted", v: D.budgeted, a: 0, b: D.budgeted, k: "teal", c: pc(D.budgeted, D.approved) + " of approved", s: `${many(D.budgetedN, "approved project")} from the original CAPEX.`, p: "Approved, from the original CAPEX." },
    nonBudgeted: { n: "Non-budgeted", v: D.nonBudgeted, a: D.budgeted, b: D.approved, k: "teal", c: pc(D.nonBudgeted, D.approved) + " of approved", s: `${many(D.nonBudgetedN, "approved project")}, added later.` },
    released: { n: "Budget released", v: D.released, a: 0, b: D.released, k: "cyan", u: many(D.releasedN, "project"), c: onApp + " of approved" + (early ? "*" : ""), s: early ? `*And ${m1(D.releasedEarly)} on ${D.releasedEarlyN} not yet approved.` : `Released on ${many(D.releasedN, "project")}, all of them approved.`, p: early ? `*Leaves out ${m1(D.releasedEarly)} on ${D.releasedEarlyN} not yet approved.` : "" },
    releasedEarly: { n: "Released before approval", v: D.releasedEarly, a: D.releasedOnApproved, b: D.released, k: "cyan", h: 1, c: pc(D.releasedEarly, D.released) + " of released", s: early ? `On ${many(D.releasedEarlyN, "project")} still awaiting approval.` : "Nothing was released before approval." },
    paid: { n: "Payments made", v: D.paid, a: 0, b: D.paid, k: "violet", u: pc(D.paid, D.released) + " of released", c: pc(D.paid, D.released) + " of released", s: "Paid out and confirmed by Finance.", go: "View payments" },
    suCut: { n: "Not recommended by DF", v: D.suCut, a: D.df, b: D.df + D.suCut, k: "muted", h: 1, u: "by DF, " + pc(D.suCut, D.su) + " of SU", c: pc(D.suCut, D.su) + " of SU requested", s: "Requested, but not recommended by DF.", go: "View list" },
    remaining: { n: "Remaining CAPEX", v: D.remaining, a: D.approved, b: D.approved + D.remaining, k: "amber", h: 1, u: `awaiting approval, ${pc1(D.remaining, D.df)} of DF`, c: pc1(D.remaining, D.df) + " of DF recommended", s: "Recommended by DF, still awaiting approval." },
    approvedNotReleased: { n: "Approved, not yet released", v: D.approvedNotReleased, a: D.approved - D.approvedNotReleased, b: D.approved, k: "amber", h: 1, u: pc(D.approvedNotReleased, D.approved) + " of approved", c: pc(D.approvedNotReleased, D.approved) + " of approved", s: "On approved projects, still to be released." },
    unpaid: { n: "Released, not yet paid", v: D.unpaid, a: D.paid, b: D.paid + D.unpaid, k: "amber", h: 1, u: pc(D.unpaid, D.released) + " of released", c: pc(D.unpaid, D.released) + " of released", s: `Released on ${many(D.unpaidN, "project")}, payment still to be made.` },
    carry: { n: "Carry forward", v: D.carry, k: "soft", c: `${many(D.carryN, "project")} from prior FY`, s: sameScale ? "Earlier years, a separate budget: its own small dial, same scale." : `Earlier years, a separate budget: its own small dial, one turn is ${m1(carryFull)}.`, p: "Earlier years, a separate budget.", off: 1 },
    pcd: { n: "PCDs received", v: D.pcd, k: "teal", count: 1, c: `of ${many(D.projects, "project")}`, s: "Projects closed with their PCD. A count of projects.", off: 1 },
  };
  const REL = { su: ["df"], suCut: ["su", "df"], df: ["su"], approved: ["df"], rest: [], approvedNotReleased: ["approved", "released"], budgeted: ["approved"], nonBudgeted: ["budgeted"], remaining: ["df", "approved"], released: ["approved"], releasedEarly: ["released"], unpaid: ["released", "paid"], paid: ["released"] };
  const NUM = { su: 1, df: 2, approved: 3, released: 4, paid: 5 };
  const fig = (i) => i.f || (i.count ? String(i.v) : m1(i.v)), act = (i) => i.go || "View projects", open = () => openList(I[show].of || show);

  // rings from outside in: requested, recommended, approved, released, paid
  const SEG = [
    { k: "su", r: 0, a: 0, b: D.su, c: "gold" },
    { k: "df", r: 1, a: 0, b: D.df, c: "blue" }, { k: "suCut", r: 1, a: D.df, b: D.df + D.suCut, c: "muted", h: 1, t: ["not recommended", "not rec."] },
    { k: "budgeted", p: "approved", r: 2, a: 0, b: D.budgeted, c: "teal" }, { k: "nonBudgeted", p: "approved", r: 2, a: D.budgeted, b: D.approved, c: "teal", up: 1 },
    { k: "remaining", r: 2, a: D.approved, b: D.approved + D.remaining, c: "amber", h: 1, t: ["awaiting approval", "awaiting"] },
    { k: "approvedNotReleased", r: 2, a: D.approved - D.approvedNotReleased, b: D.approved, c: "amber", rail: 1 },
    { k: "released", r: 3, a: 0, b: D.releasedOnApproved, c: "cyan" }, { k: "releasedEarly", p: "released", r: 3, a: D.releasedOnApproved, b: D.released, c: "cyan", h: 1 },
    { k: "paid", r: 4, a: 0, b: D.paid, c: "violet" }, { k: "unpaid", r: 4, a: D.paid, b: D.paid + D.unpaid, c: "amber", h: 1, t: ["not yet paid", "unpaid"] },
  ];
  SEG.forEach((s) => { s.o = 1; s.l = 0; });
  const RMAX = [0, 1, 2, 3, 4].map((r) => Math.max(...SEG.filter((s) => s.r === r).map((s) => s.b))), RNAME = ["Requested", "Recommended", "Approved", "Released", "Paid"], RCOL = ["gold", "blue", "teal", "cyan", "violet"];
  const MARKS = ["paid", "released", "approved", "df", "su"].sort((a, b) => I[a].v - I[b].v);

  let col = {}, G, dpr = 1, k = 1, W = 0, phone = false, tab = false, FF = "Inter", cx = 0, cy = 0, el, face, cvG, cvN, cN, gl, pD, pS, handEl, shEl, faceL, faceR, moon, mid, midIn, say, sayGo, grip, hit, lamp, btns = {}, subs = [], dead = false;
  let sel = null, show = "rest", free = null, theta = reduced ? deg(D.approved) : 0, vel = 0, target = deg(D.approved), t0 = 0, entered = !!reduced, dirty = true, words = true, rest = 0, ms = { a: 0, b: 0, o: 0 }, raf = 0, vis = true, last = 0, backT = 0, clearT = 0, drag = null, swT = 0;
  let crisp = 0, tall = 560, KX = -.55, KY = -.8, PX = 0, PY = 0, near = 0, nearT = 0, tick = 0, slow = 0, seen = 0, subAt = 0, subK = 9, on = reduced ? 1 : 0;

  // the theme's own colours, read once from the page
  const probe = document.createElement("canvas"); probe.width = probe.height = 1; const pg = probe.getContext("2d", { willReadFrequently: true });
  const colours = () => {
    const pr = document.createElement("i"); pr.style.display = "none"; root.append(pr);
    for (const q of ["gold", "blue", "teal", "cyan", "violet", "amber", "soft", "muted"]) { pr.style.color = `var(--${q})`; pg.clearRect(0, 0, 1, 1); pg.fillStyle = "#999"; pg.fillStyle = getComputedStyle(pr).color; pg.fillRect(0, 0, 1, 1); col[q] = [...pg.getImageData(0, 0, 1, 1).data].slice(0, 3); }
    pr.remove(); FF = getComputedStyle(root).getPropertyValue("--sans").trim() || "Inter,system-ui,sans-serif";
  };
  const T = (q) => (q === "muted" || q === "soft" ? "var(--so)" : `var(--${q}T)`), K1 = (q) => (q === "soft" ? "var(--so)" : `var(--${q})`);
  const A = (d) => (d - 90) * RAD;
  const sizeCv = (cv, s, q = dpr) => { cv.width = cv.height = Math.round(s * q); cv.style.width = cv.style.height = s + "px"; const c = cv.getContext("2d"); if (c) c.setTransform(q, 0, 0, q, (s / 2) * q, (s / 2) * q); return c; };
  const arc = (c, r, w, st, a, b) => { c.beginPath(); c.arc(0, 0, Math.max(0, r), A(a), A(b)); c.lineWidth = w; c.strokeStyle = st; c.stroke(); };

  // ── the lettering: numerals of the scale, ring names, what each hatched stretch is ──
  function curved(c, txt, r, at, font, fill, align = "c", flip = false) {
    c.save(); c.font = font; c.fillStyle = fill; c.textAlign = "center"; c.textBaseline = "middle";
    c.textBaseline = "alphabetic"; const bx = c.measureText(/\d/.test(txt) ? "0" : "x"), dy = (bx.actualBoundingBoxAscent - bx.actualBoundingBoxDescent) / 2 + (/\d/.test(txt) ? 0 : .6);
    const w = [...txt].map((_, i) => c.measureText(txt.slice(0, i + 1)).width), tot = w[w.length - 1], span = tot / r / RAD, st = align === "c" ? at - ((flip ? -1 : 1) * span) / 2 : at - span;
    [...txt].forEach((ch, i) => { const m = ((i ? w[i - 1] : 0) + w[i]) / 2, a = st + ((flip ? -1 : 1) * m) / r / RAD; c.save(); c.rotate(a * RAD); c.translate(0, -r); if (flip) c.rotate(Math.PI); c.fillText(ch, 0, dy); c.restore(); });
    c.restore(); return span;
  }
  // a name plate let into the ring: black-green enamel in a hair of brass, its ends rounded like the ring's own width
  function plate(c, R, w, a, b, flush) {
    const h = w / 2 - .4, q = h / R / RAD, x = (d, r) => [Math.cos(A(d)) * r, Math.sin(A(d)) * r]; if (b - a < 2.2 * q) return;
    c.beginPath(); c.arc(0, 0, R + h, A(a + q), A(flush ? b : b - q)); if (!flush) c.arc(...x(b - q, R), h, A(b - q), A(b - q) + Math.PI); c.arc(0, 0, R - h, A(flush ? b : b - q), A(a + q), true); c.arc(...x(a + q, R), h, A(a + q) + Math.PI, A(a + q) + TAU); c.closePath();
    c.fillStyle = "#07100C"; c.fill(); c.lineWidth = 1; c.strokeStyle = "rgba(217,178,108,.62)"; c.stroke();
  }
  function names(now) {
    const c = cN, S = 2 * G.R, e = entered ? 9 : (now - t0) / 1000, o = entered ? 1 : ease((e - .9) / .6), f = `650 ${G.ef}px ${FF}`; c.clearRect(-S / 2, -S / 2, S, S);
    const step = nice(FULL / 12); c.globalAlpha = entered ? 1 : ease((e - .35) / .6);
    for (let v = step, i = 1; v < FULL; v += step, i++) { const d = deg(v); if ((phone && i % 2) || d > 360 - (phone ? 15 : 12)) continue; const nt = phone ? String(v) : v.toLocaleString("en-US"), nff = `600 ${G.nf}px 'Bodoni Moda',Didot,Georgia,serif`; c.font = nff; if (Math.abs((entered ? target : deg(D.approved)) - d) < c.measureText(nt).width / 2 / G.nr / RAD + (phone ? 7 : 11) / G.nr / RAD) continue;   // the numeral the hand rests on is left out, never half covered
      curved(c, nt, G.nr, d, nff, css(IVORY, .96), "c", d > 95 && d < 265); }
    const wid = (t, r) => c.measureText(t).width / r / RAD, light = (q) => css(q === "muted" ? [203, 213, 206] : mix(col[q], W3, .42));
    RNAME.forEach((n, i) => { const so = SEG.find((s) => s.r === i).o, R = G.r[i]; c.font = f; const sp = wid(n, R), cap = G.ws[i] * .42 / R / RAD, full = deg(RMAX[i]) > 360 - sp - 6; c.globalAlpha = o * (.62 + .38 * so);
      if (full) plate(c, R, G.ws[i], 359.2 - sp - 2 * cap, 359.7, true);
      curved(c, n, R, 359.2 - cap, f, light(RCOL[i]), "e"); });
    for (const q of SEG) { if (!q.t) continue; let a = deg(q.a), b = deg(q.b); const R = G.r[q.r]; c.font = f; b = Math.min(b, 358 - wid(RNAME[q.r], R) - .84 * G.ws[q.r] / R / RAD);
      const t = q.t.find((x) => wid(x, R) + (phone ? 12 : 16) < b - a); if (!t) continue; const sp = wid(t, R), m = (a + b) / 2, pd = G.ws[q.r] * .42 / R / RAD; c.globalAlpha = o * (.62 + .38 * q.o);
      plate(c, R, G.ws[q.r], m - sp / 2 - pd, m + sp / 2 + pd); curved(c, t, R, m, f, light(q.c), "c", m > 95 && m < 265); }
    const nq = SEG.find((q) => q.rail);
    if (D.approvedNotReleased > 0 && deg(nq.b - nq.a) > .8) { const R = G.r[3], t = phone ? "not released" : "not yet released"; c.font = f; const sp = wid(t, R), w = deg(nq.b) - Math.max(deg(nq.a), deg(RMAX[3])), m = w > sp + 14 ? deg(nq.b) - w / 2 : Math.max(deg(nq.b), deg(RMAX[3])) + (phone ? 8 : 6) + sp / 2;
      if (m + sp / 2 < 360 - wid(RNAME[3], R) - 9) { c.globalAlpha = o * (.62 + .38 * nq.o); curved(c, t, R, m, f, light("amber"), "c", m > 95 && m < 265); } }
    c.globalAlpha = 1;
  }

  // ── the watch ──
  const S4 = new Float32Array(NS * 4), C4 = new Float32Array(NS * 4), O1 = new Float32Array(NS), R2 = new Float32Array(10), L1 = new Float32Array(5), P4 = new Float32Array(20), PA = new Float32Array(5);
  function setUp() { // everything that only changes with the size or the figures
    const step = nice(FULL / 12);
    SEG.forEach((s, i) => { S4.set([turn(s.a), turn(s.b), s.r, s.rail ? 2 : s.h ? 1 : 0], i * 4); C4.set([...lin(s.up ? mix(col[s.c], W3, .42) : col[s.c]), 0], i * 4); });
    for (let i = SEG.length; i < NS; i++) S4.set([0, 0, -1, 0], i * 4);
    G.r.forEach((r, i) => R2.set([r, G.ws[i]], i * 2));
    ["su", "df", "approved", "released", "paid"].forEach((q, i) => P4.set([...lin(col[I[q].k]), turn(I[q].v)], i * 4));
    pD.use(); pD.arr("u_seg[0]", 4, S4); pD.arr("u_r[0]", 2, R2); pD.arr("u_pip[0]", 4, P4); pD.u("u_tk", [turn(step / (phone ? 10 : 20)), turn(step)]);
    pD.u("u_R", [G.R, G.rim, G.sO, G.sI]); pD.u("u_G", [G.gl, G.co, 0, 0]); pD.u("u_s", G.s);
  }
  const lims = (e) => { for (let r = 0; r < 5; r++) L1[r] = entered ? 1.01 : ease((e - .10 * (4 - r) - .15) / 1.2) * turn(RMAX[r]) + 1e-4; };
  function watch(now) {
    const e = entered ? 9 : (now - t0) / 1000; lims(e);
    if (!gl) return flat();
    SEG.forEach((s, i) => { C4[i * 4 + 3] = s.l; O1[i] = s.o; }); ["su", "df", "approved", "released", "paid"].forEach((q, i) => { PA[i] = I[q].v > 0 && I[q].v < FULL - 1e-6 ? (entered ? 1 : ease((e - 1) / .5)) * (.35 + .65 * SEG.find((s) => (s.p || s.k) === q).o) : 0; });
    pD.use(); pD.u("u_res", [cvG.width, cvG.height]); pD.u("u_k", k); pD.u("u_K", [KX, KY]); pD.u("u_on", on); pD.arr("u_col[0]", 4, C4); pD.arr("u_o[0]", 1, O1); pD.arr("u_lim[0]", 1, L1); pD.arr("u_pa[0]", 1, PA);
    const mc = lin(free != null ? IVORY : mix(col[I[show].k] || IVORY, W3, .25)); pD.u("u_ms", [...mc, ms.o]); pD.u("u_mr", [ms.a / 360, ms.b / 360]); gl.draw(cvG.width, cvG.height);
  }
  // the same light on the two small cases (drawn with the same context, then copied out)
  function small(now) {
    if (!gl || !pS) return subs.forEach(flatSub); subAt = now; subK = Math.atan2(KY, KX); pS.use();
    for (const q of subs) { const n = q.cv.width; if (n > cvG.width || n > cvG.height) { flatSub(q); continue; }
      pS.u("u_res", [n, n]); pS.u("u_k", dpr); pS.u("u_K", [KX, KY]); pS.u("u_on", on); pS.u("u_s", q.d / 132); pS.u("u_R", [q.d / 2, 0, 0, 0]); pS.u("u_kind", q.k === "carry" ? 0 : 1);
      if (q.k === "carry") { const st = nice(carryFull / 12); pS.u("u_a", clamp(D.carry / carryFull, 0, 1) * (entered ? 1 : ease(((now - t0) / 1000 - .5) / 1.2))); pS.u("u_n", [Math.round(carryFull / st) * 5, 0]); pS.u("u_c", lin([214, 219, 212])); }
      else { pS.u("u_a", 0); pS.u("u_n", [Math.max(1, D.projects), D.pcd]); pS.u("u_c", lin(mix(col.teal, W3, .12))); }
      gl.draw(n, n); const c = q.cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.drawImage(cvG, 0, cvG.height - n, n, n, 0, 0, n, n); }
  }
  // no WebGL: the same truth in plain 2D
  function flat() {
    const c = cvG.getContext("2d"), h = cvG.width / k / 2; c.setTransform(k, 0, 0, k, h * k, h * k); c.clearRect(-h, -h, 2 * h, 2 * h);
    const g = c.createConicGradient(-2.3, 0, 0); [[0, [250, 228, 180]], [.13, [120, 86, 40]], [.38, [92, 66, 30]], [.5, [214, 176, 110]], [.63, [104, 74, 34]], [.88, [130, 95, 46]], [1, [250, 228, 180]]].forEach(([q, x]) => g.addColorStop(q, css(x)));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, G.R, 0, TAU); c.fill(); c.fillStyle = "#0B1511"; c.beginPath(); c.arc(0, 0, G.sO, 0, TAU); c.fill(); arc(c, G.sI, 1.6, css(BRASS, .8), 0, 360);
    const st = nice(FULL / 12); for (let v = st / 5; v < FULL; v += st / 5) { const d = deg(v), a = A(d), L = Math.abs(v / st - Math.round(v / st)) < 1e-6 ? 9 : 4; if (d > 356) break; c.strokeStyle = css(BRASS, .9); c.lineWidth = L > 5 ? 2 : 1; c.beginPath(); c.moveTo(Math.cos(a) * (G.sO - 1), Math.sin(a) * (G.sO - 1)); c.lineTo(Math.cos(a) * (G.sO - 1 - L * G.s), Math.sin(a) * (G.sO - 1 - L * G.s)); c.stroke(); }
    G.r.forEach((r, i) => { arc(c, r, G.ws[i] + 2, css(BRASS, .35), 0, 360); arc(c, r, G.ws[i], "#060C09", 0, 360); });
    SEG.forEach((s) => { const lim = L1[s.r] * 360, b = Math.min(deg(s.b), lim), a = deg(s.a); if (b <= a) return; const R = s.rail ? G.r[s.r] - G.ws[s.r] * .31 : G.r[s.r], w = s.rail ? G.ws[s.r] * .38 : G.ws[s.r]; c.globalAlpha = .3 + .7 * s.o;
      if (!s.h) return arc(c, R, w, css(s.up ? mix(col[s.c], W3, .4) : mix(col[s.c], K3, .12)), a, b);
      arc(c, R, w, css(col[s.c], .16), a, b); c.save(); c.setLineDash([2, 3.6]); arc(c, R, w - 1, css(col[s.c], .8), a, b); c.restore(); });
    c.globalAlpha = 1; if (ms.o > .01) arc(c, G.sI + 1.5, 3, css(IVORY, ms.o), ms.a, ms.b); c.fillStyle = "#0A130F"; c.beginPath(); c.arc(0, 0, G.gl, 0, TAU); c.fill(); arc(c, G.gl + G.co / 2, G.co, g, 0, 360);
  }
  function flatSub(q) { const c = sizeCv(q.cv, q.s), R = q.d / 2; c.clearRect(-q.s, -q.s, 2 * q.s, 2 * q.s); c.fillStyle = "#0A130F"; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); arc(c, R - 2, 4, css(BRASS), 0, 360);
    if (q.k === "carry") { arc(c, R * .7, R * .16, "#040806", 0, 360); arc(c, R * .7, R * .16, "#D6DBD4", 0, clamp(D.carry / carryFull, 0, 1) * 360); }
    else for (let i = 0; i < D.projects; i++) { const a = A(((i + .5) / D.projects) * 360), o = R * .88, L = i < D.pcd ? R * .2 : R * .13; c.strokeStyle = i < D.pcd ? css(col.teal) : "rgba(217,178,108,.45)"; c.lineWidth = i < D.pcd ? 2 : 1; c.beginPath(); c.moveTo(Math.cos(a) * o, Math.sin(a) * o); c.lineTo(Math.cos(a) * (o - L), Math.sin(a) * (o - L)); c.stroke(); } }

  // ── layout ──
  function pack(ro, ri, gap) { let lo = 0, hi = (ro * ro) / 2; for (let n = 0; n < 40; n++) { const q = (lo + hi) / 2; let o = ro; G.r = []; G.ws = []; for (let i = 0; i < 5; i++) { const w = o - Math.sqrt(Math.max(0, o * o - 2 * q)); G.ws.push(w); G.r.push(o - w / 2); o -= w + gap; } o + gap > ri ? (lo = q) : (hi = q); } }
  const mk = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; p.append(e); return e; };
  const say1 = (i) => `${i.n}: ${i.count ? i.v : "PKR " + m1(i.v)}. ${(i.c + ". " + i.s).replace(/\*/g, "")} ${act(i)}.`;
  const btn = (q, cls, html, p) => { const i = I[q], b = mk("button", cls, p); b.type = "button"; b.dataset.k = q; b.style.setProperty("--k", K1(i.k)); b.innerHTML = html; b.setAttribute("aria-label", say1(i)); btns[q] = b; return b; };
  const mark = (q) => `<span class="${C}-k${I[q].h ? " h" : ""}" aria-hidden="true">${NUM[q] || ""}</span>`;
  const reading = (q, p) => { const i = I[q]; return btn(q, C + "-r", `${mark(q)}<span class="n">${LONG[i.n] || i.n}</span><span class="f">${fig(i)}</span><span class="u">${i.u}</span>`, p); };
  const under = (q, label, v, p) => (q ? btn(q, C + "-b", `<span>${label}</span><b>${v}</b>`, p) : void (mk("div", C + "-b", p).innerHTML = `<span>${label}</span><b>${v}</b>`));
  // a Breguet hand: a slim faceted blade, a hollow moon over the scale (the figure is read through it), a fine tip
  const handSVG = (sh) => { const x = 16, mr = G.mr, my = G.R - G.mm, w = phone ? 3.4 : 5.6 * G.s, b = G.R - G.gl - G.co + 1, e = my + mr, tip = G.R - G.sO + 1.5;
    if (sh) return `<svg width="32" height="${G.R}" style="filter:blur(1.5px)"><path d="M${x - w} ${b}L${x - 1.2} ${e}H${x + 1.2}L${x + w} ${b}Z M${x - 1} ${my - mr}L${x} ${tip}L${x + 1} ${my - mr}Z"/><circle cx="${x}" cy="${my}" r="${mr}" fill="none" stroke="#000" stroke-width="2.6"/></svg>`;
    return `<svg width="32" height="${G.R}"><defs><linearGradient id="${C}-hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6DC"/><stop offset=".45" stop-color="#D3A85F"/><stop offset="1" stop-color="#7C5723"/></linearGradient></defs>
      <path d="M${x - w - .7} ${b}L${x - 1.9} ${e}L${x} ${tip - 1.2}L${x + 1.9} ${e}L${x + w + .7} ${b}Z" fill="#0A0E0B" opacity=".55"/>
      <path class="fl" d="M${x} ${b}H${x - w}L${x - 1.2} ${e}H${x}Z M${x} ${my - mr}H${x - 1.4}L${x} ${tip}Z" fill="#FFF3D2"/><path class="fr" d="M${x} ${b}H${x + w}L${x + 1.2} ${e}H${x}Z M${x} ${my - mr}H${x + 1.4}L${x} ${tip}Z" fill="#A67A36"/>
      <circle cx="${x}" cy="${my}" r="${mr}" fill="none" stroke="#0A0E0B" stroke-opacity=".6" stroke-width="4.4"/><circle class="mo" cx="${x}" cy="${my}" r="${mr - 1.4}" opacity="0"/><circle cx="${x}" cy="${my}" r="${mr}" fill="none" stroke="url(#${C}-hg)" stroke-width="2.7"/></svg>`; };

  function build() {
    W = root.clientWidth; if (!W) return; colours(); dpr = Math.min(2, window.devicePixelRatio || 1); k = dpr; phone = W < 960; tab = phone && W >= 760; btns = {}; subs = [];
    el && el.remove(); gl = null; el = document.createElement("div"); el.className = C + (phone ? " ph" : W < 1060 ? " nw" : "") + (tab ? " tb" : ""); el.setAttribute("role", "group"); el.setAttribute("aria-label", `The capital dial, PKR million. ${turnTxt}.`); root.append(el);
    mk("div", C + "-stone", el); mk("div", C + "-shade", el); lamp = mk("div", C + "-lamp", el);
    if (phone) { const R = tab ? clamp(W * .24, 170, 215) : Math.min(196, (W - 14) / 2), q = R / 172, rim = 9.5 * q, sO = R - rim, sI = sO - 19.5 * q; G = { R, pad: tab ? 34 : 24, rim, sO, sI, s: .66 * q, nf: Math.max(12, 12.6 * Math.min(1.15, q)), nr: sI + 6.5 * q, ef: 12, co: 3 * q, gl: 56 * q, mr: 6.6, mm: (sO + sI) / 2 }; pack(sI - 2 * q, G.gl + G.co + 2.4 * q, 2.6 * q); }
    else { const R = clamp(238 + (W - 1074) * .145, 196, 278), s = R / 277, rim = 19 * s, sO = R - rim, sI = sO - 30 * s; G = { R, pad: 60, rim, sO, sI, s, nf: 15.5 * Math.max(.92, s), nr: sI + 9.4 * s, ef: Math.max(12.5, 13.4 * s), co: 5 * s, gl: 101 * s, mr: 9 * s, mm: (sO + sI) / 2 }; pack(sI - 4 * s, G.gl + G.co + 4 * s, 4.2 * s); }
    const R = G.R, box = 2 * (R + G.pad), st = el.style, gs = G.gl / 101;
    st.setProperty("--mf", (phone ? 30 * (R / 172) : 46 * gs) + "px"); st.setProperty("--mn", (phone ? 12.5 : Math.max(13, 14.5 * gs)) + "px"); st.setProperty("--ms", (phone ? 12 : Math.max(12, 12.8 * gs)) + "px"); st.setProperty("--mw", Math.round(G.gl * (phone ? 1.5 : 1.52)) + "px");
    const wide = W >= 1300, mids = W >= 1120; st.setProperty("--h", (phone ? 21 : wide ? 25 : mids ? 22 : 20) + "px"); st.setProperty("--rn", (wide ? 15 : W < 1060 && !phone ? 13 : 14) + "px"); st.setProperty("--rf", (wide ? 33 : mids ? 28 : W < 1060 ? 21.5 : 24.5) + "px");
    const head = (p, t, u) => { const h = mk("div", C + "-hd", p); mk("h3", "", h).textContent = t; mk("p", C + "-sub", h).textContent = u; return h; };
    face = document.createElement("div"); face.className = C + "-face"; cx = cy = R;
    if (phone) { head(el, tab ? "Where this year's budget stands" : "This year's budget", `PKR million. ${turnTxt}.`); const lf = mk("div", "", el); lf.append(face); face.style.cssText = `width:${2 * R}px;height:${2 * R}px;margin:${tab ? 0 : 12}px ${tab ? "0" : "auto"} ${tab ? 14 : 10}px;${tab ? "" : `left:50%;margin-left:-${R}px`}`; mobile(lf); }
    else { const H = Math.max(560, Math.round(2 * R + 44)); st.height = H + "px"; el.append(face); face.style.cssText = `left:${Math.round(W / 2 - R)}px;top:${Math.round(H / 2 - R - 2)}px;width:${2 * R}px;height:${2 * R}px`; desktop(H, wide, mids, head); }
    // the watch, bottom to top: metal and enamel, lettering, the hand, the readout
    cvG = mk("canvas", "", face); cvG.width = cvG.height = Math.round(box * k); cvG.style.cssText = `left:${-G.pad}px;top:${-G.pad}px;width:${box}px;height:${box}px`;
    const fail = () => { gl = null; const n = cvG.cloneNode(); cvG.replaceWith(n); cvG = n; dirty = true; };
    gl = glOn(cvG); if (gl && gl.soft && !hq) slow = 1; if (gl) { pD = gl.make(DIAL); pS = gl.make(SUB); if (!pD) fail(); else setUp(); } else fail();
    cvG.addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); if (!dead) { fail(); frameOnce(); } });
    cvN = mk("canvas", "", face); cN = sizeCv(cvN, 2 * R); cvN.style.left = cvN.style.top = "0px";
    hit = mk("div", C + "-hit", face); hit.style.cssText = `inset:0`;
    shEl = mk("div", C + "-hand", face); handEl = mk("div", C + "-hand", face); for (const h of [shEl, handEl]) h.style.cssText = `left:${R - 16}px;top:0;width:32px;height:${R}px`;
    shEl.style.opacity = .5; shEl.innerHTML = handSVG(1); handEl.innerHTML = handSVG(0); faceL = handEl.querySelector(".fl"); faceR = handEl.querySelector(".fr"); moon = handEl.querySelector(".mo");
    mid = mk("div", C + "-mid", face); mid.style.cssText = `left:${R - G.gl}px;top:${R - G.gl}px;width:${2 * G.gl}px;height:${2 * G.gl}px`; midIn = mk("div", "", mid);
    grip = mk("button", C + "-grip", face); grip.type = "button"; grip.setAttribute("role", "slider"); grip.setAttribute("aria-label", "Turn the hand of the dial"); grip.setAttribute("aria-valuemin", "0"); grip.setAttribute("aria-valuemax", FULL.toFixed(1));
    const a = el.getBoundingClientRect(), b = face.getBoundingClientRect(); tall = a.height; st.setProperty("--cx", b.left - a.left + R + "px"); st.setProperty("--cy", b.top - a.top + R + "px"); st.setProperty("--cr", R + "px");
    setText(true); dirty = words = true; subK = 9; bind(); place(); if (!entered && !reduced) intro(); frameOnce();
  }
  const subDial = (q, d, p, l) => { const i = I[q], b = btn(q, C + "-c", `<i><canvas></canvas><span class="f${i.count ? " big" : ""}">${fig(i)}</span></i><span><span class="n">${i.n}</span><span class="u">${l}</span></span>`, p), cv = b.querySelector("canvas"), s = d + 52; cv.width = cv.height = Math.round(s * dpr); cv.style.width = cv.style.height = s + "px"; subs.push({ k: q, cv, d, s }); };

  function desktop(H, wide, mids, head) {
    const pad = wide ? 34 : mids ? 28 : 22, gut = wide ? 40 : mids ? 32 : 26, w = Math.round(W / 2 - G.R - gut - pad), top = wide ? 24 : 20;
    const colm = (side) => { const c = mk("div", C + "-col", el); c.style.cssText = `${side}:${pad}px;width:${w}px;top:${top}px;bottom:${top - 6}px`; return c; }, grp = (p) => mk("div", C + "-g", p);
    const L = colm("left"), Q = colm("right"); el.style.setProperty("--cd", Math.min(wide ? 122 : mids ? 112 : 104, (w - 10) / 2) + "px");
    head(L, w < 330 ? "This year's budget" : "Where this year's budget stands", `PKR million. ${w < 300 ? "One full turn is " + m1(FULL) : turnTxt}.`); let g;
    g = grp(L); reading("su", g); g = grp(L); reading("df", g);
    g = grp(L); reading("approved", g); under("budgeted", `Budgeted, ${D.budgetedN}`, m1(D.budgeted), g); under("nonBudgeted", `Non-budgeted, ${D.nonBudgetedN}`, m1(D.nonBudgeted), g);
    g = grp(L); reading("released", g); under("", `${onApp} of ${W < 1060 ? "" : "what is "}approved`, m1(D.releasedOnApproved), g); under("releasedEarly", early ? `Before approval, on ${D.releasedEarlyN}` : "Before approval", m1(D.releasedEarly), g);
    g = grp(L); reading("paid", g);
    head(Q, "What has not moved on", "Hatched on the dial.");
    for (const q of ["suCut", "remaining", "approvedNotReleased", "unpaid"]) reading(q, grp(Q));
    const z = mk("section", "", Q), ap = mk("p", C + "-ap", z); ap.innerHTML = "<b>Kept apart</b><span>not on the big dial</span>"; const box = mk("div", C + "-subs", z), cd = Math.min(wide ? 122 : mids ? 112 : 104, (w - 10) / 2);
    subDial("carry", cd, box, `${many(D.carryN, "project")}, prior FY`); subDial("pcd", cd, box, `of ${many(D.projects, "project")}`);
  }
  function mobile(lf) {
    const s = mk("div", C + "-say", lf); say = mk("p", "", s); say.setAttribute("aria-live", "polite"); sayGo = mk("button", "", s); sayGo.type = "button"; sayGo.onclick = open;
    const rt = tab ? mk("div", "", el) : el, g = mk("div", C + "-grid", rt), four = W >= 600 && !tab; g.style.setProperty("--cols", four ? 4 : 2); if (W < 336) g.style.columnGap = "12px";
    for (let i = four ? 2 : 1; i--;) for (const t of ["<b>Solid</b> on the dial", "<b>Hatched</b>, not moved on"]) mk("p", C + "-th", g).innerHTML = t;
    const cell = (q, n, u, sm) => btn(q, C + "-r" + (sm ? " sm" : ""), `${mark(q)}<span class="t"><span class="f">${fig(I[q])}</span><span class="n">${n}</span><span class="u">${u}</span></span>`, g);
    cell("su", "SU requested", many(D.suProposals, "proposal")); cell("suCut", "Not recommended", "by DF, " + pc(D.suCut, D.su) + " of SU");
    cell("df", "DF recommended", `${pc(D.df, D.su)} of SU, ${D.projects} proj.`); cell("remaining", "Remaining CAPEX", pc1(D.remaining, D.df) + " of DF");
    cell("approved", "Approved", `${D.approvedN} of ${D.projects}, ${pc(D.approved, D.df)} of DF`); cell("approvedNotReleased", "Not yet released", pc(D.approvedNotReleased, D.approved) + " of approved");
    cell("released", "Budget released", onApp + " of approved" + (early ? "*" : "")); cell("unpaid", "Not yet paid", pc(D.unpaid, D.released) + " of released");
    cell("paid", "Payments made", pc(D.paid, D.released) + " of released"); cell("releasedEarly", "Released early", early ? `*on ${D.releasedEarlyN} not approved` : "none so far");
    cell("budgeted", "Budgeted", D.budgetedN, 1); cell("nonBudgeted", "Non-budgeted", D.nonBudgetedN, 1);
    mk("p", C + "-ap", rt).innerHTML = "<b>Kept apart</b>Not on the big dial."; const box = mk("div", C + "-subs", rt), cd = tab ? 124 : Math.min(112, (W - 60) / 2); el.style.setProperty("--cd", cd + "px");
    subDial("carry", cd, box, `${many(D.carryN, "project")} from prior FY`); subDial("pcd", cd, box, `of ${many(D.projects, "project")}, a count`);
  }

  // ── the readout ──
  const LONG = { "Approved, not yet released": "Not yet released", "Released, not yet paid": "Not yet paid", "Not recommended by DF": "Not recommended", "Released before approval": "Before approval" };
  const SHORT = { "Approved so far": "Approved", "Approved, not yet released": "Not released", "Released, not yet paid": "Not yet paid", "Not recommended by DF": "Not rec.", "Released before approval": "Early", "SU requested": "Requested", "DF recommended": "Recommended", "Remaining CAPEX": "Remaining", "Payments made": "Paid", "Budget released": "Released", "PCDs received": "PCDs", "The hand is at": "Hand at" };
  const NM = { paid: "payments made", released: "budget released", approved: "approved", df: "DF recommended", su: "SU requested" };
  function words_() {
    if (free != null) { const v = (free / 360) * FULL, lo = [...MARKS].reverse().find((q) => I[q].v <= v), hi = MARKS.find((q) => I[q].v > v); return { n: "The hand is at", k: "soft", f: m1(v), c: pc(v, FULL) + (suTop ? " of SU requested" : " of the full turn"), s: lo && hi ? `Past ${NM[lo]}, short of ${NM[hi]}.` : hi ? `Short of ${NM[hi]}.` : "The full request." }; }
    const i = I[show]; return { n: i.n, k: i.k, f: fig(i), c: W < 1060 ? i.c.replace("of what DF", "of DF") : i.c, s: (phone && i.p) || (W < 1060 ? i.s.replace(" to explore", "") : i.s), go: act(i) };
  }
  let lastTxt = "";
  function setText(now) {
    const h = words_(), key = JSON.stringify(h); if (key === lastTxt && !now) return; lastTxt = key; clearTimeout(swT);
    const c = phone ? h.c.replace(" recommended", "").replace(" requested", "").replace("One full turn of the dial", "one full turn").replace(/ projects from prior FY/, " projects").replace("what ", "") : h.c;
    const put = () => { const lg = h.f.length > 7; midIn.innerHTML = `<span class="n" style="color:${T(h.k)}">${phone ? SHORT[h.n] || h.n : LONG[h.n] || h.n}</span><span class="f" style="${h.f.length > 5 ? `font-size:calc(var(--mf)*${lg ? .66 : .76})` : ""}">${h.f}</span><span class="c">${c}</span>` + (phone ? "" : `<span class="s">${h.s}</span>${h.go ? `<button type="button" tabindex="-1" class="${C}-go">${h.go}</button>` : ""}`); midIn.classList.remove("sw"); const b = midIn.querySelector("button"); if (b) b.onclick = open; };
    moon.style.fill = h.k === "soft" || h.k === "muted" ? "var(--so)" : `var(--${h.k})`;
    if (say && phone) { say.textContent = h.s; sayGo.textContent = h.go || "View projects"; sayGo.style.visibility = h.go ? "visible" : "hidden"; }
    if (now || reduced || free != null) put(); else { midIn.classList.add("sw"); swT = setTimeout(put, 110); }
  }
  const aim = (q) => (I[q].off ? 0 : deg(I[q].b));
  function select(q, keep) {
    clearTimeout(backT); clearTimeout(clearT); if (!entered && q) finish(); free = null; if (q === sel && q) return;
    sel = q; el.classList.toggle("sel", !!q); for (const b in btns) btns[b].classList.toggle("on", b === q);
    if (q) { show = q; target = aim(q); setText(); } else if (!keep) backT = setTimeout(() => { show = "rest"; target = aim(show); setText(); touch(); }, 1700);
    touch();
  }
  const leave = () => { clearTimeout(clearT); clearT = setTimeout(() => select(null), 140); };
  const touch = () => { dirty = words = true; frameOnce(); };
  const opac = (s) => { if (free != null) return .85; if (!sel) return 1; if (I[sel].off) return .25; return s.k === sel || s.p === sel ? 1 : REL[sel].some((r) => r === s.k || r === s.p) ? .6 : .16; };

  // ── the loop: the metal is drawn again only when the light or the figures move ──
  function step(now) {
    const gap = now - last, dt = Math.min(.034, gap / 1000 || .016); last = now; const s = now / 1000;
    if (!entered) { const e = (now - t0) / 1000; on = smooth((e + .1) / .9); target = theta = ease((e - .25) / 1.4) * deg(D.approved); vel = 0; dirty = words = true; if (e > 1.75) finish(); }
    if (reduced) { theta = target; vel = 0; SEG.forEach((q) => { q.o = opac(q); q.l = sel && (q.k === sel || q.p === sel) ? 1 : 0; }); }
    if (Math.abs(target - theta) > .02 || Math.abs(vel) > .05) { if (entered && !reduced) { const kk = drag ? 230 : 62, cc = drag ? 26 : 11.5; for (let i = 0; i < 2; i++) { vel += (((target - theta) * kk - vel * cc) * dt) / 2; theta += (vel * dt) / 2; } if (theta < 0) { theta = 0; vel *= -.25; } if (theta > 360) { theta = 360; vel *= -.25; } } } else theta = target;
    for (const q of SEG) { const lt = sel && !I[sel].off && (q.k === sel || q.p === sel) ? 1 : 0, o = opac(q); if (Math.abs(lt - q.l) > .01) { q.l += (lt - q.l) * Math.min(1, dt * 12); dirty = true; } else q.l = lt; if (Math.abs(o - q.o) > .01) { q.o += (o - q.o) * Math.min(1, dt * 12); dirty = words = true; } else q.o = o; }
    const i = I[show], lit = free != null || (sel && !i.off), a = free != null ? 0 : i.off ? 0 : deg(i.a), b = free != null ? theta : i.off ? 0 : i.a > 0 ? deg(i.b) : reduced ? deg(i.b) : Math.min(Math.max(0, theta), deg(i.b) + 1); const mo = lit ? 1 : 0;
    if (Math.abs(mo - ms.o) > .01) { ms.o += reduced ? mo - ms.o : (mo - ms.o) * Math.min(1, dt * 9); dirty = true; } else ms.o = mo; if (lit) { if (Math.abs(ms.a - a) + Math.abs(ms.b - b) > .02) dirty = true; ms.a = a; ms.b = b; }
    // the lamp: it follows the hand of the reader, and wanders a little by itself. On opening it is carried round the watch
    let turned = 0; if (slow) rest = 0;
    if (!reduced) {
      near += (nearT - near) * Math.min(1, dt * 3.2); const w = -2.18 + .30 * Math.sin(s * .23) + .10 * Math.sin(s * .61), e = entered ? 0 : (1 - smooth((now - t0) / 1650)) * 2.3, q = 1 - near * .86;
      const tx = Math.cos(w + e) * q + PX * near * 1.15, ty = Math.sin(w + e) * q + PY * near * 1.15, sp = entered ? Math.min(1, dt * 5) : 1, ox = KX, oy = KY; KX += (tx - KX) * sp; KY += (ty - KY) * sp; const l = Math.hypot(KX, KY); if (l < .3) { KX = KX / (l || 1) * .3; KY = KY / (l || 1) * .3; } turned = Math.hypot(KX - ox, KY - oy);
      rest += ((!slow && entered && !sel && free == null && !drag ? 1 : 0) - rest) * Math.min(1, dt * 2.2);
    }
    // With a graphics card the lamp never quite stands still (a third of the frames at rest). Without one the metal is
    // drawn only while something happens, coarser, and once more in full when it has settled.
    tick++; const idle = !dirty && turned < .006, busy = dirty || (near > .15 && turned > .004); if (slow && busy) crisp = now + 260;
    if (slow ? (busy && (dirty || tick % 2 === 0)) || (crisp && now > crisp) : dirty || (!reduced && tick % (idle ? 3 : 1) === 0)) {
      const nk = slow && !reduced && now <= crisp ? Math.max(.55, dpr * .55) : dpr; if (nk !== k) { k = nk; cvG.width = cvG.height = Math.round(2 * (G.R + G.pad) * k); } if (now > crisp) crisp = 0;
      if (reduced) { if (!subAt || subK === 9) small(now); } else if (gl && entered && subs.length && Math.abs(Math.sin((Math.atan2(KY, KX) - subK) / 2)) > (near > .2 ? .05 : .14) && now - subAt > (slow ? 1500 : 220)) small(now); else if (!entered && now - subAt > 90) small(now);
      watch(now); dirty = false; }
    if (words) { names(now); words = false; }
    place();
    if (!reduced && tick % 2 === 0) { lamp.style.transform = `translate3d(${(W * (.5 + .42 * KX)).toFixed(1)}px,${(tall * (.45 + .5 * KY)).toFixed(1)}px,0)`; moon.setAttribute("opacity", (rest * (.16 + .12 * Math.sin(s * 1.4)) + (sel || free != null ? .3 : 0)).toFixed(2)); }
    // too many late frames: treat it like a machine without a graphics card (never in the test capture mode)
    if (!hq && !reduced && !slow && entered && gap < 400) { seen = seen * .97 + gap * .03; if (seen > 25 && now - t0 > 5000) { slow = 1; crisp = now; } }
  }
  function place() {
    const a = (theta + (reduced ? 0 : rest * .5 * Math.sin((last / 1000) * 1.3))).toFixed(3); handEl.style.transform = `rotate(${a}deg)`; const l = Math.hypot(KX, KY) || 1; shEl.style.transform = `translate(${((-KX / l) * 4).toFixed(1)}px,${((-KY / l) * 5).toFixed(1)}px) rotate(${a}deg)`;
    const t = theta * RAD, side = (Math.cos(t) * KX + Math.sin(t) * KY) / l; faceL.style.fill = css(mix([148, 106, 46], [255, 246, 220], clamp(.5 - side * .62, 0, 1))); faceR.style.fill = css(mix([148, 106, 46], [255, 246, 220], clamp(.5 + side * .62, 0, 1)));
    if (grip) { const q = A(theta), r = G.mm; grip.style.transform = `translate(${(cx + Math.cos(q) * r - 23).toFixed(1)}px,${(cy + Math.sin(q) * r - 23).toFixed(1)}px)`; const v = Math.round((theta / 360) * FULL * 10) / 10; if (grip._v !== v && entered) { grip._v = v; grip.setAttribute("aria-valuenow", v); grip.setAttribute("aria-valuetext", m1(v)); } }
  }
  // without a graphics card nothing drifts at rest, so the loop itself stops until the reader does something
  const asleep = () => slow && entered && !dirty && !words && !crisp && !drag && theta === target && Math.abs(near - nearT) < .01 && SEG.every((q) => q.o === opac(q)) && ms.o === (free != null || (sel && !I[sel].off) ? 1 : 0);
  function loop(now) { raf = 0; if (dead) return; step(now); if (asleep()) return; if (vis && !document.hidden && !reduced) raf = requestAnimationFrame(loop); }
  function frameOnce() { if (dead || !el) return; if (reduced) { cancelAnimationFrame(raf); raf = requestAnimationFrame((t) => { raf = 0; if (!dead) step(t); }); return; } if (!raf && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function intro() { t0 = performance.now(); theta = 0; el.querySelectorAll(`.${C}-hd,.${C}-g,.${C}-ap,.${C}-c,.${C}-grid>*,.${C}-say`).forEach((b, i) => { b.classList.add(C + "-fade"); b.style.animationDelay = Math.min(1, .15 + i * .06) + "s"; }); mid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 500, fill: "backwards" }); for (const c of [shEl, handEl]) c.animate([{ opacity: 0 }, {}], { duration: 350, delay: 120, fill: "backwards" }); }
  function finish() { if (entered) return; entered = true; on = 1; target = aim(show); theta = clamp(theta, 0, 360); subK = 9; dirty = words = true; setTimeout(() => el && el.querySelectorAll("." + C + "-fade").forEach((b) => { b.classList.remove(C + "-fade"); b.style.animationDelay = ""; }), 900); }

  // ── the reader's hand ──
  function pick(x, y) { const r = Math.hypot(x, y), d = (Math.atan2(x, -y) / RAD + 360) % 360, v = (d / 360) * FULL; if (r < G.gl + 2 || r > G.R) return null; if (r > G.sI) return MARKS.find((q) => I[q].v >= v) || "su";
    let ri = 0, b = 1e9; G.r.forEach((q, i) => { const e = Math.abs(q - r); if (e < b) { b = e; ri = i; } }); const s = SEG.find((q) => q.r === ri && !q.rail && v >= q.a && v <= q.b); if (!s) return ri === 3 && v <= D.approved && D.approvedNotReleased > 0 ? "approvedNotReleased" : ["su", "df", "approved", "released", "paid"][ri]; return s.k === "budgeted" ? "approved" : s.k; }
  const loc = (e) => { const b = hit.getBoundingClientRect(); return [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2]; };
  function turnTo(e) { const [x, y] = loc(e); let d = (Math.atan2(x, -y) / RAD + 360) % 360; const cur = drag.d; if (d - cur > 180) d = 0; else if (cur - d > 180) d = 360; else drag.d = d; let sn = null; for (const q of MARKS) if (Math.abs(deg(I[q].b) - d) < 2.4) sn = q;
    target = sn ? deg(I[sn].b) : d; if (sn) { if (sel !== sn) select(sn); } else { if (sel) { sel = null; el.classList.remove("sel"); for (const q in btns) btns[q].classList.remove("on"); } clearTimeout(backT); free = d; setText(); touch(); } }
  function start(e) { if (!entered) finish(); const [x, y] = loc(e); drag = { x, y, d: theta, moved: false }; clearTimeout(backT); clearTimeout(clearT); }
  function drop() { if (!drag) return; const mv = drag.moved; drag = null; hit.classList.remove("drag"); if (mv) { if (free != null) { const nr = MARKS.map((q) => [Math.abs(deg(I[q].b) - free), q]).sort((a, b) => a[0] - b[0])[0]; if (nr[0] < 12) { free = null; select(nr[1]); backT = setTimeout(() => select(null), 1500); } else backT = setTimeout(() => { free = null; show = "rest"; target = aim(show); setText(); touch(); }, 3200); } else backT = setTimeout(() => select(null), 1800); } return mv; }
  function bind() {
    hit.onpointerdown = (e) => { if (e.pointerType === "mouse" && e.button === 0) { start(e); hit.setPointerCapture(e.pointerId); } else hit._t = pick(...loc(e)); };
    hit.onpointermove = (e) => { if (drag) { const [x, y] = loc(e); if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) > 5) { drag.moved = true; drag.d = (Math.atan2(x, -y) / RAD + 360) % 360; hit.classList.add("drag"); } if (drag.moved) turnTo(e); } else if (e.pointerType === "mouse") { const q = pick(...loc(e)); if (q) { free = null; select(q); } else leave(); } };
    hit.onpointerup = () => { if (drag) { const q = pick(drag.x, drag.y); if (!drop() && q) openList(q); } }; hit.onpointercancel = () => drop(); hit.onpointerleave = (e) => { if (!drag && e.pointerType === "mouse" && free == null && sel) leave(); };
    hit.onclick = () => { if (hit._t) { select(hit._t); hit._t = null; } };
    grip.onpointerdown = (e) => { start(e); drag.moved = true; drag.d = theta; grip.setPointerCapture(e.pointerId); e.preventDefault(); grip.focus({ preventScroll: true }); }; grip.onpointermove = (e) => { if (drag) turnTo(e); }; grip.onpointerup = grip.onpointercancel = () => drop();
    grip.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); const c = MARKS.indexOf(show); select(MARKS[clamp((c < 0 ? 2 : c) + d, 0, 4)]); } else if (e.key === "Enter") { e.preventDefault(); open(); } }; grip.onblur = () => { if (!drag) leave(); };
    let tch = false;
    for (const q in btns) { const b = btns[q]; b.onpointerenter = (e) => { if (e.pointerType === "mouse") select(q); }; b.onpointerleave = (e) => { if (e.pointerType === "mouse") { if (document.activeElement === b) b.blur(); leave(); } }; b.onpointerdown = (e) => { tch = e.pointerType !== "mouse"; b._was = sel === q; };
      b.onfocus = () => { if (!tch) select(q); }; b.onblur = () => { if (!tch) leave(); }; b.onclick = () => { if (tch && !b._was) { select(q); tch = false; return; } tch = false; openList(q); }; }
  }
  const onMove = (e) => { if (e.pointerType !== "mouse" || !hit) return; const [x, y] = loc(e), l = Math.hypot(x, y), m = Math.max(.35, Math.min(1.1, l / G.R)); PX = (x / (l || 1)) * m; PY = (y / (l || 1)) * m; nearT = l < G.R * 2.4 ? 1 : 0; frameOnce(); }, onOut = () => { nearT = 0; frameOnce(); };
  root.addEventListener("pointermove", onMove, { passive: true }); root.addEventListener("pointerleave", onOut);
  const onVis = () => frameOnce(); document.addEventListener("visibilitychange", onVis);
  const io = new IntersectionObserver((x) => { vis = x[0].isIntersecting; frameOnce(); }); io.observe(root);
  const again = () => { entered = true; on = 1; sel = null; free = null; show = "rest"; target = theta = aim(show); build(); };
  let rz = 0; const ro = new ResizeObserver(() => { if (root.clientWidth && Math.abs(root.clientWidth - W) > 1) { clearTimeout(rz); rz = setTimeout(() => { if (!dead) again(); }, 80); } }); ro.observe(root);
  build(); if (document.fonts) document.fonts.ready.then(() => { if (!dead) touch(); });
  return {
    destroy() { dead = true; cancelAnimationFrame(raf); [backT, clearT, swT, rz].forEach(clearTimeout); io.disconnect(); ro.disconnect(); root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerleave", onOut); document.removeEventListener("visibilitychange", onVis);
      try { const x = gl && gl.g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch { /* already gone */ } el && el.remove(); },
    setMode() { again(); },
  };
} };
