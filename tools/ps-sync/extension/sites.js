'use strict';
// The three sites, what may be opened on them, and what is taken out before anything leaves this computer.
const PORTAL='https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/';
const SITE={ps:'https://dashboards.riphah.edu.pk',epdd:'https://pmo.riphah.edu.pk'};
const NAME={ps:'PS Dashboard',epdd:'E-PDD',pmo:'The PMO Portal'};
const HOME={ps:SITE.ps+'/manage-psdashboard',epdd:SITE.epdd+'/manage-pmoform',pmo:'https://pmoriphah.github.io/riphah-pmo-portal/'};
const LISTS={manage:'/manage-pmoform',status:'/Status-Pdd'}, PS_FRESH='/ps-clear-cache';
// Only these pages are ever opened, and only opened (GET). Approving, rejecting and saving are other addresses of E-PDD: they are
// not in this list and must never be. /ps-clear-cache is PS's own "Clear" link, which makes it load its report anew.
const MAY_OPEN={
  ps:[/^\/manage-psdashboard$/,/^\/ps-clear-cache$/],
  epdd:[/^\/manage-pmoform$/,/^\/Status-Pdd$/,/^\/view-(?:approvedpdd|pmoform)\/[\w-]+$/,/^\/pdd-dataprint\/\d+$/,/^\/public\/files\/(?:general|simpleprocurement|construction|renovation)\/[^/]+$/],
};
function addressOf(site,where){
  const u=new URL(where,SITE[site]);
  if(u.origin!==SITE[site]||u.username||!MAY_OPEN[site].some(r=>r.test(u.pathname)))throw Error('Not an address this extension may open: '+u.pathname);
  return u;
}
/** The site a tab shows, once somebody is past its sign-in pages. */
function signedInAt(address){
  let u; try{u=new URL(address);}catch{return null;}
  const site=Object.keys(SITE).find(s=>SITE[s]===u.origin);
  return site&&!/^\/(?:$|user-login|login|sign-?in|log-?out|sign-?out|auth|google|password|register|verify)/i.test(u.pathname)?site:null;
}

// ── A PDD as E-PDD lists it. With each comes the personal file of the person who submitted it (CNIC, birth date, family, address)
//    and the secret links of the approval mails. Only plain fields of the form itself go on, unchanged.
const PERSONAL=/cnic|passport|birth|\bdob\b|father|mother|spouse|address|phone|mobile|token|password/i;
const plain=v=>v===null||['string','number','boolean'].includes(typeof v);
const flat=o=>Object.fromEntries(Object.entries(o??{}).filter(([k,v])=>!PERSONAL.test(k)&&(plain(v)||Array.isArray(v)&&v.every(plain))));
function cleanPdd(row){
  const {user,action,approvals,second_approvals,...form}=row, u=user??{}, out=flat(form), only=v=>plain(v)?v??null:null;
  out.user={name:only(u.name),designation:only(u.designation),email:only(u.email),strategic_unit:only(u.strategic_unit)};
  if(Array.isArray(approvals))out.approvals=approvals.map(flat);
  if(Array.isArray(second_approvals))out.second_approvals=second_approvals.map(flat);
  // Of its buttons only the address of the page to look at the PDD.
  for(const m of String(action??'').matchAll(/href=\\?["']([^"'\\]+)/g)){
    try{const u=addressOf('epdd',m[1].trim()); if(/^\/view-/.test(u.pathname)){out.action='href="'+u.origin+u.pathname+'"';break;}}catch{ /* another button */ }
  }
  return out;
}

// ── Pages. Scripts, hidden fields and anything that has to do with signing in stay here.
const SECRET=/((?:csrf|xsrf|_token|password|secret|authorization|bearer|api[_-]?key|session)[\w-]*["']?\s*[:=,]\s*(?:content=)?["'])[^"']*/gi;
function bare(html,forPrint=false){
  const s=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<script\b[\s\S]*?<\/script\s*>/gi,'').replace(/<input\b[^>]*\btype\s*=\s*["']?(?:hidden|password)\b[^>]*>/gi,'').replace(/<meta\b(?![^>]*charset)[^>]*>/gi,'');
  if(forPrint)return s;
  return s.replace(/<(style|svg|noscript|iframe)\b[\s\S]*?<\/\1\s*>/gi,'').replace(/<(?:link|img)\b[^>]*>/gi,'').replace(SECRET,'$1removed').replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]*/g,'removed');
}
/** Of the page that shows one PDD: its unit head, its project type, and the table with the approval history. */
function approvalPart(html){
  const field=n=>{const m=html.match(new RegExp('name="'+n+'"[^>]*?value="[^"]*"','i'));return m?'<input '+m[0]+'>':'';};
  const at=html.indexOf('Approval History'); let table='';
  if(at>=0){
    const tag=/<(\/?)table\b/gi; let m,depth=0; tag.lastIndex=at; table=html.slice(at,at+400_000);
    while((m=tag.exec(html))){if(m[1]&&!depth)continue; depth+=m[1]?-1:1; if(!depth){table=html.slice(at,html.indexOf('>',m.index)+1);break;}}
  }
  return field('su_head_name')+field('project_type_name')+bare(table,true);
}
const isSignIn=html=>/type\s*=\s*["']?password\b|g-recaptcha|accounts\.google\.com|\/auth\/google/i.test(html);
