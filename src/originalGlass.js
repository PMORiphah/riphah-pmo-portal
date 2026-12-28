// The living glass of the Original look's budget (23 Dec 2026, PMO). One WebGL2 canvas draws the funnel, its side arms and
// the vessels the arms pour into, in front of the cards (what a card shows over itself, its pencil or its hover text, is
// kept clear of it). Nothing here knows about budgets: it gets a scene in pixels. originalGlassShaders.js holds the drawing.
//
// How it is laid out: every tube is a strip of triangles that carries the distance from its axis, so only the glass costs
// anything. The liquid follows real streamlines: its pattern is laid out in travel time, not in distance, so it runs
// faster where the glass is narrow. A side arm takes off the lower part of the stream, exactly as thick as its amount.
//
//   mountGlass(host, { onBeat, onReach, onStart, onFail }) → { set(scene), hot(i), card(i, on, tip), destroy() }
import { FS_BUB, FS_FLOOR, FS_HOLE, FS_MOUTH, FS_RING, FS_TUBE, FS_VIAL, VB, VQ, VT } from "./originalGlassShaders.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const HQ = () => { try { return /(?:^|[?&])living=hq(?:&|$)/.test(location.search) || localStorage.getItem("pmo-living-hq") === "1"; } catch { return false; } };

// Four sheets of soft tileable noise, evened out so that a threshold always means the same share of the picture.
let TILE = null;
function tile() {
  if (TILE) return TILE;
  const N = 128, out = new Float32Array(N * N * 4); let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(N * N);
    [[4, 1], [8, 0.42], [16, 0.12]].forEach(([n, amp]) => {
      const g = Float32Array.from({ length: n * n }, rnd), k = N / n;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const a = x / k, b = y / k, i = a | 0, j = b | 0, i1 = (i + 1) % n, j1 = (j + 1) % n, q = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = q(a - i), v = q(b - j);
        f[y * N + x] += amp * lerp(lerp(g[j * n + i], g[j * n + i1], u), lerp(g[j1 * n + i], g[j1 * n + i1], u), v);
      }
    });
    const order = Float32Array.from(f).sort(), at = (v) => { let a = 0, b = order.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (order[m] < v) a = m; else b = m; } return (a + (v - order[a]) / Math.max(1e-9, order[b] - order[a])) / order.length; };
    for (let i = 0; i < f.length; i++) out[i * 4 + ch] = at(f[i]);
  }
  return (TILE = { N, out });
}

function build(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("glass: " + gl.getShaderInfoLog(o)); return o; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("glass: " + gl.getProgramInfoLog(p));
    const u = {}; return { p, u: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) }; };
  const P = { tube: prog(VT, FS_TUBE), floor: prog(VT, FS_FLOOR), ring: prog(VQ, FS_RING), bub: prog(VB, FS_BUB), vial: prog(VQ, FS_VIAL), mouth: prog(VQ, FS_MOUTH), hole: prog(VQ, FS_HOLE) };
  for (const k in P) { gl.useProgram(P[k].p); gl.uniform1i(P[k].u("tN"), 0); gl.uniform1i(P[k].u("tC"), 1); }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bubs = gl.createBuffer(), vb = gl.createVertexArray(); gl.bindVertexArray(vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bubs); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  const noise = tile(), tn = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, noise.N, noise.N, 0, gl.RGBA, gl.FLOAT, noise.out);   // half floats: no steps in a slow fold
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const tc = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tc);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  let soft = false; try { const x = gl.getExtension("WEBGL_debug_renderer_info"); soft = /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* unknown: a real one */ }
  const F = 14, strip = (data) => { const b = gl.createBuffer(), v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); [[0, 2, 0], [1, 4, 2], [2, 4, 6], [3, 4, 10]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, at * 4); }); return { v, n: data.length / F, free() { gl.deleteBuffer(b); gl.deleteVertexArray(v); } }; };
  return { gl, P, soft, vq, vb, bubs, strip, lut: (w, h, d) => { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); } };
}

const MH = 38, MF = 28;      // how far the light around the glass, and its shade on the panel, reach (at full size)

// ---- a scene in pixels → strips of triangles, times of travel, colours ----
export function shape(S) {
  const U = S.unit, hmax = Math.max(...S.halves, 1), pace = (h) => Math.pow(clamp(h, hmax * 0.03, hmax) / hmax, 0.6) / U;   // travel time per pixel: a tenth of the thickness, four times the speed
  const st = 2, n = Math.ceil(S.end / st) + 1, tau = new Float32Array(n), hs = new Float32Array(n), ws = new Float32Array(n); let t = 0;
  for (let i = 0; i < n; i++) { const s = Math.min(S.end, i * st); hs[i] = S.half(s); ws[i] = S.wallAt(hs[i]); if (i) t += (s - Math.min(S.end, (i - 1) * st)) * pace(hs[i]); tau[i] = t; }
  const at = (arr, s) => { const f = clamp(s / st, 0, n - 1.001), i = f | 0; return lerp(arr[i], arr[i + 1], f - i); }, total = t, gs = S.gauges || [], rows = 1 + S.arms.length + gs.length;
  const V = S.vertical, xy = (s, d) => (V ? [S.mid + d, (S.oy || 0) + s] : [s, S.mid + d]), s0 = S.top0 || 0;
  const cut = (s) => { let v = V ? smooth(7, 18, s - s0) : 1; for (const r of S.rings) if (!r.hide) v = Math.min(v, smooth(r.bw + 1.5, r.bw + 7 * U + 3, Math.abs(s - r.s + 2))); return v; };
  const main = (lo, hi) => { const o = []; for (let i = 0; i < n; i++) { const s = Math.min(S.end, i * st); if (s < s0 - st) continue; const h = hs[i], sl = (hs[Math.min(n - 1, i + 1)] - hs[Math.max(0, i - 1)]) / (2 * st), R = h + ws[i]; for (const d of [lo(R), hi(R)]) o.push(...xy(Math.max(s, s0), d), Math.max(s, s0), d, h, ws[i], sl, tau[i], s / S.end, 0.5 / rows, 1, 1, cut(s), 99); } return new Float32Array(o); };

  // an arm: a run of points, turned into a strip. It fades in inside the parent stream and gets its glass where it leaves it.
  const arms = S.arms.map((a, k) => {
    const pts = [], W = S.wallAt(a.w), r = a.w + W + (V ? 3 : 5); let exit = 0;
    const curve = (x0, y0, x1, y1, h) => { const N = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.6); for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, b = 3 * u * u * t, c = 3 * u * t * t, y0b = y0 + (y1 - y0) * h, y1b = y1 - (y1 - y0) * h; pts.push([u * u * u * x0 + b * x0 + c * x1 + t * t * t * x1, u * u * u * y0 + b * y0b + c * y1b + t * t * t * y1]); } };
    let T0, free = 1e9;
    if (a.kind === "fall") { T0 = total; for (let y = a.y0; y <= a.y1; y += 1.5) pts.push([a.x0, y]); exit = -40; free = 0; }
    else if (V) { // out of the side of the upright glass, then a short free fall
      const y0 = S.oy + a.s0, x0 = S.mid - at(hs, a.s0) + a.w; T0 = at(tau, a.s0 - 10); for (let y = y0 - 10; y < y0; y += 1.5) pts.push([x0, y]); curve(x0, y0, a.x1, y0 + a.drop, 0.55); exit = 10 + a.drop * 0.42; const y1 = y0 + a.drop; free = pts.length; for (let y = y1 + 1.5; y < y1 + a.fall; y += 1.5) pts.push([a.x1, y]);
    } else { // the lower part of the stream turns down through the wall
      const xs = a.x0 - r - 34 * U, h = at(hs, a.x0 - r), y0 = S.mid + h - a.w - 0.4, ya = Math.max(y0 + r, a.bend || 0); T0 = at(tau, xs);
      for (let x = xs; x < a.x0 - r; x += 1.5) pts.push([x, S.mid + at(hs, x) - a.w - 0.4]);
      const N = Math.ceil((r * Math.PI) / 2 / 1.2); for (let i = 0; i <= N; i++) { const t = ((Math.PI / 2) * i) / N; pts.push([a.x0 - r + r * Math.sin(t), y0 + r * (1 - Math.cos(t))]); }
      exit = 34 * U + r * 1.05; for (let y = y0 + r + 1.5; y < ya; y += 1.5) pts.push([a.x0, y]); curve(a.x0, ya, a.x1, a.y1 - 3, 0.52); pts.push([a.x1, a.y1]);
    }
    const freeAt = free < pts.length ? pts[free] : null;
    for (let i = pts.length - 2; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i + 1][0], pts[i][1] - pts[i + 1][1]) < 0.5) pts.splice(i, 1);
    free = freeAt ? pts.indexOf(freeAt) : 1e9; if (a.kind === "fall") free = 0;
    let len = 0; const L = [0]; for (let i = 1; i < pts.length; i++) L.push((len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
    // how far light may reach beside a bend without the strip folding over itself, eased along the arm
    const room = pts.map((p, i) => { const C = pts[Math.min(pts.length - 1, i + 4)], D = pts[Math.max(0, i - 4)], a1 = Math.hypot(C[0] - p[0], C[1] - p[1]) || 1, a2 = Math.hypot(p[0] - D[0], p[1] - D[1]) || 1, sin = Math.abs((C[0] - p[0]) * (p[1] - D[1]) - (C[1] - p[1]) * (p[0] - D[0])) / (a1 * a2); return clamp((a1 + a2) / 2 / Math.max(sin, 1e-3) - a.w - W - 2, 1.5, MH * U); }), low = room.map((_, i) => Math.min(...room.slice(Math.max(0, i - 7), i + 8))), far = low.map((_, i) => { const q = low.slice(Math.max(0, i - 7), i + 8); return q.reduce((x, y) => x + y) / q.length; });
    const o = [], fallFrom = free < pts.length ? L[free] : len; let tt = T0, prev = 0;
    for (let i = 0; i < pts.length; i++) {
      const A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], q = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / q, ny = (B[0] - A[0]) / q;
      const drop = clamp((L[i] - fallFrom) / Math.max(1, len - fallFrom)), glass = L[i] > fallFrom ? 0 : smooth(exit - 10 * U, exit + 8 * U, L[i]), h = a.w * (1 - 0.34 * drop), w = L[i] > fallFrom + 0.01 ? 0 : W * smooth(exit - 12 * U, exit, L[i]) + 0.02;
      tt += (L[i] - prev) * pace(h) * (1 - 0.4 * drop); prev = L[i];
      const alpha = (a.kind === "fall" ? 1 : smooth(0, V ? 9 : 26 * U, L[i])) * (1 - smooth(0.25, 1, drop)), M = Math.max(1.2, far[i] * (fallFrom < len ? smooth(-1, 15, fallFrom - L[i]) : 1));
      for (const d of [-(h + w + M), h + w + M]) o.push(pts[i][0] - nx * d, pts[i][1] - ny * d, L[i], d, h, w, 0, tt, L[i] / len, (k + 1.5) / rows, alpha, glass, 1, M / U);
    }
    return { data: new Float32Array(o), tau: tt, tau0: T0, len, exit, card: a.card, step: a.step, x0: a.x0, x1: a.x1, y1: a.y1, w: a.w, W };
  });
  const gauges = gs.map((g, k) => { const o = [], r = g.h, W = S.wallAt(r) * 0.72, N = Math.ceil(g.w * 2), H = (s) => { const e = Math.min(s, g.w - s); return e < r ? Math.sqrt(Math.max(0, r * r - (r - e) * (r - e))) : r; };
    for (let i = 0; i <= N; i++) { const s = Math.min(g.w, i / 2), h = Math.max(0.01, H(s) - W), sl = clamp((H(Math.min(g.w, s + 0.5)) - H(Math.max(0, s - 0.5))), -4, 4); for (const d of [-(r + 3), r + 3]) o.push(g.x + s, g.y + d, s, d, h, W, sl, s * 0.5 / U, 0.5, (1.5 + S.arms.length + k) / rows, 1, 1, 1, 3); } return { data: new Float32Array(o), len: g.w, level: g.level, card: g.card, r: r - W }; });
  const LW = 512, lut = new Uint8Array(LW * rows * 4), flat = [...S.arms, ...gs];
  for (let r = 0; r < rows; r++) for (let i = 0; i < LW; i++) { const c = r ? flat[r - 1].color : S.colorAt((i / (LW - 1)) * S.end), k = (r * LW + i) * 4; lut[k] = c[0]; lut[k + 1] = c[1]; lut[k + 2] = c[2]; lut[k + 3] = r ? 0 : c[3] || 0; }
  const inv = (T) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (tau[m] < T) a = m; else b = m; } return (a + (T - tau[a]) / Math.max(1e-6, tau[b] - tau[a])) * st; };
  return { total, last: Math.max(total, ...arms.map((a) => a.tau)), tube: main((R) => -(R + MH * U), (R) => R + MH * U), floor: main((R) => R - 7 * U, (R) => R + MF * U + 2), arms, gauges, lut: [LW, rows, lut], inv, half: (s) => at(hs, s), wall: (s) => at(ws, s), tauAt: (s) => at(tau, s), xy };
}

export function mountGlass(host, { onBeat, onReach, onStart, onFail } = {}) {
  const hq = HQ(), still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, SPEED = 40;
  let cv = null, G = null, S = null, M = null, buf = null, dead = false, raf = 0, seen = false, scale = 1, gear = 0, slow = 0, nslow = 0, tick = 0, last = 0, acc = 0, clock = 37, run = 0, filled = !!window.__PMO_SIM__ /* the Simulation shows it full from the start */, nextBeat = 0, started = false, settled = false, was = 0, capped = false, fence = null, sent = 0, cost = [];
  const off = [], on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
  const hotS = { want: null, amt: 0, a: 0, b: 1, i: -1 }, cards = {}, ptr = { x: 0, y: 0, on: 0, to: 0 }, groups = [];
  const fail = (lost) => { if (!dead) { cancelAnimationFrame(raf); raf = 0; if (cv) { cv.remove(); cv = null; } G = null; onFail && onFail(lost === true); } };
  const start = () => {
    cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:absolute;left:0;top:0;display:block;pointer-events:none"; host.appendChild(cv);
    try { G = build(cv); } catch (e) { console.warn(e); G = null; }
    if (!G) { fail(); return; }
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!dead) fail(true); });
  };
  start();
  const lite = () => G.soft && !hq;          // no graphics chip

  function fit(full) {
    if (!G || !S) return; const near = window.__PMO_SIM__ ? 2 : 1, dpr = Math.min(2, (window.devicePixelRatio || 1) * near); let q = dpr;   // the Simulation's camera comes close
    if (!hq) { q = Math.min(q, Math.sqrt(3.6e6 / (S.w * S.H))); if (lite() && !still) q = full ? Math.min(q, S.vertical ? 1.5 : near) : Math.min(q, S.vertical ? 0.9 : 0.58); else q *= [1, 0.8, 0.64, 0.64][gear]; }
    scale = q; const w = Math.max(2, Math.round(S.w * q)), h = Math.max(2, Math.round(S.H * q)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = S.w + "px"; cv.style.height = S.H + "px";
  }
  const set = (p, n, v) => { const gl = G.gl, l = p.u(n); if (l) typeof v === "number" ? gl.uniform1f(l, v) : v.length === 2 ? gl.uniform2fv(l, v) : v.length === 3 ? gl.uniform3fv(l, v) : gl.uniform4fv(l, v); };
  const common = (p, extra) => { G.gl.useProgram(p.p);
    set(p, "uSize", [S.w, S.H]); set(p, "uT", clock); set(p, "uLight", S.light ? 1 : 0); set(p, "uPx", 1 / scale); set(p, "uUnit", S.unit); set(p, "uFront", M.front); set(p, "uSpeed", SPEED); set(p, "uPulse", M.pulse); set(p, "uFocus", [hotS.a, hotS.b, hotS.amt]); set(p, "uPtr", [ptr.x, ptr.y, ptr.on]); for (const k in extra) set(p, k, extra[k]); return p; };
  const NODRY = new Float32Array(4), NOLAY = new Float32Array(8), NOCOL = new Float32Array(6);
  const tubeArr = (p, dry, lay, layC) => { const gl = G.gl; let l = p.u("uDry[0]"); if (l) gl.uniform2fv(l, dry); l = p.u("uLayer[0]"); if (l) gl.uniform4fv(l, lay); l = p.u("uLayerC[0]"); if (l) gl.uniform3fv(l, layC); };
  const C = (c) => c.map((v) => v / 255);
  // a card, its vessel and its arm belong to the step the budget was left behind by
  const calm = (card) => 1 - hotS.amt * (hotS.card === card ? 0 : 0.58);

  function draw(plain) {
    if (!G || !S || !buf || G.gl.isContextLost()) return; const gl = G.gl, P = G.P; gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
    const lay = new Float32Array(8), layC = new Float32Array(6); (S.layers || []).slice(0, 2).forEach((l, i) => { lay.set([l.s0, l.s1, l.h, l.y || 0], i * 4); layC.set(C(l.color), i * 3); });
    const dry = new Float32Array(4); (S.dry || []).slice(0, 2).forEach((d, i) => dry.set(d, i * 2));
    const strip = (b) => { gl.bindVertexArray(b.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, b.n); }, quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), top = S.vertical ? S.top0 : -1e4, there = filled ? 1 : smooth(0.12, 0.6, run); let p;
    if (!plain) {
      p = common(P.floor, { uLen: S.end, uDim: 1, uAll: 0, uTop: top, uReach: MF }); tubeArr(p, dry, NOLAY, NOCOL); const pool = new Float32Array(12); (S.pools || []).slice(0, 3).forEach((q, i) => pool.set(q, i * 4)); if (p.u("uPool[0]")) gl.uniform4fv(p.u("uPool[0]"), pool); strip(buf.floor);
      if (S.light) M.shape.arms.forEach((a, i) => { if (S.vertical) return; p = common(P.floor, { uLen: a.len, uDim: calm(a.card), uAll: 1, uTop: -1e4, uReach: 17 }); tubeArr(p, NODRY, NOLAY, NOCOL); gl.uniform4fv(p.u("uPool[0]"), new Float32Array(12)); strip(buf.arms[i]); });
    }
    p = common(P.tube, { uLen: S.end, uDim: 1, uAll: 0, uTop: top, uCalm: 1, uSeed: 0 }); tubeArr(p, dry, lay, layC); if (!S.vertical) { const g = new Float32Array(4); M.shape.arms.slice(0, 2).forEach((a, i) => g.set([a.x0 - a.w - a.W + 0.6, a.x0 + a.w + a.W - 0.6], i * 2)); G.gl.uniform2fv(p.u("uGap[0]"), g); } strip(buf.tube);
    M.shape.arms.forEach((a, i) => { p = common(P.tube, { uLen: a.len, uDim: a.card == null ? 1 - hotS.amt * (hotS.i === a.step ? 0 : 0.58) : calm(a.card) * (1 + 0.0 * i), uAll: 1, uTop: -1e4, uCalm: 0.4, uSeed: 0.37 + i * 0.21 }); tubeArr(p, NODRY, NOLAY, NOCOL); G.gl.uniform2fv(p.u("uGap[0]"), NODRY); strip(buf.arms[i]); });
    const d = bubbles(); if (d.length) { p = common(P.bub, {}); gl.bindVertexArray(G.vb); gl.bindBuffer(gl.ARRAY_BUFFER, G.bubs); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, d.length / 4); }
    gl.bindVertexArray(G.vq);
    S.rings.forEach((r, i) => { if (r.hide) return; const [x, y] = M.shape.xy(r.s, 0), ry = r.r, rx = r.rx, px = 44 * S.unit + 6, py = 8 * S.unit + 6, V = S.vertical, on_ = i === hotS.i ? hotS.amt : 0; common(P.ring, { uRing: [x, y, rx, ry], uBox: V ? [x - ry - py, y - rx - px, 2 * (ry + py), 2 * (rx + px)] : [x - rx - px, y - ry - py, 2 * (rx + px), 2 * (ry + py)], uCol: C(r.color), uRk: [r.bw, Math.min(1, r.dry ? on_ * 0.5 : M.glow[i] + on_ * 0.6), 1 - hotS.amt * (i === hotS.i ? 0 : 0.7), there], uAx: [V ? 1 : 0, r.R, r.h, r.dry ? 0 : 1] }); quad(); });
    if (S.vertical && S.mouth) { const h = M.shape.half(S.top0), R = h + M.shape.wall(S.top0); common(P.mouth, { uM: [S.mid, S.oy + S.top0, R - 0.5, h], uM2: [0.17, S.oy + S.top0 + 6, S.mouth.dry ? 0 : smooth(0, 14, M.front), there * (1 - hotS.amt * (hotS.i === 0 ? 0 : 0.5))], uCol: C(S.mouth.color), uBox: [S.mid - R - 6, S.oy + S.top0 - R * 0.17 - 6, 2 * R + 12, R * 0.34 + 22] }); quad(); }
    M.shape.gauges.forEach((g, i) => { const f = M.fill[(S.vials || []).length + i], e = g.level > 0.995 && f > 0.99 ? 1e5 : 2 + (g.len - 3) * g.level * f - g.r * 0.42; p = common(P.tube, { uLen: g.len, uDim: calm(g.card), uAll: 1, uTop: -1e4, uCalm: 0, uSeed: 0.6 + i * 0.17, uFront: 1e7, uPulse: [0, 0], uSpeed: 16 }); tubeArr(p, new Float32Array([f > 0.002 ? e : -1e5, 1e6, 0, 0]), NOLAY, NOCOL); strip(buf.gauges[i]); });
    gl.bindVertexArray(G.vq);
    (S.vials || []).forEach((v, i) => { const a = M.shape.arms[v.arm], c = C(v.color), dy = v.at - (cards[v.card] ? 3 * cards[v.card].amt : 0), R = v.a + v.wall; common(P.vial, { uBox: [v.x - R - 22, dy, 2 * (R + 22), v.floor + v.base + 15], uV: [v.x, dy + v.port, dy + v.top, dy + v.floor], uL: [v.a, Math.max(0.0001, v.level * M.fill[i]), v.w, v.wall], uCol: c, uW: [a.tau, M.pour[i], M.live[i], calm(v.card)], uB: [v.base, there] }); quad(); });
    (S.ports || []).forEach((v, i) => { const r = v.w + S.wallAt(v.w) + 1.6, dy = v.y - (cards[v.card] ? 3 * cards[v.card].amt : 0); common(P.ring, { uRing: [v.x, dy, Math.max(1.6, r * 0.2), r], uBox: [v.x - r - 12, dy - 22, 2 * r + 24, 44], uCol: C(v.color), uRk: [1.35, M.portGlow[i], calm(v.card), there], uAx: [1, r - 1.6, v.w, 0.4] }); quad(); });
    // what a card shows over itself stays clear: its pencil while it is pointed at, and hover text that opens upwards
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    for (const h of S.holes || []) { const c = cards[h.card], q = h.always ? 1 : c ? c.amt : 0; if (q > 0.01) hole(h.x, h.y - (c ? 3 * c.amt : 0), h.w, h.h, 9, q, 4); }
    for (const k in cards) { const c = cards[k]; if (c.tip && c.amt > 0.01) hole(c.tip.x, c.tip.y, c.tip.w, c.tip.h, 12, c.amt, 15); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function hole(x, y, w, h, r, q, f) { common(G.P.hole, { uBox: [x - f - 3, y - f - 3, w + 2 * f + 6, h + 2 * f + 6], uR: [x + w / 2, y + h / 2, w / 2 + 1, h / 2 + 1], uQ: [r, q, f] }); G.gl.drawArrays(G.gl.TRIANGLE_STRIP, 0, 4); }

  // Bubbles travel in loose clusters through the first two parts, rise a little, gather under the upper wall and squeeze
  // through the necks. They keep clear of the percentages.
  const fresh = (g, spread) => { const u = Math.random; g.t = spread ? u() * M.endB : -20 - u() * 60; g.p = spread ? 0.35 - 1.05 * u() : 0.62 - 0.8 * u(); g.v = 0.9 + 0.18 * u(); g.list = Array.from({ length: 3 + ((u() * 3) | 0) }, () => ({ dt: (u() - 0.5) * 34, dp: (u() - 0.5) * 0.46, r: 1.5 + 3.5 * Math.pow(u(), 1.7), f: 0.6 + u(), o: u() * 6, a: 0.62 + 0.38 * u() })); };
  function bubbles() {
    const Q = M.shape, d = []; if (S.dry && S.dry.length && S.dry[0][0] < 0) return new Float32Array(0);
    for (const g of groups) for (const b of g.list) {
      const t = g.t + b.dt; if (t < 2 || t > M.endB || t > M.front - 8) continue; const s = Q.inv(t), h = Q.half(s); if (s < (S.top0 || 0) + 12) continue; const r = Math.min(b.r * (S.vertical ? 0.62 : 1), h * 0.17); if (r < 0.8) continue;
      let p = clamp(g.p + b.dp + Math.sin(clock * b.f + b.o) * 0.045, -0.84, 0.84), a = b.a; for (const c of S.pills || []) { const near = smooth(c.hw + 46 * S.unit, c.hw + 4, Math.abs(s - c.s)); if (near > 0) { const side = S.vertical ? (p < 0 ? -1 : 1) : -1; p = lerp(p, side * Math.max(Math.abs(p), Math.min(0.86, (c.hh + r + 3) / h)), near); const gap = Math.max(Math.abs(s - c.s) - c.hw, Math.abs(p * h) - c.hh); a *= smooth(r - 0.5, r + 2.5, gap); } }
      const lim = (h - r - 1) / h; p = clamp(p, -lim, lim); a *= smooth(2, 26, t) * smooth(M.endB, M.endB - 26, t) * smooth(0.8, 1.3, r) * (1 - hotS.amt * (s > hotS.a && s < hotS.b ? 0 : 0.6)); if (a < 0.02) continue; const [x, y] = Q.xy(s, p * h); d.push(x, y, r, a);
    }
    return new Float32Array(d);
  }

  const spring = (t) => { const x = t * 1.0; return x >= 1.6 ? 1 : 1 - Math.exp(-3.6 * x) * (Math.cos(3.9 * x) + (3.6 / 3.9) * Math.sin(3.9 * x)); };   // one small overshoot, then still
  function stepTo(dt, wall) {
    clock += dt; const Q = M.shape;
    if (!filled) {
      run += wall; const u = clamp((run - 0.35) / M.dur); M.front = run < 0.35 ? -40 : (0.30 * u + 0.70 * Math.pow(u, 1.5)) * (Q.last + 60) - 6;
      for (const m of S.marks || []) if (!M.reach[m.id] && M.front >= Q.tauAt(m.s) - 4 && run >= 0.35) { M.reach[m.id] = 1; onReach && onReach(m.id); }
      if (u >= 1 && M.fillT.every((t) => t > 1.6)) { filled = true; M.front = 1e7; nextBeat = clock + 0.9; M.fill.fill(1); }
    }
    M.fill.forEach((f, i) => { if (filled) return; const nv = (S.vials || []).length, v = i < nv ? S.vials[i] : null, arm = v ? Q.arms[v.arm] : Q.arms.find((a) => a.card === Q.gauges[i - nv].card), t = M.front - (arm ? arm.tau : Q.total * 0.5); if (t > 0) { M.pour[i] = Math.min(1, M.pour[i] + wall * 3.6); if (M.pour[i] >= 1 || !v) M.fillT[i] += wall; } M.fill[i] = spring(M.fillT[i]); });
    M.live.forEach((l, i) => { M.live[i] = lerp(l, 0.62 + (filled ? 0.30 * M.portGlow[i] : 0.38), 1 - Math.pow(0.05, dt)); });
    // a swell of light goes through from request to payment; whatever it passes answers. It waits while a step is pointed at.
    const V = Q.total / 4.4, pointed = hotS.want != null || hotS.amt > 0.25;
    if (filled && pointed) nextBeat += dt;
    if (filled) { const t = clock - nextBeat; if (t >= 0) { const c = t * V - 40; M.pulse = [c, 0.9]; if (c > Q.last + 160) { nextBeat = clock + 3; M.hit = {}; M.pulse = [-1e5, 0]; } else if (!pointed) S.rings.forEach((r, i) => { if (!M.hit[i] && !r.dry && c > Q.tauAt(r.s) - 14) { M.hit[i] = 1; !r.tail && onBeat && onBeat(i); } }); } }
    const amp = pointed ? 0 : M.pulse[1], k9 = Math.exp(-dt * 3.0);
    S.rings.forEach((r, i) => { const x = Q.tauAt(r.s) - (filled ? M.pulse[0] : M.front), g = (filled ? amp : r.dry ? 0 : 0.8) * (x > 0 ? Math.exp((-x * x) / 380) : filled ? Math.exp((-x * x) / 2600) : Math.exp((-x * x) / 900)); M.glow[i] = Math.max(M.glow[i] * k9, g); });
    (S.ports || []).forEach((v, i) => { const x = Q.arms[v.arm].tau - (filled ? M.pulse[0] : M.front); M.portGlow[i] = Math.max(M.portGlow[i] * k9, (filled ? amp : 0.8) * Math.exp((-x * x) / 900)); });
    for (const g of groups) { g.t += dt * SPEED * g.v; g.p += (-0.66 - g.p) * dt * 0.15; if (g.t > M.endB + 24) fresh(g); }
    const k = 1 - Math.pow(0.004, dt); if (hotS.want != null) { const i = hotS.want; hotS.i = i; hotS.card = S.fromOf[i]; const a = S.spans[i][0], b = S.spans[i][1]; if (hotS.amt < 0.04) { hotS.a = a; hotS.b = b; } hotS.a = lerp(hotS.a, a, k); hotS.b = lerp(hotS.b, b, k); hotS.amt = lerp(hotS.amt, 1, k); } else hotS.amt = hotS.amt < 0.004 ? 0 : lerp(hotS.amt, 0, k * 0.7);
    for (const c in cards) cards[c].amt = lerp(cards[c].amt, cards[c].want, 1 - Math.pow(0.0004, dt)); ptr.on = lerp(ptr.on, ptr.to, k); ptr.x = lerp(ptr.x, ptr.tx || 0, 1 - Math.pow(0.0001, dt)); ptr.y = lerp(ptr.y, ptr.ty || 0, 1 - Math.pow(0.0001, dt));
  }

  // Without a graphics chip: never queue a second picture behind the first, and if one costs too much, settle on a still.
  const ready = () => { if (!fence) return true; const gl = G.gl; if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(fence); fence = null; if (filled) cost.push(performance.now() - sent); return true; };
  const send = () => { if (!lite()) return; const gl = G.gl; fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); sent = performance.now(); gl.flush(); };
  function frame(now) {
    raf = 0; if (dead || !G || !S) return; const real = last ? (now - last) / 1000 : 0.016; last = now; tick++; acc += Math.min(real, 0.4);
    if (!hq && filled && !lite()) { slow += Math.min(0.1, real); if (++nslow >= 45) {
      const avg = slow / nslow; slow = nslow = 0;
      // a picture less than half the size that is not one bit faster near 30 a second: the display is held there (iPhone Low Power Mode), the glass is not slow
      if (!capped && gear === 2 && avg > 0.03 && avg < 0.0365 && Math.abs(avg - was) < 0.0012) { capped = true; gear = 0; fit(); }
      else if (avg > (capped ? 0.041 : 0.0215)) { was = avg; if (gear < 3) { gear++; fit(); } else if (avg > 0.05) { settle(); return; } }
    } }
    const due = lite() ? ready() && acc > (filled ? 0.2 : 0.05) : !hq && gear > 2 ? tick % 2 === 0 : true;
    if (due) { stepTo(Math.min(acc, 0.1), acc); acc = 0; if (lite() && filled && (cost.length > 2 && cost.slice(-3).reduce((a, b) => a + b) / 3 > 30)) { settle(); return; } draw(lite()); send(); }
    if (seen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function settle() { settled = true; fit(true); rest(); }
  // one still picture: the glass full, a calm moment of the flow, whatever is pointed at lit
  const rest = () => { if (!M) return; if (!filled) for (const m of S.marks || []) { M.reach[m.id] = 1; onReach && onReach(m.id); } filled = true; M.front = 1e7; M.fillT.fill(9); M.fill.fill(1); M.pour.fill(1); M.live.fill(0.62); M.glow.fill(0); M.portGlow.fill(0); M.pulse = [-1e5, 0]; hotS.amt = hotS.want != null ? 1 : 0; if (hotS.want != null) { [hotS.a, hotS.b] = S.spans[hotS.want]; hotS.i = hotS.want; hotS.card = S.fromOf[hotS.want]; } for (const c in cards) cards[c].amt = settled ? cards[c].want : 0; ptr.on = 0; draw(); };
  let asked = 0; const again = () => { if ((still || settled) && !asked) asked = requestAnimationFrame(() => { asked = 0; if (!dead && G && M) rest(); }); };
  const play = () => { if (dead || !G || !S) return; if (still || settled) { rest(); return; } if (seen && !document.hidden && !raf) { if (!started) { started = true; onStart && onStart(); } last = 0; slow = nslow = 0; raf = requestAnimationFrame(frame); } if ((!seen || document.hidden) && raf) { cancelAnimationFrame(raf); raf = 0; } };
  const io = new IntersectionObserver((e) => { const v = e[e.length - 1].isIntersecting; if (v === seen) return; seen = v; if (!still && !settled) play(); }, { rootMargin: "-40px 0px" }); io.observe(host); on(document, "visibilitychange", () => { if (!still && !settled) play(); });
  let box = null; const area = host.parentElement; on(area, "pointerenter", () => { box = host.getBoundingClientRect(); }); on(window, "scroll", () => { box = null; }, { passive: true, capture: true });
  on(area, "pointermove", (e) => { if (e.pointerType !== "mouse" || still || settled) return; if (!box) box = host.getBoundingClientRect(); ptr.tx = e.clientX - box.left; ptr.ty = e.clientY - box.top; if (ptr.on < 0.03) { ptr.x = ptr.tx; ptr.y = ptr.ty; } ptr.to = 1; }); on(area, "pointerleave", () => { ptr.to = 0; });

  const self = {
    set(scene) {
      if (dead) return; S = scene; if (!G) return; if (buf) { buf.tube.free(); buf.floor.free(); buf.arms.forEach((b) => b.free()); buf.gauges.forEach((b) => b.free()); }
      const Q = shape(S), nf = (S.vials || []).length + Q.gauges.length, np = (S.ports || []).length, keep = M; buf = { tube: G.strip(Q.tube), floor: G.strip(Q.floor), arms: Q.arms.map((a) => G.strip(a.data)), gauges: Q.gauges.map((a) => G.strip(a.data)) }; G.lut(...Q.lut);
      const z = (n, v = 0) => new Float32Array(n).fill(v), done = filled ? 1 : 0;
      M = { shape: Q, front: filled ? 1e7 : keep ? keep.front : -40, dur: 2.6, pulse: [-1e5, 0], hit: {}, reach: keep ? keep.reach : {}, glow: z(S.rings.length), fill: z(nf, done), fillT: z(nf, done * 9), pour: z(nf, done), live: z(nf, filled ? 0.62 : 1), portGlow: z(np), endB: Q.tauAt(Math.max(1, Math.min(S.bubblesTo || S.end, S.dry.length ? S.dry[0][0] + 10 * S.unit : 1e9))) };
      if (keep) for (const k of ["fill", "fillT", "pour"]) if (keep[k].length === nf) M[k].set(keep[k]); if (filled) nextBeat = Math.max(clock + 0.8, nextBeat);
      const want = S.vertical ? 5 : 9; groups.length = Math.min(groups.length, want); while (groups.length < want) { const g = {}; fresh(g, true); g.t = ((groups.length + 0.2 + 0.6 * Math.random()) / want) * M.endB; groups.push(g); }
      fit(settled); if (still || settled) rest(); else { if (filled || !seen) draw(lite()); play(); }
    },
    hot(i) { hotS.want = i; again(); }, card(i, v, tip) { const c = (cards[i] = cards[i] || { amt: 0, want: 0 }); c.want = v ? 1 : 0; if (tip !== undefined) c.tip = tip; again(); },
    // test only (living=hq): one exact moment
    seek(t, o = {}) { cancelAnimationFrame(raf); raf = 0; dead = false; if (o.enter == null) { rest(); clock = t; if (o.pulse != null) { M.pulse = [o.pulse, 0.9]; S.rings.forEach((r, i) => { const x = M.shape.tauAt(r.s) - o.pulse; M.glow[i] = 0.9 * (x > 0 ? Math.exp((-x * x) / 380) : Math.exp((-x * x) / 2600)); }); } draw(); } else { while (run < o.enter) stepTo(0.02, 0.02); draw(); } },
    debug: () => ({ gear, scale, soft: G && G.soft, settled, cost, w: S && S.w, h: S && S.H, filled, front: M && M.front }),
    destroy() { dead = true; cancelAnimationFrame(raf); cancelAnimationFrame(asked); io.disconnect(); off.forEach((f) => f()); if (window.__pmoGlass === self) delete window.__pmoGlass; if (G) { const x = G.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } if (cv) cv.remove(); G = S = M = null; },
  };
  if (hq) window.__pmoGlass = self;
  return self;
}
