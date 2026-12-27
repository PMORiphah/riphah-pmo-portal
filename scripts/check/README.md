# Check kit: the built portal on invented data

Opens a build in Chromium with a made-up sign-in and a made-up database inside the page. Nothing reaches the network. All data is fictional.

    scripts/check/build.sh /tmp/preview            (or: … /tmp/prod production; never touches the root index.html)
    node scripts/check/shots.cjs /tmp/preview /riphah-pmo-portal/preview/ original-dark /tmp/shots dash pages project windows phone --role=guest

- Looks: `original-dark original-light signal meridian nero hashiya`. Roles: `pmo guest project_manager HEAD`. Also `--width=`, `--project=<code>` (IT.263010-09 has a PCR, RU.261040-09 has PRs) and `--grant=sap_projects,settings.inventory_profit_centres` (tables this role may read as well).
- It prints console and page errors, outside addresses, requests or columns the sample data cannot answer, the phone's scroll width and the writes. Exit code 1 = something to look at.
- Own script: `const K = require("./kit.cjs"); const page = await K.open({ dir, base, look, role, phone, edit: (s) => { s.tables.… } }); await K.nav(page, "past"); await K.report(page); await K.close();`
- In the page: `__writes` (what was saved), `__store` (the data now; call `__refresh()` after changing it), `__unanswered`, `__calls`.
- `data.mjs` makes the data, always the same (`node scripts/check/data.mjs out.json`). The newer SAP columns and `sap_breakdowns` are a proposal, not the real table yet.
- Not covered: the database's own access rules, edge functions, Google fonts (fallback fonts show), real photos and videos, the AI's answers, the Simulation tab.

## The Simulation

`node scripts/check/sim.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ <outDir> [--scenes=1,4,12] [--every=2] [--width=1440] [--height=900]`
opens the PMO's launcher on invented data, starts the Simulation tab, waits for the silent rehearsal (about 22 s), plays the
named scenes (all of them without `--scenes`, about four minutes: run it in the background) and writes `launcher.png`, `begin.png`,
`NN-k.jpg`, `captions.txt` and contact sheets `sheet-N.jpg`. It needs a **preview** build (the Simulation is off elsewhere).
`photos.cjs` draws the stand-in site photos once per machine; none is a real place.
