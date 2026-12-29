# Capital Projects Portal — public portfolio demo

Agreed with the PMO portal's builder (Abdullah Azhar) on 2 Nov 2026. Permission to reuse the portal's code
for this demo was confirmed by the builder.

## Rules
- Lives only on the `portfolio-demo` branch; never merged. Production, `preview/`, `main` and the
  real Supabase project are not touched or read.
- No organisation name: it opens as "Your Organisation" and the visitor types their own.
- Fictional data only (`data/gen.mjs`, seeded). Never add real names, projects, figures or files.
- The build fails if the privacy scan finds anything from the real deployment (`scan/scan.mjs`).

## Output
One self-contained file, `dist/index.html`, uploaded by the builder to Vercel as
`capital-projects-portal-demo` (address `capital-projects-portal-demo.vercel.app`).

## Protection (agreed: layers 1, 2, 3, 5, 6)
1. Front end only: no database design, access rules, server functions, AI logic or readers.
2. Domain lock to the Vercel address (local test runs allowed).
3. Minified, no source maps, no comments.
5. Watermark: "© 2026 Abdullah Azhar" with the Upwork link (footer, tour end, CTA, exports, lock message).
6. Copyright notice and terms on the entry screen and in the file.
(4. Obfuscation: not used.)

## Content and behaviour
- 48 CAPEX and 3 investment projects of this year, 18 past projects (15 still open), 486 finance-system projects
  of ten years, 8 sites, 184 purchase lines, 32 documents, 20 site photos. The demo's day is
  always Thursday 15 October 2026.
- US dollars by default; euros, British pounds, UAE dirhams, Saudi riyals and rupees at fixed, round demo rates.
- Every page of today's portal in three roles (PMO admin / Project manager / Senior management). Changes are
  saved in the visitor's browser, with the same rules, checks and activity log as the real database; "Reset the
  demo" takes them back. What a server would do (e-mail, push, reading a file with AI) says so in one line:
  "In your own portal …".
- Six looks (Original dark and light, Monsoon, Aqua, Prestige, Imperial), each with its own living picture of the
  budget.
- Assistant, search, briefing, drafts and Enhance: worked out in the page from the demo's data; no language model. The
  assistant also gives reasons ("why is the SPI below 1?"), goes on with a talk, compares sites and managers, writes
  drafts, and says openly what it does not know.
- Guided tour: highlights (12 steps, about 3 minutes) and full (42 steps, 10 chapters, about 9 minutes) through
  the real pages; 12 swipe cards on a phone. Voice is off at the start.
- "Make it yours": name, logo (or a drawn mark), colours, currency, words, look; a link can carry all of it.
- A visitor's own project list (Excel, CSV or OpenDocument; up to 1,500 projects) can take the place of the sample's
  projects; the whole portal then works on it, and one click brings the sample back.
- Five sample presentations; a monthly report that is printed or saved as PDF.
- Left out on purpose: the real sign-in, the PMO's Simulation (the tour does its job), every real connection.
- Analytics: PostHog Cloud (EU), IP discarded, only our anonymous events; privacy line on the start screen.

## How it is made
The portal's own files in `src/` are used as they are and never edited. While bundling, `brand.mjs` and
`rules/*.mjs` rewrite single places (`[name, pattern, replacement]`; the build lists every rule that no longer
matches). `src/demoBackend.js` answers every request of the portal in the page, from `data/seed.json`
(`data/gen.mjs`, seeded). `build.mjs` puts everything into one file and runs the privacy scan.
**To bring the demo up to the portal again:** merge the portal's `main` into this branch, build, repair the rules
that the build names, add data for new tables in `data/world/`, run the tests.

## Stages
1. First version: 2-3 Nov 2026 (foundation, backend, start screen, tour, "Make it yours", analytics, tests).
2. Brought up to the portal of 29 Dec 2026: 28-29 Dec 2026 (new start screen, six looks, all new pages, data
   for them, assistant, tour, site photos, own project list, link picture `cover.jpg`).

## Build and test
    cd portfolio-demo/data && node gen.mjs && node assets.mjs && node gen.mjs     # the invented data and files (only after a change)
    node portfolio-demo/build.mjs            # → portfolio-demo/dist/ (index.html, vercel.json, cover.jpg; the scan runs by itself)
    DEMO_POSTHOG_KEY=phc_… node portfolio-demo/build.mjs   # with statistics: the file that goes online
    node portfolio-demo/tests/run.mjs        # every test + request log (--quick without the four long ones)
    node portfolio-demo/tests/looks.mjs      # the pictures of the six looks and cover.jpg (then build again)
    node portfolio-demo/tests/screens.mjs    # portfolio pictures → screenshots/ (PNG; saved here as JPG, quality 94)
Denylist fingerprints: `node portfolio-demo/scan/make-denylist.mjs <private list outside the repo>`.
