// Scene 30: Benefits Realization. The shape is described in index.js.
import { sayInt } from "../live/say.js";

const PAGE = '[data-page="benefits"]', COUNT = '[data-tour="benefits-count"]', MIX = `${PAGE} [data-chart="mix"]`;
// The three benefits in the page's order, with the word that names each in the line.
const KIND = { revenue: "revenue", student_experience: "students", patient_experience: "patients" };
const bring = (kinds) => { const who = kinds.filter((k) => k !== "revenue").map((k) => KIND[k]).join(" and "), better = who && `a better experience for ${who}`;
  return kinds.includes("revenue") ? (better ? `revenue, or ${better}` : "revenue") : better || "a benefit"; };
const count = (n, one, many) => { const w = ` ${n === 1 ? one : many}`; return { cap: n + w, say: sayInt(n) + w }; };

export default {
  scene: 30, key: "benefits", title: "Benefits Realization",
  tables: { benefit_realization_list: { cols: "id:u,sr:n,fiscal_year:t,category:t,project_code:t,project_name:t,campus:t,budget:n,revenue:n,revenue_as_of:d,description:t,removed:b,status:t",
    order: "fiscal_year.asc,sr.asc.nullslast,project_name.asc", rows: 500 } },
  plan: (tables) => {
    const rows = (tables.benefit_realization_list || []).filter((r) => !r.removed), done = rows.filter((r) => r.status === "eligible");
    return { skip: rows.length ? null : "no project is on its list yet", done: done.length, waiting: rows.length - done.length,
      kinds: Object.keys(KIND).filter((k) => done.some((r) => r.category === k)) };
  },
  slots: {
    benDone: (p) => ({ ...count(p.done, "completed project is", "completed projects are"), screen: `${p.done} completed project${p.done === 1 ? "" : "s"}` }),
    benBring: (p) => ({ cap: bring(p.kinds), say: bring(p.kinds), screen: null }),
    benWait: (p) => ({ ...count(p.waiting, "project is on the list", "projects are on the list"), screen: `${p.waiting} more on the list` }),
  },
  lines: [{ id: "s30", minHold: 5.5,
    main: [
      { name: "waiting", when: (p) => p.done === 0, caption: "And what will they bring? {benWait}; each appears here once it is completed.", short: "And what will they bring? {benWait}.", figures: ['benWait@[data-tour="benefits-sub"]'] },
      { name: "main", caption: "{benDone} expected to bring {benBring}.", figures: [`benDone@${COUNT}`] },
    ],
    short: "What each completed project should bring is kept here.", fallbacks: [], bare: "What each completed project should bring is kept here." }],
  steps: (H, p) => ({
    page: "benefits",
    beats: [
      { say: "s30" },
      { do: "revealNav", arg: "benefits" },
      { nav: "benefits", ready: COUNT },
      // The headline; with nothing completed so far, the line under it, which has the number.
      { spot: [p.done ? COUNT : { union: `${COUNT}, [data-tour="benefits-sub"]` }], pad: 10, fit: true, view: "whole" },
      ...(p.done ? [
        // The headline counts up, then the ring: each slice steps out as its benefit is named.
        { word: "expected", frac: 0.45, scroll: MIX, block: "center" },
        { spot: [{ union: () => H.qa(`${MIX} .recharts-wrapper, ${MIX} [data-br-mix-legend]`) }], pad: 12 },
        ...p.kinds.map((k) => ({ word: KIND[k], frac: 0.7, ifWord: true, hover: `${MIX} [data-cat="${k}"]`, label: "its slice" })),
      ] : [
        { after: 1.7, scroll: `${PAGE} [data-br="waiting"]`, block: "center" },
        { spot: [`${PAGE} [data-br="waiting"]`] },
      ]),
    ],
  }),
  guard: { nav: ["benefits"] },
  load: () => import("../../BenefitsRealization.jsx"),
};
