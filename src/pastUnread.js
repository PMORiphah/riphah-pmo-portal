// Past Projects follow-up chats: unread counts and the past-viewer check. Kept out of PastProjects.jsx so the
// nav badge (App.jsx) does not pull the whole, lazily loaded Past Projects page into the entry chunk.
export async function loadPastUnread(supa, session) {
  const me = session?.user_id;
  if (!me) return { total: 0, byThread: {} };
  // A past-projects viewer (two guest accounts, PMO 6 Oct 2026) can read every
  // conversation, so only the ones they opened or wrote in count as unread.
  const viewer = session.role !== "pmo" && await isPastViewer(supa, session);
  const [reads, pmMsgs, projMsgs] = await Promise.all([
    supa("/rest/v1/past_chat_reads?select=thread,read_at", {}, session.access_token).catch(() => []),
    supa("/rest/v1/past_pm_messages?select=pm_user_id,past_project_id,author_id,created_at", {}, session.access_token).catch(() => []),
    supa("/rest/v1/past_project_updates?select=past_project_id,author_id,created_at", {}, session.access_token).catch(() => []),
  ]);
  const seen = Object.fromEntries((Array.isArray(reads) ? reads : []).map(r => [r.thread, r.read_at]));
  const byThread = {};
  const joined = new Set(Object.keys(seen));
  if (viewer) {
    (Array.isArray(pmMsgs) ? pmMsgs : []).forEach(m => { if (m.author_id === me) joined.add(`pm:${m.pm_user_id}`); });
    (Array.isArray(projMsgs) ? projMsgs : []).forEach(m => { if (m.author_id === me) joined.add(`project:${m.past_project_id}`); });
  }
  const add = (thread, m) => {
    if (m.author_id === me) return;
    if (viewer && !joined.has(thread)) return;
    if (seen[thread] && new Date(m.created_at) <= new Date(seen[thread])) return;
    byThread[thread] = (byThread[thread] || 0) + 1;
    // A manager-chat message tagged to a project also marks that project
    // (the Unread filter, PMO 8 Oct 2026). Not added to the total twice.
    if (thread.startsWith("pm:") && m.past_project_id) byThread[`tagged:${m.past_project_id}`] = (byThread[`tagged:${m.past_project_id}`] || 0) + 1;
  };
  (Array.isArray(pmMsgs) ? pmMsgs : []).forEach(m => add(`pm:${m.pm_user_id}`, m));
  (Array.isArray(projMsgs) ? projMsgs : []).forEach(m => add(`project:${m.past_project_id}`, m));
  return { total: Object.entries(byThread).filter(([k]) => !k.startsWith("tagged:")).reduce((s, [, n]) => s + n, 0), byThread };
}
// The two guest accounts the PMO gave Past Projects to (settings.past_viewers,
// checked by the database). Cached per sign-in.
const viewerCache = new Map();
export async function isPastViewer(supa, session) {
  if (!session?.user_id || session.role === "pmo") return false;
  if (!viewerCache.has(session.user_id)) {
    viewerCache.set(session.user_id, supa("/rest/v1/rpc/is_past_viewer", { method:"POST", body:"{}" }, session.access_token)
      .then(r => r === true).catch(() => { viewerCache.delete(session.user_id); return false; }));
  }
  return viewerCache.get(session.user_id);
}
