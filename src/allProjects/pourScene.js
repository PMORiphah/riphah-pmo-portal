// One project's budget as a picture in pixels: what goes where (pourScene), and that turned into strips of triangles for
// projectGlass.js (shapePour). Pure, tested in scripts/sap/projectPage.test.mjs.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, ease = (t) => { const x = clamp(t); return x * x * x * (x * (x * 6 - 15) + 10); };
const wallOf = (h, U) => { const t = clamp((h / U - 8) / 34), q = t * t * (3 - 2 * t); return U < 0.75 ? 1.35 + 1.5 * q : (2.1 + 2.9 * q) * Math.min(U, 1.15); };

/** What was released and what became of it. Spent beyond the release has no liquid of its own: the third tank then shows
 *  what is missing. A full tank is the released budget (or the larger part, when more than that was spent). */
export function budgetParts(row) {
  const n = (v) => Math.max(0, Number(v) || 0), released = n(row.released), spent = n(row.spent), ordered = n(row.ordered), left = released - spent - ordered, over = left < -0.5 ? -left : 0, out = spent + ordered, scale = Math.max(released, spent, ordered, over, 1);
  const flow = released > 0 ? 1 : 0, f = !flow ? [0, 0, 0] : over ? [spent / out, ordered / out, 0] : [spent / released, ordered / released, Math.max(0, left) / released], level = (v) => (v > 0.5 ? Math.max(0.03, v / scale) : 0);
  const prior = Math.min(n(row.priorReleased), released), inYear = released - prior, share = (v) => (released > 0 ? (v / released) * 100 : null);
  return { released, spent, ordered, left: Math.max(0, left), over, prior, inYear, shares: [share(spent), share(ordered), share(over || Math.max(0, left))],
    v: { f0: f[0], f1: f[1], f2: f[2], l0: level(spent), l1: level(ordered), l2: level(over || left), prior: prior > 0 && inYear > 0 ? prior / released : 1, over: over ? 1 : 0, flow } };
}

/** The layout for a width: where the tube runs, where the tanks stand. The words are laid out around the same numbers. */
export function pourScene({ width, compact, light, v, colors, over }) {
  const w = Math.max(280, Math.round(width)), tanks = []; let U, R0, axis, port, h, join;
  if (compact) { U = clamp(w / 690, 0.46, 0.8); const a = Math.min(w / 3 / 2 - 15, 54); R0 = 34 * U; axis = 92 + R0; port = axis + R0 + 26; const top = port + 12, floor = top + a * 2.35;
    for (let i = 0; i < 3; i++) tanks.push({ x: Math.round(((i + 0.5) * w) / 3), a, wall: 3, top, floor, base: 8 }); h = Math.round(floor + 8 + 12); join = [-60, -40]; }
  else { U = clamp(w / 1148, 0.8, 1.34); const a = 64 * U, wall = 5 * U, x2 = w - 44 * U - a, x0 = 312 * U + (w > 1148 * 1.34 ? (w - 1148 * 1.34) * 0.2 : 0); R0 = 34 * U; axis = 146 * U; port = 232 * U; const top = port + 20 * U, floor = top + 134 * U;
    for (let i = 0; i < 3; i++) tanks.push({ x: Math.round(lerp(x0, x2, i / 2)), a, wall, top, floor, base: 12 * U }); h = Math.round(floor + 12 * U + 30 * U); join = [x0 - 210 * U, x0 - 130 * U]; }
  return { w, h, U, R0, axis, port, tanks, join, light, compact: !!compact, colors, over, v };
}

export const STRIDE = 17;   // x y · s d half wall · slope time colour row · opacity glass ring reach · spent ends, ordered ends, parted
export function shapePour(S, v) {
  const { U, R0, axis, port, tanks } = S, thread = 1.5 * Math.max(0.8, U), w = [v.f0, v.f1, v.f2].map((f) => (f <= 0 ? 0 : Math.max(thread * Math.min(1, f / 0.004), f * R0)));   // a part too thin to see is still a thread
  const tail = clamp(v.f2 / 0.02), empty = Math.max(6.5 * U * (1 - tail), R0 * 0.5 * (1 - v.flow)), x3 = tanks[2].x;
  const turn = [0, 1].map((i) => { if (w[i] < 0.05) return null; const x0 = tanks[i].x, W = wallOf(w[i], U), r = w[i] + W + 5 * U; return { i, x0, W, r, a: x0 - r - 14 * U, b: x0 + w[i] + W + 14 * U, off: lerp(x0 + w[i] + W + 14 * U, x0 + w[i] * 0.3, clamp((w[2] + (i ? 0 : w[1])) / (2 * U))) }; });
  const gone = (i, s, by = "b") => (turn[i] ? ease((s - turn[i].a) / (turn[i][by] - turn[i].a)) : 0), apart = 1 - clamp((1 - v.prior) * 12), joined = (s) => ease((s - S.join[0]) / (S.join[1] - S.join[0]));
  const strands = (s) => {
    const g = lerp(v.prior, 1, joined(s)), t = [2 * w[0] * (1 - gone(0, s)) * g, 2 * w[1] * (1 - gone(1, s)) * g, 2 * w[2] * g], sum = t[0] + t[1] + t[2], d = sum / 2 - empty, h = (sum / 2 + empty + Math.sqrt(d * d + 4 * U * U * Math.min(1, empty))) / 2, k = sum > 0.4 ? (2 * h) / sum : 1;
    const b1 = h - 2 * w[0] * (1 - gone(0, s, "off")) * g * k; return { h, b1, b2: w[1] > 0.05 ? Math.min(b1, h - (t[0] + 2 * w[1] * (1 - gone(1, s, "off")) * g) * k) : b1, part: lerp(apart, 1, joined(s)) };
  };

  // the way the tube goes: along, a quarter turn at the end, down to the last tank
  const end = strands(x3 - 40 * U).h, rb = Math.max(15 * U, end + wallOf(end, U) + 6 * U), L1 = x3 - rb, L2 = L1 + (rb * Math.PI) / 2, len = L2 + (port - axis - rb), st = 2.5, n = Math.ceil(len / st) + 1;
  const xy = (s, d) => { if (s <= L1) return [s, axis + d]; if (s >= L2) return [x3 - d, axis + rb + s - L2]; const q = (s - L1) / rb, sn = Math.sin(q), cs = Math.cos(q); return [L1 + rb * sn - sn * d, axis + rb - rb * cs + cs * d]; };
  const hmax = Math.max(R0, 1), pace = (h) => Math.pow(clamp(h, hmax * 0.03, hmax) / hmax, 0.6) / U, P = [], tau = new Float32Array(n), hs = new Float32Array(n); let t = 0;
  for (let i = 0; i < n; i++) { const s = Math.min(len, i * st), q = strands(s); P.push({ s, ...q, wall: wallOf(q.h, U) }); hs[i] = q.h; if (i) t += (s - P[i - 1].s) * pace(q.h); tau[i] = t; }
  const at = (arr, s) => { const f = clamp(s / st, 0, n - 1.001), i = f | 0; return lerp(arr[i], arr[i + 1], f - i); };
  const inv = (T) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (tau[m] < T) a = m; else b = m; } return (a + (T - tau[a]) / Math.max(1e-6, tau[b] - tau[a])) * st; };

  const lastTurn = turn[1] || turn[0], dryFrom = lastTurn ? lastTurn.x0 + w[lastTurn.i] * 0.5 : 0, dry = tail >= 1 && v.flow >= 1 ? 1e6 : lerp(-80, lerp(dryFrom, len + 40, tail), v.flow), tauDry = at(tau, Math.max(1, Math.min(dry, len)));
  const rings = [], ring = (s, c, i, o = 1) => { const [x, y] = xy(s, 0), h = at(hs, s); rings.push({ x, y, h, R: h + wallOf(h, U), c, i, o, dry: s > dry, tau: at(tau, s) }); return s; }, spots = [];
  if (!S.compact) spots.push(ring(26 * U, 3)); if (apart < 1) spots.push(ring(S.join[1] + 8 * U, 3, null, 1 - apart));
  turn.forEach((q, i) => { if (q) spots.push(ring(q.b + 9 * U, i ? 2 : w[1] > 0.05 ? 1 : 2, i ? 2 : null, clamp(w[i] / (2 * U)))); });
  const cut = (s) => spots.reduce((m, r) => Math.min(m, smooth(3.5, 5 + 7 * U + 3, Math.abs(s - r + 2))), 1);

  const F = 38 * U, near = (s, a, b) => (s < a ? smooth(0, 30 * U, a - s) : s > b ? smooth(0, 30 * U, s - b) : 0);   // light may not fold over itself inside a turn
  const fine = P.flatMap((p) => (p.s > L1 - st && p.s < L2 ? [0, 1, 2].map((j) => { const s = Math.min(len, p.s + (j * st) / 3), q = strands(s); return { s, ...q, wall: wallOf(q.h, U) }; }) : [p]));   // in larger steps a tight bend gets a saw's edge
  const lower = [w[0] > 0.05 ? 0 : w[1] > 0.05 ? 1 : 2, w[1] > 0.05 ? 1 : 2, 2];
  const strip = (lo, hi, to = len) => { const o = []; fine.forEach((p) => { if (p.s > to) return; const R = p.h + p.wall, sl = (at(hs, p.s + st) - at(hs, p.s - st)) / (2 * st), M = to < len ? F : p.s < L1 ? lerp(Math.max(1.5, rb - R - 2), F, near(p.s, L1, L2)) : Math.max(1.5, rb - R - 2), u = (gone(0, p.s) + gone(1, p.s) + 0.5) / 4;
    for (const [d, m] of [[lo(R, F), F], [hi(R, M), M]]) o.push(...xy(p.s, d), p.s, d, p.h, p.wall, sl, at(tau, p.s), u, 0.25 + 0.5 * (1 - p.part), to < len ? smooth(4 * U, 110 * U, to - p.s) : 1, 1, cut(p.s), m / U, p.b1, p.b2, p.part); }); return new Float32Array(o); };

  // a strand that turns off: along the bottom of the stream, a quarter turn, straight down
  const arms = turn.map((q) => {
    if (!q) return null; const { i, x0, r, W } = q, wi = w[i], xs = x0 - r - 34 * U, y0 = axis + at(hs, x0 - r) - wi - 0.4, pts = [], N = Math.ceil((r * Math.PI) / 2 / 1.4), La = 34 * U, exit = La + r * 1.05;
    for (let x = xs; x < x0 - r - 0.7; x += 1.5) pts.push([x, axis + at(hs, x) - wi - 0.4]); for (let j = 0; j <= N; j++) { const a = ((Math.PI / 2) * j) / N; pts.push([x0 - r + r * Math.sin(a), y0 + r * (1 - Math.cos(a))]); } for (let y = y0 + r + 2; y < port - 1; y += 2.5) pts.push([x0, y]); pts.push([x0, port]);
    const o = []; let L = 0, tt = at(tau, xs);
    pts.forEach((p, j) => { const A = pts[Math.max(0, j - 1)], B = pts[Math.min(pts.length - 1, j + 1)], m = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / m, ny = (B[0] - A[0]) / m; if (j) { const dl = Math.hypot(p[0] - A[0], p[1] - A[1]); L += dl; tt += dl * pace(wi); }
      const wl = W * smooth(exit - 12 * U, exit, L) + 0.02, M = L < La ? F : Math.max(1.5, r - wi - W - 2); for (const d of [-(wi + wl + M), wi + wl + M]) o.push(p[0] - nx * d, p[1] - ny * d, L, d, wi, wl, 0, tt, (i + 0.5) / 4, 0.25, smooth(0, 26 * U, L), smooth(exit - 10 * U, exit + 8 * U, L), 1, M / U, -1e3, -1e3, 1); });
    rings.push({ x: x0, y: port, up: true, R: wi + W, h: wi, c: i, i, o: clamp(wi / (1.2 * U)), tau: tt }); return { data: new Float32Array(o), len: L, tau: tt, w: wi };
  });
  const he = hs[n - 1]; rings.push({ x: x3, y: port, up: true, R: he + wallOf(he, U), h: he, c: 2, i: 2, o: 1, dry: tail < 1 || v.flow < 1, tau: t });
  const jet = (q, wi, tt) => ({ w: q ? Math.max(1.1 * U, wi * 0.74) : 0, tau: tt, on: 1 }), jets = [jet(arms[0], w[0], arms[0]?.tau || 0), jet(arms[1], w[1], arms[1]?.tau || 0), jet(w[2] > 0.05 && tail >= 1, w[2], t)];
  const gaps = turn.flatMap((q) => (q ? [q.x0 - w[q.i] - q.W + 0.6, q.x0 + w[q.i] + q.W - 0.6] : [0, 0]));
  return { main: strip((R, M) => -(R + M), (R, M) => R + M), floor: strip((R) => R - 7 * U, (R, M) => R + Math.min(M, 28 * U) + 2, L1), arms, rings, jets, gaps, lower, len, dry, tauDry, last: Math.max(tauDry, ...arms.map((a) => (a ? a.tau : 0))), xy, inv, half: (s) => at(hs, s), w };
}
