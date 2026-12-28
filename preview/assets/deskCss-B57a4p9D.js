import{T as y,h as k}from"./index-XzWLbd1s.js";function q(t,n){var v,w;const o=(v=t==null?void 0:t.querySelector(".av-calm"))==null?void 0:v.parentElement,p=o==null?void 0:o.parentElement,f=(w=p==null?void 0:p.parentElement)==null?void 0:w.parentElement;if(!f||n)return{at(){},home(){},end(){}};let l=[0,0],e=[0,0],c=0,x=0,s=0,g=!1;const m=()=>{e=e.map((r,i)=>r+(l[i]-r)*.11);const a=Math.abs(e[0]-l[0])+Math.abs(e[1]-l[1])<.004;f.setAttribute("transform",`translate(${(e[0]*6).toFixed(2)} ${(e[1]*4).toFixed(2)}) rotate(${(e[0]*4.5).toFixed(2)} 120 112)`),p.setAttribute("transform",`translate(${(e[0]*8).toFixed(2)} ${(e[1]*6).toFixed(2)})`),c=a||g?0:requestAnimationFrame(m)},b=(a,r)=>{l=[a,r],c||(c=requestAnimationFrame(m))},h=()=>{let a=0;const r=()=>{const i=[.7,.25,.08,.3,.75,1][a++];o.setAttribute("transform",`translate(0 ${(104*(1-i)).toFixed(2)}) scale(1 ${i})`),a<6&&!g&&setTimeout(r,26)};r(),x=setTimeout(h,2600+Math.random()*3800)};x=setTimeout(h,1500);const u=a=>Math.max(-1,Math.min(1,a));let d=null;return{at(a,r){d=[a,r],clearTimeout(s);const i=t.getBoundingClientRect();b(u((a-i.left-i.width/2)/380),u((r-i.top-i.height/2)/260)),s=setTimeout(()=>{b(0,.05),s=setTimeout(()=>d&&this.at(...d),1500)},5200)},home(){d=null,clearTimeout(s),b(0,0)},end(){g=!0,clearTimeout(x),clearTimeout(s),cancelAnimationFrame(c)}}}const $=t=>{const n=t.mode==="light";return{"--veil":`color-mix(in srgb, ${n?t.text:"#01050D"} ${n?36:48}%, transparent)`,"--g":t.gold,"--g2":n?t.goldDeep||t.gold:`color-mix(in srgb, ${t.gold} 70%, #fff)`,"--b":t.blueBright,"--ok":t.positive,"--sf":`linear-gradient(${t.surfaceOver},${t.surfaceOver}),${t.page}`,"--bd":t.borderStrong,"--hair":t.border,"--tx":t.text,"--ts":t.textSoft,"--tm":t.muted,"--gt":t.goldText||t.gold,"--wash":t.rowHover,"--shade":n?"rgba(16,30,54,.30)":"rgba(0,0,0,.72)","--fb":y.body.fontFamily,"--fd":k()}},F=`
.tl{position:fixed;inset:0;z-index:1800;pointer-events:none}
.tl.up{z-index:2100}
.tl-veil,.tl-guard{position:absolute;inset:0}
.tl-guard{pointer-events:auto}
.tl-veil{background:var(--veil);opacity:0;transition:opacity .3s ease}
.tl.on .tl-veil{opacity:var(--deep,1)}
.tl-halo{position:absolute;left:0;top:0;opacity:0;transition:opacity .35s ease;will-change:transform}
.tl.on .tl-halo{opacity:1}
.tl.on .tl-halo[data-shut="1"]{opacity:0;transition-duration:.15s}
.tl-tap{position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--g) 46%,transparent),color-mix(in srgb,var(--g) 14%,transparent) 62%);box-shadow:0 0 0 2.5px var(--g2),0 0 22px 3px color-mix(in srgb,var(--g) 60%,transparent)}
.tl-foot{position:absolute;left:0;right:0;bottom:0;height:min(110px,46%);opacity:calc(var(--fade,0)*var(--deep,1));background:linear-gradient(transparent,var(--veil))}
.tl-rim{position:absolute;inset:-130px;-webkit-mask-image:linear-gradient(#000 calc(100% - 300px),rgb(0 0 0/calc(1 - var(--fade,0))) calc(100% - 140px));mask-image:linear-gradient(#000 calc(100% - 300px),rgb(0 0 0/calc(1 - var(--fade,0))) calc(100% - 140px))}
.tl-glow,.tl-pulse{position:absolute;inset:130px;border-radius:var(--r) var(--r) var(--q) var(--q)}
.tl-glow{box-shadow:0 0 0 1px color-mix(in srgb,var(--g) 30%,transparent),0 0 30px 2px color-mix(in srgb,var(--g) 40%,transparent),0 0 96px 8px color-mix(in srgb,var(--b) 30%,transparent);animation:tlBreathe 4.4s ease-in-out infinite}
@keyframes tlBreathe{0%,100%{opacity:.72}50%{opacity:1}}
.tl-ring{position:absolute;inset:128px;padding:2px;border-radius:calc(var(--r) + 2px) calc(var(--r) + 2px) calc(var(--q) + 2px) calc(var(--q) + 2px);background:linear-gradient(118deg,var(--g) 0,var(--g2) 24%,var(--b) 58%,var(--g) 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.tl-spark{position:absolute;left:-110px;top:-110px;width:220px;height:220px;background:radial-gradient(circle,#fff 0,#fff 14%,color-mix(in srgb,var(--g2) 80%,#fff) 30%,transparent 68%);will-change:transform}
.tl-pulse{opacity:0;box-shadow:0 0 0 2px var(--g2),0 0 22px 4px color-mix(in srgb,var(--g) 60%,transparent)}
.tl-sheen{position:absolute;inset:0;border-radius:var(--r) var(--r) var(--q) var(--q);overflow:hidden}
.tl-sheen i{position:absolute;inset:0;opacity:0;background:linear-gradient(105deg,transparent 32%,color-mix(in srgb,var(--g2) 26%,transparent) 48%,color-mix(in srgb,#fff 22%,transparent) 52%,transparent 68%)}

.tc{position:fixed;left:0;top:0;z-index:1900;pointer-events:none;outline:none;color:var(--tx);font-family:var(--fb);opacity:0;transition:transform .66s cubic-bezier(.22,.84,.2,1),opacity .28s ease;will-change:transform;-webkit-font-smoothing:antialiased}
.tc.up{z-index:2200}
.tc.on{opacity:1}
.tc-box{position:relative;overflow:hidden;pointer-events:auto;border-radius:22px;background:radial-gradient(260px 170px at 62px 8px,color-mix(in srgb,var(--g) 17%,transparent),transparent 72%),radial-gradient(420px 240px at 100% 100%,color-mix(in srgb,var(--b) 11%,transparent),transparent 70%),var(--sf);box-shadow:inset 0 0 0 1px var(--bd),0 2px 6px rgba(0,0,0,.12),0 34px 80px -22px var(--shade);transition:width .56s cubic-bezier(.22,.84,.2,1),height .56s cubic-bezier(.22,.84,.2,1)}
.tc-box::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,var(--g),color-mix(in srgb,var(--b) 85%,transparent) 55%,transparent)}
.tc-face{position:absolute;left:4px;top:-50px;z-index:2;pointer-events:none}
.tc-in{width:436px;padding:12px 20px 18px 22px;animation:tcTall .5s ease-out}
.w>.tc-in{animation-name:tcWide}
@keyframes tcTall{from{opacity:0}}
@keyframes tcWide{from{opacity:0}}
.tc-top{display:flex;align-items:center;gap:8px;min-height:32px;padding-left:112px}
.tc-part{font-size:12.5px;font-weight:650;color:var(--gt);white-space:nowrap}
.tc-of{font-size:12.5px;color:var(--tm);font-variant-numeric:tabular-nums;white-space:nowrap}
.tc-ic{width:32px;height:32px;display:grid;place-items:center;border:0;border-radius:10px;background:transparent;color:var(--tm);cursor:pointer;transition:background .15s,color .15s}
.tc-ic:hover,.tc-ic[aria-pressed=true]{background:var(--wash);color:var(--tx)}
.tc-ic[aria-pressed=true]{color:var(--gt)}
.tc-h{margin:0;padding-left:112px;min-height:44px;display:flex;align-items:center;font-family:var(--fd);font-size:23px;font-weight:620;line-height:1.16;letter-spacing:-.012em;text-wrap:balance}
.tc-p{margin:12px 0 0;font-size:16px;line-height:1.5;color:var(--ts);text-wrap:pretty}
.tc-p i,.tc-h i{font-style:normal;animation:tcWord .42s ease-out both;animation-delay:calc(var(--n)*17ms + 60ms)}
@keyframes tcWord{from{opacity:0}}
.tc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.tc-parts{display:flex;gap:8px;margin:17px 0 0}
.tc-parts button{flex:1 1 auto;border:0;background:none;padding:0 0 1px;font:550 12.5px/1.3 var(--fb);color:var(--tm);text-align:left;cursor:pointer;white-space:nowrap;transition:color .2s}
.tc-parts button:hover,.tc-parts button[data-now]{color:var(--tx)}
.tc-parts button[data-now]{font-weight:680}
.tc-parts b{display:block;height:4px;margin-top:6px;border-radius:4px;background:color-mix(in srgb,var(--tm) 26%,transparent);overflow:hidden}
.tc-parts b::after{content:"";display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,var(--g),var(--g2));transform:translateX(calc(var(--p)*1% - 100%));transition:transform .6s cubic-bezier(.22,.84,.2,1)}
.tc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:16px 0 0 -12px}
.tc-in.wide{width:700px;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:26px;padding:10px 16px 14px 24px}
.wide .tc-top{grid-area:1/1/2/3;align-self:start;justify-self:end;padding:6px 0 0}
.wide .tc-say{grid-area:1/1/2/3}
.wide .tc-h{min-height:46px;font-size:24px;padding:0 190px 0 108px}
.wide .tc-p{margin:5px 8px 0 0}
.wide .tc-parts{grid-area:2/1;align-self:center;gap:11px;margin-top:14px}
.wide .tc-foot{grid-area:2/2;justify-content:flex-end;margin-top:14px}
.wide .tf{margin-right:8px}
.alone .tc-top,.alone .tc-h{padding-left:0}
.pmo-touring [data-tour="assistant-launcher"]{background:var(--pmo-tour-page)!important;box-shadow:0 0 0 8px var(--pmo-tour-page)!important}
.tb{height:42px;padding:0 18px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:12px;border:0;font:650 15px/1 var(--fb);cursor:pointer;white-space:nowrap;transition:transform .16s cubic-bezier(.2,.8,.2,1),box-shadow .2s,background .2s,color .2s}
.tb:active{transform:scale(.965)}
.tb.go{color:#1B1204;background:linear-gradient(180deg,color-mix(in srgb,var(--g) 72%,#fff),var(--g));box-shadow:0 8px 22px -8px color-mix(in srgb,var(--g) 80%,transparent),inset 0 1px 0 rgba(255,255,255,.55)}
.tb.go:hover{transform:translateY(-1px);box-shadow:0 12px 28px -8px var(--g),inset 0 1px 0 rgba(255,255,255,.6)}
.tb.by{background:transparent;color:var(--ts)}
.tb.by:hover{background:var(--wash);color:var(--tx)}
.tb:focus-visible,.tc-ic:focus-visible,.tc-parts button:focus-visible,.th-q:focus-visible{outline:2px solid var(--b);outline-offset:2px}
.tb[disabled]{opacity:.38;cursor:default;pointer-events:none}
.tc-wave{display:inline-flex;gap:2.5px;align-items:center;height:14px}
.tc-wave i{width:2.5px;height:14px;border-radius:2px;background:var(--g);animation:tcWave .9s ease-in-out infinite}
.tc-wave i:nth-child(2){animation-delay:.18s}.tc-wave i:nth-child(3){animation-delay:.36s}.tc-wave i:nth-child(4){animation-delay:.1s}
@keyframes tcWave{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}

.th{position:fixed;left:50%;top:50%;z-index:1900;width:min(780px,calc(100vw - 48px));pointer-events:auto;outline:none;color:var(--tx);font-family:var(--fb);-webkit-font-smoothing:antialiased}
.th-box{position:relative;padding:112px 40px 30px;border-radius:30px;text-align:center;background:radial-gradient(460px 260px at 50% 0,color-mix(in srgb,var(--g) 20%,transparent),transparent 72%),radial-gradient(640px 300px at 50% 112%,color-mix(in srgb,var(--b) 18%,transparent),transparent 72%),var(--sf);box-shadow:inset 0 0 0 1px var(--bd),0 50px 120px -30px var(--shade)}
.th-box::before{content:"";position:absolute;left:12%;right:12%;top:0;height:2px;background:linear-gradient(90deg,transparent,var(--g) 30%,var(--b) 70%,transparent)}
.th-face{position:absolute;left:50%;top:-86px;transform:translateX(-50%);z-index:2;pointer-events:none}
.th h2{margin:0;font-family:var(--fd);font-weight:620;font-size:34px;line-height:1.14;letter-spacing:-.016em;text-wrap:balance}
.th p{margin:12px auto 0;max-width:560px;font-size:17px;line-height:1.52;color:var(--ts);text-wrap:balance}
.th p b{color:var(--tx);font-weight:650}
.th-way{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin:30px 0 0;padding:0}
.th-stop{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}
.th-stop+.th-stop::before{content:"";position:absolute;top:26px;right:calc(50% + 33px);width:calc(100% - 60px);height:2px;border-radius:2px;background:linear-gradient(90deg,color-mix(in srgb,var(--g) 65%,transparent),color-mix(in srgb,var(--b) 55%,transparent));opacity:.55}
.th-ic{position:relative;width:54px;height:54px;margin-bottom:8px;display:grid;place-items:center;border-radius:17px;color:var(--c);background:color-mix(in srgb,var(--c) 15%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 42%,transparent)}
.th-ic::after{content:"";position:absolute;inset:-4px;border-radius:21px;box-shadow:0 0 0 1.5px var(--c),0 0 24px 2px color-mix(in srgb,var(--c) 60%,transparent);opacity:0;animation:thLit var(--all) ease-in-out infinite;animation-delay:calc(var(--n)*.62s)}
@keyframes thLit{0%{opacity:0}7%{opacity:1}22%,100%{opacity:0}}
.th-stop strong{font-size:14.5px;font-weight:660}
.th-stop span{font-size:12.8px;line-height:1.36;color:var(--tm);text-wrap:balance}
.th-foot{display:flex;justify-content:center;align-items:center;gap:12px;margin-top:28px}
.th-foot .tb{height:48px;padding:0 28px;font-size:16px;border-radius:14px}
.th-note{margin-top:14px;font-size:13.5px;color:var(--tm);display:flex;justify-content:center;align-items:center;gap:6px}
.th-qs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:26px 0 0}
.th-q{padding:14px 14px;border:0;border-radius:15px;background:color-mix(in srgb,var(--b) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--b) 30%,transparent);color:var(--tx);font:560 14.5px/1.35 var(--fb);text-align:left;cursor:pointer;text-wrap:balance;transition:transform .18s cubic-bezier(.2,.8,.2,1),background .2s,box-shadow .2s}
.th-q:hover{transform:translateY(-2px);background:color-mix(in srgb,var(--g) 16%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--g) 60%,transparent)}
.tl-pool{position:absolute;left:50%;top:50%;width:1500px;height:1100px;margin:-550px 0 0 -750px;background:radial-gradient(closest-side,color-mix(in srgb,var(--g) 17%,transparent),color-mix(in srgb,var(--b) 9%,transparent) 48%,transparent);animation:tlPool 17s ease-in-out infinite alternate;opacity:0;transition:opacity .6s ease}
.tl.on .tl-pool{opacity:1}
@keyframes tlPool{0%{transform:translate3d(-26%,-10%,0)}50%{transform:translate3d(8%,14%,0)}100%{transform:translate3d(27%,-8%,0)}}

.tf{margin:14px 0 0;padding:12px 13px;border-radius:14px;background:color-mix(in srgb,var(--b) 8%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--b) 24%,transparent);display:grid;gap:9px}
.tf-row{display:flex;align-items:center;gap:7px;font-size:13px;color:var(--ts)}
.tf-row>em{font-style:normal;flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tf-chip{position:relative;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:600;color:var(--tm);box-shadow:inset 0 0 0 1px var(--bd);white-space:nowrap}
.tf-chip::after{content:attr(data-w);position:absolute;inset:0;display:grid;place-items:center;border-radius:999px;background:var(--c);color:var(--ink);opacity:0;animation:tfOn 7.2s ease-in-out infinite;animation-delay:var(--d)}
@keyframes tfOn{0%{opacity:0;transform:scale(.86)}5%,78%{opacity:1;transform:none}88%,100%{opacity:0}}
.tf-bar{flex:1;height:8px;border-radius:8px;overflow:hidden;background:color-mix(in srgb,var(--tm) 24%,transparent)}
.tf-bar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,var(--b),var(--ok));animation:tfBar 7.2s cubic-bezier(.3,.7,.2,1) infinite}
@keyframes tfBar{0%,24%{transform:translateX(-100%)}48%,84%{transform:translateX(-34%)}100%{transform:translateX(-100%)}}
.tf-send{padding:5px 13px;border-radius:9px;background:var(--g);color:#1B1204;font-size:12.5px;font-weight:680;animation:tfSend 7.2s ease-in-out infinite}
@keyframes tfSend{0%,58%{opacity:.4}64%{opacity:1;transform:scale(1)}68%{transform:scale(.93)}72%,84%{opacity:1;transform:none}100%{opacity:.4}}

@media (prefers-reduced-motion:reduce){
.tl-glow,.tl-pool,.tc-wave i,.th-ic::after,.tc-p i,.tc-h i,.tf-chip::after,.tf-bar i,.tf-send{animation:none!important}
.tf-bar i{transform:translateX(-34%)}
.tc-in{animation:none!important}
.tc,.tc-box,.tc-parts b::after,.tb,.th-q{transition:opacity .15s ease!important}
.tl-pool{transform:none}
}
`;export{F as d,q as m,$ as t};
