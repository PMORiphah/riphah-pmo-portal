import"./living-DuGU7C9W.js";const u=(o,a,t="100 900",p="normal")=>({family:o,url:`/riphah-pmo-portal/preview/themes/fonts/${a}`,weight:t,style:p});function f({calm:o}){if(o||!matchMedia("(pointer: fine)").matches)return;const a=document.documentElement;let t=0,p=null,n=null,r=null;const l=()=>{t=0;const e=p;if(!e)return;a.style.setProperty("--px",(e.clientX/innerWidth).toFixed(3)),a.style.setProperty("--py",(e.clientY/innerHeight).toFixed(3));const m=e.target&&e.target.closest?e.target:null,i=m&&m.closest("[data-tour='hero'],[data-tour='projects-hero'],[data-login]");if(i){const d=i.getBoundingClientRect();i.style.setProperty("--lx",Math.round(e.clientX-d.left)+"px"),i.style.setProperty("--ly",Math.round(e.clientY-d.top)+"px"),i.setAttribute("data-lit","")}r&&r!==i&&r.removeAttribute("data-lit"),r=i;const s=m&&m.closest("[data-sidebar],#pmo-bottom-tabs");if(s){const d=s.getBoundingClientRect();s.style.setProperty("--sy",Math.round(e.clientY-d.top)+"px"),s.style.setProperty("--sx",Math.round(e.clientX-d.left)+"px"),s.setAttribute("data-near","")}n&&n!==s&&n.removeAttribute("data-near"),n=s},c=e=>{p=e,t||(t=requestAnimationFrame(l))};addEventListener("pointermove",c,{passive:!0}),document.addEventListener("pointerleave",()=>{n&&n.removeAttribute("data-near"),r&&r.removeAttribute("data-lit"),n=r=null},{passive:!0})}function h(o,a){const t=`html[data-theme="${o}"]`;return`
/* today's decoration makes way for the theme's own */
${t} .pmo-aurora, ${t} .pmo-drift, ${t} .pmo-worldlight, ${t} [data-arch], ${t} [data-ribbon] { display: none !important; }
${t} .pmo-scan:not([data-tour="hero"] > .pmo-scan) { display: none !important; }
${t} [data-tour="hero"] > svg[aria-hidden="true"] { display: none !important; }
/* today's endless loops stop: the theme carries the motion, on the compositor */
/* (the assistant's face keeps moving while it is thinking or speaking: a frozen robot read as a stalled answer) */
${t} .pmo-breathe, ${t} .pmo-awaiting, ${t} .pmo-sheen, ${t} .pmo-mote, ${t} .av-root:not(.is-thinking) .av-aura, ${t} .av-root:not(.is-thinking) .av-aura2, ${t} svg .pmo-live-dot { animation: none !important; }
${t} .av-root:not(.is-thinking):not(.is-speaking):not(:hover):not(:focus-within) * { animation-play-state: paused !important; }
/* the verdict still breathes, but as a soft halo behind it that only fades and scales (compositor), instead of a
   filter on the text that forced a full repaint and layout every frame */
${t} .pmo-verdict, ${t} .pmo-hot .pmo-verdict { animation: none !important; will-change: auto !important; position: relative; isolation: isolate; }
${t} .pmo-verdict::before { content: ""; position: absolute; inset: -10px -22px; z-index: -1; pointer-events: none; border-radius: 999px;
  background: radial-gradient(closest-side, var(--vg, rgba(224,169,74,0.5)), transparent); opacity: .25; animation: thVerdict 3.6s ease-in-out infinite; will-change: opacity, transform; }
${t} .pmo-hot .pmo-verdict::before { animation-duration: 1.4s; }
@keyframes thVerdict { 0%, 100% { opacity: .2; transform: scale(.95) } 50% { opacity: .55; transform: scale(1.05) } }
/* tooltips and floating panels are solid in every theme */
${t} [role="tooltip"] { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background-color: ${a.tip} !important; }

/* sidebar: its own material, layered art behind the navigation */
/* (the sidebar and the hero become their own layers so the art can sit behind the content; each is lifted above the
   page that follows it, so hover cards that open from inside them still float over everything, as before) */
${t} [data-sidebar] { isolation: isolate; z-index: 70; }
${t} [data-sidebar]::before, ${t} [data-sidebar]::after { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: -1; }
${t} [data-sidebar]::after { will-change: transform, opacity; }
/* the active item */
${t} [data-sidebar] [data-nav][aria-current="page"] { background: ${a.navActive} !important; box-shadow: ${a.navShadow||"none"} !important; color: ${a.navOn} !important; ${a.navExtra||""} }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { background: ${a.rail} !important; box-shadow: ${a.railGlow||"none"} !important; ${a.railExtra||""} }
${t} [data-sidebar] [data-nav][aria-current="page"] > div { background: ${a.tile} !important; ${a.tileExtra||""} }
${t} [data-sidebar] [data-nav][aria-current="page"] > div svg { stroke: ${a.icon} !important; ${a.iconExtra||""} }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { background: ${a.hoverTile||"transparent"} !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div svg { stroke: ${a.hoverIcon} !important; }
${t} [data-sidebar] [data-nav] > div svg { transition: stroke .2s ease, filter .9s ease; }
/* phone tab bar: the same material */
${t} #pmo-bottom-tabs { overflow: hidden; isolation: isolate; ${a.tabExtra||""} }
${t} #pmo-bottom-tabs::before { content: ""; position: absolute; inset: 0; pointer-events: none; z-index: -1; ${a.tabArt||""} }
${t} #pmo-bottom-tabs button.pmo-hot { color: ${a.tabOn} !important; }
${t} #pmo-bottom-tabs button.pmo-hot svg { stroke: ${a.tabOn} !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { background: ${a.tabOn} !important; box-shadow: 0 0 8px ${a.tabOn} !important; animation: none !important; }
/* the hero: art and the moment sit behind the figures, never on them */
/* (the dashboard hero's own first layer, .pmo-scan, carries the art and the moment, so they paint under every figure
   without making the hero a separate layer: hover cards that open from it still float over the sticky tabs) */
${t} [data-tour="hero"] > .pmo-scan::before, ${t} [data-tour="hero"] > .pmo-scan::after { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; height: auto; animation: none; background: none; }
${t} [data-tour="hero"] > .pmo-scan::before { will-change: transform; }
${t} [data-tour="projects-hero"]::before { content: ""; position: absolute; inset: 0; pointer-events: none; }
/* sign-in page: the theme's light over the campus photograph */
${t} [data-login]::after { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; }

/* reduced motion: the still frame, no moments */
${t}[data-calm] *, ${t}[data-calm] *::before, ${t}[data-calm] *::after { animation-duration: 1ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
@media (forced-colors: active) {
  ${t} [data-sidebar]::before, ${t} [data-sidebar]::after, ${t} [data-tour="hero"] > .pmo-scan,
  ${t} [data-tour="projects-hero"]::before, ${t} #pmo-bottom-tabs::before, ${t} [data-login]::after,
  ${t} [data-sidebar] [data-tour="brand"]::before, ${t} [data-sidebar] [data-tour="brand"]::after, ${t} [data-sidebar] [data-tour="account-tools"]::before { display: none !important; }
}
@media print {
  ${t} [data-tour="hero"] > .pmo-scan, ${t} [data-tour="projects-hero"]::before { display: none !important; }
  ${t} body { background: #fff !important; }
}
`}function $(o,a){const t=`html[data-theme="${o}"]`;return h(o,a)+`
/* 2.0: the projects strip's art layer is always on; each theme sets its own strength */
${t} [data-tour="projects-hero"]::before { opacity: 1; transition: none; }
/* 2.0: chart tooltips are solid */
${t} .recharts-tooltip-wrapper > div { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
`}export{$ as c,u as f,f as p};
