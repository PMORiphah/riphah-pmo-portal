// Scene 32: PMO Workspace (the team's tasks, then the presentations). The shape is described in index.js.
import { sayInt } from "../live/say.js";

const COUNT = '[data-tour="workspace-count"]', WEEK = '[data-tour="workspace-week"]', DECK = '[data-pp="grid"] [data-deck]', SHOW = '[data-view="presentations"]';

export default {
  scene: 32, key: "workspace", title: "PMO Workspace",
  tables: { pmo_tasks: { cols: "id:u,list:t,title:t,note:t:null,priority:t,due_date:d,done:b,done_at:ts,done_by:u,project_id:u,past_project_id:u,pr_made_by:t,removed:b,created_by:u,created_at:ts",
    filter: "removed=eq.false", order: "created_at.asc", rows: 5000 } },
  // Counted as the page counts them: every list, the last seven days to the minute.
  plan: (tables, ctx) => {
    const rows = (tables.pmo_tasks || []).filter((r) => !r.removed), since = ctx.now - 7 * 86400000;
    return { skip: null, open: rows.filter((r) => !r.done).length, week: rows.filter((r) => r.done && Date.parse(r.done_at) >= since).length };
  },
  slots: {
    wsOpen: (p) => { const w = `open task${p.open === 1 ? "" : "s"}`; return { cap: `${p.open} ${w}`, say: `${sayInt(p.open)} ${w}`, screen: `${p.open} ${w} across the team` }; },
    wsWeek: (p) => ({ cap: String(p.week), say: sayInt(p.week), screen: `Completed this week ${p.week}` }),
  },
  lines: [{ id: "s32", minHold: 6.5,
    main: [
      { name: "none", when: (p) => p.open === 0, caption: "PMO Workspace: the team's tasks in one place, and presentations ready to show.", short: "PMO Workspace: the team's tasks, and presentations ready to show." },
      { name: "week", when: (p) => p.week > 0, caption: "PMO Workspace: {wsOpen}, {wsWeek} completed this week, and presentations ready to show.", figures: [`wsOpen@${COUNT}`, `wsWeek@${WEEK}`] },
      { name: "main", caption: "PMO Workspace: {wsOpen} across the team, and presentations ready to show.", figures: [`wsOpen@${COUNT}`] },
    ],
    short: "PMO Workspace: {wsOpen}, and presentations ready to show.",
    // A copy played days later has another "this week": the open tasks still hold.
    fallbacks: [{ name: "open", when: (plan) => plan.workspace.open > 0, caption: "PMO Workspace: {wsOpen} across the team, and presentations ready to show.", figures: [`wsOpen@${COUNT}`] }, "short"],
    bare: "PMO Workspace: the team's tasks and presentations in one place." }],
  steps: (H, p) => ({
    page: "goals",
    beats: [
      { say: "s32" },
      { do: "revealNav", arg: "goals" },
      { nav: "goals", ready: COUNT },
      { spot: [COUNT] },
      ...(p.week ? [{ phrase: `${sayInt(p.week)} completed`, ifWord: true, spot: [WEEK] }, { word: "week", ifWord: true }] : []),
      { after: 2.4, figures: true },   // the tasks leave the screen with the next step
      { click: SHOW, unless: () => H.selected(H.q(SHOW)), label: "Presentations" },
      { wait: DECK, min: 1, label: "the presentations" },
      { spot: [{ union: () => { const c = H.qa(DECK), top = c[0]?.offsetTop; return c.filter((e) => e.offsetTop === top); } }] },   // the first row
    ],
  }),
  guard: { nav: ["goals"] },
  load: () => Promise.all([import("../../PmoTasks.jsx"), import("../../PmoPresentations.jsx")]),
};
