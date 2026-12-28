// The river of All Projects as numbers: where every year's stream rises, joins and runs, how the mouth opens into Spent,
// Ordered and Left. No drawing (yearsRiver.js draws it, yearsStill.js is the still picture). One scale: pixels per rupee.
//
// Laid out in flow coordinates: a = along the years, b = across, from the far bank towards the side the years come from.
// On a computer a runs right and b down; on a phone a runs down and b to the left. The oldest year lies along the far bank
// and every new year joins outside the older ones, so nothing inside the river ever has to change its place.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1)); return t * t * (3 - 2 * t); };
const sum = (l, f) => l.reduce((t, x, i) => t + f(x, i), 0);
export const PARTS = ["spent", "ordered", "left"];
const FEED = 58;      // how far before the mouth a year's stream turns into its three parts

function bezier(p0, t0, p1, t1, h0, h1) {
  const c0 = [p0[0] + t0[0] * h0, p0[1] + t0[1] * h0], c1 = [p1[0] - t1[0] * h1, p1[1] - t1[1] * h1], n = Math.max(12, Math.ceil((Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 1.15) / 5)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, q = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; out.push([0, 1].map((d) => q[0] * p0[d] + q[1] * c0[d] + q[2] * c1[d] + q[3] * p1[d])); }
  return out;
}

// The far bank: a gentle curve every stream runs parallel to.
function bank(a0, a1, f, step = 5) {
  const n = Math.max(2, Math.ceil((a1 - a0) / step)), P = []; let S = 0;
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), d = f(a + 0.5) - f(a - 0.5), l = Math.hypot(1, d), b = f(a); if (i) S += Math.hypot(a - P[i - 1].a, b - P[i - 1].b); P.push({ a, b, t: [1 / l, d / l], n: [-d / l, 1 / l], S }); }
  const at = (a) => { const x = clamp((a - a0) / (a1 - a0)) * n, i = Math.min(n - 1, x | 0), u = x - i, A = P[i], B = P[i + 1], m = (k) => (Array.isArray(A[k]) ? [lerp(A[k][0], B[k][0], u), lerp(A[k][1], B[k][1], u)] : lerp(A[k], B[k], u)); return { a, b: m("b"), t: m("t"), n: m("n"), S: m("S") }; };
  return { P, at, end: P[n], put: (p, o) => [p.a + p.n[0] * o, p.b + p.n[1] * o] };
}

// Largest project in the middle of its year's stream, the small ones towards its edges: fine threads outside, a strong current inside.
function threads(rows, amount) {
  const l = [], r = []; rows.filter((x) => amount(x) > 0).forEach((x, i) => (i % 2 ? r : l).push(x)); const list = [...l.reverse(), ...r], all = sum(list, amount) || 1; let v = 0;
  return list.map((row) => { const s = amount(row) / all, t = { row, v0: v, v1: v + s }; v += s; return t; });
}

/** years: byYear(rows), oldest first · W: the panel's width · need: the room one year's words need · figure: the room of the figures at the mouth
 *  · now: this year's place in the list, or -1 (its words are one line longer) → { W, H, k, T, strips, labels, arms, mouth, gaps, sourceS, S0, S1, hit(x, y, lift) } in screen pixels */
export function layout(years, { W, phone, need, figure, now = -1 }) {
  const n = years.length, total = Math.max(1, sum(years, (y) => y.released)), top = Math.max(1, ...years.map((y) => y.released));
  const miss = years.map((y, i) => (i && y.year && years[i - 1].year ? y.year - years[i - 1].year - 1 : 0));
  const G = (phone ? tall : wide)(years, { W, total, top, miss, n, need, figure, now }), { H, k, xy, dir, bankAt, aM, src, join, order, lanes, level, aE, aZ } = G;
  const w = years.map((y) => y.released * k), T = total * k, off = []; w.reduce((o, x, i) => (off[i] = o, o + x), 0);
  const R = bank(join[0], aM, bankAt), mouthS = R.end.S, strips = [];
  const reach = (a) => { let s = 0; for (let j = 0; j < n; j++) if (a > join[j] - 160) s = Math.max(s, off[j] + w[j] * smooth(join[j] - 160, Math.min(aM, join[j] + 30), a)); return s; };   // how wide the river is here

  // every year: from its source, round the bend, into the river, down to the mouth
  years.forEach((y, i) => {
    const o = off[i] + w[i] / 2, m = R.at(join[i]), end = R.put(m, o), p0 = [src[i].a, src[i].b], da = Math.abs(end[0] - p0[0]), db = Math.abs(end[1] - p0[1]), bend = bezier(p0, [0, -1], end, m.t, 0.58 * db, 0.6 * da);
    let len = 0; const run = bend.map((p, j) => (j ? (len += Math.hypot(p[0] - bend[j - 1][0], p[1] - bend[j - 1][1])) : 0));
    const pts = bend.map(([a, b], j) => ({ a, b, S: m.S - (len - run[j]), k: smooth(0.25, 1, run[j] / len), h: w[i] / 2 }));
    for (const q of R.P) if (q.a > join[i] + 1) { const [a, b] = R.put(q, o); pts.push({ a, b, S: q.S, k: 1, h: w[i] / 2 }); }
    pts.forEach((p) => { const all = Math.max(reach(p.a), off[i] + w[i], 1), span = lerp(w[i], all, p.k) || 1; p.q = lerp(0, (o / all) * 2 - 1, p.k); p.qs = 2 / span; });
    const next = i < n - 1 ? R.at(join[i + 1]).S : 0;
    strips.push({ band: i, part: -1, row: i, w: w[i], y0: off[i], pts, join: len, threads: threads(y.rows, (r) => r.released), open: pts.map((p) => (i === 0 || i === n - 1 ? 1 : 1 - smooth(next - 70, next - 4, p.S))) });
    pts.forEach((p) => { p.up = p.k * smooth(FEED + 6, FEED + 120, mouthS - p.S); });
  });

  // The mouth: each year's stream parts into what was spent, ordered and is left; every arm holds the years in the same order.
  // The main current starts as wide as the whole stream and narrows, so what leaves it dives out from under it.
  const parts = years.map((y) => order.map((z) => Math.max(0, y[z]))), whole = order.map((z, j) => sum(parts, (p) => p[j])), armW = order.map((z) => Math.max(0, sum(years, (y) => y[z])) * k), done = order.map(() => 0), laneB = lanes(armW);
  const ribbons = order.map(() => []);
  years.forEach((y, i) => {
    const s = sum(parts[i], (v) => v), main = strips[i].pts; if (!(s > 0) || !(w[i] > 0)) return; let o = 0;
    order.forEach((z, j) => {
      const own = (parts[i][j] / s) * w[i], w0 = j ? own : w[i], w1 = whole[j] > 0 ? (parts[i][j] / whole[j]) * armW[j] : 0, y0 = off[i] + (j ? o : 0), mid = y0 + w0 / 2 - off[i] - w[i] / 2, to = laneB[j] + done[j] + w1 / 2, oc = y0 + w0 / 2; o += own; done[j] += w1; if (own <= 0) return;
      const pts = [], N = main.length; for (let c = 0; c < N; c++) if (main[c].S >= mouthS - FEED - 5) { const A = main[Math.max(0, c - 1)], B = main[Math.min(N - 1, c + 1)], l = Math.hypot(B.a - A.a, B.b - A.b) || 1, p = main[c]; pts.push({ ...p, a: p.a - ((B.b - A.b) / l) * mid, b: p.b + ((B.a - A.a) / l) * mid, h: w0 / 2, q: p.q + mid * p.qs }); }
      const from = R.put(R.end, oc), flat = level[j], far = flat - from[0], drop = Math.abs(to - from[1]), curve = bezier(from, R.end.t, [flat, to], [1, 0], j ? Math.min(far * 0.62, 24 + drop * 0.42) : far * 0.42, far * (j ? 0.6 : 0.5)); let S = mouthS;
      const across = ((done[j] - w1 / 2) / (armW[j] || 1)) * 2 - 1, put = (a, b, t) => pts.push({ a, b, S, k: 1, up: 0, h: lerp(w0, w1, smooth(0, 1, t)) / 2, q: lerp((oc / T) * 2 - 1, across, smooth(0.1, 0.9, t)), qs: 2 / lerp(T, armW[j] || 1, smooth(0.1, 0.9, t)) });
      curve.forEach(([a, b], c) => { if (!c) return; S += Math.hypot(a - curve[c - 1][0], b - curve[c - 1][1]); put(a, b, c / (curve.length - 1)); });
      for (let a = flat; a < aZ;) { const d = Math.min(9, aZ - a); a += d; S += d; put(a, to, 1); }
      const outer = !parts.slice(0, i).some((p) => p[j] > 0) || !parts.slice(i + 1).some((p) => p[j] > 0);
      ribbons[j].push({ band: i, part: PARTS.indexOf(z), row: n + i * 3 + j, w: w1, y0, pts, join: 0, threads: threads(y.rows, (r) => Math.max(0, r[z])), open: pts.map(() => +outer) });
    });
  });
  // the main current lies on top: what was ordered and what is left come out from under it
  order.map((z, j) => j).sort((x, y) => armW[x] - armW[y]).forEach((j) => strips.push(...ribbons[j]));

  // flow coordinates → screen, normals and distances
  for (const s of strips) {
    s.pts.forEach((p) => { [p.x, p.y] = xy(p.a, p.b); }); const N = s.pts.length, first = s.pts[0].S, last = s.pts[N - 1].S;
    s.pts.forEach((p, i) => { const A = s.pts[Math.max(0, i - 1)], B = s.pts[Math.min(N - 1, i + 1)], l = Math.hypot(B.x - A.x, B.y - A.y) || 1; p.nx = (-(B.y - A.y) / l) * dir; p.ny = ((B.x - A.x) / l) * dir; p.from = p.S - first; p.to = last - p.S; });
  }
  // The strand under a point. The stream drawn on top wins; a thin one may be missed by a few pixels, and where strands are
  // finer than the pointer the largest project near it is meant. only: the projects a search left, or null.
  const hit = (x, y, lift, only) => {
    let best = null;
    for (let i = strips.length - 1; i >= 0; i--) {
      const s = strips[i]; let p = null, dd = 1e9; for (const q of s.pts) { const g = lift ? lift[s.band] * q.up : 0, d = (q.x + q.nx * g - x) ** 2 + (q.y + q.ny * g - y) ** 2; if (d < dd) { dd = d; p = q; } }
      const g = lift ? lift[s.band] * p.up : 0, d = (x - p.x - p.nx * g) * p.nx + (y - p.y - p.ny * g) * p.ny, out = Math.max(0, Math.abs(d) - p.h); if (Math.abs((x - p.x) * p.ny - (y - p.y) * p.nx) > 9 || out > 6) continue;
      if (!best || out < best.out - 0.01) best = { out, s, p, v: d / Math.max(p.h * 2, 0.01) + 0.5, r: (only ? 9 : 2.4) / Math.max(p.h * 2, 0.01) };
    }
    if (!best) return null; const near = best.s.threads.filter((t) => t.v1 >= best.v - best.r && t.v0 <= best.v + best.r && (!only || only.has(t.row.id)));
    return { band: best.s.band, part: best.s.part, stream: best.s.part < 0 && best.p.from < best.s.join * 0.86, row: near.reduce((a, t) => (!a || t.row.released > a.released ? t.row : a), null), x, y };
  };
  return { ...G, W, w, T, strips, hit, mouthS, sourceS: strips.slice(0, n).map((s) => s.pts[0].S), S0: Math.min(...strips.map((s) => s.pts[0].S)), S1: Math.max(...strips.map((s) => s.pts[s.pts.length - 1].S)),
    arms: Object.fromEntries(order.map((z, j) => [z, { w: armW[j], at: laneB[j] }])), rows: n * 4 };
}

// ---- a computer: from left to right, the years along the foot, the arms leave through the right edge ----
function wide(years, { W, total, top, miss, n, need, figure, now }) {
  const F = Math.round(clamp(W * 0.36 + 170, 545, 700)), u = F / 586, pad = 28, foot = 82, yL = F - 16 - foot, DW = clamp(W * 0.218, 226, 360), aM = W - DW, NOTE = 68;
  // Where one row of words has no room they stand in two, this year (or the last one) in the lower: a full row more height. tight: how close two neighbours may then stand.
  let k = Math.min((0.43 * F) / total, (0.21 * F) / top), join, src, tight = 1;
  for (let i = 0; i < 80; i++) {
    const w = years.map((y) => y.released * k), D = w.map((v) => 58 * u + v * 0.78), last = aM - 6 - D[n - 1], first = pad + Math.max(need, w[0]) / 2;
    const room = (j) => Math.max(need * tight, w[j] + 20), note = (j) => (miss[j] ? need + NOTE : 0), step = (j) => Math.max((room(j - 1) + room(j)) / 2, note(j)), min = sum(years, (_, j) => (j ? step(j) : 0)), spare = last - first - min;
    if (spare < 0 && tight > 0.5 && sum(years, (_, j) => (j ? Math.max(need * tight, note(j)) : 0)) > 0.94 * (last - first)) { tight = tight === 1 ? 0.56 : 0.5; continue; } if (spare < 0 && i < 79) { k *= 0.96; continue; }
    const gap = miss.map((m) => (m ? 0.6 * Math.min(3, m) : 0)), e = Math.max(0, spare) / (Math.max(1, n - 1) + sum(gap, (g) => g)); let a = n > 1 ? first : (first + last) / 2;
    src = years.map((_, j) => { if (j) a += step(j) + e * (1 + gap[j]); return { a, b: yL - 6 }; }); join = src.map((s, j) => s.a + D[j]); break;
  }
  const row = tight < 1 ? (need > 80 ? 74 : 64) : 0, H = F + row, low2 = (j) => row > 0 && ((now < 0 ? n - 1 : now) - j) % 2 === 0;
  const T = total * k, up = Math.max(0.2 * F, 0.42 * F - T / 2), low = 0.605 * F, a0 = join[0];
  const bankAt = (a) => { const t = (a - a0) / Math.max(1, aM - a0); return lerp(low, up, lerp(t, smooth(0, 1, t), 0.72)); };
  // the arms, with room for a figure above each of the two lower ones
  const words = 50, lanes = (arm) => { const a = up - 2, g = clamp((H - 26 - a - sum(arm, (v) => v) - 2 * words) / 4, 6, 40), b1 = a + arm[0] + g + words + g; return [a, b1, b1 + arm[1] + g + words + g]; }, aE = W - pad - figure - 6;
  return { H, k, aM, bankAt, join, src, yL, order: PARTS, lanes, aE, level: [Math.min(W - 24, aE + 74), aE, aE], aZ: W + 14, dir: 1, xy: (a, b) => [a, b], mouth: { x: aM, y: up },
    labels: src.map((s, j) => ({ x: s.a, y: yL + (low2(j) ? row : 0), drop: low2(j) ? row : 0, room: clamp(Math.min(...[-1, 1].map((d) => Math.abs((src[j + d * (row ? 2 : 1)]?.a ?? 1e4) - s.a))), need, need + 14) })), gaps: miss.map((m, j) => (m ? { x: (src[j - 1].a + src[j].a) / 2, n: m, w: src[j].a - src[j - 1].a - need } : null)).filter(Boolean) };
}

// ---- a phone: from top to bottom, the years down the left side, the arms arrive at their figures ----
function tall(years, { W, total, top, miss, n, now }) {
  const pad = 16, text = 114, x0 = pad + text + 8, right = 14, zone = W - x0 - right;
  const k = Math.min((zone * 0.88) / total, 72 / top), w = years.map((y) => y.released * k), T = total * k; let a = 8;
  const half = w.map((v, j) => Math.max(36, v + 12) / 2), src = years.map((_, j) => { a += (miss[j] ? 20 : 0) + half[j]; const c = a; a += half[j] + (j === now && j < n - 1 ? 15 : 0); return { a: c, b: W - x0 }; });
  const D = w.map((v) => 26 + v * 0.62), join = src.map((s, j) => s.a + D[j]), far = Math.max(0, W - 400) * 0.3, aM = join[n - 1] + 27 + far, from = W - x0 - 62, a0 = join[0];
  const bankAt = (y) => { const t = (y - a0) / Math.max(1, aM - a0); return lerp(from, right, lerp(t, smooth(0, 1, t), 0.72)); };
  // from left to right: Left, Ordered, Spent. The main current runs straight on.
  const H = aM + 86 + far, lanes = (arm) => { const c = [pad + 36, W * 0.44]; return [right, Math.max(right + arm[0] + 16, W - c[1] - arm[1] / 2), W - c[0] - arm[2] / 2]; };
  return { H, k, aM, bankAt, join, src, text, order: PARTS, lanes, level: [H - 26, H - 26, H - 26], aZ: H, dir: -1, xy: (y, b) => [W - b, y], mouth: { x: W - right - T, y: aM },
    labels: src.map((s) => ({ x: pad, y: s.a })), gaps: miss.map((m, j) => (m ? { x: pad, y: src[j].a - half[j] - 10, n: m } : null)).filter(Boolean) };
}
