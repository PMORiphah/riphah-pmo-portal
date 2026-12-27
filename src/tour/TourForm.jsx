// Two small living pictures inside the assistant's card: what a manager fills in when the PMO asks (Updates), and when it asks for
// the status of an earlier project. Drawn, not the real form: opening the real one would mark messages as read.

import { inkOn, rgb } from "./phone/look.js";

const LINES = [["Air conditioners", "Arrived", 0], ["Office chairs", "Ordered", 1], ["Printer", "Not yet", 2]];

export function TourForm({ kind, T }) {
  const tone = { Arrived: T.positive, Ordered: T.blueBright, "Not yet": T.neutral, "On track": T.positive };
  const chip = (w, d, on = true) => <span key={w} className="tf-chip" data-w={w} style={{ "--c": tone[w], "--ink": inkOn(rgb(tone[w])), "--d": `${d}s`, ...(on ? null : { animation: "none" }) }}>{w}</span>;
  if (kind === "status") return (
    <div className="tf" aria-hidden="true">
      <div className="tf-row"><em style={{ flex: "none" }}>% completed</em><span className="tf-bar"><i /></span></div>
      <div className="tf-row"><em>Justification: what is done, what is left</em><span className="tf-send">Send status</span></div>
    </div>
  );
  return (
    <div className="tf" aria-hidden="true">
      {LINES.map(([name, state, n]) => <div key={name} className="tf-row"><em>{name}</em>{chip(state, 0.4 + n * 0.55)}</div>)}
      <div className="tf-row">{chip("On track", 2.3)}<span className="tf-bar"><i /></span><span className="tf-send">Send update</span></div>
    </div>
  );
}
