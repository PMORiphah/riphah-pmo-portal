-- Super AI round 2 (assistant-fix), 22 Dec 2026: the retest of Assistant 2.0 after the ask fix.
-- ai-jobs {job:'assistant_retest'} re-asks every ai_test_runs row whose first verdict was partly / wrong / refused /
-- error and writes the new answer and verdict here; the first run's columns stay as they were.
-- New columns only: the table's grants and RLS (PMO / Head PMO read) already cover them.
alter table public.ai_test_runs
  add column if not exists retest_answer text,
  add column if not exists retest_verdict text check (retest_verdict in ('correct','partly','wrong','refused','error')),
  add column if not exists retest_note text,
  add column if not exists retest_at timestamptz;
