// Portfolio demo: the assistant speaking. Its card has two shapes, tall beside a narrow thing and wide above or below a broad one
// (walk.js decides which, and where it sits). Three things to read, in this order: what this is, what it does, and what it would mean
// for the reader's own organisation. The bars at the foot show how far the tour has come, and fill while it plays by itself.
import React, { forwardRef, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LayoutGrid, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { AssistantAvatar } from "../../../src/AssistantAvatar.jsx";
import { CHAPTERS } from "../tourChapters.js";

// The last three words stay together: no line of the card is a single word.
const Words = ({ text, from = 0 }) => text.replace(/ (\S+) (\S+)$/, "\u00a0$1\u00a0$2").split(" ").map((w, n) => <span key={n}>{n > 0 && " "}<i style={{ "--n": n + from }}>{w}</i></span>);
const count = (s) => s.split(" ").length;

/** bars: [{ key, to, name, p }] (p: how full, 0 to 1); fill: a ref to the bar that is filling; on: what the buttons do. */
export const Card = forwardRef(function Card({ T, inner, fill, step, say, i, n, bars, now, spot, up, alone, playing, voice, speaking, first, on }, ref) {
  const wide = spot.key === "wide";
  // The box glides to the size of the new words; the assistant stands outside the part that is clipped.
  const [h, setH] = useState(null), [shown, setShown] = useState(false);
  useLayoutEffect(() => { setH(inner.current?.offsetHeight || null); }, [step.id, say, wide, alone, first, inner]);
  useLayoutEffect(() => { const f = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(f); }, []);
  const last = i === n - 1;
  return (
    <section ref={ref} role="dialog" aria-label="Guided tour" aria-describedby="demo-tour-say" tabIndex={-1} data-tour-card="" data-step={step.id} data-side={spot.side}
      className={`tc${shown ? " on" : ""}${up ? ` ${up === "top" ? "top" : "up"}` : ""}${alone ? " alone" : ""}`} style={{ transform: `translate3d(${Math.round(spot.x)}px,${Math.round(spot.y)}px,0)` }}>
      <div className="tc-face" style={{ visibility: alone ? "hidden" : undefined }}><AssistantAvatar T={T} size={100} boxScale={1.12} track={false} state={speaking ? "speaking" : "idle"} /></div>
      <div className={`tc-box${wide ? " w" : ""}`} style={{ width: spot.w, height: h || undefined }}>
        <div ref={inner} className={`tc-in${wide ? " wide" : ""}`}>
          <div className="tc-top">
            {speaking && <span className="tc-wave" aria-hidden="true"><i /><i /><i /><i /></span>}
            {voice !== null && <button type="button" className="tc-ic" data-tour-ctl="voice" aria-pressed={voice} title={voice ? "Stop reading aloud" : "Read aloud"} aria-label={voice ? "Stop reading aloud" : "Read aloud"} onClick={on.voice}>
              {voice ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>}
            <button type="button" className="tc-ic" data-tour-ctl="contents" title="All chapters" aria-label="All chapters" onClick={on.contents}><LayoutGrid size={18} /></button>
            <button type="button" className="tc-ic" data-tour-ctl="exit" title="Leave the tour (Esc)" aria-label="Leave the tour" onClick={on.leave}><X size={19} /></button>
          </div>
          <div key={step.id} className="tc-say" aria-hidden="true">
            <h3 className="tc-h"><span><Words text={say.title} /></span></h3>
            <p className="tc-p"><Words text={say.body} /></p>
            <p className="ty"><b>For you</b><Words text={say.you} from={count(say.body)} /></p>
            {first && <p className="hint">It plays by itself. <kbd>Space</kbd> stops it, <kbd>←</kbd> <kbd>→</kbd> move it.</p>}
          </div>
          <div id="demo-tour-say" aria-live="polite" className="tc-sr">{say.title}. {say.body} For you: {say.you}</div>
          <div className="tc-way">
            <div className="tc-where"><b>{CHAPTERS[step.chapter]}</b><span>{i + 1} of {n}</span></div>
            <div className="tc-bars" role="group" aria-label="Go to">
              {bars.map((b, k) => (
                <button key={b.key} type="button" title={b.name} aria-label={b.name} aria-current={k === now ? "step" : undefined} onClick={() => on.jump(b.to)}>
                  <span><i ref={k === now ? fill : undefined} style={{ "--p": b.p }} /></span></button>))}
            </div>
          </div>
          <div className="tc-foot">
            <button type="button" className="tb by" data-tour-ctl="back" disabled={i === 0} title="Back (left arrow)" aria-label="Previous step" onClick={on.back}><ArrowLeft size={16} /> Back</button>
            <span style={{ flex: 1 }} />
            <button type="button" className="tb sq" data-tour-ctl="play" aria-pressed={playing} title={playing ? "Pause (space)" : "Play (space)"} aria-label={playing ? "Pause" : "Play"} onClick={on.play}>
              {playing ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} />}</button>
            <button type="button" className="tb go" data-tour-ctl="next" title="Next (right arrow)" aria-label={last ? "Finish the tour" : "Next step"} onClick={on.next}>{last ? "Finish" : "Next"} <ArrowRight size={16} strokeWidth={2.4} /></button>
          </div>
        </div>
      </div>
    </section>
  );
});
