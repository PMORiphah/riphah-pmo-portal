import { forwardRef, useLayoutEffect } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { DATA } from "../theme.js";
import { AssistantAvatar } from "../AssistantAvatar.jsx";
import { LENGTH, whole } from "./plan.js";

/* The two large cards of the desktop tour: the welcome, with the way ahead drawn as a row of stops, and the goodbye, where the
   assistant takes its first question. */

const Face = ({ T, state }) => <div className="th-face"><AssistantAvatar T={T} size={164} boxScale={1.16} track={false} state={state} /></div>;

// The large cards open from where the person pressed (the invitation) or from the middle.
function useArrive(ref, from, still) {
  useLayoutEffect(() => {
    const c = ref.current, r = c?.getBoundingClientRect();
    if (!r || still) return;
    const x = from ? from.left + from.width / 2 - innerWidth / 2 : 0, y = from ? from.top + from.height / 2 - innerHeight / 2 : 26, k = from ? Math.max(0.4, from.width / r.width) : 0.94;
    c.animate([{ transform: `translate(-50%,-50%) translate(${x}px,${y}px) scale(${k})`, opacity: from ? 1 : 0 }, { transform: "translate(-50%,-50%)", opacity: 1 }], { duration: from ? 640 : 480, easing: "cubic-bezier(.2,.86,.2,1)" });
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
}
const CENTRE = { transform: "translate(-50%,-50%)", marginTop: 34 };

function Way({ T, parts }) {
  const tones = [T.gold, T.blueBright, DATA.cyan, T.positive, DATA.violet, T.gold];
  return (
    <div className="th-way" role="list" style={{ "--all": `${parts.length * 0.62 + 0.9}s` }}>
      {parts.map(({ name, line, Icon }, n) => (
        <div key={name} role="listitem" className="th-stop" style={{ "--c": T.mode === "light" ? T.textOf(tones[n]) : tones[n], "--n": n }}>
          <span className="th-ic"><Icon size={24} strokeWidth={1.9} /></span>
          <strong>{name}</strong>
          <span>{line}</span>
        </div>
      ))}
    </div>
  );
}

export const Hello = forwardRef(function Hello({ T, name, parts, manager, from, still, onStart, onClose }, ref) {
  useArrive(ref, from, still);
  return (
    <section ref={ref} role="dialog" aria-label="Portal tour" tabIndex={-1} className="th" style={CENTRE} data-tour-hello="">
      <Face T={T} state="hover" />
      <div className="th-box">
        {from ? <>
          <h2>Here is the way</h2>
          <p>I walk ahead and carry the light. You press Next when you are ready, and you can leave whenever you like.</p>
        </> : <>
          <h2>{name ? `Hello, ${whole(name)}` : "Hello"}</h2>
          <p>I am the portal assistant, and I will show you around. It takes <b>{manager ? LENGTH.manager : LENGTH.guest}</b>, and you can leave whenever you like.</p>
        </>}
        <Way T={T} parts={parts} />
        <div className="th-foot">
          <button type="button" className="tb by" onClick={onClose}>Not now</button>
          <button type="button" className="tb go" aria-label="Start the tour" onClick={onStart}>Start <ArrowRight size={18} strokeWidth={2.4} /></button>
        </div>
      </div>
    </section>
  );
});

export const Bye = forwardRef(function Bye({ T, name, questions, still, onAsk, onDone }, ref) {
  useArrive(ref, null, still);
  return (
    <section ref={ref} role="dialog" aria-label="Portal tour" tabIndex={-1} className="th" style={CENTRE} data-tour-bye="">
      <Face T={T} state="success" />
      <div className="th-box">
        <h2>{name ? `That is the portal, ${whole(name)}` : "That is the portal"}</h2>
        <p>Ask me anything, any time. Shall we start with one of these?</p>
        <div className="th-qs">{questions.map((q) => <button key={q} type="button" className="th-q" onClick={() => onAsk(q)}>{q}</button>)}</div>
        <div className="th-foot"><button type="button" className="tb go" aria-label="Close the tour" onClick={onDone}>Done</button></div>
        <div className="th-note">Take the tour again at any time: press <Sparkles size={14} color="var(--gt)" aria-hidden="true" /> beside your name in the sidebar.</div>
      </div>
    </section>
  );
});
