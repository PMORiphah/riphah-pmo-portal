// PS Dashboard intake (23 Dec 2026, PMO): receives the snapshots the PMO's own Chrome extension sends from the PS
// Dashboard (project figures from SAP). It keeps every snapshot and lays the full report out in sap_projects (SAP's
// figures beside the portal's) and sap_breakdowns (PS's own summary tables). Nothing here changes a project.
//
// Send:  POST (or PUT) https://<project>.supabase.co/functions/v1/ps-intake   any body: JSON, text, HTML, CSV, a file or a form
//        with the key PS_INTAKE_KEY (edge secret, entered by the PMO in Supabase) as  x-ps-key: <key>,
//        Authorization: Bearer <key>,  or, for a sender that can only be given an address,  ?key=<key>.
//        GET with the key answers "ready" and when the last snapshot came (for a "test connection" button).
// Read:  only with x-cron-secret (the backend's own secret, from Vault):  ?action=list | outline&id= | read&id=&offset=&limit= | ingest&id=
//        There is no way to read a snapshot with the sending key.
// The extension (tools/ps-sync) sends two kinds of JSON, which are checked before they are kept, and confirmed with
// {ok, state: staged | unchanged, accepted_count, snapshot_id}:
//   ps-table.v2  the report: one row per project, amounts as exact decimal text; an amount PS shows only shortened is null,
//                with what PS shows in  shown  (so a rounded figure can never be mistaken for an exact one)
//   ps-page.v1   a copy of the report page without sign-in details, to find where PS keeps the full figures
// verify_jwt is off because the extension has no portal session; the key is checked here, and with no key set
// (or one under 16 characters) every send is refused.
// Snapshots live in the private R2 bucket under ps-intake/, outside r2_objects, so the files clean-up never touches them.
import { AwsClient } from "npm:aws4fetch@1.0.20";

const env = (n: string) => (Deno.env.get(n) ?? "").trim();
const MAX = 40 * 1024 * 1024, KEEP_IN_INDEX = 500;
const aws = new AwsClient({ accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY"), service: "s3", region: "auto" });
const at = (path: string) => `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${encodeURIComponent(env("R2_BUCKET"))}/ps-intake/${path.split("/").map(encodeURIComponent).join("/")}`;

type Entry = { id: string; at: string; bytes: number; type: string; sha256: string; parts?: { name: string; file: string | null; type: string; bytes: number; path: string }[]; path: string; from: string | null; test?: boolean; schema?: string; scope?: string | null; count?: number; rounded?: number; snapshot_id?: string; captured_at?: string; mode?: string; seen_at?: string };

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

const hex = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as unknown as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join("");
// Compared by digest, so the time taken says nothing about the key.
async function same(a: string, b: string) {
  if (!a || !b) return false;
  const t = new TextEncoder(); const [x, y] = await Promise.all([hex(t.encode(a)), hex(t.encode(b))]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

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
  catch (e) { console.error("sap_ingest", e instanceof Error ? e.message : e); return { error: "The figures are kept, but could not be laid out in the portal yet." }; }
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
  if (snap) {
    if (!["ps-table.v2", "ps-page.v1"].includes(snap.schema_version)) return { status: 422, error: "This version of the extension is out of date. Please install the new one." };
    const why = wrong(snap); if (why) return { status: 422, error: why };
    const done = (state: string, id: string) => ({ ok: true, state, accepted_count: snap!.record_count, snapshot_id: snap!.snapshot_id, id });
    // Compared with the latest of the same kind and scope, so a change there and back is kept as a change.
    const prev = list.find((x) => !x.test && x.schema === snap!.schema_version && x.scope === snap!.fiscal_year);
    if (!test && prev?.snapshot_id === snap.snapshot_id) {
      prev.seen_at = new Date().toISOString(); await put("index.json", JSON.stringify(list), "application/json");
      // PS has not moved, but the portal may still miss something of this snapshot (sap_seen answers true): lay it out once more.
      // Before the migration of 28 Dec there is only sap_same, which just notes that PS was read again.
      const lay = await rpc("sap_seen", { p_id: prev.id }).catch(() => rpc("sap_same", { p_id: prev.id })).catch(() => false);
      return { ...done("unchanged", prev.id), ...(lay ? { portal: await toPortal(snap, prev.id) } : {}) };
    }
    const now = new Date(), id = `${now.toISOString().replace(/[-:]/g, "").slice(0, 15)}-${crypto.randomUUID().slice(0, 8)}`, rep = snap.report as { mode?: string } | undefined;
    const entry: Entry = { id, at: now.toISOString(), bytes: bytes.length, type, sha256, path: `${id}/${snap.schema_version}.json`, from: null, schema: snap.schema_version, scope: snap.fiscal_year,
      count: snap.record_count, rounded: Number(snap.rounded) || 0, snapshot_id: snap.snapshot_id, captured_at: String(snap.captured_at ?? ""), mode: rep?.mode, ...(test ? { test } : {}) };
    await put(entry.path, bytes, type);
    await put("index.json", JSON.stringify([entry, ...list].slice(0, KEEP_IN_INDEX)), "application/json");
    return { ...done("staged", id), ...(test ? {} : { portal: await toPortal(snap, id) }) };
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

async function backend(url: URL): Promise<Record<string, unknown>> {
  const action = url.searchParams.get("action"), list = await index();
  if (action === "list") return { ok: true, snapshots: list.slice(0, +(url.searchParams.get("limit") ?? 20)) };
  const id = url.searchParams.get("id"), e = id ? list.find((x) => x.id === id) : list[0];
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
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": req.headers.get("access-control-request-headers") ?? "authorization, content-type, x-ps-key", "Access-Control-Max-Age": "3600", "Access-Control-Allow-Private-Network": "true" };
  const reply = (b: Record<string, unknown>) => { const { status = 200, ...rest } = b; return new Response(JSON.stringify(rest), { status: status as number, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } }); };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    const url = new URL(req.url), inside = await same(req.headers.get("x-cron-secret") ?? "", env("CRON_SECRET"));
    if (inside && url.searchParams.has("action")) return reply(await backend(url));
    if (!inside) {
      const want = env("PS_INTAKE_KEY");
      if (want.length < 16) return reply({ status: 503, error: "The intake key is not set yet (or is shorter than 16 characters)." });
      const given = req.headers.get("x-ps-key") ?? url.searchParams.get("key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (!(await same(given.trim(), want))) return reply({ status: 401, error: "Wrong or missing key." });
    }
    if (req.method === "GET") { const last = (await index()).find((x) => !x.test); return reply({ ok: true, ready: true, last_snapshot: last ? { id: last.id, received_at: last.at, bytes: last.bytes } : null }); }
    if (req.method !== "POST" && req.method !== "PUT") return reply({ status: 405, error: "Send the snapshot with POST." });
    return reply(await store(req, inside));
  } catch (e) {
    console.error("ps-intake", e instanceof Error ? e.message : e);
    return reply({ status: 500, error: "The snapshot could not be saved. Please send it again." });
  }
});
