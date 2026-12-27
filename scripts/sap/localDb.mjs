// A throw-away Postgres 17 in memory, with small stand-ins for what surrounds the SAP tables in the portal's database: sign-in,
// the three database roles, the role helpers, user_profiles and settings. Everything in it is invented; nothing is contacted.
// PGlite is not one of the portal's packages. Install it anywhere outside the repo and say where:
//   npm i --prefix <folder> @electric-sql/pglite@0.4.6        (0.4 is Postgres 17, like the real database; 0.5 and later are newer)
//   PGLITE=<folder> node scripts/sap/allProjectsDb.test.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const migration = (name) => readFileSync(join(ROOT, "supabase/migrations", `${name}.sql`), "utf8");
export const DEC23 = "20261223_sap_projects", DEC28 = "20261228_sap_all_projects";

/** The people of the tests: database role, and their row in user_profiles. */
const id = (n) => `00000000-0000-4000-8000-0000000000${n}`;
export const WHO = {
  pmo: { id: id(10), role: "pmo" }, head: { id: id(11), role: "guest" }, guest: { id: id(12), role: "guest" }, guestOff: { id: id(13), role: "guest", off: true },
  pm: { id: id(14), role: "project_manager" }, campusPm: { id: id(15), role: "project_manager" }, unknown: { id: id(16) }, anon: { db: "anon" }, backend: { db: "service_role" },
};

const ROLES = "create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;";
const WIDE = ["tables", "functions"].map((x) => `alter default privileges in schema public grant all on ${x} to anon, authenticated, service_role;`).join("\n");
const AROUND = `
create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
create table public.user_profiles (id uuid primary key, username text not null, role text not null, is_active boolean not null default true);
create table public.settings (key text primary key, value jsonb, updated_at timestamptz not null default now());
create function public.current_user_role() returns text language sql stable security definer set search_path to 'public', 'pg_temp' as $$ select role from user_profiles where id = auth.uid() and is_active $$;
create function public.is_pmo() returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$ select current_user_role() = 'pmo' $$;
create function public.is_head_pmo() returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select exists (select 1 from settings s join user_profiles u on u.id = auth.uid() where s.key = 'head_pmo' and u.is_active and coalesce(s.value -> 'user_ids', '[]'::jsonb) ? auth.uid()::text) $$;
alter table public.user_profiles enable row level security; alter table public.settings enable row level security;
create policy settings_read on public.settings for select to authenticated using (public.is_pmo() or key in ('dashboard_kpis', 'team_config'));
create policy settings_head_view on public.settings for select to authenticated using (public.is_head_pmo() and key <> 'welcome_email');
create policy settings_write on public.settings for all to authenticated using (public.is_pmo()) with check (public.is_pmo());
grant select on public.settings to authenticated;
`;

/** wide: new tables and functions are open to every database role until a migration closes them (Supabase before 30 Oct 2026). */
export async function open({ wide = true } = {}) {
  const dir = process.env.PGLITE;
  if (!dir) { console.error("Not run: PGlite is missing. See the first lines of scripts/sap/localDb.mjs."); process.exit(2); }
  const { PGlite } = createRequire(join(resolve(dir), "here.js"))("@electric-sql/pglite"), db = await PGlite.create();
  await db.exec(ROLES + (wide ? WIDE : "") + AROUND);
  for (const [name, w] of Object.entries(WHO)) if (w.role) await db.query("insert into user_profiles values ($1, $2, $3, $4)", [w.id, name, w.role, !w.off]);
  await db.query("insert into settings (key, value) values ('head_pmo', $1)", [{ user_ids: [WHO.head.id] }]);
  return wrap(db);
}

function wrap(db) {
  const q = async (sql, args) => (await db.query(sql, args)).rows, one = async (sql, args) => Object.values((await q(sql, args))[0] || {})[0];
  /** Runs fn signed in as one of WHO and takes back what it did, unless keep is set. One at a time: there is a single connection. */
  let turn = Promise.resolve();
  const as = (who, fn, keep) => {
    const w = WHO[who], done = turn.then(async () => {
      let end = "rollback"; await db.exec("begin");
      try {
        await db.query("select set_config('request.jwt.claims', $1, true)", [w.id ? JSON.stringify({ sub: w.id, role: "authenticated" }) : ""]);
        await db.exec(`set local role ${w.db || "authenticated"}`);
        const r = await fn(); if (keep) end = "commit"; return r;
      } finally { await db.exec(end); }
    });
    turn = done.catch(() => {}); return done;
  };
  /** A call the way ps-intake makes it: by name, with named values, as the backend. */
  const rpc = (name, args) => as("backend", () => one(`select ${name}(${Object.keys(args).map((k, i) => `${k} => $${i + 1}`)})`, Object.values(args)), true);
  /** What Postgres says when it refuses, or null when it lets it through. */
  const refused = async (who, sql, args) => as(who, () => db.query(sql, args)).then(() => null, (e) => e.message);
  return { q, one, as, refused, rpc, run: (sql) => db.exec(sql), migrate: (name) => db.exec(migration(name)), ingest: (p) => one("select sap_ingest($1)", [p]),
    copy: async () => wrap(await db.clone()), close: () => db.close() };
}

const PORTAL = {
  projects: "id text, code text, name text, campus text, portfolio text, workflow_stage text, amount_released numeric, df_recommended_amount numeric, bac numeric, payments_made numeric, pct_complete numeric, start_date text, end_date text, actual_end_date text",
  past_projects: "id text, code text, name text, campus text, fiscal_year text, status text, approved_amount numeric, released_amount numeric",
  carry_forward_projects: "code text, name text, amount numeric, status text",
  benefit_realization_list: "project_code text, category text, budget numeric, revenue numeric, revenue_as_of text, description text, status text, removed boolean",
};
/** Adds the portal's own lists that All Projects looks beside SAP, and the list of profit centres, with the invented rows. */
export async function addPortal(d, T) {
  for (const [t, cols] of Object.entries(PORTAL)) { await d.run(`create table ${t} (${cols}); grant select on ${t} to authenticated`); await d.q(`insert into ${t} select * from jsonb_populate_recordset(null::${t}, $1)`, [T[t]]); }
  await d.q("insert into settings (key, value) values ('inventory_profit_centres', $1)", [T.settings.find((s) => s.key === "inventory_profit_centres").value]);
}

/** Counts the checks of a test file and says which one failed, without printing PGlite's own source. */
export function checks() {
  let n = 0;
  const ok = async (name, f) => { try { await f(); } catch (e) { console.error(`FAILED: ${name}\n${String(e.stack || e).split("\n").filter((l) => l.length < 400).slice(0, 40).join("\n")}`); process.exit(1); } n++; console.log("  ok", name); };
  return { ok, done: () => console.log(`${n} passed`) };
}
