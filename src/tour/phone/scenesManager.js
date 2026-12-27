// The pictures only project managers see (see scenesShared.js for how a picture works).
import { BAR, DOOR, GLOW, PIC, RING, SPARK, TICK } from "./stage.js";
import { box, clamp, facing, hold, icon, lerp, nameTag, out, plate, pop, say, sheen, step, TAU, wave, wide, doorway } from "./props.js";
import { calendar } from "./calendar.js";
import { inkOn, mix, under } from "./look.js";
import { photo } from "./drawings.js";

const WHITE = [1, 1, 1], gold = (k) => ({ m: 1, c: k.c.gold }), word = (k, weight = 650) => ({ font: k.body, weight });
// a gold coin with a tick in it, that springs up when something is done
function done(S, k, x, y, z, r, s, turn = 0) { if (s < .02) return; S.slab(x, y, z, r * 2, r * 2, r * .42, { m: 0, c: under(k.c.green, .30), e: WHITE, R: r, r: r * .18, s, ry: turn }); S.push(x, y, z, { ry: turn }); S.mark(TICK, 0, 0, r * .24, r * 1.3 * s, r * 1.3 * s, { c: WHITE, k: .17, v: step(s, .3, 1) }); S.pop(); }
const hollow = (k, R) => ({ m: 2, c: k.dark ? k.c.deep : mix(k.c.edge, WHITE, .58), e: k.c.edge, R, r: .02 });      // a place that waits to be filled
// a burst of small lights, once
const burst = (S, k, x, y, z, u, far = 1.6, n = 9) => { if (u <= .06 || u >= 1) return; for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, r = far * (.36 + .64 * (1 - Math.pow(1 - u, 3))) * (.8 + .2 * (i % 3) / 2); S.mark(SPARK, x + Math.cos(a) * r, y + Math.sin(a) * r, z, .6 * (1 - u), .6 * (1 - u), { c: k.c.gold, a: 1 - u * u, face: "cam", add: k.dark }); } };

// ── your projects: a drum of glass cards turns, and each project comes to the front in its turn ──
const MINE = [["Computer lab", "Approved", 4, .62], ["Library upgrade", "MT review", 3, .30], ["Solar panels", "Approved", 4, .86], ["Skill lab", "ED review", 2, .22], ["Water plant", "Approved", 4, .48], ["Sports hall", "DF review", 1, .12], ["Lecture hall", "Approved", 4, .74]], SPAN = 2.5;
export const list = {
  still: 1.5, tall: 1560,
  pics(add, k) {
    MINE.forEach(([name, stage, s], i) => add("p" + i, 700, 212, (g, w, h) => { const ink = k.hex.onPanel, col = k.hex.stage[s + (s ? 1 : 0)]; box(g, 0, 0, 15, h, 0, col); say(g, name, 48, 62, 50, ink, word(k, 680)); g.fillStyle = col; g.beginPath(); g.arc(60, 128, 11, 0, TAU); g.fill(); say(g, stage, 84, 128, 38, ink, word(k, 550)); }));
  },
  paint(S, k, t, e) {
    const c = k.c, n = Math.floor(t / SPAN), u = n + step(t / SPAN - n, .62, 1), cy = 4.22, R = 2.66, N = MINE.length;
    S.shade(0, -.6, 6.8, 3.2, 1, .3); S.pool(0, 1.4, 3.6, c.info, .5, { add: k.dark });
    // the frame it turns in
    for (const d of [-1, 1]) { S.post(d * 3.58, 0, -1.3, .10, cy + .25, { ...gold(k), r: .06 }); S.post(d * 3.58, 0, -1.3, .42, .12, { ...gold(k), r: .05 }); S.slab(d * 3.58, cy, -1.3, .22, .74, .74, { ...gold(k), R: .11, r: .10 }); S.ball(d * 3.58, cy + .52, -1.3, .15, gold(k)); S.push(d * 3.36, cy, -1.3, { ry: Math.PI / 2 }); S.tube("wheel", () => facing(2.1, 40), .055, { ...gold(k), steps: 2 }); S.pop(); }
    S.slab(0, cy, -1.3, 7.1, .16, .16, { ...gold(k), R: .08, r: .075 });
    for (let i = 0; i < N; i++) { const a = ((i - u) / N * TAU + Math.PI * 9) % TAU - Math.PI, d = Math.cos(a), f = step(d, .55, 1), dim = k.dark ? lerp(.42, 1, step(d, -.5, .95)) : 1; if (d < -.42) continue;
      const y = cy - Math.sin(a) * R * 1.04, z = -1.3 + d * R + f * .75, [, , s, v] = MINE[i], col = c.stage[s + (s ? 1 : 0)], g = f * out(t / SPAN - n + (i === n % N ? 0 : 1), .0, .5), W = 5.7;
      if (f > .3) S.glow(0, y, z - .3, 4.1, col, (k.dark ? .7 : .45) * f, { h: 1.7, add: k.dark });
      S.push(0, y, z, { rx: a * .82, s: 1 + f * .10 }); S.slab(0, 0, 0, W, 1.73, .20, { m: 0, c: c.panel, e: mix(c.edge, c.gold, f), R: .24, r: .07, a: .98 * step(d, -.40, -.12), pa: step(d, -.05, .25), pic: e.uv["p" + i], dim }); if (d > 0) {
      S.mark(BAR, -.72, -.55, .12, 3.4, .17, { c: mix([0, 0, 0], col, dim), c2: c.onPanel, a2: .16 * dim, v: v * (f > .5 ? .25 + .75 * g : 1) }); S.mark(RING, 2.05, .02, .13, 1.24, 1.24, { c: mix([0, 0, 0], c.gold, dim), c2: c.onPanel, a2: .16 * dim, k: .11, v: v * (f > .5 ? .25 + .75 * g : 1) }); } S.pop(); }
  },
  guide: (t) => { const q = t % SPAN / SPAN; return { x: 2.42, y: .06, z: 2.5, s: .76, look: [-.62, .62 - .3 * step(q, .62, 1)], point: 0, wave: hold(q, .60, 1, .12) * .8 }; },
};

// ── keep the plan up to date: task after task is ticked, and the ring at the top closes ──
const TASKS = [["Design", 0], ["Foundations", 1], ["Structure", 1], ["Power and water", 1], ["Handover", 0]], EACH = 1.35, FULL = EACH * 5 + 2.6;
export const plan = {
  still: 5.0,
  pics(add, k) {
    const ink = k.hex.onPanel; add("head", 720, 184, (g, w, h) => { icon(g, "list", 62, h / 2, 58, k.hex[k.dark ? "gold" : "goldDeep"], 2.2); say(g, "WBS", 112, h / 2, 62, ink, word(k, 700)); });
    [0, 20, 40, 60, 80, 100].forEach((v) => add("n" + v, 220, 96, (g, w, h) => say(g, `${v}%`, w / 2, h / 2, 66, ink, { ...word(k, 720), align: "center" })));
    TASKS.forEach(([name], i) => add("t" + i, 560, 104, (g, w, h) => say(g, name, 12, 36, 58, ink, word(k, 640))));
  },
  paint(S, k, t, e) {
    const c = k.c, q = t % FULL, back = step(q, FULL - .9, FULL - .1), at = (i) => .75 + i * EACH, ticks = TASKS.map((_, i) => pop(q, at(i), .8) * (1 - back)), sum = TASKS.reduce((s, _, i) => s + .2 * step(q, at(i), at(i) + .5), 0) * (1 - back), num = Math.round(TASKS.filter((_, i) => q > at(i) + .2).length * (back > .5 ? 0 : 1)) * 20, all = step(q, at(4) + .3, at(4) + .8) * (1 - back);
    S.shade(.2, -.7, 6.4, 1.8, 1, .3); S.pool(.2, .8, 3.6, mix(c.info, c.green, all), .55, { add: k.dark });
    S.push(.12, 0, -.7, { ry: -.10 + wave(t, 11) * .03 });
    for (const d of [-1, 1]) { S.post(d * 3.1, 0, -.12, .075, 7.45, { ...gold(k), r: .05 }); S.ball(d * 3.1, 7.55, -.12, .15, gold(k)); S.post(d * 3.1, 0, -.12, .38, .12, { ...gold(k), r: .05 }); }
    // the head of the plan with its ring
    S.glow(0, 6.65, -.3, 4.2, mix(c.gold, c.green, all), (k.dark ? .34 : .26) + .5 * all, { h: 1.6, add: k.dark }); S.slab(0, 6.62, 0, 6.7, 1.72, .20, { m: 0, c: c.panel, e: mix(c.edge, c.gold, all), R: .28, r: .07, a: .97, pic: e.uv.head });
    S.mark(RING, 2.28, 6.62, .14, 1.50, 1.50, { c: mix(c.gold, c.green, all), c2: c.onPanel, a2: .16, k: .11, v: clamp(sum) }); S.mark(PIC, .82, 6.62, .15, 1.62, .71, { q: e.uv["n" + num] }); burst(S, k, 2.28, 6.62, .4, (q - at(4) - .35) / 1.1, 1.9, 12);
    TASKS.forEach(([, sub], i) => { const y = 5.18 - i * .97, on = ticks[i], now = hold(q, at(i) - .75, at(i) + .45, .25), x = sub * .30, w = 6.7 - sub * .60, z = .02 + now * .42 + wave(t, 5, i * .17) * .03, prog = clamp((q - at(i) + .75) / .75) * (1 - back);
      if (now > .02) S.glow(x, y, z - .2, w * .56, c.gold, .55 * now, { h: .95, add: k.dark });
      if (sub) { S.slab(-3.05, y + .22, -.02, .035, 1.0, .035, { ...gold(k), R: .017, r: .015 }); S.slab(-2.92, y, -.02, .30, .035, .035, { ...gold(k), R: .017, r: .015 }); }
      S.slab(x, y, z, w, .82, .16, { m: 0, c: mix(c.panel, c.green, (k.dark ? .30 : .16) * clamp(on)), e: mix(c.edge, c.gold, now), R: .22, r: .06, a: .97 }); S.mark(PIC, x - w / 2 + 2.66, y, z + .09, 3.55, .66, { q: e.uv["t" + i] });
      S.mark(BAR, x - w / 2 + 2.28, y - .24, z + .095, 2.62, .115, { c: mix(c.info, c.green, clamp(on)), c2: c.onPanel, a2: .15, v: prog });
      const bx = x - w / 2 + .48; S.slab(bx, y, z + .08, .48, .48, .08, hollow(k, .13)); done(S, k, bx, y, z + .2, .29, on); burst(S, k, bx, y, z + .4, (q - at(i)) / .8, .9, 7); });
    S.pop();
  },
  guide: (t) => { const q = t % FULL, i = clamp(Math.floor((q) / EACH), 0, 5), nod = q > .75 + 4 * EACH + .3 && q < FULL - .9; return { x: 2.36, y: .10, z: 2.4, s: .80, look: nod ? [-.2, .7] : [-.75, .75 - i * .22], point: nod ? 0 : .35 + .55 * hold((q - .75 + EACH) % EACH, EACH - .5, EACH, .2), wave: nod ? 1 : 0, mood: nod ? "talk" : "idle" }; },
};

// ── tick what has arrived: boxes come along the belt, pass under the arch of light, and the list above gets its tick ──
const GOODS = [["Computers", "info"], ["Desks", "gold"], ["Projectors", "violet"], ["Lab benches", "rose"]], STEP_ = 2.2, GATE = -.42, REST = 1.12, GAP = 2.75;
export const deliver = {
  still: 6.15,
  pics(add, k) {
    const ink = k.hex.onPanel; GOODS.forEach(([n], i) => add("g" + i, 420, 88, (g, w, h) => say(g, n, 6, h / 2, 48, ink, word(k, 620))));
    ["screen", "desk", "projector", "flask"].forEach((s, i) => add("b" + i, 150, 150, (g, w, h) => icon(g, s, w / 2, h / 2, 104, inkOn(k.c[GOODS[i][1]]), 1.8)));
    add("head", 480, 84, (g, w, h) => say(g, "Deliverables", 4, h / 2, 60, ink, word(k, 700)));
  },
  paint(S, k, t, e) {
    const c = k.c, n = GOODS.length, loop = STEP_ * (n + 1.2), q = t % loop, back = step(q, loop - .8, loop - .1), at = (i) => 1.15 + i * STEP_, moved = Math.floor((q - 1.15) / STEP_) + step(((q - 1.15) / STEP_) % 1 + (q < 1.15 ? 1 : 0), .42, 1);   // how many places the belt has moved on
    S.shade(0, .9, 7.6, 2.6, 1, 0, .3);
    // the list on the wall
    S.push(.35, 5.62 + wave(t, 6) * .03, -1.5, { rx: -.03 }); S.glow(0, 0, -.4, 4, c.info, k.dark ? .4 : .2, { h: 2.8, add: k.dark }); S.slab(0, 0, 0, 6.3, 4.15, .20, { m: 0, c: c.panel, e: c.edge, R: .30, r: .07, a: .96 }); S.mark(PIC, -1.02, 1.58, .12, 3.54, .62, { q: e.uv.head });
    GOODS.forEach(([, col], i) => { const y = .86 - i * .82, on = pop(q, at(i) + .45, .8) * (1 - back), now = hold(q, at(i) + .3, at(i) + 1.5, .3); S.slab(0, y, .13 + now * .16, 5.8, .68, .10, { m: 0, c: mix(mix(c.panel, c.onPanel, k.dark ? .07 : .03), c.green, .34 * clamp(on)), e: mix(c.edge, c.gold, now), R: .20, r: .04, a: .97 }); S.ball(-2.48, y, .30 + now * .16, .15, { c: c[col] }); S.mark(PIC, -.62, y, .20 + now * .16, 3.05, .64, { q: e.uv["g" + i] });
      S.slab(2.36, y, .20 + now * .16, .46, .46, .06, hollow(k, .12)); done(S, k, 2.36, y, .34 + now * .16, .29, on); burst(S, k, 2.36, y, .6, (q - at(i) - .45) / .8, .9, 7); });
    S.pop();
    // the belt
    S.slab(0, .84, .9, 8.6, .20, 2.0, { m: 2, c: k.dark ? mix(c.deep, c.panel, .22) : mix(c.sheetEdge, c.edge, .35), e: c.edge, R: .10, r: .08 }); for (const z of [-.12, 1.92]) S.slab(0, .92, z, 8.7, .12, .10, { ...gold(k), R: .05, r: .045 });
    for (let i = 0; i < 9; i++) { const x = (((i * .98 + moved * GAP) % 8.82) + 8.82) % 8.82 - 4.41; S.slab(x, .945, .9, .06, .02, 1.86, { m: 3, c: k.dark ? mix(c.edge, [0, 0, 0], .45) : mix(c.edge, WHITE, .25), R: .02, r: .008 }); } for (const x of [-3.0, 0, 3.0]) for (const z of [.1, 1.7]) S.post(x, 0, z, .09, .76, { ...gold(k), r: .04 });
    // the arch: its light turns green when something has arrived
    const hit = GOODS.reduce((m, _, i) => Math.max(m, hold(q, at(i) + .1, at(i) + 1.1, .3)), 0), lit = mix(mix(c.gold, WHITE, .35), c.green, hit), arch = () => { const p = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 - i / 14); p.push([Math.cos(a) * 1.02, 1.36 + Math.sin(a) * 1.02, 0]); } return [[-1.02, 0, 0], [-1.02, .7, 0], ...p, [1.02, .7, 0], [1.02, 0, 0]]; };
    S.push(GATE, .92, .9, { ry: Math.PI / 2 - .42 }); S.tube("gate", arch, .12, { ...gold(k), steps: 3 }); S.tube("gatelight", () => arch().map(([x, y, z]) => [x * .87, y === 0 ? 0 : 1.36 + (y - 1.36) * .87, z]), .05, { m: 3, c: lit, steps: 3 }); S.mark(DOOR, 0, 1.19, 0, 1.84, 2.38, { c: lit, c2: mix(lit, WHITE, .2), a: (k.dark ? .34 : .42) + .22 * hit, v: .5 }); S.pop(); S.glow(GATE, 2.0, .7, 1.9, lit, .45 + .4 * hit, { add: k.dark });
    // what comes along on it
    for (let i = 0; i < n; i++) { const tt = q - at(i), x = REST + (moved - i) * GAP; if (x < -5.4 || x > 5.4) continue;
      const col = c[GOODS[i][1]], yb = .96; S.push(x, yb, .9, { ry: -.30 }); S.slab(0, .56, 0, 1.20, 1.12, 1.12, { m: 0, c: col, R: .12, r: .07, a: 1, pic: e.uv["b" + i], pa: .95 }); S.slab(0, 1.13, 0, 1.22, .05, .22, { ...gold(k), R: .02, r: .02 }); S.pop(); const s = pop(tt, .1, .7) * (1 - step(tt, 1.7, 2.1)); done(S, k, x, yb + 1.62 + wave(t, 2.6) * .03, .9, .36, s, wave(t, 3) * .25); if (s > .05) S.glow(x, yb + 1.62, .8, .9, c.green, .6 * s, { add: k.dark }); }
  },
  guide: (t) => { const q = t % (STEP_ * 5.2), hit = hold((q - 1.15 + STEP_) % STEP_, .1, 1.3, .3) * (q > 1.1 && q < 9.4 ? 1 : 0); return { x: -2.72, y: 1.02, z: -.35, s: .84, look: [.62, lerp(-.15, .55, hit)], wave: hit, mood: hit > .5 ? "talk" : "idle", shadow: 0 }; },
};

// ── the PMO asks, you answer: a letter comes out of the PMO's doorway, opens into a short form, and flies back answered ──
const TRIP = 9.4, HOME = [2.18, 4.86, -1.5], DESK = [-.12, 2.62, 1.0], CHIPS = [["On track", "green"], ["At risk", "amber"], ["Delayed", "red"]];
export const answer = {
  still: 5.0, tall: 1024,
  pics(add, k) {
    const ink = k.hex.onPanel; nameTag(add, k, "PMO", k.hex.gold, 96); nameTag(add, k, "You", k.hex.info, 96); add("ask", 720, 90, (g, w, h) => say(g, "How is the project going?", 6, h / 2, 48, ink, { ...word(k, 680), max: w - 12 })); CHIPS.forEach(([n]) => add(n, 260, 88, (g, w, h) => say(g, n, w / 2, h / 2, 42, "#FFFFFF", { ...word(k, 680), align: "center", max: w - 30 })));
    CHIPS.forEach(([n]) => add(n + "0", 260, 88, (g, w, h) => say(g, n, w / 2, h / 2, 42, ink, { ...word(k, 600), align: "center", max: w - 30 }))); add("send", 420, 92, (g, w, h) => { say(g, "Send", w / 2 - 22, h / 2, 48, k.dark ? "#1B1204" : "#FFFFFF", { ...word(k, 700), align: "center" }); icon(g, "mail", w / 2 + 80, h / 2, 50, k.dark ? "#1B1204" : "#FFFFFF", 2); });
    add("words", 720, 80, (g, w, h) => say(g, "The walls are up. Painting is next.", 8, h / 2, 40, ink, { ...word(k, 520), max: w - 16 }));
  },
  paint(S, k, t, e) {
    const c = k.c, q = .5 + t % (TRIP - .5), open = out(q, 2.1, 2.9) * (1 - step(q, 6.5, 7.1)), go = step(q, .7, 2.0), ret = step(q, 7.0, 8.3), got = step(q, 8.2, 8.5) * (1 - step(q, 9.0, TRIP)), shine = Math.max(hold(q, .15, 1.5), got);
    // the PMO: a small lit doorway on a high plinth
    S.shade(HOME[0], HOME[2], 3.0, 2.4, 1); S.pool(HOME[0], HOME[2] + 1.4, 2.6, c.gold, .5 + .4 * shine, { add: k.dark }); S.post(HOME[0], 0, HOME[2], 1.42, .22, { ...gold(k), r: .08 }); S.post(HOME[0], .2, HOME[2], 1.20, HOME[1] - .4, { m: 2, c: k.dark ? c.panel : c.sheet, e: c.edge, r: .10 }); S.post(HOME[0], HOME[1] - .2, HOME[2], 1.42, .20, { ...gold(k), r: .07 });
    S.push(HOME[0], HOME[1], HOME[2] + .15, { s: .62 }); doorway(S, k, 0, 2.3, 4.0, t, .35 + .65 * shine, { id: "pmo" }); S.pop(); plate(S, k, e.uv.PMO, HOME[0], HOME[1] - .14, HOME[2] + 1.36, { h: .58, lit: shine });
    // your side: a low plinth where the letter lands
    const [dx, , dz] = [DESK[0] - 1.05, 0, DESK[2] - .3], here = Math.max(hold(q, 1.7, 7.2), .25); S.shade(dx, dz, 3.4, 2.6, 1); S.pool(dx, dz + 1.2, 2.6, c.info, .6 * here, { add: k.dark }); S.post(dx, 0, dz, 1.62, .18, { ...gold(k), r: .07 }); S.post(dx, .16, dz, 1.46, .34, { m: 2, c: k.dark ? c.panel : c.sheet, e: c.info, r: .10 }); S.post(dx, .48, dz, 1.54, .12, { ...gold(k), r: .05 }); S.glow(dx, 1.0, dz, 1.7, c.info, .4 * here, { h: .8, add: k.dark }); plate(S, k, e.uv.You, dx, .34, dz + 1.62, { h: .54, lit: here - .25 });
    // the form it becomes
    if (open > .02) { const s = .25 + .75 * open; S.layer(); S.push(DESK[0], DESK[1] + .15 * wave(t, 6) * .3, DESK[2], { rx: -.10 - (1 - open) * 1.1, s }); S.glow(0, 0, -.5, 4.3, c.info, .5 * open, { h: 3.1, add: k.dark }); S.slab(0, 0, 0, 6.35, 3.7, .20, { m: 0, c: c.panel, e: mix(c.edge, c.gold, .4), R: .30, r: .07, a: .98 }); S.mark(PIC, -.02, 1.34, .12, 5.7, .71, { q: e.uv.ask });
      const chose = pop(q, 3.6, .6); CHIPS.forEach(([n, col], i) => { const x = -2.0 + i * 2.0, me = i ? 0 : chose; S.slab(x, .50, .13 + me * .12, 1.82, .80, .12, { m: 0, c: mix(mix(c.panel, c.onPanel, .09), under(c[col]), me), e: mix(c.edge, c[col], .5 + .5 * me), R: .38, r: .05, pic: e.uv[me > .5 ? n : n + "0"], s: 1 + me * .06 }); if (me > .1) S.glow(x, .50, .1, 1.3, c[col], .6 * me, { h: .7, add: k.dark }); });
      S.slab(0, -.42, .10, 5.82, .80, .06, hollow(k, .20)); const wr = step(q, 4.1, 5.1); if (wr > .01) { const uv = e.uv.words, W = 5.35; S.mark(PIC, -W / 2 + W * wr / 2, -.42, .15, W * wr, .60, { q: [uv[0], uv[1], uv[2] * wr, uv[3]] }); if (wr < 1) S.slab(-W / 2 + W * wr + .05, -.42, .16, .04, .5, .02, { m: 3, c: c.gold, R: .02, r: .008 }); }
      const press = hold(q, 5.7, 6.2, .15), ready = step(q, 5.1, 5.4); S.glow(0, -1.32, .1, 2.2, k.dark ? c.gold : c.blueDeep, .5 * ready, { h: .8, add: k.dark }); S.slab(0, -1.32, .16 - press * .08, 3.3, .82, .16, { m: 0, c: k.dark ? c.gold : c.blueDeep, R: .40, r: .06, pic: e.uv.send, dim: .72 + .28 * ready + .1 * press, s: 1 - press * .05 }); S.pop(); }
    // the letter on its way, with a line of light behind it
    const fly = (u) => [lerp(HOME[0], DESK[0], u), lerp(HOME[1] + 1.1, DESK[1] + .3, u) + Math.sin(Math.PI * u) * 1.0, lerp(HOME[2] + .7, DESK[2] + .4, u) + Math.sin(Math.PI * u) * 1.6], out_ = q < 2.6, u = out_ ? go : 1 - ret, seen = out_ ? step(q, .45, .8) * (1 - step(q, 2.1, 2.5)) : step(q, 6.6, 7.0) * (1 - step(q, 8.1, 8.4));
    if (seen > .02) { const [x, y, z] = fly(u), moving = out_ ? hold(q, .7, 2.0) : hold(q, 7.0, 8.3); for (let i = 1; i < 12; i++) { const [a, b, d] = fly(clamp(u + (out_ ? -1 : 1) * i * .035)); S.mark(GLOW, a, b, d, .9 - i * .05, .9 - i * .05, { c: out_ ? c.gold : c.green, a: .5 * moving * (1 - i / 12), face: "cam", add: k.dark }); }
      S.glow(x, y, z - .2, 1.6, out_ ? c.gold : c.green, .6 * seen, { add: k.dark }); letter(S, k, x, y, z, seen * (.72 + .3 * u), { ry: moving * (out_ ? .5 : -.5) + wave(t, 2) * .1, rz: moving * (out_ ? -.16 : .16) }, out_ ? c.gold : c.green); }
    burst(S, k, HOME[0], HOME[1] + 1.2, HOME[2] + 1.2, (q - 8.2) / 1.0, 1.7, 11); done(S, k, HOME[0] + .92, HOME[1] + 2.35, HOME[2] + .9, .36, pop(q, 8.25, .7) * (1 - step(q, 9.0, TRIP)));
  },
  guide: (t) => { const q = .5 + t % (TRIP - .5); return { x: -2.42, y: 5.0 + wave(t, 5) * .07, z: .1, s: .86, look: q < 2.1 ? [.75, lerp(.2, -.4, step(q, .7, 2))] : q < 6.8 ? [.35, -.85] : [.75, lerp(-.5, .1, step(q, 7, 8.3))], mood: q > 8.2 ? "talk" : "idle", wave: Math.max(hold(q, .2, 1.4), hold(q, 8.2, 9.3)) * .9, shadow: 0 }; },
};
function letter(S, k, x, y, z, s, o, seal) { const c = k.c; S.push(x, y, z, { ...o, s }); S.slab(0, 0, 0, 1.9, 1.26, .10, { m: 5, c: k.dark ? c.sheet : WHITE, e: c.sheetEdge, R: .08, r: .03 }); for (const d of [-1, 1]) S.slab(d * .46, .16, .065, 1.16, .035, .012, { m: 3, c: c.sheetEdge, R: .015, r: .005, rz: d * .56 }); S.slab(0, -.10, .08, .40, .40, .09, { m: 1, c: seal, R: .20, r: .04 }); S.pop(); }

// ── messages in one place: the PMO and a manager write to each other, and the talk moves up as it grows ──
const TALK = [[0, "How is the lift going?"], [1, "Installed and tested."], [0, "Good news, thank you."], [1, "Handover is next week."], [0, "We will be there."], [1, "See you on site."]], PACE = 2.5, LINE = 1.32;
export const updates = {
  still: 9.55,
  pics(add, k) {
    TALK.forEach(([who, s], i) => { const h = 104, st = word(k, 600), w = Math.ceil(wide(s, 47, st) + 64); add("m" + i, w, h, (g) => say(g, s, 32, h / 2, 47, who ? "#FFFFFF" : k.hex.onPanel, st)); });
    add("PMO", 120, 120, (g, w, h) => say(g, "PMO", w / 2, h / 2, 42, k.dark ? "#1B1204" : "#FFFFFF", { ...word(k, 750), align: "center" })); add("You", 120, 120, (g, w, h) => say(g, "You", w / 2, h / 2, 44, "#FFFFFF", { ...word(k, 700), align: "center" }));
  },
  paint(S, k, t, e) {
    const c = k.c, tt = t + PACE * 2.35, n = Math.floor(tt / PACE), q = tt / PACE - n, up = n + step(q, .30, .55), mine = under(k.key === "signal" ? c.info : k.dark ? c.blueDeep : c.blue);
    S.shade(0, -.4, 6.6, 2.4, 1, .3); S.pool(0, 1, 3.6, (n % 2 ? c.info : c.gold), .5, { add: k.dark });
    // the pane they appear on
    S.glow(0, 4.6, -1.2, 4.8, c.info, k.dark ? .40 : .16, { h: 4, add: k.dark }); S.slab(0, 4.62, -.75, 7.3, 6.25, .20, { m: 0, c: k.dark ? mix(c.deep, c.panel, .55) : mix(c.panel, c.edge, .14), e: c.edge, R: .40, r: .08, a: k.dark ? .72 : .80 }); for (const d of [-1, 1]) { S.post(d * 2.9, 0, -.85, .07, 1.6, { ...gold(k), r: .04 }); S.post(d * 2.9, 0, -.85, .36, .11, { ...gold(k), r: .05 }); }
    for (let i = n - 4; i <= n; i++) { if (i < 0) continue; const [who, s] = TALK[i % TALK.length], uv = e.uv["m" + i % TALK.length], y = 2.50 + (up - i) * LINE, fresh = i === n ? pop(q, .45, .34) : 1, gone = 1 - step(y, 6.75, 7.35); if (fresh * gone < .02) continue;
      const h = .98, w = h * (uv ? uv.wide : 4), d = who ? 1 : -1, x = d * (2.62 - w / 2), sway = wave(t, 5.2, i * .27) * .03; if (i === n) S.glow(x, y, -.2, w * .7, who ? c.info : c.gold, .7 * fresh * (1 - step(q, .8, 1)), { h: 1.1, add: k.dark });
      S.slab(d * 3.12, y, .02, .84 * fresh, .84 * fresh, .16, { m: 0, c: who ? mine : k.dark ? c.gold : under(c.goldDeep, .22), R: .42, r: .06, a: gone, pic: e.uv[who ? "You" : "PMO"], pa: gone }); S.slab(x, y + sway, .1, w, h, .18, { m: 0, c: who ? mine : c.panel, e: who ? mix(mine, WHITE, .5) : mix(c.edge, c.gold, .55), R: .36, r: .07, a: .98 * gone, pic: uv, pa: gone, s: fresh }); S.slab(d * 2.60, y - .26 + sway, .06, .30, .30, .12, { m: 0, c: who ? mine : c.panel, e: c.edge, R: .05, r: .04, rz: .78, a: gone, s: fresh }); }
    // somebody is writing
    const typing = hold(q, .0, .50, .08), next = TALK[n % TALK.length][0], dx = next ? 1 : -1; if (typing > .02 && t > .2) { S.slab(dx * 1.80, 2.50, .1, 1.5, .78, .16, { m: 0, c: next ? mine : c.panel, e: c.edge, R: .38, r: .06, s: typing }); for (let i = 0; i < 3; i++) S.ball(dx * 1.80 + (i - 1) * .34, 2.50 + Math.max(0, wave(t, .8, -i * .14)) * .13, .30, .10 * typing, { c: next ? WHITE : c.gold }); }
    // and the other side is told by email
    const m = clamp((q - .62) / .38), at = clamp(m); if (m > 0 && TALK[n % TALK.length][0] === 1) { const u = step(at, 0, 1), x = lerp(1.0, -3.0, u), y = 2.50 + Math.sin(Math.PI * u) * 1.1, z = 1.5; S.glow(x, y, z - .1, .9, c.gold, .7 * Math.sin(Math.PI * at), { add: k.dark }); letter(S, k, x, y, z, .42 * Math.sin(Math.PI * at) ** .5, { rz: wave(at, 1) * .2, ry: .4 }, c.gold); }
  },
  guide: (t) => { const tt = t + PACE * 2.35, n = Math.floor(tt / PACE), q = tt / PACE - n, side = TALK[n % TALK.length][0]; return { x: 0, y: .10, z: 2.3, s: .80, look: [lerp(side ? -.5 : .5, side ? .5 : -.5, step(q, 0, .3)), .75], wave: side && q > .5 ? hold(q, .5, 1, .1) * .7 : 0, mood: "idle" }; },
};

// ── dates and photos: the year on the wall, and the photos from the site in front of it ──
const SHOW = 2.6, SHOTS = 5;
export const dates = {
  still: 3.4, tall: 1140,
  pics(add, k) { calendar.pics(add, k); for (let i = 0; i < 4; i++) add("ph" + i, 400, 310, (g, w, h) => photo(g, i, 0, 0, w, h, 10)); add("play", 120, 120, (g) => { g.fillStyle = k.dark ? k.hex.deep : "#FFFFFF"; g.strokeStyle = g.fillStyle; g.lineWidth = 9; g.lineJoin = "round"; const p = new Path2D("M47 37L85 60L47 83Z"); g.fill(p); g.stroke(p); }); },
  paint(S, k, t, e) {
    const c = k.c; calendar.paint(S, k, t, e, { late: false, y: 5.78 });
    // a fan of photographs; one after the other comes up out of it
    S.shade(.8, 1.4, 5.0, 1.8, .9, .2, .5); S.pool(.8, 2, 3, c.gold, .4, { add: k.dark }); const n = Math.floor(t / SHOW), q = t / SHOW - n, me = n % SHOTS, fan = out(t, .2, 1.5);
    for (let i = 0; i < SHOTS; i++) { const lift = i === me ? hold(q, .10, .98, .18) : 0, a = (i - 2) * -.21 * fan + wave(t, 5, i * .2) * .012, r = 4.5, x = .50 - Math.sin(a) * r * (1 - lift), y = -2.72 + Math.cos(a) * r + lift * 1.05, z = 1.0 + i * .16 + lift * 1.35; if (lift > .02) S.glow(x, y, z - .3, 2.2, c.gold, .55 * lift, { h: 1.8, add: k.dark });
      S.push(x, y, z, { rz: a * (1 - lift), rx: -.12, s: 1 + lift * .28 }); S.slab(0, 0, 0, 2.46, 2.02, .07, { m: 5, c: WHITE, e: c.sheetEdge, R: .10, r: .025 }); S.slab(0, 0, .045, 2.27, 1.76, .02, { m: 5, c: WHITE, R: .06, r: .006, pic: e.uv["ph" + i % 4], dim: k.dark ? .82 + .18 * lift : 1 });
      if (i === 2) { S.slab(0, .05, .12, .62, .62, .10, { m: 0, c: c.gold, R: .31, r: .04, pic: e.uv.play }); } S.pop(); }
  },
  guide: (t) => ({ x: -2.80, y: .12, z: 1.9, s: .74, look: t < 2 ? [.3, .7] : [.72, .15 + .3 * wave(t, SHOW * 2)], point: hold(t % SHOW, .2, 2.4, .3) * .4 }),
};
