import { forwardRef, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import { AssistantAvatar } from "../AssistantAvatar.jsx";
import { TourForm } from "./TourForm.jsx";

/* The assistant speaking: its card in the guided tour. It stands half out of the card's top edge, its words arrive one after the
   other, and the row at the foot shows how far the tour has come. On the last step it has flown to its own corner (`alone`). DeskTour decides where the card sits and which of its two shapes
   it takes: tall beside a narrow thing, wide above or below a broad one. */

export const FORMS = [{ key: "tall", w: 436 }, { key: "wide", w: 700 }], OVER = 50;

// The last three words stay together: no line of the card is a single word.
const Words = ({ text }) => text.replace(/ (\S+) (\S+)$/, "\u00a0$1\u00a0$2").split(" ").map((w, n) => <span key={n}>{n > 0 && " "}<i style={{ "--n": n }}>{w}</i></span>);

export const TourCard = forwardRef(function TourCard({ T, inner, step, i, n, parts, spot, up, alone, voice, speaking, onVoice, onNext, onBack, onPart, onClose }, ref) {
  const wide = spot.key === "wide";
  // The box glides to the size of the new words; the assistant stands outside the part that is clipped.
  const [h, setH] = useState(null);
  useLayoutEffect(() => { setH(inner.current?.offsetHeight || null); }, [i, n, wide, alone, inner]);
  const [on, setOn] = useState(false);
  useLayoutEffect(() => { const f = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(f); }, []);
  const last = i === n - 1;
  return (
    <section ref={ref} role="dialog" aria-label="Portal tour" aria-describedby="pmo-tour-say" tabIndex={-1} data-tour-card="" data-step={step.id} data-side={spot.side}
      className={`tc${on ? " on" : ""}${up ? " up" : ""}${alone ? " alone" : ""}`} style={{ transform: `translate3d(${Math.round(spot.x)}px,${Math.round(spot.y)}px,0)` }}>
      <div className="tc-face" style={{ visibility: alone ? "hidden" : undefined }}><AssistantAvatar T={T} size={100} boxScale={1.12} track={false} state={speaking ? "speaking" : "idle"} /></div>
      <div className={`tc-box${wide ? " w" : ""}`} style={{ width: spot.w, height: h || undefined }}>
        <div ref={inner} className={`tc-in${wide ? " wide" : ""}`}>
          <div className="tc-top">
            <span className="tc-part">{step.section}</span>
            <span className="tc-of">{i + 1} of {n}</span>
            {speaking && <span className="tc-wave" aria-hidden="true"><i /><i /><i /><i /></span>}
            <span style={{ flex: 1 }} />
            {voice !== null && <button type="button" className="tc-ic" aria-pressed={voice} title={voice ? "Stop reading aloud" : "Read aloud"} aria-label={voice ? "Stop reading aloud" : "Read aloud"} onClick={onVoice}>
              {voice ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>}
            <button type="button" className="tc-ic" title="Leave the tour (Esc)" aria-label="Leave the tour" onClick={onClose}><X size={18} /></button>
          </div>
          <div key={step.id} className="tc-say" aria-hidden="true">
            <h2 className="tc-h"><span><Words text={step.title} /></span></h2>
            <p className="tc-p"><Words text={step.body} /></p>
            {step.form && <TourForm kind={step.form} T={T} />}
          </div>
          <div id="pmo-tour-say" aria-live="polite" className="tc-sr">{step.title}. {step.body}</div>
          <div className="tc-parts" role="group" aria-label="Parts of the tour">
            {parts.map((p) => {
              const now = i >= p.from && i <= p.to, all = p.to - p.from + 1;
              return <button key={p.from} type="button" data-now={now ? "" : undefined} aria-current={now ? "step" : undefined} onClick={() => onPart(p.from)}>
                {p.name}<b style={{ "--p": i > p.to ? 100 : now ? Math.round((i - p.from + 1) / all * 100) : 0 }} /></button>;
            })}
          </div>
          <div className="tc-foot">
            <button type="button" className="tb by" disabled={i === 0} title="Back (left arrow)" aria-label="Previous tour step" onClick={onBack}><ArrowLeft size={16} /> Back</button>
            <button type="button" className="tb go" title={last ? undefined : "Next (right arrow)"} aria-label={last ? "Finish tour" : "Next tour step"} onClick={onNext}>{last ? "Finish" : "Next"} <ArrowRight size={16} strokeWidth={2.4} /></button>
          </div>
        </div>
      </div>
    </section>
  );
});
