// The living budget (23 Dec 2026, PMO): each living theme shows the budget its own way, in place of the Original's
// Budget funnel and four cards. The Original, and always the Simulation, keep the funnel.
export const LIVING_FOR = {
  signal:   { key: "river",    name: "River",         load: () => import("./river.js") },
  meridian: { key: "vessels",  name: "Tanks",         load: () => import("./vessels.js") },
  nero:     { key: "dial",     name: "Dial",          load: () => import("./dial.js") },
  hashiya:  { key: "projects", name: "Every project", load: () => import("./projects.js") },
};
