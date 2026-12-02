import{a as mt,c as xt,l as vt,e as ft,b as ot,G as st}from"./kit2-C-Hai3bg.js";import{af as tt,ae as it}from"./index-ySXGsBiH.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const bt=Array.from({length:8},(c,t)=>`uniform vec4 u_t${t};`).join(""),wt="vec2 trail(float d){ d = clamp(d, 0., 15.); vec2 s = vec2(0.);"+Array.from({length:16},(c,t)=>`s += u_t${t>>1}.${t&1?"zw":"xy"} * max(0., 1. - abs(d - ${t}.));`).join("")+" return s; }",pt=`
uniform vec3 u_light; uniform vec2 u_org; uniform vec2 u_eye; uniform vec2 u_ph; uniform float u_share;
uniform vec4 u_wave; uniform float u_still; uniform float u_hand;
${bt}
${wt}
vec2 css(vec2 p){ return vec2(p.x / u_dpr, (u_res.y - p.y) / u_dpr) + u_org; }
float WK_ = 0., MV_ = 0.; vec2 TP_ = vec2(-9999.), DIR_ = vec2(1., 0.);
// the face tilt toward the trail: a tile d cells from the live pointer turns to where it was d x 40 ms ago, with a
// little overshoot. Only the hand tilts the tiles (u_hand); at rest only the light moves.
vec2 tiltAt(vec2 cc, float S){
  vec2 P0 = u_t0.xy;
  float d = (abs(cc.x - P0.x) + abs(cc.y - P0.y)) / 52.;
  vec2 tp = trail(d), tq = trail(d + 3.);
  tp += (tp - tq) * .4;
  vec2 v = tp - cc; float r = length(v);
  float mv = clamp(length(tp - tq) / (S * .7), 0., 1.);
  WK_ = exp(-r * r / (S * S * 1.1)) * mv * u_light.z * u_hand;
  MV_ = mv * u_light.z * u_hand; TP_ = tp; DIR_ = length(tp - tq) > .5 ? normalize(tp - tq) : vec2(1., 0.);
  return v / (S * 3.3) * exp(-r / (S * 4.0)) * u_light.z * u_hand;
}
// the normal a face needs to throw the lamp straight at the eye
vec2 glintN(vec2 cc){ vec3 Lc = normalize(vec3(u_light.xy - cc, 230.)), Vc = normalize(vec3(u_eye - cc, 1100.)), Hc = normalize(Lc + Vc); vec2 t = Hc.xy / Hc.z; float m = length(t); return m > .34 ? t * (.34 / m) : t; }
// the glint wave. Page change (u_wave.w = 1): a front leaves the active item and travels one 52 px cell per 40 ms. At
// rest (w = 0): a single gleam walks the frieze, one cell per 150 ms.
float wSpd(){ return u_wave.w > .5 ? .040 : .150; }
float wDur(){ return u_wave.w > .5 ? 2.4 : 6.6; }
float waveAt(vec2 cc){
  if (u_wave.z > wDur() || u_wave.w < .5) return 0.;
  float dg = (abs(cc.x - u_wave.x) + abs(cc.y - u_wave.y)) / 52.;
  float f = u_wave.z / .040;
  return exp(-(dg - f) * (dg - f) / 1.6) * (1. - smoothstep(1.6, 2.4, u_wave.z));
}
`,$t=`
uniform vec4 u_kiln;
float HT = 0., FL = 0.;
void kilnAt(float rank, float ga){
  float t = u_kiln.x, st = rank * 1.9;
  HT = (t < 0. || t > 8.) ? 0. : exp(-pow((t - st + .05) / .20, 2.));
  FL = (t < 0. || t > 8.) ? 0. : ga * step(st, t) * exp(-max(t - st, 0.) * 5.);
}
vec3 light(vec2 pc, vec2 cc, float S, float ga, float hv, float LR){
  vec2 q0 = (pc - cc) / (S * .5) * vec2(1., -1.);
  float e = 1. - max(abs(q0.x), abs(q0.y));
  float face = smoothstep(.03, .14, e);
  vec2 tl = tiltAt(cc, S) + (vec2(h21(cc * .37), h21(cc * .71 + 3.)) - .5) * .05;
  float wv = waveAt(cc);
  float gw = clamp(max(WK_, wv), 0., 1.);
  tl = mix(tl, glintN(cc), gw * .6);
  // the glint: a bar of light glancing across the face in the direction the hand (or the wave) travels
  vec2 dq = vec2(DIR_.x, -DIR_.y);
  float al = dot(TP_ - cc, DIR_) / (S * .5), pe = dot(TP_ - cc, vec2(-DIR_.y, DIR_.x)) / (S * .5);
  float gb = exp(-pow(dot(q0, dq) - al * .8, 2.) / .06) * MV_ * exp(-pe * pe / 3.);
  if (u_wave.z < wDur()) { vec2 wd = normalize(cc - u_wave.xy + 1e-3), wq = vec2(wd.x, -wd.y);
    float f = u_wave.z / wSpd(), dg = (abs(cc.x - u_wave.x) + abs(cc.y - u_wave.y)) / 52.;
    gb = max(gb, exp(-pow(dot(q0, wq) - (f - dg) * 1.6, 2.) / .12) * (1. - smoothstep(wDur() - 1., wDur(), u_wave.z)) * (u_wave.w > .5 ? 1. : .70)); }
  vec2 t2 = vec2(tl.x, -tl.y);
  // a shallow cushion: the reflection slides across the face as the light moves
  vec3 N = normalize(vec3(tl + vec2(q0.x, -q0.y) * .24, 1.));
  vec3 V = normalize(vec3(u_eye - pc, 1100.));
  vec3 Lp = normalize(vec3(u_light.xy - pc, 150.));
  vec2 dl = pc - u_light.xy;
  float lampF = u_light.z * exp(-dot(dl, dl) / (LR * LR));
  vec3 Hp = normalize(Lp + V), Lk = normalize(vec3(-.50, -.62, .60)), Hk = normalize(Lk + V);
  float hP = max(dot(N, Hp), 0.), hK = max(dot(N, Hk), 0.);
  float spP = (pow(hP, 70.) * .85 * (.45 + .55 * u_hand) + pow(hP, 12.) * .16) * lampF;
  float spK = pow(hK, 50.) * .16 * (1. - u_still * .3);
  vec3 R = reflect(-V, N);
  float sa = 6.2831853 * u_ph.y;
  // the courtyard window in the glaze (tall, with mullions, sliding with the sun over 90 s)
  float wx = R.x - .30 * sin(sa + 1.3);
  float win = smoothstep(.25, .17, abs(wx)) * smoothstep(-.28, -.38, R.y) * smoothstep(-.74, -.64, R.y);
  win *= .45 + .55 * smoothstep(.03, .07, abs(fract(wx * 2.4 + .5) - .5));
  // a slow sheen that drifts along the frieze (the glaze is never dead, even with no lamp near)
  float sh = exp(-pow((pc.x * .8 + pc.y * .35 - u_ph.x * 2600. + 600.) / 120., 2.)) + exp(-pow((pc.x * .8 + pc.y * .35 - u_ph.x * 2600. + 1900.) / 120., 2.));
  vec3 g = vec3(1., .96, .88) * (spP + spK) + vec3(.82, .90, 1.) * win * .22 + vec3(1., .94, .82) * (gb * .50 + FL * .55)
         + vec3(.55, .72, .82) * sh * .13 * (1. - u_still) + vec3(.40, .55, .70) * gw * .05;
  // unfired slip: matte, the lamp reads only as a faint warm pool and the glint as a whisper
  float dP = max(dot(normalize(vec3(tl + vec2(q0.x, -q0.y) * .10, 1.)), Lp), 0.);
  float pk = LR < 200. ? 1.9 : 1.;   // phones: a stronger pool on the slip, so the small frieze still breathes
  vec3 m = vec3(.62, .52, .40) * (.15 * pk * dP * lampF) + vec3(.80, .70, .55) * gb * .07 + vec3(.45, .55, .70) * sh * .035 * pk * (1. - u_still);
  vec3 c = mix(m, g, ga) * face;
  // the kiln front: heat runs through the joints of every tile once (an ember rim, never a muddy fill)
  float rim = 1. - smoothstep(.0, .20, e);
  c += vec3(1., .62, .26) * HT * (.42 * rim + .05);
  return c;
}
`,kt=c=>(c?`#define PHONE
`:"")+st+pt+$t+`
uniform vec3 u_g; uniform vec4 u_pd;
float glazedAt(float ci){ return step(abs(ci + .5 - u_g.y * .5), u_g.z * .5 - .01); }
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p); vec2 hp = pc - u_org;
  float W = u_res.x / u_dpr, Hh = u_res.y / u_dpr, S = max(u_g.x, 8.), nc = max(u_g.y, 1.);
  vec3 col = vec3(0.);
#ifdef PHONE
  float y0 = 10.;
  if (hp.y > y0 && hp.y < y0 + 2. * S) {
    vec2 cell = vec2(floor(hp.x / S), floor((hp.y - y0) / S));
    vec2 cc = u_org + vec2((cell.x + .5) * S, y0 + (cell.y + .5) * S);
    float ga = glazedAt(cell.x);
    kilnAt(abs(cell.x + .5 - nc * .5) / (nc * .5), ga);
    col = light(pc, cc, S, ga, h21(cell + 3.1), 150.);
  } else if (hp.y > y0 + 2. * S + 10.) {
    vec2 dl = (pc - u_light.xy - vec2(0., 150.)) * vec2(1., .8);
    col = vec3(.060, .064, .072) * u_light.z * exp(-dot(dl, dl) / (200. * 200.));
  }
#else
  bool top = hp.y < S, bot = hp.y > Hh - S;
  if (top || bot) {
    float ci = floor(hp.x / S);
    vec2 cc = u_org + vec2((ci + .5) * S, top ? S * .5 : Hh - S * .5);
    float ga = glazedAt(ci);
    kilnAt(abs(ci + .5 - nc * .5) / (nc * .5), ga);
    col = light(pc, cc, S, ga, h21(vec2(ci, top ? 0. : 3.) + 3.1), 240.);
  } else {
    // behind the smoked glass the lamp is only a breath
    vec2 dl = (pc - u_light.xy) * vec2(1., 1.6);
    col = vec3(.044, .048, .054) * u_light.z * exp(-dot(dl, dl) / (300. * 300.));
  }
  // the rosette cartouche in the divider column (crisp in CSS; here only its glaze catches the light)
  if (u_pd.z > 0.) {
    vec2 dc = css(u_pd.xy + u_pd.zw * .5);
    float Sd = 52.;
    vec2 d = abs(pc - dc);
    if (max(d.x, d.y) < Sd * .5) { kilnAt(0., 1.); col = light(pc, dc, Sd, 1., .37, 240.); }
  }
#endif
  gl_FragColor = vec4(col + dither(), 1.);
}`,yt=st+pt+`
uniform vec4 u_navr; uniform vec4 u_last; uniform vec4 u_act;
vec3 wall(vec2 sp, vec2 pc){
  // lime plaster burnished over brick: the coursing shows through only as a whisper
  float ch = 9., bl = 30., aa = .8 / u_dpr;
  float row = floor(sp.y / ch);
  float bx = (sp.x + mod(row, 2.) * bl * .5) / bl;
  vec2 f = vec2(fract(bx) * bl, fract(sp.y / ch) * ch);
  float ed = min(min(f.x, bl - f.x), min(f.y, ch - f.y));
  float joint = 1. - smoothstep(.55 - aa, .55 + aa, ed);
  vec3 c = vec3(.100, .066, .056) * (.90 + .16 * fbm(sp * vec2(.012, .02) + 3.)) * (.97 + .05 * vn(sp * .35));
  c *= 1. - .07 * joint;
  vec2 dl = pc - u_light.xy;
  float lampN = u_light.z * exp(-dot(dl, dl) / (170. * 170.));
  c *= 1. + .45 * lampN;
  float sy = fract(u_ph.x) * (u_res.y / u_dpr + 600.) - 300.;
  c *= 1. + .08 * exp(-pow((sp.y - sy + sp.x * .5) / 160., 2.)) * (1. - u_still);
  return c;
}
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p); vec2 sp = pc - u_org;
  vec3 col = wall(sp, pc);
  if (u_wave.z < 2.4 && u_wave.w > .5 && u_act.z > 0.) {
    float dg = length(pc - u_wave.xy) / 52.; float f = u_wave.z / .040;
    col *= 1. + .22 * exp(-(dg - f) * (dg - f) / 2.) * (1. - smoothstep(.8, 1.6, u_wave.z));
  }
  float navTop = (u_res.y - (u_navr.y + u_navr.w)) / u_dpr, navBot = (u_res.y - u_navr.y) / u_dpr;
  float lastBot = u_last.z > 0. ? (u_res.y - u_last.y) / u_dpr : navBot;
  bool inNav = u_navr.z > 0. && sp.y > navTop && sp.y < min(navBot, lastBot + 4.);
  // the wall behind the navigation never gets light enough to trouble its text
  col = min(col, vec3(inNav ? .17 : .21, inNav ? .11 : .13, inNav ? .085 : .10));
  gl_FragColor = vec4(col + dither(), 1.);
}`,ut=12,_t=Array.from({length:ut},(c,t)=>`uniform vec4 u_c${t};`).join(""),zt=Array.from({length:ut},(c,t)=>`card(p, u_c${t}, ld, occ, rim, inC);`).join(""),At=c=>(c?`#define PHONE
`:"")+st+pt+`
uniform vec4 u_side; uniform float u_desk;
${_t}
void card(vec2 p, vec4 r, vec2 ld, inout float occ, inout float rim, inout float inC){
  if (r.z <= 0.) return;
  vec2 c = r.xy + r.zw * .5, hb = r.zw * .5;
  float s = sdBox(p - c, hb - 12. * u_dpr) - 12. * u_dpr;
  if (s < 0.) { inC = 1.; return; }
  float sc = s / u_dpr;
  float s2 = (sdBox(p - c + ld * 3.5 * u_dpr, hb - 12. * u_dpr) - 12. * u_dpr) / u_dpr;
  occ = max(occ, (1. - smoothstep(0., 3., sc)) * .60);
  occ = max(occ, (1. - smoothstep(-2., 9., s2)) * .40);
  vec2 nrm = normalize(p - c - clamp(p - c, -hb + 12. * u_dpr, hb - 12. * u_dpr) + 1e-4);
  rim = max(rim, exp(-abs(sc - 3.) / 1.4) * max(0., dot(nrm, -ld)));
}
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p);
  vec3 page = vec3(.024, .063, .122);
  if (u_desk > .5 && u_side.z > 0. && p.x <= u_side.x + u_side.z + 1.) { gl_FragColor = vec4(page, 1.); return; }
  // large dark glazed tiles, read only by the light on their domes and a soft grout shadow
  float S = 96.;
  vec2 cell = floor(pc / S), cc = (cell + .5) * S;
  float hv = h21(cell + 1.3);
  vec2 q = (pc - cc) / (S * .5) * vec2(1., -1.);
  vec2 tl = tiltAt(cc, S) * 1.25;
  float wv = waveAt(cc);
  tl = mix(tl, glintN(cc), clamp(max(WK_, wv * .8), 0., 1.));
  float e = 1. - max(abs(q.x), abs(q.y));
  vec3 N = normalize(vec3(tl + vec2(q.x, -q.y) * .22 + (vec2(hv, fract(hv * 7.3)) - .5) * .06, 1.));
  vec3 Lp = normalize(vec3(u_light.xy, 300.) - vec3(pc, 0.));
  vec3 Hp = normalize(Lp + normalize(vec3(u_eye - pc, 1100.)));
  float sp = pow(max(dot(N, Hp), 0.), 18.) * u_light.z;
  float band = exp(-pow((pc.x * .55 + pc.y - (fract(u_ph.x) * 2.4 - .7) * (u_res.y / u_dpr + 900.)) / 300. + (N.x + N.y) * 2.5, 2.));
  vec3 col = vec3(.034, .070, .140) * (.86 + .26 * hv) * (.93 + .14 * vn(pc * .02 + hv * 9.));
  col += vec3(.14, .26, .36) * (sp * .18 + wv * .16) + vec3(.06, .10, .15) * band * .50;
  col *= .80 + .20 * smoothstep(0., .14, e);
  col = mix(col, vec3(.012, .022, .042), 1. - smoothstep(.0, .045, e));
  vec2 ld = normalize(u_light.xy - pc + vec2(0., -200.) + 1e-3);
  float occ = 0., rim = 0., inC = 0.;
  ${zt}
  col *= 1. - occ;
  col += vec3(.36, .70, .70) * rim * .16;
  vec3 lin = col * col; float Y = dot(lin, vec3(.2126, .7152, .0722));
  if (Y > .034) col *= sqrt(.034 / Y);
  if (inC > .5) col = page;
  gl_FragColor = vec4(col + dither(), 1.);
}`,L={cream:"#EAE0C6",creamL:"#FBF5E6",lapis:"#1A338E",lapisL:"#3A5CC4",turq:"#16807C",turqL:"#3FB3AA",ochre:"#B07A1C",ochreL:"#E3B158",line:"#120A07",grout:"#080506"},ht=c=>+c.toFixed(2);function G(c,t,b){const d=b*Math.SQRT1_2,z=b-d,g=[];for(let s=0;s<4;s++)for(const[p,h]of[[b,0],[d,z],[d,d],[z,d]]){const[u,A]=s===0?[p,h]:s===1?[-h,p]:s===2?[-p,-h]:[h,-p];g.push(`${ht(c+u)},${ht(t+A)}`)}return`M${g.join("L")}Z`}function nt(c){const t=[[0,0],[100,0],[0,100],[100,100]],b=[[50,0],[0,50],[100,50],[50,100]],d=(g,s,p,h)=>`<path d='M${g-10} ${s}L${g} ${s-10}L${g+10} ${s}L${g} ${s+10}Z' fill='${p}' ${h}/>`;if(c){const g=`stroke='${L.line}' stroke-width='1.7' stroke-linejoin='round'`,s=(p,h,u,A=.36,T=.3)=>`<radialGradient id='${p}' cx='${A}' cy='${T}' r='.80'><stop offset='0' stop-color='${u}'/><stop offset='.66' stop-color='${h}'/></radialGradient>`;return`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs>${s("s",L.lapis,L.lapisL)}${s("t",L.turq,L.turqL,.28,.22)}${s("w",L.cream,L.creamL)}${s("o",L.ochre,L.ochreL)}<linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.14'/><stop offset='.45' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.26'/></linearGradient></defs><rect width='100' height='100' fill='url(#t)'/><path d='${G(51,51.6,46)}' fill='#02060F' fill-opacity='.30'/><path d='${G(50,50,46)}' fill='url(#s)' ${g}/><path d='${G(51,51.4,24)}' fill='#000' fill-opacity='.30'/><path d='${G(50,50,24)}' fill='url(#w)' ${g}/><path d='${G(50,50,9)}' fill='url(#o)' ${g}/>${t.map(([p,h])=>d(p,h,"url(#o)",g)).join("")}${b.map(([p,h])=>`<circle cx='${p}' cy='${h}' r='3.1' fill='${L.lapis}' ${g}/>`).join("")}<rect width='100' height='100' fill='url(#h)'/><path d='M1.3 98.7V1.3H98.7' fill='none' stroke='#fff' stroke-opacity='.20' stroke-width='1.2'/><rect x='.45' y='.45' width='99.1' height='99.1' fill='none' stroke='${L.grout}' stroke-width='.9'/></svg>`}const z="stroke='#5E5546' stroke-width='1.1' stroke-linejoin='round'";return`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs><linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.05'/><stop offset='1' stop-color='#000' stop-opacity='.26'/></linearGradient></defs><rect width='100' height='100' fill='#131A28'/><path d='${G(50,50,46)}' fill='#18203A' ${z}/><path d='${G(50,50,24)}' fill='#1C2642' ${z}/><path d='${G(50,50,9)}' fill='#131A28' ${z}/>${t.map(([g,s])=>d(g,s,"#1B2131",z)).join("")}<rect width='100' height='100' fill='url(#h)'/><path d='M1.3 98.7V1.3H98.7' fill='none' stroke='#fff' stroke-opacity='.05' stroke-width='1.2'/><rect x='.45' y='.45' width='99.1' height='99.1' fill='none' stroke='#04060B' stroke-width='1.2'/></svg>`}function Ft(){return`<svg xmlns='http://www.w3.org/2000/svg' width='62' height='62' viewBox='0 0 62 62'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#F2CE7E'/><stop offset='.5' stop-color='#C2913F'/><stop offset='1' stop-color='#7E5A22'/></linearGradient></defs><rect x='.5' y='.5' width='61' height='61' rx='2' fill='#07101F' stroke='url(#g)' stroke-width='1'/><rect x='2.5' y='2.5' width='57' height='57' fill='none' stroke='url(#g)' stroke-width='2.4'/>${nt(!0).replace("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>","<svg x='5' y='5' width='52' height='52' viewBox='0 0 100 100'>")}</svg>`}let et=null;function Dt(){if(et)return et;const c="kashi",t=`html[data-theme="${c}"]`,b="#06101F",d="#0B1830",z="#0F1F3B",g="#142748",s="#0E1C36",p="#19110E",h="#F2E4D4",u="#CDB29E",A="#F1ECE0",T="#D6CFBF",R="#B7BECB",J="#A5ACBC",F="#3CCBC4",e="#5ED8D2",x="#D9A441",at="#B0802A",D="#04201F",B="cubic-bezier(.3,1.3,.5,1)",K="cubic-bezier(.16,1,.3,1)",y=i=>`rgba(230,216,182,${i})`,v=i=>`rgba(60,203,196,${i})`,rt=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div`,V=i=>`${t} [data-tour="kpi-strip"] > div > div${i}, ${t} [data-tour="health-cards"] > div > div${i}`,q=`${t} div:has(> [data-tour="detail-hero"])`,N={fontFamily:"'Inter Tight', 'Inter', sans-serif",fontWeight:560,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},O="inset 0 1px 0 rgba(255,255,255,.07), inset 0 -1px 0 rgba(0,0,0,.45), 0 10px 26px -18px rgba(0,0,0,.9)",Y="inset calc(var(--kz-lx, 0) * 1px) calc(var(--kz-ly, -1) * 1px) 0 rgba(150,235,228,.30)",X=tt("<svg xmlns='http://www.w3.org/2000/svg' width='60' height='18' viewBox='0 0 60 18'><rect width='60' height='18' fill='#19110E'/><path d='M0 .25h60M0 9.25h60M.25 0v9M30.25 0v9M15.25 9v9M45.25 9v9' stroke='#140C0A' stroke-width='.5'/></svg>"),I=tt(nt(!0)),S=tt(nt(!1)),a=tt(Ft()),o=i=>tt(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='10' viewBox='0 0 14 10'><rect width='14' height='10' fill='${i?"#0B0D14":"#0C111B"}'/><path d='M7 2.2 L12.6 5 L7 7.8 L1.4 5Z' fill='${i?"#1E3A9C":"#1A2236"}' stroke='${i?"#05060A":"#3A3830"}' stroke-width='.5'/><path d='M7 3.6 L9.8 5 L7 6.4 L4.2 5Z' fill='${i?"#3FB3AA":"#222C44"}'/><rect y='0' width='14' height='.8' fill='#C29A4E'/><rect y='9.2' width='14' height='.8' fill='#8A6A33'/></svg>`),r=o(!0),n=o(!1),m="linear-gradient(90deg, #E9C27A 0 1px, #8A6526 1px 2px, rgba(0,0,0,.45) 2px 4px, transparent 4px calc(100% - 4px), rgba(0,0,0,.45) calc(100% - 4px) calc(100% - 2px), #8A6526 calc(100% - 2px) calc(100% - 1px), #E9C27A calc(100% - 1px))";return et={key:c,name:"Kashi",mode:"dark",group:"2.0",blurb:"A living frieze of Lahore star tiles that catches the light as you move. The glazed tiles show the share of projects approved.",swatch:{side:p,page:b,hero:"#0A1428",accent:F,line:x},fonts:[it("Readex Pro","v2/kashi-readex.woff2","160 700"),it("Inter Tight","v2/inter-tight.woff2","100 900"),it("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:"'Readex Pro', 'Inter', sans-serif",mono:"'JetBrains Mono', 'IBM Plex Mono', monospace"},type:{display:{fontWeight:600,letterSpacing:"-0.01em"},h1:{fontWeight:600,letterSpacing:"-0.01em"},h2:{fontWeight:600,letterSpacing:"-0.01em"},metricXL:N,metric:N,metricSm:N,label:{fontFamily:"'Readex Pro', 'Inter', sans-serif",fontWeight:600,fontSize:10.5,letterSpacing:"0.08em"}},r:{sm:4,md:8,lg:10,xl:14},brand:{blue:F,blueBright:e,gold:x,goldDeep:at,goldText:x,blueText:F,navy:"#0B1830",navyDeep:b},data:{positive:"#5FD3B0",info:"#7AA7FF",warning:"#F0B44C",danger:"#FF6B6B",neutral:"#A3AABA",violet:"#B39AFF",cyan:"#66D9F2"},tokens:{page:b,pageAlt:b,surface:d,surfaceRaised:z,surfaceHi:g,surfaceFloat:s,surfaceOver:s,glass:d,sidebar:p,sidebarFg:h,sidebarFgSoft:u,sidebarFgOn:"#FFFFFF",sidebarName:"#FFFFFF",sidebarBorder:"rgba(242,228,212,.12)",sidebarHover:"rgba(242,228,212,.06)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(6,16,31,.74)",border:y(.08),borderStrong:y(.15),borderAccent:v(.45),text:A,textSoft:T,muted:R,dim:J,onAccent:D,inputBg:"#0A1629",inputBorder:y(.16),inputFocus:F,rowAlt:"transparent",rowHover:v(.07),rowActive:v(.12),shadowSm:"inset 0 1px 0 rgba(255,255,255,.06)",shadow:O,shadowLg:`${O}, 0 24px 48px -24px rgba(0,0,0,.9)`,glowSoft:i=>`0 0 0 1px ${i}88, inset 0 1px 0 rgba(255,255,255,.08)`,glowRingHover:i=>`0 0 0 1.5px ${i}, 0 0 0 4px ${i}22, inset 0 1px 0 rgba(255,255,255,.10)`,wash:"16",washStrong:"28",badge:"24",ring:"55",glow:"40",goldText:x,cursorLight:v(.05),cursorLightHero:"transparent",ambient:"none",hero:"rgba(8,20,40,.62)",heroBorder:y(.14),heroFg:A,heroFgSoft:T,heroFgMuted:R,heroFgDim:J,heroDivider:"transparent",heroAccent:"#F6EEDC",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:F,blueBright:e,gold:x},css:xt(c,{tip:s,navActive:"linear-gradient(180deg, #16305A, #0F2347)",navShadow:`inset 0 0 0 1px ${v(.42)}, inset 0 1px 0 rgba(255,255,255,.14), 0 6px 16px -10px rgba(0,0,0,.9)`,navOn:"#FFFFFF",rail:x,railGlow:"0 0 10px rgba(217,164,65,.6)",tile:`radial-gradient(circle at 35% 30%, ${e}, #1E8F8A)`,tileExtra:`box-shadow: inset 0 0 0 1px rgba(255,255,255,.25), 0 0 0 2px ${x}55 !important;`,icon:D,hoverIcon:"#FFFFFF",hoverTile:"rgba(242,228,212,.07)",tabOn:e,tabArt:`background: ${n} 0 0 / 14px 10px repeat-x, ${p};`})+`
${t} body { background: ${b} !important; }
${t} .pmo-grid { display: none !important; }
${t} body, ${t} table { font-variant-numeric: tabular-nums; }
${t} ::selection { background: ${v(.35)}; color: #FFFFFF; }
${vt(c,{see:{shell:"transparent",page:"rgba(6,16,31,.30)"},tilt:!1})}
${ft(c,{rise:10,ms:480,step:40,ease:B})}
/* KPI cards rise diagonally from the top-left by grid position (two tiers of the same wave) */
${[1,2,3,4,5,6,7,8].map(i=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${i}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-child(${i}) { animation-delay: ${(i-1)*40}ms; }`).join(`
`)}
canvas.pmo-living-app, canvas.pmo-living-hero, canvas.pmo-living-sidebar { animation: kzFade .6s ease-out backwards; }
${t}[data-enter-kind="tab"] [data-tour="hero"] > .pmo-scan { animation: none !important; }
@keyframes kzFade { from { opacity: 0; } }

/* ── sidebar: fired brick (drawn live on computers; the crisp brick under it is the fallback and the phone drawer) ── */
${t} [data-sidebar] { background: ${X} 0 0 / 60px 18px, ${p} !important; box-shadow: 1px 0 0 rgba(0,0,0,.6), 2px 0 0 rgba(217,164,65,.10) !important; border-right: 0 !important; }
${t} [data-sidebar] > [data-tour="brand"] { padding-bottom: 48px !important; border-bottom-color: rgba(0,0,0,.5) !important; }
${t} [data-sidebar] > [data-tour="brand"]::after, ${t} [data-sidebar] > [data-tour="brand"]::before {
  content: ""; position: absolute; left: 0; right: 0; bottom: 9px; height: 26px; pointer-events: none; background: ${S} 0 0 / var(--kz-sw, 26px) 26px repeat-x; }
${t} [data-sidebar] > [data-tour="brand"]::after { box-shadow: 0 -3px 0 -2px ${x}99, 0 3px 0 -2px ${x}99; }
${t} [data-sidebar] > [data-tour="brand"]::before { z-index: 1; background: linear-gradient(100deg, transparent 42%, rgba(255,250,235,.55) 50%, transparent 58%) -80% 0 / 45% 100% no-repeat, ${I} 0 0 / var(--kz-sw, 26px) 26px repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-sg, 13px))); animation: kzCourseGlint 13s ease-in-out 2s infinite; }
@keyframes kzCourseGlint { 0%, 82% { background-position: -80% 0, 0 0; } 100% { background-position: 180% 0, 0 0; } }
${t} [data-sidebar] [data-nav] { border-radius: 9px !important; position: relative; transition: background .2s ease, color .2s ease !important; }
${t} [data-sidebar] [data-nav] > div { border-radius: 7px !important; transition: box-shadow .35s ${B}, background .25s ease !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: inset 0 0 0 1px ${v(.55)}, 0 0 0 3px ${v(.12)} !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"], ${t} [data-sidebar] > button[title$="sidebar"] { background: #2C1914 !important; border-color: rgba(242,228,212,.28) !important; color: ${h} !important; box-shadow: 0 0 0 3px rgba(20,8,4,.7) !important; }
${t} [data-tour="account-tools"] { border-top-color: rgba(0,0,0,.45) !important; box-shadow: inset 0 1px 0 rgba(242,228,212,.06); }
${t} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${e}, #1E8F8A) !important; color: ${D} !important; box-shadow: 0 0 0 2px #1A0A05, 0 0 0 3px ${x}88 !important; font-weight: 700 !important; }
${t} [data-role-label] { color: #B4F3EE !important; background: ${v(.12)} !important; border-color: transparent !important; box-shadow: inset 0 0 0 1px ${v(.35)}; }
${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${F} !important; color: ${D} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${F} !important; color: ${D} !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"] { background: ${x} !important; opacity: 1 !important; }
${t} [data-topbar] span[style*="width: 11px"] { background: ${F} !important; opacity: 1 !important; }
${t} #pmo-bottom-tabs .pmo-ico-glow, ${t} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(20,8,4,.55) !important; color: ${u} !important; }

/* ── top bar: cobalt-night glass (no blur over the living layer), an ochre hairline ── */
${t} [data-topbar] { border-bottom: 1px solid ${y(.1)} !important; box-shadow: inset 0 -1px 0 rgba(0,0,0,.35), 0 1px 0 rgba(217,164,65,.08) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-tour="page-title"] { font-weight: 600 !important; letter-spacing: -0.01em !important; }

/* ── the dashboard header: friezes above and below, the figures on smoked glass between ── */
${t} [data-tour="hero"] { border-color: ${y(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 40px -24px rgba(0,0,0,.9) !important; }
@media (min-width: 720px) {
  ${t} [data-tour="hero"] { padding-top: 88px !important; padding-bottom: 88px !important; }
  ${t} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { width: 62px !important; align-self: center !important; height: 62px; margin: 0 -10px; background: ${a} 50% 50% / 62px 62px no-repeat !important;
    filter: drop-shadow(0 6px 10px rgba(0,0,0,.55)); }
  /* the friezes are crisp SVG tiles laid edge to edge (--kz-S = the width / a whole number of tiles), each with a border
     course of lozenges between gilt rules; the smoked glass between them carries the figures */
  ${t} [data-tour="hero"] > .pmo-scan {
    background: linear-gradient(90deg, rgba(3,6,12,.55), transparent 22%, transparent 78%, rgba(3,6,12,.55)) 0 0 / 100% var(--kz-S, 60px) no-repeat,
      linear-gradient(90deg, rgba(3,6,12,.55), transparent 22%, transparent 78%, rgba(3,6,12,.55)) 0 100% / 100% var(--kz-S, 60px) no-repeat,
      ${n} 0 var(--kz-S, 60px) / 14px 10px repeat-x, ${n} 0 calc(100% - var(--kz-S, 60px)) / 14px 10px repeat-x,
      ${S} 0 0 / var(--kz-S, 60px) var(--kz-S, 60px) repeat-x, ${S} 0 100% / var(--kz-S, 60px) var(--kz-S, 60px) repeat-x,
      linear-gradient(180deg, rgba(0,0,0,.55), transparent) 0 calc(var(--kz-S, 60px) + 10px) / 100% 16px no-repeat,
      linear-gradient(0deg, rgba(0,0,0,.55), transparent) 0 calc(100% - var(--kz-S, 60px) - 10px) / 100% 16px no-repeat,
      radial-gradient(60% 120% at 50% 50%, #0E1D3A, #0A1528 70%, #08111F);
  }
  ${t} [data-tour="hero"] > .pmo-scan::before {
    background: ${m} 50% 0 / calc(var(--kz-hg, 0px) * 2) calc(var(--kz-S, 60px) + 10px) no-repeat, ${m} 50% 100% / calc(var(--kz-hg, 0px) * 2) calc(var(--kz-S, 60px) + 10px) no-repeat,
      ${r} 0 var(--kz-S, 60px) / 14px 10px repeat-x, ${r} 0 calc(100% - var(--kz-S, 60px)) / 14px 10px repeat-x,
      ${I} 0 0 / var(--kz-S, 60px) var(--kz-S, 60px) repeat-x, ${I} 0 100% / var(--kz-S, 60px) var(--kz-S, 60px) repeat-x;
    clip-path: inset(0 calc(50% - var(--kz-hg, 0px)));
  }
}
/* the light: a WebGL layer that only adds light (screen), so the crisp tiles under it are never resampled */
${t} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { mix-blend-mode: screen; }
${t} [data-tour="hero"] > div:not(.pmo-scan), ${t} [data-tour="hero"] > span:not(.pmo-cursor-light) { position: relative; }
${t} .pmo-verdict { font-weight: 600 !important; letter-spacing: -0.01em !important; }
@media (min-width: 720px) { ${t} [data-tour="hero"] .pmo-verdict { font-size: 32px !important; line-height: 1.08; } }
${t} .pmo-verdict::before { opacity: .22; inset: -10px -24px; }
/* the light lands on the figures at the end of the Kiln: one sweep each, in the same contrast class, then solid */
@keyframes kzSweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
${t}[data-kz-sweep] [data-tour="hero-total"] > div:nth-child(2) > span:last-child,
${t}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child,
${t}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child {
  background: linear-gradient(100deg, currentColor 0 38%, #FFE7A8 46%, #FFFFFF 50%, #FFE7A8 54%, currentColor 62% 100%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: kzSweep .4s ease-out both; }
${t}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-cpi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 120ms; }
${t}[data-kz-sweep] [data-tour="hero"] div:has(> [data-tour="hero-spi-hint"]) > div:nth-child(2) > span:first-child { animation-delay: 240ms; }

/* ── the Projects strip and the project header: glass .62 on the text, a short frieze along the foot ── */
${t} [data-tour="projects-hero"] { background: linear-gradient(180deg, rgba(8,20,40,.62) calc(100% - 52px), rgba(8,20,40,.10) calc(100% - 50px)) !important; border-color: ${y(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.45), 0 14px 30px -20px rgba(0,0,0,.9) !important; padding-bottom: 62px !important; }
${q} { background: linear-gradient(180deg, rgba(8,20,40,.66) calc(100% - 47px), rgba(8,20,40,.10) calc(100% - 45px)) !important; border-color: ${y(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.45), 0 14px 30px -20px rgba(0,0,0,.9) !important; padding-bottom: 58px !important; }
${t} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.01em !important; text-decoration: underline 2px ${x}; text-underline-offset: 7px; text-decoration-skip-ink: none; }
${t} [data-tour="detail-hero"] [style*="monospace"], ${t} [data-tour="detail-hero"] code { font-family: 'JetBrains Mono', monospace !important; }
/* their friezes: crisp drawn tiles, biscuit at the ends and glazed in the centre up to the approved share; a glint
   crosses them every 11 s and on arrival */
${t} [data-tour="projects-hero"]::before, ${q}::before { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: ${S} 0 0 / var(--kz-fw, var(--kz-fh, 42px)) 100% repeat-x; border-radius: 3px; opacity: 1 !important; inset: auto 12px 6px 12px;
  box-shadow: 0 0 0 1px rgba(0,0,0,.55), 0 -1px 0 ${x}55; }
${t} [data-tour="projects-hero"]::after, ${q}::after { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: linear-gradient(100deg, transparent 42%, rgba(255,255,255,.42) 50%, transparent 58%) -60% 0 / 40% 100% no-repeat, ${m} 50% 0 / calc(var(--kz-gw, 0px) * 2) 100% no-repeat, ${I} 0 0 / var(--kz-fw, var(--kz-fh, 42px)) 100% repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-gw, calc(var(--kz-share, .3) * 50%)))); animation: kzFriezeGlint 11s ease-in-out infinite; border-radius: 3px; }
${q} { --kz-fh: 38px; }
@keyframes kzFriezeGlint { 0%, 80% { background-position: -60% 0, 50% 0, 0 0; } 100% { background-position: 160% 0, 50% 0, 0 0; } }
${t}[data-enter] [data-tour="projects-hero"]::after, ${t}[data-enter] ${q.slice(t.length+1)}::after { animation: kzFriezeArrive 1.1s ease-out both; }
@keyframes kzFriezeArrive { from { background-position: -60% 0, 50% 0, 0 0; } to { background-position: 160% 0, 50% 0, 0 0; } }
${t}[data-calm] [data-tour="projects-hero"]::after, ${t}[data-calm] ${q.slice(t.length+1)}::after { animation: none; }

/* ── KPI cards: glazed cobalt plaques (the card and its figures stay flat; the glaze facet behind them tilts) ── */
${t} .pmo-page div:has(> .recharts-responsive-container) { margin-top: 4px; }
${rt} { background: linear-gradient(180deg, ${z}, ${d}) !important; transform: none !important; isolation: isolate; border-color: ${y(.1)} !important;
  box-shadow: ${Y}, 0 0 0 1px rgba(0,0,0,.55), 0 10px 22px -16px rgba(0,0,0,.95) !important; transition: box-shadow .4s ease, border-color .4s ease !important; }
${V("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(130% 70% at 30% -10%, rgba(255,255,255,.09), transparent 55%), linear-gradient(180deg, #13284A, #0C1A33 70%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), inset 0 -1px 0 rgba(0,0,0,.4), inset 0 2px 0 0 ${x}AA;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; }
${V("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .3s ease;
  background: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,.10), transparent 70%), radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${v(.06)}, transparent 70%); }
${V("[data-spot]::after")} { opacity: 1; }
${V("[data-kz-lp]")} { border-color: ${v(.6)} !important; box-shadow: ${Y}, 0 0 0 3px ${v(.16)}, 0 10px 22px -16px rgba(0,0,0,.95) !important; }
${t} [data-kpi] > div .pmo-cursor-light { display: none; }
${t} [data-tour="kpi-strip"] > div.pmo-lift:hover, ${t} [data-tour="health-cards"] > div.pmo-lift:hover { transform: none !important; }
${t} [data-kpi] div[style*="opacity: 0.55"], ${t} [data-kpi] button[style*="opacity: 0.55"] { opacity: .9 !important; }
/* the dashboard gaps widen so the tile wall shows between the plaques (a card is never narrower than 140 px) */
${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 16px !important; }
${t} [data-tour="kpi-strip"] { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)) !important; }
@media (min-width: 1500px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 20px !important; } }
@media (min-width: 1640px) { ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 24px !important; } }
/* loose text in the gutters: a feathered halo of the page colour under every heading */
${t} .pmo-page h2, ${t} .pmo-page h3, ${t} [data-tour="page-title"] { text-shadow: 0 0 14px rgba(6,16,31,.95), 0 0 3px rgba(6,16,31,.9); }
/* small capitals labels keep a dark halo, so a passing glow (the assistant, a lamp) never thins them */
${t} .pmo-page div[style*="text-transform: uppercase"] { text-shadow: 0 0 3px rgba(6,16,31,.85), 0 0 1px rgba(6,16,31,.9); }
/* other cards are solid plates set in the wall */
${t} .pmo-page div[style*="background"]:has(> .recharts-responsive-container), ${t} [data-tour="projects-table"] { box-shadow: ${Y}, 0 0 0 1px rgba(0,0,0,.5), 0 10px 22px -16px rgba(0,0,0,.95) !important; transition: box-shadow .4s ease !important; }

/* ── tab strip: a turquoise glaze bar between ochre rules; it glides with a small overshoot, a glint crosses it ── */
${t} [data-tour="tab-strip"] { border-bottom-color: ${y(.1)} !important; background: rgba(6,16,31,.82); border-radius: 10px 10px 0 0; }
${t} [data-tour="tab-strip"] > div:last-child { height: 4px !important; bottom: -2px !important; border-radius: 1px !important; overflow: hidden;
  background: linear-gradient(180deg, ${x} 0 1px, ${e} 1px, #1E9C96 3px, ${x} 3px) !important; box-shadow: 0 0 12px -2px ${v(.7)} !important;
  transition: left .42s ${B}, width .42s ${B} !important; }
${t} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent); transform: translateX(-120%); }
${t}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child::after { animation: kzBarGlint .5s ease-out .38s; }
@keyframes kzBarGlint { from { transform: translateX(-120%); } to { transform: translateX(120%); } }
${t} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(6,16,31,.80); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }

/* ── tables: a header plate with a cream grout hairline; the hovered row takes a turquoise wash and an ochre edge ── */
${t} table thead th { background: #08142A !important; color: ${T} !important; font-family: 'Readex Pro', 'Inter', sans-serif; font-weight: 600; font-size: 10.5px !important; letter-spacing: .08em !important; text-transform: uppercase;
  box-shadow: inset 0 -1px 0 ${y(.22)} !important; border-bottom-color: transparent !important; }
${t} [data-tour="projects-thead"] > tr:first-child > th { padding-top: 10px !important; padding-bottom: 8px !important; line-height: 14px !important; height: 34px; box-sizing: border-box; }
${t} table tbody td { border-bottom-color: rgba(230,216,182,.05) !important; }
${t} table, ${t} [data-tour="projects-table"], ${t} [data-tour="projects-filters"] { background-color: ${d} !important; }
${t} table tbody tr > td { background-color: ${d}; }
${t} table tbody tr:hover > td { background: linear-gradient(90deg, ${v(.1)}, ${v(.03)} 60%), ${d} !important; }
${t} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${x} !important; }
${t} table tbody td > span[aria-hidden="true"][style*="width: 96px"] { background: linear-gradient(90deg, transparent, ${d} 55%) !important; }
${t} table td [style*="monospace"] { font-family: 'JetBrains Mono', monospace !important; }

/* ── charts: bars rise like tiles being set, the line draws in, a bead glints on the last point ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: ${y(.07)} !important; stroke-dasharray: 2 5 !important; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${R} !important; font-variant-numeric: tabular-nums; }
${t} #pmoActualFill stop:first-child { stop-color: ${F}; stop-opacity: .32; }
${t} #pmoActualFill stop:last-child { stop-color: ${F}; stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .12; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { filter: drop-shadow(0 0 3px rgba(60,203,196,.45)); }
${t} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: kzBar .48s ${B} .1s backwards; }
${Array.from({length:12},(i,l)=>`${t} .recharts-bar-rectangle:nth-child(${l+2}) { animation-delay: ${100+(l+1)*30}ms; }`).join(`
`)}
${t} .recharts-bar-rectangle path { stroke: rgba(230,216,182,.55); stroke-width: 1px; stroke-dasharray: 0 0; paint-order: stroke; }
@keyframes kzBar { from { transform: scaleY(0); } }
${t} .recharts-area, ${t} .recharts-line { animation: kzLine .9s ${K} .22s backwards; }
@keyframes kzLine { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
${t} .recharts-sector { stroke: ${b} !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${v(.06)} !important; }
${t} .recharts-tooltip-wrapper > div { background: ${s} !important; border: 1px solid ${x}88 !important; box-shadow: 0 18px 36px -18px rgba(0,0,0,.85) !important; }
${t} [role="tooltip"] { border: 1px solid ${x}66 !important; box-shadow: 0 24px 44px -22px rgba(0,0,0,.9) !important; }
${t} .kz-bead { fill: ${e}; stroke: #FFFFFF; stroke-width: 1.5px; pointer-events: none; transform-box: fill-box; transform-origin: center; animation: kzBead .9s ${B} both; }
@keyframes kzBead { 0% { transform: scale(0); } 55% { transform: scale(1.8); filter: drop-shadow(0 0 6px #fff); } 100% { transform: scale(1); } }

/* buttons press; the turquoise primary is magnetic */
${t} button:active { scale: .975; }
${t} .pmo-world button[style*="background: rgb(24, 80, 120)"] { background: ${F} !important; color: ${D} !important; }
${t} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
/* every KPI label stays whole (no clipped word at 1280-1440): a tighter label, a smaller badge, slimmer side padding */
${t} [data-kpi] > div { padding-left: 13px !important; padding-right: 12px !important; }
${t} [data-kpi] div[title][style*="line-clamp"] { font-size: 9.6px !important; letter-spacing: .035em !important; }
${t} [data-kpi] div:has(> div[title][style*="line-clamp"]) { gap: 7px !important; }
${t} [data-kpi] div:has(> div[title][style*="line-clamp"]) > div:first-child:not([title]) { width: 24px !important; height: 24px !important; }

/* ── every small mark readable: badges, row actions, pencils and fixed data colours, each set into the design ── */
${t} span[style*="background: rgb(255, 107, 107)"] { background: #C8323C !important; color: #FFFFFF !important; box-shadow: 0 0 0 1.5px rgba(6,16,31,.9) !important; }
${t} button[style*="background: rgb(60, 203, 196)"], ${t} button[style*="background: rgb(60, 203, 196)"] svg { color: ${D} !important; }
${t} [data-kpi] button[aria-label^="Edit"], ${t} .pmo-near button[aria-label^="Edit hover text"] { opacity: 1 !important; color: ${R} !important; }
${t} [data-kpi] button[aria-label^="Edit"]:hover, ${t} .pmo-near button[aria-label^="Edit hover text"]:hover { color: ${e} !important; }
${t} td div[style*="opacity: 0.4"]:has(> button[aria-label="Edit project"]) { opacity: 1 !important; }
${t} td button[aria-label="Edit project"] { color: ${R} !important; }
${t} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${R} !important; }
${t} tbody tr:hover button[aria-label="Delete project"] { color: #FF8A8A !important; }
${t} .past-dot[style*="min-width: 18px"] { animation: kzDot 2.6s ease-in-out infinite !important; opacity: 1 !important; background: ${x} !important; color: #1A1206 !important; }
@keyframes kzDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(217,164,65,.55); } 50% { box-shadow: 0 0 0 5px rgba(217,164,65,0); } }
${t} div[style*="color: rgb(74, 155, 224)"] { color: #8DC2F2 !important; }
${t} div[style*="color: rgb(34, 196, 168)"] { color: #5FE0C8 !important; }

/* ── phone tab bar: a strip of tiles along its top edge (glazed up to the approved share), a glint every 12 s ── */
${t} #pmo-bottom-tabs { background: ${p} !important; border-top: 0 !important; box-shadow: 0 -8px 22px -14px rgba(0,0,0,.8) !important; }
${t} #pmo-bottom-tabs::before { background: ${n} 0 0 / 14px 10px repeat-x, ${X} 0 10px / 60px 18px, ${p}; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 10px; pointer-events: none; z-index: -1;
  background: linear-gradient(100deg, transparent 40%, rgba(255,255,255,.6) 50%, transparent 60%) -100% 0 / 50% 10px no-repeat, ${r} 0 0 / 14px 10px repeat-x;
  clip-path: inset(0 calc((1 - var(--kz-share, .3)) * 100%) 0 0); animation: kzTabGlint 12s ease-in-out infinite; }
@keyframes kzTabGlint { 0%, 78% { background-position: -100% 0, 0 0; } 100% { background-position: 250% 0, 0 0; } }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 2px !important; top: 15px !important; background: ${e} !important; box-shadow: 0 0 10px ${v(.7)} !important; }

/* ── reduced motion: the still frame ── */
${t}[data-calm] #pmo-bottom-tabs::after { animation: none; }

/* ── phone: the top of the stacked header is a full-bleed frieze stage; the verdict sits on a plate below it ── */
@media (max-width: 719px) {
  ${t} [data-tour="hero"] { padding-top: calc(var(--kz-S, 58px) * 2 + 36px) !important; background: #0A1428 !important; }
  ${t} [data-tour="hero"] > .pmo-scan {
    background: ${n} 0 0 / 14px 10px repeat-x, ${S} 0 10px / var(--kz-S, 58px) var(--kz-S, 58px) repeat-x,
      ${S} 0 calc(10px + var(--kz-S, 58px)) / var(--kz-S, 58px) var(--kz-S, 58px) repeat-x, ${n} 0 calc(10px + 2 * var(--kz-S, 58px)) / 14px 10px repeat-x,
      linear-gradient(180deg, rgba(0,0,0,.55), transparent) 0 calc(20px + 2 * var(--kz-S, 58px)) / 100% 16px no-repeat, #0A1428; }
  ${t} [data-tour="hero"] > .pmo-scan::before {
    background: ${m} 50% 0 / calc(var(--kz-hg, 0px) * 2) calc(20px + 2 * var(--kz-S, 58px)) no-repeat, ${r} 0 0 / 14px 10px repeat-x, ${I} 0 10px / var(--kz-S, 58px) var(--kz-S, 58px) repeat-x,
      ${I} 0 calc(10px + var(--kz-S, 58px)) / var(--kz-S, 58px) var(--kz-S, 58px) repeat-x, ${r} 0 calc(10px + 2 * var(--kz-S, 58px)) / 14px 10px repeat-x;
    clip-path: inset(0 calc(50% - var(--kz-hg, 0px)) calc(100% - 20px - 2 * var(--kz-S, 58px)) calc(50% - var(--kz-hg, 0px))); }
  ${t} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { height: calc(20px + 2 * var(--kz-S, 58px)) !important; bottom: auto !important; border-radius: 14px 14px 0 0 !important; }
  ${t} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(10,20,40,.80); border-radius: 12px; padding: 10px 12px; margin: -6px -4px 0; }
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-sidebar] { background: ${X} 0 0 / 60px 18px, ${p} !important; }
}
`,live(i){const l=!!i.calm;mt(i,{see:b,tiltMax:3}),St(l)}},et}function St(c){const t=document.documentElement,b=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,d=b||innerWidth<720,z=!!window.__PMO_SIM__,g=()=>performance.now(),s=g(),p="pmo-v2-moment-kashi",h='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, .pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',u={v:.3,t:.3,at:g()},A={S:60,nc:24,now:0};try{const a=parseFloat(sessionStorage.getItem("pmo-kashi-share"));a>=0&&a<=1&&(u.v=u.t=a)}catch{}const T=a=>{if(a>=0&&a<=1){u.t=a,c&&(u.v=a);try{sessionStorage.setItem("pmo-kashi-share",String(a))}catch{}t.style.setProperty("--kz-share",a.toFixed(3))}},R=a=>{a&&(a.totalCount>0&&a.approvedCount>=0?T(a.approvedCount/a.totalCount):a.approvedShare>=0&&T(a.approvedShare))};addEventListener("pmo:portfolio",a=>R(a.detail)),R(window.__PMO_PORTFOLIO__);const J=()=>{if(document.hidden)return;const a=document.querySelector('[data-kpi="approved"]');if(!a)return;const o=/(\d+)\s+of\s+(\d+)/.exec(a.textContent||"");o&&+o[2]>0&&T(+o[1]/+o[2])};t.style.setProperty("--kz-share",u.t.toFixed(3)),window.__PMO_PORTFOLIO__||(J(),setInterval(J,1500));const F=()=>{if(!document.hidden)for(const[a,o,r,n,m]of[['[data-tour="projects-hero"]',42,24,"--kz-fw","--kz-gw"],['div:has(> [data-tour="detail-hero"])',38,24,"--kz-fw","--kz-gw"],['[data-sidebar] > [data-tour="brand"]',26,0,"--kz-sw","--kz-sg"]]){const i=document.querySelector(a);if(!i)continue;const l=i.clientWidth-r;if(l<=0)continue;const f=Math.max(1,Math.round(l/o)),P=l/f,w=u.t*f;let E=u.t<=0?0:Math.round(w);(f-E)%2&&(E+=w>E?1:-1),E=Math.max(u.t>0?2-f%2:0,Math.min(f,E));const M=P.toFixed(2)+"px",H=(E*P/2).toFixed(2)+"px";i.style.getPropertyValue(n)!==M&&i.style.setProperty(n,M),i.style.getPropertyValue(m)!==H&&i.style.setProperty(m,H)}};F(),setInterval(F,1e3);const e={stamp:-1,t:0,hand:0,handApp:0,near:0,sideR:0,ptr:{x:innerWidth*.62,y:180,at:-1e9,in:!1},pres:0,real:0,hist:[],tr:Array.from({length:8},()=>[0,0,0,0]),light:[innerWidth*.62,180,0],region:null,regionAt:-1e9,wave:[0,0,9,0],waveT0:-1e9,waveSide:!1,touch:null,scrollY:0,edgeAt:0,edge:"",edgeList:-1e9,edgeEls:[],kiln:{state:"done",t0:0,base:0,k:1,swept:!1,sweptAt:0,lastTxt:"",lastChange:0,at:0,seenAt:0},geoAt:0};let x=!1;try{x=!!sessionStorage.getItem(p)}catch{}!x&&!c&&!z&&(e.kiln.state="wait"),b||(addEventListener("pointermove",a=>{e.ptr.x=a.clientX,e.ptr.y=a.clientY,e.ptr.at=g(),e.ptr.in=!0},{passive:!0}),addEventListener("pointerout",a=>{a.relatedTarget||(e.ptr.in=!1)},{passive:!0}),addEventListener("blur",()=>{e.ptr.in=!1},{passive:!0}));const at=a=>{if(a-e.regionAt<400)return e.region;e.regionAt=a;const o=document.querySelector('[data-tour="hero"]')||document.querySelector('[data-tour="projects-hero"]')||document.querySelector('div:has(> [data-tour="detail-hero"])'),r=o?o.getBoundingClientRect():null,n=document.querySelector("[data-sidebar]");return e.sideR=n&&innerWidth>=720?n.getBoundingClientRect().right:0,e.region=r&&r.width&&r.bottom>0&&r.top<innerHeight?{l:r.left,t:r.top,w:r.width,h:r.height,hero:o.getAttribute("data-tour")==="hero"}:null,e.region},D=(a,o,r)=>{const n=Math.max(0,Math.min(1,(r-a)/(o-a)));return n*n*(3-2*n)};function B(){const a=g();if(a-e.stamp<4)return;const o=e.stamp<0?0:Math.min(.05,(a-e.stamp)/1e3);e.stamp=a,e.t=c?18:(a-s)/1e3,u.v+=(u.t-u.v)*(1-Math.exp(-o*1.1));const r=at(a);let n=innerWidth*.62,m=-400,i=0;if(r)if(d){const k=e.scrollY;n=r.l+r.w*(.5+.44*Math.sin(k*.0065+e.t*.3)),m=r.t+(r.hero?10+A.S*(1+.55*Math.sin(e.t*.21)):r.h-22),i=.85}else{const k=e.t;n=r.l+r.w*(.5+.42*Math.sin(k*6.2832/56)),m=r.t+(r.hero?r.h*(.5+.36*Math.sin(k*6.2832/17.3)):r.h-24),i=.8}let l=0;if(e.touch){const k=(a-e.touch.t)/600;if(k>=1)e.touch=null;else{const C=1-k*k;l=C,n+=(e.touch.x-n)*C,m+=(e.touch.y-m)*C,i=Math.max(i,C)}}const f=(a-e.ptr.at)/1e3,P=!d&&e.ptr.in?1-D(2.5,3.8,f):0;e.real+=(P-e.real)*(1-Math.exp(-o*5));const w=e.real;let E=0;if(!d&&e.ptr.in){if(!!(e.sideR&&e.ptr.x<e.sideR))E=1;else if(r){const C=Math.max(r.l-e.ptr.x,0,e.ptr.x-r.l-r.w),W=Math.max(r.t-e.ptr.y,0,e.ptr.y-r.t-r.h);E=Math.max(0,1-Math.hypot(C,W)/90)}}e.near+=(E-e.near)*(1-Math.exp(-o*6)),e.hand=c?0:Math.max(w*e.near,l),e.handApp=c?0:Math.max(w,l);let M=n+(e.ptr.x-n)*w,H=m+(e.ptr.y-m)*w;const gt=i+(1-i)*w;c&&r&&r.hero&&(M=r.l+r.w*(.5+u.v*.5)-40,H=r.t+24),e.pres+=((r||w>.05||e.touch?gt:0)-e.pres)*(1-Math.exp(-o*4)),e.light[0]=M,e.light[1]=H,e.light[2]=c?.55:e.pres;const $=e.hist;for($.push(a,M,H);$.length>3&&a-$[0]>720;)$.splice(0,3);let _=$.length-3;for(let k=0;k<16;k++){const C=a-k*40;for(;_>0&&$[_]>C;)_-=3;let W,U;if($[_]<=C&&_+3<$.length){const j=$[_],ct=$[_+3],dt=ct>j?(C-j)/(ct-j):0;W=$[_+1]+($[_+4]-$[_+1])*dt,U=$[_+2]+($[_+5]-$[_+2])*dt}else W=$[_+1],U=$[_+2];const Z=e.tr[k>>1],Q=(k&1)*2;Z[Q]=c?M:W,Z[Q+1]=c?H:U}if(!c&&r&&r.hero&&e.real<.1&&a-e.waveT0>11e3&&(e.waveSide=!e.waveSide,e.wave[0]=e.waveSide?r.l-30:r.l+r.w+30,e.wave[1]=r.t+26,e.wave[3]=0,e.waveT0=a),e.wave[2]=Math.min(9,(a-e.waveT0)/1e3),rt(a),(e.kiln.state==="run"||a-e.geoAt>240)&&(e.geoAt=a,q()),!d&&a-e.edgeAt>500){e.edgeAt=a;const k=j=>(Math.round(j*2)/2).toFixed(1),C=Math.max(-1,Math.min(1,(M-innerWidth/2)/(innerWidth/2))),W=Math.max(-1,Math.min(1,(H-innerHeight/2)/(innerHeight/2))),U=k(-C),Z=k(-W*.8+.4),Q=U+","+Z;if(Q!==e.edge||a-e.edgeList>3e3){a-e.edgeList>3e3&&(e.edgeList=a,e.edgeEls=[...document.querySelectorAll(h)]),e.edge=Q;for(const j of e.edgeEls)j.style.setProperty("--kz-lx",U),j.style.setProperty("--kz-ly",Z)}}}const K=a=>e.kiln.base+(a-e.kiln.t0)/1e3*e.kiln.k;let y=0;const v=()=>{y=0,!(e.kiln.state!=="run"||document.hidden)&&(B(),y=requestAnimationFrame(v))};function rt(a){const o=e.kiln;if(o.state==="done")return;if(o.state==="wait"){if(a-o.at<200)return;o.at=a;const l=document.querySelector('[data-tour="hero"]');if(!l)return;const f=l.getBoundingClientRect();if(f.bottom<0||f.top>innerHeight||!f.width){o.seenAt=0;return}if(o.seenAt||(o.seenAt=a),t.getAttribute("data-living-hero")!=="gl"&&a-o.seenAt<1200)return;o.state="run",o.t0=a,o.k=1,o.base=0,o.lastChange=a;const P=()=>{if(o.state!=="run")return;const w=K(g());o.base=w,o.t0=g(),o.k=Math.max(1,(3-w)/.3)};["pointerdown","keydown","wheel","touchstart"].forEach(w=>addEventListener(w,P,{passive:!0,once:!0})),y||(y=requestAnimationFrame(v));return}const r=K(a),n=document.querySelector('[data-tour="hero-total"] > div:nth-child(2)'),m=n?n.textContent:"";m!==o.lastTxt&&(o.lastTxt=m,o.lastChange=a);const i=a-o.lastChange>180||o.k>1;if(!o.swept&&(r>=2&&i||r>=2.4)&&(o.swept=!0,o.sweptAt=r,t.setAttribute("data-kz-sweep",""),setTimeout(()=>t.removeAttribute("data-kz-sweep"),900)),r>=3&&o.swept){o.state="done";try{sessionStorage.setItem(p,"1")}catch{}}}const V=()=>[e.kiln.state==="done"?99:e.kiln.state==="wait"?-1:K(g()),0,0,0];function q(){const a=document.querySelector('[data-tour="hero"]');if(!a)return;const o=a.clientWidth;if(!o)return;const r=innerWidth<720,n=r?6:Math.max(4,Math.round(o/60)),m=o/n,i=u.v*n;let l=u.v<=.001?0:Math.round(i);(n-l)%2&&(l+=i>l?1:-1),l=Math.max(u.v>.001?2-n%2:0,Math.min(n,l));let f=l;const P=e.kiln;if(P.state==="wait")f=0;else if(P.state==="run"){const M=K(g())/1.9*n/2;f=Math.min(l,n%2?2*Math.floor(M)+1:2*Math.floor(M+.5))}A.S=m,A.nc=n,A.now=f;const w=m.toFixed(2)+"px",E=(f*m/2).toFixed(2)+"px";a._kzS!==w&&(a._kzS=w,a.style.setProperty("--kz-S",w)),a._kzH!==E&&(a._kzH=E,a.style.setProperty("--kz-hg",E))}setInterval(()=>{document.hidden||B()},250),addEventListener("resize",()=>{e.geoAt=0},{passive:!0});const lt=a=>()=>{const o=a(),r=o&&o.canvas,n=r&&r._hr;return n?[n.left,n.top]:[0,0]},N=(a,o)=>{const r={u_light:()=>(B(),e.light),u_org:lt(a),u_eye:()=>[innerWidth*.55,innerHeight*.42],u_ph:()=>[e.t/40%1,e.t/90%1],u_share:()=>u.v,u_wave:()=>e.wave,u_still:c?1:0,u_hand:()=>o?e.handApp:e.hand};for(let n=0;n<8;n++)r["u_t"+n]=()=>e.tr[n];return r};let O=null,Y=null,X=null;const I=a=>`[data-tour="kpi-strip"] > div:nth-child(${a}) > div, [data-tour="health-cards"] > div:nth-child(${a}) > div`,S={u_side:"[data-sidebar]"};for(let a=0;a<7;a++)S["u_c"+a]=I(a+1);if(S.u_c7='[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',S.u_c8='.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',S.u_c9=".pmo-page .pmo-reveal > div",S.u_c10=".pmo-page .pmo-reveal + .pmo-reveal > div",S.u_c11='.pmo-page .pmo-card-in, [data-tour="projects-filters"]',O=ot({where:"app",name:"app",fragment:At(d),uniforms:{...N(()=>O,!0),u_desk:d?0:1},rects:S,fallback:"#06101F",still:18,scale:d?.4:.5,budget:d?22e4:7e5}),Y=ot({where:"hero",name:"hero",fragment:kt(d),uniforms:{...N(()=>Y),u_kiln:V,u_g:()=>[A.S,A.nc,A.now]},still:18,scale:1,alpha:!1,rects:{u_pd:'[data-tour="hero"] > div[style^="width: 1px; align-self: stretch"]'}}),d||(X=ot({where:"sidebar",name:"sidebar",fragment:yt,uniforms:{...N(()=>X)},alpha:!1,still:18,scale:"device",fps:30,rects:{u_navr:"[data-sidebar] > nav",u_last:"[data-sidebar] > nav > div:last-child",u_act:'[data-sidebar] [data-nav][aria-current="page"]'}})),!c&&(Et(),new MutationObserver(a=>{for(const o of a)if(o.target.getAttribute&&o.target.getAttribute("aria-current")==="page"&&o.target.hasAttribute("data-nav")){const r=o.target.getBoundingClientRect();if(!r.width&&!d)continue;e.wave[0]=r.width?r.left+37:40,e.wave[1]=r.width?r.top+r.height/2:60,e.wave[3]=1,e.waveT0=g();break}}).observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),d)){let a=!1;setInterval(()=>{const i=document.querySelector("[data-sidebar]");if(!i||innerWidth>=720)return;const l=i.getBoundingClientRect(),f=l.right>40&&l.left>-20;f!==a&&(a=f,f?O.pause():O.resume())},400),document.addEventListener("scroll",i=>{const l=i.target&&i.target.nodeType===1?i.target:document.scrollingElement;l&&(e.scrollY=l.scrollTop)},{passive:!0,capture:!0}),addEventListener("touchstart",i=>{const l=i.touches&&i.touches[0];l&&(e.touch={x:l.clientX,y:l.clientY,t:g()})},{passive:!0});const o='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';let r=0,n=null;addEventListener("touchstart",i=>{const l=i.target&&i.target.closest&&i.target.closest(o);clearTimeout(r),l&&(r=setTimeout(()=>{n=l,l.setAttribute("data-kz-lp","")},450))},{passive:!0});const m=()=>{if(clearTimeout(r),n){const i=n;n=null,setTimeout(()=>i.removeAttribute("data-kz-lp"),600)}};addEventListener("touchend",m,{passive:!0}),addEventListener("touchcancel",m,{passive:!0}),addEventListener("touchmove",()=>clearTimeout(r),{passive:!0})}}function Et(){const c="http://www.w3.org/2000/svg",t=new WeakSet,b=()=>document.querySelectorAll(".recharts-area-curve, .recharts-line-curve"),d=s=>{const p=s.getBoundingClientRect();return p.width>40&&p.bottom>0&&p.top<innerHeight},z=s=>{if(s.getAttribute("stroke-dasharray"))return;let p=0;try{p=s.getTotalLength()}catch{}if(!p)return;const h=s.getPointAtLength(p),u=document.createElementNS(c,"circle");u.setAttribute("cx",h.x),u.setAttribute("cy",h.y),u.setAttribute("r","4"),u.setAttribute("class","kz-bead"),s.parentNode.appendChild(u)},g=s=>{let p=0;try{p=s.getTotalLength()}catch{}if(!p||p<80)return;const h=s.cloneNode(!1);h.removeAttribute("class"),h.setAttribute("fill","none"),h.setAttribute("stroke","#E9FFFD"),h.setAttribute("stroke-width","3"),h.setAttribute("stroke-linecap","round"),h.style.pointerEvents="none",h.style.filter="drop-shadow(0 0 5px rgba(94,216,210,.95))",h.setAttribute("stroke-dasharray",`70 ${p+100}`),s.parentNode.appendChild(h);const u=h.animate([{strokeDashoffset:70},{strokeDashoffset:-p}],{duration:2e3,easing:"cubic-bezier(.45,0,.25,1)"});u.onfinish=()=>h.remove()};setInterval(()=>{document.hidden||b().forEach(s=>{t.has(s)||!d(s)||(t.add(s),setTimeout(()=>z(s),1150))})},1e3),setInterval(()=>{if(document.hidden)return;const s=[...b()].filter(p=>!p.getAttribute("stroke-dasharray")&&d(p));s[0]&&g(s[0])},14e3)}export{Dt as default};
