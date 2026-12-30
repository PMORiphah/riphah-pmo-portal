// Scene 32: PMO Workspace (what it is for, then the presentations). The shape is described in index.js.
const DECK = '[data-pp="grid"] [data-deck]', SHOW = '[data-view="presentations"]', SWITCH = '[data-workspace="bar"] [role="tablist"]';

export default {
  scene: 32, key: "workspace", title: "PMO Workspace",
  tables: { pmo_tasks: { cols: "id:u,list:t,title:t,note:t:null,priority:t,due_date:d,done:b,done_at:ts,done_by:u,project_id:u,past_project_id:u,pr_made_by:t,removed:b,created_by:u,created_at:ts",
    filter: "removed=eq.false", order: "created_at.asc", rows: 5000 } },
  plan: () => ({ skip: null }),
  slots: {},
  lines: [{ id: "s32", minHold: 6,
    main: [{ name: "main", caption: "The team's own workspace: its goals, its tasks, and its presentations, ready to show." }],
    short: "The team's own workspace, with its presentations.", fallbacks: [], bare: "short" }],
  steps: (H) => ({
    page: "goals",
    beats: [
      { say: "s32" },
      { do: "revealNav", arg: "goals" },
      // The page comes into view with its presentations: the open tasks are the team's own list.
      { nav: "goals", ready: SHOW, under: true },
      { click: SHOW, unless: () => H.selected(H.q(SHOW)), label: "Presentations" },
      { wait: DECK, min: 1, label: "the presentations" },
      { shows: true },
      { spot: [SWITCH], pad: 6, view: "whole" },
      { word: "presentations", frac: 0.2, spot: [{ union: () => H.qa(DECK).slice(0, 3) }], pad: 6, view: "whole" },
      { endLine: true }, { hold: 0.9, short: 0.7 },
    ],
  }),
  guard: { nav: ["goals"] },
  load: () => Promise.all([import("../../PmoTasks.jsx"), import("../../PmoPresentations.jsx")]),
};
