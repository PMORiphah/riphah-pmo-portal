import{p as R,c as I,f as M}from"./kit2-CGa-B6_l.js";import{a as j,b as G,e as P}from"./living-rDmKhUQK.js";const N=(()=>{try{return localStorage.getItem("pmo-living-hq")==="1"}catch{return!1}})(),H="cubic-bezier(.45,0,.55,1)",O=`
precision highp float;
uniform vec2 u_res; uniform float u_k; uniform vec2 u_off; uniform float u_S; uniform float u_mode; uniform float u_light; uniform vec4 u_q[4];
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
const mat2 M = mat2(1.6, 1.2, -1.2, 1.6);
float f5(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n2(p); p = M * p + 3.1; a *= .5; } return s; }
float f3(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * n2(p); p = M * p + 3.1; a *= .5; } return s / .875; }
// distance to the nearest border of a warped cell network (the healed cracks of the stone), plus the cell's own tone
vec3 crack(vec2 p){ vec2 g = floor(p), f = fract(p), mr, mg; float md = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j), r = o + h22(g + o) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = o; } }
  float e = 9.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 o = mg + vec2(i, j), r = o + h22(g + o) - f; vec2 q = r - mr; if (dot(q, q) > 1e-4) e = min(e, dot(.5 * (mr + r), normalize(q))); }
  return vec3(e, h2(g + mg), h2(g + mg + 7.7)); }
// a hairline of half width w (stone units) at distance d, anti-aliased against the pixel size px
float hair(float d, float w, float px){ float ww = max(w, .55 * px); return (1. - smoothstep(ww - .5 * px, ww + .8 * px, d)) * min(1., w / (.55 * px) + .25); }
void main(){
  vec2 css = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_k; vec2 p = (css + u_off) / u_S; float px = 1. / (u_k * u_S);
  vec2 a = vec2(f3(p * .8), f3(p * .8 + 5.2)) - .5, b = vec2(f5(p * 1.7 + 2.2 * a + 1.7), f5(p * 1.7 + 2.2 * a + 8.3)) - .5;
  vec2 w = p + .85 * a + .32 * b;                                  // the way the rock flowed
  float cloud = f5(w * 1.25 + 3.7), fine = f3(p * 17.), grain = n2(p * 70.), g = smoothstep(.36, .78, cloud);
  // the bed of the rock: thin dark sheets, all leaning one way
  vec2 st = mat2(.80, .60, -.60, .80) * w; float strata = f5(vec2(st.x * .8, st.y * 6.5) + 2.), sheet = f3(st * vec2(7., 62.));
  // it broke along the bed and healed: long angular splinters, each a slightly different green, finer ones inside the crushed zones
  vec2 q1 = st * vec2(.74, 1.55) + .10 * b, q2 = mat2(.93, -.37, .37, .93) * st * vec2(2.3, 4.6) + .22 * b, q3 = mat2(.80, .60, -.60, .80) * st * vec2(7., 12.) + .3 * b;
  vec3 c1 = crack(q1), c2 = crack(q2 + 4.), c3 = crack(q3 + 9.);
  float zone = smoothstep(.44, .66, f3(p * .62 + 11.)), zone2 = smoothstep(.44, .66, f3(p * .95 + 31.)), crush = zone2 * smoothstep(.40, .62, f3(w * 2.3 + 17.));
  float tone = .52 + .55 * c1.y + (c2.y - .5) * (.28 + .60 * crush) + (c3.y - .5) * .42 * crush;
  vec3 col = mix(vec3(.0016, .0034, .0026), vec3(.0050, .0168, .0116), g * (.45 + 1.0 * smoothstep(.32, .68, strata)));
  col = mix(col, vec3(.0150, .0500, .0345), smoothstep(.60, .88, cloud + .20 * (fine - .5) + .16 * (c2.y - .5)) * .62);
  col *= max(.22, tone); col *= .80 + .40 * fine; col *= .70 + .62 * smoothstep(.34, .68, sheet); col += vec3(.0010, .0022, .0017) * grain * (1. + 2. * g);
  // each splinter keeps a dark rim on one side: the polish shows depth, not paint
  col *= 1. - .34 * exp(-c1.x * 20.) * zone; col *= 1. - .30 * crush * exp(-c2.x * 12.);
  // calcite: hair-fine jade seams that swell in a few places, break and start again
  float br = f5(w * 5. + 9.), t1 = pow(n2(w * 1.6 + 3.), 3.2), t2 = pow(n2(w * 3.7 + 13.), 2.);
  float v1 = hair(c1.x + .012 * (br - .5), mix(.0006, .0062, t1 * zone), px) * mix(.20, 1., zone) * smoothstep(.32, .56, br + .16 * zone);
  float v2 = hair(c2.x + .03 * (br - .5), .0052 * t2, px) * zone2 * smoothstep(.40, .58, br) * (.35 + .65 * crush);
  float v3 = hair(c3.x + .06 * (br - .5), .0050 * t2, px) * crush * smoothstep(.42, .56, br);
  vec3 calc = mix(vec3(.040, .105, .076), vec3(.30, .42, .35), clamp(t1 * 1.5 + .30 * br, 0., 1.));
  col = mix(col, vec3(.018, .058, .041), clamp(exp(-c1.x * 30.) * zone * t1 * .7, 0., 1.));
  col = mix(col, calc, clamp(v1 * .66, 0., 1.)); col = mix(col, calc * .62, v2 * .62); col = mix(col, calc * .5, v3 * .55);
  // brass: long fine veins crossing the bed of the stone, thick only where two currents met
  vec2 d = mat2(.88, .47, -.47, .88) * p; float s1 = d.y * .92 + 1.05 * a.x + .17 * b.y + .028 * f3(p * 6.) + .010 * n2(p * 21.); float ce = floor(s1); float fr = abs(fract(s1) - .5);
  float gate = smoothstep(.36, .56, n2(vec2(d.x * .9 + ce * 7.3, ce * 3.1))), th = pow(n2(vec2(d.x * 2.3, ce * 5.)), 4.);
  float m = hair(fr, mix(.0014, .0062, th), px) * gate * smoothstep(.22, .42, br);
  float s2 = d.x * .6 + .20 * b.x + .85 * a.y + .03 * f3(p * 8.) + 2.3; float m2 = hair(abs(fract(s2) - .5), .0012, px) * smoothstep(.5, .7, n2(vec2(d.y * 1.4, floor(s2) * 9.))) * .7;
  m = max(m, m2);
  float shine = .55 + .9 * pow(n2(vec2(s1 * 9., d.x * 26.)), 2.);
  // quiet areas under figures
  float q = 0.; for (int i = 0; i < 4; i++) if (u_q[i].z > 0.) { vec2 e = abs(css - u_q[i].xy) / u_q[i].zw; q = max(q, 1. - smoothstep(.55, 1.25, length(pow(e, vec2(2.4))))); }
  m *= 1. - .92 * q;
  if (u_mode > .5) { gl_FragColor = vec4(1., 1., 1., 1.) * m; return; }
  col *= 1. - .42 * q;
  col = mix(col, vec3(.62, .385, .135) * shine, clamp(m, 0., 1.) * .92);
  col *= u_light;
  col = col / (1. + col * .35); gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)) + (h2(gl_FragCoord.xy) - .5) / 255., 1.);
}
`;function U(y,t){let m,o,n,x=0;const B=e=>d=>o.getUniformLocation(e,d);try{m=document.createElement("canvas");const e={alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!0,powerPreference:"low-power"};if(o=m.getContext("webgl2",e)||m.getContext("webgl",e),!o)return;const d=o.createProgram(),b=(k,F)=>{const $=o.createShader(k);o.shaderSource($,F),o.compileShader($),o.attachShader(d,$)};if(b(o.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"),b(o.FRAGMENT_SHADER,O),o.linkProgram(d),!o.getProgramParameter(d,o.LINK_STATUS))return;o.useProgram(d),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,0,0),n=B(d)}catch{return}const u=e=>{if(!o.fenceSync)return e();const d=o.fenceSync(o.SYNC_GPU_COMMANDS_COMPLETE,0);o.flush();const b=()=>{o.isContextLost()||!d||o.getSyncParameter(d,o.SYNC_STATUS)===o.SIGNALED?(d&&o.deleteSync(d),e()):requestAnimationFrame(b)};requestAnimationFrame(b)},p=()=>{const e=y.shift();if(!e){try{o.getExtension("WEBGL_lose_context").loseContext()}catch{}return}const d=Math.round(e.w*e.k),b=Math.round(e.h*e.k),k=new Float32Array(16);(e.quiet||[]).forEach((A,v)=>{k[v]=A}),m.width=d,m.height=b,o.viewport(0,0,d,b),o.uniform2f(n("u_res"),d,b),o.uniform1f(n("u_k"),e.k),o.uniform2f(n("u_off"),e.x,e.y),o.uniform1f(n("u_S"),e.S),o.uniform1f(n("u_mode"),e.vein?1:0),o.uniform1f(n("u_light"),e.light||1),o.uniform4fv(n("u_q"),k),o.enable(o.SCISSOR_TEST);let F=0;const $=128,E=()=>{if(o.isContextLost())return;const A=performance.now();if(o.scissor(0,F,d,$),o.drawArrays(o.TRIANGLES,0,3),F+=$,x===0&&!N&&!e.draft&&(x=1,o.readPixels(0,0,1,1,o.RGBA,o.UNSIGNED_BYTE,new Uint8Array(4)),performance.now()-A>45)){[e,...y].forEach(v=>{v.k*=.6}),y.unshift(e),p();return}u(()=>{F<b?requestAnimationFrame(E):m.toBlob(v=>{v&&t(e.name,URL.createObjectURL(v)),p()},"image/webp",e.vein?.8:.92)})};requestAnimationFrame(E)};p()}let z=null;function K(){if(z)return z;const y="nero",t=`html[data-theme="${y}"]`,m="#060D0A",o="#070F0B",n="#101B16",x="#17251E",B="#1E3027",u="#14211B",p="#D9B26C",e="#F0D9A6",d="#A97F41",b="#6FA1E2",k="#83ABF2",F="#B92B36",$="#F2F4EE",E="#CDD6CE",A="#AAB9AF",v="#9AAA9F",g="#191105",a=c=>`rgba(217,178,108,${c})`,l=c=>`rgba(255,255,255,${c})`,S=c=>`rgba(226,232,220,${c})`,r=c=>`rgba(6,13,10,${c})`,f="linear-gradient(180deg, #F6E3B4 0, #E4C382 9%, #D2A862 48%, #B98A46 52%, #CFA45D 100%)",_=`linear-gradient(90deg, ${a(.85)}, ${a(.32)} 38%, ${a(.1)} 80%, transparent)`,i=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-tour] [data-kpi]:not(.ds-kcard) > div`,h=`${t} [data-pa="hero"], ${t} [data-pt="hero"], ${t} [data-br="hero"]`,s=`${t} [data-nero="project"]`,w=`${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"]`,C="font-family: 'Bodoni Moda', 'Didot', serif !important; font-variation-settings: 'opsz' 16 !important; letter-spacing: 0 !important;",q=C.replace("'opsz' 16","'opsz' 11"),D="'Hanken Grotesk','Inter',system-ui,sans-serif",T={fontFamily:D,fontWeight:600,letterSpacing:"-0.022em",fontVariantNumeric:"tabular-nums lining-nums"},L=`inset 0 1px 0 ${l(.05)}, 0 0 0 1px ${a(.07)}, 0 18px 36px -24px rgba(0,0,0,.9)`;return z={key:y,name:"Prestige",mode:"dark",group:"2.0",blurb:"Green-black marble and brass, like a fine watch shop. The budget is read off one great dial.",swatch:{side:o,page:m,hero:"#0C1A14",accent:p,line:e},fonts:[M("Bodoni Moda","v2/nero-bodoni.woff2","400 900"),M("Hanken Grotesk","v2/nero-hanken.woff2","100 900"),M("Geist Mono","geist-mono.woff2","100 900")],font:{display:D,body:D,mono:"'Geist Mono','JetBrains Mono',monospace"},type:{display:{fontWeight:600,letterSpacing:"-0.015em"},h1:{fontWeight:600,letterSpacing:"-0.015em"},h2:{fontWeight:600,letterSpacing:"-0.012em"},h3:{fontWeight:600},metricXL:{...T},metric:{...T},metricSm:{...T},label:{fontFamily:D,fontWeight:650,fontSize:10.5,letterSpacing:"0.08em"},mono:{fontFamily:"'Geist Mono',monospace",fontFeatureSettings:"'zero' 0"}},r:{sm:5,md:8,lg:11,xl:14},brand:{blue:b,blueBright:k,gold:p,goldDeep:d,blueText:k,goldText:"#E9CB90",navy:"#15241C",navyDeep:"#0B1410"},data:{positive:"#52CB8C",info:"#A9C3D9",warning:"#F2964A",danger:"#F57C7C",neutral:"#9DADA3",violet:"#CF92DE",cyan:"#6CDDEE"},tokens:{page:m,pageAlt:m,surface:n,surfaceRaised:x,surfaceHi:B,surfaceFloat:u,surfaceOver:u,glass:u,sidebar:o,sidebarFg:"#E3E8DF",sidebarFgSoft:"#B4C1B8",sidebarFgOn:"#FFFDF6",sidebarName:$,sidebarBorder:a(.14),sidebarHover:a(.07),sidebarLogoFilter:"brightness(0) invert(1)",header:r(.78),border:S(.075),borderStrong:S(.15),borderAccent:a(.45),text:$,textSoft:E,muted:A,dim:v,onAccent:g,inputBg:"#0A120E",inputBorder:S(.13),inputFocus:p,rowAlt:"transparent",rowHover:x,rowActive:B,shadowSm:`inset 0 1px 0 ${l(.05)}`,shadow:L,shadowLg:`inset 0 1px 0 ${l(.06)}, 0 0 0 1px ${a(.2)}, 0 30px 60px -24px rgba(0,0,0,.95)`,glowSoft:c=>`0 0 0 1px ${c}73, inset 0 1px 0 ${l(.06)}`,glowRingHover:()=>`0 0 0 1px ${p}, 0 0 0 4px ${a(.16)}, inset 0 1px 0 ${l(.08)}`,wash:"14",washStrong:"24",badge:"22",ring:"55",glow:"40",goldText:"#E9CB90",cursorLight:a(.035),cursorLightHero:"transparent",ambient:"none",hero:r(.62),heroBorder:a(.2),heroFg:$,heroFgSoft:E,heroFgMuted:"#AFBDB3",heroFgDim:A,heroDivider:a(.22),heroAccent:"#FBF6E9",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:b,blueBright:k,gold:p},css:I(y,{tip:u,navActive:`linear-gradient(90deg, ${a(.22)}, ${a(.07)} 62%, ${a(.02)})`,navShadow:`inset 0 1px 0 ${a(.2)}, inset 0 -1px 0 rgba(0,0,0,.4)`,navOn:"#FFFDF6",rail:f,railGlow:"none",tile:"transparent",icon:e,hoverIcon:e,hoverTile:"transparent",tabOn:e,tabArt:`background: ${o};`})+G(y,{see:{shell:"transparent",page:r(.4)},tilt:!1,magnet:!1})+P(y,{rise:6,ms:620,step:40,ease:"cubic-bezier(.2,.7,.2,1)"})+`
${t} body { background: radial-gradient(120% 90% at 60% 12%, #0D1B15, ${m} 62%) fixed, ${m} !important; }
${t} .pmo-grid { display: none !important; }
${t} ::selection { background: ${a(.38)}; color: #fff; }
/* the wall: one slab behind the whole shop, and the lamp that wanders over its polish */
.nero-wall { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; opacity: 0; transition: opacity .9s ease; background: var(--slab, none) 50% 30% / cover; }
html[data-slab] .nero-wall { opacity: 1; }
.nero-wall::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, ${r(.32)}, ${r(.52)}); }
.nero-wall > b { position: absolute; inset: 0; background: ${r(.52)}; opacity: 0; transition: opacity .5s ease; }
html[data-nero-work] .nero-wall > b { opacity: 1; }
.nero-wall > i { position: absolute; left: 0; top: 0; width: 1100px; height: 1100px; margin: -550px 0 0 -550px; border-radius: 50%; will-change: transform; transform: translate3d(62vw, 14vh, 0); transition: transform 1.6s cubic-bezier(.2,.6,.2,1);
  background: radial-gradient(closest-side, rgba(206,232,214,.15), rgba(206,232,214,.05) 46%, transparent); }
@media print { .nero-wall { display: none; } }
@media (forced-colors: active) { .nero-wall { display: none; } }

/* ── sidebar: the same slab, standing; a drawn brass edge ── */
${t} [data-sidebar] { background: ${o} !important; border-right-color: transparent !important; }
${t} [data-sidebar]::before { opacity: 0; transition: opacity .9s ease; background: linear-gradient(90deg, ${r(.62)}, ${r(.76)} 55%, ${r(.5)}), var(--slab, none) 21% 60% / auto 125%; }
${t}[data-slab] [data-sidebar]::before { opacity: 1; }
${t} [data-sidebar]::after { left: auto; right: 0; width: 2px; z-index: 2; will-change: auto; background: linear-gradient(180deg, #7D5C2C, #EBCF93 16%, #A67C3E 34%, #6D4F25 62%, #D9B26C 84%, #7D5C2C); opacity: .8; }
${t} [data-sidebar] [data-nav] { transition: background .25s ease, color .2s ease !important; border-radius: 5px !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, ${a(.11)}, transparent 85%) !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] { font-weight: 650 !important; border-color: transparent !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 6px !important; bottom: 6px !important; border-radius: 0 2px 2px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${x} !important; border-color: ${a(.55)} !important; color: ${e} !important; box-shadow: 0 0 0 3px ${o} !important; }
${t} [data-tour="account-tools"] [data-acct-avatar] { background: ${f} !important; color: ${g} !important; box-shadow: 0 0 0 2px ${o}, 0 0 0 3px ${a(.5)} !important; font-family: ${D} !important; font-weight: 700 !important; }
${w} { background: ${a(.16)} !important; color: ${e} !important; box-shadow: inset 0 0 0 1px ${a(.55)} !important; }
${t} [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: ${p} !important; }
${t} [data-role-label] { color: ${e} !important; background: ${a(.14)} !important; box-shadow: inset 0 0 0 1px ${a(.5)} !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${p} !important; color: ${g} !important; box-shadow: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: ${n} !important; color: ${E} !important; }
${t} [data-tour="account-tools"] { background-color: ${r(.45)}; }

/* ── phone tab bar and the More sheet ── */
${t} #pmo-bottom-tabs { border-top-color: transparent !important; }
${t} #pmo-bottom-tabs::before { background: linear-gradient(180deg, ${r(.3)}, ${r(.62)}), var(--slab, none) 40% 74% / 900px auto, ${o}; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1.5px; pointer-events: none; z-index: 1; background: linear-gradient(90deg, #8A6532, #F0D9A6 22%, #B98C49 48%, #7D5C2C 72%, #D9B26C); }
${t} #pmo-bottom-tabs button.pmo-hot { background: radial-gradient(60% 90% at 50% 0%, ${a(.22)}, transparent 72%) !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 18px !important; height: 3px !important; border-radius: 0 0 2px 2px !important; margin-left: -6px; background: ${e} !important; box-shadow: none !important; }
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(3,8,6,.78) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

${t} [data-sidebar] [data-nav] div[style*="rgba(111, 161, 226"], ${t} [data-sidebar] [data-nav] span[style*="rgba(111, 161, 226"] { background: ${a(.13)} !important; }
${t} [data-sidebar] [data-nav] svg[stroke="#6FA1E2"], ${t} [data-sidebar] [data-nav] svg[stroke="#83ABF2"] { stroke: ${e} !important; }

/* ── top bar: the title in Bodoni over a drawn brass rule ── */
${t} [data-topbar] { border-bottom-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: ${_}; }
${t} [data-tour="page-title"] { ${q} font-weight: 600 !important; font-size: 24px !important; line-height: 1.2 !important; color: #FBF6E9 !important; }
${t} [data-pt="toolbar"] { background: ${r(.88)} !important; }

/* ── the dashboard header: one polished slab with a brass fillet let into it. No plates: the figures stand on the stone ── */
${t} [data-tour="hero"] { border-color: ${a(.3)} !important; box-shadow: inset 0 1px 0 ${l(.1)}, 0 1px 0 rgba(0,0,0,.7), 0 34px 60px -40px #000 !important; background: #08110D !important; }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
${t} [data-tour="hero"] > .pmo-scan::before { will-change: auto; opacity: 0; transition: opacity .9s ease; background: radial-gradient(40% 66% at 17% 46%, ${r(.58)}, ${r(.36)} 55%, transparent), radial-gradient(50% 60% at 76% 42%, ${r(.56)}, ${r(.32)} 60%, transparent), var(--stage, none) 50% 50% / cover; }
${t}[data-stage] [data-tour="hero"] > .pmo-scan::before { opacity: 1; }
${t} [data-tour="hero"] > .pmo-scan::after { inset: 7px; border-radius: 6px; border: 1px solid ${a(.5)}; box-shadow: inset 0 1px 0 rgba(0,0,0,.5), 0 1px 0 ${l(.06)}; }
.nero-lights { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; }
/* a tall window reflected in the polish: it slides against the pointer */
.nero-lights > b { position: absolute; left: 50%; top: -30%; width: 460px; height: 160%; margin-left: -230px; will-change: transform; transform: translate3d(8%,0,0) skewX(-18deg); transition: transform 1.1s cubic-bezier(.2,.6,.2,1);
  background: linear-gradient(90deg, transparent, rgba(220,240,228,.075) 5%, rgba(220,240,228,.03) 44%, transparent 46% 53%, rgba(220,240,228,.06) 55%, rgba(220,240,228,.018) 94%, transparent); }
/* the brass veins catch the light: a slow glint runs along them, and a stronger one follows the hand */
.nero-lights > span { position: absolute; inset: 0; -webkit-mask: var(--vein, linear-gradient(transparent,transparent)) 50% 50% / cover; mask: var(--vein, linear-gradient(transparent,transparent)) 50% 50% / cover; }
.nero-lights > span > i, .nero-lights > span > u { position: absolute; top: -20%; height: 140%; will-change: transform; }
.nero-lights > span > i { left: 0; width: 420px; background: linear-gradient(90deg, transparent, rgba(255,238,196,.95) 50%, transparent); animation: neroGlint 11s ${H} 1.2s infinite; transform: translate3d(-460px,0,0); }
.nero-lights > span > u { left: 0; top: 0; width: 520px; height: 520px; margin: -260px 0 0 -260px; border-radius: 50%; opacity: 0; transition: opacity .6s; background: radial-gradient(closest-side, #FFF1CC, rgba(255,226,160,.55) 45%, transparent); }
@keyframes neroGlint { 0% { transform: translate3d(-460px,0,0) } 62%, 100% { transform: translate3d(1700px,0,0) } }
${t} [data-tour="hero"][data-lit] .nero-lights > span > u { opacity: 1; }
${t}[data-calm] .nero-lights > span > i { animation: none !important; }
${t} [data-tour="hero"] .pmo-verdict { ${C} font-weight: 600 !important; font-size: 35px !important; line-height: 1.16 !important; }
@media (min-width: 720px) and (max-width: 1320px) { ${t} [data-tour="page-title"] { font-size: 21px !important; } }
@media (min-width: 720px) and (max-width: 1420px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 29px !important; } }
/* at 1280 px the header stays on one row: tighter gaps, so Total CAPEX does not drop to a line of its own */
@media (min-width: 1230px) and (max-width: 1340px) { ${t} [data-tour="hero"] { column-gap: 18px !important; } ${t} [data-tour="hero"] .pmo-verdict { font-size: 26px !important; }
  ${t} [data-tour="hero"] div[style*="padding-right: 24px"] { padding-right: 0 !important; } ${t} [data-tour="hero"] [data-hero-money] { width: 186px !important; } }
/* on a computer the header is one low lintel, so the whole dial stands in the first screen under it */
@media (min-width: 1180px) {
  ${t} [data-tour="hero"] { margin: -7px 0 -8px !important; padding: 21px 23px 20px !important; column-gap: 14px !important; row-gap: 12px !important; }
  ${t} [data-tour="hero"] .pmo-verdict-dot { flex-shrink: 0; }
  ${t} [data-tour="hero"] > div[style*="flex: 1 1 240px"] { display: grid; grid-template-columns: auto minmax(0,1fr); column-gap: 14px; align-items: baseline; }
  ${t} [data-tour="hero"] > div[style*="flex: 1 1 240px"] > div { grid-column: 1 / -1; }
  ${t} [data-tour="hero"] > div[style*="flex: 1 1 240px"] > div:nth-child(1) { grid-area: 1 / 1; margin-bottom: 5px !important; }
  ${t} [data-tour="hero"] > div[style*="flex: 1 1 240px"] > div:nth-child(3) { grid-area: 1 / 2; margin: 0 0 5px !important; max-width: none !important; font-size: 12.5px !important; }
  ${t} [data-hero-reasons] { max-width: none !important; gap: 4px !important; margin-top: 8px !important; }
  ${t} [data-hero-reasons] > button { padding: 2px 7px 2px 6px !important; gap: 5px !important; }
  ${t} [data-tour="hero"] [data-tour="hero-total"], ${t} [data-tour="hero"] [data-hero-money] { padding-right: 4px !important; }
  ${t} [data-tour="hero"] [data-hero-money] { width: 192px !important; margin-top: 6px !important; }
  ${t} [data-ai-briefing] { margin-bottom: -8px !important; }
  ${t} [data-ai-briefing-line] { padding-top: 7px !important; padding-bottom: 7px !important; }
  ${t} [data-tour="kpi-strip"] { margin-top: -10px; }
}
${t} .pmo-verdict::before { animation: none; opacity: 0; }
${t} .pmo-verdict-dot::after { animation: none; opacity: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; }
${t} [data-tour="hero"] > div[style*="width: 1px"] { background: linear-gradient(180deg, transparent, ${a(.6)} 20%, ${a(.6)} 80%, transparent) !important; }

/* ── the strips at the top of the other pages: a lintel of the same stone, dark where the words are ── */
${t} [data-tour="projects-hero"] { background-color: ${n} !important; background-image: none !important; border-color: ${a(.24)} !important; box-shadow: inset 0 1px 0 ${l(.07)}, 0 22px 44px -34px #000 !important; }
${t} [data-tour="projects-hero"]::before { border-radius: inherit; background: linear-gradient(90deg, ${r(.86)} 0, ${r(.74)} 52%, ${r(.44)}), var(--stage, none) 88% 34% / 1500px auto; }
${t} [data-tour="projects-hero"] > * { position: relative; }
${s} { background: linear-gradient(90deg, ${r(.9)}, ${r(.8)} 60%, ${r(.55)}), var(--stage, none) 80% 40% / 1500px auto, ${n} !important; }
${s} > *:not(.pmo-drift) { position: relative; }
${t} [data-tour="detail-hero"] h2 { ${q} font-weight: 600 !important; position: relative; }
@media (min-width: 720px) { ${t} [data-tour="detail-hero"] h2 { font-size: 25px !important; } }
${t} [data-tour="detail-hero"] h2::after { content: ""; position: absolute; left: 0; bottom: -8px; width: 72px; height: 2px; background: linear-gradient(180deg, #F3DDA9, #A77B38); }

/* ── surfaces: black-green lacquer, a hair of brass at the lip ── */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 18px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(136px, 100%), 1fr)) !important; }
@media (max-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-kpi] > .pmo-near { padding-left: 14px !important; padding-right: 13px !important; }
  ${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 25px !important; height: 25px !important; } }
${i} { background-image: linear-gradient(180deg, ${l(.035)}, transparent 38%) !important; background-color: ${n} !important;
  box-shadow: inset 0 1px 0 ${l(.07)}, 0 0 0 1px ${a(.1)}, 0 18px 36px -22px rgba(0,0,0,.9) !important; transition: box-shadow .3s ease !important; }
${t} .pmo-near:hover { box-shadow: inset 0 1px 0 ${a(.45)}, 0 0 0 1px ${a(.42)}, 0 20px 38px -20px #000 !important; }
${t} .pmo-near::after, ${i.split(", ").map(c=>c+"::after").join(", ")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0;
  background: radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 30%), ${a(.07)}, transparent 70%); transition: opacity .4s ease; }
${t} .pmo-near[data-spot]::after, ${i.split(", ").map(c=>c+"[data-spot]::after").join(", ")} { opacity: 1; }
${t} .pmo-near, ${t} [data-kpi], ${t} [data-kpi] > div { transform: none !important; translate: none !important; }
${t} [data-tour="inv-banner"] { background: linear-gradient(90deg, rgba(207,146,222,.13), rgba(207,146,222,.04)), ${n} !important; box-shadow: 0 0 0 1px ${a(.1)}; }
/* the living budget: the great dial fills its panel edge to edge */
${t} [data-living="dial"], ${t} [data-tour="kpi-strip"] > div > [data-living="dial"], ${t} [data-tour="kpi-strip"] [data-living="dial"] > div { background: #060D0A !important; border-color: ${a(.3)} !important; box-shadow: inset 0 1px 0 ${l(.1)}, 0 34px 60px -40px #000 !important; }
${t} [data-tour="kpi-strip"] [data-living="dial"] > div { box-shadow: none !important; }
/* KPI labels in sentence case (narrower than capitals, so every word stays whole down to 1280 px), up to 3 lines */
${t} .pmo-near div[title][style*="line-clamp"] { text-transform: none !important; font-size: 12px !important; font-weight: 600 !important; letter-spacing: .005em !important; line-height: 1.22 !important; -webkit-line-clamp: 3 !important; line-clamp: 3 !important; color: ${E} !important; }
${t} [data-nero="label"] { min-height: 29.3px; }
@media (max-width: 719px) { ${t} [data-nero="label"] { min-height: 44px; } }
${t} [data-kpi] div[style*="opacity: 0.55"] { opacity: .9 !important; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; top: 10px; right: 10px; width: 26px !important; height: 26px !important; opacity: 0 !important; background: ${B} !important; border-color: ${a(.35)} !important; z-index: 2; transition: opacity .3s ease !important; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
${t} .raci-card { background: linear-gradient(180deg, ${l(.03)}, transparent 45%), ${n} !important; }
${t} .raci-card .raci-amb { background: radial-gradient(circle, ${a(.05)}, transparent 70%) !important; }
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: ${u} !important; border: 1px solid ${a(.42)} !important; box-shadow: inset 0 1px 0 ${l(.06)}, 0 24px 48px -20px rgba(0,0,0,.95) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} .pmo-page h2, ${t} .pmo-page h3 { text-shadow: none; }
/* the first line of every page, and the names of its parts, are cut in the same letter as the budget */
${t} [data-page-hero] h2 { ${q} font-weight: 600 !important; font-size: 29px !important; line-height: 1.16 !important; color: #FBF6E9 !important; font-variant-numeric: lining-nums; }
${t} .pmo-page div[style*="font-size: 12px"][style*="text-transform: uppercase"][style*="letter-spacing: 2px"] { ${C} font-size: 22px !important; line-height: 1.2 !important; font-weight: 600 !important; text-transform: none !important; color: #FBF6E9 !important; }
${t} [data-page-hero] .ds-breathe { display: none; }
${h.split(", ").map(c=>c+' div[style*="font-size: 3"][style*="font-weight: 600"][style*="margin-top: 6px"]').join(", ")} { ${q} font-weight: 600 !important; font-size: 31px !important; line-height: 1.16 !important; color: #FBF6E9 !important; font-variant-numeric: lining-nums; }
/* and every page opens under a lintel of the same slab: dark where the words are, open to the stone on the right */
${t} [data-page-hero]:not([data-tour="projects-hero"]), ${h} { background: linear-gradient(90deg, ${r(.88)} 0, ${r(.76)} 52%, ${r(.42)}), var(--stage, none) 88% 34% / 1500px auto, ${n} !important; border-color: ${a(.24)} !important; box-shadow: inset 0 1px 0 ${l(.07)}, inset 0 0 0 1px ${a(.1)}, 0 22px 44px -34px #000 !important; }
${t} .pmo-page div[style*="rgb(35, 48, 107)"] { background: linear-gradient(100deg, ${B}, ${n}) !important; border-color: ${a(.3)} !important; }
/* controls that name no typeface fall back to the system's; here they speak like the rest */
:where(${t}) :where(button, input, select, textarea) { font-family: ${D}; }

/* ── buttons: solid ones are polished brass; quiet ones are lacquer with a brass lip on hover ── */
${t} [data-topbar] button, ${t} .pmo-page button:not([data-tab]):not([role="tab"]) { transition: box-shadow .2s ease, background-color .2s ease, color .2s ease, filter .2s ease !important; }
${t} [data-topbar] button:hover, ${t} .pmo-page button:not([data-tab]):not([role="tab"]):not(:disabled):not(.c-dial-r):not(.c-dial-b):not(.c-dial-c):not(.c-dial-go):not(.c-dial-grip):hover { box-shadow: inset 0 0 0 1px ${a(.62)} !important; }
${t} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow), ${t} a[style*="background: rgb(217, 178, 108)"], ${t} button[style*="background: rgb(111, 161, 226)"]:not(.ds-grow), ${t} button[style*="background: rgb(131, 171, 242)"]:not(.ds-grow), ${t} a[style*="background: rgb(111, 161, 226)"],
${t} button[style*="background: linear-gradient"][style*="rgb(217, 178, 108)"], ${t} button[style*="background: rgb(21, 36, 28)"][style*="color: rgb(255, 255, 255)"], ${t} button[style*="background: rgb(24, 80, 120)"] {
  background: ${f} !important; color: ${g} !important; border-color: #8A6532 !important; text-shadow: 0 1px 0 rgba(255,240,205,.45); box-shadow: inset 0 1px 0 rgba(255,250,232,.75), inset 0 -1px 0 rgba(90,58,16,.45), 0 1px 2px rgba(0,0,0,.6) !important; }
${t} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow):hover, ${t} button[style*="background: rgb(111, 161, 226)"]:not(.ds-grow):hover, ${t} button[style*="background: rgb(131, 171, 242)"]:not(.ds-grow):hover, ${t} button[style*="background: linear-gradient"][style*="rgb(217, 178, 108)"]:hover { filter: brightness(1.08); box-shadow: inset 0 1px 0 rgba(255,250,232,.9), inset 0 -1px 0 rgba(90,58,16,.45), 0 0 0 3px ${a(.18)} !important; }
${t} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow) svg, ${t} button[style*="background: rgb(111, 161, 226)"]:not(.ds-grow) svg, ${t} button[style*="background: rgb(131, 171, 242)"]:not(.ds-grow) svg { stroke: ${g} !important; }

${t} button[style*="background: rgb(131, 171, 242)"]:not(.ds-grow) span, ${t} button[style*="background: rgb(217, 178, 108)"]:not(.ds-grow) span { color: ${g} !important; }
/* words that act are brass, not blue */
${t} .pmo-page button[style*="color: rgb(111, 161, 226)"]:not(.ds-grow), ${t} .pmo-page button[style*="color: rgb(131, 171, 242)"]:not(.ds-grow) { color: ${e} !important; }
${t} .pmo-page button[style*="color: rgb(111, 161, 226)"]:not(.ds-grow) > svg, ${t} .pmo-page button[style*="color: rgb(131, 171, 242)"]:not(.ds-grow) > svg { stroke: ${p} !important; }
${t} [role="tab"][aria-selected="true"][style*="rgba(111, 161, 226"], ${t} button[aria-pressed="true"][style*="rgba(111, 161, 226"], ${t} button[aria-pressed="true"][style*="rgba(131, 171, 242"] { background: ${a(.18)} !important; color: ${e} !important; box-shadow: inset 0 0 0 1px ${a(.5)} !important; border-color: transparent !important; }
${t} button[aria-pressed="true"].ds-chip, ${t} [role="tab"][aria-selected="true"][style*="rgba(255, 255, 255, 0.18)"] { background: ${f} !important; color: ${g} !important; text-shadow: 0 1px 0 rgba(255,240,205,.4); box-shadow: inset 0 1px 0 rgba(255,250,232,.7), 0 1px 2px rgba(0,0,0,.5) !important; }
${t} button[aria-pressed="true"].ds-chip span { color: ${g} !important; }
${t} .pmo-page button[style*="background: rgba(111, 161, 226, 0.12)"] { background: ${a(.13)} !important; color: ${e} !important; border-color: ${a(.42)} !important; }
${t} .pt-link span[style*="color: rgb(131, 171, 242)"], ${t} .pmo-page button.pmo-focusable > span[style*="color: rgb(131, 171, 242)"] { color: ${$} !important; text-decoration: underline; text-decoration-color: ${a(.5)}; text-decoration-thickness: 1px; text-underline-offset: 3px; }
${t} [data-report-card] span[style*="color: rgb(111, 161, 226)"] { color: ${e} !important; }
${t} .pt-link:hover span { color: ${e} !important; }
/* green belongs to "approved": a green button is a plain one here */
${t} .pmo-page button[style*="color: rgb(82, 203, 140)"][style*="background: rgba(82, 203, 140"]:not([aria-pressed]):not(.ds-grow) { background: ${a(.1)} !important; color: ${e} !important; border-color: ${a(.4)} !important; }
${t} .pmo-page button[style*="color: rgb(82, 203, 140)"][style*="background: rgba(82, 203, 140"]:not([aria-pressed]):not(.ds-grow) > svg { stroke: ${p} !important; }
/* the assistant's own panels: lacquer with a brass lip instead of a violet glow */
${t} [style*="border-box border-box"] { background: linear-gradient(100deg, ${a(.11)}, ${a(.025)} 46%, transparent) padding-box, linear-gradient(${n}, ${n}) padding-box, linear-gradient(100deg, ${a(.75)}, ${a(.26)} 45%, ${S(.1)}) border-box !important; box-shadow: inset 0 1px 0 ${l(.05)}, 0 20px 40px -30px #000 !important; }
${t} .aib-aurora { display: none !important; }
${t} [data-ai-briefing-line] > span:first-child { background: ${f} !important; box-shadow: 0 0 0 2px ${n}, 0 0 0 3px ${a(.45)} !important; }
${t} [data-ai-briefing-line] > span:first-child svg { stroke: ${g} !important; color: ${g} !important; }

/* ── tabs: engraved on lacquer, the open one over a bar of brass ── */
${t} [data-tour="tab-strip"] { background: linear-gradient(180deg, ${r(.94)}, ${r(.86)}) !important; border-radius: 9px; box-shadow: inset 0 0 0 1px ${a(.13)}, inset 0 -1px 0 ${a(.3)}; }
${t} [data-tour="tab-strip"] > div:last-child { background: ${f} !important; box-shadow: 0 -8px 18px -4px ${a(.35)} !important; height: 3px !important; border-radius: 2px 2px 0 0 !important; }
${t} [data-tour="tab-strip"] button[data-tab] { transition: color .25s ease, background .25s ease !important; }
${t} [data-tour="tab-strip"] button[data-tab]:hover { color: ${e} !important; }
${t} [data-tour="tab-strip"] button[data-tab][style*="rgba(111, 161, 226, 0.08)"] { background: linear-gradient(180deg, transparent, ${a(.13)}) !important; }

/* ── tables: a header plate between two brass rules; quiet rows; a brass light from the left on the row in hand ── */
${t} table { font-feature-settings: 'tnum', 'lnum'; }
${t} .pmo-page table { background: ${r(.8)}; }
${t} table thead th { background: #0A130E !important; color: #B9B08F !important; font-family: ${D} !important; font-weight: 650 !important; font-size: 11px !important; text-transform: none; letter-spacing: .02em !important; box-shadow: inset 0 1px 0 ${a(.16)}, inset 0 -1px 0 ${a(.46)} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${S(.06)} !important; transition: background-color .2s ease !important; }
${t} table tbody tr:hover > td { background-color: #101B15 !important; }
${t} table tbody tr > td:first-child { position: relative; }
${t} table tbody tr > td:first-child::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 420px; pointer-events: none; opacity: 0; transition: opacity .25s ease; background: linear-gradient(90deg, ${a(.13)}, ${a(.03)} 48%, transparent), ${f} 0 0 / 3px 100% no-repeat; }
${t} table tbody tr:hover > td:first-child::after { opacity: 1; }
${t} table td[style*="monospace"], ${t} table td code, ${t} table td [style*="monospace"] { color: ${E} !important; font-family: 'Geist Mono', monospace !important; }

/* ── charts: drawn on lacquer with a brass pen ── */
${t} .recharts-cartesian-grid line { stroke: ${a(.13)} !important; stroke-dasharray: none; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-xAxis .recharts-cartesian-axis-line { stroke: ${a(.45)} !important; }
${t} .recharts-yAxis .recharts-cartesian-axis-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: #A9B6AC !important; font-variant-numeric: tabular-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 2.2px; stroke-linecap: round; stroke-linejoin: round; }
${t} .recharts-surface { overflow: visible; }
/* the running total on Cashflows is drawn with the brass pen, and its key with it (green is kept for approved) */
${t} [data-nero="cum"] .recharts-line-curve[stroke="#52CB8C"], ${t} [data-nero="cum"] [role="listitem"] line[stroke="#52CB8C"] { stroke: ${e} !important; }
${t} #cfCum stop { stop-color: ${p} !important; }
${t} #pmoActualFill stop:first-child { stop-opacity: .26; }
${t} #pmoActualFill stop:last-child { stop-opacity: 0; }
${t} .recharts-bar-rectangle path { stroke: rgba(255,255,255,.22); stroke-width: .6px; fill-opacity: .88; }
${t} .recharts-sector { stroke: ${n} !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${a(.06)} !important; stroke: ${a(.3)}; }
${t} .recharts-reference-line line { stroke: ${p} !important; stroke-dasharray: 3 4; stroke-opacity: .7; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: ${p} !important; stroke: #FFF4DC !important; }

/* working cards are solid: a tint never lets the stone through, and tiles inside a header are plates of the same lacquer */
${t} [style*="linear-gradient(158deg"] { background-color: ${n} !important; }
${t} .ds-kcard[style*="background: rgba(255, 255, 255, 0.0"] { background: linear-gradient(180deg, #1B2B23, #15231C) !important; border-color: ${S(.13)} !important; }
${t} [data-reports-months] > button[style*="background: transparent"] { background: ${r(.82)} !important; border-color: ${S(.2)} !important; }
${t} [data-reports-months] > button[style*="opacity: 0.55"] { opacity: .86 !important; }
${t} .evm-wf .evm-growy[style*="linear-gradient(rgb(217, 178, 108)"], ${t} .evm-wf .evm-growy[style*="linear-gradient(180deg, rgb(217, 178, 108)"] { background: linear-gradient(180deg, #52CB8C, #37986A) !important; box-shadow: none !important; }
/* the assistant is cast in brass here: its blue glass was the one thing that did not belong, and its glow the brightest */
${t} .av-root { filter: sepia(.8) saturate(1.2); }
/* person discs and the institutional navy leftovers: brass */
${t} div[style*="rgb(138, 88, 16))"], ${t} div[style*="rgb(10, 48, 96))"], ${t} div[style*="rgb(16, 96, 160))"] { background: ${f} !important; color: ${g} !important; text-shadow: none !important; }

/* ── legibility: every badge, dimmed control and loose label passes 4.5:1 against the pixels behind it ── */
${t} span[style*="background: rgb(245, 124, 124)"][style*="color: rgb(255, 255, 255)"], ${t} [data-nav="upd"] > div ~ span[style*="min-width"] { background: ${F} !important; color: #FFFFFF !important; box-shadow: 0 0 0 1px rgba(255,190,190,.25) !important; }
${t} [data-topbar] button[aria-label*="unread"] > span, ${t} #pmo-bottom-tabs span[style*="color-mix(in srgb, rgb(245, 124, 124)"], ${t} [data-sidebar] span[style*="color-mix(in srgb, rgb(245, 124, 124)"] { background: ${F} !important; color: #FFFFFF !important; }
${t} button.ds-chip > span[style*="opacity: 0.6"], ${t} .pmo-page span[style*="opacity: 0.8"][style*="color: rgb(154, 170, 159)"] { opacity: 1 !important; }
${t} .rev-dot { animation: none !important; opacity: 1 !important; }
${t} .pmo-page div[style*="border-radius: 50%"][style*="linear-gradient(140deg, rgb(217, 178, 108)"] { background: ${f} !important; color: ${g} !important; }
/* the activity log: each day on its own sheet of lacquer, so no vein runs behind a line of text */
${t} [data-log-day] { background: ${n}; border-radius: 11px; padding: 0 18px 10px; box-shadow: ${L}; }
${t} [data-log-day] > div:first-child { margin: 0 -18px 6px; padding: 10px 18px 8px !important; background: #0D1813 !important; border-radius: 11px 11px 0 0; box-shadow: inset 0 1px 0 ${l(.05)}, inset 0 -1px 0 ${a(.3)}; }
${t} [data-log-day] span[style*="border-radius: 50%"][style*="linear-gradient(140deg, rgb(217, 178, 108)"] { background: ${f} !important; color: ${g} !important; }
${t} .past-dot { opacity: 1 !important; background: ${p} !important; color: ${g} !important; }
${t} [data-nero="acts"] { opacity: .85 !important; }
${t} [data-tour="risk-header"] span[style*="color: rgb(229, 72, 77)"] { color: #FF8F8F !important; }
${t} [data-tour="risk-header"] { text-shadow: 0 0 2px ${m}, 0 0 8px ${m}, 0 0 16px ${r(.9)}; }
${t} [data-tour="updates-list"] { background: linear-gradient(180deg, ${l(.025)}, transparent 30%), ${n} !important; box-shadow: inset -1px 0 0 ${a(.24)} !important; }

@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding-top: 34px !important; padding-bottom: 26px !important; }
  ${t} [data-tour="hero"] > .pmo-scan::before { background: linear-gradient(180deg, ${r(.34)}, ${r(.6)} 22%, ${r(.6)} 84%, ${r(.34)}), var(--stage, none) 62% 50% / auto 100%; }
  ${t} [data-tour="hero"] > .pmo-scan::after { inset: 7px; }
  ${t} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${t} [data-tour="page-title"] { font-size: 21px !important; }
  ${t} [data-page-hero] h2 { font-size: 23px !important; line-height: 1.2 !important; }
  ${h.split(", ").map(c=>c+' div[style*="font-size: 2"][style*="font-weight: 600"][style*="margin-top: 6px"]').join(", ")} { ${q} font-size: 24px !important; font-weight: 600 !important; line-height: 1.2 !important; color: #FBF6E9 !important; }
  ${t} .pmo-page div[style*="font-size: 12px"][style*="text-transform: uppercase"][style*="letter-spacing: 2px"] { font-size: 19px !important; }
  /* Top 10: the stage takes a line of its own when it does not fit beside the project ID */
  ${t} .ds-top-row > span:nth-child(2) > span:first-child > span:nth-child(2) { flex-shrink: 1 !important; flex-wrap: wrap; gap: 2px 10px !important; min-width: 0; }
  .nero-lights > span { -webkit-mask: var(--vein, linear-gradient(transparent,transparent)) 62% 50% / auto 100%; mask: var(--vein, linear-gradient(transparent,transparent)) 62% 50% / auto 100%; }
}
`,live(c){R(c),j(c,{see:m,tilt:!1,magnet:!1}),W(c)}},z}function W(y){if(typeof document>"u")return;const t=document,m=t.documentElement,o=!!y.calm||m.hasAttribute("data-calm"),n=Math.min(screen.width,screen.height)<600||innerWidth<720,x=Math.min(2,window.devicePixelRatio||1),B=matchMedia("(pointer: fine)").matches&&!n;let u=t.querySelector(".nero-wall");u||(u=t.createElement("div"),u.className="nero-wall",u.setAttribute("aria-hidden","true"),u.innerHTML="<i></i><b></b>",t.body.append(u));const p=u.firstChild,e=n?760:1640,d=n?1200:1100,b=n?1e3:1400,k=n?560:400,F=n?[500,280,260,300]:[290,200,300,200,1050,200,420,200],$={name:"--slab",w:e,h:d,k:n?Math.min(x,1.6):Math.min(1.5,Math.max(1,x)),x:0,y:0,S:330,light:1.05},E=[{...$,k:.5,draft:!0},{name:"--stage",w:b,h:k,k:n?Math.min(x,1.6):x,x:640,y:1180,S:300,light:1.9,quiet:F},$,{name:"--vein",w:b,h:k,k:n?1:Math.min(x,1.5),x:640,y:1180,S:300,vein:1,quiet:F}];setTimeout(()=>U(E,(i,h)=>{m.style.setProperty(i,`url("${h}")`);const s=new Image;s.onload=s.onerror=()=>m.setAttribute("data-"+i.slice(2),""),s.src=h}),60);let A=null,v=null,g=null,a=0;const l=(i,h,s)=>{for(const w of t.querySelectorAll(i)){let C=w;for(let q=0;q<h&&C;q++)C=C.parentElement;C&&C.getAttribute("data-nero")!==s&&C.setAttribute("data-nero",s)}},S=()=>{a=0,m.toggleAttribute("data-nero-work",!t.querySelector('[data-tour="hero"]')),l('[data-tour="detail-hero"]',1,"project"),l('.pmo-near div[title][style*="line-clamp"]',2,"label"),l('button[aria-label="Edit project"]',1,"acts");const i=t.querySelector("#cfCum");if(i&&!i.closest('[data-nero="cum"]')){let w=i.parentElement;for(;w&&w!==t.body&&!w.querySelector('[role="listitem"] line');)w=w.parentElement;w&&w!==t.body&&w.setAttribute("data-nero","cum")}const h=t.querySelector('[data-tour="hero"] > .pmo-scan');if(!h||h.querySelector(".nero-lights"))return;const s=t.createElement("div");s.className="nero-lights",s.setAttribute("aria-hidden","true"),s.innerHTML="<b></b><span><i></i><u></u></span>",h.append(s),A=h.parentElement,v=s.firstChild,g=s.querySelector("u")};if(S(),new MutationObserver(()=>{a||(a=requestAnimationFrame(S))}).observe(t.body,{childList:!0,subtree:!0}),o)return;if(!B){let i=0;setInterval(()=>{t.hidden||(i++,p.style.transitionDuration="9s",p.style.transform=`translate3d(${50+42*Math.sin(i*1.3)}vw,${34+30*Math.cos(i*.9)}vh,0)`)},9e3);return}let r=null,f=0;const _=()=>{f=0;const i=r.clientX,h=r.clientY;if(p.style.transform=`translate3d(${i}px,${h}px,0)`,A&&A.isConnected&&v){const s=A.getBoundingClientRect();s.bottom>0&&(v.style.transform=`translate3d(${((.5-(i-s.left)/s.width)*s.width*.55).toFixed(0)}px,0,0) skewX(-18deg)`,g.style.transform=`translate3d(${(i-s.left).toFixed(0)}px,${(h-s.top).toFixed(0)}px,0)`)}};addEventListener("pointermove",i=>{i.pointerType!=="touch"&&(r=i,f||(f=requestAnimationFrame(_)))},{passive:!0})}export{K as default};
