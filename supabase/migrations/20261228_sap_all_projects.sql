-- All Projects (PMO, 27 Dec 2026): everything the PS Dashboard shows about a project, PS's own summary tables, and who may see
-- them. The PMO's Chrome extension has sent all of it since the first sync on 23 Dec 2026; sap_ingest() kept only the amounts.
-- Additive and safe to run twice: nothing is taken away and no figure changes. Needs 20261223_sap_projects.sql.
-- The order for the day, the checks against PS and the way back: docs/plans/all-projects-database.md. Tests: scripts/sap/.

-- 1. What else PS shows for a project, in PS's own spelling. Written by sap_ingest() only.
alter table public.sap_projects
  add column if not exists budget_year         text,      -- can be more than one, e.g. 2025, 2026
  add column if not exists planned_qty         text,
  add column if not exists actual_qty          text,
  add column if not exists utilization_display text,      -- PS's own percentage, e.g. 62.5%
  add column if not exists available_budget    numeric;   -- PS shows 0 when a project is over-spent; empty when PS showed it shortened
alter table public.sap_syncs
  add column if not exists complete boolean not null default false;   -- laid out with all of this, not only the four amounts

-- 2. PS's own summary tables (by functional area, plant and year, and the cross-tables) of the latest full report.
create table if not exists public.sap_breakdowns (
  view       text not null check (length(view) between 1 and 60),        -- PS's tab: category, plant, year, pivots
  n          integer not null check (n >= 0),                            -- 0, 1, … when a tab holds more than one table
  columns    jsonb not null check (jsonb_typeof(columns) = 'array'),     -- the headings
  rows       jsonb not null check (jsonb_typeof(rows) = 'array'),        -- one list per line; amounts as decimal text, or as PS showed them
  sync_id    text not null references public.sap_syncs(id),
  updated_at timestamptz not null default now(),
  current    boolean not null default true,                              -- false: not in the latest full report (nobody sees it then)
  primary key (view, n)
);
comment on table public.sap_breakdowns is 'PS Dashboard summary tables of the latest full report, as PS shows them. Written by sap_ingest only; read with can_view_sap().';

-- 3. Who reads. The PMO and the Head PMO always; senior management (role guest) only while the PMO-only setting sap_all_years
--    says {"guests": true}. Project managers and signed-out visitors never.
insert into public.settings (key, value) values ('sap_all_years', '{"guests": false}'::jsonb) on conflict (key) do nothing;

create or replace function public.can_view_sap()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select coalesce(is_pmo() or is_head_pmo()
    or (exists (select 1 from user_profiles u where u.id = auth.uid() and u.is_active and u.role = 'guest')
        and exists (select 1 from settings s where s.key = 'sap_all_years' and s.value -> 'guests' = 'true'::jsonb)), false);
$$;

-- The site of a profit centre (the four digits in an SAP ID), for those who may see the SAP projects. The rest of that setting
-- stays with the PMO. A profit centre shared by several sites has no site here.
create or replace function public.sap_sites()
returns table (code text, name text, site text) language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select c.key, c.value ->> 'name', c.value ->> 'site'
    from settings s cross join lateral jsonb_each(case when jsonb_typeof(s.value -> 'profit_centres') = 'object' then s.value -> 'profit_centres' else '{}' end) c
   where s.key = 'inventory_profit_centres' and can_view_sap()
   order by c.key;
$$;

-- 4. Lays one snapshot out, exactly as before (guards, the 80% rule, the first snapshot, changes only for the four amounts), and
--    now also the columns and tables above. The latest snapshot laid out once more only fills those in: no change is written.
--    p = {id, captured_at, report_date, report_mode, projects: […], breakdowns: [{view, columns, rows}]}.
create or replace function public.sap_ingest(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
declare v_id text := p->>'id'; v_at timestamptz := (p->>'captured_at')::timestamptz; v_n int; v_changed int; v_added int; v_gone int; v_again boolean; v_filled int; v_tables int := 0;
begin
  perform pg_advisory_xact_lock(hashtext('sap_ingest'));
  if v_id is null or v_at is null or jsonb_typeof(p->'projects') <> 'array' or jsonb_array_length(p->'projects') = 0 then raise exception 'not a snapshot'; end if;
  v_again := v_id is not distinct from (select id from sap_syncs order by captured_at desc limit 1);
  if not v_again then
    if exists (select 1 from sap_syncs where id = v_id or captured_at > v_at) then return jsonb_build_object('skipped', true); end if;
    if exists (select 1 from sap_rows(p) where rl is null or cm is null or ex is null or tb is null) then raise exception 'a rounded or missing amount'; end if;
    select count(*) into v_n from sap_rows(p);
    -- a report far smaller than the last one is a filtered or broken page, never the whole portfolio
    if v_n < 0.8 * (select count(*) from sap_projects where not removed) then raise exception 'only % projects: not the full report', v_n; end if;
    insert into sap_syncs (id, captured_at, report_date, report_mode, projects) values (v_id, v_at, p->>'report_date', p->>'report_mode', v_n);

    insert into sap_changes (sync_id, sap_id, field, old, new)
      select v_id, s.sap_id, f.field, f.old, f.new from sap_rows(p) n join sap_projects s using (sap_id)
      cross join lateral (values ('released', s.released, n.rl), ('commitment', s.commitment, n.cm), ('expenditure', s.expenditure, n.ex), ('total_budget', s.total_budget, n.tb)) f(field, old, new)
      where f.old is distinct from f.new and not s.removed;
    -- the first snapshot is the starting point, not 510 "new" projects
    if exists (select 1 from sap_projects) then
      insert into sap_changes (sync_id, sap_id, field, new) select v_id, n.sap_id, 'new', n.rl from sap_rows(p) n where not exists (select 1 from sap_projects s where s.sap_id = n.sap_id and not s.removed);
      get diagnostics v_added = row_count;
      insert into sap_changes (sync_id, sap_id, field, old) select v_id, s.sap_id, 'gone', s.released from sap_projects s where not s.removed and not exists (select 1 from sap_rows(p) n where n.sap_id = s.sap_id);
      get diagnostics v_gone = row_count;
    else v_added := v_n; v_gone := 0; end if;
    update sap_projects s set removed = true, changed_at = now() where not s.removed and not exists (select 1 from sap_rows(p) n where n.sap_id = s.sap_id);

    insert into sap_projects as s (sap_id, description, launch_year, total_budget, released, commitment, expenditure, status)
      select sap_id, description, launch_year, tb, rl, cm, ex, status from sap_rows(p)
    on conflict (sap_id) do update set description = excluded.description, launch_year = excluded.launch_year, status = excluded.status, seen_at = now(), removed = false,
      changed_at = case when (s.total_budget, s.released, s.commitment, s.expenditure) is distinct from (excluded.total_budget, excluded.released, excluded.commitment, excluded.expenditure) then now() else s.changed_at end,
      total_budget = excluded.total_budget, released = excluded.released, commitment = excluded.commitment, expenditure = excluded.expenditure;
    select count(distinct sap_id) into v_changed from sap_changes where sync_id = v_id and field not in ('new', 'gone');
    update sap_syncs set changed = v_changed, added = v_added where id = v_id;
  end if;

  -- what else PS shows; a dash or N/A alone means PS has nothing there
  update sap_projects s set budget_year = x.years, planned_qty = x.planned, actual_qty = x.actual, utilization_display = x.used, available_budget = x.available
    from (select trim(r->>'project_id') as sap_id, (r->>'available_budget')::numeric as available,
                 nullif(regexp_replace(trim(r->>'budget_year'), '^([-–—]|n/a)$', '', 'i'), '') as years,
                 nullif(trim(r->>'planned_qty'), '') as planned, nullif(trim(r->>'actual_qty'), '') as actual, nullif(trim(r->>'utilization_display'), '') as used
            from jsonb_array_elements(p->'projects') r) x
   where x.sap_id = s.sap_id and (s.budget_year, s.planned_qty, s.actual_qty, s.utilization_display, s.available_budget) is distinct from (x.years, x.planned, x.actual, x.used, x.available);
  get diagnostics v_filled = row_count;
  -- PS's own tables; those of an earlier report would no longer agree with the list, so they are hidden whatever this one brings
  update sap_breakdowns set current = false where current and sync_id <> v_id;
  if jsonb_typeof(p->'breakdowns') = 'array' then
    insert into sap_breakdowns (view, n, columns, rows, sync_id)
      select t->>'view', row_number() over (partition by t->>'view' order by i) - 1, t->'columns', t->'rows', v_id
        from jsonb_array_elements(p->'breakdowns') with ordinality b(t, i)
       where length(t->>'view') between 1 and 60 and jsonb_typeof(t->'columns') = 'array' and jsonb_typeof(t->'rows') = 'array'
    on conflict (view, n) do update set columns = excluded.columns, rows = excluded.rows, sync_id = excluded.sync_id, updated_at = now(), current = true;
    get diagnostics v_tables = row_count;
    update sap_syncs set complete = true where id = v_id;
  end if;

  if v_again then return jsonb_build_object('again', true, 'projects', jsonb_array_length(p->'projects'), 'filled', v_filled, 'tables', v_tables); end if;
  return jsonb_build_object('projects', v_n, 'changed', v_changed, 'added', v_added, 'gone', v_gone, 'tables', v_tables);
end $$;

-- PS was read again and nothing had moved (sap_same). Answers whether that snapshot still has to be laid out: never was, or only
-- with its amounts. ps-intake then does it with the report it has just received. (A new name: sap_same returns nothing, and
-- Postgres does not let a function's answer be changed in place.)
create or replace function public.sap_seen(p_id text)
returns boolean language sql security definer set search_path to 'public', 'pg_temp'
as $$ select sap_same(p_id); select not exists (select 1 from sap_syncs where id = p_id and complete); $$;

-- 5. Rights. Writing stays as it was: the figures by the backend only, prior_released and kept by the PMO only. Senior management
--    who may read sap_projects can read those two as well (column rights cannot tell a guest from the PMO): prior_released is shown
--    on the project's page on purpose, and kept holds only an amount and a time, so no second view of the table is needed.
alter table public.sap_breakdowns enable row level security;
revoke all on public.sap_breakdowns from anon, authenticated;
grant select on public.sap_breakdowns to authenticated;
grant all on public.sap_breakdowns to service_role;

alter policy sap_projects_read on public.sap_projects using ((select public.can_view_sap()));
alter policy sap_syncs_read    on public.sap_syncs    using ((select public.can_view_sap()));
alter policy sap_changes_read  on public.sap_changes  using ((select public.can_view_sap()));
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'sap_breakdowns' and policyname = 'sap_breakdowns_read') then
    create policy sap_breakdowns_read on public.sap_breakdowns for select to authenticated using (current and (select public.can_view_sap()));
  end if;
end $$;

revoke execute on function public.can_view_sap(), public.sap_sites() from public, anon;
grant  execute on function public.can_view_sap(), public.sap_sites() to authenticated, service_role;
revoke execute on function public.sap_ingest(jsonb), public.sap_seen(text) from public, anon, authenticated;
grant  execute on function public.sap_ingest(jsonb), public.sap_seen(text) to service_role;
