// How the portal keeps badges and open pages up to date without loading whole lists again and again (the database's outgoing traffic is
// limited). A check asks one small question first, how many rows there are and which is the newest, and loads only when the answer moved.
// Nothing is asked while the tab is hidden; a check that fails changes nothing and is asked again the next time.
const NET = 30 * 60_000;                                            // after this long a list is loaded whole again, whatever the question says
const frozen = () => !!window.__PMO_SIM__;                          // the Simulation: one copy of the data, recorded as whole lists, and nothing new can come

/** Looks now (unless now is false), then every ms while the page is being looked at, and when the person comes back to it. Answers how to stop it. */
export function whileSeen(look, ms, { now = true } = {}) {
  let since = 0;                                                    // one look at a time; one that hangs (a laptop that slept) does not block the rest
  const go = async () => { if (Date.now() - since < 120_000) return; const mine = since = Date.now(); try { await look(); } catch { /* next time */ } if (since === mine) since = 0; };
  const seen = () => { if (!document.hidden) go(); };
  if (now) go();
  const t = setInterval(seen, ms); document.addEventListener("visibilitychange", seen);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", seen); };
}

/** Only the number of rows. path: a list without order or limit. */
export async function countOf(supa, session, path) {
  const n = frozen() ? null : (await supa(`${path}&limit=1`, { counted: true }, session.access_token)).count;
  if (n != null) return n;
  const r = await supa(path, {}, session.access_token);
  return Array.isArray(r) ? r.length : 0;
}

/** A whole list, however long: Supabase gives at most 1,000 rows at a time. path names a fixed order. */
export async function wholeList(supa, session, path) {
  const rows = [];
  for (;;) {
    const r = await supa(`${path}&limit=1000&offset=${rows.length}`, {}, session.access_token);
    if (!Array.isArray(r)) return rows;
    rows.push(...r);
    if (r.length < 1000) return rows;
  }
}

/** The small question about a list: { count, newest }. A row added, taken away or stamped again moves one of the two. */
export async function askNewest(supa, session, path, stamp) {
  if (frozen()) return { count: null, newest: null };
  const [table, q] = path.split("?"), only = q.split("&").filter((x) => !/^(select|order)=/.test(x)).map((x) => `${x}&`).join("");
  const r = await supa(`${table}?${only}select=${stamp}&order=${stamp}.desc.nullslast&limit=1`, { counted: true }, session.access_token);
  return { count: r.count, newest: r.rows?.[0]?.[stamp] ?? null };
}

let owner = null; const kept = new Map();                           // what this person's lists held; the next person to sign in starts afresh
/** A whole list, loaded only when the question says that it moved. stamp: the column that tells when a row came. grows: rows are only ever added
 *  or taken away, so what is new can be fetched alone. fresh: load it now (after a change made here). net: loaded whole again after this long. */
export async function quietList(supa, session, path, stamp, { grows = false, fresh = false, net = NET } = {}) {
  const me = `${session.user_id} ${session.role}`, load = async (p) => { const r = await supa(p, {}, session.access_token); return Array.isArray(r) ? r : []; };
  if (owner !== me) { kept.clear(); owner = me; }
  if (frozen()) return load(path);
  const q = await askNewest(supa, session, path, stamp), had = kept.get(path), good = had && !fresh && q.count != null && Date.now() - had.at < net;
  if (good && q.count === had.count && q.newest === had.newest) return had.rows;
  let at = Date.now(), rows = null;
  if (good && grows && had.newest && q.count > had.count) {
    const more = await load(`${path}&${stamp}=gt.${encodeURIComponent(had.newest)}`);
    if (had.rows.length + more.length === q.count) { rows = [...had.rows, ...more]; at = had.at; }      // otherwise something was also taken away
  }
  rows ||= await load(path);
  if (owner === me) kept.set(path, { ...q, at, rows });
  return rows;
}
