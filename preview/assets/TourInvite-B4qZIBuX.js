import{r as n,cL as S,aG as C,j as t,b4 as g,K as u,cM as s}from"./index-BM21etbk.js";import{m as E,d as I,t as L}from"./deskCss-CU9mFfna.js";import{b as A}from"./look-B6AMYRjE.js";const H=`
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
`;function D({T:i,phone:e,role:p,name:l,count:r,again:c,onStart:v,onLater:y}){const o=n.useRef(null),[w,j]=n.useState(!1);n.useLayoutEffect(()=>(document.body.classList.add("pmo-inviting"),()=>document.body.classList.remove("pmo-inviting")),[]),n.useLayoutEffect(()=>{var a,h;if(!e){const b=E((a=o.current)==null?void 0:a.querySelector(".av-root"),!!((h=window.matchMedia)!=null&&h.call(window,"(prefers-reduced-motion: reduce)").matches)),N=setTimeout(()=>b.at(innerWidth*.4,innerHeight*.35),1600);return()=>{clearTimeout(N),b.end()}}},[e]);const k=p==="project_manager"&&r?t.jsxs(t.Fragment,{children:["You follow ",t.jsxs("b",{children:[r," project",r===1?"":"s"]})," here. "]}):null,z=e?s.phone:p==="project_manager"?s.manager:s.guest,d=t.jsxs(t.Fragment,{children:[c?"A good deal is new in the portal since we last met. ":"I am the portal assistant. ",k,"Shall I show you around? It takes ",z,"."]}),x=()=>{var a;return v((a=o.current)==null?void 0:a.getBoundingClientRect())},m=()=>{j(!0),setTimeout(y,e?240:0)},f=l?`Hello${c?" again":""}, ${S(l)}`:"Hello";return C.createPortal(t.jsxs("div",{style:L(i),children:[t.jsx("style",{children:I+H}),e?t.jsxs(t.Fragment,{children:[t.jsx("div",{className:"tp-veil","aria-hidden":"true"}),t.jsxs("section",{ref:o,role:"dialog","aria-modal":"true","aria-label":"Portal tour invitation","data-tour-invite":"phone",className:`tp${w?" off":""}`,children:[t.jsx("div",{className:"th-face",children:t.jsx(g,{T:i,size:132,boxScale:1.16,track:!1,state:"hover"})}),t.jsxs("div",{className:"tp-box",children:[t.jsx("h2",{children:f}),t.jsx("p",{children:d}),t.jsxs("button",{type:"button",className:"tb go",style:{marginTop:20,...A(i)},onClick:x,children:["Show me around ",t.jsx(u,{size:18,strokeWidth:2.4})]}),t.jsx("button",{type:"button",className:"tb by",onClick:m,children:"Not now"})]})]})]}):t.jsxs("section",{ref:o,role:"region","aria-label":"Portal tour invitation","data-tour-invite":"desk",className:"ti",children:[t.jsx("div",{className:"tc-face",children:t.jsx(g,{T:i,size:104,boxScale:1.12,track:!1,state:"idle"})}),t.jsxs("div",{className:"tc-box",children:[t.jsx("h2",{children:f}),t.jsx("p",{children:d}),t.jsxs("div",{className:"row",children:[t.jsx("button",{type:"button",className:"tb by",onClick:m,children:"Not now"}),t.jsxs("button",{type:"button",className:"tb go",onClick:x,children:["Show me around ",t.jsx(u,{size:16,strokeWidth:2.4})]})]})]})]})]}),document.body)}export{D as default};
