-- Pending PRs may be added without a project (PMO, 1 Dec 2026).
-- Before: a Pending PR had to name exactly one project (FY 26-27 or past).
-- After: a Pending PR names at most one project; other lists still carry none.
alter table public.pmo_tasks drop constraint if exists pmo_tasks_pr_project;
alter table public.pmo_tasks add constraint pmo_tasks_pr_project check (
  (list = 'pending_pr' and not (project_id is not null and past_project_id is not null))
  or (list <> 'pending_pr' and project_id is null and past_project_id is null)
);
