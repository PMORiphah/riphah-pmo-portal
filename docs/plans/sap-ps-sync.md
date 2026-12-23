# SAP figures from the PS Dashboard (started 23 Dec 2026)

**Path:** PS Dashboard (dashboards.riphah.edu.pk, figures from SAP, cached daily) → Chrome extension Project Sync 1.1 (`tools/ps-sync`,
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

**Proposed next (needs PMO approval):** a table of daily SAP figures per project, a SAP block on the project page (released, spent, ordered, left),
a PMO "SAP check" list of differences with a button to take the SAP figure, then released and actual cost filled by themselves.
