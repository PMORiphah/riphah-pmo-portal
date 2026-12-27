// Everything the portal holds under one SAP ID, and what SAP itself says about it. The reads are each on their own: one the
// database refuses, or answers with nothing, is simply left out, so what a guest may not read never shows as an error.
// The shaping is pure (scripts/sap/projectPage.test.mjs).
import { key, yearLabel } from "./data.js";

const n = (v) => Number(v) || 0, PAGE = 1000;
const plain = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const rs = (v) => Math.round(n(v)).toLocaleString("en");
export const signed = (v) => (n(v) > 0 ? "+" : n(v) < 0 ? "−" : "") + rs(Math.abs(n(v)));
/** A share in whole per cent that never rounds something to nothing, nor nearly all to all. */
export const pctText = (p) => (p == null ? null : p > 0 && p < 1 ? "under 1%" : p > 99 && p < 100 ? "99%" : `${Math.round(p)}%`);
/** SAP's own description, when it says something else than the name shown (capitals and marks aside). */
export const sapName = (row) => (row.description && plain(row.description) !== plain(row.name) ? row.description : null);

// ── dates, in Pakistan's time ──
const PK = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", ...o }), DAY = PK({ day: "numeric", month: "short", year: "numeric" }), HOUR = PK({ hour: "2-digit", minute: "2-digit", hour12: false });
const when = (f, s) => { const d = s ? new Date(s) : null; return d && !isNaN(d) ? f.format(d) : ""; };
export const day = (s) => when(DAY, s), hour = (s) => when(HOUR, s);

/** Every field PS keeps for a project: the plain word, PS's own word, the value. */
export function sapFields(row) {
  const t = (v) => (v == null || v === "" ? null : typeof v === "number" ? v.toLocaleString("en", { maximumFractionDigits: 2 }) : String(v)), ps = row.availableShown, other = ps != null && Math.abs(n(ps) - row.left) >= 1 ? `PS shows ${rs(ps)}` : null;
  return {
    budget: [
      { k: "Budget in SAP", ps: "TOTAL BUDGET", v: rs(row.budget) },
      { k: "Released, all years", ps: "RELEASED", v: rs(row.released) },
      { k: "Spent", ps: "EXPENDITURE", v: rs(row.spent) },
      { k: "Ordered", ps: "COMMITMENT", v: rs(row.ordered) },
      { k: row.over ? "Over by" : "Left", ps: "AVAILABLE", v: rs(Math.abs(row.left)), bad: row.over, note: other },
      { k: "Used", ps: "UTILIZATION %", v: t(row.utilization) },
    ],
    about: [
      { k: "Project ID", ps: "PROJECT ID", v: row.id, mono: true },
      { k: "Description", ps: "DESCRIPTION", v: t(row.description) },
      { k: "Fiscal year", ps: "LAUNCH YEAR", v: row.year ? yearLabel(row.year) : null },
      { k: "Budget year", ps: "BUDGET YEAR", v: t(row.budgetYear) },
      { k: "Planned quantity", ps: "PLANNED QTY", v: t(row.plannedQty) },
      { k: "Actual quantity", ps: "ACTUAL QTY", v: t(row.actualQty) },
      { k: "Status", ps: "STATUS", v: t(row.status), tone: row.tone },
    ],
  };
}

const FIELD = { released: "Released", spent: "Spent", expenditure: "Spent", commitment: "Ordered", total_budget: "Budget in SAP" };
/** What moved in SAP, one entry per reading, newest first; the first reading closes the list. When nothing has moved, the
 *  last reading says so. */
export function moves(changes, row) {
  const by = new Map();
  for (const c of changes || []) {
    const told = c.field === "new" || c.field === "gone"; if (!told && (!FIELD[c.field] || n(c.old) === n(c.new))) continue;
    const e = by.get(c.at) || by.set(c.at, { at: c.at, kind: "moved", lines: [] }).get(c.at);
    if (told) { e.kind = c.field; e.released = n(c.new); } else e.lines.push({ field: c.field === "expenditure" ? "spent" : c.field === "commitment" ? "ordered" : c.field, word: FIELD[c.field], from: n(c.old), to: n(c.new), by: n(c.new) - n(c.old) });
  }
  const list = [...by.values()].sort((a, b) => (a.at < b.at ? 1 : -1));
  if (!list.length && row.seenAt && day(row.seenAt) !== day(row.firstSeen)) list.push({ at: row.seenAt, kind: "same", lines: [] });
  if (row.firstSeen && !list.some((e) => e.kind === "new")) list.push({ at: row.firstSeen, kind: "first", lines: [] });
  return list;
}

const STATE = ["delivered", "partly", "not_delivered"];
/** Inventory lines → how much, how far delivered, who supplies, the largest lines. Other currencies are named, never added. */
export function stock(lines) {
  const live = (lines || []).filter((l) => !l.sap_deleted && !l.not_in_sheet_since); if (!live.length) return null;
  const pkr = live.filter((l) => (l.currency || "PKR") === "PKR"), other = new Map(), of = Object.fromEntries(STATE.map((s) => [s, { value: 0, count: 0 }])), who = new Map();
  for (const l of live) if ((l.currency || "PKR") !== "PKR") other.set(l.currency, (other.get(l.currency) || 0) + n(l.total));
  for (const l of pkr) { const o = of[l.delivery_status] || of.not_delivered; o.value += n(l.total); o.count++; }
  for (const l of live) { const s = String(l.supplier_name || "").trim(); if (s) who.set(s, (who.get(s) || 0) + ((l.currency || "PKR") === "PKR" ? n(l.total) : 0)); }
  const value = pkr.reduce((t, l) => t + n(l.total), 0), top = [...pkr].sort((a, b) => n(b.total) - n(a.total)).slice(0, 6);
  return { count: live.length, value, of, share: value > 0 ? (of.delivered.value / value) * 100 : null, suppliers: who.size, topSupplier: [...who.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null, other: [...other.entries()].map(([currency, total]) => ({ currency, total })), top };
}

/** The conversation of a past project → the latest answer, the latest message, and a request nobody has answered yet. */
export function talk(sum, posts) {
  const list = posts || [], last = (k) => list.filter((p) => (p.kind || "message") === k).at(-1) || null, a = last("status"), m = last("message");
  return {
    pct: sum?.status_pct ?? a?.pct_complete ?? null, status: a ? { text: a.justification || a.body, by: a.author_name, at: a.created_at } : sum?.status_justification ? { text: sum.status_justification, by: null, at: sum.status_at } : null,
    message: m && (!a || m.created_at > a.created_at) ? { text: m.body, by: m.author_name, at: m.created_at } : null, waiting: sum?.status !== "closed" ? sum?.status_pending_since || null : null, posts: list.filter((p) => p.kind !== "status_request").length,
  };
}

/** Reads it all. Nothing here can fail as a whole. */
export async function loadRecords(supa, token, row) {
  const get = (q) => supa(`/rest/v1/${q}`, {}, token).then((r) => (Array.isArray(r) ? r : [])).catch(() => []), id = encodeURIComponent(row.id), p = row.project?.id, q = row.past?.id, none = Promise.resolve([]);
  const lines = async () => { const all = []; for (let at = 0; at < 6 * PAGE; at += PAGE) { const part = await get(`inventory_items?sap_project_code=eq.${id}&sap_deleted=is.false&not_in_sheet_since=is.null&select=id,description,supplier_name,qty,unit,total,currency,delivery_status,sap_deleted,not_in_sheet_since&order=total.desc.nullslast,id.asc&limit=${PAGE}&offset=${at}`); all.push(...part); if (part.length < PAGE) break; } return all; };
  const people = async () => { const a = await get(`project_assignments?project_id=eq.${p}&select=user_id,assigned_at&order=assigned_at.asc`); if (!a.length) return []; const u = await get(`user_profiles?id=in.(${a.map((x) => x.user_id).join(",")})&select=id,full_name,username`), name = new Map(u.map((x) => [x.id, x.full_name || x.username])); return [...new Set(a.map((x) => name.get(x.user_id)).filter(Boolean))]; };
  const [changes, items, managers, files, tasks, payments, pdds, past, posts, pastTasks] = await Promise.all([
    get(`sap_changes?sap_id=eq.${id}&select=id,at,field,old,new&order=at.desc,id.desc&limit=200`), lines(),
    p ? people() : none, p ? get(`project_attachments?project_id=eq.${p}&select=kind`) : none, p ? get(`project_task_rollup?project_id=eq.${p}&select=*`) : none,
    p ? get(`project_payments?project_id=eq.${p}&select=id,paid_on,payee,particulars,net&order=paid_on.desc`) : none, p ? get(`epdd_pdds?linked_project_id=eq.${p}&select=id,pdd_number,project_name,epdd_status,grand_total,currency,received_at&order=received_at.desc`) : none,
    q ? get(`past_project_summary?id=eq.${q}&select=*`) : none, q ? get(`past_project_updates?past_project_id=eq.${q}&select=id,kind,body,justification,pct_complete,author_name,author_role,created_at&order=created_at.asc`) : none, q ? get(`past_project_task_rollup?past_project_id=eq.${q}&select=*`) : none,
  ]);
  return { changes, stock: stock(items), managers, docs: files.filter((f) => f.kind === "document").length, photos: files.filter((f) => f.kind === "site_visit").length, tasks: tasks[0]?.task_count ? tasks[0] : null, payments, pdds, past: past[0] || null, talk: talk(past[0], posts), pastTasks: pastTasks[0]?.task_count ? pastTasks[0] : null };
}

/** The projects before and after this one in the list as it is shown. */
export function neighbours(list, id) {
  const k = key(id), i = (list || []).findIndex((r) => key(r.id) === k);
  return { at: i, of: (list || []).length, prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}
