// Portfolio demo: the two large windows of the tour. Where to begin (the highlights, all of it, or one chapter; also opened from the
// card while the tour runs), and how it ends: what was seen, "Make it yours", the way on, and how to have a portal like this.
import React, { forwardRef, useLayoutEffect } from "react";
import { ArrowRight, ArrowUpRight, Building2, CalendarDays, ClipboardCheck, Gauge, History, Map, Palette, Play, Search, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import { AssistantAvatar } from "../../../src/AssistantAvatar.jsx";
import { DATA } from "../../../src/theme.js";
import { OWNER, OWNER_URL } from "../demoShell.jsx";
import { CHAPTERS, PARTS, highlightMinutes, totalMinutes } from "../tourChapters.js";

const ICONS = [Gauge, Search, Building2, CalendarDays, Sparkles, ClipboardCheck, History, Users, ShieldCheck, Palette];
const tones = (T) => { const t = [T.gold, T.blueBright, DATA.cyan, T.positive, DATA.violet]; return CHAPTERS.map((_, n) => { const c = t[n % t.length]; return T.mode === "light" ? T.textOf(c) : c; }); };
const about = (n) => (n < 2 ? "about a minute" : `about ${n} minutes`);

// Both open from the middle, a little from below.
const useArrive = (ref, still) => useLayoutEffect(() => {
  if (!still) ref.current?.animate([{ transform: "translate(-50%,-50%) translateY(26px) scale(.95)", opacity: 0 }, { transform: "translate(-50%,-50%)", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,.86,.2,1)" });
}, []);   // eslint-disable-line react-hooks/exhaustive-deps
const Face = ({ T, state }) => <div className="th-face"><AssistantAvatar T={T} size={150} boxScale={1.16} track={false} state={state} /></div>;

/** carry: the step an earlier visit stopped at, or null; now: the chapter that is running, or -1. */
export const Choice = forwardRef(function Choice({ T, still, carry, now = -1, on }, ref) {
  useArrive(ref, still);
  const c = tones(T);
  return (
    <section ref={ref} role="dialog" aria-label="Guided tour: where to begin" tabIndex={-1} className="th" style={{ "--w": "900px" }} data-tour-choice="">
      <Face T={T} state="hover" />
      <div className="th-box">
        <button type="button" className="th-x" data-tour-ctl="close" title={now < 0 ? "Close (Esc)" : "Back to the tour (Esc)"} aria-label="Close" onClick={on.close}><X size={20} /></button>
        <h2>{now < 0 ? "Shall I show you around?" : "Where to next?"}</h2>
        <p>{now < 0 ? "I walk ahead and carry the light. It plays by itself, and you can stop, skip or leave whenever you like." : "Every chapter stands on its own. Pick one, and I go on from there."}</p>
        {carry && <button type="button" className="way go on" data-tour-go="carry" onClick={on.carry}>
          <Play size={24} fill="currentColor" strokeWidth={0} /><strong>Carry on where you stopped</strong><small>{carry}</small><em><ArrowRight size={20} /></em></button>}
        <div className="two">
          <button type="button" className={`way${carry ? "" : " go"}`} data-tour-go="highlights" onClick={on.highlights}>
            <Sparkles size={26} /><strong>Highlights</strong><small>The best moments, one after the other</small><em>{about(highlightMinutes())}</em></button>
          <button type="button" className="way" data-tour-go="tour" onClick={on.full}>
            <Map size={26} /><strong>Full tour</strong><small>All {CHAPTERS.length} chapters, page by page</small><em>{about(totalMinutes())}</em></button>
        </div>
        <div className="or">Or start at a chapter</div>
        <div className="parts">
          {PARTS.map((p, n) => { const Icon = ICONS[n]; return (
            <button key={p.name} type="button" className="part" data-chapter={n} data-now={n === now ? "" : undefined} style={{ "--c": c[n] }} title={p.line} onClick={() => on.chapter(n)}>
              <span><Icon size={18} strokeWidth={2} /></span>{p.name}</button>); })}
        </div>
      </div>
    </section>
  );
});

/** seen: the chapters that were shown; name: the visitor's own organisation, or ""; look: the look the tour changed to, or null. */
export const Finish = forwardRef(function Finish({ T, still, full, seen, name, look, keep, on }, ref) {
  useArrive(ref, still);
  const c = tones(T);
  return (
    <section ref={ref} role="dialog" aria-label="Guided tour: the end" tabIndex={-1} className="th" style={{ "--w": "900px" }} data-tour-end="">
      <Face T={T} state="success" />
      <div className="th-box">
        <button type="button" className="th-x" data-tour-ctl="close" title="Close (Esc)" aria-label="Close" onClick={on.explore}><X size={20} /></button>
        <h2>{name ? `That is the portal, ${name}` : "And that is the portal"}</h2>
        <p>Everything you saw works. Press anything, change anything: it all stays in this browser.</p>
        <div className="seen">
          {seen.map((k, n) => { const Icon = ICONS[k]; return <div key={k} style={{ "--c": c[k], "--n": n }}><span><Icon size={20} strokeWidth={2} /></span><strong style={{ fontWeight: 560 }}>{CHAPTERS[k]}</strong></div>; })}
        </div>
        <div className="th-foot">
          <button type="button" className="tb go" data-tour-ctl="mine" onClick={on.mine}><Palette size={19} /> Make it yours</button>
          <button type="button" className="tb ln" data-tour-ctl="explore" onClick={on.explore}>Explore the portal</button>
          {!full && <button type="button" className="tb by" data-tour-ctl="full" onClick={on.full}>Full tour, {about(totalMinutes())}</button>}
        </div>
        {look && <button type="button" className="keep" role="switch" aria-checked={keep} data-tour-ctl="keep" onClick={on.keep}><i />Keep the {look} look</button>}
        <div className="hire" data-tour-cta="">
          <strong>Want this for your organisation?</strong>
          <span>{OWNER} designed and built it, and fits it to your stages, your words and the systems you have.</span>
          <a className="tb" href={OWNER_URL} target="_blank" rel="noopener noreferrer" data-tour-ctl="cta" onClick={on.hire}>Contact me on Upwork <ArrowUpRight size={18} /></a>
        </div>
      </div>
    </section>
  );
});
