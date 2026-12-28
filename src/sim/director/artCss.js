// One stylesheet for the film screens (start, opening, chapter moment, closing). Everything that moves here moves by transform and opacity, so it stays smooth
// while the portal loads a page behind it. --u: the window's size against 1366 × 768.
import { SERIF, SANS } from "./look.js";
import { useLayoutEffect } from "react";

const CSS = `
.sa{position:fixed;inset:0;width:100vw;height:100vh;overflow:clip;font-family:${SANS};color:#fff;--gold:#F3C679;--soft:rgba(222,234,252,.82);--em:calc(var(--u)*1px)}
.sa h1,.sa h2,.sa p,.sa ol{margin:0;padding:0;list-style:none;font-weight:400}
.sa-serif{font-family:${SERIF};font-weight:400;letter-spacing:-.012em;line-height:1}
.sa-gold{background:linear-gradient(176deg,#FFF5DA 4%,#FAD796 48%,#EBAF58 96%);-webkit-background-clip:text;background-clip:text;color:transparent}
@keyframes saUp{from{opacity:0;transform:translateY(calc(var(--em)*26))}to{opacity:1;transform:none}}
@keyframes saIn{from{opacity:0}to{opacity:1}}
@keyframes saLine{from{transform:scaleX(0);opacity:0}to{transform:none;opacity:1}}
@keyframes saGrow{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
.sa-up{animation:saUp .8s cubic-bezier(.16,1,.3,1) both}
.sa-in{animation:saIn .7s ease both}
.sa-line{height:1.5px;background:linear-gradient(90deg,transparent,#F0C27A 18% 82%,transparent);animation:saLine 1s cubic-bezier(.16,1,.3,1) both}
.sa-out{transition:opacity .24s ease-out,transform .5s cubic-bezier(.4,0,.7,.2)}
.sa-out[data-gone]{opacity:0;transform:scale(1.14)}
.sa-main{position:absolute;left:5.2vw;width:min(43vw,820px);top:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
.sa-main>*{flex:none}
.sa-pane{border-radius:calc(var(--em)*7);transition:background .9s ease;box-shadow:inset 0 0 0 1px rgba(255,226,172,.34),0 0 0 1px rgba(8,20,44,.6),0 0 60px rgba(66,140,255,.28),0 18px 40px rgba(0,0,0,.5)}
.sa-pane[data-veil]{background:rgba(9,26,58,.38)}
.sa-brand{display:flex;align-items:center;gap:calc(var(--em)*14);font-weight:600;font-size:max(13px,calc(var(--em)*15.5));color:var(--soft)}
.sa-main h1{font-size:calc(var(--em)*96);line-height:.98;margin-top:calc(var(--em)*18)}
.sa-main h1 span{display:block;font-size:.46em;line-height:1.1;margin-top:.12em;padding-bottom:.06em}
.sa-when{margin-top:calc(var(--em)*18)!important;font-size:max(15px,calc(var(--em)*18.5));line-height:1.4;color:var(--soft)}
.sa-when b{color:#fff;font-weight:650}
.sa-what{margin-top:calc(var(--em)*5)!important;font-size:max(13.5px,calc(var(--em)*15.5));line-height:1.5;color:var(--soft);text-wrap:pretty}
.sa-go{display:flex;align-items:center;gap:calc(var(--em)*16);margin-top:calc(var(--em)*28);min-height:calc(var(--em)*66)}
.sa button{font-family:${SANS};cursor:pointer}
.sa button:focus-visible{outline:2.5px solid #FFE2A8;outline-offset:3px}
.sa button:disabled{cursor:default}
.sa .sa-start:focus-visible{outline:2px solid rgba(255,233,189,.95);outline-offset:4px}
.sa-start{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--em)*13);height:calc(var(--em)*66);min-height:50px;min-width:calc(var(--em)*206);padding:0 calc(var(--em)*36);border:0;border-radius:calc(var(--em)*20);overflow:hidden;font-weight:700;font-size:max(18px,calc(var(--em)*24));letter-spacing:-.01em;color:#fff;background:linear-gradient(180deg,rgba(72,122,190,.34),rgba(22,52,98,.42));box-shadow:inset 0 0 0 1.5px rgba(160,198,255,.34);transition:transform .2s cubic-bezier(.16,1,.3,1),box-shadow .3s ease}
.sa-start>i{position:absolute;left:0;bottom:0;height:4px;width:100%;background:linear-gradient(90deg,#D98A2B,#FFD48C);transform-origin:0 50%;transition:transform .8s cubic-bezier(.16,1,.3,1)}
.sa-start:not(:disabled){color:#231503;background:linear-gradient(180deg,#FFEDC2,#F8C975 42%,#E7A244);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 -10px 20px -8px rgba(160,84,6,.55),0 0 0 1px rgba(255,214,140,.5),0 14px 46px rgba(236,152,42,.45)}
.sa-start:not(:disabled)::after{content:"";position:absolute;inset:-20% auto -20% -45%;width:34%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);animation:saGlint 4.6s ease-in-out 1s infinite}
.sa-start:not(:disabled):hover{transform:translateY(-2px) scale(1.02);box-shadow:inset 0 1.5px 0 #fff,inset 0 -10px 20px -8px rgba(160,84,6,.55),0 0 0 1px rgba(255,214,140,.7),0 18px 60px rgba(236,152,42,.62)}
.sa-start:not(:disabled):active{transform:translateY(1px) scale(.99)}
@keyframes saGlint{0%{transform:translateX(0)}38%,100%{transform:translateX(560%)}}
.sa-glass{display:inline-flex;align-items:center;gap:8px;height:max(38px,calc(var(--em)*42));padding:0 max(13px,calc(var(--em)*16));border:0;border-radius:calc(var(--em)*13);white-space:nowrap;font-weight:600;font-size:max(13px,calc(var(--em)*14.5));color:#fff;background:rgba(120,170,240,.13);box-shadow:inset 0 0 0 1px rgba(160,198,255,.26);transition:background .18s ease,box-shadow .18s ease,transform .18s ease}
.sa-glass:not(:disabled):hover,.sa-glass[aria-expanded=true]{background:rgba(243,198,121,.17);box-shadow:inset 0 0 0 1px rgba(243,198,121,.7)}
.sa-glass:not(:disabled):active{transform:translateY(1px)}
.sa-glass:disabled{opacity:.55}
.sa-glass svg,.sa-checks svg{width:1.18em;height:1.18em;flex:none}
.sa-glass[data-call]{color:#FFE2A8;box-shadow:inset 0 0 0 1.5px #F3C679;background:rgba(243,198,121,.16)}
.sa-say{flex:1;min-width:0;font-size:max(13.5px,calc(var(--em)*15.5));line-height:1.42;color:var(--soft)}
.sa-say[data-tone=bad]{color:#FFC9D2}
.sa-track{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;width:100%;margin-top:calc(var(--em)*30)!important;position:relative}
.sa-track::before{content:"";position:absolute;left:calc(var(--em)*11);right:calc(100%/6 - var(--em)*22);top:calc(var(--em)*27.5);height:1.5px;background:linear-gradient(90deg,rgba(243,198,121,.75),rgba(140,186,255,.45))}
.sa-track li{position:relative;display:grid;align-content:start;gap:calc(var(--em)*7);padding-right:8px;font-size:max(13px,calc(var(--em)*15));line-height:1.2;font-weight:600}
.sa-track svg{display:block;overflow:visible}
.sa-track small{font-size:max(12.5px,calc(var(--em)*13.5));font-weight:500;color:var(--soft);font-variant-numeric:tabular-nums}
.sa-fine{margin-top:calc(var(--em)*16)!important;font-size:max(12.5px,calc(var(--em)*13.5));line-height:1.55;color:var(--soft)}
.sa-fine b{color:#fff;font-weight:650}
.sa-desk{position:absolute;left:4vw;right:4vw;display:flex;align-items:center;justify-content:space-between;gap:16px;height:max(50px,calc(var(--em)*56));padding:0 max(9px,calc(var(--em)*9)) 0 max(16px,calc(var(--em)*20));box-sizing:border-box;border-radius:calc(var(--em)*19);background:linear-gradient(180deg,rgba(52,98,160,.42),rgba(14,38,76,.66));box-shadow:inset 0 1px 0 rgba(255,255,255,.34),inset 0 0 0 1px rgba(150,196,255,.16),0 18px 50px rgba(0,0,0,.42)}
.sa-checks{display:flex;align-items:center;gap:12px;min-width:0;border:0;background:none;color:#fff;padding:6px 4px;border-radius:10px;font-size:max(12.5px,calc(var(--em)*14));font-weight:550;white-space:nowrap}
.sa-ticks{display:flex;gap:max(9px,calc(var(--em)*13));min-width:0;overflow:hidden}.sa-ticks>span{display:inline-flex;align-items:center;gap:6px}
@media (max-width:1330px){.sa-ticks i{display:none}}
.sa-ticks i{font-style:normal}
.sa-checks>b{flex:none;font-weight:650;color:#FFDFA2;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:9px;background:rgba(243,198,121,.14)}
.sa-checks:hover>b,.sa-checks[aria-expanded=true]>b{background:rgba(243,198,121,.28)}
.sa-row{display:flex;align-items:center;gap:max(7px,calc(var(--em)*8));flex:none}
.sa-sheet{position:absolute;right:4vw;width:min(44vw,680px);display:flex;flex-direction:column;box-sizing:border-box;border-radius:calc(var(--em)*24);background:linear-gradient(180deg,#1C406F,#0D2446 40%,#08172F);box-shadow:inset 0 1px 0 rgba(255,255,255,.36),inset 0 0 0 1px rgba(150,196,255,.18),0 34px 90px rgba(0,0,0,.6);animation:saGrow .42s cubic-bezier(.16,1,.3,1) both;transform-origin:80% 100%}
.sa-sheet>header{display:flex;align-items:center;justify-content:space-between;padding:calc(var(--em)*20) calc(var(--em)*20) calc(var(--em)*10) calc(var(--em)*28)}
.sa-sheet h2{font-size:max(21px,calc(var(--em)*27))}
.sa-sheet>div{overflow:auto;padding:0 calc(var(--em)*28) calc(var(--em)*34);mask-image:linear-gradient(#000 calc(100% - var(--em)*34),transparent);font-size:max(13.5px,calc(var(--em)*15.5));line-height:1.5;scrollbar-width:thin;scrollbar-color:rgba(160,198,255,.4) transparent}
.sa-sheet [role=listitem]{display:flex;gap:11px;padding:calc(var(--em)*7) 0;border-bottom:1px solid rgba(150,196,255,.12)}
.sa-sheet [role=listitem] svg{flex:none;margin-top:.22em}
.sa-sheet h3{margin:calc(var(--em)*18) 0 calc(var(--em)*4);font-size:1em;font-weight:650;color:#FFD99A}
.sa-sheet em{font-style:normal;color:var(--soft)}
.sa-voice{display:flex;align-items:center;gap:12px;width:100%;margin-top:8px;padding:calc(var(--em)*12) calc(var(--em)*14);border:0;border-radius:calc(var(--em)*14);text-align:left;font-size:1em;font-weight:600;color:#fff;background:rgba(120,170,240,.09);box-shadow:inset 0 0 0 1px rgba(160,198,255,.18);transition:background .18s ease,box-shadow .18s ease}
.sa-voice:hover{background:rgba(120,170,240,.17)}
.sa-voice[aria-checked=true]{background:rgba(243,198,121,.16);box-shadow:inset 0 0 0 1.5px #F3C679}
.sa-voice i{flex:none;width:15px;height:15px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(190,216,255,.6)}
.sa-voice[aria-checked=true] i{box-shadow:inset 0 0 0 2px #F3C679,inset 0 0 0 4px #15294a;background:#F3C679}
.sa-voice small{margin-left:auto;font-size:.88em;font-weight:500;color:var(--soft)}
.sa-knob{position:relative;flex:none;width:40px;height:23px;border-radius:99px;background:rgba(140,180,240,.28);transition:background .2s ease}
.sa-knob::after{content:"";position:absolute;left:3px;top:3px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.4);transition:transform .22s cubic-bezier(.16,1,.3,1)}
[aria-checked=true]>.sa-knob{background:#EFAE52}[aria-checked=true]>.sa-knob::after{transform:translateX(17px)}
.sa-dome{position:absolute;display:grid;justify-items:center;align-content:center;text-align:center;pointer-events:none}
@keyframes saCount{from{stroke-dashoffset:0}to{stroke-dashoffset:1}}
.sa-end{position:absolute;left:0;right:0;top:0;display:grid;justify-items:center;align-content:center;text-align:center}
.sa-end h1{font-size:calc(var(--em)*88)}
.sa-door{position:absolute;border:0;background:none;color:#fff;padding:0;border-radius:calc(var(--em)*70) calc(var(--em)*70) 6px 6px;transition:transform .3s cubic-bezier(.16,1,.3,1)}
.sa-door span{position:absolute;left:12%;right:12%;text-align:center}
.sa-door:hover{transform:translateY(calc(var(--em)*-5))}
.sa-door:active{transform:none}
.sa-report{right:auto;left:calc(50% - min(30vw,450px));width:min(60vw,900px);transform-origin:50% 100%}
.sa-report table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;margin-top:10px}
.sa-report th,.sa-report td{padding:4px 8px;text-align:left;border-bottom:1px solid rgba(150,196,255,.12)}
.sa-report th{font-weight:650;color:#FFD99A}
.sa-spin{animation:saTurn .9s linear infinite}@keyframes saTurn{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.sa *{animation-duration:.25s!important;animation-delay:0s!important;animation-name:saIn!important}.sa-out[data-gone]{transform:none}.sa[data-sim-ui=begin]{transition:none!important}}
`;
let there = false;
export function useArtCss() {
  useLayoutEffect(() => { if (there) return; there = true; const el = document.createElement("style"); el.setAttribute("data-sim-ui", "styles"); el.textContent = CSS; document.head.appendChild(el); }, []);
}
