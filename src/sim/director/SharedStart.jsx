// The start screen of a copy the PMO shared with guests: the PMO's title page with less on it. Once every rule holds and the tab is in view, the run starts by
// itself after five seconds (onStart({ auto: true })); the ring on the button counts them. Start now is a click, so the browser lets the voice speak.
// The countdown only runs while the tab is visible. No presenter notes, Test voice or Refresh here.
//   data: { asOfText, untilText, steps: [{ key, label, status, detail }], startable, startReason, startReasonTone, probing } · voice: { available, loading, on, setOn }
import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { useArtCss } from "./artCss.js";
import { progress, useSet, useSetOff } from "./artSet.js";
import { Dome, Tick, far } from "./BeginScreen.jsx";
import { Crest } from "./Crest.jsx";
import { Z } from "./look.js";
import { fmtClock } from "./clock.js";
import { LIMIT } from "./engine.js";

/** Seconds of countdown before a ready run starts by itself. */
export const COUNTDOWN = 5;

function useVisible() {
  const read = () => typeof document === "undefined" || document.visibilityState === "visible", [visible, setVisible] = useState(read);
  useEffect(() => { const on = () => setVisible(read()); document.addEventListener("visibilitychange", on); return () => document.removeEventListener("visibilitychange", on); }, []);
  return visible;
}

export function SharedStart({ leaving, again, data: d, voice: v, onStart, onExit }) {
  useArtCss(); useSetOff(leaving); const at = useSet("start"), { u } = at, ready = !!d.startable || leaving, visible = useVisible(), [cancelled, setCancelled] = useState(false), [left, setLeft] = useState(null), start = useRef(null), onStartRef = useRef(onStart); onStartRef.current = onStart;
  const reh = d.steps.find((s) => s.key === "rehearsal"), share = far(reh);
  useEffect(() => { progress(share); }, [share]);
  useEffect(() => { if (ready) start.current?.focus({ preventScroll: true }); }, [ready]);
  // Only while ready, in view, not cancelled and not already leaving; any change starts it again.
  const counting = ready && visible && !cancelled && !leaving && !d.probing;
  useEffect(() => {
    if (!counting) { setLeft(null); return undefined; }
    const t0 = performance.now(); let fired = false; setLeft(COUNTDOWN);
    const id = setInterval(() => {
      const l = COUNTDOWN - Math.floor((performance.now() - t0) / 1000); if (l > 0) { setLeft(l); return; }
      clearInterval(id); if (fired || document.visibilityState !== "visible") return; fired = true; setLeft(0); onStartRef.current({ auto: true });
    }, 200);
    return () => clearInterval(id);
  }, [counting]);
  const bad = !ready && d.startReasonTone === "bad", on = left != null && left > 0, status = d.probing ? "Starting…" : ready && on ? `Starting in ${left} s` : ready && cancelled ? "Press Start now when you are ready." : ready && !visible ? "Starts when this tab is in view." : ready ? "Ready." : d.startReason;
  return (
    <div className="sa" data-sim-ui="begin" data-sim-shared="" onKeyDown={(e) => e.stopPropagation()} style={{ zIndex: Z.veil, "--u": u, opacity: leaving ? 0 : 1, transition: "opacity .24s ease-out", animation: again && !leaving ? "saIn .4s ease-out .85s backwards" : undefined, pointerEvents: leaving ? "none" : "auto" }}>
      <div data-stage-slot="1" className="sa-pane" data-veil={ready ? undefined : ""} style={{ position: "absolute", left: at.pane.x, top: at.pane.y, width: at.pane.w, height: at.pane.h }} />
      <Dome at={at} share={share} ready={ready} text={reh?.detail} />

      <main className="sa-main" style={{ bottom: at.h - at.floor }}>
        <div className="sa-brand sa-up"><Crest whole height={50 * u} />Riphah International University</div>
        <h1 className="sa-serif sa-up" style={{ animationDelay: ".08s", marginTop: 26 * u }}>PMO Portal <span className="sa-gold">Simulation</span></h1>
        <p className="sa-when sa-up" data-sim-ui="as-of" style={{ animationDelay: ".2s" }}>Shared by the PMO · portal data as of <b>{d.asOfText} PKT</b></p>
        <p className="sa-what sa-up" style={{ animationDelay: ".26s" }}>The assistant presents the portal on this data, read-only, in under {fmtClock(LIMIT)}. Nothing is changed or sent.{d.photosText && <> {d.photosText}</>}{d.untilText && <> Shared until {d.untilText} PKT.</>}</p>
        <div className="sa-go sa-up" style={{ animationDelay: ".34s", marginTop: 40 * u }}>
          <button ref={start} type="button" className="sa-start" data-sim-start="" disabled={!ready || !!d.probing} onClick={() => onStart({ auto: false })}>
            {!ready && <i style={{ transform: `scaleX(${share})` }} />}
            <svg width={34 * u} height={34 * u} viewBox="0 0 34 34" aria-hidden="true" style={{ margin: `0 0 0 ${-8 * u}px` }}>
              {on && <><circle cx="17" cy="17" r="14.5" fill="none" stroke="rgba(70,40,6,.22)" strokeWidth="3" /><circle cx="17" cy="17" r="14.5" fill="none" stroke="#3A2206" strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray="1" transform="rotate(-90 17 17)" style={{ animation: `saCount ${COUNTDOWN}s linear both` }} /></>}
              <path d="M13.2 10.4v13.2c0 .9 1 1.4 1.7.9l9-6.6c.6-.4.6-1.3 0-1.8l-9-6.6c-.7-.5-1.7 0-1.7.9z" fill="currentColor" />
            </svg>
            Start now
          </button>
          {on && <button type="button" className="sa-glass" data-sim-cancel="" onClick={() => setCancelled(true)}>Cancel</button>}
          <span className="sa-say" role={bad ? "alert" : "status"} aria-live="polite" data-tone={bad ? "bad" : undefined} data-sim-countdown={left == null ? "" : String(left)} style={on ? { color: "#FFDFA2", fontWeight: 600 } : undefined}>{status}</span>
        </div>
      </main>

      <footer className="sa-desk sa-up" style={{ bottom: at.foot + 6, animationDelay: ".5s" }}>
        <div className="sa-checks" role="list" data-sim-ui="steps"><span className="sa-ticks">{d.steps.map((s) => <span role="listitem" key={s.key} data-sim-step={s.status} title={s.detail || undefined}><Tick status={s.status} />{s.label}{s.status === "fail" && s.detail ? ` · ${s.detail}` : ""}</span>)}</span></div>
        <div className="sa-row">
          {v.available ? <><span className="sa-say" style={{ marginRight: 6 }}>Captions are always shown.</span><button type="button" role="switch" aria-checked={v.on} className="sa-glass" data-sim-voice="" onClick={() => v.setOn(!v.on)}><span className="sa-knob" />{v.on ? "Voice on" : "Voice off · captions only"}</button></>
            : <span role="note" className="sa-say">{v.loading ? "Looking for an on-device voice…" : <>No on-device English voice on this computer: the presentation shows <b>captions only</b>.</>}</span>}
          <button type="button" className="sa-glass" data-sim-close="" onClick={onExit}><X size={16} /> Close</button>
        </div>
      </footer>
    </div>
  );
}
