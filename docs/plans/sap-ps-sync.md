# SAP figures from the PS Dashboard (started 23 Dec 2026)

**Since 28 Dec 2026: PMO Sync 2.0, one extension for PS, E-PDD and the portal, every 30 minutes by itself (`tools/ps-sync/README.md`).** What follows is the PS side.

**Path:** PS Dashboard (dashboards.riphah.edu.pk, figures from SAP, kept by PS for a while) → Chrome extension PMO Sync (`tools/ps-sync`,
the PMO's own signed-in Chrome) → edge function `ps-intake` (key `PS_INTAKE_KEY`, verify_jwt off, own check) → private R2 folder `ps-intake/`.
Nothing in the portal changes from it. Read a snapshot from SQL with `net.http_get(<project_url>/functions/v1/ps-intake?action=list|outline|read&id=…,
headers x-cron-secret)`, then `(content::jsonb->>'text')::jsonb` in `net._http_response` (kept about 6 hours).

**First snapshot 23 Dec 2026:** 510 projects, all amounts in full rupees; row totals equal PS's own cards.

**What the fields are (checked against the portal):**
- Join on the SAP project ID = `projects.code` / `past_projects.code`. All FY 26-27 IDs in PS are in the portal; all 55 past projects and all 101 carry-forward rows are in PS.
- `total_budget` is only what has been loaded in SAP, in practice the released amount: it is **not** the approved budget (`bac`) and not DF.
- `released_budget` = the portal's released amount; for a project carried from an earlier year (Ferozpur Ph-3, QIE, Malakand) PS is cumulative, so the earlier year's release is taken off.
- `commitment` = ordered, not yet delivered/invoiced; `expenditure` = delivered/invoiced. **Not payments:** advances sit in commitment, so Payments Made stays with Finance's list.
- `available_budget` = released − commitment − expenditure, shown as 0 when negative (so over-spent projects look like 0).
- Carry forward (Finance's pending payments) equals none of the PS fields: stays with Finance.

**In place since 23 Dec 2026 (PMO: "Create SAP tables"; migration `20261223_sap_projects.sql`, applied as `sap_projects`):**
- Tables `sap_projects` (latest figures, one row per SAP ID; `prior_released` and `kept` are the PMO's), `sap_syncs`, `sap_changes`. Read: PMO and Head PMO;
  figures written only by `sap_ingest()` (service role), which refuses rounded amounts, older snapshots and reports under 80% of the last one.
- `ps-intake` (from commit `268a701`) lays every full report out after keeping it; an earlier snapshot can be laid out with `?action=ingest&id=`.
- First load: 510 projects; released before FY 26-27 set for Ferozpur Ph-3 56M, QIE 40M, Malakand 17M. A past project carried into FY 26-27 may hold the earlier
  release or the whole one; both count as equal.
- Screens (preview only, `src/sapFlags.js`): **SAP Check** (Administration; `src/SapCheck.jsx`, comparison in `src/sapData.js`, test `scripts/sap/sapData.test.mjs`)
  and the "In SAP" card on project pages. "Use SAP figure" is the PMO's own PATCH of that project, guarded by the figure it was compared with.

In production since the release of 28 Dec 2026.

**Next (PMO decides):** released and actual cost filled by themselves after each sync.
