// What the film lays over the portal while it plays: the light, the wipe over a page change, the caption bar with the assistant, and the
// shield that keeps stray clicks away from the portal. All of it lives in the stage's front host (stage.js), beside the portal, never inside it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { AssistantAvatar } from "../../AssistantAvatar.jsx";
import { everyFrame } from "./stage.js";
import { GOLD, INK, SANS, SERIF, Z } from "./look.js";

const FILM_CSS = `
.film-rider{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;transform-origin:0 0}
.film-lamp{position:absolute;left:0;top:0;contain:layout size style;
  box-shadow:inset 0 0 0 calc(1.7px/var(--k,1)) rgba(255,217,148,.96),inset 0 calc(2.2px/var(--k,1)) calc(1.5px/var(--k,1)) rgba(255,248,226,.55),
    0 0 calc(4px/var(--k,1)) rgba(255,196,96,.85),0 0 calc(18px/var(--k,1)) rgba(246,176,74,.42),0 calc(8px/var(--k,1)) calc(58px/var(--k,1)) rgba(226,150,52,.34)}
.film-lamp>i{opacity:0;position:absolute;left:calc(-75px/var(--k,1));top:calc(-1.6px/var(--k,1));width:calc(150px/var(--k,1));height:calc(3.2px/var(--k,1));border-radius:9px;background:linear-gradient(90deg,transparent,rgba(255,240,206,.9) 38%,#fff 50%,rgba(255,240,206,.9) 62%,transparent);will-change:transform,opacity}
.film-lamp>i::after{content:"";position:absolute;inset:calc(-11px/var(--k,1)) 8%;background:radial-gradient(closest-side,rgba(255,206,120,.55),transparent)}
.film-wipe{position:absolute;top:0;bottom:0;left:var(--page-l,0);right:0;overflow:clip}
.film-side{position:absolute;left:0;top:0;bottom:0;width:calc(var(--page-l,0px) + 1px);opacity:0;background:linear-gradient(180deg,#0D2038,#081528)}
.film-wipe>div{position:absolute;top:0;bottom:0;left:0;right:0;transform:translateX(calc(-100% - 160px));will-change:transform;background:
  radial-gradient(60% 90% at 50% 0%,rgba(38,92,160,.34),transparent 70%),linear-gradient(180deg,#0D2038,#081528)}
.film-wipe>div::before,.film-wipe>div::after{content:"";position:absolute;top:0;bottom:0;width:150px;left:-150px;background:linear-gradient(90deg,transparent,rgba(12,29,52,.75) 78%,#0B1B31),linear-gradient(90deg,transparent 62%,rgba(255,206,120,.55) 97%,rgba(255,246,220,.95))}
.film-wipe>div::after{left:auto;right:-150px;transform:scaleX(-1)}
.pmo-page{animation:none!important}
html[data-sim-calm] [data-ai-briefing]{display:none!important}
.film-cover{position:absolute;inset:0;overflow:clip}
.film-page{position:absolute;inset:0 0 var(--bar-b);display:flex;align-items:center;justify-content:center;gap:calc(var(--fs)*1.1);padding:0 5%;color:#fff}
.film-page>svg{flex:none;width:calc(var(--fs)*2.5);height:calc(var(--fs)*2.5);filter:drop-shadow(0 0 16px rgba(243,190,104,.45))}
.film-page>b{font:400 calc(var(--fs)*3.1)/1.08 ${SERIF};letter-spacing:-.012em;text-shadow:0 2px 26px rgba(3,10,26,.6)}
.film-page>i{position:absolute;left:50%;top:calc(50% + var(--fs)*2.7);width:calc(var(--fs)*9);height:1.5px;margin-left:calc(var(--fs)*-4.5);background:linear-gradient(90deg,transparent,#F0C27A 20% 80%,transparent);opacity:0;animation:filmWait 1.8s ease-in-out .7s infinite}
@keyframes filmWords{from{opacity:.4}}
@keyframes filmWait{0%,100%{opacity:0;transform:scaleX(.3)}50%{opacity:.95;transform:none}}
.film-press{position:absolute;opacity:0;box-shadow:inset 0 0 0 2px rgba(255,224,164,.95),0 0 10px rgba(255,196,96,.8),0 0 34px rgba(240,168,64,.5);background:rgba(255,206,120,.12)}
.film-bar{position:fixed;left:calc(var(--page-l,0px) + 24px);right:24px;bottom:var(--bar-gap);height:var(--bar-h);display:flex;align-items:center;gap:calc(var(--fs)*.7);padding:0 calc(var(--fs)*1.15) 0 calc(var(--fs)*.55);border-radius:calc(var(--fs)*.95);pointer-events:none;color:#fff;
  transition:transform .75s cubic-bezier(.4,0,.1,1),opacity .4s ease;isolation:isolate;
  background:linear-gradient(180deg,rgba(41,82,130,.93),rgba(17,41,74,.95) 34%,rgba(8,22,43,.97));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.42),inset 0 0 0 1px rgba(150,196,255,.17),inset 0 -22px 44px -18px rgba(74,152,255,.30),0 22px 60px rgba(0,0,0,.5),0 3px 12px rgba(0,0,0,.36)}
.film-bar::before{content:"";position:absolute;z-index:-1;left:3%;top:0;width:34%;height:56%;border-radius:inherit;background:radial-gradient(60% 100% at 50% 0%,rgba(190,222,255,.26),transparent);animation:filmSheen 17s ease-in-out infinite alternate}
@keyframes filmSheen{to{transform:translateX(180%)}}
.film-face{position:relative;flex:none;width:calc(var(--fs)*3.5);height:calc(var(--fs)*3.5);display:grid;place-items:center}
.film-face::before{content:"";position:absolute;inset:4%;border-radius:50%;background:radial-gradient(circle at 50% 34%,rgba(92,168,255,.42),rgba(28,74,132,.22) 52%,transparent 71%)}
.film-text{flex:1;min-width:0;display:grid;gap:calc(var(--fs)*.14)}
.film-top{display:flex;align-items:baseline;justify-content:space-between;gap:18px;font:600 calc(var(--fs)*.585)/1.3 ${SANS};white-space:nowrap}
.film-top>b{font-weight:700;color:#FFC876;overflow:hidden;text-overflow:ellipsis}
.film-data{color:rgba(226,238,255,.80);font-weight:500;overflow:hidden;text-overflow:ellipsis;transition:color .4s ease,text-shadow .4s ease}
.film-data[data-lit]{color:#FFE3AE;text-shadow:0 0 14px rgba(255,190,90,.75)}
.film-words{margin:0;font:600 calc(var(--fs)*var(--fit,1))/1.29 ${SANS};letter-spacing:-.012em;height:calc(var(--fs)*2.58);display:flex;align-items:center;text-wrap:balance}
.film-words span{color:rgba(214,230,252,.66);transition:color .16s linear}
.film-words span[data-on]{color:#fff}
.film-words span[data-now]{color:#FFDFA2}
.film-line{position:absolute;left:calc(var(--fs)*1.1);right:calc(var(--fs)*1.1);bottom:calc(var(--fs)*.2);height:3px;display:flex;gap:5px}
.film-line>i{height:100%;border-radius:3px;background:rgba(190,216,250,.20);overflow:hidden}
.film-line>i>u{display:block;height:100%;width:100%;border-radius:3px;transform-origin:0 50%;background:linear-gradient(90deg,#D98A2B,#FFD08A);transition:transform .25s linear}
.film-note{position:fixed;left:24px;right:24px;bottom:9px;text-align:center;font:500 calc(var(--fs)*.57)/1.3 ${SANS};color:rgba(220,234,255,.80);pointer-events:none}
@media (prefers-reduced-motion:reduce){.film-page>i,.film-bar::before{animation:none}.film-bar{transition:opacity .4s ease}}
`;

/** Two layers the camera carries along with the portal: the light, and the wipe that covers a page change. */
export function FilmLayers({ film }) {
  const dim = useRef(null), room = useRef(null), lamps = useRef(null), light = useRef(null), over = useRef(null), wipe = useRef(null), name = useRef(null), press = useRef(null), side = useRef(null);
  useLayoutEffect(() => {
    film.light.attach({ dim: dim.current, room: room.current, lamps: lamps.current }); film.nodes = { wipe: wipe.current, name: name.current, press: press.current, over: over.current, side: side.current };
    const off = [film.camera.add(light.current), film.camera.add(over.current)]; return () => { for (const f of off) f(); film.light.attach(null); film.nodes = {}; };
  }, [film]);
  return (
    <>
      <style>{FILM_CSS}</style>
      <div ref={over} data-sim-ui="wipe" data-ride="pane" aria-hidden="true" className="film-rider" style={{ zIndex: Z.spot + 1 }}>
        <div ref={side} className="film-side" /><div className="film-wipe"><div ref={wipe}><div className="film-cover"><div ref={name} className="film-page" /></div></div></div>
      </div>
      <div ref={light} data-sim-ui="light" aria-hidden="true" className="film-rider" style={{ zIndex: Z.spot }}>
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}><path ref={dim} fill="#040B18" fillRule="evenodd" style={{ opacity: 0 }} /><g ref={room} fill="#040B18" /></svg>
        <div ref={lamps} />
        <div ref={press} className="film-press" />
      </div>
    </>
  );
}

const bare = (t) => String(t).toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
/** For every word of the caption, the word of the spoken line it starts with ("14" starts at "fourteen", "PDD" at "P D D"). */
export function follow(caption, speech) {
  const said = String(speech || "").split(/\s+/).filter(Boolean).map(bare); let at = 0;
  return String(caption || "").split(/\s+/).filter(Boolean).map((w) => { const t = bare(w); let j = -1; for (let i = at; i < Math.min(said.length, at + 10); i++) if (said[i] === t) { j = i; break; } const from = j < 0 ? at : j; if (j >= 0) at = j + 1; return { w, from }; });
}

/** The run clock for what shows it. Only these small parts draw again with it, never the portal. */
export function useClock(clock, on) {
  const [t, set] = useState(() => clock.now()); useEffect(() => { set(clock.now()); if (!on) return undefined; const id = setInterval(() => set(clock.now()), 200); return () => clearInterval(id); }, [clock, on]); return t;
}
function Progress({ clock, on, limit, chapters }) {
  const t = useClock(clock, on), ends = chapters.map((c, i) => (chapters[i + 1] ? chapters[i + 1].start : Math.max(limit * 0.6, c.start + 8))), total = ends[ends.length - 1] || 1;
  return (
    <div className="film-line" aria-hidden="true">
      {chapters.map((c, i) => <i key={c.n} style={{ flexGrow: Math.max(0.04, (ends[i] - c.start) / total), flexBasis: 0 }}><u style={{ transform: `scaleX(${Math.max(0, Math.min(1, (t - c.start) / Math.max(1, ends[i] - c.start))).toFixed(3)})` }} /></i>)}
    </div>
  );
}

/** The caption bar: the assistant, the chapter, what is being said (each word lights up as it is spoken), how fresh the data is, and how far the film has come. */
export function CaptionBar({ state, film, view, director, clock, limit, chapters, badge }) {
  const on = state.phase === "running" && !!state.bar, words = useRef(null), said = useRef(-1), [fit, setFit] = useState(1), [px, setPx] = useState(72);
  const list = useMemo(() => follow(state.caption, director.line?.text), [state.caption, state.lineId]); // eslint-disable-line react-hooks/exhaustive-deps
  const wide = view.mode === "opening" && !view.coming;
  useLayoutEffect(() => { said.current = -1; setFit(1); }, [state.caption]);
  useLayoutEffect(() => { const n = words.current; if (n && fit > 0.74 && n.firstElementChild.offsetHeight > n.clientHeight + 2) setFit(fit - 0.07); }, [fit, state.caption, on]);
  useEffect(() => { const f = () => setPx(Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs")) * 3.3) || 72); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  useEffect(() => {
    if (!on) return undefined;
    return everyFrame(3, () => {
      const n = words.current?.firstElementChild; if (!n) return; const at = director.saying(); let k = -1; for (let i = 0; i < list.length && list[i].from <= at; i++) k = i; if (k === said.current) return; said.current = k;
      for (let i = 0; i < n.children.length; i++) { const c = n.children[i]; c.toggleAttribute("data-on", i <= k); c.toggleAttribute("data-now", i === k && at < Infinity); }
    });
  }, [on, list, director]);
  if (!on) return null;
  const move = wide ? "calc(var(--page-l) / -2)" : "0px", up = view.top ? "calc(-100vh + var(--bar-h) + 2 * var(--bar-gap))" : "0px";
  return (
    <div data-sim-ui="caption" className="film-bar" style={{ zIndex: Z.caption, transform: `translate(${move},${up})`, animation: "simDirFade .5s ease both" }}>
      <div className="film-face" aria-hidden="true"><AssistantAvatar size={px} boxScale={1} track={false} state={state.paused ? "idle" : state.speaking ? "speaking" : "answering"} /></div>
      <div className="film-text">
        <div className="film-top"><b>{state.paused ? `Paused · ${state.kicker}` : state.kicker}</b><span data-sim-ui="badge" role="note" className="film-data">{badge}</span></div>
        <p ref={words} aria-live="polite" className="film-words" style={{ "--fit": fit }}><span key={state.lineId} style={{ color: "inherit", animation: "filmWords .22s ease both" }}>{list.map(({ w }, i) => <span key={i}>{w}{i === list.length - 1 ? "" : /(\d|^a)$/i.test(w) ? "\u00a0" : " "}</span>)}</span></p>
      </div>
      <Progress clock={clock} on={!state.paused} limit={limit} chapters={chapters} />
    </div>
  );
}

/** On the start and closing screens the same line stands alone at the foot of the window. */
export function DataLine({ text }) { return <div data-sim-ui="badge" role="note" className="film-note" style={{ zIndex: Z.badge }}>{text}</div>; }

/** Swallows stray clicks on the portal while the film plays (the controls sit above it). onPress (optional)
 *  runs inside a click on it, e.g. to turn on a voice the browser refused. */
export function Shield({ on, onPress }) {
  if (!on) return null;
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  const click = (e) => { stop(e); if (onPress && e.isTrusted !== false) onPress(); };
  return <div data-sim-ui="shield" aria-hidden="true" onMouseDown={stop} onClick={click} onContextMenu={stop} onDoubleClick={stop} style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: Z.shield, cursor: onPress ? "pointer" : "default" }} />;
}

/** "Click anywhere for voice": shown while the browser refuses the voice; the chip itself is a button. */
export function VoiceChip({ on, onPress }) {
  if (!on) return null;
  return (
    <button type="button" data-sim-ui="voice-chip" className="sim-dir-btn" onClick={(e) => { e.stopPropagation(); onPress?.(); }}
      style={{ position: "fixed", left: "calc((100vw + var(--page-l, 0px)) / 2)", bottom: "calc(var(--bar-b) + 6px)", transform: "translateX(-50%)", zIndex: Z.dock, display: "inline-flex", alignItems: "center", gap: 9, height: 42, padding: "0 20px", borderRadius: 99,
        border: `1px solid ${GOLD}`, background: "rgba(12,32,58,.96)", color: INK, font: `600 15px ${SANS}`, cursor: "pointer", boxShadow: "0 14px 40px rgba(0,0,0,.45)", animation: "simDirFade .3s ease both" }}>
      <Volume2 size={17} /> Click anywhere for voice
    </button>
  );
}

/** The portal menu's width, as the opening card still reads it. */
export function useSidebarBox() { const [box] = useState(() => { const w = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--page-l")) || 244; return { left: 10, width: w - 20 }; }); return box; }
