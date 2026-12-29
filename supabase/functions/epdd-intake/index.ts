import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { FILE_GROUPS, FORM, normalise, parseView, receivedAt, sanitise, sha256, text, type Row } from "../epdd-sync/pdd.ts";
import { corsFor, isBackend, refusal, secret } from "../_shared/intakeKey.ts";
import { printable } from "../_shared/printable.ts";
import { fetchStored, putStored } from "../_shared/stored.ts";

/* ─────────────────────────────────────────────────────────────────────────────
   E-PDD INTAKE (28 Dec 2026, PMO): takes what the PMO's own Chrome extension (PMO Sync, tools/ps-sync) reads in the E-PDD
   portal, every 30 minutes while Chrome is open.

   Why: E-PDD lets people in only through Google and a "not a robot" check, so no server can sign in. Until 24 Dec 2026
   epdd-sync lived on a session that was still open; that session ended with the database pause. The PMO's Chrome is signed in
   anyway, so it reads and this function writes. E-PDD itself is never changed: the extension only opens lists and pages.

   Send (header x-ps-key, the same key as ps-intake; verify_jwt is off because the extension has no portal session):
     GET                                     → {ok, ready}
     POST {schema_version: "epdd-lists.v1", manage: [...], status: [...], counts: {manage, status}}
                                             → {ok, count, waiting, fresh, changed, run, want: [{kind, id, url}]}
          manage = Manage PMO Form, status = E-PDD Status, both complete; null when E-PDD does not show that list to the account. Where a
          PDD stands is told by its own status, not by the list: the PMO's account sees in Manage PMO Form only what waits for the PMO, an
          administrator's account sees every PDD there, drafts included (29 Dec 2026).
          want = the pages still missing: "view" (approval history), "print" (the PDD as E-PDD prints it), "file" (an attachment the
          portal could not fetch by itself).
     POST {schema_version: "epdd-pages.v1", run, pages: [{kind: "view" | "print", id, of, html} | {kind, id, failed}]}   → {ok, saved}
     POST ?file=<id>                         the attachment itself, with its content type   → {ok, saved}
     POST {schema_version: "pmo-sync.v1", extension, sites, seen}   how the last reading went, kept in epdd_state (row pmo_sync) to find a fault
          from here   → {ok, lists}: the addresses of the two lists, should E-PDD ever move them (epdd_state, row epdd_lists_at)
   Linking (no key yet): GET ?action=link with the portal sign-in of a PMO member → {ok, key}. The extension's portal.js asks for it on
   the PMO Portal's page, so nobody has to copy the key. Anybody else gets 403.
   Backend only (x-cron-secret), nothing is written: POST ?action=check reads the PDDs the portal already has as if they had just come
   in and answers what would change (everything must be 0); with &as=admin (or &as=status) as if an account had read them that is shown every PDD in Manage PMO Form
   (or in E-PDD Status) and nothing in the other list, with &words=vague as if every PDD on its way said "In Progress". POST ?action=prints cleans the stored print pages again and answers in how
   many the words stay the same, and the names (never the content) of what is left out.

   PRIVACY. An E-PDD record carries the submitter's HR profile (CNIC, birth date, family, address) and approval tokens. The
   extension takes them out before sending; here they are taken out once more. Pages are read and not kept, except the print page,
   which is built anew without anything that could run (_shared/printable.ts).

   SAFETY. A reading that is not complete, that misses many of the known PDDs or shows nothing waiting where several PDDs waited
   (another account), or in which many forms look different although E-PDD did not change them, is refused as a whole. What an older
   reading of a slower computer says of a PDD does not undo a newer one.

   What follows (attachments, checks, AI reading, telling the PMO) is done by epdd-sync, every 5 minutes.
   ───────────────────────────────────────────────────────────────────────────── */

const BASE = "https://pmo.riphah.edu.pk", BUCKET = "epdd-files";
const MAX_BODY = 48 * 1024 * 1024, MAX_WANT = 40, MAX_TRIES = 3, MAX_TRIES_FILE = 6;
const VIEW = /^https:\/\/pmo\.riphah\.edu\.pk\/(?:view-approvedpdd|view-pmoform)\/[\w-]+$/;

type Answer = Record<string, unknown> & { status?: number };
class Refused extends Error {}

const svc = () => { const k = secret("SUPABASE_SERVICE_ROLE_KEY"); return { apikey: k, Authorization: `Bearer ${k}`, "Content-Type": "application/json" }; };
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(`${secret("SUPABASE_URL")}/rest/v1/${path}`, { ...init, headers: { ...svc(), ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`${init.method ?? "GET"} ${path.split("?")[0]} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r;
}
const read = async (path: string) => (await (await rest(path)).json()) as Row[];
const write = (method: string, path: string, body: unknown, prefer = "return=minimal") => rest(path, { method, headers: { Prefer: prefer }, body: JSON.stringify(body) });

/** The record as it is kept in `raw`: the fields of the form, and of the person who submitted it the name, designation, e-mail and unit. */
function keepable(row: Row): Row {
  const r = sanitise(row);
  return Object.fromEntries(Object.entries(r).filter(([k, v]) => k === "user_min" || FORM.has(k) && (v === null || typeof v !== "object")));
}

// Where a PDD stands, by its own words. What three months of readings showed (30 Sep - 24 Dec 2026): every PDD goes to the PMO Reviewer first, then to
// Project Manager, SU Head, Campus Director, PMO, Head PMO. While it waits for the PMO Reviewer it says "PMO Reviewer Approval Pending" (until mid-December
// "In Progress"); afterwards it names the last approval. An approval on the way leaves the time of change alone; handing it in again moves it.
// On 29 Dec 2026 E-PDD said "Manager PMO Approved" for what the whole portal knows as "PMO Approved" (the Deliverables tab goes by it).
const wordsOf = (r: Row) => text(r.status) || text(r.computed_status_text), saidOf = (r: Row) => wordsOf(r).replace(/^manager pmo approved$/i, "PMO Approved"), codeOf = (r: Row) => r.pmoform_status == null ? "" : String(r.pmoform_status);
const notSubmitted = (r: Row) => /^(?:incomplete|draft)\b/i.test(saidOf(r)) || !!r.deleted_at;
const waitsForPmo = (r: Row) => /^pmo (?:reviewer )?(?:approval )?pending\b/i.test(saidOf(r));
const waitsElsewhere = (r: Row) => /\bpending\b/i.test(saidOf(r)) && !waitsForPmo(r);
const passedOn = (r: Row) => ["0", "3", "7"].includes(codeOf(r)) || /\b(?:approved|closed|discarded|rejected|cancell?ed)\b/i.test(saidOf(r));

const approvedBy = (said: unknown) => /\bapproved\b/i.test(String(said ?? "")) && !/^not\b/i.test(String(said));
/** Does it wait for the PMO? listed: it is in Manage PMO Form. wide: this account is shown every PDD, not only those that wait. ex: what the portal knows. */
function waits(row: Row, { listed, wide, ex, sameTime, old }: { listed: boolean; wide: boolean; ex?: Row; sameTime: boolean; old: boolean }) {
  if (waitsForPmo(row)) return true;
  if (notSubmitted(row) || passedOn(row) || waitsElsewhere(row)) return false;
  // Left is "In Progress", which says nothing about the step.
  if (!wide) return listed;
  if (!ex || ex.queue === "removed") return !old;
  return sameTime ? ex.queue === "manage" : !approvedBy(ex.epdd_status);
}

const isList = (v: unknown): v is Row[] => Array.isArray(v) && v.every((r) => r && typeof r === "object" && Number.isInteger(Number((r as Row).id)) && Number((r as Row).id) > 0);

/** Both lists → the portal; null is a list that E-PDD does not show to this account. dry: only say what would change. */
async function takeLists(manage: Row[] | null, status: Row[] | null, dry: boolean) {
  const existing = new Map((await read("epdd_pdds?select=id,content_hash,source_updated_at,epdd_status,epdd_status_code,queue,first_seen_at,last_synced_at")).map((e) => [Number(e.id), e]));
  // A day before the last good reading.
  const before = Date.parse(String((await read("epdd_sync_runs?ok=is.true&select=started_at&order=started_at.desc&limit=1"))[0]?.started_at)) - 864e5;
  const timeOf = (r: Row) => Date.parse(String(r.updated_at ?? "")), knownTime = (e?: Row) => Date.parse(String(e?.source_updated_at ?? ""));
  // A draft is nobody's business yet. One that the portal knows and that was opened again for changes stays, with E-PDD's own word for it.
  const matters = (r: Row) => !notSubmitted(r) || !r.deleted_at && (existing.get(Number(r.id))?.queue ?? "removed") !== "removed";
  // The same PDD in both lists: what Manage PMO Form says counts.
  const incoming = new Map<number, { row: Row; listed: boolean }>();
  for (const r of status ?? []) if (matters(r)) incoming.set(Number(r.id), { row: r, listed: false });
  for (const r of manage ?? []) if (matters(r)) incoming.set(Number(r.id), { row: r, listed: true });
  // Drafts, decided PDDs or such as the portal knows to have gone on, all in Manage PMO Form: this account is shown every PDD there.
  const all = !!manage?.some((r) => { const e = existing.get(Number(r.id)); return notSubmitted(r) || passedOn(r) || e?.queue === "status" && knownTime(e) === timeOf(r); });
  const wide = all || !manage?.length;

  const now = new Date().toISOString(), inserts: Row[] = [], files: Row[] = [], updates: { id: number; patch: Row; changed: boolean }[] = [];
  let odd = 0, waiting = 0;
  for (const [id, { row, listed }] of incoming) {
    const ex = existing.get(id), was = knownTime(ex), is = timeOf(row), sameTime = was === is;
    const queue = waits(row, { listed, wide, ex, sameTime, old: is < before }) ? "manage" : "status";
    // One that E-PDD took back long ago (a test, a PDD withdrawn) and that only this account still sees: it stays away.
    if (queue === "status" && ex?.queue === "removed" && sameTime && Date.now() - Date.parse(String(ex.last_synced_at)) > 5 * 864e5) continue;
    if (queue === "manage") waiting++;
    // Read before the change that is in the portal already: another computer was quicker. Later on, an earlier time is E-PDD's own (a restore).
    if (is < was && Date.now() - Date.parse(String(ex!.last_synced_at)) < 10 * 60_000) continue;
    const clean = keepable(row), pdd = normalise(row), hash = await sha256(JSON.stringify(pdd)), who = clean.user_min as Row;
    const link = String(row.action ?? "").match(/href=\\?"([^"\\]+)/)?.[1]?.trim() ?? "";
    const base: Row = {
      pdd_number: text(row.pdd_number) || null, project_name: pdd.project_name || null, campus: pdd.campus || null,
      initiated_by: text(row.initiatedby) || (who?.name as string) || null, initiated_by_designation: (who?.designation as string) ?? null, initiated_by_email: (who?.email as string) ?? null,
      project_type: pdd.project_type || null, cost_center: pdd.cost_center || null, grand_total: pdd.grand_total, estimated_total: pdd.estimated_total, currency: pdd.currency,
      start_date: pdd.start_date, finish_date: pdd.finish_date, submitted_on: pdd.date, received_at: receivedAt(row.project_receiving),
      // "In Progress" is what some accounts are told of every PDD on its way; the portal may know it better.
      epdd_status: /^in progress$/i.test(saidOf(row)) && ex?.epdd_status && (sameTime || approvedBy(ex.epdd_status)) ? ex.epdd_status : saidOf(row) || ex?.epdd_status || null,
      epdd_status_code: codeOf(row) || null, queue,
      epdd_url: VIEW.test(link) ? link : `${BASE}/view-approvedpdd/${id}`, source_created_at: row.created_at ?? null, source_updated_at: row.updated_at ?? null,
      content_hash: hash, pdd, raw: clean, last_synced_at: now,
    };
    for (const s of pdd.file_slots) if (s.file) {
      const g = FILE_GROUPS.find((x) => x.key === s.category)!;
      files.push({ pdd_id: id, category: s.category, title: s.title, file_name: s.file, source_url: `${BASE}/public/files/${g.folder}/${encodeURIComponent(s.file)}` });
    }
    // A PDD waiting for the PMO also gets its print page, so the portal can always print it.
    if (queue === "manage") files.push({ pdd_id: id, category: "charter_html", title: "PDD print page", file_name: `${base.pdd_number || id}.html`, source_url: `${BASE}/pdd-dataprint/${id}` });

    // New to the portal, but last changed well before its last good reading: it was only out of that account's sight. That is history, not news.
    if (!ex) { inserts.push({ id, ...base, is_history: existing.size === 0 || queue === "status" && is < before, detail_needed: true, first_seen_at: now }); continue; }
    // Another form at the same time of change is not a change: this list tells it differently. The form in the portal stays. Nor does a PDD come back to
    // the PMO, or lose its last approval, without a new time of change. A few of these are E-PDD's own business, many are a list that says something else.
    const differs = ex.content_hash !== hash, changed = differs && !sameTime;
    if (sameTime && (differs || ex.queue === "status" && queue === "manage" || ex.epdd_status_code === "3" && codeOf(row) !== "3")) odd++;
    if (!changed && sameTime && ex.epdd_status === base.epdd_status && ex.queue === queue) continue;     // nothing new: the row is left alone
    // changed_at says when it was handed in again; an approval on the way that changes the form (the recommended cost) is not that.
    const patch: Row = { ...(differs && sameTime ? { epdd_status: base.epdd_status, epdd_status_code: base.epdd_status_code, queue, received_at: base.received_at, last_synced_at: now } : base), detail_needed: true };
    // Back in Manage PMO Form with new content (a resubmission), or returned there from the status list: it is new work for the PMO,
    // so it counts as unread again (badge, push and email), even if it was one of the PDDs present at launch. One that was only out of
    // sight (another account had read) and is back as it was is not new.
    if (queue === "manage" && (changed || ex.queue !== "manage" && !(ex.queue === "removed" && sameTime))) Object.assign(patch, { seen_at: null, seen_by: null, is_history: false, changed_at: now });
    updates.push({ id, patch, changed });
  }

  // Only what waits was shown, and not what became of the others: then nothing is known about those, and one that waits no longer is just not waiting.
  const partly = !status && !all;
  // A PDD that was closed is shown to some accounts and not to others: that it is missing says nothing.
  const known = [...existing.values()].filter((e) => e.queue !== "removed" && !(e.queue === "status" && (partly || e.epdd_status_code === "7"))), gone = known.filter((e) => !incoming.has(Number(e.id))).map((e) => Number(e.id));
  const many = (n: number) => n > Math.max(5, Math.ceil(known.length / 10));
  const said = { count: incoming.size, waiting, fresh: inserts.length, changed: updates.length };
  if (dry) return { ...said, gone: gone.length, odd, all, want: [] as Row[] };
  const signIn = "Please sign in to E-PDD with the PMO's own account.";
  if (!incoming.size && existing.size) throw new Refused(`E-PDD showed this account no PDDs. ${signIn}`);
  // Without Manage PMO Form, and with a second list that is not one of all PDDs, what waits would be missing and nobody would know.
  if (!manage && !waiting && !status?.some(notSubmitted)) throw new Refused(`E-PDD does not show this account which PDDs wait for the PMO (Manage PMO Form). ${signIn}`);
  // One that came in less than two days ago may go again: what a reading with a wrong account added must not shut the right one out.
  const longKnown = known.filter((e) => !incoming.has(Number(e.id)) && Date.now() - Date.parse(String(e.first_seen_at)) > 2 * 864e5);
  if (many(longKnown.length)) throw new Refused(`E-PDD showed ${incoming.size} PDDs, but the portal knows ${known.length}. ${signIn}`);
  // The account of somebody else may see the whole status list and an empty Manage PMO Form. When it says so for two days, it is believed.
  const lost = known.filter((e) => e.queue === "manage" && !incoming.has(Number(e.id))).length;
  if (!waiting && lost > (manage ? 1 : 0) && !(await saidForTwoDays()))
    throw new Refused(`E-PDD showed nothing waiting for the PMO, but ${lost} ${lost === 1 ? "PDD was" : "PDDs were"} waiting. ${signIn}`);
  if (many(odd)) throw new Refused("The PDDs in E-PDD look different from before, so nothing was changed in the portal. Please tell the person who looks after the portal.");

  for (const { id, patch, changed } of updates) {
    if (changed) {
      // A resubmission changes the printed PDD: fetch the print page again, and label a PDF printed from the old version as such.
      await write("PATCH", `epdd_files?pdd_id=eq.${id}&category=eq.charter_html`, { status: "pending", attempts: 0 });
      await write("PATCH", `epdd_files?pdd_id=eq.${id}&category=eq.charter`, { title: "PDD charter (PDF, earlier version)" });
    }
    await write("PATCH", `epdd_pdds?id=eq.${id}`, patch);
  }
  // Two computers may send at the same moment: the first one's row stays.
  if (inserts.length) await write("POST", "epdd_pdds?on_conflict=id", inserts, "resolution=ignore-duplicates,return=minimal");
  if (gone.length) await write("PATCH", `epdd_pdds?id=in.(${gone.join(",")})`, { queue: partly ? "status" : "removed", last_synced_at: now });
  if (files.length) await write("POST", "epdd_files?on_conflict=pdd_id,category,title,file_name", files, "resolution=ignore-duplicates,return=minimal");
  return { ...said, gone: gone.length, odd, all, want: await wanted() };
}

/** Has an empty Manage PMO Form been refused for two days, without a good reading in between? */
async function saidForTwoDays() {
  const good = (await read("epdd_sync_runs?ok=is.true&select=started_at&order=started_at.desc&limit=1"))[0]?.started_at;
  const first = (await read(`epdd_sync_runs?ok=is.false&error=like.E-PDD%20showed%20nothing%20waiting*${good ? `&started_at=gt.${encodeURIComponent(String(good))}` : ""}&select=started_at&order=started_at.asc&limit=1`))[0]?.started_at;
  return !!first && Date.now() - Date.parse(String(first)) > 2 * 864e5;
}

/** What the extension should open next, the PDDs waiting for the PMO first. */
async function wanted(): Promise<Row[]> {
  const views = await read(`epdd_pdds?detail_needed=is.true&queue=neq.removed&select=id,epdd_url,source_updated_at&order=is_history.asc,first_seen_at.desc&limit=${MAX_WANT}`);
  const prints = await read(`epdd_files?category=eq.charter_html&status=neq.stored&attempts=lt.${MAX_TRIES}&select=id,source_url&order=id.desc&limit=${MAX_WANT}`);
  const files = await read(`epdd_files?category=not.in.(charter,charter_html)&status=eq.failed&attempts=lt.${MAX_TRIES_FILE}&select=id,source_url&order=id.desc&limit=10`);
  return [...views.map((v) => ({ kind: "view", id: v.id, of: v.source_updated_at, url: v.epdd_url })), ...prints.map((f) => ({ kind: "print", id: f.id, url: f.source_url })), ...files.map((f) => ({ kind: "file", id: f.id, url: f.source_url }))];
}

const fileRow = async (id: number, only: string) => (await read(`epdd_files?id=eq.${id}&${only}&status=neq.stored&select=id,pdd_id,category,file_name,attempts`))[0];
async function keepFile(f: Row, bytes: Uint8Array, mime: string) {
  const safe = String(f.file_name).replace(/[^A-Za-z0-9._()-]+/g, "_").slice(-150), path = `${f.pdd_id}/${f.category}/${f.id}_${safe}`;
  await putStored(BUCKET, path, bytes, mime === "text/html" ? "text/html; charset=utf-8" : mime);
  await write("PATCH", `epdd_files?id=eq.${f.id}`, { status: "stored", storage_path: path, size_bytes: bytes.length, mime, sha256: await sha256(bytes), error: null, attempts: Number(f.attempts) + 1, fetched_at: new Date().toISOString() });
}
const notKept = (f: Row, why: string) => write("PATCH", `epdd_files?id=eq.${f.id}`, { status: "failed", attempts: Number(f.attempts) + 1, error: why.slice(0, 300), fetched_at: new Date().toISOString() });

async function takePages(pages: Row[]) {
  let views = 0, prints = 0, failed = 0;
  for (const p of pages.slice(0, 100)) {
    const id = Number(p.id), html = typeof p.html === "string" ? p.html : ""; if (!(id > 0)) continue;
    if (p.kind === "view") {
      if (!/su_head_name|Approval History/i.test(html)) { failed++; continue; }       // not the page asked for: it is asked for again next time
      const v = parseView(html), patch: Row = { approvals: v.approvals, detail_needed: false, detail_synced_at: new Date().toISOString() };
      if (v.su_head) patch.su_head = v.su_head;
      if (v.project_type) patch.project_type = v.project_type;
      // of: the version the page was asked for. When E-PDD changed the PDD since, the page is asked for again.
      await write("PATCH", `epdd_pdds?id=eq.${id}&detail_needed=is.true${typeof p.of === "string" ? `&source_updated_at=eq.${encodeURIComponent(p.of)}` : ""}`, patch); views++;
    } else if (p.kind === "print") {
      const f = await fileRow(id, "category=eq.charter_html"); if (!f) continue;
      const page = printable(html, BASE);                                              // only what can be read and printed, nothing that runs
      if (/PROJECT DESCRIPTION DOCUMENT/i.test(page)) { await keepFile(f, new TextEncoder().encode(page), "text/html"); prints++; }
      else { await notKept(f, String(p.failed ?? "the print page did not contain the PDD")); failed++; }
    } else if (p.kind === "file" && p.failed) {
      const f = await fileRow(id, "category=not.in.(charter,charter_html)"); if (f) { await notKept(f, String(p.failed)); failed++; }
    }
  }
  return { views, prints, failed };
}

/** Adds to the counts of the reading these pages belong to. */
async function note(run: number, views: number, stored: number, failed: number) {
  if (!(run > 0) || !(views + stored + failed)) return;
  const r = (await read(`epdd_sync_runs?id=eq.${run}&trigger=eq.extension&select=details_read,files_stored,files_failed`))[0];
  if (r) await write("PATCH", `epdd_sync_runs?id=eq.${run}`, { details_read: Number(r.details_read ?? 0) + views, files_stored: Number(r.files_stored ?? 0) + stored, files_failed: Number(r.files_failed ?? 0) + failed });
}

const keepState = (key: string, value: unknown) => write("POST", "epdd_state?on_conflict=key", { key, value: JSON.stringify(value), updated_at: new Date().toISOString() }, "resolution=merge-duplicates,return=minimal");
/** How the last reading went, in the extension's own words, and what each list held: only counts, page names and states. To find a fault from here. */
async function wentLike(b: Row): Promise<Answer> {
  const short = JSON.stringify({ extension: b.extension, sites: b.sites, seen: b.seen });
  await keepState("pmo_sync", short.length > 20_000 ? { extension: b.extension, long: short.length } : JSON.parse(short));
  const at = JSON.parse(String((await read("epdd_state?key=eq.epdd_lists_at&select=value"))[0]?.value || "null"));
  return { ok: true, ...(at ? { lists: at } : {}) };
}
/** A list in short: how many of each status, and the fields of the form that none of its PDDs has. */
function inShort(l: Row[] | null) {
  if (!l) return null;
  const by: Record<string, number> = {}, has = new Set(l.flatMap((r) => Object.keys(r)));
  for (const r of l) { const k = `${codeOf(r) || "-"} ${wordsOf(r) || "-"}`.slice(0, 80); by[k] = (by[k] ?? 0) + 1; }
  return { n: l.length, by, without: l.length ? [...FORM].filter((k) => !has.has(k)) : [] };
}

async function lists(b: Row): Promise<Answer> {
  const counts = (b.counts ?? {}) as Row, whole = (l: unknown, n: unknown) => l === null && n === null || isList(l) && Number(n) === l.length;
  if (!whole(b.manage, counts.manage) || !whole(b.status, counts.status) || !b.manage && !b.status) return { status: 422, error: "The E-PDD lists did not arrive complete." };
  const manage = b.manage as Row[] | null, status = b.status as Row[] | null;
  await keepState("epdd_lists", { manage: inShort(manage), status: inShort(status) }).catch(() => {});
  const run = ((await (await write("POST", "epdd_sync_runs", { trigger: "extension" }, "return=representation")).json()) as Row[])[0]?.id;
  const finish = (patch: Row) => write("PATCH", `epdd_sync_runs?id=eq.${run}`, { ...patch, finished_at: new Date().toISOString() });
  try {
    const { gone: _g, odd: _o, ...said } = await takeLists(manage, status, false);
    await finish({ ok: true, listed: said.count, new_count: said.fresh, updated_count: said.changed, details_read: 0, files_stored: 0, files_failed: 0 });
    return { ok: true, run, ...said };
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    await finish({ ok: false, error: why.slice(0, 500) }).catch(() => {});
    if (e instanceof Refused) return { status: 409, error: why };
    throw e;
  }
}

/** The key for the extension in the Chrome of a signed-in PMO member. The key only lets data in. */
async function link(req: Request): Promise<Answer> {
  const pass = req.headers.get("authorization") ?? "", key = secret("PS_INTAKE_KEY");
  if (!/^Bearer \S{20,}$/.test(pass)) return { status: 401, error: "Sign in to the PMO Portal first." };
  const r = await fetch(`${secret("SUPABASE_URL")}/rest/v1/rpc/is_pmo`, { method: "POST", body: "{}", headers: { apikey: secret("SUPABASE_ANON_KEY"), Authorization: pass, "Content-Type": "application/json" } });
  if (r.status >= 500) { void r.body?.cancel(); return { status: 503, error: "The PMO Portal could not check your sign-in just now." }; }      // the extension asks again in a while
  if (!r.ok || (await r.json().catch(() => null)) !== true) return { status: 403, error: "Only the PMO can link this extension." };
  return key.length < 16 ? { status: 503, error: "The intake key is not set yet." } : { ok: true, key };
}

async function file(id: number, req: Request): Promise<Answer> {
  const f = id > 0 ? await fileRow(id, "category=not.in.(charter,charter_html)") : null;
  if (!f) return { ok: true, saved: 0 };                                                // stored meanwhile
  const mime = (req.headers.get("content-type") ?? "application/octet-stream").split(";")[0].trim().toLowerCase(), bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || mime === "text/html") { await notKept(f, "E-PDD returned a web page, not the file"); return { ok: true, saved: 0 }; }
  await keepFile(f, bytes, mime);
  await note(Number(new URL(req.url).searchParams.get("run")), 0, 1, 0);
  return { ok: true, saved: 1 };
}

/** The stored print pages, cleaned once more, only to look: do all their words stay, and what is left out? */
async function prints(): Promise<Answer> {
  const said = (h: string) => h.replace(/<(script|style|title)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]*>/g, " ").replace(/&lt;/g, "<").replace(/\s+/g, " ").trim();
  const left_out: Record<string, number> = {}, differ: Row[] = []; let pages = 0, same = 0, missing = 0;
  for (const f of await read("epdd_files?category=eq.charter_html&status=eq.stored&select=id,storage_path&order=id")) {
    const r = await fetchStored(BUCKET, String(f.storage_path)); if (!r) { missing++; continue; }
    const before = await r.text(), a = said(before), b = said(printable(before, BASE, left_out)); pages++;
    if (a === b) same++; else differ.push({ id: f.id, before: a.length, after: b.length });
  }
  return { ok: true, pages, same, missing, differ, left_out };
}

Deno.serve(async (req) => {
  const reply = (b: Answer) => { const { status = 200, ...rest } = b; return new Response(JSON.stringify(rest), { status, headers: { ...corsFor(req), "content-type": "application/json", "cache-control": "no-store" } }); };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsFor(req) });
  try {
    const url = new URL(req.url);
    if (["check", "prints"].includes(url.searchParams.get("action") ?? "")) {
      if (!(await isBackend(req))) return reply({ status: 401, error: "Unauthorized" });
      if (url.searchParams.get("action") === "prints") return reply(await prints());
      const rows = await read("epdd_pdds?select=queue,raw&queue=neq.removed"), of = (q: string) => rows.filter((r) => r.queue === q).map((r) => r.raw as Row);
      const as = url.searchParams.get("as"), every = rows.map((r) => r.raw as Row).map((r) => url.searchParams.get("words") === "vague" && codeOf(r) === "2" ? { ...r, status: "In Progress" } : r);
      return reply({ ok: true, would: await (as === "admin" ? takeLists(every, null, true) : as === "status" ? takeLists(null, every, true) : takeLists(of("manage"), of("status"), true)) });
    }
    if (req.method === "GET" && url.searchParams.get("action") === "link") return reply(await link(req));
    const no = await refusal(req); if (no) return reply(no);
    if (req.method === "GET") return reply({ ok: true, ready: true });
    if (req.method !== "POST") return reply({ status: 405, error: "Send with POST." });
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return reply({ status: 413, error: "This is over 48 MB." });
    if (url.searchParams.has("file")) return reply(await file(Number(url.searchParams.get("file")), req));
    const b = await req.json().catch(() => null) as Row | null;
    if (b?.schema_version === "pmo-sync.v1") return reply(await wentLike(b));
    if (b?.schema_version === "epdd-lists.v1") return reply(await lists(b));
    if (b?.schema_version === "epdd-pages.v1" && Array.isArray(b.pages)) {
      const n = await takePages(b.pages as Row[]);
      await note(Number(b.run), n.views, n.prints, n.failed);
      return reply({ ok: true, saved: n.views + n.prints });
    }
    return reply({ status: 422, error: "This version of the extension is out of date. Please install the new one." });
  } catch (e) {
    console.error("epdd-intake", e instanceof Error ? e.message : e);
    return reply({ status: 500, error: "The PMO Portal could not save this. It is sent again at the next reading." });
  }
});
