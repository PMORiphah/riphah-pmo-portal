// Model calls of the `ai` edge function: Claude Opus 5.6 (structured JSON output, adaptive thinking) and nobody else by itself. When Claude gives no
// answer, generate() throws NoAnswer with the reason, and the page shows "Claude is unavailable right now" with "Try again" and "Use Gemini". Only the
// second button sends the request with gemini: true, and that one goes to Gemini alone (PMO, 1 Jan 2027).
// Every call, ok or not, writes one ai_usage row (job "ui:<action>", ref = the user id; for the daily check its own job and what it is about); the error of
// a failed one begins with its code.
import Anthropic from "npm:@anthropic-ai/sdk@0.71.0";
import { CLAUDE, codeOf, costOf, type Missing, missing } from "../_shared/claude.ts";
import { askGemini } from "../_shared/google.ts";

const CLAUDE_MS = 45_000;    // one call at most; the request as a whole has run.deadline

export type Usage = { job: string; ref: string; model: string; input_tokens?: number; output_tokens?: number;
  cache_read_tokens?: number; cache_write_tokens?: number; cost_usd?: string; ok: boolean; error?: string; ms: number };

export type Run = {
  job: string;               // the ai_usage job: ui:<action>, or the daily check's read:<what>
  ref: string;               // user id ("test" in smoke-test mode)
  deadline: number;          // epoch ms: nothing may start after it
  gemini: boolean;           // the person pressed "Use Gemini": Gemini alone answers
  barred: Missing | null;    // known before asking: no key for Claude, or the day's limit
  cost: number;              // USD spent by this request so far (Claude only; Gemini is free tier)
  models: string[];          // models that answered, in order
  logUsage: (u: Usage) => Promise<void>;
  claudeModel?: string;      // test mode only: compare another Claude model
};

export type Gen = {
  system: string;
  user: string;              // the whole user message (data blocks + task)
  schema: Record<string, unknown>;   // JSON schema of the reply (additionalProperties false, all required)
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
};

export type GenOut = { data: any; model: string };
/** No answer; `missing` says why. */
export class NoAnswer extends Error { constructor(public missing: Missing) { super(missing.error); } }

async function viaClaude(run: Run, g: Gen): Promise<GenOut> {
  const t0 = Date.now(), left = run.deadline - t0, { job } = run;
  if (left < 6_000) throw new NoAnswer(missing("slow", "out of time"));
  const ms = Math.min(CLAUDE_MS, left - 3_000), end = AbortSignal.timeout(ms);     // the SDK's own limit ends with the first byte of the answer
  let r: any;
  try {
    r = await new Anthropic({ apiKey: (Deno.env.get("ANTHROPIC_API_KEY") ?? "").trim(), maxRetries: 0 }).messages.create({
      model: run.claudeModel ?? CLAUDE, max_tokens: g.maxTokens ?? 6000,
      thinking: { type: "adaptive" },
      output_config: { effort: g.effort ?? "low", format: { type: "json_schema", schema: g.schema } },
      system: g.system,
      messages: [{ role: "user", content: g.user }],
    } as any, { timeout: ms, signal: end });
  } catch (e) {
    const no = missing(end.aborted ? "slow" : codeOf(e), `${(e as any)?.status ?? ""} ${String((e as Error)?.message ?? e)}`.trim());
    await run.logUsage({ job, ref: run.ref, model: run.claudeModel ?? CLAUDE, ok: false, error: no.error, ms: Date.now() - t0 });
    throw new NoAnswer(no);
  }
  const u = r.usage || {}, cost = costOf(u), text = String((r.content || []).filter((b: any) => b.type === "text").at(-1)?.text ?? "");
  run.cost += cost;
  let data: any, why = ["refusal", "max_tokens", "schema_enforcement_failed"].includes(r.stop_reason) ? String(r.stop_reason) : "";
  if (!why) { try { data = JSON.parse(text); } catch { why = text ? "unreadable answer" : "empty answer"; } }
  const no = why ? missing("answer", why) : null;
  await run.logUsage({ job, ref: run.ref, model: r.model || CLAUDE, input_tokens: u.input_tokens, output_tokens: u.output_tokens,
    cache_read_tokens: u.cache_read_input_tokens, cache_write_tokens: u.cache_creation_input_tokens, cost_usd: cost.toFixed(5),
    ok: !no, error: no?.error, ms: Date.now() - t0 });
  if (no) throw new NoAnswer(no);
  return { data, model: r.model || run.claudeModel || CLAUDE };
}

/** Gemini's responseSchema differs from JSON schema, so the schema goes into the prompt; callers validate the shape. */
async function viaGemini(run: Run, g: Gen): Promise<GenOut> {
  const r = await askGemini({ job: run.job, ref: run.ref, system: g.system, json: true, maxTokens: g.maxTokens ?? 6000, until: run.deadline - 1_000,
    intro: `${g.user}\n\nReply with ONE JSON object only, matching this JSON schema:\n${JSON.stringify(g.schema)}` }, 20_000);
  if (!r.ok) throw new NoAnswer(r);
  return { data: r.data, model: r.model };
}

export async function generate(run: Run, g: Gen): Promise<GenOut> {
  let out: GenOut;
  if (run.gemini) out = await viaGemini(run, g);
  else {
    if (run.barred) throw new NoAnswer(run.barred);
    try { out = await viaClaude(run, g); }
    catch (e) {
      // A busy moment (429 concurrent requests, 529 overloaded) is tried once more after a short pause.
      if ((e as NoAnswer).missing?.code !== "busy" || run.deadline - Date.now() < 12_000) throw e;
      await new Promise((r) => setTimeout(r, 1500 + Math.floor(Math.random() * 2000)));
      out = await viaClaude(run, g);
    }
  }
  run.models.push(out.model);
  return out;
}
