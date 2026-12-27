// The film set. The portal (<body>) is one piece that the camera moves and enlarges; the film's own layers live beside it, in <html>:
//   stage().back    behind the portal: the living backdrop (StageArt)
//   stage().front   above it: the light, captions, chapter moments, start and closing screens, controls
// While this tab is open everything inside <body> answers getBoundingClientRect and getClientRects in the portal's OWN coordinates, as if
// the camera were at rest: the portal's tooltips, charts and dialogs, and the director's aim, are right at any zoom.
//
// For a film screen (start, chapter moment, closing):
//   - it is drawn above the portal and has no background of its own: StageArt behind is the backdrop;
//   - where it wants the portal as a framed pane it renders an empty box with data-stage-slot. The camera flies the portal into that box
//     (whole, the window's shape kept, centred) and keeps it there when the box changes. No slot: the portal steps back into the dark;
//   - CSS lengths on <html>: --page-l (right edge of the portal's menu), --bar-b (free this much at the bottom: caption bar and data line).
const E = Element.prototype, R = Range.prototype, D = Document.prototype;
const nRect = E.getBoundingClientRect, nRects = E.getClientRects, rRect = R.getBoundingClientRect, rRects = R.getClientRects, hit = D.elementFromPoint, hits = D.elementsFromPoint;
let S = null;

/** Where an element really is in the window (film coordinates). */
export const onScreen = (n) => nRect.call(n);
/** The camera as the browser draws it now: a portal point p is at x + p.x * k, y + p.y * k in the window. */
export const drawn = () => { const b = nRect.call(document.body); return { x: b.x, y: b.y, k: b.width / window.innerWidth || 1 }; };

function answerInPortal() {
  const portal = (n) => { const e = n.nodeType === 9 ? null : n; return e && document.body.contains(e); };
  const still = (c) => c.k === 1 && !c.x && !c.y, back = (r, c) => new DOMRect((r.x - c.x) / c.k, (r.y - c.y) / c.k, r.width / c.k, r.height / c.k);
  const one = (fn, of) => function () { const r = fn.call(this); if (!portal(of(this))) return r; const c = drawn(); return still(c) ? r : back(r, c); };
  const many = (fn, of) => function () { const l = fn.call(this); if (!portal(of(this))) return l; const c = drawn(); return still(c) ? l : Array.from(l, (r) => back(r, c)); };
  const self = (n) => n, start = (r) => r.commonAncestorContainer;
  E.getBoundingClientRect = one(nRect, self); E.getClientRects = many(nRects, self); R.getBoundingClientRect = one(rRect, start); R.getClientRects = many(rRects, start);
  const at = (fn) => function (x, y) { const c = drawn(); return fn.call(this, c.x + x * c.k, c.y + y * c.k); };
  D.elementFromPoint = at(hit); D.elementsFromPoint = at(hits);
}

const CSS = `
html[data-film]{overflow:hidden;background:#050C18}
html[data-film] body{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:1;overflow:clip!important;transform-origin:0 0}
@media print{[data-sim-ui^="stage-"]{display:none!important}html[data-film]{overflow:visible;background:none}html[data-film] body{position:static;width:auto;height:auto;overflow:visible!important;transform:none!important;opacity:1!important}}
`;

/** How much of a scrolling box a bar that sticks to its top takes away from what lies under it (el: what is being shown; never its own bar). */
const bars = new WeakMap();
export function stuck(p, el) {
  let l = bars.get(p); if (!l || l.some((s) => !s.isConnected)) {
    l = []; const look = (n, deep) => { for (const c of n.children) { const s = getComputedStyle(c); if (s.position === "sticky" && s.top !== "auto" && c.offsetWidth > p.clientWidth * 0.5) l.push(c); else if (deep && !/auto|scroll/.test(s.overflowY)) look(c, deep - 1); } }; look(p, 3); bars.set(p, l);
  }
  return l.reduce((m, s) => (s.contains(el) || el.contains(s) || s.offsetHeight > p.clientHeight * 0.4 ? m : Math.max(m, (parseFloat(getComputedStyle(s).top) || 0) + s.offsetHeight)), 0);
}

// While the film scrolls a page, the charts do not hear of it: they would start drawing again at every step.
let quiet = false;
export const hush = (on) => { quiet = on; };

/** The film's two hosts, made once. They come before <body> in the document: the assistant's gradients are found by id in document order,
 *  so the film's visible avatars must come before the portal's own launcher, which is hidden here. */
export function stage() {
  if (S) return S;
  const html = document.documentElement, css = document.createElement("style"); css.textContent = CSS; css.setAttribute("data-sim-ui", "stage-css"); document.head.appendChild(css);
  const layer = (name, z) => { const d = document.createElement("div"); d.setAttribute("data-sim-ui", name); d.style.cssText = `position:fixed;left:0;top:0;width:0;height:0;z-index:${z}`; html.insertBefore(d, document.body); return d; };
  S = { back: layer("stage-back", 0), front: layer("stage-front", 2) };
  html.setAttribute("data-film", ""); answerInPortal(); window.addEventListener("scroll", (e) => { if (quiet && e.isTrusted) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  return S;
}

// One loop for everything that follows the portal, in this order every frame: scrolling, camera, light. So the light is never a frame late.
const steps = []; let raf = 0;
const loop = (now) => { raf = requestAnimationFrame(loop); for (const s of steps) s.fn(now); };
export function everyFrame(order, fn) {
  const s = { order, fn }; steps.push(s); steps.sort((a, b) => a.order - b.order); if (!raf) raf = requestAnimationFrame(loop);
  return () => { steps.splice(steps.indexOf(s), 1); if (!steps.length) { cancelAnimationFrame(raf); raf = 0; } };
}
