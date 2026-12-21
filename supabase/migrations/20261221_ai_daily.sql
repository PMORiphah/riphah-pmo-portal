-- Super AI: one cached "Today's briefing" per day and audience (21 Dec 2026).
create table if not exists public.ai_daily (
  day date not null,
  scope text not null,              -- 'pmo' (PMO + Head PMO), 'guest', or 'u:<user id>' for a project manager
  content jsonb not null,
  model text, cost_usd numeric, created_at timestamptz not null default now(),
  primary key (day, scope)
);
alter table public.ai_daily enable row level security;
create policy ai_daily_read on public.ai_daily for select using (
  (scope = 'pmo' and (is_pmo() or is_head_pmo()))
  or (scope = 'guest' and is_guest())
  or scope = 'u:' || auth.uid()::text);
grant select on public.ai_daily to anon;
grant select, insert, update, delete on public.ai_daily to authenticated, service_role;
