// Portfolio demo: the assistant and the AI parts of the portal, answered in the page from the demo's own data.
//   ask            the assistant panel (older contract), ai { action: "ask" | "search" | "briefing" | "brief" | "catchup" | "draft" }, enhance-text
// aiFunction(name, body, me, tables) → the body the edge function would answer, or null when it is not an AI function.
import { ask } from "./ask.js";
import { brief, briefing, catchup, search } from "./actions.js";
import { draft } from "./drafts.js";
import { enhance, namePatterns } from "./writer.js";
import { viewOf } from "./view.js";
import { inListWords, isOwn, ownTables } from "./own.js";
import { unknown } from "./ownWork.js";
import { lowWords } from "./say.js";

/** No language model answers here, and no page may say that one did. */
export const MODEL = "Demo assistant";
/** Where the answers come from, for the line under them (rules/assistant.mjs). */
if (typeof window !== "undefined") window.__DEMO_SOURCE_LINE__ = () => `In the demo, answers are worked out in your browser from ${window.__DEMO_OWN_LIST__?.() ? "your list" : "the sample data"}. In a real setup a language model answers from your data.`;
/** The four questions an empty panel offers (rules/assistant.mjs). */
if (typeof window !== "undefined") window.__DEMO_STARTERS__ = (role) => {
  const own = window.__DEMO_OWN_LIST__?.(role), manager = role === "pm" || role === "project_manager";      // set by main.jsx: the visitor's own project list is in the portal
  if (own) {
    const about = own.name ? `Tell me about ${own.name}` : "What can you do?";
    return manager ? ["What do I have to do today?", about, "Which projects are overdue?", "How do I answer an update request?"]
      : role === "pmo" ? ["Which projects need attention this week?", about, `Show the budget by ${lowWords().site}`, "Which projects have no project manager?"]
        : ["Where do we stand overall?", `Show the budget by ${lowWords().site}`, "Which projects are overdue?", "Top 5 projects"];
  }
  return manager ? ["What do I have to do today?", "Tell me about the Clinical Skills Lab", "What is still to arrive?", "How do I answer an update request?"]
    : role === "pmo" ? ["Which projects need attention this week?", "Tell me about the Clinical Skills Lab", "Which orders have not arrived?", "What do the latest documents say?"]
      : ["Where do we stand overall?", `Show the budget by ${lowWords().site}`, "Show recent site photos", "Which year had the largest release?"];
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return true; } };
/** How long an answer takes: long enough to see the assistant at work, the longer the text the longer. */
const PACE = { ask: [700, 1700], search: [220, 420], briefing: [800, 1300], brief: [1100, 1700], catchup: [900, 1500], draft: [1000, 1700], enhance: [800, 1500] };
async function paced(kind, make) {
  const t0 = performance.now(), out = await make(), size = JSON.stringify(out).length, [from, to] = PACE[kind] || PACE.ask;
  const due = from + (to - from) * Math.min(1, size / 2600);
  if (!still()) await wait(Math.max(0, due - (performance.now() - t0)));
  return { ok: !out.error, model: MODEL, ms: Math.round(performance.now() - t0), cost_usd: 0, ...out };
}
/** Names a text may carry: written as the data writes them, never "corrected". */
const namesIn = (tables) => namePatterns({
  full: [...(tables.user_profiles || []).map((u) => u.full_name), ...(tables.campuses || []).map((c) => c.name), ...(tables.projects || []).map((p) => p.name)].filter(Boolean),
  single: (tables.user_profiles || []).flatMap((u) => String(u.full_name || "").replace(/\b(?:Dr|Mr|Mrs|Ms|Engr|Prof)\.? /g, "").split(" ")).filter((x) => x.length > 2),
});

/** Every text of a briefing, a brief or a draft in the words of the visitor's list. */
const inWords = (v, x, all) => (typeof x === "string" ? inListWords(v, x, [], "", all) : Array.isArray(x) ? x.map((y) => inWords(v, y, all)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, /(?:_id|^id|^kind|_at)$/.test(k) ? y : inWords(v, y, all)])) : x);

export async function aiFunction(name, body, me, tables) {
  if (!["ask", "ai", "enhance-text"].includes(name)) return null;
  body = body || {};
  if (name === "enhance-text") return me.role === "pmo" ? paced("enhance", () => enhance(body, { names: namesIn(tables) })) : { ok: false, error: "Only the PMO can use this." };
  const action = name === "ask" ? "ask" : String(body.action || ""), own = isOwn(tables);
  // About a visitor's own list no answer quotes the sample; the search and a past project's page still find what stands on the pages.
  if (own && (action === "ask" || action === "briefing")) tables = ownTables(tables, me);
  const v = viewOf(me, tables), about = own && body.project_id ? v.project(body.project_id) : null, said = (x) => (!own || action === "ask" || action === "search" ? x : inWords(v, x, about && unknown(about) ? true : undefined));
  const run = { ask: () => ask(v, body, me, tables), search: () => search(v, body), briefing: () => briefing(v, body, tables), brief: () => brief(v, body), catchup: () => catchup(v, body), draft: () => draft(v, body) }[action];
  if (!run) return { ok: false, error: "This part of the assistant is not in the demo." };
  try { return await paced(action, () => said(run())); }
  catch (e) { console.error("assistant", action, e); return { ok: false, error: "The assistant could not answer this one. Please ask in other words." }; }
}
