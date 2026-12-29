// Portfolio demo: the tour on a phone. It is the portal's own (src/tour/PhoneTour.jsx: cards that follow the finger under living
// pictures) with the demo's words (phoneCards.js), a light stand-in for its still pictures and two ways on at the end; the build
// puts these in (rules/tour.mjs). It shows no page of the portal, so there is nothing to keep, to reload or to put back.
import React, { useRef } from "react";
import { createPortal } from "react-dom";
import Cards from "../../../src/tour/PhoneTour.jsx";
import { OWNER_URL } from "../demoShell.jsx";
import { track } from "../demoAnalytics.js";
import { cardsFor } from "./phoneCards.js";

const CSS = `
.ptour{z-index:2147483000}
.ptour .pt-talk{flex:1;height:56px;border-radius:28px;display:inline-flex;align-items:center;justify-content:center;background:var(--glass);color:var(--text);box-shadow:inset 0 0 0 1.5px var(--line);font:650 16px/1 var(--body);text-decoration:none;white-space:nowrap;animation:ptIn .4s ease both}
.ptour .pt-talk + .pt-next{flex:0 0 138px}
.ptour .pt-talk:active{transform:scale(.965)}
.ptour .pt-talk:focus-visible{outline:3px solid var(--worm);outline-offset:3px}
@media (max-width:374px){.ptour .pt-talk{font-size:15px}.ptour .pt-talk + .pt-next{flex-basis:124px}}
@media (max-height:700px) and (orientation:portrait){.ptour .pt-talk{height:52px}}
@media (orientation:landscape){.ptour .pt-talk{height:50px}}`;

/** The two ways on, on the last card; the way into the portal stands where "Next" stood, so a finger that taps on goes nowhere else. */
export const Talk = () => <a className="pt-talk" href={OWNER_URL} target="_blank" rel="noopener noreferrer" data-tour-cta="" onClick={() => track("cta_click", { where: "tour_end" })}>Talk to me on Upwork</a>;

export default function PhoneTour({ T, role, out }) {
  const at = useRef({ opened: false, i: 0, seen: new Set() }), cards = useRef(null);
  cards.current = cards.current || cardsFor();
  const step = (i, n, id) => {
    const s = at.current, c = cards.current[i];
    s.i = i;
    window.__DEMO__.tour = { mode: "phone", id, i, n, busy: false, skipped: [], playing: false, steps: () => cards.current.map((x) => x.id) };
    if (!s.opened) { s.opened = true; track("tour_open", { role, mode: "phone", resume: 1 }); }
    if (!s.seen.has(i)) { s.seen.add(i); track("tour_step_view", { chapter: c.chapter + 1, step: i + 1, title: [].concat(c.title).join(" "), mode: "phone" }); }
    if (i === n - 1 && !s.done) { s.done = true; track("tour_complete", { steps: n, mode: "phone" }); }
  };
  const gone = (what) => {
    const s = at.current;
    if (what === "left" && !s.done) track("tour_exit", { chapter: cards.current[s.i].chapter + 1, step: s.i + 1, mode: "phone" });
    window.__DEMO__.tour = null;
    out.gone(what);
  };
  return <>
    {createPortal(<style>{CSS}</style>, document.head)}
    <Cards T={T} role="guest" name="" has={{}} onStep={step} onFinish={() => gone("explore")} onClose={() => gone("left")} />
  </>;
}
