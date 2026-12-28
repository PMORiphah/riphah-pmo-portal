// The living river of the start screen: the same threads as the still (river.js), drawn as silk ribbons of light with
// WebGL2. Runs in a worker where the browser allows it (sceneWorker.js), so loading the portal never makes it stutter.
//   1. the ribbons are drawn small, blurred twice and laid down as their own glow (a soft shadow on pale grounds),
//   2. then the ribbons themselves at full sharpness.
// All shapes are worked out on the graphics chip from 48 rows of numbers; a frame costs the processor next to nothing.
import { SHAPES, threads } from "./river.js";

const VERT = `#version 300 es
precision highp float;
in vec2 a_p; in vec4 a_0; in vec4 a_1; in vec4 a_2; in vec4 a_3;
uniform vec4 u_box; uniform vec4 u_s1; uniform vec4 u_s2; uniform float u_t, u_flow, u_tall, u_mine, u_go, u_min; uniform vec4 u_ptr;
out float v_q, v_s, v_h, v_lit; out vec2 v_px; flat out vec4 v_id; flat out float v_len;
float ss(float x){ x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
float acr(float s){
  float H = u_box.w, y = a_0.z * (1. - .55 * u_go);
  if (s <= u_s1.x) {
    float e = pow(max(1. - s / u_s1.x, 0.), u_s1.z) * (1. - .92 * u_go), amp = H * (a_0.y < 0. ? u_s2.x : u_s2.y);
    float w = sin(6.2832 * a_1.x * s + a_1.y + u_t * .23 * a_2.y) * .62 + sin(6.2832 * a_1.z * s + a_1.w - u_t * .31 * a_2.y) * .38;
    return y * (1. - e) + e * (a_0.y * amp + w * u_s1.w * H);
  }
  if (s >= u_s1.y) { float g = ss((s - u_s1.y) / (1. - u_s1.y)), amp = H * (a_0.w < 0. ? u_s2.z : u_s2.w); return y * (1. - g) + g * (a_0.w * amp + a_2.x); }
  return y;
}
void main(){
  float L = u_tall > .5 ? u_box.y : u_box.x, wid = u_tall > .5 ? u_box.x : u_box.y, s = a_p.x, e = .0016;
  float c = acr(s), d = (acr(min(s + e, 1.)) - acr(max(s - e, 0.))) / (2. * e * L);
  float mine = a_3.x, lit = mix(1., mix(.10, 1., mine), u_mine), hw = a_0.x * .5 * mix(1., mix(.8, 1.55, mine), u_mine);
  hw = max(hw, u_min) + .75;
  vec2 n = normalize(vec2(-d, 1.)), P = vec2(s * L, u_box.z * wid + c);
  // the threads give way a little around the pointer
  vec2 to = P - (u_tall > .5 ? u_ptr.yx : u_ptr.xy); float r = dot(to, to) / 12100.;
  P.y += u_ptr.z * 11. * exp(-r) * clamp(to.y / 26., -1., 1.);
  P += n * hw * a_p.y;
  vec2 q = u_tall > .5 ? P.yx : P; v_px = q;
  v_q = a_p.y; v_s = s; v_h = hw; v_lit = lit + u_ptr.z * .55 * exp(-r); v_id = vec4(a_2.z, a_2.w, a_2.y, a_3.y); v_len = L;
  gl_Position = vec4(q.x / u_box.x * 2. - 1., 1. - q.y / u_box.y * 2., 0., 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
in float v_q, v_s, v_h, v_lit; in vec2 v_px; flat in vec4 v_id; flat in float v_len; out vec4 o;
uniform vec3 u_in[3]; uniform vec3 u_out[5]; uniform vec4 u_box; uniform float u_flow, u_light, u_tall, u_hot, u_go, u_wave, u_ends;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float q = v_q, a = clamp((1. - abs(q)) * v_h / 1.15, 0., 1.), body = 1. - q * q, sd = v_id.w * 31.;
  vec3 I = v_id.x < .5 ? mix(u_in[0], u_in[1], v_id.x * 1.7) : mix(u_in[0], u_in[2], (v_id.x - .5) * 1.7);
  vec3 C = mix(I, u_out[int(v_id.y + .5)], smoothstep(.455, .545, v_s));
  float x = v_s * v_len;
  // silk: long fine streaks that slide with the stream, and one bright edge
  float n = nz(vec2(q * min(v_h, 5.) * .9 + sd, x / 95. - u_flow * 1.7 * v_id.z)) * .62 + nz(vec2(q * v_h * 1.7 + sd * 3., x / 34. - u_flow * 3.1 * v_id.z)) * .38;
  float rim = exp(-pow((q + .38) / .30, 2.)) * min(1., v_h / 2.4);
  // points of light on their way through: budget in motion
  float f = fract(x / 560. - u_flow * .30 * v_id.z + v_id.w * 7.13), pt = pow(f, 46.) * (1. - smoothstep(.988, 1., f));
  float near = exp(-pow((v_s - .5) / .15, 2.)), wv = exp(-pow((v_s - u_wave) / .11, 2.));
  float dk = clamp(v_lit, 0., 1.), up = max(v_lit - 1., 0.);
  vec3 c; float al;
  if (u_light < .5) {
    c = C * (.40 + .62 * body) * (.62 + .76 * n) + (C * .5 + .16) * rim * (.25 + .8 * n);
    c += (C * .55 + .20) * near * (.34 + .5 * u_hot + .9 * u_go) + (C * .8 + .12) * wv * .55 + C * up * .8;
    c = mix(c, vec3(1., .985, .95), clamp(pt * 1.1, 0., .92));
    al = a * mix(.96, 1., pt);
  } else {
    c = C * (.70 + .34 * body) * (.86 + .26 * n);
    c = mix(c, vec3(1.), clamp(rim * (.20 + .42 * n) + near * (.05 + .10 * u_hot) + wv * .22 + up * .22, 0., .8));
    c = mix(c, vec3(1.), clamp(pt * 1.05, 0., .95));
    al = a * .97;
  }
  al *= dk;
  // on a phone the river comes out of nothing and goes into nothing; the sides of the picture never show an edge
  al *= mix(1., smoothstep(0., .22, v_s) * (1. - smoothstep(.76, .99, v_s)), u_ends);
  o = vec4(clamp(c, 0., 1.) * al, al);
}`;

const QUAD = `#version 300 es
in vec2 a_p; out vec2 v_u; void main(){ v_u = a_p * .5 + .5; gl_Position = vec4(a_p, 0., 1.); }`;
const BLUR = `#version 300 es
precision mediump float; in vec2 v_u; out vec4 o; uniform sampler2D u_tex; uniform vec2 u_d;
void main(){ o = texture(u_tex, v_u) * .2270 + (texture(u_tex, v_u + u_d * 1.3846) + texture(u_tex, v_u - u_d * 1.3846)) * .3162 + (texture(u_tex, v_u + u_d * 3.2308) + texture(u_tex, v_u - u_d * 3.2308)) * .0703; }`;
const GLOW = `#version 300 es
precision highp float; in vec2 v_u; out vec4 o; uniform sampler2D u_tex, u_tex2; uniform float u_light, u_hot, u_go; uniform vec2 u_drop;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  float e = smoothstep(0., .07, v_u.y) * smoothstep(0., .07, 1. - v_u.y), d = (h(gl_FragCoord.xy) - .5) / 255.;
  if (u_light < .5) {
    vec3 g = texture(u_tex, v_u).rgb * .50 + texture(u_tex2, v_u).rgb * (.62 + .25 * u_hot + .5 * u_go);
    g = g * e + d; o = vec4(max(g, 0.), clamp(max(g.r, max(g.g, g.b)), 0., 1.));
  } else {
    vec4 s = texture(u_tex2, v_u + u_drop), t = texture(u_tex, v_u + u_drop * .5);
    float a = (s.a * .30 + t.a * .16) * e; vec3 c = (s.rgb + t.rgb) / max(s.a + t.a, .001);
    o = vec4(c * .62 * a, a);
  }
}`;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const N = 120;

export function createRiver(canvas, opt) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false });
  if (!gl) return null;
  const say = opt.say || (() => {});
  const prog = (v, f, attrs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("river: " + (gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(" ")));
    const u = {}; for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  let R, B, G;
  try { R = prog(VERT, FRAG, ["a_p", "a_0", "a_1", "a_2", "a_3"]); B = prog(QUAD, BLUR, ["a_p"]); G = prog(QUAD, GLOW, ["a_p"]); } catch (e) { say("no", String(e)); return null; }

  // one ribbon as a strip, 48 times
  const strip = new Float32Array((N + 1) * 4);
  for (let i = 0; i <= N; i++) { const s = i / N; strip.set([s, -1, s, 1], i * 4); }
  const buf = (d, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, usage); return b; };
  const vaoR = gl.createVertexArray(); gl.bindVertexArray(vaoR);
  buf(strip); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const inst = buf(new Float32Array(opt.rows.length * 16), gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
  const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ);
  buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const target = () => ({ tex: gl.createTexture(), fb: gl.createFramebuffer(), w: 0, h: 0 });
  const T = [target(), target(), target(), target()];
  const shapeT = (t, w, h) => {
    t.w = w; t.h = h; gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  };

  const S = { w: 0, h: 0, dpr: 1, shape: "", axis: .5, gear: 1, light: 0, mine: 0, mineTo: 0, hot: 0, hotTo: 0, go: 0, goTo: 0, px: 0, py: 0, pz: 0, pzTo: 0, pxTo: 0, pyTo: 0 };
  const flat = (r) => [...r.in, ...r.out].flatMap(hex);
  let col = flat(opt.river), colFrom = col, colTo = col, colT = 1;
  S.light = opt.light ? 1 : 0;
  let t = 0, flow = 0, wave = -.3, nextWave = 0, last = 0, raf = 0, running = false, lost = false, first = true, slow = 0, seen = 0, half = false;

  function size(w, h, dpr, shape, axis) {
    S.axis = axis; const d = Math.min(dpr, 2) * S.gear;
    if (shape !== S.shape) {
      S.shape = shape;
      const q = threads(opt.rows, shape), d2 = new Float32Array(q.length * 16);
      q.forEach((e, i) => d2.set([e.w, e.a, e.y, e.b, e.f1, e.p1, e.f2, e.p2, e.o, e.v, e.tone, e.step, e.mine, (i * .6180339) % 1, 0, 0], i * 16));
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d2, gl.DYNAMIC_DRAW);
    }
    S.w = w; S.h = h; S.dpr = dpr;
    const W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
      const a = [Math.max(2, Math.round(w / 3)), Math.max(2, Math.round(h / 3))], b = [Math.max(2, Math.round(w / 8)), Math.max(2, Math.round(h / 8))];
      shapeT(T[0], ...a); shapeT(T[1], ...a); shapeT(T[2], ...b); shapeT(T[3], ...b);
    }
    if (!running) draw();
  }

  function ribbons(min) {
    const P = SHAPES[S.shape], tall = S.shape === "tall";
    gl.useProgram(R.p);
    const H = (tall ? S.w : S.h) * .5;
    gl.uniform4f(R.u.u_box, S.w, S.h, S.axis, H);
    gl.uniform4f(R.u.u_s1, P.sw, P.se, P.k, P.wild); gl.uniform4f(R.u.u_s2, P.inUp, P.inDown, P.outUp, P.outDown);
    gl.uniform1f(R.u.u_t, t); gl.uniform1f(R.u.u_flow, flow); gl.uniform1f(R.u.u_tall, tall ? 1 : 0); gl.uniform1f(R.u.u_mine, S.mine); gl.uniform1f(R.u.u_go, S.go); gl.uniform1f(R.u.u_min, min);
    gl.uniform4f(R.u.u_ptr, S.px, S.py, S.pz, 0);
    gl.uniform3fv(R.u.u_in, col.slice(0, 9)); gl.uniform3fv(R.u.u_out, col.slice(9));
    gl.uniform1f(R.u.u_light, S.light); gl.uniform1f(R.u.u_hot, S.hot); gl.uniform1f(R.u.u_wave, wave); gl.uniform1f(R.u.u_ends, tall ? 1 : 0);
    gl.bindVertexArray(vaoR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (N + 1) * 2, opt.rows.length);
  }
  function blur(from, to, dx, dy) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h);
    gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from.tex); gl.uniform1i(B.u.u_tex, 0); gl.uniform2f(B.u.u_d, dx / from.w, dy / from.h);
    gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function draw() {
    if (lost || !S.w) return;
    gl.disable(gl.BLEND);
    // the glow, from a small copy
    gl.bindFramebuffer(gl.FRAMEBUFFER, T[0].fb); gl.viewport(0, 0, T[0].w, T[0].h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ribbons(1.2); gl.disable(gl.BLEND);
    blur(T[0], T[1], 1, 0); blur(T[1], T[0], 0, 1);
    blur(T[0], T[2], 0, 0); blur(T[2], T[3], 1.15, 0); blur(T[3], T[2], 0, 1.15); blur(T[2], T[3], 1.9, 0); blur(T[3], T[2], 0, 1.9);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(G.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[0].tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T[2].tex);
    gl.uniform1i(G.u.u_tex, 0); gl.uniform1i(G.u.u_tex2, 1); gl.uniform1f(G.u.u_light, S.light); gl.uniform1f(G.u.u_hot, S.hot); gl.uniform1f(G.u.u_go, S.go); gl.uniform2f(G.u.u_drop, 0, 9 / S.h);
    gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); ribbons(.42);
  }

  const near = (a, b, k) => a + (b - a) * k;
  function frame(now) {
    raf = 0; if (!running) return;
    raf = requestAnimationFrame(frame);
    if (half && (seen & 1)) { seen++; return; }
    const dt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now; seen++;
    // slower than it should be: first fewer pixels, then every other frame, at the very end a still picture
    slow = near(slow, dt > (half ? .060 : .027) ? 1 : 0, .045);
    if (slow > .62 && seen > 40) {
      slow = 0; seen = 0;
      if (S.gear > .5) { S.gear = S.gear > .76 ? .75 : .5; size(S.w, S.h, S.dpr, S.shape, S.axis); }
      else if (!half) half = true;
      else if (dt > .12) { api.pause(); say("slow"); return; }
    }
    t += dt; flow += dt * (1 + S.hot * 1.3 + S.go * 7);
    S.mine = near(S.mine, S.mineTo, 1 - Math.exp(-dt * 7)); S.hot = near(S.hot, S.hotTo, 1 - Math.exp(-dt * 7)); S.pz = near(S.pz, S.pzTo, 1 - Math.exp(-dt * 6));
    S.px = near(S.px, S.pxTo, 1 - Math.exp(-dt * 12)); S.py = near(S.py, S.pyTo, 1 - Math.exp(-dt * 12));
    S.go += (S.goTo - S.go) * (1 - Math.exp(-dt * 6.5));
    if (colT < 1) { colT = Math.min(1, colT + dt / .6); const k = colT * colT * (3 - 2 * colT); col = colFrom.map((v, i) => v + (colTo[i] - v) * k); }
    // now and then a swell of light runs down the river
    if (t > nextWave) { wave += dt * .62; if (wave > 1.3) { wave = -.3; nextWave = t + 6.5; } }
    draw();
    if (first) { first = false; say("on"); }
  }
  const api = {
    size,
    look(river, light) { colFrom = col.slice(); colTo = flat(river); colT = 0; S.light = light ? 1 : 0; if (!running) { col = colTo; colT = 1; draw(); } },
    role(mine) { S.mineTo = mine ? 1 : 0; if (!running) { S.mine = S.mineTo; draw(); } },
    hot(v) { S.hotTo = v; },
    pointer(x, y, on) { if (on && S.pz < .02) { S.px = x; S.py = y; } S.pxTo = x; S.pyTo = y; S.pzTo = on ? 1 : 0; },
    go() { S.goTo = 1; nextWave = 0; },
    back() { S.goTo = 0; },
    pause() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    resume() { if (running || lost) return; running = true; last = 0; raf = requestAnimationFrame(frame); },
    still() { api.pause(); draw(); if (first) { first = false; say("on"); } },
    stop() { api.pause(); lost = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
  canvas.addEventListener?.("webglcontextlost", (e) => { e.preventDefault?.(); if (lost) return; api.pause(); lost = true; say("lost"); });
  return api;
}
