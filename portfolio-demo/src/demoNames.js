// Portfolio demo: the words a visitor typed themselves. "Make it yours" swaps the portal's words on screen ("Campus" becomes "Site",
// "PMO" becomes "Projects Office"); a project somebody calls "Campus Wi-Fi", a note, a campus of their own must stay as they wrote it.
// So: every value of the columns below that is not part of the demo's own data and holds one of those words is theirs, and demoWords.js
// leaves it alone wherever it is shown, also in the middle of a sentence or cut short.
import seed from "../data/seed.json";

// The columns a person can type into. "!" = a name: it counts even when it is nothing but such a word (a site called "Campus North").
const TYPED = {
  projects: ["name!", "campus!", "notes", "strategic_priority", "project_type"], campuses: ["name!"], sectors: ["name"], regions: ["name"], segments: ["name"],
  cost_centers: ["name"], past_projects: ["name!", "campus!", "notes", "reason_open"], project_attachments: ["file_name!"], user_profiles: ["full_name!", "designation"],
  google_allowlist: ["full_name!", "designation"], comments: ["body", "data"], past_project_updates: ["body", "justification"], past_pm_messages: ["body"],
  project_risks: ["title", "description", "mitigation_plan", "owner"], project_todos: ["title"], project_tasks: ["name", "owner", "notes"],
  past_project_tasks: ["title", "name", "owner", "notes"], project_raci: ["person_name", "person_title"],
  project_deliverables: ["title", "unit", "note", "revised_title", "revised_unit", "revised_reason"], project_payments: ["payee", "particulars", "department"],
  lessons_learned: ["title", "what_happened", "what_went_well", "what_went_wrong", "recommendation"], benefits_realized: ["title", "description", "measure"],
  benefit_realization: ["project_name!", "description"], pmo_tasks: ["title!", "note"], pmo_achievements: ["title!", "details"], pmo_pr_documents: ["file_name!"],
  carry_forward_projects: ["name!"], inventory_items: ["description", "material", "material_group", "supplier_name", "sap_project_name"], board_reports: ["note"],
  settings: ["value"],
};
// Any word that "Make it yours" may swap, whatever the visitor chose.
export const SWAP = /\bcampus(?:es)?\b|\bsites?\b|\bmanagers?\b|\bPMs?\b|\bPMO\b|\bPKR\b|\brupees?\b|Project Management Office|Your Organisation|\b(?:DF|SU|e-Proposal|PDDs?|PCDs?|PCRs?|PRs?|WBS|CS|BAC|RACI)\b|\b(?:ED|MT) review\b|\b(?:click|hover)(?:ing|ed|s)?\b/i;
const ALL = new RegExp(SWAP.source, "gi");

const strings = (v, f) => {
  if (typeof v === "string") f(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, f));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, f));
};
const clean = (s) => s.replace(/\s+/g, " ").trim();
const each = (tables, f) => {
  for (const [table, cols] of Object.entries(TYPED)) for (const row of tables?.[table] || []) for (const col of cols) {
    const name = col.endsWith("!"), v = row?.[name ? col.slice(0, -1) : col];
    if (v != null && v !== "") strings(v, (s) => f(s, name));
  }
};

// What the demo itself contains (read once, before anything can change it).
const given = new Set();
each(seed.tables, (s) => { if (SWAP.test(s)) { given.add(clean(s)); for (const line of s.split(/\n+/)) given.add(clean(line)); } });

const own = new Set();          // whole names and lines, only ever added to: a text on screen may outlive its row
let pattern = null, seen = "", note = "";
const add = (raw, name) => {
  if (!SWAP.test(raw)) return;
  for (const line of [raw, ...raw.split(/\n+/)]) {
    const s = clean(line);
    if (!s || given.has(s) || own.has(s) || !SWAP.test(s)) continue;
    const rest = s.replace(ALL, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim(), words = s.split(" ").length;
    // "Campus" alone is the portal's word, not somebody's; "Campus north" is a name.
    if (!rest && !(name && words > 1)) continue;
    if (!name && words < 2) continue;
    own.add(s);
    pattern = null;
  }
};
/** Something was just written: its words count at once. */
export const noteTyped = (table, row) => {
  const cols = TYPED[table];
  if (cols && row && typeof row === "object") each({ [table]: Array.isArray(row) ? row : [row] }, add);
};
/** The visitor's organisation: never changed by the word swap either. */
export const noteName = (s) => { const v = clean(s || ""); if (v && v !== note) { note = v; pattern = null; } };

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
const LOG = ["activity_log", ...Object.keys(TYPED)];
/** One pattern that matches everything the visitor typed (or null): asked for only when a text holds one of the swap words. */
export function ownPattern() {
  const tables = globalThis.__DEMO__?.tables;
  if (tables) {
    // Every write adds a row, or a line to the activity log: a different count means there may be something new.
    let v = "";
    for (const t of LOG) v += (tables[t]?.length || 0) + ".";
    if (v !== seen) { seen = v; each(tables, add); }
  }
  if (pattern === null) {
    const parts = new Set(note && SWAP.test(note) ? [note] : []);
    for (const s of own) {
      parts.add(s);
      // The portal cuts long names short ("Campus Wi-Fi and netw…"): the beginning alone is known too, up to each swap word in it.
      const w = s.split(" ");
      if (w.length > 4) parts.add(w.slice(0, 4).join(" "));
      for (const m of s.matchAll(ALL)) { const end = m.index + m[0].length, head = s.slice(0, end); if (head.split(" ").length > 1) parts.add(head); }
    }
    const list = [...parts].filter((s) => SWAP.test(s)).sort((a, b) => b.length - a.length).map(esc);
    pattern = list.length ? new RegExp(`(${list.join("|")})`) : false;
  }
  return pattern || null;
}
