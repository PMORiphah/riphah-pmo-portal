// Loads the REAL extension in Chromium and runs it against a fictional PS page and the REAL ps-intake code (bundled with
// esbuild), with an in-memory store in place of R2. Host names are mapped to this machine; nothing goes out.
// Usage: NODE_PATH=<node_modules with playwright> CHROMIUM=/path node tools/ps-sync/tests/run.cjs   (from the repo root)
const {chromium}=require('playwright'),https=require('https'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const fixture=require('./fixture.cjs'), EXT=path.resolve(__dirname,'../extension'), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ps-'));
const KEY='test'+'k'.repeat(36), test={scenario:'ok',signedIn:true,down:false}, seen=[];
(async()=>{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=test','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
  // the real function, with Deno and R2 stood in for
  const R2=new Map(); let serve; const env={PS_INTAKE_KEY:KEY,CRON_SECRET:'cron'.repeat(6),R2_BUCKET:'b',R2_ACCOUNT_ID:'a'};
  globalThis.Deno={env:{get:k=>env[k]},serve:f=>{serve=f;}};
  globalThis.R2Stub=class{async fetch(u,o){if(o?.method==='PUT'){R2.set(u,Buffer.from(typeof o.body==='string'?o.body:o.body));return new Response('');}return R2.has(u)?new Response(R2.get(u)):new Response('',{status:404});}};
  const fn=tmp+'/fn.mjs';
  execFileSync('npx',['esbuild','supabase/functions/ps-intake/index.ts','--bundle','--external:npm:*','--format=esm','--outfile='+fn],{stdio:'ignore'});
  fs.writeFileSync(fn,fs.readFileSync(fn,'utf8').replace(/import \{ AwsClient \} from "npm:[^"]+";/,'const AwsClient=globalThis.R2Stub;')); await import(fn);
  const srv=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(q,res)=>{
    const host=q.headers.host, chunks=[]; q.on('data',c=>chunks.push(c)); q.on('end',async()=>{
      if(host==='dashboards.riphah.edu.pk'){const p=q.url.split('?')[0]; if(!test.signedIn&&p!=='/login'){res.writeHead(302,{location:'/login'});return res.end();}
        res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(p==='/login'?'Sign in':fixture(p==='/filter-ps-data',test.scenario));}
      if(test.down){res.writeHead(502);return res.end();}
      const body=Buffer.concat(chunks); seen.push({method:q.method,url:q.url,cookie:q.headers.cookie,body:body.length?JSON.parse(body):null});
      const r=await serve(new Request('https://x'+q.url,{method:q.method,headers:q.headers,body:body.length?body:undefined}));
      res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));});});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const port=srv.address().port;
  const ctx=await chromium.launchPersistentContext(tmp+'/profile',{executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',headless:true,ignoreHTTPSErrors:true,ignoreDefaultArgs:['--disable-extensions'],
    args:['--no-sandbox','--no-proxy-server','--ignore-certificate-errors',`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,`--host-resolver-rules=MAP dashboards.riphah.edu.pk:443 127.0.0.1:${port}, MAP prmxkecomqqngvrmytcj.supabase.co:443 127.0.0.1:${port}`]});
  try{
    const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:15000}), root='chrome-extension://'+sw.url().split('/')[2]+'/';
    const p=await ctx.newPage(); p.setDefaultTimeout(20000); const send=(action,x={})=>p.evaluate(m=>chrome.runtime.sendMessage(m),{action,...x});
    const shot=async n=>process.env.SHOTS&&p.locator('body').screenshot({path:path.join(process.env.SHOTS,n+'.png')});
    const posts=k=>seen.filter(s=>s.method==='POST'&&(!k||s.body.schema_version===k)); const say=(n,v)=>console.log('·',n,'→',v.last?.state,'|',v.last?.message);
    // connect: wrong key refused at once, right key (as the full link) accepted
    await p.goto(root+'setup.html'); await p.check('#confirm'); await p.fill('#token','wrong'.repeat(8)); await p.click('#save'); await p.waitForFunction(()=>/wrong/.test(result.textContent)); assert.equal((await send('status')).linked,false);
    await p.check('#confirm'); await p.fill('#token','https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/ps-intake?key='+KEY); await p.click('#save'); await p.waitForFunction(()=>/accepted your key/.test(result.textContent)); await shot('settings');
    await p.goto(root+'popup.html');
    let v=await send('preview'); say('check only',v); assert.equal(v.last.state,'ready'); assert.equal(v.last.summary.count,510); assert.equal(posts().length,0);
    v=await send('manual'); say('sync now',v); assert.equal(v.last.state,'sent'); assert.equal(v.receipt.state,'staged'); await p.waitForTimeout(300); await shot('sent');
    const t=posts('ps-table.v2')[0].body, pg=posts('ps-page.v1')[0].body; assert.equal(t.projects.length,510); assert.equal(t.projects[0].total_budget,'9007199254740993.99'); assert.equal(t.breakdowns.length,5);
    assert(pg.page.html.includes('psDetailTable')); for(const x of ['SECRET-CSRF','SECRET-HIDDEN','SECRET-JS'])assert(!JSON.stringify(pg).includes(x),x+' leaked'); assert.equal(pg.page.data.psRows[0].full,'1312345.67');
    v=await send('manual'); say('again',v); assert.equal(v.receipt.state,'unchanged');
    test.scenario='rounded'; v=await send('manual'); say('one amount shortened',v); assert.equal(v.last.state,'sent'); assert.equal(v.last.summary.rounded,1); const last=posts('ps-table.v2').at(-1).body.projects.at(-1); assert.equal(last.released_budget,null); assert.equal(last.shown.released_budget,'1.3M');
    test.scenario='rounded-title'; v=await send('manual'); say('shortened, full amount in the tooltip',v); assert.equal(v.last.summary.rounded,0); assert.equal(posts('ps-table.v2').at(-1).body.projects.at(-1).released_budget,'1312345.67');
    let n=posts('ps-table.v2').length;
    for(const s of ['header','duplicate','broken']){test.scenario=s;v=await send('manual');say(s,v);assert.equal(v.last.state,'warn');assert.equal(posts('ps-table.v2').length,n);assert.match(v.last.message,/copy of the page was sent/);}
    test.scenario='ok'; test.down=true; v=await send('manual'); say('portal down',v); assert.equal(v.last.state,'warn'); test.down=false;
    v=await send('enable'); say('automatic on',v); assert(v.automatic&&v.next>Date.now()); assert.equal(v.last.state,'sent');
    test.signedIn=false; v=await send('enable'); say('signed out of PS',v); assert.equal(v.last.state,'warn'); assert(v.automatic,'keeps trying');
    // signing in to PS sends by itself when the last delivery is older than the interval
    test.signedIn=true; await sw.evaluate(async()=>{const {receipt}=await chrome.storage.local.get('receipt');await chrome.storage.local.set({receipt:{...receipt,at:0}});}); n=posts('ps-table.v2').length;
    const user=await ctx.newPage(); await user.goto('https://dashboards.riphah.edu.pk/manage-psdashboard'); for(let i=0;i<200&&posts('ps-table.v2').length===n;i++)await p.waitForTimeout(150); assert.equal(posts('ps-table.v2').length,n+1); console.log('· sends by itself after signing in to PS'); assert(!user.isClosed(),'the user\'s own tab stays');
    for(let i=0;i<100&&(await send('status')).running;i++)await p.waitForTimeout(100);
    v=await send('scope',{scope:'26-27'}); v=await send('manual'); say('FY 2026-27 only',v); assert.equal(v.last.summary.count,48); assert.equal(posts('ps-table.v2').at(-1).body.fiscal_year,'2026-27');
    v=await send('pause'); assert.equal(v.automatic,false);
    assert(seen.every(s=>!s.cookie&&!/key=/.test(s.url)),'no cookies, no key in addresses'); assert(!JSON.stringify(await send('status')).includes(KEY));
    v=await send('disconnect'); assert.equal(v.linked,false);
    // the function on its own
    const hit=async(b,h={})=>(await serve(new Request('https://x/ps-intake',{method:'POST',headers:{'content-type':'application/json','x-ps-key':KEY,...h},body:JSON.stringify(b)})));
    const bad=async x=>(await hit({...t,...x})).status; assert.equal(await bad({record_count:9}),422); assert.equal(await bad({currency:'USD'}),422); assert.equal(await bad({snapshot_id:'0'}),422); assert.equal(await bad({projects:[...t.projects.slice(1),{...t.projects[0],total_budget:'15M'}]}),422);
    assert.equal((await hit(t,{'x-ps-key':'nope'})).status,401); assert.equal((await serve(new Request('https://x/ps-intake?action=list&key='+KEY))).status,200); assert(!(await (await serve(new Request('https://x/ps-intake?action=list&key='+KEY))).json()).snapshots,'the sending key cannot read');
    console.log('PASS');
  }finally{await ctx.close();srv.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
