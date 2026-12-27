// Scene 22: six windows as tall as a hall stand on the water, and one after another they fill with light: each looks into the portal in one of its looks.
//   <SixLooks view={film.state} />   in stage().front; film.looks() brings it and takes it away.
// The gold arches and the light in them are the film set's (artSet.js, "looks"); here stand the pictures behind the glass, their reflection and their names.
// Everything moves by transform and opacity; with reduced motion it is simply there.
import { useArtCss } from "./artCss.js";
import { archPath } from "./artStill.js";
import { litAt, useSet } from "./artSet.js";
import { LOOKS, tall } from "./looks.js";
import { Z } from "./look.js";

const CSS = `
.six{position:absolute;overflow:hidden}
.six img{position:absolute;left:50%;top:0;height:109%;width:auto;max-width:none;transform:translate3d(calc(-50% + var(--a)),0,0);animation:sixDrift 13s cubic-bezier(.37,0,.63,1) var(--d) both}
.six>div{position:absolute;inset:0;animation:sixIn .95s cubic-bezier(.3,0,.2,1) var(--d) both}
.six>div::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,rgba(255,255,255,.2),rgba(255,255,255,0) 30%),radial-gradient(120% 34% at 50% 100%,rgba(255,196,104,.24),transparent),linear-gradient(180deg,rgba(3,10,26,.2),transparent 22%)}
.six>i{position:absolute;left:0;right:0;top:0;height:200%;background:linear-gradient(180deg,rgba(255,236,190,0),rgba(255,226,160,.95) 22%,rgba(255,196,104,.6) 40%,rgba(255,190,96,0) 62%);animation:sixRise 1.15s cubic-bezier(.3,0,.3,1) calc(var(--d) - .12s) both}
.six[data-down]{transform:scaleY(-1);-webkit-mask-image:linear-gradient(0deg,rgba(0,0,0,.42),transparent 26%);mask-image:linear-gradient(0deg,rgba(0,0,0,.42),transparent 26%)}
.six-name{position:absolute;text-align:center;white-space:nowrap;text-shadow:0 1px 10px rgba(2,8,22,.95),0 0 3px rgba(2,8,22,.8)}
@keyframes sixIn{from{opacity:0}to{opacity:1}}
@keyframes sixRise{from{transform:translate3d(0,52%,0);opacity:1}72%{opacity:1}to{transform:translate3d(0,-62%,0);opacity:0}}
@keyframes sixDrift{from{transform:translate3d(calc(-50% + var(--a)),0,0)}to{transform:translate3d(calc(-50% + var(--b)),-7%,0)}}
@media (prefers-reduced-motion:reduce){.six img,.six>div{animation:none}.six>i{display:none}}`;

export function SixLooks({ view }) { return view.looks ? <Six gone={view.looks === 2} /> : null; }

function Six({ gone }) {
  useArtCss(); const { u, floor, windows } = useSet("looks", { wait: 60 });
  return (
    <div className="sa" data-sim-ui="looks" style={{ zIndex: Z.caption - 2, pointerEvents: "none", "--u": u }}>
      <style>{CSS}</style>
      <div className="sa-out" data-gone={gone ? "" : undefined} style={{ position: "absolute", inset: 0 }}>
        {LOOKS.slice(0, 6).map(([key, name], i) => {
          const w = windows[i], in_ = 2.2 * u, half = w.half - in_, top = w.tip + in_ * 1.6, h = floor - top, box = { left: w.x - half, top, width: half * 2, height: h, clipPath: `path("${archPath(half, half, h / half - 1.4005, h)}")`,
            "--d": `${litAt(i) / 1000}s`, "--a": `${(i % 2 ? -5 : 5) * u}px`, "--b": `${(i % 2 ? 5 : -5) * u}px` };
          return [
            <div key={key} className="six" style={box}><div><img src={tall(key)} alt="" /></div><i /></div>,
            <div key={key + "-water"} aria-hidden="true" className="six" data-down="" style={{ ...box, top: floor + 1.5 * u, clipPath: undefined }}><div><img src={tall(key)} alt="" /></div></div>,
            <div key={key + "-name"} className="six-name sa-serif sa-up" style={{ left: w.x - w.half * 1.3, width: w.half * 2.6, top: floor + 19 * u, fontSize: Math.max(17, 25 * u), animationDelay: `${litAt(i) / 1000 + 0.25}s` }}>{name}</div>,
          ];
        })}
      </div>
    </div>
  );
}
