// The presenter's controls: a glass capsule above the caption bar that shows while the mouse moves, while paused and while its menu is open.
//   Previous · Pause/Resume · Next · Chapters · Voice (a shared copy) · Restart · Exit, and the clock ("1:12 / 4:00")
//   Keys (bound in SimRoot): Space / . pause, → / PageDown next, ← / PageUp previous, C chapters, Home restart, Esc exit.
import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, ListOrdered, RotateCcw, X, Volume2, VolumeX } from "lucide-react";
import { SANS, SERIF, Z } from "./look.js";
import { fmtClock } from "./clock.js";
import { LIMIT } from "./engine.js";
import { useClock } from "./Overlay.jsx";

const GLASS = "linear-gradient(180deg,rgba(44,86,136,.96),rgba(18,43,77,.97) 40%,rgba(9,24,46,.98))", RIM = "inset 0 1px 0 rgba(255,255,255,.42),inset 0 0 0 1px rgba(150,196,255,.18),0 22px 60px rgba(0,0,0,.5),0 3px 12px rgba(0,0,0,.36)";
const CSS = `
.sim-dock{position:fixed;right:24px;bottom:calc(var(--bar-b,16px) - 2px);display:flex;align-items:center;gap:6px;height:58px;padding:0 10px;border-radius:29px;color:#fff;font-family:${SANS};background:${GLASS};box-shadow:${RIM};transition:opacity .3s ease,transform .45s cubic-bezier(.16,1,.3,1)}
.sim-dock[data-off]{opacity:0;transform:translateY(14px) scale(.98);pointer-events:none}
.sim-dock>i{width:1px;height:26px;margin:0 5px;background:rgba(170,206,255,.22)}
.sim-key{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;min-width:42px;padding:0 10px;border:0;border-radius:21px;background:transparent;color:#fff;font:600 15px ${SANS};cursor:pointer;white-space:nowrap;transition:background .15s ease,box-shadow .15s ease,transform .15s ease,filter .15s ease}
.sim-key:hover,.sim-key[data-on]{background:rgba(150,196,255,.17);box-shadow:inset 0 0 0 1px rgba(170,206,255,.30)}
.sim-key:active{transform:scale(.95)}
.sim-key:focus-visible{outline:2.5px solid #FFE2A8;outline-offset:2px}
.sim-key[data-gold]{color:#241503;background:linear-gradient(180deg,#FFE9BC,#F6C673 45%,#E59E3E);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 6px 20px rgba(232,150,44,.42)}
.sim-key[data-gold]:hover{filter:brightness(1.07)}
.sim-pop{color:#fff;font-family:${SANS};background:${GLASS};box-shadow:${RIM};animation:simDirIn .25s ease both}
.sim-chap{display:flex;align-items:center;gap:14px;width:100%;height:46px;padding:0 16px 0 12px;border:0;border-radius:14px;background:transparent;color:#fff;font:600 16px ${SANS};text-align:left;cursor:pointer;transition:background .15s ease}
.sim-chap:hover,.sim-chap[data-on]{background:rgba(150,196,255,.16)}
.sim-chap:focus-visible{outline:2.5px solid #FFE2A8;outline-offset:-2px}
.sim-chap>b{width:26px;text-align:center;font:400 22px/1 ${SERIF};color:#FFCE84}
.sim-chap>span{flex:1}
.sim-chap>em{font:500 14px ${SANS};font-variant-numeric:tabular-nums;color:rgba(222,236,255,.78)}
`;

function Key({ label, title, onClick, children, on, gold }) {
  return <button type="button" className="sim-key" aria-label={label} title={title || label} data-on={on ? "" : undefined} data-gold={gold ? "" : undefined} onClick={(e) => { e.currentTarget.blur(); onClick?.(); }}>{children}</button>;
}

/** The six chapters to choose from. */
export function ChapterList({ chapters, current, onPick }) {
  return (
    <div role="menu" style={{ display: "grid", gap: 2 }}>
      {chapters.map((c) => <button key={c.n} type="button" role="menuitem" className="sim-chap" data-on={c.n === current ? "" : undefined} onClick={() => onPick(c.n)}><b>{c.n}</b><span>{c.title}</span><em>{fmtClock(c.start)}</em></button>)}
    </div>
  );
}

export function ConfirmExit({ onCancel, onExit }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div data-sim-ui="confirm" role="dialog" aria-modal="true" aria-label="Exit the simulation" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: Z.modal, display: "grid", placeItems: "center", background: "rgba(3,9,20,.62)", animation: "simDirFade .2s ease both" }}>
      <style>{CSS}</style>
      <div className="sim-pop" style={{ width: 460, maxWidth: "calc(100vw - 32px)", padding: "30px 30px 24px", boxSizing: "border-box", borderRadius: 24 }}>
        <div style={{ fontFamily: SERIF, fontSize: 32, lineHeight: 1.1 }}>Exit the simulation?</div>
        <div style={{ margin: "12px 0 26px", fontSize: 16.5, lineHeight: 1.5, color: "rgba(226,238,255,.86)" }}>This tab closes and its copy of the portal data is cleared. The portal stays open in its own tab.</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="sim-key" data-on="" onClick={onExit} style={{ padding: "0 22px" }}>Exit</button>
          {/* Focus starts here: an accidental Esc followed by Space or Enter never ends the run. */}
          <button ref={ref} type="button" className="sim-key" data-gold="" data-sim-keep="" onClick={onCancel} style={{ padding: "0 22px" }}>Keep presenting</button>
        </div>
      </div>
    </div>
  );
}

/** voice (optional): { on, toggle }, the voice switch of a shared copy (it takes effect from the next line). */
export function Dock({ state, clock, chapters, menu, setMenu, onPrev, onPause, onNext, onChapter, onRestart, onExit, note, voice = null }) {
  const [awake, setAwake] = useState(false), on = state.phase === "running", t = useClock(clock, on && !state.paused);
  useEffect(() => {
    setAwake(false); if (!on) return undefined; let t = 0; const from = performance.now();
    // Real pointer movement only: not the director's own hover events, not the press on Start, not the page moving under a resting pointer.
    const wake = (e) => { if (e.isTrusted === false || performance.now() - from < 1500 || (e.type === "mousemove" && Math.abs(e.movementX) + Math.abs(e.movementY) < 3)) return; setAwake(true); clearTimeout(t); t = setTimeout(() => setAwake(false), 2600); };
    window.addEventListener("mousemove", wake, { passive: true }); window.addEventListener("pointerdown", wake, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener("mousemove", wake); window.removeEventListener("pointerdown", wake); };
  }, [on]);
  if (!on) return null;
  const visible = awake || state.paused || menu, said = { padding: "9px 16px", borderRadius: 18, fontSize: 14.5, fontWeight: 600, color: "#FFDCA2", whiteSpace: "nowrap" };
  return (
    <div data-sim-ui="dock" className="sim-dock" data-off={visible ? undefined : ""} style={{ zIndex: Z.dock }}>
      <style>{CSS}</style>
      {menu && <div className="sim-pop" style={{ position: "absolute", right: 0, bottom: 70, width: 330, padding: 10, boxSizing: "border-box", borderRadius: 22 }}><ChapterList chapters={chapters} current={state.chapter} onPick={(n) => { setMenu(false); onChapter(n); }} /></div>}
      {note && !menu && <div data-sim-ui="presenter-note" className="sim-pop" style={{ position: "absolute", right: 0, bottom: 68, ...said }}>{note}</div>}
      <Key label="Previous scene" title="Previous scene (←)" onClick={onPrev}><SkipBack size={19} /></Key>
      <Key gold label={state.paused ? "Resume" : "Pause"} title={state.paused ? "Resume (Space)" : "Pause (Space)"} onClick={onPause}>{state.paused ? <Play size={19} /> : <Pause size={19} />}</Key>
      <Key label="Next scene" title="Next scene (→)" onClick={onNext}><SkipForward size={19} /></Key>
      <i />
      <Key label="Chapters" title="Chapters (C)" onClick={() => setMenu(!menu)} on={menu}><ListOrdered size={19} /> Chapters</Key>
      {voice && (
        <Key label={voice.on ? "Voice off" : "Voice on"} title={voice.on ? "Voice on (click for captions only)" : "Captions only (click for voice)"} onClick={voice.toggle} on={voice.on}>{voice.on ? <Volume2 size={19} /> : <VolumeX size={19} />}</Key>
      )}
      <Key label="Restart" title="Restart (Home)" onClick={onRestart}><RotateCcw size={18} /></Key>
      <Key label="Exit" title="Exit (Esc)" onClick={onExit}><X size={20} /></Key>
      <i />
      <div data-sim-ui="clock" style={{ padding: "0 10px 0 4px", fontSize: 17, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: state.paused ? "#FFCE84" : "#fff", whiteSpace: "nowrap" }}>{fmtClock(t)} <span style={{ color: "rgba(222,236,255,.74)", fontWeight: 500 }}>/ {fmtClock(LIMIT)}</span></div>
    </div>
  );
}
