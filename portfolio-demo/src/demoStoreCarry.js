// Portfolio demo: a visitor who comes back after the sample data has changed (a newer edition of this page, or December's first page).
// The sample is fresh; what belongs to the visitor comes along: the projects they added or brought in, with the updates, risks, plans,
// payments, files and managers of those projects, and notes they wrote on sample projects that are still the same. Name, logo and
// colours are kept elsewhere (demoBrand.js) and are not touched. A sentence is shown only when something of theirs could not be kept.
import seed from "../data/seed.json";
import { recomputeViews } from "../data/views.mjs";
import { DAY, tables, save, leftBehind, carriedOver } from "./demoStore.js";
import { keepFiles } from "./demoFiles.js";
import { VIEWS, NOT_SAVED } from "./demoToday.js";
import { COLUMNS } from "./demoMoney.js";
import { CURRENCIES } from "./demoWords.js";
import { leave, OWN_MANAGER } from "./live/ownData.js";
import { notify } from "./demoNotify.js";

// Ids of the sample are numbered; ids that a browser gave out are random. A plan worked out for an own list has numbered ids too.
const numbered = (id) => !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(id)) || (/^[0-9a-f]{8}-0000-4000-8000-/.test(String(id)) && !/^(?:cf0e0000|f11e0000)/.test(String(id)));
// December's page kept the same base currency at other rates.
const OLD_RATE = { USD: 280, GBP: 355, AED: 76.25, PKR: 1 };
const LOOKUPS = { campuses: "campus_id", segments: "segment_id", sectors: "sector_id", regions: "region_id", cost_centers: "cost_center_id" };
const ON_THEIR_OWN = ["pmo_tasks", "pmo_achievements"];                  // rows that need no project
// Not carried: figures worked out from the old sample, whole copies of it, and the page's own bookkeeping.
const NEVER = new Set(["projects", "user_profiles", "snapshots", "settings", "board_reports", "board_report_recipients", "sap_projects", "sap_syncs", "sap_changes", "ai_daily",
  "ai_usage", "ai_test_runs", "activity_log", "notifications_log", "comment_reads", "past_chat_reads", ...Object.keys(LOOKUPS)]);
const QUIET = new Set(["comment_reads", "past_chat_reads", "activity_log", "notifications_log", "user_profiles", "ai_usage", "snapshots", "epdd_pdds", ...VIEWS, ...NOT_SAVED]);   // changed by reading alone

function carry(old) {
  const first = !old.f && old.tables && typeof old.tables === "object", src = first ? old.tables : old.t;
  if (!src || typeof src !== "object") return { lost: false, own: [] };
  const all = (t) => { const x = src[t]; return !x ? [] : Array.isArray(x) ? x : x.w || (x.a || []).map((r) => r[1]); };
  const added = (t) => all(t).filter((r) => r && r.id != null && !numbered(r.id) && typeof r === "object");
  const own = added("projects").filter((p) => p.name), ownIds = new Set(own.map((p) => p.id));
  // Own list: none of the sample's projects was left.
  const px = src.projects, ownList = own.length > 0 && (px?.d ? px.d.length > 0 && px.d.length >= seed.tables.projects.length * 0.9 : !all("projects").some((p) => numbered(p.id)) && (first || !!px?.w));
  // A sample project is the same one when its number and its name are the same.
  const before = new Map(first ? all("projects").map((p) => [p.id, p.name]) : []);
  const stands = new Set(ownList ? [] : seed.tables.projects.filter((p) => !first || before.get(p.id) === p.name).map((p) => p.id));

  const code = globalThis.__DEMO_BRAND__?.currency, k = first && OLD_RATE[code] ? CURRENCIES[code].rate / OLD_RATE[code] : first ? CURRENCIES.USD.rate / OLD_RATE.USD : 1;
  const money = (t, r) => { if (k !== 1) for (const c of COLUMNS[t] || []) if (r[c] != null && isFinite(Number(r[c]))) r[c] = Math.round(Number(r[c]) * k * 100) / 100; return r; };
  const people = new Set(tables.user_profiles.map((u) => u.id)), office = tables.user_profiles.find((u) => u.role === "pmo")?.id || null;
  const took = new Set(), put = (t, rows) => { if (!rows.length) return; tables[t] = [...(tables[t] || []), ...rows]; took.add(t); };

  // places, departments and people that the own projects name
  const same = {};
  for (const [t, col] of Object.entries(LOOKUPS)) {
    const here = tables[t] || [], byName = new Map(here.map((r) => [String(r.name).toLowerCase(), r.id])), ids = new Set(here.map((r) => r.id)), fresh = [];
    for (const p of own) {
      const id = p[col]; if (id == null || ids.has(id)) continue;
      const row = all(t).find((r) => r.id === id), known = row && byName.get(String(row.name).toLowerCase());
      if (known) (same[col] ||= {})[id] = known; else if (row) { fresh.push(row); ids.add(id); } else (same[col] ||= {})[id] = null;
    }
    put(t, fresh);
  }
  const assigned = new Set(all("project_assignments").filter((a) => ownIds.has(a.project_id)).map((a) => a.user_id));
  const managers = all("user_profiles").filter((u) => assigned.has(u.id) && !people.has(u.id) && (String(u.id).startsWith(OWN_MANAGER) || !numbered(u.id)));
  put("user_profiles", managers); for (const u of managers) people.add(u.id);

  const blank = Object.fromEntries(Object.keys(seed.tables.projects[0]).map((c) => [c, null]));
  put("projects", own.map((p) => { const r = money("projects", { ...blank, portfolio: "capex", is_carry_forward: false, pcr: false, ...p }); for (const [c, m] of Object.entries(same)) if (r[c] in m) r[c] = m[r[c]]; return r; }));

  let lost = false; const files = [];
  for (const t of Object.keys(src)) {
    if (VIEWS.has(t) || NOT_SAVED.has(t) || NEVER.has(t) || !Array.isArray(tables[t])) continue;
    const have = new Set(tables[t].map((r) => r.id)), rows = all(t).filter((r) => r && r.id != null && !have.has(r.id) && !numbered(r.id)), stay = [];
    for (const r of rows) {
      const fine = r.project_id != null ? ownIds.has(r.project_id) || stands.has(r.project_id) : ON_THEIR_OWN.includes(t) && r.past_project_id == null;
      if (!fine) { if (!QUIET.has(t)) lost = true; continue; }
      if (r.parent_id != null && !have.has(r.parent_id) && !rows.some((x) => x.id === r.parent_id)) { lost = true; continue; }
      if (t === "project_assignments" && !people.has(r.user_id)) continue;
      const row = money(t, { ...r });
      for (const c of ["author_id", "created_by", "uploaded_by", "assigned_by"]) if (row[c] != null && !people.has(row[c])) row[c] = office;
      if (row.file_path) files.push(row.file_path);
      stay.push(row);
    }
    put(t, stay);
  }
  // Changes to the sample itself start fresh. (December's page did not note which rows were changed.)
  if (!first && !ownList) for (const [t, x] of Object.entries(src)) if (!QUIET.has(t) && !(t === "settings" && x.c?.every((r) => r.key === "dashboard_kpis")) && (x.c?.length || x.d?.length || (x.w && !NEVER.has(t)))) lost = true;
  if (first && !took.size) lost = own.length > 0 || lost;
  if (took.size) {
    carriedOver();
    if (ownList) leave(seed.tables.projects.map((p) => p.id), null, []); else recomputeViews(tables, DAY);
    save(tables);
  }
  return { lost, own, files, any: took.size > 0 };
}

if (leftBehind) {
  let done = { lost: true, own: [], files: [] };
  const sample = { ...tables };
  try { done = carry(leftBehind); } catch (e) { Object.assign(tables, sample); recomputeViews(tables, DAY); console.warn("Portfolio demo: earlier changes could not be read.", e?.message); }
  await keepFiles(done.files || []);
  if (done.lost) {
    const n = done.own.length, kept = [n === 1 && "your own project", n > 1 && "your own projects", localStorage.getItem("cpp-demo-brand") && "your name and colours"].filter(Boolean).join(", ");
    const say = () => notify(`This demo has new sample data. ${kept ? `${kept[0].toUpperCase()}${kept.slice(1)} ${/^your own project$/.test(kept) ? "is" : "are"} still here; earlier` : "Earlier"} changes to the sample are not kept.`, { ms: 9000 });
    const wait = setInterval(() => { if (window.__DEMO__?.nav && !document.getElementById("pmo-apply")) { clearInterval(wait); setTimeout(say, 1500); } }, 400);
  }
}
