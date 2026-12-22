// Living budget (22 Dec 2026, PMO): four living versions of the Budget funnel and its cards, to choose from.
// /preview/ only, PMO sessions only, until the PMO picks one for production.
export const LIVING_ON = import.meta.env.BASE_URL === "/riphah-pmo-portal/preview/";
export const LIVING_VIEWS = LIVING_ON ? [
  { key: "river",    name: "River",         load: () => import("./river.js") },
  { key: "vessels",  name: "Tanks",         load: () => import("./vessels.js") },
  { key: "dial",     name: "Dial",          load: () => import("./dial.js") },
  { key: "projects", name: "Every project", load: () => import("./projects.js") },
] : [];
