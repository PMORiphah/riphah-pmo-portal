'use strict';
// Two invented sites that behave like the real ones: the PS Dashboard and the E-PDD portal, each behind its own sign-in cookie.
// Every name, number and file is made up. Words that start with SECRET- mark what must never leave the browser.
const PS_COLS=['#','PROJECT ID','DESCRIPTION','LAUNCH YEAR','BUDGET YEAR','TOTAL BUDGET','RELEASED','COMMITMENT','EXPENDITURE','AVAILABLE','PLANNED QTY','ACTUAL QTY','UTILIZATION %','STATUS'];

/** The PS report: all rows are in the page as the server sends it; PS's own script only turns the pages. how: ok | header | duplicate | short | partial | byScript | rounded | roundedExact */
function psPage({how='ok',count=510,cached=true,date='28 Dec 2026',shift=0}={}){
  const cols=[...PS_COLS]; if(how==='header')cols[5]='OTHER';
  const rows=Array.from({length:count},(_,i)=>{
    const id='DEMO-'+String(i+1).padStart(4,'0'), d=[i+1,id,'Invented project '+(i+1),'26-27','2026, 2027','12,345,679','8,000,000','1500000.50','5,000,000.00',(1499999+(i<3?shift:0)).toLocaleString('en'),'—','—','62.5%','Healthy'];
    if(i===0)d[5]='9007199254740993.99';
    if(i===count-1){if(how==='rounded'||how==='roundedExact')d[6]='1.3M';if(how==='duplicate')d[1]='DEMO-0001';if(how==='short')return '';}
    const own={project_id:id,description:d[2],total_budget:'12345678.9012',released_budget:how==='roundedExact'?'1312345.67':'8000000.0000'};
    return `<tr class="ps-row" onclick="psOpenProjectModal(${JSON.stringify(own).replaceAll('"','&quot;')})">${d.map(v=>`<td>${v}</td>`).join('')}</tr>`;
  }).join('\n');
  const sums=[['category','FUNCTIONAL AREA'],['plant','PLANT'],['year','YEAR'],['pivots','YEAR']].map(([k,h])=>`<section id="psTab-${k}" style="display:none">`+`<table><thead><tr><th>#</th><th>${h}</th><th>Projects</th><th>Expenditure</th></tr></thead><tbody><tr><td>1</td><td>Demo</td><td>${count}</td><td>2,400,000.33</td></tr></tbody></table>`.repeat(k==='pivots'?2:1)+'</section>').join('');
  const table=`<table id="psDetailTable"><thead><tr>${cols.map(n=>`<th>${n[0]+n.slice(1).toLowerCase()} <i>↕</i></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="csrf-token" content="SECRET-CSRF"><title>PS</title></head><body>
    <form><input type="hidden" name="_token" value="SECRET-HIDDEN"></form><script>window.psToken="SECRET-SCRIPT";</script>
    <span class="ps-alert-note">Based on ${how==='partial'?'the 40 projects matching your filters':`all ${count} projects in the portfolio`}</span>
    <span class="ps-factive">${date}</span><span class="ps-factive">${cached?'Cached · <a href="/ps-clear-cache" onclick="return confirm(\'Clear the PS dashboard cache?\')">Clear</a>':'Live Data'}</span>
    ${how==='byScript'?`<div id="room"></div><script>setTimeout(()=>{room.innerHTML=${JSON.stringify(table)};document.querySelectorAll('#psDetailTable tbody tr').forEach((r,i)=>{if(i>=25)r.style.display='none'})},300)</script>`:table}${sums}</body></html>`;
}

const FILES={general:'general',simple:'simpleprocurement'};
/** One PDD as E-PDD's list gives it: Laravel's columns, lists as JSON text, the submitter's personal file, secret mail links, and buttons. */
function pdd(id,{waiting=false,draft=false,status=draft?'Incomplete':waiting?'PMO Reviewer Approval Pending':'All Approved',name='Invented PDD '+id,total='1500000',changed='2026-12-20T09:00:00.000000Z'}={}){
  const at='https://pmo.riphah.edu.pk';
  return {id,pdd_number:'PDD-2027-'+id,project_name:name,project_description:'<p>A made-up &amp; harmless project</p>',campus:'G-7',project_type:2,cost_center:'Sample (Code:1197000)',date:'2026-12-01',
    opportunity:'A problem',project_proposed:'An opportunity',proposed_solution:'A solution',related_target:null,objectives:'<ul><li>One</li><li>Two</li></ul>',
    description_of_items:JSON.stringify(['Printer','Table']),unit:JSON.stringify(['1','1']),qty_in_req:JSON.stringify(['2','1']),unit_cost:JSON.stringify(['500000','500000']),total_cost:JSON.stringify(['1000000','500000']),
    grand_total:total,estimated_totalcost:total,currency:'pkr',deliverables_documents:JSON.stringify(['1','2']),
    general_title:JSON.stringify(['Deliverables']),general_file:JSON.stringify([`plan ${id}.pdf`]),simpleprocurement_title:JSON.stringify(['Quotation']),simpleprocurement_file:JSON.stringify([`quote_${id}.pdf`]),
    technical_experts:JSON.stringify(['Expert A']),technical_expert_emails:JSON.stringify(['expert@example.org']),technical_expert_contacts:JSON.stringify(['0000']),risks:JSON.stringify(['A risk']),project_impect:JSON.stringify(['Low']),
    success_criteria:'It works',strategictheme_title:JSON.stringify(['Growth']),strategictheme_checkbox:JSON.stringify(['1']),estimated_duration:'3 months',start_date:'2027-01-01',finish_date:'2027-03-31',
    status:`<span class="badge">${status}</span>`,pmoform_status:draft?1:waiting||/^(?:In Progress|.*(?:Head|Director|Manager|Reviewer) Approved)$/.test(status)?2:/^Not/.test(status)?0:3,computed_status_text:waiting?status:null,project_receiving:'2026-12-02 10:30:00',initiatedby:'Sample Person',created_at:'2026-12-01T08:00:00.000000Z',updated_at:changed,
    user_cnic:'SECRET-CNIC-FLAT',remember_token:'SECRET-TOKEN',
    user:{id:7,name:'Sample Person',designation:'Manager',email:'sample@example.org',strategic_unit:'Unit',cnic:'SECRET-CNIC',date_of_birth:'SECRET-BIRTH',father_name:'SECRET-FATHER',address:'SECRET-ADDRESS',mobile:'SECRET-MOBILE',family:[{name:'SECRET-FAMILY'}]},
    approvals:[{id:1,status:'approved',approval_token:'SECRET-APPROVAL',token_expires_at:'SECRET-EXPIRY',reason:null}],second_approvals:[],
    action:`<a href="${at}/approve-pdd/SECRET-APPROVE-${id}" class="btn">Approve</a> <a href="${at}/${waiting?'view-pmoform':'view-approvedpdd'}/${id}" class="btn">View</a> <a href="${at}/reject-pdd/${id}">Reject</a>`};
}
const viewPage=(id)=>`<!doctype html><html><head><meta name="csrf-token" content="SECRET-CSRF"></head><body><input type="text" name="su_head_name" class="x" value="Prof. Sample Head" readonly><input name="project_type_name" value="Budgeted Project">
  <p>SECRET-PAGE-TEXT personal data further up</p><h5>Approval History</h5><table><thead><tr><th>#</th><th>By</th><th>Date</th><th>Status</th><th>Cost</th><th>Reason</th></tr></thead><tbody>
  <tr><td>1</td><td><div class="fw-semibold">Sample Head</div><small>SU Head</small></td><td>02 Dec 2026</td><td>Approved</td><td>NULL</td><td><textarea>Good &amp; needed</textarea><table><tr><td>inner</td></tr></table></td></tr></tbody></table>
  <form><input type="hidden" name="_token" value="SECRET-HIDDEN"><button>Approve SECRET-FORM</button></form><script>var t="SECRET-SCRIPT"</script></body></html>`;
const printPage=(id)=>`<!doctype html><html><head><meta charset="utf-8"><meta name="csrf-token" content="SECRET-CSRF"><style>h1{color:navy}</style></head><body><h1>PROJECT DESCRIPTION DOCUMENT</h1><p>PDD ${id} – made up</p><script>window.print();var t="SECRET-SCRIPT"</script></body></html>`;

/** state: {ps:{in, …psPage options}, epdd:{in, waiting:[…], done:[…]}, log:[]}. Answers like the real sites; every request is written down. */
function answer(state,host,q){
  const u=new URL(q.url,'https://'+host), p=u.pathname, ps=host==='dashboards.riphah.edu.pk', s=ps?state.ps:state.epdd, cookie=(ps?'ps':'epdd')+'_session=in';
  state.log.push({host,method:q.method,path:p,query:u.search,cookie:q.headers.cookie||'',xhr:q.headers['x-requested-with']||''});
  const html=(body,more)=>({status:200,headers:{'content-type':'text/html; charset=UTF-8',...more},body}), to=l=>({status:302,headers:{location:l}});
  if(p==='/sign-me-in')return {status:302,headers:{location:ps?'/manage-psdashboard':'/dashboard','set-cookie':`${cookie}; Path=/; Secure; HttpOnly; SameSite=${ps?'Strict':'Lax'}`}};
  if(p==='/'||p==='/login')return html('<form>Sign in <input type="password"></form>');
  if(!s.in||!(q.headers.cookie||'').includes(cookie))return q.headers['x-requested-with']?{status:401,headers:{'content-type':'application/json'},body:'{"message":"Unauthenticated."}'}:to('https://'+host+(ps?'/login':'/'));
  if(ps){
    if(p==='/ps-clear-cache'){s.cached=false;s.cleared=(s.cleared||0)+1;return to('/manage-psdashboard');}
    if(p==='/manage-psdashboard'){const body=psPage(s);if(s.cached===false&&!s.neverCached)s.cached=true;return {...html(body),wait:s.slow||0};}      // PS keeps what it has just loaded
  }else{
    if(p==='/dashboard')return html('<title>PMO Info</title><h1>E-PDD</h1><a href="/manage-pmoform">Manage</a><a href="/all-records">All</a><a href="/approve-pdd/SECRET-APPROVE-1">x</a><a href="/logout">Logout</a><p>SECRET-PAGE-TEXT</p>');
    if(p==='/manage-pmoform'||p==='/Status-Pdd'||s.moved&&p===s.moved){
      if(!q.headers['x-requested-with'])return s.shut?to('/dashboard'):html('<h1>List</h1>');
      if(s.shut==='both'||s.shut===p)return s.shutBy===302?to('/dashboard'):{status:403,headers:{'content-type':'application/json'},body:'{}'};
      if(s.moved&&p==='/manage-pmoform')return {status:404,headers:{'content-type':'text/html'},body:'Not here'};
      if(s.forbidden)return {status:403,headers:{'content-type':'application/json'},body:'{}'};
      if(s.trouble==='page')return html('<h1>We are updating E-PDD. Back in ten minutes.</h1>');
      if(s.trouble==='error'&&p==='/manage-pmoform')return {status:200,headers:{'content-type':'application/json'},body:'{"draw":1,"recordsTotal":0,"recordsFiltered":0,"data":[],"error":"Too many connections"}'};
      const rows=p==='/Status-Pdd'?s.done:s.waiting, cut=s.cut?rows.slice(0,-1):rows;
      return {status:200,headers:{'content-type':'application/json'},body:JSON.stringify({draw:1,recordsTotal:rows.length,recordsFiltered:rows.length,data:cut})};
    }
    if(s.other&&/^\/(?:view-|pdd-dataprint|public)/.test(p))return html('<h1>My profile</h1><p>SECRET-PROFILE</p>');      // E-PDD shows another page than the one asked for
    if(s.away&&p.startsWith('/view-')&&p.endsWith('/'+s.away))return to('/manage-pmoform');                              // one PDD's page sends you back to the list
    let m; if((m=/^\/view-(?:approvedpdd|pmoform)\/(\d+)$/.exec(p)))return html(viewPage(m[1]));
    if((m=/^\/pdd-dataprint\/(\d+)$/.exec(p)))return html(printPage(m[1]));
    if(s.big&&decodeURIComponent(p).endsWith('/'+s.big))return {status:200,headers:{'content-type':'application/pdf','content-length':String(49*1024*1024)},body:'%PDF'};
    if(s.broken&&decodeURIComponent(p).endsWith('/'+s.broken))return {status:200,headers:{'content-type':'application/pdf','content-length':'5000'},body:'%PDF-1.4 the first part',cut:true};      // the line breaks in the middle
    if(/^\/public\/files\//.test(p))return {status:200,headers:{'content-type':'application/pdf'},body:'%PDF-1.4 made up '+p};
  }
  return {status:404,headers:{'content-type':'text/html'},body:'Not here'};
}
module.exports={answer,psPage,pdd,FILES};
