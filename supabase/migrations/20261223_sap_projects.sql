-- SAP figures from the PS Dashboard (PMO, 23 Dec 2026). The Chrome extension's snapshot (edge function ps-intake) is laid out
-- here, one row per SAP project, so the portal can show SAP's figures beside its own. Nothing here changes a project:
-- taking SAP's figure is the PMO's own edit of the project, one by one. PMO and Head PMO read; only the backend writes the
-- figures; the PMO may only write the two review fields. Additive only.

create table if not exists public.sap_projects (
  sap_id        text primary key check (length(sap_id) between 3 and 60),   -- = projects.code / past_projects.code
  description   text not null,
  launch_year   text,                       -- e.g. 26-27
  total_budget  numeric(18,2) not null,     -- loaded in SAP (in practice the released amount, not the approved budget)
  released      numeric(18,2) not null,     -- cumulative over all years
  commitment    numeric(18,2) not null,     -- ordered, not yet delivered or invoiced
  expenditure   numeric(18,2) not null,     -- delivered or invoiced (not payments)
  status        text,                       -- PS's own label
  first_seen    timestamptz not null default now(),
  changed_at    timestamptz not null default now(),   -- when a figure last changed
  seen_at       timestamptz not null default now(),   -- in the latest snapshot
  -- the PMO's part
  prior_released numeric(18,2) not null default 0 check (prior_released >= 0),  -- released in earlier years, kept on Past Projects
  kept          jsonb not null default '{}'::jsonb,   -- differences the PMO chose to leave: {"released": {"sap": 123, "at": …, "by": …}}
  removed       boolean not null default false        -- no longer in PS
);
comment on table public.sap_projects is 'SAP figures per project from the PS Dashboard snapshots (ps-intake). PMO / Head PMO read. prior_released and kept are the PMO''s; the rest is written by sap_ingest only.';

create table if not exists public.sap_syncs (
  id           text primary key,            -- the snapshot's id in ps-intake/
  captured_at  timestamptz not null,
  received_at  timestamptz not null default now(),
  report_date  text, report_mode text,      -- PS shows "23 Dec 2026 · Cached"
  projects     integer not null,
  changed      integer not null default 0,
  added        integer not null default 0,
  last_same_at timestamptz                  -- PS was read again later with the same figures
);

create table if not exists public.sap_changes (
  id       bigint generated always as identity primary key,
  sync_id  text not null references public.sap_syncs(id),
  sap_id   text not null,
  at       timestamptz not null default now(),
  field    text not null check (field in ('released','commitment','expenditure','total_budget','new','gone')),
  old      numeric(18,2), new numeric(18,2)
);
create index if not exists sap_changes_at_idx on public.sap_changes (at desc);
create index if not exists sap_changes_project_idx on public.sap_changes (sap_id, at desc);

alter table public.sap_projects enable row level security;
alter table public.sap_syncs    enable row level security;
alter table public.sap_changes  enable row level security;
create policy sap_projects_read on public.sap_projects for select to authenticated using (public.is_pmo() or public.is_head_pmo());
create policy sap_syncs_read    on public.sap_syncs    for select to authenticated using (public.is_pmo() or public.is_head_pmo());
create policy sap_changes_read  on public.sap_changes  for select to authenticated using (public.is_pmo() or public.is_head_pmo());
create policy sap_projects_review on public.sap_projects for update to authenticated using (public.is_pmo()) with check (public.is_pmo());
revoke all on public.sap_projects, public.sap_syncs, public.sap_changes from anon, authenticated;
grant select on public.sap_projects, public.sap_syncs, public.sap_changes to authenticated;
grant update (prior_released, kept) on public.sap_projects to authenticated;
grant select, insert, update, delete on public.sap_projects, public.sap_syncs, public.sap_changes to service_role;

-- The snapshot's rows as columns.
create or replace function public.sap_rows(p jsonb)
returns table (sap_id text, description text, launch_year text, tb numeric, rl numeric, cm numeric, ex numeric, status text)
language sql immutable set search_path to 'public', 'pg_temp'
as $$ select trim(x->>'project_id'), x->>'description', x->>'launch_year', (x->>'total_budget')::numeric, (x->>'released_budget')::numeric,
             (x->>'commitment')::numeric, (x->>'expenditure')::numeric, x->>'status' from jsonb_array_elements(p->'projects') x $$;

-- Lays one snapshot out: new figures replace the old ones, every change is kept in sap_changes. Older snapshots and repeats
-- change nothing. p = {id, captured_at, report_date, report_mode, projects: [{project_id, description, …}]}.
create or replace function public.sap_ingest(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
declare v_id text := p->>'id'; v_at timestamptz := (p->>'captured_at')::timestamptz; v_n int; v_changed int; v_added int; v_gone int;
begin
  perform pg_advisory_xact_lock(hashtext('sap_ingest'));
  if v_id is null or v_at is null or jsonb_typeof(p->'projects') <> 'array' or jsonb_array_length(p->'projects') = 0 then raise exception 'not a snapshot'; end if;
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
  return jsonb_build_object('projects', v_n, 'changed', v_changed, 'added', v_added, 'gone', v_gone);
end $$;

-- PS was read again and nothing had moved.
create or replace function public.sap_same(p_id text) returns void language sql security definer set search_path to 'public', 'pg_temp'
as $$ update sap_syncs set last_same_at = now() where id = p_id $$;
revoke execute on function public.sap_ingest(jsonb), public.sap_same(text), public.sap_rows(jsonb) from public, anon, authenticated;
grant execute on function public.sap_ingest(jsonb), public.sap_same(text) to service_role;
