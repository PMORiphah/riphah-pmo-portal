// The start screen's picture, as numbers: one thread of light per project, as wide as its budget. The threads come in
// tangled, run through the big button (the portal) and leave it in order, one lane per site, in the colour of the
// budget step each project has reached. The same few lines feed the still picture (build time) and the living one.
//
// s = way along the river, 0..1 (left to right on a computer, top to bottom on a phone); c = across it, in pixels from
// its axis. Everything that moves is a sine of time, so t = 0 is exactly the still.
export const SHAPES = {
  // wide: the river crosses the page. up / down = how far it opens above and below its axis at the left / right edge.
  wide: { sw: .405, se: .595, inUp: 1.06, inDown: .44, outUp: .92, outDown: .52, waist: 46, k: 2.7, wild: .34, thick: 1.12 },
  // tall: it falls from the headline into the button and spreads below it.
  tall: { sw: .40, se: .60, inUp: .70, inDown: .70, outUp: .97, outDown: .97, waist: 168, k: 1.55, wild: .24, thick: 1.0 },
};

const frac = (x) => x - Math.floor(x);
const rnd = (i, k) => frac(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);

// rows: [amount, step 0..4, site 0..n-1, belongs to the project manager 0|1] per project
export function threads(rows, shape) {
  const S = SHAPES[shape], n = rows.length, sites = Math.max(...rows.map((r) => r[2])) + 1;
  const width = rows.map((r) => Math.max(.9, Math.pow(r[0], .56)));
  const sum = width.reduce((a, b) => a + b, 0), W = width.map((w) => w * (118 / sum) * S.thick);
  // the order they leave in: by site, inside a site the widest in the middle
  const lanes = Array.from({ length: sites }, () => []);
  rows.forEach((r, i) => lanes[r[2]].push(i));
  const total = W.reduce((a, b) => a + b, 0);
  const out = [], waist = [];
  let run = 0;
  lanes.forEach((ids, j) => {
    ids.sort((a, b) => W[b] - W[a]);
    const row = []; ids.forEach((id, k) => (k % 2 ? row.push(id) : row.unshift(id)));
    const own = row.reduce((a, id) => a + W[id] + 1.2, -1.2);
    let at = -own / 2;
    for (const id of row) {
      out[id] = { lane: sites < 2 ? .5 : j / (sites - 1), off: at + W[id] / 2 };
      waist[id] = ((run + W[id] / 2) / total - .5) * S.waist;
      at += W[id] + 1.2; run += W[id];
    }
  });
  // the order they come in: as it happens
  const come = rows.map((_, i) => i).sort((a, b) => rnd(a, 3.7) - rnd(b, 3.7)), place = [];
  come.forEach((id, k) => { place[id] = (k + .5) / n; });
  return rows.map((r, i) => ({
    w: W[i], step: r[1], site: r[2], mine: r[3] ? 1 : 0,
    a: place[i] * 2 - 1 + (rnd(i, 1.3) - .5) * .05,                        // where it comes in, -1 (up) .. 1 (down)
    f1: 1.1 + rnd(i, 2.1) * 1.5, p1: rnd(i, 4.9) * 6.2832,                  // its two waves
    f2: 2.6 + rnd(i, 5.3) * 2.1, p2: rnd(i, 6.1) * 6.2832,
    y: waist[i], b: out[i].lane * 2 - 1, o: out[i].off,
    v: .7 + rnd(i, 7.7) * .6, tone: rnd(i, 8.8),
  }));
}

const ss = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
// Across position of thread q at s. open = how many pixels "1" is, on the side it opens to (H = the river's own height).
export function across(q, s, shape, H, t = 0) {
  const S = SHAPES[shape];
  if (s <= S.sw) {
    const e = Math.pow(1 - s / S.sw, S.k), amp = H * (q.a < 0 ? S.inUp : S.inDown);
    const wave = Math.sin(6.2832 * q.f1 * s + q.p1 + t * .23 * q.v) * .62 + Math.sin(6.2832 * q.f2 * s + q.p2 - t * .31 * q.v) * .38;
    return q.y * (1 - e) + e * (q.a * amp + wave * S.wild * H);
  }
  if (s >= S.se) {
    const g = ss((s - S.se) / (1 - S.se)), amp = H * (q.b < 0 ? S.outUp : S.outDown);
    return q.y * (1 - g) + g * (q.b * amp + q.o);
  }
  return q.y;
}

// The still as SVG path data in a 1000 x 1000 box; box = the river's size in pixels {w, h}, axis = where its middle lies (0..1).
export function pathData(q, shape, box, axis) {
  const N = 14, tall = shape === "tall", len = tall ? box.h : box.w, wid = tall ? box.w : box.h, H = wid * .5;
  const at = (s) => { const c = across(q, s, shape, H); return [s * 1000, (axis + c / wid) * 1000]; };
  const h = 1 / N, e = 1e-3, P = [], D = [];
  for (let i = 0; i <= N; i++) { const s = i * h; P.push(at(s)); const a = at(Math.max(0, s - e)), b = at(Math.min(1, s + e)); D.push([(b[0] - a[0]) / (b[0] - a[0]) * 1000 * h, (b[1] - a[1]) / (b[0] - a[0]) * 1000 * h]); }
  const r = (x) => Math.round(x), xy = (x, y) => (tall ? [r(y), r(x)] : [r(x), r(y)]);
  let px = xy(P[0][0], P[0][1]), d = `M${px[0]} ${px[1]}`;
  for (let i = 0; i < N; i++) {
    const c1 = xy(P[i][0] + D[i][0] / 3, P[i][1] + D[i][1] / 3), c2 = xy(P[i + 1][0] - D[i + 1][0] / 3, P[i + 1][1] - D[i + 1][1] / 3), p = xy(P[i + 1][0], P[i + 1][1]);
    const rel = (q2) => [q2[0] - px[0], q2[1] - px[1]];
    const nums = i ? [...rel(c2), ...rel(p)] : [...rel(c1), ...rel(c2), ...rel(p)];
    d += (i ? "s" : "c") + nums.join(" ").replace(/ -/g, "-");
    px = p;
  }
  return d;
}
