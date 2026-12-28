-- PMO Goals: Minhaj ul Hussain (MTO PMO, team_config key "mto1") gets his own task list (PMO, 16 Dec 2026).
alter table public.pmo_tasks drop constraint pmo_tasks_list_check;
alter table public.pmo_tasks add constraint pmo_tasks_list_check
  check (list in ('pmo_todo','pending_pr','head_pmo','manager_pmo','exec_pmo','po1','po2','mto1'));
