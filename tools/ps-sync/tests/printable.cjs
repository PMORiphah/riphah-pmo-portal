'use strict';
// The printed PDD (supabase/functions/_shared/printable.ts): an ordinary page looks the same afterwards, and of a page with traps nothing
// runs, even without the browser's own protection. Everything is made up.
//   NODE_PATH=<node_modules with playwright> DENO=<deno 2> node tools/ps-sync/tests/printable.cjs
const {chromium}=require('playwright'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const file=path.resolve(__dirname,'../../../supabase/functions/_shared/printable.ts'), hit='parent.ran=1,window.ran=1,top.ran=1';
const clean=list=>JSON.parse(execFileSync(process.env.DENO||'deno',['eval','--no-lock',`import {printable} from "${file}"; const a=JSON.parse(await new Response(Deno.stdin.readable).text()); console.log(JSON.stringify(a.map(h=>{const left={};return {html:printable(h,"https://pmo.riphah.edu.pk",left),left};})));`],{input:JSON.stringify(list),maxBuffer:1e9}).toString());
const TRAPS=[
  `<img src=x onerror="${hit}">`,`<IMG/SRC=x/ONERROR=${hit}>`,`<scr<script>x</script>ipt>${hit}</scr<script></script>ipt>`,`<script>${hit}</script >`,`<script src="https://example.org/x.js"></script>`,`<script>${hit}`,
  `<svg onload="${hit}"></svg>`,`<svg><script>${hit}</script></svg>`,`<svg><animate onbegin="${hit}" attributeName=x dur=1s></svg>`,`<iframe srcdoc="<script>${hit}</script>"></iframe>`,`<iframe src="javascript:${hit}"></iframe>`,
  `<details open ontoggle="${hit}">x</details>`,`<body onload="${hit}">`,`<body onpageshow="${hit}">`,`<input autofocus onfocus="${hit}">`,`<video><source onerror="${hit}"></video>`,`<object data="data:text/html,<script>${hit}</script>"></object>`,`<embed src="javascript:${hit}">`,
  `<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=${hit}&gt;">`,`<title></title><img src=x onerror="${hit}">`,`<title><img src=x onerror="${hit}">`,`<textarea></textarea><img src=x onerror="${hit}">`,`<textarea><img src=x onerror="${hit}"></textarea>`,
  `<img title='"><img src=x onerror=${hit}>'>`,`<p title="&quot;><img src=x onerror=${hit}>">x</p>`,`<p class='a" onclick="${hit}" onmouseover="${hit}'>x</p>`,`<style></style><img src=x onerror="${hit}">`,`<style><img src=x onerror="${hit}"></style>`,`<style>a{}</sty<b>le><img src=x onerror="${hit}"></style>`,
  `<xmp><p title="</xmp><img src=x onerror=${hit}>"></xmp>`,`<noscript><p title="</noscript><img src=x onerror=${hit}>"></noscript>`,`<!-- --!><img src=x onerror="${hit}"> -->`,`<!--><img src=x onerror="${hit}">-->`,`<!x y="><img src=x onerror=${hit}>">`,`<?php "><img src=x onerror="${hit}">`,
  `<template><script>${hit}</script></template>`,`<link rel=stylesheet href="javascript:${hit}">`,`<meta http-equiv=refresh content="0;url=javascript:${hit}">`,`<form action="javascript:${hit}"><input type=submit id=go></form>`,`<a id=go href="javascript:${hit}">go</a>`,`<a id=go href="jav&#x09;ascript:${hit}">go</a>`,
  `<img src="java&#115;cript:${hit}">`,`<p style="background:url(javascript:${hit})">x</p>`,`<\0script>${hit}</script>`,`<script\0>${hit}</script>`,`<img src="x" \0onerror="${hit}">`,`<img src=x onerror\n=\n"${hit}">`,`<table background="javascript:${hit}"><tr><td>x</table>`,`<base href="javascript:${hit}//"><a id=go href="x">go</a>`,
  `<İ><script>${hit}</script><img src=x onerror="${hit}">`, `İİİİİİİİ<script>${hit}</script>`,
];
const PLAIN=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>PDD &amp; plan</title><link rel="stylesheet" href="/css/print.css"><style>td{padding:4px} h1{color:navy}</style></head>
<body class="print" style="margin:20px"><!-- a note --><h1>PROJECT DESCRIPTION DOCUMENT</h1><div class='row'><img src="/images/logo.png" alt="Logo" width=90><b>İstanbul Lab</b> &lt;5 rooms&gt; &amp; 3 < 4</div>
<form action="/x"><table border=1><tr><th colspan="2">Items</th></tr><tr><td>Printer &nbsp; A3</td><td align="right">1,000,000</td></tr></table>
<input type="checkbox" checked> Growth <input type="text" value="Prof. &quot;Sample&quot;"> <textarea>Line one
line two</textarea><button>Approve</button></form><a href="https://example.org/x">A link</a><br/>The end</body></html>`;
(async()=>{
  const done=clean([PLAIN,...TRAPS]), b=await chromium.launch(), ctx=await b.newContext(), asked=[]; await ctx.route('**/*',r=>{asked.push(r.request().url());return r.fulfill({status:200,contentType:'text/plain',body:''});});
  const open=async html=>{const p=await ctx.newPage(); let errors=0; p.on('dialog',d=>d.dismiss()); await p.goto('https://portal.example/').catch(()=>{}); await p.setContent(html,{waitUntil:'load'}); const go=await p.$('#go'); if(go)await go.click({timeout:300,noWaitAfter:true}).catch(()=>errors++); await p.waitForTimeout(120); const r=await p.evaluate(()=>({ran:!!window.ran,text:document.body?.innerText??'',on:[...document.querySelectorAll('*')].flatMap(e=>[...e.attributes].filter(a=>/^on/i.test(a.name)).map(a=>a.name)),tags:[...new Set([...document.querySelectorAll('*')].map(e=>e.localName))]})).catch(()=>({ran:false,text:'',on:[],tags:[]})); await p.close(); return r;};
  const NAKED=h=>h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,''), all=async(list,f)=>{const out=[]; for(let i=0;i<list.length;i+=8)out.push(...await Promise.all(list.slice(i,i+8).map(f))); return out;};
  const raw=await all(TRAPS,h=>open(h)), after=await all(done.slice(1),d=>open(NAKED(d.html)));
  const armed=raw.filter(r=>r.ran).length; assert(armed>=25,`the traps are real: ${armed} of ${TRAPS.length} go off in the page as it was typed`);
  after.forEach((r,i)=>{assert.equal(r.ran,false,'ran: '+TRAPS[i]); assert.deepEqual(r.on,[],TRAPS[i]); assert(!r.tags.some(t=>['script','iframe','object','embed','svg','form','a','base','template'].includes(t)),TRAPS[i]+' → '+r.tags);});
  asked.length=0; const [x,y]=[await open(PLAIN),await open(NAKED(done[0].html))], flat=t=>t.replace(/\s+/g,' ').replace(' Approve','').trim();
  assert.equal(flat(y.text).replace('Line one line two',''),flat(x.text).replace('Line one line two','')); assert.match(y.text,/3 < 4/); assert.match(y.text,/Line one\nline two/);
  assert(asked.includes('https://pmo.riphah.edu.pk/images/logo.png')&&asked.includes('https://pmo.riphah.edu.pk/css/print.css'),'its pictures and styles are loaded from E-PDD'); assert.match(done[0].html,/^<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy"/);
  const t=Date.now(); clean(['<a title="'.repeat(300_000)]); clean(['<'.repeat(2_000_000)]); assert(Date.now()-t<6000,'quick also with nonsense');
  console.log(`${armed} of ${TRAPS.length} traps go off as typed, 0 after cleaning; an ordinary page keeps its words, pictures and styles\nPASS`); await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
