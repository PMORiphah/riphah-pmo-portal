// Walks through docs/plans/all-projects-database.md on a local Postgres 17 with invented data: every SQL block of it is run, in its
// order, and gives what the document says. Then the way back, and forward again.
//   PGLITE=<folder with @electric-sql/pglite@0.4.6> node scripts/sap/allProjectsMorning.test.mjs      (how to get it: localDb.mjs)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "../check/data.mjs";
import { shape, totals, byYear, readId, key } from "../../src/allProjects/data.js";
import { open, addPortal, migration, checks, ROOT, DEC23, DEC28 } from "./localDb.mjs";
import { report } from "./psSync.mjs";

const { ok, done } = checks(), T = build().tables, same = assert.deepEqual, sap = T.sap_projects;
/** Amounts and counts as numbers; what only looks like a number (a year, a code) stays as it is. */
const num = (rows) => rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, /^-?\d+(\.\d+)?$/.test(v) && !/form|spelling|centre|code|starts/.test(k) ? Number(v) : v])));
const doc = readFileSync(join(ROOT, "docs/plans/all-projects-database.md"), "utf8"), blocks = [...doc.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => ({ sql: m[1] }));
/** The one block of the document that holds these words. */
const block = (words) => { const hit = blocks.filter((b) => b.sql.includes(words)); assert.equal(hit.length, 1, `${hit.length} blocks hold: ${words}`); hit[0].used = true; return hit[0].sql; };
const { projects: PROJECTS, snap } = await report(T);

// The morning: the change of 23 Dec with its snapshot, the portal's own lists, and what Supabase brings (vault, net).
const d = await open(); await d.migrate(DEC23); await addPortal(d, T); await d.ingest(snap("20261223T072000-sample", 23, PROJECTS, null));
await d.run(`create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text); insert into vault.decrypted_secrets values ('project_url', 'https://db.example'), ('cron_secret', 'sample');
create schema net; create table net._http_response (id bigserial, status_code int, content text); create table net.asked (url text, headers jsonb);
create function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.asked values (url, headers); select 1::bigint $$;`);
const rules = () => d.q("select tablename, policyname, qual, with_check from pg_policies where tablename like 'sap_%' order by 1, 2"), layout = () => d.one("select pg_get_functiondef('sap_ingest(jsonb)'::regprocedure)");
const day23 = { rules: await rules(), layout: await layout() }, rows = () => d.q("select * from sap_projects order by sap_id");

await ok("nothing in it holds the words the SQL tool stops at", async () => { same(blocks.map((b) => b.sql).join("\n").match(/\b(drop|delete|truncate)\b/gi), null); });

await ok("1 and 3: the look at what is there, and the copies nobody signed in can read", async () => {
  same((await d.q(block("as in_the_portal"))).map((r) => [r.id, r.projects, Number(r.in_the_portal)]), [["20261223T072000-sample", 510, 510]]);
  await d.run(block("create table public.backup_")); same(await d.one("select count(*)::int from backup_20261228_sap_projects"), 510);
  for (const who of ["anon", "pmo", "guest"]) assert.match(await d.refused(who, "select 1 from backup_20261228_sap_projects"), /permission denied/);
});

await ok("4: the rehearsal shows who would see it, closed and open, and leaves nothing behind", async () => {
  const sql = block("pg_temp.sees"), line = "-- (put the whole of supabase/migrations/20261228_sap_all_projects.sql here)"; assert.ok(sql.includes(line)); const was = await rows();
  const r = (await d.run(sql.replace(line, () => migration(DEC28)))).filter((x) => x.rows.length).at(-1).rows.map((x) => [x.setting, x.role, x.is_active, x.head, Number(x.accounts), x.least, x.most, x.reads_setting]);
  const rowsFor = (setting, guests) => [
    ["guest", false, false, 1, 0, 0, false], ["guest", true, false, 1, guests, guests, false], ["guest", true, true, 1, 510, 510, true],
    ["pmo", true, false, 1, 510, 510, true], ["project_manager", true, false, 2, 0, 0, false],
  ].map((x) => [setting, ...x]);
  same(r, [...rowsFor("closed", 0), ...rowsFor("open", 510)]); same(await rows(), was); same(await rules(), day23.rules);
  same(await d.one("select count(*)::int from pg_proc where proname in ('can_view_sap', 'sap_seen', 'sap_sites')"), 0); same(await d.one("select count(*)::int from settings where key = 'sap_all_years'"), 0);
});

await ok("5 and 7: the change applied, the stored snapshot laid out, no figure moved", async () => {
  await d.migrate(DEC28); await d.q(block("net.http_get")); const [asked] = await d.q("select * from net.asked"); same(asked, { url: "https://db.example/functions/v1/ps-intake?action=ingest&id=20261223T072000-sample", headers: { "x-cron-secret": "sample" } });
  await d.q("insert into net._http_response (status_code, content) values (200, $1)", [JSON.stringify({ ok: true, portal: await d.ingest(snap("20261223T072000-sample", 23)) })]);
  same(await d.q(block("net._http_response")), [{ status_code: 200, portal: { again: true, projects: 510, filled: 510, tables: 5 } }]);
  same(num(await d.q(block("as moved"))), [{ projects: 510, budget_year: 510, available: 510, planned: sap.filter((s) => s.planned_qty).length, actual: sap.filter((s) => s.actual_qty).length, percentage: sap.filter((s) => s.utilization_display).length, moved: 0 }]);
  await d.run("begin; update sap_projects set released = released + 1 where sap_id = 'CPX-1804'"); same(num(await d.q(block("as moved")))[0].moved, 1); await d.run("rollback");
});

await ok("8 and 11: the sync afterwards is complete; one line opens it to senior management, the other closes it", async () => {
  same((await d.q(block("last_same_at, complete"))).map((r) => [r.id, r.complete]), [["20261223T072000-sample", true]]);
  const sees = () => d.as("guest", () => d.one("select count(*)::int from sap_projects")); same(await sees(), 0);
  await d.run(block(`set value = '{"guests": true}', updated_at`)); same(await sees(), 510); await d.run(block(`set value = '{"guests": false}', updated_at`)); same(await sees(), 0);
});

const mine = shape({ sap, projects: T.projects, past: T.past_projects, carry: T.carry_forward_projects, sites: T.settings.find((s) => s.key === "inventory_profit_centres").value }), tally = (list) => list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
await ok("comparing with PS: the totals and every year agree, and a year that does not agree shows", async () => {
  const t = totals(mine), shown = sap.reduce((n, s) => n + s.available_budget, 0);
  same(num(await d.q(block("as left_in_full"))), [{ projects: 510, total_budget: t.budget, released: t.released, commitment: t.ordered, expenditure: t.spent, available_as_ps_shows: shown, left_in_full: t.left, over_spent: t.over }]);
  const years = async () => num(await d.q(block("as projects_differ"))), none = { projects_differ: 0, budget_differs: 0, released_differs: 0, commitment_differs: 0, expenditure_differs: 0 };
  same(await years(), byYear(mine).map((y) => ({ starts_in: String(y.year % 100).padStart(2, "0"), projects: y.count, released: y.released, ...none })));
  await d.run("begin; update sap_projects set released = released + 1 where sap_id = 'CPX-1804'"); same((await years()).filter((y) => y.released_differs !== 0).map((y) => [y.starts_in, y.released_differs]), [["17", 1]]); await d.run("rollback");
});

await ok("comparing with PS: the spellings of IDs, statuses and years", async () => {
  const form = (s) => s.replace(/[A-Za-z]/g, "A").replace(/\d/g, "9"), forms = await d.q(block("as id_form"));
  same(new Map(forms.map((r) => [r.id_form, Number(r.projects)])), new Map([...tally(sap.map((s) => form(s.sap_id)))])); for (const r of forms) same(form(r.example), r.id_form);
  const said = await d.q(block("as spelling")), of = (what) => new Map(said.filter((r) => r.what === what).map((r) => [r.spelling, Number(r.projects)]));
  same([of("status"), of("launch year"), of("budget year")], [tally(sap.map((s) => s.status)), tally(sap.map((s) => s.launch_year)), tally(sap.map((s) => s.budget_year))]);
});

await ok("comparing with PS: projects without a site are the ones the page shows as not known", async () => {
  const r = num(await d.q(block("as site_not_known"))), centres = T.settings.find((s) => s.key === "inventory_profit_centres").value.profit_centres, without = mine.filter((x) => !centres[x.centre]?.site);
  same(r.reduce((n, x) => n + x.site_not_known, 0), mine.filter((x) => !x.site).length); same(new Map(r.map((x) => [x.profit_centre, x.projects])), tally(without.map((x) => x.centre)));
  for (const x of r) same(x.why, x.profit_centre === null ? "not in the ID" : !centres[x.profit_centre] ? "not in the list" : "shared by several sites"); assert.ok(new Set(r.map((x) => x.why)).size === 3); for (const x of r) same(readId(x.example).centre, x.profit_centre);
});

await ok("comparing with PS: what one side has and the other has not", async () => {
  const inPs = new Set(sap.map((s) => key(s.sap_id))), lists = [["Carry forward", T.carry_forward_projects], ["FY 2026-27", T.projects], ["Open Past Projects", T.past_projects]];
  const missing = lists.flatMap(([list, l]) => l.filter((p) => !inPs.has(key(p.code))).map((p) => `${list} ${p.code}`)).sort();
  const sql = block("as spelt_differently"); same((await d.q(sql)).map((r) => `${r.list} ${r.code}`).sort(), missing);
  const some = T.projects.find((p) => inPs.has(key(p.code))); await d.run("begin"); await d.q("update projects set code = replace(code, '.', '. ') where id = $1", [some.id]);
  same((await d.q(sql)).filter((r) => r.spelt_differently).map((r) => [r.list, r.spelt_differently]), [["FY 2026-27", some.code]]); await d.run("rollback");
  const held = new Set(lists.flatMap(([, l]) => l.map((p) => key(p.code)))), out = mine.filter((x) => !held.has(key(x.id))), years = num(await d.q(block("as not_in_the_portal")));
  same(years.map((y) => [y.launch_year, y.in_ps, y.not_in_the_portal]), [...byYear(mine)].reverse().map((y) => [y.short, y.count, out.filter((x) => x.year === y.year).length]));
  const now = out.filter((x) => x.year === 2026); same(years.map((y) => (y.which ? y.which.split(" · ").length : 0)), years.map((y) => (y.launch_year === "26-27" ? now.length : 0)));
});

await ok("the way back restores the access and the layout of 23 Dec, a sync goes on working, and it can go forward again", async () => {
  await d.run(block("alter policy sap_projects_read"));
  await d.run(migration(DEC23).match(/create or replace function public\.sap_ingest[\s\S]*?\$\$;/)[0]);
  same({ rules: (await rules()).filter((r) => r.tablename !== "sap_breakdowns"), layout: await layout() }, day23);
  same(await d.as("guest", () => d.q("select can_view_sap() as may, (select count(*)::int from sap_projects) as projects, (select count(*)::int from sap_breakdowns) as tables")), [{ may: false, projects: 0, tables: 0 }]);
  same(await d.as("pmo", () => d.one("select count(*)::int from sap_projects")), 510);
  same(await d.ingest(snap("20261228T090000-sample", 28)), { projects: 510, changed: 0, added: 0, gone: 0 }); same(await d.one("select sap_seen('20261228T090000-sample')"), true);
  await d.migrate(DEC28); same(await d.ingest(snap("20261228T090000-sample", 28)), { again: true, projects: 510, filled: 0, tables: 5 }); same(await d.as("pmo", () => d.one("select count(*)::int from sap_breakdowns")), 5);
});

await ok("every SQL block of the document was run", async () => { same(blocks.filter((b) => !b.used).map((b) => b.sql), []); });
await d.close(); done();
