// Portfolio demo: how the tour moves on a computer. For each step the light goes to the place a person would press (the menu, a tab,
// a row), presses it, and opens on the thing itself; the card takes the nearest seat where it covers nothing it talks about; then the
// assistant does something there (acts.js), and takes it back before it goes on. Built on the portal's own tour (src/tour/light.js,
// place.js, act.js). No React in here: DeskTour.jsx draws the card and hands over its elements.
import { find, fire, meet, shown, wait } from "../../../src/tour/act.js";
import { areaOf, makeLight } from "../../../src/tour/light.js";
import { place, scrollFor } from "../../../src/tour/place.js";
import { ACTS, spot as named } from "./acts.js";

export const FORMS = [{ key: "tall", w: 440 }, { key: "wide", w: 740 }], OVER = 50;     // the card's two shapes, and how far the assistant stands above it
const BAR = 40;                                                                          // the demo's own bar stays free
const PINNED = '[data-tour="tab-strip"], [data-tabstrip], [data-projects-toolbar]';

const frames = (n = 2) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
const rectOf = (n) => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
const lift = (b, by) => ({ ...b, t: b.t - by, b: b.b - by });
// A page that is still loading or drawing in: the card is placed once the thing has its size.
const settled = async (el) => {
  let was = "";
  for (const t0 = performance.now(); performance.now() - t0 < 900; await wait(80)) { const r = el.getBoundingClientRect(), k = `${Math.round(r.width / 4)} ${Math.round(r.height / 4)} ${Math.round(r.top / 4)}`; if (k === was) return; was = k; }
};
function scrollerOf(el) {
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement)
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 4) return n;
  return null;
}
const gone = async (sel, ms = 14000) => { for (const t0 = performance.now(); document.querySelector(sel) && performance.now() - t0 < ms;) await wait(60); };

/** dom: { layer, veil, guard, halo, card, inner } (refs); steps(): the steps in use; facts; role: who the page is opened as;
    on: { step(k), seat(s), up(v), dim(v), alone(v), land(k, busy), lost(s), role(k), end() }; gaze(): the assistant's eyes. */
export function makeWalk({ dom, steps, facts, role, still, on, gaze }) {
  const light = makeLight({ veil: dom.veil.current, guard: dom.guard.current, halo: dom.halo.current, still });
  const nav = () => window.__DEMO__.nav, view = () => window.__DEMO__.view || {};
  let job = 0, over = false, at = -1, undo = null, seat = null, lit = null, high = false;
  light.start(innerWidth / 2, innerHeight / 2);

  // ── The card's seat ──────────────────────────────────────────────────
  // Both shapes are measured with the words of this step; the class on the inside changes nothing on screen.
  const forms = () => {
    const n = dom.inner.current;
    if (!n) return FORMS.map((f) => ({ ...f, h: f.key === "tall" ? 330 : 214 }));
    const was = n.className, out = FORMS.map((f) => { n.className = f.key === "wide" ? "tc-in wide" : "tc-in"; return { ...f, h: n.offsetHeight }; });
    n.className = was;
    return out.filter((f) => f.w < innerWidth - 60);
  };
  // `dy`: how far the page is still going to scroll. `stay`: within a step the card keeps its shape, and its seat when it can.
  const sit = (el, o, dy = 0, stay = o.stay) => {
    const b = light.want(el, o), bar = high ? 0 : BAR, shun = [...document.querySelectorAll('[role="tooltip"]')].filter(shown).map((n) => lift(rectOf(n), bar));
    const s = place({ box: lift({ ...b, t: Math.max(3, b.t - dy), b: b.b - dy }, bar), forms: forms(), over: OVER, W: innerWidth, H: innerHeight - bar, was: seat && { ...seat, y: seat.y - bar }, shun, stay, seat: o.seat });
    seat = { ...s, y: s.y + bar, cut: s.cut == null ? undefined : s.cut + bar };
    on.seat(seat);
    return seat;
  };
  // Brings a thing into view, with room for the card. Returns how far the page is about to scroll.
  const bring = (el, o, smooth) => {
    const sc = scrollerOf(el);
    if (!sc) return 0;
    const v = sc.getBoundingClientRect(), r = light.want(el, o), raw = areaOf(el, o);
    // What stays at the top of the page while it scrolls: the tabs, the search row above the list.
    const pin = [...document.querySelectorAll(PINNED)].find((n) => shown(n) && !n.contains(el) && !el.contains(n) && getComputedStyle(n).position === "sticky");
    const title = pin?.matches("[data-tabstrip]") ? document.querySelector("[data-project-bar]")?.offsetHeight : 0;     // slides in over the tabs once the page has scrolled
    const top = Math.max(0, v.top) + (pin ? pin.offsetHeight + (title || parseFloat(getComputedStyle(pin).top) || 0) : 0);
    const card = Math.min(...forms().map((f) => f.h)), room = innerWidth - (r.r - r.l) > FORMS[0].w + 330 ? 24 : card + OVER + 36;
    const free = Math.min(innerHeight, v.bottom) - top - 14 - card - OVER - 36;
    const want = o.foot && raw.bottom - raw.top > free ? raw.bottom - top - 14 - free : scrollFor({ box: { t: raw.top, b: Math.max(raw.top, Math.min(raw.bottom, r.b)) }, view: { t: top, b: Math.min(innerHeight, v.bottom) }, room, tall: o.top });
    const by = Math.max(-sc.scrollTop, Math.min(sc.scrollHeight - sc.clientHeight - sc.scrollTop, want));
    if (Math.abs(by) < 3) return 0;
    const glide = smooth && !still;
    sc.scrollBy({ top: by, behavior: glide ? "smooth" : "instant" });
    return glide ? by : 0;
  };
  // One of the portal's own windows, made as small as it must be to stand above the card.
  const fit = (el) => {
    Object.assign(el.style, { scale: "", translate: "", transformOrigin: "50% 0", maxHeight: "none" });
    const r = el.getBoundingClientRect(), room = innerHeight - (forms().find((f) => f.key === "wide") || forms()[0]).h - OVER - 62;
    // A very long one keeps letters of a readable size and shows its beginning.
    if (r.height > room) { const k = Math.max(0.82, room / r.height); Object.assign(el.style, { maxHeight: `${room / k}px`, scale: String(k) }); el.style.translate = `0 ${18 - el.getBoundingClientRect().top}px`; }
    else if (r.top + r.height > room + 18) el.style.translate = `0 ${Math.max(18 - r.top, room + 18 - r.bottom)}px`;
  };

  // ── The light ────────────────────────────────────────────────────────
  const look = (b) => gaze()?.at((b.l + b.r) / 2, (b.t + b.b) / 2);
  // The card steps out of the way first; only then does the light come to where it stood.
  const clear = async (b) => {
    const c = dom.card.current?.querySelector(".tc-box"), t0 = performance.now();
    while (c && performance.now() - t0 < 700) {
      await frames(1);
      const r = c.getBoundingClientRect();
      if (r.right < b.l || r.left > b.r || r.bottom < b.t || r.top > b.b) return;
    }
  };
  const shine = async (el, o, ms, smooth) => {
    const my = job, dy = bring(el, o, smooth), b = light.want(el, o), was = light.box;
    lit = null;
    const s = sit(el, o, dy);
    o.cut = s.cut;
    // The card's new place is where the light still stands: the light closes meanwhile, and opens on the next thing.
    if (o.stay && was && s.x < was.r && s.x + s.w > was.l && s.y - OVER < was.b && s.y + s.h > was.t) light.shut(170);
    look(b);
    await clear({ ...b, t: b.t - dy, b: Math.min(b.b - dy, o.cut ?? Infinity) });
    if (my !== job) return;
    // Meanwhile the page may have put the finished thing in the place of the one that was loading.
    if (!el.isConnected) el = o.find?.() || el;
    if (!dy && el.isConnected) o.cut = sit(el, o).cut;
    lit = { el, o };
    await light.to(el, { ...o, roof: scrollerOf(el)?.getBoundingClientRect().top }, ms);
  };
  // The light goes to the place a person would press, and presses it.
  const press = async (sel, act, live, quiet) => {
    const el = typeof sel === "string" ? await meet(sel, 1600) : sel;
    if (!live()) return;
    if (el && !quiet) {
      lit = null;
      el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      const r = rectOf(el), s = seat;
      if (s && r.r > s.x - 12 && r.l < s.x + s.w + 12 && r.b > s.y - OVER - 12 && r.t < s.y + s.h + 12) sit(el, {}, 0, true);
      look(r);
      await clear(r);
      if (!live()) return;
      await light.to(el, { sheen: false }, 400);
      if (!live()) return;
      light.press(); await wait(still ? 0 : 150);
      if (!live()) return;
    }
    if (act) await act(el); else el?.click();
  };
  // A ring where the assistant presses something that is lit already.
  const tap = (el) => {
    const r = el.getBoundingClientRect(), n = document.createElement("div");
    n.className = "tl-tap"; n.style.left = `${r.left + r.width / 2}px`; n.style.top = `${r.top + r.height / 2}px`;
    dom.layer.current?.append(n);
    n.animate(still ? [{ opacity: 0.9 }, { opacity: 0 }] : [{ transform: "scale(1.5)", opacity: 0 }, { transform: "scale(.62)", opacity: 1, offset: 0.42 }, { transform: "scale(.5)", opacity: 1, offset: 0.55 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 780, easing: "ease-out" }).onfinish = () => n.remove();
    return wait(still ? 0 : 380);
  };
  // Resolves when the person moves the mouse, turns its wheel or presses. A page that changes under a resting mouse does not count.
  const stirred = () => new Promise((ok) => {
    const kinds = ["pointermove", "wheel", "pointerdown"], go = (e) => { if (e.type === "pointermove" && !e.movementX && !e.movementY) return; kinds.forEach((k) => removeEventListener(k, go, true)); ok(); };
    kinds.forEach((k) => addEventListener(k, go, { capture: true, passive: true }));
  });

  // ── The assistant's own corner ───────────────────────────────────────
  // While the tour runs the assistant is on the card; at the step about the assistant it flies into its corner, and is back afterwards.
  let away = false;
  const homeward = (yes) => {
    if (yes === !away) return;
    away = !yes;
    document.body.classList.toggle("dt-away", away);
    if (yes) document.querySelector("[data-assistant-dock]")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 1 : over ? 700 : 160, easing: "ease-out" });
    else dom.card.current?.querySelector(".tc-face")?.animate([{ transform: "translateY(16px) scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: still ? 1 : 420, easing: "cubic-bezier(.2,.86,.2,1.02)" });
  };
  const flyHome = async (el, live) => {
    const f = dom.card.current?.querySelector(".tc-face");
    if (f && !still && away) {
      const a = f.getBoundingClientRect(), b = el.getBoundingClientRect(), x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
      await f.animate([{ transform: "none" }, { transform: `translate(${x * 0.42}px,${Math.min(y, 0) * 0.5 - 70}px) scale(1.12)`, offset: 0.45 }, { transform: `translate(${x}px,${y}px) scale(${Math.min(1, b.width / a.width)})` }], { duration: 900, easing: "cubic-bezier(.45,.05,.3,1)" }).finished.catch(() => {});
    }
    if (!live()) return;
    homeward(true); on.alone(true);
    light.press();
  };

  // ── One step ─────────────────────────────────────────────────────────
  const deep = (v) => dom.layer.current?.style.setProperty("--deep", String(v));
  const back = async () => { const f = undo; undo = null; if (f) { try { await f(); } catch { /* the page moved on by itself */ } } };
  const go = async (k, d = 1) => {
    const s = steps()[k];
    if (!s) return d > 0 ? on.end() : undefined;
    const my = ++job, live = () => my === job && !over, before = at >= 0 ? steps()[at] : null, act = ACTS[s.id] || {};
    // Another person's view: the page comes back as that person, at this step.
    if (!s.any && (s.role || "pmo") !== role) { lit = null; await back(); if (live()) on.role(k); return; }
    at = k; on.step(k); lit = null;
    const undone = undo; undo = null;
    if (!s.home) { homeward(false); on.alone(false); }
    // A window opens or closes: the light shuts and the veil is full meanwhile, so the page behind never flashes.
    if (before && before !== s && (before.up || s.up)) { deep(1); await light.shut(); if (!live()) { undo ||= undone; return; } }
    if (undone) { try { await undone(); } catch { /* the page moved on by itself */ } }
    await frames(2);
    if (!live()) return;
    high = !!s.up; on.up(s.up || false);

    // What the step changes goes on this pile, and is taken back from the top when it is left.
    const pile = [], keepUndo = (f) => { if (f) pile.push(f); };
    undo = async () => { while (pile.length) await pile.pop()(); };
    keepUndo(act.prepare?.(facts));

    // 1. Get there: through the menu, the row of the project, its tab.
    let moved = !!(s.up || s.deep);
    const menu = async (id) => { moved = true; await press(`[data-sidebar] [data-nav="${id}"]`, () => nav().goTo(id), live); if (live()) await light.shut(); };
    const id = s.project && facts.ids[s.project];
    if (s.page || s.project) if (id ? view().projectId !== id : view().projectId || s.page !== view().page) {
      if (view().projectId || view().page !== (s.page || "proj")) await menu(s.page || "proj");
      if (!live()) return;
      if (id) {
        const row = await meet(`[data-tour="projects-table"] [data-project-id="${id}"]`, 1200);
        if (!live()) return;
        if (row) await press(row, () => nav().openProject(id), live); else nav().openProject(id);
        if (live()) await light.shut();
      }
    }
    if (!live()) return;
    if (s.tab) {
      const tab = `[data-tour="tab-strip"] [data-tab="${s.tab}"]`, el = await meet(tab, 3000);
      if (!live()) return;
      if (el && !el.hasAttribute("aria-current")) await press(tab, null, live, moved && !id);
      if (!live()) return;
    }
    keepUndo(act.shut);
    for (const v of [].concat(s.via || [])) { if (!find(named(v.unless, facts))) { await press(named(v.at, facts), null, live, moved && !s.up); moved = true; } if (!live()) return; }

    // 2. Find it. What is not there leaves the tour: the light never stands on nothing.
    const seek = () => find(named(s.at, facts)), el = await meet(named(s.at, facts), s.wait || 5000);
    if (!live()) return;
    if (!el) { on.lost(s); return go(d > 0 ? k : Math.max(0, k - 1), k === 0 ? 1 : d); }

    // 3. Light it, with the card near it. A page in a new look is seen by itself first.
    await gone("#pmo-apply");
    if (!live()) return;
    if (s.first && before !== s) { on.dim(false); await wait(s.first); if (!live()) return; }
    await settled(el);
    if (!live()) return;
    if (s.fit) fit(el);
    deep(s.deep ?? 1);
    const o = { live: false, grow: s.grow, with: s.with, until: s.until ? find(s.until) : null, rad: s.round ? 999 : s.rad, top: s.top, foot: s.foot, seat: s.seat, find: seek };
    on.dim(true);
    await shine(el, o, 600, !s.page);
    if (!live()) return;
    if (s.home) await flyHome(el, live);
    if (!live()) return;
    dom.halo.current.dataset.at = s.id;

    // 4. Show it at work. `lead` takes the light somewhere else on the way.
    const lead = async (to, m = {}) => {
      const n = typeof to === "string" ? await meet(to, m.ms || 1500) : to;
      if (!n || !live()) return null;
      if (m.press) { await press(n, null, live); return n; }
      if (m.fit) fit(n);
      await shine(n, { live: false, stay: true, find: () => (typeof to === "string" ? find(to) : null), ...m }, 560, true);
      return n;
    };
    let ok;
    on.land(k, new Promise((r) => { ok = r; }));
    if (act.show) {
      try {
        const done = await act.show(el, { live, lead, tap, facts, fit, on, still, lite: on.mode === "highlights" });
        if (done && !live()) await done(); else keepUndo(done);
      } catch (e) { console.info("tour: " + s.id, e); }
    }
    ok();
    if (!live()) return;
    if (!s.live) return light.set({ live: false });
    // The mouse may be resting on the page where the card stood: what is lit answers from its first real movement, not before.
    if (matchMedia("(hover: hover)").matches) await stirred();
    if (live()) light.set({ live: true });
  };

  // A page may still be loading when the light arrives; the card makes room when the thing grows.
  const watch = setInterval(() => {
    const l = lit;
    if (l && !l.el.isConnected) l.el = l.o.find?.() || l.el;
    if (!l?.el.isConnected || dom.halo.current?.dataset.rest !== "1") return;
    const b = light.want(l.el, l.o), s = `${Math.round(b.l / 6)} ${Math.round(b.t / 6)} ${Math.round(b.r / 6)} ${Math.round(b.b / 6)}`;
    if (s !== l.s) { l.s = s; light.set({ cut: sit(l.el, l.o).cut }); }
  }, 350);

  const corner = () => { const n = find('[data-tour="assistant-launcher"]')?.getBoundingClientRect(); return n ? { x: n.left + n.width / 2, y: n.top + n.height / 2 } : { x: innerWidth - 60, y: innerHeight - 60 }; };
  return {
    go, corner,
    get at() { return at; },
    /** The card starts here (the choice window, the assistant's corner). */
    from(s) { seat = s; },
    away: () => homeward(false),
    /** Takes back what the assistant did, and gathers the light in the middle: for the choice and the goodbye. */
    async rest() { job++; lit = null; const b = back(); homeward(false); on.alone(false); high = false; on.up(false); deep(1); on.dim(true); await b; await light.in(innerWidth / 2, innerHeight / 2 - 150, 480); },
    /** Leaves the page as it was. */
    async leave() { over = true; job++; lit = null; await back(); homeward(true); const c = corner(); light.in(c.x, c.y, 380); },
    resize() { light.resize(); },
    stop() { job++; },
    end() { over = true; job++; clearInterval(watch); light.end(); document.body.classList.remove("dt-away"); undo?.(); undo = null; },
    fire,
  };
}
