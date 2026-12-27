import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useSpeech } from "../speech.js";
import { stepsFor, partsFor, questionsFor } from "../tourSteps.js";
import { find, meet, shown, wait } from "./act.js";
import { areaOf, makeLight } from "./light.js";
import { makeGaze } from "./gaze.js";
import { place, scrollFor } from "./place.js";
import { TourCard, FORMS, OVER } from "./TourCard.jsx";
import { Hello, Bye } from "./TourTalk.jsx";
import { deskCss, tourVars } from "./deskCss.js";
import { STAY_KEY, partsOf } from "./plan.js";

/* ═══════════════════════════════════════════════════════════════════════════
   THE GUIDED TOUR ON A COMPUTER (rebuilt 27 Dec 2026, PMO)

   The assistant speaks from its card and carries a light. For each step the light walks to the place a person would press (the menu,
   a tab), presses it, and then opens on the thing itself; so the tour also teaches where everything lives. The steps are data
   (tourSteps.js). The page under the veil is the real one: the tour points and presses, and saves nothing but its own progress.

   A step: `at` what is lit (a selector, or several, best first), `or` what else will do, `until` where the light stops, `top` a long
   thing, shown from its top, `via` what is pressed on the way ({ at, unless }), `show(el, live, lead)` what the assistant does there;
   it returns how to undo it. `with`: what belongs to the thing and is lit with it. `seat`: where the card belongs ("foot" of the
   window, "right" under the thing) because something will open under the light. `live`: the page can be used through the light. `up`: above the portal's own windows; `fit`: such a
   window is made small enough to stand above the card. `deep`: how dark the veil is. `home`: the assistant goes back to its
   corner, and flies there from the card. A step without `project` always leaves an open project first.
   ═══════════════════════════════════════════════════════════════════════════ */

const VOICE_KEY = "pmo-tour-voice";
const PINNED = '[data-tour="tab-strip"], [data-tabstrip], [data-projects-toolbar]';
// A page that is still loading or drawing in: the card is placed once the thing has its size.
const settled = async (el) => {
  let was = "";
  for (const t0 = performance.now(); performance.now() - t0 < 900; await wait(80)) { const r = el.getBoundingClientRect(), k = `${Math.round(r.width / 4)} ${Math.round(r.height / 4)} ${Math.round(r.top / 4)}`; if (k === was) return; was = k; }
};
const frames = (n = 2) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
const rectOf = (n) => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };

// The part of the page that scrolls.
function scrollerOf(el) {
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement)
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 4) return n;
  return null;
}

export default function DeskTour({ T, nav, facts, from, resume, small, onEnd, onNo }) {
  const still = useMemo(() => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);
  const manager = nav.session.role === "project_manager";
  const [steps, setSteps] = useState(null);
  const [phase, setPhase] = useState(resume ? "walk" : "hello");   // hello | walk | bye | gone
  const [i, setI] = useState(0);
  const [spot, setSpot] = useState(null);
  const [up, setUp] = useState(false), [dim, setDim] = useState(false), [alone, setAlone] = useState(false);
  const [voice, setVoice] = useState(() => { try { return localStorage.getItem(VOICE_KEY) === "1"; } catch { return false; } });
  const speech = useSpeech();
  const talk = useRef(speech); talk.current = speech;
  const N = useRef(nav); N.current = nav;
  const now = useRef(phase); now.current = phase;
  const layer = useRef(null), veil = useRef(null), guard = useRef(null), halo = useRef(null), card = useRef(null), inner = useRef(null);
  const light = useRef(null), gaze = useRef(null), dock = useRef(null);
  const job = useRef(0), undo = useRef(null), list = useRef(null), at = useRef(0), seat = useRef(null), lit = useRef(null), over = useRef(false), ready = useRef(null), sample = useRef(null);

  const step = phase === "walk" ? steps?.[i] : null;

  // ── The card's seat ──────────────────────────────────────────────────
  // Both shapes are measured with the words of this step; the class on the inside changes nothing on screen.
  const forms = () => {
    const n = inner.current;
    if (!n) return FORMS.map((f) => ({ ...f, h: f.key === "tall" ? 290 : 176 }));
    const was = n.className, out = FORMS.map((f) => { n.className = f.key === "wide" ? "tc-in wide" : "tc-in"; return { ...f, h: n.offsetHeight }; });
    n.className = was;
    return out.filter((f) => f.w < innerWidth - 60);
  };
  // `dy`: how far the page is still going to scroll. `stay`: within a step the card keeps its shape, and its seat when it can.
  const sit = (el, o, dy = 0, stay = o.stay) => {
    const b = light.current.want(el, o), shun = [...document.querySelectorAll('[role="tooltip"]')].filter(shown).map(rectOf);
    const s = place({ box: { ...b, t: Math.max(3, b.t - dy), b: b.b - dy }, forms: forms(), over: OVER, W: innerWidth, H: innerHeight, was: seat.current, shun, stay, seat: o.seat });
    seat.current = s; setSpot(s);
    return s;
  };
  // Brings a thing into view, with room for the card. Returns how far the page is about to scroll.
  const bring = (el, o, smooth) => {
    const sc = scrollerOf(el);
    if (!sc) return 0;
    const v = sc.getBoundingClientRect(), r = light.current.want(el, o), raw = areaOf(el, o);
    // What stays at the top of the page while it scrolls: the tabs, the search row above the list.
    const pin = [...document.querySelectorAll(PINNED)].find((n) => shown(n) && !n.contains(el) && !el.contains(n) && getComputedStyle(n).position === "sticky");
    const title = pin?.matches("[data-tabstrip]") ? document.querySelector("[data-project-bar]")?.offsetHeight : 0;     // slides in over the tabs once the page has scrolled
    const top = Math.max(0, v.top) + (pin ? pin.offsetHeight + (title || parseFloat(getComputedStyle(pin).top) || 0) : 0);
    const card = Math.min(...forms().map((f) => f.h)), room = innerWidth - (r.r - r.l) > FORMS[0].w + 330 ? 24 : card + OVER + 36;
    const want = scrollFor({ box: { t: raw.top, b: Math.max(raw.top, Math.min(raw.bottom, r.b)) }, view: { t: top, b: Math.min(innerHeight, v.bottom) }, room, tall: o.top });
    const by = Math.max(-sc.scrollTop, Math.min(sc.scrollHeight - sc.clientHeight - sc.scrollTop, want));
    if (Math.abs(by) < 3) return 0;
    const glide = smooth && !still;
    sc.scrollBy({ top: by, behavior: glide ? "smooth" : "instant" });
    return glide ? by : 0;
  };

  // One of the portal's own windows, made as small as it must be to stand above the card in full.
  const fit = (el) => {
    Object.assign(el.style, { scale: "", translate: "", transformOrigin: "50% 0", maxHeight: "none" });
    const r = el.getBoundingClientRect(), room = innerHeight - (forms().find((f) => f.key === "wide") || forms()[0]).h - OVER - 62;
    if (r.height > room) Object.assign(el.style, { scale: String(room / r.height), translate: `0 ${18 - r.top}px` });
  };

  // ── The light ────────────────────────────────────────────────────────
  const look = (b) => gaze.current?.at((b.l + b.r) / 2, (b.t + b.b) / 2);
  // The card steps out of the way first; only then does the light come to where it stood.
  const clear = async (b) => {
    const c = card.current?.querySelector(".tc-box"), t0 = performance.now();
    while (c && performance.now() - t0 < 700) {
      await frames(1);
      const r = c.getBoundingClientRect();
      if (r.right < b.l || r.left > b.r || r.bottom < b.t || r.top > b.b) return;
    }
  };
  const shine = async (el, o, ms, smooth) => {
    const my = job.current, dy = bring(el, o, smooth), b = light.current.want(el, o), was = light.current.box;
    lit.current = null;
    const s = sit(el, o, dy);
    o.cut = s.cut;
    // The card's new place is where the light still stands: the light closes meanwhile, and opens on the next thing.
    if (o.stay && was && s.x < was.r && s.x + s.w > was.l && s.y - OVER < was.b && s.y + s.h > was.t) light.current.shut(170);
    look(b);
    await clear({ ...b, t: b.t - dy, b: Math.min(b.b - dy, o.cut ?? Infinity) });
    if (my !== job.current) return;
    // Meanwhile the page may have put the finished thing in the place of the one that was loading.
    if (!el.isConnected) el = o.find?.() || el;
    if (!dy && el.isConnected) o.cut = sit(el, o).cut;
    lit.current = { el, o };
    await light.current.to(el, { ...o, roof: scrollerOf(el)?.getBoundingClientRect().top }, ms);
  };
  // The light goes to the place a person would press, and presses it.
  const press = async (sel, act, live, quiet) => {
    const el = typeof sel === "string" ? await meet(sel, 1600) : sel;
    if (!live()) return;
    if (el && !quiet) {
      lit.current = null;
      el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      const r = rectOf(el), s = seat.current;
      if (s && r.r > s.x - 12 && r.l < s.x + s.w + 12 && r.b > s.y - OVER - 12 && r.t < s.y + s.h + 12) sit(el, {}, 0, true);
      look(r);
      await clear(r);
      if (!live()) return;
      await light.current.to(el, { sheen: false }, 420);
      if (!live()) return;
      light.current.press(); await wait(still ? 0 : 160);
      if (!live()) return;
    }
    if (act) await act(el); else el?.click();
  };

  // Resolves when the person moves the mouse, turns its wheel or presses. A page that changes under a resting mouse does not count.
  const stirred = () => new Promise((ok) => {
    const kinds = ["pointermove", "wheel", "pointerdown"], on = (e) => { if (e.type === "pointermove" && !e.movementX && !e.movementY) return; kinds.forEach((k) => removeEventListener(k, on, true)); ok(); };
    kinds.forEach((k) => addEventListener(k, on, { capture: true, passive: true }));
  });

  // A ring where the assistant presses something that is lit already.
  const tap = (el) => {
    const r = el.getBoundingClientRect(), n = document.createElement("div");
    n.className = "tl-tap"; n.style.left = `${r.left + r.width / 2}px`; n.style.top = `${r.top + r.height / 2}px`;
    layer.current?.append(n);
    n.animate(still ? [{ opacity: 0.9 }, { opacity: 0 }] : [{ transform: "scale(1.5)", opacity: 0 }, { transform: "scale(.62)", opacity: 1, offset: 0.42 }, { transform: "scale(.5)", opacity: 1, offset: 0.55 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 780, easing: "ease-out" }).onfinish = () => n.remove();
    return wait(still ? 0 : 380);
  };

  // ── One step ─────────────────────────────────────────────────────────
  const go = async (k, d = 1) => {
    const s = list.current?.[k];
    if (!s) return d > 0 ? bye() : undefined;
    const my = ++job.current, live = () => my === job.current && !over.current, before = now.current === "walk" && list.current[at.current];
    at.current = k; setPhase("walk"); setI(k); lit.current = null;
    const back = undo.current; undo.current = null;
    if (!s.home) { homeward(false); setAlone(false); }
    const deep = (v) => layer.current?.style.setProperty("--deep", String(v));
    // A window opens or closes: the light shuts and the veil is full meanwhile, so the page behind never flashes.
    if (before && before !== s && (before.shut || s.up)) { deep(1); await light.current.shut(); if (!live()) { if (back) undo.current ||= back; return; } }
    if (back) { try { await back(); } catch { /* the page moved on by itself */ } }
    await frames(2);
    if (!live()) return;
    setUp(!!s.up);

    // 1. Get there: through the menu, the row of the project, its tab.
    let moved = !!(s.up || s.deep);
    const menu = async (id) => { moved = true; await press(`[data-sidebar] [data-nav="${id}"]`, () => N.current.goTo(id), live); if (live()) await light.current.shut(); };
    const id = sample.current?.id;
    if (s.project ? N.current.projectId !== id : N.current.projectId || s.page !== N.current.page) {
      if (N.current.projectId || N.current.page !== (s.page || "proj")) await menu(s.page || "proj");
      if (!live()) return;
      if (s.project) {
        const row = await meet(`[data-tour="projects-table"] [data-project-id="${id}"]`, 1200);
        if (!live()) return;
        if (row) await press(row, () => N.current.openProject(id), live); else N.current.openProject(id);
        if (live()) await light.current.shut();
      }
    }
    if (!live()) return;
    if (s.tab) {
      const tab = `[data-tour="tab-strip"] [data-tab="${s.tab}"]`, el = await meet(tab, 3000);
      if (!live()) return;
      if (el && !el.hasAttribute("aria-current")) await press(tab, null, live, moved);
      if (!live()) return;
    }
    undo.current = s.shut || null;
    for (const v of [].concat(s.via || [])) { if (!find(v.unless)) { await press(v.at, null, live, moved); moved = true; } if (!live()) return; }

    // 2. Find it. What is not there for this person leaves the tour: the light never stands on nothing.
    const el = await meet(s.at, s.wait || 4500) || find(s.or);
    if (!live()) return;
    if (!el) {
      list.current = list.current.filter((x) => x !== s); setSteps(list.current);
      return go(d > 0 ? k : Math.max(0, k - 1), k === 0 ? 1 : d);
    }

    // 3. Light it, with the card near it.
    await settled(el);
    if (!live()) return;
    if (s.fit) fit(el);
    deep(s.deep ?? 1);
    const o = { live: false, grow: s.grow, with: s.with, until: s.until ? find(s.until) : null, rad: s.round ? 999 : s.rad, top: s.top, seat: s.seat, find: () => find(s.at) || find(s.or) };
    await shine(el, o, 620, !s.page);
    if (!live()) return;
    if (s.home) await flyHome(el, live);
    if (!live()) return;
    halo.current.dataset.at = s.id;
    N.current.onStep?.(k, list.current.length, s);

    // 4. Show it at work, then let the person try. `lead` takes the light somewhere else on the way.
    const lead = async (to, m = {}) => {
      const n = typeof to === "string" ? await meet(to, 1500) : to;
      if (!n || !live()) return;
      if (m.press) return press(n, null, live);
      await shine(n, { live: false, stay: true, find: () => (typeof to === "string" ? find(to) : null), ...m }, 560, true);
    };
    let done = null;
    if (s.show) { try { done = await s.show(el, live, lead, tap); } catch { /* the words still hold */ } }
    if (!live()) { done?.(); return; }
    if (done) undo.current = done;
    if (!s.live) return light.current.set({ live: false });
    // The mouse may be resting on the page where the card stood: what is lit answers from its first real movement, not before.
    if (matchMedia("(hover: hover)").matches) await stirred();
    if (live()) light.current.set({ live: true });
  };

  // ── Beginning and end ────────────────────────────────────────────────
  // While the tour runs the assistant is on the card, not in its corner.
  const homeward = (on) => {
    const n = document.querySelector("[data-assistant-dock]");
    if (!on) { if (n && !dock.current) dock.current = n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still ? 1 : 420, fill: "forwards" }); return; }
    if (!dock.current) return;
    dock.current.cancel(); dock.current = null;
    n?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 1 : over.current ? 700 : 160, easing: "ease-out" });
  };
  // The assistant leaves its card and flies into its corner of the portal; from then on it lives there, and the card goes on alone.
  const flyHome = async (el, live) => {
    const f = card.current?.querySelector(".tc-face");
    if (f && !still && dock.current) {
      const a = f.getBoundingClientRect(), b = el.getBoundingClientRect(), x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
      await f.animate([{ transform: "none" }, { transform: `translate(${x * 0.42}px,${Math.min(y, 0) * 0.5 - 70}px) scale(1.12)`, offset: 0.45 }, { transform: `translate(${x}px,${y}px) scale(${Math.min(1, b.width / a.width)})` }], { duration: 900, easing: "cubic-bezier(.45,.05,.3,1)" }).finished.catch(() => {});
    }
    if (!live()) return;
    homeward(true); setAlone(true);
    light.current.press();
  };
  const begin = async () => {
    if (now.current !== "hello" || seat.current) return;
    const c = card.current, r = c.getBoundingClientRect(), f = FORMS[1];
    seat.current = { x: innerWidth / 2 - f.w / 2, y: r.bottom - 176, w: f.w, h: 176, key: "wide", side: "below" };
    if (!still) await c.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.94 }], { duration: 230, easing: "ease-in", fill: "forwards" }).finished;
    await ready.current;
    if (over.current) return;
    setSpot(seat.current);
    light.current.start(innerWidth / 2, r.top);
    go(0, 1);
  };
  const bye = async () => {
    job.current++; lit.current = null;
    N.current.onFinish?.();
    speech.stop();
    const back = undo.current; undo.current = null; if (back) { try { await back(); } catch { /* gone */ } }
    homeward(false); setUp(false); layer.current?.style.setProperty("--deep", "1");
    await light.current.in(innerWidth / 2, innerHeight / 2 - 150, 520);
    if (!over.current) setPhase("bye");
  };
  const close = async (why) => {
    if (over.current) return;
    over.current = true; job.current++; lit.current = null;
    speech.stop();
    if (why !== "done") N.current.onAbandon?.(at.current, list.current?.length || 0, now.current === "walk" ? list.current?.[at.current] : { section: "Welcome", title: "Welcome" });
    const back = undo.current; undo.current = null; if (back) { try { await back(); } catch { /* gone */ } }
    homeward(true); setDim(false);
    const n = find('[data-tour="assistant-launcher"]')?.getBoundingClientRect(), x = n ? n.left + n.width / 2 : innerWidth - 60, y = n ? n.top + n.height / 2 : innerHeight - 60;
    light.current.in(x, y, 380);
    // The card flies home into the assistant's corner. `m`: where its own transform has already put it.
    const c = card.current;
    if (c && !still) {
      const r = c.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(c).transform), k = 0.12;
      c.animate([{ translate: "0 0", scale: 1, opacity: 1 }, { translate: `${x - r.left - r.width / 2 + m.e * (1 - k)}px ${y - r.top - r.height / 2 + m.f * (1 - k)}px`, scale: k, opacity: 0 }], { duration: 430, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    }
    setPhase("gone");
    setTimeout(onEnd, still ? 60 : 450);
  };
  const ask = (q) => { close("done"); setTimeout(() => window.dispatchEvent(new CustomEvent("pmo-ask", { detail: q })), still ? 80 : 520); };

  // ── Life of the tour ─────────────────────────────────────────────────
  useEffect(() => {
    document.body.classList.add("pmo-touring");
    document.body.style.setProperty("--pmo-tour-page", T.page);       // behind the assistant on the last step
    light.current = makeLight({ veil: veil.current, guard: guard.current, halo: halo.current, still });
    light.current.start(innerWidth / 2, innerHeight / 2);
    homeward(false);
    N.current.onRunning?.(true);
    let alive = true;
    requestAnimationFrame(() => alive && setDim(true));
    if (!resume) N.current.goTo(manager ? "proj" : "cmd");        // the welcome stands over the page the tour begins on
    ready.current = facts.then((f) => {
      if (!alive) return;
      sample.current = f.sample; list.current = stepsFor(f); setSteps(list.current);
      if (resume) { seat.current = { x: innerWidth / 2 - FORMS[1].w / 2, y: innerHeight - 200, w: FORMS[1].w, h: 176, key: "wide", side: "below" }; setSpot(seat.current); go(Math.max(0, list.current.findIndex((s) => s.id === resume)), 1); }
      else N.current.onStart?.(list.current.length);
    });
    // A page may still be loading when the light arrives; the card makes room when the thing grows.
    const watch = setInterval(() => {
      const l = lit.current;
      if (l && !l.el.isConnected) l.el = l.o.find?.() || l.el;
      if (!l?.el.isConnected || halo.current?.dataset.rest !== "1") return;
      const b = light.current.want(l.el, l.o), s = `${Math.round(b.l / 6)} ${Math.round(b.t / 6)} ${Math.round(b.r / 6)} ${Math.round(b.b / 6)}`;
      if (s !== l.s) { l.s = s; light.current.set({ cut: sit(l.el, l.o).cut }); }
    }, 350);
    return () => {
      alive = false; over.current = true; job.current++; clearInterval(watch);
      document.body.classList.remove("pmo-touring");
      light.current.end(); gaze.current?.end(); homeward(true); undo.current?.();
      N.current.onRunning?.(false);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // The place in the tour is kept while it runs: choosing a living look reloads the page, and the tour goes on in the new look.
  useEffect(() => {
    const keep = () => { try { sessionStorage.setItem(STAY_KEY, JSON.stringify({ id: step.id, at: Date.now() })); } catch { /* private window */ } };
    if (!step) { try { sessionStorage.removeItem(STAY_KEY); } catch { /* same */ } return; }
    window.addEventListener("pagehide", keep);
    return () => window.removeEventListener("pagehide", keep);
  }, [step]);

  // The assistant's eyes belong to whichever card is up.
  useEffect(() => {
    gaze.current = card.current ? makeGaze(card.current.querySelector(".av-root"), still) : null;
    card.current?.focus({ preventScroll: true });
    return () => gaze.current?.end();
  }, [phase, !!spot]);   // eslint-disable-line react-hooks/exhaustive-deps

  // A window made too narrow for this tour ends it.
  useEffect(() => { if (small) close("left"); }, [small]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Read aloud when asked to.
  useEffect(() => {
    if (!step || !voice || !speech.supported) return;
    const t = setTimeout(() => talk.current.speak(`tour-${step.id}`, `${step.title}. ${step.body}`), 320);
    return () => clearTimeout(t);
  }, [step, voice, speech.supported]);
  const flip = () => setVoice((v) => { try { localStorage.setItem(VOICE_KEY, v ? "0" : "1"); } catch { /* not kept */ } if (v) speech.stop(); return !v; });

  // Keys: Enter and right go on, left goes back, Escape closes. Taken before the page sees them.
  const keys = useRef(null);
  keys.current = (e) => {
    if (phase === "gone" || e.altKey || e.ctrlKey || e.metaKey) return;
    const mine = card.current?.contains(e.target), onButton = mine && e.target.closest("button");
    const take = (f) => { e.preventDefault(); e.stopPropagation(); f(); };
    if (e.key === "Escape") return take(() => close(phase === "bye" ? "done" : "left"));
    // The person may be using the page through the light: Enter and Tab stay theirs, and the arrows where a control turns with them.
    if (step?.live && !mine && e.target !== document.body && (!/^Arrow/.test(e.key) || e.target.closest('input, select, textarea, [role="slider"], [role="listbox"]'))) return;
    if (e.key === "Enter" && !onButton) return take(() => (phase === "hello" ? begin() : phase === "bye" ? close("done") : go(i + 1, 1)));
    if (e.key === "Tab" && card.current) {
      const f = [...card.current.querySelectorAll("button:not([disabled])")], k = f.indexOf(document.activeElement);
      return take(() => f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus());
    }
    if (phase !== "walk") return;
    if (e.key === "ArrowRight") take(() => go(i + 1, 1));
    if (e.key === "ArrowLeft") take(() => i && go(i - 1, -1));
  };
  useEffect(() => {
    const key = (e) => keys.current(e);
    let t = 0;
    const size = () => { light.current.resize(); clearTimeout(t); t = setTimeout(() => list.current && !over.current && now.current === "walk" && go(at.current, 1), 220); };
    window.addEventListener("keydown", key, true); window.addEventListener("resize", size);
    return () => { clearTimeout(t); window.removeEventListener("keydown", key, true); window.removeEventListener("resize", size); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const parts = useMemo(() => partsOf(steps || []), [steps]);
  const nudge = () => { if (!still) inner.current?.parentElement?.animate([{ transform: "none" }, { transform: "scale(1.012)" }, { transform: "none" }], { duration: 320, easing: "ease-out" }); };
  const name = nav.session.full_name || "";

  return createPortal(
    <div style={tourVars(T)} data-tour-desk="">
      <style>{deskCss}</style>
      <div ref={layer} className={`tl${up ? " up" : ""}${dim ? " on" : ""}`} aria-hidden="true">
        <div ref={veil} className="tl-veil" data-tour-veil="" />
        {(phase === "hello" || phase === "bye") && <div className="tl-pool" />}
        <div ref={guard} className="tl-guard" onMouseDown={nudge} />
        <div ref={halo} className="tl-halo" data-tour-light="" style={{ visibility: phase === "walk" ? "visible" : "hidden" }}>
          <div className="tl-foot" />
          <div className="tl-rim">
            <div className="tl-glow" />
            <div className="tl-pulse" data-pulse="" />
            <div className="tl-ring">{!still && <div className="tl-spark" data-spark="" />}</div>
          </div>
          <div className="tl-sheen"><i data-sheen="" /></div>
        </div>
      </div>
      {phase === "hello" && <Hello T={T} ref={card} name={name} parts={partsFor(manager)} manager={manager} from={from} still={still} onStart={begin} onClose={() => { if (from) onNo?.(); close("left"); }} />}
      {phase === "bye" && <Bye T={T} ref={card} name={name} questions={questionsFor(manager)} still={still} onAsk={ask} onDone={() => close("done")} />}
      {(phase === "walk" || phase === "gone") && spot && steps?.[i] && (
        <TourCard T={T} ref={card} inner={inner} step={steps[i]} i={i} n={steps.length} parts={parts} spot={spot} up={up} alone={alone}
          voice={speech.supported ? voice : null} speaking={speech.speakingId !== null} onVoice={flip}
          onNext={() => go(i + 1, 1)} onBack={() => go(i - 1, -1)} onPart={(k) => k !== i && go(k, k > i ? 1 : -1)} onClose={() => close("left")} />
      )}
    </div>, document.body);
}
