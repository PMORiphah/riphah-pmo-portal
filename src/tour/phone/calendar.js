// The year on the wall: bars grow over the months up to the golden line of today (risks for senior management, dates for managers).
import { BAR, GLOW, TICK } from "./stage.js";
import { clamp, out, say, step, wave } from "./props.js";
import { css, mix } from "./look.js";

const BARS = [[.02, .40, "info"], [.10, .62, "violet"], [.05, .30, "green"], [.24, .86, "cyan"], [.34, .72, "gold"]], MONTHS = "JASONDJFMAMJ".split("");
// late: the first bar turns red when today has passed its end
export const calendar = {
  pics(add, k) { add("cal", 900, 470, (g, w, h) => { const ink = k.hex.onPanel; MONTHS.forEach((m, i) => { const x = 60 + i * (w - 120) / 11; say(g, m, x, 40, 30, ink, { font: k.body, align: "center", weight: 650 }); g.fillStyle = css(k.c.onPanel, .13); g.fillRect(x - 38, 76, 2, h - 104); }); }); },
  paint(S, k, t, e, { late: troubled = true, y: cy = 5.72 } = {}) {
    const c = k.c, W = 7.2, H = 3.75, now = .47 * out(t, .3, 3.2) + .004 * wave(t, 4), x0 = -W / 2 + .38, span = W - .76;
    S.push(0, cy, -1.3, { rx: -.05 }); S.slab(0, 0, 0, W, H, .20, { m: 0, c: c.panel, e: c.edge, R: .28, r: .07, a: k.dark ? .90 : .97, pic: e.uv.cal });
    BARS.forEach(([a, b, name], i) => { const y = .82 - i * .58, len = (b - a) * span, x = x0 + a * span + len / 2, done = clamp((now - a) / (b - a)), late = troubled && i === 0 ? step(t, 3.3, 3.8) : 0, col = mix(c[name], c.red, late); S.mark(BAR, x, y, .14, len, .30, { c: col, c2: c.onPanel, a2: k.dark ? .16 : .12, v: done }); if (i === 2) S.mark(TICK, x + len / 2 + .24, y, .15, .34, .34, { c: c.green, k: .17, v: step(t, 2.2, 2.7) }); if (late) S.mark(GLOW, x, y, .16, len * 1.4, 1.2, { c: c.red, a: .5 * late * (.7 + .3 * wave(t, 1.3)), add: k.dark }); });
    const nx = x0 + now * span; S.slab(nx, -.26, .18, .05, H - .95, .05, { m: 3, c: mix(c.gold, [1, 1, 1], .3), R: .025, r: .025 }); S.mark(GLOW, nx, -.26, .2, 1.1, H, { c: c.gold, a: .5, add: k.dark }); S.ball(nx, H / 2 - .62, .2, .13, { m: 1, c: c.gold }); S.pop();
    for (const d of [-1, 1]) S.post(d * 2.9, 0, -1.4, .06, cy - H / 2, { m: 1, c: c.gold, R: .06 });
  },
};
