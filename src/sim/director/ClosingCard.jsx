// The end of the film: the portal has gone back into the dark, the crest and the last line stand over the water, and the six chapters stand on it as arches of
// glass filled with light; one opens that chapter again. Restart, Refresh data (not for a shared copy) and Exit below, the run report folded for the presenter.
// Focus is on the screen itself, not on a button: Space or Enter alone never restarts (that would show the start screen's notes to the audience).
import { useEffect, useRef, useState } from "react";
import { ChevronDown, RefreshCw, RotateCcw, X } from "lucide-react";
import { useArtCss } from "./artCss.js";
import { touch, useSet } from "./artSet.js";
import { Crest } from "./Crest.jsx";
import { Z } from "./look.js";
import { fmtClock } from "./clock.js";
import { LIMIT, CUT_AT } from "./engine.js";

export function ClosingCard({ caption, chapters, report, notice, refreshing, onChapter, onRestart, onRefresh, onExit }) {
  useArtCss(); const at = useSet("closing"), { u, floor, windows } = at, card = useRef(null), [open, setOpen] = useState(false);
  useEffect(() => { card.current?.focus({ preventScroll: true }); }, []);
  // "From proposal to board report, one shared record. Thank you." The thanks are the title, the rest stands under it.
  const text = (caption || "Thank you.").trim(), thanks = /(^|\s)(Thank you\.?)$/.exec(text), rest = thanks ? text.slice(0, thanks.index).trim() : text, end = windows[0].tip - 22 * u;
  return (
    <div ref={card} tabIndex={-1} className="sa" data-sim-ui="closing" style={{ zIndex: Z.veil, outline: "none", "--u": u }}>
      <div className="sa-end" style={{ height: end }}>
        <div className="sa-up" style={{ animationDelay: ".25s" }}><Crest whole height={126 * u} /></div>
        <h1 className="sa-serif sa-up" style={{ marginTop: 16 * u, animationDelay: ".4s" }}>{thanks ? "Thank you" : rest}</h1>
        {thanks && rest && <p className="sa-up" style={{ marginTop: 14 * u, fontSize: Math.max(16, 24 * u), fontWeight: 500, animationDelay: ".55s" }}>{rest}</p>}
      </div>

      <nav aria-label="See a chapter again">
        {chapters.slice(0, 6).map((c, i) => { const w = windows[i], h = floor - w.tip; return (
          <button key={c.n} type="button" className="sa-door" aria-label={`Chapter ${c.n}, ${c.title}: see it again`} onClick={() => onChapter(c.n)} onPointerEnter={() => touch(i, true)} onPointerLeave={() => touch(i, false)} onFocus={() => touch(i, true)} onBlur={() => touch(i, false)}
            style={{ left: w.x - w.half, top: w.tip, width: w.half * 2, height: h }}>
            <span className="sa-serif sa-gold sa-up" style={{ top: "29%", fontSize: 46 * u, animationDelay: `${0.7 + i * 0.09}s` }}>{c.n}</span>
            <span className="sa-up" style={{ top: "57%", fontSize: Math.max(14, 19.5 * u), fontWeight: 650, lineHeight: 1.16, textShadow: "0 1px 10px rgba(3,10,26,.9)", animationDelay: `${0.76 + i * 0.09}s` }}>{c.title}</span>
          </button>); })}
      </nav>

      <div className="sa-row sa-up" style={{ position: "absolute", left: 0, right: 0, top: floor + (at.h - at.foot - floor) * 0.42, justifyContent: "center", animationDelay: "1.2s" }}>
        <button type="button" className="sa-glass" onClick={onRestart}><RotateCcw size={16} /> Restart</button>
        {onRefresh && (<button type="button" className="sa-glass" data-sim-refresh="" onClick={onRefresh} disabled={refreshing}><RefreshCw size={16} className={refreshing ? "sa-spin" : undefined} />{refreshing ? "Reading the portal again…" : "Refresh data"}</button>)}
        <button type="button" className="sa-glass" onClick={onExit}><X size={16} /> Exit</button>
        {report && <button type="button" className="sa-glass" aria-expanded={open} onClick={() => setOpen((o) => !o)}>Run report<ChevronDown size={16} style={{ transform: open ? "none" : "rotate(180deg)", transition: "transform .2s ease" }} /></button>}
      </div>
      {notice && <p role="alert" data-sim-ui="closing-notice" className="sa-up" style={{ position: "absolute", left: "15%", right: "15%", textAlign: "center", bottom: at.foot + 4, fontSize: Math.max(13.5, 15.5 * u), color: "#FFC9D2" }}>{notice}</p>}
      {open && <Report report={report} at={at} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Report({ report, at, onClose }) {
  const total = report.total ?? report.cut, short = report.governor.filter((g) => g.short).map((g) => g.n), failed = report.scenes.flatMap((s) => (s.figureChecks || []).filter((f) => !f.ok).map((f) => `${f.line} ${f.slot}`));
  return (
    <aside className="sa-sheet sa-report" data-sim-ui="run-report" aria-label="Run report" style={{ top: 30 * at.u, bottom: at.h - at.floor + 16 * at.u }}>
      <header><h2 className="sa-serif">Run report · {total != null ? `${fmtClock(total)} of ${fmtClock(LIMIT)}` : "not finished"}</h2><button type="button" className="sa-glass" style={{ padding: 0, width: 40, justifyContent: "center" }} aria-label="Close the run report" onClick={onClose}><X size={18} /></button></header>
      <div>
        <p>{report.cut != null && `Cut at ${fmtClock(CUT_AT)}. `}{report.ok === false && "Over the limit or with errors. "}Voice: {report.voice || "captions only"} · short lines: {short.length ? short.join(", ") : "none"} · pauses: {report.pauses}{report.jumps.length ? ` · jumps: ${report.jumps.map((j) => j.to).join(", ")}` : ""}{failed.length ? ` · figures not seen: ${failed.join(", ")}` : ""}</p>
        <table>
          <thead><tr>{["Scene", "Start", "End", "Took", "Rate", "Waits and notes"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{report.scenes.map((s, i) => <tr key={i}><td>{s.n}{s.short ? " (short)" : ""}{s.skipped ? " (left out)" : ""}</td>{["start", "end", "dur"].map((k) => <td key={k}>{s[k] != null ? s[k].toFixed(1) : ""}</td>)}<td>{s.rate ? `${s.rate}×` : ""}</td><td>{[...(s.waits || []).filter((w) => w[1] >= 300).map((w) => `${w[0]} ${w[1]} ms`), ...(s.notes || [])].join(" · ")}</td></tr>)}</tbody>
        </table>
      </div>
    </aside>
  );
}
