# Night of 27-28 Dec 2026: status

The PMO approved the whole plan on 27 Dec ("start building tonight … super visually stunning 10/10 … if you hit the 5 hour usage limit automatically check and
continue after every 30 mins"). Plans: `all-years-projects.md`, `tours-and-simulation-update.md`. Fictional data only; no Supabase until the invoice is paid;
nothing to production before the PMO says the portal is back.

## Where it stands (28 Dec, 08:20 PKT)
The 5-hour usage limit stopped every builder at 22:45 PKT; work went on at 01:12 PKT. All their unfinished work is saved on this branch.
A window lasts five hours (next reset about 06:00 PKT) and holds roughly 6 million tokens of helpers' work, so: few helpers at once, most important first.

- [x] Check kit (`scripts/check/`, see its README; safe builds with `scripts/check/build.sh`; films with `film.cjs`).
- [x] Release rehearsal: `docs/plans/release-28-dec.md` and `scripts/release/prod.sh` are complete (its last step, a second look at the merged source, belongs to the final check below).
- [x] All Projects, database change: written, tested on invented data (34 checks), `docs/plans/all-projects-database.md`. Not applied anywhere.
- [x] All Projects, page: finished, reviewed three times (look, figures, speed), repaired and checked once more; six looks, phone, tablets, Excel, print, offline. Seven pictures and a
  30-second film went to the PMO at 03:00. Live steps: end of `all-projects-database.md`. Still to do: /preview/ (together with the Simulation and the tours).
- [x] The new name Open Past Projects is in the texts of `ask`, `ai` and `send-welcome-email` (source only, deployed when All Projects goes live).
- [ ] Simulation (19 scenes stay, 13 added, limit 4:00): the parts of `sim-work` (scenes 26-28, 30-33) and `sim-look` (camera, light, captions, opening, chapters, closing, start screens) are
  merged here. Workflow `wf_e715b4de-f79` in the scratchpad's `wt/sim` (branch `sim-join`): all 32 scenes are written and played (about 3:45). First viewer: "not ready for the Chancellor yet; close". Last round: new spoken script (one person talking), camera and page changes,
  four great moments (budget, six looks, all years, gallery), then one run-through and the film: script `flows/sim-last.js`, brief `briefs/sim-last-round.md` in the scratchpad.
- [x] Tours: finished and repaired (`src/tour/`; 27-29 steps for senior management, 21 for managers; 13 and 11 phone cards), looked at once more by the lead in Monsoon and the light look, two
  details repaired (a resting mouse gives no hints; the card never crosses the light). Switched off, they stay out of the production build. Film and four pictures went to the PMO at 04:07.
- Saving: `save.sh` in the scratchpad commits everyone's unfinished work, joins it in `wt/merge` and pushes this branch. The main folder pulls it afterwards.
- [x] All Projects and the tours are joined with the Simulation's folder; the main folder is up to date. Suites of All Projects green on the joined source; release rehearsed on a copy of it
  (28 old theme files and pictures removed by itself), six walks through the production version: all clean, no tour and no Simulation button, the menu says Past Projects.
- [x] The second release (All Projects on the live portal, end of `all-projects-database.md`) rehearsed on a copy right after the first: both build and stage cleanly; in it the PMO and the Head PMO see
  All Projects, senior management only once the setting is open, a project manager never; the menu says Open Past Projects; computer and phone, no console errors.
- The Simulation's last helper has repaired every scene and played it whole at laptop size (107 pictures looked at by the lead: it reads like a film; left are one light that lies on an empty place in the
  Assign PM scene and the Gallery's pictures, both repaired). Large screen and worst cases played too; the lead has watched the whole film at true speed. Now: its last whole run, the 18 suites (pass), privacy scan, then the pictures and the film.
- The lead's own small change (branch `sim-lead`, worktree `wt/lead` in the scratchpad): after the six looks the six windows draw together into the arch of chapter 2; before, the portal came back for half
  a second in between. All 24 suites pass; to be filmed (`lead1.sh`), looked at and merged into `sim-join` when the helper has finished.
- [ ] When the Simulation is done: one whole run by the lead, all suites, pictures and film to the PMO, then /preview/.
- [ ] Final check of the production build with the finished Simulation merged: `finish.sh final` in the scratchpad (24 suites, both releases, six walks, six people; nothing is pushed).
- [ ] After the restore, besides the release steps: `node scripts/sim/columns.mjs` prints one query for the Simulation's columns; it must come back empty once the All Projects change is applied.
