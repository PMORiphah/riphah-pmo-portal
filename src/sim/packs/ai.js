// Scene 21: AI briefing and AI Studio. The shape is described in index.js.
import { sayInt } from "../live/say.js";
import { recordsWith } from "./search.js";

const BRIEF = "[data-ai-briefing]", HERO = "[data-ai-studio] [data-page-hero]", READ = '[data-ai-kpi="docs"]', INBOX = "[data-ai-inbox] > :first-child";
const rows = (v) => (Array.isArray(v) ? v : []), count = (n, one, many = one + "s") => { const w = ` ${n === 1 ? one : many}`; return { cap: n + w, say: sayInt(n) + w }; };

// ── what leaves the portal ───────────────────────────────────────────────────
// JSON is not masked like a text column: a sentence with an address or a phone number stays behind whole.
const said = (s) => (typeof s === "string" && !/@|\+\d{2}|\b0\d{2,3}[\s-]?\d{3}/.test(s) ? s : "");
// The briefing stays closed in a presentation (PMO, 30 Dec 2026): what it says of today's open points is not carried over, only from when it is.
const cleanDay = (r) => ({ ...r, content: { as_of: r.content?.as_of ?? null } });
// Only a suggested risk is ever in view: the other kinds travel as a kind and a state, to be counted.
const cleanIdea = (r) => { const b = r.body || {}; return r.kind === "risk" ? { ...r, body: Object.fromEntries(["title", "description", "mitigation", "mitigation_plan", "category", "probability", "impact"].filter((k) => b[k] != null).map((k) => [k, said(b[k])])) }
  : { ...r, title: "", body: {}, project_id: null, past_project_id: null, ref_id: null }; };

const newest = (t) => rows(t.ai_daily)[0] || null;

export default {
  scene: 21, key: "ai", title: "Daily briefing and AI Studio",
  // Answers written earlier; nothing is asked during the presentation. What a call cost, and by which model, is not read.
  tables: {
    ai_daily: { cols: "day:d,scope:t,content:j,created_at:ts", filter: "scope=eq.pmo&limit=1", order: "day.desc", rows: 1, clean: cleanDay },
    ai_suggestions: { cols: "id:u,kind:t,project_id:u,past_project_id:u,ref_id:t,title:t,body:j,status:t,created_at:ts", order: "created_at.desc", rows: 5000, paged: true, clean: cleanIdea },
    document_readings: { cols: "id:u,attachment_id:u,project_id:u,file_name:t,doc_type:t,title:t,summary:t,status:t,confirmed:b,created_at:ts", order: "created_at.desc", rows: 3000 },
    // What a photo shows is read to choose the strongest ones (live/topMedia.js) and stays in the portal: no thread holds it (policy body).
    media_readings: { cols: "id:u,attachment_id:u,status:t,created_at:ts,caption:t:body,visible_work:t:body,stage_guess:t:body,tags:j:body", order: "created_at.desc", rows: 5000 },
    project_briefs: { cols: "id:u,project_id:u,past_project_id:u,created_at:ts", order: "created_at.desc", rows: 5000 },
  },
  keys: { ai_daily: ["day", "scope"] },
  plan: (tables) => {
    const open = rows(tables.ai_suggestions).filter((s) => s.status === "open"), docs = rows(tables.document_readings);
    const read = docs.filter((d) => d.status === "read").length, total = Math.max(rows(tables.project_attachments).filter((a) => a.kind === "document").length, docs.length), brief = !!newest(tables);
    return { skip: brief || open.length || read ? null : "the assistant has written nothing yet", brief, open: open.length, read, total };
  },
  slots: {
    aiRead: (p) => ({ ...count(p.read, "document"), screen: `${p.read} of ${p.total} documents read` }),
  },
  lines: [{ id: "s21", minHold: 7.6,
    main: [
      { name: "main", when: (p) => p.brief && p.open > 0, caption: "An assistant writes the daily briefing. The assistant suggests, and the PMO decides." },
      { name: "ideas", when: (p) => p.open > 0, caption: "The assistant suggests, and the PMO decides." },
      { name: "read", when: (p) => p.brief && p.read > 0, caption: "An assistant writes the daily briefing and has read {aiRead}; the PMO decides.", short: "The assistant has read {aiRead}; the PMO decides.", figures: [`aiRead@${HERO}`] },
      { name: "brief", when: (p) => p.brief, caption: "An assistant writes the PMO's daily briefing from the portal's own figures.", short: "An assistant writes the PMO's daily briefing." },
      { name: "papers", caption: "An assistant has read {aiRead}; the PMO decides what to use.", short: "The assistant has read {aiRead}.", figures: [`aiRead@${HERO}`] },
    ],
    short: "The assistant suggests, and the PMO decides.", fallbacks: [], bare: "The assistant suggests, and the PMO decides." }],
  steps: (H, p) => ({
    page: p.brief ? "cmd" : "aistudio",
    beats: [
      { say: "s21" },
      ...(p.brief ? [
        { nav: "cmd", ready: BRIEF },
        { tab: "budgeting" },   // the dashboard may still stand on another tab, further down; nothing on this one is lit, so nothing is waited for
        { scroll: BRIEF, block: "start", force: true },
        { spot: [BRIEF], pad: 4 },                        // its one closed line: what it is, and from when
        { after: 1.7 },
      ] : []),
      ...(p.open || p.read ? [
        { do: "revealNav", arg: "aistudio" },
        // The page opens close by, on what has been read and on the inbox with its rule: the assistant proposes, nothing changes until the PMO accepts.
        { nav: "aistudio", ready: READ, place: READ, block: "start", from: { on: [READ, INBOX], fit: 0.72, left: true, dx: -24, dy: 45 } },
        { spot: [p.open ? INBOX : READ], fit: true, pad: 12, view: "stay" },
      ] : []),
    ],
  }),
  guard: { nav: ["aistudio"] },
  // The portal's `ai` function: the briefing stored last (a shared copy may be played on another day), and the search of scene 23.
  fn: { ai: (body, tables) => {
    if (body.action === "search") return { ok: true, model: "code", results: recordsWith(body.q, tables) };
    const day = body.action === "briefing" ? newest(tables) : null;
    return day ? { ok: true, model: "cache", content: day.content } : body.action === "briefing" ? { ok: false, error: "none" } : null;
  } },
  load: () => Promise.all([import("../../ai/AiStudio.jsx"), import("../../ai/TodaysBriefing.jsx")]),
};
