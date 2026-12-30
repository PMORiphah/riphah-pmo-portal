// Scene 26: PMO Review. The shape is described in index.js.
import { sayInt } from "../live/say.js";

const HERO = "[data-rev-hero]", ALL = '[data-tour="rev-all"]', RESULT = '[data-pdd="{revPdd}"]';
const READY = "Ready for decision";   // the page's words for a check that found nothing to change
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
    const waiting = rows.filter((r) => r.queue === "manage"), one = (waiting.length ? waiting : rows).find((r) => verdict.get(r.id) === "ready");   // one of those the page lists first
    return { skip: rows.length ? null : "no project proposal has arrived yet", total: rows.length, waiting: waiting.length, checked: rows.every((r) => verdict.has(r.id)), pdd: one ? one.pdd_number || String(one.id) : null };
  },
  slots: {
    revTotal: (p) => ({ ...say(p.total, "has come so far", "have come so far"), screen: `${p.total} PDDs in all` }),
    revResult: () => ({ cap: READY, say: READY, screen: READY }),
  },
  vars: (p) => ({ revPdd: p.pdd }),
  lines: [{ id: "s26", minHold: 5.5,
    main: [
      { name: "checked", when: (p) => p.checked, caption: "New proposals arrive by themselves. {revTotal}, each checked automatically.", figures: [`revTotal@${HERO}`], checks: [`revResult@${RESULT}`] },
      { name: "main", caption: "New proposals arrive by themselves. {revTotal}.", figures: [`revTotal@${HERO}`] },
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
        // Nothing waits: the page's own headline says so. Else the number of all proposals, without the small line under it.
        p.waiting ? { spot: [{ union: `${ALL} > div:nth-of-type(-n+2)` }], pad: 6 } : { spot: [`${HERO} h2`], fit: true, pad: 10, view: "whole" },
        ...(p.pdd ? [
          { word: "checked", frac: 0.68, scroll: row, block: "center" },
          { spot: [`${row} td:nth-child(1) > div > div`, `${row} td:nth-child(4) > span`], pad: 10 },   // the proposal and its check's result
        ] : []),
      ],
    };
  },
  guard: { nav: ["review"] },
};
