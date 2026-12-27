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
  lines: [{ id: "s24", minHold: 5.6,
    main: [{ name: "main", caption: "Quick update: stage, budget, progress and dates, all in one small window.", checks: [`quickName@${WINDOW}`] }],
    short: "Quick update: everyday changes in one small window.", fallbacks: ["short"] }],
  steps: (H, p) => {
    const row = `tr${H.attr("data-project-id", p.id)}`, bolt = `${row} ${H.attr("data-quick", p.id)}`, away = () => !H.q(row);
    // The whole window where it stands clear of the caption bar, else its heading and the parts above the bar.
    const box = () => {
      const w = H.q(WINDOW), bar = H.q('[data-sim-ui="caption"]')?.getBoundingClientRect().top ?? innerHeight, clear = (e) => e.getBoundingClientRect().bottom < bar - 12;
      return !w || clear(w) ? w : [...w.querySelectorAll("h2, [data-qu], [role='radiogroup'], label")].filter(clear);
    };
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
        { spot: [{ union: () => [box()].flat().filter(Boolean) }], pad: 12 },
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
