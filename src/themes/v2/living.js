// living.js: the shared living engine of the Version 2.0 themes (Dec 2026, /preview/ only; production drops it because
// only v2 theme files import it). Vanilla, no packages. One shared loop drives every layer and every spring.
//
// ─── API ─────────────────────────────────────────────────────────────────────────────────────────────────────────
//  import { alive, layer, livingCss, enterCss, GLSL, rgb, pulse } from "./living.js";   (also re-exported by kit2.js)
//
//  alive(o, opts?)            Call once from the theme's live(o). Starts the shared pieces (each can be switched off):
//    opts.signals  = true     pointer signals for CSS on html (see CSS VARIABLES)
//    opts.spot     = true | "selector"   per-element spotlight on cards, rows, tabs, buttons ([data-spot], --spot-x/y)
//    opts.tilt     = true | "selector"   spring 3D tilt + press on card bodies (fine pointers only)
//    opts.tiltMax  = 3.5      max tilt in degrees
//    opts.magnet   = true | "selector"   magnetic pull on primary buttons (default: buttons with a solid, saturated fill
//                             and high-contrast text, 56-360 px wide; add [data-magnetic] to force one)
//    opts.enter    = true     choreography: html[data-enter] for 1.1 s after a page or tab change
//    opts.see      = "#hex"   see-through: the app shell and page columns whose inline background is this colour (the
//                             theme's tokens.page) get [data-see], so CSS can make them transparent and the app layer shows
//                             in the gutters (livingCss({ see }) writes that rule). Fixed overlays are never marked.
//    Under reduced motion: no springs, no entrances (the spotlight still follows the pointer: direct manipulation).
//    On coarse pointers: no tilt, no magnet, no spotlight (touch never hovers).
//    Returns the hub (rarely needed): { pulse(v), state, layers }.
//
//  layer(opts) -> handle      A living canvas. Never throws; always returns a handle (even when nothing can be drawn).
//    The canvas is built when the browser is idle after boot (at most ~0.7 s later), so shader compilation never
//    competes with the portal's first render; until then the page shows what is behind it.
//    where    = "app" | "sidebar" | "hero" | "tabs" | "<css selector>"
//               app:     fixed behind the whole app (body > canvas, top 0, 100% × 100vh, z-index -1). Visible only where
//                        the app is see-through (alive({ see }) + livingCss({ see })). Paint the theme's page colour on
//                        body only, never a background on html (it would make body's background cover the canvas).
//               sidebar: absolute inside [data-sidebar] (z-index -1: above the sidebar fill and its ::before, under ::after
//                        and the navigation)
//               hero:    absolute inside [data-tour="hero"] > .pmo-scan (z auto: over the .pmo-scan ::before art, under its
//                        ::after and every figure; a mask on .pmo-scan applies to it; the hero itself is never touched)
//               tabs:    absolute inside #pmo-bottom-tabs (phones; z-index -1, above its ::before)
//               a selector: absolute inside that element, z-index -1 (opts.z to change). The host must be positioned and
//                        a stacking context (e.g. position: relative; isolation: isolate in the theme CSS), or the canvas
//                        falls behind the host's own background. Never use [data-tour="hero"] itself (use "hero").
//               Region layers re-attach when React replaces the host; they pause while the host is missing (another
//               page) or off-screen.
//    fragment = GLSL ES 1.0 fragment shader body with its own `void main()` (WebGL1, one full-screen triangle). Standard
//               uniforms are declared for you (do not redeclare): u_time (s; wraps every ~4.5 h, every 256 s on
//               mediump-only GPUs), u_res (internal px), u_pointer (vec2 0..1, smoothed over 160 ms, GL y-up, relative to
//               the layer), u_energy (0..1 pointer energy, decays in ~0.7 s), u_scroll (CSS px of the page scroller),
//               u_dpr (internal px per CSS px), u_pulse (1 on a page/tab change, decays in ~1.2 s), u_focus (vec4
//               x,y,w,h in internal px, GL y-up: the card under the pointer), u_focusA (0..1 spring), u_seed.
//               Theme uniforms (opts.uniforms) and rects are declared too (float / vecN from the value) unless your
//               fragment declares them. Prepend GLSL (hash, noise, fbm, rot, sdBox, dither) yourself: fragment: GLSL + `...`.
//    draw2d   = (ctx, f) => void  canvas-2D painter, used when there is no fragment or no WebGL. f = { t, dt, w, h, dpr,
//               pointer:{x,y} (0..1, y down), energy, scroll, pulse, focus:{x,y,w,h,a} (internal px, y down), u (theme
//               uniforms evaluated), calm, first }. Paint the whole canvas each call (alpha:false for app).
//    uniforms = { name: number | [x,y(,z,w)] | () => number | () => array }   read every frame (functions too)
//    rects    = { name: "selector" }  vec4 uniform per element (x, y, w, h in internal px, GL y-up), kept up to date on
//               scroll, resize and when the element is replaced
//    scale    = internal px per CSS px: a number, or "device" (= device resolution). Always capped at the device pixel
//               ratio, itself capped at 2 (DPR_CAP): on a retina phone or Mac "device" = 2 internal px per CSS px, on a
//               1x monitor 1. Defaults: REGION layers (hero, sidebar, tabs, selector hosts) "device"; APP layer 0.5
//               desktop / 0.4 phone. On software GL (SwiftShader, llvmpipe: headless tests, a PC without a GPU) the result
//               is then ×0.6, except in HQ capture mode (see below). The reduced-motion still frame is drawn at device
//               resolution for regions and at least 0.6 for the app layer. The budget then caps the result.
//               Rule of thumb: anything with crisp edges (cliffs, tiles, veins, guilloche, medallions, ridges, type) must
//               be in a region layer at "device" (or drawn as SVG/CSS, or anti-aliased analytically with fwidth/
//               smoothstep scaled by u_dpr); only genuinely soft fields (fog, glow, far bokeh) may live at 0.4-0.5.
//    budget   = max internal pixels; when the scale would exceed it the scale is lowered uniformly (aspect kept).
//               Defaults: REGION 1 400 000 desktop / 600 000 phone (a 1180 × 420 hero at 2x is ~2 M, so ~1.7x); APP
//               600 000 desktop / 140 000 phone.
//    fps      = frame cap (default 60 desktop, 30 on coarse pointers / phones / battery saver / save-data / software GL)
//    idleFps  = cap after 60 s without input (default 24)
//    still    = u_time used for the reduced-motion still frame (default 12)
//    alpha    = canvas alpha (default false for app, true for regions; with alpha output PREMULTIPLIED colour)
//    fallback = CSS background shown on the canvas element when nothing can be drawn
//    name     = state attribute suffix (default: where for the named hosts, else "layer")
//    calm     = override reduced motion (default: html[data-calm] / prefers-reduced-motion, followed live)
//    z        = z-index for a selector host (default -1)
//   handle: { canvas, state, set(name, value), pulse(v=1), pause(), resume(), destroy(), debug() }
//   debug() -> { name, mode, state, software, hq, region, w, h, css: [w, h], scale (EFFECTIVE internal px per CSS px
//   after cap, software cut, budget and guard), want (requested scale), budget, guardK, fps, frames, msPerFrame, ... }
//   html[data-living-<name>] = "gl" | "2d" | "still" | "paused" | "lost" | "off"  (CSS can show a fallback on "off";
//   the attribute appears when the layer is built)
//   Keep it to three WebGL layers per theme at most (browsers cap live contexts; iOS is the strictest).
//
//  livingCss(key, opts) -> CSS string for the theme's css (scoped to html[data-theme=key]):
//    opts.see   = { shell, page } | "colour"  background of [data-see="shell"] (the app shell: only gutters and the
//                 strip under the top bar show it, "transparent" is fine) and [data-see="page"] (page columns that
//                 tables and lists sit on directly: use a veil such as rgba(page, .8) so text never sits on raw light)
//    opts.tilt  = "selector" | false  (default: KPI, health and [data-kpi] card bodies)  transform from the tilt springs
//    opts.magnet = true        translate from the magnet springs
//    opts.perspective = 900    px
//    Canvases are hidden in print and forced colours and never catch the pointer.
//  enterCss(key, opts) -> CSS string: staggered rise of KPI cards (8), health cards (6), the first 12 table rows, the
//    projects strip and detail header, charts (fade) and the hero's .pmo-scan (fade) while html[data-enter].
//    opts.items (extra selectors), opts.rise (px, 14), opts.ms (560), opts.step (45), opts.ease. Every delay + duration
//    fits inside 900 ms; content is fully visible at rest (fill-mode backwards).
//
//  pulse(v = 1)  fire u_pulse by hand.   GLSL: h21 (hash), vn (value noise), fbm (4 octaves), rot (mat2), sdBox,
//  dither() (1/255 noise; needs u_time, declared for you).   rgb("#RRGGBB") -> [r, g, b] in 0..1 for uniforms.
//
// ─── CSS VARIABLES AND ATTRIBUTES THE ENGINE SETS ────────────────────────────────────────────────────────────────
//  html: --px, --py (0..1 pointer in the viewport; kit.pointer sets the same names), --pe (0..1 pointer energy, in
//        steps of 0.1), [data-enter] (1.1 s after a page or tab change) and [data-enter-kind] = page | tab,
//        [data-living-<name>] (layer state), [data-living-hub] once alive() ran, [data-calm] follows a live change of
//        the reduced-motion setting.
//        (Not --mx/--my: the app already uses --mx/--my as percentages on its own cards, a global value would break them.)
//  spotlight target (card body, health card, [data-kpi] card, table row, tab, button): [data-spot] while the pointer is
//        on it, --spot-x / --spot-y (px from its top-left). (Not --sx/--sy: kit.pointer uses those on the sidebar.)
//  tilt target: [data-tilt] while its spring is moving, --tilt-x / --tilt-y (deg), --tilt-l (0..1 lift), --press (0.97..1)
//  magnet target: [data-magnet] while moving, --mag-x / --mag-y (px)
//  see-through: [data-see="shell"] on the app shell, [data-see="page"] on page columns painted with the page colour
//
// ─── GUARD-RAILS BUILT IN ────────────────────────────────────────────────────────────────────────────────────────
//  reduced resolution + pixel budget; frame cap; idle slow-down; pauses when the tab is hidden, the host is missing or
//  off-screen; context loss handled (rebuild on restore, else a fresh canvas after 2.5 s or on the next visit, at most 3
//  times a minute); reduced motion = ONE still frame (re-drawn on resize only), no springs, no entrances, followed live;
//  shaders compile in parallel where the browser can (KHR_parallel_shader_compile); layout is read before anything is
//  written in each frame; perf guard: every 2 s it checks the draw cost (> 8 ms a frame) and frame pacing (> 20 % late
//  frames, or under 50 fps desktop / 26 fps phone). Slow pacing is first tested: the layers hold still for 1 s, and only
//  if the page is then clearly faster is the layer blamed (so a heavy page or chart animation never degrades it; each
//  test that clears the layers doubles the wait before the next, up to 30 s). Each blame lowers the scale (×0.75, three
//  times), then the fps (30, then 20), then freezes the layer on its last frame, with one retry 20 s later.
//  The guard never lowers a REGION layer below 0.75 internal px per CSS px on a real GPU (only when the measured fps is
//  under 60 % of the floor fps, i.e. really failing, may it go to 0.5); app layers and software GL may go to 0.2. A scale
//  the theme itself set lower than the floor is never raised. Canvases are upscaled smoothly (image-rendering: auto).
//  Nothing here sets z-index, isolation or transform on [data-tour="hero"].
//
// ─── HQ CAPTURE MODE (tests only) ────────────────────────────────────────────────────────────────────────────────
//  On when the page URL has living=hq in its query (?living=hq) or localStorage "pmo-living-hq" is exactly "1" (read
//  once when this module loads; nothing in the portal ever sets either, so normal users never get it). Effect: no
//  software-GL ×0.6 cut and the perf guard is OFF (no probe pauses, no scale or fps steps, no freeze), so a headless
//  screenshot at deviceScaleFactor 2 shows what a real GPU device shows. Frame rates measured in HQ mode mean nothing:
//  measure fps in normal mode. window.__pmoLiving.status().hq tells which mode a page is in.

const DOC = typeof document !== "undefined" ? document : null;
const now = () => performance.now();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// HQ capture switch (tests only, see the doc block): read once at module load
const HQ = (() => { try { return /(?:^|[?&])living=hq(?:&|$)/.test(location.search) || localStorage.getItem("pmo-living-hq") === "1"; } catch { return false; } })();
const DPR_CAP = 2;                       // never render above 2 internal px per CSS px (3x phones: 2 is indistinguishable)
const SOFT_CUT = 0.6;                    // software GL renders this share of the requested scale (not in HQ mode)
const devCap = () => Math.min(Math.max(1, (typeof devicePixelRatio === "number" && devicePixelRatio) || 1), DPR_CAP);

export const rgb = (hex) => { const h = hex.replace("#", ""); const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

export const GLSL = `
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), u.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = m * p; a *= .5; } return s; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdBox(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float dither(){ return (h21(gl_FragCoord.xy + fract(u_time * 7.)) - .5) / 255.; }
`;

// ── the hub: one per page ──────────────────────────────────────────────────────────────────────────────────────────
const H = {
  ready: false, calm: false, coarse: false, fine: false, lowPower: false,
  layers: [], raf: 0, last: 0, t0: 0, lastInput: 0, hidden: false,
  ptr: { x: .5, y: .5, tx: .5, ty: .5, e: 0, cx: -1, cy: -1 },   // smoothed viewport pointer (0..1, y down) + raw px
  scroll: 0, scrollEl: null, scrollPending: false, remeasurePending: false, pulse: 0,
  focus: { el: null, x: 0, y: 0, w: 0, h: 0, a: 0, ta: 0 },          // card under the pointer (viewport px), spring alpha
  springs: new Map(),                                               // el -> spring state (tilt, press, magnet)
  perf: { start: 0, frames: 0, late: 0, draw: 0, vs: 16.7, grace: 0, level: 0, retried: false, cleared: 0 },
  dirty: false, cfg: null, handles: [], nMut: 0, nTick: 0, nSee: 0, tabAt: 0, peq: -1,
};

function init() {
  if (H.ready || !DOC) return H;
  H.ready = true;
  const html = DOC.documentElement;
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  H.calm = html.hasAttribute("data-calm") || mq.matches;
  H.coarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  H.fine = matchMedia("(pointer: fine)").matches && !H.coarse;
  H.t0 = H.last = H.lastInput = now();
  try { if (navigator.connection && navigator.connection.saveData) H.lowPower = true; } catch {}
  try { navigator.getBattery && navigator.getBattery().then((b) => { const f = () => { H.lowPower = H.lowPower || (!b.charging && b.level < 0.2); }; f(); b.addEventListener("levelchange", f); }).catch(() => {}); } catch {}
  // the reduced-motion setting changed while the portal is open: follow it (themes' CSS keys on html[data-calm])
  try { const onCalm = () => setCalm(mq.matches); mq.addEventListener ? mq.addEventListener("change", onCalm) : mq.addListener(onCalm); } catch {}

  DOC.addEventListener("visibilitychange", () => {
    H.hidden = DOC.hidden;
    if (H.hidden) { if (H.raf) cancelAnimationFrame(H.raf); H.raf = 0; H.layers.forEach((l) => l.hide()); return; }
    H.last = now(); H.perf.start = 0; H.perf.probe = false; H.perf.grace = now() + 1500;
    H.layers.forEach((l) => l.wake()); kick();
  });
  addEventListener("pointermove", onMove, { passive: true });
  addEventListener("pointerdown", onDown, { passive: true });
  addEventListener("pointerup", onUp, { passive: true });
  addEventListener("pointercancel", onUp, { passive: true });
  // the pointer left the window (relatedTarget null) or the window lost focus: let go of every card
  addEventListener("pointerout", (e) => { if (!e.relatedTarget) release(); }, { passive: true });
  addEventListener("blur", release, { passive: true });
  const wake = () => { H.lastInput = now(); };
  addEventListener("keydown", wake, { passive: true });
  addEventListener("touchstart", wake, { passive: true });
  addEventListener("wheel", wake, { passive: true });
  // scroll: only remember the target here; the next frame reads it (no layout reads inside the event)
  DOC.addEventListener("scroll", (e) => { H.lastInput = now(); H.scrollEl = e.target; H.scrollPending = true; kick(); }, { passive: true, capture: true });
  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { H.layers.forEach((l) => l.resized()); H.remeasurePending = true; kick(); }, 120); }, { passive: true });
  // React replaces hosts (page change, the hero remounts): one observer marks the hub dirty, one frame later every layer
  // checks its host. The callback does no layout reads (the portal's count-ups mutate the tree every frame).
  new MutationObserver(onMutations).observe(DOC.body, { childList: true, subtree: true });
  new MutationObserver((list) => { for (const m of list) if (m.target.getAttribute("aria-current") === "page") { pulse(1); break; } })
    .observe(DOC.body, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  // a tab click: the entrance plays when the content it opens actually arrives (no replay on the active tab)
  DOC.addEventListener("click", (e) => { const t = e.target && e.target.closest && e.target.closest('[data-tab],[role="tab"]'); if (t) H.tabAt = now(); }, { capture: true, passive: true });
  return H;
}

function setCalm(c) {
  if (c === H.calm) return;
  H.calm = c; DOC.documentElement.toggleAttribute("data-calm", c);
  if (c) release();
  H.layers.forEach((l) => l.setCalm(c));
  kick();
}

const hasEl = (nodes) => { for (const n of nodes) if (n.nodeType === 1) return true; return false; };
function onMutations(list) {
  H.dirty = true; H.nMut++;
  // page change = the keyed .pmo-page is replaced inside .pmo-world; tab change = new elements after a tab click
  // (text-only changes such as count-ups never count). Runs as a microtask before the next paint, so the entrance
  // starts on the first frame of the new content.
  let kind = null;
  for (const m of list) {
    if (!m.addedNodes.length || !hasEl(m.addedNodes)) continue;
    const tg = m.target;
    if (tg.classList && tg.classList.contains("pmo-world")) { kind = "page"; break; }
    if (!kind && H.tabAt && now() - H.tabAt < 600 && tg.closest && tg.closest(".pmo-page")) kind = "tab";
  }
  if (kind === "tab") H.tabAt = 0;
  if (kind && H.cfg && H.cfg.enter && !H.calm) enter(kind);
  if (seeRgb) kind === "page" ? markSee() : seeSoon();   // reads inline styles only
  kick();
}

let enterTimer = 0;
function enter(kind) {
  // new nodes start their animation on first style, so no restart (and no forced layout) is needed; the attribute
  // outlives the longest entrance (900 ms) by 200 ms because the animations start a frame or two after the mutation
  const html = DOC.documentElement;
  html.setAttribute("data-enter", ""); html.setAttribute("data-enter-kind", kind);
  clearTimeout(enterTimer); enterTimer = setTimeout(() => { html.removeAttribute("data-enter"); html.removeAttribute("data-enter-kind"); }, 1100);
  pulse(1);
}

export function pulse(v = 1) { H.pulse = Math.max(H.pulse, v); H.perf.grace = Math.max(H.perf.grace, now() + 2500); kick(); }

// ── pointer, spotlight, springs ────────────────────────────────────────────────────────────────────────────────────
const SPOT = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, tbody tr, [data-tab], [role="tab"], button, [data-spot-target]';
const TILT = '[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';
const MAGNET = "button";
let moveEv = null, spotEl = null;

function onMove(e) {
  H.lastInput = now();
  if (e.pointerType === "touch") return;
  const p = H.ptr, nx = e.clientX / innerWidth, ny = e.clientY / innerHeight;
  p.e = Math.min(1, p.e + Math.hypot(nx - p.tx, ny - p.ty) * 3); p.tx = nx; p.ty = ny; p.cx = e.clientX; p.cy = e.clientY;
  moveEv = { clientX: e.clientX, clientY: e.clientY, target: e.target, synthetic: false };
  kick();
}
// read phase (start of the frame): hit tests, rects, computed styles. Nothing is written here.
function readHover(e) {
  const cfg = H.cfg, x = e.clientX, y = e.clientY;
  let t = e.target && e.target.closest ? e.target : null;
  if (!t) { const hit = DOC.elementFromPoint(x, y); t = hit && hit.closest ? hit : null; }   // after a scroll
  const motion = !H.calm && H.fine;
  const el = cfg.spot && t ? t.closest(cfg.spotSel) : null;
  const card = cfg.tilt && motion && t ? t.closest(cfg.tiltSel) : null;
  let b = cfg.magnet && motion && t ? t.closest(cfg.magnetSel) : null;
  if (b && !isPrimary(b)) b = null;
  const seen = new Map(), rect = (n) => { let r = seen.get(n); if (!r) { r = n.getBoundingClientRect(); seen.set(n, r); } return r; };
  return { x, y, synthetic: e.synthetic, el, re: el && rect(el), lit: !!el && el.matches(cfg.tiltSel), card, rc: card && rect(card), b, rb: b && rect(b) };
}
// write phase
function writeHover(h) {
  const cfg = H.cfg, html = DOC.documentElement;
  if (cfg.signals && !h.synthetic) { html.style.setProperty("--px", H.ptr.tx.toFixed(3)); html.style.setProperty("--py", H.ptr.ty.toFixed(3)); }
  if (cfg.spot) {
    setSpot(h.el);
    const f = H.focus;
    if (h.el) { h.el.style.setProperty("--spot-x", Math.round(h.x - h.re.left) + "px"); h.el.style.setProperty("--spot-y", Math.round(h.y - h.re.top) + "px");
      if (h.lit) { f.x = h.re.left; f.y = h.re.top; f.w = h.re.width; f.h = h.re.height; f.ta = 1; f.el = h.el; } else f.ta = 0; }
    else f.ta = 0;
  }
  const motion = !H.calm && H.fine;
  if (cfg.tilt && motion) {
    for (const [el, s] of H.springs) if (s.kind === "tilt" && el !== h.card) { s.T.x = 0; s.T.y = 0; s.T.l = 0; }
    if (h.card) { const s = spring(h.card, "tilt"), r = h.rc;
      const nx = clamp((h.x - r.left) / r.width - .5, -.5, .5), ny = clamp((h.y - r.top) / r.height - .5, -.5, .5);
      s.T.x = -ny * cfg.tiltMax * 2; s.T.y = nx * cfg.tiltMax * 2; s.T.l = 1; }
  }
  if (cfg.magnet && motion) {
    for (const [el, s] of H.springs) if (s.kind === "magnet" && el !== h.b) { s.T.x = 0; s.T.y = 0; }
    if (h.b) { const s = spring(h.b, "magnet"), r = h.rb;
      const dx = h.x - (r.left + r.width / 2), dy = h.y - (r.top + r.height / 2);
      s.T.x = clamp(dx * .22, -6, 6); s.T.y = clamp(dy * .3, -4, 4); }
  }
}
function setSpot(el) {
  if (el === spotEl) return;
  if (spotEl) spotEl.removeAttribute("data-spot");
  spotEl = el; if (el) el.setAttribute("data-spot", "");
}
// let go of everything (pointer left the window, window blurred, reduced motion switched on)
function release() {
  moveEv = null; H.ptr.cx = H.ptr.cy = -1; setSpot(null); H.focus.ta = 0; H.focus.el = null;
  for (const [, s] of H.springs) { s.T.x = 0; s.T.y = 0; s.T.l = 0; s.T.p = 1; }
  kick();
}
const primaryCache = new WeakMap();
function isPrimary(b) {
  if (b.hasAttribute("data-magnetic")) return true;
  if (b.disabled) return false;
  let v = primaryCache.get(b);
  if (v === undefined) {
    // a primary button = a solid, colourful fill (accents are saturated, surfaces are near-grey) with high-contrast text
    const cs = getComputedStyle(b), bg = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number), fg = (cs.color.match(/[\d.]+/g) || []).map(Number);
    const solid = bg.length >= 3 && (bg.length < 4 || bg[3] >= 0.85), chroma = solid ? Math.max(bg[0], bg[1], bg[2]) - Math.min(bg[0], bg[1], bg[2]) : 0;
    const lum = (c) => { const f = (x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    const ratio = solid && fg.length >= 3 ? (Math.max(lum(bg), lum(fg)) + .05) / (Math.min(lum(bg), lum(fg)) + .05) : 0;
    v = (solid && chroma >= 60 && ratio >= 3 && b.offsetWidth >= 56 && b.offsetWidth <= 360);
    primaryCache.set(b, v); }
  return v;
}
function onDown(e) {
  H.lastInput = now(); if (!H.cfg || !H.cfg.tilt || H.calm || !H.fine || e.pointerType === "touch") return;
  const card = e.target && e.target.closest && e.target.closest(H.cfg.tiltSel); if (!card) return;
  const s = spring(card, "tilt"); s.T.p = .97; kick();
}
function onUp() { for (const [, s] of H.springs) if (s.kind === "tilt") s.T.p = 1; kick(); }

// an under-damped spring per element: stiffness 170, damping 17 (a soft overshoot on release)
function spring(el, kind) {
  let s = H.springs.get(el);
  if (!s) { s = { kind, V: { x: 0, y: 0, l: 0, p: 1 }, W: { x: 0, y: 0, l: 0, p: 0 }, T: { x: 0, y: 0, l: 0, p: 1 } }; H.springs.set(el, s);
    el.setAttribute(kind === "tilt" ? "data-tilt" : "data-magnet", ""); }
  return s;
}
function stepSprings(dt) {
  const k = 170, c = 17; let active = false;
  for (const [el, s] of H.springs) {
    let moving = false;
    for (const key in s.V) { const a = k * (s.T[key] - s.V[key]) - c * s.W[key]; s.W[key] += a * dt; s.V[key] += s.W[key] * dt;
      if (Math.abs(s.T[key] - s.V[key]) > 0.002 || Math.abs(s.W[key]) > 0.01) moving = true; }
    const rest = s.T.x === 0 && s.T.y === 0 && s.T.l === 0 && s.T.p === 1;
    if ((!moving && rest) || !el.isConnected) {
      H.springs.delete(el);
      if (s.kind === "tilt") { el.removeAttribute("data-tilt"); ["--tilt-x", "--tilt-y", "--tilt-l", "--press"].forEach((n) => el.style.removeProperty(n)); }
      else { el.removeAttribute("data-magnet"); el.style.removeProperty("--mag-x"); el.style.removeProperty("--mag-y"); }
      continue;
    }
    active = true;
    if (s.kind === "tilt") { el.style.setProperty("--tilt-x", s.V.x.toFixed(2) + "deg"); el.style.setProperty("--tilt-y", s.V.y.toFixed(2) + "deg");
      el.style.setProperty("--tilt-l", clamp(s.V.l, 0, 1.2).toFixed(3)); el.style.setProperty("--press", s.V.p.toFixed(4)); }
    else { el.style.setProperty("--mag-x", s.V.x.toFixed(2) + "px"); el.style.setProperty("--mag-y", s.V.y.toFixed(2) + "px"); }
  }
  return active;
}

// ── see-through: mark the shell and page columns painted with the page colour ────────────────────────────────────────
// (inline styles only, no layout; at most every 250 ms while the tree keeps changing, at once on a page change; an
// element whose inline colour changes away from the page colour loses the mark)
let seeRgb = null, seeTimer = 0, seeLast = 0;
function seeSoon() {
  if (!seeRgb || seeTimer) return;
  seeTimer = setTimeout(() => { seeTimer = 0; markSee(); }, Math.max(0, 250 - (now() - seeLast)));
}
function markSee() {
  if (!seeRgb) return; seeLast = now(); H.nSee++;
  const world = DOC.querySelector(".pmo-world"); if (!world) return;
  const list = [world.parentElement, world, ...DOC.querySelectorAll(".pmo-page, .pmo-page > *, .pmo-page > * > *, .pmo-page .pmo-scroll")];
  list.forEach((el, i) => {
    if (!el || el.nodeType !== 1) return;
    const st = el.style, want = st.position !== "fixed" && st.backgroundColor === seeRgb ? (i < 2 ? "shell" : "page") : null;
    if (el.getAttribute("data-see") !== want) want ? el.setAttribute("data-see", want) : el.removeAttribute("data-see");
  });
}

// ── the loop ──────────────────────────────────────────────────────────────────────────────────────────────────────
function kick() { if (!H.raf && !H.hidden && H.ready) H.raf = requestAnimationFrame(tick); }

function remeasure() {
  const f = H.focus;
  if (f.el && f.ta) { if (!f.el.isConnected) f.ta = 0; else { const r = f.el.getBoundingClientRect(); f.x = r.left; f.y = r.top; f.w = r.width; f.h = r.height; } }
  for (const l of H.layers) l.remeasure();
}

function tick(t) {
  H.raf = 0; if (H.hidden) return; H.nTick++;
  const dtMs = clamp(t - H.last, 0, 250), dt = Math.min(dtMs, 50) / 1000; H.last = t;
  // 1) reads: scroll position, rects, hit tests (before anything is written this frame, so layout runs once)
  if (H.scrollPending) {
    H.scrollPending = false; const el = H.scrollEl; H.scrollEl = null;
    if (el && el.nodeType === 1) { if (el.clientHeight > innerHeight * 0.4 && el.scrollHeight - el.clientHeight > 4) H.scroll = el.scrollTop; }
    else H.scroll = scrollY;
    H.remeasurePending = true;
    // the page moved under a still pointer: run the hover logic again where the pointer is
    if (H.cfg && H.fine && H.ptr.cx >= 0 && !moveEv) moveEv = { clientX: H.ptr.cx, clientY: H.ptr.cy, target: null, synthetic: true };
  }
  if (H.remeasurePending) { H.remeasurePending = false; remeasure(); }
  const hov = moveEv && H.cfg ? readHover(moveEv) : null; moveEv = null;
  // 2) hosts: DOM writes only when React replaced one
  if (H.dirty) { H.dirty = false; H.layers.forEach((l) => l.attach()); }
  // 3) writes
  if (hov) writeHover(hov);
  // pointer (exponential smoothing, 160 ms), energy and pulse decay
  const p = H.ptr, a = 1 - Math.exp(-dtMs / 160); p.x += (p.tx - p.x) * a; p.y += (p.ty - p.y) * a;
  p.e *= Math.exp(-dtMs / 700); H.pulse *= Math.exp(-dtMs / 420);
  const f = H.focus; f.a += (f.ta - f.a) * (1 - Math.exp(-dtMs / 220));
  if (H.cfg && H.cfg.signals) { const q = Math.round(p.e * 10) / 10; if (q !== H.peq) { H.peq = q; DOC.documentElement.style.setProperty("--pe", q); } }
  const springing = H.springs.size ? stepSprings(dt) : false;
  // layers
  let running = 0, drawMs = 0;
  for (const l of H.layers) { if (!l.running()) continue; running++; drawMs += l.maybeDraw(t); }
  if (running) guard(t, dtMs, drawMs);
  const busy = running || springing || H.pulse > 0.002 || Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.001 || Math.abs(f.ta - f.a) > 0.01;
  if (busy) kick();
}

// perf guard: 2 s windows of frame pacing and draw cost; steps the quality down, then freezes
function guard(t, dtMs, drawMs) {
  const P = H.perf;
  if (!P.start) { P.start = t; P.frames = P.late = P.draw = 0; P.min = 1e9; return; }
  if (dtMs > 0 && dtMs < 250) { P.frames++; P.min = Math.min(P.min, dtMs); if (dtMs > 1.5 * P.vs) P.late++; }
  P.draw += drawMs;
  if (t - P.start < (P.probe ? 1000 : 2000)) return;
  if (P.min < 40) P.vs = clamp(P.vs * .5 + Math.max(P.min, 6.5) * .5, 6.5, 40);
  const fps = P.frames / ((t - P.start) / 1000), avgDraw = P.draw / Math.max(1, P.frames), lateRatio = P.late / Math.max(1, P.frames);
  const floor = H.coarse ? 26 : 50, inGrace = t < P.grace;
  P.last = { fps: +fps.toFixed(1), avgDraw: +avgDraw.toFixed(2), late: +lateRatio.toFixed(2), level: P.level };
  P.start = t; P.frames = P.late = P.draw = 0; P.min = 1e9;
  if (HQ) { P.probe = false; return; }   // HQ capture: the guard only reports, it never acts
  if (P.probe) {   // the layers sat still for this window: did the page get faster without them?
    P.probe = false;
    const b = P.bad;
    if (fps >= b.fps + 4 || lateRatio <= b.late * 0.5) { P.grace = t + 1000; degrade(); }
    else { P.cleared++; P.grace = t + Math.min(30000, 1000 * 2 ** P.cleared); }   // not us: test less often
    return;
  }
  if (inGrace) return;
  if (avgDraw > 8) { degrade(); return; }   // our own drawing is too slow: no need to test
  if (lateRatio > 0.2 || fps < floor) { P.bad = { fps, late: lateRatio }; P.probe = true; }
}
function degrade() {
  if (HQ) return;
  const P = H.perf; P.level++; P.grace = now() + 2200;
  // really failing = under 60 % of the floor frame rate: only then may a region layer go below 0.75 px per CSS px
  const severe = !!(P.bad && P.bad.fps < (H.coarse ? 26 : 50) * 0.6);
  for (const l of H.layers) {
    if (!l.running()) continue;
    if (P.level <= 3) l.rescale(0.75, severe);
    else if (P.level === 4) l.capFps(30);
    else if (P.level === 5) l.capFps(20);
    else l.freeze();
  }
  if (P.level >= 6 && !P.retried) { P.retried = true;
    setTimeout(() => { P.level = 5; P.grace = now() + 3000; H.layers.forEach((l) => l.unfreeze()); kick(); }, 20000); }
}

// ── public: alive() ───────────────────────────────────────────────────────────────────────────────────────────────
export function alive(o = {}, opts = {}) {
  if (!DOC) return { pulse, state: null, layers: [] };
  init();
  if (o && o.calm && !H.calm) setCalm(true);
  const sel = (v, d) => (typeof v === "string" ? v : v === false ? null : d);
  H.cfg = {
    signals: opts.signals !== false,
    // touch never hovers: on coarse pointers the spotlight is off too (a tap would leave a card lit)
    spot: opts.spot !== false && !H.coarse, spotSel: sel(opts.spot, SPOT) || SPOT,
    tilt: opts.tilt !== false, tiltSel: sel(opts.tilt, TILT) || TILT, tiltMax: opts.tiltMax || 3.5,
    magnet: opts.magnet !== false, magnetSel: sel(opts.magnet, MAGNET) || MAGNET,
    enter: opts.enter !== false,
  };
  if (opts.see) { const c = rgb(opts.see).map((v) => Math.round(v * 255)); seeRgb = `rgb(${c[0]}, ${c[1]}, ${c[2]})`; markSee(); }
  DOC.documentElement.setAttribute("data-living-hub", "");
  // read-only status for tests and the console: window.__pmoLiving.status()
  try { window.__pmoLiving = { status: () => ({ hq: HQ, dprCap: devCap(), counts: { mut: H.nMut, tick: H.nTick, see: H.nSee }, calm: H.calm, guard: H.perf.last || null, level: H.perf.level, springs: H.springs.size, layers: H.handles.map((h) => h.debug()) }),
    pause: () => H.handles.forEach((h) => h.pause()), resume: () => H.handles.forEach((h) => h.resume()) }; } catch {}
  kick();
  return { pulse, get state() { return H.perf.last; }, layers: H.layers };
}

// ── public: layer() ───────────────────────────────────────────────────────────────────────────────────────────────
const HOSTS = { sidebar: "[data-sidebar]", hero: '[data-tour="hero"] > .pmo-scan', tabs: "#pmo-bottom-tabs" };
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const STD = ["u_time", "u_res", "u_pointer", "u_energy", "u_scroll", "u_dpr", "u_pulse", "u_focus", "u_focusA", "u_seed"];
const recoverLog = [];   // context recoveries in the last minute (all layers)

export function layer(opts = {}) {
  const dead = { canvas: null, state: "off", set() {}, pulse, pause() {}, resume() {}, destroy() {}, debug: () => ({ state: "off" }) };
  if (!DOC) return dead;
  init();
  const where = opts.where || "app", app = where === "app";
  const hostSel = app ? null : HOSTS[where] || where;
  const name = (opts.name || (app ? "app" : HOSTS[where] ? where : "layer")).replace(/[^a-z0-9-]/gi, "") || "layer";
  const calmFixed = opts.calm != null;
  let calm = calmFixed ? !!opts.calm : H.calm;
  const uniforms = opts.uniforms || {}, rects = opts.rects || {}, hasRects = Object.keys(rects).length > 0;
  const alpha = opts.alpha != null ? !!opts.alpha : !app;
  const z = app ? -1 : where === "hero" ? "auto" : opts.z != null ? opts.z : -1;
  let software = false, softApplied = false, glTried = false, tWrap = 16384;
  const region = !app;
  // requested scale (Infinity = "device"; the device cap applies in internalScale), and the guard's own multiplier
  const scale = opts.scale === "device" || (opts.scale == null && region) ? Infinity : (+opts.scale > 0 ? +opts.scale : (H.coarse ? 0.4 : 0.5));
  let guardK = 1, guardSevere = false, eff = 0;
  const budget = +opts.budget > 0 ? +opts.budget : region ? (H.coarse ? 600000 : 1400000) : (H.coarse ? 140000 : 600000);
  let fpsCap = opts.fps || (H.coarse ? 30 : 60);
  const idleFps = opts.idleFps || 24;
  const still = opts.still != null ? opts.still : 12;
  const html = DOC.documentElement;
  let canvas = null, gl = null, ctx = null, prog = null, pext = null, loc = {}, mode = "off", state = "";
  let host = null, lastDraw = 0, visible = true, paused = false, frozen = false, lost = false, first = true;
  let started = false, destroyed = false, io = null, ro = null, rr = null, roTimer = 0, rectTimer = 0, lostTimer = 0;
  const rectVals = {}; for (const k in rects) rectVals[k] = [0, 0, 0, 0];
  const stats = { frames: 0, ms: 0 };
  const val = (u) => (typeof u === "function" ? u() : u);

  const setState = (s) => { if (s === state) return; state = s; html.setAttribute("data-living-" + name, s); if (canvas) canvas.dataset.state = s; };

  function makeCanvas() {
    const c = DOC.createElement("canvas");
    c.className = "pmo-living pmo-living-" + name; c.setAttribute("aria-hidden", "true"); c.tabIndex = -1;
    // app: 100vh (the large viewport on iOS/Android) so the toolbar showing and hiding never resizes the canvas
    c.style.cssText = (app ? "position:fixed;left:0;top:0;width:100%;height:100vh;z-index:-1;" : `position:absolute;inset:0;width:100%;height:100%;z-index:${z};border-radius:inherit;`) +
      "pointer-events:none;display:block;contain:strict;image-rendering:auto;" + (opts.fallback ? `background:${opts.fallback};` : "");
    return c;
  }
  const loseGL = (g) => { try { const ext = g && g.getExtension("WEBGL_lose_context"); ext && ext.loseContext(); } catch {} };

  // WebGL in two steps so the compile can run in parallel (KHR_parallel_shader_compile) without blocking the page
  function compileGL() {
    if (!opts.fragment) return false;
    glTried = true;
    const base = { alpha, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "low-power" };
    try {
      gl = canvas.getContext("webgl", { ...base, failIfMajorPerformanceCaveat: true });
      if (!gl) { gl = canvas.getContext("webgl", base) || canvas.getContext("experimental-webgl", base); software = !!gl; }
    } catch { gl = null; }
    if (!gl) return false;
    try { const dbg = gl.getExtension("WEBGL_debug_renderer_info"); const r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
      if (/swiftshader|llvmpipe|software|basic render/i.test(r)) software = true; } catch {}
    if (software && !softApplied) { softApplied = true; fpsCap = Math.min(fpsCap, 30); }   // the ×0.6 cut lives in internalScale
    let hp = null; try { hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); } catch {}
    tWrap = hp && hp.precision > 0 ? 16384 : 256;   // mediump-only GPUs lose time precision fast
    const declared = (k) => new RegExp("uniform\\s+\\w+\\s+" + k + "\\b").test(opts.fragment);
    const decl = (k, type) => (declared(k) ? "" : `uniform ${type} ${k};`);
    const head = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" +
      decl("u_time", "float") + decl("u_res", "vec2") + decl("u_pointer", "vec2") + decl("u_energy", "float") + decl("u_scroll", "float") +
      decl("u_dpr", "float") + decl("u_pulse", "float") + decl("u_focus", "vec4") + decl("u_focusA", "float") + decl("u_seed", "float") +
      Object.keys(uniforms).map((k) => { const v = val(uniforms[k]); const n = Array.isArray(v) ? v.length : 1; return decl(k, n === 1 ? "float" : "vec" + n); }).join("") +
      Object.keys(rects).map((k) => decl(k, "vec4")).join("") + "\n";
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    pext = gl.getExtension("KHR_parallel_shader_compile");
    prog = gl.createProgram();
    prog._vs = sh(gl.VERTEX_SHADER, VERT); prog._fs = sh(gl.FRAGMENT_SHADER, head + opts.fragment);
    gl.attachShader(prog, prog._vs); gl.attachShader(prog, prog._fs); gl.linkProgram(prog);
    return true;
  }
  const compiled = () => !pext || !gl || gl.isContextLost() || gl.getProgramParameter(prog, pext.COMPLETION_STATUS_KHR);
  function finishGL() {
    if (!gl || gl.isContextLost()) { gl = null; return false; }
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {   // status is queried only here: one sync point, not three
      const log = !gl.getShaderParameter(prog._fs, gl.COMPILE_STATUS) ? gl.getShaderInfoLog(prog._fs) : gl.getProgramInfoLog(prog);
      console.warn("living: shader did not compile (" + name + ")", log);
      loseGL(gl); gl = null; return false;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    loc = {}; for (const k of [...STD, ...Object.keys(uniforms), ...Object.keys(rects)]) loc[k] = gl.getUniformLocation(prog, k);
    gl.uniform1f(loc.u_seed, (Math.random() * 1000) | 0);
    return true;
  }
  function to2d() {
    if (!opts.draw2d) return;
    if (glTried) { const c = makeCanvas(); if (canvas.parentNode) canvas.replaceWith(c); canvas = c; hook(); glTried = false; }
    try { ctx = canvas.getContext("2d", { alpha }); } catch { ctx = null; }
    if (ctx) mode = "2d";
  }
  function build() {   // synchronous (context restored / recovered)
    mode = "off";
    if (compileGL() && finishGL()) mode = "gl"; else to2d();
    if (mode === "off") { setState("off"); return false; }
    size(); return true;
  }

  function resolveHost() { return app ? DOC.body : DOC.querySelector(hostSel); }
  function attach() {
    if (!started || destroyed) return;
    const h = resolveHost();
    if (!h) {
      if (canvas && canvas.isConnected) canvas.remove();
      if (host) { io && io.disconnect(); ro && ro.disconnect(); }   // do not keep the old host alive
      host = null; if (mode !== "off" && !calm) setState("paused"); return;
    }
    if (h === host && canvas.parentNode === h) return;
    host = h;
    if (app) DOC.body.prepend(canvas); else h.prepend(canvas);
    if (io) { io.disconnect(); io.observe(h); }
    if (ro) { ro.disconnect(); ro.observe(h); }
    size(); measure();
    if (calm || frozen) drawStill(); else if (mode !== "off" && !paused) { drawNow(now()); setState(mode); }
    kick();
  }

  // internal px per CSS px: requested scale (still frame: device resolution for regions) → device cap (DPR, max 2) →
  // software-GL cut (not in HQ) → budget → the perf guard's multiplier, which never goes under the floor (regions on a
  // real GPU 0.75, 0.5 when really failing; else 0.2) and never pushes a scale the theme set lower than the floor
  function internalScale(cw, ch) {
    const cap = devCap();
    let s = Math.min(calm ? Math.max(scale, region ? cap : 0.6) : scale, cap);
    if (software && !HQ) s *= SOFT_CUT;
    if (s * s * cw * ch > budget) s = Math.sqrt(budget / (cw * ch));
    if (!calm && guardK < 1) { const floor = region && !software ? (guardSevere ? 0.5 : 0.75) : 0.2; s = Math.max(Math.min(s, floor), s * guardK); }
    return s;
  }
  // the canvas's own layout size (ignores transforms on its host, e.g. an arriving sidebar); returns true if resized
  function size() {
    if (!canvas || mode === "off" || !canvas.isConnected) return false;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    canvas._css = [cw, ch];
    const s = internalScale(cw, ch);
    const w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    eff = w / cw;
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h;   // clears the canvas: the next frame draws at once
    if (gl) gl.viewport(0, 0, w, h);
    lastDraw = 0; return true;
  }

  // the canvas's viewport rect (for the pointer) and rects in internal px (GL y-up)
  function measure() {
    if (!canvas || !canvas._css || !canvas.isConnected) return;
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    const hr = { left: r.left, top: r.top, width: r.width, height: r.height }; canvas._hr = hr;
    const kx = canvas.width / hr.width, ky = canvas.height / hr.height;
    for (const k in rects) { const el = DOC.querySelector(rects[k]); if (!el) { rectVals[k] = [0, 0, 0, 0]; continue; }
      const e = el.getBoundingClientRect(); rectVals[k] = [(e.left - hr.left) * kx, (hr.height - (e.bottom - hr.top)) * ky, e.width * kx, e.height * ky]; }
  }

  function frameData() {
    const hr = canvas._hr || { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const kx = canvas.width / hr.width, ky = canvas.height / hr.height, p = H.ptr, f = H.focus;
    const px = calm ? .5 : (p.x * innerWidth - hr.left) / hr.width, py = calm ? .5 : (p.y * innerHeight - hr.top) / hr.height;
    return { px, py, kx, fx: (f.x - hr.left) * kx, fy: (f.y - hr.top) * ky, fw: f.w * kx, fh: f.h * ky, fa: calm ? 0 : f.a };
  }

  function drawNow(nowT, tSec) {
    if (!canvas || mode === "off" || lost || !canvas._css) return 0;
    const a0 = now(), t = tSec != null ? tSec : (nowT - H.t0) / 1000, d = frameData();
    if (mode === "gl") {
      if (gl.isContextLost()) return 0;
      gl.uniform1f(loc.u_time, t % tWrap); gl.uniform2f(loc.u_res, canvas.width, canvas.height);
      gl.uniform2f(loc.u_pointer, d.px, 1 - d.py); gl.uniform1f(loc.u_energy, calm ? 0 : H.ptr.e);
      gl.uniform1f(loc.u_scroll, H.scroll); gl.uniform1f(loc.u_dpr, d.kx); gl.uniform1f(loc.u_pulse, calm ? 0 : H.pulse);
      gl.uniform4f(loc.u_focus, d.fx, canvas.height - d.fy - d.fh, d.fw, d.fh); gl.uniform1f(loc.u_focusA, d.fa);
      for (const k in uniforms) { if (loc[k] == null) continue; const v = val(uniforms[k]);
        if (!Array.isArray(v)) gl.uniform1f(loc[k], v); else gl["uniform" + v.length + "fv"](loc[k], v); }
      for (const k in rectVals) if (loc[k] != null) gl.uniform4fv(loc[k], rectVals[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (mode === "2d") {
      const u = {}; for (const k in uniforms) u[k] = val(uniforms[k]);
      try { opts.draw2d(ctx, { t, dt: lastDraw ? (nowT - lastDraw) / 1000 : 0, w: canvas.width, h: canvas.height, dpr: d.kx,
        pointer: { x: d.px, y: d.py }, energy: calm ? 0 : H.ptr.e, scroll: H.scroll, pulse: calm ? 0 : H.pulse,
        focus: { x: d.fx, y: d.fy, w: d.fw, h: d.fh, a: d.fa }, u, calm, first }); }
      catch (e) { console.warn("living: draw2d failed (" + name + ")", e); mode = "off"; setState("off"); if (opts.fallback) canvas.style.background = opts.fallback; return 0; }
    }
    first = false; lastDraw = nowT;
    const ms = now() - a0; stats.frames++; stats.ms += ms; return ms;
  }
  function drawStill() { if (mode === "off" || !canvas || !host) return; size(); measure(); drawNow(now(), still); setState("still"); }
  // A new size empties the canvas (an opaque one turns black): it is painted again in the same frame, so a slow machine never shows that.
  const repaint = () => { if (host && !lost && (mode === "gl" || mode === "2d")) drawNow(now()); };
  const redrawIfStill = () => { if (calm || frozen) drawStill(); else { lastDraw = 0; kick(); } };

  const handle = {
    get canvas() { return canvas; }, get state() { return state || "off"; },
    set(k, v) { uniforms[k] = v; if (started && (calm || frozen)) drawStill(); },
    pulse,
    pause() { paused = true; if (started && mode !== "off") setState("paused"); },
    resume() { paused = false; if (started) { handle._wake(); kick(); } },
    destroy() {
      if (destroyed) return; destroyed = true; paused = true;
      const i = H.layers.indexOf(L); i >= 0 && H.layers.splice(i, 1);
      const j = H.handles.indexOf(handle); j >= 0 && H.handles.splice(j, 1);
      io && io.disconnect(); ro && ro.disconnect(); rr && rr.disconnect();
      clearTimeout(roTimer); clearTimeout(lostTimer); clearInterval(rectTimer);
      loseGL(gl); gl = null; canvas && canvas.remove(); setState("off");
    },
    debug: () => ({ name, mode, state: state || "pending", software, hq: HQ, region, w: canvas && canvas.width, h: canvas && canvas.height,
      css: canvas && canvas._css, scale: +eff.toFixed(3), want: scale === Infinity ? "device" : scale, budget, guardK: +guardK.toFixed(3), fps: fpsCap,
      frames: stats.frames, msPerFrame: stats.frames ? +(stats.ms / stats.frames).toFixed(3) : 0, guard: H.perf.last || null, level: H.perf.level }),
    _wake() {
      if (!started || destroyed) return;
      if (lost) { recover(); return; }
      if (calm || frozen) { drawStill(); return; }
      if (!paused && host && mode !== "off") { lastDraw = 0; setState(mode); }
    },
  };

  // the object the hub drives
  const L = {
    get calm() { return calm; },
    running: () => started && !calm && !paused && !frozen && !lost && visible && !!host && (mode === "gl" || mode === "2d") && canvas.isConnected,
    maybeDraw(t) {
      if (H.perf.probe) return 0;
      const idle = t - H.lastInput > 60000;
      const cap = Math.min(fpsCap, idle ? idleFps : fpsCap, H.lowPower ? 30 : 99);
      if (lastDraw && t - lastDraw < 1000 / cap - 2) return 0;
      if (state !== mode) setState(mode);
      return drawNow(t);
    },
    attach,
    remeasure() {   // on scroll / when a watched rect moved: regions move with the page, rects move with it
      if (!started || !host || !visible || (app && !hasRects)) return;
      measure(); if ((calm || frozen) && hasRects) drawNow(now(), still);
    },
    resized() { if (!started || !host) return; const emptied = size(); measure(); if (emptied && !calm && !frozen) repaint(); redrawIfStill(); },
    hide() { if (started && mode !== "off") setState(calm || frozen ? "still" : "paused"); },
    wake: () => handle._wake(),
    setCalm(c) {
      if (calmFixed || c === calm) return; calm = c;
      if (!started || !host) return;
      if (c) drawStill(); else { size(); handle._wake(); }
    },
    rescale(k, severe) { guardK = Math.max(0.05, guardK * k); guardSevere = guardSevere || !!severe; const emptied = size(); measure(); if (emptied) repaint(); },
    capFps(f) { fpsCap = Math.min(fpsCap, f); },
    freeze() { frozen = true; setState("still"); },
    unfreeze() { if (!frozen) return; frozen = false; guardK = Math.min(guardK, 0.42); fpsCap = Math.min(fpsCap, 20); const emptied = size(); measure(); if (emptied) repaint(); handle._wake(); },
  };

  function recover() {   // iOS sometimes never sends "restored": a fresh canvas and context (at most 3 losses a minute)
    if (destroyed) return;
    clearTimeout(lostTimer);
    const t = now(); while (recoverLog.length && t - recoverLog[0] > 60000) recoverLog.shift();
    const same = recoverLog.length > 0 && t - recoverLog[recoverLog.length - 1] < 1500;   // the browser drops every layer's context at once: one loss
    if (!same && recoverLog.length >= 3) { lost = false; mode = "off"; gl = null; if (opts.fallback) canvas.style.background = opts.fallback; setState("off"); return; }
    if (!same) recoverLog.push(t);
    const c = makeCanvas(); if (canvas.parentNode) canvas.replaceWith(c); canvas = c; hook(); lost = false; gl = null; ctx = null; glTried = false;
    if (build()) { host = null; attach(); }
  }
  function hook() {
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; setState("lost");
      clearTimeout(lostTimer); lostTimer = setTimeout(() => { if (lost && !DOC.hidden) recover(); }, 2500); }, false);
    canvas.addEventListener("webglcontextrestored", () => { clearTimeout(lostTimer); if (destroyed) return; lost = false; gl = null;
      if (build()) { measure(); if (calm || frozen) drawStill(); else { lastDraw = 0; setState(mode); } kick(); } }, false);
  }

  // build when the browser is idle after boot (shader compile never competes with the first render)
  async function start() {
    if (destroyed) return;
    let ok = false;
    if (compileGL()) {
      const t0 = now();
      while (!destroyed && !compiled() && now() - t0 < 2500) await new Promise((r) => setTimeout(r, 24));
      ok = !destroyed && finishGL();
    }
    if (destroyed) return;
    mode = "off"; if (ok) mode = "gl"; else to2d();
    if (mode === "off") {
      setState("off");
      if (!opts.fallback) return;
      canvas.style.background = opts.fallback;
    }
    started = true;
    if (!app && "IntersectionObserver" in window) io = new IntersectionObserver((en) => {
      const v = en[en.length - 1].isIntersecting; if (v === visible) return; visible = v;
      if (v) { handle._wake(); kick(); } else if (!calm && !frozen && mode !== "off") setState("paused"); });
    // a host that changes size (the sidebar collapsing): the canvas stretches with CSS during the change and is
    // re-allocated once it has settled for 150 ms (no buffer re-allocation every frame of a transition)
    if (!app && "ResizeObserver" in window) ro = new ResizeObserver(() => { clearTimeout(roTimer); roTimer = setTimeout(() => L.resized(), 150); });
    if (hasRects && "ResizeObserver" in window) {
      rr = new ResizeObserver(() => { H.remeasurePending = true; kick(); }); const seen = {};
      const watch = () => { for (const k in rects) { const el = DOC.querySelector(rects[k]); if (el !== seen[k]) { seen[k] && rr.unobserve(seen[k]); seen[k] = el; el && rr.observe(el); H.remeasurePending = true; kick(); } } };
      watch(); rectTimer = setInterval(() => { if (!DOC.hidden && host) watch(); }, 1000);
    }
    H.layers.push(L);
    attach();
    if (!calm) { H.perf.grace = Math.max(H.perf.grace, now() + 3000); kick(); }
  }

  canvas = makeCanvas(); hook();
  H.handles.push(handle);
  const go = () => { start().catch((e) => { console.warn("living: layer failed (" + name + ")", e); setState("off"); }); };
  if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 700 }); else setTimeout(go, 60);
  return handle;
}

// ── CSS helpers ───────────────────────────────────────────────────────────────────────────────────────────────────
export function livingCss(key, o = {}) {
  const T = `html[data-theme="${key}"]`;
  const tilt = o.tilt === false ? null : (typeof o.tilt === "string" ? o.tilt : TILT);
  const per = o.perspective || 900;
  let css = `
/* living engine: canvases never catch the pointer and never print */
${T} canvas.pmo-living { pointer-events: none !important; }
@media print { ${T} canvas.pmo-living { display: none !important; } }
@media (forced-colors: active) { ${T} canvas.pmo-living { display: none !important; } }
`;
  if (o.see) { const sv = typeof o.see === "string" ? { shell: o.see, page: o.see } : o.see;
    if (sv.shell) css += `${T} [data-see="shell"] { background-color: ${sv.shell} !important; }\n`;
    if (sv.page) css += `${T} [data-see="page"] { background-color: ${sv.page} !important; }\n`; }
  if (tilt) css += `
/* tilt: the springs write --tilt-x/-y/-l and --press while [data-tilt]; the card keeps the app's own proximity lift */
${T} :is(${tilt})[data-tilt] { transform: perspective(${per}px) translateY(calc(var(--near, 0) * -3px)) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) translateZ(calc(var(--tilt-l, 0) * 4px)) scale(var(--press, 1)); will-change: transform; }
${T}[data-calm] :is(${tilt})[data-tilt] { transform: none; }
`;
  if (o.magnet !== false) css += `${T} [data-magnet] { translate: var(--mag-x, 0px) var(--mag-y, 0px); }\n${T}[data-calm] [data-magnet] { translate: none; }\n`;
  return css;
}

export function enterCss(key, o = {}) {
  const T = `html[data-theme="${key}"]`, rise = o.rise != null ? o.rise : 14, ms = o.ms || 560, step = o.step || 45;
  const ease = o.ease || "cubic-bezier(.16,1,.3,1)";
  const groups = [
    ['[data-tour="kpi-strip"] > div', 8], ['[data-tour="health-cards"] > div', 6], ["tbody > tr", 12],
  ];
  let css = `
@keyframes lvRise { from { opacity: 0; transform: translate3d(0, ${rise}px, 0) scale(.985); } }
@keyframes lvFade { from { opacity: 0; } }
${T}[data-enter] [data-tour="projects-hero"], ${T}[data-enter] [data-tour="detail-hero"], ${T}[data-enter] .recharts-wrapper${o.items ? ", " + o.items.map((s) => `${T}[data-enter] ${s}`).join(", ") : ""} { animation: lvRise ${ms}ms ${ease} backwards; }
${T}[data-enter] .recharts-wrapper { animation-name: lvFade; animation-delay: 160ms; }
${T}[data-enter] [data-tour="hero"] > .pmo-scan { animation: lvFade ${ms + 200}ms ease-out backwards; }
`;
  for (const [g, n] of groups) {
    css += `${T}[data-enter] ${g} { animation: lvRise ${ms}ms ${ease} backwards; }\n`;
    for (let i = 2; i <= n; i++) css += `${T}[data-enter] ${g}:nth-child(${i}) { animation-delay: ${Math.min(340, (i - 1) * step)}ms; }\n`;
  }
  css += `${T}[data-calm][data-enter] * { animation: none !important; }\n`;
  return css;
}
