// The whole way of a sync on this machine: a made-up PS page → the extension's real reader.js and worker.js → the real ps-intake
// → whatever answers the database calls. Only the browser, the file store and the transport are stood in for.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { ROOT } from "./localDb.mjs";

const EXT = join(ROOT, "tools/ps-sync/extension"), KEY = "sample-key-".padEnd(40, "x"), CRON = "sample-cron-secret-of-the-tests";
const full = (v) => (typeof v === "string" ? v : Number(v).toLocaleString("en", { maximumFractionDigits: 2 }));

/** The PS report page as reader.js sees it, showing the given sap_projects and sap_breakdowns rows: 25 to a page, amounts in full,
 *  a dash where there is nothing. A value given as text is shown as it is ("1.3M"). */
export function psPage({ sap_projects: rows, sap_breakdowns: tables = [] }, { date = "27 Dec 2026", mode = "Cached", noTables = false } = {}) {
  const el = (innerText, more) => ({ innerText: String(innerText), attributes: [], getClientRects: () => [1], querySelectorAll: () => [], click() {}, ...more });
  const row = (cells) => ({ cells: cells.map((c) => el(c ?? "—", { colSpan: 1 })), getClientRects: () => [1] }), pages = Math.max(1, Math.ceil(rows.length / 25)); let page = 1;
  const body = rows.map((s, i) => row([i + 1, s.sap_id, s.description, s.launch_year ?? "", s.budget_year ?? "", ...["total_budget", "released", "commitment", "expenditure", "available_budget"].map((k) => full(s[k])),
    s.planned_qty, s.actual_qty, s.utilization_display, s.status ?? ""]));
  const cols = ["#", "Project ID", "Description", "Launch Year", "Budget Year", "Total Budget", "Released", "Commitment", "Expenditure", "Available", "Planned Qty", "Actual Qty", "Utilization %", "Status"];
  const detail = { rows: [row(cols)], get tBodies() { return [{ rows: body.slice(page * 25 - 25, page * 25) }]; }, getClientRects: () => [1] };
  const money = /BUDGET|RELEASED$|COMMITMENT|EXPENDITURE|AVAILABLE/, cell = (b) => (v, k) => (money.test(b.columns[k]) && /^\d+$/.test(v) ? full(Number(v)) : v);
  const table = (b) => ({ rows: [row(["#", ...b.columns]), ...b.rows.map((r, i) => row([i + 1, ...r.map(cell(b))]))], getClientRects: () => [1] });
  const all = {
    ".ps-msel-btn": ["Fiscal Year", "Company Code", "Profit Center", "Cost Center", "Plant", "Project"].map((n) => el(n)), ".ps-alert-note": [el(`Based on all ${rows.length} projects in the portfolio`)],
    "#psTabs .ps-tab": ["Project Details", ...(noTables ? [] : ["By Functional Area", "By Plant", "By Year", "Cross-Tab Pivots"])].map((n) => el(n)), ".ps-factive": [el(date), el(`${mode} · Clear`)],
    "#psDetailTable": [detail], ".ps-chip-filter.on": [el(`All (${rows.length})`)], "#psDetailSearch": [{ value: "" }], "#psDetailPager button": [el("Next ›", { click() { page++; } })],
    get "#psDetailPager"() { return [el(`Showing ${page * 25 - 24}–${Math.min(page * 25, rows.length)} of ${rows.length} Page ${page} of ${pages}`)]; },
    ...Object.fromEntries(["category", "plant", "year", "pivots"].map((v) => [`#psTab-${v} table`, tables.filter((b) => b.view === v).map(table)])),
  };
  const find = (s) => { if (!(s in all)) throw new TypeError(`The made-up page has no ${s}`); page = s === "#psDetailTable" ? 1 : page; return all[s]; };
  return { querySelector: (s) => find(s)[0] ?? null, querySelectorAll: (s) => [...find(s)] };
}

/** The report as the real reader.js reads it from a PS page that shows the invented tables, in the order worker.js sends it; and
 *  snap(id, day in December, projects, tables), the value ps-intake makes of it for sap_ingest. tables null = a sender without them. */
export async function report(T) {
  const r = await (await extension(async () => Response.json({ ok: true }))).read(psPage(T)); if (!r.ok) throw Error(r.message);
  const projects = r.projects.sort((a, b) => (a.project_id < b.project_id ? -1 : 1)), tables = r.breakdowns;
  const snap = (id, day, list = projects, bd = tables) => ({ id, captured_at: `2026-12-${day}T07:20:00Z`, report_date: `${day} Dec 2026`, report_mode: "cached", projects: list, ...(bd ? { breakdowns: bd } : {}) });
  return { projects, tables, snap };
}

/** The real ps-intake. rpc(name, args) answers its database calls: a value, or it throws. */
export async function intake(rpc) {
  const store = new Map(), vars = { PS_INTAKE_KEY: KEY, CRON_SECRET: CRON, SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "sample", R2_ACCOUNT_ID: "a", R2_BUCKET: "b" };
  const R2 = class { async fetch(u, o) { if (o?.method === "PUT") { store.set(u, Buffer.from(o.body)); return new Response(""); } return store.has(u) ? new Response(store.get(u)) : new Response("", { status: 404 }); } };
  const answer = async (u, o) => { const name = /^https:\/\/db\.example\/rest\/v1\/rpc\/(\w+)$/.exec(String(u))?.[1]; if (!name) throw Error(`Outside address: ${u}`);
    try { const v = await rpc(name, JSON.parse(o.body)); return new Response(v == null || v === "" ? "" : JSON.stringify(v)); } catch (e) { return new Response(JSON.stringify({ message: e.message }), { status: 400 }); } };
  const code = createRequire(join(ROOT, "package.json"))("esbuild").buildSync({ entryPoints: [join(ROOT, "supabase/functions/ps-intake/index.ts")], bundle: true, write: false, format: "esm", external: ["npm:*"], logLevel: "error" }).outputFiles[0].text;
  let serve; const own = code.replace(/^import \{ AwsClient \} from "npm:[^"]+";$/m, ""); if (own === code) throw Error("ps-intake no longer imports AwsClient the way this test expects");
  const quiet = { ...console, error: () => {} };               // a refused layout is part of the tests
  new Function("AwsClient", "Deno", "fetch", "console", own)(R2, { env: { get: (n) => vars[n] }, serve: (f) => { serve = f; } }, answer, quiet);
  const call = async (path = "", init = {}, inside = false) => {
    const headers = { "content-type": "application/json", ...(inside ? { "x-cron-secret": CRON } : { "x-ps-key": KEY }), ...init.headers };
    const r = await serve(new Request(`https://in.example/ps-intake${path}`, { ...init, headers })); return { status: r.status, ...(await r.json()) };
  };
  return { serve, call, store, index: () => JSON.parse(store.get("https://a.r2.cloudflarestorage.com/b/ps-intake/index.json") ?? "[]") };
}

/** The real extension, already connected with its key. press() is the PMO's Sync now; it returns what the popup then says. */
export async function extension(serve) {
  const files = (f) => readFileSync(join(EXT, f), "utf8"), on = () => ({ addListener() {} }), none = async () => {};
  const box = () => {
    let o = {}; return { get: async (k) => Object.fromEntries([].concat(k).filter((x) => x in o).map((x) => [x, o[x]])), set: async (v) => { Object.assign(o, v); }, remove: async (k) => { delete o[k]; }, clear: async () => { o = {}; } };
  };
  const ctx = vm.createContext({ console, setTimeout, clearTimeout, AbortController, TextEncoder, URL, crypto, getComputedStyle: () => ({ visibility: "visible" }),
    location: { origin: "https://dashboards.riphah.edu.pk", pathname: "/manage-psdashboard" } });
  let heard, sent = [], answers = []; ctx.window = ctx; ctx.top = ctx;
  ctx.fetch = async (u, o = {}) => { if (o.body) sent.push(JSON.parse(o.body)); const r = await serve(new Request(u, { method: o.method, headers: o.headers, body: o.body })); if (o.body) answers.push(await r.clone().json()); return r; };
  ctx.importScripts = (...f) => f.forEach((x) => vm.runInContext(files(x), ctx, { filename: x }));
  ctx.chrome = { storage: { session: box(), local: box() }, alarms: { create: none, clear: none, get: none, onAlarm: on() }, action: { setBadgeBackgroundColor: none, setBadgeText: none },
    runtime: { id: "sample", getURL: (p) => `chrome-extension://sample/${p}`, getManifest: () => JSON.parse(files("manifest.json")), onMessage: { addListener: (f) => { heard = f; } }, onStartup: on(), onInstalled: on() },
    tabs: { create: async () => ({ id: 1 }), get: async () => ({ id: 1, status: "complete", active: false, url: "https://dashboards.riphah.edu.pk/manage-psdashboard" }), remove: none, onUpdated: on() },
    scripting: { executeScript: async ({ files: f, func, args = [], world }) => (f ? (ctx.importScripts(...f), []) : [{ result: world === "MAIN" ? {} : await func(...args) }]) } };
  ctx.importScripts("worker.js");
  const say = (action, more) => new Promise((ok, no) => heard({ action, ...more }, { id: "sample", url: "chrome-extension://sample/popup.html" }, (a) => (a?.error ? no(Error(a.error)) : ok(JSON.parse(JSON.stringify(a))))));
  await say("configure", { scope: "all", interval: 60, includeTables: true, key: KEY });
  /** What reader.js makes of a page, without sending it. */
  const read = async (page) => { ctx.document = page; ctx.importScripts("reader.js"); return JSON.parse(JSON.stringify(await ctx.runPsReader("read", "all", true))); };
  const press = async (page) => { ctx.document = page; const s = await say("manual"), body = sent.at(-1); return { state: s.last.state, message: s.last.message, answer: answers.at(-1), body }; };
  return { press, read, say, sent };
}
