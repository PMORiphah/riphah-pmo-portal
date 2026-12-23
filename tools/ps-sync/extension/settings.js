'use strict';
const PINNED_ENDPOINT = 'https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/ps-intake';
const PS_HOME = 'https://dashboards.riphah.edu.pk';
const DEFAULT_SCOPE = 'all';
const PS_BASE = PS_HOME+'/manage-psdashboard';
const PS_FILTERED = PS_HOME+'/filter-ps-data';
const SETTINGS = {url:PINNED_ENDPOINT,scope:DEFAULT_SCOPE,interval:60,includeTables:true};
function assertEndpoint(value){
  if(value!==PINNED_ENDPOINT)throw Error('The destination must match the configured PMO intake function.');
  return new URL(PINNED_ENDPOINT);
}
function intakeKey(value){
  let secret=value.trim();
  if(/^https?:/i.test(secret)){
    try {
      const u=new URL(secret);
      if(u.origin+u.pathname!==PINNED_ENDPOINT || u.username || u.password || u.hash || [...u.searchParams.keys()].join(',')!=='key') throw Error();
      secret=u.searchParams.get('key')||'';
    }catch {throw Error('Use the designated PMO intake link or its key only.');}
  }
  if(!/^[A-Za-z0-9._~+\/=\-]{24,2048}$/.test(secret))throw Error('Enter a valid PMO intake key, at least 24 characters.');
  return secret;
}
function scopeLabel(scope){return scope==='all'?'All fiscal years':'FY 20'+scope;}
