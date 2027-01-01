// Client for the `ai` edge function (Claude Opus 5.6). Contract: docs/plans/super-ai.md. Without an answer it throws; the error carries the reply
// as `.body`, which ai/ClaudeAway.jsx turns into "Claude is unavailable right now" with "Try again" and "Use Gemini" (body.gemini = true).
// `supa(path, opts, token)` is the portal's helper: it returns the parsed JSON body and throws on HTTP errors.
export async function aiCall(supa, token, action, body = {}, { signal } = {}) {
  const t0 = performance.now();
  const j = await supa("/functions/v1/ai", { method: "POST", signal, body: JSON.stringify({ action, ...body }) }, token);
  if (!j || j.ok === false) throw Object.assign(new Error((j && j.error) || "The assistant could not answer right now."), { body: j });
  j.clientMs = Math.round(performance.now() - t0);
  return j;
}
