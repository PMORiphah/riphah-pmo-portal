/* Monsoon: the night road outside the window (rendered in Blender) and the rain on the glass in front of it.
   One picture for the whole theme: the dashboard header, the page headers, the sidebar and the budget river.
   Plate = monsoon-road.webp (1760 x 330 css units, vanishing point at 720, horizon at 150).
   The upper half paints a still (layout or crop, drawScene, drops); `road` below makes it live: lamps that breathe, light
   running over the wet asphalt, a car now and then, fine rain, drops that land, slide and dry.
   Everything that takes time to make (night, still, road) is a generator: `slices` runs it a few milliseconds at a time beside
   the page. */
const PLATE = { w: 1760, h: 330, vx: 720, hy: 150, lamp: 841 };
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/* runs a generator in small pieces between frames; returns a function that calls it off */
function slices(gen, done, now = false) {
  let off = false; const ms = now ? 14 : 6, soon = (f) => !now && typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 60 }) : setTimeout(f, now ? 0 : 12);      // now = somebody is looking at an empty pane
  const step = () => { if (off) return; const a = performance.now(); let r; try { do r = gen.next(); while (!r.done && performance.now() - a < ms); } catch (e) { console.warn('monsoon:', e); r = { done: true, value: null }; } if (off) return; if (r.done) done(r.value); else soon(step); };
  soon(step); return () => { off = true; };
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
/* neighbouring lines of text joined into blocks: this also covers the gauges and bars, which are not text */
function blocks(W, rects) { const B = []; for (const r of [...rects].sort((a, b) => a[0] - b[0])) { const l = B[B.length - 1]; if (l && r[0] - l[2] < Math.min(W * .055, 90)) { l[1] = Math.min(l[1], r[1]); l[2] = Math.max(l[2], r[2]); l[3] = Math.max(l[3], r[3]); } else B.push([...r]); } return B; }
/* where the open middle is, and where the street goes in it */
function layout(W, H, rects, phone) {
  if (phone) return { a: 0, b: W, vx: W * .47, hy: 110, s: .86, tight: false };
  const iv = [...rects.map(r => [r[0], r[2]]), [W, W]].sort((p, q) => p[0] - q[0]); let end = iv[0][1], g = [0, 0];
  for (const [x0, x1] of iv) { if (x0 - end > g[1] - g[0] && (x0 + end) / 2 < W * .75) g = [end, x0]; end = Math.max(end, x1); }
  if (g[1] - g[0] < 40) g = [W * .35, W * .70];
  const tight = g[1] - g[0] < 260, hy = H * .635, k = .94, mid = (g[0] + g[1]) / 2, vx = tight ? mid - (841 - PLATE.vx) * k + Math.min(14, (g[1] - g[0]) * .1) : mid;      // a narrow gap shows one row of lamps, the near one whole
  return { a: g[0], b: g[1], vx, hy, tight, s: Math.max(k, vx / PLATE.vx, (W - vx) / (PLATE.w - PLATE.vx), hy / PLATE.hy) };
}
/* another part of the same road for another page: the plate's point `px` stands at x on the horizon hy; the words live left of `a` in calm midnight, the drops of `seed` below nothing deeper than `low` */
function crop(W, H, { px, x, hy, s, a = 0, low, seed = 41 }) { return { a, b: W, vx: x - (px - PLATE.vx) * s, hy, s, tight: false, corner: true, low, seed }; }
/* street lamps on the plate, near to far: x, y, distance in metres; and the lights at the side of the road: x, half width */
const LAMPS = [[542, 33, 66], [841, 53, 79], [600, 71, 98], [806, 81, 111], [631, 92, 132], [787, 97, 145], [654, 104, 169], [780, 108, 182], [677, 113, 207], [699, 119, 248], [788, 120, 261], [745, 127, 336], [812, 128, 349], [793, 132, 433], [847, 133, 446]];
const SIDE = [[42, 32], [131, 14], [260, 20], [338, 17], [371, 12], [966, 11], [1072, 13], [1200, 36], [1348, 14], [1474, 18], [1587, 18], [1690, 16]];
/* a light that would stand behind words goes out altogether, with its post and its reflection: half a lamp looks like dirt.
   Returns { lit: what stays lit, as a mask over the plate, out: the lamps that are out } or null when everything stays */
function hush(o, L) {
  if (o.phone) return null; const k = 4, { W } = o, words = !L.corner ? blocks(W, o.rects).map((b) => [b[0] < 60 ? 0 : b[0], 0, b[2], b[3]]) : o.rects, out = []; let m = null, x;
  const wipe = (cx, cy, rx, ry, y1) => { if (!m) { m = mk(PLATE.w / k, PLATE.h / k); x = m.getContext('2d'); x.fillRect(0, 0, m.width, m.height); x.globalCompositeOperation = 'destination-out'; } x.save(); x.beginPath(); x.rect(0, 0, m.width, y1 / k); x.clip(); x.setTransform(rx / k, 0, 0, ry / k, cx / k, cy / k); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [t, a] of [[0, 1], [.62, 1], [.72, .85], [.84, .4], [.93, .1], [1, 0]]) g.addColorStop(t, `rgba(0,0,0,${a})`); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  const X = (a) => L.vx + (a - PLATE.vx) * L.s, Y = (b) => L.hy + (b - PLATE.hy) * L.s, hit = (a, b, c, d) => words.some((r) => c > r[0] && a < r[2] && d > r[1] && b < r[3]);
  if (L.corner) for (const [a, r] of SIDE) { const u = X(a), e = (r + 6) * L.s; if (u > -e && u < W + e && (u < L.a + e || hit(u - e, Y(152), u + e, Y(290)))) wipe(a, 226, (r + 6) / .62, 190, PLATE.h); }
  for (const l of LAMPS) { const [a, b, d] = l, u = X(a), v = Y(b), e = (4 + 700 / d) * L.s; if (u < -30 || u > W + 30 || !(hit(u - e, v - e, u + e, v + e) || L.corner && u < L.a - 34 || v > -26 && v < 11)) continue; const z = 66 / d, side = a < PLATE.vx ? -1 : 1; out.push(l); wipe(a, b, (12 + 50 * z) / .62, (12 + 50 * z) / .62, 150); wipe(a + side * 38 * z, 150 - 10 * z, (3 + 8 * z) / .62, 150 * z, 150); }
  if (out.length) { x.globalCompositeOperation = 'source-over'; for (const l of LAMPS) if (!out.includes(l)) { const [a, b, d] = l, r = (13 + 2600 / d) / k; x.setTransform(1, 0, 0, 1, a / k, b / k); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#000'); g.addColorStop(.35, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); } }      // its neighbours keep their own glow
  return m && { lit: m, out };
}
/* a post is painted out: each line of the picture runs on from one side of it to the other */
function smear(y, x0, x1, y0, y1) { const c = y.canvas, k = c.width / PLATE.w, h = Math.round((y1 - y0) * k), t = mk(2, h), z = t.getContext('2d'); [x0, x1].forEach((v, i) => z.drawImage(c, Math.round(v * k), Math.round(y0 * k), 1, h, i, 0, 1, h)); y.setTransform(1, 0, 0, 1, 0, 0); y.imageSmoothingEnabled = true; y.drawImage(t, .5, 0, 1, h, Math.round(x0 * k), Math.round(y0 * k), Math.round((x1 - x0) * k), h); }
/* the street with those lights out */
function dimmed(o, { lit, out }) {
  const { img, off } = o, a = mk(img.width, img.height), y = a.getContext('2d'), b = mk(off.width, off.height), z = b.getContext('2d'), box = ([p, q, d]) => { const n = 66 / d, s = p < PLATE.vx ? -1 : 1, u = p + s * (44 * n + 5), v = p - s * (6 + 8 * n); return [Math.min(u, v), Math.max(u, v), Math.max(0, q - 26 * n), 150 + 68 * n, p + s * 38 * n, 3 + 7 * n]; };
  y.drawImage(img, 0, 0); z.drawImage(off, 0, 0); for (const l of out) { const [u, v, t, e, p, r] = box(l); smear(y, p - r, p + r, 146, e); smear(z, u, v, t, e); }
  y.globalCompositeOperation = 'destination-in'; y.imageSmoothingQuality = 'high'; y.drawImage(lit, 0, 0, a.width, a.height); y.globalCompositeOperation = 'destination-over'; y.drawImage(b, 0, 0, a.width, a.height); return a;
}
const NIGHT = '6,14,38', CALM = '9,21,52';
/* a soft shape without a blur filter: painted tiny and blown up */
function soft(W, H, k, R, px, py, col = '5,12,34') { const m = mk(W / k, H / k + 1), c = m.getContext('2d'); c.fillStyle = `rgb(${col})`; c.beginPath(); for (const r of R) c.rect((r[0] - px) / k, (r[1] - py) / k, (r[2] - r[0] + px * 2) / k, (r[3] - r[1] + py * 2) / k); c.fill(); return m; }
function drawScene(x, o, L) { /* the street, softly out of focus */
  const { W, H, q, img, rects, phone } = o; x.save(); x.scale(q, q); x.imageSmoothingQuality = 'high';
  const ink = L.corner ? CALM : NIGHT; x.fillStyle = `rgb(${ink})`; x.fillRect(0, 0, W, H);
  const X0 = L.vx - PLATE.vx * L.s, Y0 = L.hy - PLATE.hy * L.s, X1 = X0 + PLATE.w * L.s, Y1 = Y0 + PLATE.h * L.s, f = img.width / PLATE.w;
  if (Y0 > 0) x.drawImage(img, 0, 0, img.width, 2 * f, X0, 0, X1 - X0, Y0 + 1);      // more sky than the plate has: its top row goes on
  const less = o.off && (o.hush || hush(o, L)), city = less ? dimmed(o, less) : img;
  x.drawImage(city, X0, Y0, X1 - X0, Y1 - Y0); if (less) city.width = 0;
  /* where the picture ends inside the pane it sinks into the night */
  const sink = (x0, y0, x1, y1, a = 1) => { const g = x.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(${ink},${(a * (1 - ss(0, 1, i / 6))).toFixed(3)})`); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  if (X0 > 0) sink(X0, 0, X0 + Math.min(420, W * .3), 0); if (X1 < W) sink(X1, 0, X1 - 200, 0); if (!phone && Y1 < H) sink(0, Y1, 0, Y1 - 60 * L.s); if (L.corner && Y0 > 4) sink(0, Y0 * .5, 0, Y0 + 70 * L.s, .92); if (L.corner && L.a) sink(L.a * .55, 0, L.a + W * .08, 0, .90); if (L.low) sink(0, L.low[1], 0, L.low[0], L.low[2]);
  /* quiet under the words: soft shade made by blowing a tiny mask up (works in every browser) */
  const shade = (R, k, px, py, al) => { const m = soft(W, H, k, R, px, py, L.corner ? CALM : undefined); x.globalAlpha = al; x.drawImage(m, 0, 0, W, m.height * k); x.globalAlpha = 1; };
  if (phone) shade(rects, 20, 14, 8, .62);
  else if (L.corner) shade(rects, 20, 12, 6, .74);
  else { const B = blocks(W, rects).map(b => [b[0] < 60 ? -80 : b[0], -40, b[2] > W - 90 ? W + 80 : b[2], b[3] - 4]), t = L.tight; shade(B, t ? 34 : 30, 6, 0, t ? .80 : .30); shade(rects, 18, 8, 4, t ? .40 : .30); }
  if (phone) { const y0 = L.hy + 2, y1 = L.hy + (PLATE.h - PLATE.hy) * L.s - 6, g = x.createLinearGradient(0, y0, 0, y1); for (let i = 0; i <= 8; i++) { const t = i / 8; g.addColorStop(t, `rgba(6,14,38,${ss(0, .82, t).toFixed(3)})`); } x.fillStyle = g; x.fillRect(0, y0, W, H - y0); }
  const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(4,9,26,.35)'); v.addColorStop(.3, 'rgba(4,9,26,0)'); v.addColorStop(.9, 'rgba(4,9,26,0)'); v.addColorStop(1, 'rgba(4,9,26,.28)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  x.restore();
}
/* fine grain: hides 8-bit steps in the dark blue */
function grain(x, w, h, a) { const n = 128, c = mk(n, n), y = c.getContext('2d'), d = y.createImageData(n, n), R = rng(9); for (let i = 0; i < n * n; i++) { const v = R() + R() - 1; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v > 0 ? 255 : 0; d.data[i * 4 + 3] = Math.abs(v) * 255 * a; } y.putImageData(d, 0, 0); x.fillStyle = x.createPattern(c, 'repeat'); x.fillRect(0, 0, w, h); }

/* a drop is two or three blobs grown together, so no two outlines are alike */
const shape = (R, x, y, r, kind) => { const a = R() * 6.28, b = [[x, y, r * .90, 1 + .14 * R()]]; if (r > 2) b.push([x + Math.cos(a) * r * .44, y + Math.abs(Math.sin(a)) * r * .5, r * (.50 + .20 * R()), 1.05]); if (r > 5 && R() < .7) { const c = a + 2 + R() * 1.8; b.push([x + Math.cos(c) * r * .52, y + Math.sin(c) * r * .42, r * (.34 + .22 * R()), 1]); } return { x, y, r, blobs: b, kind, zoom: .80 + R() * .5, jit: R() - .5 }; };
/* the glass: [{x, y, r, blobs:[[x,y,r,sy]], gain, kind}] in css px. kind: hero | drop | bead | head | trail */
function placeDrops(o, L) {
  const { W, H, rects, phone } = o, R = rng(L.seed || 41), out = [], G = L.b - L.a, B = phone ? [] : blocks(W, rects);
  const free = (x, y, r, pad) => rects.every(t => x + r + pad < t[0] || x - r - pad > t[2] || y + r + pad < t[1] || y - r - pad > t[3]) && out.every(d => Math.hypot(d.x - x, d.y - y) > (d.r + r) * 1.2 + 2);
  const inBlock = (x, y, r) => B.some(t => x + r > t[0] - 4 && x - r < t[2] + 4 && y + r > 8 && y - r < t[3] + 2);
  const make = (x, y, r, kind) => kind === 'hero' ? { x, y, r, kind, zoom: 1.08, jit: .06, blobs: [[x, y, r * .92, 1.06], [x + r * .16, y + r * .26, r * .66, 1.02], [x - r * .30, y + r * .10, r * .50, 1]] } : shape(R, x, y, r, kind);
  /* one drop has run down the glass; its track broke up into beads */
  const run = (x, y1, r) => { const P = R() * 6, at = y => x + 1.9 * Math.sin(y / 23 + P) * Math.min(1, (y1 - y) / 30); out.push({ x, y: y1, r, kind: 'head', zoom: .9, jit: 0, blobs: [[x, y1, r * .92, 1.16], [at(y1 - r), y1 - r * .98, r * .56, 1.2], [at(y1 - r * 1.8), y1 - r * 1.72, r * .30, 1.5]] });
    let y = y1 - r * 2.5; while (y > 2) { const f = y / y1, s = (.65 + R() * .95) * (.6 + .5 * f), len = 1.4 + R() * 2.4 * f; if (R() < .45 + .5 * f) { const b = []; for (let k = 0; k <= len; k++) b.push([at(y - k * s), y - k * s, s * (1 - .12 * k), 1.3]); out.push({ x: at(y), y, r: s, kind: 'trail', a: clamp(f * 1.25, .12, .85), zoom: 1, jit: 0, blobs: b }); } y -= s * (2.4 + len) + 1.5 + R() * 7; } };
  if (L.corner) { const deep = L.low ? L.low[0] - 14 : H; for (let i = 0; i < 9; i++) { const x = L.a + G * (.06 + .88 * R()), y = deep * (.34 + .36 * R()); if (rects.every(t => x + 24 < t[0] || x - 24 > t[2] || y + 14 < t[1])) { run(x, y, 4.6 + 2 * R()); break; } }
    for (let i = 0, n = G < 170 ? 2 : 0, N = G < 170 ? 5 : 6; i < 40 && n < N; i++) { const x = L.a + G * R(), y = deep * (.08 + .84 * R()), r = [13, 8.5, 6.5, 5.5, 4.5, 4][n] * (L.low ? .8 : 1); if (free(x, y, r, 22) && !(y > L.hy - 60 * L.s && Math.abs(x - L.vx - 40 * L.s) < 130 * L.s && r > 5)) { out.push(make(x, y, r, n ? 'drop' : 'hero')); n++; } } }
  else if (L.tight) run(L.a + G * .30, H * .59, 6); else if (phone) run(W * .80, 66, 6); else run(L.a + G * .232, H * .455, 7.2);
  const big = L.corner ? [] : L.tight ? [[.60, .83, 11], [.243, .87, 7], [.875, .82, 8.5], [.74, .90, 5], [.06, .84, 5.5]] : phone ? [[.17, 40, 10.5], [.60, 20, 4.8], [.33, 84, 4]] : [[.805, .41, 17], [.045, .33, 10.5], [.115, .81, 8.5], [.965, .83, 8], [.37, .30, 5.2], [.60, .20, 5.5]];
  for (const [u, v, r] of big) { const x = phone || L.tight ? u * W : L.a + u * G, y = phone ? v : v * H; if (free(x, y, r, 3)) out.push(make(x, y, r, r > 14 ? 'hero' : 'drop')); }
  if (!phone && !L.corner) for (const [u, v, r] of [[.735, .86, 6.8], [.905, .88, 5.2], [.175, .86, 5.6], [.985, .30, 6.4]]) { const x = u * W, y = v * H; if (free(x, y, r, 4)) out.push(make(x, y, r, 'drop')); }
  const n = phone ? 26 : Math.round(W / 26); let tries = 0, c = 0;
  while (c < n && tries++ < n * 20) { const x = !phone && R() < (L.tight ? .1 : .5) ? L.a + R() * G : R() * W, y = R() * (phone ? 150 : H), r = 1 + Math.pow(R(), 3) * 3.6; if (free(x, y, r, 12) && !(r > 1.2 && inBlock(x, y, r))) { out.push(make(x, y, r, 'bead')); c++; } }
  return out;
}
/* what a drop looks at: the street, shrunk to what so small a lens can resolve */
const VIEW = { w: 1100, h: 300, cx: 560 };
function lensSource(o, k) { const f = o.img.width / PLATE.w; let a = mk(VIEW.w, VIEW.h), y = a.getContext('2d'); y.drawImage(o.img, (PLATE.vx - VIEW.cx) * f, 0, VIEW.w * f, VIEW.h * f, 0, 0, VIEW.w, VIEW.h); const w = Math.round(VIEW.w / k), h = Math.round(VIEW.h / k);
  while (a.width > w * 2) { const b = mk(a.width / 2, a.height / 2), z = b.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(a, 0, 0, b.width, b.height); a = b; } const c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, w, h); return { d: x.getImageData(0, 0, w, h).data, w, h, k }; }
function look(S, X, Y, out) { const x = clamp(X / S.k - .5, 0, S.w - 1.001), y = clamp(Y / S.k - .5, 0, S.h - 1.001), i = x | 0, j = y | 0, fx = x - i, fy = y - j, a = (j * S.w + i) * 4, b = a + S.w * 4; for (let c = 0; c < 3; c++) out[c] = (S.d[a + c] * (1 - fx) + S.d[a + 4 + c] * fx) * (1 - fy) + (S.d[b + c] * (1 - fx) + S.d[b + 4 + c] * fx) * fy; }
/* one drop as its own little picture {c, x, y} (device px): a height field whose slope bends the view, upside down */
function dropSprite(d, o, L, S) {
  const { q } = o, SS = d.r * q > 9 ? 2 : 3, U = SS * q; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, r, e = 1] of d.blobs) { x0 = Math.min(x0, x - r * 1.5); x1 = Math.max(x1, x + r * 1.5); y0 = Math.min(y0, y - r * 1.5 * e); y1 = Math.max(y1, y + r * 1.5 * e); }
  const X0 = Math.floor(x0 * q) - 1, Y0 = Math.floor(y0 * q) - 1, w = Math.ceil(x1 * q) - X0 + 2, h = Math.ceil(y1 * q) - Y0 + 2, gw = w * SS + 2, gh = h * SS + 2, F = new Float32Array(gw * gh);
  for (const [bx, by, br, e = 1] of d.blobs) { const cx = (bx * U) - X0 * SS + .5, cy = (by * U) - Y0 * SS + .5, rx = br * U * 1.5, ry = rx * e; for (let j = Math.max(0, Math.floor(cy - ry)); j < Math.min(gh, cy + ry + 1); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i < Math.min(gw, cx + rx + 1); i++) { const a = (i - cx) / rx, b = (j - cy) / ry, t = 1 - a * a - b * b; if (t > 0) F[j * gw + i] += t * t * t; } }
  const T = .1715, c = mk(w, h), cc = c.getContext('2d'), I = cc.createImageData(w, h), D = I.data, col = [0, 0, 0], src = d.r > 9 ? S[0] : d.r > 4 ? S[1] : S[2];
  const off = clamp((d.x - L.vx) / L.s * .34, -150, 110) + d.jit * 70, span = 250 * d.zoom, big = clamp((d.r * q - 2) / 5, 0, 1), th = d.blobs.length > 3 ? 1 : 0;
  const m0 = d.r * 1.12, midY = d.y + (d.kind === 'head' ? -d.r * .1 : d.r * .06);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let r = 0, g = 0, b = 0, A = 0;
    for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) { const k = (j * SS + v + 1) * gw + i * SS + u + 1, f = F[k]; if (f <= 0) continue; const gx = (F[k + 1] - F[k - 1]) / 2, gy = (F[k + gw] - F[k - gw]) / 2, gl = Math.hypot(gx, gy) || 1e-6, cov = clamp((f - T) / gl + .5, 0, 1); if (!cov) continue;
      const rho = Math.sqrt(1 - clamp((f - T) / (1 - T), 0, 1)), nx = -gx / gl * rho, ny = -gy / gl * rho; /* rho: 0 on the crown, 1 at the edge */
      let px = ((X0 * SS + i * SS + u + .5) / U - d.x) / m0, py = ((Y0 * SS + j * SS + v + .5) / U - midY) / m0; px = px * .6 + nx * rho * .4; py = py * .6 + ny * rho * .4; const rr = Math.min(1, Math.hypot(px, py)), m = .60 + .75 * rr * rr;
      look(src, VIEW.cx + off - px * m * span, 146 - py * m * (py < 0 ? 84 : 118) + d.jit * 16, col);
      const l0 = col[0] * .3 + col[1] * .55 + col[2] * .15, g0 = (col[0] + col[1] + col[2]) / 765; for (let n = 0; n < 3; n++) col[n] = Math.max(0, l0 + (col[n] - l0) * 1.6); { const cool = ss(.55, 1.1, (col[2] + 1) / (col[0] + 1)); col[0] *= 1 - .34 * cool; col[1] = Math.max(col[1], col[1] * (1 - cool) + cool * (col[0] * .5 + col[2] * .52)); }
      const edge = 1 - ss(.74, 1, rho) * (.55 + .30 * big), up = .62 + 2.3 * g0, low = ss(.62, .90, rho) * (1 - ss(.93, 1, rho)) * ss(.2, .95, ny), sky = .13 * Math.max(0, py) * (1 - .4 * rr * rr);
      const hx = nx + .42, hy = ny + .50, sp = Math.exp(-(hx * hx + hy * hy) / (.012 + .03 / (d.r * q))) * (th ? .35 : .55 + .35 * big);
      r += (col[0] * up * edge + 26 * sky + 190 * low * .45 + 235 * sp) * cov; g += (col[1] * up * edge + 70 * sky + 140 * low * .45 + 240 * sp) * cov; b += (col[2] * up * edge + 150 * sky + 96 * low * .45 + 255 * sp) * cov; A += cov; }
    if (A) { const k = (j * w + i) * 4; D[k] = Math.min(255, r / A); D[k + 1] = Math.min(255, g / A); D[k + 2] = Math.min(255, b / A); D[k + 3] = 255 * A / (SS * SS); } }
  cc.putImageData(I, 0, 0); return { c, x: X0, y: Y0, a: d.a ?? (d.r < 2.2 ? .8 : 1), d };
}
const LENS = new WeakMap(), lenses = (img) => { if (!LENS.has(img)) LENS.set(img, [lensSource({ img }, 6), lensSource({ img }, 11), lensSource({ img }, 24)]); return LENS.get(img); };

/* ── the living half ─────────────────────────────────────────────────────────────────────────────────────────────────── */
let dark = null;
/* the plate taken apart, once: `off` = the same street with every light out, `lit` = its light alone, `wet` = the light that lies on the road (no kerbs, no lines), `dim` = night in the same places */
function* night(img) {
  if (dark) return dark; const w = 1320, h = 248, k = w / PLATE.w, c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
  const A = x.getImageData(0, 0, w, h), p = A.data, B = x.createImageData(w, h), C = x.createImageData(w, h), D = x.createImageData(w, h), E = x.createImageData(w, h), sky = new Float32Array(h * 3), H = new Uint32Array(256);
  for (let j = 0; j < h; j++) for (let n = 0; n < 3; n++) { H.fill(0); for (let i = 0; i < w; i += 2) H[p[(j * w + i) * 4 + n]]++; let t = 0, v = 0; while ((t += H[v]) < w * .22) v++; sky[j * 3 + n] = v; if (n === 2 && j % 24 === 0) yield; }
  for (let j = 0; j < h; j++) { if (j % 12 === 0) yield; const a = Math.max(0, j - 4), b = Math.min(h - 1, j + 4), top = [0, 0, 0], v = j / k - PLATE.hy; for (let m = a; m <= b; m++) for (let n = 0; n < 3; n++) top[n] += sky[m * 3 + n] / (b - a + 1);
    for (let i = 0; i < w; i++) { const e = (j * w + i) * 4; let l = 0; const cold = Math.min(p[e + 2], top[2] * 1.05 + 1); for (let n = 0; n < 3; n++) { const o = Math.min(p[e + n], top[n] * 1.05 + 1, cold * [.36, .54, 1][n]); B.data[e + n] = o; l = Math.max(l, C.data[e + n] = p[e + n] - o); } B.data[e + 3] = C.data[e + 3] = D.data[e + 3] = 255;
      if (v > 2) { const u = (i / k - PLATE.vx) / v, kerb = Math.max(1 - ss(.30, .42, Math.abs(u - 2.55)), 1 - ss(.34, .46, Math.abs(u + 3.05))), g = ss(16, 80, l) * (1 - .5 * ss(110, 225, l)) * (1 - kerb) * ss(2, 10, v); for (let n = 0; n < 3; n++) D.data[e + n] = C.data[e + n] * g * [1, .72, .44][n]; E.data[e] = 7; E.data[e + 1] = 14; E.data[e + 2] = 34; E.data[e + 3] = 255 * g; } } }
  const put = (I) => { const o = mk(w, h); o.getContext('2d').putImageData(I, 0, 0); return o; };
  return dark = { off: put(B), lit: put(C), wet: put(D), dim: put(E) };
}
/* ripples in perspective: broken dashes, finer towards the horizon, twice as wide as the road so they can drift */
const RIP = new Map();
function* ripples(w, h, seed) { const key = `${w} ${h} ${seed}`; if (RIP.has(key)) return RIP.get(key); const c = mk(w * 2, h), x = c.getContext('2d'), I = x.createImageData(c.width, h), rows = [], R = rng(seed); for (let i = 0; i < 90; i++) { const n = Math.max(6, Math.round(w / (5 + i * .55))); rows.push([n, Array.from({ length: n }, R)]); }
  const at = ([n, v], u) => { const a = (u % 1) * n, i = a | 0, f = a - i; return v[i] + (v[(i + 1) % n] - v[i]) * f * f * (3 - 2 * f); };
  for (let j = 0; j < h; j++) { if (j % 16 === 0) yield; const r = Math.log(1 + j / 5) * 13, i = r | 0, f = r - i, g = f * f * (3 - 2 * f); for (let a = 0; a < c.width; a++) { const u = a / w; I.data[(j * c.width + a) * 4 + 3] = 255 * ss(.30, .74, at(rows[i], u) * (1 - g) + at(rows[i + 1], u) * g); } }
  x.putImageData(I, 0, 0); for (const k of [...RIP.keys()].slice(0, -3)) RIP.delete(k); RIP.set(key, c); return c; }
/* where a car is (the real camera): d metres away in a lane. Neither comes nearer than 45 m: beyond that its picture would be larger than it was made */
const carAt = (d, z, lane) => { const c = .00043 * Math.max(0, d - 130) ** 2 - 1; return [PLATE.vx + 1100 * (c + lane) / d, PLATE.hy + 1100 * (4 - z) / d]; };
const LEND = .28, BACK = .48;      // how much light the wet road lends its ripples, and how much they give back at most
const NEAR = 42, FAR = 430, CARS = [{ z: .85, d: (t) => NEAR * Math.pow(FAR / NEAR, t), lane: (d) => -3.6 - 4.2 * (ss(65, 94, d) - ss(104, 160, d)) }, { z: .70, d: (t) => NEAR * Math.pow(FAR / NEAR, 1 - t), lane: (d) => 7.6 - 3.8 * ss(140, 225, d) }];

const wipeAll = (...list) => { for (const c of list) if (c) c.width = c.height = 0; };      // Safari frees canvas memory late: hand it back at once
/* the still picture of one pane: scene and grain */
const picture = (o, L, img = o.img) => { const c = mk(o.W * o.q, o.H * o.q), y = c.getContext('2d'); drawScene(y, { ...o, img }, L); grain(y, c.width, c.height, .012); return c; };

/* the road in one pane. o = { W, H, q, img, rects (words), keep (everything the drops stay off), phone, cars: [tail, head] sprites (may still be empty), band (css px that move) }
   frame(x, t, dt, { wipes, all }) paints it on x (device px). arrive = the lamps come on one after the other. prev = the same pane before: its drops stay where they still may. */
function* road(o, L, { arrive = false, fade = .6, prev = null } = {}) {
  const { W, H, q, img, phone } = o, N = yield* night(img), keep = o.keep || o.rects, band = Math.min(H, o.band || H), w = Math.round(W * q), hb = Math.round(band * q);
  o = { ...o, off: N.off }; o.hush = hush(o, L); yield;
  const base = picture(o, L); yield; const off = arrive ? picture(o, L, N.off) : null, X = (px) => L.vx + (px - PLATE.vx) * L.s, Y = (py) => L.hy + (py - PLATE.hy) * L.s, PX = X(0), PY = Y(0), PW = PLATE.w * L.s, PH = PLATE.h * L.s; yield;

  /* the wet strip: everything that moves on it is gathered here, dimmed where words are, then added to the picture as light */
  const y0 = Math.max(0, L.hy - 22 * L.s), y1 = Math.min(band, Y(PLATE.h)), sh = Math.max(4, y1 - y0), fq = .35 + .2 * q, fx = mk(W * fq, sh * fq), f = fx.getContext('2d'), wet = mk(W * fq, sh * fq), open = mk(W * fq, sh * fq);
  { const y = wet.getContext('2d'); y.scale(fq, fq); y.drawImage(N.wet, PX, PY - y0, PW, PH); if (o.hush) { y.globalCompositeOperation = 'destination-in'; y.drawImage(o.hush.lit, PX, PY - y0, PW, PH); }
    const z = open.getContext('2d'); z.scale(fq, fq); let g = z.createLinearGradient(0, 0, 0, sh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(Math.min(.5, 12 / sh), '#000'); if (phone || L.low) { const a = L.low ? L.low[0] - y0 : L.hy + 4 - y0, b = L.low ? L.low[1] - y0 : y1 - y0; for (let i = 0; i <= 5; i++) g.addColorStop(clamp((a + (b - a) * i / 5) / sh, 0, 1), `rgba(0,0,0,${1 - ss(0, .8, i / 5)})`); } z.fillStyle = g; z.fillRect(0, 0, W, sh);
    z.globalCompositeOperation = 'destination-out'; const m = soft(W, H, 12, o.rects, 8, 5); z.globalAlpha = .92; z.drawImage(m, 0, -y0, W, m.height * 12); z.drawImage(m, 0, -y0, W, m.height * 12); }
  yield; const rw = Math.ceil(W / 2), rh = Math.ceil(sh / 1.5), RA = yield* ripples(rw, rh, 5), RB = yield* ripples(rw, rh, 23);

  /* the road lends the ripples part of its light and gets it back from them: it moves, but it never burns brighter than the picture */
  { const y = base.getContext('2d'); f.save(); f.scale(fq, fq); f.drawImage(N.dim, PX, PY - y0, PW, PH); f.restore(); f.globalCompositeOperation = 'destination-in'; f.drawImage(open, 0, 0); f.globalCompositeOperation = 'source-over'; y.setTransform(q, 0, 0, q, 0, 0); y.globalAlpha = LEND; y.drawImage(fx, 0, y0, W, sh); }
  yield;

  /* one soft patch of its own light for every lamp, and one for its reflection (warmed, so that brighter means more amber, not yellow) */
  const R = rng(77), patch = (cx, cy, rx, ry) => { const c = mk(rx * 2 * fq, ry * 2 * fq), y = c.getContext('2d'); y.scale(fq, fq); y.fillStyle = 'rgb(255,188,118)'; y.fillRect(0, 0, rx * 2, ry * 2); y.globalCompositeOperation = 'multiply'; y.drawImage(N.lit, PX - cx + rx, PY - cy + ry, PW, PH); y.globalCompositeOperation = 'destination-in'; y.scale(rx, ry); const g = y.createRadialGradient(1, 1, 0, 1, 1, 1); g.addColorStop(0, '#000'); g.addColorStop(.45, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(0, 0, 2, 2); return { c, x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 }; };
  const lamps = LAMPS.filter((l) => !(o.hush && o.hush.out.includes(l))).filter(([a, b]) => X(a) > -20 && X(a) < W + 20 && Y(b) > -20).map(([a, b, d]) => { const r = (7 + 3300 / d) * L.s, x = X(a), y = Y(b), hid = o.rects.some((t) => x > t[0] - 10 && x < t[2] + 10 && y > t[1] - 10 && y < t[3] + 10); return { x, y, d, w: .45 + .75 * R(), p: R() * 6.28, on: patch(x, y, r, r), under: patch(x, Y(215), 26 * L.s, 62 * L.s), k: hid ? 0 : 1 }; });
  yield;

  /* fine rain, near and far; it is only seen where a lamp stands behind it */
  const ra = Math.max(0, L.a - 30), rb = Math.min(W, L.b + 30), rainH = Math.max(8, Math.min(band, L.hy + 14)), rq = .5 + .25 * q, rain = mk((rb - ra) * rq, rainH * rq), rx = rain.getContext('2d'), seen = mk(rb - ra, rainH);
  { const y = seen.getContext('2d'); y.translate(-ra, 0); for (const l of lamps) { const r = (26 + 6500 / l.d) * L.s, g = y.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); g.addColorStop(0, `rgba(0,0,0,${.75 - l.d / 900})`); g.addColorStop(.4, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(l.x - r, l.y - r, 2 * r, 2 * r); } y.fillStyle = 'rgba(0,0,0,.10)'; y.fillRect(ra, 0, rb - ra, rainH); y.globalCompositeOperation = 'destination-out'; const m = soft(W, H, 12, o.rects, 10, 6); for (let i = 0; i < 3; i++) y.drawImage(m, 0, 0, W, m.height * 12); }
  const falls = [[170, 230, 26, 11, .8, .62, 560, -40], [120, 170, 44, 6, .6, .42, 330, -22]].map(([a, b, n, len, lw, al, v, slant]) => { const c = mk(a * rq, b * rq), y = c.getContext('2d'), k = slant / v; y.scale(c.width / a, c.height / b); y.lineCap = 'round'; y.lineWidth = lw; for (let i = 0; i < n; i++) { const sx = R() * a, sy = R() * b, l = len * (.7 + .6 * R()), b0 = al * (.5 + .5 * R()); for (const dx of [-a, 0, a]) for (const dy of [-b, 0, b]) { const p = y.createLinearGradient(0, sy + dy, 0, sy + dy + l); p.addColorStop(0, 'rgba(255,232,200,0)'); p.addColorStop(1, `rgba(255,232,200,${b0})`); y.strokeStyle = p; y.beginPath(); y.moveTo(sx + dx, sy + dy); y.lineTo(sx + dx + k * l, sy + dy + l); y.stroke(); } } return { p: rx.createPattern(c, 'repeat'), b, a, v, slant }; });
  yield;

  /* the glass keeps its own picture: a drop that lands is baked into it, a drop that slides takes the others with it. `all` = where they are */
  const S = lenses(img), g = mk(w, hb), gx = g.getContext('2d'), sprite = (d) => dropSprite(d, o, L, S), all = [], coming = [], todo = [];
  const bake = (s) => { gx.globalAlpha = s.a; gx.drawImage(s.c, s.x, s.y); gx.globalAlpha = 1; all.push(s.d); }, clear = (x, ya, yb, r) => keep.every((t) => x + r < t[0] || x - r > t[2] || yb + r < t[1] || ya - r > t[3]);
  { let D = placeDrops({ ...o, rects: keep, H: phone ? H : band }, L); if (prev) { const old = prev.filter((d) => clear(d.x, d.y, d.y, d.r + 2) && d.y + d.r < band); if (old.length > Math.max(prev.length, D.length) * .6) D = old; } for (const d of D) coming.push(d); if (!fade && !arrive) for (const d of D) { yield; bake(sprite(d)); } }
  const full = coming.length + 8, late = !all.length, glare = [X(728), X(826)];      // the brightest part of the road: a drop there is only a dark speck
  const rub = (x, y, r) => { gx.globalCompositeOperation = 'destination-out'; gx.beginPath(); gx.arc(x * q, y * q, r * q, 0, 6.3); gx.fill(); gx.globalCompositeOperation = 'source-over'; };
  const lowest = Math.min(band, L.low ? L.low[0] : band, phone ? y1 - 30 : band);
  let gathered = false, beads = null, run = null, land = null, nextRun = 0, nextLand = 0, car = null, nextCar = 0, turn = 0, born = 0, tmp = null, was = 0, beat = 0;

  /* the lights of the street come on, far to near */
  const strike = (e, i, n) => { const a = e - .28 - (n - 1 - i) * .072; return a < 0 ? 0 : a < .05 ? .55 : a < .11 ? .2 : ss(.10, .42, a) * .8 + .2; };
  const arriving = (x, e) => { x.drawImage(off, 0, 0, w, hb, 0, 0, w, hb); const k = 6, m = arriving.m || (arriving.m = mk(W / k, H / k)), y = m.getContext('2d'); y.setTransform(1 / k, 0, 0, 1 / k, 0, 0); y.clearRect(0, 0, W + k, H + k);
    lamps.forEach((l, i) => { const a = strike(e, i, lamps.length); if (!a) return; for (const [cy, rx, ry, b] of [[l.y, (26 + 5200 / l.d) * L.s, (26 + 5200 / l.d) * L.s, 1], [Y(232), 46 * L.s, 105 * L.s, .8]]) { y.save(); y.translate(l.x, cy); y.scale(rx, ry); const p = y.createRadialGradient(0, 0, 0, 0, 0, 1); p.addColorStop(0, `rgba(0,0,0,${a * b})`); p.addColorStop(.4, `rgba(0,0,0,${a * b * .7})`); p.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = p; y.fillRect(-1, -1, 2, 2); y.restore(); } });
    y.fillStyle = `rgba(0,0,0,${ss(.75, 1.6, e)})`; y.fillRect(0, 0, W + k, H + k);
    tmp = tmp || mk(w, hb); const z = tmp.getContext('2d'); z.globalCompositeOperation = 'copy'; z.drawImage(base, 0, 0); z.globalCompositeOperation = 'destination-in'; z.imageSmoothingQuality = 'high'; z.drawImage(m, 0, 0, W / k, band / k, 0, 0, w, hb); x.drawImage(tmp, 0, 0); };

  const lights = (x, t, k) => {      // k = strength (0 while the picture fades in)
    x.globalCompositeOperation = 'lighter'; x.setTransform(q, 0, 0, q, 0, 0);
    for (const l of lamps) if (l.k) { x.globalAlpha = k * .24 * (.5 + .5 * Math.sin(t * l.w + l.p)); x.drawImage(l.on.c, l.on.x, l.on.y, l.on.w, l.on.h); }
    /* light on the water: two drifting sheets of ripples let it through where they meet (slow: every second frame is enough) */
    if (beat++ % 2 === 0) {
      f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.globalCompositeOperation = 'copy'; f.drawImage(wet, 0, 0); f.globalCompositeOperation = 'destination-in';
      const F = (m, v) => { const u = ((t * v) % rw + rw) % rw; f.drawImage(m, u, 0, rw, rh, 0, 0, fx.width, fx.height); }; F(RA, 7); F(RB, -9);
      f.globalCompositeOperation = 'lighter'; f.setTransform(fq, 0, 0, fq, 0, -y0 * fq);
      for (const l of lamps) { f.globalAlpha = .08 * (.5 + .5 * Math.sin(t * l.w + l.p - .5)); f.drawImage(l.under.c, l.under.x, l.under.y, l.under.w, l.under.h); }
      f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.globalCompositeOperation = 'destination-in'; f.drawImage(open, 0, 0);
    }
    x.globalAlpha = k * BACK; x.drawImage(fx, 0, y0, W, sh);
    /* the car stands on the wet road: it hides the light behind it, then shows its own */
    if (car) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = k * car.a; x.drawImage(o.cars[car.i], ...car.box); x.globalCompositeOperation = 'lighter'; }
    /* rain */
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'copy'; falls.forEach((r) => { const dy = Math.round((t * r.v) % r.b * rq), dx = Math.round((t * r.slant) % r.a * rq); rx.setTransform(1, 0, 0, 1, dx, dy); rx.fillStyle = r.p; rx.fillRect(-dx, -dy, rain.width, rain.height); rx.globalCompositeOperation = 'lighter'; });
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'destination-in'; rx.drawImage(seen, 0, 0, rain.width, rain.height);
    x.globalAlpha = k * .8; x.drawImage(rain, ra, 0, rb - ra, rainH);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  };

  /* a car dims before it reaches a word */
  const near = (cx, cy, r) => { let k = 1; for (const t of o.rects) k = Math.min(k, ss(r * .3, r + 14, Math.max(t[0] - cx, cx - t[2], t[1] - cy - r * .6, cy - r * .3 - t[3]))); return k; };
  /* only the open glass and the wet strip move; the sky behind the words is painted once */
  const moving = (x) => { x.beginPath(); x.rect(Math.floor(ra * q), 0, Math.ceil((rb - ra) * q), hb); x.rect(0, Math.floor(y0 * q), w, hb - Math.floor(y0 * q)); x.clip(); };
  const slide = (x, t, dt) => {
    if (!run && t > nextRun) { nextRun = t + 5 + 6 * R(); if (all.length > 20) for (let i = 0; i < 14 && !run; i++) { const d = all[R() * all.length | 0]; if (d.r < 2.3 || d.r > 11 || d.y > L.hy - 10 || d.y > lowest * .6 || d.x < ra + 12 || d.x > rb - 12 || d.x > glare[0] && d.x < glare[1]) continue; const end = R() < .45 && lowest === band ? band + 14 : d.y + (lowest - 16 - d.y) * (.45 + .45 * R()); if (end - d.y < 40 || !clear(d.x, d.y, end, 6) || all.some((b) => b.r > 8 && b !== d && Math.abs(b.x - d.x) < b.r * 2.5 && b.y > d.y - b.r * 2.5 && b.y < end + b.r * 2.5)) continue;
      const r = clamp(d.r * 1.08 + .5, 3.2, 7), h = { x: d.x, y: d.y, r, kind: 'head', zoom: .9, jit: 0, blobs: [[d.x, d.y, r * .92, 1.16], [d.x, d.y - r * .98, r * .56, 1.2], [d.x, d.y - r * 1.72, r * .30, 1.5]] }; run = { s: sprite(d), h: sprite(h), d: h, x: d.x, y: d.y, y0: d.y, end, v: 0, p: R() * 9, wait: t + 1.1, drop: 0 }; all.splice(all.indexOf(d), 1); rub(run.x, run.y, d.r * 1.35); } }
    if (!run) return; const r = run.d.r;
    if (t < run.wait) { const e = 1 + .10 * (1 - (run.wait - t) / 1.1), s = run.s; x.save(); x.translate(run.x * q, run.y * q); x.scale(1 + (e - 1) * .5, e); x.drawImage(s.c, s.x - run.x * q, s.y - run.y * q); x.restore(); return; }      // it grows heavy
    run.v = clamp(run.v + (Math.sin(run.y * .06 + run.p) > -.35 ? 95 : -150) * dt, 14, 118); const py = run.y; run.y += run.v * dt;
    const cx = run.x + 1.6 * Math.sin(run.y / 23 + run.p) - 1.6 * Math.sin(run.y0 / 23 + run.p); for (let y = py; y <= run.y; y += 2) rub(cx, y, r * .9);
    for (let i = all.length - 1; i >= 0; i--) { const d = all[i]; if (Math.abs(d.x - cx) < d.r + r * .8 && Math.abs(d.y - run.y) < d.r + r) { rub(d.x, d.y, d.r * 1.35); all.splice(i, 1); } }
    if ((run.drop -= run.y - py) < 0) { run.drop = 7 + 15 * R(); beads = beads || [.8, 1.1, 1.5, 1.2].map((k) => sprite({ ...shape(R, 0, 0, k, 'trail'), a: .75 })); const b = beads[R() * 4 | 0]; gx.globalAlpha = .8; gx.drawImage(b.c, Math.round(cx * q) + b.x, Math.round((run.y - r * 2.6) * q) + b.y); gx.globalAlpha = 1; }
    if (run.y > run.end) { if (run.end < band) { const a = Math.round((cx - run.x) * q), b = Math.round((run.y - run.y0) * q), h = run.d; bake({ ...run.h, x: run.h.x + a, y: run.h.y + b, d: { ...h, x: h.x + a / q, y: h.y + b / q, blobs: h.blobs.map(([m, n, ...z]) => [m + a / q, n + b / q, ...z]) } }); } run = null; }
    else x.drawImage(run.h.c, run.h.x + (cx - run.x) * q, run.h.y + (run.y - run.y0) * q);
  };
  const landing = (x, t) => {
    if (!land && t > nextLand) { nextLand = t + 1.4 + 2.4 * R(); if (all.length < full) for (let i = 0; i < 9 && !land; i++) { const rr = 1.6 + 3.2 * R() * R(), a = ra + R() * (rb - ra), b = 8 + R() * (lowest - 16); if (a < 8 || a > W - 8 || b > L.hy && a > glare[0] && a < glare[1] || !clear(a, b, b, rr + 7) || all.some((s) => Math.hypot(s.x - a, s.y - b) < (s.r + rr) * 1.25 + 2)) continue; land = { s: sprite(shape(R, a, b, rr, 'bead')), x: a, y: b, r: rr, t }; } }
    if (!land) return; const e = (t - land.t) / .42, s = land.s; if (e >= 1) { bake(s); x.globalAlpha = s.a; x.drawImage(s.c, s.x, s.y); x.globalAlpha = 1; land = null; return; }
    x.save(); x.translate(land.x * q, land.y * q); x.strokeStyle = `rgba(214,230,255,${.42 * (1 - e) ** 2})`; x.lineWidth = .8 * q; x.beginPath(); x.arc(0, 0, land.r * (1.1 + e * 2.4) * q, 0, 6.3); x.stroke(); const k = e < .35 ? .4 + e * 2.05 : 1 + .12 * Math.sin((e - .35) * 9) * (1 - e); x.scale(k, 2 - k > 1.3 ? 1.1 : 2 - k); x.globalAlpha = Math.min(1, e * 6) * s.a; x.drawImage(s.c, s.x - land.x * q, s.y - land.y * q); x.restore();
  };

  return {
    L, base, drops: all, w, h: hb, band,      // the sheet it paints is only as tall as what moves; below `band` the base stands still
   
    free(keepBase) { wipeAll(g, fx, wet, open, rain, seen, off, tmp, arriving.m, keepBase ? null : base, ...lamps.flatMap((l) => [l.on.c, l.under.c])); },
    /* a new pane shows its road first; its drops are made afterwards and gather on the glass */
    *gather() { if (late) for (const d of coming) { yield; todo.push(sprite(d)); } },
    /* paints one frame; `every` = the whole canvas must be repainted (another picture is melting away over it) */
    frame(x, t, dt, { wipes = [], every = false } = {}) {
      dt = Math.min(.05, dt || .033); if (!born) { born = t; nextRun = t + (arrive ? 5 : 3); nextLand = t + 3; nextCar = t + (arrive ? 2.6 : 1.6); }
      const e = t - born, show = arrive ? ss(0, .3, e) : ss(0, fade || .001, e || (fade ? 0 : 1)), live = arrive ? ss(1.1, 1.8, e) : show, rise = e < (arrive ? 2 : fade + .1);
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingEnabled = true;
      if (rise) x.clearRect(0, 0, w, x.canvas.height);
      const full2 = rise || every || wipes.length || was; was = every || wipes.length; x.save(); if (!full2) moving(x);
      if (arrive && e < 1.75) { x.globalAlpha = show; arriving(x, e); } else { x.globalAlpha = show; x.drawImage(base, 0, 0, w, hb, 0, 0, w, hb); }
      x.globalAlpha = 1;
      if (o.cars && o.cars.length && !car && t > nextCar) { car = { i: turn++ % 2, t: 0, v: 6.8 + 2 * R() }; if (!o.cars[car.i]) car = null; }
      if (car && (car.t += dt / car.v) >= 1) { car = null; nextCar = t + 3.5 + 6 * R(); }
      if (car) { const c = CARS[car.i], d = c.d(car.t), [a, b] = carAt(d, c.z, c.lane(d)), z = 59 / d * L.s; car.box = [X(a) - 60 * z, Y(b) - 30 * z, 120 * z, 136 * z]; car.a = ss(NEAR, 52, d) * (1 - ss(230, 425, d)) * near(X(a), Y(b), 34 * z) * (phone ? 1 - ss(L.hy + 26 * L.s, y1 - 50 * L.s, Y(b)) : 1) * (L.low ? 1 - ss(L.low[0] - 40 * z, L.low[0] - 14 * z, Y(b)) : 1); }
      if (live) lights(x, t, live);
      if (todo.length && (!arrive || e > 1)) { for (let i = 0; i < 3 && todo.length; i++) bake(todo.shift()); was = 1; }      // the rain gathers, a few drops a frame
      let glassy = g; if (wipes.length) { tmp = tmp && tmp.width === w ? tmp : mk(w, hb); const y = tmp.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'copy'; y.globalAlpha = 1; y.drawImage(g, 0, 0); y.globalCompositeOperation = 'destination-out'; y.setTransform(q, 0, 0, q, 0, 0); y.lineCap = 'round'; y.strokeStyle = '#000'; for (const p of wipes) { if (p.a <= 0) continue; y.globalAlpha = p.a; y.lineWidth = p.w; y.beginPath(); y.moveTo(p.x0, p.y0 - .01); y.lineTo(p.x, p.y); y.stroke(); } glassy = tmp; }
      x.globalAlpha = show; x.drawImage(glassy, 0, 0); x.globalAlpha = 1; if (gathered = gathered || all.length >= full - 8) { slide(x, t, dt); landing(x, t); } else nextLand = nextRun = t + 2;
      x.restore();
    },
  };
}
/* a still of the road (page headers, reduced motion): scene, grain and rain in one canvas */
function* still(o, L) { const N = o.phone ? null : yield* night(o.img); yield; const c = picture({ ...o, off: N && N.off }, L), x = c.getContext('2d'), S = lenses(o.img); yield; for (const d of placeDrops({ ...o, rects: o.keep || o.rects }, L)) { const s = dropSprite(d, o, L, S); x.globalAlpha = s.a; x.drawImage(s.c, s.x, s.y); yield; } return c; }

const art = {}, fetchArt = (name) => art[name] || (art[name] = (async () => { try { const im = new Image(); im.decoding = 'async'; im.src = `${import.meta.env.BASE_URL}themes/art/${name}.webp`; await im.decode(); return im; } catch { art[name] = null; return null; } })());
/* the road picture, once for everybody (a promise of a decoded image; null when it cannot be had: the page keeps its plain midnight) */
const loadPlate = () => fetchArt('monsoon-road');
/* the two cars, tail lamps and head lamps, after the road; without them the road simply stays as it is. The lights were rendered on black: here light becomes
   colour and cover, so red stays red on an amber road, and the dark body goes behind them */
const loadCars = async () => { const [tail, head, body] = await Promise.all(['monsoon-car-tail', 'monsoon-car-head', 'monsoon-car-body'].map(fetchArt));
  return [[tail, [1, .62, .46], .96], [head, [1, .95, .84], 1.1]].map(([im, tint, k]) => { if (!im || !body) return null; const c = mk(im.width, im.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const I = x.getImageData(0, 0, c.width, c.height), p = I.data;
    for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 1], p[i + 2]) / 255, a = Math.min(1, m * k); if (a < .004) { p[i + 3] = 0; continue; } for (let n = 0; n < 3; n++) p[i + n] = Math.min(255, p[i + n] * tint[n] / m); p[i + 3] = 255 * a * (i > p.length * .33 ? .74 : 1); }      // (its reflection a little fainter than the lamps)
    x.putImageData(I, 0, 0); x.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 2; i++) x.drawImage(body, 0, 0, c.width, c.height); return c; }); };
export { PLATE, LAMPS, layout, crop, drawScene, lenses, dropSprite, loadPlate, loadCars, road, still, slices };
