// The living glass of one project's budget (WebGL2). A tube brings in what was released; inside it the liquids run side by
// side, each as thick as its part (spent, ordered, left), and each pours into a tank of its own. The materials are the
// dashboard funnel's (originalGlassShaders.js). Its own here: the strands, the bend at the end, and a shape that changes
// while it runs, so stepping to the next project moves the liquid instead of drawing it again.
//
//   mountPour(host, { onFail }) → { set(scene), hot(i), destroy() }     scene: see pourScene.js
import { FS_BUB, FS_FLOOR, FS_RING, FS_VIAL, HEAD, VB, VQ, VT } from "../originalGlassShaders.js";
import { shapePour, STRIDE } from "./pourScene.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const HQ = () => { try { return localStorage.getItem("pmo-living-hq") === "1"; } catch { return false; } };   // tests: full quality without a graphics chip

const VP = VT.replace("uniform vec2 uSize;", "layout(location=4) in vec3 aD; out vec3 vB; uniform vec2 uSize;").replace("vP = aP;", "vP = aP; vB = aD;");
const FS_POUR = HEAD + `
in float vS, vD, vH, vW, vSl, vTau, vU, vRow; in vec4 vC; in vec3 vB; in vec2 vP; out vec4 o; // vB: where spent ends, where ordered ends (distance from the axis, down is plus), how far the stream has parted
uniform vec3 uC[4]; uniform vec4 uLit; uniform float uOnly, uSeed, uCalm, uDry; uniform vec2 uGap[2];
float dryAt(float bulge, float soft){ return smoothstep(-soft, soft, vS - uDry - bulge); }
void main(){
  float H = max(vH, .01), W = vW, R = H + W, d = vD, ad = abs(d), k = 1. / sqrt(1. + vSl * vSl), px = uPx, U = uUnit, glass = vC.y;
  float cover = sat((R - ad) * k / px + .5), big = smoothstep(3., 20., H / U), pulse = beat(vTau) * (1. - uFocus.z), t0 = H - vB.x, t1 = vB.x - vB.y, t2 = vB.y + H; bool one = uOnly > -.5; int only = int(max(uOnly, 0.));
  vec4 halo = vec4(0.);
  if (uLight < .5 && cover < 1.) { // the light the glass gives to the dark around it: the colour of the liquid at that wall
    int j = one ? only : d > 0. ? (t0 > .8 ? 0 : t1 > .8 ? 1 : 2) : (t2 > .8 ? 2 : t1 > .8 ? 1 : 0); vec3 side = one ? uC[j] : mix(uC[3], uC[j], vB.z); float away = max(ad - R, 0.) / U, arrived = smoothstep(-6., 26., uFront - vTau) * (1. - dryAt(0., 12.));
    halo = vec4(vivid(side, 1.15) * (exp(-away / 8.) * .13 + exp(-away / 24.) * .085) * mix(.34, 1., big) * smoothstep(min(38., vC.w), min(12., vC.w * .3), away) * glass * arrived * (1. + 1.3 * pulse) * uLit[j], 0.); }
  if (cover <= 0.) { o = halo * vC.x; return; }
  float p = clamp(d / H, -1., 1.), z = sqrt(max(0., 1. - p * p)), q = clamp(d / R, -1., 1.), wet = sat((H - ad) * k / px + .5), Y = asin(p * .995) * .6366, X = vTau - uT * uSpeed;
  vec4 A = nz(vec2(X / 1500., Y * .09 + .30 + uSeed)), B = nz(vec2((X - uT * 9.) / 640., Y * .20 + .62 + uSeed)), E = nz(vec2(X / 760., .12 + uSeed));
  float n = mix(1.15, 3.1, sqrt(sat(H / (78. * U)))) * 3.1416, ph = Y * n + (A.r - .5) * 11. + (B.g - .5) * 3.4, ph2 = Y * n * 1.45 - (A.g - .5) * 10. + (B.r - .5) * 4. + uT * .10;
  float f1 = silk(ph, 3.4) * smoothstep(.30, .80, A.b), f2 = silk(ph2, 1.7) * smoothstep(.22, .85, B.a);
  // liquids that do not mix: their borders sway a little, and light gathers along them
  vec3 c = uC[only]; float lit = uLit[only], seam = 0., shade = 0.;
  if (!one) {
    float s1 = (E.r - .5) * 15. * U * sat(min(t0, t1 + t2) / (15. * U)), s2 = mix(s1, (E.g - .5) * 15. * U * sat(min(t0 + t1, t2) / (15. * U)), smoothstep(0., 9. * U, t1)), e1 = d - vB.x - s1, e2 = d - vB.y - s2, m1 = smoothstep(-px, px, e1) * step(.05, t0), m2 = max(m1, smoothstep(-px, px, e2) * step(.05, t0 + t1));
    if (t2 < .05) m2 = 1.; if (t1 + t2 < .05) m1 = 1.;
    c = mix(mix(uC[2], uC[1], m2), uC[0], m1); lit = mix(mix(uLit.z, uLit.y, m2), uLit.x, m1);
    float a1 = sat(min(t0, t1 + t2) / (5. * U)), a2 = sat(min(t0 + t1, t2) / (5. * U)) * step(.05, t1), w = 1.1 * max(U, .7);
    seam = max(a1 * exp(-e1 * e1 / (w * w)), a2 * exp(-e2 * e2 / (w * w))); shade = max(a1 * exp(-max(e1, 0.) / (5. * U)) * step(0., e1), a2 * exp(-max(e2, 0.) / (5. * U)) * step(0., e2) * (1. - m1));
    c = mix(uC[3], c, vB.z); seam *= vB.z; shade *= vB.z; lit = mix(uLit.w, lit, vB.z); }
  float core = exp(-p * p * 2.2), edge = smoothstep(.66, 1., abs(p)), lens = exp(-pow((p - .60) / .19, 2.)), gl = 0., bead = 0.;
  for (int j = 0; j < 2; j++) { float fj = float(j), C = 44. + 15. * fj, u = X / C + .37 * fj, id = floor(u); vec2 h = h2(id + 57. * fj + uSeed * 91.);
    float x = (fract(u) - .35 - .4 * h.x) * C, yy = (p - (h.y * 1.3 - .65) * mix(.55, 1., big)) * H, on = mix(1., step(.52, h.x) * smoothstep(.1, .7, sin(uT * (.7 + h.y * .5) + h.x * 50.)), big), l = x > 0. ? 1.9 : 8.5, wide = mix(1., 1.15, big) * max(U, .6) + .25 * px;
    gl += on * exp(-x * x / (l * l)) * exp(-yy * yy / (wide * wide)); bead += on * exp(-x * x / (l * l * 2.6)) * exp(-yy * yy / (H * H * .34)) * (1. - big); }
  float L = uLight < .5 ? .20 + .16 * core + .32 * f2 + .62 * f1 * (.30 + .70 * z) + lens * (.12 + .24 * f2) - .16 * edge - .05 * smoothstep(-.1, -.9, p) + .12 * (1. - big) : .34 + .24 * core + .26 * f2 + .50 * f1 * (.35 + .65 * z) + lens * (.06 + .18 * f2) - .36 * edge - .10 * (1. - big);
  if (uLight < .5) L += .17 * sat((c.r - c.b) * 1.6);   // amber in the shade turns brown: it is kept lit
  L += max(lit - 1., 0.) * (.12 + .3 * core);
  L += pulse * (.16 + .26 * core) + bead * .22 + gl * .40 + seam * .34 - shade * .13;
  L += uPtr.z * exp(-dot(vP - uPtr.xy, vP - uPtr.xy) / (4200. * U)) * (.3 + .7 * z) * .16;
  vec3 col = ramp(c, L, 0.); col += (uLight < .5 ? .34 : .55) * sat(gl) * vec3(1., .98, .94) + vec3(1., .99, .96) * seam * (uLight < .5 ? .10 : .16);
  float gap = uFront - vTau - p * p * 13. * uCalm * mix(.5, 1., big) + (nz(vec2(vTau / 420. + uT * .05, Y * .24)).a - .5) * 20. * uCalm, fill = smoothstep(-1.2, 1.6, gap);
  if (gap < 90.) { float cells = smoothstep(.42, .70, nz(vec2(vTau / 74. - uT * .05, Y * .62)).b), foam = exp(-max(gap, 0.) / 15.) * (.55 + .45 * cells) + exp(-abs(gap - 2.) / 3.) * .5; col = mix(col, mix(c, vec3(1.), uLight < .5 ? .72 : .80), sat(foam) * .85); }
  float bulge = H * .42 * z; wet *= fill * (1. - dryAt(bulge, px * .8)); col = mix(col, mix(c, vec3(1.), .75), exp(-abs(vS - uDry - bulge + 1.4) / 1.5) * .7);
  col = uLight < .5 ? col * min(lit, 1.) : mix(vec3(1.), col, .3 + .7 * sat(lit));
  // the glass around it; where a strand turns off, it brings its own wall
  float open_ = 0.; for (int i = 0; i < 2; i++) if (uGap[i].y > uGap[i].x) open_ = max(open_, smoothstep(uGap[i].x - .7, uGap[i].x + .3, vS) * smoothstep(uGap[i].y + .7, uGap[i].y - .3, vS));
  float walls = glass * step(.01, W) * (1. - open_ * step(H * .6, d)), fat = smoothstep(2.6, 4.6, W / max(U, .7)), hw = max(.130, px / R), wq = (q + .50 + clamp(vSl, -.5, .5) * .16) / hw, wander = nz(vec2(vS / (900. * U) - uT * .016, .13 + uSeed)).a;
  float win = (smoothstep(-1.10, -.80, wq) * smoothstep(1.15, .20, wq) * (.45 + .55 * smoothstep(.15, .75, wander)) + .26 * smoothstep(.34, .0, abs(wq - 1.72)) * smoothstep(.3, .8, wander) * fat) * vC.z * walls, low = smoothstep(.055, .012, abs(q - .815)) * (.45 + .55 * smoothstep(.75, .2, wander)) * mix(.35, 1., fat) * vC.z * walls;
  float rim = smoothstep(.72 * px + .34, .72 * px - .16, abs(R - .62 - ad) * k) * walls, inner = smoothstep(1.05, .1, abs(ad - H) * k) * fat * walls, shine = mix(.55, 1., sat(lit)), dry = dryAt(0., 8.); vec3 cs = mix(vivid(c, 1.1), vec3(.62, .74, .92), dry); vec4 r;
  if (uLight < .5) {
    vec4 g = vec4(mix(cs * .30, vec3(.62, .74, .92) * .24, sat((ad - H) / max(W, .5))) * (1. - .45 * dry) * mix(.5, 1., smoothstep(-6., 20., uFront - vTau)) * shine, .42); if (ad <= H) g = vec4(vec3(.62, .76, .98) * (.035 + .10 * pow(abs(q), 5.)), .10);
    r = mix(g * walls, vec4(col, .985), wet); r.rgb += vec3(1., .985, .955) * win * .44 * shine + mix(cs, vec3(1.), .62) * (rim * .62 + low * .30 + inner * .13) * shine; r.rgb = min(r.rgb, vec3(1.)); r.a = max(r.a, rim * .7);
  } else {
    vec4 g = ad > H ? vec4(vec3(.955, .975, 1.), 1.) * .86 : vec4(vec3(.90, .94, .985), 1.) * .42; r = mix(g * walls, vec4(col, .975), wet); r = mix(r, vec4(1.), sat(win * .82 + low * .55 + inner * .30));
    r = mix(r, vec4(mix(vivid(cs, 1.2) * .60, vec3(.12, .24, .42), .34), 1.), rim * mix(.60, .52, fat) * mix(.6, 1., sat(lit)));
  }
  o = (r * cover + halo * (1. - cover)) * vC.x;
}`;

// Four sheets of soft tileable noise, evened out so that a threshold always means the same share of the picture.
let TILE = null;
function tile() {
  if (TILE) return TILE; const N = 128, out = new Float32Array(N * N * 4), q = (t) => t * t * t * (t * (t * 6 - 15) + 10); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(N * N);
    for (const [n, amp] of [[4, 1], [8, 0.42], [16, 0.12]]) { const g = Float32Array.from({ length: n * n }, rnd), k = N / n;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / k, b = y / k, i = a | 0, j = b | 0, i1 = (i + 1) % n, j1 = (j + 1) % n, u = q(a - i); f[y * N + x] += amp * lerp(lerp(g[j * n + i], g[j * n + i1], u), lerp(g[j1 * n + i], g[j1 * n + i1], u), q(b - j)); } }
    Array.from(f.keys()).sort((a, b) => f[a] - f[b]).forEach((at, rank) => { out[at * 4 + ch] = rank / f.length; });
  }
  return (TILE = { N, out });
}

function build(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return null;
  // the browser may compile them side by side: everything is handed over first, and nothing is asked before it is done
  const side = gl.getExtension("KHR_parallel_shader_compile"), progs = [], sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = (v, f) => { const p = gl.createProgram(), at = {}, parts = [sh(gl.VERTEX_SHADER, v), sh(gl.FRAGMENT_SHADER, f)]; parts.forEach((o) => gl.attachShader(p, o)); gl.linkProgram(p); progs.push({ p, parts }); return { p, u: (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
  const P = { pour: prog(VP, FS_POUR), floor: prog(VT, FS_FLOOR), ring: prog(VQ, FS_RING), bub: prog(VB, FS_BUB), vial: prog(VQ, FS_VIAL) };
  return { ready: () => !side || gl.isContextLost() || progs.every((x) => gl.getProgramParameter(x.p, side.COMPLETION_STATUS_KHR)), finish: () => furnish(gl, P, progs), free: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

function furnish(gl, P, progs) {
  for (const { p, parts } of progs) if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("glass: " + [gl.getProgramInfoLog(p), ...parts.map((o) => gl.getShaderInfoLog(o))].filter(Boolean).join(" "));
  for (const k in P) { gl.useProgram(P[k].p); gl.uniform1i(P[k].u("tN"), 0); gl.uniform1i(P[k].u("tC"), 1); }
  const quad = gl.createBuffer(), vq = gl.createVertexArray(), bubs = gl.createBuffer(), vb = gl.createVertexArray(), corner = () => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  gl.bindVertexArray(vq); corner(); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.bindVertexArray(vb); corner(); gl.bindBuffer(gl.ARRAY_BUFFER, bubs); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  const tex = (unit, wrap) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  const noise = tile(); tex(0, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, noise.N, noise.N, 0, gl.RGBA, gl.FLOAT, noise.out); tex(1, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  let soft = false; try { const x = gl.getExtension("WEBGL_debug_renderer_info"); soft = /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* unknown: a real one */ }
  const strip = () => { const b = gl.createBuffer(), v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 2, 0], [1, 4, 2], [2, 4, 6], [3, 4, 10], [4, 3, 14]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at * 4); });
    const me = { v, n: 0, put(d) { me.n = d.length / STRIDE; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); } }; return me; };
  return { gl, P, soft, vq, vb, bubs, main: strip(), floor: strip(), arms: [strip(), strip()] };
}

const NUM = ["f0", "f1", "f2", "l0", "l1", "l2", "prior", "over", "flow"];   // what may change while it runs

export function mountPour(host, { onFail } = {}) {
  const hq = HQ(), still = !!window.__PMO_SIM__ || window.matchMedia("(prefers-reduced-motion: reduce)").matches, SPEED = 40;
  let cv = null, B = null, G = null, S = null, Q = null, v = null, from = null, morph = 1, dead = false, raf = 0, seen = false, scale = 1, gear = 0, slow = 0, nslow = 0, last = 0, acc = 0, clock = 37, run = 0, filled = false, front = -40, nextBeat = 0, settled = false, pulse = [-1e5, 0];
  const off = [], on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
  const T3 = () => [0, 0, 0], fillT = T3(), fill = T3(), pour = T3(), live = [1, 1, 1], glow = {}, hot = { want: null, i: -1, amt: 0 }, ptr = { x: 0, y: 0, on: 0, to: 0 }, groups = [];
  const fail = (lost) => { if (dead) return; cancelAnimationFrame(raf); raf = 0; if (cv) cv.remove(); cv = B = G = null; onFail && onFail(lost === true); };
  cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:absolute;left:0;top:0;display:block;pointer-events:none"; host.appendChild(cv);
  B = build(cv);
  if (B) cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(true); });
  const lite = () => G.soft && !hq;

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1); let q = hq ? dpr : Math.min(dpr, Math.sqrt(3.2e6 / (S.w * S.h))); if (!hq && !still) q *= lite() ? (settled ? 1 : 0.6) : [1, 0.8, 0.64, 0.5][gear];
    scale = q; const w = Math.max(2, Math.round(S.w * q)), h = Math.max(2, Math.round(S.h * q)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = S.w + "px"; cv.style.height = S.h + "px";
  }
  const set = (p, n, x) => { const gl = G.gl, l = p.u(n); if (l) typeof x === "number" ? gl.uniform1f(l, x) : x.length === 2 ? gl.uniform2fv(l, x) : x.length === 3 ? gl.uniform3fv(l, x) : gl.uniform4fv(l, x); };
  const use = (p, extra) => { G.gl.useProgram(p.p); const all = { uSize: [S.w, S.h], uT: clock, uLight: S.light ? 1 : 0, uPx: 1 / scale, uUnit: S.U, uFront: front, uSpeed: SPEED, uPulse: pulse, uFocus: [0, 0, hot.amt], uPtr: [ptr.x, ptr.y, ptr.on], ...extra }; for (const k in all) set(p, k, all[k]); return p; };
  const calm = (i) => (hot.i === i ? 1 : 1 - hot.amt * 0.12);

  // the numbers of this moment → the shape of this moment
  function form() {
    const e = morph >= 1 ? 1 : morph * morph * morph * (morph * (morph * 6 - 15) + 10), old = v; v = {}; for (const k of NUM) v[k] = lerp(from[k], S.v[k], e);
    Q = shapePour(S, v); const third = S.colors[2].map((c, i) => lerp(c, S.over[i], v.over)); Q.colors = [S.colors[0], S.colors[1], third, S.colors[3]]; if (!G) return old;
    G.main.put(Q.main); G.floor.put(Q.floor); G.arms.forEach((a, i) => { if (Q.arms[i]) a.put(Q.arms[i].data); });
    const px = new Uint8Array(32); [0, 1, 2, 3].forEach((i) => { px.set([...Q.colors[Q.lower[i] ?? 3], 255], i * 4); px.set([...Q.colors[3], 255], 16 + i * 4); }); const gl = G.gl; gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 4, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); return old;
  }

  function draw() {
    if (!G || !Q || G.gl.isContextLost()) return; const gl = G.gl, P = G.P, C = Q.colors.map((c) => c.map((x) => x / 255)), quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), strip = (b) => { gl.bindVertexArray(b.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, b.n); }, lit = [0, 1, 2].map((i) => calm(i) + (hot.i === i ? hot.amt * 0.5 : 0)).concat(1 - hot.amt * 0.12);
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); let p;
    p = use(P.floor, { uLen: Q.len, uDim: 1, uAll: 1, uTop: -1e4, uReach: 26 }); gl.uniform2fv(p.u("uDry[0]"), new Float32Array([Q.dry, Q.dry > 1e5 ? 0 : 1e6, 0, 0])); gl.uniform4fv(p.u("uPool[0]"), new Float32Array(12)); strip(G.floor);
    const tube = (b, extra, dry, gaps) => { p = use(P.pour, { uCalm: 1, uSeed: 0, uDry: dry, uLit: lit, ...extra }); gl.uniform3fv(p.u("uC[0]"), new Float32Array(C.flat())); gl.uniform2fv(p.u("uGap[0]"), new Float32Array(gaps)); strip(b); };
    tube(G.main, { uOnly: -1 }, Q.dry, Q.gaps); Q.arms.forEach((a, i) => a && tube(G.arms[i], { uOnly: i, uCalm: 0.4, uSeed: 0.37 + i * 0.21 }, 1e6, [0, 0, 0, 0]));
    const d = bubbles(); if (d.length) { use(P.bub, {}); gl.bindVertexArray(G.vb); gl.bindBuffer(gl.ARRAY_BUFFER, G.bubs); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, d.length / 4); }
    gl.bindVertexArray(G.vq);
    const collar = (r, i) => { if (r.o < 0.02) return; const ry = r.R + 1.5 * Math.max(0.7, S.U), rx = r.up ? Math.max(1.6, ry * 0.2) : Math.min(9 * Math.max(0.75, S.U), Math.max(1.8, r.R * 0.115)), bx = r.up ? 12 : 44 * S.U + 6, by = r.up ? 22 : 8 * S.U + 6;
      use(P.ring, { uRing: [r.x, r.y, rx, ry], uBox: r.up ? [r.x - ry - bx, r.y - by, 2 * (ry + bx), 2 * by] : [r.x - rx - bx, r.y - ry - by, 2 * (rx + bx), 2 * (ry + by)], uCol: C[r.c], uRk: [r.up ? 1.35 : Math.max(1, Math.min(2, 0.95 + ry * 0.014)), Math.min(1, glow[i] || 0), r.i == null ? 1 - hot.amt * 0.2 : calm(r.i), r.o], uAx: [r.up ? 1 : 0, r.R, r.h, r.dry ? 0 : r.up ? 0.4 : 1] }); quad(); };
    Q.rings.forEach((r, i) => !r.up && collar(r, i));
    S.tanks.forEach((t, i) => { const lvl = clamp(v["l" + i] * fill[i], 0.0001, 0.985), jet = Q.jets[i], R = t.a + t.wall; use(P.vial, { uBox: [t.x - R - 22, S.port - 4, 2 * (R + 22), t.floor + t.base + 17 - S.port], uV: [t.x, S.port, t.top, t.floor], uL: [t.a, lvl, Math.max(0.01, jet.w), t.wall], uCol: C[i], uW: [jet.tau, jet.w > 0.05 ? pour[i] * jet.on : 0, live[i] * (jet.w > 0.05 ? 1 : 0.5), calm(i)], uB: [t.base, 1] }); quad(); });
    Q.rings.forEach((r, i) => r.up && collar(r, i));
  }

  // small bubbles travel in loose clusters and gather under the upper wall
  const fresh = (g, spread) => { const u = Math.random; g.t = spread ? u() * Q.tauDry : -20 - u() * 60; g.p = 0.35 - 1.05 * u(); g.v = 0.9 + 0.18 * u(); g.list = Array.from({ length: 3 + ((u() * 3) | 0) }, () => ({ dt: (u() - 0.5) * 34, dp: (u() - 0.5) * 0.46, r: 1.4 + 3 * Math.pow(u(), 1.7), f: 0.6 + u(), o: u() * 6, a: 0.62 + 0.38 * u() })); };
  function bubbles() {
    const d = [], end = Q.tauDry; if (v.flow < 0.5) return new Float32Array(0);
    for (const g of groups) for (const b of g.list) { const t = g.t + b.dt; if (t < 2 || t > end || t > front - 8) continue; const s = Q.inv(t), h = Q.half(s), r = Math.min(b.r * Math.max(0.6, S.U), h * 0.17); if (r < 0.8) continue; const lim = (h - r - 1) / h, p = clamp(g.p + b.dp + Math.sin(clock * b.f + b.o) * 0.045, -lim, lim), a = b.a * smooth(2, 26, t) * smooth(end, end - 26, t) * smooth(0.8, 1.3, r) * (1 - hot.amt * 0.5); if (a > 0.02) d.push(...Q.xy(s, p * h), r, a); }
    return new Float32Array(d);
  }

  const spring = (x) => (x >= 1.7 ? 1 : 1 - Math.exp(-3.4 * x) * (Math.cos(3.6 * x) + 0.944 * Math.sin(3.6 * x)));   // one small overshoot, then still
  function step(dt, wall) {
    clock += dt; if (morph < 1) { morph = Math.min(1, morph + wall / 0.85); form(); }
    if (!filled) { run += wall; const u = clamp((run - 0.1) / 1.7); front = run < 0.1 ? -40 : (0.35 * u + 0.65 * Math.pow(u, 1.4)) * (Q.last + 60) - 6; let done = u >= 1;
      for (let i = 0; i < 3; i++) { const j = Q.jets[i]; if (j.w <= 0.05 || front > j.tau) { pour[i] = Math.min(1, pour[i] + wall * 4); if (pour[i] >= 1) fillT[i] += wall; } fill[i] = spring(fillT[i]); done = done && fillT[i] > 1.7; }
      if (done) { filled = true; front = 1e7; nextBeat = clock + 1.2; } }
    else for (let i = 0; i < 3; i++) pour[i] = Math.min(1, pour[i] + wall * 2);
    // a swell of light goes through from release to tank; whatever it passes answers. It waits while a tank is pointed at.
    const pointed = hot.want != null || hot.amt > 0.25; if (filled && pointed) nextBeat += dt;
    if (filled && !pointed && v.flow > 0.5) { const c = (clock - nextBeat) * (Q.last / 3.6) - 40; pulse = c > -40 ? [c, 0.9] : [-1e5, 0]; if (c > Q.last + 160) { nextBeat = clock + 3.4; pulse = [-1e5, 0]; } }
    const amp = pointed ? 0 : filled ? pulse[1] : 0.8, at = filled ? pulse[0] : front, fade = Math.exp(-dt * 3); Q.rings.forEach((r, i) => { const x = r.tau - at; glow[i] = Math.max((glow[i] || 0) * fade, r.dry ? 0 : amp * Math.exp((-x * x) / (x > 0 ? 380 : 1600))); if (r.up) live[r.i] = lerp(live[r.i], 0.62 + (filled ? 0.3 * glow[i] : 0.38), 1 - Math.pow(0.05, dt)); });
    for (const g of groups) { g.t += dt * SPEED * g.v; g.p += (-0.66 - g.p) * dt * 0.15; if (g.t > Q.tauDry + 24) fresh(g); }
    const k = 1 - Math.pow(0.004, dt); if (hot.want != null) hot.i = hot.want; hot.amt = Math.abs(hot.amt - (hot.want != null ? 1 : 0)) < 0.004 ? (hot.want != null ? 1 : 0) : lerp(hot.amt, hot.want != null ? 1 : 0, k);
    ptr.on = lerp(ptr.on, ptr.to, k); ptr.x = lerp(ptr.x, ptr.tx || 0, 1 - Math.pow(0.0001, dt)); ptr.y = lerp(ptr.y, ptr.ty || 0, 1 - Math.pow(0.0001, dt));
  }
  function frame(now) {
    raf = 0; if (dead || !G || !Q) return; const real = last ? (now - last) / 1000 : 0.016; last = now; acc += Math.min(real, 0.4);
    if (!hq && filled && morph >= 1 && !lite()) { slow += Math.min(0.1, real); if (++nslow >= 45) { const avg = slow / nslow; slow = nslow = 0; if (avg > 0.0365 || (avg > 0.0215 && gear < 2)) { if (gear < 3) { gear++; fit(); } else if (avg > 0.05) return rest(true); } } }
    if (!lite() || acc > 0.05) { step(Math.min(acc, 0.1), acc); acc = 0; if (lite() && filled && morph >= 1) return rest(true); draw(); }
    if (seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  // one finished picture: every tank at its level, a calm moment of the flow, whatever is pointed at lit
  function rest(keep) { if (!Q || !G) return; if (keep) settled = true; morph = 1; form(); fit(); filled = true; front = 1e7; pulse = [-1e5, 0]; ptr.on = 0; for (let i = 0; i < 3; i++) { fillT[i] = 9; fill[i] = pour[i] = 1; live[i] = 0.62; } for (const k in glow) glow[k] = 0; hot.amt = hot.want != null ? 1 : 0; if (hot.want != null) hot.i = hot.want; draw(); }
  const play = () => { if (dead || !G || !Q) return; if (still || settled) return rest(settled); if (seen && !document.hidden) { if (!raf) { last = 0; slow = nslow = 0; raf = requestAnimationFrame(frame); } } else { cancelAnimationFrame(raf); raf = 0; } };
  const io = new IntersectionObserver((e) => { const s = e[e.length - 1].isIntersecting; if (s !== seen) { seen = s; if (!still && !settled) play(); } }); io.observe(host); on(document, "visibilitychange", () => { if (!still && !settled) play(); });
  let box = null; const area = host.parentElement; on(window, "scroll", () => { box = null; }, { passive: true, capture: true }); on(window, "resize", () => { box = null; });
  on(area, "pointermove", (e) => { if (e.pointerType !== "mouse" || still || settled) return; box ||= host.getBoundingClientRect(); ptr.tx = e.clientX - box.left; ptr.ty = e.clientY - box.top; if (ptr.on < 0.03) { ptr.x = ptr.tx; ptr.y = ptr.ty; } ptr.to = 1; }); on(area, "pointerleave", () => { ptr.to = 0; });

  const self = {
    set(scene) {
      if (dead) return; const same = S && S.w === scene.w && S.h === scene.h && S.light === scene.light; S = scene; if (!G) return;
      from = v && same ? v : { ...S.v }; morph = v && same && !still ? 0 : 1; form(); fit(); if (lite() && settled && morph < 1) { settled = false; fit(); }   // without a graphics chip the liquid still moves to the next project, then stands
      while (groups.length < 7) { const g = {}; fresh(g, true); g.t = ((groups.length + 0.2 + 0.6 * Math.random()) / 7) * Q.tauDry; groups.push(g); }
      if (still || settled) rest(settled); else { if (!seen) draw(); play(); }
    },
    hot(i) { hot.want = i; if (still || settled) rest(settled); },
    seek(t, o = {}) { cancelAnimationFrame(raf); raf = 0; if (o.run != null) { while (run < o.run) step(0.02, 0.02); draw(); } else { rest(); clock = t; if (o.pulse != null) pulse = [o.pulse * Q.last, 0.9]; draw(); } },   // tests: one exact moment
    debug: () => ({ gear, scale, soft: G && G.soft, settled, filled, morph }),
    destroy() { dead = true; cancelAnimationFrame(raf); io.disconnect(); off.forEach((f) => f()); if (window.__pmoPour === self) delete window.__pmoPour; if (B) B.free(); if (cv) cv.remove(); B = G = S = Q = null; },
  };
  if (hq) window.__pmoPour = self;
  const start = () => { raf = 0; if (B && !B.ready()) { raf = requestAnimationFrame(start); return; } try { G = B && B.finish(); } catch (e) { console.warn(e); } if (!G) return fail(); if (S) self.set(S); };
  raf = requestAnimationFrame(start);
  return self;
}
