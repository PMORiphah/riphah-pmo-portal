// The scenes added on 28 Dec 2026, one file per scene (a "pack"). PUBLIC, no data. The core files read them from here: schema.js and
// requests.js (what is read), select.js (its subject and figures), lines.js and build.js (its words), scenes.js (its steps),
// guard.js (what the director may press), backend.js (answers a table read cannot give). A pack is pure: it runs in the portal tab, in
// the Simulation tab and in Node, so it imports only pure files (live/say.js, live/format.js) and reaches the page through H.
//
//   { scene: 21, key: "benefits", title: "Benefits Realization",
//     tables: { name: { cols: "id:u,title:t,…", filter, order, rows, paged?, clean? } }, keys: { name: ["code"] }, settings: ["key"],
//     requests: [{ id, path, table, embeds?, src }],                  exactly what the screen asks for (a missed one still works: the engine answers)
//     plan: (tables, ctx, plan) => ({ skip: null | "why it is left out", … }),     becomes plan[key]; same tables → same result, byte for byte
//     ids: (mine) => ({ benefitsId }),                                placeholders for requests' paths
//     slots: { benN: (mine, plan, env) => ({ cap, say, screen }) },   figures the words use, see SLOTS in live/build.js
//     vars: (mine) => ({ … }),                                         {name}s in selectors
//     lines: [{ id: "s21", minHold, main: [{ name, when?: (mine, plan) => bool, caption, short?, figures? }], short, fallbacks, bare }],
//     steps: (H, mine) => ({ page, setup?, beats }),                   the scene, see scenes.js
//     guard: { nav, tab, type, pick, store, click: [{ name, sel, test? }], inside: ["selector where everything may be pressed"] },
//     rpc: { can_view_sap: (args, tables) => true }, fn: { ai: (body, tables) => answer | null },
//     load: () => import("../../Page.jsx") }                           the lazy page, fetched before the rehearsal
import ai from "./ai.js";
import themes from "./themes.js";
import search from "./search.js";
import quick from "./quick.js";
import deliver from "./deliver.js";
import review from "./review.js";
import sap from "./sap.js";
import inventory from "./inventory.js";
import allyears from "./allyears.js";
import benefits from "./benefits.js";
import achieve from "./achieve.js";
import workspace from "./workspace.js";
import log from "./log.js";

export const PACKS = Object.freeze([ai, themes, search, quick, deliver, review, sap, inventory, allyears, benefits, achieve, workspace, log].filter(Boolean));

export const packOf = (n) => PACKS.find((p) => p.scene === n) || null;
const merged = (k) => Object.assign({}, ...PACKS.map((p) => p[k] || {}));
export const PACK_TABLES = merged("tables"), PACK_KEYS = merged("keys"), PACK_RPC = merged("rpc"), PACK_FN = merged("fn");
export const PACK_SETTINGS = [...new Set(PACKS.flatMap((p) => p.settings || []))];
export const PACK_REQUESTS = PACKS.flatMap((p) => p.requests || []);
export const PACK_GUARD = Object.fromEntries(["nav", "tab", "type", "pick", "store", "click", "inside"].map((k) => [k, PACKS.flatMap((p) => p.guard?.[k] || [])]));
/** Request placeholders from every pack's part of the plan. */
export const packIds = (plan) => Object.assign({}, ...PACKS.map((p) => (p.ids && plan?.[p.key] ? p.ids(plan[p.key]) : {})));
/** Every pack's part of the plan, worked out from the tables alone. */
export function packPlans(tables, ctx, plan) {
  const out = {};
  for (const p of PACKS) out[p.key] = p.plan ? p.plan(tables, ctx, { ...plan, ...out }) : { skip: null };
  return out;
}
/** The packs' lines in the shape of live/lines.js (conditions and skips read the pack's own part of the plan). */
export const PACK_LINES = PACKS.flatMap((p) => (p.lines || []).map((L) => ({
  scene: p.scene, minHold: 5, fallbacks: [], bare: "short", skipWhen: (plan) => !!plan[p.key]?.skip, skipNote: (plan) => (plan[p.key]?.skip ? `${p.title} is left out: ${plan[p.key].skip}.` : null), ...L,
  main: L.main.map((e) => (e.when ? { ...e, when: (plan) => e.when(plan[p.key], plan) } : e)),
})));
export const PACK_SLOTS = Object.assign({}, ...PACKS.map((p) => Object.fromEntries(Object.entries(p.slots || {}).map(([k, f]) => [k, (plan, env) => f(plan[p.key], plan, env)]))));
export const packVars = (plan) => Object.assign({}, ...PACKS.map((p) => (p.vars && plan?.[p.key] ? p.vars(plan[p.key], plan) : {})));
