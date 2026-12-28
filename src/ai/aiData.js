// Super AI (preview only): small data helpers shared by the dashboard briefing, AI Studio and PMO Review.
// Reads go through the portal's `supa` helper with the user's token, so RLS decides what each role sees.
import { fileLink } from "../fileLinks.js";
import { storageUrl } from "../storageUrl.js";

/** Today's date in Pakistan (YYYY-MM-DD): ai_daily is keyed by the PKT day. */
export function pktDay(at) {
  const d = new Date((Date.parse(at) || Date.now()) + 5 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
export const pktToday = () => pktDay();

/** ai_daily scope for this session: 'pmo' (PMO + Head PMO), 'guest', or 'u:<id>' for a project manager. */
export function briefingScope(session) {
  if (!session) return null;
  if (session.role === "pmo") return "pmo";
  if (session.role === "guest") return "guest";
  return session.user_id ? "u:" + session.user_id : null;
}

/** ai_suggestions body may arrive as text; always hand back an object. */
export function bodyOf(s) {
  const b = s?.body;
  if (b && typeof b === "object") return b;
  if (typeof b === "string") { try { return JSON.parse(b) || {}; } catch { return {}; } }
  return {};
}

const encodePath = (p) => String(p).split("/").map(encodeURIComponent).join("/");

/** A link that opens (or shows) a project attachment: Cloudflare R2 first, Supabase signing as the fallback. */
export async function attachmentUrl(supa, token, att, { download = false } = {}) {
  if (!att?.file_path) return null;
  const r2 = await fileLink("project-attachments", att.file_path, token, { download: download ? att.file_name : null });
  if (r2) return r2;
  const res = await supa(`/storage/v1/object/sign/project-attachments/${encodePath(att.file_path)}`,
    { method: "POST", body: JSON.stringify({ expiresIn: 3600 }) }, token);
  if (!res?.signedURL) throw new Error("Could not open this file");
  return storageUrl(res.signedURL);
}

/** project_attachments rows by id (id, project_id, file_name, file_path, kind, mime_type). */
export async function loadAttachments(supa, token, ids) {
  const uniq = [...new Set((ids || []).filter(Boolean).map(String))];
  const out = {};
  for (let i = 0; i < uniq.length; i += 80) {
    const part = uniq.slice(i, i + 80);
    try {
      const rows = await supa(`/rest/v1/project_attachments?select=id,project_id,file_name,file_path,kind,mime_type&id=in.(${part.join(",")})`, {}, token);
      for (const r of Array.isArray(rows) ? rows : []) out[r.id] = r;
    } catch { /* a file the role cannot see simply has no link */ }
  }
  return out;
}

/** Open an attachment in a new tab. The tab opens first (iOS blocks a window.open after an await). */
export async function openAttachment(supa, token, att) {
  const w = typeof window !== "undefined" ? window.open("about:blank", "_blank") : null;
  try {
    const url = await attachmentUrl(supa, token, att);
    if (w && url) { w.opener = null; w.location.href = url; } else if (url) window.open(url, "_blank", "noopener");
    else if (w) w.close();
  } catch (e) {
    if (w) w.close();
    throw e;
  }
}

/** Tone of a briefing item → theme colour. */
export function toneColor(T, tone) {
  return tone === "good" ? T.positive : tone === "bad" ? T.danger : tone === "warn" ? T.warning : (T.violet || T.blue);
}

/** "Activity Log" / {label} / {kind, label, project_id, attachment_id, page} → a common shape. */
export function normSource(src) {
  if (!src) return null;
  if (typeof src === "string") return { label: src };
  if (typeof src === "object") return { label: src.label || src.name || src.file_name || src.kind || "Source", ...src };
  return null;
}
