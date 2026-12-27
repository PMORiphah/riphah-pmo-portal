// The tour on a phone: full-screen cards, swiped with the finger. Above, a living picture (src/tour/phone); below it a title and
// a sentence or two (phoneCards.js). The words follow the finger exactly, the picture's room passes by at its own depth, and the
// assistant travels along. Opened from the invitation, from More, or by asking the assistant (App.jsx).
//
// role: guest | project_manager · has: see phoneCards.js · onStep(i, total, id): a card has come to rest in front ·
// A browser without WebGL2 gets the same pictures finished and still; a phone that takes the drawing away gets it back shortly after.
// onFinish: "Open the portal" on the last card · onClose: left before the end (Skip, Esc, the phone's Back)
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEscape } from "../useEscape.js";
import { cardsFor } from "./phoneCards.js";
import { direct } from "./phone/director.js";
import { css as ink, makeLook, rgb } from "./phone/look.js";
import { roomOf } from "./phone/rooms.jsx";
import { PICTURES } from "./phone/scenes.js";
import { Still } from "./phone/Still.jsx";
import { CSS } from "./phone/css.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stretch = (x) => (x * .5) / (1 + x * .9);          // past the first or last card the page gives way, less and less
let made = 0;
const calmNow = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function PhoneTour({ T, role, name, has, onStep, onFinish, onClose }) {
  const cards = useMemo(() => cardsFor(role, name, has || {}), [role, name, JSON.stringify(has || {})]), n = cards.length;   // eslint-disable-line react-hooks/exhaustive-deps
  const k = useMemo(() => makeLook(T), [T]), room = useMemo(() => roomOf(k), [k]), calm = useMemo(calmNow, []);
  const [at, setAt] = useState(0), [still, setStill] = useState(false), [leaving, setLeaving] = useState("");
  const stage = useMemo(() => ({ id: ++made }), [cards, k, still]);                                             // a new canvas each time: one that was given up cannot be drawn on again
  const root = useRef(null), pic = useRef(null), canvas = useRef(null), words = useRef([]), worm = useRef(null), wall = useRef(null), bar = useRef(null), foot = useRef(null), stills = useRef([]);
  const g = useRef(null); if (!g.current) g.current = { p: 0, v: 0, to: 0, held: false, rest: 0, end: 0, W: 390 };
  const cb = useRef({}); cb.current = { onStep, onFinish, onClose };

  const go = useCallback((i) => { const s = g.current; if (s.end) return; s.to = clamp(i, 0, n - 1); if (calm) { s.p = s.to; s.v = 0; } s.wake?.(); }, [n, calm]);
  // leaving: "end" walks through the doorway into the portal, "skip" simply clears the screen
  const leave = useCallback((how) => { const s = g.current; if (s.left) return; s.left = how; setLeaving(how); setTimeout(() => { s.gone = true; how === "end" ? cb.current.onFinish?.() : cb.current.onClose?.(); }, calm ? 180 : how === "end" ? 1150 : 330); }, [calm]);
  useEscape(() => leave("skip"), !leaving);

  // the phone's own Back closes the tour instead of leaving the portal
  useEffect(() => {
    let ours = true; try { history.pushState({ ...(history.state || {}), pmoTour: 1 }, ""); } catch { ours = false; }
    const back = () => { if (ours) { ours = false; leave("skip"); } }; window.addEventListener("popstate", back);
    return () => { window.removeEventListener("popstate", back); if (ours && history.state?.pmoTour) history.back(); };
  }, [leave]);

  // the page behind: no scrolling, no focus, and (once covered) no drawing
  useEffect(() => {
    const page = document.getElementById("root"), html = document.documentElement, was = [html.style.overflow, document.body.style.overflow], from = document.activeElement;
    html.style.overflow = document.body.style.overflow = "hidden"; page?.setAttribute("inert", ""); root.current?.focus({ preventScroll: true });
    const t = setTimeout(() => { if (page && !g.current.left) page.style.contentVisibility = "hidden"; }, 700); g.current.show = () => { clearTimeout(t); if (page) page.style.contentVisibility = ""; };
    return () => { g.current.show(); page?.removeAttribute("inert"); [html.style.overflow, document.body.style.overflow] = was; from?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (leaving) g.current.show?.(); }, [leaving]);

  // every card's words get the same room: as much as the longest needs, so the picture never changes its size
  useLayoutEffect(() => {
    const fit = () => { const el = root.current; if (!el) return; const wide = el.clientWidth > el.clientHeight, room = el.clientHeight * (wide ? 1 : .56) - foot.current.offsetHeight; let need = 0;
      for (const f of [1, .94, .88, .82, .76, .7]) { el.style.setProperty("--fit", f); need = Math.max(...words.current.map((w) => (w ? [...w.children].reduce((s, c) => s + c.offsetHeight + parseFloat(getComputedStyle(c).marginTop), 0) : 0))); if (need <= room) break; }       // very large letters on a small screen: a little smaller, so that all of them and the picture fit
      el.style.setProperty("--words", `${Math.ceil(need)}px`);
      const b = pic.current.getBoundingClientRect(); g.current.W = el.clientWidth; el.style.setProperty("--pic", `${Math.round(b.height)}px`); g.current.inset = bar.current.offsetHeight * .86; if (canvas.current) g.current.show3d?.resize(canvas.current.clientWidth, canvas.current.clientHeight, g.current.inset); g.current.dirty = true; g.current.wake?.(); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(root.current); let on = true; document.fonts?.ready.then(() => on && fit()); return () => { on = false; ro.disconnect(); };
  }, [cards, k, still]);

  // one loop for everything that moves
  useEffect(() => {
    const s = g.current, pictures = cards.map((c) => PICTURES[c.picture] || PICTURES.welcome); let raf = 0, before = 0, frames = 0;
    // the drawing was taken away (little memory, a long time in the background): still pictures at once, and a new try once the page is seen
    const lost = () => { setStill(true); if ((s.lost = (s.lost || 0) + 1) > 3) return; const again = () => setTimeout(() => { if (s.gone || !root.current) return; if (document.hidden) document.addEventListener("visibilitychange", again, { once: true }); else setStill(false); }, 700); again(); };
    const show = still ? null : direct(canvas.current, k, pictures, { calm, person: { role, has: has || {} }, onLost: lost }); if (!show && !still) { setStill(true); return; }
    s.show3d = show; show?.resize(canvas.current.clientWidth, canvas.current.clientHeight, s.inset);
    const lay = () => {
      cards.forEach((_, i) => { const el = words.current[i], d = i - s.p, far = Math.abs(d) >= 1; if (!el) return; el.style.visibility = far ? "hidden" : "visible"; if (!far) { el.style.transform = `translate3d(${(d * s.W).toFixed(2)}px,0,0)`; el.style.opacity = clamp(1.15 - Math.abs(d) * 1.5, 0, 1).toFixed(3); }
        const im = stills.current[i]; if (still && im) { im.style.visibility = far ? "hidden" : "visible"; if (!far) im.style.transform = `translate3d(${(d * im.offsetWidth).toFixed(2)}px,0,0)`; } });
      if (worm.current) { const p = clamp(s.p, 0, n - 1), i = Math.floor(p), f = p - i, e = (x) => x * x * (3 - 2 * x), x0 = (i + e(clamp(f * 2 - 1, 0, 1))) * 16, x1 = (i + e(clamp(f * 2, 0, 1))) * 16; worm.current.style.clipPath = `inset(0 ${((n - 1) * 16 - x1).toFixed(2)}px 0 ${x0.toFixed(2)}px round 4px)`; }
      if (wall.current) { const w = s.W; wall.current.style.transform = room.bay ? `translate3d(${(-(((s.p % 1) + 1) % 1) * w * .84).toFixed(1)}px,0,0)` : `translate3d(${(-s.p * 14).toFixed(1)}px,0,0)`; } };
    const tick = (now) => {
      raf = 0; const dt = before ? Math.min(.05, (now - before) / 1000) : 0, real = before ? (now - before) / 1000 : 0; before = now;
      if (!s.held) { const x = s.p - s.to; if (Math.abs(x) > .0004 || Math.abs(s.v) > .004) { for (let i = 0; i < 4; i++) { const h = dt / 4; s.v += (-190 * (s.p - s.to) - 25.5 * s.v) * h; s.p += s.v * h; } } else { s.p = s.to; s.v = 0; } }
      const front = clamp(Math.round(s.p), 0, n - 1); if (front !== s.front) { s.front = front; setAt(front); } if (!s.held && s.p === s.to && s.rest !== s.to + 1) { s.rest = s.to + 1; cb.current.onStep?.(s.to, n, cards[s.to].id); }
      if (s.left === "end") s.end = Math.min(1, s.end + dt / .95);
      lay(); show?.frame(Math.min(real, .05), clamp(s.p, -.6, n - .4), { end: s.end }); if (show && ++frames % 12 === 0 && !s.held && s.p === s.to) show.tidy(s.p);
      if ((show && !calm) || s.held || s.p !== s.to || s.dirty || s.left === "end" && !calm) { s.dirty = false; s.wake(); } else before = 0;
    };
    s.wake = () => { if (!raf && !document.hidden && !s.gone) raf = requestAnimationFrame(tick); };
    const seen = () => { before = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else s.wake(); }; document.addEventListener("visibilitychange", seen);
    // the pictures carry words in the look's own letters: draw them again once those are here
    let on = true; Promise.all([`${k.title.fontWeight} 30px ${k.title.fontFamily}`, `600 30px ${k.body}`].map((f) => document.fonts?.load(f))).then(() => { if (on && show) { show.redraw(); s.dirty = true; s.wake(); } }).catch(() => {});
    s.wake(); return () => { on = false; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", seen); show?.destroy(); s.show3d = s.wake = null; };
  }, [cards, k, room, still, calm, n, role]);   // eslint-disable-line react-hooks/exhaustive-deps

  // the finger: the page goes exactly where it goes; let go, and it settles on the card it was heading for
  useEffect(() => {
    const el = root.current, s = g.current; let id = null, x0 = 0, y0 = 0, p0 = 0, dir = "", trail = [], when = 0, from = null, swiped = -1e4;
    const down = (e) => { if (id !== null || s.left || e.button > 0) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; p0 = s.p; dir = ""; trail = [[e.timeStamp, x0]]; when = e.timeStamp; from = { x: x0, button: e.target.closest("button") }; if (!from.button && Math.abs(s.p - s.to) > .01) { s.held = true; dir = "x"; s.v = 0; el.setPointerCapture?.(id); } };
    const move = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (!dir && Math.hypot(dx, dy) > 7) { dir = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; if (dir === "x") { s.held = true; s.v = 0; x0 = e.clientX; p0 = s.p; el.setPointerCapture?.(id); } } if (dir !== "x") return;
      let p = p0 - (e.clientX - x0) / s.W; if (p < 0) p = -stretch(-p); else if (p > n - 1) p = n - 1 + stretch(p - n + 1); s.p = p; trail.push([e.timeStamp, e.clientX]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift(); s.wake?.(); };
    const up = (e) => { if (e.pointerId !== id) return; id = null;
      const far = e.clientX - from.x, flick = e.type === "pointerup" && dir !== "y" && Math.abs(far) > 40 && e.timeStamp - when < 300;          // so short that hardly a move was reported, but meant
      if (dir === "x" || flick) { const a = trail[0], b = trail[trail.length - 1], card = Math.round(p0); let v = b[0] > a[0] && e.timeStamp - b[0] < 90 ? -(b[1] - a[1]) / (b[0] - a[0]) * 1000 / s.W : 0; swiped = e.timeStamp;
        if (flick && Math.abs(v) < .45) v = -Math.sign(far);
        s.held = false; s.v = clamp(v, -9, 9); s.to = clamp(Math.abs(v) > .45 ? (v > 0 ? Math.floor(s.p) + 1 : Math.ceil(s.p) - 1) : Math.round(s.p), Math.max(0, card - 1), Math.min(n - 1, card + 1)); if (calm) { s.p = s.to; s.v = 0; } s.wake?.(); }
      else if (!dir && !from.button && e.type === "pointerup" && e.timeStamp - when < 450) { const b = canvas.current?.getBoundingClientRect(); if (b && e.clientY < b.bottom && e.clientX < b.right) { s.show3d?.touch(e.clientX - b.left, e.clientY - b.top); s.dirty = true; s.wake?.(); } } };
    // a swipe that began on a button turns the page and does not press it
    const click = (e) => { if (e.timeStamp - swiped < 350) { e.preventDefault(); e.stopPropagation(); } };
    // a swipe that begins at the very edge is ours too, not the browser's "go back"
    const edge = (e) => { const x = e.touches[0]?.clientX; if (e.touches.length === 1 && !e.target.closest("button") && (x < 26 || x > s.W - 26)) e.preventDefault(); }, stay = (e) => { if (e.touches.length === 1 && e.cancelable) e.preventDefault(); };
    el.addEventListener("click", click, true); el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, up); el.addEventListener("touchstart", edge, { passive: false }); el.addEventListener("touchmove", stay, { passive: false });
    return () => { el.removeEventListener("click", click, true); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); for (const t of ["pointerup", "pointercancel"]) el.removeEventListener(t, up); el.removeEventListener("touchstart", edge); el.removeEventListener("touchmove", stay); };
  }, [n, calm]);

  const keys = (e) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, PageDown: at + 1, PageUp: at - 1, Home: 0, End: n - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); go(to); return; }
    if (e.key === "Tab") { const f = [...root.current.querySelectorAll("button")].filter((b) => !b.disabled && b.offsetParent), i = f.indexOf(document.activeElement); if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
  const first = at === 0, last = at === n - 1, card = cards[at], h = k.hex;
  const vars = { "--page": h.page, "--text": h.text, "--soft": h.soft, "--gold": h.gold, "--line": ink(rgb(k.dark ? h.edge : h.navy), k.dark ? .26 : .20), "--glass": ink(rgb(k.dark ? h.raised : "#FFFFFF"), k.dark ? .62 : .78), "--dot": ink(rgb(h.text), .26), "--wash": ink(rgb(h.page), .90), "--cta": k.cta.bg, "--cta-ink": k.cta.ink, "--cta-glow": k.cta.glow, "--worm": k.cta.worm, "--grow": k.grow, "--lead": k.lead, "--title": k.title.fontFamily, "--title-w": k.title.fontWeight, "--title-s": k.title.letterSpacing, "--body": k.body };
  return createPortal(
    <div ref={root} className={`ptour${leaving ? ` pt-${leaving}` : ""}`} data-look={k.key} style={vars} role="dialog" aria-modal="true" aria-label="Tour of the portal" aria-describedby="pt-now" tabIndex={-1} onKeyDown={keys}>
      <style>{CSS}</style>
      <div className="pt-room" aria-hidden="true" style={{ background: room.base }}>
        {room.motif && <div className="pt-wall" ref={wall}><svg viewBox={room.bay ? "0 0 717.6 520" : "0 0 560 860"} preserveAspectRatio={room.bay ? "xMinYMax slice" : "xMidYMin slice"}>{room.bay ? [-1, 0, 1, 2].map((i) => <g key={i} transform={`translate(${i * 241.8} 0)`}>{room.motif}</g>) : room.motif}</svg></div>}
      </div>
      <div className="pt-pic" ref={pic} aria-hidden="true">{still ? cards.map((c, i) => <Still key={c.id} ref={(el) => { stills.current[i] = el; }} picture={c.picture} role={role} dark={k.dark} near={Math.abs(i - at) < 2} />) : <canvas key={stage.id} ref={canvas} className="pt-stage" />}</div>
      <header className="pt-top" ref={bar}><span className="pt-mark"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 21V11a8 8 0 0 1 16 0v10M8.200 21V11.500a3.800 3.800 0 0 1 7.600 0V21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>PMO Portal</span>
        <button type="button" className="pt-skip" onClick={() => leave("skip")} aria-label="Skip the tour" style={{ visibility: last ? "hidden" : "visible" }}>Skip</button></header>
      <div className="pt-words">{cards.map((c, i) => <section key={c.id} ref={(el) => { words.current[i] = el; }} aria-hidden={i !== at}><h2>{Array.isArray(c.title) ? c.title.map((l) => <span key={l}>{l}</span>) : c.title}</h2><p>{c.text}</p></section>)}</div>
      <footer className="pt-foot" ref={foot}>
        <div className="pt-dots" aria-hidden="true" style={{ width: n * 16 - 8 }}>{cards.map((c) => <i key={c.id} />)}<b ref={worm} /></div>
        <div className="pt-nav"><button type="button" className="pt-back" onClick={() => go(at - 1)} aria-label="Back" disabled={first} data-off={first || undefined}><ArrowLeft size={22} aria-hidden="true" /></button>
          <button type="button" className="pt-next" onClick={() => (last ? leave("end") : go(at + 1))}><span>{first ? "Take a look" : last ? "Open the portal" : "Next"}</span><ArrowRight size={20} aria-hidden="true" /></button></div>
      </footer>
      <div id="pt-now" className="pt-sr" aria-live="polite">{`${at + 1} of ${n}. ${[].concat(card.title).join(" ")}. ${card.text} Picture: ${card.alt}`}</div>
    </div>, document.body);
}
