import{a as Ae,c as Ee,l as Re,e as Se,b as $e,G as Ce}from"./kit2-CqjuCb-O.js";import{ad as Pe,ae as Kt}from"./index-DD9DSpPw.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const Zt=12,te=172;let Y=null;const I="cubic-bezier(.45,0,.2,1)",ve=Ce+`
uniform vec4 u_lamp;   // lamp x, y (css), radius, strength
uniform vec4 u_wave;   // gilding wave: front x (css), amplitude, -, -
uniform vec4 u_band;   // the slow passing light: direction (unit), position along it (css), strength
uniform vec4 u_sun;    // u_sun.x: a slow sheen travelling down the lapis (css y), y its strength
float sdR(vec2 p, vec4 r, float rad){ vec2 c = r.xy + .5 * r.zw; vec2 d = abs(p - c) - .5 * r.zw + rad;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - rad; }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// handmade paper: a slow cloud, a fine tooth and sparse long fibres (static)
vec3 paperCol(vec2 q, vec3 base){
  vec2 a = rot(.52) * q;
  float f = smoothstep(.76, .97, vn(vec2(a.x * .03, a.y * .36)));
  float cl = vn(q * .0042 + 3.) * .65 + vn(q * .011 + 9.) * .35 - .5;
  vec3 c = base * (1. + .06 * cl + .02 * (h21(floor(q * .9)) - .5));
  return mix(c, base * 1.025 + .01, f * .3);
}
`,Te=Array.from({length:Zt},(d,t)=>`CARD(u_c${t})`).join(" "),ye=d=>(d?`#define PHONE 1
`:"")+ve+`
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_main; uniform vec4 u_hero; uniform vec4 u_skip;
uniform vec4 u_fc;     // the card held on a phone (long-press) or under a fine pointer: css rect; u_fa its strength
uniform float u_fa;
${Array.from({length:Zt},(t,h)=>`uniform vec4 u_c${h};`).join("")}
#define CARD(R) if (R.z > 1.) { float d_ = sdR(q, R, 6.); dm = min(dm, d_); float s_ = sdR(q - vec2(0., 5.), R + vec4(3., 0., -6., 0.), 10.); sh = min(sh, s_); }

vec3 lapis(vec2 q, vec4 S){
  vec2 p = (q - S.xy) * .011;
  float m = vn(p * 1.1 + vec2(4.1, 1.7)) * .6 + vn(p * 2.6 + 3.) * .3 + vn(p * 6.3 + 1.) * .1;
  vec3 c = mix(vec3(.050, .082, .265), vec3(.112, .170, .470), smoothstep(.22, .82, m));
  c = mix(c, vec3(.15, .22, .56), .3 * smoothstep(.62, .92, vn(p * 3.9 + 9.)));
  // calcite: faint pale wisps (4 %)
  float w = abs(vn(vec2(p.x * 1.4 + m * 1.6, p.y * 2.2)) - .5);
  c = mix(c, vec3(.80, .84, .93), .042 * (1. - smoothstep(0., .03, w)));
  // polished stone: a broad soft sheen at the lamp's height
  c += vec3(.024, .036, .075) * exp(-pow((q.y - u_lamp.y) / 230., 2.)) * u_lamp.w;
  // a slow sheen travels down the polished stone, raked across its mottling
  float sy = q.y - u_sun.x + (q.x - S.x) * .55;
  c += vec3(.030, .048, .110) * exp(-sy * sy / 5200.) * u_sun.y * (.55 + .9 * smoothstep(.3, .8, m));
  return c;
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = vec2(fc.x, u_res.y - fc.y) / u_dpr;
  vec3 col;
  vec3 PAPER = vec3(.937, .902, .827);   // #EFE6D3
  if (u_side.z > 1. && sdR(q, u_side, 0.) < 0.) {
    col = lapis(q, u_side);
    // under the navigation the stone never gets lighter than #283E7E
    if (u_navr.z > 1. && sdR(q, u_navr, 0.) < 6.) col = min(col, vec3(.157, .243, .494));
    if (u_wave.y > .001) col += vec3(.06, .05, .02) * exp(-pow((q.y - u_wave.z) / 26., 2.)) * (1. - smoothstep(u_side.x, u_side.x + u_side.z, u_wave.x)) * u_wave.y;
    gl_FragColor = vec4(col + dither(), 1.); return;
  }
  if (u_skip.x > .5 && u_hero.z > 1. && sdR(q, u_hero, 4.) < -3.) { gl_FragColor = vec4(PAPER, 1.); return; }
  col = paperCol(q, PAPER);
  float inMain = u_main.z > 1. && sdR(q, u_main, 0.) < 0. ? 1. : 0.;
  float dm = 1e4, sh = 1e4;
  ${Te}
  // the lamp warms the paper a little where it stands
  vec2 lq = q - u_lamp.xy;
  col += vec3(.045, .032, .010) * exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 3.6)) * u_lamp.w;
  { float bd = dot(q, u_band.xy) - u_band.z, bd2 = bd - 1400.; col += vec3(.030, .021, .006) * (exp(-bd * bd / 52000.) + exp(-bd2 * bd2 / 52000.)) * u_band.w; }
  // mount shadows: every card sits on the paper
  if (dm > 0.) col *= 1. - (.085 * exp(-max(sh, 0.) / 8.) + .05 * exp(-dm / 1.6));
  // (the flakes are vector art over this canvas: a static tile on the page columns)
  // the wave's warm band (a page change)
  if (u_wave.y > .001) col += vec3(.040, .030, .010) * exp(-pow((q.x - u_wave.x) / 150., 2.)) * u_wave.y * (1. - .5 * inMain);
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`,we=d=>(d?`#define PHONE 1
`:"")+ve+`
uniform vec4 u_org;    // canvas origin in viewport css px
uniform vec4 u_sh;     // shamsa centre x, y (css), radius, mode (1 full, 2 quarter)
uniform vec4 u_bur;    // burnish angle, burnish gain, sweep, gild (0..1, the moment's fill)
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
uniform vec4 u_leaf;   // the flake tile's origin (viewport css px)
const float TAU = 6.2831853;
${De()}
#define PROT(R) if (R.z > 1.) { vec2 hc = R.xy + .5 * R.zw; m = min(m, smoothstep(0., 38., sdBox(q - hc, .5 * R.zw + 8.))); }

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 q = u_org.xy + vec2(fc.x, u_res.y - fc.y) / u_dpr;
  vec3 BASE = vec3(.965, .933, .867);   // the page in the frame, #F6EEDD
  vec3 col = paperCol(q, BASE);
  float m = 1.;
  PROT(u_pv) PROT(u_pc) PROT(u_ps) PROT(u_pt)
  vec2 lq = q - u_lamp.xy;
  col += vec3(.036, .026, .008) * exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 3.)) * u_lamp.w * m;
  // (on the page in the frame the passing light is a little warmer than on the paper outside: the leaf catches it)
  { float bd = dot(q, u_band.xy) - u_band.z, bd2 = bd - 1400.; col += vec3(.042, .030, .009) * (exp(-bd * bd / 52000.) + exp(-bd2 * bd2 / 52000.)) * u_band.w * m; }
  // the stage's flakes are vector art over this canvas (.hs-leaf); the canvas paints the light they catch
  if (m > .02) col = mix(col, leafLight(q, col), m);
  // the shamsa itself is vector art over this canvas (razor-sharp at any resolution); the canvas gives it the page:
  // a soft shadow cast away from the light, the warm light its gold throws back, and the light along the burnish
  if (u_sh.z > 1.) {
    float R = u_sh.z;
    vec2 l2 = vec2(cos(u_bur.x), sin(u_bur.x));
    vec2 w2 = (q - u_sh.xy) / R;
    float rr = length(w2), rs = length(w2 + l2 * .06);
    col *= 1. - .16 * (1. - smoothstep(.80, 1.02, rs)) * m * u_bur.w;   // (no shadow while it is still an ink drawing)
    float face = max(0., dot(w2 / max(rr, 1e-3), l2));
    col += vec3(.13, .085, .0) * exp(-max(rr - .85, 0.) / .22) * (.35 + .65 * pow(face, 2.)) * u_bur.w * m * step(.84, rr);
    // a slow breath of warm light round the gold (one breath in 7 s)
    float br = .5 + .5 * sin(u_time * 6.2832 / 7. + 1.2);
    float bg = 1.;
#ifdef PHONE
    bg = 1.7;
#endif
    col += vec3(.16, .11, .02) * bg * (.5 + .5 * br) * exp(-pow(max(rr - .82, 0.) / (.27 + .09 * br), 1.5)) * step(.8, rr) * u_bur.w * (.55 + .45 * m);
    // the burnish streak continues as light on the page, on both sides of the medallion
    float al = abs(dot(w2 / max(rr, 1e-3), vec2(-l2.y, l2.x)));
    col += vec3(.06, .045, .012) * exp(-al * al / .006) * exp(-max(rr - .9, 0.) / .9) * step(.86, rr) * u_bur.w * m;
  }
  // a breath of clear page under the figures (soft-edged, never a visible plate)
  col = mix(col, vec3(.984, .965, .922), .42 * (1. - m));
  if (u_wave.y > .001) col += vec3(.035, .026, .009) * exp(-pow((q.x - u_wave.x) / 150., 2.)) * u_wave.y * m;
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`,y=d=>(Math.round(d*100)/100).toString(),lt=(d,t)=>[d*Math.cos(t),d*Math.sin(t)],Ft=(d,t)=>{const[h,x]=lt(d,t);return y(h)+" "+y(x)},st=Math.PI*2,de=d=>`M${y(d)} 0A${y(d)} ${y(d)} 0 1 1 ${y(-d)} 0A${y(d)} ${y(d)} 0 1 1 ${y(d)} 0Z`,Gt=(d,t)=>de(t)+de(d);function ee(d,t,h,x=1){const m=[],f=[];for(let c=0;c<=18;c++){const M=c/18,u=d+(t-d)*M,P=h*x*Math.pow(Math.max(Math.sin(Math.PI*M),0),.85)*(1-.2*M);m.push(Ft(u,-P)),f.push(Ft(u,P))}return"M"+m.join("L")+"L"+f.reverse().join("L")+"Z"}function Be(d,t,h,x=1){const m=[];for(let f=0;f<=18;f++){const c=f/18,M=d+(t-d)*c;m.push(Ft(M,-h*x*Math.pow(Math.max(Math.sin(Math.PI*c),0),.85)*(1-.2*c)))}return"M"+m.join("L")+"Z"}function Le(d,t,h){return`M${Ft(d,-h)}L${Ft(t,0)}L${Ft(d,h)}Z`}function be(d){const t=[];for(let h=0;h<16;h++)t.push(Ft(h%2?d/Math.cos(Math.PI/8):d*Math.SQRT2,h*st/16+Math.PI/4));return"M"+t.join("L")+"Z"}function Jt(d,t,h,x,w){const m=Math.max(4,Math.ceil((h-t)/(st/360))),f=[];for(let c=0;c<=m;c++){const M=t+(h-t)*c/m;f.push(Ft(x+d*w*Math.sin(8*M),M))}return"M"+f.join("L")}function qe(){let M="";for(let n=0;n<32;n++)M+=`<path transform="rotate(${y(n*360/32)})" d="${Le(84,n%2?93:100,n%2?.028:.036)}"/>`;const u=ee(50+.6,80-.4,st/16*.44),P=ee(50+4.2,80-3.4,st/16*.44,.56),_=Be(50+.6,80-.4,st/16*.44);let $="",a="",A="",J="",U="";for(let n=0;n<16;n++){const q=y(n*360/16);$+=`<use href="#hsP" transform="rotate(${q})"/>`,a+=`<use href="#hsPi" transform="rotate(${q})"/>`,U+=`<use href="#hsPh" transform="rotate(${q})"/>`,A+=`<use href="#hsPv" transform="rotate(${q})"/>`;const G=(n+.5)*st/16;J+=`<circle cx="${y(lt(76.4,G)[0])}" cy="${y(lt(76.4,G)[1])}" r="1.5"/><circle cx="${y(lt(71.2,G)[0])}" cy="${y(lt(71.2,G)[1])}" r=".95"/>`}let W="";for(let n=0;n<64;n++){const[q,G]=lt(82.5,n*st/64);W+=`<circle cx="${y(q)}" cy="${y(G)}" r="1.05"/>`}let D="";for(let n=0;n<8;n++){const[q,G]=lt(9.6,n*st/8+st/16);D+=`<circle cx="${y(q)}" cy="${y(G)}" r=".9"/>`}const et=(35+46.5)/2,at=(46.5-35)*.3,v=Jt(1,0,st,et,at)+"Z",H=Jt(-1,0,st,et,at)+"Z";let $t="",T="";for(let n=0;n<16;n++){const q=n*Math.PI/8,G=.2;n%2?T+=Jt(-1,q-G,q+G,et,at):$t+=Jt(1,q-G,q+G,et,at)}const X=be(18.5),L=be(15.2),bt=`<path d="${Gt(80,85)}" fill-rule="evenodd"/><use href="#hsCrown"/><path d="${Gt(46.5,50)}" fill-rule="evenodd"/><path d="${Gt(32,35)}" fill-rule="evenodd"/><g fill="none" stroke-width="2.3" stroke-linejoin="round"><path d="${v}"/><path d="${H}"/></g><path d="${de(32)}"/>`,Q=n=>`<defs>
<path id="hsP" d="${u}"/><path id="hsPi" d="${P}"/><path id="hsPh" d="${_}"/><path id="hsPv" d="M${y(53)} 0L${y(80-4.5)} 0"/><g id="hsCrown">${$}</g>
<linearGradient id="${n}H" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A3005" stop-opacity=".34"/><stop offset=".55" stop-color="#4A3005" stop-opacity=".16"/><stop offset="1" stop-color="#4A3005" stop-opacity=".06"/></linearGradient>
<radialGradient id="${n}L" cx="-.18" cy="-.24" r="1.15" gradientUnits="objectBoundingBox" fx="-.1" fy="-.1"><stop offset="0" stop-color="#3550B4"/><stop offset=".45" stop-color="#1C2C80"/><stop offset="1" stop-color="#0C154A"/></radialGradient>
<radialGradient id="${n}Lg" cx="0" cy="0" r="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2B44A6"/><stop offset=".55" stop-color="#1A2A7C"/><stop offset=".93" stop-color="#101A58"/><stop offset="1" stop-color="#0A1244"/></radialGradient>
<linearGradient id="${n}G" x1="-70" y1="-85" x2="70" y2="85" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".28" stop-color="#E4BD5C"/><stop offset=".55" stop-color="#C08F2E"/><stop offset=".8" stop-color="#9A6D1C"/><stop offset="1" stop-color="#C69A3C"/></linearGradient>
<linearGradient id="${n}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".22" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".74" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient>
<radialGradient id="${n}B" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".35" stop-color="#EFCB72"/><stop offset=".8" stop-color="#B58424"/><stop offset="1" stop-color="#7E5812"/></radialGradient>
<pattern id="${n}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern>
<linearGradient id="${n}K" x1="-60" y1="-75" x2="60" y2="75" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset=".42" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".6" stop-color="#3A2600" stop-opacity="0"/><stop offset="1" stop-color="#3A2600" stop-opacity=".3"/></linearGradient>
<mask id="${n}M" maskUnits="userSpaceOnUse" x="-104" y="-104" width="208" height="208"><g fill="#fff" stroke="#fff">${bt}</g></mask>
</defs>`,zt=n=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true">${Q(n)}
<g fill="url(#${n}Lg)" stroke="#C99A2E" stroke-width=".35" stroke-linejoin="round">${M}</g>
<circle r="85" fill="url(#${n}Lg)"/>
<circle r="${85+.3}" fill="none" stroke="#7C5A15" stroke-width=".6"/>
<path d="${Gt(80,85)}" fill-rule="evenodd" fill="url(#${n}G)"/>
<g fill="none" stroke-width=".45"><circle r="${80+.55}" stroke="#6E4E12"/><circle r="${85-.55}" stroke="#6E4E12"/><circle r="${85-1.1}" stroke="#FFF2C6" stroke-opacity=".6"/></g>
<g fill="#F7DE98" stroke="#6E4E12" stroke-width=".3">${W}</g>
<g fill="url(#${n}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${$}</g>
<g fill="url(#${n}H)">${U}</g>
<g fill="none" stroke-linecap="round"><g stroke="#6E4E12" stroke-width=".5" stroke-opacity=".7">${A}</g><g stroke="#FFF4CC" stroke-width=".32" stroke-opacity=".8" transform="rotate(.6)">${A}</g></g>
<g fill="none" stroke="#7A5612" stroke-width=".42" stroke-opacity=".8">${a}</g>
<g fill="none" stroke="#FFF4CC" stroke-width=".38" stroke-opacity=".75" transform="translate(-.35 -.35)">${a}</g>
<g fill="#E9C56A" stroke="#6E4E12" stroke-width=".3">${J}</g>
<path d="${Gt(46.5,50)}" fill-rule="evenodd" fill="url(#${n}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="${(46.5+50)/2}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="${H}" stroke="#0E1850" stroke-width="3.6"/><path d="${H}" stroke="url(#${n}G)" stroke-width="2.1"/><path d="${H}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${v}" stroke="#0E1850" stroke-width="3.6"/><path d="${v}" stroke="url(#${n}G)" stroke-width="2.1"/><path d="${v}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${T}" stroke="#0E1850" stroke-width="3.6"/><path d="${T}" stroke="url(#${n}G)" stroke-width="2.1"/><path d="${T}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
</g>
<path d="${Gt(32,35)}" fill-rule="evenodd" fill="url(#${n}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="32" fill="#B98A2C"/><circle r="32" fill="url(#${n}D)"/>
<path d="${X}" fill="url(#${n}G)" stroke="#5E420C" stroke-width=".7" stroke-linejoin="round"/>
<path d="${L}" fill="none" stroke="#FFF2C6" stroke-width=".45" stroke-opacity=".8" stroke-linejoin="round"/>
<circle r="11.6" fill="url(#${n}Lg)" stroke="#6E4E12" stroke-width=".5"/>
<g fill="#F2D58A">${D}</g>
<circle r="7.2" fill="url(#${n}B)" stroke="#6E4E12" stroke-width=".45"/>
<rect x="-104" y="-104" width="208" height="208" fill="url(#${n}K)" mask="url(#${n}M)"/>
</svg>`,dt=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208"><defs><path id="hsP" d="${u}"/><g id="hsCrown">${$}</g></defs><g fill="#fff" stroke="#fff">${bt}</g></svg>`,ot=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${u}"/><path id="hsPi" d="${P}"/></defs><g fill="none" stroke="#5A4520" stroke-opacity=".62" stroke-width=".55" stroke-linejoin="round">${M}<circle r="85"/><circle r="80"/>${$}${a}<circle r="50"/><circle r="${46.5}"/><path d="${v}"/><path d="${H}"/><circle r="35"/><circle r="32"/><path d="${X}"/><circle r="11.6"/><circle r="7.2"/></g></svg>`,ct=n=>{let q="",G="";for(let ht=n;ht<16;ht+=2){const rt=y(ht*360/16);q+=`<use href="#hsP" transform="rotate(${rt})"/>`,G+=`<use href="#hsPi" transform="rotate(${rt})"/>`}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${u}"/><path id="hsPi" d="${P}"/><radialGradient id="hsLit${n}" cx="0" cy="0" r="80" gradientUnits="userSpaceOnUse"><stop offset=".62" stop-color="#FFF8DE" stop-opacity="0"/><stop offset=".78" stop-color="#FFF7D8" stop-opacity=".78"/><stop offset=".9" stop-color="#FFF3C6" stop-opacity=".5"/><stop offset="1" stop-color="#FFEDB4" stop-opacity=".12"/></radialGradient></defs><g fill="url(#hsLit${n})">${q}</g><g fill="none" stroke="#FFFCEC" stroke-width=".55" stroke-opacity=".9">${G}</g></svg>`};return{art:zt,mask:dt,ink:ot,lit0:ct(0),lit1:ct(1)}}function Ie(){let d="",t="",h="";for(let x=0;x<64;x++){const w=x%4,m=w===0?275:w===2?205:155,f=x*st/64,[c,M]=lt(106,f),[u,P]=lt(m,f),_=`<line x1="${y(c)}" y1="${y(M)}" x2="${y(u)}" y2="${y(P)}"/>`;if(w%2===0?d+=_:t+=_,w===0){const[$,a]=lt(m+4,f);h+=`<circle cx="${y($)}" cy="${y(a)}" r="1.5"/>`}}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-290 -290 580 580" aria-hidden="true"><defs><radialGradient id="hsTf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(200 120)"><stop offset="0" stop-color="#fff"/><stop offset=".52" stop-color="#fff"/><stop offset=".76" stop-color="#8c8c8c"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="hsTm" maskUnits="userSpaceOnUse" x="-290" y="-290" width="580" height="580"><rect x="-290" y="-290" width="580" height="580" fill="url(#hsTf)"/></mask></defs><g mask="url(#hsTm)"><g stroke-linecap="round" vector-effect="non-scaling-stroke"><g stroke="#B88A26" stroke-width=".9" stroke-opacity=".75">${d}</g><g stroke="#2A3A8E" stroke-width=".7" stroke-opacity=".5">${t}</g></g><g fill="#C99A2E">${h}</g></g></svg>`}function xe(d){const t=_=>{const $=(_/(Math.PI/6)%1+1)%1;return 80+13*Math.pow(Math.sin(Math.PI*$),.7)},h=[];for(let _=0;_<=90;_++){const $=Math.PI/2*_/90;let a=t($);const A=Math.abs($-Math.PI/4);A<.07&&(a+=13*(1-A/.07)),h.push(Ft(a,$))}const w="M0 0L"+h.join("L")+"Z",m=ee(36,72,.2),f=ee(40,68.5,.2,.55);let c="",M="",u="";for(const _ of[15,45,75])c+=`<path transform="rotate(${_})" d="${m}"/>`,M+=`<path transform="rotate(${_})" d="${f}"/>`;for(const _ of[30,60]){const[$,a]=lt(66,_*Math.PI/180);u+=`<circle cx="${y($)}" cy="${y(a)}" r="1.9"/>`;const[A,J]=lt(57,_*Math.PI/180);u+=`<circle cx="${y(A)}" cy="${y(J)}" r="1.1"/>`}let P="";for(let _=1;_<12;_++){const[$,a]=lt(30.5,_*Math.PI/24);P+=`<circle cx="${y($)}" cy="${y(a)}" r=".95"/>`}return d==="lit"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><g stroke-linejoin="round"><path d="${w}" fill="none" stroke="#FFF6D6" stroke-width="2" stroke-opacity=".95"/><g fill="#FFF7DC" fill-opacity=".62">${c}</g><g fill="none" stroke="#FFFDF2" stroke-width=".6">${M}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="#FFF4CE" fill-opacity=".5"/></g></svg>`:d==="mask"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110"><g fill="#fff" stroke="#fff" stroke-linejoin="round"><path d="${w}" fill="none" stroke-width="2.6"/><g stroke-width=".5">${c}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" stroke="none"/></g></svg>`:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><defs><radialGradient id="${d}L" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2E48AC"/><stop offset=".6" stop-color="#1A2A7C"/><stop offset="1" stop-color="#0E1752"/></radialGradient><linearGradient id="${d}G" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".35" stop-color="#DDB052"/><stop offset=".7" stop-color="#A9781F"/><stop offset="1" stop-color="#D7AE52"/></linearGradient><linearGradient id="${d}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".25" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".76" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient><pattern id="${d}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern></defs><path d="${w}" fill="url(#${d}L)"/><path d="${w}" fill="none" stroke="#5E420C" stroke-width="3.4" stroke-linejoin="round"/><path d="${w}" fill="none" stroke="url(#${d}G)" stroke-width="2.2" stroke-linejoin="round"/><path d="${w}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7" stroke-linejoin="round" transform="translate(-.3 -.3)"/><g fill="url(#${d}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${c}</g><g fill="none" stroke="#FFF4CC" stroke-width=".4" stroke-opacity=".75">${M}</g><g fill="#F2D58A" stroke="#6E4E12" stroke-width=".3">${u}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="url(#${d}G)" stroke="#6E4E12" stroke-width=".45"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="#B98A2C"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="url(#${d}D)"/><g fill="#F7DE98" stroke="#6E4E12" stroke-width=".25">${P}</g><path d="M0 0L13 0A13 13 0 0 1 0 13Z" fill="url(#${d}L)" stroke="#6E4E12" stroke-width=".45"/><path d="M0 0L7 0A7 7 0 0 1 0 7Z" fill="url(#${d}G)" stroke="#6E4E12" stroke-width=".4"/></svg>`}function ce(d,t,h,x,w){let m=d>>>0;const f=()=>(m=m*1664525+1013904223>>>0,m/4294967296),c=[];for(let M=0;M<h;M++){const u=f()*t,P=f()*t,_=x+(w-x)*Math.pow(f(),1.8),$=f()*6.28,a=f()*6.28,A=f()*360,J=f(),U=_>1.6?7:5,W=Math.sqrt(1+.9*($/6.28%1)),D=[];for(let T=0;T<U;T++){const X=(T+.2+.6*f())/U*st,L=_*(.6+.4*f())*(1+.1*Math.sin(2*X+a));D.push([L*Math.cos(X)*W,L*Math.sin(X)/W])}const et=D.map(([T,X])=>y(T)+" "+y(X)),at=Math.floor(U/2),v=_*.12*Math.cos(a),H=_*.12*Math.sin(a),$t="M"+D.slice(0,at+1).map(([T,X])=>y(T)+" "+y(X)).join("L")+"L"+y(v)+" "+y(H)+"Z";c.push({i:M,cx:u,cy:P,r:_,rot:A,tone:J,d:"M"+et.join("L")+"Z",facet:$t})}return c}function pe(d,t,h,x,w,m,f=1){let c="",M="";for(const{i:u,cx:P,cy:_,r:$,rot:a,tone:A,d:J,facet:U}of ce(d,t,h,x,w))for(const W of[0,-t,t])for(const D of[0,-t,t]){if(P+W<-$*2||P+W>t+$*2||_+D<-$*2||_+D>t+$*2)continue;const et=`translate(${y(P+W)} ${y(_+D)}) rotate(${y(a)})`;if(m===!0){M+=`<path transform="${et}" d="${J}" fill="#fff"/>`;continue}W===0&&D===0&&(c+=`<linearGradient id="g${d}_${u}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${A>.5?"#F4DC97":"#E6C474"}"/><stop offset=".48" stop-color="${A>.5?"#E2BC62":"#CFA24A"}"/><stop offset=".52" stop-color="#B98B2E"/><stop offset="1" stop-color="${A>.3?"#D8B25A":"#A9802A"}"/></linearGradient>`),M+=`<g transform="${et}"><path d="${J}" fill="url(#g${d}_${u})"${$>1.6?' stroke="#8A6518" stroke-opacity=".55" stroke-width=".3" stroke-linejoin="round"':""}/>`+($>1.2?`<path d="${U}" fill="${A>.5?"#FFF4CF":"#5A3D08"}" fill-opacity="${A>.5?".42":".2"}"/>`:"")+"</g>"}return m==="parts"?[c,M]:`<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}">${c?"<defs>"+c+"</defs>":""}<g opacity="${f}">${M}</g></svg>`}const he=[7,331,34,1.3,3.9];function De(){const[d,t,h,x,w]=he,m=f=>`GL(${f.cx.toFixed(2)}, ${f.cy.toFixed(2)}, ${f.r.toFixed(2)}, ${(f.rot*Math.PI/180).toFixed(3)})`;return`
#define GL(X, Y, R, O) { vec2 d = p - vec2(X, Y); d -= ${t}. * floor(d / ${t}. + .5); float L = length(d); if (L < R * 9.) { vec2 c = q - d, od = vec2(cos(O), sin(O)); vec2 ld = u_lamp.xy - c; float dl = length(ld); float g = pow(max(0., dot(ld / max(dl, 1.), od)), 6.) * exp(-(dl * dl) / (u_lamp.z * u_lamp.z)) * u_lamp.w * 1.3; float bd = dot(c, u_band.xy) - u_band.z, bd2 = bd - 1400.; g += (exp(-bd * bd / 9000.) + exp(-bd2 * bd2 / 9000.)) * u_band.w * (.25 + .75 * pow(abs(dot(od, vec2(.8, .6))), 4.)); if (u_wave.y > .001) g += exp(-pow((c.x - u_wave.x) / 70., 2.)) * u_wave.y * .6; g = clamp(g, 0., 1.4); col += vec3(1., .84, .46) * g * .42 * exp(-pow(max(L - R * .8, 0.) / (R * 1.5), 2.)); float sp = smoothstep(.55, 1.2, g) * step(2.6, R); if (sp > .001) col += vec3(1., .93, .74) * sp * .75 * (exp(-abs(d.y) * 1.3) * exp(-abs(d.x) / (R * 1.7)) + exp(-abs(d.x) * 1.3) * exp(-abs(d.y) / (R * 1.7))); } }
vec3 leafLight(vec2 q, vec3 col){
  // most of the page is far from every light: skip the flakes there (cheap on any GPU)
  vec2 lq = q - u_lamp.xy; float bq = dot(q, u_band.xy) - u_band.z, bq2 = bq - 1400.;
  float near = max(exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 4.)) * u_lamp.w, (exp(-bq * bq / 40000.) + exp(-bq2 * bq2 / 40000.)) * u_band.w);
  if (near < .02 && u_wave.y < .001) return col;
  vec2 p = q - u_leaf.xy;
  ${ce(d,t,h,x,w).map(m).join(`
  `)}
  return col;
}
`}const Ke={APP:ye,HERO:we,N_CARDS:Zt};let Qt=null;function Ze(){if(Qt)return Qt;const d="hashiya",t=`html[data-theme="${d}"]`,h="#F4ECDC",x="#FBF6EB",w="#FFFBF2",m="#F3EBDA",f="#17256A",c="#24318F",M="#2E3FAE",u="#C99A2E",P="#A27A1E",_="#7C5A15",$="#F2D58A",a="#B23A26",A="#161B33",J="#34385A",U="#55536A",W="#5E5B70",D="#F1E9D6",et="#C9C0E0",at=i=>`rgba(22,27,51,${i})`,v=i=>`rgba(201,154,46,${i})`,H=i=>`rgba(244,236,220,${i})`,$t="'Markazi Text', Georgia, serif",T="'Alegreya Sans', 'Inter Tight', system-ui, sans-serif",X="'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace",L=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,bt=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi] > div`,Q=(i,F)=>i.split(", ").map(Z=>Z+F).join(", "),zt=["su_requested","carry_forward","total_capex"].map(i=>`${t} [data-kpi="${i}"] > div`).join(", "),dt=`${t} [data-hs-phdr]`,ot=`0 0 0 1px var(--edge, ${v(.5)}), 0 1px 0 rgba(255,255,255,.7), 0 2px 3px rgba(80,60,20,.08), 0 12px 24px -16px rgba(80,60,20,.30)`,ct=`0 0 0 1px var(--edge, ${v(.75)}), 0 0 0 2px ${w}, 0 0 0 3px ${c}, 0 2px 3px rgba(80,60,20,.08), 0 14px 26px -16px rgba(80,60,20,.34)`,n=i=>Math.round(i*10)/10,q=(i,F,Z)=>{let Bt="M7 0",pt="",Ct="";for(let nt=0;nt<=210;nt+=3)Bt+=`L${n(7+2.6*Math.sin(nt/210*Math.PI*4))} ${nt}`;for(let nt=0;nt<7;nt++){const vt=12+nt*30,yt=7+2.6*Math.sin(vt/210*Math.PI*4),_t=nt%2?1:-1,At=yt+_t*5.6,re=vt-6.5;pt+=`<path d='M${n(yt)} ${vt}Q${n(yt+_t*1.4)} ${n(vt-6.8)} ${n(At)} ${n(re)}Q${n(yt+_t*5)} ${n(vt-1)} ${n(yt)} ${vt}Z'/>`;let Vt="";const ne=yt-_t*.6,Lt=vt+8;for(let Pt=0;Pt<=14;Pt++){const Nt=Pt*.42,Yt=4.2*Math.exp(-.16*Nt),ft=ne-_t*(Yt*Math.cos(Nt)-4.2)*-1,Wt=Lt-Yt*Math.sin(Nt);Vt+=`${Pt?"L":"M"}${n(ft)} ${n(Wt)}`}Ct+=`<path d='${Vt}'/>`}return`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='210' viewBox='0 0 14 210'><g opacity='${Z}'><path d='${Bt}' fill='none' stroke='${i}' stroke-width='.9'/><g fill='none' stroke='${i}' stroke-width='.7' stroke-linecap='round'>${Ct}</g><g fill='${F}'>${pt}</g></g></svg>`)}")`},G=q(u,u,.85),ht=q($,"#FFE9A8",1),rt=`linear-gradient(90deg, ${P}, ${$} 18%, ${u} 34%, #E7C46C 52%, ${P} 66%, ${$} 82%, ${u})`,Mt=rt.replace("90deg","180deg"),xt=(i,F,Z,it)=>[`linear-gradient(${i}, ${i}) right ${F}px top ${F}px / calc(var(--${it}1, 1) * (100% - ${2*F}px)) ${Z}px no-repeat`,`linear-gradient(${i}, ${i}) left ${F}px top ${F}px / ${Z}px calc(var(--${it}2, 1) * (100% - ${2*F}px)) no-repeat`,`linear-gradient(${i}, ${i}) left ${F}px bottom ${F}px / calc(var(--${it}3, 1) * (100% - ${2*F}px)) ${Z}px no-repeat`,`linear-gradient(${i}, ${i}) right ${F}px bottom ${F}px / ${Z}px calc(var(--${it}4, 1) * (100% - ${2*F}px)) no-repeat`].join(", "),ae=(i,F)=>[`${rt} right ${i}px top ${i}px / calc(var(--g1, 0) * (100% - ${2*i}px)) ${F}px no-repeat`,`${Mt} left ${i}px top ${i}px / ${F}px calc(var(--g2, 0) * (100% - ${2*i}px)) no-repeat`,`${rt} left ${i}px bottom ${i}px / calc(var(--g3, 0) * (100% - ${2*i}px)) ${F}px no-repeat`,`${Mt} right ${i}px bottom ${i}px / ${F}px calc(var(--g4, 0) * (100% - ${2*i}px)) no-repeat`].join(", "),St=(i,F)=>[`${rt} left ${i}px top ${i}px / calc(100% - ${2*i}px) ${F}px no-repeat`,`${Mt} left ${i}px top ${i}px / ${F}px calc(100% - ${2*i}px) no-repeat`,`${rt} left ${i}px bottom ${i}px / calc(100% - ${2*i}px) ${F}px no-repeat`,`${Mt} right ${i}px top ${i}px / ${F}px calc(100% - ${2*i}px) no-repeat`].join(", "),oe="radial-gradient(9px circle at var(--pen-x, -40px) var(--pen-y, -40px), rgba(255,246,214,.98), rgba(242,213,138,.55) 45%, transparent 70%), "+ae(10,3)+", "+xt("rgba(201,154,46,.24)",10,3,"p")+", "+xt(at(.38),11,1,"p")+", "+xt("rgba(23,37,106,.78)",6,1,"p")+", "+xt("rgba(178,58,38,.78)",15,1,"p");if(!Y){const i=qe(),F=Ie(),Z=it=>`url("data:image/svg+xml,${encodeURIComponent(it)}")`;Y={art:i.art("hsA"),ink:i.ink,lit0:i.lit0,lit1:i.lit1,tarsi:F,mask:Z(i.mask),leafA:pe(...he,"parts"),leafB:pe(19,211,26,.55,1.15,"parts"),pyrite:Z(pe(11,263,30,.55,1.45,!1,.82)),crn:["tl","tr","bl","br"].map(it=>`<div class="${it}">${xe("hsK"+it)}<em>${xe("lit")}</em></div>`).join("")+'<p class="hs-spk"></p>'}}const Ot=(i,F,Z)=>`conic-gradient(from 0deg, rgba(70,44,0,${Z}) 0deg 2deg, transparent 40deg, rgba(255,228,150,.10) 58deg, rgba(255,236,176,${F}) 78deg, rgba(255,246,214,${i}) 88deg 92deg, rgba(255,236,176,${F}) 102deg, rgba(255,228,150,.10) 122deg, transparent 140deg, rgba(70,44,0,${Z}) 178deg 182deg, transparent 220deg, rgba(255,228,150,.10) 238deg, rgba(255,236,176,${F}) 258deg, rgba(255,248,222,${i}) 268deg 272deg, rgba(255,236,176,${F}) 282deg, rgba(255,228,150,.10) 302deg, transparent 320deg, rgba(70,44,0,${Z}) 358deg 360deg)`;return Qt={key:d,name:"Hashiya",mode:"light",group:"2.0",blurb:"A burnished shamsa on gold-flecked paper with a lapis margin. The gilded share of the frame is the DF released.",swatch:{side:f,page:h,hero:"#F6EEDD",accent:u,line:c},fonts:[Kt("Markazi Text","v2/hashiya-markazi.woff2","400 700"),Kt("Alegreya Sans","v2/hashiya-alegreyasans-500.woff2","500"),Kt("Alegreya Sans","v2/hashiya-alegreyasans-700.woff2","700"),Kt("Inter Tight","v2/inter-tight.woff2","100 900"),Kt("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:T,body:T,mono:X},type:{display:{fontWeight:700,letterSpacing:"0"},h1:{fontWeight:700,letterSpacing:"0"},h2:{fontWeight:700,letterSpacing:"0"},metricXL:{fontFamily:T,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},metric:{fontFamily:T,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},metricSm:{fontFamily:T,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},label:{fontFamily:T,fontWeight:700,fontSize:10.5,letterSpacing:"0.08em"},mono:{fontFamily:X,fontWeight:500,fontVariantNumeric:"tabular-nums",letterSpacing:"0"}},r:{sm:3,md:4,lg:5,xl:6},brand:{blue:c,blueBright:M,gold:u,goldDeep:P,goldText:_,blueText:c},data:{positive:"#22663F",info:"#1F4C9F",warning:"#9C6511",danger:a,neutral:"#625E70",violet:"#5E3F94",cyan:"#1F6E7A"},dataText:{positive:"#1C5A36",info:"#1F4C9F",warning:"#83540C",danger:"#9E3220",neutral:U,violet:"#523A80",cyan:"#175F68"},tokens:{page:h,pageAlt:h,surface:x,surfaceRaised:w,surfaceHi:m,surfaceFloat:w,surfaceOver:w,glass:w,sidebar:f,sidebarFg:D,sidebarFgSoft:et,sidebarFgOn:"#FFFFFF",sidebarName:D,sidebarBorder:v(.35),sidebarHover:"rgba(242,213,138,.10)",sidebarLogoFilter:"brightness(0) invert(.88) sepia(.9) saturate(2.6) hue-rotate(-4deg)",header:H(.95),border:at(.1),borderStrong:at(.18),borderAccent:v(.5),text:A,textSoft:J,muted:U,dim:W,onAccent:"#FFFFFF",inputBg:w,inputBorder:at(.16),inputFocus:c,rowAlt:"transparent",rowHover:v(.08),rowActive:"rgba(36,49,143,.08)",shadowSm:`0 0 0 1px ${v(.45)}, 0 6px 14px -12px rgba(80,60,20,.35)`,shadow:ot,shadowLg:`0 0 0 1px ${v(.6)}, 0 24px 44px -24px rgba(80,60,20,.45)`,glowSoft:i=>`0 0 0 1px ${i}99, 0 12px 24px -16px rgba(80,60,20,.4)`,glowRingHover:i=>`0 0 0 1.5px ${i}, 0 0 0 4px ${i}1F, 0 14px 28px -18px rgba(80,60,20,.45)`,wash:"16",washStrong:"26",badge:"1F",ring:"55",glow:"30",goldText:_,cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"rgba(251,246,235,0.66)",heroBorder:"transparent",heroFg:A,heroFgSoft:J,heroFgMuted:U,heroFgDim:W,heroDivider:v(.45),heroAccent:c,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:c,blueBright:M,gold:u},css:Ee(d,{tip:w,navActive:rt,navShadow:`inset 0 0 0 1px ${$}, 0 2px 8px -2px rgba(0,0,0,.45)`,navOn:A,rail:a,railGlow:"none",railExtra:"border-radius: 0 !important;",tile:"transparent",icon:A,hoverIcon:$,hoverTile:"transparent",tabOn:$,tabArt:""})+Re(d,{see:{shell:"transparent",page:H(.32)},tilt:!1,magnet:!0})+Se(d,{rise:6,ms:700,step:45,ease:I})+`
${t} body { background: #EFE6D3 !important; font-variant-numeric: lining-nums; }
${t} .pmo-grid { display: none !important; }
${t} ::selection { background: ${v(.35)}; color: ${A}; }
${t} { --edge: ${v(.5)}; }
/* a canvas shows only once it has drawn (an undrawn WebGL canvas is black); the first live frame fades in */
${t} body > canvas.pmo-living, ${t} .pmo-scan > canvas.pmo-living { opacity: 0; transition: opacity .6s ${I}; }
${t}:is([data-living-app="gl"], [data-living-app="2d"], [data-living-app="still"], [data-living-app="paused"]) body > canvas.pmo-living { opacity: 1; }
${t}:is([data-living-hero="gl"], [data-living-hero="2d"], [data-living-hero="still"], [data-living-hero="paused"]) .pmo-scan > canvas.pmo-living { opacity: 1; }
/* Alegreya Sans defaults to oldstyle figures: every figure set in it is lining and tabular */
${t} [style*="Alegreya"] { font-variant-numeric: lining-nums tabular-nums !important; }   /* inherited by the children (a [style] selector with a descendant re-styled the whole subtree on every inline style change) */
/* the risk register's literal colours, as text, take mineral inks on paper */
${t} [style^="color: rgb(229, 72, 77)"], ${t} [style*="; color: rgb(229, 72, 77)"] { color: #9E3220 !important; text-shadow: none !important; }
${t} [style^="color: rgb(232, 166, 60)"], ${t} [style*="; color: rgb(232, 166, 60)"] { color: #83540C !important; text-shadow: none !important; }
${t} [style^="color: rgb(216, 176, 74)"], ${t} [style*="; color: rgb(216, 176, 74)"] { color: #6E520E !important; text-shadow: none !important; }
${t} [style^="color: rgb(34, 196, 168)"], ${t} [style*="; color: rgb(34, 196, 168)"] { color: #175F68 !important; text-shadow: none !important; }
${t} [style^="color: rgb(201, 154, 46)"], ${t} [style*="; color: rgb(201, 154, 46)"] { color: ${_} !important; }
${t} button[style*="color: rgb(156, 101, 17)"], ${t} [style^="color: rgb(156, 101, 17)"], ${t} [style*="; color: rgb(156, 101, 17)"] { color: #83540C !important; }
/* project codes set in monospace take the lapis mono */
${t} button[style*="color: rgb(124, 90, 21)"][style*="font-family: monospace"] { color: ${c} !important; font-family: ${X} !important; font-weight: 500; font-size: 12px !important; }
${t} [style^="color: rgb(74, 155, 224)"], ${t} [style*="; color: rgb(74, 155, 224)"] { color: #1F4C9F !important; }
/* the WhatsApp link: its own green, deepened to an ink that reads on paper */
${t} a[style*="color: rgb(37, 211, 102)"] { color: #17683A !important; border-color: rgba(23,104,58,.45) !important; background: rgba(23,104,58,.08) !important; }
/* row actions (edit / delete) rest at full ink: quiet by their size, never faint */
${t} tbody td div[style*="opacity: 0.4"] { opacity: 1 !important; }
/* the unread dot: always full strength; a gold ring breathes out of it instead of the number fading */
${t} .past-dot { animation: none !important; opacity: 1 !important; position: relative; }
${t} .past-dot::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; box-shadow: 0 0 0 1.5px ${u};
  animation: hsDotRing 2.6s ${I} infinite; will-change: transform, opacity; }
@keyframes hsDotRing { 0% { transform: scale(1); opacity: .9 } 70%, 100% { transform: scale(1.6); opacity: 0 } }
${t}[data-calm] .past-dot::after { animation: none; opacity: 0; }

/* ── the lapis margin: the canvas draws the stone while it is live ── */
/* pyrite: the fine brassy specks of real lapis lazuli (a static tile, crisp at any resolution) */
${t} [data-sidebar] { background: ${Y.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${f} 45%, #111C55) !important; border-right: 0 !important; box-shadow: 2px 0 5px -3px rgba(10,16,50,.35) !important; }
${L} [data-sidebar] { background: ${Y.pyrite} 37px 11px / 263px 263px !important; }
@media (max-width: 719px) { ${L} [data-sidebar] { background: ${Y.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${f} 45%, #111C55) !important; } }
/* the jadwal along its edge, and the vine on its outer 14 px (dim); the lit vine follows the light down (mask) */
${t} [data-sidebar]::before { background:
  linear-gradient(90deg, transparent calc(100% - 4px), ${u} calc(100% - 4px) calc(100% - 2px), ${f} calc(100% - 2px) calc(100% - 1px), ${a} calc(100% - 1px)),
  ${G} right 5px top 0 / 14px 210px repeat-y; }
${t} [data-sidebar]::after { left: auto; width: 14px; right: 5px; background: ${ht} 0 0 / 14px 210px repeat-y;
  -webkit-mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
          mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
  will-change: auto; }
/* the vine is alive: a soft light rises along it from the foot of the margin every 14 s (transform and opacity only),
   under the lit vine that follows the lamp */
${t} .hs-sap { position: absolute; top: 0; bottom: 0; right: 4px; width: 16px; overflow: hidden; pointer-events: none; z-index: -1; }
${t} .hs-sap > i { position: absolute; left: -8px; right: -8px; top: 0; height: 130px; opacity: 0; will-change: transform, opacity;
  background: radial-gradient(50% 50% at 50% 50%, rgba(255,240,190,.9), rgba(242,213,138,.38) 42%, rgba(242,213,138,.1) 62%, transparent 74%);
  animation: hsSap 14s infinite; }
@keyframes hsSap { 0% { transform: translate3d(0, 100vh, 0); opacity: 0; animation-timing-function: cubic-bezier(.4,0,.6,1) } 8% { opacity: 1 } 50% { opacity: .9 } 58%, 100% { transform: translate3d(0, -140px, 0); opacity: 0 } }
@media (max-width: 719px) { ${t} .hs-sap { display: none; } }
${t}[data-calm] .hs-sap { display: none; }
${t} [data-sidebar] > [data-tour="brand"] { border-bottom-color: ${v(.45)} !important; }
${t} [data-sidebar] > [data-tour="account-tools"] { border-top-color: ${v(.45)} !important; }
${t} [data-sidebar] > [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: ${u} !important; opacity: 1 !important; }
${t} [data-sidebar] > [data-tour="brand"] * { color: ${D}; }
/* the active row: a plate of gold leaf; its sheen is fixed to the window, so it catches the light as the plate moves */
${t} [data-sidebar] [data-nav][aria-current="page"] { background-attachment: fixed !important; background-size: 520px 100% !important; font-weight: 700; }
${t} [data-sidebar] [data-nav][aria-current="page"] svg { stroke: ${A} !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 6px !important; bottom: 6px !important; }
${t} [data-sidebar] [data-nav] { border-radius: 3px !important; transition: background-color .3s ${I}, color .3s ${I} !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, rgba(242,213,138,.04), rgba(242,213,138,.13)) !important; color: #FFFFFF !important; }
/* a page change: the gilding wave ends on the active row */
${t}[data-enter-kind="page"] [data-sidebar] [data-nav][aria-current="page"] { animation: hsNavGild 1.2s ${I} both; }
@keyframes hsNavGild { 0%, 62% { filter: brightness(1) } 80% { filter: brightness(1.28) } 100% { filter: brightness(1) } }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${w} !important; border-color: ${u} !important; color: ${f} !important; box-shadow: 0 0 0 2px ${f}, 0 4px 10px -4px rgba(0,0,0,.5) !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${$}, ${u} 55%, ${P}) !important; color: ${A} !important;
  box-shadow: 0 0 0 1.5px ${f}, 0 0 0 2.5px ${v(.8)} !important; font-family: ${T} !important; }
${t} [data-role-label] { background: ${u} !important; color: ${A} !important; border-color: transparent !important; box-shadow: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"], ${t} [data-tour="account-tools"] div[style*="opacity: 0.72"] { opacity: 1 !important; color: ${et} !important; }
${t} [data-nav] > div ~ span[style*="min-width"] { background: ${u} !important; color: ${A} !important; box-shadow: 0 0 0 1px ${f} !important; }
${t} [data-sidebar] [data-tour="account-tools"] button { color: ${D} !important; border-color: ${v(.4)} !important; background: rgba(255,255,255,.04) !important; }

/* ── phone tab bar (CSS only): a lapis strip, a gold rule gilded to the released share (right to left), a slow sheen ── */
${t} #pmo-bottom-tabs { background: linear-gradient(180deg, #1B2B78, ${f}) !important; border-top: 0 !important; box-shadow: 0 -6px 18px -10px rgba(10,16,50,.5) !important; }
${t} #pmo-bottom-tabs::before { inset: 0; background:
  linear-gradient(90deg, ${P}, ${$} 30%, ${u} 60%, ${$}) right 0 top 0 / calc(var(--hs-rs, .5) * 100%) 2px no-repeat,
  linear-gradient(${v(.35)}, ${v(.35)}) 0 0 / 100% 2px no-repeat,
  linear-gradient(rgba(178,58,38,.7), rgba(178,58,38,.7)) 0 3px / 100% 1px no-repeat; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 60%; z-index: -1; pointer-events: none;
  background: linear-gradient(100deg, transparent 20%, rgba(242,213,138,.16) 45%, rgba(255,240,200,.28) 50%, rgba(242,213,138,.16) 55%, transparent 80%);
  transform: translate3d(180%, 0, 0); animation: hsTabSheen 14s ${I} infinite; will-change: transform; }
@keyframes hsTabSheen { 0%, 64% { transform: translate3d(180%, 0, 0) } 100% { transform: translate3d(-110%, 0, 0) } }
${t} #pmo-bottom-tabs button { color: ${D} !important; }
${t} #pmo-bottom-tabs button svg { stroke: ${D} !important; }
${t} #pmo-bottom-tabs button.pmo-hot, ${t} #pmo-bottom-tabs button.pmo-hot svg { color: ${$} !important; stroke: ${$} !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { background: ${$} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${u} !important; color: ${A} !important; }
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(14,20,56,.42) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: paper glass, a gold and lapis double rule ── */
${t} [data-topbar] { border-bottom-color: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
  box-shadow: inset 0 -1px 0 rgba(23,37,106,.35), 0 6px 10px -8px rgba(80,60,20,.25) !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 1px; height: 1px; pointer-events: none; background: ${rt}; background-size: 640px 100%; }
${t}[data-enter-kind="page"] [data-topbar]::after, ${t}[data-enter] [data-tour="projects-hero"]::before, ${t}[data-enter] ${dt.replace(t+" ","")}::after { animation: hsPen 1.1s ${I} both; }
@keyframes hsPen { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
${t} [data-tour="page-title"] { font-family: ${$t} !important; font-weight: 600 !important; font-size: 27px !important; letter-spacing: 0 !important; line-height: 1.05 !important; color: ${A} !important; }
${t} [data-pt="toolbar"] { background: ${H(.92)} !important; }

/* ── the dashboard header: a page in its jadwal; the canvas paints the paper and the shamsa ── */
${t} [data-tour="hero"] { background: #F6EEDD !important; border: 0 !important; box-shadow: 0 1px 0 rgba(255,255,255,.7), 0 3px 4px rgba(80,60,20,.08), 0 22px 40px -26px rgba(80,60,20,.45) !important; }
@media (min-width: 720px) { ${t} [data-tour="hero"] { padding: 70px 44px 70px 44px !important; } }
@media (min-width: 1600px) { ${t} [data-tour="hero"] { padding: 82px 52px !important; } }
/* phones: the canvas paints only the 236 px stage at the top (sharper, cheaper); it feathers into the paper below */
@media (max-width: 719px) { ${t} [data-tour="hero"] > .pmo-scan > canvas.pmo-living { height: ${te+18}px !important; bottom: auto !important;
  -webkit-mask: linear-gradient(#000 78%, transparent); mask: linear-gradient(#000 78%, transparent); } }
/* narrower windows: the CPI and SPI captions break after the middle dot, so the shamsa keeps its room */
@media (min-width: 900px) and (max-width: 1439px) { ${t} [data-tour="hero-cpi-hint"] { max-width: 86px; } ${t} [data-tour="hero-spi-hint"] { max-width: 106px; } }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
/* the jadwal is its own childless element (its lengths change during the Tazhib: a custom property written on the
   .pmo-scan re-styled every vector node inside it) */
${t} [data-tour="hero"] > .pmo-scan::after { background: none; }
${t} .hs-frm { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: ${oe}; border-radius: inherit; }
${t}[data-hs-pre] .hs-frm { --p1: 0; --p2: 0; --p3: 0; --p4: 0; --g1: 0; --g2: 0; --g3: 0; --g4: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; z-index: 2; }
${t} [data-tour="hero"] .pmo-verdict { font-family: ${$t} !important; font-weight: 600 !important; font-size: 36px !important; line-height: 1 !important; letter-spacing: 0 !important; }
${t} .pmo-verdict::before { animation: none; opacity: .12; transform: none; }
${t} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.6s ease-in-out infinite; }
/* the climax of the Tazhib: one 400 ms burnished sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2), ${t}[data-hs-sweep] [data-hs-fig] {
  --c: currentColor; background: linear-gradient(100deg, var(--hc, ${c}) 0 36%, #5C420C 44%, #3E2C06 50%, #5C420C 56%, var(--hc, ${c}) 64% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; background-color: var(--hc, ${c}); }
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: hsSweep .4s linear both; }
${t}[data-hs-sweep] [data-hs-fig="cpi"] { --hc: ${A}; color: transparent !important; animation: hsSweep .4s linear .12s both; }
${t}[data-hs-sweep] [data-hs-fig="spi"] { --hc: ${A}; color: transparent !important; animation: hsSweep .4s linear .24s both; }
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${U}; }
@keyframes hsSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── the shamsa: vector art over the canvas; only the light moves (a transform on a masked streak) ── */
${t} .hs-shw { position: absolute; width: 0; height: 0; pointer-events: none; --R: 80; }
${t} .hs-shw > div { position: absolute; pointer-events: none; }
${t} .hs-shw svg { display: block; width: 100%; height: 100%; overflow: visible; }
${t} .hs-art, ${t} .hs-ink, ${t} .hs-lit, ${t} .hs-sheen { left: calc(var(--R) * -1.04px); top: calc(var(--R) * -1.04px); width: calc(var(--R) * 2.08px); height: calc(var(--R) * 2.08px); }
${t} .hs-ink { opacity: 0; }
${t} .hs-sheen { -webkit-mask: ${Y.mask} center / 100% 100% no-repeat; mask: ${Y.mask} center / 100% 100% no-repeat; }
${t} .hs-sheen > i { position: absolute; inset: 0; border-radius: 50%; background: ${Ot(.86,.5,.2)}; will-change: transform; transform: rotate(-45deg); }
/* the petals breathe: the even and the odd petals take the light by turns, one breath in 8 s (opacity only) */
${t} .hs-lit { opacity: 0; animation: hsPetal 8s ease-in-out infinite; will-change: opacity; }
${t} .hs-lit.b { animation-delay: -4s; }
@keyframes hsPetal { 0%, 100% { opacity: 0 } 50% { opacity: .85 } }
${t}:is([data-hs-pre], [data-hs-ink], [data-hs-gild], [data-calm]) .hs-lit { animation: none; opacity: 0; }
${t} .hs-tarsi { left: calc(var(--R) * -2.9px); top: calc(var(--R) * -2.9px); width: calc(var(--R) * 5.8px); height: calc(var(--R) * 5.8px); }
${t} .hs-shw[data-mode="corner"] .hs-tarsi { display: none; }
/* phones: the tarsi' breathe with the warm light (opacity only: the hairlines are never resampled); on a desktop the
   canvas's breath and the turning burnish carry the life (an animated layer this large costs the compositor there) */

@keyframes hsTb { 0%, 100% { opacity: .5 } 50% { opacity: 1 } }
${t}:is([data-hs-pre], [data-hs-ink], [data-calm]) .hs-tarsi { animation: none; }
/* the lachak: quarter medallions in the four inner corners of the jadwal (vector; mirrored by exact flips) */
${t} .hs-crn { position: absolute; inset: 0; pointer-events: none; --lk: 56px; }
${t} .hs-crn > div { position: absolute; width: var(--lk); height: var(--lk); }
${t} .hs-crn svg { display: block; width: 100%; height: 100%; overflow: visible; }
${t} .hs-crn > .tl { left: 16px; top: 16px; } ${t} .hs-crn > .tr { right: 16px; top: 16px; transform: scaleX(-1); }
${t} .hs-crn > .bl { left: 16px; bottom: 16px; transform: scaleY(-1); } ${t} .hs-crn > .br { right: 16px; bottom: 16px; transform: scale(-1, -1); }
@media (min-width: 1600px) { ${t} .hs-crn { --lk: 64px; } }
@media (max-width: 719px) { ${t} .hs-crn { --lk: 42px; } ${t} .hs-crn > .bl, ${t} .hs-crn > .br { display: none; } }
${t}:is([data-hs-pre], [data-hs-ink]) .hs-crn { opacity: 0; }
${t}[data-hs-gild] .hs-crn { animation: hsCrn 1s ${I} .3s both; }
@keyframes hsCrn { from { opacity: 0 } to { opacity: 1 } }
/* light passes over each lachak's gold in turn (right to left, top to bottom): a pale copy of its gold fades in and out
   (opacity only; no masks, nothing repainted) */
${t} .hs-crn em { position: absolute; inset: 0; opacity: 0; animation: hsKlit 12s ease-in-out infinite; will-change: opacity; }
${t} .hs-crn > .tl em { animation-delay: .8s; } ${t} .hs-crn > .bl em { animation-delay: 1.6s; } ${t} .hs-crn > .br em { animation-delay: 2.4s; }
@keyframes hsKlit { 0%, 50% { opacity: 0 } 60% { opacity: .9 } 74%, 100% { opacity: 0 } }
${t}:is([data-hs-pre], [data-hs-ink], [data-calm]) .hs-crn em { animation: none; opacity: 0; }
/* zar-afshan catching the passing light: a four-ray glint on a few large flakes of the stage, timed by world() to the
   moment the slow band of light crosses each one (transform and opacity only) */
${t} .hs-spk { position: absolute; inset: 0; margin: 0; pointer-events: none; }
${t} .hs-spk > i { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; opacity: 0; will-change: transform, opacity;
  background: radial-gradient(circle, #FFFEF6 0 1.3px, rgba(255,238,178,.95) 2.3px, rgba(226,180,74,.5) 4.4px, rgba(226,180,74,.14) 7px, transparent 10px),
    linear-gradient(90deg, rgba(190,140,40,0) 6%, rgba(214,166,58,.5) 30%, #FFF8DE 50%, rgba(214,166,58,.5) 70%, rgba(190,140,40,0) 94%) 50% 50% / 100% 1.5px no-repeat,
    linear-gradient(0deg, rgba(190,140,40,0) 6%, rgba(214,166,58,.5) 30%, #FFF8DE 50%, rgba(214,166,58,.5) 70%, rgba(190,140,40,0) 94%) 50% 50% / 1.5px 100% no-repeat;
  animation: hsSpk ${(1400/155).toFixed(3)}s linear infinite; }
@keyframes hsSpk { 0%, 41% { opacity: 0; transform: scale(.25) rotate(0deg); animation-timing-function: cubic-bezier(.3,0,.4,1) } 50% { opacity: 1; transform: scale(1) rotate(24deg); animation-timing-function: cubic-bezier(.5,0,.7,1) } 61%, 100% { opacity: 0; transform: scale(.4) rotate(48deg) } }
@media (max-width: 719px) { ${t} .hs-spk > i { width: 24px; height: 24px; margin: -12px 0 0 -12px; } }
${t}[data-calm] .hs-spk { display: none; }
/* a glint runs along the gilded part of the frame's gold rule, right to left, every 9 s */
${t} .hs-glint { position: absolute; top: 9px; right: 10px; height: 5px; width: calc(var(--g1, 0) * (100% - 20px)); overflow: hidden; pointer-events: none; z-index: 2; }
${t} .hs-glint > i { position: absolute; top: 0; bottom: 0; right: 0; width: 140px; border-radius: 3px;
  background: radial-gradient(50% 50% at 50% 50%, rgba(255,251,232,.95), rgba(255,236,170,.55) 45%, transparent 75%);
  transform: translate3d(150px, 0, 0); animation: hsGlint 9s cubic-bezier(.45,0,.25,1) 2s infinite; will-change: transform; }
@keyframes hsGlint { 0% { transform: translate3d(150px, 0, 0) } 42%, 100% { transform: translate3d(calc(-1 * var(--gd, 600px)), 0, 0) } }
${t}:is([data-hs-pre], [data-hs-ink], [data-calm]) .hs-glint { display: none; }
/* (phones keep the glint: one small layer, a transform only) */
/* the Tazhib: an ink drawing first, then the gold rises into it and the rays reach out (opacity and transforms only:
   the compositor runs it, nothing is repainted) */
${t}:is([data-hs-pre], [data-hs-ink]) :is(.hs-art, .hs-sheen, .hs-tarsi) { opacity: 0; }
${t}:is([data-hs-pre], [data-hs-ink]) .hs-ink { opacity: 1; transition: opacity .3s; }
${t}[data-hs-gild] :is(.hs-art, .hs-sheen) { animation: hsGild .85s ${I} both; }
${t}[data-hs-gild] .hs-tarsi { animation: hsRays 1.3s ${I} .25s both; }
${t}[data-hs-gild] .hs-ink { animation: hsInkOut .9s ${I} both; }
@keyframes hsGild { from { opacity: 0; transform: scale(.9) } 40% { opacity: 1 } to { opacity: 1; transform: none } }
@keyframes hsRays { from { opacity: 0; transform: scale(.55) } to { opacity: 1; transform: none } }
@keyframes hsInkOut { from { opacity: 1 } to { opacity: 0 } }
@media (forced-colors: active), print { ${t} .hs-shw, ${t} .hs-crn, ${t} .hs-glint, ${t} .hs-sap { display: none !important; } }

/* ── the stage's zar-afshan: vector flakes over the paper; light passes over them as moving soft gradients (transforms
   only) seen through a static mask of the same flakes. Nothing under the figures (the protect mask is written in JS) ── */
${t} .hs-leaf { position: absolute; inset: 0; pointer-events: none; clip-path: inset(17px round 2px); }
${t} .hs-leaf > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
/* (the page itself carries no flakes: gold leaf lives on the header's page and, as pyrite, in the lapis) */

/* ── the projects strip and the project header: paper glass in a jadwal ── */
${t} [data-tour="projects-hero"] { background: rgba(251,246,235,.66) !important; border-color: transparent !important; box-shadow: 0 0 0 1px ${v(.55)}, 0 2px 3px rgba(80,60,20,.07), 0 16px 30px -22px rgba(80,60,20,.4) !important; }
${t} [data-tour="projects-hero"]::before { inset: 5px; border-radius: 3px; background: none; box-shadow: inset 0 0 0 1px ${v(.75)}, inset 0 0 0 3px rgba(251,246,235,.4), inset 0 0 0 4px rgba(23,37,106,.4); }
${dt} { background: rgba(251,246,235,.66) !important; }
${dt}::after { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${St(9,2)}, ${xt("rgba(23,37,106,.6)",5,1,"x")}, ${xt("rgba(178,58,38,.6)",13,1,"x")}; }
${dt} > * { position: relative; z-index: 1; }
${t} [data-tour="detail-hero"] h2 { font-family: ${$t} !important; font-weight: 600 !important; font-size: 32px !important; letter-spacing: 0 !important; line-height: 1.08 !important;
  background: ${rt} right bottom / 100% 1.5px no-repeat; padding-bottom: 6px; display: inline-block; }
${t}[data-enter] [data-tour="detail-hero"] h2 { animation: hsUnder 1s ${I} .2s backwards; }
@keyframes hsUnder { from { background-size: 0% 1.5px } }
${t} [data-tour="detail-approved"] div[style*="color: rgb(201, 154, 46)"], ${t} [data-tour="detail-approved"] div[style*="color: rgb(36, 49, 143)"] { color: ${c} !important; }

/* ── KPI cards: manuscript panels. Gold hairline (lit by the lamp), the featured three in a triple jadwal; a tilting
   backplate (sheen and bevel) behind flat figures; a burnished spotlight ── */
${bt} { background-color: ${x} !important; background-image: linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,0) 34%) !important; box-shadow: ${ot} !important; isolation: isolate; transform: none !important;
  transition: box-shadow .4s ${I} !important; }
${zt} { box-shadow: ${ct} !important; }
${Q(bt,"::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(125deg, rgba(255,255,255,.0) 30%, rgba(255,247,222,.75) 46%, rgba(255,255,255,0) 60%) calc(50% + var(--tilt-y, 0deg) * 40) 0 / 260% 100% no-repeat,
    linear-gradient(180deg, rgba(255,255,255,.6), transparent 22%, transparent 80%, rgba(162,122,30,.07));
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 rgba(162,122,30,.12);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${Q(bt,"::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(170px circle at var(--spot-x, 50%) var(--spot-y, 0%), ${v(.09)}, transparent 70%); opacity: 0; transition: opacity .45s ${I}; }
${t} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${t} [data-tour="health-cards"] > div > div[data-spot]::after, ${t} [data-kpi] > div[data-spot]::after { opacity: 1; }
${t} .pmo-near > .pmo-cursor-light, ${t} .pmo-near > .pmo-sheen { display: none !important; }
${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
/* "View projects" rests at 55 % opacity in the app: here it stays readable on the paper (AA), and lifts to full on hover */
${t} [data-kpi] > div div[style*="opacity: 0.55"], ${t} [data-tour="kpi-strip"] div[style*="opacity: 0.55"] { opacity: 1 !important; color: ${U} !important; }
/* labels stay whole at every desktop width: a narrower icon tile and tighter tracking below 1600 px */
@media (min-width: 720px) and (max-width: 1599px) {
  ${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .03em !important; font-size: 10px !important; }
  ${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
}
/* one baseline across the strip: every label takes two lines' room, every "View projects" sits on the card's foot */
@media (min-width: 720px) {
  ${t} [data-kpi] > .pmo-near { display: flex !important; flex-direction: column; }
  ${t} [data-kpi] > .pmo-near > div[style*="justify-content: space-between"] { min-height: 26px; }
  ${t} [data-kpi] > .pmo-near > div:last-child:not(:first-of-type) { margin-top: auto !important; padding-top: 8px; }
}
${t} .pmo-near[style*="0px 0px 0px 4px"] { box-shadow: 0 0 0 1.5px ${c}, 0 0 0 4px rgba(36,49,143,.14), 0 14px 26px -16px rgba(80,60,20,.4) !important; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; bottom: 8px; right: 8px; width: 24px !important; height: 24px !important; opacity: 0 !important; background: ${w} !important; border-color: ${v(.5)} !important; z-index: 2; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* the dashboard gaps widen so the paper and its gold show between the panels */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${t} .raci-card { background: ${x} !important; }
/* entrances run right to left (the rightmost card first) */
${[1,2,3,4,5,6,7,8].map(i=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-last-child(${i}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-last-child(${i}) { animation-delay: ${(i-1)*45}ms; }`).join(`
`)}

/* ── tooltips: solid paper with a gold rule ── */
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: ${w} !important; border: 1px solid ${v(.6)} !important; border-top: 2px solid ${u} !important; border-radius: 4px !important;
  box-shadow: 0 18px 36px -18px rgba(80,60,20,.45) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── tab strip: a gold-leaf indicator (its sheen is fixed to the window, so it catches light as it glides) over a lapis rule ── */
${t} [data-tour="tab-strip"] { background: radial-gradient(130% 170% at 40% 50%, ${H(.86)} 55%, ${H(.6)} 80%, transparent); border-radius: 8px; border-bottom-color: rgba(23,37,106,.25) !important; }
${t} [data-tour="tab-strip"] > div:last-child { background: ${rt} !important; background-attachment: fixed !important; background-size: 420px 100% !important; height: 3px !important;
  box-shadow: 0 1px 0 ${c} !important; transition: left .7s ${I}, width .7s ${I} !important; }
${t} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; }
${t} [data-tour="tab-strip"] button[data-tab][aria-selected="true"] { color: ${A} !important; }
${t}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: hsTabGild .7s ${I} both; }
@keyframes hsTabGild { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
/* loose page text sits on a soft paper plate */
${t} .pmo-page h2, ${t} .pmo-page h3 { text-shadow: 0 0 10px ${H(.95)}, 0 0 2px ${H(.95)}; }

/* ── tables: a ledger under a gold and lapis double rule ── */
${t} .pmo-page table { background-color: ${x}; }
${t} table thead th { background: ${m} !important; color: ${c} !important; font-family: ${T} !important; font-weight: 700 !important;
  text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important; line-height: 1.15 !important;
  box-shadow: inset 0 -1px 0 ${u}, inset 0 -2px 0 ${m}, inset 0 -3px 0 ${c} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${at(.07)} !important; }
${t} table tbody tr > td:first-child { background-image: ${Mt}; background-size: 0 100%; background-position: 0 0; background-repeat: no-repeat; transition: background-size .3s ${I}, background-color .3s ${I} !important; }
${t} table tbody tr:hover > td { background-color: ${v(.07)}; }
${t} table tbody tr:hover > td:first-child { background-size: 3px 100%; }
${t} table td, ${t} table th { font-variant-numeric: lining-nums tabular-nums; }
${t} table td[style*="monospace"], ${t} table td [style*="JetBrains"], ${t} table td[style*="JetBrains"], ${t} table td code, ${t} [data-tour="detail-hero"] div[style*="monospace"], ${t} [data-tour="detail-hero"] div[style*="JetBrains"] { color: ${c} !important; font-weight: 500; }

/* ── charts: lapis, gold, vermilion, pistachio; the line inks in left to right on a gold underline ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: ${v(.22)} !important; stroke-dasharray: 1 4 !important; }
${t} .recharts-cartesian-grid-vertical, ${t} .recharts-cartesian-axis-line { display: none; }
${t} .recharts-cartesian-axis-tick-line { stroke: ${v(.35)}; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${U} !important; font-variant-numeric: tabular-nums lining-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 2px; stroke-linecap: round; filter: drop-shadow(0 1.6px 0 ${v(.75)}); }
${t} #pmoActualFill stop:first-child { stop-opacity: .2; }
${t} #pmoPlannedFill stop { stop-color: ${u}; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .16; }
${t} .recharts-sector { stroke: ${x}; stroke-width: 2px; }
${t} .recharts-reference-line line { stroke: ${a} !important; stroke-dasharray: 4 3; }
${t} .recharts-tooltip-cursor { fill: ${v(.08)} !important; stroke: ${v(.35)}; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: ${u} !important; stroke: ${w} !important; stroke-width: 2px; }
${t}[data-enter] .recharts-line-curve, ${t}[data-enter] .recharts-area-curve, ${t}[data-enter] .recharts-area-area, ${t}[data-enter] .recharts-bar-rectangles { animation: hsInk .9s ${I} .1s backwards; }
@keyframes hsInk { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a burnish passes along the gold underline every 16 s (a small element on the line's own path: no SVG repaint) */
${t} .hs-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(242,213,138,0), rgba(255,240,196,.95) 80%, #FFF6DA); box-shadow: 0 0 6px 1px ${v(.6)};
  offset-rotate: auto; offset-anchor: 100% 0%; offset-distance: 0%; }
${t} .hs-bead.hs-go { will-change: transform, opacity; animation: hsBead 3.2s ${I} 1 both; }
@keyframes hsBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 86% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }
/* the brand colour where the app uses it as a data series: lapis */
${t} .pmo-page div[style*="background: linear-gradient(90deg, rgb(36, 49, 143)"]:not([data-tour="tab-strip"] > div) { background: linear-gradient(90deg, ${c}, ${u}) !important; }

/* ── buttons: the lapis primary is magnetic; every button presses to .98 ── */
${t} button { transition: scale .3s ${I}, background-color .2s, color .2s, box-shadow .3s !important; }
${t} button:active { scale: .98; }
${t}[data-calm] button:active { scale: none; }
${t} button[style*="background: rgb(36, 49, 143)"] { color: #FFFFFF !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 0 ${v(.6)}, 0 8px 18px -10px rgba(23,37,106,.6) !important; }
${t} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${H(.8)} !important; }

/* ── reduced motion: gilded and still ── */
${t}[data-calm] #pmo-bottom-tabs::after, ${t}[data-calm] .hs-bead { animation: none !important; }
${t}[data-calm] .hs-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding: ${te}px 22px 24px !important; row-gap: 14px !important; }
  /* CPI and SPI side by side, so Total CAPEX opens on the first screen */
  ${t} [data-tour="hero"] > span[style*="inline-flex"]:not([style*="margin"]) { flex: 1 1 calc(50% - 10px) !important; min-width: 0 !important; }
  ${t} [data-tour="hero"] div[style*="min-width: 96px"] { min-width: 0 !important; }
  ${t} [data-tour="page-title"] { font-size: 23px !important; }
  /* KPI labels stay whole beside the phone's pencil: tighter tracking, a smaller icon tile */
  ${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .02em !important; font-size: 10px !important; }
  ${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
  /* the pencil leaves the label's line: a small gilt-edged button in the card's lower right corner */
  ${t} [data-kpi] > .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; right: 8px; bottom: 7px; width: 26px !important; height: 26px !important; padding: 0 !important;
    background: ${w} !important; border-color: ${v(.55)} !important; z-index: 2; }
  ${t} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${t} [data-tour="detail-hero"] h2 { font-size: 25px !important; }
  ${t} [data-sidebar]::after { display: none; }
}
@media (forced-colors: active), print {
  ${t} [data-tour="hero"] > .pmo-scan::after, ${t} .hs-frm, ${dt}::after, ${Q(bt,"::before")}, ${t} .hs-bead { display: none !important; }
}
`,live(i){Pe(i);const F=Ae(i,{see:h,tiltMax:2,tilt:'[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',magnet:'button[style*="background: rgb(36, 49, 143)"]'});Ge(i);try{window.__pmoHashiya&&(window.__pmoHashiya.layers=()=>F.layers)}catch{}}},Qt}function Ge(d){if(typeof document>"u")return;const t=document,h=t.documentElement,x=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,w=()=>h.hasAttribute("data-calm")||!!d.calm,m=()=>performance.now(),f=m(),c=[0,0,0,0],M=Math.PI*2,u=new Map;let P=!1;const _=()=>{P=!1;const e=[...u.values()];u.clear();for(const r of e)r()},$=(e,r)=>{u.set(e,r),P||(P=!0,queueMicrotask(_))},a={cards:[],pads:[],side:c,navr:c,main:c,hero:null,scan:null,shp:null,st:new Map,lastF:-1,vals:null,lamp:{x:innerWidth*.6,y:innerHeight*.4,tx:0,ty:0,moved:-1e9,tt:-1e9,tpx:0,tpy:0,w:.8},wave:{t0:-1e9,small:!1,endY:0},share:.5,shareT:.5,shareCss:-1,phi:Math.PI/4,vel:0,scrollY:0,focus:{el:null,a:0,rec:null},moment:{state:"wait",t0:0,stopAt:0,from:0},frameKey:""},A="pmo-v2-moment-hashiya",J=()=>{if(a.shareCss<0)return;const e=t.getElementById("pmo-bottom-tabs");e&&e.style.getPropertyValue("--hs-rs")!==a.shareCss.toFixed(3)&&e.style.setProperty("--hs-rs",a.shareCss.toFixed(3))},U=[.83,.56];let W=!1;try{W=!!sessionStorage.getItem(A)}catch{}W||window.__PMO_SIM__||w()?a.moment.state="done":h.setAttribute("data-hs-pre","");const D=e=>{if(!e)return;let r=e.releasedShare!=null?+e.releasedShare:+e.df_recommended_total>0?(+e.budget_consumed||0)/+e.df_recommended_total:NaN;isFinite(r)&&(a.shareT=Math.max(0,Math.min(1,r))),(w()||a.moment.state==="wait")&&(a.share=a.shareT)};addEventListener("pmo:portfolio",e=>D(e.detail)),window.__PMO_PORTFOLIO__&&D(window.__PMO_PORTFOLIO__);try{const e=window.fetch;if(e&&!e.__hashiya){const r=function(o){const l=e.apply(this,arguments);try{const p=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(p)&&l.then(R=>{try{R.clone().json().then(g=>D(Array.isArray(g)?g[0]:g)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return l};r.__hashiya=!0,window.fetch=r}}catch{}const et='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"]',at=["rgb(251, 246, 235)","rgb(255, 251, 242)","rgb(243, 235, 218)"];let v=new WeakMap;const H=e=>{if(v.has(e))return v.get(e);let r=null;for(let o=e.parentElement;o&&o!==t.body;o=o.parentElement){const l=getComputedStyle(o).overflowY;if((l==="auto"||l==="scroll")&&o.scrollHeight>o.clientHeight+2){r=o;break}}return v.set(e,r),r},$t=e=>e?a.st.has(e)?a.st.get(e):e.scrollTop:0,T=(e,r)=>{const o=H(e),l=o?o.scrollTop:0;return o&&a.st.set(o,l),{el:e,x:r.left,y:r.top,w:r.width,h:r.height,sc:o,st0:l}},X=e=>{if(!e)return null;let r=1e9,o=1e9,l=-1e9,p=-1e9;const R=t.createTreeWalker(e,NodeFilter.SHOW_TEXT),g=t.createRange();let O;for(;O=R.nextNode();){if(!O.nodeValue.trim())continue;g.selectNodeContents(O);const C=g.getBoundingClientRect();C.width&&(r=Math.min(r,C.left),o=Math.min(o,C.top),l=Math.max(l,C.right),p=Math.max(p,C.bottom))}const E=e.querySelector(".pmo-verdict-dot, [class*='dot']");if(E){const C=E.getBoundingClientRect();C.width&&(r=Math.min(r,C.left))}return l>r?{left:r,top:o,width:l-r,height:p-o,right:l,bottom:p}:null},L=t.createElement("div");L.className="hs-shw",L.setAttribute("aria-hidden","true"),L.innerHTML=`<div class="hs-tarsi">${Y.tarsi}</div><div class="hs-ink">${Y.ink}</div><div class="hs-art">${Y.art}</div><div class="hs-lit a">${Y.lit0}</div><div class="hs-lit b">${Y.lit1}</div><div class="hs-sheen"><i></i></div>`;const bt=L.querySelector(".hs-sheen > i"),Q=t.createElement("div");Q.className="hs-leaf",Q.setAttribute("aria-hidden","true"),Q.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${Y.leafA[0]}${Y.leafB[0]}<pattern id="hsLA" width="331" height="331" patternUnits="userSpaceOnUse">${Y.leafA[1]}</pattern><pattern id="hsLB" x="37" y="91" width="211" height="211" patternUnits="userSpaceOnUse">${Y.leafB[1]}</pattern><mask id="hsLM" maskUnits="userSpaceOnUse" x="0" y="0" width="4000" height="2000"><rect width="4000" height="2000" fill="#fff"/><g fill="#000"></g></mask></defs><g mask="url(#hsLM)"><rect width="100%" height="100%" fill="url(#hsLA)"/><rect width="100%" height="100%" fill="url(#hsLB)"/></g></svg>`;const zt=Q.querySelector("mask > g"),dt=L.querySelector("#hsTf"),ot=t.createElement("div");ot.className="hs-crn",ot.setAttribute("aria-hidden","true"),ot.innerHTML=Y.crn;const ct=t.createElement("div");ct.className="hs-frm",ct.setAttribute("aria-hidden","true");const n=t.createElement("div");n.className="hs-glint",n.setAttribute("aria-hidden","true"),n.innerHTML="<i></i>";let q="";const G=ot.querySelector(".hs-spk"),ht=1400/155,rt=ce(...he).filter(e=>e.r>=2.3);let Mt="",xt=[];function ae(e){if(!G)return;const r=e.width,o=e.height,l=innerWidth<=719,p=[r,o,...a.pads.filter(Boolean).map(E=>[E.x-e.left,E.y-e.top,E.w,E.h]).flat(),a.shp?[a.shp.dx,a.shp.dy,a.shp.R]:0].flat().map(E=>Math.round(E/6)).join();if(p!==Mt){Mt=p;const E=l?42:innerWidth>=1600?64:56,C=16+E+10,b=a.pads.filter(Boolean).map(z=>[z.x-e.left-34,z.y-e.top-34,z.w+68,z.h+68]),V=a.shp,N=[];for(let z=0;z*331<r;z++)for(let s=0;s*331<o;s++)for(const k of rt){const S=k.cx+z*331,B=k.cy+s*331;S<28||B<28||S>r-28||B>o-28||l&&B>te-14||(S<C||S>r-C)&&(B<C||B>o-C)||b.some(j=>S>j[0]&&S<j[0]+j[2]&&B>j[1]&&B<j[1]+j[3])||V&&Math.hypot(S-V.dx,B-V.dy)<V.R*1.12||N.push([S,B])}const mt=l?4:9,K=[];for(;K.length<mt&&N.length;){let z=0,s=-1;for(let k=0;k<N.length;k++){const[S,B]=N[k],j=K.length?Math.min(...K.map(tt=>Math.hypot(tt[0]-S,tt[1]-B))):-Math.abs(S-r*.3);j>s&&(s=j,z=k)}if(K.length&&s<70)break;K.push(N.splice(z,1)[0])}xt=K,G.innerHTML=K.map(([z,s])=>`<i style="left:${z.toFixed(1)}px;top:${s.toFixed(1)}px"></i>`).join(""),a.spkVp=null}const R=[e.left,e.top];if(a.spkVp&&Math.abs(a.spkVp[0]-R[0])+Math.abs(a.spkVp[1]-R[1])<30)return;a.spkVp=R;const g=(m()-f)/1e3,O=G.children;xt.forEach(([E,C],b)=>{const N=(((R[0]+E)*U[0]+(R[1]+C)*U[1]+300)%1400+1400)%1400/155,mt=((g-N+ht/2)%ht+ht)%ht;O[b]&&(O[b].style.animationDelay=(-mt).toFixed(2)+"s")})}const St=t.createElement("div");St.className="hs-sap",St.setAttribute("aria-hidden","true"),St.innerHTML="<i></i>";function oe(e){const r=a.pads.filter(Boolean).map(l=>[l.x-e.left-14,l.y-e.top-14,l.w+28,l.h+28].map(p=>Math.round(p))),o=r.join("|")+"|"+Math.round(e.width)+"x"+Math.round(e.height);o!==q&&(q=o,zt.innerHTML=r.map(l=>`<rect x="${l[0]}" y="${l[1]}" width="${l[2]}" height="${l[3]}" rx="10"/>`).join(""))}let Ot="",i=1e9;function F(e){const r=a.shp;if(e&&a.hero&&Q.parentNode!==e&&(e.appendChild(Q),q=""),e&&a.hero&&((ot.parentNode!==e||ot.previousSibling!==Q)&&Q.after(ot),n.parentNode!==e&&e.appendChild(n),ct.parentNode!==e&&e.appendChild(ct)),e&&a.hero){const l=a.hero.el.getBoundingClientRect();oe(l),ae(l)}if(!e||!r||a.dbg&&a.dbg.noSh){L.parentNode&&L.remove(),Ot="";return}(L.parentNode!==e||L.nextSibling)&&e.appendChild(L),ot.nextSibling!==L&&(e.insertBefore(Q,L),e.insertBefore(ot,L));const o=[r.dx,r.dy,r.R,r.mode,r.tw||0,r.th||0].map(l=>Math.round(l*2)/2).join();o!==Ot&&(Ot=o,L.style.cssText=`left:${r.dx.toFixed(1)}px;top:${r.dy.toFixed(1)}px;--R:${r.R.toFixed(2)}`,dt&&dt.setAttribute("gradientTransform",`scale(${((r.tw||r.R)*100/r.R).toFixed(1)} ${((r.th||r.R)*100/r.R).toFixed(1)})`),L.setAttribute("data-mode",r.mode===2?"corner":Z()<=719?"stage":"gap"))}const Z=()=>innerWidth;function it(){v=new WeakMap;const e=m();a.nScan=(a.nScan||0)+1,a.scanAt=e;const r=t.querySelector('[data-tour="detail-hero"]');r&&r.parentElement&&!r.parentElement.hasAttribute("data-hs-phdr")&&r.parentElement.setAttribute("data-hs-phdr","");for(const s of["cpi","spi"]){const k=t.querySelector(`[data-tour="hero-${s}-hint"]`),S=k&&k.previousElementSibling,B=S&&S.firstElementChild;B&&B.getAttribute("data-hs-fig")!==s&&B.setAttribute("data-hs-fig",s)}J();const o=innerHeight,l=innerWidth,p=t.querySelector("[data-sidebar]");let R=0;if(p){const s=p.getBoundingClientRect(),k=s.right>4&&s.left<l-4&&s.width>40;a.side=k?[s.left,s.top,s.width,s.height]:c,k&&(R=s.right);const S=p.querySelectorAll("[data-nav]"),B=p.querySelector("nav");if(k&&S.length&&B){const tt=B.getBoundingClientRect(),qt=S[S.length-1].getBoundingClientRect();a.navr=[s.left,tt.top-4,s.width,Math.max(tt.bottom,Math.min(s.bottom,qt.bottom+10))-tt.top+4]}else a.navr=c;!x&&St.parentNode!==p&&p.appendChild(St);const j=p.querySelector('[data-nav][aria-current="page"]');if(j){const tt=j.getBoundingClientRect();a.wave.endY=tt.top+tt.height/2}}else a.side=a.navr=c;const g=t.querySelector("[data-topbar]"),O=g?g.getBoundingClientRect().bottom:0;a.main=[R,O,l-R,o-O],a.hero=null,a.scan=null,a.pads=[],a.shp=null;const E=t.querySelector('[data-tour="hero"]');if(E){const s=E.getBoundingClientRect();if(s.height&&s.bottom>-40&&s.top<o+40){a.hero=T(E,s);const k=E.querySelector(":scope > .pmo-scan");k&&(a.scan=T(k,k.getBoundingClientRect()));const S=E.querySelector(".pmo-verdict"),B=S&&S.closest('[data-tour="hero"] > div'),j=t.querySelector('[data-tour="hero-cpi-hint"]'),tt=t.querySelector('[data-tour="hero-spi-hint"]'),qt=t.querySelector('[data-tour="hero-total"]'),Rt=[B,j&&j.parentElement,tt&&tt.parentElement,qt].map(gt=>{const Tt=X(gt);return Tt?T(gt,Tt):null});if(a.pads=Rt,l<=719){const gt=Math.min(66,s.width*.19);a.shp={dx:s.width/2,dy:88,R:gt,mode:1,tw:s.width/2-20,th:te-88-4}}else if(B&&Rt[0]){const gt=B.getBoundingClientRect(),Tt=B.nextElementSibling,se=Tt?Tt.getBoundingClientRect().left:gt.right,kt=Rt[0].x+Rt[0].w+18,Xt=se-16,Ht=Xt-kt;if(Ht>=120){const It=Math.min(Ht*.44,s.height/2-24);a.shp={dx:(kt+Xt)/2-s.left,dy:s.height/2,R:It,mode:1,tw:Ht/2+4,th:s.height/2-17}}else{const It=Math.min(s.height*.62,120);a.shp={dx:s.width-16,dy:s.height-14,R:It,mode:2}}}a.fw=s.width-20,a.fh=s.height-20,F(k)}}const C=new Set(t.querySelectorAll(et)),b=t.querySelector(".pmo-page");if(b)for(const s of b.querySelectorAll("div")){const k=s.style.background||s.style.backgroundColor;k&&at.some(S=>k.indexOf(S)===0)&&C.add(s)}const V=t.querySelector('[data-tour="detail-hero"]');V&&V.parentElement&&C.add(V.parentElement);const N=[];for(const s of C){if(s.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"]'))continue;const k=s.getBoundingClientRect();k.width<110||k.height<50||N.push({el:s,r:k})}const mt=N.filter(s=>!N.some(k=>k!==s&&k.el.contains(s.el))),K=[];for(const{el:s,r:k}of mt)k.bottom<-o*.6||k.top>o*1.6||k.right<0||k.left>l||K.push(T(s,k));const z=s=>s.y+s.h<0?-(s.y+s.h):s.y>o?s.y-o:0;K.sort((s,k)=>z(s)-z(k)),a.cards=K.slice(0,Zt),a.focus.el&&(a.focus.rec=a.cards.find(s=>s.el===a.focus.el)||null),vt(),a.onScan&&a.onScan(),a.frameKey="",a.scanMs=(a.scanMs||0)+m()-e}let jt=0,Bt=0;const pt=(e=200)=>{jt&&e>60||(clearTimeout(jt),jt=setTimeout(()=>{jt=0,Bt||(Bt=requestAnimationFrame(()=>{Bt=0,it()}))},e))};let Ct=null;const nt=new Set;function vt(){if(!("ResizeObserver"in window))return;Ct||(Ct=new ResizeObserver(()=>pt(120)));const e=new Set(a.cards.map(o=>o.el));a.hero&&e.add(a.hero.el);const r=t.querySelector("[data-sidebar]");r&&e.add(r);for(const o of nt)e.has(o)||(Ct.unobserve(o),nt.delete(o));for(const o of e)nt.has(o)||(Ct.observe(o),nt.add(o))}new MutationObserver(e=>{for(const r of e){for(const o of r.addedNodes)if(o.nodeType===1){pt(160);return}for(const o of r.removedNodes)if(o.nodeType===1){pt(160);return}}}).observe(t.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>pt(150),{passive:!0});let yt=0;t.addEventListener("scroll",e=>{const r=e.target,o=r&&r.nodeType===1?r:null;if(!o)return;const l=a.st.has(o)?a.st.get(o):o.scrollTop,p=o.scrollTop;a.st.set(o,p),a.vel=Math.max(-1,Math.min(1,a.vel+(p-l)/260)),a.scrollY=p,m()-yt>700&&(yt=m(),pt(260))},{passive:!0,capture:!0}),new MutationObserver(e=>{for(const r of e)if(r.target.getAttribute&&r.target.getAttribute("aria-current")==="page"){a.wave.t0=m(),a.wave.small=!1,pt(60),setTimeout(()=>pt(0),1150);break}}).observe(t.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),t.addEventListener("click",e=>{e.target&&e.target.closest&&e.target.closest("[data-tab]")&&(a.wave.t0=m(),a.wave.small=!0,setTimeout(()=>pt(0),700))},{capture:!0,passive:!0});const _t='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';if(!x)new MutationObserver(()=>{const e=t.querySelector("[data-spot]"),r=e&&e.matches(_t)?e:null;r!==a.focus.el&&(a.focus.el=r,a.focus.rec=r&&a.cards.find(o=>o.el===r)||null)}).observe(t.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),addEventListener("pointermove",e=>{e.pointerType!=="touch"&&(a.lamp.tx=e.clientX,a.lamp.ty=e.clientY,a.lamp.moved=m())},{passive:!0});else{let e=0;addEventListener("touchstart",o=>{const l=o.touches[0];if(!l)return;a.lamp.tpx=l.clientX,a.lamp.tpy=l.clientY,a.lamp.tt=m();const p=o.target&&o.target.closest&&o.target.closest(_t);clearTimeout(e),p&&(e=setTimeout(()=>{a.focus.el=p,a.focus.rec=a.cards.find(R=>R.el===p)||null},450))},{passive:!0}),addEventListener("touchmove",o=>{const l=o.touches[0];l&&(a.lamp.tpx=l.clientX,a.lamp.tpy=l.clientY,a.lamp.tt=m(),clearTimeout(e))},{passive:!0});const r=()=>{clearTimeout(e),a.focus.el=null,a.focus.rec=null};addEventListener("touchend",r,{passive:!0}),addEventListener("touchcancel",r,{passive:!0})}const At=3e3,re=()=>{const e=a.moment;e.state==="run"&&(e.state="stop",e.stopAt=m(),e.from=Math.min(At,m()-e.t0))};for(const e of["pointerdown","keydown","wheel","touchstart"])addEventListener(e,re,{passive:!0});const Vt=()=>{const e=a.moment;return e.state==="run"?Math.min(At,m()-e.t0):e.state==="stop"?Math.min(At,e.from+(At-e.from)*Math.min(1,(m()-e.stopAt)/300)):e.state==="done"?At:0},ne=()=>{const e=a.moment;if(e.state!=="done"){e.state="done";try{sessionStorage.setItem(A,"1")}catch{}h.removeAttribute("data-hs-ink"),setTimeout(()=>{h.removeAttribute("data-hs-sweep"),h.removeAttribute("data-hs-gild")},900)}},Lt=e=>e<=0?0:e>=1?1:e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2,Pt=(e,r,o)=>[Math.max(0,Math.min(1,e/r)),Math.max(0,Math.min(1,(e-r)/o)),Math.max(0,Math.min(1,(e-r-o)/r)),Math.max(0,Math.min(1,(e-2*r-o)/o))],Nt=(e,r,o)=>e<=r?[10+r-e,10]:e<=r+o?[10,10+(e-r)]:e<=2*r+o?[10+(e-r-o),10+o]:[10+r,10+o-(e-2*r-o)];function Yt(e,r,o){const l=ct;if(!a.scan||!a.fw)return;const p=a.fw,R=a.fh,g=2*(p+R),O=Pt(e*g,p,R),E=Pt(Math.min(e,r)*g,p,R),C=O.map(b=>b.toFixed(3)).join()+"|"+E.map(b=>b.toFixed(3)).join()+"|"+(o?1:0);C!==a.frameKey&&(a.frameKey=C,$("frame",()=>{for(let b=0;b<4;b++)l.style.setProperty("--p"+(b+1),O[b].toFixed(4)),l.style.setProperty("--g"+(b+1),E[b].toFixed(4));if(n.style.setProperty("--g1",E[0].toFixed(4)),n.style.setProperty("--gd",Math.round(E[0]*p+150)+"px"),o&&e<1){const[b,V]=Nt(e*g,p,R);l.style.setProperty("--pen-x",b.toFixed(1)+"px"),l.style.setProperty("--pen-y",V.toFixed(1)+"px")}else l.style.removeProperty("--pen-x"),l.style.removeProperty("--pen-y")}))}const ft=e=>e?[e.x,e.y-($t(e.sc)-e.st0),e.w,e.h]:c;let Wt=m(),fe=-1,Ut=null;function Et(){const e=m();if(a.vals&&e-a.lastF<4)return a.vals;const r=Math.min(.1,(e-Wt)/1e3);Wt=e,a.lastF=e;const o=w(),l=o?18:(e-f)/1e3;a.scanAt==null&&it();const p=ft(a.hero),R=a.scan?ft(a.scan):p,g=a.moment;g.state==="wait"&&(o||window.__PMO_SIM__?(g.state="done",h.removeAttribute("data-hs-pre")):p[2]>1&&p[1]<innerHeight&&p[1]+p[3]>0&&(h.getAttribute("data-living-hero")==="gl"||e-f>2600)&&(g.state="run",g.t0=e,h.setAttribute("data-hs-ink",""),h.removeAttribute("data-hs-pre")));const O=Vt();(g.state==="run"||g.state==="stop")&&O>=At&&ne(),(g.state==="run"||g.state==="stop")&&!g.swept&&O>2150&&(g.swept=!0,h.setAttribute("data-hs-sweep","")),a.share+=(a.shareT-a.share)*(o?1:1-Math.exp(-r/1.3)),Math.abs(a.share-a.shareCss)>.006&&(a.shareCss=a.share,$("rs",J),a.frameKey="");const E=g.state==="wait"?0:g.state==="done"?1:Lt(Math.min(1,O/1200));Yt(E,a.share,g.state==="run"||g.state==="stop");const C=g.state==="wait"?0:g.state==="done"?1:Lt(Math.max(0,Math.min(1,(O-1200)/800))),b=a.lamp,V=innerWidth,N=innerHeight;let mt=V*(.5+.44*Math.sin(l*.072)),K=N*(.42+.3*Math.sin(l*.101+1.1)),z=1-Math.exp(-r/1.1),s=.9;p[2]>1&&p[1]+p[3]>0&&p[1]<N&&(K=p[1]+p[3]*(.5+.55*Math.sin(l*.113+.6))),!x&&e-b.moved<5e3&&(mt=b.tx,K=b.ty,z=1-Math.exp(-r/.16),s=1),x&&(a.vel*=Math.exp(-r/.35),K=N*(.5-.35*a.vel)+N*.2*Math.sin(l*.09),s=.7+.3*Math.min(1,Math.abs(a.vel)*2),e-b.tt<600&&(mt=b.tpx,K=b.tpy,z=1-Math.exp(-r/.08),s=1)),o&&(mt=V*.34,K=N*.3,z=1,s=.8),b.x+=(mt-b.x)*z,b.y+=(K-b.y)*z,b.w+=(s-b.w)*(o?1:1-Math.exp(-r/.4));const k=[b.x,b.y,x?150:160,b.w];if(!x){(!Ut||!Ut.isConnected)&&(Ut=t.querySelector("[data-sidebar]"));const ut=Math.round(b.y/6)*6;if(Ut&&ut!==fe){fe=ut;const _e=Ut;$("ly",()=>_e.style.setProperty("--hs-ly",ut+"px"))}}let S=c;a.shp&&p[2]>1&&(S=[p[0]+a.shp.dx,p[1]+a.shp.dy,a.shp.R,a.shp.mode]),a.dbg&&a.dbg.noSh&&(S=c);const B=!x&&e-b.moved<5e3&&p[2]>1&&b.tx>p[0]-140&&b.tx<p[0]+p[2]+140&&b.ty>p[1]-140&&b.ty<p[1]+p[3]+140;B||a.idlePhi==null?a.idlePhi=a.phi:a.idlePhi+=r*M/24;let j;o?j=-Math.PI/4:x?j=a.scrollY*.007+l*.21:S[2]>1?j=B?Math.atan2(b.y-S[1],b.x-S[0]):a.idlePhi:j=l*M/30;let tt=((j-a.phi)%M+M*1.5)%M-Math.PI;a.phi+=o?tt:tt*(1-Math.exp(-r/.22));let qt=0,Rt=a.phi;if(g.state==="run"||g.state==="stop"){const ut=Math.max(0,Math.min(1,(O-2e3)/600));ut>0&&ut<1&&(qt=Math.sin(Math.PI*ut),Rt+=Math.PI*Lt(ut))}const gt=(e-a.wave.t0)/1e3,Tt=a.side[2]>1?a.side[0]+a.side[2]*.5:0,se=o||gt>1.2?[0,0,0,0]:[V+120-Lt(gt/1.2)*(V+120-Tt),(a.wave.small?.55:1)*Math.sin(Math.PI*Math.min(1,gt/1.2)),a.wave.endY,0],kt=U,Xt=kt[0]*V+kt[1]*N,Ht=o?[kt[0],kt[1],Xt*.42,.55]:[kt[0],kt[1],-300+l*155%1400,x?.85:.75],It=l%11/11,Fe=o?[N*.3,.5,0,0]:[-260+It*1.25*(N+520),Math.sin(Math.PI*Math.min(1,It*1.25))*.9,0,0],Dt=a.focus,Me=Dt.el&&!o?1:0;Dt.a+=(Me-Dt.a)*(1-Math.exp(-r/.18)),a.vals={hero:p,sc:R,sh:S,lamp:k,wv:se,band:Ht,sun:Fe,bur:[Rt,1,qt,C],fc:Dt.rec?ft(Dt.rec):c,fa:Dt.a};const le=Math.round(Rt*180/Math.PI%360*10)/10;if(Math.abs(le-i)>.09){i=le;const ut=`rotate(${le}deg)`;$("sheen",()=>{bt.style.transform=ut})}return(g.state==="run"||g.state==="stop")&&!g.gilt&&O>1150&&(g.gilt=!0,h.setAttribute("data-hs-gild",""),h.removeAttribute("data-hs-ink")),a.vals}const wt=e=>()=>Et()[e],ke=()=>{const e=h.getAttribute("data-living-hero");return e==="gl"||e==="still"||e==="paused"},me={u_lamp:wt("lamp"),u_wave:wt("wv"),u_band:wt("band"),u_sun:wt("sun")},ge={...me,u_side:()=>(Et(),a.side),u_navr:()=>a.navr,u_main:()=>a.main,u_hero:wt("hero"),u_skip:()=>[ke()?1:0,0,0,0],u_fc:wt("fc"),u_fa:wt("fa")};for(let e=0;e<Zt;e++)ge["u_c"+e]=()=>(Et(),ft(a.cards[e]));const ue={...me,u_org:()=>{const e=Et().sc;return[e[0],e[1],e[2],e[3]]},u_sh:wt("sh"),u_bur:wt("bur"),u_leaf:()=>{const e=Et().sc;return[e[0],e[1],0,0]}};["u_pv","u_pc","u_ps","u_pt"].forEach((e,r)=>{ue[e]=()=>(Et(),ft(a.pads[r]))});try{window.__pmoHashiya={dbg:e=>{a.dbg=e},vals:()=>({...Et(),side:a.side,main:a.main,cards:a.cards.map(ft),pads:a.pads.map(ft),shp:a.shp,moment:a.moment.state,share:a.share,nScan:a.nScan,scanMs:Math.round(a.scanMs||0)})}}catch{}const ie=$e({where:"app",fragment:ye(x),uniforms:ge,still:18,fallback:"#EFE6D3",scale:x?.4:.42,budget:x?22e4:9e5});if($e({where:"hero",fragment:we(x),uniforms:ue,still:18,scale:"device"}),pt(50),setInterval(()=>{!t.hidden&&m()-a.lastF>1500&&Et()},1e3),a.onScan=()=>{if(!x||!ie)return;const e=a.side[2]>1;e!==a.drawer&&(a.drawer=e,e?ie.pause():ie.resume())},setInterval(()=>{if(t.hidden)return;const e=a.vals;if(e)for(const r of a.cards){const o=ft(r),l=Math.max(o[0]-e.lamp[0],0,e.lamp[0]-o[0]-o[2]),p=Math.max(o[1]-e.lamp[1],0,e.lamp[1]-o[1]-o[3]),R=(o[0]+o[2]/2)*e.band[0]+(o[1]+o[3]/2)*e.band[1]-e.band[2],g=R-1400,O=(Math.exp(-R*R/(170*170))+Math.exp(-g*g/(170*170)))*e.band[3]*.8,E=Math.round(Math.min(1,Math.exp(-(l*l+p*p)/(200*200))*e.lamp[3]+O)*3)/3,C=`rgba(${Math.round(201+41*E)},${Math.round(154+59*E)},${Math.round(46+92*E)},${(.5+.45*E).toFixed(2)})`;r.edge!==C&&(r.edge=C,r.el.style.setProperty("--edge",C))}},500),!x){let e=0;const r=()=>{e=0;for(const g of t.querySelectorAll(".hs-bead"))(!g.__src||!g.__src.isConnected)&&g.remove();const o=t.querySelector(".recharts-area-curve, .recharts-line-curve"),l=o&&o.closest(".recharts-wrapper");if(!o||!l||!o.getAttribute("d"))return;let p=l.querySelector(":scope > .hs-bead");p||(p=t.createElement("i"),p.className="hs-bead",p.setAttribute("aria-hidden","true"),l.appendChild(p),p.__src=o,p.addEventListener("animationend",()=>p.classList.remove("hs-go")));const R=o.getAttribute("d");p.__d!==R&&(p.__d=R,p.style.offsetPath=`path("${R}")`)};new MutationObserver(()=>{e||(e=setTimeout(r,900))}).observe(t.body,{childList:!0,subtree:!0}),setInterval(()=>{if(t.hidden||w())return;const o=t.querySelector(".hs-bead");o&&!o.classList.contains("hs-go")&&o.classList.add("hs-go")},16e3)}}export{Ke as __hashiya,Ze as default};
