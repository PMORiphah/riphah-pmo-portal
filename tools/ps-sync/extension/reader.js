// Runs in the extension's isolated world on the two PS report pages only.
// Interact with report controls just like a user. Never access authentication fields.
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const visible = e => !!e?.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const text = e => clean(e?.innerText);
  const num = s => Number(s.replaceAll(',', ''));
  function requireThat(ok, msg) { if (!ok) throw Error(msg); }
  const source = 'https://dashboards.riphah.edu.pk';
  const paths = {base:'/manage-psdashboard', filtered:'/filter-ps-data'};
  const cols = ['#','PROJECT ID','DESCRIPTION','LAUNCH YEAR','BUDGET YEAR','TOTAL BUDGET',
    'RELEASED','COMMITMENT','EXPENDITURE','AVAILABLE','PLANNED QTY','ACTUAL QTY','UTILIZATION %','STATUS'];
  const money = ['total_budget','released_budget','commitment','expenditure','available_budget'];
  const missing = /^(?:[-–—]|N\/A)?$/i;
  const nap = n => new Promise(resolve=>setTimeout(resolve,n));
  async function until(fn, msg, wait=4000) {
    const limit=Date.now()+wait;
    do { const x=fn(); if(x) return x; await nap(80); } while(Date.now()<limit);
    throw Error(msg);
  }
  function decimal(raw, currency=false) {
    let s=clean(raw).replace(/−/g,'-');
    if(currency) s=s.replace(/^(?:PKR|Rs\.?)\s*/i,'').replace(/\s*PKR$/i,'');
    if (/^\(.+\)$/.test(s)) s='-'+s.slice(1,-1).trim();
    if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d+)?$/.test(s)) return null;
    s=s.replaceAll(',','').replace(/^(-?)0+(?=\d)/,'$1');
    if(s.replace(/[-.]/g,'').length>30 || (s.split('.')[1]||'').length>8) return null;
    return s;
  }
  // PS shows large amounts shortened ("2.73B"). The exact figure is taken from the cell only when PS itself carries it
  // (a tooltip, a sort value or another attribute) and it rounds to what is shown; it is never guessed.
  const UNIT={k:1e3,thousand:1e3,lakh:1e5,lac:1e5,m:1e6,mn:1e6,million:1e6,crore:1e7,cr:1e7,b:1e9,bn:1e9,billion:1e9};
  function short(raw) {
    const m=clean(raw).replace(/−/g,'-').replace(/^(?:PKR|Rs\.?)\s*/i,'').replace(/\s*(?:PKR|Rs\.?)$/i,'').match(/^(\()?(-?[\d,]+(?:\.(\d+))?)\s*([a-z]+)\.?\)?$/i);
    const unit=m&&UNIT[m[4].toLowerCase()];
    if(!unit)return null;
    return {value:Number(m[2].replaceAll(',',''))*unit*(m[1]?-1:1),slack:unit*10**-(m[3]||'').length*0.51};
  }
  function exactIn(cell,shown) {
    for(const e of [cell,...cell.querySelectorAll('*')]) for(const a of e.attributes) {
      if(/^(?:class|style|id|colspan|rowspan|href|src)$/i.test(a.name))continue;
      for(const piece of [a.value,...(a.value.match(/-?\d[\d,]*(?:\.\d+)?/g)||[])]) {
        const v=decimal(piece,true);
        if(v!==null&&Math.abs(Number(v)-shown.value)<=shown.slack&&!/^-?\d{1,3}(?:\.\d{1,2})?$/.test(v))return v;
      }
    }
    return null;
  }
  function filters(applied) {
    const buttons=$$('.ps-msel-btn').filter(visible);
    requireThat(buttons.length===6, 'The PS filter toolbar has changed.');
    ['Fiscal Year','Company Code','Profit Center','Cost Center','Plant','Project'].forEach((name,i)=>{
      const label=text(buttons[i]).replace(/^[^a-z]+/i,'').replace(/\s+/g,'');
      requireThat(label===name.replaceAll(' ','')+(i===0&&applied?'(1)':''), 'Unexpected PS filter selection. Run the check again.');
    });
    return buttons[0];
  }
  async function selectOrVerify(year,verify) {
    const btn=filters(verify);
    btn.click();
    const boxes=await until(()=> {
      const list=$$('input[type="checkbox"]',btn.closest('.ps-msel')).filter(e=>visible(e.parentElement));
      return list.length && list;
    },'The PS year list is unavailable.');
    const candidate=boxes.find(e=>text(e.closest('label'))===year);
    requireThat(candidate,'The requested fiscal year is unavailable.');
    if (!verify && !candidate.checked) candidate.click();
    requireThat(candidate.checked && boxes.filter(e=>e.checked).length===1,'The selected year does not match.');
    btn.click();
    filters(true);
  }
  function counts(scope) {
    const note=text($('.ps-alert-note'));
    const match=note.match(scope==='all'?/^Based on all ([\d,]+) projects? in the portfolio/i:/^Based on the ([\d,]+) projects? matching your filters/i);
    requireThat(match && num(match[1])>0 && num(match[1])<=10000,'A nonempty PS portfolio count could not be verified.');
    return num(match[1]);
  }
  function pager() {
    const p=text($('#psDetailPager'));
    const span=p.match(/Showing\s+([\d,]+)\s*[-–—]\s*([\d,]+)\s+of\s+([\d,]+)/i);
    const pages=p.match(/Page\s+([\d,]+)\s+of\s+([\d,]+)/i);
    if (!span || !pages) return null;
    return [...span.slice(1),...pages.slice(1)].map(num);
  }
  function readRow(row, summary) {
    const cells=[...row.cells];
    requireThat(cells.length===cols.length && cells.every(visible), 'PS has an incomplete or hidden column.');
    const fields=cells.map(text);
    const [,id,desc,launch,years]=fields;
    requireThat(id && !missing.test(id) && id.length<=100 && !/[\u2026]/.test(id),'Missing or invalid project ID.');
    requireThat(desc && desc.length<=1000 && launch.length<=45 && years.length<=250 && fields[13].length<=100,'A PS field is missing or too long.');
    const rec={project_id:id,description:desc,launch_year:launch,budget_year:years};
    for(let j=0;j<money.length;j++) {
      rec[money[j]]=amountOrIssue(fields[j+5],summary,cells[j+5]);
      if(rec[money[j]]===null)(rec.shown||={})[money[j]]=fields[j+5].slice(0,60);
    }
    // Quantities and percentages are display strings, never substitute them for financial amounts.
    for(const [i,key] of [[10,'planned_qty'],[11,'actual_qty'],[12,'utilization_display']]) {
      requireThat(fields[i].length<=65,'Unexpected quantity or percentage format.');
      rec[key]=missing.test(fields[i])?null:fields[i];
    }
    rec.status=fields[13]||null;
    return rec;
  }
  async function reportTables(summary) {
    const results=[];
    const moneyCols=['TOTAL BUDGET','RELEASED','RELEASED BUDGET','COMMITMENT','EXPENDITURE','AVAILABLE','AVAILABLE BUDGET'];
    const allowed=['#','FUNCTIONAL AREA','YEAR','PLANT','FISCAL YEAR','PROJECTS','RELEASED %','UTILIZATION','UTILIZATION %','BAR','BUDGET BAR',...moneyCols];
    for(const [view,label] of [['category','By Functional Area'],['plant','By Plant'],['year','By Year'],['pivots','Cross-Tab Pivots']]){
      const tab=$$('#psTabs .ps-tab').find(t=>text(t).includes(label));
      requireThat(visible(tab),'A requested breakdown tab is missing.');
      tab.click();
      const tables=await until(()=>{
        const shown=$$('#psTab-'+view+' table').filter(visible);
        return shown.length>= (view==='pivots'?2:1)&&shown;
      },'A breakdown table was unavailable. Check PS or switch to projects only.');
      for(const table of tables){
        const [head,...body]=[...table.rows].filter(visible);
        requireThat(head && body.length,'A breakdown table is empty.');
        const names=[...head.cells].map(c=>text(c).toUpperCase().replace(/[^A-Z#% ]/g,'').trim());
        requireThat(names.includes('PROJECTS') && names.includes('EXPENDITURE') && names.every(n=>allowed.includes(n)), 'A breakdown column changed. Check PS or switch to projects only.');
        const keep=names.map((n,i)=>[n,i]).filter(([n])=>!['#','BAR','BUDGET BAR'].includes(n));
        const columns=keep.map(([n])=>n);
        const rows=body.map(r=>{
          const cells=[...r.cells].flatMap(c=>[text(c),...Array(c.colSpan-1).fill('')]);
          const cellOf=[...r.cells].flatMap(c=>[c,...Array(c.colSpan-1).fill(null)]);
          requireThat(cells.length===names.length,'A breakdown row is incomplete.');
          return keep.map(([n,i])=>{
            const value=cells[i];
            requireThat(value.length<=200,'A breakdown value is too long.');
            if(moneyCols.includes(n))return amountOrIssue(value,null,cellOf[i])??value;
            if(n==='PROJECTS')requireThat(/^[\d,]+$/.test(value),'Missing project count in a breakdown.');
            return value;
          });
        });
        results.push({view,columns,rows});
      }
    }
    return results;
  }
  function amountOrIssue(s,summary,cell) {
    let value=decimal(s,true);
    const abbreviated=value===null&&short(s);
    if(abbreviated&&cell)value=exactIn(cell,abbreviated);
    if(value===null&&summary){
      if(/\d\s*(?:k|m|b|bn|mn|million|billion|crore|lakh)(?:\s*(?:PKR|Rs\.?))?\)?$/i.test(s))summary.rounded++;
      else summary.invalid++;
    }
    return value;
  }
  async function capture(scope,includeTables) {
    const base=scope==='all';
    if(base) filters(false); else await selectOrVerify(scope,true);
    const expected=counts(scope);
    const tab=$$('#psTabs .ps-tab').find(t=>text(t).includes('Project Details'));
    requireThat(visible(tab),'The Project Details tab is unavailable.');
    tab.click();
    const table=await until(()=>visible($('#psDetailTable'))&&pager()&&$('#psDetailTable'),'PS did not display its project table and page count.');
    const headers=[...table.rows[0].cells].map(c=>text(c).toUpperCase().replace(/[^A-Z#% ]/g,'').trim());
    requireThat(headers.join('|')===cols.join('|'),'PS column labels changed. Check the Project Details headings.');
    const projects=[], seen=new Set(), summary={count:expected,pages:pager()[4],rounded:0,invalid:0};
    const mark=$$('.ps-factive').filter(visible).map(text);
    const report={date_label:mark.find(s=>/^\d{1,2} [A-Za-z]{3} \d{4}$/.test(s))||null,
      mode:mark.some(s=>/Cached/i.test(s))?'cached':mark.some(s=>/Live Data/i.test(s))?'live':'unknown'};
    requireThat(summary.pages>0&&summary.pages<=400,'PS pagination is outside the supported range.');
    for(let page=1;page<=summary.pages;page++){
      const [first,last,total,current,nPages]=pager()||[];
      const all=text($('.ps-chip-filter.on')).match(/^All\s*\(([\d,]+)\)$/i);
      requireThat(all&&num(all[1])===expected && $('#psDetailSearch')?.value==='' && counts(scope)===expected, 'The project list is filtered or changed.');
      filters(!base);
      requireThat(current===page && first===projects.length+1 && total===expected && nPages===summary.pages && last<=total && last>=first, 'PS page range is incomplete or changed.');
      const rows=[...table.tBodies].flatMap(b=>[...b.rows]).filter(visible);
      requireThat(rows.length===last-first+1,'The displayed row count does not match the pager.');
      for(const row of rows) {
        requireThat(num(text(row.cells[0]))===projects.length+1,'PS row numbering is incomplete or out of sequence.');
        const record=readRow(row,summary);
        const id=record.project_id.toUpperCase();
        requireThat(!seen.has(id),'PS returned a duplicate project ID. Review the mapping before import.');
        seen.add(id);
        projects.push(record);
      }
      if(page<summary.pages){
        const next=$$('#psDetailPager button').find(b=>/Next/i.test(text(b)));
        requireThat(visible(next)&&!next.disabled,'PS stopped before the last page.');
        next.click();
        await until(()=>pager()?.[3]===page+1,'PS did not load the next page.');
      }
    }
    requireThat(projects.length===expected,'The final PS count is incomplete.');
    // The summary tables are extra: if one cannot be read, the projects still go and the reason is noted.
    let breakdowns=[];
    if(includeTables){ try{breakdowns=await reportTables(summary);}catch(e){report.tables_note=e.message;} tab.click(); }
    summary.tables=breakdowns.length;
    requireThat(counts(scope)===expected,'The PS report changed during collection.');
    return {ok:true,summary,report,projects,breakdowns};
  }
  // A copy of the report page as PS built it, so the PMO can see where PS keeps the full figures. Everything to do with
  // signing in is taken out: hidden and password fields, tokens, cookies are never read.
  const SECRET=/csrf|xsrf|_token|password|passwd|secret|authorization|bearer|api[_-]?key|session/i;
  function scrub(s) {
    return s.replace(/((?:csrf|xsrf|_token|password|secret|authorization|bearer|api[_-]?key|session)[\w-]*["']?\s*[:=,]\s*(?:content=)?["'])[^"']*/gi,'$1removed')
      .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]*/g,'removed');
  }
  function pageCopy() {
    const root=document.documentElement.cloneNode(true);
    root.querySelectorAll('style,link,svg,canvas,iframe,noscript,video,audio').forEach(e=>e.remove());
    root.querySelectorAll('img').forEach(e=>e.removeAttribute('src'));
    root.querySelectorAll('input[type=hidden],input[type=password],meta').forEach(e=>e.remove());
    root.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes])if(SECRET.test(a.name)||a.value.startsWith('data:'))e.removeAttribute(a.name);});
    const html=scrub(root.outerHTML);
    return {path:location.pathname,title:document.title,length:html.length,html:html.slice(0,12_000_000)};
  }
  globalThis.runPsReader = async (action,scope,includeTables)=>{
    try{
      requireThat(window===window.top && location.origin===source,'Use the Riphah PS Dashboard.');
      requireThat(scope==='all'||/^\d{2}-\d{2}$/.test(scope),'Invalid report scope.');
      requireThat(action==='page'||location.pathname===(action==='read'&&scope!=='all'?paths.filtered:paths.base),'Unexpected PS report address.');
      if(action==='apply'){
        requireThat(scope!=='all','Choose a fiscal year.');
        await selectOrVerify(scope,false);
        const apply=$$('button.ps-fbtn').find(e=>text(e)==='Apply');
        requireThat(visible(apply)&&!apply.disabled,'PS Apply button unavailable.');
        // Return before the normal PS form navigates away from this document.
        setTimeout(()=>apply.click(),120);
        return {ok:true};
      }
      if(action==='page')return {ok:true,page:pageCopy()};
      return await capture(scope,includeTables);
    }catch(e){return {ok:false,message:e instanceof TypeError?'PS layout changed. Review the project table.':e.message};}
  };
})();
