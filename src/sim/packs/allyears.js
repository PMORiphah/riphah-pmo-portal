// Scene 29: All Projects, the river of all years. The shape is described in index.js.
import { ALL_PROJECTS_ON } from "../../allProjects/flags.js";
import { byYear, shape, siteMap, totals } from "../../allProjects/data.js";
import { sayInt, sayNumber, sayYear } from "../live/say.js";
import sap from "./sap.js";

const HERO = '[data-tour="all-hero"]', TITLE = `${HERO} h2`, YEAR = (y) => `${HERO} [data-year="${y}"]`;
const rowsOf = (t) => shape({ sap: t.sap_projects, projects: t.projects, past: t.past_projects });
// 3,297.9M on the page is 3.3 billion in words.
const large = (v) => { const [n, w] = v >= 1e9 ? [(v / 1e9).toFixed(1), "billion"] : [(v / 1e6).toFixed(1), "million"], s = n.replace(/\.0$/, ""); return { cap: `${s} ${w}`, say: `${sayNumber(s)} ${w}` }; };
const shown = (v) => `${(v / 1e6).toLocaleString("en", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`;

export default {
  scene: 29, key: "allyears", title: "All Projects",
  // SAP Check reads the same projects: one definition with both pages' columns.
  tables: ALL_PROJECTS_ON ? { ...sap.tables, sap_projects: { ...sap.tables.sap_projects,
    cols: "sap_id:t,description:t,launch_year:t,total_budget:n,released:n,commitment:n,expenditure:n,status:t,first_seen:ts,changed_at:ts,seen_at:ts,prior_released:n,kept:j,removed:b" } } : {},
  settings: ALL_PROJECTS_ON ? ["inventory_profit_centres"] : [],
  plan: (tables) => {
    if (!ALL_PROJECTS_ON) return { skip: "the page is not in this version of the portal" };
    const rows = rowsOf(tables), years = byYear(rows), known = years.filter((y) => y.year), t = totals(rows);
    // The year that lights up: the one with the largest release.
    const top = [...known].sort((a, b) => b.released - a.released || b.year - a.year)[0];
    return { skip: rows.length ? null : "no SAP project has been read yet", n: t.count, released: t.released, since: known[0]?.year ?? null, years: known.length, year: known.length > 1 ? top.year : null, yearLabel: top?.label ?? null };
  },
  slots: {
    allN: (p) => ({ cap: String(p.n), say: sayInt(p.n), screen: `${p.n.toLocaleString("en")} project${p.n === 1 ? "" : "s"}` }),
    allSince: (p) => ({ cap: String(p.since), say: sayYear(p.since), screen: null }),
    allReleased: (p) => ({ ...large(p.released), screen: shown(p.released) }),
  },
  lines: [{ id: "s29", minHold: 7,
    main: [
      { name: "years", when: (p) => p.year != null, caption: "All Projects: {allN} in SAP since {allSince}, {allReleased} released, year by year.",
        short: "All Projects: {allN} in SAP since {allSince}.", figures: [`allN@${TITLE}`, `allReleased@${HERO}`] },
      { name: "one", caption: "All Projects: {allN} in SAP, {allReleased} released.", short: "All Projects: {allN} in SAP.", figures: [`allN@${TITLE}`, `allReleased@${HERO}`] },
    ],
    short: "All Projects: {allN} in SAP.", fallbacks: ["short"], bare: "All Projects: every project in SAP, year by year." }],
  steps: (H, p) => ({
    page: "allprojects",
    beats: [
      { say: "s29" },
      { do: "revealNav", arg: "allprojects" },
      { nav: "allprojects", ready: `${HERO} [data-year]` },
      { spot: [HERO] },
      { figures: true },
      ...(p.year ? [
        { word: "released", ifWord: true, frac: 1 }, { after: 4.6, click: YEAR(p.year), then: { wait: TITLE, text: p.yearLabel }, label: "one year" },
        { spot: [TITLE, YEAR(p.year)], pad: 5, view: "whole" },
      ] : []),
    ],
  }),
  guard: { nav: ["allprojects"], click: [{ name: "one year of All Projects", sel: `${HERO} [data-year]` }] },
  rpc: { can_view_sap: () => true, sap_sites: (args, tables) => [...siteMap((tables.settings || []).find((s) => s.key === "inventory_profit_centres")?.value)].map(([code, v]) => ({ code, ...v })) },
  load: ALL_PROJECTS_ON ? () => import("../../AllProjects.jsx") : undefined,
};
