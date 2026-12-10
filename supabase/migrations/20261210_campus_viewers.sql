-- Campus viewers (10 Dec 2026, PMO): a named person sees every project of a campus without being
-- assigned to it, so the projects keep their own manager (project_assignments). First use: MOwais
-- (project manager role) sees all G-7 projects and may post comments in their Updates; WBS,
-- deliverable ticks and answering update requests stay with the assigned managers.
-- The list lives in the PMO-only setting campus_viewers: {"viewers": {"<user id>": ["G-7", ...]}}.
-- A project moved to or from a listed campus appears or disappears for the viewer by itself.

create or replace function public.is_campus_viewer(p_project uuid)
returns boolean
language sql stable security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1
      from settings s
      join user_profiles u on u.id = auth.uid() and u.is_active
      join projects p on p.id = p_project
     where s.key = 'campus_viewers'
       and coalesce(s.value -> 'viewers' -> (auth.uid()::text), '[]'::jsonb) ? p.campus);
$$;

-- Everything that already follows can_view_project (deliverables, WBS, RACI, payments, PCRs) follows it too.
create or replace function public.can_view_project(p_project uuid)
returns boolean
language sql stable security definer
set search_path to 'public', 'pg_temp'
as $$
  select public.is_pmo() or public.is_guest() or public.is_assigned(p_project) or public.is_campus_viewer(p_project);
$$;

alter policy projects_select on public.projects
  using (is_pmo() or is_guest() or is_assigned(id) or is_campus_viewer(id));

-- who manages the project (so the viewer sees the real manager's name)
alter policy assign_select on public.project_assignments
  using (is_pmo() or is_guest() or is_assigned(project_id) or is_campus_viewer(project_id));

-- Updates: read and post comments (kind 'comment' only; comments_kind_guard is unchanged)
alter policy comments_select on public.comments
  using (is_pmo() or is_guest() or is_assigned(project_id) or is_campus_viewer(project_id));
alter policy comments_insert on public.comments
  with check ((is_pmo() or is_assigned(project_id) or is_guest() or is_campus_viewer(project_id)) and author_id = auth.uid());

-- Documents and site-visit files
create policy campus_viewer_read on public.project_attachments
  for select using (is_campus_viewer(project_id));

create policy campus_viewer_read_storage on storage.objects
  for select using (
    bucket_id = 'project-attachments'
    and exists (select 1 from public.project_attachments a
                 where a.file_path = objects.name and public.is_campus_viewer(a.project_id)));

-- R2 links (same rule as the storage policies)
create or replace function public.file_access_r2(p_bucket text, p_paths text[])
returns setof text
language sql stable security definer
set search_path to 'public', 'pg_temp'
as $$
  select p from unnest(p_paths) p
   where auth.uid() is not null
     and case p_bucket
       when 'project-attachments' then exists (
         select 1 from project_attachments a
          where a.file_path = p
            and (is_pmo() or is_guest() or a.kind = 'site_visit'
                 or exists (select 1 from project_assignments pa where pa.project_id = a.project_id and pa.user_id = auth.uid())
                 or is_campus_viewer(a.project_id)))
         or ((is_pmo() or is_head_pmo()) and exists (select 1 from pmo_pr_documents d where d.file_path = p))
       when 'epdd-files' then is_pmo() or is_head_pmo() or is_review_viewer()
       when 'sim-shares' then is_pmo() or can_read_sim_file(p)
       else false end;
$$;
