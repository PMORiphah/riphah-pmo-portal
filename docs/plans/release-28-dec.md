# Release of 28 Dec 2026

Everything finished on /preview/ goes live (PMO, 27 Dec). Rehearsed on 27 Dec on invented data, from the switches to the way back. Only the push, the real
database and real devices are left.

- **Goes live:** the six looks, each with its own budget picture; the project form with Quick update and Add payment; the closed briefing; the four budget
  cards; no Payments Status tab; the approvals pie; SAP Check and the In SAP card; the fixes of 24 Dec.
- **Stays off in production:** Tours and Simulation, and All Projects, so production keeps the name Past Projects. /preview/ may have them on. (As of 28 Dec. Since then All Projects, 29 Dec, and the Simulation, 30 Dec, are live, and since 31 Dec the tours.)
- The release changes nothing in the database. All Projects has its own database change, afterwards: `all-projects-database.md`.

Order: 1 database, 2 release, 3 Welcome email, 4 live site. **Not before the database answers**: the release switches the standing outage notice off.

## 1. The database is back

**a. Restore.** The PMO pays the invoice. Then `restore_project` for `prmxkecomqqngvrmytcj`, and wait until `get_project` says `ACTIVE_HEALTHY`. The portal
that is live today then opens by itself within half a minute, so people can work from here on. After a restore before 09:00 the 9:00 digest and the 9:30
reminders go out as usual.

**b. Nothing is missing.** Run the long query at the end of this page in one piece. It must come back empty. Each row names something the pages or the server
need: a table, column, function, access rule, setting, job or key (names only, never a value).

**c. Row counts** against the numbers in CLAUDE.md. More is normal; `FEWER` needs a look before anything else. The full list of 21 Dec is in the backup
(Cloudflare R2, bucket `pmo-portal-files`, `db-backups/`, the folder of that day, `manifest.json`).

```sql
with known(t, n, day) as (values
  ('projects', 119, '22 Dec'), ('past_projects', 55, '10 Dec'), ('carry_forward_projects', 101, '12 Nov'), ('sap_projects', 510, '23 Dec'),
  ('project_payments', 42, '6 Nov'), ('project_attachments', 410, '21 Dec'), ('past_project_updates', 424, '10 Dec'), ('benefit_realization', 43, '24 Nov'),
  ('inventory_items', 4003, '25 Nov'), ('inventory_readings', 3972, '22 Dec'), ('epdd_pdds', 73, '24 Nov'), ('epdd_file_readings', 453, '22 Dec'),
  ('document_readings', 112, '21 Dec'), ('media_readings', 298, '21 Dec'), ('project_briefs', 158, '21 Dec'), ('ai_suggestions', 558, '22 Dec'),
  ('ai_test_runs', 164, '22 Dec'), ('google_allowlist', 22, '10 Dec'), ('user_profiles', 30, '10 Dec'), ('activity_log', 10046, '15 Nov')
), now as (
  select relname::text as t, (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', relname), false, true, '')))[1]::text::bigint as n
    from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
)
select t as "table", now.n as rows, known.n as known, known.day, case when now.n < known.n then 'FEWER' end as look
  from now left join known using (t) order by known.n is null, 1;
```

**d. Where it stopped, and that it runs again.** Ten minutes after the restore. Both lines "before the stop" are of 24 Dec, shortly before 13:28. Jobs that
were due say `succeeded`, the server answers 200 and the newest E-PDD run is `ok`.

```sql
select 'before the stop' as what, 'last entry in the Activity Log' as name, null as status, max(created_at) at time zone 'Asia/Karachi' as at, null as message
  from activity_log where created_at < '2026-12-25'
union all select 'before the stop', 'last E-PDD run', null, max(started_at) at time zone 'Asia/Karachi', null from epdd_sync_runs where started_at < '2026-12-25'
union all select 'job', j.jobname, r.status, r.start_time at time zone 'Asia/Karachi', left(r.return_message, 80) from cron.job j
  left join lateral (select * from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1) r on true
union all select 'E-PDD run', '', case when ok then 'ok' else 'failed' end, started_at at time zone 'Asia/Karachi', left(error, 80)
  from (select * from epdd_sync_runs order by started_at desc limit 3) x
union all select 'server answer', id::text, status_code::text, created at time zone 'Asia/Karachi', left(error_msg, 80)
  from (select * from net._http_response order by id desc limit 5) x
order by 1, 4 desc nulls last;
```

**e. What would look odd on the new pages.** Expected are three lines, the typed figures of Budget reduction, Carry forward and SU Requested, and no other.
Another typed figure hides the live one: ask the PMO. Two projects with the same ID cannot be saved in the new form until one ID is put right. Payments that
do not add up are harmless: the project shows the difference as paid without details.

```sql
select 'typed figure on a card' as look_at, c.card as what, (c.v ->> 'value') || coalesce(' · ' || (c.v ->> 'sub'), '') as detail
  from settings s cross join lateral jsonb_each(s.value) c(card, v)
 where s.key = 'dashboard_kpis' and jsonb_typeof(c.v) = 'object' and coalesce(c.v ->> 'value', '') <> ''
union all
select 'payments do not add up', p.code || ' ' || p.name, 'project ' || p.payments_made || ', payments ' || sum(y.net)
  from projects p join project_payments y on y.project_id = p.id
 group by p.id, p.code, p.name, p.payments_made having p.payments_made is distinct from sum(y.net)
union all
select 'same project ID twice', upper(regexp_replace(code, '\s', '', 'g')), string_agg(name, ' / ')
  from projects where code ~ '\d' group by 2 having count(*) > 1
union all
select 'project type', coalesce(project_type, '(empty)'), count(*)::text
  from projects where portfolio = 'capex' and coalesce(project_type, '') not in ('Budgeted', 'Non Budgeted') group by 2
order by 1, 2;
```

**f. Server functions.** `list_edge_functions` must show the ones below, with `verify_jwt` on for all except `ps-intake`. Their keys cannot be listed from
here; if one fails, look for its key under Supabase, Edge Functions, Secrets (names in CLAUDE.md, plus `R2_*`, `ANTHROPIC_API_KEY` and `PS_INTAKE_KEY`).

```
ai ask board-report-notify delete-user deliverables-extract enhance-text epdd-sync files goals-reminders invite-user notify-comment notify-past notify-update
pcr-extract pr-cs-extract ps-intake reset-user-password send-deadline-alerts send-deadline-email send-pdd-reminders send-push send-welcome-email webauthn
```

**g. Sign in.** The PMO opens the live portal, signs in with Google, and once with a username and password. Then the PMO says when the release may go.

## 2. The release

**a. Bring the source together.** Everything meant for production is committed on the branch first; the block stops if something is not. Then it sets the two
switches: the standing outage notice off, SAP Check on in production.

```bash
( set -e; cd /home/user/riphah-pmo-portal; git switch claude/pmo-portal-access-3rgtwa
  git status --short; [ -z "$(git status --porcelain)" ]        # must list nothing
  git pull --ff-only origin claude/pmo-portal-access-3rgtwa
  sed -i 's/^export const KNOWN_OUTAGE = true;/export const KNOWN_OUTAGE = false;   \/\/ since the restore (28 Dec 2026)/' src/backendCheck.js
  sed -i 's/^export const SAP_ON = .*/export const SAP_ON = true;   \/\/ in production since 28 Dec 2026/' src/sapFlags.js
  git -c user.name=PMORiphah -c user.email=pmu@riphah.edu.pk commit -qam "SAP Check in production, the outage notice works by itself again"
  scripts/release/prod.sh check )
```

**b. A last look at exactly this source.** Done on commit `8f347d5` (28 Dec, 10:01 PKT) with the switches of step a: 24 test suites, both releases built and laid
out on a copy, six walks `All clean`, six people see the right menu, every picture looked at. If only notes changed since then
(`git diff --stat 8f347d5 HEAD -- src public scripts supabase`), go on with c. If source changed, look once more, on invented data: six times `All clean`, and a
glance at the pictures:

```bash
( set -e; cd /home/user/riphah-pmo-portal; OUT=<scratchpad>/last-look; scripts/check/build.sh $OUT/site production
  look() { echo "$*: $(node scripts/check/shots.cjs $OUT/site /riphah-pmo-portal/ "$1" "$OUT/$1$2" "${@:3}" | tail -1)"; }
  look original-dark -pmo dash pages --role=pmo;       look original-light -windows windows --role=pmo;   look nero -pmo dash project phone --role=pmo
  look original-light -head dash pages --role=HEAD;    look signal -guest dash phone --role=guest;        look hashiya -pm pages phone --role=project_manager )
```

**c. Build and save it on the branch.** `prod.sh` checks the switches, builds both, copies, checks every page and stages the built files; it never pushes. If
something is wrong it says what, and leaves the files as they were. `prod.sh undo` takes its work back before the commit.

```bash
( set -e; cd /home/user/riphah-pmo-portal; scripts/release/prod.sh
  git -c user.name=PMORiphah -c user.email=pmu@riphah.edu.pk commit -qm "Production: everything from /preview/ goes live"
  git push origin claude/pmo-portal-access-3rgtwa )
```

**d. Go live.** The push of `main` is the release. The block stops before the push if `main` would be anything else than what was built; then `git merge
--abort` if a merge is open, and `git switch claude/pmo-portal-access-3rgtwa`.

```bash
( set -e; cd /home/user/riphah-pmo-portal; git switch main; git pull --ff-only origin main
  git -c user.name=PMORiphah -c user.email=pmu@riphah.edu.pk merge -q --no-ff claude/pmo-portal-access-3rgtwa -m "Production: everything from /preview/ goes live"
  git diff --quiet HEAD claude/pmo-portal-access-3rgtwa
  git push origin main; git switch claude/pmo-portal-access-3rgtwa; scripts/release/prod.sh live )
```

`prod.sh live` waits until the website serves the new version, about ten minutes at most. A portal that is open meanwhile keeps working on the older version
until it is loaded again (on an iPhone: close the app and open it again), and a device may keep the older page for up to ten minutes.

## 3. The Welcome email

Until this is done send no Welcome emails: the server would still tell people to take the tour. The new text also says Open Past Projects, which is the live
menu's name only after the second release (All Projects, the same day if all goes well), so keep Welcome emails until then. Deploy `send-welcome-email` with
`verify_jwt` on and one file, `index.ts`, with the full hash that `git rev-parse origin/main` prints:

```ts
import "https://raw.githubusercontent.com/PMORiphah/riphah-pmo-portal/<release commit>/supabase/functions/send-welcome-email/index.ts";
```

Then User Management, Welcome on any person: the preview has no tour. The PMO presses **Send test to me** and reads it in the inbox. Way back: the same line
with commit `724469d`.

## 4. On the live site

| Who | Look at | Right when |
|---|---|---|
| Session | sign-in page on a computer and at phone size; `simulation.html` | no notice, no console errors; the Simulation says it opens only from the portal |
| PMO | CAPEX Overview | same figures as `select * from portfolio_dashboard;`, the briefing is closed, each of the four cards opens its list |
| PMO | the palette button | all six looks open, each with its own budget picture; pick the one to keep |
| PMO | one open and one closed project | the In SAP card is there, documents open |
| PMO | Quick update (the lightning button on Projects): % complete up by one, then back | saved, and both changes are in the Activity Log |
| PMO | SAP Check | all SAP projects (510 on 23 Dec) and the day of the last sync; press Use SAP figure only where it is meant |
| PMO | Cashflows, Past Projects, Inventory, PMO Review, Settings | open as before |
| PMO | the assistant: "where do we stand overall?" | the figures of the dashboard |
| PMO, phone | dashboard, a project, More | nothing cut off |
| A guest | dashboard | no SAP Check, no briefing, no Payments Status tab |
| A project manager | Projects | only their own, nothing to edit in the project itself |

## 5. The way back

```bash
( set -e; cd /home/user/riphah-pmo-portal; scripts/release/prod.sh back c17c644
  git -c user.name=PMORiphah -c user.email=pmu@riphah.edu.pk commit -qm "Production back to the version of 24 Dec"
  git push origin claude/pmo-portal-access-3rgtwa )
```

Then step 2d, with this commit text. Only production goes back; /preview/, the source and the database stay. Nothing newer is removed, because devices still
hold the newer page. People keep the look they chose.

- Live until this release: main commit `1a98cd8`, `index-bREJIVlF.js`. `c17c644`, `index-CY6K9QeW.js`, is the same portal without the standing outage notice,
  which would now flash up in every new tab. `back 1a98cd8` works too.
- The source as well: `git revert -m 1 <the merge on main>`. Rather not: the next release would have to revert the revert.
- Only SAP Check: `SAP_ON = import.meta.env.BASE_URL === "/riphah-pmo-portal/preview/"`, its line in `prod.sh` to `preview`, and release again.

## 6. Only the PMO can check

- Pay the invoice, and say when the release may go.
- Sign in on their own devices: Google, username with the "I am human" box, Face ID or fingerprint. Tap a notification.
- On an iPhone and on their own computer: each look moves smoothly and reads well.
- The first real payment, new project and Use SAP figure; **Sync now** in the extension.
- Decide: the tick "Payments Pending" of a project is listed nowhere any more. `preview/cashflow-dashboard.html` is a public page with real figures; may it
  go?

## 7. What people will notice

- Thirteen older looks are gone; who had one sees the Original and can pick again. The four living looks are Monsoon, Aqua, Prestige and Imperial.
- Payments Status is gone: budget released and payments made are on CAPEX Overview, and Payments Made there opens the payments.
- Today's briefing starts closed, and only the PMO and the Head PMO have it.
- PMO: Payments Made is no longer typed. It is the total of the payments, entered with Add payment. A project ID that is already used is refused.
- PMO and Head PMO: SAP Check in the menu and an In SAP card on project pages.
- The tour is away for now; the assistant says so when asked.

## 8. Afterwards

- CLAUDE.md: production is built from main's own source again (the rule of 23 Dec never to do so is over), with `scripts/release/prod.sh`; the new bundle
  names; the way back of step 5; `KNOWN_OUTAGE` is off; `send-welcome-email` and its commit.
- All Projects: `all-projects-database.md`; when the PMO wants it in production, `ALL_PROJECTS_ON` in `src/allProjects/flags.js` and its line in `prod.sh`,
  and release again. Tours and Simulation: `tours-and-simulation-update.md`.

## The long query (step 1b)

It must come back empty. Tested on 27 Dec on an invented database: empty when all is there, one row for each thing taken away.

```sql
with want as (
  select btrim(split_part(x, ':', 1), e' \n') as t, string_to_array(btrim(regexp_replace(split_part(x, ':', 2), '\s+', ' ', 'g')), ' ') as cols
    from unnest(string_to_array('
activity_log: action actor_id actor_name actor_role created_at details entity_id entity_type id summary; ai_daily: content created_at day model scope;
ai_suggestions: body created_at decided_at decided_by id kind model past_project_id project_id ref_id status title; ai_test_runs: qno retest_verdict
verdict; ai_usage: at cost_usd job model ok; at_risk_projects:; benefit_realization: id; benefit_realization_list: fiscal_year project_name sr;
benefits_realized: id; benefits_realized_full: created_at; board_report_recipients: removed report_id seen_at user_id; board_reports: as_at created_at
figures id kind note period published_at status title; campuses: id name; carry_forward_projects: amount status; comment_reads: comment_id; comments:
author_id author_name author_role body created_at data id is_read_by_pmo kind parent_id project_id; cost_centers: code id name; document_readings:
attachment_id confirmed created_at doc_type error facts file_name id model pages project_id status summary title; epdd_file_readings: category confirmed
created_at doc_type epdd_file_id error facts file_name id model pages pdd_id status summary title; epdd_files: category error file_name id mime pdd_id
size_bytes status storage_path title; epdd_pdds: approvals campus epdd_status id initiated_by initiated_by_designation is_history linked_project_id
pdd_number project_name project_type queue received_at seen_at source_created_at su_head; epdd_reviews: checks created_at model pdd_id status summary
verdict; epdd_sync_runs: error finished_at ok started_at; google_allowlist: active email full_name role; inventory_items: currency description fiscal_year
id imported_at not_in_sheet_since past_project_id po_date po_item po_number po_type project_id qty raw sap_project_code sap_project_name source
supplier_name total unit; inventory_readings: created_at id inventory_item_id item_kind note plain_name suggested_class; investment_metrics:;
lessons_learned: id; lessons_learned_full: created_at; media_readings: attachment_id caption confirmed created_at file_name id model project_id stage_guess
status tags visible_work; notifications_log: channel created_at detail id project_code recipient_address recipient_id status; past_chat_reads: read_at
thread user_id; past_pm_messages: author_id author_role body created_at past_project_id pm_user_id; past_project_summary: campus fiscal_year id name
pm_user_id status_pending_since status_requested_at status_requested_by; past_project_task_rollup:; past_project_tasks:; past_project_updates: author_id
author_name author_role body created_at justification kind past_project_id pct_complete; past_projects: approved_amount budget_release_date campus code
fiscal_year id last_followed_up name notes pm_user_id reason_open released_amount status; pmo_achievements: achieved_on created_at id removed;
pmo_pr_documents: id removed task_id; pmo_tasks: created_at done id list past_project_id project_id removed; portfolio_dashboard: total_capex;
project_assignments: assigned_at project_id user_id; project_attachments: file_name file_path file_size id kind mime_type project_id sort_order uploaded_at
uploaded_by_name; project_briefs: created_at id past_project_id project_id; project_cashflows: amount bucket month project_id; project_deliverables:
confirmed id line_no note pcr_id project_id qty revised_qty revised_title revised_unit sort_order source status status_date superseded title unit;
project_metrics: amount_released bac budget_flag code cost_variance cpi df_recommended_amount eac earned_value end_date id is_carry_forward name
pct_complete planned_value portfolio priority schedule_flag schedule_variance spi start_date su_requested_amount time_elapsed_fraction workflow_stage;
project_payments: created_at dept gross id net paid_on particulars payee project_id source tax; project_pcrs: additional_cost change_name confirmed id
pcr_date pcr_label project_id read_at revised_cost; project_raci: project_id raci_role sort_order; project_risks: id project_id status;
project_risks_scored: category date_identified date_last_reviewed id mitigation_plan owner project_campus project_code project_id project_name severity
status title; project_task_rollup:; project_tasks:; project_todos: created_at done done_at due_date id project_id removed title; project_update_status:
overall pct pending_since project_id requested_at requested_by updated_at; projects: actual_cost actual_end_date actual_start_date amount_released bac
budget_release_date campus campus_id code cost_center_id df_recommended_amount duration_months end_date fiscal_year id is_carry_forward manual_budget_flag
manual_schedule_flag name notes payments_made payments_pending pcd_received_date pcr pct_complete portfolio priority project_type region_id scope_change
sector_id segment_id start_date strategic_priority su_requested_amount updated_at workflow_stage; push_subscriptions: endpoint; regions: id name;
sap_changes: at field id new old sap_id; sap_projects: changed_at commitment description expenditure kept launch_year prior_released released removed sap_id
seen_at status total_budget; sap_syncs: added captured_at changed id last_same_at projects received_at report_date report_mode; sectors: id name sort_order;
segments: id name sort_order; session_events: at session_id; session_summary: id; settings: key value; sim_share_recipients: added_at opened_at removed
seen_at share_id user_id; sim_shares: activated_at as_at build code created_at expires_at files_removed_at fingerprint id json_bytes media_bytes media_count
site status voice; snapshots: id; super_admins: user_id; tour_events: created_at device event id section session_id step_index step_title step_total
user_id; user_profiles: created_at designation email full_name id is_active phone role tutorial_completed_at tutorial_dismissed_at tutorial_offered_at
username whatsapp_opt_in; user_webauthn_credentials: created_at credential_id device_label id last_used_at; webauthn_challenges:
', ';')) x
), jobs(name, at) as (
  values ('daily-deadline-alerts', '0 4 * * *'), ('epdd-sync', '*/5 * * * *'), ('r2-copy', '*/10 * * * *'), ('goals-reminders', '30 4 * * 1-5')
)
select 'table or view' as missing, t as name from want where to_regclass('public.' || t) is null
union all select 'column', t || '.' || c from want cross join lateral unnest(cols) c where to_regclass('public.' || t) is not null
  and not exists (select 1 from information_schema.columns k where k.table_schema = 'public' and k.table_name = t and k.column_name = c)
union all select 'access rules of', t from want join pg_class c on c.oid = to_regclass('public.' || t)
  where (c.relkind = 'r' and not c.relrowsecurity) or (c.relkind = 'v' and coalesce(array_to_string(c.reloptions, ' '), '') !~ 'security_invoker=(true|on|1)')
union all select 'access rule', r from unnest(string_to_array('sap_projects_read sap_syncs_read sap_changes_read sap_projects_review', ' ')) r
  where not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.policyname = r)
union all select 'function', f from regexp_split_to_table('
  is_pmo is_head_pmo is_past_viewer is_review_viewer is_super_admin can_view_project google_access resolve_login_email session_start session_log
  session_touch session_end project_has_deliverables add_pcr_deliverables remove_pcr_deliverables sim_share_activate sim_share_cleanup_ready file_access_r2
  can_upload_file r2_pending r2_orphans epdd_inputs_sig get_epdd_credentials get_gemini_keys get_assistant_key assistant_rows assistant_totals
  assistant_projects assistant_list assistant_cashflow assistant_risks assistant_pms assistant_no_charter assistant_discrepancies sap_ingest sap_same
  sap_rows
', '\s+') f where f <> '' and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f)
union all select 'setting', k from regexp_split_to_table('
  dashboard_kpis team_config dashboard_title fiscal_year cpi_threshold spi_threshold past_viewers head_pmo review_viewers campus_viewers request_cc
  welcome_email goals_reminders inventory_profit_centres inventory_asset_classes
', '\s+') k where k <> '' and not exists (select 1 from public.settings s where s.key = k)
union all select 'job', name from jobs j where not exists (select 1 from cron.job c where c.jobname = j.name and c.schedule = j.at and c.active)
union all select 'key in the vault', v from regexp_split_to_table('project_url cron_secret groq_api_key gemini_api_key gemini_api_key_2 epdd_email epdd_password', ' ') v
  where not exists (select 1 from vault.decrypted_secrets d where d.name = v and d.decrypted_secret <> '')
order by 1, 2;
```
