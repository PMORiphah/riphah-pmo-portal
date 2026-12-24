// Can the portal's backend (Supabase) be reached? Used by the "Under maintenance" notice (PMO, 24 Dec 2026: the
// database was paused and people only saw a sign-in that failed). A paused project loses its address, so the request
// itself fails; a project that is stopping or starting answers with a 5xx.
const SUPA_URL = "https://prmxkecomqqngvrmytcj.supabase.co";
const FLAG = "pmo-maintenance";   // sessionStorage: this tab is showing the notice

export const maintenanceOn = () => { try { return sessionStorage.getItem(FLAG) === "1"; } catch { return false; } };
export const setMaintenance = (on) => { try { on ? sessionStorage.setItem(FLAG, "1") : sessionStorage.removeItem(FLAG); } catch {} };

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
    const r = await ask(url);
    if (r.slow) return "unsure";
    return r.status >= 500 ? "down" : "up";
  } catch {}
  try { await ask(url, { mode: "no-cors" }); return "unsure"; } catch {}
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "unsure";
  try { const r = await ask(import.meta.env.BASE_URL + "favicon.svg?c=" + Date.now()); return r.ok ? "down" : "unsure"; }
  catch { return "unsure"; }
}
