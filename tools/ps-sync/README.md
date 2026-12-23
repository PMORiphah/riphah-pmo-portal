# Project Sync: PS Dashboard → PMO Portal

A Chrome extension that reads the project report on the PS Dashboard (dashboards.riphah.edu.pk) in the user's own signed-in
Chrome and sends it to the PMO Portal's inbox (`supabase/functions/ps-intake`). It changes nothing in PS or in the portal.
First version by the PMO with ChatGPT (Dec 2026); 1.1.0 was fitted to the portal.

**Install:** unzip, open `chrome://extensions`, switch on Developer mode, remove the old "Project Sync", press Load unpacked and
choose the `extension` folder. Open its Settings, paste the intake key, tick the box, Save. Sign in to PS, press **Sync now**.

- The key is checked with the portal when saved, sent as a header (never in an address), and kept in that Chrome profile only.
- Amounts are exact decimal text. An amount PS shows shortened (2.73B) is sent as null with the shown text, unless PS carries
  the full figure in the cell; it is never guessed.
- Sync now also sends a copy of the report page (sign-in details removed) so the PMO can find where PS keeps full figures; the
  automatic sync sends it only when the table could not be read.
- Automatic sync: every 30 min / 1 h / 4 h while Chrome is open, and right after signing in to PS. It survives a restart.

Test (real extension in Chromium, fictional PS page, the real ps-intake code):
`NODE_PATH=/opt/node22/lib/node_modules node tools/ps-sync/tests/run.cjs`
