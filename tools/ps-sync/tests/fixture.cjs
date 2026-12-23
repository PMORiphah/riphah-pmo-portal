'use strict';
// Fictional, deliberately paginated report. No PS system access.
module.exports=function page(filtered,scenario){
  const count=filtered?48:510;
  const columns=['#','PROJECT ID','DESCRIPTION','LAUNCH YEAR','BUDGET YEAR','TOTAL BUDGET','RELEASED','COMMITMENT','EXPENDITURE','AVAILABLE','PLANNED QTY','ACTUAL QTY','UTILIZATION %','STATUS'];
  if(scenario==='header')columns[5]='OTHER';
  const names=['📅 Fiscal Year','🏢 Company Code','💼 Profit Center','🧾 Cost Center','🏭 Plant','🗂 Project'];
  const filters=names.map((label,i)=>'<div class="ps-msel"><button class="ps-msel-btn" type="button">'+label+(filtered&&i===0?' (1)':'')+'</button>'+
    (i===0?'<div hidden id="years"><label><input type="checkbox" '+(filtered?'checked':'')+'>26-27</label><label><input type="checkbox">25-26</label></div>':'')+'</div>').join('');
  const rows=Array.from({length:count},(_,i)=>{
    const data=[i+1,'DEMO-'+String(i+1).padStart(4,'0'),'Synthetic project '+(i+1),'26-27','2026, 2027','12,345,678.90','8,000,000','1500000.50','5,000,000.00','1,499,999.50','—','—','62.5%','Healthy'];
    if(i===0)data[5]='9007199254740993.99';
    if(i===count-1){
      if(scenario==='rounded')data[6]='1.3M';
      if(scenario==='rounded-title')data[6]='<span title="PKR 1,312,345.67">1.3M</span>';
      if(scenario==='invalid')data[7]='—';
      if(scenario==='duplicate')data[1]='DEMO-0001';
      if(scenario==='broken')return '';
    }
    return '<tr>'+data.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  }).join('');
  const groups = [['category','By Functional Area'],['plant','By Plant'],['year','By Year'],['pivots','Cross-Tab Pivots']];
  const groupTabs=groups.map(([key,label])=>'<button class="ps-tab" onclick="document.getElementById(\'psTab-'+key+'\').hidden=false">'+label+'</button>').join('');
  const groupReports=groups.map(([key])=>{
    const header=key==='category'?'FUNCTIONAL AREA':key==='plant'?'PLANT':'YEAR';
    const amt=scenario==='rounded-summary'&&key==='year'?'2.4M':'2,400,000.33';
    const table='<table><thead><tr><th>'+header+'</th><th>PROJECTS</th><th>EXPENDITURE</th></tr></thead><tbody><tr><td>Demo</td><td>'+count+'</td><td>'+amt+'</td></tr></tbody></table>';
    return '<section id="psTab-'+key+'" hidden>'+table.repeat(key==='pivots'?2:1)+'</section>';
  }).join('');
  return '<!doctype html><meta charset="utf-8"><meta name="csrf-token" content="SECRET-CSRF"><title>Local PS test</title><input type="hidden" name="_token" value="SECRET-HIDDEN"><script>var psRows=Array.from({length:30},(_,i)=>({id:i,full:"1312345.67",api_token:"SECRET-JS"}));var cfg={"csrf_token":"SECRET-JS"};</script>'+filters+
  '<button type="button" class="ps-fbtn">Apply</button><span class="ps-alert-note">Based on '+(filtered?'the '+count+' projects matching your filters':'all '+count+' projects in the portfolio')+'</span>'+
  '<span class="ps-factive">23 Dec 2026</span><span class="ps-factive">Cached · Clear</span>'+
  '<div id="psTabs"><div class="ps-tab">📋 Project Details</div>'+groupTabs+'</div>'+groupReports+'<div id="detail" hidden><input id="psDetailSearch"><div class="ps-chip-filter on">All ('+count+')</div>'+
  '<table id="psDetailTable"><thead><tr>'+columns.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table><div id="psDetailPager"></div></div>'+
  `<script>
    const box=document.querySelector('input[type=checkbox]');
    const yearBtn=document.querySelector('.ps-msel-btn');
    yearBtn.onclick=()=>years.hidden=!years.hidden;
    box.onchange=()=>yearBtn.innerText='📅 Fiscal Year'+(box.checked?' (1)':'');
    document.querySelector('.ps-fbtn').onclick=()=>{if(box.checked)location.assign('/filter-ps-data')};
    const rows=[...document.querySelectorAll('#psDetailTable tbody tr')];
    function render(page){
      rows.forEach((r,i)=>r.hidden=Math.floor(i/25)!==page-1);
      const p=document.querySelector('#psDetailPager');
      p.innerHTML='Showing '+(page*25-24)+'–'+Math.min(page*25,${count})+' of ${count} <button>‹ Prev</button> Page '+page+' of ${Math.ceil(count/25)} <button id="next">Next ›</button>';
      document.querySelector('#next').onclick=()=>render(page+1);
    }
    document.querySelector('.ps-tab').onclick=()=>{detail.hidden=false;render(1)};
  </script>`;
};
