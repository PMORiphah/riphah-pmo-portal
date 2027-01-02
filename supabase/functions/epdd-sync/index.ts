import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { type Check, reviewPdd, RULES_VERSION } from "./review.ts";
import { AI_VERSION, aiChecks, type AiFile, type Kept, MAX_QUOTE_BYTES, MAX_QUOTE_FILES, quotesCheck, readPdd, withoutFiles } from "./ai.ts";
import { MAX_LINES, RULES } from "./quotes.ts";
import { barred, type Doc, faultOf, isAway, logUse, type Missing, noAnswer } from "../_shared/claude.ts";
import { canon, sha256, type Row } from "./pdd.ts";
import { putStored } from "../_shared/stored.ts";
import { toDb } from "../_shared/body.ts";
import { openPaper } from "../_shared/paper.ts";
import { patient } from "../_shared/reply.ts";
import { pmoRecipients, push, mail, log, newPddEmail, healthEmail, toAscii,
         type PddNote, type Ctx } from "./notify.ts";

/* ─────────────────────────────────────────────────────────────────────────────
   E-PDD SYNC — works on the PDDs that have come in from the E-PDD portal (pmo.riphah.edu.pk): copies their attachments, checks
   them, has them read, tells the PMO. pg_cron job `epdd-sync`, every 5 minutes.

   It no longer reads the E-PDD portal's lists (28 Dec 2026). That needs a person's sign-in (Google and a "not a robot" check), so
   the PMO's own Chrome does it every 30 minutes with the PMO Sync extension (tools/ps-sync), and epdd-intake writes what it
   sends into epdd_pdds / epdd_files and one row per reading into epdd_sync_runs. The only thing fetched from E-PDD here are the
   attachments under /public/files, which open without a sign-in; one that does not is asked for from the extension.
   Nothing here or there changes the E-PDD portal: the PMO decides in it, by hand.

   REVIEW (phase 3). After copying, every new or changed PDD gets the code
   checks in review.ts, stored in epdd_reviews. A review is redone when the PDD,
   its files, its linked plan project, the plan's figures or the rules change.
   { "review": <id> } in the body redoes one PDD without touching the E-PDD
   portal (used after the PMO links a plan project on the page).

   AI READING (phase 4). After the code checks, up to MAX_AI_PER_RUN PDDs a run
   get one request each to Claude Opus 5.6 (ai.ts): five judgement questions
   plus reading the quotation files. Stored in epdd_reviews with model "ai-N:<model>", apart from
   the code review ("rules-N"), and never changes the result. Redone only when
   the PDD or its quotation files change. { "ai": <id>, "dry": true } previews
   one PDD without saving; { "ai_run": n } works through up to n now (PMO).
   The scheduled runs do this only while epdd_state 'ai_enabled' is 'on'. What Gemini read before stays until Claude has read that PDD
   again. While Claude is unavailable (no credit, busy, the day's limit) PDDs wait: the runs ask again after the time in epdd_state
   'ai_pause', and the PMO can press "Use Gemini" on a PDD ({ "ai": <id>, "gemini": true }); nothing here asks Gemini by itself.

   CHARTER. Every waiting PDD gets its print page (scripts stripped) as category "charter_html", so the portal can always print it.
   The 47 PDDs present at launch were printed to PDF once, from the same print page ("charter").

   NOTIFY (phase 5, notify.ts). A new or resubmitted PDD in Manage PMO Form is pushed and emailed to the PMO once its code review is
   ready (and its AI reading, or 15 minutes have passed); epdd_state 'notified' remembers which version of each PDD was announced.
   If a working day reaches noon without a reading of E-PDD, the PMO (not the team) gets one message (epdd_state 'alert'); the
   next reading clears it. PMO-only test options: { notify_preview: <id> } (no sending), { notify_test: <id> } (push and email to
   the PMO only, no copies, marked [Test]).

   Auth: x-cron-secret (pg_cron) or a signed-in PMO ("Check now", which first asks the extension to read E-PDD).
   ───────────────────────────────────────────────────────────────────────────── */

const BASE = "https://pmo.riphah.edu.pk";
const UA = "Mozilla/5.0 (compatible; RiphahPMOPortal-EPDDSync/1.0)";
const BUCKET = "epdd-files";
const MAX_FILES_PER_RUN = 40;
const MAX_FILE_BYTES = 45 * 1024 * 1024;
const MAX_FILE_ATTEMPTS = 3;
const TIME_BUDGET_MS = 110_000;     // stop starting new work after this
const LOCK_MS = 4 * 60_000;         // a run younger than this blocks the next
const MAX_AI_PER_RUN = 3;
const AI_RETRY_MS = 30 * 60_000;    // a failed AI reading is retried after this
const AI_TRIES = 2;                 // failed readings of one PDD a day; then it waits for the next
const AI_TRIES_ALL = 6;             // and of the same form with the same papers: then only "Read again" reads it
const FEW_LINES = 25, TOO_LONG = /^slow:|\bmax_tokens\b/;     // an answer that was too long is asked for with fewer lines of each paper
const CHARTER = new Set(["charter", "charter_html"]);
const NOTIFY_AI_WAIT_MS = 15 * 60_000;  // a new PDD's notice waits this long for its AI reading
const pkt = (d: unknown) => new Date(String(d)).toLocaleString("en-GB", { timeZone: "Asia/Karachi",
  day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};
const json = (d: unknown, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

/** An attachment, fetched without a sign-in. */
const epddFile = (url: string) => fetch(url, { method: "GET", redirect: "manual", headers: { "User-Agent": UA }, signal: AbortSignal.timeout(60_000) });

// ── main ─────────────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const t0 = Date.now();
  const SUPA = Deno.env.get("SUPABASE_URL")!;
  const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
  const CRON_SECRET = Deno.env.get("CRON_SECRET");

  // Auth: pg_cron with the shared secret, or a signed-in PMO, or (24 Nov 2026) a PMO Review worker listed in
  // settings.review_viewers (is_review_viewer()), who may only run "Check now" or redo one review ({review: id}).
  let trigger = "cron";
  let reviewerOnly = false;
  if (!CRON_SECRET || req.headers.get("x-cron-secret") !== CRON_SECRET) {
    const auth = req.headers.get("authorization") ?? "";
    const rpc = async (fn: string) => {
      const r = await fetch(`${SUPA}/rest/v1/rpc/${fn}`, {
        method: "POST", headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" }, body: "{}",
      }).catch(() => null);
      return r?.ok ? (await r.json().catch(() => false)) === true : false;
    };
    if (!(await rpc("is_pmo"))) {
      if (!(await rpc("is_review_viewer"))) return json({ error: "Unauthorized" }, 401);
      reviewerOnly = true;
    }
    trigger = "manual";
  }

  const svc = { apikey: SVC, Authorization: `Bearer ${SVC}`, "Content-Type": "application/json" };
  const rest = (path: string, init: RequestInit = {}) =>
    fetch(`${SUPA}/rest/v1/${path}`, { ...init, headers: { ...svc, ...(init.headers ?? {}) } });
  /** A whole list: Supabase gives at most 1,000 rows at a time. `path` names a fixed order. */
  const all = async (path: string): Promise<Row[]> => {
    const rows: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const r = await rest(`${path}&limit=1000&offset=${from}`);
      if (!r.ok) throw new Error(`${path.slice(0, 40)}: HTTP ${r.status}`);
      const page = await r.json() as Row[];
      rows.push(...page);
      if (page.length < 1000) return rows;
    }
  };
  const getState = async (key: string) => {
    const r = await rest(`epdd_state?key=eq.${key}&select=value,updated_at`);
    if (!r.ok) throw new Error(`epdd_state ${key}: HTTP ${r.status}`);            // no answer is not "nothing there"
    const j = await r.json().catch(() => []);
    return Array.isArray(j) && j[0] ? j[0] as { value: string; updated_at: string } : null;
  };
  const setState = (key: string, value: string | null) =>
    rest("epdd_state?on_conflict=key", { method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }) });

  // ── Code review of PDDs (phase 3) ────────────────────────────────────────
  // Egress (6 Nov 2026): every read here counts against the Supabase plan's data-out quota, so a pass first
  // reads only fingerprints and fetches a PDD's full form, or its previous checks, only when it needs reviewing.
  // reviewsClean: the last pass covered every PDD (no time-out, no files still copying) and wrote nothing.
  let reviewsClean = false;
  const PDD_FULL = "id,project_name,project_type,campus,cost_center,grand_total,estimated_total,received_at,source_created_at,submitted_on,start_date,finish_date,pdd,content_hash,linked_project_id,link_source";
  const runReviews = async (onlyId: number | null, deadline: number) => {
    reviewsClean = true;
    const projects = await (await rest("projects?select=id,code,name,campus,df_recommended_amount,workflow_stage,portfolio,fiscal_year,cost_centers(name)")).json() as Row[];
    const projSig = await sha256(JSON.stringify(projects.map(p => [p.id, p.name, p.df_recommended_amount, p.workflow_stage, p.campus, (p.cost_centers as Row | null)?.name]).sort()));
    const pdds = await (await rest(`epdd_pdds?select=id,content_hash,linked_project_id,link_source&queue=neq.removed${onlyId ? `&id=eq.${onlyId}` : ""}`)).json() as Row[];
    // Charters are the PDD itself, not a submitted attachment: the checks ignore them.
    const files = (await all(`epdd_files?select=pdd_id,category,title,file_name,status,attempts,sha256,error${onlyId ? `&pdd_id=eq.${onlyId}` : ""}&order=id`))
      .filter(f => !CHARTER.has(String(f.category)));
    const latest = new Map<number, Row>();
    for (const r of await all(`epdd_reviews?select=id,pdd_id,content_hash&model=like.rules-*${onlyId ? `&pdd_id=eq.${onlyId}` : ""}&order=created_at.desc,id.desc`))
      if (!latest.has(Number(r.pdd_id))) latest.set(Number(r.pdd_id), r);
    let done = 0;
    for (const light of pdds) {
      if (Date.now() > deadline) { reviewsClean = false; break; }
      const fs = files.filter(f => f.pdd_id === light.id);
      // Wait for the attachments: a file still being copied would read as missing.
      if (fs.some(f => f.status === "pending" || (f.status === "failed" && Number(f.attempts) < MAX_FILE_ATTEMPTS))) { reviewsClean = false; continue; }
      let row: Row = light;
      const fileSig = fs.map(f => [f.category, f.title, f.file_name, f.status, f.sha256]).sort();
      const keyFor = (lid: unknown, ls: unknown) =>
        sha256(JSON.stringify([RULES_VERSION, row.content_hash, lid ?? null, ls ?? null, fileSig, projSig]));
      let prev = latest.get(Number(row.id));
      if (prev?.content_hash === await keyFor(row.linked_project_id, row.link_source)) continue;
      // This PDD needs (re)reviewing: now read its full form and its previous checks.
      reviewsClean = false;
      row = ((await (await rest(`epdd_pdds?select=${PDD_FULL}&id=eq.${light.id}`)).json()) as Row[])[0] ?? light;
      if (prev) prev = { ...prev, ...(((await (await rest(`epdd_reviews?select=verdict,summary,model,checks&id=eq.${prev.id}`)).json()) as Row[])[0] ?? {}) };
      const rv = reviewPdd(row, fs, projects);
      // Keep the automatic link on the row (never over the PMO's own choice),
      // and key the review on the link as it now stands.
      let lid = row.linked_project_id ?? null, ls = row.link_source ?? null;
      if (row.link_source !== "pmo") {
        const auto = rv.linkSource === "auto" ? rv.linked?.id ?? null : null;
        if (auto !== lid || (auto ? "auto" : null) !== ls) {
          lid = auto; ls = auto ? "auto" : null;
          await rest(`epdd_pdds?id=eq.${row.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ linked_project_id: lid, link_source: ls }) });
        }
      }
      const key = await keyFor(lid, ls);
      const same = prev && prev.verdict === rv.verdict && prev.summary === rv.summary &&
        prev.model === RULES_VERSION && canon(prev.checks) === canon(rv.checks);
      if (same) {
        await rest(`epdd_reviews?id=eq.${prev!.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ content_hash: key }) });
      } else {
        const r = await rest("epdd_reviews", { method: "POST", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ pdd_id: row.id, content_hash: key, status: "done", verdict: rv.verdict,
            summary: rv.summary, checks: rv.checks, model: RULES_VERSION, requests_used: 0,
            finished_at: new Date().toISOString() }) });
        if (!r.ok) throw new Error(`save review ${row.id}: ${r.status} ${(await r.text()).slice(0, 200)}`);
        done++;
      }
    }
    return done;
  };

  // ── AI reading of PDDs (phase 4) ─────────────────────────────────────────
  const QUOTE_RE = /quot|offer|proforma|estimate/i;
  let aiClean = false;   // the last AI pass looked at every PDD and found nothing to read now
  const aiSummary = (checks: Check[]) => { const n = checks.filter(c => c.status === "warn").length; return n ? `The AI reading raises ${n} point${n === 1 ? "" : "s"} to look at.` : "The AI reading raises nothing further."; };
  /** A finished reading with the comparison of its quotations as the rules are now. `now`: the PDD lists its papers differently since (`gone`: the numbers of
   *  the files that it does not list any more; `left`: what was not read of those that it lists). */
  const compareAgain = async (pdd: number, review: Row, now?: { key: string; gone: number[]; left: string[] }) => {
    const [[row], [old]] = await Promise.all([`epdd_pdds?select=grand_total,currency,pdd,source_created_at&id=eq.${pdd}`, `epdd_reviews?select=checks&id=eq.${review.id}`].map(async q => await (await rest(q)).json() as Row[]));
    const checks = ((old?.checks as Check[]) ?? []).flatMap(c => now && c.id === "ai_left" ? now.left.length ? [{ ...c, items: now.left }] : []
      : c.id === "ai_quotes" && c.read ? [quotesCheck(row, now ? { ...withoutFiles(c.read as Kept, now.gone), unread: now.left.length > 0 } : c.read as Kept)] : [c]);
    await rest(`epdd_reviews?id=eq.${review.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: toDb({ checks, summary: aiSummary(checks), model: String(review.model).replace(/q\d+$/, `q${RULES}`), ...(now ? { content_hash: now.key } : {}) }) });
  };
  const IS_PAPER = /^(application\/pdf|image\/(png|jpe?g|webp))|wordprocessingml\.document/i, IS_OFFICE = /msword|spreadsheetml|ms-excel/i;
  const shortOf = (f: Row) => String(f.sha256).slice(0, 8);
  /** Files in the slots for quotations first, then the others; each once, up to MAX_QUOTE_FILES. `left`: too many, or too large to be read. */
  const pick = (files: Row[]) => {
    const picked: Row[] = [], left: Row[] = [], first = (f: Row) => Number(QUOTE_RE.test(String(f.title))); let bytes = 0;
    for (const f of [...files].sort((a, b) => first(b) - first(a))) {
      if (picked.some(x => x.sha256 && x.sha256 === f.sha256)) continue;
      if (picked.length >= MAX_QUOTE_FILES || bytes + Number(f.size_bytes ?? 0) > MAX_QUOTE_BYTES) { left.push(f); continue; }
      picked.push(f); bytes += Number(f.size_bytes ?? 0);
    }
    return { picked, left, bytes };
  };
  // background: nobody waits for it, so it leaves a part of the day's limit to people.
  const runAi = async (opts: { onlyId?: number | null; max: number; deadline: number; dry?: boolean; force?: boolean; gemini?: boolean; background?: boolean }): Promise<{ out: Row[]; away?: Missing }> => {
    const out: Row[] = [];
    aiClean = false;
    const bar = opts.gemini ? null : await barred("read", opts.background);
    if (bar) return { out, away: bar };
    // failed: readings that went wrong in the last day; that Claude was unavailable is not one, nor that it refused a file: then it reads on without that.
    // long: PDDs, and forms with their papers, whose answer was too long.
    const failed = new Map<string, number>(), long = new Set<string>();
    for (const r of await (await rest(`ai_usage?select=ref,error&job=eq.read:pdd&ok=eq.false&at=gte.${new Date(Date.now() - 864e5).toISOString()}`)).json() as Row[]) {
      if (!/^(credit|limit|key|busy|down|store|cancelled|file|paper):/.test(String(r.error))) failed.set(String(r.ref), (failed.get(String(r.ref)) ?? 0) + 1);
      if (TOO_LONG.test(String(r.error))) long.add(String(r.ref));
    }
    aiClean = true;
    const pdds = await (await rest(`epdd_pdds?select=id,content_hash,queue,is_history,first_seen_at,slots:pdd->file_slots&queue=neq.removed${opts.onlyId ? `&id=eq.${opts.onlyId}` : ""}&order=queue.asc,is_history.asc,first_seen_at.desc`)).json() as Row[];
    const files = (await all(`epdd_files?select=id,pdd_id,category,title,file_name,status,attempts,storage_path,mime,sha256,size_bytes${opts.onlyId ? `&pdd_id=eq.${opts.onlyId}` : ""}&order=id`))
      .filter(f => !CHARTER.has(String(f.category)));
    // Papers with prices, wherever the requester has put them: what the reading of all papers (daily-check) calls one. A "BOQ" among the annexes is the
    // requester's own list.
    const types = new Map((await all(`epdd_file_readings?select=epdd_file_id,doc_type&doc_type=in.(quotation,comparative_statement,boq)${opts.onlyId ? `&pdd_id=eq.${opts.onlyId}` : ""}&order=epdd_file_id`)).map((r) => [Number(r.epdd_file_id), String(r.doc_type)]));
    const named = (f: Row) => QUOTE_RE.test(String(f.title)) || QUOTE_RE.test(String(f.file_name)), priced = (f: Row) => { const t = types.get(Number(f.id)); return !!t && (t !== "boq" || !/annexure/i.test(String(f.title))); };
    const latest = new Map<number, Row>(), lost = new Map<string, number>();     // lost: failed readings of one form with its papers
    for (const r of await all(`epdd_reviews?select=id,pdd_id,content_hash,status,model,error,created_at&model=like.ai-*${opts.onlyId ? `&pdd_id=eq.${opts.onlyId}` : ""}&order=created_at.desc,id.desc`)) {
      if (!latest.has(Number(r.pdd_id))) latest.set(Number(r.pdd_id), r);
      if (r.status !== "failed") continue;
      lost.set(String(r.content_hash), (lost.get(String(r.content_hash)) ?? 0) + 1);
      if (TOO_LONG.test(String(r.error))) long.add(String(r.content_hash));
    }
    let calls = 0, again = 0;
    for (const light of pdds) {
      if (calls >= opts.max || Date.now() > opts.deadline) { aiClean = false; break; }
      let row: Row = light;
      // Of a PDD that was handed in again the replaced papers are still in the store. Only those that it lists now belong to it.
      const stored = files.filter(f => f.pdd_id === row.id), slots = (row.slots as Row[] | null) ?? [], fs = stored.filter(f => slots.some(s => s.category === f.category && s.title === f.title && s.file === f.file_name));
      if (fs.some(f => f.status === "pending" || (f.status === "failed" && Number(f.attempts) < MAX_FILE_ATTEMPTS))) { aiClean = false; continue; }
      const here = fs.filter(f => f.status === "stored"), readable = here.filter(f => IS_PAPER.test(String(f.mime)) || IS_OFFICE.test(String(f.mime)) || /\.(docx|xlsx?)$/i.test(String(f.file_name)));
      const quoteFiles = [...here.filter(named), ...here.filter(f => !named(f) && priced(f))], nameOf = (f: Row) => String(f.file_name).replace(/^\d+_/, "");
      const { picked, left, bytes } = pick(quoteFiles);
      const keyOf = (files: Row[]) => sha256(JSON.stringify([AI_VERSION, row.content_hash, files.map(f => f.sha256)])), aiKey = await keyOf(picked);
      // "<key>+<file>+<file>": read together with these papers, of which nobody knew what they are. When the daily check calls one of them a quotation, it has
      // been read already.
      const prev = latest.get(Number(row.id)), [was, ...along] = String(prev?.content_hash ?? "").split("+");
      const same = was === aiKey || (along.length > 0 && was === await keyOf(picked.filter(f => !along.includes(shortOf(f)))));
      // Until 2 Jan 2027 the replaced papers were read too (and no Excel files, nor papers in other slots). Such a reading is kept without them.
      const before = same || !prev || !picked.length ? [] : pick(stored.filter(f => f.status === "stored" && named(f) && (IS_PAPER.test(String(f.mime)) || /\.docx$/i.test(String(f.file_name))))).picked;
      const isIn = (f: Row, files: Row[]) => files.some(x => x.sha256 === f.sha256), old = before.length > 0 && was === await keyOf(before) && picked.every(f => isIn(f, before));
      // A finished reading of this same PDD and files. Claude's stays; Gemini's stays until Claude has read the PDD again.
      const have = prev?.status === "done" && (same || old);
      if (!opts.force) {
        if (have && /claude/i.test(String(prev!.model))) {
          // The comparison of the quotations was corrected since (RULES): what Claude read is compared again, without asking it. A few at a time: a function has
          // two seconds of computing time.
          const rules = /:q(\d+)$/.exec(String(prev!.model))?.[1];
          if (old || (rules && Number(rules) !== RULES)) {
            if (again++ >= 25) { aiClean = false; break; }
            await compareAgain(Number(row.id), prev!, old ? { key: aiKey, gone: before.flatMap((f, i) => isIn(f, picked) ? [] : [i + 1]), left: left.map(nameOf) } : undefined);
          }
          continue;
        }
        // Waiting for its next try: the full look every AI_RETRY_MS comes back to it.
        if ((failed.get(String(row.id)) ?? 0) >= AI_TRIES || (lost.get(aiKey) ?? 0) >= AI_TRIES_ALL) continue;
        if (prev && prev.status !== "done" && was === aiKey && Date.now() - Date.parse(String(prev.created_at)) < AI_RETRY_MS) continue;
      }
      // This PDD will be read: now fetch its full form.
      row = ((await (await rest(`epdd_pdds?select=id,pdd_number,project_name,project_type,campus,cost_center,grand_total,currency,pdd,content_hash,queue,is_history,first_seen_at,source_created_at&id=eq.${light.id}`)).json()) as Row[])[0] ?? light;
      // A new PDD's other papers, which daily-check has not looked at yet: a quotation may be among them. Not the PDFs of Annexure B and C, nearly always the
      // requester's business plan and savings.
      const looked = new Set((await all(`epdd_file_readings?select=epdd_file_id&pdd_id=eq.${row.id}&order=epdd_file_id`)).map((r) => Number(r.epdd_file_id)));
      const extra: Row[] = []; let sum = bytes;
      for (const f of readable) {
        const size = Number(f.size_bytes ?? 0), annex = /annexure [bc]/i.test(String(f.title)) && /\.pdf$/i.test(String(f.file_name));
        if (annex || looked.has(Number(f.id)) || quoteFiles.includes(f) || [...picked, ...extra].some(x => x.sha256 && x.sha256 === f.sha256)) continue;
        if (picked.length + extra.length < MAX_QUOTE_FILES && sum + size <= MAX_QUOTE_BYTES) { extra.push(f); sum += size; }
      }
      const aiFiles: AiFile[] = [], shut: string[] = [];     // shut: files that cannot be opened, and why
      for (const f of [...picked, ...extra]) {
        const name = nameOf(f), doc = await openPaper(BUCKET, String(f.storage_path), name, 40_000);
        if ("code" in doc && doc.code === "store") { aiClean = false; return { out, away: doc }; }      // the PDD waits for its quotations
        const fault = "code" in doc ? doc.reason : faultOf(doc);
        if (!fault) aiFiles.push({ ...doc as Doc, title: String(f.title), ...(extra.includes(f) ? { extra: shortOf(f) } : {}) });
        else if (!extra.includes(f)) shut.push(`${name}: ${fault}`);
      }
      calls++;
      const until = opts.deadline + 62_000;      // the PMO is told after this pass, and the function is stopped at 150 s
      const lines = long.has(String(row.id)) || long.has(aiKey) ? FEW_LINES : MAX_LINES, ask = () => readPdd(row, read, until, lines, opts.gemini, opts.background);
      let read = aiFiles, res = await ask();
      // A file that is refused must not cost the reading of the others, nor they that of the PDD itself: the one that Claude names goes; when it names none,
      // those of which nobody knows what they are, and then all.
      while (!res.ok && ["file", "paper"].includes(res.code) && read.length) {
        const one = res.file != null ? read[res.file] : undefined, bad = one ? [one] : read.some(f => f.extra) ? read.filter(f => f.extra) : read, why = one ? `: ${res.reason}` : "";
        shut.push(...bad.filter(f => !f.extra).map(f => f.name + why)); read = read.filter(f => !bad.includes(f)); res = await ask();
      }
      if (!res.ok && isAway(res.code) && res.code !== "slow") { aiClean = false; return { out, away: res }; }      // nothing is noted: the PDD waits for Claude
      if (!res.ok && have && !opts.dry) { aiClean = false; out.push({ id: row.id, pdd: row.pdd_number, error: res.error }); if (opts.onlyId) return { out, away: res }; continue; }   // the older reading stays
      let record: Row;
      if (res.ok) {
        const { checks, dropped } = aiChecks(row, res.data, read, shut.length + left.length > 0, lines);
        if (dropped.length) checks.push({ id: "ai_dropped", group: "AI reading", label: "Readings ignored", status: "info",
          detail: "These answers were missing, or quoted text that is not in the PDD, so they were not used.", items: dropped });
        if (shut.length) checks.push({ id: "ai_shut", group: "AI reading", label: "Files that could not be opened", status: "info",
          detail: "These quotation files could not be opened, so they were not read.", items: shut });
        if (left.length) checks.push({ id: "ai_left", group: "AI reading", label: "Files that were not read", status: "info",
          detail: `At most ${MAX_QUOTE_FILES} quotation files with ${MAX_QUOTE_BYTES / 1048576} MB together are read.`, items: left.map(nameOf) });
        record = { pdd_id: row.id, content_hash: [aiKey, ...read.flatMap(f => f.extra ?? [])].join("+"), status: "done", verdict: null, model: `${AI_VERSION}:${res.model}:q${RULES}`,
          summary: aiSummary(checks), checks, requests_used: 1, finished_at: new Date().toISOString() };
      } else {
        aiClean = false;
        record = { pdd_id: row.id, content_hash: aiKey, status: "failed", verdict: null, model: AI_VERSION,
          summary: (lost.get(aiKey) ?? 0) + 1 < AI_TRIES_ALL ? "The AI reading could not be done this time; it will be tried again." : "The AI reading could not be done.", checks: [], requests_used: 1,
          error: res.error, finished_at: new Date().toISOString() };
      }
      out.push({ id: row.id, pdd: row.pdd_number, files: read.map(f => f.title), ...(opts.dry ? { record, raw: res.ok ? res.data : null } : { status: record.status, summary: record.summary, error: record.error }) });
      if (!opts.dry) {
        const w = await rest("epdd_reviews", { method: "POST", headers: { Prefer: "return=minimal" }, body: toDb(record) });
        if (!w.ok) {      // paid for and lost: it counts as a try, or it would be read again in five minutes, all day long
          const why = `save AI reading ${row.id}: ${w.status} ${(await w.text()).slice(0, 200)}`;
          await logUse({ job: "read:pdd", ref: String(row.id), model: AI_VERSION, ok: false, error: `answer: not saved [${why}]`.slice(0, 250), ms: 0 });
          throw new Error(why);
        }
      }
      if (!res.ok && opts.onlyId) return { out, away: res };
    }
    return { out };
  };

  // ── Telling the PMO (phase 5) ────────────────────────────────────────────
  const ctx: Ctx = { SUPA, SVC, rest };
  const buildNotes = async (rows: Row[]): Promise<PddNote[]> => {
    if (!rows.length) return [];
    const ids = rows.map(r => r.id).join(",");
    const code = new Map<number, Row>(), ai = new Map<number, Row>();
    for (const r of await (await rest(`epdd_reviews?select=pdd_id,model,verdict,summary,checks,created_at&status=eq.done&pdd_id=in.(${ids})&order=created_at.desc`)).json() as Row[]) {
      const m = /^ai-/.test(String(r.model)) ? ai : code;
      if (!m.has(Number(r.pdd_id))) m.set(Number(r.pdd_id), r);
    }
    return rows.map(p => {
      const c = code.get(Number(p.id)), a = ai.get(Number(p.id));
      const cc = (c?.checks as Row[]) || [], ac = (a?.checks as Row[]) || [];
      return {
        id: Number(p.id), pdd_number: String(p.pdd_number ?? p.id), project_name: String(p.project_name ?? ""),
        campus: String(p.campus ?? "No campus"), project_type: String(p.project_type ?? "Type not given"),
        currency: String(p.currency ?? "PKR"), grand_total: p.grand_total, initiated_by: String(p.initiated_by ?? "-"),
        epdd_url: String(p.epdd_url ?? BASE), resubmitted: !!p.changed_at,
        verdict: (c?.verdict as string) ?? null, summary: String(c?.summary ?? "The checks are still running."),
        toFix: cc.filter(x => x.status === "fail").map(x => String(x.label)),
        toLook: [...cc, ...ac].filter(x => x.status === "warn").map(x => String(x.label)),
        ai: a ? String(a.summary ?? "") : null,
      };
    });
  };
  const PDD_COLS = "id,pdd_number,project_name,campus,project_type,currency,grand_total,initiated_by,epdd_url,content_hash,first_seen_at,changed_at,queue,is_history";

  // test: send to the PMO only (no copies), never touches what was announced.
  const runNotify = async (test?: { id: number; send: boolean }) => {
    // What was announced: the form, and when it had come ("<hash>@<time>"), so that a PDD handed in again is announced also when its form is the same. Entries
    // of before 29 Dec 2026 hold the form only: they stand for all that had come until this list was last written.
    const nt = await getState("notified"), arrival = (p: Row) => String(p.changed_at ?? p.first_seen_at);
    const notified = Object.fromEntries(Object.entries(JSON.parse(nt?.value || "{}") as Record<string, string>).map(([id, x]) => [id, x.includes("@") ? x : `${x}@${nt?.updated_at}`]));
    const announced = (p: Row) => { const [hash, at] = (notified[String(p.id)] ?? "").split("@"); return hash === p.content_hash && Date.parse(arrival(p)) <= Date.parse(at); };
    const rows = await (await rest(test ? `epdd_pdds?select=${PDD_COLS}&id=eq.${test.id}`
      : `epdd_pdds?select=${PDD_COLS}&queue=eq.manage&is_history=eq.false`)).json() as Row[];
    const aiOn = (await getState("ai_enabled"))?.value === "on";
    const due: Row[] = [];
    for (const p of rows) {
      if (!test && announced(p)) continue;
      const fs = await (await rest(`epdd_files?select=status,attempts,category&pdd_id=eq.${p.id}`)).json() as Row[];
      const copying = fs.some(f => !CHARTER.has(String(f.category)) && (f.status === "pending" || (f.status === "failed" && Number(f.attempts) < MAX_FILE_ATTEMPTS)));
      if (!test && copying) continue;                                     // files still coming: the review isn't final
      const arrived = Date.parse(arrival(p));
      if (!test && aiOn && Date.now() - arrived < NOTIFY_AI_WAIT_MS) {
        const ai = await (await rest(`epdd_reviews?select=created_at&pdd_id=eq.${p.id}&model=like.ai-*&status=eq.done&order=created_at.desc&limit=1`)).json() as Row[];
        if (!ai[0] || Date.parse(String(ai[0].created_at)) < arrived) continue;   // wait for the AI reading
      }
      const code = await (await rest(`epdd_reviews?select=id&pdd_id=eq.${p.id}&model=like.rules-*&limit=1`)).json() as Row[];
      if (!test && !code.length) continue;
      due.push(p);
    }
    if (!due.length) return { notified: 0 };
    const notes = await buildNotes(due);
    const to = await pmoRecipients(ctx);
    if (test && !test.send) return { preview: newPddEmail(to[0]?.name ?? "PMO", notes), recipients: to.map(r => r.email) };
    const logs: Row[] = [];
    for (const n of notes) {
      const pr = await push(ctx, to.map(r => r.id), {
        title: `${test ? "[Test] " : ""}${n.resubmitted ? "Resubmitted" : "New"} PDD: ${n.pdd_number}`,
        body: `${n.project_name} - ${n.verdict === "needs_changes" ? "needs changes" : n.verdict === "ready" ? "ready for decision" : "checking"}`,
        tag: `epdd-${n.id}`, url: `./?review=${n.id}` });
      logs.push({ channel: "epdd-push", status: (pr as Row)?.sent ? "sent" : "skipped", detail: `${n.pdd_number}${test ? " test" : ""}; ${JSON.stringify(pr).slice(0, 200)}` });
    }
    for (const r of to) {
      const m = newPddEmail(r.name, notes);
      const [res] = await mail([r], `${test ? "[Test] " : ""}${m.subject}`, m.text, m.html, !test);
      logs.push({ recipient_id: r.id, recipient_address: r.email, channel: "epdd-email", status: res.ok ? "sent" : "failed",
        detail: res.ok ? `${notes.map(n => n.pdd_number).join(",")}${test ? " test" : ""}; cc=${res.cc}` : res.error });
    }
    if (!to.length) logs.push({ channel: "epdd-email", status: "skipped", detail: "no active PMO users with email notifications on" });
    await log(ctx, logs);
    if (!test) {
      for (const p of due) notified[String(p.id)] = `${p.content_hash}@${arrival(p)}`;
      await setState("notified", JSON.stringify(notified));
    }
    return { notified: notes.length, logs: logs.map(l => `${l.channel}:${l.status}`) };
  };

  const lastReading = async () => { const r = await rest("epdd_sync_runs?select=started_at&ok=is.true&order=started_at.desc&limit=1"); if (!r.ok) throw new Error(`last reading: HTTP ${r.status}`); return ((await r.json()) as Row[])[0]?.started_at as string | undefined; };
  // Pakistan's clock, read with the UTC getters.
  const here = (t: number) => new Date(t + 5 * 3600_000), dayOf = (t: number) => here(t).toISOString().slice(0, 10);
  /** One push and one e-mail to the PMO (never to PMs, no copies). */
  const tell = async (title: string, short: string, lines: string[], detail: string) => {
    const to = await pmoRecipients(ctx), pr = await push(ctx, to.map(r => r.id), { title, body: short, tag: "epdd-health", url: "./" });
    const logs: Row[] = [{ channel: "epdd-health-push", status: (pr as Row)?.sent ? "sent" : "skipped", detail: JSON.stringify(pr).slice(0, 200) }];
    for (const r of to) {
      const m = healthEmail(r.name, title, lines), [res] = await mail([r], m.subject, m.text, m.html, false);
      logs.push({ recipient_id: r.id, recipient_address: r.email, channel: "epdd-health-email", status: res.ok ? "sent" : "failed", detail: res.ok ? detail : res.error });
    }
    await log(ctx, logs);
  };
  /** Once, when a working day reaches noon and E-PDD has not been read that day. */
  const runHealth = async () => {
    const alert = await getState("alert"), now = here(Date.now()), late = now.getUTCDay() % 6 !== 0 && now.getUTCHours() >= 12 && now.getUTCHours() < 18;
    if (!alert?.value && !late) return;
    const last = await lastReading(), today = !!last && dayOf(Date.parse(last)) === dayOf(Date.now());
    if (today) { if (alert?.value) await setState("alert", null); return; }
    if (alert?.value || !late || !(await setState("alert", new Date().toISOString())).ok) return;      // noted before it is sent: at most once
    const bad = ((await (await rest("epdd_sync_runs?select=started_at,error&ok=is.false&trigger=eq.extension&order=started_at.desc&limit=1")).json()) as Row[])[0];
    const why = bad?.error && dayOf(Date.parse(String(bad.started_at))) === dayOf(Date.now()) ? toAscii(String(bad.error)).slice(0, 300) : "";      // it was read today, but not taken over
    await tell("E-PDD has not been read today", why || "Open Chrome on your computer and sign in to E-PDD. The rest happens by itself.", [
      `New PDDs reach PMO Review through the PMO Sync extension in Chrome on your computer. It has not been able to read E-PDD today${last ? ` (last time: ${pkt(last)})` : ""}.`,
      why ? `The last try ended like this: ${why} Until it is solved, look at Manage PMO Form in E-PDD.`
        : "Open Chrome, sign in to E-PDD, and leave Chrome open. The rest happens by itself; anything that arrived in the meantime comes in with the next reading. If you are signed in already, click the PMO Sync icon at the top of Chrome: it says what it needs. If there is no such icon, open chrome://extensions, switch on Developer mode and load PMO Sync again from its folder. Until then, look at Manage PMO Form in E-PDD.",
    ], `no reading since ${last ? pkt(last) : "the start"}`);
  };
  /** This work itself failed: noted for PMO Review, and the PMO is told when it is the third time in a row. */
  const noteFailure = async (msg: string) => {
    await rest("epdd_sync_runs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ trigger: "checks", ok: false, error: msg, finished_at: new Date().toISOString() }) });
    const n = Number((await getState("fails"))?.value || 0) + 1; await setState("fails", String(n));
    if (n === 3) await tell("New PDDs are not being checked", "They come in from E-PDD, but the portal's checks do not work at the moment.", [
      "New PDDs come in from E-PDD, but the portal cannot fetch their files and check them at the moment. Please tell the person who looks after the portal.",
      `The fault: ${toAscii(msg)} Until it is solved, look at Manage PMO Form in E-PDD.`,
    ], msg.slice(0, 200));
  };

  /** Since when a run is at work; null when none is. `take`: this run begins. Only who changes the lock that it has seen gets it: two that begin in the same
   *  second would read, and tell the PMO, everything twice (2 Jan 2027). */
  const running = async (take = false) => {
    const seen = await getState("lock"), v = seen?.value, now = new Date().toISOString();
    if (v && Date.now() - Date.parse(v) < LOCK_MS) return v;
    if (!take) return null;
    if (!seen) { await setState("lock", now); return null; }
    const mine = await rest(`epdd_state?key=eq.lock&value=${v ? `eq.${encodeURIComponent(v)}` : "is.null"}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ value: now, updated_at: now }) });
    return mine.ok && !((await mine.json()) as Row[]).length ? now : null;
  };

  // Manual one-offs for the PMO: redo one review, preview/run the AI reading.
  const body = await req.json().catch(() => ({})) as { review?: number; ai?: number; dry?: boolean; gemini?: boolean; ai_run?: number;
    notify_preview?: number; notify_test?: number };
  if (reviewerOnly && Object.keys(body ?? {}).some((k) => k !== "review"))
    return json({ error: "PMO only" }, 403);
  if (trigger === "manual" && (body?.review || body?.ai || body?.ai_run || body?.notify_preview || body?.notify_test)) {
    try {
      if (body.notify_preview) return json({ ok: true, ...(await runNotify({ id: Number(body.notify_preview), send: false })) });
      if (body.notify_test) return json({ ok: true, ...(await runNotify({ id: Number(body.notify_test), send: true })) });
      if (body.review) return json({ ok: true, reviewed: await runReviews(Number(body.review), Date.now() + 60_000) });
      const gemini = body.gemini === true && !!body.ai, lock = body.ai_run ? await running() : null;
      if (lock) return json({ skipped: "another run is in progress", since: lock });      // it reads the same PDDs
      return patient(CORS, async () => {
        const r = await runAi(body.ai ? { onlyId: Number(body.ai), max: 1, deadline: Date.now() + 65_000, dry: !!body.dry, force: true, gemini }
          : { max: Math.min(8, Number(body.ai_run) || 1), deadline: Date.now() + 70_000 });
        return r.away && (body.ai || !r.out.length) ? noAnswer(r.away, { gemini }).body : { ok: true, ai: r.out };
      });
    } catch (e) { return json({ ok: false, error: String((e as Error)?.message ?? e).slice(0, 300) }, 500); }
  }

  // One run at a time.
  const lock = await running(true);
  if (lock) return json({ skipped: "another run is in progress", since: lock });

  const stats = { files_stored: 0, files_failed: 0 };
  let reviewed = 0;
  const gate = { review_skipped: false, ai_skipped: false };   // reported in the reply only
  const finish = () => setState("lock", null);

  try {
    // Attachments into the private bucket.
    const fRes = await rest(`epdd_files?status=neq.stored&attempts=lt.${MAX_FILE_ATTEMPTS}&category=not.in.(charter,charter_html)&select=id,pdd_id,category,title,file_name,source_url,attempts&order=id.desc&limit=${MAX_FILES_PER_RUN}`);
    for (const f of (await fRes.json()) as Row[]) {
      if (Date.now() - t0 > TIME_BUDGET_MS) break;
      const patch: Row = { attempts: Number(f.attempts) + 1, fetched_at: new Date().toISOString() };
      try {
        const res = await epddFile(String(f.source_url));
        const ct = (res.headers.get("content-type") ?? "application/octet-stream").split(";")[0].trim();
        if (res.status !== 200) { await res.body?.cancel(); throw new Error(`HTTP ${res.status}`); }
        if (ct === "text/html") { await res.body?.cancel(); throw new Error("the E-PDD portal returned a web page, not the file"); }
        const len = Number(res.headers.get("content-length") ?? 0);
        if (len > MAX_FILE_BYTES) { await res.body?.cancel(); throw new Error(`file too large (${Math.round(len / 1048576)} MB)`); }
        const bytes = new Uint8Array(await res.arrayBuffer());
        const safe = String(f.file_name).replace(/[^A-Za-z0-9._()-]+/g, "_").slice(-150);
        const path = `${f.pdd_id}/${f.category}/${f.id}_${safe}`;
        // Straight into Cloudflare R2 since 27 Oct 2026 (files phase B), so E-PDD copies no longer fill Supabase's 1 GB.
        await putStored(BUCKET, path, bytes, ct);
        Object.assign(patch, { status: "stored", storage_path: path, size_bytes: bytes.length, mime: ct,
                               sha256: await sha256(bytes), error: null });
        stats.files_stored++;
      } catch (e) {
        Object.assign(patch, { status: "failed", error: String((e as Error)?.message ?? e).slice(0, 300) });
        stats.files_failed++;
      }
      await rest(`epdd_files?id=eq.${f.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(patch) });
    }

    // Egress gate (6 Nov 2026): epdd_inputs_sig() is a 32-character fingerprint of everything the reviews depend
    // on (projects, PDD content and links, files, stored reviews). When it equals the fingerprint saved after the
    // last clean pass, nothing can have changed and the full pass (about 2 MB of reads) is skipped.
    const inputsSig = async () => {
      const r = await rest("rpc/epdd_inputs_sig", { method: "POST", body: "{}" });
      return r.ok ? String(await r.json().catch(() => "")) : "";
    };
    const sig = await inputsSig();
    // Reviews last: they need the details and files copied above.
    const reviewKey = `${RULES_VERSION}:${sig}`;
    if (sig && (await getState("review_sig"))?.value === reviewKey) { reviewed = 0; gate.review_skipped = true; }
    else {
      reviewed = await runReviews(null, t0 + TIME_BUDGET_MS + 20_000);
      // Saved only when the pass covered everything and changed nothing, so the next identical state skips it.
      if (sig && reviewsClean && reviewed === 0) await setState("review_sig", reviewKey);
    }
    // Then the AI reading, a few PDDs a run, waiting PDDs first.
    // A run is cut off at 150 s, so no new AI request starts after 70 s, and every one ends at 132 s.
    // Switched on and off by epdd_state 'ai_enabled' ('on'), so it can be paused without a deploy.
    // Same gate, plus a full look at least every AI_RETRY_MS so failed readings are retried on time.
    const aiOn = (await getState("ai_enabled"))?.value === "on";
    let ai: Row[] = [], away = "";
    if (aiOn) {
      const aiKey = `${AI_VERSION}.${RULES}:${sig}`;
      const last = JSON.parse((await getState("ai_scan"))?.value || "{}") as { key?: string; at?: number };
      const paused = Date.parse((await getState("ai_pause"))?.value || "") > Date.now();
      // Who presses "Check now" does not wait for Claude: the timetable reads what is new within 5 minutes.
      if (paused || trigger === "manual" || (sig && last.key === aiKey && Date.now() - Number(last.at || 0) < AI_RETRY_MS)) { gate.ai_skipped = true; if (paused) away = "paused"; }
      else {
        const r: Awaited<ReturnType<typeof runAi>> = await runAi({ max: MAX_AI_PER_RUN, deadline: t0 + 70_000, background: true }).catch(e => { aiClean = false; return { out: [{ error: String(e) }] }; });
        ai = r.out;
        if (sig && aiClean && ai.length === 0) await setState("ai_scan", JSON.stringify({ key: aiKey, at: Date.now() }));
        // Claude is unavailable: asked again in 10 minutes, or in 30 when it is the credit, the key or the day's limit.
        if (r.away) { away = r.away.code; await setState("ai_pause", new Date(Date.now() + (["credit", "key", "limit"].includes(away) ? 30 : 10) * 60_000).toISOString()); }
      }
    }

    // Then tell the PMO about anything new. A failure here never fails the run.
    const note = await runNotify().catch(e => ({ error: String((e as Error)?.message ?? e).slice(0, 200) }));

    await finish();
    if ((await getState("fails"))?.value) {      // well again: PMO Review leaves these rows out from now on
      await rest("epdd_sync_runs?trigger=eq.checks", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ trigger: "checks-over" }) });
      await setState("fails", null);
    }
    await runHealth().catch((e) => console.error("epdd-sync health", e));
    const done = { trigger, ...stats, ...gate, reviewed, ai: ai.length, ...(away ? { claude_unavailable: away } : {}), notify: note, ms: Date.now() - t0 };
    if (trigger === "cron") return json({ ok: true, ...done });
    // A person pressed "Check now". The page in use until 28 Dec 2026 shows `error` as its message, so that it says what is true:
    // the new PDDs come from the PMO's own Chrome. The later page has its own words and ignores it.
    const last = await lastReading().catch(() => undefined);
    return json({ ok: false, done: true, ...done, last_reading: last ?? null,
      error: `E-PDD is read by PMO Sync in the PMO's Chrome, every 30 minutes.${last ? ` Last read ${pkt(last)}.` : ""}` });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 500);
    console.error("epdd-sync", msg);
    await finish();
    await noteFailure(msg).catch((e) => console.error("epdd-sync failure", e));
    await runHealth().catch((e) => console.error("epdd-sync health", e));
    return json({ ok: false, error: msg, ...stats }, 500);
  }
});
