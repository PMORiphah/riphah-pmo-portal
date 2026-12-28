// PS Dashboard intake (23 Dec 2026, PMO): receives what the PMO's own Chrome extension (PMO Sync, tools/ps-sync) sends from
// the PS Dashboard (project figures from SAP). It keeps every snapshot and lays the full report out in sap_projects (SAP's
// figures beside the portal's) and sap_breakdowns (PS's own summary tables). Nothing here changes a project.
//
// Send:  POST (or PUT) https://<project>.supabase.co/functions/v1/ps-intake   any body: JSON, text, HTML, CSV, a file or a form
//        with the key PS_INTAKE_KEY (edge secret, entered by the PMO in Supabase) as  x-ps-key: <key>  or  Authorization: Bearer <key>,
//        never in the address (addresses are written to logs).
//        GET with the key answers "ready", when the last snapshot came, and how the extension should work: every (minutes
//        between readings) and fresh (after how many minutes it asks PS for new figures when PS shows a stored copy; 0 = not now,
//        because PS did so a short while ago for this or another Chrome).
// Read:  only with x-cron-secret (the backend's own secret, from Vault):  ?action=list | outline&id= | read&id=&offset=&limit= | ingest&id= |
//        reread&id=<page copy, or unread>&with=<report>: how page.ts reads a stored page, and where that differs from a stored report
//        There is no way to read a snapshot with the sending key.
// The extension sends one kind of JSON since version 2.0 (28 Dec 2026):
//   ps-page.v2   {html}: the report page as PS sends it, without scripts and sign-in details. It is read here (page.ts), kept as
//                ps-table.v2 and answered with {ok, state: staged | unchanged, count, changed, date, mode, every, fresh}. A page that cannot be read is
//                kept as unread.html and refused with the reason and unread: true.
// Version 1.1 sent two others, still taken and confirmed with {ok, state, accepted_count, snapshot_id}:
//   ps-table.v2  the report: one row per project, amounts as exact decimal text; an amount PS shows only shortened is null,
//                with what PS shows in  shown  (so a rounded figure can never be mistaken for an exact one)
//   ps-page.v1   a copy of the report page without sign-in details, to find where PS keeps the full figures
// verify_jwt is off because the extension has no portal session; the key is checked here, and with no key set
// (or one under 16 characters) every send is refused.
// Snapshots live in the private R2 bucket under ps-intake/, outside r2_objects, so the files clean-up never touches them.
import { AwsClient } from "npm:aws4fetch@1.0.20";
import { corsFor, hex, isBackend, refusal, secret as env } from "../_shared/intakeKey.ts";
import { readPage, type Report } from "./page.ts";

const EVERY = 30, FRESH = 120;      // minutes, told to the extension with every "ready"
const MAX = 40 * 1024 * 1024, KEEP_IN_INDEX = 500;
const aws = new AwsClient({ accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY"), service: "s3", region: "auto" });
const at = (path: string) => `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${encodeURIComponent(env("R2_BUCKET"))}/ps-intake/${path.split("/").map(encodeURIComponent).join("/")}`;

type Entry = { id: string; at: string; bytes: number; type: string; sha256: string; parts?: { name: string; file: string | null; type: string; bytes: number; path: string }[]; path: string; from: string | null; test?: boolean; schema?: string; scope?: string | null; count?: number; rounded?: number; snapshot_id?: string; captured_at?: string; mode?: string; seen_at?: string; live_at?: string };

async function get(path: string): Promise<Response | null> {
  const r = await aws.fetch(at(path));
  if (r.ok) return r;
  await r.body?.cancel();
  if (r.status === 404) return null;
  throw new Error(`storage read ${r.status}`);
}
async function put(path: string, body: Uint8Array | string, type: string) {
  const r = await aws.fetch(at(path), { method: "PUT", body: body as unknown as BodyInit, headers: { "content-type": type } });
  if (!r.ok) { await r.body?.cancel(); throw new Error(`storage write ${r.status}`); }
  await r.body?.cancel();
}
const index = async (): Promise<Entry[]> => { const r = await get("index.json"); return r ? await r.json() : []; };

const EXT: [RegExp, string][] = [[/json/, "json"], [/html/, "html"], [/csv/, "csv"], [/xml/, "xml"], [/pdf/, "pdf"], [/png/, "png"], [/jpe?g/, "jpg"], [/spreadsheet|excel/, "xlsx"], [/zip/, "zip"], [/^text\//, "txt"]];
const extOf = (type: string, name?: string | null) => (name && /\.([a-z0-9]{1,6})$/i.exec(name)?.[1]?.toLowerCase()) || EXT.find(([r]) => r.test(type))?.[1] || "bin";

// ── the extension's snapshots ──
const MONEY = ["total_budget", "released_budget", "commitment", "expenditure", "available_budget"];
type Snap = Record<string, unknown> & { schema_version: string; snapshot_id: string; record_count: number; fiscal_year: string | null };
function wrong(s: Snap): string | null {
  if (s.source !== "riphah-ps" || !/^[0-9a-f]{64}$/.test(s.snapshot_id ?? "")) return "The snapshot has no valid source or ID.";
  if (!(s.fiscal_year === null || /^20\d\d-\d\d$/.test(s.fiscal_year))) return "The fiscal year is not valid.";
  if (s.schema_version === "ps-page.v1") return typeof (s.page as { html?: unknown } | null)?.html === "string" ? null : "The page copy is empty.";
  const rows = s.projects as Record<string, unknown>[];
  if (s.currency !== "PKR") return "Only PKR figures are accepted.";
  if (!Array.isArray(rows) || !rows.length || rows.length !== s.record_count) return "The number of projects does not match.";
  const seen = new Set<string>();
  for (const p of rows) {
    const id = String(p?.project_id ?? "").trim().toUpperCase();
    if (!id || seen.has(id)) return `A project ID is missing or repeated (${id || "row " + (seen.size + 1)}).`;
    seen.add(id);
    for (const k of MONEY) {
      const v = p[k], shown = (p.shown as Record<string, unknown> | undefined)?.[k];
      if (!(typeof v === "string" && /^-?\d{1,28}(\.\d{1,8})?$/.test(v)) && !(v === null && typeof shown === "string")) return `${id}: ${k} is not a valid amount.`;
    }
  }
  return null;
}

// Lays the full-portfolio report out in the portal (sap_ingest, migrations 20261223_sap_projects.sql and
// 20261228_sap_all_projects.sql), for SAP Check and All Projects. A failure here never loses the snapshot: it stays in the
// inbox and is laid out with the next sync, or with ?action=ingest&id=.
async function rpc(name: string, body: unknown) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${name} ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}
async function toPortal(s: Snap, id: string): Promise<Record<string, unknown>> {
  if (s.schema_version !== "ps-table.v2" || s.fiscal_year !== null) return { skipped: "only the full report is laid out" };
  const rep = s.report as { mode?: string; date_label?: string } | undefined;
  try { return await rpc("sap_ingest", { p: { id, captured_at: s.captured_at, report_date: rep?.date_label ?? null, report_mode: rep?.mode ?? null, projects: s.projects, breakdowns: s.breakdowns ?? [] } }); }
  catch (e) {
    const why = e instanceof Error ? e.message : String(e), few = /only (\d+) projects/.exec(why)?.[1]; console.error("sap_ingest", why);
    // What the database refuses for good (sap_ingest's own guards) is told as such; anything else is tried again.
    if (few) return { refused: `PS showed only ${few} projects, not the whole portfolio. Sign in to PS with the account that sees them all.` };
    if (/rounded or missing/.test(why)) return { refused: "PS shows an amount shortened or left out, so nothing was taken over. Please tell the person who looks after the PMO Portal." };
    return { error: "The figures are kept, but could not be laid out in the portal yet." };
  }
}

// Shape of a JSON value without its contents: keys, types, how many rows.
function outline(v: unknown, depth = 0): unknown {
  if (Array.isArray(v)) {
    if (!v.length) return "[] empty";
    const objs = v.filter((x) => x && typeof x === "object" && !Array.isArray(x)) as Record<string, unknown>[];
    if (objs.length && depth < 7) { const m: Record<string, unknown> = {}; for (const o of objs.slice(0, 200)) for (const k of Object.keys(o)) if (m[k] == null) m[k] = o[k]; return { rows: v.length, each: outline(m, depth + 1) }; }
    return { rows: v.length, each: depth < 7 ? outline(v[0], depth + 1) : typeof v[0] };
  }
  if (v && typeof v === "object") {
    if (depth >= 7) return "{…}";
    const keys = Object.keys(v); const o: Record<string, unknown> = {};
    for (const k of keys.slice(0, 150)) o[k] = outline((v as Record<string, unknown>)[k], depth + 1);
    if (keys.length > 150) o["…"] = `${keys.length - 150} more keys`;
    return o;
  }
  return v === null ? "null" : typeof v === "string" ? `text(${v.length})` : typeof v;
}

/** Keeps a checked snapshot and lays it out, unless PS shows exactly what it showed the last time. */
async function keep(snap: Snap, bytes: Uint8Array, type: string, list: Entry[], test: boolean): Promise<Record<string, unknown>> {
  const why = wrong(snap); if (why) return { status: 422, error: why };
  const done = (state: string, id: string) => ({ ok: true, state, accepted_count: snap.record_count, snapshot_id: snap.snapshot_id, id });
  // Compared with the latest of the same kind and scope, so a change there and back is kept as a change.
  const prev = list.find((x) => !x.test && x.schema === snap.schema_version && x.scope === snap.fiscal_year);
  const live_at = (snap.report as { mode?: string } | undefined)?.mode === "live" ? new Date().toISOString() : prev?.live_at;      // when PS last loaded its report anew
  if (!test && prev?.snapshot_id === snap.snapshot_id) {
    Object.assign(prev, { seen_at: new Date().toISOString(), live_at }); await put("index.json", JSON.stringify(list), "application/json");
    // PS has not moved, but the portal may still miss something of this snapshot (sap_seen answers true): lay it out once more.
    // Before the migration of 28 Dec there is only sap_same, which just notes that PS was read again.
    const lay = await rpc("sap_seen", { p_id: prev.id }).catch(() => rpc("sap_same", { p_id: prev.id })).catch(() => "away");
    return { ...done("unchanged", prev.id), live_at, ...(lay === "away" ? { portal: { error: "The portal's database did not answer." } } : lay ? { portal: await toPortal(snap, prev.id) } : {}) };
  }
  const now = new Date(), id = `${now.toISOString().replace(/[-:]/g, "").slice(0, 15)}-${crypto.randomUUID().slice(0, 8)}`, rep = snap.report as { mode?: string } | undefined;
  const entry: Entry = { id, at: now.toISOString(), bytes: bytes.length, type, sha256: await hex(bytes), path: `${id}/${snap.schema_version}.json`, from: null, schema: snap.schema_version, scope: snap.fiscal_year,
    count: snap.record_count, rounded: Number(snap.rounded) || 0, snapshot_id: snap.snapshot_id, captured_at: String(snap.captured_at ?? ""), mode: rep?.mode, live_at, ...(test ? { test } : {}) };
  await put(entry.path, bytes, type);
  await put("index.json", JSON.stringify([entry, ...list].slice(0, KEEP_IN_INDEX)), "application/json");
  return { ...done("staged", id), live_at, ...(test ? {} : { portal: await toPortal(snap, id) }) };
}

/** The report page itself (extension 2.0 and later): read here, then kept like a snapshot. The time is the portal's own. */
async function takePage(v: Snap, test: boolean): Promise<Record<string, unknown>> {
  const html = typeof v.html === "string" ? v.html : "";
  if (html.length < 500) return { status: 422, error: "The copy of the PS page was empty." };
  let r: Report;
  try { r = readPage(html); }
  catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    console.error("ps page not read:", why);
    await put("unread.html", html, "text/html; charset=utf-8").catch(() => {});
    return { status: 422, error: `The PS report could not be read. ${why}`, unread: true };
  }
  const { projects, breakdowns, report, rounded, unreadable } = r, head = { schema_version: "ps-table.v2", source: "riphah-ps", fiscal_year: null, currency: "PKR" };
  const snapshot_id = await hex(new TextEncoder().encode(JSON.stringify([head.schema_version, head.fiscal_year, head.currency, projects, breakdowns])));
  const snap = { ...head, extension: String(v.extension ?? "").slice(0, 20), captured_at: new Date().toISOString(), report, record_count: projects.length, rounded, unreadable, projects, breakdowns, snapshot_id } as unknown as Snap;
  const kept = await keep(snap, new TextEncoder().encode(JSON.stringify(snap)), "application/json", await index(), test);
  if (!kept.ok) return kept;
  const portal = kept.portal as Record<string, unknown> | undefined, fresh = Date.now() - Date.parse(String(kept.live_at)) < FRESH * 60_000 ? 0 : FRESH;
  const said = { ok: true, state: kept.state, count: projects.length, changed: Number(portal?.changed) || 0, date: report.date_label, mode: report.mode, rounded, every: EVERY, fresh, ...(portal ? { portal } : {}) };
  if (portal?.refused) return { ...said, ok: false, status: 422, error: portal.refused };       // the window says why; the portal keeps its figures
  if (portal?.error) return { ...said, ok: false, status: 503, error: portal.error };           // tried again in a few minutes
  return said;
}

async function store(req: Request, test: boolean): Promise<Record<string, unknown>> {
  const declared = +(req.headers.get("content-length") ?? 0);
  if (declared > MAX) return { status: 413, error: "The snapshot is over 40 MB." };
  const type = (req.headers.get("content-type") ?? "application/octet-stream").toLowerCase();
  const bytes = new Uint8Array(await req.clone().arrayBuffer());
  if (!bytes.length) return { status: 400, error: "The snapshot was empty." };
  if (bytes.length > MAX) return { status: 413, error: "The snapshot is over 40 MB." };
  const sha256 = await hex(bytes), list = await index();
  let snap: Snap | null = null;
  if (/json/.test(type)) { try { const v = JSON.parse(new TextDecoder().decode(bytes)); if (/^ps-(table|page)\.v\d$/.test(v?.schema_version ?? "")) snap = v; } catch { return { status: 400, error: "The snapshot is not valid JSON." }; } }
  if (snap?.schema_version === "ps-page.v2") return await takePage(snap, test);
  if (snap) {
    if (!["ps-table.v2", "ps-page.v1"].includes(snap.schema_version)) return { status: 422, error: "This version of the extension is out of date. Please install the new one." };
    return await keep(snap, bytes, type, list, test);
  }
  if (!test && list[0]?.sha256 === sha256) return { ok: true, unchanged: true, id: list[0].id, received_at: list[0].at, bytes: bytes.length };

  const now = new Date(), stamp = now.toISOString().replace(/[-:]/g, "").slice(0, 15), id = `${stamp}-${crypto.randomUUID().slice(0, 8)}`;
  const entry: Entry = { id, at: now.toISOString(), bytes: bytes.length, type, sha256, path: `${id}/snapshot.${extOf(type)}`, from: req.headers.get("origin"), ...(test ? { test } : {}) };
  await put(entry.path, bytes, type);
  if (type.startsWith("multipart/form-data")) {
    entry.parts = []; let n = 0;
    for (const [name, v] of await new Response(bytes as unknown as BodyInit, { headers: { "content-type": req.headers.get("content-type")! } }).formData()) {
      const file = typeof v === "string" ? null : v, b = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(v as string);
      const t = file?.type || (/^\s*[[{]/.test(file ? "" : v as string) ? "application/json" : "text/plain"), path = `${id}/part-${++n}.${extOf(t, file?.name)}`;
      await put(path, b, t); entry.parts.push({ name, file: file?.name ?? null, type: t, bytes: b.length, path });
    }
  }
  await put("index.json", JSON.stringify([entry, ...list].slice(0, KEEP_IN_INDEX)), "application/json");
  return { ok: true, id, received_at: entry.at, bytes: entry.bytes, ...(entry.parts ? { parts: entry.parts.length } : {}) };
}

/** The first places in which two values differ, as paths ("projects.12.status"), never the values. */
function differences(a: unknown, b: unknown, at = "", out: string[] = []): string[] {
  if (out.length >= 12 || JSON.stringify(a) === JSON.stringify(b)) return out;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") { out.push(at); return out; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) differences((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], at ? `${at}.${k}` : k, out);
  return out;
}
/** To try page.ts on a page that is stored already: after a change here, or when PS has changed its page (unread). */
async function reread(id: string | null, other: string | null, list: Entry[]): Promise<Record<string, unknown>> {
  const stored = async (i: string | null) => { const e = list.find((x) => x.id === i), r = e && await get(e.path); return r ? await r.json() : null; };
  const html = id === "unread" ? await (await get("unread.html"))?.text() : (await stored(id))?.page?.html;
  if (typeof html !== "string") return { status: 404, error: "No such page." };
  const from = performance.now(); let r: Report;
  try { r = readPage(html); } catch (e) { return { ok: true, read: false, why: e instanceof Error ? e.message : String(e), length: html.length }; }
  const said = { ok: true, read: true, ms: Math.round(performance.now() - from), length: html.length, projects: r.projects.length, tables: r.breakdowns.length, rounded: r.rounded, unreadable: r.unreadable, report: r.report }, was = await stored(other);
  if (!was) return said;
  const mine = { projects: r.projects, breakdowns: r.breakdowns }, theirs = { projects: was.projects, breakdowns: was.breakdowns };
  return { ...said, same: JSON.stringify(mine) === JSON.stringify(theirs), differs: differences(mine, theirs) };
}

async function backend(url: URL): Promise<Record<string, unknown>> {
  const action = url.searchParams.get("action"), list = await index();
  if (action === "list") return { ok: true, snapshots: list.slice(0, +(url.searchParams.get("limit") ?? 20)) };
  const id = url.searchParams.get("id"), e = id ? list.find((x) => x.id === id) : list[0];
  if (action === "reread") return await reread(id, url.searchParams.get("with"), list);
  if (!e) return { status: 404, error: "No such snapshot." };
  const part = +(url.searchParams.get("part") ?? 0), path = part ? e.parts?.[part - 1]?.path : e.path;
  const r = path ? await get(path) : null;
  if (!r) return { status: 404, error: "The file is missing." };
  const text = await r.text();
  if (action === "outline") { try { return { ok: true, entry: e, outline: outline(JSON.parse(text)) }; } catch { return { ok: true, entry: e, outline: null, start: text.slice(0, 3000) }; } }
  if (action === "ingest") return { ok: true, id: e.id, portal: await toPortal(JSON.parse(text), e.id) };
  if (action === "read") {
    // at=a.b.0.c reads one branch of a JSON snapshot; offset/limit read the text in pieces
    let t = text; const where = url.searchParams.get("at");
    if (where) { let v: unknown = JSON.parse(text); for (const k of where.split(".")) v = (v as Record<string, unknown> | null)?.[k]; t = JSON.stringify(v) ?? "undefined"; }
    const o = +(url.searchParams.get("offset") ?? 0), l = Math.min(400_000, +(url.searchParams.get("limit") ?? 100_000));
    return { ok: true, id: e.id, length: t.length, offset: o, text: t.slice(o, o + l) };
  }
  return { status: 400, error: "Unknown action." };
}

Deno.serve(async (req) => {
  const cors = corsFor(req);
  const reply = (b: Record<string, unknown>) => { const { status = 200, ...rest } = b; return new Response(JSON.stringify(rest), { status: status as number, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } }); };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    const url = new URL(req.url), inside = await isBackend(req);
    if (inside && url.searchParams.has("action")) return reply(await backend(url));
    if (!inside) { const no = await refusal(req); if (no) return reply(no); }
    if (req.method === "GET") { const last = (await index()).find((x) => !x.test); return reply({ ok: true, ready: true, every: EVERY, fresh: FRESH, last_snapshot: last ? { id: last.id, received_at: last.at, bytes: last.bytes } : null }); }
    if (req.method !== "POST" && req.method !== "PUT") return reply({ status: 405, error: "Send the snapshot with POST." });
    return reply(await store(req, inside));
  } catch (e) {
    console.error("ps-intake", e instanceof Error ? e.message : e);
    return reply({ status: 500, error: "The snapshot could not be saved. Please send it again." });
  }
});
