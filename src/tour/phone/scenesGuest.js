// The pictures of senior management's tour (see scenesShared.js for how a picture works).
import { along, BAR, BEAM, GLOW, RING, TICK } from "./stage.js";
import { box, circle, clamp, facing, hash, hold, icon, lerp, nameTag, out, plate, pop, say, sheen, step, TAU, wave } from "./props.js";
import { css, mix } from "./look.js";

// ── the marble run: every marble is a project on its way from its first document to approval ──
const RUN = [[-3.55, 7.34, -1.2], [-1.4, 7.22, -1.2], [1.4, 7.02, -1.1], [2.86, 6.86, -.95], [3.42, 6.42, -.65], [2.80, 5.98, -.35], [1.2, 5.84, -.3], [-1.4, 5.64, -.2], [-2.86, 5.48, -.05], [-3.42, 5.04, .25], [-2.80, 4.60, .55], [-1.2, 4.46, .6], [1.4, 4.26, .7], [2.86, 4.10, .85], [3.42, 3.66, 1.15], [2.80, 3.22, 1.4], [1.4, 3.08, 1.45], [-.30, 2.92, 1.5]];
const GATES = [.262, .515, .768, .985], SLOTS = [.02, .155, .205, .235, .405, .455, .488, .66, .708, .741, .895, .938, 1], BEAT = 2, NAMES = ["PDD", "DF review", "ED review", "MT review", "Approved"], SPOT = [[-1.0, 6.34, -.9], [.9, 4.94, 0], [-.9, 3.58, .9], [.62, 2.26, 1.75]], BOWL = [-1.30, .06, 1.5];
const PILE = [[-.62, .42, .15], [.02, .40, .48], [.62, .42, .10], [.06, .40, -.45], [-.34, .98, .22], [.34, .98, .18], [.0, .99, -.34], [.02, 1.50, .06]];
export const stages = {
  still: 7.4,
  pics(add, k) { NAMES.forEach((n, i) => nameTag(add, k, n, k.hex.stage[[0, 2, 3, 4, 5][i]])); },
  paint(S, k, t, e) {
    const c = k.c, col = [0, 2, 3, 4, 5].map((i) => c.stage[i]), path = S.tube("runway", () => RUN, .01, { a: 0, steps: 14 }).line, beat = Math.floor(t / BEAT), q = step(t / BEAT - beat, .05, .70);
    for (const d of [.20, -.20]) S.tube("rail" + d, () => RUN.map(([x, y, z]) => [x, y - .30, z + d]), .052, { m: 1, c: c.gold, steps: 9 });
    for (const i of [3, 8, 13]) { const [x, y, z] = RUN[i]; S.post(x, 0, z, .04, y - .33, { m: 1, c: c.gold, R: .04, r: .03 }); S.shade(x, z, .2, .2, .5); }
    for (const i of [0, RUN.length - 1]) for (const d of [.2, -.2]) S.ball(RUN[i][0], RUN[i][1] - .30, RUN[i][2] + d, .10, { m: 1, c: c.gold });
    S.layer();
    for (let i = 0; i < SLOTS.length - 1; i++) {
      const u = lerp(SLOTS[i], SLOTS[i + 1], q), [x, y, z] = along(path, u); let c1 = col[0]; GATES.forEach((g, j) => { if (u > g) c1 = mix(col[j], col[j + 1], step(u, g, g + .012)); });
      S.ball(x, y + .04, z, .35, { c: c1, a: .97, rz: -Math.abs(u) * 48 }); S.mark(GLOW, x, y, z - .3, 1.6, 1.6, { c: c1, a: k.dark ? .5 : .24, face: "cam", low: true, add: k.dark }); }
    // at each turn a hoop of gold opens to the next stage
    GATES.slice(0, 3).forEach((g, j) => { const [x, y, z] = along(path, g), pass = clamp(1 - Math.abs(q - .5) * 2.6) * (t > .3 ? 1 : 0); S.push(x, y + .06, z, { ry: j % 2 ? .62 : -.62, rz: j % 2 ? -.5 : .5 }); S.tube("hoop", () => facing(.62, 24), .062, { m: 1, c: c.gold, steps: 2 }); S.mark(RING, 0, 0, 0, 1.48, 1.48, { c: col[j + 1], a: .3 + .7 * pass, k: .05, v: 1, add: k.dark }); S.pop(); S.glow(x, y, z - .2, 1.4, col[j + 1], .6 * pass, { add: k.dark }); });
    // the name of each stage hangs under its stretch of track
    SPOT.forEach(([x, y, z], j) => { const sway = wave(t, 4.4, j * .23) * .02; for (const d of [-.62, .62]) S.slab(x + d, y + .40, z, .03, .34, .03, { m: 1, c: c.gold, R: .015, r: .015 }); plate(S, k, e.uv[NAMES[j]], x, y, z, { rx: sway }); });
    // approved projects gather in a glass bowl
    const [bx, by, bz] = BOWL, land = t / BEAT - beat, full = Math.min(PILE.length, 4 + beat); S.shade(bx, bz, 2.6, 2, 1); S.pool(bx + .3, bz + .6, 2.1, col[4], .6, { add: k.dark });
    const fall = q < 1 ? 0 : step(land, .70, .92), [ex, ey, ez] = RUN[RUN.length - 1]; if (beat > 0) { const f = step(land, 0, .24); if (f < 1) S.ball(lerp(ex, bx + .1, f), lerp(ey, by + 1.5, f * f), lerp(ez, bz, f), .35, { c: col[4], a: .97, rz: -48 }); }
    for (let i = 0; i < full; i++) { const [x, y, z] = PILE[i]; if (i === full - 1 && beat > 0 && beat <= 4 && land < .22) continue; const shake = beat > 0 ? Math.exp(-Math.max(0, land - .2) * 11) * (land > .2 ? .05 : 0) : 0; S.ball(bx + x + shake * wave(t, .12, i * .3), by + y, bz + z, .35, { c: col[4], a: .97, rz: i * 1.3 }); }
    S.layer(); S.turned("bowl", [[0, .02], [.55, .03], [.62, .08], [.95, .30], [1.22, .72], [1.32, 1.25], [1.28, 1.72], [1.22, 1.72], [1.26, 1.25], [1.15, .76], [.90, .38], [.5, .14], [0, .12]], { x: bx, y: by, z: bz, m: 6, c: mix(col[4], [1, 1, 1], k.dark ? .5 : .1), a: .3, two: true });
    S.push(bx, by, bz); S.tube("bowlrim", () => circle(1.25, 1.72), .045, { m: 1, c: c.gold, steps: 2, late: true }); S.pop(); plate(S, k, e.uv.Approved, bx, by + .60, bz + 1.42, { lit: fall });
  },
  guide: (t) => { const u = t % BEAT / BEAT; return { x: 2.12, y: .34, z: 2.2, s: .84, look: [-.6 + .2 * wave(t, 7.6), .45 - .9 * step(u, .0, .25) * (1 - step(u, .5, .8))] }; },
};
// ── campuses: model buildings on glass columns that change places as they rise and fall ──
const RANKS = [[.95, .76, .60, .44, .28], [.72, .96, .46, .60, .30], [.50, .78, .96, .34, .62], [.80, .42, .62, .95, .28]], HOLD = 3.6;
export const campuses = {
  still: 1.9,
  pics(add, k) {
    const wall = (g, w, h, cols, rows, y0 = .12) => { const a = w / cols, b = h * (1 - y0) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = hash(i * 7 + j * 13 + cols) > .36 ? k.hex.gold : k.dark ? "rgba(20,40,70,.55)" : "rgba(30,60,100,.38)"; g.beginPath(); g.roundRect(i * a + a * .24, h * y0 + j * b + b * .16, a * .52, b * .62, a * .12); g.fill(); } };
    add("a", 150, 90, (g, w, h) => wall(g, w, h, 6, 2)); add("b", 90, 190, (g, w, h) => wall(g, w, h, 3, 7, .06)); add("c", 170, 110, (g, w, h) => wall(g, w, h, 7, 3)); add("d", 150, 80, (g, w, h) => wall(g, w, h, 5, 2));
  },
  paint(S, k, t, e) {
    const c = k.c, cols = [c.info, c.violet, c.green, c.gold, c.cyan], n = Math.floor(t / HOLD), q = step(t / HOLD - n, .55, .98), A = RANKS[n % 4], B = RANKS[(n + 1) % 4], place = (R, i) => R.filter((v) => v > R[i]).length;
    const rise = out(t, 0, 1.6), items = A.map((_, i) => { const a = place(A, i), b = place(B, i), v = lerp(A[i], B[i], q), side = b === a ? 0 : b > a ? 1 : -1; return { i, x: -3.02 + lerp(a, b, q) * 1.51, z: -.2 + Math.sin(Math.PI * q) * side * 1.35, h: .7 + v * 3.9 * (.35 + .65 * rise) + wave(t, 6, i * .21) * .05, first: 1 - step(lerp(a, b, q), .1, .6) }; });
    for (const { i, x, z, h, first } of items) {
      S.shade(x, z, 1.2, 1.1, 1); S.pool(x + .2, z + .9, 1.5, cols[i], .55, { add: k.dark });
      S.slab(x, h / 2, z, 1.16, h, 1.16, { c: cols[i], R: .16, r: .09, a: .93 }); S.slab(x, h + .05, z, 1.24, .10, 1.24, { m: 1, c: c.gold, R: .16, r: .045 });
      if (first > .02) { S.glow(x, h + .8, z - .3, 1.8, c.gold, (k.dark ? .8 : .55) * first, { add: k.dark }); S.mark(BEAM, x, h + 2.9, z - .1, 3.0, 5.6, { c: mix(c.gold, [1, 1, 1], k.dark ? .45 : .72), a: (k.dark ? .34 : .5) * first, q: [.30, 0, 0, 0], add: k.dark, low: true }); }
      S.push(x, h + .10, z, { s: 1.16 }); building(S, k, i, 0, 0, 0, e.uv); S.pop(); }
  },
  guide: (t) => ({ x: 2.15, y: 4.35 + wave(t, 5) * .1, z: .4, s: .88, look: [-.75, -.15 + wave(t, 4) * .1], shadow: 0, mood: "idle", point: .35 }),
};
// five little campuses in white porcelain with lit windows
function building(S, k, kind, x, y, z, uv) {
  const c = k.c, white = { m: 2, c: k.dark ? [.90, .94, 1] : [.99, .995, 1], e: c.edge, r: .03, R: .05 }, gold = { m: 1, c: c.gold }, w = (dx, h, bw, bh, bd, pic, dz = 0) => S.slab(x + dx, y + h + bh / 2, z + dz, bw, bh, bd, { ...white, pic, pa: 1 });
  if (kind === 0) { w(0, 0, 1.0, .46, .62, uv.a); w(0, .46, .56, .14, .46); S.ball(x, y + .62, z, .235, { ...gold }); S.slab(x, y + .94, z, .03, .22, .03, { ...gold, R: .015, r: .015 }); for (const d of [-1, 1]) { w(d * .44, .46, .12, .22, .12); S.ball(x + d * .44, y + .72, z, .07, gold); } }
  else if (kind === 1) { w(-.18, 0, .52, 1.16, .5, uv.b); w(.28, 0, .42, .56, .5, uv.d); S.slab(x - .18, y + 1.25, z, .03, .22, .03, { ...gold, R: .015, r: .015 }); }
  else if (kind === 2) { w(0, 0, 1.0, .62, .55, uv.c); w(0, .62, .44, .22, .44); S.mark(14, x, y + .73, z + .235, .20, .20, { c: c.rose, k: .32 }); }
  else if (kind === 3) { w(0, 0, .98, .42, .6, uv.d); for (const d of [-1, 1]) S.slab(x + d * .26, y + .55, z, .62, .08, .70, { ...gold, R: .03, r: .03, rz: -d * .46 }); w(.30, .40, .10, .34, .10); }
  else { for (const d of [-1, 0, 1]) { w(d * .34, 0, .30, d ? .66 : .92, .5, d ? uv.b : undefined); S.slab(x + d * .34, y + (d ? .70 : .96), z, .34, .06, .54, { ...gold, R: .02, r: .02 }); } S.mark(5, x, y + .30, z + .26, .20, .52, { c: c.gold, c2: c.gold, v: .4 }); }
}

// ── this year's budget: a fountain of five glass bowls, each fed by the one above ──
const STEPS = ["Requested", "Recommended", "Approved", "Released", "Paid"], BOWLS = [[2.86, 6.22], [2.34, 4.92], [1.84, 3.62], [1.38, 2.32], [.98, .94]], TALL = 1.02;
const glass = [[0, 0], [.16, .005], [.40, .05], [.62, .17], [.80, .38], [.92, .64], [1, .93], [.975, .93], [.89, .64], [.77, .40], [.59, .205], [.38, .095], [0, .05]], wet = [[0, .055], [.20, .065], [.38, .10], [.585, .21], [.765, .41], [.86, .60], [.905, .74]];
export const budget = {
  still: 5.2,
  pics(add, k) { STEPS.forEach((n, i) => nameTag(add, k, n, [k.hex.su, k.hex.df, k.hex.approved, k.hex.released, k.hex.paid][i])); },
  paint(S, k, t, e) {
    const c = k.c, col = [c.su, c.df, c.approved, c.released, c.paid], beat = (t + .9) % 5.2;
    S.push(-.55, 0, 0);
    // the stem it all hangs on
    S.shade(0, 0, 2.4, 1.7, 1); S.pool(0, .7, 2.9, col[4], .55, { add: k.dark }); S.post(0, .02, 0, .92, .13, { m: 1, c: c.gold, r: .05 }); S.post(0, .14, 0, .30, .10, { m: 1, c: c.gold, r: .04 }); S.post(0, .2, 0, .062, 7.2, { m: 1, c: c.gold, r: .03 }); S.ball(0, 7.56, 0, .19, { m: 1, c: c.gold });
    S.mark(GLOW, 0, 7.56, .2, 2.2, 2.2, { c: col[0], a: .55 + .2 * wave(t, 2.4), face: "cam", add: k.dark });
    BOWLS.forEach(([R, y], i) => {
      const fill = .30 + .70 * out(t, .15 + i * .42, 1.9 + i * .42), lv = fill * (.965 + .035 * wave(t, 3.1, i * .3)), at = clamp(lv), seg = at * (wet.length - 1), j = Math.min(wet.length - 2, Math.floor(seg)), f = seg - j, rr = lerp(wet[j][0], wet[j + 1][0], f), ry = lerp(wet[j][1], wet[j + 1][1], f), hot = Math.exp(-Math.pow((beat - i * .55 - .5) * 2.1, 2));
      S.layer(); S.glow(0, y + .5, -.4, R * 1.32, col[i], (k.dark ? .40 : .22) + .45 * hot, { h: 1.25, add: k.dark });
      const cut = at * .985; S.turned("wet" + i, () => wet.map(([a, b]) => [a * R, b * TALL]), { y, m: 7, c: mix(col[i], [1, 1, 1], .16 * hot), cut: [0, cut] });
      S.turned("top" + i, () => [[rr * R, 0], [rr * R * .66, 0], [rr * R * .33, 0], [.001, 0]], { y: y + ry * TALL + .003, m: 7, c: mix(col[i], [1, 1, 1], .10 + .2 * hot), live: true });
      S.turned("glass" + i, () => glass.map(([a, b]) => [a * R, b * TALL]), { y, m: 6, c: mix(col[i], [1, 1, 1], k.dark ? .30 : .05), a: .04, two: true, sides: 56 });
      S.push(0, y, 0); S.tube("lip" + i, () => circle(R * .99, .93 * TALL, 40), .032, { m: 1, c: mix(c.gold, [1, 1, 1], .1), steps: 2, late: true }); S.post(0, -.12, 0, R * .22, .13, { m: 1, c: c.gold, r: .03 }); S.pop();
      // what falls into the next bowl
      if (i < 4) { const top = y - .08, low = BOWLS[i + 1][1] + .62 * TALL * clamp(.3 + .7 * out(t, .15 + (i + 1) * .42, 1.9 + (i + 1) * .42)), go = step(t, .1 + i * .42, .55 + i * .42), len = (top - low) * go; if (len > .05) { S.turned("fall" + i, () => { const q = top - low, r0 = R * .15; return [[r0, 0], [r0 * 1.06, -q * .3], [r0 * 1.16, -q * .65], [r0 * 1.3, -q]].reverse(); }, { y: top, m: 8, c: mix(col[i], [1, 1, 1], .10), a: .95 * step(go, 0, .5), cut: [1 - go, 1], live: true, two: true, sides: 40 }); }
        const ring = (t * .9 + i * .3) % 1; S.mark(RING, 0, low + .03, 0, .5 + ring * R * .9, .5 + ring * R * .9, { face: "floor", c: [1, 1, 1], a: .5 * (1 - ring) * go, k: .03, v: 1, add: true }); }
      const z = [2.2, 1.6, .9, .6, .6][i], near = (21 - z) / 21, uv = e.uv[STEPS[i]], pw = .54 * near * (uv ? uv[2] / uv[3] : 3), left = 1.44 * near + .55, py = y + .52; if (left - R > .1) { S.slab((R + left) / 2, py + .3, z - .3, left - R + .3, .032, .032, { m: 1, c: c.gold, R: .016, r: .016, rz: -.12 }); } plate(S, k, uv, left + pw / 2, py, z, { h: .54 * near, lit: hot }); });
    S.pop();
  },
  guide: (t) => ({ x: -2.46, y: .32, z: 1.9, s: .84, look: [.62, .55 - .75 * step((t + .9) % 5.2, .3, 3)], point: 0, wave: hold(t % 9, 3.4, 4.6) * .5 }),
};

// ── what needs attention: bars grow over the calendar to the golden line of today, and a square of the risk board lights up ──
const BARS = [[.02, .40, "info"], [.10, .62, "violet"], [.05, .30, "green"], [.24, .86, "cyan"], [.34, .72, "gold"]], MONTHS = "JASONDJFMAMJ".split("");
export const risks = {
  still: 6.2,
  pics(add, k) { add("cal", 900, 470, (g, w, h) => { const ink = k.hex.onPanel; MONTHS.forEach((m, i) => { const x = 60 + i * (w - 120) / 11; say(g, m, x, 40, 30, ink, { font: k.body, align: "center", weight: 650 }); g.fillStyle = css(k.c.onPanel, .13); g.fillRect(x - 38, 76, 2, h - 104); }); }); },
  paint(S, k, t, e) {
    const c = k.c, W = 7.2, H = 3.75, now = .47 * out(t, .3, 3.2) + .004 * wave(t, 4), x0 = -W / 2 + .38, span = W - .76, cy = 5.72;
    S.push(0, cy, -1.3, { rx: -.05 }); S.slab(0, 0, 0, W, H, .20, { m: 0, c: c.panel, e: c.edge, R: .28, r: .07, a: k.dark ? .90 : .97, pic: e.uv.cal });
    BARS.forEach(([a, b, name], i) => { const y = .82 - i * .58, len = (b - a) * span, x = x0 + a * span + len / 2, done = clamp((now - a) / (b - a)), late = i === 0 ? step(t, 3.3, 3.8) : 0, col = mix(c[name], c.red, late); S.mark(BAR, x, y, .14, len, .30, { c: col, c2: c.onPanel, a2: k.dark ? .16 : .12, v: done }); if (i === 2) S.mark(TICK, x + len / 2 + .24, y, .15, .34, .34, { c: c.green, k: .17, v: step(t, 2.2, 2.7) }); if (late) S.mark(GLOW, x, y, .16, len * 1.4, 1.2, { c: c.red, a: .5 * late * (.7 + .3 * wave(t, 1.3)), add: k.dark }); });
    const nx = x0 + now * span; S.slab(nx, -.26, .18, .05, H - .95, .05, { m: 3, c: mix(c.gold, [1, 1, 1], .3), R: .025, r: .025 }); S.mark(GLOW, nx, -.26, .2, 1.1, H, { c: c.gold, a: .5, add: k.dark }); S.ball(nx, H / 2 - .62, .2, .13, { m: 1, c: c.gold }); S.pop();
    for (const d of [-1, 1]) S.post(d * 2.9, 0, -1.4, .06, cy - H / 2, { m: 1, c: c.gold, R: .06 });
    // the board: how likely runs one way, how serious the other
    S.shade(.95, 1.5, 4.6, 2.6, .9, .2, .5); S.push(1.02, 1.72, 1.55, { rx: -.86 }); S.slab(0, 0, -.16, 4.55, 3.55, .16, { m: 2, c: k.dark ? c.deep : c.panel, e: c.edge, R: .24, r: .06 });
    const hot = Math.floor(t / 2.6) % 3, spot = [[3, 3], [2, 2], [3, 1]][hot], life = t % 2.6, up = hold(life, .5, 2.6, .45);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const base = [c.green, c.amber, c.red][i + j < 2 ? 0 : i + j < 4 ? 1 : 2], me = i === spot[0] && j === spot[1], u = me ? up : 0, s = .06 * wave(t, 3.6, (i + j) * .1), x = (i - 1.5) * 1.05, y = (j - 1.5) * .80; if (u > .02) S.glow(x, y, .4, 1.5, c.red, .9 * u, { add: k.dark }); S.slab(x, y, .04 + s * .3 + u * .55, .94, .70, .22, { c: mix(base, c.red, u), R: .14, r: .06, a: .95, dim: k.dark ? .74 + .34 * u + s : 1, s: 1 + u * .12 }); if (me) S.ball(x, y, .55 + u * .75 + Math.abs(wave(t, 1.3)) * .06, .27, { c: c.red, a: u }); }
    for (const [i, j] of [[0, 1], [1, 0], [2, 1], [1, 2]]) S.ball((i - 1.5) * 1.05, (j - 1.5) * .80, .37, .21, { c: mix(c.info, [1, 1, 1], .1) }); S.pop();
  },
  guide: (t) => ({ x: -2.26, y: .32, z: 1.9, s: .92, look: t < 3.2 ? [.35, .75] : [.72, -.35 + wave(t, 4) * .1], wave: 0, mood: "idle" }),
};
