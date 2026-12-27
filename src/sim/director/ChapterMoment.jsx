// A chapter's title moment (about a second): its number and name stand in the great arch, the portal stands beside it on the water while its next page loads.
//   <ChapterMoment view={film.state} chapters={meta.chapters} />   in stage().front; shown while view.moment is true.
// The empty [data-stage-slot] box is where the camera puts the portal; number and name come once it has stepped aside. Everything moves by CSS, so a busy page
// never makes it stutter.
import { useEffect, useState } from "react";
import { useArtCss } from "./artCss.js";
import { archPath } from "./artStill.js";
import { useSet } from "./artSet.js";
import { Z } from "./look.js";

/** Six small arches: the ones behind us are filled with light, the present one shines. */
export function Arcade({ now, of = 6, size = 22 }) {
  return (
    <svg aria-hidden="true" width={size * of} height={size * 1.35} viewBox={`0 0 ${of * 22} 30`} style={{ display: "block", overflow: "visible" }}>
      {Array.from({ length: of }, (_, i) => <path key={i} d={archPath(i * 22 + 11, 7, 1.2, 28)} fill={i + 1 < now ? "rgba(243,198,121,.34)" : i + 1 === now ? "#F6CD85" : "rgba(120,170,255,.07)"} stroke={i + 1 <= now ? "#F3C679" : "rgba(170,204,255,.55)"} strokeWidth="1.5" />)}
    </svg>
  );
}

export function ChapterMoment({ view, chapters }) {
  const [shown, setShown] = useState(null), c = view.moment ? chapters.find((x) => x.n === view.chapter) : null;
  useEffect(() => { if (c) { setShown(c); return undefined; } const t = setTimeout(() => setShown(null), 420); return () => clearTimeout(t); }, [c]);
  const now = c || shown; return now ? <Moment key={now.n} c={now} of={chapters.length} gone={!c} named={view.named} /> : null;
}

function Moment({ c, of, gone, named }) {
  useArtCss(); const at = useSet("chapter", { wait: 950 }), { arch, pane, u, floor } = at, long = c.title.length > 10;
  return (
    <div className="sa" data-sim-ui="chapter" style={{ zIndex: Z.caption - 2, pointerEvents: "none", "--u": u }}>
      <div data-stage-slot="1" style={{ position: "absolute", left: pane.x, top: pane.y, width: pane.w, height: pane.h }} />
      {(named || gone) && <div className="sa-out" data-gone={gone ? "" : undefined} style={{ position: "absolute", left: arch.x - arch.half, width: arch.half * 2, top: arch.tip, height: floor - arch.tip, transformOrigin: "50% 62%" }}>
        <div className="sa-serif sa-gold sa-up" style={{ position: "absolute", left: 0, right: 0, top: "20%", textAlign: "center", fontSize: arch.half * 0.92, lineHeight: 0.95, animationDuration: ".6s", animationDelay: "0s" }}>{c.n}</div>
        <h2 className="sa-serif sa-up" style={{ position: "absolute", left: "9%", right: "9%", top: "61%", textAlign: "center", fontSize: arch.half * (long ? 0.245 : 0.31), lineHeight: 1.06, textWrap: "balance", animationDuration: ".6s", animationDelay: ".08s" }}>{c.title}</h2>
        <div className="sa-in" style={{ position: "absolute", left: 0, right: 0, bottom: "7%", display: "grid", placeItems: "center", animationDelay: ".2s" }}><Arcade now={c.n} of={of} size={arch.half * 0.105} /></div>
      </div>}
    </div>
  );
}
