// Google's Gemini, for one case only: Claude gave no answer and a person pressed "Use Gemini" (PMO, 1 Jan 2027: "google gemini should never be
// used; if Claude is unreachable it should say Claude unavailable and give option to use Gemini"). Nothing in the portal may call this by
// itself. What Gemini read keeps its name, and the daily check lets Claude read it again.
// Order: 3.5 Flash Lite on key 1, key 2, then 3.1 Flash Lite on key 1, key 2 (two Google projects, free tier, each with its own quota).
import { type Answer, type Ask, askClaude, b64, framed, kindOf, labelOf, logUse, missing, type Missing } from "./claude.ts";
import { scrub } from "../ai/pure.ts";

type Row = Record<string, unknown>;
const URL_ = "https://generativelanguage.googleapis.com/v1beta/models";
// Each Gemini model has its own free quota, so the second is a real second chance.
export const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
// What a failed Gemini call means for the chain: quota or overload tries the next key, a model Google has retired or does not serve tries the
// next model (12 Oct 2026), anything else (a bad request, a refused key) stops.
export function geminiFailure(status: number, body: string): "next_key" | "next_model" | "stop" {
  if (status === 429 || status >= 500) return "next_key";
  if (status === 404) return "next_model";
  if ((status === 400 || status === 403) &&
      /\bmodels?\b[^]{0,160}?\b(not found|not supported|no longer (?:available|supported)|deprecated|retired|discontinued|unavailable|shut ?down)\b/i.test(body)) return "next_model";
  return "stop";
}

const env = (n: string) => (Deno.env.get(n) ?? "").trim();
export async function geminiKeys(): Promise<string[]> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/get_gemini_keys`, { method: "POST", body: "{}",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" } }).catch(() => null);
  const keys = r?.ok ? await r.json().catch(() => null) : null;
  return Array.isArray(keys) ? keys.filter(Boolean) : [];
}
const MIME: Record<string, string> = { heic: "image/heic", heif: "image/heif", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

/** The same question as for Claude, put to Gemini. `tryMs`: how long one try may take. */
export async function askGemini(a: Ask, tryMs = a.job.startsWith("help:") ? 15_000 : 55_000): Promise<Answer> {
  if (a.docs?.some((d) => d.link)) return missing("file", "", "The file is too large for Gemini.");
  const say = (text?: string): Row[] => text ? [{ text: scrub(text) }] : [], keys = await geminiKeys();
  const contents = a.turns ? a.turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: say(t.content) }))
    : [{ role: "user", parts: [...say(a.intro), ...(a.docs ?? []).flatMap((d, i): Row[] => [{ text: labelOf(d, i) }, d.text != null ? { text: framed(d.text) }
      : { inline_data: { mime_type: kindOf(d.bytes!) ?? MIME[/\.(\w+)$/.exec(d.name)?.[1]?.toLowerCase() ?? ""] ?? "application/pdf", data: b64(d.bytes!) } }]), ...say(a.outro)] }];
  const body = JSON.stringify({ system_instruction: { parts: [{ text: a.system }] }, contents,
    generationConfig: { temperature: 0, maxOutputTokens: Math.max(4000, a.maxTokens ?? 8000), ...(a.schema || a.json ? { responseMimeType: "application/json" } : {}), ...(a.schema ? { responseSchema: a.schema } : {}) } });
  let no: Missing = missing("key", "", "The portal has no key for it.");
  const fail = async (code: Parameters<typeof missing>[0], label: string, why: string, ms: number) => {
    no = { ...missing(code, `${label}: ${why}`), logged: true };
    await logUse({ job: a.job, ref: a.ref, model: label, ok: false, error: no.error, ms, cost_usd: 0 });
  };
  outer: for (const model of GEMINI_MODELS) for (const [ki, key] of keys.entries()) {
    const left = a.until - Date.now(), t0 = Date.now(), label = ki ? `${model} (key ${ki + 1})` : model;
    if (a.signal?.aborted) return missing("cancelled");
    if (left < 4_000) break outer;
    const ctl = new AbortController(), stop = () => ctl.abort(), t = setTimeout(stop, Math.min(tryMs, left));
    a.signal?.addEventListener("abort", stop);
    try {
      const res = await fetch(`${URL_}/${model}:generateContent`, { method: "POST", signal: ctl.signal, headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body });
      if (!res.ok) {
        const text = await res.text(), next = geminiFailure(res.status, text);
        await fail(next === "next_key" ? "busy" : next === "next_model" ? "down" : "answer", label, `${res.status} ${text}`, Date.now() - t0);
        if (next === "next_key") continue;
        if (next === "next_model") continue outer;
        break outer;
      }
      const out = await res.json(), use = out?.usageMetadata ?? {};
      const text = (out?.candidates?.[0]?.content?.parts ?? []).filter((p: Row) => p.text && !p.thought).map((p: Row) => p.text).join("").trim();
      let data: Row | null = null;
      try { data = !text ? null : a.schema || a.json ? JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) : { text }; } catch { /* unreadable: the next one */ }
      if (!data) { await fail("answer", label, text ? "unreadable answer" : `empty (${out?.candidates?.[0]?.finishReason})`, Date.now() - t0); continue; }
      await logUse({ job: a.job, ref: a.ref, model: label, ok: true, input_tokens: use.promptTokenCount, output_tokens: use.candidatesTokenCount, ms: Date.now() - t0, cost_usd: 0 });
      return { ok: true, model: label, data, cost: 0 };
    } catch (e) {
      if (a.signal?.aborted) return missing("cancelled");
      await fail(ctl.signal.aborted ? "slow" : "down", label, String((e as Error).message ?? e), Date.now() - t0);     // one that hangs is skipped
    } finally { clearTimeout(t); a.signal?.removeEventListener("abort", stop); }
  }
  return no;
}
/** The one door for readers and helpers: Claude, or Gemini when the person pressed "Use Gemini". */
export const askModel = (a: Ask, gemini = false): Promise<Answer> => gemini ? askGemini(a) : askClaude(a);
