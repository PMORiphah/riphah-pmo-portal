// The camera: which part of the portal the window shows. A view is a rectangle of the portal { x, y, w } in portal pixels (its height follows the window's
// shape), plus o (how visible the portal is) and r (its corners when it stands back as a pane). w = the window's width is the whole page.
//   rest()               the whole page fills the window
//   frame(boxes, { bar })  glides to these portal areas and enlarges them, above the caption bar
//   back({ dark })       steps back: into the film screen's empty [data-stage-slot], or a pane in the middle; dark: it is not seen there yet
//   away()               out of sight, in the depth (the opening)
// Movement is a transform on <body> played by the browser itself, so it stays smooth while a page loads. Anything drawn in portal coordinates outside
// <body> (light, frame, page wipe) is a rider: it gets the same movement and sits exactly on the portal at every moment.
import { drawn, everyFrame, onScreen, stage } from "./stage.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), W = () => window.innerWidth, H = () => window.innerHeight;
// Starts gently, slows down for long, never overshoots (three followers in a row, critically damped).
const A = 8.6, raw = (u) => 1 - Math.exp(-A * u) * (1 + A * u + (A * u) ** 2 / 2), END = raw(1), ease = (u) => raw(u) / END;
const KEYS = ["x", "y", "w", "o", "r"], REST = () => ({ x: 0, y: 0, w: W(), o: 1, r: 0 });
const css = (v) => { const k = W() / v.w; return `translate(${-v.x * k}px,${-v.y * k}px) scale(${k})`; };
const within = (v) => v.w <= W() + 0.5 && v.x >= -0.5 && v.y >= -0.5 && v.x + v.w <= W() + 0.5 && v.y + v.w * H() / W() <= H() + 0.5;
/** The nearest view that keeps the portal's edges outside the window. */
const keepIn = (v) => { v.w = Math.min(v.w, W()); v.x = clamp(v.x, 0, W() - v.w); v.y = clamp(v.y, 0, H() - v.w * H() / W()); return v; };

/** Places from a to b, the ones nearest to m first (just m when there is no room to move). */
const steps = (a, b, m) => (b <= a ? [m] : Array.from({ length: 25 }, (_, i) => a + ((b - a) * i) / 24).concat(clamp(m, a, b)).sort((p, q) => Math.abs(p - m) - Math.abs(q - m)));
/** Whether a view's left, right or upper edge runs through (or touches) a line of text. */
const cut = (s, x, y, w, h, air) => s.y < y + h && s.y + s.h > y && s.x < x + w && s.x + s.w > x && (s.x < x + air || s.x + s.w > x + w - air || (!s.card && s.y < y + air / 2)) && !(x <= 0.5 && s.x < air) && !(x + w >= W() - 0.5 && s.x + s.w > W() - air) && !(y <= 0.5 && s.y < air);
/** Every line of text and every small card that can be seen on the page now, in portal pixels. */
function words() {
  const out = [], g = document.createRange(), h = H(), w = W();
  const look = (n, c) => {
    for (const e of n.childNodes) {
      if (e.nodeType === 3) { if (!e.data.trim()) continue; g.selectNodeContents(e); for (const r of g.getClientRects()) { const x = Math.max(r.left, c.l), y = Math.max(r.top, c.t), x2 = Math.min(r.right, c.r), y2 = Math.min(r.bottom, c.b); if (x2 - x > 2 && y2 - y > 3) out.push({ x, y, w: x2 - x, h: y2 - y }); } continue; }
      if (e.nodeType !== 1) continue; const r = e.getBoundingClientRect(); if (r.width && r.height && (r.bottom < c.t || r.top > c.b || r.right < c.l || r.left > c.r)) continue; if (!r.width && !r.height && !e.childNodes.length) continue;
      const s = getComputedStyle(e); if (s.visibility === "hidden" || (s.opacity === "0" && !e.getAnimations().length)) continue; if (parseFloat(s.borderTopLeftRadius) > 5 && r.width < w * 0.36 && r.height < h * 0.6 && r.width > 40) out.push({ x: r.left, y: r.top, w: r.width, h: r.height, card: true });
      look(e, s.overflowX === "visible" ? c : { l: Math.max(c.l, r.left), t: Math.max(c.t, r.top), r: Math.min(c.r, r.right), b: Math.min(c.b, r.bottom) });
    }
  };
  look(document.body, { l: 0, t: 0, r: w, b: h }); return out;
}

export class Camera {
  constructor() {
    this.view = REST(); this.path = null; this.play = null; this.riders = new Set(); this.slot = null; this.dark = false; this.framedAt = -1e9; this.size = [W(), H()];
    this.calm = window.matchMedia("(prefers-reduced-motion: reduce)"); this.apply(this.view);
    this.off = everyFrame(1, () => this.step());
  }
  destroy() { this.off(); this.stop(); this.apply(REST()); }
  get moving() { return !!this.path; }
  get zoom() { return W() / this.goal().w; }
  /** Where it is going, or stands. */
  goal() { return this.view; }

  add(el) { el.style.transformOrigin = "0 0"; this.riders.add(el); this.dress(el, this.view); if (this.path) this.run(el, el.dataset.ride); return () => this.riders.delete(el); }
  dress(el, v) { el.style.transform = css(v); el.style.setProperty("--k", (W() / v.w).toFixed(4)); if (el === document.body || el.dataset.ride === "pane") el.style.opacity = v.o; }
  apply(v) { const b = document.body; this.dress(b, v); b.style.borderRadius = v.r ? v.r + "px" : "0"; for (const el of this.riders) this.dress(el, v); }

  /** The view at this moment, also in the middle of a movement. */
  now() {
    const p = this.path; if (!p) return this.view; const t = clamp(((this.play?.currentTime ?? 0) - p.delay) / p.ms, 0, 1) * (p.views.length - 1), i = Math.min(p.views.length - 2, Math.floor(t)), a = p.views[i], b = p.views[i + 1];
    return Object.fromEntries(KEYS.map((k) => [k, a[k] + (b[k] - a[k]) * (t - i)]));
  }
  /** How much of the movement under way has passed (1: it stands). */
  get gone() { const p = this.path; return p ? clamp(((this.play?.currentTime ?? 0) - p.delay) / p.ms, 0, 1) : 1; }
  speed() { const p = this.path; if (!p) return null; const t = clamp(((this.play?.currentTime ?? 0) - p.delay) / p.ms, 0, 1) * (p.views.length - 1), i = Math.min(p.views.length - 2, Math.floor(t)), dt = p.ms / 1000 / (p.views.length - 1); return Object.fromEntries(KEYS.map((k) => [k, (p.views[i + 1][k] - p.views[i][k]) / dt])); }

  stop() { this.path = null; for (const a of this.anims || []) a.cancel(); this.anims = null; this.play = null; const d = this.done; this.done = null; d && d(); }
  cut(to) { this.stop(); this.view = { ...this.view, ...to }; this.apply(this.view); return Promise.resolve(); }
  run(el, kind) {
    const p = this.path, o = { duration: p.ms, delay: p.delay, easing: "linear", fill: "backwards" }, pane = el === document.body || kind === "pane", n = p.views.length - 1;
    const a = el.animate(p.views.map((v, i) => ({ transform: css(v), ...(pane ? { opacity: v.o } : null), offset: i / n })), o), t = this.play?.startTime; if (t != null) a.startTime = t; this.anims.push(a);   // begun together, they run together
    if (el === document.body && p.views.some((v) => v.r)) this.anims.push(el.animate(p.views.map((v, i) => ({ borderRadius: v.r + "px", offset: i / n })), o));   // on its own: corners must not slow the movement down
    return a;
  }
  /** Glides to a view. A movement already under way is taken over at its speed. */
  go(to, { ms = 900, delay = 0 } = {}) {
    to = { o: 1, r: 0, ...to }; if (this.calm.matches || ms <= 0) return this.cut(to);
    const from = this.now(), v = this.speed(), dist = Math.hypot(to.x - from.x, to.y - from.y) + Math.abs(to.w - from.w) + Math.abs(to.o - from.o) * 400; if (dist < 1) return this.cut(to);
    const n = Math.max(10, Math.round(ms / 25)), inside = within(from) && within(to), views = [];
    // Coming out of the dark or going into it, the light leads the movement.
    for (let i = 0; i <= n; i++) { const u = i / n, t = u * ms / 1000, e = ease(u), keep = v ? t * Math.exp(-t / 0.12) * (1 - u) : 0, q = {}; for (const k of KEYS) q[k] = from[k] + (to[k] - from[k]) * e + (v ? v[k] * keep : 0); q.o = clamp(from.o + (to.o - from.o) * ease(Math.min(1, u * 1.7)), 0, 1); q.r = Math.max(0, q.r); views.push(inside ? keepIn(q) : q); }
    views[n] = { ...to }; return this.along(views, { ms, delay });
  }
  /** Goes through these views, evenly spaced in time (travel.js: one slow move along the page). */
  along(views, { ms, delay = 0 }) {
    const to = views[views.length - 1]; this.stop(); this.view = { ...to }; this.path = { views, ms, delay }; this.anims = []; this.apply(this.view);
    this.play = this.run(document.body); for (const el of this.riders) this.run(el, el.dataset.ride);
    return new Promise((ok) => { this.done = ok; this.play.finished.then(() => { if (this.done === ok) this.stop(); }, () => {}); });
  }

  rest(o) { this.slot = null; return this.go(REST(), { ms: 750, ...o }); }
  away(o) { this.slot = null; const w = W() * 2.1; return this.go({ x: (W() - w) / 2, y: (H() - w * H() / W()) / 2, w, o: 0, r: 18 }, { ms: 700, ...o }); }
  back({ dark = false, ...o } = {}) {
    this.dark = dark; const slot = stage().front.querySelector("[data-stage-slot]"); this.slot = slot; return this.go(slot ? this.into(slot) : { x: -W() * 0.33, y: -H() * 0.26, w: W() * 1.66, r: 16, o: dark ? 0 : 1 }, { ms: 800, ...o });
  }
  into(slot) { const s = onScreen(slot), k = Math.max(0.05, Math.min(s.width / W(), s.height / H())), x = s.x + (s.width - W() * k) / 2, y = s.y + (s.height - H() * k) / 2; return { x: -x / k, y: -y / k, w: W() / k, r: 14 / k, o: this.dark ? 0 : Number(slot.dataset.stageSlot) || 1 }; }

  /** The view for these areas: enlarged as far as reads well (a small figure most), in the middle of what the caption bar leaves free. */
  aim(boxes, { bar, max, near, whole, edge = 0, text = 0 } = {}) {
    if (!boxes.length || whole) return REST();
    const l = Math.min(...boxes.map((b) => b.x)), t = Math.min(...boxes.map((b) => b.y)), r = Math.max(...boxes.map((b) => b.x + b.w)), b = Math.max(...boxes.map((q) => q.y + q.h)), w = r - l, h = b - t;
    const free = { x: 28, y: 24, w: W() - 56, h: (bar ? bar.top : H()) - 48 }, share = (w * h) / (W() * H()), cap = max || (share < 0.03 ? 2.3 : share < 0.07 ? 2 : share < 0.12 ? 1.75 : share < 0.22 ? 1.55 : 1.4);
    const most = clamp(Math.min(free.w * 0.94 / w, free.h * 0.94 / h), 1, cap), said = words(), room = bar ? bar.top : H();
    // As near as it goes without cutting a word at the picture's edge: a little further off or to the side when needed, else the whole page.
    // The menu stands whole while the camera rests, and is out of every close picture (edge: where it ends; 0 when nothing of it can be seen).
    // A figure is read from the last row: where it would stay small, the picture goes nearer and may cut what is beside it.
    const need = near ? Math.min(most, near) : text ? Math.min(most, 28 / text) : 0, clean = this.clear(boxes, { l, t, r, b, w, h, most, edge, room, said, free }); if (!need || W() / clean.w >= need * 0.9) return clean;
    let best = null, least = 1e9; { const k = need, vw = W() / k, vh = H() / k, air = 14 / k;
      const xs = steps(Math.max(edge, r + air - vw), Math.min(W() - vw, Math.max(l - air, edge)), clamp(l + w / 2 - vw / 2, 0, W() - vw)).filter((x) => x >= edge - 0.5), ys = steps(Math.max(0, b + 26 / k - room / k), Math.min(H() - vh, t - air), clamp(t + h / 2 - (free.y + free.h / 2) / k, 0, H() - vh));
      for (const y of ys) for (const x of xs) { const n = said.reduce((a, s) => a + (cut(s, x, y, vw, room / k, 7 / k) ? 1 : 0), 0) + Math.abs(x + vw / 2 - l - w / 2) / vw; if (n < least) { least = n; best = { x, y, w: vw, o: 1, r: 0 }; } } }
    return best ? keepIn(best) : clean;
  }
  /** As near as it goes without cutting a word. */
  clear(boxes, { l, t, r, b, w, h, most, edge, room, said, free }) {
    const near = []; for (let k = most; k >= 1.06; k -= 0.07) near.push(k); if (edge && most > W() / (W() - edge)) near.push(W() / (W() - edge)); near.sort((a, b) => b - a);
    for (const k of near) {
      const vw = W() / k, vh = H() / k, air = 14 / k, mx = clamp(l + w / 2 - vw / 2, 0, W() - vw), my = clamp(t + h / 2 - (free.y + free.h / 2) / k, 0, H() - vh);
      const xs = steps(Math.max(edge, r + air - vw), Math.min(W() - vw, Math.max(l - air, edge)), mx).concat(edge).filter((x) => x >= edge - 0.5 && x <= l && x + vw >= r && x <= W() - vw + 0.5), ys = steps(Math.max(0, b + 26 / k - room / k), Math.min(H() - vh, t - air), my);
      for (const y of ys) for (const x of xs) if (!said.some((s) => cut(s, x, y, vw, room / k, 7 / k))) return keepIn({ x, y, w: vw, o: 1, r: 0 });
    }
    return REST();
  }
  /** Glides so these areas are framed. It stays when they are in view already and it has only just moved, or would hardly move: one movement per thought. */
  frame(boxes, o = {}) {
    this.slot = null; if (this.calm.matches) return this.cut(REST()); const now = performance.now(), to = this.aim(boxes, o), g = this.view, k = W() / g.w, kt = W() / to.w, h = (v) => v.w * H() / W();
    const low = (o.bar ? o.bar.top : H()) / k, seen = within(g) && boxes.every((b) => b.x >= g.x + 6 && b.y >= g.y + 6 && b.x + b.w <= g.x + g.w - 6 && b.y + b.h <= g.y + Math.min(h(g), low) - 20 / k);
    if (seen && (k < 1.02 || !words().some((s) => cut(s, g.x, g.y, g.w, low, 3 / k))) && ((kt / k < 1.09 && k / kt < 1.3) || (k > 1.1 && kt / k < (o.near ? 1.15 : 1.35) && now - this.framedAt < 3200))) return Promise.resolve(); this.framedAt = now; return this.go(to, o);
  }

  step() {
    if (this.size[0] !== W() || this.size[1] !== H()) { this.size = [W(), H()]; if (!this.slot) this.cut(REST()); }
    if (this.slot && !this.path) { if (!this.slot.isConnected) { this.slot = null; return; } const v = this.into(this.slot), g = this.view; if (Math.abs(v.x - g.x) + Math.abs(v.y - g.y) + Math.abs(v.w - g.w) > 1) this.cut(v); }
  }
  /** A portal rectangle in the window, once the camera has arrived. */
  toWindow(b) { const v = this.view, k = W() / v.w; return { x: (b.x - v.x) * k, y: (b.y - v.y) * k, w: b.w * k, h: b.h * k, k }; }
  /** For tests: what the browser draws against what the camera says. */
  drift() { const d = drawn(), v = this.now(), k = W() / v.w; return Math.hypot(d.x + v.x * k, d.y + v.y * k) + Math.abs(d.k - k) * W(); }
}
