// Portfolio demo: what the portal's server functions do. Nothing leaves this page. Where the real function would send an e-mail, the
// visitor gets one short line that says whom it would reach, and the Activity Log keeps it as "not sent"; the readers of documents
// answer with a prepared example (demoReaders.js); the rest change the demo's own data the way the real ones do.
// serverFeature(name, body, db) → { status, body, note? } or null. The assistant's own functions are answered in src/ai/.
import { requestEmail, isItem } from "../../supabase/functions/notify-update/email.ts";
import { HOME } from "./demoLock.js";
import { FILE_HOST } from "./demoToday.js";
import { EXAMPLE_MODEL, exampleCs, exampleMail, examplePcr, exampleCharter } from "./demoReaders.js";
import { readProposals, checkAgain, readAgain } from "./demoSync.js";

const ok = (body, note) => ({ status: 200, body: { ok: true, ...body }, note });
const no = (status, error, more) => ({ status, body: { error, ...more } });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX = 25 * 1024 * 1024, NOT_SENT = "in this demo nothing is sent";

const nameOf = (u) => u?.full_name || u?.username || "";
/** "A", "A and B", "A, B and C", "A, B and 3 more" */
const names = (list) => { const n = [...new Set(list.filter(Boolean))]; return n.length < 2 ? n.join("") : n.length < 4 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : `${n.slice(0, 2).join(", ")} and ${n.length - 2} more`; };
const would = (list, copied = []) => (list.length ? `In your own portal this would e-mail ${names(list)}${copied.length ? `, with a copy to ${names(copied)}` : ""}.` : null);

export async function serverFeature(name, body, db) {
  const b = body && typeof body === "object" ? body : {}, { me } = db;
  const rows = (t) => (Array.isArray(db.tables[t]) ? db.tables[t] : []);
  const byId = (t, id) => rows(t).find((r) => r.id === id) || null;
  const setting = (k) => rows("settings").find((s) => s.key === k)?.value || {};
  const isPmo = me.role === "pmo", active = (u) => u && u.is_active !== false && String(u.email || "").trim();
  const ofPmo = () => rows("user_profiles").filter((u) => u.role === "pmo" && active(u) && u.notify_email !== false && u.id !== me.id);
  const viewers = () => setting("past_viewers").user_ids || [];
  const isViewer = () => viewers().includes(me.id);

  /** One line in the Activity Log per person who would have been written to: { users, pmo?, copied? } */
  const record = (channel, { users = [], copied = [], code = null, post = null, detail = NOT_SENT }) => db.run(() => {
    for (const u of [...users, ...copied]) db.insert("notifications_log", { channel, status: "skipped", recipient_id: u.id, recipient_address: u.email || null, project_code: code, comment_id: post, detail, created_at: db.nowIso() });
  });
  const once = (channel, post) => rows("notifications_log").some((n) => n.channel === channel && n.comment_id === post);
  const copiedOnRequests = (but) => (setting("request_cc").user_ids || []).map((id) => byId("user_profiles", id)).filter((u) => active(u) && u.id !== me.id && !but.some((x) => x.id === u.id));
  /** Names for the visitor: the PMO is "the PMO", everybody else by name. */
  const said = (people, pmo) => [...people.map(nameOf), ...(pmo ? ["the PMO"] : [])];
  const codesOf = (list) => { const c = list.map((p) => String(p?.code || "").trim()).filter(Boolean); return c.length > 3 ? `${c.slice(0, 2).join(", ")} +${c.length - 2}` : c.join(", ") || null; };

  switch (name) {
    /* ── a post under Updates ───────────────────────────────────────────── */
    case "notify-comment": {
      const c = byId("comments", b.comment_id);
      if (!c) return no(404, "Comment not found");
      if (c.author_id !== me.id) return no(403, "Forbidden");
      const project = byId("projects", c.project_id);
      const to = isPmo ? managersOf(rows, c.project_id).filter((u) => active(u) && u.notify_email !== false && u.id !== me.id) : [];
      record("email", { users: isPmo ? to : ofPmo(), code: project?.code || null, post: c.id });
      return ok({ sent: 0, demo: true }, isPmo ? would(to.map(nameOf)) || "This project has no manager yet, so nobody would be e-mailed." : would(["the PMO"]));
    }

    /* ── Ask update and its answer ──────────────────────────────────────── */
    case "notify-update": {
      const kind = b.kind === "request" || b.kind === "update" ? b.kind : null, draft = !!b.preview && !kind;
      const post = draft ? null : byId("comments", b.id);
      if (!draft) {
        if (!post) return no(404, "Post not found");
        if (post.author_id !== me.id) return no(403, "Only the author can send this notification");
      }
      const asking = draft || kind === "request";
      if (asking && !isPmo && !isViewer()) return no(403, "Only the PMO and the past-project viewers can ask for an update");
      const project = byId("projects", draft ? b.project_id : post.project_id);
      if (!project) return no(404, "Project not found");
      const managers = managersOf(rows, project.id).filter((u) => u.is_active !== false), to = managers.filter((u) => active(u) && u.id !== me.id);
      if (!asking) {
        // Whoever asked since the previous update hears of the answer, besides the PMO.
        const all = rows("comments").filter((c) => c.project_id === project.id && c.created_at < post.created_at);
        const last = all.filter((c) => c.kind === "update").map((c) => c.created_at).sort().at(-1) || "";
        const askers = [...new Set(all.filter((c) => c.kind === "update_request" && c.created_at > last).map((c) => c.author_id))].map((id) => byId("user_profiles", id)).filter((u) => active(u) && u.role !== "pmo" && u.id !== me.id);
        record("update-answer-email", { users: [...ofPmo(), ...askers], code: project.code, post: post.id });
        return ok({ sent: 0, failed: 0 }, would(said(askers, true).reverse()));
      }
      const lines = rows("project_deliverables").filter((d) => d.project_id === project.id && d.confirmed && !d.superseded && isItem(d.title)).sort((x, y) => (x.sort_order ?? 0) - (y.sort_order ?? 0) || (x.line_no ?? 0) - (y.line_no ?? 0));
      const copied = to.length ? copiedOnRequests(to) : [];
      if (b.preview) {
        const base = { asker: nameOf(byId("user_profiles", me.id)), askerIsPmo: isPmo, project, managers: managers.map(nameOf), site: project.campus || "", note: String(b.note || "").trim().slice(0, 1000), lines, link: `${HOME}?upd=${project.id}` };
        const mail = (u) => ({ to: u ? [nameOf(u)] : ["PMO"], ...requestEmail({ ...base, forPmo: !u, toName: u ? nameOf(u) : "PMO" }) });
        const emails = [...to.map(mail), ...(isPmo ? [] : [mail(null)])];
        if (!emails.length) return ok({ preview: true, lines: lines.length, emails: [], to: [], also: [], copied: [] });
        return ok({ preview: true, lines: lines.length, emails, to: to.map(nameOf), also: isPmo ? [] : ["PMO"], copied: copied.map(nameOf), subject: emails[0].subject, text: emails[0].text, html: emails[0].html });
      }
      record("update-request-email", { users: [...to, ...(isPmo ? [] : ofPmo())], copied, code: project.code, post: post.id });
      return ok({ sent: 0, failed: 0, lines: lines.length }, would(said(to, !isPmo), copied.map(nameOf)));
    }

    /* ── Open Past Projects: messages, status requests and answers ──────── */
    case "notify-past": {
      if (b.kind === "status_request" || b.kind === "status") {
        const ids = [...new Set(Array.isArray(b.ids) ? b.ids : [b.id])], posts = ids.map((id) => byId("past_project_updates", id));
        if (!ids.length || posts.some((p) => !p)) return no(404, "Message not found");
        if (posts.some((p) => p.author_id !== me.id)) return no(403, "Only the author can send this notification");
        const projects = [...new Set(posts.map((p) => p.past_project_id))].map((id) => byId("past_projects", id)).filter(Boolean);
        const pm = byId("user_profiles", projects[0]?.pm_user_id), code = codesOf(projects);
        if (b.kind === "status_request") {
          if (!isPmo && !isViewer()) return no(403, "Only the PMO and the past-project viewers can ask for a status");
          const to = active(pm) && pm.id !== me.id ? [pm] : [], copied = to.length ? copiedOnRequests(to) : [];
          record("past-status-request-email", { users: [...to, ...(isPmo ? [] : ofPmo())], copied, code, post: ids[0] });
          return ok({ sent: 0, failed: 0 }, would(said(to, !isPmo), copied.map(nameOf)));
        }
        const all = rows("past_project_updates").filter((p) => p.past_project_id === posts[0].past_project_id && p.created_at < posts[0].created_at);
        const last = all.filter((p) => p.kind === "status").map((p) => p.created_at).sort().at(-1) || "";
        const asked = [...new Set(all.filter((p) => p.kind === "status_request" && p.created_at > last).map((p) => p.author_id))].filter((id) => viewers().includes(id) && id !== me.id).map((id) => byId("user_profiles", id)).filter(active);
        record("past-status-email", { users: [...ofPmo(), ...asked], code, post: ids[0] });
        return ok({ sent: 0, failed: 0 }, would(said(asked, true).reverse()));
      }
      const chat = b.kind === "pm", table = chat ? "past_pm_messages" : "past_project_updates", post = byId(table, b.id);
      if (!post) return no(404, "Message not found");
      if (post.author_id !== me.id) return no(403, "Only the author can send this notification");
      const channel = chat ? "past-pm-email" : "past-project-email";
      if (once(channel, post.id)) return ok({ skipped: "already sent" });
      const project = byId("past_projects", post.past_project_id), pmId = chat ? post.pm_user_id : project?.pm_user_id, pm = byId("user_profiles", pmId);
      const thread = rows(table).filter((m) => (chat ? m.pm_user_id === pmId : m.past_project_id === post.past_project_id));
      const followers = [...new Set(thread.map((m) => m.author_id))].filter((id) => viewers().includes(id) && id !== me.id && id !== pmId).map((id) => byId("user_profiles", id)).filter(active);
      const toPm = active(pm) && pmId !== me.id && (isPmo || isViewer()) ? [pm] : [], toPmo = !isPmo;
      const copied = toPm.length ? copiedOnRequests([...toPm, ...followers]) : [];
      record(channel, { users: [...toPm, ...(toPmo ? ofPmo() : []), ...followers], copied, code: project?.code || null, post: post.id });
      return ok({ sent: 0, failed: 0 }, would([...toPm.map(nameOf), ...(toPmo ? ["the PMO"] : []), ...followers.map(nameOf)], copied.map(nameOf)) || "This project has no manager yet, so nobody would be e-mailed.");
    }

    /* ── Monthly Report ─────────────────────────────────────────────────── */
    case "board-report-notify": {
      if (!isPmo) return no(403, "Only the PMO can share reports.");
      const rep = byId("board_reports", b.report_id);
      if (!rep) return no(404, "Report not found.");
      if (rep.status !== "published") return no(400, "Publish the report first.");
      const only = Array.isArray(b.user_ids) ? new Set(b.user_ids) : null;
      const shared = rows("board_report_recipients").filter((r) => r.report_id === rep.id && !r.removed && (!only || only.has(r.user_id)));
      const people = shared.map((r) => byId("user_profiles", r.user_id)).filter((u) => u && u.is_active !== false);
      if (!people.length) return no(400, "No recipients.");
      const push = b.action === "push", at = db.nowIso();
      await pause(push ? 200 : 700);
      db.run(() => { for (const r of shared) db.update("board_report_recipients", r, push ? { pushed_at: at } : { emailed_at: at }); });
      record(push ? "board-report-push" : "board-report-email", { users: people, detail: NOT_SENT });
      return push ? ok({ pushed: people.length }) : ok({ emailed: people.length, failed: [] });
    }

    /* ── people ─────────────────────────────────────────────────────────── */
    case "send-welcome-email": {
      if (!isPmo) return no(403, "Only the PMO can send this.");
      const u = byId("user_profiles", b.user_id);
      if (!u) return no(404, "Person not found.");
      if (u.role === "pmo") return no(400, "PMO accounts don't get a welcome email.");
      if (u.is_active === false) return no(400, "This account is deactivated. Activate it first.");
      if (!u.email) return no(400, "This user has no email address.");
      if (b.sign_in === "google" && !rows("google_allowlist").some((g) => g.active !== false && String(g.email).toLowerCase() === String(u.email).toLowerCase())) return no(400, "This person is not on the Google sign-in list (or is switched off). Choose Username instead.");
      if (b.password && String(b.password).trim().length < 8) return no(400, "The password must be at least 8 characters.");
      await pause(700);
      if (b.mode === "test") return ok({ sent_to: byId("user_profiles", me.id)?.email, test: true });
      const cc = Array.isArray(b.cc) ? b.cc.filter((x) => /@/.test(String(x))) : [];
      record("welcome-email", { users: [u] });
      return ok({ sent_to: u.email, cc: cc.length, password_set: !!b.password });
    }
    case "invite-user": {
      if (!isPmo) return no(403, "Only the PMO can add people.");
      const email = String(b.email || "").trim().toLowerCase(), username = String(b.username || "").trim(), same = (x, y) => String(x || "").toLowerCase() === y.toLowerCase();
      if (!email || !username || !b.role) return no(400, "email, username, and role are required");
      if (!["project_manager", "guest"].includes(b.role)) return no(400, "Role must be project_manager or guest");
      if (!b.send_email && String(b.password || "").length < 8) return no(400, "Password must be at least 8 characters.");
      if (rows("user_profiles").some((u) => same(u.username, username))) return no(400, `The username ${username} is already taken.`);
      if (rows("user_profiles").some((u) => same(u.email, email))) return no(400, `${email} already has an account.`);
      await pause(600);
      db.run(() => db.insert("user_profiles", { id: db.uuid(), email, username, full_name: String(b.full_name || "").trim() || username, role: b.role, is_active: true, notify_email: true, created_at: db.nowIso() }));
      return b.send_email ? ok({ success: true, email_sent: true, username, invite_link: `${HOME}?invite=example` }) : ok({ success: true, email_sent: false, no_email_mode: true, username });
    }
    case "reset-user-password": {
      if (!isPmo) return no(403, "Only the PMO can do this.");
      const u = byId("user_profiles", b.user_id);
      if (!u) return no(404, "User not found");
      if (u.role === "pmo") return no(403, "The password of a PMO account can't be set here.");
      if (String(b.new_password || "").length < 8) return no(400, "Password must be at least 8 characters.");
      await pause(500);
      return ok({ success: true }, `In your own portal ${nameOf(u)} could now sign in with this password. The demo has no passwords.`);
    }
    case "delete-user": {
      if (!isPmo) return no(403, "Only the PMO can do this.");
      const u = byId("user_profiles", b.user_id);
      if (!u) return no(404, "User not found");
      if (u.id === me.id || u.role === "pmo") return no(403, "A PMO account can't be deleted.");
      await pause(400);
      db.run(() => db.remove("user_profiles", u));
      return ok({ success: true });
    }

    /* ── readers of documents ───────────────────────────────────────────── */
    case "pr-cs-extract": return readPurchase(b, db, rows, byId, isPmo);
    case "pcr-extract": return readChange(b, db, rows, byId, isPmo);
    case "deliverables-extract": return readCharter(b, db, rows, byId, isPmo);

    /* ── proposals ──────────────────────────────────────────────────────── */
    case "epdd-sync": {
      if (!isPmo) return no(403, "Only the PMO can do this.");
      if (b.review) { await pause(500); return ok({ reviewed: checkAgain(db, b.review) }); }
      if (b.ai) { await pause(1800); return ok({ ai: readAgain(db, b.ai) }); }
      await pause(900);
      const { added, at } = readProposals(db);
      return ok({ done: true, last_reading: at }, added ? "This proposal is an example that waited for you. In your own portal new ones are read from your proposal system every 30 minutes." : null);
    }

    /* ── files: kept in this browser ────────────────────────────────────── */
    case "files": return files(b, db, me);

    /* ── the rest ───────────────────────────────────────────────────────── */
    case "send-push": return no(400, "Push notifications work in your own portal, on every phone and desktop. This demo sends none.");
    case "webauthn": return no(400, "Face ID and fingerprint sign-in work in your own portal. The demo needs no sign-in.");
    case "send-deadline-email": await pause(500); return ok({ to: b.to, cc: (b.cc || []).length, bcc: (b.bcc || []).length }, "In your own portal this e-mail would now be sent.");
    case "send-pdd-reminders": {
      const waiting = rows("projects").filter((p) => p.portfolio === "capex" && p.workflow_stage === "pdd_not_submitted"), pms = new Set(waiting.flatMap((p) => managersOf(rows, p.id).map((u) => u.id)));
      return ok({ pms_emailed: pms.size, projects_covered: waiting.filter((p) => managersOf(rows, p.id).length).length, unassigned_projects: waiting.filter((p) => !managersOf(rows, p.id).length).length });
    }
    default: return null;
  }
}

const managersOf = (rows, projectId) => { const ids = new Set(rows("project_assignments").filter((a) => a.project_id === projectId).map((a) => a.user_id)); return rows("user_profiles").filter((u) => ids.has(u.id)); };

/* A document that has its reading keeps it when it is read again: the demo's own documents have true readings. Only a file the
   visitor brought gets an example, and the example says that it is one. */
async function readPurchase(b, db, rows, byId, isPmo) {
  if (!isPmo) return no(403, "Only the PMO can do this.");
  const find = () => rows("pmo_pr_documents").find((d) => d.id === b.document_id && !d.removed);
  let doc = find();
  if (!doc) return no(404, "Document not found");
  if (doc.confirmed) return ok({ skipped: "this reading is confirmed; unconfirm it first to read the document again" });
  if (doc.reading && !b.force) return ok({ skipped: "already read" });
  if (!/\.(pdf|docx|xlsx|xls|jpe?g|png|webp|gif|heic|heif)$/i.test(doc.file_name || "")) return ok({ skipped: "only PDF, Word (.docx), Excel, or image files can be read" });
  await pause(2000);
  if (!(doc = find())) return no(404, "Document not found");
  if (doc.reading) { db.run(() => db.update("pmo_pr_documents", doc, { read_at: db.nowIso(), read_error: null })); return ok({ saved: true, file: doc.file_name }); }
  const task = byId("pmo_tasks", doc.task_id) || {}, project = byId("projects", task.project_id) || byId("past_projects", task.past_project_id);
  let patch;
  if (doc.kind === "cs") {
    const suppliers = [...new Set(rows("inventory_items").map((i) => i.supplier).filter(Boolean))].sort();
    const r = exampleCs({ doc, task, project, suppliers, today: db.today(), deliverables: project ? rows("project_deliverables").filter((d) => d.project_id === project.id) : [] });
    patch = { reading: r.reading, item_count: r.item_count, approved_vendor: r.approved_vendor, total_amount: r.total_amount, currency: r.currency };
  } else {
    const cs = rows("pmo_pr_documents").find((d) => d.task_id === doc.task_id && d.kind === "cs" && !d.removed);
    const r = exampleMail({ doc, task, project, amount: cs?.total_amount ?? null, to: "Project Management Office", today: db.today() });
    patch = { reading: r.reading, released_on: r.released_on, email_subject: r.email_subject };
  }
  db.run(() => db.update("pmo_pr_documents", doc, { ...patch, model: `ai:${EXAMPLE_MODEL}`, read_at: db.nowIso(), read_error: null }));
  return ok({ saved: true, file: doc.file_name, model: EXAMPLE_MODEL });
}

const PCR_FILE = /(^|[^a-z])pcr([^a-z]|$)|change[\s_-]*request/i, READABLE = /\.(pdf|docx|jpe?g|png|webp)$/i;
async function readChange(b, db, rows, byId, isPmo) {
  if (!isPmo) return no(403, "Only the PMO can do this.");
  const find = () => rows("project_attachments").find((a) => a.id === b.attachment_id && a.kind === "document"), had = () => rows("project_pcrs").find((r) => r.attachment_id === b.attachment_id);
  let att = find();
  if (!att) return no(404, "Document not found");
  if (!PCR_FILE.test(att.file_name || "")) return no(400, "This does not look like a PCR document");
  if (!READABLE.test(att.file_name || "")) return ok({ skipped: "only PDF, Word (.docx) or image files can be read" });
  if (had()?.confirmed) return ok({ skipped: "this PCR reading is confirmed; unconfirm it first to read the document again" });
  if (had() && !b.force) return ok({ skipped: "already read" });
  await pause(2200);
  if (!(att = find())) return no(404, "Document not found");
  const at = db.nowIso(), old = had(), project = byId("projects", att.project_id) || {};
  if (old) { db.run(() => db.update("project_pcrs", old, { read_at: at })); return ok({ saved: true, file: att.file_name, id: old.id }); }
  const reading = examplePcr({ att, project, today: db.today() });
  const row = db.run(() => db.insert("project_pcrs", { project_id: att.project_id, attachment_id: att.id, file_name: att.file_name, ...reading, model: EXAMPLE_MODEL, read_at: at, confirmed: false }));
  return ok({ saved: true, file: att.file_name, model: EXAMPLE_MODEL, id: row.id });
}

async function readCharter(b, db, rows, byId, isPmo) {
  if (!isPmo) return no(403, "Only the PMO can do this.");
  const project = byId("projects", b.project_id);
  if (!project) return no(404, "Project not found");
  const one = (r) => ok({ dry: false, results: [{ project: project.name, ...r }] });
  const mine = () => rows("project_deliverables").filter((d) => d.project_id === project.id && !d.superseded);
  const doc = rows("project_attachments").filter((a) => a.project_id === project.id && a.kind === "document" && /^e?pdd|charter/i.test(a.file_name || "")).sort((x, y) => String(y.uploaded_at).localeCompare(String(x.uploaded_at)));
  const file = doc.find((a) => /\.(pdf|docx)$/i.test(a.file_name));
  if (mine().some((d) => d.source === "pdd")) return one({ skipped: "the list already comes from the project's proposal" });
  if (mine().some((d) => d.source === "charter" && d.confirmed)) return one({ skipped: "the list read from the charter is already confirmed" });
  if (!file) return one({ skipped: "no charter found that can be read (PDF or Word)" });
  await pause(2400);
  const items = exampleCharter({ project });
  db.run(() => {
    const before = rows("project_deliverables").filter((d) => d.project_id === project.id && d.source === "charter");
    items.forEach((it, i) => {
      const row = { ...it, currency: "PKR", confirmed: false, superseded: false, sort_order: i + 1 }, old = before.find((d) => d.line_no === i + 1);
      if (old) db.update("project_deliverables", old, row); else db.insert("project_deliverables", { project_id: project.id, source: "charter", line_no: i + 1, ...row });
    });
    for (const d of before) if (d.line_no > items.length && !d.superseded) db.update("project_deliverables", d, { superseded: true });
  });
  return { ...one({ file: file.file_name, model: EXAMPLE_MODEL, note: null, currency: "PKR", items, saved: items.length }), note: "An example list for this project. In your own portal it is read from the charter itself." };
}

let told = false;
function files(b, db, me) {
  const bucket = String(b.bucket || "project-attachments"), clean = (s) => String(s || "file").replace(/[^\w.() -]+/g, "_").slice(-140);
  if (b.action === "sign") return ok({ urls: {} });                 // the pages then ask the storage calls, answered in the page too
  if (b.action === "list") return ok({ files: [] });
  if (b.action === "upload") {
    if (!db.policy.canUpload(bucket, me, db.tables)) return no(403, "Only the PMO can upload files.");
    if (/\.hei[cf]$/i.test(String(b.name))) return no(415, "This browser cannot show HEIC photos. Choose a JPG or PNG.");   // said by the storage call that follows (demoBackend.js)
    if (Number(b.size) > MAX) return no(413, "The demo keeps files up to 25 MB in your browser.");
    const path = `${b.project_id || b.share_id || "files"}/${db.uuid()}-${clean(b.name)}`;
    return ok({ path, url: `https://demo.${FILE_HOST}/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`, headers: {} });
  }
  if (b.action === "confirm") {
    const size = db.files.size(`${bucket}/${b.path}`);
    if (size == null) return no(404, "The file did not arrive.");
    const note = told ? null : "Kept in this browser only. Nothing was uploaded.";
    told = true;
    return ok({ size }, note);
  }
  if (b.action === "delete") { for (const p of Array.isArray(b.paths) ? b.paths : [b.path]) if (p) db.files.remove(`${bucket}/${p}`); return ok({}); }
  return ok({});
}
