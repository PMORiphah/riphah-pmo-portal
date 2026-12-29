// The key of the PMO's Chrome extension, checked by ps-intake and epdd-intake. Both run with verify_jwt off, because the extension has
// no portal session. A key can only bring data in; it reads nothing. Two kinds are let in: the edge secret PS_INTAKE_KEY, and the keys that
// come inside a copy of the extension (tools/ps-sync/pack.mjs). Of those only the digests are known here: table epdd_state, row intake_keys,
// a JSON list of {name, sha256, made}. Taking one out of the list ends that copy.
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

async function cameWithACopy(given: string) {
  if (given.length < 32) return false;
  const k = secret("SUPABASE_SERVICE_ROLE_KEY"), r = await fetch(`${secret("SUPABASE_URL")}/rest/v1/epdd_state?key=eq.intake_keys&select=value`, { headers: { apikey: k, Authorization: `Bearer ${k}` } });
  if (!r.ok) { void r.body?.cancel(); throw new Error(`intake keys ${r.status}`); }      // the database does not answer: that is not a wrong key
  const list = JSON.parse(((await r.json()) as { value: string | null }[])[0]?.value || "[]") as { sha256: string }[], is = await hex(new TextEncoder().encode(given));
  return list.some((x) => x.sha256 === is);
}

/** Null lets the sender in; otherwise what to answer. With no key set (or one under 16 characters) everyone is refused. */
export async function refusal(req: Request): Promise<{ status: number; error: string } | null> {
  const want = secret("PS_INTAKE_KEY"), given = (req.headers.get("x-ps-key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "")).trim();
  if (want.length >= 16 && await same(given, want) || await cameWithACopy(given)) return null;
  return want.length < 16 ? { status: 503, error: "The intake key is not set yet (or is shorter than 16 characters)." } : { status: 401, error: "Wrong or missing key." };
}

export const corsFor = (req: Request) => ({ "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": req.headers.get("access-control-request-headers") ?? "authorization, content-type, x-ps-key", "Access-Control-Max-Age": "3600", "Access-Control-Allow-Private-Network": "true" });
