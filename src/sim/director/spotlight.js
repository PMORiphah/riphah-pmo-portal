// The film's light. The page around sinks into soft navy; what is being talked about keeps its full light, with a warm edge in the element's own
// corners, a glow on the page below and a glint travelling along the edge.
//
// A light never flies and never waits on an empty place: it stays off until its element is there, has stopped moving and the page is in place; then it
// comes up where it belongs and holds on to the element in every frame while the page scrolls. When the subject changes, the old light goes out first.
// It is drawn in portal coordinates on a layer the camera carries along (camera.js), so it cannot lag behind a camera movement.
import { all, lightOf } from "./dom.js";
import { stuck } from "./stage.js";

const DIM = 0.22, OUT = 150, IN = 260, SETTLE = 3, PATIENCE = 800, MAX = 2, EDGE = 8;
const W = () => window.innerWidth, H = () => window.innerHeight, sum = (b) => b.w * b.h;
const join = (a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y, r: Math.max(a.r, b.r) }; };
const near = (a, b, d) => a.x < b.x + b.w + d && b.x < a.x + a.w + d && a.y < b.y + b.h + d && b.y < a.y + a.h + d;
const same = (a, b) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i].x) + Math.abs(p.y - b[i].y) + Math.abs(p.w - b[i].w) + Math.abs(p.h - b[i].h) < 1);

const rectOf = (el, fit) => { if (!fit) return el.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect(); };

export class Spotlight {
  constructor(film = null) { this.film = film; this.want = null; this.lamps = []; this.dim = 0; this.goal = 0; this.dim01 = 1; this.nodes = null; this.clips = new WeakMap(); this.film0 = []; this.last = 0; this.drawnPath = ""; }

  /** nodes: { dim: <path>, room: <g> for the covers, lamps: element } (from Overlay.jsx). */
  attach(nodes) { this.nodes = nodes; if (!nodes) { this.lamps = []; this.drawnPath = ""; } }

  /** targets: selectors, elements or functions (looked up in every frame), or { union: target } for one area around everything it finds.
   *  fit: around the words only, not the empty rest of their line ("roomy": with air above and below too). mode "ring": the edge without the dark (a dialog brings its own). dim: 0 to 1 of the usual depth. */
  set(targets, { mode = "dim", pad = 8, dim = 1, hint = null, fit = false } = {}) {
    const list = Array.isArray(targets) ? targets : targets ? [targets] : [];
    this.want = list.length ? { list, mode, pad, hint, fit, at: performance.now(), still: 0, boxes: [], lit: false } : null;
    this.dim01 = mode === "ring" ? 0 : dim; this.release(); this.onFilm();
  }
  clear() { this.want = null; this.release(); this.onFilm(); }
  release() { for (const l of this.lamps) l.out = true; }

  /** What is aimed at now, in portal coordinates (also used by the tests). */
  aimed() { return this.want ? this.measure(this.want) : []; }
  get lit() { return this.lamps.some((l) => !l.out && l.a > 0.5); }
  /** Whether the light is on this element, or on something inside it or around it. */
  on(el) { return !!this.want && this.want.list.some((t) => all(t?.union ?? t).some((e) => e === el || e.contains(el) || el.contains(e))); }

  // Something of the film itself (the line that says how fresh the data is) lights up by its own style.
  onFilm() { for (const n of this.film0) n.removeAttribute("data-lit"); this.film0 = (this.want?.list || []).flatMap((t) => (typeof t === "string" ? all(t) : [])).filter((n) => !document.body.contains(n)); for (const n of this.film0) n.setAttribute("data-lit", ""); }

  /** The part of an element that can be seen: inside every scrolling box around it, the window, and above the caption bar. */
  see(el, fit) {
    if (!el.isConnected || !document.body.contains(el) || (this.over && !this.over.contains(el))) return null; const r = rectOf(el, fit); if (r.width < 1 || r.height < 1) return null;
    let up = this.clips.get(el); if (!up) { up = []; for (let p = el.parentElement, fixed = getComputedStyle(el).position === "fixed"; p && p !== document.body && !fixed; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(s.overflow + s.overflowY)) up.push(p); fixed = s.position === "fixed"; } this.clips.set(el, up); }
    let x1 = Math.max(0, r.left), y1 = Math.max(0, r.top), x2 = Math.min(W(), r.right), y2 = Math.min(H(), r.bottom);
    for (const p of up) { const q = p.getBoundingClientRect(); x1 = Math.max(x1, q.left); y1 = Math.max(y1, q.top + (p.scrollTop > 0 ? stuck(p, el) : 0)); x2 = Math.min(x2, q.right); y2 = Math.min(y2, q.bottom); }
    return x2 - x1 < 2 || y2 - y1 < 2 ? null : { x: x1, y: y1, w: x2 - x1, h: y2 - y1, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
  }
  /** An open window of the portal: what lies behind it is not lit. */
  dialog() { const l = document.querySelectorAll('body [role="dialog"][aria-modal="true"]'); for (let i = l.length - 1; i >= 0; i--) if (l[i].offsetWidth > 60) return l[i]; return null; }
  /** One area around some elements, with air around it; it remembers whose it is. */
  box(src, pad, fit) {
    const rs = src.map((e) => this.see(e, fit)).filter(Boolean); if (!rs.length) return null; const b = rs.reduce(join), edge = this.film?.menuEdge || 0, left = edge && b.x >= edge - 1 ? edge + EDGE : EDGE, x = Math.max(b.x - pad, left), up = fit === true ? Math.min(pad, 3) : pad, y = Math.max(b.y - up, EDGE);
    const w = Math.min(b.x + b.w + pad, W() - EDGE) - x, h = Math.min(b.y + b.h + up, H() - EDGE) - y; return w > 2 && h > 2 ? { x, y, w, h, r: Math.max(8, Math.min(22, (b.r || 6) + pad * 0.75)), src, pad, fit } : null;
  }
  measure({ list, pad, fit }) {
    let out = list.flatMap((t) => { const uni = t && typeof t === "object" && !t.nodeType && "union" in t, els = all(uni ? t.union : t); return uni ? [this.box(els, pad, fit)] : els.map((e) => this.box([e], pad, fit)); }).filter(Boolean);
    // Neighbours share one light, and there are never more than two.
    for (;;) {
      let best = null; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const extra = sum(join(out[i], out[j])) - sum(out[i]) - sum(out[j]), close = near(out[i], out[j], 5); if ((close || out.length > MAX) && (!best || (close && !best.close) || (close === best.close && extra < best.extra))) best = { i, j, extra, close }; }
      if (!best) return out; const m = { ...join(out[best.i], out[best.j]), src: [...out[best.i].src, ...out[best.j].src], pad, fit }; out = out.filter((_, k) => k !== best.i && k !== best.j); out.splice(best.i, 0, m);
    }
  }

  /** A tall area's light ends at the caption bar instead of running on beneath it. */
  above(b) {
    const f = this.film; if (!f) return b; const c = f.barIn(), x = b.x < c.x + c.w && b.x + b.w > c.x; if (!x) return b;
    const y1 = f.state.top ? Math.max(b.y, c.y + c.h) : b.y, y2 = f.state.top ? b.y + b.h : Math.min(b.y + b.h, c.y - 12); return y2 - y1 < 30 ? b : { ...b, y: y1, h: y2 - y1 };
  }

  /** Runs in every frame, after scrolling and the camera. */
  step(now) {
    const n = this.nodes, dt = Math.min(400, now - this.last); this.last = now; if (!n) return; this.over = this.want || this.lamps.length ? this.dialog() : null; const w = this.want, free = this.film ? this.film.inPlace : true;
    if (w && free) {
      // What is still fading in (a window, a card) has no light on it yet; never longer than two seconds.
      const boxes = this.measure(w); w.still = boxes.length && same(boxes, w.boxes) ? w.still + 1 : 0; if (!w.still) w.since = now; w.boxes = boxes;
      if (!w.lit && boxes.length && !(now - w.at < 2000 && lightOf(boxes[0].src[0]) < 0.5) && (w.still >= SETTLE || (w.still && now - w.since > 90) || now - w.at > PATIENCE)) {
        const first = !w.brought; w.brought = true;
        if (first && this.film?.bring(w.list.flatMap((t) => all(t?.union ?? t)))) { w.still = 0; w.since = w.at = now; } else { w.lit = true; this.film?.framed(boxes, w); }
      }
      if (w.lit) {
        const live = this.lamps.filter((l) => !l.out); boxes.map((b) => this.above(b)).forEach((b, i) => { if (live[i]) live[i].b = b; else this.lamps.push({ b, a: 0, wait: this.lamps.some((l) => l.out && l.a > 0.05) }); }); live.slice(boxes.length).forEach((l) => { l.out = true; });
      }
    }
    if (w) w.at = free ? w.at : now;
    for (const l of this.lamps) if (l.out) { const b = this.box(l.b.src, l.b.pad, l.b.fit); if (b) l.b = this.above(b); else l.a = 0; }   // it goes out on its element, or at once when that has left the picture
    const going = this.lamps.some((l) => l.out);
    for (const l of this.lamps) { if (l.wait && !going) l.wait = false; l.a = l.out ? Math.max(0, l.a - dt / OUT) : l.wait ? 0 : Math.min(1, l.a + dt / IN); }
    for (const l of this.lamps) if (l.out && !l.a) this.drop(l);
    this.lamps = this.lamps.filter((l) => !(l.out && !l.a));
    const lit = this.lamps.some((l) => !l.out); this.goal = lit || (w && w.lit) ? this.dim01 : 0; this.dim += Math.sign(this.goal - this.dim) * Math.min(Math.abs(this.goal - this.dim), dt / 340); this.draw(n);
  }

  draw(n) {
    const f = (v) => v.toFixed(1), box = ({ x, y, w, h, r }) => { r = Math.min(r, w / 2, h / 2); return `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - w)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - h)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}z`; };
    const path = `M0 0H${W()}V${H()}H0Z` + this.lamps.map((l) => box(l.b)).join(""); if (path !== this.drawnPath) { this.drawnPath = path; n.dim.setAttribute("d", path); }
    const o = (this.dim * DIM).toFixed(3); if (n.dim.style.opacity !== o) n.dim.style.opacity = o;
    for (const l of this.lamps) {
      if (!l.el) this.make(l, n); const { b } = l, a = l.a * l.a * (3 - 2 * l.a);
      const at = `translate(${b.x}px,${b.y}px)`, size = `${f(b.w)} ${f(b.h)} ${f(b.r)}`; if (l.at !== at) l.el.style.transform = l.at = at;
      if (l.size !== size) { l.size = size; l.el.style.width = b.w + "px"; l.el.style.height = b.h + "px"; l.el.style.borderRadius = b.r + "px"; l.cover.setAttribute("width", b.w); l.cover.setAttribute("height", b.h); l.cover.setAttribute("rx", b.r); l.sized = 0; }
      if (++l.sized === 8 && !this.film?.calm) this.glint(l);
      l.cover.setAttribute("x", b.x); l.cover.setAttribute("y", b.y); l.cover.style.opacity = ((1 - a) * this.dim * DIM).toFixed(3); l.el.style.opacity = a.toFixed(3);
    }
  }
  make(l, n) {
    l.el = document.createElement("div"); l.el.className = "film-lamp"; l.spark = document.createElement("i"); l.el.append(l.spark); n.lamps.append(l.el);
    l.cover = document.createElementNS("http://www.w3.org/2000/svg", "rect"); n.room.append(l.cover);
  }
  drop(l) { l.run?.cancel(); l.el?.remove(); l.cover?.remove(); }
  /** The glint: a short streak of light that runs along the edge and folds itself around the corners. Played by the browser, no work per frame. */
  glint(l) {
    const { w, h } = l.b, r = Math.min(l.b.r, w / 2, h / 2), k = this.film ? this.film.camera.zoom : 1, turn = (Math.PI / 2) * r, len = 2 * (w + h) - 8 * r + 4 * turn, keys = [];
    const side = (x, y, a, long) => { const c = Math.cos(a), s = Math.sin(a), soft = Math.min(0.5, 60 / k / Math.max(1, long)); for (const [t, sx, o] of [[0, 0.16, 0.25], [soft, 1, 1], [1 - soft, 1, 1], [1, 0.16, 0.25]]) keys.push({ d: long * t, x: x + c * long * t, y: y + s * long * t, a, sx, o }); return long; };
    let done = 0; const legs = [[r, 0, 0, w - 2 * r], [w, r, Math.PI / 2, h - 2 * r], [w - r, h, Math.PI, w - 2 * r], [0, h - r, Math.PI * 1.5, h - 2 * r]], out = [];
    for (const [x, y, a, long] of legs) { keys.length = 0; side(x, y, a, Math.max(0.1, long)); for (const q of keys) out.push({ transform: `translate(${f2(q.x)}px,${f2(q.y)}px) rotate(${f2(q.a)}rad) scale(${f2(q.sx)},1)`, opacity: q.o, offset: Math.min(1, (done + q.d) / len) }); done += long + turn; }
    out.push({ ...out[0], transform: `translate(${f2(r)}px,0px) rotate(${f2(Math.PI * 2)}rad) scale(.16,1)`, offset: 1 });
    l.run?.cancel(); l.run = l.spark.animate(out, { duration: Math.max(3600, Math.min(11000, (len * k) / 0.21)), iterations: Infinity });
  }
}
const f2 = (v) => +v.toFixed(3);
