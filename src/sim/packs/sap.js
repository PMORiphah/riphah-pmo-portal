// Scene 27: SAP Check. The shape is described in index.js.
import { SAP_ON } from "../../sapFlags.js";
import { sapDifferences, placeAll } from "../../sapData.js";
import { sayInt } from "../live/say.js";

const HERO = '[data-page="sap"] [data-page-hero]', COUNT = '[data-tour="sap-count"]', ROW = '[data-sap-diff="{sapKey}"]';
const full = (v) => Math.round(Number(v) || 0).toLocaleString("en");   // as the page prints an amount
const count = (n, one, many) => { const w = ` ${n === 1 ? one : many}`; return { cap: n + w, say: sayInt(n) + w }; };
// The row that is lit: a difference nobody has explained first, a released figure before a spent one, then the largest.
const rank = (x) => (x.note ? 4 : 0) + (x.field === "released" ? 0 : 2) + (x.kind === "project" ? 0 : 1);

export function sapPlan(tables) {
  const d = { projects: tables.projects || [], past: tables.past_projects || [], sap: tables.sap_projects || [] };
  const checked = placeAll(d).filter((s) => s.project || s.past).length, all = sapDifferences(d), open = all.filter((x) => !x.kept);
  const one = [...open].sort((a, b) => rank(a) - rank(b) || Math.abs(b.diff) - Math.abs(a.diff) || (a.key < b.key ? -1 : 1))[0];
  return { skip: checked && (tables.sap_syncs || []).length ? null : "no SAP figures have been read yet",
    checked, n: open.length, kept: all.length - open.length, key: one?.key ?? null, portal: one ? full(one.portal) : null, sap: one ? full(one.value) : null };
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
    sapN: (p) => ({ ...count(p.n, "figure differs", "figures differ"), screen: `${p.n} figure${p.n === 1 ? " differs" : "s differ"} between SAP and the portal` }),
    sapChecked: (p) => ({ ...count(p.checked, "project", "projects"), screen: `${p.checked} projects compared` }),
    sapPair: (p) => ({ cap: p.portal, say: p.portal, screen: { default: p.portal, sap: p.sap } }),
  },
  vars: (p) => ({ sapKey: p.key }),
  lines: [{ id: "s27", minHold: 5.5,
    main: [
      { name: "one", when: (p) => p.n === 1, caption: "SAP Check: {sapN} from the portal; one button settles it.", figures: [`sapN@${COUNT}`], checks: [`sapPair@${ROW}`, `sapPair.sap@${ROW}`] },
      { name: "some", when: (p) => p.n > 1, caption: "SAP Check: {sapN} from the portal; one button settles each.", figures: [`sapN@${COUNT}`], checks: [`sapPair@${ROW}`, `sapPair.sap@${ROW}`] },
      { name: "decided", when: (p) => p.kept > 0, caption: "SAP Check: {sapChecked} compared with SAP; nothing left to decide.", short: "SAP Check: {sapChecked} compared with SAP.", figures: [`sapChecked@${HERO}`] },
      { name: "agree", caption: "SAP Check: {sapChecked} compared; SAP and the portal agree.", short: "SAP Check: {sapChecked} compared with SAP.", figures: [`sapChecked@${HERO}`] },
    ],
    short: "SAP Check: {sapN} from the portal.", fallbacks: ["short"], bare: "SAP Check: the portal's figures compared with SAP, project by project." }],
  steps: (H, p) => {
    const row = H.attr("data-sap-diff", p.key);
    return {
      page: "sap",
      beats: [
        { say: "s27" },
        { do: "revealNav", arg: "sap" },
        { nav: "sap", ready: COUNT },
        { spot: [COUNT], pad: 5, view: { max: 1.25 } },
        ...(p.key ? [
          { word: "from", ifWord: true }, { after: 2.6, scroll: row, block: "center" },
          { spot: [{ union: `${row} [data-tour="sap-pair"] > span` }, `${row} [data-tour="sap-use"]`], pad: 10 },
        ] : [{ after: 2.6 }, { spot: ['[data-tour="sap-released"]', '[data-tour="sap-spent"]'] }]),
      ],
    };
  },
  guard: { nav: ["sap"] },
  load: SAP_ON ? () => import("../../SapCheck.jsx") : undefined,
};
