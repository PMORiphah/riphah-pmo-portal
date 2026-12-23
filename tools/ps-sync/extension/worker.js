'use strict';
importScripts('settings.js','intake.js');
// The intake key and the choices stay in this Chrome profile (storage.local), so the schedule survives a restart. The key can
// only add a snapshot to the PMO inbox; it cannot read or change anything.
const session=chrome.storage.session, local=chrome.storage.local;
const ALARM='ps-periodic', SIGN_IN='Please sign in to the PS Dashboard, then try again.';
const amounts=n=>n===1?'1 amount':n+' amounts';
const sleep=n=>new Promise(r=>setTimeout(r,n));
const settings=async()=>({...SETTINGS,...(await local.get('prefs')).prefs,url:PINNED_ENDPOINT});
let running=false, stopped=0, activeRequest=null;

async function status(){
  const prefs=await settings(), {key,automatic,receipt}=await local.get(['key','automatic','receipt']), {last}=await session.get('last'), alarm=await chrome.alarms.get(ALARM);
  return {prefs,linked:!!key,automatic:!!automatic,next:alarm?.scheduledTime,running,receipt,
    last:last?.state==='busy'&&!running?{state:'warn',message:'The last check was interrupted. Run it again.'}:last};
}
async function record(state,message,summary,scope){
  await session.set({last:{state,message,at:Date.now(),summary:summary||null,scope}});
  await chrome.action.setBadgeBackgroundColor({color:state==='warn'?'#a54a16':'#04766b'});
  await chrome.action.setBadgeText({text:{busy:'…',warn:'!',sent:'✓'}[state]||''});
}
async function schedule(on){
  await local.set({automatic:on});
  if(on){const {interval}=await settings();await chrome.alarms.create(ALARM,{periodInMinutes:interval,delayInMinutes:interval});}
  else await chrome.alarms.clear(ALARM);
}
async function configure(m){
  if(running)throw Error('Let the current check finish first.');
  const scope=m.scope,interval=Number(m.interval);
  if(!['26-27','all'].includes(scope)||![30,60,240].includes(interval))throw Error('Check the project report and the interval.');
  const key=intakeKey(m.key||(await local.get('key')).key||'');
  // Ask the PMO Portal now whether the key is right, so a typing mistake shows here and not at the first upload.
  let r; try{r=await fetch(PINNED_ENDPOINT,{headers:{'x-ps-key':key},credentials:'omit',cache:'no-store',redirect:'error'});}catch{throw Error('Could not reach the PMO Portal. Check your internet connection.');}
  if(r.status===401)throw Error('The PMO Portal says this key is wrong. Copy it again, without spaces.');
  if(!r.ok)throw Error('The PMO Portal is not ready ('+r.status+'). Try again in a minute.');
  await local.set({key,prefs:{scope,interval,includeTables:!!m.includeTables}});
  await session.remove('last');
  if((await local.get('automatic')).automatic)await schedule(true);
}

// ── Reading PS ──
async function awaitReport(id,wanted){
  const end=Date.now()+60000;
  while(Date.now()<end){
    let tab; try{tab=await chrome.tabs.get(id);}catch{throw Error('The temporary PS tab was closed. Run it again and leave that tab open.');}
    if(tab.status==='complete'&&tab.url){
      const actual=tab.url.split(/[?#]/)[0];
      if(actual===wanted)return;
      if(actual!==PS_BASE&&actual!=='about:blank')throw Error(SIGN_IN);
    }
    await sleep(300);
  }
  throw Error('PS took too long to open. Check your sign-in and internet.');
}
async function inPage(id,action,scope,includeTables=false){
  let result;
  try{
    await chrome.scripting.executeScript({target:{tabId:id},files:['reader.js']});
    [{result}]=await chrome.scripting.executeScript({target:{tabId:id},func:(a,s,t)=>globalThis.runPsReader(a,s,t),args:[action,scope,includeTables]});
  }catch{throw Error('The PS page could not be read. Sign in to PS again and retry.');}
  if(!result?.ok)throw Error(result?.message||'The PS report could not be read.');
  return result;
}
// The report's own data as PS holds it in the page (its lists of projects), next to what it shows on screen.
function pageData(){
  const out={},bad=/csrf|token|password|secret|session|auth|cookie/i; let room=12_000_000;
  for(const name of Object.getOwnPropertyNames(window)){
    if(bad.test(name)||/^\d+$/.test(name)||['window','self','top','parent','frames','document','localStorage','sessionStorage','chrome','external','performance','navigator','history','location'].includes(name))continue;
    try{
      const v=window[name];
      if(!v||typeof v!=='object'||v===window||v instanceof Node||!(Array.isArray(v)||Object.getPrototypeOf(v)===Object.prototype))continue;
      const s=JSON.stringify(v,(k,x)=>bad.test(k)?undefined:x instanceof Node?undefined:x);
      if(!s||s.length<200||s.length>room)continue;
      room-=s.length; out[name]=JSON.parse(s);
    }catch{ /* not plain data */ }
  }
  return out;
}
async function read(prefs,withPage){
  const {id}=await chrome.tabs.create({url:PS_BASE,active:false});
  const got={report:null,error:null,page:null};
  try{
    await awaitReport(id,PS_BASE);
    try{
      if(prefs.scope!=='all'){await inPage(id,'apply',prefs.scope);await awaitReport(id,PS_FILTERED);}
      got.report=await inPage(id,'read',prefs.scope,prefs.includeTables);
    }catch(e){if(e.message===SIGN_IN)throw e;got.error=e.message;}
    if(withPage||got.error){
      try{
        const {page}=await inPage(id,'page',prefs.scope);
        const [{result}]=await chrome.scripting.executeScript({target:{tabId:id},world:'MAIN',func:pageData});
        got.page={...page,data:result||{}};
      }catch{ /* the table itself is what matters */ }
    }
    return got;
  }finally{
    try{const t=await chrome.tabs.get(id);if(!t.active)await chrome.tabs.remove(id);}catch{ /* already closed */ }
  }
}

// ── Sending to the PMO ──
const digest=async o=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(o))))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function post(payload,key){
  activeRequest=new AbortController();
  const timer=setTimeout(()=>activeRequest?.abort(),90000);
  try{
    let r;
    try{
      r=await fetch(PINNED_ENDPOINT,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:activeRequest.signal,
        headers:{'Content-Type':'application/json','Accept':'application/json','x-ps-key':key},body:JSON.stringify(payload)});
    }catch{throw Error('The PMO Portal did not answer. Check your internet and send again.');}
    let answer; try{answer=await r.json();}catch{ /* handled below */ }
    if(r.status===401)throw Error('The PMO Portal says the key is wrong. Open Settings and paste it again.');
    if(!r.ok)throw Error('The PMO Portal refused the snapshot: '+(answer?.error||r.status));
    return intakeReceipt(answer,payload);
  }finally{clearTimeout(timer);activeRequest=null;}
}
const head=(schema,prefs)=>({schema_version:schema,source:'riphah-ps',extension:chrome.runtime.getManifest().version,fiscal_year:prefs.scope==='all'?null:'20'+prefs.scope,captured_at:new Date().toISOString()});
async function sendReport(prefs,key,data){
  const projects=[...data.projects].sort((a,b)=>a.project_id<b.project_id?-1:a.project_id>b.project_id?1:0);
  const p={...head('ps-table.v2',prefs),report:data.report,currency:'PKR',record_count:projects.length,rounded:data.summary.rounded,unreadable:data.summary.invalid,projects,breakdowns:data.breakdowns};
  p.snapshot_id=await digest([p.schema_version,p.fiscal_year,p.currency,p.projects,p.breakdowns]);
  return post(p,key);
}
async function sendPage(prefs,key,page,error){
  const p={...head('ps-page.v1',prefs),reader_error:error,record_count:1,page};
  p.snapshot_id=await digest([p.schema_version,p.fiscal_year,page.html,page.data]);
  return post(p,key);
}

async function run(send,auto=false){
  if(running)return;
  running=true;
  const start=stopped; let scope,summary;
  try{
    const prefs=await settings(), {key,automatic}=await local.get(['key','automatic']);
    scope=prefs.scope;
    if(auto&&!automatic)return;
    if(send&&!key)throw Error('Connect the PMO Portal in Settings first.');
    await record('busy','Opening PS and reading every page. Leave the PS tab that opens alone.',null,scope);
    const got=await read(prefs,send&&!auto);
    const rep=got.report;
    if(rep)summary={...rep.summary,mode:rep.report.mode,date:rep.report.date_label};
    if(start!==stopped)throw Error('Stopped before anything was sent.');
    if(!send){
      if(!rep)throw Error(got.error);
      await record('ready',summary.rounded?`Every project was read. PS shows ${amounts(summary.rounded)} shortened, which will be marked as rounded. Nothing was sent.`:'Every project was read with full amounts. Nothing was sent.',summary,scope);return;
    }
    let pageSent=false;
    if(got.page){try{await sendPage(prefs,key,got.page,got.error);pageSent=true;}catch(e){if(!rep)throw e;}}
    if(!rep)throw Error('The project table could not be read: '+got.error+(pageSent?' A copy of the page was sent to the PMO so it can be fixed.':''));
    const state=await sendReport(prefs,key,rep);
    await local.set({receipt:{state,count:rep.projects.length,at:Date.now(),scope}});
    await record('sent',(state==='unchanged'?'The PMO Portal already has exactly these figures.':`The PMO Portal received all ${rep.projects.length} projects.`)+(summary.rounded?` PS shows ${amounts(summary.rounded)} shortened, so it is marked as rounded.`:''),summary,scope);
  }catch(e){
    await record('warn',(e.message||'The check failed. Sign in to PS and run it again.')+(auto?' The automatic sync will try again.':''),summary,scope);
  }finally{running=false;}
}

chrome.alarms.onAlarm.addListener(a=>{if(a.name===ALARM)void run(true,true);});
const resume=async()=>{if((await local.get('automatic')).automatic&&!await chrome.alarms.get(ALARM))await schedule(true);await chrome.action.setBadgeText({text:''});};
chrome.runtime.onStartup.addListener(()=>{void resume();});
chrome.runtime.onInstalled.addListener(()=>{void resume();});
// Signing in to PS is the moment its figures are there: with the automatic sync on, send then, at most once per interval.
chrome.tabs.onUpdated.addListener(async(id,change,tab)=>{
  if(change.status!=='complete'||running||tab.url?.split(/[?#]/)[0]!==PS_BASE)return;
  const {automatic,receipt}=await local.get(['automatic','receipt']), {interval}=await settings();
  if(automatic&&Date.now()-(receipt?.at||0)>interval*60000)void run(true,true);
});

async function handle(m){
  switch(m.action){
    case 'status':break;
    case 'configure':await configure(m);break;
    case 'scope':case 'tables':{
      if(running)throw Error('Let the current check finish first.');
      const prefs=await settings();
      if(m.action==='tables')prefs.includeTables=!!m.includeTables;
      else{if(!['all','26-27'].includes(m.scope))throw Error('Unknown report.');prefs.scope=m.scope;}
      await local.set({prefs:{scope:prefs.scope,interval:prefs.interval,includeTables:prefs.includeTables}});await session.remove('last');await chrome.action.setBadgeText({text:''});break;
    }
    case 'disconnect':stopped++;activeRequest?.abort();await chrome.alarms.clear(ALARM);await session.clear();await local.clear();await chrome.action.setBadgeText({text:''});break;
    case 'manual':case 'preview':if(running)throw Error('A check is already running.');await run(m.action==='manual');break;
    case 'enable':if(!(await local.get('key')).key)throw Error('Connect the PMO Portal in Settings first.');await schedule(true);if(!running)await run(true,true);break;
    case 'pause':stopped++;activeRequest?.abort();await schedule(false);break;
    default:throw Error('Unsupported action.');
  }
  return status();
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||!['popup.html','setup.html'].some(p=>sender.url===chrome.runtime.getURL(p)))return;
  handle(m).then(reply,e=>reply({error:e.message}));return true;
});
