// Prints one SQL query that names every table, column and setting the Simulation reads and the database does not have (empty = all there).
// Run it after a database change and before a presentation: node scripts/sim/columns.mjs   (names only, no data; json stands for any type)
const L = new URL("../../src/sim/live/", import.meta.url);
const { TABLES, SETTINGS_KEYS, columnsOf } = await import(new URL("schema.js", L));
const q = (s) => `'${s.replace(/'/g, "''")}'`, KIND = { u: "uuid", d: "date", ts: "timestamp", j: "json", b: "boolean", n: "number", t: "text", e: "text" };
const want = Object.keys(TABLES).flatMap((t) => columnsOf(t).map((c) => `(${q(t)},${q(c.name)},${q(KIND[c.type] || "?")})`));
console.log(`with want(t, c, kind) as (values
${want.reduce((a, v, i) => a + (i ? (i % 6 ? "," : ",\n") : "") + v, "")}
), have as (
  select table_name t, column_name c, case when data_type like 'timestamp%' then 'timestamp' when data_type like 'json%' then 'json' when data_type in ('uuid', 'date', 'boolean') then data_type
    when data_type in ('smallint', 'integer', 'bigint', 'numeric', 'real', 'double precision') then 'number' else 'text' end kind
  from information_schema.columns where table_schema = 'public'
)
select 'column' as what, w.t || '.' || w.c as name, case when h.c is null then 'missing' else 'is ' || h.kind || ', expected ' || w.kind end as look
  from want w left join have h using (t, c) where h.c is null or (h.kind <> w.kind and w.kind <> 'json')
union all
select 'setting', k, 'missing' from unnest(array[${SETTINGS_KEYS.map(q).join(", ")}]) k where not exists (select 1 from settings s where s.key = k)
order by 1, 2;`);
