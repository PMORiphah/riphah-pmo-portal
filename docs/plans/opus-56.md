# Claude Opus 5.6 everywhere, Gemini only on a button, the daily check at 8:00 (1 Jan 2027)

The PMO: "in the future for all readings Claude Opus 5.6 should be used and Google Gemini should never be used; if Claude is unreachable then it should say Claude unavailable and give option to use Gemini,
everywhere in the portal … and also daily at 8am Claude Opus 5.6 should check the entire portal by itself, if there is anything new it should read it". Approved for production as soon as it has passed its tests.

| Function | Reads or writes | Before | Now |
|---|---|---|---|
| `ai` | assistant, briefing, project brief, catch me up, search, drafts | Opus 5.6, then Gemini | Opus 5.6 |
| `ask` | the plan behind the assistant's counted answers | Gemini, Groq | Opus 5.6 |
| `epdd-sync` | first reading of a PDD, every 5 minutes | Gemini | Opus 5.6 |
| `pcr-extract`, `deliverables-extract`, `pr-cs-extract` | PCR tab, charter list, comparative statements and release e-mails | Gemini | Opus 5.6 |
| `enhance-text` | the Enhance button | Gemini | Opus 5.6 |
| `daily-check` (new) | whatever nobody, or only Gemini, has read | nobody | Opus 5.6 |

## How it works
- `_shared/claude.ts` asks Claude and nobody else. Without an answer the function says why, and the page shows "Claude is unavailable right now", the reason, "Try again" and "Use Gemini" (`src/ai/ClaudeAway.jsx`).
  `gemini: true` is only ever sent by that button, for that one request (`_shared/google.ts`); a daily check that was started with it is sent on with Claude. Each reading keeps the name of the model that gave it. Groq is no longer asked by anything.
- **Limits a day** (Pakistan's day): readers 20 USD (`AI_READ_DAY_CAP_USD`), Enhance and the plans 10 (`AI_HELP_DAY_CAP_USD`), the assistant 20 (`AI_UI_DAY_CAP_USD`). Work by the timetable stops 3 USD earlier, so that people can still ask.
  Every call is one `ai_usage` row (`read:…`, `help:…`, `ui:…`); the error of a failed one begins with its code (credit, limit, key, busy, down, slow, file, paper, store, answer, cancelled).
- **The daily check:** `papers_waiting()` in the database says what is waiting: documents, site photos, PDD attachments, a second reading of each PDD (again when it was handed in anew), PCRs, purchase papers, charters,
  briefs of projects on which something happened, follow-ups of open past projects, risks, plain names of inventory lines. `ai_check_tick()` starts the day's run (one row of `ai_checks`) and sends it on; `daily-check` works it off in
  steps of at most 140 seconds and ends with today's briefing. AI Studio shows it, with "Check now" (`src/ai/DailyCheck.jsx`).
- **What was confirmed stays.** Claude reads that paper beside it, and what differs becomes a suggestion in AI Studio, "Paper checks". What Claude does not find on the paper is no difference. Nothing changes a project. A charter's list on which somebody has worked, and a release date
  that the PMO typed, stay as well.
- **A step has about two seconds of computing time** (Supabase's limit; waiting does not count). That is why a file is packed with `Buffer` (19 MB: 15 ms; a loop with `btoa` took 600 and a step was stopped on the first
  evening). A step that is stopped leaves its papers named in `doing`; the next one reads them one by one, and `ai_check_tick()` sends the run on within ten minutes.
- **Every value that a paper may lack needs a place in the form** (`nullable`, or not in `required`): an answer that fits nowhere is held back by the API ("schema_enforcement_failed") and paid for. Such an answer is asked for once
  more in words and put into shape by code (`fit()`; the first one is noted as `read:form`, with the end of what it had written). `fit()` takes "Rs. 370,000/-" and "1.5 million" for what they mean and refuses another shape: nothing is
  saved then, and `ai_usage.error` says where it could not be read.
- **The form's order counts too.** An answer that leaves it is held back just the same. Of the first 70 PDD answers 23 were, because "risks" alone had a fourth field (what is missing): judgements of the same kind have the same fields,
  and an extra one stands by itself.
- A paper has two tries a day and six in all; one that is locked or damaged has one, and is listed with its reason. That Claude was unavailable is no try.
- **Not repeated every day:** December's checks of inventory prices, budgets and the portal's data, and the drafts of lessons (`ai-jobs`, started by hand).
- E-mail addresses, phone and identity numbers are taken out of every text (`scrub()`), also on Gemini's way. A scanned page or a PDF goes as it is.

## Going live
1. Note each function's present stub and `verify_jwt` (`get_edge_function`): the way back. Push the commit.
2. Migration `20270101_daily_check.sql`; then `select what, count(*) from papers_waiting() group by 1` and `get_advisors`.
3. Stubs with the commit: `ai`, `ask`, `epdd-sync`, `pcr-extract`, `deliverables-extract`, `pr-cs-extract`, `enhance-text`, `ai-jobs`, `daily-check` (`verify_jwt` true).
4. First run by hand: `insert into ai_checks (by_hand) values (true)`, `select ai_check_go_on()`. Look at the readings and at `ai_usage`. Should it stand still (`stopped` is filled): `select ai_check_start(false), ai_check_go_on()`.
   **To stop it:** `update ai_checks set finished_at = now(), doing = '[]', busy_until = null where finished_at is null` (what is being read at that moment is still saved).
5. The timetable: `select cron.schedule('daily-check', '*/10 3-17 * * *', 'select public.ai_check_tick()')` (8:00 to 22:50 in Pakistan).
6. The portal release with the buttons, the names of the models and the card in AI Studio. Nothing breaks before it: the older pages show the reason as a plain error.

**Way back:** `select cron.unschedule('daily-check')`; the line that stops a run (step 4); the stubs noted in step 1; `scripts/release/prod.sh back <commit>`. The tables and readings can stay. `epdd-sync` can stay as it is too: the older one
knows none of the new readings and would have Gemini read all PDDs again. If it must go back, first `update epdd_state set value = 'off' where key = 'ai_enabled'`.

## Live since 1 January 2027 (functions 17:50, repaired until 18:43; the timetable 18:44, cron job 8; the pages the same evening)
- **Stubs before it**, for the way back: `ai` `cf0e2d0c`, `ask` `889d7841`, `epdd-sync` `08d9e14e`, `pcr-extract` and `deliverables-extract` `1724fea6`, `pr-cs-extract` `60234a47`, `enhance-text` `8b5d2bb1`, `ai-jobs` `91f7d8a`.
- **The first run** (by hand, 17:56 to 18:15): 178 papers and texts, 176 read, USD 9.52. Before it 121 things had been read by no AI or only by Gemini. What is left cannot be read: one PDF of 88 MB, two protected Word PDDs and the E-PDD copy
  of one of them, and the videos.
- **The first readings of PDDs by Claude** (`epdd-sync`, three every five minutes, about USD 0.08 each) started the same evening with 93 PDDs and go on by themselves until they are done; the day's limit may carry the rest to the next day.
- Two charters that Gemini had found too long have a deliverables draft now; the PMO confirms it on the tab.
- **Repaired at 20:35** (all nine functions from `15068662`, `epdd-sync` then once more from `d58b63c8`; way back: `725dffee`, `daily-check` `23084a50`, `epdd-sync` `c91a3b82`): what an independent check of the day's change had found. PDD answers that were held back or could not be
  read; the total when two vendors are chosen, or one firm made two offers; "Paper checks" match lines by name and amount, never by their place; the assistant asks which figure is meant instead of taking 0; an amount that a charter gives
  in full is not multiplied again. No figure of the portal was touched by any of it. Two readings of PDDs lacked a part
  (PDD-2027-49 the specifications, PDD-2027-65 its five quotations) and are read again, and so are
  PDD-2027-22, -40, -53 and -111: an offer that gives prices without a total was added up by code and called a mismatch; now it counts that every cost line has its quoted price.
- **All PDDs are read by Claude** since 1:00 on 2 January: 97 readings, about USD 0.073 and 13 seconds each.

## Quotations beside the cost table (2 January 2027)
- **Why:** until then the code compared by words and amounts which cost line a quoted item might be (written in October for Gemini's readings). On some PDDs its remarks were wrong: a paper for a part of the cost "matched" the whole, two building
  estimates were mixed up, the alternatives of a price list were added up. Claude's readings were right.
- **Now** (`epdd-sync/quotes.ts`, words in `say.ts`) Claude says for every quoted item which cost line it is (`cost_lines`), which cost lines are charges such as tax or contingency (`charge_lines`), what each paper is (`kind`) and for which lines
  a paper as a whole is (`total_is_for`). The code only calculates, and says what stands on the papers: the item, its number and price, and those of the cost table. Up to six quotation files of a PDD are read (before: three); what was left out is named.
- **Which papers count:** all that the PDD lists now as quotation, BOQ or annexure, also Excel and Word (a slot of E-PDD's form holds one file: a paper that was replaced counts no more, and the code takes it out of an older reading by itself). A file that
  Claude cannot open or refuses is named with its reason and does not stop the others. One paper is read to 60 lines; after an answer that was too long to 25. Six tries for one PDD and its papers, then it says that the reading could not be done.
- **Also said since RULES 3 to 5:** another vendor asks less for a cost line; what comes on top of a quotation's total; prices without tax; a paper older than six months; no vendor's name; a total that is another one in words; missing lines with
  their amounts; of a list that goes on, the sum of what was read; another size than the cost line names ("8 TB instead of 10 TB"), which the code finds where Claude passed over it.
- "To look at": differences of together more than 1% of the whole cost, or no quotation for most of it, or a lower offer. Less than that is a note. A total that in its own words is already for two ("for 02 Lifts") and stands twice in the cost is asked about.
- **What Claude read is stored with the result** (`checks[].read`, no address, no phone number). When the code is corrected, raise `RULES`: the next run compares the stored readings again, at most 25 at a time, without asking Claude
  (`epdd_reviews.model` ends in `:q5`).
- Live since 2 January, 1:42 (v35 from `5a14d3a9`), corrected at 10:46 (`epdd-sync` v38 from `cb142900`; ways back: stubs with `6742ba06`, v37, or `5a14d3a9`; the stored readings are then compared again by the older rules).
- All PDDs with quotations have been read this way: 5 as a trial, the 70 older ones between 8:15 and 8:38 (79 calls, USD 6.81), and seven once more after v36, because papers that they list had never been looked at (USD 0.83).
- **How it was checked:** two independent checks compared the remarks with the papers (91 and 27 findings; what was right is built in, but for two small points that only a new reading could say). Then 310 situations, 80,000 random papers, 516 planted faults that the tests had to
  notice, and the real function on a private copy of the live data; the live results are the same as there.
- **Left as it is:** any other difference that Claude did not see in its reading is only found by "Read again".

Checks (offline, invented papers; see `scripts/check/README.md`): `readers.ts`, `daily.ts`, `quotes.ts`, `quotes-random.ts`, `scrub.test.mjs`, `ai-prompts.cjs`.
