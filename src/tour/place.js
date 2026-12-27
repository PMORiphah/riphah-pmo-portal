// Where the assistant's card goes: never on what is lit, never off the window, near what it speaks about, and where it already is
// whenever that will do, so the Next button stays under the pointer. The card has two shapes: tall beside narrow things, wide above
// or below broad ones. When nothing fits, the card takes the foot of the window and the light stops above it (`cut`).
const GAP = 18, EDGE = 14;

const apart = (a, b) => Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b));

/** box: what is lit; forms: [{ key, w, h }]; over: how far the assistant stands above the card; was: the last seat;
    seat: "foot" of the window or "right" under the thing, when something will open under the light; stay: the card keeps its shape, and its seat too when that is still clear. */
export function place({ box, forms: all, over, W, H, was, shun = [], stay, seat }) {
  const forms = stay && was && all.some((f) => f.key === was.key) ? all.filter((f) => f.key === was.key) : all;
  const broad = box.r - box.l > W * 0.42;
  let best = null;
  const add = (f, side, x, y, lit = box) => {
    const c = { l: x, r: x + f.w, t: y - over, b: y + f.h };
    if (c.l < EDGE - 1 || c.r > W - EDGE + 1 || c.t < EDGE - 1 || c.b > H - EDGE + 1 || apart(c, lit) < 8) return;
    const cost = (f.key === (broad ? "wide" : "tall") ? 0 : 46) + (was && was.key !== f.key ? 22 : 0) + Math.max(0, apart(c, lit) - 60) * 0.34
      + (was ? Math.hypot(x - was.x, y + f.h - was.y - was.h) * 0.11 : 0) + shun.filter((s) => apart(c, s) < 4).length * 400 + (side === "above" ? 60 : 0);
    if (!best || cost < best.cost) best = { side, x, y, w: f.w, h: f.h, key: f.key, cost };
  };
  const cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2;
  for (const f of forms) {
    const X = (x) => Math.max(EDGE, Math.min(W - EDGE - f.w, x)), Y = (y) => Math.max(EDGE + over, Math.min(H - EDGE - f.h, y)), xs = [box.l, cx - f.w / 2, box.r - f.w].map(X);
    if (was) { add(f, was.side, X(was.x), Y(was.y + was.h - f.h)); if (stay && best && !shun.some((s) => apart({ l: best.x, r: best.x + f.w, t: best.y - over, b: best.y + f.h }, s) < 4)) return best; }
    for (const y of [box.t + over * 0.6, cy - f.h / 2, box.b - f.h]) { add(f, "right", box.r + GAP, Y(y)); add(f, "left", box.l - GAP - f.w, Y(y)); }
    for (const x of xs) { add(f, "below", x, box.b + GAP + over); add(f, "above", x, box.t - GAP - f.h); }
    add(f, "below", X(cx - f.w / 2), H - EDGE - f.h);
  }
  const wide = seat && !stay && forms.find((f) => f.key === "wide");
  if (wide) { const near = best; best = null; if (seat === "foot") add(wide, "below", Math.max(EDGE, Math.min(W - EDGE - wide.w, cx - wide.w / 2)), H - EDGE - wide.h); else add(wide, "below", box.r - wide.w, box.b + GAP + over); best ||= near; }
  if (best) return best;
  const f = forms.find((x) => x.key === "wide") || forms[0], y = H - EDGE - f.h, cut = y - over - GAP + 4;
  const x = was?.key === f.key ? Math.max(box.l, Math.min(Math.max(box.l, box.r - f.w), was.x)) : cx - f.w / 2;
  return { side: "below", x: Math.max(EDGE, Math.min(W - EDGE - f.w, x)), y, w: f.w, h: f.h, key: f.key, cut };
}

/** How far a page has to scroll so the thing can be shown, with `room` for the card under it. */
export function scrollFor({ box, view, room, tall }) {
  const top = view.t + 14, h = box.b - box.t, free = view.b - top - room;
  if (h > free || tall) return box.t > top + 40 || box.t < top - 1 ? box.t - top : 0;
  if (box.t >= top - 1 && box.b <= top + free) return 0;
  return box.t - (top + Math.min(80, (free - h) / 3));
}
