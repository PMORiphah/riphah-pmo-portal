// The film: the director says what happens, this decides how it looks. It owns the camera, the light, the soft wipe over a page change, the scrolling
// and the chapter moments. Nothing here makes a scene wait longer than a few frames: movement runs beside the spoken line.
//
// state (for the React layers): mode "begin" | "opening" | "chapter" | "run" | "closing" · chapter (its number) · moment (true while the chapter's name
// stands beside the portal) · top (the caption bar has moved to the top, because what is shown lies low on the page).
import { Camera } from "./camera.js";
import { Spotlight } from "./spotlight.js";
import { everyFrame, hush, stage } from "./stage.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), W = () => window.innerWidth, H = () => window.innerHeight;
const FADE = [{ transform: "translateX(0)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }];   // for people who asked for less movement
const MOMENT = 1080, LONGEST = 2800, soft = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);

export class Film {
  constructor() {
    stage(); this.camera = new Camera(); this.light = new Spotlight(this); this.state = { mode: "begin", chapter: 0, moment: false, top: false }; this.listeners = new Set();
    this.placed = 0; this.turning = null; this.rolling = null; this.nodes = {}; this.sizes(); this.onSize = () => this.sizes(); window.addEventListener("resize", this.onSize);
    this.off = [everyFrame(0, (now) => this.step(now)), everyFrame(2, (now) => this.light.step(now))];
  }
  destroy() { for (const f of this.off) f(); window.removeEventListener("resize", this.onSize); this.light.clear(); this.camera.destroy(); }
  get calm() { return this.camera.calm.matches; }
  /** The page stands in the window, whole or enlarged (not stepped back): things may be lit. */
  get inPlace() { return this.placed > 0 && performance.now() >= this.placed; }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  set(patch) { if (Object.keys(patch).every((k) => this.state[k] === patch[k])) return; this.state = { ...this.state, ...patch }; for (const fn of this.listeners) fn(this.state); }

  /** The caption bar's size follows the window; everything else keeps clear of it. */
  sizes() {
    const w = W(), h = H(), fs = clamp(Math.min(w * 0.0174, h * 0.0315), 20, 36), bar = Math.round(fs * 4.42), gap = Math.round(clamp(h * 0.018, 10, 22)); this.bar = { h: bar, gap, top: h - bar - gap };
    let el = document.querySelector('[data-nav="cmd"]'); while (el?.parentElement && el.getBoundingClientRect().height < h - 4) el = el.parentElement; const r = el && el !== document.body ? el.getBoundingClientRect() : null;
    if (r && r.width > 40 && r.width <= 420 && r.left < 50) this.menuEdge = r.right;
    const s = document.documentElement.style, set = { "--fs": fs.toFixed(2) + "px", "--page-l": (this.menuEdge || 0) + "px", "--bar-h": bar + "px", "--bar-gap": gap + "px", "--bar-b": bar + gap * 2 + "px" }; for (const k in set) s.setProperty(k, set[k]);
  }
  /** The caption bar in portal coordinates, with a little air around it, where the camera is going. */
  barIn() { const v = this.camera.view, k = W() / v.w, { h, gap, top } = this.bar, x = (this.menuEdge || 0) + 12, y = this.state.top ? 0 : top - 12; return { x: v.x + x / k, y: v.y + y / k, w: (W() - x) / k, h: (h + gap + 12) / k }; }
  get free() { return this.state.top ? { top: this.bar.gap + this.bar.h + 10, bottom: H() - 10 } : { top: 0, bottom: this.bar.top - 12 }; }

  // ---- the parts of the film ----
  begin() { this.light.clear(); this.placed = 0; this.uncover(0); this.set({ mode: "begin", moment: false, chapter: 0, top: false }); this.soon(() => this.camera.back({ ms: 900 })); }
  open() { this.light.clear(); this.placed = 0; this.sizes(); this.set({ mode: "opening", moment: false, chapter: 0, top: false }); this.camera.away({ ms: 800 }); }
  close() { this.light.clear(); this.placed = 0; this.uncover(0); this.set({ mode: "closing", moment: false, top: false }); this.soon(() => (document.querySelector("[data-stage-slot]") ? this.camera.back({ ms: 1300 }) : this.camera.away({ ms: 1300 }))); }
  soon(fn) { const id = (this.later = {}); requestAnimationFrame(() => requestAnimationFrame(() => { if (this.later === id) fn(); })); }
  /** The portal comes forward and becomes the whole window again. */
  forward(ms = 1000) { this.later = null; this.set({ moment: false }); this.placed = performance.now() + (this.calm ? 0 : ms * 0.42); this.camera.rest({ ms }); }
  /** A scene starts. The first scene of a chapter opens with its moment: the portal steps back beside the chapter's name while the page loads inside it. */
  scene(chapter, first) {
    const was = this.state.chapter; this.sizes(); this.set({ top: false }); if (this.state.mode === "opening" && !was) { this.set({ chapter }); return; }
    if (first && chapter && chapter !== was && !this.calm) { this.light.clear(); this.placed = 0; this.t0 = performance.now(); this.set({ mode: "chapter", moment: true, chapter, top: false }); this.soon(() => this.camera.back({ ms: 760 })); return; }
    this.set({ chapter }); if (this.state.mode !== "run" && !this.placed) this.forward();
  }
  /** Previous, Next or a chapter was chosen: the page is covered until the new scene stands. */
  jump() { this.light.clear(); this.cover(); if (this.state.mode === "closing") this.forward(900); }

  // ---- light and camera ----
  /** The light has found its place: the camera frames it. */
  framed(boxes, { hint }) {
    const cam = this.camera, menu = boxes.every((b) => b.x + b.w <= (this.menuEdge || 0) + 4), o = { bar: this.bar, ...(typeof hint === "object" ? hint : null), whole: hint === "whole" || menu }; cam.frame(boxes, o);
    // What lies too low for the bar even so: the bar goes to the top, unless it would cover it there.
    const b = boxes.map((q) => cam.toWindow(q)).filter((q) => q.x + q.w > (this.menuEdge || 0) + 24), low = b.some((q) => q.y + q.h > this.bar.top), high = b.some((q) => q.y < this.bar.gap + this.bar.h + 8); this.set({ top: low && !high });
  }
  /** Before something in the menu or in a tab strip is pressed: it is seen being pressed. */
  press(el) {
    const n = this.nodes.press, r = el?.getBoundingClientRect(); if (!n || !r || r.width < 2 || this.calm || !this.inPlace) return; const s = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8;
    Object.assign(n.style, { left: r.x + "px", top: r.y + "px", width: r.width + "px", height: r.height + "px", borderRadius: s + "px" }); this.pressing?.cancel();
    this.pressing = n.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "scale(1)", offset: 0.22 }, { opacity: 1, transform: "scale(1)", offset: 0.55 }, { opacity: 0, transform: `scale(${1 + 14 / Math.max(40, r.width)},${1 + 12 / Math.max(24, r.height)})` }], { duration: 760, easing: "ease-out" });
  }

  /** A tab of the page: the camera is on its way back to the whole page while the new tab opens. */
  tab(el) { this.light.clear(); if (this.inPlace) this.camera.rest({ ms: 700 }); this.press(el); }

  // ---- a page change ----
  /** Covers the page with a wipe of light, then acts (the click on the menu), so nobody sees a page come apart or load. */
  async turn(el, act) {
    this.light.clear(); if (this.inPlace) this.camera.rest({ ms: 620 }); this.set({ top: false }); this.press(el);
    if (!this.covered) await this.cover(); act();
  }
  cover() {
    const n = this.nodes.wipe; this.covered = true; this.turning = performance.now(); if (!n) return Promise.resolve();
    this.wiping?.cancel(); this.wiping = n.animate(this.calm ? FADE : [{ transform: "translateX(calc(-100% - 160px))" }, { transform: "translateX(0)" }], { duration: 170, easing: "cubic-bezier(.3,.1,.6,1)", fill: "both" }); return Promise.race([this.wiping.finished.catch(() => {}), new Promise((ok) => setTimeout(ok, 260))]);
  }
  uncover(ms = 520) {
    this.turning = null; if (!this.covered) return; this.covered = false; const n = this.nodes.wipe; if (!n) return; this.wiping?.cancel(); this.wiping = null;
    if (ms) this.wiping = n.animate(this.calm ? [...FADE].reverse() : [{ transform: "translateX(0)" }, { transform: "translateX(calc(100% + 160px))" }], { duration: ms, easing: "cubic-bezier(.45,0,.2,1)", fill: "backwards" });
  }
  /** The new page stands. */
  ready() { if (this.covered) this.soonest(() => this.uncover()); else this.turning = null; }
  soonest(fn) { requestAnimationFrame(() => requestAnimationFrame(fn)); }

  // ---- scrolling: the portal's own boxes, moved by us, so light and page move in the same frame ----
  /** Whether an element is not well inside the part of the window the caption bar leaves free. */
  hidden(el, margin = 64) { const r = el.getBoundingClientRect(), f = this.free; return r.top < margin || r.bottom > f.bottom - Math.min(margin, 16); }
  /** Brings an element into the free part. Resolves when it has arrived. */
  scroll(el, { block, instant } = {}) {
    const r = el.getBoundingClientRect(), moves = this.plan(el, r.top, r.height, block); if (moves.length && !this.light.on(el)) this.light.clear();   // its place leaves the picture: the light goes out first
    return this.roll(moves, instant);
  }
  /** What is about to be lit lies under the caption bar or outside the window: its page moves first. True while it does. */
  bring(els) {
    const rs = els.filter((e) => document.body.contains(e)).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1), f = this.free; if (!rs.length) return false;
    const top = Math.min(...rs.map((r) => r.top)), low = Math.max(...rs.map((r) => r.bottom)), room = f.bottom - f.top, tall = low - top > room - 24;
    if (tall ? top < f.top + room * 0.3 : top >= f.top && low <= f.bottom) return false; const moves = this.plan(els.find((e) => document.body.contains(e)), top, low - top, tall ? "start" : "nearest"); this.roll(moves); return moves.length > 0;
  }
  plan(el, y, height, block = "center") {
    let r = { top: y, height }; const f = this.free, moves = [], boxes = []; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) boxes.push(p);
    const page = boxes.filter((p) => { const q = p.getBoundingClientRect(); return q.height > H() * 0.4 && q.bottom > f.bottom; }).pop();
    for (const p of boxes) {
      const spare = p === page ? this.spare(p) : 0, most = p.scrollHeight - p.clientHeight + spare; if (most < 2) continue; const q = p.getBoundingClientRect(), top = Math.max(q.top, f.top), low = Math.min(q.bottom, f.bottom), room = low - top; if (room < 40) continue;
      const head = Math.min(70, room * 0.12), tall = r.height > room - head, d = block === "start" ? r.top - top : tall ? r.top - top - head : block === "nearest" ? (r.top + r.height > low - 16 ? r.top + r.height - low + 16 : r.top < top + head ? r.top - top - head : 0) : r.top + r.height / 2 - top - (room + head * 0.6) / 2;
      const to = clamp(p.scrollTop + d, 0, most), by = to - p.scrollTop; if (Math.abs(by) > 1.5) { if (to > p.scrollHeight - p.clientHeight + 1) this.extend(p); moves.push({ p, from: p.scrollTop, to }); r = { ...r, top: r.top - by }; }
    }
    return moves;
  }
  /** A page can scroll its last lines above the caption bar: room at its end, as high as the bar. */
  spare(p) { return p.querySelector(":scope>[data-sim-ui=room]") ? 0 : H() - this.bar.top + this.bar.gap; }
  extend(p) { const s = document.createElement("div"); s.setAttribute("data-sim-ui", "room"); s.style.cssText = `flex:none;height:${H() - this.bar.top + this.bar.gap}px`; p.appendChild(s); }
  roll(moves, instant) {
    this.rolling?.ok(); this.rolling = null; if (!moves.length) return Promise.resolve(); const far = Math.max(...moves.map((m) => Math.abs(m.to - m.from))), ms = instant || this.calm ? 0 : clamp(300 + far * 0.42, 340, 620);
    hush(true); if (!ms) { for (const m of moves) m.p.scrollTop = m.to; this.rolled(moves); return Promise.resolve(); }
    return new Promise((ok) => { this.rolling = { moves, ms, t0: performance.now(), ok }; });
  }
  rolled(moves) { requestAnimationFrame(() => requestAnimationFrame(() => { if (this.rolling) return; hush(false); for (const m of moves) m.p.dispatchEvent(new Event("scroll")); })); }

  step(now) {
    const s = this.rolling; if (s) { const u = clamp((now - s.t0) / s.ms, 0, 1); for (const m of s.moves) m.p.scrollTop = m.from + (m.to - m.from) * soft(u); if (u >= 1) { this.rolling = null; this.rolled(s.moves); s.ok(); } }
    if (this.state.moment && now - this.t0 > MOMENT && (!this.turning || now - this.t0 > LONGEST)) this.forward();
    if (this.placed && !this.camera.moving && this.state.mode !== "run") this.set({ mode: "run" });
  }
}
