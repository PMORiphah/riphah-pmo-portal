# All years: every SAP project in the portal (PMO, 27 Dec 2026)

**Asked:** all 510 projects of the PS Dashboard, every year, visible in the portal and refreshed by the PMO's sync; the portal's focus
stays FY 2026-27 ("don't make it a whole new portal"); ready by Monday 28 Dec, for senior management on Tuesday 29 Dec. Everything that is
completed on /preview/ goes to production as soon as the database is back (PMO, 27 Dec). Until then: no Supabase, fictional data only.

## Recommended shape
- **One place:** the existing **Past Projects** page gets a switch: **All years** (510, from SAP, read only) | **Follow-ups** (today's page,
  unchanged). No new menu item. Someone without follow-ups (senior management) sees only All years.
- **FY 26-27 stays the portal:** dashboard, Projects, Campus, reports, totals and the assistant's portfolio figures do not change. In All years
  a FY 26-27 project opens its normal project page; a past project with follow-ups links to them; every other opens a small SAP page.
- **All years, top to bottom:** headline (projects, released, spent, ordered, left, SAP date) → one bar per launch year, click = filter →
  filters (year, Trust/Riphah, campus/site, status, search, sort) → the list with every PS column → Excel download. A second tab shows PS's own
  summary tables (by functional area, plant, year, cross-tabs) as PS shows them.
- **A project's SAP page:** all PS fields, spent/ordered/left bar, what moved since the first sync, links to its portal records.
- **Every PS column is kept:** project ID, description, launch year, budget year, total budget, released, commitment, expenditure, available,
  planned qty, actual qty, utilization %, status.
- **Search (Ctrl+K)** finds older projects too, in their own group under the FY 26-27 results.
- **Fresh data:** the same extension sync; the page says when SAP was last read. SAP Check stays as it is (PMO, Administration).

## Rules
- SAP words in plain English: commitment = Ordered, expenditure = Spent. "Budget in SAP" is what was loaded (about the released amount), never
  "approved budget". Spent is not payments. PS shows available as 0 when it is negative; the portal says "Over by".
- Never mix these totals with FY 26-27 portal totals; released is cumulative over all years.
- Site comes from the 4-digit profit centre in the SAP ID (`settings.inventory_profit_centres`); older ID forms may not carry it: then "Site not
  known", never a guess. The launch-year values, ID forms and statuses of the real 510 are to be checked when the database is back.
- Headings say "budget", never "money". Read only for everyone.

## Decisions
1. Who sees All years: PMO, Head PMO and senior management (guests), not project managers. **Waiting for the PMO** (built so it is one setting).

## Night work (27-28 Dec), tick when done
- [ ] Check kit rebuilt in `scripts/check/` (fictional data; the old one was lost with the container)
- [ ] Release rehearsal: production build from this source, checked; runbook `docs/plans/release-28-dec.md`
- [ ] Database change written and tested locally (not applied)
- [ ] Three looks for All years drawn; one chosen
- [ ] All years built, reviewed, fixed, tested on sample data
- [ ] Pictures sent to the PMO

## When the database is back
1. PMO says the invoice is paid → restore, check rows, jobs, sign-in. 2. Release to production. 3. Show and apply the database change,
redeploy `ps-intake`, PMO presses Sync now. 4. Compare every total with PS. 5. All years to /preview/, PMO looks, then production.
