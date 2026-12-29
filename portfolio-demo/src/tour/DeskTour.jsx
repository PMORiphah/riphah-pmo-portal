// Portfolio demo: the guided tour on a computer. It plays by itself: each step stays as long as it takes to read it and to watch what
// happens, then the light goes on. The visitor can stop it, step back and forth, open the chapters, have it read aloud, or leave;
// using the page stops it too. walk.js moves the light and the card, acts.js works on the page, tourChapters.js holds the words.
// A step as another person, or in another look, reloads the page: the tour's place is kept (state.js), and it goes on from there.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { activeTheme, themeList } from "../../../src/themeBoot.js";
import { useSpeech } from "../../../src/speech.js";
import { makeGaze } from "../../../src/tour/gaze.js";
import { tourVars } from "../../../src/tour/deskCss.js";
import { CHAPTERS, STEPS, stepSeconds } from "../tourChapters.js";
import { loadBrand } from "../demoBrand.js";
import { track } from "../demoAnalytics.js";
import { sayStep, stepsFor, tourFacts, whoIs } from "./facts.js";
import { lower, raise } from "./curtain.js";
import { makeWalk } from "./walk.js";
import { Card } from "./Card.jsx";
import { Choice, Finish } from "./Talk.jsx";
import { css } from "./css.js";

const NEXT_LOOK = ["signal", "nero", "hashiya", "meridian"];      // the look the tour changes to: the first that is not in use
const wordsIn = (s) => `${s.title} ${s.body} ${s.you}`.split(/\s+/).length;

/** begin: { mode, id, playing, voice, resumed, fresh } or { ask: true, carry } for the choice first; small: the window has become a
    phone's; out: { save(state), goAs(role), asRole(role), lookChanged(), end(what, keep, more), gone(what) }, see demoTour.jsx. */
export default function DeskTour({ T, role, begin, small, out }) {
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const facts = useMemo(tourFacts, []);
  const [phase, setPhase] = useState(begin.ask ? "choice" : "walk");       // choice | walk | bye | gone
  const [mode, setMode] = useState(begin.mode || "highlights"), modeNow = useRef(mode);
  const list = useRef(null); list.current ||= stepsFor(mode, facts, begin.skipped);
  const [steps, setSteps] = useState(list.current);
  const [i, setI] = useState(-1), at = useRef(-1);
  const [spot, setSpot] = useState(null), [up, setUp] = useState(false), [alone, setAlone] = useState(false), [dim, setDim] = useState(!!begin.resumed && !begin.fresh);
  const [playing, setPlaying] = useState(begin.playing ?? !still), run = useRef(playing);
  const [voice, setVoice] = useState(!!begin.voice), aloud = useRef(voice);
  const [keep, setKeep] = useState(false);
  const speech = useSpeech(), talk = useRef(speech); talk.current = speech;
  const layer = useRef(null), veil = useRef(null), guard = useRef(null), halo = useRef(null), card = useRef(null), inner = useRef(null), fill = useRef(null);
  const walk = useRef(null), gaze = useRef(null), clock = useRef(null), due = useRef(false), over = useRef(false), seen = useRef(new Set(begin.seen || [])), mine = useRef(false), turn = useRef(null), lost = useRef(begin.skipped || []), hinted = useRef(!!begin.resumed);
  const now = useRef(phase); now.current = phase;

  const step = steps[i] || null, brief = mode === "highlights";
  const say = useMemo(() => (step ? sayStep(step, facts) : null), [step, facts]);

  // ── How far it has come: a bar for each step in the highlights, one for each chapter in the full tour ──
  const bars = useMemo(() => {
    if (brief) return steps.map((s, k) => ({ key: s.id, to: k, name: `${k + 1}. ${sayStep(s, facts).title}`, from: k, all: 1 }));
    const out1 = [];
    steps.forEach((s, k) => { const b = out1.at(-1); if (b?.key === s.chapter) b.all++; else out1.push({ key: s.chapter, to: k, name: CHAPTERS[s.chapter], from: k, all: 1 }); });
    return out1;
  }, [steps, brief, facts]);
  const barsNow = useRef(bars); barsNow.current = bars;
  const barOf = (k) => barsNow.current.findIndex((b) => k >= b.from && k < b.from + b.all);

  // ── The clock ────────────────────────────────────────────────────────
  const halt = () => { clock.current?.cancel(); clock.current = null; due.current = false; turn.current = null; };
  const spoken = async () => { for (let n = 0; n < 60 && aloud.current && talk.current.speakingId !== null; n++) await new Promise((r) => setTimeout(r, 200)); };
  const land = (k, busy) => {
    const s = list.current[k], b = barsNow.current[barOf(k)], el = fill.current, a = (k - b.from) / b.all, words = sayStep(s, facts);
    if (!el) return;
    const secs = aloud.current ? Math.max(stepSeconds(s, facts), wordsIn(words) / 2.45 + 1.2) : stepSeconds(s, facts);
    const anim = clock.current = el.animate([{ transform: `scaleX(${a})` }, { transform: `scaleX(${a + 1 / b.all})` }], { duration: secs * 1000, fill: "both" });
    if (!run.current || document.hidden) anim.pause();
    Object.assign(window.__DEMO__.tour, { id: s.id, i: k, n: list.current.length, landed: performance.now(), busy: true });
    busy.then(() => { if (clock.current === anim) window.__DEMO__.tour.busy = false; });
    Promise.all([anim.finished, busy]).then(spoken).then(() => { if (clock.current !== anim) return; if (run.current) go(k + 1, 1); else due.current = true; }).catch(() => {});
  };
  const play = (v, quiet) => {
    if (run.current === v) return;
    run.current = v; setPlaying(v); if (!quiet) keepPlace();
    if (v) { if (due.current) return go(at.current + 1, 1); clock.current?.play(); if (aloud.current) read(at.current); } else { clock.current?.pause(); speech.stop(); }
  };

  // ── Going on ─────────────────────────────────────────────────────────
  const keepPlace = (more = {}) => {
    const s = list.current[at.current];
    if (s && !over.current) out.save({ mode: modeNow.current, id: s.id, idx: STEPS.indexOf(s), playing: run.current, voice: aloud.current, seen: [...seen.current], ...more });
  };
  const go = (k, d) => { halt(); if (phase !== "walk" && now.current !== "walk") setPhase("walk"); walk.current.go(k, d); };
  const read = (k) => {
    if (!aloud.current || !talk.current.supported) return;
    const w = sayStep(list.current[k], facts);
    talk.current.stop(); setTimeout(() => { if (at.current === k && aloud.current && run.current) talk.current.speak(`tour-${list.current[k].id}`, `${w.title}. ${w.body} For you: ${w.you}`); }, 260);
  };
  const use = (m) => { modeNow.current = m; setMode(m); list.current = stepsFor(m, facts, lost.current); setSteps(list.current); };
  const began = (m, id, resume) => { track("tour_open", { role, mode: m, resume: resume ? STEPS.findIndex((s) => s.id === id) + 1 : 1 }); };
  /** From the choice (or straight away) into the tour. */
  const enter = async (m, id) => {
    use(m); at.current = -1; setI(-1);
    const c = card.current, fromChoice = now.current !== "walk";
    if (c && !still && fromChoice) await c.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.95 }], { duration: 210, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    const w = 740, s = { x: innerWidth / 2 - w / 2, y: innerHeight - 232, w, h: 214, key: "wide", side: "below" };
    walk.current.from(s); setSpot(s); now.current = "walk"; setPhase("walk");
    const k = Math.max(0, list.current.findIndex((x) => x.id === id));
    setI(k);
    requestAnimationFrame(() => {
      // On its first appearance the assistant comes out of its corner, and the card opens with it.
      const n = card.current;
      if (n && !still && !begin.resumed) {
        const { x, y } = walk.current.corner(), q = 0.14;
        if (fromChoice) n.animate([{ translate: "0 40px", scale: 0.94 }, { translate: "0 0", scale: 1 }], { duration: 460, easing: "cubic-bezier(.2,.86,.2,1)" });
        else n.animate([{ translate: `${x - s.x - w / 2 + s.x * (1 - q)}px ${y - s.y - s.h / 2 + s.y * (1 - q)}px`, scale: q }, { translate: "0 0", scale: 1 }], { duration: 720, easing: "cubic-bezier(.3,.8,.2,1)" });
      }
      go(k, 1);
    });
  };
  const contents = async () => {
    if (now.current !== "walk") return;
    halt(); speech.stop();
    now.current = "choice";
    await walk.current.rest();
    if (!over.current) setPhase("choice");
  };
  const finish = async () => {
    halt(); speech.stop();
    now.current = "bye";
    track("tour_complete", { steps: list.current.length, mode: modeNow.current });
    out.save({ done: true });
    await walk.current.rest();
    if (!over.current) setPhase("bye");
  };
  const close = async (what, keepLook) => {
    if (over.current) return;
    over.current = true; halt(); speech.stop();
    const s = list.current[at.current];
    if (what === "left" && s) track("tour_exit", { chapter: s.chapter + 1, step: STEPS.indexOf(s) + 1, mode: modeNow.current });
    if (out.end(what, keepLook, { T, facts })) return;               // the page comes back as it was: nothing more to draw here
    setDim(false); walk.current.leave();
    // The card flies home into the assistant's corner. `m`: where its own transform has already put it.
    const c = card.current, { x, y } = walk.current.corner();
    if (c && !still) {
      const r = c.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(c).transform), q = 0.12;
      c.animate([{ translate: "0 0", scale: 1, opacity: 1 }, { translate: `${x - r.left - r.width / 2 + m.e * (1 - q)}px ${y - r.top - r.height / 2 + m.f * (1 - q)}px`, scale: q, opacity: 0 }], { duration: 430, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    }
    setPhase("gone");
    setTimeout(() => out.gone(what), still ? 60 : 450);
  };

  // ── Another person, another look ─────────────────────────────────────
  const swap = async (k) => {
    const s = list.current[k], r = s.role || "pmo";
    halt(); speech.stop(); at.current = k; keepPlace();
    over.current = true;
    await raise({ ...whoIs(r, facts, T), T });
    out.goAs(r);
  };

  // ── Life of the tour ─────────────────────────────────────────────────
  useEffect(() => {
    document.body.classList.add("pmo-touring");
    document.body.style.setProperty("--pmo-tour-page", T.page);
    window.__DEMO__.tour = { mode, id: null, i: -1, n: list.current.length, busy: true, skipped: lost.current, get playing() { return run.current; }, play, steps: () => list.current.map((s) => s.id), go: (id) => { const k = list.current.findIndex((s) => s.id === id); if (k >= 0) go(k, 1); } };
    walk.current = makeWalk({ dom: { layer, veil, guard, halo, card, inner }, steps: () => list.current, facts, role, still, gaze: () => gaze.current, on: {
      get mode() { return modeNow.current; },
      step: (k) => {
        const s = list.current[k];
        halt(); at.current = k; setI(k); seen.current.add(s.chapter);
        window.__DEMO__.tour.id = null;
        keepPlace(); read(k);
        track("tour_step_view", { chapter: s.chapter + 1, step: STEPS.indexOf(s) + 1, title: sayStep(s, facts).title, mode: modeNow.current });
      },
      seat: (s) => { lower(); setSpot(s); }, up: setUp, dim: setDim, alone: setAlone, land,
      lost: (s) => { lost.current = [...lost.current, s.id]; window.__DEMO__.tour.skipped = lost.current; keepPlace({ skipped: lost.current }); console.info("tour: nothing to show for", s.id); list.current = list.current.filter((x) => x !== s); setSteps(list.current); },
      role: swap, end: finish, panel: (v) => { mine.current = v; },
      nextLook: () => NEXT_LOOK.find((k) => k !== activeTheme()),
      // Resolves when the look may be changed: after so many seconds of playing, or when Next is pressed. A stopped tour changes nothing.
      turn: (ms) => new Promise((ok) => {
        turn.current = ok;
        (async () => { for (let past = 0; past < ms && turn.current === ok; await new Promise((r) => setTimeout(r, 100))) if (run.current && !document.hidden) past += 100; ok(); })();
      }),
      // The look is pressed: the page comes back in it, already as the person of the next step.
      look: (press, key) => {
        const k = at.current + 1, next = list.current[k];
        halt(); speech.stop(); at.current = k; keepPlace({ fresh: true, look: key }); over.current = true;
        out.asRole(next?.role || "pmo"); press();
      },
    } });
    window.__DEMO__.nav?.onRunning?.(true);
    walk.current.away();
    const f = requestAnimationFrame(() => { if (!begin.fresh) setDim(true); if (begin.ask) return; if (!begin.resumed) began(begin.mode, begin.id); enter(begin.mode, begin.id); });
    return () => {
      cancelAnimationFrame(f); over.current = true; halt(); talk.current.stop();
      document.body.classList.remove("pmo-touring");
      walk.current.end(); gaze.current?.end(); lower();
      window.__DEMO__.nav?.onRunning?.(false); window.__DEMO__.tour = null;
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // The assistant's eyes belong to whichever card is up.
  useEffect(() => {
    gaze.current = card.current ? makeGaze(card.current.querySelector(".av-root"), still) : null;
    card.current?.focus({ preventScroll: true });
    return () => gaze.current?.end();
  }, [phase, !!spot]);   // eslint-disable-line react-hooks/exhaustive-deps

  // A window made too narrow for this tour ends it.
  useEffect(() => { if (small) close("left"); }, [small]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Using the page, or the demo's own bar, stops the clock; so does a tab that nobody looks at.
  useEffect(() => {
    const press = (e) => { if (e.isTrusted && now.current === "walk" && !card.current?.contains(e.target)) play(false); };
    const hide = () => { if (document.hidden) clock.current?.pause(); else if (run.current) clock.current?.play(); };
    document.addEventListener("pointerdown", press, true); document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("pointerdown", press, true); document.removeEventListener("visibilitychange", hide); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const flip = () => { const v = !voice; aloud.current = v; setVoice(v); keepPlace(); if (v) { if (!run.current) play(true); read(at.current); } else speech.stop(); };
  const back = () => at.current > 0 && go(at.current - 1, -1), next = () => { const f = turn.current; if (!f) return go(at.current + 1, 1); turn.current = null; f(); };
  const jump = (k) => { if (k === at.current) return; track("tour_jump", { chapter: list.current[k].chapter + 1, mode: modeNow.current }); go(k, k > at.current ? 1 : -1); };
  const chapter = (n) => { const s = STEPS.find((x) => x.chapter === n); if (at.current < 0) began("tour", s.id); track("tour_jump", { chapter: n + 1, mode: "tour" }); enter("tour", s.id); };
  const choice = {
    carry: () => { began(begin.carry.mode, begin.carry.id, true); enter(begin.carry.mode, begin.carry.id); },
    highlights: () => { began("highlights"); enter("highlights"); }, full: () => { began("tour"); enter("tour"); }, chapter,
    close: () => (at.current < 0 ? close("not now") : enter(modeNow.current, list.current[at.current].id)),
  };

  // Keys: Enter and right go on, left goes back, space stops and starts, Escape closes. Taken before the page sees them.
  const keys = useRef(null);
  keys.current = (e) => {
    if (phase === "gone" || e.altKey || e.ctrlKey || e.metaKey) return;
    // The visitor opened the demo's own panel or a menu of its bar over the tour: the keys are theirs.
    if (!mine.current && document.querySelector("[data-customise], .dm-menu, .dm-modal")) return;
    const inside = card.current?.contains(e.target), button = inside && e.target.closest("button, a");
    const take = (f) => { e.preventDefault(); e.stopPropagation(); f(); };
    if (e.key === "Escape") return take(() => (phase === "choice" ? choice.close() : phase === "bye" ? close("explore", keep) : close("left")));
    if (e.key === "Tab" && card.current) {
      const f = [...card.current.querySelectorAll("button:not([disabled]), a[href]")], k = f.indexOf(document.activeElement);
      return take(() => f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus());
    }
    if (phase !== "walk") return;
    if (!inside && e.target !== document.body && e.target.closest?.('input, select, textarea, [role="slider"], [role="listbox"]') && e.isTrusted && !mine.current) return;
    if (e.key === "Enter" && !button) take(next);
    if (e.key === " " && !(button && e.target.matches(":focus-visible") && !e.target.matches('[data-tour-ctl="next"]'))) take(() => play(!run.current));
    if (e.key === "ArrowRight") take(next);
    if (e.key === "ArrowLeft") take(back);
  };
  useEffect(() => {
    const key = (e) => keys.current(e);
    let t = 0;
    const size = () => { walk.current.resize(); clearTimeout(t); t = setTimeout(() => !over.current && now.current === "walk" && at.current >= 0 && go(at.current, 1), 220); };
    window.addEventListener("keydown", key, true); window.addEventListener("resize", size);
    return () => { clearTimeout(t); window.removeEventListener("keydown", key, true); window.removeEventListener("resize", size); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const nudge = () => { if (!still) inner.current?.parentElement?.animate([{ transform: "none" }, { transform: "scale(1.012)" }, { transform: "none" }], { duration: 320, easing: "ease-out" }); };
  const isNow = barOf(i), first = i === 0 && !hinted.current;
  const lookName = out.lookChanged() ? themeList().find((t) => t.key === activeTheme())?.name || "Original" : null;

  return (
    <div style={tourVars(T)} className="dt" data-tour-desk="">
      <style>{css}</style>
      <div ref={layer} className={`tl${up ? ` ${up === "top" ? "top" : "up"}` : ""}${dim ? " on" : ""}${begin.resumed && !begin.fresh && i <= 0 ? " now" : ""}`} aria-hidden="true">
        <div ref={veil} className="tl-veil" data-tour-veil="" />
        {(phase === "choice" || phase === "bye") && <div className="tl-pool" />}
        <div className="tl-block"><div ref={guard} className="tl-guard" onMouseDown={nudge} /></div>
        <div ref={halo} className="tl-halo dt-spot" data-tour-light="" style={{ visibility: phase === "walk" ? "visible" : "hidden" }}>
          <div className="tl-foot" />
          <div className="tl-rim">
            <div className="tl-glow" />
            <div className="tl-pulse" data-pulse="" />
            <div className="tl-ring">{!still && <div className="tl-spark" data-spark="" />}</div>
          </div>
          <div className="tl-sheen"><i data-sheen="" /></div>
        </div>
      </div>
      {phase === "choice" && <Choice T={T} ref={card} still={still} carry={at.current < 0 ? begin.carry?.title : null} now={step ? step.chapter : -1} on={choice} />}
      {phase === "bye" && <Finish T={T} ref={card} still={still} full={!brief} seen={[...seen.current].sort((a, b) => a - b)} name={loadBrand().name?.trim() || ""} look={lookName} keep={keep}
        on={{ mine: () => close("mine", true), explore: () => close("explore", keep), full: () => { began("tour"); enter("tour"); }, keep: () => setKeep(!keep), hire: () => track("cta_click", { where: "tour_end" }) }} />}
      {(phase === "walk" || phase === "gone") && spot && step && (
        <Card T={T} ref={card} inner={inner} fill={fill} step={step} say={say} i={i} n={steps.length} spot={spot} up={up} alone={alone} first={first}
          bars={bars.map((b, k) => ({ ...b, p: k < isNow ? 1 : k > isNow ? 0 : (i - b.from) / b.all }))} now={isNow}
          playing={playing} voice={speech.supported ? voice : null} speaking={speech.speakingId !== null}
          on={{ next, back, jump, contents, play: () => play(!run.current), voice: flip, leave: () => close("left") }} />
      )}
    </div>
  );
}
