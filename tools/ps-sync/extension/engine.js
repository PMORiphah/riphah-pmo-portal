'use strict';
importScripts('sites.js');
// PMO Sync. Every 30 minutes, while Chrome is open, it reads the PS Dashboard and E-PDD in your own sign-in and sends what it read to
// the PMO Portal. It only opens pages; nothing is changed in PS or E-PDD. The PMO Portal makes sense of the pages (Supabase functions
// ps-intake and epdd-intake), so a change in PS or E-PDD is followed there and this extension can stay as it is.
//
// The address of the PMO Portal is fixed (sites.js) and the key comes with this copy (portal.json in its folder), so there is nothing to link:
// whoever is signed in to PS and E-PDD in this Chrome is all it needs. Another key can be pasted in the settings.
//
// In chrome.storage.local: key (lets data into the PMO Portal, nothing else), own (the key that came with this copy), paused, askFresh, rules
// (minutes and list pages, from the portal), ps / epdd / pmo (what the window shows), told (when "please sign in" was last said, per site).
const BUILD='2.1.0', NEXT='read', AGAIN='again', EVERY=30, FRESH=120, MINUTE=60_000;
const local=chrome.storage.local, version=chrome.runtime.getManifest().version;
let stop=new AbortController();                                                       // another key ends everything that carries the old signal
const reading=new Map();                                                              // site → the signal of the reading that is on its way
void local.setAccessLevel?.({accessLevel:'TRUSTED_CONTEXTS'});       // web pages and scripts in them never see the key

/** What went wrong, for the window: which link (ps, epdd, pmo), its state (signin, key, error) and one plain sentence. */
class Trouble extends Error{constructor(site,state,message){super(message);Object.assign(this,{site,state});}}
const seen=new Map();                                                                 // site → what stood in the way last time, for the portal (tellHow)
const signIn=site=>new Trouble(site,'signin',site==='epdd'?'Sign in to E-PDD with the PMO account.':'Sign in to the PS Dashboard.');
const changed=()=>chrome.storage.session.set({tick:crypto.randomUUID()});       // the open window listens for this
async function note(site,patch){
  const s=await local.get(['key',site]); if(!s.key)return;
  await local.set({[site]:{...s[site],...patch}});
}

/** The key that came with this copy. A newer copy may bring another one: then that one counts. */
async function bring(){
  const s=await local.get(['key','own']); let own=''; try{own=String((await (await fetch(chrome.runtime.getURL('portal.json'))).json()).key??'').trim();}catch{ /* a copy without one */ }
  if(own.length>=16&&(own!==s.own||!s.key)){await local.remove(['pmo','off']);await local.set({key:own,own});}
}

// ── Opening a page, sending to the portal ──
// run = one reading: its key, its stop signal off (after another key was given nothing of it goes on), and down (the portal failed in it).
async function visit({off},site,where,{json=false,wait=120_000,thenElsewhere=false}={}){
  let r;
  try{
    r=await fetch(addressOf(site,where),{method:'GET',credentials:'include',redirect:'manual',cache:'no-store',signal:AbortSignal.any([off,AbortSignal.timeout(wait)]),
      headers:json?{Accept:'application/json','X-Requested-With':'XMLHttpRequest'}:{Accept:'text/html,*/*'}});
  }catch(e){
    if(off.aborted)throw e;
    throw new Trouble(site,'error',navigator.onLine?`${NAME[site]} did not answer. It is tried again by itself.`:'This computer is not connected to the internet. It is tried again by itself.');
  }
  if(r.type==='opaqueredirect'){if(thenElsewhere)return r;throw Object.assign(signIn(site),{sent:true});}      // both sites send you to their sign-in page
  if(r.status===401||r.status===419)throw signIn(site);
  if(r.status===403)throw Object.assign(new Trouble(site,'signin',site==='epdd'?'This E-PDD account does not see the PMO\'s lists. Sign in with the PMO account.':'This account does not see the PS report. Sign in with the one that does.'),{status:403});
  if(!r.ok)throw Object.assign(new Trouble(site,'error',`${NAME[site]} has a fault at the moment (${r.status}). It is tried again by itself.`),{status:r.status});
  return r;
}
async function send(run,to,body,about,type='application/json'){
  const {key,off}=run, no=(state,why)=>{run.down=true;throw new Trouble('pmo',state,why);}; let r;
  try{
    r=await fetch(PORTAL+to,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.any([off,AbortSignal.timeout(140_000)]),
      headers:{'content-type':type,'x-ps-key':key},body:body instanceof Blob?body:JSON.stringify({...body,extension:version})});
  }catch(e){if(off.aborted)throw e;no('error','The PMO Portal did not answer. It is tried again by itself.');}
  const a=await r.json().catch(()=>null);
  if(r.status===401)no('key','The PMO Portal does not know this key any more. Paste the new one in Settings.');
  if(r.status>=500||!a)no('error','The PMO Portal could not take the data. It is tried again by itself.');
  if(!run.down)await note('pmo',{state:'ok',message:'',at:Date.now()});                 // what one site brought in does not hide that the other's was lost
  if(!r.ok&&!a.unread)throw new Trouble(about,'error',a.error||'The PMO Portal refused what was read.');
  return a;
}

// ── PS Dashboard ──
async function psReport(run){
  const html=await (await visit(run,'ps',HOME.ps)).text();
  if(!html.includes('psDetailTable')){seen.set('ps',outlineOf(html));if(isSignIn(html))throw signIn('ps');}
  const post=page=>send(run,'ps-intake',{schema_version:'ps-page.v2',html:bare(page)},'ps');
  let a=await post(html);
  if(a.unread){const page=await asChromeShowsIt().catch(()=>''); if(page)a=await post(page);}      // should PS one day fill its table by script
  if(a.unread)throw new Trouble('ps','error',a.error);
  await local.set({rules:{...(await local.get('rules')).rules,every:a.every||EVERY}});
  return a;
}
async function asChromeShowsIt(){
  const {id}=await chrome.tabs.create({url:HOME.ps,active:false});
  try{
    for(let i=0;i<120;i++){
      await new Promise(r=>setTimeout(r,500));
      const tab=await chrome.tabs.get(id); if(tab.status!=='complete'||!tab.url)continue;
      if(!tab.url.startsWith(HOME.ps))throw signIn('ps');
      const [{result}]=await chrome.scripting.executeScript({target:{tabId:id},func:()=>document.querySelectorAll('#psDetailTable tr').length>1?document.documentElement.outerHTML:''});
      if(result)return result;
    }
    return '';
  }finally{await chrome.tabs.remove(id).catch(()=>{});}
}
async function readPs(run){
  const {askFresh}=await local.get('askFresh'); let a=await psReport(run),moved=a.changed||0;
  if(a.mode==='live')await local.set({live:Date.now()});
  // PS keeps its report for a while and then says "Cached · Clear". When that copy may be old, press its Clear link, as you would. The portal
  // answers fresh: 0 when any Chrome with PMO Sync had PS load it anew a short while ago.
  const fresh=a.fresh??FRESH, {live=0}=await local.get('live');
  if(a.mode==='cached'&&askFresh!==false&&fresh>0&&Date.now()-live>fresh*MINUTE){
    await local.set({live:Date.now()});                                               // at most once in that time, also if it fails
    try{await visit(run,'ps',PS_FRESH,{thenElsewhere:true}); a=await psReport(run); moved+=a.changed||0;}catch(e){if(run.off.aborted)throw e;console.warn('PS did not load its report anew:',e.message);}
  }
  await note('ps',{state:'ok',message:'',at:Date.now(),count:a.count,changed:moved,date:a.date??null});
}

// ── E-PDD ──
async function readEpdd(run){
  const pages={...LISTS,...(await local.get('rules')).rules?.lists}, met={};
  const list=async name=>{
    let r; try{r=await visit(run,'epdd',pages[name]+'?draw=1&start=0&length=1000',{json:true});}
    catch(e){if(run.off.aborted||!(e.sent||e.status===403||e.status===404))throw e;met[name]=e.sent?'sent elsewhere':e.status;return null;}      // not shown to this account
    const text=await r.text().catch(()=>''); let j=null; try{j=JSON.parse(text);}catch{ /* see below */ }
    if(!j){met[name]=outlineOf(text);if(isSignIn(text))throw signIn('epdd');}
    // When E-PDD is in trouble it answers with a page of its own, half an answer, or an empty list and an error beside it. That is not "no PDDs".
    if(!j||j.error)throw new Trouble('epdd','error','E-PDD did not give its list. It is tried again by itself.');
    if(!Array.isArray(j.data))throw new Trouble('epdd','error','E-PDD answered in a new way. Please tell the person who looks after the PMO Portal.');
    if(Number(j.recordsFiltered)>j.data.length)throw new Trouble('epdd','error',`E-PDD gave only ${j.data.length} of ${j.recordsFiltered} PDDs. It is tried again by itself.`);
    return j.data.map(cleanPdd);
  };
  seen.set('epdd',met);
  const [manage,status]=await Promise.all([list('manage'),list('status')]);
  if(!manage&&!status){                                                                // signed out, or an account that is not given them?
    if(!await lookAround(run,met))throw signIn('epdd');
    throw Object.assign(new Trouble('epdd','signin','You are signed in to E-PDD, but it does not show this account the PDD lists. Sign in with the PMO account.'),{shut:true});
  }
  let a; try{a=await send(run,'epdd-intake',{schema_version:'epdd-lists.v1',manage,status,counts:{manage:manage?.length??null,status:status?.length??null}},'epdd');}
  catch(e){if(e.site==='epdd')await lookAround(run,met);throw e;}                      // the portal could not take these lists: what else does E-PDD offer?
  if((await local.get('looked')).looked!==version&&await lookAround(run,met))await local.set({looked:version});      // once with every version
  await note('epdd',{state:'ok',message:'',at:Date.now(),count:a.count,waiting:a.waiting,fresh:a.fresh});
  await changed();
  await bringPages(run,a.want||[],a.run);
}
/** Opens E-PDD's own page of the list, as you would: is somebody signed in, and which pages does its menu name? Kept are names only, for the portal. */
async function lookAround(run,met){
  let r,html=''; try{r=await fetch(addressOf('epdd',LISTS.manage),{credentials:'include',cache:'no-store',signal:AbortSignal.any([run.off,AbortSignal.timeout(60_000)])});html=await r.text();}catch(e){if(run.off.aborted)throw e; /* on its way to Google's sign-in */ }
  const at=r&&new URL(r.url), inside=/(?:href|action)\s*=\s*["'][^"']*log-?out/i.test(html);                 // only who is in can sign out
  if(!at||at.origin!==SITE.epdd||!inside&&(isSignIn(html)||!signedInAt(r.url)))return false;
  met.home={at:at.pathname,...outlineOf(html)}; return true;
}
/** The pages the portal still misses (approval history, the PDD as printed, a file it could not get by itself). What fails is asked for again next time. */
async function bringPages(run,want,no){
  const LIMIT=48*1024*1024; let pages=[],away=null,silent=0;                           // away: the page before this one, when E-PDD sent us elsewhere
  const hand=async()=>{if(pages.length){const p=pages;pages=[];await send(run,'epdd-intake',{schema_version:'epdd-pages.v1',run:no,pages:p},'epdd');}};
  for(const {kind,id,of,url} of want){
    try{
      const r=await visit(run,'epdd',url,{wait:kind==='file'?120_000:60_000}), type=r.headers.get('content-type')||'';
      if(away){pages.push({...away,failed:'E-PDD sent us to another page'});away=null;}      // it was that page only: you are still signed in
      if(kind==='file'){
        const file=/html/i.test(type)?null:Number(r.headers.get('content-length'))>LIMIT?{size:Infinity}:await r.blob();
        if(!file||file.size>LIMIT){void r.body?.cancel().catch(()=>{});pages.push({kind,id,failed:file?'The file is over 48 MB':'E-PDD returned a web page, not the file'});}
        else await send(run,`epdd-intake?file=${Number(id)}&run=${Number(no)}`,file,'epdd',type||'application/octet-stream');
      }else{
        const html=await r.text(), asked=kind==='view'?/su_head_name|Approval History/i:/PROJECT DESCRIPTION DOCUMENT/i;
        pages.push(asked.test(html)?{kind,id,of,html:kind==='view'?approvalPart(html):bare(html,true)}:{kind,id,failed:'E-PDD showed another page'});
      }
      silent=0;
    }catch(e){
      if(run.off.aborted)throw e;
      if(e.site==='pmo'||away&&e.state==='signin'&&!e.status)break;                      // twice in a row: E-PDD has signed you out
      if(e.status)pages.push({kind,id,failed:`E-PDD answered ${e.status}`});
      else if(e.state==='signin')away={kind,id};
      else{
        if(kind==='file')pages.push({kind,id,failed:e instanceof Trouble?e.message:'E-PDD did not send the whole file'});      // counted: a file that nobody can bring is given up one day
        if(++silent>2)break;                                                          // three in a row: E-PDD does not answer any more
      }
    }
    if(pages.length>=8)await hand();
  }
  await hand();
}

// ── One reading ──
const READ={ps:readPs,epdd:readEpdd};
async function read(sites,{byHand=false,lastTry=false}={}){
  const off=stop.signal, todo=sites.filter(s=>!reading.has(s)); if(!todo.length)return;
  todo.forEach(s=>reading.set(s,off));                                                // before anything is waited for: never twice at once
  const over=s=>{if(reading.get(s)===off)reading.delete(s);}, {key,paused}=await local.get(['key','paused']), failed=new Set();
  if(!key||off.aborted||paused&&!byHand){todo.forEach(over);return changed();}
  const run={key,off,down:false};
  const awake=setInterval(()=>void chrome.runtime.getPlatformInfo(),20_000);           // Chrome puts a silent worker to sleep after 30 seconds
  try{
    if(todo.length>1)await plan();                                                    // the next one is counted from now
    await changed();
    await Promise.all(todo.map(async site=>{
      try{await note(site,{tried:Date.now()}); await READ[site](run);}
      catch(e){
        if(off.aborted)return;
        if(!(e instanceof Trouble))console.error(site,e);
        const t=e instanceof Trouble?e:new Trouble(site,'error','This reading did not work. It is tried again by itself.');
        await note(t.site,{state:t.state,message:t.message,shut:!!t.shut}); if(t.state==='error')failed.add(site);
      }
      finally{over(site);await face();await changed();}
    }));
    // Often it is only the internet coming back after the computer slept: once more in three minutes, then at the usual time.
    if(failed.size&&!lastTry&&!off.aborted){await local.set({again:[...failed]});await chrome.alarms.create(AGAIN,{delayInMinutes:3});}
    await askToSignIn(); await tellHow(run);
  }finally{clearInterval(awake);}
}
/** Tells the portal how it went: the state of both sites and, when something stood in the way, what kind of page that was. So a fault can be found, and
 *  often repaired, without anybody looking at this computer. It answers where the lists are, should E-PDD have moved them. */
async function tellHow({key,off,down}){
  if(down||off.aborted)return;
  const s=await local.get(['ps','epdd']), of=x=>s[x]&&{state:s[x].state,message:s[x].message,at:s[x].at??null,tried:s[x].tried??null,count:s[x].count??null};
  try{
    const r=await fetch(PORTAL+'epdd-intake',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.any([off,AbortSignal.timeout(30_000)]),headers:{'content-type':'application/json','x-ps-key':key},
      body:JSON.stringify({schema_version:'pmo-sync.v1',extension:version,sites:{ps:of('ps'),epdd:of('epdd')},seen:Object.fromEntries([...seen].filter(([,v])=>Object.keys(v).length))})}), a=r.ok?await r.json():null; seen.clear();
    if(!a)return;
    const {rules}=await local.get('rules'), lists=Object.fromEntries(Object.entries(a.lists||{}).filter(([k,v])=>k in LISTS&&typeof v==='string'&&LIST_PAGE.test(v)&&!DOES.test(v)));
    await local.set({rules:{...rules,lists}});
  }catch{ /* the next reading tells it */ }
}

// ── When ──
const plan=async()=>{const {rules}=await local.get('rules'),every=rules?.every||EVERY;await chrome.alarms.create(NEXT,{delayInMinutes:every,periodInMinutes:every});};
const dueAfter=async()=>((await local.get('rules')).rules?.every||EVERY)*MINUTE;
/** The clock runs, and what is overdue is read now. */
async function begin(){
  const s=await local.get(null); await face(s); if(!s.key||s.paused)return;
  if(!await chrome.alarms.get(NEXT))await plan();
  const late=['ps','epdd'].filter(x=>Date.now()-(s[x]?.tried||0)>(s.rules?.every||EVERY)*MINUTE);
  if(late.length)await read(late);
}
chrome.alarms.onAlarm.addListener(async a=>{
  if(a.name===NEXT)await read(['ps','epdd']);
  if(a.name===AGAIN)await read((await local.get('again')).again||[],{lastTry:true});
});
chrome.runtime.onStartup.addListener(()=>{});                                          // the start of Chrome also starts this worker:
// Chrome puts it to sleep between two readings and wakes it for the next one, or when you open any page. Each time it looks after its clock.
void(async()=>{
  // After new files were put into the folder, Chrome can go on running this file as it was before. Then the extension loads itself anew, once.
  if(version!==BUILD&&(await local.get('renewed')).renewed!==version){await local.set({renewed:version});return chrome.runtime.reload();}
  await local.remove(['prefs','automatic','receipt']); await chrome.alarms.clear('ps-periodic');      // of version 1
  await bring(); await begin();
})();
chrome.runtime.onInstalled.addListener(async({reason})=>{
  // A PMO Portal that is open already does not have portal.js yet. Not waited for: Chrome may have put that tab to sleep.
  for(const t of await chrome.tabs.query({url:HOME.pmo+'*'}).catch(()=>[]))void chrome.scripting.executeScript({target:{tabId:t.id},files:['portal.js']}).catch(()=>{});
  await bring(); void begin();
  // Once, so that you see it at work.
  if((reason==='install'||reason==='update')&&!(await local.get('shown')).shown){await local.set({shown:version});await chrome.runtime.openOptionsPage().catch(()=>{});}
});
// The moment you have signed in to PS or E-PDD is the moment to read it.
const soon=new Set();
chrome.tabs.onUpdated.addListener(async(id,change,tab)=>{
  const site=change.status==='complete'&&signedInAt(tab.url); if(!site||reading.has(site)||soon.has(site))return;
  soon.add(site);
  try{
    const s=(await local.get(site))[site]||{}, ago=Date.now()-(s.tried||0);
    if(s.state==='ok'?ago<await dueAfter():s.state==='error'&&ago<MINUTE)return;
    if(ago<4000)await new Promise(r=>setTimeout(r,4000-ago));                          // it was tried a moment ago, before you were in
  }finally{soon.delete(site);}
  await read([site]);
});

// ── What you see without opening the window ──
async function face(s){
  s??=await local.get(null);
  const needsYou=!!s.key&&(s.pmo?.state==='key'||['ps','epdd'].some(x=>s[x]?.state==='signin')), fault=!!s.key&&['ps','epdd','pmo'].some(x=>s[x]?.state==='error');
  await chrome.action.setBadgeBackgroundColor({color:'#E8833A'}); await chrome.action.setBadgeText({text:needsYou||fault?'!':''});
  await chrome.action.setTitle({title:'PMO Sync'+(needsYou?': please sign in':fault?': something did not work':s.paused?': paused':'')});
}
/** One quiet message when a site you have used before has signed you out: once a day, and again when it had been read since; never twice in an hour. */
async function askToSignIn(){
  const s=await local.get(null),now=Date.now(),day=t=>new Date(t).toDateString(),told={...s.told};
  if(!s.key||s.paused)return;
  const may=x=>!told[x]||day(told[x])!==day(now)||s[x].at>told[x]&&now-told[x]>60*MINUTE;
  const out=['ps','epdd'].filter(x=>s[x]?.state==='signin'&&s[x].at&&may(x));
  out.forEach(x=>told[x]=now); await local.set({told}); if(!out.length)return;
  await chrome.notifications.clear('signin').catch(()=>{});                            // Windows may keep quiet about a second one while the first is still in its list
  await chrome.notifications.create('signin',{type:'basic',iconUrl:'icons/128.png',title:'Sign in to '+out.map(x=>x==='ps'?'the PS Dashboard':'E-PDD').join(' and '),
    message:'Then the PMO Portal is kept up to date by itself. Click here to open '+(out.length>1?'both.':'it.')}).catch(()=>{});
}
chrome.notifications.onClicked.addListener(async()=>{
  await chrome.notifications.clear('signin');
  const s=await local.get(['ps','epdd']); for(const x of ['epdd','ps'])if(s[x]?.state==='signin')await chrome.tabs.create({url:HOME[x]});
});

// ── The window, the settings, and the PMO Portal's own page ──
async function status(){
  const running=[...reading.keys()];                                                  // looked at first: a reading that is over has stored its result
  const s=await local.get(null), next=await chrome.alarms.get(NEXT), none={state:'new',message:'',at:null,count:null};
  return {version,every:s.rules?.every||EVERY,paused:!!s.paused,askFresh:s.askFresh!==false,running,next:s.key&&!s.paused?next?.scheduledTime??null:null,
    ps:{...none,changed:null,date:null,...s.ps},epdd:{...none,waiting:null,fresh:null,...s.epdd},pmo:s.key?{state:'ok',message:'',at:null,...s.pmo}:{state:'key',message:'',at:null},ownKey:!!s.own&&s.own===s.key};
}
/** Another key: the key alone, or the portal's link with the key in it, as in version 1. */
async function save(given){
  let key=String(given??'').trim(), r;
  if(/^https?:/i.test(key)){
    let u; try{u=new URL(key);}catch{throw Error('This is not a whole link. Copy it again.');}
    if(!(u.origin+u.pathname+'/').startsWith(PORTAL))throw Error('This is not the link of the PMO Portal.');
    key=(u.searchParams.get('key')||'').trim(); if(!key)throw Error('There is no key in this link. Copy the whole link, or the key alone.');
  }
  if(!/^[A-Za-z0-9._~+/=-]{16,2048}$/.test(key))throw Error('This is not the whole key. Copy it again, without spaces.');
  try{r=await fetch(PORTAL+'ps-intake',{headers:{'x-ps-key':key},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30_000)});}
  catch{throw Error('The PMO Portal did not answer. Check your internet and try again.');}
  if(r.status===401)throw Error('The PMO Portal does not know this key. Copy it again, without spaces.');
  const a=r.ok&&await r.json().catch(()=>null); if(!a)throw Error('The PMO Portal is not ready. Try again in a minute.');
  stop.abort(); stop=new AbortController(); reading.clear();                          // what is on its way with the old key ends here
  await local.set({key,rules:{...(await local.get('rules')).rules,every:a.every||EVERY},pmo:{state:'ok',message:'',at:null}});
  if(!(await local.get('paused')).paused)await plan();
  void read(['ps','epdd'],{byHand:true});
}
const DO={
  status(){},
  async sync(m){void read(['ps','epdd'].filter(s=>!m.site||s===m.site),{byHand:true});},
  async open(m){if(!Object.hasOwn(HOME,m.site))throw Error('Unknown site.');await chrome.tabs.create({url:HOME[m.site]});},
  async pause(){await local.set({paused:true});await chrome.alarms.clear(NEXT);await chrome.alarms.clear(AGAIN);await face();},
  async resume(){await local.set({paused:false});await plan();void begin();},
  async fresh(m){await local.set({askFresh:!!m.on});},
  save:m=>save(m.key),
};
chrome.runtime.onMessage.addListener((m,from,reply)=>{
  if(from.id!==chrome.runtime.id)return;
  const own=['popup.html','setup.html'].some(p=>from.url?.split(/[?#]/)[0]===chrome.runtime.getURL(p)), portal=from.url?.startsWith(HOME.pmo)&&['status','sync','save'].includes(m?.action);
  if(!(own||portal)||!Object.hasOwn(DO,m?.action))return;
  (async()=>{await DO[m.action](m);return status();})().then(reply,e=>reply({error:e.message}));
  return true;
});
