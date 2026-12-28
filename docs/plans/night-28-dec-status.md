# Night of 27-28 Dec 2026: status

The PMO approved the whole plan on 27 Dec ("start building tonight … super visually stunning 10/10 … if you hit the 5 hour usage limit automatically check and
continue after every 30 mins"). Plans: `all-years-projects.md`, `tours-and-simulation-update.md`. Fictional data only; no Supabase until the invoice is paid;
nothing to production before the PMO says the portal is back.

## Since the invoice was paid (28 Dec, 12:35 PKT)

- [x] The database runs since 12:18; steps 1b to 1f of `release-28-dec.md` are all right: nothing missing, no table smaller, only the three expected typed figures, all server functions there.
- [x] Release 1 is live since 12:28: main `fb4f28b`, production `index-lID1T-q9.js`, preview `index-BM21etbk.js`.
- [x] 15:20: PMO Sync 2.0 is built and its server side is live (one Chrome extension for PS, E-PDD and the portal, every 30 minutes by itself); it starts reading when the PMO has installed it. Before that: E-PDD is not read since the database pause: the portal's saved E-PDD session (2 hours without a visit) ran out during the four days, and a new sign-in is only possible with Google and a reCAPTCHA. That page is not new (the
  password has been refused since at least 2 Dec; the session kept alive by the 5-minute runs hid it). The automatic alert went to the PMO at 12:30. Ways back: the Chrome extension reads E-PDD, or a read-only key from MIS.
- [x] 12:50: /preview/ again (main `0e23b1d`, `index-XzWLbd1s.js`; production unchanged): All Projects looked at with the real yearly shape. "Site not known" from 175 to 33 of 510 (read from SAP's names, cost centres and
  regions); "Above released" instead of "over-spent"; the filter bar on one row at 1280. For Tuesday: 11 projects show "Over by" because SAP has more spent and ordered than released; 6 of them have nothing released at all.
- [x] All Projects: approved and applied at 13:26. Open: a first reading by PMO Sync, the PMO's look at /preview/, then the second release (before Tuesday's presentation).

## Where it stands (28 Dec, 10:00 PKT)

**All three jobs are built, tested on invented data, joined, and on /preview/.** Films and pictures are with the PMO: All Projects 02:56, tours 04:07, Simulation 09:44.

- [x] Release: `release-28-dec.md` and `scripts/release/prod.sh`, rehearsed on copies.
- [x] All Projects: page, database change (34 checks on an invented database), Excel, print, phone, six looks. Morning steps: `all-projects-database.md`.
- [x] Open Past Projects: the new name is in the pages and in the texts of `ask`, `ai` and `send-welcome-email` (source only, deployed when All Projects goes live).
- [x] Tours: 27-29 steps for senior management, 21 for managers, 13 and 11 phone cards.
- [x] Simulation: all 19 scenes stay, 13 added, about 3:50, limit 4:00. Every scene repaired by the last helper and played whole at laptop size: 224-227 s, nothing cut, no errors; also with a slow
  processor, reduced motion, a shared copy, no photos, and all the keys. The way from the six looks into chapter 2 is new (one movement instead of the portal flashing up in between).
- [x] One whole run of the joined version (226 s, 34 scenes, nothing cut, no errors, SAP Check shows its figures), then /preview/ at 09:53: main `b8c1498`, bundle `index-DFmEJLYE.js`. It shows the
  maintenance notice until the database is back. Production is untouched (`index-bREJIVlF.js`).
- [x] Final check of both releases on the joined source `8f347d5` (10:01 PKT): 24 suites, both releases, six walks, six people, all clean, every picture looked at. Nothing was pushed by it.

## When the PMO says the invoice is paid

1. `release-28-dec.md`, step 1 (restore and check), then step 2 (the finished preview work goes live).
2. `all-projects-database.md`: show the ten lines, the PMO approves, apply; **Sync now**; compare the totals with PS; look at it on /preview/; then the second release.
3. `node scripts/sim/columns.mjs` prints one query for the Simulation's columns; it must come back empty once the All Projects change is applied.
4. The PMO watches the Simulation and the tours on /preview/; only then `TOURS_ON` and `SIMULATION_ON` in `src/pauseFlags.js`.

**Done since then (28 Dec):** 1 (12:28 PKT, main `fb4f28b`); of 2: approved and applied (13:26), site and wording on /preview/ (12:50); 3: nothing is missing (14:06, 595 columns). Open: the
PMO looks at All Projects on /preview/, then the second release; 4. New the same day, at the PMO's request: **one extension for PS, E-PDD and the portal** (`tools/ps-sync/README.md`).

## To ask or tell the PMO then

- QIE Campus is the only running project with planned tasks, and its planned finish (about 22 Dec 2026) has passed. With a new planned finish the Simulation follows it and shows its tasks; without, the
  scene "Work breakdown" is left out.
- On the presenting laptop, once: F5 in the Simulation must ask before leaving; the voice; scene "SAP Check". None of this can be tested on this machine.
- The Timeline counts a project's tasks its own way (hover card 51% and 20 tasks, elsewhere 46% and 26 on the same invented project). The film lights only what agrees; the portal itself is unchanged.
