'use strict';
const el=id=>document.getElementById(id);
let view, pending=false;
const time=at=>new Date(at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const word={busy:'Checking PS',warn:'Needs attention',ready:'Check complete',sent:'Sent to the PMO Portal'};
const setup=()=>chrome.runtime.openOptionsPage();
function draw(v){
  view=v;
  const {last,receipt,prefs,running,automatic,linked}=v;
  const host=linked?'PMO Portal':'';
  el('link').textContent=linked?'Configured':'Setup needed';
  el('link').className=linked?'tag connected':'tag';
  el('scope').value=prefs.scope;
  el('includeTables').checked=prefs.includeTables;
  el('includeTables').disabled=running;
  el('scope').disabled=running;
  el('panel').className='panel '+(last?.state||'');
  el('count').textContent=last?.summary?.count??'—';
  el('pages').textContent=last?.summary?.pages??'—';
  el('issues').textContent=last?.summary?last.summary.invalid+last.summary.rounded:'—';
  el('title').textContent=word[last?.state]||'Ready to check';
  el('message').textContent=last?.message||'Sign in to PS, then run a local check. This opens a temporary report tab.';
  const s=last?.summary;
  el('stamp').textContent=s?[time(last.at),s.date,s.tables?s.tables+' tables':null,s.mode==='cached'?'Cached report':s.mode==='live'?'Live report':null,s.rounded?s.rounded+' rounded':null,s.invalid?s.invalid+' unreadable':null].filter(Boolean).join(' · '):'';
  el('preview').disabled=running;
  el('send').disabled=running;
  el('send').textContent=linked?'Sync now':'Connect PMO';
  el('auto').checked=automatic;
  el('auto').disabled=running&&!automatic;
  el('frequency').textContent=linked?(automatic?'Next check '+(v.next?time(v.next):'soon')+' · ':'Off · Every '+prefs.interval+' min · ')+host:'Connect PMO to schedule uploads.';
  el('footer').textContent=receipt?scopeLabel(receipt.scope)+' · '+receipt.count+' projects '+(receipt.state==='unchanged'?'already there':'received')+' · '+new Date(receipt.at).toLocaleDateString()+' '+time(receipt.at):'No confirmed deliveries yet';
}
async function action(name,extra={}){
  if(pending&&name==='status')return;
  if(name!=='status'){pending=true;el('error').textContent='';}
  try{
    const response=await chrome.runtime.sendMessage({action:name,...extra});
    if(response.error)throw Error(response.error);
    draw(response);
  }catch(e){el('error').textContent=e.message;}
  finally{if(name!=='status')pending=false;}
}
el('settings').onclick=setup;
el('includeTables').onchange=()=>action('tables',{includeTables:el('includeTables').checked});
el('scope').onchange=()=>action('scope',{scope:el('scope').value});
el('send').onclick=()=>view?.linked?action('manual'):setup();
el('preview').onclick=()=>action('preview');
el('auto').onchange=()=>{if(!view?.linked){el('auto').checked=false;setup();}else action(el('auto').checked?'enable':'pause');};
async function refresh(){
  try {const status=await chrome.runtime.sendMessage({action:'status'});if(status.prefs)draw(status);}catch{}
}
chrome.storage.onChanged.addListener(refresh);
action('status');
