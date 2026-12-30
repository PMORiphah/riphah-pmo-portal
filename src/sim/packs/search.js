// Scene 23: Quick search. The shape is described in index.js.
import { ALL_PROJECTS_ON } from "../../allProjects/flags.js";
import { key as idKey } from "../../allProjects/data.js";

const BOX = "[data-smart-search]", INPUT = '[data-tour="search-input"]', hits = (...types) => types.map((t) => `${BOX} [data-ss-type="${t}"]`).join(",");
const RECORDS = ["document", "past_project", "pdd"];
const low = (s) => String(s ?? "").toLowerCase(), cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0), clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// ── the answer ───────────────────────────────────────────────────────────────
/** What the search's own function answers, from the rows in hand: papers that were read, past projects and proposals that hold the word. */
export function recordsWith(q, t) {
  const words = low(q).split(/\s+/).filter((w) => w.length > 1).slice(0, 6), names = new Map((t.projects || []).map((p) => [p.id, p.name]));
  const in_ = (...s) => words.filter((w) => low(s.join(" ")).includes(w)).length, out = [];
  const add = (type, r, title, snippet, score, more) => { if (score) out.push({ score, row: { type, id: String(r.id), title, snippet: clip(snippet, 180), why: `Matches "${words.join(" ")}"`, ...more } }); };
  for (const d of t.document_readings || []) if (d.status === "read")
    add("document", d, d.title || d.file_name, d.summary || "", in_(d.title, d.file_name) * 1.5 + in_(d.summary), { project_id: d.project_id, attachment_id: d.attachment_id, project_name: names.get(d.project_id) || null });
  for (const p of t.past_projects || []) add("past_project", p, p.name, [p.code, p.campus, p.fiscal_year].filter(Boolean).join(" · "), in_(p.code, p.name) * 2);
  for (const p of t.epdd_pdds || []) if (p.queue !== "removed") add("pdd", p, `${p.pdd_number} ${p.project_name}`, `PDD · ${p.campus || ""}`, in_(p.pdd_number, p.project_name) * 1.5);
  return out.sort((a, b) => b.score - a.score || cmp(a.row.type, b.row.type) || cmp(a.row.title, b.row.title) || cmp(a.row.id, b.row.id)).slice(0, 12).map((x) => x.row);
}

// ── the word that is typed ───────────────────────────────────────────────────
// Words that say nothing about a project, and those that name a stage (they would list a whole stage).
const NOT = new Set(("project projects phase campus university hospital college trust budget with from under into other others various existing required requirement works work upgradation upgrade development "
  + "provision purchase procurement supply installation improvement establishment approved closed review submitted recommended").split(" "));
/** A word of a project's name that also stands in papers and other years' projects, with few enough projects for all of it to be in view. */
export function searchWord(t) {
  const rows = t.projects || [], ours = new Set(rows.map((p) => idKey(p.code))), sap = ALL_PROJECTS_ON ? (t.sap_projects || []).filter((s) => !s.removed && !ours.has(idKey(s.sap_id))) : [];
  const said = new Set(rows.flatMap((p) => String(p.name || "").match(/\b[A-Z]?[a-z]{4,11}\b/g) || []).map(low).filter((w) => !NOT.has(w)));   // never an abbreviation
  let best = null;
  for (const w of [...said].sort()) {
    const mine = rows.filter((p) => low(`${p.code} ${p.name} ${p.campus}`).includes(w)), other = sap.filter((s) => low(`${s.sap_id} ${s.description}`).includes(w)).length, rec = recordsWith(w, t), docs = rec.filter((r) => r.type === "document").length;
    if (mine.length > 4) continue;
    const early = mine.filter((p) => !/review|approved|closed/.test(p.workflow_stage)).length, well = mine.every((p) => p.workflow_stage === "approved" || p.workflow_stage === "closed");   // what it finds stands well (PMO, 30 Dec 2026)
    const score = (well ? 5 : 0) - early * 30 + (docs ? 100 : 0) + (rec.length > docs ? 40 : 0) + (other ? 60 : 0) + (mine.length > 1 ? 20 : 0) + Math.min(docs, 3) * 3 - Math.max(0, mine.length + Math.min(other, 6) - 5) * 8;
    if (!best || score > best.score) best = { score, word: w, project: mine[0].name, years: other > 0, doc: rec.find((r) => r.type === "document")?.title ?? null, record: rec.find((r) => r.type !== "document")?.title ?? null };
  }
  return best;
}

export default {
  scene: 23, key: "search", title: "Quick search",
  plan: (tables) => { const { score, ...w } = searchWord(tables) || {}; return { skip: w.word ? null : "no project's name holds a word to search for", ...w }; },
  slots: {
    ssWord: (p) => ({ cap: p.word, say: p.word, screen: { default: p.project, doc: p.doc, record: p.record } }),   // on screen: what the word finds
  },
  lines: [{ id: "s23", minHold: 6.2,
    main: [
      { name: "all", when: (p) => p.years && p.doc, caption: "One search reaches the projects of every year and their documents. Here: “{ssWord}”.", figures: [`ssWord@${BOX}`], checks: [`ssWord.doc@${BOX}`] },
      { name: "papers", when: (p) => !!p.doc, caption: "One search reaches projects and the documents that mention them. Here: “{ssWord}”.", figures: [`ssWord@${BOX}`], checks: [`ssWord.doc@${BOX}`] },
      { name: "years", when: (p) => p.years, caption: "One search reaches the projects of every year. Here: “{ssWord}”.", figures: [`ssWord@${BOX}`] },
      { name: "main", caption: "One search reaches the whole portal. Here: “{ssWord}”.", figures: [`ssWord@${BOX}`] },
    ],
    short: "One search for everything. Here: “{ssWord}”.", fallbacks: ["short"], bare: "One search reaches projects, pages and records." }],
  steps: (H, p) => {
    const open = () => !!H.q(BOX), more = p.doc || p.record;
    return {
      page: "proj",
      beats: [
        { say: "s23" },
        { nav: "proj", ready: '[data-tour="projects-search"]', under: true },   // behind the search: the page the next scene goes on from
        { click: '[data-tour="search-trigger"]', unless: open, label: "Search everything" },
        { wait: INPUT, label: "the search box" },
        { shows: true },
        { spot: [`${BOX} > div:first-child`], pad: 4, view: { max: 1.5 } },
        { type: INPUT, text: p.word, cps: 11 },
        { wait: hits("project"), min: 1, label: "the projects it finds" },
        ...(more ? [{ wait: hits(...RECORDS), min: 1, label: "the documents and records it finds" }] : []),
        // What it finds, in the order it is said: the projects, then the documents (on screen before they are named).
        { spot: [{ union: () => H.qa(hits("project", "sap")).slice(0, 4) }], pad: 3, view: { max: 1.5 } },
        ...(more ? [{ word: "documents", frac: 0.7, scroll: hits(...RECORDS), block: "center" }, { spot: [{ union: () => H.qa(hits(...RECORDS)).slice(0, 3) }], pad: 3, view: { max: 1.5 } }] : []),
        { endLine: true },
        { key: "Escape", when: open },
        { wait: BOX, gone: true },
      ],
    };
  },
  guard: { nav: ["proj"], type: [INPUT], click: [{ name: "search", sel: "button", test: (m) => !!m.querySelector('[data-tour="search-trigger"]') }] },
  load: () => import("../../ai/SmartSearch.jsx"),
};
