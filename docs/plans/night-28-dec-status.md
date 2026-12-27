# Night of 27-28 Dec 2026: status

The PMO approved the whole plan on 27 Dec ("start building tonight … super visually stunning 10/10 … if you hit the 5 hour usage limit automatically check and
continue after every 30 mins"). Plans: `all-years-projects.md`, `tours-and-simulation-update.md`. Fictional data only; no Supabase until the invoice is paid;
nothing to production before the PMO says the portal is back.

## Running / done
- [x] Check kit (`scripts/check/`, see its README; safe builds with `scripts/check/build.sh`).
- [ ] Release rehearsal: workflow `wf_d93681c2-4cc` (script `night-foundation-wf_eaced9a9-f4a.js`) → `docs/plans/release-28-dec.md`, `scripts/release/prod.sh`.
- [x] All Projects base: `src/AllProjects.jsx`, `src/allProjects/` (flags, data, load), menu, name "Open Past Projects" (`ALL_PROJECTS_ON` = preview only).
- [ ] All Projects: workflow `wf_a71d6fa8-ced` (script `all-projects-build-wf_a71d6fa8-ced.js`): three pictures of the years (copies `wt/look-a|b|c` in the scratchpad), list, project page, database change, jury. Next: choose the picture, merge, review in all looks, pictures to the PMO.
- [ ] Simulation: 19 scenes stay, 13 added, new opening and closing.
- [ ] Tours: every step stays, new ones added, phone tour.
- [ ] Final check of the production build with everything merged.
