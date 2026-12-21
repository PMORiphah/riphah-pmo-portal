// Client for the `ai` edge function (Claude, Gemini fallback). Contract: docs/plans/super-ai.md.
// `supa(path, opts, token)` is the portal's helper: it returns the parsed JSON body and throws on HTTP errors.
export async function aiCall(supa, token, action, body = {}, { signal } = {}) {
  const t0 = performance.now();
  const j = await supa("/functions/v1/ai", { method: "POST", signal, body: JSON.stringify({ action, ...body }) }, token);
  if (!j || j.ok === false) throw new Error((j && j.error) || "The assistant could not answer right now.");
  j.clientMs = Math.round(performance.now() - t0);
  return j;
}
