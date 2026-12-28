// Scene 24: Quick update, on the row scene 6 found. The shape is described in index.js.
const WINDOW = "[data-quick-update]", SEARCH = '[data-tour="projects-search"]';
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export default {
  scene: 24, key: "quick", title: "Quick update",
  // The project scenes 6 to 8 follow; without one, the project with the largest released budget.
  plan: (tables, ctx, plan) => {
    const s = plan.story, p = (tables.projects || []).filter((x) => x.portfolio === "capex" && x.workflow_stage === "approved" && x.name)
      .sort((a, b) => (Number(b.amount_released) || 0) - (Number(a.amount_released) || 0) || cmp(a.id, b.id))[0];
    if (s) return { skip: null, id: s.id, name: s.name, search: s.searchText };
    return { skip: p ? null : "no project is approved yet", id: p?.id ?? null, name: p?.name ?? null, search: p ? (p.code && p.code !== "-" ? p.code : p.name) : null };
  },
  slots: { quickName: (p) => ({ cap: p.name, say: p.name, screen: p.name }) },
  lines: [{ id: "s24", minHold: 5,
    main: [{ name: "main", caption: "Everyday changes take one small window: stage, budget, progress, dates.", checks: [`quickName@${WINDOW}`] }],
    short: "Everyday changes take one small window.", fallbacks: ["short"] }],
  steps: (H, p) => {
    const row = `tr${H.attr("data-project-id", p.id)}`, bolt = `${row} ${H.attr("data-quick", p.id)}`, away = () => !H.q(row);
    return {
      page: "proj",
      beats: [
        { say: "s24" },
        // Scene 6 leaves the list on this row; after a jump it is looked up first.
        { nav: "proj", ready: SEARCH },
        { type: SEARCH, text: p.search, cps: 40, when: away },
        { wait: bolt, label: "the project's row" },
        { spot: [row] },
        { after: 0.7, hover: bolt },
        { after: 1.2, click: bolt, label: "the lightning button" },
        { wait: `${WINDOW} [data-qu="bac"]`, label: "the small window" },
        // The stage first, then the fields below it, named so quickly that they share one light.
        { word: "one", frac: 0.35, spot: [{ union: () => [H.q(`${WINDOW} [role="radiogroup"]`)?.parentElement].filter(Boolean) }], pad: 10 },
        { word: "stage", frac: 0.62, plus: 0.35, spot: [{ union: () => ["budget_release_date", "actual_start_date"].map((k) => H.q(`${WINDOW} [data-qu="${k}"]`)?.parentElement).filter(Boolean) }], pad: 10 },
        { endLine: true },
        // Closed as it was opened: nothing is changed.
        { unhover: true },
        { spot: null },
        { key: "Escape" },
        { wait: WINDOW, gone: true, label: "the small window closed" },
      ],
    };
  },
  guard: { click: [{ name: "quick-update", sel: "[data-quick]" }] },
};
