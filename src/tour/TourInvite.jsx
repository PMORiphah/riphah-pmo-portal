import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight } from "lucide-react";
import { AssistantAvatar } from "../AssistantAvatar.jsx";
import { deskCss, tourVars } from "./deskCss.js";
import { makeGaze } from "./gaze.js";
import { buttonOf } from "./phone/look.js";
import { LENGTH, whole } from "./plan.js";

/* The invitation to the tour: on a computer the assistant's card at the bottom right, on a phone a sheet from the bottom.
   Never shown to the PMO. App decides when; the answer is kept on the person's profile. */

const css = `
body.pmo-inviting [data-assistant-dock]{opacity:0;pointer-events:none}
.ti{position:fixed;right:26px;bottom:26px;z-index:1500;width:424px;color:var(--tx);font-family:var(--fb);-webkit-font-smoothing:antialiased;animation:tiUp .7s cubic-bezier(.2,.86,.2,1) both}
@keyframes tiUp{from{opacity:0;transform:translate3d(0,46px,0) scale(.95)}}
.ti .tc-box{overflow:hidden;padding:18px 22px 18px}
.ti .tc-face{left:6px;top:-58px;animation:tiBob 5s ease-in-out .7s infinite}
@keyframes tiBob{0%,100%{transform:none}50%{transform:translateY(-4px)}}
.ti h2{margin:0;padding-left:118px;min-height:46px;display:flex;align-items:center;font-family:var(--fd);font-weight:620;font-size:22px;line-height:1.18;letter-spacing:-.012em;text-wrap:balance}
.ti p{margin:12px 0 0;font-size:16px;line-height:1.5;color:var(--ts);text-wrap:pretty}
.ti p b,.tp p b{color:var(--tx);font-weight:650}
.ti .row{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
.tp-veil{position:fixed;inset:0;z-index:1500;background:color-mix(in srgb,var(--veil) 90%,transparent);animation:tpIn .3s ease both}
@keyframes tpIn{from{opacity:0}}
.tp{position:fixed;left:0;right:0;bottom:0;z-index:1501;color:var(--tx);font-family:var(--fb);-webkit-font-smoothing:antialiased;animation:tpUp .56s cubic-bezier(.18,.9,.2,1) both;touch-action:pan-y}
@keyframes tpUp{from{transform:translate3d(0,110%,0)}}
.tp.off{animation:tpDown .26s cubic-bezier(.5,0,.8,.5) both}
@keyframes tpDown{to{transform:translate3d(0,112%,0)}}
.tp .th-face{top:-92px}
.tp-box{position:relative;overflow:hidden;border-radius:30px 30px 0 0;padding:72px 24px calc(20px + env(safe-area-inset-bottom,0px));text-align:center;background:radial-gradient(320px 200px at 50% 0,color-mix(in srgb,var(--g) 24%,transparent),transparent 74%),radial-gradient(420px 220px at 50% 116%,color-mix(in srgb,var(--b) 20%,transparent),transparent 74%),var(--sf);box-shadow:inset 0 1px 0 var(--bd),0 -30px 80px -20px var(--shade)}
.tp-box::before{content:"";position:absolute;left:18%;right:18%;top:0;height:2px;background:linear-gradient(90deg,transparent,var(--g) 30%,var(--b) 70%,transparent)}
.tp h2{margin:0;font-family:var(--fd);font-weight:620;font-size:25px;line-height:1.18;letter-spacing:-.014em;text-wrap:balance}
.tp p{margin:10px auto 0;max-width:330px;font-size:16.5px;line-height:1.5;color:var(--ts);text-wrap:balance}
.tp .tb{width:100%;height:54px;font-size:17px;border-radius:16px}
.tp .tb.by{height:46px;margin-top:6px;font-size:16px}
@media (min-width:600px){.tp{left:50%;right:auto;width:460px;margin-left:-230px}.tp-box{border-radius:30px;margin-bottom:20px}}
@media (prefers-reduced-motion:reduce){.ti,.ti .tc-face,.tp,.tp.off,.tp-veil{animation:none!important}}
`;

export default function TourInvite({ T, phone, role, name, count, again, onStart, onLater }) {
  const box = useRef(null), [off, setOff] = useState(false);
  // The assistant has come over to the card: its corner is empty meanwhile.
  useLayoutEffect(() => { document.body.classList.add("pmo-inviting"); return () => document.body.classList.remove("pmo-inviting"); }, []);
  useLayoutEffect(() => {
    if (!phone) { const g = makeGaze(box.current?.querySelector(".av-root"), !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches); const t = setTimeout(() => g.at(innerWidth * 0.4, innerHeight * 0.35), 1600); return () => { clearTimeout(t); g.end(); }; }
  }, [phone]);
  // The managers' line counts the projects they can see, which for a campus viewer are not all theirs: so "follow".
  const follow = role === "project_manager" && count ? <>You follow <b>{count} project{count === 1 ? "" : "s"}</b> here. </> : null;
  const length = phone ? LENGTH.phone : role === "project_manager" ? LENGTH.manager : LENGTH.guest;
  const says = <>{again ? "A good deal is new in the portal since we last met. " : "I am the portal assistant. "}{follow}Shall I show you around? It takes {length}.</>;
  const go = () => onStart(box.current?.getBoundingClientRect());
  const later = () => { setOff(true); setTimeout(onLater, phone ? 240 : 0); };
  const hello = name ? `Hello${again ? " again" : ""}, ${whole(name)}` : "Hello";
  return createPortal(
    <div style={tourVars(T)}>
      <style>{deskCss + css}</style>
      {phone ? <>
        <div className="tp-veil" aria-hidden="true" />
        <section ref={box} role="dialog" aria-modal="true" aria-label="Portal tour invitation" data-tour-invite="phone" className={`tp${off ? " off" : ""}`}>
          <div className="th-face"><AssistantAvatar T={T} size={132} boxScale={1.16} track={false} state="hover" /></div>
          <div className="tp-box">
            <h2>{hello}</h2><p>{says}</p>
            <button type="button" className="tb go" style={{ marginTop: 20, ...buttonOf(T) }} onClick={go}>Show me around <ArrowRight size={18} strokeWidth={2.4} /></button>
            <button type="button" className="tb by" onClick={later}>Not now</button>
          </div>
        </section>
      </> : (
        <section ref={box} role="region" aria-label="Portal tour invitation" data-tour-invite="desk" className="ti">
          <div className="tc-face"><AssistantAvatar T={T} size={104} boxScale={1.12} track={false} state="idle" /></div>
          <div className="tc-box">
            <h2>{hello}</h2><p>{says}</p>
            <div className="row">
              <button type="button" className="tb by" onClick={later}>Not now</button>
              <button type="button" className="tb go" onClick={go}>Show me around <ArrowRight size={16} strokeWidth={2.4} /></button>
            </div>
          </div>
        </section>
      )}
    </div>, document.body);
}
