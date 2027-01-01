// Runs inside the page before the portal's own code (kit.cjs bundles it with esbuild). It signs the page in, and answers
// every request to the database from the invented store. Reads use the simulation's query engine (src/sim/backend.js);
// writes, functions, rpc and sign-in are answered here. Nothing leaves the page.
import { installBackend, SUPA_ORIGIN } from "../../src/sim/backend.js";

const C = window.__KIT__;
if (C && window === window.top && /^https?:$/.test(location.protocol) && !window.__KIT_ON__) start();

function start() {
  window.__KIT_ON__ = true;
  const { user, role, head, look, popups, rpc: moreRpc = {}, fn: moreFn = {} } = C;
  const raw = window.__KIT_STORE__, db = scope(raw.tables);
  const native = window.fetch.bind(window), S = JSON.stringify, seen = new Set();
  const W = (window.__writes = []), U = (window.__unanswered = []), O = (window.__outside = []), calls = (window.__calls = []);
  const gap = (s) => { if (!seen.has(s)) { seen.add(s); U.push(s); } };
  const KEY = { settings: "key", sap_projects: "sap_id", google_allowlist: "email", project_task_rollup: "project_id", project_update_status: "project_id" };
  const keyOf = (t) => KEY[t] || "id";
  // a view shows the same row as its table
  const TWIN = { projects: ["project_metrics"], past_projects: ["past_project_summary"], project_risks: ["project_risks_scored"], benefit_realization: ["benefit_realization_list"], lessons_learned: ["lessons_learned_full"], benefits_realized: ["benefits_realized_full"] };

  // Who sees what, close to the database's own rules (enough for screens; not a security test).
  function scope(t0) {
    const t = structuredClone(t0), grant = new Set(C.grant || []), hide = (...n) => n.forEach((k) => { if (!grant.has(k)) t[k] = []; });
    if (role === "pmo" || head) { if (head) t.settings = t.settings.filter((s) => s.key !== "welcome_email"); }
    else {
      hide("sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns", "inventory_items", "pmo_tasks", "pmo_achievements", "pmo_pr_documents", "epdd_pdds", "epdd_files", "epdd_reviews", "epdd_sync_runs", "notifications_log", "google_allowlist", "super_admins", "project_todos", "activity_log");
      const viewer = t.settings.find((s) => s.key === "past_viewers")?.value.user_ids.includes(user.id);
      t.settings = t.settings.filter((s) => !["head_pmo", "past_viewers", "review_viewers", "campus_viewers", "request_cc", "welcome_email", "goals_reminders", "inventory_profit_centres", "inventory_asset_classes"].includes(s.key) || grant.has("settings." + s.key));
      if (!viewer) { const mine = new Set(t.past_projects.filter((p) => p.pm_user_id === user.id).map((p) => p.id));
        for (const k of ["past_projects", "past_project_summary"]) if (!grant.has(k)) t[k] = t[k].filter((p) => mine.has(p.id));
        for (const k of ["past_project_updates", "past_project_tasks", "past_project_task_rollup"]) t[k] = t[k].filter((r) => mine.has(r.past_project_id));
        t.past_pm_messages = t.past_pm_messages.filter((r) => r.pm_user_id === user.id); }
      t.project_pcrs = t.project_pcrs.filter((r) => r.confirmed);
      t.benefit_realization_list = role === "guest" ? t.benefit_realization_list.filter((r) => r.status === "eligible") : []; t.benefit_realization = t.benefit_realization_list;
      t.board_report_recipients = t.board_report_recipients.filter((r) => r.user_id === user.id); const reps = new Set(t.board_report_recipients.map((r) => r.report_id)); t.board_reports = t.board_reports.filter((r) => reps.has(r.id));
      if (role === "project_manager") { const mine = new Set(t.project_assignments.filter((a) => a.user_id === user.id).map((a) => a.project_id));
        for (const k of ["projects", "project_metrics"]) t[k] = t[k].filter((p) => mine.has(p.id));
        for (const k of Object.keys(t)) if (Array.isArray(t[k]) && t[k][0] && "project_id" in t[k][0]) t[k] = t[k].filter((r) => mine.has(r.project_id));
        hide("project_cashflows", "project_risks", "project_risks_scored", "carry_forward_projects", "lessons_learned", "lessons_learned_full", "benefits_realized", "benefits_realized_full"); }
    }
    if (!popups) t.board_report_recipients.forEach((r) => { r.seen_at ||= "2026-12-01T06:00:00Z"; });   // no "shared with you" notice over the page
    return t;
  }

  // the read engine keeps its own frozen copy; a write marks it stale
  let engine = null, stale = true;
  const store = { meta: { pmo: { id: user.id, username: user.username, full_name: user.full_name, email: null } } };
  const read = (path, headers) => {
    if (stale) { installBackend({ store: { ...store, tables: structuredClone(db) }, mode: "live", onUnhandled: (i) => gap(`${i.kind} ${i.method} ${i.path} ${i.detail || ""}`) }); engine = window.fetch; window.fetch = kitFetch; stale = false; }
    return engine(SUPA_ORIGIN + path, { headers });
  };
  const rowsOf = async (table, q) => { const p = new URLSearchParams(q); for (const k of ["select", "columns", "on_conflict"]) p.delete(k); const r = await read(`/rest/v1/${table}?select=*&${p}`, {}); return r.ok ? r.json() : []; };

  // columns asked for that the store does not have (only when the table has rows)
  const top = (s) => { let d = 0, cur = "", out = []; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(cur); cur = ""; } else cur += ch; } return [...out, cur]; };
  const checkCols = (table, p) => { const row = db[table]?.[0]; if (!row) return; const bad = (c) => c && /^[a-z_0-9]+$/.test(c) && !(c in row);
    for (const c of top(p.get("select") || "*").map((x) => x.trim())) { if (c === "*" || /[(]|->/.test(c)) continue; const name = c.replace(/^\w+:(?!:)/, "").replace(/::.*/, ""); if (bad(name) && name !== "count") gap(`column ${table}.${name}`); }
    for (const k of p.keys()) if (!["select", "order", "limit", "offset", "or", "and", "on_conflict", "columns"].includes(k) && bad(k)) gap(`filter column ${table}.${k}`); };

  const json = (status, body, headers = {}) => new Response(status === 204 || body === undefined ? null : S(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  const now = () => new Date().toISOString(), uuid = () => crypto.randomUUID();
  const mirror = (table, row, gone) => (TWIN[table] || []).forEach((v) => { const list = db[v]; if (!list || list === db[table]) return; const i = list.findIndex((r) => r.id === row.id); if (gone) { if (i >= 0) list.splice(i, 1); } else if (i >= 0) Object.keys(row).forEach((k) => { if (k in list[i]) list[i][k] = row[k]; }); else list.push({ ...Object.fromEntries(Object.keys(list[0] || row).map((k) => [k, null])), ...row }); });

  async function write(method, table, q, prefer, body) {
    if (!db[table]) { gap(`${method} unknown table ${table}`); return json(404, { message: `No ${table} in the check store` }); }
    const list = db[table], key = keyOf(table), params = new URLSearchParams(q); let touched = [];
    if (method === "POST") {
      const conflict = params.get("on_conflict")?.split(",") || (/merge-duplicates/.test(prefer) ? [key] : null), blank = Object.fromEntries(Object.keys(list[0] || {}).map((k) => [k, null]));
      for (const r of [].concat(body || [])) {
        const old = conflict && list.find((x) => conflict.every((c) => r[c] != null && x[c] === r[c]));
        if (old) { if (!/ignore-duplicates/.test(prefer)) Object.assign(old, r); touched.push(old); mirror(table, old); continue; }
        const row = { ...blank, removed: "removed" in blank ? false : undefined, done: "done" in blank ? false : undefined, created_at: now(), updated_at: now(), ...(key === "id" ? { id: uuid() } : {}), ...("created_by" in blank ? { created_by: user.id } : {}), ...r };
        for (const k of Object.keys(row)) if (row[k] === undefined) delete row[k]; list.push(row); touched.push(row); mirror(table, row);
      }
    } else {
      const hit = await rowsOf(table, q), ids = new Set(hit.map((r) => S(r[key] ?? r))), match = (r) => ids.has(S(r[key] ?? r));
      touched = list.filter(match);
      if (method === "DELETE") { db[table] = list.filter((r) => !match(r)); touched.forEach((r) => mirror(table, r, true)); }
      else touched.forEach((r) => { Object.assign(r, body, "updated_at" in r ? { updated_at: now() } : {}); if (table === "pmo_tasks" && body && "done" in body) r.done_at = body.done ? now() : null; mirror(table, r); });
    }
    stale = true;
    if (!/return=representation/.test(prefer)) return json(method === "POST" ? 201 : 204);
    const sel = params.get("select"), cols = !sel || sel === "*" || /[(]/.test(sel) ? null : sel.split(",");
    return json(method === "POST" ? 201 : 200, touched.map((r) => (cols ? Object.fromEntries(cols.map((c) => [c, r[c] ?? null])) : r)));
  }

  const has = (k) => raw.tables.settings.find((s) => s.key === k)?.value.user_ids?.includes(user.id) || false;
  const seesSap = () => role === "pmo" || !!head || (role === "guest" && (C.grant || []).includes("sap_projects"));
  const RPC = { can_view_sap: seesSap, sap_sites: () => (seesSap() ? Object.entries(raw.tables.settings.find((s) => s.key === "inventory_profit_centres")?.value.profit_centres || {}).map(([code, c]) => ({ code, name: c.name ?? null, site: c.site ?? null })) : []),
    is_pmo: () => role === "pmo", is_head_pmo: () => !!head, is_super_admin: () => role === "pmo", is_past_viewer: () => has("past_viewers"), is_review_viewer: () => has("review_viewers"), current_user_role: () => role,
    google_access: () => ({ listed: true, active: true, super_admin: role === "pmo" }), resolve_login_email: () => user.email,
    project_has_deliverables: (a) => db.project_deliverables.some((d) => d.project_id === a.p), add_pcr_deliverables: () => 0, remove_pcr_deliverables: () => 0, tour_demo_project: () => null,
    ai_unread: () => ({ waiting: {}, videos: 0, left: (db.ai_checks?.at(-1)?.items || []).filter((i) => !i.ok).map((i) => ({ ...i, tries: 1, again: false })) }) };
  const QUIET = /^(session_(start|log|touch|end)|bump_session|tour_save_progress|mark_tutorial_complete|dismiss_tutorial|reset_tutorial)$/;
  const project = () => db.projects.find((p) => p.amount_released > 0) || db.projects[0];
  const AI = { ask: () => ({ answer: `This is a sample answer from the check kit. **${db.projects.length} projects** are in this view.`, sources: [], projects: [], followups: ["Which projects are late?"] }), search: () => ({ results: [] }),
    briefing: () => ({ content: { as_of: now(), headline: "Sample briefing", items: [{ tone: "good", text: `${project()?.name} is moving on site.` }, { tone: "warn", text: "Two managers have not answered yet." }] } }),
    brief: () => ({ brief: { situation: "Sample brief from the check kit.", attention: [{ text: "Check the next delivery date." }], questions: [], sources: [], created_at: now() } }), catchup: () => ({ items: [{ text: "Sample: one update this week." }], summary: "Sample summary." }), draft: () => ({ text: "Sample draft from the check kit." }) };
  const FN = { files: (b) => ({ ok: true, urls: {}, files: [], action: b?.action }), ai: (b) => ({ ok: true, model: "sample", ms: 420, ...((AI[b?.action] || (gap(`ai action ${b?.action}`), () => ({})))()) }), ask: () => ({ answer: "Sample answer." }), "epdd-sync": () => ({ ok: true, new: 0, changed: 0 }), "enhance-text": (b) => ({ ok: true, text: b?.text, model: "sample", ms: 300 }) };

  const own = (v) => (typeof v === "string" ? v : null);
  async function kitFetch(input, init = {}) {
    const req = input instanceof Request ? input : null; let u;
    try { u = new URL(req ? req.url : String(input), location.href); } catch { return native(input, init); }
    if (u.origin === location.origin || /^(blob|data):$/.test(u.protocol)) return native(input, init);
    if (u.origin !== SUPA_ORIGIN) { O.push(`${u.origin}${u.pathname}`); throw new TypeError("Failed to fetch"); }
    const method = String(init.method || req?.method || "GET").toUpperCase(), h = new Headers(init.headers || req?.headers), path = u.pathname, prefer = h.get("prefer") || "";
    let body = null; try { const text = own(init.body) ?? (req && method !== "GET" ? await req.clone().text() : null); body = text ? JSON.parse(text) : null; } catch { /* a file */ }
    calls.push(`${method} ${path}${u.search}`.slice(0, 300));
    await new Promise((r) => setTimeout(r, 4));
    if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    if (path === "/auth/v1/health") return json(200, { version: "check", name: "GoTrue" });
    if (path.startsWith("/auth/v1/")) { const s = token(); return path.endsWith("/token") ? json(200, { ...s, token_type: "bearer", expires_in: 28800, user: { id: user.id, email: user.email } }) : path.endsWith("/user") ? json(200, { id: user.id, email: user.email, user_metadata: {} }) : json(204); }
    if (path.startsWith("/rest/v1/rpc/")) { const name = path.slice(13);
      if (name in moreRpc) return json(200, moreRpc[name]); if (RPC[name]) return json(200, RPC[name](body || {})); if (QUIET.test(name)) return json(200, null);
      gap(`rpc ${name} ${S(body || {}).slice(0, 80)}`); return json(404, { code: "PGRST202", message: `No ${name} in the check kit` }); }
    if (path.startsWith("/functions/v1/")) { const name = path.slice(14).split("/")[0]; if (!["files", "ai"].includes(name)) W.push({ at: Date.now(), method, path: path + u.search, body });
      if (name in moreFn) return json(200, moreFn[name]); if (FN[name]) return json(200, FN[name](body)); return json(200, { ok: true, sent: 0 }); }
    // Asking for a link is a POST; reading through it (GET) goes on to the kit, which answers with a drawn photo.
    if (method === "POST" && path.startsWith("/storage/v1/object/sign/")) { const p = path.slice(24), one = (x) => ({ error: null, path: x, signedURL: `/object/sign/${x}?token=check` }); return json(200, Array.isArray(body?.paths) ? body.paths.map((x) => ({ ...one(`${p}/${x}`), path: x })) : one(p)); }
    if (path.startsWith("/storage/v1/")) { if (method !== "GET") { W.push({ at: Date.now(), method, path, body }); return json(200, { Key: path }); } return native(u.href); }
    if (path.startsWith("/rest/v1/")) { const table = path.slice(9);
      if (method === "GET" || method === "HEAD") { if (db[table]) checkCols(table, u.searchParams); else gap(`unknown table ${table}`);
        const keep = {}; for (const k of ["accept", "range", "prefer"]) if (h.get(k)) keep[k] = h.get(k); return read(path + u.search, keep); }
      W.push({ at: Date.now(), method, path: path + u.search, body });
      return write(method, table, u.search.slice(1), prefer, body); }
    gap(`${method} ${path}`); return json(501, { message: "Not in the check kit" });
  }
  const token = () => ({ access_token: "check." + uuid(), refresh_token: "check." + uuid(), expires_at: Math.floor(Date.now() / 1000) + 28800 });
  read("/rest/v1/settings?limit=1", {});                       // installs the engine (and its quiet sockets) once
  window.fetch = kitFetch;
  window.__store = db; window.__refresh = () => { stale = true; };   // a check may change rows by hand

  try {
    sessionStorage.setItem("pmo-maintenance", "0");
    sessionStorage.setItem(`pmo-asks-shown:${user.id}`, popups ? "" : "1");
    localStorage.setItem("pmo-install-hint-dismissed", "1");
    if (!sessionStorage.getItem("kit-look")) {                 // once: a look chosen on the page stays after its reload
      sessionStorage.setItem("kit-look", "1");
      const theme = /^original/.test(look) ? null : look;
      theme ? localStorage.setItem("pmo-theme", theme) : localStorage.removeItem("pmo-theme");
      look === "original-light" ? localStorage.setItem("pmo-mode", "light") : localStorage.removeItem("pmo-mode");
      if (C.signedIn !== false) { const s = S({ ...token(), user_id: user.id, username: user.username, full_name: user.full_name, role, remember: true }); sessionStorage.setItem("pmo_session", s); localStorage.setItem("pmo_session", s); }
    }
  } catch { /* storage closed */ }
}
