# All Projects: the database change (for the morning of 28 Dec 2026)

**Applied on 28 Dec 2026, 13:26 PKT, after the PMO's yes: steps 1 to 7 are done.** It is the database side of `all-years-projects.md`.
Copies from before: `backup_20261228_sap_projects` (510 rows), `backup_20261228_sap_syncs`. The stored report of 23 Dec filled the new columns of all 510 projects and the
five tables; every year agrees with PS's own By Year table (13 years) and no figure moved. `sap_all_years` = `{"guests": false}`: senior management does not see it yet.
Step 8 is now PMO Sync 2.0 (`tools/ps-sync/README.md`), which reads PS every 30 minutes by itself; steps 9 to 11 and the second release (`release-28-dec.md`) are still to do.
Files: `supabase/migrations/20261228_sap_all_projects.sql` and `supabase/functions/ps-intake/index.ts`.

## What changes, in ten lines

1. The portal will keep everything the PS Dashboard shows about a project. New: budget year, planned and actual quantity, PS's own percentage, and what
   PS calls available.
2. PS's own summary tables (functional area, plant, year and the cross-tables) are kept too, always those of the latest full sync.
3. No figure changes. What was released before FY 2026-27 and the differences you chose to leave on SAP Check stay as well.
4. Nothing is taken away, and running the change twice does no harm.
5. Sync now stays the same for you: same extension, same key, same button.
6. The first sync afterwards fills the new columns even if nothing has moved in PS.
7. You and the Head PMO see it, as today.
8. Senior management, which is every active guest account, sees it only when you say so. One setting opens it, the same setting closes it, and it starts closed.
9. Project managers never see it, nor does anyone who is not signed in.
10. Once open, they can also read two things you enter yourself: what was released before FY 2026-27 (the project page shows it) and which differences
    you chose to leave on SAP Check (no page shows them that). Only you can change either.

## In the morning, in this order

Start when the database is back and a sign-in works. If something stops halfway nothing breaks: the database change and `ps-intake` each work
without the other, and a sync that comes in between loses nothing. Send each block to the SQL tool in one piece.

**1. Look at what is there:** the last syncs, and how many projects the portal holds.

```sql
select id, captured_at, report_date, projects, changed, added, last_same_at,
       (select count(*) from sap_projects where not removed) as in_the_portal
  from sap_syncs order by captured_at desc limit 3;
```

**2. PMO: read the ten lines above and approve the change.**

**3. Keep a copy of today's figures.** Step 7 compares with it; nothing else reads it.

```sql
create table public.backup_20261228_sap_projects as table public.sap_projects;
create table public.backup_20261228_sap_syncs    as table public.sap_syncs;
alter table public.backup_20261228_sap_projects enable row level security;
alter table public.backup_20261228_sap_syncs    enable row level security;
revoke all on public.backup_20261228_sap_projects, public.backup_20261228_sap_syncs from anon, authenticated;
```

**4. Rehearse it, and take it back.** Every account is tried, with the setting closed and open. Expected: `least` = `most` = all projects for the PMO
and the Head PMO both times, and for active guests only when open; 0 for everyone else. Only the PMO and the Head PMO read the setting itself. If it
shows anything else, stop here: nothing has been applied.

```sql
begin;
-- (put the whole of supabase/migrations/20261228_sap_all_projects.sql here)
create function pg_temp.sees(who uuid, out projects integer, out reads_setting boolean) language plpgsql as $$
declare me text := current_user;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into projects from public.sap_projects;
  reads_setting := exists (select 1 from public.settings where key = 'sap_all_years');
  execute format('set local role %I', me);
  perform set_config('request.jwt.claims', '', true);
end $$;
create temp table tried (setting text, role text, is_active boolean, head boolean, projects integer, reads_setting boolean);
do $$
declare v boolean;
begin
  foreach v in array array[false, true] loop
    update public.settings set value = jsonb_build_object('guests', v) where key = 'sap_all_years';
    insert into tried select case when v then 'open' else 'closed' end, u.role, u.is_active,
             exists (select 1 from public.settings s where s.key = 'head_pmo' and s.value -> 'user_ids' ? u.id::text), x.projects, x.reads_setting
        from public.user_profiles u cross join lateral pg_temp.sees(u.id) x;
  end loop;
end $$;
select setting, role, is_active, head, count(*) as accounts, min(projects) as least, max(projects) as most, bool_or(reads_setting) as reads_setting
  from tried group by 1, 2, 3, 4 order by 1, 2, 3, 4;
rollback;
```

**5. Apply the migration** under the name `sap_all_projects`, then run the security advisor. New and expected: signed-in people may run
`can_view_sap` and `sap_sites`, and the two copies of step 3 have no rule. Go straight on to step 6: applying a migration can switch `verify_jwt` on
by itself, and the extension would then say that its key is wrong.

**6. Deploy `ps-intake` again** as its one-line stub, with the commit that holds this file and **with `verify_jwt` off**:
`import "https://raw.githubusercontent.com/PMORiphah/riphah-pmo-portal/<commit>/supabase/functions/ps-intake/index.ts";`
Then send it a wrong key: `curl -s -X POST -H "x-ps-key: wrong" https://prmxkecomqqngvrmytcj.supabase.co/functions/v1/ps-intake`
It must answer `{"error":"Wrong or missing key."}`. Any other refusal means `verify_jwt` is on. Check it once more after any other migration that day.

**7. Fill the new columns from the report that is already stored.** Wait a few seconds between the two; no row yet means wait a little longer.

```sql
select net.http_get(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/ps-intake?action=ingest&id=' || (select id from sap_syncs order by captured_at desc limit 1),
  headers := jsonb_build_object('x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
  timeout_milliseconds := 60000);
```
```sql
select status_code, content::jsonb -> 'portal' as portal from net._http_response where content like '%"portal"%' order by id desc limit 1;
```

Expected: `again` true, `projects` and `filled` = all projects, `tables` 5. With `tables` 0 the stored snapshot came without PS's tables: tick
"Include summary and pivot tables" in the extension before step 8. Then make sure that no figure moved (`moved` must be 0):

```sql
select count(*) as projects, count(s.budget_year) as budget_year, count(s.available_budget) as available, count(s.planned_qty) as planned,
       count(s.actual_qty) as actual, count(s.utilization_display) as percentage,
       count(*) filter (where to_jsonb(b) is distinct from to_jsonb(s) - array['budget_year', 'planned_qty', 'actual_qty', 'utilization_display', 'available_budget']) as moved
  from sap_projects s full join backup_20261228_sap_projects b using (sap_id);
```

**8. PMO: press Sync now** in the extension. It says either that all projects were received or that the portal already has these figures. Then look:
`complete` must be true in the first row.

```sql
select id, captured_at, report_date, projects, changed, added, last_same_at, complete from sap_syncs order by captured_at desc limit 2;
```

**9. Compare with PS** (next section), the PMO with PS open.

**10. Look at All Projects on /preview/** as the PMO, and as a guest, who must not find it in the menu yet.

**11. PMO: say when senior management may see it.** It then appears wherever All Projects is switched on (/preview/ first, production after the
release), the next time they open the portal. The second line closes it again.

```sql
update public.settings set value = '{"guests": true}', updated_at = now() where key = 'sap_all_years';
```
```sql
update public.settings set value = '{"guests": false}', updated_at = now() where key = 'sap_all_years';
```

## Comparing with PS

The totals, beside the cards at the top of PS. PS shows 0 as available where a project is over-spent, so `left_in_full` is lower than PS's figure:

```sql
select count(*) as projects, sum(total_budget) as total_budget, sum(released) as released, sum(commitment) as commitment, sum(expenditure) as expenditure,
       sum(available_budget) as available_as_ps_shows, sum(released - commitment - expenditure) as left_in_full,
       count(*) filter (where released < commitment + expenditure) as over_spent
  from sap_projects where not removed;
```

Each launch year, beside PS's own By Year table. Every difference must be 0; an empty one means that PS names that column in another way:

```sql
with ours as (
  select right(substring(launch_year from '\d+'), 2) as y, count(*) as projects, sum(total_budget) as budget, sum(released) as released, sum(commitment) as commitment, sum(expenditure) as expenditure
    from sap_projects where not removed group by 1
), cells as (
  select r.i as line, c.name, r.v ->> (c.i::int - 1) as shown
    from sap_breakdowns b cross join lateral jsonb_array_elements(b.rows) with ordinality r(v, i) cross join lateral jsonb_array_elements_text(b.columns) with ordinality c(name, i)
   where b.view = 'year' and b.current
), ps as (
  select right(substring(max(shown) filter (where name in ('YEAR', 'FISCAL YEAR')) from '\d+'), 2) as y, jsonb_object_agg(name, nullif(regexp_replace(shown, '[^0-9.-]', '', 'g'), '')) as v from cells where name <> '' group by line
)
select coalesce(o.y, p.y) as starts_in, o.projects, o.released, o.projects - (p.v ->> 'PROJECTS')::numeric as projects_differ, o.budget - (p.v ->> 'TOTAL BUDGET')::numeric as budget_differs,
       o.released - coalesce(p.v ->> 'RELEASED', p.v ->> 'RELEASED BUDGET')::numeric as released_differs, o.commitment - (p.v ->> 'COMMITMENT')::numeric as commitment_differs, o.expenditure - (p.v ->> 'EXPENDITURE')::numeric as expenditure_differs
  from ours o full join ps p on p.y = o.y order by 1;
```

How PS spells things. The page reads IDs like `IT.261107-04` and years like 25-26 or 2025-26. Where it can read neither it says "Year not known":

```sql
select regexp_replace(regexp_replace(sap_id, '[A-Za-z]', 'A', 'g'), '\d', '9', 'g') as id_form, count(*) as projects, min(launch_year) as first_year, max(launch_year) as last_year, min(sap_id) as example
  from sap_projects where not removed group by 1 order by 2 desc;
```
```sql
select what, coalesce(spelling, '(empty)') as spelling, count(*) as projects
  from sap_projects cross join lateral (values ('status', status), ('launch year', launch_year), ('budget year', budget_year)) x(what, spelling)
 where not removed group by 1, 2 order by 1, 2;
```

Projects without a site. The last column counts those the page shows as "Site not known", because the portal has no campus for them either:

```sql
with centre as (
  select c.key as code, c.value ->> 'name' as name, c.value ->> 'site' as site, c.value ? 'by_store' as shared
    from settings s cross join lateral jsonb_each(s.value -> 'profit_centres') c where s.key = 'inventory_profit_centres'
), p as (
  select sap_id, substring(upper(trim(sap_id)) from '^(?:IT|RU)[.\s]*\d{2}(\d{4})[-/]') as code,
         exists (select 1 from projects x where upper(trim(x.code)) = upper(trim(sap_id)) and x.campus <> '') or exists (select 1 from past_projects x where upper(trim(x.code)) = upper(trim(sap_id)) and x.campus <> '') as has_campus
    from sap_projects where not removed
)
select p.code as profit_centre, c.name, case when p.code is null then 'not in the ID' when c.code is null then 'not in the list' when c.shared then 'shared by several sites' else 'no site in the list' end as why,
       count(*) as projects, min(p.sap_id) as example, count(*) filter (where not has_campus) as site_not_known
  from p left join centre c on c.code = p.code where c.site is null group by 1, 2, 3 order by 6 desc, 1;
```

In the portal but not in PS (projects without an SAP ID left out). `spelt_differently` is the ID in PS when only a space, dot or dash differs:

```sql
with portal as (
  select 'FY 2026-27' as list, code, name from projects union all select 'Open Past Projects', code, name from past_projects union all select 'Carry forward', code, name from carry_forward_projects
)
select list, code, name, (select min(s.sap_id) from sap_projects s where not s.removed and regexp_replace(upper(s.sap_id), '[^A-Z0-9]', '', 'g') = regexp_replace(upper(p.code), '[^A-Z0-9]', '', 'g')) as spelt_differently
  from portal p where code ~ '\d' and not exists (select 1 from sap_projects s where not s.removed and upper(trim(s.sap_id)) = upper(trim(p.code))) order by 1, 2;
```

In PS but not in the portal, year by year. Many older ones are expected; every one of FY 2026-27 needs a look:

```sql
select s.launch_year, count(*) as in_ps, count(*) filter (where p.code is null) as not_in_the_portal,
       string_agg(s.sap_id || ' ' || s.description, ' · ' order by s.sap_id) filter (where p.code is null and right(substring(s.launch_year from '\d+'), 2) = '26') as which
  from sap_projects s left join (select upper(trim(code)) as code from projects union select upper(trim(code)) from past_projects union select upper(trim(code)) from carry_forward_projects) p on p.code = upper(trim(s.sap_id))
 where not s.removed group by 1 order by 1 desc;
```

## Then: All Projects on the live portal

After step 10 and the PMO's yes. It is a second, small release: the page and the new name Open Past Projects go live together.

**a. Switch it on** in the source, and tell the release script to expect it:

```bash
( set -e; cd /home/user/riphah-pmo-portal; git switch claude/pmo-portal-access-3rgtwa; [ -z "$(git status --porcelain)" ]
  sed -i 's/^export const ALL_PROJECTS_ON = .*/export const ALL_PROJECTS_ON = true;   \/\/ in production since the PMO approved it (28 Dec 2026)/' src/allProjects/flags.js
  sed -i 's/^src\/allProjects\/flags.js ALL_PROJECTS_ON preview/src\/allProjects\/flags.js ALL_PROJECTS_ON on/' scripts/release/prod.sh
  git -c user.name=PMORiphah -c user.email=pmu@riphah.edu.pk commit -qam "All Projects on the live portal; Past Projects is now Open Past Projects"
  scripts/release/prod.sh check )
```

**b. Build, save, go live:** steps 2c and 2d of `release-28-dec.md`, with this commit text.

**c. The new name in the assistant and the emails.** Deploy `ask`, `ai` and `send-welcome-email` again from that commit, each as its one-line stub with
`verify_jwt` on. Their texts already say Open Past Projects. Then ask the assistant "past projects of" and one manager's name: the first line reads
"Read as: Open Past Projects".

**d. Look at it live:** the PMO on a computer and on a phone, and one project from each of three years.

## The way back

- **Only close it to senior management:** the second line of step 11.
- **`ps-intake`:** deploy its stub again with commit `268a701`, `verify_jwt` off. It works with the changed database.
- **The database:** close it (the second line of step 11), run this, then the block `create or replace function public.sap_ingest … $$;` of
  `20261223_sap_projects.sql`. The new columns, table and setting can stay: nothing fills them then, and senior management can read nothing.

```sql
alter policy sap_projects_read on public.sap_projects using (public.is_pmo() or public.is_head_pmo());
alter policy sap_syncs_read    on public.sap_syncs    using (public.is_pmo() or public.is_head_pmo());
alter policy sap_changes_read  on public.sap_changes  using (public.is_pmo() or public.is_head_pmo());
update public.sap_breakdowns set current = false;
update public.sap_syncs set complete = false;
```

To go forward again, run the migration once more.

## Tested, and not tested

- On this machine, on Postgres 17 with invented data: the change itself (`scripts/sap/allProjectsDb.test.mjs`, 14 checks), this page step by step
  (`allProjectsMorning.test.mjs`, 11) and a sync from end to end with the real extension and the real `ps-intake` (`psIntake.test.mjs`, 9).
  How to run them: the first lines of `scripts/sap/localDb.mjs`.
- Not tested: the real database, the real PS page and its own spelling of years, IDs and headings. Steps 1, 4 and 9 are there for that.
