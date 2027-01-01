/* One reading of a paper at a time: this tab, the PCR and PRs tabs and PMO Review. A reading takes up to two minutes and goes on
   on the server when the page is left. Whoever comes back meanwhile waits for that same answer instead of paying for a second one. */
const beingRead = new Map();
export const isBeingRead = (key) => beingRead.has(key);
/** key: the paper · ask(): sends the request · saved(): when its reading was saved (a time, or nothing) · was: that time before.
 *  A request that ended without any answer (the connection was cut) may have been read all the same: the saved row tells. It is looked
 *  for as long as the reading can still be under way; then the error is thrown. Answers the reply, or { found:true } from the row alone. */
export function readOnce(key, ask, saved, was) {
  if (beingRead.has(key)) return beingRead.get(key);
  const run = (async () => {
    const t0 = Date.now(); let lost;
    try {
      const r = await ask();
      if (r && Object.keys(r).length) return r;                  // {} = cut off in the middle of the answer
      lost = new Error("The connection was lost.");
    } catch (e) { if (e.status || e.refusalShown) throw e; lost = e; }
    const until = Date.now() - t0 < 5_000 ? 0 : t0 + 140_000;    // ended at once: it hardly arrived, so one look is enough
    do {
      await new Promise((go) => setTimeout(go, 5_000));
      const at = await saved().catch(() => null);
      if (at && at !== was) return { ok:true, found:true };
    } while (Date.now() < until);
    throw lost;
  })();
  beingRead.set(key, run);
  run.finally(() => beingRead.delete(key)).catch(() => {});
  return run;
}
