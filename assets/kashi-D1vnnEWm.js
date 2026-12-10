import{a as mt,c as ft,l as vt,e as xt,b as ot,G as nt}from"./kit2-yL_mJ0tA.js";import{af as tt,ae as it}from"./index-CqNK_SCb.js";import"./react-I9UbYmX8.js";import"./icons-BJHzfYpO.js";import"./charts-6ynuKw-I.js";import"./vendor-DcDaDw-W.js";const bt=Array.from({length:8},(c,t)=>`uniform vec4 u_t${t};`).join(""),wt="vec2 trail(float d){ d = clamp(d, 0., 15.); vec2 s = vec2(0.);"+Array.from({length:16},(c,t)=>`s += u_t${t>>1}.${t&1?"zw":"xy"} * max(0., 1. - abs(d - ${t}.));`).join("")+" return s; }",st=`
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
  // the sheen: a broad warm light glides along the frieze (one band every 13 s), bending over each cushioned face, so
  // the glaze is never dead even with no lamp near
  float shd = mod(pc.x * .8 + pc.y * .35 + N.x * 90. - u_ph.x * 2600., 866.667) - 433.333;
  float sh = exp(-shd * shd / (110. * 110.)) * (.55 + .45 * smoothstep(.2, .9, e));
  // gilt sparkles: now and then a point of the star (or its saffron heart) flashes, one tile at a time
  float hh = h21(cc * .131 + 7.7), sph = fract(u_time / 7.3 + hh);
  float sa2 = smoothstep(0., .035, sph) * (1. - smoothstep(.035, .12, sph)) * (1. - u_still);
  float ang = floor(h21(cc * .53 + 2.1) * 10.) * .7853982;
  vec2 so = h21(cc * .29 + 4.4) < .3 ? vec2(0.) : vec2(cos(ang), sin(ang)) * S * .45;
  vec2 sd = pc - cc - so;
  float spk = (exp(-abs(sd.x) / (S * .11)) * exp(-sd.y * sd.y / 3.) + exp(-abs(sd.y) / (S * .11)) * exp(-sd.x * sd.x / 3.)) * .8 + exp(-dot(sd, sd) / (S * S * .006));
  vec3 g = vec3(1., .96, .88) * (spP + spK) + vec3(.82, .90, 1.) * win * .22 + vec3(1., .94, .82) * (gb * .50 + FL * .55)
         + vec3(.95, .93, .86) * sh * .30 * (1. - u_still) + vec3(.40, .55, .70) * gw * .05;
  // unfired slip: matte, the lamp reads only as a faint warm pool and the glint as a whisper
  float dP = max(dot(normalize(vec3(tl + vec2(q0.x, -q0.y) * .10, 1.)), Lp), 0.);
  float pk = LR < 200. ? 1.9 : 1.;   // phones: a stronger pool on the slip, so the small frieze still breathes
  vec3 m = vec3(.62, .52, .40) * (.15 * pk * dP * lampF) + vec3(.80, .70, .55) * gb * .07 + vec3(.45, .55, .70) * sh * .035 * pk * (1. - u_still);
  vec3 c = mix(m, g, ga) * face + vec3(1., .93, .74) * spk * sa2 * ga;
  // the kiln front: heat runs through the joints of every tile once (an ember rim, never a muddy fill)
  float rim = 1. - smoothstep(.0, .20, e);
  c += vec3(1., .62, .26) * HT * (.42 * rim + .05);
  return c;
}
`,kt=c=>(c?`#define PHONE
`:"")+nt+st+$t+`
uniform vec3 u_g;
float glazedAt(float ci){ return step(abs(ci + .5 - u_g.y * .5), u_g.z * .5 - .01); }
void main(){
  vec2 p = gl_FragCoord.xy; vec2 pc = css(p); vec2 hp = pc - u_org;
  float W = u_res.x / u_dpr, Hh = u_res.y / u_dpr, S = max(u_g.x, 8.), nc = max(u_g.y, 1.);
  vec3 col = vec3(0.);
#ifdef PHONE
  float y0 = 10.;
  if (hp.y > y0 && hp.y < y0 + S) {
    // the one glazed course across the top of the stage
    float ci = floor(hp.x / S);
    vec2 cc = u_org + vec2((ci + .5) * S, y0 + S * .5);
    float ga = glazedAt(ci);
    kilnAt(abs(ci + .5 - nc * .5) / (nc * .5), ga);
    col = light(pc, cc, S, ga, h21(vec2(ci, 1.) + 3.1), 150.);
  } else if (hp.y > y0 + S + 10.) {
    // the glass below: a slow pool of light drifts through it, showing the etched lattice
    vec2 lc = u_org + vec2(W * (.5 + .38 * sin(u_time * .21)), Hh * (.48 + .30 * sin(u_time * .13 + 1.1)));
    vec2 dl = (pc - lc) * vec2(1., .9);
    float pool = exp(-dot(dl, dl) / (180. * 180.)) * (1. - u_still * .4);
    float Cc = 64.;
    vec2 q = mod(hp - vec2(W * .5, y0 + S + 10.), Cc) - Cc * .5;
    float r0 = Cc * .30;
    float sdf = min(sdBox(q, vec2(r0)), sdBox(vec2(q.x + q.y, q.x - q.y) * .70710678, vec2(r0)));
    float lw = max(1.5, 1.15 / u_dpr);
    float ln = (1. - smoothstep(lw * .3, lw, abs(sdf))) * min(1., 1.9 / lw + .2);
    col = (vec3(.036, .040, .050) * pool + vec3(.80, .64, .36) * ln * pool * .14 * smoothstep(y0 + S + 14., y0 + S + 50., hp.y)) * smoothstep(Hh, Hh - 70., hp.y);
  }
#else
  if (hp.y < S) {
    // the one glazed course along the top edge
    float ci = floor(hp.x / S);
    vec2 cc = u_org + vec2((ci + .5) * S, S * .5);
    float ga = glazedAt(ci);
    kilnAt(abs(ci + .5 - nc * .5) / (nc * .5), ga);
    col = light(pc, cc, S, ga, h21(vec2(ci, 0.) + 3.1), 240.);
  } else if (hp.y < S + 10.) {
    // the gilt rules of the border course: a gleam runs along them every ~20 s and the lamp warms them
    float yy = hp.y - S, ga = glazedAt(floor(hp.x / S));
    float rl = exp(-pow(yy - .4, 2.) / 1.6) + .7 * exp(-pow(yy - 9.6, 2.) / 1.6);
    float gx = hp.x - (mod(u_time * 95., W + 1000.) - 500.);
    vec2 dl = pc - u_light.xy;
    float lampG = u_light.z * exp(-dot(dl, dl) / (220. * 220.));
    col = vec3(1., .80, .46) * rl * (exp(-gx * gx / (70. * 70.)) * .62 * (1. - u_still) + lampG * .26) * (.40 + .60 * ga);
  } else {
    // the smoked glass: the lamp is only a breath, and a lattice of stars etched into the glass shows where it falls
    vec2 dl = (pc - u_light.xy) * vec2(1., 1.25);
    float pool = u_light.z * exp(-dot(dl, dl) / (250. * 250.));
    float Cc = 76.;
    vec2 q = mod(hp - vec2(W * .5, S + 10.), Cc) - Cc * .5;
    float r0 = Cc * .30;
    float sdf = min(sdBox(q, vec2(r0)), sdBox(vec2(q.x + q.y, q.x - q.y) * .70710678, vec2(r0)));
    float lw = max(1.25, 1.15 / u_dpr);   // never thinner than one internal pixel (a soft line, not a broken one)
    float ln = (1. - smoothstep(lw * .28, lw, abs(sdf))) * min(1., 1.6 / lw + .2);
    float fade = smoothstep(S + 14., S + 46., hp.y);
    // a second, fainter light drifts slowly through the glass on its own path, so the etching is always somewhere
    vec2 d2 = (hp - vec2(W * (.5 + .45 * sin(u_time * .09 + 2.)), Hh * (.64 + .22 * sin(u_time * .23)))) * vec2(.8, 1.4);
    float pool2 = exp(-dot(d2, d2) / (190. * 190.)) * (1. - u_still);
    col = vec3(.040, .044, .052) * pool + vec3(.80, .64, .36) * ln * (pool * .085 + pool2 * .07) * fade;
  }
#endif
  gl_FragColor = vec4(col + dither(), 1.);
}`,yt=nt+st+`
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
`:"")+nt+st+`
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
}`,L={cream:"#EAE0C6",creamL:"#FBF5E6",lapis:"#1A338E",lapisL:"#3A5CC4",turq:"#16807C",turqL:"#3FB3AA",ochre:"#B07A1C",ochreL:"#E3B158",line:"#120A07",grout:"#080506"},dt=c=>+c.toFixed(2);function j(c,t,b){const d=b*Math.SQRT1_2,z=b-d,m=[];for(let s=0;s<4;s++)for(const[l,h]of[[b,0],[d,z],[d,d],[z,d]]){const[g,A]=s===0?[l,h]:s===1?[-h,l]:s===2?[-l,-h]:[h,-l];m.push(`${dt(c+g)},${dt(t+A)}`)}return`M${m.join("L")}Z`}function ht(c){const t=[[0,0],[100,0],[0,100],[100,100]],b=[[50,0],[0,50],[100,50],[50,100]],d=(m,s,l,h)=>`<path d='M${m-10} ${s}L${m} ${s-10}L${m+10} ${s}L${m} ${s+10}Z' fill='${l}' ${h}/>`;if(c){const m=`stroke='${L.line}' stroke-width='1.7' stroke-linejoin='round'`,s=(l,h,g,A=.36,q=.3)=>`<radialGradient id='${l}' cx='${A}' cy='${q}' r='.80'><stop offset='0' stop-color='${g}'/><stop offset='.66' stop-color='${h}'/></radialGradient>`;return`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs>${s("s",L.lapis,L.lapisL)}${s("t",L.turq,L.turqL,.28,.22)}${s("w",L.cream,L.creamL)}${s("o",L.ochre,L.ochreL)}<linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.14'/><stop offset='.45' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.26'/></linearGradient></defs><rect width='100' height='100' fill='url(#t)'/><path d='${j(51,51.6,46)}' fill='#02060F' fill-opacity='.30'/><path d='${j(50,50,46)}' fill='url(#s)' ${m}/><path d='${j(51,51.4,24)}' fill='#000' fill-opacity='.30'/><path d='${j(50,50,24)}' fill='url(#w)' ${m}/><path d='${j(50,50,9)}' fill='url(#o)' ${m}/>${t.map(([l,h])=>d(l,h,"url(#o)",m)).join("")}${b.map(([l,h])=>`<circle cx='${l}' cy='${h}' r='3.1' fill='${L.lapis}' ${m}/>`).join("")}<rect width='100' height='100' fill='url(#h)'/><path d='M1.3 98.7V1.3H98.7' fill='none' stroke='#fff' stroke-opacity='.20' stroke-width='1.2'/><rect x='.45' y='.45' width='99.1' height='99.1' fill='none' stroke='${L.grout}' stroke-width='.9'/></svg>`}const z="stroke='#5E5546' stroke-width='1.1' stroke-linejoin='round'";return`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><defs><linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='.05'/><stop offset='1' stop-color='#000' stop-opacity='.26'/></linearGradient></defs><rect width='100' height='100' fill='#131A28'/><path d='${j(50,50,46)}' fill='#18203A' ${z}/><path d='${j(50,50,24)}' fill='#1C2642' ${z}/><path d='${j(50,50,9)}' fill='#131A28' ${z}/>${t.map(([m,s])=>d(m,s,"#1B2131",z)).join("")}<rect width='100' height='100' fill='url(#h)'/><path d='M1.3 98.7V1.3H98.7' fill='none' stroke='#fff' stroke-opacity='.05' stroke-width='1.2'/><rect x='.45' y='.45' width='99.1' height='99.1' fill='none' stroke='#04060B' stroke-width='1.2'/></svg>`}let et=null;function Tt(){if(et)return et;const c="kashi",t=`html[data-theme="${c}"]`,b="#06101F",d="#0B1830",z="#0F1F3B",m="#142748",s="#0E1C36",l="#19110E",h="#F2E4D4",g="#CDB29E",A="#F1ECE0",q="#D6CFBF",T="#B7BECB",J="#A5ACBC",F="#3CCBC4",e="#5ED8D2",f="#D9A441",at="#B0802A",R="#04201F",B="cubic-bezier(.3,1.3,.5,1)",O="cubic-bezier(.16,1,.3,1)",y=n=>`rgba(230,216,182,${n})`,v=n=>`rgba(60,203,196,${n})`,rt=`${t} [data-tour="kpi-strip"] > div > div, ${t} [data-tour="health-cards"] > div > div`,K=n=>`${t} [data-tour="kpi-strip"] > div > div${n}, ${t} [data-tour="health-cards"] > div > div${n}`,P=`${t} div:has(> [data-tour="detail-hero"])`,G={fontFamily:"'Inter Tight', 'Inter', sans-serif",fontWeight:560,letterSpacing:"-0.02em",fontVariantNumeric:"tabular-nums lining-nums"},N="inset 0 1px 0 rgba(255,255,255,.07), inset 0 -1px 0 rgba(0,0,0,.45), 0 10px 26px -18px rgba(0,0,0,.9)",Y="inset calc(var(--kz-lx, 0) * 1px) calc(var(--kz-ly, -1) * 1px) 0 rgba(150,235,228,.30)",V=tt("<svg xmlns='http://www.w3.org/2000/svg' width='60' height='18' viewBox='0 0 60 18'><rect width='60' height='18' fill='#19110E'/><path d='M0 .25h60M0 9.25h60M.25 0v9M30.25 0v9M15.25 9v9M45.25 9v9' stroke='#140C0A' stroke-width='.5'/></svg>"),X=tt(ht(!0)),E=tt(ht(!1)),a=n=>tt(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='10' viewBox='0 0 14 10'><rect width='14' height='10' fill='${n?"#0B0D14":"#0C111B"}'/><path d='M7 2.2 L12.6 5 L7 7.8 L1.4 5Z' fill='${n?"#1E3A9C":"#1A2236"}' stroke='${n?"#05060A":"#3A3830"}' stroke-width='.5'/><path d='M7 3.6 L9.8 5 L7 6.4 L4.2 5Z' fill='${n?"#3FB3AA":"#222C44"}'/><rect y='0' width='14' height='.8' fill='#C29A4E'/><rect y='9.2' width='14' height='.8' fill='#8A6A33'/></svg>`),o=a(!0),r=a(!1),i="linear-gradient(90deg, #E9C27A 0 1px, #8A6526 1px 2px, rgba(0,0,0,.45) 2px 4px, transparent 4px calc(100% - 4px), rgba(0,0,0,.45) calc(100% - 4px) calc(100% - 2px), #8A6526 calc(100% - 2px) calc(100% - 1px), #E9C27A calc(100% - 1px))";return et={key:c,name:"Kashi",mode:"dark",group:"2.0",blurb:"A living frieze of Lahore star tiles that catches the light as you move. The glazed tiles show the share of projects approved.",swatch:{side:l,page:b,hero:"#0A1428",accent:F,line:f},fonts:[it("Readex Pro","v2/kashi-readex.woff2","160 700"),it("Inter Tight","v2/inter-tight.woff2","100 900"),it("JetBrains Mono","v2/jetbrains-mono.woff2","100 800")],font:{display:"'Readex Pro', 'Inter', sans-serif",mono:"'JetBrains Mono', 'IBM Plex Mono', monospace"},type:{display:{fontWeight:600,letterSpacing:"-0.01em"},h1:{fontWeight:600,letterSpacing:"-0.01em"},h2:{fontWeight:600,letterSpacing:"-0.01em"},metricXL:G,metric:G,metricSm:G,label:{fontFamily:"'Readex Pro', 'Inter', sans-serif",fontWeight:600,fontSize:10.5,letterSpacing:"0.08em"}},r:{sm:4,md:8,lg:10,xl:14},brand:{blue:F,blueBright:e,gold:f,goldDeep:at,goldText:f,blueText:F,navy:"#0B1830",navyDeep:b},data:{positive:"#5FD3B0",info:"#7AA7FF",warning:"#F0B44C",danger:"#FF6B6B",neutral:"#A3AABA",violet:"#B39AFF",cyan:"#66D9F2"},tokens:{page:b,pageAlt:b,surface:d,surfaceRaised:z,surfaceHi:m,surfaceFloat:s,surfaceOver:s,glass:d,sidebar:l,sidebarFg:h,sidebarFgSoft:g,sidebarFgOn:"#FFFFFF",sidebarName:"#FFFFFF",sidebarBorder:"rgba(242,228,212,.12)",sidebarHover:"rgba(242,228,212,.06)",sidebarLogoFilter:"brightness(0) invert(1)",header:"rgba(6,16,31,.74)",border:y(.08),borderStrong:y(.15),borderAccent:v(.45),text:A,textSoft:q,muted:T,dim:J,onAccent:R,inputBg:"#0A1629",inputBorder:y(.16),inputFocus:F,rowAlt:"transparent",rowHover:v(.07),rowActive:v(.12),shadowSm:"inset 0 1px 0 rgba(255,255,255,.06)",shadow:N,shadowLg:`${N}, 0 24px 48px -24px rgba(0,0,0,.9)`,glowSoft:n=>`0 0 0 1px ${n}88, inset 0 1px 0 rgba(255,255,255,.08)`,glowRingHover:n=>`0 0 0 1.5px ${n}, 0 0 0 4px ${n}22, inset 0 1px 0 rgba(255,255,255,.10)`,wash:"16",washStrong:"28",badge:"24",ring:"55",glow:"40",goldText:f,cursorLight:v(.05),cursorLightHero:"transparent",ambient:"none",hero:"rgba(8,20,40,.62)",heroBorder:y(.14),heroFg:A,heroFgSoft:q,heroFgMuted:T,heroFgDim:J,heroDivider:"transparent",heroAccent:"#F6EEDC",heroMotifA:"transparent",heroMotifB:"transparent",heroGlowA:"transparent",heroGlowB:"transparent",blue:F,blueBright:e,gold:f},css:ft(c,{tip:s,navActive:"linear-gradient(180deg, #16305A, #0F2347)",navShadow:`inset 0 0 0 1px ${v(.42)}, inset 0 1px 0 rgba(255,255,255,.14), 0 6px 16px -10px rgba(0,0,0,.9)`,navOn:"#FFFFFF",rail:f,railGlow:"0 0 10px rgba(217,164,65,.6)",tile:`radial-gradient(circle at 35% 30%, ${e}, #1E8F8A)`,tileExtra:`box-shadow: inset 0 0 0 1px rgba(255,255,255,.25), 0 0 0 2px ${f}55 !important;`,icon:R,hoverIcon:"#FFFFFF",hoverTile:"rgba(242,228,212,.07)",tabOn:e,tabArt:`background: ${r} 0 0 / 14px 10px repeat-x, ${l};`})+`
${t} body { background: ${b} !important; }
${t} .pmo-grid { display: none !important; }
${t} body, ${t} table { font-variant-numeric: tabular-nums; }
${t} ::selection { background: ${v(.35)}; color: #FFFFFF; }
${vt(c,{see:{shell:"transparent",page:"rgba(6,16,31,.30)"},tilt:!1})}
${xt(c,{rise:10,ms:480,step:40,ease:B})}
/* KPI cards rise diagonally from the top-left by grid position (two tiers of the same wave) */
${[1,2,3,4,5,6,7,8].map(n=>`${t}[data-enter] [data-tour="kpi-strip"] > div:nth-child(${n}), ${t}[data-enter] [data-tour="health-cards"] > div:nth-child(${n}) { animation-delay: ${(n-1)*40}ms; }`).join(`
`)}
canvas.pmo-living-app, canvas.pmo-living-hero, canvas.pmo-living-sidebar { animation: kzFade .6s ease-out backwards; }
${t}[data-enter-kind="tab"] [data-tour="hero"] > .pmo-scan { animation: none !important; }
@keyframes kzFade { from { opacity: 0; } }

/* ── sidebar: fired brick (drawn live on computers; the crisp brick under it is the fallback and the phone drawer) ── */
${t} [data-sidebar] { background: ${V} 0 0 / 60px 18px, ${l} !important; box-shadow: 1px 0 0 rgba(0,0,0,.6), 2px 0 0 rgba(217,164,65,.10) !important; border-right: 0 !important; }
${t} [data-sidebar] > [data-tour="brand"] { padding-bottom: 48px !important; border-bottom-color: rgba(0,0,0,.5) !important; }
${t} [data-sidebar] > [data-tour="brand"]::after, ${t} [data-sidebar] > [data-tour="brand"]::before {
  content: ""; position: absolute; left: 0; right: 0; bottom: 9px; height: 26px; pointer-events: none; background: ${E} 0 0 / var(--kz-sw, 26px) 26px repeat-x; }
${t} [data-sidebar] > [data-tour="brand"]::after { box-shadow: 0 -3px 0 -2px ${f}99, 0 3px 0 -2px ${f}99; }
${t} [data-sidebar] > [data-tour="brand"]::before { z-index: 1; background: linear-gradient(100deg, transparent 42%, rgba(255,250,235,.55) 50%, transparent 58%) -80% 0 / 45% 100% no-repeat, ${X} 0 0 / var(--kz-sw, 26px) 26px repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-sg, 13px))); animation: kzCourseGlint 13s ease-in-out 2s infinite; }
@keyframes kzCourseGlint { 0%, 82% { background-position: -80% 0, 0 0; } 100% { background-position: 180% 0, 0 0; } }
${t} [data-sidebar] [data-nav] { border-radius: 9px !important; position: relative; transition: background .2s ease, color .2s ease !important; }
${t} [data-sidebar] [data-nav] > div { border-radius: 7px !important; transition: box-shadow .35s ${B}, background .25s ease !important; }
${t} [data-sidebar] [data-nav]:not([aria-current]):hover > div { box-shadow: inset 0 0 0 1px ${v(.55)}, 0 0 0 3px ${v(.12)} !important; }
${t} [data-sidebar] [data-nav][aria-current="page"] > span:first-child { width: 3px !important; top: 9px !important; bottom: 9px !important; border-radius: 0 3px 3px 0 !important; }
${t} [data-sidebar] button[aria-label$="sidebar"], ${t} [data-sidebar] > button[title$="sidebar"] { background: #2C1914 !important; border-color: rgba(242,228,212,.28) !important; color: ${h} !important; box-shadow: 0 0 0 3px rgba(20,8,4,.7) !important; }
${t} [data-tour="account-tools"] { border-top-color: rgba(0,0,0,.45) !important; box-shadow: inset 0 1px 0 rgba(242,228,212,.06); }
${t} [data-tour="account-tools"] > div > div:first-child { background: radial-gradient(circle at 35% 30%, ${e}, #1E8F8A) !important; color: ${R} !important; box-shadow: 0 0 0 2px #1A0A05, 0 0 0 3px ${f}88 !important; font-weight: 700 !important; }
${t} [data-role-label] { color: #B4F3EE !important; background: ${v(.12)} !important; border-color: transparent !important; box-shadow: inset 0 0 0 1px ${v(.35)}; }
${t} [data-nav]:not([data-nav="upd"]) > div ~ span[style*="min-width"] { background: ${F} !important; color: ${R} !important; box-shadow: none !important; }
${t} #pmo-bottom-tabs span[aria-label$="new"] { background: ${F} !important; color: ${R} !important; box-shadow: none !important; }
${t} [data-tour="brand"] div[style*="width: 13px"] { background: ${f} !important; opacity: 1 !important; }
${t} [data-topbar] span[style*="width: 11px"] { background: ${F} !important; opacity: 1 !important; }
${t} #pmo-bottom-tabs .pmo-ico-glow, ${t} [data-sidebar] .pmo-ico-glow { filter: none !important; animation: none !important; }
${t} [data-tour="account-tools"] div[style*="opacity: 0.75"][style*="rgba(255, 255, 255, 0.05)"] { opacity: 1 !important; background: rgba(20,8,4,.55) !important; color: ${g} !important; }

/* ── top bar: cobalt-night glass (no blur over the living layer), an ochre hairline ── */
${t} [data-topbar] { border-bottom: 1px solid ${y(.1)} !important; box-shadow: inset 0 -1px 0 rgba(0,0,0,.35), 0 1px 0 rgba(217,164,65,.08) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
${t} [data-tour="page-title"] { font-weight: 600 !important; letter-spacing: -0.01em !important; }

/* ── the dashboard header: one slim glazed course along its top edge (the fired panel framed in gilt, the unfired
   biscuit fading into the wall towards the ends), the figures on smoked glass below; a gilt hairline divides them ── */
${t} [data-tour="hero"] { border-color: ${y(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 18px 40px -24px rgba(0,0,0,.9) !important; }
@media (min-width: 720px) {
  ${t} [data-tour="hero"] { padding-top: calc(var(--kz-S, 40px) + 36px) !important; padding-bottom: 30px !important; }
  ${t} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"] { position: relative; width: 1px !important; align-self: stretch !important; margin: 4px 0;
    background: linear-gradient(180deg, transparent, rgba(194,145,63,.75) 22%, #E9C27A 50%, rgba(194,145,63,.75) 78%, transparent) !important; overflow: visible; }
  /* a glint runs down the gilt now and then; a small gilt lozenge sits at its middle */
  ${t} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"]::after { content: ""; position: absolute; left: -1px; width: 3px; top: 0; bottom: 0; pointer-events: none; opacity: 0;
    background: radial-gradient(1.5px 26px at 50% 50%, #FFF6DC, rgba(255,230,170,.55) 45%, transparent); transform: translateY(-55%); animation: kzGiltRun 9s ease-in-out 3s infinite; will-change: transform, opacity; }
  ${t} [data-tour="hero"] > div[style^="width: 1px; align-self: stretch"]::before { content: ""; position: absolute; left: -4px; top: calc(50% - 4.5px); width: 9px; height: 9px; transform: rotate(45deg); pointer-events: none;
    background: linear-gradient(135deg, #F7DA95, #B98A3A 55%, #7E5A22); box-shadow: 0 0 0 1.5px #0A1428, 0 0 10px rgba(233,194,122,.45); }
  ${t} [data-tour="hero"] > .pmo-scan {
    background: linear-gradient(90deg, rgba(10,21,40,.94), rgba(10,21,40,.70) 16%, rgba(10,21,40,.42) 34%, rgba(10,21,40,.30) 45%, rgba(10,21,40,.30) 55%, rgba(10,21,40,.42) 66%, rgba(10,21,40,.70) 84%, rgba(10,21,40,.94)) 0 0 / 100% calc(var(--kz-S, 40px) + 10px) no-repeat,
      ${r} 0 var(--kz-S, 40px) / 14px 10px repeat-x, ${E} 0 0 / var(--kz-S, 40px) var(--kz-S, 40px) repeat-x,
      linear-gradient(180deg, rgba(0,0,0,.50), transparent) 0 calc(var(--kz-S, 40px) + 10px) / 100% 14px no-repeat,
      radial-gradient(calc(var(--kz-hg, 0px) * 1.25 + 40px) 64px at 50% calc(var(--kz-S, 40px) + 10px), rgba(63,179,170,.11), transparent),
      radial-gradient(70% 140% at 50% 100%, #0E1D3A, #0A1528 70%, #08111F);
  }
  ${t} [data-tour="hero"] > .pmo-scan::before {
    background: ${i} 50% 0 / calc(var(--kz-hg, 0px) * 2) calc(var(--kz-S, 40px) + 10px) no-repeat,
      ${o} 0 var(--kz-S, 40px) / 14px 10px repeat-x, ${X} 0 0 / var(--kz-S, 40px) var(--kz-S, 40px) repeat-x;
    clip-path: inset(0 calc(50% - var(--kz-hg, 0px)) calc(100% - var(--kz-S, 40px) - 10px) calc(50% - var(--kz-hg, 0px)));
  }
}
@keyframes kzGiltRun { 0%, 62% { transform: translateY(-55%); opacity: 0; } 68% { opacity: 1; } 94% { opacity: 1; } 100% { transform: translateY(55%); opacity: 0; } }
${t}[data-calm] [data-tour="hero"] > div[style^="width: 1px"]::after, ${t}[data-calm] [data-tour="hero"] > div[style^="width: 1px"]::before { animation: none; }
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
${P} { background: linear-gradient(180deg, rgba(8,20,40,.66) calc(100% - 47px), rgba(8,20,40,.10) calc(100% - 45px)) !important; border-color: ${y(.16)} !important; box-shadow: 0 0 0 1px rgba(0,0,0,.45), 0 14px 30px -20px rgba(0,0,0,.9) !important; padding-bottom: 58px !important; }
${t} [data-tour="detail-hero"] h2 { font-weight: 600 !important; letter-spacing: -0.01em !important; text-decoration: underline 2px ${f}; text-underline-offset: 7px; text-decoration-skip-ink: none; }
${t} [data-tour="detail-hero"] [style*="monospace"], ${t} [data-tour="detail-hero"] code { font-family: 'JetBrains Mono', monospace !important; }
/* their friezes: crisp drawn tiles, biscuit at the ends and glazed in the centre up to the approved share; a glint
   crosses them every 11 s and on arrival */
${t} [data-tour="projects-hero"]::before, ${P}::before { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: ${E} 0 0 / var(--kz-fw, var(--kz-fh, 42px)) 100% repeat-x; border-radius: 3px; opacity: 1 !important; inset: auto 12px 6px 12px;
  box-shadow: 0 0 0 1px rgba(0,0,0,.55), 0 -1px 0 ${f}55;
  -webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,.30), rgba(0,0,0,.62) 22%, #000 42%, #000 58%, rgba(0,0,0,.62) 78%, rgba(0,0,0,.30));
  mask-image: linear-gradient(90deg, rgba(0,0,0,.30), rgba(0,0,0,.62) 22%, #000 42%, #000 58%, rgba(0,0,0,.62) 78%, rgba(0,0,0,.30)); }
${t} [data-tour="projects-hero"]::after, ${P}::after { content: ""; position: absolute; left: 12px; right: 12px; bottom: 6px; height: var(--kz-fh, 42px); pointer-events: none; z-index: 0;
  background: linear-gradient(100deg, transparent 42%, rgba(255,255,255,.42) 50%, transparent 58%) -60% 0 / 40% 100% no-repeat, ${i} 50% 0 / calc(var(--kz-gw, 0px) * 2) 100% no-repeat, ${X} 0 0 / var(--kz-fw, var(--kz-fh, 42px)) 100% repeat-x;
  clip-path: inset(0 calc(50% - var(--kz-gw, calc(var(--kz-share, .3) * 50%)))); animation: kzFriezeGlint 8s ease-in-out infinite; border-radius: 3px; }
${P} { --kz-fh: 38px; }
@keyframes kzFriezeGlint { 0%, 55% { background-position: -60% 0, 50% 0, 0 0; } 100% { background-position: 160% 0, 50% 0, 0 0; } }
${t}[data-enter] [data-tour="projects-hero"]::after, ${t}[data-enter] ${P.slice(t.length+1)}::after { animation: kzFriezeArrive 1.1s ease-out both; }
@keyframes kzFriezeArrive { from { background-position: -60% 0, 50% 0, 0 0; } to { background-position: 160% 0, 50% 0, 0 0; } }
${t}[data-calm] [data-tour="projects-hero"]::after, ${t}[data-calm] ${P.slice(t.length+1)}::after { animation: none; }

/* ── KPI cards: glazed cobalt plaques (the card and its figures stay flat; the glaze facet behind them tilts) ── */
${t} .pmo-page div:has(> .recharts-responsive-container) { margin-top: 4px; }
${rt} { background: linear-gradient(180deg, ${z}, ${d}) !important; transform: none !important; isolation: isolate; border-color: ${y(.1)} !important;
  box-shadow: ${Y}, 0 0 0 1px rgba(0,0,0,.55), 0 10px 22px -16px rgba(0,0,0,.95) !important; transition: box-shadow .4s ease, border-color .4s ease !important; }
${K("::before")} { content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1; pointer-events: none;
  background: radial-gradient(130% 70% at 30% -10%, rgba(255,255,255,.09), transparent 55%), linear-gradient(180deg, #13284A, #0C1A33 70%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), inset 0 -1px 0 rgba(0,0,0,.4), inset 0 2px 0 0 ${f}AA;
  transform: perspective(700px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transform-origin: 50% 50%; }
${K("::after")} { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .3s ease;
  background: radial-gradient(70px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,.10), transparent 70%), radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${v(.06)}, transparent 70%); }
${K("[data-spot]::after")} { opacity: 1; }
${K("[data-kz-lp]")} { border-color: ${v(.6)} !important; box-shadow: ${Y}, 0 0 0 3px ${v(.16)}, 0 10px 22px -16px rgba(0,0,0,.95) !important; }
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
  background: linear-gradient(180deg, ${f} 0 1px, ${e} 1px, #1E9C96 3px, ${f} 3px) !important; box-shadow: 0 0 12px -2px ${v(.7)} !important;
  transition: left .42s ${B}, width .42s ${B} !important; }
${t} [data-tour="tab-strip"] > div:last-child::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent); transform: translateX(-120%); }
${t}[data-enter-kind="tab"] [data-tour="tab-strip"] > div:last-child::after { animation: kzBarGlint .5s ease-out .38s; }
@keyframes kzBarGlint { from { transform: translateX(-120%); } to { transform: translateX(120%); } }
${t} .pmo-in.pmo-scroll:has(> [data-tour="tab-strip"]) + div[style*="text-align: center"] { background: rgba(6,16,31,.80); border-radius: 12px; padding: 4px 12px; width: fit-content; margin: 0 auto; }

/* ── tables: a header plate with a cream grout hairline; the hovered row takes a turquoise wash and an ochre edge ── */
${t} table thead th { background: #08142A !important; color: ${q} !important; font-family: 'Readex Pro', 'Inter', sans-serif; font-weight: 600; font-size: 10.5px !important; letter-spacing: .08em !important; text-transform: uppercase;
  box-shadow: inset 0 -1px 0 ${y(.22)} !important; border-bottom-color: transparent !important; }
${t} [data-tour="projects-thead"] > tr:first-child > th { padding-top: 10px !important; padding-bottom: 8px !important; line-height: 14px !important; height: 34px; box-sizing: border-box; }
${t} table tbody td { border-bottom-color: rgba(230,216,182,.05) !important; }
${t} table, ${t} [data-tour="projects-table"], ${t} [data-tour="projects-filters"] { background-color: ${d} !important; }
${t} table tbody tr > td { background-color: ${d}; }
${t} table tbody tr:hover > td { background: linear-gradient(90deg, ${v(.1)}, ${v(.03)} 60%), ${d} !important; }
${t} table tbody tr:not([data-pcr]):not([data-closed]):hover > td:first-child { box-shadow: inset 2px 0 0 ${f} !important; }
${t} table tbody td > span[aria-hidden="true"][style*="width: 96px"] { background: linear-gradient(90deg, transparent, ${d} 55%) !important; }
${t} table td [style*="monospace"] { font-family: 'JetBrains Mono', monospace !important; }

/* ── charts: bars rise like tiles being set, the line draws in, a bead glints on the last point ── */
${t} .recharts-cartesian-grid-horizontal line { stroke: ${y(.07)} !important; stroke-dasharray: 2 5 !important; }
${t} .recharts-cartesian-grid-vertical line, ${t} .recharts-cartesian-axis-line, ${t} .recharts-cartesian-axis-tick-line { stroke-opacity: 0 !important; }
${t} .recharts-cartesian-axis-tick-value, ${t} .recharts-cartesian-axis-tick text { fill: ${T} !important; font-variant-numeric: tabular-nums; }
${t} #pmoActualFill stop:first-child { stop-color: ${F}; stop-opacity: .32; }
${t} #pmoActualFill stop:last-child { stop-color: ${F}; stop-opacity: 0; }
${t} #pmoPlannedFill stop:first-child { stop-opacity: .12; }
${t} .recharts-line-curve, ${t} .recharts-area-curve { filter: drop-shadow(0 0 3px rgba(60,203,196,.45)); }
${t} .recharts-bar-rectangle { transform-box: fill-box; transform-origin: 50% 100%; animation: kzBar .48s ${B} .1s backwards; }
${Array.from({length:12},(n,p)=>`${t} .recharts-bar-rectangle:nth-child(${p+2}) { animation-delay: ${100+(p+1)*30}ms; }`).join(`
`)}
${t} .recharts-bar-rectangle path { stroke: rgba(230,216,182,.55); stroke-width: 1px; stroke-dasharray: 0 0; paint-order: stroke; }
@keyframes kzBar { from { transform: scaleY(0); } }
${t} .recharts-area, ${t} .recharts-line { animation: kzLine .9s ${O} .22s backwards; }
@keyframes kzLine { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
${t} .recharts-sector { stroke: ${b} !important; stroke-width: 2px; }
${t} .recharts-tooltip-cursor { fill: ${v(.06)} !important; }
${t} .recharts-tooltip-wrapper > div { background: ${s} !important; border: 1px solid ${f}88 !important; box-shadow: 0 18px 36px -18px rgba(0,0,0,.85) !important; }
${t} [role="tooltip"] { border: 1px solid ${f}66 !important; box-shadow: 0 24px 44px -22px rgba(0,0,0,.9) !important; }
${t} .kz-bead { fill: ${e}; stroke: #FFFFFF; stroke-width: 1.5px; pointer-events: none; transform-box: fill-box; transform-origin: center; animation: kzBead .9s ${B} both; }
@keyframes kzBead { 0% { transform: scale(0); } 55% { transform: scale(1.8); filter: drop-shadow(0 0 6px #fff); } 100% { transform: scale(1); } }

/* buttons press; the turquoise primary is magnetic */
${t} button:active { scale: .975; }
${t} .pmo-world button[style*="background: rgb(24, 80, 120)"] { background: ${F} !important; color: ${R} !important; }
${t} [data-kpi] button[aria-label^="Edit"] { position: absolute !important; right: 8px; bottom: 8px; }
/* every KPI label stays whole (no clipped word at 1280-1440): a tighter label, a smaller badge, slimmer side padding */
${t} [data-kpi] > div { padding-left: 13px !important; padding-right: 12px !important; }
${t} [data-kpi] div[title][style*="line-clamp"] { font-size: 9.6px !important; letter-spacing: .035em !important; }
${t} [data-kpi] div:has(> div[title][style*="line-clamp"]) { gap: 7px !important; }
${t} [data-kpi] div:has(> div[title][style*="line-clamp"]) > div:first-child:not([title]) { width: 24px !important; height: 24px !important; }

/* ── every small mark readable: badges, row actions, pencils and fixed data colours, each set into the design ── */
${t} span[style*="background: rgb(255, 107, 107)"] { background: #C8323C !important; color: #FFFFFF !important; box-shadow: 0 0 0 1.5px rgba(6,16,31,.9) !important; }
${t} button[style*="background: rgb(60, 203, 196)"], ${t} button[style*="background: rgb(60, 203, 196)"] svg { color: ${R} !important; }
${t} [data-kpi] button[aria-label^="Edit"], ${t} .pmo-near button[aria-label^="Edit hover text"] { opacity: 1 !important; color: ${T} !important; }
${t} [data-kpi] button[aria-label^="Edit"]:hover, ${t} .pmo-near button[aria-label^="Edit hover text"]:hover { color: ${e} !important; }
${t} td div[style*="opacity: 0.4"]:has(> button[aria-label="Edit project"]) { opacity: 1 !important; }
${t} td button[aria-label="Edit project"] { color: ${T} !important; }
${t} tbody tr:not(:hover) button[aria-label="Delete project"] { color: ${T} !important; }
${t} tbody tr:hover button[aria-label="Delete project"] { color: #FF8A8A !important; }
${t} .past-dot[style*="min-width: 18px"] { animation: kzDot 2.6s ease-in-out infinite !important; opacity: 1 !important; background: ${f} !important; color: #1A1206 !important; }
@keyframes kzDot { 0%, 100% { box-shadow: 0 0 0 0 rgba(217,164,65,.55); } 50% { box-shadow: 0 0 0 5px rgba(217,164,65,0); } }
${t} div[style*="color: rgb(74, 155, 224)"] { color: #8DC2F2 !important; }
${t} div[style*="color: rgb(34, 196, 168)"] { color: #5FE0C8 !important; }
${t} [data-tour="risk-header"] span[style*="color: rgb(229, 72, 77)"] { color: #FF8589 !important; }

/* ── phone tab bar: a strip of tiles along its top edge (glazed up to the approved share), a glint every 12 s ── */
${t} #pmo-bottom-tabs { background: ${l} !important; border-top: 0 !important; box-shadow: 0 -8px 22px -14px rgba(0,0,0,.8) !important; }
${t} #pmo-bottom-tabs::before { background: ${r} 0 0 / 14px 10px repeat-x, ${V} 0 10px / 60px 18px, ${l}; }
${t} #pmo-bottom-tabs::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 10px; pointer-events: none; z-index: -1;
  background: linear-gradient(100deg, transparent 40%, rgba(255,255,255,.6) 50%, transparent 60%) -100% 0 / 50% 10px no-repeat, ${o} 0 0 / 14px 10px repeat-x;
  clip-path: inset(0 calc((1 - var(--kz-share, .3)) * 100%) 0 0); animation: kzTabGlint 12s ease-in-out infinite; }
@keyframes kzTabGlint { 0%, 78% { background-position: -100% 0, 0 0; } 100% { background-position: 250% 0, 0 0; } }
${t} #pmo-bottom-tabs .pmo-live-dot { width: 22px !important; height: 3px !important; border-radius: 2px !important; top: 15px !important; background: ${e} !important; box-shadow: 0 0 10px ${v(.7)} !important; }

/* ── reduced motion: the still frame ── */
${t}[data-calm] #pmo-bottom-tabs::after { animation: none; }

/* ── phone: the top of the stacked header is a full-bleed frieze stage; the verdict sits on a plate below it ── */
@media (max-width: 719px) {
  ${t} [data-tour="hero"] { padding-top: calc(var(--kz-S, 48px) + 46px) !important; background: #0A1428 !important; }
  ${t} [data-tour="hero"] > .pmo-scan {
    background: linear-gradient(90deg, rgba(10,20,40,.88), rgba(10,20,40,.45) 30%, rgba(10,20,40,.25) 50%, rgba(10,20,40,.45) 70%, rgba(10,20,40,.88)) 0 0 / 100% calc(20px + var(--kz-S, 48px)) no-repeat,
      ${r} 0 0 / 14px 10px repeat-x, ${E} 0 10px / var(--kz-S, 48px) var(--kz-S, 48px) repeat-x, ${r} 0 calc(10px + var(--kz-S, 48px)) / 14px 10px repeat-x,
      linear-gradient(180deg, rgba(0,0,0,.55), transparent) 0 calc(20px + var(--kz-S, 48px)) / 100% 16px no-repeat, #0A1428; }
  ${t} [data-tour="hero"] > .pmo-scan::before {
    background: ${i} 50% 0 / calc(var(--kz-hg, 0px) * 2) calc(20px + var(--kz-S, 48px)) no-repeat, ${o} 0 0 / 14px 10px repeat-x, ${X} 0 10px / var(--kz-S, 48px) var(--kz-S, 48px) repeat-x,
      ${o} 0 calc(10px + var(--kz-S, 48px)) / 14px 10px repeat-x;
    clip-path: inset(0 calc(50% - var(--kz-hg, 0px)) calc(100% - 20px - var(--kz-S, 48px)) calc(50% - var(--kz-hg, 0px))); }
  /* the light layer covers the course and the upper glass only (verdict, CPI, SPI): half the pixels to blend */
  ${t} [data-tour="hero"] > .pmo-scan > canvas.pmo-living-hero { height: calc(var(--kz-S, 48px) + 330px) !important; bottom: auto !important; }
  ${t} [data-tour="hero"] > div:has(.pmo-verdict) { background: rgba(10,20,40,.80); border-radius: 12px; padding: 10px 12px; margin: -6px -4px 0; }
  ${t} [data-tour="kpi-strip"], ${t} [data-tour="health-cards"] { gap: 14px !important; }
  ${t} [data-sidebar] { background: ${V} 0 0 / 60px 18px, ${l} !important; }
}
`,live(n){const p=!!n.calm;mt(n,{see:b,tiltMax:3}),Ft(p)}},et}function Ft(c){const t=document.documentElement,b=matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<600,d=b||innerWidth<720,z=!!window.__PMO_SIM__,m=()=>performance.now(),s=m(),l="pmo-v2-moment-kashi",h='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, .pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',g={v:.3,t:.3,at:m()},A={S:40,nc:29,now:0};try{const a=parseFloat(sessionStorage.getItem("pmo-kashi-share"));a>=0&&a<=1&&(g.v=g.t=a)}catch{}const q=a=>{if(a>=0&&a<=1){g.t=a,c&&(g.v=a);try{sessionStorage.setItem("pmo-kashi-share",String(a))}catch{}t.style.setProperty("--kz-share",a.toFixed(3))}},T=a=>{a&&(a.totalCount>0&&a.approvedCount>=0?q(a.approvedCount/a.totalCount):a.approvedShare>=0&&q(a.approvedShare))};addEventListener("pmo:portfolio",a=>T(a.detail)),T(window.__PMO_PORTFOLIO__);const J=()=>{if(document.hidden)return;const a=document.querySelector('[data-kpi="approved"]');if(!a)return;const o=/(\d+)\s+of\s+(\d+)/.exec(a.textContent||"");o&&+o[2]>0&&q(+o[1]/+o[2])};t.style.setProperty("--kz-share",g.t.toFixed(3)),window.__PMO_PORTFOLIO__||(J(),setInterval(J,1500));const F=()=>{if(!document.hidden)for(const[a,o,r,i,n]of[['[data-tour="projects-hero"]',42,24,"--kz-fw","--kz-gw"],['div:has(> [data-tour="detail-hero"])',38,24,"--kz-fw","--kz-gw"],['[data-sidebar] > [data-tour="brand"]',26,0,"--kz-sw","--kz-sg"]]){const p=document.querySelector(a);if(!p)continue;const u=p.clientWidth-r;if(u<=0)continue;const x=Math.max(1,Math.round(u/o)),D=u/x,w=g.t*x;let S=g.t<=0?0:Math.round(w);(x-S)%2&&(S+=w>S?1:-1),S=Math.max(g.t>0?2-x%2:0,Math.min(x,S));const M=D.toFixed(2)+"px",I=(S*D/2).toFixed(2)+"px";p.style.getPropertyValue(i)!==M&&p.style.setProperty(i,M),p.style.getPropertyValue(n)!==I&&p.style.setProperty(n,I)}};F(),setInterval(F,1e3);const e={stamp:-1,t:0,hand:0,handApp:0,near:0,sideR:0,ptr:{x:innerWidth*.62,y:180,at:-1e9,in:!1},pres:0,real:0,hist:[],tr:Array.from({length:8},()=>[0,0,0,0]),light:[innerWidth*.62,180,0],region:null,regionAt:-1e9,wave:[0,0,9,0],waveT0:-1e9,waveSide:!1,touch:null,scrollY:0,edgeAt:0,edge:"",edgeList:-1e9,edgeEls:[],kiln:{state:"done",t0:0,base:0,k:1,swept:!1,sweptAt:0,lastTxt:"",lastChange:0,at:0,seenAt:0},geoAt:0};let f=!1;try{f=!!sessionStorage.getItem(l)}catch{}!f&&!c&&!z&&(e.kiln.state="wait"),b||(addEventListener("pointermove",a=>{e.ptr.x=a.clientX,e.ptr.y=a.clientY,e.ptr.at=m(),e.ptr.in=!0},{passive:!0}),addEventListener("pointerout",a=>{a.relatedTarget||(e.ptr.in=!1)},{passive:!0}),addEventListener("blur",()=>{e.ptr.in=!1},{passive:!0}));const at=a=>{if(a-e.regionAt<400)return e.region;e.regionAt=a;const o=document.querySelector('[data-tour="hero"]')||document.querySelector('[data-tour="projects-hero"]')||document.querySelector('div:has(> [data-tour="detail-hero"])'),r=o?o.getBoundingClientRect():null,i=document.querySelector("[data-sidebar]");return e.sideR=i&&innerWidth>=720?i.getBoundingClientRect().right:0,e.region=r&&r.width&&r.bottom>0&&r.top<innerHeight?{l:r.left,t:r.top,w:r.width,h:r.height,hero:o.getAttribute("data-tour")==="hero"}:null,e.region},R=(a,o,r)=>{const i=Math.max(0,Math.min(1,(r-a)/(o-a)));return i*i*(3-2*i)};function B(){const a=m();if(a-e.stamp<4)return;const o=e.stamp<0?0:Math.min(.05,(a-e.stamp)/1e3);e.stamp=a,e.t=c?18:(a-s)/1e3,g.v+=(g.t-g.v)*(1-Math.exp(-o*1.1));const r=at(a);let i=innerWidth*.62,n=-400,p=0;if(r)if(d){const k=e.scrollY;i=r.l+r.w*(.5+.44*Math.sin(k*.0065+e.t*.3)),n=r.t+(r.hero?10+A.S*(.5+.6*Math.sin(e.t*.21)):r.h-22),p=.85}else{const k=e.t;i=r.l+r.w*(.5+.42*Math.sin(k*6.2832/56)),n=r.t+(r.hero?r.h*(.44+.38*Math.sin(k*6.2832/17.3)):r.h-24),p=.8}let u=0;if(e.touch){const k=(a-e.touch.t)/600;if(k>=1)e.touch=null;else{const C=1-k*k;u=C,i+=(e.touch.x-i)*C,n+=(e.touch.y-n)*C,p=Math.max(p,C)}}const x=(a-e.ptr.at)/1e3,D=!d&&e.ptr.in?1-R(2.5,3.8,x):0;e.real+=(D-e.real)*(1-Math.exp(-o*5));const w=e.real;let S=0;if(!d&&e.ptr.in){if(!!(e.sideR&&e.ptr.x<e.sideR))S=1;else if(r){const C=Math.max(r.l-e.ptr.x,0,e.ptr.x-r.l-r.w),W=Math.max(r.t-e.ptr.y,0,e.ptr.y-r.t-r.h);S=Math.max(0,1-Math.hypot(C,W)/90)}}e.near+=(S-e.near)*(1-Math.exp(-o*6)),e.hand=c?0:Math.max(w*e.near,u),e.handApp=c?0:Math.max(w,u);let M=i+(e.ptr.x-i)*w,I=n+(e.ptr.y-n)*w;const gt=p+(1-p)*w;c&&r&&r.hero&&(M=r.l+r.w*(.5+g.v*.5)-40,I=r.t+24),e.pres+=((r||w>.05||e.touch?gt:0)-e.pres)*(1-Math.exp(-o*4)),e.light[0]=M,e.light[1]=I,e.light[2]=c?.55:e.pres;const $=e.hist;for($.push(a,M,I);$.length>3&&a-$[0]>720;)$.splice(0,3);let _=$.length-3;for(let k=0;k<16;k++){const C=a-k*40;for(;_>0&&$[_]>C;)_-=3;let W,U;if($[_]<=C&&_+3<$.length){const H=$[_],pt=$[_+3],ct=pt>H?(C-H)/(pt-H):0;W=$[_+1]+($[_+4]-$[_+1])*ct,U=$[_+2]+($[_+5]-$[_+2])*ct}else W=$[_+1],U=$[_+2];const Z=e.tr[k>>1],Q=(k&1)*2;Z[Q]=c?M:W,Z[Q+1]=c?I:U}if(!c&&r&&r.hero&&e.real<.1&&a-e.waveT0>11e3&&(e.waveSide=!e.waveSide,e.wave[0]=e.waveSide?r.l-30:r.l+r.w+30,e.wave[1]=r.t+26,e.wave[3]=0,e.waveT0=a),e.wave[2]=Math.min(9,(a-e.waveT0)/1e3),rt(a),(e.kiln.state==="run"||a-e.geoAt>240)&&(e.geoAt=a,P()),!d&&a-e.edgeAt>500){e.edgeAt=a;const k=H=>(Math.round(H*2)/2).toFixed(1),C=Math.max(-1,Math.min(1,(M-innerWidth/2)/(innerWidth/2))),W=Math.max(-1,Math.min(1,(I-innerHeight/2)/(innerHeight/2))),U=k(-C),Z=k(-W*.8+.4),Q=U+","+Z;if(Q!==e.edge||a-e.edgeList>3e3){a-e.edgeList>3e3&&(e.edgeList=a,e.edgeEls=[...document.querySelectorAll(h)]),e.edge=Q;for(const H of e.edgeEls)H.style.setProperty("--kz-lx",U),H.style.setProperty("--kz-ly",Z)}}}const O=a=>e.kiln.base+(a-e.kiln.t0)/1e3*e.kiln.k;let y=0;const v=()=>{y=0,!(e.kiln.state!=="run"||document.hidden)&&(B(),y=requestAnimationFrame(v))};function rt(a){const o=e.kiln;if(o.state==="done")return;if(o.state==="wait"){if(a-o.at<200)return;o.at=a;const u=document.querySelector('[data-tour="hero"]');if(!u)return;const x=u.getBoundingClientRect();if(x.bottom<0||x.top>innerHeight||!x.width){o.seenAt=0;return}if(o.seenAt||(o.seenAt=a),t.getAttribute("data-living-hero")!=="gl"&&a-o.seenAt<1200)return;o.state="run",o.t0=a,o.k=1,o.base=0,o.lastChange=a;const D=()=>{if(o.state!=="run")return;const w=O(m());o.base=w,o.t0=m(),o.k=Math.max(1,(3-w)/.3)};["pointerdown","keydown","wheel","touchstart"].forEach(w=>addEventListener(w,D,{passive:!0,once:!0})),y||(y=requestAnimationFrame(v));return}const r=O(a),i=document.querySelector('[data-tour="hero-total"] > div:nth-child(2)'),n=i?i.textContent:"";n!==o.lastTxt&&(o.lastTxt=n,o.lastChange=a);const p=a-o.lastChange>180||o.k>1;if(!o.swept&&(r>=2&&p||r>=2.4)&&(o.swept=!0,o.sweptAt=r,t.setAttribute("data-kz-sweep",""),setTimeout(()=>t.removeAttribute("data-kz-sweep"),900)),r>=3&&o.swept){o.state="done";try{sessionStorage.setItem(l,"1")}catch{}}}const K=()=>[e.kiln.state==="done"?99:e.kiln.state==="wait"?-1:O(m()),0,0,0];function P(){const a=document.querySelector('[data-tour="hero"]');if(!a)return;const o=a.clientWidth;if(!o)return;const r=innerWidth<720,i=r?7:Math.max(6,Math.round(o/40)),n=o/i,p=g.v*i;let u=g.v<=.001?0:Math.round(p);(i-u)%2&&(u+=p>u?1:-1),u=Math.max(g.v>.001?2-i%2:0,Math.min(i,u));let x=u;const D=e.kiln;if(D.state==="wait")x=0;else if(D.state==="run"){const M=O(m())/1.9*i/2;x=Math.min(u,i%2?2*Math.floor(M)+1:2*Math.floor(M+.5))}A.S=n,A.nc=i,A.now=x;const w=n.toFixed(2)+"px",S=(x*n/2).toFixed(2)+"px";a._kzS!==w&&(a._kzS=w,a.style.setProperty("--kz-S",w)),a._kzH!==S&&(a._kzH=S,a.style.setProperty("--kz-hg",S))}setInterval(()=>{document.hidden||B()},250),addEventListener("resize",()=>{e.geoAt=0},{passive:!0});const lt=a=>()=>{const o=a(),r=o&&o.canvas,i=r&&r._hr;return i?[i.left,i.top]:[0,0]},G=(a,o)=>{const r={u_light:()=>(B(),e.light),u_org:lt(a),u_eye:()=>[innerWidth*.55,innerHeight*.42],u_ph:()=>[e.t/40%1,e.t/90%1],u_share:()=>g.v,u_wave:()=>e.wave,u_still:c?1:0,u_hand:()=>o?e.handApp:e.hand};for(let i=0;i<8;i++)r["u_t"+i]=()=>e.tr[i];return r};let N=null,Y=null,V=null;const X=a=>`[data-tour="kpi-strip"] > div:nth-child(${a}) > div, [data-tour="health-cards"] > div:nth-child(${a}) > div`,E={u_side:"[data-sidebar]"};for(let a=0;a<7;a++)E["u_c"+a]=X(a+1);if(E.u_c7='[data-tour="hero"], [data-tour="projects-hero"], div:has(> [data-tour="detail-hero"])',E.u_c8='.pmo-page div:has(> .recharts-responsive-container), [data-tour="projects-table"]',E.u_c9=".pmo-page .pmo-reveal > div",E.u_c10=".pmo-page .pmo-reveal + .pmo-reveal > div",E.u_c11='.pmo-page .pmo-card-in, [data-tour="projects-filters"]',N=ot({where:"app",name:"app",fragment:At(d),uniforms:{...G(()=>N,!0),u_desk:d?0:1},rects:E,fallback:"#06101F",still:18,scale:d?.4:.5,budget:d?22e4:7e5}),Y=ot({where:"hero",name:"hero",fragment:kt(d),uniforms:{...G(()=>Y),u_kiln:K,u_g:()=>[A.S,A.nc,A.now]},still:18,scale:1,alpha:!1}),d||(V=ot({where:"sidebar",name:"sidebar",fragment:yt,uniforms:{...G(()=>V)},alpha:!1,still:18,scale:"device",fps:30,rects:{u_navr:"[data-sidebar] > nav",u_last:"[data-sidebar] > nav > div:last-child",u_act:'[data-sidebar] [data-nav][aria-current="page"]'}})),!c&&(St(),new MutationObserver(a=>{for(const o of a)if(o.target.getAttribute&&o.target.getAttribute("aria-current")==="page"&&o.target.hasAttribute("data-nav")){const r=o.target.getBoundingClientRect();if(!r.width&&!d)continue;e.wave[0]=r.width?r.left+37:40,e.wave[1]=r.width?r.top+r.height/2:60,e.wave[3]=1,e.waveT0=m();break}}).observe(document.body,{attributes:!0,subtree:!0,attributeFilter:["aria-current"]}),d)){let a=!1;setInterval(()=>{const p=document.querySelector("[data-sidebar]");if(!p||innerWidth>=720)return;const u=p.getBoundingClientRect(),x=u.right>40&&u.left>-20;x!==a&&(a=x,x?N.pause():N.resume())},400),document.addEventListener("scroll",p=>{const u=p.target&&p.target.nodeType===1?p.target:document.scrollingElement;u&&(e.scrollY=u.scrollTop)},{passive:!0,capture:!0}),addEventListener("touchstart",p=>{const u=p.touches&&p.touches[0];u&&(e.touch={x:u.clientX,y:u.clientY,t:m()})},{passive:!0});const o='[data-tour="kpi-strip"] > div > div, [data-tour="health-cards"] > div > div, [data-kpi] > div';let r=0,i=null;addEventListener("touchstart",p=>{const u=p.target&&p.target.closest&&p.target.closest(o);clearTimeout(r),u&&(r=setTimeout(()=>{i=u,u.setAttribute("data-kz-lp","")},450))},{passive:!0});const n=()=>{if(clearTimeout(r),i){const p=i;i=null,setTimeout(()=>p.removeAttribute("data-kz-lp"),600)}};addEventListener("touchend",n,{passive:!0}),addEventListener("touchcancel",n,{passive:!0}),addEventListener("touchmove",()=>clearTimeout(r),{passive:!0})}}function St(){const c="http://www.w3.org/2000/svg",t=new WeakSet,b=()=>document.querySelectorAll(".recharts-area-curve, .recharts-line-curve"),d=s=>{const l=s.getBoundingClientRect();return l.width>40&&l.bottom>0&&l.top<innerHeight},z=s=>{if(s.getAttribute("stroke-dasharray"))return;let l=0;try{l=s.getTotalLength()}catch{}if(!l)return;const h=s.getPointAtLength(l),g=document.createElementNS(c,"circle");g.setAttribute("cx",h.x),g.setAttribute("cy",h.y),g.setAttribute("r","4"),g.setAttribute("class","kz-bead"),s.parentNode.appendChild(g)},m=s=>{let l=0;try{l=s.getTotalLength()}catch{}if(!l||l<80)return;const h=s.cloneNode(!1);h.removeAttribute("class"),h.setAttribute("fill","none"),h.setAttribute("stroke","#E9FFFD"),h.setAttribute("stroke-width","3"),h.setAttribute("stroke-linecap","round"),h.style.pointerEvents="none",h.style.filter="drop-shadow(0 0 5px rgba(94,216,210,.95))",h.setAttribute("stroke-dasharray",`70 ${l+100}`),s.parentNode.appendChild(h);const g=h.animate([{strokeDashoffset:70},{strokeDashoffset:-l}],{duration:2e3,easing:"cubic-bezier(.45,0,.25,1)"});g.onfinish=()=>h.remove()};setInterval(()=>{document.hidden||b().forEach(s=>{t.has(s)||!d(s)||(t.add(s),setTimeout(()=>z(s),1150))})},1e3),setInterval(()=>{if(document.hidden)return;const s=[...b()].filter(l=>!l.getAttribute("stroke-dasharray")&&d(l));s[0]&&m(s[0])},14e3)}export{Tt as default};
