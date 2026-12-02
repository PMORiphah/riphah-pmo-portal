import{a as me,c as fe,l as ue,e as ge,b as oe,G as $e}from"./kit2-C-Hai3bg.js";import{ad as be,ae as qt}from"./index-ySXGsBiH.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const It=12,te=172;let H=null;const P="cubic-bezier(.45,0,.2,1)",ie=$e+`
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
`,xe=Array.from({length:It},(i,t)=>`CARD(u_c${t})`).join(" "),se=i=>(i?`#define PHONE 1
`:"")+ie+`
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_main; uniform vec4 u_hero; uniform vec4 u_skip;
uniform vec4 u_fc;     // the card held on a phone (long-press) or under a fine pointer: css rect; u_fa its strength
uniform float u_fa;
${Array.from({length:It},(t,m)=>`uniform vec4 u_c${m};`).join("")}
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
  ${xe}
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
}`,le=i=>(i?`#define PHONE 1
`:"")+ie+`
uniform vec4 u_org;    // canvas origin in viewport css px
uniform vec4 u_sh;     // shamsa centre x, y (css), radius, mode (1 full, 2 quarter)
uniform vec4 u_bur;    // burnish angle, burnish gain, sweep, gild (0..1, the moment's fill)
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
uniform vec4 u_leaf;   // the flake tile's origin (viewport css px)
const float TAU = 6.2831853;
${Me()}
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
  { float bd = dot(q, u_band.xy) - u_band.z, bd2 = bd - 1400.; col += vec3(.030, .021, .006) * (exp(-bd * bd / 52000.) + exp(-bd2 * bd2 / 52000.)) * u_band.w * m; }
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
}`,x=i=>(Math.round(i*100)/100).toString(),at=(i,t)=>[i*Math.cos(t),i*Math.sin(t)],vt=(i,t)=>{const[m,$]=at(i,t);return x(m)+" "+x($)},et=Math.PI*2,ee=i=>`M${x(i)} 0A${x(i)} ${x(i)} 0 1 1 ${x(-i)} 0A${x(i)} ${x(i)} 0 1 1 ${x(i)} 0Z`,St=(i,t)=>ee(t)+ee(i);function Zt(i,t,m,$=1){const u=[],f=[];for(let d=0;d<=18;d++){const M=d/18,e=i+(t-i)*M,R=m*$*Math.pow(Math.max(Math.sin(Math.PI*M),0),.85)*(1-.2*M);u.push(vt(e,-R)),f.push(vt(e,R))}return"M"+u.join("L")+"L"+f.reverse().join("L")+"Z"}function ve(i,t,m,$=1){const u=[];for(let f=0;f<=18;f++){const d=f/18,M=i+(t-i)*d;u.push(vt(M,-m*$*Math.pow(Math.max(Math.sin(Math.PI*d),0),.85)*(1-.2*d)))}return"M"+u.join("L")+"Z"}function ye(i,t,m){return`M${vt(i,-m)}L${vt(t,0)}L${vt(i,m)}Z`}function re(i){const t=[];for(let m=0;m<16;m++)t.push(vt(m%2?i/Math.cos(Math.PI/8):i*Math.SQRT2,m*et/16+Math.PI/4));return"M"+t.join("L")+"Z"}function Ht(i,t,m,$,y){const u=Math.max(4,Math.ceil((m-t)/(et/360))),f=[];for(let d=0;d<=u;d++){const M=t+(m-t)*d/u;f.push(vt($+i*y*Math.sin(8*M),M))}return"M"+f.join("L")}function we(){let M="";for(let c=0;c<32;c++)M+=`<path transform="rotate(${x(c*360/32)})" d="${ye(84,c%2?93:100,c%2?.028:.036)}"/>`;const e=Zt(50+.6,80-.4,et/16*.44),R=Zt(50+4.2,80-3.4,et/16*.44,.56),k=ve(50+.6,80-.4,et/16*.44);let b="",A="",F="",V="",B="";for(let c=0;c<16;c++){const E=x(c*360/16);b+=`<use href="#hsP" transform="rotate(${E})"/>`,A+=`<use href="#hsPi" transform="rotate(${E})"/>`,B+=`<use href="#hsPh" transform="rotate(${E})"/>`,F+=`<use href="#hsPv" transform="rotate(${E})"/>`;const I=(c+.5)*et/16;V+=`<circle cx="${x(at(76.4,I)[0])}" cy="${x(at(76.4,I)[1])}" r="1.5"/><circle cx="${x(at(71.2,I)[0])}" cy="${x(at(71.2,I)[1])}" r=".95"/>`}let Z="";for(let c=0;c<64;c++){const[E,I]=at(82.5,c*et/64);Z+=`<circle cx="${x(E)}" cy="${x(I)}" r="1.05"/>`}let L="";for(let c=0;c<8;c++){const[E,I]=at(9.6,c*et/8+et/16);L+=`<circle cx="${x(E)}" cy="${x(I)}" r=".9"/>`}const z=(35+46.5)/2,W=(46.5-35)*.3,h=Ht(1,0,et,z,W)+"Z",G=Ht(-1,0,et,z,W)+"Z";let j="",S="";for(let c=0;c<16;c++){const E=c*Math.PI/8,I=.2;c%2?S+=Ht(-1,E-I,E+I,z,W):j+=Ht(1,E-I,E+I,z,W)}const N=re(18.5),K=re(15.2),J=`<path d="${St(80,85)}" fill-rule="evenodd"/><use href="#hsCrown"/><path d="${St(46.5,50)}" fill-rule="evenodd"/><path d="${St(32,35)}" fill-rule="evenodd"/><g fill="none" stroke-width="2.3" stroke-linejoin="round"><path d="${h}"/><path d="${G}"/></g><path d="${ee(32)}"/>`,gt=c=>`<defs>
<path id="hsP" d="${e}"/><path id="hsPi" d="${R}"/><path id="hsPh" d="${k}"/><path id="hsPv" d="M${x(53)} 0L${x(80-4.5)} 0"/><g id="hsCrown">${b}</g>
<linearGradient id="${c}H" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A3005" stop-opacity=".34"/><stop offset=".55" stop-color="#4A3005" stop-opacity=".16"/><stop offset="1" stop-color="#4A3005" stop-opacity=".06"/></linearGradient>
<radialGradient id="${c}L" cx="-.18" cy="-.24" r="1.15" gradientUnits="objectBoundingBox" fx="-.1" fy="-.1"><stop offset="0" stop-color="#3550B4"/><stop offset=".45" stop-color="#1C2C80"/><stop offset="1" stop-color="#0C154A"/></radialGradient>
<radialGradient id="${c}Lg" cx="0" cy="0" r="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2B44A6"/><stop offset=".55" stop-color="#1A2A7C"/><stop offset=".93" stop-color="#101A58"/><stop offset="1" stop-color="#0A1244"/></radialGradient>
<linearGradient id="${c}G" x1="-70" y1="-85" x2="70" y2="85" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".28" stop-color="#E4BD5C"/><stop offset=".55" stop-color="#C08F2E"/><stop offset=".8" stop-color="#9A6D1C"/><stop offset="1" stop-color="#C69A3C"/></linearGradient>
<linearGradient id="${c}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".22" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".74" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient>
<radialGradient id="${c}B" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".35" stop-color="#EFCB72"/><stop offset=".8" stop-color="#B58424"/><stop offset="1" stop-color="#7E5812"/></radialGradient>
<pattern id="${c}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern>
<linearGradient id="${c}K" x1="-60" y1="-75" x2="60" y2="75" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset=".42" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".6" stop-color="#3A2600" stop-opacity="0"/><stop offset="1" stop-color="#3A2600" stop-opacity=".3"/></linearGradient>
<mask id="${c}M" maskUnits="userSpaceOnUse" x="-104" y="-104" width="208" height="208"><g fill="#fff" stroke="#fff">${J}</g></mask>
</defs>`,Ct=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true">${gt(c)}
<g fill="url(#${c}Lg)" stroke="#C99A2E" stroke-width=".35" stroke-linejoin="round">${M}</g>
<circle r="85" fill="url(#${c}Lg)"/>
<circle r="${85+.3}" fill="none" stroke="#7C5A15" stroke-width=".6"/>
<path d="${St(80,85)}" fill-rule="evenodd" fill="url(#${c}G)"/>
<g fill="none" stroke-width=".45"><circle r="${80+.55}" stroke="#6E4E12"/><circle r="${85-.55}" stroke="#6E4E12"/><circle r="${85-1.1}" stroke="#FFF2C6" stroke-opacity=".6"/></g>
<g fill="#F7DE98" stroke="#6E4E12" stroke-width=".3">${Z}</g>
<g fill="url(#${c}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${b}</g>
<g fill="url(#${c}H)">${B}</g>
<g fill="none" stroke-linecap="round"><g stroke="#6E4E12" stroke-width=".5" stroke-opacity=".7">${F}</g><g stroke="#FFF4CC" stroke-width=".32" stroke-opacity=".8" transform="rotate(.6)">${F}</g></g>
<g fill="none" stroke="#7A5612" stroke-width=".42" stroke-opacity=".8">${A}</g>
<g fill="none" stroke="#FFF4CC" stroke-width=".38" stroke-opacity=".75" transform="translate(-.35 -.35)">${A}</g>
<g fill="#E9C56A" stroke="#6E4E12" stroke-width=".3">${V}</g>
<path d="${St(46.5,50)}" fill-rule="evenodd" fill="url(#${c}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="${(46.5+50)/2}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="${G}" stroke="#0E1850" stroke-width="3.6"/><path d="${G}" stroke="url(#${c}G)" stroke-width="2.1"/><path d="${G}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${h}" stroke="#0E1850" stroke-width="3.6"/><path d="${h}" stroke="url(#${c}G)" stroke-width="2.1"/><path d="${h}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${S}" stroke="#0E1850" stroke-width="3.6"/><path d="${S}" stroke="url(#${c}G)" stroke-width="2.1"/><path d="${S}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
</g>
<path d="${St(32,35)}" fill-rule="evenodd" fill="url(#${c}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="32" fill="#B98A2C"/><circle r="32" fill="url(#${c}D)"/>
<path d="${N}" fill="url(#${c}G)" stroke="#5E420C" stroke-width=".7" stroke-linejoin="round"/>
<path d="${K}" fill="none" stroke="#FFF2C6" stroke-width=".45" stroke-opacity=".8" stroke-linejoin="round"/>
<circle r="11.6" fill="url(#${c}Lg)" stroke="#6E4E12" stroke-width=".5"/>
<g fill="#F2D58A">${L}</g>
<circle r="7.2" fill="url(#${c}B)" stroke="#6E4E12" stroke-width=".45"/>
<rect x="-104" y="-104" width="208" height="208" fill="url(#${c}K)" mask="url(#${c}M)"/>
</svg>`,nt=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208"><defs><path id="hsP" d="${e}"/><g id="hsCrown">${b}</g></defs><g fill="#fff" stroke="#fff">${J}</g></svg>`,Ft=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${e}"/><path id="hsPi" d="${R}"/></defs><g fill="none" stroke="#5A4520" stroke-opacity=".62" stroke-width=".55" stroke-linejoin="round">${M}<circle r="85"/><circle r="80"/>${b}${A}<circle r="50"/><circle r="${46.5}"/><path d="${h}"/><path d="${G}"/><circle r="35"/><circle r="32"/><path d="${N}"/><circle r="11.6"/><circle r="7.2"/></g></svg>`;return{art:Ct,mask:nt,ink:Ft}}function ke(){let i="",t="",m="";for(let $=0;$<64;$++){const y=$%4,u=y===0?275:y===2?205:155,f=$*et/64,[d,M]=at(106,f),[e,R]=at(u,f),k=`<line x1="${x(d)}" y1="${x(M)}" x2="${x(e)}" y2="${x(R)}"/>`;if(y%2===0?i+=k:t+=k,y===0){const[b,A]=at(u+4,f);m+=`<circle cx="${x(b)}" cy="${x(A)}" r="1.5"/>`}}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-290 -290 580 580" aria-hidden="true"><defs><radialGradient id="hsTf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(200 120)"><stop offset="0" stop-color="#fff"/><stop offset=".52" stop-color="#fff"/><stop offset=".76" stop-color="#8c8c8c"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="hsTm" maskUnits="userSpaceOnUse" x="-290" y="-290" width="580" height="580"><rect x="-290" y="-290" width="580" height="580" fill="url(#hsTf)"/></mask></defs><g mask="url(#hsTm)"><g stroke-linecap="round" vector-effect="non-scaling-stroke"><g stroke="#B88A26" stroke-width=".9" stroke-opacity=".75">${i}</g><g stroke="#2A3A8E" stroke-width=".7" stroke-opacity=".5">${t}</g></g><g fill="#C99A2E">${m}</g></g></svg>`}function ne(i){const t=k=>{const b=(k/(Math.PI/6)%1+1)%1;return 80+13*Math.pow(Math.sin(Math.PI*b),.7)},m=[];for(let k=0;k<=90;k++){const b=Math.PI/2*k/90;let A=t(b);const F=Math.abs(b-Math.PI/4);F<.07&&(A+=13*(1-F/.07)),m.push(vt(A,b))}const y="M0 0L"+m.join("L")+"Z",u=Zt(36,72,.2),f=Zt(40,68.5,.2,.55);let d="",M="",e="";for(const k of[15,45,75])d+=`<path transform="rotate(${k})" d="${u}"/>`,M+=`<path transform="rotate(${k})" d="${f}"/>`;for(const k of[30,60]){const[b,A]=at(66,k*Math.PI/180);e+=`<circle cx="${x(b)}" cy="${x(A)}" r="1.9"/>`;const[F,V]=at(57,k*Math.PI/180);e+=`<circle cx="${x(F)}" cy="${x(V)}" r="1.1"/>`}let R="";for(let k=1;k<12;k++){const[b,A]=at(30.5,k*Math.PI/24);R+=`<circle cx="${x(b)}" cy="${x(A)}" r=".95"/>`}return i==="mask"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110"><g fill="#fff" stroke="#fff" stroke-linejoin="round"><path d="${y}" fill="none" stroke-width="2.6"/><g stroke-width=".5">${d}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" stroke="none"/></g></svg>`:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><defs><radialGradient id="${i}L" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2E48AC"/><stop offset=".6" stop-color="#1A2A7C"/><stop offset="1" stop-color="#0E1752"/></radialGradient><linearGradient id="${i}G" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".35" stop-color="#DDB052"/><stop offset=".7" stop-color="#A9781F"/><stop offset="1" stop-color="#D7AE52"/></linearGradient><linearGradient id="${i}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".25" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".76" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient><pattern id="${i}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern></defs><path d="${y}" fill="url(#${i}L)"/><path d="${y}" fill="none" stroke="#5E420C" stroke-width="3.4" stroke-linejoin="round"/><path d="${y}" fill="none" stroke="url(#${i}G)" stroke-width="2.2" stroke-linejoin="round"/><path d="${y}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7" stroke-linejoin="round" transform="translate(-.3 -.3)"/><g fill="url(#${i}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${d}</g><g fill="none" stroke="#FFF4CC" stroke-width=".4" stroke-opacity=".75">${M}</g><g fill="#F2D58A" stroke="#6E4E12" stroke-width=".3">${e}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="url(#${i}G)" stroke="#6E4E12" stroke-width=".45"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="#B98A2C"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="url(#${i}D)"/><g fill="#F7DE98" stroke="#6E4E12" stroke-width=".25">${R}</g><path d="M0 0L13 0A13 13 0 0 1 0 13Z" fill="url(#${i}L)" stroke="#6E4E12" stroke-width=".45"/><path d="M0 0L7 0A7 7 0 0 1 0 7Z" fill="url(#${i}G)" stroke="#6E4E12" stroke-width=".4"/></svg>`}function pe(i,t,m,$,y){let u=i>>>0;const f=()=>(u=u*1664525+1013904223>>>0,u/4294967296),d=[];for(let M=0;M<m;M++){const e=f()*t,R=f()*t,k=$+(y-$)*Math.pow(f(),1.8),b=f()*6.28,A=f()*6.28,F=f()*360,V=f(),B=k>1.6?7:5,Z=Math.sqrt(1+.9*(b/6.28%1)),L=[];for(let S=0;S<B;S++){const N=(S+.2+.6*f())/B*et,K=k*(.6+.4*f())*(1+.1*Math.sin(2*N+A));L.push([K*Math.cos(N)*Z,K*Math.sin(N)/Z])}const z=L.map(([S,N])=>x(S)+" "+x(N)),W=Math.floor(B/2),h=k*.12*Math.cos(A),G=k*.12*Math.sin(A),j="M"+L.slice(0,W+1).map(([S,N])=>x(S)+" "+x(N)).join("L")+"L"+x(h)+" "+x(G)+"Z";d.push({i:M,cx:e,cy:R,r:k,rot:F,tone:V,d:"M"+z.join("L")+"Z",facet:j})}return d}function Qt(i,t,m,$,y,u,f=1){let d="",M="";for(const{i:e,cx:R,cy:k,r:b,rot:A,tone:F,d:V,facet:B}of pe(i,t,m,$,y))for(const Z of[0,-t,t])for(const L of[0,-t,t]){if(R+Z<-b*2||R+Z>t+b*2||k+L<-b*2||k+L>t+b*2)continue;const z=`translate(${x(R+Z)} ${x(k+L)}) rotate(${x(A)})`;if(u===!0){M+=`<path transform="${z}" d="${V}" fill="#fff"/>`;continue}Z===0&&L===0&&(d+=`<linearGradient id="g${i}_${e}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${F>.5?"#F4DC97":"#E6C474"}"/><stop offset=".48" stop-color="${F>.5?"#E2BC62":"#CFA24A"}"/><stop offset=".52" stop-color="#B98B2E"/><stop offset="1" stop-color="${F>.3?"#D8B25A":"#A9802A"}"/></linearGradient>`),M+=`<g transform="${z}"><path d="${V}" fill="url(#g${i}_${e})"${b>1.6?' stroke="#8A6518" stroke-opacity=".55" stroke-width=".3" stroke-linejoin="round"':""}/>`+(b>1.2?`<path d="${B}" fill="${F>.5?"#FFF4CF":"#5A3D08"}" fill-opacity="${F>.5?".42":".2"}"/>`:"")+"</g>"}return u==="parts"?[d,M]:`<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}">${d?"<defs>"+d+"</defs>":""}<g opacity="${f}">${M}</g></svg>`}const de=[7,331,34,1.3,3.9];function Me(){const[i,t,m,$,y]=de,u=f=>`GL(${f.cx.toFixed(2)}, ${f.cy.toFixed(2)}, ${f.r.toFixed(2)}, ${(f.rot*Math.PI/180).toFixed(3)})`;return`
#define GL(X, Y, R, O) { vec2 d = p - vec2(X, Y); d -= ${t}. * floor(d / ${t}. + .5); float L = length(d); if (L < R * 9.) { vec2 c = q - d, od = vec2(cos(O), sin(O)); vec2 ld = u_lamp.xy - c; float dl = length(ld); float g = pow(max(0., dot(ld / max(dl, 1.), od)), 6.) * exp(-(dl * dl) / (u_lamp.z * u_lamp.z)) * u_lamp.w * 1.3; float bd = dot(c, u_band.xy) - u_band.z, bd2 = bd - 1400.; g += (exp(-bd * bd / 9000.) + exp(-bd2 * bd2 / 9000.)) * u_band.w * (.25 + .75 * pow(abs(dot(od, vec2(.8, .6))), 4.)); if (u_wave.y > .001) g += exp(-pow((c.x - u_wave.x) / 70., 2.)) * u_wave.y * .6; g = clamp(g, 0., 1.4); col += vec3(1., .84, .46) * g * .42 * exp(-pow(max(L - R * .8, 0.) / (R * 1.5), 2.)); float sp = smoothstep(.55, 1.2, g) * step(2.6, R); if (sp > .001) col += vec3(1., .93, .74) * sp * .75 * (exp(-abs(d.y) * 1.3) * exp(-abs(d.x) / (R * 1.7)) + exp(-abs(d.x) * 1.3) * exp(-abs(d.y) / (R * 1.7))); } }
vec3 leafLight(vec2 q, vec3 col){
  // most of the page is far from every light: skip the flakes there (cheap on any GPU)
  vec2 lq = q - u_lamp.xy; float bq = dot(q, u_band.xy) - u_band.z, bq2 = bq - 1400.;
  float near = max(exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 4.)) * u_lamp.w, (exp(-bq * bq / 40000.) + exp(-bq2 * bq2 / 40000.)) * u_band.w);
  if (near < .02 && u_wave.y < .001) return col;
  vec2 p = q - u_leaf.xy;
  ${pe(i,t,m,$,y).map(u).join(`
  `)}
  return col;
}
`}const Pe={APP:se,HERO:le,N_CARDS:It};let Kt=null;function Te(){if(Kt)return Kt;const i="hashiya",t=`html[data-theme="${i}"]`,m="#F4ECDC",$="#FBF6EB",y="#FFFBF2",u="#F3EBDA",f="#17256A",d="#24318F",M="#2E3FAE",e="#C99A2E",R="#A27A1E",k="#7C5A15",b="#F2D58A",A="#B23A26",F="#161B33",V="#34385A",B="#55536A",Z="#5E5B70",L="#F1E9D6",z="#C9C0E0",W=n=>`rgba(22,27,51,${n})`,h=n=>`rgba(201,154,46,${n})`,G=n=>`rgba(244,236,220,${n})`,j="'Markazi Text', Georgia, serif",S="'Alegreya Sans', 'Inter Tight', system-ui, sans-serif",N="'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace",K=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,J=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi] > div`,gt=(n,w)=>n.split(", ").map(O=>O+w).join(", "),Ct=["su_requested","carry_forward","total_capex"].map(n=>`${t} [data-kpi="${n}"] > div`).join(", "),nt=`${t} div:has(> [data-tour="detail-hero"])`,Ft=`0 0 0 1px var(--edge, ${h(.5)}), 0 1px 0 rgba(255,255,255,.7), 0 2px 3px rgba(80,60,20,.08), 0 12px 24px -16px rgba(80,60,20,.30)`,c=`0 0 0 1px var(--edge, ${h(.75)}), 0 0 0 2px ${y}, 0 0 0 3px ${d}, 0 2px 3px rgba(80,60,20,.08), 0 14px 26px -16px rgba(80,60,20,.34)`,E=n=>Math.round(n*10)/10,I=(n,w,O)=>{let Ot="M7 0",zt="",st="";for(let ot=0;ot<=210;ot+=3)Ot+=`L${E(7+2.6*Math.sin(ot/210*Math.PI*4))} ${ot}`;for(let ot=0;ot<7;ot++){const ct=12+ot*30,rt=7+2.6*Math.sin(ct/210*Math.PI*4),Q=ot%2?1:-1,lt=rt+Q*5.6,Vt=ct-6.5;zt+=`<path d='M${E(rt)} ${ct}Q${E(rt+Q*1.4)} ${E(ct-6.8)} ${E(lt)} ${E(Vt)}Q${E(rt+Q*5)} ${E(ct-1)} ${E(rt)} ${ct}Z'/>`;let Tt="";const jt=rt-Q*.6,Nt=ct+8;for(let wt=0;wt<=14;wt++){const a=wt*.42,r=4.2*Math.exp(-.16*a),o=jt-Q*(r*Math.cos(a)-4.2)*-1,s=Nt-r*Math.sin(a);Tt+=`${wt?"L":"M"}${E(o)} ${E(s)}`}st+=`<path d='${Tt}'/>`}return`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='210' viewBox='0 0 14 210'><g opacity='${O}'><path d='${Ot}' fill='none' stroke='${n}' stroke-width='.9'/><g fill='none' stroke='${n}' stroke-width='.7' stroke-linecap='round'>${st}</g><g fill='${w}'>${zt}</g></g></svg>`)}")`},At=I(e,e,.85),Pt=I(b,"#FFE9A8",1),D=`linear-gradient(90deg, ${R}, ${b} 18%, ${e} 34%, #E7C46C 52%, ${R} 66%, ${b} 82%, ${e})`,dt=D.replace("90deg","180deg"),it=(n,w,O,Y)=>[`linear-gradient(${n}, ${n}) right ${w}px top ${w}px / calc(var(--${Y}1, 1) * (100% - ${2*w}px)) ${O}px no-repeat`,`linear-gradient(${n}, ${n}) left ${w}px top ${w}px / ${O}px calc(var(--${Y}2, 1) * (100% - ${2*w}px)) no-repeat`,`linear-gradient(${n}, ${n}) left ${w}px bottom ${w}px / calc(var(--${Y}3, 1) * (100% - ${2*w}px)) ${O}px no-repeat`,`linear-gradient(${n}, ${n}) right ${w}px bottom ${w}px / ${O}px calc(var(--${Y}4, 1) * (100% - ${2*w}px)) no-repeat`].join(", "),Yt=(n,w)=>[`${D} right ${n}px top ${n}px / calc(var(--g1, 0) * (100% - ${2*n}px)) ${w}px no-repeat`,`${dt} left ${n}px top ${n}px / ${w}px calc(var(--g2, 0) * (100% - ${2*n}px)) no-repeat`,`${D} left ${n}px bottom ${n}px / calc(var(--g3, 0) * (100% - ${2*n}px)) ${w}px no-repeat`,`${dt} right ${n}px bottom ${n}px / ${w}px calc(var(--g4, 0) * (100% - ${2*n}px)) no-repeat`].join(", "),Dt=(n,w)=>[`${D} left ${n}px top ${n}px / calc(100% - ${2*n}px) ${w}px no-repeat`,`${dt} left ${n}px top ${n}px / ${w}px calc(100% - ${2*n}px) no-repeat`,`${D} left ${n}px bottom ${n}px / calc(100% - ${2*n}px) ${w}px no-repeat`,`${dt} right ${n}px top ${n}px / ${w}px calc(100% - ${2*n}px) no-repeat`].join(", "),Gt="radial-gradient(9px circle at var(--pen-x, -40px) var(--pen-y, -40px), rgba(255,246,214,.98), rgba(242,213,138,.55) 45%, transparent 70%), "+Yt(10,3)+", "+it("rgba(201,154,46,.24)",10,3,"p")+", "+it(W(.38),11,1,"p")+", "+it("rgba(23,37,106,.78)",6,1,"p")+", "+it("rgba(178,58,38,.78)",15,1,"p");if(!H){const n=we(),w=ke(),O=Y=>`url("data:image/svg+xml,${encodeURIComponent(Y)}")`;H={art:n.art("hsA"),ink:n.ink,tarsi:w,mask:O(n.mask),leafA:Qt(...de,"parts"),leafB:Qt(19,211,26,.55,1.15,"parts"),pyrite:O(Qt(11,263,30,.55,1.45,!1,.82)),crn:["tl","tr","bl","br"].map(Y=>`<div class="${Y}">${ne("hsK"+Y)}<b><i></i></b></div>`).join(""),crnMask:O(ne("mask"))}}const yt=(n,w,O)=>`conic-gradient(from 0deg, rgba(70,44,0,${O}) 0deg 2deg, transparent 40deg, rgba(255,228,150,.10) 58deg, rgba(255,236,176,${w}) 78deg, rgba(255,246,214,${n}) 88deg 92deg, rgba(255,236,176,${w}) 102deg, rgba(255,228,150,.10) 122deg, transparent 140deg, rgba(70,44,0,${O}) 178deg 182deg, transparent 220deg, rgba(255,228,150,.10) 238deg, rgba(255,236,176,${w}) 258deg, rgba(255,248,222,${n}) 268deg 272deg, rgba(255,236,176,${w}) 282deg, rgba(255,228,150,.10) 302deg, transparent 320deg, rgba(70,44,0,${O}) 358deg 360deg)`;return Kt={key:i,name:"Hashiya",mode:"light",group:"2.0",blurb:"A burnished shamsa on gold-flecked paper with a lapis margin. The gilded share of the frame is the DF released.",swatch:{side:f,page:m,hero:"#F6EEDD",accent:e,line:d},fonts:[qt("Markazi Text","v2/hashiya-markazi.woff2","400 700"),qt("Alegreya Sans","v2/hashiya-alegreyasans-500.woff2","500"),qt("Alegreya Sans","v2/hashiya-alegreyasans-700.woff2","700"),qt("Inter Tight","v2/inter-tight.woff2","100 900"),qt("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:S,body:S,mono:N},type:{display:{fontWeight:700,letterSpacing:"0"},h1:{fontWeight:700,letterSpacing:"0"},h2:{fontWeight:700,letterSpacing:"0"},metricXL:{fontFamily:S,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},metric:{fontFamily:S,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},metricSm:{fontFamily:S,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},label:{fontFamily:S,fontWeight:700,fontSize:10.5,letterSpacing:"0.08em"},mono:{fontFamily:N,fontWeight:500,fontVariantNumeric:"tabular-nums",letterSpacing:"0"}},r:{sm:3,md:4,lg:5,xl:6},brand:{blue:d,blueBright:M,gold:e,goldDeep:R,goldText:k,blueText:d},data:{positive:"#22663F",info:"#1F4C9F",warning:"#9C6511",danger:A,neutral:"#625E70",violet:"#5E3F94",cyan:"#1F6E7A"},dataText:{positive:"#1C5A36",info:"#1F4C9F",warning:"#83540C",danger:"#9E3220",neutral:B,violet:"#523A80",cyan:"#175F68"},tokens:{page:m,pageAlt:m,surface:$,surfaceRaised:y,surfaceHi:u,surfaceFloat:y,surfaceOver:y,glass:y,sidebar:f,sidebarFg:L,sidebarFgSoft:z,sidebarFgOn:"#FFFFFF",sidebarName:L,sidebarBorder:h(.35),sidebarHover:"rgba(242,213,138,.10)",sidebarLogoFilter:"brightness(0) invert(.88) sepia(.9) saturate(2.6) hue-rotate(-4deg)",header:G(.95),border:W(.1),borderStrong:W(.18),borderAccent:h(.5),text:F,textSoft:V,muted:B,dim:Z,onAccent:"#FFFFFF",inputBg:y,inputBorder:W(.16),inputFocus:d,rowAlt:"transparent",rowHover:h(.08),rowActive:"rgba(36,49,143,.08)",shadowSm:`0 0 0 1px ${h(.45)}, 0 6px 14px -12px rgba(80,60,20,.35)`,shadow:Ft,shadowLg:`0 0 0 1px ${h(.6)}, 0 24px 44px -24px rgba(80,60,20,.45)`,glowSoft:n=>`0 0 0 1px ${n}99, 0 12px 24px -16px rgba(80,60,20,.4)`,glowRingHover:n=>`0 0 0 1.5px ${n}, 0 0 0 4px ${n}1F, 0 14px 28px -18px rgba(80,60,20,.45)`,wash:"16",washStrong:"26",badge:"1F",ring:"55",glow:"30",goldText:k,cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"rgba(251,246,235,0.66)",heroBorder:"transparent",heroFg:F,heroFgSoft:V,heroFgMuted:B,heroFgDim:Z,heroDivider:h(.45),heroAccent:d,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:d,blueBright:M,gold:e},css:fe(i,{tip:y,navActive:D,navShadow:`inset 0 0 0 1px ${b}, 0 2px 8px -2px rgba(0,0,0,.45)`,navOn:F,rail:A,railGlow:"none",railExtra:"border-radius: 0 !important;",tile:"transparent",icon:F,hoverIcon:b,hoverTile:"transparent",tabOn:b,tabArt:""})+ue(i,{see:{shell:"transparent",page:G(.32)},tilt:!1,magnet:!0})+ge(i,{rise:6,ms:700,step:45,ease:P})+`
${t} body { background: #EFE6D3 !important; font-variant-numeric: lining-nums; }
${t} .pmo-grid { display: none !important; }
${t} ::selection { background: ${h(.35)}; color: ${F}; }
${t} { --edge: ${h(.5)}; }
/* a canvas shows only once it has drawn (an undrawn WebGL canvas is black); the first live frame fades in */
${t} body > canvas.pmo-living, ${t} .pmo-scan > canvas.pmo-living { opacity: 0; transition: opacity .6s ${P}; }
${t}:is([data-living-app="gl"], [data-living-app="2d"], [data-living-app="still"], [data-living-app="paused"]) body > canvas.pmo-living { opacity: 1; }
${t}:is([data-living-hero="gl"], [data-living-hero="2d"], [data-living-hero="still"], [data-living-hero="paused"]) .pmo-scan > canvas.pmo-living { opacity: 1; }
/* Alegreya Sans defaults to oldstyle figures: every figure set in it is lining and tabular */
${t} [style*="Alegreya"], ${t} [style*="Alegreya"] * { font-variant-numeric: lining-nums tabular-nums !important; }
/* the risk register's literal colours, as text, take mineral inks on paper */
${t} [style^="color: rgb(229, 72, 77)"], ${t} [style*="; color: rgb(229, 72, 77)"] { color: #9E3220 !important; text-shadow: none !important; }
${t} [style^="color: rgb(232, 166, 60)"], ${t} [style*="; color: rgb(232, 166, 60)"] { color: #83540C !important; text-shadow: none !important; }
${t} [style^="color: rgb(216, 176, 74)"], ${t} [style*="; color: rgb(216, 176, 74)"] { color: #6E520E !important; text-shadow: none !important; }
${t} [style^="color: rgb(34, 196, 168)"], ${t} [style*="; color: rgb(34, 196, 168)"] { color: #175F68 !important; text-shadow: none !important; }
${t} [style^="color: rgb(201, 154, 46)"], ${t} [style*="; color: rgb(201, 154, 46)"] { color: ${k} !important; }
${t} button[style*="color: rgb(156, 101, 17)"], ${t} [style^="color: rgb(156, 101, 17)"], ${t} [style*="; color: rgb(156, 101, 17)"] { color: #83540C !important; }
/* project codes set in monospace take the lapis mono */
${t} button[style*="color: rgb(124, 90, 21)"][style*="font-family: monospace"] { color: ${d} !important; font-family: ${N} !important; font-weight: 500; font-size: 12px !important; }
${t} [style^="color: rgb(74, 155, 224)"], ${t} [style*="; color: rgb(74, 155, 224)"] { color: #1F4C9F !important; }
/* the WhatsApp link: its own green, deepened to an ink that reads on paper */
${t} a[style*="color: rgb(37, 211, 102)"] { color: #17683A !important; border-color: rgba(23,104,58,.45) !important; background: rgba(23,104,58,.08) !important; }
/* row actions (edit / delete) rest at full ink: quiet by their size, never faint */
${t} tbody td div[style*="opacity: 0.4"] { opacity: 1 !important; }
/* the unread dot: always full strength; a gold ring breathes out of it instead of the number fading */
${t} .past-dot { animation: none !important; opacity: 1 !important; position: relative; }
${t} .past-dot::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; box-shadow: 0 0 0 1.5px ${e};
  animation: hsDotRing 2.6s ${P} infinite; will-change: transform, opacity; }
@keyframes hsDotRing { 0% { transform: scale(1); opacity: .9 } 70%, 100% { transform: scale(1.6); opacity: 0 } }
${t}[data-calm] .past-dot::after { animation: none; opacity: 0; }

/* ── the lapis margin: the canvas draws the stone while it is live ── */
/* pyrite: the fine brassy specks of real lapis lazuli (a static tile, crisp at any resolution) */
${t} [data-sidebar] { background: ${H.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${f} 45%, #111C55) !important; border-right: 0 !important; box-shadow: 2px 0 5px -3px rgba(10,16,50,.35) !important; }
${K} [data-sidebar] { background: ${H.pyrite} 37px 11px / 263px 263px !important; }
@media (max-width: 719px) { ${K} [data-sidebar] { background: ${H.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${f} 45%, #111C55) !important; } }
/* the jadwal along its edge, and the vine on its outer 14 px (dim); the lit vine follows the light down (mask) */
${t} [data-sidebar]::before { background:
  linear-gradient(90deg, transparent calc(100% - 4px), ${e} calc(100% - 4px) calc(100% - 2px), ${f} calc(100% - 2px) calc(100% - 1px), ${A} calc(100% - 1px)),
  ${At} right 5px top 0 / 14px 210px repeat-y; }
${t} [data-sidebar]::after { left: auto; width: 14px; right: 5px; background: ${Pt} 0 0 / 14px 210px repeat-y;
  -webkit-mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
          mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
  will-change: auto; }
${t} [data-sidebar] > [data-tour="brand"] { border-bottom-color: ${h(.45)} !important; }
${t} [data-sidebar] > [data-tour="account-tools"] { border-top-color: ${h(.45)} !important; }
${t} [data-sidebar] > [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: ${e} !important; opacity: 1 !important; }
${t} [data-sidebar] > [data-tour="brand"] * { color: ${L}; }
/* the active row: a plate of gold leaf; its sheen is fixed to the window, so it catches the light as the plate moves */
${t} [data-sidebar] [data-nav][aria-current="page"] { background-attachment: fixed !important; background-size: 520px 100% !important; font-weight: 700; }
${t} [data-sidebar] [data-nav][aria-current="page"] svg { stroke: ${F} !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 6px !important; bottom: 6px !important; }
${t} [data-sidebar] [data-nav] { border-radius: 3px !important; transition: background-color .3s ${P}, color .3s ${P} !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, rgba(242,213,138,.04), rgba(242,213,138,.13)) !important; color: #FFFFFF !important; }
/* a page change: the gilding wave ends on the active row */
${t}[data-enter-kind="page"] [data-sidebar] [data-nav][aria-current="page"] { animation: hsNavGild 1.2s ${P} both; }
@keyframes hsNavGild { 0%, 62% { filter: brightness(1) } 80% { filter: brightness(1.28) } 100% { filter: brightness(1) } }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${y} !important; border-color: ${e} !important; color: ${f} !important; box-shadow: 0 0 0 2px ${f}, 0 4px 10px -4px rgba(0,0,0,.5) !important; }
${t} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${b}, ${e} 55%, ${R}) !important; color: ${F} !important;
  box-shadow: 0 0 0 1.5px ${f}, 0 0 0 2.5px ${h(.8)} !important; font-family: ${S} !important; }
${t} [data-role-label] { background: ${e} !important; color: ${F} !important; border-color: transparent !important; box-shadow: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"], ${t} [data-tour="account-tools"] div[style*="opacity: 0.72"] { opacity: 1 !important; color: ${z} !important; }
${t} [data-nav] > div ~ span[style*="min-width"] { background: ${e} !important; color: ${F} !important; box-shadow: 0 0 0 1px ${f} !important; }
${t} [data-sidebar] [data-tour="account-tools"] button { color: ${L} !important; border-color: ${h(.4)} !important; background: rgba(255,255,255,.04) !important; }

/* ── phone tab bar (CSS only): a lapis strip, a gold rule gilded to the released share (right to left), a slow sheen ── */
${t} #pmo-bottom-tabs { background: linear-gradient(180deg, #1B2B78, ${f}) !important; border-top: 0 !important; box-shadow: 0 -6px 18px -10px rgba(10,16,50,.5) !important; }
${t} #pmo-bottom-tabs::before { inset: 0; background:
  linear-gradient(90deg, ${R}, ${b} 30%, ${e} 60%, ${b}) right 0 top 0 / calc(var(--hs-rs, .5) * 100%) 2px no-repeat,
  linear-gradient(${h(.35)}, ${h(.35)}) 0 0 / 100% 2px no-repeat,
  linear-gradient(rgba(178,58,38,.7), rgba(178,58,38,.7)) 0 3px / 100% 1px no-repeat; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 60%; z-index: -1; pointer-events: none;
  background: linear-gradient(100deg, transparent 20%, rgba(242,213,138,.16) 45%, rgba(255,240,200,.28) 50%, rgba(242,213,138,.16) 55%, transparent 80%);
  transform: translate3d(180%, 0, 0); animation: hsTabSheen 14s ${P} infinite; will-change: transform; }
@keyframes hsTabSheen { 0%, 64% { transform: translate3d(180%, 0, 0) } 100% { transform: translate3d(-110%, 0, 0) } }
${t} #pmo-bottom-tabs button { color: ${L} !important; }
${t} #pmo-bottom-tabs button svg { stroke: ${L} !important; }
${t} #pmo-bottom-tabs button.pmo-hot, ${t} #pmo-bottom-tabs button.pmo-hot svg { color: ${b} !important; stroke: ${b} !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { background: ${b} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${e} !important; color: ${F} !important; }
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(14,20,56,.42) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: paper glass, a gold and lapis double rule ── */
${t} [data-topbar] { border-bottom-color: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
  box-shadow: inset 0 -1px 0 rgba(23,37,106,.35), 0 6px 10px -8px rgba(80,60,20,.25) !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 1px; height: 1px; pointer-events: none; background: ${D}; background-size: 640px 100%; }
${t}[data-enter-kind="page"] [data-topbar]::after, ${t}[data-enter] [data-tour="projects-hero"]::before, ${t}[data-enter] ${nt.replace(t+" ","")}::after { animation: hsPen 1.1s ${P} both; }
@keyframes hsPen { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
${t} [data-tour="page-title"] { font-family: ${j} !important; font-weight: 600 !important; font-size: 27px !important; letter-spacing: 0 !important; line-height: 1.05 !important; color: ${F} !important; }
${t} [data-pt="toolbar"] { background: ${G(.92)} !important; }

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
${t} [data-tour="hero"] > .pmo-scan::after { inset: 0; z-index: 1; background: ${Gt}; border-radius: inherit; }
${t}[data-hs-pre] [data-tour="hero"] > .pmo-scan { --p1: 0; --p2: 0; --p3: 0; --p4: 0; --g1: 0; --g2: 0; --g3: 0; --g4: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; z-index: 2; }
${t} [data-tour="hero"] .pmo-verdict { font-family: ${j} !important; font-weight: 600 !important; font-size: 36px !important; line-height: 1 !important; letter-spacing: 0 !important; }
${t} .pmo-verdict::before { animation: none; opacity: .12; transform: none; }
${t} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.6s ease-in-out infinite; }
/* the climax of the Tazhib: one 400 ms burnished sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2), ${t}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child, ${t}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child {
  --c: currentColor; background: linear-gradient(100deg, var(--hc, ${d}) 0 36%, #5C420C 44%, #3E2C06 50%, #5C420C 56%, var(--hc, ${d}) 64% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; background-color: var(--hc, ${d}); }
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: hsSweep .4s linear both; }
${t}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-cpi-hint"]) > span:first-child { --hc: ${F}; color: transparent !important; animation: hsSweep .4s linear .12s both; }
${t}[data-hs-sweep] [data-tour="hero"] div:has(+ [data-tour="hero-spi-hint"]) > span:first-child { --hc: ${F}; color: transparent !important; animation: hsSweep .4s linear .24s both; }
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${B}; }
@keyframes hsSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── the shamsa: vector art over the canvas; only the light moves (a transform on a masked streak) ── */
${t} .hs-shw { position: absolute; width: 0; height: 0; pointer-events: none; --R: 80; }
${t} .hs-shw > div { position: absolute; pointer-events: none; }
${t} .hs-shw svg { display: block; width: 100%; height: 100%; overflow: visible; }
${t} .hs-art, ${t} .hs-ink, ${t} .hs-sheen { left: calc(var(--R) * -1.04px); top: calc(var(--R) * -1.04px); width: calc(var(--R) * 2.08px); height: calc(var(--R) * 2.08px); }
${t} .hs-ink { opacity: 0; }
${t} .hs-sheen { -webkit-mask: ${H.mask} center / 100% 100% no-repeat; mask: ${H.mask} center / 100% 100% no-repeat; }
${t} .hs-sheen > i { position: absolute; inset: 0; border-radius: 50%; background: ${yt(.86,.5,.2)}; will-change: transform; transform: rotate(-45deg); }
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
${t}[data-hs-gild] .hs-crn { animation: hsCrn 1s ${P} .3s both; }
@keyframes hsCrn { from { opacity: 0 } to { opacity: 1 } }
/* light passes over each lachak's gold in turn (right to left, top to bottom): a streak seen through its gold (transform only) */
${t} .hs-crn b { position: absolute; inset: 0; overflow: hidden; -webkit-mask: ${H.crnMask} 0 0 / 100% 100% no-repeat; mask: ${H.crnMask} 0 0 / 100% 100% no-repeat; }
${t} .hs-crn i { position: absolute; left: -100%; top: -100%; width: 300%; height: 300%;
  background: linear-gradient(135deg, transparent 43%, rgba(255,246,214,.25) 47%, rgba(255,251,236,.92) 50%, rgba(255,246,214,.25) 53%, transparent 57%);
  transform: translate3d(-34%, -34%, 0); animation: hsKsh 11s cubic-bezier(.45,0,.3,1) infinite; will-change: transform; }
${t} .hs-crn > .tl i { animation-delay: .7s; } ${t} .hs-crn > .bl i { animation-delay: 1.4s; } ${t} .hs-crn > .br i { animation-delay: 2.1s; }
@keyframes hsKsh { 0%, 52% { transform: translate3d(-34%, -34%, 0) } 78%, 100% { transform: translate3d(34%, 34%, 0) } }
${t} .hs-crn b { display: none; }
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
${t}[data-hs-gild] :is(.hs-art, .hs-sheen) { animation: hsGild .85s ${P} both; }
${t}[data-hs-gild] .hs-tarsi { animation: hsRays 1.3s ${P} .25s both; }
${t}[data-hs-gild] .hs-ink { animation: hsInkOut .9s ${P} both; }
@keyframes hsGild { from { opacity: 0; transform: scale(.9) } 40% { opacity: 1 } to { opacity: 1; transform: none } }
@keyframes hsRays { from { opacity: 0; transform: scale(.55) } to { opacity: 1; transform: none } }
@keyframes hsInkOut { from { opacity: 1 } to { opacity: 0 } }
@media (forced-colors: active), print { ${t} .hs-shw, ${t} .hs-crn, ${t} .hs-glint { display: none !important; } }

/* ── the stage's zar-afshan: vector flakes over the paper; light passes over them as moving soft gradients (transforms
   only) seen through a static mask of the same flakes. Nothing under the figures (the protect mask is written in JS) ── */
${t} .hs-leaf { position: absolute; inset: 0; pointer-events: none; clip-path: inset(17px round 2px); }
${t} .hs-leaf > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
/* (the page itself carries no flakes: gold leaf lives on the header's page and, as pyrite, in the lapis) */

/* ── the projects strip and the project header: paper glass in a jadwal ── */
${t} [data-tour="projects-hero"] { background: rgba(251,246,235,.66) !important; border-color: transparent !important; box-shadow: 0 0 0 1px ${h(.55)}, 0 2px 3px rgba(80,60,20,.07), 0 16px 30px -22px rgba(80,60,20,.4) !important; }
${t} [data-tour="projects-hero"]::before { inset: 5px; border-radius: 3px; background: none; box-shadow: inset 0 0 0 1px ${h(.75)}, inset 0 0 0 3px rgba(251,246,235,.4), inset 0 0 0 4px rgba(23,37,106,.4); }
${nt} { background: rgba(251,246,235,.66) !important; }
${nt}::after { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${Dt(9,2)}, ${it("rgba(23,37,106,.6)",5,1,"x")}, ${it("rgba(178,58,38,.6)",13,1,"x")}; }
${nt} > * { position: relative; z-index: 1; }
${t} [data-tour="detail-hero"] h2 { font-family: ${j} !important; font-weight: 600 !important; font-size: 32px !important; letter-spacing: 0 !important; line-height: 1.08 !important;
  background: ${D} right bottom / 100% 1.5px no-repeat; padding-bottom: 6px; display: inline-block; }
${t}[data-enter] [data-tour="detail-hero"] h2 { animation: hsUnder 1s ${P} .2s backwards; }
@keyframes hsUnder { from { background-size: 0% 1.5px } }
${t} [data-tour="detail-approved"] div[style*="color: rgb(201, 154, 46)"], ${t} [data-tour="detail-approved"] div[style*="color: rgb(36, 49, 143)"] { color: ${d} !important; }

/* ── KPI cards: manuscript panels. Gold hairline (lit by the lamp), the featured three in a triple jadwal; a tilting
   backplate (sheen and bevel) behind flat figures; a burnished spotlight ── */
${J} { background-color: ${$} !important; background-image: linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,0) 34%) !important; box-shadow: ${Ft} !important; isolation: isolate; transform: none !important;
  transition: box-shadow .4s ${P} !important; }
${Ct} { box-shadow: ${c} !important; }
${gt(J,"::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(125deg, rgba(255,255,255,.0) 30%, rgba(255,247,222,.75) 46%, rgba(255,255,255,0) 60%) calc(50% + var(--tilt-y, 0deg) * 40) 0 / 260% 100% no-repeat,
    linear-gradient(180deg, rgba(255,255,255,.6), transparent 22%, transparent 80%, rgba(162,122,30,.07));
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 rgba(162,122,30,.12);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${gt(J,"::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(170px circle at var(--spot-x, 50%) var(--spot-y, 0%), ${h(.09)}, transparent 70%); opacity: 0; transition: opacity .45s ${P}; }
${t} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${t} [data-tour="health-cards"] > div > div[data-spot]::after, ${t} [data-kpi] > div[data-spot]::after { opacity: 1; }
${t} .pmo-near > .pmo-cursor-light, ${t} .pmo-near > .pmo-sheen { display: none !important; }
${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
/* "View projects" rests at 55 % opacity in the app: here it stays readable on the paper (AA), and lifts to full on hover */
${t} [data-kpi] > div div[style*="opacity: 0.55"], ${t} [data-tour="kpi-strip"] div[style*="opacity: 0.55"] { opacity: 1 !important; color: ${B} !important; }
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
${t} .pmo-near[style*="0px 0px 0px 4px"] { box-shadow: 0 0 0 1.5px ${d}, 0 0 0 4px rgba(36,49,143,.14), 0 14px 26px -16px rgba(80,60,20,.4) !important; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; bottom: 8px; right: 8px; width: 24px !important; height: 24px !important; opacity: 0 !important; background: ${y} !important; border-color: ${h(.5)} !important; z-index: 2; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* the dashboard gaps widen so the paper and its gold show between the panels */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${t} .raci-card { background: ${$} !important; }
/* entrances run right to left (the rightmost card first) */
${[1,2,3,4,5,6,7,8].map(n=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-last-child(${n}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-last-child(${n}) { animation-delay: ${(n-1)*45}ms; }`).join(`
`)}

/* ── tooltips: solid paper with a gold rule ── */
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: ${y} !important; border: 1px solid ${h(.6)} !important; border-top: 2px solid ${e} !important; border-radius: 4px !important;
  box-shadow: 0 18px 36px -18px rgba(80,60,20,.45) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── tab strip: a gold-leaf indicator (its sheen is fixed to the window, so it catches light as it glides) over a lapis rule ── */
${t} [data-tour="tab-strip"] { background: radial-gradient(130% 170% at 40% 50%, ${G(.86)} 55%, ${G(.6)} 80%, transparent); border-radius: 8px; border-bottom-color: rgba(23,37,106,.25) !important; }
${t} [data-tour="tab-strip"] > div:last-child { background: ${D} !important; background-attachment: fixed !important; background-size: 420px 100% !important; height: 3px !important;
  box-shadow: 0 1px 0 ${d} !important; transition: left .7s ${P}, width .7s ${P} !important; }
${t} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; }
${t} [data-tour="tab-strip"] button[data-tab][aria-selected="true"] { color: ${F} !important; }
${t}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: hsTabGild .7s ${P} both; }
@keyframes hsTabGild { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
/* loose page text sits on a soft paper plate */
${t} .pmo-page h2, ${t} .pmo-page h3 { text-shadow: 0 0 10px ${G(.95)}, 0 0 2px ${G(.95)}; }

/* ── tables: a ledger under a gold and lapis double rule ── */
${t} .pmo-page table { background-color: ${$}; }
${t} table thead th { background: ${u} !important; color: ${d} !important; font-family: ${S} !important; font-weight: 700 !important;
  text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important; line-height: 1.15 !important;
  box-shadow: inset 0 -1px 0 ${e}, inset 0 -2px 0 ${u}, inset 0 -3px 0 ${d} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${W(.07)} !important; }
${t} table tbody tr > td:first-child { background-image: ${dt}; background-size: 0 100%; background-position: 0 0; background-repeat: no-repeat; transition: background-size .3s ${P}, background-color .3s ${P} !important; }
${t} table tbody tr:hover > td { background-color: ${h(.07)}; }
${t} table tbody tr:hover > td:first-child { background-size: 3px 100%; }
${t} table td, ${t} table th { font-variant-numeric: lining-nums tabular-nums; }
${t} table td[style*="monospace"], ${t} table td [style*="JetBrains"], ${t} table td[style*="JetBrains"], ${t} table td code, ${t} [data-tour="detail-hero"] div[style*="monospace"], ${t} [data-tour="detail-hero"] div[style*="JetBrains"] { color: ${d} !important; font-weight: 500; }

/* ── charts: lapis, gold, vermilion, pistachio; the line inks in left to right on a gold underline ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: ${h(.22)} !important; stroke-dasharray: 1 4 !important; }
${t} .recharts-cartesian-grid-vertical, ${t} .recharts-cartesian-axis-line { display: none; }
${t} .recharts-cartesian-axis-tick-line { stroke: ${h(.35)}; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${B} !important; font-variant-numeric: tabular-nums lining-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 2px; stroke-linecap: round; filter: drop-shadow(0 1.6px 0 ${h(.75)}); }
${t} #pmoActualFill stop:first-child { stop-opacity: .2; }
${t} #pmoPlannedFill stop { stop-color: ${e}; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .16; }
${t} .recharts-sector { stroke: ${$}; stroke-width: 2px; }
${t} .recharts-reference-line line { stroke: ${A} !important; stroke-dasharray: 4 3; }
${t} .recharts-tooltip-cursor { fill: ${h(.08)} !important; stroke: ${h(.35)}; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: ${e} !important; stroke: ${y} !important; stroke-width: 2px; }
${t}[data-enter] .recharts-line-curve, ${t}[data-enter] .recharts-area-curve, ${t}[data-enter] .recharts-area-area, ${t}[data-enter] .recharts-bar-rectangles { animation: hsInk .9s ${P} .1s backwards; }
@keyframes hsInk { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a burnish passes along the gold underline every 16 s (a small element on the line's own path: no SVG repaint) */
${t} .hs-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(242,213,138,0), rgba(255,240,196,.95) 80%, #FFF6DA); box-shadow: 0 0 6px 1px ${h(.6)};
  offset-rotate: auto; offset-anchor: 100% 0%; offset-distance: 0%; }
${t} .hs-bead.hs-go { will-change: transform, opacity; animation: hsBead 3.2s ${P} 1 both; }
@keyframes hsBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 86% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }
/* the brand colour where the app uses it as a data series: lapis */
${t} .pmo-page div[style*="background: linear-gradient(90deg, rgb(36, 49, 143)"]:not([data-tour="tab-strip"] > div) { background: linear-gradient(90deg, ${d}, ${e}) !important; }

/* ── buttons: the lapis primary is magnetic; every button presses to .98 ── */
${t} button { transition: scale .3s ${P}, background-color .2s, color .2s, box-shadow .3s !important; }
${t} button:active { scale: .98; }
${t}[data-calm] button:active { scale: none; }
${t} button[style*="background: rgb(36, 49, 143)"] { color: #FFFFFF !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 0 ${h(.6)}, 0 8px 18px -10px rgba(23,37,106,.6) !important; }
${t} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${G(.8)} !important; }

/* ── reduced motion: gilded and still ── */
${t}[data-calm] #pmo-bottom-tabs::after, ${t}[data-calm] .hs-bead { animation: none !important; }
${t}[data-calm] .hs-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding: ${te}px 22px 24px !important; row-gap: 14px !important; }
  /* CPI and SPI side by side, so Total CAPEX opens on the first screen */
  ${t} [data-tour="hero"] > :has([data-tour="hero-cpi-hint"]), ${t} [data-tour="hero"] > :has([data-tour="hero-spi-hint"]) { flex: 1 1 calc(50% - 10px) !important; min-width: 0 !important; }
  ${t} [data-tour="hero"] > :has([data-tour="hero-cpi-hint"]) > div, ${t} [data-tour="hero"] > :has([data-tour="hero-spi-hint"]) > div { min-width: 0 !important; }
  ${t} [data-tour="page-title"] { font-size: 23px !important; }
  /* KPI labels stay whole beside the phone's pencil: tighter tracking, a smaller icon tile */
  ${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .02em !important; font-size: 10px !important; }
  ${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
  /* the pencil leaves the label's line: a small gilt-edged button in the card's lower right corner */
  ${t} [data-kpi] > .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; right: 8px; bottom: 7px; width: 26px !important; height: 26px !important; padding: 0 !important;
    background: ${y} !important; border-color: ${h(.55)} !important; z-index: 2; }
  ${t} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${t} [data-tour="detail-hero"] h2 { font-size: 25px !important; }
  ${t} [data-sidebar]::after { display: none; }
}
@media (forced-colors: active), print {
  ${t} [data-tour="hero"] > .pmo-scan::after, ${nt}::after, ${gt(J,"::before")}, ${t} .hs-bead { display: none !important; }
}
`,live(n){be(n);const w=me(n,{see:m,tiltMax:2,tilt:'[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div',magnet:'button[style*="background: rgb(36, 49, 143)"]'});Fe(n);try{window.__pmoHashiya&&(window.__pmoHashiya.layers=()=>w.layers)}catch{}}},Kt}function Fe(i){if(typeof document>"u")return;const t=document,m=t.documentElement,$=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,y=()=>m.hasAttribute("data-calm")||!!i.calm,u=()=>performance.now(),f=u(),d=[0,0,0,0],M=Math.PI*2,e={cards:[],pads:[],side:d,navr:d,main:d,hero:null,scan:null,shp:null,st:new Map,lastF:-1,vals:null,lamp:{x:innerWidth*.6,y:innerHeight*.4,tx:0,ty:0,moved:-1e9,tt:-1e9,tpx:0,tpy:0,w:.8},wave:{t0:-1e9,small:!1,endY:0},share:.5,shareT:.5,shareCss:-1,phi:Math.PI/4,vel:0,scrollY:0,focus:{el:null,a:0,rec:null},moment:{state:"wait",t0:0,stopAt:0,from:0},frameKey:""},R="pmo-v2-moment-hashiya",k=[.83,.56];let b=!1;try{b=!!sessionStorage.getItem(R)}catch{}b||window.__PMO_SIM__||y()?e.moment.state="done":m.setAttribute("data-hs-pre","");const A=a=>{if(!a)return;let r=a.releasedShare!=null?+a.releasedShare:+a.df_recommended_total>0?(+a.budget_consumed||0)/+a.df_recommended_total:NaN;isFinite(r)&&(e.shareT=Math.max(0,Math.min(1,r))),(y()||e.moment.state==="wait")&&(e.share=e.shareT)};addEventListener("pmo:portfolio",a=>A(a.detail)),window.__PMO_PORTFOLIO__&&A(window.__PMO_PORTFOLIO__);try{const a=window.fetch;if(a&&!a.__hashiya){const r=function(o){const s=a.apply(this,arguments);try{const l=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(l)&&s.then(C=>{try{C.clone().json().then(g=>A(Array.isArray(g)?g[0]:g)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return s};r.__hashiya=!0,window.fetch=r}}catch{}const F='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div, [data-tour="projects-hero"]',V=["rgb(251, 246, 235)","rgb(255, 251, 242)","rgb(243, 235, 218)"];let B=new WeakMap;const Z=a=>{if(B.has(a))return B.get(a);let r=null;for(let o=a.parentElement;o&&o!==t.body;o=o.parentElement){const s=getComputedStyle(o).overflowY;if((s==="auto"||s==="scroll")&&o.scrollHeight>o.clientHeight+2){r=o;break}}return B.set(a,r),r},L=a=>a?e.st.has(a)?e.st.get(a):a.scrollTop:0,z=(a,r)=>{const o=Z(a),s=o?o.scrollTop:0;return o&&e.st.set(o,s),{el:a,x:r.left,y:r.top,w:r.width,h:r.height,sc:o,st0:s}},W=a=>{if(!a)return null;let r=1e9,o=1e9,s=-1e9,l=-1e9;const C=t.createTreeWalker(a,NodeFilter.SHOW_TEXT),g=t.createRange();let T;for(;T=C.nextNode();){if(!T.nodeValue.trim())continue;g.selectNodeContents(T);const q=g.getBoundingClientRect();q.width&&(r=Math.min(r,q.left),o=Math.min(o,q.top),s=Math.max(s,q.right),l=Math.max(l,q.bottom))}const U=a.querySelector(".pmo-verdict-dot, [class*='dot']");if(U){const q=U.getBoundingClientRect();q.width&&(r=Math.min(r,q.left))}return s>r?{left:r,top:o,width:s-r,height:l-o,right:s,bottom:l}:null},h=t.createElement("div");h.className="hs-shw",h.setAttribute("aria-hidden","true"),h.innerHTML=`<div class="hs-tarsi">${H.tarsi}</div><div class="hs-ink">${H.ink}</div><div class="hs-art">${H.art}</div><div class="hs-sheen"><i></i></div>`;const G=h.querySelector(".hs-sheen > i"),j=t.createElement("div");j.className="hs-leaf",j.setAttribute("aria-hidden","true"),j.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${H.leafA[0]}${H.leafB[0]}<pattern id="hsLA" width="331" height="331" patternUnits="userSpaceOnUse">${H.leafA[1]}</pattern><pattern id="hsLB" x="37" y="91" width="211" height="211" patternUnits="userSpaceOnUse">${H.leafB[1]}</pattern><mask id="hsLM" maskUnits="userSpaceOnUse" x="0" y="0" width="4000" height="2000"><rect width="4000" height="2000" fill="#fff"/><g fill="#000"></g></mask></defs><g mask="url(#hsLM)"><rect width="100%" height="100%" fill="url(#hsLA)"/><rect width="100%" height="100%" fill="url(#hsLB)"/></g></svg>`;const S=j.querySelector("mask > g"),N=h.querySelector("#hsTf"),K=t.createElement("div");K.className="hs-crn",K.setAttribute("aria-hidden","true"),K.innerHTML=H.crn;const J=t.createElement("div");J.className="hs-glint",J.setAttribute("aria-hidden","true"),J.innerHTML="<i></i>";let gt="";function Ct(a){const r=e.pads.filter(Boolean).map(s=>[s.x-a.left-14,s.y-a.top-14,s.w+28,s.h+28].map(l=>Math.round(l))),o=r.join("|")+"|"+Math.round(a.width)+"x"+Math.round(a.height);o!==gt&&(gt=o,S.innerHTML=r.map(s=>`<rect x="${s[0]}" y="${s[1]}" width="${s[2]}" height="${s[3]}" rx="10"/>`).join(""))}let nt="",Ft=1e9;function c(a){const r=e.shp;if(a&&e.hero&&j.parentNode!==a&&(a.appendChild(j),gt=""),a&&e.hero&&((K.parentNode!==a||K.previousSibling!==j)&&j.after(K),J.parentNode!==a&&a.appendChild(J)),a&&e.hero&&Ct(e.hero.el.getBoundingClientRect()),!a||!r||e.dbg&&e.dbg.noSh){h.parentNode&&h.remove(),nt="";return}(h.parentNode!==a||h.nextSibling)&&a.appendChild(h),K.nextSibling!==h&&(a.insertBefore(j,h),a.insertBefore(K,h));const o=[r.dx,r.dy,r.R,r.mode,r.tw||0,r.th||0].map(s=>Math.round(s*2)/2).join();o!==nt&&(nt=o,h.style.cssText=`left:${r.dx.toFixed(1)}px;top:${r.dy.toFixed(1)}px;--R:${r.R.toFixed(2)}`,N&&N.setAttribute("gradientTransform",`scale(${((r.tw||r.R)*100/r.R).toFixed(1)} ${((r.th||r.R)*100/r.R).toFixed(1)})`),h.setAttribute("data-mode",r.mode===2?"corner":E()<=719?"stage":"gap"))}const E=()=>innerWidth;function I(){B=new WeakMap;const a=u();e.nScan=(e.nScan||0)+1,e.scanAt=a;const r=innerHeight,o=innerWidth,s=t.querySelector("[data-sidebar]");let l=0;if(s){const p=s.getBoundingClientRect(),_=p.right>4&&p.left<o-4&&p.width>40;e.side=_?[p.left,p.top,p.width,p.height]:d,_&&(l=p.right);const mt=s.querySelectorAll("[data-nav]"),tt=s.querySelector("nav");if(_&&mt.length&&tt){const X=tt.getBoundingClientRect(),Et=mt[mt.length-1].getBoundingClientRect();e.navr=[p.left,X.top-4,p.width,Math.max(X.bottom,Math.min(p.bottom,Et.bottom+10))-X.top+4]}else e.navr=d;const Mt=s.querySelector('[data-nav][aria-current="page"]');if(Mt){const X=Mt.getBoundingClientRect();e.wave.endY=X.top+X.height/2}}else e.side=e.navr=d;const C=t.querySelector("[data-topbar]"),g=C?C.getBoundingClientRect().bottom:0;e.main=[l,g,o-l,r-g],e.hero=null,e.scan=null,e.pads=[],e.shp=null;const T=t.querySelector('[data-tour="hero"]');if(T){const p=T.getBoundingClientRect();if(p.height&&p.bottom>-40&&p.top<r+40){e.hero=z(T,p);const _=T.querySelector(":scope > .pmo-scan");_&&(e.scan=z(_,_.getBoundingClientRect()));const mt=T.querySelector(".pmo-verdict"),tt=mt&&mt.closest('[data-tour="hero"] > div'),Mt=t.querySelector('[data-tour="hero-cpi-hint"]'),X=t.querySelector('[data-tour="hero-spi-hint"]'),Et=t.querySelector('[data-tour="hero-total"]'),_t=[tt,Mt&&Mt.parentElement,X&&X.parentElement,Et].map(ft=>{const bt=W(ft);return bt?z(ft,bt):null});if(e.pads=_t,o<=719){const ft=Math.min(66,p.width*.19);e.shp={dx:p.width/2,dy:88,R:ft,mode:1,tw:p.width/2-20,th:te-88-4}}else if(tt&&_t[0]){const ft=tt.getBoundingClientRect(),bt=tt.nextElementSibling,Wt=bt?bt.getBoundingClientRect().left:ft.right,Ut=_t[0].x+_t[0].w+18,xt=Wt-16,Bt=xt-Ut;if(Bt>=120){const Lt=Math.min(Bt*.44,p.height/2-24);e.shp={dx:(Ut+xt)/2-p.left,dy:p.height/2,R:Lt,mode:1,tw:Bt/2+4,th:p.height/2-17}}else{const Lt=Math.min(p.height*.62,120);e.shp={dx:p.width-16,dy:p.height-14,R:Lt,mode:2}}}e.fw=p.width-20,e.fh=p.height-20,c(_)}}const U=new Set(t.querySelectorAll(F)),q=t.querySelector(".pmo-page");if(q)for(const p of q.querySelectorAll("div")){const _=p.style.background||p.style.backgroundColor;_&&V.some(mt=>_.indexOf(mt)===0)&&U.add(p)}const v=t.querySelector('[data-tour="detail-hero"]');v&&v.parentElement&&U.add(v.parentElement);const pt=[];for(const p of U){if(p.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"]'))continue;const _=p.getBoundingClientRect();_.width<110||_.height<50||pt.push({el:p,r:_})}const ht=pt.filter(p=>!pt.some(_=>_!==p&&_.el.contains(p.el))),kt=[];for(const{el:p,r:_}of ht)_.bottom<-r*.6||_.top>r*1.6||_.right<0||_.left>o||kt.push(z(p,_));const $t=p=>p.y+p.h<0?-(p.y+p.h):p.y>r?p.y-r:0;kt.sort((p,_)=>$t(p)-$t(_)),e.cards=kt.slice(0,It),e.focus.el&&(e.focus.rec=e.cards.find(p=>p.el===e.focus.el)||null),Yt(),e.onScan&&e.onScan(),e.frameKey="",e.scanMs=(e.scanMs||0)+u()-a}let At=0,Pt=0;const D=(a=200)=>{At&&a>60||(clearTimeout(At),At=setTimeout(()=>{At=0,Pt||(Pt=requestAnimationFrame(()=>{Pt=0,I()}))},a))};let dt=null;const it=new Set;function Yt(){if(!("ResizeObserver"in window))return;dt||(dt=new ResizeObserver(()=>D(120)));const a=new Set(e.cards.map(o=>o.el));e.hero&&a.add(e.hero.el);const r=t.querySelector("[data-sidebar]");r&&a.add(r);for(const o of it)a.has(o)||(dt.unobserve(o),it.delete(o));for(const o of a)it.has(o)||(dt.observe(o),it.add(o))}new MutationObserver(a=>{for(const r of a){for(const o of r.addedNodes)if(o.nodeType===1){D(160);return}for(const o of r.removedNodes)if(o.nodeType===1){D(160);return}}}).observe(t.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>D(150),{passive:!0});let Dt=0;t.addEventListener("scroll",a=>{const r=a.target,o=r&&r.nodeType===1?r:null;if(!o)return;const s=e.st.has(o)?e.st.get(o):o.scrollTop,l=o.scrollTop;e.st.set(o,l),e.vel=Math.max(-1,Math.min(1,e.vel+(l-s)/260)),e.scrollY=l,u()-Dt>700&&(Dt=u(),D(260))},{passive:!0,capture:!0}),new MutationObserver(a=>{for(const r of a)if(r.target.getAttribute&&r.target.getAttribute("aria-current")==="page"){e.wave.t0=u(),e.wave.small=!1,D(60),setTimeout(()=>D(0),1150);break}}).observe(t.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),t.addEventListener("click",a=>{a.target&&a.target.closest&&a.target.closest("[data-tab]")&&(e.wave.t0=u(),e.wave.small=!0,setTimeout(()=>D(0),700))},{capture:!0,passive:!0});const Gt='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';if(!$)new MutationObserver(()=>{const a=t.querySelector("[data-spot]"),r=a&&a.matches(Gt)?a:null;r!==e.focus.el&&(e.focus.el=r,e.focus.rec=r&&e.cards.find(o=>o.el===r)||null)}).observe(t.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),addEventListener("pointermove",a=>{a.pointerType!=="touch"&&(e.lamp.tx=a.clientX,e.lamp.ty=a.clientY,e.lamp.moved=u())},{passive:!0});else{let a=0;addEventListener("touchstart",o=>{const s=o.touches[0];if(!s)return;e.lamp.tpx=s.clientX,e.lamp.tpy=s.clientY,e.lamp.tt=u();const l=o.target&&o.target.closest&&o.target.closest(Gt);clearTimeout(a),l&&(a=setTimeout(()=>{e.focus.el=l,e.focus.rec=e.cards.find(C=>C.el===l)||null},450))},{passive:!0}),addEventListener("touchmove",o=>{const s=o.touches[0];s&&(e.lamp.tpx=s.clientX,e.lamp.tpy=s.clientY,e.lamp.tt=u(),clearTimeout(a))},{passive:!0});const r=()=>{clearTimeout(a),e.focus.el=null,e.focus.rec=null};addEventListener("touchend",r,{passive:!0}),addEventListener("touchcancel",r,{passive:!0})}const yt=3e3,n=()=>{const a=e.moment;a.state==="run"&&(a.state="stop",a.stopAt=u(),a.from=Math.min(yt,u()-a.t0))};for(const a of["pointerdown","keydown","wheel","touchstart"])addEventListener(a,n,{passive:!0});const w=()=>{const a=e.moment;return a.state==="run"?Math.min(yt,u()-a.t0):a.state==="stop"?Math.min(yt,a.from+(yt-a.from)*Math.min(1,(u()-a.stopAt)/300)):a.state==="done"?yt:0},O=()=>{const a=e.moment;if(a.state!=="done"){a.state="done";try{sessionStorage.setItem(R,"1")}catch{}m.removeAttribute("data-hs-ink"),setTimeout(()=>{m.removeAttribute("data-hs-sweep"),m.removeAttribute("data-hs-gild")},900)}},Y=a=>a<=0?0:a>=1?1:a<.5?4*a*a*a:1-Math.pow(-2*a+2,3)/2,Xt=(a,r,o)=>[Math.max(0,Math.min(1,a/r)),Math.max(0,Math.min(1,(a-r)/o)),Math.max(0,Math.min(1,(a-r-o)/r)),Math.max(0,Math.min(1,(a-2*r-o)/o))],Ot=(a,r,o)=>a<=r?[10+r-a,10]:a<=r+o?[10,10+(a-r)]:a<=2*r+o?[10+(a-r-o),10+o]:[10+r,10+o-(a-2*r-o)];function zt(a,r,o){const s=e.scan&&e.scan.el;if(!s||!e.fw)return;const l=e.fw,C=e.fh,g=2*(l+C),T=Xt(a*g,l,C),U=Xt(Math.min(a,r)*g,l,C),q=T.map(v=>v.toFixed(3)).join()+"|"+U.map(v=>v.toFixed(3)).join()+"|"+(o?1:0);if(q!==e.frameKey){e.frameKey=q;for(let v=0;v<4;v++)s.style.setProperty("--p"+(v+1),T[v].toFixed(4)),s.style.setProperty("--g"+(v+1),U[v].toFixed(4));if(J.style.setProperty("--gd",Math.round(U[0]*l+150)+"px"),o&&a<1){const[v,pt]=Ot(a*g,l,C);s.style.setProperty("--pen-x",v.toFixed(1)+"px"),s.style.setProperty("--pen-y",pt.toFixed(1)+"px")}else s.style.removeProperty("--pen-x"),s.style.removeProperty("--pen-y")}}const st=a=>a?[a.x,a.y-(L(a.sc)-a.st0),a.w,a.h]:d;let ot=u(),ct=-1,rt=null;function Q(){const a=u();if(e.vals&&a-e.lastF<4)return e.vals;const r=Math.min(.1,(a-ot)/1e3);ot=a,e.lastF=a;const o=y(),s=o?18:(a-f)/1e3;e.scanAt==null&&I();const l=st(e.hero),C=e.scan?st(e.scan):l,g=e.moment;g.state==="wait"&&(o||window.__PMO_SIM__?(g.state="done",m.removeAttribute("data-hs-pre")):l[2]>1&&l[1]<innerHeight&&l[1]+l[3]>0&&(m.getAttribute("data-living-hero")==="gl"||a-f>2600)&&(g.state="run",g.t0=a,m.setAttribute("data-hs-ink",""),m.removeAttribute("data-hs-pre")));const T=w();(g.state==="run"||g.state==="stop")&&T>=yt&&O(),(g.state==="run"||g.state==="stop")&&!g.swept&&T>2150&&(g.swept=!0,m.setAttribute("data-hs-sweep","")),e.share+=(e.shareT-e.share)*(o?1:1-Math.exp(-r/1.3)),Math.abs(e.share-e.shareCss)>.004&&(e.shareCss=e.share,m.style.setProperty("--hs-rs",e.share.toFixed(3)),e.frameKey="");const U=g.state==="wait"?0:g.state==="done"?1:Y(Math.min(1,T/1200));zt(U,e.share,g.state==="run"||g.state==="stop");const q=g.state==="wait"?0:g.state==="done"?1:Y(Math.max(0,Math.min(1,(T-1200)/800))),v=e.lamp,pt=innerWidth,ht=innerHeight;let kt=pt*(.5+.44*Math.sin(s*.072)),$t=ht*(.42+.3*Math.sin(s*.101+1.1)),p=1-Math.exp(-r/1.1),_=.9;l[2]>1&&l[1]+l[3]>0&&l[1]<ht&&($t=l[1]+l[3]*(.5+.55*Math.sin(s*.113+.6))),!$&&a-v.moved<5e3&&(kt=v.tx,$t=v.ty,p=1-Math.exp(-r/.16),_=1),$&&(e.vel*=Math.exp(-r/.35),$t=ht*(.5-.35*e.vel)+ht*.2*Math.sin(s*.09),_=.7+.3*Math.min(1,Math.abs(e.vel)*2),a-v.tt<600&&(kt=v.tpx,$t=v.tpy,p=1-Math.exp(-r/.08),_=1)),o&&(kt=pt*.34,$t=ht*.3,p=1,_=.8),v.x+=(kt-v.x)*p,v.y+=($t-v.y)*p,v.w+=(_-v.w)*(o?1:1-Math.exp(-r/.4));const mt=[v.x,v.y,$?150:160,v.w];if(!$){(!rt||!rt.isConnected)&&(rt=t.querySelector("[data-sidebar]"));const ut=Math.round(v.y/6)*6;rt&&ut!==ct&&(ct=ut,rt.style.setProperty("--hs-ly",ut+"px"))}let tt=d;e.shp&&l[2]>1&&(tt=[l[0]+e.shp.dx,l[1]+e.shp.dy,e.shp.R,e.shp.mode]),e.dbg&&e.dbg.noSh&&(tt=d);const Mt=!$&&a-v.moved<5e3&&l[2]>1&&v.tx>l[0]-140&&v.tx<l[0]+l[2]+140&&v.ty>l[1]-140&&v.ty<l[1]+l[3]+140;Mt||e.idlePhi==null?e.idlePhi=e.phi:e.idlePhi+=r*M/24;let X;o?X=-Math.PI/4:$?X=e.scrollY*.007+s*.21:tt[2]>1?X=Mt?Math.atan2(v.y-tt[1],v.x-tt[0]):e.idlePhi:X=s*M/30;let Et=((X-e.phi)%M+M*1.5)%M-Math.PI;e.phi+=o?Et:Et*(1-Math.exp(-r/.22));let _t=0,ft=e.phi;if(g.state==="run"||g.state==="stop"){const ut=Math.max(0,Math.min(1,(T-2e3)/600));ut>0&&ut<1&&(_t=Math.sin(Math.PI*ut),ft+=Math.PI*Y(ut))}const bt=(a-e.wave.t0)/1e3,Wt=e.side[2]>1?e.side[0]+e.side[2]*.5:0,Ut=o||bt>1.2?[0,0,0,0]:[pt+120-Y(bt/1.2)*(pt+120-Wt),(e.wave.small?.55:1)*Math.sin(Math.PI*Math.min(1,bt/1.2)),e.wave.endY,0],xt=k,Bt=xt[0]*pt+xt[1]*ht,Lt=o?[xt[0],xt[1],Bt*.42,.55]:[xt[0],xt[1],-300+s*155%1400,$?.85:.75],ae=s%11/11,ce=o?[ht*.3,.5,0,0]:[-260+ae*1.25*(ht+520),Math.sin(Math.PI*Math.min(1,ae*1.25))*.9,0,0],Rt=e.focus,he=Rt.el&&!o?1:0;Rt.a+=(he-Rt.a)*(1-Math.exp(-r/.18)),e.vals={hero:l,sc:C,sh:tt,lamp:mt,wv:Ut,band:Lt,sun:ce,bur:[ft,1,_t,q],fc:Rt.rec?st(Rt.rec):d,fa:Rt.a};const Jt=Math.round(ft*180/Math.PI%360*10)/10;if(Math.abs(Jt-Ft)>.09){Ft=Jt;const ut=`rotate(${Jt}deg)`;G.style.transform=ut}return(g.state==="run"||g.state==="stop")&&!g.gilt&&T>1150&&(g.gilt=!0,m.setAttribute("data-hs-gild",""),m.removeAttribute("data-hs-ink")),e.vals}const lt=a=>()=>Q()[a],Vt=()=>{const a=m.getAttribute("data-living-hero");return a==="gl"||a==="still"||a==="paused"},Tt={u_lamp:lt("lamp"),u_wave:lt("wv"),u_band:lt("band"),u_sun:lt("sun")},jt={...Tt,u_side:()=>(Q(),e.side),u_navr:()=>e.navr,u_main:()=>e.main,u_hero:lt("hero"),u_skip:()=>[Vt()?1:0,0,0,0],u_fc:lt("fc"),u_fa:lt("fa")};for(let a=0;a<It;a++)jt["u_c"+a]=()=>(Q(),st(e.cards[a]));const Nt={...Tt,u_org:()=>{const a=Q().sc;return[a[0],a[1],a[2],a[3]]},u_sh:lt("sh"),u_bur:lt("bur"),u_leaf:()=>{const a=Q().sc;return[a[0],a[1],0,0]}};["u_pv","u_pc","u_ps","u_pt"].forEach((a,r)=>{Nt[a]=()=>(Q(),st(e.pads[r]))});try{window.__pmoHashiya={dbg:a=>{e.dbg=a},vals:()=>({...Q(),side:e.side,main:e.main,cards:e.cards.map(st),pads:e.pads.map(st),shp:e.shp,moment:e.moment.state,share:e.share,nScan:e.nScan,scanMs:Math.round(e.scanMs||0)})}}catch{}const wt=oe({where:"app",fragment:se($),uniforms:jt,still:18,fallback:"#EFE6D3",scale:$?.4:.42,budget:$?22e4:9e5});if(oe({where:"hero",fragment:le($),uniforms:Nt,still:18,scale:"device"}),D(50),setInterval(()=>{!t.hidden&&u()-e.lastF>1500&&Q()},1e3),e.onScan=()=>{if(!$||!wt)return;const a=e.side[2]>1;a!==e.drawer&&(e.drawer=a,a?wt.pause():wt.resume())},setInterval(()=>{if(t.hidden)return;const a=e.vals;if(a)for(const r of e.cards){const o=st(r),s=Math.max(o[0]-a.lamp[0],0,a.lamp[0]-o[0]-o[2]),l=Math.max(o[1]-a.lamp[1],0,a.lamp[1]-o[1]-o[3]),C=(o[0]+o[2]/2)*a.band[0]+(o[1]+o[3]/2)*a.band[1]-a.band[2],g=C-1400,T=(Math.exp(-C*C/(170*170))+Math.exp(-g*g/(170*170)))*a.band[3]*.8,U=Math.round(Math.min(1,Math.exp(-(s*s+l*l)/(200*200))*a.lamp[3]+T)*3)/3,q=`rgba(${Math.round(201+41*U)},${Math.round(154+59*U)},${Math.round(46+92*U)},${(.5+.45*U).toFixed(2)})`;r.edge!==q&&(r.edge=q,r.el.style.setProperty("--edge",q))}},500),!$){let a=0;const r=()=>{a=0;for(const g of t.querySelectorAll(".hs-bead"))(!g.__src||!g.__src.isConnected)&&g.remove();const o=t.querySelector(".recharts-area-curve, .recharts-line-curve"),s=o&&o.closest(".recharts-wrapper");if(!o||!s||!o.getAttribute("d"))return;let l=s.querySelector(":scope > .hs-bead");l||(l=t.createElement("i"),l.className="hs-bead",l.setAttribute("aria-hidden","true"),s.appendChild(l),l.__src=o,l.addEventListener("animationend",()=>l.classList.remove("hs-go")));const C=o.getAttribute("d");l.__d!==C&&(l.__d=C,l.style.offsetPath=`path("${C}")`)};new MutationObserver(()=>{a||(a=setTimeout(r,900))}).observe(t.body,{childList:!0,subtree:!0}),setInterval(()=>{if(t.hidden||y())return;const o=t.querySelector(".hs-bead");o&&!o.classList.contains("hs-go")&&o.classList.add("hs-go")},16e3)}}export{Pe as __hashiya,Te as default};
