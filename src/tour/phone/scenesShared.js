// Pictures both senior management and project managers see: the doorway at the start and the end.
// A picture: paint(S, k, t, e) places everything for the moment t · guide(t) where the assistant is and what it does ·
// pics(add, k) the flat drawings it lays on its things · still: the moment that makes the best picture when nothing may move.
import { doorway, hold, marble, out, pop, step, TAU, wave } from "./props.js";
import { GLOW } from "./stage.js";
import { mix } from "./look.js";

export const welcome = {
  still: 4.1,
  paint(S, k, t) {
    const c = k.c, open = .10 + .90 * out(t, .25, 2.6);
    doorway(S, k, -2.4, 3.7, 7.1, t, open);
    // five marbles drift out of the light and crown the arch, one for each step of the budget
    [c.su, c.df, c.approved, c.released, c.paid].forEach((col, i) => { const go = out(t, .5 + i * .14, 2.1 + i * .14), a = Math.PI * (.955 - i * .2275) + wave(t, 7, i * .17) * .035, x = Math.cos(a) * 3.02 * go, y = 3.4 + (1.35 + Math.sin(a) * 3.28 + wave(t, 5.2, i * .21) * .13) * go; if (go > .02) marble(S, k, x, y, -1.6 + 1.9 * go, .08 + .31 * go, col, { lit: .75 }); });
  },
  guide: (t) => ({ x: 0, y: .45, z: 1.7, s: 1.32, look: [wave(t, 8) * .35, .1 + wave(t, 5.6) * .15], wave: hold(t % 7.5, 2.3, 5.2), mood: hold(t % 7.5, 2.3, 5.2) > .5 ? "talk" : "idle" }),
};

export const ready = {
  still: 4,
  paint(S, k, t, e) {
    const c = k.c, open = .35 + .65 * out(t, .1, 1.7);
    doorway(S, k, -2.2, 3.7, 7.1, t, open, { flood: .25 * wave(t, 5) * .3 + e.end * .5 });
    // lamps along the way in, lit one pair after the other
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { const z = 3.4 - i * 1.45, on = step(t, .5 + i * .22, .9 + i * .22), x = d * (2.55 - i * .10); S.shade(x, z, .5, .4, .8); S.post(x, 0, z, .17, .10, { m: 1, c: c.gold }); S.post(x, .1, z, .045, .62, { m: 1, c: c.gold }); S.ball(x, .92, z, .21, { c: mix(c.gold, [1, .97, .84], k.dark ? .35 : .74), g: (k.dark ? .75 : .92) * on, a: 1 }); S.mark(GLOW, x, .92, z + .1, 1.7, 1.7, { c: mix(c.gold, [1, 1, 1], .3), a: .75 * on * (.86 + .14 * wave(t, 2.8, i * .2)), face: "cam", add: k.dark }); S.pool(x, z, 1.1, c.gold, .5 * on, { add: k.dark }); }
  },
  guide: (t, k, e) => ({ x: -1.15 - e.end * 3, y: .5, z: 1.9, s: 1.08, look: [.55 + wave(t, 6) * .2, .25], wave: hold(t % 6.5, .5, 4.4), mood: "talk", tilt: -.03 }),
};
