// Portfolio demo: the guided tour's front door. It knows where a tour can start (the start screen, the demo's bar, the portal's own
// "Take the tour"), which one fits this window (tour/DeskTour.jsx on a computer, tour/PhoneTour.jsx on a phone), how it goes on after
// a step that reloads the page (another person, another look), and what is put back when it ends. main.jsx makes one of these.
import React, { useEffect, useReducer, useState } from "react";
import { createRoot } from "react-dom/client";
import { activeTheme, chooseTheme } from "../../src/themeBoot.js";
import DeskTour from "./tour/DeskTour.jsx";
import PhoneTour from "./tour/PhoneTour.jsx";
import { sayStep, stepsFor, tourFacts, whoIs } from "./tour/facts.js";
import { keysNow, lookNow, putKeys, putLook, readTour, setAfter, takeAfter, writeTour } from "./tour/state.js";
import { hold, raise } from "./tour/curtain.js";
import { STEPS } from "./tourChapters.js";
import { track } from "./demoAnalytics.js";

export { readTour, writeTour };
const COMPACT = 1024;                               // below this the portal is its phone version, and the tour is the set of cards
const small = () => innerWidth < COMPACT;
hold();                                             // a reload between two people stays covered from the first moment

/** Who the page is opened as. The tour begins in the office's own view and comes back to the visitor's; the cards need no other view. */
export const roleFor = (mode, role) => (mode === "explore" || small() ? role : "pmo");

// The colours of the look in use, as the portal draws it: they change when the visitor turns the Original from dark to light.
const colours = { now: null, told: new Set() };
const watchColours = () => {
  const first = window.__DEMO__.T;
  Object.defineProperty(window.__DEMO__, "T", { configurable: true, get: () => colours.now, set: (t) => { if (!t || t === colours.now) return; colours.now = t; queueMicrotask(() => colours.told.forEach((f) => f())); } });
  if (first) window.__DEMO__.T = first;
};

function Door(props) {
  const [, again] = useReducer((n) => n + 1, 0), [phone] = useState(small), [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const size = () => setNarrow(small() !== phone);
    colours.told.add(again); addEventListener("resize", size); again();
    return () => { colours.told.delete(again); removeEventListener("resize", size); };
  }, [phone]);
  const T = colours.now;
  if (!T) return null;
  return phone ? <PhoneTour T={T} {...props} moved={narrow} /> : <DeskTour T={T} {...props} small={narrow} />;
}

/** role: who this page was opened as; chosen: who the visitor chose to be; mode: how the start screen was left ("" when it was not shown);
    switchRole(role): opens the page as somebody else; setRole(role): remembers it for the next load; keepView(): the next load opens
    this page again; customise(): opens "Make it yours". */
export function guidedTour({ role, chosen = role, mode, switchRole, setRole, keepView, customise }) {
  const el = document.body.appendChild(Object.assign(document.createElement("div"), { id: "demo-tour" })), root = createRoot(el);
  let on = false, due = mode === "highlights" || mode === "tour", home = null;

  const shut = () => { on = false; root.render(null); };
  const lookChanged = () => { const s = readTour(); return !!s?.look && activeTheme() === s.look; };       // … and it is still the one the tour chose
  const out = {
    save: (more) => writeTour({ ...readTour(), active: true, done: false, returnRole: home.role, returnLook: home.look, returnKeys: home.keys, ...more }),
    goAs: (r) => switchRole(r),
    asRole: (r) => setRole(r),
    lookChanged,
    /** The tour is over. Puts everything back; true when the page is on its way out for that. */
    end(what, keep, { T, facts } = {}) {
      const was = readTour(), back = !keep && lookChanged(), person = home.role !== role;
      if (!was?.active && !person && !back) return false;                // only the first window was open
      const finished = !!was?.done;
      if (home.keys) putKeys(home.keys);
      writeTour({ mode: was?.mode, id: was?.id, idx: was?.idx, done: finished, active: false });
      if (what === "mine" && person) setAfter({ customise: true });
      if (back) putLook(home.look);
      if (person) { keepView(); raise({ ...whoIs(home.role, facts, T, true), T }).then(() => switchRole(home.role)); return true; }
      if (back) { keepView(); chooseTheme(home.look["pmo-theme"] || null); return true; }
      return false;
    },
    gone(what) { shut(); if (what === "mine") customise(); },
  };
  const open = (begin) => { on = true; due = false; root.render(<Door key={Date.now()} role={role} begin={begin} home={home} out={out} />); };

  return {
    /** From a button: a window to choose from. "highlights", "tour" (or "full") begin at once, and so does { mode, id } at that step. */
    start(from) {
      if (on) return;
      const f = tourFacts(), was = readTour(), direct = from?.mode ? from : from === "highlights" ? { mode: from } : from === "tour" || from === "full" ? { mode: "tour" } : null;
      const s = !direct && was && !was.done && !was.active && was.id ? stepsFor(was.mode, f).find((x) => x.id === was.id) : null;
      home = { role: chosen, look: lookNow(), keys: keysNow() }; chosen = role;
      writeTour(was && { ...was, look: null });
      open(direct || { ask: true, carry: s && s !== STEPS[0] ? { mode: was.mode, id: s.id, title: sayStep(s, f).title } : null });
    },
    /** A tour is running, or about to: the portal's own notices wait. */
    running: () => on || due || !!readTour()?.active,
    /** The visitor chose another role in the bar: the tour is over, and what it changed goes back. */
    forget() {
      const s = readTour();
      if (!s?.active) return;
      const at = STEPS[s.idx];
      if (at) track("tour_exit", { chapter: at.chapter + 1, step: s.idx + 1, mode: s.mode });
      putKeys(s.returnKeys);
      if (lookChanged()) putLook(s.returnLook);
      writeTour({ mode: s.mode, id: s.id, idx: s.idx, done: false, active: false });
    },
    /** Once the portal is there: goes on after a reload, begins what the start screen asked for, or opens what was promised. */
    arrive(ready) {
      watchColours();
      const s = readTour(), after = takeAfter();
      if (s?.active) {
        home = { role: s.returnRole || role, look: s.returnLook || lookNow(), keys: s.returnKeys };
        const id = s.id || STEPS[s.idx]?.id || STEPS[0].id, begin = { ...s, mode: s.mode || "tour", id, playing: s.playing !== false, resumed: true };
        ready(() => { writeTour({ ...readTour(), fresh: false }); open(begin); });
      } else if (due) { const m = mode; ready(() => setTimeout(() => this.start(m), 500)); }
      else if (after?.customise) ready(() => setTimeout(customise, 300));
      return !!s?.active;
    },
  };
}
