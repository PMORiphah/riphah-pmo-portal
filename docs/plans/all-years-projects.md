# All Projects: every SAP project of all years (PMO, 27 Dec 2026)

**Status: plan sent to the PMO on 27 Dec, waiting for approval. Build nothing on this until the PMO approves.** ("Always discuss with me the
plan and when I approve then start working.") Preparing the finished preview work for production is approved separately and running.

**Asked:** all 510 projects of the PS Dashboard in the portal, refreshed by the PMO's sync; the portal's focus stays FY 2026-27. Ready by Monday
28 Dec, for senior management on Tuesday 29 Dec. No Supabase until the invoice is paid; fictional data only.

## Plan
1. The menu item and page **Past Projects** become **Open Past Projects** (menu, headings, search, emails, tour, Simulation). It opens on the open
   projects; closed ones stay behind its status filter. Nothing else on it changes.
2. A new menu item **All Projects** directly under it. (An earlier draft put this inside Past Projects behind a switch: rejected by the PMO.)
3. Page: headline (projects, released, spent, ordered, left, SAP date) → a picture of the years, click = filter → filters (year, Trust/Riphah,
   campus/site, status), search, sort → the full list → Excel download → PS's own summary tables (functional area, plant, year, cross-tabs).
4. A project page with everything PS shows (ID, description, launch year, budget year, total budget, released, commitment, expenditure, available,
   planned/actual quantity, utilization, status), what moved since the first sync, and everything the portal holds under the same ID: FY 26-27
   project page, follow-ups and WBS, inventory items, carry forward, benefits, payments.
5. FY 26-27 dashboard, Projects, reports and totals do not change.
6. Read only. Seen by PMO and Head PMO at first; opened to senior management by one setting when the PMO says so. Never project managers.
7. The PMO's sync refreshes it; the page says when SAP was last read.

## Rules
- Commitment = Ordered, expenditure = Spent. "Budget in SAP" is what was loaded, never "approved budget". Spent is not payments. PS shows
  available as 0 when negative; the portal says "Over by". Headings say "budget", never "money".
- Site from the 4-digit profit centre in the SAP ID; "Site not known" when an older ID does not carry it, never a guess.
- The real launch years, ID forms and statuses of the 510 are to be checked when the database is back.

## Steps after approval
- [ ] Database change written and tested locally, shown to the PMO before it is run
- [ ] Looks drawn, best one built, reviewed, tested on fictional data; pictures sent
- [ ] Database back: PMO approves the change → run, redeploy `ps-intake`, PMO presses Sync now, every total compared with PS
- [ ] /preview/, PMO looks, production
