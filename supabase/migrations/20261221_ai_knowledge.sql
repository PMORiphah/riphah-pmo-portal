-- AI knowledge layer (21 Dec 2026, approved by the PMO). Five additive tables, written only by the backend
-- (service role) with Claude. Readings follow the visibility of what they describe; suggestions and costs are PMO-only.

-- 1. Readings of project documents (PDF, Excel, Word, PowerPoint in project Documents)
create table if not exists public.document_readings (
  id            uuid primary key default gen_random_uuid(),
  attachment_id uuid not null,
  project_id    uuid not null,
  file_name     text not null,
  doc_type      text,
  title         text,
  summary       text,
  facts         jsonb not null default '[]',   -- [{label, value, page}] as printed
  pages         int,
  status        text not null default 'read' check (status in ('read','failed','skipped')),
  error         text,
  model         text,
  input_tokens  int, output_tokens int, cost_usd numeric(10,5),
  confirmed     boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (attachment_id)
);
-- 2. Readings of site-visit photos (and video stills)
create table if not exists public.media_readings (
  id            uuid primary key default gen_random_uuid(),
  attachment_id uuid not null,
  project_id    uuid not null,
  file_name     text not null,
  caption       text,
  visible_work  text,
  stage_guess   text,                        -- e.g. excavation / structure / finishing / installed / handed over
  tags          text[] not null default '{}',
  status        text not null default 'read' check (status in ('read','failed','skipped')),
  error         text,
  model         text,
  input_tokens  int, output_tokens int, cost_usd numeric(10,5),
  confirmed     boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (attachment_id)
);
-- 3. One AI brief per current or past project (latest wins; older kept)
create table if not exists public.project_briefs (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid,
  past_project_id uuid,
  situation       text,
  attention       jsonb not null default '[]',   -- [{text, why, source}]
  questions       jsonb not null default '[]',   -- [{text}]
  sources         jsonb not null default '[]',   -- [{kind, id, label, page}]
  inputs_hash     text,
  model           text,
  input_tokens    int, output_tokens int, cost_usd numeric(10,5),
  confirmed       boolean not null default false,
  created_at      timestamptz not null default now(),
  constraint project_briefs_one check ((project_id is null) <> (past_project_id is null))
);
-- 4. Suggestions for the PMO to accept or dismiss (risk drafts, data-quality fixes, PDD second readings ...)
create table if not exists public.ai_suggestions (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null,                -- risk / data_quality / pdd_review / ...
  project_id      uuid,
  past_project_id uuid,
  ref_id          text,                          -- e.g. epdd_pdds.id for pdd_review
  title           text not null,
  body            jsonb not null default '{}',
  status          text not null default 'open' check (status in ('open','accepted','dismissed')),
  decided_by      uuid, decided_at timestamptz,
  model           text,
  input_tokens    int, output_tokens int, cost_usd numeric(10,5),
  created_at      timestamptz not null default now()
);
-- 5. Every AI call and what it cost
create table if not exists public.ai_usage (
  id            bigserial primary key,
  at            timestamptz not null default now(),
  job           text not null,
  ref           text,
  model         text,
  input_tokens  int, output_tokens int, cache_read_tokens int, cache_write_tokens int,
  cost_usd      numeric(10,5),
  ok            boolean not null default true,
  error         text,
  ms            int
);

alter table public.document_readings enable row level security;
alter table public.media_readings    enable row level security;
alter table public.project_briefs    enable row level security;
alter table public.ai_suggestions    enable row level security;
alter table public.ai_usage          enable row level security;

create policy document_readings_select on public.document_readings for select to authenticated
  using (is_pmo() or is_head_pmo() or can_view_project(project_id));
create policy document_readings_pmo on public.document_readings for update to authenticated
  using (is_pmo()) with check (is_pmo());
create policy media_readings_select on public.media_readings for select to authenticated
  using (is_pmo() or is_head_pmo() or can_view_project(project_id));
create policy media_readings_pmo on public.media_readings for update to authenticated
  using (is_pmo()) with check (is_pmo());
create policy project_briefs_select on public.project_briefs for select to authenticated
  using (is_pmo() or is_head_pmo()
         or (project_id is not null and can_view_project(project_id))
         or (past_project_id is not null and can_view_past(past_project_id)));
create policy project_briefs_pmo on public.project_briefs for update to authenticated
  using (is_pmo()) with check (is_pmo());
create policy ai_suggestions_pmo on public.ai_suggestions for all to authenticated
  using (is_pmo()) with check (is_pmo());
create policy ai_suggestions_head_view on public.ai_suggestions for select to authenticated
  using (is_head_pmo());
create policy ai_usage_pmo on public.ai_usage for select to authenticated
  using (is_pmo() or is_head_pmo());

grant select on public.document_readings, public.media_readings, public.project_briefs, public.ai_suggestions, public.ai_usage to anon;
grant select, insert, update, delete on public.document_readings, public.media_readings, public.project_briefs, public.ai_suggestions, public.ai_usage to authenticated, service_role;
grant usage, select on sequence public.ai_usage_id_seq to authenticated, service_role;

create index if not exists document_readings_project on public.document_readings(project_id);
create index if not exists media_readings_project    on public.media_readings(project_id);
create index if not exists project_briefs_project    on public.project_briefs(project_id, created_at desc);
create index if not exists project_briefs_past       on public.project_briefs(past_project_id, created_at desc);
create index if not exists ai_suggestions_kind       on public.ai_suggestions(kind, status);
create index if not exists ai_usage_at               on public.ai_usage(at);
