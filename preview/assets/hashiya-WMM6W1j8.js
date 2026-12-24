import{c as Se,f as Zt}from"./kit2-CGa-B6_l.js";import{a as Re,b as Pe,e as Be,l as we,G as Te}from"./living-rDmKhUQK.js";const Vt=12,ee=172;let V=null;const I="cubic-bezier(.45,0,.2,1)",Fe=Te+`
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
`,Le=Array.from({length:Vt},(d,t)=>`CARD(u_c${t})`).join(" "),Ae=d=>(d?`#define PHONE 1
`:"")+Fe+`
uniform vec4 u_side; uniform vec4 u_navr; uniform vec4 u_main; uniform vec4 u_hero; uniform vec4 u_skip;
uniform vec4 u_fc;     // the card held on a phone (long-press) or under a fine pointer: css rect; u_fa its strength
uniform float u_fa;
${Array.from({length:Vt},(t,h)=>`uniform vec4 u_c${h};`).join("")}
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
  ${Le}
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
}`,Me=d=>(d?`#define PHONE 1
`:"")+Fe+`
uniform vec4 u_org;    // canvas origin in viewport css px
uniform vec4 u_sh;     // shamsa centre x, y (css), radius, mode (1 full, 2 quarter)
uniform vec4 u_bur;    // burnish angle, burnish gain, sweep, gild (0..1, the moment's fill)
uniform vec4 u_pv; uniform vec4 u_pc; uniform vec4 u_ps; uniform vec4 u_pt;
uniform vec4 u_leaf;   // the flake tile's origin (viewport css px)
const float TAU = 6.2831853;
${je()}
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
    col = mix(col, vec3(1., .905, .66), .62 * exp(-max(rr - .85, 0.) / .22) * (.35 + .65 * pow(face, 2.)) * u_bur.w * m * step(.84, rr));
    // a slow breath of warm light round the gold (one breath in 7 s)
    float br = .5 + .5 * sin(u_time * 6.2832 / 7. + 1.2);
    float bg = 1.;
#ifdef PHONE
    bg = 1.7;
#endif
    col = mix(col, vec3(1., .93, .74), min(.8, .6 * bg * (.5 + .5 * br) * exp(-pow(max(rr - .82, 0.) / (.27 + .09 * br), 1.5)) * step(.8, rr) * u_bur.w * (.55 + .45 * m)));
    // the burnish streak continues as light on the page, on both sides of the medallion
    float al = abs(dot(w2 / max(rr, 1e-3), vec2(-l2.y, l2.x)));
    col += vec3(.06, .045, .012) * exp(-al * al / .006) * exp(-max(rr - .9, 0.) / .9) * step(.86, rr) * u_bur.w * m;
  }
  // a breath of clear page under the figures (soft-edged, never a visible plate)
  col = mix(col, vec3(.984, .965, .922), .42 * (1. - m));
  if (u_wave.y > .001) col += vec3(.035, .026, .009) * exp(-pow((q.x - u_wave.x) / 150., 2.)) * u_wave.y * m;
  gl_FragColor = vec4(clamp(col, 0., 1.) + dither(), 1.);
}`,k=d=>(Math.round(d*100)/100).toString(),ht=(d,t)=>[d*Math.cos(t),d*Math.sin(t)],At=(d,t)=>{const[h,_]=ht(d,t);return k(h)+" "+k(_)},ct=Math.PI*2,me=d=>`M${k(d)} 0A${k(d)} ${k(d)} 0 1 1 ${k(-d)} 0A${k(d)} ${k(d)} 0 1 1 ${k(d)} 0Z`,zt=(d,t)=>me(t)+me(d);function ae(d,t,h,_=1){const S=[],c=[];for(let g=0;g<=18;g++){const u=g/18,$=d+(t-d)*u,M=h*_*Math.pow(Math.max(Math.sin(Math.PI*u),0),.85)*(1-.2*u);S.push(At($,-M)),c.push(At($,M))}return"M"+S.join("L")+"L"+c.reverse().join("L")+"Z"}function De(d,t,h,_=1){const S=[];for(let c=0;c<=18;c++){const g=c/18,u=d+(t-d)*g;S.push(At(u,-h*_*Math.pow(Math.max(Math.sin(Math.PI*g),0),.85)*(1-.2*g)))}return"M"+S.join("L")+"Z"}function qe(d,t,h){return`M${At(d,-h)}L${At(t,0)}L${At(d,h)}Z`}function ke(d){const t=[];for(let h=0;h<16;h++)t.push(At(h%2?d/Math.cos(Math.PI/8):d*Math.SQRT2,h*ct/16+Math.PI/4));return"M"+t.join("L")+"Z"}function Qt(d,t,h,_,v){const S=Math.max(4,Math.ceil((h-t)/(ct/360))),c=[];for(let g=0;g<=S;g++){const u=t+(h-t)*g/S;c.push(At(_+d*v*Math.sin(8*u),u))}return"M"+c.join("L")}function Ie(){let u="";for(let l=0;l<32;l++)u+=`<path transform="rotate(${k(l*360/32)})" d="${qe(84,l%2?93:100,l%2?.028:.036)}"/>`;const $=ae(50+.6,80-.4,ct/16*.44),M=ae(50+4.2,80-3.4,ct/16*.44,.56),F=De(50+.6,80-.4,ct/16*.44);let f="",R="",A="",G="",a="";for(let l=0;l<16;l++){const P=k(l*360/16);f+=`<use href="#hsP" transform="rotate(${P})"/>`,R+=`<use href="#hsPi" transform="rotate(${P})"/>`,a+=`<use href="#hsPh" transform="rotate(${P})"/>`,A+=`<use href="#hsPv" transform="rotate(${P})"/>`;const D=(l+.5)*ct/16;G+=`<circle cx="${k(ht(76.4,D)[0])}" cy="${k(ht(76.4,D)[1])}" r="1.5"/><circle cx="${k(ht(71.2,D)[0])}" cy="${k(ht(71.2,D)[1])}" r=".95"/>`}let W="";for(let l=0;l<64;l++){const[P,D]=ht(82.5,l*ct/64);W+=`<circle cx="${k(P)}" cy="${k(D)}" r="1.05"/>`}let z="";for(let l=0;l<8;l++){const[P,D]=ht(9.6,l*ct/8+ct/16);z+=`<circle cx="${k(P)}" cy="${k(D)}" r=".9"/>`}const X=(35+46.5)/2,J=(46.5-35)*.3,b=Qt(1,0,ct,X,J)+"Z",K=Qt(-1,0,ct,X,J)+"Z";let rt="",L="";for(let l=0;l<16;l++){const P=l*Math.PI/8,D=.2;l%2?L+=Qt(-1,P-D,P+D,X,J):rt+=Qt(1,P-D,P+D,X,J)}const Q=ke(18.5),bt=ke(15.2),mt=`<path d="${zt(80,85)}" fill-rule="evenodd"/><use href="#hsCrown"/><path d="${zt(46.5,50)}" fill-rule="evenodd"/><path d="${zt(32,35)}" fill-rule="evenodd"/><g fill="none" stroke-width="2.3" stroke-linejoin="round"><path d="${b}"/><path d="${K}"/></g><path d="${me(32)}"/>`,Rt=l=>`<defs>
<path id="hsP" d="${$}"/><path id="hsPi" d="${M}"/><path id="hsPh" d="${F}"/><path id="hsPv" d="M${k(53)} 0L${k(80-4.5)} 0"/><g id="hsCrown">${f}</g>
<linearGradient id="${l}H" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A3005" stop-opacity=".34"/><stop offset=".55" stop-color="#4A3005" stop-opacity=".16"/><stop offset="1" stop-color="#4A3005" stop-opacity=".06"/></linearGradient>
<radialGradient id="${l}L" cx="-.18" cy="-.24" r="1.15" gradientUnits="objectBoundingBox" fx="-.1" fy="-.1"><stop offset="0" stop-color="#3550B4"/><stop offset=".45" stop-color="#1C2C80"/><stop offset="1" stop-color="#0C154A"/></radialGradient>
<radialGradient id="${l}Lg" cx="0" cy="0" r="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2B44A6"/><stop offset=".55" stop-color="#1A2A7C"/><stop offset=".93" stop-color="#101A58"/><stop offset="1" stop-color="#0A1244"/></radialGradient>
<linearGradient id="${l}G" x1="-70" y1="-85" x2="70" y2="85" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".28" stop-color="#E4BD5C"/><stop offset=".55" stop-color="#C08F2E"/><stop offset=".8" stop-color="#9A6D1C"/><stop offset="1" stop-color="#C69A3C"/></linearGradient>
<linearGradient id="${l}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".22" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".74" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient>
<radialGradient id="${l}B" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".35" stop-color="#EFCB72"/><stop offset=".8" stop-color="#B58424"/><stop offset="1" stop-color="#7E5812"/></radialGradient>
<pattern id="${l}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern>
<linearGradient id="${l}K" x1="-60" y1="-75" x2="60" y2="75" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset=".42" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".6" stop-color="#3A2600" stop-opacity="0"/><stop offset="1" stop-color="#3A2600" stop-opacity=".3"/></linearGradient>
<mask id="${l}M" maskUnits="userSpaceOnUse" x="-104" y="-104" width="208" height="208"><g fill="#fff" stroke="#fff">${mt}</g></mask>
</defs>`,U=l=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true">${Rt(l)}
<g fill="url(#${l}Lg)" stroke="#C99A2E" stroke-width=".35" stroke-linejoin="round">${u}</g>
<circle r="85" fill="url(#${l}Lg)"/>
<circle r="${85+.3}" fill="none" stroke="#7C5A15" stroke-width=".6"/>
<path d="${zt(80,85)}" fill-rule="evenodd" fill="url(#${l}G)"/>
<g fill="none" stroke-width=".45"><circle r="${80+.55}" stroke="#6E4E12"/><circle r="${85-.55}" stroke="#6E4E12"/><circle r="${85-1.1}" stroke="#FFF2C6" stroke-opacity=".6"/></g>
<g fill="#F7DE98" stroke="#6E4E12" stroke-width=".3">${W}</g>
<g fill="url(#${l}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${f}</g>
<g fill="url(#${l}H)">${a}</g>
<g fill="none" stroke-linecap="round"><g stroke="#6E4E12" stroke-width=".5" stroke-opacity=".7">${A}</g><g stroke="#FFF4CC" stroke-width=".32" stroke-opacity=".8" transform="rotate(.6)">${A}</g></g>
<g fill="none" stroke="#7A5612" stroke-width=".42" stroke-opacity=".8">${R}</g>
<g fill="none" stroke="#FFF4CC" stroke-width=".38" stroke-opacity=".75" transform="translate(-.35 -.35)">${R}</g>
<g fill="#E9C56A" stroke="#6E4E12" stroke-width=".3">${G}</g>
<path d="${zt(46.5,50)}" fill-rule="evenodd" fill="url(#${l}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="${(46.5+50)/2}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
 <path d="${K}" stroke="#0E1850" stroke-width="3.6"/><path d="${K}" stroke="url(#${l}G)" stroke-width="2.1"/><path d="${K}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${b}" stroke="#0E1850" stroke-width="3.6"/><path d="${b}" stroke="url(#${l}G)" stroke-width="2.1"/><path d="${b}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
 <path d="${L}" stroke="#0E1850" stroke-width="3.6"/><path d="${L}" stroke="url(#${l}G)" stroke-width="2.1"/><path d="${L}" stroke="#FFF2C6" stroke-width=".4" stroke-opacity=".7"/>
</g>
<path d="${zt(32,35)}" fill-rule="evenodd" fill="url(#${l}G)" stroke="#6E4E12" stroke-width=".4"/>
<circle r="32" fill="#B98A2C"/><circle r="32" fill="url(#${l}D)"/>
<path d="${Q}" fill="url(#${l}G)" stroke="#5E420C" stroke-width=".7" stroke-linejoin="round"/>
<path d="${bt}" fill="none" stroke="#FFF2C6" stroke-width=".45" stroke-opacity=".8" stroke-linejoin="round"/>
<circle r="11.6" fill="url(#${l}Lg)" stroke="#6E4E12" stroke-width=".5"/>
<g fill="#F2D58A">${z}</g>
<circle r="7.2" fill="url(#${l}B)" stroke="#6E4E12" stroke-width=".45"/>
<rect x="-104" y="-104" width="208" height="208" fill="url(#${l}K)" mask="url(#${l}M)"/>
</svg>`,xt=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208"><defs><path id="hsP" d="${$}"/><g id="hsCrown">${f}</g></defs><g fill="#fff" stroke="#fff">${mt}</g></svg>`,nt=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${$}"/><path id="hsPi" d="${M}"/></defs><g fill="none" stroke="#5A4520" stroke-opacity=".62" stroke-width=".55" stroke-linejoin="round">${u}<circle r="85"/><circle r="80"/>${f}${R}<circle r="50"/><circle r="${46.5}"/><path d="${b}"/><path d="${K}"/><circle r="35"/><circle r="32"/><path d="${Q}"/><circle r="11.6"/><circle r="7.2"/></g></svg>`,Lt=l=>{let P="",D="";for(let st=l;st<16;st+=2){const tt=k(st*360/16);P+=`<use href="#hsP" transform="rotate(${tt})"/>`,D+=`<use href="#hsPi" transform="rotate(${tt})"/>`}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208" aria-hidden="true"><defs><path id="hsP" d="${$}"/><path id="hsPi" d="${M}"/><radialGradient id="hsLit${l}" cx="0" cy="0" r="80" gradientUnits="userSpaceOnUse"><stop offset=".62" stop-color="#FFF8DE" stop-opacity="0"/><stop offset=".78" stop-color="#FFF7D8" stop-opacity=".78"/><stop offset=".9" stop-color="#FFF3C6" stop-opacity=".5"/><stop offset="1" stop-color="#FFEDB4" stop-opacity=".12"/></radialGradient></defs><g fill="url(#hsLit${l})">${P}</g><g fill="none" stroke="#FFFCEC" stroke-width=".55" stroke-opacity=".9">${D}</g></svg>`};return{art:U,mask:xt,ink:nt,lit0:Lt(0),lit1:Lt(1)}}function ze(){let d="",t="",h="";for(let _=0;_<64;_++){const v=_%4,S=v===0?275:v===2?205:155,c=_*ct/64,[g,u]=ht(106,c),[$,M]=ht(S,c),F=`<line x1="${k(g)}" y1="${k(u)}" x2="${k($)}" y2="${k(M)}"/>`;if(v%2===0?d+=F:t+=F,v===0){const[f,R]=ht(S+4,c);h+=`<circle cx="${k(f)}" cy="${k(R)}" r="1.5"/>`}}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-290 -290 580 580" aria-hidden="true"><defs><radialGradient id="hsTf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(200 120)"><stop offset="0" stop-color="#fff"/><stop offset=".52" stop-color="#fff"/><stop offset=".76" stop-color="#8c8c8c"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="hsTm" maskUnits="userSpaceOnUse" x="-290" y="-290" width="580" height="580"><rect x="-290" y="-290" width="580" height="580" fill="url(#hsTf)"/></mask></defs><g mask="url(#hsTm)"><g stroke-linecap="round" vector-effect="non-scaling-stroke"><g stroke="#B88A26" stroke-width=".9" stroke-opacity=".75">${d}</g><g stroke="#2A3A8E" stroke-width=".7" stroke-opacity=".5">${t}</g></g><g fill="#C99A2E">${h}</g></g></svg>`}function ce(d){const t=F=>{const f=(F/(Math.PI/6)%1+1)%1;return 80+13*Math.pow(Math.sin(Math.PI*f),.7)},h=[];for(let F=0;F<=90;F++){const f=Math.PI/2*F/90;let R=t(f);const A=Math.abs(f-Math.PI/4);A<.07&&(R+=13*(1-A/.07)),h.push(At(R,f))}const v="M0 0L"+h.join("L")+"Z",S=ae(36,72,.2),c=ae(40,68.5,.2,.55);let g="",u="",$="";for(const F of[15,45,75])g+=`<path transform="rotate(${F})" d="${S}"/>`,u+=`<path transform="rotate(${F})" d="${c}"/>`;for(const F of[30,60]){const[f,R]=ht(66,F*Math.PI/180);$+=`<circle cx="${k(f)}" cy="${k(R)}" r="1.9"/>`;const[A,G]=ht(57,F*Math.PI/180);$+=`<circle cx="${k(A)}" cy="${k(G)}" r="1.1"/>`}let M="";for(let F=1;F<12;F++){const[f,R]=ht(30.5,F*Math.PI/24);M+=`<circle cx="${k(f)}" cy="${k(R)}" r=".95"/>`}return d==="lit"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><g stroke-linejoin="round"><path d="${v}" fill="none" stroke="#FFF6D6" stroke-width="2" stroke-opacity=".95"/><g fill="#FFF7DC" fill-opacity=".62">${g}</g><g fill="none" stroke="#FFFDF2" stroke-width=".6">${u}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="#FFF4CE" fill-opacity=".5"/></g></svg>`:d==="mask"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110"><g fill="#fff" stroke="#fff" stroke-linejoin="round"><path d="${v}" fill="none" stroke-width="2.6"/><g stroke-width=".5">${g}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" stroke="none"/></g></svg>`:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" aria-hidden="true"><defs><radialGradient id="${d}L" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2E48AC"/><stop offset=".6" stop-color="#1A2A7C"/><stop offset="1" stop-color="#0E1752"/></radialGradient><linearGradient id="${d}G" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FBE6A2"/><stop offset=".35" stop-color="#DDB052"/><stop offset=".7" stop-color="#A9781F"/><stop offset="1" stop-color="#D7AE52"/></linearGradient><linearGradient id="${d}P" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C6216"/><stop offset=".25" stop-color="#D3A647"/><stop offset=".5" stop-color="#FCEBB4"/><stop offset=".76" stop-color="#DDB052"/><stop offset="1" stop-color="#94681A"/></linearGradient><pattern id="${d}D" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(22.5)"><circle cx="1.8" cy="1.8" r=".78" fill="#6E4C10"/><circle cx="1.55" cy="1.5" r=".34" fill="#FFF1C2" opacity=".75"/></pattern></defs><path d="${v}" fill="url(#${d}L)"/><path d="${v}" fill="none" stroke="#5E420C" stroke-width="3.4" stroke-linejoin="round"/><path d="${v}" fill="none" stroke="url(#${d}G)" stroke-width="2.2" stroke-linejoin="round"/><path d="${v}" fill="none" stroke="#FFF2C6" stroke-width=".35" stroke-opacity=".7" stroke-linejoin="round" transform="translate(-.3 -.3)"/><g fill="url(#${d}P)" stroke="#6E4E12" stroke-width=".5" stroke-linejoin="round">${g}</g><g fill="none" stroke="#FFF4CC" stroke-width=".4" stroke-opacity=".75">${u}</g><g fill="#F2D58A" stroke="#6E4E12" stroke-width=".3">${$}</g><path d="M0 0L33 0A33 33 0 0 1 0 33Z" fill="url(#${d}G)" stroke="#6E4E12" stroke-width=".45"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="#B98A2C"/><path d="M0 0L28 0A28 28 0 0 1 0 28Z" fill="url(#${d}D)"/><g fill="#F7DE98" stroke="#6E4E12" stroke-width=".25">${M}</g><path d="M0 0L13 0A13 13 0 0 1 0 13Z" fill="url(#${d}L)" stroke="#6E4E12" stroke-width=".45"/><path d="M0 0L7 0A7 7 0 0 1 0 7Z" fill="url(#${d}G)" stroke="#6E4E12" stroke-width=".4"/></svg>`}function ge(d,t,h,_,v){let S=d>>>0;const c=()=>(S=S*1664525+1013904223>>>0,S/4294967296),g=[];for(let u=0;u<h;u++){const $=c()*t,M=c()*t,F=_+(v-_)*Math.pow(c(),1.8),f=c()*6.28,R=c()*6.28,A=c()*360,G=c(),a=F>1.6?7:5,W=Math.sqrt(1+.9*(f/6.28%1)),z=[];for(let L=0;L<a;L++){const Q=(L+.2+.6*c())/a*ct,bt=F*(.6+.4*c())*(1+.1*Math.sin(2*Q+R));z.push([bt*Math.cos(Q)*W,bt*Math.sin(Q)/W])}const X=z.map(([L,Q])=>k(L)+" "+k(Q)),J=Math.floor(a/2),b=F*.12*Math.cos(R),K=F*.12*Math.sin(R),rt="M"+z.slice(0,J+1).map(([L,Q])=>k(L)+" "+k(Q)).join("L")+"L"+k(b)+" "+k(K)+"Z";g.push({i:u,cx:$,cy:M,r:F,rot:A,tone:G,d:"M"+X.join("L")+"Z",facet:rt})}return g}function he(d,t,h,_,v,S,c=1){let g="",u="";for(const{i:$,cx:M,cy:F,r:f,rot:R,tone:A,d:G,facet:a}of ge(d,t,h,_,v))for(const W of[0,-t,t])for(const z of[0,-t,t]){if(M+W<-f*2||M+W>t+f*2||F+z<-f*2||F+z>t+f*2)continue;const X=`translate(${k(M+W)} ${k(F+z)}) rotate(${k(R)})`;if(S===!0){u+=`<path transform="${X}" d="${G}" fill="#fff"/>`;continue}W===0&&z===0&&(g+=`<linearGradient id="g${d}_${$}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${A>.5?"#F4DC97":"#E6C474"}"/><stop offset=".48" stop-color="${A>.5?"#E2BC62":"#CFA24A"}"/><stop offset=".52" stop-color="#B98B2E"/><stop offset="1" stop-color="${A>.3?"#D8B25A":"#A9802A"}"/></linearGradient>`),u+=`<g transform="${X}"><path d="${G}" fill="url(#g${d}_${$})"${f>1.6?' stroke="#8A6518" stroke-opacity=".55" stroke-width=".3" stroke-linejoin="round"':""}/>`+(f>1.2?`<path d="${a}" fill="${A>.5?"#FFF4CF":"#5A3D08"}" fill-opacity="${A>.5?".42":".2"}"/>`:"")+"</g>"}return S==="parts"?[g,u]:`<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}">${g?"<defs>"+g+"</defs>":""}<g opacity="${c}">${u}</g></svg>`}const fe=[7,331,34,1.3,3.9];function je(){const[d,t,h,_,v]=fe,S=c=>`GL(${c.cx.toFixed(2)}, ${c.cy.toFixed(2)}, ${c.r.toFixed(2)}, ${(c.rot*Math.PI/180).toFixed(3)})`;return`
#define GL(X, Y, R, O) { vec2 d = p - vec2(X, Y); d -= ${t}. * floor(d / ${t}. + .5); float L = length(d); if (L < R * 9.) { vec2 c = q - d, od = vec2(cos(O), sin(O)); vec2 ld = u_lamp.xy - c; float dl = length(ld); float g = pow(max(0., dot(ld / max(dl, 1.), od)), 6.) * exp(-(dl * dl) / (u_lamp.z * u_lamp.z)) * u_lamp.w * 1.3; float bd = dot(c, u_band.xy) - u_band.z, bd2 = bd - 1400.; g += (exp(-bd * bd / 9000.) + exp(-bd2 * bd2 / 9000.)) * u_band.w * (.25 + .75 * pow(abs(dot(od, vec2(.8, .6))), 4.)); if (u_wave.y > .001) g += exp(-pow((c.x - u_wave.x) / 70., 2.)) * u_wave.y * .6; g = clamp(g, 0., 1.4); col += vec3(1., .84, .46) * g * .42 * exp(-pow(max(L - R * .8, 0.) / (R * 1.5), 2.)); float sp = smoothstep(.55, 1.2, g) * step(2.6, R); if (sp > .001) col += vec3(1., .93, .74) * sp * .75 * (exp(-abs(d.y) * 1.3) * exp(-abs(d.x) / (R * 1.7)) + exp(-abs(d.x) * 1.3) * exp(-abs(d.y) / (R * 1.7))); } }
vec3 leafLight(vec2 q, vec3 col){
  // most of the page is far from every light: skip the flakes there (cheap on any GPU)
  vec2 lq = q - u_lamp.xy; float bq = dot(q, u_band.xy) - u_band.z, bq2 = bq - 1400.;
  float near = max(exp(-dot(lq, lq) / (u_lamp.z * u_lamp.z * 4.)) * u_lamp.w, (exp(-bq * bq / 40000.) + exp(-bq2 * bq2 / 40000.)) * u_band.w);
  if (near < .02 && u_wave.y < .001) return col;
  vec2 p = q - u_leaf.xy;
  ${ge(d,t,h,_,v).map(S).join(`
  `)}
  return col;
}
`}const Ue={APP:Ae,HERO:Me,N_CARDS:Vt};let te=null;function He(){if(te)return te;const d="hashiya",t=`html[data-theme="${d}"]`,h="#F4ECDC",_="#FBF6EB",v="#FFFBF2",S="#F3EBDA",c="#17256A",g="#24318F",u="#2E3FAE",$="#C99A2E",M="#A27A1E",F="#7C5A15",f="#F2D58A",R="#B23A26",A="#161B33",G="#34385A",a="#55536A",W="#5E5B70",z="#F1E9D6",X="#DACFB3",J=n=>`rgba(22,27,51,${n})`,b=n=>`rgba(201,154,46,${n})`,K=n=>`rgba(244,236,220,${n})`,rt="'Markazi Text', Georgia, serif",L="'Alegreya Sans', 'Inter Tight', system-ui, sans-serif",Q="'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace",bt=`${t}[data-living-app]:not([data-living-app="off"]):not([data-living-app="lost"])`,mt=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div, ${t} [data-kpi]:not(.ds-kcard) > div`,Rt=(n,m)=>n.split(", ").map(O=>O+m).join(", "),U=["su_requested","carry_forward","total_capex"].map(n=>`${t} [data-kpi="${n}"] > div`).join(", "),xt=`${t} [data-hs-phdr]`,nt=`0 0 0 1px var(--edge, ${b(.5)}), 0 1px 0 rgba(255,255,255,.7), 0 2px 3px rgba(80,60,20,.08), 0 12px 24px -16px rgba(80,60,20,.30)`,Lt=`0 0 0 1px var(--edge, ${b(.75)}), 0 0 0 2px ${v}, 0 0 0 3px ${g}, 0 2px 3px rgba(80,60,20,.08), 0 14px 26px -16px rgba(80,60,20,.34)`,l=n=>Math.round(n*10)/10,P=(n,m,O)=>{let Wt="M7 0",Gt="",Pt="";for(let lt=0;lt<=210;lt+=3)Wt+=`L${l(7+1.9*Math.sin(lt/210*Math.PI*4))} ${lt}`;for(let lt=0;lt<7;lt++){const Y=12+lt*30,ut=7+1.9*Math.sin(Y/210*Math.PI*4),$t=lt%2?1:-1,ne=ut+$t*4.4,Xt=Y-6.2;Gt+=`<path d='M${l(ut)} ${Y}Q${l(ut+$t*1.1)} ${l(Y-6.4)} ${l(ne)} ${l(Xt)}Q${l(ut+$t*4)} ${l(Y-1)} ${l(ut)} ${Y}Z'/>`;let Ot="";const Mt=ut-$t*.6,ie=Y+8;for(let Dt=0;Dt<=14;Dt++){const Nt=Dt*.42,Bt=3*Math.exp(-.15*Nt),Jt=Mt-$t*(Bt*Math.cos(Nt)-3)*-1,se=ie-Bt*Math.sin(Nt);Ot+=`${Dt?"L":"M"}${l(Jt)} ${l(se)}`}Pt+=`<path d='${Ot}'/>`}return`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='210' viewBox='0 0 14 210'><g opacity='${O}'><path d='${Wt}' fill='none' stroke='${n}' stroke-width='.9'/><g fill='none' stroke='${n}' stroke-width='.7' stroke-linecap='round'>${Pt}</g><g fill='${m}'>${Gt}</g></g></svg>`)}")`},D=P($,$,.85),st=P(f,"#FFE9A8",1),tt=`linear-gradient(90deg, ${M}, ${f} 18%, ${$} 34%, #E7C46C 52%, ${M} 66%, ${f} 82%, ${$})`,yt=tt.replace("90deg","180deg"),vt=(n,m,O,pt)=>[`linear-gradient(${n}, ${n}) right ${m}px top ${m}px / calc(var(--${pt}1, 1) * (100% - ${2*m}px)) ${O}px no-repeat`,`linear-gradient(${n}, ${n}) left ${m}px top ${m}px / ${O}px calc(var(--${pt}2, 1) * (100% - ${2*m}px)) no-repeat`,`linear-gradient(${n}, ${n}) left ${m}px bottom ${m}px / calc(var(--${pt}3, 1) * (100% - ${2*m}px)) ${O}px no-repeat`,`linear-gradient(${n}, ${n}) right ${m}px bottom ${m}px / ${O}px calc(var(--${pt}4, 1) * (100% - ${2*m}px)) no-repeat`].join(", "),oe=(n,m)=>[`${tt} right ${n}px top ${n}px / calc(var(--g1, 0) * (100% - ${2*n}px)) ${m}px no-repeat`,`${yt} left ${n}px top ${n}px / ${m}px calc(var(--g2, 0) * (100% - ${2*n}px)) no-repeat`,`${tt} left ${n}px bottom ${n}px / calc(var(--g3, 0) * (100% - ${2*n}px)) ${m}px no-repeat`,`${yt} right ${n}px bottom ${n}px / ${m}px calc(var(--g4, 0) * (100% - ${2*n}px)) no-repeat`].join(", "),jt=(n,m)=>[`${tt} left ${n}px top ${n}px / calc(100% - ${2*n}px) ${m}px no-repeat`,`${yt} left ${n}px top ${n}px / ${m}px calc(100% - ${2*n}px) no-repeat`,`${tt} left ${n}px bottom ${n}px / calc(100% - ${2*n}px) ${m}px no-repeat`,`${yt} right ${n}px top ${n}px / ${m}px calc(100% - ${2*n}px) no-repeat`].join(", "),Yt="radial-gradient(9px circle at var(--pen-x, -40px) var(--pen-y, -40px), rgba(255,246,214,.98), rgba(242,213,138,.55) 45%, transparent 70%), "+oe(10,3)+", "+vt("rgba(201,154,46,.24)",10,3,"p")+", "+vt(J(.38),11,1,"p")+", "+vt("rgba(23,37,106,.78)",6,1,"p")+", "+vt("rgba(178,58,38,.78)",15,1,"p");if(!V){const n=Ie(),m=ze(),O=pt=>`url("data:image/svg+xml,${encodeURIComponent(pt)}")`;V={corner:O(ce("hsPg").replace('viewBox="0 0 110 110"','viewBox="0 0 110 110"').replace(/<svg ([^>]*)>/,'<svg $1><g transform="translate(110 0) scale(-1 1)">').replace("</svg>","</g></svg>")),art:n.art("hsA"),ink:n.ink,lit0:n.lit0,lit1:n.lit1,tarsi:m,mask:O(n.mask),leafA:he(...fe,"parts"),leafB:he(19,211,26,.55,1.15,"parts"),pyrite:O(he(11,263,30,.55,1.45,!1,.82)),crn:["tl","tr","bl","br"].map(pt=>`<div class="${pt}">${ce("hsK"+pt)}<em>${ce("lit")}</em></div>`).join("")+'<p class="hs-spk"></p>'}}const re=(n,m,O)=>`conic-gradient(from 0deg, rgba(70,44,0,${O}) 0deg 2deg, transparent 40deg, rgba(255,228,150,.10) 58deg, rgba(255,236,176,${m}) 78deg, rgba(255,246,214,${n}) 88deg 92deg, rgba(255,236,176,${m}) 102deg, rgba(255,228,150,.10) 122deg, transparent 140deg, rgba(70,44,0,${O}) 178deg 182deg, transparent 220deg, rgba(255,228,150,.10) 238deg, rgba(255,236,176,${m}) 258deg, rgba(255,248,222,${n}) 268deg 272deg, rgba(255,236,176,${m}) 282deg, rgba(255,228,150,.10) 302deg, transparent 320deg, rgba(70,44,0,${O}) 358deg 360deg)`;return te={key:d,name:"Imperial",mode:"light",group:"2.0",blurb:"A cream manuscript in lapis and gold leaf. Every project is on the page.",swatch:{side:c,page:h,hero:"#F6EEDD",accent:$,line:g},fonts:[Zt("Markazi Text","v2/hashiya-markazi.woff2","400 700"),Zt("Alegreya Sans","v2/hashiya-alegreyasans-500.woff2","500;size-adjust:104.5%"),Zt("Alegreya Sans","v2/hashiya-alegreyasans-700.woff2","700;size-adjust:104.5%"),Zt("Inter Tight","v2/inter-tight.woff2","100 900"),Zt("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:L,body:L,mono:Q},type:{display:{fontFamily:rt,fontWeight:600,letterSpacing:"0"},h1:{fontFamily:rt,fontSize:24,fontWeight:600,letterSpacing:"0"},h2:{fontFamily:rt,fontSize:19,fontWeight:600,lineHeight:1.15,letterSpacing:"0"},metricXL:{fontFamily:rt,fontSize:34,fontWeight:600,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},metric:{fontFamily:rt,fontSize:27,fontWeight:600,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},metricSm:{fontFamily:L,fontWeight:700,letterSpacing:"0",fontFeatureSettings:"'lnum' 1, 'tnum' 1"},label:{fontFamily:L,fontWeight:700,fontSize:10.5,letterSpacing:"0.08em"},mono:{fontFamily:Q,fontWeight:500,fontVariantNumeric:"tabular-nums",letterSpacing:"0"}},r:{sm:3,md:4,lg:5,xl:6},brand:{blue:g,blueBright:u,gold:$,goldDeep:M,goldText:F,blueText:g},data:{positive:"#2B7550",info:"#1F4C9F",warning:"#9C6511",danger:R,neutral:"#625E70",violet:"#8E3F80",cyan:"#2C97A0"},dataText:{positive:"#1C5A36",info:"#1F4C9F",warning:"#83540C",danger:"#9E3220",neutral:a,violet:"#7A2F6C",cyan:"#13616B"},tokens:{page:h,pageAlt:h,surface:_,surfaceRaised:v,surfaceHi:S,surfaceFloat:v,surfaceOver:v,glass:v,sidebar:c,sidebarFg:z,sidebarFgSoft:X,sidebarFgOn:"#FFFFFF",sidebarName:z,sidebarBorder:b(.35),sidebarHover:"rgba(242,213,138,.10)",sidebarLogoFilter:"brightness(0) invert(.88) sepia(.9) saturate(2.6) hue-rotate(-4deg)",header:K(.95),border:J(.1),borderStrong:J(.18),borderAccent:b(.5),text:A,textSoft:G,muted:a,dim:W,onAccent:"#FFFFFF",inputBg:v,inputBorder:J(.16),inputFocus:g,rowAlt:"transparent",rowHover:b(.08),rowActive:"rgba(36,49,143,.08)",shadowSm:`0 0 0 1px ${b(.45)}, 0 6px 14px -12px rgba(80,60,20,.35)`,shadow:nt,shadowLg:`0 0 0 1px ${b(.6)}, 0 24px 44px -24px rgba(80,60,20,.45)`,glowSoft:n=>`0 0 0 1px ${n}99, 0 12px 24px -16px rgba(80,60,20,.4)`,glowRingHover:n=>`0 0 0 1.5px ${n}, 0 0 0 4px ${n}1F, 0 14px 28px -18px rgba(80,60,20,.45)`,wash:"16",washStrong:"26",badge:"1F",ring:"55",glow:"30",goldText:F,cursorLight:"transparent",cursorLightHero:"transparent",ambient:"none",hero:"rgba(251,246,235,0.66)",heroBorder:"transparent",heroFg:A,heroFgSoft:G,heroFgMuted:a,heroFgDim:W,heroDivider:b(.45),heroAccent:g,heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:g,blueBright:u,gold:$},css:Se(d,{tip:v,navActive:tt,navShadow:`inset 0 0 0 1px ${f}, 0 2px 8px -2px rgba(0,0,0,.45)`,navOn:A,rail:R,railGlow:"none",railExtra:"border-radius: 0 !important;",tile:"transparent",icon:A,hoverIcon:f,hoverTile:"transparent",tabOn:f,tabArt:""})+Pe(d,{see:{shell:"transparent",page:K(.32)},tilt:!1,magnet:!0})+Be(d,{rise:6,ms:700,step:45,ease:I})+`
/* the app writes the pointer's place on the root at every move; nothing in this look reads it further down, so the values
   do not inherit: a move no longer re-styles the whole page */
${["px","py","pvx","pvy","pspeed","idle","dwell","scrolly"].map(n=>`@property --${n} { syntax: "*"; inherits: false; }`).join(`
`)}
${t} body { font-family: ${L}; background: #EFE6D3 !important; font-variant-numeric: lining-nums; }
${t} .pmo-grid { display: none !important; }
/* every figure is lining, also where an inline tabular-nums would bring the oldstyle default back */
${t} body, ${t} button, ${t} input, ${t} select, ${t} textarea { font-feature-settings: "lnum" 1; }
${t} button { font-family: inherit; }
${t} ::selection { background: ${b(.35)}; color: ${A}; }
${t} { --edge: ${b(.5)}; }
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
${t} [style^="color: rgb(201, 154, 46)"], ${t} [style*="; color: rgb(201, 154, 46)"] { color: ${F} !important; }
${t} button[style*="color: rgb(156, 101, 17)"], ${t} [style^="color: rgb(156, 101, 17)"], ${t} [style*="; color: rgb(156, 101, 17)"] { color: #83540C !important; }
/* project codes set in monospace take the lapis mono */
${t} button[style*="color: rgb(124, 90, 21)"][style*="font-family: monospace"] { color: ${g} !important; font-family: ${Q} !important; font-weight: 500; font-size: 12px !important; }
${t} [style^="color: rgb(74, 155, 224)"], ${t} [style*="; color: rgb(74, 155, 224)"] { color: #1F4C9F !important; }
/* the WhatsApp link: its own green, deepened to an ink that reads on paper */
${t} a[style*="color: rgb(37, 211, 102)"] { color: #17683A !important; border-color: rgba(23,104,58,.45) !important; background: rgba(23,104,58,.08) !important; }
/* row actions (edit / delete) rest at full ink: quiet by their size, never faint */
${t} tbody td div[style*="opacity: 0.4"] { opacity: 1 !important; }
/* the unread dot: always full strength; a gold ring breathes out of it instead of the number fading */
${t} .past-dot { animation: none !important; opacity: 1 !important; position: relative; }
${t} .past-dot::after { content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; box-shadow: 0 0 0 1.5px ${$};
  animation: hsDotRing 2.6s ${I} infinite; will-change: transform, opacity; }
@keyframes hsDotRing { 0% { transform: scale(1); opacity: .9 } 70%, 100% { transform: scale(1.6); opacity: 0 } }
${t}[data-calm] .past-dot::after { animation: none; opacity: 0; }

/* ── the lapis margin: the canvas draws the stone while it is live ── */
/* pyrite: the fine brassy specks of real lapis lazuli (a static tile, crisp at any resolution) */
${t} [data-sidebar] { background: ${V.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${c} 45%, #111C55) !important; border-right: 0 !important; box-shadow: 2px 0 5px -3px rgba(10,16,50,.35) !important; }
${bt} [data-sidebar] { background: ${V.pyrite} 37px 11px / 263px 263px !important; }
@media (max-width: 719px) { ${bt} [data-sidebar] { background: ${V.pyrite} 37px 11px / 263px 263px, linear-gradient(180deg, #1B2B78, ${c} 45%, #111C55) !important; } }
/* the jadwal along its edge, and the vine on its outer 14 px (dim); the lit vine follows the light down (mask) */
${t} [data-sidebar]::before { background:
  linear-gradient(90deg, transparent calc(100% - 4px), ${$} calc(100% - 4px) calc(100% - 2px), ${c} calc(100% - 2px) calc(100% - 1px), ${R} calc(100% - 1px)),
  ${D} right 5px top 0 / 14px 210px repeat-y; }
${t} [data-sidebar]::after { left: auto; width: 14px; right: 5px; background: ${st} 0 0 / 14px 210px repeat-y;
  -webkit-mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
          mask: radial-gradient(22px 150px at 50% var(--hs-ly, 30%), #000 25%, rgba(0,0,0,.35) 60%, transparent);
  will-change: auto; }
/* the vine is alive: a soft light rises along it from the foot of the margin every 14 s (transform and opacity only),
   under the lit vine that follows the lamp */
${t} .hs-sap { position: absolute; top: 0; bottom: 0; right: 4px; width: 16px; overflow: hidden; pointer-events: none; z-index: -1; }
${t} .hs-sap > i { position: absolute; left: 0; right: 0; top: 0; height: 190px; opacity: 0; will-change: transform, opacity;
  background: radial-gradient(50% 50% at 50% 50%, rgba(255,236,170,.62), rgba(242,213,138,.26) 38%, rgba(242,213,138,.08) 66%, transparent 98%);
  animation: hsSap 14s infinite; }
@keyframes hsSap { 0% { transform: translate3d(0, 100vh, 0); opacity: 0; animation-timing-function: cubic-bezier(.4,0,.6,1) } 8% { opacity: 1 } 50% { opacity: .9 } 58%, 100% { transform: translate3d(0, -200px, 0); opacity: 0 } }
@media (max-width: 719px) { ${t} .hs-sap { display: none; } }
${t}[data-calm] .hs-sap { display: none; }
${t} [data-sidebar] > [data-tour="brand"] { border-bottom-color: ${b(.45)} !important; }
${t} [data-sidebar] > [data-tour="account-tools"] { border-top-color: ${b(.45)} !important; }
${t} [data-sidebar] > [data-tour="brand"] div[style*="width: 13px"], ${t} [data-topbar] span[style*="width: 11px"] { background: ${$} !important; opacity: 1 !important; }
${t} [data-sidebar] > [data-tour="brand"] * { color: ${z}; }
/* the active row: a plate of gold leaf; its sheen is fixed to the window, so it catches the light as the plate moves */
${t} [data-sidebar] [data-nav][aria-current="page"] { background-attachment: fixed !important; background-size: 520px 100% !important; font-weight: 700; }
${t} [data-sidebar] [data-nav][aria-current="page"] svg { stroke: ${A} !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 6px !important; bottom: 6px !important; }
${t} [data-sidebar] [data-nav] { border-radius: 3px !important; transition: background-color .3s ${I}, color .3s ${I} !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover { background: linear-gradient(90deg, rgba(242,213,138,.04), rgba(242,213,138,.13)) !important; color: #FFFFFF !important; }
/* the margin's vine runs clear of the plates and the account's buttons (desktop) */
@media (min-width: 720px) { ${t} [data-sidebar] [data-nav] { margin-right: 18px !important; } ${t} [data-sidebar] > [data-tour="account-tools"] { padding-right: 18px !important; }
  /* (their screen-reader names stay inside the buttons, off the gold rule) */
  ${t} [data-sidebar] .pmo-foot-ico > span[style*="nowrap"] { left: 4px; top: 4px; font-size: 2px; } }
/* the group headings: gold lettering on the stone */
${t} [data-sidebar] [role="presentation"] > span { color: ${f} !important; opacity: 1 !important; font-size: 10.5px !important; }
${t} [data-sidebar] [role="presentation"] > :not(span:first-child) { background: linear-gradient(90deg, ${b(.75)}, ${b(.12)}) !important; opacity: 1 !important; }
/* the phone's More sheet: gold drawing on lapis tiles, the vine kept off the tiles */
${t} [data-sheet]::before, ${t} [data-sheet]::after { display: none; }
${t} [data-sheet] .pmo-more-tile svg { color: ${f} !important; stroke: ${f} !important; }
/* a page change: the gilding wave ends on the active row */
${t}[data-enter-kind="page"] [data-sidebar] [data-nav][aria-current="page"] { animation: hsNavGild 1.2s ${I} both; }
@keyframes hsNavGild { 0%, 62% { filter: brightness(1) } 80% { filter: brightness(1.28) } 100% { filter: brightness(1) } }
${t} [data-sidebar] button[aria-label$="sidebar"] { background: ${v} !important; border-color: ${$} !important; color: ${c} !important; box-shadow: 0 0 0 2px ${c}, 0 4px 10px -4px rgba(0,0,0,.5) !important; }
${t} [data-tour="account-tools"] [data-acct-avatar] { background: radial-gradient(circle at 35% 30%, ${f}, ${$} 55%, ${M}) !important; color: ${A} !important;
  box-shadow: 0 0 0 1.5px ${c}, 0 0 0 2.5px ${b(.8)} !important; font-family: ${L} !important; }
${t} [data-role-label] { background: ${$} !important; color: ${A} !important; border-color: transparent !important; box-shadow: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"], ${t} [data-tour="account-tools"] div[style*="opacity: 0.72"] { opacity: 1 !important; color: ${X} !important; }
${t} [data-nav] > div ~ span[style*="min-width"] { background: ${$} !important; color: ${A} !important; box-shadow: 0 0 0 1px ${c} !important; }
${t} [data-sidebar] [data-tour="account-tools"] button { color: ${z} !important; border-color: ${b(.4)} !important; background: rgba(255,255,255,.04) !important; }

/* ── phone tab bar (CSS only): a lapis strip, a gold rule gilded to the released share (right to left), a slow sheen ── */
${t} #pmo-bottom-tabs { background: linear-gradient(180deg, #1B2B78, ${c}) !important; border-top: 0 !important; box-shadow: 0 -6px 18px -10px rgba(10,16,50,.5) !important; }
${t} #pmo-bottom-tabs::before { inset: 0; background:
  linear-gradient(90deg, ${M}, ${f} 30%, ${$} 60%, ${f}) right 0 top 0 / calc(var(--hs-rs, .5) * 100%) 2px no-repeat,
  linear-gradient(${b(.35)}, ${b(.35)}) 0 0 / 100% 2px no-repeat,
  linear-gradient(rgba(178,58,38,.7), rgba(178,58,38,.7)) 0 3px / 100% 1px no-repeat; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 60%; z-index: -1; pointer-events: none;
  background: linear-gradient(100deg, transparent 20%, rgba(242,213,138,.16) 45%, rgba(255,240,200,.28) 50%, rgba(242,213,138,.16) 55%, transparent 80%);
  transform: translate3d(180%, 0, 0); animation: hsTabSheen 14s ${I} infinite; will-change: transform; }
@keyframes hsTabSheen { 0%, 64% { transform: translate3d(180%, 0, 0) } 100% { transform: translate3d(-110%, 0, 0) } }
${t} #pmo-bottom-tabs button { color: ${z} !important; }
${t} #pmo-bottom-tabs button svg { stroke: ${z} !important; }
${t} #pmo-bottom-tabs button.pmo-hot, ${t} #pmo-bottom-tabs button.pmo-hot svg { color: ${f} !important; stroke: ${f} !important; }
${t} #pmo-bottom-tabs .pmo-live-dot { background: ${f} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${$} !important; color: ${A} !important; }
${t} div[style*="position: fixed"][style*="rgba(3, 8, 16"], ${t} div[style*="position: fixed"][style*="rgba(3, 10, 20"] { background: rgba(14,20,56,.42) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── top bar: paper glass, a gold and lapis double rule ── */
${t} [data-topbar] { border-bottom-color: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
  box-shadow: inset 0 -1px 0 rgba(23,37,106,.35), 0 6px 10px -8px rgba(80,60,20,.25) !important; }
${t} [data-topbar]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 1px; height: 1px; pointer-events: none; background: ${tt}; background-size: 640px 100%; }
${t}[data-enter-kind="page"] [data-topbar]::after, ${t}[data-enter] [data-tour="projects-hero"]::before, ${t}[data-enter] ${xt.replace(t+" ","")}::after { animation: hsPen 1.1s ${I} both; }
@keyframes hsPen { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
${t} [data-tour="page-title"] { font-family: ${rt} !important; font-weight: 600 !important; font-size: 27px !important; letter-spacing: 0 !important; line-height: 1.05 !important; color: ${A} !important; }
${t} [data-pt="toolbar"] { background: ${K(.92)} !important; }

/* ── the dashboard header: a page in its jadwal; the canvas paints the paper and the shamsa ── */
${t} [data-tour="hero"] { background: #F6EEDD !important; border: 0 !important; box-shadow: 0 1px 0 rgba(255,255,255,.7), 0 3px 4px rgba(80,60,20,.08), 0 22px 40px -26px rgba(80,60,20,.45) !important; }
@media (min-width: 720px) { ${t} [data-tour="hero"] { padding: 34px 48px 34px 66px !important; } }
@media (min-width: 720px) and (max-width: 1439px) { ${t} [data-tour="hero"] { padding: 34px 36px 34px 50px !important; } ${t} .hs-crn { --lk: 34px !important; } ${t} [data-tour="hero"] [data-hero-reasons] { max-width: 250px !important; } }
@media (min-width: 1600px) { ${t} [data-tour="hero"] { padding: 42px 66px 42px 76px !important; } }
/* phones: the canvas paints only the 236 px stage at the top (sharper, cheaper); it feathers into the paper below */
@media (max-width: 719px) { ${t} [data-tour="hero"] > .pmo-scan > canvas.pmo-living { height: ${ee+18}px !important; bottom: auto !important;
  -webkit-mask: linear-gradient(#000 78%, transparent); mask: linear-gradient(#000 78%, transparent); } }
/* narrower windows: the CPI and SPI captions break after the middle dot, so the shamsa keeps its room */
@media (min-width: 900px) and (max-width: 1439px) { ${t} [data-tour="hero-cpi-hint"] { max-width: 86px; } ${t} [data-tour="hero-spi-hint"] { max-width: 106px; } }
${t} [data-tour="hero"] > .pmo-scan { background: none; }
/* the jadwal is its own childless element (its lengths change during the Tazhib: a custom property written on the
   .pmo-scan re-styled every vector node inside it) */
${t} [data-tour="hero"] > .pmo-scan::after { background: none; }
${t} .hs-frm { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: ${Yt}; border-radius: inherit; }
${t}[data-hs-pre] .hs-frm { --p1: 0; --p2: 0; --p3: 0; --p4: 0; --g1: 0; --g2: 0; --g3: 0; --g4: 0; }
${t} [data-tour="hero"] > div:not(.pmo-scan):not(.pmo-drift) { position: relative; z-index: 2; }
${t} [data-tour="hero"] .pmo-verdict { font-family: ${rt} !important; font-weight: 600 !important; font-size: 36px !important; line-height: 1 !important; letter-spacing: 0 !important; }
${t} .pmo-verdict::before { animation: none; opacity: .12; transform: none; }
${t} .pmo-hot .pmo-verdict::before { animation: thVerdict 2.6s ease-in-out infinite; }
/* (the budget's five step colours come from this theme's tokens; only the tracks are dressed here) */
${t} [data-hero-money] > div:first-child { background: ${J(.12)} !important; height: 6px !important; box-shadow: 0 0 0 1px ${b(.6)}; }
${t} [data-money-bar] > div:first-child { background: #D5DBF3 !important; box-shadow: inset 0 0 0 1px rgba(46,63,174,.6); }
${t} [data-money-bar] > div:last-child > span:nth-child(1) > span { background: ${u} !important; }
${t} button.pmo-btn[data-opens="true"] { opacity: 1 !important; color: ${G} !important; }
${t} [data-hs-rel] { color: #13616B !important; }
/* the ladder's three budget totals take their step's pigment too (the app draws them grey, grey and gold) */
${[["SU requested:","#E9CF8C, #C99A2E"],["DF recommended:","#4A5FCB, #2E3FAE"],["Approved:","#3E8B63, #2B7550"]].map(([n,m])=>`${t} .evm-col[title^="${n}"] > .evm-growy { background: linear-gradient(180deg, ${m}) !important; box-shadow: none !important; }`).join(`
`)}
${t} [data-hero-money] > div:last-child { font-size: 12px !important; color: ${G} !important; }
/* the reasons sit two by two, so the medallion has its place at every width */
@media (min-width: 720px) { ${t} [data-hero-reasons] { max-width: 270px !important; } }
/* the medallion stands where the dividing line was */
${t} [data-hs-gap] > div[style*="width: 1px"] { visibility: hidden; }
/* today's briefing: a gilt-edged slip of the same paper */
${t} [data-ai-briefing] { background: linear-gradient(90deg, ${v}, ${_}) !important; border-color: ${b(.6)} !important; box-shadow: 0 1px 0 #fff, 0 10px 22px -18px rgba(80,60,20,.5) !important; }
${t} [data-ai-briefing] > .aib-aurora { display: none !important; }
${t} [data-ai-briefing-line] > span:first-child { background: radial-gradient(circle at 35% 30%, #3A56BE, ${c} 72%) !important; box-shadow: 0 0 0 1.5px ${$}, 0 0 0 3px ${v}, 0 0 0 4px ${b(.5)} !important; }
${t} [data-ai-briefing-line] > span:first-child svg { stroke: ${f} !important; }
${t} .pmo-reason[style*="rgba(46, 63, 174, 0.12)"] { background: #E4E8F5 !important; }
${t} .pmo-page div[style*="rgb(201, 154, 46)"][style*="color: rgb(255, 255, 255)"]:not([data-hs-dark]) { color: ${A} !important; background: linear-gradient(135deg, ${f}, ${$}) !important; }
/* counts and the AI's gold text at full ink; a breathing label stays still so it can be read */
${t} [data-tour="updates-list"] [role="group"] button > span, ${t} aside [role="tablist"] button > span { opacity: 1 !important; }
${t} span:is(.ds-breathe, .rev-dot) { animation: none !important; opacity: 1 !important; }
${t} [style*="color: rgb(138, 98, 23)"] { color: ${F} !important; }
/* pale washes: a drop of lapis or of gold in cream, never grey */
${t} [style*="background: rgba(31, 76, 159, 0.086)"] { background: #E9EDF6 !important; }
${t} [data-page-hero] [style*="background: rgba(22, 27, 51, 0.05)"] { background: rgba(201,154,46,.08) !important; border-color: ${b(.4)} !important; }
/* the climax of the Tazhib: one 400 ms burnished sweep across Total CAPEX, then CPI and SPI (never lighter than the ink) */
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2), ${t}[data-hs-sweep] [data-hs-fig] {
  --c: currentColor; background: linear-gradient(100deg, var(--hc, ${g}) 0 36%, #5C420C 44%, #3E2C06 50%, #5C420C 56%, var(--hc, ${g}) 64% 100%) 120% 0 / 300% 100% no-repeat; -webkit-background-clip: text; background-clip: text; background-color: var(--hc, ${g}); }
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) { color: transparent !important; animation: hsSweep .4s linear both; }
${t}[data-hs-sweep] [data-hs-fig="cpi"] { --hc: ${A}; color: transparent !important; animation: hsSweep .4s linear .12s both; }
${t}[data-hs-sweep] [data-hs-fig="spi"] { --hc: ${A}; color: transparent !important; animation: hsSweep .4s linear .24s both; }
${t}[data-hs-sweep] [data-tour="hero-total"] > div:nth-child(2) > span { -webkit-text-fill-color: ${a}; }
@keyframes hsSweep { from { background-position: 120% 0 } to { background-position: -20% 0 } }

/* ── the shamsa: vector art over the canvas; only the light moves (a transform on a masked streak) ── */
${t} .hs-shw { position: absolute; width: 0; height: 0; pointer-events: none; --R: 80; }
${t} .hs-shw > div { position: absolute; pointer-events: none; }
${t} .hs-shw svg { display: block; width: 100%; height: 100%; overflow: visible; }
${t} .hs-art, ${t} .hs-ink, ${t} .hs-lit, ${t} .hs-sheen { left: calc(var(--R) * -1.04px); top: calc(var(--R) * -1.04px); width: calc(var(--R) * 2.08px); height: calc(var(--R) * 2.08px); }
${t} .hs-ink { opacity: 0; }
${t} .hs-sheen { -webkit-mask: ${V.mask} center / 100% 100% no-repeat; mask: ${V.mask} center / 100% 100% no-repeat; }
${t} .hs-sheen > i { position: absolute; inset: 0; border-radius: 50%; background: ${re(.86,.5,.2)}; will-change: transform; transform: rotate(-45deg); }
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
${t} .hs-crn { position: absolute; inset: 0; pointer-events: none; --lk: 44px; }
${t} .hs-crn > div { position: absolute; width: var(--lk); height: var(--lk); }
${t} .hs-crn svg { display: block; width: 100%; height: 100%; overflow: visible; }
${t} .hs-crn > .tl { left: 16px; top: 16px; } ${t} .hs-crn > .tr { right: 16px; top: 16px; transform: scaleX(-1); }
${t} .hs-crn > .bl { left: 16px; bottom: 16px; transform: scaleY(-1); } ${t} .hs-crn > .br { right: 16px; bottom: 16px; transform: scale(-1, -1); }
@media (min-width: 1600px) { ${t} .hs-crn { --lk: 52px; } }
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

/* ── every page opens on a ruled heading: one gold rule (the full jadwal and its lachak belong to the dashboard) ── */
${t} [data-page-hero] { background: linear-gradient(90deg, rgba(251,246,235,.35), rgba(255,251,242,.92) 60%) !important; border-color: transparent !important; box-shadow: 0 0 0 1px ${b(.35)}, 0 2px 3px rgba(80,60,20,.07), 0 18px 32px -24px rgba(80,60,20,.45) !important; }
${t} [data-page-hero] > svg[aria-hidden="true"] { display: none !important; }
${t} [data-page-hero]::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
  background: ${jt(5,1.5)}; }
/* (a white-on-glass button the app keeps for dark heroes: Team & About's Edit) */
${t} [data-page-hero] button[style*="color: rgb(255, 255, 255)"][style*="background: rgba(255, 255, 255, 0.08)"] { color: ${G} !important; background: ${v} !important; border-color: ${b(.7)} !important; }
${t} .ds-table td > span[style*="color: rgb(11, 39, 64)"] { background: linear-gradient(135deg, ${f}, ${$}) !important; color: ${A} !important; }
/* the Projects heading stands as clear of its rules as the others; a chosen figure is ruled in lapis, not in black */
@media (min-width: 720px) { ${t} [data-tour="projects-hero"] { padding: 22px 28px 20px !important; } }
${t} [data-page-hero] .ds-kcard[aria-pressed="true"] { box-shadow: 0 0 0 2px ${g}, 0 8px 16px -12px rgba(23,37,106,.6) !important; }
${t} [data-page-hero] h2 { letter-spacing: 0 !important; line-height: 1.12 !important; }

${t} [data-page-hero] b[style*="color: rgb(255, 255, 255)"] { color: ${A} !important; }
/* the panels the app paints dark (achievements, goals, benefits; tagged by world()) are leaves of lapis, ruled in gold */
${t} [data-hs-dark] { background: ${V.pyrite} 37px 11px / 263px 263px, radial-gradient(120% 150% at 50% 0%, #2A3E9E, #1C2C80 42%, #111B58) !important; border-color: transparent !important; color: #FFF6DC !important; }
${t} [data-hs-dark="lg"] { box-shadow: inset 0 0 0 5px #14205F, inset 0 0 0 6.5px ${$}, 0 18px 32px -20px rgba(20,16,50,.55) !important; }
${t} [data-hs-dark] [style^="color: rgb(201, 154, 46)"], ${t} [data-hs-dark] [style*="; color: rgb(201, 154, 46)"] { color: ${f} !important; }
${t} [data-hs-dark] h2, ${t} [data-hs-dark] h3 { text-shadow: none !important; color: #FFF6DC !important; }
${t} .pmo-page [data-hs-dark] button[style*="background: transparent"]:not([data-tab]) { background-color: transparent !important; color: ${z} !important; }
${t} [data-hs-dark] svg.lucide:is([stroke="#2E3FAE"], [stroke="#2B7550"], [stroke="#2C97A0"], [stroke="#8E3F80"], [stroke="#B23A26"], [stroke="#C99A2E"], [stroke="#9C6511"], [stroke="#1F4C9F"]) { stroke: ${f} !important; }
/* the mineral series, a shade lighter where they lie on lapis */
${[["46, 63, 174","#8EA3F2"],["31, 76, 159","#8EA3F2"],["43, 117, 80","#6FCB98"],["142, 63, 128","#E0A3D6"],["44, 151, 160","#6BD0D6"],["178, 58, 38","#EC7F68"],["156, 101, 17","#E3B24E"]].map(([n,m])=>`${t} [data-hs-dark] [style*="background: rgb(${n})"] { background: ${m} !important; }`).join(`
`)}

${[["#2E3FAE","#8EA3F2"],["#2B7550","#6FCB98"],["#8E3F80","#E0A3D6"],["#2C97A0","#6BD0D6"],["#B23A26","#EC7F68"]].map(([n,m])=>`${t} [data-hs-dark] svg:not(.lucide) [stroke="${n}" i] { stroke: ${m} !important; } ${t} [data-hs-dark] svg [stop-color="${n}" i] { stop-color: ${m}; }`).join(`
`)}

${[["43, 117, 80","#6FCB98"],["46, 63, 174","#8EA3F2"],["142, 63, 128","#E0A3D6"],["44, 151, 160","#6BD0D6"],["178, 58, 38","#EC7F68"]].map(([n,m])=>`${t} [data-hs-dark] div[style*="box-shadow: rgb(${n}) 3px"] { box-shadow: inset 3px 0 0 ${m} !important; }`).join(`
`)}

/* ── the projects strip and the project header: paper glass in a jadwal ── */
${t} [data-tour="projects-hero"]::before { background: none; box-shadow: none; }
${xt} { background: rgba(251,246,235,.66) !important; }
${xt}::after { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background: ${jt(5,1.5)}; }
${xt} > * { position: relative; z-index: 1; }
${t} [data-tour="detail-hero"] h2 { font-family: ${rt} !important; font-weight: 600 !important; font-size: 32px !important; letter-spacing: 0 !important; line-height: 1.08 !important;
  background: ${tt} right bottom / 100% 1.5px no-repeat; padding-bottom: 6px; display: inline-block; }
${t}[data-enter] [data-tour="detail-hero"] h2 { animation: hsUnder 1s ${I} .2s backwards; }
@keyframes hsUnder { from { background-size: 0% 1.5px } }
${t} [data-tour="detail-approved"] div[style*="color: rgb(201, 154, 46)"], ${t} [data-tour="detail-approved"] div[style*="color: rgb(36, 49, 143)"] { color: #1C5A36 !important; }

/* ── KPI cards: manuscript panels. Gold hairline (lit by the lamp), the featured three in a triple jadwal; a tilting
   backplate (sheen and bevel) behind flat figures; a burnished spotlight ── */
${mt} { background-color: ${_} !important; background-image: linear-gradient(180deg, rgba(255,255,255,.55), rgba(255,255,255,0) 34%) !important; box-shadow: ${nt} !important; isolation: isolate; transform: none !important;
  transition: box-shadow .4s ${I} !important; }
${U} { box-shadow: ${Lt} !important; }
${Rt(mt,"::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none; opacity: 1 !important;
  background: linear-gradient(125deg, rgba(255,255,255,.0) 30%, rgba(255,247,222,.75) 46%, rgba(255,255,255,0) 60%) calc(50% + var(--tilt-y, 0deg) * 40) 0 / 260% 100% no-repeat,
    linear-gradient(180deg, rgba(255,255,255,.6), transparent 22%, transparent 80%, rgba(162,122,30,.07));
  box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -1px 0 rgba(162,122,30,.12);
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: none; }
${Rt(mt,"::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(170px circle at var(--spot-x, 50%) var(--spot-y, 0%), ${b(.09)}, transparent 70%); opacity: 0; transition: opacity .45s ${I}; }
${t} [data-tour="kpi-strip"] > div > div[data-spot]::after, ${t} [data-tour="health-cards"] > div > div[data-spot]::after, ${t} [data-kpi]:not(.ds-kcard) > div[data-spot]::after { opacity: 1; }
${t} .pmo-near > .pmo-cursor-light, ${t} .pmo-near > .pmo-sheen { display: none !important; }
${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .07em !important; }
/* "View projects" rests at 55 % opacity in the app: here it stays readable on the paper (AA), and lifts to full on hover */
${t} [data-kpi]:not(.ds-kcard) > div div[style*="opacity: 0.55"], ${t} [data-tour="kpi-strip"] div[style*="opacity: 0.55"] { opacity: 1 !important; color: ${a} !important; }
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
${t} .pmo-near[style*="0px 0px 0px 4px"] { box-shadow: 0 0 0 1.5px ${g}, 0 0 0 4px rgba(36,49,143,.14), 0 14px 26px -16px rgba(80,60,20,.4) !important; }
@media (hover: hover) and (pointer: fine) {
  ${t} .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; bottom: 8px; right: 8px; width: 24px !important; height: 24px !important; opacity: 0 !important; background: ${v} !important; border-color: ${b(.5)} !important; z-index: 2; }
  ${t} .pmo-near:hover > div > button[aria-label^="Edit "], ${t} .pmo-near > div > button[aria-label^="Edit "]:focus-visible { opacity: 1 !important; }
}
/* the dashboard gaps widen so the paper and its gold show between the panels */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
${t} .raci-card { background: ${_} !important; }
/* entrances run right to left (the rightmost card first) */
${[1,2,3,4,5,6,7,8].map(n=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-last-child(${n}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-last-child(${n}) { animation-delay: ${(n-1)*45}ms; }`).join(`
`)}

/* ── tooltips: solid paper with a gold rule ── */
${t} [role="tooltip"], ${t} .recharts-tooltip-wrapper > div { background: ${v} !important; border: 1px solid ${b(.6)} !important; border-top: 2px solid ${$} !important; border-radius: 4px !important;
  box-shadow: 0 18px 36px -18px rgba(80,60,20,.45) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }

/* ── tab strip: a gold-leaf indicator (its sheen is fixed to the window, so it catches light as it glides) over a lapis rule ── */
${t} [data-tour="tab-strip"] { background: radial-gradient(130% 170% at 40% 50%, ${K(.86)} 55%, ${K(.6)} 80%, transparent); border-radius: 8px; border-bottom-color: rgba(23,37,106,.25) !important; }
${t} [data-tour="tab-strip"] > div:last-child { background: ${tt} !important; background-attachment: fixed !important; background-size: 420px 100% !important; height: 3px !important;
  box-shadow: 0 1px 0 ${g} !important; transition: left .7s ${I}, width .7s ${I} !important; }
${t} [data-tour="tab-strip"] button[data-tab] { background: transparent !important; }
${t} [data-tour="tab-strip"] button[data-tab][aria-selected="true"] { color: ${A} !important; }
${t}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child { animation: hsTabGild .7s ${I} both; }
@keyframes hsTabGild { from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) } }
/* loose page text sits on a soft paper plate */
${t} .pmo-page h2, ${t} .pmo-page h3 { text-shadow: 0 0 10px ${K(.95)}, 0 0 2px ${K(.95)}; }

/* ── tables: a ledger under a gold and lapis double rule ── */
${t} .pmo-page table { background-color: ${_}; }
${t} table thead th { background: ${S} !important; color: ${g} !important; font-family: ${L} !important; font-weight: 700 !important;
  text-transform: uppercase; font-size: 10.5px !important; letter-spacing: .08em !important; line-height: 1.15 !important;
  box-shadow: inset 0 -1px 0 ${$}, inset 0 -2px 0 ${S}, inset 0 -3px 0 ${g} !important; border-bottom-color: transparent !important; }
${t} table tbody td { border-bottom-color: ${J(.07)} !important; }
${t} table tbody tr > td:first-child { background-image: ${yt}; background-size: 0 100%; background-position: 0 0; background-repeat: no-repeat; transition: background-size .3s ${I}, background-color .3s ${I} !important; }
${t} table tbody tr:hover > td { background-color: ${b(.07)}; }
${t} table tbody tr:hover > td:first-child { background-size: 3px 100%; }
${t} table td, ${t} table th { font-variant-numeric: lining-nums tabular-nums; }
${t} table td[style*="monospace"], ${t} table td [style*="JetBrains"], ${t} table td[style*="JetBrains"], ${t} table td code, ${t} [data-tour="detail-hero"] div[style*="monospace"], ${t} [data-tour="detail-hero"] div[style*="JetBrains"] { color: ${g} !important; font-weight: 500; }

/* ── charts: lapis, gold, vermilion, pistachio; the line inks in left to right on a gold underline ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: ${b(.22)} !important; stroke-dasharray: 1 4 !important; }
${t} .recharts-cartesian-grid-vertical, ${t} .recharts-cartesian-axis-line { display: none; }
${t} .recharts-cartesian-axis-tick-line { stroke: ${b(.35)}; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${a} !important; font-variant-numeric: tabular-nums lining-nums; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { stroke-width: 2px; stroke-linecap: round; filter: drop-shadow(0 1.6px 0 ${b(.75)}); }
${t} #pmoActualFill stop:first-child { stop-opacity: .2; }
${t} #pmoPlannedFill stop { stop-color: ${$}; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .16; }
${t} .recharts-sector { stroke: ${_}; stroke-width: 2px; }
${t} .recharts-reference-line line { stroke: ${R} !important; stroke-dasharray: 4 3; }
${t} .recharts-tooltip-cursor { fill: ${b(.08)} !important; stroke: ${b(.35)}; }
${t} .recharts-area-dot circle:last-of-type, ${t} .recharts-line-dots circle:last-of-type { fill: ${$} !important; stroke: ${v} !important; stroke-width: 2px; }
${t}[data-enter] .recharts-line-curve, ${t}[data-enter] .recharts-area-curve, ${t}[data-enter] .recharts-area-area, ${t}[data-enter] .recharts-bar-rectangles { animation: hsInk .9s ${I} .1s backwards; }
@keyframes hsInk { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
/* a burnish passes along the gold underline every 16 s (a small element on the line's own path: no SVG repaint) */
${t} .hs-bead { position: absolute; left: 0; top: 0; width: 70px; height: 3px; border-radius: 2px; pointer-events: none; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, rgba(242,213,138,0), rgba(255,240,196,.95) 80%, #FFF6DA); box-shadow: 0 0 6px 1px ${b(.6)};
  offset-rotate: auto; offset-anchor: 100% 0%; offset-distance: 0%; }
${t} .hs-bead.hs-go { will-change: transform, opacity; animation: hsBead 3.2s ${I} 1 both; }
@keyframes hsBead { 0% { offset-distance: 0%; opacity: 0 } 10% { opacity: 1 } 86% { opacity: 1 } 100% { offset-distance: 100%; opacity: 0 } }
/* the brand colour where the app uses it as a data series: lapis */
${t} .pmo-page div[style*="background: linear-gradient(90deg, rgb(36, 49, 143)"]:not([data-tour="tab-strip"] > div) { background: linear-gradient(90deg, ${g}, ${$}) !important; }

/* series and grades the app names by fixed screen colours: the manuscript's own pigments, the same meaning */
${[["34, 196, 168","#2B7550"],["232, 181, 74","#C99A2E"],["240, 138, 60","#C2622B"],["229, 72, 77",R],["244, 114, 182","#CC6F62"]].map(([n,m])=>`${t} .pmo-page :is(span, div, i)[style*="background: rgb(${n})"] { background: ${m} !important; box-shadow: none; }
${t} .pmo-page td[style*="rgb(${n})"][style*="inset"] { box-shadow: inset 3px 0 0 ${m} !important; }`).join(`
`)}
${t} [data-hs-dark] :is(span, div)[style*="background: rgb(244, 114, 182)"] { background: #E58AA8 !important; }
${[["#F472B6","#CC6F62"],["#5B9FE8","#3F6FC4"],["#22C4A8","#2B7550"],["#F08A3C","#C2622B"]].map(([n,m])=>`${t} .pmo-page svg [fill="${n}" i] { fill: ${m} !important; } ${t} .pmo-page svg [stroke="${n}" i] { stroke: ${m} !important; } ${t} .pmo-page stop[stop-color="${n}" i] { stop-color: ${m}; }`).join(`
`)}
${t} .pmo-page :is(span, div)[style*="background: rgb(91, 159, 232)"] { background: #3F6FC4 !important; }
${t} .pmo-page [data-cell] span { text-shadow: none !important; }
/* rings and dials are drawn in pigment: no halo round them */
${t} .pmo-page svg :is(path, circle)[style*="drop-shadow"], ${t} .pmo-page svg circle[filter^="url(#pr"] { filter: none !important; }
/* a figure card is one sheet of paper: no coloured haze in its corner */
${t} .pmo-page div[style*="linear-gradient(158deg, rgb(255, 251, 242)"] { background: linear-gradient(180deg, ${v}, ${_}) !important; }
/* the bell stays visible beside its count */
${t} [data-topbar] button > svg.lucide-bell + span { top: -3px !important; right: -3px !important; box-shadow: 0 0 0 2px ${h} !important; }

/* ── buttons: the lapis primary is magnetic; every button presses to .98 ── */
${t} button { transition: scale .3s ${I}, background-color .2s, color .2s, box-shadow .3s !important; }
${t} button:active { scale: .98; }
${t}[data-calm] button:active { scale: none; }
${t} button[style*="background: rgb(36, 49, 143)"] { color: #FFFFFF !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -1px 0 ${b(.6)}, 0 8px 18px -10px rgba(23,37,106,.6) !important; }
${t} .pmo-page button[style*="background: transparent"]:not([data-tab]) { background-color: ${K(.8)} !important; }

/* ── reduced motion: gilded and still ── */
${t}[data-calm] #pmo-bottom-tabs::after, ${t}[data-calm] .hs-bead { animation: none !important; }
${t}[data-calm] .hs-bead { display: none; }

/* ── phone ── */
@media (max-width: 719px) {
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-tour="hero"] { padding: ${ee}px 22px 24px !important; row-gap: 14px !important; }
  /* CPI and SPI side by side, so Total CAPEX opens on the first screen */
  ${t} [data-tour="hero"] > span[style*="inline-flex"]:not([style*="margin"]) { flex: 1 1 calc(50% - 10px) !important; min-width: 0 !important; }
  ${t} [data-tour="hero"] div[style*="min-width: 96px"] { min-width: 0 !important; }
  ${t} [data-tour="page-title"] { font-size: 23px !important; }
  ${t} [data-ai-briefing-headline] { line-height: 1.32 !important; }
  /* KPI labels stay whole beside the phone's pencil: tighter tracking, a smaller icon tile */
  ${t} [data-kpi] div[style*="line-clamp"] { letter-spacing: .02em !important; font-size: 10px !important; }
  ${t} [data-kpi] div[style*="width: 28px"][style*="height: 28px"] { width: 24px !important; height: 24px !important; }
  /* the pencil leaves the label's line: a small gilt-edged button in the card's lower right corner */
  ${t} [data-kpi] > .pmo-near > div > button[aria-label^="Edit "] { position: absolute !important; right: 8px; bottom: 7px; width: 26px !important; height: 26px !important; padding: 0 !important;
    background: ${v} !important; border-color: ${b(.55)} !important; z-index: 2; }
  ${t} [data-tour="hero"] .pmo-verdict { font-size: 30px !important; }
  ${t} [data-tour="detail-hero"] h2 { font-size: 25px !important; }
  ${t} [data-sidebar]::after { display: none; }
}
@media (forced-colors: active), print {
  ${t} [data-tour="hero"] > .pmo-scan::after, ${t} .hs-frm, ${xt}::after, ${Rt(mt,"::before")}, ${t} .hs-bead { display: none !important; }
}
`,live(n){const m=Re(n,{signals:!1,see:h,tiltMax:2,tilt:'[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div',magnet:'button[style*="background: rgb(36, 49, 143)"]'});Ge(n);try{window.__pmoHashiya&&(window.__pmoHashiya.layers=()=>m.layers)}catch{}}},te}function Ge(d){if(typeof document>"u")return;const t=document,h=t.documentElement,_=new Set(["--px","--py","--pvx","--pvy","--pspeed","--idle","--dwell"]),v=h.style,S=v.setProperty.bind(v);v.setProperty=(e,r,o)=>{_.has(e)||S(e,r,o||"")},h.__hsStyle=v;const c=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,g=()=>h.hasAttribute("data-calm")||!!d.calm,u=()=>performance.now(),$=u(),M=[0,0,0,0],F=Math.PI*2,f=new Map;let R=!1;const A=()=>{R=!1;const e=[...f.values()];f.clear();for(const r of e)r()},G=(e,r)=>{f.set(e,r),R||(R=!0,queueMicrotask(A))},a={cards:[],pads:[],side:M,navr:M,main:M,hero:null,scan:null,shp:null,st:new Map,lastF:-1,vals:null,lamp:{x:innerWidth*.6,y:innerHeight*.4,tx:0,ty:0,moved:-1e9,tt:-1e9,tpx:0,tpy:0,w:.8},wave:{t0:-1e9,small:!1,endY:0},share:.5,shareT:.5,shareCss:-1,phi:Math.PI/4,vel:0,scrollY:0,focus:{el:null,a:0,rec:null},moment:{state:"wait",t0:0,stopAt:0,from:0},frameKey:""},W="pmo-v2-moment-hashiya",z=()=>{if(a.shareCss<0)return;const e=t.getElementById("pmo-bottom-tabs");e&&e.style.getPropertyValue("--hs-rs")!==a.shareCss.toFixed(3)&&e.style.setProperty("--hs-rs",a.shareCss.toFixed(3))},X=[.83,.56];let J=!1;try{J=!!sessionStorage.getItem(W)}catch{}J||window.__PMO_SIM__||g()?a.moment.state="done":h.setAttribute("data-hs-pre","");const b=e=>{if(!e)return;let r=e.releasedShare!=null?+e.releasedShare:+e.df_recommended_total>0?(+e.budget_consumed||0)/+e.df_recommended_total:NaN;isFinite(r)&&(a.shareT=Math.max(0,Math.min(1,r))),(g()||a.moment.state==="wait")&&(a.share=a.shareT)};addEventListener("pmo:portfolio",e=>b(e.detail)),window.__PMO_PORTFOLIO__&&b(window.__PMO_PORTFOLIO__);try{const e=window.fetch;if(e&&!e.__hashiya){const r=function(o){const s=e.apply(this,arguments);try{const p=typeof o=="string"?o:o&&o.url||"";/portfolio_dashboard/.test(p)&&s.then(C=>{try{C.clone().json().then(x=>b(Array.isArray(x)?x[0]:x)).catch(()=>{})}catch{}}).catch(()=>{})}catch{}return s};r.__hashiya=!0,window.fetch=r}}catch{}const K='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div, [data-tour="projects-hero"]',rt=["rgb(251, 246, 235)","rgb(255, 251, 242)","rgb(243, 235, 218)"];let L=new WeakMap;const Q=e=>{if(L.has(e))return L.get(e);let r=null;for(let o=e.parentElement;o&&o!==t.body;o=o.parentElement){const s=getComputedStyle(o).overflowY;if((s==="auto"||s==="scroll")&&o.scrollHeight>o.clientHeight+2){r=o;break}}return L.set(e,r),r},bt=e=>e?a.st.has(e)?a.st.get(e):e.scrollTop:0,mt=(e,r)=>{const o=Q(e),s=o?o.scrollTop:0;return o&&a.st.set(o,s),{el:e,x:r.left,y:r.top,w:r.width,h:r.height,sc:o,st0:s}},Rt=e=>{if(!e)return null;let r=1e9,o=1e9,s=-1e9,p=-1e9;const C=t.createTreeWalker(e,NodeFilter.SHOW_TEXT),x=t.createRange();let j;for(;j=C.nextNode();){if(!j.nodeValue.trim())continue;x.selectNodeContents(j);const B=x.getBoundingClientRect();B.width&&(r=Math.min(r,B.left),o=Math.min(o,B.top),s=Math.max(s,B.right),p=Math.max(p,B.bottom))}const E=e.querySelector(".pmo-verdict-dot, [class*='dot']");if(E){const B=E.getBoundingClientRect();B.width&&(r=Math.min(r,B.left))}return s>r?{left:r,top:o,width:s-r,height:p-o,right:s,bottom:p}:null},U=t.createElement("div");U.className="hs-shw",U.setAttribute("aria-hidden","true"),U.innerHTML=`<div class="hs-tarsi">${V.tarsi}</div><div class="hs-ink">${V.ink}</div><div class="hs-art">${V.art}</div><div class="hs-lit a">${V.lit0}</div><div class="hs-lit b">${V.lit1}</div><div class="hs-sheen"><i></i></div>`;const xt=U.querySelector(".hs-sheen > i"),nt=t.createElement("div");nt.className="hs-leaf",nt.setAttribute("aria-hidden","true"),nt.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${V.leafA[0]}${V.leafB[0]}<pattern id="hsLA" width="331" height="331" patternUnits="userSpaceOnUse">${V.leafA[1]}</pattern><pattern id="hsLB" x="37" y="91" width="211" height="211" patternUnits="userSpaceOnUse">${V.leafB[1]}</pattern><mask id="hsLM" maskUnits="userSpaceOnUse" x="0" y="0" width="4000" height="2000"><rect width="4000" height="2000" fill="#fff"/><g fill="#000"></g></mask></defs><g mask="url(#hsLM)"><rect width="100%" height="100%" fill="url(#hsLA)"/><rect width="100%" height="100%" fill="url(#hsLB)"/></g></svg>`;const Lt=nt.querySelector("mask > g"),l=U.querySelector("#hsTf"),P=t.createElement("div");P.className="hs-crn",P.setAttribute("aria-hidden","true"),P.innerHTML=V.crn;const D=t.createElement("div");D.className="hs-frm",D.setAttribute("aria-hidden","true");const st=t.createElement("div");st.className="hs-glint",st.setAttribute("aria-hidden","true"),st.innerHTML="<i></i>";let tt="";const yt=P.querySelector(".hs-spk"),vt=1400/155,oe=ge(...fe).filter(e=>e.r>=2.3);let jt="",Yt=[];function re(e){if(!yt)return;const r=e.width,o=e.height,s=innerWidth<=719,p=[r,o,...a.pads.filter(Boolean).map(E=>[E.x-e.left,E.y-e.top,E.w,E.h]).flat(),a.shp?[a.shp.dx,a.shp.dy,a.shp.R]:0].flat().map(E=>Math.round(E/6)).join();if(p!==jt){jt=p;const E=s?42:innerWidth>=1600?64:56,B=16+E+10,w=a.pads.filter(Boolean).map(q=>[q.x-e.left-34,q.y-e.top-34,q.w+68,q.h+68]),et=a.shp,N=[];for(let q=0;q*331<r;q++)for(let Z=0;Z*331<o;Z++)for(const ft of oe){const i=ft.cx+q*331,y=ft.cy+Z*331;i<28||y<28||i>r-28||y>o-28||s&&y>ee-14||(i<B||i>r-B)&&(y<B||y>o-B)||w.some(T=>i>T[0]&&i<T[0]+T[2]&&y>T[1]&&y<T[1]+T[3])||et&&Math.hypot(i-et.dx,y-et.dy)<et.R*1.12||N.push([i,y])}const gt=s?4:9,at=[];for(;at.length<gt&&N.length;){let q=0,Z=-1;for(let ft=0;ft<N.length;ft++){const[i,y]=N[ft],T=at.length?Math.min(...at.map(ot=>Math.hypot(ot[0]-i,ot[1]-y))):-Math.abs(i-r*.3);T>Z&&(Z=T,q=ft)}if(at.length&&Z<70)break;at.push(N.splice(q,1)[0])}Yt=at,yt.innerHTML=at.map(([q,Z])=>`<i style="left:${q.toFixed(1)}px;top:${Z.toFixed(1)}px"></i>`).join(""),a.spkVp=null}const C=[e.left,e.top];if(a.spkVp&&Math.abs(a.spkVp[0]-C[0])+Math.abs(a.spkVp[1]-C[1])<30)return;a.spkVp=C;const x=(u()-$)/1e3,j=yt.children;Yt.forEach(([E,B],w)=>{const N=(((C[0]+E)*X[0]+(C[1]+B)*X[1]+300)%1400+1400)%1400/155,gt=((x-N+vt/2)%vt+vt)%vt;j[w]&&(j[w].style.animationDelay=(-gt).toFixed(2)+"s")})}const n=t.createElement("div");n.className="hs-sap",n.setAttribute("aria-hidden","true"),n.innerHTML="<i></i>";function m(e){const r=a.pads.filter(Boolean).map(s=>[s.x-e.left-14,s.y-e.top-14,s.w+28,s.h+28].map(p=>Math.round(p))),o=r.join("|")+"|"+Math.round(e.width)+"x"+Math.round(e.height);o!==tt&&(tt=o,Lt.innerHTML=r.map(s=>`<rect x="${s[0]}" y="${s[1]}" width="${s[2]}" height="${s[3]}" rx="10"/>`).join(""))}let O="",pt=1e9;function ue(e){const r=a.shp;if(e&&a.hero&&nt.parentNode!==e&&(e.appendChild(nt),tt=""),e&&a.hero&&((P.parentNode!==e||P.previousSibling!==nt)&&nt.after(P),st.parentNode!==e&&e.appendChild(st),D.parentNode!==e&&e.appendChild(D)),e&&a.hero){const s=a.hero.el.getBoundingClientRect();m(s),re(s)}if(!e||!r||a.dbg&&a.dbg.noSh){U.parentNode&&U.remove(),O="";return}(U.parentNode!==e||U.nextSibling)&&e.appendChild(U),P.nextSibling!==U&&(e.insertBefore(nt,U),e.insertBefore(P,U));const o=[r.dx,r.dy,r.R,r.mode,r.tw||0,r.th||0].map(s=>Math.round(s*2)/2).join();o!==O&&(O=o,U.style.cssText=`left:${r.dx.toFixed(1)}px;top:${r.dy.toFixed(1)}px;--R:${r.R.toFixed(2)}`,l&&l.setAttribute("gradientTransform",`scale(${((r.tw||r.R)*100/r.R).toFixed(1)} ${((r.th||r.R)*100/r.R).toFixed(1)})`),U.setAttribute("data-mode",r.mode===2?"corner":Wt()<=719?"stage":"gap"))}const Wt=()=>innerWidth;function Gt(){var ft;L=new WeakMap;const e=u();a.nScan=(a.nScan||0)+1,a.scanAt=e;const r=t.querySelector('[data-tour="detail-hero"]');r&&r.parentElement&&!r.parentElement.hasAttribute("data-hs-phdr")&&r.parentElement.setAttribute("data-hs-phdr","");for(const i of["cpi","spi"]){const y=t.querySelector(`[data-tour="hero-${i}-hint"]`),T=y&&y.previousElementSibling,ot=T&&T.firstElementChild;ot&&ot.getAttribute("data-hs-fig")!==i&&ot.setAttribute("data-hs-fig",i)}z();const o=innerHeight,s=innerWidth,p=t.querySelector("[data-sidebar]");let C=0;if(p){const i=p.getBoundingClientRect(),y=i.right>4&&i.left<s-4&&i.width>40;a.side=y?[i.left,i.top,i.width,i.height]:M,y&&(C=i.right);const T=p.querySelectorAll("[data-nav]"),ot=p.querySelector("nav");if(y&&T.length&&ot){const dt=ot.getBoundingClientRect(),St=T[T.length-1].getBoundingClientRect();a.navr=[i.left,dt.top-4,i.width,Math.max(dt.bottom,Math.min(i.bottom,St.bottom+10))-dt.top+4]}else a.navr=M;!c&&n.parentNode!==p&&p.appendChild(n);const Ct=p.querySelector('[data-nav][aria-current="page"]');if(Ct){const dt=Ct.getBoundingClientRect();a.wave.endY=dt.top+dt.height/2}}else a.side=a.navr=M;const x=t.querySelector("[data-topbar]"),j=x?x.getBoundingClientRect().bottom:0;a.main=[C,j,s-C,o-j],a.hero=null,a.scan=null,a.pads=[],a.shp=null;const E=t.querySelector('[data-tour="hero"]');if(E){const i=E.getBoundingClientRect();if(i.height&&i.bottom>-40&&i.top<o+40){a.hero=mt(E,i);const y=E.querySelector(":scope > .pmo-scan");y&&(a.scan=mt(y,y.getBoundingClientRect()));const T=E.querySelector(".pmo-verdict"),ot=T&&T.closest('[data-tour="hero"] > div'),Ct=t.querySelector('[data-tour="hero-cpi-hint"]'),dt=t.querySelector('[data-tour="hero-spi-hint"]'),St=t.querySelector('[data-tour="hero-total"]'),le=St&&St.parentElement,kt=[ot,Ct&&Ct.parentElement,dt&&dt.parentElement,le].map(it=>{const Tt=Rt(it);return Tt?mt(it,Tt):null});if(a.pads=kt,s<=719){const it=Math.min(66,i.width*.19);a.shp={dx:i.width/2,dy:88,R:it,mode:1,tw:i.width/2-20,th:ee-88-4}}else if(ot&&kt[0]){const it=kt[0].x+kt[0].w+14,Tt=(kt[1]?kt[1].x:i.right)-18,Ht=Tt-it,qt=Ht>=84;if(E.hasAttribute("data-hs-gap")!==qt&&E.toggleAttribute("data-hs-gap",qt),qt){const It=Math.min(Ht*.445,i.height/2-27,118);a.shp={dx:(it+Tt)/2-i.left,dy:i.height/2,R:It,mode:1,tw:Ht/2+4,th:i.height/2-17}}else{const It=i.right-16,Ft=i.bottom-14,de=kt.filter(Boolean).map(H=>Math.hypot(Math.max(H.x-It,0,It-H.x-H.w),Math.max(H.y-Ft,0,Ft-H.y-H.h))),Kt=Math.min(i.height*.62,120,...de.map(H=>(H-10)/1.02));a.shp={dx:i.width-16,dy:i.height-14,R:Kt,mode:2}}}a.fw=i.width-20,a.fh=i.height-20,ue(y)}}const B=new Set(t.querySelectorAll(K)),w=t.querySelector(".pmo-page"),et=[];if(w)for(const i of w.querySelectorAll("div, section")){const y=i.style.background||i.style.backgroundColor;y&&(!i.hasAttribute("data-hs-dark")&&/rgb\((11, 39, 64|18, 60, 92)\)/.test(y)&&!i.closest(".br-doc, .br-page, [data-report-doc]")&&et.push(i),rt.some(T=>y.indexOf(T)===0)&&B.add(i))}for(const i of t.querySelectorAll('.pmo-page div[style*="color: rgb(28, 90, 54)"]:not([data-hs-rel])'))((ft=i.previousElementSibling)==null?void 0:ft.textContent)==="Released"&&i.setAttribute("data-hs-rel","");for(const i of et)i.setAttribute("data-hs-dark",i.offsetWidth>500?"lg":"sm");const N=t.querySelector('[data-tour="detail-hero"]');N&&N.parentElement&&B.add(N.parentElement);const gt=[];for(const i of B){if(i.closest('[role="tooltip"], [role="dialog"], [aria-modal], [data-sidebar], [data-topbar], #pmo-bottom-tabs, [data-tour="hero"]'))continue;const y=i.getBoundingClientRect();y.width<110||y.height<50||gt.push({el:i,r:y})}const at=gt.filter(i=>!gt.some(y=>y!==i&&y.el.contains(i.el))),q=[];for(const{el:i,r:y}of at)y.bottom<-o*.6||y.top>o*1.6||y.right<0||y.left>s||q.push(mt(i,y));const Z=i=>i.y+i.h<0?-(i.y+i.h):i.y>o?i.y-o:0;q.sort((i,y)=>Z(i)-Z(y)),a.cards=q.slice(0,Vt),a.focus.el&&(a.focus.rec=a.cards.find(i=>i.el===a.focus.el)||null),ne(),a.onScan&&a.onScan(),a.frameKey="",a.scanMs=(a.scanMs||0)+u()-e}let Pt=0,lt=0;const Y=(e=200)=>{Pt&&e>60||(clearTimeout(Pt),Pt=setTimeout(()=>{Pt=0,lt||(lt=requestAnimationFrame(()=>{lt=0,Gt()}))},e))};let ut=null;const $t=new Set;function ne(){if(!("ResizeObserver"in window))return;ut||(ut=new ResizeObserver(()=>Y(120)));const e=new Set(a.cards.map(o=>o.el));a.hero&&e.add(a.hero.el);const r=t.querySelector("[data-sidebar]");r&&e.add(r);for(const o of $t)e.has(o)||(ut.unobserve(o),$t.delete(o));for(const o of e)$t.has(o)||(ut.observe(o),$t.add(o))}new MutationObserver(e=>{for(const r of e){for(const o of r.addedNodes)if(o.nodeType===1){Y(160);return}for(const o of r.removedNodes)if(o.nodeType===1){Y(160);return}}}).observe(t.body,{childList:!0,subtree:!0}),addEventListener("resize",()=>Y(150),{passive:!0});let Xt=0;t.addEventListener("scroll",e=>{const r=e.target,o=r&&r.nodeType===1?r:null;if(!o)return;const s=a.st.has(o)?a.st.get(o):o.scrollTop,p=o.scrollTop;a.st.set(o,p),a.vel=Math.max(-1,Math.min(1,a.vel+(p-s)/260)),a.scrollY=p,u()-Xt>700&&(Xt=u(),Y(260))},{passive:!0,capture:!0}),new MutationObserver(e=>{for(const r of e)if(r.target.getAttribute&&r.target.getAttribute("aria-current")==="page"){a.wave.t0=u(),a.wave.small=!1,Y(60),setTimeout(()=>Y(0),1150);break}}).observe(t.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),t.addEventListener("click",e=>{e.target&&e.target.closest&&e.target.closest("[data-tab]")&&(a.wave.t0=u(),a.wave.small=!0,setTimeout(()=>Y(0),700))},{capture:!0,passive:!0});const Ot='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi]:not(.ds-kcard) > div';if(!c)new MutationObserver(()=>{const e=t.querySelector("[data-spot]"),r=e&&e.matches(Ot)?e:null;r!==a.focus.el&&(a.focus.el=r,a.focus.rec=r&&a.cards.find(o=>o.el===r)||null)}).observe(t.body,{attributes:!0,subtree:!0,attributeFilter:["data-spot"]}),addEventListener("pointermove",e=>{e.pointerType!=="touch"&&(a.lamp.tx=e.clientX,a.lamp.ty=e.clientY,a.lamp.moved=u())},{passive:!0});else{let e=0;addEventListener("touchstart",o=>{const s=o.touches[0];if(!s)return;a.lamp.tpx=s.clientX,a.lamp.tpy=s.clientY,a.lamp.tt=u();const p=o.target&&o.target.closest&&o.target.closest(Ot);clearTimeout(e),p&&(e=setTimeout(()=>{a.focus.el=p,a.focus.rec=a.cards.find(C=>C.el===p)||null},450))},{passive:!0}),addEventListener("touchmove",o=>{const s=o.touches[0];s&&(a.lamp.tpx=s.clientX,a.lamp.tpy=s.clientY,a.lamp.tt=u(),clearTimeout(e))},{passive:!0});const r=()=>{clearTimeout(e),a.focus.el=null,a.focus.rec=null};addEventListener("touchend",r,{passive:!0}),addEventListener("touchcancel",r,{passive:!0})}const Mt=3e3,ie=()=>{const e=a.moment;e.state==="run"&&(e.state="stop",e.stopAt=u(),e.from=Math.min(Mt,u()-e.t0))};for(const e of["pointerdown","keydown","wheel","touchstart"])addEventListener(e,ie,{passive:!0});const Dt=()=>{const e=a.moment;return e.state==="run"?Math.min(Mt,u()-e.t0):e.state==="stop"?Math.min(Mt,e.from+(Mt-e.from)*Math.min(1,(u()-e.stopAt)/300)):e.state==="done"?Mt:0},Nt=()=>{const e=a.moment;if(e.state!=="done"){e.state="done";try{sessionStorage.setItem(W,"1")}catch{}h.removeAttribute("data-hs-ink"),setTimeout(()=>{h.removeAttribute("data-hs-sweep"),h.removeAttribute("data-hs-gild")},900)}},Bt=e=>e<=0?0:e>=1?1:e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2,Jt=(e,r,o)=>[Math.max(0,Math.min(1,e/r)),Math.max(0,Math.min(1,(e-r)/o)),Math.max(0,Math.min(1,(e-r-o)/r)),Math.max(0,Math.min(1,(e-2*r-o)/o))],se=(e,r,o)=>e<=r?[10+r-e,10]:e<=r+o?[10,10+(e-r)]:e<=2*r+o?[10+(e-r-o),10+o]:[10+r,10+o-(e-2*r-o)];function Ee(e,r,o){const s=D;if(!a.scan||!a.fw)return;const p=a.fw,C=a.fh,x=2*(p+C),j=Jt(e*x,p,C),E=Jt(Math.min(e,r)*x,p,C),B=j.map(w=>w.toFixed(3)).join()+"|"+E.map(w=>w.toFixed(3)).join()+"|"+(o?1:0);B!==a.frameKey&&(a.frameKey=B,G("frame",()=>{for(let w=0;w<4;w++)s.style.setProperty("--p"+(w+1),j[w].toFixed(4)),s.style.setProperty("--g"+(w+1),E[w].toFixed(4));if(st.style.setProperty("--g1",E[0].toFixed(4)),st.style.setProperty("--gd",Math.round(E[0]*p+150)+"px"),o&&e<1){const[w,et]=se(e*x,p,C);s.style.setProperty("--pen-x",w.toFixed(1)+"px"),s.style.setProperty("--pen-y",et.toFixed(1)+"px")}else s.style.removeProperty("--pen-x"),s.style.removeProperty("--pen-y")}))}const Et=e=>e?[e.x,e.y-(bt(e.sc)-e.st0),e.w,e.h]:M;let $e=u(),be=-1,Ut=null;function _t(){const e=u();if(a.vals&&e-a.lastF<4)return a.vals;const r=Math.min(.1,(e-$e)/1e3);$e=e,a.lastF=e;const o=g(),s=o?18:(e-$)/1e3;a.scanAt==null&&Gt();const p=Et(a.hero),C=a.scan?Et(a.scan):p,x=a.moment;x.state==="wait"&&(o||window.__PMO_SIM__?(x.state="done",h.removeAttribute("data-hs-pre")):p[2]>1&&p[1]<innerHeight&&p[1]+p[3]>0&&(h.getAttribute("data-living-hero")==="gl"||e-$>2600)&&(x.state="run",x.t0=e,h.setAttribute("data-hs-ink",""),h.removeAttribute("data-hs-pre")));const j=Dt();(x.state==="run"||x.state==="stop")&&j>=Mt&&Nt(),(x.state==="run"||x.state==="stop")&&!x.swept&&j>2150&&(x.swept=!0,h.setAttribute("data-hs-sweep","")),a.share+=(a.shareT-a.share)*(o?1:1-Math.exp(-r/1.3)),Math.abs(a.share-a.shareCss)>.006&&(a.shareCss=a.share,G("rs",z),a.frameKey="");const E=x.state==="wait"?0:x.state==="done"?1:Bt(Math.min(1,j/1200));Ee(E,a.share,x.state==="run"||x.state==="stop");const B=x.state==="wait"?0:x.state==="done"?1:Bt(Math.max(0,Math.min(1,(j-1200)/800))),w=a.lamp,et=innerWidth,N=innerHeight;let gt=et*(.5+.44*Math.sin(s*.072)),at=N*(.42+.3*Math.sin(s*.101+1.1)),q=1-Math.exp(-r/1.1),Z=.9;p[2]>1&&p[1]+p[3]>0&&p[1]<N&&(at=p[1]+p[3]*(.5+.55*Math.sin(s*.113+.6))),!c&&e-w.moved<5e3&&(gt=w.tx,at=w.ty,q=1-Math.exp(-r/.16),Z=1),c&&(a.vel*=Math.exp(-r/.35),at=N*(.5-.35*a.vel)+N*.2*Math.sin(s*.09),Z=.7+.3*Math.min(1,Math.abs(a.vel)*2),e-w.tt<600&&(gt=w.tpx,at=w.tpy,q=1-Math.exp(-r/.08),Z=1)),o&&(gt=et*.34,at=N*.3,q=1,Z=.8),w.x+=(gt-w.x)*q,w.y+=(at-w.y)*q,w.w+=(Z-w.w)*(o?1:1-Math.exp(-r/.4));const ft=[w.x,w.y,c?150:160,w.w];if(!c){(!Ut||!Ut.isConnected)&&(Ut=t.querySelector("[data-sidebar]"));const H=Math.round(w.y/6)*6;if(Ut&&H!==be){be=H;const Ce=Ut;G("ly",()=>Ce.style.setProperty("--hs-ly",H+"px"))}}let i=M;a.shp&&p[2]>1&&(i=[p[0]+a.shp.dx,p[1]+a.shp.dy,a.shp.R,a.shp.mode]),a.dbg&&a.dbg.noSh&&(i=M);const y=!c&&e-w.moved<5e3&&p[2]>1&&w.tx>p[0]-140&&w.tx<p[0]+p[2]+140&&w.ty>p[1]-140&&w.ty<p[1]+p[3]+140;y||a.idlePhi==null?a.idlePhi=a.phi:a.idlePhi+=r*F/24;let T;o?T=-Math.PI/4:c?T=a.scrollY*.007+s*.21:i[2]>1?T=y?Math.atan2(w.y-i[1],w.x-i[0]):a.idlePhi:T=s*F/30;let ot=((T-a.phi)%F+F*1.5)%F-Math.PI;a.phi+=o?ot:ot*(1-Math.exp(-r/.22));let Ct=0,dt=a.phi;if(x.state==="run"||x.state==="stop"){const H=Math.max(0,Math.min(1,(j-2e3)/600));H>0&&H<1&&(Ct=Math.sin(Math.PI*H),dt+=Math.PI*Bt(H))}const St=(e-a.wave.t0)/1e3,le=a.side[2]>1?a.side[0]+a.side[2]*.5:0,kt=o||St>1.2?[0,0,0,0]:[et+120-Bt(St/1.2)*(et+120-le),(a.wave.small?.55:1)*Math.sin(Math.PI*Math.min(1,St/1.2)),a.wave.endY,0],it=X,Tt=it[0]*et+it[1]*N,Ht=o?[it[0],it[1],Tt*.42,.55]:[it[0],it[1],-300+s*155%1400,c?.85:.75],qt=s%11/11,It=o?[N*.3,.5,0,0]:[-260+qt*1.25*(N+520),Math.sin(Math.PI*Math.min(1,qt*1.25))*.9,0,0],Ft=a.focus,de=Ft.el&&!o?1:0;Ft.a+=(de-Ft.a)*(1-Math.exp(-r/.18)),a.vals={hero:p,sc:C,sh:i,lamp:ft,wv:kt,band:Ht,sun:It,bur:[dt,1,Ct,B],fc:Ft.rec?Et(Ft.rec):M,fa:Ft.a};const Kt=Math.round(dt*180/Math.PI%360*10)/10;if(Math.abs(Kt-pt)>.09){pt=Kt;const H=`rotate(${Kt}deg)`;G("sheen",()=>{xt.style.transform=H})}return(x.state==="run"||x.state==="stop")&&!x.gilt&&j>1150&&(x.gilt=!0,h.setAttribute("data-hs-gild",""),h.removeAttribute("data-hs-ink")),a.vals}const wt=e=>()=>_t()[e],_e=()=>{const e=h.getAttribute("data-living-hero");return e==="gl"||e==="still"||e==="paused"},xe={u_lamp:wt("lamp"),u_wave:wt("wv"),u_band:wt("band"),u_sun:wt("sun")},ye={...xe,u_side:()=>(_t(),a.side),u_navr:()=>a.navr,u_main:()=>a.main,u_hero:wt("hero"),u_skip:()=>[_e()?1:0,0,0,0],u_fc:wt("fc"),u_fa:wt("fa")};for(let e=0;e<Vt;e++)ye["u_c"+e]=()=>(_t(),Et(a.cards[e]));const ve={...xe,u_org:()=>{const e=_t().sc;return[e[0],e[1],e[2],e[3]]},u_sh:wt("sh"),u_bur:wt("bur"),u_leaf:()=>{const e=_t().sc;return[e[0],e[1],0,0]}};["u_pv","u_pc","u_ps","u_pt"].forEach((e,r)=>{ve[e]=()=>(_t(),Et(a.pads[r]))});try{window.__pmoHashiya={dbg:e=>{a.dbg=e},vals:()=>({..._t(),side:a.side,main:a.main,cards:a.cards.map(Et),pads:a.pads.map(Et),shp:a.shp,moment:a.moment.state,share:a.share,nScan:a.nScan,scanMs:Math.round(a.scanMs||0)})}}catch{}const pe=we({where:"app",fragment:Ae(c),uniforms:ye,still:18,fallback:"#EFE6D3",scale:c?.4:.42,budget:c?22e4:9e5});if(we({where:"hero",fragment:Me(c),uniforms:ve,still:18,scale:"device"}),Y(50),setInterval(()=>{!t.hidden&&u()-a.lastF>1500&&_t()},1e3),a.onScan=()=>{if(!c||!pe)return;const e=a.side[2]>1;e!==a.drawer&&(a.drawer=e,e?pe.pause():pe.resume())},setInterval(()=>{if(t.hidden)return;const e=a.vals;if(e)for(const r of a.cards){const o=Et(r),s=Math.max(o[0]-e.lamp[0],0,e.lamp[0]-o[0]-o[2]),p=Math.max(o[1]-e.lamp[1],0,e.lamp[1]-o[1]-o[3]),C=(o[0]+o[2]/2)*e.band[0]+(o[1]+o[3]/2)*e.band[1]-e.band[2],x=C-1400,j=(Math.exp(-C*C/(170*170))+Math.exp(-x*x/(170*170)))*e.band[3]*.8,E=Math.round(Math.min(1,Math.exp(-(s*s+p*p)/(200*200))*e.lamp[3]+j)*3)/3,B=`rgba(${Math.round(201+41*E)},${Math.round(154+59*E)},${Math.round(46+92*E)},${(.5+.45*E).toFixed(2)})`;r.edge!==B&&(r.edge=B,r.el.style.setProperty("--edge",B))}},500),!c){let e=0;const r=()=>{e=0;for(const x of t.querySelectorAll(".hs-bead"))(!x.__src||!x.__src.isConnected)&&x.remove();const o=t.querySelector(".recharts-area-curve, .recharts-line-curve"),s=o&&o.closest(".recharts-wrapper");if(!o||!s||!o.getAttribute("d"))return;let p=s.querySelector(":scope > .hs-bead");p||(p=t.createElement("i"),p.className="hs-bead",p.setAttribute("aria-hidden","true"),s.appendChild(p),p.__src=o,p.addEventListener("animationend",()=>p.classList.remove("hs-go")));const C=o.getAttribute("d");p.__d!==C&&(p.__d=C,p.style.offsetPath=`path("${C}")`)};new MutationObserver(()=>{e||(e=setTimeout(r,900))}).observe(t.body,{childList:!0,subtree:!0}),setInterval(()=>{if(t.hidden||g())return;const o=t.querySelector(".hs-bead");o&&!o.classList.contains("hs-go")&&o.classList.add("hs-go")},16e3)}}export{Ue as __hashiya,He as default};
