// Scene 21: AI briefing and AI Studio. The shape is described in index.js.
import { sayInt } from "../live/say.js";
import { recordsWith } from "./search.js";

const BRIEF = "[data-ai-briefing]", TOGGLE = "[data-ai-briefing-toggle]", ITEM = "[data-ai-briefing-item]", HERO = "[data-ai-studio] [data-page-hero]", OPEN = '[data-ai-kpi="open"]', RISK = '[data-ai-inbox] [data-ai-kind="risk"]';
const rows = (v) => (Array.isArray(v) ? v : []), count = (n, one, many = one + "s") => { const w = ` ${n === 1 ? one : many}`; return { cap: n + w, say: sayInt(n) + w }; };

// ── what leaves the portal ───────────────────────────────────────────────────
// JSON is not masked like a text column: a sentence with an address or a phone number stays behind whole.
const said = (s) => (typeof s === "string" && !/@|\+\d{2}|\b0\d{2,3}[\s-]?\d{3}/.test(s) ? s : "");
const cleanDay = (r) => ({ ...r, content: { headline: said(r.content?.headline), as_of: r.content?.as_of ?? null,
  items: rows(r.content?.items).filter((i) => i && said(i.text)).slice(0, 7).map((i) => ({ text: i.text, tone: i.tone ?? null, project_id: i.project_id ?? null })) } });
// Only a suggested risk is ever in view: the other kinds travel as a kind and a state, to be counted.
const cleanIdea = (r) => { const b = r.body || {}; return r.kind === "risk" ? { ...r, body: Object.fromEntries(["title", "description", "mitigation", "mitigation_plan", "category", "probability", "impact"].filter((k) => b[k] != null).map((k) => [k, said(b[k])])) }
  : { ...r, title: "", body: {}, project_id: null, past_project_id: null, ref_id: null }; };

const newest = (t) => rows(t.ai_daily).filter((r) => rows(r.content?.items).length)[0] || null;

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
    return { skip: brief || open.length || read ? null : "the assistant has written nothing yet", brief, open: open.length, risks: open.filter((s) => s.kind === "risk").length, read, total };
  },
  slots: {
    aiOpen: (p) => ({ ...count(p.open, "suggestion"), screen: `${p.open} suggestion${p.open === 1 ? "" : "s"} waiting` }),
    aiRead: (p) => ({ ...count(p.read, "document"), screen: `${p.read} of ${p.total} documents read` }),
  },
  lines: [{ id: "s21", minHold: 6,
    main: [
      { name: "one", when: (p) => p.brief && p.open === 1, caption: "An assistant writes the daily briefing; {aiOpen} waits for the PMO's decision.", figures: [`aiOpen@${HERO}`] },
      { name: "main", when: (p) => p.brief && p.open > 0, caption: "An assistant writes the daily briefing; {aiOpen} wait for the PMO's decision.", figures: [`aiOpen@${HERO}`] },
      { name: "ideas", when: (p) => p.open > 0, caption: "An assistant made {aiOpen}; the PMO decides on each.", figures: [`aiOpen@${HERO}`] },
      { name: "read", when: (p) => p.brief && p.read > 0, caption: "An assistant writes the daily briefing and has read {aiRead}; the PMO decides.", short: "The assistant has read {aiRead}; the PMO decides.", figures: [`aiRead@${HERO}`] },
      { name: "brief", when: (p) => p.brief, caption: "An assistant writes the PMO's daily briefing from the portal's own figures.", short: "An assistant writes the PMO's daily briefing." },
      { name: "papers", caption: "An assistant has read {aiRead}; the PMO decides what to use.", short: "The assistant has read {aiRead}.", figures: [`aiRead@${HERO}`] },
    ],
    short: "The assistant has {aiOpen}; the PMO decides.", fallbacks: ["short"], bare: "The assistant suggests, and the PMO decides." }],
  steps: (H, p) => ({
    page: p.brief ? "cmd" : "aistudio",
    beats: [
      { say: "s21" },
      ...(p.brief ? [
        { nav: "cmd", ready: TOGGLE },
        { scroll: BRIEF, block: "start", force: true },   // the dashboard may still stand further down, on another tab
        { click: TOGGLE, unless: () => !!H.q(ITEM), label: "Today's briefing" },
        { wait: ITEM, min: 1, label: "the briefing" },
        // The whole of it: what it is, and how it reads.
        { scroll: BRIEF, block: "start", force: true },
        { spot: [BRIEF], pad: 4 },
        { hold: 0.9, short: 0.7 }, { after: 2.9 },   // AI Studio opens before its suggestions are said
      ] : []),
      ...(p.open || p.read ? [
        { do: "revealNav", arg: "aistudio" },
        { nav: "aistudio", ready: OPEN },
        // The count, then the first suggestion with its two buttons: the decision is the PMO's.
        { spot: [p.open ? OPEN : '[data-ai-kpi="docs"]'] },
        ...(p.risks ? [{ word: "wait", frac: 0.9, plus: 0.25, scroll: () => H.q(RISK), block: "center" }, { spot: [() => H.q(RISK)], pad: 4, view: { max: 1.3 } }] : []),
      ] : []),
    ],
  }),
  guard: { nav: ["aistudio"], click: [{ name: "briefing", sel: TOGGLE }] },
  // The portal's `ai` function: the briefing stored last (a shared copy may be played on another day), and the search of scene 23.
  fn: { ai: (body, tables) => {
    if (body.action === "search") return { ok: true, model: "code", results: recordsWith(body.q, tables) };
    const day = body.action === "briefing" ? newest(tables) : null;
    return day ? { ok: true, model: "cache", content: day.content } : body.action === "briefing" ? { ok: false, error: "none" } : null;
  } },
  load: () => Promise.all([import("../../ai/AiStudio.jsx"), import("../../ai/TodaysBriefing.jsx")]),
};
