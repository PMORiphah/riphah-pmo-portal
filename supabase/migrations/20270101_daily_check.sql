-- The daily check (PMO, 1 Jan 2027: "daily at 8am Claude Opus 5.6 should check the entire portal by itself, if there is anything new it should read it so
-- that everything is up to date"). ai_checks: one row per run. papers_waiting(): everything that Claude has not read yet. The edge function
-- daily-check reads, a few papers at a time; ai_check_tick() starts it at 8:00 (Pakistan) and sends a run on that has stopped on the way.
-- Nothing here changes a project, and a reading that the PMO confirmed stays: Claude reads that paper beside it and only names what differs.

create table if not exists public.ai_checks (
  id           bigint generated always as identity primary key,
  day          date not null default (now() at time zone 'Asia/Karachi')::date,
  by_hand      boolean not null default false,       -- started with "Check now"
  gemini       boolean not null default false,       -- a person pressed "Use Gemini" while Claude was unavailable
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  busy_until   timestamptz,                          -- a step is at work until then at the latest
  step         int not null default 0,
  found        int not null default 0,               -- what there was to read
  items        jsonb not null default '[]',          -- what was read: [{what, id, label, project, project_id, past_project_id, ok, by, why, shut, diff, n}]; shut: a file that could not be opened, nobody was asked; n: inventory lines in one item
  had          int generated always as (jsonb_array_length(items)) stored,
  doing        jsonb not null default '[]',          -- what is being read just now
  cost_usd     numeric(10,5) not null default 0,
  stopped_code text, stopped text, stopped_at timestamptz      -- why it stands still: Claude is unavailable, or too much went wrong in a row
);
create unique index if not exists ai_checks_one_a_day on public.ai_checks (day) where not by_hand;
create unique index if not exists ai_checks_one_open on public.ai_checks ((finished_at is null)) where finished_at is null;
alter table public.ai_checks enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ai_checks' and policyname = 'ai_checks_read') then
    create policy ai_checks_read on public.ai_checks for select to authenticated using (public.is_pmo() or public.is_head_pmo());
  end if;
end $$;
grant select on public.ai_checks to anon;
grant select, insert, update, delete on public.ai_checks to authenticated, service_role;
create index if not exists ai_usage_job_ref on public.ai_usage (job, ref);

-- Everything that waits for Claude, the most important first. fresh: nobody has read it at all. since: from when on it waits. tries: how often Claude
-- failed on it since then (that Claude was unavailable is no try). rests: two tries a day, six in all, one if the file itself is at fault.
create or replace function public.papers_waiting()
returns table (pos int, what text, id text, job text, size bigint, label text, project text, project_id uuid, past_project_id uuid,
               fresh boolean, since timestamptz, tries int, rests boolean, again boolean, error text)
language sql stable security definer set search_path = '' as $$
  with pr as materialized (
    select p.id, p.portfolio::text as portfolio, p.workflow_stage::text as stage, p.created_at, case when coalesce(p.code, '-') in ('-', '') then '' else p.code || ' ' end || p.name as name from public.projects p
  ), past as materialized (
    select p.id, p.status::text as status, p.pm_user_id, p.created_at, case when coalesce(p.code, '-') in ('-', '') then '' else p.code || ' ' end || p.name as name from public.past_projects p
  ), news as materialized (          -- when something last happened that a project's brief tells about
    select x.pid, max(x.at) as at from (
      select l.entity_id as pid, l.created_at as at from public.activity_log l where l.entity_type in ('projects', 'past_projects') and l.details ? 'changed'
      union all select c.project_id::text, c.created_at from public.comments c
      union all select r.project_id::text, r.created_at from public.document_readings r where r.status = 'read'
      union all select r.project_id::text, r.created_at from public.media_readings r where r.status = 'read'
      union all select y.project_id::text, coalesce(y.updated_at, y.created_at) from public.project_payments y
      union all select c.project_id::text, c.read_at from public.project_pcrs c
      union all select k.project_id::text, k.updated_at from public.project_risks k
      union all select t.project_id::text, t.updated_at from public.project_tasks t
      union all select u.past_project_id::text, u.created_at from public.past_project_updates u) x group by 1
  ), briefs as materialized (
    select coalesce(b.project_id, b.past_project_id) as pid, max(b.created_at) as at, max(b.created_at) filter (where b.model like 'claude%') as claude from public.project_briefs b group by 1
  ), calls as materialized (         -- papers whose row does not say who read them last: Claude's calls tell
    select u.job, u.ref, max(u.at) filter (where u.ok) as read, max(u.at) filter (where not u.ok) as failed
      from public.ai_usage u where u.job in ('read:pcr', 'read:cs', 'read:release_email', 'read:charter') and u.model like 'claude%' group by 1, 2
  ), todo as (
    -- A picture in Documents that was read as a photo in December 2026 has been read.
    select 1 as pos, 'docs' as what, a.id::text as id, 'read:docs' as job, coalesce(a.file_size, 0)::bigint as size, a.file_name as label, pr.name as project, a.project_id,
           null::uuid as past_project_id, r.attachment_id is null as fresh, a.uploaded_at as since
      from public.project_attachments a left join pr on pr.id = a.project_id left join public.document_readings r on r.attachment_id = a.id
     where a.kind = 'document' and (r.attachment_id is null or (r.status = 'read' and r.model like 'gemini%' and not r.confirmed))
       and not exists (select 1 from public.media_readings m where m.attachment_id = a.id and m.status = 'read')
    union all
    select 2, 'media', a.id::text, 'read:media', coalesce(a.file_size, 0)::bigint, a.file_name, pr.name, a.project_id, null, r.attachment_id is null, a.uploaded_at
      from public.project_attachments a left join pr on pr.id = a.project_id left join public.media_readings r on r.attachment_id = a.id
     where a.kind is distinct from 'document' and (r.attachment_id is null or (r.status = 'read' and r.model like 'gemini%' and not r.confirmed))
       and coalesce(a.mime_type, '') not ilike 'video/%' and a.file_name !~* '\.(mp4|mov|m4v|avi|webm|3gp|mkv)$'
    union all
    select 3, 'epdd_files', f.id::text, 'read:epdd_files', coalesce(f.size_bytes, 0), regexp_replace(f.file_name, '^\d+_', ''), concat_ws(' ', d.pdd_number, d.project_name), d.linked_project_id, null,
           r.epdd_file_id is null, coalesce(f.fetched_at, f.created_at)
      from public.epdd_files f join public.epdd_pdds d on d.id = f.pdd_id left join public.epdd_file_readings r on r.epdd_file_id = f.id
     where f.status = 'stored' and f.category <> 'charter_html' and d.queue <> 'removed' and (r.epdd_file_id is null or (r.status = 'read' and r.model like 'gemini%' and not r.confirmed))
    union all
    -- The second reading of a PDD, once its attachments are there and have been read (or tried); again when the PDD was handed in anew.
    select 4, 'pdd', d.id::text, 'read:pdds', least(20000000, (select coalesce(sum(f.size_bytes), 0) from public.epdd_files f where f.pdd_id = d.id and f.status = 'stored' and f.category not in ('charter', 'charter_html')))::bigint,
           d.pdd_number, d.project_name, d.linked_project_id, null, s.at is null, greatest(d.first_seen_at, d.changed_at)
      from public.epdd_pdds d left join lateral (select max(x.created_at) as at, max(x.created_at) filter (where x.model like 'claude%') as claude
             from public.ai_suggestions x where x.kind = 'pdd_review' and x.ref_id = d.id::text) s on true
     where d.queue <> 'removed' and (s.claude is null or s.claude < d.changed_at)
       and not exists (select 1 from public.epdd_files f where f.pdd_id = d.id and f.category not in ('charter', 'charter_html')
             and (f.status = 'pending' or (f.status = 'failed' and f.attempts < 6)
               or (f.status = 'stored' and not exists (select 1 from public.epdd_file_readings r where r.epdd_file_id = f.id)
                   and not exists (select 1 from public.ai_usage u where u.job = 'read:epdd_files' and u.ref = f.id::text and not u.ok and u.error !~ '^(credit|limit|key|busy|down|store|cancelled):'))))
    union all
    select 5, case when c.confirmed then 'pcr_check' else 'pcr' end, a.id::text, 'read:pcr', coalesce(a.file_size, 0)::bigint, a.file_name, pr.name, a.project_id, null, c.id is null, coalesce(c.read_at, a.uploaded_at)
      from public.project_attachments a left join pr on pr.id = a.project_id left join public.project_pcrs c on c.attachment_id = a.id left join calls k on k.job = 'read:pcr' and k.ref = a.id::text
     where a.kind = 'document' and a.file_name ~* '(^|[^a-z])pcr([^a-z]|$)|change[\s_-]*request' and a.file_name ~* '\.(pdf|docx|jpe?g|png|webp)$'
       and coalesce(c.model, '') not like '%claude%' and not (coalesce(c.confirmed, false) and coalesce(k.read > coalesce(c.read_at, a.uploaded_at) and k.read > coalesce(k.failed, '-infinity'), false))
    union all
    select 6, case when d.confirmed then 'pr_check' else 'pr' end, d.id::text, j.job, coalesce(d.size_bytes, 0), d.file_name, coalesce(pr.name, past.name), t.project_id, t.past_project_id, d.reading is null, coalesce(d.read_at, d.created_at)
      from public.pmo_pr_documents d join public.pmo_tasks t on t.id = d.task_id left join pr on pr.id = t.project_id left join past on past.id = t.past_project_id
           cross join lateral (select case d.kind when 'cs' then 'read:cs' else 'read:release_email' end as job) j left join calls k on k.job = j.job and k.ref = d.id::text
     where not d.removed and not t.removed and d.file_name ~* '\.(pdf|docx|xlsx?|jpe?g|png|webp|hei[cf])$'
       and coalesce(d.model, '') not like '%claude%' and not (d.confirmed and coalesce(k.read > coalesce(d.read_at, d.created_at) and k.read > coalesce(k.failed, '-infinity'), false))
    union all
    -- A charter, for a Deliverables tab without a PDD. A list that was confirmed, or on which somebody has worked (a tick, a note, a corrected or set-aside
    -- line), stays as it is.
    select 7, 'charter', pr.id::text, 'read:charter', coalesce(c.file_size, 0)::bigint, c.file_name, pr.name, pr.id, null,
           not exists (select 1 from public.project_deliverables l where l.project_id = pr.id and l.source = 'charter'), c.uploaded_at
      from pr join lateral (select a.file_name, a.file_size, a.uploaded_at from public.project_attachments a
                             where a.project_id = pr.id and a.file_name ~* '^(e?pdd)|charter' and a.file_name ~* '\.(pdf|docx)$' order by a.uploaded_at desc limit 1) c on true
           left join calls k on k.job = 'read:charter' and k.ref = pr.id::text
     where pr.portfolio = 'capex' and not coalesce(k.read > c.uploaded_at and k.read > coalesce(k.failed, '-infinity'), false)
       and not exists (select 1 from public.project_deliverables l where l.project_id = pr.id and (not l.superseded and (l.source = 'pdd' or l.source = 'charter'
             and (l.confirmed or l.status <> 'not_started' or l.note is not null or l.revised_at is not null)) or l.source = 'charter' and l.updated_by is not null))
       and public.project_has_deliverables(pr.id)
    union all
    select 8, 'brief', pr.id::text, 'read:briefs', 0, 'Project brief', pr.name, pr.id, null, b.at is null, greatest(pr.created_at, n.at)
      from pr left join briefs b on b.pid = pr.id left join news n on n.pid = pr.id::text
     where b.claude is null or b.claude < b.at or b.claude < n.at
    union all
    select 9, 'past_brief', past.id::text, 'read:past_briefs', 0, 'Project brief', past.name, null, past.id, b.at is null, greatest(past.created_at, n.at)
      from past left join briefs b on b.pid = past.id left join news n on n.pid = past.id::text
     where past.status <> 'closed' and (b.claude is null or b.claude < b.at or b.claude < n.at)
    union all
    -- A follow-up of an open past project, once its manager has written something new.
    select 10, 'followup', past.id::text, 'read:followups', 0, 'Follow-up', past.name, null, past.id, s.at is null, greatest(past.created_at, m.at)
      from past left join lateral (select max(x.created_at) as at from public.ai_suggestions x where x.kind = 'past_followup' and x.past_project_id = past.id) s on true
           left join lateral (select max(x.at) as at from (select u.created_at as at from public.past_project_updates u where u.past_project_id = past.id and u.author_id = past.pm_user_id
                     union all select c.created_at from public.past_pm_messages c where c.past_project_id = past.id and c.author_id = past.pm_user_id) x) m on true
     where past.status <> 'closed' and (s.at is null or s.at < m.at)
    union all
    select 11, 'risk', pr.id::text, 'read:risks', 0, 'Risk suggestion', pr.name, pr.id, null, true, pr.created_at
      from pr where pr.portfolio = 'capex' and pr.stage <> 'closed' and not exists (select 1 from public.project_risks k where k.project_id = pr.id)
       and not exists (select 1 from public.ai_suggestions x where x.kind = 'risk' and x.project_id = pr.id)
    union all
    -- Inventory lines without a plain name, 40 at a time.
    select 12, 'names', string_agg(i.id::text, ',' order by i.n), 'read:names', 0, count(*) || ' inventory lines', null, null, null, bool_and(i.fresh), min(i.at)
      from (select i.id, r.id is null as fresh, i.imported_at as at, row_number() over (order by i.po_number, i.po_item) as n
              from public.inventory_items i left join public.inventory_readings r on r.inventory_item_id = i.id
             where not i.sap_deleted and (r.id is null or r.model like 'gemini%')) i group by (i.n - 1) / 40
  )
  select t.pos, t.what, t.id, t.job, t.size, t.label, t.project, t.project_id, t.past_project_id, t.fresh, t.since,
         f.tries, f.fault or f.today >= 2 or f.tries >= 6, not f.fault and f.tries < 6, f.error
    from todo t cross join lateral (
      select count(*)::int as tries, count(*) filter (where u.at > now() - interval '20 hours') as today, coalesce(bool_or(u.error ~ '^(file|paper):'), false) as fault, (array_agg(u.error order by u.at desc))[1] as error
        from public.ai_usage u
       where u.job = t.job and u.ref = t.id and not u.ok and u.at >= coalesce(t.since, '-infinity') and coalesce(u.model, '') not like 'gemini%'
         and coalesce(u.error, '') !~ '^(credit|limit|key|busy|down|store|cancelled):') f
$$;

-- The next papers of a run: not what it has had already. With Gemini (a person pressed it) only what nobody has read.
create or replace function public.papers_to_read(n int, run bigint)
returns table (what text, id text, job text, size bigint, label text, project text, project_id uuid, past_project_id uuid, total bigint)
language sql stable security definer set search_path = '' as $$
  with r as (select c.gemini, array(select (i ->> 'what') || ':' || (i ->> 'id') from jsonb_array_elements(c.items) i) as had from public.ai_checks c where c.id = run)
  select w.what, w.id, w.job, w.size, w.label, w.project, w.project_id, w.past_project_id, count(*) over ()
    from public.papers_waiting() w, r
   where not w.rests and not (w.what || ':' || split_part(w.id, ',', 1)) = any (r.had) and (not r.gemini or (w.fresh and w.what not in ('pcr_check', 'pr_check')))
   order by w.pos, w.since desc nulls last, w.id limit least(greatest(n, 1), 50)
$$;

-- For AI Studio: what is waiting (by kind), and what cannot be read or rests until tomorrow, with the reason in words.
create or replace function public.ai_unread() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.is_pmo() or public.is_head_pmo(), false) then raise exception 'For the PMO' using errcode = '42501'; end if;
  return (
    with w as materialized (select * from public.papers_waiting()),
    waiting as (select w.what, sum(case when w.what = 'names' then cardinality(string_to_array(w.id, ',')) else 1 end) as n from w where not w.rests group by 1
      union all
      select 'pdd_first', count(*) from public.epdd_pdds d where d.queue <> 'removed' and not exists (select 1 from public.epdd_reviews v where v.pdd_id = d.id and v.status = 'done' and v.model like 'ai-%:claude%')),
    shut as (
      select w.pos, w.what, w.label, w.project, w.project_id, w.past_project_id, w.since as at, w.tries, w.again,
             case when w.error ~ '^(file|paper):' then regexp_replace(regexp_replace(w.error, '^\w+: ', ''), ' \[.*$', '') when w.error like 'slow:%' then 'Claude did not answer in time.' else 'Claude''s answer could not be used.' end as why
        from w where w.rests
      union all
      select case a.kind when 'document' then 1 else 2 end, case a.kind when 'document' then 'docs' else 'media' end, a.file_name, concat_ws(' ', nullif(p.code, '-'), p.name), a.project_id, null, a.uploaded_at, 1, false, r.error
        from (select d.attachment_id, d.status, d.error from public.document_readings d union all select m.attachment_id, m.status, m.error from public.media_readings m) r
             join public.project_attachments a on a.id = r.attachment_id left join public.projects p on p.id = a.project_id
       where r.status <> 'read' and coalesce(a.mime_type, '') not ilike 'video/%' and a.file_name !~* '\.(mp4|mov|m4v|avi|webm|3gp|mkv)$'
      union all
      select 3, 'epdd_files', regexp_replace(f.file_name, '^\d+_', ''), concat_ws(' ', d.pdd_number, d.project_name), d.linked_project_id, null, f.created_at, 1, false, r.error
        from public.epdd_file_readings r join public.epdd_files f on f.id = r.epdd_file_id join public.epdd_pdds d on d.id = f.pdd_id where r.status <> 'read' and d.queue <> 'removed')
    select jsonb_build_object(
      'waiting', (select jsonb_object_agg(x.what, x.n) from waiting x),
      'left', (select coalesce(jsonb_agg(jsonb_build_object('what', s.what, 'label', s.label, 'project', s.project, 'project_id', s.project_id, 'past_project_id', s.past_project_id,
                 'why', s.why, 'tries', s.tries, 'again', s.again) order by s.pos, s.at desc, s.label), '[]') from shut s),
      'videos', (select count(*) from public.project_attachments a where coalesce(a.mime_type, '') ilike 'video/%' or a.file_name ~* '\.(mp4|mov|m4v|avi|webm|3gp|mkv)$')));
end $$;

-- ---------- a run ----------
-- Asks the edge function for the next step (same pattern as the other jobs).
create or replace function public.ai_check_go_on() returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/daily-check',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBybXhrZWNvbXFxbmd2cm15dGNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0MDUxNzAsImV4cCI6MjA5Nzk4MTE3MH0.4MtGQqpuv9DdPOdoyKTh-RbHG9JAgTV94TJW74apAw8',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 150000)
$$;

-- "Check now", "Try again", "Use Gemini": the run that stands still goes on, or a new one begins. One that is at work is left alone.
create or replace function public.ai_check_start(by_gemini boolean default false) returns bigint
language plpgsql security definer set search_path = '' as $$
declare r public.ai_checks;
begin
  select * into r from public.ai_checks where finished_at is null for update;
  if r.id is null then
    insert into public.ai_checks (by_hand, gemini) values (true, by_gemini) on conflict do nothing returning * into r;
    if r.id is null then select * into r from public.ai_checks where finished_at is null; end if;      -- somebody else was faster
  elsif r.busy_until is null or r.busy_until <= now() then
    update public.ai_checks set gemini = by_gemini, stopped_code = null, stopped = null, stopped_at = null where id = r.id;
  end if;
  return r.id;
end $$;

-- One step takes the run for itself; nothing comes back when another is at work or there is none. bad: how many have gone wrong in a row (a file that
-- was shut before anybody was asked is not counted).
create or replace function public.ai_check_claim()
returns table (id bigint, day date, by_hand boolean, gemini boolean, doing jsonb, had int, bad int, briefed boolean)
language sql security definer set search_path = '' as $$
  with c as (update public.ai_checks c set busy_until = now() + interval '155 seconds', step = c.step + 1
              where c.finished_at is null and c.stopped_code is null and (c.busy_until is null or c.busy_until <= now()) returning c.*),
       i as (select c.id, e.item, e.n from c, jsonb_array_elements(c.items) with ordinality e(item, n))
  select c.id, c.day, c.by_hand, c.gemini, c.doing, jsonb_array_length(c.items),
         (select count(*)::int from i where i.n > coalesce((select max(g.n) from i g where (g.item ->> 'ok')::boolean), 0) and not i.item ? 'shut'),
         exists (select 1 from i where i.item ->> 'what' = 'briefing')
    from c
$$;
-- What a step has read, and what it reads now. waiting: how much is left.
create or replace function public.ai_check_note(run bigint, done jsonb default '[]', now_reading jsonb default '[]', cost numeric default 0, waiting int default null) returns boolean
language sql security definer set search_path = '' as $$
  update public.ai_checks c set items = c.items || done, doing = now_reading, cost_usd = c.cost_usd + cost,
         found = greatest(c.found, jsonb_array_length(c.items) + jsonb_array_length(done) + coalesce(waiting, 0))
   where c.id = run and c.finished_at is null returning true
$$;

-- Every 10 minutes from 8:00: starts the day's run, or sends one on that stands still: at once when a step broke off, after 10 minutes when Claude was busy or
-- could not be reached, after an hour when the credit or the key was the trouble. The day's limit and a run that got stuck wait for the next morning.
create or replace function public.ai_check_tick() returns text
language plpgsql security definer set search_path = '' as $$
declare r public.ai_checks; here timestamp := now() at time zone 'Asia/Karachi';
begin
  select * into r from public.ai_checks where finished_at is null;
  if r.busy_until > now() then return 'at work'; end if;
  if extract(hour from here) >= 8 and not exists (select 1 from public.ai_checks c where c.day = here::date and not c.by_hand) then
    update public.ai_checks set finished_at = now(), doing = '[]' where finished_at is null;       -- what it did not get to waits for the new run
    insert into public.ai_checks (day) values (here::date);
    perform public.ai_check_go_on();
    return 'started';
  end if;
  if r.id is null then return 'nothing to do'; end if;
  if r.stopped_code is not null and not coalesce(r.stopped_at < now() - case when r.stopped_code in ('busy', 'down', 'slow', 'store') then interval '9 minutes'
                                                                              when r.stopped_code in ('credit', 'key') then interval '55 minutes' end, false) then return 'waits'; end if;
  update public.ai_checks set gemini = false, stopped_code = null, stopped = null, stopped_at = null where id = r.id;      -- by itself only Claude
  perform public.ai_check_go_on();
  return 'sent on';
end $$;

revoke all on function public.papers_waiting(), public.papers_to_read(int, bigint), public.ai_check_go_on(), public.ai_check_start(boolean), public.ai_check_claim(),
  public.ai_check_note(bigint, jsonb, jsonb, numeric, int), public.ai_check_tick(), public.ai_unread() from public, anon, authenticated;
grant execute on function public.papers_waiting(), public.papers_to_read(int, bigint), public.ai_check_go_on(), public.ai_check_start(boolean), public.ai_check_claim(),
  public.ai_check_note(bigint, jsonb, jsonb, numeric, int), public.ai_check_tick(), public.ai_unread() to service_role;
grant execute on function public.ai_unread() to authenticated;
