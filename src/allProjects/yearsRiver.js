// The living river of All Projects: one WebGL2 canvas behind the words. Nothing here knows about budgets: it gets a layout
// (yearsLayout.js) with colours, and is told which year is chosen, what a search found and what is pointed at.
//   mountRiver(host, { whole, onStart, onFail }) → { set(scene), state(s), destroy() }; whole: there at once, not formed again
import { FS_FLOW, FS_HALO, MAX, TW, VS } from "./yearsShaders.js";
import { clamp, lerp } from "./yearsLayout.js";

const HQ = () => { try { return /(?:^|[?&])living=hq(?:&|$)/.test(location.search) || localStorage.getItem("pmo-living-hq") === "1"; } catch { return false; } };
export const FORM = 2.15;                                   // seconds the river takes to form
export const formed = (t) => 1 - Math.pow(1 - clamp(t / FORM), 1.6);

// Four sheets of soft tileable noise, evened out so that a threshold always means the same share of the picture.
let TILE = null;
function tile() {
  if (TILE) return TILE; const N = 128, out = new Float32Array(N * N * 4); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(N * N);
    for (const [n, amp] of [[4, 1], [8, 0.45], [16, 0.16]]) { const g = Float32Array.from({ length: n * n }, rnd), k = N / n;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / k, b = y / k, i = a | 0, j = b | 0, i1 = (i + 1) % n, j1 = (j + 1) % n, u = q(a - i), v = q(b - j); f[y * N + x] += amp * lerp(lerp(g[j * n + i], g[j * n + i1], u), lerp(g[j1 * n + i], g[j1 * n + i1], u), v); } }
    const o = [...f.keys()].sort((a, b) => f[a] - f[b]); o.forEach((i, r) => (out[i * 4 + ch] = r / o.length));
  }
  return (TILE = { N, out });
}

function build(cv) {
  const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return null;
  // Every program is handed over first and asked about later: the browser translates them side by side while the page goes on.
  const side = gl.getExtension("KHR_parallel_shader_compile"), all = [];
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = (f) => { const p = gl.createProgram(), u = {}, parts = [sh(gl.VERTEX_SHADER, VS), sh(gl.FRAGMENT_SHADER, f)]; parts.forEach((o) => gl.attachShader(p, o)); gl.linkProgram(p); all.push({ p, parts }); return { p, u: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) }; };
  let done = false; const ready = (now) => {
    if (done) return true; if (!now && side && !all.every(({ p }) => gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR))) return false;
    for (const { p, parts } of all) { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("river: " + [gl.getProgramInfoLog(p), ...parts.map((o) => gl.getShaderInfoLog(o))].join(" ")); gl.useProgram(p); ["tN", "tT", "tM"].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i)); }
    return (done = true);
  };
  const flow = prog(FS_FLOW), halo = prog(FS_HALO); [0, 1, 2].forEach((i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, i === 1 ? gl.NEAREST : gl.LINEAR); if (i) for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
  const z = tile(); gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, z.N, z.N, 0, gl.RGBA, gl.FLOAT, z.out);
  const vb = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  let soft = false; try { const x = gl.getExtension("WEBGL_debug_renderer_info"); soft = /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* unknown: a real one */ }
  return { gl, flow, halo, vb, va, soft, ready };
}

// All streams as one strip of triangles, in drawing order.
function mesh(L) {
  const out = [], put = (s, p, side, open) => out.push(p.x, p.y, p.nx, p.ny, side, Math.max(p.h, 0.72), p.S, p.k, p.q, p.qs, p.up, s.row, s.y0, p.from, p.to, open);
  L.strips.forEach((s, i) => { const P = s.pts, open = s.open; if (i) { out.push(...out.slice(-16)); put(s, P[0], -1, open[0]); } P.forEach((p, j) => { put(s, p, -1, open[j]); put(s, p, 1, open[j]); }); });
  return new Float32Array(out);
}
// Per stream and place across it: the strand's two edges, a number of its own, and the nearest edge of a strand wide enough to be told apart.
function strands(L) {
  const d = new Float32Array(TW * L.rows * 4);
  for (const s of L.strips) {
    const T = s.threads, edges = []; T.forEach((t, i) => { if (i && Math.max(t.v1 - t.v0, T[i - 1].v1 - T[i - 1].v0) * s.w > 2.2) edges.push(t.v0); });
    for (let x = 0, i = 0, e = 0; x < TW; x++) { const v = (x + 0.5) / TW; while (i < T.length - 1 && T[i].v1 < v) i++; while (e < edges.length - 1 && Math.abs(edges[e + 1] - v) < Math.abs(edges[e] - v)) e++; const t = T[i]; if (t) d.set([t.v0, t.v1, hash(t.row.id) / 4294967296, edges.length ? edges[e] : -9], (s.row * TW + x) * 4); }
  }
  return d;
}
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; };

export function mountRiver(host, { whole, onStart, onFail } = {}) {
  let cv = document.createElement("canvas"), G = null, S = null, count = 0, raf = 0, dead = false, seen = false, started = false, clock = 41, run = whole || window.__PMO_SIM__ ? 9 : 0 /* the Simulation shows it formed, and flowing */, last = 0, acc = 0, gear = 0, slow = 0, nslow = 0, was = 0, good = 0, ups = 0, capped = false, quick = false, tick = 0, fence = null, wait = 3, swellAt = -1e4, mask = null, P = null;
  const hq = HQ(), still = matchMedia("(prefers-reduced-motion: reduce)").matches && !hq;
  const cur = { lift: [], lit: [], on: [], matching: 0, matchMix: 1, hotMix: 1, hot: 0, ptr: 0 }, want = { lift: [], lit: [], on: [], matching: 0, hot: 0, match: null, id: null, ptr: null, px: 0, py: 0 };
  cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:absolute;inset:0;pointer-events:none;display:block"; host.appendChild(cv);
  const fail = () => { if (dead) return; self.destroy(); onFail && onFail(); };
  try { G = build(cv); } catch { G = null; } if (!G) { dead = true; cv.remove(); return null; }

  const fit = () => { let q = Math.min(2, (window.devicePixelRatio || 1) * (window.__PMO_SIM__ ? 2 : 1)); if (!hq) { q = Math.min(q, Math.sqrt(3.4e6 / (S.L.W * S.L.H))); q = G.soft ? Math.min(q, 1.25) : q * [1, 0.82, 0.66, 0.66][gear]; } const w = Math.round(S.L.W * q), h = Math.round(S.L.H * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = S.L.W + "px"; cv.style.height = S.L.H + "px"; };
  // which strands are asked for: red now, green before; pointed at: blue now, alpha before. A found project is never thinner than two pixels.
  const paint = (ch, has, least) => { for (const s of S.L.strips) { const row = s.row * TW; for (let x = 0; x < TW; x++) mask[(row + x) * 4 + ch] = 0; for (const t of s.threads) if (has(t.row.id)) { const g = Math.max(0, least / Math.max(s.w, 1) - (t.v1 - t.v0)) / 2, a = Math.max(0, Math.floor((t.v0 - g) * TW)), b = Math.min(TW, Math.max(a + 1, Math.ceil((t.v1 + g) * TW))); for (let x = a; x < b; x++) mask[(row + x) * 4 + ch] = 255; } } };
  const send = () => { const gl = G.gl; gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TW, S.L.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, mask); };
  const keep = (from, to) => { for (let i = 0; i < mask.length; i += 4) mask[i + to] = mask[i + from]; };

  const draw = (w = cv.width, h = cv.height) => {
    const { gl } = G, { L } = S, n = S.colors.length; gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindVertexArray(G.va);
    const band = new Float32Array(MAX * 4), c1 = new Float32Array(MAX * 3), c2 = new Float32Array(MAX * 3); for (let i = 0; i < n; i++) { band.set([cur.lift[i] || 0, cur.lit[i] ?? 1, cur.on[i] || 0, 0], i * 4); c1.set(S.colors[i][0], i * 3); c2.set(S.colors[i][1], i * 3); }
    const front = started || still ? L.S0 - 30 + (L.S1 - L.S0 + 220) * (still ? 1 : formed(run)) : -1e5;
    const use = (p, pad) => { gl.useProgram(p.p); const f = (k, v) => gl.uniform1f(p.u(k), v); gl.uniform2f(p.u("uSize"), L.W, L.H); gl.uniform2f(p.u("uOff"), 0, pad > 2 && S.light ? 5 : 0); gl.uniform4fv(p.u("uBand"), band); gl.uniform3fv(p.u("uCol"), c1); gl.uniform3fv(p.u("uCol2"), c2); gl.uniform3fv(p.u("uGround"), S.ground); gl.uniform3fv(p.u("uRest"), S.rest); gl.uniform3f(p.u("uPtr"), want.px, want.py, cur.ptr);
      f("uPad", pad); f("uYears", n); f("uT", clock); f("uSway", still ? 0 : 1); f("uPx", L.W / w); f("uLight", S.light ? 1 : 0); f("uFront", front); f("uFlow", 30); f("uEnd", S.end || 0); f("uMatching", cur.matching); f("uMatchMix", cur.matchMix); f("uHotMix", cur.hotMix); f("uHot", cur.hot); f("uSwell", swellAt); };
    use(G.halo, 40); gl.blendEquation(gl.MAX); gl.drawArrays(gl.TRIANGLE_STRIP, 0, count); gl.blendEquation(gl.FUNC_ADD); use(G.flow, 1.2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
  };
  // Without a graphics chip: a small whole picture per frame while the river forms, then a sharp one made in slices, one per
  // frame, and shown when it is complete. A choice is answered the same way (quick), without easing. The page stays quick and nothing is ever blurred at rest.
  const slice = () => {
    const { gl } = G, small = quick || run < FORM + 0.25, w = Math.round(cv.width * (small ? 0.5 : 1)), h = Math.round(cv.height * (small ? 0.5 : 1));
    if (P?.w !== w || P.h !== h) { if (P) { gl.deleteTexture(P.t); gl.deleteFramebuffer(P.f); } P = { w, h, at: 0, n: small ? 1 : 12, t: gl.createTexture(), f: gl.createFramebuffer() }; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, P.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, P.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, P.t, 0); }
    if (!P.at) { step(acc); acc = 0; } gl.bindFramebuffer(gl.FRAMEBUFFER, P.f); gl.enable(gl.SCISSOR_TEST); const x0 = Math.floor((w * P.at) / P.n); gl.scissor(x0, 0, Math.floor((w * (P.at + 1)) / P.n) - x0, h); draw(w, h); gl.disable(gl.SCISSOR_TEST);
    if (++P.at >= P.n) { P.at = 0; quick = false; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, P.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, w, h, 0, 0, cv.width, cv.height, gl.COLOR_BUFFER_BIT, small ? gl.LINEAR : gl.NEAREST); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  };
  const step = (real) => {
    const dt = Math.min(real, 0.1); clock += dt; if (started) run += real; const k = 1 - Math.exp(-dt * 8.5), to = (a, b) => (Math.abs(b - a) < 0.002 ? b : a + (b - a) * k);
    for (const f of ["lift", "lit", "on"]) for (let i = 0; i < want[f].length; i++) cur[f][i] = to(cur[f][i] ?? want[f][i], want[f][i]);
    cur.matching = to(cur.matching, want.matching); cur.matchMix = to(cur.matchMix, 1); cur.hotMix = Math.min(1, cur.hotMix + dt * 9); cur.hot = to(cur.hot, want.hot); cur.ptr = to(cur.ptr, want.ptr ? 1 : 0);
    if (run > FORM + 0.6) { swellAt += dt * 330; if (swellAt > S.L.S1 + 900) swellAt = S.L.S0 - 260; }
  };
  const lazy = () => G.soft && !hq;
  // The sharpness follows the machine: down a gear when 48 frames in a row are slow on average (one long pause counts as one slow
  // frame), up again after six good seconds, twice at most. A screen that only ever gives 30 pictures a second keeps it.
  const pace = (dt) => {
    slow += Math.min(dt, 0.05); if (++nslow < 48) return; const avg = slow / nslow; slow = nslow = 0;
    if (!capped && gear === 2 && avg > 0.03 && avg < 0.0365 && Math.abs(avg - was) < 0.0012) { capped = true; gear = good = 0; fit(); }
    else if (avg > (capped ? 0.041 : 0.0215)) { was = avg; good = 0; if (gear < 3) { gear++; fit(); } }
    else if (gear && ups < 2 && (good += avg * 48) > 6) { good = 0; ups++; gear--; fit(); }
  };
  const frame = (now) => {
    raf = 0; if (dead || !seen || document.hidden || still) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.5, last ? (now - last) / 1000 : 0.016); last = now; acc += dt; tick++;
    if (!started) { try { if (--wait > 0 || !G.ready(wait < -240)) return; } catch { fail(); return; } started = true; onStart && onStart(); }
    if (!lazy() && !hq && run > FORM + 0.4) pace(dt);
    if (lazy()) { const { gl } = G; if (fence) { if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return; gl.deleteSync(fence); fence = null; } slice(); return; }
    if (gear > 2 && tick % 2) return; step(acc); acc = 0; draw();
  };
  const play = () => { last = 0; if (!raf && !dead && S && seen && !still) raf = requestAnimationFrame(frame); };
  const settle = () => { for (const f of ["lift", "lit", "on"]) cur[f] = [...want[f]]; cur.matching = want.matching; cur.matchMix = cur.hotMix = 1; cur.hot = want.hot; };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) play(); }, { rootMargin: "60px" }); io.observe(host);
  const vis = () => { if (!document.hidden) play(); }, lost = (e) => { e.preventDefault(); fail(); };
  document.addEventListener("visibilitychange", vis); cv.addEventListener("webglcontextlost", lost);

  const self = {
    set(scene) {
      const same = S && S.L === scene.L; S = scene; const { gl } = G; if (!same) { const m = mesh(S.L); count = m.length / 16; gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); gl.bufferData(gl.ARRAY_BUFFER, m, gl.STATIC_DRAW); gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, S.L.rows, 0, gl.RGBA, gl.FLOAT, strands(S.L)); mask = new Uint8Array(TW * S.L.rows * 4); if (want.match) paint(0, (id) => want.match.has(id), 2); send(); if (swellAt < -5000) swellAt = S.L.S0 - 260; }
      fit(); if (still) { G.ready(true); settle(); run = 9; draw(); if (!started) { started = true; onStart && onStart(); } } else { if (started) draw(); play(); }
    },
    /** lit, lift, on: one number per year · match: Set of IDs or null · id: the project pointed at · ptr: [x, y] or null */
    state(s) {
      for (const f of ["lift", "lit", "on"]) if (s[f]) want[f] = s[f];
      if ("match" in s && s.match !== want.match) { keep(0, 1); if (s.match) paint(0, (id) => s.match.has(id), 2); if (want.match || cur.matching > 0.02) cur.matchMix = 0; want.match = s.match; want.matching = s.match ? 1 : 0; send(); }
      if ("id" in s && s.id !== want.id) { keep(2, 3); paint(2, (id) => id === s.id, 2.6); cur.hotMix = 0; want.id = s.id; want.hot = s.id ? 1 : 0; send(); }
      if ("ptr" in s) { want.ptr = s.ptr; if (s.ptr) [want.px, want.py] = s.ptr; }
      if (still && S) { settle(); draw(); } else if (lazy() && "lit" in s) { settle(); quick = true; }
    },
    // test only: one exact moment
    seek(t, o = {}) { cancelAnimationFrame(raf); raf = 0; seen = false; started = true; G.ready(true); run = o.form ?? 9; clock = t; if (o.swell != null) swellAt = o.swell; settle(); draw(); },
    debug: () => ({ gear, soft: G && G.soft, run }),
    destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", vis); cv.removeEventListener("webglcontextlost", lost); if (window.__pmoRiver === self) delete window.__pmoRiver; if (G) { const x = G.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } cv.remove(); G = S = null; },
  };
  if (hq) window.__pmoRiver = self;
  return self;
}
