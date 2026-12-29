// The real ps-intake and epdd-intake on this machine, for the tests of the extension. Only what surrounds them is stood in for: the
// tables (in memory, with the real column names), the file store and the portal's sign-in. Everything in it is invented and
// nothing is contacted. run.cjs and lists.mjs start it:   deno run -A --node-modules-dir=none tools/ps-sync/tests/backend.ts <port> [checks]
// checks: with epdd-sync too, the function that announces the PDDs; what it would have sent to the PMO's devices is written down instead.
type Row = Record<string, unknown>;
const COLS: Record<string, string> = {                      // name! = must have a value
  epdd_pdds: "id! pdd_number project_name campus initiated_by initiated_by_designation initiated_by_email su_head project_type cost_center grand_total estimated_total currency start_date finish_date submitted_on received_at epdd_status epdd_status_code queue epdd_url source_created_at source_updated_at content_hash pdd! approvals! raw! is_history! detail_needed! detail_synced_at linked_project_id link_source first_seen_at! last_synced_at changed_at seen_at seen_by",
  epdd_files: "id! pdd_id! category! title file_name! source_url storage_path size_bytes mime sha256 status! error attempts! fetched_at created_at!",
  epdd_sync_runs: "id! started_at! finished_at trigger ok listed new_count updated_count details_read files_stored files_failed error",
  epdd_reviews: "id! pdd_id! content_hash status verdict summary checks model requests_used error created_at! finished_at", projects: "id! code name",
  user_profiles: "id! email full_name username role is_active notify_email", notifications_log: "id! project_id project_code recipient_id recipient_address channel status detail",
  r2_objects: "bucket! path! size_bytes etag origin copied_at", epdd_state: "key! value updated_at",
};
const now = () => new Date().toISOString();
const BORN: Record<string, () => Row> = {
  epdd_pdds: () => ({ pdd: {}, approvals: [], raw: {}, is_history: false, detail_needed: true, first_seen_at: now() }),
  epdd_files: () => ({ id: ++last, status: "pending", attempts: 0, created_at: now() }),
  epdd_sync_runs: () => ({ id: ++last, started_at: now() }), r2_objects: () => ({}), epdd_state: () => ({}),
  epdd_reviews: () => ({ id: ++last, created_at: now() }), projects: () => ({}), user_profiles: () => ({}), notifications_log: () => ({ id: ++last }),
};
let last = 0; const pushes: string[] = [];
const T: Record<string, Row[]> = Object.fromEntries(Object.keys(COLS).map((t) => [t, []]));
const files = new Map<string, { bytes: Uint8Array; type: string }>(), calls: { rpc: string; args: Row }[] = [];
const said = { rows: 0, down: false as boolean | string, sap: "" };

function wrong(t: string, r: Row, whole: boolean) {
  const cols = COLS[t].split(" "), names = cols.map((c) => c.replace("!", "")), odd = Object.keys(r).find((k) => !names.includes(k));
  if (odd) return `column "${odd}" of relation "${t}" does not exist`;
  const none = cols.filter((c) => c.endsWith("!")).map((c) => c.slice(0, -1)).find((c) => (whole || c in r) && (r[c] === null || r[c] === undefined));
  return none ? `null value in column "${none}" of relation "${t}"` : null;
}
const size = (v: unknown) => { const n = Number(v); return Number.isNaN(n) ? Date.parse(String(v)) : n; };
/** The small part of PostgREST these functions use. */
function table(t: string, u: URL, method: string, prefer: string, body: unknown): Response {
  if (!T[t]) return Response.json({ message: `no table ${t}` }, { status: 404 });
  const tests: ((r: Row) => boolean)[] = [];
  for (const [k, v] of u.searchParams) {
    if (["select", "order", "limit", "on_conflict"].includes(k)) continue;
    if (!COLS[t].split(" ").some((c) => c.replace("!", "") === k)) return Response.json({ message: `column ${k} does not exist` }, { status: 400 });
    const m = /^(not\.)?(eq|neq|is|in|like|lt|gt|gte|lte)\.(.*)$/s.exec(v)!, [, not, op, x] = m, list = x.replace(/^\(|\)$/g, "").split(",");
    const like = new RegExp("^" + x.split("*").map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$", "s");
    const is = (r: Row) => { const a = r[k], s = String(a); if (op === "is") return x === "null" ? a == null : a === (x === "true"); if (a == null) return false;
      return op === "eq" ? s === x : op === "neq" ? s !== x : op === "in" ? list.includes(s) : op === "like" ? like.test(s) : op === "lt" ? size(a) < size(x) : op === "gt" ? size(a) > size(x) : op === "gte" ? size(a) >= size(x) : size(a) <= size(x); };
    tests.push((r) => is(r) !== !!not);
  }
  let hit = T[t].filter((r) => tests.every((f) => f(r)));
  const pick = (r: Row) => { const s = u.searchParams.get("select"); return s && s !== "*" ? Object.fromEntries(s.split(",").map((c) => [c, r[c] ?? null])) : r; };
  if (method === "GET") {
    for (const o of (u.searchParams.get("order") ?? "").split(",").filter(Boolean).reverse()) { const [c, d] = o.split("."), f = d === "desc" ? -1 : 1; hit = [...hit].sort((a, b) => ((a[c] as number) > (b[c] as number) ? f : (a[c] as number) < (b[c] as number) ? -f : 0)); }
    hit = hit.slice(0, Number(u.searchParams.get("limit") ?? 1e9)); said.rows += hit.length;
    return Response.json(hit.map(pick));
  }
  if (method === "PATCH") { const e = wrong(t, body as Row, false); if (e) return Response.json({ message: e }, { status: 400 }); hit.forEach((r) => Object.assign(r, structuredClone(body))); return new Response(null, { status: 204 }); }
  if (method === "POST") {
    const rows = (Array.isArray(body) ? body : [body]) as Row[], keys = (u.searchParams.get("on_conflict") ?? "id").split(","), made: Row[] = [];
    if (new Set(rows.map((r) => Object.keys(r).sort().join())).size > 1) return Response.json({ code: "PGRST102", message: "All object keys must match" }, { status: 400 });
    for (const r of rows) {
      const full: Row = { ...BORN[t](), ...structuredClone(r) }, e = wrong(t, full, true); if (e) return Response.json({ message: e }, { status: 400 });
      const same = T[t].find((x) => keys.every((k) => String(x[k]) === String(full[k])));
      if (same) { if (prefer.includes("merge-duplicates")) Object.assign(same, r); else if (!prefer.includes("ignore-duplicates")) return Response.json({ message: "duplicate key" }, { status: 409 }); continue; }
      T[t].push(full); made.push(full);
    }
    return prefer.includes("return=representation") ? Response.json(made, { status: 201 }) : new Response(null, { status: 201 });
  }
  return new Response(null, { status: 405 });
}

const DB = "https://db.example", KEY = Deno.env.get("TEST_KEY")!;
for (const [k, v] of Object.entries({ PS_INTAKE_KEY: KEY, CRON_SECRET: "sample-cron-secret-of-the-tests", SUPABASE_URL: DB, SUPABASE_SERVICE_ROLE_KEY: "sample", SUPABASE_ANON_KEY: "sample", R2_ACCOUNT_ID: "a", R2_BUCKET: "b", R2_ACCESS_KEY_ID: "x", R2_SECRET_ACCESS_KEY: "y" })) Deno.env.set(k, v);
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const q = new Request(input, init), u = new URL(q.url);
  if (u.hostname === "a.r2.cloudflarestorage.com") {
    if (q.method === "PUT") { files.set(u.pathname, { bytes: new Uint8Array(await q.arrayBuffer()), type: q.headers.get("content-type") ?? "" }); return new Response("", { headers: { etag: "e" } }); }
    const f = files.get(u.pathname); return f ? new Response(f.bytes as unknown as BodyInit) : new Response("", { status: 404 });
  }
  if (u.hostname === "pmo.riphah.edu.pk" && syncf) return new Response("%PDF", { headers: { "content-type": "application/pdf" } });      // an attachment
  if (u.pathname === "/functions/v1/send-push") { const n = (await q.json() as { notification: { title: string } }).notification; pushes.push(n.title); return Response.json({ sent: 1 }); }
  if (u.origin !== DB) throw new Error(`Outside address: ${u.href}`);
  const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(u.pathname)?.[1];
  if (rpc === "is_pmo") return Response.json(q.headers.get("authorization") === "Bearer sample-sign-in-of-the-pmo");
  if (rpc) {
    const args = await q.json() as Row; calls.push({ rpc, args }); if (rpc !== "sap_ingest") return Response.json(false);
    const s = args.p as Row, rows = s.projects as Row[], is = JSON.stringify(rows), was = said.sap, no = (message: string) => Response.json({ message }, { status: 400 });
    if (rows.some((r) => ["total_budget", "released_budget", "commitment", "expenditure"].some((k) => r[k] == null))) return no("a rounded or missing amount");      // the real one's own guards
    if (was && rows.length < 0.8 * JSON.parse(was).length) return no(`only ${rows.length} projects: not the full report`);
    said.sap = is;
    return Response.json({ ok: true, projects: (s.projects as Row[]).length, changed: !was || was === is ? 0 : 3 });
  }
  const text = await q.text();
  return table(u.pathname.replace("/rest/v1/", ""), u, q.method, q.headers.get("prefer") ?? "", text ? JSON.parse(text) : null);
};

const serve = Deno.serve; let caught: (r: Request) => Promise<Response>, syncf: typeof caught | null = null;
Object.defineProperty(Deno, "serve", { configurable: true, value: (h: typeof caught) => { caught = h; } });
await import("../../../supabase/functions/ps-intake/index.ts"); const ps = caught!;
await import("../../../supabase/functions/epdd-intake/index.ts"); const epdd = caught!;
if (Deno.args[1] === "checks") { await import("../../../supabase/functions/epdd-sync/index.ts"); syncf = caught!; }
serve({ port: Number(Deno.args[0]), hostname: "127.0.0.1", onListen: () => console.log("ready") }, async (q) => {
  const u = new URL(q.url), is = u.pathname;
  if (is === "/_look") return Response.json({ T, calls: calls.map((c) => c.rpc), rows: said.rows, files: [...files].map(([k, v]) => ({ path: k, type: v.type, size: v.bytes.length })) });
  if (is === "/_file") { const f = files.get(u.searchParams.get("path")!); return new Response(f ? new TextDecoder().decode(f.bytes) : "", { status: f ? 200 : 404 }); }
  if (is === "/_set") { const b = await q.json() as Row; if ("down" in b) said.down = b.down as boolean | string;
    if (b.unlive) for (const [k, v] of files) if (k.endsWith("index.json")) files.set(k, { ...v, bytes: new TextEncoder().encode(new TextDecoder().decode(v.bytes).replace(/,"live_at":"[^"]*"/g, "")) });      // as if PS had loaded its report long ago
    if (b.state) { const [k, v] = b.state as [string, unknown], r = T.epdd_state.find((x) => x.key === k), value = v === null ? null : JSON.stringify(v); if (r) r.value = value; else T.epdd_state.push({ key: k, value, updated_at: now() }); }
    if (b.patch) { const [t, id, v] = b.patch as [string, unknown, Row]; Object.assign(T[t].find((r) => r.id === id)!, v); } return Response.json({ ok: true }); }
  if (is === "/_sync") { const n = pushes.length, r = await syncf!(new Request("https://x/", { method: "POST", headers: { "x-cron-secret": "sample-cron-secret-of-the-tests" }, body: "{}" }));
    return Response.json({ said: await r.json(), pushes: pushes.slice(n) }); }
  if (is === "/_reset") { for (const t in T) T[t].length = 0; T.user_profiles.push({ id: "u1", email: "pmo@example.org", full_name: "PMO", role: "pmo", is_active: true, notify_email: true }); return Response.json({ ok: true }); }
  if (said.down === true || said.down && is.endsWith(said.down)) return new Response("", { status: 502 });
  return is === "/functions/v1/ps-intake" ? ps(q) : is === "/functions/v1/epdd-intake" ? epdd(q) : new Response("", { status: 404 });
});
