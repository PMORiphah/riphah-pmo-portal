import{c as Ft,f as xt}from"./kit2-CPpzmWiZ.js";import{l as At,b as St,s as wt,c as kt,e as Et,f as vt,g as Ct,r as Mt}from"./monsoonRoad-D7V8Q2P9.js";import{a as Bt,b as Dt,e as jt,l as Rt}from"./living-DuGU7C9W.js";const at="cubic-bezier(.22,1,.36,1)",Ot=(D,t=0,h=1)=>D<t?t:D>h?h:D,yt=(D,t)=>{const h=document.createElement("canvas");return h.width=Math.max(1,Math.round(D)),h.height=Math.max(1,Math.round(t)),h};let ut=null;function Pt(){if(ut)return ut;const D="signal",t=`html[data-theme="${D}"]`,h="#060F28",V="#081433",Y="#081433",R="#0F1D3D",E="#15274F",Q="#1C3262",W="#122347",J="#0A1630",O="#7ED8F2",q="#B4ECFB",I="#FFCB6B",Z="#6DB3FF",mt="#45E39A",ft="#4FE6EE",B="#B896FF",et="#F6F9FF",K="#D8E2F5",z="#BCCAE6",N="#A9B9DA",_="#FFAE3D",ct=y=>`rgba(255,255,255,${y})`,l=y=>`rgba(150,196,255,${y})`,X=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi]:not(.ds-kcard) > div`,gt=(y,st)=>y.split(", ").map(ht=>ht+st).join(", "),$t="linear-gradient(180deg, #17305F 0%, #11234A 46%, #0E1B3A 100%)",ot=`inset 0 1px 0 rgba(200,226,255,.22), inset 0 0 0 1px ${l(.2)}, 0 16px 28px -20px rgba(2,7,28,.7)`,bt="inset 0 1px 0 rgba(255,226,170,.5), inset 0 0 0 1px rgba(255,190,96,.62), 0 18px 30px -18px rgba(2,7,28,.7)",rt=`${t} div:has(> [data-tour="detail-hero"])`,U="'Geist','Inter',system-ui,sans-serif",nt="'Geist Mono',ui-monospace,monospace",it=['[data-br="hero"]','[data-pa="hero"]','[data-pp="hero"]','[data-pt="hero"]'].map(y=>`${t} ${y}`);return ut={key:D,name:"Monsoon",mode:"dark",group:"2.0",blurb:"Rain on night glass and warm lamplight. The budget runs through the year as a river.",swatch:{side:Y,page:h,hero:"#0F1D3D",accent:O,line:I},fonts:[xt("Monsoon Blank","v2/signal-blank.woff2","100 900"),xt("Geist","v2/signal-geist.woff2","100 900"),xt("Geist Mono","v2/signal-geist-mono.woff2","100 900")],font:{display:U,body:U,mono:nt},type:{display:{fontWeight:680,letterSpacing:"-0.01em"},h1:{fontWeight:660,letterSpacing:"-0.01em"},h2:{fontWeight:650,letterSpacing:"-0.01em"},h3:{fontWeight:650},metricXL:{fontWeight:680,letterSpacing:"0",fontKerning:"none",fontVariantNumeric:"proportional-nums lining-nums"},metric:{fontWeight:680,letterSpacing:"0",fontKerning:"none",fontVariantNumeric:"proportional-nums lining-nums"},metricSm:{fontWeight:660,letterSpacing:"0",fontKerning:"none",fontVariantNumeric:"proportional-nums lining-nums"},body:{fontWeight:500},bodySm:{fontWeight:500,fontSize:12.5},caption:{fontWeight:500,fontSize:12},label:{fontWeight:700,fontSize:11,letterSpacing:"0.05em"},mono:{fontSize:12,letterSpacing:"0"}},r:{sm:8,md:12,lg:16,xl:20},brand:{navy:"#17294F",navyDeep:"#0A1630",blue:O,blueBright:Z,gold:I,goldDeep:"#D9A64E",goldText:I},data:{positive:mt,info:Z,warning:_,danger:"#FF7F74",neutral:z,violet:B,cyan:ft},tokens:{page:V,pageAlt:h,surface:R,surfaceRaised:E,surfaceHi:Q,surfaceFloat:W,surfaceOver:W,glass:W,sidebar:Y,sidebarFg:"#E6ECF5",sidebarFgSoft:"#C6D4EE",sidebarFgOn:"#FFFFFF",sidebarName:"#E6ECF5",sidebarBorder:l(.16),sidebarHover:"rgba(126,216,242,.08)",sidebarLogoFilter:"brightness(0) invert(1)",header:"#081433",border:l(.16),borderStrong:l(.3),borderAccent:"rgba(126,216,242,.42)",text:et,textSoft:K,muted:z,dim:N,onAccent:"#041219",inputBg:J,inputBorder:l(.3),inputFocus:O,rowAlt:"transparent",rowHover:"rgba(255,176,72,.06)",rowActive:"rgba(126,216,242,.10)",shadowSm:"0 1px 2px rgba(0,0,0,.5)",shadow:`inset 0 1px 0 rgba(200,226,255,.18), 0 0 0 1px ${l(.18)}, 0 16px 28px -20px rgba(2,7,28,.7)`,shadowLg:`inset 0 1px 0 rgba(200,226,255,.22), 0 0 0 1px ${l(.26)}, 0 30px 60px -26px rgba(2,7,28,.8)`,glowSoft:y=>`0 0 0 1px ${y}40, 0 10px 26px -12px ${y}66`,glowRingHover:y=>`0 0 0 1px ${y}66, 0 14px 30px -12px ${y}66`,wash:"14",washStrong:"24",badge:"22",ring:"4D",glow:"38",goldText:I,cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"#081433",heroBorder:l(.22),heroFg:et,heroFgSoft:K,heroFgMuted:z,heroFgDim:N,heroDivider:l(.24),heroAccent:"#FFFFFF",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:O,blueBright:q,gold:I},css:Ft(D,{tip:W,navActive:"linear-gradient(90deg, rgba(126,216,242,.20), rgba(126,216,242,.07))",navShadow:"inset 0 0 0 1px rgba(126,216,242,.34), inset 0 1px 0 rgba(200,240,255,.16)",navOn:"#FFFFFF",rail:O,railGlow:"0 0 10px rgba(126,216,242,.8)",tile:"transparent",icon:q,hoverIcon:"#D8F2F9",hoverTile:"transparent",tabOn:q,tabArt:""})+Dt(D,{see:{shell:"transparent",page:"transparent"},tilt:!1})+jt(D,{rise:10,ms:640,step:45,ease:at})+`
/* ── ground: deep midnight, a little light from the street at the top ── */
${t} body { background: radial-gradient(46% 120px at 74% 100%, rgba(255,164,64,.10), rgba(255,164,64,0)), radial-gradient(34% 110px at 40% 100%, rgba(64,214,235,.075), rgba(64,214,235,0)), radial-gradient(1200px 620px at 78% -120px, #112A60 0%, rgba(17,42,96,0) 70%), linear-gradient(180deg, #091639 0%, #081433 46%, ${h} 100%) fixed !important; font-weight: 500; }
@media (max-width: 719px) { ${t} body { background: linear-gradient(180deg, #0A193E 0%, #081433 420px, ${h} 100%) !important; } }
${t} .pmo-grid { display: none !important; }
${t} { font-variant-ligatures: no-contextual no-discretionary-ligatures; font-feature-settings: "liga" 0; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; --edge: ${l(.17)}; --ms-city: none; --ms-side: none; }
:where(${t}) :where(button, input, select, textarea) { font-family: ${U}; font-weight: 500; }   /* controls without a face of their own speak in the theme's, not the browser's */
${t} ::selection { background: rgba(126,216,242,.4); color: #FFFFFF; }
${t} ::placeholder { color: ${N} !important; opacity: 1 !important; }
/* the smallest type in the portal is 11.5 px here (labels in capitals 11) */
${t} [style*="font-size: 8.5px"], ${t} [style*="font-size: 9px"], ${t} [style*="font-size: 9.5px"], ${t} [style*="font-size: 10px"], ${t} [style*="font-size: 10.5px"], ${t} [style*="font-size: 11px"] { font-size: 11.5px !important; letter-spacing: .005em !important; }
${t} [style*="text-transform: uppercase"][style*="font-size: 1"], ${t} [style*="text-transform: uppercase"][style*="font-size: 9"] { font-size: 11px !important; font-weight: 700 !important; letter-spacing: .05em !important; }
${t} [data-tour="hero"] > .pmo-scan > canvas, ${t} [data-tour="projects-hero"] > canvas, ${rt} > canvas { animation: msIn .5s ease-out both; }
@keyframes msIn { from { opacity: 0 } }
/* the strip arrives once: without this the app's own arrival would play again when the theme's has ended */
${t}:not([data-enter]) [data-tour="projects-hero"], ${t}:not([data-enter]) [data-tour="detail-hero"] { animation: none !important; }

/* ── sidebar: the same pane, rain along its frame ── */
${t} [data-sidebar] { background: var(--ms-side) left bottom / 288px auto no-repeat, radial-gradient(130% 70px at 42% 100%, rgba(255,160,56,.17), rgba(255,160,56,0)), linear-gradient(180deg, #0B1838, #081230 46%, #060E22) !important; border-right: none !important; box-shadow: inset -1px 0 0 ${l(.2)}, 14px 0 30px -22px rgba(2,7,28,.7) !important; }
${t} [data-sidebar]::before, ${t} [data-sidebar]::after { display: none; }
${t} [data-sidebar] [data-nav] { position: relative; font-weight: 550 !important; transition: background-color .4s ${at}, color .25s ease !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]) { color: #DCE6F8 !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: rgba(126,216,242,.08) !important; color: #FFFFFF !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 8px !important; bottom: 8px !important; border-radius: 3px !important; }
${t} [data-sidebar] [data-nav] svg { color: #A9C0E8; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${E} !important; border-color: ${l(.36)} !important; color: #FFFFFF !important; }
${t} [data-tour="account-tools"] { background: rgba(6,14,34,.62) !important; }
${t} [data-tour="account-tools"] [data-acct-avatar] { background: linear-gradient(180deg, #C9F2FF, ${O} 60%, #48A9CE) !important; color: #04141F !important; box-shadow: 0 0 0 2px #081433, 0 0 0 3px rgba(126,216,242,.5) !important; font-family: ${U} !important; font-weight: 700 !important; }
${t} [data-role-label] { color: #E4F7FD !important; background: rgba(126,216,242,.18) !important; box-shadow: inset 0 0 0 1px rgba(126,216,242,.36); }
${t} [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: ${_} !important; }

/* ── phone tab bar: plain midnight, one bright hairline ── */
${t} #pmo-bottom-tabs { background: linear-gradient(180deg, #0C1A40, #081230) !important; border-top: none !important; box-shadow: 0 -1px 0 ${l(.42)}, 0 -14px 30px -18px rgba(2,7,28,.8) !important; }
${t} #pmo-bottom-tabs::before { background: none; }
${t} #pmo-bottom-tabs button { color: #C6D4EE !important; font-weight: 600 !important; }
${t} #pmo-bottom-tabs button.pmo-hot { color: ${q} !important; }
${t} #pmo-bottom-tabs button span[aria-label$=" new"] { min-width: 19px !important; height: 19px !important; line-height: 19px !important; padding: 0 5px !important; box-sizing: border-box !important; top: -9px !important; right: -15px !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 0 0 3px 3px !important; background: ${O} !important; box-shadow: 0 0 10px rgba(126,216,242,.8) !important; }
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,8,22,.66) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar ── */
${t} [data-topbar] { background: linear-gradient(180deg, #0D1D43, #0A1737) !important; border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: ${l(.22)}; }
${t} [data-tour="page-title"] { font-weight: 680 !important; letter-spacing: -0.01em !important; }
${t} [data-topbar] button, ${t} [data-topbar] input { background-color: ${E} !important; border-color: ${l(.24)} !important; color: ${et} !important; }
${t} [data-topbar] button:hover { background-color: ${Q} !important; border-color: ${l(.4)} !important; }
${t} [data-pt="toolbar"] { background: #0A1838 !important; }

/* ── the dashboard header: the night itself ── */
${t} [data-tour="hero"] { background: radial-gradient(34% 58% at 41% 66%, rgba(255,168,84,.11), rgba(255,168,84,0)), linear-gradient(180deg, #081533 0%, #10244F 63%, #0B1A3C 66%, #071230 100%) !important; border-color: ${l(.26)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.20), 0 24px 50px -30px rgba(2,7,28,.8) !important; }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] .pmo-verdict { font-weight: 700 !important; letter-spacing: -0.015em !important; white-space: nowrap; }
${t} [data-tour="hero-cpi-hint"], ${t} [data-tour="hero-spi-hint"] { line-height: 1.35 !important; }
/* two calm lines, "Schedule performance" / "14 of 48 projects": the middle dot between them has no ink (its own one-glyph face) */
${t} [data-tour="hero-cpi-hint"], ${t} [data-tour="hero-spi-hint"] { font-family: 'Monsoon Blank', ${U} !important; }
@media (min-width: 900px) { ${t} [data-tour="hero-cpi-hint"] { max-width: 116px; } ${t} [data-tour="hero-spi-hint"] { max-width: 140px; } }
@media (max-width: 899px) { ${t} [data-tour="hero-cpi-hint"] { max-width: 116px; } ${t} [data-tour="hero-spi-hint"] { max-width: 142px; } }
/* figures: no tightening anywhere, so the point in 447.5M is always clear */
${t} [style*="letter-spacing: -0.02"], ${t} [style*="letter-spacing: -0.03"], ${t} [style*="letter-spacing: -0.04"], ${t} [style*="letter-spacing: -0.015"], ${t} [style*="letter-spacing: -0.5px"], ${t} [style*="letter-spacing: -0.3px"] { letter-spacing: 0 !important; font-kerning: none; }
@media (min-width: 900px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 35px !important; } ${t} [data-tour="hero"] { padding-bottom: 72px !important; padding-top: 18px !important; } }
@media (min-width: 900px) and (max-width: 1420px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; } }
${t} .pmo-verdict::before { display: none; }
${t} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${t} [data-tour="hero"] div { text-shadow: none !important; }

/* ── windows: the Projects strip and the project header ── */
${t} [data-tour="projects-hero"], ${rt} { background: #081433 !important; border-color: ${l(.26)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.18), 0 20px 40px -30px rgba(2,7,28,.7) !important; transform: none !important; isolation: isolate; }
${t} [data-tour="projects-hero"] > *:not(canvas), ${rt} > *:not(.pmo-drift):not(canvas) { position: relative; }
${t} [data-tour="projects-hero"]::before, ${t} [data-tour="projects-hero"]::after { content: none !important; }

/* ── cards: midnight glass one clear step above the page, a bright hairline, light on the top edge ── */
${X} { background: ${$t} !important; border-color: transparent !important; isolation: isolate; transform: none !important; box-shadow: ${ot} !important; }
${gt(X,"::before")}, ${gt(X,"::after")} { display: none !important; }
${t} [data-tour="kpi-strip"] > div > div[data-spot], ${t} [data-tour="health-cards"] > div > div[data-spot], ${t} [data-kpi] > div[data-spot] { box-shadow: ${bt} !important; }
${t} .pmo-near > .pmo-cursor-light, ${t} .pmo-near > .pmo-sheen { display: none !important; }
${t} [data-ms-slab] { box-shadow: ${ot} !important; border-color: transparent !important; }
${t} [data-ms-slab]:not([style*="gradient"]) { background-image: linear-gradient(180deg, rgba(120,170,255,.085), rgba(120,170,255,0) 150px) !important; }
/* the AI cards: gold light on the left, no violet mist */
${t} .ai-card, ${t} [data-ai-briefing] { background: linear-gradient(180deg, #162B58, #0F1D3D) padding-box, linear-gradient(100deg, rgba(255,190,90,.9), rgba(126,216,242,.45) 42%, ${l(.22)}) border-box !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.12), 0 18px 34px -26px rgba(2,7,28,.7) !important; }
${t} .aib-aurora { display: none !important; }
${t} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 50% 42%, #FFE7B4 0, #FFC052 46%, #F08A1C 100%) !important; box-shadow: 0 0 0 3px rgba(255,174,61,.18), 0 0 22px rgba(255,160,40,.45) !important; }
${t} [data-ai-briefing-line] > span:first-child svg { color: #3A1B00 !important; stroke: #3A1B00 !important; }
/* KPI labels are never cut: the icon sits above the label (the label gets the card's whole width) and the pencil floats
   in the corner, shown on hover / focus (always on touch) */
${t} [data-kpi] .pmo-near { padding-left: 16px !important; padding-right: 14px !important; }
${t} [data-kpi] .pmo-near > div[style*="space-between"] { align-items: flex-start !important; }
${t} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child { flex-direction: column; align-items: flex-start !important; gap: 9px !important; flex: 1 1 auto; min-width: 0; }
${t} [data-kpi] .pmo-near > div[style*="space-between"] > div:first-child > div[title] { font-size: 11px !important; letter-spacing: .03em !important; line-height: 1.25 !important; overflow-wrap: normal; word-break: keep-all; }
${t} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "] { position: absolute !important; top: 12px; right: 10px; width: 26px !important; height: 26px !important; z-index: 2; background: ${Q} !important; border-color: ${l(.24)} !important; }
@media (hover: hover) and (pointer: fine) {
  ${t} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "][style*="opacity: 0.4"] { opacity: 0 !important; }
  ${t} [data-kpi] .pmo-near > div[style*="space-between"] > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
  /* row actions wait for the row's hover (or keyboard focus) instead of sitting at 40 % on every row */
  ${t} td > div[style*="opacity: 0.4"] { opacity: 0 !important; }
  ${t} td > div[style*="opacity: 0.4"]:focus-within { opacity: 1 !important; }
}
/* the card hint "View projects" reads at rest (the app dims it to 55 %) */
${t} .pmo-near > div[style*="opacity: 0.55"], ${t} .pmo-near button[data-opens][style*="opacity: 0.55"] { opacity: 1 !important; }
@media (max-width: 1400px) { ${t} [data-kpi] .pmo-near > div[style*="white-space: nowrap"][style*="font-size: 30px"] { font-size: 26px !important; } }
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 12px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(116px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: #17305F !important; border: 1px solid ${l(.36)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.2), 0 20px 44px -16px rgba(2,7,28,.8) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} button { transition: scale .3s ${at}, background-color .2s, color .2s, border-color .2s, box-shadow .3s !important; }
${t} button:active { scale: .975; }
${t}[data-calm] button:active { scale: none; }
/* primary buttons: ice light with dark ink (the app writes white on them) */
${t} button[style*="background: rgb(126, 216, 242)"]:not(.ds-grow), ${t} button[style*="background: rgb(109, 179, 255)"]:not(.ds-grow) { background: linear-gradient(180deg, #B4ECFB, #6FCDEB) !important; color: #03131F !important; font-weight: 650 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.7), 0 8px 20px -10px rgba(126,216,242,.8) !important; }
${t} button[style*="background: rgb(126, 216, 242)"] span, ${t} button[style*="background: rgb(109, 179, 255)"] span { color: #03131F !important; }
/* gold buttons, badges and switches: a lamp, lit from above */
${t} button[style*="background: rgb(255, 203, 107)"]:not(.ds-grow), ${t} span[style*="background: rgb(255, 203, 107)"][style*="border-radius: 999px"] { background: linear-gradient(180deg, #FFD88A, #FFB740) !important; color: #2A1500 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.65); }
${t} button[style*="background: rgb(255, 203, 107)"]:not(.ds-grow) span { color: #2A1500 !important; }
/* gauges: blue glass, only the part reached is lit */
${t} .pmo-page svg[aria-label*="gauge"] path[opacity="0.28"] { stroke: transparent; }
${t} .pmo-page svg[aria-label*="gauge"] path[stroke="rgba(255,255,255,0.12)"] { stroke: rgba(150,196,255,.20); }
${t} [data-tour="hero"] svg[role="img"] path[stroke-opacity="0.26"], ${t} [data-tour="hero"] svg[role="img"] path[stroke-opacity="0.12"] { stroke: #96C4FF; stroke-opacity: .20; }
/* the risk matrix: midnight glass, each cell tinted and edged in its own pure light */
${t} [data-cell] { background: linear-gradient(0deg, var(--near-light, transparent), transparent 62%), #11244F !important; }
${t} [data-cell] span { text-shadow: none !important; }
@supports (color: rgb(from red r g b / 1)) { ${t} [data-cell] { border-color: rgb(from var(--near-light) r g b / .72) !important; } }
/* reasons, notes and warnings: midnight glass; the colour is the light of the dot and the edge, never a brown wash */
${t} .pmo-page button.pmo-reason.pmo-focusable.pmo-btn[style][type] { background: #12244E !important; box-shadow: none !important; }
${t} .pmo-page button.pmo-reason.pmo-focusable.pmo-btn[style][type]:hover { background: #1A3267 !important; }
${t} .pmo-page :is(div, span)[style*="background: rgba(255, 174, 61, 0."][style*="padding"] { background: #12244F !important; border-color: rgba(255,174,61,.55) !important; }
${t} .pmo-page :is(div, span)[style*="background: rgba(255, 127, 116, 0."][style*="padding"] { background: #12244F !important; border-color: rgba(255,127,116,.55) !important; }
/* a project's four figures under its bar: two and two, or all in one line */
@media (min-width: 720px) and (max-width: 1699px) { ${t} [data-money-bar] > div:last-child { display: grid !important; grid-template-columns: repeat(2, max-content); gap: 4px 22px !important; } }
@media (min-width: 1700px) { ${t} [data-money-bar] > div:last-child { flex-wrap: nowrap !important; } }
/* the tab strip lies on the page: only its hairline. On a project's page it stays pinned and takes the page's own midnight */
${t} [data-tour="tab-strip"] { background: transparent; border-radius: 0; border-bottom-color: ${l(.22)} !important; box-shadow: none; }
${t} [data-tabstrip] > .pmo-tabs-clip { background: linear-gradient(#0A1839, #0A1839) 0 0 / 100% calc(100% - 10px) no-repeat !important; }
${t} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${E} !important; }
/* inside a card there is nothing to hide from: rows and links lie straight on the card */
${t} .pmo-page [data-ms-slab] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; }
/* tinted (accent) buttons: an opaque base, the tint drawn on top from the button's own ink */
${t} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(8, 20, 51"]) { background: ${J} !important; box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 15%, transparent) !important; }
${t} .pmo-page button[style*="background: rgba("]:not([data-tab]):not(.ds-kcard):not([style*="background: rgba(8, 20, 51"]):hover { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 24%, transparent) !important; }
/* fields: a well cut into the glass */
${t} .pmo-page input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), ${t} .pmo-page select, ${t} .pmo-page textarea { background-color: ${J} !important; border-color: ${l(.3)} !important; color: ${et} !important; }
${t} .pmo-page input:focus, ${t} .pmo-page select:focus, ${t} .pmo-page textarea:focus { border-color: ${O} !important; box-shadow: 0 0 0 3px rgba(126,216,242,.22) !important; }
/* a label that breathes would fade below a readable strength */
${t} span.ds-breathe { animation: none !important; opacity: 1 !important; }
${t} .past-dot { box-shadow: 0 0 0 3px rgba(255,174,61,.18) !important; animation: none !important; }
${t} div[style*="rgb(138, 88, 16)"][style*="border-radius: 50%"] { background: linear-gradient(180deg, #FFE9BC, #FFC25A 60%, #E8922A) !important; color: #241200 !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.6), 0 0 0 1px rgba(255,190,90,.4); }
${t} [style*="color: rgb(74, 155, 224)"] { color: #93C8FF !important; }
${t} [data-tour="risk-header"] { color: ${z} !important; }
${t} [data-tour="risk-header"] span[style*="rgb(229, 72, 77)"] { color: #FF9A92 !important; }
/* notification counts: a red deep enough for their white figure */
${t} [style*="color-mix(in srgb"][style*="90, 0, 24"], ${t} [style*="color-mix(in srgb"][style*="#5A0018"] { background: #C9302F !important; }
/* notification counts: dark ink on the coral (the app writes white on it) */
${t} span[style*="background: rgb(255, 127, 116)"], ${t} div[style*="background: rgb(255, 127, 116)"], ${t} span[style*="background: rgb(255, 106, 92)"], ${t} div[style*="background: rgb(255, 106, 92)"] { color: #2A0905 !important; }

/* ── page headers: the same street, low on the right of the pane ── */
${t} [data-page-hero]:not([data-tour="projects-hero"]), ${it.join(", ")} { border-color: ${l(.26)} !important; background: var(--ms-city) center / 100% 100% no-repeat, linear-gradient(180deg, #10244F 0%, #0B1A3B 60%, #081430 100%) !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.20), 0 20px 40px -30px rgba(2,7,28,.7) !important; }
${it.join(", ")} { box-shadow: inset 0 0 0 1px ${l(.24)}, inset 0 1px 0 rgba(200,226,255,.20), 0 20px 40px -30px rgba(2,7,28,.7) !important; }
${t} [data-page-hero]:not([data-tour="projects-hero"])::before, ${t} [data-page-hero]:not([data-tour="projects-hero"])::after { content: none; }
${t} [data-page-hero] > svg[aria-hidden], ${it.map(y=>`${y} > svg[aria-hidden]`).join(", ")} { display: none; }
/* the project's budget columns: SU, DF and approved in their own light too */
${t} .evm-wf .evm-growy[style*="linear-gradient"] { background: linear-gradient(180deg, #7BF3BE, ${mt} 30%, #25B877) !important; box-shadow: none !important; }
${t} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.22)"] { background: ${I} !important; }
${t} .evm-wf :is(.evm-growy, .evm-growx)[style*="rgba(255, 255, 255, 0.4)"] { background: ${Z} !important; }
${t} .ds-kcard { background: linear-gradient(180deg, #17305F, #112449) !important; border-color: ${l(.24)} !important; box-shadow: inset 0 1px 0 rgba(200,226,255,.16) !important; }

/* ── the living budget: no box. The river runs over the page's own glass, from the sidebar to the edge of the window ── */
${t} [data-tour="kpi-strip"] > [data-living="river"] { margin-top: -16px; margin-inline: calc(-1 * var(--ms-bleed, 24px)); background: transparent !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; }

/* ── tab strip marker: one line of ice light, gliding 520 ms ── */
${t} [data-tour="tab-strip"] > div:last-child { height: 3px !important; border-radius: 3px 3px 0 0 !important; background: ${O} !important; box-shadow: 0 0 12px rgba(126,216,242,.55) !important; transition: left .52s ${at}, width .52s ${at} !important; }
${t} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; font-weight: 600 !important; transition: color .3s ease !important; }

/* ── tables ── */
${t} table { font-variant-numeric: tabular-nums lining-nums; }
${t} .pmo-page table { background-color: ${R}; }
${t} table thead th { background: #152B58 !important; color: #DCE7FB !important; font-family: ${U} !important; font-weight: 700 !important; font-size: 11px !important; text-transform: uppercase; letter-spacing: .045em !important; box-shadow: inset 0 -1px 0 ${l(.26)}, inset 0 1px 0 ${l(.12)} !important; border-bottom-color: transparent !important; }
${t} table thead tr + tr th, ${t} table thead tr + tr td { background: #10234A !important; }
${t} table tbody td { border-bottom-color: ${l(.12)} !important; }
${t} table tbody tr > td { transition: background-color .2s ease !important; }
${t} table tbody tr:hover > td { background-color: #17305E !important; }
${t} table tbody tr:hover > td:first-child { box-shadow: inset 3px 0 0 ${_}; }
${t} table td[style*="monospace"], ${t} table td code { font-family: ${nt} !important; color: ${K} !important; }

/* ── charts: solid, luminous, on clean glass ── */
${t} .recharts-cartesian-grid line { stroke: ${l(.15)} !important; stroke-dasharray: none; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${K} !important; font-size: 11.5px; font-weight: 500; font-variant-numeric: tabular-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 2.8px; stroke-linecap: round; }
/* bars are solid light to the foot; only areas fade */
${t} .recharts-wrapper linearGradient:not([id*="Fill"]):not([id^="pmoS"]):not(#cfCum) stop, ${t} :is(linearGradient[id^="pmoSlice"], linearGradient[id^="pmoShare"], linearGradient[id^="donutGrad"]) stop { stop-opacity: 1; }
${t} .recharts-wrapper linearGradient:not([id*="Fill"]):not([id^="pmoS"]):not(#cfCum) stop:last-child { stop-opacity: .92; }
${t} #pmoActualFill stop:first-child { stop-opacity: .40; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .10; }
${t} #pmoGapFill stop { stop-color: #FF4D6D; }
${t} #pmoGapFill stop:first-child { stop-opacity: .46; }
${t} #pmoGapFill stop:last-child { stop-opacity: .22; }
/* months still to come: clear glass with an ice outline, lightest at the top (its fill, #msPlan, is put in the page by world()). The peak month keeps its amber outline */
${t} .recharts-bar-rectangle path[fill-opacity="0.55"], ${t} .recharts-bar-rectangle path[fill-opacity="0.5"] { fill: url(#msPlan); fill-opacity: 1 !important; stroke-width: 1.3px; }
${t} .recharts-bar-rectangle path[fill-opacity="0.55"][stroke="none"], ${t} .recharts-bar-rectangle path[fill-opacity="0.5"][stroke="none"] { stroke: #A6E8FA; stroke-opacity: .9; }
${t} .recharts-bar-rectangle path[stroke="${I}"], ${t} .recharts-bar-rectangle path[stroke="${I.toLowerCase()}"] { stroke: ${_}; stroke-width: 2px; }
${t} .recharts-bar-rectangle path[fill-opacity="0.55"][fill*="Pmdc"] { fill: url(#msPlanB); }
${t} .recharts-bar-rectangle path[fill-opacity="0.55"][fill*="Pmdc"][stroke="none"] { stroke: ${_}; }
${t} [data-tour="perf-filters"] button > span { opacity: .9 !important; }
/* initials on an account card: the disc is lit from above, so dark letters stay clear on it */
${t} [data-user-card] > div:nth-of-type(1) > div:first-child > div:first-child { box-shadow: inset 0 0 0 40px rgba(255,255,255,.17), inset 0 1px 0 ${ct(.5)}, 0 0 0 2px ${R}, 0 0 0 3.5px ${ct(.16)} !important; }
${t} .recharts-surface { overflow: visible; }
/* a phone's top ten: a long stage name wraps under its dots, it never runs into the amount */
@media (max-width: 560px) { ${t} .ds-top-row { grid-template-columns: 24px minmax(0,1fr) auto !important; gap: 9px !important; }
  ${t} .ds-top-row > span:nth-child(2) > span:first-child > span:nth-child(2) { flex-shrink: 1 !important; flex-wrap: wrap; gap: 2px 7px !important; min-width: 0; } }
${t} .recharts-sector { stroke: ${R} !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: rgba(126,216,242,.10) !important; stroke: rgba(126,216,242,.4); }
${t} .recharts-reference-line line { stroke: ${I} !important; stroke-dasharray: 4 4; stroke-opacity: .85; }
${t}[data-enter] .recharts-area-area, ${t}[data-enter] .recharts-bar-rectangles { animation: msRise .8s ${at} .1s backwards; }
${t}[data-enter] .recharts-line-curve, ${t}[data-enter] .recharts-area-curve { animation: msDraw .8s ${at} .1s backwards; }
@keyframes msRise { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0 0 0 0) } }
@keyframes msDraw { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-sidebar] { background: linear-gradient(180deg, #0D1D43, ${Y}) !important; }
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="projects-hero"] { padding-bottom: 74px !important; }
  ${t} [data-tour="hero"] { padding-top: 180px !important; padding-bottom: 22px !important; }
}
`,live(y){Bt(y,{see:V,tiltMax:3,magnet:'button[style*="background: rgb(126, 216, 242)"], button[style*="background: rgb(109, 179, 255)"]'}),It(y,[R,E,Q,W,J])}},ut}function It(D,t){if(typeof document>"u")return;const h=document,V=()=>performance.now(),Y=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,R=()=>Math.min(2,Math.max(1,window.devicePixelRatio||1));let E=null;const Q=(i,a)=>i.length&&i.every(o=>a.some(r=>o[0]>r[0]-13&&o[1]>r[1]-13&&o[2]<r[2]+13&&o[3]<r[3]+13)),W={},J=(i,a,o,r)=>{const e=W[a]||(W[a]={made:new Map}),s=n=>i.style.setProperty(a,`url("${n}")`);if(e.key===o&&e.el===i)return;if(e.job&&e.job(),e.job=null,e.key=o,e.el=i,e.made.has(o)){s(e.made.get(o));return}const p=(n,f,k)=>n.toBlob(v=>{if(v&&f==="image/webp"&&v.type!==f){p(n,"image/jpeg",.92);return}if(n.width=0,!v){e.key===o&&(e.key="");return}const m=URL.createObjectURL(v);e.made.set(o,m),e.key===o&&s(m);for(const b of[...e.made.keys()].slice(0,-6))b!==e.key&&(URL.revokeObjectURL(e.made.get(b)),e.made.delete(b))},f,k);e.job=wt(r(),n=>{e.job=null,n?p(n,a==="--ms-side"?"image/png":"image/webp",.93):e.key=""},a!=="--ms-side")},O='[data-page-hero]:not([data-tour="projects-hero"]), [data-br="hero"], [data-pa="hero"], [data-pp="hero"], [data-pt="hero"]',q={road:[525,865,131,1.15],bend:[585,860,94,1.5],right:[745,1020,112,1.35],left:[350,610,131,1.15],hills:[1170,1500,62,1.25]},I={camp:"road",perf:"bend",risks:"right",past:"left",achievements:"left",goals:"road",inventory:"hills",benefits:"road",reports:"road",review:"left",sap:"right",users:"bend",log:"left",set:"road"},Z=([i,a,o,r],e,s,p,n,f,{down:k=0,dear:v=1.2}={})=>{let m=null;for(const M of p)for(let L=e*.3;L<e*.97;L+=e/48)for(let P=r;P>=.36;P-=.04){const H=L-(a-i)/2*P,dt=L+(a-i)/2*P,j=M-o*P,c=M+k*P;if(H<0||dt>e-6||j<4||c>s)continue;let d=0;for(const[C,A]of[[f,2.6],[n,v]])for(const w of C)d+=A*Math.max(0,Math.min(dt,w[2])-Math.max(H,w[0]))*Math.max(0,Math.min(c,w[3])-Math.max(j,w[1]));const x=k?.7:.72,u=P-d/((dt-H)*(c-j))-.4*Math.abs(L/e-x);(!m||u>m[0])&&(m=[u,L,P,M])}const[,b,pt,F]=m||[0,e*.72,.4,p[0]];let T=0;for(const[,M,L]of f)M<F-6&&L<e*.82&&(T=Math.max(T,L));return vt(e,s,{px:(i+a)/2,x:b,hy:F,s:pt,a:Math.max(0,Math.min(T,e*.8,b-(a-i)/2*pt+30)),seed:i+Math.round(e/40)})},mt=(i,a,o,r,e,s)=>{const p=s>40&&o-s>40,n=a<620,f=Z(q[I[i]]||q.road,a,o,[p?Math.max(40,s-(n?18:34)):o-(n?22:Math.min(46,o*.34))],r,e);return p&&(f.low=[s-(n?14:24),s-4,1]),kt({W:a,H:o,q:R(),img:E,rects:e,keep:p?[...r,[0,s-8,a,o]]:r,phone:!1},f)},ft=function*(i,a,o){const e=R(),s=yt(288*e,i*e),p=o-a;if(p<30)return s;const n=s.getContext("2d"),f=Math.min(40,p*.62),k=Math.min(.42,f/126),v=yt(288*e,(p+60)*e),m=v.getContext("2d");Et(m,{W:288,H:p+60,q:e,img:E,rects:[],phone:!1},vt(288,p+60,{px:770,x:288*.5,hy:f,s:k,seed:1})),m.scale(e,e),m.globalCompositeOperation="destination-in";const b=m.createLinearGradient(0,0,0,p+60);return b.addColorStop(0,"rgba(0,0,0,0)"),b.addColorStop(.22,"rgba(0,0,0,.75)"),b.addColorStop(.7,"rgba(0,0,0,.75)"),b.addColorStop(1,"rgba(0,0,0,0)"),m.fillStyle=b,m.fillRect(0,0,288,p+60),n.drawImage(v,0,a*e),s},B={host:null},et=()=>{const i=h.querySelector(O);if(i!==B.host&&(B.host=i,B.key="",B.n=0,B.made=null),!E)return;if(i&&i.offsetWidth>80){const o=h.querySelector("[data-nav][aria-current]"),r=o&&o.getAttribute("data-nav")||"",e=i.offsetWidth,s=i.offsetHeight,p=ct(i),n=l(i),f=n?p.filter(b=>b[1]<n-8):p,k=f.map(b=>b.join()).join(";"),v=`${r} ${e}x${s}@${R()} ${n}`,m=B.made;m&&m.k===v&&Q(f,m.rects)||(k!==B.key&&B.n++<6?(B.key=k,z(120)):(B.n=0,B.made={k:v,rects:f},J(i,"--ms-city",`${v} ${k}`,()=>mt(r,e,s,p,p.words,n))))}const a=innerWidth>=720&&h.querySelector("[data-sidebar]");if(a){const o=a.getBoundingClientRect(),r=a.querySelectorAll("[data-nav]"),e=a.querySelector('[data-tour="account-tools"]'),s=Math.round(o.height),p=r.length?Math.round(r[r.length-1].getBoundingClientRect().bottom-o.top)+8:s,n=Math.round((e?e.getBoundingClientRect().top:o.bottom-60)-o.top)-8;s>200&&J(a,"--ms-side",`s${s} ${p} ${n} ${R()}`,()=>ft(s,Math.max(p,n-84),n))}};let K=0;const z=(i=200)=>{K||(K=setTimeout(()=>{K=0,requestAnimationFrame(ot)},i))},N={hero:{rects:[],key:""},win:{rects:[],key:""}},_='[data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',ct=i=>{const a=i.getBoundingClientRect(),o=[],r=(n,f=0)=>{if(n.width<.5||n.height<2||n.width*n.height>a.width*a.height*.6)return;const k=Math.floor((n.left-a.left-f)/6)*6,v=Math.floor((n.top-a.top-f)/4)*4;o.push([k,v,Math.ceil((n.right-a.left+f-k)/6)*6,Math.ceil((n.bottom-a.top+f-v)/4)*4])},e=h.createTreeWalker(i,NodeFilter.SHOW_TEXT),s=h.createRange();let p;for(o.words=[];(p=e.nextNode())&&o.length<90;){if(!p.nodeValue.trim()||p.parentElement&&p.parentElement.closest('[role="tooltip"]'))continue;s.selectNodeContents(p);const n=s.getBoundingClientRect();r(n),n.width>1&&o.words.push([n.left-a.left,n.top-a.top,n.right-a.left,n.bottom-a.top].map(Math.round))}for(const n of i.querySelectorAll('svg:not([aria-hidden="true"] *), button, input, select, .ds-kcard, [data-kpi], [style*="border-radius"], [style*="overflow: hidden"], [style*="width: 1px"]')){if(o.length>130)break;n.closest('.pmo-scan, [role="tooltip"]')||r(n.getBoundingClientRect())}for(const n of o)n[0]<a.width*.42&&n[2]<a.width*.6&&(n[2]+=n[0],n[0]=0);for(const n of o)n[2]+=n[0],n[3]+=n[1];return o.key=o.map(n=>n.join()).join(";"),o},l=i=>{const a=i.getBoundingClientRect();let o=1e9;for(const r of i.querySelectorAll('.ds-kcard, [data-kpi], div[style*="border-radius"], section, button[style*="border-radius"]')){const e=r.getBoundingClientRect();e.height<54||e.width<110||e.width>a.width*.97&&e.height>a.height*.8||e.left-a.left>a.width*.34||e.top-a.top<40||(o=Math.min(o,e.top-a.top))}return o>1e8?0:Math.round(o/2)*2},X=new Set,gt=i=>{const a=parseInt(i.slice(1),16);return`rgb(${a>>16}, ${a>>8&255}, ${a&255})`},$t=t.map(gt);function ot(){for(const[o,r]of[["hero",'[data-tour="hero"]'],["win",_]]){const e=h.querySelector(r);if(!e)continue;const s=ct(e);s.key!==N[o].key&&(N[o].rects=s,N[o].key=s.key,N[o].calm&&N[o].wake())}!E&&st&&ht(),et();const i=h.querySelector(".pmo-page"),a=new Set;if(i){for(const o of i.querySelectorAll("div, section")){const r=o.style.background||o.style.backgroundColor;if(!r||!$t.some(p=>r.indexOf(p)===0||r.indexOf("linear-gradient")===0&&r.indexOf(p)>0&&r.indexOf(p)<40)||o.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-tour="hero"], [data-tour="projects-hero"], [data-ai-briefing]')||o.querySelector('[data-tour="detail-hero"]')||o.offsetWidth<120||o.offsetHeight<50)continue;let e=o.parentElement,s=!1;for(;e&&e!==i;e=e.parentElement)if(a.has(e)){s=!0;break}s||a.add(o)}for(const o of X)a.has(o)||(o.removeAttribute("data-ms-slab"),X.delete(o));for(const o of a)X.has(o)||(o.setAttribute("data-ms-slab",""),X.add(o))}}if(new MutationObserver(i=>{for(const a of i){const o=a.target;if(!(o.closest&&o.closest('.recharts-wrapper, [role="tooltip"], .c-river, .av-root'))){for(const r of a.addedNodes)if(r.nodeType===1&&!(r instanceof SVGElement)&&r.tagName!=="CANVAS"){z();return}}}}).observe(h.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>z(150),{passive:!0}),setInterval(()=>{h.hidden||z(0)},2500),z(0),!h.getElementById("msPlan")){const i=h.createElement("div");i.setAttribute("aria-hidden","true"),i.style.cssText="position:absolute;width:0;height:0;overflow:hidden";const a=(o,r)=>`<linearGradient id="${o}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${r}" stop-opacity=".46"/><stop offset="1" stop-color="${r}" stop-opacity=".12"/></linearGradient>`;i.innerHTML=`<svg width="0" height="0"><defs>${a("msPlan","#7EE0FF")}${a("msPlanB","#FFAE3D")}</defs></svg>`,h.body.appendChild(i)}const bt="pmo-v2-moment-signal",rt=!!window.__PMO_SIM__,U=[];let nt=!1;try{nt=!!sessionStorage.getItem(bt)}catch{}function it(i){const a=N[i],o=i==="hero"?'[data-tour="hero"]':_;let r=null,e=null,s=null,p=0,n=0,f=0,k="",v=null,m=[],b=null,pt=0;const F=yt(1,1),T=F.getContext("2d");F.className="pmo-living pmo-living-sheet",F.setAttribute("aria-hidden","true");const M=F.cloneNode(),L=(c,d,x,u,C)=>{const A=c<620,w=a.rects.words||[],$={W:c,H:d,q:x,img:E,rects:w,keep:a.rects,phone:A&&i==="hero",cars:U};let g;if(i==="hero"){if(g=Ct(c,d,w.length?w:[[0,0,c*.3,d]],A),A)$.band=Math.min(d,g.hy+190*g.s);else if(w.some(S=>S[1]>g.hy+6&&S[2]>c*.45)||w.filter(S=>S[1]>g.hy+6).length>2){const S=[];for(let G=90;G<d-40;G+=14)S.push(G);g=Z(q.road,c,d,S,a.rects,w,{down:74,dear:2.6}),d-g.hy>150*g.s&&(g.low=[g.hy+70*g.s,g.hy+145*g.s,1])}}else{const S=h.querySelector(_),G=S&&S.querySelector('[data-stage-mix] > [role="group"]'),tt=[];if(G&&!A)tt.push(Math.round(G.getBoundingClientRect().top-S.getBoundingClientRect().top)-7);else if(A)tt.push(d-26);else for(let lt=d-80;lt<d-44;lt+=8)tt.push(lt);g=Z(A?q.bend:q.road,c,d,tt,a.rects,w,{dear:G?.7:2.6})}return u?kt($,g):Mt($,g,C)},P=()=>{e&&e(),e=null,r&&r.free&&r.free(),s&&(s.width=0),r=s=null},H=(c,d,x,u,C={})=>{const A=a.key,w=a.rects;e&&e(),e=wt(L(c,d,x,u,C),$=>{if(e=null,!$)return;const g=r;if(s&&(s.width=0),s=null,g&&g.free){const lt=C.melt&&g.W===c&&g.H===d&&g.q===x;g.free(lt),lt&&(s=g.base,p=V())}r=u?{pic:$}:$,Object.assign(r,{W:c,H:d,q:x,key:A,rects:w,calm:u});const S=u?$.width:$.w,G=u?$.height:$.h,tt=!u&&$.band<d;(F.width!==S||F.height!==G)&&(F.width=S,F.height=G),F.style.height=tt?`${$.band}px`:"100%",tt?(M.width=S,M.height=$.base.height,M.getContext("2d").drawImage($.base,0,0)):M.width=1,u?(T.clearRect(0,0,S,G),T.drawImage($,0,0),$.width=0):(h.hidden||dt(V(),0),e=wt($.gather(),()=>{e=null}))},!r)},dt=(c,d)=>{m=m.filter(u=>c-u.t<6e3);for(const u of m)u.a=Ot(1-(c-u.t-1400)/4600);const x=s?1-(c-p)/420:0;s&&x<=0&&(s.width=0,s=null),r.frame(T,c/1e3,d,{wipes:m,every:!!s}),s&&(T.setTransform(1,0,0,1,0,0),T.globalAlpha=x,T.drawImage(s,0,0),T.globalAlpha=1),pt=c};Y||addEventListener("pointermove",c=>{const d=j.canvas;if(c.pointerType==="touch"||!d||!r||!c.target.closest||!c.target.closest(o)){b=null;return}const x=d.getBoundingClientRect(),u=c.clientX-x.left,C=c.clientY-x.top;(!b||Math.hypot(u-b[0],C-b[1])>5)&&(m.push({x:u,y:C,x0:b?b[0]:u,y0:b?b[1]:C,w:40,t:V()}),m.length>160&&m.shift(),b=[u,C])},{passive:!0});const j=Rt({where:i==="hero"?"hero":_,name:i,scale:.05,budget:400,fps:Y?24:30,still:30,calm:rt?!0:null,draw2d(c,d){const x=V(),u=h.querySelector(o),C=j.canvas.parentNode,[A,w]=j.canvas._css;if(a.calm=d.calm,a.wake=j._wake,u!==v&&(v=u,P(),f=0,k="",m=[],F.width=M.width=1),F.parentNode!==C&&(F.style.cssText=M.style.cssText=j.canvas.style.cssText,C.insertBefore(F,j.canvas.nextSibling),Y&&C.insertBefore(M,F)),!E)return;const $=Math.min(R(),Math.sqrt(4e6/(A*w)));if(!r&&!e){if(!d.calm&&x-n<110)return;if(n=x,a.calm=!1,ot(),a.calm=d.calm,!d.calm&&a.key!==k&&f++<7){k=a.key;return}const g=i==="hero"&&!nt&&!d.calm;if(g){nt=!0;try{sessionStorage.setItem(bt,"1")}catch{}}H(A,w,$,d.calm,{arrive:g})}else r&&!e&&(r.W!==A||r.H!==w||r.q!==$||r.calm!==d.calm?(P(),F.width=M.width=1,a.calm=!1,ot(),H(A,w,$,d.calm,{fade:.35})):r.key!==a.key&&(Q(a.rects,r.rects)?r.key=a.key:d.calm?H(A,w,$,!0):k!==a.key?(k=a.key,n=x):x-n>900&&H(A,w,$,!1,{fade:0,melt:!0,prev:r.drops})));!r||r.calm||d.calm||x-pt<[0,47,63,80][Math.min(3,j.debug().level)]||dt(x,Math.min(.05,(x-pt)/1e3))}});return j}const y=[it("hero"),it("win")];let st=0;const ht=()=>{E||st&&V()-st<4e3||(st=V(),At().then(i=>{if(!(!i||E)){E=i,z(0);for(const a of y)a._wake();rt||St().then(a=>{U.push(...a)})}}))};ht(),addEventListener("online",ht)}export{Pt as default};
