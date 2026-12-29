# Test report

Last full run: 29 Dec 2026, on the finished page (13.4 MB, about 5.6 MB compressed), with the suites of `node portfolio-demo/tests/run.mjs`.
They ran in groups, the visitors' lists in three groups side by side. After the first two groups one thing was added to the page (the words
"Setting up …" while a visitor's own version is being applied); the suites it touches, entry, mine and ways, ran again after it.

## Privacy scan (runs inside every build; any match deletes the output and fails the build)

```
privacy scan: 12 patterns, e-mail domains, 1304 name/figure fingerprints, 25 unit-code fingerprints
  dist/index.html: 13.38 MB, 0 matches
  joined.html: 13.38 MB, 0 matches
PASS: nothing from the real deployment found
```

What it checks:
- **12 patterns:** the organisation's name, the real backend's address and keys, the real site and e-mail domain, the real
  presentations site, the real sign-in's captcha, cloud storage, AI keys, real site and project codes, the name of the real proposal
  system, the real portal's own picture files.
- **E-mail addresses:** any address outside the reserved example domains.
- **1,304 fingerprints** (SHA-256, one-way) of real names, places, project titles, codes and figures. They come from a private list
  that is kept outside the repository.
- **25 real unit codes**, compared in their exact spelling.
- **Pictures and files:** every embedded picture must be one the demo made; the text inside every PDF, Word file and spreadsheet
  is scanned too.
- The compressed page is unpacked again and scanned a second time ("joined").

## Suites

```
── lock: domain lock … OK (8 pass, 0 fail)
── assistant: assistant, in Node … OK (12538 pass, 0 fail)
── entry: start screen … OK (86 pass, 0 fail)
── roles: every page in the three roles … OK (40 pages, 0 with problems)
── phone: phone … OK (119 pass, 0 fail)
── writes: changes and reset … OK (32 pass, 0 fail)
── extras: extras … OK (12 pass, 0 fail)
── present: presentations … OK (38 pass, 0 fail)
── mine: make it yours … OK (27 pass, 0 fail)
── ways: Back button, two tabs, keyboard, other clocks … OK (45 pass, 0 fail)
── today: every action … OK (204 pass, 0 fail)
── import: a visitor's own list … OK (1507 pass, 0 fail)
── totals: figures in four currencies … OK (107 pass, 0 fail)
── tour: highlights, from the PMO … OK (115 pass, 0 fail)
── tour: highlights, from management … OK (115 pass, 0 fail)
── tour: full tour, from a manager … OK (385 pass, 0 fail)
── tour-ways: ways through the tour … OK (23 pass, 0 fail)
── tour-phone: tour on a phone … OK (54 pass, 0 fail)
── analytics: statistics … OK (24 pass, 0 fail)
```

| Suite | What it proves |
|---|---|
| lock | Opens only at its own Vercel address (its preview addresses, a file on one's own computer); elsewhere, or inside another site's page, only the notice |
| assistant | About 170 questions of the three roles, follow-ups, typing mistakes, rude and foreign questions, and every action (brief, catch-up, drafts, search, briefing, Enhance); the expected figures are worked out from the data, in US dollars, pounds and rupees. The same for twelve lists of visitors' own, about 240 questions each |
| entry | The start screen in five sizes, roles, looks, a slow line, no WebGL; links in a client's name; the demo bar; reset; "Make it yours"; signing out |
| roles | Every page each role can open, without an error or a request to the outside |
| phone | 390 × 844 with touch: every page of every role and every tab of a project, no sideways scrolling, no errors |
| writes | Changes, the Activity Log, who may change what, saving across reloads, uploads, reset |
| extras | The welcome e-mail, opening a document, an Excel download, the assistant, each look's own picture of the budget |
| present | The five presentations: every slide, keys, overview, link, PDF, phone |
| mine | A visitor's own name, logo, colours, currency and words on every page |
| ways | Back button, reloading, two tabs with two people, the keyboard alone, blocked site data, high contrast, no movement, other time zones |
| today | Every action of the portal in the three roles: the screen, the data behind it, the line in the Activity Log, still there after a reload, gone after the reset |
| import | A visitor's own project list: thirty-five lists of different trades, spellings and languages, brought in through the window (two of them are refused with a clear sentence; three more are read by `tests/lists.mjs`, without a browser); afterwards the whole portal speaks of that list only, and what the list does not say is a dash, never 0 |
| totals | Every headline figure worked out a second time from the data and compared on every page, in USD, EUR, GBP and PKR; the September report by walking the Activity Log back |
| tour (×3) | The highlights from the PMO and from senior management, the full tour from a project manager: at every step the thing is lit, the card is whole and covers nothing |
| tour-ways | Leaving early, carrying on, chapters, keys, pause, voice off |
| tour-phone | The cards of the phone tour, whole and on the screen |
| analytics | Which events are counted, that they are anonymous, and that they go to PostHog's EU address only (answered by the test) |

Two more, run by hand: `tests/widths.mjs` (every page at many window widths: nothing cut, nothing outside) and
`tests/words.mjs` (every word on every page: no short form an outsider would not understand).

## Addresses the page asked for during all tests

```
    326  localhost
     37  blob:
     16  eu.i.posthog.com
      8  capital-projects-portal-demo.vercel.app
      8  resources
      6  mhjfbmdgcfjbbpaeojofohoefgiehjai
      5  www.upwork.com
      1  capital-projects-portal-demo-git-main-someone.vercel.app
      1  copy-of-the-demo.example
      1  capital-projects-portal-demo.vercel.app.attacker.example
      1  host.example
```

- `localhost` is the demo itself. `eu.i.posthog.com` comes from the statistics test only, `www.upwork.com` from the button that opens
  the Upwork profile.
- `resources` and the long id are Chrome's own PDF viewer.
- The other addresses are made up by the lock and statistics tests and answered by them; nothing was fetched from there.

## Not tested

- Real phones, Safari and Firefox (all tests ran in Chromium, phones were emulated).
- The voice of the tour, a real graphics chip, paper from a real printer.
- The live address after the upload.
