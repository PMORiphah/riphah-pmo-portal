// Runs the Simulation's set (see artShaders.js): one canvas, WebGL2, one clock. Everything that can change is a plain number that glides to its next value.
import { VS, FS_AIR, FS_SET } from "./artShaders.js";

const lerp = (a, b, t) => a + (b - a) * t;
const A = 8.6, raw = (t) => 1 - Math.exp(-A * t) * (1 + A * t + (A * t) ** 2 / 2);   // camera.js's own way of moving: what glides with the portal stays beside it
export const EASES = { cam: (t) => raw(t) / raw(1), in: (t) => t ** 2.6, out: (t) => 1 - (1 - t) ** 3, inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), line: (t) => t };

// four sheets of soft noise that repeat without a seam, evened out so that a threshold always means the same share of the picture
function tile(N = 128) {
  const out = new Float32Array(N * N * 4); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(N * N);
    for (const [n, amp] of [[4, 1], [8, 0.42], [16, 0.14]]) { const g = Float32Array.from({ length: n * n }, rnd), k = N / n;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / k, b = y / k, i = a | 0, j = b | 0, i1 = (i + 1) % n, j1 = (j + 1) % n, u = q(a - i), v = q(b - j); f[y * N + x] += amp * lerp(lerp(g[j * n + i], g[j * n + i1], u), lerp(g[j1 * n + i], g[j1 * n + i1], u), v); } }
    const rank = Array.from(f.keys()).sort((a, b) => f[a] - f[b]); rank.forEach((i, r) => { out[i * 4 + ch] = r / (f.length - 1); });
  }
  return { N, out };
}

export function createArt(canvas, start) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error("set: " + gl.getShaderInfoLog(s)); return s; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error("set: " + gl.getProgramInfoLog(p));
    const at = {}; return { p, set(name, ...v) { const l = name in at ? at[name] : (at[name] = gl.getUniformLocation(p, name)); if (l) gl[`uniform${v.length}f`](l, ...v); }, loc: (n) => gl.getUniformLocation(p, n) }; };
  const air = prog(FS_AIR), set = prog(FS_SET);
  const tex = (unit, filter, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
  const n = tile(); tex(0, gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n.N, n.N, 0, gl.RGBA, gl.FLOAT, n.out);
  const ta = tex(1, gl.LINEAR, gl.CLAMP_TO_EDGE), fb = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  for (const q of [air, set]) { gl.useProgram(q.p); gl.uniform1i(q.loc("tN"), 0); gl.uniform1i(q.loc("tA"), 1); }
  const win = set.loc("uWin[0]");

  const V = { ...start }, run = {}; let w = 1, h = 1, px = 1, aw = 1, ah = 1, k = 3;
  const size = (W, H, dpr) => { w = W; h = H; px = 1 / dpr; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); k = Math.max(2, Math.min(4, H / 300)); aw = Math.ceil(W / k); ah = Math.ceil(H / k); k = H / ah;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, aw, ah, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ta, 0); };
  /** Glides each named number to its value over ms (0 = at once). */
  const to = (goal, ms = 0, now = 0, ease = "inOut", wait = 0) => { for (const key in goal) { if (ms <= 0) { V[key] = goal[key]; delete run[key]; } else run[key] = { a: V[key], b: goal[key], t0: now + wait, ms, f: EASES[ease] }; } };
  const step = (now) => { for (const key in run) { const r = run[key], t = Math.min(1, Math.max(0, (now - r.t0) / r.ms)); if (now < r.t0) continue; V[key] = lerp(r.a, r.b, r.f(t)); if (t >= 1) delete run[key]; } };
  const draw = (time) => {
    if (gl.isContextLost()) return;
    gl.useProgram(air.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, aw, ah);
    air.set("uS", w, h); air.set("uT", time); air.set("uFloor", V.floor); air.set("uK", k); air.set("uBlue", V.bx, V.br, V.bl, V.bf); air.set("uCalm", V.cx, V.cy, V.cr, V.cl); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(set.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    set.set("uS", w, h); set.set("uT", time); set.set("uFloor", V.floor); set.set("uPx", px); set.set("uArch", V.ax, V.aw, V.ad, V.al); set.set("uTube", V.ar, V.leg); set.set("uFlare", V.flare); set.set("uRings", V.rings, V.ringx); set.set("uIn", V.dark, V.rise); set.set("uRow", V.rx, V.rp, V.rw, V.rl); set.set("uRowT", V.rr, V.rleg);
    const a = []; for (let i = 0; i < 6; i++) a.push(V["d" + i] || 0, V["l" + i] || 0, V["h" + i] || 0, 0); gl.uniform4fv(win, a); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { gl, V, size, to, step, draw, moving: () => Object.keys(run).length > 0, free() { gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
