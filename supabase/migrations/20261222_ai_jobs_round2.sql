-- Super AI round 2 (22 Dec 2026, PMO: "yes start all six now"): one-time Claude jobs before the credit expires.
-- 1. epdd_file_readings: one reading per E-PDD attachment (quotations, BOQs, layouts, business plans).
-- 2. ai_test_runs: the Assistant 2.0 test (question, the database's answer, the assistant's answer, verdict).
-- 3. inventory_readings: plain-English name and class check per SAP ME2J line.
-- Other outputs go to ai_suggestions (kinds inventory_price, past_followup, money_check, lesson).
create table if not exists public.epdd_file_readings (
  id uuid primary key default gen_random_uuid(),
  epdd_file_id bigint not null unique,
  pdd_id bigint,
  file_name text,
  category text,
  doc_type text, title text, summary text,
  facts jsonb not null default '[]',
  pages integer,
  status text not null default 'read' check (status in ('read','failed','skipped')),
  error text, model text, input_tokens integer, output_tokens integer, cost_usd numeric,
  confirmed boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.ai_test_runs (
  id uuid primary key default gen_random_uuid(),
  qno integer not null unique,
  category text, question text not null,
  expected jsonb, answer text, sources jsonb, answer_model text,
  verdict text check (verdict in ('correct','partly','wrong','refused','error')),
  note text, ms integer, cost_usd numeric,
  created_at timestamptz not null default now()
);
create table if not exists public.inventory_readings (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null unique,
  plain_name text, item_kind text,
  suggested_class text check (suggested_class in ('equipment','building','consumable','service')),
  note text, model text, cost_usd numeric,
  created_at timestamptz not null default now()
);
alter table public.epdd_file_readings enable row level security;
alter table public.ai_test_runs enable row level security;
alter table public.inventory_readings enable row level security;
create policy epdd_file_readings_read on public.epdd_file_readings for select to authenticated
  using (is_pmo() or is_head_pmo() or is_review_viewer());
create policy epdd_file_readings_pmo on public.epdd_file_readings for update to authenticated using (is_pmo()) with check (is_pmo());
create policy ai_test_runs_read on public.ai_test_runs for select to authenticated using (is_pmo() or is_head_pmo());
create policy inventory_readings_read on public.inventory_readings for select to authenticated using (is_pmo() or is_head_pmo());
grant select on public.epdd_file_readings, public.ai_test_runs, public.inventory_readings to anon;
grant select, insert, update, delete on public.epdd_file_readings, public.ai_test_runs, public.inventory_readings to authenticated, service_role;
create index if not exists epdd_file_readings_pdd on public.epdd_file_readings(pdd_id);
