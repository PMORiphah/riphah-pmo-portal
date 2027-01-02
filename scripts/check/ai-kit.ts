// What the offline checks of the AI functions share (readers.ts, daily.ts): invented papers and rows, the real functions of supabase/functions, a throw-away
// database with the portal's own tables, and stand-ins for Claude, Google, the file store and the people who ask. Nothing touches the network: an address that
// is not expected is an error.
// deno-lint-ignore-file no-explicit-any
import { strToU8, zipSync } from "npm:fflate@0.8.2";
import * as XLSX from "npm:xlsx@0.18.5";
export type Row = Record<string, any>;
export const DB = "https://db.example", CRON = "sample-cron-secret";
export const WHO: Record<string, string> = { pmo: "00000000-0000-4000-8000-00000000000a", head: "00000000-0000-4000-8000-00000000000b", guest: "00000000-0000-4000-8000-00000000000c", manager: "00000000-0000-4000-8000-00000000000d" };
for (const [k, v] of Object.entries({ SUPABASE_URL: DB, SUPABASE_SERVICE_ROLE_KEY: "service", SUPABASE_ANON_KEY: "anon", CRON_SECRET: CRON, ANTHROPIC_API_KEY: "sample",
  R2_ACCOUNT_ID: "a", R2_BUCKET: "b", R2_ACCESS_KEY_ID: "x", R2_SECRET_ACCESS_KEY: "y" })) Deno.env.set(k, v);

// ---------- counting ----------
export const count = { good: 0, bad: 0, now: "" };
export const check = (what: string, ok: boolean, more?: unknown) => { if (ok) count.good++; else { count.bad++; console.log(`FAIL ${count.now}: ${what}`, more === undefined ? "" : JSON.stringify(more).slice(0, 900)); } };
const tidy = (v: any): any => Array.isArray(v) ? v.map(tidy) : v && typeof v === "object" && !(v instanceof Date) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, tidy(v[k])])) : v;
export const same = (what: string, a: unknown, b: unknown) => check(what, JSON.stringify(tidy(a)) === JSON.stringify(tidy(b)), { got: a, wanted: b });
export const end = (name: string): never => { console.log(count.bad ? `${name}: ${count.bad} to look at, ${count.good} fine` : `${name}: ok (${count.good} checks)`); Deno.exit(count.bad ? 1 : 0); };

// ---------- the time ----------
const Real = Date; let shift = 0;
export const setNow = (iso?: string) => { shift = iso ? Real.parse(iso) - Real.now() : 0; return shift; };
globalThis.Date = new Proxy(Real, { construct: (t: any, a: any[]) => a.length ? new t(...a) : new t(Real.now() + shift), get: (t, k) => k === "now" ? () => Real.now() + shift : Reflect.get(t, k) }) as DateConstructor;

// A wait of a second and more lasts a hundredth of it here.
const wait = globalThis.setTimeout; globalThis.setTimeout = ((f: () => void, ms = 0, ...a: unknown[]) => (wait as any)(f, ms >= 1000 ? ms / 100 : ms, ...a)) as typeof wait;
const limit = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = (ms: number) => limit(ms > 30_000 ? ms / 100 : ms);

// ---------- invented papers ----------
export const SECRET = ["0300 123 4567", "a.person@example.org", "35202-1234567-1", "(051) 1234567"], contact = `Ring ${SECRET[0]} or ${SECRET[3]}, mail ${SECRET[1]}, CNIC ${SECRET[2]}.`;
export const word = (text: string) => zipSync({ "word/document.xml": strToU8(`<w:document><w:body>${text.split("\n").map((l) => `<w:p><w:r><w:t>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</w:t></w:r></w:p>`).join("")}</w:body></w:document>`) });
export const slides = (...texts: string[]) => zipSync(Object.fromEntries(texts.map((t, i) => [`ppt/slides/slide${i + 1}.xml`, strToU8(`<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`)])));
export const sheet = (rows: unknown[][]) => { const b = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b, XLSX.utils.aoa_to_sheet(rows), "CS"); return new Uint8Array(XLSX.write(b, { type: "array", bookType: "xlsx" })); };
export const PDF = strToU8("%PDF-1.4 a sample"), PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0]), JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]), HEIC = strToU8("\0\0\0\x18ftypheic sample"), OLE = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0]);
/** A PDF of a given size. */
export const big = (bytes: number) => { const b = new Uint8Array(bytes); b.set(PDF); return b; };
export const files = new Map<string, Uint8Array>();
export const mimeOf = (name: string) => ({ pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", png: "image/png", mp4: "video/mp4", html: "text/html" } as Record<string, string>)[/\w+$/.exec(name)![0].toLowerCase()] ?? "image/jpeg";

// ---------- Claude and Google ----------
// claude: ok, credit, busy, "busy once", down, garbage, cut, refused, or a function that answers itself when it wants to. store: ok or down.
export const mode = { claude: "ok" as string | ((b: Row, n: number) => Response | undefined | Promise<Response | undefined>), google: "ok", keys: ["g1", "g2"] as string[], store: "ok" };
export const sent = { claude: [] as Row[], google: [] as Row[], groq: 0 }, leaks = new Set<string>();
export const KNOWN: Record<string, (q: string) => Row> = {
  pcr_date: () => ({ pcr_date: "2026-12-30", form_project_id: "", change_name: "More rooms", change_types: ["budget"], currency: "PKR", baseline_cost: 1000000, additional_cost: 250000, revised_cost: null, deliverables: [{ item: "Chairs", qty: 10, unit: "Nos", unit_cost: 25000, total: 250000 }], approvals: [{ role: "Project Manager", name: "", status: "blank", date: "" }], form_notes: [], note: "" }),
  cs_date: () => ({ cs_date: "2026-12-20", cs_number: "", subject: "Chairs", items: [{ name: "Chair", qty: 10, unit: "Nos", unit_price: 25000, amount: 250000, vendor: "Sample Traders" }], vendors: [{ name: "Sample Traders", total: 250000, approved: true, note: "" }], approved_vendor: "Sample Traders", currency: "PKR", total_amount: 250000, form_notes: [], note: "" }),
  sent_date: () => ({ sent_date: "2026-12-21", sent_time: "10:00", from: "Procurement", to: "PMO", subject: "PR released", pr_number: "1300000001", amount: null, summary: "PR 1300000001 has been released.", note: "" }),
  amount_scale: () => ({ currency: "PKR", amount_scale: "units", items: [{ title: "Chair", qty: 10, unit: "Nos", unit_cost: 25000, total: 250000 }], note: "" }),
  success_criteria: (q) => { const quote = /too few chairs/.test(q) ? "There are too few chairs" : ""; return { problem: { verdict: "clear", reason: "It names the lack of chairs.", quote }, objectives: { verdict: "measurable", reason: "Ten chairs.", quote: "" }, success_criteria: { verdict: "missing", reason: "None.", quote: "" }, risks: { verdict: "missing", quote: "", reason: "None." }, suggested_risks: ["Late delivery"], specifications: { verdict: "specified", reason: "Fine.", unspecified_lines: [] }, charge_lines: [], quotations: [] }; },
  doc_type: () => ({ doc_type: "pcd", title: "Closing document", summary: "The project is finished.", facts: [{ label: "Amount", value: "250,000", page: 1 }], pages: 1 }),
  caption: () => ({ caption: "Chairs in a room.", visible_work: "Ten chairs.", stage_guess: "complete", tags: ["chairs"] }),
  overall: () => ({ overall: "Clear.", checks: [], quotations: [], suggested_questions: [] }),
  situation: () => ({ situation: "The project runs.", attention: [], questions: [], sources: [] }),
  headline: () => ({ headline: "A calm day.", items: [{ tone: "good", text: "The work goes on.", project_ref: "", source: "Portal figures" }] }),
  mitigation_plan: () => ({ title: "Late delivery", description: "The chairs may come late. The rooms would stay empty.", category: "schedule", probability: "medium", impact: "low", mitigation_plan: "Order early.", source: "The project's dates" }),
  next_step: () => ({ summary: "It is nearly done.", blocking: "Nothing reported", next_step: "Ask for the handing-over date.", draft_message: "Dear Sample Manager, thank you.", stuck: false }),
  lines: (q) => ({ lines: [...q.matchAll(/^(\d+)\. /gm)].map((m) => ({ n: Number(m[1]), plain_name: `Chair ${m[1]}`, item_kind: "chair", suggested_class: "equipment", note: "" })) }),
  project_refs: (q) => ({ answer: "The closing document speaks of 250,000.", sources: /\[D1\]|ref="D1"/.test(q) ? ["D1"] : [], project_refs: [] }),
  results: () => ({ results: [{ ref: "C2", why: "It names the chairs." }, { ref: "C1", why: "It names the hall." }] }),
  text: (q) => ({ text: (/<<<TEXT\n([\s\S]*?)\nTEXT>>>/.exec(q)?.[1] ?? "The chairs are on their way.").replace(/^pls /i, "Please ").trim() }),
};
export const PLAN = { intent: "projects", op: "count", stages: ["df_review"] };
const reply = (names: string[], q: string): Row | null => { const k = Object.keys(KNOWN).find((n) => names.includes(n)); return k ? KNOWN[k](q) : null; };
/** What Claude would refuse, and what must not go out: checked on every request. */
function faults(b: Row): string[] {
  const no: string[] = [], all = JSON.stringify(b, (k, v) => (k === "data" ? "…" : v)); let unions = 0;
  const shape = (s: Row, at: string) => {
    if (Array.isArray(s.type)) unions++;
    for (const k of Object.keys(s)) if (!["type", "description", "enum", "properties", "required", "additionalProperties", "items"].includes(k)) no.push(`${at}: "${k}" in the schema`);
    if (s.type === "object") { const keys = Object.keys(s.properties ?? {}); if (s.additionalProperties !== false) no.push(`${at}: additionalProperties`); const free = keys.filter((k) => !s.required?.includes(k)); if (free.length > 3) no.push(`${at}: ${free.length} optional fields`); keys.forEach((k) => shape(s.properties[k], `${at}.${k}`)); }
    if (s.type === "array") shape(s.items, `${at}[]`);
    // What the paper does not give needs a place, or the whole answer is lost ("schema_enforcement_failed"): a number, or a yes/no that is not plainly one or the other.
    if (s.type === "number" || (s.type === "boolean" && !/\.(readable|is_quotation|stuck|no_pm|has_pm|overdue)$/.test(at))) no.push(`${at}: a ${s.type} that cannot be null`);
  };
  if (b.output_config?.format) shape(b.output_config.format.schema, "answer");
  if (unions > 16) no.push(`${unions} union types`);
  if (b.model !== "claude-opus-5-6") no.push(`model ${b.model}`);
  if (b.temperature !== undefined) no.push("temperature"); if (b.max_tokens > 20000) no.push(`max_tokens ${b.max_tokens}`);
  if (b.messages[0].role !== "user") no.push("the first turn is not the user's");
  for (const m of b.messages) for (const c of Array.isArray(m.content) ? m.content : [{ type: "text", text: m.content }]) {
    if (c.type === "text" && !c.text.trim()) no.push("empty text");
    if (c.type === "image" && !/^image\/(png|jpeg|gif|webp)$/.test(c.source.media_type)) no.push(`picture ${c.source.media_type}`);
    if (c.type === "document" && c.source.type !== "url" && c.source.media_type !== "application/pdf") no.push(`document ${c.source.media_type}`);
  }
  for (const s of SECRET) if (all.includes(s)) no.push(`goes out: ${s}`);
  return no;
}
export const words = (b: Row) => [b.system, ...b.messages.flatMap((m: Row) => Array.isArray(m.content) ? m.content.map((c: Row) => c.text ?? "") : [m.content])].join("\n");
export const refusal = (status: number, type: string, message: string) => Response.json({ type: "error", error: { type, message } }, { status });
export const message = (text: string, more: Row = {}) => Response.json({ id: "m", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", stop_sequence: null, content: [{ type: "text", text }],
  usage: { input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, ...more });
export const answer = (b: Row) => message(b.output_config?.format ? JSON.stringify(reply(Object.keys(b.output_config.format.schema.properties), words(b)) ?? PLAN) : "Sample answer.");
async function claude(b: Row, signal: AbortSignal): Promise<Response> {
  sent.claude.push(b); for (const x of faults(b)) check(`a request that Claude takes (${x})`, false);
  const m = mode.claude, n = sent.claude.length;
  if (typeof m === "function") return await m(b, n) ?? answer(b);
  if (m === "credit") return refusal(400, "invalid_request_error", "Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.");
  if (m === "busy" || (m === "busy once" && n === 1)) return refusal(529, "overloaded_error", "Overloaded");
  if (m === "down") throw new TypeError("connection refused");
  if (m === "slow") return await new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)));
  return m === "garbage" ? message("not what was asked") : m === "cut" || m === "refused" ? message("{", { stop_reason: m === "cut" ? "max_tokens" : "refusal" }) : answer(b);
}
function google(b: Row): Response {
  sent.google.push(b); const all = JSON.stringify(b, (k, v) => (k === "data" ? "…" : v)); for (const s of SECRET) if (all.includes(s)) leaks.add(s);
  if (mode.google !== "ok") return Response.json({ error: { message: "quota" } }, { status: 429 });
  const schema = b.generationConfig?.responseSchema, q = b.contents.flatMap((c: Row) => c.parts.map((p: Row) => p.text ?? "")).join("\n");
  const names = schema ? Object.keys(schema.properties ?? {}) : Object.keys(KNOWN).filter((k) => q.slice(q.lastIndexOf("JSON schema")).includes(`"${k}":`));
  return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: b.generationConfig?.responseMimeType ? JSON.stringify(reply(names, q) ?? PLAN) : "Sample answer." }] } }], usageMetadata: {} });
}

// ---------- the functions, and everything that they call ----------
export const fn: Record<string, (r: Request) => Promise<Response>> = {};
/** A request to the database. */
export const db = { answer: (_q: Request, _u: URL): Promise<Response> => { throw new Error("no database"); } };
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const q = new Request(input, init), u = new URL(q.url);
  if (u.hostname === "api.anthropic.com") return await claude(await q.json(), q.signal);
  if (u.hostname === "generativelanguage.googleapis.com") return google(await q.json());
  if (u.hostname === "api.groq.com") { sent.groq++; return Response.json({ error: "no" }, { status: 429 }); }
  if (u.hostname === "a.r2.cloudflarestorage.com") {
    const f = files.get(decodeURIComponent(u.pathname.split("/").slice(2).join("/")));
    return mode.store === "down" ? new Response("", { status: 503 }) : f ? new Response(f as unknown as BodyInit, { headers: { "content-length": String(f.length) } }) : new Response("", { status: 404 });
  }
  if (u.origin !== DB) throw new Error(`Outside address: ${u.href}`);
  if (u.pathname === "/auth/v1/user") { const id = WHO[(q.headers.get("authorization") ?? "").replace("Bearer ", "")]; return Response.json(id ? { id, email: "person@example.org" } : null, { status: id ? 200 : 401 }); }
  if (u.pathname.startsWith("/storage/")) return mode.store === "down" ? new Response("", { status: 503 }) : Response.json({ statusCode: "404", error: "not_found" }, { status: 400 });
  const f = /^\/functions\/v1\/([\w-]+)$/.exec(u.pathname)?.[1]; if (f) return await fn[f](q);
  return await db.answer(q, u);
};
export async function load(...names: string[]) {
  let caught: (r: Request) => Promise<Response>;
  Object.defineProperty(Deno, "serve", { configurable: true, value: (a: unknown, b: unknown) => { caught = (typeof a === "function" ? a : b) as typeof caught; } });
  for (const f of names) { await import(`../../supabase/functions/${f}/index.ts`); fn[f] = caught!; }
}
/** Asks a function, as a person ("pmo", "head", "guest") or as the timetable ("cron"). */
export const call = async (f: string, body: Row, who = "pmo"): Promise<Row> => {
  const r = await fn[f](new Request("https://x/", { method: "POST", headers: who === "cron" ? { "x-cron-secret": CRON } : { authorization: `Bearer ${who}`, "content-type": "application/json" }, body: JSON.stringify(body) }));
  return { status: r.status, ...(await r.json()) };
};
export const fresh = () => { files.clear(); leaks.clear(); sent.claude = []; sent.google = []; sent.groq = 0; Object.assign(mode, { claude: "ok", google: "ok", keys: ["g1", "g2"], store: "ok" }); };
export const quiet = async (run: () => Promise<void>) => { const e = console.error, w = console.warn, said: unknown[][] = []; console.error = (...a) => { said.push(a); }; console.warn = () => {}; try { await run(); } catch (x) { check(`no crash: ${(x as Error).stack?.slice(0, 600)}`, false); } finally { console.error = e; console.warn = w; } return said; };

const lib = Deno.env.get("PGLITE"); if (!lib) { console.error("PGLITE=<folder of @electric-sql/pglite> is missing"); Deno.exit(2); }
const { PGlite } = await import(`file://${lib}/dist/index.js`), here = new URL(".", import.meta.url).pathname; export const pg = new PGlite();

// ---------- the database: PGlite with the portal's own tables (its clock is JavaScript's, so setNow() sets both) ----------
await pg.exec(await Deno.readTextFile(here + "tables.sql")); await pg.exec(await Deno.readTextFile(here + "../../supabase/migrations/20270101_daily_check.sql"));
export const sql = async (q: string, p: unknown[] = []) => (await pg.query(q, p)).rows as Row[];
export const one = async (q: string, p: unknown[] = []) => Object.values((await sql(q, p))[0] ?? {})[0] as any;
export const TABLES = (await sql("select tablename from pg_tables where schemaname = 'public'")).map((t) => t.tablename as string);

// ---------- PostgREST in short ----------
const lit = (v: unknown): string => v == null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : typeof v === "object" ? `${lit(JSON.stringify(v))}::jsonb` : `'${String(v).replace(/'/g, "''")}'`;
const name = (s: string) => `"${s.replace(/"/g, "")}"`;
const col = (k: string) => { const [c, ...p] = k.split(/->>?/); return p.length ? `(${name(c)}${p.map((x, i) => (k.includes("->>") && i === p.length - 1 ? "->>" : "->") + lit(x)).join("")})` : name(c); };
function cond(k: string, v: string): string {
  const [, not, op, x] = /^(not\.)?(\w+)\.(.*)$/s.exec(v)!, c = col(k), list = () => [...x.slice(1, -1).matchAll(/"((?:[^"\\]|\\.)*)"|([^,]+)/g)].map((m) => lit(m[1] ?? m[2])).join(",") || "null";
  const sign: Record<string, string> = { eq: "=", neq: "<>", lt: "<", lte: "<=", gt: ">", gte: ">=" };
  const s = op === "is" ? `${c} is ${x}` : op === "in" ? `${c}::text in (${list()})` : op === "like" || op === "ilike" ? `${c}::text ${op} ${lit(x.replace(/\*/g, "%"))}` : op === "imatch" ? `${c}::text ~* ${lit(x)}` : op === "ov" || op === "cs" ? `${c} ${op === "ov" ? "&&" : "@>"} ${lit(x)}` : `${c} ${sign[op]} ${lit(x)}`;
  return not ? `not (${s})` : s;
}
export const wrong: string[] = [];      // what the database refused
/** Answers of database functions that are not in this small portal. */
export const rpc: Row = {};
db.answer = async (q, u) => {
  const body = q.method === "GET" ? null : JSON.parse(await q.text() || "null"), prefer = q.headers.get("prefer") ?? "", path = u.pathname.replace("/rest/v1/", "");
  try {
    if (path.startsWith("rpc/")) {
      const f = path.slice(4), args = Object.entries(body ?? {}).map(([k, v]) => `${name(k)} => ${lit(v)}`).join(", ");
      if (f === "get_gemini_keys") return Response.json(mode.keys); if (f in rpc) return Response.json(rpc[f]);
      const [p] = await sql("select proretset as many, prorettype::regtype::text as type from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace", [f]);
      if (!p) return Response.json([]);
      if (p.many) return Response.json(await one(`select coalesce(json_agg(x), '[]') from public.${name(f)}(${args}) x`));
      const r = await one(`select to_json(public.${name(f)}(${args}))`); return p.type === "void" ? new Response(null, { status: 204 }) : Response.json(r);
    }
    if (!TABLES.includes(path)) return Response.json([]);      // a view or a table that is not in this small portal
    const where: string[] = [], on = u.searchParams.get("on_conflict");
    for (const [k, v] of u.searchParams) if (k === "or") where.push(`(${v.slice(1, -1).split(/,(?![^()]*\))/).map((x) => { const i = x.indexOf("."); return cond(x.slice(0, i), x.slice(i + 1)); }).join(" or ")})`); else if (!["select", "order", "limit", "offset", "on_conflict"].includes(k)) where.push(cond(k, v));
    const w = where.length ? ` where ${where.join(" and ")}` : "", t = name(path), cols = (u.searchParams.get("select") ?? "*").split(/,(?![^()]*\))/).map((c) => c === "*" ? c : /\(/.test(c) ? `null as ${name(c.split("(")[0])}` : ((to, from = to) => `${col(from)} as ${name(to)}`)(...(c.split(":") as [string, string?]))).join(", ");
    if (q.method === "GET") {
      const order = (u.searchParams.get("order") ?? "").split(",").filter(Boolean).map((o) => { const [c, ...d] = o.split("."); return `${col(c)} ${d.includes("desc") ? "desc" : "asc"}${d.includes("nullsfirst") ? " nulls first" : d.includes("nullslast") ? " nulls last" : ""}`; }).join(", ");
      return Response.json(await one(`select coalesce(json_agg(x), '[]') from (select ${cols} from ${t}${w}${order ? ` order by ${order}` : ""} limit ${Math.min(1000, Number(u.searchParams.get("limit") ?? 1000))} offset ${Number(u.searchParams.get("offset") ?? 0)}) x`));
    }
    const rows = Array.isArray(body) ? body : [body], keys = Object.keys(rows[0] ?? {}).map(name);
    if (rows.some((r) => Object.keys(r).length !== keys.length)) throw new Error("PGRST102: all rows need the same keys");
    const change = q.method === "PATCH" ? `update ${t} set (${keys.join(", ")}) = (select ${keys.join(", ")} from jsonb_populate_record(null::${t}, $1::jsonb))${w}`
      : `insert into ${t} (${keys.join(", ")}) select ${keys.join(", ")} from jsonb_populate_recordset(null::${t}, $1::jsonb)${on ? ` on conflict (${on}) do ${prefer.includes("merge") ? `update set ${keys.map((k) => `${k} = excluded.${k}`).join(", ")}` : "nothing"}` : ""}`;
    const out = await one(`with x as (${change} returning *) select coalesce(json_agg(x), '[]') from x`, [JSON.stringify(q.method === "PATCH" ? body : rows)]);
    return prefer.includes("representation") ? Response.json(out, { status: q.method === "POST" ? 201 : 200 }) : new Response(null, { status: q.method === "POST" ? 201 : 204 });
  } catch (e) { wrong.push(`${q.method} ${path}: ${(e as Error).message}`); return Response.json({ message: (e as Error).message }, { status: 400 }); }
};
// ---------- a small portal ----------
export const U = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const add = async (t: string, ...rows: Row[]) => { for (const r of rows) { const k = Object.keys(r).map(name).join(", "); await pg.query(`insert into ${name(t)} (${k}) select ${k} from jsonb_populate_record(null::${name(t)}, $1::jsonb)`, [JSON.stringify(r)]); } };
export const project = (n: number, more: Row = {}) => add("projects", { id: U(n), code: `IT.270000-0${n}`, name: `Sample project ${n}`, portfolio: "capex", workflow_stage: "approved", campus: "Sample Campus", created_at: "2026-12-01T00:00:00Z", ...more });
/** A file of a project. */
export const paper = async (n: number, name: string, bytes: Uint8Array | null, more: Row = {}) => { const path = `${U(1)}/${n}-${name}`; if (bytes) files.set(`project-attachments/${path}`, bytes); await add("project_attachments", { id: U(n), project_id: U(1), file_name: name, file_path: path, file_size: bytes?.length ?? 9, mime_type: mimeOf(name), kind: "document", uploaded_at: "2027-01-04T05:00:00Z", ...more }); };
/** A paper of a purchase request. */
export const pr = async (n: number, kind: string, name: string, bytes: Uint8Array, more: Row = {}) => { const path = `${U(1)}/${n}-${name}`; files.set(`project-attachments/${path}`, bytes); await add("pmo_pr_documents", { id: U(n), task_id: U(900), kind, file_name: name, file_path: path, mime_type: mimeOf(name), size_bytes: bytes.length, created_at: "2027-01-04T05:00:00Z", ...more }); };
/** The PDD lists the files that the portal has of it, in their slots. */
export const lists = (n: number, where = "true") => sql(`update epdd_pdds set pdd = jsonb_set(pdd, '{file_slots}', (select coalesce(jsonb_agg(jsonb_build_object('category', category, 'title', title, 'file', file_name) order by id), '[]') from epdd_files where pdd_id = ${n} and category not like 'charter%' and (${where}))) where id = ${n}`);
export const pdd = async (n: number, attached: Row = {}, more: Row = {}) => {
  await add("epdd_pdds", { id: n, pdd_number: `PDD-2027-0${n}`, project_name: "Chairs", campus: "Sample Campus", grand_total: 250000, currency: "PKR", queue: "manage", epdd_status: "DF Approval Pending", first_seen_at: "2027-01-04T05:00:00Z", ...more,
    pdd: more.pdd ?? { opportunity: `There are too few chairs. ${contact}`, lines: [] } });
  for (const [i, [name, bytes]] of Object.entries(attached).entries()) { const path = `${n}/general/${name}`; if (bytes) files.set(`epdd-files/${path}`, bytes); await add("epdd_files", { id: n * 10 + i, pdd_id: n, category: name.endsWith(".html") ? "charter_html" : "general", title: `Paper ${i}`, file_name: name, storage_path: path, mime: mimeOf(name), size_bytes: bytes?.length ?? 9, status: bytes ? "stored" : "failed", attempts: 1, fetched_at: "2027-01-04T05:10:00Z" }); }
  await lists(n);
};
let tests = 0;
/** One test: everything starts anew, on Tuesday 5 January 2027, 8:00 in Pakistan. LOUD=1 shows what the functions wrote to their log. */
export async function test(title: string, go: () => Promise<void>) {
  const want = Deno.args[0] ?? "", part = /^(\d+)\/(\d+)$/.exec(want);      // a part of the name, or 1/4 = the first of four parts (they can run side by side)
  if (part ? tests++ % Number(part[2]) !== Number(part[1]) - 1 : !title.includes(want)) return;
  count.now = title; fresh(); wrong.length = 0; for (const k of Object.keys(rpc)) delete rpc[k]; setNow("2027-01-05T03:00:00Z");
  await pg.exec(`truncate ${TABLES.map(name).join(", ")}, net.calls, vault.decrypted_secrets restart identity`);
  await add("user_profiles", ...Object.entries(WHO).map(([k, id]) => ({ id, username: k, full_name: `Sample ${k}`, role: k === "pmo" ? "pmo" : k === "manager" ? "project_manager" : "guest", is_active: true })));
  await add("settings", { key: "head_pmo", value: { user_ids: [WHO.head] } }); await pg.exec(`insert into vault.decrypted_secrets values ('project_url', '${DB}'), ('cron_secret', '${CRON}')`);
  const said = await quiet(go);
  same("the database refused nothing", wrong, []); check(`no contact detail goes to Google (${[...leaks].join(", ")})`, !leaks.size); check("Groq is never asked", !sent.groq);
  if (said.length && Deno.env.get("LOUD")) console.log(title, said.map((s) => s.map(String).join(" ").slice(0, 300)));
}
