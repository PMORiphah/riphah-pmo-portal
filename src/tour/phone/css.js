// the phone tour's own styles; colours come from the look as variables (PhoneTour.jsx). Classes, so no theme's page rules reach in.
export const CSS = `
.ptour{position:fixed;inset:0;z-index:3000;display:grid;grid-template:minmax(0,1fr) auto auto/minmax(0,1fr);overflow:hidden;background:var(--page);color:var(--text);font-family:var(--body);outline:none;touch-action:pinch-zoom;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;animation:ptIn .5s cubic-bezier(.2,.7,.2,1) both;--sb:env(safe-area-inset-bottom,0px);--st:env(safe-area-inset-top,0px);--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px)}
.ptour *{box-sizing:border-box}
.ptour .pt-room,.ptour .pt-wall{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.ptour .pt-wall{right:-84%;height:var(--pic);-webkit-mask-image:linear-gradient(180deg,#000 62%,transparent 96%);mask-image:linear-gradient(180deg,#000 62%,transparent 96%);will-change:transform}
.ptour .pt-wall svg{position:absolute;inset:0;width:100%;height:100%}
.ptour .pt-pic{position:relative;grid-area:1/1}
.ptour .pt-stage{position:absolute;left:0;top:0;width:100%;height:calc(100% + 26px);display:block}
.ptour .pt-still{position:absolute;left:0;top:0;width:100%;height:calc(100% + 26px);padding-top:calc(var(--st) + 36px)}
.ptour .pt-still img{display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent);mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent);animation:ptIn .4s ease both}
.ptour .pt-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;padding:calc(var(--st) + 6px) calc(var(--sr) + 10px) 0 calc(var(--sl) + 20px);pointer-events:none}
.ptour .pt-mark{display:inline-flex;white-space:nowrap;align-items:center;gap:9px;font-size:15px;font-weight:650;letter-spacing:.005em;color:var(--text)}
.ptour .pt-mark svg{color:var(--worm)}
.ptour .pt-skip{pointer-events:auto;min-width:64px;height:44px;padding:0 14px;border:0;border-radius:22px;background:none;color:var(--text);font:600 16px/1 var(--body);cursor:pointer}
.ptour .pt-words{position:relative;grid-area:2/1;height:var(--words)}
.ptour .pt-words section{position:absolute;left:0;right:0;top:0;padding:0 calc(var(--sr) + 28px) 0 calc(var(--sl) + 28px);text-align:center;will-change:transform,opacity}
.ptour h2 span{display:block}.ptour h2{margin:0;color:var(--text);font-family:var(--title);font-weight:var(--title-w);letter-spacing:var(--title-s);font-size:calc(30px * var(--grow) * var(--fit,1));line-height:var(--lead);text-wrap:balance}
.ptour p{margin:12px auto 0;max-width:420px;color:var(--soft);font-size:calc(17px * var(--fit,1));line-height:1.5;font-weight:450;text-wrap:balance}
.ptour .pt-foot{position:relative;grid-area:3/1;padding:18px calc(var(--sr) + 20px) calc(max(var(--sb),12px) + 8px) calc(var(--sl) + 20px)}
.ptour .pt-dots{position:relative;height:8px;margin:0 auto 18px;display:flex;gap:8px}
.ptour .pt-dots i{width:8px;height:8px;border-radius:4px;background:var(--dot)}
.ptour .pt-dots b{position:absolute;inset:0;background:var(--worm);clip-path:inset(0 100% 0 0)}
.ptour .pt-nav{display:flex;gap:12px;max-width:460px;margin:0 auto}
.ptour .pt-back,.ptour .pt-next{height:56px;border-radius:28px;border:0;display:inline-flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;transition:transform .18s cubic-bezier(.2,.7,.2,1),opacity .3s,margin .42s cubic-bezier(.3,.9,.3,1)}
.ptour .pt-back{flex:none;width:56px;background:var(--glass);color:var(--text);box-shadow:inset 0 0 0 1px var(--line)}
.ptour .pt-back[data-off]{opacity:0;margin-left:-68px;pointer-events:none}
.ptour .pt-next{flex:1;background:var(--cta);color:var(--cta-ink);font:650 18px/1 var(--body);box-shadow:inset 0 1px 0 rgba(255,255,255,.42),0 12px 26px -12px var(--cta-glow)}
.ptour .pt-next:active,.ptour .pt-back:active{transform:scale(.965)}
.ptour button:focus-visible{outline:3px solid var(--worm);outline-offset:3px}
.ptour .pt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ptour .pt-turn{animation:ptTurn 160s linear infinite;transform-origin:0 0}
.ptour.pt-skip{animation:ptOut .32s ease both}.ptour.pt-end{animation:ptFade .42s ease .74s both}
.ptour.pt-end .pt-words,.ptour.pt-end .pt-foot,.ptour.pt-end .pt-top{animation:ptFade .3s ease both}
@media (max-width:374px){.ptour .pt-words section{padding-left:20px;padding-right:20px}}
@media (max-height:700px) and (orientation:portrait){.ptour h2{font-size:calc(26px * var(--grow) * var(--fit,1))}.ptour p{font-size:calc(16px * var(--fit,1));line-height:1.45;margin-top:9px}.ptour .pt-foot{padding-top:14px}.ptour .pt-dots{margin-bottom:14px}.ptour .pt-back,.ptour .pt-next{height:52px}.ptour .pt-back{width:52px}.ptour .pt-words section{padding-left:22px;padding-right:22px}}
.ptour[data-look=hashiya] p{font-size:calc(18.4px * var(--fit,1));line-height:1.42}
@media (orientation:landscape){.ptour .pt-room::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 42%,var(--wash) 58%)}.ptour{grid-template:minmax(0,1fr) auto auto minmax(0,1fr)/minmax(0,1.08fr) minmax(0,1fr)}.ptour .pt-pic{grid-area:1/1/-1/2}.ptour .pt-words{grid-area:2/2}.ptour .pt-foot{grid-area:3/2}.ptour .pt-stage{height:100%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 88%,transparent)}
 .ptour .pt-words section{padding:0 calc(var(--sr) + 26px) 0 14px}.ptour h2{font-size:calc(27px * var(--grow) * var(--fit,1))}.ptour p{font-size:calc(16px * var(--fit,1));line-height:1.45;margin-top:9px}.ptour .pt-foot{padding:16px calc(var(--sr) + 26px) 0 14px}.ptour .pt-dots{margin-bottom:14px}.ptour .pt-back,.ptour .pt-next{height:50px}.ptour .pt-back{width:50px}.ptour .pt-words{overflow:hidden}}
@keyframes ptIn{from{opacity:0}to{opacity:1}}@keyframes ptOut{to{opacity:0;transform:scale(1.03)}}@keyframes ptFade{to{opacity:0}}@keyframes ptTurn{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.ptour,.ptour *{animation-duration:.01s!important;transition:none!important}.ptour .pt-turn{animation:none}}
`;
