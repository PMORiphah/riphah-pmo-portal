// PMO Sync, the Chrome extension on the PMO's computer (tools/ps-sync), as the portal's pages see it. Every 30 minutes, while Chrome is
// open, it reads the PS Dashboard and E-PDD in the PMO's own sign-in and sends both here. Its portal.js answers these questions when the
// extension is in this very browser; everywhere else nobody answers and the pages simply follow what comes in.
import { useEffect, useRef } from "react";

let n = 0;
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = (action, site, wait) => new Promise((done) => {
  const id = ++n, end = (v) => { window.removeEventListener("message", on); clearTimeout(t); done(v); };
  const on = (e) => { if (e.source === window && e.origin === window.location.origin && e.data?.pmoSync === "answer" && e.data.id === id) end(e.data); };
  const t = setTimeout(end, wait, null);
  window.addEventListener("message", on);
  window.postMessage({ pmoSync: "ask", id, action, site }, window.location.origin);
});

/** Reads "ps" or "epdd" now and answers how it ended, {state: ok | key (not linked) | signin | error, message}; null: this browser has no PMO Sync. */
export async function readNow(site) {
  if (!("pmoSync" in document.documentElement.dataset)) return null;                        // the mark portal.js leaves
  let s = await ask("sync", site, 8000), silent = 0;
  if (!s) return { state: "error", message: "PMO Sync does not answer. Load this page again." };
  if (!s.linked) return { state: "key" };
  for (let i = 0; i < 180 && silent < 3 && s.running.includes(site); i++) { await nap(1000); const a = await ask("status", site, 5000); silent = a ? 0 : silent + 1; s = a || s; }
  if (s.running.includes(site)) return { state: "error", message: "It is still being read. What is new appears here by itself." };
  const own = s[site];      // read well, but it may not have reached the portal
  return !s.pmo || s.pmo.state === "ok" || ["signin", "error"].includes(own.state) ? own : { state: "error", message: s.pmo.message };
}

/** Once a minute, while the page is being looked at, asks whether there has been a new reading; then loads anew. */
export function useFollow(isNews, load) {
  const now = useRef(null); now.current = { isNews, load };
  useEffect(() => {
    let busy = false;
    const look = async () => {
      if (document.hidden || busy) return;
      busy = true;
      try { if (await now.current.isNews()) await now.current.load(); } catch { /* no answer: next minute */ }
      busy = false;
    };
    const t = setInterval(look, 60_000);
    return () => clearInterval(t);
  }, []);
}
