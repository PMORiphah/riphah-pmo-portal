# Night of 27-28 Dec 2026: status

The PMO approved the whole plan on 27 Dec ("start building tonight … super visually stunning 10/10 … if you hit the 5 hour usage limit automatically check and
continue after every 30 mins"). Plans: `all-years-projects.md`, `tours-and-simulation-update.md`. Fictional data only; no Supabase until the invoice is paid;
nothing to production before the PMO says the portal is back.

## Where it stands (28 Dec, 03:20 PKT)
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
- [ ] Tours: new files in `src/tour/` (computer tour, phone tour with drawn pictures, invitation), both built and wired in `App.jsx` on the local branch `tours-join` (28 steps for senior
  management, 21 for managers; 13 and 11 phone cards). Workflow `wf_f5afb3c0-d34` in `wt/tours`: both viewers are done (computer tour about 8 of 10, phone tour 9 of 10); one helper is repairing what they found.
- Saving: `save.sh` in the scratchpad commits everyone's unfinished work, joins it in `wt/merge` and pushes this branch. The main folder pulls it afterwards.
- [ ] When both workflows are done: join, run `tourdrop.py` (scratchpad; leaves the switched-off tours out of the production build), let `prod.sh` also remove old `assets/*.webp`, all suites, one
  whole Simulation run and one walk per tour on the quiet machine, pictures and films to the PMO, /preview/.
- [ ] Final check of the production build with everything merged.
