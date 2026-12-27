// The phone tour's pictures of the portal's pages (see scenesShared.js for how a picture works).
import { BAR, BEAM, DISC, GLOW, HEART, PIC, PULSE, RING, SPARK } from "./stage.js";
import { bot, box, circle, clamp, facing, hash, hold, icon, lerp, nameTag, out, plate, pop, say, sheen, step, TAU, wave, wide } from "./props.js";
import { css, inkOn, mix } from "./look.js";
import { hero, lines, looks, photo, portal, tint } from "./drawings.js";

const WHITE = [1, 1, 1], gold = (k) => ({ m: 1, c: k.c.gold }), word = (k, weight = 650) => ({ font: k.body, weight });

// ── inside a project: its page comes apart into layers of glass, and each steps forward in turn ──
const TILES = [["head", 0, 2.36, 4.5, 1.62], ["note", 0, .70, 4.5, 1.34], ["dates", -1.17, -.92, 2.16, 1.56], ["files", 1.17, -.92, 2.16, 1.56], ["photos", 0, -2.62, 4.5, 1.62]];
export const project = {
  still: 4.1,
  pics(add, k, { role }) {
    const ink = k.hex.onPanel, soft = css(k.c.onPanel, .34), head = (g, name, sign, h) => { icon(g, sign, h * .19, h * .19, h * .21, k.hex[k.dark ? "gold" : "goldDeep"], 2.1); say(g, name, h * .35, h * .195, h * .165, ink, word(k)); };
    add("head", 720, 260, (g, w, h) => { tint(g, w, h, ...(k.key === "dark" ? ["#2D6BAA", "#123A66"] : hero(k)), 22); for (const r of [70, 92, 118]) { g.strokeStyle = css(k.c.gold, .4); g.lineWidth = 3; g.beginPath(); g.arc(w - 130, h, r, Math.PI, TAU); g.stroke(); } box(g, 34, 44, 170, 16, 8, "rgba(255,255,255,.55)"); box(g, 34, 84, 380, 38, 12, "#FFFFFF"); box(g, 34, 138, 260, 22, 9, "rgba(255,255,255,.75)"); box(g, 34, 180, 226, 54, 27, "rgba(255,255,255,.16)"); g.fillStyle = k.hex.green; g.beginPath(); g.arc(62, 207, 11, 0, TAU); g.fill(); say(g, "Approved", 86, 207, 33, "#FFFFFF", word(k)); });
    add("note", 720, 214, (g, w, h) => { if (role === "project_manager") { head(g, "Plan", "list", 250); for (let i = 0; i < 3; i++) { box(g, 34, 90 + i * 40, 24, 24, 7, i < 2 ? k.hex.green : soft); if (i < 2) icon(g, "tick", 46, 102 + i * 40, 20, "#FFFFFF", 3.4); box(g, 76, 96 + i * 40, [420, 340, 470][i], 14, 7, soft); } } else { head(g, "AI brief", "spark", 250); lines(g, 34, 100, w - 74, 3, 16, soft, 2.4); } });
    add("dates", 350, 250, (g, w, h) => { head(g, "Dates", "calendar", 250); [[0, .55, "info"], [.22, .5, "green"], [.45, .55, "gold"]].forEach(([a, b, c], i) => box(g, 26 + a * (w - 52), 100 + i * 44, b * (w - 52), 24, 12, k.hex[c])); });
    add("files", 350, 250, (g, w, h) => { head(g, "Documents", "file", 250); ["info", "rose", "green"].forEach((c, i) => { const x = 30 + i * 102; box(g, x, 100, 84, 118, 10, "#FFFFFF"); box(g, x, 100, 84, 26, 10, k.hex[c]); box(g, x, 116, 84, 10, 0, k.hex[c]); lines(g, x + 12, 142, 60, 4, 7, "rgba(30,60,100,.35)"); }); });
    add("photos", 720, 260, (g, w, h) => { head(g, "Site photos", "photo", 250); for (let i = 0; i < 3; i++) photo(g, [0, 3, 1][i], 26 + i * 226, 96, 214, 144, 14); });
  },
  paint(S, k, t, e) {
    const c = k.c, turn = Math.floor(t / 1.7), q = t / 1.7 - turn, apart = out(t, .1, 1.5); S.shade(.65, -.6, 5.2, 2.4, .9, .3); S.pool(.4, .8, 3.2, c.info, .4, { add: k.dark });
    S.push(.72, 4.14 + wave(t, 6) * .05, -.9, { ry: -.40 + wave(t, 9) * .05, rx: -.07, rz: .02, s: 1.04 });
    S.glow(0, 0, -.8, 4.4, c.blue, k.dark ? .45 : .2, { h: 5, add: k.dark }); S.slab(0, 0, 0, 5.0, 7.3, .16, { m: 2, c: k.dark ? c.raised : c.sheet, e: c.edge, R: .34, r: .07 });
    TILES.forEach(([id, x, y, w, h], i) => { const me = turn % 5 === i ? hold(q, .02, .98, .28) : 0, z = .22 + apart * (.40 + .12 * ((i * 2) % 5)) + me * .95 + wave(t, 5, i * .19) * .05;
      if (me > .02) S.glow(x, y, z - .25, w * .62, c.gold, .55 * me, { h: h * .95, add: k.dark });
      S.slab(x, y, z * .45, w * .96, h * .94, .03, { m: 3, c: k.dark ? [0, .02, .06] : c.blue, a: k.dark ? .34 : .07, R: .2, r: .015 }); S.slab(x, y, z, w, h, .14, { m: 0, c: c.panel, e: mix(c.edge, c.gold, me), R: .22, r: .05, a: k.dark ? .95 : .98, pic: e.uv[id], s: 1 + me * .05 });
      if (id === "head") { S.mark(RING, x + 1.50, y - .02, z + .11, 1.22, 1.22, { c: c.gold, c2: WHITE, a2: .22, k: .10, v: .74 * out(t, .5, 2.2), s: 1 + me * .05 }); } });
    S.pop();
  },
  guide: (t) => ({ x: -2.72, y: .12, z: 2.0, s: .70, look: [.60, .55 - .22 * (Math.floor(t / 1.7) % 5)], point: hold(t % 1.7, .1, 1.5, .3) * .5 }),
};

// ── open past projects: the folders of earlier years; one rises, opens and says how far it is ──
const YEARS = ["FY 23-24", "FY 24-25", "FY 25-26"], ROUND = 7.5, DRAWN = 3;                                          // the folder that comes out: the oldest year, its tab at the left and what is said about it at the right
export const past = {
  still: 4.4,
  pics(add, k) {
    YEARS.forEach((y, i) => add(y, 250, 92, (g, w, h) => say(g, y, w / 2, h / 2, 46, inkOn([k.c.violet, k.c.info, k.c.gold][i]), { ...word(k, 700), align: "center", max: w - 24 })));
    add("open", 720, 496, (g, w, h) => { const ink = k.hex.sheetInk; box(g, 34, 40, 330, 30, 12, ink); box(g, 34, 86, 200, 16, 8, `${ink}66`); say(g, "Budget", 36, 206, 38, ink, word(k)); say(g, "Status", 36, 350, 38, ink, word(k)); });
    add("pct", 200, 90, (g, w, h) => say(g, "90%", w / 2, h / 2, 62, k.hex.sheetInk, { ...word(k, 720), align: "center" }));
    add("front", 900, 250, (g, w, h) => { const ink = inkOn(k.c.gold); g.strokeStyle = `${ink}3A`; g.lineWidth = 3; g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 20); g.stroke(); box(g, 60, 56, 380, 138, 12, k.hex.sheet); lines(g, 88, 84, 320, 3, 16, `${k.hex.sheetInk}70`, 2.1); lines(g, 520, 84, 310, 3, 14, `${ink}3A`, 2.4); });
    const words = "Work is nearly done."; add("say", 400, 96, (g, w, h) => say(g, words, w / 2, h / 2, 34, k.hex.onPanel, { ...word(k), align: "center", max: w - 40 }));
  },
  paint(S, k, t, e) {
    const c = k.c, q = t % ROUND, up = out(q, .15, 1.3) * (1 - step(q, 6.5, 7.4)), open = step(q, 1.0, 1.9) * (1 - step(q, 6.0, 6.7)), cols = [c.violet, c.info, c.gold];
    S.shade(0, .2, 7.2, 4.2, 1, 0, .4); S.pool(0, 2.2, 3.8, cols[DRAWN % 3], .5, { add: k.dark });
    // the rack they stand in, each year a step higher than the one before it
    S.slab(0, .13, .15, 7.3, .26, 4.3, { m: 2, c: k.dark ? c.deep : c.sheet, e: c.edge, R: .18, r: .10 }); for (const d of [-1, 1]) { S.slab(d * 3.62, .62, .15, .10, .10, 4.2, { ...gold(k), R: .05, r: .045 }); for (const z of [-1.8, 2.1]) S.post(d * 3.62, .2, z, .06, .5, { ...gold(k), R: .06 }); } S.slab(0, .62, 2.24, 7.3, .10, .10, { ...gold(k), R: .05, r: .045 });
    for (let i = 0; i < 6; i++) { const yr = i % 3, mine = i === DRAWN, x = (yr - 1) * .10, y = .26 + (5 - i) * .40, z = -1.55 + i * .66; if (mine && up > .02) continue; folder(S, k, cols[yr], x, y, z, i > 2 && e.uv[YEARS[yr]], yr, wave(t, 5.4, i * .13) * .012 - .04, i === 5 && e.uv.front); }
    if (up > .02) { // the one that has been drawn
      const yr = DRAWN % 3, col = cols[yr]; S.push(lerp((yr - 1) * .10, .98, up), lerp(.26 + (5 - DRAWN) * .40, 3.92, up) + wave(t, 5) * .05 * up, lerp(-1.55 + DRAWN * .66, .9, up), { rx: -.04, ry: -.10 * open, s: lerp(1, 1.02, up) }); S.glow(0, 1.8, -.6, 3.4, col, .6 * up, { h: 3.3, add: k.dark });
      S.slab(0, 1.70, 0, 4.9, 3.4, .10, { m: 0, c: col, R: .20, r: .045, a: .97 }); S.slab((yr - 1) * 1.55, 3.52, 0, 1.6, .60, .10, { m: 0, c: col, R: .16, r: .045, pic: e.uv[YEARS[yr]] });
      S.slab(0, 1.74, .08, 4.5, 3.1, .05, { m: 5, c: c.sheet, e: c.sheetEdge, R: .10, r: .02, pic: e.uv.open }); const ink = c.sheetInk, go = out(q, 1.7, 3.2);
      S.mark(RING, 1.12, 2.02, .12, 1.95, 1.95, { c: c.green, c2: ink, a2: .12, k: .10, v: .90 * go }); S.mark(PIC, 1.12, 2.02, .13, 1.22, .55, { q: e.uv.pct, a: step(q, 2.4, 3.0) }); S.mark(BAR, -1.10, 1.52, .12, 1.85, .24, { c: c.gold, c2: ink, a2: .12, v: .94 * go }); S.mark(BAR, -1.10, .62, .12, 1.85, .24, { c: c.green, c2: ink, a2: .12, v: .90 * go });
      S.push(0, .06, .16, { rx: -open * 1.36 }); S.slab(0, 1.52, 0, 4.9, 3.04, .10, { m: 0, c: mix(col, WHITE, k.dark ? .04 : .08), R: .20, r: .045, a: 1 - .05 * open }); S.pop();
      const s = pop(q, 3.3, .8) * (1 - step(q, 5.9, 6.3)); if (s > .02) { S.slab(.92, 3.70 + wave(t, 3.4) * .04, .7, 3.0, .74, .16, { m: 0, c: c.panel, e: c.gold, R: .36, r: .06, pic: e.uv.say, s }); S.glow(.92, 3.70, .5, 2, c.gold, .4 * s, { h: 1, add: k.dark }); }
      S.pop(); }
  },
  guide: (t) => ({ x: -2.55, y: 4.0 + wave(t, 5) * .06, z: 1.2, s: .78, look: [.62, t % ROUND < 1.2 ? -.4 : .1], point: 0, wave: hold(t % ROUND, .1, 1.6), shadow: .2 }),
};
function folder(S, k, c, x, y, z, uv, i, rx, front) { S.push(x, y, z, { rx }); S.slab(0, 1.12, 0, 6.5, 2.24, .09, { m: 0, c, R: .18, r: .04, a: .97 }); if (uv) S.slab((i - 1) * 2.05, 2.50, 0, 1.75, .64, .09, { m: 0, c, R: .16, r: .04, pic: uv }); S.slab(.06, 1.20, .06, 6.2, 2.16, .03, { m: 5, c: k.c.sheet, R: .06, r: .012 }); S.slab(0, .98, .13, 6.5, 1.96, .07, { m: 0, c: mix(c, WHITE, .05), R: .18, r: .03, a: .94, pic: front || null }); S.pop(); }

// ── all projects: a tall case of glass cards, a shelf for each year; the assistant flies along it with a light ──
const SHELF = ["FY 26-27", "FY 25-26", "FY 24-25", "FY 23-24", "FY 22-23"], STOP = [[1, 6], [3, 2], [0, 3], [2, 7], [4, 5]], STAY = 3.4;
const shelfAt = (r, i) => [-1.62 + i * .57, 6.32 - r * 1.44];
export const all = {
  still: 2.5,
  pics(add, k) { SHELF.forEach((s) => nameTag(add, k, s, null, 84)); add("card", 480, 250, (g, w, h) => { const ink = k.hex.onPanel; box(g, 30, 34, 270, 28, 10, ink); box(g, 30, 78, 180, 16, 8, css(k.c.onPanel, .5)); lines(g, 30, 128, 250, 3, 14, css(k.c.onPanel, .34), 2.4); }); },
  paint(S, k, t, e) {
    const c = k.c, cols = [c.info, c.violet, c.green, c.gold, c.cyan, c.rose], n = Math.floor(t / STAY), q = t / STAY - n, now = STOP[n % 5], go = hold(q, .18, .96, .16), [lx, ly] = shelfAt(...now), lamp = { x: lx, y: ly + .4 };
    S.shade(.1, -.9, 7.3, 2, 1, 0, .2); S.pool(0, .8, 3.8, c.gold, .35, { add: k.dark });
    for (const d of [-1, 1]) { S.slab(d * 3.62, 3.85, -1, .16, 7.7, 1.3, { ...gold(k), R: .06, r: .05 }); S.ball(d * 3.62, 7.82, -1, .17, gold(k)); } S.slab(0, 3.9, -1.7, 7.2, 7.5, .06, { m: 2, c: k.dark ? mix(c.deep, c.panel, .3) : mix(c.sheet, c.edge, .16), R: .05, r: .02 });
    for (let r = 0; r < 5; r++) { const y = 6.32 - r * 1.44; S.slab(0, y - .09, -.95, 7.2, .12, 1.36, { m: 0, c: c.panel, e: c.edge, R: .03, r: .03, a: .92 }); S.slab(0, y - .09, -.24, 7.2, .07, .05, { ...gold(k), R: .03, r: .025 }); plate(S, k, e.uv[SHELF[r]], -2.84, y + .36, -.2, { h: .54 });
      for (let i = 0; i < 9; i++) { const [x] = shelfAt(r, i), seed = hash(r * 9.7 + i * 3.1), h = .84 + seed * .28, mine = r === now[0] && i === now[1], near = Math.exp(-(Math.pow(x - lamp.x, 2) + Math.pow((y - ly) * .8, 2)) / 1.6) * step(q, .05, .25), col = cols[Math.floor(hash(r * 5.3 + i * 7.9 + 2) * 6)]; const o = mine ? go : 0; if (o > .5) continue; S.slab(x, y + h / 2 - .02, -.95 + o * 1.2, .44, h, .92, { m: 0, c: col, R: .07, r: .04, a: .97, dim: (k.dark ? .74 : .96) + (k.dark ? .30 : .06) * near, rz: seed > .82 ? .06 : 0 }); } }
    S.layer(); S.glow(lamp.x, lamp.y, .4, 2.6, c.gold, (k.dark ? .55 : .5) * step(q, .05, .25), { add: k.dark });
    if (go > .02) { const col = cols[Math.floor(hash(now[0] * 5.3 + now[1] * 7.9 + 2) * 6)], w = step(go, .2, 1), x = lerp(lx, clamp(lx, .42, 1.15), w), y = lerp(ly + .45, ly + (now[0] < 2 ? -.15 : .55), w); S.push(x, y, lerp(.2, 1.5, go), { ry: (1 - w) * 1.35, rx: -.03 }); S.glow(0, 0, -.3, 3.1, col, .55 * w, { h: 1.9, add: k.dark }); S.slab(0, 0, 0, lerp(.9, 3.9, w), lerp(.95, 2.05, w), .16, { m: 0, c: mix(col, c.panel, w), e: mix(c.edge, col, .6), R: .22, r: .06, a: .98, pic: w > .6 ? e.uv.card : null, pa: step(w, .6, 1) }); if (w > .7) { const r = 1.15; S.mark(RING, 1.22, .06, .12, r, r, { c: col, c2: c.onPanel, a2: .18, k: .11, v: (.35 + .6 * hash(n + 3)) * step(q, .4, .7), a: step(w, .7, 1) }); } S.pop(); }
  },
  guide: (t) => { const n = Math.floor(t / STAY), q = t / STAY - n, to = (m) => { const [r, i] = STOP[((m % 5) + 5) % 5]; return [2.42, r < 2 ? .25 + r * .1 : clamp(shelfAt(r, i)[1] + 1.95, 3.6, 5.2)]; }, a = to(n - 1), b = to(n), u = step(q, 0, .3), low = STOP[n % 5][0] < 2; return { x: b[0] - Math.sin(Math.PI * u) * .2, y: lerp(a[1], b[1], u), z: 2.1, s: .74, look: [-.6, low ? .7 : -.6], point: .7, wave: 0, tilt: Math.sin(Math.PI * u) * .1, shadow: .5 }; },
};

// ── what projects bring: three glass domes, lit one after the other ──
const BRING = ["Revenue", "Student Experience", "Patient Experience"], DOME = [[1.42, 0], [1.42, .7], [1.40, 1.45], [1.30, 1.95], [1.08, 2.38], [.76, 2.67], [.38, 2.82], [.001, 2.86]];
export const benefits = {
  still: 7.2,
  pics(add, k) { BRING.forEach((b, i) => nameTag(add, k, b, [k.hex.gold, k.hex.violet, k.hex.rose][i], 88)); add("page", 300, 380, (g, w, h) => lines(g, 34, 44, w - 70, 9, 13, css(k.c.sheetInk, .30), 2.6)); },
  paint(S, k, t, e) {
    const c = k.c, cols = [c.gold, c.violet, c.rose], at = [[0, 2.42, -1.35], [-2.0, .55, 1.0], [2.0, .55, 1.0]], turn = Math.floor(t / 2.6) % 3;
    at.forEach(([x, y, z], i) => { const on = step(t, .3 + i * 1.3, 1.3 + i * 1.3), me = turn === i ? hold(t % 2.6, .1, 2.5) : 0, col = cols[i], lit = on * (.55 + .45 * me);
      S.shade(x, z, 3.0, 2.4, 1); S.pool(x, z + 1.1, 2.6, col, .75 * lit, { add: k.dark });
      S.post(x, 0, z, 1.62, .24, { ...gold(k), r: .08 }); S.post(x, .2, z, 1.40, y - .32, { m: 2, c: k.dark ? c.panel : c.sheet, e: col, r: .10 }); S.post(x, y - .16, z, 1.60, .18, { ...gold(k), r: .07 });
      S.glow(x, y + 1.3, z - .5, 2.5, col, (k.dark ? .62 : .42) * lit, { h: 2.6, add: k.dark }); S.push(x, y, z); [plant, reading, care][i](S, k, t - i * 1.3, on, me, e); S.turned("dome", DOME, { m: 6.5, c: mix(col, WHITE, k.dark ? .55 : .2), a: .16 + .12 * lit, two: true, sides: 48 }); S.pop();
      S.layer(); S.mark(GLOW, x, y + 1.2, z + 1.4, 2.4, 2.8, { c: col, a: (k.dark ? .16 : .10) * lit, face: "cam", add: k.dark }); plate(S, k, e.uv[BRING[i]], x, [1.86, .34, .34][i], [2.7, z + 1.62, z + 1.62][i], { h: .48, lit: me }); });
  },
  guide: (t) => { const n = Math.floor(t / 2.6) % 3; return { x: -2.5, y: 5.0, z: -.2, s: .82, look: [[.7, .05, .6][n], [-.45, -1, -.85][n]], shadow: 0, wave: n === 0 ? hold(t % 2.6, .3, 2) * .6 : 0 }; },
};
const LEAF = [[0, 0], [.018, .06], [.040, .20], [.048, .34], [.038, .50], [.016, .64], [0, .72]];
function plant(S, k, t) { // revenue: a little tree that bears coins
  const c = k.c, g = out(t, .2, 2.2), leaf_ = mix(c.green, [.2, .7, .3], .25), sway = wave(t, 5) * .03; const coin = { m: 2, c: k.dark ? mix(c.gold, [1, .80, .40], .5) : c.gold, e: [1, .92, .70] }; S.turned("pot", [[0, 0], [.42, 0], [.60, .42], [.64, .48], [.56, .50], [0, .46]], { ...coin, late: false }); S.push(0, .44, 0, { rz: sway });
  S.tube("stem", [[0, 0, 0], [.03, .45, 0], [-.05, .95, .02], [.04, 1.45, 0]], .055, { m: 2, c: mix(leaf_, [.35, .22, .10], .35), cut: [0, g] });
  [[.02, .52, .45], [-.02, .72, 2.65], [.0, .98, .62], [-.03, 1.18, 2.45], [.04, 1.42, 1.60]].forEach(([x, y, a], i) => { const s = pop(t, .9 + i * .22, .8); if (s > .02) S.turned("leaf", LEAF, { x, y, z: .03, rz: a - TAU / 4, ry: (i % 2 ? -.3 : .3), wide: 3.4, m: 2, c: mix(leaf_, WHITE, i % 2 ? .14 : 0), e: WHITE, s, late: false, sides: 20 }); });
  [[.66, 1.06, .2], [-.66, 1.24, .1], [.58, 1.66, .1], [-.52, 1.80, .15], [.06, 2.24, .1]].forEach(([x, y, z], i) => { const s = pop(t, 1.7 + i * .2, .8); if (s > .02) { S.slab(x, y + wave(t, 3, i * .2) * .03, z, .38, .38, .07, { ...coin, g: k.dark ? .22 : 0, R: .19, r: .03, ry: wave(t, 4.5, i * .23) * .9, s }); S.mark(SPARK, x + .08, y + .10, z + .1, .5, .5, { c: WHITE, a: .9 * Math.max(0, wave(t, 4.5, i * .23 + .12)) ** 8, face: "cam", add: true }); } }); S.pop(); }
function reading(S, k, t, on, me, e) { // student experience: an open book under a cap that floats
  const c = k.c, flip = (t * .32) % 1, f = step(flip, .3, .8); S.push(0, .52 + wave(t, 4.4) * .04, .1, { rx: -.72 }); for (const d of [-1, 1]) { S.slab(d * .56, 0, 0, 1.14, 1.50, .06, { m: 2, c: c.violet, R: .07, r: .025, ry: -d * .20 }); S.slab(d * .54, .01, .09, 1.06, 1.38, .10, { m: 5, c: WHITE, e: c.sheetEdge, R: .04, r: .03, ry: -d * .20, pic: e.uv.page }); }
  S.push(0, .01, .16, { ry: -.2 - (Math.PI - .4) * f }); S.slab(.53, 0, 0, 1.04, 1.36, .012, { m: 5, c: WHITE, R: .04, r: .005 }); S.pop(); S.pop();
  S.push(0, 1.72 + wave(t, 3.6) * .07, .1, { ry: .5 + wave(t, 7) * .35, rx: .20, rz: .04, s: .96 }); S.post(0, -.22, 0, .36, .26, { m: 2, c: c.deep, e: c.violet, r: .06 }); S.slab(0, .08, 0, 1.16, 1.16, .07, { m: 2, c: c.deep, e: c.violet, R: .05, r: .03, rx: Math.PI / 2, rz: 0 }); S.ball(0, .14, 0, .06, gold(k)); S.slab(.36, .13, .36, .03, .03, 1.0, { ...gold(k), R: .015, r: .014, ry: .78 }); S.slab(.60, -.12, .60, .07, .46, .07, { ...gold(k), R: .035, r: .03, rz: wave(t, 2.4) * .14 }); S.pop(); }
function care(S, k, t) { // patient experience: a heart that beats
  const c = k.c, b = (t * .95) % 1, s = 1 + .11 * Math.exp(-Math.pow((b - .10) / .055, 2)) + .07 * Math.exp(-Math.pow((b - .28) / .06, 2)); S.glow(0, 1.45, -.2, 1.5 * s, c.rose, .7, { add: k.dark }); S.mark(HEART, 0, 1.46 + wave(t, 4) * .03, .1, 1.66 * s, 1.66 * s, { c: c.rose, c2: WHITE, low: true }); S.mark(PULSE, 0, .40, .7, 2.1, .62, { c: k.dark ? WHITE : c.rose, k: 1.5, v: t * .5, q: [3.4, .045, 0, 0], low: true }); }

// ── the monthly report: a page turns, and the month's figures rise from the paper ──
export const report = {
  still: 4.6, wide: 1024, tall: 1140,
  pics(add, k) {
    const ink = k.hex.sheetInk; add("left", 420, 560, (g, w, h) => { tint(g, w, 176, ...(k.key === "dark" ? ["#1C5A96", "#0F3458"] : hero(k)), 0); for (const r of [54, 72, 94]) { g.strokeStyle = css(k.c.gold, .75); g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 176, r, Math.PI, TAU); g.stroke(); } say(g, "Monthly", 38, 230, 44, ink, { font: k.display, weight: 650 }); say(g, "Report", 38, 280, 44, ink, { font: k.display, weight: 650 }); box(g, 38, 316, 84, 7, 3, k.hex.gold); lines(g, 38, 352, w - 76, 6, 12, `${ink}44`, 2.5); });
    add("right", 420, 560, (g, w, h) => { box(g, 38, 42, 220, 22, 9, ink); box(g, 38, 78, 150, 13, 6, `${ink}55`); for (let i = 0; i < 4; i++) { g.fillStyle = `${ink}1C`; g.fillRect(38, 330 + i * 50, w - 76, 2); } lines(g, 38, 350, w - 170, 4, 14, `${ink}40`, 3.55); ["gold", "info", "green", "violet"].forEach((q, i) => box(g, w - 92, 350 + i * 50, 54, 14, 7, k.hex[q])); });
    add("inner", 420, 560, (g, w, h) => { lines(g, 38, 50, w - 76, 16, 13, `${ink}3A`, 2.4); });
  },
  paint(S, k, t, e) {
    const c = k.c, q = t % 6.5, turn = step(q, .3, 1.7), up = (i) => out(q, 1.5 + i * .13, 2.9 + i * .13) * (1 - step(q, 6.0, 6.45)), H = [.42, .62, .54, .80, .74, 1.0], cols = [c.blue, c.info, c.cyan, c.green, c.gold, c.gold];
    S.shade(.1, .4, 6.8, 4.4, 1, .2, .4); S.pool(.3, 2.4, 3.6, c.gold, .4, { add: k.dark });
    S.push(.05, 1.70 + wave(t, 5.6) * .05, .2, { rx: -.90, rz: .02, ry: wave(t, 8) * .03 });
    S.slab(0, 0, -.12, 7.0, 4.75, .10, { m: 2, c: k.dark ? c.blueDeep : c.navy, e: c.edge, R: .16, r: .04 });
    for (const d of [-1, 1]) S.slab(d * 1.70, .02, .04, 3.36, 4.46, .20, { m: 5, c: c.sheet, e: c.sheetEdge, R: .08, r: .06, ry: -d * .055, pic: e.uv[d < 0 ? "left" : "right"] });
    if (turn > 0 && turn < 1) { S.push(0, .02, .17, { ry: -.055 - (Math.PI - .11) * turn }); S.slab(1.70, 0, 0, 3.34, 4.4, .02, { m: 5, c: c.sheet, e: c.sheetEdge, R: .07, r: .008, pic: e.uv.inner, ry: Math.sin(Math.PI * turn) * .16 }); S.pop(); }
    // the chart stands on the open pages
    const tops = H.map((h, i) => [-.98 + i * .68, 1.12, h * 3.3]); H.forEach((h, i) => { const u = up(i), z = tops[i][2] * u; if (u > .01) { S.mark(GLOW, tops[i][0], 1.12, .20, 1.3, 1.3, { c: cols[i], a: .6 * u, low: true, add: k.dark }); S.slab(tops[i][0], 1.12, .16 + z / 2, .50, .50, z, { m: 0, c: cols[i], R: .08, r: .05, a: .96 }); } });
    const line = step(q, 2.9, 4.1) * (1 - step(q, 5.8, 6.1)); if (line > .01) { S.tube("trend", () => tops.map(([x, y, z]) => [x, y, z + .62]), .055, { m: 1, c: c.gold, cut: [0, line], steps: 6 }); const u = line * 5, i = Math.min(4, Math.floor(u)), f = u - i, at = [0, 1, 2].map((j) => lerp(tops[i][j], tops[i + 1][j], f)); S.ball(at[0], at[1], at[2] + .62, .17, gold(k)); S.mark(GLOW, at[0], at[1], at[2] + .62, 1.7, 1.7, { c: c.gold, a: .8, face: "cam", add: k.dark }); }
    S.pop();
  },
  guide: (t) => ({ x: -2.35, y: 3.35, z: .2, s: .92, look: [.62, -.25 + .25 * step(t % 6.5, 1.5, 3)], shadow: .3, point: 0, wave: hold(t % 6.5, 3.6, 5.4) * .8, mood: hold(t % 6.5, 3.6, 5.4) > .5 ? "talk" : "idle" }),
};

// ── just ask: a question, a moment's thought, an answer with its sources ──
const TURN = 9, ORBIT = ["file", "photo", "calendar", "ring", "chat"];
export const ask = {
  still: 6.4,
  pics(add, k) {
    const ink = k.hex.onPanel, q = "What is due this month?"; add("q", 620, 124, (g, w, h) => say(g, q, w / 2, h / 2, 50, k.cta.ink, { ...word(k, 650), align: "center", max: w - 60 }));
    add("a", 760, 330, (g, w, h) => { icon(g, "spark", 52, 48, 40, k.hex[k.dark ? "gold" : "goldDeep"], 2); say(g, "Three projects", 90, 50, 40, ink, word(k)); ["Solar panels", "Library upgrade", "Skill lab"].forEach((n, i) => say(g, n, 78, 124 + i * 60.5, 31, ink, { ...word(k, 560), max: 226 })); });
    ORBIT.forEach((s) => add(s, 110, 110, (g, w, h) => icon(g, s, w / 2, h / 2, 66, ink, 1.9))); nameTag(add, k, "Projects", k.hex.info, 80); nameTag(add, k, "Timeline", k.hex.gold, 80);
  },
  paint(S, k, t, e) {
    const c = k.c, q = t % TURN, asked = pop(q, .2, .8), think = hold(q, 1.5, 3.1, .3), ans = out(q, 3.0, 3.7), gone = 1 - step(q, 8.3, 8.9), cta = k.dark ? c.gold : c.blueDeep;
    S.pool(0, 1.6, 3.2, think > .3 ? c.gold : c.eye, .5, { add: k.dark });
    // what it knows circles round it, faster while it thinks
    const spin = t * .38 + (Math.floor(t / TURN) + step(q, 1.4, 3.3)) * 3.2; S.push(0, .66, 1.0, { rx: .13 }); S.mark(RING, 0, 0, 0, 6.9, 4.2, { rx: -Math.PI / 2, c: c.gold, a: k.dark ? .55 : .7, k: .008, v: 1 }); S.pop();
    ORBIT.forEach((s, i) => { const a = spin + i * TAU / 5, x = Math.cos(a) * 2.90, z = 1.0 + Math.sin(a) * 1.75, y = .64 + Math.sin(a) * -.12 + wave(t, 3.4, i * .2) * .06; S.slab(x, y, z, .86, .86, .18, { m: 0, c: c.panel, e: mix(c.edge, c.gold, think), R: .43, r: .07, a: .96, pic: e.uv[s], ry: x * .10 }); S.shade(x, z, .8, .6, .5, y); if (think > .05) S.glow(x, y, z - .1, .9, c.gold, .5 * think, { add: k.dark }); });
    // the question
    if (asked * gone > .02) S.push(.45, 7.22 + wave(t, 4.4) * .04, .2, { s: asked * gone }), S.slab(0, 0, 0, 5.4, 1.06, .20, { m: 0, c: cta, R: .50, r: .08, a: 1, pic: e.uv.q }), S.slab(1.9, -.52, 0, .5, .5, .12, { m: 0, c: cta, R: .08, r: .05, rz: .78 }), S.glow(0, 0, -.3, 3.4, cta, .45, { h: 1.3, add: k.dark }), S.pop();
    // the answer, with the pages it comes from
    if (ans * gone > .02) { const o = ans * gone; S.push(0, 5.22 + wave(t, 5, .3) * .04, -.2, { rx: -.03 - (1 - o) * .9, s: .75 + .25 * o }); S.glow(0, 0, -.5, 4.4, c.info, .5 * o, { h: 2.2, add: k.dark }); S.slab(0, 0, 0, 7.1, 2.72, .20, { m: 0, c: c.panel, e: c.edge, R: .30, r: .07, a: .97, pic: e.uv.a, pa: 1 });
      [["info", .82], ["violet", .58], ["green", .92]].forEach(([n, v], i) => { const y = .34 - i * .50, g = out(q, 3.7 + i * .22, 4.9 + i * .22); S.mark(DISC, -3.05, y, .14, .24, .24, { c: c[n] }); S.mark(BAR, 1.36, y, .14, 3.8, .26, { c: c[n], c2: c.onPanel, a2: .13, v: v * g }); }); S.pop();
      ["Projects", "Timeline"].forEach((n, i) => { const s = pop(q, 5.1 + i * .25, .7) * gone; if (s > .02) plate(S, k, e.uv[n], -1.12 + i * 2.24, 3.74 + wave(t, 3.6, i * .3) * .04, .9, { h: .56, s }); }); }
  },
  guide: (t) => { const q = t % TURN; return { x: 0, y: .20, z: 1.3, s: 1.02, look: [wave(t, 6) * .22, q < 1.5 ? .7 : q < 3.1 ? .2 : .55], mood: hold(q, 1.5, 3.1, .1) > .5 ? "think" : hold(q, 3.3, 5.6, .1) > .5 ? "talk" : "idle", wave: hold(q, 3.3, 4.7) * .7 }; },
};

// ── the six looks turn past, and the room takes on the light of the one in front ──
const NEXT = 2.7;
const carousel = (extra) => ({
  still: 1.6, wide: 1024, tall: 1500,
  pics(add, k) { looks().forEach((l) => { add(l.key, 300, 540, (g, w, h) => portal(g, w, h, l.key)); }); looks().forEach((l) => nameTag(add, k, l.name, null, 84)); if (extra) ["bell", "face", "palette"].forEach((s) => add(s, 120, 120, (g, w, h) => icon(g, s, w / 2, h / 2, 74, k.hex.onPanel, 1.8))); },
  paint(S, k, t, e) {
    const c = k.c, L = e.looks || (e.looks = looks()), n = Math.floor(t / NEXT), u = n + step(t / NEXT - n, .62, 1), front = Math.round(u) % 6, w = L[front], calm = 1 - Math.abs(u - Math.round(u)) * 2, wash = hexOf(w.wash);
    S.glow(.2, 4.4, -4.5, 7.5, wash, (k.dark ? .55 : .62) * calm, { h: 6.5, add: k.dark }); S.mark(GLOW, .3, .02, 1, 9, 6, { face: "floor", ground: true, c: wash, a: .7 * calm, add: k.dark });
    S.post(.35, 0, .2, 1.95, .16, { ...gold(k), r: .06 }); S.post(.35, .14, .2, 1.75, .14, { m: 2, c: k.dark ? c.panel : c.sheet, e: c.edge, r: .06 }); S.shade(.35, .2, 4.4, 3.6, 1);
    for (let i = 0; i < 6; i++) { const a = (i - u) / 6 * TAU, d = Math.cos(a), f = Math.pow(d * .5 + .5, 1.5), x = .35 + Math.sin(a) * 2.75, z = -1.6 + d * 2.6, s = lerp(.50, 1.10, f), y = lerp(6.45, 3.72, f) + wave(t, 5, i * .17) * .05; S.slab(x, y, z, 2.55, 4.6, .16, { m: 0, c: c.panel, e: mix(c.edge, c.gold, Math.max(0, d - .6) * 2.2), R: .28, r: .06, pic: e.uv[L[i].key], s, ry: Math.sin(a) * .5, dim: k.dark ? lerp(.5, 1, step(d, -.6, .7)) : 1 }); if (d > .9) S.glow(x, y, z - .4, 2.6, wash, .7 * calm, { h: 3.7, add: k.dark }); }
    S.layer(); plate(S, k, e.uv[w.name], extra ? 1.11 : .35, extra ? .30 : 1.18, extra ? 3.0 : 2.0, { h: .62, a: clamp(calm * 1.5), s: .85 + .15 * calm });
    if (extra) ["bell", "face", "palette"].forEach((s, i) => { const me = Math.floor(t / 1.9) % 3 === i ? hold(t % 1.9, .1, 1.7) : 0, x = -.35 + i * 1.46, y = 1.32 + wave(t, 3.6, i * .22) * .05 + me * .12, ring = i === 0 && me ? wave(t, .34) * .14 * me : 0; S.shade(x, 2.7, 1.1, .8, .7, y - .6); if (me) S.glow(x, y, 2.5, 1.3, c.gold, .7 * me, { add: k.dark }); S.slab(x, y, 2.7, 1.16, 1.16, .22, { m: 0, c: c.panel, e: mix(c.edge, c.gold, me), R: .34, r: .08, a: .98, pic: e.uv[s], rz: ring, s: 1 + me * .08 }); });
  },
  guide: (t) => ({ x: -2.45, y: .28, z: 2.4, s: .88, look: [.65, .5 + wave(t, 5) * .12], wave: hold(t % NEXT, NEXT * .55, NEXT) * .7 }),
});
const hexOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const look = carousel(false), account = carousel(true);
