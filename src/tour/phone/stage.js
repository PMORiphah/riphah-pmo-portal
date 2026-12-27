// The phone tour's stage: one WebGL2 canvas on which every card's picture is built from the same few objects (slabs, marks,
// tubes; see stageShaders.js) and lit by the same studio. A picture is a plain function that places its objects anew every
// frame, so all movement is worked out in one place and nothing is kept between frames.
//
// Space: 1 unit is an eighth of the picture's width; the floor is y = 0, the middle x = 0, and z comes towards the reader.
// A picture stays within 3.8 to each side and 7.8 high. Neighbouring cards stand beside each other in the same room, so a
// swipe moves the room past the reader and what is near moves further than what is far.
import { MARK_FS, MARK_VS, SLAB_FS, SLAB_VS, TUBE_FS, TUBE_VS } from "./stageShaders.js";

const FS = 32, FM = 28;                                   // numbers per slab, per mark
export const GLOW = 0, RING = 1, TICK = 2, SHADOW = 3, BAR = 4, DOOR = 5, BEAM = 6, PULSE = 7, SPARK = 8, RAIN = 9, WATER = 10, DISC = 11, PIC = 12, SMILE = 13, CROSS = 14, HEART = 15;
const NONE = {}, WHITE = [1, 1, 1], tint = (c) => [c[0] + (1 - c[0]) * .55, c[1] + (1 - c[1]) * .55, c[2] + (1 - c[2]) * .55];

// one mesh for every slab: a rounded outline (a corner = A steps) turned over a rounded edge (B steps each way); small slabs use a lighter one
function slabMesh(sizes) {
  const v = [], idx = [], use = [];
  for (const [A, B] of sizes) {
    const base = v.length / 7, from = idx.length, ring = [], n = 4 * (A + 1);
    for (let side = 1; side >= -1; side -= 2) for (let b = 0; b <= B; b++) ring.push([side > 0 ? Math.PI / 2 * (1 - b / B) : -Math.PI / 2 * (b / B), side]);
    for (const [b, side] of ring) for (let c = 0; c < 4; c++) for (let i = 0; i <= A; i++) { const t = Math.PI / 2 * (i / A), a = c % 2 ? Math.PI / 2 - t : t; v.push(c === 0 || c === 3 ? 1 : -1, c < 2 ? 1 : -1, Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), side); }
    for (let r = 0; r < ring.length - 1; r++) for (let i = 0; i < n; i++) { const a = base + r * n + i, b = base + r * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
    const cap = v.length / 7, last = base + (ring.length - 1) * n; v.push(0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, -1, -1);
    for (let i = 0; i < n; i++) idx.push(cap, base + i, base + (i + 1) % n, cap + 1, last + (i + 1) % n, last + i);
    use.push([idx.length - from, from * 2]); }
  return { v: new Float32Array(v), i: new Uint16Array(idx), use };
}

const mul = (a, b, o) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// a smooth path through points, as a round tube
function tubeMesh(pts, r, { steps = 10, sides = 9, taper } = NONE) {
  const P = []; const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < steps; k++) { const t = k / steps, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    P.push([0, 1, 2].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  P.push(at(pts.length - 1).slice());
  const n = P.length, v = new Float32Array(n * (sides + 1) * 7), idx = new Uint16Array((n - 1) * sides * 6); let len = 0, o = 0, N = null;
  for (let i = 0; i < n; i++) {
    if (i) len += Math.hypot(...sub(P[i], P[i - 1]));
    const T = unit(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])); if (!N) N = unit(cross(T, Math.abs(T[2]) < .9 ? [0, 0, 1] : [0, 1, 0]));
    const d = dot(N, T); N = unit([N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d]); const Bn = cross(T, N), rad = r * (taper ? taper(i / (n - 1)) : 1);
    for (let s = 0; s <= sides; s++) { const a = s / sides * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), nx = N[0] * c + Bn[0] * q, ny = N[1] * c + Bn[1] * q, nz = N[2] * c + Bn[2] * q;
      v[o++] = P[i][0] + nx * rad; v[o++] = P[i][1] + ny * rad; v[o++] = P[i][2] + nz * rad; v[o++] = nx; v[o++] = ny; v[o++] = nz; v[o++] = len; } }
  o = 0; for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) { const a = i * (sides + 1) + s, b = a + sides + 1; idx[o++] = a; idx[o++] = b; idx[o++] = a + 1; idx[o++] = a + 1; idx[o++] = b; idx[o++] = b + 1; }
  return { v, idx, len, line: P };
}

// a profile of [radius, height] points turned round the upright axis (wide: stretched sideways)
function latheMesh(prof, sides = 44, wide = 1) {
  const n = prof.length, v = new Float32Array(n * (sides + 1) * 7), idx = new Uint16Array((n - 1) * sides * 6); let o = 0, len = 0;
  for (let i = 0; i < n; i++) { const [r, y] = prof[i], a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)]; if (i) len += Math.hypot(r - a[0], y - a[1]); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nr = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
    for (let s = 0; s <= sides; s++) { const q = s / sides * Math.PI * 2, c = Math.cos(q), d = Math.sin(q); v.set([c * r * wide, y, d * r, c * nr, ny, d * nr, len], o); o += 7; } }
  o = 0; for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) { const a = i * (sides + 1) + s, b = a + sides + 1; idx.set([a, b, a + 1, a + 1, b, b + 1], o); o += 6; }
  return { v, idx, len };
}
export const along = (line, u) => { const x = Math.max(0, Math.min(.99999, u)) * (line.length - 1), i = Math.floor(x), f = x - i, a = line[i], b = line[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };

// The painter a picture gets. Everything it places is in the picture's own space; push / pop nest groups.
class Painter {
  constructor(meshes) { this.sl = new Float32Array(FS * 460); this.mk = new Float32Array(FM * 620); this.meshes = meshes; this.at = new Float32Array(12); this.stack = []; this.reset(); }
  reset() { this.ns = 0; this.nm = 0; this.stack.length = 0; this.at.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); this.floor = []; this.layers = []; this.layer(); }
  layer() { this.cur = { slabs: [], under: [], over: [], tubes: [] }; this.layers.push(this.cur); }
  mat(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { // the present group, then: turn left or right, tip, roll
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), a = this.at;
    const m = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx], o = this.tmp || (this.tmp = new Float32Array(12));
    for (let r = 0; r < 3; r++) { const i = r * 4; for (let c = 0; c < 3; c++) o[i + c] = (a[i] * m[c] + a[i + 1] * m[3 + c] + a[i + 2] * m[6 + c]) * s; o[i + 3] = a[i] * x + a[i + 1] * y + a[i + 2] * z + a[i + 3]; }
    return o; }
  push(x = 0, y = 0, z = 0, o = NONE) { const m = this.mat(x, y, z, o.rx, o.ry, o.rz, o.s ?? 1); this.stack.push(this.at.slice()); this.at.set(m); }
  pop() { this.at.set(this.stack.pop()); }
  // w, h, d: full size · R: corner radius · r: how round the edge is · m: material · c, e: colour, edge colour · a: opacity · g: own light · pic, pa: picture on its face · dim
  slab(x, y, z, w, h, d, o = NONE) {
    if (o.a === 0 || w <= 0 || h <= 0 || d <= 0 || this.ns >= 460) return; const m = this.mat(x, y, z, o.rx, o.ry, o.rz, o.s ?? 1), i = this.ns++ * FS, q = this.sl, hw = w / 2, hh = h / 2, hd = d / 2, c = o.c || WHITE, e = o.e || tint(c), uv = o.pic, R = Math.min(o.R ?? .16, hw, hh);
    q.set(m, i); q[i + 12] = hw; q[i + 13] = hh; q[i + 14] = hd; q[i + 15] = R; q[i + 16] = Math.min(o.r ?? .05, hd, R); q[i + 17] = o.m || 0; q[i + 18] = o.a ?? 1; q[i + 19] = o.g || 0;
    q[i + 20] = c[0]; q[i + 21] = c[1]; q[i + 22] = c[2]; q[i + 23] = o.dim ?? 1; q[i + 24] = e[0]; q[i + 25] = e[1]; q[i + 26] = e[2]; q[i + 27] = uv ? o.pa ?? 1 : 0;
    if (uv) { q[i + 28] = uv[0]; q[i + 29] = uv[1]; q[i + 30] = uv[2]; q[i + 31] = uv[3]; }
    const s = Math.hypot(m[0], m[4], m[8]), solid = (o.a === undefined || o.a >= 1) && (o.m > 0 && o.m !== 4);
    this.cur.slabs.push({ z: m[11] + (o.sort || 0), i, fine: R * s > .3 || q[i + 16] * s > .16 ? 0 : 1, solid, high: m[7] - (hw + hh + hd) * s * .6 > 2.6 }); }
  ball(x, y, z, r, o = NONE) { this.slab(x, y, z, r * 2, r * 2, r * 2, { m: 4, ...o, R: r, r }); }
  // an upright round column standing on y
  post(x, y, z, r, h, o = NONE) { this.slab(x, y + h / 2, z, r * 2, r * 2, h, { ...o, R: r, r: o.r ?? .05, rx: Math.PI / 2 }); }
  // kind, place, full size · face: "cam" turns to the reader, "floor" lies down · v, k: the kind's own numbers · q: four more · add: light only, no body · low: behind the slabs of this layer
  mark(kind, x, y, z, w, h, o = NONE) {
    if (o.a === 0 || this.nm >= 620) return; const i = this.nm++ * FM, q = this.mk, c = o.c || WHITE, c2 = o.c2 || c, f = o.face; let m;
    if (f === "floor") m = this.mat(x, y, z, -Math.PI / 2, 0, o.rz); else m = this.mat(x, y, z, o.rx, o.ry, o.rz, o.s ?? 1);
    q[i] = m[3]; q[i + 1] = m[7]; q[i + 2] = m[11]; q[i + 3] = kind;
    if (f === "cam") { const s = Math.hypot(this.at[0], this.at[4], this.at[8]) * (o.s ?? 1), a = o.rz || 0, u = Math.cos(a) * s, n = Math.sin(a) * s; q[i + 4] = u * w / 2; q[i + 5] = n * w / 2; q[i + 6] = 0; q[i + 8] = -n * h / 2; q[i + 9] = u * h / 2; q[i + 10] = 0; }
    else { q[i + 4] = m[0] * w / 2; q[i + 5] = m[4] * w / 2; q[i + 6] = m[8] * w / 2; q[i + 8] = m[1] * h / 2; q[i + 9] = m[5] * h / 2; q[i + 10] = m[9] * h / 2; }
    q[i + 7] = o.k ?? 0; q[i + 11] = o.v ?? 1; q[i + 12] = c[0]; q[i + 13] = c[1]; q[i + 14] = c[2]; q[i + 15] = o.a ?? 1; q[i + 16] = c2[0]; q[i + 17] = c2[1]; q[i + 18] = c2[2]; q[i + 19] = o.a2 ?? 0;
    const p = o.q || (kind === SHADOW ? [w / 2, h / 2, o.blur ?? .3, o.R ?? .2] : kind === BAR || kind === DOOR ? [w / 2, h / 2, 0, 0] : [1, .06, 0, 0]); for (let j = 0; j < 4; j++) q[i + 20 + j] = p[j];
    q[i + 24] = o.add ? 1 : 0; q[i + 25] = q[i + 26] = q[i + 27] = 0;
    (o.ground ? this.floor : o.low ? this.cur.under : this.cur.over).push(i); }
  glow(x, y, z, r, c, a, o = NONE) { this.mark(GLOW, x, y, z, r * 2, (o.h ?? r) * 2, { c, a, face: "cam", low: true, add: true, ...o }); }
  // a soft shadow on the floor under something w wide and d deep; the higher it hangs, the softer and lighter
  shade(x, z, w, d, a = 1, up = 0, R) { const b = .22 + up * .22; this.mark(SHADOW, x, .012, z, w + b * 5, d + b * 5, { face: "floor", ground: true, c: this.ink, a: a * this.shadeA / (1 + up * .5), blur: b, R: R ?? Math.min(w, d) / 2 }); }
  pool(x, z, r, c, a, o = NONE) { this.mark(GLOW, x, .02, z, r * 2, r * 1.7, { face: "floor", ground: true, c, a, add: true, ...o }); }
  // a tube is built once per key (or every frame with live) and may be drawn part of the way: cut [from, to]
  tube(key, pts, r, o = NONE) { const mesh = this.meshes(key, o.live, () => tubeMesh(typeof pts === "function" ? pts() : pts, r, o)); this.cur.tubes.push({ mesh, m: this.at.slice(), o }); return mesh; }
  // something turned on a lathe, standing on the present group's floor; two: seen from inside as well (vessels)
  turned(key, prof, o = NONE) { this.push(o.x || 0, o.y || 0, o.z || 0, o); this.cur.tubes.push({ mesh: this.meshes(key, o.live, () => latheMesh(typeof prof === "function" ? prof() : prof, o.sides, o.wide)), m: this.at.slice(), o: { late: true, ...o } }); this.pop(); }
}

export function createStage(canvas, look, { onLost } = NONE) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info"), soft = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
  let dead = false; const kill = (e) => { e.preventDefault(); dead = true; onLost?.(); }; canvas.addEventListener("webglcontextlost", kill);
  const program = (vs, fs) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return { p, sh, u: {} }; };
  const P = { slab: program(SLAB_VS, SLAB_FS), mark: program(MARK_VS, MARK_FS), tube: program(TUBE_VS, TUBE_FS) };
  for (const k in P) { const { p, sh } = P[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) { console.warn("tour stage", k, sh.map((s) => gl.getShaderInfoLog(s)).join("\n"), gl.getProgramInfoLog(p)); return null; }
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); P[k].u[a.name] = gl.getUniformLocation(p, a.name); } }

  const buf = (t, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); if (data) gl.bufferData(t, data, use || gl.STATIC_DRAW); return b; };
  const mesh = slabMesh([[11, 6], [4, 2]]), vaoS = gl.createVertexArray(), vaoM = gl.createVertexArray(), slabB = gl.createBuffer(), markB = gl.createBuffer();
  gl.bindVertexArray(vaoS); buf(gl.ARRAY_BUFFER, mesh.v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); buf(gl.ELEMENT_ARRAY_BUFFER, mesh.i);
  for (let i = 2; i < 10; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(vaoM); buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
  for (let i = 1; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);

  // tubes and turned things, kept by key
  const kept = new Map();
  const meshes = (key, live, make) => { let t = kept.get(key); if (t && !live) return t; const m = make();
    if (!t) { t = { vao: gl.createVertexArray(), v: gl.createBuffer(), i: gl.createBuffer() }; kept.set(key, t); gl.bindVertexArray(t.vao); gl.bindBuffer(gl.ARRAY_BUFFER, t.v); [3, 3, 1].reduce((off, n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 28, off); return off + n * 4; }, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.i); } else { gl.bindVertexArray(t.vao); gl.bindBuffer(gl.ARRAY_BUFFER, t.v); }
    gl.bufferData(gl.ARRAY_BUFFER, m.v, live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.bindVertexArray(null); t.n = m.idx.length; t.len = m.len; t.line = m.line; return t; };

  // a picture's own small images (words, icons, little pages): drawn once on a canvas, kept as one texture
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic"), blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  function sheet(paint, W = 1024, H = 1024) {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), uv = {}; let x = 4, y = 4, row = 0;
    paint((key, w, h, draw) => { if (x + w + 4 > W) { x = 4; y += row + 6; row = 0; } if (y + h > H) { console.warn("tour stage: no room for", key); return; } g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore(); uv[key] = [(x + .5) / W, (y + .5) / H, (w - 1) / W, (h - 1) / H]; uv[key].wide = w / h; x += w + 6; row = Math.max(row, h); });
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); c.width = c.height = 0; return { t, uv, drop: () => gl.deleteTexture(t) };
  }

  const S = new Painter(meshes); S.ink = look.shadow; S.shadeA = look.shadeA;
  let css = [0, 0], melt = .13, H = 9.6, lookY = 3.5; const VP = new Float32Array(16), eye = [0, 0, 0], NS = 1200, NM = 1500, sorted = new Float32Array(FS * NS), marksOut = new Float32Array(FM * NM), DIST = 21;
  // the frame: 8.05 wide and 10 high always fit below the top bar (inset, CSS pixels), whatever the shape of the screen
  function size(w, h, scale, inset = 0) { css = [w, h]; const W = Math.max(2, Math.round(w * scale)), K = Math.max(2, Math.round(h * scale)); if (canvas.width !== W || canvas.height !== K) { canvas.width = W; canvas.height = K; } const u = Math.min(w / 8.05, (h - inset) / 10); H = h / u; lookY = H / 2 - 1.6 - ((h - inset) / u - 10) * .30; melt = Math.min(.13, (H / 2 - lookY - .6) / H); }
  // near: 0 the usual place, 1 right before the doorway (the end of the tour walks through it)
  function camera(sx, sy, near) {
    const d = DIST - near * 17.5, ly = lookY + (3.1 - lookY) * near; eye[0] = sx; eye[1] = ly + 3.1 * (1 - near) + sy; eye[2] = d; const f = unit(sub([0, ly, 0], eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), n = 1.5, fa = 60, t = n * (H / 2) / DIST, asp = css[0] / css[1];
    const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]; mul([n / (t * asp), 0, 0, 0, 0, n / t, 0, 0, 0, 0, -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0], V, VP); }
  const L = look.light;
  function common(pr, clock, near) { gl.useProgram(pr.p); const u = pr.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uSky, L.sky); gl.uniform3fv(u.uHor, L.horizon); gl.uniform3fv(u.uGnd, L.ground); gl.uniform3fv(u.uKey, L.key); gl.uniform3fv(u.uRim, L.rim);
    gl.uniform2f(u.uFade, near ? -1 : 0, near ? -.5 : canvas.height * melt); u.clock = clock; if (u.uTex) gl.uniform1i(u.uTex, 0); }
  function place(pr, d, mirror) { const wob = mirror && look.ripple ? Math.sin(pr.u.clock * 1.3) * .01 : 0; gl.uniform4f(pr.u.uPlace, d.x + wob, 1, 0, mirror ? -1 : 1); gl.uniform4f(pr.u.uLook, look.dark ? 1 : 0, L.gloss, mirror ? look.mirror : 0, pr.u.clock); }
  const pointers = (b, stride, first, n, base) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < n; i++) gl.vertexAttribPointer(first + i, 4, gl.FLOAT, false, stride * 4, base * stride * 4 + i * 16); };

  const mir = look.mirror > 0;
  const usePipe = (l, d, m, late) => { for (const t of l.tubes) { const o = t.o; if (!!o.late !== late || o.a === 0) continue; const u = P.tube.u, c = o.c || WHITE, e = o.e || tint(c), cut = o.cut || [0, 1], run = o.run || [0, 1, 0], a = t.m, clear = o.m >= 6 && o.m < 7; gl.useProgram(P.tube.p); place(P.tube, d, m); gl.uniformMatrix4fv(u.uM, false, [a[0], a[4], a[8], 0, a[1], a[5], a[9], 0, a[2], a[6], a[10], 0, a[3], a[7], a[11], 1]);
    gl.uniform4f(u.uC, c[0], c[1], c[2], o.a ?? 1); gl.uniform4f(u.uE, e[0], e[1], e[2], o.m ?? 1); gl.uniform4f(u.uT, t.mesh.len, run[0], run[1], run[2]); gl.uniform2f(u.uCut, cut[0], cut[1]); gl.bindVertexArray(t.mesh.vao); if (clear) gl.depthMask(false);
    if (o.two) { gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, t.mesh.n, gl.UNSIGNED_SHORT, 0); gl.cullFace(gl.BACK); } gl.drawElements(gl.TRIANGLES, t.mesh.n, gl.UNSIGNED_SHORT, 0); if (clear) gl.depthMask(true); } };
  const useSlabs = (list, d, m) => { if (!list.length) return; gl.useProgram(P.slab.p); place(P.slab, d, m); gl.bindVertexArray(vaoS); for (const [fine, from, k] of list) { pointers(slabB, FS, 2, 8, from); gl.drawElementsInstanced(gl.TRIANGLES, mesh.use[fine][0], gl.UNSIGNED_SHORT, mesh.use[fine][1], k); } };
  const useMarks = ([from, k], d, m) => { if (!k) return; gl.useProgram(P.mark.p); place(P.mark, d, m); gl.bindVertexArray(vaoM); pointers(markB, FM, 1, 7, from); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k); gl.depthMask(true); gl.enable(gl.CULL_FACE); };

  // list: what stands in the room this frame, each { x, sheet, paint(S) }
  function render(list, clock, { sway = [0, 0], near = 0 } = NONE) {
    if (dead || gl.isContextLost() || !css[0]) return false;
    camera(sway[0], sway[1], near); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE);
    for (const k in P) common(P[k], clock, near);
    let n = 0, m = 0; const put = (arr) => { const from = m; for (const i of arr) if (m < NM) marksOut.set(S.mk.subarray(i, i + FM), m++ * FM); return [from, m - from]; };
    // solid things first, then glass from far to near, so it lies over what is behind it; the floor's mirror leaves out what hangs high
    const runs = (slabs, low) => { const r = []; let last; for (const s of slabs) { if (low && s.high || n >= NS) continue; sorted.set(S.sl.subarray(s.i, s.i + FS), n * FS); if (last && last[0] === s.fine) last[2]++; else r.push(last = [s.fine, n, 1]); n++; } return r; };
    const room = list.map((d) => { S.reset(); d.paint(S); return { d, floor: put(S.floor), parts: S.layers.map((l) => { l.slabs.sort((a, b) => b.solid - a.solid || (a.solid ? a.fine - b.fine : a.z - b.z)); return { l, slabs: runs(l.slabs), low: mir ? runs(l.slabs, true) : [], under: put(l.under), over: put(l.over) }; }) }; });
    if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, slabB); gl.bufferData(gl.ARRAY_BUFFER, sorted.subarray(0, n * FS), gl.DYNAMIC_DRAW); }
    if (m) { gl.bindBuffer(gl.ARRAY_BUFFER, markB); gl.bufferData(gl.ARRAY_BUFFER, marksOut.subarray(0, m * FM), gl.DYNAMIC_DRAW); }
    gl.activeTexture(gl.TEXTURE0); const use = (d) => gl.bindTexture(gl.TEXTURE_2D, d.sheet?.t || blank);
    if (mir) { gl.frontFace(gl.CW); for (const { d, parts } of room) { use(d); for (const r of parts) { usePipe(r.l, d, true, false); useSlabs(r.low, d, true); usePipe(r.l, d, true, true); useMarks(r.over, d, true); } } gl.frontFace(gl.CCW); gl.clear(gl.DEPTH_BUFFER_BIT); }
    for (const { d, floor } of room) { use(d); useMarks(floor, d, false); }
    for (const { d, parts } of room) { use(d); for (const r of parts) { useMarks(r.under, d, false); usePipe(r.l, d, false, false); useSlabs(r.slabs, d, false); usePipe(r.l, d, false, true); useMarks(r.over, d, false); } }
    gl.bindVertexArray(null); return true;
  }
  function destroy() { canvas.removeEventListener("webglcontextlost", kill); dead = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  return { soft, size, render, sheet, destroy, frame: () => ({ w: H * css[0] / css[1], h: H, low: lookY - H / 2 }) };
}
