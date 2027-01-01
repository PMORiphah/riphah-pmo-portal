// Stored files for the backend functions (files phase B, 27 Oct 2026).
// fetchStored: Supabase Storage first (files stored before phase B); Cloudflare R2 for files stored straight in R2,
// which are not in Supabase at all. putStored: a new file straight into R2, recorded in r2_objects (origin 'r2') so
// the `files` function hands out links for it. storedFile: what the AI readers use. Uses the service role and the R2 edge secrets.
import { AwsClient } from "npm:aws4fetch@1.0.20";

const SUPA = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const env = (n: string) => (Deno.env.get(n) ?? "").trim();
const enc = (p: string) => String(p).split("/").map(encodeURIComponent).join("/");
// A hiccup is bridged for about two seconds (aws4fetch's own default would be half a minute).
const r2 = () => new AwsClient({ accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY"), service: "s3", region: "auto", retries: 4, initRetryMs: 300 });
const r2Url = (bucket: string, path: string) =>
  `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${encodeURIComponent(env("R2_BUCKET"))}/${encodeURIComponent(bucket)}/${enc(path)}`;

export async function fetchStored(bucket: string, path: string): Promise<Response | null> {
  const sb = await fetch(`${SUPA}/storage/v1/object/${encodeURIComponent(bucket)}/${enc(path)}`,
                         { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` } });
  if (sb.ok) return sb;
  await sb.body?.cancel();
  if (!env("R2_ACCOUNT_ID") || !env("R2_BUCKET")) return null;
  const res = await r2().fetch(r2Url(bucket, path));
  if (res.ok) return res;
  await res.body?.cancel();
  return null;
}

const TO_CARRY = 20 * 1024 * 1024;     // more than this does not go through a function's memory (256 MB) safely
/** The stores do not answer: nothing is known about the file. */
export class StoreDown extends Error {}
/** A stored file for a reader: its bytes; for a PDF above 20 MB its first bytes and a link, good for ten minutes, that Claude opens itself. Cloudflare
 *  first (every file is there, and reading from Supabase counts against its traffic). null: it is in neither store. Throws StoreDown when that cannot be told. */
export async function storedFile(bucket: string, path: string): Promise<{ bytes: Uint8Array; link?: string } | null> {
  let down = "";
  if (env("R2_ACCOUNT_ID") && env("R2_BUCKET")) {
    const get = () => r2().fetch(r2Url(bucket, path), { signal: AbortSignal.timeout(60_000) });
    try {
      const res = await get().catch(get);     // a dropped connection is tried once more
      if (res.ok && res.body) {
        if (Number(res.headers.get("content-length") ?? 0) <= TO_CARRY) return { bytes: new Uint8Array(await res.arrayBuffer()) };
        const r = res.body.getReader(), first = (await r.read()).value ?? new Uint8Array();
        await r.cancel();
        const url = new URL(r2Url(bucket, path)); url.searchParams.set("X-Amz-Expires", "600");
        return { bytes: first.slice(0, 4096), link: (await r2().sign(url, { aws: { signQuery: true } })).url };
      }
      await res.body?.cancel();
      if (res.status !== 404) down = `R2 ${res.status}`;
    } catch (e) { down = `R2 ${(e as Error).message}`; }
  }
  const sb = await fetch(`${SUPA}/storage/v1/object/${encodeURIComponent(bucket)}/${enc(path)}`, { headers: { apikey: SVC, Authorization: `Bearer ${SVC}` }, signal: AbortSignal.timeout(60_000) })
    .catch((e) => { down ||= `Storage ${(e as Error).message}`; return null; });
  if (sb?.ok) return { bytes: new Uint8Array(await sb.arrayBuffer()) };
  const text = await sb?.text().catch(() => "") ?? "";     // Storage says 400 or 404 for a file that it does not have
  if (sb && !(sb.status === 404 || (sb.status === 400 && /not.?found|"404"/i.test(text)))) down ||= `Storage ${sb.status}`;
  if (down) throw new StoreDown(down);
  return null;
}

/** Writes a file to R2 (an existing file at that path is replaced) and records it. Throws on failure. */
export async function putStored(bucket: string, path: string, bytes: Uint8Array, contentType: string): Promise<void> {
  const put = await r2().fetch(r2Url(bucket, path), { method: "PUT", body: bytes as unknown as BodyInit,
    headers: { "content-type": contentType, "cache-control": "private, max-age=86400" } });
  if (!put.ok) throw new Error(`R2 ${put.status}: ${(await put.text()).slice(0, 200)}`);
  const row = await fetch(`${SUPA}/rest/v1/r2_objects?on_conflict=bucket,path`, {
    method: "POST",
    headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, "content-type": "application/json",
               Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ bucket, path, size_bytes: bytes.length, etag: put.headers.get("etag"), origin: "r2",
                           copied_at: new Date().toISOString() }),
  });
  if (!row.ok) throw new Error(`r2_objects ${row.status}: ${(await row.text()).slice(0, 200)}`);
}
