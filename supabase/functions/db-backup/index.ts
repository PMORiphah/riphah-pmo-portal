// One-off logical backup of the PMO database (21 Dec 2026, before the move from the Pro plan to the Free plan).
// Pro daily backups are physical (Postgres 17): restorable but not downloadable, and they are gone on the Free plan.
// This function reads the database with SUPABASE_DB_URL and writes, to Cloudflare R2 under db-backups/<stamp>/:
//   schema.sql            types, tables, constraints, indexes, RLS + policies, functions, views, triggers, grants, cron jobs
//   data/<schema>.<table>.json.gz   every row of every public table, plus auth.users, auth.identities, storage.buckets,
//                                   storage.objects (metadata only; the files themselves are in R2 / Supabase Storage)
//   manifest.json         row count and byte size per file
// Not exported: vault secrets (their values are in the private handover document), sessions/refresh tokens, logs.
// The objects are not recorded in r2_objects, so the `files` function never hands out links for them.
// Auth: the cron secret only (called once from SQL via net.http_post). Returns the manifest plus 1-hour signed GET links.
import postgres from "npm:postgres@3.4.5";
import { AwsClient } from "npm:aws4fetch@1.0.20";

const env = (n: string) => (Deno.env.get(n) ?? "").trim();
const r2 = () => new AwsClient({ accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY"), service: "s3", region: "auto" });
const url = (path: string) =>
  `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${encodeURIComponent(env("R2_BUCKET"))}/${path.split("/").map(encodeURIComponent).join("/")}`;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });

async function gzip(text: string): Promise<Uint8Array> {
  const cs = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(cs).arrayBuffer());
}
async function put(path: string, bytes: Uint8Array, type: string) {
  const res = await r2().fetch(url(path), { method: "PUT", body: bytes as unknown as BodyInit, headers: { "content-type": type } });
  if (!res.ok) throw new Error(`R2 ${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
}
async function signed(path: string) {
  const req = await r2().sign(`${url(path)}?X-Amz-Expires=3600`, { method: "GET", aws: { signQuery: true } });
  return req.url;
}

const SCHEMA_SQL = `
with
ext as (select string_agg(format('create extension if not exists %I with schema %I;', e.extname, n.nspname), E'\\n' order by e.extname) s
        from pg_extension e join pg_namespace n on n.oid = e.extnamespace),
enums as (select string_agg(format('create type public.%I as enum (%s);', t.typname,
            (select string_agg(quote_literal(enumlabel), ', ' order by enumsortorder) from pg_enum where enumtypid = t.oid)), E'\\n' order by t.typname) s
          from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typtype = 'e'),
seqs as (select string_agg(format('create sequence if not exists public.%I;', c.relname), E'\\n' order by c.relname) s
         from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'S'),
tbls as (select string_agg(format(E'create table public.%I (\\n%s\\n);', c.relname,
           (select string_agg(format('  %I %s%s%s', a.attname, format_type(a.atttypid, a.atttypmod),
                     case when a.attgenerated = 's' then format(' generated always as (%s) stored', pg_get_expr(d.adbin, d.adrelid))
                          when d.adbin is not null then ' default ' || pg_get_expr(d.adbin, d.adrelid) else '' end,
                     case when a.attnotnull then ' not null' else '' end), E',\\n' order by a.attnum)
              from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
             where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped)), E'\\n\\n' order by c.relname) s
         from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'),
cons as (select string_agg(format('alter table public.%I add constraint %I %s;', c.relname, k.conname, pg_get_constraintdef(k.oid)), E'\\n'
           order by case k.contype when 'p' then 0 when 'u' then 1 when 'c' then 2 else 3 end, c.relname, k.conname) s
         from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r'),
idx as (select string_agg(pg_get_indexdef(i.indexrelid) || ';', E'\\n' order by c.relname) s
        from pg_index i join pg_class c on c.oid = i.indexrelid join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and not exists (select 1 from pg_constraint k where k.conindid = i.indexrelid)),
funcs as (select string_agg(pg_get_functiondef(p.oid) || ';', E'\\n\\n' order by p.proname) s
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.prokind in ('f','p')
            and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
views as (select string_agg(format(E'create or replace view public.%I%s as\\n%s', c.relname,
            case when c.reloptions is not null then ' with (' || array_to_string(c.reloptions, ', ') || ')' else '' end,
            pg_get_viewdef(c.oid, true)), E'\\n\\n' order by c.oid) s
          from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'v'),
rls as (select string_agg(format('alter table public.%I enable row level security;', c.relname), E'\\n' order by c.relname) s
        from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity),
pols as (select string_agg(format('create policy %I on %I.%I as %s for %s to %s%s%s;', policyname, schemaname, tablename, permissive, cmd,
            array_to_string(roles, ', '), case when qual is not null then ' using (' || qual || ')' else '' end,
            case when with_check is not null then ' with check (' || with_check || ')' else '' end), E'\\n' order by schemaname, tablename, policyname) s
         from pg_policies where schemaname in ('public', 'storage')),
trg as (select string_agg(pg_get_triggerdef(t.oid) || ';', E'\\n' order by c.relname, t.tgname) s
        from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
        where not t.tgisinternal and (n.nspname = 'public' or (n.nspname = 'auth' and c.relname = 'users'))),
grt as (select string_agg(format('grant %s on public.%I to %I;', privs, table_name, grantee), E'\\n' order by table_name, grantee) s
        from (select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) privs
                from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon','authenticated','service_role')
               group by table_name, grantee) g),
fgr as (select string_agg(format('grant execute on function public.%I(%s) to %I;', p.proname, pg_get_function_identity_arguments(p.oid), r.rolname), E'\\n') s
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        cross join (select rolname from pg_roles where rolname in ('anon','authenticated','service_role')) r
        where n.nspname = 'public' and has_function_privilege(r.rolname, p.oid, 'execute')
          and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
crn as (select string_agg(format('select cron.schedule(%L, %L, %L);', jobname, schedule, command), E'\\n' order by jobid) s from cron.job)
select concat_ws(E'\\n\\n',
  '-- PMO database: logical schema export (db-backup function). Restore order: extensions, types, tables, functions, constraints, indexes, views, RLS, policies, triggers, grants, then the data files, then cron.',
  '-- Extensions', (select s from ext), '-- Types', (select s from enums), '-- Sequences', (select s from seqs),
  '-- Tables', (select s from tbls), '-- Functions', (select s from funcs), '-- Constraints', (select s from cons),
  '-- Indexes', (select s from idx), '-- Views', (select s from views), '-- Row level security', (select s from rls),
  '-- Policies', (select s from pols), '-- Triggers', (select s from trg), '-- Table grants', (select s from grt),
  '-- Function grants', (select s from fgr), '-- Cron jobs (vault secrets must exist first)', (select s from crn)) as ddl`;

Deno.serve(async (req) => {
  const CRON = env("CRON_SECRET");
  if (!CRON || req.headers.get("x-cron-secret") !== CRON) return json({ error: "forbidden" }, 403);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const base = `db-backups/${stamp}`;
  const sql = postgres(env("SUPABASE_DB_URL"), { max: 1, prepare: false, idle_timeout: 5 });
  const manifest: { file: string; rows: number | null; bytes: number }[] = [];
  try {
    await sql`set statement_timeout = '120s'`;
    const [{ ddl }] = await sql.unsafe(SCHEMA_SQL);
    const schemaBytes = new TextEncoder().encode(ddl as string);
    await put(`${base}/schema.sql`, schemaBytes, "application/sql");
    manifest.push({ file: "schema.sql", rows: null, bytes: schemaBytes.length });

    const tables = await sql`
      select n.nspname as s, c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where c.relkind = 'r' and (n.nspname = 'public'
          or (n.nspname = 'auth' and c.relname in ('users', 'identities'))
          or (n.nspname = 'storage' and c.relname in ('buckets', 'objects')))
       order by n.nspname, c.relname`;
    for (const { s, t } of tables) {
      const id = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
      const q = `select count(*)::int as n, coalesce(json_agg(x), '[]'::json)::text as j from ${id(s)}.${id(t)} x`;
      const [{ n, j }] = await sql.unsafe(q);
      const gz = await gzip(j as string);
      const file = `data/${s}.${t}.json.gz`;
      await put(`${base}/${file}`, gz, "application/gzip");
      manifest.push({ file, rows: n as number, bytes: gz.length });
    }
    const man = new TextEncoder().encode(JSON.stringify({ created_at: new Date().toISOString(), base, files: manifest }, null, 1));
    await put(`${base}/manifest.json`, man, "application/json");
    const links: Record<string, string> = {};
    for (const f of [...manifest.map((m) => m.file), "manifest.json"]) links[f] = await signed(`${base}/${f}`);
    return json({ ok: true, base, files: manifest.length, rows: manifest.reduce((a, m) => a + (m.rows ?? 0), 0), manifest, links });
  } catch (e) {
    return json({ ok: false, base, done: manifest.length, error: String(e instanceof Error ? e.message : e).slice(0, 500) }, 500);
  } finally {
    await sql.end({ timeout: 2 });
  }
});
