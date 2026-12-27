# Night of 27-28 Dec 2026: status

The PMO approved the whole plan on 27 Dec ("start building tonight … super visually stunning 10/10 … if you hit the 5 hour usage limit automatically check and
continue after every 30 mins"). Plans: `all-years-projects.md`, `tours-and-simulation-update.md`. Fictional data only; no Supabase until the invoice is paid;
nothing to production before the PMO says the portal is back.

## Where it stands (28 Dec, 01:35 PKT)
The 5-hour usage limit stopped every builder at 22:45 PKT; work went on at 01:12 PKT. All their unfinished work is saved on this branch.
A window lasts five hours (next reset about 06:00 PKT) and holds roughly 6 million tokens of helpers' work, so: few helpers at once, most important first.

- [x] Check kit (`scripts/check/`, see its README; safe builds with `scripts/check/build.sh`; films with `film.cjs`).
- [x] Release rehearsal: `docs/plans/release-28-dec.md` and `scripts/release/prod.sh` are complete (its last step, a second look at the merged source, belongs to the final check below).
- [x] All Projects, database change: written, tested on invented data (34 checks), `docs/plans/all-projects-database.md`. Not applied anywhere.
- [ ] All Projects, page: list, filters, SAP's own tables, Excel, project page are built. Picture of the years: **C, the river of light, was chosen** (A "glass years" and B "shelf of
  light" stay in the local branches `years-look-a`, `years-look-b`). Next: independent review, fixes, pictures and a short film to the PMO, /preview/.
- [ ] Simulation (19 scenes stay, 13 added, limit 4:00): the parts of `sim-work` (scenes 26-28, 30-33) and `sim-look` (camera, light, captions, opening, chapters, closing, start screens) are
  merged here. Missing: scenes 21-25 and 29, joining and polishing the look, full runs at 1366 and 1920, review.
- [ ] Tours: new files in `src/tour/` (computer tour, phone tour with drawn pictures, invitation), not wired in `App.jsx` yet; the old tour stays wired until then (`TourGuide.jsx`, `tourSteps.js` of
  the local branch `tours-work` are the new ones).
- [ ] Final check of the production build with everything merged.
