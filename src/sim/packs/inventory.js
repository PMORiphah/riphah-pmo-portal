// Scene 28: Inventory. The shape is described in index.js.
import { makeClassifier } from "../../inventoryClass.js";
import { sayNumber, sayCampus } from "../live/say.js";

const TOTAL = '[data-tour="inv-total"]', SITES = '[data-chart="sites"]', TIP = `${SITES} .recharts-tooltip-wrapper`;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export default {
  scene: 28, key: "inventory", title: "Inventory",
  // The lines the page counts, without what only the list under the charts prints (project and plant names, quantities, prices, the SAP row).
  tables: { inventory_items: {
    cols: "id:u,po_number:t,po_item:t,sap_project_code:t,po_date:d,supplier_name:t,description:t,material_group:t,is_service:b,profit_center:t,total:n,currency:t,open_value:n,delivery_status:t",
    filter: "sap_deleted=is.false&not_in_sheet_since=is.null", order: "po_date.desc,po_number.asc,po_item.asc", rows: 7500, paged: true } },
  settings: ["inventory_profit_centres", "inventory_asset_classes"],
  plan: (tables) => {
    const setting = (key) => (tables.settings || []).find((s) => s.key === key)?.value || {};
    const classify = makeClassifier(setting("inventory_asset_classes")), map = setting("inventory_profit_centres"), sites = new Map();
    let total = 0;
    for (const r of tables.inventory_items || []) {
      if (r.currency !== "PKR" || classify(r).cls !== "equipment") continue;   // what the page opens on
      const pc = map.profit_centres?.[/^[A-Z]+\.\d{2}(\d{4})-/.exec(r.sap_project_code || "")?.[1]];
      const site = pc?.site || pc?.by_store?.[r.profit_center] || map.stores?.[r.profit_center] || "", v = Number(r.total) || 0;
      total += v; sites.set(site, (sites.get(site) || 0) + v);
    }
    return { skip: total >= 1e6 ? null : "no equipment has been ordered yet", total, site: [...sites].sort((a, b) => b[1] - a[1] || cmp(a[0], b[0]))[0]?.[0] || null };
  },
  slots: {
    invTotal: (p) => { const m = (p.total / 1e6).toFixed(1); return { cap: `${m} million`, say: `${sayNumber(m)} million`, screen: `PKR ${m}M` }; },
    invSite: (p, plan, env) => ({ cap: p.site, say: sayCampus(p.site, env.campuses), screen: p.site }),
  },
  lines: [{ id: "s28", minHold: 6,
    main: [
      { name: "site", when: (p) => !!p.site, caption: "Inventory: {invTotal} of equipment ordered; {invSite} leads.", figures: [`invTotal@${TOTAL}`, `invSite@${SITES}`] },
      { name: "all", caption: "Inventory: {invTotal} of equipment ordered, by site, month and supplier.", figures: [`invTotal@${TOTAL}`] },
    ],
    short: "Inventory: {invTotal} of equipment ordered.", fallbacks: ["short"], bare: "Inventory: everything bought, by site, month and supplier." }],
  steps: (H, p) => {
    // The largest site: its name and its bars, one per state of delivery.
    const name = () => H.qa(`${SITES} .recharts-surface text`).find((e) => H.hasText(e, p.site));
    const bars = () => H.qa(`${SITES} .recharts-bar-rectangles`).map((g) => g.querySelector(".recharts-bar-rectangle"));
    // Its card opens at the chart's end, where the other bars are short.
    const end = (chart) => { const r = name().getBoundingClientRect(); return { x: chart.getBoundingClientRect().right - 250, y: r.top + r.height / 2 }; };
    // The row and its card; the names beside the card belong to the picture too, so none is cut.
    const lit = () => { const tip = H.q(TIP), low = tip?.getBoundingClientRect().bottom ?? 0, side = bars()[0]?.getBoundingClientRect().left ?? 0; return [name(), ...bars(), tip, ...H.qa(`${SITES} .recharts-surface text`).filter((e) => { const r = e.getBoundingClientRect(); return r.right <= side + 2 && r.bottom < low; })]; };
    return {
      page: "inventory",
      beats: [
        { say: "s28" },
        { do: "revealNav", arg: "inventory" },
        { nav: "inventory", ready: `${SITES} .recharts-surface` },
        // The bars draw in once, in the page's first second and a half: go straight to them.
        { scroll: "[data-inv-kpis]", block: "start", instant: true, force: true },
        { spot: [TOTAL] },
        // On "ordered": the largest site, with its card. The chart as a whole is taller than what the caption bar leaves free.
        { word: "equipment", ifWord: true }, { scroll: `${SITES} .recharts-surface`, block: "center", force: true, when: () => !!p.site },
        { hover: `${SITES} .recharts-surface`, at: end, when: () => !!p.site, label: "the largest site" },
        { spot: p.site ? [{ union: lit }] : [SITES] },
      ],
    };
  },
  guard: { nav: ["inventory"] },
  load: () => import("../../Inventory.jsx"),
};
