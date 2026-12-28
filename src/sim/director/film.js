// The film: the director says what happens, this decides how it looks. It owns the camera, the light, the soft wipe over a page change, the scrolling
// and the chapter moments. Nothing here makes a scene wait longer than a few frames: movement runs beside the spoken line.
//
// state (for the React layers): mode "begin" | "opening" | "chapter" | "run" | "closing" · chapter (its number) · moment (true while the chapter's name
// stands beside the portal; number and name are there from its first picture, whatever the page does) · coming (ms: the portal is on its way
// forward and takes this long) · top (the caption bar has moved to the top, because what is shown lies low on the page).
import { Camera } from "./camera.js";
import { Spotlight } from "./spotlight.js";
import { everyFrame, hush, stage, stuck } from "./stage.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), W = () => window.innerWidth, H = () => window.innerHeight;
const FADE = [{ transform: "translateX(0)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }];   // for people who asked for less movement
const MOMENT = 1250, LONGEST = 12000, DARK = 620, NAMED = 480, soft = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);

/** The size of the largest letters in these elements (a figure is what people want to read). */
function letters(els) {
  let big = 0, n = 0; for (const e of els) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode() && n++ < 160) if (w.currentNode.data.trim()) big = Math.max(big, parseFloat(getComputedStyle(w.currentNode.parentElement).fontSize) || 0); }
  return big;
}

export class Film {
  constructor() {
    stage(); this.camera = new Camera(); this.light = new Spotlight(this); this.state = { mode: "begin", chapter: 0, moment: false, coming: 0, top: false }; this.listeners = new Set();
    this.placed = 0; this.there = true; this.turning = null; this.rolling = null; this.nodes = {}; this.sizes(); this.onSize = () => this.sizes(); window.addEventListener("resize", this.onSize);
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
  get free() { return this.state.top ? { top: this.bar.gap + this.bar.h + 10, bottom: H() - 10 } : { top: 0, bottom: this.bar.top - 28 }; }

  // ---- the parts of the film ----
  begin() { this.unlook(); this.ending = null; this.set({ coming: 0, gone: false }); this.light.clear(); this.placed = 0; this.uncover(0); this.set({ mode: "begin", moment: false, chapter: 0, top: false }); this.soon(() => this.camera.back({ ms: 900 })); }
  open() { this.unlook(); this.ending = null; this.set({ coming: 0, gone: false }); this.later = null; this.light.clear(); this.uncover(0); this.placed = 0; this.sizes(); this.set({ mode: "opening", moment: false, chapter: 0, top: false }); this.camera.away({ ms: 480 }); }
  /** The end: the portal goes back into the dark; only then (gone) does the closing picture come. */
  close() {
    this.unlook();
    this.set({ coming: 0 }); this.light.clear(); this.placed = 0; this.uncover(0); this.set({ mode: "closing", moment: false, top: false, gone: this.calm }); const t = performance.now(); this.ending = t;
    this.soon(() => this.camera.away({ ms: 1000 }).then(() => { if (this.ending === t) this.set({ gone: true }); })); setTimeout(() => { if (this.ending === t) this.set({ gone: true }); }, 2600);   // a busy computer starts the movement late: the picture still comes after it
  }
  soon(fn) { const id = (this.later = {}); requestAnimationFrame(() => requestAnimationFrame(() => { if (this.later === id) fn(); })); }
  /** What stands beside the portal goes out first (wait), then the portal comes forward and becomes the whole window again. */
  forward(ms = 1000, wait = 190) { this.set({ moment: false }); this.placed = performance.now() + (this.calm ? 0 : wait + ms * 0.42); this.soon(() => { this.set({ coming: ms }); this.camera.rest({ ms, delay: this.calm ? 0 : wait }); }); }
  /** A scene starts. The first scene of a chapter opens with its moment: the portal steps back beside the chapter's name while the page loads inside it. */
  scene(chapter, first, page, title) {
    this.camera.travelling = null; this.unlook(first && chapter && chapter !== this.state.chapter && !this.calm);
    this.title = title; this.page = page;
    const was = this.state.chapter; this.sizes(); this.set({ top: false }); if (this.state.mode === "opening" && !was) { this.set({ chapter }); return; }
    if (this.state.moment && was === chapter) { this.there = false; return; }   // a jump has opened it
    if (this.covered) this.name(page);
    if (first && chapter && chapter !== was && !this.calm) { this.moment(chapter); return; }
    this.set({ chapter }); if (this.state.mode !== "run" && !this.placed) this.forward();
  }
  /** The portal steps back and out of sight; the arch and the chapter's name stand alone until the page is there. */
  moment(chapter) {
    this.light.clear(); this.placed = 0; this.stepped = false; this.there = false; this.t0 = performance.now(); this.set({ mode: "chapter", moment: true, named: false, coming: 0, chapter, top: false, gone: false });
    this.soon(() => { this.stepped = true; this.camera.back({ ms: DARK, dark: true }); if (this.covered) setTimeout(() => this.uncover(0), DARK * 0.6); });
  }
  /** Previous, Next or a chapter was chosen: the page is out of sight until the new scene stands. opens: the chapter this scene opens. */
  jump(first, page, opens, title) {
    this.camera.travelling = null; this.unlook(opens && !this.calm);
    this.title = title; this.page = page;
    this.ending = null; if (first) { this.open(); return; } this.light.clear(); if (opens && !this.calm) { this.moment(opens); return; }
    this.set({ gone: false, moment: false }); if (this.inPlace) this.camera.rest({ ms: 500 }); this.cover(page); if (this.state.mode !== "run") { this.set({ mode: "run", chapter: this.state.chapter || -1 }); this.forward(900); }
  }
  /** Resolves when nothing of the portal can be seen (it is covered, or has gone into the dark): then it may be cleared up. */
  async unseen() { if (this.state.moment) await this.stepping(); else await this.coming; }

  /** Scene 22 (SixLooks.jsx): the palette button is pressed, the portal goes back into the dark and six windows stand on the water; without a button it comes forward again.
      dark: it stays there, because a chapter opens next. */
  looks(el, dark) {
    const t = (this.looking = {}), then = (ms, fn) => setTimeout(() => { if (this.looking === t) fn(); }, this.calm ? 0 : ms); this.light.clear();
    if (!el) { if (!this.state.looks) return; this.set({ looks: 2 }); if (dark && !this.calm) return; this.camera.rest({ ms: 1150, delay: this.calm ? 0 : 160 }); then(1350, () => { this.looking = null; this.set({ looks: 0 }); }); return; }
    this.press(el); then(330, () => { this.camera.away({ ms: 950 }); then(420, () => this.set({ looks: 1 })); });
  }
  /** Whatever comes next, the windows are gone and the portal is back; dark: a chapter opens, so it stays where it is. */
  unlook(dark) { const was = this.looking; this.looking = null; if (!was) return; this.set({ looks: 0 }); if (this.state.mode === "run" && !dark) this.camera.rest({ ms: 700 }); }

  // ---- light and camera ----
  /** The light has found its place: the camera frames it. */
  framed(boxes, { hint }) {
    if (hint === "stay" && !this.calm) return;   // the camera is under way along the page (travel.js); the light goes with it
    const cam = this.camera, edge = this.menuEdge || 0, menu = boxes.every((b) => b.x + b.w <= (this.menuEdge || 0) + 4), o = { bar: this.bar, edge, text: menu ? 0 : letters(boxes.flatMap((b) => b.src || [])), ...(typeof hint === "object" ? hint : null), whole: hint === "whole" || menu }; cam.frame(boxes, o);
    // What lies too low for the bar even so: the bar goes to the top, unless it would cover it there.
    const b = boxes.map((q) => cam.toWindow(q)).filter((q) => q.x + q.w > (this.menuEdge || 0) + 24), low = b.some((q) => q.y + q.h > this.bar.top), high = b.some((q) => q.y < this.bar.gap + this.bar.h + 8); this.set({ top: low && !high });
  }
  /** Before something in the menu or in a tab strip is pressed: it is seen being pressed. */
  press(el) {
    const n = this.nodes.press, r = el?.getBoundingClientRect(); if (!n || !r || r.width < 2 || this.calm || !this.inPlace) return; this.pressing?.cancel(); const seen = this.light.see(el); if (!seen || seen.h < r.height * 0.6) return;   // under the page's fixed head, say: nothing to show
   
    n.style.borderRadius = (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8) + "px"; this.pressed = el; this.hold();
    this.pressing = n.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "scale(1)", offset: 0.22 }, { opacity: 1, transform: "scale(1)", offset: 0.55 }, { opacity: 0, transform: `scale(${1 + 14 / Math.max(40, r.width)},${1 + 12 / Math.max(24, r.height)})` }], { duration: 760, easing: "ease-out" });
  }

  /** The frame of what was pressed stays on it, and goes when that has gone or something has opened above it. */
  hold() {
    const el = this.pressed, r = el?.isConnected ? el.getBoundingClientRect() : null, d = this.light.dialog(); if (!el) return; if (!r || r.width < 2 || (d && !d.contains(el))) { this.pressing?.cancel(); this.pressed = null; return; }
    if (this.pressing?.playState === "finished") { this.pressed = null; return; } Object.assign(this.nodes.press.style, { left: r.x + "px", top: r.y + "px", width: r.width + "px", height: r.height + "px" });
  }
  /** A tab of the page: the camera is on its way back to the whole page while the new tab opens. */
  tab(el) { this.later = null; this.light.clear(); if (this.inPlace) this.camera.rest({ ms: 700 }); this.press(el); }

  // ---- a page change ----
  /** Covers the page with a wipe of light, then acts (the click on the menu), so nobody sees a page come apart or load. At a chapter's start the dark does it. */
  async turn(el, act, page = el.dataset.nav) {
    if (this.state.moment) { await this.stepping(); act(); return; }
    this.light.clear(); if (this.inPlace) this.camera.rest({ ms: 620 }); this.set({ top: false }); this.press(el); await this.cover(page); act();
  }
  /** Until the portal has gone into the dark (its movement is the browser's own by then, so a heavy page cannot make it stutter). */
  async stepping() { const t = performance.now(); while (this.state.moment && !(this.stepped && this.camera.gone > 0.62) && performance.now() - t < 1200) await new Promise((ok) => setTimeout(ok, 16)); await new Promise((ok) => this.soonest(ok)); }
  /** The page's icon and name, as its line in the menu has them, on the cover. */
  name(page) {
    const n = this.nodes.name, key = `${page}|${page === this.page ? this.title : ""}`, m = page && document.querySelector(`[data-nav="${page}"]`); if (!n || this.named === key || (page && !m)) return; this.named = key;
    const icon = m?.querySelector("svg")?.cloneNode(true), b = document.createElement("b"); b.textContent = (page === this.page && this.title) || m?.getAttribute("aria-label") || [...(m || n).querySelectorAll("span")].map((s) => s.textContent.trim()).find((t) => /\p{L}{2}/u.test(t)) || "";
    if (icon) { icon.removeAttribute("class"); icon.removeAttribute("style"); icon.setAttribute("stroke-width", "1.5"); icon.setAttribute("stroke", "#F3C679"); } n.replaceChildren(...[icon, b, document.createElement("i")].filter(Boolean));
  }
  /** The panel and what stands on it move against each other: the name stays in its place while the edge of light passes over it. */
  slide(from, to, o) {
    const n = this.nodes.wipe, m = this.nodes.name, x = (s) => (s ? `calc(${s * 100}% + ${s * 160}px)` : "0px"), go = (el, s) => el.animate(this.calm ? (to ? [...FADE].reverse() : FADE) : [{ transform: `translateX(${x(s * from)})` }, { transform: `translateX(${x(s * to)})` }], o);
    this.wiping?.forEach((a) => a.cancel()); this.wiping = [go(n, 1), go(m, -1)]; return this.wiping[0].finished.catch(() => {});
  }
  cover(page) {
    this.name(page); this.turning = performance.now(); const n = this.nodes.wipe; if (this.covered || !n) return this.coming || Promise.resolve(); this.join(); this.covered = true;
    const pass = this.slide(-1, 0, { duration: 190, easing: "cubic-bezier(.3,.1,.5,1)", fill: "both" }), late = (ms) => new Promise((ok) => setTimeout(ok, ms));
    // The page's name comes only when the page takes its time; a quick one is a passing light, nothing to read. Out of a close picture it waits until the camera is back.
    this.naming?.cancel(); this.naming = n && this.nodes.name.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: Math.max(NAMED, this.inPlace && this.camera.zoom > 1.05 ? 640 : 0), fill: "backwards" });
    // On a busy machine the browser starts it late: the new page must not come before the cover has been drawn.
    this.coming = Promise.race([this.wiping[0].ready.catch(() => {}).then(() => Promise.race([pass, late(320)])), late(900)]); return this.coming;
  }
  /** The page opens on a close picture: the cover lets go of the camera and closes over the menu too, so nobody sees it move or grow. */
  async part() {
    const { over, side } = this.nodes; if (!over) return; for (let k = 0; k < 40 && this.camera.moving; k++) await new Promise((ok) => setTimeout(ok, 24)); await this.coming; if (!this.covered) return;
    this.apart = true; this.camera.riders.delete(over); over.style.transform = "none"; this.siding = side.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, fill: "both" }); await this.siding.finished.catch(() => {});
  }
  join() { if (!this.apart) return; this.apart = false; this.siding?.cancel(); if (this.nodes.over) this.camera.add(this.nodes.over); }
  uncover(ms = 380) {
    this.turning = null; if (!this.covered) return; this.covered = false; this.coming = null; if (!this.nodes.wipe) return;
    if (this.apart) { if (ms) { this.nodes.side.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }); this.siding.cancel(); setTimeout(() => this.join(), ms); } else this.join(); }
    if (ms) this.slide(0, 1, { duration: ms, easing: "cubic-bezier(.4,0,.3,1)", fill: "backwards" }); else { this.wiping?.forEach((a) => a.cancel()); this.wiping = null; } this.opened = performance.now() + ms * 0.6;
  }
  /** The new page stands. */
  ready() {
    this.there = true; if (this.state.moment) return; const c = this.coming; if (this.covered) c.then(() => this.soonest(() => { if (this.coming === c) this.uncover(); })); else this.turning = null;
  }
  /** Resolves when the new page can be seen (after a chapter's name: when it has come forward). */
  async shown() {
    const from = performance.now(); while (!this.inPlace && this.state.mode !== "opening" && performance.now() - from < 5000) await new Promise((ok) => setTimeout(ok, 24)); const t = performance.now(); while ((this.covered || performance.now() < this.opened) && performance.now() - t < 900) await new Promise((ok) => setTimeout(ok, 24));
  }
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
    if (rs.every((r) => r.right <= (this.menuEdge || 0) + 4) && els.every((e) => (this.light.see(e)?.h || 0) > e.getBoundingClientRect().height * 0.9)) return false;   // the menu stands beside the bar: what can be seen of it stays where it is
    const top = Math.min(...rs.map((r) => r.top)), low = Math.max(...rs.map((r) => r.bottom)), room = f.bottom - f.top, tall = low - top > room - 24;
    if (tall ? top < f.top + room * 0.3 : top >= f.top && low <= f.bottom) return false; const moves = this.plan(els.find((e) => document.body.contains(e)), top, low - top, tall ? "start" : "nearest"); this.roll(moves); return moves.length > 0;
  }
  plan(el, y, height, block = "center") {
    let r = { top: y, height }; const f = this.free, moves = [], boxes = []; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) boxes.push(p);
    const page = boxes.filter((p) => { const q = p.getBoundingClientRect(); return q.height > H() * 0.4 && q.bottom > f.bottom; }).pop();
    for (const p of boxes) {
      const spare = p === page ? this.spare(p) : 0, most = p.scrollHeight - p.clientHeight + spare; if (most < 2) continue; const q = p.getBoundingClientRect(), top = Math.max(q.top + stuck(p, el), f.top), low = Math.min(q.bottom, f.bottom), room = low - top; if (room < 40) continue;
      const head = Math.min(70, room * 0.12), tall = r.height > room - head, d = block === "start" ? r.top - top : tall ? r.top - top - head : block === "nearest" ? (r.top + r.height > low - 28 ? r.top + r.height - low + 28 : r.top < top + head ? r.top - top - head : 0) : r.top + r.height / 2 - top - (room + head * 0.6) / 2;
      const to = clamp(p.scrollTop + d, 0, most), by = to - p.scrollTop; if (Math.abs(by) > 1.5) { if (to > p.scrollHeight - p.clientHeight + 1) this.extend(p); moves.push({ p, from: p.scrollTop, to }); r = { ...r, top: r.top - by }; }
    }
    return moves;
  }
  /** A page can scroll its last lines above the caption bar: room at its end, as high as the bar. */
  spare(p) { return p.querySelector(":scope>[data-sim-ui=room]") ? 0 : H() - this.bar.top + this.bar.gap; }
  extend(p) { const s = document.createElement("div"); s.setAttribute("data-sim-ui", "room"); s.style.cssText = `flex:none;height:${H() - this.bar.top + this.bar.gap}px`; p.appendChild(s); }
  roll(moves, instant, long) {
    this.rolling?.ok(); this.rolling = null; if (!moves.length) return Promise.resolve(); const far = Math.max(...moves.map((m) => Math.abs(m.to - m.from))), ms = instant || this.calm ? 0 : long || clamp(300 + far * 0.42, 340, 620);
    hush(true); if (!ms) { for (const m of moves) m.p.scrollTop = m.to; this.rolled(moves); return Promise.resolve(); }
    return new Promise((ok) => { this.rolling = { moves, ms, t0: performance.now(), ok }; });
  }
  rolled(moves) { requestAnimationFrame(() => requestAnimationFrame(() => { if (this.rolling) return; hush(false); for (const m of moves) m.p.dispatchEvent(new Event("scroll")); })); }

  step(now) {
    this.hold(); const s = this.rolling; if (s) { const u = clamp((now - s.t0) / s.ms, 0, 1); for (const m of s.moves) m.p.scrollTop = m.from + (m.to - m.from) * soft(u); if (u >= 1) { this.rolling = null; this.rolled(s.moves); s.ok(); } }
    if (this.state.moment) {
      if (this.stepped && !this.state.named && (this.camera.gone > 0.3 || now - this.t0 > 900)) this.set({ named: true });   // never over a page that still stands
      if (this.stepped && this.there && this.camera.dark && this.camera.gone === 1) { this.camera.back({ ms: 420 }); }   // the page stands: it appears on the water beside its name
      if (this.stepped && now - this.t0 > MOMENT && (this.there || now - this.t0 > LONGEST)) this.forward();
    }
    // Nothing is shown any more (a dialog has closed, a light went out): the camera comes back to the whole page.
    const w = this.light.want; if (!this.inPlace || this.rolling || this.camera.travelling || (w && (!w.lit || w.boxes.length))) this.idle = now; else if (now - this.idle > 650 && this.camera.zoom > 1.02 && !this.camera.moving) this.camera.rest({ ms: 900 });
    if (this.placed && !this.camera.moving && this.state.mode !== "run" && this.state.coming) this.set({ mode: "run", coming: 0 });
  }
}
