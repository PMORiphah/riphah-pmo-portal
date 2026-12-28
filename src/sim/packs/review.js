// Scene 26: PMO Review. The shape is described in index.js.
import { sayInt } from "../live/say.js";

const HERO = "[data-rev-hero]", WAITING = '[data-tour="rev-waiting"]', ALL = '[data-tour="rev-all"]', RESULT = '[data-pdd="{revPdd}"]';
const CHECKED = { needs_changes: "Needs changes", ready: "Ready for decision" };   // the page's words for a check's result
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const say = (n, one, many) => { const w = ` ${n === 1 ? one : many}`; return { cap: n + w, say: sayInt(n) + w }; };

export default {
  scene: 26, key: "review", title: "PMO Review",
  // The list's columns only: never who submitted a proposal, its form (pdd, raw), its approvals or what a check wrote about it.
  tables: {
    epdd_pdds: { cols: "id:n,pdd_number:t,project_name:t,campus:t,project_type:t,grand_total:n,currency:t,start_date:d,finish_date:d,received_at:ts,changed_at:ts,epdd_status:t,linked_project_id:u,is_history:b,seen_at:ts,queue:t", rows: 2000 },
    epdd_reviews: { cols: "id:n,pdd_id:n,status:t,verdict:t,model:t,created_at:ts", filter: "status=eq.done&model=not.like.ai-*", order: "created_at.desc", rows: 2000 },
    epdd_sync_runs: { cols: "id:n,started_at:ts,finished_at:ts,ok:b,trigger:t,details_read:n,files_stored:n,files_failed:n", filter: "finished_at=not.is.null&trigger=neq.checks-over&limit=1", order: "started_at.desc", rows: 1 },
  },
  plan: (tables) => {
    const rows = (tables.epdd_pdds || []).filter((r) => r.queue !== "removed").sort((a, b) => cmp(b.received_at || "", a.received_at || "") || a.id - b.id);
    const verdict = new Map();   // each proposal's newest check, as the page picks it
    for (const r of [...(tables.epdd_reviews || [])].sort((a, b) => cmp(b.created_at, a.created_at) || b.id - a.id)) if (!verdict.has(r.pdd_id)) verdict.set(r.pdd_id, r.verdict);
    const waiting = rows.filter((r) => r.queue === "manage"), needs = waiting.filter((r) => verdict.get(r.id) === "needs_changes");
    const shown = waiting.length ? waiting : rows, one = needs[0] || shown.find((r) => verdict.has(r.id));
    return { skip: rows.length ? null : "no project proposal has arrived yet", total: rows.length, waiting: waiting.length, needs: needs.length,
      checked: shown.every((r) => verdict.has(r.id)), pdd: one ? one.pdd_number || String(one.id) : null, result: one ? CHECKED[verdict.get(one.id)] || "Checking" : null };
  },
  slots: {
    revWait: (p) => ({ ...say(p.waiting, "is waiting", "are waiting"), screen: `${p.waiting} PDD${p.waiting === 1 ? "" : "s"} waiting on the PMO` }),
    revNeed: (p) => { const w = `need${p.needs === 1 ? "s" : ""} changes`; return { cap: String(p.needs), say: sayInt(p.needs), screen: `${p.needs} ${w}` }; },
    revTotal: (p) => ({ ...say(p.total, "has come so far", "have come so far"), screen: `${p.total} PDDs in all` }),
    revResult: (p) => ({ cap: p.result, say: p.result, screen: p.result }),
  },
  vars: (p) => ({ revPdd: p.pdd }),
  lines: [{ id: "s26", minHold: 5.5,
    main: [
      { name: "one", when: (p) => p.waiting === 1 && p.needs === 1, caption: "New proposals arrive by themselves. {revWait}, and automatic checks ask for changes.", figures: [`revWait@${HERO}`], checks: [`revNeed@${WAITING}`, `revResult@${RESULT}`] },
      { name: "needs", when: (p) => p.needs > 0, caption: "New proposals arrive by themselves. {revWait}, and automatic checks flag {revNeed}.", figures: [`revWait@${HERO}`, `revNeed@${WAITING}`], checks: [`revResult@${RESULT}`] },
      { name: "ready", when: (p) => p.waiting > 0 && p.checked, caption: "New proposals arrive by themselves. {revWait}, already through the automatic checks.", figures: [`revWait@${HERO}`], checks: [`revResult@${RESULT}`] },
      { name: "waiting", when: (p) => p.waiting > 0, caption: "New proposals arrive by themselves. {revWait} for a decision.", figures: [`revWait@${HERO}`] },
      { name: "clear", when: (p) => p.checked, caption: "New proposals arrive by themselves. {revTotal}, each checked automatically; none is waiting.", figures: [`revTotal@${HERO}`], checks: [`revResult@${RESULT}`] },
      { name: "none", caption: "New proposals arrive by themselves. {revTotal}; none is waiting.", figures: [`revTotal@${HERO}`] },
    ],
    short: "New proposals arrive by themselves.", fallbacks: [], bare: "short" }],
  steps: (H, p) => {
    const row = H.attr("data-pdd", p.pdd);
    return {
      page: "review",
      beats: [
        { say: "s26" },
        { do: "revealNav", arg: "review" },
        { nav: "review", ready: HERO },
        { spot: [p.waiting ? WAITING : ALL] },
        ...(p.pdd ? [
          { word: "automatic", frac: 0.68, scroll: row, block: "center" },
          { spot: [`${row} td:nth-child(1) > div > div`, `${row} td:nth-child(4) > span`], pad: 10 },   // the proposal and its check's result
        ] : []),
      ],
    };
  },
  guard: { nav: ["review"] },
};
