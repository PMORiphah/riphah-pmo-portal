// The database change of 28 Dec 2026 (supabase/migrations/20261228_sap_all_projects.sql) on a local Postgres 17 with invented data.
//   PGLITE=<folder with @electric-sql/pglite@0.4.6> node scripts/sap/allProjectsDb.test.mjs      (how to get it: localDb.mjs)
import assert from "node:assert/strict";
import { build } from "../check/data.mjs";
import { loadAll } from "../../src/allProjects/load.js";
import { shape, totals, byYear } from "../../src/allProjects/data.js";
import { open, addPortal, migration, checks, DEC23, DEC28 } from "./localDb.mjs";
import { report } from "./psSync.mjs";

const { ok, done } = checks(), { tables: T } = build(), same = assert.deepEqual, clone = structuredClone;
const FOUR = ["sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns"], NEW = ["budget_year", "planned_qty", "actual_qty", "utilization_display", "available_budget"];
const OLD = "sap_id, description, launch_year, total_budget, released, commitment, expenditure, status, first_seen, changed_at, seen_at, prior_released, kept, removed";

const { projects: PROJECTS, tables: TABLES, snap } = await report(T);
const amounts = (p, x) => ({ ...p, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v === null ? null : String(v)])) });
const setting = (d, v) => d.q("update settings set value = $1 where key = 'sap_all_years'", [v]);
const count = (d, who, t) => d.as(who, () => d.one(`select count(*)::int from ${t}`));

// As on 23 Dec: the first change applied, one snapshot laid out by the old function (which was given no tables), and the PMO's own two fields used.
const before = await open(); await before.migrate(DEC23);
same(await before.ingest(snap("first", 23, PROJECTS, null)), { projects: 510, changed: 0, added: 510, gone: 0 });
await before.q("update sap_projects set prior_released = 9000000, kept = '{\"project.released\": {\"sap\": 5, \"at\": \"2026-12-24\"}}' where sap_id = 'RU.261040-09'");
const state = async (d) => ({
  projects: await d.q(`select ${OLD} from sap_projects order by sap_id`), changes: await d.q("select * from sap_changes order by id"),
  syncs: await d.q("select id, captured_at, received_at, report_date, report_mode, projects, changed, added, last_same_at from sap_syncs order by captured_at"),
});
const day23 = await state(before), d = await before.copy();

await ok("the file takes nothing away: none of the words the SQL tool holds, no old column or table changed", async () => {
  const sql = migration(DEC28); same(sql.match(/\b(drop|delete|truncate)\b/gi), null);
  await d.migrate(DEC28); same(await state(d), day23);
  same(await d.q(`select count(*)::int as n from sap_projects where num_nonnulls(${NEW.join()}) > 0`), [{ n: 0 }]);
  same(await d.q("select complete from sap_syncs"), [{ complete: false }]);
});

const everything = async (x) => ({
  ...(await state(x)), full: await x.q("select to_jsonb(p) from sap_projects p order by sap_id"), syncs2: await x.q("select to_jsonb(s) from sap_syncs s"),
  tables: await x.q("select * from sap_breakdowns order by view, n"), settings: await x.q("select * from settings order by key"),
  functions: await x.q("select proname, pg_get_functiondef(oid) as def, proacl::text from pg_proc where pronamespace = 'public'::regnamespace order by proname"),
  policies: await x.q("select tablename, policyname, cmd, roles::text, qual, with_check from pg_policies order by 1, 2"),
  rights: await x.q("select relname, relrowsecurity, relacl::text from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1"),
  columns: await x.q("select table_name, column_name, data_type, column_default, is_nullable from information_schema.columns where table_schema = 'public' order by 1, ordinal_position"),
  checks: await x.q("select conrelid::regclass::text as t, conname, pg_get_constraintdef(oid) as def from pg_constraint where connamespace = 'public'::regnamespace order by 1, 2"),
});

await ok("run a second time it changes nothing, and the PMO's choice about senior management stays", async () => {
  const x = await d.copy(); await x.ingest(snap("first", 23)); await setting(x, { guests: true });
  const was = await everything(x); await x.migrate(DEC28); same(await everything(x), was); same(was.settings.find((s) => s.key === "sap_all_years").value, { guests: true });
  await x.close();
});

const filled = async (x) => x.q(`select sap_id, ${NEW.join()} from sap_projects order by sap_id collate "C"`);
const asShown = PROJECTS.map((p) => ({ sap_id: p.project_id, ...Object.fromEntries(NEW.map((k) => [k, p[k]])) }));
await ok("the snapshot of 23 Dec laid out again fills every new column and the five tables, and writes no change", async () => {
  same(await d.ingest(snap("first", 23)), { again: true, projects: 510, filled: 510, tables: 5 });
  same(await state(d), day23); same(await filled(d), asShown); same(await d.q("select complete from sap_syncs"), [{ complete: true }]);
  // the same as the invented tables the PS page was drawn from
  const byId = new Map(asShown.map((r) => [r.sap_id, r]));
  for (const s of T.sap_projects) { const r = byId.get(s.sap_id); same(NEW.map((k) => (k === "available_budget" ? Number(r[k]) : r[k])), NEW.map((k) => s[k])); }
  same(await d.q("select view, n, columns, rows from sap_breakdowns order by view, n"), T.sap_breakdowns.map(({ view, n: k, columns, rows }) => ({ view, n: k, columns, rows })).sort((a, b) => (a.view + a.n < b.view + b.n ? -1 : 1)));
  same(await d.ingest(snap("first", 23)), { again: true, projects: 510, filled: 0, tables: 5 }); same(await state(d), day23);
});

// ── the old behaviour, step by step beside the new one ──
await ok("every other snapshot is treated exactly as before: amounts, changes, new, gone, back again, refused", async () => {
  const a = await before.copy(), b = await before.copy(); await b.migrate(DEC28);
  const P = clone(PROJECTS), pick = (i) => P[i * 7], edit = (list, m) => list.map((p) => (m[p.project_id] ? { ...p, ...m[p.project_id] } : p));
  const extra = ["IT.271010-90", "RU.271030-91"].map((id, i) => ({ ...P[0], project_id: id, description: `NEW ${i}`, launch_year: "26-27", released_budget: String(500000 + i) }));
  const moved = edit(P, {
    [pick(1).project_id]: amounts({}, { released_budget: 7000001.5, expenditure: 12 }), [pick(2).project_id]: amounts({}, { commitment: 99 }), [pick(3).project_id]: amounts({}, { total_budget: 1 }),
    [pick(4).project_id]: { description: "ONLY THE NAME", status: "Closed" }, [pick(5).project_id]: { launch_year: "2025-26", available_budget: "17", budget_year: "2026" },
  });
  const withNew = [...moved, ...extra].filter((p) => p.project_id !== pick(6).project_id), back = [...edit(withNew, {}), amounts(pick(6), { released_budget: 3 })];
  const steps = [["again", snap("first", 23)], ["older", snap("older", 22, moved)], ["moved", snap("s2", 24, moved)], ["the first once more, no longer the latest", snap("first", 23)], ["new and gone", snap("s3", 25, withNew)], ["back again", snap("s4", 26, back)],
    ["79 in 100", snap("s5", 27, P.slice(0, 404))], ["a rounded amount", snap("s6", 27, edit(P, { [P[9].project_id]: { released_budget: null, shown: { released_budget: "1.3M" } } }))],
    ["no projects", snap("s7", 27, [])], ["no id", { ...snap("x", 27), id: null }], ["no time", { ...snap("x", 27), captured_at: null }],
    ["80 in 100", snap("s8", 28, back.slice(0, Math.ceil(back.length * 0.8)))], ["all back", snap("s9", 29, back)], ["same figures, later", snap("s10", 30, back)]];
  const marks = { a: [], b: [] }, at = (list, t) => list.findLastIndex((m) => m <= t.getTime());
  const plain = async (x, m) => { const s = await state(x); for (const r of [...s.projects, ...s.syncs, ...s.changes]) for (const k of Object.keys(r)) if (r[k] instanceof Date && k !== "captured_at") r[k] = at(m, r[k]); return s; };
  const pause = () => new Promise((r) => setTimeout(r, 6)), run = async (x, m, p) => { await pause(); m.push(Date.now()); await pause(); return x.ingest(p).catch((e) => ({ refused: e.message })); };
  const said = [];
  for (const [name, p] of steps) {
    const r = await run(a, marks.a, p), s = await run(b, marks.b, p); said.push(r.refused || (r.skipped ? "skipped" : `${r.changed} changed, ${r.added} added, ${r.gone} gone`));
    if (name === "again") { same(r, { skipped: true }); assert.equal(s.again, true); } else { if (s.tables !== undefined) { same(s.tables, 5); delete s.tables; } same(s, r, name); }
    same(await plain(b, marks.b), await plain(a, marks.a), name);
  }
  same(said, ["skipped", "skipped", "3 changed, 0 added, 0 gone", "skipped", "0 changed, 2 added, 1 gone", "0 changed, 1 added, 0 gone",
    "only 404 projects: not the full report", "a rounded or missing amount", "not a snapshot", "not a snapshot", "not a snapshot", "0 changed, 0 added, 102 gone", "0 changed, 102 added, 0 gone", "0 changed, 0 added, 0 gone"]);
  same(await filled(b), back.map((p) => ({ sap_id: p.project_id, ...Object.fromEntries(NEW.map((k) => [k, p[k]])) })).sort((x, y) => (x.sap_id < y.sap_id ? -1 : 1)));
  await a.close(); await b.close();
});

await ok("the very first snapshot of an empty database is still the starting point, with everything in it", async () => {
  const x = await open(); await x.migrate(DEC23); await x.migrate(DEC28);
  same(await x.ingest(snap("first", 23)), { projects: 510, changed: 0, added: 510, gone: 0, tables: 5 }); same(await filled(x), asShown);
  same(await x.q("select (select count(*)::int from sap_changes) as changes, (select bool_and(complete) from sap_syncs) as complete"), [{ changes: 0, complete: true }]); await x.close();
});

await ok("what PS leaves empty stays empty; a shortened available amount is not guessed", async () => {
  const x = await d.copy(), P = clone(PROJECTS), odd = [{ budget_year: "—", available_budget: null, shown: { available_budget: "1.2M" } }, { budget_year: "", planned_qty: " 12 " }, { budget_year: "N/A", available_budget: "0.25" }, { budget_year: " 2025, 2026 " }];
  odd.forEach((o, i) => Object.assign(P[i], o));
  await x.ingest(snap("dash", 24, P)); const r = Object.fromEntries((await filled(x)).map((p) => [p.sap_id, p]));
  same([0, 1, 2, 3].map((i) => r[P[i].project_id].budget_year), [null, null, null, "2025, 2026"]); same([r[P[0].project_id].available_budget, r[P[2].project_id].available_budget, r[P[1].project_id].planned_qty], [null, "0.25", "12"]); await x.close();
});

// ── PS's own tables ──
const seen = (x, who = "pmo") => x.as(who, () => x.q("select view, n, sync_id from sap_breakdowns order by view, n")), names = async (x) => (await seen(x)).map((b) => `${b.view}${b.n}`);
await ok("PS's tables follow the latest full report: fewer hide the rest, none hides all, they return, a broken one is left out", async () => {
  const x = await d.copy(); same(await names(x), ["category0", "pivots0", "pivots1", "plant0", "year0"]);
  await x.ingest(snap("t1", 24, PROJECTS, TABLES.slice(0, 2))); same(await names(x), ["category0", "plant0"]);
  same((await x.ingest(snap("t2", 25, PROJECTS, []))).tables, 0); same(await names(x), []); same((await x.q("select count(*)::int as n from sap_breakdowns"))[0].n, 5);
  await x.ingest(snap("t3", 26)); same(new Set((await seen(x)).map((b) => b.sync_id)), new Set(["t3"])); same((await names(x)).length, 5);
  same((await x.ingest(snap("t4", 27, PROJECTS, [{ view: "year", columns: "x", rows: [] }, { columns: [], rows: [] }, null, { view: "plant", columns: ["PLANT"], rows: [["A"]] }]))).tables, 1); same(await names(x), ["plant0"]);
  await x.ingest(snap("t2", 25)); same(await names(x), ["plant0"]);   // an older report cannot bring its tables back
  await x.close();
});
await ok("a sender that gives no tables (the old ps-intake) hides the earlier ones, and its snapshot is asked for again until they are there", async () => {
  const x = await d.copy(), complete = () => x.one("select complete from sap_syncs where id = 'old'"); same((await x.ingest(snap("old", 24, PROJECTS, null))).tables, 0); same([await names(x), await complete(), await x.one("select sap_seen('old')")], [[], false, true]);
  same(await x.ingest(snap("old", 24)), { again: true, projects: 510, filled: 0, tables: 5 }); same([(await names(x)).length, await complete(), await x.one("select sap_seen('old')")], [5, true, false]); await x.close();
});
await ok("sap_seen notes the reading and asks for the snapshot only while something of it is missing", async () => {
  const x = await before.copy(); await x.migrate(DEC28); same(await x.one("select sap_seen('first')"), true); assert.ok(await x.one("select last_same_at from sap_syncs"));
  await x.ingest(snap("first", 23)); same(await x.one("select sap_seen('first')"), false); same(await x.one("select sap_seen('never laid out')"), true); await x.close();
});

// ── who may read and write ──
const SETTINGS = [["not there", undefined], ["as it starts", { guests: false }], ["on", { guests: true }], ["a word, not true", { guests: "true" }], ["empty", {}], ["nothing", null]];
for (const wide of [true, false]) await ok(`who reads what, setting off and on (${wide ? "a database that opens new tables by itself" : "one that opens nothing by itself"})`, async () => {
  const x = await open({ wide }); await x.migrate(DEC23); await x.migrate(DEC28); await x.q("insert into settings (key, value) values ('inventory_profit_centres', $1)", [T.settings.find((s) => s.key === "inventory_profit_centres").value]);
  await x.ingest(snap("first", 23)); await x.ingest(snap("second", 24, [amounts(PROJECTS[0], { expenditure: 1 }), ...PROJECTS.slice(1)])); const all = [510, 2, 1, 5];
  same(await x.q("select value from settings where key = 'sap_all_years'"), [{ value: { guests: false } }]);
  for (const [name, v] of SETTINGS) {
    if (v === undefined) await x.q("update settings set key = 'elsewhere' where key = 'sap_all_years'"); else { await x.q("update settings set key = 'sap_all_years' where key = 'elsewhere'"); await setting(x, v); }
    const on = v?.guests === true, sees = { pmo: true, head: true, guest: on, guestOff: false, pm: false, campusPm: false, unknown: false };
    for (const [who, may] of Object.entries(sees)) {
      same(await x.as(who, () => x.one("select can_view_sap()")), may, `${who}, ${name}`);
      const got = []; for (const t of FOUR) got.push(await count(x, who, t)); same(got, may ? all : [0, 0, 0, 0], `${who}, ${name}`);
      same((await x.as(who, () => x.q("select * from sap_sites()"))).length, may ? 12 : 0, `${who}, sites, ${name}`);
    }
    for (const t of FOUR) assert.match(await x.refused("anon", `select 1 from ${t}`), /permission denied for table/);
    for (const f of ["can_view_sap()", "sap_sites()"]) assert.match(await x.refused("anon", `select ${f}`), /permission denied for function/);
  }
  same(await x.as("guest", () => x.q("select key from settings where key in ('sap_all_years', 'inventory_profit_centres')")), []);   // the settings themselves stay with the PMO
  same(await x.q("select relname from pg_class where relname = any($1) and relrowsecurity order by 1", [FOUR]), [...FOUR].sort().map((relname) => ({ relname })));

  // writing: the PMO its two fields, the backend the figures, nobody else anything
  await setting(x, { guests: true });
  const touch = (who, sql) => x.as(who, () => x.q(`${sql} returning sap_id`)), PF = "update sap_projects set prior_released = 5 where sap_id = 'CPX-1804'", KEPT = "update sap_projects set kept = '{\"a\": 1}' where sap_id = 'CPX-1804'";
  for (const sql of [PF, KEPT]) { same((await touch("pmo", sql)).length, 1); for (const who of ["head", "guest", "pm", "campusPm"]) same((await touch(who, sql)).length, 0, who); assert.match(await x.refused("anon", sql), /permission denied/); }
  for (const who of ["pmo", "head", "guest", "pm", "anon"]) {
    for (const c of [...NEW, "released", "removed", "description"]) assert.match(await x.refused(who, `update sap_projects set ${c} = null`), /permission denied/, `${who} ${c}`);
    for (const t of FOUR) { assert.match(await x.refused(who, `delete from ${t}`), /permission denied/, `${who} ${t}`); assert.match(await x.refused(who, `insert into ${t} default values`), /permission denied/, `${who} ${t}`); }
    for (const sql of ["update sap_breakdowns set current = false", "update sap_syncs set complete = true", "update sap_changes set old = 1"]) assert.match(await x.refused(who, sql), /permission denied/, `${who} ${sql}`);
    for (const f of ["sap_ingest('{}')", "sap_seen('first')", "sap_same('first')", "sap_rows('{}')"]) assert.match(await x.refused(who, `select ${f}`), /permission denied for function/, `${who} ${f}`);
  }
  same((await x.as("backend", () => x.ingest(snap("third", 25)))).tables, 5); same(await x.as("backend", () => x.one("select sap_seen('second')")), false); same(await x.as("backend", () => x.one("select count(*)::int from sap_breakdowns")), 5);
  await x.close();
});

await ok("the access question is asked once for a list, not once a row", async () => {
  const x = await d.copy(), plan = (await x.as("pmo", () => x.q("explain select * from sap_projects"))).map((r) => r["QUERY PLAN"]).join("\n"); assert.match(plan, /InitPlan/); assert.doesNotMatch(plan, /Filter: .*can_view_sap/); await x.close();
});

// ── what the page gets: its own load.js and data.js on this database, answered the way the portal's API answers ──
const page = await d.copy(); await addPortal(page, T);
const api = (x, who) => async (path, o) => {
  const u = new URL(path, "https://db.example"), t = u.pathname.split("/").pop(), p = u.searchParams;
  if (o?.method === "POST") return x.as(who, async () => { const r = await x.q(`select coalesce(json_agg(r), '[]') as v from ${t}() r`); return r[0].v; });
  const where = [...p].filter(([k]) => !["select", "order", "limit", "offset"].includes(k)).map(([k, v]) => { const [op, val] = [v.slice(0, v.indexOf(".")), v.slice(v.indexOf(".") + 1)]; return op === "is" ? `${k} is ${val}` : `${k} = '${val}'`; });
  const sql = `select ${p.get("select")} from ${t}${where.length ? ` where ${where.join(" and ")}` : ""}${p.get("order") ? ` order by ${p.get("order").replaceAll(".", " ")}` : ""} limit ${p.get("limit") || "all"} offset ${p.get("offset") || 0}`;
  return x.as(who, () => x.one(`select coalesce(json_agg(r), '[]') from (${sql}) r`));
};
const expected = shape({
  sap: T.sap_projects.map((s) => ({ ...s, prior_released: s.sap_id === "RU.261040-09" ? 9000000 : 0 })), projects: T.projects, past: T.past_projects, carry: T.carry_forward_projects,
  benefits: T.benefit_realization_list.filter((b) => !b.removed), sites: T.settings.find((s) => s.key === "inventory_profit_centres").value,
});
await ok("the page's own loading works for each person: all 510 with every column, or nothing", async () => {
  const get = async (who) => { const r = await loadAll(api(page, who), "t"); return { r, rows: shape(r) }; };
  for (const v of [false, true]) {
    await setting(page, { guests: v });
    for (const [who, may] of [["pmo", true], ["head", true], ["guest", v], ["pm", false]]) {
      const { r, rows } = await get(who); same([rows.length, r.breakdowns.length, r.syncs.length, r.sites.length], may ? [510, 5, 1, 12] : [0, 0, 0, 0], who);
    }
  }
  const { r, rows } = await get("guest"), plain = (list) => list.map(({ firstSeen, changedAt, seenAt, project, past, carry, benefits, ...x }) => ({ ...x, project: project?.id, past: past?.id, carry: carry.length, benefits: benefits.length }));
  same(plain(rows), plain(expected)); same(totals(rows), totals(expected)); same(byYear(rows).map((y) => [y.short, y.count, y.released]), byYear(expected).map((y) => [y.short, y.count, y.released]));
  same(Object.keys(r.breakdowns[0]), ["view", "n", "columns", "rows"]);
});
await ok("before the change the page still loads what there is, with the sites from the PMO's setting", async () => {
  const x = await before.copy(); await addPortal(x, T);
  const r = await loadAll(api(x, "pmo"), "t"); same([r.sap.length, r.breakdowns, "budget_year" in r.sap[0]], [510, [], false]);
  same(shape(r).map((p) => [p.id, p.site]), expected.map((p) => [p.id, p.site])); await x.close();
});

await page.close(); await d.close(); await before.close(); done();
