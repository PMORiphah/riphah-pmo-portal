// The portal's background checks (src/quietCheck.js): an hour without news costs under 5% of what loading the whole lists every round would;
// a new message, a deleted one, one read on another device, a new PDD and a new suggestion each show on the badge within one round; a hidden
// tab asks nothing and looks at once when the person comes back; a check that fails changes nothing. A minute of the page takes a second here.
//   node scripts/check/quiet.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ [--before=<an older build, to compare>]
const assert = require("node:assert/strict"), path = require("node:path"), K = require("./kit.cjs");
const [dir, base = "/riphah-pmo-portal/preview/"] = process.argv.slice(2).filter((a) => !a.startsWith("--")), before = process.argv.find((a) => a.startsWith("--before="))?.slice(9);
const fast = () => { const every = window.setInterval, D = Date, t0 = D.now(), now = () => t0 + (D.now() - t0) * 60; window.setInterval = (f, ms, ...a) => every(f, ms >= 45_000 ? ms / 60 : ms, ...a);
  window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } }; };
const MIN = 1000, wait = (p, m) => p.waitForTimeout(m * MIN);
// Lists as long as the live ones: what the portal asks for again and again.
const long = (s) => { const t = s.tables, me = s.meta.pmo, day = (i) => new Date(Date.parse("2026-08-01T05:00:00Z") + i * 3600_000).toISOString(), id = (k, i) => `${k}-0000-4000-8000-${String(i).padStart(12, "0")}`, other = t.user_profiles.find((u) => u.id !== me).id;
  const u0 = t.past_project_updates[0], c0 = t.comments[0], g0 = t.ai_suggestions[0], past = [...new Set(t.past_project_updates.map((u) => u.past_project_id))];
  for (let i = t.past_project_updates.length; i < 620; i++) t.past_project_updates.push({ ...u0, id: id("0b0b0001", i), past_project_id: past[i % past.length], author_id: other, author_role: "project_manager", body: "Sample words", created_at: day(i), kind: "message", pct_complete: null, justification: null });
  for (let i = t.comments.length; i < 110; i++) t.comments.push({ ...c0, id: id("0b0b0002", i), parent_id: null, author_id: other, body: "Sample words", created_at: day(i), kind: "comment", data: null });
  for (let i = t.ai_suggestions.length; i < 690; i++) t.ai_suggestions.push({ ...g0, id: id("0b0b0003", i), status: "open" });
  t.comment_reads = t.comments.slice(3).map((c) => ({ user_id: me, comment_id: c.id, read_at: day(700) })); t.past_chat_reads = past.slice(1).map((p) => ({ user_id: me, thread: `project:${p}`, read_at: "2026-12-20T05:00:00.000Z" })); };
const badge = (p, nav) => p.evaluate((n) => { const m = [...document.querySelectorAll(`[data-nav="${n}"] *`)].filter((e) => !e.children.length).map((e) => e.textContent.trim()).filter((x) => /^\d+\+?$/.test(x)); return m.length ? parseInt(m[0], 10) : 0; }, nav);
// Within one round, counted in questions: a loaded machine may need longer than the second that a minute takes here.
const Q = { upd: "comments?select=created_at", past: "past_project_updates?select=created_at", review: "epdd_pdds?select=id&" }, rounds = (p, nav) => p.evaluate((q) => __calls.filter((c) => c.includes(q)).length, Q[nav]);
const becomes = async (p, nav, n) => { const from = await rounds(p, nav), until = Date.now() + 8000; while (await badge(p, nav) !== n) { if (Date.now() > until) throw Error(`badge of ${nav}: ${await badge(p, nav)}, not ${n}`); await p.waitForTimeout(40); } const took = await rounds(p, nav) - from; assert(took <= 2, `${nav}: ${took} rounds`); };
const asked = (p) => p.evaluate(() => __calls.filter((c) => /^(GET|HEAD) \/rest/.test(c)));
const store = (p, f, a) => p.evaluate(`(${f})(window.__store, ${JSON.stringify(a ?? null)}); window.__refresh();`);
const hide = (p, on) => p.evaluate((h) => { for (const [k, v] of [["hidden", h], ["visibilityState", h ? "hidden" : "visible"]]) Object.defineProperty(document, k, { configurable: true, get: () => v }); document.dispatchEvent(new Event("visibilitychange")); }, on);

// Requests and bytes answered in an hour in which nothing happens, with the first page open.
async function hour(d) {
  const p = await K.open({ dir: d, base, init: fast, edit: long }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const f = window.fetch, log = (window.__log = {}); window.fetch = async (...a) => { const r = await f(...a), u = new URL(String(a[0]), location.href); if (/^\/rest/.test(u.pathname) && !/^\/rest\/v1\/rpc\/session/.test(u.pathname)) { const k = u.pathname.slice(9), n = (await r.clone().text()).length; (log[k] ||= [0, 0])[0]++; log[k][1] += n; } return r; }; });
  await wait(p, 60); const log = await p.evaluate(() => __log), size = await p.evaluate(() => { const s = (t, c) => JSON.stringify(__store[t].map((r) => Object.fromEntries(c.split(",").map((k) => [k, r[k]])))).length;
    return 60 * (s("past_project_updates", "past_project_id,author_id,created_at") + s("past_pm_messages", "pm_user_id,past_project_id,author_id,created_at") + s("past_chat_reads", "thread,read_at")) + 80 * (s("comments", "id,author_id") + s("comment_reads", "comment_id")) + 30 * s("ai_suggestions", "id"); });
  const sum = Object.values(log).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
  console.log(`an hour without news, ${path.basename(d)}: ${sum[0]} requests, ${Math.round(sum[1] / 1024)} KB answered`); for (const [k, [n, b]] of Object.entries(log).sort((a, b) => b[1][1] - a[1][1])) console.log(`   ${k}: ${n} × = ${(b / 1024).toFixed(1)} KB`);
  return { p, bytes: sum[1], whole: size };
}

async function news() {
  const p = await K.open({ dir, base, init: fast, edit: long }); await p.waitForTimeout(1200);
  const upd = await badge(p, "upd"), past = await badge(p, "past"), rev = await badge(p, "review"), ai = await badge(p, "aistudio"); assert(upd > 0 && past > 0 && rev > 0 && ai > 0, `badges at the start ${[upd, past, rev, ai]}`);
  const from = (await asked(p)).length;
  await store(p, (t) => { const c = t.comments.at(-1); t.comments.push({ ...c, id: "0b0b0009-0000-4000-8000-000000000001", created_at: new Date().toISOString() }); }); await becomes(p, "upd", upd + 1);
  await store(p, (t) => { const c = t.past_project_updates.at(-1); t.past_project_updates.push({ ...c, id: "0b0b0009-0000-4000-8000-000000000002", created_at: new Date().toISOString() }); }); await becomes(p, "past", past + 1);
  const n = (await asked(p)).slice(from); assert(n.some((c) => /past_project_updates.*created_at=gt\./.test(c)), "only what is new is fetched"); assert(!n.some((c) => /past_project_updates\?select=past_project_id,author_id,created_at$/.test(c)), "not the whole list");
  await store(p, (t) => { t.comment_reads.push({ user_id: t.comment_reads[0].user_id, comment_id: "0b0b0009-0000-4000-8000-000000000001", read_at: new Date().toISOString() }); }); await becomes(p, "upd", upd);      // read on another device
  await store(p, (t) => { t.past_project_updates.pop(); }); await becomes(p, "past", past);                                                                    // deleted
  await store(p, (t) => { t.past_project_updates.find((u) => u.past_project_id !== t.past_project_updates.at(-1).past_project_id); const u = t.past_project_updates.at(-1); t.past_project_updates.splice(5, 1); t.past_project_updates.push({ ...u, id: "0b0b0009-0000-4000-8000-000000000003", created_at: new Date().toISOString() }); }); await wait(p, 2.2);
  const right = await p.evaluate(() => { const t = __store, me = t.past_chat_reads[0].user_id, seen = Object.fromEntries(t.past_chat_reads.map((r) => [r.thread, r.read_at])), un = (k, m) => m.author_id !== me && !(seen[k] && new Date(m.created_at) <= new Date(seen[k])); return t.past_project_updates.filter((m) => un(`project:${m.past_project_id}`, m)).length + t.past_pm_messages.filter((m) => un(`pm:${m.pm_user_id}`, m)).length; }); assert.equal(await badge(p, "past"), Math.min(right, 99), "one deleted and one written in the same minute");
  await store(p, (t) => { const x = t.epdd_pdds[0]; t.epdd_pdds.push({ ...x, id: 88001, queue: "manage", seen_at: null, is_history: false }); }); await becomes(p, "review", rev + 1);
  await store(p, (t) => { t.ai_suggestions[0].status = "done"; }); await wait(p, 2.2); if (ai < 99) assert.equal(await badge(p, "aistudio"), ai - 1);
  // hidden
  await hide(p, true); await wait(p, 0.3); const a = (await asked(p)).length; await store(p, (t) => { const c = t.comments.at(-1); t.comments.push({ ...c, id: "0b0b0009-0000-4000-8000-000000000004", created_at: new Date().toISOString() }); }); await wait(p, 8); assert.equal((await asked(p)).length, a, "a hidden tab asks nothing"); assert.equal(await badge(p, "upd"), upd);
  await hide(p, false); await becomes(p, "upd", upd + 1);
  // no answer
  await p.evaluate(() => { window.__calls.length = 0; const f = window.fetch; window.__ok = f; window.fetch = (...x) => (/\/rest\/v1\//.test(String(x[0])) ? Promise.reject(new TypeError("Failed to fetch")) : f(...x)); }); const was = await Promise.all(["upd", "past", "review", "aistudio"].map((k) => badge(p, k))); await wait(p, 3); assert.deepEqual(await Promise.all(["upd", "past", "review", "aistudio"].map((k) => badge(p, k))), was, "a failed check changes nothing");
  await store(p, (t) => { t.comments.pop(); }); await p.evaluate(() => { window.fetch = window.__ok; }); await becomes(p, "upd", upd); return p;
}

// Opening a conversation takes its badge away at once, without the long lists. An open chat shows a new message by itself, and loads and marks read only then.
async function reading() {
  const store0 = await K.store(), u0 = store0.tables.past_project_updates[0].past_project_id, pm = store0.tables.past_pm_messages[0].pm_user_id, n = (p, re) => asked(p).then((c) => c.filter((x) => re.test(x)).length);
  const a = await K.open({ dir, base, init: fast, edit: long, query: `?past=${u0}` }), left = await a.evaluate(() => { const t = __store, me = t.past_chat_reads[0].user_id, seen = Object.fromEntries(t.past_chat_reads.map((r) => [r.thread, r.read_at])), un = (k, m) => m.author_id !== me && !(seen[k] && new Date(m.created_at) <= new Date(seen[k])); return t.past_project_updates.filter((m) => un(`project:${m.past_project_id}`, m)).length + t.past_pm_messages.filter((m) => un(`pm:${m.pm_user_id}`, m)).length; });
  await wait(a, 0.5); assert.equal(await a.evaluate((k) => __store.past_chat_reads.some((r) => r.thread === k), `project:${u0}`), true); assert.equal(await badge(a, "past"), left); assert.equal(await n(a, /past_project_updates\?select=past_project_id,author_id,created_at$/), 1, "the long list was loaded once, at the start");
  const p = await K.open({ dir, base, init: fast, edit: long, query: `?pastpm=${pm}` }), whole = /past_pm_messages\?pm_user_id=eq\.[^&]+&select=\*/, marks = () => p.evaluate(() => __writes.filter((w) => /past_chat_reads/.test(w.path)).length), l0 = await n(p, whole), m0 = await marks(); assert(l0 > 0 && m0 > 0);
  await wait(p, 5); assert.deepEqual([await n(p, whole), await marks()], [l0, m0], "nothing new, nothing loaded");
  await store(p, (t, id) => { const m = t.past_pm_messages.find((x) => x.pm_user_id === id); t.past_pm_messages.push({ ...m, id: "0b0b0009-0000-4000-8000-000000000006", author_id: id, author_role: "project_manager", body: "The lift has arrived", created_at: new Date().toISOString() }); }, pm);
  await p.waitForFunction(() => /The lift has arrived/.test(document.body.innerText), null, { timeout: 2 * MIN }); await wait(p, 0.5); assert.deepEqual([await n(p, whole), await marks()], [l0 + 1, m0 + 1]); return [a, p];
}

// Other people: their own lists by the database's rules, empty ones included.
async function others(role) { const p = await K.open({ dir, base, role, init: fast, edit: (s) => { s.tables.comments = []; s.tables.comment_reads = []; } }); await p.waitForTimeout(800); assert.equal(await badge(p, "upd"), 0, `${role}: an empty list`);
  await store(p, (t, who) => { const pr = t.projects[0]; t.comments.push({ id: "0b0b0009-0000-4000-8000-000000000005", project_id: pr.id, parent_id: null, author_id: who, author_name: "PMO Demo", author_role: "pmo", body: "Sample words", created_at: new Date().toISOString(), is_read_by_pmo: true, kind: "comment", data: null }); }, (await K.store()).meta.pmo); await becomes(p, "upd", 1); const c = await asked(p); assert(!c.some((x) => /ai_suggestions\?select=id&|epdd_pdds\?select=id&/.test(x)), `${role}: asks only for badges it has`); return p; }

// The module alone, with a made-up database: things a page of one person cannot show.
async function alone() {
  globalThis.window = {}; const { quietList, countOf } = await import(path.join(__dirname, "../../src/quietCheck.js")), Q = "/rest/v1/notes?select=id", at = (i) => new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(), real = Date.now; let T, whole = 0, off = 0;
  const supa = async (p, o) => { if (T.down) throw Error("no answer"); const u = new URL(p, "http://x"), since = u.searchParams.get("at")?.slice(3), rows = T.rows.filter((r) => !since || r.at > since); if (o.counted) return { count: T.blind ? null : rows.length, rows: [...rows].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 1) }; if (!since) whole++; return rows.map((r) => ({ id: r.id })); };
  const A = { user_id: "a", role: "pmo", access_token: "1" }, B = { user_id: "b", role: "guest", access_token: "2" }, get = async (s, o = { grows: true }) => (await quietList(supa, s, Q, "at", o)).map((r) => r.id).join(), loads = async (f) => { const w = whole; const r = await f(); return [r, whole - w]; };
  T = { rows: [1, 2, 3].map((i) => ({ id: i, at: at(i) })) }; assert.deepEqual(await loads(() => get(A)), ["1,2,3", 1]); assert.deepEqual(await loads(() => get(A)), ["1,2,3", 0]);
  T.rows.push({ id: 4, at: at(4) }); assert.deepEqual(await loads(() => get(A)), ["1,2,3,4", 0]); T.rows.splice(0, 1); assert.deepEqual(await loads(() => get(A)), ["2,3,4", 1]);
  T.rows.splice(0, 1); T.rows.push({ id: 5, at: at(5) }, { id: 6, at: at(6) }); assert.deepEqual(await loads(() => get(A)), ["3,4,5,6", 1], "one gone and two new");
  T.down = true; await assert.rejects(get(A)); T.down = false; assert.deepEqual(await loads(() => get(A)), ["3,4,5,6", 0]);
  T.rows = [{ id: 9, at: at(6) }, ...T.rows.slice(1)]; assert.equal((await loads(() => get(A)))[1], 0); Date.now = () => real() + 31 * 60_000; assert.deepEqual(await loads(() => get(A)), ["9,4,5,6", 1], "every 30 minutes whole"); Date.now = real;
  T = { rows: [] }; assert.deepEqual(await loads(() => get(B)), ["", 1], "the next person starts afresh"); assert.deepEqual(await loads(() => get(B)), ["", 0]); T.rows.push({ id: 1, at: at(1) }); assert.equal(await get(B), "1");
  assert.deepEqual(await loads(() => get(B, { fresh: true })), ["1", 1]); assert.equal(await countOf(supa, B, Q), 1); T.blind = true; assert.equal(await countOf(supa, B, Q), 1, "a server that does not tell the count"); assert.deepEqual(await loads(() => get(B)), ["1", 1]);
  window.__PMO_SIM__ = 1; T.blind = false; assert.deepEqual(await loads(() => get(B)), ["1", 1], "the Simulation reads the recorded lists"); delete globalThis.window;
}

(async () => {
  await alone(); console.log("fine: the module alone");
  const h = await hour(dir), old = before && await hour(before), share = h.bytes / h.whole;
  console.log(`that is ${(share * 100).toFixed(1)}% of loading the whole lists every round (${Math.round(h.whole / 1024)} KB)${old ? `, and ${(h.bytes / old.bytes * 100).toFixed(1)}% of ${path.basename(before)}` : ""}`); assert(share < 0.05); if (old) await old.p.context().close();
  const pages = [["an hour without news", h.p], ["news, a hidden tab, no answer", await news()]]; for (const p of await reading()) pages.push(["reading a conversation", p]); for (const r of ["guest", "project_manager"]) pages.push([r, await others(r)]);
  let bad = 0; for (const [name, p] of pages) { const r = await K.report(p), wrong = [...r.console, ...r.outside, ...r.errors, ...r.unanswered]; if (wrong.length) { bad++; console.log("NOT FINE", name, wrong.slice(0, 5)); } else console.log("fine:", name); }
  await K.close(); console.log(bad ? "FAIL" : "PASS"); process.exit(bad ? 1 : 0);
})().catch(async (e) => { console.error(e); await K.close(); process.exit(1); });
