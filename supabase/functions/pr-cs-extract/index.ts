// pr-cs-extract — read a PR document with Claude Opus 5.6 for the project's PRs tab (PMO, 13 Nov 2026;
// migration 20261113_pmo_pr_documents.sql).
//
// Two kinds of pmo_pr_documents rows:
//   cs             the PR's Comparative Statement (PDF, scan, phone photo, Word or Excel): every item with its
//                  quantity, unit price and amount, the vendors compared with their totals, the approved vendor and
//                  the total. Code checks qty × unit price = amount, lines = total, the approved vendor's total.
//   release_email  a screenshot of the "PR released" email: its date, time, sender, subject and PR number.
//
// Body (signed-in PMO only):  { document_id, dry?: true, force?: true, gemini?: true }
//   dry returns the reading and saves nothing; without force a document that already has a reading is skipped;
//   a confirmed reading is never overwritten (unconfirm it first).
// Claude Opus 5.6 reads it (read.ts). When Claude is unavailable the answer says so (ok: false, `unavailable`, `title`, `reason`) and the page
// offers "Use Gemini", which is the same request with gemini: true.
// Saves with the caller's own token, so row-level security (PMO only) and the Activity Log see the PMO.
import { noAnswer } from "../_shared/claude.ts";
import { toDb } from "../_shared/body.ts";
import { patient } from "../_shared/reply.ts";
import { prDocRow, readPrDoc } from "./read.ts";

type Row = Record<string, unknown>;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const t0 = Date.now();
  const SUPA = Deno.env.get("SUPABASE_URL")!;
  const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
  const auth = req.headers.get("authorization") ?? "";
  const H = { apikey: SVC, Authorization: `Bearer ${SVC}`, "Content-Type": "application/json" };
  const rest = (p: string, i: RequestInit = {}) => fetch(`${SUPA}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers ?? {}) } });
  const asCaller = (p: string, i: RequestInit = {}) => fetch(`${SUPA}/rest/v1/${p}`,
    { ...i, headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json", ...(i.headers ?? {}) } });

  const u = await fetch(`${SUPA}/auth/v1/user`, { headers: { apikey: ANON, Authorization: auth } }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!u?.id) return json({ error: "Unauthorized" }, 401);
  const me = ((await (await rest(`user_profiles?id=eq.${u.id}&select=role,is_active`)).json()) as Row[])?.[0];
  // The PMO, or a Head PMO listed in settings.head_pmo (PMO Goals and Achievements, 15 Nov 2026).
  const head = me?.role !== "pmo" && me?.is_active
    ? ((((await (await rest("settings?key=eq.head_pmo&select=value")).json()) as Row[])?.[0]?.value as Row)?.user_ids as string[] ?? []).includes(u.id)
    : false;
  if (!me?.is_active || (me?.role !== "pmo" && !head)) return json({ error: "PMO only" }, 403);

  const body = await req.json().catch(() => ({})) as { document_id?: string; dry?: boolean; force?: boolean; gemini?: boolean };
  if (!body.document_id || !/^[0-9a-f-]{36}$/.test(body.document_id)) return json({ error: "document_id required" }, 400);
  const doc = ((await (await rest(`pmo_pr_documents?id=eq.${body.document_id}&select=id,task_id,kind,file_name,file_path,mime_type,reading,released_on,confirmed,removed`)).json()) as Row[])?.[0];
  if (!doc || doc.removed) return json({ error: "document not found" }, 404);
  if (doc.confirmed) return json({ skipped: "this reading is confirmed; unconfirm it first to read the document again" });
  if (doc.reading && !body.force && !body.dry) return json({ skipped: "already read" });
  if (!/\.(pdf|docx|xlsx|xls|jpe?g|png|webp|heic|heif)$/i.test(String(doc.file_name)))
    return json({ skipped: "only PDF, Word (.docx), Excel, or image files can be read" });

  const task = ((await (await rest(`pmo_tasks?id=eq.${doc.task_id}&select=project_id,past_project_id`)).json()) as Row[])?.[0] ?? {};
  const proj = task.project_id
    ? ((await (await rest(`projects?id=eq.${task.project_id}&select=code,name`)).json()) as Row[])?.[0]
    : ((await (await rest(`past_projects?id=eq.${task.past_project_id}&select=code,name`)).json()) as Row[])?.[0];
  const patch = (row: Row) => asCaller(`pmo_pr_documents?id=eq.${doc.id}&confirmed=is.false`, { method: "PATCH",
    headers: { Prefer: "return=representation" }, body: toDb(row) });
  const gemini = body.gemini === true;
  return patient(CORS, async () => {
    // The function itself is stopped at 150 s.
    const r = await readPrDoc(doc, `${proj?.code ?? ""} ${proj?.name ?? ""}`.trim(), t0 + 130_000, { gemini });
    if (!r.ok) {
      // What is wrong with the file is kept with it; that Claude was unavailable for a moment is not.
      if (!body.dry && ["file", "paper", "answer"].includes(r.code)) await patch({ read_error: r.reason.slice(0, 300) });
      return noAnswer(r, { gemini }).body;
    }
    const out: Row = { file: doc.file_name, model: r.model, ...r.cleaned };
    if (body.dry) return { ok: true, dry: true, ...out };
    const up = await patch(prDocRow(doc.kind, r, doc));
    if (!up.ok) return { ok: false, error: `The reading could not be saved (${up.status}).`, detail: (await up.text()).slice(0, 200) };
    return { ok: true, saved: true, ...out, row: ((await up.json()) as Row[])?.[0] ?? null };
  });
});
