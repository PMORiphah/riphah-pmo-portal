// Portfolio demo: the data the visitor works on: the sample data, with this browser's saved changes on top of it.
// Only what differs from the sample is kept (changed, added and removed rows), a moment after each change and at once when the page
// is left. "Reset demo" forgets it; a new edition of the demo (other sample data) starts fresh.
import seed from "../data/seed.json";
import { recomputeViews } from "../data/views.mjs";
import { KEYS, NOT_SAVED, VIEWS } from "./demoToday.js";
import { forgetFiles } from "./demoFiles.js";
import { notify } from "./demoNotify.js";

export const DAY = seed.NOW.slice(0, 10);
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i += 7) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const FORMAT = 2, DATA_KEY = "cpp-demo-data", EDITION = hash(JSON.stringify(seed.tables)) + "." + Object.keys(seed.tables).length;

export const tables = structuredClone(seed.tables);
const keyOf = (t, r) => { const k = (KEYS[t] || ["id"]).map((c) => r?.[c]); return k.some((x) => x == null) ? null : k.join("\u0001"); };

// ── the difference between a table and its sample: { c: [changed rows], a: [[place, added row]], d: [removed keys] }, or { w: all rows } when rows have no key ──
const samples = new Map();       // table -> Map(key -> the sample row as text), made when the table first changes
function sampleOf(t) {
  if (!samples.has(t)) samples.set(t, new Map((seed.tables[t] || []).map((r) => [keyOf(t, r), JSON.stringify(r)])));
  return samples.get(t);
}
function difference(t, rows) {
  const was = sampleOf(t), here = new Set(), c = [], a = [];
  if (was.has(null) || was.size !== (seed.tables[t] || []).length) return { w: rows };
  for (let i = 0; i < rows.length; i++) {
    const k = keyOf(t, rows[i]);
    if (k === null || here.has(k)) return { w: rows };
    here.add(k);
    if (!was.has(k)) a.push([i, rows[i]]); else if (was.get(k) !== JSON.stringify(rows[i])) c.push(rows[i]);
  }
  const d = [...was.keys()].filter((k) => !here.has(k));
  return c.length || a.length || d.length ? { ...(c.length && { c }), ...(a.length && { a }), ...(d.length && { d }) } : null;
}
function withChanges(t, x) {
  if (x.w) return x.w;
  const gone = new Set(x.d), changed = new Map((x.c || []).map((r) => [keyOf(t, r), r]));
  const rows = (tables[t] || []).filter((r) => !gone.has(keyOf(t, r))).map((r) => changed.get(keyOf(t, r)) || r);
  for (const [i, r] of x.a || []) rows.splice(i, 0, r);
  return rows;
}

// ── at the start ──
const saved = safe(() => JSON.parse(localStorage.getItem(DATA_KEY) || "null"));
const ours = saved?.f === FORMAT && saved.v === EDITION && saved.t && typeof saved.t === "object" ? saved : null;
const kept = {};                 // table -> its difference, as it stands in this browser
if (ours) {
  for (const [t, x] of Object.entries(ours.t)) if (!VIEWS.has(t) && !NOT_SAVED.has(t)) { tables[t] = withChanges(t, x); kept[t] = x; }
  recomputeViews(tables, DAY);
} else if (saved) { safe(() => localStorage.removeItem(DATA_KEY)); forgetFiles(); }
/** When the saved copy was written, or null when the visitor starts from the sample data. */
export const changedAt = ours ? ours.at : null;

// ── after a change ──
let timer = null, warned = false, over = false;
const waiting = new Set();
function flush() {
  clearTimeout(timer); timer = null;
  if (over || !waiting.size) return;
  for (const t of waiting) { const x = difference(t, tables[t] || []); if (x) kept[t] = x; else delete kept[t]; }
  waiting.clear();
  const at = new Date().toISOString(), changed = Object.keys(kept).length > 0;
  try {
    if (changed) localStorage.setItem(DATA_KEY, JSON.stringify({ f: FORMAT, v: EDITION, at, t: kept })); else localStorage.removeItem(DATA_KEY);
    if (window.__DEMO__) window.__DEMO__.changedAt = changed ? at : null;
    window.dispatchEvent(new CustomEvent("demo-saved", { detail: { at: changed ? at : null } }));
  } catch {
    if (!warned) notify("Your browser did not keep this change. It stays until you close this tab.");
    warned = true;
  }
}
/** names: the tables that changed; without them every table is looked at. */
export function save(all = tables, names = Object.keys(all)) {
  if (over) return;
  for (const t of [].concat(names)) if (!VIEWS.has(t) && !NOT_SAVED.has(t) && Array.isArray(all[t])) waiting.add(t);
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
}
addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
// "Reset demo": what was about to be saved is dropped, and nothing is saved any more until the page has loaded again.
addEventListener("demo-forget", () => { over = true; clearTimeout(timer); waiting.clear(); });
