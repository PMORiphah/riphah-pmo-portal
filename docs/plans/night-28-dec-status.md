# Night of 27-28 Dec 2026: status

The PMO approved the whole plan on 27 Dec ("start building tonight … super visually stunning 10/10 … if you hit the 5 hour usage limit automatically check and
continue after every 30 mins"). Plans: `all-years-projects.md`, `tours-and-simulation-update.md`. Fictional data only; no Supabase until the invoice is paid;
nothing to production before the PMO says the portal is back.

## Running / done
- [x] Check kit (`scripts/check/`, see its README; safe builds with `scripts/check/build.sh`).
- [ ] Release rehearsal: workflow `wf_d93681c2-4cc` (script `night-foundation-wf_eaced9a9-f4a.js`) → `docs/plans/release-28-dec.md`, `scripts/release/prod.sh`.
- [x] All Projects base: `src/AllProjects.jsx`, `src/allProjects/` (flags, data, load), menu, name "Open Past Projects" (`ALL_PROJECTS_ON` = preview only).
- [ ] All Projects: workflow `wf_a71d6fa8-ced` (script `all-projects-build-wf_a71d6fa8-ced.js`): three pictures of the years (copies `wt/look-a|b|c` in the scratchpad), list, project page, database change, jury. Next: choose the picture, merge, review in all looks, pictures to the PMO.
- [ ] Simulation (19 scenes stay, 13 added, limit 4:00). Mechanism done: local branches in the scratchpad, not pushed: `wt/sim` (branch `sim-work`, commit `b33e6e4`: new
  scenes as packs in `src/sim/packs/`, harness `scripts/check/sim.cjs`) and `wt/look` (branch `sim-look`, from the same commit). Running:
  - new scenes: workflow `wf_25376896-c1d` (script `simulation-new-scenes-wf_25376896-c1d.js`), works in `wt/sim`; scene 29 (All Projects) is left for after that page is merged.
  - film look (camera, light, captions, opening, closing, start screens): workflow `wf_d970cc1b-f91` (script `simulation-look-wf_d970cc1b-f91.js`), works in `wt/look`.
  Next: commit each, merge `sim-look` into `sim-work`, scene 29, full runs at 1366 and 1920, two independent viewers, fixes, merge into the branch, /preview/.
  Briefs: scratchpad `briefs/{taste,sim,sim-look}.md`.
- [ ] Tours: every step stays, new ones added, phone tour. Workflow `wf_c4b333b2-38b` (script `tours-build-wf_c4b333b2-38b.js`), works in the scratchpad's `wt/tours` (local branch
  `tours-work` from `b33e6e4`, not pushed). Brief: `briefs/tours.md`. Next: look at it, commit, merge into `sim-work`, then into the branch, /preview/.
- [ ] Final check of the production build with everything merged.

## Saving and showing
- The main folder is being edited by the All Projects builders, so commits and pushes of the night go through the scratchpad copy `wt/merge` (detached; `git push origin HEAD:claude/pmo-portal-access-3rgtwa`).
  Work in progress is merged there from `sim-work` as it is finished. The main folder pulls the branch once its builders are done.
- `scripts/check/film.cjs` films the Simulation and any page smoothly, for the PMO to watch before the database is back.
