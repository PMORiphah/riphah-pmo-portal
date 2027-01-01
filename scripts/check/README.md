# Check kit: the built portal on invented data

Opens a build in Chromium with a made-up sign-in and a made-up database inside the page. Nothing reaches the network. All data is fictional.

    scripts/check/build.sh /tmp/preview            (or: … /tmp/prod production; never touches the root index.html)
    node scripts/check/shots.cjs /tmp/preview /riphah-pmo-portal/preview/ original-dark /tmp/shots dash pages project windows phone --role=guest

- Looks: `original-dark original-light signal meridian nero hashiya`. Roles: `pmo guest project_manager HEAD`. Also `--width=`, `--project=<code>` (IT.263010-09 has a PCR, RU.261040-09 has PRs) and `--grant=sap_projects,settings.inventory_profit_centres` (tables this role may read as well).
- It prints console and page errors, outside addresses, requests or columns the sample data cannot answer, the phone's scroll width and the writes. Exit code 1 = something to look at.
- Own script: `const K = require("./kit.cjs"); const page = await K.open({ dir, base, look, role, phone, edit: (s) => { s.tables.… } }); await K.nav(page, "past"); await K.report(page); await K.close();`
- In the page: `__writes` (what was saved), `__store` (the data now; call `__refresh()` after changing it), `__unanswered`, `__calls`.
- `data.mjs` makes the data, always the same (`node scripts/check/data.mjs out.json`). The SAP tables have the columns of `supabase/migrations/20261228_sap_all_projects.sql`. A guest sees them only with `grant: ["sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns"]`, a project manager never.
- The project the Simulation follows is RU.271030-02 (a long name, 26 work breakdown rows, 7 deliverables with one revised, a PCR, papers, payments, photos, a status update). Its figures, the update, the daily briefing and the headlines agree: change one, change all.
- Not covered: the database's own access rules, edge functions, Google fonts (fallback fonts show), real photos and videos, the AI's answers, the Simulation tab.

## What the assistant sends to the AI

`node scripts/check/ai-prompts.cjs` runs the real `ai` function on the invented data, with contact details planted in every kind of record, and looks at each text meant for the AI:
no e-mail address, phone number or identity number may be in it, amounts and dates must stay (about 10 s). Run it after every change to `supabase/functions/ai`; `scrub.test.mjs` holds the spellings.

## The AI readers and the daily check

    export PGLITE=<folder of @electric-sql/pglite>
    deno run -A --no-lock --node-modules-dir=none scripts/check/readers.ts [1/3 | part of a test's name]
    deno run -A --no-lock --node-modules-dir=none scripts/check/daily.ts
    deno run -A --no-lock --node-modules-dir=none scripts/check/quotes.ts
    deno run -A --no-lock --node-modules-dir=none scripts/check/quotes-random.ts

The real server functions with invented papers, on a small copy of the portal's tables (`tables.sql`, PGlite) and with stand-ins for Claude, Google and the file store (`ai-kit.ts`; about 15 s).
`readers.ts`: only Claude Opus 5.6 is asked, what is said when it is unavailable, Gemini only when a person asks for it, limits, privacy, no reading lost. `daily.ts`: what is waiting, the order, one file at fault,
steps that break off, confirmed papers, who may start it. Run both after a change to one of the functions or to `20270101_daily_check.sql`; a new table that it reads goes into `tables.sql`.
`quotes.ts` (a second) and `quotes-random.ts [papers] [seed]` (4,000 in 3 seconds): what PMO Review says about a PDD's quotations beside its cost table must be true on the papers. Run both after a change to `epdd-sync/quotes.ts`, and raise `RULES` there: the readings are then compared again without asking Claude.

## Badges and pages that keep themselves up to date

`node scripts/check/quiet.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ [--before=<older build>]` lets an hour pass in a minute and adds up what the portal asks
for by itself; then a new message, a deleted one, a hidden tab and no answer (about 100 s). `sync.cjs` does the same for PMO Review, SAP Check and All Projects.

## The tours

`node scripts/check/tour.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ original-dark <outDir> [--role=project_manager] [--width=1366 --height=768] [--only=budget,duel] [--invite] [--calm]`
walks the computer's tour step by step: one picture each, where light and card stand, anything left open, and the length in words.

## The Welcome email's pictures

`node scripts/check/mail-pics.cjs <builtProductionDir> [outDir]` takes the seven pictures of `public/email/` with their pointers (about 30 s): the public sign-in page as it is live, and the first
screen of the invented project manager. Then put the commit that holds them into `IMG_BASE` of `send-welcome-email/index.ts`.

## The Simulation

`node scripts/check/sim.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ <outDir> [--scenes=1,4,12] [--every=2] [--width=1440] [--height=900]`
opens the PMO's launcher on invented data, starts the Simulation tab, waits for the silent rehearsal (about 22 s), plays the
named scenes (all of them without `--scenes`, about four minutes: run it in the background) and writes `launcher.png`, `begin.png`,
`NN-k.jpg`, `captions.txt` and contact sheets `sheet-N.jpg`. Preview and production builds both have it.
`photos.cjs` draws the stand-in site photos once per machine; none is a real place.
`node scripts/check/looks.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ [out dir] [--only=signal,nero]` makes the six tall pictures of scene 22 again
(`public/themes/looks/tall/`): run it after a look's budget picture has changed. No words or figures are in them, as those of the kit are invented.

`node scripts/check/film.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ <out.mp4> [--scenes=1,4] [--slow=6] [--fps=30]` films it: the page's own time runs `slow` times slower
while its frames are taken, so the film is smooth even on a slow machine (a scene of 8 s takes 8 × slow seconds; 12 gives about 30 different pictures a second here).
Look at movement frame by frame with `ffmpeg -i out.mp4 -ss 3 -t 1.5 -vf "fps=12,scale=640:-1,tile=4x5" -frames:v 1 frames.jpg`. Captions only, no sound.

Any portal page can be filmed the same way, with a visible pointer: `const F = require("./film.cjs"); await F.show({ dir, base, look, out, slow: 8 }, async (a) => { await a.nav("past"); await a.hold(1500); await a.click('[data-tab="wbs"]'); await a.wheel(400); });`
(`a.move`, `a.click`, `a.wheel`, `a.type`, `a.hold`, `a.nav`; times are the film's own milliseconds).
