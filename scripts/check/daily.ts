// The daily check, offline: the real functions daily-check and ai on the real SQL (20270101_daily_check.sql), with invented rows and papers and stand-ins for
// Claude, Google and the file store (ai-kit.ts).
//   PGLITE=<folder of @electric-sql/pglite> deno run -A --no-lock --node-modules-dir=none scripts/check/daily.ts [part of a test's name, or 1/4]
// What is checked: what is found and in which order; what each kind leaves behind; that confirmed readings stay and only differences are named; that nothing
// counts as a try while Claude is away; that one bad file costs only itself; that a run which breaks off goes on; who may start it; that Gemini is never asked
// unless a person pressed it; that nothing is read twice.
// deno-lint-ignore-file no-explicit-any
import { add, answer, big, call, check, contact, CRON, db, DB, end, fn, HEIC, JPG, load, message, mode, OLE, one, paper, pdd, PDF, pg, PNG, pr, project, refusal, type Row, same, SECRET, sent, setNow as at, sheet, slides, sql, test, U, WHO, word, words } from "./ai-kit.ts";
await load("ai", "daily-check");

/** Lets the function work off what the database has sent out: each call is one step. */
const pump = async (most = 40) => { let n = 0; for (; n < most; n++) { const [c] = await sql("delete from net.calls where id = (select min(id) from net.calls) returning *"); if (!c) break; check("the call is addressed and signed", c.url === `${DB}/functions/v1/daily-check` && c.headers["x-cron-secret"] === CRON, c); await (await fn["daily-check"](new Request(c.url, { method: "POST", headers: c.headers, body: JSON.stringify(c.body) }))).text(); } return n; };
const tick = () => one("select ai_check_tick()"), run = async () => (await sql("select * from ai_checks order by id desc limit 1"))[0];
const waiting = async () => (await sql("select what, rests, split_part(id, ',', 1) as id from papers_waiting() order by pos, since desc nulls last, id")).map((w) => `${w.what}${w.rests ? " (rests)" : ""} ${w.id.replace(/^1\d{7}-.*?0*(\d{1,3})$/, "$1")}`);
const as = async <X>(who: string, f: (tx: any) => Promise<X>): Promise<X> => await pg.transaction(async (tx: any) => { await tx.exec(`set local role authenticated; set local request.jwt.claim.sub = '${WHO[who]}'`); return await f(tx); });
const unread = (who = "pmo") => as(who, async (tx) => (await tx.query("select ai_unread() as u")).rows[0].u as Row);
const items = (r: Row) => (r.items as Row[]).map((i) => `${i.what}${i.ok ? "" : " no"}${i.diff ? ` ${i.diff}` : ""}`);

// ---------- the checks ----------
/** One of everything. */
async function everything() {
  await project(1); await project(2, { name: "Sample charter", workflow_stage: "mt_review" }); await project(3, { workflow_stage: "closed", portfolio: "investment" }); await add("project_risks", { project_id: U(1), title: "Known" });
  await paper(11, "PCD a.pdf", PDF); await paper(12, "offer.docx", word(`Chairs for the hall. ${contact}`)); await paper(13, "plan.pptx", slides("Ten chairs", "By June")); await paper(14, "costs.xlsx", sheet([["Item", "Price"], ["Chair", 250000]]));
  await paper(15, "locked.docx", OLE); await paper(16, "gone.pdf", null); await paper(17, "site.jpg", JPG, { kind: "site_visit" }); await paper(18, "site.mp4", PDF, { kind: "site_visit" }); await paper(19, "phone.jpg", HEIC, { kind: "site_visit" });
  await paper(20, "PCR 2.pdf", PDF); await paper(21, "Charter of the hall.pdf", PDF, { project_id: U(2) });
  await pdd(1, { "quotation.pdf": PDF, "print.html": PDF }); await pdd(2, {}, { queue: "removed" });
  await add("pmo_tasks", { id: U(900), list: "pending_pr", title: "Pending PR", project_id: U(1) }); await pr(31, "cs", "cs.xlsx", sheet([["Vendor", "Total"], ["Sample Traders", 250000]])); await pr(32, "release_email", "mail.png", PNG);
  await add("past_projects", { id: U(41), code: "IT.260000-01", name: "Older project", fiscal_year: "FY 25-26", status: "open", pm_user_id: WHO.manager, created_at: "2026-12-01T00:00:00Z" }, { id: U(42), name: "Finished", fiscal_year: "FY 25-26", status: "closed" });
  await add("past_project_updates", { past_project_id: U(41), author_id: WHO.manager, author_role: "project_manager", body: `The roof is done. ${contact}`, created_at: "2027-01-03T05:00:00Z" });
  for (let i = 0; i < 45; i++) await add("inventory_items", { id: U(500 + i), po_number: "4500000001", po_item: String(10 * (i + 1)).padStart(5, "0"), fiscal_year: "FY 26-27", sap_project_code: "IT.270000-01", description: "CHAIR REVOLVING", qty: 1, net_price: 25000 });
}
await test("the first morning", async () => {
  await everything(); const before = (await unread()).waiting;
  same("what is waiting, by kind", before, { pr: 2, pcr: 1, docs: 8, risk: 1, brief: 3, media: 2, names: 45, charter: 1, followup: 1, pdd_first: 1, epdd_files: 1, past_brief: 1 });      // the PDD itself comes once its attachment is read
  at("2027-01-05T02:50:00Z"); same("before 8:00 nothing starts", await tick(), "nothing to do"); at("2027-01-05T03:00:00Z"); same("at 8:00 it starts", await tick(), "started"); await pump();
  const r = await run(); check("it is finished, by itself, for this day", !!r.finished_at && !r.by_hand && !r.stopped_code && !r.doing.length && !r.busy_until, r); check("its cost", Math.abs(Number(r.cost_usd) - 0.014 * sent.claude.length) < 1e-6 && sent.claude.length > 15, [r.cost_usd, sent.claude.length]);
  same("everything in order: papers first, the briefing last", [...new Set(items(r).map((x) => x.replace(" no", "")))], ["docs", "media", "epdd_files", "pdd", "pcr", "pr", "charter", "brief", "past_brief", "followup", "risk", "names", "briefing"]); same("found = what it had", [r.found, r.had], [r.items.length, r.items.length]); same("how many lines stand behind the plain names", r.items.filter((i: Row) => i.what === "names").map((i: Row) => i.n).sort(), [40, 5]);
  check("nobody but Claude is asked", !sent.google.length); check("no more than one question for one thing", new Set((await sql("select job, ref from ai_usage where ok")).map((x) => x.job + x.ref)).size === sent.claude.length, await sql("select job, ref, ok, error from ai_usage"));
  const docs = await sql("select right(attachment_id::text, 2) as n, status, model, error, doc_type from document_readings order by 1");
  same("PDF, Word, PowerPoint, Excel and the papers named PCR and charter are read", docs.filter((d) => d.status === "read").map((d) => d.n), ["11", "12", "13", "14", "20", "21"]); check("by Claude", docs.every((d) => d.model === "claude-opus-5-6"), docs);
  check("a locked and a lost file have a row with the reason", /protected or old Word file\. Upload it as PDF/.test(docs.find((d) => d.n === "15")?.error ?? "") && /not in the store/.test(docs.find((d) => d.n === "16")?.error ?? ""), docs);
  const photos = await sql("select right(attachment_id::text, 2) as n, status, error, tags from media_readings order by 1"); check("a photo is read, an iPhone's HEIC is named, a video is left out", photos.length === 2 && photos[0].status === "read" && photos[0].tags[0] === "chairs" && photos[1].status === "skipped" && /HEIC/.test(photos[1].error), photos);
  const asked = (re: RegExp) => sent.claude.map(words).filter((w) => re.test(w)); check("the texts of Word, PowerPoint and Excel go along", asked(/Chairs for the hall/).length === 1 && asked(/Slide 2 ---\nBy June/).length === 1 && asked(/Chair,250000/).length === 1);
  check("the PDD's attachment is read before its second reading, and goes along", (await one("select count(*) from epdd_file_readings where status = 'read'")) == 1 && (await sql("select * from ai_suggestions where kind = 'pdd_review'")).length === 1 && asked(/Review this PDD/)[0].includes("shown_above\":true"), asked(/Review this PDD/));
  const [pcr] = await sql("select * from project_pcrs"), prs = await sql("select * from pmo_pr_documents order by id"), lines = await sql("select * from project_deliverables");
  check("PCR, purchase papers and charter are laid out as drafts", pcr?.model === "ai:claude-opus-5-6" && !pcr.confirmed && Number(pcr.revised_cost) === 1250000 && prs.every((p) => p.model === "ai:claude-opus-5-6" && p.reading && !p.confirmed) && Number(prs[0].total_amount) === 250000 && lines.length === 1 && !lines[0].confirmed && lines[0].source === "charter", [pcr, prs, lines]);
  check("three briefs, one for the older project that is open", (await one("select count(*) from project_briefs where project_id is not null")) == 3 && (await one("select count(*) from project_briefs where past_project_id is not null")) == 1);
  check("a follow-up, and a risk only where there is none", (await sql("select kind from ai_suggestions order by kind")).map((s) => s.kind).join() === "past_followup,pdd_review,risk", await sql("select kind, title from ai_suggestions")); same("45 plain names in two questions", [await one("select count(*)::int from inventory_readings"), asked(/ME2J/).length], [45, 2]);
  const daily = (await sql("select * from ai_daily"))[0]; check("today's briefing", daily?.scope === "pmo" && daily.content.headline === "A calm day." && (await one("select to_char(day, 'YYYY-MM-DD') from ai_daily")) === "2027-01-05", daily);
  const after = await unread(); same("nothing is waiting any more, but the first reading of the PDD (epdd-sync)", after.waiting, { pdd_first: 1 }); same("what cannot be read, with the reason", after.left.map((l: Row) => [l.what, l.label, /\.$/.test(l.why), l.again]), [["docs", "gone.pdf", true, false], ["docs", "locked.docx", true, false], ["media", "phone.jpg", true, false]]); same("videos are counted", after.videos, 1);
  same("no second run on the same day", await tick(), "nothing to do"); const n = sent.claude.length;
  at("2027-01-06T03:00:00Z"); same("the next morning", await tick(), "started"); await pump(); same("only the briefing is written anew", [items(await run()), sent.claude.length - n], [["briefing"], 1]);
});
await test("plain names in words", async () => {
  for (const i of [1, 2, 3]) await add("inventory_items", { id: U(500 + i), po_number: "4500000001", po_item: String(10 * i).padStart(5, "0"), fiscal_year: "FY 26-27", sap_project_code: "IT.270000-01", description: "CHAIR REVOLVING", qty: 1, net_price: 25000 });
  mode.claude = (b) => !/ME2J/.test(words(b)) ? undefined : b.output_config.format ? message("{", { stop_reason: "schema_enforcement_failed" }) : message(JSON.stringify({ lines: ["Equipment", "furniture", "Consumables"].map((c, i) => ({ n: i + 1, plain_name: `Chair ${i + 1}`, item_kind: "chair", suggested_class: c, note: "" })) }));
  await tick(); await pump(); same("a class that the portal does not know stays empty, and the names are kept", (await sql("select plain_name, suggested_class from inventory_readings order by 1")).map((x) => [x.plain_name, x.suggested_class]), [["Chair 1", "equipment"], ["Chair 2", null], ["Chair 3", "consumable"]]);
});
await test("what is new since the last reading", async () => {
  await everything(); await tick(); await pump(); at("2027-01-05T10:00:00Z"); const n = sent.claude.length;
  await add("comments", { project_id: U(1), body: "The chairs have come.", author_name: "Sample manager", created_at: "2027-01-05T09:00:00Z" }); await add("activity_log", { action: "update", entity_type: "projects", entity_id: U(2), details: { changed: ["pct_complete"] }, created_at: "2027-01-05T09:00:00Z" }, { action: "update", entity_type: "projects", entity_id: U(3), details: {}, created_at: "2027-01-05T09:00:00Z" });
  await add("past_project_updates", { past_project_id: U(41), author_id: WHO.manager, author_role: "project_manager", kind: "status", body: "90 %", pct_complete: 90, justification: "The roof is done.", created_at: "2027-01-05T09:00:00Z" }); await pg.exec(`update epdd_pdds set changed_at = '2027-01-05T09:00:00Z' where id = 1`); await paper(22, "New.pdf", PDF, { uploaded_at: "2027-01-05T09:30:00Z" });
  same("found: the new paper, the PDD handed in anew, the briefs of what has changed, the follow-up", await waiting(), ["docs 22", "pdd 1", "brief 1", "brief 2", "past_brief 41", "followup 41"]);
  const r = await call("daily-check", {}); check("Check now answers at once", r.ok === true && r.run > 0, r); await pump(); const last = await run(); check("a run by hand", last.by_hand && !!last.finished_at && items(last).join() === "docs,pdd,brief,brief,past_brief,followup,briefing", items(last)); same("seven questions", sent.claude.length - n, 7);
  same("the suggestions about the PDD and the follow-up are brought up to date, not doubled", (await sql("select kind, count(*)::int as n from ai_suggestions group by 1 order by 1")).map((s) => `${s.kind} ${s.n}`), ["past_followup 1", "pdd_review 1", "risk 1"]); same("and nothing is left", await waiting(), []);
  const m = sent.claude.length; await call("daily-check", {}); await pump(); same("Check now with nothing new asks nothing", [sent.claude.length - m, items(await run())], [0, []]);
});
const KEPT = { pcr: { attachment_id: U(20), project_id: U(1), file_name: "PCR 2.pdf", pcr_date: "2026-12-30", baseline_cost: 1000000, additional_cost: 200000, revised_cost: 1200000, deliverables: [{ item: "Chairs", total: 250000 }], model: "ai:gemini-3.5-flash-lite (key 2)", read_at: "2026-12-31T05:00:00Z", confirmed: true },
  cs: { reading: { cs_date: "2026-12-20", items: [{ name: "Chair", amount: 250000 }], vendors: [{ name: "M/s. Sample Traders (Pvt) Ltd", total: 250000, approved: true }] }, model: "ai:gemini-3.5-flash-lite", read_at: "2026-12-31T05:00:00Z", approved_vendor: "M/s Sample Traders", total_amount: 250001, confirmed: true },
  mail: { reading: { subject: "Fw: PR released", sent_date: "2026-12-12", pr_number: "1300000001" }, model: "ai:gemini-3.5-flash-lite", read_at: "2026-12-31T05:00:00Z", released_on: "2026-12-12", email_subject: "Fw: PR released", confirmed: true } };
await test("what the PMO confirmed stays", async () => {
  await project(1); await paper(20, "PCR 2.pdf", PDF); await add("project_pcrs", KEPT.pcr); await add("pmo_tasks", { id: U(900), list: "pending_pr", title: "Pending PR", project_id: U(1) }); await pr(31, "cs", "cs.pdf", PDF, KEPT.cs); await pr(32, "release_email", "mail.png", PNG, KEPT.mail);
  const before = JSON.stringify([await sql("select * from project_pcrs"), await sql("select * from pmo_pr_documents order by id")]); same("they are read beside it", (await waiting()).slice(0, 5), ["docs 20", "pcr_check 20", "pr_check 31", "pr_check 32", "brief 1"]);
  await tick(); await pump(); same("the confirmed readings are untouched", JSON.stringify([await sql("select * from project_pcrs"), await sql("select * from pmo_pr_documents order by id")]), before);
  const s = await sql("select * from ai_suggestions where kind = 'paper_check' order by title"); same("only what differs is named", s.map((x) => [x.title, x.ref_id, x.project_id, x.body.paper, x.body.differences]), [
    ["PCR of IT.270000-01 Sample project 1: 2 differences", U(20), U(1), "pcr", [{ field: "Additional cost", kept: "200,000", claude: "250,000" }, { field: "Revised budget", kept: "1,200,000", claude: "1,250,000" }]],
    ["Release email of IT.270000-01 Sample project 1: 1 difference", U(32), U(1), "release_email", [{ field: "PR released on", kept: "12 Dec 2026", claude: "21 Dec 2026" }]]]);
  check("with what a page needs to open the paper", s[0].body.attachment_id === U(20) && s[1].body.task_id === U(900) && !!s[1].body.file_path && !!s[0].body.file_name, s.map((x) => x.body)); same("the run says how many figures", items(await run()).filter((x) => /check/.test(x)), ["pcr_check 2", "pr_check", "pr_check 1"]);
  at("2027-01-06T03:00:00Z"); same("they are not read again the next day", (await waiting()).filter((w) => /check|pcr|pr /.test(w)), []);
});
await test("drafts that Google read are read again", async () => {
  await project(1); await paper(20, "PCR 2.pdf", PDF); await add("project_pcrs", { ...KEPT.pcr, confirmed: false }); await add("pmo_tasks", { id: U(900), list: "pending_pr", title: "Pending PR", project_id: U(1) }); await pr(31, "cs", "cs.pdf", PDF, { ...KEPT.cs, confirmed: false });
  await add("document_readings", { attachment_id: U(20), project_id: U(1), file_name: "PCR 2.pdf", summary: "Read by Google", model: "gemini-3.5-flash-lite", created_at: "2027-01-02T00:00:00Z" }); await tick(); await pump();
  check("Claude's reading takes their place", (await one("select model from project_pcrs")) === "ai:claude-opus-5-6" && (await one("select model from pmo_pr_documents")) === "ai:claude-opus-5-6" && (await one("select model from document_readings")) === "claude-opus-5-6" && !(await one("select confirmed from project_pcrs"))); same("no suggestion", (await sql("select * from ai_suggestions where kind = 'paper_check'")).length, 0);
});
await test("a charter's list that is in use", async () => {
  await project(2); await paper(21, "Charter.pdf", PDF, { project_id: U(2) }); await add("project_deliverables", { project_id: U(2), source: "charter", line_no: 1, title: "Chair", confirmed: false, status: "delivered" }); check("is left alone", !(await waiting()).some((w) => /charter/.test(w)), await waiting());
  await pg.exec("update project_deliverables set status = 'not_started'"); check("an unused draft of Google's is read again", (await waiting()).some((w) => /charter/.test(w)));
});
await test("a charter's list on which somebody has worked", async () => {
  await project(2); await paper(21, "Charter.pdf", PDF, { project_id: U(2) }); const row = { project_id: U(2), source: "charter", confirmed: false }, waits = async () => (await waiting()).some((w) => /charter/.test(w)), titles = async () => (await sql("select title from project_deliverables where not superseded order by line_no")).map((l) => l.title);
  await add("project_deliverables", { ...row, line_no: 1, title: "Oak chair, as the PMO wrote it", updated_by: WHO.pmo }, { ...row, line_no: 2, title: "Table" }); check("with a corrected line: stays", !(await waits()));
  await pg.exec(`update project_deliverables set superseded = true, updated_by = '${WHO.pmo}'`); check("set aside as a whole: does not come back", !(await waits())); await pg.exec("update project_deliverables set superseded = false, updated_by = null"); check("untouched: is read again", await waits());
  mode.claude = async (b) => { if ("amount_scale" in (b.output_config?.format?.schema?.properties ?? {})) await pg.exec(`update project_deliverables set updated_by = '${WHO.pmo}' where line_no = 2`); return undefined; }; await tick(); await pump(); same("corrected while Claude was reading: stays too", await titles(), ["Oak chair, as the PMO wrote it", "Table"]); check("and is not read time and again", !(await waits()));
});
await test("a release date that the PMO typed", async () => {
  const start = async () => { await add("pmo_tasks", { id: U(900), list: "pending_pr", title: "Pending PR", project_id: U(1) }); await pr(31, "release_email", "a.png", PNG, { ...KEPT.mail, confirmed: false, released_on: "2026-12-15" }); await pr(32, "release_email", "b.png", PNG, { released_on: "2026-12-16" }); await pr(33, "release_email", "c.png", PNG, { ...KEPT.mail, confirmed: false }); };
  const dates = async () => (await sql("select released_on::text as d, model from pmo_pr_documents order by id")).map((d) => [d.d, d.model]), by = "ai:claude-opus-5-6"; await project(1); await start(); await tick(); await pump();
  same("stays, whether it was typed after a reading or without one; an untouched one follows the new reading", await dates(), [["2026-12-15", by], ["2026-12-16", by], ["2026-12-21", by]]);
  await pg.exec("truncate pmo_pr_documents, pmo_tasks, ai_usage, ai_checks"); await start(); mode.claude = (b) => "sent_date" in (b.output_config?.format?.schema?.properties ?? {}) ? message(JSON.stringify({ sent_date: "", sent_time: "", from: "", to: "", subject: "PR released", pr_number: "", amount: null, summary: "", note: "" })) : undefined; await tick(); await pump();
  same("no date is ever replaced by none", await dates(), [["2026-12-15", by], ["2026-12-16", by], ["2026-12-12", by]]);
});
await test("a reading by Gemini that somebody confirmed", async () => {
  await project(1); await paper(11, "a.pdf", PDF); await paper(17, "site.jpg", JPG, { kind: "site_visit" }); await pdd(1, { "offer.pdf": PDF }); const by = { model: "gemini-3.5-flash-lite", created_at: "2027-01-02T00:00:00Z", file_name: "x" }, tables = ["document_readings", "media_readings", "epdd_file_readings"];
  await add("document_readings", { ...by, attachment_id: U(11), project_id: U(1), summary: "Checked" }); await add("media_readings", { ...by, attachment_id: U(17), project_id: U(1), caption: "Checked" }); await add("epdd_file_readings", { ...by, epdd_file_id: 10, pdd_id: 1, summary: "Checked" });
  const files = async () => (await waiting()).filter((w) => /^(docs|media|epdd_files)/.test(w)); same("without a confirmation Claude reads it again", await files(), ["docs 11", "media 17", "epdd_files 10"]); for (const t of tables) await pg.exec(`update ${t} set confirmed = true`); same("with one it stays", await files(), []);
  for (const t of tables) await pg.exec(`update ${t} set confirmed = false`); await tick(); await pump(); for (const t of tables) same(`${t}: read anew, to be checked`, await sql(`select model, confirmed from ${t}`), [{ model: "claude-opus-5-6", confirmed: false }]);
});

// Claude is away
for (const [why, code, after] of [["credit", "credit", "56 minutes"], ["busy", "busy", "10 minutes"], ["down", "down", "10 minutes"]] as const) await test(`Claude is away (${why})`, async () => {
  await project(1); for (let i = 11; i < 17; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = why; await tick(); await pump();
  const r = await run(); check("the run waits, with the reason", !r.finished_at && r.stopped_code === code && /\.$/.test(r.stopped) && !r.doing.length && !r.items.length && !r.busy_until, r); check("Google is not asked", !sent.google.length); check("it stops after the first three", sent.claude.length <= 6, sent.claude.length);
  same("nothing has had its try", (await sql("select tries from papers_waiting() where what = 'docs'")).map((t) => t.tries), [0, 0, 0, 0, 0, 0]); same("five minutes later it still waits", (at("2027-01-05T03:05:00Z"), await tick()), "waits"); at(new Date(Date.parse("2027-01-05T03:00:00Z") + parseInt(after) * 60_000).toISOString());
  mode.claude = "ok"; same("then it goes on by itself", await tick(), "sent on"); await pump(); const e = await run(); check("and reads everything", e.id === r.id && !!e.finished_at && items(e).filter((x) => x === "docs").length === 6 && !e.stopped_code, e);
});
await test("Claude comes back in the middle", async () => {
  await project(1); for (let i = 11; i < 17; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = (_b, n) => n > 4 ? refusal(400, "invalid_request_error", "Your credit balance is too low") : undefined; await tick(); await pump(); const r = await run();
  same("what was read before is kept and noted", [(await sql("select 1 from document_readings")).length, items(r), r.stopped_code], [4, ["docs", "docs", "docs", "docs"], "credit"]); check("its cost too", Math.abs(Number(r.cost_usd) - 0.056) < 1e-6, r.cost_usd);
  const p = await call("daily-check", {}); mode.claude = "ok"; check("Try again goes on with the same run", p.run === r.id, p); await pump(); same("without reading anything twice", items(await run()).filter((x) => x === "docs").length, 6);
});
await test("the day's limit", async () => {
  await project(1); await paper(11, "a.pdf", PDF); await add("ai_usage", { job: "read:docs", ref: "x", ok: true, cost_usd: 17.5, model: "claude-opus-5-6", at: "2027-01-05T01:00:00Z" }); await tick(); await pump(); const r = await run();
  check("work that nobody waits for leaves 3 dollars to people", r.stopped_code === "limit" && /tomorrow/.test(r.stopped) && !sent.claude.length, r); at("2027-01-05T12:00:00Z"); same("it waits for the rest of the day", await tick(), "waits");
  const p = await call("daily-check", {}); check("Check now says so", p.ok === false && p.unavailable === true && /limit/.test(p.detail ?? ""), p); at("2027-01-06T03:00:00Z"); same("the next morning", await tick(), "started"); await pump(); const e = await sql("select finished_at is not null as done, items from ai_checks order by id"); check("the old run is closed and the new one reads", e.length === 2 && e.every((x) => x.done) && items(e[1]).includes("docs"), e);
});
await test("without a key", async () => { await project(1); await paper(11, "a.pdf", PDF); Deno.env.delete("ANTHROPIC_API_KEY"); await tick(); await pump(); const r = await run(); Deno.env.set("ANTHROPIC_API_KEY", "sample"); check("it says so and asks nobody", r.stopped_code === "key" && !sent.claude.length && !sent.google.length, r); });

// One bad file
await test("one bad file costs only itself", async () => {
  await project(1); for (let i = 11; i < 16; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = (b) => /a13\.pdf/.test(words(b)) ? message("not what was asked") : undefined; await tick(); await pump(); let r = await run();
  same("the others are read", [(await sql("select 1 from document_readings")).length, r.items.filter((i: Row) => !i.ok).map((i: Row) => i.label), !!r.finished_at], [4, ["a13.pdf"], true]); check("it is tried once more the same day, by hand", (await waiting()).includes("docs 13")); await call("daily-check", {}); await pump(); check("then it rests", (await waiting()).includes("docs (rests) 13"), await waiting());
  const l = (await unread()).left; check("and the PMO sees it, with the reason", l.length === 1 && l[0].label === "a13.pdf" && l[0].again === true && l[0].tries === 2 && /\.$/.test(l[0].why), l); for (let d = 6; d < 9; d++) { at(`2027-01-0${d}T03:00:00Z`); await tick(); await pump(); await call("daily-check", {}); await pump(); }
  same("after six tries it is left alone", [(await sql("select tries from papers_waiting() where what = 'docs'"))[0].tries, (await unread()).left[0].again], [6, false]); r = await run(); check("and disturbs no run any more", !!r.finished_at && !r.stopped_code, r);
});
await test("a file that Claude refuses", async () => {
  await project(1); await paper(11, "a.pdf", PDF); await paper(12, "b.pdf", PDF); mode.claude = (b) => /b\.pdf/.test(words(b)) ? refusal(400, "invalid_request_error", "messages.0.content.2.pdf.source.base64.data: The PDF specified was not valid: password protected.") : undefined; await tick(); await pump();
  const [b] = await sql(`select * from document_readings where attachment_id = '${U(12)}'`); check("is named and not tried again", b?.status === "skipped" && b.error === "It is protected with a password.", b); check("the other one is read", (await one(`select status from document_readings where attachment_id = '${U(11)}'`)) === "read"); check("nothing waits", !(await waiting()).some((w) => /docs/.test(w)));
});
await test("a refusal that is not about the file", async () => {
  await project(1); for (let i = 11; i < 31; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = () => refusal(400, "invalid_request_error", "output_config.format.schema: Schema is too complex."); await tick(); await pump(); const r = await run();
  same("no paper gets the blame; the run stops after nine", [(await sql("select 1 from document_readings")).length, r.stopped_code, r.items.length, r.items.some((i: Row) => i.shut)], [0, "stuck", 9, false]); mode.claude = "ok"; at("2027-01-06T03:00:00Z"); await tick(); await pump(); same("all are read the next day", (await sql("select status from document_readings")).filter((d) => d.status === "read").length, 20);
});
await test("nine locked files in front", async () => {
  await project(1); for (let i = 11; i < 20; i++) await paper(i, `old ${i}.docx`, OLE, { uploaded_at: `2027-01-04T10:${i}:00Z` }); await paper(30, "good.pdf", PDF, { uploaded_at: "2027-01-02T10:00:00Z" }); await tick(); await pump(); const r = await run();
  check("the tenth is read the same morning, and the briefing comes", !!r.finished_at && !r.stopped_code && items(r).filter((x) => x === "docs no").length === 9 && items(r).includes("docs") && items(r).at(-1) === "briefing", items(r)); check("nobody was asked about the nine", r.items.filter((i: Row) => i.shut).length === 9 && !sent.claude.some((b) => /old 1/.test(words(b)) && /Read it and return/.test(words(b))), r.items);
  await pg.exec(`update ai_checks set finished_at = null, items = '[{"ok":true},{"ok":false,"shut":true},{"ok":false},{"ok":false,"shut":true}]'`); same("the next step counts them in the same way", (await sql("select had, bad from ai_check_claim()"))[0], { had: 4, bad: 1 });
});
await test("nine in a row that Claude refuses", async () => { await project(1); for (let i = 11; i < 31; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = (b) => /Read it and return/.test(words(b)) ? refusal(400, "invalid_request_error", "The PDF specified was not valid.") : undefined; await tick(); await pump(); const r = await run(); same("the run stops: twenty bad files in a row are rather a fault of ours", [r.stopped_code, r.items.length], ["stuck", 9]); });
await test("a brief comes after the project's papers", async () => {
  await project(1); await paper(20, "PCR 2.pdf", PDF); mode.claude = (b) => { if (/Read it and return the JSON/.test(words(b))) at(new Date(Date.now() + 50_000).toISOString()); return undefined; }; await tick(); await pump();
  same("also when a step has no time left for the slow paper", items(await run()), ["docs", "pcr", "brief", "risk", "briefing"]); same("so it is written once", await waiting(), []);
});
await test("stopped by hand", async () => {
  await project(1); for (let i = 11; i < 31; i++) await paper(i, `a${i}.pdf`, PDF); let n = 0; mode.claude = async () => { if (++n === 4) await pg.exec("update public.ai_checks set finished_at = now(), doing = '[]', busy_until = null where finished_at is null"); return undefined; }; await tick(); await pump();
  const m = sent.claude.length; check("what was just being read is kept, and no more is asked", m <= 6 && (await sql("select 1 from document_readings")).length === m, [m, (await sql("select 1 from document_readings")).length]); same("nor later that day", [await tick(), sent.claude.length], ["nothing to do", m]); await call("daily-check", {}); await pump(); same("Check now reads the rest", (await sql("select 1 from document_readings")).length, 20);
});
await test("the migration is sent twice", async () => { await project(1); await paper(11, "a.pdf", PDF); await tick(); await pump(); await pg.exec(await Deno.readTextFile(new URL("../../supabase/migrations/20270101_daily_check.sql", import.meta.url))); same("nothing is lost, and the rule is there once", [(await sql("select 1 from ai_checks")).length, (await sql("select 1 from pg_policies where tablename = 'ai_checks'")).length], [1, 1]); });
await test("everything fails", async () => { await project(1); for (let i = 11; i < 30; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = "garbage"; await tick(); await pump(); const r = await run(); check("it stops after nine, not after all", r.stopped_code === "stuck" && r.items.length === 9 && /last 9/.test(r.stopped), [r.stopped, r.items.length]); at("2027-01-05T09:00:00Z"); same("and waits for the next morning", await tick(), "waits"); });
await test("the file store is away", async () => { await project(1); await paper(11, "a.pdf", PDF); mode.store = "down"; await tick(); await pump(); let r = await run(); check("it waits; no file is called lost", r.stopped_code === "store" && !(await sql("select 1 from document_readings")).length && !r.items.length, r); mode.store = "ok"; at("2027-01-05T03:10:00Z"); same("ten minutes later", await tick(), "sent on"); await pump(); r = await run(); check("it is read", !!r.finished_at && items(r)[0] === "docs", r); });
await test("the database is away for a moment", async () => {
  await project(1); await paper(11, "a.pdf", PDF); const real = db.answer; let n = 0; db.answer = async (q, u) => { if (q.method === "POST" && u.pathname.endsWith("document_readings") && n++ < 2) return new Response("", { status: 503 }); return await real(q, u); }; await tick(); await pump(); db.answer = real;
  check("a reading that is paid for is saved with the third try", (await sql("select 1 from document_readings")).length === 1 && sent.claude.filter((b) => /Read it and return/.test(words(b))).length === 1, [n, sent.claude.length]);
  await paper(12, "b.pdf", PDF); db.answer = async (q, u) => q.method === "POST" && u.pathname.endsWith("document_readings") ? new Response("", { status: 503 }) : await real(q, u); await call("daily-check", {}); await pump(); db.answer = real; const r = await run(); check("when it stays away, the run waits", r.stopped_code === "store" && /database/.test(r.stopped) && !r.finished_at, r);
});
await test("a step that breaks off", async () => {
  await project(1); for (let i = 11; i < 16; i++) await paper(i, `a${i}.pdf`, PDF); await tick(); await sql("delete from net.calls");      // the call is lost; a step before it had begun two papers
  await pg.exec(`update ai_checks set busy_until = now() + interval '155 seconds', step = 1, doing = '[{"what":"docs","id":"${U(15)}","job":"read:docs","ref":"${U(15)}"},{"what":"docs","id":"${U(14)}","job":"read:docs","ref":"${U(14)}"}]'`); same("while it may still be at work, nothing else starts", await tick(), "at work"); check("nor does Check now", (await call("daily-check", {})).ok === true); await pump(); same("so nothing was asked", sent.claude.length, 0);
  at("2027-01-05T03:10:00Z"); let most = 0, open = 0; mode.claude = async (b) => { open++; most = Math.max(most, open); await new Promise((ok) => setTimeout(ok, 15)); open--; return answer(b); }; same("then it is sent on", await tick(), "sent on"); await pump(1);
  same("what it was reading has had a try", (await sql("select ref from ai_usage where not ok order by ref")).map((u) => u.ref), [U(14), U(15)]); same("this step reads one at a time", most, 1); await pump(); const r = await run(); check("everything is read in the end", !!r.finished_at && items(r).filter((x) => x === "docs").length === 5, items(r));
});
await test("two at the same time", async () => {
  await project(1); for (let i = 11; i < 14; i++) await paper(i, `a${i}.pdf`, PDF); await tick(); mode.claude = async (b) => { await new Promise((ok) => setTimeout(ok, 40)); return answer(b); }; const [c] = await sql("delete from net.calls returning *"), step = async () => await (await fn["daily-check"](new Request(c.url, { method: "POST", headers: c.headers, body: "{}" }))).json();
  const both = await Promise.all([step(), step(), step()]); check("one works, the others leave", both.filter((b) => b.idle).length === 2, both); same("no paper is asked about twice", sent.claude.filter((b) => /Read it and return the JSON/.test(words(b))).length, 3);
});
await test("long and large papers", async () => {
  await project(1); await paper(11, "huge.pdf", big(21 * 1024 * 1024)); await paper(12, "large 1.pdf", big(12e6)); await paper(13, "large 2.pdf", big(12e6)); await paper(14, "large.png", (() => { const b = big(8e6); b.set(PNG); return b; })()); let most = 0, open = 0;
  mode.claude = async (b) => { const n = b.messages[0].content.reduce?.((s: number, x: Row) => s + (x.source?.data?.length ?? 0), 0) ?? 0; open += n; most = Math.max(most, open); await new Promise((ok) => setTimeout(ok, 30)); open -= n; return answer(b); }; await tick(); const steps = await pump();
  const link = sent.claude.flatMap((b) => b.messages[0].content as Row[]).filter((c) => c.source?.type === "url"); check("more than 20 MB goes as a link that ends", link.length === 1 && /X-Amz-Expires=600/.test(link[0].source.url) && /X-Amz-Signature=/.test(link[0].source.url), link); check("never more than about 20 MB at the same time", most < 20e6 * 4 / 3, most); check("and not too much in one step", steps >= 3, steps);
  same("read, but for a picture above 7 MB", (await sql("select right(attachment_id::text, 2) as n, status from document_readings order by 1")).map((d) => `${d.n} ${d.status}`), ["11 read", "12 read", "13 read", "14 skipped"]);
});
await test("a PDD and its papers", async () => {
  await pdd(1, { "a.pdf": PDF, "b.pdf": null }); same("waits for a file that is still being fetched", await waiting(), ["epdd_files 10"]); await pg.exec("update epdd_files set attempts = 6 where status = 'failed'"); same("not for one that cannot be had", await waiting(), ["epdd_files 10"]);
  await pdd(3, { "1.pdf": PDF, "2.pdf": PDF, "3.pdf": PDF, "4.pdf": PDF, "locked.docx": OLE }); mode.claude = (b) => /File: 4\.pdf/.test(words(b)) ? message(JSON.stringify({ doc_type: "quotation", title: "The offer", summary: `Sample Traders. ${contact}`, facts: [], pages: 1 })) : undefined; await tick(); await pump();
  const q = sent.claude.map(words).filter((w) => /Review this PDD/.test(w)).find((w) => /PDD-2027-03/.test(w))!; check("three go along, the one with prices first", /File 1: Paper 3 \(4\.pdf\)/.test(q) && /File 3:/.test(q) && !/File 4:/.test(q), q.slice(0, 1500)); check("the others are told about, never as missing", /"file":"3\.pdf","slot":"general","shown_above":false/.test(q) && /"note":"could not be opened"/.test(q) && /never report one of them as missing/.test(q), q.slice(-1800));
  const [l] = await sql("select * from epdd_file_readings where file_name = 'locked.docx'"); check("the locked one has its reason", l?.status === "skipped" && /protected/.test(l.error), l);
});

// Gemini, and who may do what
await test("Use Gemini", async () => {
  await project(1); await paper(11, "a.pdf", PDF); await add("document_readings", { attachment_id: U(11), project_id: U(1), file_name: "a.pdf", model: "gemini-3.5-flash-lite", created_at: "2027-01-02T00:00:00Z" }); await paper(12, "b.pdf", PDF); await paper(20, "PCR 2.pdf", PDF); await add("project_pcrs", KEPT.pcr); mode.claude = "credit"; await tick(); await pump(); const r = await run();
  const p = await call("daily-check", { gemini: true }); check("goes on with the same run", p.ok === true && p.run === r.id, p); const n = sent.claude.length; await pump(); const e = await run(); check("Claude is not asked", sent.claude.length === n && e.gemini === true && !!e.finished_at, e);
  same("Gemini reads only what nobody has read", [...new Set(items(e))], ["docs", "brief", "risk"]); check("under its own name", (await one(`select model from document_readings where attachment_id = '${U(12)}'`)).startsWith("gemini") && e.items.every((i: Row) => i.by.startsWith("gemini")), e.items); check("no briefing by Gemini", !(await sql("select 1 from ai_daily")).length);
  mode.claude = "ok"; at("2027-01-06T03:00:00Z"); await tick(); await pump(); check("the next morning Claude reads it again", (await sql("select model from document_readings")).every((d) => d.model === "claude-opus-5-6"), await sql("select model, file_name from document_readings")); check("the brief too", (await one("select model from project_briefs order by created_at desc limit 1")) === "claude-opus-5-6");
});
await test("Use Gemini counts for one press", async () => {
  await project(1); for (let i = 11; i < 14; i++) await paper(i, `a${i}.pdf`, PDF); mode.claude = "credit"; await tick(); await pump(); mode.google = "quota";
  await call("daily-check", { gemini: true }); await pump(); let r = await run(); check("Gemini gives no answer either: the run waits", r.gemini === true && !!r.stopped_code && !r.finished_at, r);
  mode.google = "ok"; mode.claude = "ok"; sent.google = []; await pg.exec("update ai_checks set stopped_code = 'busy', stopped_at = now() - interval '10 minutes'"); same("the timer sends it on", await tick(), "sent on"); await pump(); r = await run();
  check("with Claude, never with Gemini by itself", !sent.google.length && r.gemini === false && !!r.finished_at && r.items.every((i: Row) => i.by === "claude-opus-5-6"), [sent.google.length, r]);
  await pg.exec("truncate document_readings, ai_usage"); await call("daily-check", { gemini: true }); await sql("delete from net.calls"); await pg.exec("update ai_checks set busy_until = now() - interval '5 minutes'"); sent.google = [];
  same("a run that broke off after the press", [(await run()).gemini, await tick()], [true, "sent on"]); await pump(); check("goes on with Claude too", !sent.google.length && (await run()).items.every((i: Row) => i.by === "claude-opus-5-6"), await run());
});
await test("who may start it", async () => {
  await project(1); await paper(11, "a.pdf", PDF); for (const who of ["head", "guest", "manager"]) { const r = await call("daily-check", {}, who); check(`${who} may not`, r.status === 403 && !r.ok, r); } check("a stranger may not", (await call("daily-check", {}, "nobody")).status === 401); same("and nothing has started", [(await sql("select 1 from ai_checks")).length, sent.claude.length], [0, 0]);
  const sees = (who: string) => as(who, async (tx) => (await tx.query("select count(*)::int as n from ai_checks")).rows[0].n); await tick(); same("PMO and Head PMO see the run", [await sees("pmo"), await sees("head"), await sees("guest"), await sees("manager")], [1, 1, 0, 0]);
  for (const who of ["guest", "manager"]) check(`${who} gets no list`, await unread(who).then(() => false, (e) => /For the PMO/.test(e.message))); check("the Head PMO does", !!(await unread("head")).waiting);
  for (const q of ["select * from papers_waiting()", "select * from papers_to_read(1, 1)", "select ai_check_start(false)", "select ai_check_tick()", "select * from ai_check_claim()", "select ai_check_go_on()", "select ai_check_note(1)", "insert into ai_checks (by_hand) values (true)", "update ai_checks set finished_at = null returning 1"])
    check(`a signed-in person may not: ${q}`, await as("pmo", async (tx) => (await tx.query(q)).rows.length).then((n) => n === 0 && q.startsWith("update"), () => true));
});
await test("a day that was missed", async () => { await project(1); await paper(11, "a.pdf", PDF); at("2027-01-05T13:40:00Z"); same("the run starts whenever the timetable comes by", await tick(), "started"); await pump(); check("and is done", !!(await run()).finished_at); });
check("no secret stands in what was asked", !SECRET.some((s) => JSON.stringify(sent.claude).includes(s)));
end("daily");
