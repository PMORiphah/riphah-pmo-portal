// Model calls of the `ai` edge function: Claude Opus 5.6 first (structured JSON output, adaptive thinking),
// Gemini as the fallback (3.5 Flash Lite on key 1, key 2, then 3.1 Flash Lite on key 1, key 2, as everywhere).
// Every call, Claude or Gemini, ok or not, writes one ai_usage row (job "ui:<action>", ref = the user id).
import Anthropic from "npm:@anthropic-ai/sdk@0.71.0";
import { GEMINI_MODELS, geminiFailure } from "../epdd-sync/ai.ts";

export const CLAUDE = "claude-opus-5-6"; // Opus 5.6 since 22 Dec 2026 (PMO, after the 5.5 vs 5.6 comparison); rollback: claude-opus-5-5
const PRICE = { in: 4, out: 20, cacheRead: 0.2, cacheWrite: 5 }; // USD per million tokens
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const CLAUDE_MS = 25_000;    // one Claude call
const GEMINI_MS = 15_000;    // one Gemini try

export type Usage = { job: string; ref: string; model: string; input_tokens?: number; output_tokens?: number;
  cache_read_tokens?: number; cache_write_tokens?: number; cost_usd?: string; ok: boolean; error?: string; ms: number };

export type Run = {
  action: string;            // used in the ai_usage job name: ui:<action>
  ref: string;               // user id ("test" in smoke-test mode)
  deadline: number;          // epoch ms: nothing may start after it
  preferGemini: boolean;     // day cap reached: skip Claude
  cost: number;              // USD spent by this request so far (Claude only; Gemini is free tier)
  models: string[];          // models that answered, in order
  logUsage: (u: Usage) => Promise<void>;
  geminiKeys: () => Promise<string[]>;
  claudeModel?: string;      // test mode only: compare another Claude model (e.g. claude-opus-5-6)
};

export type Gen = {
  system: string;
  user: string;              // the whole user message (data blocks + task)
  schema: Record<string, unknown>;   // JSON schema of the reply (additionalProperties false, all required)
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
};

export type GenOut = { data: any; model: string };

function claudeClient() {
  return new Anthropic({ apiKey: (Deno.env.get("ANTHROPIC_API_KEY") ?? "").trim(), maxRetries: 0 });
}

async function viaClaude(run: Run, g: Gen): Promise<GenOut> {
  const left = run.deadline - Date.now();
  if (left < 6_000) throw new Error("out of time");
  const t0 = Date.now();
  const job = `ui:${run.action}`;
  try {
    const r: any = await claudeClient().messages.create({
      model: run.claudeModel ?? CLAUDE, max_tokens: g.maxTokens ?? 6000,
      thinking: { type: "adaptive" },
      output_config: { effort: g.effort ?? "low", format: { type: "json_schema", schema: g.schema } },
      system: g.system,
      messages: [{ role: "user", content: g.user }],
    } as any, { timeout: Math.min(CLAUDE_MS, left - 3_000) });
    const u = r.usage || {};
    const cost = ((u.input_tokens || 0) * PRICE.in + (u.output_tokens || 0) * PRICE.out +
      (u.cache_read_input_tokens || 0) * PRICE.cacheRead + (u.cache_creation_input_tokens || 0) * PRICE.cacheWrite) / 1e6;
    run.cost += cost;
    const ok = !["refusal", "max_tokens", "schema_enforcement_failed"].includes(r.stop_reason);
    await run.logUsage({ job, ref: run.ref, model: r.model || CLAUDE, input_tokens: u.input_tokens, output_tokens: u.output_tokens,
      cache_read_tokens: u.cache_read_input_tokens, cache_write_tokens: u.cache_creation_input_tokens, cost_usd: cost.toFixed(5),
      ok, error: ok ? undefined : String(r.stop_reason), ms: Date.now() - t0 });
    if (!ok) throw new Error(String(r.stop_reason));
    const text = (r.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    return { data: JSON.parse(text), model: r.model || run.claudeModel || CLAUDE };
  } catch (e) {
    const err = e as any;
    if (!/^(refusal|max_tokens|schema_enforcement_failed)$/.test(String(err?.message))) {
      await run.logUsage({ job, ref: run.ref, model: CLAUDE, ok: false,
        error: `${err?.status ?? err?.name ?? "error"} ${String(err?.message ?? e).slice(0, 200)}`, ms: Date.now() - t0 });
    }
    throw e;
  }
}

async function viaGemini(run: Run, g: Gen): Promise<GenOut> {
  const keys = await run.geminiKeys();
  if (!keys.length) throw new Error("no Gemini key");
  const job = `ui:${run.action}`;
  // Gemini's responseSchema dialect differs from JSON schema, so the schema goes into the prompt and
  // the reply is plain JSON (responseMimeType); callers validate the shape.
  const prompt = `${g.user}\n\nReply with ONE JSON object only, matching this JSON schema:\n${JSON.stringify(g.schema)}`;
  let last = "";
  outer: for (const model of GEMINI_MODELS) for (const [ki, key] of keys.entries()) {
    const left = run.deadline - Date.now();
    if (left < 3_000) { last = last || "out of time"; break outer; }
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), Math.min(GEMINI_MS, left - 1_000));
    const t0 = Date.now();
    const label = ki ? `${model} (key ${ki + 1})` : model;
    try {
      const res = await fetch(`${GEMINI_URL}/${model}:generateContent`, {
        method: "POST", signal: ctl.signal,
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: g.system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: g.maxTokens ?? 6000, responseMimeType: "application/json" },
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        last = `${label} ${res.status}: ${body.slice(0, 160)}`;
        await run.logUsage({ job, ref: run.ref, model: label, ok: false, error: last, ms: Date.now() - t0, cost_usd: "0" });
        const next = geminiFailure(res.status, body);
        if (next === "next_key") continue;
        if (next === "next_model") continue outer;
        break outer;
      }
      const out = await res.json();
      const txt = (out?.candidates?.[0]?.content?.parts ?? []).filter((p: any) => p.text && !p.thought).map((p: any) => p.text).join("").trim();
      const um = out?.usageMetadata ?? {};
      try {
        const data = JSON.parse(txt.replace(/^```(?:json)?\s*|\s*```$/g, ""));
        await run.logUsage({ job, ref: run.ref, model: label, input_tokens: um.promptTokenCount, output_tokens: um.candidatesTokenCount,
          ok: true, ms: Date.now() - t0, cost_usd: "0" });
        return { data, model: label };
      } catch {
        last = `${label}: unreadable answer`;
        await run.logUsage({ job, ref: run.ref, model: label, ok: false, error: last, ms: Date.now() - t0, cost_usd: "0" });
      }
    } catch (e) {
      last = `${label}: ${(e as Error).name === "AbortError" ? "no answer in time" : (e as Error).message}`;
      await run.logUsage({ job, ref: run.ref, model: label, ok: false, error: last.slice(0, 200), ms: Date.now() - t0, cost_usd: "0" });
      continue; // a hanging model is skipped (enhance-text, 24 Nov 2026)
    } finally { clearTimeout(t); }
  }
  throw new Error(last || "Gemini failed");
}

/** Claude, then Gemini on any Claude failure (error, timeout, refusal, unreadable JSON) or when the day cap is reached. */
export async function generate(run: Run, g: Gen): Promise<GenOut> {
  let claudeErr = "";
  if (!run.preferGemini && (Deno.env.get("ANTHROPIC_API_KEY") ?? "").trim()) {
    // A busy moment (429 concurrent requests / 529 overloaded) is retried once after a short pause before Gemini:
    // the 22 Dec 2026 sweep fell to Gemini on 12 of 60 questions this way, and Gemini mixed up figures.
    for (let i = 0; i < 2; i++) {
      try {
        const out = await viaClaude(run, g);
        run.models.push(out.model);
        return out;
      } catch (e) {
        claudeErr = String((e as Error)?.message ?? e);
        const busy = [429, 529, 503].includes(Number((e as any)?.status)) || /rate_limit|overloaded/i.test(claudeErr);
        if (!busy || i || run.deadline - Date.now() < 20_000) break;
        await new Promise((r) => setTimeout(r, 1500 + Math.floor(Math.random() * 2000)));
      }
    }
  }
  try {
    const out = await viaGemini(run, g);
    run.models.push(out.model);
    return out;
  } catch (e) {
    throw new Error(`Claude: ${claudeErr || "skipped"}; Gemini: ${(e as Error).message}`);
  }
}
