-- Super AI review fix (21 Dec 2026): project_briefs are written for the PMO (they include questions the PMO
-- would put to the project manager). PMs must not read them; the brief says PMs see no AI briefs.
-- Before: is_pmo() or is_head_pmo() or can_view_project(project_id) or can_view_past(past_project_id),
-- so every assigned PM could read their own projects' briefs through PostgREST.
-- After: PMO, Head PMO, and guests (senior management, read only) for the projects / past projects they can view.
-- ALTER POLICY only (no DROP), so it runs through the SQL tool. Not applied yet: needs the PMO's go.
alter policy project_briefs_select on public.project_briefs
  using (is_pmo() or is_head_pmo()
         or (is_guest() and (
               (project_id is not null and can_view_project(project_id))
            or (past_project_id is not null and can_view_past(past_project_id)))));
