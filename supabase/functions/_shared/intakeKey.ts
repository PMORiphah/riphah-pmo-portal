// The key of the PMO's Chrome extension (edge secret PS_INTAKE_KEY), checked by ps-intake and epdd-intake. Both run with
// verify_jwt off, because the extension has no portal session. The key can only bring data in; it reads nothing.
export const secret = (n: string) => (Deno.env.get(n) ?? "").trim();
export const hex = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as unknown as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join("");

// Compared by digest, so the time taken says nothing about the key.
async function same(a: string, b: string) {
  if (!a || !b) return false;
  const t = new TextEncoder(), [x, y] = await Promise.all([hex(t.encode(a)), hex(t.encode(b))]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

/** The backend itself (its own secret, from Vault). */
export const isBackend = (req: Request) => same(req.headers.get("x-cron-secret") ?? "", secret("CRON_SECRET"));

/** Null lets the sender in; otherwise what to answer. With no key set (or one under 16 characters) everyone is refused. */
export async function refusal(req: Request): Promise<{ status: number; error: string } | null> {
  const want = secret("PS_INTAKE_KEY"), url = new URL(req.url);
  if (want.length < 16) return { status: 503, error: "The intake key is not set yet (or is shorter than 16 characters)." };
  const given = req.headers.get("x-ps-key") ?? url.searchParams.get("key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  return (await same(given.trim(), want)) ? null : { status: 401, error: "Wrong or missing key." };
}

export const corsFor = (req: Request) => ({ "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": req.headers.get("access-control-request-headers") ?? "authorization, content-type, x-ps-key", "Access-Control-Max-Age": "3600", "Access-Control-Allow-Private-Network": "true" });
