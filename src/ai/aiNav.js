// Opening what an AI answer or search result points at (Super AI, preview only).
// A document opens the way the Documents tab opens it: a new tab first (iOS blocks
// window.open after an await), then the R2 link, else the Supabase signed link.
import { fileLink } from "../fileLinks.js";
import { storageUrl } from "../storageUrl.js";

const enc = (p) => String(p).split("/").map(encodeURIComponent).join("/");

/** Open project_attachments row `attachmentId` (RLS decides) in a new tab; `page` adds #page=N for PDFs. */
export async function openAttachment(supa, token, attachmentId, page) {
  const w = window.open("", "_blank");
  try {
    const rows = await supa(`/rest/v1/project_attachments?id=eq.${encodeURIComponent(attachmentId)}&select=id,file_path,file_name`, {}, token);
    const att = Array.isArray(rows) ? rows[0] : null;
    if (!att) throw new Error("This document is not available to you.");
    let url = await fileLink("project-attachments", att.file_path, token).catch(() => null);
    if (!url) {
      const res = await supa(`/storage/v1/object/sign/project-attachments/${enc(att.file_path)}`,
        { method:"POST", body:JSON.stringify({ expiresIn:60 }) }, token);
      if (!res?.signedURL) throw new Error("Could not generate a link for this file");
      url = storageUrl(res.signedURL);
    }
    if (page && /\.pdf$/i.test(att.file_name || "")) url += `#page=${parseInt(page, 10) || 1}`;
    if (w) { w.opener = null; w.location.href = url; } else window.open(url, "_blank", "noopener");
    return true;
  } catch (e) {
    if (w) w.close();
    throw e;
  }
}

/** "claude-opus-5-5" → "Claude", "gemini-3.5-flash-lite" → "Gemini". */
export function modelLabel(model) {
  const m = String(model || "").toLowerCase();
  if (!m) return "Claude";
  if (m.includes("claude") || m.includes("opus") || m.includes("sonnet") || m.includes("haiku")) return "Claude";
  if (m.includes("gemini")) return "Gemini";
  if (m.includes("gpt") || m.includes("groq")) return "Groq";
  return model;
}
