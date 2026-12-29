'use strict';
// The real extension in a real Chromium, two invented sites (sites.cjs) and the real functions ps-intake and epdd-intake (backend.ts).
// Host names are mapped to this machine; nothing goes out and nothing real is used.
//   NODE_PATH=<node_modules with playwright> DENO=<deno 2> node tools/ps-sync/tests/run.cjs       SHOTS=<folder> keeps pictures, SLOW=1 adds the 45-second page
const {chromium}=require('playwright'),https=require('https'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict'),{execFileSync,spawn}=require('child_process');
const {answer,pdd}=require('./sites.cjs'), SRC=path.resolve(__dirname,'../extension'), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pmosync-')), EXT=tmp+'/PMO Sync', KEY='test'+'k'.repeat(36);
// The copy under test comes with a key of its own, as pack.mjs makes it; the portal knows only its digest.
const OWN='copy'+'c'.repeat(44), digest=k=>require('crypto').createHash('sha256').update(k).digest('hex');
assert(!fs.existsSync(SRC+'/portal.json'),'no key in the repository'); fs.cpSync(SRC,EXT,{recursive:true}); fs.writeFileSync(EXT+'/portal.json',JSON.stringify({key:OWN}));
const PMO='sample-sign-in-of-the-pmo', nap=n=>new Promise(r=>setTimeout(r,n));
const state={log:[],ps:{in:false,cached:true},epdd:{in:false,waiting:[pdd(90,{waiting:true})],done:Array.from({length:14},(_,i)=>pdd(i+1))}};
const HOSTS=['dashboards.riphah.edu.pk','pmo.riphah.edu.pk','prmxkecomqqngvrmytcj.supabase.co','pmoriphah.github.io'];
let n=0; const step=(name,more='')=>console.log(`${String(++n).padStart(2)}  ${name}${more?'  · '+more:''}`);
(async()=>{
  const port2=await new Promise(r=>{const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p));});});
  const back=spawn(process.env.DENO||'deno',['run','-A','--no-lock','--node-modules-dir=none',path.join(__dirname,'backend.ts'),String(port2)],{env:{...process.env,TEST_KEY:KEY},stdio:['ignore','pipe','inherit']});
  process.on('exit',()=>back.kill()); for(const end of ['SIGTERM','SIGINT'])process.on(end,()=>process.exit(1));     // never leaves its server behind
  await new Promise((ok,no)=>{back.stdout.on('data',d=>/ready/.test(d)&&ok());back.on('exit',c=>no(Error('the functions did not start ('+c+')')));});
  const at='http://127.0.0.1:'+port2, look=async()=>(await fetch(at+'/_look')).json(), set=b=>fetch(at+'/_set',{method:'POST',body:JSON.stringify(b)});
  await set({state:['intake_keys',[{name:'test',sha256:digest(OWN)}]]});
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=test','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
  const sent=[];
  const srv=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(q,res)=>{
    const chunks=[]; q.on('data',c=>chunks.push(c)); q.on('end',async()=>{
      const host=q.headers.host;
      if(host===HOSTS[3]){res.writeHead(200,{'content-type':'text/html'});return res.end('<!doctype html><title>PMO Portal</title><h1>The portal</h1>');}
      if(host===HOSTS[2]){
        const body=Buffer.concat(chunks); if(q.method!=='OPTIONS')sent.push({method:q.method,url:q.url,cookie:q.headers.cookie,key:q.headers['x-ps-key'],text:body.toString('utf8')});
        const r=await fetch(at+q.url,{method:q.method,headers:Object.fromEntries(Object.entries(q.headers).filter(([k])=>!['host','connection','content-length'].includes(k))),body:body.length?body:undefined});
        res.writeHead(r.status,Object.fromEntries([...r.headers].filter(([k])=>!['content-encoding','content-length','transfer-encoding'].includes(k)))); return res.end(Buffer.from(await r.arrayBuffer()));
      }
      const a=answer(state,host,q); if(a.wait)await nap(a.wait); res.writeHead(a.status,a.headers); if(a.cut){res.write(a.body);return setTimeout(()=>res.destroy(),40);} res.end(a.body||'');
    });});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port;
  // The strictest setting a person can choose: third-party cookies blocked. The two sites must be read all the same.
  fs.mkdirSync(tmp+'/profile/Default',{recursive:true}); fs.writeFileSync(tmp+'/profile/Default/Preferences',JSON.stringify({profile:{cookie_controls_mode:1,block_third_party_cookies:true}}));
  const ctx=await chromium.launchPersistentContext(tmp+'/profile',{executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',headless:true,ignoreHTTPSErrors:true,ignoreDefaultArgs:['--disable-extensions'],
    args:['--no-sandbox','--no-proxy-server','--ignore-certificate-errors',`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--host-resolver-rules='+HOSTS.map(h=>`MAP ${h}:443 127.0.0.1:${port}`).join(', ')+', MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']});
  try{
    const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:15000}), root='chrome-extension://'+sw.url().split('/')[2]+'/', bad=[];
    sw.on('console',m=>m.type()==='error'&&bad.push(m.text()));
    // Installed: both sites are read at once, and Settings opens once by itself.
    for(let i=0;i<40&&!ctx.pages().some(x=>x.url()===root+'setup.html');i++)await nap(100);
    assert(ctx.pages().some(x=>x.url()===root+'setup.html'),'Settings opens after installing');
    assert.match(fs.readFileSync(EXT+'/engine.js','utf8'),new RegExp("BUILD='"+JSON.parse(fs.readFileSync(EXT+'/manifest.json','utf8')).version.replaceAll('.','\\.')+"'"),'engine.js carries the version of the manifest');
    const p=await ctx.newPage(); p.on('console',m=>m.type()==='error'&&bad.push(m.text())); await p.goto(root+'setup.html');
    const say=(action,x={})=>p.evaluate(m=>chrome.runtime.sendMessage(m),{action,...x}), badge=()=>p.evaluate(()=>chrome.action.getBadgeText({})), stored=k=>p.evaluate(k=>chrome.storage.local.get(k),k), alarms=()=>p.evaluate(async()=>(await chrome.alarms.getAll()).map(a=>a.name).sort());
    const done=async(ms=30000)=>{for(const end=Date.now()+ms;Date.now()<end;await nap(60)){const s=await say('status');if(!s.running.length)return s;}throw Error('still reading');};
    const sync=async(ms)=>{const s=await say('sync');assert(s.running.length,'it says at once that it reads');return done(ms);}, tell=s=>`PS ${s.ps.state} · E-PDD ${s.epdd.state} · portal ${s.pmo.state}`;
    const tab=async(url,see)=>{const t=await ctx.newPage();if(see)t.on('console',m=>m.type()==='error'&&bad.push(m.text()));await t.goto(url);return t;}, posts=(fn,kind)=>sent.filter(x=>x.method==='POST'&&x.url.startsWith('/functions/v1/'+fn)&&(!kind||x.text.includes(`"schema_version":"${kind}"`)));
    let s=await done(); assert.deepEqual([s.ps.state,s.epdd.state,s.pmo.state,s.paused,s.ownKey],['signin','signin','ok',false,true]); assert(s.next>Date.now()+29*60000); assert.equal(await badge(),'!'); assert.equal(posts('ps-intake').length+posts('epdd-intake','epdd-lists.v1').length,0);
    assert.deepEqual(Object.keys(await sw.evaluate(()=>chrome.notifications.getAll())),[],'no message on the first day'); assert.equal((await stored('key')).key,OWN); step('installed: nothing to link, both sites tried at once; signed out of both',tell(s));
    const other=await tab('https://pmoriphah.github.io/another-page'), cross=()=>other.evaluate(()=>fetch('https://pmo.riphah.edu.pk/favicon.ico',{credentials:'include',mode:'no-cors'}).then(()=>1));
    await ctx.addCookies([{name:'anywhere',value:'1',domain:'pmo.riphah.edu.pk',path:'/',secure:true,sameSite:'None'}]); await cross(); assert(!/anywhere/.test(state.log.filter(x=>x.path==='/favicon.ico').pop().cookie||''),'this Chrome blocks third-party cookies'); await ctx.clearCookies(); await other.close();
    // The small window itself, open from here on. shows({…}) waits until it says what is asked; a text is exact, a pattern may match a part.
    const win=await tab(root+'popup.html',true); await win.setViewportSize({width:400,height:560});
    const like=(x,v)=>x instanceof RegExp?x.test(v):Array.isArray(x)?x.every((y,i)=>like(y,v[i])):x===v;
    const read=()=>win.evaluate(()=>{
      const t=e=>e.textContent.replace(/\u00a0/g,' '), id=x=>document.getElementById(x), root=document.documentElement;
      return {head:t(id('headline')),line:t(id('line')),rows:[...document.querySelectorAll('.row')].map(r=>`${t(r.querySelector('.last'))} [${r.querySelector('.mark button')?.textContent||r.querySelector('.mark').dataset.kind}]`),goes:t(id('goes-text')),
        sync:id('sync').getAttribute('aria-disabled')==='true'?'off':'on',next:t(id('next')),pause:id('pause').hidden?'':t(id('pause')),fits:root.scrollWidth<=400&&root.scrollHeight<=560&&![...document.querySelectorAll('.last')].some(e=>e.scrollWidth>e.clientWidth+1)};
    });
    const shows=async want=>{
      let v; for(let i=0;i<80;i++){v=await read();if(Object.keys(want).every(k=>like(want[k],v[k])))break;await nap(50);}
      for(const k of Object.keys(want))assert(like(want[k],v[k]),`the window: ${k} is ${JSON.stringify(v[k])}, not ${want[k]}`); assert(v.fits,'everything fits the window');
      if(process.env.SHOTS)await win.screenshot({path:`${process.env.SHOTS}/window-${n}.png`});
    };
    const press=(site)=>win.locator(`.row[data-site="${site}"] button`).click();
    await shows({head:'Sign in to PS and E-PDD',line:'It is read and sent by itself the moment you are in.',rows:['Not signed in [Sign in]','Not signed in [Sign in]'],goes:'Goes straight to the PMO Portal',sync:'on',pause:'Pause'}); step('the window: two sites, "Sign in" where it is needed, and where it goes');
    assert.match((await say('save',{key:'short'})).error,/not the whole key/); assert.match((await say('save',{key:'w'.repeat(40)})).error,/does not know this key/); assert.match((await say('save',{key:'https://example.org/functions/v1/ps-intake?key='+KEY})).error,/not the link of the PMO Portal/);
    assert.match((await say('save',{key:'https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/ps-intake'})).error,/no key in this link/); assert.equal((await stored('key')).key,OWN); step('a wrong key, or a link to somewhere else, is refused and changes nothing');

    // Signing in is enough: each site is read the moment you are in.
    assert.equal(sent.filter(x=>x.key&&x.key!==OWN&&x.key!=='w'.repeat(40)).length,0); state.ps.in=true; let t=await tab('https://dashboards.riphah.edu.pk/sign-me-in'); for(let i=0;i<100&&(await say('status')).ps.state!=='ok';i++)await nap(100); s=await done();
    assert.deepEqual([s.ps.state,s.ps.count,s.epdd.state],['ok',510,'signin']); assert.equal(s.ps.date,'28 Dec 2026'); assert(!t.isClosed()); step('signed in to PS: read by itself',`${s.ps.count} projects, ${s.ps.date}`);
    const first=JSON.parse(posts('ps-intake')[0].text); assert.equal(first.schema_version,'ps-page.v2'); assert(first.html.includes('psOpenProjectModal')); assert.equal(first.extension,JSON.parse(fs.readFileSync(EXT+'/manifest.json','utf8')).version);
    // PS said "Cached" and had never been read live: its own Clear link was used once.
    assert.equal(state.ps.cleared,1); assert.equal(posts('ps-intake').length,2); s=await sync(); assert.equal(state.ps.cleared,1); assert.equal(posts('ps-intake').length,3); step('PS showed a stored copy: loaded anew once, not again at the next reading');

    state.epdd.in=true; t=await tab('https://pmo.riphah.edu.pk/sign-me-in'); for(let i=0;i<100&&(await say('status')).epdd.state!=='ok';i++)await nap(100); s=await done();
    assert.deepEqual([s.epdd.state,s.epdd.count,s.epdd.waiting,s.epdd.fresh],['ok',15,1,15]); assert.equal(await badge(),''); let db=await look(), P=db.T.epdd_pdds; assert.equal(P.length,15); step('signed in to E-PDD: read by itself',`${s.epdd.count} PDDs, ${s.epdd.waiting} waiting`);
    const w=P.find(x=>x.id===90), h=P.find(x=>x.id===3);
    assert.deepEqual([w.queue,h.queue,w.epdd_status,w.initiated_by_email,w.received_at.slice(0,10)],['manage','status','PMO Reviewer Approval Pending','sample@example.org','2026-12-02']); assert.equal(w.epdd_url,'https://pmo.riphah.edu.pk/view-pmoform/90'); assert.equal(h.epdd_url,'https://pmo.riphah.edu.pk/view-approvedpdd/3');
    assert.equal(h.pdd.items.length,2); assert.equal(h.pdd.grand_total,1500000); assert(P.every(x=>!x.detail_needed&&x.approvals.length===1&&x.su_head==='Prof. Sample Head'&&x.project_type==='Budgeted Project')); assert.equal(h.approvals[0].reason,'Good & needed'); assert.equal(h.approvals[0].role,'SU Head');
    const F=db.T.epdd_files; assert.equal(F.filter(f=>f.category==='charter_html').length,1); const print=F.find(f=>f.category==='charter_html'); assert.equal(print.status,'stored'); assert.equal(F.filter(f=>f.status==='pending').length,30);
    const kept=await (await fetch(at+'/_file?path='+encodeURIComponent('/b/epdd-files/'+print.storage_path))).text(); assert.match(kept,/PROJECT DESCRIPTION DOCUMENT.*PDD 90 – made up/s); assert.match(kept,/color:navy/); await shows({head:'Everything is up to date',line:'1 PDD is waiting for your decision in E-PDD.',rows:[/^510 projects · .*\[tick\]$/,/^15 PDDs · 15 new \[tick\]$/],goes:/^Sent to the PMO Portal · \d/,sync:'on',pause:'Pause'});
    step('approval histories and the printed PDD are in the portal',`${db.T.epdd_sync_runs.length} reading noted: ${JSON.stringify(db.T.epdd_sync_runs[0],['trigger','ok','listed','new_count','details_read','files_stored'])}`);

    // What left the browser, and what was opened.
    const all=sent.map(x=>x.text).join('\n'), leak=all.match(/SECRET-[A-Z-]+/g); assert.deepEqual(leak,null); assert(!/SECRET-/.test(JSON.stringify(db))&&!/SECRET-/.test(kept)); assert(sent.every(x=>!x.cookie&&!x.url.includes(KEY)&&!x.url.includes(OWN)&&!x.text.includes(OWN)),'no cookies to the portal, no key in an address');
    const OK=[/^\/$/,/^\/login$/,/^\/sign-me-in$/,/^\/dashboard$/,/^\/manage-psdashboard$/,/^\/ps-clear-cache$/,/^\/manage-pmoform$/,/^\/Status-Pdd$/,/^\/view-(approvedpdd|pmoform)\/\d+$/,/^\/pdd-dataprint\/\d+$/,/^\/favicon\.ico$/];
    assert(state.log.every(x=>x.method==='GET'&&OK.some(r=>r.test(x.path))),'only reading: '+JSON.stringify(state.log.filter(x=>x.method!=='GET'||!OK.some(r=>r.test(x.path))).slice(0,3)));
    assert.equal(state.log.filter(x=>x.path==='/Status-Pdd'&&x.xhr)[0].query,'?draw=1&start=0&length=1000'); step('nothing personal and nothing secret left the browser; only the allowed pages were opened',`${state.log.length} requests`);

    // Nothing new: nothing is written.
    const before=JSON.stringify((await look()).T.epdd_pdds); s=await sync(); assert.deepEqual([s.epdd.fresh,s.epdd.count],[0,15]); assert.equal(JSON.stringify((await look()).T.epdd_pdds),before); assert.equal(s.ps.changed,0); step('nothing new: the PDDs in the portal stay as they are');
    // One resubmitted, one new, one decided.
    await set({patch:['epdd_pdds',90,{seen_at:'2026-12-28T00:00:00Z',is_history:true}]});
    state.epdd.waiting=[pdd(90,{waiting:true,total:'1600000',changed:'2026-12-28T05:00:00.000000Z'}),pdd(91,{waiting:true})]; state.ps.shift=5; s=await sync(); db=await look();
    const r90=db.T.epdd_pdds.find(x=>x.id===90); assert.deepEqual([s.epdd.count,s.epdd.waiting,s.epdd.fresh,r90.seen_at,r90.is_history,r90.pdd.grand_total],[16,2,1,null,false,1600000]); assert.equal(s.ps.changed,3); assert.equal(db.T.epdd_files.filter(f=>f.category==='charter_html'&&f.status==='stored').length,2); step('a changed PDD counts as unread again, a new one arrives, 3 figures moved in SAP');
    state.epdd.done.push(pdd(90,{total:'1600000',status:'Approved',changed:'2026-12-28T06:00:00.000000Z'})); state.epdd.waiting.shift(); s=await sync(); db=await look(); assert.deepEqual([s.epdd.waiting,db.T.epdd_pdds.find(x=>x.id===90).queue,db.T.epdd_pdds.find(x=>x.id===90).epdd_status],[1,'status','Approved']); step('a decided PDD moves to the status list');

    // Things that go wrong.
    const why={}; for(const how of ['header','duplicate','short','partial']){state.ps.how=how;s=await sync();assert.equal(s.ps.state,'error',how);assert(s.ps.message.length<=140,s.ps.message);assert(s.ps.at,'the last good reading stays known');why[how]=s.ps.message;} step('a PS page that is not complete is refused, with the reason',JSON.stringify(why)); assert((await alarms()).includes('again')); assert.equal(await badge(),'!');
    state.ps.how='roundedExact'; s=await sync(); assert.equal(s.ps.state,'ok'); state.ps.how='rounded'; s=await sync(); assert.equal(s.ps.state,'error'); assert.match(s.ps.message,/^PS shows an amount shortened/); state.ps.how='ok'; state.ps.count=45; s=await sync(); assert.equal(s.ps.state,'error'); assert.match(s.ps.message,/^PS showed only 45 projects.*account that sees them all/); assert.equal(s.ps.count,510); assert.equal(await badge(),'!'); delete state.ps.count; s=await sync(); assert.equal(s.ps.state,'ok'); step('a shortened amount is taken when PS keeps the exact one; a part of the projects, or an amount left out, is refused with the reason');
    const tabs=ctx.pages().length; state.ps.how='byScript'; s=await sync(); assert.deepEqual([s.ps.state,s.ps.count],['ok',510],s.ps.message); assert.equal(ctx.pages().length,tabs,'the helper tab is closed again'); state.ps.how='ok'; step('PS fills its table by script: read the way Chrome shows it');
    await set({down:true}); s=await sync(); assert.deepEqual([s.pmo.state,s.ps.state,s.epdd.state],['error','ok','ok']); await set({down:false}); s=await sync(); assert.equal(s.pmo.state,'ok'); assert.equal(await badge(),'');
    await set({down:'epdd-intake'}); s=await sync(); assert.deepEqual([s.pmo.state,s.ps.state,await badge()],['error','ok','!'],'what PS brought in does not hide that the PDDs were lost'); await set({down:false}); s=await sync(); assert.equal(s.pmo.state,'ok'); step('the portal does not answer: said once, then all is well again');
    state.epdd.cut=true; s=await sync(); assert.equal(s.epdd.state,'error'); assert.match(s.epdd.message,/only/); state.epdd.cut=false;
    for(const x of (await look()).T.epdd_pdds)await set({patch:['epdd_pdds',x.id,{first_seen_at:'2026-12-01T00:00:00Z'}]});                    // known for weeks, as in the real portal
    const {waiting,done:fine}=state.epdd; state.epdd.waiting=[]; state.epdd.done=[pdd(400)]; s=await sync(); assert.equal(s.epdd.state,'error'); assert.match(s.epdd.message,/PMO's own account/); assert.equal((await look()).T.epdd_pdds.filter(x=>x.queue==='removed').length,0); 
    state.epdd.done=[...fine,...Array.from({length:20},(_,i)=>pdd(500+i))]; state.epdd.waiting=waiting; s=await sync(); assert.deepEqual([s.epdd.state,s.epdd.count],['ok',36]); state.epdd.done=fine; s=await sync(); assert.deepEqual([s.epdd.state,s.epdd.count],['ok',16],'an account that sees more does not shut the right one out');
    state.epdd.forbidden=true; s=await sync(); assert.equal(s.epdd.state,'signin'); assert.match(s.epdd.message,/PMO account/); state.epdd.forbidden=false; s=await sync(); assert.equal(s.epdd.state,'ok'); step('another E-PDD account, or half a list, changes nothing in the portal');
    // The portal's answer to "how it went" comes a moment after the reading is over.
    const listsAre=async want=>{let l; for(let i=0;i<60;i++){l=(await stored('rules')).rules?.lists; if(JSON.stringify(l)===JSON.stringify(want))return; await nap(100);} assert.deepEqual(l,want);};
    { // The account of an E-PDD administrator: Manage PMO Form shows every PDD, the drafts and the decided ones too.
      const was=(await look()).T, view=T=>T.epdd_pdds.map(x=>[x.id,x.queue,x.epdd_status,x.seen_at,x.is_history]).sort((a,b)=>a[0]-b[0]), old=view(was), runs=(await look()).T.epdd_sync_runs, {waiting:w0,done:d0}=state.epdd;
      await set({patch:['epdd_pdds',w0[0].id,{seen_at:'2026-12-28T00:00:00Z'}]}); const read0=view((await look()).T);
      state.epdd.waiting=[...d0,...w0,pdd(301,{draft:true}),pdd(302,{draft:true})]; s=await sync(); assert.equal(s.epdd.state,'ok'); assert.deepEqual([s.epdd.count,s.epdd.waiting,s.epdd.fresh],[d0.length+w0.length,w0.length,0]); assert.deepEqual(view((await look()).T),read0,'nothing is waiting, new or unread that was not');
      // On their way through the approvals such an account is told "In Progress" of a PDD that the portal knows better; an old one it never saw is history; a really new one is news.
      const mine=d0[0].id; await set({patch:['epdd_pdds',mine,{epdd_status:'PMO Reviewer Approved',epdd_status_code:'2'}]});
      state.epdd.waiting=[{...d0[0],status:'In Progress',pmoform_status:2},...d0.slice(1),...w0,pdd(303,{changed:'2026-07-22T04:39:57.000000Z'}),pdd(304,{waiting:true,changed:new Date().toISOString()}),pdd(305,{status:'SU Head Approved',changed:new Date().toISOString()}),pdd(307,{status:'Campus Director Approval Pending',changed:new Date().toISOString()}),{...pdd(306),deleted_at:'2026-12-20T00:00:00Z'}]; state.epdd.shut='/Status-Pdd'; s=await sync(); assert.equal(s.epdd.state,'ok',s.epdd.message);
      const P=(await look()).T.epdd_pdds, of=i=>{const x=P.find(y=>y.id===i);return x&&[x.queue,x.epdd_status,x.is_history,x.seen_at];}; assert.deepEqual([of(mine),of(303),of(304),of(305),of(306),of(307)].map(x=>x&&x.slice(0,3)),[['status','PMO Reviewer Approved',P.find(y=>y.id===mine).is_history],['status','All Approved',true],['manage','PMO Reviewer Approval Pending',false],['status','SU Head Approved',false],undefined,['status','Campus Director Approval Pending',false]]); assert.equal(s.epdd.waiting,w0.length+1);
      const st=(await look()).T.epdd_state.find(x=>x.key==='epdd_lists'); assert.equal(JSON.parse(st.value).status,null); assert.equal(JSON.parse(st.value).manage.by['2 SU Head Approved'],1);
      // One the portal knows is opened again for changes: it stays, as a draft, and is not waiting. Sent in again, it is new work.
      const again=state.epdd.waiting.find(x=>x.id===305), t1=new Date(Date.now()+60e3).toISOString(); Object.assign(again,{status:'Incomplete',pmoform_status:1,updated_at:t1}); s=await sync(); const at305=async()=>(await look()).T.epdd_pdds.filter(x=>x.id===305).map(x=>[x.queue,x.epdd_status])[0]; assert.deepEqual(await at305(),['status','Incomplete']); assert.equal(s.epdd.waiting,w0.length+1);
      Object.assign(again,{status:'In Progress',pmoform_status:2,updated_at:new Date(Date.now()+120e3).toISOString()}); s=await sync(); assert.deepEqual(await at305(),['manage','In Progress']); assert.equal(s.epdd.waiting,w0.length+2); assert.deepEqual(st.by,undefined);
      // Neither list for this account, although it is signed in: said as it is, and the portal is told what E-PDD showed instead (page names only).
      state.epdd.shut='both'; for(const by of [403,302]){state.epdd.shutBy=by; s=await sync(); assert.equal(s.epdd.state,'signin'); assert.match(s.epdd.message,/^You are signed in to E-PDD, but it does not show this account the PDD lists/);}
      let told; for(let i=0;i<60;i++){told=JSON.parse((await look()).T.epdd_state.find(x=>x.key==='pmo_sync').value); if(told.seen?.epdd?.home?.at==='/dashboard')break; await nap(100);} assert.equal(told.seen.epdd.home.at,'/dashboard'); assert.equal(told.seen.epdd.home.title,'PMO Info'); assert.deepEqual(told.seen.epdd.home.pages,['/manage-pmoform','/all-records','/logout']); assert.equal(told.sites.epdd.state,'signin'); assert.equal(told.sites.ps.state,'ok'); await shows({head:'E-PDD keeps its lists back',line:/^You are signed in to E-PDD, but/,rows:[/tick/,/^Lists not shown · last .*\[Sign in\]$/]});
      // E-PDD has moved a list: the portal names the new page, and nothing has to be installed. A page that sounds like doing something is not opened.
      state.epdd.shut=''; state.epdd.moved='/pmo-forms'; await set({state:['epdd_lists_at',{manage:'/pmo-forms',status:'/approve-all'}]}); await sync(); await listsAre({manage:'/pmo-forms'}); s=await sync(); assert.equal(s.epdd.state,'ok',s.epdd.message); assert.equal(state.log.filter(x=>x.path==='/approve-all').length,0);
      delete state.epdd.moved; delete state.epdd.shutBy; await set({state:['epdd_lists_at',null]}); await sync(); await listsAre({});
      state.epdd.waiting=w0; for(const x of (await look()).T.epdd_pdds)await set({patch:['epdd_pdds',x.id,{first_seen_at:new Date(Date.now()-(x.id>300&&x.id<400?0:30)*864e5).toISOString()}]}); s=await sync(); assert.equal(s.epdd.state,'ok',s.epdd.message); assert.equal(s.epdd.count,d0.length+w0.length); assert.equal(old.length,runs.length&&old.length);
      step('an E-PDD administrator\'s account: every PDD is sorted by its own status, nothing false is announced; what E-PDD does not show is told to the portal');
    }
    { const pdds=async()=>JSON.stringify((await look()).T.epdd_pdds.map(x=>[x.id,x.queue,x.seen_at,x.first_seen_at])), was=await pdds();
      for(const how of ['error','page']){state.epdd.trouble=how;s=await sync();assert.equal(s.epdd.state,'error',how);assert.match(s.epdd.message,/did not give its list/);assert.equal(await pdds(),was,how);}
      state.epdd.trouble=''; s=await sync(); assert.equal(s.epdd.state,'ok'); assert.equal(await pdds(),was); step('E-PDD in trouble (an empty list with an error, a page of its own) is not taken for "no PDDs", nor for signed out'); }
    state.epdd.other=true; state.epdd.waiting=[...waiting,pdd(92,{waiting:true})]; s=await sync(); assert.equal(s.epdd.state,'ok'); db=await look(); const f92=()=>db.T.epdd_files.find(f=>f.pdd_id===92&&f.category==='charter_html'); assert.deepEqual([f92().status,f92().error,db.T.epdd_pdds.find(x=>x.id===92).detail_needed],['failed','E-PDD showed another page',true]);
    state.epdd.other=false; s=await sync(); db=await look(); assert.deepEqual([f92().status,db.T.epdd_pdds.find(x=>x.id===92).approvals.length],['stored',1]); step('E-PDD shows another page than the one asked for: it stays here, and is asked for again');
    { // The account of another approver sees every decided PDD, but nothing waiting for the PMO.
      const q=async(...ids)=>{const P=(await look()).T.epdd_pdds;return ids.map(i=>P.find(x=>x.id===i)).map(x=>x.queue+(x.seen_at?' seen':'')).join();};
      state.epdd.waiting=[...waiting,pdd(93,{waiting:true}),pdd(94,{waiting:true})]; await sync(); for(const id of [91,93,94])await set({patch:['epdd_pdds',id,{seen_at:'2026-12-28T00:00:00Z'}]});
      state.epdd.waiting=[]; s=await sync(); assert.equal(s.epdd.state,'error'); assert.match(s.epdd.message,/3 PDDs were waiting.*own account/); assert.equal(await q(91,93,94),'manage seen,manage seen,manage seen');
      for(const r of (await look()).T.epdd_sync_runs)await set({patch:['epdd_sync_runs',r.id,{started_at:new Date(Date.now()-(r.ok?9:2.5)*864e5).toISOString()}]}); s=await sync(); assert.equal(s.epdd.state,'ok','said for two days, it is believed'); assert.equal(await q(91,93,94),'removed seen,removed seen,removed seen');
      state.epdd.waiting=waiting; s=await sync(); assert.equal(s.epdd.state,'ok'); assert.equal(await q(91,93,94),'manage seen,removed seen,removed seen','two were withdrawn, one still waits');
      const first=state.epdd.waiting[0], other=(changed)=>[{...first,updated_at:changed},...waiting.slice(1)], time=async()=>(await look()).T.epdd_pdds.find(x=>x.id===first.id).source_updated_at;
      state.epdd.waiting=other('2026-12-29T01:00:00.000000Z'); await sync(); state.epdd.waiting=other('2026-12-19T01:00:00.000000Z'); await sync(); assert.equal(await time(),'2026-12-29T01:00:00.000000Z','an older reading that comes right after a newer one');
      await set({patch:['epdd_pdds',first.id,{last_synced_at:new Date(Date.now()-864e5).toISOString()}]}); await sync(); assert.equal(await time(),'2026-12-19T01:00:00.000000Z','a time that E-PDD itself has set back'); await set({patch:['epdd_pdds',first.id,{last_synced_at:new Date(Date.now()-864e5).toISOString()}]}); state.epdd.waiting=waiting; await sync(); await set({patch:['epdd_pdds',first.id,{seen_at:'2026-12-28T00:00:00Z'}]});
      state.epdd.waiting=[]; s=await sync(); assert.equal(s.epdd.state,'ok'); assert.equal(await q(91),'removed seen'); state.epdd.waiting=waiting; s=await sync(); assert.equal(await q(91),'manage seen'); step('nothing waiting where several PDDs waited is not believed (after two days it is); a PDD that comes back as it was is not new; an older reading undoes nothing');
    }
    { // One page, or one file, does not hold up the others.
      state.epdd.away='96'; state.epdd.waiting=[...waiting,...[95,96,97].map(i=>pdd(i,{waiting:true}))]; await sync(); db=await look();
      const got=()=>[95,96,97].map(i=>!db.T.epdd_pdds.find(x=>x.id===i).detail_needed+' '+db.T.epdd_files.find(f=>f.pdd_id===i&&f.category==='charter_html').status).join(); assert.equal(got(),'true stored,false stored,true stored'); state.epdd.away=''; await sync(); db=await look(); assert.equal(got(),'true stored,true stored,true stored');
      const two=db.T.epdd_files.filter(f=>f.pdd_id===95&&!/charter/.test(f.category)), n=sent.length; for(const f of two)await set({patch:['epdd_files',f.id,{status:'failed',attempts:3}]}); state.epdd.big=two[1].file_name; await sync(); db=await look();
      assert.deepEqual(two.map(f=>db.T.epdd_files.find(x=>x.id===f.id)).map(f=>[f.status,f.attempts,f.error]),[['stored',4,null],['failed',4,'The file is over 48 MB']]); assert.deepEqual(sent.slice(n).filter(x=>x.url.includes('file=')).map(x=>/file=(\d+)/.exec(x.url)[1]),[String(two[0].id)],'the big one was not sent');
      const file=async()=>{const f=(await look()).T.epdd_files.find(x=>x.id===two[0].id);return [f.status,f.attempts,f.error];}; await set({patch:['epdd_files',two[0].id,{status:'failed',attempts:3}]}); state.epdd.broken=two[0].file_name;
      s=await sync(); assert.equal(s.epdd.state,'ok'); assert.deepEqual(await file(),['failed',4,'E-PDD did not send the whole file'],'counted, so that it is given up one day'); state.epdd.broken=''; await sync(); assert.deepEqual(await file(),['stored',5,null]);
      state.epdd.waiting=[...waiting,pdd(92,{waiting:true})]; await sync(); step('a PDD page that sends you elsewhere, a file that is too big or breaks off, does not hold up the others');
    }

    // Signed out after weeks of work: one message, one badge.
    await sw.evaluate(async()=>{for(const k of Object.keys(await chrome.notifications.getAll()))await chrome.notifications.clear(k);await chrome.storage.local.remove('told');}); state.epdd.in=false; s=await sync(); assert.deepEqual([s.epdd.state,s.ps.state],['signin','ok']); assert(s.epdd.at); assert.equal(await badge(),'!');
    const seen=()=>sw.evaluate(async()=>Object.keys(await chrome.notifications.getAll()).length); for(let i=0;i<60&&!await seen();i++)await nap(50); assert.equal(await seen(),1); await sw.evaluate(()=>chrome.notifications.clear('signin')); await sync(); await nap(400); assert.equal(await seen(),0,'once a day'); state.epdd.in=true; s=await sync(); assert.equal(s.epdd.state,'ok');
    state.epdd.in=false; await sync(); await nap(300); assert.equal(await seen(),0,'not twice in an hour'); await sw.evaluate(()=>chrome.storage.local.set({told:{epdd:Date.now()-61*60000}})); await sync(); for(let i=0;i<60&&!await seen();i++)await nap(50); assert.equal(await seen(),1,'signed in, read, and signed out again');
    await sw.evaluate(()=>chrome.notifications.clear('signin')); await sync(); await nap(300); assert.equal(await seen(),0); state.epdd.in=true; s=await sync(); assert.equal(s.epdd.state,'ok'); step('signed out of E-PDD: one message a day, and one more when you had signed in since');
    // The same in the window, and its buttons.
    state.epdd.in=false; state.ps.slow=600; await win.locator('#sync').click(); await shows({head:/^Reading PS/,sync:'off'}); await done(); state.ps.slow=0; await shows({head:'Sign in to E-PDD again',line:/^Nothing new from E-PDD since /,rows:[/tick/,/^Last read .*\[Sign in\]$/]});
    const opened=ctx.waitForEvent('page'); state.epdd.in=true; await press('epdd'); assert.match((await opened).url(),/^https:\/\/pmo\.riphah\.edu\.pk\/|^about:blank$/); await shows({head:'Everything is up to date',rows:[/tick/,/tick/]}); await done();
    await win.locator('#pause').click(); await shows({head:'Paused',next:'Every 30 minutes when you resume',pause:'Resume'}); assert.deepEqual(await alarms(),[]); await win.locator('#pause').click(); await shows({head:'Everything is up to date',pause:'Pause'}); await done(); step('the window: Sync now, Sign in, Pause and Resume');
    s=await say('pause'); assert.deepEqual([s.paused,s.next],[true,null]); assert.deepEqual(await alarms(),[]); s=await say('resume'); assert(!s.paused&&s.next); await done(); step('pause and resume');
    await p.locator('#fresh').uncheck(); for(let i=0;i<40&&(await say('status')).askFresh;i++)await nap(50); await p.evaluate(()=>chrome.storage.local.set({live:0})); const c=state.ps.cleared; await p.locator('#fresh').check(); for(let i=0;i<40&&!(await say('status')).askFresh;i++)await nap(50); await sync(); assert.equal(state.ps.cleared,c,'another Chrome had PS load it anew a short while ago'); await set({unlive:true}); await p.locator('#fresh').uncheck(); for(let i=0;i<40&&(await say('status')).askFresh;i++)await nap(50); await sync(); assert.equal(state.ps.cleared,c); await p.locator('#fresh').check(); for(let i=0;i<40&&!(await say('status')).askFresh;i++)await nap(50); assert.equal((await say('status')).askFresh,true); await sync(); assert.equal(state.ps.cleared,c+1); step('"ask PS for fresh figures" can be switched off');

    // Another key, given in the middle of a reading: the old reading sends nothing more, the new one is complete, the clock runs. The portal's link works as well as the key alone.
    state.ps.slow=900; await say('sync'); await nap(250); const cut=sent.length; await say('save',{key:' https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/ps-intake?key='+KEY+'\n'}); s=await done(); state.ps.slow=0; assert.deepEqual([s.ps.state,s.epdd.state,s.ps.count,s.epdd.count,s.ownKey],['ok','ok',510,17,false]); assert(s.next>Date.now()+29*60000,'the clock runs');
    assert.equal(sent.slice(cut).filter(x=>x.method==='POST'&&x.url.includes('ps-intake')).length,1,'one PS report, not two'); assert(sent.slice(cut).filter(x=>x.method==='POST'&&/ps-intake|lists/.test(x.url+x.text.slice(0,60))).every(x=>x.key===KEY)); assert.equal(state.ps.cleared,c+1,'PS is not asked for fresh figures again'); step('another key in the middle of a reading');

    // The alarm itself, and the start of Chrome.
    const k=posts('epdd-intake','epdd-lists.v1').length; await sw.evaluate(()=>chrome.alarms.create('read',{when:Date.now()+400,periodInMinutes:30})); for(let i=0;i<100&&posts('epdd-intake','epdd-lists.v1').length===k;i++)await nap(150); assert.equal(posts('epdd-intake','epdd-lists.v1').length,k+1); s=await done(); assert(s.next>Date.now()+29*60000); step('every 30 minutes by its own clock');

    // The key of this copy was withdrawn: said plainly; being signed in to the portal as the PMO brings the present one, without a word. And the portal's "Check now" button.
    await set({state:['intake_keys',[]]}); await p.evaluate(k=>chrome.storage.local.set({key:k}),OWN); s=await sync(); assert.equal(s.pmo.state,'key'); await shows({head:'The PMO Portal needs a new key',goes:'The PMO Portal needs its key',sync:'off'}); assert.equal(await badge(),'!');
    const portal=await tab('https://pmoriphah.github.io/riphah-pmo-portal/'), signedIn=token=>portal.evaluate(token=>localStorage.setItem('pmo_session',JSON.stringify({access_token:token,user_id:'x',expires_at:Date.now()/1000+3000})),token);
    await signedIn(PMO); for(let i=0;i<60&&(await say('status')).pmo.state!=='ok';i++)await nap(150); s=await done(); assert.deepEqual([s.pmo.state,s.ps.state,s.epdd.state],['ok','ok','ok']); assert.equal((await stored('key')).key,KEY); step('a withdrawn key: said once, and a PMO member\'s sign-in to the portal puts it right',tell(s));
    const page=ctx.pages().find(x=>x.url()==='https://pmoriphah.github.io/riphah-pmo-portal/'), ask=(action,more={})=>page.evaluate(m=>new Promise(ok=>{const on=e=>{if(e.data?.pmoSync==='answer'){removeEventListener('message',on);ok(e.data);}};addEventListener('message',on);postMessage({pmoSync:'ask',...m},location.origin);setTimeout(()=>ok(null),1500);}),{action,...more});
    let a=await ask('status'); assert.equal(a.linked,true); assert(!JSON.stringify(a).includes(KEY)); a=await ask('sync',{site:'epdd'}); assert.deepEqual(a.running,['epdd']); await done(); assert.equal(await ask('pause'),null); assert.equal(await ask('save',{key:'x'.repeat(40)}),null); step('the portal\'s "Check now" starts a reading, and can do nothing else');
    const links=()=>sent.filter(x=>/action=link/.test(x.url)).length, l0=links(); await p.evaluate(k=>chrome.storage.local.set({key:k}),'z'.repeat(40)); await page.evaluate(()=>localStorage.setItem('pmo_session',JSON.stringify({access_token:'a-guest-of-the-portal-xxxxxx',user_id:'y',expires_at:Date.now()/1000+3000}))); await sync(); await page.reload(); await nap(3000); assert.equal((await say('status')).pmo.state,'key'); assert.equal(links(),l0+1,'asked once'); step('a guest of the portal brings no key'); await say('save',{key:KEY}); await done();
    if(process.env.SLOW){state.ps.slow=45000; const b=Date.now(); s=await sync(120000); assert.equal(s.ps.state,'ok'); assert(Date.now()-b>44000); state.ps.slow=0; step('a PS page that takes 45 seconds',`${Math.round((Date.now()-b)/1000)} s`);}
    assert.deepEqual(sent.map(x=>x.text+x.url).join('\n').match(/SECRET-[A-Z-]+/g),null); assert.deepEqual(bad,[]); console.log('PASS');
  }finally{await ctx.close();srv.close();back.kill();fs.rmSync(tmp,{recursive:true,force:true});}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
