// Portfolio demo: the assistant's home. In the portal the robot floats in the lower right corner and steps aside when figures
// come under it. In the demo it has a fixed place: the foot of the side menu, and the bar at the foot of a phone, so it never
// stands on a table. The side menu and the bar each offer their element; the robot is drawn inside the one that is on screen.
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AssistantAvatar } from "../../src/AssistantAvatar.jsx";
import { R, TYPE } from "../../src/theme.js";

const homes = { side: null, bar: null }, subs = new Set();
const offer = (k) => (el) => { if (homes[k] !== el) { homes[k] = el; for (const f of [...subs]) f(); } };
export const robotSide = offer("side"), robotBar = offer("bar");
const home = () => homes.bar || homes.side;
const sub = (f) => { subs.add(f); return () => { subs.delete(f); }; };
/** Where the assistant's window begins: just right of the side menu. */
export const besideMenu = () => { const m = homes.side?.closest("[data-sidebar]"); return m ? Math.max(12, Math.round(m.getBoundingClientRect().right + 14)) : 22; };

const CSS = `
.dr-robot{position:absolute;inset:0;display:block;padding:0;border:0;background:none;border-radius:18px;line-height:0;cursor:pointer;overflow:visible;-webkit-tap-highlight-color:transparent;transition:transform .28s cubic-bezier(.22,.8,.3,1)}
.dr-robot[data-lit]{transform:scale(1.07)}
.dr-robot[data-press]{transform:scale(.9);transition-duration:.12s}
.dr-robot>span{position:absolute;left:50%;top:50%;line-height:0;pointer-events:none;transform:translate(-50%,-50%)}
.dr-tip{position:fixed;z-index:1200;padding:8px 13px;white-space:nowrap;pointer-events:none;animation:drTip .22s cubic-bezier(.22,.8,.3,1) both}
@keyframes drTip{from{opacity:0;transform:translateX(-6px)}to{opacity:1;transform:none}}
.dr-who{display:flex;align-items:center;gap:10px;flex:1;min-width:0;margin:0 -4px 0 -6px;padding:6px 4px 6px 6px;border:0;border-radius:12px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background .16s ease}
.dr-gear{position:absolute;right:-5px;bottom:-4px;width:17px;height:17px;border-radius:50%;display:grid;place-items:center}
@media (prefers-reduced-motion:reduce){.dr-robot,.dr-tip{transition:none;animation:none}}`;
// The styles stay while the robot itself is away in its window.
document.head.appendChild(Object.assign(document.createElement("style"), { textContent: CSS }));

export function RobotHome({ T, isCompact, onOpen, state = "idle" }) {
  const at = useSyncExternalStore(sub, home), btn = useRef(null);
  const [lit, setLit] = useState(false), [ripple, setRipple] = useState(0), [press, setPress] = useState(false), [tip, setTip] = useState(null);
  const open = useCallback(() => {
    document.querySelector(".pmo-more-scrim:not(.is-closing)")?.click();        // the phone's More sheet goes down first
    setPress(true); setRipple((n) => n + 1); setTip(null);
    setTimeout(() => setPress(false), 190); setTimeout(() => onOpen?.(), 300);
  }, [onOpen]);
  const wake = () => {
    const b = btn.current?.getBoundingClientRect(), m = btn.current?.closest("[data-sidebar]")?.getBoundingClientRect();
    setLit(true); if (b && m && !isCompact) setTip({ left: Math.round(m.right + 12), bottom: Math.round(Math.max(12, innerHeight - b.bottom + b.height / 2 - 26)) });
  };
  const rest = () => { setLit(false); setTip(null); };
  if (!at) return null;
  const size = +at.dataset.size || 76;
  return createPortal(<>
    <span data-assistant-dock="home" style={{ position: "absolute", inset: 0 }}>
      <button ref={btn} type="button" className="dr-robot pmo-focusable" data-tour="assistant-launcher" aria-label="Open the portal assistant" aria-haspopup="dialog"
        data-lit={lit ? "" : undefined} data-press={press ? "" : undefined} onClick={open} onMouseEnter={wake} onMouseLeave={rest} onFocus={wake} onBlur={rest}>
        <span><AssistantAvatar T={T} state={lit ? "hover" : state} size={size} boxScale={1.2} ripple={ripple} /></span>
      </button>
    </span>
    {tip && createPortal(<div className="dr-tip" aria-hidden="true" style={{ ...tip, background: T.mode === "light" ? T.surfaceOver : `${T.surfaceFloat}F2`, border: `1px solid ${T.borderStrong}`, borderRadius: R.md, boxShadow: T.shadowLg }}>
      <div style={{ ...TYPE.label, color: T.text }}>Portal assistant</div>
      <div style={{ ...TYPE.caption, color: T.muted, marginTop: 2 }}>Ask about the portfolio</div>
    </div>, document.body)}
  </>, at);
}
