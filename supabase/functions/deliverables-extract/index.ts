// deliverables-extract — read a project's charter (PDF or Word) with Claude Opus 5.6 and
// write its items as a DRAFT deliverables list for the PMO to confirm (PMO, 6 Oct 2026).
//
// Only for projects that have the Deliverables tab (project_has_deliverables) and
// no lines from a linked PDD: PDD lines are exact and always win. Lines are saved
// with source 'charter' and confirmed = false; the PMO confirms or edits them on
// the tab. A list the PMO has already confirmed is never overwritten.
//
// Body (signed-in PMO only):  { project_id, dry?: true, gemini?: true }   dry returns the lines, saves nothing
// Claude Opus 5.6 reads it (read.ts). When Claude is unavailable the answer says so (ok: false, `unavailable`, `title`, `reason`) and the page
// offers "Use Gemini", which is the same request with gemini: true. Charters that nobody has asked for are read by the daily check.
import { noAnswer } from "../_shared/claude.ts";
import { patient } from "../_shared/reply.ts";
import { charterFor, readCharter, saveCharter } from "./read.ts";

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
  const H = { apikey: SVC, Authorization: `Bearer ${SVC}`, "Content-Type": "application/json" };
  const rest = (p: string, i: RequestInit = {}) => fetch(`${SUPA}/rest/v1/${p}`, { ...i, headers: { ...H, ...(i.headers ?? {}) } });

  const u = await fetch(`${SUPA}/auth/v1/user`, { headers: { apikey: ANON, Authorization: req.headers.get("authorization") ?? "" } })
    .then(r => r.ok ? r.json() : null).catch(() => null);
  if (!u?.id) return json({ error: "Unauthorized" }, 401);
  const me = ((await (await rest(`user_profiles?id=eq.${u.id}&select=role,is_active`)).json()) as Row[])?.[0];
  if (me?.role !== "pmo" || !me?.is_active) return json({ error: "PMO only" }, 403);

  const body = await req.json().catch(() => ({})) as { project_id?: string; dry?: boolean; gemini?: boolean };
  const pid = String(body.project_id ?? ""), gemini = body.gemini === true;
  if (!/^[0-9a-f-]{36}$/.test(pid)) return json({ error: "project_id required" }, 400);
  const c = await charterFor(rest, pid);
  if ("why" in c) return json({ ok: true, dry: !!body.dry, results: [{ project: c.project, skipped: c.why }] });
  return patient(CORS, async () => {
    // The function itself is stopped at 150 s.
    const r = await readCharter(c.charter, pid, c.project, t0 + 130_000, { gemini });
    if (!r.ok) { const no = noAnswer(r, { gemini }).body; return { ...no, results: [{ project: c.project, error: no.error }] }; }     // results: for a page opened before 1 Jan 2027
    const out: Row = { project: c.project, file: c.charter.file_name, model: r.model, note: r.note, currency: r.currency, items: r.items };
    if (!body.dry) out.saved = await saveCharter(rest, pid, r);
    return { ok: true, dry: !!body.dry, results: [out] };
  });
});
