// A reading of PS from end to end on this machine: a made-up PS page, cleaned by the extension, the real ps-intake and the real database
// functions.
//   PGLITE=<folder with @electric-sql/pglite@0.4.6> DENO=<deno 2> node scripts/sap/psIntake.test.mjs      (how to get them: localDb.mjs, psSync.mjs)
import assert from "node:assert/strict";
import { build } from "../check/data.mjs";
import { open, checks, DEC23, DEC28 } from "./localDb.mjs";
import { bare, psPage, intake } from "./psSync.mjs";

const { ok, done } = checks(), T = build().tables, same = assert.deepEqual;
const FIVE = ["category0", "pivots0", "pivots1", "plant0", "year0"];
const d = await open(); await d.migrate(DEC23);
let away = false;
const it = await intake((name, args) => { if (away) throw Error("the database is away"); return d.rpc(name, args); });

const filled = () => d.one("select count(*)::int from sap_projects where budget_year is not null and available_budget is not null");
const changes = () => d.one("select count(*)::int from sap_changes"), everyRow = () => d.q("select * from sap_projects order by sap_id");
const tables = async () => (await d.as("pmo", () => d.q("select view, n from sap_breakdowns order by view, n"))).map((b) => `${b.view}${b.n}`);
const said = (r) => [r.status, r.state, r.count, r.changed, r.portal];
/** The same PS page with some projects changed. */
const moved = (edit) => ({ ...T, sap_projects: T.sap_projects.map((s) => ({ ...s, ...edit[s.sap_id] })) });

let first, second;
await ok("before the database change a sync works as it does today", async () => {
  const r = await it.press(psPage(T)); first = it.index()[0].id;
  same(said(r), [200, "staged", 510, 0, { projects: 510, changed: 0, added: 510, gone: 0 }]); same([r.date, r.mode, r.every, r.fresh, r.rounded], ["27 Dec 2026", "cached", 30, 120, 0]);
  same(said(await it.press(psPage(T))), [200, "unchanged", 510, 0, undefined]); assert.ok(await d.one("select last_same_at from sap_syncs"));
});

await ok("what is kept is the report that version 1.1 sent: same rows, same order, same fingerprint", async () => {
  const s = it.kept(), ids = s.projects.map((p) => p.project_id); same([s.schema_version, s.record_count, s.breakdowns.length, s.currency, s.fiscal_year], ["ps-table.v2", 510, 5, "PKR", null]); same(ids, [...ids].sort());
  const hex = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(["ps-table.v2", null, "PKR", s.projects, s.breakdowns])))).toString("hex"); same(s.snapshot_id, hex);
  // Chrome hands an object over with its fields in the order of the alphabet, so that is what version 1.1 sent and fingerprinted.
  same(Object.keys(s.projects[0]), ["actual_qty", "available_budget", "budget_year", "commitment", "description", "expenditure", "launch_year", "planned_qty", "project_id", "released_budget", "status", "total_budget", "utilization_display"]);
  same(Object.keys(s.breakdowns[0]), ["columns", "rows", "view"]);
});

await ok("the first reading after it: PS has not moved, and the new columns and tables are filled all the same", async () => {
  await d.migrate(DEC28); same([await filled(), await tables()], [0, []]);
  const times = () => d.q("select sap_id, first_seen, changed_at, seen_at from sap_projects order by 1"), was = await times();
  same(said(await it.press(psPage(T))), [200, "unchanged", 510, 0, { again: true, projects: 510, filled: 510, tables: 5 }]);
  same([await filled(), await tables(), await changes(), it.index().length], [510, FIVE, 0, 1]); same(await times(), was);
});

await ok("after that an unchanged PS is only noted, not laid out again", async () => {
  const noted = () => d.one("select last_same_at from sap_syncs"), was = await noted(); same(said(await it.press(psPage(T))), [200, "unchanged", 510, 0, undefined]);
  assert.ok(await noted() > was); same(await d.one("select count(*)::int from sap_syncs"), 1);
});

const one = T.sap_projects[40], two = T.sap_projects[41], more = one.released + 250000.5;
const next = moved({ [one.sap_id]: { released: more }, [two.sap_id]: { planned_qty: "12", utilization_display: "33.3%" } });
await ok("PS's pager hides the rows after the tenth: they count all the same; a hidden row beside the 510 does not, one more row that is shown is refused", async () => {
  const page = psPage(T), at = page.indexOf('id="psDetailTable"'), end = page.indexOf("</table>", at), row = /<tr><td>510<\/td>.*?<\/tr>/s.exec(page)[0];
  const paged = page.slice(0, at) + page.slice(at, end).replace(/<tr><td>(\d+)<\/td>/g, (m, n) => +n > 10 ? `<tr style="display: none;"><td>${n}</td>` : m) + page.slice(end);
  same((paged.match(/display: none/g) ?? []).length, 500); same(said(await it.press(paged)), [200, "unchanged", 510, 0, undefined]);
  same(said(await it.press(page.replace(row, `${row}<tr hidden>${row.slice(4)}`))), [200, "unchanged", 510, 0, undefined]);
  const r = await it.press(page.replace(row, row + row)); same([r.status, /510 projects but its table has 511/.test(r.error)], [422, true]);
});

await ok("PS moved: the one new amount is written as a change, everything else follows", async () => {
  const r = await it.press(psPage(next, { date: "28 Dec 2026" })); second = it.index()[0].id;
  same(said(r), [200, "staged", 510, 1, { projects: 510, changed: 1, added: 0, gone: 0, tables: 5 }]);
  same(await d.q("select sap_id, field, old::float8, new::float8 from sap_changes"), [{ sap_id: one.sap_id, field: "released", old: one.released, new: more }]);
  same(await d.q("select planned_qty, utilization_display from sap_projects where sap_id = $1", [two.sap_id]), [{ planned_qty: "12", utilization_display: "33.3%" }]);
  same(await d.one("select report_date from sap_syncs order by captured_at desc limit 1"), "28 Dec 2026");
});

await ok("?action=ingest lays the stored latest snapshot out again; an earlier one is skipped; the sending key cannot do it", async () => {
  await d.run("update sap_projects set budget_year = null, available_budget = null; update sap_breakdowns set current = false; update sap_syncs set complete = false");
  const ask = (path) => it.call(path, {}, true), again = (n) => ({ status: 200, ok: true, id: second, portal: { again: true, projects: 510, filled: n, tables: 5 } });
  same(await ask(`?action=ingest&id=${first}`), { status: 200, ok: true, id: first, portal: { skipped: true } }); same(await filled(), 0);
  same(await ask(`?action=ingest&id=${second}`), again(510)); same(await ask("?action=ingest"), again(0));
  same([await filled(), await tables(), await changes()], [510, FIVE, 1]);
  const s = await it.call(`?action=ingest&id=${second}`); same([s.ready, s.portal], [true, undefined]);
});

await ok("a page without PS's summary tables hides them, the next one with them brings them back", async () => {
  same(said(await it.press(psPage(next, { noTables: true }))), [200, "staged", 510, 0, { projects: 510, changed: 0, added: 0, gone: 0, tables: 0 }]);
  same([it.kept().report.tables_note, await tables()], ['The table "By Functional Area" is missing.', []]);
  same((await it.press(psPage(next))).portal.tables, 5); same(await tables(), FIVE);
});

await ok("a page that is not the whole report is refused with the reason and changes nothing", async () => {
  const was = await everyRow(), kept = it.index().length, half = psPage(next).replace(/<tr><td>510<\/td>.*?<\/tr>/s, "");
  const r = await it.press(half); same([r.status, r.unread, r.error], [422, true, "The PS report could not be read. PS counts 510 projects but its table has 509."]);
  assert.ok(it.store.has("https://a.r2.cloudflarestorage.com/b/ps-intake/unread.html")); same(it.index().length, kept); same(await everyRow(), was);
});

await ok("a stored page can be read again and compared: the answer names places, never figures; the sending key cannot do it", async () => {
  const html = bare(psPage(next)), page = { schema_version: "ps-page.v1", source: "riphah-ps", fiscal_year: null, record_count: 1, snapshot_id: "c".repeat(64), page: { html } };
  await it.call("", { method: "POST", body: JSON.stringify(page) }); const copy = it.index()[0].id;
  const a = await it.call(`?action=reread&id=${copy}&with=${it.latest()}`, {}, true); same([a.read, a.same, a.differs, a.projects, a.tables, a.rounded, a.unreadable], [true, true, [], 510, 5, 0, 0]);
  const b = await it.call(`?action=reread&id=${copy}&with=${first}`, {}, true), at = (id) => it.kept(first).projects.findIndex((p) => p.project_id === id);
  same([b.same, b.differs.filter((x) => x.startsWith("projects")).sort()], [false, [`projects.${at(one.sap_id)}.released_budget`, `projects.${at(two.sap_id)}.planned_qty`, `projects.${at(two.sap_id)}.utilization_display`].sort()]);
  same((await it.call("?action=reread&id=unread", {}, true)).why, "PS counts 510 projects but its table has 509."); same((await it.call(`?action=reread&id=${copy}`)).ready, true);
});

await ok("version 1.1 may still send; the report of one fiscal year and a copy of the page are kept, never laid out", async () => {
  const body = it.kept(), was = await everyRow(), kept = it.index().length, no = { skipped: "only the full report is laid out" };
  const send = (b) => it.call("", { method: "POST", body: JSON.stringify(b) }), copy = { schema_version: "ps-page.v1", source: "riphah-ps", fiscal_year: null, record_count: 1, snapshot_id: "b".repeat(64), page: { html: "<p>sample</p>" } };
  same(await send(body), { status: 200, ok: true, state: "unchanged", accepted_count: 510, snapshot_id: body.snapshot_id, id: it.latest() });
  same((await send({ ...body, fiscal_year: "2026-27", projects: body.projects.slice(0, 3), record_count: 3, snapshot_id: "a".repeat(64) })).portal, no);
  same((await send(copy)).portal, no); same((await send(copy)).state, "unchanged");
  same([it.index().length, await d.one("select count(*)::int from sap_syncs")], [kept + 2, 4]); same(await everyRow(), was);
  same(await send({ ...body, record_count: 9 }), { status: 422, error: "The number of projects does not match." });
});

await ok("the database is away during a reading: the snapshot is kept, and the next reading lays it out although PS has not moved", async () => {
  const page = () => psPage(moved({ [one.sap_id]: { released: more, commitment: one.commitment + 7 } })); away = true;
  same(said(await it.press(page())), [503, "staged", 510, 0, { error: "The figures are kept, but could not be laid out in the portal yet." }]);
  same(said(await it.press(page())), [503, "unchanged", 510, 0, { error: "The portal's database did not answer." }]); away = false;
  same([said(await it.press(page())), await changes()], [[200, "unchanged", 510, 1, { projects: 510, changed: 1, added: 0, gone: 0, tables: 5 }], 2]);
  same(said(await it.press(page())), [200, "unchanged", 510, 0, undefined]);
});

await ok("what the database refuses (a part of the projects, an amount without its exact figure) is said each time, and changes nothing", async () => {
  const was = await everyRow(), now = moved({ [one.sap_id]: { released: more, commitment: one.commitment + 7 }, [two.sap_id]: { released: two.released + 9 } }), few = psPage({ ...now, sap_projects: now.sap_projects.slice(0, 45) });
  for (let i = 0; i < 2; i++) { const r = await it.press(few); same([r.status, r.error], [422, "PS showed only 45 projects, not the whole portfolio. Sign in to PS with the account that sees them all."]); }
  const page = psPage(now), cells = page.split(one.sap_id)[1].split("</td>"), short = page.replace(cells.slice(0, 7).join("</td>"), cells.slice(0, 7).map((c, i) => (i === 5 ? "<td>1.3M" : c)).join("</td>")); assert.notEqual(short, page);
  for (let i = 0; i < 2; i++) { const r = await it.press(short); same(r.status, 422); assert.match(r.error, /^PS shows an amount shortened or left out, so nothing was taken over\./); }
  same(await everyRow(), was); same((await it.press(page)).portal.changed, 1);
});

await ok("a wrong or missing key is refused by the function itself", async () => {
  for (const key of ["wrong-key-".repeat(4), ""]) same(await it.call("", { method: "POST", body: "{}", headers: { "x-ps-key": key } }), { status: 401, error: "Wrong or missing key." });
});

await d.close(); done();
