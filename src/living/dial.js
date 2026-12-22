const CONCEPTS = {};
// The capital dial. One instrument: angle is the measure, one full turn = SU requested.
const TAU=Math.PI*2, RAD=Math.PI/180, C="c-dial";
const clamp=(v,a,b)=>v<a?a:v>b?b:v, ease=t=>1-Math.pow(1-clamp(t,0,1),3.4);
const m1=v=>v.toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1})+"M", pct=(q,d)=>{const v=q*100;return v>0&&v<(d?.1:1)?(d?"<0.1%":"<1%"):v.toFixed(d)+"%"},pc=(a,b)=>b>0?pct(a/b,0):"0%",pc1=(a,b)=>b>0?pct(a/b,1):"0%",many=(n,w)=>n+" "+w+(n==1?"":"s");
const nice=v=>{const p=10**Math.floor(Math.log10(v||1)),m=v/p;return(m<=1?1:m<=2?2:m<=5?5:10)*p};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), css=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join(",")},${a})`;
const vivid=(c,k)=>{const l=.3*c[0]+.59*c[1]+.11*c[2];return c.map(v=>clamp(l+(v-l)*k,0,255))};
const W3=[255,255,255], K3=[0,0,0], LIGHT=315; // light comes from the top left
const lit=d=>Math.cos((d-LIGHT)*RAD);

const STYLE=`
.${C}{position:relative;isolation:isolate;font-family:var(--sans,Inter,system-ui,sans-serif);color:var(--ink);overflow:hidden;-webkit-user-select:none;user-select:none;
 background:radial-gradient(1000px 640px at 22% -12%,var(--hi) 0,transparent 72%),radial-gradient(900px 640px at 94% 114%,color-mix(in srgb,var(--surface) 62%,#000) 0,transparent 72%),var(--surface)}
.${C}.lt{background:radial-gradient(1000px 640px at 22% -12%,#fff 0,transparent 72%),radial-gradient(1000px 700px at 94% 114%,color-mix(in srgb,var(--surface) 90%,var(--ink)) 0,transparent 74%),color-mix(in srgb,var(--surface) 70%,var(--page))}
.${C} *{box-sizing:border-box}
.${C}-halo{position:absolute;z-index:-1;inset:0;pointer-events:none;background:repeating-radial-gradient(circle at var(--cx) var(--cy),transparent 0 8px,color-mix(in srgb,var(--ink) 5%,transparent) 8px 9px);-webkit-mask:radial-gradient(circle at var(--cx) var(--cy),#000 0,#000 30%,transparent 68%);mask:radial-gradient(circle at var(--cx) var(--cy),#000 0,#000 30%,transparent 68%)}
.${C} canvas,.${C}-wires{position:absolute;pointer-events:none;display:block}
.${C}-wires{left:0;top:0;overflow:visible}
.${C}-wires g{transition:opacity .25s}
.${C}-wires path{fill:none;stroke-width:1.3;opacity:.85}.${C}-wires path.u{stroke-width:4;opacity:.6}.${C}-wires path.tie{stroke-dasharray:1.5 3;opacity:.7}
.${C}-wires g.on path.w{stroke-width:2.2;opacity:1}
.${C}.sel .${C}-wires g:not(.on){opacity:.35}
.${C}-sheen{position:absolute;border-radius:50%;overflow:hidden;pointer-events:none}
.${C}-sheen i{position:absolute;inset:-1px;border-radius:50%;will-change:transform;-webkit-mask:radial-gradient(circle closest-side,transparent 12%,#000 45%);mask:radial-gradient(circle closest-side,transparent 12%,#000 45%);background:conic-gradient(from 0deg,transparent 0 5%,rgba(255,255,255,.13) 12.5%,transparent 21% 44%,rgba(255,255,255,.04) 52%,transparent 60% 71%,rgba(255,255,255,.08) 79%,transparent 88%)}
.${C}-sheen u{position:absolute;left:0;top:-10%;width:52%;height:120%;opacity:0;will-change:transform,opacity;background:linear-gradient(100deg,transparent 32%,rgba(255,255,255,.13) 46%,rgba(255,255,255,.05) 53%,rgba(255,255,255,.10) 58%,transparent 68%)}
.lt .${C}-sheen u{background:linear-gradient(100deg,transparent 32%,rgba(255,255,255,.5) 46%,rgba(255,255,255,.2) 53%,rgba(255,255,255,.4) 58%,transparent 68%)}
.${C}-glint{position:absolute;border-radius:50%;pointer-events:none;will-change:transform;background:conic-gradient(from 0deg,transparent 0 2%,rgba(255,255,255,.75) 6.5%,transparent 13% 48%,rgba(255,255,255,.45) 55%,transparent 62%)}
.lt .${C}-glint{background:conic-gradient(from 0deg,transparent 0 2%,rgba(255,255,255,.98) 6.5%,transparent 13% 48%,rgba(255,255,255,.8) 55%,transparent 62%)}
.${C}-aura{position:absolute;z-index:-1;left:0;top:0;width:600px;height:600px;margin:-300px 0 0 -300px;border-radius:50%;pointer-events:none;will-change:transform;background:radial-gradient(circle,color-mix(in srgb,var(--ink) 9%,transparent) 0,color-mix(in srgb,var(--ink) 4%,transparent) 38%,transparent 70%)}
.lt .${C}-aura{background:radial-gradient(circle,rgba(255,255,255,.95) 0,rgba(255,255,255,.5) 38%,transparent 70%)}
.${C}-glow{will-change:opacity}
.lt .${C}-sheen i{background:conic-gradient(from 0deg,transparent 0 5%,rgba(255,255,255,.3) 12.5%,transparent 21% 44%,rgba(255,255,255,.14) 54%,transparent 64% 71%,rgba(255,255,255,.3) 79%,transparent 88%)}
.${C}-sheen b{position:absolute;left:0;top:0;width:var(--sp);height:var(--sp);margin:calc(var(--sp)/-2) 0 0 calc(var(--sp)/-2);border-radius:50%;opacity:0;transition:opacity .5s;will-change:transform;background:radial-gradient(circle,rgba(255,255,255,.17) 0,rgba(255,255,255,.07) 34%,transparent 68%)}
.lt .${C}-sheen b{background:radial-gradient(circle,rgba(255,255,255,.6) 0,rgba(255,255,255,.25) 36%,transparent 68%)}
.${C}-sheen.near b{opacity:1}
.${C}-hit{position:absolute;border-radius:50%;cursor:grab;touch-action:pan-y}
.${C}-hit.drag{cursor:grabbing}
.${C}-hand{position:absolute;pointer-events:none;will-change:transform;transform-origin:50% 100%}
.${C}-hand svg{position:absolute;inset:0;display:block;overflow:visible}
.${C}-grip{position:absolute;width:46px;height:46px;border-radius:50%;background:none;border:0;padding:0;cursor:grab;touch-action:pan-y}
.${C}-grip:focus-visible{outline:2px solid var(--gold);outline-offset:-4px}
.${C}-mid{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border-radius:50%;pointer-events:none}
.${C}-mid>div{display:flex;flex-direction:column;align-items:center;transition:opacity .16s,transform .16s}
.${C}-mid>div.sw{opacity:0;transform:translateY(4px)}
.${C}-mid .n{font-weight:600;font-size:var(--mn);line-height:1.2}
.${C}-mid .f{font-weight:700;font-size:var(--mf);line-height:1.08;letter-spacing:-.035em;font-variant-numeric:tabular-nums;margin:4px 0 3px}
.${C}-mid .f small{font-size:.56em;font-weight:600;letter-spacing:-.01em;margin-left:.06em;color:var(--soft)}
.${C}-mid .c{font-weight:600;font-size:var(--ms);line-height:1.3;color:var(--ink)}
.${C}-mid .s{font-size:var(--ms);line-height:1.38;color:var(--soft);margin-top:4px;max-width:var(--mw);text-wrap:balance}
.${C}-go{font:600 13px/1 var(--sans,Inter,sans-serif);color:var(--ink);background:none;border:0;border-bottom:1px solid var(--gold);padding:5px 1px 4px;margin-top:7px;cursor:pointer;pointer-events:auto;border-radius:0}
.${C}-go:hover{color:var(--goldT)}
.${C} h3{position:absolute;margin:0;font:600 22px/1.15 var(--serif,Fraunces,Georgia,serif);letter-spacing:-.005em}
.${C}-sub{position:absolute;margin:0;font-size:13px;line-height:1.4;color:var(--soft)}
.${C}-r{position:absolute;display:flex;align-items:flex-end;gap:14px;background:none;border:0;padding:4px 0 0;margin:0;font:inherit;color:inherit;text-align:left;cursor:pointer;transition:opacity .25s;border-radius:6px}
.${C}-r.R{flex-direction:row-reverse;text-align:right;gap:12px}
.${C}-r .f{flex:none;font-weight:700;font-size:var(--rf);line-height:.95;letter-spacing:-.035em;font-variant-numeric:tabular-nums;transition:color .2s;display:block;padding-bottom:1px}
.${C}-r .f small{font-size:.58em;font-weight:600;letter-spacing:-.01em;margin-left:.05em;color:var(--soft)}
.${C}-r .t{display:block;font-size:13px;line-height:1.36;color:var(--soft);transition:color .25s}
.${C}-r .n{display:block;transition:color .25s;font-weight:600;font-size:var(--rn,15px);line-height:1.3;white-space:nowrap}
.${C}-r .t span:not(.n):not(.f){display:inline-block}
.${C}-r .n em{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;margin:-2px 7px -2px 0;border-radius:50%;border:1.3px solid currentColor;font-size:12px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;vertical-align:middle}
.${C}.nr .${C}-r .n em{width:auto;height:auto;border:0;margin:0 6px 0 0;font-size:inherit;display:inline}
.${C}-r .n s{display:inline-block;width:20px;height:10px;margin:0 0 0 8px;border-radius:2px;text-decoration:none;background:repeating-linear-gradient(-52deg,var(--k) 0 1.6px,transparent 1.6px 4.4px);box-shadow:inset 0 0 0 1px var(--k)}
.${C}-ln{position:absolute;height:1px;pointer-events:none;transition:opacity .25s;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--k) 75%,transparent) 26%)}
.${C}.sel .${C}-ln:not(.on){opacity:.4}
.${C}-r.g .f{font-size:var(--rg)}
.${C}-a{position:absolute;display:flex;flex-wrap:wrap;gap:0 16px;font-size:13px;line-height:20px;color:var(--soft);transition:color .25s}
.${C}-a.R{justify-content:flex-end;text-align:right}
.${C}-a button{font:inherit;text-align:inherit;color:var(--soft);background:none;border:0;padding:0;min-height:20px;cursor:pointer;border-radius:4px;transition:color .25s;position:relative}
@media (pointer:coarse){.${C}-a button::after{content:"";position:absolute;inset:-11px -5px}}
.${C}-a button b{font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;transition:color .25s}
.${C}-a button:hover,.${C}-a button.on{color:var(--ink);text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:3px}
.${C}.sel .${C}-r:not(.on) :is(.f,.f small,.n,.t),.${C}.sel .${C}-a :is(span,button:not(.on),button:not(.on) b){color:var(--muted)!important}
.${C}.sel .${C}-r:not(.on) i,.${C}.ph.sel .${C}-r:not(.on)::before{opacity:.45}.${C}-comp i,.${C}.ph .${C}-r::before{transition:opacity .25s}
.${C}-apart{position:absolute;text-align:right;border-top:1px dashed color-mix(in srgb,var(--muted) 60%,transparent);font-size:13px;color:var(--soft);padding-top:9px}
.${C}-comp{align-items:center;gap:16px}.${C}-comp.R{flex-direction:row-reverse;text-align:right;gap:16px}
.${C}-comp .f{font-size:var(--cf);margin:1px 0 3px}
.${C}-comp i{flex:none;display:block;width:var(--cd);height:var(--cd);position:relative}
.${C}-comp i>b{left:50%;top:50%;width:var(--cd);height:var(--cd);margin:calc(var(--cd)/-2) 0 0 calc(var(--cd)/-2)}
.${C}-comp canvas{left:50%;top:50%;transform:translate(-50%,-50%)}
.${C}-in>*{opacity:0}
.${C}-fade{animation:${C}-f .7s cubic-bezier(.2,.7,.2,1) both}
@keyframes ${C}-f{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
/* phone */
.${C}.ph{padding:12px 14px 4px}
.${C}.ph h3,.${C}.ph .${C}-sub{position:static}
.${C}.ph h3{font-size:20px}
.${C}.ph .${C}-mid .f{margin:1px 0 0;line-height:1.05}.${C}.ph .${C}-mid .n,.${C}.ph .${C}-mid .c{line-height:1.18}.${C}.ph .${C}-mid .c{max-width:var(--cw);text-wrap:balance}
.${C}-face{position:relative}
.${C}.tb{padding:16px 20px 12px;display:grid;column-gap:30px;grid-template-rows:auto auto 1fr}.${C}.tb h3,.${C}.tb .${C}-sub{grid-column:1/-1}.${C}.tb .${C}-face{margin:10px 0 0!important}.${C}.tb .${C}-say{height:auto;padding:14px 0 0}.${C}.tb .${C}-grid{align-content:center;padding-top:6px}
.${C}-say{display:flex;align-items:center;gap:10px;min-height:50px;padding:0 0 2px}
.${C}-say p{flex:1;margin:0;font-size:13.5px;line-height:1.38;color:var(--ink)}
.${C}-say button{flex:none;min-height:44px;padding:0 13px;border-radius:999px;border:1px solid var(--gold);background:none;color:var(--ink);font:600 13.5px var(--sans,Inter,sans-serif);cursor:pointer}
.${C}-grid{display:grid;grid-template-columns:repeat(var(--cols),1fr);column-gap:18px}
.${C}-hd{margin:0;font-size:12.5px;line-height:1.3;color:var(--soft);padding:0 0 4px}.${C}-hd b{color:var(--ink);font-weight:600}
.${C}.ph .${C}-r .n em{width:16px;height:16px;margin:-2px 5px -1px 0;font-size:12px;border:0;width:auto;height:auto}
.${C}.ph .${C}-r{position:relative;display:block;border-top:1px solid var(--line);border-radius:0;padding:4px 0 5px 13px;min-height:62px}
.${C}.ph .${C}-r::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:5px;border-radius:1px;background:var(--k)}
.${C}.ph .${C}-r.ha::before{background:repeating-linear-gradient(-45deg,var(--k) 0 1.5px,transparent 1.5px 4px);outline:1px solid var(--k);outline-offset:-1px}
.${C}.ph .${C}-r .n{font-size:13px;line-height:1.25}.${C}.ph .${C}-r .t{font-size:12px;line-height:1.3}
.${C}.ph .${C}-r .f{font-size:22px;line-height:1.1;padding:0}
.${C}.ph .${C}-r.sm{min-height:46px;display:flex;flex-direction:column-reverse;align-items:flex-start;justify-content:center;gap:0;padding-top:3px;padding-bottom:3px}.${C}.ph .${C}-r.sm .f{font-size:16px;display:inline}.${C}.ph .${C}-r.sm .f small{font-size:12px}.${C}.ph .${C}-r.sm .t .n{display:inline}.${C}.ph .${C}-r.sm::before{top:7px;bottom:7px}
.${C}.ph .${C}-r.on{background:linear-gradient(90deg,color-mix(in srgb,var(--k) 16%,transparent),transparent)}
.${C}.ph .${C}-comp{display:flex;gap:9px;padding-left:0;align-items:center;border-top-style:dashed}.${C}.ph .${C}-comp::before{display:none}.${C}.ph .${C}-comp .f{color:var(--ink);font-size:21px;margin:0}.${C}.ph .${C}-comp .t{white-space:nowrap;letter-spacing:-.005em}.${C}.tb .${C}-comp{gap:14px}
@media (prefers-reduced-motion:reduce){.${C} *{transition:none!important;animation:none!important}}
`;

CONCEPTS.dial={name:"The capital dial",idea:"One precise instrument: a full turn of the dial is everything requested, and each ring turns only as far as the money has come.",
mount(root,{D,mode,reduced,openList}){
 if(!document.getElementById(C+"-css")){const s=document.createElement("style");s.id=C+"-css";s.textContent=STYLE;document.head.append(s)}
 const suTop=D.su>=Math.max(D.df,D.approved,D.released), FULL=Math.max(D.su,D.df,D.approved,D.released,1), deg=v=>v/FULL*360;
 const turnTxt=`One full turn = ${m1(FULL)}${suTop?" requested":""}`, onApp=pc(D.releasedOnApproved,D.approved), sameScale=D.carry<=FULL, carryFull=sameScale?FULL:nice(D.carry*1.05);
 // ---- what each figure says (every number is worked out from D)
 const I={
  su:{n:"SU requested",v:D.su,a:0,b:D.su,k:"gold",sub:[many(D.suProposals,"proposal"),suTop?"one full turn":""],c:suTop?"One full turn of the dial":pc(D.su,FULL)+" of the full turn",s:`Asked for in ${many(D.suProposals,"proposal")}.`,go:"View proposals"},
  suCut:{n:"Not recommended by DF",v:D.suCut,a:D.df,b:D.df+D.suCut,k:"muted",ha:1,sub:[pc(D.suCut,D.su)+" of SU"],c:pc(D.suCut,D.su)+" of SU requested",s:"Requested, but not recommended by DF.",go:"View list"},
  df:{n:"DF recommended",v:D.df,a:0,b:D.df,k:"blue",sub:[many(D.projects,"project"),pc(D.df,D.su)+" of SU"],c:pc(D.df,D.su)+" of SU requested",s:`Recommended by DF for ${many(D.projects,"project")}.`},
  rest:{n:"Approved so far",v:D.approved,a:0,b:D.approved,k:"teal",f:pc(D.approved,D.df),c:"of what DF recommended",s:`${D.approvedN} of ${many(D.projects,"project")}. Turn the hand to explore.`,p:`Approved on ${D.approvedN} of ${many(D.projects,"project")}.`,of:"approved"},
  approvedNotReleased:{n:"Approved, not yet released",v:D.approvedNotReleased,a:D.approved-D.approvedNotReleased,b:D.approved,k:"amber",ha:1,sub:[pc(D.approvedNotReleased,D.approved)+" of approved"],c:pc(D.approvedNotReleased,D.approved)+" of approved",s:"On approved projects, still to be released.",go:"View projects"},
  approved:{n:"Approved",v:D.approved,a:0,b:D.approved,k:"teal",sub:[`${D.approvedN} of ${many(D.projects,"project")}`,pc(D.approved,D.df)+" of DF"],c:pc(D.approved,D.df)+" of DF recommended",s:`Approved on ${D.approvedN} of ${many(D.projects,"project")}.`},
  budgeted:{n:"Budgeted",v:D.budgeted,a:0,b:D.budgeted,k:"teal",c:pc(D.budgeted,D.approved)+" of approved",s:`${many(D.budgetedN,"approved project")} from the original CAPEX.`,p:"Approved, from the original CAPEX."},
  nonBudgeted:{n:"Non-budgeted",v:D.nonBudgeted,a:D.budgeted,b:D.approved,k:"teal",c:pc(D.nonBudgeted,D.approved)+" of approved",s:`${many(D.nonBudgetedN,"approved project")}, added later.`},
  remaining:{n:"Remaining CAPEX",v:D.remaining,a:D.approved,b:D.approved+D.remaining,k:"amber",ha:1,sub:["awaiting approval",pc1(D.remaining,D.df)+" of DF"],c:pc1(D.remaining,D.df)+" of DF recommended",s:"Recommended by DF, still awaiting approval."},
  released:{n:"Budget released",v:D.released,a:0,b:D.released,k:"cyan",sub:[many(D.releasedN,"project"),onApp+" of approved"+(D.releasedEarly>0?"*":"")],c:onApp+" of approved"+(D.releasedEarly>0?"*":""),s:D.releasedEarly>0?`*Counting approved projects only; ${m1(D.releasedEarly)} went to ${D.releasedEarlyN} not yet approved.`:`Released on ${many(D.releasedN,"project")}, all of them approved.`,p:D.releasedEarly>0?`*Leaves out ${m1(D.releasedEarly)} on ${D.releasedEarlyN} not yet approved.`:""},
  releasedEarly:{n:"Released before approval",v:D.releasedEarly,a:D.releasedOnApproved,b:D.released,k:"cyan",ha:1,c:pc(D.releasedEarly,D.released)+" of released",s:D.releasedEarlyN?`On ${many(D.releasedEarlyN,"project")} still awaiting approval.`:"Nothing was released before approval."},
  unpaid:{n:"Released, not yet paid",v:D.unpaid,a:D.paid,b:D.paid+D.unpaid,k:"amber",ha:1,sub:[pc(D.unpaid,D.released)+" of released"],c:pc(D.unpaid,D.released)+" of released",s:`Released on ${many(D.unpaidN,"project")}, payment still to be made.`,p:`On ${many(D.unpaidN,"project")}, payment still to be made.`},
  paid:{n:"Payments made",v:D.paid,a:0,b:D.paid,k:"violet",sub:[pc(D.paid,D.released)+" of released"],c:pc(D.paid,D.released)+" of released",s:"Paid out and confirmed by Finance.",p:"Paid and confirmed by Finance.",go:"View payments"},
  carry:{n:"Carry forward",v:D.carry,k:"soft",c:`${many(D.carryN,"project")} from prior FY`,s:sameScale?"Earlier years, separate money: its own small dial, same scale.":`Earlier years, separate money: its own small dial, one turn = ${m1(carryFull)}.`,p:sameScale?"Earlier years, separate money.":"",off:1},
  pcd:{n:"PCDs received",v:D.pcd,k:"teal",count:1,c:`of ${many(D.projects,"project")}`,s:"Projects closed with their PCD. A count, not money.",p:"Projects closed with their PCD. A count.",off:1}};
 const REL={su:["df"],suCut:["su","df"],df:["su"],approved:["df"],rest:[],approvedNotReleased:["approved","released"],budgeted:["approved"],nonBudgeted:["budgeted"],remaining:["df","approved"],released:["approved"],releasedEarly:["released"],unpaid:["released","paid"],paid:["released"]};
 const fig=(i,sm=1)=>i.f?i.f:i.count?String(i.v):m1(i.v).slice(0,-1)+(sm?"<small>M</small>":"M");
 const act=i=>i.go||"View projects", open=()=>openList(I[show].of||show);
 // rings from outside in follow the money: requested, recommended, approved, released, paid
 const ANR=D.approvedNotReleased>0?D.approved-D.approvedNotReleased:D.approved;
 const SEG=[
  {k:"su",r:0,a:0,b:D.su,c:"gold"},
  {k:"df",r:1,a:0,b:D.df,c:"blue"},{k:"suCut",r:1,a:D.df,b:D.df+D.suCut,c:"muted",h:1,t:["not recommended","not rec."]},
  {k:"budgeted",p:"approved",r:2,a:0,b:D.budgeted,c:"teal"},{k:"nonBudgeted",p:"approved",r:2,a:D.budgeted,b:D.approved,c:"teal",up:1},{k:"remaining",r:2,a:D.approved,b:D.approved+D.remaining,c:"amber",h:1,t:["awaiting approval","awaiting"]},
  {k:"approvedNotReleased",r:2,a:ANR,b:D.approved,c:"amber",rail:1},
  {k:"released",r:3,a:0,b:D.releasedOnApproved,c:"cyan"},{k:"releasedEarly",p:"released",r:3,a:D.releasedOnApproved,b:D.released,c:"cyan",h:1},
  {k:"paid",r:4,a:0,b:D.paid,c:"violet"},{k:"unpaid",r:4,a:D.paid,b:D.paid+D.unpaid,c:"amber",h:1,t:["not yet paid","unpaid"]}];
 SEG.forEach(s=>{s.o=1;s.l=0});
 const RINGMAX=[0,1,2,3,4].map(r=>Math.max(...SEG.filter(s=>s.r==r).map(s=>s.b))), RNAME=["Requested","Recommended","Approved","Released","Paid"], RCOL=["gold","blue","teal","cyan","violet"];
 const MARKS=["paid","released","approved","df","su"].sort((a,b)=>I[a].v-I[b].v);

 let col={},G,dpr=1,W=0,H=0,phone=false,tab=false,FF="Inter",pal={},cx,cy,el,cvP,cvA,cvI,cA,cM,cN,mdirty=false,handEl,shEl,faceL,faceR,sheen,shWrap,spot,band,aura,cvG,glints=[],mkGlint,halo2,jewel,mid,midIn,say,sayGo,grip,hit,gwires,btns={},subC={},dead=false;
 let sel=null,show="rest",free=null,theta=reduced?deg(D.approved):0,vel=0,target=deg(D.approved),t0=0,entered=!!reduced,dirty=true,light=0,lightT=0,rest=0,tick=false,meas={a:0,b:0,o:0},raf=0,vis=true,last=0,backT=0,clearT=0,drag=null,swT=0,near=false,sx=0,sy=0,tx=0,ty=0;

 const px=document.createElement("canvas");px.width=px.height=1;const pg=px.getContext("2d",{willReadFrequently:true});
 const colors=()=>{const cs=getComputedStyle(root),pr=document.createElement("i");pr.style.display="none";root.append(pr);
  for(const k of["gold","blue","teal","cyan","violet","amber","ink","soft","muted","page","surface"]){pr.style.color=`var(--${k})`;pg.clearRect(0,0,1,1);pg.fillStyle="#888";pg.fillStyle=getComputedStyle(pr).color;pg.fillRect(0,0,1,1);col[k]=[...pg.getImageData(0,0,1,1).data].slice(0,3)}pr.remove();
  FF=cs.getPropertyValue("--sans").trim()||"Inter,system-ui,sans-serif";
  // the metal, enamel ground and glass are mixed from the page's own surface and ink, so the dial belongs to any theme
  const S=col.surface,N=col.ink,L=mix(S,col.page,.6);pal=mode=="light"
   ?{m0:mix(L,N,.44),m1:mix(L,W3,.96),s0:mix(L,N,.07),s1:mix(L,W3,.75),d0:mix(L,N,.11),d1:mix(L,W3,.6),well:css(mix(L,N,.62),.2),g:[mix(L,W3,.98),mix(L,W3,.75),mix(L,N,.03)],cut:mix(L,N,.1),sh:css(mix(N,K3,.2),.36),edge:mix(L,N,.2),tk:mix(N,L,.06),deep:mix(N,K3,.2),sub:mix(N,L,.2),name:mix(L,N,.09)}
   :{m0:vivid(mix(S,N,.12),1.5),m1:mix(N,W3,.35),s0:mix(S,K3,.24),s1:vivid(mix(S,N,.14),2),d0:mix(S,K3,.22),d1:vivid(mix(S,N,.17),2),well:css(mix(S,K3,.74),.58),g:[vivid(mix(S,N,.17),1.9),vivid(mix(S,N,.02),1.2),mix(S,K3,.34)],cut:mix(S,K3,.6),sh:"rgba(0,0,0,.62)",edge:mix(S,K3,.2),tk:mix(N,S,.05),deep:mix(S,K3,.5),sub:mix(N,S,.22),name:mix(S,K3,.42),hi:vivid(mix(S,N,.1),1.75)};pal.lt=mode=="light"};
 const T=k=>k=="muted"?"var(--soft)":k=="soft"?"var(--soft)":`var(--${k}T)`;

 // ---- drawing helpers
 const A=d=>(d-90)*RAD;
 const conic=(c,x,y,f)=>{const g=c.createConicGradient(-Math.PI/2,x,y);for(let i=0;i<=48;i++)g.addColorStop(i/48,f(i*7.5));return g};
 const ring=(c,x,y,r,w,st,a=0,b=360)=>{c.beginPath();c.arc(x,y,Math.max(0,r),A(a),A(b));c.lineWidth=w;c.strokeStyle=st;c.stroke()};
 function curved(c,txt,r,centre,font,fill,align="c",flip=false){c.save();c.font=font;c.fillStyle=fill;c.textAlign="center";c.textBaseline="middle";
  const w=[...txt].map((ch,i)=>c.measureText(txt.slice(0,i+1)).width),tot=w[w.length-1];const span=tot/r/RAD;let st=align=="c"?centre-(flip?-1:1)*span/2:centre-span;
  [...txt].forEach((ch,i)=>{const mid=((i?w[i-1]:0)+w[i])/2,a=st+(flip?-1:1)*mid/r/RAD;c.save();c.rotate(a*RAD);c.translate(0,-r);if(flip)c.rotate(Math.PI);c.fillText(ch,0,.5);c.restore()});c.restore();return span}
 const sizeCv=(cv,s)=>{cv.width=cv.height=Math.round(s*dpr);cv.style.width=cv.style.height=s+"px";const c=cv.getContext("2d");c.setTransform(dpr,0,0,dpr,s/2*dpr,s/2*dpr);return c};
 const steel=(lt,hi=1)=>d=>{const l=.5+.5*Math.cos(2*(d-LIGHT)*RAD),m=.5+.5*lit(d),v=clamp(Math.pow(l,2.2)*.62+m*.42,0,1)*hi;return css(mix(pal.m0,pal.m1,lt?v:v*.86))};
 const satin=(lt)=>d=>{const v=.5+.5*Math.cos(2*(d-LIGHT-12)*RAD);return css(mix(pal.s0,pal.s1,v))};

 function casing(c,R,wide,lt){ // shadow, polished rim, chamfer
  c.save();c.shadowColor=pal.sh;c.shadowBlur=wide*5.5*dpr;c.shadowOffsetX=wide*1.6*dpr;c.shadowOffsetY=wide*2.6*dpr;c.fillStyle=css(pal.edge);c.beginPath();c.arc(0,0,R-.5,0,TAU);c.fill();c.restore();
  ring(c,0,0,R-wide*.5,wide,conic(c,0,0,steel(lt)));
  if(wide>6){const a=R-wide*.24,b=R-wide*.76,n=Math.round(TAU*R/4.2);ring(c,0,0,(a+b)/2,a-b,css(mix(pal.m0,K3,lt?.06:.25),lt?.5:.6));
   for(let i=0;i<n;i++){const q=i/n*360,h=lit(q),e=.5+.5*Math.cos(2*(q-LIGHT)*RAD);ring(c,0,0,(a+b)/2,a-b,css(mix(pal.m0,pal.m1,clamp(.25+.75*e*e+.2*h,0,1)),lt?.95:.8),q,q+180/n);}
   ring(c,0,0,a,.7,css(K3,lt?.18:.45));ring(c,0,0,b,.7,css(K3,lt?.22:.55))}
  ring(c,0,0,R-.5,1,conic(c,0,0,d=>css(lit(d)>0?W3:K3,Math.abs(lit(d))*(lt?.5:.45))));
  ring(c,0,0,R-wide+.5,1.2,conic(c,0,0,d=>css(lit(d)>0?K3:W3,Math.abs(lit(d))*(lt?.32:.5))));
 }
 function plate(){const lt=mode=="light",S=(G.R+G.pad)*2,c=sizeCv(cvP,S);cvP.style.left=cx-S/2+"px";cvP.style.top=cy-S/2+"px";
  casing(c,G.R,G.rim,lt);
  // scale ring, brushed
  ring(c,0,0,(G.sO+G.sI)/2,G.sO-G.sI,conic(c,0,0,satin(lt)));
  // dial ground, sunburst
  c.beginPath();c.arc(0,0,G.sI,0,TAU);c.fillStyle=conic(c,0,0,d=>{const v=.5+.5*Math.cos(2*(d-LIGHT-20)*RAD),u=.5+.5*Math.cos(5*(d-40)*RAD);return css(mix(pal.d0,pal.d1,v*.8+u*(lt?.2:.15)))});c.fill();
  // fine sunray brushing
  c.save();c.lineWidth=.5;for(let i=0;i<720;i++){const a=i*.5*RAD,n=Math.sin(i*12.9898)*43758.5453,f=n-Math.floor(n);c.strokeStyle=css(col.ink,f*.055);c.beginPath();c.moveTo(Math.cos(a)*G.gl,Math.sin(a)*G.gl);c.lineTo(Math.cos(a)*G.sO,Math.sin(a)*G.sO);c.stroke()}c.restore();
  ring(c,0,0,G.sO-.4,phone?.9:1.3,conic(c,0,0,d=>css(mix(mix(col.gold,K3,lt?.22:.3),W3,Math.pow(Math.max(0,Math.cos(2*(d-LIGHT)*RAD)),3)*.55),.95)));
  // step down from the scale ring to the dial
  ring(c,0,0,G.sI,3,conic(c,0,0,d=>{const l=lit(d);return css(l>0?K3:W3,Math.abs(l)*(lt?.22:.42)+.04)}));
  // ticks
  const tk=pal.tk;
  const maj=nice(FULL/12),mi=maj/20,N=Math.floor(FULL/mi+1e-6);
  for(let i=0;i<=N;i++){const big=i%20==0,md=i%10==0,sm=i%2==0,d=deg(i*mi);if(phone&&!sm||big||d>359.4)continue;const L=(md?7.5:sm?5.5:3.4)*(phone?.66:G.s),a=A(d);c.strokeStyle=css(tk,md?.85:sm?.58:.36);c.lineWidth=md?1.3:.8;c.beginPath();c.moveTo(Math.cos(a)*(G.sO-1.5),Math.sin(a)*(G.sO-1.5));c.lineTo(Math.cos(a)*(G.sO-1.5-L),Math.sin(a)*(G.sO-1.5-L));c.stroke()}
  // applied batons on the hundreds: a bright and a shaded flank
  for(let v=maj;v<FULL-1e-6;v+=maj){const d=deg(v);c.save();c.rotate(d*RAD);const L=(phone?6:10)*Math.min(1,G.s),w=phone?1.3:2,y=-(G.sO-1.5);c.shadowColor=css(K3,lt?.3:.6);c.shadowBlur=2*dpr;c.shadowOffsetY=1*dpr;c.fillStyle=css(lt?mix(col.ink,W3,.12):pal.m1);c.fillRect(-w,y,w*2,L);c.shadowColor="transparent";c.fillStyle=css(lt?K3:K3,lt?.28:.38);c.fillRect(lit(d+90)>0?-w:0,y,w,L);c.restore()}
  const si=(G.R+2)*2;cvI.style.left=cx-si/2+"px";cvI.style.top=cy-si/2+"px";const ci=sizeCv(cvI,si);
  // the crystal: one soft reflection along the upper left
  ci.save();ci.beginPath();ci.arc(0,0,G.sO,0,TAU);ci.clip();ci.beginPath();ci.arc(0,0,G.sO,0,TAU);ci.arc(G.R*.16,G.R*.2,G.sO*1.04,0,TAU,true);const cg=ci.createLinearGradient(-G.R*.8,-G.R*.8,0,0);cg.addColorStop(0,css(W3,lt?.42:.13));cg.addColorStop(1,css(W3,0));ci.fillStyle=cg;ci.fill("evenodd");ci.restore();
  const nf=`600 ${G.nf}px ${FF}`;
  for(let v=maj,i=1;v<FULL;v+=maj,i++){const d=deg(v),fl=d>95&&d<265;if(phone&&i%2||d>360-(phone?14:11))continue;curved(ci,v.toLocaleString("en-US"),G.nr,d,nf,css(tk,.94),"c",fl)}
  // zero mark: a gold wedge at twelve
  c.save();c.fillStyle=css(lt?mix(col.gold,K3,.12):mix(col.gold,W3,.15));c.shadowColor="rgba(0,0,0,.4)";c.shadowBlur=3*dpr;c.shadowOffsetY=1*dpr;c.beginPath();const zw=phone?5:7;c.moveTo(0,-G.sI-1);c.lineTo(-zw,-G.sO+2);c.lineTo(zw,-G.sO+2);c.closePath();c.fill();c.restore();
  c.strokeStyle=lt?"rgba(255,255,255,.7)":"rgba(255,244,214,.7)";c.lineWidth=.8;c.beginPath();c.moveTo(0,-G.sI-1);c.lineTo(-zw,-G.sO+2);c.lineTo(zw,-G.sO+2);c.stroke();
  // recessed tracks
  G.r.forEach((r,i)=>{const gw=G.ws[i]+(phone?1:2);ring(c,0,0,r,gw,pal.well);
   ring(c,0,0,r+gw/2-.6,1.2,conic(c,0,0,d=>css(lit(d)>0?K3:W3,Math.abs(lit(d))*(lt?(lit(d)>0?.2:.75):(lit(d)>0?.55:.13)))));
   ring(c,0,0,r-gw/2+.6,1.2,conic(c,0,0,d=>css(lit(d)>0?W3:K3,Math.abs(lit(d))*(lt?(lit(d)>0?.75:.18):(lit(d)>0?.13:.5)))))});
  // the glass in the middle
  const gg=c.createRadialGradient(-G.gl*.35,-G.gl*.5,0,0,0,G.gl);pal.g.forEach((q,i)=>gg.addColorStop([0,.66,1][i],css(q)));
  c.fillStyle=gg;c.beginPath();c.arc(0,0,G.gl,0,TAU);c.fill();
  // engine-turned border of the glass
  c.save();c.lineWidth=.6;c.strokeStyle=css(col.ink,.13);const n=phone?48:72,r1=G.gl-2,r2=G.gl-(phone?7:13);for(let k=0;k<n;k++)for(const q of[-1,1]){c.beginPath();for(let j=0;j<=8;j++){const u=j/8,a=(k/n*360+q*u*14)*RAD,r=r1+(r2-r1)*Math.sin(u*Math.PI);j?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r)}c.stroke()}c.restore();
  ring(c,0,0,G.gl+G.co/2,G.co,conic(c,0,0,steel(lt)));ring(c,0,0,G.gl,1,lt?"rgba(40,70,104,.35)":"rgba(0,0,0,.6)");
 }
 // ---- the rings of money
 // one piece of a ring, drawn once and kept: at rest, and lifted out of the dial when it is chosen
 function piece(s,up){const S=(G.R+4)*2,cv=document.createElement("canvas"),c=sizeCv(cv,S),lt=mode=="light",a=deg(s.a),b=deg(s.b),R=G.r[s.r],w=G.ws[s.r]+(up?phone?1.6:2.6:0),base=col[s.c];s.g=s.g1=s.g2=s.g3=null;cv._s=S;
    if(up)ring(c,0,0,R,w+(phone?5:8),css(s.c=="muted"?pal.sub:base,lt?.2:.24),a,b);
    if(s.rail){ // approved but not released: an amber edge on the approved ring, along the released ring's side
     const h=w*.4,q=R-w/2+h/2,am=lt?mix(base,K3,.12):base;ring(c,0,0,q,h+1.6,css(lt?pal.deep:pal.cut,lt?.5:.85),a,b);ring(c,0,0,q,h,css(am,.95),a,b);
     c.beginPath();const fs=(phone?3.4:4.6)/R/RAD,sl=h/R/RAD;for(let d=a;d<b-sl;d+=fs){const p=A(d),z=A(d+sl);c.moveTo(Math.cos(p)*(q-h/2),Math.sin(p)*(q-h/2));c.lineTo(Math.cos(z)*(q+h/2),Math.sin(z)*(q+h/2))}c.lineWidth=phone?.9:1.2;c.strokeStyle=css(lt?mix(base,K3,.5):pal.cut,.6);c.stroke();return cv}
    if(s.h){ // waiting: engine-turned glass
     const ink=s.c=="muted"?mix(col.ink,col.surface,.4):lt?mix(base,K3,.22):base;
     ring(c,0,0,R,w,css(ink,lt?.13:.13),a,b);
     c.save();c.beginPath();c.arc(0,0,R+w/2,A(a),A(b));c.arc(0,0,R-w/2,A(b),A(a),true);c.closePath();c.clip();c.beginPath();
     const st=(phone?4.4:5.4)/R/RAD,sl=w*.85/R/RAD;for(let d=a-sl;d<b;d+=st){const p=A(d),q=A(d+sl);c.moveTo(Math.cos(p)*(R-w/2),Math.sin(p)*(R-w/2));c.lineTo(Math.cos(q)*(R+w/2),Math.sin(q)*(R+w/2))}
     c.lineWidth=phone?1:1.25;c.strokeStyle=css(ink,s.c=="muted"?.42:lt?.8:.72);c.stroke();c.restore();
     ring(c,0,0,R+w/2-.5,1,css(ink,s.c=="muted"?.45:.8),a,b);ring(c,0,0,R-w/2+.5,1,css(ink,s.c=="muted"?.45:.8),a,b);
    }else{ // solid: enamel inlay, raised
     c.save();c.translate(up?2.6:1.2,up?4.4:2);ring(c,0,0,R,w,lt?css(pal.deep,.26):"rgba(0,0,0,.5)",a,b);c.restore();
     const bb=s.up?mix(base,W3,.36):mix(base,pal.deep,.1);
     ring(c,0,0,R,w,s.g||(s.g=conic(c,0,0,d=>{const l=lit(d),g=Math.pow(Math.max(0,Math.cos(2*(d-LIGHT)*RAD)),6);return css(mix(mix(bb,l>0?W3:K3,Math.abs(l)*(l>0?.14:.2)),W3,g*.2))})),a,b);
     if(!s.g1){const g=s.g1=c.createRadialGradient(0,0,R-w/2,0,0,R+w/2);for(const[q,cc,o]of[[0,K3,.26],[.22,K3,.07],[.42,W3,0],[.7,W3,.2],[.8,W3,.24],[.93,W3,.06],[1,K3,.08]])g.addColorStop(q,css(cc,o))}
     c.beginPath();const fs=(phone?2.6:3)/R/RAD;for(let d=a+fs/2;d<b;d+=fs){const p=A(d),q=A(d+fs*.9);c.moveTo(Math.cos(p)*(R-w/2),Math.sin(p)*(R-w/2));c.lineTo(Math.cos(q)*(R+w/2),Math.sin(q)*(R+w/2))}c.lineWidth=.8;c.strokeStyle=css(mix(bb,K3,.55),.2);c.stroke();
     ring(c,0,0,R,w,s.g1,a,b);
     ring(c,0,0,R+w/2-.7,1.4,s.g2||(s.g2=conic(c,0,0,d=>{const l=lit(d);return css(l>0?W3:K3,Math.abs(l)*(l>0?.75:.32)+.06)})),a,b);
     ring(c,0,0,R-w/2+.7,1.4,s.g3||(s.g3=conic(c,0,0,d=>{const l=lit(d);return css(l>0?K3:W3,Math.abs(l)*(l>0?.3:.6)+.05)})),a,b);
    }
    if(s.a>0||s.b<FULL){const q=A(b);c.strokeStyle=lt?"rgba(255,255,255,.95)":css(pal.cut,.9);c.lineWidth=1.6;c.beginPath();c.moveTo(Math.cos(q)*(R-w/2),Math.sin(q)*(R-w/2));c.lineTo(Math.cos(q)*(R+w/2),Math.sin(q)*(R+w/2));c.stroke()}
    return cv}
 // money that is waiting: a soft light in the hatched amber stretches that breathes slowly
 function glow(){const c=sizeCv(cvG,(G.R+4)*2),lt=mode=="light";c.clearRect(-G.R-4,-G.R-4,2*G.R+8,2*G.R+8);for(const q of SEG){if(q.c!="amber"||deg(q.b-q.a)<.3)continue;const h=q.rail?G.ws[2]*.4:G.ws[q.r],R=q.rail?G.r[2]-G.ws[2]/2+h/2:G.r[q.r],a=deg(q.a),b=deg(q.b);
   const g=c.createRadialGradient(0,0,R-h/2,0,0,R+h/2),k=lt?mix(col.amber,W3,.25):mix(col.amber,W3,.2);g.addColorStop(0,css(k,.12));g.addColorStop(.5,css(k,q.rail?.8:.42));g.addColorStop(1,css(k,.12));ring(c,0,0,R,h,g,a,b)}cvG.style.opacity=reduced?.4:0}
 function arcs(now){const lt=mode=="light",c=cA,S=(G.R+4)*2;c.clearRect(-S/2,-S/2,S,S);
  const el=entered?9:(now-t0)/1000;
  for(let r=4;r>=0;r--){const lim=entered?1e9:ease((el-.12*(4-r)-.1)/1.15)*RINGMAX[r];
   for(const s of SEG){if(s.r!=r||lim<=s.a||deg(s.b-s.a)<.05)continue;const cut=lim<s.b;if(cut){c.save();c.beginPath();c.moveTo(0,0);c.arc(0,0,G.R,A(0),A(deg(lim)));c.closePath();c.clip()}
    c.globalAlpha=s.o;c.drawImage(s.im||(s.im=piece(s)),-S/2,-S/2,S,S);if(s.l>.02){c.globalAlpha=s.o*Math.min(1,s.l);c.drawImage(s.im2||(s.im2=piece(s,1)),-S/2,-S/2,S,S)}else s.im2=null;if(cut)c.restore()}}
  c.globalAlpha=1;
  // hairlines: every ring's end carried out to the one scale
  const hl=(v,r,kc,o)=>{const q=A(deg(v)),x=Math.cos(q),y=Math.sin(q),cc=css(lt?mix(col[kc],K3,.3):mix(col[kc],W3,.15),o);c.beginPath();c.moveTo(x*(G.r[r]-G.ws[r]/2),y*(G.r[r]-G.ws[r]/2));c.lineTo(x*G.sI,y*G.sI);c.strokeStyle=css(lt?W3:pal.cut,o*.8);c.lineWidth=phone?2.4:3.4;c.stroke();c.strokeStyle=cc;c.lineWidth=phone?1:1.3;c.stroke();
   c.save();c.globalAlpha=Math.min(1,o);c.rotate(deg(v)*RAD);const jr=phone?2.5:3.3*G.s,jc=col[kc],jy=-G.sI+(phone?.6:1.6);c.fillStyle=css(lt?W3:mix(col.ink,W3,.2));c.beginPath();c.arc(0,jy,jr+1.2,0,TAU);c.fill();c.fillStyle=css(lt?mix(jc,K3,.18):jc);c.beginPath();c.arc(0,jy,jr,0,TAU);c.fill();c.save();c.translate(0,jy);c.rotate(-deg(v)*RAD);c.fillStyle="rgba(255,255,255,.75)";c.beginPath();c.arc(-jr*.34,-jr*.38,jr*.32,0,TAU);c.fill();c.restore();c.strokeStyle=cc;c.lineWidth=2;c.beginPath();c.moveTo(0,-G.sO+1);c.lineTo(0,-G.sO+(phone?5:9));c.stroke();c.restore()};
  const ho=entered?1:ease((el-1)/.6);
  for(const[k,r]of[["df",1],["approved",2],["released",3],["paid",4]]){const s=SEG.find(s=>(s.p||s.k)==k);I[k].b>0&&I[k].b<FULL-1e-6&&hl(I[k].b,r,I[k].k,ho*(.25+.75*s.o))}
 }
 // engraved words on a canvas above the travelling light, so they stay crisp: ring names ending at zero, and what each hatched stretch is
 function names(now){const lt=mode=="light",c=cN,S=(G.R+4)*2,el=entered?9:(now-t0)/1000;c.clearRect(-S/2,-S/2,S,S);
  const f=`600 ${G.ef}px ${FF}`,o=entered?1:ease((el-.9)/.6);
   RNAME.forEach((n,i)=>{const so=SEG.find(s=>s.r==i).o;c.globalAlpha=o*(.45+.55*so);const R=G.r[i];c.font=f;const sp=c.measureText(n).width/R/RAD;
    const gold=!i&&deg(RINGMAX[0])>358;if(deg(RINGMAX[i])>360-sp-5&&!gold){c.save();c.globalAlpha=o;ring(c,0,0,R,G.ws[i]-1,css(pal.name),360-sp-4.2,359.6);c.restore();c.globalAlpha=o*(.45+.55*so)}
    const kc=RCOL[i];curved(c,n,R,358.2,f,gold?(so<.6&&!lt?css(mix(col.gold,W3,.35)):css(mix(col.gold,K3,.82))):css(lt?mix(col[kc],K3,.52):mix(col[kc],W3,.3)),"e")});
   // and what each hatched stretch is, on a small plaque cut into it
   const f2=`600 ${phone?12:G.ef}px ${FF}`;for(const q of SEG){if(!q.t)continue;let a=deg(q.a),b=deg(q.b);const R=G.r[q.r];c.font=f;if(b>360-c.measureText(RNAME[q.r]).width/R/RAD-6)b=360-c.measureText(RNAME[q.r]).width/R/RAD-6;c.font=f2;
    const t=q.t.find(t=>c.measureText(t).width/R/RAD+(phone?9:14)<b-a);if(!t)continue;const sp=c.measureText(t).width/R/RAD,m=(a+b)/2,pd=(phone?4:7)/R/RAD,kc=q.c;c.globalAlpha=o*(.35+.65*q.o);c.lineCap="butt";ring(c,0,0,R,G.ws[q.r]-(phone?.6:2),css(pal.name),m-sp/2-pd,m+sp/2+pd);
    curved(c,t,R,m,f2,kc=="muted"?css(lt?mix(col.ink,W3,.1):mix(col.ink,col.surface,.1)):css(lt?mix(col[kc],K3,.52):mix(col[kc],W3,.3)),"c",m>95&&m<265)}
   const nq=SEG.find(q=>q.rail);if(D.approvedNotReleased>0&&deg(nq.b-nq.a)>.8){const R=G.r[3],t=phone?"not released":"not yet released";c.font=f2;const sp=c.measureText(t).width/R/RAD,w=deg(nq.b)-Math.max(deg(nq.a),deg(RINGMAX[3])),m=w>sp+14?deg(nq.b)-w/2:Math.max(deg(nq.b),deg(RINGMAX[3]))+(phone?7:5)+sp/2;if(m+sp/2<360-c.measureText(RNAME[3]).width/R/RAD-8){c.globalAlpha=o*(.35+.65*nq.o);curved(c,t,R,m,f2,css(lt?mix(col.amber,K3,.5):mix(col.amber,W3,.3)),"c",m>95&&m<265)}}
   c.globalAlpha=1}
 // the measure on the common scale, on its own canvas because it follows the hand
 function measure(){const S=(G.R+4)*2,lt=mode=="light";cM.clearRect(-S/2,-S/2,S,S);if(meas.o>.01&&meas.b-meas.a>.05){const cc=col[free!=null?"ink":I[show].k];ring(cM,0,0,G.sI+(phone?1.5:2),phone?3:4,css(lt?mix(cc,K3,.12):mix(cc,W3,.2),meas.o),meas.a,meas.b)}}
 // ---- small dials
 function small(cv,kind,d){const lt=mode=="light",S=d+56,c=sizeCv(cv,S),R=d/2,k=d/100;casing(c,R,3.6*k,lt);
  c.beginPath();c.arc(0,0,R-3.6*k,0,TAU);c.fillStyle=conic(c,0,0,satin(lt));c.fill();const tk=pal.tk;
  if(kind=="carry"){const cf=nice(carryFull/12),cdg=v=>v/carryFull*360;for(let i=0,v=0;v<carryFull-1e-6;i++,v=i*cf/4){const a=A(cdg(v)),big=i%4==0;c.strokeStyle=css(tk,big?.8:.38);c.lineWidth=big?1.1:.7;c.beginPath();const o=R-6*k;c.moveTo(Math.cos(a)*o,Math.sin(a)*o);c.lineTo(Math.cos(a)*(o-(big?6:3.5)*k),Math.sin(a)*(o-(big?6:3.5)*k));c.stroke()}
   const r=R-20*k,w=10*k;ring(c,0,0,r,w+2,pal.well);const b=cdg(D.carry);c.save();c.translate(1,1.6);ring(c,0,0,r,w,"rgba(0,0,0,.3)",0,b);c.restore();
   ring(c,0,0,r,w,conic(c,0,0,d=>css(lt?mix(mix(col.ink,W3,.36),mix(col.ink,W3,.58),.5+.5*lit(d)):mix(mix(col.ink,K3,.3),mix(col.ink,W3,.3),.5+.5*lit(d)))),0,b);ring(c,0,0,r+w/2-.6,1.1,css(W3,.6),0,b);
   c.save();c.rotate(b*RAD);c.fillStyle=css(lt?mix(col.ink,W3,.08):mix(col.ink,W3,.4));c.shadowColor="rgba(0,0,0,.4)";c.shadowBlur=3*dpr;c.shadowOffsetY=1.5*dpr;c.beginPath();c.moveTo(0,-(R-9*k));c.lineTo(-1.9*k,-6*k);c.lineTo(0,9*k);c.lineTo(1.9*k,-6*k);c.closePath();c.fill();c.beginPath();c.arc(0,0,3.6*k,0,TAU);c.fill();c.restore();
  }else{for(let i=0;i<D.projects;i++){const on=i<D.pcd,a=(i+.5)/D.projects*360*RAD-Math.PI/2,o=R-7*k,L=(on?17:10)*k;c.strokeStyle=on?css(lt?mix(col.teal,K3,.3):col.teal):css(tk,lt?.36:.3);c.lineWidth=(on?1.9:1.1)*k;c.beginPath();c.moveTo(Math.cos(a)*o,Math.sin(a)*o);c.lineTo(Math.cos(a)*(o-L),Math.sin(a)*(o-L));c.stroke()}
   const r=R-29*k,g=c.createRadialGradient(-r*.4,-r*.5,0,0,0,r);g.addColorStop(0,css(pal.g[0]));g.addColorStop(1,css(pal.g[2]));c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();ring(c,0,0,r,1.2,conic(c,0,0,steel(lt)))}
 }
 // ---- layout
 // every ring has the same area for the same money: width x radius is constant, so angle and area both tell the truth
 const nameW=t=>{pg.font=`600 ${G.ef}px ${FF}`;return pg.measureText(t).width};
 function pack(ro,ri,gap){let lo=0,hi=ro*ro/2;for(let n=0;n<40;n++){const k=(lo+hi)/2;let o=ro;G.r=[];G.ws=[];for(let i=0;i<5;i++){const w=o-Math.sqrt(Math.max(0,o*o-2*k));G.ws.push(w);G.r.push(o-w/2);o-=w+gap}o+gap>ri?lo=k:hi=k}}
 const btn=(k,cls,html)=>{const i=I[k],b=document.createElement("button");b.type="button";b.className=cls;b.dataset.k=k;b.style.setProperty("--k",i.k=="muted"?"var(--muted)":i.k=="soft"?"var(--soft)":`var(--${i.k})`);b.innerHTML=html;b.setAttribute("aria-label",`${i.n}: ${i.count?i.v:"PKR "+m1(i.v)}. ${(i.c+". "+i.s).replace(/\*/g,"")} ${act(i)}.`);btns[k]=b;return b};
 const NUM={su:1,df:2,approved:3,released:4,paid:5};
 const reading=(k,side,sub)=>{const i=I[k];return btn(k,`${C}-r ${side}${i.ha?" ha":""}`,`<span class="f">${fig(i)}</span><span class="t"><span class="n" style="color:${T(i.k)}">${NUM[k]?`<em>${NUM[k]}</em>`:""}${i.n}${i.ha&&W>=1240?"<s></s>":""}</span>${(sub||i.sub).filter(Boolean).map(s=>`<span>${s}</span>`).join(phone?" · ":"<br>")}</span>`)};
 // the hand: a tapered blade over the rings, a hairline across the scale (so it never covers a number), and a jewelled rider on the bezel
 const handSVG=(L,sh)=>{const x=13,mr=phone?6.6:10,my=G.R-G.hm,w=phone?2.3:3.4,b=G.R-G.gl-G.co+.6,e=G.R-G.sI+(phone?1:2),st=phone?2.4:3,ar=my+mr;if(sh)return`<svg width="26" height="${L}" style="filter:blur(1.6px)"><path d="M${x-w} ${b} L${x-1} ${e} L${x+1} ${e} L${x+w} ${b}Z" fill="#000"/><circle cx="${x}" cy="${my}" r="${mr-.5}" fill="#000"/></svg>`;
  const f=css(pal.lt?mix(col.ink,W3,.2):mix(col.ink,W3,.45)),dk=css(pal.lt?mix(col.ink,K3,.25):mix(col.ink,col.surface,.42));return`<svg width="26" height="${L}"><path class="fl" d="M${x} ${b} L${x-w} ${b} L${x-1} ${e} L${x} ${e-3}Z" fill="${f}"/><path class="fr" d="M${x} ${b} L${x+w} ${b} L${x+1} ${e} L${x} ${e-3}Z" fill="${dk}"/><path d="M${x} ${ar+3}V${e-2}" stroke="${f}" stroke-width="1" opacity=".55"/><path d="M${x-3.2} ${ar-1.4} L${x} ${ar+(phone?3.5:5.5)} L${x+3.2} ${ar-1.4}Z" fill="${f}"/><circle class="hl" cx="${x}" cy="${my}" r="${mr+(phone?3:5)}" style="fill:var(--teal);opacity:.0"/><circle cx="${x}" cy="${my}" r="${mr-st/2}" fill="${css(pal.lt?W3:pal.deep)}" stroke="${f}" stroke-width="${st}"/><circle class="jw" cx="${x}" cy="${my}" r="${mr-st-(phone?.6:1.2)}" style="transition:fill .3s"/><circle cx="${x-mr*.22}" cy="${my-mr*.24}" r="${mr*.17}" fill="#fff" opacity=".75"/><circle cx="${x}" cy="${my}" r="${mr-.3}" fill="none" stroke="${dk}" stroke-width=".7"/></svg>`};

 function build(){W=root.clientWidth;if(!W)return;colors();dpr=Math.min(2,window.devicePixelRatio||1);phone=W<980;tab=phone&&W>=820;btns={};subC={};SEG.forEach(s=>{s.im=s.im2=null;s.o=1;s.l=0});
  el&&el.remove();el=document.createElement("div");el.className=C+(phone?" ph":"")+(tab?" tb":"")+(!phone&&W<1240?" nr":"")+(mode=="light"?" lt":"");el.setAttribute("role","group");el.setAttribute("aria-label","The capital dial, PKR million. "+turnTxt+".");root.append(el);
  el.style.setProperty("--hi",css(pal.hi||W3));
  if(phone){const R=tab?clamp(W*.235,150,212):Math.min(W>=640?196:172,(W-14)/2),q=R/172,sO=R-5*q,sI=sO-18.5*q;G={R,pad:44,rim:5*q,sO,sI,s:.62*q,nf:12,nr:sI+7.6*q,ef:12,co:2.4,hm:R-4.6*q,gl:59*q};pack(sI-2*q,G.gl+G.co+2.6,2.2*q)}
  else{const R=clamp(233+(W-1074)*.26,190,277),s=R/277,sO=R-11*s,sI=sO-29*s;G={R,pad:96,rim:11*s,sO,sI,s,nf:Math.max(12,12.5*s),nr:sI+10.5*s,ef:Math.max(12,12.4*s),co:3.6*s,hm:R-5.5*s,gl:112*s};pack(sI-4*s,G.gl+G.co+4*s,3.6*s)}
  const mk=(t,c,p=el)=>{const e=document.createElement(t);if(c)e.className=c;p.append(e);return e};
  let face=el;
  if(!phone){H=Math.max(540,Math.round(2*G.R+44));el.style.height=H+"px";cx=Math.round(W/2);cy=Math.round(H/2)-4;}
  else{mk("h3").textContent="Where the year's money stands";const p=mk("p",C+"-sub");p.textContent=turnTxt+".";const lf=mk("div",C+"-lf");face=mk("div",C+"-face",lf);face.style.height=2*G.R+14+"px";cy=G.R+5;
   if(tab){cx=G.R+8;el.style.gridTemplateColumns=2*G.R+16+"px minmax(0,1fr)"}else{face.style.margin="3px -14px 0";cx=W/2}}
  const halo=mk("div",C+"-halo");el.prepend(halo);aura=mk("div",C+"-aura");el.prepend(aura);
  cvP=mk("canvas","",face);cvA=mk("canvas","",face);const cvM=mk("canvas","",face),SA=(G.R+4)*2;cA=sizeCv(cvA,SA);cM=sizeCv(cvM,SA);const cvN=mk("canvas","",face);cN=sizeCv(cvN,SA);for(const q of[cvA,cvM,cvN]){q.style.left=cx-SA/2+"px";q.style.top=cy-SA/2+"px"}
  shWrap=mk("div",C+"-sheen",face);shWrap.style.cssText=`left:${cx-G.sO}px;top:${cy-G.sO}px;width:${2*G.sO}px;height:${2*G.sO}px;--sp:${Math.round(G.R*1.25)}px`;sheen=mk("i","",shWrap);band=mk("u","",shWrap);spot=mk("b","",shWrap);cvI=mk("canvas","",face);face.append(cvN);
  cvG=mk("canvas",C+"-glow",face);cvG.style.left=cvA.style.left;cvG.style.top=cvA.style.top;face.insertBefore(cvG,shWrap);
  glints=[];const gl=(p,x,y,R,w)=>{const g=mk("b",C+"-glint",p);g.style.cssText=(x==null?"":`left:${x-R}px;top:${y-R}px;width:${2*R}px;height:${2*R}px;`)+`-webkit-mask:radial-gradient(circle closest-side,transparent calc(100% - ${w+1}px),#000 calc(100% - ${w}px),#000 calc(100% - 1px),transparent 100%);mask:radial-gradient(circle closest-side,transparent calc(100% - ${w+1}px),#000 calc(100% - ${w}px),#000 calc(100% - 1px),transparent 100%)`;glints.push(g);return g};gl(face,cx,cy,G.R,G.rim);gl(face,cx,cy,G.gl+G.co,G.co);mkGlint=gl;
  if(!phone){gwires=document.createElementNS("http://www.w3.org/2000/svg","svg");gwires.setAttribute("class",C+"-wires");gwires.setAttribute("width",W);gwires.setAttribute("height",H);gwires.setAttribute("aria-hidden","true");el.append(gwires)}else gwires=null;
  hit=mk("div",C+"-hit",face);hit.style.cssText=`left:${cx-G.R}px;top:${cy-G.R}px;width:${2*G.R}px;height:${2*G.R}px`;
  shEl=mk("div",C+"-hand",face);handEl=mk("div",C+"-hand",face);for(const h of[shEl,handEl])h.style.cssText=`left:${cx-13}px;top:${cy-G.R}px;width:26px;height:${G.R}px`;
  shEl.style.opacity=mode=="light"?.3:.6;shEl.innerHTML=handSVG(G.R,1);handEl.innerHTML=handSVG(G.R,0);faceL=handEl.querySelector(".fl");faceR=handEl.querySelector(".fr");jewel=handEl.querySelector(".jw");halo2=handEl.querySelector(".hl");
  mid=mk("div",C+"-mid",face);mid.style.cssText=`left:${cx-G.gl}px;top:${cy-G.gl}px;width:${2*G.gl}px;height:${2*G.gl}px`;const gs=G.gl/122;
  el.style.setProperty("--mf",(phone?Math.round(26*G.R/172):Math.round(48*gs))+"px");el.style.setProperty("--mn",(phone?12.5:Math.max(13,15*gs))+"px");el.style.setProperty("--ms",(phone?12:Math.max(12,13.2*gs))+"px");el.style.setProperty("--cw",Math.round(G.gl*1.52)+"px");el.style.setProperty("--mw",Math.round(G.gl*1.54)+"px");
  midIn=mk("div","",mid);
  if(!phone)desktop(mk);else mobile(mk);
  if(phone){const e=el.getBoundingClientRect(),f=face.getBoundingClientRect();el.style.setProperty("--cx",f.left-e.left+cx+"px");el.style.setProperty("--cy",f.top-e.top+cy+"px")}else{el.style.setProperty("--cx",cx+"px");el.style.setProperty("--cy",cy+"px")}
  grip=mk("button",C+"-grip",face);grip.type="button";grip.setAttribute("role","slider");grip.setAttribute("aria-label","Turn the hand of the dial");grip.setAttribute("aria-valuemin","0");grip.setAttribute("aria-valuemax",FULL.toFixed(1));
  plate();glow();setText(true);dirty=true;bindFace();place();if(!entered&&!reduced)intro();frameOnce();
 }

 function desktop(mk){const wide=W>=1300,mids=W>=1120,R=G.R,lg=wide?6:mids?5:4.4,rw=R+(mids?9:7);
  const pad=wide?32:mids?26:18,Lw=cx-rw-4*lg-12-pad,Rw=W-cx-R-24-pad;
  // two columns, read once: what moved on (left, down), and beside it what each step held back (right, down)
  const hd=(t,u,side)=>{const h=mk("h3");h.textContent=t;h.style.cssText=`${side}:${pad}px;top:16px;font-size:${wide?23:mids?20:18}px`;const p=mk("p",C+"-sub");p.textContent=u;p.style.cssText=`${side}:${pad}px;top:${wide?46:mids?42:39}px;${side=="right"?"text-align:right":""}`};
  hd(mids?"Where the year's money stands":"Where the money stands",`PKR million. ${mids?turnTxt:"One turn = "+m1(FULL)}.`,"left");hd("What has not moved on","Hatched on the dial.","right");
  el.style.setProperty("--rn",(wide?15.5:mids?14.5:13.5)+"px");
  const put=(k,side,cls="")=>{const b=reading(k,side);if(cls)b.classList.add(cls);el.append(b);b.style[side=="R"?"right":"left"]=pad+"px";return b};
  const note=(side,items)=>{const n=mk("div",`${C}-a ${side}`);n.style.cssText=`${side=="R"?"right":"left"}:${pad}px;width:${side=="R"?Rw:Lw}px`;items.forEach(q=>{if(q[0]){n.append(btn(q[0],"",q[1]))}else{const s=mk("span","",n);s.innerHTML=q[1]}});return n};
  const L=[["su"],["df"],["approved",[["budgeted",`Budgeted <b>${m1(D.budgeted)}</b> (${D.budgetedN})`],["nonBudgeted",`Non-budgeted <b>${m1(D.nonBudgeted)}</b> (${D.nonBudgetedN})`]]],
   ["released",[[0,`${D.releasedEarly>0?"*":""}${m1(D.releasedOnApproved)} on approved projects`],["releasedEarly",D.releasedEarlyN?`<b>${m1(D.releasedEarly)}</b> on ${many(D.releasedEarlyN,"project")} not yet approved`:"Nothing released before approval"]]],["paid"]].map(([k,n])=>({k,b:put(k,"L"),n:n&&note("L",n)}));
  const Q=["suCut","remaining","approvedNotReleased","unpaid"].map(k=>({k,b:put(k,"R","g")}));
  // figures as large as the room beside the dial allows, in whatever typeface the page brings
  for(const[v,q,w,f0]of[["--rf","L",Lw,wide?56:mids?45:34],["--rg","g",Rw,wide?46:mids?38:30]]){const B=[...el.querySelectorAll(`.${C}-r.${q}`)];let f=f0;do el.style.setProperty(v,f+"px");while(B.some(b=>b.offsetWidth>w+(b.dataset.k=="su"?34:0))&&(f-=1.5)>19)}
  const top=wide?76:mids?70:64;
  {const h=L.map(q=>q.b.offsetHeight+(q.n?q.n.offsetHeight+5:0)+7),gap=Math.max(4,(H-top-22-h.reduce((a,b)=>a+b,0))/(L.length-1));let y=top;L.forEach((q,i)=>{q.y=Math.round(y+q.b.offsetHeight+7);q.b.style.bottom=H-q.y+6+"px";if(q.n)q.n.style.top=q.y+5+"px";y+=h[i]+gap})}
  // kept apart: two small dials of their own
  const cd=wide?96:mids?86:74,cg=wide?16:10,ch=2*cd+cg,ay=H-ch-(wide?52:46);el.style.setProperty("--cd",cd+"px");el.style.setProperty("--cf",(wide?34:mids?29:25)+"px");
  {const h=Q.map(q=>q.b.offsetHeight+7),gap=Math.max(3,(ay-(wide?26:18)-top-h.reduce((a,b)=>a+b,0))/(Q.length-1));let y=top;Q.forEach((q,i)=>{q.y=Math.round(y+h[i]);q.b.style.bottom=H-q.y+6+"px";const l=mk("div",C+"-ln");l.dataset.k=q.k;l.style.cssText=`right:${pad}px;top:${q.y}px;width:${Math.round(Math.min(Rw+Math.max(0,R-Math.sqrt(Math.max(0,R*R-(cy-q.y)**2)))-4,Rw+90))}px;--k:var(--${I[q.k].k})`;y+=h[i]+gap})}
  const ap=mk("div",C+"-apart");ap.textContent="Kept apart, not on the big dial";ap.style.cssText=`right:${pad}px;top:${ay}px;width:${Rw}px`;
  const comp=(k,y,l1,l2)=>{const b=btn(k,`${C}-r ${C}-comp R`,`<i></i><span class="t"><span class="n" style="color:${k=="carry"?"var(--ink)":T(I[k].k)}">${I[k].n}</span><span class="f" style="color:var(--ink)">${fig(I[k])}</span><span>${l1}</span>${l2?`<br><span>${l2}</span>`:""}</span>`);b.style.cssText+=`;right:${pad}px;top:${y}px`;el.append(b);const i=b.querySelector("i"),c=document.createElement("canvas");i.append(c);subC[k]=[c,cd];small(c,k,cd);mkGlint(i,null,0,cd/2,cd*.036)};
  const y0=ay+(wide?38:33);comp("carry",y0-4,`${many(D.carryN,"project")} from prior FY`,mids?"earlier years, separate money":"");comp("pcd",y0+cd+cg-4,mids?`of ${many(D.projects,"project")}`:`of ${many(D.projects,"project")}, a count`,mids?"a count, not money":"");
  // ---- wires: from each reading, round the rim in its own lane, then in along a spoke to its own ring, just before its name. None cross
  const P=(a,r)=>[cx+Math.cos(A(a))*r,cy+Math.sin(A(a))*r],f=n=>n.toFixed(1),at=(y,r)=>360-Math.acos(clamp((cy-y)/r,-1,1))/RAD;
  const maj=nice(FULL/12),nums=[0,360];for(let v=maj;v<FULL;v+=maj)deg(v)<349&&nums.push(deg(v));nums.sort((a,b)=>a-b); // spokes go through the widest gap between the scale's numbers
  const need=20,cap=Math.min(337,...RNAME.map((n,i)=>360-1.8-nameW(n)/G.r[i]/RAD-3.4+need/4*i));let lo=cap-need,hi=cap,best=-99;for(let i=1;i<nums.length;i++){const a=Math.max(296,nums[i-1]+6),b=Math.min(cap,nums[i]-(nums[i]==360?0:6)),w=Math.min(need,b-a)-Math.abs((a+b)/2-324)*.12;if(b>a&&w>best){best=w;hi=b;lo=Math.max(a,b-need)}}
  let s="";L.forEach((q,i)=>{const r=rw+(4-i)*lg,a=hi-(hi-lo)*i/4,y=q.y,c=`var(--${I[q.k].k})`,low=y>cy-12,ta=low?270:Math.min(at(y,r),a-3),dl=a-ta,k1=Math.min(20/r/RAD,dl/2),k2=Math.min(11/r/RAD,dl/3),p2=P(ta+k1,r),cr=P(ta,r),p3=P(a-k2,r),c3=P(a,r),p4=P(a,r-11),en=P(a,G.r[i]),rs=P(a,G.sO),xl=cx-r;
   // rows beside the lower half run straight up beside the dial first; then every wire follows the rim
   const lane=low?`M${pad} ${y}H${f(xl-13)}Q${f(xl)} ${y} ${f(xl)} ${f(y-13)}V${cy}`:`M${pad} ${y}H${f(cr[0]-22)}Q${f(cr[0])} ${y} ${f(p2[0])} ${f(p2[1])}`;
   const R=G.r[i],na=360-1.8-nameW(RNAME[i])/R/RAD-2,e0=P(a,R),e1=P(na,R),tie=i&&deg(RINGMAX[i])<a-1&&na>a+1?`<path class="tie" d="M${f(e0[0])} ${f(e0[1])}A${f(R)} ${f(R)} 0 0 1 ${f(e1[0])} ${f(e1[1])}" stroke="currentColor"/>`:"";
   s+=`<g data-k="${q.k}" style="color:${c}"><path class="u" d="M${f(rs[0])} ${f(rs[1])}L${f(en[0])} ${f(en[1])}" stroke="${css(mode=="light"?W3:pal.cut)}"/><path class="w" pathLength="1" d="${lane}A${r} ${r} 0 0 1 ${f(p3[0])} ${f(p3[1])}Q${f(c3[0])} ${f(c3[1])} ${f(p4[0])} ${f(p4[1])}L${f(en[0])} ${f(en[1])}" stroke="currentColor"/><circle cx="${f(en[0])}" cy="${f(en[1])}" r="${f(Math.max(2.8,3.4*G.s))}" fill="currentColor" style="stroke:${css(mode=="light"?W3:mix(col.ink,W3,.3))};stroke-width:1.4"/>${tie}</g>`});
  gwires.innerHTML=s;
  order(["su","suCut","df","remaining","approved","budgeted","nonBudgeted","approvedNotReleased","released","releasedEarly","unpaid","paid","carry","pcd"]);say=null;
 }
 function order(ks){ks.forEach((k,i)=>{const b=btns[k];if(b&&b.parentNode==el)el.append(b);else if(b&&b.parentNode.parentNode==el)el.append(b.parentNode)})}
 function mobile(mk){const s=mk("div",C+"-say",el.querySelector(`.${C}-lf`));say=mk("p","",s);say.setAttribute("aria-live","polite");sayGo=mk("button","",s);sayGo.type="button";sayGo.onclick=open;
  const g=mk("div",C+"-grid");g.style.setProperty("--cols",W>=640&&!tab?4:2);const cd=tab?66:W<338?41:46;el.style.setProperty("--cd",cd+"px");
  const add=(k,sub,sm)=>{const b=reading(k,"",sub);if(sm)b.classList.add("sm");g.append(b)};
  const hd=(t,u)=>{const h=mk("p",C+"-hd",g);h.innerHTML=`<b>${t}</b> ${u}`};for(let i=W>=640&&!tab?2:1;i--;){hd("Solid","on the dial");hd("Hatched","on the dial")}
  add("su",[many(D.suProposals,"proposal")]);add("suCut",["by DF, "+pc(D.suCut,D.su)+" of SU"]);add("df",[pc(D.df,D.su)+" of SU · "+D.projects+" proj."]);add("remaining",[pc1(D.remaining,D.df)+" of DF"+(W<338?"":", awaiting")]);
  add("approved",[`${D.approvedN} of ${D.projects} · ${pc(D.approved,D.df)} of DF`]);add("approvedNotReleased",[pc(D.approvedNotReleased,D.approved)+" of approved"]);
  add("budgeted",[`· ${D.budgetedN}`],1);add("nonBudgeted",[`· ${D.nonBudgetedN}`],1);
  add("released",[onApp+" of approved"+(D.releasedEarly>0?"*":"")]);add("unpaid",[pc(D.unpaid,D.released)+" of released"]);add("paid",[pc(D.paid,D.released)+" of released"]);add("releasedEarly",[D.releasedEarlyN?W<338?`*on ${many(D.releasedEarlyN,"project")}`:`*on ${D.releasedEarlyN} not yet approved`:"none before approval"]);
  for(const[k,t]of[["suCut","Not recommended"],["approvedNotReleased","Not yet released"],["unpaid","Not yet paid"],["releasedEarly","Released early"]]){const n=btns[k].querySelector(".n");n.textContent=t}for(const q of["budgeted","nonBudgeted"])btns[q].querySelector(".n").insertAdjacentText("afterend"," ");
  for(const[k,l]of[["carry",`${D.carryN} from prior FY`],["pcd",`of ${many(D.projects,"project")}`]]){const b=btn(k,`${C}-r ${C}-comp`,`<i></i><span class="t"><span class="n" style="color:var(--ink)">${I[k].n}</span><span class="f">${fig(I[k])}</span><span>${l}</span></span>`);if(W>=640&&!tab)b.style.gridColumn="span 2";g.append(b);const c=document.createElement("canvas");b.querySelector("i").append(c);subC[k]=[c,cd];small(c,k,cd);mkGlint(b.querySelector("i"),null,0,cd/2,Math.max(2,cd*.036))}
 }
 // ---- the readout
 function html(){if(free!=null){const v=free/360*FULL,lo=[...MARKS].reverse().find(k=>I[k].v<=v),hi=MARKS.find(k=>I[k].v>v),nm=k=>({paid:"payments made",released:"budget released",approved:"approved",df:"DF recommended",su:"SU requested"})[k];
   return{n:"The hand is at",k:"soft",f:m1(v).slice(0,-1)+"<small>M</small>",c:suTop?pc(v,FULL)+" of SU requested":pc(v,FULL)+" of the full turn",s:lo&&hi?`Past ${nm(lo)}, short of ${nm(hi)}.`:hi?`Short of ${nm(hi)}.`:"The full request.",free:1}}
  const i=I[show];return{n:i.n,k:i.k,f:fig(i),c:i.c,s:phone&&i.p||i.s,go:act(i)}}
 const LONG={"Approved, not yet released":"Not yet released","Released, not yet paid":"Not yet paid","Not recommended by DF":"Not recommended","Released before approval":"Before approval"},
  SHORT={"Approved so far":"Approved","Approved, not yet released":"Not released","Released, not yet paid":"Not yet paid","Not recommended by DF":"Not rec.","Released before approval":"Early","SU requested":"Requested","DF recommended":"Recommended","Remaining CAPEX":"Remaining","Payments made":"Paid","Budget released":"Released","PCDs received":"PCDs","The hand is at":"Hand at"};
 let lastTxt="";
 function setText(now){const h=html(),key=JSON.stringify(h);if(key==lastTxt&&!now)return;lastTxt=key;clearTimeout(swT);const short=phone?h.c.replace(" recommended","").replace(" requested","").replace("One full turn of the dial","one full turn").replace(/ projects from prior FY/," projects").replace("what ",""):h.c;
  const put=()=>{const lg=h.n.length>19;midIn.innerHTML=`<span class="n" style="color:${T(h.k)}${lg&&!phone?";font-size:calc(var(--mn)*.92)":""}">${phone?SHORT[h.n]||h.n:lg?LONG[h.n]||h.n:h.n}</span><span class="f">${h.f}</span><span class="c">${short}</span>`+(phone?"":`<span class="s">${h.s}</span>${h.go?`<button type="button" tabindex="-1" class="${C}-go">${h.go}</button>`:""}`);midIn.classList.remove("sw");const b=midIn.querySelector("button");if(b)b.onclick=open};
  jewel.style.fill=h.free?css(col.soft):h.k=="soft"||h.k=="muted"?"var(--soft)":`var(--${h.k})`;if(say){say.textContent=h.s;sayGo.textContent=h.go||"View projects";sayGo.style.visibility=h.go?"visible":"hidden"}
  if(now||reduced||h.free)put();else{midIn.classList.add("sw");swT=setTimeout(put,110)}}
 function aim(k){const i=I[k];if(i.off)return 0;return deg(i.b)} // a waiting amount runs up to the hand
 function select(k,keep){clearTimeout(backT);clearTimeout(clearT);if(!entered&&k)finish();free=null;if(k==sel&&k){return}
  sel=k;el.classList.toggle("sel",!!k);for(const q in btns)btns[q].classList.toggle("on",q==k);el.querySelectorAll(`.${C}-ln`).forEach(l=>l.classList.toggle("on",l.dataset.k==k));
  if(gwires){const w={budgeted:"approved",nonBudgeted:"approved",releasedEarly:"released"}[k]||k;gwires.querySelectorAll("g").forEach(g=>g.classList.toggle("on",g.dataset.k==w));}
  if(k){show=k;target=aim(k);setText()}else if(!keep)backT=setTimeout(()=>{show="rest";target=aim(show);setText();dirty=true;frameOnce()},1700);
  dirty=true;frameOnce()}
 const leave=()=>{clearTimeout(clearT);clearT=setTimeout(()=>select(null),140)};
 const opac=k=>{if(!sel&&free==null)return 1;if(free!=null)return .8;if(I[sel].off)return .2;const s=k;return s.k==sel||s.p==sel?1:REL[sel].some(r=>r==s.k||r==s.p)?.62:.2};

 // ---- the loop: only what changed is redrawn; the light moves on the compositor
 function step(now){const dt=Math.min(.034,(now-last)/1000||.016);last=now;
  if(!entered){const e=(now-t0)/1000;target=ease((e-.2)/1.35)*deg(D.approved);theta=target;vel=0;dirty=true;if(e>1.95)finish()}
  if(reduced){theta=target;vel=0;SEG.forEach(s=>s.o=opac(s))}
  const k=drag?230:62,cc=drag?26:11.5;let mv=Math.abs(target-theta)>.02||Math.abs(vel)>.05;if(mv&&entered){const n=2;for(let i=0;i<n;i++){vel+=((target-theta)*k-vel*cc)*dt/n;theta+=vel*dt/n}if(theta<0){theta=0;vel*=-.25}if(theta>360){theta=360;vel*=-.25}}else{theta=target}
  for(const s of SEG){const lt=sel&&!I[sel].off&&(s.k==sel||s.p==sel)?1:0,e=lt-s.l;if(Math.abs(e)>.03){s.l+=reduced?e:e*Math.min(1,dt*13);dirty=true}else if(e){s.l=lt;dirty=true}const o=opac(s),d=o-s.o;if(Math.abs(d)>.02){s.o+=d*Math.min(1,dt*14);dirty=true}else if(d){s.o=o;dirty=true}}
  const i=I[show],on=free!=null||(sel&&!i.off),ma=free!=null?0:i.off?0:deg(i.a),mb=free!=null?theta:i.off?0:i.a>0||phone?deg(i.b||0):Math.min(Math.max(0,theta),deg(i.b)+2);
  const mo=on?1:0;if(Math.abs(mo-meas.o)>.03){meas.o+=reduced?mo-meas.o:(mo-meas.o)*Math.min(1,dt*9);mdirty=true}else if(meas.o!=mo){meas.o=mo;mdirty=true}if(on){if(Math.abs(meas.a-ma)+Math.abs(meas.b-mb)>.02)mdirty=true;meas.a=ma;meas.b=reduced&&free==null?deg(i.b||0):mb}
  place();if(dirty){arcs(now);names(now);dirty=false;mdirty=true}if(mdirty){measure();mdirty=false}
  if(!reduced){const s=now/1000,q3=Math.min(1,dt*3);light+=(lightT-light)*q3;rest+=((entered&&!sel&&free==null&&!drag?1:0)-rest)*Math.min(1,dt*2.2);
   if((tick=!tick)){ // the slow lights need only every second frame
   sheen.style.transform=`rotate(${(light+(s-t0/1000)*13.5%360).toFixed(2)}deg)`; // light goes once round the metal in 27 s
   glints.forEach((g,i)=>g.style.transform=`rotate(${((i%2?-1:1)*((s-t0/1000)*(i?15:11)+light*.6)+i*70-60).toFixed(2)}deg)`);
   const u=((s-t0/1000+6.2)%9.5)/3.6;band.style.opacity=u<1?Math.sin(u*Math.PI).toFixed(3):0;if(u<=1)band.style.transform=`translateX(${((-60+u*300)*G.sO*.0092).toFixed(1)}px)`; // a reflection crosses the crystal
   band.style.visibility=u<1?"visible":"hidden";aura.style.transform=`translate(${(W*(.5+.42*Math.sin(s*.17+4))).toFixed(1)}px,${(el.offsetHeight*(.45+.4*Math.sin(s*.23+1))).toFixed(1)}px)`;
   }if(entered&&tick)cvG.style.opacity=((.5-.5*Math.cos(s*1.25))*(sel||free!=null?.35:1)).toFixed(3);
   halo2.style.opacity=(rest*(.16+.16*Math.sin(s*1.55))).toFixed(3);
   if(near){const q=Math.min(1,dt*9);sx+=(tx-sx)*q;sy+=(ty-sy)*q;spot.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`}}}
 function place(){const br=reduced?0:rest*.55*Math.sin(last/1000*1.55),a=(theta+br).toFixed(3);handEl.style.transform=`rotate(${a}deg)`;shEl.style.transform=`translate(2.5px,4px) rotate(${a}deg)`;const l=lit(theta-90),r=lit(theta+90);faceL.style.opacity=(.72+.28*l).toFixed(2);faceR.style.opacity=(.72+.28*r).toFixed(2);
  if(grip){const q=A(theta),r=G.hm;grip.style.transform=`translate(${(cx+Math.cos(q)*r-23).toFixed(1)}px,${(cy+Math.sin(q)*r-23).toFixed(1)}px)`;const v=Math.round(theta/360*FULL*10)/10;if(grip._v!=v&&entered){grip._v=v;grip.setAttribute("aria-valuenow",v);grip.setAttribute("aria-valuetext",m1(v))}}}
 function loop(now){raf=0;if(dead)return;step(now);if(vis&&!document.hidden&&!reduced)raf=requestAnimationFrame(loop)}
 function frameOnce(){if(dead)return;if(reduced){step(performance.now());return}if(!raf&&vis&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
 function intro(){t0=performance.now();theta=0;el.querySelectorAll(`.${C}-r,.${C}-a,.${C}-apart,.${C}-ln,h3,.${C}-sub`).forEach((b,i)=>{b.classList.add(C+"-fade");b.style.animationDelay=(.25+i*.055)+"s"});if(gwires)gwires.querySelectorAll("path.w").forEach((q,i)=>{q.style.strokeDasharray="1";q.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:900,delay:520+i*90,easing:"cubic-bezier(.3,.7,.2,1)",fill:"backwards"}).onfinish=()=>q.style.strokeDasharray="";q.previousSibling.animate([{opacity:0},{}],{duration:400,delay:900+i*90,fill:"backwards"});q.nextSibling.animate([{opacity:0},{opacity:1}],{duration:300,delay:480+i*90,fill:"backwards"})});
  for(const c of[cvP,cvI])c.animate([{opacity:0,transform:"scale(.965)"},{opacity:1,transform:"none"}],{duration:700,easing:"cubic-bezier(.2,.8,.2,1)",fill:"backwards"});for(const c of[shEl,handEl])c.animate([{opacity:0},{}],{duration:350,delay:150,fill:"backwards"});mid.animate([{opacity:0},{opacity:1}],{duration:600,delay:250,fill:"backwards"})}
 function finish(){if(entered)return;entered=true;target=aim(show);theta=clamp(theta,0,360);dirty=true;setTimeout(()=>el&&el.querySelectorAll("."+C+"-fade").forEach(b=>{b.classList.remove(C+"-fade");b.style.animationDelay=""}),700)}

 // ---- pointer
 function pick(x,y){const r=Math.hypot(x,y),d=(Math.atan2(x,-y)/RAD+360)%360,v=d/360*FULL;if(r<G.gl+2||r>G.R)return null;if(r>G.sI)return MARKS.find(k=>I[k].v>=v)||"su";let ri=0,b=1e9;G.r.forEach((q,i)=>{const e=Math.abs(q-r);if(e<b){b=e;ri=i}});const s=SEG.find(s=>s.r==ri&&!s.rail&&v>=s.a&&v<=s.b);if(!s)return ri==3&&v<=D.approved&&D.approvedNotReleased>0?"approvedNotReleased":["su","df","approved","released","paid"][ri];return s.k=="budgeted"?"approved":s.k}
 const loc=e=>{const b=hit.getBoundingClientRect();return[e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2]};
 function turn(e){const[x,y]=loc(e);let d=(Math.atan2(x,-y)/RAD+360)%360;const cur=drag.d;if(d-cur>180)d=0;else if(cur-d>180)d=360;else drag.d=d;let sn=null;for(const k of MARKS)if(Math.abs(deg(I[k].b)-d)<(k=="released"||k=="approved"?2:3))sn=k;
  target=sn?deg(I[sn].b):d;if(sn){if(sel!=sn)select(sn)}else{if(sel){sel=null;el.classList.remove("sel");for(const q in btns)btns[q].classList.remove("on");gwires&&gwires.querySelectorAll("g").forEach(g=>g.classList.remove("on"))}clearTimeout(backT);free=d;setText();dirty=true;frameOnce()}}
 function start(e){if(!entered)finish();const[x,y]=loc(e);drag={id:e.pointerId,x,y,d:theta,moved:false,g:e.currentTarget};clearTimeout(backT);clearTimeout(clearT)}
 function drop(){if(!drag)return;const mvd=drag.moved;drag=null;hit.classList.remove("drag");if(mvd){if(free!=null){const near=MARKS.map(k=>[Math.abs(deg(I[k].b)-free),k]).sort((a,b)=>a[0]-b[0])[0];if(near[0]<13){free=null;select(near[1]);backT=setTimeout(()=>select(null),1500)}else backT=setTimeout(()=>{free=null;show="rest";target=aim(show);setText();dirty=true;frameOnce()},3200)}else backT=setTimeout(()=>select(null),1800)}return mvd}
 function bindFace(){
  hit.onpointerdown=e=>{if(e.pointerType=="mouse"&&e.button==0){start(e);hit.setPointerCapture(e.pointerId)}else hit._t=pick(...loc(e))};
  hit.onpointermove=e=>{if(drag){const[x,y]=loc(e);if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)>5){drag.moved=true;drag.d=(Math.atan2(x,-y)/RAD+360)%360;hit.classList.add("drag")}if(drag.moved)turn(e)}else if(e.pointerType=="mouse"){const k=pick(...loc(e));if(k){if(free!=null)free=null;select(k)}else leave()}};
  hit.onpointerup=e=>{if(drag){const k=pick(drag.x,drag.y);if(!drop()&&k)openList(k)}};hit.onpointercancel=()=>drop();hit.onpointerleave=e=>{if(!drag&&e.pointerType=="mouse"&&free==null&&sel)leave()};
  hit.onclick=e=>{if(hit._t){select(hit._t);hit._t=null}};
  grip.onpointerdown=e=>{start(e);drag.moved=true;drag.d=theta;grip.setPointerCapture(e.pointerId);e.preventDefault();grip.focus({preventScroll:true})};grip.onpointermove=e=>{if(drag)turn(e)};grip.onpointerup=grip.onpointercancel=()=>drop();
  grip.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();const c=MARKS.indexOf(show);select(MARKS[clamp((c<0?2:c)+d,0,4)])}else if(e.key=="Enter"){e.preventDefault();open()}};grip.onblur=()=>{if(!drag)leave()};
  let touch=false;
  for(const k in btns){const b=btns[k];b.onpointerenter=e=>{if(e.pointerType=="mouse")select(k)};b.onpointerleave=e=>{if(e.pointerType=="mouse"&&document.activeElement!=b)leave();else if(e.pointerType=="mouse"){b.blur();leave()}};b.onpointerdown=e=>{touch=e.pointerType!="mouse";b._was=sel==k};
   b.onfocus=()=>{if(!touch)select(k)};b.onblur=()=>{if(!touch)leave()};b.onclick=e=>{if(touch&&!b._was){select(k);touch=false;return}touch=false;openList(k)}}
 }
 const onMove=e=>{if(e.pointerType!="mouse"||!shWrap)return;const b=root.getBoundingClientRect(),h=hit.getBoundingClientRect();lightT=((e.clientX-b.left)/b.width-.5)*92+((e.clientY-b.top)/b.height-.5)*26;
  tx=e.clientX-h.left-(G.R-G.sO);ty=e.clientY-h.top-(G.R-G.sO);const n=Math.hypot(tx-G.sO,ty-G.sO)<G.R*1.25;if(n&&!near){sx=tx;sy=ty}near=n;shWrap.classList.toggle("near",n)};
 const onOut=()=>{near=false;lightT=0;shWrap&&shWrap.classList.remove("near")};
 root.addEventListener("pointermove",onMove,{passive:true});root.addEventListener("pointerleave",onOut);
 const onVis=()=>frameOnce();document.addEventListener("visibilitychange",onVis);
 const io=new IntersectionObserver(x=>{vis=x[0].isIntersecting;frameOnce()});io.observe(root);
 let rz=0;const ro=new ResizeObserver(()=>{if(root.clientWidth&&Math.abs(root.clientWidth-W)>1){clearTimeout(rz);rz=setTimeout(()=>{if(!dead){entered=true;sel=null;free=null;show="rest";target=theta=aim(show);build()}},80)}});ro.observe(root);
 build();
 document.fonts&&document.fonts.ready.then(()=>{if(!dead){plate();glow();dirty=true;frameOnce()}});
 return{destroy(){dead=true;cancelAnimationFrame(raf);[backT,clearT,swT,rz].forEach(clearTimeout);io.disconnect();ro.disconnect();root.removeEventListener("pointermove",onMove);root.removeEventListener("pointerleave",onOut);document.removeEventListener("visibilitychange",onVis);el&&el.remove()},
  setMode(m){mode=m;entered=true;sel=null;free=null;show="rest";target=theta=aim(show);build()}};
}};

export default CONCEPTS.dial;
