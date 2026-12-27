// Scene 30: Benefits Realization. The shape is described in index.js.
import { sayInt } from "../live/say.js";

const PAGE = '[data-page="benefits"]', COUNT = '[data-tour="benefits-count"]', MIX = `${PAGE} [data-chart="mix"]`;
// The three benefits in the page's order, as the line names them.
const KIND = { revenue: "revenue", student_experience: "student", patient_experience: "patient" };
const orList = (w) => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} or ${w[w.length - 1]}`);
const bring = (kinds) => orList(kinds.map((k) => KIND[k])) + (kinds.some((k) => k !== "revenue") ? " benefits" : "");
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
    benDone: (p) => ({ ...count(p.done, "completed project,", "completed projects, each"), screen: `${p.done} completed project${p.done === 1 ? "" : "s"}` }),
    benBring: (p) => ({ cap: bring(p.kinds), say: bring(p.kinds), screen: null }),
    benWait: (p) => ({ ...count(p.waiting, "project is", "projects are"), screen: `${p.waiting} more on the list` }),
  },
  lines: [{ id: "s30", minHold: 5.5,
    main: [
      { name: "waiting", when: (p) => p.done === 0, caption: "Benefits Realization: {benWait} on its list; each appears here once it is completed.",
        short: "Benefits Realization: {benWait} on its list.", figures: ['benWait@[data-tour="benefits-sub"]'] },
      { name: "main", caption: "Benefits Realization: {benDone} expected to bring {benBring}.", figures: [`benDone@${COUNT}`] },
    ],
    short: "{benDone} with its expected benefit.", fallbacks: ["short"], bare: "Benefits Realization: what each completed project should bring." }],
  steps: (H, p) => ({
    page: "benefits",
    beats: [
      { say: "s30" },
      { do: "revealNav", arg: "benefits" },
      { nav: "benefits", ready: COUNT },
      { spot: [COUNT], pad: 5 },
      ...(p.done ? [
        // The headline counts up, then the ring: each slice steps out as its benefit is named.
        { word: "expected", ifWord: true }, { after: 1.7, scroll: MIX, block: "center" },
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
