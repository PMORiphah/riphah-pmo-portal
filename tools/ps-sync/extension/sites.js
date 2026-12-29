'use strict';
// The three sites, what may be opened on them, and what is taken out before anything leaves this computer.
const PORTAL='https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/';
const SITE={ps:'https://dashboards.riphah.edu.pk',epdd:'https://pmo.riphah.edu.pk'};
const NAME={ps:'PS Dashboard',epdd:'E-PDD',pmo:'The PMO Portal'};
const HOME={ps:SITE.ps+'/manage-psdashboard',epdd:SITE.epdd+'/manage-pmoform',pmo:'https://pmoriphah.github.io/riphah-pmo-portal/'};
const LISTS={manage:'/manage-pmoform',status:'/Status-Pdd'}, PS_FRESH='/ps-clear-cache';
// Only these pages are ever opened, and only opened (GET). Approving, rejecting and saving are other addresses of E-PDD: they are
// not in this list and must never be. /ps-clear-cache is PS's own "Clear" link, which makes it load its report anew.
// The two lists stand here; should E-PDD move them, the portal names the new pages (rules.lists). A page named that way must be a plain page
// name without a number behind it, and must not sound like something that is done rather than looked at.
const LIST_PAGE=/^\/[A-Za-z][\w-]{2,60}$/, DOES=/approv|reject|delet|remov|destroy|sav|stor|updat|edit|creat|add|submit|send|mail|clear|reset|log|sign|auth|export|upload|verify|cancel|clos|discard|user|password/i;
const MAY_OPEN={
  ps:[/^\/manage-psdashboard$/,/^\/ps-clear-cache$/],
  epdd:[/^\/manage-pmoform$/,/^\/Status-Pdd$/,/^\/view-(?:approvedpdd|pmoform)\/[\w-]+$/,/^\/pdd-dataprint\/\d+$/,/^\/public\/files\/(?:general|simpleprocurement|construction|renovation)\/[^/]+$/],
};
function addressOf(site,where){
  const u=new URL(where,SITE[site]);
  if(u.origin!==SITE[site]||u.username||u.password||/%(?:2f|5c)/i.test(u.pathname)||!(MAY_OPEN[site].some(r=>r.test(u.pathname))||site==='epdd'&&LIST_PAGE.test(u.pathname)&&!DOES.test(u.pathname)))throw Error('Not an address this extension may open: '+u.pathname);
  return u;
}
/** The site a tab shows, once somebody is past its sign-in pages. */
function signedInAt(address){
  let u; try{u=new URL(address);}catch{return null;}
  const site=Object.keys(SITE).find(s=>SITE[s]===u.origin);
  return site&&!/^\/(?:$|user-login|login|sign-?in|log-?out|sign-?out|auth|google|password|register|verify)/i.test(u.pathname)?site:null;
}

// ── A PDD as E-PDD lists it. With each comes the personal file of the person who submitted it (CNIC, birth date, family, address)
//    and the secret links of the approval mails. Only these fields of the form go on, unchanged; the portal keeps the same list (pdd.ts).
const FORM=new Set(`id pdd_number serial_number date status pmoform_status computed_status_text created_at updated_at deleted_at initiatedby su_head strategic_unit campus
  campus_id cost_center project_name project_description project_type project_receiving project_proposed project_impect opportunity proposed_solution
  related_target objectives description_of_items unit qty_in_req unit_cost total_cost grand_total currency estimated_totalcost estimated_duration
  start_date finish_date deliverables_documents general_title general_file simpleprocurement_title simpleprocurement_file construction_title
  construction_file renovation_title renovation_file stakeholders technical_experts technical_expert_emails technical_expert_contacts risks
  success_criteria strategictheme_title strategictheme_checkbox strategicpriorities_title strategicpriorities_checkbox pmo_done pmo_verify pmodata_save
  pmopdd_status pmoproject_id pmoproject_status pmoinstruction_pdd pmoinstruction_remarks pmoinstruction_status pro_pln_date sap_checkbox`.split(/\s+/));
const plain=v=>v===null||['string','number','boolean'].includes(typeof v);
function cleanPdd(row){
  const {user,action}=row, u=user??{}, only=v=>plain(v)?v??null:null, out=Object.fromEntries(Object.entries(row).filter(([k,v])=>FORM.has(k)&&(plain(v)||Array.isArray(v)&&v.every(plain))));
  out.user={name:only(u.name),designation:only(u.designation),email:only(u.email),strategic_unit:only(u.strategic_unit)};
  // Of its buttons only the address of the page to look at the PDD.
  for(const m of String(action??'').matchAll(/href=\\?["']([^"'\\]+)/g)){
    try{const u=addressOf('epdd',m[1].trim()); if(/^\/view-/.test(u.pathname)){out.action='href="'+u.origin+u.pathname+'"';break;}}catch{ /* another button */ }
  }
  return out;
}

// ── Pages. Scripts, hidden fields and anything that has to do with signing in stay here.
const SECRET=/((?:csrf|xsrf|_token|password|secret|authorization|bearer|api[_-]?key|session)[\w-]*["']?\s*[:=,]\s*(?:content=)?["'])[^"']*/gi;
const TAG=/<\/?[a-z][\w-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi;                                // the page's code; what it says in words is left as it is
function bare(html,forPrint=false){
  const s=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<script\b[\s\S]*?<\/script\s*>/gi,'').replace(/<input\b[^>]*\btype\s*=\s*["']?(?:hidden|password)\b[^>]*>/gi,'').replace(/<meta\b(?![^>]*charset)[^>]*>/gi,'');
  if(forPrint)return s;
  return s.replace(/<(style|svg|noscript|iframe)\b[\s\S]*?<\/\1\s*>/gi,'').replace(/<(?:link|img)\b[^>]*>/gi,'').replace(TAG,t=>t.replace(SECRET,'$1removed')).replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]*/g,'removed');
}
/** Only what a page says: of its tags the names and classes stay, so it is still a table, but no links, values or other attributes. */
const wordsOnly=html=>html.replace(/<style\b[\s\S]*?<\/style\s*>/gi,'')
  .replace(/<(\/?[a-z][\w-]*)(?![\w-])((?:"[^"]*"|'[^']*'|[^'">])*)>/gi,(_,tag,more)=>{const c=more.match(/\sclass\s*=\s*(["'])([\w -]*)\1/i)?.[2];return '<'+tag+(c?` class="${c}"`:'')+'>';})
  .replace(/<(?=[a-z/!?])(?!\/?[a-z][\w-]*(?: class="[\w -]*")?>)[^>]*>?/gi,'');                    // a tag that is not well formed
/** Of the page that shows one PDD: its unit head, its project type, and the table with the approval history. */
function approvalPart(html){
  const field=n=>{const m=html.match(new RegExp('name="'+n+'"[^>]*?value="[^"]*"','i'));return m?'<input '+m[0]+'>':'';};
  const page=bare(html,true), start=page.indexOf('Approval History'), tag=/<(\/?)table\b/gi; let m,depth=0,from=-1,to=-1; tag.lastIndex=Math.max(start,0);
  while(start>=0&&(m=tag.exec(page))){if(m[1]&&!depth)continue; if(from<0)from=m.index; depth+=m[1]?-1:1; if(!depth){to=m.index;break;}}
  if(from>=0&&to<0){const n=page.slice(from).search(/<\/table|<form\b|<h[1-6]\b/i);to=from+(n>0?n:400_000);}       // never closed: up to the next form or heading
  // no approvals yet: a table further down, below the next form, is something else (the approvers' names are what marks the right one)
  const part=from<0?'':page.slice(from,to), other=/<form\b/i.test(page.slice(page.lastIndexOf('Approval History',from),from))&&!part.includes('fw-semibold');
  return field('su_head_name')+field('project_type_name')+(start<0?'':'Approval History'+(!part||other?'':wordsOnly(part)+'</table>'));
}
/** What a page is, when it is not the one that was asked for: its title and the names of the pages it links to. No other word of it. */
const outlineOf=html=>({title:(/<title[^>]*>([^<]{0,120})/i.exec(html)?.[1]||'').trim(),length:html.length,rows:(html.match(/<tr\b/gi)||[]).length,
  pages:[...new Set([...html.matchAll(/href\s*=\s*["']([^"'#?]{1,200})/gi)].map(m=>{try{const u=new URL(m[1],SITE.epdd);return Object.values(SITE).includes(u.origin)&&LIST_PAGE.test(u.pathname)?u.pathname:'';}catch{return '';}}).filter(Boolean))].slice(0,60)});
const isSignIn=html=>/type\s*=\s*["']?password\b|g-recaptcha|accounts\.google\.com|\/auth\/google/i.test(html);
