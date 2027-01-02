// Claude Opus 5.6 for every reader and helper of the portal (PMO, 1 Jan 2027: "everywhere in the portal Claude Opus 5.6 should be used …
// Gemini should never be used; if Claude is unreachable it should say Claude unavailable and give option to use Gemini").
// askClaude() asks Claude and nobody else. Without an answer it says why: `unavailable` (no credit, the day's limit, busy, not reachable,
// too slow) or something about this one file or answer. noAnswer() turns that into what the page shows: "Claude is unavailable right now",
// the reason, and the buttons "Try again" and "Use Gemini". Only that second button, pressed by a person, leads to askGemini() in google.ts.
// Each reading keeps the name of the model that gave it. Every call writes one ai_usage row; its job is "read:<what>" for papers and
// "help:<what>" for small helpers; the error of a failed one begins with its Code. The assistant's own calls are in ai/llm.ts.
import Anthropic from "npm:@anthropic-ai/sdk@0.71.0";
import { Buffer } from "node:buffer";
import { scrub } from "../ai/pure.ts";
import { toDb } from "./body.ts";

type Row = Record<string, unknown>;
export const CLAUDE = "claude-opus-5-6";
const PRICE = { in: 4, out: 20, cacheRead: 0.2, cacheWrite: 5 };     // USD per million tokens
export const MAX_PICTURE = 7 * 1024 * 1024;     // one picture: Claude takes 10 MB as text, which is 7.5 MB as a file
export const MAX_FILES = 31 * 1024 * 1024;     // all files of one question: more does not fit into a function's memory
const env = (n: string) => (Deno.env.get(n) ?? "").trim();
// USD a day (Pakistan's day) for all readers together, and for all helpers together. Work that nobody waits for stops RESERVE earlier.
const RESERVE = 3;
const dayLimit = (family: string) => family === "read" ? Number(env("AI_READ_DAY_CAP_USD") || 20) : Number(env("AI_HELP_DAY_CAP_USD") || 10);

export type Doc = { name: string; title?: string; bytes?: Uint8Array; text?: string; link?: string };     // a file; its text (Word, Excel); a link to a large PDF
export type Ask = {
  job: string;                // read:<what> or help:<what>
  ref: string;                // the id of what is read, or of the person who asked
  system: string;
  intro?: string;             // said before the files
  docs?: Doc[];
  outro?: string;             // said after them
  turns?: { role: string; content: string }[];     // a conversation, instead of intro, docs and outro
  schema?: Row;               // the answer's shape as it is written for Google; without one the answer is data.text
  json?: true;                // (Gemini only) the answer is JSON in a shape that the text itself describes
  effort?: "low" | "medium" | "high";
  maxTokens?: number;         // thinking included; at most 20,000 (more needs streaming)
  until: number;              // epoch ms by which Claude must have answered
  background?: boolean;       // nobody waits for it: it leaves RESERVE of the day's limit to people
  signal?: AbortSignal;
};
// Why there is no answer. The first six: Claude cannot be asked at all just now, whatever the question is. "file": Claude cannot open it (Gemini
// perhaps can, as with an iPhone's HEIC photo); "paper": nobody can (protected, empty, not in the store); "store": the file store does not answer.
const AWAY = ["credit", "limit", "key", "busy", "down", "slow"] as const, OTHER = ["file", "paper", "store", "answer", "cancelled"] as const;
export type Code = typeof AWAY[number] | typeof OTHER[number];
// reason: for the person; error: for the log, "code: reason [what the API said]"; logged: ai_usage already has its row; file: which of the question's files
// the API refused (the first is 0), where it says so.
export type Missing = { ok: false; code: Code; reason: string; error: string; logged?: true; cost?: number; file?: number };
export type Answer = { ok: true; model: string; data: Row; cost: number } | Missing;
export const isAway = (code: Code) => (AWAY as readonly string[]).includes(code);

// ---------- no answer, in words ----------
// What the PMO and the Head PMO read. Everybody else reads nothing about credit, key or limits.
const WHY: Record<Code, string> = { credit: "The credit for Claude is used up.", limit: "Today's limit for Claude is reached. It starts again at midnight.",
  key: "The portal's key for Claude is missing or not accepted.", busy: "It is busy. Please try again in a minute.", down: "It cannot be reached.",
  slow: "It did not answer in time.", file: "The file could not be opened.", paper: "The file could not be opened.", store: "The file store does not answer just now. Please try again in a minute.", answer: "It was cut short or could not be checked. Please try again.", cancelled: "Cancelled." };
const OFFICE_ONLY = ["credit", "limit", "key"];
export const missing = (code: Code, error = "", reason = WHY[code]): Missing => ({ ok: false, code, reason, error: `${code}: ${reason}${error ? ` [${error}]` : ""}`.slice(0, 250) });
/** What a page gets: HTTP 503 (Claude is unavailable) or 422 (this file, this answer). `error` is the whole sentence for a page that knows nothing else. */
export function noAnswer(m: Missing, o: { office?: boolean; gemini?: boolean } = {}): { status: number; body: Row } {
  const unavailable = isAway(m.code) && !o.gemini, office = o.office !== false;
  const title = m.code === "paper" ? "This file cannot be read" : m.code === "store" ? "This file could not be fetched" : o.gemini ? "Gemini did not answer either" : unavailable ? "Claude is unavailable right now"
    : m.code === "file" ? "Claude could not read this file" : "Claude gave no usable answer";
  const reason = office || !OFFICE_ONLY.includes(m.code) ? m.reason : WHY.down;
  return { status: unavailable || (o.gemini && isAway(m.code)) ? 503 : 422,
    body: { ok: false, unavailable, title, reason, error: `${title}. ${reason}`, offer_gemini: !["paper", "store", "cancelled"].includes(m.code), ...(office ? { detail: m.error } : {}) } };
}
/** An error of the API → its Code. */
export function codeOf(e: any): Code {
  const status = Number(e?.status) || 0, text = String(e?.message ?? e);
  if (status === 402 || /credit balance|billing|usage limits?/i.test(text)) return "credit";
  if (status === 401 || status === 403) return "key";
  if ([429, 503, 529].includes(status) || /overloaded|rate.?limit/i.test(text)) return "busy";
  if (status === 413) return "file";
  if (status === 404 || status >= 500) return "down";
  if (status) return "answer";
  return e instanceof Anthropic.APIConnectionTimeoutError || /timed? ?out/i.test(text) ? "slow" : e instanceof Anthropic.APIConnectionError ? "down" : "answer";
}
/** What the API said, without its JSON and without the place in the request ("messages.0.content.1.document.source.base64.data: "). */
const said = (e: any) => String(e?.error?.error?.message ?? e?.message ?? e).replace(/^[\w.[\]]+: /, "");
const TOO_LARGE = "It is too large. Upload a smaller copy.";
/** What the API says about a file that it refuses. Null when it speaks of something else (the question, a link that it could not open): then the file gets
 *  no blame, and is tried again. */
function fileFault(text: string): [Code, string] | null {
  if (/download|fetch|\burls?\b|schema|output_config|unexpected|expected tags|extra inputs|not permitted/i.test(text)) return null;
  if (/password|encrypt/i.test(text)) return ["paper", "It is protected with a password."];
  if (!/\b(pdfs?|images?|pictures?|documents?|files?|pages?|too long|context limit)\b/i.test(text)) return null;
  const much = /too (large|long|many)|exceed|max|at most|more than|limit/i.test(text);
  return ["file", much ? /\bpages?\b/i.test(text) ? "It has too many pages. Upload it in parts." : TOO_LARGE : WHY.file];
}

// ---------- the shape of the answer ----------
const typeOf = (s: Row) => String(s?.type ?? (s?.properties ? "object" : "string")).toLowerCase();
/** Google's schema → Claude's: small type names, every field required, nothing else allowed. What may be missing comes as "" (text) or null (a number, a
 *  yes or no). An answer that finds no place in the schema is lost and paid for ("schema_enforcement_failed"): a field that the reader's schema does not
 *  require may always be null. */
export function jsonSchema(s: any, free = false): any {
  const type = typeOf(s), about = s.description ? { description: s.description } : {};
  if (type === "object") {
    const keys = [...new Set<string>([...(s.propertyOrdering ?? []), ...Object.keys(s.properties ?? {})])].filter((k) => s.properties?.[k]);
    return { type, ...about, additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map((k) => [k, jsonSchema(s.properties[k], !s.required?.includes(k))])) };
  }
  if (type === "array") return { type, ...about, items: jsonSchema(s.items ?? { type: "string" }) };
  if (type === "string") return { type, ...about, ...(s.enum ? { enum: s.enum } : {}) };
  return { type: s.nullable || free ? [type, "null"] : type, ...about };
}
/** "" (or the word "null") → null where the reader's schema allows a missing text, so that its own clean-up sees what it always saw. */
export function blanks(v: any, s: any): any {
  const type = typeOf(s ?? {});
  if (type === "object" && v && typeof v === "object" && !Array.isArray(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blanks(x, s?.properties?.[k] ?? {})]));
  if (type === "array" && Array.isArray(v)) return v.map((x) => blanks(x, s?.items ?? {}));
  return s?.nullable && typeof v === "string" && /^(null)?$/i.test(v.trim()) ? null : v;
}
const TIMES = new Map([["k", 1e3], ["thousand", 1e3], ["lakh", 1e5], ["lac", 1e5], ["million", 1e6], ["mn", 1e6], ["crore", 1e7], ["billion", 1e9], ["bn", 1e9]]);
/** A number that came as a text: "Rs. 370,000/-", "1.5 million", "12 Nos", "100 m2", "(5,000)". Null unless the text holds exactly one; "12 m" may be metres
 *  or millions. A word like "thousand" counts only right behind the number, not in "250,000/- (Two Hundred Fifty Thousand only)". */
export function numberOf(v: unknown): number | null {
  if (typeof v === "number") return isFinite(v) ? v : null;
  const t = String(v ?? "").toLowerCase().trim().replace(/,(?=\d)/g, "").replace(/(?<!\p{L})(?:mm|cm|km|m|ft|in)[23²³](?!\d)/gu, " ");
  const all = [...t.matchAll(/(?:(?<![\p{L}\d.])-)?(?:\d+(?:\.\d+)?|(?<![\p{L}\d])\.\d+)/gu)], one = all[0];
  const word = one && /^[\s(-]*(\p{L}+?)s?(?!\p{L})/u.exec(t.slice(one.index + one[0].length))?.[1], times = TIMES.get(word ?? "") ?? 1;
  if (all.length !== 1 || word === "m") return null;
  const n = Number(one[0]) * (/^\((rs\.?|pkr)?[\s\d.]+(\/-)?\)$/.test(t) ? -1 : 1);
  return times > 1 ? Math.round(n * times) : n;
}
/** An answer that was given in words, put into the shape: a number may have come as "1,250", a choice as "Not measurable". Throws when it has another shape,
 *  or a reading in which nothing was found would look like a good one. at: the field, "" for the whole answer. */
export function fit(v: any, s: any, at = ""): any {
  const type = typeOf(s ?? {});
  if (type === "object") {
    const keys = Object.keys(s.properties ?? {}), own = v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v) : null, other = (own ?? []).filter((k) => !keys.includes(k));
    if (!at && own?.length === 1 && other.length) return fit(v[own[0]], s);     // the answer in an envelope
    if (!own && (!at || v != null)) throw new Error(`${at || "the answer"} is no object`);
    const gone = own ? keys.filter((k) => !own.includes(k)) : [];
    const lost = gone.find((k) => other.length || (!at && (gone.length === keys.length || (s.required?.includes(k) && /object|array/.test(typeOf(s.properties[k]))))));
    if (lost) throw new Error(`no ${lost}${other.length ? `, but ${other.join(", ")}` : ""}`);
    return Object.fromEntries(keys.map((k) => [k, fit(v?.[k], s.properties[k], k)]));
  }
  if (type === "array") {
    if (v != null && v !== "" && !Array.isArray(v)) throw new Error(`${at} is no list`);
    return (v || []).map((x: any) => fit(x, s.items ?? {}, at));
  }
  if (type === "boolean") { const word = /^(?:(true|yes|y|1)|false|not?|n|0)(?![\w/])/i.exec(String(v ?? "").trim()); return word && !!word[1]; }     // null: nobody said so
  if (type === "number" || type === "integer") return numberOf(v);
  const text = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v), flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\d]/gu, "").replace(/s$/, "");
  return s.enum ? (flat(text) && s.enum.find((e: string) => flat(e) === flat(text))) || "" : text;
}
/** The JSON objects in a text, whatever is said around them. */
function objectsIn(text: string): string[] {
  const out: string[] = []; let from = 0, deep = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = deep > 0;
    else if (c === "{") { if (!deep++) from = i; }
    else if (c === "}" && deep && !--deep) out.push(text.slice(from, i + 1));
  }
  return out;
}
/** An answer in words → the shape: its last object that has it, because Claude may correct itself. A line break inside a text and a comma too many are
 *  forgiven. Throws with the reason and the place. */
function spoken(text: string, s: Row): Row {
  const all = objectsIn(text).reverse(); let why = "";
  for (const raw of all.length ? all : [text.slice(Math.max(0, text.indexOf("{")))]) {
    const json = raw.replace(/[\u0000-\u001f]+/g, " ").replace(/,(?=\s*[}\]])/g, "");
    try { return fit(JSON.parse(json), s); }
    catch (e) { const said = String((e as Error).message), at = Number(/position (\d+)/.exec(said)?.[1] ?? NaN); why ||= said.replace(/ in JSON at .*/, "") + (at >= 0 ? ` at: ${scrub(json.slice(0, at)).slice(-60)}⟨here⟩${scrub(json.slice(at)).slice(0, 20)}` : ""); }
  }
  throw new Error(why);
}

// ---------- files ----------
/** Buffer packs 19 MB in 15 ms; a loop with btoa needed 600, and a function has only about two seconds of computing time. */
export const b64 = (bytes: Uint8Array) => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
/** What a file really is: its first bytes decide, not its name. */
export function kindOf(b: Uint8Array): string | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return "image/webp";
  for (let i = 0; i < Math.min(b.length - 4, 1024); i++) if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46) return "application/pdf";
  return null;
}
/** "File 2: Quotation (offer.pdf)", and its text in a frame that the text itself cannot close. No e-mail address, phone or identity number in either. */
export const nameOf = (d: Doc) => scrub((d.title && d.title !== d.name ? `${d.title} (${d.name})` : d.name).replace(/["<>\s]+/g, " ").trim()).slice(0, 200);
export const labelOf = (d: Doc, i: number) => `File ${i + 1}: ${nameOf(d)}`;
export const framed = (text: string) => `<document>\n${scrub(text).replace(/<(?=\/?document\b)/gi, "‹")}\n</document>`;
/** An iPhone's photo (HEIC), whatever its name says. */
export const isHeic = (b: Uint8Array) => /^ftyp(he|mif|msf|avi)/.test(String.fromCharCode(...b.subarray(4, 12)));
/** A file that Claude cannot open; its message is for the person. */
class FileFault extends Error {}
/** Why Claude cannot open this file, for the person; "" when it can. */
export function faultOf(d: Doc): string {
  const bytes = d.bytes ?? new Uint8Array(), kind = kindOf(bytes);
  if (d.text != null || kind === "application/pdf") return "";
  return !kind ? `Claude cannot open this kind of file (${isHeic(bytes) ? "HEIC" : /\.(\w{1,5})$/.exec(d.name)?.[1]?.toUpperCase() ?? "unknown"}). Save it as PDF, JPG or PNG.` : d.link || bytes.length > MAX_PICTURE ? "The picture is larger than 7 MB." : "";
}
/** A file as Claude takes it, with its number and name before it: two parts of the question. Throws a FileFault for what Claude cannot open. */
function fileBlocks(d: Doc, i: number): Row[] {
  const label = { type: "text", text: labelOf(d, i) }, fault = faultOf(d);
  if (fault) throw new FileFault(fault);
  if (d.text != null) return [label, { type: "text", text: framed(d.text) }];
  const bytes = d.bytes ?? new Uint8Array(), kind = kindOf(bytes);
  if (d.link) return [label, { type: "document", source: { type: "url", url: d.link } }];
  return [label, { type: kind === "application/pdf" ? "document" : "image", source: { type: "base64", media_type: kind, data: b64(bytes) } }];
}

// ---------- the cost ----------
const db = (path: string, init: RequestInit = {}) => fetch(`${env("SUPABASE_URL")}/rest/v1/${path}`, { signal: AbortSignal.timeout(5_000), ...init,
  headers: { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });
/** What a family of calls has cost since midnight in Pakistan; 0 when the database does not say. */
export async function spentToday(family = "read"): Promise<number> {
  const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
  const rows = await db(`ai_usage?select=cost_usd&job=like.${family}:*&cost_usd=gt.0&at=gte.${day}T00:00:00%2B05:00`).then((r) => r.ok ? r.json() : null).catch(() => null);
  return Array.isArray(rows) ? (rows as Row[]).reduce((s: number, x) => s + Number(x.cost_usd || 0), 0) : 0;
}
/** Why Claude cannot be asked now, as far as the portal knows it before asking: no key, or the day's limit. */
export async function barred(family = "read", background = false): Promise<Missing | null> {
  if (!env("ANTHROPIC_API_KEY")) return missing("key", "no key");
  const spent = await spentToday(family), limit = dayLimit(family) - (background ? RESERVE : 0);
  return spent < limit ? null : missing("limit", `${family}: USD ${spent.toFixed(2)} of ${limit} spent today`, background ? "The daily check has used its part of today's limit for Claude. It goes on tomorrow morning." : undefined);
}
export async function logUse(row: Row): Promise<void> {
  await db("ai_usage", { method: "POST", headers: { Prefer: "return=minimal" }, body: toDb(row) }).then((r) => r.body?.cancel()).catch(() => {});
}
export const costOf = (u: any) => ((u?.input_tokens || 0) * PRICE.in + (u?.output_tokens || 0) * PRICE.out +
  (u?.cache_read_input_tokens || 0) * PRICE.cacheRead + (u?.cache_creation_input_tokens || 0) * PRICE.cacheWrite) / 1e6;
const usageRow = (a: Ask, r: any, ms: number): Row => ({ job: a.job, ref: a.ref, model: r?.model || CLAUDE,
  input_tokens: r?.usage?.input_tokens, output_tokens: r?.usage?.output_tokens, cache_read_tokens: r?.usage?.cache_read_input_tokens,
  cache_write_tokens: r?.usage?.cache_creation_input_tokens, cost_usd: costOf(r?.usage).toFixed(5), ms });

// ---------- the question ----------
const BLANKS = `\n\nWhere the material does not give something, return an empty string for a text and null for a number or a yes/no that may be null; never guess.`;
/** The request as it goes to Claude. Throws when a file cannot go. */
export function request(a: Omit<Ask, "until" | "job" | "ref">): Row {
  const docs = a.docs ?? [], say = (text?: string) => text ? [{ type: "text", text: scrub(text) }] : [];
  if (docs.reduce((s, d) => s + (d.link ? 0 : d.bytes?.length ?? 0), 0) > MAX_FILES) throw new FileFault(docs.length > 1 ? "The files are larger than 31 MB together." : "It is larger than 31 MB.");
  return { model: CLAUDE, max_tokens: a.maxTokens ?? 8000, thinking: { type: "adaptive" },
    output_config: { effort: a.effort ?? "medium", ...(a.schema ? { format: { type: "json_schema", schema: jsonSchema(a.schema) } } : {}) },
    system: a.system + (a.schema ? BLANKS : ""),
    messages: a.turns ? a.turns.map((t) => ({ role: t.role, content: scrub(t.content) })) : [{ role: "user", content: [...say(a.intro), ...docs.flatMap(fileBlocks), ...say(a.outro)] }] };
}
/** The same request with the shape in words instead of the schema, for an answer that the schema would not let through. */
const inWords = (body: Row, schema: Row): Row => ({ ...body, output_config: { effort: (body.output_config as Row).effort },
  system: `${body.system}\n\nReply with one JSON object and nothing else, in this shape (JSON Schema): ${JSON.stringify(jsonSchema(schema))}\nWrite numbers without thousands separators and no double quotation mark inside a text (24 in, not 24").` });
const MISFIT = "schema_enforcement_failed";
/** Claude's message → the answer in the asked shape. Throws when it refused, was cut off or is not readable. free: it was asked for in words. */
export function answerOf(r: any, schema?: Row, free = false): Row {
  const texts = (r?.content ?? []).filter((b: any) => b.type === "text").map((b: any) => String(b.text)), text = (schema && !free ? texts.at(-1) ?? "" : texts.join("")).trim();
  if (r?.stop_reason !== "end_turn") throw new Error(`${r?.stop_reason ?? "no answer"}${r?.stop_reason === MISFIT && text ? ` after: ${scrub(text).slice(-120)}` : ""}`);
  if (!text) throw new Error("empty answer");
  if (!schema) return { text };
  try { return blanks(free ? spoken(text, schema) : JSON.parse(text), schema); } catch (e) { throw new Error(`unreadable answer: ${(e as Error).message}`); }
}

export async function askClaude(a: Ask): Promise<Answer> {
  const bar = await barred(a.job.split(":")[0], a.background);
  if (bar) return bar;
  let body: Row;
  try { body = request(a); } catch (e) { return e instanceof FileFault ? missing("file", "", e.message) : missing("answer", (e as Error).message); }
  const client = new Anthropic({ apiKey: env("ANTHROPIC_API_KEY"), maxRetries: 0 });
  let free = false, paid = 0;
  for (let again = false; ; again = true) {
    const t0 = Date.now(), left = a.until - t0;
    if (left < 4_000) return missing("slow", "out of time");
    let no: Missing;
    const end = AbortSignal.timeout(left);     // the SDK's own limit ends with the first byte of the answer
    try {
      const r: any = await client.messages.create((free ? inWords(body, a.schema!) : body) as any, { timeout: left, signal: a.signal ? AbortSignal.any([end, a.signal]) : end } as any);
      const use = usageRow(a, r, Date.now() - t0); paid += costOf(r.usage);
      try {
        const data = answerOf(r, a.schema, free);
        await logUse({ ...use, ok: true });
        return { ok: true, model: r.model || CLAUDE, data, cost: paid };
      } catch (e) {     // paid for, but not usable; one that the schema held back is asked for once more, in words
        no = missing("answer", (e as Error).message);
        const more = !free && !!a.schema && r?.stop_reason === MISFIT && a.until - Date.now() > 15_000;
        if (more) { await logUse({ ...use, job: `${a.job.split(":")[0]}:form`, ref: `${a.job} ${a.ref ?? ""}`, ok: false, error: no.error }); free = true; continue; }     // its own name: no try of the paper's
        await logUse({ ...use, ok: false, error: no.error });
        return { ...no, logged: true, cost: paid };
      }
    } catch (e) {
      if (a.signal?.aborted) return missing("cancelled");
      const text = String((e as Error)?.message ?? e); let code = end.aborted ? "slow" as Code : codeOf(e), words: string | undefined;
      if (code === "file") [code, words] = fileFault(said(e)) ?? ["file", TOO_LARGE];
      else if (code === "answer" && Number((e as Row)?.status) === 400 && a.docs?.some((d) => d.bytes)) [code, words] = fileFault(said(e)) ?? [code];
      no = missing(code, `${(e as Row)?.status ?? ""} ${text}`.trim(), words);
      // "messages.0.content.4.document…": the fifth part of the question, which is the words before the files, and two parts for each file.
      const part = Number(/\bmessages\.0\.content\.(\d+)/.exec(text)?.[1] ?? NaN), n = Math.floor((part - (a.intro ? 1 : 0)) / 2);
      if (["file", "paper"].includes(code) && a.docs?.[n]) no.file = n;
      const ms = Date.now() - t0;
      // What was written until we gave up may be billed, and the API does not say how much: counted as 75 tokens a second, so that the day's limit sees it.
      await logUse({ job: a.job, ref: a.ref, model: CLAUDE, ok: false, error: no.error, ms, ...(code === "slow" ? { cost_usd: (ms / 1000 * 75 * PRICE.out / 1e6).toFixed(5) } : {}) });
      // Only a busy moment is worth a second try.
      if (again || code !== "busy" || a.until - Date.now() < 15_000) return { ...no, logged: true, ...(paid ? { cost: paid } : {}) };
      await new Promise((res) => setTimeout(res, 2_000));
    }
  }
}
