// Portfolio demo: the looks of the tour on a computer. The veil, the light and the assistant's card are the portal's own
// (src/tour/deskCss.js, every colour a token of the look in use); here is what the demo adds: the line for the client, the bars that
// show how far it has come, and the two large windows (where to begin, how it ends).
import { deskCss } from "../../../src/tour/deskCss.js";
import { FORMS } from "./walk.js";

const [tall, wide] = FORMS.map((f) => f.w);
export const css = `${deskCss}
.dt .tl-block{position:absolute;inset:0;clip-path:inset(40px 0 0 0)}
.dt .up .tl-block,.dt .top .tl-block{clip-path:none}
.dt .tl.top{z-index:2147482800}
.dt .tc.top{z-index:2147482810}
.dt .tl.now .tl-veil,.dt .tl.now .tl-halo{transition:none}
body.dt-away [data-assistant-dock]{opacity:0!important;pointer-events:none!important;transition:opacity .42s ease!important}

.dt .tc-in{width:${tall}px;padding:12px 16px 16px 22px}
.dt .tc-in.wide{width:${wide}px;padding:10px 14px 14px 24px;column-gap:30px}
.dt .tc-top{justify-content:flex-end;gap:2px;padding-left:112px}
.dt .wide .tc-top{padding:7px 0 0}
.dt .tc-ic{width:34px;height:34px}
.dt .tc-h{padding:0 6px 0 0;margin-top:16px;min-height:0}
.dt .alone .tc-h{margin-top:-28px;padding-right:112px}
.dt .wide .tc-h{margin-top:0;min-height:46px;padding:0 122px 0 108px;font-size:25px}
.dt .alone .wide .tc-h{padding-left:0}
.dt .tc-wave{margin-right:8px}
.dt .ty{margin:9px 0 0;font-size:15px;line-height:1.46;color:var(--tx);text-wrap:pretty}
.dt .ty b{margin-right:9px;color:var(--gt);font-weight:680}
.dt .ty i{font-style:normal;animation:tcWord .42s ease-out both;animation-delay:calc(var(--n)*17ms + 60ms)}
.dt .hint{margin:9px 0 0;font-size:13.5px;line-height:1.45;color:var(--tm)}
.dt .hint kbd{font:600 12px/1 var(--fb);padding:3px 7px;border-radius:7px;color:var(--ts);box-shadow:inset 0 0 0 1px var(--bd)}
.dt .tc-way{margin:15px 0 0}
.dt .wide .tc-way{grid-area:2/1;align-self:center;margin-top:13px}
.dt .tc-where{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;line-height:1.3;color:var(--tm);white-space:nowrap}
.dt .tc-where b{font-weight:600;color:var(--ts)}
.dt .tc-where span{font-variant-numeric:tabular-nums}
.dt .tc-bars{display:flex;gap:4px;margin:0 -2px}
.dt .tc-bars button{flex:1 1 0;min-width:0;border:0;background:none;padding:8px 2px 9px;margin:0 -2px;cursor:pointer}
.dt .tc-bars span{display:block;height:4px;border-radius:4px;overflow:hidden;background:color-mix(in srgb,var(--tm) 28%,transparent);transition:transform .2s}
.dt .tc-bars [aria-current] span{background:color-mix(in srgb,var(--g) 34%,transparent)}
.dt .tc-bars button:hover span{transform:scaleY(1.8)}
.dt .tc-bars button:focus-visible{outline:2px solid var(--b);outline-offset:-2px;border-radius:6px}
.dt .tc-bars i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,var(--g),var(--g2));transform-origin:0 50%;transform:scaleX(var(--p,0))}
.dt .tc-foot{margin:10px 0 0 -12px;gap:6px}
.dt .wide .tc-foot{margin-top:13px}
.dt .tb.sq{width:42px;padding:0;color:var(--ts);background:transparent}
.dt .tb.sq:hover{background:var(--wash);color:var(--tx)}
.dt .tb.by{padding:0 13px}

.dt .th{width:min(var(--w,820px),calc(100vw - 48px));margin-top:54px;transform:translate(-50%,-50%)}
.dt .th-box{padding:96px 36px 28px}
.dt .th-face{top:-78px}
.dt .th p{max-width:600px}
.dt .th-x{position:absolute;right:14px;top:14px;width:40px;height:40px;display:grid;place-items:center;border:0;border-radius:12px;background:transparent;color:var(--tm);cursor:pointer}
.dt .th-x:hover{background:var(--wash);color:var(--tx)}
.dt .two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:24px 0 0}
.dt .way{position:relative;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:2px 14px;padding:16px 18px;border:0;border-radius:18px;text-align:left;cursor:pointer;color:var(--tx);font-family:var(--fb);background:color-mix(in srgb,var(--b) 9%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--b) 30%,transparent);transition:transform .2s cubic-bezier(.2,.8,.2,1),box-shadow .2s,background .2s}
.dt .way:hover{transform:translateY(-2px);background:color-mix(in srgb,var(--b) 15%,transparent)}
.dt .way svg{grid-row:1/3}
.dt .way strong{font-size:18px;font-weight:660;line-height:1.25}
.dt .way small{grid-column:2;font-size:14px;line-height:1.4;color:var(--ts)}
.dt .way em{grid-area:1/3/3/4;font-style:normal;font-size:14px;font-weight:600;white-space:nowrap;color:var(--ts)}
.dt .way.go{color:#1B1204;background:linear-gradient(180deg,color-mix(in srgb,var(--g) 72%,#fff),var(--g));box-shadow:0 12px 30px -12px color-mix(in srgb,var(--g) 80%,transparent),inset 0 1px 0 rgba(255,255,255,.55)}
.dt .way.go small,.dt .way.go em{color:#3A2A0A}
.dt .way.on{margin:24px 0 0;width:100%}
.dt .way.on+.two{margin-top:12px}
.dt .or{margin:22px 0 10px;font-size:14px;color:var(--tm);text-align:left}
.dt .parts{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.dt .part{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:9px;min-height:54px;padding:8px 10px;border:0;border-radius:14px;background:transparent;box-shadow:inset 0 0 0 1px var(--hair);color:var(--tx);font:600 13.5px/1.25 var(--fb);text-align:left;cursor:pointer;transition:background .2s,box-shadow .2s,transform .2s}
.dt .part:hover{background:var(--wash);transform:translateY(-1px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 60%,transparent)}
.dt .part span{width:32px;height:32px;display:grid;place-items:center;border-radius:10px;color:var(--c);background:color-mix(in srgb,var(--c) 15%,transparent)}
.dt .part[data-now]{box-shadow:inset 0 0 0 1.5px var(--g);background:color-mix(in srgb,var(--g) 10%,transparent)}
.dt .seen{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin:26px -8px 0}
.dt .seen div{position:relative;display:grid;justify-items:center;align-content:start;gap:8px;font-size:12.8px;line-height:1.3;font-weight:560;color:var(--ts);text-wrap:balance}
.dt .seen div+div::before{content:"";position:absolute;top:20px;right:calc(50% + 26px);width:calc(100% - 48px);height:2px;border-radius:2px;background:linear-gradient(90deg,color-mix(in srgb,var(--g) 60%,transparent),color-mix(in srgb,var(--b) 50%,transparent));opacity:.5}
.dt .seen span{position:relative;width:42px;height:42px;display:grid;place-items:center;border-radius:13px;color:var(--c);background:color-mix(in srgb,var(--c) 15%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 42%,transparent)}
.dt .seen div>*{animation:dtSeen .5s cubic-bezier(.2,.9,.2,1) calc(var(--n)*70ms + .25s) both}
@keyframes dtSeen{from{opacity:0;transform:translateY(10px) scale(.9)}}
.dt .th-foot{margin-top:28px;flex-wrap:wrap}
.dt .th-foot .tb{height:50px;padding:0 26px}
.dt .tb.ln{background:color-mix(in srgb,var(--b) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--b) 36%,transparent);color:var(--tx)}
.dt .tb.ln:hover{background:color-mix(in srgb,var(--b) 18%,transparent)}
.dt .hire{display:grid;grid-template-columns:1fr auto;align-items:center;gap:4px 24px;margin:26px 0 0;padding:16px 18px 16px 22px;border-radius:20px;text-align:left;background:color-mix(in srgb,var(--g) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g) 34%,transparent)}
.dt .hire strong{font-size:16.5px;font-weight:660}
.dt .hire span{grid-column:1;font-size:14.5px;line-height:1.45;color:var(--ts);text-wrap:pretty}
.dt .hire a{grid-area:1/2/3/3;text-decoration:none;color:var(--gt);background:color-mix(in srgb,var(--g) 12%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--g) 70%,transparent)}
.dt .hire a:hover{background:color-mix(in srgb,var(--g) 22%,transparent)}
.dt .keep{display:inline-flex;align-items:center;gap:9px;margin:16px 0 0;padding:6px 10px;border:0;border-radius:10px;background:none;font:550 14px/1.3 var(--fb);color:var(--ts);cursor:pointer}
.dt .keep:hover{background:var(--wash);color:var(--tx)}
.dt .keep i{width:36px;height:21px;border-radius:21px;padding:3px;background:color-mix(in srgb,var(--tm) 45%,transparent);transition:background .2s}
.dt .keep i::after{content:"";display:block;width:15px;height:15px;border-radius:50%;background:#fff;transition:transform .22s cubic-bezier(.2,.8,.2,1)}
.dt .keep[aria-checked=true] i{background:var(--ok)}
.dt .keep[aria-checked=true] i::after{transform:translateX(15px)}
.dt :is(.way,.part,.keep,.th-x,a.tb):focus-visible{outline:2px solid var(--b);outline-offset:2px}
@media (max-height:760px){.dt .th{margin-top:46px}.dt .th-box{padding:82px 34px 22px}.dt .th h2{font-size:30px}.dt .two,.dt .way.on,.dt .seen{margin-top:18px}.dt .way{padding:13px 16px}.dt .hire{margin-top:20px}.dt .th-foot{margin-top:20px}.dt .or{margin:15px 0 8px}.dt .part{min-height:48px}}
@media (prefers-reduced-motion:reduce){.dt .ty i,.dt .seen div>*{animation:none!important}.dt .way,.dt .part{transition:none!important}}
`;
