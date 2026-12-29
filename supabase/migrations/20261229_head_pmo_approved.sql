-- PMO, 29 Dec 2026: "head pmo approved should count as e-pdd approved because the e-pdd cycle ends at head pmo, then the sap cycle starts
-- (stage DF, ED, MT, then approved)". A linked PDD at "Head PMO Approved" therefore gives its CAPEX project the Deliverables tab and its
-- cost-table lines, like "PMO Approved" (older PDDs, before E-PDD had the Head PMO step) and "All Approved".
-- Both functions are as they were (20261117_pcr_deliverables.sql, 20261006_project_deliverables.sql) but for that word. No row is changed by this.

create or replace function public.project_has_deliverables(p uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  select exists (select 1 from projects pr where pr.id = p and pr.portfolio = 'capex')
     and (exists (select 1 from epdd_pdds e
                   where e.linked_project_id = p and e.epdd_status in ('PMO Approved', 'Head PMO Approved', 'All Approved'))
       or exists (select 1 from project_attachments a
                   where a.project_id = p
                     and (a.file_name ilike 'PDD%' or a.file_name ilike 'EPDD%' or a.file_name ilike '%charter%'))
       or exists (select 1 from project_deliverables d
                   where d.project_id = p and d.source = 'pcr' and not d.superseded));
$function$;

create or replace function public.sync_project_deliverables(p uuid)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  e   record;
  it  jsonb;
  n   integer := 0;
  q numeric; uc numeric; tot numeric;
begin
  if p is null or not project_has_deliverables(p) then return 0; end if;
  select * into e from epdd_pdds
   where linked_project_id = p
   order by (epdd_status in ('PMO Approved', 'Head PMO Approved', 'All Approved')) desc,
            coalesce(changed_at, source_updated_at, first_seen_at) desc nulls last
   limit 1;
  if e.id is null then return 0; end if;

  for it in select value from jsonb_array_elements(coalesce(e.pdd -> 'items', '[]'::jsonb)) loop
    n := n + 1;
    q := try_num(it ->> 'qty'); uc := try_num(it ->> 'unit_cost'); tot := try_num(it ->> 'total');
    insert into project_deliverables
      (project_id, source, pdd_id, line_no, title, qty, unit, unit_cost, total, currency, sort_order, updated_by)
    values (p, 'pdd', e.id, n, coalesce(nullif(trim(it ->> 'description'), ''), 'Line ' || n), q, it ->> 'unit',
            uc, tot, coalesce(nullif(e.pdd ->> 'currency', ''), nullif(e.currency, ''), 'PKR'), n, null)
    on conflict (project_id, source, line_no) do update set
      pdd_id    = excluded.pdd_id,
      title     = excluded.title,
      unit      = excluded.unit,
      currency  = excluded.currency,
      superseded = false,
      prev_unit_cost = case when project_deliverables.unit_cost is distinct from excluded.unit_cost
                              or project_deliverables.total is distinct from excluded.total
                              or project_deliverables.qty is distinct from excluded.qty
                            then project_deliverables.unit_cost else project_deliverables.prev_unit_cost end,
      prev_total     = case when project_deliverables.unit_cost is distinct from excluded.unit_cost
                              or project_deliverables.total is distinct from excluded.total
                              or project_deliverables.qty is distinct from excluded.qty
                            then project_deliverables.total else project_deliverables.prev_total end,
      price_changed_at = case when project_deliverables.unit_cost is distinct from excluded.unit_cost
                                or project_deliverables.total is distinct from excluded.total
                                or project_deliverables.qty is distinct from excluded.qty
                              then now() else project_deliverables.price_changed_at end,
      qty       = excluded.qty,
      unit_cost = excluded.unit_cost,
      total     = excluded.total,
      updated_at = case when project_deliverables.title is distinct from excluded.title
                          or project_deliverables.qty is distinct from excluded.qty
                          or project_deliverables.unit_cost is distinct from excluded.unit_cost
                          or project_deliverables.total is distinct from excluded.total
                        then now() else project_deliverables.updated_at end;
  end loop;

  update project_deliverables set superseded = true, updated_at = now()
   where project_id = p and not superseded
     and ((source = 'pdd' and line_no > n) or (source = 'charter' and n > 0));
  return n;
end;
$function$;
