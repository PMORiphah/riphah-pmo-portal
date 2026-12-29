// Where a PDD stands and what is announced: the real epdd-intake and epdd-sync on invented lists, without a browser. What three months of readings
// and the first reading of 29 Dec 2026 showed is in the head of takeLists' rules.      DENO=<deno> NODE_PATH=... node tools/ps-sync/tests/lists.mjs
import { spawn } from "node:child_process"; import { createHash } from "node:crypto"; import { createRequire } from "node:module"; import net from "node:net"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), { pdd } = createRequire(import.meta.url)("./sites.cjs"), KEY = "sample-key-of-the-tests-0123456789";
const port = await new Promise((r) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); }), B = `http://127.0.0.1:${port}`;
const back = spawn(process.env.DENO || "deno", ["run", "-A", "--no-lock", "--node-modules-dir=none", path.join(here, "backend.ts"), String(port), "checks"], { env: { ...process.env, TEST_KEY: KEY }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise((r) => back.stdout.on("data", (d) => String(d).includes("ready") && r()));

const j = async (p, b) => (await fetch(B + p, b ? { method: "POST", body: JSON.stringify(b) } : {})).json(), set = (t, id, v) => j("/_set", { patch: [t, id, v] });
const send = async (manage, status) => { const r = await fetch(`${B}/functions/v1/epdd-intake`, { method: "POST", headers: { "x-ps-key": KEY, "content-type": "application/json" },
  body: JSON.stringify({ schema_version: "epdd-lists.v1", manage, status, counts: { manage: manage && manage.length, status: status && status.length } }) }); return { code: r.status, ...(await r.json()) }; };
const told = async () => (await j("/_sync")).pushes, ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
const row = async (id) => { const x = (await j("/_look")).T.epdd_pdds.find((r) => r.id === id); return x && { queue: x.queue, says: x.epdd_status, isNew: !x.is_history && !x.seen_at, again: !!x.changed_at }; };
const P = (id, status, { code, ...o } = {}) => ({ ...pdd(id, { waiting: /^PMO .*Pending/.test(status), status, changed: ago(20), ...o }), ...(code == null ? {} : { pmoform_status: code }) });
const WAITS = "PMO Reviewer Approval Pending", vague = (x) => ({ ...x, status: "In Progress", computed_status_text: null, pmoform_status: 2 });
let done, w; const drafts = [P(901, "Incomplete", { code: 5 }), P(902, "Incomplete", { code: 5 })];
/** The portal as it was: 60 PDDs decided, a few waiting, all of them known for long, opened and announced. */
async function portal(waiting = [201, 202, 203]) {
  await j("/_reset"); done = Array.from({ length: 60 }, (_, i) => P(i + 1, i % 3 ? "All Approved" : "PMO Approved")); w = waiting.map((i) => P(i, WAITS)); await send(w, done); await told();
  const T = (await j("/_look")).T; for (const x of T.epdd_pdds) await set("epdd_pdds", x.id, { first_seen_at: ago(60), last_synced_at: ago(10), seen_at: ago(5), is_history: true }); for (const r of T.epdd_sync_runs) await set("epdd_sync_runs", r.id, { started_at: ago(5) });
}
let bad = 0; const is = (what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : `\n       got  ${JSON.stringify(got)}\n       want ${JSON.stringify(want)}`}`); };
const n = (r) => [r.code, r.waiting, r.fresh, r.changed], quiet = { queue: "manage", says: WAITS, isNew: false, again: false };

await portal(); let r = await send([...done, ...w, ...drafts, P(301, WAITS, { changed: ago(1) }), P(302, "SU Head Approval Pending", { changed: ago(1), code: 2 })], null);
is("an administrator's list of all PDDs: one new for the PMO, one new with somebody else, drafts left out", [n(r), await told(), await row(301), await row(302), await row(901)],
  [[200, 4, 2, 0], ["New PDD: PDD-2027-301"], { queue: "manage", says: WAITS, isNew: true, again: false }, { queue: "status", says: "SU Head Approval Pending", isNew: true, again: false }, undefined]);
is("the same list again: nothing", [n(await send([...done, ...w, ...drafts, P(301, WAITS, { changed: (await j("/_look")).T.epdd_pdds.find((x) => x.id === 301).source_updated_at }), P(302, "SU Head Approval Pending", { changed: (await j("/_look")).T.epdd_pdds.find((x) => x.id === 302).source_updated_at, code: 2 })], null)), await told()], [[200, 4, 0, 0], []]);
await portal(); r = await send([...done.map((x) => x.status === "PMO Approved" ? { ...x, status: "Manager PMO Approved" } : x), ...w, ...drafts], null); is("E-PDD's new word for the PMO's approval: the portal keeps its own", [n(r), (await row(1)).says], [[200, 3, 0, 0], "PMO Approved"]);
await portal(); r = await send([], [...done, ...w.map(vague), ...drafts]); is("everything in the second list, those that wait only called In Progress: they still wait", [n(r), await told(), await row(201)], [[200, 3, 0, 0], [], quiet]);
is("  and then the PMO's own account: nobody is told twice", [n(await send(w, done)), await told(), await row(201)], [[200, 3, 0, 0], [], quiet]);
await portal(); r = await send([...done.slice(3), ...done.slice(0, 3).map((x) => ({ ...vague(x), updated_at: ago(1) })), ...w, ...drafts, ...Array.from({ length: 8 }, (_, i) => vague(P(400 + i, "In Progress", { changed: ago(60) })))], null);
is("In Progress of an approved PDD, and of old ones the portal never saw: not waiting, not announced", [n(r), await told(), await row(1), await row(400)], [[200, 3, 8, 3], [], { queue: "status", says: "PMO Approved", isNew: false, again: false }, { queue: "status", says: "In Progress", isNew: false, again: false }]);
await portal(); r = await send([...w, P(301, WAITS, { changed: ago(0) })], null); is("only what waits is shown: the others are left alone", [n(r), await told(), (await row(1)).queue], [[200, 4, 1, 0], ["New PDD: PDD-2027-301"], "status"]);
is("  one that waits no longer is just not waiting", [n(await send(w.slice(1), null)), (await row(201)).queue], [[200, 2, 0, 0], "status"]);
await portal([201]); r = await send(null, done); is("Manage PMO Form is not shown: refused, and nothing lost", [r.code, /does not show this account/.test(r.error), await row(201)], [409, true, quiet]);
await set("epdd_pdds", 201, { queue: "removed", last_synced_at: ago(6) }); r = await send(w, done); is("out of sight for six days, and still waiting: it is back, and not announced again", [n(r), await told(), (await row(201)).queue], [[200, 1, 0, 1], [], "manage"]);
await portal(); await set("epdd_pdds", 1, { queue: "removed", last_synced_at: ago(6) }); await send([...done, ...w, ...drafts], null); is("one that E-PDD took back long ago stays away", (await row(1)).queue, "removed");
await portal(); await send([...w, P(301, WAITS, { changed: ago(1) })], done); await told(); await set("epdd_pdds", 301, { seen_at: ago(0) }); await send([...done, ...w, ...drafts, P(301, "Incomplete", { code: 5, changed: ago(.5) })], null); const between = await row(301);
await send([...done, ...w, ...drafts, P(301, WAITS, { changed: ago(.1) })], null); is("sent back and handed in again without a change: it is announced, once", [between, await told(), await row(301), await told()], [{ queue: "status", says: "Incomplete", isNew: false, again: false }, ["Resubmitted PDD: PDD-2027-301"], { queue: "manage", says: WAITS, isNew: true, again: true }, []]);
await portal(); await send([...done.slice(1), { ...done[0], updated_at: ago(1), total_cost: "1600000", grand_total: "1600000" }, ...w, ...drafts], null); is("an approval on the way that changes the form is not a resubmission", await row(1), { queue: "status", says: "PMO Approved", isNew: false, again: false });
await portal(); is("a field of the form missing everywhere: refused", (await send([...done, ...w].map((x) => { const y = { ...x }; delete y.objectives; return y; }), null)).code, 409);
is("every PDD suddenly In Progress, at the same time of change: refused", [(await send([...done, ...w].map(vague), null)).code, (await row(1)).says], [409, "PMO Approved"]);
is("every decided PDD suddenly waiting, at the same time of change: refused", [(await send([...done.map((x) => ({ ...x, status: WAITS, pmoform_status: 2 })), ...w], null)).code, await told(), (await row(1)).queue], [409, [], "status"]);
is("somebody else's account, nothing waits: refused", [(await send([], done)).code, await row(201)], [409, quiet]);
for (const x of (await j("/_look")).T.epdd_sync_runs.filter((x) => x.ok === false)) await set("epdd_sync_runs", x.id, { started_at: ago(2.1) }); is("  said for two days: believed", [n(await send([], done)), (await row(201)).queue], [[200, 0, 0, 0], "removed"]);
await portal(); const fresh = P(301, WAITS, { changed: ago(0) }); await send([...w, fresh], done); is("a slower computer sends the list of before: the new one is back at the next reading and announced once", [n(await send(w, done)), n(await send([...w, fresh], done)), await told(), await told()], [[200, 3, 0, 0], [200, 4, 0, 1], ["New PDD: PDD-2027-301"], []]);
await portal(); await send(w.slice(1), [...done, { ...w[0], status: "PMO Reviewer Approved", updated_at: ago(0) }]); await send(w, done); is("  nor does it undo a decision", (await row(201)).says, "PMO Reviewer Approved");
await portal(); is("no PDDs at all: refused", (await send([], [])).code, 409);

const copy = "c".repeat(40), knock = async (h) => (await fetch(`${B}/functions/v1/epdd-intake`, { headers: h })).status, sha = (x) => createHash("sha256").update(x).digest("hex"); await j("/_set", { state: ["intake_keys", [{ name: "a copy", sha256: sha(copy) }]] });
is("keys: none, wrong, the copy's own, its digest, and withdrawn", [await knock({}), await knock({ "x-ps-key": "d".repeat(40) }), await knock({ "x-ps-key": copy }), await knock({ "x-ps-key": sha(copy) }), (await j("/_set", { state: ["intake_keys", []] }), await knock({ "x-ps-key": copy }))], [401, 401, 200, 401, 401]);
back.kill(); console.log(bad ? `${bad} FAILED` : "PASS"); process.exit(bad ? 1 : 0);
