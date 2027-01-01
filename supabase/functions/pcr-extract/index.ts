// pcr-extract — read a Project Change Request (PCR) document with Claude Opus 5.6 and save what the form says
// for the project's PCR tab (PMO, 20 Oct 2026).
//
// A PCR document is a file in the project's Documents whose name contains "PCR" or "change request".
// The Riphah PCR form has: date, project ID and name, strategic unit, name of change, problem/opportunity,
// description, justification, deliverables, impact on project, baseline cost / duration, additional cost,
// start and finish dates, and an approval block (PM, SU head, PMO endorsement, procurement, operations,
// finance, VC/ED recommendation, MT/Chancellor approval). Some are typed, some are phone scans.
//
// Body (signed-in PMO only):
//   { attachment_id, dry?: true, force?: true, gemini?: true }
//       read one PCR document; dry returns the reading, saves nothing; without force a document that already has a reading is skipped.
// Claude Opus 5.6 reads it (read.ts). When Claude is unavailable the answer says so (ok: false, `unavailable`, `title`, `reason`) and the page
// offers "Use Gemini", which is the same request with gemini: true. The page opens with this request by itself: a document that failed twice in
// the last day is then left alone (`waiting`) until somebody presses "Read it" (force).
// The reading is saved as a draft (confirmed = false) with the caller's own token, so row-level security and
// the Activity Log see the PMO; a confirmed reading is never overwritten.
import { noAnswer } from "../_shared/claude.ts";
import { toDb } from "../_shared/body.ts";
import { patient } from "../_shared/reply.ts";
import { PCR_FILE } from "./clean.ts";
import { pcrRow, readPcr } from "./read.ts";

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
  // Saves go with the caller's own token: RLS (PMO only) and the Activity Log see the PMO.
  const asCaller = (p: string, i: RequestInit = {}) => fetch(`${SUPA}/rest/v1/${p}`,
    { ...i, headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json", ...(i.headers ?? {}) } });

  const u = await fetch(`${SUPA}/auth/v1/user`, { headers: { apikey: ANON, Authorization: auth } })
    .then(r => r.ok ? r.json() : null).catch(() => null);
  if (!u?.id) return json({ error: "Unauthorized" }, 401);
  const me = ((await (await rest(`user_profiles?id=eq.${u.id}&select=role,is_active`)).json()) as Row[])?.[0];
  if (me?.role !== "pmo" || !me?.is_active) return json({ error: "PMO only" }, 403);

  const body = await req.json().catch(() => ({})) as { attachment_id?: string; dry?: boolean; force?: boolean; gemini?: boolean };
  if (!body.attachment_id || !/^[0-9a-f-]{36}$/.test(body.attachment_id)) return json({ error: "attachment_id required" }, 400);
  const att = ((await (await rest(`project_attachments?id=eq.${body.attachment_id}&select=id,project_id,file_name,file_path,mime_type,kind`)).json()) as Row[])?.[0];
  if (!att) return json({ error: "document not found" }, 404);
  if (att.kind !== "document" || !PCR_FILE.test(String(att.file_name))) return json({ error: "not a PCR document (its name must contain PCR or change request)" }, 400);
  if (!/\.(pdf|docx|jpe?g|png|webp)$/i.test(String(att.file_name))) return json({ skipped: "only PDF, Word (.docx) or image files can be read" });
  const existing = ((await (await rest(`project_pcrs?attachment_id=eq.${att.id}&select=id,confirmed`)).json()) as Row[])?.[0];
  if (existing?.confirmed) return json({ skipped: "this PCR reading is confirmed; unconfirm it first to read the document again" });
  if (existing && !body.force && !body.dry) return json({ skipped: "already read" });

  const project = ((await (await rest(`projects?id=eq.${att.project_id}&select=id,code,name`)).json()) as Row[])?.[0];
  const gemini = body.gemini === true;
  if (!body.force && !gemini && !body.dry) {
    const failed = await (await rest(`ai_usage?job=eq.read:pcr&ref=eq.${att.id}&ok=eq.false&at=gte.${new Date(Date.now() - 864e5).toISOString()}&select=error`)).json() as Row[];
    if (Array.isArray(failed) && failed.filter((f) => !/^(credit|limit|key|busy|down|store|cancelled):/.test(String(f.error))).length >= 2)
      return json({ ok: false, waiting: true, offer_gemini: true, title: "Claude could not read this file", reason: "It was tried twice today.", error: "Claude could not read this file. It was tried twice today." });
  }
  return patient(CORS, async () => {
    // The function itself is stopped at 150 s.
    const r = await readPcr(att, `${project?.code ?? ""} ${project?.name ?? ""}`.trim(), t0 + 130_000, { gemini });
    if (!r.ok) return noAnswer(r, { gemini }).body;
    const out: Row = { file: att.file_name, model: r.model, reading: r.reading };
    if (body.dry) return { ok: true, dry: true, ...out };
    // Confirmed in the meantime by somebody else: that reading stays.
    const at = ((await (await rest(`project_pcrs?attachment_id=eq.${att.id}&select=confirmed`)).json()) as Row[])?.[0];
    if (at?.confirmed) return { ok: true, ...out, skipped: "this PCR reading was confirmed in the meantime" };
    const up = await asCaller("project_pcrs?on_conflict=attachment_id", { method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: toDb(pcrRow(att, r)) });
    if (!up.ok) return { ok: false, error: `The reading could not be saved (${up.status}).`, detail: (await up.text()).slice(0, 200) };
    return { ok: true, saved: true, ...out, id: ((await up.json()) as Row[])?.[0]?.id ?? null };
  });
});
