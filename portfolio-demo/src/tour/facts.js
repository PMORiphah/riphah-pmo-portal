// Portfolio demo: what the tour says about this demo, read from its own (invented) data and from the choices the visitor made
// under "Make it yours". No figure and no name in the texts is typed by hand.
import { activeTheme } from "../../../src/themeBoot.js";
import { LIVING_FOR } from "../../../src/living/views.js";
import { DATA } from "../../../src/theme.js";
import * as Words from "../demoWords.js";
import { loadBrand } from "../demoBrand.js";
import { STEPS, said } from "../tourChapters.js";

export const SAMPLE = "ET.272010-05";       // the project most of the invented story is told on
// What the assistant types while it shows something. Nothing of it is saved.
const QUESTION = "Which projects are late?";
const TASK = "sort chairs for library", NOTE = "called vendor today, 40 chairs ready but no van till 22 oct. need someone at the gate to sign for them";
const live = (rows) => (rows || []).filter((r) => !r.removed);
const low = (s) => String(s || "").toLowerCase();
const NUMBERS = "no one two three four five six seven eight nine ten eleven twelve".split(" ");
const spell = (n) => NUMBERS[n] || String(n), Spell = (n) => { const w = spell(n); return w[0].toUpperCase() + w.slice(1); };

// A word that finds a handful of projects on more than one site, for the filter of the register.
function listWord(capex) {
  const hits = (w) => capex.filter((p) => low(p.name).includes(w));
  const good = (w) => { const h = hits(w); return h.length > 1 && h.length < 7 && new Set(h.map((p) => p.campus)).size > 1; };
  return ["library", "furniture", "hostel", "solar"].find(good)
    || [...new Set(capex.flatMap((p) => low(p.name).match(/[a-z]{6,11}/g) || []))].filter(good).sort((a, b) => hits(b).length - hits(a).length || (a < b ? -1 : 1))[0] || "library";
}
// A word that stands in a project's name, in papers, in proposals and in earlier years, for the search.
function findWord(t, capex) {
  const names = [t.project_attachments, t.document_readings].flatMap((rows) => live(rows).map((r) => low(`${r.file_name} ${r.title || ""}`)));
  const past = live(t.past_projects).map((r) => low(r.name)), pdds = live(t.epdd_pdds).map((r) => low(r.project_name)), sap = live(t.sap_projects).map((r) => low(r.description));
  const has = (rows, w) => rows.some((s) => s.includes(w));
  let best = null;
  for (const w of ["library", "skills", "solar", "hostel", "kitchen", "server"]) {
    const mine = capex.filter((p) => low(p.name).includes(w)).length;
    if (!mine) continue;
    const score = has(names, w) * 4 + has(past, w) * 3 + has(pdds, w) * 2 + has(sap, w) * 2 + (mine < 5);
    if (!best || score > best.score) best = { w, score };
  }
  return best?.w || listWord(capex);
}

export function tourFacts() {
  const t = window.__DEMO__.tables, capex = live(t.projects).filter((p) => p.portfolio === "capex"), byId = new Map(live(t.projects).map((p) => [p.id, p]));
  const who = (username) => (t.user_profiles || []).find((u) => u.username === username)?.full_name || "", first = (name) => name.replace(/^(Dr|Mr|Ms|Mrs|Engr|Prof)\.?\s+/i, "").split(" ")[0];
  // "project.manager": the sample's manager once a visitor's own list has no managers (live/ownData.js)
  const people = window.__DEMO__.personas || {}, manager = who(people.project_manager?.username) || who("project.manager") || "Nadia Fairweather", leader = who(people.guest?.username) || "Sana Whitcombe", admin = who(people.pmo?.username) || "PMO Admin";
  const sample = capex.find((p) => p.code === SAMPLE) || capex.find((p) => p.workflow_stage === "approved") || capex[0];
  // The project with a checked change request, and the one whose purchase requests are done: the story's own project when it has them.
  const pick = (ids) => (ids.includes(sample.id) ? sample.id : ids.find((id) => byId.has(id))) || null;
  const changed = pick(live(t.project_pcrs).filter((r) => r.confirmed).sort((a, b) => (Number(b.additional_cost) || 0) - (Number(a.additional_cost) || 0)).map((r) => r.project_id));
  const tasks = live(t.pmo_tasks).filter((r) => r.list === "pending_pr" && r.done && r.project_id), papers = new Set(live(t.pmo_pr_documents).filter((r) => r.kind === "cs" && r.reading).map((r) => r.task_id));
  const bought = pick(tasks.filter((r) => papers.has(r.id)).map((r) => r.project_id)) || pick(tasks.map((r) => r.project_id));
  // A proposal that waits: best one with something to correct, and with the assistant's second reading.
  const checked = (id, kind) => (t.epdd_reviews || []).find((r) => r.pdd_id === id && String(r.model).startsWith(kind));
  const worth = (p) => (checked(p.id, "ai") ? 4 : 0) + (checked(p.id, "rules")?.verdict === "needs_changes" ? 2 : 0) + (checked(p.id, "rules") ? 1 : 0);
  const proposal = live(t.epdd_pdds).filter((p) => p.queue === "manage" && !p.removed_at).sort((a, b) => worth(b) - worth(a))[0]?.id ?? null;
  const years = new Set(live(t.sap_projects).map((r) => r.launch_year).filter(Boolean)).size;
  const asked = (t.comments || []).filter((c) => c.kind === "update_request").sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const mine = new Set((t.project_assignments || []).filter((a) => a.user_id === (t.user_profiles || []).find((u) => u.username === people.project_manager?.username)?.id).map((a) => a.project_id));
  const waiting = asked.find((c) => mine.has(c.project_id) && !(t.comments || []).some((x) => x.project_id === c.project_id && x.kind === "update" && x.created_at > c.created_at))?.project_id || null;
  return {
    n: capex.length, sites: Spell(new Set(capex.map((p) => p.campus)).size), years: Spell(years || 10), all: live(t.sap_projects).length || capex.length,
    word: listWord(capex), find: findWord(t, capex), keys: /Mac/.test(navigator.platform || "") ? "Command and K" : "Ctrl and K",
    manager: first(manager), managerName: manager, leader: first(leader), leaderName: leader, adminName: admin,
    question: QUESTION, task: TASK, note: NOTE,
    budget: LIVING_FOR[activeTheme()]?.key || "funnel", look: activeTheme(),
    ids: { sample: sample?.id || null, changed, bought }, sampleName: sample?.name || "", waiting, proposal,
  };
}

/** The steps this demo can show, in order: a step about something the data does not hold is left out. */
export const stepsFor = (mode, f, skipped = []) => STEPS.filter((s) => (mode !== "highlights" || s.hl) && (!s.project || f.ids[s.project]) && !skipped.includes(s.id))
  .map((s) => (mode === "highlights" && s.lite ? { ...s, ...s.lite } : s));

// "Site" for "Campus", "Finance" for "PMO", … : the visitor's own words, also in the tour. The card writes each word on its own,
// so the page's general swap of words cannot do it there.
let rules = null;
const inWords = (s) => {
  try { rules ||= Words.textRules ? Words.textRules(loadBrand()) : []; } catch { rules = []; }
  return rules.reduce((v, [re, to]) => v.replace(re, to), s);
};
/** What a step says, for the reader and for the voice. */
export const sayStep = (s, f) => ({ title: inWords(said(s, "title", f)), body: inWords(said(s, "body", f)), you: inWords(said(s, "you", f)) });
export const inOwnWords = inWords;

/** A person, for the calm moment before the page opens as them (curtain.js). `back`: the visitor's own role again. */
export function whoIs(role, f, T, back) {
  const [name, line, tone] = role === "project_manager" ? [f.managerName, "Project manager", DATA.info] : role === "guest" ? [f.leaderName, "Senior management", DATA.violet] : [inWords(f.adminName), "Runs the portfolio", T.gold];
  const w = name.replace(/^(Dr|Mr|Ms|Mrs|Engr|Prof)\.?\s+/i, "").split(/\s+/);
  return { kick: back || role === "pmo" ? "And back to" : "Now as", name, line: inWords(line), tone: `color-mix(in srgb, ${tone} 82%, #101828)`, mark: (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase() };
}
