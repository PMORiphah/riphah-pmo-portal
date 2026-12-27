// The tour's light: a soft veil over the whole window with one hole in it, cut in the shape of the thing being shown, and a fine
// bright edge round the hole. Plain DOM and one frame loop with one measurement a frame, so it stays on its thing while the page
// scrolls, lifts a card or draws a chart, without waiting for React.

import { find } from "./act.js";

const lerp = (a, b, t) => a + (b - a) * t;
const soft = (t) => { const s = t * t * (3 - 2 * t); return s * 0.4 + (1 - Math.pow(1 - t, 3.4)) * 0.6; };
const first = (t) => soft(Math.min(1, t * 1.3)), last = (t) => soft(Math.max(0, (t - 0.2) / 0.8));
const RIM = 3;            // the edge stays visible when a thing touches the side of the window
const middle = (b) => ({ l: (b.l + b.r) / 2, r: (b.l + b.r) / 2, t: (b.t + b.b) / 2, b: (b.t + b.b) / 2, rad: b.rad, fade: 0 });

/** Where a thing is drawn. The cells of a table row may be pinned somewhere else than the row itself. */
export function boxOf(el) {
  if (el.tagName !== "TR" || !el.cells.length) return el.getBoundingClientRect();
  const a = el.cells[0].getBoundingClientRect(), b = el.cells[el.cells.length - 1].getBoundingClientRect(), left = Math.min(a.left, b.left), right = Math.max(a.right, b.right), top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
  return { left, right, top, bottom, width: right - left, height: bottom - top };
}

/** A thing together with what belongs to it (`with`: selectors), as one box. */
export function areaOf(el, o) {
  let r = boxOf(el);
  for (const s of o.with || []) {
    const q = find(s)?.getBoundingClientRect();
    if (q) r = { left: Math.min(r.left, q.left), right: Math.max(r.right, q.right), top: Math.min(r.top, q.top), bottom: Math.max(r.bottom, q.bottom) };
  }
  return r;
}

/** The corner of the thing itself, or of the child that fills it. */
function cornerOf(el, r) {
  const read = (n) => { const v = getComputedStyle(n).borderTopLeftRadius, x = parseFloat(v) || 0; return v.includes("%") ? Math.min(r.width, r.height) * x / 100 : x; };
  const own = read(el);
  if (own > 1) return own * (r.width / (el.offsetWidth || r.width));
  for (const c of el.querySelectorAll(":scope > *, :scope > * > *")) {
    const q = c.getBoundingClientRect();
    if (Math.abs(q.left - r.left) < 3 && Math.abs(q.top - r.top) < 3 && Math.abs(q.width - r.width) < 6 && Math.abs(q.height - r.height) < 6) { const v = read(c); if (v > 1) return v; }
  }
  return Math.min(r.width, r.height) < 60 ? 9 : 12;
}

/** veil, guard, halo: the three layers of DeskTour. still: reduced motion. */
export function makeLight({ veil, guard, halo, still }) {
  let raf = 0, now = null, aim = null, flight = null, drawn = "", wake = null, spark = null, shut = false, W = innerWidth, H = innerHeight;
  const ring = halo.querySelector("[data-spark]"), sheen = halo.querySelector("[data-sheen]"), pulse = halo.querySelector("[data-pulse]");

  const measure = () => {
    if (aim.point) return aim.point;
    let r = areaOf(aim.el, aim);
    // The thing has left the page (a list that closed): the light keeps its last place until it is sent on.
    if (r.right - r.left < 2) { const n = aim.find?.(); if (!n?.isConnected) return aim.last || now; aim.el = n; r = areaOf(n, aim); }
    const g = aim.grow || 0;
    const end = aim.until?.isConnected ? aim.until.getBoundingClientRect().top - (aim.gap ?? 6) : Infinity;
    const foot = Math.min(r.bottom + g, end), b = Math.min(foot, aim.cut ?? Infinity, H - RIM);
    // Whole pixels: between two of them the veil and the light would both show, or neither.
    return aim.last = { l: Math.round(Math.max(RIM, r.left - g)), t: Math.round(Math.max(RIM, r.top - g, aim.roof || 0)), r: Math.round(Math.min(W - RIM, r.right + g)), b: Math.round(b), rad: Math.min(aim.rad + g, (r.right - r.left) / 2 + g, (r.bottom - r.top) / 2 + g), fade: foot > b + 6 ? 1 : 0 };
  };

  const between = (a, b, t) => {
    if (flight.even) { const k = soft(t); return { l: lerp(a.l, b.l, k), r: lerp(a.r, b.r, k), t: lerp(a.t, b.t, k), b: lerp(a.b, b.b, k), rad: b.rad, fade: lerp(a.fade || 0, b.fade || 0, k) }; }
    const right = b.l + b.r > a.l + a.r, down = b.t + b.b > a.t + a.b;
    return { l: lerp(a.l, b.l, (right ? last : first)(t)), r: lerp(a.r, b.r, (right ? first : last)(t)),
      t: lerp(a.t, b.t, (down ? last : first)(t)), b: lerp(a.b, b.b, (down ? first : last)(t)),
      rad: lerp(a.rad, b.rad, Math.min(1, t * 3)), fade: lerp(a.fade || 0, b.fade || 0, t) };
  };

  const draw = (b) => {
    const key = `${b.l.toFixed(2)} ${b.t.toFixed(2)} ${b.r.toFixed(2)} ${b.b.toFixed(2)} ${b.rad.toFixed(1)} ${(b.fade || 0).toFixed(2)} ${W} ${H} ${flight ? 1 : aim.live ? 2 : 0}`;
    if (key === drawn) return;
    drawn = key;
    const w = Math.max(0, b.r - b.l), h = Math.max(0, b.b - b.t), r = Math.max(0, Math.min(b.rad, w / 2, h / 2)), a = `a${r} ${r} 0 0 1 `;
    const q = r * (1 - (b.fade || 0)), c = `a${q} ${q} 0 0 1 `;      // where the light fades out below, its lower corners are square
    const hole = w > 2 && h > 2 ? `M${b.l + r} ${b.t}h${w - 2 * r}${a}${r} ${r}v${h - r - q}${c}${-q} ${q}h${2 * q - w}${c}${-q} ${-q}v${q + r - h}${a}${r} ${-r}z` : "";
    const cut = `path(evenodd,"M0 0H${W}V${H}H0Z${hole}")`;
    veil.style.clipPath = cut;
    guard.style.clipPath = aim.live && !flight ? cut : "none";
    Object.assign(halo.style, { transform: `translate3d(${b.l}px,${b.t}px,0)`, width: `${w}px`, height: `${h}px` });
    halo.style.setProperty("--r", `${r}px`); halo.style.setProperty("--q", `${q}px`); halo.style.setProperty("--fade", b.fade ? b.fade.toFixed(2) : "0");
  };

  // A spark of light runs round the edge at a steady walking pace; it is drawn once per shape and then costs nothing to move.
  const light = () => {
    spark?.cancel(); spark = null;
    if (still || !ring || !now) return;
    const w = now.r - now.l + 4, h = now.b - now.t + 4, open = now.fade > 0.5;
    const pts = open ? [[0, h], [0, 0], [w, 0], [w, h]] : [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
    const legs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = legs.reduce((s, x) => s + x, 0);
    let at = 0;
    const keys = pts.map((p, i) => { if (i) at += legs[i - 1]; return { transform: `translate3d(${p[0]}px,${p[1]}px,0)`, offset: Math.min(1, at / all), opacity: open && (i === 0 || i === pts.length - 1) ? 0 : 1 }; });
    spark = ring.animate(keys, { duration: Math.max(3600, all / 0.34), iterations: Infinity });
  };

  const land = (quiet) => {
    const done = wake; wake = null;
    halo.dataset.rest = "1";
    light();
    if (!still && !quiet && !aim.point && aim.sheen !== false) sheen?.animate([{ transform: "translateX(-60%)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "translateX(150%)", opacity: 0 }], { duration: 1100, easing: "cubic-bezier(.3,.1,.2,1)" });
    done?.();
  };

  let size = "";
  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    if (!aim) return;
    const to = measure();
    if (!to) return;
    // The thing changed its size at once (a list opened under it): the light grows with it instead of jumping.
    if (!flight && now && !still && !aim.point && (Math.abs(to.r - to.l - now.r + now.l) > 36 || Math.abs(to.b - to.t - now.b + now.t) > 36)) flight = { from: { ...now }, t0: t, ms: 380, even: true, quiet: true };
    const p = flight ? Math.min(1, (t - flight.t0) / flight.ms) : 1;
    now = p < 1 ? between(flight.from, to, p) : to;
    const arrived = flight && p >= 1, quiet = flight?.quiet;
    if (arrived) flight = null;
    draw(now);
    if (arrived) { size = ""; land(quiet); return; }
    // The thing changed its size after the light landed (a list was filtered, a chart grew): the spark follows the new shape.
    if (!flight) { const s = `${Math.round((now.r - now.l) / 12)}x${Math.round((now.b - now.t) / 12)}`; if (size && s !== size) light(); size = s; }
  };
  raf = requestAnimationFrame(frame);

  const fly = (next, ms) => new Promise((done) => {
    wake?.(); wake = done;
    delete halo.dataset.rest;
    spark?.cancel(); spark = null;
    aim = next;
    // After it was shut the light opens on the thing itself, from its middle, instead of crossing the page.
    const even = !!next.even || (shut && !next.point), from = even && shut ? middle(measure()) : now || next.point || measure();
    shut = !!next.even; halo.dataset.shut = shut ? "1" : "";
    flight = { from: { ...from, rad: Math.min(from.rad, (from.r - from.l) / 2, (from.b - from.t) / 2) || from.rad }, t0: performance.now(), ms: still ? 1 : ms, even };
  });

  return {
    /** Sends the light to a thing. Resolves when it has landed. `roof`: what scrolls away above it is no longer lit. */
    to(el, o = {}, ms = 620) { return fly({ ...o, el, rad: o.rad ?? cornerOf(el, boxOf(el)) }, ms); },
    /** Gathers the light into a point (the assistant), or starts it there. */
    in(x, y, ms = 380) { return fly({ point: { l: x, t: y, r: x, b: y, rad: 0, fade: 0 } }, ms); },
    /** Closes the light where it is; the next thing gets it opened on itself. */
    shut(ms = 190) { return shut || !now ? Promise.resolve() : fly({ point: middle(now), even: true }, ms); },
    start(x, y) { now = { l: x, t: y, r: x, b: y, rad: 0, fade: 0 }; aim = { point: now }; draw(now); },
    /** Changes the live light: where it is cut, whether the page under it can be used. */
    set(o) { if (aim) Object.assign(aim, o); drawn = ""; },
    /** The thing's full box, before any cut: what the card has to stay clear of. */
    want(el, o = {}) {
      const r = areaOf(el, o), g = o.grow || 0, end = o.until?.isConnected ? o.until.getBoundingClientRect().top - (o.gap ?? 6) : Infinity;
      return { l: Math.max(RIM, r.left - g), t: Math.max(RIM, r.top - g), r: Math.min(W - RIM, r.right + g), b: Math.min(r.bottom + g, end) };
    },
    press() { if (!still) pulse?.animate([{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(1.35)", opacity: 0 }], { duration: 460, easing: "cubic-bezier(.2,.7,.3,1)" }); },
    resize() { W = innerWidth; H = innerHeight; drawn = ""; },
    get box() { return now; },
    end() { cancelAnimationFrame(raf); spark?.cancel(); wake?.(); },
  };
}
