// Answers that take a while. Safari ends a request that has had no byte for about a minute, and a reading may take two: the answer starts at once and
// gets a blank every 15 seconds until the work is done. Blanks before JSON do not disturb it. The status is therefore always 200; the body says how it
// went (ok, error). The work goes on and is saved also when the person has left the page.
type Row = Record<string, unknown>;
export function patient(headers: Record<string, string>, work: () => Promise<Row>): Response {
  const text = new TextEncoder(), done = work().catch((e): Row => { console.error((e as Error)?.stack ?? e); return { ok: false, error: "It could not be read just now. Please try again in a moment." }; });
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(done);
  let t: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream<Uint8Array>({
    async start(c) {
      const send = (s: string) => { try { c.enqueue(text.encode(s)); } catch { /* the page has gone */ } };
      send(" "); t = setInterval(() => send(" "), 15_000);
      const body = await done;
      clearInterval(t); send(JSON.stringify(body));
      try { c.close(); } catch { /* the page has gone */ }
    },
    cancel() { clearInterval(t); },
  });
  return new Response(stream, { headers: { ...headers, "Content-Type": "application/json" } });
}
