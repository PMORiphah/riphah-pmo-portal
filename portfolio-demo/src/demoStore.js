// Portfolio demo: the data the visitor works on: the seed, or this browser's saved copy of it. Changes are saved a moment after
// they are made; "Reset demo" forgets them.
import seed from "../data/seed.json";
import { recomputeViews } from "../data/views.mjs";
import { notify } from "./demoNotify.js";

export const DAY = seed.NOW.slice(0, 10);
const safe = (f, d = null) => { try { return f(); } catch { return d; } };
const VIEWS = new Set(["portfolio_metrics", "portfolio_dashboard", "project_metrics", "investment_metrics", "cashflow_monthly", "at_risk_projects",
  "pdd_pending_projects", "project_task_rollup", "project_risks_scored", "lessons_learned_full", "benefits_realized_full", "past_project_summary",
  "past_project_task_rollup", "session_summary", "tour_progress", "project_update_status"]);
const NOT_SAVED = new Set(["user_sessions", "session_events", "tour_events", "push_subscriptions", "user_webauthn_credentials"]);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i += 7) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const SEED_V = hash(JSON.stringify(seed.tables)) + "." + Object.keys(seed.tables).length;
const DATA_KEY = "cpp-demo-data";

export const tables = structuredClone(seed.tables);
const saved = safe(() => JSON.parse(localStorage.getItem(DATA_KEY) || "null"));
if (saved && saved.v === SEED_V && saved.tables && typeof saved.tables === "object") {
  for (const [k, v] of Object.entries(saved.tables)) if (Array.isArray(v) && !VIEWS.has(k)) tables[k] = v;
  recomputeViews(tables, DAY);
}

let saveTimer = null, warned = false;
export function save(t) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const out = {};
    for (const [k, v] of Object.entries(t)) if (Array.isArray(v) && !VIEWS.has(k) && !NOT_SAVED.has(k)) out[k] = v;
    try { localStorage.setItem(DATA_KEY, JSON.stringify({ v: SEED_V, at: new Date().toISOString(), tables: out })); }
    catch {
      if (!warned) notify("Your browser didn't let the demo save this change; it stays until you close the tab.");
      warned = true;
    }
  }, 250);
}

/** When the saved copy was written, or null when the visitor starts from the seed. */
export const changedAt = saved && saved.v === SEED_V ? saved.at : null;
