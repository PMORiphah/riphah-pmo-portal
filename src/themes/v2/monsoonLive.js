/* Monsoon, the living window: the rainy avenue as a moving scene (WebGL2, no packages).
   Three steps a frame, all at the screen's own resolution:
     street  the picture of the empty road; every reflection on the wet asphalt wavers with two drifting sheets of ripples, mist
             drifts through the lamps, the rain rings where it lands, far lightning glows behind the Margalla hills;
     traffic cars keep left, tail lamps going, head lamps coming, each at its own pace (`traffic`), and now and then one
             on the road across, drawn into the same picture;
     glass   the rain (each streak a thin quad), then the drops: they swell, run, merge and leave trails (`glass`), and each one shows the
             moving street upside down.
   `veil` (monsoonRoad.js) says where words stand: there the street is shaded and nothing moves.
   One WebGL context serves whichever window is on the page. A slow machine gets fewer frames, never a blurred picture. */
import { PLATE, LAMPS, clamp, ss, rng, mk, night, hush, dimmed, veil, open, placeDrops, blocks } from './monsoonRoad.js';

const now = () => performance.now();
const F = 1100, EYE = 4, bend = (d) => .00043 * Math.max(0, d - 130) ** 2 - 1;      // the camera the road was rendered with: focal length in plate units, its height in metres, the road's axis d metres away
/* the skyline of the hills on the plate, every 16 units */
const RIDGE = [98, 100, 104, 104, 105, 105, 104, 106, 104, 104, 103, 100, 102, 97, 94, 97, 94, 93, 89, 83, 82, 81, 81, 81, 78, 78, 78, 81, 83, 87, 90, 86, 87, 83, 81, 84, 79, 75, 71, 62, 64, 64, 62, 63, 58, 50, 42, 39, 39, 36, 34, 31, 31, 32, 30, 39, 46, 51, 58, 59, 68, 76, 76, 81, 81, 78, 82, 81, 83, 87, 89, 91, 93, 98, 101, 103, 105, 101, 101, 100, 99, 101, 95, 94, 95, 92, 99, 100, 100, 102, 100, 101, 104, 106, 109, 108, 107, 105, 106, 112, 115, 117, 117, 114, 107, 105, 105, 101, 102, 105, 103];

/* ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uSize; uniform float uQ, uT; uniform vec3 uView;`;      // the pane in css px, device px per css px, seconds; the vanishing point and the scale
/* the plate's own coordinates; the camera breathes: near things move a little more than far ones */
const PLACE = `
uniform vec2 uSway;
vec2 plate(vec2 c){ vec2 p=(c-uView.xy)/uView.z+vec2(720.,150.); float e=p.y-150.; p.x+=uSway.x*(1.+abs(e)*.020); p.y+=uSway.y*(1.+max(e,0.)*.006); return p; }`;
const FULL = `#version 300 es
in vec2 p; uniform vec2 uSize; uniform float uFlip; out vec2 c; void main(){ c=(p*.5+.5)*uSize; gl_Position=vec4(p.x,p.y*uFlip,0.,1.); }`;
/* the water: two drifting sheets of ripples in perspective, finer towards the horizon (small: they lie flat and soft). rg = where a reflection is pushed, b = crest or hollow, a = how wet the ground is */
const WAVE = HEAD + PLACE + `
in vec2 c; out vec4 o; uniform sampler2D uNoise, uMask;
void main(){ vec2 p=plate(c); float e=p.y-150.; if(e<-2.){ o=vec4(.5,.5,.5,0.); return; } float n=max(e,0.), u=(p.x-720.)/(n*.55+70.), v=log(n+16.), l=log2(243./((n+16.)*uQ*uView.z));
  vec4 a=textureLod(uNoise,vec2(u*.17+uT*.008,v*.95-uT*.021),l), b=textureLod(uNoise,vec2(u*.36-uT*.013,v*1.75-uT*.034)+.37,l+.9);
  o=vec4((a.xy+b.xy)*.5,(a.z+b.z)*.5,texture(uMask,p/vec2(1760.,330.)).r*smoothstep(0.,7.,e)); }`;
/* the air, small and soft (a sixth of the pane): banks of mist drift through the light of the lamps. rgb = light to add, a = how thick */
const AIR = HEAD + PLACE + `
in vec2 c; out vec4 o; uniform sampler2D uNoise, uPlate, uPane; uniform float uArrive;
void main(){
  vec2 p=plate(c); float e=p.y-150., still=textureLod(uPane,c/uSize,0.).g;
  float a=textureLod(uNoise,p*vec2(.00125,.0030)+vec2(uT*.010,uT*.002),0.).a, b=textureLod(uNoise,p*vec2(.0027,.0058)+vec2(-uT*.008,uT*.004)+.41,0.).a;
  float mist=smoothstep(.30,.72,a*.6+b*.4), air=1.-smoothstep(-6.,30.,e);
  vec3 g=textureLod(uPlate,p/vec2(1760.,330.),5.2).rgb, glow=max(g-vec3(g.b*.55,g.b*.62,.30),0.);
  vec3 add=glow*vec3(1.,.80,.50)*max(mist-.34,0.)*(.72*air+.10)*mix(.25,1.,still)*uArrive+vec3(.005,.021,.050)*mist*smoothstep(-95.,-18.,e)*air*mix(.3,1.,still);
  o=vec4(add*2.+.25,mist);
}`;
const STREET = HEAD + PLACE + `
in vec2 c; out vec4 o;
uniform sampler2D uPlate, uMask, uPane, uAir, uWave, uOff, uArr; uniform vec3 uInk; uniform vec4 uBolt; uniform float uArrive;
float h2(vec2 v){ v=fract(v*vec2(.1031,.1030)); v+=dot(v,v.yx+33.33); return fract((v.x+v.y)*v.x*7.13); }
/* where the rain meets the road: small flat rings that open and are gone */
float ring(vec2 p,float e){ vec2 g=vec2((p.x-720.)/(e*.24+9.),log(e+10.)*12.), i=floor(g); float h=h2(i+3.), t=uT*(1.1+h)+h*17., f=fract(t), n=h2(i+floor(t)*1.7); if(n<.62) return 0.;
  vec2 d=fract(g)-.5-vec2(h-.5,n-.8)*.16; float r=length(d*vec2(1.,.85)); return smoothstep(.09,.0,abs(r-.05-.22*f))*(1.-f)*(1.-f); }
void main(){
  vec2 p=plate(c), q=p, w=textureLod(uPane,c/uSize,0.).rg; float e=p.y-150., still=w.g, wet=0., crest=0.;            // w: shade, open
  if(e>0.){ vec4 r=textureLod(uWave,c/uSize,0.); float k=min(e,90.); wet=r.a; q+=wet*(r.xy*2.-1.)*vec2(1.4+k*.085,.8+k*.05)*mix(.5,1.,still); crest=r.z; }
  vec3 col=textureLod(uPlate,q/vec2(1760.,330.),0.).rgb; float lum=max(col.r,max(col.g,col.b));
  col*=1.+wet*mix(.35,1.,still)*(smoothstep(.25,.75,crest)*.62-.27)*smoothstep(.03,.4,lum); { float m=max(col.r,max(col.g,col.b)); col*=m>.72&&e>0.?(.72+(m-.72)*.55)/m:1.; }          // crests catch the light, hollows lose it; the brightest pools keep their amber
  if(e>24.&&wet>.3&&still>.02) col+=(col*.55+vec3(.033,.042,.063))*ring(p,e)*smoothstep(24.,40.,e)*smoothstep(.3,.7,wet)*still;
  if(uArrive<1.){ vec3 dark=textureLod(uOff,q/vec2(1760.,330.),0.).rgb; col=mix(dark,col,textureLod(uArr,c/uSize,0.).r); }
  vec4 a=textureLod(uAir,c/uSize,0.); float air=1.-smoothstep(-6.,30.,e);
  col=max(col+(a.rgb-.25)*.5,0.); { float k=1.+(a.a-.50)*.44*air*smoothstep(.3,.8,lum)*(1.-.7*smoothstep(.8,1.,lum))*still; col*=vec3(k,k*sqrt(k),k*k); }      // mist in front of a lamp makes it dimmer and warmer
  // far lightning: the whole sky behind the hills breathes light once, slowly
  if(uBolt.y>0.){ float sky=textureLod(uMask,p/vec2(1760.,330.),0.).g, d=(p.x-uBolt.x)/uBolt.z, n=.45+.9*a.a, h=exp(-d*d); vec3 L=vec3(.24,.37,.66)*uBolt.y;
    float up=sky*(.25+.75*exp(-max(88.-p.y,0.)/60.)); col+=L*h*n*up*mix(.42,1.,still); col+=L*(1.-sky)*air*h*.05; col+=L*wet*(.05+.10*h)*smoothstep(.45,.7,crest)*still; }
  col=mix(col,uInk,w.r);
  o=vec4(col+(h2(gl_FragCoord.xy+17.)-.5)*.012,1.);      // fine grain hides the steps in the dark blue
}`;
/* a car: a quad that stands on the road; the part below its wheels is its reflection and wavers with the water */
const CARV = HEAD + `
in vec2 p; in vec4 iAt; in vec4 iCell; in vec4 iBox; in vec4 iLook; out vec2 uv, c, w; flat out vec4 look, cell; flat out float paint;
void main(){ w=vec2(iBox.x+(p.x*.5+.5)*iBox.z, iBox.y-(p.y*.5+.5)*iBox.w); c=vec2(iAt.x+w.x*iAt.z,iAt.y-w.y*iAt.z); uv=vec2(p.x*.5+.5,p.y*.5+.5); look=iLook; cell=iCell; paint=iAt.w; vec2 s=c/uSize*2.-1.; gl_Position=vec4(s,0.,1.); }`;
const CARF = HEAD + `
in vec2 uv, c, w; flat in vec4 look, cell; flat in float paint; out vec4 o; uniform sampler2D uCars, uPane, uWave; uniform vec2 uFloor;
void main(){
  float open=texture(uPane,c/uSize).g*(1.-smoothstep(uFloor.x,uFloor.y,c.y));
  if(look.z<0.){      // one of its lamps: a soft light, its glow, its streak on the wet ground; cell = its colour
    vec4 r=textureLod(uWave,c/uSize,0.); float y=max(.35-w.y,0.), x=w.x+(r.x*2.-1.)*(.16+.20*y), d=length(vec2(w.x,w.y-.66)*vec2(.9,1.)), core=exp(-d*d*13.);
    float l=core+.20*exp(-d*d*1.25)+.05*exp(-d*.9)+(w.y<.35?1.05*max(r.a,.35)*exp(-x*x/(.080+.034*y)-y*.27)*smoothstep(0.,.6,y)*(.45+1.0*smoothstep(.3,.7,r.z)):0.);
    vec2 g=smoothstep(vec2(1.),vec2(.55),abs(uv*2.-1.)); l*=g.x*g.y; o=vec4(min(cell.rgb*l+vec3(.30,.26,.20)*core*core,1.),min(l,1.)*.62)*look.x*open; return; }
  vec2 q=uv; float under=smoothstep(.0,-.5,w.y); vec4 r=vec4(0.);
  if(w.y<0.){ r=textureLod(uWave,c/uSize,0.); r.xy=r.xy*2.-1.; float n=min(-w.y,5.); q.x+=r.x*(.030+.020*n)*look.w; q.y+=r.y*(.016+.022*n)*look.w; }
  q=clamp(q,vec2(.004),vec2(.996)); vec4 t=texture(uCars,cell.xy+q*cell.zw);
  if(paint<0.) t.rgb*=1.+paint*(1.-smoothstep(.16,.62,max(t.r,max(t.g,t.b))));      // near by, the lamps do not paint the whole car red
  if(paint>.5){ vec3 k=paint<1.5?vec3(.62,.68,.84):paint<2.5?vec3(.42,.66,1.12):paint<3.5?vec3(1.02,1.08,1.18):paint<4.5?vec3(.52,.80,.78):vec3(.82,.44,.47); t.rgb=mix(t.rgb,dot(t.rgb,vec3(.34,.46,.20))*k,.68); }      // its paint
  vec3 l=t.rgb*look.y*(1.+under*look.w*(smoothstep(.36,.74,r.z)*1.3-.6));
  o=vec4(l,look.z>0.?max(l.r,max(l.g,l.b))*look.z:t.a)*look.x*open;      // light covers a little of what lies behind it, so red stays red on an amber road
}`;
/* the rain: every streak is a thin quad that falls the height of the pane, then again somewhere else. z = how near: long, quick and bright, or short, slow and faint */
const RAINV = HEAD + `
in vec2 p; out vec2 a, c; flat out vec3 tint; flat out vec2 size; uniform sampler2D uStreet, uPane; uniform vec4 uRain;
float h1(float n){ n=fract(n*.1031)*33.33+n*.0071; return fract(n*n*1.37+n*17.13); }
void main(){ float i=float(gl_InstanceID), z=pow(h1(i+3.),2.2), v=mix(330.,680.,z)*(.88+.24*h1(i+91.)), l=mix(11.,34.,z)*(.7+.6*h1(i+57.)), W=mix(.6,1.05,z)+1./uQ, H=uSize.y+l, y=uT*v/H+h1(i+17.)*31., n=floor(y); y=fract(y)*H;
  float x=h1(i*1.7+mod(n,997.)*13.1+5.)*(uSize.x+20.); vec2 u=clamp(vec2(x-y*.07,y-l*.5)/uSize,0.,1.); vec3 g=textureLod(uStreet,u,uRain.w).rgb; float warm=max(g.r-.30*g.b,0.);
  tint=mix(vec3(.50,.66,1.),vec3(1.,.86,.66),smoothstep(.05,.32,warm))*mix(.090+.60*warm,.150+.68*warm,z)*uRain.x; size=vec2(W,l);
  a=vec2(p.x,p.y*.5+.5); c=vec2(x-(y-l*(1.-a.y))*.07+p.x*W,y-l*(1.-a.y)); if(textureLod(uPane,u,0.).b<.01&&textureLod(uPane,vec2(u.x,clamp((y-l)/uSize.y,0.,1.)),0.).b<.01) c=vec2(-99.); vec2 s=c/uSize*2.-1.; gl_Position=vec4(s.x,-s.y,0.,1.); }`;
const RAINF = HEAD + `
in vec2 a, c; flat in vec3 tint; flat in vec2 size; out vec4 o; uniform sampler2D uPane;
void main(){ o=vec4(tint*a.y*sqrt(a.y)*smoothstep(1.,.92,a.y)*(1.-smoothstep(max(0.,1.-1.6/(size.x*uQ)),1.,abs(a.x)))*texture(uPane,c/uSize).b,0.); }`;
/* a drop is up to four blobs grown together: a height field whose slope bends the view, upside down */
const DROPV = HEAD + `
in vec2 p; in vec4 iAt; in vec4 iB1; in vec4 iB2; in vec2 iB3; in vec4 iLens; out vec2 a; flat out vec4 at, b1, b2, lens; flat out vec2 b3;
void main(){ vec2 R=vec2(max(iAt.z*1.62,max(abs(iB1.x)+iB1.z*1.6,abs(iB1.w)+iB2.y*1.6)), iAt.z*1.62*iLens.x), t=vec2(-R.y,R.y);
  t.x=min(t.x,min(iB1.y-iB1.z*2.1,min(iB2.x-iB2.y*2.1,iB2.w-iB3.x*2.4))); t.y=max(t.y,max(iB1.y+iB1.z*2.1,iB2.x+iB2.y*2.1));
  a=vec2(p.x*(R.x+1.),mix(t.x-1.,t.y+1.,p.y*.5+.5)); at=iAt; b1=iB1; b2=iB2; b3=iB3; lens=iLens; vec2 s=(iAt.xy+a)/uSize*2.-1.; gl_Position=vec4(s.x,-s.y,0.,1.); }`;
const DROPF = HEAD + `
in vec2 a; flat in vec4 at, b1, b2, lens; flat in vec2 b3; out vec4 o; uniform sampler2D uStreet; uniform vec4 uRain;
vec3 f=vec3(0.); void blob(vec2 at,float r,float e){ vec2 R=vec2(r,r*e)*1.5, d=(a-at)/R; float t=1.-dot(d,d); if(r>0.&&t>0.){ f.x+=t*t*t; f.yz-=6.*t*t*d/R; } }
void main(){
  float r=at.z; blob(vec2(0.),r*.92,lens.x); blob(b1.xy,b1.z,1.12); blob(vec2(b1.w,b2.x),b2.y,1.2); blob(vec2(b2.z,b2.w),b3.x,1.45);
  const float T=.1715; float gl=length(f.yz)+1e-5, cov=clamp((f.x-T)/(gl/uQ)+.5,0.,1.); if(cov<=0.) discard;
  float rho=sqrt(1.-clamp((f.x-T)/(1.-T),0.,1.)), big=clamp((r*uQ-2.)/5.,0.,1.); vec2 n=-f.yz/gl*rho, v=clamp(a/(r*1.12)*.6+n*.4,-1.2,1.2); float rr=min(1.,length(v)), m=.60+.75*rr*rr;
  float off=clamp((at.x-uView.x)/uView.z*.34,-150.,110.)+lens.z*70.;
  vec2 s=vec2(uRain.x+(off-v.x*m*250.*lens.y)*uView.z*uRain.y, uView.y+(-4.-v.y*m*(v.y<0.?46.:112.)+lens.z*12.)*uView.z)/uSize;
  float lod=log2(uRain.w*uView.z*mix(mix(70.,20.,smoothstep(2.,5.,r)),9.,smoothstep(6.,10.,r)))+1.6*rho*rho; vec3 col=textureLod(uStreet,clamp(s,vec2(.01),vec2(.99)),lod).rgb;
  float l0=dot(col,vec3(.3,.55,.15)), g0=(col.r+col.g+col.b)/3., cool=smoothstep(.55,1.1,(col.b+.004)/(col.r+.004)); col=max(vec3(0.),l0+(col-l0)*1.25); col.r*=1.-.34*cool; col.g=max(col.g,mix(col.g,col.r*.5+col.b*.52,cool));
  float edge=1.-smoothstep(.74,1.,rho)*(.34+.18*big)*smoothstep(.8,3.2,r*uQ), up=.78+1.15*g0, low=smoothstep(.62,.90,rho)*(1.-smoothstep(.93,1.,rho))*smoothstep(.2,.95,n.y)*(.3+.7*big), sky=.13*max(0.,v.y)*(1.-.4*rr*rr);
  vec2 h=n+vec2(.42,.50); float sp=exp(-dot(h,h)/(.012+.03/(r*uQ)))*lens.w*(.34+.56*big);
  col=col*up*edge+vec3(.10,.27,.59)*sky+vec3(.335,.247,.17)*low+vec3(.92,.94,1.)*sp;
  if(b3.y>.5){ vec2 u=(at.xy+a)/uSize; float k=smoothstep(r*.35,r*1.5,-a.y); col=mix(col,textureLod(uStreet,u,1.5).rgb*1.12+vec3(.02,.03,.05),.55*k); }      // its tail is clear water
  o=vec4(min(col,1.),1.)*cov*at.w;
}`;

/* the sheet monsoon-cars.webp: four cars (tail lamps: sedan, high car; head lamps: white, yellow), each as body, lamps and reflection.
   [x, y, w, h, foot x, foot y, sheet px per metre]: the foot is where the near face meets the road */
const SHEET = [808, 560], CARS = [[4, .86], [206, 1.08], [408, .70], [610, .86]].map(([x, z]) => { const cell = (px, y, w, h, ax, ay) => ({ uv: [x / SHEET[0], y / SHEET[1], w / SHEET[0], h / SHEET[1]], box: [-ax / px, ay / px, w / px, h / px] }); return { z, body: cell(48, 4, 192, 178, 96, 100.8), lamps: cell(36, 190, 194, 115, 97.2, 82.8), refl: cell(32, 313, 122, 179, 60.8, 8) }; });
const SIDE = { uv: [4 / 808, 500 / 560, 97 / 808, 56 / 560], box: [-2.7, 1.75, 5.4, 56 / 18] };      // a car seen from the side, its nose to the left
const KINDS = { [-1]: [0, 0, 1], 1: [2, 2, 3] };

/* ── the traffic ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
const FAR = 430;
/* two lanes each way; a car holds its distance, brakes behind a slower one, or moves over */
function traffic(R, NEAR, seen) {      // NEAR: where a car leaves through the lower edge; seen(side, x): is that lane's entry free of words
  const free = {}; for (const s of [-1, 1]) free[s] = seen(s, s * 7.6);
  const all = [], cross = []; let next = [0, 2.2], nextCross = [2, 9, 16, 5];
  const lanes = (side) => side < 0 ? [-3.7, -7.6] : [3.8, 7.6], done = (c) => c.side < 0 ? c.d : FAR + NEAR - c.d;      // how far along its way
  const gapAhead = (c, x) => { let best = null; for (const o of all) if (o !== c && o.side === c.side && Math.min(Math.abs(o.x - x), Math.abs(o.to - x)) < 2.4) { const g = done(o) - done(c); if (g > 0 && (!best || g < best.g)) best = { g, o }; } return best; };
  const room = (c, x) => all.every((o) => o === c || o.side !== c.side || Math.min(Math.abs(o.x - x), Math.abs(o.to - x)) > 2.4 || Math.abs(done(o) - done(c)) > 24 + .22 * c.d);
  const T = {
    all, cross,
    step(dt) {
      /* the road across, left and right of the avenue: now and then a car, it goes behind the trees of the avenue */
      for (let i = 0; i < 4; i++) if ((nextCross[i] -= dt) < 0) { const dir = i & 1 ? 1 : -1, side = i < 2 ? -1 : 1, d = dir > 0 ? 147 : 134, a = side < 0 ? -100 : 29, b = side < 0 ? -36 : 140; nextCross[i] = 14 + 14 * R(); if (cross.length > 1) continue; cross.push({ dir, d, a, b, x: dir > 0 ? a : b, v: 8 + 5 * R(), head: R() < .55 ? [1, .84, .58] : [1, .70, .34] }); }
      for (const c of cross) c.x += c.dir * c.v * dt; for (let i = cross.length - 1; i >= 0; i--) if (cross[i].x < cross[i].a - 1 || cross[i].x > cross[i].b + 1) cross.splice(i, 1);
      const few = all.length < 6 ? 2.5 : 1; for (let i = 0; i < 2; i++) if ((next[i] -= dt * few) < 0) { const side = i ? 1 : -1, L = lanes(side), x = L[!free[side] || R() < .55 ? 0 : 1], d = side < 0 ? NEAR : FAR, c = { side, x, to: x, d, v0: 14 + 6 * R(), v: 0, brake: 0, a: 0, kind: 0, seed: R() * 6.28 }; const near = gapAhead({ side, d: side < 0 ? NEAR - 1 : FAR + 1 }, x);
        if (all.length > 10 || (near && near.g < 20 + .16 * d)) { next[i] = .5; continue; } const K = KINDS[side]; c.kind = K[R() * K.length | 0]; c.paint = 1 + (R() * 4.4 | 0); c.v = c.v0; all.push(c); next[i] = 1.7 + 2.9 * R() * R() + R(); }
      for (const c of all) {
        const g = gapAhead(c, c.to), want = 17 + .20 * c.d; let v = c.v0; if (g && g.g < want * 1.5) { v = Math.min(v, g.o.v * clamp(.35 + .65 * (g.g / want), 0, 1.1)); if (g.g < want * 1.25 && c.to === c.x) { const L = lanes(c.side), y = L[0] === c.to ? L[1] : L[0]; if (c.d > 55 && c.d < 260 && room(c, y)) c.to = y; } }
        const slow = v < c.v - .15; c.v += clamp(v - c.v, -9 * dt, 4 * dt); c.brake += ((slow ? 1 : 0) - c.brake) * Math.min(1, dt * 5); c.x += clamp(c.to - c.x, -1.5 * dt, 1.5 * dt); if (Math.abs(c.to - c.x) < .02) c.x = c.to;
        c.d -= c.side * c.v * (1 + c.d / 170) * dt;      // far cars hurry a little: from here they would seem to stand
      }
      for (let i = all.length - 1; i >= 0; i--) if (all[i].d > FAR + 12 || all[i].d < NEAR - 2) all.splice(i, 1);
    },
  };
  for (let i = 0; i < 240; i++) T.step(.1);
  return T;
}

/* ── the glass ───────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* css px and seconds. Drops land small, swell, get heavy and run; a runner takes the others with it, loses beads behind it */
function glass(o, L, R, { band, from = [], quiet = false }) {
  const { W, phone } = o, keep = o.keep || o.rects, words = o.rects, B = phone || L.corner ? [] : blocks(W, words), all = [], xa = Math.max(0, L.corner ? L.a : 0), low = Math.min(band, L.low ? L.low[0] : band, phone ? L.hy + 92 * L.s : band), glare = [L.vx + 6 * L.s, L.vx + 108 * L.s];
  const off = (x, y, r) => keep.every((t) => x + r < t[0] || x - r > t[2] || y + r < t[1] || y - r > t[3]), calm = (x, y, r) => B.some((t) => x + r > t[0] - 4 && x - r < t[2] + 4 && y + r > 8 && y - r < t[3] + 2), bright = (x, y) => y > L.hy - 4 && x > glare[0] && x < glare[1];
  const floor = (x, y, r) => { let e = low >= band - 1 && !phone ? band + 26 : low - 14; for (const t of keep) if (x + r + 4 > t[0] && x - r - 4 < t[2] && t[3] > y) e = Math.min(e, t[1] - r * 1.8 - 5); return e; };      // how far down it may run before it meets a word
  const born = (x, y, r, kind) => { const a = R() * 6.28, c = a + 2 + R() * 1.8, d = { x, y, r, kind, full: r, age: 0, a: r < 2.6 ? .5 + .19 * r : 1, zoom: .8 + R() * .5, jit: R() - .5, p: R() * 6.28, e: 1 + .12 * R(), b: [Math.cos(a) * .44, Math.abs(Math.sin(a)) * .5, r > 2 ? .5 + .2 * R() : 0, Math.cos(c) * .52, Math.sin(c) * .42, r > 5 ? .34 + .22 * R() : 0, 0, 0, 0], v: 0 }; return ripen(d); };
  const ripen = (d) => { d.grow = d.kind === 'bead' || d.kind === 'trail' ? 0 : .02 + .09 * R(); d.heavy = 4.6 + 4.2 * R() * R(); d.life = d.kind === 'trail' ? 2.5 + 4 * R() : d.kind === 'bead' ? 8 + 14 * R() : 50 + 60 * R(); return d; };
  /* the first drops: placed as in the still picture, so the window opens as it was composed */
  for (const s of from) { const d = born(s.x, s.y, s.r, s.kind === 'trail' ? 'trail' : s.kind === 'bead' ? 'bead' : 'drop'), t = s.blobs.slice(1, 4); d.age = 1 + 8 * R(); d.zoom = s.zoom; d.jit = s.jit; d.a = s.a ?? d.a; d.b.fill(0); t.forEach(([x, y, r], i) => { d.b[i * 3] = (x - s.x) / s.r; d.b[i * 3 + 1] = (y - s.y) / s.r; d.b[i * 3 + 2] = r / s.r; }); if (s.kind === 'hero') { d.heavy = 99; d.grow = .25; d.life = 1e9; d.hero = true; } all.push(d); }
  const start = (d, slow) => { const end = floor(d.x, d.y, Math.max(7, d.r)); if (end - d.y < (slow ? 14 : Math.min(36, far * .8))) return false; d.kind = 'run'; d.end = end; d.pace = slow || (R() < .4 ? .26 + .20 * R() : .55 + .6 * R()); d.v = 2; d.y0 = d.y; d.x0 = d.x; d.next = 6 + 8 * R(); d.path = [[d.x, d.y]]; d.hero = false; return true; };
  const far = Math.min(50, low * .16), extra = []; let tBead = .2, tDrop = .6, tRun = quiet ? 3 : .4, moving = 0, heroAt = 7 + 5 * R(), clock = 0;
  const space = phone ? W * low : W * band, nBead = Math.round(space / (phone ? 4600 : 7500)), nDrop = clamp(Math.round(space / 12000), 12, 36), nRun = clamp(Math.round((L.b - xa) / 100), 4, 7);
  const spot = (r, open) => { for (let i = 0; i < 14; i++) { const x = open && !L.corner ? L.a + 8 + R() * (L.b - L.a - 16) : xa + 6 + R() * (W - xa - 12), y = 5 + R() * (open ? low * .72 : low - 10); if (!off(x, y, r + 5) || (r > 1.3 && calm(x, y, r)) || bright(x, y) || all.some((d) => Math.abs(d.x - x) < (d.r + r) * 1.25 + 2 && Math.abs(d.y - y) < (d.r + r) * 1.4 + 2)) continue; return [x, y]; } return null; };
  return {
    all, get moving() { return moving; },
    step(dt) {
      clock += dt; const beads = all.reduce((n, d) => n + (d.kind === 'bead'), 0), drops = all.length - beads - all.reduce((n, d) => n + (d.kind === 'trail'), 0);
      if ((tBead -= dt) < 0) { tBead = beads < nBead ? .06 + .12 * R() : .45; if (beads < nBead * 1.15) { const r = .85 + Math.pow(R(), 2) * 1.6, s = spot(r); if (s) all.push(born(s[0], s[1], r, 'bead')); } }
      if ((tDrop -= dt) < 0) { tDrop = .28 + .5 * R(); if (drops < nDrop) { const r = 2 + 3 * R() * R() * R(), s = spot(r, R() < .62); if (s) { const d = born(s[0], s[1], r, 'drop'); all.push(d); for (let i = 0, n = 1 + R() * 2 | 0; i < n; i++) { const a = R() * 6.28, m = r * (1.7 + R()), x = s[0] + Math.cos(a) * m, y = s[1] + Math.sin(a) * m; if (off(x, y, 4)) { const e = born(x, y, .55 + .4 * R(), 'trail'); e.life = 1.5 + 2 * R(); all.push(e); } } } } }      // it lands with a tiny splash
      if (moving < nRun && (tRun -= dt) < 0) { tRun = .25 + .7 * R(); let best = null; for (const d of all) if (d.kind === 'drop' && !d.hero && d.r > 1.9 && d.age > 1 && floor(d.x, d.y, 7) - d.y > far && (!best || d.r + 1.5 * R() > best.r)) best = d; if (best) { best.r = Math.max(best.r, 3 + 1.6 * R()); start(best); }
        else { const s = spot(4, true); if (s && floor(s[0], 6, 7) > far) { const d = born(s[0], 5 + R() * Math.min(s[1], low * .22), 2.2, 'drop'); d.grow = 1.4; d.heavy = 3.2 + R(); all.push(d); } } }      // none is heavy enough: a new one gathers near the top
      if ((heroAt -= dt) < 0) { heroAt = 14 + 8 * R(); const d = all.find((d) => d.hero); if (d) { if (floor(d.x, d.y, d.r) - d.y > 60) start(d, .5); } else { const s = spot(9, true); if (s) { const d = born(s[0], Math.min(s[1], low * .5), 4, 'drop'); d.grow = 1.5; d.heavy = 99; d.life = 1e9; d.hero = true; all.push(d); } } }
      moving = 0;
      for (const d of all) {
        d.age += dt;
        if (d.kind === 'run') {
          moving++; const go = Math.sin(d.y * .06 + d.p) > -.35, top = (24 + 11 * d.r) * d.pace; d.v = clamp(d.v + (go ? 95 : -170) * d.pace * dt, top * .34, top); const py = d.y; d.y += d.v * dt; d.x = d.x0 + 2.2 * (Math.sin(d.y / 25 + d.p) - Math.sin(d.y0 / 25 + d.p)); d.path.push([d.x, d.y]); while (d.path.length > 2 && d.path[1][1] < d.y - d.r * 3) d.path.shift();
          for (const e of all) if (e !== d && !e.gone && Math.abs(e.x - d.x) < (e.r + d.r) * .82 && Math.abs(e.y - d.y) < (e.r + d.r) * .95) { if (e.kind === 'run' && e.r > d.r) continue; e.gone = true; const r = Math.cbrt(d.r ** 3 + .75 * e.r ** 3); d.r = Math.min(r, 10.5); if (e.kind === 'run') d.end = Math.max(d.end, e.end); if (e.r > 2) { d.v += 12; d.p += .3 * (e.x - d.x) / d.r; d.x0 = d.x; d.y0 = d.y; } }      // two become one
          if ((d.next -= d.y - py) < 0) { d.next = 4.5 + 13 * R(); const r = .6 + R() * .95 * Math.min(1.3, d.r / 4.5), y = d.y - d.r * 2.7; if (y > 1) { const e = born(d.x + (R() - .5) * 1.4, y, r, 'trail'); e.e = 1.15 + .3 * R(); extra.push(e); d.r = Math.max(2.3, d.r - .012 * r ** 2 * 3); } }
          if (d.y > d.end) { if (d.y > band + 20) d.gone = true; else if (d.end < band) { d.kind = 'drop'; d.e = 1.12; d.age = 1; d.life = 9 + 14 * R(); d.grow = 0; d.heavy = 99; } }
        } else if (d.kind === 'drop') { d.r = Math.min(d.r + (d.hero && d.r > 13 ? .25 : d.grow) * dt, d.hero ? 16 : 9); if (d.r > d.heavy) { if (!start(d)) d.heavy += 1.2; } }
        if (d.kind !== 'run' && d.age > d.life) d.gone = true;
      }
      if (extra.length) { all.push(...extra); extra.length = 0; }
      let n = 0; for (const d of all) if (!d.gone) all[n++] = d; all.length = n;
    },
    /* the pointer wipes drops off the glass */
    rub(x0, y0, x, y) { const n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 8)); for (let i = 0; i <= n; i++) { const a = x0 + (x - x0) * i / n, b = y0 + (y - y0) * i / n; for (const d of all) if (!d.gone && Math.hypot(d.x - a, d.y - b) < 16 + d.r * .5) d.gone = true; } },
    /* the drops as numbers for the shader */
    fill(A) {
      let i = 0; const N = Math.min(all.length, A.length / 18 | 0); const list = all.length > 1 ? [...all].sort((a, b) => a.r - b.r) : all;
      for (let k = list.length - N; k < list.length; k++) { const d = list[k], t = d.age; let g = t < .5 ? (t < .12 ? .35 + t * 5.4 : 1 + .10 * Math.sin((t - .12) * 21) * (1 - t * 2)) : 1; if (d.life - t < 3 && d.kind !== 'run') g *= Math.sqrt(clamp((d.life - t) / 3, 0, 1)); const r = d.r * g, s = d.b, w = d.r > 2.4 ? .035 * Math.sin(clock * (1.6 + d.jit) + d.p) : 0; if (r < .3) { continue; }
        A[i] = d.x; A[i + 1] = d.y; A[i + 2] = r; A[i + 3] = d.a;
        if (d.kind === 'run') { const q = (m) => { const y = d.y - d.r * m; let p = d.path[0]; for (const z of d.path) if (z[1] <= y) p = z; else break; return p[1] <= y || d.path.length > 1 ? p[0] : d.x; }, f = clamp((d.y - d.y0) / (d.r * 2), 0, 1); A[i + 4] = q(.95) - d.x; A[i + 5] = -r * .95 * f; A[i + 6] = r * .58; A[i + 7] = q(1.7) - d.x; A[i + 8] = -r * 1.7 * f; A[i + 9] = r * .34 * f; A[i + 10] = q(2.4) - d.x; A[i + 11] = -r * 2.35 * f; A[i + 12] = r * .2 * f; A[i + 13] = 1; A[i + 14] = 1.12 + .06 * f; }
        else { const h = d.kind === 'drop' ? .16 * ss(3, 7, d.r) : 0; A[i + 4] = s[0] * r; A[i + 5] = s[1] * r * (1 + w * 2); A[i + 6] = s[2] * r; A[i + 7] = s[3] * r; A[i + 8] = s[4] * r; A[i + 9] = s[5] * r; A[i + 10] = s[6] * r; A[i + 11] = s[7] * r; A[i + 12] = s[8] * r; A[i + 13] = 0; A[i + 14] = d.e + w + h; }
        A[i + 15] = d.zoom; A[i + 16] = d.jit; A[i + 17] = d.kind === 'trail' ? .45 : 1; i += 18; }
      return i / 18;
    },
  };
}

/* ── the stage: one context for every window ─────────────────────────────────────────────────────────────────────────── */
const noise = () => { const n = 256, d = new Uint8Array(n * n * 4), R = rng(5), grid = (k) => { const g = Array.from({ length: k * k }, R); return (x, y) => { const a = x * k / n, b = y * k / n, i = a | 0, j = b | 0, f = a - i, h = b - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), G = (p, q) => g[(q % k) * k + p % k]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v; }; };
  const A = [grid(8), grid(16), grid(32), grid(64)], B = [grid(4), grid(8), grid(16), grid(32)], h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = A[0](x, y) * .36 + A[1](x, y) * .32 + A[2](x, y) * .22 + A[3](x, y) * .10;
  const at = (x, y) => h[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = clamp(128 + (at(x + 2, y) - at(x - 2, y)) * 900, 0, 255); d[i + 1] = clamp(128 + (at(x, y + 2) - at(x, y - 2)) * 900, 0, 255); d[i + 2] = clamp((h[y * n + x] - .5) * 330 + 128, 0, 255); d[i + 3] = 255 * (B[0](x, y) * .5 + B[1](x, y) * .28 + B[2](x, y) * .15 + B[3](x, y) * .07); }
  return d; };

let stage = null, lostAt = [];
function openStage() {
  if (stage) return stage;
  const canvas = document.createElement('canvas'); canvas.className = 'pmo-living pmo-living-live'; canvas.setAttribute('aria-hidden', 'true'); canvas.width = canvas.height = 2;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return stage = { dead: true, failed: true, canvas };
  const S = stage = { canvas, gl, dead: false, failed: false, owner: null, tex: {}, onReset: new Set() }, par = gl.getExtension('KHR_parallel_shader_compile');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (stage !== S) return; S.dead = true; stage = null; canvas.remove(); const t = now(); lostAt = lostAt.filter((a) => t - a < 60000); lostAt.push(t); if (lostAt.length > 3) stage = { dead: true, failed: true, canvas, lostAt: t }; });      // a new canvas and context next time; after the fourth loss in a minute the still picture stays for two minutes
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, prog = (v, f) => { const p = gl.createProgram(); p.s = [sh(gl.VERTEX_SHADER, v), sh(gl.FRAGMENT_SHADER, f)]; p.s.forEach((s) => gl.attachShader(p, s)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
  const progs = { wave: prog(FULL, WAVE), air: prog(FULL, AIR), street: prog(FULL, STREET), car: prog(CARV, CARF), rain: prog(RAINV, RAINF), drop: prog(DROPV, DROPF) };
  S.ready = () => gl.isContextLost() || !par || Object.values(progs).every((p) => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR));
  S.texture = (o, { data, w, h, img, fmt = 'rgba', mips = false, repeat = false, premult = false, max = 1000 }) => { const t = o || gl.createTexture(), [a, b] = fmt === 'r' ? [gl.R8, gl.RED] : fmt === 'rg' ? [gl.RG8, gl.RG] : [gl.RGBA8, gl.RGBA]; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premult); if (img) gl.texImage2D(gl.TEXTURE_2D, 0, a, b, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, a, w, h, 0, b, gl.UNSIGNED_BYTE, data || null); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, max); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const r = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r); return t; };
  S.finish = () => {      // after `ready`: one look at the result, then the buffers
    for (const k in progs) { const p = progs[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('monsoon: ' + k, p.s.map((s) => gl.getShaderInfoLog(s)).join(' '), gl.getProgramInfoLog(p)); S.dead = S.failed = true; return false; } p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); gl.useProgram(p); let unit = 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name); p.u[a.name] = l; if (a.type === gl.SAMPLER_2D) { gl.uniform1i(l, unit); (p.t = p.t || {})[a.name] = unit++; } } }
    const buf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, typeof d === 'number' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }, quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const vao = (p, inst, spec, stride) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (inst) { gl.bindBuffer(gl.ARRAY_BUFFER, inst); let at = 0; for (const [n, k] of spec) { const l = gl.getAttribLocation(p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, stride * 4, at * 4); gl.vertexAttribDivisor(l, 1); } at += k; } } return v; };
    S.dropData = new Float32Array(18 * 700); S.carData = new Float32Array(16 * 64); S.dropBuf = buf(S.dropData.byteLength); S.carBuf = buf(S.carData.byteLength);
    S.vFull = vao(progs.street); S.vCar = vao(progs.car, S.carBuf, [['iAt', 4], ['iCell', 4], ['iBox', 4], ['iLook', 4]], 16); S.vDrop = vao(progs.drop, S.dropBuf, [['iAt', 4], ['iB1', 4], ['iB2', 4], ['iB3', 2], ['iLens', 4]], 18);
    S.tex.noise = S.texture(null, { data: noise(), w: 256, h: 256, mips: true, repeat: true }); S.fbo = gl.createFramebuffer(); S.fboAir = gl.createFramebuffer(); S.fboWave = gl.createFramebuffer(); S.progs = progs; return S.done = true; };
  S.size = (w, h, sw, sh, cw, ch) => { if (canvas.width === w && canvas.height === h && S.tex.street) return; canvas.width = w; canvas.height = h; S.tex.street = S.texture(S.tex.street, { w: sw, h: sh, mips: true }); gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.tex.street, 0); for (const [k, f, a, b] of [['air', S.fboAir, cw / 6, ch / 6], ['wave', S.fboWave, sw / 5, sh / 2]]) { const z = S[k] = [Math.max(2, Math.ceil(a)), Math.max(2, Math.ceil(b))]; S.tex[k] = S.texture(S.tex[k], { w: z[0], h: z[1] }); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.tex[k], 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  return S;
}
/* nobody looks through any window for a while: give the graphics memory back */
let closing = 0, building = 0; const rest = () => { clearTimeout(closing); closing = setTimeout(closeStage, 30000); };
function closeStage() { const S = stage; if (!S || S.failed || building || S.canvas.isConnected) return; S.dead = true; stage = null; const x = S.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
const liveFailed = () => { if (stage && stage.lostAt && now() - stage.lostAt > 120000) { stage = null; lostAt = []; } return !!(stage && stage.failed); };

/* ── one window ──────────────────────────────────────────────────────────────────────────────────────────────────────── */
/* o = { W, H, q, img (the empty road), water, cars: { img | data, cells }, rects (words), keep, phone, band }; a generator: the work is done in small pieces beside the page */
function* live(o, L, opt) { clearTimeout(closing); building++; try { return yield* build(o, L, opt); } finally { building--; if (!(stage && stage.owner)) rest(); } }
function* build(o, L, { arrive = false, prev = null, swap = null } = {}) {
  const S = openStage(); if (S.failed) return null; const { gl } = S, { W, H, q, img } = o, band = Math.min(H, o.band || H), w = Math.round(W * q), h = Math.round(band * q), qs = Math.min(q, 1.5), sw = Math.round(W * qs), sh = Math.round(band * qs); yield;      // the street is painted at the detail its pictures have (1.5 px per unit), the rain, the drops and the grain at the screen's own
  while (!S.ready()) yield; if (S.dead || !S.done && !S.finish()) return null; yield;
  /* the plate, with the lamps out that would stand behind words */
  const N = o.phone && !arrive ? null : yield* night(img), less = N && !o.phone ? hush({ ...o, off: N.off }, L) : null; yield; if (S.dead) return null;
  const city = less && dimmed({ img, off: N.off }, less); yield;
  if (!S.tex.mask || S.maskOf !== o.water) {      // wet ground and open sky
    const mw = 880, mh = 165, c = mk(mw, mh), x = c.getContext('2d', { willReadFrequently: true }); if (o.water) x.drawImage(o.water, 0, 0, mw, mh); else { x.fillStyle = '#fff'; x.fillRect(0, 77, mw, mh); } const a = x.getImageData(0, 0, mw, mh).data; yield;
    x.fillStyle = '#000'; x.fillRect(0, 0, mw, mh); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); RIDGE.forEach((y, i) => x.lineTo(i * 8, y / 2)); x.lineTo(mw, 0); x.fill(); const b = x.getImageData(0, 0, mw, mh).data, d = new Uint8Array(mw * mh * 2); for (let i = 0; i < mw * mh; i++) { d[i * 2] = a[i * 4]; d[i * 2 + 1] = b[i * 4]; }
    if (S.dead) return null; S.tex.mask = S.texture(S.tex.mask, { data: d, w: mw, h: mh, fmt: 'rg' }); S.maskOf = o.water; c.width = 0; }
  yield;
  let pane; /* the pane: shade, open (1 = nothing written here), and where rain is seen */
  { const k = 2, pw = Math.ceil(W / k), ph = Math.ceil(band / k), V = veil(o, L, k, pw, ph), M = open(o, L, k, pw, ph, band), d = new Uint8Array(pw * ph * 4); yield; for (let i = 0; i < pw * ph; i++) { d[i * 4] = V[i * 4 + 3]; d[i * 4 + 1] = M[i * 4 + 3]; d[i * 4 + 2] = M[i * 4 + 3] * (1 - .35 * V[i * 4 + 3] / 255); d[i * 4 + 3] = 255; } pane = { data: d, w: pw, h: ph }; }
  yield; if (o.cars && S.carsOf !== o.cars) { S.tex.cars = S.texture(S.tex.cars, { img: o.cars, mips: true, premult: true, max: 3 }); S.carsOf = o.cars; }
  yield; const R = rng(77), low = Math.min(band, L.low ? L.low[0] : band), first = placeDrops({ ...o, rects: o.keep || o.rects, H: o.phone ? H : band }, L).filter((d) => d.y < low + 8); yield;
  const rain = glass(o, L, R, { band, from: prev ? [] : first, quiet: arrive }); if (prev) { const keep = o.keep || o.rects; for (const d of prev) if (!d.gone && d.y < band && keep.every((t) => d.x + d.r + 2 < t[0] || d.x - d.r - 2 > t[2] || d.y + d.r + 2 < t[1] || d.y - d.r - 2 > t[3])) { if (d.kind === 'run') { d.kind = 'drop'; d.heavy = d.r + .4; d.life = d.age + 20; } rain.all.push(d); } }
  const last = o.phone ? L.hy + 90 * L.s : L.low ? L.low[0] : 0, NEAR = clamp(last ? F * EYE * L.s / (last - L.hy) : F * L.s * (EYE - 1.75) / Math.max(20, band - L.hy), 24, 60), near = (cx, cy, r) => { let k = 1; for (const t of o.rects) k = Math.min(k, ss(r * .3, r + 14, Math.max(t[0] - cx, cx - t[2], t[1] - cy - r * .6, cy - r * .3 - t[3]))); return k; };      // a car dims before it reaches a word
  const T = o.cars ? traffic(R, NEAR, (side, x) => { const k = F / NEAR * L.s, u = L.vx + (bend(NEAR) + x) * k; return u > -k && u < W + k && near(u, L.hy + EYE * k - .7 * k, 1.7 * k) > .5; }) : null; if (!prev) for (let i = 0; i < 30; i++) rain.step(.05); yield;
  /* all is ready: the old view leaves, the new one comes, between two frames */
  if (S.dead) return null; if (swap) swap(); if (S.owner) S.owner.free(true);
  if (city) { S.tex.plate = S.texture(S.tex.plate, { img: city, mips: true }); S.plateOf = null; city.width = 0; } else if (S.plateOf !== img) { S.tex.plate = S.texture(S.tex.plate, { img, mips: true }); S.plateOf = img; }
  S.tex.pane = S.texture(S.tex.pane, pane);
  let off = null, arr = null; if (arrive) { off = S.texture(null, { img: N.off }); arr = mk(W / 6, band / 6); }
  const X = (a) => L.vx + (a - PLATE.vx) * L.s, Y = (b) => L.hy + (b - PLATE.hy) * L.s, lamps = LAMPS.filter((l) => !(less && less.out.includes(l)));
  const floor = o.phone ? Math.min(...o.rects.filter((t) => t[1] > L.hy).map((t) => t[1]), band) - 6 : L.low ? L.low[0] + 4 : 0;      // no light of a car below this line
  const strike = (e, i, n) => { const a = e - .28 - (n - 1 - i) * .072; return a < 0 ? 0 : a < .05 ? .55 : a < .11 ? .2 : ss(.10, .42, a) * .8 + .2; };
  const lit = (e) => { const y = arr.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, arr.width, arr.height); lamps.forEach((l, i) => { const a = strike(e, i, lamps.length), r = (26 + 5200 / l[2]) * L.s; if (a) for (const [cy, rx, ry, b] of [[Y(l[1]), r, r, 1], [Y(232), 46 * L.s, 105 * L.s, .8]]) { y.setTransform(rx / 6, 0, 0, ry / 6, X(l[0]) / 6, cy / 6); const p = y.createRadialGradient(0, 0, 0, 0, 0, 1); p.addColorStop(0, `rgba(255,255,255,${a * b})`); p.addColorStop(.4, `rgba(255,255,255,${a * b * .7})`); p.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = p; y.fillRect(-1, -1, 2, 2); } }); y.setTransform(1, 0, 0, 1, 0, 0); y.fillStyle = `rgba(255,255,255,${ss(.75, 1.6, e)})`; y.fillRect(0, 0, arr.width, arr.height); S.texture(S.tex.arr = S.tex.arr || gl.createTexture(), { img: arr, premult: true }); };
  let t = 0, bolt = { at: 6 + 5 * R(), x: 0, k: 0 };
  const lightning = () => { const e = t - bolt.at; if (e < 0) return 0; if (!bolt.x) { const a = (Math.max(L.a, 0) - L.vx) / L.s, b = (Math.min(L.b, W) - L.vx) / L.s; bolt.x = PLATE.vx + a + (b - a) * (.25 + .5 * R()); bolt.k = (.75 + .25 * R()) * (L.tight ? .35 : 1); } if (e > 3.4) { bolt = { at: t + 11 + 9 * R(), x: 0, k: 0 }; return 0; } return bolt.k * (ss(0, .55, e) * (1 - ss(.55, 1.5, e)) * .75 + ss(.9, 1.6, e) * (1 - ss(1.6, 3.4, e))); };      // two slow swells, never a flash
  const P = {
    L, W, band, w, h, bolt: () => [t, bolt.at, bolt.x], drops: rain.all, canvas: S.canvas, rain, cars: T, get dead() { return S.dead || S.owner !== P; },
    free(keep) { if (off && !S.dead) gl.deleteTexture(off); off = null; if (S.owner === P) { S.owner = null; if (!keep) { S.canvas.remove(); rest(); } } },
    rub(...a) { rain.rub(...a); },
    frame(dt) {
      if (P.dead) return; t += dt; const g = S.progs, e = t, rise = arrive ? ss(1.1, 1.8, e) : 1; T && T.step(dt); rain.step(dt); S.size(w, h, sw, sh, W, band);
      const bind = (p, name, tx) => { if (p.t[name] == null) return; gl.activeTexture(gl.TEXTURE0 + p.t[name]); gl.bindTexture(gl.TEXTURE_2D, tx); }, use = (p, k = qs) => { gl.useProgram(p); gl.uniform2f(p.u.uSize, W, band); gl.uniform1f(p.u.uQ, k); gl.uniform1f(p.u.uT, t % 1000); gl.uniform3f(p.u.uView, L.vx, L.hy, L.s); };
      const sway = [1.5 * Math.sin(t * .21) + .7 * Math.sin(t * .53 + 1), .8 * Math.sin(t * .17 + 2) + .35 * Math.sin(t * .61)];
      const shine = off ? ss(.6, 1.7, e) : 1; let p; gl.disable(gl.BLEND); gl.bindVertexArray(S.vFull);
      for (const [k, f] of [['wave', S.fboWave], ['air', S.fboAir]]) { p = g[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, ...S[k]); use(p); for (const n in p.t) bind(p, n, S.tex[n.slice(1).toLowerCase()]); gl.uniform1f(p.u.uFlip, 1); gl.uniform2f(p.u.uSway, ...sway); if (k === 'air') gl.uniform1f(p.u.uArrive, shine); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo); gl.viewport(0, 0, sw, sh); p = g.street; use(p); if (off && e < 1.75) lit(e); else if (off) { gl.deleteTexture(off); off = null; } bind(p, 'uAir', S.tex.air); bind(p, 'uWave', S.tex.wave);
      bind(p, 'uPlate', S.tex.plate); bind(p, 'uMask', S.tex.mask); bind(p, 'uPane', S.tex.pane); bind(p, 'uOff', off || S.tex.pane); bind(p, 'uArr', off ? S.tex.arr : S.tex.pane);
      gl.uniform1f(p.u.uFlip, 1); gl.uniform2f(p.u.uSway, ...sway); gl.uniform3f(p.u.uInk, ...(L.corner ? [9, 21, 52] : [6, 14, 37]).map((v) => v / 255)); gl.uniform4f(p.u.uBolt, bolt.x || 720, lightning(), L.tight ? 420 : 230, 0); gl.uniform1f(p.u.uArrive, shine); gl.bindVertexArray(S.vFull); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (T && rise) { const A = S.carData; let n = 0; const cars = [...T.all].sort((a, b) => b.d - a.d); P.seen = 0;
        for (const c of cars) { const k = F / c.d * L.s, x = X(PLATE.vx + F * (bend(c.d) + c.x) / c.d - sway[0] * (1 + EYE * F / c.d * .02)), y = Y(PLATE.hy + F * EYE / c.d - sway[1]); if (n > 60 || x < -4 * k || x > W + 4 * k) continue; const m = CARS[c.kind];
          const dim = rise * (1 - ss(250, FAR, c.d)) * near(x, y - .7 * k, 1.7 * k); c.a = dim * (o.phone ? 1 - ss(L.hy + 48 * L.s, L.hy + 84 * L.s, y) : 1) * (L.low ? 1 - ss(L.low[0] - 2 * k, L.low[0] - .6 * k, y) : 1); if (c.a < .01) continue; if (c.a > .3 && y - k < band) P.seen++;
          const far = Math.exp(-c.d / 900), lamp = far * (c.side > 0 ? .85 : 1) * (1 + (c.side < 0 ? .35 * c.brake : 0) + .03 * Math.sin(t * 2.3 + c.seed)), g = 1 + .6 * ss(60, 300, c.d), l = m.lamps.box;
          A.set([x, y, k, 0, ...m.refl.uv, ...m.refl.box, o.phone ? dim * (1 - ss(L.hy + 34 * L.s, L.hy + 72 * L.s, y)) : c.a, lamp * (c.side < 0 ? 1.3 : 1.12), .84, 1], n++ * 16); A.set([x, y, k, c.paint, ...m.body.uv, ...m.body.box, c.a * Math.max(.35 + .65 * Math.exp(-c.d / 260), ss(140, 60, c.d)), 1, 0, .5], n++ * 16); A.set([x, y, k, c.side < 0 ? -.72 * ss(230, 90, c.d) : -.62 * ss(200, 60, c.d), ...m.lamps.uv, l[0] * g, m.z + (l[1] - m.z) * g, l[2] * g, l[3] * g, c.a, lamp, .8, 0], n++ * 16); }
        for (const c of T.cross) if (!L.bar) for (const part of [2, 1, 0]) { const wx = c.x + [-2.05, 2.05, 0][part] * c.dir, k = F / c.d * L.s, x = X(PLATE.vx + F * wx / c.d - sway[0] * (1 + EYE * F / c.d * .02)), y = Y(PLATE.hy + F * EYE / c.d - sway[1]); if (n > 60 || x < -20 || x > W + 20) continue;
          const a = rise * Math.min(ss(c.a, c.a + 4, c.x), 1 - ss(c.b - 4, c.b, c.x)) * near(x, y + 4, 9) * (L.low ? 1 - ss(L.low[0] - 14, L.low[0] - 4, y) : 1); if (a < .01) continue; const [u, v, uw, uh] = SIDE.uv, s = c.dir > 0;
          A.set(part > 1 ? [x, y, k, 0, s ? u + uw : u, v, s ? -uw : uw, uh, ...SIDE.box, a * .92, 1, 0, .5] : [x, y, k, 0, ...(part ? c.head : [1, .15, .10]), 0, -2.4, 2.9, 4.8, 10, a, 1, -1, 1], n++ * 16); }
        if (n) { p = g.car; use(p); bind(p, 'uCars', S.tex.cars); bind(p, 'uPane', S.tex.pane); bind(p, 'uWave', S.tex.wave); gl.uniform2f(p.u.uFloor, floor ? floor - 34 * L.s : 1e5, floor || 2e5); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(S.vCar); gl.bindBuffer(gl.ARRAY_BUFFER, S.carBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A, 0, n * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); } } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex.street); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fbo); gl.blitFramebuffer(0, 0, sw, sh, 0, h, w, 0, gl.COLOR_BUFFER_BIT, sw === w && sh === h ? gl.NEAREST : gl.LINEAR); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
      if (rise) { p = g.rain; use(p, q); gl.bindVertexArray(S.vFull); bind(p, 'uStreet', S.tex.street); bind(p, 'uPane', S.tex.pane); gl.uniform4f(p.u.uRain, rise, 0, 0, Math.log2(26 * qs)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, clamp(Math.round(W * band / 980), 90, 440)); }
      const n = rain.fill(S.dropData); if (n) { p = g.drop; use(p, q); gl.uniform4f(p.u.uRain, L.tight ? (L.a + L.b) / 2 : L.vx, L.tight ? .3 : 1, 0, qs); bind(p, 'uStreet', S.tex.street); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(S.vDrop); gl.bindBuffer(gl.ARRAY_BUFFER, S.dropBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.dropData, 0, n * 18); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    },
  };
  S.owner = P; return P;
}
export { live, liveFailed };
