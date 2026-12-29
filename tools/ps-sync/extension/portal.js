'use strict';
// Runs on the PMO Portal's own pages only. It lets the portal's "Check now" button start a reading here. And should this copy have come without a key, or
// should its key have been changed, it gets one by itself from the portal when a PMO member is signed in there. Nobody has to do anything for that.
(()=>{
  if(globalThis.pmoSync)return; globalThis.pmoSync=true;
  document.documentElement.dataset.pmoSync='';                                                  // the page can see that this browser has PMO Sync
  const LINK='https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/epdd-intake?action=link';
  const ask=m=>new Promise(done=>{try{chrome.runtime.sendMessage(m,a=>done(chrome.runtime.lastError?null:a));}catch{done(null);}});    // null: the extension was just replaced
  const nap=ms=>new Promise(r=>setTimeout(r,ms));
  /** The sign-in the portal keeps in this tab or browser (src/auth.js). It goes to the portal's own server and nowhere else. */
  const signedIn=()=>{for(const box of [sessionStorage,localStorage]){try{const s=JSON.parse(box.getItem('pmo_session'));if(s?.access_token&&s.expires_at*1000>Date.now())return s.access_token;}catch{ /* none */ }}return null;};
  let linking=false;
  async function link(){
    const needed=async()=>(await ask({action:'status'}))?.pmo?.state==='key';
    if(linking)return; linking=true;
    try{
      if(!await needed())return;
      for(let asked=null,busy=20_000;chrome.runtime?.id;await nap(2000)){
        const pass=signedIn(); if(!pass||pass===asked||document.visibilityState!=='visible')continue;
        if(!await needed())return;
        asked=pass;                                                                             // somebody else than the PMO is asked for once per sign-in
        const r=await fetch(LINK,{headers:{Authorization:'Bearer '+pass},credentials:'omit',cache:'no-store'}).catch(()=>null), a=r?.ok?await r.json().catch(()=>null):null;
        if(a?.key){const s=await ask({action:'save',key:a.key});if(!s||s.pmo?.state==='ok')return;}
        if(a?.key||!r||r.status>=500){await nap(busy);busy=Math.min(busy*2,600_000);asked=null;}      // the portal is busy: again in a while
      }
    }finally{linking=false;}
  }
  void link();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void link();});
  addEventListener('message',async e=>{
    if(e.source!==window||e.origin!==location.origin||e.data?.pmoSync!=='ask'||!['status','sync'].includes(e.data.action))return;
    const s=await ask({action:e.data.action,site:e.data.site});
    if(s&&!s.error)postMessage({pmoSync:'answer',id:e.data.id,linked:s.pmo.state!=='key',paused:s.paused,running:s.running,next:s.next,ps:{state:s.ps.state,at:s.ps.at,message:s.ps.message},epdd:{state:s.epdd.state,at:s.epdd.at,message:s.epdd.message},pmo:{state:s.pmo.state,message:s.pmo.message}},location.origin);
  });
})();
