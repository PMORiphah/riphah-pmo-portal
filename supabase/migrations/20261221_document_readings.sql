-- AI reading of project documents (21 Dec 2026). One row per reading of a Documents file.
-- Filled by the backend (service role) with Claude; the portal only reads it.
create table if not exists public.document_readings (
  id            uuid primary key default gen_random_uuid(),
  attachment_id uuid not null,              -- project_attachments.id (no FK, like project_deliverables)
  project_id    uuid not null,              -- projects.id, for RLS and lookups
  file_name     text not null,
  doc_type      text,                       -- pdd / charter / pcr / quotation / boq / cs / report / drawing / other
  summary       text,                       -- 3-6 sentence plain summary
  facts         jsonb not null default '[]',-- [{label, value, page}] figures, dates, names as printed
  pages         int,
  status        text not null default 'read' check (status in ('read','failed','skipped')),
  error         text,
  model         text,
  input_tokens  int, output_tokens int, cost_usd numeric(10,5),
  confirmed     boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (attachment_id, model)
);
alter table public.document_readings enable row level security;
create policy document_readings_select on public.document_readings
  for select to authenticated using (is_pmo() or can_view_project(project_id));
create policy document_readings_pmo on public.document_readings
  for update to authenticated using (is_pmo()) with check (is_pmo());   -- PMO: tick confirmed, correct a reading
grant select on public.document_readings to anon;
grant select, insert, update, delete on public.document_readings to authenticated, service_role;
create index if not exists document_readings_project on public.document_readings(project_id);
