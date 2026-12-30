// Scene 27: SAP Check. The shape is described in index.js.
import { SAP_ON } from "../../sapFlags.js";
import { sapDifferences, placeAll } from "../../sapData.js";
import { sayInt } from "../live/say.js";

const HERO = '[data-page="sap"] [data-page-hero]', LIST = '[data-page="sap"] section:last-of-type', ROW = "[data-sap-row]";
// One column of the first projects, as far as they stand well: a row that is above its release is not lit, nor what comes after it.
const cells = (n) => () => { const four = [...document.querySelectorAll(ROW)].slice(0, 4), k = four.findIndex((r) => /over by/i.test(r.textContent)); return four.slice(0, k < 0 ? 4 : k).map((r) => r.querySelector(`td:nth-child(${n})`)); };
const count = (n, one, many) => { const w = ` ${n === 1 ? one : many}`; return { cap: n + w, say: sayInt(n) + w }; };

export function sapPlan(tables) {
  const d = { projects: tables.projects || [], past: tables.past_projects || [], sap: tables.sap_projects || [] };
  const placed = placeAll(d), checked = placed.filter((s) => s.project || s.past).length;
  return { skip: checked && placed.some((s) => s.project) && (tables.sap_syncs || []).length ? null : "no SAP figures have been read yet", checked, agree: !sapDifferences(d).length };
}

export default {
  scene: 27, key: "sap", title: "SAP Check",
  tables: SAP_ON ? {
    sap_projects: { cols: "sap_id:t,description:t,launch_year:t,released:n,commitment:n,expenditure:n,prior_released:n,kept:j,removed:b", order: "sap_id.asc", rows: 3000, paged: true },
    sap_syncs: { cols: "id:t,captured_at:ts,last_same_at:ts,report_date:t", filter: "limit=5", order: "captured_at.desc", rows: 5 },
    sap_changes: { cols: "id:n,sap_id:t,at:ts,field:t,old:n,new:n", filter: "limit=60", order: "at.desc,id.desc", rows: 60 },
  } : {},
  keys: { sap_projects: ["sap_id"] },
  plan: (tables) => (SAP_ON ? sapPlan(tables) : { skip: "the page is not in this version of the portal" }),
  slots: {
    sapChecked: (p) => ({ ...count(p.checked, "project", "projects"), screen: `${p.checked} projects compared` }),
  },
  lines: [{ id: "s27", minHold: 5.5,
    main: [
      { name: "agree", when: (p) => p.agree, caption: "The portal also checks itself against SAP: {sapChecked} compared, and every figure agrees.", figures: [`sapChecked@${HERO}`] },
      { name: "main", caption: "The portal also checks itself against SAP: {sapChecked} compared, figure by figure.", figures: [`sapChecked@${HERO}`] },
    ],
    short: "Checked against SAP: {sapChecked} compared.", fallbacks: ["short"], bare: "The portal also checks itself against SAP." }],
  steps: () => ({
    page: "sap",
    beats: [
      { say: "s27" },
      { do: "revealNav", arg: "sap" },
      // The page opens on its list: each project with what SAP has released, spent and ordered. How many figures differ, and the choices about them, stay above the picture.
      { nav: "sap", ready: ROW, place: LIST, block: "start" },
      { spot: [{ union: cells(1) }], pad: 4, view: { max: 1.5 } },
      { word: "figure", frac: 0.8, spot: [{ union: cells(3) }], pad: 4, view: { max: 1.5 } },
    ],
  }),
  guard: { nav: ["sap"] },
  load: SAP_ON ? () => import("../../SapCheck.jsx") : undefined,
};
