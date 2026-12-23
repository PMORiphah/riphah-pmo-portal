'use strict';
const el=id=>document.getElementById(id);
function message(msg,ok=false){el('result').className=ok?'good':'error';el('result').textContent=msg;}
async function call(action,data={}){
  const v=await chrome.runtime.sendMessage({action,...data});
  if(v.error)throw Error(v.error);
  el('includeTables').checked=v.prefs.includeTables;el('scope').value=v.prefs.scope;el('interval').value=v.prefs.interval;
  el('url').value=v.prefs.url;el('url').readOnly=!!PINNED_ENDPOINT;
  el('token').value='';el('token').required=!v.linked;
  el('token').placeholder=v.linked?'Leave blank to keep the current key':'Paste your intake link or key';
  el('confirm').checked=false;
}
el('includeTables').onchange=el('scope').onchange=()=>{el('confirm').checked=false;};
el('form').onsubmit=async e=>{
  e.preventDefault();
  try{
    const url=el('url').value.trim();
    const secret=el('token').value.trim()?intakeKey(el('token').value):'';
    el('token').value='';
    message('Checking the key with the PMO Portal…',true);
    await call('configure',{url,key:secret,includeTables:el('includeTables').checked,scope:el('scope').value,interval:Number(el('interval').value)});
    message('Connected. The PMO Portal accepted your key. Now sign in to PS, open the extension and press Sync now.',true);
  }catch(err){message(err.message);}
};
el('forget').onclick=async()=>{try{await call('disconnect'); message('Disconnected. The schedule and local settings are cleared.',true);}catch(e){message(e.message);}};
call('status').catch(e=>message(e.message));
