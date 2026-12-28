// The film's opening title: the great arch of the crest burns at the centre of the hall, and inside it, like a book's cover, stand the crest, the title and the
// day of the data, while the assistant says its first line (the caption bar shows the words). When the director folds it away (presenter "dock") the title
// lifts off, the camera flies through the arch and the real dashboard comes forward out of the light.
import { useEffect, useState } from "react";
import { useArtCss } from "./artCss.js";
import { through, useSet } from "./artSet.js";
import { Crest } from "./Crest.jsx";
import { Z } from "./look.js";

export function PresenterCard({ state, view, hhmm, fyLabel, asOfText = null }) {
  const running = state.phase === "running", on = running && state.presenter === "card", [here, setHere] = useState(on);
  useEffect(() => { if (on) setHere(true); else if (view.mode !== "opening") setHere(false); }, [on, view.mode]);
  useEffect(() => { if (here && view.coming) through(view.coming, 200); }, [view.coming]); // eslint-disable-line react-hooks/exhaustive-deps
  return on || (here && running && view.mode === "opening") ? <Title gone={!on} paused={state.paused} fyLabel={fyLabel}>{asOfText ? "Shared" : "Live"} portal data as of {asOfText || hhmm} PKT</Title> : null;
}

function Title({ gone, paused, fyLabel, children }) {
  useArtCss(); const { arch, floor, u } = useSet("opening"), k = arch.half / 245, wait = (s) => ({ animationDelay: `${s}s` });
  return (
    <div className="sa" data-sim-ui="presenter" style={{ zIndex: Z.caption - 2, pointerEvents: "none", "--u": u }}>
      <div className="sa-out" data-gone={gone ? "" : undefined} style={{ position: "absolute", left: arch.x - arch.half, width: arch.half * 2, top: arch.tip, height: floor - arch.tip, display: "grid", justifyItems: "center", alignContent: "start", paddingTop: 124 * k, boxSizing: "border-box", transformOrigin: "50% 55%" }}>
        <div className="sa-up" style={wait(0.75)}><Crest height={158 * k} /></div>
        <h1 className="sa-serif" style={{ marginTop: 26 * k, textAlign: "center", textShadow: "0 2px 30px rgba(3,10,26,.7)" }}>
          <span className="sa-gold sa-up" style={{ display: "block", fontSize: 40 * k, ...wait(0.95) }}>Riphah</span>
          <span className="sa-up" style={{ display: "block", marginTop: 4 * k, fontSize: 77 * k, whiteSpace: "nowrap", ...wait(1.05) }}>PMO Portal</span>
        </h1>
        <div className="sa-line" style={{ width: 300 * k, marginTop: 22 * k, ...wait(1.25) }} />
        <p className="sa-up" style={{ marginTop: 18 * k, fontSize: 23 * k, fontWeight: 600, ...wait(1.4) }}>{fyLabel ? `${fyLabel} capital projects` : "Capital projects"}</p>
        <p className="sa-up" style={{ marginTop: 6 * k, fontSize: 18.5 * k, color: "var(--soft)", ...wait(1.5) }}>{paused ? "Paused" : children}</p>
      </div>
    </div>
  );
}
