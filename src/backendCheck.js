// Can the portal's backend (Supabase) be reached? Used by the "Under maintenance" notice (PMO, 24 Dec 2026: the
// database was paused and people only saw a sign-in that failed). A paused project loses its address, so the request
// itself fails; a project that is stopping or starting answers with a 5xx.
const SUPA_URL = "https://prmxkecomqqngvrmytcj.supabase.co";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBybXhrZWNvbXFxbmd2cm15dGNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0MDUxNzAsImV4cCI6MjA5Nzk4MTE3MH0.4MtGQqpuv9DdPOdoyKTh-RbHG9JAgTV94TJW74apAw8";   // the public key, as in auth.js
const FLAG = "pmo-maintenance";   // sessionStorage: "1" this tab shows the notice, "0" the database answered this tab

// true = a known outage: everyone gets the notice at once, whatever their network makes of the missing address, until
// the database really answers. Set it back to false after the restore; the check below then works on its own.
export const KNOWN_OUTAGE = false;   // since the restore (28 Dec 2026)

export const maintenanceOn = () => { try { const f = sessionStorage.getItem(FLAG); return KNOWN_OUTAGE ? f !== "0" : f === "1"; } catch { return KNOWN_OUTAGE; } };
export const setMaintenance = (on) => { try { sessionStorage.setItem(FLAG, on ? "1" : "0"); } catch {} };

const ask = async (url, opts) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { return await fetch(url, { cache: "no-store", credentials: "omit", ...opts, signal: c.signal }); }
  catch (e) { if (c.signal.aborted) return { slow: true }; throw e; }
  finally { clearTimeout(t); }
};

/** "up" it answers · "down" it cannot be reached or answers 5xx, while this site itself loads · "unsure" anything else
    (slow, no internet on this device, an answer the browser may not read). Never "down" on a guess. */
export async function backendState() {
  const url = SUPA_URL + "/auth/v1/health";
  try {
    const r = await ask(url, { headers: { apikey: SUPA_KEY } });
    if (r.slow) return "unsure";
    if (r.status >= 500) return "down";
    // a real answer is JSON; a network's own block or sign-in page is not
    return /json/i.test(r.headers.get("content-type") || "") ? "up" : "unsure";
  } catch {}
  try { await ask(url, { mode: "no-cors" }); return "unsure"; } catch {}
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "unsure";
  try { const r = await ask(import.meta.env.BASE_URL + "favicon.svg?c=" + Date.now()); return r.ok ? "down" : "unsure"; }
  catch { return "unsure"; }
}
