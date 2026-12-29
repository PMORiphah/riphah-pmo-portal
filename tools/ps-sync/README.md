# PMO Sync: one Chrome extension for the PS Dashboard, E-PDD and the PMO Portal

Every 30 minutes, while Chrome is open, it reads the PS Dashboard (SAP figures) and E-PDD (project proposals) in the PMO's own sign-in and
sends both to the PMO Portal. Nobody has to press anything. It only opens pages: nothing is changed in PS or E-PDD, nothing is approved.

Why in Chrome: E-PDD lets people in only through Google and a "not a robot" check, and PS only from a person's own account. No server can sign in
there, and nobody should try to work around such a check. The PMO's Chrome is signed in anyway.

## Install (once)

1. Unzip the file into a folder that stays, for example `Documents`, not `Downloads`: Chrome loads PMO Sync from it at every start, and without the folder it is gone without a word.
   In Chrome open `chrome://extensions` and switch on **Developer mode** (top right).
2. Remove the old **Project Sync**, if it is there. Press **Load unpacked** and choose the unzipped folder.
3. Pin it: the puzzle piece beside the address bar, then the pin next to **PMO Sync**.
4. Be signed in to the PS Dashboard and to E-PDD (with the PMO's own account) in the same Chrome. Both are read at once; the settings page opens and shows it.
   There is nothing to link with the PMO Portal: its address is fixed and the key comes with the copy.

**Making a copy for somebody:** `node tools/ps-sync/pack.mjs <zip to write, outside this repository> "<name of the copy>"`. It puts a key of its own into the zip (`portal.json`) and
prints the key's digest, which goes into the portal's list (table `epdd_state`, row `intake_keys`). The zip is for that person only: whoever has it can send data to the portal.

After that: keep Chrome open, and sign in to PS and E-PDD again when they have signed you out (an orange **!** on the icon and a message say so).
Leave **Developer mode** on: without it Chrome switches the extension off at its next start, and nothing can tell you.
A newer version: unzip it and press **Load unpacked** again. It takes the old one's place and keeps the link, from whichever folder it comes (the `key` in the manifest
gives every version the same identity; it is a public key, its private half was never kept). Never take that `key` out or change it: Chrome would then drop the extension at every start.
Only the folder of version 1.1 ("Project Sync") must not be used again while 1.1 is still installed.

## How it works

| Part | What it does |
|---|---|
| `extension/engine.js` | The engine: when to read (alarm every 30 minutes, at the start of Chrome when overdue, right after a sign-in, once more 3 minutes after a fault), sends the pages, badge and messages |
| `extension/sites.js` | The addresses, the short list of pages it may open (GET only), and what is taken out before anything leaves the browser |
| `extension/portal.js` | On the PMO Portal's own pages: lets **Check now** on PMO Review start a reading; brings the portal's key by itself when this copy has none, or its key was withdrawn |
| `extension/popup.*`, `setup.*` | The window and the settings |
| `supabase/functions/ps-intake` | Takes the PS page (`page.ts` reads it), keeps each new report, lays it out for SAP Check and All Projects |
| `supabase/functions/epdd-intake` | Takes the two E-PDD lists and the pages it asks for, writes `epdd_pdds` and `epdd_files`, one row per reading in `epdd_sync_runs` |
| `supabase/functions/epdd-sync` | Every 5 minutes: fetches attachments, checks new PDDs, AI reading, tells the PMO. It no longer signs in to E-PDD |

- **The pages are read on the server**, so when PS or E-PDD changes its page, the reader is repaired there and nothing has to be installed again. A PS page that
  cannot be read is kept (`unread.html`); `ps-intake?action=reread&id=unread` tries the repaired reader on it (backend only).
- **Private things stay in the browser.** An E-PDD record carries the submitter's HR profile (national ID, birth date, family, address) and approval tokens. Only the fields of
  the PDD form named in `FORM` (`sites.js`) are sent and only those are kept (the same list in `epdd-sync/pdd.ts`); of the page of a PDD only what its approval table says;
  of a page other than the one asked for, nothing. From PS go neither scripts nor sign-in details. The printed PDD is built anew on arrival without anything that could run
  (`_shared/printable.ts`).
- **The key** only lets data in, and is never accepted in an address. No web page sees it. Two kinds count: the edge secret `PS_INTAKE_KEY`, and the keys of the copies, of which the
  portal knows only the digests (`epdd_state`, row `intake_keys`). When somebody who had a copy leaves, take its line out of that list: that copy ends, the others go on. A key can also be
  pasted in the settings, alone or as the link `…/ps-intake?key=…`.
- **Where a PDD stands is told by its own status, not by the list it is in.** The PMO's account of 29 Dec 2026 is an administrator's: Manage PMO Form shows it every PDD (105 that day, 17 of
  them drafts) and E-PDD Status is refused (403). Every PDD goes to the PMO Reviewer first, then to Project Manager, SU Head, Campus Director, Manager PMO, Head PMO; waiting for the PMO is
  "PMO Reviewer Approval Pending", or, where a list shows only what waits, everything in it. "In Progress" alone says nothing: then the portal goes by what it knew. Drafts are left out; a PDD
  that was decided long ago and comes into sight only now is history, not news. "Manager PMO Approved" is stored as "PMO Approved", the word the portal goes by (Deliverables tab, colours, the
  assistant). A list that is not shown is not an empty list. All of it is tried in `tests/lists.mjs`; before a change goes live also run `epdd-intake?action=check` on the real PDDs (see its head).
- **Every reading tells how it went** (`epdd_state`, rows `pmo_sync` and `epdd_lists`: states, counts per status, page names; nothing of a PDD), so a fault can be found, and often repaired,
  without looking at the PMO's computer. When E-PDD moves its lists, their new addresses go into the row `epdd_lists_at` (`{"manage": "/…", "status": "/…"}`); the extension takes only plain
  page names that do not sound like doing something.
- **Nothing is guessed.** A report that is not complete, half a list, or the lists of another E-PDD account are refused as a whole, with the reason in the window.
- **PS keeps its report for a while** ("Cached · Clear"). When that copy may be over two hours old the extension presses PS's own Clear link, as a person would, at most once in
  two hours for all Chromes together (`ps-intake` remembers when). This can be switched off in the settings.
- The minutes (30, and 120 for PS's copy) come from `ps-intake` (`EVERY`, `FRESH`), so they can be changed without a new installation.

## Test

`NODE_PATH=/opt/node22/lib/node_modules DENO=<deno 2> node tools/ps-sync/tests/run.cjs` (about a minute; `SLOW=1` adds a PS page that takes 45 seconds, `SHOTS=<folder>` pictures)
loads the real extension in Chromium against invented PS, E-PDD and portal sites, with the real functions running in Deno. Everything in it is made up.
`tests/lists.mjs` (ten seconds, no browser) sends invented lists to the real `epdd-intake` and `epdd-sync`: who waits, what is announced, what is refused. `tests/leaves.ts` (a second, Deno) checks what leaves the browser against what the portal reads; `tests/printable.cjs` tries 51 ways to hide something that runs in a
printed PDD. The database side: `scripts/sap/*.test.mjs`. The portal's pages: `node scripts/check/sync.cjs`.

## For the next version of the extension (found by a reviewer on 29 Dec 2026; none of it stops 2.1)

- `isSignIn()` takes any page with a password field for the sign-in page (`engine.js`, lines 68 and 109): a page with a logout link is not one.
- The portal does not answer just after a sign-in: the window says "Sign in" although the person is signed in. When only sending fails, set the site from `signin` to `new`.
- First installation while the portal is away: "One moment…" stays. Test `pmo.state === "error"` before `new` (`popup.js` 52/53, `setup.js` guide).
- Neither list shown: the advice "sign in" is a dead end for somebody who is signed in; say whom to tell. Key withdrawn: say "open the PMO Portal and be signed in there" first.
- A moved list can only be named by one plain word path (`LIST_PAGE`): allow two or three parts, and test whole words of doing (`approve`, not `approved`).
- An attachment on which the portal breaks each time is tried for ever and ends the round: note it as failed and go on.
